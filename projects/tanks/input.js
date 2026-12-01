// 현재 누르고 있는 키
var keys_down = {};
// 이번 프레임에 눌린 키 (1프레임만 유효)
var keys_pressed = {};

// 캔버스 참조 (포인터 좌표 변환용)
var input_canvas = null;

// 포인터 상태
var pointer_active     = false;
var pointer_dragged    = false;     // 드래그(스와이프) 발생 여부
var pointer_start_x    = 0;
var pointer_start_y    = 0;
var pointer_start_ms   = 0;
var pointer_x          = 0;         // 마지막 포인터 위치 (캔버스 좌표)
var pointer_y          = 0;
var pointer_clicked    = false;     // 1프레임 펄스: 탭 발생
var pointer_click_x    = 0;
var pointer_click_y    = 0;

// 스와이프 결과 (1프레임 펄스)
var swipe_dir          = "";        // "up"/"down"/"left"/"right" 또는 ""

// 임계값
var SWIPE_THRESHOLD    = 24;        // 이 거리 이상 움직이면 스와이프로 판정
var TAP_MAX_DIST       = 14;        // 이 거리 이내면 탭(발사)로 판정
var TAP_MAX_MS         = 320;       // 탭 최대 누름 시간

// 키보드 + 포인터 입력 등록
function init_input()
{
    document.addEventListener("keydown", function(e)
    {
        if (!keys_down[e.code])
        {
            keys_pressed[e.code] = true;
        }
        keys_down[e.code] = true;

        // 방향키 / 스페이스 / ESC 스크롤·뒤로가기 방지
        if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space","Escape"].indexOf(e.code) !== -1)
        {
            e.preventDefault();
        }
    });

    document.addEventListener("keyup", function(e)
    {
        keys_down[e.code] = false;
    });

    input_canvas = document.getElementById("game_canvas");
    if (!input_canvas) return;

    // 마우스
    input_canvas.addEventListener("mousedown", function(e)
    {
        var pt = client_to_canvas(e.clientX, e.clientY);
        on_pointer_down(pt.x, pt.y);
    });
    input_canvas.addEventListener("mousemove", function(e)
    {
        if (!pointer_active) return;
        var pt = client_to_canvas(e.clientX, e.clientY);
        on_pointer_move(pt.x, pt.y);
    });
    document.addEventListener("mouseup", function(e)
    {
        if (!pointer_active) return;
        var pt = client_to_canvas(e.clientX, e.clientY);
        on_pointer_up(pt.x, pt.y);
    });

    // 터치
    input_canvas.addEventListener("touchstart", function(e)
    {
        if (e.touches.length === 0) return;
        var t  = e.touches[0];
        var pt = client_to_canvas(t.clientX, t.clientY);
        on_pointer_down(pt.x, pt.y);
        e.preventDefault();
    }, { passive: false });

    input_canvas.addEventListener("touchmove", function(e)
    {
        if (e.touches.length === 0 || !pointer_active) return;
        var t  = e.touches[0];
        var pt = client_to_canvas(t.clientX, t.clientY);
        on_pointer_move(pt.x, pt.y);
        e.preventDefault();
    }, { passive: false });

    input_canvas.addEventListener("touchend", function(e)
    {
        if (!pointer_active) return;
        on_pointer_up(pointer_x, pointer_y);
        e.preventDefault();
    });

    input_canvas.addEventListener("touchcancel", function(e)
    {
        pointer_active  = false;
        pointer_dragged = false;
    });
}

// 클라이언트 좌표 → 캔버스 내부 좌표
function client_to_canvas(cx, cy)
{
    if (!input_canvas) return { x: cx, y: cy };
    var r  = input_canvas.getBoundingClientRect();
    var sx = input_canvas.width  / r.width;
    var sy = input_canvas.height / r.height;
    return { x: (cx - r.left) * sx, y: (cy - r.top) * sy };
}

// 포인터 누름
function on_pointer_down(x, y)
{
    pointer_active   = true;
    pointer_dragged  = false;
    pointer_start_x  = x;
    pointer_start_y  = y;
    pointer_start_ms = Date.now();
    pointer_x        = x;
    pointer_y        = y;
}

// 포인터 이동 — 임계 이상 움직이면 스와이프 발사 후 시작점 리셋(연속 스와이프 지원)
function on_pointer_move(x, y)
{
    pointer_x = x;
    pointer_y = y;
    var dx = x - pointer_start_x;
    var dy = y - pointer_start_y;
    if (Math.abs(dx) >= SWIPE_THRESHOLD || Math.abs(dy) >= SWIPE_THRESHOLD)
    {
        if (Math.abs(dx) > Math.abs(dy))
        {
            swipe_dir = dx > 0 ? "right" : "left";
        }
        else
        {
            swipe_dir = dy > 0 ? "down" : "up";
        }
        pointer_dragged  = true;
        // 연속 스와이프를 위해 시작점 리셋
        pointer_start_x  = x;
        pointer_start_y  = y;
        pointer_start_ms = Date.now();
    }
}

// 포인터 뗌 — 드래그 없이 짧은 시간이면 탭(클릭)으로 처리
function on_pointer_up(x, y)
{
    pointer_active = false;
    var dt = Date.now() - pointer_start_ms;
    if (!pointer_dragged && dt < TAP_MAX_MS)
    {
        pointer_clicked = true;
        pointer_click_x = x;
        pointer_click_y = y;
    }
    pointer_dragged = false;
}

// 매 프레임 끝에 호출: 1프레임 키/펄스 초기화
function clear_pressed_keys()
{
    keys_pressed     = {};
    pointer_clicked  = false;
    swipe_dir        = "";
}

// 사각형 영역 안에 (x,y) 가 있는지
function pt_in_rect(x, y, rx, ry, rw, rh)
{
    return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;
}
