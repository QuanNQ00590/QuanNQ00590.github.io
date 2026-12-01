/* ================================================== */
/*  Main Menu — mainmenu.js                           */
/*  2048 메인 메뉴 관리 (AZE / GameDistribution)       */
/* ================================================== */

var menu_focused_index = 0;   /* 0 = Start */
var menu_items         = [];
var demo_board         = [];
var demo_timer         = null;
var demo_turn          = 0;
var demo_max_turns     = 7;
var demo_interval      = 1500; /* ms between demo moves */
var demo_anim_ms       = 180;  /* 슬라이드 애니메이션 시간 */
var demo_animating     = false;
var demo_step          = 25;   /* 100/4 */
var demo_offset        = 2;    /* gap(8)/4 */

/* -------------------------------------------------- */
/*  메뉴 초기화                                         */
/* -------------------------------------------------- */

function init_main_menu()
{
    menu_items = document.querySelectorAll('.menu-btn');
    set_menu_focus(0);
    build_menu_preview_grid();
    start_demo_play();
}

/* -------------------------------------------------- */
/*  포커스 설정                                         */
/* -------------------------------------------------- */

function set_menu_focus(index)
{
    var i;

    if (index < 0) { index = menu_items.length - 1; }
    if (index >= menu_items.length) { index = 0; }

    menu_focused_index = index;

    for (i = 0; i < menu_items.length; i++)
    {
        menu_items[i].classList.remove('menu-btn-focused');
    }

    menu_items[menu_focused_index].classList.add('menu-btn-focused');
    menu_items[menu_focused_index].focus();
}

/* -------------------------------------------------- */
/*  메뉴 선택 실행                                      */
/* -------------------------------------------------- */

function select_menu_item()
{
    if (menu_focused_index === 0)
    {
        on_start_pressed();
    }
}

/* -------------------------------------------------- */
/*  게임 시작 — 메뉴 숨기고 게임 표시                     */
/* -------------------------------------------------- */

/* -------------------------------------------------- */
/*  Start 버튼 클릭 → preroll 광고 후 게임 시작          */
/* -------------------------------------------------- */

function on_start_pressed()
{
    GDSDK.showAd().then(function ()
    {
        start_game();
    });
}

function start_game()
{
    stop_demo_play();

    document.getElementById('main-menu').style.display = 'none';
    document.getElementById('game-screen').style.display = 'flex';

    /* 격자 초기화 (재진입 시 중복 방지) */
    document.getElementById('grid').innerHTML = '';
    build_grid();
    new_game();
    show_hint_if_needed();
}

/* -------------------------------------------------- */
/*  미리보기 보드 — 격자 셀 생성                          */
/* -------------------------------------------------- */

function build_menu_preview_grid()
{
    var grid_el = document.getElementById('menu-preview-grid');
    var i, cell;

    grid_el.innerHTML = '';

    for (i = 0; i < 16; i++)
    {
        cell           = document.createElement('div');
        cell.className = 'cell';
        grid_el.appendChild(cell);
    }
}

/* -------------------------------------------------- */
/*  데모 자동 플레이                                     */
/* -------------------------------------------------- */

function start_demo_play()
{
    demo_board = [];
    demo_turn  = 0;

    var r, c;
    for (r = 0; r < 4; r++)
    {
        demo_board[r] = [];
        for (c = 0; c < 4; c++)
        {
            demo_board[r][c] = 0;
        }
    }

    demo_add_random();
    demo_add_random();
    demo_render();

    demo_timer = setInterval(function ()
    {
        demo_turn++;

        if (demo_turn > demo_max_turns)
        {
            /* 리셋하고 다시 시작 */
            stop_demo_play();
            start_demo_play();
            return;
        }

        demo_do_move();

    }, demo_interval);
}

function stop_demo_play()
{
    if (demo_timer)
    {
        clearInterval(demo_timer);
        demo_timer = null;
    }
}

/* 데모용 랜덤 타일 추가 */
function demo_add_random()
{
    var empty = [];
    var r, c, pick;

    for (r = 0; r < 4; r++)
    {
        for (c = 0; c < 4; c++)
        {
            if (demo_board[r][c] === 0)
            {
                empty.push([r, c]);
            }
        }
    }

    if (empty.length === 0) { return; }

    pick = empty[Math.floor(Math.random() * empty.length)];
    demo_board[pick[0]][pick[1]] = (Math.random() < 0.9) ? 2 : 4;
}

/* 데모용 이동 — 슬라이드 애니메이션 포함 */
function demo_do_move()
{
    if (demo_animating) { return; }

    var dirs     = ['left', 'right', 'up', 'down'];
    var shuffled = dirs.slice();
    var i, j, temp, dir, prev, changed;

    /* 랜덤 순서로 시도 */
    for (i = shuffled.length - 1; i > 0; i--)
    {
        j            = Math.floor(Math.random() * (i + 1));
        temp         = shuffled[i];
        shuffled[i]  = shuffled[j];
        shuffled[j]  = temp;
    }

    for (i = 0; i < shuffled.length; i++)
    {
        dir  = shuffled[i];
        prev = demo_copy_board();

        /* 타일 이동 경로 계산 (슬라이드 전) */
        var tile_moves = demo_get_tile_moves(prev, dir);

        /* 보드에 실제 슬라이드 적용 */
        demo_slide(dir);

        changed = false;
        for (var r = 0; r < 4; r++)
        {
            for (var c = 0; c < 4; c++)
            {
                if (demo_board[r][c] !== prev[r][c])
                {
                    changed = true;
                }
            }
        }

        if (changed)
        {
            demo_add_random();
            demo_render_animation(tile_moves);
            return;
        }
    }

    /* 이동 불가 — 리셋 */
    stop_demo_play();
    start_demo_play();
}

function demo_copy_board()
{
    var copy = [];
    var r, c;

    for (r = 0; r < 4; r++)
    {
        copy[r] = [];
        for (c = 0; c < 4; c++)
        {
            copy[r][c] = demo_board[r][c];
        }
    }

    return copy;
}

/* -------------------------------------------------- */
/*  데모용 타일 이동 경로 계산                             */
/*  실제 게임의 get_tile_moves 와 동일한 로직              */
/* -------------------------------------------------- */

function demo_get_tile_moves(prev_board, dir)
{
    var all_moves = [];
    var i;

    if (dir === 'left' || dir === 'right')
    {
        for (i = 0; i < 4; i++)
        {
            demo_get_line_moves(prev_board[i], dir, i, 'row', all_moves);
        }
    }
    else
    {
        for (i = 0; i < 4; i++)
        {
            var col = [prev_board[0][i], prev_board[1][i], prev_board[2][i], prev_board[3][i]];
            demo_get_line_moves(col, dir, i, 'col', all_moves);
        }
    }

    return all_moves;
}

function demo_get_line_moves(values, dir, line_idx, axis, moves)
{
    var sources    = [];
    var result_idx, step_dir, i;

    if (dir === 'left' || dir === 'up')
    {
        for (i = 0; i < 4; i++)
        {
            if (values[i] !== 0)
            {
                sources.push({ val: values[i], idx: i });
            }
        }
        result_idx = 0;
        step_dir   = 1;
    }
    else
    {
        for (i = 3; i >= 0; i--)
        {
            if (values[i] !== 0)
            {
                sources.push({ val: values[i], idx: i });
            }
        }
        result_idx = 3;
        step_dir   = -1;
    }

    i = 0;
    while (i < sources.length)
    {
        if (i + 1 < sources.length && sources[i].val === sources[i + 1].val)
        {
            /* 합치기: 두 타일이 같은 목적지로 이동 */
            if (axis === 'row')
            {
                moves.push({ val: sources[i].val,     from_r: line_idx, from_c: sources[i].idx,     to_r: line_idx, to_c: result_idx, merged: true });
                moves.push({ val: sources[i + 1].val, from_r: line_idx, from_c: sources[i + 1].idx, to_r: line_idx, to_c: result_idx, merged: true });
            }
            else
            {
                moves.push({ val: sources[i].val,     from_r: sources[i].idx,     from_c: line_idx, to_r: result_idx, to_c: line_idx, merged: true });
                moves.push({ val: sources[i + 1].val, from_r: sources[i + 1].idx, from_c: line_idx, to_r: result_idx, to_c: line_idx, merged: true });
            }
            i += 2;
        }
        else
        {
            if (axis === 'row')
            {
                moves.push({ val: sources[i].val, from_r: line_idx,        from_c: sources[i].idx, to_r: line_idx,   to_c: result_idx, merged: false });
            }
            else
            {
                moves.push({ val: sources[i].val, from_r: sources[i].idx, from_c: line_idx,        to_r: result_idx, to_c: line_idx,   merged: false });
            }
            i += 1;
        }

        result_idx += step_dir;
    }
}

/* -------------------------------------------------- */
/*  데모 슬라이드 애니메이션                               */
/*  1) FROM 위치에 타일 배치 (transition 없음)            */
/*  2) reflow 강제                                      */
/*  3) transition 활성화 → TO 위치로 슬라이드             */
/*  4) 완료 후 최종 보드 렌더링 (새 타일 포함)              */
/* -------------------------------------------------- */

function demo_render_animation(tile_moves)
{
    var tiles_el = document.getElementById('menu-preview-tiles');
    var trans    = 'left ' + demo_anim_ms + 'ms ease-out, top ' + demo_anim_ms + 'ms ease-out';
    var covered  = {};
    var i, m, tile_el, capped_v;

    demo_animating     = true;
    tiles_el.innerHTML = '';

    /* 1) FROM 위치에 타일 배치 (transition 없음) */
    for (i = 0; i < tile_moves.length; i++)
    {
        m        = tile_moves[i];
        capped_v = Math.min(m.val, 512);

        tile_el                  = document.createElement('div');
        tile_el.className        = 'ptile';
        tile_el.textContent      = m.val;
        tile_el.style.transition = 'none';
        tile_el.style.left       = 'calc(' + (m.from_c * demo_step) + '% + ' + (m.from_c * demo_offset) + 'px)';
        tile_el.style.top        = 'calc(' + (m.from_r * demo_step) + '% + ' + (m.from_r * demo_offset) + 'px)';
        tile_el.setAttribute('data-v', capped_v);

        tiles_el.appendChild(tile_el);

        covered[m.to_r + ',' + m.to_c] = true;
    }

    /* 2) 강제 reflow */
    void tiles_el.offsetHeight;

    /* 3) transition 활성화 → TO 위치로 슬라이드 */
    for (i = 0; i < tile_moves.length; i++)
    {
        m       = tile_moves[i];
        tile_el = tiles_el.children[i];

        tile_el.style.transition = trans;
        tile_el.style.left       = 'calc(' + (m.to_c * demo_step) + '% + ' + (m.to_c * demo_offset) + 'px)';
        tile_el.style.top        = 'calc(' + (m.to_r * demo_step) + '% + ' + (m.to_r * demo_offset) + 'px)';
    }

    /* 4) 애니메이션 완료 후 최종 렌더링 (새 타일 + 합치기 효과) */
    setTimeout(function ()
    {
        demo_animating = false;
        demo_render_final(covered);
    }, demo_anim_ms);
}

/* -------------------------------------------------- */
/*  데모 보드 최종 렌더링                                 */
/*  슬라이드 완료 후 호출 — 새 타일에 등장 애니메이션       */
/*  합쳐진 타일에 팝 애니메이션 적용                       */
/* -------------------------------------------------- */

function demo_render_final(covered)
{
    var tiles_el = document.getElementById('menu-preview-tiles');
    var r, c, v, tile_el, capped_v, cls;

    tiles_el.innerHTML = '';

    for (r = 0; r < 4; r++)
    {
        for (c = 0; c < 4; c++)
        {
            v = demo_board[r][c];
            if (v === 0) { continue; }

            capped_v = Math.min(v, 512);

            /* 새 타일 = 보드에 있지만 이동 목적지에 없는 칸 */
            if (covered && !covered[r + ',' + c])
            {
                cls = 'ptile ptile-new';
            }
            else
            {
                cls = 'ptile';
            }

            tile_el             = document.createElement('div');
            tile_el.className   = cls;
            tile_el.textContent = v;
            tile_el.style.left  = 'calc(' + (c * demo_step) + '% + ' + (c * demo_offset) + 'px)';
            tile_el.style.top   = 'calc(' + (r * demo_step) + '% + ' + (r * demo_offset) + 'px)';
            tile_el.setAttribute('data-v', capped_v);

            tiles_el.appendChild(tile_el);
        }
    }
}

function demo_slide(dir)
{
    var i, line, result;

    if (dir === 'left')
    {
        for (i = 0; i < 4; i++)
        {
            line   = demo_board[i].slice();
            result = demo_slide_line(line);
            demo_board[i] = result;
        }
    }
    else if (dir === 'right')
    {
        for (i = 0; i < 4; i++)
        {
            line   = demo_board[i].slice().reverse();
            result = demo_slide_line(line);
            demo_board[i] = result.reverse();
        }
    }
    else if (dir === 'up')
    {
        for (i = 0; i < 4; i++)
        {
            line   = [demo_board[0][i], demo_board[1][i], demo_board[2][i], demo_board[3][i]];
            result = demo_slide_line(line);
            demo_board[0][i] = result[0];
            demo_board[1][i] = result[1];
            demo_board[2][i] = result[2];
            demo_board[3][i] = result[3];
        }
    }
    else if (dir === 'down')
    {
        for (i = 0; i < 4; i++)
        {
            line   = [demo_board[3][i], demo_board[2][i], demo_board[1][i], demo_board[0][i]];
            result = demo_slide_line(line);
            demo_board[3][i] = result[0];
            demo_board[2][i] = result[1];
            demo_board[1][i] = result[2];
            demo_board[0][i] = result[3];
        }
    }
}

function demo_slide_line(line)
{
    var packed = [];
    var out    = [];
    var i;

    for (i = 0; i < line.length; i++)
    {
        if (line[i] !== 0) { packed.push(line[i]); }
    }

    i = 0;
    while (i < packed.length)
    {
        if (i + 1 < packed.length && packed[i] === packed[i + 1])
        {
            out.push(packed[i] * 2);
            i += 2;
        }
        else
        {
            out.push(packed[i]);
            i += 1;
        }
    }

    while (out.length < 4)
    {
        out.push(0);
    }

    return out;
}

/* -------------------------------------------------- */
/*  데모 보드 초기 렌더링 (첫 화면, 애니메이션 없음)       */
/* -------------------------------------------------- */

function demo_render()
{
    var tiles_el = document.getElementById('menu-preview-tiles');
    var r, c, v, tile_el, capped_v;

    tiles_el.innerHTML = '';

    for (r = 0; r < 4; r++)
    {
        for (c = 0; c < 4; c++)
        {
            v = demo_board[r][c];
            if (v === 0) { continue; }

            capped_v = Math.min(v, 512);

            tile_el             = document.createElement('div');
            tile_el.className   = 'ptile ptile-new';
            tile_el.textContent = v;
            tile_el.style.left  = 'calc(' + (c * demo_step) + '% + ' + (c * demo_offset) + 'px)';
            tile_el.style.top   = 'calc(' + (r * demo_step) + '% + ' + (r * demo_offset) + 'px)';
            tile_el.setAttribute('data-v', capped_v);

            tiles_el.appendChild(tile_el);
        }
    }
}

/* -------------------------------------------------- */
/*  메뉴 키보드 입력 처리                                */
/* -------------------------------------------------- */

function handle_menu_keydown(e)
{
    var main_menu = document.getElementById('main-menu');

    /* 메뉴가 보이지 않으면 무시 */
    if (main_menu.style.display === 'none')
    {
        return false;
    }

    if (e.key === 'ArrowLeft')
    {
        e.preventDefault();
        set_menu_focus(menu_focused_index - 1);
        return true;
    }

    if (e.key === 'ArrowRight')
    {
        e.preventDefault();
        set_menu_focus(menu_focused_index + 1);
        return true;
    }

    if (e.key === 'Enter')
    {
        e.preventDefault();
        select_menu_item();
        return true;
    }

    return false;
}
