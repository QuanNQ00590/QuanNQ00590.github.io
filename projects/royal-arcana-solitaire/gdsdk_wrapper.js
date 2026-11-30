/* ================================================== */
/*  GameDistribution SDK Wrapper - gdsdk_wrapper.js    */
/*  ES5 only | AZE (GameDistribution) 플랫폼 연동       */
/*                                                     */
/*  Public API:                                        */
/*    GDSDK.show_interstitial(callback)                */
/*    GDSDK.show_rewarded(on_reward, on_skip)          */
/*    GDSDK.show_midroll(callback)                     */
/*    GDSDK.adPlaying  (boolean)                       */
/*    GDSDK.ready      (boolean)                       */
/*                                                     */
/*  설계 원칙:                                          */
/*    광고 iframe / SDK 가 만든 DOM 은 절대 만지지 않는다. */
/*    SDK 의 Skip Ad / Resume 버튼 같은 자체 UI 가 우리가  */
/*    강제로 입힌 인라인 스타일에 묻혀버리는 사고가 난다.   */
/*    우리는 게임 상태 / 사운드 / 입력만 관리한다.        */
/* ================================================== */

var GDSDK =
{
    ready:       false,
    adPlaying:   false,
    debug:       false,
    _reward_cb:  null,
    _skip_cb:    null,
    _watchdog:   null
};

/* -------------------------------------------------- */
/*  GD_OPTIONS - SDK 초기화 설정                        */
/* -------------------------------------------------- */
var GD_OPTIONS =
{
    gameId:  (typeof APP !== 'undefined') ? (APP.gd_game_id || '') : '',
    debug:   GDSDK.debug,
    onEvent: function (event)
    {
        if (GDSDK.debug) { console.log('[GDSDK]', event.name); }

        switch (event.name)
        {
            case 'SDK_READY':
                GDSDK.ready = true;
                break;

            case 'SDK_ERROR':
                console.error('[GDSDK] error:', event.message || '');
                break;

            case 'SDK_GAME_PAUSE':
                if (!GDSDK.adPlaying)
                {
                    GDSDK.adPlaying = true;
                    ad_pause();
                }
                break;

            case 'SDK_GAME_START':
                /* 광고 종료 */
                if (GDSDK.adPlaying)
                {
                    GDSDK.adPlaying = false;
                    ad_resume();
                }
                break;

            case 'SDK_REWARDED_WATCH_COMPLETE':
                if (typeof GDSDK._reward_cb === 'function')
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

/* -------------------------------------------------- */
/*  Watchdog - SDK 가 SDK_GAME_START 를 누락해서        */
/*  adPlaying 이 영원히 잠기는 사고를 막는 안전망        */
/* -------------------------------------------------- */
function gd_arm_watchdog()
{
    if (GDSDK._watchdog) { clearTimeout(GDSDK._watchdog); }
    GDSDK._watchdog = setTimeout(function ()
    {
        GDSDK._watchdog = null;
        if (GDSDK.adPlaying)
        {
            console.warn('[GDSDK] watchdog: adPlaying 상태 강제 해제');
            GDSDK.adPlaying = false;
            ad_resume();
        }
    }, 60000);
}

function gd_disarm_watchdog()
{
    if (GDSDK._watchdog)
    {
        clearTimeout(GDSDK._watchdog);
        GDSDK._watchdog = null;
    }
}

/* -------------------------------------------------- */
/*  광고 시작 - 게임 일시정지 + 보드 숨김                */
/* -------------------------------------------------- */
function ad_pause()
{
    /* 게임 진행 중지 */
    if (typeof game_state !== 'undefined') { game_state.paused = true; }

    /* 사운드 음소거 */
    if (typeof sound_enabled !== 'undefined' && sound_enabled
        && typeof audio_ctx !== 'undefined' && audio_ctx
        && audio_ctx.state === 'running')
    {
        try { audio_ctx.suspend(); } catch (e) {}
    }

    /* 프리뷰 정지 */
    if (typeof preview_stop === 'function') { preview_stop(); }

    /* 게임 보드 숨김 - 광고 뒤에 게임이 비치는 것을 방지 */
    var game_root = document.getElementById('game_root');
    if (game_root) { game_root.style.visibility = 'hidden'; }

    /* SDK 이벤트 누락 시를 대비한 워치독 */
    gd_arm_watchdog();
}

/* -------------------------------------------------- */
/*  광고 종료 - 게임 재개 + 보드 표시                    */
/* -------------------------------------------------- */
function ad_resume()
{
    gd_disarm_watchdog();

    /* 사운드 복원 */
    if (typeof audio_ctx !== 'undefined' && audio_ctx
        && audio_ctx.state === 'suspended')
    {
        try { audio_ctx.resume(); } catch (e) {}
    }

    /* 게임 진행 재개 - 단, pause 메뉴가 떠 있으면 paused 유지 */
    if (typeof game_state !== 'undefined')
    {
        var pause_visible = false;
        var po = document.getElementById('pause_overlay');
        if (po && !po.classList.contains('hidden')) { pause_visible = true; }
        if (!pause_visible)
        {
            game_state.paused = false;
            if (game_state.start_time)
            {
                game_state.start_time = Date.now() - game_state.elapsed_ms;
            }
        }
    }

    /* 게임 보드 다시 표시 */
    var game_root = document.getElementById('game_root');
    if (game_root) { game_root.style.visibility = ''; }

    /* 메인 메뉴라면 프리뷰 재개 */
    var main_menu = document.getElementById('main_menu_overlay');
    if (main_menu && !main_menu.classList.contains('hidden')
        && typeof preview_start === 'function')
    {
        preview_start();
    }
}

/* -------------------------------------------------- */
/*  광고 중 입력 차단 (capture 단계)                    */
/*  game_root 내부 이벤트만 차단하고                     */
/*  광고 UI (Skip Ad / 닫기 버튼 등) 클릭은 통과시킨다.   */
/*  game_root 는 광고 중 visibility:hidden 이라 사용자가  */
/*  클릭할 수 없지만, 게임 input 핸들러가 document 레벨에  */
/*  걸려 있을 수 있어 capture 단계에서 한 번 더 거른다.   */
/* -------------------------------------------------- */
function gdsdk_block_input(e)
{
    if (!GDSDK.adPlaying) { return; }
    var game_root = document.getElementById('game_root');
    if (!game_root) { return; }
    if (!game_root.contains(e.target)) { return; }
    e.preventDefault();
    e.stopImmediatePropagation();
}

document.addEventListener('keydown',    gdsdk_block_input, true);
document.addEventListener('keyup',      gdsdk_block_input, true);
document.addEventListener('mousedown',  gdsdk_block_input, true);
document.addEventListener('mouseup',    gdsdk_block_input, true);
document.addEventListener('click',      gdsdk_block_input, true);
document.addEventListener('touchstart', gdsdk_block_input, true);
document.addEventListener('touchend',   gdsdk_block_input, true);

/* -------------------------------------------------- */
/*  Public API: Interstitial 광고                       */
/*  callback 은 광고 종료 후 (성공/실패 무관) 호출       */
/* -------------------------------------------------- */
GDSDK.show_interstitial = function (callback)
{
    if (typeof gdsdk === 'undefined' || typeof gdsdk.showAd !== 'function')
    {
        if (callback) { setTimeout(callback, 0); }
        return;
    }

    var done = false;
    var finalize = function ()
    {
        if (done) { return; }
        done = true;
        /* SDK_GAME_START 가 누락된 경우 여기서 직접 복원 */
        if (GDSDK.adPlaying)
        {
            GDSDK.adPlaying = false;
            ad_resume();
        }
        if (callback) { callback(); }
    };

    try
    {
        gdsdk.showAd('interstitial')
            .then(finalize)
            .catch(function (err)
            {
                console.warn('[GDSDK] interstitial err:', err);
                finalize();
            });
    }
    catch (e)
    {
        console.warn('[GDSDK] interstitial exception:', e);
        finalize();
    }

    /* 안전장치: 광고가 SDK_GAME_START 이벤트를 누락해도 30초 후 강제 finalize */
    setTimeout(finalize, 30000);
};

/* Midroll 은 interstitial 과 동일한 광고 슬롯 사용 */
GDSDK.show_midroll = function (callback)
{
    GDSDK.show_interstitial(callback);
};

/* -------------------------------------------------- */
/*  Public API: Rewarded 광고                           */
/*  on_reward: 광고 끝까지 시청 시 호출                  */
/*  on_skip:   사용자가 스킵하거나 실패 시 호출          */
/* -------------------------------------------------- */
GDSDK.show_rewarded = function (on_reward, on_skip)
{
    if (typeof gdsdk === 'undefined' || typeof gdsdk.showAd !== 'function')
    {
        if (on_skip) { setTimeout(on_skip, 0); }
        return;
    }

    var resolved = false;

    /* skip 처리 - adPlaying 이 잠긴 채 남아있으면 강제 복원 */
    var resolve_skip = function ()
    {
        if (resolved) { return; }
        resolved = true;
        GDSDK._reward_cb = null;
        GDSDK._skip_cb   = null;
        if (GDSDK.adPlaying) { GDSDK.adPlaying = false; ad_resume(); }
        if (on_skip) { on_skip(); }
    };

    GDSDK._reward_cb = function ()
    {
        if (resolved) { return; }
        resolved = true;
        GDSDK._reward_cb = null;
        GDSDK._skip_cb   = null;
        if (on_reward) { on_reward(); }
    };
    GDSDK._skip_cb = resolve_skip;

    try
    {
        gdsdk.showAd('rewarded')
            .then(function ()
            {
                /* showAd resolved 만으로는 시청 완료 보장 X
                   SDK_REWARDED_WATCH_COMPLETE 이벤트가 _reward_cb 호출함.
                   1초 안에 보상 콜백이 호출되지 않으면 skip 처리 */
                setTimeout(function ()
                {
                    if (!resolved) { resolve_skip(); }
                }, 1000);
            })
            .catch(function (err)
            {
                console.warn('[GDSDK] rewarded err:', err);
                resolve_skip();
            });
    }
    catch (e)
    {
        console.warn('[GDSDK] rewarded exception:', e);
        resolve_skip();
    }
};

/* -------------------------------------------------- */
/*  SDK 로드 (CDN)                                     */
/* -------------------------------------------------- */
function gd_load_sdk_script()
{
    var script = document.createElement('script');
    script.src   = "data:text/javascript,void(0)";
    script.id    = 'gamedistribution-jssdk';
    script.async = true;
    document.head.appendChild(script);
}
gd_load_sdk_script();
