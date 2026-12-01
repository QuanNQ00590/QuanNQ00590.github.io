// 키보드 / 포인터 / 화면 버튼 입력 상태 — 매 프레임 끝에 일회성 플래그를 클리어
// 좌우 이동은 키보드와 화면 버튼 두 소스에서 들어올 수 있어 OR 로 결합한다
var input_left  = false;
var input_right = false;
var input_left_kb  = false;
var input_left_ptr  = false;
var input_right_kb = false;
var input_right_ptr = false;

var input_up_pressed      = false;
var input_down_pressed    = false;
var input_confirm_pressed = false;
var input_pause_pressed   = false;

var input_pointer_x = -1;
var input_pointer_y = -1;
var input_pointer_moved = false;

var input_click_x = -1;
var input_click_y = -1;
var input_click_pending = false;

// 포인터가 현재 어떤 화면 버튼을 누르고 있는지 추적 ("left" / "right" / null)
var ui_button_held = null;

// 키보드와 포인터 상태를 결합해 input_left / input_right 를 갱신
function refresh_movement_state()
{
    input_left  = input_left_kb  || input_left_ptr;
    input_right = input_right_kb || input_right_ptr;
}

// 캔버스 화면 좌표 사각형 캐시 — getBoundingClientRect 는 마우스/터치 무브마다
// 호출되면 강제 레이아웃을 유발해 비용이 큼. 리사이즈/스크롤 때만 갱신한다
var canvas_rect_cache = null;
var canvas_ref_for_rect = null;

function invalidate_canvas_rect()
{
    canvas_rect_cache = null;
}

function get_canvas_rect(canvas)
{
    if (!canvas_rect_cache || canvas_ref_for_rect !== canvas)
    {
        canvas_rect_cache = canvas.getBoundingClientRect();
        canvas_ref_for_rect = canvas;
    }
    return canvas_rect_cache;
}

// 키보드 / 마우스 / 터치 이벤트를 등록한다
function setup_input(canvas)
{
    // 윈도우 리사이즈/스크롤 시 캐시 무효화
    window.addEventListener("resize", invalidate_canvas_rect);
    window.addEventListener("scroll", invalidate_canvas_rect, true);

    document.addEventListener("keydown", function(e)
    {
        if (e.keyCode === 37) { input_left_kb  = true; refresh_movement_state(); e.preventDefault(); return; }
        if (e.keyCode === 39) { input_right_kb = true; refresh_movement_state(); e.preventDefault(); return; }
        if (e.keyCode === 38) { input_up_pressed      = true; e.preventDefault(); return; }
        if (e.keyCode === 40) { input_down_pressed    = true; e.preventDefault(); return; }
        // OK / Enter / Space — 메뉴 선택 또는 드롭
        if (e.keyCode === 13 || e.keyCode === 32)
        {
            input_confirm_pressed = true;
            e.preventDefault();
            return;
        }
        // ESC — 일시정지 토글 (P 키는 제거)
        if (e.keyCode === 27)
        {
            input_pause_pressed = true;
            e.preventDefault();
        }
    });

    document.addEventListener("keyup", function(e)
    {
        if (e.keyCode === 37) { input_left_kb  = false; refresh_movement_state(); }
        if (e.keyCode === 39) { input_right_kb = false; refresh_movement_state(); }
    });

    // 마우스 이동
    canvas.addEventListener("mousemove", function(e)
    {
        input_pointer_x = client_to_canvas_x(canvas, e.clientX);
        input_pointer_y = client_to_canvas_y(canvas, e.clientY);
        input_pointer_moved = true;
    });

    // 마우스 다운 / 업
    canvas.addEventListener("mousedown", function(e)
    {
        var cx = client_to_canvas_x(canvas, e.clientX);
        var cy = client_to_canvas_y(canvas, e.clientY);
        handle_pointer_down(cx, cy);
    });
    canvas.addEventListener("mouseup", function(e)
    {
        handle_pointer_up();
    });
    canvas.addEventListener("mouseleave", function(e)
    {
        handle_pointer_up();
    });

    // 터치 — 다운 / 업 / 이동
    canvas.addEventListener("touchstart", function(e)
    {
        e.preventDefault();
        if (e.touches.length === 0) { return; }
        var cx = client_to_canvas_x(canvas, e.touches[0].clientX);
        var cy = client_to_canvas_y(canvas, e.touches[0].clientY);
        handle_pointer_down(cx, cy);
    }, { passive: false });

    canvas.addEventListener("touchend", function(e)
    {
        e.preventDefault();
        handle_pointer_up();
    }, { passive: false });

    canvas.addEventListener("touchmove", function(e)
    {
        e.preventDefault();
        if (e.touches.length === 0) { return; }
        input_pointer_x = client_to_canvas_x(canvas, e.touches[0].clientX);
        input_pointer_y = client_to_canvas_y(canvas, e.touches[0].clientY);
        input_pointer_moved = true;
    }, { passive: false });
}

// 포인터가 눌렸을 때 — PLAY 씬의 UI 버튼이면 그 입력으로, 아니면 일반 클릭으로 처리
function handle_pointer_down(cx, cy)
{
    input_pointer_x = cx;
    input_pointer_y = cy;

    // PLAY 씬에서만 화면 버튼들이 동작 (다른 씬에서는 그리지도 않으므로 hit-test 도 안 함)
    if (typeof current_scene !== "undefined" && current_scene === SCENE_PLAY)
    {
        if (typeof PAUSE_BUTTON !== "undefined" && point_in_rect(cx, cy, PAUSE_BUTTON))
        {
            input_pause_pressed = true;
            return;
        }
        if (typeof LEFT_BUTTON !== "undefined" && point_in_rect(cx, cy, LEFT_BUTTON))
        {
            ui_button_held = "left";
            input_left_ptr = true;
            refresh_movement_state();
            return;
        }
        if (typeof RIGHT_BUTTON !== "undefined" && point_in_rect(cx, cy, RIGHT_BUTTON))
        {
            ui_button_held = "right";
            input_right_ptr = true;
            refresh_movement_state();
            return;
        }
        if (typeof DROP_BUTTON !== "undefined" && point_in_rect(cx, cy, DROP_BUTTON))
        {
            input_confirm_pressed = true;
            return;
        }
    }

    // 그 외 — 일반 클릭 (플레이필드 드롭 또는 메뉴 항목 선택)
    input_click_x = cx;
    input_click_y = cy;
    input_click_pending = true;
}

// 포인터를 뗐을 때 — 좌/우 화면 버튼을 누르고 있었다면 해제
function handle_pointer_up()
{
    if (ui_button_held === "left")
    {
        input_left_ptr = false;
        refresh_movement_state();
    }
    if (ui_button_held === "right")
    {
        input_right_ptr = false;
        refresh_movement_state();
    }
    ui_button_held = null;
}

// 화면 좌표 → 캔버스 내부 X (캐시된 rect 사용으로 레이아웃 비용 절감)
function client_to_canvas_x(canvas, client_x)
{
    var rect = get_canvas_rect(canvas);
    var scale = canvas.width / rect.width;
    return (client_x - rect.left) * scale;
}

// 화면 좌표 → 캔버스 내부 Y (캐시된 rect 사용으로 레이아웃 비용 절감)
function client_to_canvas_y(canvas, client_y)
{
    var rect = get_canvas_rect(canvas);
    var scale = canvas.height / rect.height;
    return (client_y - rect.top) * scale;
}

// 1회성 입력 플래그를 모두 클리어한다 (매 프레임 끝에서 호출)
function clear_one_shot_inputs()
{
    input_up_pressed = false;
    input_down_pressed = false;
    input_confirm_pressed = false;
    input_pause_pressed = false;
    input_click_pending = false;
    input_pointer_moved = false;
}

// 점이 사각형 안에 있는지 검사한다
function point_in_rect(px, py, rect)
{
    return (px >= rect.x && px <= rect.x + rect.w &&
            py >= rect.y && py <= rect.y + rect.h);
}
