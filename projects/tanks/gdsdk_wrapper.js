// ====================================================
//  GameDistribution SDK Wrapper — gdsdk_wrapper.js (ES5)
//  Interstitial / Midroll / Rewarded 광고 통합
//  주의: IIFE 금지 / Allman / snake_case
// ====================================================

var GDSDK =
{
    ready:      false,
    adPlaying:  false,
    debug:      false,
    _reward_cb: null,
    _skip_cb:   null,
    _stage_count: 0,    // 미드롤 카운터 — 매 스테이지 클리어시 증가
    _watchdog:  null    // 광고 후 복구 안전망 (60초)
};

// ── GD_OPTIONS — SDK 로드 전 글로벌로 정의 필수 ────────
var GD_OPTIONS =
{
    gameId: (typeof APP !== "undefined" && APP.gd_game_id) ? APP.gd_game_id : "",
    onEvent: function(event)
    {
        switch (event.name)
        {
            case "SDK_READY":
                GDSDK.ready = true;
                break;

            case "SDK_ERROR":
                // 광고 로드 실패 — adPlaying 복구 보장
                gdsdk_finalize_ad();
                break;

            case "SDK_GAME_PAUSE":
                // 재진입 가드 — 이미 재생중이면 중복 호출 방지
                if (GDSDK.adPlaying) return;
                GDSDK.adPlaying = true;
                ad_pause();
                break;

            case "SDK_GAME_START":
                gdsdk_finalize_ad();
                break;

            case "SDK_REWARDED_WATCH_COMPLETE":
                if (typeof GDSDK._reward_cb === "function")
                {
                    var cb = GDSDK._reward_cb;
                    GDSDK._reward_cb = null;
                    GDSDK._skip_cb   = null;
                    cb();
                }
                break;
        }
    }
};

// 광고 종료 복구 — 다중 안전망에서 모두 호출
function gdsdk_finalize_ad()
{
    if (GDSDK._watchdog)
    {
        clearTimeout(GDSDK._watchdog);
        GDSDK._watchdog = null;
    }
    if (GDSDK.adPlaying)
    {
        GDSDK.adPlaying = false;
        ad_resume();
    }
}

// 광고 시작 — 게임 일시정지 + 사운드 mute + 게임루프 정지 + 모바일 컨트롤 숨김
function ad_pause()
{
    // BGM / SFX mute (ON 상태였더라도 광고 중에는 강제 차단)
    if (typeof bgm_stop === "function") bgm_stop();

    // 게임 루프 정지 — game_loop 내부에서 GDSDK.adPlaying 체크하여 자동 중단
    if (typeof raf_id !== "undefined" && raf_id)
    {
        cancelAnimationFrame(raf_id);
        raf_id = 0;
    }

    // 모바일 가상 컨트롤 숨김 (광고 위에 비치는 것 방지)
    if (typeof mobile_show_controls === "function") mobile_show_controls(false);
}

// 광고 종료 — 게임 재개 + 사운드 복구 + 루프 재시작
function ad_resume()
{
    // 게임 루프 재시작
    if (typeof raf_id !== "undefined" && raf_id === 0 && typeof game_loop === "function")
    {
        raf_id = requestAnimationFrame(game_loop);
    }

    // BGM 복구 — 플레이 중 + BGM ON 상태일 때만
    if (typeof game_state !== "undefined" && typeof STATE_PLAYING !== "undefined"
        && game_state === STATE_PLAYING
        && typeof is_bgm_on !== "undefined" && is_bgm_on
        && typeof bgm_start === "function")
    {
        bgm_start();
    }

    // 모바일 가상 컨트롤 복구 (터치 단말일 때만)
    if (typeof APP !== "undefined" && APP.is_touch
        && typeof mobile_show_controls === "function")
    {
        mobile_show_controls(true);
    }
}

// ── 광고 중 입력 차단 (capture 단계) ────────────────────
//   game_root 영역 입력만 차단 — Skip Ad 등 SDK UI 클릭은 통과
function gdsdk_block_input(e)
{
    if (!GDSDK.adPlaying) return;
    var root = document.getElementById("screen_wrap");
    if (root && e.target && root.contains(e.target))
    {
        e.preventDefault();
        e.stopImmediatePropagation();
    }
}

document.addEventListener("keydown",    gdsdk_block_input, true);
document.addEventListener("keyup",      gdsdk_block_input, true);
document.addEventListener("mousedown",  gdsdk_block_input, true);
document.addEventListener("mouseup",    gdsdk_block_input, true);
document.addEventListener("click",      gdsdk_block_input, true);
document.addEventListener("touchstart", gdsdk_block_input, true);
document.addEventListener("touchend",   gdsdk_block_input, true);

// ── Public API ─────────────────────────────────────────

// 광고 호출 직전 — SDK 가 현재 viewport(특히 회전 후)를 정확히 측정하도록 강제
//   세로→가로 회전 직후 광고가 세로 기준으로 그려지는 문제 회피
function gdsdk_prep_viewport()
{
    try { window.dispatchEvent(new Event("resize")); } catch (e) {}
    // 일부 브라우저는 orientationchange 도 같이 — SDK 가 둘 중 하나라도 잡도록
    try { window.dispatchEvent(new Event("orientationchange")); } catch (e) {}
}

// Interstitial 광고 표시 — callback 은 광고 종료 후 호출 (성공/실패 무관)
GDSDK.showAd = function(callback)
{
    var done = function()
    {
        if (typeof callback === "function")
        {
            callback();
            callback = null;
        }
    };

    // SDK 미준비 / 로드 실패 시 즉시 콜백
    if (!GDSDK.ready || typeof gdsdk === "undefined" || typeof gdsdk.showAd !== "function")
    {
        done();
        return;
    }

    // 30초 timeout 안전망
    var timer = setTimeout(function()
    {
        gdsdk_finalize_ad();
        done();
    }, 30000);

    // 60초 watchdog — SDK 이벤트 누락 대비
    GDSDK._watchdog = setTimeout(function()
    {
        gdsdk_finalize_ad();
    }, 60000);

    // 회전 직후 viewport 갱신 강제 — 그리고 SDK 가 안정화할 시간 확보 (80ms)
    gdsdk_prep_viewport();
    setTimeout(function()
    {
        try
        {
            gdsdk.showAd("interstitial").then(function()
            {
                clearTimeout(timer);
                gdsdk_finalize_ad();
                done();
            }).catch(function()
            {
                clearTimeout(timer);
                gdsdk_finalize_ad();
                done();
            });
        }
        catch (e)
        {
            clearTimeout(timer);
            gdsdk_finalize_ad();
            done();
        }
    }, 80);
};

// Midroll — N 스테이지마다 호출 (game.js 에서 직접 카운트 후 호출)
GDSDK.showMidroll = function(callback)
{
    GDSDK.showAd(callback);
};

// Rewarded 광고 — 시청 완료 시 onReward, 스킵/실패 시 onSkip
GDSDK.showRewarded = function(onReward, onSkip)
{
    if (!GDSDK.ready || typeof gdsdk === "undefined" || typeof gdsdk.showAd !== "function")
    {
        if (typeof onSkip === "function") onSkip();
        return;
    }

    GDSDK._reward_cb = onReward;
    GDSDK._skip_cb   = onSkip;

    var timer = setTimeout(function()
    {
        gdsdk_finalize_ad();
        var cb = GDSDK._skip_cb;
        GDSDK._reward_cb = null;
        GDSDK._skip_cb   = null;
        if (typeof cb === "function") cb();
    }, 30000);

    GDSDK._watchdog = setTimeout(function()
    {
        gdsdk_finalize_ad();
    }, 60000);

    // 회전 직후 viewport 갱신 강제 + 80ms 안정화 지연
    gdsdk_prep_viewport();
    setTimeout(function()
    {
        try
        {
            gdsdk.showAd("rewarded").then(function()
            {
                // then 은 광고 종료 시점 — REWARDED_WATCH_COMPLETE 가 먼저 _reward_cb 를 비웠으면 보상 지급 완료된 상태
                clearTimeout(timer);
                gdsdk_finalize_ad();
                if (GDSDK._reward_cb === null && GDSDK._skip_cb !== null)
                {
                    // 보상 콜백 이미 발화 — skip 콜백은 호출하지 않음
                    GDSDK._skip_cb = null;
                }
                else if (GDSDK._skip_cb !== null)
                {
                    var cb = GDSDK._skip_cb;
                    GDSDK._reward_cb = null;
                    GDSDK._skip_cb   = null;
                    if (typeof cb === "function") cb();
                }
            }).catch(function()
            {
                clearTimeout(timer);
                gdsdk_finalize_ad();
                var cb = GDSDK._skip_cb;
                GDSDK._reward_cb = null;
                GDSDK._skip_cb   = null;
                if (typeof cb === "function") cb();
            });
        }
        catch (e)
        {
            clearTimeout(timer);
            gdsdk_finalize_ad();
            var cb = GDSDK._skip_cb;
            GDSDK._reward_cb = null;
            GDSDK._skip_cb   = null;
            if (typeof cb === "function") cb();
        }
    }, 80);
};

// ── SDK 스크립트 로드 (CDN, HTTPS) ─────────────────────
//   ?nogd=1 쿼리 시 로드 스킵 (로컬 테스트용)
function gdsdk_load_script()
{
    if (typeof location !== "undefined" && /[?&]nogd=1/.test(location.search))
    {
        return;
    }
    var s = document.createElement("script");
    s.src   = "data:text/javascript,void(0)";
    s.id    = "gamedistribution-jssdk";
    s.async = true;
    document.head.appendChild(s);
}

gdsdk_load_script();
