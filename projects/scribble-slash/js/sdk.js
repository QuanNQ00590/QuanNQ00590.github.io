'use strict';
/* CrazyGames SDK v3 wrapper  (docs: https://docs.crazygames.com/sdk/intro/)
   Environments:
     'crazygames' -> real ads + cloud save
     'local'      -> localhost / 127.0.0.1 / ?useLocalSdk=true : SDK shows demo ad overlays
     'disabled'   -> any other domain or file:// : SDK calls would throw, so we use our own demo mode
   Without internet (script failed to load) we also fall back to demo mode. */
/* ===== LAUNCH SWITCH =====
   Basic Launch: CrazyGames disables all ads, and rewarded buttons that do nothing get games rejected.
   Keep this false for Basic Launch. Set it to true when CrazyGames moves the game to Full Launch. */
const ADS_ENABLED = false;
/* ===== PLATFORM =====
   'crazygames' (default) or 'gd' (GameDistribution). The GameDistribution build's index.html sets
   window.PLATFORM = 'gd' and loads the GD SDK instead of the CrazyGames SDK; everything else is shared.
   GameDistribution has no soft launch, so ads are always on there. */
const PLATFORM = (typeof window !== 'undefined' && window.PLATFORM) || 'crazygames';
const IS_GD = PLATFORM === 'gd';
const ADS_ON = IS_GD || ADS_ENABLED;

let adDemo = null; // 'midgame' | 'rewarded' while a fake ad is showing
let noticeText = '', noticeT = 0;
function showNotice(t) { noticeText = t; noticeT = 2.5; }
const SDK = {
  ok: false,
  env: 'none',
  _gp: false,
  async init() {
    if (IS_GD) return this.initGD();
    try {
      if (window.CrazyGames && window.CrazyGames.SDK) {
        await window.CrazyGames.SDK.init();
        const S = window.CrazyGames.SDK;
        this.env = S.environment;
        this.ok = this.env === 'crazygames' || this.env === 'local';
        if (this.ok) {
          // Full implementation: platform mute setting has priority over our own audio toggles
          const applySettings = st => { Sound.platformMuted = !!(st && st.muteAudio); Sound.applyVolume(); };
          try { applySettings(S.game.settings); S.game.addSettingsChangeListener(applySettings); } catch (e) {}
          try { this.adblock = await S.ad.hasAdblock(); } catch (e) {}
        }
      }
    } catch (e) { console.warn('[SDK] init failed', e); }
    console.log('[SDK] environment: ' + this.env + (this.ok ? '' : '  -> demo mode (fake ads, local save)'));
  },
  call(fn) { try { if (this.ok) return fn(window.CrazyGames.SDK); } catch (e) { console.warn('[SDK]', e); } },
  loadingStart() { this.call(s => s.game.loadingStart()); },
  loadingStop() { this.call(s => s.game.loadingStop()); },
  gameplayStart() { if (this._gp) return; this._gp = true; this.call(s => s.game.gameplayStart()); },
  gameplayStop() { if (!this._gp) return; this._gp = false; this.call(s => s.game.gameplayStop()); },
  happytime() { this.call(s => s.game.happytime()); },
  // optional feedback context (level etc. attached to player bug reports)
  context(obj) { this.call(s => { if (typeof s.game.setGameContext === 'function') s.game.setGameContext(obj); }); },
  clearContext() { this.call(s => { if (typeof s.game.clearGameContext === 'function') s.game.clearGameContext(); }); },
  adblock: false, noRewarded: false,
  /** hide rewarded buttons when they could not work (adblock / basic launch) instead of leaving dead buttons */
  canRewarded() { return ADS_ON && !this.adblock && !this.noRewarded && (!IS_GD || this._rewardReady || !window.gdsdk); },
  /** type: 'midgame' | 'rewarded'. Resolves true when the reward should be given. */
  ad(type) {
    return new Promise(res => {
      if (!ADS_ON) return res(type !== 'rewarded'); // Basic Launch: no ad requests at all
      if (this.busy) return res(false);
      this.busy = true;
      const wasPlaying = this._gp;
      this.gameplayStop();
      const done = ok => { this.busy = false; Sound.setAdMute(false); if (wasPlaying) this.gameplayStart(); res(ok); };
      if (IS_GD && window.gdsdk && typeof window.gdsdk.showAd === 'function') return this.adGD(type, done);
      if (!this.ok) { adDemo = type; Sound.setAdMute(true); setTimeout(() => { adDemo = null; done(true); }, 1200); return; }
      try {
        window.CrazyGames.SDK.ad.requestAd(type, {
          adStarted: () => Sound.setAdMute(true),
          adFinished: () => done(true),
          adError: (err) => {
            // unfilled / adblock / adCooldown / adsDisabledBasicLaunch: game simply continues
            console.warn('[SDK] ad error', err);
            const code = err && err.code;
            if (code === 'adblock') this.adblock = true;
            if (code === 'adsDisabledBasicLaunch') this.noRewarded = true;
            if (type === 'rewarded') showNotice(code === 'adblock' ? 'Ad rewards are unavailable with an ad blocker' : code === 'adsDisabledBasicLaunch' ? 'Ad rewards are not available yet' : 'No ad available right now, please try again later');
            done(type !== 'rewarded');
          }
        });
      } catch (e) { done(type !== 'rewarded'); }
    });
  },
  /** mid-roll on navigation buttons: GameDistribution asks for it, CrazyGames forbids it */
  navAd() { return IS_GD ? this.ad('midgame') : Promise.resolve(true); },

  /* ---------- GameDistribution ---------- */
  _rewardReady: false, _rewardOk: false,
  async initGD() {
    this.env = 'gd';
    // index.html queues GD events until we are ready; from now on they come straight here
    window.__gdEvent = e => this.onGD(e);
    (window.__gdQueue || []).forEach(e => this.onGD(e)); window.__gdQueue = [];
    // wait (max 4 s) for the GD script; without it (adblock / offline) the game just runs without ads
    for (let i = 0; i < 40 && !(window.gdsdk && window.gdsdk.showAd); i++) await new Promise(r => setTimeout(r, 100));
    if (!window.gdsdk) this.adblock = true;
    this.preloadRewarded();
    console.log('[SDK] GameDistribution ' + (window.gdsdk ? 'ready' : 'not available -> no ads'));
  },
  onGD(e) {
    const n = e && e.name;
    if (n === 'SDK_GAME_PAUSE') { this.busy = true; Sound.setAdMute(true); }       // ad starting: pause + mute
    else if (n === 'SDK_GAME_START') { Sound.setAdMute(false); if (!this._inAd) this.busy = false; } // ad done (GD may also show ads on its own)
    else if (n === 'SDK_REWARDED_WATCH_COMPLETE') this._rewardOk = true;          // only now the reward is earned
    else if (n === 'SDK_ERROR') console.warn('[SDK] GD error', e && e.message);
  },
  preloadRewarded() {
    const g = window.gdsdk; this._rewardReady = false;
    if (!g || typeof g.preloadAd !== 'function') return;
    try { Promise.resolve(g.preloadAd('rewarded')).then(() => { this._rewardReady = true; }).catch(() => { this._rewardReady = false; }); } catch (e) {}
  },
  adGD(type, done) {
    const g = window.gdsdk, rewarded = type === 'rewarded';
    this._rewardOk = false; this._inAd = true;
    let fin = false;
    const finish = ok => { if (fin) return; fin = true; this._inAd = false; clearTimeout(guard); Sound.setAdMute(false); done(ok); if (rewarded) this.preloadRewarded(); };
    const guard = setTimeout(() => finish(rewarded ? this._rewardOk : true), 90000); // never leave the game stuck
    try {
      Promise.resolve(rewarded ? g.showAd('rewarded') : g.showAd())
        .then(() => {
          if (!rewarded) return finish(true);
          setTimeout(() => { // the watch-complete event can land just after the promise
            if (!this._rewardOk) showNotice('Watch the whole ad to get the reward');
            finish(this._rewardOk);
          }, 300);
        })
        .catch(() => { if (rewarded) showNotice('No ad available right now, please try again later'); finish(!rewarded); });
    } catch (e) { finish(!rewarded); }
  },
  _mem: {},
  // On CrazyGames we rely only on the Data module (as their docs require); in demo mode we use localStorage.
  save(k, v) {
    this._mem[k] = String(v);
    if (this.ok) this.call(s => s.data.setItem(k, String(v)));
    else try { localStorage.setItem(k, String(v)); } catch (e) {}
  },
  load(k) {
    let v = null;
    if (this.ok) this.call(s => { v = s.data.getItem(k); });
    else try { v = localStorage.getItem(k); } catch (e) {}
    return v != null ? v : (this._mem[k] ?? null);
  }
};
