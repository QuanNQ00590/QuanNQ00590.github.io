// ============================================================
// Brick Breaker Blitz — Apple Arcade Minimalist Neon Edition
// ES5 only | snake_case | Allman braces | No external deps
// ============================================================

// === RESOLUTION: APP.resolution에서 읽음 (platform.js) ===
var RESOLUTION = (typeof APP !== 'undefined' && APP.resolution) ? APP.resolution : '1080p';

// === PERFORMANCE MODE ===
// AZE: 파티클/이펙트 수는 풀로 유지, shadowBlur만 비활성화 (가장 큰 병목)
var PERF_MODE = false;

// ============================================================
// IS_MOBILE — 모바일(터치) 디바이스 여부에 따라 캔버스/플레이필드 차원 분기
// PC: 1920x1080 가로 (기존)
// 모바일: 1080x1920 세로 — 모든 UI 재배치
// ============================================================
var IS_MOBILE = (typeof APP !== 'undefined' && APP.is_touch);

// === CANVAS ===
var CW, CH;

// === PLAY FIELD ===
var PF_W, PF_H, PF_X, PF_Y, PF_BOTTOM;

// === GRID ===
var GRID_COLS    = 10;
// 블럭 크기: PC 72 / Mobile 88 (+22%, "20% 이상" 충족)
// CELL = BRICK_SIZE + MARGIN. PC 76, Mobile 92.
var BRICK_SIZE   = IS_MOBILE ? 88 : 72;
var BRICK_MARGIN = 4;
var CELL         = BRICK_SIZE + BRICK_MARGIN;
var GRID_W       = GRID_COLS * CELL;
// GRID_ROWS: 더 큰 셀이라 행 수는 줄어도 PF를 거의 채움
//   PC:     10 rows × 76  = 760, DANGER_Y=920  (LAUNCH_Y=947, gap 27)
//   Mobile: 14 rows × 92  = 1288, DANGER_Y=1448 (LAUNCH_Y=1464, gap 16)
var GRID_ROWS    = IS_MOBILE ? 14 : 10;
var GRID_X, GRID_Y, DANGER_Y;

if (IS_MOBILE)
{
    // === 모바일: 세로 1080×1920 ===
    // Brick Breaker 모바일 최적화: HUD 최소화 + 게임 영역 최대 확보
    // 상단 HUD 140px / 게임 영역 1340px (PC의 1.63배) / 하단 컨트롤 440px
    CW = 1080;
    CH = 1920;

    PF_W = 1000;
    PF_H = 1340;                                 // PC 820 × 1.63 = 1336 (1.5배+ 충족)
    PF_X = Math.floor((CW - PF_W) / 2);          // = 40
    PF_Y = 140;                                  // 상단 HUD 140px
    PF_BOTTOM = PF_Y + PF_H;                     // = 1480

    GRID_X = PF_X + Math.floor((PF_W - GRID_W) / 2);
    GRID_Y = PF_Y + 20;
    DANGER_Y = GRID_Y + GRID_ROWS * CELL;
}
else
{
    // === PC: 기존 1920×1080 ===
    CW = 1920;
    CH = 1080;

    PF_W = 1000;
    PF_H = 820;
    PF_X = Math.floor((CW - PF_W) / 2);
    PF_Y = 140;
    PF_BOTTOM = PF_Y + PF_H;

    GRID_X = PF_X + Math.floor((PF_W - GRID_W) / 2);
    GRID_Y = PF_Y + 20;
    DANGER_Y = GRID_Y + GRID_ROWS * CELL;
}

// === BALL ===
// PC 36 (기준 30의 +20%), 모바일 54 (PC의 1.5배 = 기준 30의 +80%)
var BALL_SPEED   = IS_MOBILE ? 54 : 36;
// 공 반지름: PC 11 / Mobile 14 (+27%, "20% 이상" 충족)
var BALL_R       = IS_MOBILE ? 14 : 11;
var BALL_MAX     = 50;
var LAUNCH_DELAY = 45;

// === LAUNCHER (must be after BALL_R) ===
var LAUNCH_X     = PF_X + PF_W / 2;
var LAUNCH_Y     = PF_BOTTOM - BALL_R - 2;

// === PARTICLES ===
var PARTICLE_MAX = PERF_MODE ? 200 : 600;
var POPUP_MAX    = 80;

// === SCORING ===
var SCORE_PER_HP = 10;

// === COMBO ===
var COMBO_DEFS = [
    { min: 5,  text: "NICE!",    color: "#00f5d4", glow: "#00ff44", sz: 90 },
    { min: 10, text: "GREAT!",   color: "#ffd166", glow: "#ffaa00", sz: 100 },
    { min: 20, text: "AWESOME!", color: "#ff8800", glow: "#ff4400", sz: 110 },
    { min: 30, text: "INSANE!",  color: "#ff2a85", glow: "#ff0066", sz: 120 }
];

// === ITEM TYPES ===
var ITEM_TYPES = ["ball_plus", "double_ball", "bomb_shot", "hp_reduce", "shield"];
var ITEM_EMOJI = {
    "ball_plus":   "\uD83D\uDD34",
    "double_ball": "\uD83D\uDFE0",
    "bomb_shot":   "\u2B50",
    "hp_reduce":   "\u26A1",
    "shield":      "\uD83D\uDEE1\uFE0F"
};
var ITEM_NAMES = {
    "ball_plus":   "+1 BALL",
    "double_ball": "2x BALLS",
    "bomb_shot":   "BOMB!",
    "hp_reduce":   "HP DOWN",
    "shield":      "SHIELD"
};

// ============================================================
// GAME STATE
// ============================================================
var gs = {
    phase:          "title",
    stage:          1,
    turn:           0,
    score:          0,
    hi_score:       0,
    hi_stage:       0,

    aim_angle:      90,
    launch_x:       0,          // dynamic: moves to first ball landing spot
    first_landed:   false,      // tracks if first ball has returned this turn
    landed_balls:   [],         // { x, target_x, arrived } — balls sliding to first landing spot

    ball_count:     1,
    balls:          [],
    balls_returned: 0,
    launch_idx:     0,
    launch_total:   0,
    launch_timer:   0,

    bricks:         [],
    items:          [],
    boss:           null,
    boss_max_hp:    0,

    particles:      [],
    popups:         [],

    combo:          0,
    combo_text:     "",
    combo_color:    "",
    combo_glow:     "",
    combo_sz:       0,
    combo_timer:    0,

    shake_x:        0,
    shake_y:        0,
    shake_timer:    0,

    slowmo:         0,

    pw_double:      false,
    pw_bomb:        false,
    pw_shield:      false,

    blink:          0,
    intro_timer:    0,
    clear_timer:    0,
    clear_stars:    0,
    go_alpha:       0,

    key_left:       false,
    key_right:      false,
    paused:         false,

    // 첫 턴 튜토리얼 (Stage 1) — 드래그 조준 + 놓으면 발사 안내
    tutorial_seen:  false,
    tutorial_alpha: 0,

    // animated score display
    display_score:  0
};

// ============================================================
// CANVAS SETUP
// ============================================================
var canvas = document.getElementById("gc");
var ctx    = canvas.getContext("2d");
canvas.width  = CW;
canvas.height = CH;

// canvas shadowBlur 비활성화 — 프레임당 60+회 가우시안 블러가 최대 병목
// 시각적 차이는 미미하나 FPS 차이는 3~4배
(function()
{
    var _noop = function() {};
    Object.defineProperty(ctx, "shadowBlur", {
        get: function() { return 0; },
        set: _noop
    });
    Object.defineProperty(ctx, "shadowOffsetX", {
        get: function() { return 0; },
        set: _noop
    });
    Object.defineProperty(ctx, "shadowOffsetY", {
        get: function() { return 0; },
        set: _noop
    });
})();

// 리사이즈는 index.html의 CSS zoom 스케일링이 담당 — 중복 제거

// ============================================================
// LOCAL STORAGE
// ============================================================
function load_hi()
{
    gs.hi_score = parseInt(localStorage.getItem("bbd_hi") || "0", 10);
    gs.hi_stage = parseInt(localStorage.getItem("bbd_hi_stage") || "0", 10);
}

function save_hi()
{
    localStorage.setItem("bbd_hi", String(gs.hi_score));
    if (gs.stage > gs.hi_stage)
    {
        gs.hi_stage = gs.stage;
        localStorage.setItem("bbd_hi_stage", String(gs.hi_stage));
    }
}

// ============================================================
// PROGRESS SAVE / RESTORE — QA #4 (refresh, tab switch resume)
// ============================================================
function save_progress()
{
    try
    {
        var data = {
            stage:      gs.stage,
            ball_count: gs.ball_count,
            score:      gs.score,
            ts:         Date.now()
        };
        localStorage.setItem("bbd_progress", JSON.stringify(data));
    }
    catch (e) {}
}

function load_progress()
{
    try
    {
        var s = localStorage.getItem("bbd_progress");
        if (!s) { return null; }
        var d = JSON.parse(s);
        if (!d || typeof d.stage !== "number" || d.stage < 1 || d.stage > 100) { return null; }
        return d;
    }
    catch (e) { return null; }
}

function clear_progress()
{
    try { localStorage.removeItem("bbd_progress"); } catch (e) {}
}

function has_saved_progress()
{
    return load_progress() !== null;
}

// ============================================================
// UTILITY
// ============================================================
function pad(n, d)
{
    var s = String(n);
    while (s.length < d) { s = "0" + s; }
    return s;
}

function clamp(v, lo, hi)
{
    return v < lo ? lo : (v > hi ? hi : v);
}

function lerp(a, b, t)
{
    return a + (b - a) * t;
}

function rand_range(lo, hi)
{
    return lo + Math.random() * (hi - lo);
}

function seed_rand(seed)
{
    var s = seed;
    return function()
    {
        s = (s * 16807 + 0) % 2147483647;
        return (s - 1) / 2147483646;
    };
}

// hex to rgb
function hex_rgb(hex)
{
    var r = parseInt(hex.substr(1, 2), 16);
    var g = parseInt(hex.substr(3, 2), 16);
    var b = parseInt(hex.substr(5, 2), 16);
    return [r, g, b];
}

function rgb_str(r, g, b)
{
    return "rgb(" + Math.floor(r) + "," + Math.floor(g) + "," + Math.floor(b) + ")";
}

// ============================================================
// ROUNDED RECT
// ============================================================
function round_rect(c, x, y, w, h, r)
{
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.arcTo(x + w, y, x + w, y + r, r);
    c.lineTo(x + w, y + h - r);
    c.arcTo(x + w, y + h, x + w - r, y + h, r);
    c.lineTo(x + r, y + h);
    c.arcTo(x, y + h, x, y + h - r, r);
    c.lineTo(x, y + r);
    c.arcTo(x, y, x + r, y, r);
    c.closePath();
}

// ============================================================
// STAGE GENERATION
// ============================================================
function stage_base_hp(stage)
{
    if (stage <= 10) { return Math.floor(stage * 0.8) + 1; }
    if (stage <= 30) { return Math.floor(stage * 1.2); }
    if (stage <= 60) { return Math.floor(stage * 1.5); }
    return Math.floor(stage * 2);
}

function stage_density(stage)
{
    return Math.min(0.3 + (stage / 100) * 0.35, 0.65);
}

function pick_brick_type(stage, rng)
{
    var r = rng();
    if (stage >= 51 && r < 0.06) { return "steel"; }
    if (stage >= 41 && r < 0.10) { return "multi"; }
    if (stage >= 31 && r < 0.10) { return "freeze"; }
    if (stage >= 21 && r < 0.12) { return "bomb"; }
    if (stage >= 11 && r < 0.15) { return "hard"; }
    return "normal";
}

function calc_hp(stage, type)
{
    var base = stage_base_hp(stage);
    if (type === "hard")   { return base * 2; }
    if (type === "bomb")   { return Math.max(1, Math.floor(base * 0.6)); }
    if (type === "steel")  { return 9999; }
    if (type === "multi")  { return Math.max(1, Math.floor(base * 0.8)); }
    if (type === "freeze") { return base; }
    return base;
}

// ============================================================
// STRATEGIC STAGE GENERATION — Pattern-based (not random)
// 5 core patterns + variations, designed for chain combos
// ============================================================

// Helper: add brick to list
function add_brick(bricks, c, r, stage, type, rng)
{
    if (c < 0 || c >= GRID_COLS || r < 0 || r >= 8) { return; }
    var t = type || pick_brick_type(stage, rng);
    var hp = calc_hp(stage, t);
    bricks.push({ col: c, row: r, hp: hp, max_hp: hp, type: t, flash: 0 });
}

// Helper: add item
function add_item(items, c, r, type)
{
    if (c < 0 || c >= GRID_COLS || r < 0 || r >= 8) { return; }
    items.push({ col: c, row: r, item_type: type || "ball_plus" });
}

// Helper: pick weighted item (ball_plus 40%)
function pick_item(rng)
{
    var roll = rng();
    if (roll < 0.40) { return "ball_plus"; }
    if (roll < 0.55) { return "double_ball"; }
    if (roll < 0.70) { return "bomb_shot"; }
    if (roll < 0.85) { return "hp_reduce"; }
    return "shield";
}

// Pattern 1: FUNNEL — wide top, narrow bottom, balls funnel to center
function pattern_funnel(bricks, items, stage, rng)
{
    var rows = Math.min(3 + Math.floor(stage / 15), 6);
    var r, c, mid = 5;
    for (r = 0; r < rows; r++)
    {
        var spread = Math.max(1, rows - r);
        for (c = mid - spread; c <= mid + spread - 1; c++)
        {
            if (rng() < 0.15) { continue; } // 15% gaps
            add_brick(bricks, c, r, stage, null, rng);
        }
    }
    // Items in gaps at top (easy to reach)
    add_item(items, mid - 1, 0, "ball_plus");
    add_item(items, mid + 1, 0, pick_item(rng));
    // Bomb in center for chain
    if (stage > 5) { add_brick(bricks, mid, Math.floor(rows / 2), stage, "bomb", rng); }
}

// Pattern 2: POCKET — U/ㄷ shapes that trap balls for multi-hits
function pattern_pocket(bricks, items, stage, rng)
{
    var r, c;
    // Left pocket (U-shape)
    for (r = 0; r < 4; r++) { add_brick(bricks, 0, r, stage, null, rng); }
    for (r = 0; r < 4; r++) { add_brick(bricks, 3, r, stage, null, rng); }
    for (c = 0; c <= 3; c++) { add_brick(bricks, c, 0, stage, null, rng); }
    add_item(items, 1, 2, "ball_plus");
    add_item(items, 2, 2, "double_ball");

    // Right pocket (U-shape)
    for (r = 0; r < 4; r++) { add_brick(bricks, 6, r, stage, null, rng); }
    for (r = 0; r < 4; r++) { add_brick(bricks, 9, r, stage, null, rng); }
    for (c = 6; c <= 9; c++) { add_brick(bricks, c, 0, stage, null, rng); }
    add_item(items, 7, 2, "ball_plus");
    if (stage > 8) { add_brick(bricks, 8, 1, stage, "bomb", rng); }

    // Center connector
    if (stage > 3)
    {
        for (c = 4; c <= 5; c++) { add_brick(bricks, c, 1, stage, null, rng); }
    }
}

// Pattern 3: CASCADE — diagonal lines, hitting one triggers chain
function pattern_cascade(bricks, items, stage, rng)
{
    var r, c;
    // Diagonal from top-left to bottom-right
    for (r = 0; r < 5; r++)
    {
        for (c = r; c < r + 3 && c < GRID_COLS; c++)
        {
            add_brick(bricks, c, r, stage, null, rng);
        }
        // Bomb at end of each row for chain reaction
        if (r > 0 && stage > 5) { add_brick(bricks, r + 3, r, stage, "bomb", rng); }
    }
    // Mirror diagonal
    for (r = 0; r < 4; r++)
    {
        for (c = GRID_COLS - 1 - r; c > GRID_COLS - 4 - r && c >= 0; c--)
        {
            if (rng() < 0.2) { continue; }
            add_brick(bricks, c, r, stage, null, rng);
        }
    }
    // Items along the center gap
    add_item(items, 4, 0, "ball_plus");
    add_item(items, 5, 1, pick_item(rng));
    add_item(items, 4, 3, "ball_plus");
}

// Pattern 4: ZIGZAG — bouncing corridor, satisfying ricochet path
function pattern_zigzag(bricks, items, stage, rng)
{
    var r, c;
    var rows = Math.min(4 + Math.floor(stage / 20), 6);
    for (r = 0; r < rows; r++)
    {
        var offset = (r % 2 === 0) ? 0 : 4;
        for (c = offset; c < offset + 6 && c < GRID_COLS; c++)
        {
            if (rng() < 0.12) { continue; }
            add_brick(bricks, c, r, stage, null, rng);
        }
        // Multi brick at zigzag turn point
        if (stage > 10 && r > 0)
        {
            var turn_c = (r % 2 === 0) ? offset + 5 : offset;
            add_brick(bricks, turn_c, r, stage, "multi", rng);
        }
    }
    // Items at open ends
    add_item(items, 3, 0, "ball_plus");
    add_item(items, 7, 1, "ball_plus");
    if (stage > 6) { add_item(items, 2, 2, pick_item(rng)); }
}

// Pattern 5: TRAP — high HP guards protecting rewards
function pattern_trap(bricks, items, stage, rng)
{
    var r, c;
    // Outer shell of hard bricks
    for (c = 2; c <= 7; c++) { add_brick(bricks, c, 0, stage, "hard", rng); }
    for (r = 1; r < 4; r++)
    {
        add_brick(bricks, 2, r, stage, "hard", rng);
        add_brick(bricks, 7, r, stage, "hard", rng);
    }
    // Inner weak bricks (easy to chain once shell is broken)
    for (c = 3; c <= 6; c++)
    {
        for (r = 1; r < 3; r++)
        {
            add_brick(bricks, c, r, stage, "normal", rng);
        }
    }
    // Treasure inside: bombs for chain + items
    add_brick(bricks, 4, 1, stage, "bomb", rng);
    add_brick(bricks, 5, 1, stage, "bomb", rng);
    add_item(items, 4, 2, "ball_plus");
    add_item(items, 5, 2, "double_ball");
    add_item(items, 3, 2, "ball_plus");
    add_item(items, 6, 2, pick_item(rng));

    // Scattered easy bricks outside
    for (c = 0; c <= 1; c++) { if (rng() < 0.5) { add_brick(bricks, c, 0, stage, null, rng); } }
    for (c = 8; c <= 9; c++) { if (rng() < 0.5) { add_brick(bricks, c, 0, stage, null, rng); } }
}

// Stage 1-5: pure satisfaction — easy, many items, lots of breaking
function pattern_easy(bricks, items, stage, rng)
{
    var r, c;
    var rows = 2 + Math.floor(stage / 2);
    for (r = 0; r < rows; r++)
    {
        for (c = 1; c < GRID_COLS - 1; c++)
        {
            if (rng() < 0.35) { continue; } // lots of gaps
            add_brick(bricks, c, r, stage, "normal", rng);
        }
    }
    // Generous items
    add_item(items, 2, 0, "ball_plus");
    add_item(items, 5, 0, "ball_plus");
    add_item(items, 7, 0, "ball_plus");
    if (stage >= 3) { add_item(items, 4, 1, "double_ball"); }
    if (stage >= 4) { add_item(items, 6, 1, "bomb_shot"); }
}

function generate_stage(stage)
{
    var seed_val = Math.floor(((stage * 2654435761) >>> 0) % 2147483647) + 1;
    var rng = seed_rand(seed_val);
    var bricks = [];
    var items = [];

    // Stage 1-5: easy, satisfying, lots of items
    if (stage <= 5)
    {
        pattern_easy(bricks, items, stage, rng);
    }
    else
    {
        // Pick pattern based on stage with variation
        var patterns = [pattern_funnel, pattern_pocket, pattern_cascade, pattern_zigzag, pattern_trap];
        var pick = Math.floor(rng() * patterns.length);
        // Bias toward funnel/pocket early, trap/cascade later
        if (stage <= 15) { pick = Math.floor(rng() * 3); }      // funnel, pocket, cascade
        else if (stage <= 30) { pick = Math.floor(rng() * 4); }  // + zigzag
        patterns[pick](bricks, items, stage, rng);

        // 20% random extra bricks for variation
        var extra = Math.floor(rng() * 4) + 1;
        var ei;
        for (ei = 0; ei < extra; ei++)
        {
            var ec = Math.floor(rng() * GRID_COLS);
            var er = Math.floor(rng() * 4);
            if (rng() < 0.7) { add_brick(bricks, ec, er, stage, null, rng); }
            else { add_item(items, ec, er, pick_item(rng)); }
        }
    }

    // Ensure minimum bricks
    if (bricks.length < 3)
    {
        var c;
        for (c = 3; c < 7; c++)
        {
            add_brick(bricks, c, 0, stage, "normal", rng);
        }
    }

    // 모바일 전용 후처리:
    //   1) 모든 블럭/아이템 row를 +1 (최상단 row 0를 비워둠)
    //   2) 약 1.5배가 되도록 추가 블럭 보충
    if (IS_MOBILE)
    {
        var bi, ii;
        // 1) row shift +1 (이미 row 8 이상이면 잘림 — 안전)
        for (bi = 0; bi < bricks.length; bi++)
        {
            bricks[bi].row += 1;
        }
        for (ii = 0; ii < items.length; ii++)
        {
            items[ii].row += 1;
        }
        // row 9 이상은 게임오버 라인이므로 정리
        var filtered = [];
        for (bi = 0; bi < bricks.length; bi++)
        {
            if (bricks[bi].row < 9) { filtered.push(bricks[bi]); }
        }
        bricks = filtered;
        var fitems = [];
        for (ii = 0; ii < items.length; ii++)
        {
            if (items[ii].row < 9) { fitems.push(items[ii]); }
        }
        items = fitems;

        // 2) 1.5배가 되도록 약 50% 추가 블럭 무작위 보충 (row 1..8 안)
        var orig_count = bricks.length;
        var extra_target = Math.floor(orig_count * 0.5);
        var attempts = 0;
        while (extra_target > 0 && attempts < 300)
        {
            attempts++;
            var ec = Math.floor(rng() * GRID_COLS);
            var er = 1 + Math.floor(rng() * 8);   // row 1..8 (top row 0 stays empty)
            // 충돌 검사 — 같은 칸에 이미 있으면 스킵
            var occupied = false;
            for (bi = 0; bi < bricks.length; bi++)
            {
                if (bricks[bi].col === ec && bricks[bi].row === er) { occupied = true; break; }
            }
            if (occupied) { continue; }
            // 아이템과도 겹치지 않도록
            for (ii = 0; ii < items.length; ii++)
            {
                if (items[ii].col === ec && items[ii].row === er) { occupied = true; break; }
            }
            if (occupied) { continue; }

            var ntype = pick_brick_type(stage, rng);
            var nhp   = calc_hp(stage, ntype);
            bricks.push({ col: ec, row: er, hp: nhp, max_hp: nhp, type: ntype, flash: 0 });
            extra_target--;
        }
    }

    return { bricks: bricks, items: items, boss: null };
}

function generate_boss_stage(stage)
{
    var rng = seed_rand(stage * 13 + 997);
    var bricks = [];
    var items = [];
    var boss_hp = stage * 10;

    var boss = { col: 3, row: 1, w: 4, h: 3, hp: boss_hp, max_hp: boss_hp, flash: 0 };

    var r, c, hp, type;
    for (r = 0; r < 6; r++)
    {
        for (c = 0; c < GRID_COLS; c++)
        {
            if (r >= boss.row && r < boss.row + boss.h && c >= boss.col && c < boss.col + boss.w)
            {
                continue;
            }
            if (rng() < 0.3)
            {
                type = pick_brick_type(stage, rng);
                hp = calc_hp(stage, type);
                bricks.push({ col: c, row: r, hp: hp, max_hp: hp, type: type, flash: 0 });
            }
            else if (rng() < 0.12)
            {
                var item_roll2 = rng();
                var it;
                if (item_roll2 < 0.40) { it = "ball_plus"; }
                else if (item_roll2 < 0.55) { it = "double_ball"; }
                else if (item_roll2 < 0.70) { it = "bomb_shot"; }
                else if (item_roll2 < 0.85) { it = "hp_reduce"; }
                else { it = "shield"; }
                items.push({ col: c, row: r, item_type: it });
            }
        }
    }

    // 모바일: 보스 스테이지에도 동일하게 row +1 (top row 비움)
    // 보스는 이미 row 1에 위치하므로 row +1 시 row 2부터 시작 — 그대로 적용
    if (IS_MOBILE)
    {
        var bi2, ii2;
        for (bi2 = 0; bi2 < bricks.length; bi2++) { bricks[bi2].row += 1; }
        for (ii2 = 0; ii2 < items.length;  ii2++) { items[ii2].row  += 1; }
        boss.row += 1;
        // row 9 이상 정리
        var fb = [];
        for (bi2 = 0; bi2 < bricks.length; bi2++)
        {
            if (bricks[bi2].row < 9) { fb.push(bricks[bi2]); }
        }
        bricks = fb;
        var fi = [];
        for (ii2 = 0; ii2 < items.length; ii2++)
        {
            if (items[ii2].row < 9) { fi.push(items[ii2]); }
        }
        items = fi;
    }

    return { bricks: bricks, items: items, boss: boss };
}

// ============================================================
// BRICK HELPERS
// ============================================================
function brick_px(col) { return col * CELL + GRID_X; }
function brick_py(row) { return row * CELL + GRID_Y; }

// CrazyGames-style color: smooth HP-ratio gradient
// High HP = cool blue/purple -> Mid = green/yellow -> Low = orange/red
function get_brick_color(hp, max_hp, type)
{
    if (type === "steel")  { return { base: "#778899", glow: "#99aabb" }; }
    if (type === "bomb")   { return { base: "#4a3040", glow: "#ff6688" }; }
    if (type === "hard")   { return { base: "#5533aa", glow: "#8855ee" }; }
    if (type === "multi")  { return { base: "#aa7700", glow: "#ffbb33" }; }
    if (type === "freeze") { return { base: "#3399bb", glow: "#55ccee" }; }

    var ratio = max_hp > 0 ? hp / max_hp : 1;

    // Smooth 5-stop gradient: blue -> teal -> green -> yellow -> orange -> red
    var r, g, b;
    if (ratio > 0.75)
    {
        var t = (ratio - 0.75) / 0.25;
        r = lerp(60, 80, 1 - t);   g = lerp(160, 120, 1 - t);  b = lerp(220, 230, 1 - t);
    }
    else if (ratio > 0.5)
    {
        var t2 = (ratio - 0.5) / 0.25;
        r = lerp(80, 60, t2);   g = lerp(190, 160, t2);  b = lerp(120, 220, t2);
    }
    else if (ratio > 0.25)
    {
        var t3 = (ratio - 0.25) / 0.25;
        r = lerp(230, 80, t3);  g = lerp(180, 190, t3);  b = lerp(50, 120, t3);
    }
    else
    {
        var t4 = ratio / 0.25;
        r = lerp(230, 230, t4); g = lerp(70, 180, t4);   b = lerp(60, 50, t4);
    }

    var base_str = rgb_str(r, g, b);
    var glow_str = rgb_str(Math.min(255, r + 50), Math.min(255, g + 50), Math.min(255, b + 50));
    return { base: base_str, glow: glow_str };
}

function get_brick_emoji(type)
{
    if (type === "bomb")   { return "\uD83D\uDCA3"; }
    if (type === "steel")  { return "\uD83D\uDD12"; }
    if (type === "multi")  { return "\u2728"; }
    if (type === "freeze") { return "\u2744\uFE0F"; }
    return "";
}

// ============================================================
// SCORING
// ============================================================
function add_score(hp_amount)
{
    var mult = 1;
    if (gs.combo >= 30)      { mult = 5; }
    else if (gs.combo >= 20) { mult = 3; }
    else if (gs.combo >= 10) { mult = 2; }
    var pts = hp_amount * SCORE_PER_HP * mult;
    gs.score += pts;
    return pts;
}

// ============================================================
// COMBO FEEDBACK
// ============================================================
function update_combo_text()
{
    gs.combo_text = "";
    var i;
    for (i = COMBO_DEFS.length - 1; i >= 0; i--)
    {
        if (gs.combo >= COMBO_DEFS[i].min)
        {
            gs.combo_text  = COMBO_DEFS[i].text;
            gs.combo_color = COMBO_DEFS[i].color;
            gs.combo_glow  = COMBO_DEFS[i].glow;
            gs.combo_sz    = COMBO_DEFS[i].sz;
            gs.combo_timer = 100;
            sfx_combo();

            // slowmo on 10+ combo
            if (gs.combo >= 10 && gs.slowmo <= 0)
            {
                gs.slowmo = 12;
            }
            break;
        }
    }
}

// ============================================================
// PARTICLES
// ============================================================
function spawn_particles(x, y, color, count, big)
{
    var i;
    for (i = 0; i < count; i++)
    {
        if (gs.particles.length >= PARTICLE_MAX) { gs.particles.shift(); }
        var a = Math.random() * Math.PI * 2;
        var spd = big ? (3 + Math.random() * 8) : (2 + Math.random() * 5);
        var sz = big ? (3 + Math.random() * 8) : (2 + Math.random() * 5);
        gs.particles.push({
            x: x + rand_range(-4, 4),
            y: y + rand_range(-4, 4),
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 1,
            life: 1.0,
            decay: 0.01 + Math.random() * 0.012,
            size: sz,
            color: color
        });
    }
}

function update_particles()
{
    var i;
    for (i = gs.particles.length - 1; i >= 0; i--)
    {
        var p = gs.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.12;
        p.life -= p.decay;
        if (p.life <= 0) { gs.particles.splice(i, 1); }
    }
}

// Optimized: no shadowBlur per-particle (major perf gain on TV)
function draw_particles()
{
    var i, p, sx = gs.shake_x, sy = gs.shake_y;
    for (i = 0; i < gs.particles.length; i++)
    {
        p = gs.particles[i];
        ctx.globalAlpha = p.life * p.life;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x + sx - p.size * p.life, p.y + sy - p.size * p.life, p.size * p.life * 2, p.size * p.life * 2);
    }
    ctx.globalAlpha = 1;
}

// ============================================================
// SCORE POPUPS
// ============================================================
function spawn_popup(x, y, text, color, big)
{
    if (gs.popups.length >= POPUP_MAX) { gs.popups.shift(); }
    gs.popups.push({
        x: x, y: y, text: text, color: color,
        life: 1.0, vy: big ? -3.5 : -2.5,
        scale: big ? 1.5 : 1.0,
        big: !!big
    });
}

function update_popups()
{
    var i;
    for (i = gs.popups.length - 1; i >= 0; i--)
    {
        var p = gs.popups[i];
        p.y += p.vy;
        p.vy *= 0.97;
        p.life -= 0.016;
        if (p.life <= 0) { gs.popups.splice(i, 1); }
    }
}

// Optimized: no save/restore per popup, bigger text
function draw_popups()
{
    var i, p, sx = gs.shake_x, sy = gs.shake_y;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (i = 0; i < gs.popups.length; i++)
    {
        p = gs.popups[i];
        ctx.globalAlpha = Math.min(p.life * 1.5, 1);
        ctx.fillStyle = p.color;
        ctx.font = p.big ? "bold 40px sans-serif" : "bold 32px sans-serif";
        ctx.fillText(p.text, p.x + sx, p.y + sy);
    }
    ctx.globalAlpha = 1;
}

// ============================================================
// SCREEN SHAKE
// ============================================================
function trigger_shake(intensity)
{
    gs.shake_timer = Math.max(gs.shake_timer, 14);
    gs.shake_x = rand_range(-1, 1) * intensity;
    gs.shake_y = rand_range(-1, 1) * intensity;
}

function update_shake()
{
    if (gs.shake_timer > 0)
    {
        gs.shake_timer--;
        var power = gs.shake_timer * 0.9;
        gs.shake_x = rand_range(-1, 1) * power;
        gs.shake_y = rand_range(-1, 1) * power;
    }
    else
    {
        gs.shake_x = 0;
        gs.shake_y = 0;
    }
}

// Update landed balls — accelerating slide toward first landing position
// Only slide during "collecting" phase (after all balls returned)
function update_landed_balls()
{
    if (gs.phase === "shooting") { return; }

    var i, b;
    var all_done = true;
    for (i = 0; i < gs.landed_balls.length; i++)
    {
        b = gs.landed_balls[i];
        if (b.arrived) { continue; }
        all_done = false;
        var dx = b.target_x - b.x;
        // Accelerating: move 15% of remaining distance each frame (min 2px)
        var move = Math.max(Math.abs(dx) * 0.15, 2);
        if (Math.abs(dx) < 3)
        {
            b.x = b.target_x;
            b.arrived = true;
        }
        else
        {
            b.x += (dx > 0 ? move : -move);
        }
    }

    if (gs.phase === "collecting" && all_done)
    {
        gs.phase = "aiming";
    }
}

// ============================================================
// BALL SYSTEM
// ============================================================
function start_shooting()
{
    init_audio();
    sfx_shoot();
    gs.phase = "shooting";
    gs.balls_returned = 0;
    gs.first_landed = false;
    gs.landed_balls = [];
    gs.combo = 0;
    gs.balls = [];

    var total = gs.ball_count;
    if (gs.pw_double) { total = Math.min(total * 2, BALL_MAX); }
    gs.launch_total = total;
    gs.launch_idx = 0;
    gs.launch_timer = 0;
}

function launch_ball()
{
    var rad = gs.aim_angle * Math.PI / 180;
    var vx = Math.cos(rad) * BALL_SPEED;
    var vy = -Math.sin(rad) * BALL_SPEED;

    gs.balls.push({
        x: gs.launch_x, y: LAUNCH_Y,
        vx: vx, vy: vy,
        active: true,
        is_bomb: gs.pw_bomb && gs.launch_idx === 0,
        trail: [],
        has_left: false
    });
    gs.launch_idx++;
}

// AABB collision helper
function collide_ball_rect(ball, rx, ry, rw, rh)
{
    if (ball.x + BALL_R <= rx || ball.x - BALL_R >= rx + rw ||
        ball.y + BALL_R <= ry || ball.y - BALL_R >= ry + rh)
    {
        return false;
    }

    var cx = rx + rw / 2;
    var cy = ry + rh / 2;
    var dx = ball.x - cx;
    var dy = ball.y - cy;
    var ox = (rw / 2 + BALL_R) - Math.abs(dx);
    var oy = (rh / 2 + BALL_R) - Math.abs(dy);

    if (ox < oy)
    {
        ball.vx = -ball.vx;
        ball.x += (dx > 0 ? ox : -ox);
    }
    else
    {
        ball.vy = -ball.vy;
        ball.y += (dy > 0 ? oy : -oy);
    }
    return true;
}

// Damage brick
function damage_brick(idx, dmg)
{
    var b = gs.bricks[idx];
    b.hp -= dmg;
    b.flash = 10;
    var bx = brick_px(b.col) + BRICK_SIZE / 2;
    var by = brick_py(b.row) + BRICK_SIZE / 2;

    if (b.hp <= 0)
    {
        gs.combo++;
        var pts = add_score(b.max_hp);
        var bc = get_brick_color(1, 1, b.type);
        spawn_popup(bx, by, "+" + pts, bc.glow, pts >= 100);
        spawn_particles(bx, by, bc.glow, PERF_MODE ? 8 : 25, true);
        spawn_particles(bx, by, "#ffffff", PERF_MODE ? 3 : 8, false);
        trigger_shake(7 + Math.min(gs.combo, 10));
        sfx_break();
        apply_destroy_effect(b);
        gs.bricks.splice(idx, 1);
        update_combo_text();
    }
    else
    {
        sfx_hit();
    }
}

// Damage boss
function damage_boss(dmg)
{
    var boss = gs.boss;
    boss.hp -= dmg;
    boss.flash = 10;
    var bx = brick_px(boss.col) + (boss.w * CELL) / 2;
    var by = brick_py(boss.row) + (boss.h * CELL) / 2;

    if (boss.hp <= 0)
    {
        gs.combo += 10;
        var pts = add_score(boss.max_hp);
        spawn_popup(bx, by, "+" + pts, "#ffdd00", true);
        spawn_particles(bx, by, "#ff4400", PERF_MODE ? 15 : 50, true);
        spawn_particles(bx, by, "#ffdd00", PERF_MODE ? 12 : 40, true);
        spawn_particles(bx, by, "#ffffff", PERF_MODE ? 6 : 20, true);
        trigger_shake(25);
        sfx_bomb();
        gs.boss = null;
        update_combo_text();
    }
    else
    {
        sfx_hit();
    }
}

// Special destroy effects
function apply_destroy_effect(brick)
{
    var col = brick.col, row = brick.row;
    var i, b;

    if (brick.type === "bomb")
    {
        trigger_shake(18);
        sfx_bomb();
        var ex = brick_px(col) + BRICK_SIZE / 2;
        var ey = brick_py(row) + BRICK_SIZE / 2;
        spawn_particles(ex, ey, "#ff6600", PERF_MODE ? 10 : 35, true);
        spawn_particles(ex, ey, "#ffaa00", PERF_MODE ? 6 : 20, true);

        for (i = gs.bricks.length - 1; i >= 0; i--)
        {
            b = gs.bricks[i];
            if (Math.abs(b.col - col) <= 1 && Math.abs(b.row - row) <= 1 && b.type !== "steel")
            {
                b.hp -= 5;
                b.flash = 10;
                if (b.hp <= 0)
                {
                    gs.combo++;
                    add_score(b.max_hp);
                    spawn_particles(brick_px(b.col) + BRICK_SIZE / 2, brick_py(b.row) + BRICK_SIZE / 2, "#ff6600", PERF_MODE ? 5 : 15, true);
                    gs.bricks.splice(i, 1);
                }
            }
        }
    }
    else if (brick.type === "multi")
    {
        var cx = brick_px(col) + BRICK_SIZE / 2;
        var cy = brick_py(row) + BRICK_SIZE / 2;
        var angles = [30, 90, 150];
        var a;
        for (a = 0; a < 3; a++)
        {
            var rad = angles[a] * Math.PI / 180;
            gs.balls.push({
                x: cx, y: cy,
                vx: Math.cos(rad) * BALL_SPEED,
                vy: -Math.sin(rad) * BALL_SPEED,
                active: true, is_bomb: false, trail: [], has_left: true
            });
            gs.launch_total++;
        }
    }
    else if (brick.type === "freeze")
    {
        for (i = 0; i < gs.bricks.length; i++)
        {
            b = gs.bricks[i];
            if (Math.abs(b.col - col) <= 2 && Math.abs(b.row - row) <= 2 && b.type !== "steel")
            {
                b.hp = Math.max(1, Math.floor(b.hp / 2));
            }
        }
        spawn_particles(brick_px(col) + BRICK_SIZE / 2, brick_py(row) + BRICK_SIZE / 2, "#44ddff", PERF_MODE ? 10 : 30, true);
    }
}

// Collect field item
function collect_item(item)
{
    var t = item.item_type;
    var ix = brick_px(item.col) + BRICK_SIZE / 2;
    var iy = brick_py(item.row) + BRICK_SIZE / 2;

    spawn_popup(ix, iy, ITEM_NAMES[t] || t, "#00ffcc", true);
    spawn_particles(ix, iy, "#00ffaa", PERF_MODE ? 5 : 15, false);
    sfx_item();

    if (t === "ball_plus")       { gs.ball_count = Math.min(gs.ball_count + 1, BALL_MAX); }
    else if (t === "double_ball") { gs.pw_double = true; }
    else if (t === "bomb_shot")   { gs.pw_bomb = true; }
    else if (t === "hp_reduce")
    {
        var j;
        for (j = 0; j < gs.bricks.length; j++)
        {
            if (gs.bricks[j].type !== "steel")
            {
                gs.bricks[j].hp = Math.max(1, gs.bricks[j].hp - Math.max(1, Math.floor(gs.bricks[j].hp * 0.3)));
            }
        }
        if (gs.boss) { gs.boss.hp = Math.max(1, Math.floor(gs.boss.hp * 0.7)); }
    }
    else if (t === "shield") { gs.pw_shield = true; }
}

// Update all balls
function update_balls(dt)
{
    var speed_mult = gs.slowmo > 0 ? 0.35 : 1.0;
    var i, ball, j, b;

    // Launch with delay
    if (gs.launch_idx < gs.launch_total)
    {
        gs.launch_timer += dt * speed_mult;
        if (gs.launch_timer >= LAUNCH_DELAY)
        {
            gs.launch_timer -= LAUNCH_DELAY;
            launch_ball();
        }
    }

    for (i = 0; i < gs.balls.length; i++)
    {
        ball = gs.balls[i];
        if (!ball.active) { continue; }

        // Trail (skip in PERF_MODE — not drawn)
        if (!PERF_MODE)
        {
            ball.trail.push({ x: ball.x, y: ball.y });
            if (ball.trail.length > 4) { ball.trail.shift(); }
        }

        ball.x += ball.vx * speed_mult;
        ball.y += ball.vy * speed_mult;

        // Play field wall bounces
        if (ball.x - BALL_R <= PF_X)
        {
            ball.x = PF_X + BALL_R;
            ball.vx = Math.abs(ball.vx);
            sfx_bounce();
        }
        if (ball.x + BALL_R >= PF_X + PF_W)
        {
            ball.x = PF_X + PF_W - BALL_R;
            ball.vx = -Math.abs(ball.vx);
            sfx_bounce();
        }
        if (ball.y - BALL_R <= PF_Y)
        {
            ball.y = PF_Y + BALL_R;
            ball.vy = Math.abs(ball.vy);
            sfx_bounce();
        }

        // Brick collisions
        for (j = gs.bricks.length - 1; j >= 0; j--)
        {
            b = gs.bricks[j];
            if (collide_ball_rect(ball, brick_px(b.col), brick_py(b.row), BRICK_SIZE, BRICK_SIZE))
            {
                if (b.type !== "steel")
                {
                    damage_brick(j, ball.is_bomb ? 5 : 1);
                }
                else
                {
                    b.flash = 6;
                }
                break;
            }
        }

        // Boss collision
        if (gs.boss)
        {
            var boss = gs.boss;
            var bbx = brick_px(boss.col);
            var bby = brick_py(boss.row);
            var bbw = boss.w * CELL - BRICK_MARGIN;
            var bbh = boss.h * CELL - BRICK_MARGIN;
            if (collide_ball_rect(ball, bbx, bby, bbw, bbh))
            {
                damage_boss(ball.is_bomb ? 5 : 1);
            }
        }

        // Item collection
        for (j = gs.items.length - 1; j >= 0; j--)
        {
            var it = gs.items[j];
            var itx = brick_px(it.col) + BRICK_SIZE / 2;
            var ity = brick_py(it.row) + BRICK_SIZE / 2;
            var dist = Math.sqrt((ball.x - itx) * (ball.x - itx) + (ball.y - ity) * (ball.y - ity));
            if (dist < BALL_R + 28)
            {
                collect_item(it);
                gs.items.splice(j, 1);
            }
        }

        // Has left launcher zone
        if (!ball.has_left && ball.y < LAUNCH_Y - 40)
        {
            ball.has_left = true;
        }

        // Bottom return — first ball sets next launch position, others slide to it
        if (ball.has_left && ball.y + BALL_R >= LAUNCH_Y)
        {
            ball.active = false;
            ball.y = LAUNCH_Y;

            var land_x = clamp(ball.x, PF_X + BALL_R + 5, PF_X + PF_W - BALL_R - 5);

            if (!gs.first_landed)
            {
                // First ball: this becomes the anchor point
                gs.first_landed = true;
                gs.launch_x = land_x;
                gs.landed_balls.push({ x: land_x, target_x: land_x, arrived: true });
            }
            else
            {
                // Subsequent balls: start at landing spot, slide to launch_x
                gs.landed_balls.push({ x: land_x, target_x: gs.launch_x, arrived: false });
            }
            gs.balls_returned++;
        }
    }

    // All returned?
    if (gs.launch_idx >= gs.launch_total && gs.balls_returned >= gs.launch_total)
    {
        end_turn();
    }
}

// ============================================================
// TURN / STAGE MANAGEMENT
// ============================================================
function end_turn()
{
    gs.pw_double = false;
    gs.pw_bomb = false;

    // Stage clear check -- all destroyable bricks gone AND boss dead
    var destroyable = 0;
    var i;
    for (i = 0; i < gs.bricks.length; i++)
    {
        if (gs.bricks[i].type !== "steel") { destroyable++; }
    }
    if (destroyable === 0 && gs.boss === null)
    {
        stage_clear();
        return;
    }

    // Descend bricks + boss (unless shield)
    if (!gs.pw_shield)
    {
        for (i = 0; i < gs.bricks.length; i++) { gs.bricks[i].row++; }
        for (i = 0; i < gs.items.length; i++)  { gs.items[i].row++; }
        if (gs.boss) { gs.boss.row++; }
    }
    gs.pw_shield = false;

    // Remove items that fell off
    for (i = gs.items.length - 1; i >= 0; i--)
    {
        if (gs.items[i].row >= GRID_ROWS) { gs.items.splice(i, 1); }
    }

    // Gameover check -- any brick at or past bottom row
    if (check_gameover())
    {
        trigger_gameover();
        return;
    }

    gs.turn++;
    gs.balls = [];

    // If balls need to slide to first-landed position, enter collecting phase
    var needs_collect = false;
    var ci;
    for (ci = 0; ci < gs.landed_balls.length; ci++)
    {
        if (!gs.landed_balls[ci].arrived) { needs_collect = true; break; }
    }
    gs.phase = needs_collect ? "collecting" : "aiming";
}

// Check if any brick has reached the danger zone
function check_gameover()
{
    var i;
    // Check regular bricks
    for (i = 0; i < gs.bricks.length; i++)
    {
        if (gs.bricks[i].row >= GRID_ROWS - 1)
        {
            return true;
        }
    }
    // Check boss position -- if boss bottom edge is near danger
    if (gs.boss)
    {
        if (gs.boss.row + gs.boss.h >= GRID_ROWS)
        {
            return true;
        }
    }
    return false;
}

function stage_clear()
{
    var stars = 1;
    if (gs.turn <= 3) { stars = 3; }
    else if (gs.turn <= 6) { stars = 2; }

    gs.score += (4 - stars) * 100 + gs.stage * 50;
    gs.clear_stars = stars;
    gs.clear_timer = 150;
    gs.phase = "stage_clear";
    sfx_clear();
}

function next_stage()
{
    gs.stage++;
    if (gs.stage > 100) { clear_progress(); trigger_gameover(); return; }

    save_progress();

    /* Midroll 광고: 매 2레벨 클리어 시 */
    if ((gs.stage - 1) % 2 === 0 && typeof gdsdk_show_midroll === 'function')
    {
        gdsdk_show_midroll().then(function() { load_stage(gs.stage); });
        return;
    }
    load_stage(gs.stage);
}

function load_stage(stage)
{
    gs.turn = 0;
    gs.pw_double = false;
    gs.pw_bomb = false;
    gs.pw_shield = false;
    gs.balls = [];
    gs.particles = [];
    gs.popups = [];
    gs.combo = 0;
    gs.combo_timer = 0;
    gs.slowmo = 0;
    gs.aim_angle = 90;
    gs.first_landed = false;
    // Only reset to center on first stage; otherwise keep where ball landed
    if (stage === 1) { gs.launch_x = LAUNCH_X; }

    var is_boss = (stage % 10 === 0);
    var layout = is_boss ? generate_boss_stage(stage) : generate_stage(stage);

    gs.bricks = layout.bricks;
    gs.items = layout.items;
    gs.boss = layout.boss;
    gs.boss_max_hp = layout.boss ? layout.boss.max_hp : 0;

    gs.intro_timer = 75;
    gs.phase = "stage_intro";
}

function start_game()
{
    init_audio();
    unlock_audio();
    bgm_start();
    clear_progress();
    gs.score = 0;
    gs.display_score = 0;
    gs.stage = 1;
    gs.ball_count = 1;
    gs.paused = false;
    gs.launch_x = LAUNCH_X;
    gs.tutorial_seen  = false;
    gs.tutorial_alpha = 0;
    if (typeof dpad !== "undefined") { dpad.set_enabled(true); }
    if (typeof gameover_ui !== "undefined") { gameover_ui.hide(); }
    load_stage(1);
}

function continue_game()
{
    init_audio();
    unlock_audio();
    bgm_start();
    var p = load_progress();
    if (!p) { start_game(); return; }
    gs.stage         = p.stage;
    gs.ball_count    = Math.max(1, p.ball_count || 1);
    gs.score         = p.score || 0;
    gs.display_score = gs.score;
    gs.paused        = false;
    gs.launch_x      = LAUNCH_X;
    if (typeof dpad !== "undefined") { dpad.set_enabled(true); }
    if (typeof gameover_ui !== "undefined") { gameover_ui.hide(); }
    load_stage(gs.stage);
}

function retry_game()
{
    init_audio();
    unlock_audio();
    bgm_start();
    // 리워드 광고 시청 후 재시도 — 볼 멀티플라이어(ball_count) 유지
    var retry_stage = gs.stage;
    var keep_balls  = Math.max(1, gs.ball_count);
    gs.score = 0;
    gs.display_score = 0;
    gs.ball_count = keep_balls;
    gs.paused = false;
    gs.launch_x = LAUNCH_X;
    if (typeof dpad !== "undefined") { dpad.set_enabled(true); }
    if (typeof gameover_ui !== "undefined") { gameover_ui.hide(); }
    load_stage(retry_stage);
}

function trigger_gameover()
{
    gs.phase = "gameover";
    gs.go_alpha = 0;
    bgm_stop();
    sfx_gameover();
    if (gs.score > gs.hi_score) { gs.hi_score = gs.score; save_hi(); }
    // 진행 상태 정리 — 게임오버 시점에서 메뉴의 Continue 후보에서 제외
    clear_progress();
    // gameover_ui 팝업 표시
    if (typeof gameover_ui !== "undefined") { gameover_ui.show(); }

}

// Parse rgb(r,g,b) or #hex string to [r,g,b]
function parse_rgb(str)
{
    if (str.charAt(0) === "#")
    {
        return hex_rgb(str);
    }
    var m = str.match(/(\d+)/g);
    if (m && m.length >= 3)
    {
        return [parseInt(m[0], 10), parseInt(m[1], 10), parseInt(m[2], 10)];
    }
    return [128, 128, 128];
}

// ============================================================
// DRAWING — BACKGROUND (Apple Arcade minimalist neon)
// ============================================================
var _bg_grad_cache = null;
function draw_background()
{
    if (PERF_MODE)
    {
        // TV: 단색 배경으로 radialGradient 제거
        ctx.fillStyle = "#070418";
        ctx.fillRect(0, 0, CW, CH);
        return;
    }
    if (!_bg_grad_cache)
    {
        _bg_grad_cache = ctx.createRadialGradient(CW / 2, CH / 2, 80, CW / 2, CH / 2, CW * 0.7);
        _bg_grad_cache.addColorStop(0, "#12082e");
        _bg_grad_cache.addColorStop(0.6, "#070418");
        _bg_grad_cache.addColorStop(1, "#03020c");
    }
    ctx.fillStyle = _bg_grad_cache;
    ctx.fillRect(0, 0, CW, CH);
}

// ============================================================
// DRAWING — PLAY FIELD CARD (floating card with rounded corners)
// ============================================================
function draw_playfield_card()
{
    var sx = gs.shake_x;
    var sy = gs.shake_y;
    var x = PF_X + sx;
    var y = PF_Y + sy;
    var rad = 20;

    if (PERF_MODE)
    {
        // Simplified playfield card — solid fill + simple border
        ctx.fillStyle = "rgba(10,6,28,0.95)";
        round_rect(ctx, x, y, PF_W, PF_H, rad);
        ctx.fill();
        ctx.strokeStyle = "rgba(100,170,255,0.35)";
        ctx.lineWidth = 2;
        round_rect(ctx, x, y, PF_W, PF_H, rad);
        ctx.stroke();
    }
    else
    {
        // Soft outer shadow for floating card feel
        ctx.save();
        ctx.shadowColor = "rgba(60,120,255,0.08)";
        ctx.shadowBlur = 60;
        ctx.shadowOffsetY = 8;
        ctx.fillStyle = "rgba(10,6,28,0.95)";
        round_rect(ctx, x, y, PF_W, PF_H, rad);
        ctx.fill();
        ctx.restore();

        // Inner fill — slightly darker than outer background
        var inner_grad = ctx.createLinearGradient(x, y, x, y + PF_H);
        inner_grad.addColorStop(0, "rgba(10,14,36,0.92)");
        inner_grad.addColorStop(0.5, "rgba(8,11,28,0.95)");
        inner_grad.addColorStop(1, "rgba(6,8,22,0.97)");
        ctx.fillStyle = inner_grad;
        round_rect(ctx, x, y, PF_W, PF_H, rad);
        ctx.fill();

        // Clear visible border with glow
        ctx.save();
        ctx.shadowColor = "rgba(80,160,255,0.35)";
        ctx.shadowBlur = 20;
        ctx.strokeStyle = "rgba(100,170,255,0.45)";
        ctx.lineWidth = 2;
        round_rect(ctx, x, y, PF_W, PF_H, rad);
        ctx.stroke();
        ctx.restore();

        // Inner bright edge for crispness
        ctx.strokeStyle = "rgba(140,200,255,0.15)";
        ctx.lineWidth = 1;
        round_rect(ctx, x + 1.5, y + 1.5, PF_W - 3, PF_H - 3, rad - 1);
        ctx.stroke();

        // Danger gradient fade at bottom of play area (replaces danger line)
        var danger_h = 50;
        var danger_y = PF_BOTTOM - danger_h + sy;
        var dg = ctx.createLinearGradient(0, danger_y, 0, PF_BOTTOM + sy);
        dg.addColorStop(0, "rgba(255,80,80,0)");
        dg.addColorStop(0.5, "rgba(255,80,80,0.03)");
        dg.addColorStop(1, "rgba(255,80,80,0.06)");
        ctx.fillStyle = dg;
        ctx.save();
        round_rect(ctx, x, y, PF_W, PF_H, rad);
        ctx.clip();
        ctx.fillRect(x, danger_y, PF_W, danger_h);
        ctx.restore();
    }
}

// ============================================================
// DRAWING — BLOCK MODERN (large rounded, glass, shadow)
// ============================================================
// Neon sign style block
function draw_block_modern(b)
{
    var x = brick_px(b.col) + gs.shake_x;
    var y = brick_py(b.row) + gs.shake_y;
    var colors = get_brick_color(b.hp, b.max_hp, b.type);
    var cx = x + BRICK_SIZE / 2;
    var cy = y + BRICK_SIZE / 2;
    var rad = 14;
    var gc = colors.glow;
    var bc_arr = parse_rgb(colors.base);

    // Flash scale
    var in_flash = b.flash > 0;
    if (in_flash)
    {
        b.flash--;
        var ft = (b.flash + 1) / 10;
        var sc = 1.0 + 0.08 * ft;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(sc, sc);
        ctx.translate(-cx, -cy);

        if (!PERF_MODE)
        {
            ctx.shadowColor = "#ffffff";
            ctx.shadowBlur = 25 * ft;
        }
        ctx.fillStyle = "rgba(255,255,255," + (ft * 0.5) + ")";
        round_rect(ctx, x - 3, y - 3, BRICK_SIZE + 6, BRICK_SIZE + 6, rad + 3);
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    // --- NEON SIGN STYLE ---
    // Dark inner fill
    var inner = rgb_str(
        Math.max(0, bc_arr[0] * 0.15),
        Math.max(0, bc_arr[1] * 0.15),
        Math.max(0, bc_arr[2] * 0.15)
    );
    ctx.fillStyle = inner;
    round_rect(ctx, x, y, BRICK_SIZE, BRICK_SIZE, rad);
    ctx.fill();

    // Outer neon glow border
    ctx.save();
    if (!PERF_MODE)
    {
        ctx.shadowColor = gc;
        ctx.shadowBlur = 18;
    }
    ctx.strokeStyle = gc;
    ctx.lineWidth = 2.5;
    round_rect(ctx, x + 1, y + 1, BRICK_SIZE - 2, BRICK_SIZE - 2, rad - 1);
    ctx.stroke();
    ctx.restore();

    if (!PERF_MODE)
    {
        // Inner softer glow line
        ctx.strokeStyle = "rgba(" + bc_arr[0] + "," + bc_arr[1] + "," + bc_arr[2] + ",0.25)";
        ctx.lineWidth = 1;
        round_rect(ctx, x + 5, y + 5, BRICK_SIZE - 10, BRICK_SIZE - 10, rad - 4);
        ctx.stroke();
    }

    if (!PERF_MODE)
    {
        // Subtle inner gradient glow (light from edges) — skip on TV
        var ig = ctx.createRadialGradient(cx, cy, 5, cx, cy, BRICK_SIZE * 0.55);
        ig.addColorStop(0, "rgba(" + bc_arr[0] + "," + bc_arr[1] + "," + bc_arr[2] + ",0.06)");
        ig.addColorStop(1, "rgba(" + bc_arr[0] + "," + bc_arr[1] + "," + bc_arr[2] + ",0.18)");
        ctx.fillStyle = ig;
        round_rect(ctx, x + 2, y + 2, BRICK_SIZE - 4, BRICK_SIZE - 4, rad - 2);
        ctx.fill();
    }

    // Steel stripes (skip on TV — clip + many strokes is expensive)
    if (b.type === "steel" && !PERF_MODE)
    {
        ctx.save();
        ctx.beginPath();
        round_rect(ctx, x, y, BRICK_SIZE, BRICK_SIZE, rad);
        ctx.clip();
        ctx.strokeStyle = "rgba(255,255,255,0.05)";
        ctx.lineWidth = 2;
        var s;
        for (s = -BRICK_SIZE; s < BRICK_SIZE * 2; s += 9)
        {
            ctx.beginPath();
            ctx.moveTo(x + s, y);
            ctx.lineTo(x + s - BRICK_SIZE, y + BRICK_SIZE);
            ctx.stroke();
        }
        ctx.restore();
    }

    // Type emoji badge
    var emoji = get_brick_emoji(b.type);
    if (emoji)
    {
        ctx.font = "14px serif";
        ctx.textAlign = "right";
        ctx.textBaseline = "top";
        ctx.fillText(emoji, x + BRICK_SIZE - 4, y + 4);
    }

    // HP number
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (b.type === "steel")
    {
        ctx.font = "24px serif";
        ctx.fillText("\uD83D\uDD12", cx, cy);
    }
    else
    {
        var hp_s = String(b.hp);
        var fsz = hp_s.length > 3 ? 18 : (hp_s.length > 2 ? 24 : 32);
        ctx.save();
        if (!PERF_MODE)
        {
            ctx.shadowColor = gc;
            ctx.shadowBlur = 12;
            ctx.fillStyle = gc;
            ctx.font = "bold " + fsz + "px sans-serif";
            ctx.fillText(hp_s, cx, cy);
            ctx.shadowBlur = 4;
        }
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold " + fsz + "px sans-serif";
        ctx.fillText(hp_s, cx, cy);
        ctx.restore();
    }

    if (in_flash)
    {
        ctx.restore();
    }
}

// ============================================================
// DRAWING — AIM GUIDE MODERN (smooth dotted cyan line)
// ============================================================
// Aim guide — stops at brick collision, passes through walls
// Aim guide — starts from launcher CENTER, stops at brick, brighter
function draw_aim_guide_modern()
{
    var ang = gs.aim_angle * Math.PI / 180;
    var step_dx = Math.cos(ang);
    var step_dy = -Math.sin(ang);
    var step_size = 4;
    // Start from current launch position (follows first ball landing)
    var x = gs.launch_x;
    var y = LAUNCH_Y;
    var bounces = 0;
    var steps = 0;
    var max_steps = PERF_MODE ? 600 : 1200;
    var sx = gs.shake_x;
    var sy = gs.shake_y;
    var hit_brick = false;

    var path = [{ x: x, y: y }];
    var bounce_pts = [];

    while (bounces < 5 && steps < max_steps)
    {
        x += step_dx * step_size;
        y += step_dy * step_size;
        steps++;

        // Wall bounces
        var bounced = false;
        if (x <= PF_X + BALL_R)
        {
            x = PF_X + BALL_R;
            step_dx = -step_dx;
            bounced = true;
        }
        if (x >= PF_X + PF_W - BALL_R)
        {
            x = PF_X + PF_W - BALL_R;
            step_dx = -step_dx;
            bounced = true;
        }
        if (y <= PF_Y + BALL_R)
        {
            y = PF_Y + BALL_R;
            step_dy = -step_dy;
            bounced = true;
        }
        if (y >= LAUNCH_Y) { break; }

        if (bounced)
        {
            bounces++;
            bounce_pts.push({ x: x, y: y });
        }

        // Brick collision check
        var bi;
        for (bi = 0; bi < gs.bricks.length; bi++)
        {
            var bb = gs.bricks[bi];
            var bbx = brick_px(bb.col);
            var bby = brick_py(bb.row);
            if (x + BALL_R > bbx && x - BALL_R < bbx + BRICK_SIZE &&
                y + BALL_R > bby && y - BALL_R < bby + BRICK_SIZE)
            {
                hit_brick = true;
                break;
            }
        }
        if (!hit_brick && gs.boss)
        {
            var boss = gs.boss;
            var bsx = brick_px(boss.col);
            var bsy = brick_py(boss.row);
            var bsw = boss.w * CELL - BRICK_MARGIN;
            var bsh = boss.h * CELL - BRICK_MARGIN;
            if (x + BALL_R > bsx && x - BALL_R < bsx + bsw &&
                y + BALL_R > bsy && y - BALL_R < bsy + bsh)
            {
                hit_brick = true;
            }
        }

        path.push({ x: x, y: y });
        if (hit_brick) { break; }
    }

    // Draw as small round dots evenly spaced along path
    var dot_spacing = PERF_MODE ? 30 : 18;
    var dot_r = 3;
    var total_dist = 0;
    var next_dot = dot_spacing * 0.5;  // start half-step in
    var pi;

    // Calculate cumulative distances
    ctx.fillStyle = "rgba(0,220,255,0.5)";
    for (pi = 1; pi < path.length; pi++)
    {
        var pdx = path[pi].x - path[pi - 1].x;
        var pdy = path[pi].y - path[pi - 1].y;
        total_dist += Math.sqrt(pdx * pdx + pdy * pdy);

        if (total_dist >= next_dot)
        {
            ctx.beginPath();
            ctx.arc(path[pi].x + sx, path[pi].y + sy, dot_r, 0, Math.PI * 2);
            ctx.fill();
            next_dot += dot_spacing;
        }
    }

    // Slightly larger dots at wall bounce points
    for (bi = 0; bi < bounce_pts.length; bi++)
    {
        var bp = bounce_pts[bi];
        ctx.fillStyle = "rgba(0,234,255,0.6)";
        ctx.beginPath();
        ctx.arc(bp.x + sx, bp.y + sy, dot_r + 1.5, 0, Math.PI * 2);
        ctx.fill();
    }

    // End point — slightly larger dot (brick hit = red, wall = cyan)
    var end_x = path[path.length - 1].x + sx;
    var end_y = path[path.length - 1].y + sy;
    if (hit_brick)
    {
        ctx.fillStyle = "rgba(255,120,120,0.6)";
        ctx.beginPath();
        ctx.arc(end_x, end_y, dot_r + 2, 0, Math.PI * 2);
        ctx.fill();
    }
    else
    {
        ctx.fillStyle = "rgba(0,234,255,0.6)";
        ctx.beginPath();
        ctx.arc(end_x, end_y, dot_r + 2, 0, Math.PI * 2);
        ctx.fill();
    }
}

// ============================================================
// DRAWING — BALLS (clean white, cyan glow, highlight, trail)
// ============================================================
function draw_balls()
{
    var i, j, ball, t;
    for (i = 0; i < gs.balls.length; i++)
    {
        ball = gs.balls[i];
        if (!ball.active) { continue; }

        var bx = ball.x + gs.shake_x;
        var by = ball.y + gs.shake_y;

        // Short 3-frame trail fading to transparent (skip on TV)
        if (!PERF_MODE)
        {
            for (j = 0; j < ball.trail.length; j++)
            {
                t = ball.trail[j];
                var alpha = (j + 1) / ball.trail.length * 0.15;
                ctx.globalAlpha = alpha;
                ctx.fillStyle = ball.is_bomb ? "#ff8844" : "rgba(150,210,255,0.8)";
                ctx.beginPath();
                ctx.arc(t.x + gs.shake_x, t.y + gs.shake_y, BALL_R * 0.35, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        }

        // Ball — clean white with subtle cyan glow
        ctx.save();
        if (!PERF_MODE)
        {
            ctx.shadowColor = ball.is_bomb ? "#ff4400" : "rgba(0,200,255,0.7)";
            ctx.shadowBlur = 8;
        }
        ctx.fillStyle = ball.is_bomb ? "#ff5522" : "#eef2ff";
        ctx.beginPath();
        ctx.arc(bx, by, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Tiny highlight dot (skip on TV)
        if (!PERF_MODE)
        {
            ctx.fillStyle = "rgba(255,255,255,0.7)";
            ctx.beginPath();
            ctx.arc(bx - 2, by - 2, BALL_R * 0.25, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // Draw landed balls — visible during BOTH shooting AND aiming (for sliding animation)
    if (gs.landed_balls.length > 0)
    {
        var sy2 = gs.shake_y;
        var sx2 = gs.shake_x;
        var li;
        var any_moving = false;
        for (li = 0; li < gs.landed_balls.length; li++)
        {
            var lb = gs.landed_balls[li];
            if (!lb.arrived) { any_moving = true; }
            ctx.fillStyle = "#eef2ff";
            ctx.beginPath();
            ctx.arc(lb.x + sx2, LAUNCH_Y + sy2, BALL_R, 0, Math.PI * 2);
            ctx.fill();
        }

        // Count label at anchor point during shooting
        if (gs.phase === "shooting" && gs.balls_returned > 0)
        {
            ctx.fillStyle = "rgba(255,255,255,0.7)";
            ctx.font = "bold 16px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "bottom";
            ctx.fillText("\u00D7" + gs.balls_returned, gs.launch_x + sx2, LAUNCH_Y + sy2 - BALL_R - 6);
        }

        // Once all arrived during aiming, clear (launcher draws the single ball)
        if (gs.phase === "aiming" && !any_moving)
        {
            gs.landed_balls = [];
        }
    }
}

// ============================================================
// DRAWING — SHOOT BUTTON (pill, green gradient, pulse glow)
// ============================================================
// Control hint — shown only during aiming, minimal text
function draw_control_hint()
{
    if (IS_MOBILE) { return; }   // \ubaa8\ubc14\uc77c\uc740 \ud654\uba74\uc758 d-pad \uc790\uccb4\uac00 \uc548\ub0b4 \uc5ed\ud560 \u2014 hint \uc228\uae40
    var pulse = 0.4 + 0.3 * Math.sin(Date.now() * 0.003);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255,255,255," + (0.25 + 0.15 * pulse) + ")";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("\u2190 \u2192  AIM          OK  SHOOT", CW / 2, CH - 30);
}

// ============================================================
// TUTORIAL \u2014 Stage 1 \uccab \ud134 \ub4dc\ub798\uadf8 \uc870\uc900/\ubc1c\uc0ac \uc548\ub0b4
// \uc0ac\uc6a9\uc790\uac00 \uccab \uc785\ub825\ud558\uba74 \uc790\ub3d9\uc73c\ub85c \uc0ac\ub77c\uc9d0 (\ud398\uc774\ub4dc \uc544\uc6c3)
// ============================================================
function draw_tutorial_overlay()
{
    // \ud45c\uc2dc \uc870\uac74: Stage 1 + \uccab \ud50c\ub808\uc774 \ud134(1) + aiming + \uc77c\uc2dc\uc815\uc9c0 \uc544\ub2d8
    var should_show = (gs.stage === 1)
                   && (gs.turn === 1)
                   && (gs.phase === "aiming")
                   && !gs.paused
                   && !gs.tutorial_seen;

    // \uc54c\ud30c \ud398\uc774\ub4dc \uc778/\uc544\uc6c3
    if (should_show) { gs.tutorial_alpha = Math.min(gs.tutorial_alpha + 0.025, 1); }
    else             { gs.tutorial_alpha = Math.max(gs.tutorial_alpha - 0.06,  0); }

    if (gs.tutorial_alpha <= 0) { return; }

    var t = Date.now() * 0.002;
    var alpha = gs.tutorial_alpha;

    // 1) \uc88c\uc6b0\ub85c \uc6c0\uc9c1\uc774\ub294 \uc190\uac00\ub77d \uac00\uc774\ub4dc \u2014 \ub7f0\ucc98 \uc704\ucabd\uc5d0\uc11c \uc88c\uc6b0 \uc2a4\uc719
    var swing = Math.sin(t) * (IS_MOBILE ? 220 : 180);
    var fy    = LAUNCH_Y - (IS_MOBILE ? 220 : 160);
    var fx    = LAUNCH_X + swing;

    ctx.save();
    ctx.globalAlpha = alpha;

    // \uc190\uac00\ub77d \ud2b8\ub808\uc77c (\uc2a4\uc719 \uacbd\ub85c \ud45c\uc2dc)
    ctx.strokeStyle = "rgba(0,220,255,0.35)";
    ctx.lineWidth = IS_MOBILE ? 6 : 4;
    ctx.setLineDash([12, 14]);
    ctx.lineDashOffset = -t * 30;
    ctx.beginPath();
    ctx.moveTo(LAUNCH_X - (IS_MOBILE ? 220 : 180), fy);
    ctx.lineTo(LAUNCH_X + (IS_MOBILE ? 220 : 180), fy);
    ctx.stroke();
    ctx.setLineDash([]);

    // \uc190\uac00\ub77d \uc6d0 (\ud384\uc2a4)
    var pulse = 1 + 0.15 * Math.sin(t * 4);
    var r = (IS_MOBILE ? 36 : 28) * pulse;
    ctx.shadowColor = "rgba(0,255,180,0.7)";
    ctx.shadowBlur = 30;
    ctx.fillStyle = "rgba(0,255,180,0.45)";
    ctx.beginPath();
    ctx.arc(fx, fy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,255,200,0.95)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(fx, fy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // \uc190\uac00\ub77d \uc774\ubaa8\uc9c0(\ubbf8\ub9ac \uc54c\ub824\uc9c4 \uc2dc\uac01 \ub2e8\uc11c)
    ctx.font = (IS_MOBILE ? 56 : 44) + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("\ud83d\udc46", fx, fy);

    // 2) \uc548\ub0b4 \ud14d\uc2a4\ud2b8 \u2014 \ub450 \uc904
    var tw_y_main = LAUNCH_Y - (IS_MOBILE ? 380 : 240);
    var tw_y_sub  = tw_y_main + (IS_MOBILE ? 70 : 46);

    var main_fs = IS_MOBILE ? 56 : 36;
    var sub_fs  = IS_MOBILE ? 36 : 22;

    ctx.shadowColor = "rgba(0,220,255,0.6)";
    ctx.shadowBlur = 20;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold " + main_fs + "px sans-serif";
    ctx.fillText("DRAG TO AIM", CW / 2, tw_y_main);
    ctx.shadowBlur = 0;

    ctx.fillStyle = "rgba(0,255,180,0.95)";
    ctx.font = "bold " + sub_fs + "px sans-serif";
    ctx.fillText("Release to shoot", CW / 2, tw_y_sub);

    ctx.restore();
}

// ============================================================
// DRAWING — LAUNCHER (cyan triangle, direction arrow, angle)
// ============================================================
// Launcher — just the ball sitting on the bottom edge
function draw_launcher()
{
    // Only show during aiming when no landing animation running
    if (gs.phase !== "aiming") { return; }
    if (gs.landed_balls.length > 0) { return; }

    var lx = gs.launch_x + gs.shake_x;
    var ly = LAUNCH_Y + gs.shake_y;

    // The ball itself — same appearance as flying balls
    ctx.save();
    ctx.shadowColor = "rgba(0,200,255,0.5)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#eef2ff";
    ctx.beginPath();
    ctx.arc(lx, ly, BALL_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Highlight dot
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.beginPath();
    ctx.arc(lx - 2, ly - 2, BALL_R * 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Ball count (if more than 1)
    if (gs.ball_count > 1)
    {
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.font = "bold 16px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText("\u00D7" + gs.ball_count, lx, ly - 14);
    }
}

// ============================================================
// DRAWING — HUD MODERN (top bar, side panels, combo)
// ============================================================

// Circle badge helper
function draw_circle_badge(cx, cy, r, color)
{
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.2;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;

    ctx.fillStyle = "rgba(8,10,28,0.7)";
    ctx.beginPath();
    ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
    ctx.fill();
}

// Powerup pill badge helper
function draw_powerup_pill(cx, y, text, color)
{
    var w = 130;
    var h = 34;
    var x = cx - w / 2;
    var pulse = 0.6 + 0.4 * Math.sin(Date.now() * 0.005);

    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 8 * pulse;
    ctx.fillStyle = "rgba(8,10,28,0.8)";
    round_rect(ctx, x, y, w, h, h / 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.4 + 0.3 * pulse;
    ctx.lineWidth = 1.5;
    round_rect(ctx, x, y, w, h, h / 2);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;

    ctx.fillStyle = color;
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, cx, y + h / 2);
}

// ============================================================
// HUD HELPERS
// ============================================================

// 반투명 카드 배경을 그리는 헬퍼
function draw_panel_card(x, y, w, h, accent_color)
{
    ctx.save();
    if (!PERF_MODE)
    {
        ctx.shadowColor = accent_color || "rgba(0,200,255,0.2)";
        ctx.shadowBlur = 20;
    }
    ctx.fillStyle = "rgba(8,12,30,0.85)";
    round_rect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = accent_color || "rgba(0,200,255,0.2)";
    ctx.lineWidth = 1;
    round_rect(ctx, x, y, w, h, 14);
    ctx.stroke();
    ctx.restore();
}

// 라벨 + 값 세트를 카드 안에 그리는 헬퍼
function draw_card_stat(cx, y, label, value, value_color, value_size)
{
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.font = "bold 11px sans-serif";
    ctx.fillText(label, cx, y);
    ctx.save();
    if (!PERF_MODE && value_color)
    {
        ctx.shadowColor = value_color;
        ctx.shadowBlur = 10;
    }
    ctx.fillStyle = value_color || "#ffffff";
    ctx.font = "bold " + (value_size || 36) + "px sans-serif";
    ctx.fillText(String(value), cx, y + 28);
    ctx.restore();
}

// ============================================================
// DRAWING — HUD MODERN (redesigned: top bar + left/right panels)
// ============================================================
function draw_hud_modern()
{
    // 애니메이션 스코어 카운터 (기존 로직 유지)
    if (gs.display_score < gs.score)
    {
        var diff = gs.score - gs.display_score;
        gs.display_score += Math.max(1, Math.ceil(diff * 0.15));
        if (gs.display_score > gs.score) { gs.display_score = gs.score; }
    }

    // 모바일은 세로 전용 HUD 사용
    if (IS_MOBILE) { draw_hud_mobile(); return; }

    // ─────────────────────────────────────────
    // [TOP BAR] SCORE 중앙 + 그라디언트 배경
    // ─────────────────────────────────────────
    if (PERF_MODE)
    {
        ctx.fillStyle = "rgba(5,5,28,0.95)";
        ctx.fillRect(0, 0, CW, 100);
    }
    else
    {
        var hud_grad = ctx.createLinearGradient(0, 0, 0, 110);
        hud_grad.addColorStop(0, "rgba(5,5,28,0.97)");
        hud_grad.addColorStop(0.85, "rgba(5,5,20,0.7)");
        hud_grad.addColorStop(1, "rgba(5,5,20,0)");
        ctx.fillStyle = hud_grad;
        ctx.fillRect(0, 0, CW, 110);
    }

    // SCORE 라벨
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(0,210,255,0.5)";
    ctx.font = "bold 12px sans-serif";
    ctx.fillText("SCORE", CW / 2, 16);

    // SCORE 값 (크게)
    ctx.save();
    if (!PERF_MODE)
    {
        ctx.shadowColor = "rgba(0,220,255,0.5)";
        ctx.shadowBlur = 18;
    }
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 72px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(pad(gs.display_score, 7), CW / 2, 62);
    ctx.restore();

    // ─────────────────────────────────────────
    // [LEFT PANEL] INFO 카드 (STAGE / TURN / 파워업)
    // ─────────────────────────────────────────
    var lp_x  = 20;
    var lp_w  = 160;
    var lp_cx = lp_x + lp_w / 2;

    // ── INFO 카드 ──
    var info_card_y = 130;
    var info_card_h = 200;
    draw_panel_card(lp_x, info_card_y, lp_w, info_card_h, "rgba(255,80,220,0.25)");

    // STAGE
    ctx.fillStyle = "rgba(255,80,220,0.6)";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("STAGE", lp_cx, info_card_y + 18);
    ctx.save();
    if (!PERF_MODE)
    {
        ctx.shadowColor = "rgba(255,80,220,0.5)";
        ctx.shadowBlur = 10;
    }
    ctx.fillStyle = "#ff66dd";
    ctx.font = "bold 44px sans-serif";
    ctx.fillText(String(gs.stage), lp_cx, info_card_y + 52);
    ctx.restore();

    // 구분선
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lp_x + 16, info_card_y + 82);
    ctx.lineTo(lp_x + lp_w - 16, info_card_y + 82);
    ctx.stroke();

    // TURN
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("TURN", lp_cx, info_card_y + 100);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText(String(gs.turn), lp_cx, info_card_y + 130);

    // 파워업 상태 (아이콘 row)
    var pw_y = info_card_y + 162;
    ctx.font = "18px sans-serif";
    ctx.textAlign = "center";
    var pw_icons = "";
    if (gs.pw_double)  { pw_icons += "\uD83D\uDFE0 "; }
    if (gs.pw_bomb)    { pw_icons += "\u2B50 "; }
    if (gs.pw_shield)  { pw_icons += "\uD83D\uDEE1\uFE0F"; }
    if (pw_icons !== "")
    {
        ctx.fillStyle = "#ffffff";
        ctx.fillText(pw_icons, lp_cx, pw_y + 8);
    }
    else
    {
        ctx.fillStyle = "rgba(255,255,255,0.15)";
        ctx.font = "10px sans-serif";
        ctx.fillText("NO POWER", lp_cx, pw_y + 8);
    }

    // ─────────────────────────────────────────
    // [RIGHT PANEL] BEST / COMBO / BALLS+LEFT
    // ─────────────────────────────────────────
    var rp_w  = 160;
    var rp_x  = CW - 20 - rp_w;
    var rp_cx = rp_x + rp_w / 2;

    // ── BEST SCORE 카드 ──
    var best_card_y = 130;
    var best_card_h = 72;
    draw_panel_card(rp_x, best_card_y, rp_w, best_card_h, "rgba(255,180,0,0.2)");
    ctx.fillStyle = "rgba(255,180,0,0.5)";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("BEST", rp_cx, best_card_y + 16);
    ctx.save();
    if (!PERF_MODE)
    {
        ctx.shadowColor = "rgba(255,180,0,0.4)";
        ctx.shadowBlur = 8;
    }
    ctx.fillStyle = "#ffcc44";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText(pad(gs.hi_score, 7), rp_cx, best_card_y + 46);
    ctx.restore();

    // ── COMBO 카드 ──
    var combo_card_y = best_card_y + best_card_h + 12;
    var combo_card_h = 140;
    var combo_color;
    if (gs.combo >= 30)      { combo_color = "#ff2a85"; }
    else if (gs.combo >= 20) { combo_color = "#ff8800"; }
    else if (gs.combo >= 10) { combo_color = "#ffd166"; }
    else if (gs.combo >= 5)  { combo_color = "#00f5d4"; }
    else                     { combo_color = "rgba(255,255,255,0.15)"; }

    draw_panel_card(rp_x, combo_card_y, rp_w, combo_card_h,
        gs.combo > 0 ? combo_color : "rgba(255,255,255,0.08)");

    ctx.fillStyle = gs.combo > 0 ? combo_color : "rgba(255,255,255,0.2)";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("COMBO", rp_cx, combo_card_y + 16);

    ctx.save();
    if (!PERF_MODE && gs.combo > 0)
    {
        ctx.shadowColor = combo_color;
        ctx.shadowBlur = 20;
    }
    ctx.fillStyle = gs.combo > 0 ? "#ffffff" : "#1e2a3a";
    ctx.font = "bold 68px sans-serif";
    ctx.fillText(String(gs.combo), rp_cx, combo_card_y + 72);
    ctx.restore();

    // 콤보 배율 뱃지
    var mult = 1;
    if (gs.combo >= 30) { mult = 5; }
    else if (gs.combo >= 20) { mult = 3; }
    else if (gs.combo >= 10) { mult = 2; }
    if (mult > 1)
    {
        ctx.save();
        if (!PERF_MODE)
        {
            ctx.shadowColor = combo_color;
            ctx.shadowBlur = 10;
        }
        ctx.fillStyle = combo_color;
        ctx.font = "bold 20px sans-serif";
        ctx.fillText("\u00D7" + mult + " BONUS", rp_cx, combo_card_y + 118);
        ctx.restore();
    }
    else
    {
        ctx.fillStyle = "rgba(255,255,255,0.15)";
        ctx.font = "10px sans-serif";
        ctx.fillText("\u00D71", rp_cx, combo_card_y + 118);
    }

    // ── BALLS / LEFT 카드 ──
    var bl_card_y = combo_card_y + combo_card_h + 12;
    var bl_card_h = 110;
    draw_panel_card(rp_x, bl_card_y, rp_w, bl_card_h, "rgba(0,200,255,0.15)");

    // BALLS
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("BALLS", rp_cx, bl_card_y + 16);
    ctx.save();
    if (!PERF_MODE)
    {
        ctx.shadowColor = "rgba(255,80,80,0.5)";
        ctx.shadowBlur = 8;
    }
    ctx.fillStyle = "#ff5566";
    ctx.font = "bold 32px sans-serif";
    ctx.fillText("\uD83D\uDD34 \u00D7" + gs.ball_count, rp_cx, bl_card_y + 46);
    ctx.restore();

    // 구분선
    ctx.strokeStyle = "rgba(255,255,255,0.07)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rp_x + 14, bl_card_y + 68);
    ctx.lineTo(rp_x + rp_w - 14, bl_card_y + 68);
    ctx.stroke();

    // BRICKS LEFT
    var remaining = 0;
    var ri;
    for (ri = 0; ri < gs.bricks.length; ri++)
    {
        if (gs.bricks[ri].type !== "steel") { remaining++; }
    }
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.font = "bold 10px sans-serif";
    ctx.fillText("LEFT", rp_cx, bl_card_y + 82);
    ctx.fillStyle = remaining > 0 ? "#aaddff" : "#00f5d4";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(String(remaining), rp_cx, bl_card_y + 100);

    // BOSS HP (보스 스테이지일 때만)
    if (gs.boss)
    {
        var boss_pct = Math.ceil((gs.boss.hp / gs.boss.max_hp) * 100);
        ctx.fillStyle = "#ff6644";
        ctx.font = "bold 11px sans-serif";
        ctx.fillText("BOSS  " + boss_pct + "%", rp_cx, bl_card_y + bl_card_h + 20);
    }
}

// ============================================================
// HUD — 모바일 세로 전용 (Compact strip 140px)
// 상단 슬림 바: [STAGE/BALLS]  [SCORE]  [PAUSE-자리]
// 좌우 모서리에 작은 칩, 가운데 큰 SCORE.
// 콤보·파워업·BOSS HP는 PF 위에 floating 텍스트로.
// ============================================================
function draw_hud_mobile()
{
    var HUD_H = 140;

    // 배경 그라디언트
    if (PERF_MODE)
    {
        ctx.fillStyle = "rgba(5,5,28,0.92)";
        ctx.fillRect(0, 0, CW, HUD_H);
    }
    else
    {
        var hud_grad = ctx.createLinearGradient(0, 0, 0, HUD_H);
        hud_grad.addColorStop(0,    "rgba(5,5,28,0.95)");
        hud_grad.addColorStop(0.7,  "rgba(5,5,20,0.6)");
        hud_grad.addColorStop(1,    "rgba(5,5,20,0)");
        ctx.fillStyle = hud_grad;
        ctx.fillRect(0, 0, CW, HUD_H);
    }

    // SCORE 라벨 (작게, 상단)
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(0,210,255,0.55)";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText("SCORE", CW / 2, 22);

    // SCORE 값 (메인 큰 숫자)
    ctx.save();
    if (!PERF_MODE)
    {
        ctx.shadowColor = "rgba(0,220,255,0.55)";
        ctx.shadowBlur = 18;
    }
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 64px sans-serif";
    ctx.fillText(pad(gs.display_score, 7), CW / 2, 70);
    ctx.restore();

    // 좌측 칩 — STAGE
    var chip_y = 18;
    var chip_h = 50;
    ctx.save();
    ctx.fillStyle = "rgba(255,80,220,0.55)";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("STAGE", 30, chip_y);
    if (!PERF_MODE) { ctx.shadowColor = "rgba(255,80,220,0.45)"; ctx.shadowBlur = 8; }
    ctx.fillStyle = "#ff66dd";
    ctx.font = "bold 38px sans-serif";
    ctx.textBaseline = "top";
    ctx.fillText(String(gs.stage), 30, chip_y + 16);
    ctx.restore();

    // 우측 칩 — BALLS (Pause 버튼 자리 비켜서 그 왼쪽에)
    var pause_left = (typeof dpad !== 'undefined' && dpad.pause_rect) ? dpad.pause_rect.x : (CW - 30);
    var balls_right = pause_left - 20;
    ctx.save();
    ctx.fillStyle = "rgba(255,80,80,0.6)";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.fillText("BALLS", balls_right, chip_y);
    if (!PERF_MODE) { ctx.shadowColor = "rgba(255,80,80,0.5)"; ctx.shadowBlur = 8; }
    ctx.fillStyle = "#ff5566";
    ctx.font = "bold 38px sans-serif";
    ctx.fillText("🔴 ×" + gs.ball_count, balls_right, chip_y + 16);
    ctx.restore();

    // PF 위 좌측: BRICKS LEFT (작게) — 좌측은 pause 버튼과 안 겹침
    var info_y = PF_Y - 30;
    var remaining = 0;
    var ri;
    for (ri = 0; ri < gs.bricks.length; ri++)
    {
        if (gs.bricks[ri].type !== "steel") { remaining++; }
    }
    ctx.fillStyle = remaining > 0 ? "rgba(170,221,255,0.7)" : "rgba(68,255,136,0.95)";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("BRICKS  " + remaining, PF_X + 8, info_y);

    // PF 위 중앙: TURN (작게) — pause(우측 상단)와 BRICKS(좌측) 사이의 안전 영역
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("TURN " + gs.turn, CW / 2, info_y);

    // 콤보 / 파워업 — PF 내부 상단(row 0 빈 영역)에 중앙 배치 → pause 버튼과 분리
    // 모바일은 row 0가 비어있어 시각적으로 깨끗하게 들어감
    var center_y = PF_Y + 50;     // PF border(140) 아래 50, 첫 브릭(row 1, y=252) 위로 200px 여유
    var right_text = "";
    if (gs.pw_double)  { right_text += "🟠 "; }
    if (gs.pw_bomb)    { right_text += "⭐ "; }
    if (gs.pw_shield)  { right_text += "🛡️ "; }
    if (gs.combo > 0)
    {
        var combo_color = "#00f5d4";
        if (gs.combo >= 30)      { combo_color = "#ff2a85"; }
        else if (gs.combo >= 20) { combo_color = "#ff8800"; }
        else if (gs.combo >= 10) { combo_color = "#ffd166"; }
        ctx.save();
        if (!PERF_MODE) { ctx.shadowColor = combo_color; ctx.shadowBlur = 18; }
        ctx.fillStyle = combo_color;
        ctx.font = "bold 30px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("×" + gs.combo + " COMBO", CW / 2, center_y);
        ctx.restore();
    }
    else if (right_text !== "")
    {
        ctx.save();
        if (!PERF_MODE) { ctx.shadowColor = "rgba(255,255,255,0.4)"; ctx.shadowBlur = 10; }
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 30px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(right_text, CW / 2, center_y);
        ctx.restore();
    }

    // BOSS HP (보스 스테이지) — info row 위쪽
    if (gs.boss)
    {
        var boss_pct = Math.ceil((gs.boss.hp / gs.boss.max_hp) * 100);
        ctx.save();
        if (!PERF_MODE) { ctx.shadowColor = "rgba(255,102,68,0.5)"; ctx.shadowBlur = 10; }
        ctx.fillStyle = "#ff6644";
        ctx.font = "bold 18px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("BOSS  " + boss_pct + "%", CW / 2, info_y - 22);
        ctx.restore();
    }
}

// ============================================================
// DRAWING — COMBO TEXT (center screen, scale-in, fade, glow)
// ============================================================
function draw_combo_text()
{
    if (gs.combo_timer <= 0 || !gs.combo_text) { return; }
    gs.combo_timer--;

    var progress = 1 - (gs.combo_timer / 100);
    var alpha;
    if (progress < 0.15)
    {
        alpha = progress / 0.15;
    }
    else if (progress > 0.6)
    {
        alpha = 1 - (progress - 0.6) / 0.4;
    }
    else
    {
        alpha = 1;
    }

    var scale = 0.3 + progress * 0.7;
    if (progress < 0.15) { scale = 0.5 + (progress / 0.15) * 0.5; }
    var bounce = 1 + Math.sin(progress * Math.PI * 3) * 0.05 * (1 - progress);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(CW / 2, CH / 2 - 30);
    ctx.scale(scale * bounce, scale * bounce);

    // Colored glow matching combo tier
    ctx.shadowColor = gs.combo_glow;
    ctx.shadowBlur = 50;
    ctx.fillStyle = gs.combo_color;
    ctx.font = "bold " + gs.combo_sz + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(gs.combo_text, 0, 0);

    // Subtle outline
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 1.5;
    ctx.strokeText(gs.combo_text, 0, 0);

    ctx.restore();
    ctx.globalAlpha = 1;
}

// ============================================================
// DRAWING — BOSS (red gradient, pulsing glow, label, HP bar)
// ============================================================
function draw_boss()
{
    if (!gs.boss) { return; }
    var boss = gs.boss;
    var x = brick_px(boss.col) + gs.shake_x;
    var y = brick_py(boss.row) + gs.shake_y;
    var w = boss.w * CELL - BRICK_MARGIN;
    var h = boss.h * CELL - BRICK_MARGIN;

    if (boss.flash > 0)
    {
        boss.flash--;
        ctx.fillStyle = "#ffffff";
        round_rect(ctx, x, y, w, h, 16);
        ctx.fill();
        ctx.globalAlpha = 1 - (boss.flash / 10) * 0.5;
    }

    var ratio = boss.hp / boss.max_hp;

    if (PERF_MODE)
    {
        // Solid color body
        ctx.fillStyle = ratio > 0.5 ? "#cc2828" : "#ee3300";
        round_rect(ctx, x, y, w, h, 16);
        ctx.fill();
        ctx.globalAlpha = 1;
        // Simple border
        ctx.strokeStyle = "rgba(255,80,80,0.6)";
        ctx.lineWidth = 2.5;
        round_rect(ctx, x, y, w, h, 16);
        ctx.stroke();
    }
    else
    {
        // Red gradient body
        var grad = ctx.createLinearGradient(x, y, x, y + h);
        grad.addColorStop(0, ratio > 0.5 ? "#cc2828" : "#ee3300");
        grad.addColorStop(1, ratio > 0.5 ? "#771010" : "#992200");
        ctx.fillStyle = grad;
        round_rect(ctx, x, y, w, h, 16);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Pulsing glow border
        var pulse = 0.4 + 0.3 * Math.sin(Date.now() * 0.006);
        ctx.save();
        ctx.shadowColor = "#ff0000";
        ctx.shadowBlur = 18 + pulse * 12;
        ctx.strokeStyle = "rgba(255,80,80," + (0.4 + pulse * 0.3) + ")";
        ctx.lineWidth = 2.5;
        round_rect(ctx, x, y, w, h, 16);
        ctx.stroke();
        ctx.restore();
    }

    // Boss label and HP
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 36px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 5;
    ctx.fillText("\uD83D\uDC7E BOSS", x + w / 2, y + h / 2 - 20);
    ctx.font = "bold 28px sans-serif";
    ctx.fillText(String(boss.hp), x + w / 2, y + h / 2 + 20);
    ctx.restore();

    // Boss HP bar below HUD
    var bar_w = PF_W * 0.6;
    var bar_h = 12;
    var bar_x = PF_X + (PF_W - bar_w) / 2 + gs.shake_x;
    var bar_y = PF_Y - 20 + gs.shake_y;
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    round_rect(ctx, bar_x - 2, bar_y - 2, bar_w + 4, bar_h + 4, 4);
    ctx.fill();
    ctx.fillStyle = "#220808";
    ctx.fillRect(bar_x, bar_y, bar_w, bar_h);
    var fill_w = bar_w * ratio;
    if (PERF_MODE)
    {
        ctx.fillStyle = "#ee2222";
    }
    else
    {
        var bar_grad = ctx.createLinearGradient(bar_x, 0, bar_x + fill_w, 0);
        bar_grad.addColorStop(0, "#ee2222");
        bar_grad.addColorStop(1, "#ff5533");
        ctx.fillStyle = bar_grad;
    }
    ctx.fillRect(bar_x, bar_y, fill_w, bar_h);
    ctx.strokeStyle = "rgba(255,255,255,0.15)";
    ctx.lineWidth = 0.5;
    ctx.strokeRect(bar_x, bar_y, bar_w, bar_h);
}

// ============================================================
// DRAWING — FIELD ITEMS (pulsing emoji with glow circle)
// ============================================================
function draw_items()
{
    var i, item, x, y;
    for (i = 0; i < gs.items.length; i++)
    {
        item = gs.items[i];
        x = brick_px(item.col) + BRICK_SIZE / 2 + gs.shake_x;
        y = brick_py(item.row) + BRICK_SIZE / 2 + gs.shake_y;

        // Subtle glow circle (skip on TV)
        if (!PERF_MODE)
        {
            var pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.005 + i * 2);
            ctx.save();
            ctx.shadowColor = "rgba(0,255,170,0.4)";
            ctx.shadowBlur = 8 + pulse * 5;
            ctx.globalAlpha = 0.5 + 0.4 * pulse;
            ctx.fillStyle = "rgba(0,255,170,0.08)";
            ctx.beginPath();
            ctx.arc(x, y, 24 + pulse * 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Emoji
        ctx.font = "32px serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(ITEM_EMOJI[item.item_type] || "?", x, y);
    }
}

// ============================================================
// SCREEN: TITLE (clean minimal, big title, glow, blink)
// ============================================================
function draw_title_screen()
{
    draw_background();
    gs.blink += 0.04;

    // Title glow
    ctx.save();
    ctx.shadowColor = "rgba(0,200,255,0.5)";
    ctx.shadowBlur = 40;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 92px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("BRICK BREAKER", CW / 2, CH / 2 - 150);
    ctx.restore();

    ctx.save();
    ctx.shadowColor = "rgba(255,0,220,0.4)";
    ctx.shadowBlur = 25;
    ctx.fillStyle = "rgba(255,80,230,0.9)";
    ctx.font = "bold 64px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("BLITZ", CW / 2, CH / 2 - 60);
    ctx.restore();

    ctx.fillStyle = "rgba(120,140,180,0.5)";
    ctx.font = "22px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("100 STAGES", CW / 2, CH / 2 + 5);

    // Blinking start text
    var a = 0.3 + 0.7 * Math.abs(Math.sin(gs.blink));
    ctx.globalAlpha = a;
    ctx.save();
    ctx.shadowColor = "rgba(0,255,136,0.4)";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#00ff88";
    ctx.font = "bold 36px sans-serif";
    ctx.fillText("PRESS OK TO START", CW / 2, CH / 2 + 80);
    ctx.restore();
    ctx.globalAlpha = 1;

    if (gs.hi_score > 0)
    {
        ctx.fillStyle = "rgba(100,120,160,0.5)";
        ctx.font = "22px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("BEST  " + pad(gs.hi_score, 7), CW / 2, CH / 2 + 155);
    }

    ctx.fillStyle = "rgba(60,80,110,0.5)";
    ctx.font = "18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("\u2190 \u2192  AIM     OK / SPACE  SHOOT     ESC  PAUSE", CW / 2, CH - 40);
}

// ============================================================
// SCREEN: STAGE INTRO (scale-in, boss stages in red)
// ============================================================
function draw_stage_intro_screen()
{
    draw_background();
    draw_playfield_card();
    gs.intro_timer--;

    var p = 1 - (gs.intro_timer / 75);
    var alpha = p < 0.3 ? p / 0.3 : (gs.intro_timer < 15 ? gs.intro_timer / 15 : 1);
    var scale = 0.4 + p * 0.6;

    var is_boss = (gs.stage % 10 === 0);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(CW / 2, CH / 2 - 20);
    ctx.scale(scale, scale);

    ctx.shadowColor = is_boss ? "#ff2200" : "rgba(0,220,255,0.5)";
    ctx.shadowBlur = 35;
    ctx.fillStyle = is_boss ? "#ff4422" : "#ffffff";
    ctx.font = "bold 100px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(is_boss ? "\uD83D\uDC7E BOSS" : "STAGE " + gs.stage, 0, 0);

    if (is_boss)
    {
        ctx.fillStyle = "#ffdd00";
        ctx.font = "bold 44px sans-serif";
        ctx.fillText("STAGE " + gs.stage, 0, 70);
    }

    ctx.restore();
    ctx.globalAlpha = 1;

    if (gs.intro_timer <= 0)
    {
        gs.turn = 1;
        gs.phase = "aiming";
    }
}

// ============================================================
// SCREEN: STAGE CLEAR (auto-advance, stars, score)
// ============================================================
function draw_stage_clear_screen()
{
    gs.clear_timer--;

    // Auto advance when timer expires
    if (gs.clear_timer <= 0)
    {
        next_stage();
        return;
    }

    var alpha = Math.min((150 - gs.clear_timer) / 25, 1);

    ctx.fillStyle = "rgba(0,0,10," + (0.5 * alpha) + ")";
    ctx.fillRect(0, 0, CW, CH);

    ctx.save();
    ctx.globalAlpha = alpha;

    ctx.shadowColor = "rgba(0,255,136,0.5)";
    ctx.shadowBlur = 35;
    ctx.fillStyle = "#00ff88";
    ctx.font = "bold 80px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("STAGE CLEAR!", CW / 2, CH / 2 - 80);

    // Stars
    ctx.font = "60px serif";
    var star_str = "";
    var si;
    for (si = 0; si < 3; si++)
    {
        star_str += (si < gs.clear_stars) ? "\u2B50" : "\u2606";
    }
    ctx.fillText(star_str, CW / 2, CH / 2 + 10);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText("SCORE: " + pad(gs.score, 7), CW / 2, CH / 2 + 80);

    ctx.restore();
    ctx.globalAlpha = 1;
}

// ============================================================
// SCREEN: GAME OVER (dark overlay, red title, instant restart)
// ============================================================
function draw_gameover_screen()
{
    gs.go_alpha = Math.min(gs.go_alpha + 0.012, 0.85);

    ctx.fillStyle = "rgba(0,0,0," + gs.go_alpha + ")";
    ctx.fillRect(0, 0, CW, CH);

    ctx.save();
    ctx.shadowColor = "#ff2233";
    ctx.shadowBlur = 45;
    ctx.fillStyle = "#ff2233";
    ctx.font = "bold 92px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("GAME OVER", CW / 2, CH / 2 - 110);
    ctx.restore();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 38px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("STAGE  " + gs.stage, CW / 2, CH / 2 - 10);
    ctx.fillText("SCORE  " + pad(gs.score, 7), CW / 2, CH / 2 + 45);

    if (gs.score >= gs.hi_score && gs.score > 0)
    {
        ctx.save();
        ctx.shadowColor = "rgba(255,200,0,0.5)";
        ctx.shadowBlur = 18;
        ctx.fillStyle = "#ffcc00";
        ctx.font = "bold 34px sans-serif";
        ctx.fillText("\u2605 NEW HIGH SCORE \u2605", CW / 2, CH / 2 + 120);
        ctx.restore();
    }

    gs.blink += 0.04;
    var a = 0.3 + 0.7 * Math.abs(Math.sin(gs.blink));
    ctx.globalAlpha = a;
    ctx.fillStyle = "#999999";
    ctx.font = "bold 28px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PRESS OK TO RETRY", CW / 2, CH / 2 + 200);
    ctx.globalAlpha = 1;
}

// ============================================================
// PAUSE (dark overlay, white text)
// ============================================================
function draw_pause_overlay()
{
    ctx.fillStyle = "rgba(0,0,10,0.7)";
    ctx.fillRect(0, 0, CW, CH);

    ctx.save();
    ctx.shadowColor = "rgba(255,255,255,0.3)";
    ctx.shadowBlur = 15;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 64px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PAUSED", CW / 2, CH / 2);
    ctx.restore();

    ctx.fillStyle = "rgba(150,150,150,0.6)";
    ctx.font = "24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PRESS ESC TO RESUME", CW / 2, CH / 2 + 55);
}

// ============================================================
// INPUT
// ============================================================
function handle_key_down(e)
{
    var k = e.keyCode;

    /* ① Back / ESC 키 */
    if (k === 27 || k === 8)
    {
        e.preventDefault();

        /* pause_menu 열려있으면 ESC 처리 */
        if (typeof pause_menu !== "undefined" && pause_menu.visible)
        {
            pause_menu.confirm();
            pause_menu.selected = 0;
            return;
        }

        /* 게임 중이면 pause */
        if (gs.phase === "aiming" || gs.phase === "shooting")
        {
            if (typeof pause_menu !== "undefined")
            {
                pause_menu.show();
            }
            else
            {
                gs.paused = !gs.paused;
            }
            return;
        }

        /* 메인메뉴(title) — AZE에서는 별도 종료 처리 없음 */
        return;
    }

    /* ② pause_menu가 열려있으면 위임 */
    if (typeof pause_menu !== "undefined" && pause_menu.visible)
    {
        if (pause_menu.on_key(e)) { return; }
    }

    /* ③ gameover_ui가 열려있으면 위임 */
    if (typeof gameover_ui !== "undefined" && gameover_ui.visible)
    {
        if (gameover_ui.on_key(e)) { return; }
    }

    /* ④ 게임 고유 키 처리 */
    if (k === 37)
    {
        e.preventDefault();
        if (gs.phase === "aiming" && !gs.paused)
        {
            gs.aim_angle = Math.min(gs.aim_angle + 1.0, 170);
            if (typeof dpad !== "undefined") { dpad.flash_key("left"); }
            gs.tutorial_seen = true;
        }
        gs.key_left = true;
    }
    if (k === 39)
    {
        e.preventDefault();
        if (gs.phase === "aiming" && !gs.paused)
        {
            gs.aim_angle = Math.max(gs.aim_angle - 1.0, 10);
            if (typeof dpad !== "undefined") { dpad.flash_key("right"); }
            gs.tutorial_seen = true;
        }
        gs.key_right = true;
    }
    if (k === 13 || k === 32)
    {
        e.preventDefault();
        if (gs.phase === "aiming" && !gs.paused)
        {
            if (typeof dpad !== "undefined") { dpad.flash_key("shoot"); }
            start_shooting();
        }
        else if (gs.phase === "title")                { /* handled by mainmenu.js */ }
        else if (gs.phase === "gameover")             { /* handled by gameover_ui.js */ }
    }
}

function handle_key_up(e)
{
    var k = e.keyCode;
    if (k === 37) { gs.key_left = false; }
    if (k === 39) { gs.key_right = false; }
}

document.addEventListener("keydown", handle_key_down);
document.addEventListener("keyup", handle_key_up);

// ============================================================
// MOUSE / TOUCH AIM — 드래그로 조준 각도 조절
// ============================================================
var aim_dragging = false;

function aim_canvas_pos(e)
{
    var rect = canvas.getBoundingClientRect();
    return {
        x: (e.clientX - rect.left) * (CW / rect.width),
        y: (e.clientY - rect.top)  * (CH / rect.height)
    };
}

function aim_angle_from_pos(pos)
{
    var dx = pos.x - gs.launch_x;
    var dy = LAUNCH_Y - pos.y;
    if (dy < 10) { dy = 10; }
    var ang = Math.atan2(dy, dx) * 180 / Math.PI;
    if (ang < 10) { ang = 10; }
    if (ang > 170) { ang = 170; }
    return ang;
}

function aim_on_mousedown(e)
{
    if (gs.phase !== "aiming" || gs.paused) { return; }
    if (typeof GDSDK !== 'undefined' && GDSDK.adPlaying) { return; }
    if (typeof pause_menu !== 'undefined' && pause_menu.visible) { return; }

    var pos = aim_canvas_pos(e);
    // 런처 근처 또는 위쪽 클릭 시 드래그 시작
    if (pos.y < LAUNCH_Y + 30)
    {
        aim_dragging = true;
        gs.tutorial_seen = true;   // 첫 입력 시 튜토리얼 종료
        gs.aim_angle = aim_angle_from_pos(pos);
        e.preventDefault();
    }
}

function aim_on_mousemove(e)
{
    if (!aim_dragging) { return; }
    if (gs.phase !== "aiming" || gs.paused) { aim_dragging = false; return; }

    var pos = aim_canvas_pos(e);
    gs.aim_angle = aim_angle_from_pos(pos);
    e.preventDefault();
}

function aim_on_mouseup(e)
{
    if (!aim_dragging) { return; }
    aim_dragging = false;

    if (gs.phase === "aiming" && !gs.paused)
    {
        start_shooting();
    }
}

canvas.addEventListener("mousedown",  aim_on_mousedown);
document.addEventListener("mousemove", aim_on_mousemove);
document.addEventListener("mouseup",   aim_on_mouseup);

// 터치 지원
function aim_touch_pos(e)
{
    var t = e.touches[0] || e.changedTouches[0];
    var rect = canvas.getBoundingClientRect();
    return {
        x: (t.clientX - rect.left) * (CW / rect.width),
        y: (t.clientY - rect.top)  * (CH / rect.height)
    };
}

function aim_on_touchstart(e)
{
    if (gs.phase !== "aiming" || gs.paused) { return; }
    if (typeof GDSDK !== 'undefined' && GDSDK.adPlaying) { return; }
    if (typeof pause_menu !== 'undefined' && pause_menu.visible) { return; }

    var pos = aim_touch_pos(e);
    if (pos.y < LAUNCH_Y + 30)
    {
        aim_dragging = true;
        gs.tutorial_seen = true;   // 첫 입력 시 튜토리얼 종료
        gs.aim_angle = aim_angle_from_pos(pos);
        e.preventDefault();
    }
}

function aim_on_touchmove(e)
{
    if (!aim_dragging) { return; }
    if (gs.phase !== "aiming" || gs.paused) { aim_dragging = false; return; }

    var pos = aim_touch_pos(e);
    gs.aim_angle = aim_angle_from_pos(pos);
    e.preventDefault();
}

function aim_on_touchend(e)
{
    if (!aim_dragging) { return; }
    aim_dragging = false;

    if (gs.phase === "aiming" && !gs.paused)
    {
        start_shooting();
    }
}

canvas.addEventListener("touchstart", aim_on_touchstart, { passive: false });
canvas.addEventListener("touchmove",  aim_on_touchmove,  { passive: false });
canvas.addEventListener("touchend",   aim_on_touchend);

// Smooth hold
function update_aim_hold()
{
    if (gs.phase !== "aiming" || gs.paused) { return; }
    if (gs.key_left)  { gs.aim_angle = Math.min(gs.aim_angle + 0.8, 170); }
    if (gs.key_right) { gs.aim_angle = Math.max(gs.aim_angle - 0.8, 10); }
}

// ============================================================
// MAIN LOOP
// ============================================================
var last_ts = 0;
var raf_id  = 0;

function game_loop(ts)
{
    raf_id = requestAnimationFrame(game_loop);

    /* 광고 재생 중이면 루프 즉시 중단 — GPU/CPU를 광고 비디오에 양보 */
    if (typeof GDSDK !== 'undefined' && GDSDK.adPlaying)
    {
        cancelAnimationFrame(raf_id);
        raf_id = 0;
        last_ts = 0;
        return;
    }

    if (last_ts === 0) { last_ts = ts; }
    var dt = ts - last_ts;
    last_ts = ts;
    if (dt > 50) { dt = 50; }

    // === TITLE ===
    if (gs.phase === "title")
    {
        draw_title_screen();
        return;
    }

    // === STAGE INTRO ===
    if (gs.phase === "stage_intro")
    {
        draw_stage_intro_screen();
        return;
    }

    // === UPDATE ===
    if (!gs.paused)
    {
        if (gs.phase === "aiming")
        {
            update_aim_hold();
            if (typeof dpad !== "undefined") { dpad.update(); }
        }
        if (gs.phase === "shooting") { update_balls(dt); }
        update_landed_balls();
        update_particles();
        update_popups();
        update_shake();
        if (gs.slowmo > 0) { gs.slowmo--; }
    }

    // === DRAW ===
    draw_background();
    draw_playfield_card();

    // Draw bricks using new modern block renderer
    var bi;
    for (bi = 0; bi < gs.bricks.length; bi++)
    {
        draw_block_modern(gs.bricks[bi]);
    }

    draw_boss();
    draw_items();
    draw_balls();
    draw_particles();
    draw_popups();
    draw_launcher();

    if (gs.phase === "aiming" && !gs.paused)
    {
        draw_aim_guide_modern();
        draw_control_hint();
    }

    // 튜토리얼 (Stage 1 첫 턴, 페이드 인/아웃 자동)
    draw_tutorial_overlay();

    draw_hud_modern();
    draw_combo_text();

    // D-Pad 그리기
    if (typeof dpad !== "undefined") { dpad.draw(); }

    if (gs.phase === "stage_clear")  { draw_stage_clear_screen(); }

    // 게임오버: gameover_ui가 있으면 사용, 없으면 기본
    if (gs.phase === "gameover")
    {
        if (typeof gameover_ui !== "undefined") { gameover_ui.draw(); }
        else { draw_gameover_screen(); }
    }

    // 일시정지: pause_menu가 있으면 사용, 없으면 기본
    if (gs.paused)
    {
        if (typeof pause_menu !== "undefined") { pause_menu.draw(); }
        else { draw_pause_overlay(); }
    }

    // BGM 틱
    bgm_tick();

    // 회전 안내(모바일 portrait) — 가장 위에 그림
    draw_rotate_overlay();
}

// ============================================================
// INIT
// ============================================================
// SOUND ENGINE — Premium Casual (Apple Arcade style)
// Multi-layer oscillators, per-voice lowpass, soft envelopes
// No high frequency, no harshness, clean and minimal
// ============================================================
var audio_ctx = null;
var master_gain = null;

// Initialize audio context + master chain on first interaction
function init_audio()
{
    if (audio_ctx) { return; }
    try
    {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) { return; }
        audio_ctx = new AC();

        // Master gain — global volume control (65%)
        master_gain = audio_ctx.createGain();
        master_gain.gain.value = 0.65;
        master_gain.connect(audio_ctx.destination);
    }
    catch (e)
    {
        audio_ctx = null;
    }
}

// Core engine: single filtered voice with proper envelope
// freq: Hz, type: oscillator type, dur: seconds
// vol: 0-1, attack: seconds, decay: seconds
// cutoff: lowpass Hz, delay: start offset seconds
function play_tone(freq, type, dur, vol, attack, decay, cutoff, delay)
{
    if (!audio_ctx) { return; }
    try
    {
        var t0 = audio_ctx.currentTime + (delay || 0);
        var att = attack || 0.005;
        var dec = decay || dur;

        // Oscillator
        var osc = audio_ctx.createOscillator();
        osc.type = type || "sine";
        osc.frequency.setValueAtTime(freq, t0);

        // Per-voice lowpass filter (kills harshness)
        var flt = audio_ctx.createBiquadFilter();
        flt.type = "lowpass";
        flt.frequency.setValueAtTime(cutoff || 1800, t0);
        flt.Q.value = 0.5;

        // Gain envelope: silence → attack → peak → decay
        var g = audio_ctx.createGain();
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(vol || 0.1, t0 + att);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + att + dec);

        // Chain: osc → filter → gain → master
        osc.connect(flt);
        flt.connect(g);
        g.connect(master_gain);
        osc.start(t0);
        osc.stop(t0 + att + dec + 0.02);
    }
    catch (e) {}
}

// Pitch sweep voice (freq slides from f1 to f2)
function play_sweep(f1, f2, type, dur, vol, attack, decay, cutoff, delay)
{
    if (!audio_ctx) { return; }
    try
    {
        var t0 = audio_ctx.currentTime + (delay || 0);
        var att = attack || 0.003;
        var dec = decay || dur;

        var osc = audio_ctx.createOscillator();
        osc.type = type || "sine";
        osc.frequency.setValueAtTime(f1, t0);
        osc.frequency.exponentialRampToValueAtTime(Math.max(f2, 20), t0 + dur);

        var flt = audio_ctx.createBiquadFilter();
        flt.type = "lowpass";
        flt.frequency.setValueAtTime(cutoff || 1500, t0);
        flt.Q.value = 0.5;

        var g = audio_ctx.createGain();
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(vol || 0.1, t0 + att);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + att + dec);

        osc.connect(flt);
        flt.connect(g);
        g.connect(master_gain);
        osc.start(t0);
        osc.stop(t0 + att + dec + 0.02);
    }
    catch (e) {}
}

// Filtered noise burst (warm, no harsh high end)
function play_noise(dur, vol, cutoff, delay)
{
    if (!audio_ctx) { return; }
    try
    {
        var t0 = audio_ctx.currentTime + (delay || 0);
        var len = Math.floor(audio_ctx.sampleRate * dur);
        var buf = audio_ctx.createBuffer(1, len, audio_ctx.sampleRate);
        var d = buf.getChannelData(0);
        var i;
        // Shaped noise: quick attack, squared decay
        for (i = 0; i < len; i++)
        {
            var env = Math.pow(1.0 - i / len, 2.5);
            d[i] = (Math.random() * 2 - 1) * env;
        }

        var src = audio_ctx.createBufferSource();
        src.buffer = buf;

        var flt = audio_ctx.createBiquadFilter();
        flt.type = "lowpass";
        flt.frequency.value = cutoff || 800;
        flt.Q.value = 0.4;

        var g = audio_ctx.createGain();
        g.gain.setValueAtTime(vol || 0.08, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

        src.connect(flt);
        flt.connect(g);
        g.connect(master_gain);
        src.start(t0);
    }
    catch (e) {}
}

// ============================================================
// SFX — Each uses 2+ layers, distinct frequency bands
// ============================================================

// sfx_shoot — short "whoosh" (0.08s)
// Layer 1: sine sweep 180→400 (body)
// Layer 2: noise burst 600Hz cutoff (air)
function sfx_shoot()
{
    play_sweep(180, 420, "sine", 0.08, 0.12, 0.003, 0.08, 1200);
    play_noise(0.05, 0.06, 600);
}

// sfx_bounce — minimal soft tap (0.03s)
// Layer 1: sine 160Hz (thud)
// Layer 2: triangle 240Hz (click)
function sfx_bounce()
{
    var r = 0.9 + Math.random() * 0.2;
    play_tone(160 * r, "sine", 0.03, 0.05, 0.002, 0.03, 800);
    play_tone(240 * r, "triangle", 0.02, 0.03, 0.001, 0.02, 600);
}

// sfx_hit — "thok" muted impact (0.1s)
// Layer 1: sine 100Hz (bass body)
// Layer 2: triangle 200Hz (mid knock)
// Layer 3: noise 500Hz cutoff (texture)
function sfx_hit()
{
    play_tone(100, "sine", 0.1, 0.1, 0.003, 0.1, 600);
    play_tone(200, "triangle", 0.06, 0.07, 0.002, 0.06, 800);
    play_noise(0.03, 0.04, 500);
}

// sfx_break — crack + bass (0.15s)
// Layer 1: triangle 180Hz (crack body)
// Layer 2: sine sweep 280→100 (bass drop)
// Layer 3: noise 900Hz cutoff (shatter)
// Layer 4: sine 350Hz short ping (sparkle, soft)
function sfx_break()
{
    play_tone(180, "triangle", 0.12, 0.12, 0.002, 0.12, 1200);
    play_sweep(280, 100, "sine", 0.1, 0.1, 0.003, 0.1, 800);
    play_noise(0.07, 0.08, 900);
    play_tone(350, "sine", 0.06, 0.05, 0.005, 0.06, 1000, 0.02);
}

// sfx_bomb — deep thump (0.25s)
// Layer 1: sine 50Hz (sub bass)
// Layer 2: sine sweep 120→30 (dropping bass)
// Layer 3: noise 400Hz cutoff (rumble)
// NO high frequencies at all
function sfx_bomb()
{
    play_tone(50, "sine", 0.25, 0.15, 0.005, 0.25, 300);
    play_sweep(120, 30, "sine", 0.2, 0.12, 0.003, 0.2, 400);
    play_noise(0.15, 0.08, 400, 0.01);
}

// sfx_item — soft chime, 2 ascending notes (0.15s)
// Layer 1: sine 330Hz (note 1)
// Layer 2: sine 500Hz delayed (note 2)
// Layer 3: triangle 330+500 octave harmonics (warmth)
function sfx_item()
{
    play_tone(330, "sine", 0.12, 0.1, 0.005, 0.12, 1400);
    play_tone(500, "sine", 0.14, 0.09, 0.005, 0.14, 1400, 0.05);
    play_tone(660, "triangle", 0.06, 0.03, 0.005, 0.06, 800, 0.05);
}

// sfx_combo — ascending pad, pitch rises with combo value
// 4 layered sine tones, each +musical interval
function sfx_combo()
{
    // Base pitch rises slightly with combo
    var base = 200 + Math.min(gs.combo, 30) * 3;
    play_tone(base,       "sine", 0.18, 0.08, 0.01, 0.18, 1200);
    play_tone(base * 1.25, "sine", 0.18, 0.07, 0.01, 0.18, 1200, 0.04);
    play_tone(base * 1.5,  "sine", 0.2,  0.07, 0.01, 0.2,  1200, 0.08);
    play_tone(base * 2,    "sine", 0.22, 0.06, 0.01, 0.22, 1000, 0.12);
}

// sfx_clear — warm major chord resolve (0.4s total)
// C4-E4-G4-C5 staggered, sine + triangle harmonics
function sfx_clear()
{
    play_tone(262, "sine",     0.25, 0.1,  0.008, 0.25, 1500);
    play_tone(262, "triangle", 0.2,  0.04, 0.008, 0.2,  800);
    play_tone(330, "sine",     0.25, 0.09, 0.008, 0.25, 1500, 0.06);
    play_tone(392, "sine",     0.25, 0.09, 0.008, 0.25, 1500, 0.12);
    play_tone(392, "triangle", 0.15, 0.03, 0.008, 0.15, 800,  0.12);
    play_tone(523, "sine",     0.3,  0.1,  0.008, 0.3,  1500, 0.2);
}

// sfx_gameover — descending minor, somber (0.4s total)
// E4→C4→A3→F3 descending, sine + triangle
function sfx_gameover()
{
    play_tone(330, "sine",     0.2,  0.1,  0.01, 0.2, 1200);
    play_tone(330, "triangle", 0.15, 0.04, 0.01, 0.15, 600);
    play_tone(262, "sine",     0.2,  0.09, 0.01, 0.2, 1200, 0.1);
    play_tone(220, "sine",     0.25, 0.08, 0.01, 0.25, 1000, 0.2);
    play_tone(175, "sine",     0.3,  0.08, 0.01, 0.3, 800, 0.3);
    play_tone(175, "triangle", 0.2,  0.03, 0.01, 0.2, 500, 0.3);
}

// ============================================================
// BGM 제거됨 — 효과음(SFX)만 사용
// 호환성을 위해 호출처(start_game/retry_game/trigger_gameover/exit_to_menu)에서
// 부르더라도 동작하지 않도록 빈 함수만 유지
// ============================================================
function bgm_start() {}
function bgm_stop()  {}
function bgm_tick()  {}

// ============================================================
// iOS AUDIO UNLOCK — 첫 사용자 제스처에서 audio_ctx.resume()
// ============================================================
function unlock_audio()
{
    init_audio();
    if (audio_ctx && audio_ctx.state === "suspended")
    {
        try { audio_ctx.resume(); } catch (e) {}
    }
}

(function()
{
    var fired = false;
    function on_first()
    {
        if (fired) { return; }
        fired = true;
        unlock_audio();
    }
    document.addEventListener("touchstart", on_first, { once: true, passive: true });
    document.addEventListener("touchend",   on_first, { once: true, passive: true });
    document.addEventListener("mousedown",  on_first, { once: true });
    document.addEventListener("keydown",    on_first, { once: true });
})();

// ============================================================
// VISIBILITY / FOCUS — 탭/앱 전환 시 자동 일시정지 (QA #4, #19)
// ============================================================
var _vis_was_paused = false;

function on_visibility_change()
{
    if (document.hidden)
    {
        // 게임 중일 때만 자동 일시정지 + 진행 저장
        if (gs.phase !== "title" && gs.phase !== "gameover")
        {
            _vis_was_paused = gs.paused;
            gs.paused = true;
            save_progress();
        }
        if (master_gain) { master_gain.gain.value = 0; }
    }
    else
    {
        if (gs.phase !== "title" && gs.phase !== "gameover")
        {
            if (!_vis_was_paused) { gs.paused = false; }
        }
        if (master_gain && typeof pause_menu !== "undefined" && pause_menu.sound_on)
        {
            master_gain.gain.value = 0.65;
        }
    }
}
document.addEventListener("visibilitychange", on_visibility_change);
window.addEventListener("blur",  function() { if (master_gain) { master_gain.gain.value = 0; } });
window.addEventListener("focus", function()
{
    if (master_gain && typeof pause_menu !== "undefined" && pause_menu.sound_on)
    {
        master_gain.gain.value = 0.65;
    }
});

// 페이지 unload 직전 진행 저장
window.addEventListener("pagehide", function() { if (gs.phase !== "title" && gs.phase !== "gameover") { save_progress(); } });
window.addEventListener("beforeunload", function() { if (gs.phase !== "title" && gs.phase !== "gameover") { save_progress(); } });

// ============================================================
// ORIENTATION OVERLAY — QA #17 (모바일 portrait에서 회전 안내)
// ============================================================
var _portrait_now = false;

window.on_viewport_change = function()
{
    // 모바일은 세로 전용이므로 가로(landscape)일 때 안내
    _portrait_now = (window.innerWidth > window.innerHeight);  // 변수명은 유지하지만 의미는 "회전 안내 필요"
};
window.on_viewport_change();

function draw_rotate_overlay()
{
    if (!APP || !APP.is_touch) { return; }
    if (!_portrait_now)         { return; }

    ctx.save();
    ctx.fillStyle = "rgba(2,0,16,0.96)";
    ctx.fillRect(0, 0, CW, CH);

    // 회전 아이콘 (가로 폰 → 세로 폰으로 회전 안내)
    var cx = CW / 2;
    var cy = CH / 2 - 60;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(0.35);
    ctx.strokeStyle = "#00ddff";
    ctx.lineWidth = 8;
    round_rect(ctx, -150, -90, 300, 180, 24);
    ctx.stroke();
    ctx.fillStyle = "rgba(0,221,255,0.15)";
    round_rect(ctx, -150, -90, 300, 180, 24);
    ctx.fill();
    ctx.restore();

    // 회전 화살표
    ctx.fillStyle = "#00ff88";
    ctx.font = "bold 100px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("↻", cx + 130, cy + 10);

    // 텍스트
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 56px sans-serif";
    ctx.fillText("Please Rotate", cx, CH / 2 + 180);
    ctx.fillStyle = "#aabbcc";
    ctx.font = "bold 36px sans-serif";
    ctx.fillText("Portrait mode required", cx, CH / 2 + 240);
    ctx.restore();
}

// ============================================================
// INIT
// ============================================================
function init_game()
{
    load_hi();
    gs.phase = "title";
    gs.blink = 0;
    requestAnimationFrame(game_loop);
}

init_game();
