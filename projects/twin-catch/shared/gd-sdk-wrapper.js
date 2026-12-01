// GameDistribution(GD) SDK 공통 래퍼 — 2026-09 재작성
// -----------------------------------------------------------------------------
// 설계 근거는 전부 공식 문서다(REQUIREMENTS.md 의 S1~S8, A1~A11 참조).
//
//  * SDK <script> 는 이 파일이 아니라 index.html <head> 가 로드한다.
//    "Make sure that the SDK is loaded before your game starts or while your game is loaded.
//     Not after, and especially not by clicking a button within the game... Only load the SDK once!"
//    이 래퍼는 index.html 이 만들어 둔 이벤트 큐(window.__gdEventQueue)에 나중에 붙는다.
//
//  * 전면 광고는 gdsdk.showAd() — 무인자. (위키 원문)
//    프리롤/미드롤을 인자로 구분하는 방법은 없다. SDK 가 세션의 '첫 인터스티셜'을 자동으로
//    preroll 로 집계한다. 따라서 Play 버튼의 광고가 반드시 첫 showAd() 여야 한다.
//
//  * 빈도 제한은 우리가 하지 않는다.
//    "we regulate the ad-interval through the SDK, so users will only see an ad when the set
//     time-frame has passed." → 우리는 비게임플레이 버튼마다 그냥 호출하고, 거절은 조용히 삼킨다.
//
//  * 보상은 SDK_REWARDED_WATCH_COMPLETE 를 받았을 때만. .catch() 에서는 절대 지급 금지.
//
//  * SDK 가 없거나(광고차단기/오프라인/로컬) 늦어도 게임은 항상 정상 진행된다(graceful fail).
// -----------------------------------------------------------------------------

// SDK 가 준비될 때까지 최대 대기 시간(ms). 초과하면 광고 없이 게임을 시작한다.
// 프리롤을 기다리느라 유저를 붙잡아두는 시간보다 이탈이 더 비싸다.
const SDK_READY_TIMEOUT = 3000;

// 광고 한 건이 이 시간을 넘기면 포기하고 게임을 재개한다(SDK 가 응답을 안 주는 사고 대비).
const AD_WATCHDOG = 20000;

// mock 광고 오버레이 표시 시간(ms) — gameId 가 'mock' 일 때만 쓰이는 개발용 경로
const MOCK_AD_DURATION = 1500;

const GDAds = {
  _mock: false, // 개발용 mock 모드 (gameId === 'mock')
  _sdkOk: false, // 실제 SDK 가 살아있는지
  _settled: false, // init 프로미스가 확정됐는지
  _adInProgress: false,
  _rewardedComplete: false,
  _onPause: () => {},
  _onResume: () => {},
  _onGdpr: () => {},
  ready: Promise.resolve(), // init() 이 덮어씀. 항상 resolve 되고 reject 하지 않는다.

  // opts.onPause  : 광고가 뜨기 직전 (게임 정지 + 음소거)  — SDK_GAME_PAUSE
  // opts.onResume : 광고가 끝났을 때 (Tap to continue 표시) — SDK_GAME_START
  // opts.onGdpr   : GDPR 이벤트(name) 전달
  init(opts = {}) {
    this._onPause = typeof opts.onPause === 'function' ? opts.onPause : () => {};
    this._onResume = typeof opts.onResume === 'function' ? opts.onResume : () => {};
    this._onGdpr = typeof opts.onGdpr === 'function' ? opts.onGdpr : () => {};

    const gameId = (window.GD_OPTIONS && window.GD_OPTIONS.gameId) || '';
    this._mock = gameId === 'mock';

    if (this._mock) {
      console.info('[GDAds] mock 모드. 실제 광고는 호출되지 않습니다.');
      this.ready = Promise.resolve();
      return this.ready;
    }

    this.ready = new Promise((resolve) => {
      const settle = (ok) => {
        if (this._settled) return;
        this._settled = true;
        this._sdkOk = ok;
        resolve(ok);
      };

      // index.html 이 쌓아둔 이벤트를 넘겨받고, 이후 이벤트도 직접 받는다.
      window.__gdOnEvent = (event) => this._handleEvent(event, settle);
      const queued = window.__gdEventQueue || [];
      window.__gdEventQueue = [];
      queued.forEach((e) => this._handleEvent(e, settle));

      // SDK 스크립트가 아예 안 뜨는 경우(광고차단기/오프라인/로컬 테스트) 대비 타임아웃
      setTimeout(() => {
        if (!this._settled) {
          console.warn('[GDAds] SDK 준비 타임아웃 — 광고 없이 진행합니다.');
          settle(false);
        }
      }, SDK_READY_TIMEOUT);
    });

    return this.ready;
  },

  _handleEvent(event, settle) {
    if (!event || !event.name) return;
    switch (event.name) {
      case 'SDK_READY':
        // 보상형 미리 로드(권장). 실패해도 무시 — 보상형은 선택 기능이다.
        try {
          if (window.gdsdk && typeof window.gdsdk.preloadAd === 'function') {
            window.gdsdk.preloadAd('rewarded').catch(() => {});
          }
        } catch (e) {}
        if (settle) settle(true);
        break;

      case 'SDK_ERROR':
        console.warn('[GDAds] SDK_ERROR — 광고 없이 진행합니다.', event);
        if (settle) settle(false);
        break;

      // 광고가 화면에 뜨기 직전 → 게임 일시정지 + 음소거 (GD 필수)
      case 'SDK_GAME_PAUSE':
        this._onPause();
        break;

      // 광고 종료 → 게임 쪽에서 "Tap to continue" 화면을 띄운다 (자동 재개 금지, GD 필수)
      case 'SDK_GAME_START':
        this._onResume();
        break;

      // 보상형을 끝까지 시청함 → 이때만 보상 지급
      case 'SDK_REWARDED_WATCH_COMPLETE':
        this._rewardedComplete = true;
        break;

      // ⚠️ GD 위키는 이 3개를 이벤트 목록에 올려두었지만, 실제 SDK 번들
      //    (@bygd/gd-sdk-pes 1.43.58, 2026-06-18 게시)에는 'GDPR' 문자열이 하나도 없다.
      //    (2026-09-15 소스 직접 확인) 현재는 발화되지 않는 것으로 보이나, 우리 쪽에서 할 일이
      //    없는 이벤트라 향후 부활에 대비해 핸들러만 남겨 둔다.
      case 'SDK_GDPR_TRACKING':
      case 'SDK_GDPR_TARGETING':
      case 'SDK_GDPR_THIRD_PARTY':
        // 이 게임은 트래킹/서드파티 서비스를 전혀 쓰지 않으므로 실질 동작은 없다.
        this._onGdpr(event.name);
        break;

      // 실제 SDK 가 내보내는데 위키에 문서화되지 않은 이벤트들(참고용 — 동작 없음):
      //   SDK_CANCELED / SDK_MANAGER_READY / SDK_REQUEST / SDK_REWARDED_SET / SDK_IGS_PROXY
      //   SDK_IMPLEMENTED — GD 가 SDK 통합을 검증할 때 쓰는 신호. 게임이 GD 도메인/ iframe 안에서
      //   실행될 때 /game/v2/hasapi/<gameId> 를 호출하고 부모 창에 GD_SDK_IMPLEMENTED 를 postMessage 한다.
      //   → 그래서 통합 검증은 반드시 GD 포털의 iframe 안에서 해야 한다(RESUBMIT.md 3단계).

      default:
        break;
    }
  },

  // SDK 준비를 기다린다. 반환값은 '실제 광고를 부를 수 있는가'.
  async waitReady() {
    try {
      return await this.ready;
    } catch (e) {
      return false;
    }
  },

  // 전면(인터스티셜). 프리롤/미드롤 공용 — SDK 가 세션 첫 호출을 preroll 로 집계한다.
  // 항상 resolve 한다. 광고가 안 떠도 게임은 계속되어야 한다.
  showInterstitial() {
    return this._showAd('interstitial');
  },

  // 보상형. '끝까지 봤는가' 를 boolean 으로 반환.
  showRewarded() {
    return this._showAd('rewarded');
  },

  // 플랫폼 라이프사이클(CrazyGames 래퍼와 동일한 인터페이스). GD 에는 없는 개념이라 no-op.
  gameplayStart() {},
  gameplayStop() {},
  loadingStop() {},

  async _showAd(type) {
    if (this._adInProgress) return false;
    this._adInProgress = true;

    // 워치독: SDK 가 영영 응답하지 않아도 게임이 잠기지 않게 한다.
    let watchdog = null;
    const armWatchdog = () =>
      new Promise((resolve) => {
        watchdog = setTimeout(() => {
          console.warn('[GDAds] 광고 워치독 발동 — 게임을 재개합니다.');
          resolve('timeout');
        }, AD_WATCHDOG);
      });

    try {
      if (this._mock) return await this._showMockAd(type);

      // SDK 존재 확인 (위키: "Make sure to check if the gdsdk instance exists and the showAd
      // method exists as well. In case the SDK script goes offline or when adblocker stops it")
      if (typeof window.gdsdk === 'undefined' || typeof window.gdsdk.showAd !== 'function') {
        return false;
      }

      if (type === 'rewarded') {
        this._rewardedComplete = false;
        const r = await Promise.race([window.gdsdk.showAd('rewarded'), armWatchdog()]);
        if (r === 'timeout') this._onResume();
        // 보상은 SDK_REWARDED_WATCH_COMPLETE 로만 판정한다.
        return this._rewardedComplete;
      }

      const r = await Promise.race([window.gdsdk.showAd(), armWatchdog()]);
      if (r === 'timeout') this._onResume();
      return r !== 'timeout';
    } catch (e) {
      // 빈도 제한("The advertisement was requested too soon."), 재고 없음, 광고차단기 등.
      // 전부 정상적인 상황이다. 게임은 그대로 진행한다.
      console.info('[GDAds] 광고를 표시하지 않았습니다(무시하고 진행):', e && e.message ? e.message : e);
      // SDK_GAME_PAUSE 가 이미 왔는데 SDK_GAME_START 가 안 올 수도 있으므로 확실히 풀어준다.
      this._onResume();
      return false;
    } finally {
      if (watchdog) clearTimeout(watchdog);
      this._adInProgress = false;
    }
  },

  // --- 개발용 mock (gameId === 'mock' 일 때만) --------------------------------
  _showMockAd(type) {
    return new Promise((resolve) => {
      this._onPause();
      const overlay = this._createMockOverlay(type);
      document.body.appendChild(overlay);
      setTimeout(() => {
        overlay.remove();
        if (type === 'rewarded') this._rewardedComplete = true;
        this._onResume();
        resolve(true);
      }, MOCK_AD_DURATION);
    });
  },

  _createMockOverlay(type) {
    const el = document.createElement('div');
    const label = type === 'rewarded' ? 'Rewarded Ad (mock)' : 'Interstitial Ad (mock)';
    el.setAttribute('data-gd-mock-ad', '1');
    el.style.cssText = [
      'position:fixed',
      'inset:0',
      'z-index:99999',
      'display:flex',
      'flex-direction:column',
      'align-items:center',
      'justify-content:center',
      'gap:12px',
      'background:rgba(0,0,0,0.88)',
      'color:#fff',
      'font-family:system-ui,-apple-system,sans-serif',
      'font-size:22px',
      'text-align:center',
      'user-select:none',
    ].join(';');
    el.innerHTML =
      '<div style="font-size:14px;letter-spacing:2px;opacity:0.6">ADVERTISEMENT</div>' +
      '<div>' + label + '</div>';
    return el;
  },
};

export default GDAds;
