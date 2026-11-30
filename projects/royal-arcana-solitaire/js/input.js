// 리모컨 / 키보드 / 마우스 입력 처리

// 전역 키 이벤트 등록
function attach_input_handlers()
{
    document.addEventListener("keydown", handle_keydown, false);
    // 첫 상호작용 시 AudioContext 활성화 (브라우저 자동재생 정책)
    var kickoff = function()
    {
        ensure_audio_ctx();
        document.removeEventListener("click", kickoff, false);
        document.removeEventListener("keydown", kickoff, false);
    };
    document.addEventListener("click", kickoff, false);
    document.addEventListener("keydown", kickoff, false);
    attach_mouse_handlers();
}

// 키 코드 매핑 - 일반 키 (AZE 는 키보드/마우스/터치 위주)
function handle_keydown(e)
{
    // GD 광고 재생 중에는 입력 차단 (gdsdk_wrapper 가 capture 단계에서도 차단함)
    if (typeof GDSDK !== "undefined" && GDSDK.adPlaying)
    {
        e.preventDefault();
        return;
    }

    // 데드락 오버레이가 열려 있으면 그 핸들러로
    var deadlock_overlay = document.getElementById("deadlock_overlay");
    if (deadlock_overlay && !deadlock_overlay.classList.contains("hidden"))
    {
        handle_deadlock_keydown(e);
        e.preventDefault();
        return;
    }

    // 메인 메뉴가 표시 중이면 메인 메뉴 핸들러
    var main_menu = document.getElementById("main_menu_overlay");
    if (!main_menu.classList.contains("hidden"))
    {
        handle_main_menu_keydown(e);
        e.preventDefault();
        return;
    }
    // 모드 선택 오버레이
    var mode_overlay = document.getElementById("mode_select_overlay");
    if (!mode_overlay.classList.contains("hidden"))
    {
        handle_mode_select_keydown(e);
        e.preventDefault();
        return;
    }
    // 일시정지 오버레이
    var pause_overlay = document.getElementById("pause_overlay");
    if (!pause_overlay.classList.contains("hidden"))
    {
        handle_pause_keydown(e);
        e.preventDefault();
        return;
    }
    // 승리 오버레이
    var win_overlay = document.getElementById("win_overlay");
    if (!win_overlay.classList.contains("hidden"))
    {
        if (e.keyCode === KEY.ENTER || e.keyCode === KEY.SPACE)
        {
            win_overlay.classList.add("hidden");
            show_main_menu();
        }
        e.preventDefault();
        return;
    }

    // 딜링 애니메이션 진행 중에는 게임 입력 무시
    if (game_state.dealing) { e.preventDefault(); return; }

    var k = e.keyCode;
    var handled = true;

    if (k === KEY.LEFT)       { handle_arrow("left"); }
    else if (k === KEY.RIGHT) { handle_arrow("right"); }
    else if (k === KEY.UP)    { handle_arrow("up"); }
    else if (k === KEY.DOWN)  { handle_arrow("down"); }
    else if (k === KEY.ENTER || k === KEY.SPACE) { handle_enter(); }
    else if (k === KEY.BACK || k === KEY.ESC || k === KEY.BACKSPACE) { enter_pause(); }
    else if (k === KEY.YELLOW || k === KEY.H) { handle_hint(); }
    else if (k === KEY.BLUE || k === KEY.U) { handle_undo(); }
    else if (k === KEY.RED || k === KEY.N) { handle_new_game(); }
    else { handled = false; }

    if (handled) { e.preventDefault(); }
}

// 방향키 처리
function handle_arrow(dir)
{
    clear_hint();
    move_focus(dir);
    render_all();
}

// OK/Enter 처리
function handle_enter()
{
    // 힌트가 표시 중이면 힌트 실행
    if (game_state.hint_highlight)
    {
        execute_current_hint();
        return;
    }
    clear_hint();
    var f = game_state.focus;

    // 스톡 클릭 → 드로우 (기존 선택은 해제)
    if (f.zone === "stock")
    {
        game_state.selection = null;
        draw_from_stock();
        sfx_draw();
        // 드로우 후 waste 로 포커스 이동 (자연스러움)
        if (game_state.waste.length > 0)
        {
            game_state.focus = { zone: "waste", index: 0, card_index: 0 };
        }
        render_all();
        check_and_trigger_win();
        return;
    }

    // 선택이 없으면 현재 위치에서 선택
    if (!game_state.selection)
    {
        try_start_selection();
        render_all();
        return;
    }

    // 선택이 이미 있는 경우 - 같은 카드 재클릭 시 자동 이동 시도
    var sel = game_state.selection;
    if (sel.zone === f.zone && sel.index === f.index && sel.card_index === f.card_index)
    {
        if (try_auto_move(sel))
        {
            return;
        }
        // 자동 이동 불가 → 선택 해제
        game_state.selection = null;
        render_all();
        return;
    }

    // 다른 위치 - 이동 시도
    try_execute_move_to_focus();
}

// 특정 위치의 카드 DOM 엘리먼트 조회 (multi-card 지원)
function get_card_dom(zone, index, card_index)
{
    if (zone === "waste")
    {
        var wc = document.querySelectorAll("#waste_area .card");
        return wc.length > 0 ? wc[wc.length - 1] : null;
    }
    if (zone === "foundation")
    {
        return document.querySelector(
            "#foundation_area .card_slot[data-index='" + index + "'] .card");
    }
    if (zone === "tableau")
    {
        return document.querySelector(
            "#tableau_area .tableau_col[data-index='" + index
            + "'] .card[data-card-index='" + card_index + "']");
    }
    return null;
}

// 클릭/Enter 기반 카드 이동의 통합 애니메이션 처리
// 여러 장의 타블로 시퀀스 이동도 지원한다
function animate_card_move(src, tgt_zone, tgt_index)
{
    var moving_cards = get_moving_cards(src.zone, src.index, src.card_index);
    if (moving_cards.length === 0) { return false; }
    if (!can_move_to(moving_cards, tgt_zone, tgt_index)) { return false; }

    // 1) 출발 위치 측정 (상태 갱신 전)
    var src_positions = [];
    for (var i = 0; i < moving_cards.length; i++)
    {
        var el;
        if (src.zone === "tableau")
        {
            el = get_card_dom("tableau", src.index, src.card_index + i);
        }
        else
        {
            el = get_card_dom(src.zone, src.index, 0);
        }
        src_positions.push(el ? element_game_pos(el) : null);
    }

    // 상태 갱신 전, 뒤집힐 카드가 있는지 검사 (사운드 트리거용)
    var will_flip = false;
    if (src.zone === "tableau" && src.card_index > 0)
    {
        var pre_col = game_state.tableau[src.index];
        if (pre_col[src.card_index - 1] && !pre_col[src.card_index - 1].face_up)
        {
            will_flip = true;
        }
    }

    // 2) 상태 갱신 및 재렌더
    var ok = execute_move(src.zone, src.index, src.card_index, tgt_zone, tgt_index);
    if (!ok) { return false; }
    game_state.selection = null;

    // 이동 소리 (파운데이션은 도착 시 별도 화음 재생)
    if (tgt_zone !== "foundation") { sfx_place(); }
    if (will_flip) { setTimeout(sfx_flip, 380); }
    if (tgt_zone === "tableau")
    {
        var col = game_state.tableau[tgt_index];
        game_state.focus =
            { zone: "tableau", index: tgt_index, card_index: col.length - 1 };
    }
    else if (tgt_zone === "foundation")
    {
        game_state.focus = { zone: "foundation", index: tgt_index, card_index: 0 };
    }
    render_all();

    // 3) 도착 위치 측정 (렌더 후)
    var dest_positions = [];
    if (tgt_zone === "foundation")
    {
        var slot = document.querySelector(
            "#foundation_area .card_slot[data-index='" + tgt_index + "']");
        dest_positions.push(slot ? element_game_pos(slot) : null);
    }
    else if (tgt_zone === "tableau")
    {
        var dest_col = game_state.tableau[tgt_index];
        var base_idx = dest_col.length - moving_cards.length;
        for (var j = 0; j < moving_cards.length; j++)
        {
            var dc = get_card_dom("tableau", tgt_index, base_idx + j);
            dest_positions.push(dc ? element_game_pos(dc) : null);
        }
    }

    // 4) 도착지의 실제 카드를 애니메이션 동안 임시로 숨김
    var hidden_dest_els = [];
    if (tgt_zone === "foundation")
    {
        var fdcard = document.querySelector(
            "#foundation_area .card_slot[data-index='" + tgt_index + "'] .card");
        if (fdcard) { hidden_dest_els.push(fdcard); }
    }
    else if (tgt_zone === "tableau")
    {
        var dcol = game_state.tableau[tgt_index];
        var bidx = dcol.length - moving_cards.length;
        for (var dj = 0; dj < moving_cards.length; dj++)
        {
            var dce = get_card_dom("tableau", tgt_index, bidx + dj);
            if (dce) { hidden_dest_els.push(dce); }
        }
    }
    for (var hh = 0; hh < hidden_dest_els.length; hh++)
    {
        hidden_dest_els[hh].classList.add("drag_hidden");
    }

    // 5) 플라잉 고스트 생성
    var info = get_game_root_rect_scale();
    var ghosts = [];
    for (var k = 0; k < moving_cards.length; k++)
    {
        var sp = src_positions[k];
        var dp = dest_positions[k];
        if (!sp || !dp) { continue; }
        var fel = create_card_element(moving_cards[k]);
        fel.className = "card flying_card";
        fel.style.left = sp.x + "px";
        fel.style.top = sp.y + "px";
        info.root.appendChild(fel);
        ghosts.push({ el: fel, end: dp });
    }

    if (ghosts.length === 0)
    {
        for (var uh = 0; uh < hidden_dest_els.length; uh++)
        {
            hidden_dest_els[uh].classList.remove("drag_hidden");
        }
        if (tgt_zone === "foundation") { trigger_foundation_effect(tgt_index); }
        check_and_trigger_win();
        return true;
    }

    // 리플로우 강제 후 transition 트리거
    void ghosts[0].el.offsetWidth;
    for (var m = 0; m < ghosts.length; m++)
    {
        ghosts[m].el.style.left = ghosts[m].end.x + "px";
        ghosts[m].el.style.top = ghosts[m].end.y + "px";
        if (tgt_zone === "foundation" && m === 0)
        {
            ghosts[m].el.style.transform = "scale(1.1)";
        }
    }

    setTimeout(function()
    {
        for (var n = 0; n < ghosts.length; n++)
        {
            if (ghosts[n].el.parentNode)
            {
                ghosts[n].el.parentNode.removeChild(ghosts[n].el);
            }
        }
        for (var uu = 0; uu < hidden_dest_els.length; uu++)
        {
            hidden_dest_els[uu].classList.remove("drag_hidden");
        }
        if (tgt_zone === "foundation") { trigger_foundation_effect(tgt_index); }
        check_and_trigger_win();
    }, 300);  // LG TV 성능 최적화 - 360ms → 300ms

    return true;
}

// 선택된 카드의 자동 이동: 파운데이션 우선, 그 다음 유효한 타블로 타깃
// 이동에 성공하면 true 반환
function try_auto_move(sel)
{
    var moving = get_moving_cards(sel.zone, sel.index, sel.card_index);
    if (moving.length === 0) { return false; }

    // 1) 파운데이션 자동 시도 (한 장짜리 이동에만 해당) - 애니메이션 적용
    if (moving.length === 1)
    {
        var fi = find_foundation_slot(moving[0]);
        if (fi >= 0)
        {
            animate_card_move(sel, "foundation", fi);
            return true;
        }
    }

    // 2) 타블로 자동 시도 - 자기 자신 열 제외, 비어있지 않은 열 우선, 없으면 빈 열
    var empty_target = -1;
    for (var t = 0; t < 7; t++)
    {
        if (sel.zone === "tableau" && sel.index === t) { continue; }
        if (!can_move_to(moving, "tableau", t)) { continue; }
        if (game_state.tableau[t].length > 0)
        {
            animate_card_move(sel, "tableau", t);
            return true;
        }
        if (empty_target < 0) { empty_target = t; }
    }
    if (empty_target >= 0)
    {
        animate_card_move(sel, "tableau", empty_target);
        return true;
    }
    return false;
}

// 현재 포커스 위치에서 선택을 시작
function try_start_selection()
{
    var f = game_state.focus;
    if (f.zone === "stock") { return; }

    var moving = get_moving_cards(f.zone, f.index, f.card_index);
    if (moving.length === 0)
    {
        // 빈 자리에서 선택 시도 - 무시
        return;
    }
    game_state.selection =
    {
        zone: f.zone,
        index: f.index,
        card_index: f.zone === "tableau" ? f.card_index : 0
    };
    sfx_select();
}

// 선택된 묶음을 현재 포커스 위치로 이동 시도
// 이동 불가 시, 포커스 위치에 선택 가능한 카드가 있으면 선택을 그쪽으로 전환한다
function try_execute_move_to_focus()
{
    var sel = game_state.selection;
    var f = game_state.focus;

    // 이동 시도 (foundation 또는 tableau 타깃만 유효) - 애니메이션 경로 사용
    if (f.zone === "foundation" || f.zone === "tableau")
    {
        if (animate_card_move(sel, f.zone, f.index)) { return; }
    }

    // 이동 불가 - 새 포커스 위치에 선택 가능한 카드가 있으면 선택 전환
    var new_moving = get_moving_cards(f.zone, f.index, f.card_index);
    if (new_moving.length > 0 && f.zone !== "stock")
    {
        game_state.selection =
        {
            zone: f.zone,
            index: f.index,
            card_index: f.zone === "tableau" ? f.card_index : 0
        };
        render_all();
        return;
    }

    // 빈 칸에 잘못 놓으려 한 경우 진동 피드백
    shake_focus_with_sound();
}

// 일시정지 진입 - BACK/ESC 키 매핑용
function enter_pause()
{
    if (!game_state.running) { return; }
    if (game_state.paused) { return; }
    game_state.paused = true;
    clear_hint();
    document.getElementById("pause_overlay").classList.remove("hidden");
    pause_focus_index = 0;
    update_pause_focus();
    update_sound_label();
    update_hint_count_label();
    sfx_pause_open();
}

// 일시정지 메뉴의 힌트 남은 횟수 라벨 갱신
function update_hint_count_label()
{
    var el = document.getElementById("hint_count_label");
    if (!el) { return; }
    var n = game_state.hints_remaining;
    el.textContent = n > 0 ? "(" + n + " left)" : "(none left)";
}

// 사운드 옵션 라벨을 현재 상태에 맞게 업데이트
function update_sound_label()
{
    var el = document.getElementById("sound_label");
    if (!el) { return; }
    el.textContent = sound_enabled ? "Sound: On" : "Sound: Off";
    // 아이콘도 토글
    var parent = el.parentNode;
    if (parent)
    {
        var icon_text = sound_enabled ? "🔊" : "🔇";
        // 첫 번째 텍스트 노드 교체
        if (parent.firstChild && parent.firstChild.nodeType === 3)
        {
            parent.firstChild.nodeValue = icon_text + "  ";
        }
    }
}

// 일시정지 해제 - 타이머 기준 보정 후 재개
function exit_pause()
{
    document.getElementById("pause_overlay").classList.add("hidden");
    // elapsed_ms 를 유지하도록 start_time 을 현재 기준으로 재설정
    game_state.start_time = Date.now() - game_state.elapsed_ms;
    game_state.paused = false;
}

// 메인 메뉴로 돌아가기 - 현재 게임 상태를 완전히 리셋하고 뒤 화면 비움
function goto_main_menu()
{
    document.getElementById("pause_overlay").classList.add("hidden");
    document.getElementById("game_root").classList.remove("draw_3");
    hide_hint_arrow();
    reset_game_state();
    render_all();
    render_timer();
    show_main_menu();
    /* AZE: 게임을 도중에 끝냈으니 normal 결과로 기록 */
    if (typeof g_ad !== "undefined") { g_ad.last_result = "normal"; }
}

// 일시정지 메뉴 옵션 포커스 인덱스
var pause_focus_index = 0;

// 일시정지 메뉴 내 키 입력 처리
function handle_pause_keydown(e)
{
    var k = e.keyCode;
    var opts = document.querySelectorAll(".pause_option");
    if (k === KEY.UP || k === KEY.LEFT)
    {
        pause_focus_index = (pause_focus_index + opts.length - 1) % opts.length;
        update_pause_focus();
        sfx_menu_click();
    }
    else if (k === KEY.DOWN || k === KEY.RIGHT)
    {
        pause_focus_index = (pause_focus_index + 1) % opts.length;
        update_pause_focus();
        sfx_menu_click();
    }
    else if (k === KEY.ENTER || k === KEY.SPACE)
    {
        var action = opts[pause_focus_index].getAttribute("data-action");
        do_pause_action(action);
    }
    else if (k === KEY.BACK || k === KEY.ESC || k === KEY.BACKSPACE)
    {
        exit_pause();
    }
}

// 일시정지 메뉴 포커스 갱신
function update_pause_focus()
{
    var opts = document.querySelectorAll(".pause_option");
    for (var i = 0; i < opts.length; i++)
    {
        opts[i].classList.toggle("focused", i === pause_focus_index);
    }
}

// 일시정지 메뉴 액션 실행
function do_pause_action(action)
{
    if (action === "resume")
    {
        sfx_menu_click();
        exit_pause();
    }
    else if (action === "hint")
    {
        sfx_menu_click();
        exit_pause();
        handle_hint();
    }
    else if (action === "sound")
    {
        toggle_sound();
        update_sound_label();
    }
    else if (action === "menu")
    {
        sfx_menu_click();
        goto_main_menu();
    }
}

// 힌트 키 처리 - 잔여 0 일 때는 보상형 광고 시청 후 +2 충전 + 1회 자동 실행
function handle_hint()
{
    if (game_state.hints_remaining <= 0)
    {
        /* AZE: 힌트 소진 → Rewarded 광고 시청 시 +2 충전 후 즉시 1회 사용
                (광고 후 1회 즉시 실행 + 1회는 stockpile) */
        if (typeof GDSDK !== "undefined" && GDSDK.show_rewarded)
        {
            show_toast("📺 Watch ad for +2 hints");
            GDSDK.show_rewarded(
                function ()  /* on_reward */
                {
                    game_state.hints_remaining += 2;
                    update_hint_count_label();
                    if (typeof render_info === "function") { render_info(); }
                    /* 즉시 한 번 실행 (stockpile 1 회 남음) */
                    do_show_hint();
                },
                function ()  /* on_skip */
                {
                    show_toast("Ad skipped - no hint");
                }
            );
        }
        else
        {
            show_toast("💡 No hints left");
        }
        return;
    }
    do_show_hint();
}

// 실제 힌트 표시 로직 - find_hint + 포커스/하이라이트 + 카운터 차감
function do_show_hint()
{
    var hint = find_hint();
    if (!hint)
    {
        show_toast("💡 No moves available");
        return;
    }
    game_state.hints_remaining--;
    game_state.hint_highlight = hint;
    /* 힌트 소스 카드로 포커스 이동 - Enter/클릭 시 바로 실행 가능 */
    if (hint.from.zone === "tableau")
    {
        game_state.focus =
        {
            zone: "tableau",
            index: hint.from.index,
            card_index: typeof hint.from.card_index === "number"
                ? hint.from.card_index : 0
        };
    }
    else
    {
        game_state.focus =
        {
            zone: hint.from.zone,
            index: hint.from.index,
            card_index: 0
        };
    }
    sfx_hint();
    render_all();
}

// 현재 힌트를 애니메이션과 함께 실행
function execute_current_hint()
{
    var h = game_state.hint_highlight;
    if (!h) { return false; }
    // 힌트 하이라이트 클리어 (화살표/하이라이트 제거)
    game_state.hint_highlight = null;
    hide_hint_arrow();
    // 힌트 from 에 card_index 가 없으면 기본값 보정
    var src =
    {
        zone: h.from.zone,
        index: h.from.index,
        card_index: (typeof h.from.card_index === "number") ? h.from.card_index : 0
    };
    animate_card_move(src, h.to.zone, h.to.index);
    return true;
}

function clear_hint()
{
    if (game_state.hint_highlight)
    {
        game_state.hint_highlight = null;
        hide_hint_arrow();
    }
}

// Undo 처리
function handle_undo()
{
    var ok = pop_undo();
    if (ok)
    {
        game_state.selection = null;
        normalize_focus();
        sfx_undo();
        render_all();
        show_toast("↩ Undo");
    }
    else
    {
        show_toast("Nothing to undo");
    }
}

// 새 게임 처리
function handle_new_game()
{
    show_main_menu();
}

// 승리 판정 및 트리거
function check_and_trigger_win()
{
    if (check_win())
    {
        game_state.won = true;
        game_state.running = false;
        // 최고 기록 갱신 여부 확인 및 저장
        game_state.is_new_record =
            save_best_time(game_state.draw_mode, game_state.elapsed_ms);
        trigger_win();
        return;
    }
    /* AZE: 데드락(이동 가능한 수가 없음) 감지 → Continue 오버레이 */
    if (game_state.running && !game_state.dealing
        && typeof check_deadlock === "function" && check_deadlock())
    {
        show_deadlock_overlay();
    }
}

// ===== AZE Deadlock Detection & Continue (Rewarded Ad) =====

/* 이동 가능한 수가 0개이고 스톡/웨이스트로도 진전이 없는 상태 검출 */
function check_deadlock()
{
    if (typeof find_hint !== "function") { return false; }
    /* find_hint 가 의미있는 이동을 못 찾고 스톡/웨이스트도 비어 있으면 데드락 */
    var hint = find_hint();
    if (hint) { return false; }

    var stock_empty = (game_state.stock.length === 0);
    var waste_empty = (game_state.waste.length === 0);
    if (!stock_empty || !waste_empty) { return false; }
    return true;
}

function show_deadlock_overlay()
{
    var ov = document.getElementById("deadlock_overlay");
    if (!ov) { return; }
    ov.classList.remove("hidden");
    deadlock_focus_idx = 0;
    update_deadlock_focus();
}

function hide_deadlock_overlay()
{
    var ov = document.getElementById("deadlock_overlay");
    if (ov) { ov.classList.add("hidden"); }
}

var deadlock_focus_idx = 0;

function update_deadlock_focus()
{
    var btns = [document.getElementById("deadlock_continue"),
                document.getElementById("deadlock_newgame")];
    for (var i = 0; i < btns.length; i++)
    {
        if (!btns[i]) { continue; }
        if (i === deadlock_focus_idx) { btns[i].classList.add("focused"); }
        else { btns[i].classList.remove("focused"); }
    }
}

function handle_deadlock_keydown(e)
{
    var k = e.keyCode;
    if (k === KEY.LEFT || k === KEY.RIGHT)
    {
        deadlock_focus_idx = 1 - deadlock_focus_idx;
        update_deadlock_focus();
        sfx_menu_click();
    }
    else if (k === KEY.ENTER || k === KEY.SPACE)
    {
        if (deadlock_focus_idx === 0)
        {
            on_deadlock_continue();
        }
        else
        {
            on_deadlock_newgame();
        }
    }
    else if (k === KEY.ESC || k === KEY.BACKSPACE)
    {
        hide_deadlock_overlay();
    }
}

function on_deadlock_continue()
{
    hide_deadlock_overlay();
    if (typeof ad_rewarded_continue === "function")
    {
        ad_rewarded_continue(function (rewarded)
        {
            if (rewarded)
            {
                show_toast("✨ +1 hint, last move undone");
            }
            else
            {
                show_toast("Ad not completed");
                /* 보상 못 받으면 다시 데드락 오버레이 */
                if (check_deadlock()) { show_deadlock_overlay(); }
            }
        });
    }
}

function on_deadlock_newgame()
{
    hide_deadlock_overlay();
    if (typeof g_ad !== "undefined") { g_ad.last_result = "normal"; }
    show_main_menu();
}

function bind_deadlock_buttons()
{
    var c = document.getElementById("deadlock_continue");
    var n = document.getElementById("deadlock_newgame");
    if (c) { c.onclick = on_deadlock_continue; }
    if (n) { n.onclick = on_deadlock_newgame; }
}

// 승리 오버레이 표시
function trigger_win()
{
    var secs = Math.floor(game_state.elapsed_ms / 1000);
    var mm = Math.floor(secs / 60);
    var ss = secs % 60;
    var time_str = (mm < 10 ? "0" : "") + mm + ":" + (ss < 10 ? "0" : "") + ss;
    var stats = "⭐ Score: " + game_state.score + "<br>🕐 Time: " + time_str
        + "<br>🎯 Moves: " + game_state.moves;
    if (game_state.is_new_record)
    {
        stats = "🏆 NEW RECORD! 🏆<br><br>" + stats;
    }
    document.getElementById("win_stats").innerHTML = stats;
    document.getElementById("win_overlay").classList.remove("hidden");
    sfx_win();
    /* AZE: 다음 게임 시작 시 광고 표시 위해 결과 기록 */
    if (typeof g_ad !== "undefined") { g_ad.last_result = "win"; }
}

// ===== 메인 메뉴 (START 버튼만) =====

// 메인 메뉴에서 Enter → WI opt-in 게이트 → 모드 선택 화면
// BACK → webOS 종료 확인 팝업
function handle_main_menu_keydown(e)
{
    var k = e.keyCode;
    if (k === KEY.ENTER || k === KEY.SPACE)
    {
        sfx_menu_click();
        if (typeof menu_start_game === "function")
        {
            menu_start_game();
        }
        else
        {
            show_mode_select();
        }
        return;
    }
    /* AZE 메인 메뉴에서 ESC/BACK 은 무시 (광고 SDK 가 종료 처리) */
}

// 메인 메뉴 표시 (첫 로드 및 홈 복귀)
function show_main_menu()
{
    document.getElementById("main_menu_overlay").classList.remove("hidden");
    document.getElementById("mode_select_overlay").classList.add("hidden");
    document.getElementById("win_overlay").classList.add("hidden");
    document.getElementById("pause_overlay").classList.add("hidden");
    // START 버튼은 항상 포커스
    document.getElementById("menu_start_btn").classList.add("focused");
    // 프리뷰 카드 애니메이션 재시작
    if (typeof preview_start === "function") { preview_start(); }
}

// ===== 모드 선택 오버레이 =====
var mode_focus_index = 0;

// 모드 선택 표시
function show_mode_select()
{
    document.getElementById("main_menu_overlay").classList.add("hidden");
    document.getElementById("mode_select_overlay").classList.remove("hidden");
    // 최고 기록 갱신 표시
    var b1 = document.getElementById("best_time_1");
    var b3 = document.getElementById("best_time_3");
    if (b1) { b1.textContent = format_best_time(get_best_time(1)); }
    if (b3) { b3.textContent = format_best_time(get_best_time(3)); }
    mode_focus_index = 0;
    update_mode_focus();
}

// 모드 선택 키 처리
function handle_mode_select_keydown(e)
{
    var k = e.keyCode;
    var opts = document.querySelectorAll(".mode_option");
    if (k === KEY.UP || k === KEY.LEFT)
    {
        mode_focus_index = (mode_focus_index + opts.length - 1) % opts.length;
        update_mode_focus();
        sfx_menu_click();
    }
    else if (k === KEY.DOWN || k === KEY.RIGHT)
    {
        mode_focus_index = (mode_focus_index + 1) % opts.length;
        update_mode_focus();
        sfx_menu_click();
    }
    else if (k === KEY.ENTER || k === KEY.SPACE)
    {
        var mode = parseInt(opts[mode_focus_index].getAttribute("data-mode"), 10);
        begin_new_game(mode);
    }
    else if (k === KEY.BACK || k === KEY.ESC || k === KEY.BACKSPACE)
    {
        sfx_menu_click();
        show_main_menu();
    }
}

// 모드 옵션 포커스 갱신
function update_mode_focus()
{
    var opts = document.querySelectorAll(".mode_option");
    for (var i = 0; i < opts.length; i++)
    {
        opts[i].classList.toggle("focused", i === mode_focus_index);
    }
}

// 새 게임 시작 - Winnable 덱 탐색 → 딜링 애니메이션 → 플레이
function begin_new_game(mode)
{
    /* AZE: 이전 게임 결과에 따라 광고 표시 여부 결정 후 실제 게임 시작 */
    var prev = (typeof g_ad !== "undefined") ? g_ad.last_result : null;

    var run_actual_start = function ()
    {
        document.getElementById("main_menu_overlay").classList.add("hidden");
        document.getElementById("mode_select_overlay").classList.add("hidden");

        // 모드에 따라 웨이스트 영역 너비 조정
        var root = document.getElementById("game_root");
        if (mode === 3) { root.classList.add("draw_3"); }
        else { root.classList.remove("draw_3"); }

        // Winnable 탐색 오버레이 표시
        var shuffle_overlay = document.getElementById("shuffle_overlay");
        shuffle_overlay.classList.remove("hidden");
        var attempt_el = document.getElementById("shuffle_attempt");
        attempt_el.textContent = "";

        var max_attempts = (mode === 3) ? 12 : 6;

        find_winnable_deck_async(
            mode,
            max_attempts,
            function(attempt)
            {
                attempt_el.textContent = "Attempt " + attempt + " / " + max_attempts;
            },
            function(deck, attempts, found)
            {
                shuffle_overlay.classList.add("hidden");
                init_game_state(mode, deck);
                sfx_draw();
                animate_deal_and_start();
                var deal_total = 28 * 40 + 260 + 380;
                setTimeout(function()
                {
                    game_state.start_time = Date.now();
                    game_state.elapsed_ms = 0;
                }, deal_total);
                /* 새 게임 시작했으니 직전 결과 초기화 */
                if (typeof g_ad !== "undefined") { g_ad.last_result = null; }
            }
        );
    };

    if (prev && typeof ad_before_new_game === "function")
    {
        /* 이전 게임이 win 이면 매번, 일반 종료면 2 게임마다 광고 */
        ad_before_new_game(prev, run_actual_start);
    }
    else
    {
        run_actual_start();
    }
}

// ===== 마우스 / 터치 입력 =====
function attach_mouse_handlers()
{
    // START 버튼 (메인 메뉴) - WI opt-in 게이트 경유
    var start_btn = document.getElementById("menu_start_btn");
    if (start_btn)
    {
        start_btn.addEventListener("click", function()
        {
            sfx_menu_click();
            if (typeof menu_start_game === "function")
            {
                menu_start_game();
            }
            else
            {
                show_mode_select();
            }
        });
    }

    // 모드 선택 옵션
    var mode_opts = document.querySelectorAll(".mode_option");
    for (var mi = 0; mi < mode_opts.length; mi++)
    {
        (function(el, idx)
        {
            el.addEventListener("mouseenter", function()
            {
                mode_focus_index = idx;
                update_mode_focus();
            });
            el.addEventListener("click", function()
            {
                var mode = parseInt(el.getAttribute("data-mode"), 10);
                begin_new_game(mode);
            });
        })(mode_opts[mi], mi);
    }

    // 승리 오버레이 클릭
    document.getElementById("win_overlay").addEventListener("click", function()
    {
        document.getElementById("win_overlay").classList.add("hidden");
        show_main_menu();
    });

    // 일시정지 메뉴 옵션 마우스 이벤트
    var pause_opts = document.querySelectorAll(".pause_option");
    for (var pi = 0; pi < pause_opts.length; pi++)
    {
        (function(el, idx)
        {
            el.addEventListener("mouseenter", function()
            {
                pause_focus_index = idx;
                update_pause_focus();
            });
            el.addEventListener("click", function(ev)
            {
                ev.stopPropagation();
                do_pause_action(el.getAttribute("data-action"));
            });
        })(pause_opts[pi], pi);
    }

    // 하단 바의 Pause 버튼
    var pbar = document.getElementById("pause_button_bar");
    if (pbar)
    {
        pbar.addEventListener("click", function(ev)
        {
            ev.stopPropagation();
            enter_pause();
        });
    }

    /* 데드락 오버레이 버튼 */
    if (typeof bind_deadlock_buttons === "function") { bind_deadlock_buttons(); }

    // 게임 보드 이벤트
    var root = document.getElementById("game_root");
    root.addEventListener("mousedown", on_board_mousedown, false);
    root.addEventListener("click", on_board_click, false);
}

// ===== 드래그 앤 드롭 =====
var drag_state = null;
var suppress_next_click = false;
var DRAG_THRESHOLD = 6;

// 마우스 좌표를 게임 좌표계(1920x1080)로 환산
function to_game_coords(clientX, clientY)
{
    var root = document.getElementById("game_root");
    var rect = root.getBoundingClientRect();
    var sx = rect.width > 0 ? (1920 / rect.width) : 1;
    var sy = rect.height > 0 ? (1080 / rect.height) : 1;
    return {
        x: (clientX - rect.left) * sx,
        y: (clientY - rect.top) * sy
    };
}

// 이벤트 타깃으로부터 소스 (zone/index/card_index) 추출
function find_source_from_target(target)
{
    var node = target;
    while (node && node !== document.body)
    {
        if (node.classList)
        {
            if (node.classList.contains("card"))
            {
                var parent = node.parentNode;
                while (parent && parent !== document.body)
                {
                    if (parent.classList)
                    {
                        if (parent.classList.contains("tableau_col"))
                        {
                            var ci = node.getAttribute("data-card-index");
                            return {
                                zone: "tableau",
                                index: parseInt(parent.getAttribute("data-index"), 10),
                                card_index: ci !== null ? parseInt(ci, 10) : 0
                            };
                        }
                        if (parent.classList.contains("card_slot"))
                        {
                            var z = parent.getAttribute("data-zone");
                            var idx = parent.getAttribute("data-index");
                            return {
                                zone: z,
                                index: idx !== null ? parseInt(idx, 10) : 0,
                                card_index: 0
                            };
                        }
                    }
                    parent = parent.parentNode;
                }
            }
            if (node.classList.contains("tableau_col"))
            {
                return { zone: "tableau",
                    index: parseInt(node.getAttribute("data-index"), 10),
                    card_index: 0 };
            }
            if (node.classList.contains("card_slot"))
            {
                var z2 = node.getAttribute("data-zone");
                var idx2 = node.getAttribute("data-index");
                return { zone: z2,
                    index: idx2 !== null ? parseInt(idx2, 10) : 0,
                    card_index: 0 };
            }
        }
        node = node.parentNode;
    }
    return null;
}

// mousedown 진입 - 드래그 후보 등록
function on_board_mousedown(e)
{
    if (e.button !== 0) { return; }
    // 오버레이가 열려있으면 드래그 안함
    var mm = document.getElementById("main_menu_overlay");
    var ms = document.getElementById("mode_select_overlay");
    var wo = document.getElementById("win_overlay");
    var po = document.getElementById("pause_overlay");
    if (!mm.classList.contains("hidden")) { return; }
    if (!ms.classList.contains("hidden")) { return; }
    if (!wo.classList.contains("hidden")) { return; }
    if (!po.classList.contains("hidden")) { return; }
    // 딜링 중 드래그 차단
    if (game_state.dealing) { return; }
    // 힌트 표시 중에는 드래그 막고, 클릭으로 힌트 실행되게 함
    if (game_state.hint_highlight) { return; }

    var info = find_source_from_target(e.target);
    if (!info) { return; }
    // 스톡은 드래그 대상 아님
    if (info.zone === "stock") { return; }
    // 뒷면 타블로 카드 드래그 방지
    if (info.zone === "tableau")
    {
        var col = game_state.tableau[info.index];
        if (col.length === 0) { return; }
        if (info.card_index >= col.length) { return; }
        if (!col[info.card_index].face_up) { return; }
    }
    // 선택 가능한 카드인지 확인
    var moving = get_moving_cards(info.zone, info.index, info.card_index);
    if (moving.length === 0) { return; }

    // 현재 마우스 좌표 및 소스 카드의 좌표 차이 계산
    var mp = to_game_coords(e.clientX, e.clientY);
    var first_el = find_source_card_element(info);
    var card_x = 0, card_y = 0;
    if (first_el)
    {
        var root = document.getElementById("game_root");
        var rr = root.getBoundingClientRect();
        var cr = first_el.getBoundingClientRect();
        var sx = rr.width > 0 ? (1920 / rr.width) : 1;
        var sy = rr.height > 0 ? (1080 / rr.height) : 1;
        card_x = (cr.left - rr.left) * sx;
        card_y = (cr.top - rr.top) * sy;
    }

    drag_state =
    {
        source: info,
        cards: moving,
        start_x: mp.x,
        start_y: mp.y,
        offset_x: mp.x - card_x,
        offset_y: mp.y - card_y,
        started: false,
        ghost_el: null,
        last_hover_el: null
    };

    document.addEventListener("mousemove", on_doc_mousemove, false);
    document.addEventListener("mouseup", on_doc_mouseup, false);
    e.preventDefault();
}

// 드래그 소스의 첫 카드 DOM 엘리먼트 찾기
function find_source_card_element(info)
{
    if (info.zone === "waste")
    {
        var wcards = document.querySelectorAll("#waste_area .card");
        return wcards.length > 0 ? wcards[wcards.length - 1] : null;
    }
    if (info.zone === "foundation")
    {
        return document.querySelector(
            "#foundation_area .card_slot[data-index='" + info.index + "'] .card");
    }
    if (info.zone === "tableau")
    {
        return document.querySelector(
            "#tableau_area .tableau_col[data-index='" + info.index
            + "'] .card[data-card-index='" + info.card_index + "']");
    }
    return null;
}

// 드래그 실제 시작 - 고스트 생성 + 소스 숨김
function begin_drag()
{
    drag_state.started = true;
    suppress_next_click = true;

    // 기존 선택/힌트 하이라이트 정리 후 재렌더
    game_state.selection = null;
    game_state.hint_highlight = null;
    render_all();

    // 고스트 컨테이너 생성
    var root = document.getElementById("game_root");
    var ghost = document.createElement("div");
    ghost.className = "drag_ghost";
    ghost.style.left = "0px";
    ghost.style.top = "0px";

    var y = 0;
    for (var i = 0; i < drag_state.cards.length; i++)
    {
        var c = drag_state.cards[i];
        var cdiv = create_card_element(c);
        cdiv.style.position = "absolute";
        cdiv.style.top = y + "px";
        cdiv.style.left = "0px";
        ghost.appendChild(cdiv);
        y += TABLEAU_FACEUP_OFFSET;
    }
    root.appendChild(ghost);
    drag_state.ghost_el = ghost;

    // 원본 카드 숨김
    hide_source_cards();
}

// 드래그 대상이 된 원본 카드들을 숨긴다
function hide_source_cards()
{
    var src = drag_state.source;
    if (src.zone === "waste")
    {
        var wc = document.querySelectorAll("#waste_area .card");
        if (wc.length > 0) { wc[wc.length - 1].classList.add("drag_hidden"); }
    }
    else if (src.zone === "foundation")
    {
        var fel = document.querySelector(
            "#foundation_area .card_slot[data-index='" + src.index + "'] .card");
        if (fel) { fel.classList.add("drag_hidden"); }
    }
    else if (src.zone === "tableau")
    {
        var col_el = document.querySelector(
            "#tableau_area .tableau_col[data-index='" + src.index + "']");
        var col = game_state.tableau[src.index];
        for (var i = src.card_index; i < col.length; i++)
        {
            var ce = col_el.querySelector(".card[data-card-index='" + i + "']");
            if (ce) { ce.classList.add("drag_hidden"); }
        }
    }
}

// mousemove - 고스트 이동 및 드롭 존 하이라이트
function on_doc_mousemove(e)
{
    if (!drag_state) { return; }
    var mp = to_game_coords(e.clientX, e.clientY);

    if (!drag_state.started)
    {
        var dx = mp.x - drag_state.start_x;
        var dy = mp.y - drag_state.start_y;
        if ((dx * dx + dy * dy) < (DRAG_THRESHOLD * DRAG_THRESHOLD)) { return; }
        begin_drag();
    }

    var gx = mp.x - drag_state.offset_x;
    var gy = mp.y - drag_state.offset_y;
    drag_state.ghost_el.style.left = gx + "px";
    drag_state.ghost_el.style.top = gy + "px";

    // 드롭 존 하이라이트 갱신
    update_drop_hover(e.clientX, e.clientY);
}

// 마우스 아래의 드롭 타깃을 찾아 하이라이트
function update_drop_hover(clientX, clientY)
{
    // 기존 하이라이트 제거
    if (drag_state.last_hover_el)
    {
        drag_state.last_hover_el.classList.remove("drop_hover");
        drag_state.last_hover_el = null;
    }

    var tgt = find_drop_target(clientX, clientY);
    if (!tgt) { return; }
    if (!can_move_to(drag_state.cards, tgt.zone, tgt.index)) { return; }

    var hov_el = null;
    if (tgt.zone === "foundation")
    {
        var fel = document.querySelector(
            "#foundation_area .card_slot[data-index='" + tgt.index + "']");
        hov_el = fel.querySelector(".card") || fel;
    }
    else if (tgt.zone === "tableau")
    {
        var col_el = document.querySelector(
            "#tableau_area .tableau_col[data-index='" + tgt.index + "']");
        var col = game_state.tableau[tgt.index];
        if (col.length === 0) { hov_el = col_el; }
        else
        {
            // drag_hidden 이 아닌 마지막 카드를 찾는다
            var cards = col_el.querySelectorAll(".card");
            for (var i = cards.length - 1; i >= 0; i--)
            {
                if (!cards[i].classList.contains("drag_hidden"))
                {
                    hov_el = cards[i];
                    break;
                }
            }
            if (!hov_el) { hov_el = col_el; }
        }
    }
    if (hov_el)
    {
        hov_el.classList.add("drop_hover");
        drag_state.last_hover_el = hov_el;
    }
}

// 드롭 타깃 탐색 (clientX/Y 좌표 기준)
function find_drop_target(clientX, clientY)
{
    if (!drag_state.ghost_el) { return null; }
    // 고스트가 elementFromPoint 를 가로채지 않도록 잠시 숨김
    var gh = drag_state.ghost_el;
    var prev_disp = gh.style.display;
    gh.style.display = "none";
    var el = document.elementFromPoint(clientX, clientY);
    gh.style.display = prev_disp;

    while (el && el !== document.body)
    {
        if (el.classList)
        {
            if (el.classList.contains("tableau_col"))
            {
                return { zone: "tableau",
                    index: parseInt(el.getAttribute("data-index"), 10) };
            }
            if (el.classList.contains("card_slot"))
            {
                var z = el.getAttribute("data-zone");
                if (z === "foundation")
                {
                    return { zone: "foundation",
                        index: parseInt(el.getAttribute("data-index"), 10) };
                }
            }
            if (el.classList.contains("card"))
            {
                var p = el.parentNode;
                if (p && p.classList)
                {
                    if (p.classList.contains("tableau_col"))
                    {
                        return { zone: "tableau",
                            index: parseInt(p.getAttribute("data-index"), 10) };
                    }
                    if (p.classList.contains("card_slot"))
                    {
                        var zz = p.getAttribute("data-zone");
                        if (zz === "foundation")
                        {
                            return { zone: "foundation",
                                index: parseInt(p.getAttribute("data-index"), 10) };
                        }
                    }
                }
            }
        }
        el = el.parentNode;
    }
    return null;
}

// mouseup - 드래그 종료 및 드롭 처리
function on_doc_mouseup(e)
{
    document.removeEventListener("mousemove", on_doc_mousemove, false);
    document.removeEventListener("mouseup", on_doc_mouseup, false);

    if (!drag_state) { return; }
    var ds = drag_state;

    if (ds.started)
    {
        // 드롭 타깃 확인
        var tgt = find_drop_target(e.clientX, e.clientY);
        // 고스트와 하이라이트 제거
        if (ds.ghost_el && ds.ghost_el.parentNode)
        {
            ds.ghost_el.parentNode.removeChild(ds.ghost_el);
        }
        if (ds.last_hover_el)
        {
            ds.last_hover_el.classList.remove("drop_hover");
        }

        var src = ds.source;
        if (tgt && can_move_to(ds.cards, tgt.zone, tgt.index))
        {
            // 뒤집힐 예정인 카드 체크
            var drag_will_flip = false;
            if (src.zone === "tableau" && src.card_index > 0)
            {
                var pcol = game_state.tableau[src.index];
                if (pcol[src.card_index - 1] && !pcol[src.card_index - 1].face_up)
                {
                    drag_will_flip = true;
                }
            }
            execute_move(src.zone, src.index, src.card_index, tgt.zone, tgt.index);
            if (tgt.zone !== "foundation") { sfx_place(); }
            if (drag_will_flip) { sfx_flip(); }
            game_state.selection = null;
            if (tgt.zone === "tableau")
            {
                var col = game_state.tableau[tgt.index];
                game_state.focus =
                    { zone: "tableau", index: tgt.index, card_index: col.length - 1 };
            }
            else
            {
                game_state.focus =
                    { zone: tgt.zone, index: tgt.index, card_index: 0 };
            }
            render_all();
            if (tgt.zone === "foundation")
            {
                trigger_foundation_effect(tgt.index);
            }
            check_and_trigger_win();
        }
        else
        {
            // 유효한 드롭 지점 없음 - 원위치 복귀 (재렌더)
            render_all();
        }
    }

    drag_state = null;
}

// 게임 보드 클릭 핸들러
function on_board_click(e)
{
    // 드래그 직후 클릭 이벤트 억제
    if (suppress_next_click)
    {
        suppress_next_click = false;
        return;
    }
    var main_menu = document.getElementById("main_menu_overlay");
    if (!main_menu.classList.contains("hidden")) { return; }
    var mode_ov = document.getElementById("mode_select_overlay");
    if (!mode_ov.classList.contains("hidden")) { return; }
    var win_overlay = document.getElementById("win_overlay");
    if (!win_overlay.classList.contains("hidden")) { return; }
    var pause_overlay = document.getElementById("pause_overlay");
    if (!pause_overlay.classList.contains("hidden")) { return; }

    // 딜링 애니메이션 진행 중이면 클릭 무시
    if (game_state.dealing) { return; }

    // 힌트가 표시 중이면 어느 곳을 클릭해도 힌트 실행
    if (game_state.hint_highlight)
    {
        execute_current_hint();
        return;
    }

    // 클릭된 카드 또는 슬롯 탐색
    var target = e.target;
    while (target && target !== document.body)
    {
        // 카드 슬롯
        if (target.classList && target.classList.contains("card_slot"))
        {
            var zone = target.getAttribute("data-zone");
            var idx_attr = target.getAttribute("data-index");
            var idx = idx_attr ? parseInt(idx_attr, 10) : 0;
            click_on_slot(zone, idx, null);
            return;
        }
        // 타블로 열
        if (target.classList && target.classList.contains("tableau_col"))
        {
            var tidx = parseInt(target.getAttribute("data-index"), 10);
            click_on_slot("tableau", tidx, null);
            return;
        }
        // 카드 직접 클릭
        if (target.classList && target.classList.contains("card"))
        {
            // 상위 슬롯을 찾아 zone/index 파악
            var parent = target.parentNode;
            while (parent && parent !== document.body)
            {
                if (parent.classList)
                {
                    if (parent.classList.contains("tableau_col"))
                    {
                        var ci_attr = target.getAttribute("data-card-index");
                        var ci = ci_attr ? parseInt(ci_attr, 10) : null;
                        click_on_slot("tableau",
                            parseInt(parent.getAttribute("data-index"), 10), ci);
                        return;
                    }
                    if (parent.classList.contains("card_slot"))
                    {
                        var pzone = parent.getAttribute("data-zone");
                        var pidx_attr = parent.getAttribute("data-index");
                        var pidx = pidx_attr ? parseInt(pidx_attr, 10) : 0;
                        click_on_slot(pzone, pidx, null);
                        return;
                    }
                }
                parent = parent.parentNode;
            }
        }
        target = target.parentNode;
    }
}

// 클릭 위치에 따라 포커스 이동 + Enter 동작
function click_on_slot(zone, index, card_index)
{
    // 포커스를 해당 위치로 이동 후 enter 를 시뮬레이션
    if (zone === "tableau")
    {
        set_tableau_focus(index, card_index);
    }
    else if (zone === "foundation")
    {
        game_state.focus = { zone: "foundation", index: index, card_index: 0 };
        game_state.prev_top_focus = { zone: "foundation", index: index };
    }
    else if (zone === "stock" || zone === "waste")
    {
        game_state.focus = { zone: zone, index: 0, card_index: 0 };
        game_state.prev_top_focus = { zone: zone, index: 0 };
    }
    handle_enter();
}
