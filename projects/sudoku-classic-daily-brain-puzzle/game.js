// ─── 게임 전역 상수 ───────────────────────────────────────────
var MAX_HINTS  = 3;
var BOARD_SIZE = 9;

// 아이콘 스프라이트 경로 (이미지 교체 시 여기만 수정)
var ICON_SPRITES =
{
    clock:                'image/icon_clock.png',
    star:                 'image/icon_star.png',
    heart:                'image/icon_heart.png',
    heart_blank:          'image/icon_heart_blank.png',
    result_clear:         'image/Result_clear.png',
    result_heart_broken:  'image/Result_heart_broken.png',
    result_timer:         'image/Result_timer.png',
    result_mistake:       'image/Result_mistake.png',
    result_hint:          'image/Result_hint.png'
};

// 난이도별 별 개수
var DIFFICULTY_STAR_COUNT =
{
    easy:   1,
    medium: 2,
    hard:   3,
    expert: 4
};

// 난이도별 제거 칸 수
var DIFFICULTY_CONFIG =
{
    easy:   34,
    medium: 44,
    hard:   50,
    expert: 56
};

// 난이도별 허용 실수 횟수 (목숨 수)
var DIFFICULTY_LIVES =
{
    easy:   5,
    medium: 4,
    hard:   3,
    expert: 2
};

// 난이도 표시용 별/이름 분리 (헤더에서 별만 골드로 표시하기 위해 분리)
var DIFFICULTY_STARS =
{
    easy:   '★',
    medium: '★★',
    hard:   '★★★',
    expert: '★★★★'
};

var DIFFICULTY_NAME =
{
    easy:   ' Easy',
    medium: ' Normal',
    hard:   ' Hard',
    expert: ' Expert'
};

// ─── 화면 상태 ────────────────────────────────────────────────
// 현재 화면: 'main' | 'diff' | 'game'
var g_current_screen = 'main';

// 메뉴 전환 직후 키 이벤트 블리드 방지용 타임스탬프
var g_menu_transition_ts = 0;

// PERF_MODE — AZE 환경에서는 비활성
var PERF_MODE = false;

// 광고 카운터: Complete 광고는 매 2판마다, Start 광고는 첫 1회만
var g_complete_count        = 0;
var g_start_ad_shown        = false;
var COMPLETE_AD_EVERY       = 2;

// ─── 게임 상태 전역 변수 ──────────────────────────────────────
var g_solution   = [];
var g_user_grid  = [];
var g_notes      = [];
var g_given      = [];
var g_hint_grid  = [];   // 힌트로 공개된 셀 여부
var g_sel_r      = 4;
var g_sel_c      = 4;
var g_note_mode  = false;
var g_mistakes     = 0;
var g_max_mistakes = 3;  // 난이도에 따라 new_game()에서 설정됨
var g_hints_left   = MAX_HINTS;
var g_seconds      = 0;
var g_difficulty   = 'medium';
var g_history      = [];
var g_game_over    = false;
var g_timer_id     = null;
var g_paused       = false;
var g_last_result_is_win = false;

// ─── 화면 전환 ────────────────────────────────────────────────

// 지정한 이름의 화면만 표시하고 나머지는 숨긴다
function show_screen(name)
{
    var screens = ['main', 'diff', 'game'];
    var i, el;
    for (i = 0; i < screens.length; i++)
    {
        el = document.getElementById('screen_' + screens[i]);
        if (screens[i] === name)
        {
            el.className = 'screen';
        }
        else
        {
            el.className = 'screen hidden';
        }
    }
    g_current_screen = name;

    // 메인 화면일 때 Start 버튼에 포커스 강조를 표시한다
    var start_btn = document.getElementById('btn_start');
    if (start_btn)
    {
        start_btn.className = (name === 'main') ? 'big_btn focused' : 'big_btn';
    }
}

// 메인 화면으로 이동한다
function go_to_main()
{
    if (g_timer_id !== null)
    {
        clearInterval(g_timer_id);
        g_timer_id = null;
    }
    hide_modal();
    show_screen('main');
    g_menu_transition_ts = Date.now();
    // 메인 프리뷰 애니메이션 재개
    if (typeof preview_start === 'function') { preview_start(); }
}

// 난이도 선택 화면으로 이동한다
function go_to_diff()
{
    if (g_timer_id !== null)
    {
        clearInterval(g_timer_id);
        g_timer_id = null;
    }
    hide_modal();
    show_screen('diff');
}

// 게임을 일시정지하고 Pause 오버레이를 표시한다
function pause_game()
{
    if (g_game_over || g_paused) return;
    g_paused = true;
    if (g_timer_id !== null)
    {
        clearInterval(g_timer_id);
        g_timer_id = null;
    }
    document.getElementById('pause_overlay').className = '';

    // 팝업 박스 바운스 애니메이션을 매번 재실행한다
    var pb = document.getElementById('pause_box');
    pb.style.animation = 'none';
    void pb.offsetWidth;
    pb.style.animation = '';

    g_pause_open   = true;
    g_pause_cursor = 0;

    // Sound 버튼 라벨 최신화
    if (typeof update_sound_btn_label === 'function') { update_sound_btn_label(); }

    // pause 열림 효과음
    if (typeof SFX !== 'undefined') { SFX.pause_open(); }

    render_pause_cursor();
}

// GD 광고 시작 시 게임을 일시정지한다 (gdsdk_wrapper.js의 SDK_GAME_PAUSE 이벤트 콜백)
function ad_pause()
{
    g_paused = true;
    if (g_timer_id !== null)
    {
        clearInterval(g_timer_id);
        g_timer_id = null;
    }
    if (typeof SFX !== 'undefined' && SFX.mute) { SFX.mute(); }
}

// GD 광고 종료 시 게임을 재개한다 (gdsdk_wrapper.js의 SDK_GAME_START 이벤트 콜백)
function ad_resume()
{
    if (typeof SFX !== 'undefined' && SFX.unmute) { SFX.unmute(); }

    // pause 메뉴/모달이 열려있으면 광고 종료해도 게임은 재개하지 않음
    if (g_pause_open || g_modal_open) { return; }
    if (g_game_over) { return; }
    if (g_current_screen !== 'game') { return; }

    g_paused = false;
    if (g_timer_id === null)
    {
        g_timer_id = setInterval(tick_timer, 1000);
    }
}

// 일시정지를 해제하고 게임을 재개한다
function resume_game()
{
    if (!g_paused) return;
    g_paused   = false;
    g_pause_open = false;
    document.getElementById('pause_overlay').className = 'hidden';
    g_timer_id = setInterval(tick_timer, 1000);
    if (typeof SFX !== 'undefined') { SFX.resume(); }
}

// ─── 유틸리티 ────────────────────────────────────────────────

// 배열을 무작위로 섞는다
function shuffle_array(arr)
{
    var i, j, tmp;
    for (i = arr.length - 1; i > 0; i--)
    {
        j      = Math.floor(Math.random() * (i + 1));
        tmp    = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
    }
    return arr;
}

// 2차원 배열을 깊은 복사한다
function clone_grid(grid)
{
    var result = [], i;
    for (i = 0; i < grid.length; i++)
    {
        result.push(grid[i].slice());
    }
    return result;
}

// 0~80 정수 배열을 만든다
function make_position_array()
{
    var arr = [], i;
    for (i = 0; i < 81; i++)
    {
        arr.push(i);
    }
    return arr;
}

// 2자리 문자열로 변환한다
function pad2(n)
{
    return n < 10 ? '0' + n : '' + n;
}

// ─── 메모 배열 관리 ──────────────────────────────────────────

// 빈 단일 셀 메모 배열을 만든다 (인덱스 0 미사용, 1~9 = on/off)
function make_empty_note_cell()
{
    return [false, false, false, false, false, false, false, false, false, false];
}

// 전체 보드 메모 배열을 초기화한다
function make_empty_notes()
{
    var grid = [], r, c;
    for (r = 0; r < BOARD_SIZE; r++)
    {
        grid.push([]);
        for (c = 0; c < BOARD_SIZE; c++)
        {
            grid[r].push(make_empty_note_cell());
        }
    }
    return grid;
}

// 메모 배열을 깊은 복사한다
function clone_notes(notes)
{
    var grid = [], r, c;
    for (r = 0; r < BOARD_SIZE; r++)
    {
        grid.push([]);
        for (c = 0; c < BOARD_SIZE; c++)
        {
            grid[r].push(notes[r][c].slice());
        }
    }
    return grid;
}

// ─── 스도쿠 생성 ─────────────────────────────────────────────

// 해당 위치에 숫자를 놓을 수 있는지 확인한다
function is_valid_placement(grid, r, c, n)
{
    var i, j, br, bc;
    for (i = 0; i < BOARD_SIZE; i++)
    {
        if (grid[r][i] === n) return false;
        if (grid[i][c] === n) return false;
    }
    br = Math.floor(r / 3) * 3;
    bc = Math.floor(c / 3) * 3;
    for (i = br; i < br + 3; i++)
    {
        for (j = bc; j < bc + 3; j++)
        {
            if (grid[i][j] === n) return false;
        }
    }
    return true;
}

// 백트래킹으로 격자를 완성한다
function fill_grid(grid)
{
    var r, c, nums, k;
    for (r = 0; r < BOARD_SIZE; r++)
    {
        for (c = 0; c < BOARD_SIZE; c++)
        {
            if (grid[r][c] === 0)
            {
                nums = shuffle_array([1, 2, 3, 4, 5, 6, 7, 8, 9]);
                for (k = 0; k < nums.length; k++)
                {
                    if (is_valid_placement(grid, r, c, nums[k]))
                    {
                        grid[r][c] = nums[k];
                        if (fill_grid(grid)) return true;
                        grid[r][c] = 0;
                    }
                }
                return false;
            }
        }
    }
    return true;
}

// 완성된 정답 격자를 생성한다
function generate_solution()
{
    var grid = [], r;
    for (r = 0; r < BOARD_SIZE; r++)
    {
        grid.push([0, 0, 0, 0, 0, 0, 0, 0, 0]);
    }
    fill_grid(grid);
    return grid;
}

// 해의 수를 센다 (최대 limit개까지만 탐색)
function count_solutions(grid, limit)
{
    var result = { count: 0 };

    function solve(g)
    {
        var ri, ci, ni;
        if (result.count >= limit) return;
        for (ri = 0; ri < BOARD_SIZE; ri++)
        {
            for (ci = 0; ci < BOARD_SIZE; ci++)
            {
                if (g[ri][ci] === 0)
                {
                    for (ni = 1; ni <= 9; ni++)
                    {
                        if (is_valid_placement(g, ri, ci, ni))
                        {
                            g[ri][ci] = ni;
                            solve(g);
                            g[ri][ci] = 0;
                        }
                    }
                    return;
                }
            }
        }
        result.count++;
    }

    solve(clone_grid(grid));
    return result.count;
}

// 정답에서 숫자를 제거해 퍼즐을 만든다 (유일 해 보장)
function create_puzzle(solution, remove_count)
{
    var puzzle, positions, i, pos, r, c, backup, removed;
    puzzle    = clone_grid(solution);
    positions = shuffle_array(make_position_array());
    removed   = 0;

    for (i = 0; i < positions.length; i++)
    {
        if (removed >= remove_count) break;
        pos    = positions[i];
        r      = Math.floor(pos / 9);
        c      = pos % 9;
        backup = puzzle[r][c];
        puzzle[r][c] = 0;

        if (count_solutions(puzzle, 2) === 1)
        {
            removed++;
        }
        else
        {
            puzzle[r][c] = backup;
        }
    }
    return puzzle;
}

// ─── 게임 시작 ───────────────────────────────────────────────

// 선택된 난이도로 새 게임을 시작하고 게임 화면으로 이동한다
function new_game(diff)
{
    var puzzle, r, c;

    if (diff) g_difficulty = diff;

    g_game_over      = false;
    g_paused         = false;
    g_mistakes       = 0;
    g_max_mistakes   = DIFFICULTY_LIVES[g_difficulty];  // 난이도별 목숨 수 설정
    g_hints_left     = MAX_HINTS;
    g_seconds        = 0;
    g_history        = [];
    g_note_mode      = false;
    g_sel_r          = 4;
    g_sel_c          = 4;
    // 게임 시작 시 보드로 포커스를 초기화한다 (input.js 전역 변수)
    g_game_focus     = 'board';
    g_action_cursor  = 0;
    g_modal_open     = false;

    if (g_timer_id !== null)
    {
        clearInterval(g_timer_id);
    }
    g_timer_id = setInterval(tick_timer, 1000);

    g_solution  = generate_solution();
    puzzle      = create_puzzle(g_solution, DIFFICULTY_CONFIG[g_difficulty]);
    g_user_grid = clone_grid(puzzle);
    g_notes     = make_empty_notes();
    g_given     = [];
    g_hint_grid = [];

    for (r = 0; r < BOARD_SIZE; r++)
    {
        g_given.push([]);
        g_hint_grid.push([]);
        for (c = 0; c < BOARD_SIZE; c++)
        {
            g_given[r].push(puzzle[r][c] !== 0);
            g_hint_grid[r].push(false);
        }
    }

    // 난이도 라벨 표시 (난이도별 별 개수 + 이름, 세로 정렬)
    var star_html = '', si;
    for (si = 0; si < DIFFICULTY_STAR_COUNT[g_difficulty]; si++)
    {
        star_html += '<img src="' + ICON_SPRITES.star + '" class="header_star_img">';
    }
    document.getElementById('cur_diff_label').innerHTML =
        '<div id="header_stars">' + star_html + '</div>' +
        '<span class="label_name">' + DIFFICULTY_NAME[g_difficulty] + '</span>';

    show_screen('game');
    render_all();
}

// ─── 타이머 ──────────────────────────────────────────────────

// 1초마다 호출되어 타이머를 증가시킨다
function tick_timer()
{
    g_seconds++;
    render_timer();
}

// ─── 렌더링 ──────────────────────────────────────────────────

// 타이머 텍스트를 갱신한다
function render_timer()
{
    var m = Math.floor(g_seconds / 60);
    var s = g_seconds % 60;
    document.getElementById('timer_text').textContent = pad2(m) + ':' + pad2(s);
}

// 실수 표시를 갱신한다 (남은 목숨은 heart 이미지, 잃은 목숨은 heart_blank 이미지)
function render_mistakes()
{
    var i, html = '';
    for (i = 0; i < g_max_mistakes; i++)
    {
        if (i < (g_max_mistakes - g_mistakes))
        {
            html += '<img src="' + ICON_SPRITES.heart + '" class="heart_img">';
        }
        else
        {
            html += '<img src="' + ICON_SPRITES.heart_blank + '" class="heart_img">';
        }
    }
    document.getElementById('mistake_text').innerHTML = html;
}

// 실수를 갱신한다
function render_stats()
{
    render_mistakes();
}

// 팝업 안 힌트 버튼 상태를 갱신한다 (소진 시 회색 처리)
function render_hint_btn()
{
    var btn = document.getElementById('picker_hint');
    if (!btn) return;
    var disabled = (g_hints_left <= 0);
    var base = 'picker_action_btn' + (disabled ? ' hint_disabled' : '');
    btn.className = (g_picker_sel === 11) ? base + ' focused' : base;

    // 남은 힌트 개수를 괄호로 표시한다
    var count_el = document.getElementById('hint_count');
    if (count_el) { count_el.textContent = '(' + g_hints_left + ')'; }
}

// 팝업 안 메모 버튼 상태를 갱신한다 (focused 상태도 보존)
function render_note_btn()
{
    var btn = document.getElementById('picker_note');
    if (!btn) return;
    var base = g_note_mode ? 'picker_action_btn active' : 'picker_action_btn';
    btn.className = (g_picker_sel === 10) ? base + ' focused' : base;
}

// 해당 셀 DOM 요소를 반환한다
function get_cell_el(r, c)
{
    return document.querySelector('.cell[data-r="' + r + '"][data-c="' + c + '"]');
}

// 선택된 셀과 같은 행/열/박스인지 확인한다
function is_highlighted(r, c)
{
    if (r === g_sel_r || c === g_sel_c) return true;
    return (Math.floor(r / 3) === Math.floor(g_sel_r / 3) &&
            Math.floor(c / 3) === Math.floor(g_sel_c / 3));
}

// 셀에 메모가 하나라도 있는지 확인한다
function has_any_note(r, c)
{
    var n;
    for (n = 1; n <= 9; n++)
    {
        if (g_notes[r][c][n]) return true;
    }
    return false;
}

// 메모 숫자를 우하단에 모아 표시하는 HTML을 만든다
function make_note_html(r, c)
{
    var nums = '', n;
    for (n = 1; n <= 9; n++)
    {
        if (g_notes[r][c][n]) { nums += n; }
    }
    return '<div class="note_corner">' + nums + '</div>';
}

// 단일 셀을 다시 그린다
function render_cell(el, r, c)
{
    var val     = g_user_grid[r][c];
    var sel_val = g_user_grid[g_sel_r][g_sel_c];
    var css     = 'cell';

    if (c === 3 || c === 6) css += ' box_left';
    if (r === 3 || r === 6) css += ' box_top';

    if (r === g_sel_r && c === g_sel_c)
    {
        css += ' selected';
    }
    else if (is_highlighted(r, c))
    {
        css += ' highlighted';
    }

    if (val !== 0 && sel_val !== 0 && val === sel_val &&
        !(r === g_sel_r && c === g_sel_c))
    {
        css += ' same_num';
    }

    if (val !== 0)
    {
        if (g_given[r][c] && g_hint_grid[r][c]) { css += ' hint_num'; }
        else if (g_given[r][c])                  { css += ' given'; }
        else if (val !== g_solution[r][c])        { css += ' error_num'; }
        else                                      { css += ' user_num'; }
    }

    el.className = css;

    if (val !== 0)
    {
        el.innerHTML = val;
    }
    else if (has_any_note(r, c))
    {
        el.innerHTML = make_note_html(r, c);
    }
    else
    {
        el.innerHTML = '';
    }
}

// 전체 보드를 다시 그린다
function render_board()
{
    var r, c, el;
    for (r = 0; r < BOARD_SIZE; r++)
    {
        for (c = 0; c < BOARD_SIZE; c++)
        {
            el = get_cell_el(r, c);
            if (el) render_cell(el, r, c);
        }
    }
}

// 전체 UI를 갱신한다
function render_all()
{
    render_board();
    render_stats();
    render_timer();
    render_note_btn();
    apply_action_focus();   // input.js에서 정의, 액션 바 포커스 강조 적용
}

// ─── 게임 동작 ───────────────────────────────────────────────

// 셀을 선택한다
function select_cell(r, c)
{
    if (g_game_over) return;
    // 실제 위치가 바뀔 때만 효과음 재생
    if (r !== g_sel_r || c !== g_sel_c)
    {
        if (typeof SFX !== 'undefined') { SFX.move(); }
    }
    g_sel_r = r;
    g_sel_c = c;
    render_board();
}

// 현재 상태를 실행 취소 스택에 저장한다
function save_history()
{
    g_history.push(
    {
        user_grid: clone_grid(g_user_grid),
        notes:     clone_notes(g_notes),
        given:     clone_grid(g_given),
        mistakes:  g_mistakes
    });
    if (g_history.length > 50) g_history.shift();
}

// 같은 행/열/박스에서 해당 숫자의 메모를 제거한다
function remove_notes_in_peers(r, c, n)
{
    var i, j, br, bc;
    for (i = 0; i < BOARD_SIZE; i++)
    {
        g_notes[r][i][n] = false;
        g_notes[i][c][n] = false;
    }
    br = Math.floor(r / 3) * 3;
    bc = Math.floor(c / 3) * 3;
    for (i = br; i < br + 3; i++)
    {
        for (j = bc; j < bc + 3; j++)
        {
            g_notes[i][j][n] = false;
        }
    }
}

// 승리 여부를 확인하고 조건 충족 시 모달을 표시한다
function check_win()
{
    var r, c;
    for (r = 0; r < BOARD_SIZE; r++)
    {
        for (c = 0; c < BOARD_SIZE; c++)
        {
            if (g_user_grid[r][c] !== g_solution[r][c]) return false;
        }
    }
    g_game_over = true;
    clearInterval(g_timer_id);
    g_timer_id = null;
    if (typeof SFX !== 'undefined') { SFX.win(); }
    setTimeout(function()
    {
        show_modal(true);
    }, 500);
    return true;
}

// 숫자를 입력한다
function input_number(n)
{
    if (g_game_over) return;
    if (g_sel_r < 0 || g_sel_c < 0) return;
    if (g_given[g_sel_r][g_sel_c]) return;

    save_history();

    if (g_note_mode)
    {
        if (g_user_grid[g_sel_r][g_sel_c] === 0)
        {
            // 단일 노트 방식: 같은 숫자를 다시 누르면 해제, 다른 숫자는 기존 노트를 덮어쓴다
            var was_set = g_notes[g_sel_r][g_sel_c][n];
            g_notes[g_sel_r][g_sel_c] = make_empty_note_cell();
            if (!was_set)
            {
                g_notes[g_sel_r][g_sel_c][n] = true;
            }
            if (typeof SFX !== 'undefined') { SFX.note(); }
        }
        // 한 번 노트를 기록하면 notes 모드를 자동 해제한다
        g_note_mode = false;
        render_note_btn();
    }
    else
    {
        g_notes[g_sel_r][g_sel_c] = make_empty_note_cell();

        if (g_user_grid[g_sel_r][g_sel_c] === n)
        {
            g_user_grid[g_sel_r][g_sel_c] = 0;
            if (typeof SFX !== 'undefined') { SFX.erase(); }
        }
        else
        {
            g_user_grid[g_sel_r][g_sel_c] = n;

            if (n !== g_solution[g_sel_r][g_sel_c])
            {
                g_mistakes++;
                render_stats();
                if (typeof SFX !== 'undefined') { SFX.wrong(); }

                // 보드 전체 흔들기 — 클래스를 붙였다가 애니메이션 후 제거한다
                var board_el = document.getElementById('board');
                board_el.classList.remove('board_shake');
                void board_el.offsetWidth;  // reflow 로 애니메이션 재실행 보장
                board_el.classList.add('board_shake');
                setTimeout(function()
                {
                    board_el.classList.remove('board_shake');
                }, 460);

                if (g_mistakes >= g_max_mistakes)
                {
                    g_game_over = true;
                    clearInterval(g_timer_id);
                    g_timer_id = null;
                    if (typeof SFX !== 'undefined') { SFX.lose(); }
                    render_board();
                    setTimeout(function()
                    {
                        show_modal(false);
                    }, 600);
                    return;
                }
            }
            else
            {
                remove_notes_in_peers(g_sel_r, g_sel_c, n);
                if (typeof SFX !== 'undefined') { SFX.correct(); }
                if (check_win()) return;
            }
        }
    }

    render_board();
    render_stats();
}

// 선택된 셀의 숫자/메모를 지운다
function erase_cell()
{
    var n;
    if (g_game_over) return;
    if (g_sel_r < 0 || g_sel_c < 0) return;
    if (g_given[g_sel_r][g_sel_c]) return;

    save_history();
    if (typeof SFX !== 'undefined') { SFX.erase(); }
    g_user_grid[g_sel_r][g_sel_c] = 0;
    for (n = 1; n <= 9; n++)
    {
        g_notes[g_sel_r][g_sel_c][n] = false;
    }
    render_board();
}

// 힌트를 사용한다
function use_hint()
{
    var r, c, target_r, target_c, candidates, pick, n;

    if (g_game_over) return;
    if (g_hints_left <= 0)
    {
        // 힌트 소진 — Rewarded 광고 시청 제안
        request_rewarded_hints();
        return;
    }

    target_r = -1;
    target_c = -1;

    if (g_sel_r >= 0 && !g_given[g_sel_r][g_sel_c] &&
        g_user_grid[g_sel_r][g_sel_c] !== g_solution[g_sel_r][g_sel_c])
    {
        target_r = g_sel_r;
        target_c = g_sel_c;
    }
    else
    {
        candidates = [];
        for (r = 0; r < BOARD_SIZE; r++)
        {
            for (c = 0; c < BOARD_SIZE; c++)
            {
                if (!g_given[r][c] &&
                    g_user_grid[r][c] !== g_solution[r][c])
                {
                    candidates.push([r, c]);
                }
            }
        }
        if (candidates.length === 0) return;
        pick     = candidates[Math.floor(Math.random() * candidates.length)];
        target_r = pick[0];
        target_c = pick[1];
    }

    save_history();
    g_user_grid[target_r][target_c] = g_solution[target_r][target_c];
    g_given[target_r][target_c]     = true;
    g_hint_grid[target_r][target_c] = true;
    spawn_particles(target_r, target_c);
    if (typeof SFX !== 'undefined') { SFX.hint(); }

    for (n = 1; n <= 9; n++)
    {
        g_notes[target_r][target_c][n] = false;
    }
    remove_notes_in_peers(target_r, target_c, g_solution[target_r][target_c]);

    g_hints_left--;
    render_hint_btn();
    check_win();
    render_board();
    render_stats();
}

// 마지막 동작을 취소한다
function undo_action()
{
    var prev;
    if (g_history.length === 0) return;
    prev        = g_history.pop();
    g_user_grid = prev.user_grid;
    g_notes     = prev.notes;
    g_given     = prev.given;
    g_mistakes  = prev.mistakes;
    render_board();
    render_stats();
}

// 힌트가 소진되었을 때 Rewarded 광고를 보여주고 시청 완료 시 힌트를 충전한다
function request_rewarded_hints()
{
    var on_reward = function()
    {
        g_hints_left = MAX_HINTS;
        if (typeof render_hint_btn === 'function') { render_hint_btn(); }
        if (typeof render_picker  === 'function') { render_picker();   }
        show_toast('Hints refilled!');
    };
    var on_skip = function()
    {
        show_toast('No hints remaining!');
    };

    if (typeof GDSDK !== 'undefined' && GDSDK.showRewarded)
    {
        GDSDK.showRewarded(on_reward, on_skip);
    }
    else
    {
        on_skip();
    }
}

// 메모 모드를 전환한다
function toggle_note_mode()
{
    g_note_mode = !g_note_mode;
    if (typeof SFX !== 'undefined') { SFX.focus(); }
    render_note_btn();
}

// ─── 모달 ────────────────────────────────────────────────────

// 게임 종료 모달을 표시한다
function show_modal(is_win)
{
    var m = Math.floor(g_seconds / 60);
    var s = g_seconds % 60;

    // 게임 결과 저장 — Retry/Complete 광고 분기에서 사용
    g_last_result_is_win = is_win;

    document.getElementById('modal_emoji').innerHTML =
        '<img src="' + (is_win ? ICON_SPRITES.result_clear : ICON_SPRITES.result_heart_broken) + '" class="result_emoji_img">';
    document.getElementById('modal_title').textContent = is_win ? 'Complete!' : 'Game Over';
    document.getElementById('modal_stats').innerHTML   =
        '<div class="modal_row">' +
            '<span><img src="' + ICON_SPRITES.result_timer   + '" class="result_icon"> Time</span>' +
            '<span>' + pad2(m) + ':' + pad2(s) + '</span>' +
        '</div>' +
        '<div class="modal_row">' +
            '<span><img src="' + ICON_SPRITES.result_mistake + '" class="result_icon"> Mistakes</span>' +
            '<span>' + g_mistakes + ' / ' + g_max_mistakes + '</span>' +
        '</div>' +
        '<div class="modal_row">' +
            '<span><img src="' + ICON_SPRITES.result_hint    + '" class="result_icon"> Hints</span>' +
            '<span>' + (MAX_HINTS - g_hints_left) + ' / ' + MAX_HINTS + '</span>' +
        '</div>';

    // Retry 버튼은 게임 오버 시에만 표시 (Complete 시 숨김)
    var retry_btn = document.getElementById('modal_retry');
    if (retry_btn)
    {
        retry_btn.style.display = is_win ? 'none' : '';
    }

    document.getElementById('modal_overlay').className = 'modal_overlay';

    // 팝업 박스 바운스 애니메이션을 매번 재실행한다
    var mb = document.getElementById('modal');
    mb.style.animation = 'none';
    void mb.offsetWidth;
    mb.style.animation = '';

    // 모달 팝업 포커스 초기화 (input.js 전역 변수)
    g_modal_open   = true;
    // Retry가 있으면 0번이 Retry, 없으면 0번이 Difficulty
    g_modal_cursor = 0;
    render_modal_cursor();

    // Complete 시 매 N판마다 Interstitial 광고 호출
    if (is_win)
    {
        g_complete_count++;
        if (g_complete_count >= COMPLETE_AD_EVERY)
        {
            g_complete_count = 0;
            if (typeof GDSDK !== 'undefined' && GDSDK.showAd)
            {
                setTimeout(function() { GDSDK.showAd(); }, 600);
            }
        }
    }
}

// 게임 오버 후 Retry — Rewarded 광고 시청 완료 시 같은 퍼즐 이어하기
function retry_game()
{
    var do_retry = function()
    {
        // 같은 퍼즐을 그대로 두고 실수 카운트만 리셋, 잘못 입력된 셀은 비운다
        var r, c;
        for (r = 0; r < BOARD_SIZE; r++)
        {
            for (c = 0; c < BOARD_SIZE; c++)
            {
                if (!g_given[r][c] && g_user_grid[r][c] !== 0 &&
                    g_user_grid[r][c] !== g_solution[r][c])
                {
                    g_user_grid[r][c] = 0;
                }
            }
        }

        g_mistakes  = 0;
        g_game_over = false;
        g_paused    = false;
        g_modal_open = false;
        document.getElementById('modal_overlay').className = 'modal_overlay hidden';

        if (g_timer_id === null)
        {
            g_timer_id = setInterval(tick_timer, 1000);
        }

        // 입력 포커스를 보드로 복귀
        if (typeof g_game_focus !== 'undefined') { g_game_focus = 'board'; }
        render_all();
        if (typeof apply_action_focus === 'function') { apply_action_focus(); }
    };

    var on_skip = function()
    {
        // 광고 스킵/실패 — Retry 안 됨, 모달 유지
        show_toast('Ad skipped — Retry unavailable');
    };

    if (typeof GDSDK !== 'undefined' && GDSDK.showRewarded)
    {
        GDSDK.showRewarded(do_retry, on_skip);
    }
    else
    {
        // SDK 없으면 그냥 Retry 진행 (개발 환경)
        do_retry();
    }
}

// 모달을 숨긴다
function hide_modal()
{
    document.getElementById('modal_overlay').className = 'modal_overlay hidden';
    g_modal_open = false;
}

// ─── 토스트 메시지 ───────────────────────────────────────────

// 화면 하단에 짧게 나타났다 사라지는 메시지를 표시한다
function show_toast(msg)
{
    var toast = document.createElement('div');
    toast.className = 'toast_msg';
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(function()
    {
        toast.className = 'toast_msg toast_fade';
        setTimeout(function()
        {
            if (toast.parentNode) { toast.parentNode.removeChild(toast); }
        }, 420);
    }, 1800);
}

// ─── 힌트 파티클 이펙트 ──────────────────────────────────────

// 힌트 공개 시 셀 위치에서 파티클을 분사한다
function spawn_particles(r, c)
{
    var cell_el = get_cell_el(r, c);
    if (!cell_el) return;

    var rect   = cell_el.getBoundingClientRect();
    var cx     = rect.left + rect.width  / 2;
    var cy     = rect.top  + rect.height / 2;
    var colors = ['#ffd93d', '#ff9f7e', '#20a878', '#b8a0e8', '#80d4ff', '#ffb3c6'];
    var parts  = [];
    var i, p, angle, speed;

    for (i = 0; i < 12; i++)
    {
        p = document.createElement('div');
        p.className = 'hint_particle';
        p.style.left       = (cx - 5) + 'px';
        p.style.top        = (cy - 5) + 'px';
        p.style.background = colors[i % colors.length];
        document.body.appendChild(p);

        angle = (i / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
        speed = 3 + Math.random() * 3;
        parts.push(
        {
            el:   p,
            x:    cx - 5,
            y:    cy - 5,
            vx:   Math.cos(angle) * speed,
            vy:   Math.sin(angle) * speed,
            life: 1.0
        });
    }

    var timer = setInterval(function()
    {
        var j, pp, alive = false;
        for (j = 0; j < parts.length; j++)
        {
            pp = parts[j];
            if (pp.life <= 0) continue;
            pp.x    += pp.vx * 2;
            pp.y    += pp.vy * 2;
            pp.vy   += 0.3;
            pp.life -= 0.055;
            if (pp.life > 0)
            {
                pp.el.style.left    = pp.x + 'px';
                pp.el.style.top     = pp.y + 'px';
                pp.el.style.opacity = pp.life;
                alive = true;
            }
            else
            {
                pp.el.style.opacity = '0';
            }
        }
        if (!alive)
        {
            clearInterval(timer);
            for (var k = 0; k < parts.length; k++)
            {
                if (parts[k].el.parentNode)
                {
                    parts[k].el.parentNode.removeChild(parts[k].el);
                }
            }
        }
    }, 30);
}

// ─── 보드 DOM 초기 생성 ──────────────────────────────────────

// 클릭 핸들러 클로저를 반환한다 — 이미 선택된 셀을 다시 클릭하면 팝업을 연다
function make_cell_click(r, c)
{
    return function()
    {
        if (g_sel_r === r && g_sel_c === c)
        {
            open_picker();
        }
        else
        {
            select_cell(r, c);
        }
    };
}

// 9×9 보드 셀 DOM을 생성한다
function build_board()
{
    var board = document.getElementById('board');
    var r, c, el;
    board.innerHTML = '';

    for (r = 0; r < BOARD_SIZE; r++)
    {
        for (c = 0; c < BOARD_SIZE; c++)
        {
            el = document.createElement('div');
            el.className = 'cell';
            el.setAttribute('data-r', r);
            el.setAttribute('data-c', c);
            el.addEventListener('click', make_cell_click(r, c));
            board.appendChild(el);
        }
    }
}

// ─── 초기화 ──────────────────────────────────────────────────

// 페이지 로드 시 보드를 만들고 버튼을 연결한 뒤 메인 화면을 표시한다
function init()
{
    build_board();
    bind_buttons();
    show_screen('main');

    // 메인메뉴 프리뷰 + Analytics + WI 초기화
    if (typeof mainmenu_init === 'function') { mainmenu_init(); }
}

window.onload = init;

// ─── 게임 시작 흐름 ──────────────────────────────────────────

// Start 버튼 → 난이도 화면 이동, 첫 1회 Interstitial 광고 노출
function start_game()
{
    preview_stop_if_any();

    var go_diff = function() { go_to_diff_screen(); };

    if (!g_start_ad_shown && typeof GDSDK !== 'undefined' && GDSDK.showAd)
    {
        g_start_ad_shown = true;
        GDSDK.showAd(go_diff);
    }
    else
    {
        go_diff();
    }
}

// 프리뷰 타이머가 있으면 정지 (mainmenu.js 로드 순서 대응)
function preview_stop_if_any()
{
    if (typeof preview_stop === 'function') { preview_stop(); }
}
