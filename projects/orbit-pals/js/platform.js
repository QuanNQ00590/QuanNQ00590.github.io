// Шар платформи. Зараз — CrazyGames SDK v3; без нього (локальний файл, інший сайт, офлайн) усе
// працює на заглушках: реклама «показується» миттєво, збереження — у localStorage.
// Документація: https://docs.crazygames.com/sdk/intro/
window.SSPlatform = (function () {
  'use strict';

  let sdk = null;          // window.CrazyGames.SDK, якщо доступний і не 'disabled'
  let env = 'none';
  let inGameplay = false;
  let adShowing = false;
  const adListeners = [];  // fn(isPlaying) — глушити звук і ставити на паузу під час реклами
  const muteListeners = []; // fn(muted) — налаштування порталу «вимкнути звук»
  // Реклама недоступна: Basic Launch (портал вимикає рекламу) або блокувальник реклами.
  // Тоді кнопки «за рекламу» ховаються, щоб гравці не тиснули марно (гра й так повністю проходиться).
  let adsAvailable = true;
  const availListeners = [];
  function setAdsAvailable(v) {
    if (adsAvailable === v) return;
    adsAvailable = v;
    availListeners.forEach((fn) => fn(v));
  }

  const call = (fn) => {
    try { return fn(); } catch (e) { return undefined; }
  };

  // Для якого порталу збірка: 'crazygames' (типово) або 'gd' (GameDistribution) — ставить tools/build.py
  const TARGET = window.SS_TARGET || 'crazygames';
  const GD_ID = window.SS_GD_ID || '';
  let gd = null;           // window.gdsdk, коли SDK GameDistribution готовий
  let gdRewardDone = false;

  const SDK_URL = "data:text/javascript,void(0)";
  const GD_SDK_URL = "data:text/javascript,void(0)";
  // Скільки максимум чекаємо SDK, перш ніж стартувати на заглушках (повільний мобільний інтернет)
  const SDK_TIMEOUT = 2500;

  // SDK потрібен лише на CrazyGames і для локального тесту (localhost — демо-реклама).
  // Деінде (локальна мережа, інші сайти, файл) він однаково 'disabled' — не тягнемо його зовсім.
  function sdkWanted() {
    if (TARGET !== 'crazygames') return false;
    const h = location.hostname;
    if (location.protocol === 'file:') return false;
    if (/^(localhost|127\.0\.0\.1)$/.test(h)) return true;
    if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) return false;
    return true;
  }

  const timeout = (ms) => new Promise((resolve) => setTimeout(() => resolve('timeout'), ms));

  // Скрипт вантажиться у фоні й не блокує сторінку
  function loadSdkScript() {
    return new Promise((resolve) => {
      if (window.CrazyGames && window.CrazyGames.SDK) {
        resolve(true);
        return;
      }
      const s = document.createElement('script');
      s.src = SDK_URL;
      s.async = true;
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }

  // Почати вантажити SDK одразу, паралельно з рештою файлів гри
  const timing = { scriptStart: performance.now() };
  const sdkScript = sdkWanted() ? loadSdkScript().then((ok) => { timing.scriptLoaded = performance.now(); return ok; }) : null;

  // ---------- GameDistribution ----------
  // Їхні вимоги: pre-roll (на кнопці Play) і mid-roll (між рівнями), лише після натискання кнопки;
  // частоту реклами обмежує сам SDK. Гра й звук — на паузі між SDK_GAME_PAUSE і SDK_GAME_START.
  function initGd() {
    return new Promise((resolve) => {
      let ready = false;
      window.GD_OPTIONS = {
        gameId: GD_ID,
        onEvent(event) {
          switch (event.name) {
            case 'SDK_READY':
              ready = true;
              gd = window.gdsdk || null;
              resolve();
              break;
            case 'SDK_GAME_PAUSE':
              setAd(true);
              break;
            case 'SDK_GAME_START':
              setAd(false);
              break;
            case 'SDK_REWARDED_WATCH_COMPLETE':
              gdRewardDone = true;
              break;
          }
        },
      };
      const s = document.createElement('script');
      s.id = 'gamedistribution-jssdk';
      s.src = GD_SDK_URL;
      s.async = true;
      s.onerror = () => resolve();
      document.head.appendChild(s);
      env = 'gd';
      // не тримаємо гру, якщо SDK повільний; реклама підхопиться, коли він стане готовий
      setTimeout(() => { if (!ready) { gd = window.gdsdk || null; resolve(); } }, SDK_TIMEOUT);
    });
  }

  function gdShow(type) {
    const api = gd || window.gdsdk;
    if (!api || typeof api.showAd !== 'function') return Promise.resolve(false);
    gdRewardDone = false;
    return Promise.race([
      Promise.resolve(type ? api.showAd(type) : api.showAd()).then(() => true, () => false),
      timeout(60000).then(() => false),
    ]).then((ok) => {
      setAd(false);
      return type === 'rewarded' ? ok && gdRewardDone : ok;
    });
  }

  async function init() {
    if (TARGET === 'gd') {
      await initGd();
      return;
    }
    if (!sdkScript) return;
    const started = Date.now();
    timing.initCalled = performance.now();
    const loaded = await Promise.race([sdkScript, timeout(SDK_TIMEOUT)]);
    const CG = loaded === true && window.CrazyGames && window.CrazyGames.SDK;
    if (CG) {
      try {
        const left = Math.max(500, SDK_TIMEOUT - (Date.now() - started));
        timing.initStart = performance.now();
        const res = await Promise.race([CG.init().then(() => 'ok'), timeout(left)]);
        timing.initDone = performance.now();
        env = res === 'ok' ? CG.environment : 'timeout';
        if (res === 'ok' && env !== 'disabled') sdk = CG;
      } catch (e) {
        sdk = null;
      }
    }
    if (sdk) {
      call(() => sdk.game.loadingStart());
      call(() => sdk.game.addSettingsChangeListener((s) => muteListeners.forEach((fn) => fn(!!s.muteAudio))));
      // блокувальник реклами — відомо одразу; Basic Launch — з'ясується на першому запиті реклами
      try {
        const blocked = await Promise.race([sdk.ad.hasAdblock(), timeout(1500)]);
        if (blocked === true) setAdsAvailable(false);
      } catch (e) { /* не критично */ }
    }
  }

  function setAd(playing) {
    adShowing = playing;
    adListeners.forEach((fn) => fn(playing));
  }

  // Реклама з поверненням результату: true лише якщо гравець додивився
  function requestAd(type) {
    if (TARGET === 'gd') return gdShow(type);
    return new Promise((resolve) => {
      if (!sdk) {
        resolve(true);
        return;
      }
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        setAd(false);
        resolve(ok);
      };
      try {
        sdk.ad.requestAd(type, {
          adStarted: () => setAd(true),
          adFinished: () => finish(true),
          adError: (err) => {
            const code = err && (err.code || err);
            if (code === 'adsDisabledBasicLaunch' || code === 'adblock') setAdsAvailable(false);
            finish(false, err);
          },
        });
      } catch (e) {
        finish(false);
      }
    });
  }

  return {
    init,
    timing,
    get env() { return env; },
    get hasSdk() { return !!sdk; },
    get adShowing() { return adShowing; },
    loadingDone() {
      if (sdk) call(() => sdk.game.loadingStop());
    },
    gameplayStart() {
      if (inGameplay) return;
      inGameplay = true;
      if (sdk) call(() => sdk.game.gameplayStart());
    },
    gameplayStop() {
      if (!inGameplay) return;
      inGameplay = false;
      if (sdk) call(() => sdk.game.gameplayStop());
    },
    // особливий момент (новий Pal) — портал може показати святкування
    happytime() {
      if (sdk) call(() => sdk.game.happytime());
    },
    // Реклама з винагородою: true — гравець додивився, видаємо винагороду
    rewardedAd() {
      return requestAd('rewarded');
    },
    // Міжрівнева реклама — ЛИШЕ у збірці для GameDistribution (там вона обов'язкова).
    // На CrazyGames її немає навмисно: там реклама лише добровільна, «за щось» (рішення власника гри).
    // Викликати лише з обробника натискання кнопки (Play / «Далі»); завжди завершується, навіть без реклами.
    breakAd() {
      return TARGET === 'gd' ? gdShow(null) : Promise.resolve(false);
    },
    // GameDistribution вимагає pre-roll на кнопці старту — тож новий гравець спершу бачить меню з Play
    get needsStartButton() { return TARGET === 'gd'; },
    get target() { return TARGET; },
    locale() {
      return sdk ? call(() => sdk.user.systemInfo.locale) || null : null;
    },
    muteAudio() {
      return sdk ? !!call(() => sdk.game.settings.muteAudio) : false;
    },
    // Сховище прогресу: на CrazyGames — їхній модуль data (синхронізується з акаунтом)
    storage() {
      return sdk ? call(() => sdk.data) || null : null;
    },
    onAd: (fn) => adListeners.push(fn),
    adsAvailable: () => adsAvailable,
    onAdsAvailability: (fn) => availListeners.push(fn),
    onMuteSetting: (fn) => muteListeners.push(fn),
  };
})();
