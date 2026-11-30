// 플랫폼 설정 — platform.js (ES5)
// 게임별 주요 설정을 한 곳에서 관리한다

var APP = {};

// 게임 정보
APP.game_id = "sweepercurling";
APP.version = "1.0.0";
APP.title   = "Sweeper Curling";

// 플랫폼 / 해상도
APP.platform   = "aze";    // aze (GameDistribution)
APP.resolution = "auto";   // auto — 캔버스 px 스케일링

// GameDistribution 게임 ID — AZE 대시보드 발급
APP.gd_game_id = "0571e7c7017a4451aec39d7581295d51";
