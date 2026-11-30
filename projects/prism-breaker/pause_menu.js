// ============================================================
// PAUSE_MENU — ESC 일시정지 메뉴 (Resume / Sound / Main Menu)
// Canvas 기반 | 키보드 + 마우스 지원
// ============================================================

var pause_menu = {
    selected:   0,
    visible:    false,
    BTN_COUNT:  3,
    hover_idx:  -1,

    // 버튼 데이터
    btns: [
        { label: "Resume",    color: "#00ff88", glow: "rgba(0,255,136,0.4)", bg: "rgba(0,255,136,0.1)" },
        { label: "Sound: ON", color: "#44bbff", glow: "rgba(68,187,255,0.4)", bg: "rgba(68,187,255,0.1)" },
        { label: "Main Menu", color: "#ff6666", glow: "rgba(255,102,102,0.4)", bg: "rgba(255,102,102,0.1)" }
    ],

    // 버튼 위치 (draw 시 계산)
    btn_rects: [],

    // 사운드 상태
    sound_on: true
};

// 버튼 위치 계산 (모바일은 더 큰 박스 + 큰 버튼)
var PM_BTN_W, PM_BTN_H, PM_BTN_GAP, PM_BOX_W, PM_BOX_H;
if (typeof IS_MOBILE !== 'undefined' && IS_MOBILE)
{
    PM_BTN_W   = 600;
    PM_BTN_H   = 100;
    PM_BTN_GAP = 28;
    PM_BOX_W   = 800;
    PM_BOX_H   = 660;
}
else
{
    PM_BTN_W   = 300;
    PM_BTN_H   = 56;
    PM_BTN_GAP = 16;
    PM_BOX_W   = 420;
    PM_BOX_H   = 380;
}
var PM_BOX_X = Math.floor((CW - PM_BOX_W) / 2);
var PM_BOX_Y = Math.floor((CH - PM_BOX_H) / 2);

(function()
{
    var start_y = (typeof IS_MOBILE !== 'undefined' && IS_MOBILE) ? PM_BOX_Y + 220 : PM_BOX_Y + 120;
    var bx = Math.floor((CW - PM_BTN_W) / 2);
    var cy = start_y;

    // 0: Resume
    pause_menu.btn_rects.push({ x: bx, y: cy, w: PM_BTN_W, h: PM_BTN_H });
    cy += PM_BTN_H + PM_BTN_GAP;

    // 1: Sound
    pause_menu.btn_rects.push({ x: bx, y: cy, w: PM_BTN_W, h: PM_BTN_H });
    cy += PM_BTN_H + PM_BTN_GAP;

    // 2: Main Menu
    pause_menu.btn_rects.push({ x: bx, y: cy, w: PM_BTN_W, h: PM_BTN_H });
})();

// ============================================================
// 표시 / 숨기기
// ============================================================
pause_menu.show = function()
{
    if (gs.phase !== "aiming" && gs.phase !== "shooting") { return; }
    pause_menu.visible = true;
    pause_menu.selected = 0;
    pause_menu.hover_idx = -1;
    gs.paused = true;
    pause_menu.update_sound_label();
};

pause_menu.hide = function()
{
    pause_menu.visible = false;
    gs.paused = false;
};

pause_menu.update_sound_label = function()
{
    pause_menu.btns[1].label = "Sound: " + (pause_menu.sound_on ? "ON" : "OFF");
};

// ============================================================
// 선택 실행
// ============================================================
pause_menu.confirm = function()
{
    var sel = pause_menu.selected;

    if (sel === 0)
    {
        // Resume
        pause_menu.hide();
    }
    else if (sel === 1)
    {
        // Sound toggle
        pause_menu.sound_on = !pause_menu.sound_on;
        if (master_gain)
        {
            master_gain.gain.value = pause_menu.sound_on ? 0.65 : 0;
        }
        pause_menu.update_sound_label();
    }
    else if (sel === 2)
    {
        // Main Menu
        exit_to_menu();
    }
};

// ============================================================
// 그리기
// ============================================================
pause_menu.draw = function()
{
    if (!pause_menu.visible) { return; }

    // 어두운 오버레이
    ctx.fillStyle = "rgba(0,0,10,0.75)";
    ctx.fillRect(0, 0, CW, CH);

    // 팝업 박스
    ctx.save();
    ctx.shadowColor = "rgba(0,200,255,0.15)";
    ctx.shadowBlur = 40;
    ctx.fillStyle = "rgba(6,10,24,0.96)";
    round_rect(ctx, PM_BOX_X, PM_BOX_Y, PM_BOX_W, PM_BOX_H, 20);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,200,255,0.3)";
    ctx.lineWidth = 2;
    round_rect(ctx, PM_BOX_X, PM_BOX_Y, PM_BOX_W, PM_BOX_H, 20);
    ctx.stroke();
    ctx.restore();

    // 타이틀
    var pm_title_fs = (typeof IS_MOBILE !== 'undefined' && IS_MOBILE) ? 80 : 48;
    var pm_title_y  = (typeof IS_MOBILE !== 'undefined' && IS_MOBILE) ? PM_BOX_Y + 100 : PM_BOX_Y + 60;
    ctx.save();
    ctx.shadowColor = "rgba(255,255,255,0.3)";
    ctx.shadowBlur = 15;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold " + pm_title_fs + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PAUSED", CW / 2, pm_title_y);
    ctx.restore();

    // 버튼들
    var i;
    for (i = 0; i < pause_menu.BTN_COUNT; i++)
    {
        var btn = pause_menu.btns[i];
        var rect = pause_menu.btn_rects[i];
        var is_sel = (i === pause_menu.selected || i === pause_menu.hover_idx);
        var rad = 14;

        // 버튼 배경
        ctx.save();
        if (is_sel)
        {
            ctx.shadowColor = btn.glow;
            ctx.shadowBlur = 20;
            ctx.fillStyle = btn.bg;
        }
        else
        {
            ctx.fillStyle = "rgba(255,255,255,0.05)";
        }
        round_rect(ctx, rect.x, rect.y, rect.w, rect.h, rad);
        ctx.fill();

        // 테두리
        ctx.strokeStyle = is_sel ? btn.color : "rgba(255,255,255,0.15)";
        ctx.lineWidth = 2;
        round_rect(ctx, rect.x, rect.y, rect.w, rect.h, rad);
        ctx.stroke();
        ctx.restore();

        // 텍스트
        var pm_btn_fs = (typeof IS_MOBILE !== 'undefined' && IS_MOBILE) ? 42 : 24;
        ctx.fillStyle = is_sel ? btn.color : "rgba(255,255,255,0.5)";
        ctx.font = "bold " + pm_btn_fs + "px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(btn.label, rect.x + rect.w / 2, rect.y + rect.h / 2);
    }
};

// ============================================================
// 키보드 입력
// ============================================================
pause_menu.on_key = function(e)
{
    if (!pause_menu.visible) { return false; }

    var k = e.keyCode;

    if (k === 27 || k === 8)
    {
        // ESC — Resume
        e.preventDefault();
        pause_menu.confirm();
        pause_menu.selected = 0;
        return true;
    }

    if (k === 38 || k === 37)
    {
        // Up
        e.preventDefault();
        pause_menu.selected--;
        if (pause_menu.selected < 0) { pause_menu.selected = pause_menu.BTN_COUNT - 1; }
        return true;
    }

    if (k === 40 || k === 39)
    {
        // Down
        e.preventDefault();
        pause_menu.selected++;
        if (pause_menu.selected >= pause_menu.BTN_COUNT) { pause_menu.selected = 0; }
        return true;
    }

    if (k === 13 || k === 32)
    {
        e.preventDefault();
        pause_menu.confirm();
        return true;
    }

    return true; // 다른 키 입력도 차단
};

// ============================================================
// 마우스 입력
// ============================================================
pause_menu.on_mousemove = function(e)
{
    if (!pause_menu.visible) { return; }
    var rect = canvas.getBoundingClientRect();
    var mx = (e.clientX - rect.left) * (CW / rect.width);
    var my = (e.clientY - rect.top) * (CH / rect.height);

    pause_menu.hover_idx = -1;
    var i;
    for (i = 0; i < pause_menu.BTN_COUNT; i++)
    {
        var r = pause_menu.btn_rects[i];
        if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h)
        {
            pause_menu.hover_idx = i;
            pause_menu.selected = i;
            canvas.style.cursor = "pointer";
            return;
        }
    }
    canvas.style.cursor = "default";
};

pause_menu.on_click = function(e)
{
    if (!pause_menu.visible) { return; }
    var rect = canvas.getBoundingClientRect();
    var mx = (e.clientX - rect.left) * (CW / rect.width);
    var my = (e.clientY - rect.top) * (CH / rect.height);

    var i;
    for (i = 0; i < pause_menu.BTN_COUNT; i++)
    {
        var r = pause_menu.btn_rects[i];
        if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h)
        {
            pause_menu.selected = i;
            pause_menu.confirm();
            return;
        }
    }
};

canvas.addEventListener("mousemove", pause_menu.on_mousemove);
canvas.addEventListener("click", pause_menu.on_click);

// ============================================================
// 전역 함수
// ============================================================
function show_pause()
{
    pause_menu.show();
}

function hide_pause()
{
    pause_menu.visible = false;
    gs.paused = false;
}

function exit_to_menu()
{
    pause_menu.hide();
    if (typeof bgm_stop === "function") { bgm_stop(); }
    gs.score = 0;
    gs.display_score = 0;
    gs.stage = 1;
    gs.ball_count = 1;
    gs.balls = [];
    gs.bricks = [];
    gs.items = [];
    gs.boss = null;
    gs.particles = [];
    gs.popups = [];
    gs.combo = 0;
    gs.combo_timer = 0;
    gs.phase = "title";
    gs.blink = 0;
    if (typeof dpad !== "undefined") { dpad.set_enabled(false); }
    if (typeof menu !== "undefined") { menu.demo_inited = false; }
    if (typeof menu_transition_ts !== "undefined") { menu_transition_ts = Date.now(); }
}
