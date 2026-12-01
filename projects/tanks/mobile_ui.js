// ====================================================
//  Mobile UI — mobile_ui.js (ES5)
//  터치 단말 전용 가상 조이스틱 + 발사 버튼 + 회전 안내
//  PC 환경에서는 아무 동작도 하지 않음
// ====================================================

// 방향 → 키 코드 매핑 (input.js 의 keys_down 키와 동일)
var MOBILE_DIR_KEYS =
{
    "up":    "ArrowUp",
    "down":  "ArrowDown",
    "left":  "ArrowLeft",
    "right": "ArrowRight"
};

// ── 조이스틱 상태 ─────────────────────────────────────
var JOY_DEAD_ZONE_RATIO = 0.22;   // 베이스 반경 대비 데드존 (이 안은 입력 없음)
var joy_active_id = null;          // 활성 터치 식별자 (-1 = 마우스)
var joy_center_x  = 0;
var joy_center_y  = 0;
var joy_radius    = 1;
var joy_current_dir = "";          // 현재 활성 4방향 ("up"/"down"/"left"/"right")

// 모바일 컨트롤 표시/숨김 (외부 호출용)
function mobile_show_controls(show)
{
    var c = document.getElementById("mobile_controls");
    if (!c) return;
    if (show) c.classList.remove("hidden");
    else      c.classList.add("hidden");
}

// ── 16:9 화면 핏 — JS 가 직접 px 계산해서 sub-pixel 오버플로우 회피 ────
//   PC / 모바일 공통. 캔버스 하단 HUD 가 viewport 밖으로 잘리는 이슈 해결
function fit_screen()
{
    var wrap = document.getElementById("screen_wrap");
    if (!wrap) return;

    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var target_ratio = 16 / 9;
    var fit_w, fit_h;

    if (vw / vh > target_ratio)
    {
        // viewport 가 16:9 보다 넓음 — 세로가 한계, 가로는 비례 축소
        fit_h = vh;
        fit_w = Math.floor(vh * target_ratio);
    }
    else
    {
        // viewport 가 16:9 보다 좁거나 같음 — 가로가 한계, 세로는 비례 축소
        fit_w = vw;
        fit_h = Math.floor(vw / target_ratio);
    }

    // 정수 px 로 강제 — 어떤 브라우저에서도 viewport 를 절대 넘지 않음
    wrap.style.width  = fit_w + "px";
    wrap.style.height = fit_h + "px";
}

// 회전 안내 표시 갱신 — 모바일 + 세로 화면일 때만 노출
function mobile_update_rotate_overlay()
{
    var ov = document.getElementById("rotate_overlay");
    if (!ov) return;

    if (typeof APP === "undefined" || !APP.is_touch)
    {
        ov.classList.add("hidden");
        return;
    }

    var portrait = window.innerHeight > window.innerWidth;
    if (portrait) ov.classList.remove("hidden");
    else          ov.classList.add("hidden");
}

// 방향 누름 — keys_down 갱신 + keys_pressed 1프레임 펄스
function mobile_press_dir(dir)
{
    var code = MOBILE_DIR_KEYS[dir];
    if (!code) return;
    if (!keys_down[code])
    {
        keys_pressed[code] = true;
    }
    keys_down[code] = true;
}

// 방향 떼기
function mobile_release_dir(dir)
{
    var code = MOBILE_DIR_KEYS[dir];
    if (!code) return;
    keys_down[code] = false;
}

// 발사 버튼 — Space 키 펄스 트리거
function mobile_fire()
{
    keys_pressed["Space"] = true;
    keys_down["Space"]    = true;
    setTimeout(function() { keys_down["Space"] = false; }, 60);
}

// ── 조이스틱 핸들 / 베이스 헬퍼 ────────────────────────
function joy_calc_geometry()
{
    var base = document.getElementById("joy_base");
    if (!base) return;
    var rect = base.getBoundingClientRect();
    joy_center_x = rect.left + rect.width / 2;
    joy_center_y = rect.top  + rect.height / 2;
    joy_radius   = Math.max(1, rect.width / 2);
}

function joy_set_handle(dx, dy)
{
    var handle = document.getElementById("joy_handle");
    if (!handle) return;
    handle.style.transform = "translate(calc(-50% + " + dx + "px), calc(-50% + " + dy + "px))";
}

function joy_release_dir()
{
    if (joy_current_dir)
    {
        mobile_release_dir(joy_current_dir);
        joy_current_dir = "";
    }
}

// 드래그 벡터 → 4방향 매핑 (탱크는 대각 이동 안 함)
function joy_apply(dx, dy)
{
    var len = Math.sqrt(dx * dx + dy * dy);
    var norm = len / joy_radius;

    if (norm < JOY_DEAD_ZONE_RATIO)
    {
        joy_release_dir();
        joy_set_handle(0, 0);
        return;
    }

    // 4방향 결정 — 큰 축이 우선
    var new_dir;
    if (Math.abs(dx) > Math.abs(dy))
    {
        new_dir = dx > 0 ? "right" : "left";
    }
    else
    {
        new_dir = dy > 0 ? "down" : "up";
    }

    if (joy_current_dir !== new_dir)
    {
        if (joy_current_dir) mobile_release_dir(joy_current_dir);
        mobile_press_dir(new_dir);
        joy_current_dir = new_dir;
    }

    // 핸들 위치 업데이트 — 베이스 반경 안으로 클램프
    var clamp = Math.min(1, norm);
    var hx = (dx / len) * clamp * joy_radius;
    var hy = (dy / len) * clamp * joy_radius;
    joy_set_handle(hx, hy);
}

// ── 조이스틱 이벤트 핸들러 ────────────────────────────
function joy_on_touchstart(e)
{
    if (joy_active_id !== null) return;
    if (!e.changedTouches || e.changedTouches.length === 0) return;
    var t = e.changedTouches[0];
    joy_active_id = t.identifier;
    joy_calc_geometry();
    joy_apply(t.clientX - joy_center_x, t.clientY - joy_center_y);
    e.preventDefault();
    e.stopPropagation();
}

function joy_on_touchmove(e)
{
    if (joy_active_id === null) return;
    var i;
    for (i = 0; i < e.changedTouches.length; i++)
    {
        var t = e.changedTouches[i];
        if (t.identifier === joy_active_id)
        {
            joy_apply(t.clientX - joy_center_x, t.clientY - joy_center_y);
            e.preventDefault();
            e.stopPropagation();
            break;
        }
    }
}

function joy_on_touchend(e)
{
    if (joy_active_id === null) return;
    var i;
    for (i = 0; i < e.changedTouches.length; i++)
    {
        var t = e.changedTouches[i];
        if (t.identifier === joy_active_id)
        {
            joy_active_id = null;
            joy_release_dir();
            joy_set_handle(0, 0);
            e.preventDefault();
            e.stopPropagation();
            break;
        }
    }
}

// 마우스 (개발 테스트용)
function joy_on_mousedown(e)
{
    if (joy_active_id !== null) return;
    joy_active_id = -1;
    joy_calc_geometry();
    joy_apply(e.clientX - joy_center_x, e.clientY - joy_center_y);
    e.preventDefault();
    e.stopPropagation();
}

function joy_on_mousemove(e)
{
    if (joy_active_id !== -1) return;
    joy_apply(e.clientX - joy_center_x, e.clientY - joy_center_y);
}

function joy_on_mouseup()
{
    if (joy_active_id !== -1) return;
    joy_active_id = null;
    joy_release_dir();
    joy_set_handle(0, 0);
}

// ── 발사 버튼 이벤트 바인딩 ───────────────────────────
function mobile_bind_fire_btn(el)
{
    var hit = function(e)
    {
        e.preventDefault();
        e.stopPropagation();
        mobile_fire();
        el.classList.add("pressed");
        setTimeout(function() { el.classList.remove("pressed"); }, 90);
    };
    el.addEventListener("touchstart", hit, { passive: false });
    el.addEventListener("mousedown",  hit);
}

// ── 게임 상태 기반 노출 토글 (game_loop 에서 매 프레임 호출) ──
//   STATE_PLAYING 일 때만 컨트롤 표시 — Title / Stage Select / Pause / Game Over 에서는 숨김
function mobile_tick()
{
    if (typeof APP === "undefined" || !APP.is_touch) return;
    var c = document.getElementById("mobile_controls");
    if (!c) return;

    // 광고 중에는 ad_pause 가 이미 숨겼으므로 건드리지 않음
    if (typeof GDSDK !== "undefined" && GDSDK.adPlaying) return;

    var should_show = (typeof game_state !== "undefined")
                       && (typeof STATE_PLAYING !== "undefined")
                       && (game_state === STATE_PLAYING);

    if (should_show)
    {
        if (c.classList.contains("hidden")) c.classList.remove("hidden");
    }
    else
    {
        if (!c.classList.contains("hidden")) c.classList.add("hidden");
        // 컨트롤이 사라질 때 잔여 입력 정리
        if (joy_current_dir) joy_release_dir();
        joy_set_handle(0, 0);
        joy_active_id = null;
    }
}

// ── 모바일 UI 초기화 ──────────────────────────────────
function init_mobile_ui()
{
    // 화면 핏 — PC / 모바일 공통, resize 마다 정확히 재계산
    fit_screen();
    window.addEventListener("resize",            fit_screen);
    window.addEventListener("orientationchange", fit_screen);

    if (typeof APP === "undefined" || !APP.is_touch)
    {
        // PC — 모바일 컨트롤은 영원히 숨김
        var c = document.getElementById("mobile_controls");
        if (c) c.classList.add("hidden");
        var ov = document.getElementById("rotate_overlay");
        if (ov) ov.classList.add("hidden");
        return;
    }

    // 모바일 — body 에 클래스 부여 (CSS 분기용)
    document.body.classList.add("mobile");

    // 조이스틱 이벤트 바인딩 — 베이스가 아니라 stick 컨테이너에 붙여 빈 영역 터치도 받음
    var joy = document.getElementById("joystick");
    if (joy)
    {
        joy.addEventListener("touchstart",  joy_on_touchstart, { passive: false });
        joy.addEventListener("touchmove",   joy_on_touchmove,  { passive: false });
        joy.addEventListener("touchend",    joy_on_touchend,   { passive: false });
        joy.addEventListener("touchcancel", joy_on_touchend,   { passive: false });
        joy.addEventListener("mousedown",   joy_on_mousedown);
    }
    document.addEventListener("mousemove", joy_on_mousemove);
    document.addEventListener("mouseup",   joy_on_mouseup);

    // 발사 버튼 바인딩
    var fb = document.getElementById("fire_btn");
    if (fb) mobile_bind_fire_btn(fb);

    // 회전 감지 — 세로일 때 안내 표시
    mobile_update_rotate_overlay();
    window.addEventListener("resize",            mobile_update_rotate_overlay);
    window.addEventListener("orientationchange", mobile_update_rotate_overlay);

    // 노출은 mobile_tick 이 게임 상태 보고 결정 — 초기에는 숨김
    mobile_show_controls(false);
}

// DOM 준비되면 초기화
if (document.readyState === "loading")
{
    document.addEventListener("DOMContentLoaded", init_mobile_ui);
}
else
{
    init_mobile_ui();
}
