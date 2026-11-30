// ============================================================
// Main Menu - Solitaire (AZE / GameDistribution)
// 메인 화면의 카드 프리뷰 애니메이션 + Ad-gated Start
// ES5 only | snake_case | Allman braces
// ============================================================

// ============================================================
// 해상도 자동 fit - 1920x1080 기준 보드를 CSS zoom 으로 맞춘다
// + viewport 중앙 정렬을 위해 left/top 도 함께 계산
//   (CSS zoom 은 position 값도 함께 스케일링하므로 보정 필요)
// transform:scale 은 GD 광고 오버레이와 충돌하므로 사용 금지
// ============================================================
function fit_screen()
{
    var root = document.getElementById('game_root');
    if (!root) { return; }
    var vw = window.innerWidth  || document.documentElement.clientWidth;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var scale = Math.min(vw / 1920, vh / 1080);

    root.style.zoom = scale.toString();

    /* 시각적 중앙 정렬:
       원하는 시각 left = (vw - 1920*scale) / 2
       그러나 CSS zoom 은 left 값도 곱하므로 left 입력값은 / scale 로 나눔
       => left_input = (vw - 1920*scale) / 2 / scale = vw/(2*scale) - 960 */
    var left_in = (vw / scale - 1920) / 2;
    var top_in  = (vh / scale - 1080) / 2;
    root.style.left = left_in + 'px';
    root.style.top  = top_in  + 'px';
}

window.addEventListener('resize', fit_screen, false);
window.addEventListener('orientationchange', fit_screen, false);
/* 초기 호출은 DOMContentLoaded 후로 main.js 에서 처리 */

// ============================================================
// 프리뷰 - 실제 솔리테어 미니 보드가 자동 플레이되는 데모
// solver.js 의 gen_moves / apply 로직을 재사용해 그럴듯한 AI 플레이 연출
// ============================================================

// 미니 카드 치수 상수 - 2048 스타일 대형 프리뷰에 맞춰 확대
var PV_CARD_W = 62;
var PV_CARD_H = 86;
var PV_UP_OFF = 20;  // 앞면 카드 세로 간격
var PV_DN_OFF = 8;   // 뒷면 카드 세로 간격

var g_preview =
{
    state:       null,   // solver 상태 형식
    timer_id:    null,
    active:      false,
    animating:   false,  // (현재 미사용 - 고스트 애니메이션 제거됨)
    moves_done:  0,
    max_moves:   250,    // 이 횟수 지나면 강제 재시작 (무한루프 방지)
    last_move:   null,
    stock_cycle: 0       // 연속 draw/recycle 횟수
};

// 반복 패턴 감지 임계치 - 이동 없이 연속으로 스톡만 만지면 정체로 판정
var PV_MAX_STOCK_CYCLE = 14;

// 애니메이션 파라미터 - LG TV 성능 고려하여 단순화
var PV_TICK_MS        = 1400;   // 매 수 간격 (고스트 제거로 더 느리게)
var PV_ANIM_MS        = 0;
var PV_POST_SETTLE_MS = 0;

// 이미지 경로 + 경로 캐시
var PV_RANK_TO_TOKEN = { 1:"a", 2:"2", 3:"3", 4:"4", 5:"5", 6:"6", 7:"7",
    8:"8", 9:"9", 10:"10", 11:"j", 12:"q", 13:"k" };
function pv_card_src(card) { return card_image_path(card); }

// DOM 엘리먼트 캐시 - 매 틱 getElementById 호출 회피
var PV_DOM = null;
function pv_cache_dom()
{
    if (PV_DOM) { return; }
    PV_DOM = {
        stock: document.getElementById("pv_stock"),
        waste: document.getElementById("pv_waste"),
        foundations: [],
        tableau: []
    };
    for (var i = 0; i < 4; i++)
    {
        PV_DOM.foundations[i] = document.getElementById("pv_fnd_" + i);
    }
    for (var j = 0; j < 7; j++)
    {
        PV_DOM.tableau[j] = document.getElementById("pv_col_" + j);
    }
}

// 카드 엘리먼트 생성 - 매 렌더 최소 비용
function pv_make_card_el(card)
{
    var div = document.createElement("div");
    div.className = "pv_card";
    var img = document.createElement("img");
    img.src = pv_card_src(card);
    img.alt = "";
    img.draggable = false;
    div.appendChild(img);
    return div;
}

// 자식 요소 일괄 제거 (innerHTML 보다 가벼움)
function pv_clear(el)
{
    while (el.firstChild) { el.removeChild(el.firstChild); }
}

// 새 게임 상태 생성 (solver 형식과 동일)
function pv_new_state(draw_mode)
{
    // 임의 덱 생성 (solver.js 가 로드되기 전일 수 있어 내부 구현)
    var SUITS = ["spade", "heart", "diamond", "clover"];
    var RANKS = [1,2,3,4,5,6,7,8,9,10,11,12,13];
    var deck = [];
    var s, r;
    for (s = 0; s < SUITS.length; s++)
    {
        for (r = 0; r < RANKS.length; r++)
        {
            deck.push({ suit: SUITS[s], rank: RANKS[r], face_up: false });
        }
    }
    // Fisher-Yates
    var i, j, t;
    for (i = deck.length - 1; i > 0; i--)
    {
        j = Math.floor(Math.random() * (i + 1));
        t = deck[i]; deck[i] = deck[j]; deck[j] = t;
    }

    var state =
    {
        stock: [], waste: [],
        foundations: [[],[],[],[]],
        tableau: [[],[],[],[],[],[],[]],
        draw_mode: draw_mode || 1
    };
    var col, row;
    for (col = 0; col < 7; col++)
    {
        for (row = 0; row <= col; row++)
        {
            var c = deck.pop();
            state.tableau[col].push(
                { suit: c.suit, rank: c.rank, face_up: (row === col) });
        }
    }
    while (deck.length > 0)
    {
        var rc = deck.pop();
        state.stock.push({ suit: rc.suit, rank: rc.rank, face_up: false });
    }
    return state;
}

// zone 별 렌더 - surgical update 용

function pv_render_stock()
{
    var s = g_preview.state;
    if (!s) { return; }
    pv_clear(PV_DOM.stock);
    if (s.stock.length > 0)
    {
        var top = s.stock[s.stock.length - 1];
        var e = pv_make_card_el(
            { suit: top.suit, rank: top.rank, face_up: false });
        PV_DOM.stock.appendChild(e);
    }
}

function pv_render_waste()
{
    var s = g_preview.state;
    if (!s) { return; }
    pv_clear(PV_DOM.waste);
    if (s.waste.length > 0)
    {
        var wtop = s.waste[s.waste.length - 1];
        var we = pv_make_card_el(
            { suit: wtop.suit, rank: wtop.rank, face_up: true });
        PV_DOM.waste.appendChild(we);
    }
}

function pv_render_foundation(idx)
{
    var s = g_preview.state;
    if (!s) { return; }
    var fel = PV_DOM.foundations[idx];
    pv_clear(fel);
    var pile = s.foundations[idx];
    if (pile.length > 0)
    {
        var ftop = pile[pile.length - 1];
        var fe = pv_make_card_el(
            { suit: ftop.suit, rank: ftop.rank, face_up: true });
        fel.appendChild(fe);
    }
}

function pv_render_tableau_col(col_idx)
{
    var s = g_preview.state;
    if (!s) { return; }
    var col_el = PV_DOM.tableau[col_idx];
    var col = s.tableau[col_idx];
    pv_clear(col_el);
    if (col.length === 0) { return; }
    var frag = document.createDocumentFragment();
    var y = 0;
    for (var i = 0; i < col.length; i++)
    {
        var card = col[i];
        var el = pv_make_card_el(card);
        el.style.top = y + "px";
        el.style.left = "0px";
        frag.appendChild(el);
        y += card.face_up ? PV_UP_OFF : PV_DN_OFF;
    }
    col_el.appendChild(frag);
}

// 전체 보드 렌더 (첫 렌더 및 재시작 시에만 호출)
function pv_render()
{
    pv_cache_dom();
    var s = g_preview.state;
    if (!s) { return; }
    pv_render_stock();
    pv_render_waste();
    for (var fi = 0; fi < 4; fi++) { pv_render_foundation(fi); }
    for (var c = 0; c < 7; c++) { pv_render_tableau_col(c); }

    if (g_preview.last_move) { pv_highlight_last_move(); }
}

// move 의 영향 zone 만 부분 렌더 (surgical update - 매 틱 비용 대폭 감소)
function pv_render_affected(move)
{
    if (!move) { return; }
    pv_cache_dom();

    // 이동 타입별로 변경된 영역만 업데이트
    if (move.type === "draw")
    {
        pv_render_stock();
        pv_render_waste();
    }
    else if (move.type === "recycle")
    {
        pv_render_stock();
        pv_render_waste();
    }
    else if (move.type === "t2f")
    {
        pv_render_tableau_col(move.col);
        pv_render_foundation(move.fi);
    }
    else if (move.type === "w2f")
    {
        pv_render_waste();
        pv_render_foundation(move.fi);
    }
    else if (move.type === "t2t")
    {
        pv_render_tableau_col(move.sc);
        pv_render_tableau_col(move.dc);
    }
    else if (move.type === "w2t")
    {
        pv_render_waste();
        pv_render_tableau_col(move.tc);
    }
}

// 보드 기준 상대 좌표
function pv_get_rect(el)
{
    if (!el) { return null; }
    var board = document.getElementById("pv_board");
    if (!board) { return null; }
    var r = el.getBoundingClientRect();
    var br = board.getBoundingClientRect();
    return { x: r.left - br.left, y: r.top - br.top };
}

// 이동 전 소스 카드의 현재 위치 측정 (surgical update 전에 호출)
function pv_measure_src_rect(move)
{
    pv_cache_dom();
    var src_el = null;
    if (move.type === "t2f")
    {
        var cards = PV_DOM.tableau[move.col].querySelectorAll(".pv_card");
        src_el = cards[cards.length - 1];
    }
    else if (move.type === "w2f" || move.type === "w2t")
    {
        src_el = PV_DOM.waste.querySelector(".pv_card");
    }
    else if (move.type === "t2t")
    {
        var tcards = PV_DOM.tableau[move.sc].querySelectorAll(".pv_card");
        src_el = tcards[move.si] || tcards[tcards.length - 1];
    }
    else if (move.type === "draw")
    {
        src_el = PV_DOM.stock.querySelector(".pv_card");
    }
    return pv_get_rect(src_el);
}

// 이동 후 도착 카드의 DOM 엘리먼트 반환 (surgical update 후에 호출)
function pv_find_dest_el(move)
{
    pv_cache_dom();
    if (move.type === "t2f" || move.type === "w2f")
    {
        return PV_DOM.foundations[move.fi].querySelector(".pv_card");
    }
    if (move.type === "t2t")
    {
        var dcards = PV_DOM.tableau[move.dc].querySelectorAll(".pv_card");
        return dcards.length > 0 ? dcards[dcards.length - 1] : null;
    }
    if (move.type === "w2t")
    {
        var tcards = PV_DOM.tableau[move.tc].querySelectorAll(".pv_card");
        return tcards.length > 0 ? tcards[tcards.length - 1] : null;
    }
    if (move.type === "draw")
    {
        return PV_DOM.waste.querySelector(".pv_card");
    }
    return null;
}

// 도착 카드를 소스 위치에서 슬라이드 in - GPU 가속 transform 애니메이션
// 추가 DOM 생성 없이 기존 엘리먼트에 transform 만 적용
function pv_slide_in(dest_el, src_rect)
{
    if (!dest_el || !src_rect) { return; }
    var dest_rect = pv_get_rect(dest_el);
    if (!dest_rect) { return; }
    var dx = src_rect.x - dest_rect.x;
    var dy = src_rect.y - dest_rect.y;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) { return; }

    // 시작: 소스 위치로 transform (전환 없이)
    dest_el.style.transition = "none";
    dest_el.style.transform = "translate(" + dx + "px, " + dy + "px)";

    // 리플로우 강제 후 전환 적용하여 자연 위치로 슬라이드
    void dest_el.offsetWidth;
    dest_el.style.transition = "transform 0.4s cubic-bezier(0.25,1.1,0.5,1)";
    dest_el.style.transform = "translate(0, 0)";

    // 애니메이션 끝나면 transition 제거 (다음 pv_moved 펄스와 충돌 방지)
    setTimeout(function ()
    {
        if (dest_el)
        {
            dest_el.style.transition = "";
            dest_el.style.transform = "";
        }
    }, 450);
}

// 마지막 이동의 목적지 카드에 살짝 강조
function pv_highlight_last_move()
{
    var m = g_preview.last_move;
    if (!m) { return; }
    var target_el = null;
    var s = g_preview.state;

    if (m.dest_zone === "foundation")
    {
        var fel = document.getElementById("pv_fnd_" + m.dest_index);
        target_el = fel.querySelector(".pv_card");
    }
    else if (m.dest_zone === "tableau")
    {
        var col_el = document.getElementById("pv_col_" + m.dest_index);
        var cards = col_el.querySelectorAll(".pv_card");
        if (cards.length > 0) { target_el = cards[cards.length - 1]; }
    }
    else if (m.dest_zone === "waste")
    {
        target_el = document.querySelector("#pv_waste .pv_card");
    }
    if (target_el)
    {
        target_el.classList.add("pv_moved");
        setTimeout(function ()
        {
            if (target_el) { target_el.classList.remove("pv_moved"); }
        }, 500);
    }
}

// 가능한 이동 중 가장 좋은 것 하나를 적용 (solver 로직 간소화 버전 내장)
function pv_auto_play_one_step()
{
    var s = g_preview.state;
    if (!s) { return false; }

    // solver 가 로드되어 있으면 solver_gen_moves + solver_apply 재사용
    if (typeof solver_gen_moves === "function" &&
        typeof solver_apply === "function")
    {
        var moves = solver_gen_moves(s);
        if (moves.length === 0) { return false; }
        var m = moves[0];  // 최우선 순위
        g_preview.state = solver_apply(s, m);
        g_preview.last_move = pv_describe_dest(m);
        return true;
    }
    // fallback - solver 없으면 무한 드로우만
    if (s.stock.length > 0)
    {
        var card = s.stock.pop();
        card.face_up = true;
        s.waste.push(card);
        g_preview.last_move = { dest_zone: "waste", dest_index: 0 };
        return true;
    }
    while (s.waste.length > 0)
    {
        var wc = s.waste.pop();
        wc.face_up = false;
        s.stock.push(wc);
    }
    return true;
}

// solver 이동을 {dest_zone, dest_index} 로 변환 (시각 효과용)
function pv_describe_dest(m)
{
    if (m.type === "t2f" || m.type === "w2f")
    {
        return { dest_zone: "foundation", dest_index: m.fi };
    }
    if (m.type === "t2t")
    {
        return { dest_zone: "tableau", dest_index: m.dc };
    }
    if (m.type === "w2t")
    {
        return { dest_zone: "tableau", dest_index: m.tc };
    }
    if (m.type === "draw")
    {
        return { dest_zone: "waste", dest_index: 0 };
    }
    return null;
}

// 승리 검사
function pv_is_won(s)
{
    return s.foundations[0].length + s.foundations[1].length
        + s.foundations[2].length + s.foundations[3].length === 52;
}

// 특정 zone/index 의 현재 DOM 엘리먼트 찾기 (플라잉 소스/목적지 위치 측정용)
function pv_find_el(zone, index)
{
    if (zone === "stock")
    {
        return document.querySelector("#pv_stock .pv_card")
            || document.getElementById("pv_stock");
    }
    if (zone === "waste")
    {
        return document.querySelector("#pv_waste .pv_card")
            || document.getElementById("pv_waste");
    }
    if (zone === "foundation")
    {
        var fel = document.getElementById("pv_fnd_" + index);
        var c = fel ? fel.querySelector(".pv_card") : null;
        return c || fel;
    }
    if (zone === "tableau")
    {
        var col_el = document.getElementById("pv_col_" + index);
        if (!col_el) { return null; }
        var cards = col_el.querySelectorAll(".pv_card");
        if (cards.length > 0) { return cards[cards.length - 1]; }
        return col_el;
    }
    return null;
}

// 보드 기준 상대 좌표로 bounding rect 반환
function pv_rect_of(el)
{
    if (!el) { return null; }
    var board = document.getElementById("pv_board");
    if (!board) { return null; }
    var r = el.getBoundingClientRect();
    var br = board.getBoundingClientRect();
    return { x: r.left - br.left, y: r.top - br.top, w: r.width, h: r.height };
}

// move 로부터 이동할 카드 객체 추출 (고스트 이미지용)
function pv_move_card(move, state)
{
    if (move.type === "t2f")
    {
        var col = state.tableau[move.col];
        return col[col.length - 1];
    }
    if (move.type === "w2f" || move.type === "w2t")
    {
        return state.waste[state.waste.length - 1];
    }
    if (move.type === "t2t")
    {
        return state.tableau[move.sc][move.si];
    }
    if (move.type === "draw")
    {
        return state.stock[state.stock.length - 1];
    }
    return null;
}

// move 의 소스 zone/index
function pv_move_src(move)
{
    if (move.type === "t2f") { return { zone: "tableau", index: move.col }; }
    if (move.type === "w2f") { return { zone: "waste",   index: 0 }; }
    if (move.type === "t2t") { return { zone: "tableau", index: move.sc }; }
    if (move.type === "w2t") { return { zone: "waste",   index: 0 }; }
    if (move.type === "draw"){ return { zone: "stock",   index: 0 }; }
    return null;
}

// move 의 목적지 zone/index
function pv_move_dest(move)
{
    if (move.type === "t2f" || move.type === "w2f")
    {
        return { zone: "foundation", index: move.fi };
    }
    if (move.type === "t2t") { return { zone: "tableau", index: move.dc }; }
    if (move.type === "w2t") { return { zone: "tableau", index: move.tc }; }
    if (move.type === "draw"){ return { zone: "waste",   index: 0 }; }
    return null;
}

// 카드 한 장의 플라잉 애니메이션 (source_rect → dest_rect)
// callback 은 애니메이션 종료 후 호출
function pv_fly_card(card_obj, src_rect, dest_rect, flip_during, callback)
{
    var board = document.getElementById("pv_board");
    if (!board || !src_rect || !dest_rect)
    {
        if (callback) { callback(); }
        return;
    }

    // 시작 시점은 뒷면 (draw 시)이면 뒷면부터, 아니면 카드 그대로
    var start_card = flip_during
        ? { suit: card_obj.suit, rank: card_obj.rank, face_up: false }
        : card_obj;

    var ghost = pv_make_card_el(start_card);
    ghost.style.position = "absolute";
    ghost.style.left = src_rect.x + "px";
    ghost.style.top  = src_rect.y + "px";
    ghost.style.zIndex = "1000";
    ghost.style.transition = "none";
    ghost.style.boxShadow = "0 6px 14px rgba(0,0,0,0.65), 0 0 12px rgba(255,220,120,0.65)";
    board.appendChild(ghost);

    // 리플로우 후 전환 적용
    void ghost.offsetWidth;
    ghost.style.transition = "left " + PV_ANIM_MS
        + "ms cubic-bezier(0.3,1.1,0.5,1), top " + PV_ANIM_MS
        + "ms cubic-bezier(0.3,1.1,0.5,1)";
    ghost.style.left = dest_rect.x + "px";
    ghost.style.top  = dest_rect.y + "px";

    // 비행 중 카드 뒤집기 (draw 타입)
    if (flip_during)
    {
        setTimeout(function ()
        {
            var img = ghost.querySelector("img");
            if (img)
            {
                img.src = pv_card_src(
                    { suit: card_obj.suit, rank: card_obj.rank, face_up: true });
            }
        }, Math.floor(PV_ANIM_MS / 2));
    }

    // 도착 후 정리
    setTimeout(function ()
    {
        if (ghost.parentNode) { ghost.parentNode.removeChild(ghost); }
        if (callback) { callback(); }
    }, PV_ANIM_MS + PV_POST_SETTLE_MS);
}

// 매 틱: 자동 플레이 1수 진행 (소스 측정 → 이동 실행 → 렌더 → 고스트 플라잉)
function preview_tick()
{
    if (!g_preview.active)  { return; }
    if (g_preview.animating) { return; }   // 이전 애니메이션 진행 중이면 skip

    // 승리 / 이동 한계 도달 → 재시작
    if (!g_preview.state ||
        pv_is_won(g_preview.state) ||
        g_preview.moves_done >= g_preview.max_moves)
    {
        preview_restart();
        return;
    }

    // 스톡 재순환 과다 → 정체로 판정하여 재시작
    if (g_preview.stock_cycle >= PV_MAX_STOCK_CYCLE)
    {
        preview_restart();
        return;
    }

    // (solver_hash 기반 반복 감지는 매 틱 긴 문자열 생성으로 비용이 커서 제거.
    //  대신 stock_cycle 제한 + max_moves 제한만 사용 - 충분히 유의미한 진행 보장)

    if (typeof solver_gen_moves !== "function")
    {
        pv_auto_play_one_step();
        g_preview.moves_done++;
        pv_render();
        return;
    }

    var moves = solver_gen_moves(g_preview.state);
    if (moves.length === 0)
    {
        preview_restart();
        return;
    }

    var move = moves[0];

    // draw / recycle 연속 카운터 갱신
    if (move.type === "draw" || move.type === "recycle")
    {
        g_preview.stock_cycle++;
    }
    else
    {
        g_preview.stock_cycle = 0;
    }

    // 1) 이동 전 소스 위치 측정 (state 변경 직전)
    var src_rect = (move.type !== "recycle") ? pv_measure_src_rect(move) : null;

    // 2) 상태 갱신 + 영향받은 영역만 surgical 렌더
    g_preview.state = solver_apply(g_preview.state, move);
    g_preview.moves_done++;
    pv_render_affected(move);

    // 3) 도착 카드를 소스 위치에서 자연 위치로 GPU-가속 슬라이드
    if (move.type !== "recycle")
    {
        var dest_el = pv_find_dest_el(move);
        if (dest_el)
        {
            pv_slide_in(dest_el, src_rect);
            // 착지 피드백: 금빛 펄스
            dest_el.classList.add("pv_moved");
            setTimeout(function ()
            {
                if (dest_el) { dest_el.classList.remove("pv_moved"); }
            }, 500);
        }
    }
}

// 프리뷰 새 게임 시작
function preview_restart()
{
    // Draw 1 을 더 자주 선택 (승리 확률 ↑ 으로 깊은 진행 가능성)
    var mode = Math.random() < 0.7 ? 1 : 3;
    g_preview.state       = pv_new_state(mode);
    g_preview.moves_done  = 0;
    g_preview.last_move   = null;
    g_preview.stock_cycle = 0;
    pv_render();   // 초기 렌더는 전체 보드 재생성 필요
}

// 프리뷰 시작
function preview_start()
{
    var stage = document.getElementById("preview_stage");
    if (!stage) { return; }
    if (!g_preview.state) { preview_restart(); }
    g_preview.active = true;
    if (g_preview.timer_id) { clearInterval(g_preview.timer_id); }
    g_preview.timer_id = setInterval(preview_tick, PV_TICK_MS);
}

// 프리뷰 정지
function preview_stop()
{
    g_preview.active = false;
    if (g_preview.timer_id)
    {
        clearInterval(g_preview.timer_id);
        g_preview.timer_id = null;
    }
}

// ============================================================
// Main Menu 초기화 - preview 시작 + 화면 fit
// ============================================================
function mainmenu_init()
{
    fit_screen();
    preview_start();
}

// ============================================================
// 광고 카운터 (Option B 전략)
//   - 첫 START 클릭: Interstitial (1회만)
//   - 게임 종료 후 새 게임: Interstitial (매 2 게임마다)
//   - 승리 후 다음 게임: Interstitial (매번)
// ============================================================
var g_ad =
{
    first_start_done: false,    /* 첫 START 시 광고 표시 완료 여부 */
    games_since_ad:   0          /* 광고 이후 진행한 게임 수 */
};

// ============================================================
// START 버튼 - 첫 진입 시 Interstitial 후 모드 선택
// ============================================================
function menu_start_game()
{
    preview_stop();

    if (!g_ad.first_start_done && typeof GDSDK !== 'undefined' && GDSDK.show_interstitial)
    {
        g_ad.first_start_done = true;
        GDSDK.show_interstitial(function ()
        {
            start_game();
        });
    }
    else
    {
        start_game();
    }
}

// 게임 실제 시작 - 모드 선택 화면 진입
function start_game()
{
    preview_stop();
    if (typeof show_mode_select === "function")
    {
        show_mode_select();
    }
}

// pause 메뉴 표시 (input.js 의 enter_pause 호출 래퍼)
function show_pause()
{
    if (typeof enter_pause === "function") { enter_pause(); }
}

// pause UI 만 숨김
function hide_pause()
{
    var po = document.getElementById("pause_overlay");
    if (po) { po.classList.add("hidden"); }
    if (typeof exit_pause === "function") { exit_pause(); }
}

// 메인메뉴로 복귀
function exit_to_menu()
{
    if (typeof goto_main_menu === "function") { goto_main_menu(); }
    preview_start();
}

// ============================================================
// 게임 종료 후 다음 게임 시작 시 광고 처리 (input.js 에서 호출)
//   - 승리(win) 후 새 게임: 매번 Interstitial
//   - 일반 종료 후 새 게임: 매 2 게임마다 Interstitial
//   callback: 광고 종료 후 호출 (또는 광고 미표시 시 즉시)
// ============================================================
function ad_before_new_game(prev_result, callback)
{
    var should_show = false;

    if (prev_result === 'win')
    {
        should_show = true;
    }
    else
    {
        g_ad.games_since_ad++;
        if (g_ad.games_since_ad >= 2)
        {
            should_show = true;
            g_ad.games_since_ad = 0;
        }
    }

    if (should_show && typeof GDSDK !== 'undefined' && GDSDK.show_interstitial)
    {
        GDSDK.show_interstitial(function ()
        {
            g_ad.games_since_ad = 0;
            if (callback) { callback(); }
        });
    }
    else
    {
        if (callback) { callback(); }
    }
}

// ============================================================
// Hint 부족 시 보상형 광고 - +3 힌트 지급
// ============================================================
function ad_rewarded_hints(callback)
{
    if (typeof GDSDK === 'undefined' || !GDSDK.show_rewarded)
    {
        if (callback) { callback(false); }
        return;
    }
    GDSDK.show_rewarded(
        function ()  /* on_reward */
        {
            if (typeof game_state !== 'undefined')
            {
                game_state.hints_remaining = (game_state.hints_remaining || 0) + 3;
                if (typeof render_info === 'function') { render_info(); }
            }
            if (callback) { callback(true); }
        },
        function ()  /* on_skip */
        {
            if (callback) { callback(false); }
        }
    );
}

// ============================================================
// 데드락(막힘) 시 Continue (Undo + 추가 힌트) - 보상형 광고
// ============================================================
function ad_rewarded_continue(callback)
{
    if (typeof GDSDK === 'undefined' || !GDSDK.show_rewarded)
    {
        if (callback) { callback(false); }
        return;
    }
    GDSDK.show_rewarded(
        function ()
        {
            /* 마지막 1수 undo + 힌트 +1 보너스 */
            if (typeof pop_undo === 'function') { pop_undo(); }
            if (typeof game_state !== 'undefined')
            {
                game_state.hints_remaining = (game_state.hints_remaining || 0) + 1;
                game_state.selection = null;
                if (typeof normalize_focus === 'function') { normalize_focus(); }
                if (typeof render_all === 'function') { render_all(); }
            }
            if (callback) { callback(true); }
        },
        function ()
        {
            if (callback) { callback(false); }
        }
    );
}

// ============================================================
// (사용 안 함 - 호환성 placeholder)
// ============================================================
function report_game_over(){}
