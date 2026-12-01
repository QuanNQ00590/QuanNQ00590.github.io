// PURRFECT MATCH - 게임 메인 로직 (2단계)
// 7x7 그리드 + 매치/제거/장애물/고양이 이동/구출/게임오버

// 타일 크기 / 간격 상수
var TILE_SIZE = 90;
var TILE_GAP  = 6;
var BOARD_PAD = 16;

// 특수 타일 타입
// 6  = 가로 라인폭탄 (행 전체 제거)
// 7  = 크로스 폭탄 (행+열 동시 제거)
// 8  = 레인보우 (스왑한 색 전체 제거)
// 9  = 냥이 발바닥 (3x3 영역 + 고양이 2칸 이동)
// 11 = 세로 라인폭탄 (열 전체 제거)
var TYPE_BOMB_H  = 6;
var TYPE_CROSS   = 7;
var TYPE_RAINBOW = 8;
var TYPE_PAW     = 9;
var TYPE_BLAST   = 10;   // 파란 털실 폭탄 — 5x5 영역 폭발 (paw보다 강력)
var TYPE_BOMB_V  = 11;

// 특수 타일 여부 판별
function is_special_type(t)
{
    return t === TYPE_BOMB_H || t === TYPE_BOMB_V ||
           t === TYPE_CROSS  || t === TYPE_RAINBOW ||
           t === TYPE_PAW    || t === TYPE_BLAST;
}

// 게임 상태 — 단일 객체로 관리
var game_state =
{
    grid          : [],
    score         : 0,
    moves_left    : 0,
    cursor_row    : 0,
    cursor_col    : 0,
    selected_row  : -1,
    selected_col  : -1,
    is_animating  : false,
    current_level : 1,
    grid_size     : 7,
    obstacles     : [],
    combo         : 0,
    is_clear      : false,
    is_gameover   : false,
    hint_count    : 3,
    hint_timer    : null,
    combo_centers : [],
    is_paused     : false,
    screen        : "title",
    menu_focus    : 0,
    overlay_focus : 0,
    mode          : "story",
    time_left     : 0,
    time_timer    : null
};

// 영구 저장 데이터 (localStorage 동기)
var saved =
{
    current_level    : 1,
    stars            : [],
    collection       : [],
    coins            : 0,
    hints            : 3,
    time_attack_best : 0
};

// 저장소 키
var STORAGE_KEY = "purrfect_match_save_v1";

// 보드 DOM 참조
var board_el = null;
var cursor_el = null;
var cat_el = null;
var exit_el = null;

// 드래그 상태 — 마우스/터치 공용
var drag_state =
{
    active   : false,   // pointerdown 후 추적 중인지
    dragged  : false,   // 임계치 초과로 스왑 발동되었는지
    start_x  : 0,
    start_y  : 0,
    start_r  : -1,
    start_c  : -1
};

// 드래그 감지 임계치 (픽셀)
var DRAG_THRESHOLD = 24;

// 키보드 모드 락 — 키 입력 직후 phantom mousemove 무시용
var kb_lock_x = -1;
var kb_lock_y = -1;

// 현재 모드의 레벨 데이터 반환 (스토리/데일리 → LEVELS, 타임어택 → 합성 데이터)
function current_level_data()
{
    if (game_state.mode === "time_attack")
    {
        return TIME_ATTACK_LEVEL;
    }
    return LEVELS[game_state.current_level - 1];
}

// 게임 초기화 진입점
function init_game()
{
    board_el = document.getElementById("board");

    // 기존 타임어택 타이머가 있으면 정리
    if (game_state.time_timer)
    {
        clearInterval(game_state.time_timer);
        game_state.time_timer = null;
    }

    var lv = current_level_data();

    game_state.grid_size  = lv.grid_size;
    game_state.moves_left = lv.moves;
    game_state.score      = 0;
    game_state.cursor_row = 0;
    game_state.cursor_col = 0;
    game_state.selected_row = -1;
    game_state.selected_col = -1;
    game_state.combo      = 0;
    game_state.is_clear   = false;
    game_state.is_gameover = false;
    game_state.is_animating = false;
    game_state.combo_centers = [];
    game_state.continue_used = false;
    clear_hint_display();
    update_hint_button();
    last_input_time = Date.now();
    start_auto_hint_watcher();

    // 보드 크기 계산
    var size = game_state.grid_size;
    var board_w = size * TILE_SIZE + (size - 1) * TILE_GAP + BOARD_PAD * 2;
    board_el.style.width  = board_w + "px";
    board_el.style.height = board_w + "px";

    // 장애물 복사 + hp 초기화
    game_state.obstacles = [];
    var i;
    for (i = 0; i < lv.obstacles.length; i = i + 1)
    {
        var ob = lv.obstacles[i];
        game_state.obstacles.push(
        {
            type : ob.type,
            row  : ob.row,
            col  : ob.col,
            hp   : OBSTACLE_HP[ob.type]
        });
    }

    // 레벨에 맞는 타일 테마 적용 (10레벨마다 다른 5종 타일)
    apply_tile_theme(game_state.current_level);

    // 그리드 생성 (3매치 회피)
    generate_grid();

    // 좌측 마스코트 점프 잔여 transform 리셋
    var emo = document.getElementById("cat_emotion");
    if (emo)
    {
        emo.style.transition = "";
        emo.style.transform = "";
    }

    // 렌더링 (보드에 고양이/탈출구는 그리지 않음 — 마스코트는 좌측 패널에 위치)
    render_grid();
    render_obstacles();
    render_cursor();
    update_panel();
    update_cat_emotion(0);
    remove_overlay();

    // Time Attack 모드면 타이머 시작
    if (game_state.mode === "time_attack")
    {
        game_state.time_left = TIME_ATTACK_DURATION;
        update_panel();
        start_time_attack_timer();
    }

}

// 7x7 그리드 생성 — 초기 3매치가 발생하지 않도록 보장
// 장애물 셀은 그리드 값 0(빈칸)으로 두고 타일 생성 안 함
function generate_grid()
{
    var size = game_state.grid_size;
    game_state.grid = [];
    var r, c;
    for (r = 0; r < size; r = r + 1)
    {
        var row_arr = [];
        for (c = 0; c < size; c = c + 1)
        {
            if (is_obstacle_blocking(r, c))
            {
                row_arr.push(0);
                continue;
            }
            // 좌측/상단 두 칸과 같은 색이 되지 않도록 후보 제외 (양수일 때만)
            var avoid = {};
            if (c >= 2 && row_arr[c - 1] > 0 && row_arr[c - 1] === row_arr[c - 2])
            {
                avoid[row_arr[c - 1]] = true;
            }
            if (r >= 2 && game_state.grid[r - 1][c] > 0 &&
                game_state.grid[r - 1][c] === game_state.grid[r - 2][c])
            {
                avoid[game_state.grid[r - 1][c]] = true;
            }

            var t;
            do
            {
                t = 1 + Math.floor(Math.random() * 5);
            } while (avoid[t]);

            row_arr.push(t);
        }
        game_state.grid.push(row_arr);
    }
}

// 셀 좌표를 픽셀 좌표로 변환
function cell_to_px(row, col)
{
    var x = BOARD_PAD + col * (TILE_SIZE + TILE_GAP);
    var y = BOARD_PAD + row * (TILE_SIZE + TILE_GAP);
    return { x: x, y: y };
}

// 보드의 모든 타일 DOM 렌더링
function render_grid()
{
    // 기존 타일 제거
    var olds = board_el.querySelectorAll(".tile");
    var i;
    for (i = 0; i < olds.length; i = i + 1)
    {
        olds[i].parentNode.removeChild(olds[i]);
    }

    var size = game_state.grid_size;
    var r, c;
    for (r = 0; r < size; r = r + 1)
    {
        for (c = 0; c < size; c = c + 1)
        {
            create_tile_dom(r, c, game_state.grid[r][c]);
        }
    }
}

// 단일 타일 DOM 생성
function create_tile_dom(r, c, t)
{
    if (t === 0)
    {
        return null;
    }
    var div = document.createElement("div");
    // spawn 클래스로 pop-in 애니메이션(0.18s) 후 idle 호흡으로 자연 전환
    div.className = "tile spawning";
    div.id = "tile_" + r + "_" + c;
    div.setAttribute("data-row", r);
    div.setAttribute("data-col", c);

    // 모든 타일은 image/tile.png 스프라이트로 그려짐 (CSS background-position)
    if (t === TYPE_BOMB_H)      { div.classList.add("tile_bomb_h"); }
    else if (t === TYPE_BOMB_V) { div.classList.add("tile_bomb_v"); }
    else if (t === TYPE_CROSS)  { div.classList.add("tile_cross"); }
    else if (t === TYPE_RAINBOW){ div.classList.add("tile_rainbow"); }
    else if (t === TYPE_PAW)    { div.classList.add("tile_paw"); }
    else if (t === TYPE_BLAST)  { div.classList.add("tile_blast"); }
    else                        { div.classList.add("tile_t" + t); }

    var p = cell_to_px(r, c);
    div.style.left = p.x + "px";
    div.style.top  = p.y + "px";

    // 마우스 다운 — 드래그/클릭 시작
    div.onmousedown = function(ev)
    {
        tile_pointer_down(div, ev.clientX, ev.clientY);
        ev.preventDefault();
    };

    // 터치 시작 — 드래그/탭 시작
    div.ontouchstart = function(ev)
    {
        if (ev.touches && ev.touches.length > 0)
        {
            tile_pointer_down(div, ev.touches[0].clientX, ev.touches[0].clientY);
        }
        ev.preventDefault();
    };

    board_el.appendChild(div);
    return div;
}

// 타일 포인터 다운 — 드래그 추적 시작
function tile_pointer_down(div, x, y)
{
    if (typeof SOUND !== "undefined") { SOUND.init(); }
    if (typeof mark_input === "function") { mark_input(); }
    if (game_state.is_animating || game_state.is_clear || game_state.is_gameover || game_state.is_paused)
    {
        return;
    }
    var rr = parseInt(div.getAttribute("data-row"), 10);
    var cc = parseInt(div.getAttribute("data-col"), 10);
    drag_state.active  = true;
    drag_state.dragged = false;
    drag_state.start_x = x;
    drag_state.start_y = y;
    drag_state.start_r = rr;
    drag_state.start_c = cc;
}

// 포인터 이동 — 임계치 초과 시 인접 타일과 스왑
function tile_pointer_move(x, y)
{
    if (!drag_state.active || drag_state.dragged) { return; }
    var dx = x - drag_state.start_x;
    var dy = y - drag_state.start_y;
    if (Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD)
    {
        return;
    }

    // 우세 방향 결정 (가로/세로 중 큰 쪽)
    var dr = 0, dc = 0;
    if (Math.abs(dx) > Math.abs(dy))
    {
        dc = (dx > 0) ? 1 : -1;
    }
    else
    {
        dr = (dy > 0) ? 1 : -1;
    }

    var nr = drag_state.start_r + dr;
    var nc = drag_state.start_c + dc;
    var size = game_state.grid_size;
    if (nr < 0 || nr >= size || nc < 0 || nc >= size)
    {
        drag_state.active = false;
        return;
    }

    drag_state.dragged = true;
    drag_state.active  = false;

    // 기존 선택 해제 후 즉시 스왑
    cancel_selection();
    if (game_state.is_animating || game_state.is_clear || game_state.is_gameover || game_state.is_paused)
    {
        return;
    }

    // 커서 위치 동기화
    game_state.cursor_row = drag_state.start_r;
    game_state.cursor_col = drag_state.start_c;
    render_cursor();

    swap_tiles(
        { row: drag_state.start_r, col: drag_state.start_c },
        { row: nr, col: nc }
    );
}

// 포인터 업 — 드래그 없이 끝났으면 단순 클릭으로 처리
function tile_pointer_up()
{
    if (drag_state.active && !drag_state.dragged)
    {
        // 클릭(탭)으로 간주: 선택 처리
        var rr = drag_state.start_r;
        var cc = drag_state.start_c;
        if (rr >= 0 && cc >= 0 &&
            !game_state.is_animating && !game_state.is_clear &&
            !game_state.is_gameover && !game_state.is_paused)
        {
            game_state.cursor_row = rr;
            game_state.cursor_col = cc;
            render_cursor();
            select_tile(rr, cc);
        }
    }
    drag_state.active  = false;
    drag_state.dragged = false;
    drag_state.start_r = -1;
    drag_state.start_c = -1;
}

// 장애물 오버레이 렌더링 (얼음/돌)
function render_obstacles()
{
    // 기존 장애물 DOM 제거
    var olds = board_el.querySelectorAll(".obstacle_overlay");
    var i;
    for (i = 0; i < olds.length; i = i + 1)
    {
        olds[i].parentNode.removeChild(olds[i]);
    }

    for (i = 0; i < game_state.obstacles.length; i = i + 1)
    {
        var ob = game_state.obstacles[i];
        var div = document.createElement("div");
        div.className = "obstacle_overlay";

        if (ob.type === "ice")
        {
            div.classList.add("obstacle_ice");
            div.textContent = SPRITES.ice;
        }
        else if (ob.type === "stone")
        {
            // 돌은 hp가 1 남으면 금 간 외형
            if (ob.hp <= 1)
            {
                div.classList.add("obstacle_stone_cracked");
                div.textContent = SPRITES.stone_cracked;
            }
            else
            {
                div.classList.add("obstacle_stone");
                div.textContent = SPRITES.stone;
            }
        }

        var p = cell_to_px(ob.row, ob.col);
        div.style.left = p.x + "px";
        div.style.top  = p.y + "px";
        board_el.appendChild(div);
    }
}

// 커서 오버레이 렌더링
function render_cursor()
{
    if (!cursor_el)
    {
        cursor_el = document.createElement("div");
        cursor_el.className = "cursor_overlay";
        board_el.appendChild(cursor_el);
    }
    var p = cell_to_px(game_state.cursor_row, game_state.cursor_col);
    cursor_el.style.left = p.x + "px";
    cursor_el.style.top  = p.y + "px";
}

// 좌/우 패널 갱신 (모드별 분기)
function update_panel()
{
    var lv = current_level_data();
    var by_id = function(id) { return document.getElementById(id); };
    var is_ta = (game_state.mode === "time_attack");

    if (by_id("cat_name_label")){ by_id("cat_name_label").textContent = lv.cat_name.toUpperCase(); }
    if (by_id("score_value"))   { by_id("score_value").textContent = game_state.score; }

    if (is_ta)
    {
        // Time Attack: 스테이지=TA, 목표 자리에 BEST 표시, MOVES 자리에 시간
        if (by_id("level_value"))  { by_id("level_value").textContent = "TA"; }
        if (by_id("target_value")) { by_id("target_value").textContent = "  Best: " + saved.time_attack_best; }
        if (by_id("moves_label"))  { by_id("moves_label").textContent = "Time"; }
        if (by_id("moves_value"))  { by_id("moves_value").textContent = format_time(game_state.time_left); }

        // 진행도 바를 시간 잔량으로 사용
        var bar_ta = by_id("progress_fill");
        if (bar_ta)
        {
            var pct_ta = Math.max(0, Math.floor(game_state.time_left / TIME_ATTACK_DURATION * 100));
            bar_ta.style.width = pct_ta + "%";
        }
        return;
    }

    // 스토리/데일리 모드
    if (by_id("level_value"))  { by_id("level_value").textContent = game_state.current_level; }
    if (by_id("target_value")) { by_id("target_value").textContent = " / " + lv.target_score; }
    if (by_id("moves_label"))  { by_id("moves_label").textContent = "Moves"; }
    if (by_id("moves_value"))  { by_id("moves_value").textContent = game_state.moves_left; }

    var bar = by_id("progress_fill");
    if (bar)
    {
        var pct = Math.min(100, Math.floor(game_state.score / lv.target_score * 100));
        bar.style.width = pct + "%";
    }
}

// 초 단위를 0:SS 형식 문자열로 (Time Attack 표시용)
function format_time(sec)
{
    var s = Math.max(0, Math.ceil(sec));
    var mm = Math.floor(s / 60);
    var ss = s % 60;
    return mm + ":" + (ss < 10 ? "0" + ss : ss);
}

// 키 입력 디스패처 (오버레이/게임/메뉴/일시정지 분기)
function handle_key_input(ev)
{
    if (typeof SOUND !== "undefined") { SOUND.init(); }
    if (typeof mark_input === "function") { mark_input(); }

    var key = ev.keyCode;

    // 방향키/Enter/Back 입력 시 키보드 모드 → :hover 비활성화
    // 키 입력 직후 phantom mousemove에 영향받지 않도록 위치 락 초기화
    if (key === 37 || key === 38 || key === 39 || key === 40 ||
        key === 13 || key === 32 || key === 8 || key === 27 ||
        key === 72)
    {
        document.body.classList.add("kb_nav");
        kb_lock_x = -1;
        kb_lock_y = -1;
    }

    // 오버레이가 열려있으면 오버레이 키 처리 우선
    if (is_overlay_open())
    {
        handle_overlay_key(key, ev);
        return;
    }

    // 게임 외 화면(타이틀/레벨선택/마을/데일리)에서는 메뉴 키 처리
    if (game_state.screen !== "game")
    {
        handle_menu_key(key, ev);
        return;
    }

    if (game_state.is_animating || game_state.is_clear || game_state.is_gameover)
    {
        return;
    }

    if (key === 38)
    {
        move_cursor("up");
        ev.preventDefault();
    }
    else if (key === 40)
    {
        move_cursor("down");
        ev.preventDefault();
    }
    else if (key === 37)
    {
        move_cursor("left");
        ev.preventDefault();
    }
    else if (key === 39)
    {
        move_cursor("right");
        ev.preventDefault();
    }
    else if (key === 13 || key === 32)
    {
        select_tile(game_state.cursor_row, game_state.cursor_col);
        ev.preventDefault();
    }
    else if (key === 8 || key === 27)
    {
        // 선택 중이면 취소, 아니면 일시정지 토글
        if (game_state.selected_row >= 0)
        {
            cancel_selection();
        }
        else
        {
            toggle_pause();
        }
        ev.preventDefault();
    }
    else if (key === 72) // H = 힌트
    {
        show_hint();
        ev.preventDefault();
    }
}

// 커서 이동 — 경계에서 반대편으로 순환
function move_cursor(dir)
{
    var size = game_state.grid_size;

    if (dir === "up")
    {
        game_state.cursor_row = game_state.cursor_row - 1;
        if (game_state.cursor_row < 0)
        {
            game_state.cursor_row = size - 1;
        }
    }
    else if (dir === "down")
    {
        game_state.cursor_row = game_state.cursor_row + 1;
        if (game_state.cursor_row >= size)
        {
            game_state.cursor_row = 0;
        }
    }
    else if (dir === "left")
    {
        game_state.cursor_col = game_state.cursor_col - 1;
        if (game_state.cursor_col < 0)
        {
            game_state.cursor_col = size - 1;
        }
    }
    else if (dir === "right")
    {
        game_state.cursor_col = game_state.cursor_col + 1;
        if (game_state.cursor_col >= size)
        {
            game_state.cursor_col = 0;
        }
    }

    render_cursor();
}

// 셀에 장애물이 있는지 확인 (이동/스왑 차단용)
function is_obstacle_blocking(r, c)
{
    var i;
    for (i = 0; i < game_state.obstacles.length; i = i + 1)
    {
        var ob = game_state.obstacles[i];
        if (ob.row === r && ob.col === c)
        {
            return true;
        }
    }
    return false;
}

// 타일 선택 — 첫 선택 시 selected, 두 번째 인접 선택 시 스왑
function select_tile(r, c)
{
    // 장애물 셀은 선택 불가
    if (is_obstacle_blocking(r, c))
    {
        return;
    }

    // 단일 클릭 즉시 발동: 모든 특수 타일 (폭탄/번개/크로스/발바닥/레인보우)
    // 레인보우는 스왑 상대가 없으니 랜덤 색 전체 제거로 처리 (trigger_single_special 내부)
    if (game_state.selected_row < 0)
    {
        var t_here = game_state.grid[r][c];
        if (is_special_type(t_here))
        {
            trigger_single_special(r, c);
            return;
        }
    }

    if (game_state.selected_row < 0)
    {
        // 첫 번째 선택
        game_state.selected_row = r;
        game_state.selected_col = c;
        var el = document.getElementById("tile_" + r + "_" + c);
        if (el)
        {
            el.classList.add("selected");
        }
        SOUND.select();
    }
    else
    {
        var dr = Math.abs(game_state.selected_row - r);
        var dc = Math.abs(game_state.selected_col - c);

        // 같은 위치 재선택 → 선택 취소
        if (dr === 0 && dc === 0)
        {
            cancel_selection();
            return;
        }

        // 인접 셀이면 스왑
        if ((dr === 1 && dc === 0) || (dr === 0 && dc === 1))
        {
            swap_tiles(
                { row: game_state.selected_row, col: game_state.selected_col },
                { row: r, col: c }
            );
        }
        else
        {
            // 비인접: 새 위치로 선택 갱신
            cancel_selection();
            game_state.selected_row = r;
            game_state.selected_col = c;
            var el2 = document.getElementById("tile_" + r + "_" + c);
            if (el2)
            {
                el2.classList.add("selected");
            }
        }
    }
}

// 선택 취소 — 보드의 모든 .selected를 제거 (스왑/낙하로 id가 바뀐 잔존 케이스 대응)
function cancel_selection()
{
    if (board_el)
    {
        var olds = board_el.querySelectorAll(".tile.selected");
        var i;
        for (i = 0; i < olds.length; i = i + 1)
        {
            olds[i].classList.remove("selected");
        }
    }
    game_state.selected_row = -1;
    game_state.selected_col = -1;
}

// 두 셀 위치의 타일 DOM의 위치 + id를 서로 교환
function swap_tile_dom(a, b)
{
    var el_a = document.getElementById("tile_" + a.row + "_" + a.col);
    var el_b = document.getElementById("tile_" + b.row + "_" + b.col);
    if (!el_a || !el_b)
    {
        return;
    }
    var pa = cell_to_px(a.row, a.col);
    var pb = cell_to_px(b.row, b.col);

    el_a.style.left = pb.x + "px";
    el_a.style.top  = pb.y + "px";
    el_a.id = "tile_" + b.row + "_" + b.col;
    el_a.setAttribute("data-row", b.row);
    el_a.setAttribute("data-col", b.col);

    el_b.style.left = pa.x + "px";
    el_b.style.top  = pa.y + "px";
    el_b.id = "tile_" + a.row + "_" + a.col;
    el_b.setAttribute("data-row", a.row);
    el_b.setAttribute("data-col", a.col);
}

// 타일 두 개 교환 (스왑 → 매치체크 → 매치없으면 되돌림)
function swap_tiles(a, b)
{
    if (is_obstacle_blocking(a.row, a.col) || is_obstacle_blocking(b.row, b.col))
    {
        cancel_selection();
        return;
    }

    game_state.is_animating = true;

    // 데이터 교환
    var tmp = game_state.grid[a.row][a.col];
    game_state.grid[a.row][a.col] = game_state.grid[b.row][b.col];
    game_state.grid[b.row][b.col] = tmp;

    swap_tile_dom(a, b);
    cancel_selection();
    clear_hint_display();
    SOUND.swap();

    // 특수 타일이 포함된 스왑이면 즉시 활성화
    var ta = game_state.grid[a.row][a.col];
    var tb = game_state.grid[b.row][b.col];
    if (is_special_type(ta) || is_special_type(tb))
    {
        setTimeout(function()
        {
            handle_special_swap(a, b, ta, tb);
        }, 130);
        return;
    }

    setTimeout(function()
    {
        var matches = check_matches();
        if (matches.length === 0)
        {
            // 매치 없으면 되돌림 (이동 횟수 차감 안 함) — 마스코트 sad 잠시 표시
            var t2 = game_state.grid[a.row][a.col];
            game_state.grid[a.row][a.col] = game_state.grid[b.row][b.col];
            game_state.grid[b.row][b.col] = t2;
            swap_tile_dom(a, b);
            flash_cat_sad(900);
            setTimeout(function()
            {
                game_state.is_animating = false;
            }, 130);
            return;
        }

        // 매치 성공: 이동 횟수 차감
        game_state.moves_left = game_state.moves_left - 1;
        if (game_state.moves_left < 0)
        {
            game_state.moves_left = 0;
        }
        game_state.combo = 0;
        update_panel();

        process_chain(matches);
    }, 200);
}

// 매치 → 제거 → 장애물 → 낙하 → 재매치 체인
function process_chain(matches)
{
    game_state.combo = game_state.combo + 1;
    update_cat_emotion(game_state.combo);

    // 매치 길이별 다른 사운드 (3 / 4 / 5+)
    var max_len = 3;
    if (matches.lines)
    {
        var li;
        for (li = 0; li < matches.lines.length; li = li + 1)
        {
            if (matches.lines[li].length > max_len)
            {
                max_len = matches.lines[li].length;
            }
        }
    }
    if (max_len >= 5)      { SOUND.match5(); }
    else if (max_len === 4){ SOUND.match4(); }
    else                   { SOUND.match3(); }

    if (game_state.combo >= 2)
    {
        SOUND.combo(game_state.combo);
        show_combo_text(game_state.combo);
    }

    // 매치 중심 좌표 추적 (3회 연속 같은 3x3 영역 → 발바닥 생성)
    var center = compute_match_center(matches);
    if (center)
    {
        game_state.combo_centers.push(center);
        if (game_state.combo_centers.length > 3)
        {
            game_state.combo_centers.shift();
        }
        if (game_state.combo_centers.length === 3 && centers_within_3x3(game_state.combo_centers))
        {
            // 가장 최근 매치 중심에 발바닥 생성 예약
            if (!matches.special)
            {
                matches.special = [];
            }
            // 50% 확률로 paw / blast 중 랜덤 (시각적 다양성 + blast는 5x5 강력)
            var spawn_type = (Math.random() < 0.5) ? TYPE_PAW : TYPE_BLAST;
            matches.special.push({ row: center.row, col: center.col, type: spawn_type });
            game_state.combo_centers = [];
        }
    }

    var removed_cells = remove_matches(matches);

    // 제거 애니메이션 후 장애물 처리 + 낙하
    setTimeout(function()
    {
        // 셀 데이터 비우기 + DOM 제거
        var i;
        for (i = 0; i < removed_cells.length; i = i + 1)
        {
            var rc = removed_cells[i];
            game_state.grid[rc.row][rc.col] = 0;
            var el = document.getElementById("tile_" + rc.row + "_" + rc.col);
            if (el)
            {
                el.parentNode.removeChild(el);
            }
        }

        // 특수 타일 생성 (4매치/5매치)
        if (matches.special)
        {
            for (i = 0; i < matches.special.length; i = i + 1)
            {
                var sp = matches.special[i];
                // 기존 타일 DOM 제거 후 특수 타일 생성
                var old_el = document.getElementById("tile_" + sp.row + "_" + sp.col);
                if (old_el)
                {
                    old_el.parentNode.removeChild(old_el);
                }
                game_state.grid[sp.row][sp.col] = sp.type;
                create_tile_dom(sp.row, sp.col, sp.type);
            }
        }

        // 장애물 인접 처리
        check_obstacle(removed_cells);

        // 낙하 후 재매치 (반응속도 개선)
        drop_tiles(function()
        {
            var next = check_matches();
            if (next.length > 0)
            {
                process_chain(next);
                return;
            }
            else
            {
                // 체인 종료
                game_state.combo = 0;
                update_cat_emotion(0);
                game_state.is_animating = false;

                // 점수 도달 시 스테이지 클리어 / 이동 소진 시 Continue 팝업 → 실패
                check_stage_clear();
                if (!game_state.is_clear &&
                    game_state.moves_left === 0 &&
                    game_state.mode !== "time_attack")
                {
                    SOUND.fail();
                    show_continue_prompt();
                }
            }
        });
    }, 250);
}

// 가로/세로 3개 이상 매치 탐색
function check_matches()
{
    var size = game_state.grid_size;
    var marks = [];
    var r, c, k;
    for (r = 0; r < size; r = r + 1)
    {
        marks.push([]);
        for (c = 0; c < size; c = c + 1)
        {
            marks[r].push(false);
        }
    }

    var lines = []; // { cells: [], length: n, dir: 'h'|'v' }

    // 가로 탐색
    for (r = 0; r < size; r = r + 1)
    {
        c = 0;
        while (c < size)
        {
            var t = game_state.grid[r][c];
            if (t <= 0 || is_special_type(t))
            {
                c = c + 1;
                continue;
            }
            var run = 1;
            while (c + run < size && game_state.grid[r][c + run] === t)
            {
                run = run + 1;
            }
            if (run >= 3)
            {
                var cells = [];
                for (k = 0; k < run; k = k + 1)
                {
                    cells.push({ row: r, col: c + k });
                    marks[r][c + k] = true;
                }
                lines.push({ cells: cells, length: run, dir: "h" });
            }
            c = c + run;
        }
    }

    // 세로 탐색
    for (c = 0; c < size; c = c + 1)
    {
        r = 0;
        while (r < size)
        {
            var t2 = game_state.grid[r][c];
            if (t2 <= 0 || is_special_type(t2))
            {
                r = r + 1;
                continue;
            }
            var run2 = 1;
            while (r + run2 < size && game_state.grid[r + run2][c] === t2)
            {
                run2 = run2 + 1;
            }
            if (run2 >= 3)
            {
                var cells2 = [];
                for (k = 0; k < run2; k = k + 1)
                {
                    cells2.push({ row: r + k, col: c });
                    marks[r + k][c] = true;
                }
                lines.push({ cells: cells2, length: run2, dir: "v" });
            }
            r = r + run2;
        }
    }

    // 매치된 셀 좌표 배열
    var result = [];
    for (r = 0; r < size; r = r + 1)
    {
        for (c = 0; c < size; c = c + 1)
        {
            if (marks[r][c])
            {
                result.push({ row: r, col: c });
            }
        }
    }

    // 특수 타일 생성 위치 결정
    // - 4매치 가로 → 가로 폭탄 / 4매치 세로 → 세로 폭탄
    // - 5+매치 직선 → 레인보우
    // - 가로/세로 매치가 한 셀에서 교차 (L자/T자) → 크로스
    var special = [];
    var used_cells = {};
    var i;

    // L자 교차 검출: 가로 매치 셀과 세로 매치 셀의 공통 셀
    var h_cells = {};
    var v_cells = {};
    for (i = 0; i < lines.length; i = i + 1)
    {
        var ln_i = lines[i];
        var k;
        for (k = 0; k < ln_i.cells.length; k = k + 1)
        {
            var key = ln_i.cells[k].row + "_" + ln_i.cells[k].col;
            if (ln_i.dir === "h") { h_cells[key] = ln_i; }
            else                  { v_cells[key] = ln_i; }
        }
    }
    var ck;
    for (ck in h_cells)
    {
        if (v_cells[ck])
        {
            var parts = ck.split("_");
            var rr = parseInt(parts[0], 10);
            var cc = parseInt(parts[1], 10);
            if (!used_cells[ck])
            {
                special.push({ row: rr, col: cc, type: TYPE_CROSS });
                used_cells[ck] = true;
            }
        }
    }

    // 직선 매치 (4 / 5+)
    for (i = 0; i < lines.length; i = i + 1)
    {
        var ln = lines[i];
        var mid = ln.cells[Math.floor(ln.length / 2)];
        var mkey = mid.row + "_" + mid.col;
        if (used_cells[mkey])
        {
            continue;
        }
        if (ln.length >= 5)
        {
            special.push({ row: mid.row, col: mid.col, type: TYPE_RAINBOW });
            used_cells[mkey] = true;
        }
        else if (ln.length === 4)
        {
            var bomb_type = (ln.dir === "h") ? TYPE_BOMB_H : TYPE_BOMB_V;
            special.push({ row: mid.row, col: mid.col, type: bomb_type });
            used_cells[mkey] = true;
        }
    }

    result.lines   = lines;
    result.special = special;
    return result;
}

// 매치된 셀들을 제거 애니메이션 + 점수 누적
// 반환값: 실제로 제거할 셀 좌표 배열 (특수 타일 위치 제외)
function remove_matches(match_arr)
{
    var combo_mult = get_combo_mult(game_state.combo);
    var add_score = 0;

    // 라인 길이별 점수 합산
    var i;
    for (i = 0; i < match_arr.lines.length; i = i + 1)
    {
        var ln = match_arr.lines[i];
        if (ln.length === 3)
        {
            add_score = add_score + 30;
        }
        else if (ln.length === 4)
        {
            add_score = add_score + 60;
        }
        else
        {
            add_score = add_score + 120;
        }
    }
    add_score = Math.floor(add_score * combo_mult);
    game_state.score = game_state.score + add_score;
    update_panel();

    // 특수 타일 생성 위치는 제거 대상에서 제외
    var special_set = {};
    for (i = 0; i < match_arr.special.length; i = i + 1)
    {
        var sp = match_arr.special[i];
        special_set[sp.row + "_" + sp.col] = true;
    }

    var removed = [];
    for (i = 0; i < match_arr.length; i = i + 1)
    {
        var rc = match_arr[i];
        var key = rc.row + "_" + rc.col;
        if (special_set[key])
        {
            continue;
        }
        removed.push(rc);
        // 팝 애니메이션 + 파티클 (강화 연출)
        var el = document.getElementById("tile_" + rc.row + "_" + rc.col);
        if (el)
        {
            el.classList.add("popping");
        }
        var t_color = TILE_COLORS[game_state.grid[rc.row][rc.col]] || "#FFFFFF";
        spawn_particles(rc.row, rc.col, t_color);
    }
    return removed;
}

// 작은 파티클을 셀 중심에서 사방으로 퍼뜨림 (개수 축소: 성능 절감)
function spawn_particles(r, c, color)
{
    var p = cell_to_px(r, c);
    var cx = p.x + 38; // 타일 중심 (90/2 - 14/2)
    var cy = p.y + 38;
    var count = 3;
    var i;
    for (i = 0; i < count; i = i + 1)
    {
        var div = document.createElement("div");
        div.className = "particle";
        div.style.background = color;
        div.style.color = color;
        div.style.left = cx + "px";
        div.style.top  = cy + "px";

        var angle = (Math.PI * 2 / count) * i + Math.random() * 0.6;
        var dist  = 32 + Math.random() * 18;
        div.style.setProperty("--px", Math.cos(angle) * dist + "px");
        div.style.setProperty("--py", Math.sin(angle) * dist + "px");

        board_el.appendChild(div);
        delayed_remove_particle(div, 380);
    }
}

// 지정 시간 후 DOM 제거 (스코프 캡처용 헬퍼 — IIFE 회피)
function delayed_remove_particle(el, ms)
{
    setTimeout(function()
    {
        if (el && el.parentNode) { el.parentNode.removeChild(el); }
    }, ms);
}

// 콤보 배수 반환
function get_combo_mult(combo)
{
    if (combo <= 1) { return 1.0; }
    if (combo === 2) { return 1.5; }
    if (combo === 3) { return 2.0; }
    if (combo === 4) { return 2.5; }
    return 3.0;
}

// 제거된 셀들의 인접 장애물 hp 감소 + 제거 시 고양이 이동
function check_obstacle(removed_cells)
{
    var damaged = {};
    var dirs = [[-1,0],[1,0],[0,-1],[0,1]];
    var i, d;

    for (i = 0; i < removed_cells.length; i = i + 1)
    {
        var rc = removed_cells[i];
        for (d = 0; d < 4; d = d + 1)
        {
            var nr = rc.row + dirs[d][0];
            var nc = rc.col + dirs[d][1];
            var ob = find_obstacle(nr, nc);
            if (ob && !damaged[nr + "_" + nc])
            {
                damaged[nr + "_" + nc] = true;
                ob.hp = ob.hp - 1;
            }
        }
    }

    // hp 0인 장애물 제거 + 점수 지급
    var any_removed = false;
    var keep = [];
    for (i = 0; i < game_state.obstacles.length; i = i + 1)
    {
        var ob2 = game_state.obstacles[i];
        if (ob2.hp <= 0)
        {
            if (ob2.type === "ice")
            {
                game_state.score = game_state.score + 20;
            }
            else if (ob2.type === "stone")
            {
                game_state.score = game_state.score + 50;
            }
            any_removed = true;
        }
        else
        {
            keep.push(ob2);
        }
    }
    game_state.obstacles = keep;
    render_obstacles();
    update_panel();

    // 데미지 받은 장애물이 있으면 피격 사운드
    var k_count = 0;
    var k;
    for (k in damaged) { k_count = k_count + 1; }
    if (k_count > 0)
    {
        SOUND.obstacle();
    }
}

// 좌표에 장애물 있으면 객체 반환, 없으면 null
function find_obstacle(r, c)
{
    var i;
    for (i = 0; i < game_state.obstacles.length; i = i + 1)
    {
        var ob = game_state.obstacles[i];
        if (ob.row === r && ob.col === c)
        {
            return ob;
        }
    }
    return null;
}

// 점수가 목표에 도달하면 스테이지 클리어 (Time Attack은 목표가 없으므로 통과)
function check_stage_clear()
{
    if (game_state.mode === "time_attack")
    {
        return;
    }
    var lv = current_level_data();
    if (game_state.score >= lv.target_score)
    {
        game_state.is_clear = true;
        show_stage_clear();
    }
}

// 스테이지 클리어 연출 + 별점 + 다음 스테이지 안내
function show_stage_clear()
{
    // 좌측 패널 마스코트 — 승리 표정 + 점프 연출
    set_cat_sprite("win");
    var emo = document.getElementById("cat_emotion");
    if (emo)
    {
        emo.style.transition = "transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)";
        emo.style.transform = "translateY(-30px) scale(1.25)";
    }
    SOUND.rescue();

    var lv = current_level_data();
    // 별점: 점수 비율 기준 — 1.5배 이상 ⭐⭐⭐ / 1.2배 이상 ⭐⭐ / 그 외 ⭐
    var ratio = game_state.score / lv.target_score;
    var stars;
    if (ratio >= 1.5)      { stars = 3; }
    else if (ratio >= 1.2) { stars = 2; }
    else                   { stars = 1; }

    var star_str = "";
    var i;
    for (i = 0; i < 3; i = i + 1)
    {
        star_str = star_str + ((i < stars) ? "⭐" : "☆");
    }

    // 별점 / 콜렉션 / 진행도 저장
    var lvl_idx = game_state.current_level - 1;
    while (saved.stars.length <= lvl_idx)
    {
        saved.stars.push(0);
    }
    if (stars > (saved.stars[lvl_idx] || 0))
    {
        saved.stars[lvl_idx] = stars;
    }
    if (saved.collection.indexOf(lv.cat_name) === -1)
    {
        saved.collection.push(lv.cat_name);
    }
    if (game_state.current_level >= saved.current_level &&
        game_state.current_level < LEVELS.length)
    {
        saved.current_level = game_state.current_level + 1;
    }
    save_progress();

    show_overlay(
        "🎉 STAGE " + game_state.current_level + " CLEAR",
        star_str,
        [
            { label: "▶ Next Stage",  action: next_level },
            { label: "↺ Retry",       action: retry_level },
            { label: "🏠 Home",       action: go_home }
        ],
        "clear"
    );
}


// 게임오버 오버레이 — 리워드 광고 시청 후 Retry
function show_gameover()
{
    game_state.is_gameover = true;
    set_cat_sprite("lose");
    var lv = current_level_data();
    var cname = lv.cat_name.toUpperCase();
    show_overlay(
        "🐱 " + cname + " NEEDS YOUR HELP!",
        "Watch an ad to retry!",
        [
            { label: "📺 RETRY (AD)", action: retry_with_rewarded_ad },
            { label: "🏠 HOME",       action: go_home }
        ],
        "gameover"
    );
}

// 리워드 광고 시청 후 현재 레벨 재시작 — 스킵 시 게임오버 화면 복귀
function retry_with_rewarded_ad()
{
    remove_overlay();
    if (typeof GDSDK !== 'undefined' && typeof GDSDK.showRewarded === 'function')
    {
        GDSDK.showRewarded(
            function() { retry_level(); },
            function() { show_gameover(); }
        );
    }
    else
    {
        retry_level();
    }
}

// 이동 횟수 증가 (보상)
function add_moves(n)
{
    game_state.moves_left = game_state.moves_left + n;
    update_panel();
}

// 힌트 증가 (보상) — 최대 3을 넘지 않도록 캡
function add_hint(n)
{
    var MAX_HINTS = 3;
    saved.hints = saved.hints + n;
    if (saved.hints > MAX_HINTS) { saved.hints = MAX_HINTS; }
    game_state.hint_count = saved.hints;
    save_progress();
    update_hint_button();
}

// 다음 레벨로 — 3레벨마다 Midroll 광고 후 다음 스테이지 시작
function next_level()
{
    var cleared = game_state.current_level;
    if (cleared < LEVELS.length)
    {
        game_state.current_level = cleared + 1;
        saved.current_level = game_state.current_level;
        save_progress();
        if (cleared % 3 === 0)
        {
            // 매 3레벨마다 광고 → 콜백으로 다음 게임 시작
            show_interstitial_ad(function()
            {
                start_game(game_state.current_level);
            });
        }
        else
        {
            start_game(game_state.current_level);
        }
    }
    else
    {
        // 모든 레벨 클리어 → 타이틀로 복귀
        go_home();
    }
}

// 현재 레벨 재시작
function retry_level()
{
    start_game(game_state.current_level);
}

// 홈 — 타이틀 화면으로
function go_home()
{
    remove_overlay();
    game_state.mode = "story";
    show_title_screen();
}

// 화면 중앙 오버레이 표시
function show_overlay(title, subtitle, buttons, kind)
{
    remove_overlay();

    var ov = document.createElement("div");
    ov.id = "overlay";
    ov.className = "overlay " + (kind || "");

    var box = document.createElement("div");
    box.className = "overlay_box";

    var t = document.createElement("div");
    t.className = "overlay_title";
    t.textContent = title;
    box.appendChild(t);

    if (subtitle)
    {
        var s = document.createElement("div");
        s.className = "overlay_subtitle";
        s.textContent = subtitle;
        box.appendChild(s);
    }

    var btn_wrap = document.createElement("div");
    btn_wrap.className = "overlay_buttons";

    var i;
    for (i = 0; i < buttons.length; i = i + 1)
    {
        var b = document.createElement("button");
        b.className = "overlay_btn";
        b.textContent = buttons[i].label;
        b.onclick = buttons[i].action;
        bind_hover_focus(b, i, "overlay");
        btn_wrap.appendChild(b);
    }

    box.appendChild(btn_wrap);
    ov.appendChild(box);
    // game_root 안에 붙여야 zoom/좌표계 일치 (body에 붙이면 쏠림 발생)
    var gr = document.getElementById("game_content") || document.body;
    gr.appendChild(ov);

    // 첫 번째 버튼에 포커스 표시
    game_state.overlay_focus = 0;
    update_overlay_focus_visual();
}

// 오버레이 제거
function remove_overlay()
{
    var ov = document.getElementById("overlay");
    if (ov)
    {
        ov.parentNode.removeChild(ov);
    }
}

// 스테이지별 타일 테마 — 5개 슬롯에 어떤 tile{N}.png를 쓸지
// 레벨이 올라갈수록 다른 시각 테마로 자동 전환 (10레벨마다)
var TILE_THEMES = [
    // Lv 1~10  Classic Candy: 하트/물/잎/별/꽃
    { name: "classic", tiles: [8, 12, 10, 9, 11] },
    // Lv 11~20 Cute Pals: 버섯/생선/주황고양이/참치/털실
    { name: "pals",    tiles: [14, 4, 1, 5, 7] },
    // Lv 21~30 Kitty Cafe: 사료봉지/파란생선/타이야키/노란캔/보라고양이
    { name: "cafe",    tiles: [6, 4, 13, 26, 3] },
    // Lv 31~40 Cottage: 캣타워/창문/박스고양이/별/꽃
    { name: "cottage", tiles: [19, 21, 17, 9, 11] },
    // Lv 41~50 Royal Master: 빨강목걸이/물/잎/깃털/꽃
    { name: "royal",   tiles: [16, 12, 10, 27, 11] }
];

// 일반 타일 후보 풀 — 특수 타일(22 paw / 23 lightning / 24 rainbow / 25 cross / 28 blast)은 제외
var TILE_POOL_NORMAL = [
    1,  2,  3,  4,  5,  6,  7,
    8,  9,  10, 11, 12, 13, 14,
    15, 16, 17, 18, 19, 20, 21,
    26, 27
];

// Time Attack용 — 풀에서 중복 없이 n개 랜덤 추출 (Fisher-Yates 셔플)
function pick_random_tiles(n)
{
    var pool = TILE_POOL_NORMAL.slice();
    var i, j, tmp;
    for (i = pool.length - 1; i > 0; i = i - 1)
    {
        j = Math.floor(Math.random() * (i + 1));
        tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    return pool.slice(0, n);
}

// 레벨에 해당하는 테마 반환 (Story 모드용)
function get_theme_for_level(level)
{
    if (!level || level <= 0) { return TILE_THEMES[0]; }
    var idx = Math.floor((level - 1) / 10);
    if (idx < 0) { idx = 0; }
    if (idx >= TILE_THEMES.length) { idx = TILE_THEMES.length - 1; }
    return TILE_THEMES[idx];
}

// CSS 변수에 테마 타일 경로 주입 — :root 변수로 게임/데모 보드 모두 동시 반영
// Time Attack은 매 시작마다 5종 랜덤 추출 / Story는 레벨 기반 고정 테마
function apply_tile_theme(level)
{
    var tiles;
    if (game_state.mode === "time_attack")
    {
        tiles = pick_random_tiles(5);
    }
    else
    {
        tiles = get_theme_for_level(level).tiles;
    }
    var root = document.documentElement;
    var i;
    for (i = 0; i < 5; i = i + 1)
    {
        root.style.setProperty(
            "--tile" + (i + 1) + "-img",
            "url('image/tiles/tile" + tiles[i] + ".png')"
        );
    }
}

// 레벨에 따른 고양이 ID 반환 — 1~5 → cat1, 6~10 → cat2 ... 46~50 → cat10
function get_cat_id_for_level(level)
{
    if (!level || level <= 0) { return 1; }
    var id = Math.ceil(level / 5);
    if (id < 1)  { id = 1; }
    if (id > 10) { id = 10; }
    return id;
}

// 좌측 마스코트 sprite 교체 — emotion ∈ idle/happy/combo/sad/win/lose
// 현재 레벨에 해당하는 cat{N}_{emotion}.png를 background-image로 즉시 적용
function set_cat_sprite(emotion)
{
    var el = document.getElementById("cat_emotion");
    if (!el) { return; }
    var cat_id = get_cat_id_for_level(game_state.current_level);
    el.style.backgroundImage = "url('image/cat/cat" + cat_id + "_" + emotion + ".png')";
    el.setAttribute("data-emotion", emotion);
}

// 좌측 패널 고양이 감정 갱신 — 콤보 수에 따라 sprite 전환
function update_cat_emotion(combo)
{
    var emo;
    if (combo <= 0)        { emo = "idle"; }
    else if (combo === 1)  { emo = "happy"; }
    else                   { emo = "combo"; }   // 2+ 연쇄 = 환호 모션
    set_cat_sprite(emo);
}

// 잠시 sad 표정으로 전환했다가 idle 복귀 — 매치 실패/이동 부족 시 호출
function flash_cat_sad(duration_ms)
{
    set_cat_sprite("sad");
    var dur = (typeof duration_ms === "number") ? duration_ms : 900;
    setTimeout(function()
    {
        // 게임 종료 상태가 아니면 idle로 복귀
        if (!game_state.is_clear && !game_state.is_gameover)
        {
            set_cat_sprite("idle");
        }
    }, dur);
}

// 빈 셀(0) 위 타일을 낙하시키고 빈 자리에 새 타일 보충
// 장애물로 분리된 컬럼의 각 챔버를 독립적으로 처리한다
function drop_tiles(callback)
{
    var size = game_state.grid_size;
    var c;

    for (c = 0; c < size; c = c + 1)
    {
        // 컬럼을 장애물로 분리된 세그먼트(챔버)들로 나눠 처리
        var segment_bottom = size - 1;
        while (segment_bottom >= 0)
        {
            // 장애물 셀들은 건너뜀
            while (segment_bottom >= 0 && is_obstacle_blocking(segment_bottom, c))
            {
                segment_bottom = segment_bottom - 1;
            }
            if (segment_bottom < 0) { break; }

            // 현재 챔버의 위쪽 경계 탐색
            var segment_top = segment_bottom;
            while (segment_top - 1 >= 0 && !is_obstacle_blocking(segment_top - 1, c))
            {
                segment_top = segment_top - 1;
            }

            // 챔버 [segment_top .. segment_bottom] 범위 낙하 + 보충
            drop_segment(segment_top, segment_bottom, c);

            // 다음(상위) 챔버로 이동
            segment_bottom = segment_top - 1;
        }
    }

    // 낙하 애니메이션 종료 후 콜백
    setTimeout(function()
    {
        if (callback)
        {
            callback();
        }
    }, 200);
}

// 단일 챔버 내 타일 낙하 + 빈 자리에 새 타일 생성
function drop_segment(top, bottom, c)
{
    var r;
    var write = bottom;

    // 아래에서 위로 훑으며 기존 타일을 write 위치로 모음
    for (r = bottom; r >= top; r = r - 1)
    {
        if (game_state.grid[r][c] !== 0)
        {
            if (r !== write)
            {
                game_state.grid[write][c] = game_state.grid[r][c];
                game_state.grid[r][c] = 0;

                var el = document.getElementById("tile_" + r + "_" + c);
                if (el)
                {
                    var p = cell_to_px(write, c);
                    el.style.transition = "left 0.18s ease, top 0.18s ease";
                    el.style.left = p.x + "px";
                    el.style.top  = p.y + "px";
                    el.id = "tile_" + write + "_" + c;
                    el.setAttribute("data-row", write);
                    el.setAttribute("data-col", c);
                }
            }
            write = write - 1;
        }
    }

    // 챔버 상단의 빈 자리에 새 타일 생성 (챔버 위에서 슬라이드 인)
    var spawn_y = cell_to_px(Math.max(top - 3, -3), c).y;
    for (r = write; r >= top; r = r - 1)
    {
        if (game_state.grid[r][c] === 0)
        {
            var nt = 1 + Math.floor(Math.random() * 5);
            game_state.grid[r][c] = nt;
            var div = create_tile_dom(r, c, nt);
            if (div)
            {
                var pf = cell_to_px(r, c);
                div.style.transition = "none";
                div.style.left = pf.x + "px";
                div.style.top  = spawn_y + "px";
                void div.offsetWidth;
                div.style.transition = "left 0.18s ease, top 0.18s ease";
                div.style.top = pf.y + "px";
            }
        }
    }
}

// ===== 특수 타일 활성화 =====

// 단일 클릭으로 특수 타일 즉시 발동 (스왑 없이)
// 모든 특수 타일 지원: 폭탄(가로/세로), 크로스, 발바닥, 레인보우
// 레인보우는 스왑 상대가 없으므로 보드 위 일반 타일 색 중 랜덤 1개를 타겟팅
function trigger_single_special(r, c)
{
    if (game_state.is_animating || game_state.is_clear ||
        game_state.is_gameover || game_state.is_paused)
    {
        return;
    }
    if (game_state.moves_left <= 0)
    {
        return;
    }

    var ta = game_state.grid[r][c];
    if (!is_special_type(ta))
    {
        return;
    }

    game_state.is_animating = true;
    game_state.moves_left = game_state.moves_left - 1;
    if (game_state.moves_left < 0) { game_state.moves_left = 0; }
    game_state.combo = 0;
    update_panel();
    clear_hint_display();

    // 즉시 발동 시각 피드백 — 짧은 punch 스케일 (CSS .special_trigger)
    var el = document.getElementById("tile_" + r + "_" + c);
    if (el)
    {
        el.classList.add("special_trigger");
        setTimeout(function()
        {
            if (el && el.parentNode) { el.classList.remove("special_trigger"); }
        }, 160);
    }

    var affected = {};
    var other_type = 0;

    // 레인보우 클릭 발동: 보드에 존재하는 일반 타일 색(1~5) 중 랜덤 1개 선택
    if (ta === TYPE_RAINBOW)
    {
        var palette = {};
        var size = game_state.grid_size;
        var ri, ci;
        for (ri = 0; ri < size; ri = ri + 1)
        {
            for (ci = 0; ci < size; ci = ci + 1)
            {
                var t = game_state.grid[ri][ci];
                if (t >= 1 && t <= 5) { palette[t] = true; }
            }
        }
        var colors = [];
        var k;
        for (k in palette) { colors.push(parseInt(k, 10)); }
        if (colors.length > 0)
        {
            other_type = colors[Math.floor(Math.random() * colors.length)];
        }
    }

    collect_special_effect(r, c, ta, other_type, affected);

    var cells = [];
    var key;
    for (key in affected)
    {
        cells.push(affected[key]);
    }

    if (cells.length === 0)
    {
        game_state.is_animating = false;
        return;
    }

    var fake = cells.slice();
    fake.lines = [{ cells: cells, length: Math.max(5, cells.length), dir: "special" }];
    fake.special = [];

    process_chain(fake);
}

// 스왑에 특수 타일이 포함된 경우 즉시 활성화
function handle_special_swap(a, b, ta, tb)
{
    // 이동 횟수 차감, 콤보 리셋
    game_state.moves_left = game_state.moves_left - 1;
    if (game_state.moves_left < 0) { game_state.moves_left = 0; }
    game_state.combo = 0;
    update_panel();

    var affected = {};

    // 양쪽 특수 모두 활성화 (양쪽이 다 특수인 경우 결합 효과)
    if (is_special_type(ta))
    {
        collect_special_effect(a.row, a.col, ta, tb, affected);
    }
    if (is_special_type(tb))
    {
        collect_special_effect(b.row, b.col, tb, ta, affected);
    }

    // affected → cells 배열로 변환
    var cells = [];
    var key;
    for (key in affected)
    {
        cells.push(affected[key]);
    }

    if (cells.length === 0)
    {
        game_state.is_animating = false;
        return;
    }

    // synthetic matches 구성하여 process_chain에 흘려보냄
    var fake = cells.slice();
    fake.lines = [{ cells: cells, length: Math.max(5, cells.length), dir: "special" }];
    fake.special = [];

    process_chain(fake);
}

// 특정 좌표의 특수 타일 효과를 affected에 누적
// other_type: 스왑 상대의 타입 (레인보우용)
function collect_special_effect(r, c, type, other_type, affected)
{
    var size = game_state.grid_size;
    var i, j;

    affected[r + "_" + c] = { row: r, col: c };

    if (type === TYPE_BOMB_H)
    {
        SOUND.lightning();
        spawn_beam(r, "h");
        for (j = 0; j < size; j = j + 1)
        {
            add_affected_cell(r, j, affected);
        }
    }
    else if (type === TYPE_BOMB_V)
    {
        SOUND.lightning();
        spawn_beam(c, "v");
        for (i = 0; i < size; i = i + 1)
        {
            add_affected_cell(i, c, affected);
        }
    }
    else if (type === TYPE_CROSS)
    {
        SOUND.cross_bomb();
        spawn_beam(r, "h");
        spawn_beam(c, "v");
        for (j = 0; j < size; j = j + 1) { add_affected_cell(r, j, affected); }
        for (i = 0; i < size; i = i + 1) { add_affected_cell(i, c, affected); }
    }
    else if (type === TYPE_RAINBOW)
    {
        SOUND.rainbow_burst();
        // 상대가 일반 색이면 그 색 전체 제거, 아니면 인접 8칸 제거
        if (other_type >= 1 && other_type <= 5)
        {
            for (i = 0; i < size; i = i + 1)
            {
                for (j = 0; j < size; j = j + 1)
                {
                    if (game_state.grid[i][j] === other_type)
                    {
                        add_affected_cell(i, j, affected);
                    }
                }
            }
        }
        else
        {
            for (i = -1; i <= 1; i = i + 1)
            {
                for (j = -1; j <= 1; j = j + 1)
                {
                    add_affected_cell(r + i, c + j, affected);
                }
            }
        }
    }
    else if (type === TYPE_PAW)
    {
        SOUND.paw_bomb();
        // 3x3 영역
        for (i = -1; i <= 1; i = i + 1)
        {
            for (j = -1; j <= 1; j = j + 1)
            {
                add_affected_cell(r + i, c + j, affected);
            }
        }
        // 보너스 점수 — 발바닥 활성화 시 추가 가산
        game_state.score = game_state.score + 200;
    }
    else if (type === TYPE_BLAST)
    {
        // 파란 털실 폭탄 — 5x5 영역, paw보다 강력
        SOUND.cross_bomb();
        for (i = -2; i <= 2; i = i + 1)
        {
            for (j = -2; j <= 2; j = j + 1)
            {
                add_affected_cell(r + i, c + j, affected);
            }
        }
        // 보너스 점수 — 폭발 영역이 큰만큼 추가 가산
        game_state.score = game_state.score + 400;
    }
}

// 셀 좌표가 유효하고 장애물 아니면 affected에 추가
function add_affected_cell(r, c, affected)
{
    var size = game_state.grid_size;
    if (r < 0 || r >= size || c < 0 || c >= size)
    {
        return;
    }
    if (is_obstacle_blocking(r, c))
    {
        return;
    }
    if (game_state.grid[r][c] === 0)
    {
        return;
    }
    affected[r + "_" + c] = { row: r, col: c };
}

// 빛줄기 활성화 연출 (가로/세로)
function spawn_beam(idx, dir)
{
    var beam = document.createElement("div");
    beam.className = (dir === "h") ? "beam_h" : "beam_v";
    var p = (dir === "h") ? cell_to_px(idx, 0) : cell_to_px(0, idx);
    if (dir === "h")
    {
        beam.style.top = p.y + "px";
    }
    else
    {
        beam.style.left = p.x + "px";
    }
    board_el.appendChild(beam);
    setTimeout(function()
    {
        if (beam.parentNode)
        {
            beam.parentNode.removeChild(beam);
        }
    }, 450);
}

// ===== 발바닥 3x3 콤보 감지 =====

// 매치 셀들의 평균 좌표를 중심으로 반환
function compute_match_center(matches)
{
    if (!matches || matches.length === 0)
    {
        return null;
    }
    var sr = 0, sc = 0;
    var i;
    for (i = 0; i < matches.length; i = i + 1)
    {
        sr = sr + matches[i].row;
        sc = sc + matches[i].col;
    }
    return {
        row: Math.round(sr / matches.length),
        col: Math.round(sc / matches.length)
    };
}

// 3개 중심 좌표가 모두 3x3 범위 안에 있는지 확인
function centers_within_3x3(centers)
{
    var min_r = centers[0].row, max_r = centers[0].row;
    var min_c = centers[0].col, max_c = centers[0].col;
    var i;
    for (i = 1; i < centers.length; i = i + 1)
    {
        if (centers[i].row < min_r) { min_r = centers[i].row; }
        if (centers[i].row > max_r) { max_r = centers[i].row; }
        if (centers[i].col < min_c) { min_c = centers[i].col; }
        if (centers[i].col > max_c) { max_c = centers[i].col; }
    }
    return (max_r - min_r) <= 2 && (max_c - min_c) <= 2;
}

// ===== 힌트 시스템 =====

// 힌트 버튼 라벨/상태 갱신
function update_hint_button()
{
    var lbl = document.getElementById("hint_count_label");
    var btn = document.getElementById("hint_btn");
    if (!lbl || !btn) { return; }
    lbl.textContent = "×" + game_state.hint_count;
    if (game_state.hint_count <= 0)
    {
        btn.classList.add("dimmed");
    }
    else
    {
        btn.classList.remove("dimmed");
    }
}

// 힌트 표시 진입점
function show_hint()
{
    if (typeof SOUND !== "undefined") { SOUND.init(); }

    if (game_state.is_animating || game_state.is_clear || game_state.is_gameover)
    {
        return;
    }

    if (game_state.hint_count <= 0)
    {
        show_hint_ad_popup();
        return;
    }

    var swap = find_hint_swap();
    if (!swap)
    {
        // 가능한 매치가 없을 때 (드물지만)
        return;
    }

    game_state.hint_count = game_state.hint_count - 1;
    update_hint_button();
    SOUND.hint();
    display_hint(swap);
}

// BFS: 모든 인접 스왑을 시도해 매치를 만드는 첫 번째 쌍 반환
function find_hint_swap()
{
    var size = game_state.grid_size;
    var r, c;
    for (r = 0; r < size; r = r + 1)
    {
        for (c = 0; c < size; c = c + 1)
        {
            // 오른쪽 스왑
            if (c + 1 < size && try_swap_match(r, c, r, c + 1))
            {
                return { a: { row: r, col: c }, b: { row: r, col: c + 1 } };
            }
            // 아래쪽 스왑
            if (r + 1 < size && try_swap_match(r, c, r + 1, c))
            {
                return { a: { row: r, col: c }, b: { row: r + 1, col: c } };
            }
        }
    }
    return null;
}

// (r1,c1)과 (r2,c2)를 스왑했을 때 매치가 발생하는지 시뮬레이션
function try_swap_match(r1, c1, r2, c2)
{
    if (is_obstacle_blocking(r1, c1) || is_obstacle_blocking(r2, c2))
    {
        return false;
    }
    var t1 = game_state.grid[r1][c1];
    var t2 = game_state.grid[r2][c2];
    if (t1 <= 0 || t2 <= 0)
    {
        return false;
    }
    // 특수 타일이 포함된 스왑은 항상 유효한 힌트
    if (is_special_type(t1) || is_special_type(t2))
    {
        return true;
    }
    game_state.grid[r1][c1] = t2;
    game_state.grid[r2][c2] = t1;
    var matches = check_matches();
    game_state.grid[r1][c1] = t1;
    game_state.grid[r2][c2] = t2;
    return matches.length > 0;
}

// 힌트 시각 표시: 두 셀에 발바닥/화살표 + 3초 후 해제
function display_hint(swap)
{
    clear_hint_display();

    var paw = document.createElement("div");
    paw.className = "hint_paw";
    paw.textContent = "🐾";
    var pa = cell_to_px(swap.a.row, swap.a.col);
    paw.style.left = pa.x + "px";
    paw.style.top  = pa.y + "px";
    paw.id = "_hint_paw";
    board_el.appendChild(paw);

    var arrow = document.createElement("div");
    arrow.className = "hint_arrow";
    var pb = cell_to_px(swap.b.row, swap.b.col);
    arrow.style.left = pb.x + "px";
    arrow.style.top  = pb.y + "px";
    var dr = swap.b.row - swap.a.row;
    var dc = swap.b.col - swap.a.col;
    if (dr === -1)      { arrow.textContent = "⬆"; }
    else if (dr === 1)  { arrow.textContent = "⬇"; }
    else if (dc === -1) { arrow.textContent = "⬅"; }
    else                { arrow.textContent = "➡"; }
    arrow.id = "_hint_arrow";
    board_el.appendChild(arrow);

    if (game_state.hint_timer)
    {
        clearTimeout(game_state.hint_timer);
    }
    game_state.hint_timer = setTimeout(clear_hint_display, 3000);
}

// 힌트 시각 표시 제거 — 발바닥/화살표/타일 흔들림 모두 정리
function clear_hint_display()
{
    var paw = document.getElementById("_hint_paw");
    var arrow = document.getElementById("_hint_arrow");
    if (paw && paw.parentNode) { paw.parentNode.removeChild(paw); }
    if (arrow && arrow.parentNode) { arrow.parentNode.removeChild(arrow); }

    // 자동 힌트 흔들림 강조 제거
    if (board_el)
    {
        var shaking = board_el.querySelectorAll(".tile.hint_target");
        var i;
        for (i = 0; i < shaking.length; i = i + 1)
        {
            shaking[i].classList.remove("hint_target");
        }
    }

    if (typeof auto_hint_active !== "undefined")
    {
        auto_hint_active = false;
    }
    if (game_state.hint_timer)
    {
        clearTimeout(game_state.hint_timer);
        game_state.hint_timer = null;
    }
}

// 힌트 충전 안내 팝업 — 리워드 광고 시청 후 +3 지급
function show_hint_ad_popup()
{
    show_overlay(
        "🐾 CAT WANTS TO HELP!",
        "Watch an ad for 3 hints!",
        [
            { label: "📺 WATCH AD (+3 HINTS)", action: refill_hints_rewarded },
            { label: "✕ CLOSE",                action: remove_overlay }
        ],
        "hint_ad"
    );
}

// 힌트 충전 — 즉시 +3 (보상 지급 후 호출)
function refill_hints()
{
    add_hint(3);
    remove_overlay();
}

// 리워드 광고 시청 후 힌트 충전
function refill_hints_rewarded()
{
    remove_overlay();
    if (typeof GDSDK !== 'undefined' && typeof GDSDK.showRewarded === 'function')
    {
        GDSDK.showRewarded(
            function() { add_hint(3); },
            function() { /* 스킵: 힌트 미지급 */ }
        );
    }
    else
    {
        add_hint(3);
    }
}

// ===== 광고 함수 — gdsdk_wrapper.js(GDSDK)와 연동 =====

// 배너 광고 — AZE는 SDK 내장 배너 사용, DOM placeholder 숨김 유지
function show_banner_ad()
{
    // AZE: GD SDK가 자체 광고 처리 — DOM placeholder 미사용
}

function hide_banner_ad()
{
    // AZE: GD SDK가 자체 광고 처리 — DOM placeholder 미사용
}

// 인터스티셜 / Midroll 광고 — callback은 광고 종료 후 실행
function show_interstitial_ad(callback)
{
    if (typeof GDSDK !== 'undefined' && typeof GDSDK.showAd === 'function')
    {
        GDSDK.showAd(callback);
    }
    else if (typeof callback === 'function')
    {
        callback();
    }
}

// 보상형 광고 — 시청 완료 시 callback 실행
function show_reward_ad(callback)
{
    if (typeof GDSDK !== 'undefined' && typeof GDSDK.showRewarded === 'function')
    {
        GDSDK.showRewarded(callback, function() {});
    }
    else if (typeof callback === 'function')
    {
        callback();
    }
}

// GD SDK 초기화 — gdsdk_wrapper.js에서 자동 로드됨
function init_gd_sdk()
{
    // AZE: platform.js + gdsdk_wrapper.js가 자동 처리
}

// ===== localStorage 저장 / 불러오기 =====

// 저장 데이터를 localStorage에 직렬화
function save_progress()
{
    try
    {
        var data =
        {
            current_level    : saved.current_level,
            stars            : saved.stars,
            collection       : saved.collection,
            coins            : saved.coins,
            hints            : saved.hints,
            time_attack_best : saved.time_attack_best
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
    catch (e)
    {
        // 저장 실패 시 무시
    }
}

// localStorage에서 진행도 로드 — 없으면 초기값
function load_progress()
{
    try
    {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (!raw)
        {
            init_default_save();
            return;
        }
        var d = JSON.parse(raw);
        saved.current_level    = d.current_level || 1;
        saved.stars            = d.stars || [];
        saved.collection       = d.collection || [];
        saved.coins            = d.coins || 0;
        saved.hints            = (typeof d.hints === "number") ? d.hints : 3;
        saved.time_attack_best = d.time_attack_best || 0;
    }
    catch (e)
    {
        init_default_save();
    }
    game_state.hint_count = saved.hints;
}

// 저장 데이터 초기화
function init_default_save()
{
    saved.current_level    = 1;
    saved.stars            = [];
    saved.collection       = [];
    saved.coins            = 0;
    saved.hints            = 3;
    saved.time_attack_best = 0;
    save_progress();
}

// ===== 화면 전환 =====

// 모든 화면 숨김
function hide_all_screens()
{
    // 타이틀 데모 보드도 정지
    if (typeof stop_demo_board === "function") { stop_demo_board(); }
    var ids = ["title_screen", "level_select_screen", "game_container"];
    var i;
    for (i = 0; i < ids.length; i = i + 1)
    {
        var el = document.getElementById(ids[i]);
        if (el) { el.style.display = "none"; }
    }
    // 일시정지/오버레이 잔여 제거
    remove_overlay();
    var pause_el = document.getElementById("pause_overlay");
    if (pause_el && pause_el.parentNode)
    {
        pause_el.parentNode.removeChild(pause_el);
    }
}

// 타이틀 화면 표시 — 메인 메뉴에는 배너 광고 미노출
function show_title_screen()
{
    // Time Attack 타이머가 남아있으면 정리
    if (game_state.time_timer)
    {
        clearInterval(game_state.time_timer);
        game_state.time_timer = null;
    }
    hide_all_screens();
    document.getElementById("title_screen").style.display = "flex";
    game_state.screen = "title";
    game_state.menu_focus = 0;
    bind_screen_hover_focus();
    update_menu_focus_visual();
    hide_banner_ad();
    start_demo_board();
}

// 현재 화면의 메뉴 항목들에 hover→focus 동기화 핸들러 부착
function bind_screen_hover_focus()
{
    var items = get_menu_items();
    var i;
    for (i = 0; i < items.length; i = i + 1)
    {
        // 중복 부착 방지: 이미 부착된 항목은 스킵
        if (items[i]._hover_bound) { continue; }
        items[i]._hover_bound = true;
        bind_hover_focus(items[i], i, "menu");
    }
}

// 게임 시작 첫 클릭 인터스티셜 플래그 (세션당 1회)
var gd_first_start_ad_done = false;

// 스토리 모드 진입 → 첫 1회 Interstitial → 레벨 선택
function enter_story_mode()
{
    if (!gd_first_start_ad_done)
    {
        gd_first_start_ad_done = true;
        show_interstitial_ad(function() { show_level_select(); });
    }
    else
    {
        show_level_select();
    }
}

// 간단 안내 팝업
function show_simple_popup(title, msg)
{
    show_overlay(title, msg,
    [
        { label: "✕ CLOSE", action: remove_overlay }
    ], "info");
}

// 레벨 선택 화면 표시
function show_level_select()
{
    hide_all_screens();
    document.getElementById("level_select_screen").style.display = "flex";
    game_state.screen = "level_select";
    game_state.menu_focus = 0;
    render_level_grid();
    show_banner_ad();
}

// 레벨 그리드 렌더링
function render_level_grid()
{
    var grid = document.getElementById("level_grid");
    grid.innerHTML = "";
    var max_unlocked = saved.current_level;
    var i;
    for (i = 0; i < LEVELS.length; i = i + 1)
    {
        var lvl = LEVELS[i];
        var cell = document.createElement("button");
        cell.className = "level_cell";
        cell.setAttribute("data-menu-idx", i);
        cell.setAttribute("data-level", lvl.level);

        var unlocked = (lvl.level <= max_unlocked);
        if (!unlocked)
        {
            cell.classList.add("locked");
            cell.innerHTML = '<div class="level_lock">🔒</div>' +
                             '<div class="level_num">' + lvl.level + '</div>';
        }
        else
        {
            var stars = saved.stars[i] || 0;
            var sstr = "";
            var k;
            for (k = 0; k < 3; k = k + 1)
            {
                sstr = sstr + (k < stars ? "⭐" : "☆");
            }
            cell.innerHTML = '<div class="level_num">' + lvl.level + '</div>' +
                             '<div class="level_stars">' + sstr + '</div>';
            bind_level_cell(cell, lvl.level);
        }
        grid.appendChild(cell);
    }
    update_menu_focus_visual();
}

// 게임 시작 — 특정 레벨로 (mode는 호출 전 설정)
function start_game(level_num)
{
    hide_all_screens();
    document.getElementById("game_container").style.display = "flex";
    game_state.screen = "game";
    game_state.current_level = level_num;
    game_state.hint_count = saved.hints;
    hide_banner_ad();
    init_game();
}

// 스토리 모드로 시작 (레벨 선택에서 진입)
function start_story_game(level_num)
{
    game_state.mode = "story";
    start_game(level_num);
}

// ===== 일시정지 =====

// 일시정지 토글
function toggle_pause()
{
    if (game_state.screen !== "game") { return; }
    if (game_state.is_clear || game_state.is_gameover) { return; }
    if (game_state.is_paused)
    {
        resume_game();
    }
    else
    {
        pause_game();
    }
}

function pause_game()
{
    game_state.is_paused = true;
    cancel_selection();
    clear_hint_display();

    var ov = document.createElement("div");
    ov.id = "pause_overlay";
    ov.className = "overlay";
    var box = document.createElement("div");
    box.className = "overlay_box";

    var t = document.createElement("div");
    t.className = "overlay_title";
    t.textContent = "⏸ PAUSED";
    box.appendChild(t);

    var btns = document.createElement("div");
    btns.className = "overlay_buttons";

    var actions =
    [
        { label: "▶ RESUME",  fn: resume_game },
        { label: "↺ RESTART", fn: pause_action_restart },
        { label: "💡 HINT",   fn: pause_action_hint },
        { label: "🏠 HOME",   fn: pause_action_home }
    ];
    var i;
    for (i = 0; i < actions.length; i = i + 1)
    {
        var b = document.createElement("button");
        b.className = "overlay_btn";
        b.textContent = actions[i].label;
        b.onclick = actions[i].fn;
        bind_hover_focus(b, i, "overlay");
        btns.appendChild(b);
    }
    box.appendChild(btns);
    ov.appendChild(box);
    // game_root 안에 붙여야 zoom/좌표계 일치
    var gr2 = document.getElementById("game_content") || document.body;
    gr2.appendChild(ov);

    // 첫 버튼 포커스
    game_state.overlay_focus = 0;
    update_overlay_focus_visual();
}

function resume_game()
{
    game_state.is_paused = false;
    var ov = document.getElementById("pause_overlay");
    if (ov && ov.parentNode)
    {
        ov.parentNode.removeChild(ov);
    }
}

// 일시정지 메뉴 액션 (재진입 방지를 위한 별도 함수)
function pause_action_restart()
{
    resume_game();
    retry_level();
}
function pause_action_hint()
{
    resume_game();
    show_hint();
}
function pause_action_home()
{
    resume_game();
    go_home();
}

// ===== 메뉴 키보드 네비게이션 (TV 리모컨) =====

// 현재 화면의 포커스 가능 요소 목록 반환
function get_menu_items()
{
    var sel;
    if (game_state.screen === "title")
    {
        sel = "#title_screen .menu_card";
    }
    else if (game_state.screen === "level_select")
    {
        sel = "#level_grid .level_cell:not(.locked)";
    }
    else
    {
        return [];
    }
    var nodes = document.querySelectorAll(sel);
    var arr = [];
    var i;
    for (i = 0; i < nodes.length; i = i + 1)
    {
        arr.push(nodes[i]);
    }
    return arr;
}

// 포커스 시각 갱신 (focused 클래스) + hover→focus 동기화 바인딩
function update_menu_focus_visual()
{
    var items = get_menu_items();
    var i;
    for (i = 0; i < items.length; i = i + 1)
    {
        items[i].classList.remove("focused");
        // 마우스 hover 시 keyboard focus 동기화 (한 번만 부착)
        if (!items[i]._hover_bound)
        {
            items[i]._hover_bound = true;
            bind_hover_focus(items[i], i, "menu");
        }
    }
    if (items.length === 0) { return; }
    if (game_state.menu_focus >= items.length)
    {
        game_state.menu_focus = items.length - 1;
    }
    if (game_state.menu_focus < 0) { game_state.menu_focus = 0; }
    items[game_state.menu_focus].classList.add("focused");
}

// 메뉴 키 처리
function handle_menu_key(key, ev)
{
    var items = get_menu_items();
    var cols = 1;
    if (game_state.screen === "level_select")
    {
        cols = 10;
    }

    if (key === 38) // ↑
    {
        game_state.menu_focus = game_state.menu_focus - cols;
        if (game_state.menu_focus < 0) { game_state.menu_focus = 0; }
        update_menu_focus_visual();
        ev.preventDefault();
    }
    else if (key === 40) // ↓
    {
        game_state.menu_focus = game_state.menu_focus + cols;
        if (game_state.menu_focus >= items.length) { game_state.menu_focus = items.length - 1; }
        update_menu_focus_visual();
        ev.preventDefault();
    }
    else if (key === 37) // ←
    {
        if (cols > 1)
        {
            game_state.menu_focus = game_state.menu_focus - 1;
            if (game_state.menu_focus < 0) { game_state.menu_focus = 0; }
            update_menu_focus_visual();
        }
        ev.preventDefault();
    }
    else if (key === 39) // →
    {
        if (cols > 1)
        {
            game_state.menu_focus = game_state.menu_focus + 1;
            if (game_state.menu_focus >= items.length) { game_state.menu_focus = items.length - 1; }
            update_menu_focus_visual();
        }
        ev.preventDefault();
    }
    else if (key === 13 || key === 32) // OK
    {
        if (items[game_state.menu_focus])
        {
            items[game_state.menu_focus].click();
        }
        ev.preventDefault();
    }
    else if (key === 8 || key === 27) // Back
    {
        if (game_state.screen !== "title")
        {
            show_title_screen();
        }
        ev.preventDefault();
    }
}

// 셀별 onclick 바인딩 헬퍼 (스코프 캡처용 — IIFE 회피)
function bind_level_cell(cell, level_num)
{
    cell.onclick = function() { start_story_game(level_num); };
}

// 마우스 hover 시 keyboard focus를 그 항목으로 동기화 — 다른 항목 자동 unfocus
function bind_hover_focus(elem, index, kind)
{
    elem.addEventListener("mouseenter", function()
    {
        // 마우스 사용 중이므로 키보드 모드 해제
        document.body.classList.remove("kb_nav");
        kb_lock_x = -1;
        kb_lock_y = -1;

        if (kind === "overlay")
        {
            game_state.overlay_focus = index;
            update_overlay_focus_visual();
        }
        else
        {
            game_state.menu_focus = index;
            update_menu_focus_visual();
        }
    });
}

// ===== 오버레이 포커스 네비게이션 =====

// 오버레이가 화면에 떠있는지
function is_overlay_open()
{
    return document.getElementById("overlay") !== null ||
           document.getElementById("pause_overlay") !== null;
}

// 현재 오버레이의 버튼 목록
function get_overlay_buttons()
{
    var ov = document.getElementById("overlay") || document.getElementById("pause_overlay");
    if (!ov) { return []; }
    var nodes = ov.querySelectorAll(".overlay_btn");
    var arr = [];
    var i;
    for (i = 0; i < nodes.length; i = i + 1) { arr.push(nodes[i]); }
    return arr;
}

// 오버레이 포커스 시각 갱신
function update_overlay_focus_visual()
{
    var btns = get_overlay_buttons();
    var i;
    for (i = 0; i < btns.length; i = i + 1)
    {
        btns[i].classList.remove("focused");
    }
    if (btns.length === 0) { return; }
    if (game_state.overlay_focus >= btns.length) { game_state.overlay_focus = btns.length - 1; }
    if (game_state.overlay_focus < 0) { game_state.overlay_focus = 0; }
    btns[game_state.overlay_focus].classList.add("focused");
}

// 오버레이 키 처리
function handle_overlay_key(key, ev)
{
    var btns = get_overlay_buttons();
    if (btns.length === 0) { return; }

    if (key === 38) // ↑
    {
        game_state.overlay_focus = game_state.overlay_focus - 1;
        if (game_state.overlay_focus < 0) { game_state.overlay_focus = btns.length - 1; }
        update_overlay_focus_visual();
        ev.preventDefault();
    }
    else if (key === 40) // ↓
    {
        game_state.overlay_focus = game_state.overlay_focus + 1;
        if (game_state.overlay_focus >= btns.length) { game_state.overlay_focus = 0; }
        update_overlay_focus_visual();
        ev.preventDefault();
    }
    else if (key === 13 || key === 32) // OK
    {
        btns[game_state.overlay_focus].click();
        ev.preventDefault();
    }
    else if (key === 8 || key === 27) // Back
    {
        // 일시정지 오버레이는 Back으로 닫기, 그 외는 무시
        if (document.getElementById("pause_overlay"))
        {
            resume_game();
        }
        ev.preventDefault();
    }
}

// ===== Time Attack 모드 =====

// Time Attack 진입 — 즉시 게임 시작 (60초 카운트다운)
function enter_time_attack()
{
    if (!gd_first_start_ad_done)
    {
        gd_first_start_ad_done = true;
        show_interstitial_ad(function()
        {
            game_state.mode = "time_attack";
            game_state.current_level = 1;
            game_state.time_left = TIME_ATTACK_DURATION;
            start_game(1);
        });
    }
    else
    {
        game_state.mode = "time_attack";
        game_state.current_level = 1;
        game_state.time_left = TIME_ATTACK_DURATION;
        start_game(1);
    }
}

// 0.1초 단위 타이머 시작 — 일시정지/오버레이 중에는 카운트 안 함
function start_time_attack_timer()
{
    if (game_state.time_timer)
    {
        clearInterval(game_state.time_timer);
    }
    game_state.time_timer = setInterval(function()
    {
        // 일시정지/클리어/오버레이 시 카운트 정지
        if (game_state.is_paused || game_state.is_clear || game_state.is_gameover)
        {
            return;
        }
        if (is_overlay_open())
        {
            return;
        }
        game_state.time_left = game_state.time_left - 0.1;
        if (game_state.time_left <= 0)
        {
            game_state.time_left = 0;
            update_panel();
            end_time_attack();
            return;
        }
        update_panel();
    }, 100);
}

// Time Attack 종료 — 베스트 점수 갱신 + 결과 오버레이
function end_time_attack()
{
    if (game_state.time_timer)
    {
        clearInterval(game_state.time_timer);
        game_state.time_timer = null;
    }
    game_state.is_gameover = true;

    var is_new_best = (game_state.score > saved.time_attack_best);
    if (is_new_best)
    {
        saved.time_attack_best = game_state.score;
        save_progress();
    }
    SOUND.rescue();

    var title = is_new_best ? "🏆 NEW BEST SCORE!" : "⏱ TIME UP!";
    var sub   = "Score: " + game_state.score + "   ·   Best: " + saved.time_attack_best;

    show_overlay(
        title,
        sub,
        [
            { label: "📺 Try Again (AD)", action: time_attack_retry_rewarded },
            { label: "🏠 Home",           action: time_attack_home }
        ],
        "clear"
    );
}

// Time Attack 다시 도전 — Rewarded 광고 시청 후 재시작
function time_attack_retry_rewarded()
{
    remove_overlay();
    if (typeof GDSDK !== 'undefined' && typeof GDSDK.showRewarded === 'function')
    {
        GDSDK.showRewarded(
            function()
            {
                // 시청 완료 → 재시작
                game_state.is_gameover = false;
                enter_time_attack();
            },
            function()
            {
                // 스킵 → 결과 화면 복귀
                end_time_attack();
            }
        );
    }
    else
    {
        game_state.is_gameover = false;
        enter_time_attack();
    }
}

// Time Attack 다시 도전 (내부 호출용)
function time_attack_retry()
{
    remove_overlay();
    game_state.is_gameover = false;
    enter_time_attack();
}

// Time Attack 홈 — 모드 리셋 후 타이틀
function time_attack_home()
{
    if (game_state.time_timer)
    {
        clearInterval(game_state.time_timer);
        game_state.time_timer = null;
    }
    remove_overlay();
    game_state.mode = "story";
    game_state.is_gameover = false;
    show_title_screen();
}

// ===== 콤보 텍스트 (화면 중앙) =====

// 콤보 단계별 라벨
var COMBO_LABELS =
{
    2: "COMBO x2",
    3: "GREAT!",
    4: "AMAZING!"
};

// 콤보 발생 시 화면 중앙에 텍스트 출력 (DOM 1개 재사용)
function show_combo_text(combo)
{
    var text;
    var lv_class;
    if (combo >= 5)
    {
        text = "INSANE!";
        lv_class = "combo_lv5";
    }
    else
    {
        text = COMBO_LABELS[combo];
        lv_class = "combo_lv" + combo;
    }
    if (!text) { return; }

    var el = document.getElementById("combo_text");
    if (!el)
    {
        el = document.createElement("div");
        el.id = "combo_text";
        el.className = "combo_text";
        // game_root 안에 붙여야 zoom/좌표계 일치
        var gr3 = document.getElementById("game_content") || document.body;
        gr3.appendChild(el);
    }
    el.textContent = text;
    // 클래스 리셋 (애니메이션 재시작)
    el.className = "combo_text " + lv_class;
    void el.offsetWidth;
    el.className = "combo_text combo_show " + lv_class;
}

// ===== 자동 힌트 (3초 무입력 시 발동) =====

var last_input_time = 0;
var auto_hint_active = false;
var auto_hint_watcher_started = false;

// 사용자 입력 시각 갱신 — 자동 힌트 타이머 리셋
function mark_input()
{
    last_input_time = Date.now();
    if (auto_hint_active)
    {
        clear_hint_display();
    }
}

// 자동 힌트 watcher 시작 (1회만)
// — 자동 힌트는 튜토리얼 성격으로 스토리 모드 1스테이지에서만 발동
//   2스테이지부터는 메뉴의 힌트 버튼으로만 수동 표시
function start_auto_hint_watcher()
{
    if (auto_hint_watcher_started) { return; }
    auto_hint_watcher_started = true;
    setInterval(function()
    {
        if (game_state.screen !== "game") { return; }
        // 스토리 1스테이지 외에는 자동 힌트 비활성
        if (game_state.mode !== "story" || game_state.current_level !== 1) { return; }
        if (game_state.is_paused || game_state.is_clear || game_state.is_gameover) { return; }
        if (game_state.is_animating) { return; }
        if (is_overlay_open()) { return; }
        if (auto_hint_active) { return; }
        if (Date.now() - last_input_time < 3000) { return; }
        auto_show_hint();
    }, 500);
}

// 자동 힌트 표시 — 힌트 카운트 차감 없음, 2초 후 자동 해제
function auto_show_hint()
{
    var swap = find_hint_swap();
    if (!swap) { return; }

    auto_hint_active = true;
    display_hint(swap);

    // 두 타일에 흔들림 강조 클래스
    var ea = document.getElementById("tile_" + swap.a.row + "_" + swap.a.col);
    var eb = document.getElementById("tile_" + swap.b.row + "_" + swap.b.col);
    if (ea) { ea.classList.add("hint_target"); }
    if (eb) { eb.classList.add("hint_target"); }

    // 기존 3초 타이머를 2초로 덮어씀
    if (game_state.hint_timer) { clearTimeout(game_state.hint_timer); }
    game_state.hint_timer = setTimeout(function()
    {
        clear_hint_display();
    }, 2000);
}

// ===== Continue (게임오버 직전 +5 이동 제안) =====

// moves==0 도달 시 호출 — Continue 사용 가능하면 팝업, 아니면 game over
function show_continue_prompt()
{
    if (game_state.continue_used)
    {
        show_gameover();
        return;
    }
    show_overlay(
        "⏳ Continue?",
        "+5 MOVES",
        [
            { label: "✅ YES — Keep Playing", action: continue_accept },
            { label: "❌ NO — End Game",      action: continue_decline }
        ],
        "info"
    );
}

// Continue 수락 — 보상형 광고 (placeholder) 후 +5 이동
function continue_accept()
{
    show_reward_ad(function()
    {
        game_state.continue_used = true;
        game_state.is_gameover = false;
        game_state.moves_left = game_state.moves_left + 5;
        update_panel();
        remove_overlay();
        last_input_time = Date.now();
    });
}

// Continue 거절 — 기존 게임오버 진입
function continue_decline()
{
    game_state.continue_used = true;
    remove_overlay();
    show_gameover();
}

// ===== 타이틀 데모 보드 (자동 매치 미리보기) =====

var DEMO_GRID_SIZE = 8;
var DEMO_TILE = 64;
var DEMO_GAP  = 6;
var DEMO_PAD  = 12;
var demo_state = { grid: [], timer: null, running: false, busy: false };

// 데모 시작 — 8x8 보드 생성, 주기적 스왑→매치→폭발→낙하 사이클
function start_demo_board()
{
    stop_demo_board();
    var board = document.getElementById("demo_board");
    if (!board) { return; }

    demo_state.running = true;
    demo_state.busy = false;
    demo_init_grid();
    demo_render_grid(board);

    // 2.2초 주기 — 스왑 애니메이션(280ms) + 매치(300ms) + 낙하(400ms) + 여유
    demo_state.timer = setInterval(function()
    {
        if (!demo_state.running || demo_state.busy) { return; }
        demo_step(board);
    }, 2200);
}

// 데모 정지 (다른 화면 진입 시 호출)
function stop_demo_board()
{
    demo_state.running = false;
    if (demo_state.timer)
    {
        clearInterval(demo_state.timer);
        demo_state.timer = null;
    }
}

// 데모 그리드 랜덤 생성 (3매치 회피)
function demo_init_grid()
{
    demo_state.grid = [];
    var r, c;
    for (r = 0; r < DEMO_GRID_SIZE; r = r + 1)
    {
        var row = [];
        for (c = 0; c < DEMO_GRID_SIZE; c = c + 1)
        {
            var avoid = {};
            if (c >= 2 && row[c - 1] === row[c - 2]) { avoid[row[c - 1]] = true; }
            if (r >= 2 && demo_state.grid[r - 1][c] === demo_state.grid[r - 2][c])
            { avoid[demo_state.grid[r - 1][c]] = true; }
            var t;
            do { t = 1 + Math.floor(Math.random() * 5); } while (avoid[t]);
            row.push(t);
        }
        demo_state.grid.push(row);
    }
}

// 데모 그리드 전체 렌더링
function demo_render_grid(board)
{
    board.innerHTML = "";
    var r, c;
    for (r = 0; r < DEMO_GRID_SIZE; r = r + 1)
    {
        for (c = 0; c < DEMO_GRID_SIZE; c = c + 1)
        {
            demo_create_tile(board, r, c, demo_state.grid[r][c]);
        }
    }
}

// 데모 타일 단일 생성 (sprite 배경) — spawn 옵션 (낙하/생성 시 pop-in)
function demo_create_tile(board, r, c, t, do_spawn)
{
    if (t === 0) { return; }
    var div = document.createElement("div");
    div.className = "demo_tile tile_t" + t;
    if (do_spawn) { div.classList.add("spawn"); }
    div.id = "demo_" + r + "_" + c;
    div.style.left = (DEMO_PAD + c * (DEMO_TILE + DEMO_GAP)) + "px";
    div.style.top  = (DEMO_PAD + r * (DEMO_TILE + DEMO_GAP)) + "px";
    board.appendChild(div);
}

// 매치를 만드는 인접 스왑 후보 탐색 (랜덤 1개 반환, 없으면 null)
function demo_find_good_swap()
{
    var candidates = [];
    var r, c, i;
    for (r = 0; r < DEMO_GRID_SIZE; r = r + 1)
    {
        for (c = 0; c < DEMO_GRID_SIZE; c = c + 1)
        {
            var pairs = [];
            if (c < DEMO_GRID_SIZE - 1) { pairs.push({ r2: r, c2: c + 1 }); }
            if (r < DEMO_GRID_SIZE - 1) { pairs.push({ r2: r + 1, c2: c }); }
            for (i = 0; i < pairs.length; i = i + 1)
            {
                var p = pairs[i];
                var t1 = demo_state.grid[r][c];
                var t2 = demo_state.grid[p.r2][p.c2];
                if (t1 === t2) { continue; }
                // 임시 스왑 후 매치 탐색
                demo_state.grid[r][c] = t2;
                demo_state.grid[p.r2][p.c2] = t1;
                var has = demo_find_matches().length > 0;
                demo_state.grid[r][c] = t1;
                demo_state.grid[p.r2][p.c2] = t2;
                if (has) { candidates.push({ a: { r: r, c: c }, b: { r: p.r2, c: p.c2 } }); }
            }
        }
    }
    if (candidates.length === 0) { return null; }
    return candidates[Math.floor(Math.random() * candidates.length)];
}

// 데모 한 스텝: 좋은 스왑 찾기 → 스왑 애니메이션 → 매치 폭발 → 낙하
function demo_step(board)
{
    if (demo_state.busy) { return; }

    var swap = demo_find_good_swap();
    if (!swap)
    {
        // 더 이상 스왑 후보가 없으면 그리드 재생성
        demo_state.busy = true;
        demo_init_grid();
        demo_render_grid(board);
        setTimeout(function() { demo_state.busy = false; }, 300);
        return;
    }

    demo_state.busy = true;
    demo_animate_swap(board, swap, function()
    {
        demo_process_matches(board, function()
        {
            demo_state.busy = false;
        });
    });
}

// 스왑 애니메이션 — 두 타일 위치 + grid + id 동시 교환
function demo_animate_swap(board, swap, done)
{
    var ela = document.getElementById("demo_" + swap.a.r + "_" + swap.a.c);
    var elb = document.getElementById("demo_" + swap.b.r + "_" + swap.b.c);
    if (!ela || !elb) { done(); return; }

    var ax = DEMO_PAD + swap.a.c * (DEMO_TILE + DEMO_GAP);
    var ay = DEMO_PAD + swap.a.r * (DEMO_TILE + DEMO_GAP);
    var bx = DEMO_PAD + swap.b.c * (DEMO_TILE + DEMO_GAP);
    var by = DEMO_PAD + swap.b.r * (DEMO_TILE + DEMO_GAP);

    ela.classList.add("swapping");
    elb.classList.add("swapping");
    ela.style.left = bx + "px";
    ela.style.top  = by + "px";
    elb.style.left = ax + "px";
    elb.style.top  = ay + "px";

    var t1 = demo_state.grid[swap.a.r][swap.a.c];
    demo_state.grid[swap.a.r][swap.a.c] = demo_state.grid[swap.b.r][swap.b.c];
    demo_state.grid[swap.b.r][swap.b.c] = t1;
    ela.id = "demo_" + swap.b.r + "_" + swap.b.c;
    elb.id = "demo_" + swap.a.r + "_" + swap.a.c;

    setTimeout(function()
    {
        if (ela) { ela.classList.remove("swapping"); }
        if (elb) { elb.classList.remove("swapping"); }
        done();
    }, 320);
}

// 매치 폭발 처리 + 스파클 파티클
function demo_process_matches(board, done)
{
    var matched = demo_find_matches();
    if (matched.length === 0) { done(); return; }

    var i;
    for (i = 0; i < matched.length; i = i + 1)
    {
        var rc = matched[i];
        var el = document.getElementById("demo_" + rc.row + "_" + rc.col);
        if (el) { el.classList.add("popping"); }
        demo_spawn_sparks(board, rc.row, rc.col);
    }

    setTimeout(function()
    {
        for (i = 0; i < matched.length; i = i + 1)
        {
            var rc2 = matched[i];
            demo_state.grid[rc2.row][rc2.col] = 0;
            var el2 = document.getElementById("demo_" + rc2.row + "_" + rc2.col);
            if (el2 && el2.parentNode) { el2.parentNode.removeChild(el2); }
        }
        // 낙하 + 보충
        demo_drop_and_fill(board);
        setTimeout(function() { done(); }, 380);
    }, 320);
}

// 폭발 위치에 스파클 4개 분사
function demo_spawn_sparks(board, r, c)
{
    var cx = DEMO_PAD + c * (DEMO_TILE + DEMO_GAP) + DEMO_TILE / 2;
    var cy = DEMO_PAD + r * (DEMO_TILE + DEMO_GAP) + DEMO_TILE / 2;
    var dirs = [
        { sx:  28, sy: -28 },
        { sx: -28, sy: -28 },
        { sx:  28, sy:  28 },
        { sx: -28, sy:  28 }
    ];
    var i;
    for (i = 0; i < dirs.length; i = i + 1)
    {
        var s = document.createElement("div");
        s.className = "demo_spark";
        s.style.left = (cx - 4) + "px";
        s.style.top  = (cy - 4) + "px";
        s.style.setProperty("--sx", dirs[i].sx + "px");
        s.style.setProperty("--sy", dirs[i].sy + "px");
        board.appendChild(s);
        (function(elS)
        {
            setTimeout(function()
            {
                if (elS && elS.parentNode) { elS.parentNode.removeChild(elS); }
            }, 500);
        })(s);
    }
}

// 데모 매치 탐색 (가로/세로 3+)
function demo_find_matches()
{
    var marks = [];
    var r, c, k;
    for (r = 0; r < DEMO_GRID_SIZE; r = r + 1)
    {
        marks.push([]);
        for (c = 0; c < DEMO_GRID_SIZE; c = c + 1) { marks[r].push(false); }
    }
    // 가로
    for (r = 0; r < DEMO_GRID_SIZE; r = r + 1)
    {
        c = 0;
        while (c < DEMO_GRID_SIZE)
        {
            var t = demo_state.grid[r][c];
            if (t <= 0) { c = c + 1; continue; }
            var run = 1;
            while (c + run < DEMO_GRID_SIZE && demo_state.grid[r][c + run] === t) { run = run + 1; }
            if (run >= 3) { for (k = 0; k < run; k = k + 1) { marks[r][c + k] = true; } }
            c = c + run;
        }
    }
    // 세로
    for (c = 0; c < DEMO_GRID_SIZE; c = c + 1)
    {
        r = 0;
        while (r < DEMO_GRID_SIZE)
        {
            var t2 = demo_state.grid[r][c];
            if (t2 <= 0) { r = r + 1; continue; }
            var run2 = 1;
            while (r + run2 < DEMO_GRID_SIZE && demo_state.grid[r + run2][c] === t2) { run2 = run2 + 1; }
            if (run2 >= 3) { for (k = 0; k < run2; k = k + 1) { marks[r + k][c] = true; } }
            r = r + run2;
        }
    }
    var result = [];
    for (r = 0; r < DEMO_GRID_SIZE; r = r + 1)
    {
        for (c = 0; c < DEMO_GRID_SIZE; c = c + 1)
        {
            if (marks[r][c]) { result.push({ row: r, col: c }); }
        }
    }
    return result;
}

// 데모 낙하 + 새 타일 보충
function demo_drop_and_fill(board)
{
    var c, r;
    for (c = 0; c < DEMO_GRID_SIZE; c = c + 1)
    {
        var write = DEMO_GRID_SIZE - 1;
        for (r = DEMO_GRID_SIZE - 1; r >= 0; r = r - 1)
        {
            if (demo_state.grid[r][c] !== 0)
            {
                if (r !== write)
                {
                    demo_state.grid[write][c] = demo_state.grid[r][c];
                    demo_state.grid[r][c] = 0;
                    var el = document.getElementById("demo_" + r + "_" + c);
                    if (el)
                    {
                        el.style.transition = "left 0.3s ease, top 0.3s ease";
                        el.style.top = (DEMO_PAD + write * (DEMO_TILE + DEMO_GAP)) + "px";
                        el.id = "demo_" + write + "_" + c;
                    }
                }
                write = write - 1;
            }
        }
        // 보충 — spawn 애니메이션 적용
        for (r = write; r >= 0; r = r - 1)
        {
            if (demo_state.grid[r][c] === 0)
            {
                var nt = 1 + Math.floor(Math.random() * 5);
                demo_state.grid[r][c] = nt;
                demo_create_tile(board, r, c, nt, true);
            }
        }
    }
}

// ===== 부트스트랩 =====

window.onload = function()
{
    // 부팅 시 키보드 이벤트 바인딩 (모든 화면에서 동작)
    document.addEventListener("keydown", handle_key_input);

    // 마우스 이동 시 키보드 모드 해제 — 단, 키 입력 직후 phantom mousemove는 무시
    // 처음 한 번은 위치를 기록만 하고, 그 이후 6px 이상 이동해야 해제
    document.addEventListener("mousemove", function(ev)
    {
        if (!document.body.classList.contains("kb_nav")) { return; }
        if (kb_lock_x < 0)
        {
            kb_lock_x = ev.clientX;
            kb_lock_y = ev.clientY;
            return;
        }
        var dx = Math.abs(ev.clientX - kb_lock_x);
        var dy = Math.abs(ev.clientY - kb_lock_y);
        if (dx > 6 || dy > 6)
        {
            document.body.classList.remove("kb_nav");
            kb_lock_x = -1;
            kb_lock_y = -1;
        }
    });

    // 마우스 다운(클릭) 시 즉시 키보드 모드 해제
    document.addEventListener("mousedown", function()
    {
        document.body.classList.remove("kb_nav");
        kb_lock_x = -1;
        kb_lock_y = -1;
    });

    // 게임 보드 드래그 — 문서 레벨에서 mousemove/mouseup 추적
    document.addEventListener("mousemove", function(ev)
    {
        tile_pointer_move(ev.clientX, ev.clientY);
    });
    document.addEventListener("mouseup", function()
    {
        tile_pointer_up();
    });
    document.addEventListener("touchmove", function(ev)
    {
        if (ev.touches && ev.touches.length > 0)
        {
            tile_pointer_move(ev.touches[0].clientX, ev.touches[0].clientY);
        }
    }, { passive: true });
    document.addEventListener("touchend", function()
    {
        tile_pointer_up();
    });

    init_gd_sdk();
    load_progress();
    show_title_screen();
};
