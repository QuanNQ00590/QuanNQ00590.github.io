// DOM 기반 카드 렌더링 (LG TV 최적화 - DOM 쿼리 캐시 + DocumentFragment)

// DOM 엘리먼트 캐시 - 매 렌더 querySelector 호출 회피
var DOM_CACHE = { tableau: null, foundation: null, stock: null, waste: null };

function cache_dom()
{
    if (DOM_CACHE.tableau) { return; }
    DOM_CACHE.stock = document.getElementById("stock_area");
    DOM_CACHE.waste = document.getElementById("waste_area");
    DOM_CACHE.tableau = [];
    for (var c = 0; c < 7; c++)
    {
        DOM_CACHE.tableau[c] = document.querySelector(
            "#tableau_area .tableau_col[data-index='" + c + "']");
    }
    DOM_CACHE.foundation = [];
    for (var f = 0; f < 4; f++)
    {
        DOM_CACHE.foundation[f] = document.querySelector(
            "#foundation_area .card_slot[data-index='" + f + "']");
    }
}

// 카드 이미지 경로 캐시 (매번 문자열 concat 회피)
var CARD_SRC_CACHE = {};
function cached_card_src(card)
{
    var key = card.face_up
        ? (card.suit + "_" + card.rank + "_u")
        : "back";
    if (CARD_SRC_CACHE[key]) { return CARD_SRC_CACHE[key]; }
    var src = card_image_path(card);
    CARD_SRC_CACHE[key] = src;
    return src;
}

// 카드 DOM 엘리먼트 생성
function create_card_element(card)
{
    var div = document.createElement("div");
    div.className = "card";
    var img = document.createElement("img");
    img.src = cached_card_src(card);
    img.alt = "";
    img.draggable = false;
    div.appendChild(img);
    return div;
}

// 자식 요소 모두 제거 (innerHTML="" 보다 빠른 경우 있음)
function clear_children(el)
{
    while (el.firstChild) { el.removeChild(el.firstChild); }
}

// 상단 영역 렌더링 - DOM 쿼리 캐시 활용
function render_top()
{
    cache_dom();

    // 스톡
    clear_children(DOM_CACHE.stock);
    if (game_state.stock.length > 0)
    {
        var top = game_state.stock[game_state.stock.length - 1];
        var e = create_card_element({ suit: top.suit, rank: top.rank, face_up: false });
        e.style.top = "0px";
        e.style.left = "0px";
        DOM_CACHE.stock.appendChild(e);
    }

    // 웨이스트
    clear_children(DOM_CACHE.waste);
    var show_n = game_state.draw_mode === 3 ? 3 : 1;
    var start = Math.max(0, game_state.waste.length - show_n);
    if (game_state.waste.length > start)
    {
        var wfrag = document.createDocumentFragment();
        for (var i = start; i < game_state.waste.length; i++)
        {
            var w = game_state.waste[i];
            var we = create_card_element(w);
            we.style.left = ((i - start) * 30) + "px";
            we.style.top = "0px";
            wfrag.appendChild(we);
        }
        DOM_CACHE.waste.appendChild(wfrag);
    }

    // 파운데이션
    for (var f = 0; f < 4; f++)
    {
        var fel = DOM_CACHE.foundation[f];
        clear_children(fel);
        var pile = game_state.foundations[f];
        if (pile.length > 0)
        {
            var ftop = pile[pile.length - 1];
            var fe = create_card_element(ftop);
            fe.style.top = "0px";
            fe.style.left = "0px";
            fel.appendChild(fe);
        }
    }
}

// 타블로 렌더링 - DocumentFragment 로 배치 삽입
function render_tableau()
{
    cache_dom();
    for (var c = 0; c < 7; c++)
    {
        var col_el = DOM_CACHE.tableau[c];
        var col = game_state.tableau[c];

        // 기존 카드 제거 후 배치 삽입
        clear_children(col_el);

        if (col.length === 0)
        {
            col_el.classList.add("empty_col");
            continue;
        }
        col_el.classList.remove("empty_col");

        var frag = document.createDocumentFragment();
        var y = 0;
        for (var i = 0; i < col.length; i++)
        {
            var card = col[i];
            var e = create_card_element(card);
            e.style.top = y + "px";
            e.setAttribute("data-card-index", String(i));
            frag.appendChild(e);
            y += card.face_up ? TABLEAU_FACEUP_OFFSET : TABLEAU_FACEDOWN_OFFSET;
        }
        col_el.appendChild(frag);
    }
}

// 포커스 / 선택 / 유효 타깃 시각 표시
function apply_focus_highlights()
{
    // 모두 초기화
    var all = document.querySelectorAll(".focused, .selected, .valid_target, .hint_source, .hint_target");
    for (var i = 0; i < all.length; i++)
    {
        all[i].classList.remove("focused", "selected", "valid_target", "hint_source", "hint_target");
    }

    // 포커스 표시
    highlight_focus();

    // 선택 표시
    if (game_state.selection)
    {
        highlight_selection();
        highlight_valid_targets();
    }

    // 힌트 표시
    if (game_state.hint_highlight)
    {
        highlight_hint();
    }
    else
    {
        hide_hint_arrow();
    }
}

// 현재 포커스된 영역/카드에 focused 클래스 부여
function highlight_focus()
{
    var f = game_state.focus;
    if (f.zone === "stock")
    {
        var el = document.getElementById("stock_area");
        var card = el.querySelector(".card");
        (card || el).classList.add("focused");
    }
    else if (f.zone === "waste")
    {
        var we = document.getElementById("waste_area");
        var wcards = we.querySelectorAll(".card");
        if (wcards.length > 0)
        {
            wcards[wcards.length - 1].classList.add("focused");
        }
        else
        {
            we.classList.add("focused");
        }
    }
    else if (f.zone === "foundation")
    {
        var fel = document.querySelector(
            "#foundation_area .card_slot[data-index='" + f.index + "']");
        var fcard = fel.querySelector(".card");
        (fcard || fel).classList.add("focused");
    }
    else if (f.zone === "tableau")
    {
        var col_el = document.querySelector(
            "#tableau_area .tableau_col[data-index='" + f.index + "']");
        var col = game_state.tableau[f.index];
        if (col.length === 0)
        {
            col_el.classList.add("focused");
            col_el.classList.add("empty_col");
        }
        else
        {
            var idx = f.card_index;
            if (idx < 0) { idx = 0; }
            if (idx >= col.length) { idx = col.length - 1; }
            var target = col_el.querySelector(".card[data-card-index='" + idx + "']");
            if (target) { target.classList.add("focused"); }
        }
    }
}

// 선택된 카드 묶음에 selected 클래스 부여
function highlight_selection()
{
    var sel = game_state.selection;
    if (sel.zone === "waste")
    {
        var wc = document.querySelectorAll("#waste_area .card");
        if (wc.length > 0) { wc[wc.length - 1].classList.add("selected"); }
    }
    else if (sel.zone === "foundation")
    {
        var fel = document.querySelector(
            "#foundation_area .card_slot[data-index='" + sel.index + "'] .card");
        if (fel) { fel.classList.add("selected"); }
    }
    else if (sel.zone === "tableau")
    {
        var col_el = document.querySelector(
            "#tableau_area .tableau_col[data-index='" + sel.index + "']");
        var col = game_state.tableau[sel.index];
        for (var i = sel.card_index; i < col.length; i++)
        {
            var ce = col_el.querySelector(".card[data-card-index='" + i + "']");
            if (ce) { ce.classList.add("selected"); }
        }
    }
}

// 선택된 묶음이 이동 가능한 모든 타깃을 강조
function highlight_valid_targets()
{
    var sel = game_state.selection;
    var moving = get_moving_cards(sel.zone, sel.index, sel.card_index);
    if (moving.length === 0) { return; }

    // 파운데이션
    for (var f = 0; f < 4; f++)
    {
        if (can_move_to(moving, "foundation", f))
        {
            var fel = document.querySelector(
                "#foundation_area .card_slot[data-index='" + f + "']");
            var fcard = fel.querySelector(".card");
            (fcard || fel).classList.add("valid_target");
        }
    }
    // 타블로
    for (var t = 0; t < 7; t++)
    {
        if (sel.zone === "tableau" && sel.index === t) { continue; }
        if (can_move_to(moving, "tableau", t))
        {
            var col_el = document.querySelector(
                "#tableau_area .tableau_col[data-index='" + t + "']");
            var col = game_state.tableau[t];
            if (col.length === 0)
            {
                col_el.classList.add("valid_target");
            }
            else
            {
                var last_card = col_el.querySelector(
                    ".card[data-card-index='" + (col.length - 1) + "']");
                if (last_card) { last_card.classList.add("valid_target"); }
            }
        }
    }
}

// 힌트 표시 - 하이라이트 + 화살표
// 타블로 소스이면 card_index 부터 끝까지 모든 카드를 함께 selected 처리
function highlight_hint()
{
    var h = game_state.hint_highlight;
    if (h.from.zone === "tableau")
    {
        var col_el = document.querySelector(
            "#tableau_area .tableau_col[data-index='" + h.from.index + "']");
        var col = game_state.tableau[h.from.index];
        var start = (typeof h.from.card_index === "number")
            ? h.from.card_index : 0;
        for (var i = start; i < col.length; i++)
        {
            var ce = col_el.querySelector(".card[data-card-index='" + i + "']");
            if (ce) { ce.classList.add("selected"); }
        }
    }
    else
    {
        highlight_slot(h.from.zone, h.from.index, h.from.card_index, "selected");
    }
    highlight_slot(h.to.zone, h.to.index, null, "valid_target");
    draw_hint_arrow(h.from, h.to);
}

// 힌트 화살표 SVG 경로 계산 및 표시 - 2차 베지어 곡선
function draw_hint_arrow(from, to)
{
    var from_el = get_hint_anchor_element(from);
    var to_el = get_hint_anchor_element(to);
    if (!from_el || !to_el) { hide_hint_arrow(); return; }

    var fp = element_game_pos(from_el);
    var tp = element_game_pos(to_el);
    var x1 = fp.x + fp.w / 2;
    var y1 = fp.y + fp.h / 2;
    var x2 = tp.x + tp.w / 2;
    var y2 = tp.y + tp.h / 2;

    // 방향 벡터 및 단위 법선
    var dx = x2 - x1, dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1) { hide_hint_arrow(); return; }
    var ux = dx / len, uy = dy / len;

    // 끝점을 카드 테두리 밖으로 이동 (화살촉이 카드 위 살짝 떨어져서 보이게)
    var start_pad = 22;
    var end_pad = 44;
    x1 = x1 + ux * start_pad;
    y1 = y1 + uy * start_pad;
    x2 = x2 - ux * end_pad;
    y2 = y2 - uy * end_pad;

    // 곡선 제어점 - 경로 중점에서 법선 방향으로 휘도록
    // 기본적으로 위쪽(파운데이션 쪽)으로 휘게 하고, 거리에 비례
    var nx = -uy, ny = ux;
    // 항상 "위쪽"으로 휘도록 법선 방향 보정 (y 감소 방향 선호)
    if (ny > 0) { nx = -nx; ny = -ny; }
    var arc_amount = Math.min(160, Math.max(60, len * 0.28));
    var mx = (x1 + x2) / 2;
    var my = (y1 + y2) / 2;
    var cx = mx + nx * arc_amount;
    var cy = my + ny * arc_amount;

    var path_d = "M " + x1.toFixed(1) + " " + y1.toFixed(1)
        + " Q " + cx.toFixed(1) + " " + cy.toFixed(1)
        + " " + x2.toFixed(1) + " " + y2.toFixed(1);

    var p = document.getElementById("hint_arrow_path");
    if (p) { p.setAttribute("d", path_d); }
    document.getElementById("hint_arrow").classList.remove("hidden");
}

// 화살표 숨김
function hide_hint_arrow()
{
    var a = document.getElementById("hint_arrow");
    if (a) { a.classList.add("hidden"); }
}

// 힌트 소스/타깃 위치의 DOM 앵커 반환
function get_hint_anchor_element(h)
{
    if (h.zone === "stock")
    {
        return document.getElementById("stock_area");
    }
    if (h.zone === "waste")
    {
        var wc = document.querySelectorAll("#waste_area .card");
        if (wc.length > 0) { return wc[wc.length - 1]; }
        return document.getElementById("waste_area");
    }
    if (h.zone === "foundation")
    {
        var fel = document.querySelector(
            "#foundation_area .card_slot[data-index='" + h.index + "']");
        var fc = fel.querySelector(".card");
        return fc || fel;
    }
    if (h.zone === "tableau")
    {
        var col_el = document.querySelector(
            "#tableau_area .tableau_col[data-index='" + h.index + "']");
        var col = game_state.tableau[h.index];
        if (col.length === 0) { return col_el; }
        var ci = (typeof h.card_index === "number") ? h.card_index : col.length - 1;
        var ce = col_el.querySelector(".card[data-card-index='" + ci + "']");
        return ce || col_el;
    }
    return null;
}

// 지정 zone의 특정 위치에 css 클래스를 붙이는 헬퍼
function highlight_slot(zone, index, card_index, cls)
{
    if (zone === "stock")
    {
        var el = document.getElementById("stock_area");
        var c = el.querySelector(".card");
        (c || el).classList.add(cls);
    }
    else if (zone === "waste")
    {
        var wc = document.querySelectorAll("#waste_area .card");
        if (wc.length > 0) { wc[wc.length - 1].classList.add(cls); }
        else { document.getElementById("waste_area").classList.add(cls); }
    }
    else if (zone === "foundation")
    {
        var fel = document.querySelector(
            "#foundation_area .card_slot[data-index='" + index + "']");
        var fc = fel.querySelector(".card");
        (fc || fel).classList.add(cls);
    }
    else if (zone === "tableau")
    {
        var col_el = document.querySelector(
            "#tableau_area .tableau_col[data-index='" + index + "']");
        var col = game_state.tableau[index];
        if (typeof card_index === "number")
        {
            var tc = col_el.querySelector(".card[data-card-index='" + card_index + "']");
            if (tc) { tc.classList.add(cls); }
        }
        else
        {
            if (col.length === 0) { col_el.classList.add(cls); }
            else
            {
                var lc = col_el.querySelector(".card[data-card-index='" + (col.length - 1) + "']");
                if (lc) { lc.classList.add(cls); }
            }
        }
    }
}

// 정보 패널 업데이트
function render_info()
{
    document.getElementById("score_text").textContent = String(game_state.score);
    document.getElementById("moves_text").textContent = String(game_state.moves);
    document.getElementById("hint_text").textContent =
        String(game_state.hints_remaining);
}

// 타이머 업데이트
function render_timer()
{
    var ms = game_state.elapsed_ms;
    var total_sec = Math.floor(ms / 1000);
    var mm = Math.floor(total_sec / 60);
    var ss = total_sec % 60;
    var text = (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss;
    document.getElementById("timer_text").textContent = text;
}

// 전체 다시 그리기
function render_all()
{
    normalize_focus();
    render_top();
    render_tableau();
    apply_focus_highlights();
    render_info();
}

// 잠깐 뜨는 토스트 메시지
var toast_timer = null;
function show_toast(msg)
{
    var el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    if (toast_timer) { clearTimeout(toast_timer); }
    toast_timer = setTimeout(function()
    {
        el.classList.remove("show");
    }, 1500);
}

// 파운데이션 슬롯 경로와 중심 좌표 계산 헬퍼
function get_game_root_rect_scale()
{
    var root = document.getElementById("game_root");
    var rr = root.getBoundingClientRect();
    var sx = rr.width > 0 ? (1920 / rr.width) : 1;
    var sy = rr.height > 0 ? (1080 / rr.height) : 1;
    return { root: root, rect: rr, sx: sx, sy: sy };
}

// 특정 DOM 의 좌표를 게임 좌표계로 반환
function element_game_pos(el)
{
    var info = get_game_root_rect_scale();
    var r = el.getBoundingClientRect();
    return {
        x: (r.left - info.rect.left) * info.sx,
        y: (r.top - info.rect.top) * info.sy,
        w: r.width * info.sx,
        h: r.height * info.sy
    };
}

// 파운데이션 착지 펄스 + 스파클 효과 + 화음
function trigger_foundation_effect(found_idx)
{
    var slot = document.querySelector(
        "#foundation_area .card_slot[data-index='" + found_idx + "']");
    if (!slot) { return; }

    slot.classList.remove("found_landed");
    // 강제 리플로우로 애니메이션 재시작 보장
    void slot.offsetWidth;
    slot.classList.add("found_landed");
    setTimeout(function()
    {
        slot.classList.remove("found_landed");
    }, 750);

    spawn_sparkles(slot);
    sfx_foundation();
}

// 대상 엘리먼트 중심에서 스파클 이모지 여러 개 방사
function spawn_sparkles(target_el)
{
    var info = get_game_root_rect_scale();
    var r = target_el.getBoundingClientRect();
    var cx = (r.left - info.rect.left + r.width / 2) * info.sx;
    var cy = (r.top - info.rect.top + r.height / 2) * info.sy;
    var EMOJIS = ["✨","⭐","🌟"];
    var N = 5;   // LG TV 성능 최적화 - 14 → 5
    for (var i = 0; i < N; i++)
    {
        var sp = document.createElement("div");
        sp.className = "sparkle";
        sp.textContent = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
        sp.style.left = cx + "px";
        sp.style.top = cy + "px";
        var angle = (i / N) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        var dist = 110 + Math.random() * 80;
        var dx = Math.cos(angle) * dist;
        var dy = Math.sin(angle) * dist - 20;
        sp.style.setProperty("--dx", dx + "px");
        sp.style.setProperty("--dy", dy + "px");
        info.root.appendChild(sp);
        (function(el)
        {
            setTimeout(function()
            {
                if (el.parentNode) { el.parentNode.removeChild(el); }
            }, 950);
        })(sp);
    }
}

// ===== 게임 시작 카드 딜링 애니메이션 =====
// Klondike 표준 방식으로 스톡에서 각 열로 28 장을 순차 전달
function animate_deal_and_start()
{
    game_state.dealing = true;

    // 타블로 DOM 만 비움 (상태는 이미 최종값이지만 화면상 비워 시각 효과)
    for (var c = 0; c < 7; c++)
    {
        var col_el = document.querySelector(
            "#tableau_area .tableau_col[data-index='" + c + "']");
        col_el.innerHTML = "";
        col_el.classList.add("empty_col");
    }
    // 상단(스톡/웨이스트/파운데이션)과 정보 패널은 정상 렌더
    render_top();
    render_info();
    render_timer();

    var info = get_game_root_rect_scale();
    var stock_el = document.getElementById("stock_area");
    var stock_pos = element_game_pos(stock_el);

    // 딜 순서 - 라운드 r 에서 col >= r 인 열에 한 장씩
    var sequence = [];
    for (var round = 0; round < 7; round++)
    {
        for (var col = round; col < 7; col++)
        {
            sequence.push({ col: col, card_index: round });
        }
    }

    // LG TV 성능 최적화 - 딜 시간 단축
    var DELAY = 40;
    var FLIGHT = 260;
    var ghosts = [];

    for (var i = 0; i < sequence.length; i++)
    {
        (function(step, delay, is_last)
        {
            setTimeout(function()
            {
                deal_one_card(step, stock_pos, info, ghosts, is_last, FLIGHT);
            }, delay);
        })(sequence[i], i * DELAY, i === sequence.length - 1);
    }
}

// 개별 카드 한 장의 플라잉 + 필요 시 뒷면→앞면 플립
function deal_one_card(step, stock_pos, info, ghosts, is_last, FLIGHT)
{
    var card = game_state.tableau[step.col][step.card_index];
    var face_up_at_end = card.face_up;

    // 시작은 항상 뒷면
    var fake = { suit: card.suit, rank: card.rank, face_up: false };
    var el = create_card_element(fake);
    el.className = "card deal_ghost";
    el.style.position = "absolute";
    el.style.left = stock_pos.x + "px";
    el.style.top = stock_pos.y + "px";
    el.style.zIndex = 8000;
    el.style.transition = "left " + FLIGHT + "ms cubic-bezier(0.3,1.1,0.5,1), "
        + "top " + FLIGHT + "ms cubic-bezier(0.3,1.1,0.5,1)";
    info.root.appendChild(el);
    ghosts.push(el);

    // 목적지 - render_tableau 와 동일한 y 오프셋 공식
    var col_el = document.querySelector(
        "#tableau_area .tableau_col[data-index='" + step.col + "']");
    var col_rect = element_game_pos(col_el);
    var y = 0;
    for (var j = 0; j < step.card_index; j++)
    {
        var prev = game_state.tableau[step.col][j];
        y += prev.face_up ? TABLEAU_FACEUP_OFFSET : TABLEAU_FACEDOWN_OFFSET;
    }

    // 리플로우 후 이동 - 카드를 열 가운데에 정렬하려면 (열너비/2 - 카드너비/2) 오프셋
    void el.offsetWidth;
    var card_left = col_rect.x + (col_rect.w / 2) - (CARD_WIDTH / 2);
    el.style.left = card_left + "px";
    el.style.top = (col_rect.y + y) + "px";

    // 효과음 - 라운드 시작마다 한 번 (너무 시끄럽지 않게)
    if (step.card_index === 0) { sfx_flip(); }

    // face-up 카드면 도착 직전에 플립
    if (face_up_at_end)
    {
        setTimeout(function()
        {
            flip_deal_ghost(el, card);
        }, FLIGHT - 40);
    }

    // 마지막 카드 착지 후 정식 렌더 + 유령 정리
    if (is_last)
    {
        setTimeout(function()
        {
            game_state.dealing = false;
            render_all();
            for (var g = 0; g < ghosts.length; g++)
            {
                if (ghosts[g].parentNode)
                {
                    ghosts[g].parentNode.removeChild(ghosts[g]);
                }
            }
            // 딜 완료 신호
            sfx_place();
        }, FLIGHT + 380);
    }
}

// 딜링 중인 유령 카드를 플립(뒷면→앞면)하는 효과
function flip_deal_ghost(el, card)
{
    el.style.transition = "transform 0.28s";
    el.style.transformStyle = "preserve-3d";
    el.style.transform = "rotateY(90deg)";
    setTimeout(function()
    {
        var img = el.querySelector("img");
        if (img)
        {
            img.src = card_image_path(
                { suit: card.suit, rank: card.rank, face_up: true });
        }
        el.style.transform = "rotateY(0deg)";
    }, 150);
}

// 잘못된 이동 피드백 - 포커스 위치 진동 + 버저
function shake_focus_with_sound()
{
    sfx_invalid();
    shake_focus();
}

// 잘못된 이동 피드백 - 포커스 위치 진동
function shake_focus()
{
    var el = document.querySelector(".focused");
    if (!el) { return; }
    el.classList.add("shake");
    setTimeout(function(){ el.classList.remove("shake"); }, 320);
}
