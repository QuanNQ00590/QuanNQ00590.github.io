'use strict';

// Screens, level flow, undo/hints, and DOM UI state.

// ---------- V22 instant next-level pipeline ----------
const v22ReadyLevels=new Map();
let v22Worker=null;
let v22ReqId=1;
const v22Pending=new Map();
const V22_PERSIST_PREFIX='colorPathV22Level:';

function v22LevelKey(difficulty,level){ return `${difficulty}:${level}`; }
function v22PersistentKey(difficulty,level){ return V22_PERSIST_PREFIX+v22LevelKey(difficulty,level); }

function v22CloneLevel(g){
  if(!g) return null;
  return {...g,board:g.board.map(r=>[...r]),solution:g.solution?g.solution.map(m=>({...m,dir:{...m.dir}})):g.solution};
}

function v22PersistLevel(difficulty,level,g){
  try{
    const slim={board:g.board,sx:g.sx,sy:g.sy,floorCount:g.floorCount,solution:g.solution||null,params:g.params||null,mapWidth:g.mapWidth,mapHeight:g.mapHeight,diagnostics:g.diagnostics||null,archetype:g.archetype||null};
    localStorage.setItem(v22PersistentKey(difficulty,level),JSON.stringify(slim));
  }catch(_e){}
}
function v22ReadPersistent(difficulty,level){
  try{
    const raw=localStorage.getItem(v22PersistentKey(difficulty,level));
    if(!raw) return null;
    const g=JSON.parse(raw);
    if(!g?.board||!g.mapWidth||!g.mapHeight) return null;
    return g;
  }catch(_e){ return null; }
}

function v22CreateWorker(){
  if(v22Worker || typeof Worker==='undefined' || !window.COLOR_PATH_WORKER_SOURCE) return v22Worker;
  try{
    const blob=new Blob([window.COLOR_PATH_WORKER_SOURCE],{type:'text/javascript'});
    const url=URL.createObjectURL(blob);
    v22Worker=new Worker(url);
    URL.revokeObjectURL(url);
    v22Worker.onmessage=(e)=>{
      const m=e.data||{};
      const req=v22Pending.get(m.id);
      if(req) v22Pending.delete(m.id);
      if(!m.ok){ console.warn('V22 worker generation failed',m.error); return; }
      const key=v22LevelKey(m.difficulty,m.level);
      v22ReadyLevels.set(key,m.data);
      generatedLevelCache.set(`v18:${m.difficulty}:${m.level}`,v22CloneLevel(m.data));
      v22PersistLevel(m.difficulty,m.level,m.data);
      console.info(`[ColorSweep] pre-generated ${key} in ${m.ms}ms`);
    };
    v22Worker.onerror=(err)=>console.warn('V22 worker error',err.message||err);
  }catch(err){ console.warn('V22 worker unavailable',err);v22Worker=null; }
  return v22Worker;
}

function v22WarmLevel(difficulty,level){
  if(level<1) return;
  const key=v22LevelKey(difficulty,level);
  if(v22ReadyLevels.has(key)||generatedLevelCache.has(`v18:${difficulty}:${level}`)) return;
  const persisted=v22ReadPersistent(difficulty,level);
  if(persisted){
    v22ReadyLevels.set(key,persisted);
    generatedLevelCache.set(`v18:${difficulty}:${level}`,v22CloneLevel(persisted));
    return;
  }
  const worker=v22CreateWorker();
  if(!worker) return;
  for(const p of v22Pending.values()) if(p.difficulty===difficulty&&p.level===level) return;
  const id=v22ReqId++;
  v22Pending.set(id,{difficulty,level});
  worker.postMessage({id,difficulty,level});
}
function v22WarmAhead(difficulty,level){
  v22WarmLevel(difficulty,level+1);
  v22WarmLevel(difficulty,level+2);
}

function v22TakeLevel(difficulty,level){
  const key=v22LevelKey(difficulty,level);
  const ready=v22ReadyLevels.get(key);
  if(ready){v22ReadyLevels.delete(key);return v22CloneLevel(ready);}
  const persisted=v22ReadPersistent(difficulty,level);
  if(persisted){generatedLevelCache.set(`v18:${difficulty}:${level}`,v22CloneLevel(persisted));return v22CloneLevel(persisted);}
  return null;
}

// ---------- Screens / level flow ----------
function startDifficulty(difficulty) {
  if (!DIFFICULTY[difficulty] || gdAdPaused || gdPrerollPending) return;

  const begin=()=>{
    currentDifficulty=difficulty;
    currentLevel=progress[difficulty];
    progress.selected=difficulty;
    saveProgress();
    menuScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    generateLevel(currentLevel);
  };

  // First difficulty click is the session pre-roll trigger. It is direct user
  // input, which keeps the ad call compliant on desktop and mobile.
  gdShowPrerollThen(begin);
}
window.startDifficulty=startDifficulty;

function returnToMenu() {
  if (player.isMoving || levelTransitioning) return;
  cgGameplayStop();
  clearHintGuide();
  gameScreen.classList.add('hidden');
  menuScreen.classList.remove('hidden');
  updateMenuProgress();
}
window.returnToMenu=returnToMenu;

function generateLevel(level) {
  cgLoadingStart();
  const successCard=document.getElementById('successCard');
  if(successCard) successCard.classList.remove('show');
  completionStartedAt=0;

  // V26: palette is a presentation property, not a generator side effect.
  // This guarantees a new color even when the board came from worker/cache.
  palette=paletteForLevel(currentDifficulty,level);
  clearHintGuide();
  particles=[];
  paintFlashTimes.clear();
  ballTrailParticles.length=0;
  ballTrailAccumulator=0;
  history=[];
  deadEnd=false;
  levelTransitioning=false;

  exactSolutionCache.clear();
  const t0=performance.now();
  let g=v22TakeLevel(currentDifficulty,level);
  let source='cache';
  if(!g){
    source='main-generator';
    setStatus('GENERATING PUZZLE…');
    g=buildGuaranteedBoard(currentDifficulty,level);
    v22PersistLevel(currentDifficulty,level,g);
  }
  // A worker/persistent result carries its own dimensions; sync global render state.
  setupMapDimensions(g.mapWidth,g.mapHeight);
  levelGenerationInfo=g.diagnostics||null;
  grid=g.board.map(r=>[...r]);
  totalFloorTiles=g.floorCount;
  player.x=g.sx;player.y=g.sy;
  player.px=player.x*tileSize;player.py=player.y*tileSize;
  player.vx=0;player.vy=0;player.isMoving=false;player.previousHint=null;
  grid[player.y][player.x]=CELL_PAINTED;
  paintedTiles=1;

  setStatus('');
  updateUI();
  console.info(`[ColorSweep] level ${currentDifficulty}:${level} loaded via ${source} in ${(performance.now()-t0).toFixed(1)}ms`);
  v22WarmAhead(currentDifficulty,level);
  cgLoadingStop();
  cgGameplayStart();
  gdPreloadRewarded();
}

function completeLevel() {
  if (levelTransitioning) return;
  levelTransitioning=true;
  cgGameplayStop();

  setStatus('');
  clearHintGuide();

  completionStartedAt=performance.now();
  completionBurst=0;

  const successCard=document.getElementById('successCard');
  const continueBtn=document.getElementById('adContinueBtn');
  if(continueBtn) continueBtn.classList.remove('show');
  if(successCard){
    successCard.classList.remove('show','ad-break');
    void successCard.offsetWidth;
    successCard.classList.add('show');
  }

  cpPlayCompleteSound();

  const nextLevel=currentLevel+1;
  if (progress[currentDifficulty] < nextLevel) {
    progress[currentDifficulty]=nextLevel;
    progress.totalCompleted++;
    saveProgress();
  }

  v22WarmLevel(currentDifficulty,nextLevel);
  const needsInterstitial=gdRegisterLevelCompletion();

  const continueToNextLevel=()=>{
    if(successCard) successCard.classList.remove('show','ad-break');
    if(continueBtn) continueBtn.classList.remove('show');
    currentLevel=nextLevel;
    generateLevel(currentLevel);
  };

  if(needsInterstitial && continueBtn){
    // GameDistribution requires ad calls to be initiated by player input.
    // On each 4th completed level, keep the completion screen up and let the
    // player's Continue click trigger the interstitial.
    setTimeout(()=>{
      if(successCard) successCard.classList.add('ad-break');
      continueBtn.classList.add('show');
      continueBtn.onclick=()=>{
        if(gdInterstitialPending) return;
        continueBtn.disabled=true;
        gdShowInterstitialThen(()=>{
          continueBtn.disabled=false;
          continueToNextLevel();
        });
      };
    },650);
  }else{
    setTimeout(continueToNextLevel,1050);
  }
}

// ---------- Undo / hints ----------
function makeSnapshot() {
  return {
    grid:grid.map(r=>[...r]),
    x:player.x,y:player.y,px:player.px,py:player.py,
    paintedTiles
  };
}

function undoMove() {
  if (player.isMoving || levelTransitioning || !history.length) return;
  const s=history.pop();
  grid=s.grid.map(r=>[...r]);
  player.x=s.x;player.y=s.y;player.px=s.px;player.py=s.py;
  player.vx=0;player.vy=0;player.isMoving=false;player.previousHint=null;
  paintedTiles=s.paintedTiles;
  deadEnd=false;
  clearHintGuide();
  setStatus('MOVE UNDONE');
  updateUI();
}
window.undoMove=undoMove;

function currentExactSolution(maxStates=null) {
  const params=getDifficultyParams(currentDifficulty,currentLevel);
  const limit=maxStates || params.stateLimit;
  const {bitIndex,count}=buildBitIndex(grid);
  const mask=maskFromBoard(grid,bitIndex);
  const cacheKey=`${currentDifficulty}:${currentLevel}:${player.x},${player.y}|${mask.toString(36)}`;

  if (exactSolutionCache.has(cacheKey)) {
    const cached=exactSolutionCache.get(cacheKey);
    return cached ? cached.map(m=>({...m,dir:{...m.dir}})) : cached;
  }

  let result=null;

  // Small and medium maps keep the shortest exact hint route.
  if (count<=52) {
    result=solveState(grid,player.x,player.y,mask,bitIndex,count,limit);
  }

  // Large final-generator maps are structurally recoverable by construction.
  // Use a guaranteed coverage route if the exact search is too expensive.
  if (!result && levelGenerationInfo?.structuralGuarantee) {
    result=findGuaranteedCoveragePath(grid,player.x,player.y,mask,bitIndex,count,800);
  }

  // Defensive fallback for legacy/fallback levels.
  if (!result && count>52) {
    result=solveState(grid,player.x,player.y,mask,bitIndex,count,Math.min(limit,300000));
  }

  if (exactSolutionCache.size>90) exactSolutionCache.clear();
  exactSolutionCache.set(cacheKey,result ? result.map(m=>({...m,dir:{...m.dir}})) : result);
  return result;
}

function renderHintStepStatus(prefix='STEP') {
  // V27: hint guidance is visual-only.
  if (!guidedHintMode || !hintPath.length || !activeHint) return;
  setStatus('');
}

function runUnlockedHintGuide() {
  if (player.isMoving || levelTransitioning || gdAdPaused) return;
  setStatus('');
  const params=getDifficultyParams(currentDifficulty,currentLevel);
  const path=currentExactSolution(Math.floor(params.stateLimit*1.15));

  if (path && path.length) {
    hintPath=path;
    hintStepNumber=1;
    hintTotalSteps=path.length;
    activeHint=hintPath[0];
    guidedHintMode=true;
    deadEnd=false;
    renderHintStepStatus();
    updateUI();
  } else if (path && path.length===0) {
    setStatus('LEVEL IS ALREADY COMPLETE');
  } else {
    clearHintGuide();
    deadEnd=false;
    setStatus('');
    updateUI();
  }
}
window.runUnlockedHintGuide=runUnlockedHintGuide;

function showHint() {
  if (player.isMoving || levelTransitioning || gdAdPaused) return;
  if (gdHintUnlockedForCurrentLevel()) {
    runUnlockedHintGuide();
    return;
  }
  gdRequestHintAd();
}
window.showHint=showHint;

function clearHintGuide() {
  hintPath=[];
  hintStepNumber=0;
  hintTotalSteps=0;
  activeHint=null;
  guidedHintMode=false;
}

function refreshHintAfterPlayerMove(previousHint) {
  if (!guidedHintMode) return;
  const params=getDifficultyParams(currentDifficulty,currentLevel);
  const path=currentExactSolution(Math.floor(params.stateLimit*1.15));

  if (!path) {
    clearHintGuide();
    deadEnd=false;
    setStatus('');
    updateUI();
    return;
  }
  if (path.length===0) {
    clearHintGuide();
    setStatus('');
    updateUI();
    return;
  }

  const followedPrevious=previousHint && player.x===previousHint.endX && player.y===previousHint.endY;
  hintPath=path;
  activeHint=hintPath[0];

  if (followedPrevious) {
    hintStepNumber++;
    // The recalculated path can occasionally be shorter than the original route.
    hintTotalSteps=Math.max(hintStepNumber+path.length-1,hintTotalSteps);
    renderHintStepStatus('STEP');
  } else {
    hintStepNumber=1;
    hintTotalSteps=path.length;
    renderHintStepStatus('NEW PATH • STEP');
  }
  updateUI();
}

function setStatus(text,type='') {
  statusText.textContent=text;
  statusText.className='status'+(type?` ${type}`:'');
}

function updateUI() {
  levelDisplay.textContent=`LEVEL ${currentLevel}`;
  modeDisplay.textContent=DIFFICULTY[currentDifficulty].label;
  if (progressBar) {
    const pct=totalFloorTiles?Math.floor((paintedTiles/totalFloorTiles)*100):0;
    progressBar.style.width=`${pct}%`;
  }
  undoBtn.disabled=history.length===0 || player.isMoving || levelTransitioning;
  undoBtn.classList.toggle('danger',deadEnd && history.length>0);
  hintBtn.disabled=player.isMoving || levelTransitioning;
}
