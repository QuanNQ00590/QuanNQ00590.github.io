// 플랫폼 설정 — AZE(GameDistribution) 포팅용 공통 정보
// 다른 플랫폼으로 옮길 때 이 파일만 교체하면 된다

var APP = {};

// 게임 정보
APP.game_id  = "elixir_drop";
APP.version  = "1.0.0";
APP.title    = "Elixir Drop";

// 플랫폼 / 해상도
APP.platform   = "aze";     // aze = GameDistribution
APP.resolution = "auto";    // CSS zoom 기반 자동 스케일

// GameDistribution 게임 ID — 대시보드에서 발급받은 값
APP.gd_game_id = "ea6bba3ae74d4797bd254be9e642055f";

// 터치 디바이스 감지 (모바일/터치 TV 분기용)
APP.is_touch = false;
try
{
    if (typeof location !== "undefined" && location.search)
    {
        if (/[?&]touch=1/.test(location.search)) { APP.is_touch = true; }
        else if (/[?&]touch=0/.test(location.search)) { APP.is_touch = false; }
    }
    if (!APP.is_touch && "ontouchstart" in window) { APP.is_touch = true; }
    if (!APP.is_touch && navigator && navigator.maxTouchPoints > 0) { APP.is_touch = true; }
    if (!APP.is_touch && window.matchMedia && window.matchMedia("(pointer: coarse)").matches) { APP.is_touch = true; }
}
catch (e) {}

// 모바일(스마트폰/태블릿) 감지 — 세로 모드 전용 UI 분기에 사용
// iPhone, iPad, Android 폰/태블릿을 포함. PC 와 스마트 TV 는 false.
// URL ?mobile=1 / ?mobile=0 로 강제 토글 가능 (테스트용)
APP.is_mobile = false;
try
{
    if (typeof location !== "undefined" && location.search)
    {
        if (/[?&]mobile=1/.test(location.search)) { APP.is_mobile = true; }
        else if (/[?&]mobile=0/.test(location.search)) { APP.is_mobile = false; }
    }
    if (!APP.is_mobile && navigator && navigator.userAgent)
    {
        // iOS 13+ 의 iPad 는 'Macintosh' 로 보고하므로 touch + Mac 도 함께 체크
        var ua = navigator.userAgent;
        var ua_mobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
        var is_ios_ipad = (/Macintosh/.test(ua) && APP.is_touch);
        if (ua_mobile || is_ios_ipad) { APP.is_mobile = true; }
    }
}
catch (e) {}
