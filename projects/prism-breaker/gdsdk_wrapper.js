/* ================================================== */
/*  GameDistribution SDK Wrapper — gdsdk_wrapper.js    */
/*  ES5 only | AZE (GameDistribution) 플랫폼 연동       */
/* ================================================== */

var GDSDK = {
    ready:      false,
    adPlaying:  false,
    debug:      false
};

/* -------------------------------------------------- */
/*  GD_OPTIONS — SDK 초기화 설정                        */
/* -------------------------------------------------- */
var GD_OPTIONS = {
    gameId:     APP.gd_game_id || '',
    debug:      GDSDK.debug,
    onEvent: function(event)
    {
        switch (event.name)
        {
            case 'SDK_READY':
                GDSDK.ready = true;
                break;

            case 'SDK_GAME_PAUSE':
                GDSDK.adPlaying = true;
                ad_pause();
                break;

            case 'SDK_GAME_START':
                GDSDK.adPlaying = false;
                ad_resume();
                break;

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
function ad_pause()
{
    if (typeof gs !== 'undefined')
    {
        gs.paused = true;
    }
    if (typeof master_gain !== 'undefined' && master_gain)
    {
        master_gain.gain.value = 0;
    }
}

function ad_resume()
{
    if (typeof gs !== 'undefined')
    {
        gs.paused = false;
    }
    if (typeof master_gain !== 'undefined' && master_gain)
    {
        if (typeof pause_menu !== 'undefined' && pause_menu.sound_on)
        {
            master_gain.gain.value = 0.65;
        }
    }

    /* 게임 루프 재시작 — ad_pause 시 cancelAnimationFrame으로 중단됨 */
    if (typeof raf_id !== 'undefined' && raf_id === 0 && typeof game_loop === 'function')
    {
        raf_id = requestAnimationFrame(game_loop);
    }
}

/* -------------------------------------------------- */
/*  광고 중 입력 차단                                    */
/* -------------------------------------------------- */
function gdsdk_block_input(e)
{
    if (GDSDK.adPlaying)
    {
        e.preventDefault();
        e.stopImmediatePropagation();
    }
}

document.addEventListener('keydown',    gdsdk_block_input, true);
document.addEventListener('keyup',      gdsdk_block_input, true);
document.addEventListener('mousedown',  gdsdk_block_input, true);
document.addEventListener('mouseup',    gdsdk_block_input, true);
document.addEventListener('click',      gdsdk_block_input, true);
document.addEventListener('touchstart', gdsdk_block_input, true);
document.addEventListener('touchend',   gdsdk_block_input, true);

/* -------------------------------------------------- */
/*  광고 표시 API                                       */
/* -------------------------------------------------- */
function gdsdk_show_ad()
{
    if (typeof gdsdk !== 'undefined' && typeof gdsdk.showAd === 'function')
    {
        return gdsdk.showAd('interstitial');
    }
    return Promise.resolve();
}

function gdsdk_show_midroll()
{
    return gdsdk_show_ad();
}

function gdsdk_show_preroll()
{
    return gdsdk_show_ad();
}

function gdsdk_show_rewarded()
{
    if (typeof gdsdk !== 'undefined' && typeof gdsdk.showAd === 'function')
    {
        return new Promise(function(resolve, reject)
        {
            GDSDK._reward_cb = resolve;
            gdsdk.showAd('rewarded').catch(function()
            {
                GDSDK._reward_cb = null;
                reject();
            });
        });
    }
    return Promise.resolve();
}

/* -------------------------------------------------- */
/*  SDK 로드 (CDN) — ?nogd=1 시 스킵 (프리뷰/테스트용)     */
/* -------------------------------------------------- */
(function()
{
    if (typeof location !== 'undefined' && /[?&]nogd=1/.test(location.search)) { return; }
    var script = document.createElement('script');
    script.src = "data:text/javascript,void(0)";
    script.id = 'gamedistribution-jssdk';
    script.async = true;
    document.head.appendChild(script);
})();
