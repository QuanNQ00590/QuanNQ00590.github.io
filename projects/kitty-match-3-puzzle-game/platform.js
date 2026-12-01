/* ================================================== */
/*  Platform Config — platform.js (ES5)                */
/*  AZE(GameDistribution) 플랫폼 설정                   */
/*  다른 플랫폼 포팅 시 이 파일만 수정하면 됨             */
/* ================================================== */

var APP = {};

/* -------------------------------------------------- */
/*  게임 정보                                           */
/* -------------------------------------------------- */

APP.game_id     = 'kitty_match';
APP.version     = '1.0.0';
APP.title       = 'Kitty Match';

/* -------------------------------------------------- */
/*  플랫폼 / 해상도                                     */
/* -------------------------------------------------- */

APP.platform    = 'aze';      /* aze (GameDistribution) */
APP.resolution  = 'auto';     /* auto — CSS zoom 스케일링 */

/* -------------------------------------------------- */
/*  GameDistribution 설정                               */
/* -------------------------------------------------- */

APP.gd_game_id  = '74d4566d990d431ab7e58166f3fc3d2d';

/* -------------------------------------------------- */
/*  화면 비율 맞춤 — CSS zoom (transform:scale 금지)    */
/* -------------------------------------------------- */

// zoom은 game_content에만 적용 — game_root는 full-viewport 유지
// iOS: visualViewport API 사용 → 주소창 변동/가상 키보드 팝업 오차 방지
function fit_screen()
{
    var content = document.getElementById('game_content');
    if (!content) { return; }
    var vw, vh;
    if (window.visualViewport)
    {
        /* iOS Safari, 최신 Android Chrome: 실제 보이는 영역 크기 */
        vw = window.visualViewport.width;
        vh = window.visualViewport.height;
    }
    else
    {
        vw = window.innerWidth;
        vh = window.innerHeight;
    }
    var scale = Math.min(vw / 1920, vh / 1080);
    content.style.zoom = scale;
}

window.addEventListener('resize', fit_screen);
window.addEventListener('load',   fit_screen);

/* 모바일: visualViewport resize 이벤트 추가 등록
   iOS 주소창 나타남/사라짐, Android 가상 키보드 팝업 시 재계산 */
if (window.visualViewport)
{
    window.visualViewport.addEventListener('resize', fit_screen);
}
