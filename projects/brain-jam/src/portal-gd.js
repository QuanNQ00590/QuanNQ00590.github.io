// portal-gd.js — та же обёртка Portal, но под GameDistribution.
// Файл ПОДМЕНЯЕТ src/portal.js в GD-сборке (tools/build-gd.js), игра ничего не знает
// о том, на каком она портале: наружу торчит ровно тот же API, что у CrazyGames-версии.
//
// Отличия GD от CrazyGames, из-за которых нужен отдельный файл:
//  - SDK хочет gameId в window.GD_OPTIONS ДО вставки скрипта, поэтому скрипт
//    инжектим сами отсюда, а не тегом в <head>;
//  - у GD нет облачного хранилища и нет портальной кнопки mute → localStorage и no-op;
//  - GD ТРЕБУЕТ preroll перед началом игры, у CrazyGames такого типа рекламы нет.
window.Portal = (() => {
  const GAME_ID = 'fb9c4948f0634680bcb4fc5b5b22174e';   // подставляется сборщиком
  const MIN_GAP_MS = 3 * 60 * 1000;   // держим тот же интервал, что и на CrazyGames
  const READY_TIMEOUT = 8000;         // не дождались SDK_READY — играем без рекламы
  // Два таймаута вместо одного: ждать НАЧАЛА ролика можно только чуть-чуть (иначе игрок
  // сидит перед мёртвой кнопкой), а вот начавшийся ролик надо досмотреть до конца.
  const START_TIMEOUT = 8000;         // ролик не начался — пускаем в игру (как в CG-обёртке)
  const FINISH_TIMEOUT = 120000;      // начался, но промис завис — страховка от вечной паузы

  let sdk = null;
  let env = 'none';                   // none | gamedistribution | disabled
  let lastAdAt = 0;
  let adOpen = false;
  let prerollDone = false;
  let rewardedReady = false;
  let rewardedWatched = false;
  let onPause = null, onResume = null; // колбэки текущего показа, дёргаются событиями SDK

  let resolveReady;
  const readyPromise = new Promise((r) => { resolveReady = r; });

  window.GD_OPTIONS = {
    gameId: GAME_ID,
    onEvent(event) {
      switch (event.name) {
        case 'SDK_READY':
          sdk = window.gdsdk || null;
          env = sdk ? 'gamedistribution' : 'disabled';
          resolveReady(env);
          break;
        case 'SDK_ERROR':
          env = 'disabled';
          resolveReady(env);
          break;
        case 'SDK_GAME_PAUSE':                       // ролик начался
          try { if (onPause) onPause(); } catch (e) {}
          break;
        case 'SDK_GAME_START':                       // ролика больше нет
          try { if (onResume) onResume(); } catch (e) {}
          break;
        case 'SDK_REWARDED_WATCH_COMPLETE':
          rewardedWatched = true;
          break;
      }
    },
  };

  function inject() {
    if (document.getElementById('gamedistribution-jssdk')) return;
    const s = document.createElement('script');
    s.id = 'gamedistribution-jssdk';
    s.src = "data:text/javascript,void(0)";
    s.onerror = () => { env = 'disabled'; resolveReady(env); };
    document.head.appendChild(s);
  }

  async function init() {
    inject();
    const timeout = new Promise((r) => setTimeout(() => r('disabled'), READY_TIMEOUT));
    env = await Promise.race([readyPromise, timeout]);
    if (env !== 'gamedistribution') sdk = null;
    // rewarded положено прогревать заранее, иначе по клику игрок ждёт загрузку ролика
    if (sdk && typeof sdk.preloadAd === 'function') {
      sdk.preloadAd('rewarded').then(() => { rewardedReady = true; }).catch(() => {});
    }
    return env;
  }

  const ready = () => !!sdk;
  const canShowAd = () => ready() && !adOpen && Date.now() - lastAdAt >= MIN_GAP_MS;

  // Общий показ. onStart — заглушить звук и встать на паузу, onEnd(shown) — продолжить.
  // onEnd вызывается ВСЕГДА, даже если рекламы не было: на нём висит продолжение игры.
  function requestAd(type, onStart, onEnd) {
    if (!ready() || adOpen) { onEnd(false); return; }
    let finished = false;
    let started = false;
    const done = (shown) => {
      if (finished) return;
      finished = true; adOpen = false; lastAdAt = Date.now();
      onPause = onResume = null;
      try { onEnd(shown); } catch (e) { /* игра важнее рекламы */ }
    };
    let guard = setTimeout(() => done(false), START_TIMEOUT);
    onPause = () => {                    // SDK_GAME_PAUSE = ролик реально пошёл
      started = true;
      clearTimeout(guard);
      guard = setTimeout(() => done(started), FINISH_TIMEOUT);
      try { onStart(); } catch (e) {}
    };
    onResume = () => {};                 // завершение ловим промисом, чтобы не задвоить
    try {
      adOpen = true;
      rewardedWatched = false;
      const p = type === 'rewarded' ? sdk.showAd('rewarded') : sdk.showAd();
      Promise.resolve(p)
        .then(() => { clearTimeout(guard); done(type === 'rewarded' ? rewardedWatched : true); })
        .catch(() => { clearTimeout(guard); done(false); });
    } catch (e) { clearTimeout(guard); done(false); }
  }

  function midgame(onStart, onEnd) {
    if (!canShowAd()) { onEnd(false); return; }
    requestAd('midgame', onStart, onEnd);
  }

  // За rewarded игрок нажал сам — интервал не проверяем, это его выбор.
  // Награду отдаём только если GD прислал SDK_REWARDED_WATCH_COMPLETE (досмотрел).
  function rewarded(onStart, onEnd) {
    requestAd('rewarded', onStart, (shown) => {
      onEnd(shown);
      if (sdk && typeof sdk.preloadAd === 'function') {          // греем следующий
        rewardedReady = false;
        sdk.preloadAd('rewarded').then(() => { rewardedReady = true; }).catch(() => {});
      }
    });
  }

  // Preroll — обязательное для GD: один ролик по первому клику Play.
  // Только по клику игрока, автоплей до жеста браузер всё равно зарежет.
  function preroll(onStart, onEnd) {
    if (prerollDone || !ready()) { onEnd(false); return; }
    prerollDone = true;
    requestAd('midgame', onStart, onEnd);
  }

  // У GD нет облачного сейва — просто localStorage за тем же API.
  const storage = {
    getItem(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    setItem(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };

  const noop = () => {};
  return {
    init, ready, canShowAd, midgame, rewarded, preroll, storage,
    onMuteChange: noop,                 // у GD нет своей кнопки звука
    loadingStart: noop, loadingStop: noop,
    gameplayStart: noop, gameplayStop: noop,
    happytime: noop, progress: noop,    // всё это телеметрия CrazyGames, у GD её нет
    get env() { return env; },
    get rewardedReady() { return rewardedReady; },
  };
})();
