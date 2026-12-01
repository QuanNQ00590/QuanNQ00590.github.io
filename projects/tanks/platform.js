// ====================================================
//  Platform Config — platform.js (ES5)
//  플랫폼 / 광고 / 게임 메타데이터를 한 곳에서 관리
//  다른 플랫폼 포팅 시 이 파일만 수정
// ====================================================

var APP = {};

// 게임 정보
APP.game_id  = "tanks";
APP.version  = "1.0.0";
APP.title    = "Tank Battle";

// 플랫폼 / 해상도
APP.platform   = "aze";    // aze (GameDistribution)
APP.resolution = "auto";   // CSS 자동 스케일링

// GameDistribution gameId (대시보드: https://gamedistribution.com)
APP.gd_game_id = "a5c3d507a80b436082585b3053fc5720";

// 미드롤 호출 간격 (스테이지 단위) — 3 스테이지마다 광고
APP.midroll_every = 3;

// 터치 디바이스 감지 — 보조 입력 분기용
function detect_is_touch()
{
    try
    {
        if (typeof location !== "undefined" && location.search)
        {
            if (/[?&]mobile=1/.test(location.search)) return true;
            if (/[?&]mobile=0/.test(location.search)) return false;
        }
        if ("ontouchstart" in window) return true;
        if (navigator && navigator.maxTouchPoints > 0) return true;
        if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) return true;
    }
    catch (e) {}
    return false;
}

APP.is_touch = detect_is_touch();
