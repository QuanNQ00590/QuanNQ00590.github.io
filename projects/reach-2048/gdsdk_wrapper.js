/* ================================================== */
/*  GameDistribution SDK Wrapper — gdsdk_wrapper.js    */
/*  AZE 플랫폼 광고 연동                                */
/* ================================================== */

var GDSDK = {};

GDSDK.ready    = false;
GDSDK.adPlaying = false;
GDSDK.debug    = false;
GDSDK.levelCount = 0;   /* 레벨 클리어 카운터 (midroll 판단용) */

/* -------------------------------------------------- */
/*  GD_OPTIONS — SDK 초기화 설정                        */
/* -------------------------------------------------- */

var GD_OPTIONS = {
    gameId:  'c51a61ffce8044a6b1333575047534f3',
    debug:   GDSDK.debug,
    onEvent: function (event)
    {
        switch (event.name)
        {
            case 'SDK_READY':
                console.log('[GDSDK] SDK ready');
                GDSDK.ready = true;
                break;

            case 'SDK_GAME_PAUSE':
                console.log('[GDSDK] Game pause (ad showing)');
                GDSDK.adPlaying = true;
                ad_pause();
                break;

            case 'SDK_GAME_START':
                console.log('[GDSDK] Game start (ad done)');
                GDSDK.adPlaying = false;
                ad_resume();
                break;

            case 'SDK_REWARDED_WATCH_COMPLETE':
                console.log('[GDSDK] Rewarded ad complete');
                break;

            default:
                break;
        }
    }
};

/* -------------------------------------------------- */
/*  광고 표시 — Promise 기반 interstitial               */
/* -------------------------------------------------- */

GDSDK.showAd = function ()
{
    return new Promise(function (resolve)
    {
        if (typeof gdsdk === 'undefined' || !gdsdk.showAd)
        {
            console.warn('[GDSDK] SDK not loaded, skipping ad');
            resolve();
            return;
        }

        gdsdk.showAd('interstitial').then(function ()
        {
            resolve();
        }).catch(function (err)
        {
            console.warn('[GDSDK] Ad error:', err);
            resolve();
        });
    });
};

GDSDK.showMidroll = function ()
{
    return GDSDK.showAd();
};

/* -------------------------------------------------- */
/*  광고 중 게임 상태 관리                               */
/* -------------------------------------------------- */

function ad_pause()
{
    /* 게임 애니메이션/타이머 일시정지 */
    if (typeof stop_demo_play === 'function')
    {
        stop_demo_play();
    }
}

function ad_resume()
{
    /* 게임 복귀 */
}

/* -------------------------------------------------- */
/*  광고 중 입력 차단                                   */
/* -------------------------------------------------- */

document.addEventListener('keydown', function (e)
{
    if (GDSDK.adPlaying)
    {
        e.preventDefault();
        e.stopImmediatePropagation();
    }
}, true);

document.addEventListener('touchstart', function (e)
{
    if (GDSDK.adPlaying)
    {
        e.preventDefault();
        e.stopImmediatePropagation();
    }
}, true);

document.addEventListener('mousedown', function (e)
{
    if (GDSDK.adPlaying)
    {
        e.preventDefault();
        e.stopImmediatePropagation();
    }
}, true);
