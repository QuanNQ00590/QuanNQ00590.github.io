'use strict';
// Portal SDK wrapper: CrazyGames SDK v3 or GameDistribution HTML5 SDK, chosen by js/portal.js.
// Falls back to local behaviour when the SDK is unavailable (offline, file://, other hosts).
(function () {
  const GG = window.GG;
  const CG_URL = "data:text/javascript,void(0)";
  const GD_URL = "data:text/javascript,void(0)";
  const MIDGAME_GAP = 120000; // ms between our own midgame requests

  const portal = Object.assign({ name: 'crazygames' }, window.GG_PORTAL);
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    const q = new URLSearchParams(location.search).get('portal');
    if (q) portal.name = q === 'gd' ? 'gamedistribution' : 'crazygames';
  }

  function loadScript(url, id) {
    return new Promise((resolve) => {
      const s = document.createElement('script'); s.src = url; if (id) s.id = id;
      s.onload = () => resolve(true); s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }
  const withTimeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]);

  GG.sdk = {
    portal: portal.name,
    isGD: portal.name === 'gamedistribution',
    inst: null, // CrazyGames SDK instance
    gd: false, // GameDistribution SDK loaded
    env: 'none',
    playing: false,
    lastMid: Date.now(),
    prerollDone: false,
    afterAd: false, // an ad just played: the next run should wait for a tap
    // GameDistribution wants a PLAY click before the first (pre-roll) ad, so its build opens on the menu.
    get opensInMenu() { return this.isGD; },

    init() { return withTimeout(this.isGD ? this.initGD() : this.initCG(), 4000); },

    async initCG() {
      if (!(await loadScript(CG_URL))) return;
      try {
        await window.CrazyGames.SDK.init();
        const sdk = window.CrazyGames.SDK;
        this.env = sdk.environment;
        if (this.env !== 'disabled') {
          this.inst = sdk;
          try {
            GG.audio.setExt(!!sdk.game.settings.muteAudio);
            sdk.game.addSettingsChangeListener((st) => GG.audio.setExt(!!st.muteAudio));
          } catch (e) { /* settings API unavailable */ }
        }
      } catch (e) { this.inst = null; }
    },

    initGD() {
      window.GD_OPTIONS = {
        gameId: portal.gameId || '',
        onEvent: (event) => this.onGDEvent(event),
      };
      return new Promise((resolve) => {
        this._gdReady = resolve;
        loadScript(GD_URL, 'gamedistribution-jssdk').then((ok) => { this.gd = ok && !!window.gdsdk; if (!ok) resolve(); });
        setTimeout(resolve, 3000);
      }).then(() => { this.env = this.gd ? 'gamedistribution' : 'none'; });
    },
    onGDEvent(event) {
      switch (event.name) {
        case 'SDK_READY': this.gd = true; if (this._gdReady) this._gdReady(); this.preloadRewarded(); break;
        case 'SDK_GAME_PAUSE': this._adShown = true; GG.audio.setAd(true); if (GG.game.state === 'play') GG.ui.autoPause(); break;
        case 'SDK_GAME_START': GG.audio.setAd(false); if (this._gdDone) this._gdDone(); break;
        case 'SDK_REWARDED_WATCH_COMPLETE': this._rewardOk = true; break;
      }
    },
    preloadRewarded() {
      try { const p = window.gdsdk.preloadAd('rewarded'); if (p && p.catch) p.catch(() => {}); } catch (e) { /* no rewarded ads */ }
    },
    // Show a GD ad and call done() once it has closed (or failed).
    _gdAd(type) {
      return new Promise((resolve) => {
        let fin = false;
        const end = () => { if (fin) return; fin = true; this._gdDone = null; GG.audio.setAd(false); if (this._adShown) this.afterAd = true; resolve(); };
        this._adShown = false; this._gdDone = end;
        try {
          const p = type ? window.gdsdk.showAd(type) : window.gdsdk.showAd();
          if (p && p.then) p.then(end, end); else setTimeout(end, 30000);
        } catch (e) { end(); }
      });
    },

    _call(fn) { if (this.inst) { try { fn(this.inst); } catch (e) { /* ignore SDK errors */ } } },
    loadingStart() { this._call((s) => s.game.loadingStart()); },
    loadingStop() { this._call((s) => s.game.loadingStop()); },
    gameplayStart() { if (!this.playing) { this.playing = true; this._call((s) => s.game.gameplayStart()); } },
    gameplayStop() { if (this.playing) { this.playing = false; this._call((s) => s.game.gameplayStop()); } },
    happytime() { this._call((s) => s.game.happytime()); },
    // True once after an ad has played (used to show "tap to continue" instead of starting instantly).
    takeAfterAd() { const a = this.afterAd; this.afterAd = false; return a; },

    // First PLAY of the session: GameDistribution shows its mandatory pre-roll here. Must run inside a click handler.
    // If no ad was shown (no fill), the next PLAY tries again, up to 3 attempts per session.
    preroll(fn) {
      if (!this.isGD || this.prerollDone || !this.gd) { fn(); return; }
      this.lastMid = Date.now(); this.prerollTries = (this.prerollTries || 0) + 1;
      this._gdAd().then(() => { if (this._adShown || this.prerollTries >= 3) this.prerollDone = true; fn(); });
    },

    // Natural break ad. `done` always runs exactly once.
    midgame(done) {
      const now = Date.now();
      if (now - this.lastMid < MIDGAME_GAP) { done(); return; }
      if (this.isGD) { if (!this.gd) { done(); return; } this.lastMid = now; this._gdAd().then(done); return; }
      if (!this.inst) { done(); return; }
      this.lastMid = now;
      this._ad('midgame', done, done);
    },

    // Rewarded ad. Without a portal SDK a short placeholder is shown instead.
    rewarded(onReward, onFail) {
      onFail = onFail || (() => {});
      if (this.isGD) {
        if (!this.gd) { GG.ui.fakeAd(onReward); return; }
        this._rewardOk = false;
        // GameDistribution: reward only when SDK_REWARDED_WATCH_COMPLETE fired.
        this._gdAd('rewarded').then(() => { const ok = this._rewardOk; this._rewardOk = false; this.preloadRewarded(); if (ok) onReward(); else onFail(); });
        return;
      }
      if (!this.inst) { GG.ui.fakeAd(onReward); return; }
      this._ad('rewarded', onReward, onFail);
    },

    _ad(type, ok, fail) {
      let ended = false;
      const wasPlaying = this.playing;
      const end = (cb) => {
        if (ended) return; ended = true;
        GG.audio.setAd(false);
        if (wasPlaying) this.gameplayStart();
        cb();
      };
      this.gameplayStop();
      try {
        this.inst.ad.requestAd(type, {
          adStarted: () => { GG.audio.setAd(true); this.afterAd = true; },
          adFinished: () => end(ok),
          adError: () => end(fail),
        });
      } catch (e) { end(fail); }
    },

    // Progress storage: CrazyGames data module (synced to the player's account) or localStorage.
    getItem(k) {
      try { if (this.inst && this.inst.data) return this.inst.data.getItem(k); } catch (e) { /* fall through */ }
      try { return localStorage.getItem(k); } catch (e) { return null; }
    },
    setItem(k, v) {
      try { if (this.inst && this.inst.data) { this.inst.data.setItem(k, v); return; } } catch (e) { /* fall through */ }
      try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ }
    },
  };
})();
