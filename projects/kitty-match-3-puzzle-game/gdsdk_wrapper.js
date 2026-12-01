/* ================================================== */
/*  GameDistribution SDK Wrapper — gdsdk_wrapper.js    */
/*  ES5 only | AZE (GameDistribution) 플랫폼 연동       */
/*  gameId: APP.gd_game_id (platform.js에서 정의)       */
/* ================================================== */

var GDSDK =
{
    ready:      false,
    adPlaying:  false,
    debug:      false,
    _reward_cb: null  /* rewarded 시청 완료 콜백 저장 */
};

/* -------------------------------------------------- */
/*  GD_OPTIONS — SDK 초기화 설정 (SDK 로드 전 선언 필수) */
/* -------------------------------------------------- */

var GD_OPTIONS =
{
    gameId:  APP.gd_game_id || '',
    debug:   GDSDK.debug,
    onEvent: function(event)
    {
        switch (event.name)
        {
            case 'SDK_READY':
                GDSDK.ready = true;
                break;

            /* 광고 시작 — 재진입 방지 가드 포함 */
            case 'SDK_GAME_PAUSE':
                if (!GDSDK.adPlaying)
                {
                    GDSDK.adPlaying = true;
                    ad_pause();
                }
                break;

            /* 광고 종료 — adPlaying 복원 + 게임 재개 */
            case 'SDK_GAME_START':
                GDSDK.adPlaying = false;
                ad_resume();
                break;

            /* 리워드 광고 시청 완료 — 보상 콜백 실행 */
            case 'SDK_REWARDED_WATCH_COMPLETE':
                if (typeof GDSDK._reward_cb === 'function')
                {
                    GDSDK._reward_cb();
                    GDSDK._reward_cb = null;
                }
                break;
        }
    }
};

/* -------------------------------------------------- */
/*  광고 중 게임 상태 관리                               */
/* -------------------------------------------------- */

// 광고 시작 — 사운드 뮤트, 타임어택 타이머 정지
function ad_pause()
{
    if (typeof SOUND !== 'undefined') { SOUND.muted = true; }
    /* game_state.is_paused를 true로 설정해 타임어택 타이머 카운트 정지 */
    if (typeof game_state !== 'undefined') { game_state.is_paused = true; }
}

// 광고 종료 — 사운드 복원, 게임 재개
function ad_resume()
{
    if (typeof SOUND !== 'undefined') { SOUND.muted = false; }
    if (typeof game_state !== 'undefined') { game_state.is_paused = false; }
}

/* -------------------------------------------------- */
/*  광고 종료 공통 처리 — 다중 안전망에서 호출             */
/* -------------------------------------------------- */

// 광고 종료 시 adPlaying 복원 + ad_resume 호출 (한 번만 실행)
function gdsdk_finalize(done_flag_holder, callback)
{
    if (done_flag_holder.done) { return; }
    done_flag_holder.done = true;

    if (GDSDK.adPlaying)
    {
        GDSDK.adPlaying = false;
        ad_resume();
    }
    if (typeof callback === 'function') { callback(); }
}

/* -------------------------------------------------- */
/*  광고 중 입력 차단 — game_root 내부만 차단              */
/* -------------------------------------------------- */

// 광고 UI(Skip Ad 등)는 game_root 바깥에 있으므로 통과
function gdsdk_block_input(e)
{
    if (!GDSDK.adPlaying) { return; }
    var root = document.getElementById('game_root');
    if (root && !root.contains(e.target)) { return; }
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
/*  Public API                                         */
/* -------------------------------------------------- */

/* Interstitial 광고 — 레벨 클리어 / 게임 시작 전 */
GDSDK.showAd = function(callback)
{
    var flag = { done: false };
    var t30  = setTimeout(function() { gdsdk_finalize(flag, callback); }, 30000);
    var t60  = setTimeout(function() { gdsdk_finalize(flag, callback); }, 60000);

    function on_done()
    {
        clearTimeout(t30);
        clearTimeout(t60);
        gdsdk_finalize(flag, callback);
    }

    if (typeof gdsdk !== 'undefined' && typeof gdsdk.showAd === 'function')
    {
        var p = gdsdk.showAd('interstitial');
        if (p && typeof p.then === 'function')
        {
            p.then(on_done)['catch'](on_done);
        }
    }
    else
    {
        /* SDK 미준비 — 즉시 콜백 */
        setTimeout(on_done, 100);
    }
};

/* Midroll 광고 — N레벨마다 호출 (Interstitial과 동일) */
GDSDK.showMidroll = function(callback)
{
    GDSDK.showAd(callback);
};

/* Rewarded 광고 — 게임오버 Retry / 힌트 충전 */
GDSDK.showRewarded = function(onReward, onSkip)
{
    var reward_done = false;
    var flag        = { done: false };

    /* 리워드 시청 완료 시 플래그 설정 */
    GDSDK._reward_cb = function()
    {
        reward_done = true;
    };

    function on_done()
    {
        clearTimeout(t30);
        clearTimeout(t60);
        GDSDK._reward_cb = null;

        if (GDSDK.adPlaying)
        {
            GDSDK.adPlaying = false;
            ad_resume();
        }
        if (!flag.done)
        {
            flag.done = true;
            if (reward_done)
            {
                if (typeof onReward === 'function') { onReward(); }
            }
            else
            {
                if (typeof onSkip === 'function') { onSkip(); }
            }
        }
    }

    var t30 = setTimeout(on_done, 30000);
    var t60 = setTimeout(on_done, 60000);

    if (typeof gdsdk !== 'undefined' && typeof gdsdk.showAd === 'function')
    {
        var p = gdsdk.showAd('rewarded');
        if (p && typeof p.then === 'function')
        {
            p.then(on_done)['catch'](on_done);
        }
    }
    else
    {
        /* SDK 없을 때(개발 환경)는 보상 즉시 지급 */
        if (typeof onReward === 'function') { onReward(); }
    }
};

/* -------------------------------------------------- */
/*  SDK 로드 — IIFE 금지, 일반 함수 호출로 대체            */
/* -------------------------------------------------- */

function gdsdk_load_sdk()
{
    var script   = document.createElement('script');
    script.src   = "data:text/javascript,void(0)";
    script.id    = 'gamedistribution-jssdk';
    script.async = true;
    document.head.appendChild(script);
}

gdsdk_load_sdk();
