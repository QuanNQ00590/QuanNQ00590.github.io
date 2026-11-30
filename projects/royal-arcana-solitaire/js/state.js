// 게임 전역 상태와 덱 초기화 담당

// 전역 게임 상태 객체
var game_state =
{
    stock: [],           // 뒷면 더미 (위에서부터 꺼냄)
    waste: [],           // 앞면 버림 더미
    foundations: [[],[],[],[]],   // 4개의 파운데이션 (인덱스별 문양 자동)
    tableau: [[],[],[],[],[],[],[]],

    draw_mode: 1,        // 1 또는 3

    focus: { zone: "tableau", index: 0, card_index: 0 },
    prev_top_focus: { zone: "stock", index: 0 },      // 위 영역 복귀용
    prev_bottom_focus: { zone: "tableau", index: 0, card_index: 0 },

    selection: null,     // { zone, index, card_index }

    undo_stack: [],      // 이전 상태 스냅샷
    hints_remaining: 3,
    hint_highlight: null,

    moves: 0,
    score: 0,
    start_time: 0,
    elapsed_ms: 0,
    running: false,
    paused: false,
    dealing: false,
    won: false
};

// 모드별 최고 기록 (밀리초) - localStorage 에 영구 저장
function best_time_key(mode)
{
    return "solitaire_best_time_" + (mode === 3 ? "3" : "1");
}

// 최고 기록 로드 (없으면 null)
function get_best_time(mode)
{
    try
    {
        var v = window.localStorage.getItem(best_time_key(mode));
        if (v !== null && v !== undefined)
        {
            var n = parseInt(v, 10);
            if (!isNaN(n) && n > 0) { return n; }
        }
    }
    catch (e) { /* 무시 */ }
    return null;
}

// 최고 기록 저장 - 갱신 시 true 반환
function save_best_time(mode, ms)
{
    try
    {
        var existing = get_best_time(mode);
        if (existing === null || ms < existing)
        {
            window.localStorage.setItem(best_time_key(mode), String(ms));
            return true;
        }
    }
    catch (e) { /* 무시 */ }
    return false;
}

// 기록 시간을 mm:ss 문자열로 포맷 - null 이면 "No Record"
function format_best_time(ms)
{
    if (ms === null || typeof ms !== "number") { return "No Record"; }
    var sec = Math.floor(ms / 1000);
    var mm = Math.floor(sec / 60);
    var ss = sec % 60;
    return (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss;
}

// 게임 상태를 빈 상태로 리셋 (메인 메뉴 복귀용)
function reset_game_state()
{
    game_state.stock = [];
    game_state.waste = [];
    game_state.foundations = [[],[],[],[]];
    game_state.tableau = [[],[],[],[],[],[],[]];
    game_state.draw_mode = 1;
    game_state.focus = { zone: "tableau", index: 0, card_index: 0 };
    game_state.prev_top_focus = { zone: "stock", index: 0 };
    game_state.prev_bottom_focus = { zone: "tableau", index: 0, card_index: 0 };
    game_state.selection = null;
    game_state.undo_stack = [];
    game_state.hints_remaining = MAX_HINTS;
    game_state.hint_highlight = null;
    game_state.moves = 0;
    game_state.score = 0;
    game_state.start_time = 0;
    game_state.elapsed_ms = 0;
    game_state.running = false;
    game_state.paused = false;
    game_state.won = false;
}

// 새 덱을 생성하고 섞어 반환
function create_shuffled_deck()
{
    var deck = [];
    for (var s = 0; s < SUITS.length; s++)
    {
        for (var r = 0; r < RANKS.length; r++)
        {
            deck.push({ suit: SUITS[s], rank: RANKS[r], face_up: false });
        }
    }
    // Fisher-Yates 셔플
    for (var i = deck.length - 1; i > 0; i--)
    {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
    }
    return deck;
}

// 상태를 새 게임으로 초기화 - preset_deck 이 주어지면 셔플 대신 그 덱 사용
function init_game_state(draw_mode, preset_deck)
{
    var deck = preset_deck ? preset_deck.slice() : create_shuffled_deck();

    game_state.stock = [];
    game_state.waste = [];
    game_state.foundations = [[],[],[],[]];
    game_state.tableau = [[],[],[],[],[],[],[]];
    game_state.draw_mode = draw_mode || 1;
    game_state.focus = { zone: "tableau", index: 0, card_index: 0 };
    game_state.prev_top_focus = { zone: "stock", index: 0 };
    game_state.prev_bottom_focus = { zone: "tableau", index: 0, card_index: 0 };
    game_state.selection = null;
    game_state.undo_stack = [];
    game_state.hints_remaining = hints_for_mode(draw_mode || 1);
    game_state.hint_highlight = null;
    game_state.moves = 0;
    game_state.score = 0;
    game_state.start_time = Date.now();
    game_state.elapsed_ms = 0;
    game_state.running = true;
    game_state.paused = false;
    game_state.won = false;

    // 표준 클론다이크 배치: col i 에 i+1 장, 마지막 한 장만 앞면
    for (var col = 0; col < 7; col++)
    {
        for (var row = 0; row <= col; row++)
        {
            var card = deck.pop();
            card.face_up = (row === col);
            game_state.tableau[col].push(card);
        }
    }
    // 나머지는 스톡으로
    while (deck.length > 0)
    {
        var c = deck.pop();
        c.face_up = false;
        game_state.stock.push(c);
    }

    // 타블로의 맨 아래 카드 포커스
    var last_idx = game_state.tableau[0].length - 1;
    game_state.focus = { zone: "tableau", index: 0, card_index: last_idx };
    game_state.prev_bottom_focus =
        { zone: "tableau", index: 0, card_index: last_idx };
}

// 깊은 복제를 이용한 상태 스냅샷 (undo 용)
function snapshot_state()
{
    var snap =
    {
        stock: clone_cards(game_state.stock),
        waste: clone_cards(game_state.waste),
        foundations: [
            clone_cards(game_state.foundations[0]),
            clone_cards(game_state.foundations[1]),
            clone_cards(game_state.foundations[2]),
            clone_cards(game_state.foundations[3])
        ],
        tableau: [],
        moves: game_state.moves,
        score: game_state.score
    };
    for (var i = 0; i < 7; i++)
    {
        snap.tableau.push(clone_cards(game_state.tableau[i]));
    }
    return snap;
}

// 카드 배열 복제
function clone_cards(arr)
{
    var out = [];
    for (var i = 0; i < arr.length; i++)
    {
        out.push({
            suit: arr[i].suit,
            rank: arr[i].rank,
            face_up: arr[i].face_up
        });
    }
    return out;
}

// 스냅샷을 저장해 undo 스택에 넣는다
function push_undo()
{
    game_state.undo_stack.push(snapshot_state());
    if (game_state.undo_stack.length > 200)
    {
        game_state.undo_stack.shift();
    }
}

// 가장 최근 스냅샷으로 되돌린다
function pop_undo()
{
    if (game_state.undo_stack.length === 0) { return false; }
    var snap = game_state.undo_stack.pop();
    game_state.stock = snap.stock;
    game_state.waste = snap.waste;
    game_state.foundations = snap.foundations;
    game_state.tableau = snap.tableau;
    game_state.moves = snap.moves;
    game_state.score = snap.score;
    return true;
}
