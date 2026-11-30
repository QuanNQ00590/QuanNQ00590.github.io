/* ================================================== */
/*  Platform Config — platform.js (ES5)                */
/*  게임별 주요 설정을 한 곳에서 관리                      */
/*  다른 게임 포팅 시 이 파일만 수정하면 됨                 */
/* ================================================== */

var APP = {};

/* -------------------------------------------------- */
/*  게임 정보                                           */
/* -------------------------------------------------- */

APP.game_id     = 'brickbreaker';
APP.version     = '1.0.0';
APP.title       = 'Brick Breaker Blitz';

/* -------------------------------------------------- */
/*  플랫폼 / 해상도                                     */
/* -------------------------------------------------- */

APP.platform    = 'aze';            /* aze (GameDistribution) */
APP.resolution  = 'auto';           /* auto — CSS zoom 스케일링 */

/* -------------------------------------------------- */
/*  GameDistribution 설정                               */
/* -------------------------------------------------- */

APP.gd_game_id  = 'bd5eaa2955434cc7b05bfcacb276f174';

/* -------------------------------------------------- */
/*  터치 디바이스 감지 (모바일 GUI 분기)                  */
/* -------------------------------------------------- */
APP.is_touch = (function()
{
    try
    {
        // 테스트용 URL 강제 플래그: ?mobile=1 / ?mobile=0
        if (typeof location !== 'undefined' && location.search)
        {
            if (/[?&]mobile=1/.test(location.search)) { return true; }
            if (/[?&]mobile=0/.test(location.search)) { return false; }
        }
        if ('ontouchstart' in window) { return true; }
        if (navigator && navigator.maxTouchPoints > 0) { return true; }
        if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) { return true; }
    }
    catch (e) {}
    return false;
})();
