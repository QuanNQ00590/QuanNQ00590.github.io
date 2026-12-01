// ============================================================
// Main Menu — Sudoku Quest (AZE / GameDistribution 빌드)
// 메인 화면의 자동 플레이 프리뷰 (9x9 보드가 점진적으로 채워지는 애니메이션)
// ES5 only | snake_case | Allman braces
// ============================================================

// ============================================================
// 화면 비율 적용 — #game_root 컨테이너에만 CSS zoom 적용
// body 자체에는 zoom을 걸지 않음 (GD 광고 iframe이 body 직속이므로
// body에 zoom을 걸면 광고도 축소되어 화면 1/4만 표시되는 문제 발생)
// transform: scale 사용 금지 (GD 광고 오버레이가 깨짐)
//
// 화면 모드:
//   - PC / 모바일 가로 → 1920 x 1080 가로 레이아웃 (기존 그대로)
//   - 모바일 세로     → 1080 x 1920 세로 레이아웃 (CSS @media가 자동으로 컨테이너 크기 변경)
//   JS는 matchMedia로 CSS와 동일한 조건을 감지해 비율 계산 시 기준 해상도만 바꿈
// ============================================================

// 모바일 세로 모드 매체 쿼리 (CSS @media와 동일한 조건)
var MOBILE_PORTRAIT_MQ = '(orientation: portrait) and (pointer: coarse) and (max-width: 900px)';

function fit_screen()
{
    var root = document.getElementById('game_root');
    if (!root) { return; }

    var sw = window.innerWidth;
    var sh = window.innerHeight;

    // CSS와 동일한 조건으로 세로/가로 기준 해상도 결정
    var is_portrait = window.matchMedia(MOBILE_PORTRAIT_MQ).matches;
    var game_w = is_portrait ? 1080 : 1920;
    var game_h = is_portrait ? 1920 : 1080;

    var scale = Math.min(sw / game_w, sh / game_h);
    root.style.zoom = scale;
}

// 즉시 적용 + 리사이즈/회전 시 재적용
fit_screen();
window.addEventListener('resize', fit_screen);
window.addEventListener('orientationchange', fit_screen);
window.addEventListener('DOMContentLoaded', fit_screen);

// 프리뷰 상태
var g_preview =
{
    solution:     [],
    given_mask:   [],
    filled_mask:  [],
    order:        [],
    step:         0,
    cur_r:        0,
    cur_c:        0,
    timer_id:     null,
    inited:       false
};

// 프리뷰 보드 DOM 을 9x9 생성한다
function preview_build_board()
{
    var host = document.getElementById('preview_board');
    if (!host) return;
    host.innerHTML = '';

    var r, c, el;
    for (r = 0; r < 9; r++)
    {
        for (c = 0; c < 9; c++)
        {
            el = document.createElement('div');
            el.className = 'preview_cell';
            if (c === 3 || c === 6) el.className += ' preview_box_left';
            if (r === 3 || r === 6) el.className += ' preview_box_top';
            el.setAttribute('data-r', r);
            el.setAttribute('data-c', c);
            host.appendChild(el);
        }
    }
}

// 프리뷰용 새 퍼즐을 생성한다 (game.js 의 솔버 재사용)
function preview_new_puzzle()
{
    g_preview.solution    = generate_solution();
    g_preview.given_mask  = [];
    g_preview.filled_mask = [];
    g_preview.order       = [];
    g_preview.step        = 0;

    var r, c, i, empty_positions;
    var remove_count = 40;
    var puzzle       = clone_grid(g_preview.solution);
    var positions    = shuffle_array(make_position_array());

    // 간단하게 랜덤 제거 (유일해 검증은 생략 — 프리뷰용)
    for (i = 0; i < remove_count; i++)
    {
        var pos = positions[i];
        var pr  = Math.floor(pos / 9);
        var pc  = pos % 9;
        puzzle[pr][pc] = 0;
    }

    empty_positions = [];
    for (r = 0; r < 9; r++)
    {
        g_preview.given_mask.push([]);
        g_preview.filled_mask.push([]);
        for (c = 0; c < 9; c++)
        {
            g_preview.given_mask[r].push(puzzle[r][c] !== 0);
            g_preview.filled_mask[r].push(puzzle[r][c] !== 0);
            if (puzzle[r][c] === 0)
            {
                empty_positions.push([r, c]);
            }
        }
    }
    shuffle_array(empty_positions);
    g_preview.order = empty_positions;
}

// 프리뷰 보드를 현재 상태에 맞게 다시 그린다
function preview_render()
{
    var cells = document.querySelectorAll('#preview_board .preview_cell');
    var i, el, r, c, val, base;
    for (i = 0; i < cells.length; i++)
    {
        el   = cells[i];
        r    = parseInt(el.getAttribute('data-r'), 10);
        c    = parseInt(el.getAttribute('data-c'), 10);
        base = 'preview_cell';
        if (c === 3 || c === 6) base += ' preview_box_left';
        if (r === 3 || r === 6) base += ' preview_box_top';

        if (g_preview.filled_mask[r][c])
        {
            val = g_preview.solution[r][c];
            if (g_preview.given_mask[r][c])
            {
                el.className = base + ' preview_given';
            }
            else
            {
                el.className = base + ' preview_user';
            }
            el.textContent = val;
        }
        else
        {
            el.className = base;
            el.textContent = '';
        }

        // 현재 커서 위치 하이라이트
        if (r === g_preview.cur_r && c === g_preview.cur_c)
        {
            el.className += ' preview_focus';
        }
    }
}

// 한 스텝 진행 — 다음 빈 칸을 채운다
function preview_tick()
{
    if (g_preview.step >= g_preview.order.length)
    {
        setTimeout(preview_restart, 1500);
        return;
    }

    var pick = g_preview.order[g_preview.step];
    g_preview.cur_r = pick[0];
    g_preview.cur_c = pick[1];
    g_preview.filled_mask[pick[0]][pick[1]] = true;
    g_preview.step++;

    preview_render();
}

// 프리뷰를 초기화하고 애니메이션을 다시 시작한다
function preview_restart()
{
    preview_new_puzzle();
    g_preview.cur_r = 0;
    g_preview.cur_c = 0;
    preview_render();
}

// 프리뷰 애니메이션을 시작한다 (타이머 설정)
function preview_start()
{
    if (!g_preview.inited)
    {
        preview_build_board();
        preview_restart();
        g_preview.inited = true;
    }
    if (g_preview.timer_id === null)
    {
        g_preview.timer_id = setInterval(preview_tick, 220);
    }
}

// 프리뷰 애니메이션을 일시정지한다 (게임 진행 중엔 불필요)
function preview_stop()
{
    if (g_preview.timer_id !== null)
    {
        clearInterval(g_preview.timer_id);
        g_preview.timer_id = null;
    }
}

// ============================================================
// Start 버튼 → 게임 시작 (game.js의 start_game이 첫 1회 광고 처리)
// ============================================================
function menu_start_game()
{
    preview_stop();
    start_game();
}

// ============================================================
// 메인메뉴 초기화 — 프리뷰 시작 (init() 에서 호출됨)
// ============================================================
function mainmenu_init()
{
    preview_start();
}
