/* GameDistribution HTML5 SDK bridge. Keep this ahead of the game module. */
(function () {
  "use strict";

  var preRollDone = false;
  var busy = false;
  var sdkPaused = false;
  var pending = null;
  var noAdTimer = null;
  var maxAdTimer = null;
  var sawAdPause = false;
  var sdkReady = false;
  var signalReady;
  var whenReady = new Promise(function (resolve) { signalReady = resolve; });
  setTimeout(function () { signalReady(); }, 5000);

  function paused() {
    return busy || sdkPaused;
  }

  function notifyGame() {
    window.dispatchEvent(new CustomEvent("gd-ad-state", {
      detail: { paused: paused() }
    }));
  }

  function finishAd() {
    if (!pending) return;
    clearTimeout(noAdTimer);
    clearTimeout(maxAdTimer);
    noAdTimer = null;
    maxAdTimer = null;
    var done = pending;
    pending = null;
    busy = false;
    sdkPaused = false;
    notifyGame();
    done();
  }

  window.GDAds = {
    get paused() { return paused(); },
    get preRollDone() { return preRollDone; },
    get ready() { return sdkReady; },
    whenReady: whenReady,
    showPreRoll: function (done) {
      if (preRollDone) {
        done();
        return true;
      }
      if (busy) return false;
      preRollDone = true;
      return this.showInterstitial(done);
    },
    showInterstitial: function (done) {
      if (busy) return false;
      busy = true;
      sawAdPause = false;
      pending = typeof done === "function" ? done : function () {};
      notifyGame();
      // An unavailable ad must never strand the player on a disabled button.
      // A real ad announces SDK_GAME_PAUSE, so this fallback only covers no-fill.
      noAdTimer = setTimeout(function () {
        if (!sdkPaused) finishAd();
      }, 10000);
      maxAdTimer = setTimeout(finishAd, 90000);
      try {
        if (window.gdsdk && typeof window.gdsdk.showAd === "function") {
          Promise.resolve(window.gdsdk.showAd()).then(finishAd, finishAd);
        } else {
          finishAd();
        }
      } catch (error) {
        console.warn("GameDistribution ad request failed:", error);
        finishAd();
      }
      return true;
    }
  };

  window.GD_OPTIONS = {
    gameId: "a0cd11a6f942418d8d2c570ad27a9ef1",
    onEvent: function (event) {
      switch (event && event.name) {
        case "SDK_READY":
          sdkReady = true;
          signalReady();
          break;
        case "SDK_GAME_PAUSE":
          sdkPaused = true;
          if (pending) sawAdPause = true;
          notifyGame();
          break;
        case "SDK_GAME_START":
          sdkPaused = false;
          if (pending && sawAdPause) finishAd();
          else notifyGame();
          break;
        case "SDK_ERROR":
          sdkReady = false;
          signalReady();
          console.warn("GameDistribution SDK error:", event);
          finishAd();
          break;
        case "SDK_REWARDED_WATCH_COMPLETE":
          // No rewarded placement is offered; free hints and undos stay free.
          break;
      }
    }
  };

  var script = document.createElement("script");
  script.id = "gamedistribution-jssdk";
  script.src = "data:text/javascript,void(0)";
  script.async = true;
  script.onerror = function () {
    signalReady();
    console.warn("GameDistribution SDK did not load; the game remains playable.");
  };
  document.head.appendChild(script);

}());
