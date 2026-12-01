/* ================================================== */
/*  2048 Game — main.js                                */
/*  게임 로직, 렌더링, 입력 처리                          */
/* ================================================== */

/* ================================================== */
/*  해상도 설정: platform.js 의 APP.resolution 사용      */
/* ================================================== */
var RESOLUTION   = APP.resolution;
var level_count  = 0;   /* 레벨(게임) 클리어 카운터 — midroll 판단용 */

var size         = 4;
var board        = [];
var score        = 0;
var best         = 0;
var won          = false;
var is_animating = false;   /* 애니메이션 중 입력 차단 */
var anim_ms      = 100;     /* 이동 애니메이션 지속 시간(ms) */

/* ================================================== */
/*  localStorage 안전 래퍼                              */
/* ================================================== */

function safe_get(key, fallback)
{
    try { return localStorage.getItem(key) || fallback; }
    catch (e) { return fallback; }
}

function safe_set(key, val)
{
    try { localStorage.setItem(key, val); }
    catch (e) {}
}

/* ================================================== */
/*  게임 로직                                           */
/* ================================================== */

function new_game()
{
    var r, c;

    board = [];
    score = 0;
    won   = false;

    for (r = 0; r < size; r++)
    {
        board[r] = [];
        for (c = 0; c < size; c++)
        {
            board[r][c] = 0;
        }
    }

    document.getElementById('overlay').classList.remove('show');
    overlay_active = false;

    add_random_tile();
    add_random_tile();
    render();
}

function add_random_tile()
{
    var empty_cells = [];
    var pick, r, c;

    for (r = 0; r < size; r++)
    {
        for (c = 0; c < size; c++)
        {
            if (board[r][c] === 0)
            {
                empty_cells.push([r, c]);
            }
        }
    }

    if (empty_cells.length === 0)
    {
        return;
    }

    pick                    = empty_cells[Math.floor(Math.random() * empty_cells.length)];
    board[pick[0]][pick[1]] = (Math.random() < 0.9) ? 2 : 4;
}

function slide_row(row)
{
    var packed       = [];
    var result       = [];
    var merged_flags = [];
    var gain         = 0;
    var i;

    for (i = 0; i < row.length; i++)
    {
        if (row[i] !== 0)
        {
            packed.push(row[i]);
        }
    }

    i = 0;
    while (i < packed.length)
    {
        if (i + 1 < packed.length && packed[i] === packed[i + 1])
        {
            result.push(packed[i] * 2);
            merged_flags.push(true);
            gain = gain + packed[i] * 2;
            i    = i + 2;
        }
        else
        {
            result.push(packed[i]);
            merged_flags.push(false);
            i = i + 1;
        }
    }

    while (result.length < size)
    {
        result.push(0);
        merged_flags.push(false);
    }

    return { row: result, merged: merged_flags, gain: gain };
}

function get_column(col_index)
{
    var col = [];
    var r;

    for (r = 0; r < size; r++)
    {
        col.push(board[r][col_index]);
    }

    return col;
}

function set_column(col_index, col)
{
    var r;

    for (r = 0; r < size; r++)
    {
        board[r][col_index] = col[r];
    }
}

function reverse_array(arr)
{
    var reversed = [];
    var i;

    for (i = arr.length - 1; i >= 0; i--)
    {
        reversed.push(arr[i]);
    }

    return reversed;
}

function copy_board()
{
    var snapshot = [];
    var r, c;

    for (r = 0; r < size; r++)
    {
        snapshot[r] = [];
        for (c = 0; c < size; c++)
        {
            snapshot[r][c] = board[r][c];
        }
    }

    return snapshot;
}

function boards_equal(a, b)
{
    var r, c;

    for (r = 0; r < size; r++)
    {
        for (c = 0; c < size; c++)
        {
            if (a[r][c] !== b[r][c])
            {
                return false;
            }
        }
    }

    return true;
}

function make_merge_board()
{
    var mb = [];
    var r, c;

    for (r = 0; r < size; r++)
    {
        mb[r] = [];
        for (c = 0; c < size; c++)
        {
            mb[r][c] = false;
        }
    }

    return mb;
}

function get_moves_for_line(values, dir, line_idx)
{
    var sources    = [];
    var moves      = [];
    var result_idx, step, i;

    if (dir === 'left' || dir === 'up')
    {
        for (i = 0; i < size; i++)
        {
            if (values[i] !== 0)
            {
                sources.push({ val: values[i], idx: i });
            }
        }
        result_idx = 0;
        step       = 1;
    }
    else
    {
        for (i = size - 1; i >= 0; i--)
        {
            if (values[i] !== 0)
            {
                sources.push({ val: values[i], idx: i });
            }
        }
        result_idx = size - 1;
        step       = -1;
    }

    i = 0;
    while (i < sources.length)
    {
        if (i + 1 < sources.length && sources[i].val === sources[i + 1].val)
        {
            if (dir === 'left' || dir === 'right')
            {
                moves.push({ val: sources[i].val,     from_r: line_idx, from_c: sources[i].idx,     to_r: line_idx,   to_c: result_idx });
                moves.push({ val: sources[i + 1].val, from_r: line_idx, from_c: sources[i + 1].idx, to_r: line_idx,   to_c: result_idx });
            }
            else
            {
                moves.push({ val: sources[i].val,     from_r: sources[i].idx,     from_c: line_idx, to_r: result_idx, to_c: line_idx });
                moves.push({ val: sources[i + 1].val, from_r: sources[i + 1].idx, from_c: line_idx, to_r: result_idx, to_c: line_idx });
            }
            i = i + 2;
        }
        else
        {
            if (dir === 'left' || dir === 'right')
            {
                moves.push({ val: sources[i].val, from_r: line_idx,        from_c: sources[i].idx, to_r: line_idx,    to_c: result_idx });
            }
            else
            {
                moves.push({ val: sources[i].val, from_r: sources[i].idx, from_c: line_idx,        to_r: result_idx, to_c: line_idx   });
            }
            i = i + 1;
        }

        result_idx = result_idx + step;
    }

    return moves;
}

function get_tile_moves(prev_board, dir)
{
    var all_moves  = [];
    var col_values = [];
    var line_moves, r, c, i;

    if (dir === 'left' || dir === 'right')
    {
        for (r = 0; r < size; r++)
        {
            line_moves = get_moves_for_line(prev_board[r], dir, r);
            for (i = 0; i < line_moves.length; i++)
            {
                all_moves.push(line_moves[i]);
            }
        }
    }
    else
    {
        for (c = 0; c < size; c++)
        {
            col_values = [];
            for (r = 0; r < size; r++)
            {
                col_values.push(prev_board[r][c]);
            }
            line_moves = get_moves_for_line(col_values, dir, c);
            for (i = 0; i < line_moves.length; i++)
            {
                all_moves.push(line_moves[i]);
            }
        }
    }

    return all_moves;
}

function move(dir)
{
    if (is_animating)
    {
        return;
    }

    var prev        = copy_board();
    var merge_board = make_merge_board();
    var tile_moves;
    var gained      = 0;
    var i, j, result, row, col, board_col, board_row;

    if (dir === 'left' || dir === 'right')
    {
        for (i = 0; i < size; i++)
        {
            row = board[i].slice();

            if (dir === 'right')
            {
                row = reverse_array(row);
            }

            result = slide_row(row);
            gained = gained + result.gain;

            for (j = 0; j < size; j++)
            {
                if (result.merged[j])
                {
                    board_col                 = (dir === 'right') ? (size - 1 - j) : j;
                    merge_board[i][board_col] = true;
                }
            }

            row = result.row;

            if (dir === 'right')
            {
                row = reverse_array(row);
            }

            board[i] = row;
        }
    }
    else if (dir === 'up' || dir === 'down')
    {
        for (i = 0; i < size; i++)
        {
            col = get_column(i);

            if (dir === 'down')
            {
                col = reverse_array(col);
            }

            result = slide_row(col);
            gained = gained + result.gain;

            for (j = 0; j < size; j++)
            {
                if (result.merged[j])
                {
                    board_row                 = (dir === 'down') ? (size - 1 - j) : j;
                    merge_board[board_row][i] = true;
                }
            }

            col = result.row;

            if (dir === 'down')
            {
                col = reverse_array(col);
            }

            set_column(i, col);
        }
    }

    if (!boards_equal(board, prev))
    {
        tile_moves = get_tile_moves(prev, dir);

        score = score + gained;
        best  = Math.max(best, score);
        safe_set('2048-best', best);

        add_random_tile();
        render_animation(tile_moves, merge_board);
        check_end();
    }
}

function check_end()
{
    var r, c;

    for (r = 0; r < size; r++)
    {
        for (c = 0; c < size; c++)
        {
            if (board[r][c] === 2048 && !won)
            {
                won = true;
                level_count++;

                /* 매 2레벨 클리어 시 midroll 광고 */
                if (level_count % 2 === 0)
                {
                    GDSDK.showMidroll().then(function () { show_overlay('You Win!'); });
                }
                else
                {
                    show_overlay('You Win!');
                }
                return;
            }
        }
    }

    for (r = 0; r < size; r++)
    {
        for (c = 0; c < size; c++)
        {
            if (board[r][c] === 0) { return; }
        }
    }

    for (r = 0; r < size; r++)
    {
        for (c = 0; c < size; c++)
        {
            if (c < size - 1 && board[r][c] === board[r][c + 1]) { return; }
            if (r < size - 1 && board[r][c] === board[r + 1][c]) { return; }
        }
    }

    show_overlay('Game Over');
}

/* ================================================== */
/*  Game Over / Retry — 재시작 시 광고 표시              */
/* ================================================== */

function retry_game()
{
    /* 오버레이 닫기 → 광고 표시 → 새 게임 */
    document.getElementById('overlay').classList.remove('show');
    overlay_active = false;

    GDSDK.showAd().then(function ()
    {
        new_game();
    });
}

/* ================================================== */
/*  사운드 시스템 (Web Audio API, 외부 파일 없음)        */
/* ================================================== */

var audio_ctx     = null;
var sound_enabled = true;

function get_audio_ctx()
{
    if (!audio_ctx)
    {
        audio_ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audio_ctx;
}

function play_move_sound()
{
    var ctx, osc, gain;

    if (!sound_enabled) { return; }

    ctx  = get_audio_ctx();
    osc  = ctx.createOscillator();
    gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type            = 'sine';
    osc.frequency.value = 180;
    gain.gain.value     = 0.05;

    osc.start(ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.04);
    osc.stop(ctx.currentTime + 0.05);
}

function play_merge_sound(tile_value)
{
    var ctx, osc, gain, freq;

    if (!sound_enabled) { return; }

    ctx  = get_audio_ctx();
    osc  = ctx.createOscillator();
    gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    freq = 200 + Math.log2(tile_value) * 110;

    osc.type            = 'sine';
    osc.frequency.value = freq;
    gain.gain.value     = 0.10;

    osc.start(ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
    osc.stop(ctx.currentTime + 0.09);
}

function toggle_sound()
{
    sound_enabled = !sound_enabled;
    safe_set('2048-sound', sound_enabled ? '1' : '0');
}

/* ================================================== */
/*  테마 시스템                                         */
/* ================================================== */

function apply_theme(theme)
{
    document.documentElement.setAttribute('data-theme', theme);
    safe_set('2048-theme', theme);
}

function toggle_theme()
{
    var current = document.documentElement.getAttribute('data-theme');
    apply_theme(current === 'dark' ? 'light' : 'dark');
}

/* ================================================== */
/*  메인메뉴 복귀                                       */
/* ================================================== */

function exit_to_menu()
{
    document.getElementById('overlay').classList.remove('show');
    overlay_active = false;
    hide_pause();

    document.getElementById('game-screen').style.display = 'none';
    document.getElementById('main-menu').style.display   = 'flex';

    /* 데모 플레이 재시작 */
    init_main_menu();
}

/* ================================================== */
/*  일시정지 팝업 (ESC)                                 */
/* ================================================== */

var pause_active       = false;
var pause_focused_idx  = 0;

function show_pause()
{
    pause_active = true;

    /* 사운드/테마 아이콘 현재 상태 반영 */
    update_pause_icons();

    document.getElementById('pause-backdrop').classList.add('show');
    set_pause_focus(0);
}

function hide_pause()
{
    pause_active = false;
    document.getElementById('pause-backdrop').classList.remove('show');
}

function update_pause_icons()
{
    var theme = document.documentElement.getAttribute('data-theme');

    document.getElementById('pause_sound_icon').textContent  = sound_enabled ? '\uD83D\uDD0A' : '\uD83D\uDD07';
    document.getElementById('pause_sound_label').textContent = sound_enabled ? 'Sound ON' : 'Sound OFF';
    document.getElementById('pause_theme_icon').textContent  = (theme === 'dark') ? '\u2600\uFE0F' : '\uD83C\uDF19';
    document.getElementById('pause_theme_label').textContent = (theme === 'dark') ? 'Light' : 'Dark';
}

function set_pause_focus(index)
{
    var btns = document.querySelectorAll('.pause-btn');
    var i;

    if (index < 0) { index = btns.length - 1; }
    if (index >= btns.length) { index = 0; }

    pause_focused_idx = index;

    for (i = 0; i < btns.length; i++)
    {
        btns[i].classList.remove('pause-btn-focused');
    }

    btns[pause_focused_idx].classList.add('pause-btn-focused');
    btns[pause_focused_idx].focus();
}

function handle_pause_keydown(e)
{
    if (!pause_active) { return false; }

    if (e.key === 'Escape')
    {
        e.preventDefault();
        hide_pause();
        return true;
    }

    if (e.key === 'ArrowLeft')
    {
        e.preventDefault();
        set_pause_focus(pause_focused_idx - 1);
        return true;
    }

    if (e.key === 'ArrowRight')
    {
        e.preventDefault();
        set_pause_focus(pause_focused_idx + 1);
        return true;
    }

    if (e.key === 'Enter')
    {
        e.preventDefault();
        var btns = document.querySelectorAll('.pause-btn');
        btns[pause_focused_idx].click();
        return true;
    }

    return false;
}

/* 일시정지 메뉴 액션 */
function pause_resume()
{
    hide_pause();
}

function pause_main_menu()
{
    exit_to_menu();
}

function pause_toggle_sound()
{
    toggle_sound();
    update_pause_icons();
}

function pause_toggle_theme()
{
    toggle_theme();
    update_pause_icons();
}

/* ================================================== */
/*  점수 증가 팝업 (+N)                                 */
/* ================================================== */

var displayed_score = 0;

function show_score_popup(amount)
{
    var score_el = document.getElementById('score_val');
    var rect     = score_el.getBoundingClientRect();
    var popup    = document.createElement('span');

    popup.className   = 'score-popup';
    popup.textContent = '+' + amount;
    popup.style.left  = rect.left + 'px';
    popup.style.top   = (rect.top + window.scrollY - 8) + 'px';

    document.body.appendChild(popup);

    setTimeout(function ()
    {
        if (popup.parentNode)
        {
            popup.parentNode.removeChild(popup);
        }
    }, 850);
}

/* ================================================== */
/*  힌트 (최초 1회, 3초 후 fade-out)                    */
/* ================================================== */

function show_hint_if_needed()
{
    var hint;

    if (safe_get('2048-hint-shown', ''))
    {
        return;
    }

    hint               = document.getElementById('hint');
    hint.style.opacity = '1';

    setTimeout(function ()
    {
        hint.style.opacity = '0';
    }, 3000);

    safe_set('2048-hint-shown', '1');
}

/* ================================================== */
/*  승리 Confetti (20개 div, CSS animation)             */
/* ================================================== */

function launch_confetti()
{
    var overlay = document.getElementById('overlay');
    var colors  = ['#f093fb', '#f5576c', '#4facfe', '#43e97b', '#fa709a', '#fee140', '#6C63FF', '#4ECDC4'];
    var pieces  = [];
    var i, piece, delay, dur;

    for (i = 0; i < 20; i++)
    {
        piece = document.createElement('div');
        delay = (Math.random() * 0.5).toFixed(2);
        dur   = (1.0 + Math.random() * 1.0).toFixed(2);

        piece.className               = 'confetti-piece';
        piece.style.background        = colors[Math.floor(Math.random() * colors.length)];
        piece.style.left              = Math.floor(Math.random() * 93) + '%';
        piece.style.top               = '-10px';
        piece.style.animationDelay    = delay + 's';
        piece.style.animationDuration = dur + 's';

        overlay.appendChild(piece);
        pieces.push(piece);
    }

    setTimeout(function ()
    {
        var j;
        for (j = 0; j < pieces.length; j++)
        {
            if (pieces[j].parentNode)
            {
                pieces[j].parentNode.removeChild(pieces[j]);
            }
        }
    }, 2500);
}

/* ================================================== */
/*  DOM 렌더링                                          */
/* ================================================== */

/* -------------------------------------------------- */
/*  오버레이 포커스 관리                                   */
/*  overlay_focused: 0=Try Again, 1=Exit               */
/* -------------------------------------------------- */

var overlay_focused = 0;
var overlay_active  = false;

function show_overlay(msg)
{
    var display_msg = (msg === 'You Win!') ? 'You Win! \uD83C\uDF89' : msg;

    document.getElementById('overlay_title').textContent = display_msg;
    document.getElementById('overlay').classList.add('show');

    overlay_active = true;

    if (msg === 'You Win!')
    {
        launch_confetti();
    }


    /* Try Again에 포커스 */
    set_overlay_focus(0);
}

function set_overlay_focus(index)
{
    var btns = document.querySelectorAll('#overlay .btn-overlay');
    var i;

    if (index < 0) { index = btns.length - 1; }
    if (index >= btns.length) { index = 0; }

    overlay_focused = index;

    for (i = 0; i < btns.length; i++)
    {
        btns[i].classList.remove('overlay-btn-focused');
    }

    btns[overlay_focused].classList.add('overlay-btn-focused');
    btns[overlay_focused].focus();
}

function handle_overlay_keydown(e)
{
    if (!overlay_active) { return false; }

    if (e.key === 'ArrowLeft')
    {
        e.preventDefault();
        set_overlay_focus(overlay_focused - 1);
        return true;
    }

    if (e.key === 'ArrowRight')
    {
        e.preventDefault();
        set_overlay_focus(overlay_focused + 1);
        return true;
    }

    if (e.key === 'Enter')
    {
        e.preventDefault();
        var btns = document.querySelectorAll('#overlay .btn-overlay');
        btns[overlay_focused].click();
        return true;
    }

    return false;
}

var new_tile_r = -1;
var new_tile_c = -1;

var tile_step   = 100 / size;   /* 25 */
var tile_offset = 4;            /* gap(16px) / size(4) */

function render_animation(tile_moves, merge_board)
{
    var tiles_el   = document.getElementById('tiles');
    var trans      = 'left ' + anim_ms + 'ms ease-out, top ' + anim_ms + 'ms ease-out';
    var covered    = {};
    var score_diff = score - displayed_score;
    var i, m, tile_el, capped_v, r, c;

    is_animating       = true;
    tiles_el.innerHTML = '';

    if (score_diff > 0)
    {
        show_score_popup(score_diff);
    }

    play_move_sound();

    for (i = 0; i < tile_moves.length; i++)
    {
        m        = tile_moves[i];
        capped_v = Math.min(m.val, 8192);

        tile_el                  = document.createElement('div');
        tile_el.className        = 'tile';
        tile_el.textContent      = m.val;
        tile_el.style.transition = 'none';
        tile_el.style.left       = 'calc(' + (m.from_c * tile_step) + '% + ' + (m.from_c * tile_offset) + 'px)';
        tile_el.style.top        = 'calc(' + (m.from_r * tile_step) + '% + ' + (m.from_r * tile_offset) + 'px)';
        tile_el.setAttribute('data-v', capped_v);

        tiles_el.appendChild(tile_el);

        covered[m.to_r + ',' + m.to_c] = true;
    }

    new_tile_r = -1;
    new_tile_c = -1;

    for (r = 0; r < size; r++)
    {
        for (c = 0; c < size; c++)
        {
            if (board[r][c] !== 0 && !covered[r + ',' + c])
            {
                new_tile_r = r;
                new_tile_c = c;
            }
        }
    }

    void tiles_el.offsetHeight;

    for (i = 0; i < tile_moves.length; i++)
    {
        m       = tile_moves[i];
        tile_el = tiles_el.children[i];

        tile_el.style.transition = trans;
        tile_el.style.left       = 'calc(' + (m.to_c * tile_step) + '% + ' + (m.to_c * tile_offset) + 'px)';
        tile_el.style.top        = 'calc(' + (m.to_r * tile_step) + '% + ' + (m.to_r * tile_offset) + 'px)';
    }

    setTimeout(function ()
    {
        is_animating = false;
        render(merge_board);
    }, anim_ms);
}

function render(merge_board)
{
    var tiles_el = document.getElementById('tiles');
    var r, c, v, tile_el, capped_v, cls;

    if (!merge_board)
    {
        is_animating = false;
        new_tile_r   = -1;
        new_tile_c   = -1;
    }

    document.getElementById('score_val').textContent = score;
    document.getElementById('best_val').textContent  = best;
    displayed_score = score;

    tiles_el.innerHTML = '';

    for (r = 0; r < size; r++)
    {
        for (c = 0; c < size; c++)
        {
            v = board[r][c];

            if (v === 0) { continue; }

            capped_v = Math.min(v, 8192);

            if (merge_board && merge_board[r][c])
            {
                cls = 'tile tile-merged';
                play_merge_sound(v);
            }
            else if (r === new_tile_r && c === new_tile_c)
            {
                cls = 'tile tile-new';
            }
            else
            {
                cls = 'tile';
            }

            tile_el             = document.createElement('div');
            tile_el.className   = cls;
            tile_el.textContent = v;
            tile_el.style.left  = 'calc(' + (c * tile_step) + '% + ' + (c * tile_offset) + 'px)';
            tile_el.style.top   = 'calc(' + (r * tile_step) + '% + ' + (r * tile_offset) + 'px)';
            tile_el.setAttribute('data-v', capped_v);

            tiles_el.appendChild(tile_el);
        }
    }
}

function build_grid()
{
    var grid_el = document.getElementById('grid');
    var cell_el, i;

    for (i = 0; i < size * size; i++)
    {
        cell_el           = document.createElement('div');
        cell_el.className = 'cell';
        grid_el.appendChild(cell_el);
    }
}

/* ================================================== */
/*  입력 처리                                           */
/* ================================================== */

var key_map = {
    ArrowLeft:  'left',
    ArrowRight: 'right',
    ArrowUp:    'up',
    ArrowDown:  'down',
    a: 'left',  A: 'left',
    d: 'right', D: 'right',
    w: 'up',    W: 'up',
    s: 'down',  S: 'down'
};

/* 게임 화면이 활성 상태인지 확인 */
function is_game_active()
{
    return document.getElementById('game-screen').style.display !== 'none';
}

/* ① 키보드 입력 */
document.addEventListener('keydown', function (e)
{
    /* 광고 재생 중 → 입력 차단 (gdsdk_wrapper.js에서도 처리) */
    if (GDSDK.adPlaying) { return; }

    /* 메인 메뉴가 보이면 메뉴 키 입력 우선 처리 */
    if (handle_menu_keydown(e))
    {
        return;
    }

    /* 일시정지 팝업 키 처리 */
    if (handle_pause_keydown(e))
    {
        return;
    }

    /* Game Over / Win 오버레이 포커스 처리 */
    if (handle_overlay_keydown(e))
    {
        return;
    }

    /* ESC → 일시정지 팝업 표시 */
    if (e.key === 'Escape' && is_game_active() && !overlay_active)
    {
        e.preventDefault();
        show_pause();
        return;
    }

    var dir = key_map[e.key];

    if (dir && is_game_active() && !pause_active && !overlay_active)
    {
        e.preventDefault();
        move(dir);
        return;
    }

    if (e.key === 'Enter')
    {
        var focused = document.querySelector(':focus');
        if (focused && focused.tagName === 'BUTTON')
        {
            focused.click();
        }
    }
});

/* ② 터치 스와이프 */
var touch_start_x = 0;
var touch_start_y = 0;

document.addEventListener('touchstart', function (e)
{
    touch_start_x = e.touches[0].clientX;
    touch_start_y = e.touches[0].clientY;
}, { passive: true });

document.addEventListener('touchend', function (e)
{
    if (!is_game_active()) { return; }

    var dx = e.changedTouches[0].clientX - touch_start_x;
    var dy = e.changedTouches[0].clientY - touch_start_y;

    if (Math.abs(dx) < 20 && Math.abs(dy) < 20) { return; }

    if (Math.abs(dx) > Math.abs(dy))
    {
        move(dx > 0 ? 'right' : 'left');
    }
    else
    {
        move(dy > 0 ? 'down' : 'up');
    }
}, { passive: true });

/* ③ 마우스 드래그 */
var mouse_down    = false;
var mouse_start_x = 0;
var mouse_start_y = 0;

document.addEventListener('mousedown', function (e)
{
    if (!is_game_active()) { return; }

    mouse_down    = true;
    mouse_start_x = e.clientX;
    mouse_start_y = e.clientY;
});

document.addEventListener('mousemove', function (e)
{
    if (!mouse_down) { return; }
    /* 드래그 중에는 텍스트 선택 방지 */
    e.preventDefault();
});

document.addEventListener('mouseup', function (e)
{
    if (!mouse_down) { return; }
    if (!is_game_active()) { mouse_down = false; return; }

    mouse_down = false;

    var dx = e.clientX - mouse_start_x;
    var dy = e.clientY - mouse_start_y;

    /* 최소 드래그 거리 30px */
    if (Math.abs(dx) < 30 && Math.abs(dy) < 30) { return; }

    if (Math.abs(dx) > Math.abs(dy))
    {
        move(dx > 0 ? 'right' : 'left');
    }
    else
    {
        move(dy > 0 ? 'down' : 'up');
    }
});

/* ================================================== */
/*  시작                                               */
/* ================================================== */

best          = parseInt(safe_get('2048-best', '0'), 10) || 0;
sound_enabled = safe_get('2048-sound', '1') !== '0';

/* 테마 복원 (저장값 없으면 light) */
apply_theme(safe_get('2048-theme', 'light'));

/* 해상도 적용 — CSS zoom 스케일링 */
apply_resolution();

/* 메인 메뉴 초기화 (게임은 Start 선택 시 시작) */
init_main_menu();

/* ================================================== */
/*  해상도 적용                                         */
/*  모든 레이아웃은 1920×1080 기준으로 작성.              */
/*  CSS zoom으로 스케일링 (transform:scale 사용 금지)     */
/* ================================================== */

function apply_resolution()
{
    /* AZE: 1920x1080 기준, CSS zoom으로 스케일링 */
    /* zoom은 #game-wrapper에 적용 — body는 GD 광고 오버레이 기준 */
    var wrapper = document.getElementById('game-wrapper');

    function update_zoom()
    {
        var w    = window.innerWidth;
        var h    = window.innerHeight;
        var zoom = Math.min(w / 1920, h / 1080);
        wrapper.style.zoom = zoom;
    }

    update_zoom();
    window.addEventListener('resize', update_zoom);
}
