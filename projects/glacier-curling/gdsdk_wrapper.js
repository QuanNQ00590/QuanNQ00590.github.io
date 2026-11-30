// ==================================================
//  GameDistribution SDK 래퍼 — gdsdk_wrapper.js
//  ES5 전용 | AZE (GameDistribution) 광고 연동
// ==================================================

// 외부 공개 객체
var GDSDK =
{
    ready:        false,   // SDK 준비 완료 여부
    adPlaying:    false,   // 광고 재생 중 여부 — 게임 루프가 이 값을 검사
    debug:        false,   // 디버그 로그 출력 (프로덕션은 false)
    midrollEvery: 2        // 미드롤 광고 간격 (레벨 수)
};

// ----- 내부 상태 -----
var gd_level_count    = 0;      // 미드롤 레벨 카운터
var gd_session_done   = true;   // 현재 광고 세션이 정리 완료됐는지
var gd_session_cb     = null;   // 일반 / 미드롤 광고 종료 콜백
var gd_reward_cb      = null;   // 보상형 광고 — 시청 완료 콜백
var gd_skip_cb        = null;   // 보상형 광고 — 건너뜀 / 실패 콜백
var gd_reward_granted = false;  // 보상형 광고 시청 완료 여부
var gd_pause_guard    = false;  // SDK_GAME_PAUSE 재진입 가드
var gd_timeout_id     = 0;      // 30초 타임아웃 핸들
var gd_watchdog_id    = 0;      // 60초 워치독 핸들

// 디버그 로그 출력
function gd_log(msg)
{
    if (GDSDK.debug && window.console && console.log)
    {
        console.log("[GDSDK] " + msg);
    }
}

// 게임 화면 루트 — 광고 중 가리기 / 입력 차단 판정 기준
function gd_game_root()
{
    return document.getElementById("game_canvas");
}

// GameDistribution SDK 사용 가능 여부
function gd_sdk_available()
{
    return typeof window.gdsdk !== "undefined" &&
           window.gdsdk &&
           typeof window.gdsdk.showAd === "function";
}

// --------------------------------------------------
//  GD_OPTIONS — SDK 초기화 설정 (SDK 로드 전에 정의돼야 함)
// --------------------------------------------------
var GD_OPTIONS =
{
    gameId: (typeof APP !== "undefined" && APP.gd_game_id) ? APP.gd_game_id : "",
    debug:  GDSDK.debug,
    onEvent: function(event)
    {
        switch (event.name)
        {
            case "SDK_READY":
                GDSDK.ready = true;
                gd_log("SDK_READY");
                break;

            case "SDK_ERROR":
                GDSDK.ready = false;
                gd_log("SDK_ERROR");
                break;

            case "SDK_GAME_PAUSE":
                // 광고 시작 — 게임 정지 + 사운드 차단
                gd_ad_start();
                break;

            case "SDK_GAME_START":
                // 광고 종료 — 게임 재개 + 콜백 실행
                gd_finalize();
                break;

            case "SDK_REWARDED_WATCH_COMPLETE":
                // 보상형 광고 시청 완료
                gd_reward_granted = true;
                gd_log("REWARDED_WATCH_COMPLETE");
                break;
        }
    }
};

// --------------------------------------------------
//  광고 시작 / 종료 처리
// --------------------------------------------------

// 광고 시작 — SDK_GAME_PAUSE 에서 호출 (재진입 가드 적용)
function gd_ad_start()
{
    if (gd_pause_guard)
    {
        return;
    }
    gd_pause_guard = true;
    GDSDK.adPlaying = true;
    gd_log("ad start");

    // 게임 화면만 숨긴다 — SDK 광고 DOM 은 절대 건드리지 않는다
    var root = gd_game_root();
    if (root)
    {
        root.style.visibility = "hidden";
    }

    ad_pause();
}

// 광고 종료 정리 — 세션당 1회만 실행 (다중 안전망에서 중복 호출돼도 안전)
function gd_finalize()
{
    if (gd_session_done)
    {
        return;
    }
    gd_session_done = true;
    gd_log("finalize");

    if (gd_timeout_id)
    {
        clearTimeout(gd_timeout_id);
        gd_timeout_id = 0;
    }
    if (gd_watchdog_id)
    {
        clearTimeout(gd_watchdog_id);
        gd_watchdog_id = 0;
    }

    GDSDK.adPlaying = false;
    gd_pause_guard = false;

    // 게임 화면 복원
    var root = gd_game_root();
    if (root)
    {
        root.style.visibility = "visible";
    }

    // 광고 콜백 실행 — 게임 상태를 먼저 갱신한 뒤 루프를 재개한다
    gd_run_callbacks();

    // 사운드 / 게임 루프 복구
    ad_resume();
}

// 광고 종료 후 등록된 콜백 실행
function gd_run_callbacks()
{
    // 보상형 광고 — 시청 완료 여부로 분기
    if (gd_reward_cb || gd_skip_cb)
    {
        var rcb = gd_reward_cb;
        var scb = gd_skip_cb;
        gd_reward_cb = null;
        gd_skip_cb = null;

        if (gd_reward_granted)
        {
            if (typeof rcb === "function") { rcb(); }
        }
        else
        {
            if (typeof scb === "function") { scb(); }
        }
        return;
    }

    // 일반 / 미드롤 광고
    if (gd_session_cb)
    {
        var cb = gd_session_cb;
        gd_session_cb = null;
        if (typeof cb === "function") { cb(); }
    }
}

// 광고 세션 시작 — 안전망 타이머 설정
function gd_begin_session()
{
    gd_session_done = false;
    gd_reward_granted = false;

    // 안전망 1 — 30초 타임아웃 (SDK 이벤트 누락 대비)
    gd_timeout_id = setTimeout(function()
    {
        gd_log("30s timeout — 강제 종료");
        gd_finalize();
    }, 30000);

    // 안전망 2 — 60초 워치독 (최종 안전장치)
    gd_watchdog_id = setTimeout(function()
    {
        gd_log("60s watchdog — 강제 종료");
        gd_finalize();
    }, 60000);
}

// --------------------------------------------------
//  게임 일시정지 / 재개 (사운드 + 루프)
// --------------------------------------------------

// 광고 중 — 게임 사운드를 완전히 차단한다
function ad_pause()
{
    // 게임 루프는 loop() 안에서 GDSDK.adPlaying 검사로 스스로 멈춘다

    // 마스터 게인 0 — 효과음 / 절차적 BGM 차단
    if (typeof audio_master !== "undefined" && audio_master)
    {
        audio_master.gain.value = 0;
    }
    // 오디오 컨텍스트 일시정지
    if (typeof audio_ctx !== "undefined" && audio_ctx && audio_ctx.state === "running")
    {
        try { audio_ctx.suspend(); } catch (e) {}
    }
    // 파일 BGM (HTMLAudio) 정지
    if (typeof bgm_audio_element !== "undefined" && bgm_audio_element)
    {
        try { bgm_audio_element.pause(); } catch (e) {}
    }
}

// 광고 종료 후 — 게임 사운드 / 루프를 복구한다
function ad_resume()
{
    // 오디오 컨텍스트 재개
    if (typeof audio_ctx !== "undefined" && audio_ctx && audio_ctx.state === "suspended")
    {
        try { audio_ctx.resume(); } catch (e) {}
    }
    // 마스터 게인 복구
    if (typeof audio_master !== "undefined" && audio_master)
    {
        audio_master.gain.value = 1.0;
    }
    // 파일 BGM 복구 — BGM 설정이 켜져 있을 때만
    if (typeof bgm_on !== "undefined" && bgm_on &&
        typeof bgm_audio_element !== "undefined" && bgm_audio_element)
    {
        try { bgm_audio_element.play(); } catch (e) {}
    }
    // 게임 루프 재시작 — loop() 가 멈춰 raf_id 가 0 인 경우
    if (typeof raf_id !== "undefined" && raf_id === 0 && typeof loop === "function")
    {
        raf_id = requestAnimationFrame(loop);
    }
}

// --------------------------------------------------
//  공개 API — 광고 표시
// --------------------------------------------------

// 일반(Interstitial) 광고
GDSDK.showAd = function(callback)
{
    if (!gd_session_done)
    {
        // 이미 광고 세션 진행 중 — 중복 호출 무시
        return;
    }
    if (!gd_sdk_available())
    {
        // SDK 없음 — 광고 건너뛰고 즉시 콜백
        if (typeof callback === "function") { callback(); }
        return;
    }

    gd_begin_session();
    gd_session_cb = callback || null;
    gd_log("showAd interstitial");

    window.gdsdk.showAd("interstitial").then(function()
    {
        gd_finalize();
    }).catch(function()
    {
        gd_finalize();
    });
};

// 미드롤 광고 — N레벨마다 호출 (기본 2레벨)
GDSDK.showMidroll = function(callback)
{
    gd_level_count = gd_level_count + 1;
    if (gd_level_count % GDSDK.midrollEvery !== 0)
    {
        // 아직 미드롤 차례가 아님 — 광고 없이 콜백
        if (typeof callback === "function") { callback(); }
        return;
    }
    GDSDK.showAd(callback);
};

// 보상형(Rewarded) 광고
GDSDK.showRewarded = function(on_reward, on_skip)
{
    if (!gd_session_done)
    {
        // 이미 광고 세션 진행 중 — 중복 호출 무시
        return;
    }
    if (!gd_sdk_available())
    {
        // SDK 없음 — 보상 미지급으로 처리
        if (typeof on_skip === "function") { on_skip(); }
        else if (typeof on_reward === "function") { on_reward(); }
        return;
    }

    gd_begin_session();
    gd_reward_cb = on_reward || null;
    gd_skip_cb   = on_skip   || null;
    gd_log("showRewarded");

    window.gdsdk.showAd("rewarded").then(function()
    {
        gd_finalize();
    }).catch(function()
    {
        gd_finalize();
    });
};

// --------------------------------------------------
//  광고 중 입력 차단
//  - 키보드 입력은 광고 중 항상 차단
//  - 마우스 / 터치는 게임 캔버스 위의 입력만 차단 (Skip Ad 등 광고 UI 는 통과)
// --------------------------------------------------
function gd_block_input(e)
{
    if (!GDSDK.adPlaying)
    {
        return;
    }
    if (e.type === "keydown" || e.type === "keyup")
    {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
    }
    var root = gd_game_root();
    if (root && e.target && root.contains(e.target))
    {
        e.preventDefault();
        e.stopImmediatePropagation();
    }
}

document.addEventListener("keydown",    gd_block_input, true);
document.addEventListener("keyup",      gd_block_input, true);
document.addEventListener("mousedown",  gd_block_input, true);
document.addEventListener("mouseup",    gd_block_input, true);
document.addEventListener("click",      gd_block_input, true);
document.addEventListener("touchstart", gd_block_input, true);
document.addEventListener("touchend",   gd_block_input, true);

// --------------------------------------------------
//  SDK 로드 — ?nogd=1 이면 스킵 (테스트 / 프리뷰용)
// --------------------------------------------------
function gd_load_sdk()
{
    if (typeof location !== "undefined" && /[?&]nogd=1/.test(location.search))
    {
        gd_log("nogd=1 — SDK 로드 스킵");
        return;
    }
    var script = document.createElement("script");
    script.src = "data:text/javascript,void(0)";
    script.id = "gamedistribution-jssdk";
    script.async = true;
    document.head.appendChild(script);
}

gd_load_sdk();
