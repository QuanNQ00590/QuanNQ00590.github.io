const GDWrapper = (function () {
  let ready = false;
  let adShowing = false;
  let rewardCallback = null;
  let rewardFailCallback = null;
  let rewardedReady = false;

  function getSDK() {
    return window.gdsdk || (window.GD_OPTIONS && window.GD_OPTIONS.sdk) || null;
  }

  function isLocalDev() {
    var h = location.hostname;
    return h === "localhost" || h === "127.0.0.1" || h === "[::1]";
  }

  function init(onReady) {
    if (isLocalDev()) {
      ready = true;
      if (onReady) onReady();
      return;
    }
    const check = setInterval(function () {
      const sdk = getSDK();
      if (sdk) {
        clearInterval(check);
        ready = true;
        preloadRewarded();
        if (onReady) onReady();
      }
    }, 200);
    setTimeout(function () { clearInterval(check); }, 15000);
  }

  function preloadRewarded() {
    if (isLocalDev()) return;
    const sdk = getSDK();
    if (!sdk || !sdk.preloadAd) return;
    sdk.preloadAd("rewarded")
      .then(function () { rewardedReady = true; })
      .catch(function () { rewardedReady = false; });
  }

  function isReady() { return ready; }
  function isAdShowing() { return adShowing; }
  function isRewardedReady() { return rewardedReady; }

  function clearRewardHandlers() {
    rewardCallback = null;
    rewardFailCallback = null;
  }

  function finishAd() {
    adShowing = false;
    preloadRewarded();
  }

  function showInterstitial(onDone) {
    showAd("interstitial", onDone, false);
  }

  function showRewarded(onReward, onFail) {
    rewardCallback = onReward || null;
    rewardFailCallback = onFail || null;
    showAd("rewarded", function (ok) {
      if (!ok && rewardFailCallback) rewardFailCallback();
      if (!ok) clearRewardHandlers();
    }, true);
  }

  function showAd(type, onDone, waitForRewardEvent) {
    const sdk = getSDK();
    var finished = false;
    var rewarded = type === "rewarded";

    function done(ok) {
      if (finished) return;
      if (rewarded && waitForRewardEvent && ok) return;
      finished = true;
      finishAd();
      if (onDone) onDone(ok);
    }

    if (isLocalDev()) {
      if (onDone) onDone(false);
      return;
    }

    if (!sdk || !sdk.showAd) {
      done(false);
      return;
    }

    adShowing = true;
    var timer = setTimeout(function () { done(false); }, rewarded ? 90000 : 3500);
    sdk.showAd(type)
      .then(function () {
        clearTimeout(timer);
        if (!rewarded || !waitForRewardEvent) done(true);
      })
      .catch(function () {
        clearTimeout(timer);
        done(false);
      });
  }

  function onEvent(event) {
    if (!event) return;
    if (event.name === "SDK_GAME_PAUSE") adShowing = true;
    if (event.name === "SDK_GAME_START") {
      if (rewardCallback) {
        if (rewardFailCallback) rewardFailCallback();
        clearRewardHandlers();
      }
      finishAd();
    }
    if (event.name === "SDK_REWARDED_WATCH_COMPLETE") {
      if (rewardCallback) {
        var cb = rewardCallback;
        clearRewardHandlers();
        finishAd();
        cb(true);
      }
    }
  }

  return {
    init, isReady, isAdShowing, isRewardedReady,
    showInterstitial, showRewarded, preloadRewarded, onEvent
  };
})();
