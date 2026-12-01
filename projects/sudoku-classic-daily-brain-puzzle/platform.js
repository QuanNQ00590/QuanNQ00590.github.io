// 게임별 주요 설정을 한 곳에서 관리 (다른 게임 포팅 시 이 파일만 수정)

var APP = {};

// 게임 정보
APP.game_id     = 'sudokuquest';
APP.version     = '1.0.0';
APP.title       = 'Sudoku Quest';

// 플랫폼 / 해상도
APP.platform    = 'aze';          // aze (GameDistribution)
APP.resolution  = 'auto';         // auto — CSS zoom 스케일링

// GameDistribution 설정
APP.gd_game_id  = '31390f3577c14938be382b5f08b2228e';
