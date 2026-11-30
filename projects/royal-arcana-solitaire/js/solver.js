// Klondike 솔리테어 솔버
// 반복적 DFS + 상태 메모이제이션 + 이동 우선순위로 승리 가능 여부 판정
// 한 번의 호출당 노드/시간 예산을 두어 최악의 경우에도 빠르게 포기

// LG webOS TV 구형 하드웨어 대응 - 공격적으로 예산 축소
var SOLVER_NODE_BUDGET = 8000;
var SOLVER_TIME_BUDGET_MS = 400;

// 카드가 빨강(하트/다이아) 인지
function solver_is_red(c)
{
    return c.suit === "heart" || c.suit === "diamond";
}

// 카드 한 장의 간단 식별자 (메모이제이션 해시용)
function solver_card_id(c)
{
    var sc = c.suit.charAt(0);
    return sc + c.rank + (c.face_up ? "u" : "d");
}

// 덱을 초기 게임 상태로 배치
function solver_build_state(deck, draw_mode)
{
    var d = deck.slice();
    var state =
    {
        stock: [],
        waste: [],
        foundations: [[],[],[],[]],
        tableau: [[],[],[],[],[],[],[]],
        draw_mode: draw_mode || 1
    };
    for (var col = 0; col < 7; col++)
    {
        for (var row = 0; row <= col; row++)
        {
            var c = d.pop();
            state.tableau[col].push(
                { suit: c.suit, rank: c.rank, face_up: (row === col) });
        }
    }
    while (d.length > 0)
    {
        var rc = d.pop();
        state.stock.push({ suit: rc.suit, rank: rc.rank, face_up: false });
    }
    return state;
}

// 얕은 복사로 새 상태 생성
function solver_clone_state(s)
{
    return {
        stock: s.stock.slice(),
        waste: s.waste.slice(),
        foundations: [
            s.foundations[0].slice(), s.foundations[1].slice(),
            s.foundations[2].slice(), s.foundations[3].slice()
        ],
        tableau: [
            s.tableau[0].slice(), s.tableau[1].slice(), s.tableau[2].slice(),
            s.tableau[3].slice(), s.tableau[4].slice(), s.tableau[5].slice(),
            s.tableau[6].slice()
        ],
        draw_mode: s.draw_mode
    };
}

// 파운데이션에 올릴 수 있는지
function solver_found_slot(card, foundations)
{
    for (var i = 0; i < 4; i++)
    {
        var p = foundations[i];
        if (p.length > 0 && p[p.length - 1].suit === card.suit)
        {
            return (p[p.length - 1].rank + 1 === card.rank) ? i : -1;
        }
    }
    if (card.rank === 1)
    {
        for (var j = 0; j < 4; j++)
        {
            if (foundations[j].length === 0) { return j; }
        }
    }
    return -1;
}

// 타블로 맨 밑에 놓을 수 있는지
function solver_can_tab(card, top)
{
    if (!top) { return card.rank === 13; }
    if (!top.face_up) { return false; }
    if (solver_is_red(card) === solver_is_red(top)) { return false; }
    return card.rank === top.rank - 1;
}

// 승리 판정
function solver_is_won(s)
{
    return s.foundations[0].length + s.foundations[1].length
        + s.foundations[2].length + s.foundations[3].length === 52;
}

// 상태 해시 문자열 (메모이제이션 키)
function solver_hash(s)
{
    var parts = [];
    for (var i = 0; i < 4; i++)
    {
        var p = s.foundations[i];
        parts.push(p.length > 0 ? (p[p.length - 1].suit.charAt(0) + p[p.length - 1].rank) : ".");
    }
    for (var t = 0; t < 7; t++)
    {
        var col = s.tableau[t];
        var col_str = "";
        for (var k = 0; k < col.length; k++)
        {
            col_str += solver_card_id(col[k]);
        }
        parts.push(col_str);
    }
    var stock_str = "";
    for (var sk = 0; sk < s.stock.length; sk++)
    {
        stock_str += solver_card_id(s.stock[sk]);
    }
    parts.push(stock_str);
    var waste_str = "";
    for (var wk = 0; wk < s.waste.length; wk++)
    {
        waste_str += solver_card_id(s.waste[wk]);
    }
    parts.push(waste_str);
    return parts.join("|");
}

// 가능한 모든 이동 생성 (우선순위 높은 순으로 정렬)
function solver_gen_moves(s)
{
    var moves = [];

    // 1) 타블로 → 파운데이션 (가장 우선)
    for (var i = 0; i < 7; i++)
    {
        var col = s.tableau[i];
        if (col.length === 0) { continue; }
        var top = col[col.length - 1];
        if (!top.face_up) { continue; }
        var fi = solver_found_slot(top, s.foundations);
        if (fi >= 0)
        {
            moves.push({ type: "t2f", col: i, fi: fi, pri: 100 });
        }
    }

    // 2) 웨이스트 → 파운데이션
    if (s.waste.length > 0)
    {
        var wtop = s.waste[s.waste.length - 1];
        var wfi = solver_found_slot(wtop, s.foundations);
        if (wfi >= 0)
        {
            moves.push({ type: "w2f", fi: wfi, pri: 95 });
        }
    }

    // 3) 타블로 → 타블로 (뒷면 오픈 또는 빈 열 활용)
    for (var sc = 0; sc < 7; sc++)
    {
        var scol = s.tableau[sc];
        for (var si = 0; si < scol.length; si++)
        {
            if (!scol[si].face_up) { continue; }
            var head = scol[si];
            for (var dc = 0; dc < 7; dc++)
            {
                if (dc === sc) { continue; }
                var dcol = s.tableau[dc];
                var dtop = dcol.length > 0 ? dcol[dcol.length - 1] : null;
                if (!solver_can_tab(head, dtop)) { continue; }
                // 유용한 이동만: 뒷면 노출 또는 빈 열로 K 이동 (의미있는 위치)
                var useful = false;
                var pri = 50;
                if (si > 0 && !scol[si - 1].face_up)
                {
                    useful = true;
                    pri = 80;  // 뒷면 노출은 높은 우선순위
                }
                else if (dcol.length === 0 && si > 0 && head.rank === 13)
                {
                    useful = true;
                    pri = 60;
                }
                else if (si === 0 && head.rank !== 13 && dcol.length === 0)
                {
                    // 빈 열에 K 가 아닌 카드 이동은 금지 (카드 소실)
                    useful = false;
                }
                else if (si === 0 && dcol.length === 0)
                {
                    // K 가 이미 첫 카드이고 빈 열로 이동하는 건 무의미
                    useful = false;
                }
                else
                {
                    // 빈 열로 K 이동 (이미 첫 카드가 아닐 때만)
                    useful = (si > 0);
                    pri = 40;
                }
                if (useful)
                {
                    moves.push({ type: "t2t", sc: sc, si: si, dc: dc, pri: pri });
                }
            }
        }
    }

    // 4) 웨이스트 → 타블로
    if (s.waste.length > 0)
    {
        var wt = s.waste[s.waste.length - 1];
        for (var tt = 0; tt < 7; tt++)
        {
            var tcol = s.tableau[tt];
            var ttop = tcol.length > 0 ? tcol[tcol.length - 1] : null;
            if (solver_can_tab(wt, ttop))
            {
                moves.push({ type: "w2t", tc: tt, pri: 30 });
            }
        }
    }

    // 5) 스톡 드로우 / 재순환
    if (s.stock.length > 0)
    {
        moves.push({ type: "draw", pri: 10 });
    }
    else if (s.waste.length > 0)
    {
        moves.push({ type: "recycle", pri: 5 });
    }

    moves.sort(function(a, b) { return b.pri - a.pri; });
    return moves;
}

// 이동 적용 - 새 상태 반환
function solver_apply(s, m)
{
    var ns = solver_clone_state(s);
    if (m.type === "t2f")
    {
        var card = ns.tableau[m.col].pop();
        ns.foundations[m.fi].push(card);
        // 뒤집힐 카드 있으면 뒤집기
        var tc = ns.tableau[m.col];
        if (tc.length > 0 && !tc[tc.length - 1].face_up)
        {
            tc[tc.length - 1] = {
                suit: tc[tc.length - 1].suit,
                rank: tc[tc.length - 1].rank,
                face_up: true
            };
        }
    }
    else if (m.type === "w2f")
    {
        ns.foundations[m.fi].push(ns.waste.pop());
    }
    else if (m.type === "t2t")
    {
        var moving = ns.tableau[m.sc].splice(m.si);
        for (var i = 0; i < moving.length; i++)
        {
            ns.tableau[m.dc].push(moving[i]);
        }
        var sc2 = ns.tableau[m.sc];
        if (sc2.length > 0 && !sc2[sc2.length - 1].face_up)
        {
            sc2[sc2.length - 1] = {
                suit: sc2[sc2.length - 1].suit,
                rank: sc2[sc2.length - 1].rank,
                face_up: true
            };
        }
    }
    else if (m.type === "w2t")
    {
        ns.tableau[m.tc].push(ns.waste.pop());
    }
    else if (m.type === "draw")
    {
        var n = Math.min(ns.draw_mode || 1, ns.stock.length);
        for (var d = 0; d < n; d++)
        {
            var sc3 = ns.stock.pop();
            ns.waste.push({ suit: sc3.suit, rank: sc3.rank, face_up: true });
        }
    }
    else if (m.type === "recycle")
    {
        while (ns.waste.length > 0)
        {
            var wc = ns.waste.pop();
            ns.stock.push({ suit: wc.suit, rank: wc.rank, face_up: false });
        }
    }
    return ns;
}

// 반복적 DFS 로 승리 가능 여부 판정
// 시간/노드 예산 초과 시 false 반환 (알 수 없음 취급)
function solver_is_winnable(initial_state)
{
    var start_time = Date.now();
    var nodes = 0;
    var visited = {};
    var stack = [{ state: initial_state, moves: null, mi: 0 }];

    while (stack.length > 0)
    {
        nodes++;
        if (nodes > SOLVER_NODE_BUDGET) { return false; }
        if ((nodes & 511) === 0 && Date.now() - start_time > SOLVER_TIME_BUDGET_MS)
        {
            return false;
        }

        var top = stack[stack.length - 1];

        if (top.moves === null)
        {
            if (solver_is_won(top.state)) { return true; }
            var h = solver_hash(top.state);
            if (visited[h])
            {
                stack.pop();
                continue;
            }
            visited[h] = true;
            top.moves = solver_gen_moves(top.state);
            top.mi = 0;
        }

        if (top.mi >= top.moves.length)
        {
            stack.pop();
            continue;
        }

        var mv = top.moves[top.mi++];
        var ns = solver_apply(top.state, mv);
        stack.push({ state: ns, moves: null, mi: 0 });
    }
    return false;
}

// 승리 가능한 덱 탐색 (비동기 리트라이 - UI 블록 최소화)
// callback: (deck, attempts, found) 에 결과 전달
function find_winnable_deck_async(draw_mode, max_attempts, on_progress, callback)
{
    var attempt = 0;
    var last_deck = null;

    function try_once()
    {
        attempt++;
        var deck = create_shuffled_deck();
        last_deck = deck;
        var state = solver_build_state(deck, draw_mode);

        if (solver_is_winnable(state))
        {
            callback(deck, attempt, true);
            return;
        }
        if (attempt >= max_attempts)
        {
            // 탐색 실패 - 마지막 덱으로 폴백
            callback(last_deck, attempt, false);
            return;
        }
        if (on_progress) { on_progress(attempt); }
        setTimeout(try_once, 5);  // UI 에 잠시 양보
    }

    try_once();
}
