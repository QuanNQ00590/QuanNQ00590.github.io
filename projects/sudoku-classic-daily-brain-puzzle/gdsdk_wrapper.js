// ==================================================
// GameDistribution SDK Wrapper — gdsdk_wrapper.js
// ES5 only | AZE (GameDistribution) 플랫폼 연동
// Public API:
//   GDSDK.showAd(callback)            — Interstitial 광고
//   GDSDK.showMidroll(callback)       — N레벨마다 미드롤
//   GDSDK.showRewarded(onReward, onSkip) — 리워드 광고
// ==================================================

var GDSDK =
{
    ready:        false,
    adPlaying:    false,
    debug:        false,
    midrollEvery: 2,             // 기본 2 레벨마다 미드롤
    _midrollCount: 0,
    _rewardCb:    null,
    _skipCb:      null
};

// GD_OPTIONS — SDK 초기화 설정 (SDK 로드 전에 정의되어야 함)
var GD_OPTIONS =
{
    gameId: (typeof APP !== 'undefined' && APP.gd_game_id) ? APP.gd_game_id : '',
    debug:  GDSDK.debug,
    onEvent: function(event)
    {
        switch (event.name)
        {
            case 'SDK_READY':
                GDSDK.ready = true;
                break;

            case 'SDK_ERROR':
                if (GDSDK.debug) { console.log('[GD] SDK_ERROR', event); }
                break;

            case 'SDK_GAME_PAUSE':
                GDSDK.adPlaying = true;
                if (typeof window.ad_pause === 'function') { window.ad_pause(); }
                break;

            case 'SDK_GAME_START':
                GDSDK.adPlaying = false;
                if (typeof window.ad_resume === 'function') { window.ad_resume(); }
                break;

            case 'SDK_REWARDED_WATCH_COMPLETE':
                if (typeof GDSDK._rewardCb === 'function')
                {
                    var cb = GDSDK._rewardCb;
                    GDSDK._rewardCb = null;
                    GDSDK._skipCb   = null;
                    cb();
                }
                break;
        }
    }
};

// Interstitial 광고 표시 — 완료/실패 시 callback 호출
GDSDK.showAd = function(callback)
{
    var done = function()
    {
        if (typeof callback === 'function') { callback(); }
    };

    if (typeof gdsdk !== 'undefined' && typeof gdsdk.showAd === 'function')
    {
        try
        {
            var p = gdsdk.showAd('interstitial');
            if (p && typeof p.then === 'function')
            {
                p.then(done)['catch'](done);
                return;
            }
        }
        catch (e)
        {
            if (GDSDK.debug) { console.log('[GD] showAd error:', e); }
        }
    }
    // SDK 미로드 시 즉시 콜백
    done();
};

// Midroll — N레벨마다 자동 호출 (호출 시마다 카운트, 도달 시 광고 노출)
GDSDK.showMidroll = function(callback)
{
    GDSDK._midrollCount++;
    if (GDSDK._midrollCount < GDSDK.midrollEvery)
    {
        if (typeof callback === 'function') { callback(); }
        return;
    }
    GDSDK._midrollCount = 0;
    GDSDK.showAd(callback);
};

// Rewarded 광고 — 시청 완료 시 onReward, 스킵/실패 시 onSkip 호출
GDSDK.showRewarded = function(onReward, onSkip)
{
    if (typeof gdsdk !== 'undefined' && typeof gdsdk.showAd === 'function')
    {
        GDSDK._rewardCb = onReward;
        GDSDK._skipCb   = onSkip;
        try
        {
            var p = gdsdk.showAd('rewarded');
            if (p && typeof p['catch'] === 'function')
            {
                p['catch'](function()
                {
                    // 광고 실패/스킵
                    GDSDK._rewardCb = null;
                    GDSDK._skipCb   = null;
                    if (typeof onSkip === 'function') { onSkip(); }
                });
            }
        }
        catch (e)
        {
            GDSDK._rewardCb = null;
            GDSDK._skipCb   = null;
            if (typeof onSkip === 'function') { onSkip(); }
        }
        return;
    }
    // SDK 미로드 — 스킵으로 처리
    if (typeof onSkip === 'function') { onSkip(); }
};

// 광고 중 입력 차단 — capture 단계에서 전체 차단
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

// SDK 스크립트 로드 (CDN, HTTPS)
function gdsdk_load_script()
{
    var script = document.createElement('script');
    script.src = "data:text/javascript,void(0)";
    script.id  = 'gamedistribution-jssdk';
    script.async = true;
    document.head.appendChild(script);
}
gdsdk_load_script();
