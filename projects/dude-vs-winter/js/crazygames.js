/*
 * Dude vs Winter — optional CrazyGames HTML5 SDK bridge.
 * Completely inert unless the page is served from a crazygames.com / crazygames.cn
 * host (or opened with ?cg=1 for testing). Every SDK call is guarded so a missing
 * or failing SDK can never break gameplay.
 */
(function () {
  'use strict';
  const DVW = window.DVW = window.DVW || {};
  let sdk = null, ready = false;

  const isCG = (function () {
    try {
      if (!/^https?:$/.test(location.protocol)) return false;
      return /(^|\.)crazygames\.(com|cn)$/.test(location.hostname) || /[?&]cg=1\b/.test(location.search);
    } catch (e) { return false; }
  })();

  function loadSdk() {
    return new Promise((resolve) => {
      if (window.CrazyGames && window.CrazyGames.SDK) return resolve(window.CrazyGames.SDK);
      let done = false;
      const finish = () => { if (done) return; done = true; resolve(window.CrazyGames && window.CrazyGames.SDK ? window.CrazyGames.SDK : null); };
      try {
        const s = document.createElement('script');
        s.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
        s.async = true;
        s.onload = finish;
        s.onerror = finish;
        document.head.appendChild(s);
        setTimeout(finish, 4000);
      } catch (e) { finish(); }
    });
  }

  function init() {
    if (!isCG) return Promise.resolve(false);
    return loadSdk().then((s) => {
      sdk = s;
      if (!sdk) return false;
      return Promise.resolve(sdk.init()).then(() => { ready = true; return true; }).catch(() => false);
    }).catch(() => false);
  }

  function callGameplay(name) {
    if (!ready || !sdk || !sdk.game || typeof sdk.game[name] !== 'function') return;
    try { sdk.game[name](); } catch (e) { /* SDK must never break the game */ }
  }

  DVW.CrazyGames = {
    enabled: isCG,
    isReady: () => ready,
    init: init,
    loadingStart: function () { if (isCG && ready) callGameplay('loadingStart'); },
    loadingStop: function () { callGameplay('loadingStop'); },
    gameplayStart: function () { callGameplay('gameplayStart'); },
    gameplayStop: function () { callGameplay('gameplayStop'); },
    requestMidgameAd: function (onDone) {
      const done = typeof onDone === 'function' ? onDone : function () {};
      if (!ready || !sdk || !sdk.ad || typeof sdk.ad.requestAd !== 'function') { done(); return; }
      try {
        sdk.ad.requestAd('midgame', {
          adFinished: done,
          adError: done,
          adStarted: function () {}
        });
      } catch (e) { done(); }
    }
  };
})();
