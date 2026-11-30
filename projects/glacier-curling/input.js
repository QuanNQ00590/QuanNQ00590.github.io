// 키보드 / 리모컨 / 터치 / 마우스 입력 처리

// PC 키보드 / 일반 리모컨
var KEY_LEFT  = 37;
var KEY_UP    = 38;
var KEY_RIGHT = 39;
var KEY_DOWN  = 40;
var KEY_OK    = 13;
var KEY_SPACE = 32;
var KEY_ESC   = 27;
var KEY_BACK  = 8;
var KEY_P     = 80;
var KEY_PAUSE = 19;

// 스마트 TV / 미디어 키
var KEY_TIZEN_BACK = 10009;    // 삼성 Tizen Back
var KEY_WEBOS_BACK = 461;      // LG webOS Back
var KEY_MEDIA_PLAY = 415;
var KEY_MEDIA_PAUSE = 19;
var KEY_MEDIA_PLAY_PAUSE = 10252;
var KEY_MEDIA_STOP = 413;
var KEY_MEDIA_FF = 417;
var KEY_MEDIA_RW = 412;

var keys_held = {};

// 입력 핸들러 초기화
function init_input()
{
    document.addEventListener("keydown", on_key_down);
    document.addEventListener("keyup", on_key_up);
    document.addEventListener("touchstart", on_touch_start, { passive: false });
    document.addEventListener("mousedown", on_mouse_down);

    register_tv_keys();
}

// Tizen TV 에서는 리모컨의 미디어 / Back 키를 등록해야 받을 수 있음
function register_tv_keys()
{
    try
    {
        if (window.tizen && window.tizen.tvinputdevice)
        {
            var keys = ["MediaPlayPause", "MediaPlay", "MediaPause", "MediaStop", "MediaRewind", "MediaFastForward"];
            for (var i = 0; i < keys.length; i++)
            {
                try
                {
                    window.tizen.tvinputdevice.registerKey(keys[i]);
                }
                catch (e)
                {
                    // 일부 키 등록 실패해도 다른 키 계속 시도
                }
            }
        }
    }
    catch (e)
    {
        // Tizen 환경 아니면 무시
    }
}

function on_key_down(e)
{
    if (keys_held[e.keyCode])
    {
        return;
    }
    keys_held[e.keyCode] = true;
    handle_press(e.keyCode);

    // 기본 동작 차단 (스크롤 / 페이지 이동 방지)
    if ((e.keyCode >= 37 && e.keyCode <= 40) ||
        e.keyCode === KEY_ESC || e.keyCode === KEY_BACK ||
        e.keyCode === KEY_SPACE || e.keyCode === KEY_OK ||
        e.keyCode === KEY_PAUSE || e.keyCode === KEY_P)
    {
        e.preventDefault();
    }
}

function on_key_up(e)
{
    keys_held[e.keyCode] = false;
}

// 터치 시작 — 좌표를 캔버스 내부 좌표로 변환
function on_touch_start(e)
{
    if (!e.touches || e.touches.length === 0)
    {
        return;
    }
    e.preventDefault();
    var touch = e.touches[0];
    var pt = client_to_canvas(touch.clientX, touch.clientY);
    handle_pointer_down(pt.x, pt.y);
}

// 마우스 누름 — 좌표 변환 후 동일하게 처리
function on_mouse_down(e)
{
    var pt = client_to_canvas(e.clientX, e.clientY);
    handle_pointer_down(pt.x, pt.y);
}

// 화면 좌표를 캔버스 좌표로 변환 (CSS 확대 대응)
function client_to_canvas(cx, cy)
{
    if (!canvas)
    {
        return { x: 0, y: 0 };
    }
    var rect = canvas.getBoundingClientRect();
    var sx = canvas.width / rect.width;
    var sy = canvas.height / rect.height;
    return { x: (cx - rect.left) * sx, y: (cy - rect.top) * sy };
}
