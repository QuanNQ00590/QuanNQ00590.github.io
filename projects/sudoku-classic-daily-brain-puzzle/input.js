// ─── 입력 모드 추적 ───────────────────────────────────────────
// 'remote' = 키보드, 'mouse' = 마우스
// 마우스 모드일 때 focused 클래스를 버튼에 표시하지 않는다
var g_input_mode = 'remote';

// 숫자 선택 팝업 상태 ─────────────────────────────────────────
var g_picker_open = false;
var g_picker_sel  = 4;       // 0~8: 숫자 1~9, 9: 지우기, 10: 메모, 11: 힌트, 12: 닫기

// ─── 게임 결과 모달 상태 ─────────────────────────────────────
// 게임 오버: 0=Retry, 1=Difficulty, 2=✕ / Complete: 0=Difficulty, 1=✕
var g_modal_open   = false;
var g_modal_cursor = 0;

// 현재 모달 버튼 리스트를 게임 결과(승/패)에 따라 결정한다
function get_modal_btn_list()
{
    if (typeof g_last_result_is_win !== 'undefined' && g_last_result_is_win === false)
    {
        return ['modal_retry', 'modal_diff', 'modal_close'];
    }
    return ['modal_diff', 'modal_close'];
}

// ─── 난이도 화면 커서 ─────────────────────────────────────────
// 0=easy, 1=medium, 2=hard, 3=expert, 4=뒤로버튼
var g_diff_cursor      = 0;
var g_diff_prev_card   = 2;
var DIFF_ORDER         = ['easy', 'medium', 'hard', 'expert'];

// ─── 일시정지 오버레이 상태 ──────────────────────────────────
// 레이아웃: [0:Resume]   [1:Sound]
//           [2:Diff]     [3:Home]
var g_pause_open   = false;
var g_pause_cursor = 0;
var PAUSE_BTNS     = ['pause_resume', 'pause_sound', 'pause_diff', 'pause_home'];

// ─── 게임 화면 포커스 ─────────────────────────────────────────
// 'board' = 보드 셀 조작, 'actions' = 하단 버튼 바 조작
var g_game_focus    = 'board';
var g_action_cursor = 0;
var ACTION_BTNS     = ['btn_pause'];

// ─── 전역 키 이벤트 진입점 ────────────────────────────────────

// 현재 화면과 팝업 상태에 따라 키 입력을 분기한다
function on_key_down(e)
{
    var key = e.key !== undefined ? e.key : e.keyCode;
    var k   = e.keyCode;

    // 키 입력이 감지되면 키보드 모드로 전환하고 focused 상태를 복원한다
    if (g_input_mode !== 'remote')
    {
        g_input_mode = 'remote';
        refresh_focus();
    }

    // Back/ESC 키 (ESC=27, Backspace=8) — 일반 브라우저 환경
    if (k === 27 || k === 8)
    {
        e.preventDefault();

        // 숫자 선택 팝업 열려있으면 닫기
        if (g_picker_open)
        {
            close_picker();
            return;
        }

        // 결과 모달 열려있으면 메인으로
        if (g_modal_open)
        {
            hide_modal();
            go_to_main();
            return;
        }

        // pause 메뉴 열려있으면 Resume
        if (g_pause_open)
        {
            resume_game();
            return;
        }

        // 게임 진행 중 → pause
        if (g_current_screen === 'game' && !g_game_over)
        {
            pause_game();
            return;
        }

        // 난이도 선택 화면 → 메인으로
        if (g_current_screen === 'diff')
        {
            go_to_main();
            return;
        }

        return;
    }

    // 결과 모달이 열려있으면 최우선 처리
    if (g_modal_open)
    {
        handle_modal_key(key, e);
        return;
    }

    if (g_pause_open)
    {
        handle_pause_key(key, e);
        return;
    }

    if (g_picker_open)
    {
        handle_picker_key(key, e);
        return;
    }

    if (g_current_screen === 'main')
    {
        handle_main_key(key, e);
    }
    else if (g_current_screen === 'diff')
    {
        handle_diff_key(key, e);
    }
    else if (g_current_screen === 'game')
    {
        handle_game_key(key, e);
    }
}


// ─── 모달 키 처리 ────────────────────────────────────────────

// 결과 모달이 열린 상태에서 키 입력을 처리한다
function handle_modal_key(key, e)
{
    var btns = get_modal_btn_list();

    if (key === 'ArrowLeft' || key === 37)
    {
        e.preventDefault();
        if (g_modal_cursor > 0)
        {
            g_modal_cursor--;
            if (typeof SFX !== 'undefined') { SFX.focus(); }
            render_modal_cursor();
        }
    }
    else if (key === 'ArrowRight' || key === 39)
    {
        e.preventDefault();
        if (g_modal_cursor < btns.length - 1)
        {
            g_modal_cursor++;
            if (typeof SFX !== 'undefined') { SFX.focus(); }
            render_modal_cursor();
        }
    }
    else if (key === 'Enter' || key === 13)
    {
        e.preventDefault();
        if (typeof SFX !== 'undefined') { SFX.confirm(); }
        activate_modal_btn();
    }
}

// 포커스된 모달 버튼을 실행한다
function activate_modal_btn()
{
    var btns = get_modal_btn_list();
    var id   = btns[g_modal_cursor];

    if (id === 'modal_retry')
    {
        // Rewarded 광고 후 같은 퍼즐 이어하기
        retry_game();
    }
    else if (id === 'modal_diff')
    {
        hide_modal();
        go_to_diff_screen();
    }
    else
    {
        hide_modal();
        go_to_main();
    }
}

// 모달 버튼의 focused 클래스를 갱신한다
function render_modal_cursor()
{
    var btns = get_modal_btn_list();
    var i, el;

    // 모든 모달 버튼에서 focused 제거 (숨겨진 retry 포함)
    var all = ['modal_retry', 'modal_diff', 'modal_close'];
    for (i = 0; i < all.length; i++)
    {
        el = document.getElementById(all[i]);
        if (!el) continue;
        el.className = el.className.replace(/\bfocused\b/g, '').trim();
    }

    if (g_input_mode !== 'remote') { return; }

    el = document.getElementById(btns[g_modal_cursor]);
    if (el) { el.className = el.className + ' focused'; }
}

// ─── 일시정지 오버레이 키 처리 ───────────────────────────────
// 레이아웃: [0:Resume]    [1:Sound]
//           [2:Diff]      [3:Home]

// 이동 맵 — 각 인덱스의 {up, down, left, right} 이웃 (null = 이동 없음)
var PAUSE_NAV =
[
    { up: null, down: 2,    left: null, right: 1    },   // 0 Resume
    { up: null, down: 3,    left: 0,    right: null },   // 1 Sound
    { up: 0,    down: null, left: null, right: 3    },   // 2 Difficulty
    { up: 1,    down: null, left: 2,    right: null }    // 3 Home
];

// 현재 포커스를 목표 인덱스로 이동하고 포커스 사운드를 재생한다
function move_pause_focus(target)
{
    if (target === null) { return; }
    g_pause_cursor = target;
    if (typeof SFX !== 'undefined') { SFX.focus(); }
    render_pause_cursor();
}

// 일시정지 오버레이가 열린 상태에서 키 입력을 처리한다
function handle_pause_key(key, e)
{
    var nav = PAUSE_NAV[g_pause_cursor];

    if (key === 'ArrowLeft' || key === 37)
    {
        e.preventDefault();
        move_pause_focus(nav.left);
    }
    else if (key === 'ArrowRight' || key === 39)
    {
        e.preventDefault();
        move_pause_focus(nav.right);
    }
    else if (key === 'ArrowUp' || key === 38)
    {
        e.preventDefault();
        move_pause_focus(nav.up);
    }
    else if (key === 'ArrowDown' || key === 40)
    {
        e.preventDefault();
        move_pause_focus(nav.down);
    }
    else if (key === 'Enter' || key === 13)
    {
        e.preventDefault();
        activate_pause_btn();
    }
}

// 포커스된 pause 버튼을 실행한다
function activate_pause_btn()
{
    if (g_pause_cursor === 0)
    {
        // Resume
        resume_game();
    }
    else if (g_pause_cursor === 1)
    {
        // Sound 토글 — pause 유지
        toggle_sound_setting();
    }
    else if (g_pause_cursor === 2)
    {
        // Difficulty
        if (typeof SFX !== 'undefined') { SFX.confirm(); }
        resume_game();
        go_to_diff_screen();
    }
    else
    {
        // Home
        if (typeof SFX !== 'undefined') { SFX.confirm(); }
        resume_game();
        go_to_main();
    }
}

// Sound 버튼 라벨을 갱신한다
function update_sound_btn_label()
{
    var el = document.getElementById('pause_sound');
    if (!el) return;
    var on = (typeof SFX !== 'undefined') ? SFX.enabled : true;
    el.textContent = 'Sound: ' + (on ? 'ON' : 'OFF');
}

// Sound 설정을 토글하고 라벨을 갱신한다
function toggle_sound_setting()
{
    if (typeof SFX === 'undefined') return;
    SFX.toggle();
    update_sound_btn_label();
    render_pause_cursor();
}

// 일시정지 버튼의 focused 클래스를 갱신한다
function render_pause_cursor()
{
    var i, el;
    for (i = 0; i < PAUSE_BTNS.length; i++)
    {
        el = document.getElementById(PAUSE_BTNS[i]);
        if (!el) continue;
        el.className = el.className.replace(/\bfocused\b/g, '').trim();
        if (i === g_pause_cursor && g_input_mode === 'remote')
        {
            el.className = el.className + ' focused';
        }
    }
}

// ─── 메인 화면 키 처리 ───────────────────────────────────────

// Enter/OK 로 Start
function handle_main_key(key, e)
{
    if (Date.now() - g_menu_transition_ts < 120) { return; }

    if (key === 'Enter' || key === 13 || key === ' ' || key === 32)
    {
        e.preventDefault();
        if (typeof SFX !== 'undefined') { SFX.confirm(); }
        menu_start_game();
    }
}

// ─── 난이도 선택 화면 키 처리 ────────────────────────────────
// 레이아웃:  [0:easy] [1:medium]
//            [2:hard] [3:expert]
//               [4: 뒤로]

function handle_diff_key(key, e)
{
    var prev = g_diff_cursor;

    if (key === 'ArrowRight' || key === 39)
    {
        e.preventDefault();
        if (g_diff_cursor < 4 && g_diff_cursor % 2 === 0) { g_diff_cursor++; }
    }
    else if (key === 'ArrowLeft' || key === 37)
    {
        e.preventDefault();
        if (g_diff_cursor < 4 && g_diff_cursor % 2 === 1) { g_diff_cursor--; }
    }
    else if (key === 'ArrowDown' || key === 40)
    {
        e.preventDefault();
        if (g_diff_cursor <= 1) { g_diff_cursor += 2; }
        else if (g_diff_cursor <= 3)
        {
            g_diff_prev_card = g_diff_cursor;
            g_diff_cursor    = 4;
        }
    }
    else if (key === 'ArrowUp' || key === 38)
    {
        e.preventDefault();
        if (g_diff_cursor === 4) { g_diff_cursor = g_diff_prev_card; }
        else if (g_diff_cursor >= 2) { g_diff_cursor -= 2; }
    }
    else if (key === 'Enter' || key === 13)
    {
        e.preventDefault();
        if (typeof SFX !== 'undefined') { SFX.confirm(); }
        if (g_diff_cursor === 4) { go_to_main(); }
        else                     { new_game(DIFF_ORDER[g_diff_cursor]); }
        return;
    }
    else { return; }

    if (prev !== g_diff_cursor && typeof SFX !== 'undefined') { SFX.focus(); }
    render_diff_cursor();
}

// ─── 게임 화면 키 처리 ───────────────────────────────────────

function handle_game_key(key, e)
{
    if (g_game_focus === 'board')
    {
        handle_board_key(key, e);
    }
    else
    {
        handle_action_key(key, e);
    }
}

// 보드 포커스 상태의 키 처리
function handle_board_key(key, e)
{
    if (key === 'ArrowUp' || key === 38)
    {
        e.preventDefault();
        select_cell(Math.max(0, g_sel_r - 1), g_sel_c);
    }
    else if (key === 'ArrowDown' || key === 40)
    {
        e.preventDefault();
        if (g_sel_r < 8)
        {
            select_cell(g_sel_r + 1, g_sel_c);
        }
        else
        {
            // 보드 맨 아랫행에서 아래 → 액션 바로 포커스 이동
            g_game_focus    = 'actions';
            g_action_cursor = col_to_action_idx(g_sel_c);
            apply_action_focus();
        }
    }
    else if (key === 'ArrowLeft' || key === 37)
    {
        e.preventDefault();
        select_cell(g_sel_r, Math.max(0, g_sel_c - 1));
    }
    else if (key === 'ArrowRight' || key === 39)
    {
        e.preventDefault();
        select_cell(g_sel_r, Math.min(8, g_sel_c + 1));
    }
    else if (key === 'Enter' || key === 13)
    {
        e.preventDefault();
        open_picker();
    }
    else if (key === 'Backspace' || key === 8 ||
             key === 'Delete'    || key === 46)
    {
        erase_cell();
    }
    else if (key === 'n' || key === 'N')
    {
        toggle_note_mode();
    }
    else if (key === 'z' && (e.ctrlKey || e.metaKey))
    {
        e.preventDefault();
        undo_action();
    }
    else if (key >= '1' && key <= '9')
    {
        input_number(parseInt(key, 10));
    }
}

// 액션 바 포커스 상태의 키 처리
function handle_action_key(key, e)
{
    if (key === 'ArrowLeft' || key === 37)
    {
        e.preventDefault();
        if (g_action_cursor > 0)
        {
            g_action_cursor--;
            apply_action_focus();
        }
    }
    else if (key === 'ArrowRight' || key === 39)
    {
        e.preventDefault();
        if (g_action_cursor < ACTION_BTNS.length - 1)
        {
            g_action_cursor++;
            apply_action_focus();
        }
    }
    else if (key === 'ArrowUp' || key === 38)
    {
        e.preventDefault();
        // 액션 바 → 보드로 포커스 복귀
        g_game_focus = 'board';
        apply_action_focus();
    }
    else if (key === 'ArrowDown' || key === 40)
    {
        e.preventDefault();
    }
    else if (key === 'Enter' || key === 13)
    {
        e.preventDefault();
        activate_action_btn();
    }
}

// 보드 열 위치를 액션 버튼 인덱스로 변환한다 (Pause 버튼 하나뿐)
function col_to_action_idx(col)
{
    return 0;
}

// 현재 포커스된 액션 버튼을 실행한다
function activate_action_btn()
{
    pause_game();
}

// ─── 포커스 렌더링 ────────────────────────────────────────────

// 액션 버튼의 focused 클래스를 적용 또는 제거한다
function apply_action_focus()
{
    var i, el, base;
    for (i = 0; i < ACTION_BTNS.length; i++)
    {
        el = document.getElementById(ACTION_BTNS[i]);
        if (!el) continue;

        base = el.className.replace(/\bfocused\b/g, '').trim();
        if (g_input_mode === 'remote' && g_game_focus === 'actions' && i === g_action_cursor)
        {
            el.className = base + ' focused';
        }
        else
        {
            el.className = base;
        }
    }
}

// 난이도 카드와 뒤로 버튼의 focused 클래스를 갱신한다
function render_diff_cursor()
{
    var i, el;
    var use_focus = (g_input_mode === 'remote');

    for (i = 0; i < DIFF_ORDER.length; i++)
    {
        el = document.getElementById('diff_card_' + DIFF_ORDER[i]);
        el.className = (use_focus && i === g_diff_cursor) ? 'diff_card focused' : 'diff_card';
    }

    el = document.getElementById('btn_back_main');
    el.className = (use_focus && g_diff_cursor === 4) ? 'back_btn focused' : 'back_btn';
}

// ─── 숫자 선택 팝업 ──────────────────────────────────────────

// 숫자 선택 팝업을 열고 중앙(5번)으로 커서를 초기화한다
function open_picker()
{
    if (g_game_over) return;
    if (g_sel_r < 0 || g_sel_c < 0) return;
    if (g_given[g_sel_r][g_sel_c]) return;

    g_picker_open = true;
    g_picker_sel  = 4;
    if (typeof SFX !== 'undefined') { SFX.popup(); }
    document.getElementById('picker_overlay').className = 'picker_overlay';

    var pb = document.getElementById('picker_box');
    pb.style.animation = 'none';
    void pb.offsetWidth;
    pb.style.animation = '';

    render_picker();
}

// 숫자 선택 팝업을 닫는다
function close_picker()
{
    g_picker_open = false;
    document.getElementById('picker_overlay').className = 'picker_overlay hidden';
}

// 팝업 포커스 강조를 갱신한다
function render_picker()
{
    var btns  = document.querySelectorAll('.picker_btn');
    var erase = document.getElementById('picker_erase');
    var note  = document.getElementById('picker_note');
    var hint  = document.getElementById('picker_hint');
    var close = document.getElementById('picker_close');
    var i, note_base;
    var rf = (g_input_mode === 'remote');

    for (i = 0; i < btns.length; i++)
    {
        btns[i].className = (rf && i === g_picker_sel) ? 'picker_btn focused' : 'picker_btn';
    }

    erase.className = 'picker_erase_btn' + (rf && g_picker_sel === 9 ? ' focused' : '');

    note_base = g_note_mode ? 'picker_action_btn active' : 'picker_action_btn';
    note.className  = (rf && g_picker_sel === 10) ? note_base + ' focused' : note_base;
    var hint_base = (g_hints_left <= 0) ? 'picker_action_btn hint_disabled' : 'picker_action_btn';
    hint.className  = (rf && g_picker_sel === 11) ? hint_base + ' focused' : hint_base;
    close.className = 'picker_action_btn picker_close_btn' + (rf && g_picker_sel === 12 ? ' focused' : '');

    var count_el = document.getElementById('hint_count');
    if (count_el) { count_el.textContent = '(' + g_hints_left + ')'; }
}

// 팝업에서 현재 선택을 확정한다
function confirm_picker()
{
    var num;
    if (g_picker_sel === 9)
    {
        close_picker();
        erase_cell();
    }
    else if (g_picker_sel === 10)
    {
        toggle_note_mode();
        render_picker();
    }
    else if (g_picker_sel === 11)
    {
        // Hint — 소진 시 use_hint() 안에서 Rewarded 광고 요청
        close_picker();
        use_hint();
    }
    else if (g_picker_sel === 12)
    {
        close_picker();
    }
    else
    {
        num = g_picker_sel + 1;
        close_picker();
        input_number(num);
    }
}

// 팝업 열림 상태에서 키 입력을 처리한다
function handle_picker_key(key, e)
{
    if (key === 'Escape' || key === 27 ||
        key === 'Backspace' || key === 8)
    {
        e.preventDefault();
        close_picker();
    }
    else if (key === 'Enter' || key === 13)
    {
        e.preventDefault();
        confirm_picker();
    }
    else if (key === 'ArrowUp' || key === 38)
    {
        e.preventDefault();
        var prev_u = g_picker_sel;
        if (g_picker_sel >= 3 && g_picker_sel <= 8)                      { g_picker_sel -= 3; }
        else if (g_picker_sel === 9)                                      { g_picker_sel = 6;  }
        else if (g_picker_sel === 10 || g_picker_sel === 11 ||
                 g_picker_sel === 12)                                     { g_picker_sel = 9;  }
        if (prev_u !== g_picker_sel && typeof SFX !== 'undefined') { SFX.focus(); }
        render_picker();
    }
    else if (key === 'ArrowDown' || key === 40)
    {
        e.preventDefault();
        var prev_d = g_picker_sel;
        if (g_picker_sel <= 5)       { g_picker_sel += 3;  }
        else if (g_picker_sel <= 8)  { g_picker_sel = 9;   }
        else if (g_picker_sel === 9) { g_picker_sel = 10;  }
        if (prev_d !== g_picker_sel && typeof SFX !== 'undefined') { SFX.focus(); }
        render_picker();
    }
    else if (key === 'ArrowLeft' || key === 37)
    {
        e.preventDefault();
        var prev_l = g_picker_sel;
        if (g_picker_sel === 11)                               { g_picker_sel = 10; }
        else if (g_picker_sel === 12)                          { g_picker_sel = 11; }
        else if (g_picker_sel % 3 !== 0 && g_picker_sel <= 8) { g_picker_sel--;    }
        if (prev_l !== g_picker_sel && typeof SFX !== 'undefined') { SFX.focus(); }
        render_picker();
    }
    else if (key === 'ArrowRight' || key === 39)
    {
        e.preventDefault();
        var prev_r = g_picker_sel;
        if (g_picker_sel === 10)                               { g_picker_sel = 11; }
        else if (g_picker_sel === 11)                          { g_picker_sel = 12; }
        else if (g_picker_sel % 3 !== 2 && g_picker_sel <= 8) { g_picker_sel++;    }
        if (prev_r !== g_picker_sel && typeof SFX !== 'undefined') { SFX.focus(); }
        render_picker();
    }
    else if (key >= '1' && key <= '9')
    {
        close_picker();
        input_number(parseInt(key, 10));
    }
    else if (key === '0' || key === 'Delete' || key === 46)
    {
        close_picker();
        erase_cell();
    }
}

// ─── 난이도 화면 진입 ─────────────────────────────────────────

// 난이도 선택 화면으로 이동하고 커서를 첫 카드로 초기화한다
function go_to_diff_screen()
{
    g_diff_cursor    = 0;
    g_diff_prev_card = 2;
    go_to_diff();
    render_diff_cursor();
}

// ─── 버튼 바인딩 ─────────────────────────────────────────────

// 난이도 카드 하나를 클릭 핸들러와 연결한다
function bind_diff_card(diff)
{
    document.getElementById('diff_card_' + diff).addEventListener('click', function()
    {
        new_game(diff);
    });
}

// 팝업 숫자 버튼 하나를 클릭 핸들러와 연결한다
function bind_picker_num_btn(btn)
{
    btn.addEventListener('click', function()
    {
        var num = parseInt(btn.getAttribute('data-num'), 10);
        close_picker();
        input_number(num);
    });
}

// 모든 버튼에 이벤트를 연결한다 (game.js의 init()에서 호출됨)
function bind_buttons()
{
    var picker_btns, i;

    // 메인 화면
    document.getElementById('btn_start').addEventListener('click', function()
    {
        menu_start_game();
    });

    // 난이도 선택 화면
    bind_diff_card('easy');
    bind_diff_card('medium');
    bind_diff_card('hard');
    bind_diff_card('expert');

    document.getElementById('btn_back_main').addEventListener('click', function()
    {
        go_to_main();
    });

    // 게임 화면 액션 버튼
    document.getElementById('btn_pause').addEventListener('click', function() { pause_game(); });

    // 일시정지 오버레이 버튼
    document.getElementById('pause_resume').addEventListener('click', function() { resume_game(); });
    document.getElementById('pause_sound').addEventListener('click',  function() { toggle_sound_setting(); });
    document.getElementById('pause_diff').addEventListener('click',   function() { resume_game(); go_to_diff_screen(); });
    document.getElementById('pause_home').addEventListener('click',   function() { resume_game(); go_to_main(); });

    // Sound 라벨 초기화
    update_sound_btn_label();

    // 모달 버튼
    document.getElementById('modal_retry').addEventListener('click', function()
    {
        retry_game();
    });
    document.getElementById('modal_diff').addEventListener('click', function()
    {
        go_to_diff_screen();
    });
    document.getElementById('modal_close').addEventListener('click', function()
    {
        hide_modal();
        go_to_main();
    });

    // 숫자 선택 팝업 버튼
    picker_btns = document.querySelectorAll('.picker_btn');
    for (i = 0; i < picker_btns.length; i++)
    {
        bind_picker_num_btn(picker_btns[i]);
    }

    document.getElementById('picker_erase').addEventListener('click', function()
    {
        close_picker();
        erase_cell();
    });

    document.getElementById('picker_note').addEventListener('click', function()
    {
        toggle_note_mode();
        render_picker();
    });

    document.getElementById('picker_hint').addEventListener('click', function()
    {
        // 소진 시 use_hint() 안에서 Rewarded 광고 요청
        close_picker();
        use_hint();
    });

    document.getElementById('picker_close').addEventListener('click', function()
    {
        close_picker();
    });
}

// ─── 입력 모드 전환 ──────────────────────────────────────────

// 모든 버튼(셀 제외)에서 focused 클래스를 제거한다
function clear_all_focus()
{
    var els = document.querySelectorAll('.focused');
    var i, el;
    for (i = 0; i < els.length; i++)
    {
        el = els[i];
        if (!el.classList.contains('cell'))
        {
            el.className = el.className.replace(/\bfocused\b/g, '').trim();
        }
    }
}

// 현재 화면/팝업 상태에 맞게 focused 클래스를 다시 그린다
function refresh_focus()
{
    if (g_modal_open)                        { render_modal_cursor();  return; }
    if (g_pause_open)                        { render_pause_cursor();  return; }
    if (g_picker_open)                       { render_picker();        return; }
    if (g_current_screen === 'diff')         { render_diff_cursor();   return; }
    if (g_current_screen === 'game')         { apply_action_focus();   return; }
    if (g_current_screen === 'main')
    {
        document.getElementById('btn_start').className = 'big_btn focused';
    }
}

// 마우스 이벤트 감지 — 마우스 모드로 전환하고 focused 클래스를 모두 제거한다
document.addEventListener('mousedown', function(e)
{
    var target = e.target;
    if (target && target.classList.contains('cell')) { return; }

    if (g_input_mode !== 'mouse')
    {
        g_input_mode = 'mouse';
    }
    clear_all_focus();
});

// ─── 초기화 ──────────────────────────────────────────────────

document.addEventListener('keydown', on_key_down);
