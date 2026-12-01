// ==================================================
// GameDistribution(AZE) SDK 래퍼 — ES5 전용
// interstitial / midroll / rewarded 광고 지원
// ==================================================

var GDSDK =
{
    ready:       false,    // SDK 로드 완료 여부
    adPlaying:   false,    // 광고 재생 중 여부 (게임 루프/입력 차단 플래그)
    debug:       false,    // 프로덕션은 false
    _reward_cb:  null,     // 보상형 광고 시청 완료 콜백
    _sfx_was_on: true,     // 광고 전 SFX 상태 백업
    _bgm_was_on: true      // 광고 전 BGM 상태 백업
};

// GD_OPTIONS — SDK 가 로드되기 전에 반드시 전역에 정의되어 있어야 한다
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
                break;

            case "SDK_ERROR":
                // SDK 에러도 광고가 끝난 것처럼 상태 복원 (안전망)
                if (GDSDK.adPlaying)
                {
                    GDSDK.adPlaying = false;
                    ad_resume();
                }
                break;

            case "SDK_GAME_PAUSE":
                // 중복 호출 방지 — SDK 가 같은 이벤트를 두 번 보낼 수 있음
                if (!GDSDK.adPlaying)
                {
                    GDSDK.adPlaying = true;
                    ad_pause();
                }
                break;

            case "SDK_GAME_START":
                if (GDSDK.adPlaying)
                {
                    GDSDK.adPlaying = false;
                    ad_resume();
                }
                break;

            case "SDK_REWARDED_WATCH_COMPLETE":
                // 보상 콜백 — 등록되어 있을 때만 호출
                if (typeof GDSDK._reward_cb === "function")
                {
                    var cb = GDSDK._reward_cb;
                    GDSDK._reward_cb = null;
                    cb();
                }
                break;
        }
    }
};

// 광고 시작 — BGM/SFX 묵음 + 게임 루프 중단
// 다중 안전망:
//  (1) bgm_audio.pause() + volume=0 (재생 호출이 늦게 들어와도 물리 무음)
//  (2) sfx_on = false (play_sfx 진입 자체를 차단)
//  (3) 모든 SFX 풀의 volume=0 (이미 재생 중인 SFX 도 즉시 무음)
function ad_pause()
{
    try
    {
        if (typeof bgm_on !== "undefined") { GDSDK._bgm_was_on = bgm_on; }
        if (typeof bgm_audio !== "undefined" && bgm_audio)
        {
            bgm_audio.pause();
            bgm_audio.volume = 0;
        }
    } catch (e) {}

    try
    {
        if (typeof sfx_on !== "undefined")
        {
            GDSDK._sfx_was_on = sfx_on;
            sfx_on = false;
        }
        // 진행 중인 SFX 인스턴스의 볼륨을 모두 0 으로 — 재생 중인 효과음도 즉시 무음
        if (typeof sfx_pool !== "undefined")
        {
            var name;
            for (name in sfx_pool)
            {
                if (!sfx_pool.hasOwnProperty(name)) { continue; }
                var pool = sfx_pool[name];
                var i;
                for (i = 0; i < pool.length; i++) { try { pool[i].volume = 0; } catch (e) {} }
            }
        }
    } catch (e) {}

    // 게임 루프 중단 — game_loop 내부에서 adPlaying 체크로 cancelAnimationFrame 호출됨
}

// 광고 종료 — 사운드 복구 + 게임 루프 재시작
function ad_resume()
{
    try
    {
        if (typeof sfx_on !== "undefined") { sfx_on = GDSDK._sfx_was_on; }
        // SFX 풀 볼륨 복구
        if (typeof sfx_pool !== "undefined" && typeof SFX_VOLUME !== "undefined")
        {
            var name;
            for (name in sfx_pool)
            {
                if (!sfx_pool.hasOwnProperty(name)) { continue; }
                var pool = sfx_pool[name];
                var i;
                for (i = 0; i < pool.length; i++) { try { pool[i].volume = SFX_VOLUME; } catch (e) {} }
            }
        }
    } catch (e) {}

    try
    {
        // BGM 볼륨 복구 후 씬에 맞춰 재생 상태 갱신
        if (typeof bgm_audio !== "undefined" && bgm_audio && typeof BGM_VOLUME !== "undefined")
        {
            bgm_audio.volume = BGM_VOLUME;
        }
        if (typeof refresh_bgm === "function" && typeof current_scene !== "undefined")
        {
            refresh_bgm(current_scene);
        }
    } catch (e) {}

    // 루프 재시작 (game_loop 가 cancel 한 상태)
    if (typeof raf_id !== "undefined" && raf_id === 0 && typeof game_loop === "function")
    {
        raf_id = requestAnimationFrame(game_loop);
    }
}

// 광고 중 입력 차단 — 게임 영역(#game_wrap) 내부 이벤트만 차단
// Skip Ad 등 광고 UI 클릭은 통과시켜야 한다
function gdsdk_block_input(e)
{
    if (!GDSDK.adPlaying) { return; }
    var root = document.getElementById("game_wrap");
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

// Interstitial 광고 호출 — 종료 후 done(success) 콜백 호출 (어떤 경우에도 한 번 호출 보장)
function gdsdk_show_ad(done)
{
    var finished = false;
    function finalize(success)
    {
        if (finished) { return; }
        finished = true;
        // 안전망 — SDK_GAME_START 이벤트가 누락된 경우에도 상태 복원
        if (GDSDK.adPlaying)
        {
            GDSDK.adPlaying = false;
            ad_resume();
        }
        if (typeof done === "function") { done(success); }
    }

    // 30초 타임아웃 — 광고가 응답 없을 때 게임이 멈춰버리지 않도록
    var t_timeout = setTimeout(function() { finalize(false); }, 30000);

    if (typeof gdsdk !== "undefined" && typeof gdsdk.showAd === "function")
    {
        // SDK_GAME_PAUSE 이벤트 도착 전 틈을 막기 위해 즉시 광고 상태로 전환
        // (이벤트 핸들러는 adPlaying 가 이미 true 면 중복 호출되지 않음)
        if (!GDSDK.adPlaying)
        {
            GDSDK.adPlaying = true;
            ad_pause();
        }
        try
        {
            gdsdk.showAd("interstitial").then(function()
            {
                clearTimeout(t_timeout);
                finalize(true);
            })["catch"](function()
            {
                clearTimeout(t_timeout);
                finalize(false);
            });
        }
        catch (e)
        {
            clearTimeout(t_timeout);
            finalize(false);
        }
    }
    else
    {
        // SDK 미로드 (nogd=1 등) — 광고 없이 즉시 진행
        clearTimeout(t_timeout);
        finalize(false);
    }
}

// Midroll 광고 (Interstitial 과 같은 호출)
function gdsdk_show_midroll(done)
{
    gdsdk_show_ad(done);
}

// Rewarded 광고 — 시청 완료 시 on_reward 호출, 스킵/실패 시 on_skip 호출
function gdsdk_show_rewarded(on_reward, on_skip)
{
    var finished  = false;
    var rewarded  = false;

    function finalize()
    {
        if (finished) { return; }
        finished = true;
        if (GDSDK.adPlaying)
        {
            GDSDK.adPlaying = false;
            ad_resume();
        }
        if (rewarded) { if (typeof on_reward === "function") { on_reward(); } }
        else          { if (typeof on_skip   === "function") { on_skip();   } }
    }

    // 60초 watchdog — 광고가 멈춰 게임이 영구 정지되는 사고 방지
    var t_timeout = setTimeout(finalize, 60000);

    if (typeof gdsdk !== "undefined" && typeof gdsdk.showAd === "function")
    {
        // SDK_GAME_PAUSE 이벤트 도착 전 틈을 막기 위해 즉시 광고 상태로 전환
        if (!GDSDK.adPlaying)
        {
            GDSDK.adPlaying = true;
            ad_pause();
        }

        // 보상 콜백 등록 — SDK_REWARDED_WATCH_COMPLETE 이벤트 발생 시 호출됨
        GDSDK._reward_cb = function()
        {
            rewarded = true;
            // 광고 종료(GAME_START 또는 showAd.then) 시점에 finalize 가 실행되므로 여기선 플래그만
        };

        try
        {
            gdsdk.showAd("rewarded").then(function()
            {
                clearTimeout(t_timeout);
                // 광고 닫힘 — 보상 이벤트가 이미 왔으면 reward, 아니면 skip 처리
                // SDK 가 보상 이벤트를 늦게 보내는 경우를 대비해 200ms 짧게 대기
                setTimeout(function()
                {
                    GDSDK._reward_cb = null;
                    finalize();
                }, 200);
            })["catch"](function()
            {
                GDSDK._reward_cb = null;
                clearTimeout(t_timeout);
                finalize();
            });
        }
        catch (e)
        {
            GDSDK._reward_cb = null;
            clearTimeout(t_timeout);
            finalize();
        }
    }
    else
    {
        // SDK 미로드 — 보상 없이 즉시 종료
        clearTimeout(t_timeout);
        finalize();
    }
}

// SDK 스크립트 로드 (CDN) — ?nogd=1 시 스킵 (로컬 테스트용)
function gdsdk_load_sdk()
{
    if (typeof location !== "undefined" && /[?&]nogd=1/.test(location.search)) { return; }
    var script = document.createElement("script");
    script.src   = "data:text/javascript,void(0)";
    script.id    = "gamedistribution-jssdk";
    script.async = true;
    document.head.appendChild(script);
}

gdsdk_load_sdk();
