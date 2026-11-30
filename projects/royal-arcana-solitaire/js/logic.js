// 솔리테어 규칙 및 카드 이동 판정 로직

// 타블로 위에 놓을 수 있는지 판정 (반대색, 랭크-1)
function can_place_on_tableau(moving_card, target_card)
{
    if (!target_card)
    {
        // 빈 열에는 K 만 허용
        return moving_card.rank === 13;
    }
    if (!target_card.face_up) { return false; }
    if (card_color(moving_card) === card_color(target_card)) { return false; }
    return moving_card.rank === target_card.rank - 1;
}

// 파운데이션에 놓을 수 있는지 판정
function can_place_on_foundation(moving_card, foundation_pile)
{
    if (foundation_pile.length === 0)
    {
        return moving_card.rank === 1;
    }
    var top = foundation_pile[foundation_pile.length - 1];
    if (top.suit !== moving_card.suit) { return false; }
    return moving_card.rank === top.rank + 1;
}

// 지정한 zone/index/card_index 의 카드 참조를 얻는다
function get_card_at(zone, index, card_index)
{
    if (zone === "stock")
    {
        if (game_state.stock.length === 0) { return null; }
        return game_state.stock[game_state.stock.length - 1];
    }
    if (zone === "waste")
    {
        if (game_state.waste.length === 0) { return null; }
        return game_state.waste[game_state.waste.length - 1];
    }
    if (zone === "foundation")
    {
        var pile = game_state.foundations[index];
        if (pile.length === 0) { return null; }
        return pile[pile.length - 1];
    }
    if (zone === "tableau")
    {
        var col = game_state.tableau[index];
        if (col.length === 0) { return null; }
        if (typeof card_index !== "number") { card_index = col.length - 1; }
        return col[card_index] || null;
    }
    return null;
}

// 선택 가능한 카드 묶음(배열)을 반환 - 타블로는 연속 여러 장
function get_moving_cards(zone, index, card_index)
{
    if (zone === "waste")
    {
        if (game_state.waste.length === 0) { return []; }
        return [ game_state.waste[game_state.waste.length - 1] ];
    }
    if (zone === "foundation")
    {
        var pile = game_state.foundations[index];
        if (pile.length === 0) { return []; }
        return [ pile[pile.length - 1] ];
    }
    if (zone === "tableau")
    {
        var col = game_state.tableau[index];
        if (col.length === 0) { return []; }
        var i = (typeof card_index === "number") ? card_index : col.length - 1;
        if (!col[i] || !col[i].face_up) { return []; }
        return col.slice(i);
    }
    return [];
}

// 선택된 묶음을 타깃 zone/index 에 놓을 수 있는지
function can_move_to(moving_cards, target_zone, target_index)
{
    if (moving_cards.length === 0) { return false; }
    var head = moving_cards[0];

    if (target_zone === "foundation")
    {
        if (moving_cards.length !== 1) { return false; }
        return can_place_on_foundation(head, game_state.foundations[target_index]);
    }
    if (target_zone === "tableau")
    {
        var col = game_state.tableau[target_index];
        var top = col.length > 0 ? col[col.length - 1] : null;
        return can_place_on_tableau(head, top);
    }
    return false;
}

// 실제 이동을 실행한다
function execute_move(src_zone, src_index, src_card_index, target_zone, target_index)
{
    var moving = get_moving_cards(src_zone, src_index, src_card_index);
    if (moving.length === 0) { return false; }
    if (!can_move_to(moving, target_zone, target_index)) { return false; }

    push_undo();

    // 소스에서 제거
    if (src_zone === "waste")
    {
        game_state.waste.pop();
    }
    else if (src_zone === "foundation")
    {
        game_state.foundations[src_index].pop();
    }
    else if (src_zone === "tableau")
    {
        var col = game_state.tableau[src_index];
        col.splice(src_card_index, moving.length);
        // 뒷면 카드를 뒤집는다
        if (col.length > 0 && !col[col.length - 1].face_up)
        {
            col[col.length - 1].face_up = true;
            game_state.score += SCORE_FLIP_CARD;
        }
    }

    // 타깃에 추가
    if (target_zone === "foundation")
    {
        game_state.foundations[target_index].push(moving[0]);
        if (src_zone === "waste") { game_state.score += SCORE_WASTE_TO_FOUND; }
        else if (src_zone === "tableau") { game_state.score += SCORE_TABLEAU_TO_FOUND; }
    }
    else if (target_zone === "tableau")
    {
        for (var i = 0; i < moving.length; i++)
        {
            game_state.tableau[target_index].push(moving[i]);
        }
        if (src_zone === "waste") { game_state.score += SCORE_WASTE_TO_TABLEAU; }
        else if (src_zone === "foundation") { game_state.score += SCORE_FOUND_TO_TABLEAU; }
    }

    game_state.moves++;
    return true;
}

// 스톡에서 웨이스트로 뽑기 (draw_mode 만큼)
function draw_from_stock()
{
    push_undo();
    if (game_state.stock.length === 0)
    {
        // 웨이스트를 뒤집어 스톡으로 재순환
        while (game_state.waste.length > 0)
        {
            var c = game_state.waste.pop();
            c.face_up = false;
            game_state.stock.push(c);
        }
        game_state.moves++;
        return;
    }
    var n = game_state.draw_mode;
    if (n > game_state.stock.length) { n = game_state.stock.length; }
    for (var i = 0; i < n; i++)
    {
        var card = game_state.stock.pop();
        card.face_up = true;
        game_state.waste.push(card);
    }
    game_state.moves++;
}

// 승리 판정 - 4개 파운데이션이 모두 K
function check_win()
{
    var total = 0;
    for (var i = 0; i < 4; i++)
    {
        total += game_state.foundations[i].length;
    }
    return total === 52;
}

// 특정 카드가 자동으로 올라갈 수 있는 파운데이션 인덱스 반환, 없으면 -1
function find_foundation_slot(card)
{
    // 같은 문양 자리 우선
    for (var i = 0; i < 4; i++)
    {
        var pile = game_state.foundations[i];
        if (pile.length > 0 && pile[pile.length - 1].suit === card.suit)
        {
            if (can_place_on_foundation(card, pile)) { return i; }
            return -1;
        }
    }
    // 빈 자리 중 첫 번째 (A 만 해당)
    if (card.rank === 1)
    {
        for (var j = 0; j < 4; j++)
        {
            if (game_state.foundations[j].length === 0) { return j; }
        }
    }
    return -1;
}

// 힌트 탐색 - 의미있는 첫 번째 이동을 반환
// 반환: { from:{zone,index,card_index}, to:{zone,index} } 또는 null
function find_hint()
{
    // 1. 타블로 → 파운데이션
    for (var t = 0; t < 7; t++)
    {
        var col = game_state.tableau[t];
        if (col.length === 0) { continue; }
        var top = col[col.length - 1];
        if (!top.face_up) { continue; }
        var fi = find_foundation_slot(top);
        if (fi >= 0)
        {
            return {
                from: { zone: "tableau", index: t, card_index: col.length - 1 },
                to: { zone: "foundation", index: fi }
            };
        }
    }
    // 2. 웨이스트 → 파운데이션
    if (game_state.waste.length > 0)
    {
        var wtop = game_state.waste[game_state.waste.length - 1];
        var wfi = find_foundation_slot(wtop);
        if (wfi >= 0)
        {
            return {
                from: { zone: "waste", index: 0, card_index: 0 },
                to: { zone: "foundation", index: wfi }
            };
        }
    }
    // 3. 웨이스트 → 타블로
    if (game_state.waste.length > 0)
    {
        var wt = game_state.waste[game_state.waste.length - 1];
        for (var ti = 0; ti < 7; ti++)
        {
            var tcol = game_state.tableau[ti];
            var ttop = tcol.length > 0 ? tcol[tcol.length - 1] : null;
            if (can_place_on_tableau(wt, ttop))
            {
                return {
                    from: { zone: "waste", index: 0, card_index: 0 },
                    to: { zone: "tableau", index: ti }
                };
            }
        }
    }
    // 4. 타블로 → 타블로 (뒷면 있는 묶음 우선)
    for (var sc = 0; sc < 7; sc++)
    {
        var scol = game_state.tableau[sc];
        for (var si = 0; si < scol.length; si++)
        {
            if (!scol[si].face_up) { continue; }
            var moving = scol.slice(si);
            for (var dc = 0; dc < 7; dc++)
            {
                if (dc === sc) { continue; }
                var dcol = game_state.tableau[dc];
                var dtop = dcol.length > 0 ? dcol[dcol.length - 1] : null;
                if (can_place_on_tableau(moving[0], dtop))
                {
                    // 의미있는 이동만: 뒷면이 뒤에 있거나, 빈 열로 옮겨 유용한 경우
                    var beneficial = (si > 0 && !scol[si-1].face_up);
                    if (beneficial || dcol.length === 0 && moving[0].rank === 13 && si > 0)
                    {
                        return {
                            from: { zone: "tableau", index: sc, card_index: si },
                            to: { zone: "tableau", index: dc }
                        };
                    }
                }
            }
        }
    }
    return null;
}
