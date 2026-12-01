// 게임 상태 상수
var STATE_TITLE    = "title";
var STATE_SELECT   = "select";
var STATE_PLAYING  = "playing";
var STATE_PAUSED   = "paused";
var STATE_GAMEOVER = "gameover";
var STATE_CLEAR    = "clear";
var STATE_WIN      = "win";

// 일시정지 직전 게임 상태 보관 (재개 시 복귀)
var pre_pause_state = STATE_PLAYING;
// 일시정지 메뉴 키보드 포커스 인덱스
var pause_focus     = 0;
var PAUSE_ITEMS     = ["resume", "sfx", "bgm", "home"];

// Game Over 메뉴 — Retry / Continue(보상형 광고) / Stage Select
var gameover_focus  = 0;
var GAMEOVER_ITEMS  = ["retry", "continue", "select"];

// AZE 광고 — requestAnimationFrame 핸들 (광고 중 cancelAnimationFrame 으로 루프 중단)
var raf_id = 0;

// 첫 인터스티셜 1회만 노출 플래그
var first_ad_shown = false;

// 최대 스테이지 수
var MAX_STAGES = 100;

// 게임 전역 변수
var game_state = STATE_TITLE;
var game_score = 0;
var game_lives = 3;
var game_stage = 1;

// 캔버스 컨텍스트
var canvas;
var ctx;

// 메인 메뉴 배경 이미지 (타이틀이 박혀 있는 일러스트)
var title_bg_img = null;

// (추가) 논리 해상도 — 모든 게임 로직(좌표/충돌/HUD)은 이 값을 기준으로 동작.
// 캔버스는 1920x1080 픽셀 버퍼로 렌더링하지만, 내부 로직은 960x760 좌표계를 유지.
var LOGICAL_W = 960;
var LOGICAL_H = 760;

// 현재 게임월드 변환 정보 (좌측 레터박스 등)
var world_scale = 1;
var world_off_x = 0;
var world_off_y = 0;

// 캔버스 픽셀 좌표 → 논리 좌표 변환 (입력 처리에 사용)
function canvas_to_logical(cx, cy)
{
    return {
        x: (cx - world_off_x) / world_scale,
        y: (cy - world_off_y) / world_scale
    };
}

// 타이틀 배경 이미지 로드
function init_title_bg_image()
{
    title_bg_img     = new Image();
    title_bg_img.src = "assets/image/bg1.png";
}

// (추가) 게임 화면 배경 이미지 (bg2.png) — 블러 처리해 게임월드 뒤에 깔림
var game_bg_img     = null;
var game_bg_blurred = null;   // 사전 블러된 오프스크린 캔버스 (1회 생성, 캐시)

// 게임 배경 이미지 로드 — 스테이지선택/게임화면 공통으로 bg1.png 블러 사용
function init_game_bg_image()
{
    game_bg_img     = new Image();
    game_bg_img.src = "assets/image/bg1.png";
}

// 사전 블러 처리된 게임 배경 캔버스 반환 (없으면 처음 한 번 생성해 캐시)
// 매 프레임 블러를 다시 계산하지 않고 한 번만 생성된 결과를 그대로 그림 → 성능 안전
function ensure_game_bg_blurred()
{
    if (game_bg_blurred) return game_bg_blurred;
    if (!game_bg_img || !game_bg_img.complete || !game_bg_img.naturalWidth) return null;
    if (!canvas) return null;

    var off    = document.createElement("canvas");
    off.width  = canvas.width;
    off.height = canvas.height;
    var bctx   = off.getContext("2d");

    // 비율 유지하며 캔버스 가득 채우기 (cover)
    var iw    = game_bg_img.naturalWidth;
    var ih    = game_bg_img.naturalHeight;
    var ri    = iw / ih;
    var rc    = canvas.width / canvas.height;
    var dw, dh, dx, dy;
    if (ri > rc)
    {
        dh = canvas.height; dw = dh * ri;
        dx = (canvas.width - dw) / 2; dy = 0;
    }
    else
    {
        dw = canvas.width; dh = dw / ri;
        dx = 0; dy = (canvas.height - dh) / 2;
    }

    // (조정) 살짝 더 밝게 — brightness 0.55 → 0.70
    try { bctx.filter = "blur(22px) brightness(0.70) saturate(0.85)"; } catch (e) {}
    bctx.drawImage(game_bg_img, dx, dy, dw, dh);
    try { bctx.filter = "none"; } catch (e) {}

    // (조정) 가독성 보강용 다크닝 — 0.40 → 0.28 로 약간 약하게
    bctx.fillStyle = "rgba(0,5,15,0.28)";
    bctx.fillRect(0, 0, off.width, off.height);

    // (조정) 비네팅 — 0.55 → 0.40 로 약간 약하게
    var vg = bctx.createRadialGradient(
        off.width / 2, off.height / 2, off.width * 0.30,
        off.width / 2, off.height / 2, off.width * 0.72
    );
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.40)");
    bctx.fillStyle = vg;
    bctx.fillRect(0, 0, off.width, off.height);

    game_bg_blurred = off;
    return off;
}

// 기지 파괴 플래그 (중복 호출 방지)
var player_base_destroyed = false;
var enemy_base_destroyed  = false;

// 스테이지 간 대기 타이머
var next_stage_timer = 0;

// 스테이지 클리어 캔버스 애니메이션
var clear_particles  = [];
var clear_anim_frame = 0;

// (추가) 클리어 시 적 기지 위치 — update_clear_anim 에서 시차 폭발 spawn 에 사용
var clear_base_x = 0;
var clear_base_y = 0;
// 추가 시차 폭발 시퀀스 (적 기지 중심 기준 오프셋)
var BASE_BURST_LIST =
[
    { f:  0, dx:   0, dy:   0 },
    { f:  8, dx: -32, dy: -22 },
    { f: 16, dx:  28, dy:  20 },
    { f: 24, dx: -20, dy:  28 },
    { f: 32, dx:  26, dy: -26 },
    { f: 42, dx:   0, dy: -14 },
    { f: 52, dx:  18, dy:  18 },
    { f: 62, dx: -24, dy:  -6 }
];
// 폭발 보여주는 구간 — 이 동안은 어두운 오버레이/텍스트 등장 지연
var BASE_BURST_HOLD_FRAMES = 80;

// (추가) 스테이지 인트로 — load_stage 직후 "STAGE N" 정중앙 표시
var STAGE_INTRO_FRAMES = 90;  // 1.5초
var stage_intro_timer  = 0;

// 보너스 팝업 텍스트 (화면에 잠시 표시)
var bonus_popups = [];

// 보너스 팝업 추가
function add_bonus_popup(x, y, text)
{
    bonus_popups.push({ x: x, y: y, text: text, timer: 90 });
}

// +1 목숨 지급
function give_bonus_life(x, y)
{
    game_lives += 1;
    update_ui();
    add_bonus_popup(x, y, "+1 UP!");
}

// 스테이지 제한 시간 (프레임 단위, 60fps 기준)
var stage_time_limit  = 0;
var stage_time_left   = 0;

// 전역 프레임 카운터 (애니메이션용)
var global_frame = 0;

// (성능) HUD 스트립 그라디언트 캐시 — 매 프레임 createLinearGradient 호출 회피
var hud_strip_grad = null;

// (추가) 메인 메뉴 데모 프리뷰 — 자동으로 움직이는 미니 게임 장면
// 내부 컨텐츠(탱크/벽돌/총알)는 LOGICAL 560x340 좌표계로 설계되고,
// 표시 크기는 1.3배 확대해 720x442 로 그려진다.
var DEMO_LOGICAL_W  = 560;
var DEMO_LOGICAL_H  = 340;
var DEMO_DRAW_SCALE = 1.3;
var TITLE_PREVIEW_W = Math.round(DEMO_LOGICAL_W * DEMO_DRAW_SCALE);   // 728
var TITLE_PREVIEW_H = Math.round(DEMO_LOGICAL_H * DEMO_DRAW_SCALE);   // 442
var demo_state =
{
    initialized: false,
    timer:       0,
    bricks:      [],
    player:      { x: 100, y: 250, dir: "right" },
    enemies:     [],
    bullets:     [],
    flashes:     []   // 격파 시 짧은 플래시 효과
};

// 데모 초기 세팅 — 프리뷰 영역(560x340) 내부 좌표계로 배치
// (재설계) 적/아군 기지 + 보호 벽돌 + 중앙 장애물 + 4탱크 배치
function init_demo()
{
    demo_state.timer    = 0;
    demo_state.bullets  = [];
    demo_state.flashes  = [];

    // 적 기지 (상단 중앙, 56x56)
    demo_state.enemy_base  = { x: 252, y:  20, w: 56, h: 56 };
    // 아군 기지 (하단 중앙, 56x56)
    demo_state.player_base = { x: 252, y: 264, w: 56, h: 56 };

    // 벽돌 — 두 기지 보호 + 중앙 장애물 (모두 hp:2)
    demo_state.bricks =
    [
        // 적 기지 좌우 보호
        { x: 224, y:  20, w: 28, h: 28, hp: 2, alive: true },
        { x: 224, y:  48, w: 28, h: 28, hp: 2, alive: true },
        { x: 308, y:  20, w: 28, h: 28, hp: 2, alive: true },
        { x: 308, y:  48, w: 28, h: 28, hp: 2, alive: true },
        // 적 기지 하단 (입구)
        { x: 252, y:  76, w: 28, h: 28, hp: 2, alive: true },
        { x: 280, y:  76, w: 28, h: 28, hp: 2, alive: true },
        // 아군 기지 좌우 보호
        { x: 224, y: 264, w: 28, h: 28, hp: 2, alive: true },
        { x: 224, y: 292, w: 28, h: 28, hp: 2, alive: true },
        { x: 308, y: 264, w: 28, h: 28, hp: 2, alive: true },
        { x: 308, y: 292, w: 28, h: 28, hp: 2, alive: true },
        // 아군 기지 상단 (입구)
        { x: 252, y: 236, w: 28, h: 28, hp: 2, alive: true },
        { x: 280, y: 236, w: 28, h: 28, hp: 2, alive: true },
        // 좌측 벽돌 클러스터
        { x:  90, y: 130, w: 28, h: 28, hp: 2, alive: true },
        { x: 118, y: 130, w: 28, h: 28, hp: 2, alive: true },
        { x:  90, y: 158, w: 28, h: 28, hp: 2, alive: true },
        // 우측 벽돌 클러스터
        { x: 414, y: 158, w: 28, h: 28, hp: 2, alive: true },
        { x: 442, y: 158, w: 28, h: 28, hp: 2, alive: true },
        { x: 442, y: 186, w: 28, h: 28, hp: 2, alive: true },
        // 중앙 장애물
        { x: 252, y: 156, w: 28, h: 28, hp: 2, alive: true },
        { x: 280, y: 156, w: 28, h: 28, hp: 2, alive: true }
    ];

    // 플레이어 — 기지 옆 (좌하)
    demo_state.player =
    {
        x: 60, y: 280, dir: "up", move_timer: 30, fire_timer: 25
    };
    // 적 3마리 — 상단 좌/우, 우측 중앙
    demo_state.enemies =
    [
        { x: 60,  y: 60,  dir: "down", move_timer: 30, fire_timer: 50,  color: "red" },
        { x: 500, y: 60,  dir: "down", move_timer: 30, fire_timer: 70,  color: "darkred" },
        { x: 500, y: 280, dir: "up",   move_timer: 30, fire_timer: 90,  color: "red" }
    ];
    demo_state.initialized = true;
}

// AABB 사각형 겹침 검사
function rects_overlap(ax, ay, aw, ah, bx, by, bw, bh)
{
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

// 데모용 — 탱크가 (x,y) 위치에 있을 수 있는지 (벽/벽돌/기지 충돌 검사)
function tank_can_be_at(x, y, half)
{
    if (x - half < 4 || x + half > DEMO_LOGICAL_W - 4) return false;
    if (y - half < 4 || y + half > DEMO_LOGICAL_H - 4) return false;
    var tx = x - half, ty = y - half, tw = half * 2, th = half * 2;
    for (var i = 0; i < demo_state.bricks.length; i++)
    {
        var b = demo_state.bricks[i];
        if (!b.alive) continue;
        if (rects_overlap(tx, ty, tw, th, b.x, b.y, b.w, b.h)) return false;
    }
    var pb = demo_state.player_base;
    if (rects_overlap(tx, ty, tw, th, pb.x, pb.y, pb.w, pb.h)) return false;
    var eb = demo_state.enemy_base;
    if (rects_overlap(tx, ty, tw, th, eb.x, eb.y, eb.w, eb.h)) return false;
    return true;
}

// 탱크가 현재 dir 방향으로 한 스텝 이동 — 가능하면 이동, 아니면 false 반환
function tank_step(tank, speed)
{
    var dx = 0, dy = 0;
    if (tank.dir === "up")    dy = -speed;
    if (tank.dir === "down")  dy =  speed;
    if (tank.dir === "left")  dx = -speed;
    if (tank.dir === "right") dx =  speed;
    var nx = tank.x + dx;
    var ny = tank.y + dy;
    if (tank_can_be_at(nx, ny, 12))
    {
        tank.x = nx;
        tank.y = ny;
        return true;
    }
    return false;
}

// 막혔거나 타이머 만료 시 새 방향 선택 — 가능한 방향 중 무작위
function pick_new_dir(tank)
{
    var opts = [];
    var dirs = ["up", "down", "left", "right"];
    for (var i = 0; i < 4; i++)
    {
        var d = dirs[i];
        var dx = 0, dy = 0;
        if (d === "up")    dy = -6;
        if (d === "down")  dy =  6;
        if (d === "left")  dx = -6;
        if (d === "right") dx =  6;
        if (tank_can_be_at(tank.x + dx, tank.y + dy, 12))
        {
            // 현재 방향 가중치 낮게 (제자리 유지 방지)
            opts.push(d);
        }
    }
    if (opts.length === 0) return tank.dir;
    return opts[Math.floor(Math.random() * opts.length)];
}

// 탱크 발사 헬퍼
function demo_fire(tank, owner)
{
    var bx = tank.x, by = tank.y, vx = 0, vy = 0;
    if (tank.dir === "up")    { by -= 16; vy = -3.5; }
    if (tank.dir === "down")  { by += 16; vy =  3.5; }
    if (tank.dir === "left")  { bx -= 16; vx = -3.5; }
    if (tank.dir === "right") { bx += 16; vx =  3.5; }
    demo_state.bullets.push({ x: bx, y: by, vx: vx, vy: vy, owner: owner, life: 110 });
}

// 데모 매 프레임 업데이트 — 진짜 게임처럼 동작 (직진 + 벽 만나면 회전 + 발사 + 벽돌 파괴)
function update_demo()
{
    if (!demo_state.initialized) init_demo();
    demo_state.timer += 1;
    var t = demo_state.timer;

    // ── 플레이어 (스마트한 자동 이동) ─────────────────────────────
    var p = demo_state.player;
    p.move_timer -= 1;
    var moved_p = tank_step(p, 1.5);
    if (!moved_p || p.move_timer <= 0)
    {
        p.dir = pick_new_dir(p);
        p.move_timer = 35 + Math.floor(Math.random() * 60);
    }
    p.fire_timer -= 1;
    if (p.fire_timer <= 0)
    {
        demo_fire(p, "player");
        p.fire_timer = 30 + Math.floor(Math.random() * 30);
    }

    // ── 적 탱크들 ──────────────────────────────────────────────
    for (var ei = 0; ei < demo_state.enemies.length; ei++)
    {
        var e = demo_state.enemies[ei];
        e.move_timer -= 1;
        var moved_e = tank_step(e, 1.1);
        if (!moved_e || e.move_timer <= 0)
        {
            e.dir = pick_new_dir(e);
            e.move_timer = 35 + Math.floor(Math.random() * 60);
        }
        e.fire_timer -= 1;
        if (e.fire_timer <= 0)
        {
            demo_fire(e, "enemy");
            e.fire_timer = 50 + Math.floor(Math.random() * 70);
        }
    }

    // ── 총알 진행 + 충돌 (벽돌 파괴) ───────────────────────────
    var alive = [];
    for (var bi = 0; bi < demo_state.bullets.length; bi++)
    {
        var b = demo_state.bullets[bi];
        b.x += b.vx;
        b.y += b.vy;
        b.life -= 1;
        var hit = false;

        // 벽돌 충돌 → 벽돌 HP 감소, 0 되면 파괴
        for (var ki = 0; ki < demo_state.bricks.length; ki++)
        {
            var bk = demo_state.bricks[ki];
            if (!bk.alive) continue;
            if (b.x > bk.x && b.x < bk.x + bk.w && b.y > bk.y && b.y < bk.y + bk.h)
            {
                bk.hp -= 1;
                if (bk.hp <= 0) bk.alive = false;
                hit = true;
                break;
            }
        }

        // 기지 충돌 — 데모에서는 파괴되지 않음 (스파크만)
        if (!hit)
        {
            var pb = demo_state.player_base;
            if (b.owner === "enemy" && b.x > pb.x && b.x < pb.x + pb.w &&
                b.y > pb.y && b.y < pb.y + pb.h) hit = true;
            var eb = demo_state.enemy_base;
            if (b.owner === "player" && b.x > eb.x && b.x < eb.x + eb.w &&
                b.y > eb.y && b.y < eb.y + eb.h) hit = true;
        }

        // 화면 밖 / 수명 만료
        if (!hit && (b.life <= 0 ||
            b.x < 0 || b.x > DEMO_LOGICAL_W ||
            b.y < 0 || b.y > DEMO_LOGICAL_H)) hit = true;

        if (hit) demo_state.flashes.push({ x: b.x, y: b.y, life: 14 });
        else     alive.push(b);
    }
    demo_state.bullets = alive;

    // ── 플래시 페이드 ──────────────────────────────────────────
    var alive_f = [];
    for (var fi = 0; fi < demo_state.flashes.length; fi++)
    {
        var fl = demo_state.flashes[fi];
        fl.life -= 1;
        if (fl.life > 0) alive_f.push(fl);
    }
    demo_state.flashes = alive_f;

    // ── 벽돌 주기적 부활 — 데모가 계속 흥미롭도록 (10초마다 모든 벽돌 복원) ──
    if (t % 600 === 0 && t > 0)
    {
        for (var ri = 0; ri < demo_state.bricks.length; ri++)
        {
            demo_state.bricks[ri].alive = true;
            demo_state.bricks[ri].hp    = 2;
        }
    }
}

// 데모 기지 그리기 — 펄스 글로우 + 별/해골 아이콘
function draw_demo_base(ctx, base, is_enemy, t)
{
    var cx = base.x + base.w / 2;
    var cy = base.y + base.h / 2;
    var pulse = (Math.sin(t * 0.05 + (is_enemy ? 1.0 : 0)) + 1) / 2;

    // 배경 그라디언트 (캐싱 안 해도 작은 영역이라 부담 적음)
    var grad = ctx.createLinearGradient(base.x, base.y, base.x, base.y + base.h);
    if (is_enemy)
    {
        grad.addColorStop(0, "#1a0000");
        grad.addColorStop(1, "#400000");
    }
    else
    {
        grad.addColorStop(0, "#000d1a");
        grad.addColorStop(1, "#0a3050");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(base.x, base.y, base.w, base.h);

    // 펄스 외곽 글로우 (2겹 — shadowBlur 회피)
    ctx.lineWidth = 4;
    ctx.strokeStyle = is_enemy
        ? "rgba(255,40,40," + (0.30 + pulse * 0.35) + ")"
        : "rgba(80,180,255," + (0.30 + pulse * 0.35) + ")";
    ctx.strokeRect(base.x - 1, base.y - 1, base.w + 2, base.h + 2);

    // 내부 액센트 테두리
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = is_enemy ? "#FF3030" : "#40C4FF";
    ctx.strokeRect(base.x + 4, base.y + 4, base.w - 8, base.h - 8);

    // 중앙 아이콘 (별 / 해골)
    var icon_size = 30 + pulse * 4;
    ctx.fillStyle = is_enemy ? "#FF6060" : "#FFD700";
    ctx.font         = "bold " + icon_size + "px Arial Black, Arial";
    ctx.textAlign    = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(is_enemy ? "☠" : "★", cx, cy);
}

// 미니 탱크 그리기 (데모용) — color: "blue"/"red"/"darkred"
function draw_demo_tank(ctx, x, y, dir, color, s)
{
    var hull, light, dark;
    if (color === "blue")    { hull = "#1976D2"; light = "#42A5F5"; dark = "#0D47A1"; }
    else if (color === "darkred") { hull = "#8B0000"; light = "#E57373"; dark = "#4A0000"; }
    else                     { hull = "#B71C1C"; light = "#EF9A9A"; dark = "#7B1010"; }

    var angle = 0;
    if (dir === "right") angle =  Math.PI / 2;
    if (dir === "down")  angle =  Math.PI;
    if (dir === "left")  angle = -Math.PI / 2;

    ctx.save();
    // 그림자
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.ellipse ? ctx.ellipse(x, y + s * 0.12, s * 0.40, s * 0.16, 0, 0, Math.PI * 2)
                : ctx.arc(x, y + s * 0.12, s * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.translate(x, y);
    ctx.rotate(angle);
    // 궤도
    ctx.fillStyle = dark;
    ctx.fillRect(-s * 0.45, -s * 0.42, s * 0.16, s * 0.84);
    ctx.fillRect( s * 0.29, -s * 0.42, s * 0.16, s * 0.84);
    // 차체
    ctx.fillStyle = hull;
    ctx.fillRect(-s * 0.30, -s * 0.36, s * 0.60, s * 0.72);
    // 외곽선
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    ctx.lineWidth   = 1;
    ctx.strokeRect(-s * 0.30, -s * 0.36, s * 0.60, s * 0.72);
    // 차체 앞 하이라이트
    ctx.fillStyle = light;
    ctx.fillRect(-s * 0.26, -s * 0.34, s * 0.52, 3);
    // 포탑
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.20, 0, Math.PI * 2);
    ctx.fill();
    // 포신
    ctx.fillStyle = dark;
    ctx.fillRect(-s * 0.06, -s * 0.55, s * 0.12, s * 0.30);
    ctx.restore();
}

// 메인 메뉴 데모 프리뷰 그리기
function draw_title_preview(ctx)
{
    if (!demo_state.initialized) return;
    var px = (canvas.width - TITLE_PREVIEW_W) / 2;
    var py = canvas.height - TITLE_PREVIEW_H - 200;   // START 버튼 위에 배치

    // 프레임 + 배경 (반투명 다크)
    ctx.save();
    ctx.fillStyle = "rgba(0,8,18,0.78)";
    ctx.fillRect(px, py, TITLE_PREVIEW_W, TITLE_PREVIEW_H);

    // 클리핑 후 데모 좌표계(560x340 논리)로 이동 + 1.3배 스케일
    ctx.beginPath();
    ctx.rect(px, py, TITLE_PREVIEW_W, TITLE_PREVIEW_H);
    ctx.clip();
    ctx.translate(px, py);
    ctx.scale(DEMO_DRAW_SCALE, DEMO_DRAW_SCALE);

    // 프리뷰 내부 격자 배경 (LOGICAL 좌표계)
    ctx.fillStyle = "rgba(20,30,18,0.7)";
    ctx.fillRect(0, 0, DEMO_LOGICAL_W, DEMO_LOGICAL_H);
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    ctx.lineWidth = 1;
    var gi;
    for (gi = 0; gi < DEMO_LOGICAL_W; gi += 28)
    {
        ctx.beginPath(); ctx.moveTo(gi, 0); ctx.lineTo(gi, DEMO_LOGICAL_H); ctx.stroke();
    }
    for (gi = 0; gi < DEMO_LOGICAL_H; gi += 28)
    {
        ctx.beginPath(); ctx.moveTo(0, gi); ctx.lineTo(DEMO_LOGICAL_W, gi); ctx.stroke();
    }

    // 기지 (적 = 위, 아군 = 아래) — 펄스 글로우
    draw_demo_base(ctx, demo_state.enemy_base,  true,  demo_state.timer);
    draw_demo_base(ctx, demo_state.player_base, false, demo_state.timer);

    // 벽돌 — alive 만 그리고 HP=1 일 때 균열 오버레이
    for (var i = 0; i < demo_state.bricks.length; i++)
    {
        var b = demo_state.bricks[i];
        if (!b.alive) continue;
        ctx.fillStyle = "#A85020";
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = "#C0732A";
        ctx.fillRect(b.x, b.y, b.w, 2);
        ctx.fillStyle = "#601800";
        ctx.fillRect(b.x, b.y + b.h - 2, b.w, 2);
        // 손상 표시 (HP <= 1)
        if (b.hp <= 1)
        {
            ctx.strokeStyle = "rgba(0,0,0,0.6)";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(b.x + 4,        b.y + 2);
            ctx.lineTo(b.x + b.w * 0.6, b.y + b.h * 0.5);
            ctx.lineTo(b.x + 6,        b.y + b.h - 4);
            ctx.stroke();
        }
    }

    // 플레이어 탱크
    draw_demo_tank(ctx, demo_state.player.x, demo_state.player.y, demo_state.player.dir, "blue", 30);

    // 적 탱크들
    for (var ei = 0; ei < demo_state.enemies.length; ei++)
    {
        var e = demo_state.enemies[ei];
        draw_demo_tank(ctx, e.x, e.y, e.dir, e.color, 28);
    }

    // 총알
    for (var bi2 = 0; bi2 < demo_state.bullets.length; bi2++)
    {
        var bb = demo_state.bullets[bi2];
        ctx.fillStyle = bb.owner === "player" ? "#42A5F5" : "#FF5252";
        ctx.beginPath();
        ctx.arc(bb.x, bb.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
    }

    // 플래시(맞은 자리)
    for (var fi = 0; fi < demo_state.flashes.length; fi++)
    {
        var fl = demo_state.flashes[fi];
        var a = fl.life / 12;
        ctx.fillStyle = "rgba(255,200,80," + (a * 0.8) + ")";
        ctx.beginPath();
        ctx.arc(fl.x, fl.y, 6 * (1 + (1 - a) * 1.5), 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();

    // 프레임 테두리 + "PREVIEW" 라벨
    ctx.save();
    ctx.strokeStyle = "rgba(255,215,0,0.85)";
    ctx.lineWidth   = 3;
    ctx.strokeRect(px, py, TITLE_PREVIEW_W, TITLE_PREVIEW_H);
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth   = 1;
    ctx.strokeRect(px + 4, py + 4, TITLE_PREVIEW_W - 8, TITLE_PREVIEW_H - 8);

    // 좌상단 라벨 박스
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(px + 3, py + 3, 130, 30);
    ctx.fillStyle = "#FFD700";
    ctx.font         = "bold 18px Arial Black, Arial";
    ctx.textAlign    = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("▶ PREVIEW", px + 12, py + 18);
    ctx.restore();
}

// 화면 흔들림
var shake_timer     = 0;
var shake_intensity = 0;

// 스테이지 선택 관련
var select_stage      = 1;
var max_cleared_stage = 0;

// 클리어 데이터 로드 (localStorage)
function load_cleared_data()
{
    var data = localStorage.getItem("tank_battle_cleared");
    if (data)
    {
        max_cleared_stage = parseInt(data, 10) || 0;
    }
}

// 클리어 데이터 저장 (localStorage)
function save_cleared_data()
{
    localStorage.setItem("tank_battle_cleared", String(max_cleared_stage));
}

// 사운드 설정 로드 (localStorage)
function load_audio_settings()
{
    try
    {
        var s = localStorage.getItem("tank_battle_sfx");
        var b = localStorage.getItem("tank_battle_bgm");
        if (s !== null) is_sfx_on = (s === "1");
        if (b !== null) is_bgm_on = (b === "1");
    }
    catch (e) {}
    refresh_pause_ui();
}

// 사운드 설정 저장 (localStorage)
function save_audio_settings()
{
    try
    {
        localStorage.setItem("tank_battle_sfx", is_sfx_on ? "1" : "0");
        localStorage.setItem("tank_battle_bgm", is_bgm_on ? "1" : "0");
    }
    catch (e) {}
}

// 스테이지 잠금 해제 여부
function is_stage_unlocked(stage_num)
{
    return stage_num === 1 || stage_num <= max_cleared_stage + 1;
}

// 타이틀에서 스테이지 선택 화면으로
function start_game()
{
    select_stage = Math.min(max_cleared_stage + 1, MAX_STAGES);
    game_state   = STATE_SELECT;
}

// 선택한 스테이지로 게임 시작 — 첫 1회는 인터스티셜 광고 표시 후 진입
function begin_stage(stage_num)
{
    game_score = 0;
    game_lives = 3;
    game_stage = stage_num;

    if (!first_ad_shown && typeof GDSDK !== "undefined" && typeof GDSDK.showAd === "function")
    {
        first_ad_shown = true;
        GDSDK.showAd(function()
        {
            load_stage();
        });
        return;
    }

    load_stage();
}

// 보상형 광고 시청 후 부활 — 사망 위치에서 그대로 이어서 진행
//   맵 / 적 / 독수리 / 이동벽 / 남은시간 / 점수 모두 유지, 플레이어만 부활
function do_continue()
{
    game_lives = 1;

    // 게임 상태 복귀 — 게임오버 → 플레이 중
    game_state = STATE_PLAYING;

    // 화면에 남아있던 적/플레이어 총알 정리 — 부활 직후 즉사 방지
    bullets = [];

    // 사망 위치에서 플레이어 부활 (respawn_player 가 player.respawn_x/y 사용, 3초 무적)
    respawn_player();

    update_ui();
    hide_message();
    bgm_start();
}

// 스테이지별 제한 시간 계산 (초) — 초반 넉넉, 후반 빡빡
function get_stage_time_limit(stage_num)
{
    // 스테이지 1: 180초, 스테이지 100: 90초 (선형 감소)
    var sec = Math.round(180 - (stage_num - 1) * 0.91);
    return Math.max(90, sec) * 60; // 프레임으로 변환 (60fps)
}

// 현재 game_stage 를 로드 (맵·플레이어·적 리셋, 점수·목숨 유지)
function load_stage()
{
    player_base_destroyed = false;
    enemy_base_destroyed  = false;
    next_stage_timer      = 0;
    stage_time_limit      = get_stage_time_limit(game_stage);
    stage_time_left       = stage_time_limit;

    init_map(game_stage - 1);
    init_eagle_hp(game_stage - 1);
    init_player();
    init_enemies(game_stage - 1);
    init_moving_walls(game_stage - 1);

    bullets      = [];
    explosions   = [];
    bonus_popups = [];
    clear_items();

    // (추가) 스테이지 시작 인트로 타이머 — "STAGE N" 잠시 표시 후 게임 시작
    stage_intro_timer = STAGE_INTRO_FRAMES;

    game_state = STATE_PLAYING;
    update_ui();
    hide_message();
    bgm_start();
}

// 메인 루프
function game_loop()
{
    // 광고 재생 중이면 루프 정지 — ad_resume 에서 다시 시작
    if (typeof GDSDK !== "undefined" && GDSDK.adPlaying)
    {
        raf_id = 0;
        return;
    }
    global_frame += 1;
    update();
    render();
    // 모바일 컨트롤 노출 토글 — STATE_PLAYING 일 때만 표시
    if (typeof mobile_tick === "function") mobile_tick();
    raf_id = requestAnimationFrame(game_loop);
}

// 업데이트
function update()
{
    // 일시정지 상태 — 게임 로직 정지, 메뉴 입력만 처리
    if (game_state === STATE_PAUSED)
    {
        update_pause();
        clear_pressed_keys();
        return;
    }

    // PLAYING 중 ESC 누르면 일시정지
    if (game_state === STATE_PLAYING && (keys_pressed["Escape"] || keys_pressed["KeyP"] || keys_pressed["p"]))
    {
        enter_pause();
        clear_pressed_keys();
        return;
    }

    if (game_state === STATE_TITLE)
    {
        // (추가) 메인 메뉴 데모 프리뷰 진행
        update_demo();
        if (keys_pressed["Space"] || keys_pressed["Enter"] || pointer_clicked)
        {
            start_game();
        }
        clear_pressed_keys();
        return;
    }

    if (game_state === STATE_SELECT)
    {
        if (keys_pressed["ArrowLeft"])
        {
            select_stage = Math.max(1, select_stage - 1);
        }
        if (keys_pressed["ArrowRight"])
        {
            select_stage = Math.min(MAX_STAGES, select_stage + 1);
        }
        if (keys_pressed["ArrowUp"])
        {
            select_stage = Math.max(1, select_stage - 10);
        }
        if (keys_pressed["ArrowDown"])
        {
            select_stage = Math.min(MAX_STAGES, select_stage + 10);
        }
        if (keys_pressed["Escape"])
        {
            game_state = STATE_TITLE;
            update_ui();
        }
        if (keys_pressed["Space"] || keys_pressed["Enter"])
        {
            if (is_stage_unlocked(select_stage))
            {
                begin_stage(select_stage);
            }
        }
        // 마우스/터치 — 셀 클릭으로 선택+시작
        if (pointer_clicked)
        {
            handle_select_click(pointer_click_x, pointer_click_y);
        }
        clear_pressed_keys();
        return;
    }

    if (game_state === STATE_GAMEOVER)
    {
        // Retry / Stage Select 메뉴 — 키보드 입력은 update_gameover, 마우스는 DOM 핸들러
        update_gameover();
        clear_pressed_keys();
        return;
    }

    if (game_state === STATE_WIN)
    {
        if (keys_pressed["Space"] || keys_pressed["Enter"] || keys_pressed["Escape"] || pointer_clicked)
        {
            select_stage = Math.min(max_cleared_stage + 1, MAX_STAGES);
            game_state   = STATE_SELECT;
            hide_message();
            update_ui();
        }
        clear_pressed_keys();
        return;
    }

    // 스테이지 클리어 후 잠시 대기하다 다음 스테이지로
    if (game_state === STATE_CLEAR)
    {
        next_stage_timer -= 1;
        update_clear_anim();
        // (추가) 클리어 동안에도 폭발 파티클이 정상 진행하도록 update 호출
        if (typeof update_explosions === "function") update_explosions();
        if (next_stage_timer <= 0 || keys_pressed["Space"] || keys_pressed["Enter"] || pointer_clicked)
        {
            // 미드롤 — N 스테이지마다 (방금 클리어한 game_stage 기준)
            var every = (typeof APP !== "undefined" && APP.midroll_every) ? APP.midroll_every : 3;
            var need_midroll = (game_stage % every === 0) && (game_stage < MAX_STAGES)
                               && typeof GDSDK !== "undefined" && typeof GDSDK.showMidroll === "function";

            var advance = function()
            {
                game_stage += 1;
                if (game_stage > MAX_STAGES)
                {
                    game_state = STATE_WIN;
                    show_message("🏆", "ALL CLEAR!", "▶ OK");
                }
                else
                {
                    load_stage();
                }
            };

            if (need_midroll)
            {
                GDSDK.showMidroll(advance);
            }
            else
            {
                advance();
            }
        }
        clear_pressed_keys();
        return;
    }

    if (game_state !== STATE_PLAYING)
    {
        clear_pressed_keys();
        return;
    }

    // (추가) 스테이지 인트로 동안 게임 로직 일시정지 — "STAGE N" 표시 후 시작
    if (stage_intro_timer > 0)
    {
        stage_intro_timer -= 1;
        // 인트로 중에는 발사/이동 입력 무시 (인트로 끝날 때까지 게임 정지)
        clear_pressed_keys();
        return;
    }

    // 게임 중 캔버스 탭 = 발사 (포인터 클릭, 일시정지 버튼 영역 외)
    if (pointer_clicked && player.alive && player.fire_cd <= 0)
    {
        fire_player();
        player.fire_cd = FIRE_COOLDOWN;
    }

    // 제한 시간 카운트다운
    if (stage_time_left > 0)
    {
        stage_time_left -= 1;
        if (stage_time_left <= 0)
        {
            stage_time_left = 0;
            on_time_over();
            clear_pressed_keys();
            return;
        }
    }

    update_player();
    update_enemies();
    update_bullets();
    update_moving_walls();
    update_items();
    check_tank_vs_tank();
    // 보너스 팝업 타이머 감소
    for (var _pi = bonus_popups.length - 1; _pi >= 0; _pi--)
    {
        bonus_popups[_pi].timer -= 1;
        if (bonus_popups[_pi].timer <= 0) bonus_popups.splice(_pi, 1);
    }
    clear_pressed_keys();
}

// 일시정지 메뉴 키보드 입력 처리 (마우스는 DOM 핸들러가 처리)
function update_pause()
{
    if (keys_pressed["Escape"])
    {
        exit_pause();
        return;
    }
    if (keys_pressed["ArrowUp"])
    {
        pause_focus = (pause_focus - 1 + PAUSE_ITEMS.length) % PAUSE_ITEMS.length;
        refresh_pause_ui();
    }
    if (keys_pressed["ArrowDown"])
    {
        pause_focus = (pause_focus + 1) % PAUSE_ITEMS.length;
        refresh_pause_ui();
    }
    if (keys_pressed["Space"] || keys_pressed["Enter"])
    {
        run_pause_action(PAUSE_ITEMS[pause_focus]);
    }
}

// 스테이지 선택 화면 클릭 처리 — 셀 좌표를 계산해 해당 스테이지 시작
// (변경) SELECT_LAYOUT 한 곳에서 차원을 공유하므로 그리기·클릭 좌표가 자동 일치
function handle_select_click(px, py)
{
    var cell_w  = SELECT_LAYOUT.cell_w;
    var cell_h  = SELECT_LAYOUT.cell_h;
    var cols    = SELECT_LAYOUT.cols;
    var start_x = get_select_start_x();
    var start_y = SELECT_LAYOUT.start_y;

    var col = Math.floor((px - start_x) / cell_w);
    var row = Math.floor((py - start_y) / cell_h);
    if (col < 0 || col >= cols || row < 0) return;
    var stage_num = row * cols + col + 1;
    if (stage_num < 1 || stage_num > MAX_STAGES) return;
    select_stage = stage_num;
    if (is_stage_unlocked(stage_num))
    {
        begin_stage(stage_num);
    }
}

// 렌더링
function render()
{
    // 캔버스 상태 완전 초기화 (누적 변환/알파/그림자 방지)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha  = 1;
    ctx.shadowBlur   = 0;
    ctx.shadowColor  = "transparent";
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // (추가) 1920x1080 캔버스에 논리 960x760 게임월드를 중앙 배치할 변환 계산.
    // 좌우 레터박스 영역은 검정으로 채움 (16:9 vs 12.6:10 비율 차이).
    world_scale = Math.min(canvas.width / LOGICAL_W, canvas.height / LOGICAL_H);
    world_off_x = (canvas.width  - LOGICAL_W * world_scale) / 2;
    world_off_y = (canvas.height - LOGICAL_H * world_scale) / 2;

    // 타이틀/스테이지 선택 화면은 캔버스 전체(1920x1080)를 직접 사용하므로 변환 없이 그림.
    // 그 외 게임월드 화면(PLAYING/CLEAR/PAUSED/GAMEOVER/WIN)은 변환을 적용.
    var apply_world_tf = (game_state !== STATE_TITLE && game_state !== STATE_SELECT);

    // 화면 흔들림 적용
    var did_shake = false;
    if (shake_timer > 0)
    {
        shake_timer     -= 1;
        var sx           = (Math.random() * 2 - 1) * shake_intensity;
        var sy           = (Math.random() * 2 - 1) * shake_intensity;
        shake_intensity  = shake_intensity * 0.88;
        ctx.save();
        ctx.translate(sx, sy);
        did_shake = true;
    }

    if (game_state === STATE_TITLE)
    {
        draw_title();
        if (did_shake) ctx.restore();
        return;
    }

    if (game_state === STATE_SELECT)
    {
        draw_stage_select();
        if (did_shake) ctx.restore();
        return;
    }

    // (추가) 게임 화면 블러 배경 — 게임월드/HUD 가 그려지기 전에 캔버스 전체에 깔림
    // 레터박스 영역까지 채워 1920x1080 화면을 가득 채움. 블러는 1회만 계산되고 캐시됨.
    if (apply_world_tf)
    {
        var bg_canv = ensure_game_bg_blurred();
        if (bg_canv) ctx.drawImage(bg_canv, 0, 0);
    }

    // (추가) 게임월드 변환 적용 — 이후 그리기는 모두 논리 960x760 좌표계 사용
    if (apply_world_tf)
    {
        ctx.save();
        ctx.translate(world_off_x, world_off_y);
        ctx.scale(world_scale, world_scale);
    }

    draw_map(ctx);
    draw_moving_walls(ctx);
    draw_hole_arrows(ctx);
    draw_enemies(ctx);
    draw_items(ctx);
    draw_player(ctx);
    draw_player_status(ctx);
    draw_bullets(ctx);
    draw_hud(ctx);
    draw_bonus_popups_canvas(ctx);

    // (추가) 게임월드 변환 복원 — 이후 그려지는 풀스크린 오버레이는 캔버스 좌표계
    if (apply_world_tf) ctx.restore();

    // 사이드 HUD — PC / 모바일 공통, canvas 좌표계 우측 레터박스에 그림
    if (apply_world_tf)
    {
        draw_hud_side(ctx);
    }

    if (did_shake) ctx.restore();

    // 클리어 오버레이는 흔들림 바깥에서 렌더 (화면 전체 덮음)
    if (game_state === STATE_CLEAR)
    {
        draw_stage_clear_anim(ctx);
    }

    // (추가) 스테이지 시작 인트로 — "STAGE N" 정중앙 표시 후 페이드아웃
    if (game_state === STATE_PLAYING && stage_intro_timer > 0)
    {
        draw_stage_intro(ctx);
    }
}

// (추가) 스테이지 시작 시 "STAGE N" 풀스크린 인트로
function draw_stage_intro(ctx)
{
    var cw = canvas.width;
    var ch = canvas.height;
    var t  = STAGE_INTRO_FRAMES - stage_intro_timer;   // 0 → STAGE_INTRO_FRAMES
    var p  = t / STAGE_INTRO_FRAMES;                    // 진행도 0~1

    // 배경 어둡게 — 마지막 30%에서 페이드아웃
    var bg_a;
    if (p < 0.7) bg_a = 0.55;
    else         bg_a = 0.55 * (1 - (p - 0.7) / 0.3);
    ctx.save();
    ctx.fillStyle = "rgba(0,5,15," + bg_a + ")";
    ctx.fillRect(0, 0, cw, ch);

    // 텍스트 등장: 0~30% 스케일 업, 70~100% 페이드아웃
    var scale, alpha;
    if (p < 0.30)
    {
        scale = p / 0.30;
        alpha = scale;
    }
    else if (p < 0.70)
    {
        scale = 1;
        alpha = 1;
    }
    else
    {
        scale = 1 + (p - 0.70) * 0.5;   // 살짝 커지면서 사라짐
        alpha = 1 - (p - 0.70) / 0.30;
    }

    ctx.translate(cw / 2, ch / 2);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    ctx.textAlign    = "center";
    ctx.textBaseline = "middle";

    // 큰 황금 텍스트 + 글로우
    ctx.shadowColor = "#FFD700";
    ctx.shadowBlur  = 28;

    var grad = ctx.createLinearGradient(0, -80, 0, 80);
    grad.addColorStop(0,   "#FFE066");
    grad.addColorStop(0.5, "#FFF8C8");
    grad.addColorStop(1,   "#F9A825");
    ctx.fillStyle = grad;
    ctx.font      = "bold 140px Arial Black, Arial";
    ctx.fillText("STAGE  " + game_stage, 0, 0);

    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.lineWidth   = 4;
    ctx.strokeText("STAGE  " + game_stage, 0, 0);

    ctx.restore();
}

// (변경) 스테이지 선택 화면 — 1920x1080 풀스크린 디자인
// bg1.png 다크 오버레이 배경 + 큰 셀 + 황금 타이틀
// 레이아웃 상수는 SELECT_LAYOUT 객체 한 곳에서 관리 (handle_select_click 도 동일 값 사용)
var SELECT_LAYOUT =
{
    cell_w:   160,
    cell_h:   78,
    cols:     10,
    start_y:  220
};

function get_select_start_x()
{
    return (canvas.width - SELECT_LAYOUT.cols * SELECT_LAYOUT.cell_w) / 2;
}

function draw_stage_select()
{
    var i, stage_num, col, row, cx, cy;
    var unlocked, cleared, selected;
    var cw      = canvas.width;
    var ch      = canvas.height;
    var cell_w  = SELECT_LAYOUT.cell_w;
    var cell_h  = SELECT_LAYOUT.cell_h;
    var cols    = SELECT_LAYOUT.cols;
    var grid_w  = cols * cell_w;
    var start_x = get_select_start_x();
    var start_y = SELECT_LAYOUT.start_y;

    // (변경) 배경 — 게임화면과 통일된 bg1.png 블러 캔버스 사용
    var bg_canv_sel = ensure_game_bg_blurred();
    if (bg_canv_sel)
    {
        ctx.drawImage(bg_canv_sel, 0, 0);
    }
    else
    {
        // 폴백: 단색 다크 그라디언트
        var bg_grad = ctx.createLinearGradient(0, 0, 0, ch);
        bg_grad.addColorStop(0,   "#000000");
        bg_grad.addColorStop(0.5, "#0A0F1A");
        bg_grad.addColorStop(1,   "#111827");
        ctx.fillStyle = bg_grad;
        ctx.fillRect(0, 0, cw, ch);
    }

    // 미세 격자 무늬 (전장 지도 톤)
    ctx.strokeStyle = "rgba(255,255,255,0.025)";
    ctx.lineWidth   = 1;
    var gi;
    for (gi = 0; gi < cw; gi += 60)
    {
        ctx.beginPath(); ctx.moveTo(gi, 0); ctx.lineTo(gi, ch); ctx.stroke();
    }
    for (gi = 0; gi < ch; gi += 60)
    {
        ctx.beginPath(); ctx.moveTo(0, gi); ctx.lineTo(cw, gi); ctx.stroke();
    }

    // ── 제목 ────────────────────────────────────────────────────────
    ctx.textAlign    = "center";
    ctx.textBaseline = "middle";

    // 제목 그림자
    ctx.font      = "bold 84px Arial Black, Arial";
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillText("STAGE  SELECT", cw / 2 + 5, 110);

    // 제목 메인 — 황금 그라디언트 + 글로우
    var title_grad = ctx.createLinearGradient(cw / 2, 60, cw / 2, 145);
    title_grad.addColorStop(0,   "#FFE066");
    title_grad.addColorStop(0.5, "#FFF8C8");
    title_grad.addColorStop(1,   "#F9A825");
    ctx.shadowColor = "#FFD700";
    ctx.shadowBlur  = 22;
    ctx.fillStyle   = title_grad;
    ctx.fillText("STAGE  SELECT", cw / 2, 105);
    ctx.shadowBlur  = 0;

    // 제목 하단 황금선 + 코너 마름모
    ctx.strokeStyle = "#C9A227";
    ctx.lineWidth   = 2;
    ctx.beginPath();
    ctx.moveTo(cw / 2 - 420, 168);
    ctx.lineTo(cw / 2 + 420, 168);
    ctx.stroke();
    ctx.fillStyle = "#C9A227";
    var corners_x = [cw / 2 - 420, cw / 2 + 420];
    for (var di = 0; di < corners_x.length; di++)
    {
        ctx.save();
        ctx.translate(corners_x[di], 168);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-7, -7, 14, 14);
        ctx.restore();
    }

    // 진척 통계 (선택된 스테이지 / 클리어 수)
    ctx.font      = "bold 22px Arial Black, Arial";
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillText("STAGE  " + select_stage + " / " + MAX_STAGES + "    ─    CLEARED  " + max_cleared_stage + " / " + MAX_STAGES, cw / 2, 196);

    // ── 셀 그리기 ──────────────────────────────────────────────────
    for (i = 0; i < MAX_STAGES; i++)
    {
        stage_num = i + 1;
        col       = i % cols;
        row       = Math.floor(i / cols);
        cx        = start_x + col * cell_w + cell_w / 2;
        cy        = start_y + row * cell_h + cell_h / 2;
        unlocked  = is_stage_unlocked(stage_num);
        cleared   = (stage_num <= max_cleared_stage);
        selected  = (stage_num === select_stage);

        var pad    = 5;
        var cell_x = start_x + col * cell_w + pad;
        var cell_y = start_y + row * cell_h + pad;
        var cw2    = cell_w - pad * 2;
        var ch2    = cell_h - pad * 2;

        // 셀 배경 — 단색 (성능)
        if (cleared)
        {
            ctx.fillStyle = selected ? "#1B5E20" : "#0E3811";
        }
        else if (unlocked)
        {
            ctx.fillStyle = selected ? "#1A2F4A" : "#0E1828";
        }
        else
        {
            ctx.fillStyle = "rgba(8,10,16,0.65)";
        }
        ctx.fillRect(cell_x, cell_y, cw2, ch2);

        // 셀 상단 입체 광택
        ctx.fillStyle = cleared    ? "rgba(118,255,3,0.08)" :
                        unlocked   ? "rgba(100,149,237,0.10)" :
                                     "rgba(255,255,255,0.02)";
        ctx.fillRect(cell_x, cell_y, cw2, 3);

        // 셀 테두리
        if (selected && unlocked)
        {
            // 황금 펄스 글로우
            var pulse = (Math.sin(global_frame * 0.08) + 1) / 2;
            ctx.shadowColor = "#FFD700";
            ctx.shadowBlur  = 14 + pulse * 14;
            ctx.strokeStyle = "#FFD700";
            ctx.lineWidth   = 3;
            ctx.strokeRect(cell_x, cell_y, cw2, ch2);
            ctx.shadowBlur  = 0;
        }
        else if (cleared)
        {
            ctx.strokeStyle = "#388E3C";
            ctx.lineWidth   = 1.5;
            ctx.strokeRect(cell_x, cell_y, cw2, ch2);
        }
        else if (unlocked)
        {
            ctx.strokeStyle = "rgba(100,149,237,0.7)";
            ctx.lineWidth   = 1.5;
            ctx.strokeRect(cell_x, cell_y, cw2, ch2);
        }
        else
        {
            ctx.strokeStyle = "rgba(255,255,255,0.08)";
            ctx.lineWidth   = 1;
            ctx.strokeRect(cell_x, cell_y, cw2, ch2);
        }

        // 셀 텍스트
        ctx.textAlign    = "center";
        ctx.textBaseline = "middle";

        if (unlocked)
        {
            ctx.font = "bold 36px Arial Black, Arial";
            if (selected)      ctx.fillStyle = "#FFD700";
            else if (cleared)  ctx.fillStyle = "#76FF03";
            else               ctx.fillStyle = "#90CAF9";
            ctx.fillText(stage_num, cx, cleared ? cy - 8 : cy);

            if (cleared)
            {
                ctx.font      = "bold 18px Arial Black, Arial";
                ctx.fillStyle = selected ? "#FFD700" : "#76FF03";
                ctx.fillText("✓", cx, cy + 16);
            }
        }
        else
        {
            ctx.font      = "26px Arial";
            ctx.fillStyle = "rgba(255,255,255,0.22)";
            ctx.fillText("🔒", cx, cy);
        }
    }

    // (제거) 하단 키 안내는 사용자 요청으로 삭제
}

// 작은 아군 탱크 아이콘 그리기 (목숨 표시용)
function draw_life_icon(ctx, cx, cy, s)
{
    ctx.save();
    ctx.translate(cx, cy);

    var half   = s / 2;
    var trk_w  = Math.round(s * 0.18);
    var trk_h  = Math.round(s * 0.96);
    var hull_w = Math.round(s * 0.60);
    var hull_h = Math.round(s * 0.80);
    var tur_r  = Math.round(s * 0.20);
    var bar_w  = Math.round(s * 0.11);
    var bar_h  = Math.round(s * 0.34);

    // 궤도
    ctx.fillStyle = "#0D47A1";
    ctx.fillRect(-half,         -trk_h / 2, trk_w, trk_h);
    ctx.fillRect(half - trk_w,  -trk_h / 2, trk_w, trk_h);

    // 차체
    ctx.fillStyle = "#1976D2";
    ctx.fillRect(-hull_w / 2, -hull_h / 2, hull_w, hull_h);

    // 차체 앞쪽 하이라이트
    ctx.fillStyle = "#42A5F5";
    ctx.fillRect(-hull_w / 2 + 2, -hull_h / 2 + 2, hull_w - 4, 3);

    // 포탑
    ctx.fillStyle = "#1565C0";
    ctx.beginPath();
    ctx.arc(0, -s * 0.06, tur_r, 0, Math.PI * 2);
    ctx.fill();

    // 포신 (위쪽)
    var tur_top = -s * 0.06 - tur_r;
    ctx.fillStyle = "#0D47A1";
    ctx.fillRect(-bar_w / 2, tur_top - bar_h, bar_w, bar_h);

    ctx.restore();
}

// 작은 적 탱크 아이콘 그리기 (처치 수 표시용)
function draw_enemy_kill_icon(ctx, cx, cy, s)
{
    ctx.save();
    ctx.translate(cx, cy);

    var half   = s / 2;
    var trk_w  = Math.round(s * 0.18);
    var trk_h  = Math.round(s * 0.96);
    var hull_w = Math.round(s * 0.60);
    var hull_h = Math.round(s * 0.80);
    var tur_r  = Math.round(s * 0.20);
    var bar_w  = Math.round(s * 0.11);
    var bar_h  = Math.round(s * 0.34);

    // 궤도
    ctx.fillStyle = "#7B1010";
    ctx.fillRect(-half,          -trk_h / 2, trk_w,  trk_h);
    ctx.fillRect(half - trk_w,   -trk_h / 2, trk_w,  trk_h);

    // 차체
    ctx.fillStyle = "#B71C1C";
    ctx.fillRect(-hull_w / 2, -hull_h / 2, hull_w, hull_h);

    // 포탑
    ctx.fillStyle = "#C62828";
    ctx.beginPath();
    ctx.arc(0, -s * 0.06, tur_r, 0, Math.PI * 2);
    ctx.fill();

    // 포신 (위쪽)
    var tur_top = -s * 0.06 - tur_r;
    ctx.fillStyle = "#7B1010";
    ctx.fillRect(-bar_w / 2, tur_top - bar_h, bar_w, bar_h);

    ctx.restore();
}

// HUD: 목숨(탱크 아이콘) + 타이머 + 처치 수 표시
// (폐기) 맵 아래 40px 하단 스트립 — viewport 비율 변동 시 잘림 문제 + 광고 디버그바와 충돌
// 이제 PC / 모바일 모두 draw_hud_side 가 우측 레터박스에 세로로 표시
function draw_hud(ctx)
{
    return;   // 하단 스트립 그리기 비활성화 — 모든 환경에서 측면 HUD 사용

    var icon_size  = 28;
    var map_bottom = MAP_ROWS * TILE_SIZE;          // 720
    var strip_h    = 40;
    var base_y     = map_bottom + strip_h / 2;      // 740 — 스트립 수직 중앙
    var base_x     = 14;

    // (성능) HUD 배경 그라디언트 — 매 프레임 재생성하지 않고 한 번만 만들어 캐시
    if (!hud_strip_grad)
    {
        hud_strip_grad = ctx.createLinearGradient(0, map_bottom, 0, map_bottom + strip_h);
        hud_strip_grad.addColorStop(0, "rgba(20,28,46,0.92)");
        hud_strip_grad.addColorStop(1, "rgba(0,0,0,0.92)");
    }
    ctx.fillStyle = hud_strip_grad;
    ctx.fillRect(0, map_bottom, 960, strip_h);
    // 상단 황금 헤어라인 — 게임 영역과 분리
    ctx.strokeStyle = "rgba(201,162,39,0.55)";
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(0, map_bottom);
    ctx.lineTo(960, map_bottom);
    ctx.stroke();

    for (var i = 0; i < game_lives; i++)
    {
        draw_life_icon(ctx, base_x + i * (icon_size + 6) + icon_size / 2, base_y, icon_size);
    }

    if (game_lives <= 0)
    {
        ctx.font         = "28px Arial";
        ctx.fillStyle    = "#B71C1C";
        ctx.textAlign    = "left";
        ctx.textBaseline = "middle";
        ctx.fillText("✕", base_x, base_y);
    }

    // 하단 스트립 중앙 — 타이머 표시
    var secs      = Math.ceil(stage_time_left / 60);
    var mins      = Math.floor(secs / 60);
    var s_rem     = secs % 60;
    var time_str  = mins + ":" + (s_rem < 10 ? "0" : "") + s_rem;
    var cx_hud    = MAP_COLS * TILE_SIZE / 2;   // 480 — 수평 정중앙

    // 10초 이하: 깜빡임
    var show_tmr  = (secs > 10) || (global_frame % 20 < 12);
    if (show_tmr)
    {
        var tmr_color, tmr_glow;
        if      (secs <= 10) { tmr_color = "#FF1744"; tmr_glow = "rgba(255,23,68,0.9)"; }
        else if (secs <= 30) { tmr_color = "#FFB300"; tmr_glow = "rgba(255,180,0,0.7)"; }
        else                 { tmr_color = "#FFFFFF"; tmr_glow = "rgba(120,160,210,0.55)"; }

        // (개선) 타이머 가독성 — 글로우 + 검정 외곽으로 어떤 배경에서도 또렷하게
        ctx.save();
        ctx.font         = "bold 28px Arial Black, Arial";
        ctx.textAlign    = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor  = tmr_glow;
        ctx.shadowBlur   = 10;
        ctx.lineWidth    = 4;
        ctx.strokeStyle  = "rgba(0,0,0,0.85)";
        ctx.strokeText("⏱ " + time_str, cx_hud, base_y);
        ctx.shadowBlur   = 0;
        ctx.fillStyle    = tmr_color;
        ctx.fillText("⏱ " + time_str, cx_hud, base_y);
        ctx.restore();
    }

    // (개선) 적 탱크 아이콘 + 처치 수 — 타이머와 동일 패밀리, 외곽 강화
    var kill_icon_size = 28;
    var kill_x = MAP_COLS * TILE_SIZE - 8;
    ctx.save();
    ctx.font         = "bold 28px Arial Black, Arial";
    ctx.textAlign    = "right";
    ctx.textBaseline = "middle";
    ctx.lineWidth    = 4;
    ctx.strokeStyle  = "rgba(0,0,0,0.85)";
    ctx.strokeText(enemy_killed_count, kill_x, base_y);
    ctx.fillStyle    = "#FF5252";
    ctx.fillText(enemy_killed_count, kill_x, base_y);
    var kill_text_w  = ctx.measureText(enemy_killed_count).width;
    ctx.restore();
    draw_enemy_kill_icon(ctx, kill_x - kill_text_w - kill_icon_size * 0.6, base_y, kill_icon_size);
}

// (모바일 전용) 우측 레터박스에 세로 HUD 그리기 — canvas 좌표계 (world transform 외부에서 호출)
//   하단에 GD 광고 디버그 바가 떠도 가려지지 않고, 조이스틱/발사 버튼과 겹치지 않도록 상단~중단에 배치
function draw_hud_side(ctx)
{
    // 우측 레터박스 영역 — world 가 차지한 폭 우측의 빈 공간
    var world_w     = LOGICAL_W * world_scale;
    var right_x     = world_off_x + world_w;
    var letterbox_w = canvas.width - right_x;
    if (letterbox_w < 60) return;     // 레터박스가 너무 좁으면 표시 생략

    var cx = right_x + letterbox_w / 2;

    // 패널 배경 — STAGE 표시(상단) 와 발사 버튼(하단) 사이의 안전 영역
    var panel_top    = 130;
    var panel_bottom = 600;
    var panel_x      = right_x + 12;
    var panel_w      = letterbox_w - 24;
    var panel_h      = panel_bottom - panel_top;

    ctx.save();
    ctx.fillStyle = "rgba(8, 14, 28, 0.55)";
    ctx.strokeStyle = "rgba(201, 162, 39, 0.45)";
    ctx.lineWidth   = 2;
    var rad = 14;
    ctx.beginPath();
    ctx.moveTo(panel_x + rad, panel_top);
    ctx.lineTo(panel_x + panel_w - rad, panel_top);
    ctx.quadraticCurveTo(panel_x + panel_w, panel_top, panel_x + panel_w, panel_top + rad);
    ctx.lineTo(panel_x + panel_w, panel_top + panel_h - rad);
    ctx.quadraticCurveTo(panel_x + panel_w, panel_top + panel_h, panel_x + panel_w - rad, panel_top + panel_h);
    ctx.lineTo(panel_x + rad, panel_top + panel_h);
    ctx.quadraticCurveTo(panel_x, panel_top + panel_h, panel_x, panel_top + panel_h - rad);
    ctx.lineTo(panel_x, panel_top + rad);
    ctx.quadraticCurveTo(panel_x, panel_top, panel_x + rad, panel_top);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // ── 타이머 (큰 글자, 패널 상단) ─────────────────────
    var timer_y = panel_top + 80;
    var secs    = Math.ceil(stage_time_left / 60);
    var mins    = Math.floor(secs / 60);
    var s_rem   = secs % 60;
    var time_str = mins + ":" + (s_rem < 10 ? "0" : "") + s_rem;

    var show_tmr = (secs > 10) || (global_frame % 20 < 12);
    ctx.save();
    ctx.font = "bold 26px Arial Black, Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255, 200, 0, 0.7)";
    ctx.fillText("⏱ TIME", cx, panel_top + 36);
    ctx.restore();

    if (show_tmr)
    {
        var tmr_color, tmr_glow;
        if      (secs <= 10) { tmr_color = "#FF1744"; tmr_glow = "rgba(255,23,68,0.9)"; }
        else if (secs <= 30) { tmr_color = "#FFB300"; tmr_glow = "rgba(255,180,0,0.7)"; }
        else                 { tmr_color = "#FFFFFF"; tmr_glow = "rgba(120,160,210,0.55)"; }

        ctx.save();
        ctx.font         = "bold 64px Arial Black, Arial";
        ctx.textAlign    = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor  = tmr_glow;
        ctx.shadowBlur   = 18;
        ctx.lineWidth    = 6;
        ctx.strokeStyle  = "rgba(0,0,0,0.85)";
        ctx.strokeText(time_str, cx, timer_y);
        ctx.shadowBlur   = 0;
        ctx.fillStyle    = tmr_color;
        ctx.fillText(time_str, cx, timer_y);
        ctx.restore();
    }

    // ── 분리선 ───────────────────────────────────
    ctx.save();
    ctx.strokeStyle = "rgba(201, 162, 39, 0.35)";
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(panel_x + 18, timer_y + 60);
    ctx.lineTo(panel_x + panel_w - 18, timer_y + 60);
    ctx.stroke();
    ctx.restore();

    // ── 적 처치 수 (탱크 아이콘 + 숫자) ──────────────────
    var kill_label_y = timer_y + 100;
    var kill_y       = timer_y + 170;
    var kill_icon_size = 50;

    ctx.save();
    ctx.font = "bold 22px Arial Black, Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255, 100, 100, 0.7)";
    ctx.fillText("ENEMY", cx, kill_label_y);
    ctx.restore();

    // 탱크 아이콘 + 숫자 한 줄로
    ctx.save();
    ctx.font         = "bold 56px Arial Black, Arial";
    ctx.textAlign    = "left";
    ctx.textBaseline = "middle";
    var kill_str = String(enemy_killed_count);
    var kill_text_w  = ctx.measureText(kill_str).width;
    var total_w      = kill_icon_size + 12 + kill_text_w;
    var icon_cx      = cx - total_w / 2 + kill_icon_size / 2;
    var text_x       = icon_cx + kill_icon_size / 2 + 12;

    ctx.lineWidth    = 6;
    ctx.strokeStyle  = "rgba(0,0,0,0.85)";
    ctx.strokeText(kill_str, text_x, kill_y);
    ctx.fillStyle    = "#FF5252";
    ctx.fillText(kill_str, text_x, kill_y);
    ctx.restore();

    draw_enemy_kill_icon(ctx, icon_cx, kill_y, kill_icon_size);

    // ── 분리선 ───────────────────────────────────
    ctx.save();
    ctx.strokeStyle = "rgba(201, 162, 39, 0.35)";
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(panel_x + 18, kill_y + 55);
    ctx.lineTo(panel_x + panel_w - 18, kill_y + 55);
    ctx.stroke();
    ctx.restore();

    // ── 목숨(LIVES) — 패널 하단에 작은 아이콘 행 ────────
    var lives_label_y = kill_y + 85;
    var lives_y       = kill_y + 145;
    var life_icon_size = 36;

    ctx.save();
    ctx.font = "bold 22px Arial Black, Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(120, 200, 255, 0.75)";
    ctx.fillText("LIVES", cx, lives_label_y);
    ctx.restore();

    var draw_lives = Math.max(0, Math.min(game_lives, 5));
    var spacing    = 10;
    var lives_total_w = draw_lives * life_icon_size + (draw_lives - 1) * spacing;
    var lives_start_x = cx - lives_total_w / 2;
    for (var li = 0; li < draw_lives; li++)
    {
        draw_life_icon(ctx, lives_start_x + li * (life_icon_size + spacing) + life_icon_size / 2, lives_y, life_icon_size);
    }

    if (game_lives <= 0)
    {
        ctx.save();
        ctx.font         = "bold 44px Arial Black, Arial";
        ctx.textAlign    = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle    = "#B71C1C";
        ctx.fillText("✕", cx, lives_y);
        ctx.restore();
    }
}

// 보너스 팝업 텍스트 캔버스에 그리기
function draw_bonus_popups_canvas(ctx)
{
    for (var i = 0; i < bonus_popups.length; i++)
    {
        var p    = bonus_popups[i];
        var rise = (90 - p.timer) * 0.55;
        var alpha = Math.min(1.0, p.timer / 25);
        ctx.save();
        ctx.globalAlpha   = alpha;
        ctx.font          = "bold 22px Arial Black, Arial";
        ctx.textAlign     = "center";
        ctx.textBaseline  = "middle";
        ctx.strokeStyle   = "rgba(0,0,0,0.85)";
        ctx.lineWidth     = 4;
        ctx.strokeText(p.text, p.x, p.y - rise);
        ctx.fillStyle     = "#FFD700";
        ctx.fillText(p.text, p.x, p.y - rise);
        ctx.restore();
    }
}

// 타이틀 화면
function draw_title()
{
    var cw = canvas.width;
    var ch = canvas.height;
    var cx = cw / 2;

    // (변경) 배경 — bg1.png 일러스트로 교체. 타이틀 글자가 이미지에 박혀있으므로
    // 텍스트 타이틀(TANK / BATTLE) 및 주변 장식(격자/실루엣/장식선/코너)은 제거.
    // 이미지가 캔버스보다 작아도 비율 유지하며 가득 채우도록 cover 방식으로 그림.
    if (title_bg_img && title_bg_img.complete && title_bg_img.naturalWidth > 0)
    {
        var iw = title_bg_img.naturalWidth;
        var ih = title_bg_img.naturalHeight;
        var img_ratio    = iw / ih;
        var canvas_ratio = cw / ch;
        var dw, dh, dx, dy;
        if (img_ratio > canvas_ratio)
        {
            dh = ch;
            dw = ch * img_ratio;
            dx = (cw - dw) / 2;
            dy = 0;
        }
        else
        {
            dw = cw;
            dh = cw / img_ratio;
            dx = 0;
            dy = (ch - dh) / 2;
        }
        ctx.drawImage(title_bg_img, dx, dy, dw, dh);
    }
    else
    {
        // 이미지 로딩 전 폴백 — 단색 다크 배경
        ctx.fillStyle = "#0A0F1A";
        ctx.fillRect(0, 0, cw, ch);
    }

    // (추가) 게임 데모 프리뷰 — bg 위, START 버튼 위에 배치
    draw_title_preview(ctx);

    ctx.textAlign    = "center";
    ctx.textBaseline = "middle";

    // 시작 버튼 (하단 중앙) — 사인파로 천천히 깜빡임
    var btn_w  = 340;
    var btn_h  = 64;
    var btn_x  = cx - btn_w / 2;
    var btn_y  = ch - 130;

    // 0.0 ~ 1.0 사이를 천천히 오가는 깜빡임 값 (약 2초 주기)
    var blink  = (Math.sin(global_frame * 0.045) + 1) / 2;

    // 글로우 강도: blink에 따라 4 ~ 28 사이 변화
    var glow   = 4 + blink * 24;

    // 버튼 외곽 글로우
    ctx.shadowColor = "#FFD700";
    ctx.shadowBlur  = glow;
    ctx.fillStyle   = "#1A1A00";
    ctx.fillRect(btn_x - 2, btn_y - 2, btn_w + 4, btn_h + 4);
    ctx.shadowBlur  = 0;

    // 버튼 배경 — blink에 따라 살짝 밝아짐
    var btn_grad = ctx.createLinearGradient(cx, btn_y, cx, btn_y + btn_h);
    btn_grad.addColorStop(0, "rgba(" + Math.round(50 + blink * 30) + "," + Math.round(38 + blink * 20) + ",0,1)");
    btn_grad.addColorStop(1, "#1A1400");
    ctx.fillStyle = btn_grad;
    ctx.fillRect(btn_x, btn_y, btn_w, btn_h);

    // 버튼 테두리
    ctx.strokeStyle = "rgba(184,134,11," + (0.6 + blink * 0.4) + ")";
    ctx.lineWidth   = 2;
    ctx.strokeRect(btn_x, btn_y, btn_w, btn_h);

    // 버튼 상단 하이라이트
    ctx.fillStyle = "rgba(255,215,0," + (0.08 + blink * 0.12) + ")";
    ctx.fillRect(btn_x + 2, btn_y + 2, btn_w - 4, btn_h / 3);

    // 버튼 텍스트 — 글로우와 함께 밝기 변화
    ctx.shadowColor   = "#FFD700";
    ctx.shadowBlur    = glow * 1.2;
    ctx.font          = "bold 32px Arial";
    ctx.fillStyle     = "rgba(255," + Math.round(200 + blink * 55) + "," + Math.round(blink * 80) + ",1)";
    ctx.textAlign     = "center";
    ctx.textBaseline  = "middle";
    ctx.fillText("START", cx, btn_y + btn_h / 2);
    ctx.shadowBlur    = 0;

}

// 타이틀 전용 탱크 실루엣 (장식용)
function draw_title_tank_silhouette(ctx, s, flip)
{
    var half   = s / 2;
    var trk_w  = Math.round(s * 0.18);
    var trk_h  = Math.round(s * 0.96);
    var hull_w = Math.round(s * 0.60);
    var hull_h = Math.round(s * 0.80);
    var tur_r  = Math.round(s * 0.20);
    var bar_w  = Math.round(s * 0.11);
    var bar_h  = Math.round(s * 0.38);

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(-half,         -trk_h / 2, trk_w, trk_h);
    ctx.fillRect(half - trk_w,  -trk_h / 2, trk_w, trk_h);
    ctx.fillRect(-hull_w / 2,   -hull_h / 2, hull_w, hull_h);
    ctx.beginPath();
    ctx.arc(0, -s * 0.06, tur_r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-bar_w / 2, -s * 0.06 - tur_r - bar_h, bar_w, bar_h);
}

// UI 수치 갱신
function update_ui()
{
    document.getElementById("stage_val").textContent = game_stage;

    // 타이틀/선택/오버 화면에서는 UI 오버레이 숨김
    var overlay = document.getElementById("ui_overlay");
    var hide    = (game_state === STATE_TITLE   ||
                   game_state === STATE_SELECT  ||
                   game_state === STATE_GAMEOVER ||
                   game_state === STATE_WIN);
    overlay.style.display = hide ? "none" : "";

    // 일시정지 버튼은 PLAYING / PAUSED 일 때만 의미가 있음
    var pause_btn = document.getElementById("pause_btn");
    if (pause_btn)
    {
        var show_pause_btn = (game_state === STATE_PLAYING || game_state === STATE_PAUSED);
        pause_btn.style.display = show_pause_btn ? "flex" : "none";
    }
}

// 일시정지 팝업 텍스트(ON/OFF) 갱신
function refresh_pause_ui()
{
    var sfx_el = document.getElementById("pi_sfx");
    var bgm_el = document.getElementById("pi_bgm");
    if (sfx_el) sfx_el.textContent = is_sfx_on ? "ON" : "OFF";
    if (bgm_el) bgm_el.textContent = is_bgm_on ? "ON" : "OFF";

    // 메뉴 항목 OFF 시각 표시
    var items = document.querySelectorAll(".pause_item");
    for (var i = 0; i < items.length; i++)
    {
        var act = items[i].getAttribute("data-action");
        var off = (act === "sfx" && !is_sfx_on) || (act === "bgm" && !is_bgm_on);
        if (off) items[i].classList.add("off");
        else     items[i].classList.remove("off");

        // 키보드 포커스 시각 표시
        if (i === pause_focus) items[i].classList.add("focused");
        else                   items[i].classList.remove("focused");
    }
}

// 일시정지 시작
function enter_pause()
{
    if (game_state !== STATE_PLAYING) return;
    pre_pause_state = game_state;
    game_state      = STATE_PAUSED;
    bgm_stop();
    pause_focus     = 0;
    document.getElementById("pause_screen").classList.remove("hidden");
    refresh_pause_ui();
}

// 일시정지 해제
function exit_pause()
{
    if (game_state !== STATE_PAUSED) return;
    game_state = pre_pause_state;
    document.getElementById("pause_screen").classList.add("hidden");
    if (game_state === STATE_PLAYING && is_bgm_on) bgm_start();
}

// 일시정지 메뉴 항목 실행
function run_pause_action(action)
{
    if (action === "resume")
    {
        exit_pause();
    }
    else if (action === "sfx")
    {
        is_sfx_on = !is_sfx_on;
        save_audio_settings();
        refresh_pause_ui();
    }
    else if (action === "bgm")
    {
        is_bgm_on = !is_bgm_on;
        save_audio_settings();
        if (!is_bgm_on) bgm_stop();
        refresh_pause_ui();
    }
    else if (action === "home")
    {
        document.getElementById("pause_screen").classList.add("hidden");
        bgm_stop();
        game_state = STATE_TITLE;
        update_ui();
        hide_message();
    }
}

// 메시지 화면 표시
function show_message(icon, text, sub)
{
    var screen = document.getElementById("message_screen");
    document.getElementById("message_icon").textContent = icon;
    document.getElementById("message_text").textContent = text;
    document.getElementById("message_sub").textContent  = sub;
    screen.classList.remove("hidden");
}

// 메시지 화면 숨기기
function hide_message()
{
    document.getElementById("message_screen").classList.add("hidden");
}

// 제한 시간 초과 처리 — 스테이지 실패 (게임 오버)
function on_time_over()
{
    if (game_state !== STATE_PLAYING) return;
    bgm_stop();
    game_state = STATE_GAMEOVER;
    show_gameover_screen("⏰  TIME OVER");
}

// 아군 기지 전멸 콜백
function on_player_base_destroyed()
{
    if (player_base_destroyed) return;
    player_base_destroyed = true;
    on_game_over();
}

// 적 기지 전멸 콜백
function on_enemy_base_destroyed()
{
    if (enemy_base_destroyed) return;
    enemy_base_destroyed = true;
    on_stage_clear();
}

// 게임 오버
function on_game_over()
{
    if (game_state !== STATE_PLAYING) return;
    bgm_stop();
    game_state = STATE_GAMEOVER;
    show_gameover_screen("💀  GAME OVER");
}

// (추가) Game Over 팝업 표시 — Retry / Stage Select 버튼
function show_gameover_screen(title_text)
{
    hide_message();
    gameover_focus = 0;
    var screen = document.getElementById("gameover_screen");
    var title  = document.getElementById("gameover_title");
    if (title) title.textContent = title_text;
    if (screen) screen.classList.remove("hidden");
    refresh_gameover_ui();
}

function hide_gameover_screen()
{
    var screen = document.getElementById("gameover_screen");
    if (screen) screen.classList.add("hidden");
}

// 포커스 시각 표시 갱신
function refresh_gameover_ui()
{
    var items = document.querySelectorAll(".gameover_item");
    var idx = 0;
    for (var i = 0; i < items.length; i++)
    {
        var act = items[i].getAttribute("data-action");
        if (GAMEOVER_ITEMS.indexOf(act) === -1) continue;
        if (idx === gameover_focus) items[i].classList.add("focused");
        else                        items[i].classList.remove("focused");
        idx += 1;
    }
}

// Game Over 메뉴 액션 실행
function run_gameover_action(action)
{
    if (action === "retry")
    {
        hide_gameover_screen();

        // 1 스테이지는 광고 없이 즉시 재시작 (가이드 정책)
        if (game_stage <= 1)
        {
            begin_stage(game_stage);
            return;
        }

        // 2 스테이지 이상 — 보상형 광고 시청 후 재시작 (스킵해도 재시작은 진행)
        if (typeof GDSDK !== "undefined" && typeof GDSDK.showRewarded === "function")
        {
            var stage = game_stage;
            GDSDK.showRewarded(
                function() { begin_stage(stage); },
                function() { begin_stage(stage); }
            );
        }
        else
        {
            begin_stage(game_stage);
        }
    }
    else if (action === "continue")
    {
        // 보상형 광고 시청 완료시에만 부활 — 스킵 시 부활 없음
        if (typeof GDSDK !== "undefined" && typeof GDSDK.showRewarded === "function")
        {
            GDSDK.showRewarded(
                function()
                {
                    hide_gameover_screen();
                    do_continue();
                },
                function() { /* 스킵 — 게임오버 화면 유지 */ }
            );
        }
    }
    else if (action === "select")
    {
        hide_gameover_screen();
        select_stage = Math.min(max_cleared_stage + 1, MAX_STAGES);
        game_state   = STATE_SELECT;
        update_ui();
    }
}

// Game Over 키보드 입력 처리 (마우스는 DOM 핸들러)
function update_gameover()
{
    if (keys_pressed["ArrowUp"])
    {
        gameover_focus = (gameover_focus - 1 + GAMEOVER_ITEMS.length) % GAMEOVER_ITEMS.length;
        refresh_gameover_ui();
    }
    if (keys_pressed["ArrowDown"])
    {
        gameover_focus = (gameover_focus + 1) % GAMEOVER_ITEMS.length;
        refresh_gameover_ui();
    }
    if (keys_pressed["Space"] || keys_pressed["Enter"])
    {
        run_gameover_action(GAMEOVER_ITEMS[gameover_focus]);
    }
    if (keys_pressed["Escape"])
    {
        // ESC 는 Stage Select 로
        run_gameover_action("select");
    }
}

// 스테이지 클리어 — 클리어 기록 저장 후 다음 스테이지로
function on_stage_clear()
{
    if (game_state !== STATE_PLAYING) return;
    bgm_stop();

    if (game_stage > max_cleared_stage)
    {
        max_cleared_stage = game_stage;
        save_cleared_data();
    }

    if (game_stage >= MAX_STAGES)
    {
        game_state = STATE_WIN;
        show_message("🏆", "ALL CLEAR!", "▶ SPACE / ENTER");
    }
    else
    {
        game_state       = STATE_CLEAR;
        // (변경) 적 기지 폭발을 충분히 감상할 시간 확보 — 5.5초 (was 3.5초)
        next_stage_timer = 330;
        hide_message();
        init_clear_anim();
        // (추가) 적 기지 중심 좌표 저장 — update_clear_anim 에서 시차 폭발 spawn
        clear_base_x = (cur_enemy_base.col + 1) * TILE_SIZE;
        clear_base_y = (cur_enemy_base.row + 1) * TILE_SIZE;
    }
}

// ─── 스테이지 클리어 캔버스 애니메이션 ───────────────────────────────────────

// 클리어 애니메이션 초기화
function init_clear_anim()
{
    clear_particles  = [];
    clear_anim_frame = 0;
}

// 폭죽 한 발 생성
function spawn_clear_burst(bx, by)
{
    var count  = 32;
    var colors = ["#FFD700","#FF4081","#40C4FF","#69F0AE","#FF6D00","#E040FB","#FFFFFF","#FF1744"];
    for (var i = 0; i < count; i++)
    {
        var ang  = (Math.PI * 2 / count) * i + (Math.random() - 0.5) * 0.35;
        var spd  = 3 + Math.random() * 4;
        var col  = colors[Math.floor(Math.random() * colors.length)];
        clear_particles.push(
        {
            x:     bx,
            y:     by,
            vx:    Math.cos(ang) * spd,
            vy:    Math.sin(ang) * spd - 1.8,
            r:     2.5 + Math.random() * 3,
            life:  1.0,
            decay: 0.010 + Math.random() * 0.010,
            col:   col,
            trail: []
        });
    }
}

// 클리어 파티클 업데이트 (매 프레임 호출)
function update_clear_anim()
{
    clear_anim_frame += 1;

    // (추가) 적 기지 주변에 시차 폭발 spawn — 60프레임 동안 8발
    for (var bi = 0; bi < BASE_BURST_LIST.length; bi++)
    {
        var be = BASE_BURST_LIST[bi];
        if (clear_anim_frame === be.f)
        {
            spawn_explosion(clear_base_x + be.dx, clear_base_y + be.dy, "big");
        }
    }

    // 폭죽 발사 타이밍 (6회)
    // (변경) 폭죽 발사 — 기지 폭발 감상 구간(80f) 이후로 모두 늦춤
    var burst_frames = [88, 110, 135, 160, 190, 220];
    var bx_list      = [180, 750, 480, 260, 680, 480];
    var by_list      = [160, 120, 90,  200, 180, 140];
    for (var bi = 0; bi < burst_frames.length; bi++)
    {
        if (clear_anim_frame === burst_frames[bi])
        {
            spawn_clear_burst(bx_list[bi], by_list[bi]);
        }
    }

    // 파티클 물리
    for (var i = clear_particles.length - 1; i >= 0; i--)
    {
        var p = clear_particles[i];
        // 궤적 저장 (최대 5개)
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 5) p.trail.shift();
        p.x    += p.vx;
        p.y    += p.vy;
        p.vy   += 0.10;
        p.vx   *= 0.97;
        p.life -= p.decay;
        if (p.life <= 0) clear_particles.splice(i, 1);
    }
}

// 클리어 오버레이 렌더
function draw_stage_clear_anim(ctx)
{
    var cw = canvas.width;
    var ch = canvas.height;
    var cx = cw / 2;
    var f  = clear_anim_frame;

    // (변경) 어두운 배경 — 적 기지 폭발 감상 구간(0~80f)에는 약하게 유지해 폭발이 보이도록
    var overlay_a;
    if (f < BASE_BURST_HOLD_FRAMES)
    {
        overlay_a = Math.min(0.25, f * 0.0035);
    }
    else
    {
        overlay_a = Math.min(0.68, 0.25 + (f - BASE_BURST_HOLD_FRAMES) * 0.020);
    }
    ctx.fillStyle = "rgba(0,5,20," + overlay_a + ")";
    ctx.fillRect(0, 0, cw, ch);

    // 화면 플래시 (첫 15프레임)
    if (f < 15)
    {
        ctx.fillStyle = "rgba(255,255,220," + ((15 - f) / 15 * 0.5) + ")";
        ctx.fillRect(0, 0, cw, ch);
    }

    // 폭죽 파티클 + 궤적
    for (var i = 0; i < clear_particles.length; i++)
    {
        var p = clear_particles[i];
        // 궤적 선
        if (p.trail.length >= 2)
        {
            ctx.save();
            ctx.strokeStyle = p.col;
            ctx.lineWidth   = p.r * 0.6;
            ctx.globalAlpha = p.life * 0.4;
            ctx.beginPath();
            ctx.moveTo(p.trail[0].x, p.trail[0].y);
            for (var ti = 1; ti < p.trail.length; ti++)
            {
                ctx.lineTo(p.trail[ti].x, p.trail[ti].y);
            }
            ctx.stroke();
            ctx.restore();
        }
        // 파티클 본체
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle   = p.col;
        ctx.shadowColor = p.col;
        ctx.shadowBlur  = 6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.5, p.r * p.life), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // (변경) 텍스트 등장 — 적 기지 폭발 감상 구간 후 등장 (BASE_BURST_HOLD_FRAMES 만큼 지연)
    var ft = f - BASE_BURST_HOLD_FRAMES;
    var text_scale;
    if      (ft < 12) { text_scale = 0; }
    else if (ft < 32) { text_scale = (ft - 12) / 20; }
    else if (ft < 42) { text_scale = 1 + (1 - (ft - 32) / 10) * 0.18; }
    else              { text_scale = 1; }

    if (text_scale > 0.02)
    {
        var ty = ch / 2 - 20;

        ctx.save();
        ctx.translate(cx, ty);
        ctx.scale(text_scale, text_scale);
        ctx.textAlign    = "center";
        ctx.textBaseline = "middle";

        // "STAGE X" 위쪽 줄
        var glow1 = 10 + Math.sin(f * 0.10) * 5;
        ctx.shadowColor = "#40C4FF";
        ctx.shadowBlur  = glow1;
        ctx.font        = "bold 40px Arial Black, Arial";
        ctx.fillStyle   = "#E3F2FD";
        ctx.fillText("STAGE  " + game_stage, 0, -54);

        // 수평 구분선
        ctx.strokeStyle = "rgba(255,215,0,0.55)";
        ctx.lineWidth   = 2;
        ctx.beginPath();
        ctx.moveTo(-180, -28); ctx.lineTo(180, -28);
        ctx.stroke();

        // "CLEAR!" 큰 글자 — 황금 그라디언트
        var glow2  = 14 + Math.sin(f * 0.13 + 1) * 8;
        var cg     = ctx.createLinearGradient(-220, -22, 220, 22);
        cg.addColorStop(0,   "#FFD700");
        cg.addColorStop(0.3, "#FFFDE7");
        cg.addColorStop(0.6, "#FFD700");
        cg.addColorStop(1,   "#F9A825");
        ctx.shadowColor = "#FFD700";
        ctx.shadowBlur  = glow2;
        ctx.font        = "bold 92px Arial Black, Arial";
        ctx.fillStyle   = cg;
        ctx.fillText("CLEAR!", 0, 30);

        // 텍스트 테두리
        ctx.shadowBlur  = 0;
        ctx.strokeStyle = "rgba(255,255,255,0.25)";
        ctx.lineWidth   = 2;
        ctx.strokeText("CLEAR!", 0, 30);

        ctx.restore();
    }

    // (변경) 별 반짝임 — 기지 폭발 끝난 뒤 등장
    if (f > BASE_BURST_HOLD_FRAMES + 40)
    {
        var fs        = f - BASE_BURST_HOLD_FRAMES;
        var star_count = 8;
        for (var si = 0; si < star_count; si++)
        {
            var sa   = (Math.PI * 2 / star_count) * si + fs * 0.018;
            var sdist = 220 + Math.sin(fs * 0.04 + si) * 18;
            var sx2  = cx + Math.cos(sa) * sdist;
            var sy2  = ch / 2 - 20 + Math.sin(sa) * sdist * 0.38;
            var ss   = 4 + Math.sin(fs * 0.09 + si * 1.3) * 2;
            var sa2  = 0.5 + (Math.sin(fs * 0.09 + si) + 1) * 0.5;
            ctx.save();
            ctx.globalAlpha = sa2 * Math.min(1, (fs - 40) / 20);
            ctx.fillStyle   = "#FFD700";
            ctx.shadowColor = "#FFD700";
            ctx.shadowBlur  = 8;
            ctx.beginPath();
            ctx.arc(sx2, sy2, ss, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    // (변경) 하단 조작 안내 — 기지 폭발 + 텍스트 등장 후
    if (f > BASE_BURST_HOLD_FRAMES + 90)
    {
        var fh = f - BASE_BURST_HOLD_FRAMES;
        var hint_a = Math.min(1, (fh - 90) / 25) * (0.45 + Math.sin(fh * 0.09) * 0.45);
        ctx.save();
        ctx.globalAlpha  = hint_a;
        ctx.font         = "bold 26px Arial";
        ctx.fillStyle    = "#90CAF9";
        ctx.textAlign    = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("▶  SPACE  /  ENTER", cx, ch / 2 + 80);
        ctx.restore();
    }
}

// 페이지 로드 시
window.onload = function()
{
    game_state = STATE_TITLE;
    document.getElementById("ui_overlay").style.display = "none";
    canvas     = document.getElementById("game_canvas");
    ctx        = canvas.getContext("2d");

    load_cleared_data();
    load_audio_settings();
    init_tank_images();
    init_brick_image();
    init_bullet_image();
    init_eagle_image();
    init_title_bg_image();
    init_game_bg_image();
    init_input();
    init_map(0);
    init_player();
    init_enemies(0);
    init_moving_walls(0);

    bind_pause_dom();

    update_ui();
    raf_id = requestAnimationFrame(game_loop);
};

// Pause DOM 요소 이벤트 바인딩 (마우스 / 터치)
function bind_pause_dom()
{
    var btn = document.getElementById("pause_btn");
    if (btn)
    {
        btn.addEventListener("click", function(e)
        {
            e.stopPropagation();
            if (game_state === STATE_PLAYING) enter_pause();
            else if (game_state === STATE_PAUSED) exit_pause();
        });
    }

    var items = document.querySelectorAll(".pause_item");
    var i;
    for (i = 0; i < items.length; i++)
    {
        (function(idx, el)
        {
            el.addEventListener("click", function(e)
            {
                e.stopPropagation();
                pause_focus = idx;
                run_pause_action(el.getAttribute("data-action"));
            });
            el.addEventListener("mouseenter", function()
            {
                pause_focus = idx;
                refresh_pause_ui();
            });
        })(i, items[i]);
    }

    // 일시정지 오버레이 빈 공간 클릭은 차단 (배경 클릭으로 닫지 않음)
    var ps = document.getElementById("pause_screen");
    if (ps) ps.addEventListener("click", function(e) { e.stopPropagation(); });

    // (추가) Game Over 메뉴 버튼 바인딩
    var go_items = document.querySelectorAll(".gameover_item");
    for (var gi = 0; gi < go_items.length; gi++)
    {
        (function(idx, el)
        {
            var act = el.getAttribute("data-action");
            // GAMEOVER_ITEMS 에 포함된 액션만 활성 (주석 처리된 continue 등은 자동 비활성)
            var item_idx = GAMEOVER_ITEMS.indexOf(act);
            el.addEventListener("click", function(e)
            {
                e.stopPropagation();
                if (item_idx >= 0) gameover_focus = item_idx;
                run_gameover_action(act);
            });
            el.addEventListener("mouseenter", function()
            {
                if (item_idx >= 0)
                {
                    gameover_focus = item_idx;
                    refresh_gameover_ui();
                }
            });
        })(gi, go_items[gi]);
    }
    // Game Over 오버레이 빈 공간 클릭 차단
    var gs = document.getElementById("gameover_screen");
    if (gs) gs.addEventListener("click", function(e) { e.stopPropagation(); });

    // 메시지 화면(WIN / CLEAR) — 클릭/탭으로 다음 진행
    // (변경) GAMEOVER 는 별도 gameover_screen 팝업이 처리하므로 여기서는 제외
    var ms = document.getElementById("message_screen");
    if (ms)
    {
        var dismiss_msg = function(e)
        {
            e.stopPropagation();
            if (game_state === STATE_WIN)
            {
                select_stage = Math.min(max_cleared_stage + 1, MAX_STAGES);
                game_state   = STATE_SELECT;
                hide_message();
                update_ui();
            }
            else if (game_state === STATE_CLEAR)
            {
                next_stage_timer = 0;
            }
        };
        ms.addEventListener("click", dismiss_msg);
        ms.addEventListener("touchend", dismiss_msg);
    }
}
