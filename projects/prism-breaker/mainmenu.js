// ============================================================
// Main Menu — Brick Breaker Blitz
// 실제 게임 프리뷰 + Start 버튼
// ES5 only | snake_case | Allman braces | No external deps
// ============================================================

// === MAIN MENU STATE ===
var menu = {
    // 키보드 포커스: 0=Continue(있으면)/Start, 1=Start(있을때)
    focus_idx:      0,
    FOCUS_COUNT:    1,

    blink:          0,
    hover_start:    false,
    hover_continue: false,

    // 프리뷰 (실제 게임 엔진 사용)
    demo_stage:     1,
    demo_aim:       90,
    demo_aim_dir:   -1,         // aim sweep direction
    demo_phase:     "aiming",   // aiming | shooting | collecting | resetting
    demo_timer:     0,
    demo_shoot_timer: 0,
    demo_aim_hold:  0,
    demo_reset_timer: 0,

    // 프리뷰 전용 게임 상태 백업/복원
    demo_inited:    false,

};

// === PREVIEW AREA GEOMETRY ===
// 모바일 세로: 큰 카드 (1080×1920) / PC: 가로 카드 (1920×1080)
var MENU_CARD_W, MENU_CARD_H, MENU_CARD_X, MENU_CARD_Y;
var DEMO_SCALE, DEMO_OX, DEMO_OY;

// === START / CONTINUE BUTTON GEOMETRY ===
var START_BTN_W, START_BTN_H, START_BTN_X, START_BTN_Y;
var CONT_BTN_W, CONT_BTN_H, CONT_BTN_X, CONT_BTN_Y;
var START_BTN_Y_WITH_CONT;

// 모바일 메뉴 타이틀 위치
var MENU_TITLE_Y, MENU_TITLE2_Y;

if (typeof IS_MOBILE !== 'undefined' && IS_MOBILE)
{
    // 모바일 세로 (1080×1920) — 큰 카드 + 큰 버튼 세로 적층
    MENU_TITLE_Y  = 200;
    MENU_TITLE2_Y = 290;

    MENU_CARD_W = 980;
    MENU_CARD_H = 980;
    MENU_CARD_X = Math.floor((CW - MENU_CARD_W) / 2);     // = 50
    MENU_CARD_Y = 360;

    DEMO_SCALE = Math.min(MENU_CARD_W / PF_W, MENU_CARD_H / PF_H) * 0.88;
    DEMO_OX    = MENU_CARD_X + (MENU_CARD_W - PF_W * DEMO_SCALE) / 2 - PF_X * DEMO_SCALE;
    DEMO_OY    = MENU_CARD_Y + (MENU_CARD_H - PF_H * DEMO_SCALE) / 2 - PF_Y * DEMO_SCALE + 10;

    // 모바일 버튼 — 'Continue • Stage NN' 텍스트가 여유 있게 들어가도록 폭 확대
    // New Game 버튼도 같은 폭으로 통일. 폰트 글로우/아웃라인 고려해 캔버스 거의 풀폭 사용.
    START_BTN_W = 980;
    START_BTN_H = 110;
    START_BTN_X = Math.floor((CW - START_BTN_W) / 2);   // = 50
    START_BTN_Y = MENU_CARD_Y + MENU_CARD_H + 60;

    CONT_BTN_W  = 980;
    CONT_BTN_H  = 110;
    CONT_BTN_X  = Math.floor((CW - CONT_BTN_W) / 2);    // = 50
    CONT_BTN_Y  = MENU_CARD_Y + MENU_CARD_H + 50;
    START_BTN_Y_WITH_CONT = CONT_BTN_Y + CONT_BTN_H + 24;
}
else
{
    // PC 가로 (1920×1080) — 기존 레이아웃
    MENU_TITLE_Y  = 100;
    MENU_TITLE2_Y = 165;

    MENU_CARD_W = 700;
    MENU_CARD_H = 500;
    MENU_CARD_X = Math.floor((CW - MENU_CARD_W) / 2);
    MENU_CARD_Y = 200;

    DEMO_SCALE = Math.min(MENU_CARD_W / PF_W, MENU_CARD_H / PF_H) * 0.88;
    DEMO_OX    = MENU_CARD_X + (MENU_CARD_W - PF_W * DEMO_SCALE) / 2 - PF_X * DEMO_SCALE;
    DEMO_OY    = MENU_CARD_Y + (MENU_CARD_H - PF_H * DEMO_SCALE) / 2 - PF_Y * DEMO_SCALE + 10;

    START_BTN_W = 320;
    START_BTN_H = 70;
    START_BTN_X = Math.floor((CW - START_BTN_W) / 2);
    START_BTN_Y = MENU_CARD_Y + MENU_CARD_H + 40;

    CONT_BTN_W  = 320;
    CONT_BTN_H  = 70;
    CONT_BTN_X  = Math.floor((CW - CONT_BTN_W) / 2);
    CONT_BTN_Y  = MENU_CARD_Y + MENU_CARD_H + 30;
    START_BTN_Y_WITH_CONT = CONT_BTN_Y + CONT_BTN_H + 16;
}

function menu_has_continue()
{
    return (typeof has_saved_progress === "function") && has_saved_progress();
}

function menu_get_start_y()
{
    return menu_has_continue() ? START_BTN_Y_WITH_CONT : START_BTN_Y;
}

// ============================================================
// DEMO: 실제 게임 엔진으로 자동 플레이 프리뷰
// ============================================================

// 데모 초기화 — 실제 generate_stage로 브릭 생성
function demo_init_stage()
{
    // 랜덤 스테이지 선택 (1~20)
    menu.demo_stage = 1 + Math.floor(Math.random() * 20);

    var layout = generate_stage(menu.demo_stage);
    gs.bricks = layout.bricks;
    gs.items  = layout.items;
    gs.boss   = null;
    gs.balls  = [];
    gs.particles = [];
    gs.popups = [];
    gs.combo  = 0;
    gs.combo_timer = 0;
    gs.slowmo = 0;
    gs.ball_count = 3 + Math.floor(Math.random() * 5);
    gs.aim_angle = 60 + Math.floor(Math.random() * 60);
    gs.launch_x = LAUNCH_X;
    gs.shake_x = 0;
    gs.shake_y = 0;
    gs.shake_timer = 0;
    gs.pw_double = false;
    gs.pw_bomb = false;
    gs.pw_shield = false;
    gs.first_landed = false;
    gs.landed_balls = [];
    gs.display_score = gs.score;

    menu.demo_phase = "aiming";
    menu.demo_aim = gs.aim_angle;
    menu.demo_aim_dir = (Math.random() < 0.5) ? -1 : 1;
    menu.demo_aim_hold = 40 + Math.floor(Math.random() * 60);
    menu.demo_shoot_timer = 0;
    menu.demo_reset_timer = 0;
    menu.demo_inited = true;
}

// 데모 AI: 자동 조준 + 발사
function demo_update_ai()
{
    if (menu.demo_phase === "aiming")
    {
        // 에이밍 애니메이션 — 좌우로 스윕 후 발사
        menu.demo_aim_hold--;
        menu.demo_aim += menu.demo_aim_dir * 0.4;

        if (menu.demo_aim <= 20) { menu.demo_aim_dir = 1; }
        if (menu.demo_aim >= 160) { menu.demo_aim_dir = -1; }

        gs.aim_angle = menu.demo_aim;

        if (menu.demo_aim_hold <= 0)
        {
            // 발사!
            menu.demo_phase = "shooting";
            gs.phase = "shooting";
            gs.balls_returned = 0;
            gs.first_landed = false;
            gs.landed_balls = [];
            gs.combo = 0;
            gs.balls = [];

            var total = gs.ball_count;
            gs.launch_total = total;
            gs.launch_idx = 0;
            gs.launch_timer = 0;
        }
    }
    else if (menu.demo_phase === "shooting")
    {
        // 실제 볼 업데이트 사용 (사운드 없이)
        update_balls(16);
        update_particles();
        update_popups();
        update_shake();

        // 모든 볼 복귀 확인
        if (gs.launch_idx >= gs.launch_total && gs.balls_returned >= gs.launch_total)
        {
            menu.demo_phase = "collecting";
            gs.phase = "collecting";
        }

        // 타임아웃 — 너무 오래 걸리면 리셋
        menu.demo_shoot_timer++;
        if (menu.demo_shoot_timer > 600)
        {
            menu.demo_phase = "resetting";
            menu.demo_reset_timer = 60;
        }
    }
    else if (menu.demo_phase === "collecting")
    {
        update_landed_balls();
        update_particles();
        update_popups();

        // 수집 완료 체크
        var all_arrived = true;
        var ci;
        for (ci = 0; ci < gs.landed_balls.length; ci++)
        {
            if (!gs.landed_balls[ci].arrived) { all_arrived = false; break; }
        }

        if (all_arrived)
        {
            // 브릭 내리기
            var i;
            for (i = 0; i < gs.bricks.length; i++) { gs.bricks[i].row++; }
            for (i = 0; i < gs.items.length; i++)  { gs.items[i].row++; }

            // 프리뷰에서는 브릭이 row 6 이상이면 일찍 리셋 (보기 좋게)
            var has_bricks = false;
            var game_over = false;
            for (i = 0; i < gs.bricks.length; i++)
            {
                if (gs.bricks[i].type !== "steel") { has_bricks = true; }
                if (gs.bricks[i].row >= 6) { game_over = true; }
            }

            if (!has_bricks || game_over)
            {
                menu.demo_phase = "resetting";
                menu.demo_reset_timer = 90;
            }
            else
            {
                // 다음 턴 — 다시 에이밍
                gs.balls = [];
                gs.landed_balls = [];
                menu.demo_phase = "aiming";
                menu.demo_aim = gs.aim_angle;
                menu.demo_aim_dir = (Math.random() < 0.5) ? -1 : 1;
                menu.demo_aim_hold = 30 + Math.floor(Math.random() * 50);
                menu.demo_shoot_timer = 0;
            }
        }
    }
    else if (menu.demo_phase === "resetting")
    {
        update_particles();
        update_popups();
        menu.demo_reset_timer--;
        if (menu.demo_reset_timer <= 0)
        {
            demo_init_stage();
        }
    }
}

// ============================================================
// DRAW: Main Menu
// ============================================================
function draw_main_menu()
{
    draw_background();

    if (!menu.demo_inited) { demo_init_stage(); }
    menu.blink += 0.04;

    // --- 데모 AI 업데이트 ---
    // game phase를 임시로 바꿔서 데모 처리
    var saved_phase = gs.phase;
    demo_update_ai();

    // --- TITLE ---
    var title_size  = (typeof IS_MOBILE !== 'undefined' && IS_MOBILE) ? 96  : 82;
    var title2_size = (typeof IS_MOBILE !== 'undefined' && IS_MOBILE) ? 70  : 54;

    ctx.save();
    ctx.shadowColor = "rgba(0,200,255,0.5)";
    ctx.shadowBlur = 40;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold " + title_size + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PRISM BREAKER", CW / 2, MENU_TITLE_Y);
    ctx.restore();

    ctx.save();
    ctx.shadowColor = "rgba(255,0,220,0.4)";
    ctx.shadowBlur = 25;
    ctx.fillStyle = "rgba(0,245,212,0.95)";
    ctx.font = "bold " + title2_size + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CRYSTAL DX", CW / 2, MENU_TITLE2_Y);
    ctx.restore();

    // --- GAME PREVIEW CARD ---
    draw_preview_card();

    // --- CONTINUE BUTTON (저장된 진행이 있을 때만) ---
    var has_cont = menu_has_continue();
    if (has_cont) { draw_continue_button(); }

    // --- START BUTTON ---
    draw_start_button();

    // --- HI-SCORE ---
    if (gs.hi_score > 0)
    {
        var hi_fs = (typeof IS_MOBILE !== 'undefined' && IS_MOBILE) ? 32 : 22;
        var sy = menu_get_start_y() + START_BTN_H + (hi_fs + 13);
        ctx.fillStyle = "rgba(100,120,160,0.5)";
        ctx.font = hi_fs + "px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("BEST  " + pad(gs.hi_score, 7) + "    STAGE  " + gs.hi_stage, CW / 2, sy);
    }

    // --- CONTROLS HINT --- (PC: \ud0a4\ubcf4\ub4dc \uc548\ub0b4 / \ubaa8\ubc14\uc77c: \ud0ed \uc548\ub0b4)
    var hint_fs = (typeof IS_MOBILE !== 'undefined' && IS_MOBILE) ? 26 : 18;
    ctx.fillStyle = "rgba(60,80,110,0.5)";
    ctx.font = hint_fs + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var hint = (typeof IS_MOBILE !== 'undefined' && IS_MOBILE)
        ? "TAP to play"
        : "\u2190 \u2192  AIM     OK / SPACE  SHOOT     ESC  PAUSE";
    ctx.fillText(hint, CW / 2, CH - 50);

    // phase 복원 — 메인메뉴 상태 유지
    gs.phase = "title";
}

// ============================================================
// DRAW: Preview Card — 실제 게임 엔진 렌더링을 축소하여 표시
// ============================================================
function draw_preview_card()
{
    var x = MENU_CARD_X;
    var y = MENU_CARD_Y;
    var w = MENU_CARD_W;
    var h = MENU_CARD_H;
    var rad = 20;

    // Card shadow
    ctx.save();
    ctx.shadowColor = "rgba(60,120,255,0.1)";
    ctx.shadowBlur = 50;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = "rgba(6,8,24,0.95)";
    round_rect(ctx, x, y, w, h, rad);
    ctx.fill();
    ctx.restore();

    // Card inner
    var inner_grad = ctx.createLinearGradient(x, y, x, y + h);
    inner_grad.addColorStop(0, "rgba(10,14,36,0.92)");
    inner_grad.addColorStop(0.5, "rgba(8,11,28,0.95)");
    inner_grad.addColorStop(1, "rgba(6,8,22,0.97)");
    ctx.fillStyle = inner_grad;
    round_rect(ctx, x, y, w, h, rad);
    ctx.fill();

    // Border glow
    ctx.save();
    ctx.shadowColor = "rgba(80,140,255,0.15)";
    ctx.shadowBlur = 20;
    ctx.strokeStyle = "rgba(80,140,255,0.25)";
    ctx.lineWidth = 1.5;
    round_rect(ctx, x, y, w, h, rad);
    ctx.stroke();
    ctx.restore();

    // 클리핑 + 스케일 변환으로 실제 게임 렌더링
    ctx.save();
    round_rect(ctx, x + 1, y + 1, w - 2, h - 2, rad);
    ctx.clip();

    ctx.translate(DEMO_OX, DEMO_OY);
    ctx.scale(DEMO_SCALE, DEMO_SCALE);

    // 실제 플레이필드 카드 (쉐이크 없이)
    var saved_sx = gs.shake_x;
    var saved_sy = gs.shake_y;
    gs.shake_x = 0;
    gs.shake_y = 0;

    draw_playfield_card();

    // 실제 브릭 렌더링
    var bi;
    for (bi = 0; bi < gs.bricks.length; bi++)
    {
        draw_block_modern(gs.bricks[bi]);
    }

    // 아이템
    draw_items();

    // 볼
    draw_balls();

    // 파티클
    draw_particles();

    // 팝업
    draw_popups();

    // 런처 (에이밍 중일 때)
    if (menu.demo_phase === "aiming")
    {
        // 런처 볼
        var lx = gs.launch_x;
        var ly = LAUNCH_Y;

        ctx.save();
        ctx.shadowColor = "rgba(0,200,255,0.5)";
        ctx.shadowBlur = 10;
        ctx.fillStyle = "#eef2ff";
        ctx.beginPath();
        ctx.arc(lx, ly, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 볼 수 표시
        if (gs.ball_count > 1)
        {
            ctx.fillStyle = "rgba(255,255,255,0.6)";
            ctx.font = "bold 16px sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "bottom";
            ctx.fillText("\u00D7" + gs.ball_count, lx, ly - 14);
        }

        // 에임 가이드 (간단한 점선)
        draw_demo_aim_guide();
    }

    gs.shake_x = saved_sx;
    gs.shake_y = saved_sy;

    ctx.restore(); // 스케일 + 클리핑 복원

    // 스테이지 라벨 (카드 상단)
    ctx.fillStyle = "rgba(255,80,220,0.6)";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("STAGE " + menu.demo_stage + "  \u2022  DEMO", CW / 2, MENU_CARD_Y + 16);
}

// 데모용 간단 에임 가이드
function draw_demo_aim_guide()
{
    var ang = gs.aim_angle * Math.PI / 180;
    var sx = gs.launch_x;
    var sy = LAUNCH_Y;
    var step = 18;
    var dots = 20;
    var dx = Math.cos(ang);
    var dy = -Math.sin(ang);
    var i;

    ctx.fillStyle = "rgba(0,220,255,0.4)";
    for (i = 1; i <= dots; i++)
    {
        var px = sx + dx * step * i;
        var py = sy + dy * step * i;

        // 벽 반사
        if (px <= PF_X + BALL_R) { px = PF_X + BALL_R; dx = -dx; }
        if (px >= PF_X + PF_W - BALL_R) { px = PF_X + PF_W - BALL_R; dx = -dx; }
        if (py <= PF_Y + BALL_R) { break; }

        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
    }
}

// ============================================================
// DRAW: Start Button
// ============================================================
function draw_start_button()
{
    var has_cont = menu_has_continue();
    var x = START_BTN_X;
    var y = menu_get_start_y();
    var w = START_BTN_W;
    var h = START_BTN_H;
    var rad = 16;
    // Continue 버튼이 있으면 focus_idx=1이 Start
    var start_focus = has_cont ? 1 : 0;
    var hovered = menu.hover_start || menu.focus_idx === start_focus;

    // Button glow when selected/hovered
    if (hovered)
    {
        ctx.save();
        ctx.shadowColor = "rgba(0,255,136,0.4)";
        ctx.shadowBlur = 25;
        ctx.fillStyle = "rgba(0,255,136,0.12)";
        round_rect(ctx, x - 4, y - 4, w + 8, h + 8, rad + 2);
        ctx.fill();
        ctx.restore();
    }

    // Button background
    ctx.save();
    var btn_grad = ctx.createLinearGradient(x, y, x, y + h);
    if (hovered)
    {
        btn_grad.addColorStop(0, "rgba(0,255,136,0.25)");
        btn_grad.addColorStop(1, "rgba(0,200,100,0.15)");
    }
    else
    {
        btn_grad.addColorStop(0, "rgba(40,50,80,0.5)");
        btn_grad.addColorStop(1, "rgba(30,40,60,0.4)");
    }
    ctx.fillStyle = btn_grad;
    round_rect(ctx, x, y, w, h, rad);
    ctx.fill();

    // Border
    ctx.strokeStyle = hovered ? "rgba(0,255,136,0.5)" : "rgba(80,100,140,0.3)";
    ctx.lineWidth = 2;
    round_rect(ctx, x, y, w, h, rad);
    ctx.stroke();
    ctx.restore();

    // Text — 블링크
    var blink_a = hovered ? (0.7 + 0.3 * Math.abs(Math.sin(menu.blink * 2))) : 0.7;
    ctx.globalAlpha = blink_a;
    ctx.save();
    ctx.shadowColor = hovered ? "rgba(0,255,136,0.5)" : "rgba(255,255,255,0.1)";
    ctx.shadowBlur = hovered ? 15 : 0;
    ctx.fillStyle = hovered ? "#ffd166" : "#aabbcc";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    var label2 = menu_has_continue() ? "New Game" : "Start";
    // 자동 폰트 축소 (버튼 80% 이내)
    var max_w2 = w * 0.80;
    var fs2 = (typeof IS_MOBILE !== 'undefined' && IS_MOBILE) ? 56 : 36;
    ctx.font = "bold " + fs2 + "px sans-serif";
    while (fs2 > 18 && ctx.measureText(label2).width > max_w2)
    {
        fs2 -= 2;
        ctx.font = "bold " + fs2 + "px sans-serif";
    }
    ctx.fillText(label2, x + w / 2, y + h / 2);
    ctx.restore();
    ctx.globalAlpha = 1;
}

// ============================================================
// DRAW: Continue Button (저장된 진행이 있을 때)
// ============================================================
function draw_continue_button()
{
    var x = CONT_BTN_X;
    var y = CONT_BTN_Y;
    var w = CONT_BTN_W;
    var h = CONT_BTN_H;
    var rad = 16;
    var hovered = menu.hover_continue || menu.focus_idx === 0;

    if (hovered)
    {
        ctx.save();
        ctx.shadowColor = "rgba(0,200,255,0.5)";
        ctx.shadowBlur = 25;
        ctx.fillStyle = "rgba(0,200,255,0.14)";
        round_rect(ctx, x - 4, y - 4, w + 8, h + 8, rad + 2);
        ctx.fill();
        ctx.restore();
    }

    ctx.save();
    var grad = ctx.createLinearGradient(x, y, x, y + h);
    if (hovered)
    {
        grad.addColorStop(0, "rgba(0,200,255,0.30)");
        grad.addColorStop(1, "rgba(0,140,220,0.18)");
    }
    else
    {
        grad.addColorStop(0, "rgba(40,55,90,0.55)");
        grad.addColorStop(1, "rgba(30,40,70,0.45)");
    }
    ctx.fillStyle = grad;
    round_rect(ctx, x, y, w, h, rad);
    ctx.fill();

    ctx.strokeStyle = hovered ? "rgba(0,220,255,0.6)" : "rgba(80,120,180,0.35)";
    ctx.lineWidth = 2;
    round_rect(ctx, x, y, w, h, rad);
    ctx.stroke();
    ctx.restore();

    var blink_a = hovered ? (0.75 + 0.25 * Math.abs(Math.sin(menu.blink * 2))) : 0.75;
    ctx.globalAlpha = blink_a;
    ctx.save();
    ctx.shadowColor = hovered ? "rgba(0,220,255,0.55)" : "rgba(255,255,255,0.1)";
    ctx.shadowBlur = hovered ? 15 : 0;
    ctx.fillStyle = hovered ? "#00f5d4" : "#aaccdd";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    var p = (typeof load_progress === "function") ? load_progress() : null;
    var label = "Continue";
    if (p && p.stage) { label = "Continue • Stage " + p.stage; }   // 단일 공백, U+2022 bullet

    // 실제 글자 폭이 버튼 80% 이내가 되도록 폰트 크기 자동 축소
    var max_text_w = w * 0.80;
    var fs = (typeof IS_MOBILE !== 'undefined' && IS_MOBILE) ? 44 : 32;
    ctx.font = "bold " + fs + "px sans-serif";
    while (fs > 18 && ctx.measureText(label).width > max_text_w)
    {
        fs -= 2;
        ctx.font = "bold " + fs + "px sans-serif";
    }
    ctx.fillText(label, x + w / 2, y + h / 2);
    ctx.restore();
    ctx.globalAlpha = 1;
}

// ============================================================
// INPUT: Mouse for Main Menu
// ============================================================
function menu_get_canvas_pos(e)
{
    var rect = canvas.getBoundingClientRect();
    var sx = CW / rect.width;
    var sy = CH / rect.height;
    return {
        x: (e.clientX - rect.left) * sx,
        y: (e.clientY - rect.top) * sy
    };
}

function menu_hit_test(pos, bx, by, bw, bh)
{
    return pos.x >= bx && pos.x <= bx + bw &&
           pos.y >= by && pos.y <= by + bh;
}

function menu_on_mousemove(e)
{
    if (gs.phase !== "title") { return; }
    var pos = menu_get_canvas_pos(e);
    var has_cont = menu_has_continue();

    menu.hover_continue = has_cont && menu_hit_test(pos, CONT_BTN_X, CONT_BTN_Y, CONT_BTN_W, CONT_BTN_H);
    menu.hover_start    = menu_hit_test(pos, START_BTN_X, menu_get_start_y(), START_BTN_W, START_BTN_H);

    canvas.style.cursor = (menu.hover_start || menu.hover_continue) ? "pointer" : "default";
}

function menu_on_click(e)
{
    if (gs.phase !== "title") { return; }
    var pos = menu_get_canvas_pos(e);
    var has_cont = menu_has_continue();

    if (has_cont && menu_hit_test(pos, CONT_BTN_X, CONT_BTN_Y, CONT_BTN_W, CONT_BTN_H))
    {
        menu.focus_idx = 0;
        menu_continue_game();
        return;
    }

    if (menu_hit_test(pos, START_BTN_X, menu_get_start_y(), START_BTN_W, START_BTN_H))
    {
        menu.focus_idx = has_cont ? 1 : 0;
        menu_start_game();
    }
}

canvas.addEventListener("mousemove", menu_on_mousemove);
canvas.addEventListener("click", menu_on_click);

// ============================================================
// INPUT: Keyboard for Main Menu
// ============================================================
// 메뉴 전환 직후 키 입력 무시용 타임스탬프
var menu_transition_ts = 0;

function menu_handle_key(e)
{
    if (gs.phase !== "title") { return; }

    if (Date.now() - menu_transition_ts < 100) { return; }

    var k = e.keyCode;
    var has_cont = menu_has_continue();
    var max_idx  = has_cont ? 1 : 0;

    // 위/아래로 포커스 이동 (Continue ↔ New Game)
    if (has_cont && (k === 38 || k === 40 || k === 87 || k === 83))
    {
        e.preventDefault();
        menu.focus_idx = (menu.focus_idx + 1) % (max_idx + 1);
        return;
    }

    // Enter / Space / TV OK
    if (k === 13 || k === 32)
    {
        e.preventDefault();
        if (has_cont && menu.focus_idx === 0) { menu_continue_game(); }
        else { menu_start_game(); }
    }
}

document.addEventListener("keydown", menu_handle_key);

// ============================================================
// ACTIONS
// ============================================================
function menu_start_game()
{
    canvas.style.cursor = "default";
    menu.demo_inited = false;

    /* Preroll 광고 후 게임 시작.
     * 광고 실패/취소(reject)에도 무조건 게임은 시작되어야 함 → resolve/reject 모두 start_game */
    if (typeof gdsdk_show_preroll === 'function')
    {
        gdsdk_show_preroll().then(start_game, start_game);
    }
    else
    {
        start_game();
    }
}

function menu_continue_game()
{
    canvas.style.cursor = "default";
    menu.demo_inited = false;

    /* Preroll 광고 후 진행 이어하기 — 광고 실패에도 동일하게 진행 */
    if (typeof gdsdk_show_preroll === 'function')
    {
        gdsdk_show_preroll().then(continue_game, continue_game);
    }
    else
    {
        continue_game();
    }
}

// ============================================================
// INTEGRATION: Override title phase in main loop
// ============================================================
var _original_draw_title_screen = draw_title_screen;

draw_title_screen = function()
{
    draw_main_menu();
};

