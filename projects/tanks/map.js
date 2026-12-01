// 맵 타일 타입 상수
var TILE =
{
    EMPTY:  0,
    BRICK:  1,
    STEEL:  2,
    BASE_P: 3,
    BASE_E: 4,
    GRASS:  5
};

var BRICK_MAX_HP        = 4;   // 일반 벽돌 최대 HP
var BRICK_REINFORCED_HP = 8;   // 강화 벽돌 최대 HP (아이템 강화 시)
var TILE_SIZE    = 48;
var MAP_COLS     = 20;
var MAP_ROWS     = 15;

// wrap 모드: 0=없음, 1=좌우, 2=전방위
// hole 모드: 0=없음, 1=좌우 구멍, 3=전방위 구멍 (wrap보다 좁은 통로)
var cur_wrap_mode   = 0;
var cur_hole_mode   = 0;
var cur_player_base = { col: 9, row: 11 };
var cur_enemy_base  = { col: 9, row: 3  };

// 강화된 벽돌 여부 (아이템으로 강화 시 true)
var brick_reinforced = [];

// 현재 도시 테마
var cur_city_name = "NEW YORK";

function get_wrap_mode(stage_idx)
{
    if (stage_idx < 10) return 0;
    if (stage_idx < 20) return 1;   // 스테이지 11-20: 좌우 구멍
    if (stage_idx < 30) return 2;   // 스테이지 21-30: 전방위 구멍
    if (stage_idx < 65) return 1;   // 스테이지 31-65: 좌우 완전 개방
    return 2;                        // 스테이지 66+: 전방위 완전 개방
}

// 구멍 모드: 외벽을 완전히 제거하지 않고 중앙 통로만 뚫음
function get_hole_mode(stage_idx)
{
    if (stage_idx >= 10 && stage_idx < 20) return 1;  // 좌우 중앙 통로
    if (stage_idx >= 20 && stage_idx < 30) return 3;  // 전방위 중앙 통로
    return 0;                                           // 구멍 없음
}

// 스테이지 0-9: New York, 10-19: Tokyo, ... 90-99: Beijing
var CITY_THEMES =
[
    { name: "NEW YORK",   p_lm: "liberty",   e_lm: "empire"     },
    { name: "TOKYO",      p_lm: "fuji",       e_lm: "skytree"    },
    { name: "PARIS",      p_lm: "eiffel",     e_lm: "arc"        },
    { name: "LONDON",     p_lm: "bigben",     e_lm: "towerbridge"},
    { name: "DUBAI",      p_lm: "khalifa",    e_lm: "arabhotel"  },
    { name: "SYDNEY",     p_lm: "opera",      e_lm: "hbridge"    },
    { name: "MOSCOW",     p_lm: "basil",      e_lm: "kremlin"    },
    { name: "RIO",        p_lm: "redeemer",   e_lm: "sugarloaf"  },
    { name: "CAIRO",      p_lm: "pyramid",    e_lm: "sphinx"     },
    { name: "BEIJING",    p_lm: "temple",     e_lm: "tiananmen"  }
];

// 도시별 맵 템플릿 10종 (촘촘한 벽돌 배치 — place_base가 기지 위치 덮어씀)
var MAP_TEMPLATES =
[
    // 0. NEW YORK — 맨해튼 격자 (밀집)
    [
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,1,1,0,1,1,0,1,1,0,0,1,1,0,1,1,0,1,1,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,1,0,2,1,0,1,1,0,0,0,0,1,1,0,1,2,0,1,2],
        [2,1,0,2,0,0,0,0,1,0,0,1,0,0,0,0,2,0,1,2],
        [2,0,0,0,0,1,1,0,0,1,1,0,0,1,1,0,0,0,0,2],
        [2,0,1,0,1,0,0,0,0,0,0,0,0,0,0,1,0,1,0,2],
        [2,0,1,0,0,1,1,0,0,1,1,0,0,1,1,0,0,1,0,2],
        [2,1,0,2,0,0,0,0,1,0,0,1,0,0,0,0,2,0,1,2],
        [2,1,0,2,1,0,1,1,0,0,0,0,1,1,0,1,2,0,1,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,1,1,0,1,1,0,1,1,0,0,1,1,0,1,1,0,1,1,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2]
    ],
    // 1. TOKYO — 바둑판 (밀집)
    [
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
        [2,0,0,1,0,0,1,0,0,0,0,0,0,1,0,0,1,0,0,2],
        [2,1,1,0,1,1,0,0,0,1,1,0,0,0,1,1,0,1,1,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,2],
        [2,0,1,0,1,0,1,0,1,0,0,1,0,1,0,1,0,1,0,2],
        [2,1,0,0,0,1,0,0,0,1,1,0,0,0,1,0,0,0,1,2],
        [2,0,0,1,1,0,0,0,0,0,0,0,0,0,0,1,1,0,0,2],
        [2,1,0,0,0,1,0,0,0,1,1,0,0,0,1,0,0,0,1,2],
        [2,0,1,0,1,0,1,0,1,0,0,1,0,1,0,1,0,1,0,2],
        [2,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,1,1,0,1,1,0,0,0,1,1,0,0,0,1,1,0,1,1,2],
        [2,0,0,1,0,0,1,0,0,0,0,0,0,1,0,0,1,0,0,2],
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2]
    ],
    // 2. PARIS — 방사형 (밀집)
    [
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,1,1,0,0,1,1,0,0,0,0,1,1,0,0,1,1,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,0,1,0,1,1,0,0,0,0,0,0,1,1,0,1,0,0,2],
        [2,0,1,0,1,0,0,1,0,0,0,0,1,0,0,1,0,1,0,2],
        [2,1,0,0,1,0,1,0,0,0,0,0,0,1,0,1,0,0,1,2],
        [2,0,0,1,0,1,0,0,0,2,2,0,0,0,1,0,1,0,0,2],
        [2,1,0,0,1,0,1,0,0,0,0,0,0,1,0,1,0,0,1,2],
        [2,0,1,0,1,0,0,1,0,0,0,0,1,0,0,1,0,1,0,2],
        [2,0,0,1,0,1,1,0,0,0,0,0,0,1,1,0,1,0,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,1,1,0,0,1,1,0,0,0,0,1,1,0,0,1,1,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2]
    ],
    // 3. LONDON — 스틸 기둥+벽돌 (밀집)
    [
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,1,1,0,1,0,0,2,0,0,2,0,0,1,0,1,1,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,1,1,0,1,0,0,1,0,0,0,0,1,0,0,1,0,1,1,2],
        [2,0,0,2,0,1,1,0,2,0,0,2,0,1,1,0,2,0,0,2],
        [2,0,1,0,0,0,0,0,0,2,2,0,0,0,0,0,0,1,0,2],
        [2,0,0,0,2,0,0,0,1,0,0,1,0,0,0,2,0,0,0,2],
        [2,0,1,0,0,0,0,0,0,2,2,0,0,0,0,0,0,1,0,2],
        [2,0,0,2,0,1,1,0,2,0,0,2,0,1,1,0,2,0,0,2],
        [2,1,1,0,1,0,0,1,0,0,0,0,1,0,0,1,0,1,1,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,1,1,0,1,0,0,2,0,0,2,0,0,1,0,1,1,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2]
    ],
    // 4. DUBAI — 미래형 블록 (밀집)
    [
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,2,0,0,0,1,1,0,0,0,0,1,1,0,0,0,2,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,0,2],
        [2,0,2,0,0,1,0,0,1,0,0,1,0,0,1,0,0,2,0,2],
        [2,0,0,0,1,0,0,1,0,0,0,0,1,0,0,1,0,0,0,2],
        [2,0,0,0,0,0,1,0,0,2,2,0,0,1,0,0,0,0,0,2],
        [2,0,0,0,1,0,0,1,0,0,0,0,1,0,0,1,0,0,0,2],
        [2,0,2,0,0,1,0,0,1,0,0,1,0,0,1,0,0,2,0,2],
        [2,0,0,1,1,1,0,0,0,0,0,0,0,0,0,1,1,1,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,2,0,0,0,1,1,0,0,0,0,1,1,0,0,0,2,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2]
    ],
    // 5. SYDNEY — 항구 (밀집)
    [
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,0,1,0,0,2,0,0,0,0,0,0,2,0,0,1,0,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,1,1,0,0,1,0,1,0,0,0,0,1,0,1,0,0,1,1,2],
        [2,0,0,1,0,0,1,0,0,0,0,0,0,1,0,0,1,0,0,2],
        [2,0,1,0,1,0,0,0,1,0,0,1,0,0,0,1,0,1,0,2],
        [2,0,0,0,0,1,1,0,0,0,0,0,0,1,1,0,0,0,0,2],
        [2,0,1,0,1,0,0,0,1,0,0,1,0,0,0,1,0,1,0,2],
        [2,0,0,1,0,0,1,0,0,0,0,0,0,1,0,0,1,0,0,2],
        [2,1,1,0,0,1,0,1,0,0,0,0,1,0,1,0,0,1,1,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,0,1,0,0,2,0,0,0,0,0,0,2,0,0,1,0,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2]
    ],
    // 6. MOSCOW — 요새 동심원 (밀집)
    [
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,1,1,1,1,1,0,1,0,0,1,0,1,1,1,1,1,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,1,0,2,2,0,2,2,0,0,2,2,0,2,2,0,1,0,2],
        [2,0,1,0,2,0,1,0,2,0,0,2,0,1,0,2,0,1,0,2],
        [2,0,0,0,0,1,0,0,0,1,1,0,0,0,1,0,0,0,0,2],
        [2,0,0,1,0,0,1,1,0,0,0,0,1,1,0,0,1,0,0,2],
        [2,0,0,0,0,1,0,0,0,1,1,0,0,0,1,0,0,0,0,2],
        [2,0,1,0,2,0,1,0,2,0,0,2,0,1,0,2,0,1,0,2],
        [2,0,1,0,2,2,0,2,2,0,0,2,2,0,2,2,0,1,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,1,1,1,1,1,0,1,0,0,1,0,1,1,1,1,1,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2]
    ],
    // 7. RIO — 웨이브+대각 (밀집)
    [
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,0,1,0,0,1,0,0,0,0,0,0,1,0,0,1,0,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,1,0,0,1,0,0,0,1,0,0,1,0,0,0,1,0,0,1,2],
        [2,0,1,1,0,0,1,1,0,0,0,0,1,1,0,0,1,1,0,2],
        [2,0,0,1,0,1,0,0,1,0,0,1,0,0,1,0,1,0,0,2],
        [2,0,0,0,0,0,0,0,0,1,1,0,0,0,0,0,0,0,0,2],
        [2,0,0,1,0,1,0,0,1,0,0,1,0,0,1,0,1,0,0,2],
        [2,0,1,1,0,0,1,1,0,0,0,0,1,1,0,0,1,1,0,2],
        [2,1,0,0,1,0,0,0,1,0,0,1,0,0,0,1,0,0,1,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,0,1,0,0,1,0,0,0,0,0,0,1,0,0,1,0,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2]
    ],
    // 8. CAIRO — 피라미드+교차로 (밀집)
    [
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,0,0,1,0,0,0,1,0,0,1,0,0,0,1,0,0,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,0,1,1,1,0,1,1,1,0,1,1,1,0,1,1,1,0,2],
        [2,0,0,0,1,0,1,0,1,0,0,0,1,0,1,0,1,0,0,2],
        [2,0,1,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,1,2],
        [2,0,0,0,0,0,0,0,0,2,2,2,0,0,0,0,0,0,0,2],
        [2,0,1,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,1,2],
        [2,0,0,0,1,0,1,0,1,0,0,0,1,0,1,0,1,0,0,2],
        [2,0,0,1,1,1,0,1,1,1,0,1,1,1,0,1,1,1,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,0,0,1,0,0,0,1,0,0,1,0,0,0,1,0,0,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2]
    ],
    // 9. BEIJING — 자금성 대칭 (밀집)
    [
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,1,1,0,0,0,0,0,0,1,1,0,0,0,0,0,0,1,1,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,0,0,0,2,2,0,0,0,0,0,0,0,0,2,2,0,0,0,2],
        [2,0,0,0,2,0,0,1,1,0,0,1,1,0,0,2,0,0,0,2],
        [2,0,1,0,0,0,0,1,1,0,0,1,1,0,0,0,0,1,0,2],
        [2,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,2],
        [2,0,1,0,0,0,0,1,1,0,0,1,1,0,0,0,0,1,0,2],
        [2,0,0,0,2,0,0,1,1,0,0,1,1,0,0,2,0,0,0,2],
        [2,0,0,0,2,2,0,0,0,0,0,0,0,0,2,2,0,0,0,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,1,1,0,0,0,0,0,0,1,1,0,0,0,0,0,0,1,1,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2]
    ]
];

// 기지 위치 테이블 (20가지) — p_row=10: 2×2기지+주변벽돌 후 row13에 스폰 가능
var BASE_POS_TABLE =
[
    { p_col: 9,  p_row: 10, e_col: 9,  e_row: 3 },
    { p_col: 2,  p_row: 10, e_col: 16, e_row: 3 },
    { p_col: 16, p_row: 10, e_col: 2,  e_row: 3 },
    { p_col: 9,  p_row: 10, e_col: 3,  e_row: 3 },
    { p_col: 14, p_row: 10, e_col: 3,  e_row: 3 },
    { p_col: 2,  p_row: 10, e_col: 9,  e_row: 3 },
    { p_col: 16, p_row: 10, e_col: 9,  e_row: 3 },
    { p_col: 5,  p_row: 10, e_col: 13, e_row: 3 },
    { p_col: 13, p_row: 10, e_col: 5,  e_row: 3 },
    { p_col: 9,  p_row: 10, e_col: 16, e_row: 3 },
    { p_col: 3,  p_row: 10, e_col: 14, e_row: 3 },
    { p_col: 14, p_row: 10, e_col: 9,  e_row: 3 },
    { p_col: 7,  p_row: 10, e_col: 11, e_row: 3 },
    { p_col: 11, p_row: 10, e_col: 7,  e_row: 3 },
    { p_col: 5,  p_row: 10, e_col: 14, e_row: 3 },
    { p_col: 13, p_row: 10, e_col: 4,  e_row: 3 },
    { p_col: 2,  p_row: 10, e_col: 15, e_row: 3 },
    { p_col: 16, p_row: 10, e_col: 3,  e_row: 3 },
    { p_col: 6,  p_row: 10, e_col: 11, e_row: 3 },
    { p_col: 11, p_row: 10, e_col: 6,  e_row: 3 }
];

// 100스테이지 기지 위치 배열
var STAGE_BASE_POS = [];
for (var _bpi = 0; _bpi < 100; _bpi++)
{
    STAGE_BASE_POS.push(BASE_POS_TABLE[_bpi % BASE_POS_TABLE.length]);
}

var map_data     = [];
var brick_hp     = [];
var brick_variant = [];  // 타일별 정상 이미지 인덱스 (0~4 랜덤)

// 독수리 기지 HP (항상 4단계: 4회 피격 시 게임 오버)
var EAGLE_MAX_HP       = 4;
var player_base_hp     = EAGLE_MAX_HP;
var enemy_base_hp      = EAGLE_MAX_HP;

// 독수리 HP 초기화
function init_eagle_hp(stage_idx)
{
    player_base_hp = EAGLE_MAX_HP;
    enemy_base_hp  = EAGLE_MAX_HP;
}

// HP 값으로 독수리 크롭 상태 결정 (4단계)
function get_eagle_crop(hp)
{
    if (hp >= 4) return EAGLE_CROPS.intact;
    if (hp === 3) return EAGLE_CROPS.damaged;
    if (hp === 2) return EAGLE_CROPS.burning;
    return EAGLE_CROPS.destroyed;
}

// 스테이지 인덱스를 받아 맵 초기화
function init_map(stage_idx)
{
    var idx      = stage_idx || 0;
    var bp       = STAGE_BASE_POS[idx] || STAGE_BASE_POS[0];
    var city_idx = Math.floor(idx / 10) % 10;
    var template = MAP_TEMPLATES[city_idx];
    var theme    = CITY_THEMES[city_idx];

    cur_player_base = { col: bp.p_col, row: bp.p_row };
    cur_enemy_base  = { col: bp.e_col, row: bp.e_row };
    cur_wrap_mode   = get_wrap_mode(idx);
    cur_hole_mode   = get_hole_mode(idx);
    cur_city_name   = theme.name;

    map_data         = [];
    brick_hp         = [];
    brick_variant    = [];
    brick_reinforced = [];
    for (var r = 0; r < MAP_ROWS; r++)
    {
        map_data[r]         = [];
        brick_hp[r]         = [];
        brick_variant[r]    = [];
        brick_reinforced[r] = [];
        for (var c = 0; c < MAP_COLS; c++)
        {
            map_data[r][c]         = template[r][c];
            brick_hp[r][c]         = (template[r][c] === TILE.BRICK) ? BRICK_MAX_HP : 0;
            brick_variant[r][c]    = Math.floor(Math.random() * 5);
            brick_reinforced[r][c] = false;
        }
    }

    place_base(bp.p_col, bp.p_row, TILE.BASE_P);
    place_base(bp.e_col, bp.e_row, TILE.BASE_E);

    // 구멍 모드: 외벽 중앙에 통로만 뚫음 (전체 제거 아님)
    if (cur_hole_mode > 0 && cur_wrap_mode >= 1)
    {
        var mid_r = Math.floor(MAP_ROWS / 2);
        set_tile(0,            mid_r - 1, TILE.EMPTY, 0);
        set_tile(0,            mid_r,     TILE.EMPTY, 0);
        set_tile(MAP_COLS - 1, mid_r - 1, TILE.EMPTY, 0);
        set_tile(MAP_COLS - 1, mid_r,     TILE.EMPTY, 0);
    }
    else if (cur_wrap_mode >= 1)
    {
        for (var rr = 0; rr < MAP_ROWS; rr++)
        {
            set_tile(0,            rr, TILE.EMPTY, 0);
            set_tile(MAP_COLS - 1, rr, TILE.EMPTY, 0);
        }
    }

    if (cur_hole_mode >= 2 && cur_wrap_mode >= 2)
    {
        var mid_c = Math.floor(MAP_COLS / 2);
        set_tile(mid_c - 1, 0,            TILE.EMPTY, 0);
        set_tile(mid_c,     0,            TILE.EMPTY, 0);
        set_tile(mid_c - 1, MAP_ROWS - 1, TILE.EMPTY, 0);
        set_tile(mid_c,     MAP_ROWS - 1, TILE.EMPTY, 0);
    }
    else if (cur_wrap_mode >= 2)
    {
        for (var cc = 0; cc < MAP_COLS; cc++)
        {
            set_tile(cc, 0,            TILE.EMPTY, 0);
            set_tile(cc, MAP_ROWS - 1, TILE.EMPTY, 0);
        }
    }
}

// 기지 2×2 타일과 주변 벽돌 배치 (독수리가 벽돌 안에 온전히 들어감)
function place_base(col, row, tile_type)
{
    // 기지 2×2 설정
    set_tile(col,     row,     tile_type, 0);
    set_tile(col + 1, row,     tile_type, 0);
    set_tile(col,     row + 1, tile_type, 0);
    set_tile(col + 1, row + 1, tile_type, 0);

    // 2×2 기지 둘레 12칸 벽돌
    var surround =
    [
        { c: col - 1, r: row - 1 }, { c: col,     r: row - 1 },
        { c: col + 1, r: row - 1 }, { c: col + 2, r: row - 1 },
        { c: col - 1, r: row     }, { c: col + 2, r: row     },
        { c: col - 1, r: row + 1 }, { c: col + 2, r: row + 1 },
        { c: col - 1, r: row + 2 }, { c: col,     r: row + 2 },
        { c: col + 1, r: row + 2 }, { c: col + 2, r: row + 2 }
    ];

    for (var i = 0; i < surround.length; i++)
    {
        var sc = surround[i].c;
        var sr = surround[i].r;
        if (sc < 1 || sc >= MAP_COLS - 1 || sr < 1 || sr >= MAP_ROWS - 1) continue;
        if (map_data[sr][sc] === TILE.STEEL) continue;
        set_tile(sc, sr, TILE.BRICK, BRICK_MAX_HP);
    }
}

function set_tile(col, row, tile_type, hp)
{
    if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return;
    map_data[row][col] = tile_type;
    brick_hp[row][col] = hp;
    if (typeof invalidate_map_cache === "function") invalidate_map_cache();
}

function tile_to_px(col, row) { return { x: col * TILE_SIZE, y: row * TILE_SIZE }; }
function px_to_tile(x, y)    { return { col: Math.floor(x / TILE_SIZE), row: Math.floor(y / TILE_SIZE) }; }

// wrap 모드를 고려한 충돌 검사
function is_solid(col, row)
{
    if (cur_wrap_mode >= 1)
    {
        col = ((col % MAP_COLS) + MAP_COLS) % MAP_COLS;
    }
    else if (col < 0 || col >= MAP_COLS) return true;

    if (cur_wrap_mode >= 2)
    {
        row = ((row % MAP_ROWS) + MAP_ROWS) % MAP_ROWS;
    }
    else if (row < 0 || row >= MAP_ROWS) return true;

    var t = map_data[row][col];
    return (t === TILE.BRICK || t === TILE.STEEL || t === TILE.BASE_P || t === TILE.BASE_E);
}

function count_base_tiles(tile_type)
{
    var count = 0;
    for (var r = 0; r < MAP_ROWS; r++)
        for (var c = 0; c < MAP_COLS; c++)
            if (map_data[r][c] === tile_type) count += 1;
    return count;
}

function hit_brick(col, row)
{
    if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return false;
    if (map_data[row][col] !== TILE.BRICK) return false;
    brick_hp[row][col] -= 1;
    if (brick_hp[row][col] <= 0)
    {
        map_data[row][col]         = TILE.EMPTY;
        brick_reinforced[row][col] = false;
    }
    if (typeof invalidate_map_cache === "function") invalidate_map_cache();
    return true;
}

// 아군 기지 주변 벽돌 강화 (아이템 효과)
function fortify_player_base()
{
    var col = cur_player_base.col;
    var row = cur_player_base.row;
    var surround =
    [
        { c: col - 1, r: row - 1 }, { c: col,     r: row - 1 },
        { c: col + 1, r: row - 1 }, { c: col + 2, r: row - 1 },
        { c: col - 1, r: row     }, { c: col + 2, r: row     },
        { c: col - 1, r: row + 1 }, { c: col + 2, r: row + 1 },
        { c: col - 1, r: row + 2 }, { c: col,     r: row + 2 },
        { c: col + 1, r: row + 2 }, { c: col + 2, r: row + 2 }
    ];
    for (var i = 0; i < surround.length; i++)
    {
        var sc = surround[i].c;
        var sr = surround[i].r;
        if (sc < 1 || sc >= MAP_COLS - 1 || sr < 1 || sr >= MAP_ROWS - 1) continue;
        if (map_data[sr][sc] === TILE.STEEL) continue;
        map_data[sr][sc]         = TILE.BRICK;
        brick_hp[sr][sc]         = BRICK_REINFORCED_HP;
        brick_reinforced[sr][sc] = true;
    }
    if (typeof invalidate_map_cache === "function") invalidate_map_cache();
}

function hit_base(col, row)
{
    if (col < 0 || col >= MAP_COLS || row < 0 || row >= MAP_ROWS) return TILE.EMPTY;
    var t = map_data[row][col];
    if (t === TILE.BASE_P || t === TILE.BASE_E)
    {
        map_data[row][col] = TILE.EMPTY;
        return t;
    }
    return TILE.EMPTY;
}

// ─── 랜드마크 드로잉 함수들 ─────────────────────────────────────────

// 자유의 여신상 (New York — player)
function draw_lm_liberty(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.fillRect(cx - 10, cy + 10, 20, 10);
    ctx.fillRect(cx - 6,  cy - 8,  12, 18);
    ctx.beginPath(); ctx.arc(cx, cy - 13, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - 7, cy - 22, 2, 8);
    ctx.fillRect(cx - 1, cy - 24, 2, 10);
    ctx.fillRect(cx + 5, cy - 22, 2, 8);
    ctx.fillRect(cx + 9, cy - 18, 3, 14);
    ctx.beginPath(); ctx.arc(cx + 10, cy - 20, 4, 0, Math.PI * 2); ctx.fill();
}

// 엠파이어 스테이트 빌딩 (New York — enemy)
function draw_lm_empire(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.fillRect(cx - 18, cy + 8,  36, 12);
    ctx.fillRect(cx - 12, cy - 4,  24, 12);
    ctx.fillRect(cx - 7,  cy - 14, 14, 10);
    ctx.fillRect(cx - 3,  cy - 24, 6,  10);
    ctx.fillRect(cx - 1,  cy - 36, 2,  12);
}

// 후지산 (Tokyo — player)
function draw_lm_fuji(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22); ctx.lineTo(cx - 40, cy + 18); ctx.lineTo(cx + 40, cy + 18);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22); ctx.lineTo(cx - 14, cy - 6); ctx.lineTo(cx + 14, cy - 6);
    ctx.closePath(); ctx.fill();
}

// 도쿄 스카이트리 (Tokyo — enemy)
function draw_lm_skytree(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.fillRect(cx - 2, cy - 36, 4, 60);
    ctx.fillRect(cx - 12, cy,     24, 4);
    ctx.fillRect(cx - 8,  cy - 14, 16, 3);
    ctx.beginPath(); ctx.moveTo(cx, cy + 24); ctx.lineTo(cx - 18, cy + 18); ctx.lineTo(cx - 2, cy + 24); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx, cy + 24); ctx.lineTo(cx + 18, cy + 18); ctx.lineTo(cx + 2, cy + 24); ctx.fill();
}

// 에펠탑 (Paris — player)
function draw_lm_eiffel(ctx, cx, cy, col)
{
    ctx.strokeStyle = col;
    ctx.lineWidth   = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 30, cy + 20); ctx.lineTo(cx, cy - 30); ctx.lineTo(cx + 30, cy + 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 2);  ctx.lineTo(cx + 16, cy + 2);
    ctx.moveTo(cx - 8,  cy - 12); ctx.lineTo(cx + 8,  cy - 12);
    ctx.moveTo(cx - 30, cy + 20); ctx.lineTo(cx + 30, cy + 20);
    ctx.stroke();
    ctx.lineWidth = 1;
}

// 개선문 (Paris — enemy)
function draw_lm_arc(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.fillRect(cx - 26, cy - 4, 10, 24);
    ctx.fillRect(cx + 16,  cy - 4, 10, 24);
    ctx.fillRect(cx - 26, cy - 4, 52, 10);
    ctx.fillStyle = SPRITES.ground_color;
    ctx.beginPath(); ctx.arc(cx, cy - 4, 16, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - 16, cy - 4, 32, 10);
}

// 빅벤 (London — player)
function draw_lm_bigben(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.fillRect(cx - 5,  cy - 30, 10, 50);
    ctx.fillRect(cx - 11, cy - 22, 22, 16);
    ctx.fillRect(cx - 3,  cy - 36, 6,  6);
    ctx.fillRect(cx - 13, cy + 14, 26, 6);
}

// 타워 브리지 (London — enemy)
function draw_lm_towerbridge(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.fillRect(cx - 28, cy - 18, 10, 38);
    ctx.fillRect(cx + 18,  cy - 18, 10, 38);
    ctx.fillRect(cx - 18, cy + 4,  36, 5);
    ctx.fillRect(cx - 18, cy - 10, 36, 4);
    ctx.strokeStyle = col; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 23, cy - 14); ctx.lineTo(cx - 18, cy + 6);
    ctx.moveTo(cx + 23, cy - 14); ctx.lineTo(cx + 18, cy + 6);
    ctx.stroke(); ctx.lineWidth = 1;
}

// 부르즈 할리파 (Dubai — player)
function draw_lm_khalifa(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy + 20); ctx.lineTo(cx - 2, cy - 28);
    ctx.lineTo(cx + 2,  cy - 28); ctx.lineTo(cx + 18, cy + 20);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = SPRITES.ground_color;
    ctx.fillRect(cx - 16, cy + 4,  32, 3);
    ctx.fillRect(cx - 11, cy - 8,  22, 3);
    ctx.fillRect(cx - 6,  cy - 18, 12, 3);
    ctx.fillStyle = col;
    ctx.fillRect(cx - 1, cy - 38, 2, 10);
}

// 부르즈 알 아랍 (Dubai — enemy)
function draw_lm_arabhotel(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.fillRect(cx - 12, cy - 28, 4, 50);
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy + 20); ctx.lineTo(cx - 4, cy - 28);
    ctx.lineTo(cx + 26,  cy + 20);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(cx + 18, cy - 28, 14, 3);
}

// 시드니 오페라 하우스 (Sydney — player)
function draw_lm_opera(ctx, cx, cy, col)
{
    ctx.strokeStyle = col; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx - 14, cy + 20, 28, Math.PI * 1.1, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 6,  cy + 20, 22, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    ctx.fillStyle = col;
    ctx.fillRect(cx - 38, cy + 18, 76, 5);
    ctx.lineWidth = 1;
}

// 시드니 하버 브리지 (Sydney — enemy)
function draw_lm_hbridge(ctx, cx, cy, col)
{
    ctx.strokeStyle = col; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy + 22, 36, Math.PI, 0); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 40, cy + 4); ctx.lineTo(cx + 40, cy + 4);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.fillRect(cx - 34, cy - 14, 6, 18);
    ctx.fillRect(cx + 28,  cy - 14, 6, 18);
    ctx.lineWidth = 1;
}

// 성 바실리 대성당 (Moscow — player)
function draw_lm_basil(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.fillRect(cx - 4, cy - 20, 8, 40);
    ctx.beginPath(); ctx.arc(cx, cy - 24, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - 20, cy - 6, 6, 26);
    ctx.beginPath(); ctx.arc(cx - 17, cy - 10, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx + 14, cy - 6,  6, 26);
    ctx.beginPath(); ctx.arc(cx + 17, cy - 10, 5, 0, Math.PI * 2); ctx.fill();
}

// 크렘린 탑 (Moscow — enemy)
function draw_lm_kremlin(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.fillRect(cx - 12, cy - 14, 24, 34);
    ctx.fillRect(cx - 14, cy - 14, 28, 6);
    ctx.beginPath();
    ctx.moveTo(cx, cy - 30); ctx.lineTo(cx - 10, cy - 14); ctx.lineTo(cx + 10, cy - 14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffee00";
    ctx.beginPath(); ctx.arc(cx, cy - 32, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col;
}

// 그리스도 구원자상 (Rio — player)
function draw_lm_redeemer(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.fillRect(cx - 30, cy - 4, 60, 7);
    ctx.fillRect(cx - 4, cy - 26, 8, 46);
    ctx.beginPath(); ctx.arc(cx, cy - 28, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 20); ctx.lineTo(cx, cy + 10); ctx.lineTo(cx + 22, cy + 20);
    ctx.closePath(); ctx.fill();
}

// 슈가로프 산 (Rio — enemy)
function draw_lm_sugarloaf(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx + 12, cy - 20); ctx.lineTo(cx - 8, cy + 18); ctx.lineTo(cx + 34, cy + 18);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 6); ctx.lineTo(cx - 38, cy + 18); ctx.lineTo(cx + 6, cy + 18);
    ctx.closePath(); ctx.fill();
}

// 대피라미드 (Cairo — player)
function draw_lm_pyramid(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22); ctx.lineTo(cx - 38, cy + 18); ctx.lineTo(cx + 38, cy + 18);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffee00";
    ctx.beginPath(); ctx.arc(cx, cy - 22, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col;
}

// 스핑크스 (Cairo — enemy)
function draw_lm_sphinx(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.fillRect(cx - 36, cy + 2,  60, 16);
    ctx.fillRect(cx - 24, cy - 4,  36, 8);
    ctx.beginPath(); ctx.arc(cx + 28, cy - 2, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx + 16, cy - 14, 24, 12);
    ctx.fillRect(cx - 40, cy + 12, 10, 6);
    ctx.fillRect(cx - 28, cy + 12, 10, 6);
}

// 천단 Temple of Heaven (Beijing — player)
function draw_lm_temple(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.fillRect(cx - 30, cy + 12, 60, 8);
    ctx.fillRect(cx - 22, cy + 2,  44, 10);
    ctx.fillRect(cx - 14, cy - 8,  28, 10);
    ctx.beginPath(); ctx.arc(cx, cy - 14, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = SPRITES.ground_color;
    ctx.beginPath(); ctx.arc(cx, cy - 11, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(cx, cy - 14, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - 2, cy - 32, 4, 18);
}

// 천안문 (Beijing — enemy)
function draw_lm_tiananmen(ctx, cx, cy, col)
{
    ctx.fillStyle = col;
    ctx.fillRect(cx - 38, cy - 6, 76, 24);
    ctx.fillRect(cx - 44, cy - 12, 88, 6);
    ctx.fillRect(cx - 22, cy - 24, 44, 12);
    ctx.fillStyle = SPRITES.ground_color;
    ctx.beginPath(); ctx.arc(cx - 22, cy - 6, 8, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - 30, cy - 6, 16, 16);
    ctx.beginPath(); ctx.arc(cx, cy - 6, 8, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - 8, cy - 6, 16, 16);
    ctx.beginPath(); ctx.arc(cx + 22, cy - 6, 8, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx + 14, cy - 6, 16, 16);
}

// 현재 스테이지 도시 랜드마크 그리기 디스패처
function draw_landmark(ctx, cx, cy, lm_type, color, glow)
{
    ctx.shadowBlur  = 0;
    ctx.shadowColor = glow;
    if      (lm_type === "liberty")     { draw_lm_liberty(ctx, cx, cy, color);     }
    else if (lm_type === "empire")      { draw_lm_empire(ctx, cx, cy, color);      }
    else if (lm_type === "fuji")        { draw_lm_fuji(ctx, cx, cy, color);        }
    else if (lm_type === "skytree")     { draw_lm_skytree(ctx, cx, cy, color);     }
    else if (lm_type === "eiffel")      { draw_lm_eiffel(ctx, cx, cy, color);      }
    else if (lm_type === "arc")         { draw_lm_arc(ctx, cx, cy, color);         }
    else if (lm_type === "bigben")      { draw_lm_bigben(ctx, cx, cy, color);      }
    else if (lm_type === "towerbridge") { draw_lm_towerbridge(ctx, cx, cy, color); }
    else if (lm_type === "khalifa")     { draw_lm_khalifa(ctx, cx, cy, color);     }
    else if (lm_type === "arabhotel")   { draw_lm_arabhotel(ctx, cx, cy, color);   }
    else if (lm_type === "opera")       { draw_lm_opera(ctx, cx, cy, color);       }
    else if (lm_type === "hbridge")     { draw_lm_hbridge(ctx, cx, cy, color);     }
    else if (lm_type === "basil")       { draw_lm_basil(ctx, cx, cy, color);       }
    else if (lm_type === "kremlin")     { draw_lm_kremlin(ctx, cx, cy, color);     }
    else if (lm_type === "redeemer")    { draw_lm_redeemer(ctx, cx, cy, color);    }
    else if (lm_type === "sugarloaf")   { draw_lm_sugarloaf(ctx, cx, cy, color);   }
    else if (lm_type === "pyramid")     { draw_lm_pyramid(ctx, cx, cy, color);     }
    else if (lm_type === "sphinx")      { draw_lm_sphinx(ctx, cx, cy, color);      }
    else if (lm_type === "temple")      { draw_lm_temple(ctx, cx, cy, color);      }
    else if (lm_type === "tiananmen")   { draw_lm_tiananmen(ctx, cx, cy, color);   }
    ctx.shadowBlur = 0;
}

// ─── 2D 순수 캔버스 렌더러 ────────────────────────────────────────────────

// 2D 벽돌 타일 그리기 (HP 단계에 따라 색상+균열 표현)
function draw_brick_2d(ctx, px, py, hp)
{
    var ts  = TILE_SIZE;
    var gap = 2;
    var bh  = Math.floor((ts - gap * 3) / 2);

    // HP별 모르타르·벽돌 색상
    var mc, bc, hl, sh;
    if (hp >= 4)
    {
        mc = "#8B7355"; bc = "#C07030"; hl = "#D88848"; sh = "#905020";
    }
    else if (hp === 3)
    {
        mc = "#796448"; bc = "#A05020"; hl = "#B86030"; sh = "#784010";
    }
    else if (hp === 2)
    {
        mc = "#634E38"; bc = "#803010"; hl = "#9A4020"; sh = "#601800";
    }
    else
    {
        mc = "#4A3828"; bc = "#601800"; hl = "#782010"; sh = "#400800";
    }

    // 모르타르 배경
    ctx.fillStyle = mc;
    ctx.fillRect(px, py, ts, ts);

    // 2행 벽돌 (홀짝 오프셋)
    for (var row = 0; row < 2; row++)
    {
        var ry  = py + gap + row * (bh + gap);
        var off = (row === 0) ? 0 : Math.round(ts / 4);

        // 왼쪽 반토막 (오프셋 행만)
        if (off > 0)
        {
            var lw = off - gap;
            if (lw > 0)
            {
                ctx.fillStyle = bc;
                ctx.fillRect(px + gap, ry, lw, bh);
                ctx.fillStyle = hl;
                ctx.fillRect(px + gap, ry, lw, 2);
                ctx.fillStyle = sh;
                ctx.fillRect(px + gap, ry + bh - 2, lw, 2);
            }
        }

        // 메인 벽돌 2개
        var sx  = px + gap + off;
        var bw  = Math.round((ts - off - gap * 3) / 2);

        for (var b = 0; b < 2; b++)
        {
            var bx = sx + b * (bw + gap);
            var rw = Math.min(bw, px + ts - gap - bx);
            if (rw <= 0) continue;

            ctx.fillStyle = bc;
            ctx.fillRect(bx, ry, rw, bh);
            ctx.fillStyle = hl;
            ctx.fillRect(bx, ry, rw, 2);
            ctx.fillRect(bx, ry, 2, bh);
            ctx.fillStyle = sh;
            ctx.fillRect(bx, ry + bh - 2, rw, 2);
            ctx.fillRect(bx + rw - 2, ry, 2, bh);
        }

        // 오른쪽 남은 영역 (오프셋 행)
        if (off > 0)
        {
            var rx = sx + 2 * (bw + gap);
            var rrw = px + ts - gap - rx;
            if (rrw > 0)
            {
                ctx.fillStyle = bc;
                ctx.fillRect(rx, ry, rrw, bh);
                ctx.fillStyle = hl;
                ctx.fillRect(rx, ry, rrw, 2);
                ctx.fillStyle = sh;
                ctx.fillRect(rx, ry + bh - 2, rrw, 2);
            }
        }
    }

    // HP ≤ 2: 균열 오버레이
    if (hp <= 2)
    {
        ctx.save();
        ctx.strokeStyle = "rgba(0,0,0,0.75)";
        ctx.lineWidth   = 1.5;
        ctx.beginPath();
        if (hp === 2)
        {
            ctx.moveTo(px + ts * 0.4,  py);
            ctx.lineTo(px + ts * 0.52, py + ts * 0.4);
            ctx.lineTo(px + ts * 0.65, py + ts);
        }
        else
        {
            ctx.moveTo(px + ts * 0.25, py);
            ctx.lineTo(px + ts * 0.42, py + ts * 0.32);
            ctx.lineTo(px + ts * 0.28, py + ts * 0.68);
            ctx.lineTo(px + ts * 0.42, py + ts);
            ctx.moveTo(px + ts * 0.68, py);
            ctx.lineTo(px + ts * 0.55, py + ts * 0.44);
            ctx.lineTo(px + ts * 0.7,  py + ts * 0.78);
        }
        ctx.stroke();
        ctx.fillStyle = "rgba(0,0,0," + (hp === 1 ? "0.30" : "0.12") + ")";
        ctx.fillRect(px, py, ts, ts);
        ctx.restore();
    }
}

// 강화 벽돌 그리기 (파란/청회색 계열 — 아이템 강화 상태)
function draw_reinforced_brick_2d(ctx, px, py, hp)
{
    var ts  = TILE_SIZE;
    var gap = 2;
    var bh  = Math.floor((ts - gap * 3) / 2);

    // 강화 상태별 청강색 계열
    var mc, bc, hl, sh;
    var ratio = Math.max(0, hp / BRICK_REINFORCED_HP);
    if (ratio > 0.75)
    {
        mc = "#1A3A5C"; bc = "#1E6FA0"; hl = "#4FC3F7"; sh = "#0D47A1";
    }
    else if (ratio > 0.5)
    {
        mc = "#163050"; bc = "#1A5A88"; hl = "#39A6D6"; sh = "#0A3870";
    }
    else if (ratio > 0.25)
    {
        mc = "#122440"; bc = "#154570"; hl = "#2D8AB8"; sh = "#082860";
    }
    else
    {
        mc = "#0E1A30"; bc = "#103058"; hl = "#2070A0"; sh = "#061848";
    }

    ctx.fillStyle = mc;
    ctx.fillRect(px, py, ts, ts);

    for (var row = 0; row < 2; row++)
    {
        var ry  = py + gap + row * (bh + gap);
        var off = (row === 0) ? 0 : Math.round(ts / 4);

        if (off > 0)
        {
            var lw = off - gap;
            if (lw > 0)
            {
                ctx.fillStyle = bc;
                ctx.fillRect(px + gap, ry, lw, bh);
                ctx.fillStyle = hl;
                ctx.fillRect(px + gap, ry, lw, 2);
            }
        }

        var sx = px + gap + off;
        var bw = Math.round((ts - off - gap * 3) / 2);

        for (var b = 0; b < 2; b++)
        {
            var bx = sx + b * (bw + gap);
            var rw = Math.min(bw, px + ts - gap - bx);
            if (rw <= 0) continue;

            ctx.fillStyle = bc;
            ctx.fillRect(bx, ry, rw, bh);
            ctx.fillStyle = hl;
            ctx.fillRect(bx, ry, rw, 2);
            ctx.fillRect(bx, ry, 2, bh);
            ctx.fillStyle = sh;
            ctx.fillRect(bx, ry + bh - 2, rw, 2);
        }
    }

    // 강화 광택 오버레이
    ctx.fillStyle = "rgba(79,195,247,0.12)";
    ctx.fillRect(px, py, ts, ts);
    ctx.strokeStyle = "rgba(79,195,247,0.5)";
    ctx.lineWidth   = 1;
    ctx.strokeRect(px + 1, py + 1, ts - 2, ts - 2);
}

// 2D 독수리 기지 그리기 (HP 4단계 × 아군/적군 색상)
function draw_eagle_2d(ctx, ex, ey, ew, eh, hp, is_enemy)
{
    var cx = ex + ew / 2;
    var cy = ey + eh / 2;
    var s  = Math.min(ew, eh) * 0.32;

    // 팀별 색상 팔레트
    var bg_top, bg_bot, accent, wing_dark, wing_light, glow_col;
    if (is_enemy)
    {
        bg_top     = "#1a0000";
        bg_bot     = "#2d0000";
        accent     = hp >= 3 ? "#FF3030" : "#FF6020";
        wing_dark  = hp >= 3 ? "#8B0000" : "#5A0000";
        wing_light = hp >= 3 ? "#CC2020" : "#993010";
        glow_col   = "rgba(255,40,40,0.35)";
    }
    else
    {
        bg_top     = "#000d1a";
        bg_bot     = "#001530";
        accent     = hp >= 3 ? "#40C4FF" : "#90A4AE";
        wing_dark  = hp >= 3 ? "#003060" : "#1A2A3A";
        wing_light = hp >= 3 ? "#1565C0" : "#37474F";
        glow_col   = "rgba(40,160,255,0.35)";
    }

    ctx.save();

    // 배경 그라디언트
    var bg_grad = ctx.createLinearGradient(ex, ey, ex, ey + eh);
    bg_grad.addColorStop(0, bg_top);
    bg_grad.addColorStop(1, bg_bot);
    ctx.fillStyle = bg_grad;
    ctx.fillRect(ex, ey, ew, eh);

    // 배경 중앙 빛 번짐
    var glow_grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, ew * 0.55);
    glow_grad.addColorStop(0, glow_col);
    glow_grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow_grad;
    ctx.fillRect(ex, ey, ew, eh);

    // (성능 개선) 외곽 헤일로 — shadowBlur 는 TV/저사양 환경에서 매우 비싸므로
    // 대신 펄스 alpha 로 두 겹 외곽 스트로크를 그려 비슷한 글로우 인상을 만든다.
    var halo_pulse = (typeof global_frame !== "undefined") ? (Math.sin(global_frame * 0.06) + 1) / 2 : 0.5;
    var halo_a     = 0.45 + halo_pulse * 0.30;
    ctx.save();
    ctx.lineWidth   = 4;
    ctx.strokeStyle = is_enemy ? "rgba(255,60,60," + (halo_a * 0.45) + ")" : "rgba(80,180,255," + (halo_a * 0.45) + ")";
    ctx.strokeRect(ex,     ey,     ew,     eh);
    ctx.lineWidth   = 2;
    ctx.strokeStyle = accent;
    ctx.strokeRect(ex + 2, ey + 2, ew - 4, eh - 4);
    ctx.restore();

    // 내부 얇은 안쪽 선
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth   = 1;
    ctx.strokeRect(ex + 5, ey + 5, ew - 10, eh - 10);

    if (!is_enemy)
    {
        // ── 아군 기지: 영웅적 황금 별 본부 ──
        var pulse  = (typeof global_frame !== "undefined") ? (Math.sin(global_frame * 0.055) + 1) / 2 : 0.5;
        var pulse2 = (typeof global_frame !== "undefined") ? (Math.sin(global_frame * 0.038 + 1) + 1) / 2 : 0.5;
        var alive  = (hp >= 3);
        var sy0    = cy + s * 0.05;
        var ro     = s * 1.18;   // 별 바깥 반지름
        var ri     = s * 0.44;   // 별 안쪽 반지름
        var si, sa, sr, spx, spy;

        // ── 방어 실드 링 (외곽 원 2겹) ──
        var shield_r = ro * 1.62;
        var shield_a = alive ? (0.18 + pulse * 0.14) : 0.08;
        // 바깥 링
        ctx.strokeStyle = "rgba(64,196,255," + shield_a + ")";
        ctx.lineWidth   = alive ? (2.5 + pulse * 1.5) : 1.5;
        ctx.beginPath();
        ctx.arc(cx, sy0, shield_r, 0, Math.PI * 2);
        ctx.stroke();
        // 안쪽 링
        ctx.strokeStyle = "rgba(144,220,255," + (shield_a * 0.65) + ")";
        ctx.lineWidth   = 1;
        ctx.beginPath();
        ctx.arc(cx, sy0, shield_r * 0.82, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;

        // ── 방사 광선 8줄기 (별에서 퍼져나가는 빛) ──
        if (alive)
        {
            var ray_alpha = 0.08 + pulse2 * 0.10;
            for (var ri2 = 0; ri2 < 8; ri2++)
            {
                var ray_ang = (Math.PI * 2 / 8) * ri2 - Math.PI / 2;
                var rx0 = cx + Math.cos(ray_ang) * ro * 0.6;
                var ry0 = sy0 + Math.sin(ray_ang) * ro * 0.6;
                var rx1 = cx + Math.cos(ray_ang) * shield_r * 1.2;
                var ry1 = sy0 + Math.sin(ray_ang) * shield_r * 1.2;
                var ray_grad = ctx.createLinearGradient(rx0, ry0, rx1, ry1);
                ray_grad.addColorStop(0,   "rgba(255,220,80," + ray_alpha + ")");
                ray_grad.addColorStop(1,   "rgba(255,220,80,0)");
                ctx.strokeStyle = ray_grad;
                ctx.lineWidth   = 3 + pulse * 2;
                ctx.beginPath();
                ctx.moveTo(rx0, ry0);
                ctx.lineTo(rx1, ry1);
                ctx.stroke();
            }
            ctx.lineWidth = 1;
        }

        // ── 별 아래 원형 발광 플랫폼 ──
        var plat_grad = ctx.createRadialGradient(cx, sy0, 0, cx, sy0, ro * 1.1);
        plat_grad.addColorStop(0,   alive ? "rgba(255,200,50," + (0.22 + pulse * 0.12) + ")" : "rgba(180,120,0,0.10)");
        plat_grad.addColorStop(0.5, alive ? "rgba(30,100,200," + (0.18 + pulse2 * 0.08) + ")" : "rgba(20,60,120,0.08)");
        plat_grad.addColorStop(1,   "rgba(0,0,0,0)");
        ctx.fillStyle = plat_grad;
        ctx.beginPath();
        ctx.arc(cx, sy0, ro * 1.1, 0, Math.PI * 2);
        ctx.fill();

        // ── 별 그림자 ──
        ctx.fillStyle = "rgba(0,0,0,0.5)";
        ctx.beginPath();
        for (si = 0; si < 10; si++)
        {
            sa  = -Math.PI / 2 + si * Math.PI / 5;
            sr  = (si % 2 === 0) ? ro : ri;
            spx = cx + Math.cos(sa) * sr + 5;
            spy = sy0 + Math.sin(sa) * sr + 5;
            if (si === 0) ctx.moveTo(spx, spy); else ctx.lineTo(spx, spy);
        }
        ctx.closePath();
        ctx.fill();

        // ── 별 뒷면 글로우 (부드러운 빛 번짐) ──
        var glow_r    = ro * 1.25;
        var glow_a    = alive ? (0.35 + pulse * 0.22) : 0.12;
        var back_glow = ctx.createRadialGradient(cx, sy0, ro * 0.2, cx, sy0, glow_r);
        back_glow.addColorStop(0,   "rgba(255,230,80," + glow_a + ")");
        back_glow.addColorStop(0.5, "rgba(255,160,0," + (glow_a * 0.55) + ")");
        back_glow.addColorStop(1,   "rgba(0,0,0,0)");
        ctx.fillStyle = back_glow;
        ctx.beginPath();
        ctx.arc(cx, sy0, glow_r, 0, Math.PI * 2);
        ctx.fill();

        // ── 별 본체 (방사형 그라디언트 — 3색 황금) ──
        var star_bright = alive ? 1.0 : 0.45;
        var sg0 = ctx.createRadialGradient(cx - ro * 0.22, sy0 - ro * 0.22, 0, cx, sy0, ro * 1.05);
        sg0.addColorStop(0,   "rgba(255,255,230," + star_bright + ")");
        sg0.addColorStop(0.3, "rgba(255,220,50,"  + star_bright + ")");
        sg0.addColorStop(0.7, "rgba(255,160,0,"   + star_bright + ")");
        sg0.addColorStop(1,   "rgba(180,80,0,"    + star_bright + ")");
        ctx.fillStyle = sg0;
        ctx.beginPath();
        for (si = 0; si < 10; si++)
        {
            sa  = -Math.PI / 2 + si * Math.PI / 5;
            sr  = (si % 2 === 0) ? ro : ri;
            spx = cx + Math.cos(sa) * sr;
            spy = sy0 + Math.sin(sa) * sr;
            if (si === 0) ctx.moveTo(spx, spy); else ctx.lineTo(spx, spy);
        }
        ctx.closePath();
        ctx.fill();

        // ── 별 테두리 (밝은 황백 윤곽) ──
        ctx.strokeStyle = alive
            ? "rgba(255,255,200," + (0.55 + pulse * 0.35) + ")"
            : "rgba(200,160,80,0.35)";
        ctx.lineWidth   = alive ? 2 : 1;
        ctx.beginPath();
        for (si = 0; si < 10; si++)
        {
            sa  = -Math.PI / 2 + si * Math.PI / 5;
            sr  = (si % 2 === 0) ? ro : ri;
            spx = cx + Math.cos(sa) * sr;
            spy = sy0 + Math.sin(sa) * sr;
            if (si === 0) ctx.moveTo(spx, spy); else ctx.lineTo(spx, spy);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.lineWidth = 1;

        // ── 내부 작은 별 (겹별 효과) ──
        var ro2 = ro * 0.48;
        var ri2b = ro * 0.19;
        var sg2 = ctx.createRadialGradient(cx, sy0, 0, cx, sy0, ro2);
        sg2.addColorStop(0,   "rgba(255,255,255,0.95)");
        sg2.addColorStop(0.5, "rgba(255,240,130,0.85)");
        sg2.addColorStop(1,   "rgba(255,200,0,0.5)");
        ctx.fillStyle = sg2;
        ctx.beginPath();
        for (si = 0; si < 10; si++)
        {
            sa  = -Math.PI / 2 + si * Math.PI / 5;
            sr  = (si % 2 === 0) ? ro2 : ri2b;
            spx = cx + Math.cos(sa) * sr;
            spy = sy0 + Math.sin(sa) * sr;
            if (si === 0) ctx.moveTo(spx, spy); else ctx.lineTo(spx, spy);
        }
        ctx.closePath();
        ctx.fill();

        // ── 중앙 하이라이트 점 ──
        var hl_grad = ctx.createRadialGradient(cx - ro * 0.14, sy0 - ro * 0.14, 0,
                                                cx, sy0, ro * 0.28);
        hl_grad.addColorStop(0, "rgba(255,255,255,0.92)");
        hl_grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = hl_grad;
        ctx.beginPath();
        ctx.arc(cx - ro * 0.14, sy0 - ro * 0.14, ro * 0.28, 0, Math.PI * 2);
        ctx.fill();

        // ── 모서리 장식 (십자+다이아몬드 4개) ──
        var corners = [
            { x: ex + 10, y: ey + 10 },
            { x: ex + ew - 10, y: ey + 10 },
            { x: ex + 10,      y: ey + eh - 10 },
            { x: ex + ew - 10, y: ey + eh - 10 }
        ];
        var corn_a = alive ? (0.45 + pulse2 * 0.30) : 0.18;
        ctx.fillStyle   = "rgba(64,196,255," + corn_a + ")";
        ctx.strokeStyle = "rgba(64,196,255," + corn_a + ")";
        ctx.lineWidth   = 1;
        for (var ci = 0; ci < corners.length; ci++)
        {
            var crx = corners[ci].x;
            var cry = corners[ci].y;
            var csz = 4;
            // 미니 다이아몬드
            ctx.beginPath();
            ctx.moveTo(crx,       cry - csz);
            ctx.lineTo(crx + csz, cry);
            ctx.lineTo(crx,       cry + csz);
            ctx.lineTo(crx - csz, cry);
            ctx.closePath();
            ctx.fill();
            // 십자
            ctx.beginPath();
            ctx.moveTo(crx - csz * 1.6, cry);
            ctx.lineTo(crx + csz * 1.6, cry);
            ctx.moveTo(crx, cry - csz * 1.6);
            ctx.lineTo(crx, cry + csz * 1.6);
            ctx.stroke();
        }
        ctx.lineWidth = 1;
    }
    else
    {
        // ── 적군 기지: 사악한 해골 ──
        var skc    = cy - s * 0.08;
        var skw    = s * 0.74;
        var skh    = s * 0.70;
        var alive  = (hp >= 3);
        var sk_bone = alive ? "#E8D0C8" : "#B09090";
        var sk_dark = alive ? "#8B0000" : "#4A0000";
        var eye_glow = alive ? "#FF1100" : "#991100";

        // ── 바깥 사악한 오라 (레드 글로우) ──
        var aura = ctx.createRadialGradient(cx, skc, skw * 0.3, cx, skc, skw * 1.4);
        aura.addColorStop(0, "rgba(180,0,0,0)");
        aura.addColorStop(0.7, alive ? "rgba(140,0,0,0.25)" : "rgba(80,0,0,0.18)");
        aura.addColorStop(1,   "rgba(0,0,0,0)");
        ctx.fillStyle = aura;
        ctx.fillRect(ex, ey, ew, eh);

        // ── 두개골 본체 (각진 위+둥근 아래) ──
        var sk_grad = ctx.createRadialGradient(cx - skw * 0.18, skc - skh * 0.28, 0, cx, skc, skw * 1.1);
        sk_grad.addColorStop(0,   alive ? "#F5E8E0" : "#C8A8A0");
        sk_grad.addColorStop(0.5, alive ? "#D4B0A8" : "#A07870");
        sk_grad.addColorStop(1,   alive ? "#8B2020" : "#5A1010");
        ctx.fillStyle = sk_grad;
        ctx.beginPath();
        // 위쪽: 뾰족한 두개골 형태
        ctx.moveTo(cx,           skc - skh * 1.05);
        ctx.bezierCurveTo(cx + skw * 0.35, skc - skh * 1.05,
                          cx + skw,        skc - skh * 0.55,
                          cx + skw,        skc);
        ctx.bezierCurveTo(cx + skw,        skc + skh * 0.45,
                          cx + skw * 0.60, skc + skh * 0.78,
                          cx,              skc + skh * 0.82);
        ctx.bezierCurveTo(cx - skw * 0.60, skc + skh * 0.78,
                          cx - skw,        skc + skh * 0.45,
                          cx - skw,        skc);
        ctx.bezierCurveTo(cx - skw,        skc - skh * 0.55,
                          cx - skw * 0.35, skc - skh * 1.05,
                          cx,              skc - skh * 1.05);
        ctx.closePath();
        ctx.fill();

        // 두개골 테두리 (검붉은 윤곽선)
        ctx.strokeStyle = alive ? "rgba(80,0,0,0.7)" : "rgba(40,0,0,0.6)";
        ctx.lineWidth   = 2;
        ctx.stroke();
        ctx.lineWidth   = 1;

        // ── 눈구멍 (각진 다이아몬드형 — 사악한 인상) ──
        var ey_y = skc - s * 0.10;
        var ex_l = cx - s * 0.30;
        var ex_r = cx + s * 0.30;
        var ew2  = s * 0.24;
        var eh2  = s * 0.28;

        // 왼쪽 눈 (검정 소켓)
        ctx.fillStyle = sk_dark;
        ctx.beginPath();
        ctx.moveTo(ex_l,        ey_y - eh2);        // 위 꼭짓점
        ctx.lineTo(ex_l + ew2,  ey_y);              // 오른쪽
        ctx.lineTo(ex_l,        ey_y + eh2 * 0.7);  // 아래
        ctx.lineTo(ex_l - ew2,  ey_y);              // 왼쪽
        ctx.closePath();
        ctx.fill();

        // 오른쪽 눈
        ctx.beginPath();
        ctx.moveTo(ex_r,        ey_y - eh2);
        ctx.lineTo(ex_r + ew2,  ey_y);
        ctx.lineTo(ex_r,        ey_y + eh2 * 0.7);
        ctx.lineTo(ex_r - ew2,  ey_y);
        ctx.closePath();
        ctx.fill();

        // 눈 붉은 빛 (글로잉 이펙트)
        var eye_r  = s * 0.11;
        var lg     = ctx.createRadialGradient(ex_l, ey_y - eh2 * 0.1, 0, ex_l, ey_y - eh2 * 0.1, eye_r * 2.2);
        lg.addColorStop(0,   eye_glow);
        lg.addColorStop(0.4, alive ? "rgba(255,80,0,0.7)" : "rgba(160,40,0,0.5)");
        lg.addColorStop(1,   "rgba(0,0,0,0)");
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(ex_l, ey_y - eh2 * 0.1, eye_r * 2.2, 0, Math.PI * 2);
        ctx.fill();

        var rg = ctx.createRadialGradient(ex_r, ey_y - eh2 * 0.1, 0, ex_r, ey_y - eh2 * 0.1, eye_r * 2.2);
        rg.addColorStop(0,   eye_glow);
        rg.addColorStop(0.4, alive ? "rgba(255,80,0,0.7)" : "rgba(160,40,0,0.5)");
        rg.addColorStop(1,   "rgba(0,0,0,0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(ex_r, ey_y - eh2 * 0.1, eye_r * 2.2, 0, Math.PI * 2);
        ctx.fill();

        // ── 사악한 눈썹 (V자 — 찡그린 표정) ──
        ctx.strokeStyle = alive ? "rgba(60,0,0,0.9)" : "rgba(30,0,0,0.7)";
        ctx.lineWidth   = s * 0.06;
        ctx.lineCap     = "round";
        // 왼쪽 눈썹 (안쪽이 낮고 바깥이 높음)
        ctx.beginPath();
        ctx.moveTo(ex_l - ew2 * 0.9, ey_y - eh2 * 1.35);
        ctx.lineTo(ex_l + ew2 * 0.5, ey_y - eh2 * 1.75);
        ctx.stroke();
        // 오른쪽 눈썹 (대칭)
        ctx.beginPath();
        ctx.moveTo(ex_r + ew2 * 0.9, ey_y - eh2 * 1.35);
        ctx.lineTo(ex_r - ew2 * 0.5, ey_y - eh2 * 1.75);
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.lineCap   = "butt";

        // ── 코 구멍 (역삼각형, 크고 날카로운) ──
        ctx.fillStyle = sk_dark;
        ctx.beginPath();
        ctx.moveTo(cx,           skc + s * 0.08);
        ctx.lineTo(cx - s * 0.16, skc + s * 0.34);
        ctx.lineTo(cx + s * 0.16, skc + s * 0.34);
        ctx.closePath();
        ctx.fill();

        // ── 턱뼈 + 이빨 ──
        // 턱뼈 경계선
        ctx.strokeStyle = alive ? "rgba(80,0,0,0.5)" : "rgba(40,0,0,0.4)";
        ctx.lineWidth   = 1.5;
        var jaw_y = skc + skh * 0.60;
        ctx.beginPath();
        ctx.moveTo(cx - skw * 0.55, jaw_y);
        ctx.lineTo(cx + skw * 0.55, jaw_y);
        ctx.stroke();
        ctx.lineWidth = 1;

        // 이빨 (불규칙 — 송곳니 포함)
        var teeth_top = jaw_y;
        var teeth_x   = cx - s * 0.42;
        var tooth_specs =
        [
            { w: s*0.13, h: s*0.28, fang: false },
            { w: s*0.10, h: s*0.36, fang: true  },   // 왼 송곳니
            { w: s*0.13, h: s*0.22, fang: false },
            { w: s*0.13, h: s*0.22, fang: false },
            { w: s*0.10, h: s*0.36, fang: true  },   // 오른 송곳니
            { w: s*0.13, h: s*0.28, fang: false }
        ];
        var tx = teeth_x;
        ctx.fillStyle = alive ? "#EDE0D8" : "#B8A0A0";
        for (var ti = 0; ti < tooth_specs.length; ti++)
        {
            var ts2 = tooth_specs[ti];
            if (ts2.fang)
            {
                // 삼각형 송곳니
                ctx.beginPath();
                ctx.moveTo(tx,           teeth_top);
                ctx.lineTo(tx + ts2.w,   teeth_top);
                ctx.lineTo(tx + ts2.w/2, teeth_top + ts2.h);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = alive ? "rgba(80,0,0,0.4)" : "rgba(40,0,0,0.3)";
                ctx.lineWidth   = 0.8;
                ctx.stroke();
                ctx.lineWidth   = 1;
            }
            else
            {
                ctx.fillRect(tx, teeth_top, ts2.w, ts2.h);
                ctx.strokeStyle = alive ? "rgba(80,0,0,0.3)" : "rgba(40,0,0,0.2)";
                ctx.lineWidth   = 0.8;
                ctx.strokeRect(tx, teeth_top, ts2.w, ts2.h);
                ctx.lineWidth   = 1;
            }
            tx += ts2.w + s * 0.025;
        }

        // ── 두개골 균열선 (항상 표시 — 전쟁의 흔적) ──
        ctx.strokeStyle = alive ? "rgba(60,0,0,0.55)" : "rgba(30,0,0,0.45)";
        ctx.lineWidth   = 1;
        ctx.beginPath();
        ctx.moveTo(cx + s * 0.08, skc - skh * 0.9);
        ctx.lineTo(cx + s * 0.18, skc - skh * 0.4);
        ctx.lineTo(cx + s * 0.10, skc + s * 0.05);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx - s * 0.20, skc - skh * 0.6);
        ctx.lineTo(cx - s * 0.10, skc - skh * 0.2);
        ctx.stroke();
    }

    // ── HP 손상 균열 효과 ──
    if (hp < 4)
    {
        ctx.strokeStyle = hp <= 2 ? "rgba(255,80,0,0.9)" : "rgba(255,200,0,0.75)";
        ctx.lineWidth   = 1.5;
        var dmg = 4 - hp;
        // 균열선 (대각)
        if (dmg >= 1) { ctx.beginPath(); ctx.moveTo(ex + 8,  ey + 10); ctx.lineTo(ex + 22, ey + 28); ctx.stroke(); }
        if (dmg >= 2) { ctx.beginPath(); ctx.moveTo(ex + ew - 8, ey + 10); ctx.lineTo(ex + ew - 22, ey + 28); ctx.stroke(); }
        if (dmg >= 3) { ctx.beginPath(); ctx.moveTo(cx - 6, ey + 6); ctx.lineTo(cx + 6, ey + 22); ctx.stroke(); }
        ctx.lineWidth = 1;
    }

    // ── 파괴 단계 어두운 오버레이 ──
    if (hp <= 2)
    {
        ctx.fillStyle = "rgba(0,0,0," + (hp === 1 ? "0.52" : "0.28") + ")";
        ctx.fillRect(ex, ey, ew, eh);
    }

    // 외곽 테두리 재드로우 (오버레이 위)
    ctx.strokeStyle = hp <= 1 ? "rgba(255,60,0,0.6)" : accent;
    ctx.lineWidth   = 2;
    ctx.strokeRect(ex + 2, ey + 2, ew - 4, eh - 4);

    ctx.restore();
}

// 기지 HP 바 그리기
function draw_base_hp_bar(ctx, x, y, w, hp, max_hp, color)
{
    var bar_h   = 5;
    var ratio   = Math.max(0, hp / max_hp);
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(x, y, w, bar_h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.floor(w * ratio), bar_h);
}

// (성능 최적화) 정적 타일(EMPTY/BRICK/STEEL) 사전 렌더 캐시 — 매 프레임 300타일 재렌더 → 한 번만 렌더 후 drawImage 1회로 감소
var map_cache_canvas = null;
var map_cache_dirty  = true;

// 캐시 무효화 — 맵이 변경될 때마다 호출
function invalidate_map_cache()
{
    map_cache_dirty = true;
}

// 단일 정적 타일을 주어진 ctx 에 그림 (캐시 빌드 또는 직접 렌더 모두 사용 가능)
function draw_static_tile(target_ctx, t, r, c)
{
    var px = c * TILE_SIZE;
    var py = r * TILE_SIZE;

    if (t === TILE.EMPTY)
    {
        target_ctx.fillStyle = SPRITES.ground_color;
        target_ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        target_ctx.strokeStyle = "rgba(0,0,0,0.05)";
        target_ctx.lineWidth   = 0.5;
        target_ctx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
    }
    else if (t === TILE.BRICK)
    {
        if (brick_reinforced[r] && brick_reinforced[r][c])
            draw_reinforced_brick_2d(target_ctx, px, py, brick_hp[r][c]);
        else
            draw_brick_2d(target_ctx, px, py, brick_hp[r][c]);
        target_ctx.fillStyle = "rgba(255,235,200,0.08)";
        target_ctx.fillRect(px, py, TILE_SIZE, 2);
        target_ctx.fillStyle = "rgba(0,0,0,0.22)";
        target_ctx.fillRect(px, py + TILE_SIZE - 2, TILE_SIZE, 2);
    }
    else if (t === TILE.STEEL)
    {
        target_ctx.fillStyle = SPRITES.steel_color;
        target_ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        target_ctx.fillStyle = "rgba(255,255,255,0.18)";
        target_ctx.fillRect(px + 1, py + 1, TILE_SIZE - 2, 2);
        target_ctx.fillStyle = "rgba(255,255,255,0.10)";
        target_ctx.fillRect(px + 1, py + 1, 2, TILE_SIZE - 2);
        target_ctx.fillStyle = "rgba(0,0,0,0.32)";
        target_ctx.fillRect(px + 1, py + TILE_SIZE - 3, TILE_SIZE - 2, 2);
        target_ctx.fillStyle = "rgba(0,0,0,0.20)";
        target_ctx.fillRect(px + TILE_SIZE - 3, py + 1, 2, TILE_SIZE - 2);
        target_ctx.strokeStyle = "rgba(255,255,255,0.06)";
        target_ctx.lineWidth   = 1;
        target_ctx.strokeRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    }
}

// 정적 타일 캐시 빌드 (변경 시에만 호출됨)
function build_map_cache()
{
    if (!map_cache_canvas)
    {
        map_cache_canvas = document.createElement("canvas");
        map_cache_canvas.width  = MAP_COLS * TILE_SIZE;
        map_cache_canvas.height = MAP_ROWS * TILE_SIZE;
    }
    var mctx = map_cache_canvas.getContext("2d");
    mctx.clearRect(0, 0, map_cache_canvas.width, map_cache_canvas.height);
    var r, c;
    for (r = 0; r < MAP_ROWS; r++)
    {
        for (c = 0; c < MAP_COLS; c++)
        {
            var t = map_data[r][c];
            // 정적 타일만 캐시 (BASE 는 펄스 애니메이션이라 매 프레임 그려야 함)
            if (t === TILE.EMPTY || t === TILE.BRICK || t === TILE.STEEL)
            {
                draw_static_tile(mctx, t, r, c);
            }
        }
    }
    map_cache_dirty = false;
}

function draw_map(ctx)
{
    var r, c, t;

    // (성능) 정적 타일은 캐시 캔버스 한 장으로 그림 — 변경 있을 때만 재빌드
    if (map_cache_dirty) build_map_cache();
    if (map_cache_canvas) ctx.drawImage(map_cache_canvas, 0, 0);

    // 동적 타일(독수리 기지 — 펄스/광선 애니메이션)만 매 프레임 그림
    for (r = 0; r < MAP_ROWS; r++)
    {
        for (c = 0; c < MAP_COLS; c++)
        {
            t = map_data[r][c];

            if (t === TILE.BASE_P)
            {
                // 좌상단 타일에서 2×2 전체를 한 번에 그림
                if (c === cur_player_base.col && r === cur_player_base.row)
                {
                    var ew  = TILE_SIZE * 2;
                    var eh  = TILE_SIZE * 2;
                    var ebx = c * TILE_SIZE;
                    var eby = r * TILE_SIZE;
                    draw_eagle_2d(ctx, ebx, eby, ew, eh, player_base_hp, false);
                    draw_base_hp_bar(ctx, ebx, eby + eh - 6,
                        ew, player_base_hp, EAGLE_MAX_HP, "#f59e0b");
                }
            }
            else if (t === TILE.BASE_E)
            {
                // 좌상단 타일에서 2×2 전체를 한 번에 그림
                if (c === cur_enemy_base.col && r === cur_enemy_base.row)
                {
                    var ew2  = TILE_SIZE * 2;
                    var eh2  = TILE_SIZE * 2;
                    var ebx2 = c * TILE_SIZE;
                    var eby2 = r * TILE_SIZE;
                    draw_eagle_2d(ctx, ebx2, eby2, ew2, eh2, enemy_base_hp, true);
                    draw_base_hp_bar(ctx, ebx2, eby2 + eh2 - 6,
                        ew2, enemy_base_hp, EAGLE_MAX_HP, "#fb7185");
                }
            }
        }
    }

    draw_tunnel_indicators(ctx);
}

// wrap 터널 입구 표시 — 화살표는 draw_hole_arrows(walls.js)에서 처리
function draw_tunnel_indicators(ctx)
{
}
