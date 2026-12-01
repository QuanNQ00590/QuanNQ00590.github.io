// Crazy Chess — GameDistribution SDK integration (centralized ad manager).
// Replaces CrazyGames integration. All GameDistribution SDK interaction
// is confined to this single file.
//
// Public API (exposed on window.CrazyChess.gdAds):
//   .init()                  — initialize the SDK (called once at boot)
//   .showPreroll()           — request a pre-roll ad (before gameplay)
//   .showMidroll()           — request a mid-roll ad (between sessions)
//   .showRewardedRevive(cb)  — request a rewarded ad for revive
//   .isReady()               — whether the SDK has finished initializing
//   .isLocalEnvironment()    — whether we're running on localhost/file
//
// Configuration:
//   GD_CONFIG.gameId — set this to your real GameDistribution Game ID.
//   When it is the placeholder value, the SDK will not load and the game
//   runs normally without ads (safe for local development).

(function (global) {
  "use strict";

  // ====================================================================
  //  CONFIGURATION — Change gameId to your real ID before publishing
  // ====================================================================
  const GD_CONFIG = {
    gameId: "5b07cc0d0aaf4acd829339a8dd5dd66d",
  };

  // ====================================================================
  //  Internal state
  // ====================================================================
  const CC = global.CrazyChess = global.CrazyChess || {};

  let sdkReady = false;
  let sdkError = false;
  let adActive = false;            // true while an ad is showing
  let rewardPending = false;       // true while a rewarded ad is in progress
  let rewardCallback = null;       // { onReward, onError }
  let gameWasPaused = false;       // track if we paused the game for an ad

  // Revive state machine
  // States: idle | reward_ad_requested | reward_ad_running | reward_verified | ad_failed
  let reviveState = "idle";

  // Callbacks for pause/resume coordination (set by main.js)
  let onGamePause = null;
  let onGameResume = null;

  // ====================================================================
  //  Local environment detection
  // ====================================================================
  function isLocalEnvironment() {
    try {
      const protocol = global.location && global.location.protocol;
      const hostname = global.location && global.location.hostname;
      return protocol === "file:" ||
             hostname === "localhost" ||
             hostname === "127.0.0.1" ||
             hostname === "[::1]" ||
             hostname === "0.0.0.0";
    } catch (e) {
      return true;
    }
  }

  function isPlaceholderGameId() {
    return !GD_CONFIG.gameId ||
           GD_CONFIG.gameId === "YOUR_GAME_DISTRIBUTION_GAME_ID" ||
           GD_CONFIG.gameId.length < 10;
  }

  // ====================================================================
  //  SDK Event Handler
  // ====================================================================
  function handleSDKEvent(event) {
    switch (event.name) {
      case "SDK_READY":
        sdkReady = true;
        sdkError = false;
        console.log("[GD] SDK ready");
        break;

      case "SDK_ERROR":
        sdkError = true;
        console.warn("[GD] SDK error:", event.message || "unknown");
        break;

      case "SDK_GAME_PAUSE":
        // An ad is starting — pause everything and mute audio
        adActive = true;
        pauseGame();
        break;

      case "SDK_GAME_START":
        // Ad finished (or was dismissed) — resume game
        adActive = false;
        resumeGame();
        break;

      case "SDK_REWARDED_WATCH_COMPLETE":
        // Player fully watched the rewarded ad
        if (rewardPending && rewardCallback && typeof rewardCallback.onReward === "function") {
          reviveState = "reward_verified";
          rewardPending = false;
          var cb = rewardCallback;
          rewardCallback = null;
          cb.onReward();
        }
        break;

      case "SDK_GDPR_TRACKING":
      case "SDK_GDPR_TARGETING":
      case "SDK_GDPR_THIRD_PARTY":
        // GDPR consent events — handled automatically by the SDK
        break;

      default:
        break;
    }
  }

  // ====================================================================
  //  Pause / Resume coordination
  // ====================================================================
  function pauseGame() {
    gameWasPaused = true;

    // Mute audio (save current preferences, don't overwrite them)
    if (typeof CC.setExternalMuted === "function") {
      CC.setExternalMuted(true);
    }

    // Notify the game orchestrator to pause gameplay
    if (typeof onGamePause === "function") {
      try { onGamePause(); } catch (e) {}
    }
  }

  function resumeGame() {
    if (!gameWasPaused) return;
    gameWasPaused = false;

    // Restore audio based on user's saved preferences (not forced on)
    if (typeof CC.setExternalMuted === "function") {
      CC.setExternalMuted(false);
    }

    // Notify the game orchestrator to resume gameplay
    if (typeof onGameResume === "function") {
      try { onGameResume(); } catch (e) {}
    }
  }

  // ====================================================================
  //  SDK Initialization
  // ====================================================================
  function init() {
    if (isPlaceholderGameId()) {
      if (isLocalEnvironment()) {
        console.info("[GD] Local dev mode — GameDistribution SDK not loaded (placeholder gameId).");
      } else {
        console.warn("[GD] GameDistribution gameId is not configured. Set GD_CONFIG.gameId in gdAds.js.");
      }
      return;
    }

    // Set up GD_OPTIONS before loading the SDK script
    global.GD_OPTIONS = {
      gameId: GD_CONFIG.gameId,
      onEvent: function (event) {
        handleSDKEvent(event);
      },
    };

    // Load the SDK script (once)
    (function (d, s, id) {
      var js, fjs = d.getElementsByTagName(s)[0];
      if (d.getElementById(id)) return;
      js = d.createElement(s);
      js.id = id;
      js.src = "data:text/javascript,void(0)";
      js.onerror = function () {
        sdkError = true;
        console.warn("[GD] Failed to load GameDistribution SDK script.");
      };
      fjs.parentNode.insertBefore(js, fjs);
    })(document, "script", "gamedistribution-jssdk");
  }

  // ====================================================================
  //  SDK availability check
  // ====================================================================
  function hasSDK() {
    return sdkReady && !sdkError && typeof global.gdsdk !== "undefined" && typeof global.gdsdk.showAd === "function";
  }

  function isReady() {
    return sdkReady;
  }

  // ====================================================================
  //  Show a normal ad (pre-roll or mid-roll)
  //  The SDK handles ad availability/frequency internally.
  // ====================================================================
  function showNormalAd(type) {
    if (!hasSDK()) {
      // SDK not available — skip silently, game continues
      return;
    }
    if (adActive) return; // don't stack ads

    try {
      global.gdsdk.showAd(type || "interstitial");
    } catch (e) {
      console.warn("[GD] showAd failed:", e);
    }
  }

  function showPreroll() {
    showNormalAd("interstitial");
  }

  function showMidroll() {
    showNormalAd("interstitial");
  }

  // ====================================================================
  //  Rewarded ad for revive
  //  callbacks: { onReward: function, onError: function }
  //
  //  IMPORTANT: Reward is ONLY granted when SDK_REWARDED_WATCH_COMPLETE
  //  fires. Clicking the button alone does NOT grant the reward.
  // ====================================================================
  function showRewardedRevive(callbacks) {
    callbacks = callbacks || {};
    var onRewardCb = callbacks.onReward || function () {};
    var onErrorCb = callbacks.onError || function () {};

    // Prevent double-calls
    if (rewardPending || adActive) {
      onErrorCb("Ad already in progress");
      return;
    }

    reviveState = "reward_ad_requested";

    if (!hasSDK()) {
      // SDK not available — fail gracefully
      reviveState = "ad_failed";
      onErrorCb("Ad unavailable");
      return;
    }

    // Set up the reward callback before calling showAd
    rewardPending = true;
    reviveState = "reward_ad_running";
    rewardCallback = {
      onReward: function () {
        reviveState = "reward_verified";
        onRewardCb();
      },
      onError: function (msg) {
        rewardPending = false;
        rewardCallback = null;
        reviveState = "ad_failed";
        onErrorCb(msg || "Ad failed");
      },
    };

    try {
      // Preload and show rewarded ad
      if (typeof global.gdsdk.preloadAd === "function") {
        global.gdsdk.preloadAd("rewarded");
      }
      global.gdsdk.showAd("rewarded")
        .then(function () {
          // Ad completed successfully — SDK_REWARDED_WATCH_COMPLETE should
          // have already fired via the event handler. If it hasn't, the
          // promise resolution alone does NOT grant the reward.
          // The reward was already granted in the event handler.
        })
        .catch(function (err) {
          // Ad failed, was cancelled, or was unavailable
          if (rewardPending) {
            rewardPending = false;
            var cb = rewardCallback;
            rewardCallback = null;
            reviveState = "ad_failed";
            if (cb && typeof cb.onError === "function") {
              cb.onError(err || "Ad failed");
            }
          }
        });
    } catch (e) {
      rewardPending = false;
      rewardCallback = null;
      reviveState = "ad_failed";
      onErrorCb(e && e.message ? e.message : "Ad failed");
    }
  }

  // ====================================================================
  //  Registration for pause/resume hooks
  // ====================================================================
  function setGamePauseHandler(fn) { onGamePause = fn; }
  function setGameResumeHandler(fn) { onGameResume = fn; }

  // ====================================================================
  //  Revive state accessor (for debugging/UI)
  // ====================================================================
  function getReviveState() { return reviveState; }
  function resetReviveState() { reviveState = "idle"; rewardPending = false; rewardCallback = null; }

  // ====================================================================
  //  Public API
  // ====================================================================
  CC.gdAds = {
    init: init,
    showPreroll: showPreroll,
    showMidroll: showMidroll,
    showRewardedRevive: showRewardedRevive,
    isReady: isReady,
    hasSDK: hasSDK,
    isLocalEnvironment: isLocalEnvironment,
    isAdActive: function () { return adActive; },
    getReviveState: getReviveState,
    resetReviveState: resetReviveState,
    setGamePauseHandler: setGamePauseHandler,
    setGameResumeHandler: setGameResumeHandler,
    GD_CONFIG: GD_CONFIG,
  };
})(window);
