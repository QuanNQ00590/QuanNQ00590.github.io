'use strict';

// Persistent progress + GameDistribution SDK bridge.
// Progress is kept in localStorage. GameDistribution supplies monetization and
// ad lifecycle events; it does not replace the game's save system.

let gdSdkReady=false;
let gdAdPaused=false;
let gdRewardPendingLevelKey=null;
let gdRewardGuidePending=false;
let gdHintUnlockedLevelKey=null;
let gdRewardPreloadPromise=null;
let gdSessionCompleted=0;
let gdInterstitialPending=false;
let gdPendingContinue=null;
let gdPrerollAttempted=false;
let gdPrerollPending=false;

function normalizeProgress(data) {
  const clean = { easy:1, medium:1, hard:1, selected:'easy', totalCompleted:0 };
  if (!data || typeof data !== 'object') return clean;

  for (const d of ['easy','medium','hard']) {
    const n = Number(data[d]);
    clean[d] = Number.isFinite(n) ? Math.max(1, Math.floor(n)) : 1;
  }

  clean.selected = DIFFICULTY[data.selected] ? data.selected : 'easy';
  const total = Number(data.totalCompleted);
  clean.totalCompleted = Number.isFinite(total) ? Math.max(0, Math.floor(total)) : 0;
  return clean;
}

function parseProgress(raw) {
  if (!raw) return normalizeProgress(null);
  try { return normalizeProgress(JSON.parse(raw)); }
  catch (_err) { return normalizeProgress(null); }
}

function mergeProgress(a,b) {
  const left=normalizeProgress(a);
  const right=normalizeProgress(b);
  return {
    easy:Math.max(left.easy,right.easy),
    medium:Math.max(left.medium,right.medium),
    hard:Math.max(left.hard,right.hard),
    selected:DIFFICULTY[right.selected]?right.selected:left.selected,
    totalCompleted:Math.max(left.totalCompleted,right.totalCompleted)
  };
}

function readProgressFrom(target) {
  try { return parseProgress(target?.getItem?.(SAVE_KEY)); }
  catch (err) {
    console.warn('Could not read progress',err);
    return normalizeProgress(null);
  }
}

function gdCurrentLevelKey(){
  return `${currentDifficulty}:${currentLevel}`;
}

function gdSetPaused(paused){
  gdAdPaused=!!paused;
  if(typeof window.cpSetPlatformMuted==='function') window.cpSetPlatformMuted(gdAdPaused);
}

function gdHandleSdkEvent(event){
  const name=event?.name;
  switch(name){
    case 'SDK_READY':
      gdSdkReady=true;
      gdPreloadRewarded();
      break;
    case 'SDK_GAME_PAUSE':
      gdSetPaused(true);
      break;
    case 'SDK_GAME_START':
      gdSetPaused(false);
      if(gdRewardGuidePending){
        gdRewardGuidePending=false;
        if(typeof window.runUnlockedHintGuide==='function') window.runUnlockedHintGuide();
      }
      break;
    case 'SDK_REWARDED_WATCH_COMPLETE':
      if(gdRewardPendingLevelKey && gdRewardPendingLevelKey===gdCurrentLevelKey()){
        gdHintUnlockedLevelKey=gdRewardPendingLevelKey;
        gdRewardPendingLevelKey=null;
        gdRewardGuidePending=true;
        if(!gdAdPaused && typeof window.runUnlockedHintGuide==='function'){
          gdRewardGuidePending=false;
          window.runUnlockedHintGuide();
        }
      }
      break;
    case 'SDK_ERROR':
      console.warn('GameDistribution SDK reported an error',event);
      gdSetPaused(false);
      break;
  }
}
window.gdHandleSdkEvent=gdHandleSdkEvent;

// Drain SDK events that may have fired before the game scripts finished loading.
if(Array.isArray(window.__gdEventQueue)){
  const queued=window.__gdEventQueue.splice(0);
  for(const event of queued) gdHandleSdkEvent(event);
}

function gdCanShowAds(){
  return typeof window.gdsdk!=='undefined' && typeof window.gdsdk.showAd==='function';
}

function gdPreloadRewarded(){
  if(typeof window.gdsdk==='undefined' || typeof window.gdsdk.preloadAd!=='function') return Promise.resolve(false);
  if(gdRewardPreloadPromise) return gdRewardPreloadPromise;
  gdRewardPreloadPromise=window.gdsdk.preloadAd('rewarded')
    .then(()=>true)
    .catch(()=>false)
    .finally(()=>{ gdRewardPreloadPromise=null; });
  return gdRewardPreloadPromise;
}

function gdHintUnlockedForCurrentLevel(){
  return gdHintUnlockedLevelKey===gdCurrentLevelKey();
}

function gdRequestHintAd(){
  if(gdHintUnlockedForCurrentLevel()) return true;
  if(gdRewardPendingLevelKey || gdAdPaused) return false;

  if(!gdCanShowAds()){
    setStatus('AD UNAVAILABLE • TRY AGAIN');
    return false;
  }

  gdRewardPendingLevelKey=gdCurrentLevelKey();
  setStatus('');
  try{
    const result=window.gdsdk.showAd('rewarded');
    if(result && typeof result.catch==='function'){
      result.catch((err)=>{
        console.warn('Rewarded ad unavailable',err);
        if(gdRewardPendingLevelKey===gdCurrentLevelKey()) gdRewardPendingLevelKey=null;
        gdSetPaused(false);
        setStatus('AD UNAVAILABLE • TRY AGAIN');
        gdPreloadRewarded();
      }).then(()=>gdPreloadRewarded());
    }
  }catch(err){
    console.warn('Rewarded ad failed',err);
    gdRewardPendingLevelKey=null;
    gdSetPaused(false);
    setStatus('AD UNAVAILABLE • TRY AGAIN');
    gdPreloadRewarded();
  }
  return false;
}


function gdShowPrerollThen(continueFn){
  if(typeof continueFn!=='function') return;

  // Pre-roll is attempted only once per page session. The SDK itself also
  // enforces ad frequency, but this prevents repeated menu visits from
  // feeling like repeated start ads.
  if(gdPrerollAttempted || gdPrerollPending){
    continueFn();
    return;
  }
  gdPrerollAttempted=true;

  if(!gdCanShowAds()){
    continueFn();
    return;
  }

  gdPrerollPending=true;
  let finished=false;
  const finish=()=>{
    if(finished) return;
    finished=true;
    gdPrerollPending=false;
    gdSetPaused(false);
    continueFn();
  };

  try{
    const result=window.gdsdk.showAd();
    if(result && typeof result.then==='function'){
      result.then(finish).catch((err)=>{
        console.warn('Pre-roll ad unavailable',err);
        finish();
      });
    }else{
      // Lifecycle events still pause/resume the game. This fail-safe ensures
      // the player is never blocked if an older SDK build returns no Promise.
      setTimeout(finish,1200);
    }
  }catch(err){
    console.warn('Pre-roll ad failed',err);
    finish();
  }
}
window.gdShowPrerollThen=gdShowPrerollThen;

function gdRegisterLevelCompletion(){
  gdSessionCompleted++;
  return gdSessionCompleted%4===0;
}

function gdShowInterstitialThen(continueFn){
  if(typeof continueFn!=='function') return;
  if(gdAdPaused) return;
  gdPendingContinue=continueFn;

  const finish=()=>{
    const fn=gdPendingContinue;
    gdPendingContinue=null;
    gdInterstitialPending=false;
    if(typeof fn==='function') fn();
  };

  if(!gdCanShowAds()){
    finish();
    return;
  }

  gdInterstitialPending=true;
  try{
    const result=window.gdsdk.showAd();
    if(result && typeof result.then==='function'){
      result.then(finish).catch((err)=>{
        console.warn('Interstitial ad unavailable',err);
        gdSetPaused(false);
        finish();
      });
    }else{
      // Older SDK variants rely on lifecycle events and do not return a Promise.
      // Continue after a short fail-safe delay if no promise is available.
      setTimeout(finish,250);
    }
  }catch(err){
    console.warn('Interstitial ad failed',err);
    gdSetPaused(false);
    finish();
  }
}

function initStorage() {
  storage=window.localStorage;
  usingCrazyData=false; // retained only for compatibility with older game code.
  progress=readProgressFrom(storage);
  try { storage.setItem(SAVE_KEY,JSON.stringify(progress)); }
  catch (err) { console.warn('Could not initialize progress save',err); }
  updateMenuProgress();
}

function loadProgress() {
  progress=readProgressFrom(storage);
  updateMenuProgress();
}

function saveProgress() {
  try {
    const stored=readProgressFrom(storage);
    const session=normalizeProgress(progress);
    const merged=mergeProgress(stored,session);
    merged.selected=session.selected;
    progress=merged;
    storage.setItem(SAVE_KEY,JSON.stringify(progress));
  } catch (err) {
    console.warn('Could not save progress',err);
  }
  updateMenuProgress();
}

function updateMenuProgress() {
  for (const d of ['easy','medium','hard']) {
    const el=document.getElementById(`${d}Progress`);
    if (el) el.textContent=`LEVEL ${progress[d]}`;
  }
}

// Compatibility no-ops: the previous CrazyGames build called these around
// generation/gameplay. GameDistribution handles ad pause/resume via SDK events.
function cgGameplayStart(){}
function cgGameplayStop(){}
function cgLoadingStart(){}
function cgLoadingStop(){}

window.addEventListener('pagehide',()=>saveProgress());
document.addEventListener('visibilitychange',()=>{
  if (document.visibilityState==='hidden') saveProgress();
});
