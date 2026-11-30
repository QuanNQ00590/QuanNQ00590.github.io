// ============================================================
// GAMEOVER_UI — 게임오버 팝업 (Try Again / Exit)
// Canvas 기반 | 키보드 + 마우스 지원
// ============================================================

var gameover_ui = {
    selected:   0,
    visible:    false,
    BTN_COUNT:  2,
    hover_idx:  -1,
    alpha:      0,

    btns: [
        { label: "Try Again", color: "#00ff88", glow: "rgba(0,255,136,0.4)", bg: "rgba(0,255,136,0.1)" },
        { label: "Exit",      color: "#ff6666", glow: "rgba(255,102,102,0.4)", bg: "rgba(255,102,102,0.1)" }
    ],

    btn_rects: []
};

// 버튼 위치 계산 (모바일은 큰 박스+버튼)
var GO_BTN_W, GO_BTN_H, GO_BTN_GAP, GO_BOX_W, GO_BOX_H;
if (typeof IS_MOBILE !== 'undefined' && IS_MOBILE)
{
    GO_BTN_W   = 380;
    GO_BTN_H   = 100;
    GO_BTN_GAP = 40;
    GO_BOX_W   = 900;
    GO_BOX_H   = 700;
}
else
{
    GO_BTN_W   = 220;
    GO_BTN_H   = 56;
    GO_BTN_GAP = 24;
    GO_BOX_W   = 500;
    GO_BOX_H   = 380;
}
var GO_BOX_X = Math.floor((CW - GO_BOX_W) / 2);
var GO_BOX_Y = Math.floor((CH - GO_BOX_H) / 2);

(function()
{
    var total_w = GO_BTN_W * 2 + GO_BTN_GAP;
    var start_x = Math.floor((CW - total_w) / 2);
    var btn_y = GO_BOX_Y + GO_BOX_H - GO_BTN_H - 40;
    for (var i = 0; i < gameover_ui.BTN_COUNT; i++)
    {
        gameover_ui.btn_rects.push({
            x: start_x + i * (GO_BTN_W + GO_BTN_GAP),
            y: btn_y,
            w: GO_BTN_W,
            h: GO_BTN_H
        });
    }
})();

// ============================================================
// 표시 / 숨기기
// ============================================================
gameover_ui.show = function()
{
    gameover_ui.visible = true;
    gameover_ui.selected = 0;
    gameover_ui.hover_idx = -1;
    gameover_ui.alpha = 0;
};

gameover_ui.hide = function()
{
    gameover_ui.visible = false;
};

// ============================================================
// 선택 실행
// ============================================================
gameover_ui.confirm = function()
{
    var sel = gameover_ui.selected;

    gameover_ui.hide();

    if (sel === 0)
    {
        // Try Again — 리워드 광고 시청 후 실패한 스테이지부터 재시작
        if (typeof gdsdk_show_rewarded === 'function')
        {
            gdsdk_show_rewarded().then(function() { retry_game(); })
                                 .catch(function() { /* 광고 취소/실패 시 무시 */ });
        }
        else
        {
            retry_game();
        }
    }
    else
    {
        // Exit — 메인메뉴로
        exit_to_menu();
    }
};

// ============================================================
// 그리기
// ============================================================
gameover_ui.draw = function()
{
    if (!gameover_ui.visible) { return; }

    // 페이드인
    gameover_ui.alpha = Math.min(gameover_ui.alpha + 0.02, 1);
    var a = gameover_ui.alpha;

    ctx.save();
    ctx.globalAlpha = a;

    // 어두운 오버레이
    ctx.fillStyle = "rgba(0,0,0,0.8)";
    ctx.fillRect(0, 0, CW, CH);

    // 팝업 박스
    ctx.save();
    ctx.shadowColor = "rgba(255,34,85,0.2)";
    ctx.shadowBlur = 40;
    ctx.fillStyle = "rgba(6,10,24,0.96)";
    round_rect(ctx, GO_BOX_X, GO_BOX_Y, GO_BOX_W, GO_BOX_H, 20);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,34,85,0.4)";
    ctx.lineWidth = 2;
    round_rect(ctx, GO_BOX_X, GO_BOX_Y, GO_BOX_W, GO_BOX_H, 20);
    ctx.stroke();
    ctx.restore();

    // GAME OVER 타이틀
    ctx.save();
    ctx.shadowColor = "#ff2255";
    ctx.shadowBlur = 30;
    ctx.fillStyle = "#ff2255";
    var go_is_mob = (typeof IS_MOBILE !== 'undefined' && IS_MOBILE);
    ctx.font = "bold " + (go_is_mob ? 90 : 56) + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("GAME OVER", CW / 2, GO_BOX_Y + (go_is_mob ? 110 : 70));
    ctx.restore();

    // 스테이지 + 스코어
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold " + (go_is_mob ? 44 : 28) + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("STAGE  " + gs.stage, CW / 2, GO_BOX_Y + (go_is_mob ? 220 : 140));
    ctx.fillText("SCORE  " + pad(gs.score, 7), CW / 2, GO_BOX_Y + (go_is_mob ? 280 : 180));

    // NEW HIGH SCORE
    if (gs.score >= gs.hi_score && gs.score > 0)
    {
        ctx.save();
        ctx.shadowColor = "rgba(255,200,0,0.5)";
        ctx.shadowBlur = 18;
        ctx.fillStyle = "#ffcc00";
        ctx.font = "bold " + (go_is_mob ? 36 : 22) + "px sans-serif";
        ctx.fillText("\u2605 NEW HIGH SCORE \u2605", CW / 2, GO_BOX_Y + (go_is_mob ? 350 : 220));
        ctx.restore();
    }

    // 버튼들
    var i;
    for (i = 0; i < gameover_ui.BTN_COUNT; i++)
    {
        var btn = gameover_ui.btns[i];
        var rect = gameover_ui.btn_rects[i];
        var is_sel = (i === gameover_ui.selected || i === gameover_ui.hover_idx);
        var rad = 14;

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

        ctx.strokeStyle = is_sel ? btn.color : "rgba(255,255,255,0.15)";
        ctx.lineWidth = 2;
        round_rect(ctx, rect.x, rect.y, rect.w, rect.h, rad);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = is_sel ? btn.color : "rgba(255,255,255,0.5)";
        ctx.font = "bold " + (go_is_mob ? 42 : 24) + "px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(btn.label, rect.x + rect.w / 2, rect.y + rect.h / 2);
    }

    ctx.restore(); // globalAlpha
};

// ============================================================
// 키보드 입력
// ============================================================
gameover_ui.on_key = function(e)
{
    if (!gameover_ui.visible) { return false; }

    var k = e.keyCode;

    if (k === 37 || k === 39 || k === 38 || k === 40)
    {
        e.preventDefault();
        gameover_ui.selected = (gameover_ui.selected + 1) % gameover_ui.BTN_COUNT;
        return true;
    }

    if (k === 13 || k === 32)
    {
        e.preventDefault();
        gameover_ui.confirm();
        return true;
    }

    return true;
};

// ============================================================
// 마우스 입력
// ============================================================
gameover_ui.on_mousemove = function(e)
{
    if (!gameover_ui.visible) { return; }
    var rect = canvas.getBoundingClientRect();
    var mx = (e.clientX - rect.left) * (CW / rect.width);
    var my = (e.clientY - rect.top) * (CH / rect.height);

    gameover_ui.hover_idx = -1;
    var i;
    for (i = 0; i < gameover_ui.BTN_COUNT; i++)
    {
        var r = gameover_ui.btn_rects[i];
        if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h)
        {
            gameover_ui.hover_idx = i;
            gameover_ui.selected = i;
            canvas.style.cursor = "pointer";
            return;
        }
    }
    canvas.style.cursor = "default";
};

gameover_ui.on_click = function(e)
{
    if (!gameover_ui.visible) { return; }
    var rect = canvas.getBoundingClientRect();
    var mx = (e.clientX - rect.left) * (CW / rect.width);
    var my = (e.clientY - rect.top) * (CH / rect.height);

    var i;
    for (i = 0; i < gameover_ui.BTN_COUNT; i++)
    {
        var r = gameover_ui.btn_rects[i];
        if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h)
        {
            gameover_ui.selected = i;
            gameover_ui.confirm();
            return;
        }
    }
};

canvas.addEventListener("mousemove", gameover_ui.on_mousemove);
canvas.addEventListener("click", gameover_ui.on_click);
