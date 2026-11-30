// 게임 메인 로직 — Sweeper Curling

// ===== 캔버스 =====
var canvas;
var ctx;

// 게임 루프 핸들 — 광고 중 루프 정지 / 재개에 사용
var raf_id = 0;

// 정적 레이어 오프스크린 캐시 — 매 프레임 재계산 방지 (성능 최적화)
var bg_cache = null;
var game_scene_cache = null;

// ===== 전역 상태 =====
// 상태: title, select_mode, exit_screen, turn_transition,
//       aiming, power, throwing, paused, game_over
var game_state = "title";
var game_mode = "partner";   // "ai" 또는 "partner"
var bgm_on = true;
var sfx_on = true;

// 빙판 좌표
var SHEET_X = 160;
var SHEET_Y = 340;
var SHEET_WIDTH = 1600;
var SHEET_HEIGHT = 400;
// 빙판 위아래의 여백 (어두운 띠) — 시각적으로도 표시되고 터치 OK 존에도 포함
var RINK_MARGIN_H = 60;

// 하우스
var HOUSE_X = 1600;
var HOUSE_Y = 540;
var HOUSE_RADII = [120, 84, 48, 18];

// 던지기 위치
var THROW_X = 240;
var THROW_Y = 540;
var HOG_LINE_X = 340;

// 돌
var STONE_RADIUS = 26;

// 돌 / 턴 진행
var stones = [];
var current_stone = null;
var current_team = 0;
var stones_thrown = 0;
var MAX_STONES = 8;

// 조준
var aim_angle = 0;
var AIM_MIN = -14;
var AIM_MAX = 14;

// 파워
var power = 30;
var POWER_MIN = 30;
var POWER_MAX = 100;
// 100% 파워가 무스윕으로 노란색 버튼에 정확히 도달하도록 보정
// 거리 = power * POWER_MULT * 125 (마찰 0.992의 등비급수 합)
// 100 * 0.109 * 125 = 1362.5 ≈ HOUSE_X - THROW_X = 1360
var POWER_MULT = 0.109;
var power_dir = 1;
var power_animating = false;

// 스윕
var sweep_count = 0;
var sweep_dir_x = 1;
var sweep_dir_y = 0;
var sweep_anim_frame = 0;
var SWEEP_FRICTION = 0.996;
var SWEEP_BOOST_INC = 10;
var SWEEP_BOOST_MAX = 45;
var SWEEP_NUDGE = 0.025;
// 돌 한 번 던질 때 쓸 수 있는 스윕 에너지 총량 (프레임 단위)
// 다 쓰면 더 이상 마찰 감소나 가속이 적용되지 않음
var SWEEP_ENERGY_MAX = 260;

// 빗자루 기하 (실제 컬링 자세)
var BROOM_ANGLE = Math.PI / 4;       // 진행 방향과 45도
var BROOM_LEN = 122;
var BRUSH_AHEAD = STONE_RADIUS + 12;

// 점수
var score_red = 0;
var score_blue = 0;
var last_round_winner = -1;
var last_round_score = 0;

// 타이틀 프리뷰 — 실제 충돌 물리 시뮬레이션
var title_preview_stones = [];
var title_preview_throw_timer = 0;
var title_preview_reset_timer = 0;
var TITLE_PREVIEW_MAX = 6;
var TITLE_PREVIEW_THROW_INTERVAL = 70;
var TITLE_PREVIEW_RESET_DELAY = 150;
var TITLE_PREVIEW_STONE_R = 13;

// 메뉴 / 전환
var menu_selection = 0;
var paused_from_state = null;
var transition_timer = 0;
var TRANSITION_LOCK_FRAMES = 30;
var TRANSITION_AI_DELAY = 90;

// 메뉴 항목
var title_items = ["Start Game", "Settings", "Exit"];
var mode_items = ["vs AI", "vs Partner", "Back"];
var pause_items = ["Resume", "Settings", "Select Mode", "Home"];
var gameover_items = ["Play Again", "Select Mode", "Home"];
var sound_settings_items = ["BGM", "SFX", "Back"];
var sound_settings_parent = "title";  // "title" 또는 "paused"
var exit_confirm_items = ["Yes", "No"];

// ===== 초기화 / 루프 =====

function init()
{
    canvas = document.getElementById("game_canvas");
    ctx = canvas.getContext("2d");
    init_input();
    init_audio();
    raf_id = requestAnimationFrame(loop);
}

function loop()
{
    raf_id = requestAnimationFrame(loop);

    // 광고 재생 중에는 루프를 완전히 멈춰 광고 비디오가 끊기지 않게 한다
    if (typeof GDSDK !== "undefined" && GDSDK.adPlaying)
    {
        cancelAnimationFrame(raf_id);
        raf_id = 0;
        return;
    }

    update();
    render();
}

// ===== 매 프레임 갱신 =====

// 타이틀 프리뷰 물리 시뮬레이션 (실제 충돌, 마찰)
function update_title_preview()
{
    if (game_state !== "title")
    {
        return;
    }

    // 프리뷰 영역 좌표 (render_title_preview 와 동일)
    var pv_x = canvas.width / 2 - 550;
    var pv_y = 310;
    var pv_w = 1100;
    var pv_h = 160;
    var rink_left = pv_x + 35;
    var rink_right = pv_x + pv_w - 5;
    var rink_top = pv_y + 15;
    var rink_bot = pv_y + pv_h - 15;
    var hs_x = pv_x + pv_w * 0.84;
    var hs_y = pv_y + pv_h / 2;

    title_preview_throw_timer = title_preview_throw_timer + 1;

    // 일정 간격으로 새 스톤 던지기 (최대 개수까지)
    if (title_preview_stones.length < TITLE_PREVIEW_MAX &&
        title_preview_throw_timer >= TITLE_PREVIEW_THROW_INTERVAL)
    {
        title_preview_throw_timer = 0;
        var team = title_preview_stones.length % 2;
        // 하우스 부근을 향해 살짝 랜덤 각도
        var aim_x = hs_x + (Math.random() - 0.5) * 24;
        var aim_y = hs_y + (Math.random() - 0.5) * 36;
        var start_y = pv_y + pv_h / 2 + (Math.random() - 0.5) * 6;
        var dx_aim = aim_x - rink_left;
        var dy_aim = aim_y - start_y;
        // 충분히 멀리 가도록 초기 속도
        var vx_init = 10.5 + Math.random() * 1.2;
        var vy_init = (dy_aim / dx_aim) * vx_init;

        title_preview_stones.push({
            x: rink_left,
            y: start_y,
            vx: vx_init,
            vy: vy_init,
            team: team,
            moving: true,
            out: false
        });
    }

    // 물리 업데이트
    var sr = TITLE_PREVIEW_STONE_R;
    for (var i = 0; i < title_preview_stones.length; i++)
    {
        var s = title_preview_stones[i];
        if (!s.moving || s.out)
        {
            continue;
        }
        s.x = s.x + s.vx;
        s.y = s.y + s.vy;
        s.vx = s.vx * 0.988;
        s.vy = s.vy * 0.988;
        var sp = Math.sqrt(s.vx * s.vx + s.vy * s.vy);
        if (sp < 0.04)
        {
            s.vx = 0;
            s.vy = 0;
            s.moving = false;
        }
        // 빙판 밖
        if (s.x > rink_right + sr || s.y < rink_top - sr || s.y > rink_bot + sr)
        {
            s.out = true;
            s.moving = false;
        }
    }

    // 충돌 처리 (인게임 collide_stones 와 동일한 원리)
    var min_dist = sr * 2;
    for (var ai = 0; ai < title_preview_stones.length; ai++)
    {
        var a = title_preview_stones[ai];
        if (a.out)
        {
            continue;
        }
        for (var bi = ai + 1; bi < title_preview_stones.length; bi++)
        {
            var b = title_preview_stones[bi];
            if (b.out)
            {
                continue;
            }
            var ddx = b.x - a.x;
            var ddy = b.y - a.y;
            var dist = Math.sqrt(ddx * ddx + ddy * ddy);
            if (dist >= min_dist || dist <= 0)
            {
                continue;
            }
            var nx = ddx / dist;
            var ny = ddy / dist;
            var overlap = min_dist - dist;
            a.x = a.x - nx * overlap * 0.5;
            a.y = a.y - ny * overlap * 0.5;
            b.x = b.x + nx * overlap * 0.5;
            b.y = b.y + ny * overlap * 0.5;
            var rvx = b.vx - a.vx;
            var rvy = b.vy - a.vy;
            var rel = rvx * nx + rvy * ny;
            if (rel >= 0)
            {
                continue;
            }
            var imp = rel * 0.94;
            a.vx = a.vx + imp * nx;
            a.vy = a.vy + imp * ny;
            b.vx = b.vx - imp * nx;
            b.vy = b.vy - imp * ny;
            a.moving = true;
            b.moving = true;
        }
    }

    // 라운드 완료 체크 — 모든 스톤 정지 후 일정 시간 지나면 리셋
    var all_stopped = true;
    for (var k = 0; k < title_preview_stones.length; k++)
    {
        if (title_preview_stones[k].moving && !title_preview_stones[k].out)
        {
            all_stopped = false;
            break;
        }
    }
    if (title_preview_stones.length >= TITLE_PREVIEW_MAX && all_stopped)
    {
        title_preview_reset_timer = title_preview_reset_timer + 1;
        if (title_preview_reset_timer > TITLE_PREVIEW_RESET_DELAY)
        {
            title_preview_stones = [];
            title_preview_reset_timer = 0;
            title_preview_throw_timer = 0;
        }
    }
    else
    {
        title_preview_reset_timer = 0;
    }
}

function update()
{
    sweep_anim_frame = sweep_anim_frame + 1;
    update_title_preview();

    if (game_state === "turn_transition")
    {
        transition_timer = transition_timer + 1;
        // AI 턴이면 자동으로 던지기
        if (game_mode === "ai" && current_team === 1 && transition_timer === TRANSITION_AI_DELAY)
        {
            ai_take_turn();
        }
    }
    else if (game_state === "game_over")
    {
        transition_timer = transition_timer + 1;
    }
    else if (game_state === "power" && power_animating)
    {
        power = power + power_dir * 1.6;
        if (power >= POWER_MAX)
        {
            power = POWER_MAX;
            power_dir = -1;
        }
        if (power <= POWER_MIN)
        {
            power = POWER_MIN;
            power_dir = 1;
        }
    }
    else if (game_state === "throwing")
    {
        // AI 가 던진 돌이면 자동으로 스윕 판단
        if (game_mode === "ai" && current_stone && current_stone.team === 1)
        {
            ai_update_sweep();
        }
        update_stones();
        if (stones_at_rest())
        {
            end_throw();
        }
    }
}

// AI 스윕 의사결정 — 예상 정지 위치 기준으로 부족하면 앞으로 스윕
function ai_update_sweep()
{
    if (!current_stone || !current_stone.moving)
    {
        return;
    }
    var s = current_stone;

    // 매우 느리면 의미 없음
    var sp_x = s.vx;
    if (sp_x < 0.1)
    {
        return;
    }

    // 이미 부스트 충분히 남으면 새 결정 안 함
    if (s.sweep_boost && s.sweep_boost > 12)
    {
        return;
    }

    // 예상 정지 위치 (마찰 0.992 기준 등비급수: 1/(1-0.992) = 125)
    var predicted_x = s.x + s_x_to_stop(s.vx);
    var target = HOUSE_X;
    var diff = target - predicted_x;

    if (diff > 80)
    {
        // 많이 짧음 — 적극 스윕
        ai_apply_sweep(s, 14, SWEEP_NUDGE * 0.9);
    }
    else if (diff > 20)
    {
        // 살짝 짧음 — 가끔 부스트
        if (Math.random() < 0.18)
        {
            ai_apply_sweep(s, 8, SWEEP_NUDGE * 0.5);
        }
    }
    // 충분히 갈 거면 안 스윕
}

// 등비급수 합 — 마찰 0.992 기준 추가 이동 거리 추정
function s_x_to_stop(vx)
{
    return vx * 125;
}

// AI 스윕 적용 — 사람과 동일한 에너지 한도 따름
function ai_apply_sweep(s, boost_amount, nudge)
{
    sweep_dir_x = 1;
    sweep_dir_y = 0;
    if (try_sweep(s, boost_amount, nudge))
    {
        sweep_count = sweep_count + 1;
        sfx_play_sweep();
    }
}

// 현재 턴이 사람인지 판별 (AI 모드에서 블루는 AI)
function is_current_human()
{
    if (game_mode === "partner")
    {
        return true;
    }
    return current_team === 0;
}

// ===== 입력 라우팅 =====

function handle_press(code)
{
    // 첫 입력 시 오디오 컨텍스트 깨우고 BGM 시작
    audio_unlock_and_start_bgm();

    // 일시정지 토글 — 다양한 TV / PC 키 지원
    if (is_pause_key(code))
    {
        if (game_state === "aiming" || game_state === "power" ||
            game_state === "throwing" || game_state === "turn_transition")
        {
            paused_from_state = game_state;
            game_state = "paused";
            menu_selection = 0;
            sfx_play_blip();
            return;
        }
        if (game_state === "paused")
        {
            game_state = paused_from_state;
            paused_from_state = null;
            sfx_play_blip();
            return;
        }
        // Sound 서브메뉴에서 ESC / Back 은 부모 메뉴로 복귀
        if (game_state === "sound_settings")
        {
            game_state = sound_settings_parent;
            menu_selection = 1;
            sfx_play_back();
            return;
        }
        // Exit 확인 팝업에서 ESC / Back 은 취소 (= No)
        if (game_state === "exit_confirm")
        {
            game_state = "title";
            menu_selection = 2;
            sfx_play_back();
            return;
        }
    }

    if (game_state === "title")
    {
        handle_menu_input(code, title_items, on_title_select);
    }
    else if (game_state === "select_mode")
    {
        handle_menu_input(code, mode_items, on_select_mode_select);
    }
    else if (game_state === "turn_transition")
    {
        handle_turn_transition_input(code);
    }
    else if (game_state === "aiming")
    {
        handle_aiming_input(code);
    }
    else if (game_state === "power")
    {
        handle_power_input(code);
    }
    else if (game_state === "throwing")
    {
        handle_throwing_input(code);
    }
    else if (game_state === "paused")
    {
        handle_menu_input(code, pause_items, on_pause_select);
    }
    else if (game_state === "sound_settings")
    {
        handle_menu_input(code, sound_settings_items, on_sound_settings_select);
    }
    else if (game_state === "exit_confirm")
    {
        handle_menu_input(code, exit_confirm_items, on_exit_confirm_select);
    }
    else if (game_state === "game_over")
    {
        if (transition_timer < TRANSITION_LOCK_FRAMES)
        {
            return;
        }
        handle_menu_input(code, gameover_items, on_gameover_select);
    }
    else if (game_state === "exit_screen")
    {
        if (code === KEY_OK)
        {
            go_to_title();
        }
    }
}

// 메뉴 공통 입력 처리
function handle_menu_input(code, items, on_select)
{
    if (code === KEY_UP || code === KEY_LEFT)
    {
        menu_selection = (menu_selection - 1 + items.length) % items.length;
        sfx_play_blip();
    }
    else if (code === KEY_DOWN || code === KEY_RIGHT)
    {
        menu_selection = (menu_selection + 1) % items.length;
        sfx_play_blip();
    }
    else if (code === KEY_OK || code === KEY_SPACE)
    {
        sfx_play_confirm();
        on_select(menu_selection);
    }
}

function on_title_select(idx)
{
    if (idx === 0)
    {
        go_to_select_mode();
    }
    else if (idx === 1)
    {
        sound_settings_parent = "title";
        game_state = "sound_settings";
        menu_selection = 0;
    }
    else if (idx === 2)
    {
        // Exit 확인 팝업 — 기본 선택은 No (실수 종료 방지)
        game_state = "exit_confirm";
        menu_selection = 1;
    }
}

// Exit 확인 팝업 선택 처리
function on_exit_confirm_select(idx)
{
    if (idx === 0)
    {
        // Yes — 실제 게임 종료 (TV / 브라우저), 불가 시 종료 화면으로 폴백
        actually_exit_game();
    }
    else
    {
        // No — 타이틀로 돌아가서 Exit 항목에 커서 유지
        game_state = "title";
        menu_selection = 2;
        sfx_play_back();
    }
}

// 실제 종료 시도 — Tizen / webOS 면 앱 종료, 아니면 종료 화면
function actually_exit_game()
{
    try
    {
        if (window.tizen && window.tizen.application)
        {
            window.tizen.application.getCurrentApplication().exit();
            return;
        }
    }
    catch (e)
    {
        // 무시
    }
    try
    {
        if (window.webOS && window.webOS.platformBack)
        {
            window.webOS.platformBack();
            return;
        }
    }
    catch (e)
    {
        // 무시
    }
    try
    {
        window.close();
    }
    catch (e)
    {
        // 무시
    }
    // 종료 못하면 인사 화면으로
    game_state = "exit_screen";
}

function on_select_mode_select(idx)
{
    if (idx === 0)
    {
        start_game_with_ad("ai");
    }
    else if (idx === 1)
    {
        start_game_with_ad("partner");
    }
    else if (idx === 2)
    {
        go_to_title();
    }
}

function on_pause_select(idx)
{
    if (idx === 0)
    {
        game_state = paused_from_state;
        paused_from_state = null;
    }
    else if (idx === 1)
    {
        sound_settings_parent = "paused";
        game_state = "sound_settings";
        menu_selection = 0;
    }
    else if (idx === 2)
    {
        go_to_select_mode();
    }
    else if (idx === 3)
    {
        go_to_title();
    }
}

// Settings 서브메뉴 선택 (BGM / SFX / Back)
function on_sound_settings_select(idx)
{
    if (idx === 0)
    {
        bgm_on = !bgm_on;
        audio_set_bgm_mute(!bgm_on);
    }
    else if (idx === 1)
    {
        sfx_on = !sfx_on;
        audio_set_sfx_mute(!sfx_on);
    }
    else if (idx === 2)
    {
        game_state = sound_settings_parent;
        menu_selection = 1;
        sfx_play_back();
    }
}

function on_gameover_select(idx)
{
    if (idx === 0)
    {
        start_game_with_ad(game_mode);
    }
    else if (idx === 1)
    {
        go_to_select_mode();
    }
    else if (idx === 2)
    {
        go_to_title();
    }
}

function handle_turn_transition_input(code)
{
    // AI 턴은 자동 진행 — 입력 무시
    if (game_mode === "ai" && current_team === 1)
    {
        return;
    }
    // 일정 시간 잠금
    if (transition_timer < TRANSITION_LOCK_FRAMES)
    {
        return;
    }
    if (code === KEY_OK || code === KEY_SPACE)
    {
        game_state = "aiming";
    }
}

function handle_aiming_input(code)
{
    if (code === KEY_LEFT || code === KEY_UP)
    {
        aim_angle = Math.max(AIM_MIN, aim_angle - 1);
    }
    else if (code === KEY_RIGHT || code === KEY_DOWN)
    {
        aim_angle = Math.min(AIM_MAX, aim_angle + 1);
    }
    else if (code === KEY_OK)
    {
        game_state = "power";
        power = POWER_MIN;
        power_dir = 1;
        power_animating = true;
    }
}

function handle_power_input(code)
{
    if (code === KEY_OK)
    {
        power_animating = false;
        throw_stone();
    }
}

function handle_throwing_input(code)
{
    // AI 가 던진 돌이면 사람이 스윕 못함
    if (current_stone && !is_throw_human(current_stone))
    {
        return;
    }
    if (code === KEY_LEFT)
    {
        sweep_dir_x = -1;
        sweep_dir_y = 0;
    }
    else if (code === KEY_RIGHT)
    {
        sweep_dir_x = 1;
        sweep_dir_y = 0;
    }
    else if (code === KEY_UP)
    {
        sweep_dir_x = 0;
        sweep_dir_y = -1;
    }
    else if (code === KEY_DOWN)
    {
        sweep_dir_x = 0;
        sweep_dir_y = 1;
    }
    else if (code === KEY_OK)
    {
        sweep_count = sweep_count + 1;
        if (try_sweep(current_stone, SWEEP_BOOST_INC, SWEEP_NUDGE))
        {
            sfx_play_sweep();
        }
    }
}

// 스윕 시도 — 에너지가 남았을 때만 부스트 + 가속도 적용
// 부스트가 이미 최대치면 에너지를 소비하지 않음 (OK 연타 시 에너지 낭비 방지)
function try_sweep(s, boost_amount, nudge_amount)
{
    if (!s || !s.moving)
    {
        return false;
    }
    var energy = s.sweep_energy || 0;
    if (energy <= 0)
    {
        return false;
    }

    var cur = s.sweep_boost || 0;
    var room = SWEEP_BOOST_MAX - cur;
    if (room <= 0)
    {
        // 부스트가 이미 가득 — 에너지 소비 없이 종료
        return false;
    }

    var consume = Math.min(boost_amount, room, energy);
    s.sweep_boost = cur + consume;
    s.sweep_energy = energy - consume;

    s.vx = s.vx + sweep_dir_x * nudge_amount;
    s.vy = s.vy + sweep_dir_y * nudge_amount;
    return true;
}

// 던진 돌이 사람이 던진 것인지 (AI 모드 기준)
function is_throw_human(stone)
{
    if (game_mode === "partner")
    {
        return true;
    }
    return stone.team === 0;
}

// ===== 게임 액션 =====

function start_game(mode)
{
    game_mode = mode;
    reset_game();
    game_state = "turn_transition";
    transition_timer = 0;
    menu_selection = 0;
}

// 모드에 맞는 광고를 먼저 보여준 뒤 게임을 시작한다
// vs AI = 일반(interstitial) 광고, vs Partner = 보상형(rewarded) 광고
function start_game_with_ad(mode)
{
    if (typeof GDSDK === "undefined")
    {
        start_game(mode);
        return;
    }

    if (mode === "ai")
    {
        GDSDK.showAd(function()
        {
            start_game(mode);
        });
    }
    else
    {
        GDSDK.showRewarded(
            function() { start_game(mode); },
            function() { start_game(mode); }
        );
    }
}

function reset_game()
{
    stones = [];
    current_stone = null;
    current_team = 0;
    stones_thrown = 0;
    aim_angle = 0;
    power = POWER_MIN;
    sweep_count = 0;
    sweep_dir_x = 1;
    sweep_dir_y = 0;
    score_red = 0;
    score_blue = 0;
    last_round_winner = -1;
    last_round_score = 0;
    transition_timer = 0;
}

function go_to_title()
{
    game_state = "title";
    menu_selection = 0;
    paused_from_state = null;
}

function go_to_select_mode()
{
    game_state = "select_mode";
    menu_selection = 0;
    paused_from_state = null;
}

// AI 가 자동으로 한 돌 던지기
function ai_take_turn()
{
    // 단순 전략: 직선 + 약간의 노이즈, 적정 파워
    var target_angle = (Math.random() - 0.5) * 5;
    aim_angle = Math.max(AIM_MIN, Math.min(AIM_MAX, target_angle));

    // 가끔 가드 / 강타 등 변형 (낮은 확률)
    var roll = Math.random();
    if (roll < 0.15)
    {
        // 약한 가드 던지기
        power = 48 + Math.random() * 10;
    }
    else if (roll < 0.25)
    {
        // 강타
        power = 82 + Math.random() * 12;
    }
    else
    {
        // 표준 — 70% 부근
        power = 64 + Math.random() * 12;
    }

    throw_stone();
}

// 돌 던지기
function throw_stone()
{
    var rad = aim_angle * Math.PI / 180;
    var speed = power * POWER_MULT;
    var vx = Math.cos(rad) * speed;
    var vy = Math.sin(rad) * speed;

    current_stone =
    {
        x: THROW_X,
        y: THROW_Y,
        vx: vx,
        vy: vy,
        team: current_team,
        moving: true,
        sweep_boost: 0,
        sweep_energy: SWEEP_ENERGY_MAX,
        out: false
    };

    stones.push(current_stone);
    sweep_count = 0;
    sweep_dir_x = 1;
    sweep_dir_y = 0;
    game_state = "throwing";
    sfx_play_throw();
}

// 돌 물리
function update_stones()
{
    var i, j;
    for (i = 0; i < stones.length; i++)
    {
        var s = stones[i];
        if (!s.moving || s.out)
        {
            continue;
        }
        s.x = s.x + s.vx;
        s.y = s.y + s.vy;

        var friction = 0.992;
        if (s.sweep_boost && s.sweep_boost > 0)
        {
            friction = SWEEP_FRICTION;
            s.sweep_boost = s.sweep_boost - 1;
        }
        s.vx = s.vx * friction;
        s.vy = s.vy * friction;

        var sp = Math.sqrt(s.vx * s.vx + s.vy * s.vy);
        if (sp < 0.06)
        {
            s.vx = 0;
            s.vy = 0;
            s.moving = false;
        }

        if (s.x < SHEET_X - 40 || s.x > SHEET_X + SHEET_WIDTH + 40 ||
            s.y < SHEET_Y - 40 || s.y > SHEET_Y + SHEET_HEIGHT + 40)
        {
            s.moving = false;
            s.out = true;
        }
    }
    for (i = 0; i < stones.length; i++)
    {
        if (stones[i].out)
        {
            continue;
        }
        for (j = i + 1; j < stones.length; j++)
        {
            if (stones[j].out)
            {
                continue;
            }
            collide_stones(stones[i], stones[j]);
        }
    }
}

function collide_stones(a, b)
{
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var min_dist = STONE_RADIUS * 2;
    if (dist >= min_dist || dist <= 0)
    {
        return;
    }
    var nx = dx / dist;
    var ny = dy / dist;
    var overlap = min_dist - dist;
    a.x = a.x - nx * overlap * 0.5;
    a.y = a.y - ny * overlap * 0.5;
    b.x = b.x + nx * overlap * 0.5;
    b.y = b.y + ny * overlap * 0.5;

    var rvx = b.vx - a.vx;
    var rvy = b.vy - a.vy;
    var rel = rvx * nx + rvy * ny;
    if (rel >= 0)
    {
        return;
    }
    var impulse = rel * 0.96;
    a.vx = a.vx + impulse * nx;
    a.vy = a.vy + impulse * ny;
    b.vx = b.vx - impulse * nx;
    b.vy = b.vy - impulse * ny;
    a.moving = true;
    b.moving = true;

    // 임팩트가 어느 정도면 충돌 사운드
    if (Math.abs(rel) > 0.8)
    {
        sfx_play_collision();
    }
}

function stones_at_rest()
{
    for (var i = 0; i < stones.length; i++)
    {
        if (stones[i].moving)
        {
            return false;
        }
    }
    return true;
}

// 한 번의 던지기 종료
function end_throw()
{
    var alive = [];
    for (var i = 0; i < stones.length; i++)
    {
        if (!stones[i].out)
        {
            alive.push(stones[i]);
        }
    }
    stones = alive;

    stones_thrown = stones_thrown + 1;
    current_team = 1 - current_team;

    if (stones_thrown >= MAX_STONES)
    {
        calculate_score();
        game_state = "game_over";
        menu_selection = 0;
        transition_timer = 0;
        if (last_round_score > 0)
        {
            sfx_play_score();
        }
    }
    else
    {
        game_state = "turn_transition";
        transition_timer = 0;
        aim_angle = 0;
        current_stone = null;
    }
}

function calculate_score()
{
    var house_max = HOUSE_RADII[0] + STONE_RADIUS;
    var entries = [];
    for (var i = 0; i < stones.length; i++)
    {
        var s = stones[i];
        var dx = s.x - HOUSE_X;
        var dy = s.y - HOUSE_Y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d <= house_max)
        {
            entries.push({ team: s.team, dist: d });
        }
    }
    entries.sort(function(a, b)
    {
        return a.dist - b.dist;
    });
    if (entries.length === 0)
    {
        last_round_winner = -1;
        last_round_score = 0;
        return;
    }
    var winner = entries[0].team;
    var pts = 0;
    for (var k = 0; k < entries.length; k++)
    {
        if (entries[k].team === winner)
        {
            pts = pts + 1;
        }
        else
        {
            break;
        }
    }
    last_round_winner = winner;
    last_round_score = pts;
    if (winner === 0)
    {
        score_red = score_red + pts;
    }
    else
    {
        score_blue = score_blue + pts;
    }
}

// ===== 렌더링 =====

function render()
{
    if (game_state === "title")
    {
        render_title_screen();
    }
    else if (game_state === "select_mode")
    {
        render_select_mode_screen();
    }
    else if (game_state === "sound_settings")
    {
        render_sound_settings_screen();
    }
    else if (game_state === "exit_confirm")
    {
        render_exit_confirm_screen();
    }
    else if (game_state === "exit_screen")
    {
        render_exit_screen();
    }
    else
    {
        // 게임 진행 / 일시정지 / 턴전환 / 게임오버 — 공통 씬
        render_game_scene();

        if (game_state === "turn_transition")
        {
            render_turn_transition();
        }
        else if (game_state === "paused")
        {
            render_paused();
        }
        else if (game_state === "game_over")
        {
            render_game_over();
        }
    }

    // 모든 화면 위에 입력 버튼 (D-pad / OK / Pause) 렌더
    render_buttons_for_state();
}

// 빙판 + 돌 + UI 공통 씬
function render_game_scene()
{
    // 정적 씬(배경 + 빙판 + 하우스)은 1회만 그려 캐시, 이후엔 이미지 복사
    if (!game_scene_cache)
    {
        game_scene_cache = build_layer_cache(function()
        {
            draw_modern_bg();
            render_sheet();
            render_house();
        });
    }
    ctx.drawImage(game_scene_cache, 0, 0);

    render_stones();
    render_ui();

    if (game_state === "aiming")
    {
        render_aim();
    }
    else if (game_state === "power")
    {
        render_power();
    }
    else if (game_state === "throwing")
    {
        render_sweep_prompt();
    }
}

// ===== 빙판 / 하우스 / UI =====

function render_sheet()
{
    // 외부 프레임 — 얇고 깔끔한 흰색 베젤
    var frame_pad = 12;
    var fx = SHEET_X - frame_pad;
    var fy = SHEET_Y - frame_pad;
    var fw = SHEET_WIDTH + 2 * frame_pad;
    var fh = SHEET_HEIGHT + 2 * frame_pad;

    // 외곽 드롭 섀도우
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;

    // 프레임 본체 — 차분한 흰색/아이스 블루
    var frame_grad = ctx.createLinearGradient(0, fy, 0, fy + fh);
    frame_grad.addColorStop(0, "#e8eef4");
    frame_grad.addColorStop(0.5, "#c8d2db");
    frame_grad.addColorStop(1, "#9fafbd");
    fill_round_rect(fx, fy, fw, fh, 18, frame_grad);
    ctx.restore();

    // 프레임 외곽 시안 글로우 (얇게)
    stroke_round_rect(fx, fy, fw, fh, 18, "rgba(140, 210, 255, 0.6)", 1.5);

    // 프레임 상단 메탈 광택
    ctx.save();
    round_rect_path(fx, fy, fw, fh, 18);
    ctx.clip();
    var frame_hi = ctx.createLinearGradient(0, fy, 0, fy + 10);
    frame_hi.addColorStop(0, "rgba(255, 255, 255, 0.8)");
    frame_hi.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = frame_hi;
    ctx.fillRect(fx, fy, fw, 10);

    var frame_lo = ctx.createLinearGradient(0, fy + fh - 10, 0, fy + fh);
    frame_lo.addColorStop(0, "rgba(0, 0, 0, 0)");
    frame_lo.addColorStop(1, "rgba(0, 0, 0, 0.22)");
    ctx.fillStyle = frame_lo;
    ctx.fillRect(fx, fy + fh - 10, fw, 10);
    ctx.restore();

    // 빙판 본체 — 세로 그라데이션
    ctx.save();
    round_rect_path(SHEET_X, SHEET_Y, SHEET_WIDTH, SHEET_HEIGHT, 14);
    ctx.clip();

    var ice_grad = ctx.createLinearGradient(0, SHEET_Y, 0, SHEET_Y + SHEET_HEIGHT);
    ice_grad.addColorStop(0, COLORS.ice_top);
    ice_grad.addColorStop(0.5, COLORS.ice_mid);
    ice_grad.addColorStop(1, COLORS.ice_bot);
    ctx.fillStyle = ice_grad;
    ctx.fillRect(SHEET_X, SHEET_Y, SHEET_WIDTH, SHEET_HEIGHT);

    // 얼음 결 (옅은 가로 선)
    ctx.strokeStyle = COLORS.ice_line_soft;
    ctx.lineWidth = 1;
    for (var i = 0; i < 5; i++)
    {
        var ly = SHEET_Y + 40 + i * (SHEET_HEIGHT / 5);
        ctx.beginPath();
        ctx.moveTo(SHEET_X, ly);
        ctx.lineTo(SHEET_X + SHEET_WIDTH, ly);
        ctx.stroke();
    }

    // 얼음 표면 노이즈 (펩블 텍스처 — 의사 난수로 매 프레임 동일)
    var seed = 13579;
    for (var n = 0; n < 720; n++)
    {
        seed = (seed * 9301 + 49297) % 233280;
        var rx = SHEET_X + (seed / 233280) * SHEET_WIDTH;
        seed = (seed * 9301 + 49297) % 233280;
        var ry = SHEET_Y + (seed / 233280) * SHEET_HEIGHT;
        seed = (seed * 9301 + 49297) % 233280;
        var rr = 0.6 + (seed / 233280) * 2.2;
        seed = (seed * 9301 + 49297) % 233280;
        var ra = 0.08 + (seed / 233280) * 0.18;
        ctx.fillStyle = "rgba(255, 255, 255, " + ra + ")";
        ctx.beginPath();
        ctx.arc(rx, ry, rr, 0, Math.PI * 2);
        ctx.fill();
    }
    // 옅은 어두운 점 (얼음 흠집)
    seed = 24680;
    for (var m = 0; m < 180; m++)
    {
        seed = (seed * 9301 + 49297) % 233280;
        var dx = SHEET_X + (seed / 233280) * SHEET_WIDTH;
        seed = (seed * 9301 + 49297) % 233280;
        var dy = SHEET_Y + (seed / 233280) * SHEET_HEIGHT;
        seed = (seed * 9301 + 49297) % 233280;
        var dr = 0.5 + (seed / 233280) * 1.4;
        ctx.fillStyle = "rgba(100, 125, 145, 0.12)";
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fill();
    }
    // 더 큰 미세 줄무늬 (얼음 결 — 가로 방향 미세 스크래치)
    seed = 31415;
    for (var sk = 0; sk < 40; sk++)
    {
        seed = (seed * 9301 + 49297) % 233280;
        var sx = SHEET_X + (seed / 233280) * SHEET_WIDTH;
        seed = (seed * 9301 + 49297) % 233280;
        var sy = SHEET_Y + (seed / 233280) * SHEET_HEIGHT;
        seed = (seed * 9301 + 49297) % 233280;
        var sl = 10 + (seed / 233280) * 30;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + sl, sy);
        ctx.stroke();
    }

    // 상단 반사 광택
    var glint = ctx.createLinearGradient(0, SHEET_Y, 0, SHEET_Y + SHEET_HEIGHT * 0.35);
    glint.addColorStop(0, "rgba(255, 255, 255, 0.40)");
    glint.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = glint;
    ctx.fillRect(SHEET_X, SHEET_Y, SHEET_WIDTH, SHEET_HEIGHT * 0.35);

    // 센터 라인
    ctx.strokeStyle = COLORS.ice_line_soft;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(SHEET_X, HOUSE_Y);
    ctx.lineTo(SHEET_X + SHEET_WIDTH, HOUSE_Y);
    ctx.stroke();

    // 호그 라인
    ctx.strokeStyle = COLORS.hog_line;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(HOG_LINE_X, SHEET_Y);
    ctx.lineTo(HOG_LINE_X, SHEET_Y + SHEET_HEIGHT);
    ctx.stroke();

    // 티 라인
    ctx.strokeStyle = "rgba(80, 100, 115, 0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(HOUSE_X, SHEET_Y);
    ctx.lineTo(HOUSE_X, SHEET_Y + SHEET_HEIGHT);
    ctx.stroke();

    ctx.restore();

    // 외곽 라운드 테두리
    stroke_round_rect(SHEET_X, SHEET_Y, SHEET_WIDTH, SHEET_HEIGHT, 14, COLORS.ice_edge, 3);
}

function render_house()
{
    // 각 링 색상 (강한 채도 — 캐주얼 게임 룩)
    var ring_pairs =
    [
        ["#2f8fe6", "#0f4fa8"],   // 12-foot (blue) — 더 강한 코발트 블루
        ["#ffffff", "#cdd5dc"],   // 8-foot (white)
        ["#e63749", "#8a1220"],   // 4-foot (red) — 더 강한 빨강
        ["#ffd84a", "#b8801a"]    // button (yellow)
    ];

    // 하우스 전체 부드러운 외부 그림자
    ctx.save();
    ctx.shadowColor = "rgba(0, 30, 60, 0.45)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = ring_pairs[0][1];
    ctx.beginPath();
    ctx.arc(HOUSE_X, HOUSE_Y, HOUSE_RADII[0] + 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    for (var i = 0; i < HOUSE_RADII.length; i++)
    {
        var r = HOUSE_RADII[i];
        var grad = ctx.createRadialGradient(
            HOUSE_X - r * 0.28, HOUSE_Y - r * 0.28, r * 0.04,
            HOUSE_X, HOUSE_Y, r
        );
        grad.addColorStop(0, ring_pairs[i][0]);
        grad.addColorStop(1, ring_pairs[i][1]);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(HOUSE_X, HOUSE_Y, r, 0, Math.PI * 2);
        ctx.fill();

        // 각 링 사이의 부드러운 어두운 외곽선 (구분감 강화)
        if (i < HOUSE_RADII.length - 1)
        {
            ctx.strokeStyle = "rgba(0, 0, 0, 0.10)";
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    }

    // 외곽 어두운 림 (가장 바깥 링)
    ctx.strokeStyle = "rgba(0, 30, 65, 0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(HOUSE_X, HOUSE_Y, HOUSE_RADII[0], 0, Math.PI * 2);
    ctx.stroke();

    // 버튼 중앙 십자선 (조준 표시)
    ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(HOUSE_X - 8, HOUSE_Y);
    ctx.lineTo(HOUSE_X + 8, HOUSE_Y);
    ctx.moveTo(HOUSE_X, HOUSE_Y - 8);
    ctx.lineTo(HOUSE_X, HOUSE_Y + 8);
    ctx.stroke();

    // 중앙 광점
    ctx.fillStyle = "rgba(255, 255, 255, 1.0)";
    ctx.beginPath();
    ctx.arc(HOUSE_X, HOUSE_Y, 3, 0, Math.PI * 2);
    ctx.fill();
}

function render_stones()
{
    for (var i = 0; i < stones.length; i++)
    {
        var s = stones[i];
        if (s.out)
        {
            continue;
        }
        draw_stone(s.x, s.y, s.team);
        if (s.sweep_boost && s.sweep_boost > 0)
        {
            ctx.strokeStyle = COLORS.sweep_glow;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(s.x, s.y, STONE_RADIUS + 8, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
    // 던지는 중인 돌에 빗자루 (AI 턴 포함)
    if (game_state === "throwing" && current_stone && current_stone.moving)
    {
        draw_sweeper(current_stone);
    }
}

// 통합 컬링 스톤 렌더링 — 메인 스톤과 UI 아이콘 모두 이 함수 사용
// 사이즈에 비례해서 자동으로 스케일됨
function draw_stone_render(x, y, r, team)
{
    var paint = team === 0 ? "#e63749" : "#3870d6";
    var paint_lit = team === 0 ? "#ff9aa5" : "#88aeff";
    var paint_drk = team === 0 ? "#6a0e1c" : "#0a1a5c";

    var rock_lit = "#d2d6dc";
    var rock_mid = "#8a8f96";
    var rock_drk = "#3e4147";
    var rock_edg = "#16181c";

    var chrome_hi = "#ffffff";
    var chrome_lit = "#e8ebef";
    var chrome_mid = "#a4a8b0";
    var chrome_drk = "#3c4046";

    // 드롭 섀도우 (사이즈 비례)
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = r * 0.65;
    ctx.shadowOffsetX = r * 0.11;
    ctx.shadowOffsetY = r * 0.22;
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.arc(x, y, r * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // LAYER 1: 그래나이트 외곽
    var rock_grad = ctx.createRadialGradient(
        x - r * 0.3, y - r * 0.3, r * 0.1,
        x, y, r * 1.1
    );
    rock_grad.addColorStop(0, rock_lit);
    rock_grad.addColorStop(0.4, rock_mid);
    rock_grad.addColorStop(0.85, rock_drk);
    rock_grad.addColorStop(1, rock_edg);
    ctx.fillStyle = rock_grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // 화강암 노이즈 (사이즈에 비례한 개수)
    var noise_count = Math.max(18, Math.round(r * r * 0.07));
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    var seed = team === 0 ? 33333 : 44444;
    for (var i = 0; i < noise_count; i++)
    {
        seed = (seed * 9301 + 49297) % 233280;
        var ang = (seed / 233280) * Math.PI * 2;
        seed = (seed * 9301 + 49297) % 233280;
        var rad = r * 0.76 + (seed / 233280) * (r * 0.22);
        var nx = x + Math.cos(ang) * rad;
        var ny = y + Math.sin(ang) * rad;
        seed = (seed * 9301 + 49297) % 233280;
        var nr = r * 0.015 + (seed / 233280) * (r * 0.045);
        seed = (seed * 9301 + 49297) % 233280;
        var is_dark = (seed / 233280) > 0.5;
        ctx.fillStyle = is_dark ? "rgba(0, 0, 0, 0.32)" : "rgba(255, 255, 255, 0.28)";
        ctx.beginPath();
        ctx.arc(nx, ny, nr, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    // 외곽 라인
    ctx.strokeStyle = "rgba(0, 0, 0, 0.65)";
    ctx.lineWidth = Math.max(1, r * 0.045);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    // LAYER 2: 팀 색 페인트 윗면 (얇은 회색 외곽 띠 — top_r = 0.88r)
    var top_r = r * 0.88;
    var top_y = y - r * 0.055;

    var paint_grad = ctx.createRadialGradient(
        x - top_r * 0.36, top_y - top_r * 0.42, top_r * 0.06,
        x, top_y + top_r * 0.18, top_r * 1.05
    );
    paint_grad.addColorStop(0, paint_lit);
    paint_grad.addColorStop(0.55, paint);
    paint_grad.addColorStop(1, paint_drk);
    ctx.fillStyle = paint_grad;
    ctx.beginPath();
    ctx.arc(x, top_y, top_r, 0, Math.PI * 2);
    ctx.fill();

    // 페인트 림 (가장자리 살짝 어둠)
    var paint_rim = ctx.createRadialGradient(x, top_y, top_r * 0.82, x, top_y, top_r);
    paint_rim.addColorStop(0, "rgba(0, 0, 0, 0)");
    paint_rim.addColorStop(1, "rgba(0, 0, 0, 0.38)");
    ctx.fillStyle = paint_rim;
    ctx.beginPath();
    ctx.arc(x, top_y, top_r, 0, Math.PI * 2);
    ctx.fill();

    // 페인트 ↔ 그래나이트 경계 라인
    ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
    ctx.lineWidth = Math.max(0.8, r * 0.04);
    ctx.beginPath();
    ctx.arc(x, top_y, top_r, 0, Math.PI * 2);
    ctx.stroke();

    // 큰 부드러운 반사
    var spec = ctx.createRadialGradient(
        x - top_r * 0.34, top_y - top_r * 0.38, 1,
        x - top_r * 0.34, top_y - top_r * 0.38, top_r * 0.6
    );
    spec.addColorStop(0, "rgba(255, 255, 255, 0.6)");
    spec.addColorStop(0.4, "rgba(255, 255, 255, 0.15)");
    spec.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = spec;
    ctx.beginPath();
    ctx.arc(x, top_y, top_r, 0, Math.PI * 2);
    ctx.fill();

    // 작은 샤프 광점
    ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
    ctx.beginPath();
    ctx.ellipse(x - top_r * 0.42, top_y - top_r * 0.5,
                top_r * 0.15, top_r * 0.07, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // LAYER 3: 크롬 통짜 손잡이 (수직 중앙 정렬)
    var gp_w = r * 0.92;
    var gp_h = r * 0.26;
    var gp_left = x - gp_w * 0.55;
    var gp_right = gp_left + gp_w;
    var gp_top = top_y - gp_h * 0.5;          // 수직 중앙 정렬!
    var gp_btm = gp_top + gp_h;

    // 박힘 자국 (우측 표면)
    ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
    ctx.beginPath();
    ctx.ellipse(gp_right - 4, gp_btm + 1, r * 0.30, r * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();

    // 손잡이 드롭 섀도우
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = r * 0.22;
    ctx.shadowOffsetX = r * 0.08;
    ctx.shadowOffsetY = r * 0.12;

    var gp_grad = ctx.createLinearGradient(0, gp_top, 0, gp_btm);
    gp_grad.addColorStop(0,    chrome_mid);
    gp_grad.addColorStop(0.10, chrome_lit);
    gp_grad.addColorStop(0.22, chrome_hi);
    gp_grad.addColorStop(0.40, chrome_lit);
    gp_grad.addColorStop(0.62, chrome_mid);
    gp_grad.addColorStop(0.88, chrome_drk);
    gp_grad.addColorStop(1,    rock_edg);

    // 비대칭 패스
    ctx.fillStyle = gp_grad;
    ctx.beginPath();
    ctx.moveTo(gp_left + 5, gp_top);
    ctx.bezierCurveTo(
        gp_left + gp_w * 0.3, gp_top - 1,
        gp_left + gp_w * 0.7, gp_top - 0.5,
        gp_right - 4, gp_top + 0.5
    );
    ctx.quadraticCurveTo(gp_right, gp_top + 1, gp_right, gp_top + gp_h * 0.5);
    ctx.quadraticCurveTo(gp_right, gp_btm - 1, gp_right - 4, gp_btm - 0.5);
    ctx.bezierCurveTo(
        gp_left + gp_w * 0.7, gp_btm + 0.5,
        gp_left + gp_w * 0.3, gp_btm + 0.5,
        gp_left + 5, gp_btm
    );
    ctx.quadraticCurveTo(gp_left - 1, gp_btm, gp_left - 1, gp_top + gp_h * 0.5);
    ctx.quadraticCurveTo(gp_left - 1, gp_top, gp_left + 5, gp_top);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 외곽선
    ctx.strokeStyle = "rgba(0, 0, 0, 0.78)";
    ctx.lineWidth = Math.max(0.9, r * 0.04);
    ctx.beginPath();
    ctx.moveTo(gp_left + 5, gp_top);
    ctx.bezierCurveTo(
        gp_left + gp_w * 0.3, gp_top - 1,
        gp_left + gp_w * 0.7, gp_top - 0.5,
        gp_right - 4, gp_top + 0.5
    );
    ctx.quadraticCurveTo(gp_right, gp_top + 1, gp_right, gp_top + gp_h * 0.5);
    ctx.quadraticCurveTo(gp_right, gp_btm - 1, gp_right - 4, gp_btm - 0.5);
    ctx.bezierCurveTo(
        gp_left + gp_w * 0.7, gp_btm + 0.5,
        gp_left + gp_w * 0.3, gp_btm + 0.5,
        gp_left + 5, gp_btm
    );
    ctx.quadraticCurveTo(gp_left - 1, gp_btm, gp_left - 1, gp_top + gp_h * 0.5);
    ctx.quadraticCurveTo(gp_left - 1, gp_top, gp_left + 5, gp_top);
    ctx.closePath();
    ctx.stroke();

    // 반사 라인
    var refl_grad = ctx.createLinearGradient(gp_left, 0, gp_right, 0);
    refl_grad.addColorStop(0, "rgba(255, 255, 255, 0)");
    refl_grad.addColorStop(0.15, "rgba(255, 255, 255, 0.85)");
    refl_grad.addColorStop(0.80, "rgba(255, 255, 255, 0.75)");
    refl_grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = refl_grad;
    ctx.fillRect(gp_left + 2, gp_top + 2, gp_w - 4, Math.max(1, r * 0.05));

    // 좌측 자유 단 광점
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.beginPath();
    ctx.ellipse(gp_left + 1, gp_top + gp_h * 0.4, r * 0.08, gp_h * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // 우측 볼트 자국
    ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
    ctx.beginPath();
    ctx.ellipse(gp_right - 5, gp_top + gp_h * 0.62, r * 0.06, r * 0.04, 0, 0, Math.PI * 2);
    ctx.fill();
}

function draw_stone(x, y, team)
{
    draw_stone_render(x, y, STONE_RADIUS, team);
}

// 빗자루 (실제 컬링 스위핑 자세 — 45도 비스듬, 브러시만 좌우 직선 운동)
function draw_sweeper(s)
{
    // 스윕 방향 단위벡터와 그 수직 단위벡터
    var sweep_a = Math.atan2(sweep_dir_y, sweep_dir_x);
    var fx = Math.cos(sweep_a);
    var fy = Math.sin(sweep_a);
    var perp_x = -fy;
    var perp_y = fx;

    // 브러시 헤드 기본 위치 (돌 앞쪽 빙판에 닿음)
    var bcx = s.x + fx * BRUSH_AHEAD;
    var bcy = s.y + fy * BRUSH_AHEAD;

    // 빗자루 단위벡터: 진행 방향에서 -perp 쪽으로 BROOM_ANGLE 회전
    var cos_a = Math.cos(BROOM_ANGLE);
    var sin_a = Math.sin(BROOM_ANGLE);
    var bu_x = fx * cos_a + fy * sin_a;
    var bu_y = fy * cos_a - fx * sin_a;

    // 손 위치 (스위퍼가 돌 옆에 서 있는 자세)
    var hand_x = bcx - bu_x * BROOM_LEN;
    var hand_y = bcy - bu_y * BROOM_LEN;

    // 흔들림: 부스트 활성일 때만 브러시 헤드가 진행 방향에 수직으로 좌우 운동
    // 안 할 때는 빗자루가 돌을 따라 가만히 떠 있음
    var boost_active = s.sweep_boost > 0;
    var wobble = boost_active ? Math.sin(sweep_anim_frame * 0.75) * 20 : 0;

    var brush_x = bcx + perp_x * wobble;
    var brush_y = bcy + perp_y * wobble;

    // 손→브러시 실제 벡터
    var dx = brush_x - hand_x;
    var dy = brush_y - hand_y;
    var draw_angle = Math.atan2(dy, dx);
    var draw_len = Math.sqrt(dx * dx + dy * dy);

    ctx.save();
    ctx.translate(hand_x, hand_y);
    ctx.rotate(draw_angle);

    // 그립 (고동색 가죽)
    ctx.fillStyle = COLORS.broom_grip;
    ctx.fillRect(0, -7, 22, 14);
    ctx.strokeStyle = COLORS.broom_pad_outline;
    ctx.lineWidth = 2;
    ctx.strokeRect(0, -7, 22, 14);

    // 그립 끝 마감
    ctx.fillStyle = COLORS.broom_pad_outline;
    ctx.fillRect(-4, -5, 4, 10);

    // 손잡이 (검정 카본)
    var shaft_start = 22;
    var shaft_end = draw_len - 24;
    if (shaft_end > shaft_start)
    {
        ctx.fillStyle = COLORS.broom_handle;
        ctx.fillRect(shaft_start, -4, shaft_end - shaft_start, 8);
        ctx.strokeStyle = COLORS.broom_pad_outline;
        ctx.lineWidth = 1;
        ctx.strokeRect(shaft_start, -4, shaft_end - shaft_start, 8);

        // 카본 광택 라인 (살짝 갈색조)
        ctx.strokeStyle = COLORS.broom_handle_hi;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(shaft_start + 2, -1.5);
        ctx.lineTo(shaft_end - 2, -1.5);
        ctx.stroke();
    }

    // 브러시 페룰 (손잡이와 패드 사이 노란 황동 — 굵게)
    var ferrule_grad = ctx.createLinearGradient(0, -10, 0, 10);
    ferrule_grad.addColorStop(0, "#f5d260");
    ferrule_grad.addColorStop(0.5, "#d4a83a");
    ferrule_grad.addColorStop(1, "#a07e1c");
    ctx.fillStyle = ferrule_grad;
    ctx.fillRect(shaft_end - 2, -10, 10, 20);
    ctx.strokeStyle = "#7a5a18";
    ctx.lineWidth = 1;
    ctx.strokeRect(shaft_end - 2, -10, 10, 20);
    // 페룰 광택 라인
    ctx.strokeStyle = "rgba(255, 245, 200, 0.85)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(shaft_end - 1, -8);
    ctx.lineTo(shaft_end - 1, 8);
    ctx.stroke();

    // 브러시 패드 (어두운 고동/검정)
    var pad_start = shaft_end + 8;
    var pad_end = draw_len + 2;
    ctx.fillStyle = boost_active ? COLORS.broom_pad_hot : COLORS.broom_pad;
    ctx.beginPath();
    ctx.moveTo(pad_start, -15);
    ctx.lineTo(pad_end, -19);
    ctx.lineTo(pad_end, 19);
    ctx.lineTo(pad_start, 15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = COLORS.broom_pad_outline;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 패드 천 줄무늬
    ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
    ctx.lineWidth = 1;
    for (var k = -2; k <= 2; k++)
    {
        var ty = k * 6;
        ctx.beginPath();
        ctx.moveTo(pad_start + 1, ty);
        ctx.lineTo(pad_end - 1, ty);
        ctx.stroke();
    }

    // 패드 끝 황금 팁 (커링 브룸 특유의 컬러 — 더 굵게)
    var tip_grad = ctx.createLinearGradient(0, -19, 0, 19);
    tip_grad.addColorStop(0, "#f5d260");
    tip_grad.addColorStop(0.5, "#e8b94c");
    tip_grad.addColorStop(1, "#a07e1c");
    ctx.fillStyle = tip_grad;
    ctx.beginPath();
    ctx.moveTo(pad_end, -19);
    ctx.lineTo(draw_len + 7, -17);
    ctx.lineTo(draw_len + 7, 17);
    ctx.lineTo(pad_end, 19);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#7a5a18";
    ctx.lineWidth = 1;
    ctx.stroke();
    // 팁 광택
    ctx.strokeStyle = "rgba(255, 245, 200, 0.85)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad_end + 1, -16);
    ctx.lineTo(pad_end + 1, 16);
    ctx.stroke();

    ctx.restore();

    // 부스트 중 빙판 반짝임
    if (boost_active)
    {
        for (var i = 0; i < 4; i++)
        {
            var ang = Math.random() * Math.PI * 2;
            var d = Math.random() * 26;
            var sx = brush_x + Math.cos(ang) * d;
            var sy = brush_y + Math.sin(ang) * d;
            ctx.fillStyle = COLORS.sweep_glow;
            ctx.beginPath();
            ctx.arc(sx, sy, 1.4 + Math.random() * 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

// 상단 UI (점수 + 턴) — 글래스 패널
function render_ui()
{
    // === 좌상단 점수 패널 ===
    draw_glass_panel(20, 20, 540, 140, 20);

    // 행별 컬러 틴트 (RED 행은 빨강, BLUE 행은 파랑)
    ctx.save();
    round_rect_path(20, 20, 540, 140, 20);
    ctx.clip();

    var red_tint = ctx.createLinearGradient(20, 25, 540, 25);
    red_tint.addColorStop(0, "rgba(226, 58, 58, 0.32)");
    red_tint.addColorStop(0.5, "rgba(226, 58, 58, 0.12)");
    red_tint.addColorStop(1, "rgba(226, 58, 58, 0)");
    ctx.fillStyle = red_tint;
    ctx.fillRect(20, 25, 540, 60);

    var blue_tint = ctx.createLinearGradient(20, 95, 540, 95);
    blue_tint.addColorStop(0, "rgba(56, 112, 214, 0.32)");
    blue_tint.addColorStop(0.5, "rgba(56, 112, 214, 0.12)");
    blue_tint.addColorStop(1, "rgba(56, 112, 214, 0)");
    ctx.fillStyle = blue_tint;
    ctx.fillRect(20, 90, 540, 60);
    ctx.restore();

    // 행 사이 디바이더
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(40, 90);
    ctx.lineTo(540, 90);
    ctx.stroke();

    // RED 행
    draw_team_chip(60, 55, 18, 0);
    ctx.textAlign = "left";
    ctx.fillStyle = "#ff5e5e";       // 빨간색 팀명
    ctx.font = "bold 32px 'Segoe UI', sans-serif";
    ctx.fillText("RED", 96, 67);
    ctx.fillStyle = "#ffffff";        // 점수는 화이트
    ctx.textAlign = "right";
    ctx.font = "bold 40px 'Segoe UI', sans-serif";
    ctx.fillText(String(score_red), 540, 70);

    // BLUE 행
    draw_team_chip(60, 125, 18, 1);
    ctx.textAlign = "left";
    ctx.fillStyle = "#5aa0ff";        // 파란색 팀명
    ctx.font = "bold 32px 'Segoe UI', sans-serif";
    var blue_label = game_mode === "ai" ? "BLUE (AI)" : "BLUE";
    ctx.fillText(blue_label, 96, 137);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "right";
    ctx.font = "bold 40px 'Segoe UI', sans-serif";
    ctx.fillText(String(score_blue), 540, 140);

    // === 우상단 STONE / TURN 패널 ===
    var tp_x = canvas.width - 560;
    var tp_w = 540;
    var tp_h = 140;
    draw_glass_panel(tp_x, 20, tp_w, tp_h, 20);

    // 가운데 수직 디바이더
    var divider_x = tp_x + tp_w / 2;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.10)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(divider_x, 40);
    ctx.lineTo(divider_x, 140);
    ctx.stroke();

    // STONE 영역 (좌)
    ctx.textAlign = "left";
    ctx.fillStyle = COLORS.text_mute;
    ctx.font = "600 22px 'Segoe UI', sans-serif";
    ctx.fillText("STONE", tp_x + 30, 60);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 48px 'Segoe UI', sans-serif";
    ctx.fillText(Math.min(stones_thrown + 1, MAX_STONES) + " / " + MAX_STONES, tp_x + 30, 116);

    // TURN 영역 (우)
    if (game_state !== "game_over")
    {
        var team_name = current_team === 0 ? "RED" : "BLUE";
        var team_color = current_team === 0 ? "#ff5e5e" : "#5aa0ff";

        ctx.textAlign = "right";
        ctx.fillStyle = COLORS.text_mute;
        ctx.font = "600 22px 'Segoe UI', sans-serif";
        ctx.fillText("TURN", canvas.width - 30, 60);

        // 3D 컬링 스톤 아이콘 (작은 사이즈)
        draw_curling_stone_icon(divider_x + 56, 100, 26, current_team);

        ctx.textAlign = "right";
        ctx.fillStyle = team_color;
        ctx.font = "bold 48px 'Segoe UI', sans-serif";
        ctx.fillText(team_name, canvas.width - 30, 120);
    }
}

// 작은 컬링 스톤 아이콘 (UI 용) — 메인 스톤과 완전 동일한 디자인 사용
function draw_curling_stone_icon(x, y, r, team)
{
    draw_stone_render(x, y, r, team);
}

// 작은 팀 컬러 칩 (점수판/턴판에서 사용)
function draw_team_chip(x, y, r, team)
{
    var base = team === 0 ? COLORS.stone_red : COLORS.stone_blue;
    var light = team === 0 ? "#ff8a8a" : "#84a8ff";
    var dark = team === 0 ? "#7d1818" : "#162c6b";

    // 그림자
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.5, r * 0.85, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();

    // 본체 라디얼
    var grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.06, x, y, r);
    grad.addColorStop(0, light);
    grad.addColorStop(0.55, base);
    grad.addColorStop(1, dark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // 외곽선
    ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // 하이라이트
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.beginPath();
    ctx.ellipse(x - r * 0.25, y - r * 0.3, r * 0.32, r * 0.18, -0.5, 0, Math.PI * 2);
    ctx.fill();
}

// ===== 페이즈별 UI =====

function render_aim()
{
    var rad = aim_angle * Math.PI / 180;
    var len = 380;
    var ex = THROW_X + Math.cos(rad) * len;
    var ey = THROW_Y + Math.sin(rad) * len;

    var aim_color = current_team === 0 ? COLORS.stone_red : COLORS.stone_blue;

    // 글로우 라인
    ctx.save();
    ctx.shadowColor = aim_color;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = aim_color;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.setLineDash([16, 14]);
    ctx.beginPath();
    ctx.moveTo(THROW_X, THROW_Y);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 화살촉 (그라데이션)
    var head = 24;
    var head_grad = ctx.createLinearGradient(ex, ey, ex - Math.cos(rad) * head, ey - Math.sin(rad) * head);
    head_grad.addColorStop(0, aim_color);
    head_grad.addColorStop(1, current_team === 0 ? "#ff8a8a" : "#84a8ff");
    ctx.fillStyle = head_grad;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex - Math.cos(rad - 0.42) * head, ey - Math.sin(rad - 0.42) * head);
    ctx.lineTo(ex - Math.cos(rad) * head * 0.55, ey - Math.sin(rad) * head * 0.55);
    ctx.lineTo(ex - Math.cos(rad + 0.42) * head, ey - Math.sin(rad + 0.42) * head);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    draw_stone(THROW_X, THROW_Y, current_team);

    render_prompt_panel("◀  ▶   Aim      OK   Set Power");
}

function render_power()
{
    draw_stone(THROW_X, THROW_Y, current_team);

    var bar_x = canvas.width / 2 - 360;
    var bar_y = canvas.height - 200;
    var bar_w = 720;
    var bar_h = 56;
    var bar_r = bar_h / 2;

    // 글래스 패널
    draw_glass_panel(bar_x - 30, bar_y - 90, bar_w + 60, bar_h + 160, 22);

    // 게이지 트랙 (어둠 + 약간의 인너 섀도우 느낌)
    fill_round_rect(bar_x, bar_y, bar_w, bar_h, bar_r, "rgba(0, 0, 0, 0.55)");

    // sweet spot 배경 (90-100%)
    var sweet_start = bar_x + bar_w * ((90 - POWER_MIN) / (POWER_MAX - POWER_MIN));
    ctx.save();
    round_rect_path(bar_x, bar_y, bar_w, bar_h, bar_r);
    ctx.clip();
    var sw_grad = ctx.createLinearGradient(sweet_start, 0, bar_x + bar_w, 0);
    sw_grad.addColorStop(0, "rgba(255, 216, 74, 0)");
    sw_grad.addColorStop(1, "rgba(255, 216, 74, 0.4)");
    ctx.fillStyle = sw_grad;
    ctx.fillRect(sweet_start, bar_y, bar_x + bar_w - sweet_start, bar_h);
    ctx.restore();

    // 채움
    var fill_ratio = (power - POWER_MIN) / (POWER_MAX - POWER_MIN);
    var fill_w = bar_w * fill_ratio;

    if (fill_w > 0)
    {
        ctx.save();
        round_rect_path(bar_x, bar_y, bar_w, bar_h, bar_r);
        ctx.clip();

        var fill_grad = ctx.createLinearGradient(bar_x, 0, bar_x + bar_w, 0);
        if (power >= 95)
        {
            fill_grad.addColorStop(0, "#67d984");
            fill_grad.addColorStop(0.7, "#fae15b");
            fill_grad.addColorStop(1, "#ffd84a");
        }
        else if (power >= 75)
        {
            fill_grad.addColorStop(0, "#67d984");
            fill_grad.addColorStop(1, "#45c172");
        }
        else
        {
            fill_grad.addColorStop(0, "#658a78");
            fill_grad.addColorStop(1, "#84b09a");
        }
        ctx.fillStyle = fill_grad;
        ctx.fillRect(bar_x, bar_y, fill_w, bar_h);

        // 상단 라이트 하이라이트 (광택)
        var hi = ctx.createLinearGradient(0, bar_y, 0, bar_y + bar_h * 0.5);
        hi.addColorStop(0, "rgba(255, 255, 255, 0.4)");
        hi.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = hi;
        ctx.fillRect(bar_x, bar_y, fill_w, bar_h * 0.5);

        // 끝부분 발광 (현재 채워진 끝)
        var glow = ctx.createRadialGradient(
            bar_x + fill_w, bar_y + bar_h / 2, 0,
            bar_x + fill_w, bar_y + bar_h / 2, bar_h
        );
        glow.addColorStop(0, "rgba(255, 255, 255, 0.55)");
        glow.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(bar_x + fill_w - bar_h, bar_y, bar_h * 2, bar_h);

        ctx.restore();
    }

    // 외곽
    stroke_round_rect(bar_x, bar_y, bar_w, bar_h, bar_r, "rgba(255, 255, 255, 0.32)", 2);

    // POWER 텍스트
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "300 22px 'Segoe UI', sans-serif";
    ctx.fillStyle = COLORS.text_mute;
    ctx.fillText("POWER", canvas.width / 2, bar_y - 56);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 50px 'Segoe UI', sans-serif";
    ctx.fillText(Math.round(power) + "%", canvas.width / 2, bar_y - 18);

    // 안내
    ctx.font = "500 30px 'Segoe UI', sans-serif";
    ctx.fillStyle = COLORS.text_dim;
    ctx.fillText("OK   Stop the gauge and throw", canvas.width / 2, bar_y + bar_h + 50);
}

function render_sweep_prompt()
{
    // 사람 / AI 공통으로 에너지 게이지 표시
    render_sweep_energy_bar();

    var is_ai = current_stone && !is_throw_human(current_stone);

    // AI 턴 — 알약형 상태 알림창
    if (is_ai)
    {
        var ai_panel_w = 1000;
        var ai_panel_h = 100;
        var ai_panel_x = canvas.width / 2 - ai_panel_w / 2;
        var ai_panel_y = canvas.height - 130;
        draw_pill_message(ai_panel_x, ai_panel_y, ai_panel_w, ai_panel_h);

        var ai_msg = (current_stone.sweep_boost > 0) ? "AI is sweeping..." : "AI is throwing...";
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.font = "bold 44px 'Segoe UI', sans-serif";
        ctx.fillText(ai_msg, canvas.width / 2, ai_panel_y + 64);

        // 좌우 빗자루 아이콘
        var text_w = ctx.measureText(ai_msg).width;
        draw_mini_broom(canvas.width / 2 - text_w / 2 - 50, ai_panel_y + 50, 1.2);
        ctx.save();
        ctx.translate(canvas.width / 2 + text_w / 2 + 50, ai_panel_y + 50);
        ctx.scale(-1, 1);
        draw_mini_broom(0, 0, 1.2);
        ctx.restore();
        return;
    }

    // 사람 턴 — 큼직한 펄싱 패널로 스윕 방법 강조
    var t = Date.now();
    var pulse = 0.5 + 0.5 * Math.sin(t / 220);
    var is_sweeping = current_stone && current_stone.sweep_boost > 0;
    var no_energy = current_stone && current_stone.sweep_energy !== undefined && current_stone.sweep_energy <= 0;

    var panel_x = canvas.width / 2 - 600;
    var panel_y = canvas.height - 180;
    var panel_w = 1200;
    var panel_h = 150;
    var panel_r = panel_h / 2;

    // 글로우 외곽 (펄스)
    var glow_alpha = 0.18 + 0.22 * pulse;
    ctx.save();
    ctx.shadowColor = "rgba(255, 240, 102, " + glow_alpha + ")";
    ctx.shadowBlur = 30;
    fill_round_rect(panel_x, panel_y, panel_w, panel_h, panel_r, "rgba(12, 28, 48, 0.92)");
    ctx.restore();

    // 상단 라이트
    ctx.save();
    round_rect_path(panel_x, panel_y, panel_w, panel_h, panel_r);
    ctx.clip();
    var hi_p = ctx.createLinearGradient(0, panel_y, 0, panel_y + panel_h * 0.5);
    hi_p.addColorStop(0, "rgba(255, 255, 255, 0.14)");
    hi_p.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = hi_p;
    ctx.fillRect(panel_x, panel_y, panel_w, panel_h);
    ctx.restore();

    // 펄스 외곽선
    stroke_round_rect(panel_x, panel_y, panel_w, panel_h, panel_r,
                      COLORS.sweep_glow, 3 + 3 * pulse);

    // 상황별 메시지
    var main_msg, sub_msg, main_color;
    if (no_energy)
    {
        main_msg = "OUT OF SWEEP ENERGY";
        sub_msg = "Wait for the stone to stop";
        main_color = "#e84747";
    }
    else if (is_sweeping)
    {
        main_msg = "KEEP SWEEPING!";
        sub_msg = "Tap  •  Click  •  OK         ◀ ▶ ▲ ▼  change direction";
        main_color = COLORS.sweep_glow;
    }
    else
    {
        var blink = Math.floor(t / 280) % 2;
        main_msg = "TAP  /  CLICK  /  OK   to   SWEEP!";
        sub_msg = "Use  ◀ ▶ ▲ ▼  to change sweep direction";
        main_color = blink === 0 ? COLORS.sweep_glow : "#ffffff";
    }

    // 메인 메시지 (큼직)
    ctx.fillStyle = main_color;
    ctx.textAlign = "center";
    ctx.font = "bold 50px 'Segoe UI', sans-serif";
    ctx.fillText(main_msg, canvas.width / 2, panel_y + 70);

    // 좌우 빗자루 아이콘 (메인 메시지 양쪽)
    var main_w = ctx.measureText(main_msg).width;
    draw_mini_broom(canvas.width / 2 - main_w / 2 - 55, panel_y + 56, 1.3);
    ctx.save();
    ctx.translate(canvas.width / 2 + main_w / 2 + 55, panel_y + 56);
    ctx.scale(-1, 1);
    draw_mini_broom(0, 0, 1.3);
    ctx.restore();

    // 보조 메시지
    ctx.fillStyle = COLORS.text_dim;
    ctx.font = "500 28px 'Segoe UI', sans-serif";
    ctx.fillText(sub_msg, canvas.width / 2, panel_y + 115);

    // 좌측 — 스윕 횟수 (작은 글래스 칩)
    if (sweep_count > 0)
    {
        var chip_x = 40;
        var chip_y = 190;
        var chip_w = 240;
        var chip_h = 48;
        draw_glass_panel(chip_x, chip_y, chip_w, chip_h, 24);
        ctx.fillStyle = COLORS.sweep_glow;
        ctx.font = "bold 28px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Sweeps  " + sweep_count, chip_x + chip_w / 2, chip_y + 32);
    }
}

function render_prompt_panel(text)
{
    var pw = 880;
    var ph = 96;
    var px = canvas.width / 2 - pw / 2;
    var py = canvas.height - 130;
    draw_pill_message(px, py, pw, ph);

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "bold 38px 'Segoe UI', sans-serif";
    ctx.fillText(text, canvas.width / 2, py + 60);
}

// 알약형 메시지 패널 — 시안 글로우 외곽 + 짙은 본체
function draw_pill_message(x, y, w, h)
{
    var r = h / 2;

    // 글로우 외곽
    ctx.save();
    ctx.shadowColor = "rgba(120, 200, 255, 0.55)";
    ctx.shadowBlur = 22;
    fill_round_rect(x, y, w, h, r, "rgba(12, 28, 48, 0.92)");
    ctx.restore();

    // 상단 라이트
    ctx.save();
    round_rect_path(x, y, w, h, r);
    ctx.clip();
    var hi = ctx.createLinearGradient(0, y, 0, y + h * 0.5);
    hi.addColorStop(0, "rgba(255, 255, 255, 0.16)");
    hi.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = hi;
    ctx.fillRect(x, y, w, h);
    ctx.restore();

    // 시안 외곽선
    stroke_round_rect(x, y, w, h, r, "rgba(140, 210, 255, 0.85)", 2.5);
}

// 스윕 에너지 게이지 (던지는 동안 상단 중앙 표시)
function render_sweep_energy_bar()
{
    if (!current_stone)
    {
        return;
    }

    var energy = current_stone.sweep_energy || 0;
    var ratio = energy / SWEEP_ENERGY_MAX;
    if (ratio < 0)
    {
        ratio = 0;
    }
    if (ratio > 1)
    {
        ratio = 1;
    }

    var panel_w = 560;
    var panel_h = 104;
    var panel_x = canvas.width / 2 - panel_w / 2;
    var panel_y = 20;

    draw_glass_panel(panel_x, panel_y, panel_w, panel_h, 20);

    // 라벨 — 브러시 아이콘 + 텍스트
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 28px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    var label_text = "SWEEP  ENERGY";
    var label_icon = 36;
    var label_gap = 14;
    var label_text_w = ctx.measureText(label_text).width;
    var label_group_w = label_icon + label_gap + label_text_w;
    var label_left = canvas.width / 2 - label_group_w / 2;
    var label_y = panel_y + 40;
    draw_sprite("broom", label_left + label_icon / 2, label_y - 9, label_icon);
    ctx.fillText(label_text, label_left + label_icon + label_gap, label_y);

    var bar_x = panel_x + 30;
    var bar_y = panel_y + 58;
    var bar_w = panel_w - 60;
    var bar_h = 26;
    var bar_r = bar_h / 2;

    // 트랙
    fill_round_rect(bar_x, bar_y, bar_w, bar_h, bar_r, "rgba(0, 0, 0, 0.55)");

    var fill_w = bar_w * ratio;
    if (fill_w > 0)
    {
        ctx.save();
        round_rect_path(bar_x, bar_y, bar_w, bar_h, bar_r);
        ctx.clip();

        var fill_grad = ctx.createLinearGradient(bar_x, 0, bar_x + fill_w, 0);
        if (ratio > 0.5)
        {
            fill_grad.addColorStop(0, "#67d984");
            fill_grad.addColorStop(1, "#45c172");
        }
        else if (ratio > 0.2)
        {
            fill_grad.addColorStop(0, "#fbb04a");
            fill_grad.addColorStop(1, "#ffae3b");
        }
        else
        {
            fill_grad.addColorStop(0, "#ff8a8a");
            fill_grad.addColorStop(1, "#e84747");
        }
        ctx.fillStyle = fill_grad;
        ctx.fillRect(bar_x, bar_y, fill_w, bar_h);

        // 상단 광택
        var hi = ctx.createLinearGradient(0, bar_y, 0, bar_y + bar_h * 0.5);
        hi.addColorStop(0, "rgba(255, 255, 255, 0.42)");
        hi.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = hi;
        ctx.fillRect(bar_x, bar_y, fill_w, bar_h * 0.5);
        ctx.restore();
    }

    // 외곽선 — 에너지 없을 때 빨간 강조
    if (ratio <= 0)
    {
        stroke_round_rect(bar_x, bar_y, bar_w, bar_h, bar_r, "rgba(255, 100, 100, 0.9)", 2);
    }
    else
    {
        stroke_round_rect(bar_x, bar_y, bar_w, bar_h, bar_r, "rgba(255, 255, 255, 0.30)", 1.5);
    }

    if (ratio <= 0)
    {
        ctx.fillStyle = "#ff5a5a";
        ctx.font = "bold 20px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("OUT OF ENERGY", canvas.width / 2, bar_y + bar_h / 2 + 7);
    }
}

// ===== 메뉴 화면 =====

// 메뉴 아이템 공통 렌더링
function render_menu_items(items, selection, start_y, spacing)
{
    for (var i = 0; i < items.length; i++)
    {
        var y = start_y + i * spacing;
        var label = items[i];
        if (label === "BGM")
        {
            label = "BGM   -   " + (bgm_on ? "ON" : "OFF");
        }
        else if (label === "SFX")
        {
            label = "SFX   -   " + (sfx_on ? "ON" : "OFF");
        }

        var selected = i === selection;
        var box_x = canvas.width / 2 - 340;
        var box_w = 680;
        var box_h = 80;
        var box_y = y - 54;
        var box_r = 18;

        if (selected)
        {
            // 글래스 + 노란 글로우
            ctx.save();
            ctx.shadowColor = "rgba(255, 240, 102, 0.55)";
            ctx.shadowBlur = 24;
            fill_round_rect(box_x, box_y, box_w, box_h, box_r, "rgba(255, 240, 102, 0.18)");
            ctx.restore();

            // 상단 라이트
            ctx.save();
            round_rect_path(box_x, box_y, box_w, box_h, box_r);
            ctx.clip();
            var hi = ctx.createLinearGradient(0, box_y, 0, box_y + box_h * 0.5);
            hi.addColorStop(0, "rgba(255, 255, 255, 0.18)");
            hi.addColorStop(1, "rgba(255, 255, 255, 0)");
            ctx.fillStyle = hi;
            ctx.fillRect(box_x, box_y, box_w, box_h);
            ctx.restore();

            stroke_round_rect(box_x, box_y, box_w, box_h, box_r, COLORS.sweep_glow, 3);

            ctx.fillStyle = COLORS.sweep_glow;
            ctx.font = "bold 50px 'Segoe UI', sans-serif";
        }
        else
        {
            ctx.fillStyle = COLORS.text_dim;
            ctx.font = "500 42px 'Segoe UI', sans-serif";
        }

        ctx.textAlign = "center";
        ctx.fillText(label, canvas.width / 2, y);
    }
}

function render_title_screen()
{
    render_modern_bg();

    // 글로우 백드롭 (타이틀 뒤)
    var glow = ctx.createRadialGradient(canvas.width / 2, 180, 10, canvas.width / 2, 180, 600);
    glow.addColorStop(0, "rgba(92, 179, 244, 0.28)");
    glow.addColorStop(1, "rgba(92, 179, 244, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvas.width, 400);

    // 타이틀 — 그림자 + 두꺼운 폰트
    ctx.textAlign = "center";
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.78)";
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 132px 'Segoe UI', sans-serif";
    ctx.fillText("Sweeper Curling", canvas.width / 2, 168);
    ctx.restore();

    // 서브타이틀 — 액센트 컬러 (제목과 겹치지 않도록 아래로 띄움)
    ctx.fillStyle = COLORS.ui_accent;
    ctx.font = "300 42px 'Segoe UI', sans-serif";
    ctx.fillText("Slide.   Sweep.   Score.", canvas.width / 2, 255);

    // 게임 플레이 프리뷰 (인게임 미니 화면)
    render_title_preview();

    // 메뉴
    render_menu_items(title_items, menu_selection, 690, 100);
}

// 타이틀에 표시하는 인게임 미니 프리뷰
function render_title_preview()
{
    var pv_w = 1100;
    var pv_h = 160;
    var pv_x = canvas.width / 2 - pv_w / 2;
    var pv_y = 310;

    // 외부 프레임 (인게임 빙판과 동일 스타일)
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    var frame_grad = ctx.createLinearGradient(0, pv_y - 10, 0, pv_y + pv_h + 10);
    frame_grad.addColorStop(0, "#e8eef4");
    frame_grad.addColorStop(0.5, "#c8d2db");
    frame_grad.addColorStop(1, "#9fafbd");
    fill_round_rect(pv_x - 10, pv_y - 10, pv_w + 20, pv_h + 20, 14, frame_grad);
    ctx.restore();
    stroke_round_rect(pv_x - 10, pv_y - 10, pv_w + 20, pv_h + 20, 14, "rgba(140, 210, 255, 0.6)", 1.5);

    // 빙판 본체
    ctx.save();
    round_rect_path(pv_x, pv_y, pv_w, pv_h, 8);
    ctx.clip();

    var ice_grad = ctx.createLinearGradient(0, pv_y, 0, pv_y + pv_h);
    ice_grad.addColorStop(0, COLORS.ice_top);
    ice_grad.addColorStop(0.5, COLORS.ice_mid);
    ice_grad.addColorStop(1, COLORS.ice_bot);
    ctx.fillStyle = ice_grad;
    ctx.fillRect(pv_x, pv_y, pv_w, pv_h);

    // 가로 결 (미니)
    ctx.strokeStyle = COLORS.ice_line_soft;
    ctx.lineWidth = 0.8;
    for (var i = 1; i < 4; i++)
    {
        var ly = pv_y + i * (pv_h / 4);
        ctx.beginPath();
        ctx.moveTo(pv_x, ly);
        ctx.lineTo(pv_x + pv_w, ly);
        ctx.stroke();
    }

    // 미세 노이즈 (얼음 결)
    var seed = 91827;
    for (var n = 0; n < 90; n++)
    {
        seed = (seed * 9301 + 49297) % 233280;
        var rx = pv_x + (seed / 233280) * pv_w;
        seed = (seed * 9301 + 49297) % 233280;
        var ry = pv_y + (seed / 233280) * pv_h;
        ctx.fillStyle = "rgba(255, 255, 255, " + (0.08 + (seed / 233280) * 0.10) + ")";
        ctx.beginPath();
        ctx.arc(rx, ry, 0.7, 0, Math.PI * 2);
        ctx.fill();
    }

    // 호그 라인 (왼쪽 빨강)
    var hog_x = pv_x + pv_w * 0.08;
    ctx.strokeStyle = COLORS.hog_line;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hog_x, pv_y);
    ctx.lineTo(hog_x, pv_y + pv_h);
    ctx.stroke();

    // 미니 하우스 (오른쪽)
    var hs_x = pv_x + pv_w * 0.84;
    var hs_y = pv_y + pv_h / 2;
    var mini_radii = [56, 40, 24, 9];
    var ring_pairs =
    [
        ["#2f8fe6", "#0f4fa8"],
        ["#ffffff", "#d6dde3"],
        ["#e63749", "#8a1424"],
        ["#ffd84a", "#b8801a"]
    ];
    for (var r = 0; r < mini_radii.length; r++)
    {
        var rg = ctx.createRadialGradient(
            hs_x - mini_radii[r] * 0.28, hs_y - mini_radii[r] * 0.28, mini_radii[r] * 0.04,
            hs_x, hs_y, mini_radii[r]
        );
        rg.addColorStop(0, ring_pairs[r][0]);
        rg.addColorStop(1, ring_pairs[r][1]);
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(hs_x, hs_y, mini_radii[r], 0, Math.PI * 2);
        ctx.fill();
    }
    // 중앙 십자선
    ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(hs_x - 5, hs_y);
    ctx.lineTo(hs_x + 5, hs_y);
    ctx.moveTo(hs_x, hs_y - 5);
    ctx.lineTo(hs_x, hs_y + 5);
    ctx.stroke();

    // === 실제 물리로 움직이는 스톤 (충돌 포함) ===
    // 그림자 → 본체 순서로 z-order 가 잘 보이도록 정지된 스톤 먼저, 움직이는 스톤 나중에
    for (var si = 0; si < title_preview_stones.length; si++)
    {
        var ts = title_preview_stones[si];
        if (ts.out)
        {
            continue;
        }
        if (!ts.moving)
        {
            draw_curling_stone_icon(ts.x, ts.y, TITLE_PREVIEW_STONE_R, ts.team);
        }
    }
    for (var sj = 0; sj < title_preview_stones.length; sj++)
    {
        var tm = title_preview_stones[sj];
        if (tm.out)
        {
            continue;
        }
        if (tm.moving)
        {
            draw_curling_stone_icon(tm.x, tm.y, TITLE_PREVIEW_STONE_R, tm.team);
        }
    }

    ctx.restore();

    // 프레임 외곽선 (얇게)
    stroke_round_rect(pv_x, pv_y, pv_w, pv_h, 8, "rgba(40, 80, 110, 0.5)", 1.5);

    // 프리뷰 캡션
    ctx.fillStyle = COLORS.text_mute;
    ctx.font = "500 22px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Casual curling for everyone", canvas.width / 2, pv_y + pv_h + 38);
}

function render_select_mode_screen()
{
    render_modern_bg();

    // 글로우 백드롭
    var glow = ctx.createRadialGradient(canvas.width / 2, 280, 10, canvas.width / 2, 280, 600);
    glow.addColorStop(0, "rgba(92, 179, 244, 0.22)");
    glow.addColorStop(1, "rgba(92, 179, 244, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvas.width, 460);

    ctx.textAlign = "center";
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 96px 'Segoe UI', sans-serif";
    ctx.fillText("Select Mode", canvas.width / 2, 280);
    ctx.restore();

    ctx.font = "300 40px 'Segoe UI', sans-serif";
    ctx.fillStyle = COLORS.ui_accent;
    ctx.fillText("Pick how you want to play", canvas.width / 2, 360);

    render_menu_items(mode_items, menu_selection, 500, 110);
}

// Exit 확인 팝업 — 모던 글래스 다이얼로그
function render_exit_confirm_screen()
{
    render_modern_bg();

    // 작은 타이틀
    ctx.textAlign = "center";
    ctx.fillStyle = COLORS.text_mute;
    ctx.font = "300 60px 'Segoe UI', sans-serif";
    ctx.fillText("Sweeper Curling", canvas.width / 2, 180);

    // 다이얼로그 박스 (글래스)
    var box_w = 820;
    var box_h = 380;
    var box_x = canvas.width / 2 - box_w / 2;
    var box_y = 310;

    draw_glass_panel(box_x, box_y, box_w, box_h, 28);

    // 강조 외곽선
    stroke_round_rect(box_x, box_y, box_w, box_h, 28, COLORS.sweep_glow, 3);

    // 질문
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 58px 'Segoe UI', sans-serif";
    ctx.fillText("Exit game?", canvas.width / 2, box_y + 100);

    render_menu_items(exit_confirm_items, menu_selection, 510, 90);
}

// Sound 서브메뉴 화면 — title 또는 paused 에서 들어옴
function render_sound_settings_screen()
{
    render_modern_bg();

    // 글로우 백드롭
    var glow = ctx.createRadialGradient(canvas.width / 2, 280, 10, canvas.width / 2, 280, 600);
    glow.addColorStop(0, "rgba(92, 179, 244, 0.22)");
    glow.addColorStop(1, "rgba(92, 179, 244, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvas.width, 460);

    ctx.textAlign = "center";
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 96px 'Segoe UI', sans-serif";
    ctx.fillText("Settings", canvas.width / 2, 280);
    ctx.restore();

    render_menu_items(sound_settings_items, menu_selection, 500, 110);
}

function render_exit_screen()
{
    render_modern_bg();

    ctx.textAlign = "center";
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 96px 'Segoe UI', sans-serif";
    ctx.fillText("Thanks for playing!", canvas.width / 2, canvas.height / 2 - 40);
    ctx.restore();

    ctx.font = "300 44px 'Segoe UI', sans-serif";
    ctx.fillStyle = COLORS.ui_accent;
    var farewell = "See you on the ice";
    ctx.fillText(farewell, canvas.width / 2, canvas.height / 2 + 60);

    // 좌우 컬링 스톤 데코
    var fw_w = ctx.measureText(farewell).width;
    draw_curling_stone_icon(canvas.width / 2 - fw_w / 2 - 56, canvas.height / 2 + 46, 24, 0);
    draw_curling_stone_icon(canvas.width / 2 + fw_w / 2 + 56, canvas.height / 2 + 46, 24, 1);

    var blink = Math.floor(Date.now() / 500) % 2;
    if (blink === 0)
    {
        ctx.fillStyle = COLORS.text_dim;
        ctx.font = "500 32px 'Segoe UI', sans-serif";
        ctx.fillText("Press OK to return to title", canvas.width / 2, canvas.height - 120);
    }
}

// ===== 오버레이 화면 =====

function render_turn_transition()
{
    // 어두운 오버레이
    ctx.fillStyle = "rgba(6, 24, 42, 0.78)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    var team_color = current_team === 0 ? COLORS.stone_red : COLORS.stone_blue;
    var team_sprite = current_team === 0 ? "stone_red" : "stone_blue";
    var team_name = current_team === 0 ? "RED" : "BLUE";
    var ai_tag = (game_mode === "ai" && current_team === 1) ? " (AI)" : "";

    // 팀 글로우 백드롭
    var team_glow = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 10, canvas.width / 2, canvas.height / 2, 700);
    team_glow.addColorStop(0, current_team === 0 ? "rgba(226, 58, 58, 0.25)" : "rgba(56, 112, 214, 0.25)");
    team_glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = team_glow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";

    // 라벨
    ctx.fillStyle = COLORS.text_mute;
    ctx.font = "500 32px 'Segoe UI', sans-serif";
    ctx.fillText("NEXT  TURN", canvas.width / 2, canvas.height / 2 - 120);

    // 팀 이름 (큼직) — 양옆에 스톤 아이콘
    ctx.font = "bold 138px 'Segoe UI', sans-serif";
    var name_text = team_name + ai_tag;
    var name_w = ctx.measureText(name_text).width;
    var name_y = canvas.height / 2 - 10;

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = team_color;
    ctx.fillText(name_text, canvas.width / 2, name_y);
    ctx.restore();

    // 팀 이름 양옆 스톤 아이콘
    var stone_size = 130;
    var stone_gap = 46;
    var stone_cy = name_y - 50;
    var stone_left_cx = canvas.width / 2 - name_w / 2 - stone_gap - stone_size / 2;
    var stone_right_cx = canvas.width / 2 + name_w / 2 + stone_gap + stone_size / 2;
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 6;
    draw_sprite(team_sprite, stone_left_cx, stone_cy, stone_size);
    draw_sprite(team_sprite, stone_right_cx, stone_cy, stone_size);
    ctx.restore();

    // 스톤 진행
    ctx.fillStyle = COLORS.text_dim;
    ctx.font = "500 38px 'Segoe UI', sans-serif";
    ctx.fillText("Stone   " + (stones_thrown + 1) + "  /  " + MAX_STONES, canvas.width / 2, canvas.height / 2 + 60);

    // 안내
    if (game_mode === "ai" && current_team === 1)
    {
        ctx.fillStyle = "#ffffff";
        ctx.font = "500 38px 'Segoe UI', sans-serif";
        ctx.fillText("AI is preparing...", canvas.width / 2, canvas.height / 2 + 170);
    }
    else if (transition_timer >= TRANSITION_LOCK_FRAMES)
    {
        var blink = Math.floor(Date.now() / 500) % 2;
        if (blink === 0)
        {
            ctx.fillStyle = "#ffffff";
            ctx.font = "500 42px 'Segoe UI', sans-serif";
            ctx.fillText("Press OK to continue", canvas.width / 2, canvas.height / 2 + 170);
        }
    }
    else
    {
        ctx.fillStyle = COLORS.text_mute;
        ctx.font = "500 38px 'Segoe UI', sans-serif";
        ctx.fillText("Get ready...", canvas.width / 2, canvas.height / 2 + 170);
    }
}

function render_paused()
{
    // 어두운 오버레이
    ctx.fillStyle = "rgba(6, 24, 42, 0.85)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 시안 글로우 백드롭
    var glow = ctx.createRadialGradient(canvas.width / 2, 260, 10, canvas.width / 2, 260, 500);
    glow.addColorStop(0, "rgba(92, 179, 244, 0.22)");
    glow.addColorStop(1, "rgba(92, 179, 244, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvas.width, 500);

    ctx.textAlign = "center";
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.78)";
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 100px 'Segoe UI', sans-serif";
    ctx.fillText("PAUSED", canvas.width / 2, 270);
    ctx.restore();

    // 라벨 (서브타이틀)
    ctx.fillStyle = COLORS.ui_accent;
    ctx.font = "300 32px 'Segoe UI', sans-serif";
    ctx.fillText("Game on hold", canvas.width / 2, 320);

    render_menu_items(pause_items, menu_selection, 430, 100);

    ctx.fillStyle = COLORS.text_mute;
    ctx.font = "500 28px 'Segoe UI', sans-serif";
    ctx.fillText("ESC / Back   to   Resume", canvas.width / 2, canvas.height - 50);
}

function render_game_over()
{
    ctx.fillStyle = "rgba(6, 24, 42, 0.85)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";

    var title, title_color, draw_trophy;
    if (score_red > score_blue)
    {
        title = "RED WINS!";
        title_color = "#ff5e5e";
        draw_trophy = true;
    }
    else if (score_blue > score_red)
    {
        title = "BLUE WINS!";
        title_color = "#5aa0ff";
        draw_trophy = true;
    }
    else
    {
        title = "TIE";
        title_color = "#ffffff";
        draw_trophy = false;
    }

    // 우승 글로우
    var glow = ctx.createRadialGradient(canvas.width / 2, 200, 10, canvas.width / 2, 200, 500);
    if (score_red > score_blue) glow.addColorStop(0, "rgba(226, 58, 58, 0.30)");
    else if (score_blue > score_red) glow.addColorStop(0, "rgba(56, 112, 214, 0.30)");
    else glow.addColorStop(0, "rgba(255, 240, 102, 0.25)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvas.width, 450);

    // 타이틀
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = title_color;
    ctx.font = "bold 92px 'Segoe UI', sans-serif";
    ctx.fillText(title, canvas.width / 2, 210);
    ctx.restore();

    // 좌우 트로피 아이콘 (승리 시만)
    if (draw_trophy)
    {
        var title_w = ctx.measureText(title).width;
        draw_mini_trophy(canvas.width / 2 - title_w / 2 - 90, 190, 2.2);
        draw_mini_trophy(canvas.width / 2 + title_w / 2 + 90, 190, 2.2);
    }

    // 라운드 결과
    ctx.font = "500 38px 'Segoe UI', sans-serif";
    if (last_round_winner === 0)
    {
        ctx.fillStyle = COLORS.stone_red;
        ctx.fillText("Red scored  +" + last_round_score, canvas.width / 2, 290);
    }
    else if (last_round_winner === 1)
    {
        ctx.fillStyle = COLORS.stone_blue;
        ctx.fillText("Blue scored  +" + last_round_score, canvas.width / 2, 290);
    }
    else
    {
        ctx.fillStyle = COLORS.text_dim;
        ctx.fillText("No stones in the house", canvas.width / 2, 290);
    }

    // 점수 카드 (글래스)
    var card_w = 600;
    var card_h = 110;
    var card_x = canvas.width / 2 - card_w / 2;
    var card_y = 340;
    draw_glass_panel(card_x, card_y, card_w, card_h, 22);

    // RED 영역
    draw_curling_stone_icon(canvas.width / 2 - 180, card_y + 55, 28, 0);
    ctx.fillStyle = "#ff5e5e";
    ctx.font = "bold 56px 'Segoe UI', sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(String(score_red), canvas.width / 2 - 30, card_y + 76);

    // 가운데 dash
    ctx.fillStyle = COLORS.text_mute;
    ctx.textAlign = "center";
    ctx.fillText("—", canvas.width / 2, card_y + 76);

    // BLUE 영역
    ctx.fillStyle = "#5aa0ff";
    ctx.textAlign = "left";
    ctx.fillText(String(score_blue), canvas.width / 2 + 30, card_y + 76);
    draw_curling_stone_icon(canvas.width / 2 + 180, card_y + 55, 28, 1);

    // 메뉴
    if (transition_timer < TRANSITION_LOCK_FRAMES)
    {
        ctx.fillStyle = COLORS.text_mute;
        ctx.font = "500 30px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("...", canvas.width / 2, 540);
    }
    else
    {
        render_menu_items(gameover_items, menu_selection, 560, 100);
    }
}

// ===== 키 분류 헬퍼 =====

// 일시정지 키 (다양한 TV / PC 환경 지원)
function is_pause_key(code)
{
    return code === KEY_ESC || code === KEY_BACK ||
           code === KEY_TIZEN_BACK || code === KEY_WEBOS_BACK ||
           code === KEY_PAUSE || code === KEY_P;
}

// 확인 / OK 키
function is_confirm_key(code)
{
    return code === KEY_OK || code === KEY_SPACE || code === KEY_MEDIA_PLAY;
}

// ===== 화면 버튼 (TV / 스탠바이미 / 마우스 공통) =====

// 버튼 위치 (1920x1080 캔버스 기준)
var BTN_DPAD_CX = 200;
var BTN_DPAD_CY = 940;
var BTN_DPAD_SZ = 88;
var BTN_DPAD_GAP = 4;

var BTN_OK_CX = 1740;
var BTN_OK_CY = 880;
var BTN_OK_R = 86;

var BTN_PAUSE_X = 1700;
var BTN_PAUSE_Y = 998;
var BTN_PAUSE_W = 200;
var BTN_PAUSE_H = 62;

// 버튼 눌림 시각 피드백
var btn_pressed_name = null;
var btn_pressed_until = 0;

function press_button_visual(name)
{
    btn_pressed_name = name;
    btn_pressed_until = now_ms() + 130;
}

function now_ms()
{
    if (window.performance && performance.now)
    {
        return performance.now();
    }
    return Date.now();
}

function is_btn_pressed(name)
{
    return btn_pressed_name === name && now_ms() < btn_pressed_until;
}

// 상태별 OK 버튼 표시 여부
// 메뉴 / 게임플레이 / 일시정지 / 종료 화면 — 모든 메뉴 상태에서 숨김 (메뉴 직접 탭 또는 키보드)
function show_ok_button_for_state()
{
    // 게임 오버에서만 OK 버튼 표시 (Play Again 등 빠른 확인용)
    if (game_state === "game_over")
    {
        return true;
    }
    return false;
}

// 상태별 D-Pad 표시 여부 — 모든 메뉴 상태에서 숨김
function show_dpad_for_state()
{
    // 게임 오버에서만 D-Pad 표시 (메뉴 네비게이션용)
    if (game_state === "game_over")
    {
        return true;
    }
    // 게임플레이 (aiming/power/throwing/turn_transition) 에서만 D-Pad 표시
    if (game_state === "aiming" || game_state === "power" ||
        game_state === "throwing" || game_state === "turn_transition")
    {
        return true;
    }
    return false;
}

// 상태별 Pause 버튼 표시 여부 — 게임플레이 중에만 표시
function show_pause_button_for_state()
{
    return game_state === "aiming" || game_state === "power" ||
           game_state === "throwing" || game_state === "turn_transition";
}

// 게임플레이 상태 판별
function is_gameplay_state()
{
    return game_state === "aiming" || game_state === "power" ||
           game_state === "throwing" || game_state === "turn_transition";
}

// 게임플레이 중 점수판 / 턴 표시판 / 스윕 에너지 게이지 같은 UI 패널 영역
// 이 영역을 탭하면 OK 로 처리하지 않고 입력 무시 (실수 발사/스윕 방지)
function is_ui_panel_hit(px, py)
{
    // 좌상단 점수판
    if (rect_hit(px, py, 20, 20, 540, 140))
    {
        return true;
    }
    // 우상단 턴 표시판
    if (rect_hit(px, py, canvas.width - 560, 20, 540, 140))
    {
        return true;
    }
    // 스윕 에너지 게이지 (throwing 중 상단 중앙)
    if (game_state === "throwing")
    {
        if (rect_hit(px, py, canvas.width / 2 - 280, 20, 560, 104))
        {
            return true;
        }
    }
    return false;
}

// 현재 상태에 따라 모든 버튼 렌더
function render_buttons_for_state()
{
    if (game_state === "exit_screen")
    {
        return;
    }

    if (show_dpad_for_state())
    {
        render_dpad();
    }
    if (show_ok_button_for_state())
    {
        render_ok_button();
    }
    if (show_pause_button_for_state())
    {
        render_pause_button();
    }
}

function render_dpad()
{
    var cx = BTN_DPAD_CX;
    var cy = BTN_DPAD_CY;
    var s = BTN_DPAD_SZ;
    var g = BTN_DPAD_GAP;

    draw_arrow_button(cx - s / 2,       cy - s - s / 2 - g, s, s, "▲", "dpad_up");
    draw_arrow_button(cx - s / 2,       cy + s / 2 + g,     s, s, "▼", "dpad_down");
    draw_arrow_button(cx - s - s / 2 - g, cy - s / 2,       s, s, "◀", "dpad_left");
    draw_arrow_button(cx + s / 2 + g,     cy - s / 2,       s, s, "▶", "dpad_right");
}

function draw_arrow_button(x, y, w, h, label, name)
{
    var pressed = is_btn_pressed(name);
    var r = 18;

    // 시안 글로우
    ctx.save();
    ctx.shadowColor = pressed ? "rgba(255, 240, 102, 0.7)" : "rgba(120, 200, 255, 0.45)";
    ctx.shadowBlur = pressed ? 18 : 14;
    ctx.shadowOffsetY = pressed ? 1 : 3;

    // 본체 그라데이션 (서리 낀 유리 — 거의 흰 톤)
    var grad = ctx.createLinearGradient(0, y, 0, y + h);
    if (pressed)
    {
        grad.addColorStop(0, "rgba(255, 245, 130, 0.85)");
        grad.addColorStop(1, "rgba(255, 215, 80, 0.70)");
    }
    else
    {
        grad.addColorStop(0, "rgba(235, 245, 255, 0.95)");
        grad.addColorStop(0.45, "rgba(195, 220, 245, 0.92)");
        grad.addColorStop(1, "rgba(155, 195, 230, 0.90)");
    }
    fill_round_rect(x, y, w, h, r, grad);
    ctx.restore();

    // 상단 강한 광택 (글로시 유리)
    if (!pressed)
    {
        ctx.save();
        round_rect_path(x, y, w, h, r);
        ctx.clip();
        // 상단 1/2 라이트
        var hi = ctx.createLinearGradient(0, y, 0, y + h * 0.55);
        hi.addColorStop(0, "rgba(255, 255, 255, 0.80)");
        hi.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = hi;
        ctx.fillRect(x, y, w, h);

        // 하단 살짝 푸른 그림자 (입체감)
        var lo = ctx.createLinearGradient(0, y + h * 0.6, 0, y + h);
        lo.addColorStop(0, "rgba(80, 130, 180, 0)");
        lo.addColorStop(1, "rgba(60, 110, 165, 0.25)");
        ctx.fillStyle = lo;
        ctx.fillRect(x, y, w, h);

        // 좌상단 미세 광점 (반짝임)
        var spec = ctx.createRadialGradient(
            x + w * 0.25, y + h * 0.22, 2,
            x + w * 0.25, y + h * 0.22, w * 0.35
        );
        spec.addColorStop(0, "rgba(255, 255, 255, 0.75)");
        spec.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = spec;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
    }

    // 외곽 (시안 + 화이트 강조)
    stroke_round_rect(x, y, w, h, r,
                      pressed ? COLORS.sweep_glow : "rgba(255, 255, 255, 0.95)",
                      pressed ? 4 : 2);

    // 화살표 (어두운 네이비 + 미세한 그림자)
    ctx.save();
    ctx.shadowColor = "rgba(255, 255, 255, 0.6)";
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = pressed ? "#3a2a05" : "#1a3d6e";
    ctx.font = "bold 42px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + w / 2, y + h / 2 + 2);
    ctx.textBaseline = "alphabetic";
    ctx.restore();
}

function render_ok_button()
{
    var cx = BTN_OK_CX;
    var cy = BTN_OK_CY;
    var r = BTN_OK_R;
    var pressed = is_btn_pressed("ok");

    // 그림자
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = pressed ? 8 : 22;
    ctx.shadowOffsetY = pressed ? 2 : 8;

    // 본체 라디얼 그라데이션
    var grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.05, cx, cy, r);
    if (pressed)
    {
        grad.addColorStop(0, "#fff2a3");
        grad.addColorStop(0.6, "#ffd84a");
        grad.addColorStop(1, "#c69319");
    }
    else
    {
        grad.addColorStop(0, "#ffe890");
        grad.addColorStop(0.6, "#ffc73a");
        grad.addColorStop(1, "#8e6212");
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 외곽
    ctx.strokeStyle = pressed ? "#fff066" : "rgba(255, 230, 130, 0.85)";
    ctx.lineWidth = pressed ? 6 : 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // 상단 하이라이트 (glossy)
    var hi = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.4, r * 0.05, cx - r * 0.2, cy - r * 0.4, r * 0.55);
    hi.addColorStop(0, "rgba(255, 255, 255, 0.55)");
    hi.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // 텍스트 (살짝 그림자)
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = "#3a2a05";
    ctx.font = "bold 50px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("OK", cx, cy + 2);
    ctx.textBaseline = "alphabetic";
    ctx.restore();
}

function render_pause_button()
{
    var x = BTN_PAUSE_X;
    var y = BTN_PAUSE_Y;
    var w = BTN_PAUSE_W;
    var h = BTN_PAUSE_H;
    var pressed = is_btn_pressed("pause");
    var r = h / 2;

    // 시안 글로우
    ctx.save();
    ctx.shadowColor = pressed ? "rgba(255, 240, 102, 0.7)" : "rgba(120, 200, 255, 0.5)";
    ctx.shadowBlur = pressed ? 20 : 14;

    var grad = ctx.createLinearGradient(0, y, 0, y + h);
    if (pressed)
    {
        grad.addColorStop(0, "rgba(255, 245, 130, 0.85)");
        grad.addColorStop(1, "rgba(255, 215, 80, 0.70)");
    }
    else
    {
        grad.addColorStop(0, "rgba(235, 245, 255, 0.95)");
        grad.addColorStop(0.45, "rgba(195, 220, 245, 0.92)");
        grad.addColorStop(1, "rgba(155, 195, 230, 0.90)");
    }
    fill_round_rect(x, y, w, h, r, grad);
    ctx.restore();

    // 상단 강한 광택
    if (!pressed)
    {
        ctx.save();
        round_rect_path(x, y, w, h, r);
        ctx.clip();
        var hi = ctx.createLinearGradient(0, y, 0, y + h * 0.5);
        hi.addColorStop(0, "rgba(255, 255, 255, 0.80)");
        hi.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = hi;
        ctx.fillRect(x, y, w, h);

        var lo = ctx.createLinearGradient(0, y + h * 0.6, 0, y + h);
        lo.addColorStop(0, "rgba(80, 130, 180, 0)");
        lo.addColorStop(1, "rgba(60, 110, 165, 0.25)");
        ctx.fillStyle = lo;
        ctx.fillRect(x, y, w, h);

        // 좌상단 광점
        var spec = ctx.createRadialGradient(
            x + 30, y + 14, 2,
            x + 30, y + 14, 40
        );
        spec.addColorStop(0, "rgba(255, 255, 255, 0.7)");
        spec.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = spec;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
    }

    // 외곽
    stroke_round_rect(x, y, w, h, r,
                      pressed ? COLORS.sweep_glow : "rgba(255, 255, 255, 0.95)",
                      pressed ? 3 : 2);

    // 일시정지 아이콘 (두 막대 — 어두운 네이비)
    var bar_h2 = h - 28;
    var bar_y1 = y + 14;
    fill_round_rect(x + 28, bar_y1, 10, bar_h2, 5, "rgba(20, 50, 88, 0.95)");
    fill_round_rect(x + 50, bar_y1, 10, bar_h2, 5, "rgba(20, 50, 88, 0.95)");

    // 텍스트
    ctx.save();
    ctx.shadowColor = "rgba(255, 255, 255, 0.6)";
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = "#1a3d6e";
    ctx.font = "bold 28px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("PAUSE", x + 80, y + h / 2 + 1);
    ctx.textBaseline = "alphabetic";
    ctx.restore();
}

// ===== 히트 테스트 =====

function rect_hit(px, py, rx, ry, rw, rh)
{
    return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
}

function circle_hit(px, py, cx, cy, r)
{
    var dx = px - cx;
    var dy = py - cy;
    return (dx * dx + dy * dy) <= (r * r);
}

// 현재 메뉴 상태 정보 (메뉴 아이템 히트 테스트용)
function current_menu_info()
{
    if (game_state === "title")
    {
        return { items: title_items, start_y: 690, spacing: 100, on_select: on_title_select };
    }
    if (game_state === "select_mode")
    {
        return { items: mode_items, start_y: 500, spacing: 110, on_select: on_select_mode_select };
    }
    if (game_state === "sound_settings")
    {
        return { items: sound_settings_items, start_y: 500, spacing: 110, on_select: on_sound_settings_select };
    }
    if (game_state === "exit_confirm")
    {
        return { items: exit_confirm_items, start_y: 510, spacing: 90, on_select: on_exit_confirm_select };
    }
    if (game_state === "paused")
    {
        return { items: pause_items, start_y: 430, spacing: 100, on_select: on_pause_select };
    }
    if (game_state === "game_over" && transition_timer >= TRANSITION_LOCK_FRAMES)
    {
        return { items: gameover_items, start_y: 560, spacing: 100, on_select: on_gameover_select };
    }
    return null;
}

// 터치 / 마우스 입력 — input.js 에서 호출
function handle_pointer_down(px, py)
{
    // 첫 입력 시 오디오 깨움
    audio_unlock_and_start_bgm();

    // Pause 버튼 (게임플레이 중)
    if (show_pause_button_for_state() &&
        rect_hit(px, py, BTN_PAUSE_X, BTN_PAUSE_Y, BTN_PAUSE_W, BTN_PAUSE_H))
    {
        press_button_visual("pause");
        handle_press(KEY_ESC);
        return;
    }

    // OK 버튼 (메뉴 상태에서만)
    if (show_ok_button_for_state() &&
        circle_hit(px, py, BTN_OK_CX, BTN_OK_CY, BTN_OK_R))
    {
        press_button_visual("ok");
        handle_press(KEY_OK);
        return;
    }

    // D-Pad — 표시되는 상태에서만 히트 테스트
    if (show_dpad_for_state())
    {
        var cx = BTN_DPAD_CX;
        var cy = BTN_DPAD_CY;
        var s = BTN_DPAD_SZ;
        var g = BTN_DPAD_GAP;

        if (rect_hit(px, py, cx - s / 2,         cy - s - s / 2 - g, s, s))
        {
            press_button_visual("dpad_up");
            handle_press(KEY_UP);
            return;
        }
        if (rect_hit(px, py, cx - s / 2,         cy + s / 2 + g,     s, s))
        {
            press_button_visual("dpad_down");
            handle_press(KEY_DOWN);
            return;
        }
        if (rect_hit(px, py, cx - s - s / 2 - g, cy - s / 2,         s, s))
        {
            press_button_visual("dpad_left");
            handle_press(KEY_LEFT);
            return;
        }
        if (rect_hit(px, py, cx + s / 2 + g,     cy - s / 2,         s, s))
        {
            press_button_visual("dpad_right");
            handle_press(KEY_RIGHT);
            return;
        }
    }

    // 게임플레이 중에는 UI 패널 (점수판 / 턴 / 스윕 에너지) 탭은 무시
    if (is_gameplay_state() && is_ui_panel_hit(px, py))
    {
        return;
    }

    // 게임플레이 중에는 그 외 영역 어디 탭해도 OK 동작 (공 발사 / 스윕 등)
    if (is_gameplay_state())
    {
        handle_press(KEY_OK);
        return;
    }

    // 메뉴 아이템 직접 탭 (메뉴 상태)
    var menu = current_menu_info();
    if (menu)
    {
        for (var i = 0; i < menu.items.length; i++)
        {
            var iy = menu.start_y + i * menu.spacing;
            if (rect_hit(px, py, canvas.width / 2 - 340, iy - 54, 680, 80))
            {
                menu_selection = i;
                sfx_play_confirm();
                menu.on_select(i);
                return;
            }
        }
    }

    // 종료 화면만 아무 곳이나 탭하면 OK (타이틀은 D-pad 중앙 탭 오작동 방지로 제외)
    if (game_state === "exit_screen")
    {
        handle_press(KEY_OK);
    }
}

// ===== 모던 UI 헬퍼 =====

// 라운드 사각형 패스
function round_rect_path(x, y, w, h, r)
{
    if (r > w / 2) r = w / 2;
    if (r > h / 2) r = h / 2;
    if (r < 0) r = 0;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function fill_round_rect(x, y, w, h, r, fill_style)
{
    round_rect_path(x, y, w, h, r);
    ctx.fillStyle = fill_style;
    ctx.fill();
}

function stroke_round_rect(x, y, w, h, r, stroke_style, line_w)
{
    round_rect_path(x, y, w, h, r);
    ctx.strokeStyle = stroke_style;
    ctx.lineWidth = line_w || 2;
    ctx.stroke();
}

// 스프라이트 이미지를 (cx, cy) 중심으로 size 크기만큼 그린다
function draw_sprite(name, cx, cy, size)
{
    var img = SPRITE_IMAGES[name];
    if (img && img.complete && img.naturalWidth > 0)
    {
        ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size);
    }
}

// 글래스 모피즘 패널
function draw_glass_panel(x, y, w, h, r)
{
    if (r === undefined) r = 18;

    // 드롭 섀도우
    ctx.save();
    ctx.shadowColor = COLORS.shadow_soft;
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 6;
    fill_round_rect(x, y, w, h, r, COLORS.panel_glass);
    ctx.restore();

    // 상단 라이트 그라데이션
    ctx.save();
    round_rect_path(x, y, w, h, r);
    ctx.clip();
    var grad = ctx.createLinearGradient(0, y, 0, y + h * 0.6);
    grad.addColorStop(0, COLORS.panel_hi);
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
    ctx.restore();

    // 외곽선
    stroke_round_rect(x, y, w, h, r, COLORS.panel_border, 1.5);
}

// 작은 빗자루 아이콘 (이모지 대체 — 메시지 패널 / 안내용)
function draw_mini_broom(x, y, scale)
{
    if (scale === undefined)
    {
        scale = 1;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // 손잡이 (갈색 나무)
    var hd_grad = ctx.createLinearGradient(0, -3, 0, 3);
    hd_grad.addColorStop(0, "#6e4a2a");
    hd_grad.addColorStop(0.5, "#4a2d18");
    hd_grad.addColorStop(1, "#2a1808");
    ctx.fillStyle = hd_grad;
    fill_round_rect(2, -3, 22, 6, 2, hd_grad);
    ctx.strokeStyle = "rgba(0, 0, 0, 0.6)";
    ctx.lineWidth = 0.8;
    stroke_round_rect(2, -3, 22, 6, 2, "rgba(0, 0, 0, 0.6)", 0.8);

    // 페룰 (황금 링)
    var fr_grad = ctx.createLinearGradient(0, -7, 0, 7);
    fr_grad.addColorStop(0, "#f5d260");
    fr_grad.addColorStop(0.5, "#d4a83a");
    fr_grad.addColorStop(1, "#a07e1c");
    ctx.fillStyle = fr_grad;
    ctx.fillRect(-2, -7, 4, 14);
    ctx.strokeStyle = "#7a5a18";
    ctx.lineWidth = 0.6;
    ctx.strokeRect(-2, -7, 4, 14);

    // 솔 (검정)
    ctx.fillStyle = "#2c1a0d";
    ctx.beginPath();
    ctx.moveTo(-2, -10);
    ctx.lineTo(-14, -12);
    ctx.lineTo(-14, 12);
    ctx.lineTo(-2, 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(0, 0, 0, 0.7)";
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // 솔 끝 황금 팁
    ctx.fillStyle = "#d4a83a";
    ctx.beginPath();
    ctx.moveTo(-14, -12);
    ctx.lineTo(-17, -10);
    ctx.lineTo(-17, 10);
    ctx.lineTo(-14, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#7a5a18";
    ctx.lineWidth = 0.6;
    ctx.stroke();

    ctx.restore();
}

// 작은 트로피 아이콘 (이모지 대체)
function draw_mini_trophy(x, y, scale)
{
    if (scale === undefined)
    {
        scale = 1;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // 컵 그라데이션 (황금)
    var cup_grad = ctx.createLinearGradient(0, -22, 0, 6);
    cup_grad.addColorStop(0, "#fff099");
    cup_grad.addColorStop(0.3, "#ffd84a");
    cup_grad.addColorStop(0.7, "#d49a1f");
    cup_grad.addColorStop(1, "#9a7016");

    // 손잡이 (좌/우)
    ctx.fillStyle = cup_grad;
    ctx.strokeStyle = "#7a5a10";
    ctx.lineWidth = 1.2;
    // 왼쪽 손잡이
    ctx.beginPath();
    ctx.ellipse(-15, -10, 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(-15, -10, 3, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // 오른쪽 손잡이
    ctx.fillStyle = cup_grad;
    ctx.beginPath();
    ctx.ellipse(15, -10, 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath();
    ctx.ellipse(15, -10, 3, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 컵 본체
    ctx.fillStyle = cup_grad;
    ctx.beginPath();
    ctx.moveTo(-12, -22);
    ctx.lineTo(12, -22);
    ctx.lineTo(10, 2);
    ctx.lineTo(-10, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#7a5a10";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 광택 라인
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-8, -20);
    ctx.lineTo(-6, 0);
    ctx.stroke();

    // 베이스
    ctx.fillStyle = cup_grad;
    fill_round_rect(-9, 2, 18, 4, 1, cup_grad);
    stroke_round_rect(-9, 2, 18, 4, 1, "#7a5a10", 1);

    // 받침대
    fill_round_rect(-12, 6, 24, 6, 2, cup_grad);
    stroke_round_rect(-12, 6, 24, 6, 2, "#7a5a10", 1);

    ctx.restore();
}

// 모던 BG — 아이스 아레나 (스포트라이트 + 관중석 실루엣)
// 그리기 함수 fn 을 오프스크린 캔버스에 한 번만 실행해 캐싱한다
function build_layer_cache(fn)
{
    var off = document.createElement("canvas");
    off.width = canvas.width;
    off.height = canvas.height;
    var prev_ctx = ctx;
    ctx = off.getContext("2d");
    fn();
    ctx = prev_ctx;
    return off;
}

// 정적 배경 — 최초 1회만 그려 캐시한 뒤 이후엔 이미지로 복사
function render_modern_bg()
{
    if (!bg_cache)
    {
        bg_cache = build_layer_cache(draw_modern_bg);
    }
    ctx.drawImage(bg_cache, 0, 0);
}

// 배경 실제 그리기 — 경기장 그라데이션 / 조명 / 관중 (정적)
function draw_modern_bg()
{
    // 베이스 라디얼 그라데이션
    var grad = ctx.createRadialGradient(
        canvas.width / 2, canvas.height * 0.45, canvas.width * 0.1,
        canvas.width / 2, canvas.height * 0.45, canvas.width * 0.75
    );
    grad.addColorStop(0, COLORS.bg_top);
    grad.addColorStop(1, COLORS.bg_bot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 관중석 베이스 (어두운 띠 — 경기장 상부 구조물)
    var stand_grad = ctx.createLinearGradient(0, 175, 0, 295);
    stand_grad.addColorStop(0, "rgba(0, 5, 15, 0.55)");
    stand_grad.addColorStop(0.6, "rgba(0, 8, 22, 0.42)");
    stand_grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = stand_grad;
    ctx.fillRect(0, 175, canvas.width, 130);

    // 스포트라이트 빔 (상단에서 떨어지는 빛 — 더 또렷하게)
    var spots = [
        { x: canvas.width * 0.10, alpha: 0.22 },
        { x: canvas.width * 0.24, alpha: 0.15 },
        { x: canvas.width * 0.38, alpha: 0.20 },
        { x: canvas.width * 0.50, alpha: 0.26 },
        { x: canvas.width * 0.62, alpha: 0.20 },
        { x: canvas.width * 0.76, alpha: 0.15 },
        { x: canvas.width * 0.90, alpha: 0.22 }
    ];
    for (var i = 0; i < spots.length; i++)
    {
        var sp = spots[i];
        var beam = ctx.createLinearGradient(sp.x, 195, sp.x, 430);
        beam.addColorStop(0, "rgba(180, 220, 255, " + sp.alpha + ")");
        beam.addColorStop(0.7, "rgba(160, 205, 245, " + (sp.alpha * 0.4) + ")");
        beam.addColorStop(1, "rgba(160, 205, 245, 0)");
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(sp.x - 32, 195);
        ctx.lineTo(sp.x + 32, 195);
        ctx.lineTo(sp.x + 240, 430);
        ctx.lineTo(sp.x - 240, 430);
        ctx.closePath();
        ctx.fill();
    }

    // 스포트라이트 광원 점 (밝은 별 같은 광원)
    for (var k = 0; k < spots.length; k++)
    {
        var ld = spots[k];
        var glow = ctx.createRadialGradient(ld.x, 200, 1, ld.x, 200, 22);
        glow.addColorStop(0, "rgba(255, 255, 255, 1.0)");
        glow.addColorStop(0.2, "rgba(220, 240, 255, 0.9)");
        glow.addColorStop(0.6, "rgba(180, 220, 255, 0.30)");
        glow.addColorStop(1, "rgba(180, 220, 255, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(ld.x - 24, 200 - 24, 48, 48);
    }

    // 관중석 실루엣 (좌우 + 중앙 분산 — 머리만 빼곡히 살짝)
    ctx.save();
    var crowd_y = 268;
    // 좌측 그룹
    for (var c1 = 0; c1 < 24; c1++)
    {
        var cx1 = 30 + c1 * 22 + ((c1 % 2) * 4);
        var cs1 = 5 + ((c1 * 13) % 4);
        ctx.fillStyle = "rgba(0, 0, 0, " + (0.32 + ((c1 * 7) % 5) * 0.04) + ")";
        ctx.beginPath();
        ctx.arc(cx1, crowd_y + ((c1 % 3) * 2), cs1, 0, Math.PI * 2);
        ctx.fill();
    }
    // 우측 그룹
    for (var c2 = 0; c2 < 24; c2++)
    {
        var cx2 = canvas.width - 30 - c2 * 22 - ((c2 % 2) * 4);
        var cs2 = 5 + ((c2 * 11) % 4);
        ctx.fillStyle = "rgba(0, 0, 0, " + (0.32 + ((c2 * 5) % 5) * 0.04) + ")";
        ctx.beginPath();
        ctx.arc(cx2, crowd_y + ((c2 % 3) * 2), cs2, 0, Math.PI * 2);
        ctx.fill();
    }
    // 중앙 (희미하게 — 멀리 떨어진 관중)
    for (var c3 = 0; c3 < 32; c3++)
    {
        var cx3 = canvas.width * 0.32 + c3 * 22 + ((c3 % 2) * 3);
        var cs3 = 3 + ((c3 * 17) % 3);
        ctx.fillStyle = "rgba(0, 0, 0, " + (0.22 + ((c3 * 3) % 4) * 0.03) + ")";
        ctx.beginPath();
        ctx.arc(cx3, crowd_y + 4 + ((c3 % 2) * 2), cs3, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    // 하단 비네팅 (가장자리 어둠)
    var vign = ctx.createRadialGradient(
        canvas.width / 2, canvas.height * 0.55, canvas.width * 0.4,
        canvas.width / 2, canvas.height * 0.55, canvas.width * 0.75
    );
    vign.addColorStop(0, "rgba(0, 0, 0, 0)");
    vign.addColorStop(1, "rgba(0, 0, 0, 0.4)");
    ctx.fillStyle = vign;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

window.onload = init;
