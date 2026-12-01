// 레벨 데이터 — 50개 (애니팡 스타일: 점수 목표 기반 클리어)
// 보드에 고양이/탈출구는 없고, 좌측 패널에 마스코트로만 표시된다.
// 각 레벨은 moves 안에 target_score 도달 시 클리어. 별점은 점수 비율 기준.
// 후반 레벨에는 얼음(ice)이 비-경로 차단 데코로 등장 — 인접 매치로 깨면 보너스 점수.

var LEVELS =
[
    // ===== 챕터 1: 튜토리얼 (1~5) — 마스코트 mimi =====
    { level: 1,  cat_name: "mimi", grid_size: 7, moves: 25, target_score: 500,   obstacles: [] },
    { level: 2,  cat_name: "mimi", grid_size: 7, moves: 24, target_score: 800,   obstacles: [] },
    { level: 3,  cat_name: "mimi", grid_size: 7, moves: 23, target_score: 1500,  obstacles: [] },
    { level: 4,  cat_name: "mimi", grid_size: 7, moves: 22, target_score: 2000,  obstacles: [] },
    { level: 5,  cat_name: "mimi", grid_size: 7, moves: 22, target_score: 2600,  obstacles: [] },

    // ===== 챕터 2: 워밍업 (6~10) — luna =====
    { level: 6,  cat_name: "luna", grid_size: 7, moves: 22, target_score: 3300,  obstacles: [] },
    { level: 7,  cat_name: "luna", grid_size: 7, moves: 21, target_score: 4000,  obstacles: [] },
    { level: 8,  cat_name: "luna", grid_size: 7, moves: 21, target_score: 4800,  obstacles: [] },
    { level: 9,  cat_name: "luna", grid_size: 7, moves: 20, target_score: 5600,  obstacles: [] },
    { level: 10, cat_name: "luna", grid_size: 7, moves: 22, target_score: 6500,  obstacles: [] },

    // ===== 챕터 3: 노멀 (11~15) — max — 얼음 데코 등장 =====
    { level: 11, cat_name: "max",  grid_size: 7, moves: 22, target_score: 7500,
      obstacles: [ { type:"ice", row:0, col:0 }, { type:"ice", row:0, col:6 } ] },
    { level: 12, cat_name: "max",  grid_size: 7, moves: 22, target_score: 8500,
      obstacles: [ { type:"ice", row:0, col:0 }, { type:"ice", row:0, col:6 },
                   { type:"ice", row:6, col:0 }, { type:"ice", row:6, col:6 } ] },
    { level: 13, cat_name: "max",  grid_size: 7, moves: 22, target_score: 9700,
      obstacles: [ { type:"ice", row:1, col:1 }, { type:"ice", row:1, col:5 },
                   { type:"ice", row:5, col:1 }, { type:"ice", row:5, col:5 } ] },
    { level: 14, cat_name: "max",  grid_size: 7, moves: 21, target_score: 11000,
      obstacles: [ { type:"ice", row:0, col:3 }, { type:"ice", row:6, col:3 },
                   { type:"ice", row:3, col:0 }, { type:"ice", row:3, col:6 } ] },
    { level: 15, cat_name: "max",  grid_size: 7, moves: 21, target_score: 12500,
      obstacles: [ { type:"ice", row:2, col:2 }, { type:"ice", row:2, col:4 },
                   { type:"ice", row:4, col:2 }, { type:"ice", row:4, col:4 } ] },

    // ===== 챕터 4: 노멀+ (16~20) — coco =====
    { level: 16, cat_name: "coco", grid_size: 7, moves: 22, target_score: 14000,
      obstacles: [ { type:"ice", row:1, col:3 }, { type:"ice", row:5, col:3 },
                   { type:"ice", row:3, col:1 }, { type:"ice", row:3, col:5 } ] },
    { level: 17, cat_name: "coco", grid_size: 7, moves: 22, target_score: 15800,
      obstacles: [ { type:"stone", row:3, col:3 },
                   { type:"ice", row:1, col:1 }, { type:"ice", row:5, col:5 } ] },
    { level: 18, cat_name: "coco", grid_size: 7, moves: 21, target_score: 17600,
      obstacles: [ { type:"stone", row:2, col:3 }, { type:"stone", row:4, col:3 },
                   { type:"ice", row:3, col:2 }, { type:"ice", row:3, col:4 } ] },
    { level: 19, cat_name: "coco", grid_size: 7, moves: 21, target_score: 19500,
      obstacles: [ { type:"ice", row:0, col:2 }, { type:"ice", row:0, col:4 },
                   { type:"stone", row:3, col:0 }, { type:"stone", row:3, col:6 },
                   { type:"ice", row:6, col:2 }, { type:"ice", row:6, col:4 } ] },
    { level: 20, cat_name: "coco", grid_size: 7, moves: 22, target_score: 21500,
      obstacles: [ { type:"stone", row:1, col:1 }, { type:"stone", row:1, col:5 },
                   { type:"stone", row:5, col:1 }, { type:"stone", row:5, col:5 },
                   { type:"ice", row:3, col:3 } ] },

    // ===== 챕터 5: 하드 (21~25) — bella =====
    { level: 21, cat_name: "bella", grid_size: 7, moves: 22, target_score: 23800,
      obstacles: [ { type:"stone", row:2, col:2 }, { type:"stone", row:2, col:4 },
                   { type:"stone", row:4, col:2 }, { type:"stone", row:4, col:4 } ] },
    { level: 22, cat_name: "bella", grid_size: 7, moves: 22, target_score: 26200,
      obstacles: [ { type:"ice", row:0, col:0 }, { type:"ice", row:0, col:6 },
                   { type:"ice", row:6, col:0 }, { type:"ice", row:6, col:6 },
                   { type:"stone", row:3, col:3 } ] },
    { level: 23, cat_name: "bella", grid_size: 7, moves: 21, target_score: 28800,
      obstacles: [ { type:"stone", row:1, col:3 }, { type:"stone", row:5, col:3 },
                   { type:"stone", row:3, col:1 }, { type:"stone", row:3, col:5 },
                   { type:"ice", row:3, col:3 } ] },
    { level: 24, cat_name: "bella", grid_size: 7, moves: 21, target_score: 31500,
      obstacles: [ { type:"ice", row:2, col:0 }, { type:"ice", row:2, col:6 },
                   { type:"stone", row:4, col:0 }, { type:"stone", row:4, col:6 },
                   { type:"ice", row:0, col:3 }, { type:"ice", row:6, col:3 } ] },
    { level: 25, cat_name: "bella", grid_size: 7, moves: 22, target_score: 34500,
      obstacles: [ { type:"stone", row:2, col:2 }, { type:"stone", row:2, col:4 },
                   { type:"stone", row:4, col:2 }, { type:"stone", row:4, col:4 },
                   { type:"stone", row:3, col:3 } ] },

    // ===== 챕터 6: 익스퍼트 (26~30) — ollie =====
    { level: 26, cat_name: "ollie", grid_size: 7, moves: 22, target_score: 37800,
      obstacles: [ { type:"stone", row:1, col:1 }, { type:"stone", row:1, col:5 },
                   { type:"stone", row:5, col:1 }, { type:"stone", row:5, col:5 },
                   { type:"ice", row:0, col:3 }, { type:"ice", row:6, col:3 } ] },
    { level: 27, cat_name: "ollie", grid_size: 7, moves: 21, target_score: 41500,
      obstacles: [ { type:"stone", row:0, col:0 }, { type:"stone", row:0, col:6 },
                   { type:"stone", row:6, col:0 }, { type:"stone", row:6, col:6 },
                   { type:"ice", row:3, col:3 } ] },
    { level: 28, cat_name: "ollie", grid_size: 7, moves: 21, target_score: 45500,
      obstacles: [ { type:"stone", row:2, col:3 }, { type:"stone", row:4, col:3 },
                   { type:"stone", row:3, col:2 }, { type:"stone", row:3, col:4 },
                   { type:"ice", row:1, col:1 }, { type:"ice", row:5, col:5 } ] },
    { level: 29, cat_name: "ollie", grid_size: 7, moves: 22, target_score: 49000,
      obstacles: [ { type:"stone", row:1, col:2 }, { type:"stone", row:1, col:4 },
                   { type:"stone", row:5, col:2 }, { type:"stone", row:5, col:4 },
                   { type:"stone", row:3, col:1 }, { type:"stone", row:3, col:5 } ] },
    { level: 30, cat_name: "ollie", grid_size: 7, moves: 25, target_score: 53000,
      obstacles: [ { type:"stone", row:0, col:0 }, { type:"stone", row:0, col:6 },
                   { type:"stone", row:6, col:0 }, { type:"stone", row:6, col:6 },
                   { type:"stone", row:3, col:3 },
                   { type:"ice", row:1, col:3 }, { type:"ice", row:5, col:3 },
                   { type:"ice", row:3, col:1 }, { type:"ice", row:3, col:5 } ] },

    // ===== 챕터 7: 마스터 (31~35) — felix (cat7) =====
    { level: 31, cat_name: "felix", grid_size: 7, moves: 23, target_score: 57000,
      obstacles: [ { type:"stone", row:0, col:3 }, { type:"stone", row:6, col:3 },
                   { type:"ice", row:2, col:0 }, { type:"ice", row:2, col:6 },
                   { type:"ice", row:4, col:0 }, { type:"ice", row:4, col:6 } ] },
    { level: 32, cat_name: "felix", grid_size: 7, moves: 23, target_score: 61500,
      obstacles: [ { type:"stone", row:1, col:1 }, { type:"stone", row:1, col:5 },
                   { type:"stone", row:5, col:1 }, { type:"stone", row:5, col:5 },
                   { type:"ice", row:3, col:0 }, { type:"ice", row:3, col:6 } ] },
    { level: 33, cat_name: "felix", grid_size: 7, moves: 22, target_score: 66500,
      obstacles: [ { type:"stone", row:2, col:2 }, { type:"stone", row:2, col:4 },
                   { type:"stone", row:4, col:2 }, { type:"stone", row:4, col:4 },
                   { type:"ice", row:0, col:3 }, { type:"ice", row:6, col:3 },
                   { type:"ice", row:3, col:0 }, { type:"ice", row:3, col:6 } ] },
    { level: 34, cat_name: "felix", grid_size: 7, moves: 22, target_score: 71500,
      obstacles: [ { type:"stone", row:0, col:1 }, { type:"stone", row:0, col:5 },
                   { type:"stone", row:6, col:1 }, { type:"stone", row:6, col:5 },
                   { type:"ice", row:3, col:3 } ] },
    { level: 35, cat_name: "felix", grid_size: 7, moves: 23, target_score: 77000,
      obstacles: [ { type:"stone", row:1, col:3 }, { type:"stone", row:5, col:3 },
                   { type:"stone", row:3, col:1 }, { type:"stone", row:3, col:5 },
                   { type:"ice", row:0, col:0 }, { type:"ice", row:0, col:6 },
                   { type:"ice", row:6, col:0 }, { type:"ice", row:6, col:6 } ] },

    // ===== 챕터 8: 그랜드마스터 (36~40) — ginger (cat8) =====
    { level: 36, cat_name: "ginger", grid_size: 7, moves: 23, target_score: 83000,
      obstacles: [ { type:"stone", row:2, col:1 }, { type:"stone", row:2, col:5 },
                   { type:"stone", row:4, col:1 }, { type:"stone", row:4, col:5 },
                   { type:"ice", row:3, col:3 } ] },
    { level: 37, cat_name: "ginger", grid_size: 7, moves: 22, target_score: 89500,
      obstacles: [ { type:"stone", row:0, col:2 }, { type:"stone", row:0, col:4 },
                   { type:"stone", row:6, col:2 }, { type:"stone", row:6, col:4 },
                   { type:"ice", row:3, col:0 }, { type:"ice", row:3, col:6 },
                   { type:"ice", row:3, col:3 } ] },
    { level: 38, cat_name: "ginger", grid_size: 7, moves: 22, target_score: 96500,
      obstacles: [ { type:"stone", row:1, col:2 }, { type:"stone", row:1, col:4 },
                   { type:"stone", row:5, col:2 }, { type:"stone", row:5, col:4 },
                   { type:"stone", row:3, col:3 } ] },
    { level: 39, cat_name: "ginger", grid_size: 7, moves: 23, target_score: 104000,
      obstacles: [ { type:"stone", row:0, col:0 }, { type:"stone", row:0, col:3 }, { type:"stone", row:0, col:6 },
                   { type:"stone", row:6, col:0 }, { type:"stone", row:6, col:3 }, { type:"stone", row:6, col:6 },
                   { type:"ice", row:3, col:3 } ] },
    { level: 40, cat_name: "ginger", grid_size: 7, moves: 24, target_score: 112000,
      obstacles: [ { type:"stone", row:2, col:0 }, { type:"stone", row:2, col:6 },
                   { type:"stone", row:4, col:0 }, { type:"stone", row:4, col:6 },
                   { type:"stone", row:3, col:3 },
                   { type:"ice", row:0, col:2 }, { type:"ice", row:0, col:4 },
                   { type:"ice", row:6, col:2 }, { type:"ice", row:6, col:4 } ] },

    // ===== 챕터 9: 익스트림 (41~45) — shadow (cat9) =====
    { level: 41, cat_name: "shadow", grid_size: 7, moves: 23, target_score: 121000,
      obstacles: [ { type:"stone", row:1, col:1 }, { type:"stone", row:1, col:3 }, { type:"stone", row:1, col:5 },
                   { type:"stone", row:5, col:1 }, { type:"stone", row:5, col:3 }, { type:"stone", row:5, col:5 },
                   { type:"ice", row:3, col:0 }, { type:"ice", row:3, col:6 } ] },
    { level: 42, cat_name: "shadow", grid_size: 7, moves: 23, target_score: 131000,
      obstacles: [ { type:"stone", row:2, col:2 }, { type:"stone", row:2, col:3 }, { type:"stone", row:2, col:4 },
                   { type:"stone", row:4, col:2 }, { type:"stone", row:4, col:3 }, { type:"stone", row:4, col:4 } ] },
    { level: 43, cat_name: "shadow", grid_size: 7, moves: 22, target_score: 142000,
      obstacles: [ { type:"stone", row:0, col:0 }, { type:"stone", row:0, col:6 },
                   { type:"stone", row:1, col:1 }, { type:"stone", row:1, col:5 },
                   { type:"stone", row:5, col:1 }, { type:"stone", row:5, col:5 },
                   { type:"stone", row:6, col:0 }, { type:"stone", row:6, col:6 } ] },
    { level: 44, cat_name: "shadow", grid_size: 7, moves: 23, target_score: 154000,
      obstacles: [ { type:"stone", row:0, col:3 }, { type:"stone", row:6, col:3 },
                   { type:"stone", row:3, col:0 }, { type:"stone", row:3, col:6 },
                   { type:"stone", row:3, col:3 },
                   { type:"ice", row:1, col:1 }, { type:"ice", row:1, col:5 },
                   { type:"ice", row:5, col:1 }, { type:"ice", row:5, col:5 } ] },
    { level: 45, cat_name: "shadow", grid_size: 7, moves: 24, target_score: 167000,
      obstacles: [ { type:"stone", row:2, col:1 }, { type:"stone", row:2, col:5 },
                   { type:"stone", row:4, col:1 }, { type:"stone", row:4, col:5 },
                   { type:"stone", row:1, col:3 }, { type:"stone", row:5, col:3 },
                   { type:"ice", row:3, col:2 }, { type:"ice", row:3, col:4 } ] },

    // ===== 챕터 10: 레전드 (46~50) — milo (cat10) =====
    { level: 46, cat_name: "milo", grid_size: 7, moves: 23, target_score: 181000,
      obstacles: [ { type:"stone", row:1, col:0 }, { type:"stone", row:1, col:6 },
                   { type:"stone", row:5, col:0 }, { type:"stone", row:5, col:6 },
                   { type:"stone", row:3, col:3 },
                   { type:"ice", row:0, col:3 }, { type:"ice", row:6, col:3 } ] },
    { level: 47, cat_name: "milo", grid_size: 7, moves: 23, target_score: 196000,
      obstacles: [ { type:"stone", row:0, col:1 }, { type:"stone", row:0, col:5 },
                   { type:"stone", row:3, col:0 }, { type:"stone", row:3, col:6 },
                   { type:"stone", row:6, col:1 }, { type:"stone", row:6, col:5 },
                   { type:"ice", row:2, col:3 }, { type:"ice", row:4, col:3 } ] },
    { level: 48, cat_name: "milo", grid_size: 7, moves: 22, target_score: 213000,
      obstacles: [ { type:"stone", row:1, col:2 }, { type:"stone", row:1, col:4 },
                   { type:"stone", row:5, col:2 }, { type:"stone", row:5, col:4 },
                   { type:"stone", row:2, col:1 }, { type:"stone", row:2, col:5 },
                   { type:"stone", row:4, col:1 }, { type:"stone", row:4, col:5 } ] },
    { level: 49, cat_name: "milo", grid_size: 7, moves: 23, target_score: 232000,
      obstacles: [ { type:"stone", row:0, col:0 }, { type:"stone", row:0, col:6 },
                   { type:"stone", row:6, col:0 }, { type:"stone", row:6, col:6 },
                   { type:"stone", row:3, col:1 }, { type:"stone", row:3, col:5 },
                   { type:"stone", row:1, col:3 }, { type:"stone", row:5, col:3 },
                   { type:"ice", row:3, col:3 } ] },
    { level: 50, cat_name: "milo", grid_size: 7, moves: 26, target_score: 260000,
      obstacles: [ { type:"stone", row:0, col:0 }, { type:"stone", row:0, col:3 }, { type:"stone", row:0, col:6 },
                   { type:"stone", row:3, col:0 }, { type:"stone", row:3, col:6 },
                   { type:"stone", row:6, col:0 }, { type:"stone", row:6, col:3 }, { type:"stone", row:6, col:6 },
                   { type:"stone", row:3, col:3 },
                   { type:"ice", row:1, col:1 }, { type:"ice", row:1, col:5 },
                   { type:"ice", row:5, col:1 }, { type:"ice", row:5, col:5 } ] }
];

// 타일 색상 — 캔디크러시 스타일 강렬한 5색 (시인성 최우선)
var TILE_COLORS =
{
    1: "#FF3B5C", // 빨강 (체리/딸기)
    2: "#1E90FF", // 파랑 (워터드롭)
    3: "#22C55E", // 초록 (클로버)
    4: "#FACC15", // 노랑 (별)
    5: "#A855F7"  // 보라 (포도)
};

// 타일 아이콘 — 인라인 SVG 문자열로 LG/삼성 TV 어디서나 동일 렌더 보장
// 각 SVG는 viewBox 100x100, fill 흰색 + 약간의 그림자로 캔디 위에서 또렷하게 보임
var TILE_ICONS =
{
    // 1: 하트 (빨강 캔디)
    1: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">' +
       '<path d="M50 82 C20 62 12 42 24 28 C34 16 48 22 50 32 C52 22 66 16 76 28 C88 42 80 62 50 82 Z" fill="#FFFFFF" stroke="#7A0E22" stroke-width="2.5" stroke-linejoin="round"/>' +
       '</svg>',
    // 2: 물방울 (파랑 캔디)
    2: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">' +
       '<path d="M50 14 C50 14 22 46 22 64 C22 82 34 90 50 90 C66 90 78 82 78 64 C78 46 50 14 50 14 Z" fill="#FFFFFF" stroke="#0A3D7A" stroke-width="2.5" stroke-linejoin="round"/>' +
       '<ellipse cx="40" cy="56" rx="6" ry="10" fill="rgba(10,61,122,0.25)"/>' +
       '</svg>',
    // 3: 클로버 (초록 캔디) — 4잎 + 줄기
    3: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">' +
       '<g fill="#FFFFFF" stroke="#0E5024" stroke-width="2.5" stroke-linejoin="round">' +
       '<circle cx="32" cy="42" r="16"/><circle cx="68" cy="42" r="16"/>' +
       '<circle cx="32" cy="62" r="16"/><circle cx="68" cy="62" r="16"/>' +
       '</g>' +
       '<path d="M50 60 L50 88" stroke="#0E5024" stroke-width="3" stroke-linecap="round"/>' +
       '</svg>',
    // 4: 5각 별 (노랑 캔디)
    4: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">' +
       '<polygon points="50,12 62,40 92,42 68,62 76,90 50,74 24,90 32,62 8,42 38,40" ' +
       'fill="#FFFFFF" stroke="#7A5A00" stroke-width="2.5" stroke-linejoin="round"/>' +
       '</svg>',
    // 5: 다이아몬드 (보라 캔디)
    5: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">' +
       '<polygon points="50,10 86,40 50,90 14,40" fill="#FFFFFF" stroke="#3F1466" stroke-width="2.5" stroke-linejoin="round"/>' +
       '<line x1="14" y1="40" x2="86" y2="40" stroke="#3F1466" stroke-width="2"/>' +
       '<line x1="34" y1="22" x2="50" y2="40" stroke="#3F1466" stroke-width="2"/>' +
       '<line x1="66" y1="22" x2="50" y2="40" stroke="#3F1466" stroke-width="2"/>' +
       '</svg>'
};

// Time Attack 모드 설정
var TIME_ATTACK_DURATION = 60;
var TIME_ATTACK_LEVEL =
{
    level        : 0,
    cat_name     : "max",
    grid_size    : 7,
    moves        : 99999,
    target_score : 99999999,
    obstacles    : []
};

// 데코 스프라이트 — 보드 위 고양이/탈출구는 더 이상 사용하지 않음
var SPRITES =
{
    ice           : "🧊",
    stone         : "🪨",
    stone_cracked : "⛰️"
};

// 장애물 초기 hp
var OBSTACLE_HP =
{
    ice   : 1,
    stone : 2
};
