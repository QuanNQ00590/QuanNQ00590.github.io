// ============================================================
// D-PAD — 터치/마우스 조준 컨트롤러 (캔버스 기반)
// 좌/우 방향키 + 발사 버튼
// ============================================================

var dpad = {
    enabled:    false,
    pressing:   null,       // "left" | "right" | "shoot" | null

    // 레이아웃 (우하단)
    SIZE:       180,
    BTN_SIZE:   60,
    SHOOT_SIZE: 70,

    // 위치 (PF 좌측에 배치)
    base_x:     0,
    base_y:     0,

    // 버튼 영역
    left_rect:  { x: 0, y: 0, w: 60, h: 60 },
    right_rect: { x: 0, y: 0, w: 60, h: 60 },
    shoot_rect: { x: 0, y: 0, w: 70, h: 70 },
    pause_rect: { x: 0, y: 0, w: 50, h: 50 },

    // 시각 피드백
    flash_left:  0,
    flash_right: 0,
    flash_shoot: 0,

    alpha: 0.6
};

// 위치 계산
(function()
{
    var is_touch = (typeof APP !== 'undefined' && APP.is_touch);

    if (is_touch)
    {
        // 모바일 세로(1080×1920): PF 아래 ~440px 영역에 컨트롤
        // PF_BOTTOM = 1480, CH = 1920 → 440px 세로 영역
        dpad.BTN_SIZE   = 160;
        dpad.SHOOT_SIZE = 200;

        var ctrl_cy = (PF_BOTTOM + CH) / 2;     // = 1700
        var btn_h   = dpad.BTN_SIZE;
        var sht_h   = dpad.SHOOT_SIZE;

        // SHOOT 중앙, 좌/우 버튼 양옆
        var shoot_cx = CW / 2;
        dpad.shoot_rect = { x: shoot_cx - sht_h / 2, y: ctrl_cy - sht_h / 2, w: sht_h, h: sht_h };

        // 좌/우 버튼: SHOOT 양옆에 간격 두고 배치
        var gap = 80;
        dpad.left_rect  = { x: shoot_cx - sht_h / 2 - gap - btn_h, y: ctrl_cy - btn_h / 2, w: btn_h, h: btn_h };
        dpad.right_rect = { x: shoot_cx + sht_h / 2 + gap,         y: ctrl_cy - btn_h / 2, w: btn_h, h: btn_h };

        // Pause 버튼: 우측 상단 모서리 (HUD 140px 영역 내)
        var pause_size = 90;
        dpad.pause_rect = { x: CW - pause_size - 24, y: 24, w: pause_size, h: pause_size };

        dpad.base_x = shoot_cx;
        dpad.base_y = ctrl_cy;
        dpad.alpha  = 0.85;
    }
    else
    {
        // 데스크톱: 좌측 게임 외 영역 (기존 레이아웃)
        var cx = PF_X / 2;
        var cy = PF_BOTTOM - 80;

        dpad.base_x = cx;
        dpad.base_y = cy;

        dpad.left_rect  = { x: cx - 75, y: cy - 30, w: dpad.BTN_SIZE, h: dpad.BTN_SIZE };
        dpad.right_rect = { x: cx + 15,  y: cy - 30, w: dpad.BTN_SIZE, h: dpad.BTN_SIZE };
        dpad.shoot_rect = { x: cx - 35,  y: cy - 110, w: dpad.SHOOT_SIZE, h: dpad.SHOOT_SIZE };
        var pause_cx = 100;
        dpad.pause_rect = { x: pause_cx - 30, y: cy - 30, w: dpad.BTN_SIZE, h: dpad.BTN_SIZE };
    }
})();

// ============================================================
// 활성/비활성
// ============================================================
dpad.set_enabled = function(val)
{
    dpad.enabled = val;
    if (!val) { dpad.pressing = null; }
};

// ============================================================
// 그리기
// ============================================================
dpad.draw = function()
{
    if (!dpad.enabled) { return; }

    // Pause 버튼은 aiming/shooting 중 항상 표시 (paused 상태에서도)
    if (gs.phase === "aiming" || gs.phase === "shooting")
    {
        ctx.save();
        ctx.globalAlpha = dpad.alpha;
        dpad_draw_pause_btn();
        ctx.restore();
    }

    if (gs.phase !== "aiming" || gs.paused) { return; }

    ctx.save();
    ctx.globalAlpha = dpad.alpha;

    // 좌 버튼
    dpad_draw_btn(dpad.left_rect, "\u25C0", dpad.pressing === "left" || dpad.flash_left > 0);

    // 우 버튼
    dpad_draw_btn(dpad.right_rect, "\u25B6", dpad.pressing === "right" || dpad.flash_right > 0);

    // 발사 버튼
    dpad_draw_shoot_btn();

    ctx.restore();

    // 플래시 감소
    if (dpad.flash_left > 0) { dpad.flash_left--; }
    if (dpad.flash_right > 0) { dpad.flash_right--; }
    if (dpad.flash_shoot > 0) { dpad.flash_shoot--; }
};

function dpad_draw_btn(rect, arrow, active)
{
    var rad = Math.max(12, rect.w * 0.18);

    ctx.save();
    if (active)
    {
        ctx.shadowColor = "rgba(0,200,255,0.4)";
        ctx.shadowBlur = 15;
        ctx.fillStyle = "rgba(0,200,255,0.25)";
    }
    else
    {
        ctx.fillStyle = "rgba(10,20,40,0.7)";
    }
    round_rect(ctx, rect.x, rect.y, rect.w, rect.h, rad);
    ctx.fill();

    ctx.strokeStyle = active ? "rgba(0,200,255,0.7)" : "rgba(100,140,200,0.4)";
    ctx.lineWidth = 2;
    round_rect(ctx, rect.x, rect.y, rect.w, rect.h, rad);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = active ? "#00ddff" : "rgba(180,210,240,0.85)";
    var fs = Math.floor(rect.w * 0.45);
    ctx.font = "bold " + fs + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(arrow, rect.x + rect.w / 2, rect.y + rect.h / 2);
}

function dpad_draw_shoot_btn()
{
    var rect = dpad.shoot_rect;
    var active = dpad.pressing === "shoot" || dpad.flash_shoot > 0;
    var rad = rect.w / 2;
    var cx = rect.x + rect.w / 2;
    var cy = rect.y + rect.h / 2;

    ctx.save();
    if (active)
    {
        ctx.shadowColor = "rgba(0,255,136,0.5)";
        ctx.shadowBlur = 20;
        ctx.fillStyle = "rgba(0,255,136,0.2)";
    }
    else
    {
        ctx.fillStyle = "rgba(10,20,40,0.6)";
    }
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = active ? "rgba(0,255,136,0.6)" : "rgba(0,255,136,0.3)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = active ? "#00ff88" : "rgba(0,255,136,0.85)";
    var fs = Math.max(16, Math.floor(rect.w * 0.22));
    ctx.font = "bold " + fs + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SHOOT", cx, cy);
}

function dpad_draw_pause_btn()
{
    var rect = dpad.pause_rect;
    var rad = Math.max(12, rect.w * 0.18);

    ctx.save();
    ctx.fillStyle = "rgba(10,20,40,0.7)";
    round_rect(ctx, rect.x, rect.y, rect.w, rect.h, rad);
    ctx.fill();

    ctx.strokeStyle = "rgba(255,200,80,0.4)";
    ctx.lineWidth = 2;
    round_rect(ctx, rect.x, rect.y, rect.w, rect.h, rad);
    ctx.stroke();
    ctx.restore();

    // Pause 아이콘 (두 줄 바, 버튼 크기에 비례)
    var cx = rect.x + rect.w / 2;
    var cy = rect.y + rect.h / 2;
    var bar_w = Math.max(6, rect.w * 0.10);
    var bar_h = Math.max(20, rect.w * 0.40);
    var gap   = Math.max(4, rect.w * 0.08);

    ctx.fillStyle = "rgba(255,200,80,0.85)";
    ctx.fillRect(cx - gap - bar_w, cy - bar_h / 2, bar_w, bar_h);
    ctx.fillRect(cx + gap, cy - bar_h / 2, bar_w, bar_h);
}

// ============================================================
// 마우스/터치 입력
// ============================================================
function dpad_get_pos(e)
{
    var rect = canvas.getBoundingClientRect();
    return {
        x: (e.clientX - rect.left) * (CW / rect.width),
        y: (e.clientY - rect.top) * (CH / rect.height)
    };
}

function dpad_hit(pos, r)
{
    return pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h;
}

function dpad_hit_circle(pos, rect)
{
    var cx = rect.x + rect.w / 2;
    var cy = rect.y + rect.h / 2;
    var dx = pos.x - cx;
    var dy = pos.y - cy;
    return (dx * dx + dy * dy) <= (rect.w / 2) * (rect.w / 2);
}

function dpad_on_mousedown(e)
{
    if (!dpad.enabled) { return; }

    var pos = dpad_get_pos(e);

    // Pause 버튼 — aiming/shooting 중 항상 반응
    if ((gs.phase === "aiming" || gs.phase === "shooting") && !gs.paused)
    {
        if (dpad_hit(pos, dpad.pause_rect))
        {
            if (typeof pause_menu !== "undefined") { pause_menu.show(); }
            e.preventDefault();
            return;
        }
    }

    if (gs.phase !== "aiming" || gs.paused) { return; }

    if (dpad_hit(pos, dpad.left_rect))
    {
        dpad.pressing = "left";
        e.preventDefault();
    }
    else if (dpad_hit(pos, dpad.right_rect))
    {
        dpad.pressing = "right";
        e.preventDefault();
    }
    else if (dpad_hit_circle(pos, dpad.shoot_rect))
    {
        dpad.pressing = "shoot";
        dpad.flash_shoot = 8;
        // 발사 실행
        if (gs.phase === "aiming" && !gs.paused)
        {
            start_shooting();
        }
        e.preventDefault();
    }
}

function dpad_on_mouseup(e)
{
    if (!dpad.enabled) { return; }
    dpad.pressing = null;
}

// 멀티터치 추적: identifier → button name ("left"|"right"|"shoot")
dpad._touch_map = {};

function dpad_on_touchstart(e)
{
    if (!dpad.enabled) { return; }

    // changedTouches: 이번 이벤트에서 새로 추가된 손가락만 처리
    var i;
    for (i = 0; i < e.changedTouches.length; i++)
    {
        var t = e.changedTouches[i];
        var fake_e = { clientX: t.clientX, clientY: t.clientY, preventDefault: function() { e.preventDefault(); } };

        // pause 버튼은 phase 무관하게 처리
        var pos = dpad_get_pos(fake_e);
        if ((gs.phase === "aiming" || gs.phase === "shooting") && !gs.paused && dpad_hit(pos, dpad.pause_rect))
        {
            if (typeof pause_menu !== "undefined") { pause_menu.show(); }
            e.preventDefault();
            continue;
        }

        if (gs.phase !== "aiming" || gs.paused) { continue; }

        var btn = null;
        if      (dpad_hit(pos, dpad.left_rect))        { btn = "left"; }
        else if (dpad_hit(pos, dpad.right_rect))       { btn = "right"; }
        else if (dpad_hit_circle(pos, dpad.shoot_rect)) { btn = "shoot"; }

        if (btn)
        {
            dpad._touch_map[t.identifier] = btn;
            e.preventDefault();
            if (btn === "shoot")
            {
                dpad.flash_shoot = 8;
                dpad.pressing = "shoot";
                if (gs.phase === "aiming" && !gs.paused) { start_shooting(); }
            }
            else
            {
                dpad.pressing = btn;
            }
        }
    }
}

function dpad_on_touchend(e)
{
    var i;
    for (i = 0; i < e.changedTouches.length; i++)
    {
        var t = e.changedTouches[i];
        var btn = dpad._touch_map[t.identifier];
        if (btn)
        {
            delete dpad._touch_map[t.identifier];
            if (dpad.pressing === btn)
            {
                // 다른 손가락이 같은 버튼 누르고 있는지 확인
                var still = false;
                var k;
                for (k in dpad._touch_map)
                {
                    if (dpad._touch_map[k] === btn) { still = true; break; }
                }
                if (!still) { dpad.pressing = null; }
            }
        }
    }
    // 안전장치: 더 이상 손가락이 없으면 pressing 해제
    if (e.touches.length === 0) { dpad.pressing = null; dpad._touch_map = {}; }
}

canvas.addEventListener("mousedown", dpad_on_mousedown);
canvas.addEventListener("mouseup", dpad_on_mouseup);
canvas.addEventListener("mouseleave", dpad_on_mouseup);
canvas.addEventListener("touchstart", dpad_on_touchstart, { passive: false });
canvas.addEventListener("touchend", dpad_on_touchend);
canvas.addEventListener("touchcancel", dpad_on_touchend);

// ============================================================
// 키보드 플래시 연동 (키 입력 시 시각 피드백)
// ============================================================
dpad.flash_key = function(dir)
{
    if (!dpad.enabled) { return; }
    if (dir === "left")  { dpad.flash_left = 6; }
    if (dir === "right") { dpad.flash_right = 6; }
    if (dir === "shoot") { dpad.flash_shoot = 6; }
};

// ============================================================
// 매 프레임 조준 업데이트 (pressing 상태에서 연속 이동)
// ============================================================
dpad.update = function()
{
    if (!dpad.enabled) { return; }
    if (gs.phase !== "aiming" || gs.paused) { return; }

    if (dpad.pressing === "left")
    {
        gs.aim_angle = Math.min(gs.aim_angle + 0.3, 170);
    }
    else if (dpad.pressing === "right")
    {
        gs.aim_angle = Math.max(gs.aim_angle - 0.3, 10);
    }
};
