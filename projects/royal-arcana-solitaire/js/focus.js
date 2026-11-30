// 포커스 네비게이션 로직
// 상단 영역: stock, waste, foundation[0..3] (총 6칸)
// 하단 영역: tableau[0..6] 각 열 내 카드 수직 이동

// 상단 영역 순서 (좌→우)
var TOP_ZONES =
[
    { zone: "stock", index: 0 },
    { zone: "waste", index: 0 },
    { zone: "foundation", index: 0 },
    { zone: "foundation", index: 1 },
    { zone: "foundation", index: 2 },
    { zone: "foundation", index: 3 }
];

// 현재 포커스가 상단 영역인지 판정
function is_top_focus()
{
    var z = game_state.focus.zone;
    return z === "stock" || z === "waste" || z === "foundation";
}

// 현재 상단 영역의 인덱스 (0~5)
function get_top_focus_index()
{
    var f = game_state.focus;
    for (var i = 0; i < TOP_ZONES.length; i++)
    {
        if (TOP_ZONES[i].zone === f.zone && TOP_ZONES[i].index === f.index)
        {
            return i;
        }
    }
    return 0;
}

// 상단 인덱스에서 포커스 설정
function set_top_focus(top_idx)
{
    if (top_idx < 0) { top_idx = 0; }
    if (top_idx > 5) { top_idx = 5; }
    var slot = TOP_ZONES[top_idx];
    game_state.focus = { zone: slot.zone, index: slot.index, card_index: 0 };
    game_state.prev_top_focus = { zone: slot.zone, index: slot.index };
}

// 타블로 포커스 설정 - 열 변경 시 맨 아래 앞면 카드
function set_tableau_focus(col_idx, card_idx)
{
    if (col_idx < 0) { col_idx = 0; }
    if (col_idx > 6) { col_idx = 6; }
    var col = game_state.tableau[col_idx];
    if (typeof card_idx !== "number" || card_idx < 0 || card_idx >= col.length)
    {
        card_idx = col.length > 0 ? col.length - 1 : 0;
    }
    // 뒷면 카드는 포커스하지 않도록 앞쪽으로 내림
    while (card_idx < col.length - 1 && !col[card_idx].face_up)
    {
        card_idx++;
    }
    // 빈 열이면 card_index 0
    if (col.length === 0) { card_idx = 0; }
    game_state.focus = { zone: "tableau", index: col_idx, card_index: card_idx };
    game_state.prev_bottom_focus = { zone: "tableau", index: col_idx, card_index: card_idx };
}

// 방향 이동 처리
function move_focus(dir)
{
    var f = game_state.focus;

    if (is_top_focus())
    {
        var idx = get_top_focus_index();
        if (dir === "left")
        {
            set_top_focus(idx - 1);
        }
        else if (dir === "right")
        {
            set_top_focus(idx + 1);
        }
        else if (dir === "down")
        {
            // 상단 → 하단으로 전환
            // stock/waste 는 타블로 0~1 쪽으로, foundation 은 각각 3~6 쪽으로
            var col_map = [0, 1, 3, 4, 5, 6];
            var target_col = col_map[idx];
            set_tableau_focus(target_col);
        }
        else if (dir === "up")
        {
            // 상단에서 위 이동은 무시
        }
    }
    else
    {
        // 타블로 영역
        var col = game_state.tableau[f.index];
        if (dir === "left")
        {
            var nc = f.index - 1;
            if (nc < 0) { nc = 0; }
            set_tableau_focus(nc);
        }
        else if (dir === "right")
        {
            var nc2 = f.index + 1;
            if (nc2 > 6) { nc2 = 6; }
            set_tableau_focus(nc2);
        }
        else if (dir === "down")
        {
            // 열 안에서 아래로
            if (f.card_index < col.length - 1)
            {
                game_state.focus.card_index = f.card_index + 1;
                game_state.prev_bottom_focus =
                    { zone: "tableau", index: f.index, card_index: f.card_index + 1 };
            }
        }
        else if (dir === "up")
        {
            // 열 안에서 위로, 앞면 카드까지만
            var col_arr = game_state.tableau[f.index];
            if (f.card_index > 0 && col_arr[f.card_index - 1] && col_arr[f.card_index - 1].face_up)
            {
                game_state.focus.card_index = f.card_index - 1;
                game_state.prev_bottom_focus =
                    { zone: "tableau", index: f.index, card_index: f.card_index - 1 };
            }
            else
            {
                // 상단으로 전환
                var back_map = [0, 1, 2, 3, 4, 5, 5]; // col 0,1→stock,waste / col 2~5→foundation 0~3 / col 6→foundation 3
                var top_target = back_map[f.index];
                // 더 자연스러운 매핑: col0→stock(0), col1→waste(1), col2→(foundation 0=2),...col6→foundation3=5
                // col 6 은 foundation 3 (인덱스 5)
                set_top_focus(top_target);
            }
        }
    }
}

// 포커스가 현재 유효한지 보정
function normalize_focus()
{
    var f = game_state.focus;
    if (f.zone === "tableau")
    {
        var col = game_state.tableau[f.index];
        if (col.length === 0)
        {
            game_state.focus.card_index = 0;
            return;
        }
        if (f.card_index >= col.length)
        {
            game_state.focus.card_index = col.length - 1;
        }
        // 뒷면이면 앞으로
        while (game_state.focus.card_index < col.length - 1
            && !col[game_state.focus.card_index].face_up)
        {
            game_state.focus.card_index++;
        }
    }
}
