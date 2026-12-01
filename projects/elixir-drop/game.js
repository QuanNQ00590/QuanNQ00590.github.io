// 게임 상태 — 전역으로 관리
var canvas;
var ctx;
var current_scene = SCENE_TITLE;
var menu_index = 0;

// 게임 루프 핸들 — 광고 재생 중 cancelAnimationFrame 으로 중단할 수 있도록 전역에 보관
var raf_id = 0;

// ===== 정적 레이어 캐시 (오프스크린 캔버스) =====
// 매 프레임 다시 그리던 정적 요소들을 한 번만 그려두고 drawImage 로 합성한다.
// createLinearGradient / fillRect / 그림자 효과 등 비용이 큰 연산을 매 프레임 생략.
var bg_cache         = null;  // 전체 화면 배경 그라데이션
var play_ui_cache    = null;  // PLAY 씬의 정적 UI (박스 + 패널 + 라벨 + 진화 차트)
var pause_btn_cache  = null;  // 일시정지 버튼 (idle 상태)
var title_static_cache = null; // TITLE 씬의 정적 부분 (코너 + 타이틀 텍스트 + 액센트 라인 + 데모 박스 외곽 + 풋터)

// 점수 문자열 캐시 — format_number 의 정규식이 매 프레임 돌지 않도록 값이 바뀔 때만 갱신
var score_str_cache   = "0";
var score_str_last    = -1;
var best_str_cache    = "0";
var best_str_last     = -1;

// 점수를 콤마 형식 문자열로 변환 (값이 바뀌었을 때만 정규식 호출)
function get_score_str()
{
    if (score !== score_str_last)
    {
        score_str_last = score;
        score_str_cache = format_number(score);
    }
    return score_str_cache;
}
function get_best_str()
{
    if (best_score !== best_str_last)
    {
        best_str_last = best_score;
        best_str_cache = format_number(best_score);
    }
    return best_str_cache;
}

// SOUND 팝업 상태 — 메뉴에서 SOUND 클릭 시 열림 (모달 오버레이)
var sound_popup_open = false;
var sound_popup_index = 0;

// SOUND 팝업 레이아웃 상수 (한 곳에 모음, hit-test 도 동일 좌표 사용)
var SOUND_POPUP_W = 540;
var SOUND_POPUP_H = 420;
var SOUND_POPUP_X = (GAME_WIDTH - SOUND_POPUP_W) / 2;
var SOUND_POPUP_Y = (GAME_HEIGHT - SOUND_POPUP_H) / 2;
var SOUND_POPUP_ITEM_W = 420;
var SOUND_POPUP_ITEM_H = 78;
var SOUND_POPUP_ITEM_GAP = 14;
var SOUND_POPUP_ITEM_X = (GAME_WIDTH - SOUND_POPUP_ITEM_W) / 2;
var SOUND_POPUP_ITEM_TOP_Y = SOUND_POPUP_Y + 110;

// ===== 타이틀 화면 데모 (게임플레이 미리보기) =====
var DEMO_BOX_X = 720;
var DEMO_BOX_Y = 408;
var DEMO_BOX_W = 480;
var DEMO_BOX_H = 180;
var DEMO_GRAVITY  = 0.45;
var DEMO_FRICTION = 0.98;
var DEMO_BOUNCE   = 0.28;
var DEMO_LOOP_FRAMES = 820;  // 약 13.7초 사이클

var demo_potions = [];
var demo_pop_effects = [];
var demo_loop_time = 0;
var demo_drop_idx = 0;

// 데모 드롭 스케줄 — 빠른 템포로 다양한 단계를 떨어뜨려 머지 체인 시연
var DEMO_SCHEDULE =
[
    { t: 5,   tier: 0, xr: 0.30 },
    { t: 35,  tier: 0, xr: 0.42 },
    { t: 70,  tier: 0, xr: 0.55 },
    { t: 105, tier: 0, xr: 0.68 },
    { t: 145, tier: 1, xr: 0.38 },
    { t: 180, tier: 0, xr: 0.50 },
    { t: 215, tier: 0, xr: 0.62 },
    { t: 255, tier: 1, xr: 0.48 },
    { t: 295, tier: 0, xr: 0.35 },
    { t: 330, tier: 0, xr: 0.55 },
    { t: 375, tier: 2, xr: 0.45 },
    { t: 420, tier: 0, xr: 0.62 },
    { t: 460, tier: 1, xr: 0.40 },
    { t: 505, tier: 0, xr: 0.55 },
    { t: 545, tier: 0, xr: 0.42 },
    { t: 590, tier: 2, xr: 0.52 },
    { t: 640, tier: 1, xr: 0.60 },
    { t: 695, tier: 0, xr: 0.45 },
    { t: 740, tier: 0, xr: 0.55 }
];

var potions = [];
var current_tier = 0;
var next_tier    = 0;
var cursor_x     = GAME_WIDTH / 2;
var score        = 0;
var best_score   = 0;
var drop_cooldown = 0;
var pop_effects   = [];
var float_scores  = [];
var sparkles      = [];
var frame_count   = 0;
var game_over_timer  = 0;   // 폭발 연출 후 GAMEOVER 씬 전환까지의 카운트다운

// 흔들기 — 1판당 1번만 사용 가능, 빨간선이 천장이 되어 공을 막 흔드는 기능
var shake_used   = false;  // 이번 판에 이미 사용했는지
var shake_frames = 0;      // 흔들기 진행 중 남은 프레임 (>0 이면 흔들기 활성)
var SHAKE_DURATION = 120;  // 약 2초간 흔들기

// 플레이 중 일시정지 버튼 영역 (오른쪽 상단) — 통과 충분히 떨어진 위치
var PAUSE_BUTTON = { x: 1620, y: 50, w: 260, h: 100 };

// 화면 컨트롤 버튼 (왼쪽 컨트롤 패널 안) — 좌/우 이동과 드롭이 각각 별도 버튼
// LG StanbyME 등 터치/포인터 기반 환경에서 이동과 드롭이 명확히 분리되도록 함
var LEFT_BUTTON  = { x: 56,  y: 540, w: 126, h: 80 };
var RIGHT_BUTTON = { x: 198, y: 540, w: 126, h: 80 };
var DROP_BUTTON  = { x: 56,  y: 640, w: 268, h: 90 };

// 페이지 로드 후 게임을 초기화한다
window.addEventListener("load", init_game);

// 캔버스를 준비하고 입력/오디오/스케일링을 설정한 뒤 루프를 시작한다
function init_game()
{
    canvas = document.getElementById("game_canvas");

    // 모바일(iPhone/Android/iPad) — 세로 모드 전용 레이아웃 적용
    // PC / 스마트 TV 는 기존 1920x1080 가로 모드를 그대로 유지한다
    if (typeof APP !== "undefined" && APP.is_mobile && typeof apply_portrait_layout === "function")
    {
        apply_portrait_layout();
        // 캔버스 / 래퍼 크기를 세로 해상도로 갱신
        canvas.width  = GAME_WIDTH;
        canvas.height = GAME_HEIGHT;
        canvas.style.width  = GAME_WIDTH  + "px";
        canvas.style.height = GAME_HEIGHT + "px";
        var wrap = document.getElementById("game_wrap");
        if (wrap)
        {
            wrap.style.width  = GAME_WIDTH  + "px";
            wrap.style.height = GAME_HEIGHT + "px";
        }
    }

    // alpha:false — 배경을 항상 칠하므로 알파 합성 생략, TV/모바일 GPU 부담 감소
    // 옛 브라우저 호환을 위해 try/fallback
    try { ctx = canvas.getContext("2d", { alpha: false }); }
    catch (e) { ctx = canvas.getContext("2d"); }
    if (!ctx) { ctx = canvas.getContext("2d"); }

    setup_input(canvas);
    setup_audio();
    setup_scaling();
    init_sparkles();

    current_tier = pick_drop_tier();
    next_tier    = pick_drop_tier();

    raf_id = requestAnimationFrame(game_loop);
}

// 배경 별빛 입자 초기화 — 잔잔하고 절제된 분위기
function init_sparkles()
{
    var i;
    sparkles = [];
    for (i = 0; i < 38; i++)
    {
        sparkles.push(
        {
            x: Math.random() * GAME_WIDTH,
            y: Math.random() * GAME_HEIGHT,
            r: 0.4 + Math.random() * 1.4,
            phase: Math.random() * Math.PI * 2,
            speed: 0.008 + Math.random() * 0.025
        });
    }
}

// 창 크기에 맞추어 게임 영역을 비율 유지하면서 스케일한다
// AZE 플랫폼은 transform: scale() 사용 금지 (GD 광고 오버레이가 깨짐) — CSS zoom 사용
function setup_scaling()
{
    function do_scale()
    {
        var wrap = document.getElementById("game_wrap");
        var sx = window.innerWidth  / GAME_WIDTH;
        var sy = window.innerHeight / GAME_HEIGHT;
        var s = Math.min(sx, sy);
        wrap.style.zoom = s;
        // 스케일이 바뀌면 캔버스의 클라이언트 사각형도 바뀌므로 입력 좌표 캐시 무효화
        if (typeof invalidate_canvas_rect === "function") { invalidate_canvas_rect(); }
    }
    do_scale();
    window.addEventListener("resize", do_scale);
}

// 떨어뜨릴 물약 단계를 무작위로 고른다 (작은 단계에서만)
// 마지막으로 뽑은 단계와 연속 횟수 — 같은 색이 3연속으로 나오는 것을 방지
var last_drop_tier  = -1;
var last_drop_count = 0;

// 떨어뜨릴 물약 단계를 무작위로 고른다 (RED ~ GREEN, 즉 tier 0~3)
// 같은 색은 최대 2번까지만 연속, 세 번째는 반드시 다른 색이 나오도록 강제
function pick_drop_tier()
{
    var tier;
    if (last_drop_count >= 2)
    {
        // 이미 같은 색이 2번 연속 → 다른 색이 나올 때까지 다시 뽑음
        do
        {
            tier = Math.floor(Math.random() * (MAX_DROP_TIER + 1));
        }
        while (tier === last_drop_tier);
    }
    else
    {
        tier = Math.floor(Math.random() * (MAX_DROP_TIER + 1));
    }

    if (tier === last_drop_tier)
    {
        last_drop_count++;
    }
    else
    {
        last_drop_tier  = tier;
        last_drop_count = 1;
    }
    return tier;
}

// 메인 게임 루프 — 업데이트와 렌더를 반복한다
// 광고 재생 중에는 루프를 완전 중단 (비디오 끊김 방지) — 광고 종료 시 ad_resume() 가 재개
function game_loop()
{
    raf_id = requestAnimationFrame(game_loop);

    if (typeof GDSDK !== "undefined" && GDSDK.adPlaying)
    {
        cancelAnimationFrame(raf_id);
        raf_id = 0;
        return;
    }

    frame_count++;
    update();
    render();
    clear_one_shot_inputs();
}

// 씬 별로 업데이트 함수를 분기한다
function update()
{
    if      (current_scene === SCENE_TITLE)    { update_title(); }
    else if (current_scene === SCENE_PLAY)     { update_play(); }
    else if (current_scene === SCENE_PAUSE)    { update_pause(); }
    else if (current_scene === SCENE_GAMEOVER) { update_gameover(); }
}

// ===== 씬 전환 =====

function go_to(scene)
{
    // 플레이를 떠날 때 플레이 전용 시각 효과를 정리 (일시정지 화면에 떠 있는 점수가 박제되지 않도록)
    if (current_scene === SCENE_PLAY && scene !== SCENE_PLAY)
    {
        float_scores = [];
        pop_effects  = [];
    }
    sound_popup_open = false;  // 씬이 바뀔 때 팝업 닫기
    current_scene = scene;
    menu_index = 0;
    refresh_bgm(scene);
    if (scene === SCENE_TITLE) { init_demo(); }
}

function go_to_pause()
{
    go_to(SCENE_PAUSE);
}

function go_to_play()
{
    current_scene = SCENE_PLAY;
    refresh_bgm(SCENE_PLAY);
}

// ===== 메뉴 공통 =====

// 메뉴 항목의 화면 좌표를 계산한다 (입력 hit-test 와 렌더가 동일 좌표를 공유)
function get_menu_rect(top_y, index)
{
    return {
        x: (GAME_WIDTH - MENU_BTN_W) / 2,
        y: top_y + index * (MENU_BTN_H + MENU_BTN_GAP),
        w: MENU_BTN_W,
        h: MENU_BTN_H
    };
}

// 메뉴 입력 처리 (위/아래 이동, 클릭/엔터로 활성화)
function update_menu(menu, top_y)
{
    if (input_up_pressed   && menu_index > 0)               { menu_index--; }
    if (input_down_pressed && menu_index < menu.length - 1) { menu_index++; }

    // 마우스 hover 로 선택 위치 갱신
    if (input_pointer_moved)
    {
        var i;
        for (i = 0; i < menu.length; i++)
        {
            if (point_in_rect(input_pointer_x, input_pointer_y, get_menu_rect(top_y, i)))
            {
                menu_index = i;
                break;
            }
        }
    }

    // 클릭 — 항목 위면 즉시 활성화
    if (input_click_pending)
    {
        var j;
        for (j = 0; j < menu.length; j++)
        {
            if (point_in_rect(input_click_x, input_click_y, get_menu_rect(top_y, j)))
            {
                menu_index = j;
                activate_menu_item(menu[j].id);
                return;
            }
        }
    }

    // 엔터 / OK
    if (input_confirm_pressed)
    {
        activate_menu_item(menu[menu_index].id);
    }
}

// 게임을 실제로 시작/재시작한다 (광고 호출 후 콜백에서도 호출됨)
function begin_game()
{
    reset_game();
    go_to(SCENE_PLAY);
}

// 메뉴 항목 활성화 — id 기반으로 동작 결정
function activate_menu_item(id)
{
    if (id === "start" || id === "restart")
    {
        // 매 게임 시작마다 일반(interstitial) 광고 노출 후 시작
        if (typeof gdsdk_show_ad === "function")
        {
            gdsdk_show_ad(function() { begin_game(); });
        }
        else
        {
            begin_game();
        }
    }
    else if (id === "resume")
    {
        go_to_play();
    }
    else if (id === "home")
    {
        reset_game();
        go_to(SCENE_TITLE);
    }
    else if (id === "sound")
    {
        // SOUND 팝업 모달 열기
        sound_popup_open = true;
        sound_popup_index = 0;
    }
    else if (id === "shake")
    {
        // 흔들기 — 1판당 1번 무료, 그 이후엔 보상형 광고 시청 시 추가 사용 가능
        if (!shake_used)
        {
            shake_used = true;
            shake_frames = SHAKE_DURATION;
            go_to_play();
        }
        else if (typeof gdsdk_show_rewarded === "function")
        {
            // 무료 1회를 모두 쓴 상태 — 보상형 광고 시청 완료 시 흔들기 한 번 더 제공
            gdsdk_show_rewarded(
                function()
                {
                    shake_frames = SHAKE_DURATION;
                    go_to_play();
                },
                function() { /* 스킵 / 실패 — 흔들기 미실행 */ }
            );
        }
    }
    else if (id === "bgm")
    {
        bgm_on = !bgm_on;
        refresh_bgm(current_scene);
    }
    else if (id === "sfx")
    {
        sfx_on = !sfx_on;
    }
}

// ===== TITLE 씬 =====

function update_title()
{
    update_demo();
    // 팝업이 열려있으면 모든 입력을 팝업이 흡수
    if (sound_popup_open)
    {
        update_sound_popup();
        return;
    }
    update_menu(TITLE_MENU, TITLE_MENU_TOP_Y);
}

// ===== PAUSE 씬 =====

function update_pause()
{
    // 팝업이 열려있으면 모든 입력을 팝업이 흡수 (ESC 는 팝업 닫기)
    if (sound_popup_open)
    {
        update_sound_popup();
        return;
    }
    // ESC — 일시정지 해제
    if (input_pause_pressed)
    {
        go_to_play();
        return;
    }
    update_menu(PAUSE_MENU, PAUSE_MENU_TOP_Y);
}

// ===== GAMEOVER 씬 =====

function update_gameover()
{
    update_menu(GAMEOVER_MENU, GAMEOVER_MENU_TOP_Y);
}

// ===== PLAY 씬 =====

function update_play()
{
    // 게임 오버 폭발 연출 중 — 입력 무시, 효과만 진행하며 카운트다운
    if (game_over_timer > 0)
    {
        game_over_timer--;
        update_pop_effects();
        update_float_scores();
        if (game_over_timer === 0)
        {
            go_to(SCENE_GAMEOVER);
        }
        return;
    }

    // 일시정지 입력이 가장 먼저 처리되며, 처리 후 같은 프레임의 드롭 입력은 무시된다
    if (input_pause_pressed)
    {
        go_to_pause();
        return;
    }

    // 흔들기 진행 중 — 드롭/커서 입력 무시, 매 프레임 임펄스 + 천장 효과만 처리
    if (shake_frames > 0)
    {
        update_shake();
        return;
    }

    // 클릭 처리 — UI 버튼들은 input.js 가 직접 플래그로 처리
    // 여기서 click_pending 은 플레이필드 통(BOX) 내부를 터치한 경우에만 드롭으로 인정
    // (점수 패널, 컨트롤 패널, 빈 영역 등 박스 밖 클릭은 무시)
    var click_was_drop = false;
    if (input_click_pending &&
        input_click_x >= BOX_X && input_click_x <= BOX_X + BOX_WIDTH &&
        input_click_y >= BOX_Y && input_click_y <= BOX_Y + BOX_HEIGHT)
    {
        cursor_x = input_click_x;
        click_was_drop = true;
    }

    // 좌우 이동 — 키보드 ←/→ 또는 화면 LEFT/RIGHT 버튼 (input.js 에서 통합됨)
    if (input_left)  { cursor_x -= CURSOR_SPEED; }
    if (input_right) { cursor_x += CURSOR_SPEED; }

    // 포인터 이동 (mousemove / touchmove) — 박스 X 컬럼 안에 있을 때만 커서가 따라감
    //  - 화면 좌/우 버튼을 누르고 있을 때는 이동 출처가 버튼이므로 포인터 무시
    //  - 박스 바깥(점수 패널, 빈 영역 등)에 마우스가 있을 때는 무시 — 그래야 LEFT/RIGHT 버튼을
    //    클릭/해제한 직후 마우스가 박스 밖에 있어도 커서가 끌려가지 않음
    //  - 박스 컬럼 안 (위쪽 드롭 미리보기 영역 포함)에서만 X 좌표를 따라감
    if (input_pointer_moved && ui_button_held === null &&
        input_pointer_x >= BOX_X && input_pointer_x <= BOX_X + BOX_WIDTH)
    {
        cursor_x = input_pointer_x;
    }

    // 커서 위치를 통 안쪽으로 제한
    var radius = POTION_TIERS[current_tier].radius;
    if (cursor_x < BOX_X + radius)              { cursor_x = BOX_X + radius; }
    if (cursor_x > BOX_X + BOX_WIDTH - radius)  { cursor_x = BOX_X + BOX_WIDTH - radius; }

    if (drop_cooldown > 0) { drop_cooldown--; }

    // 드롭 — 클릭이거나 엔터/OK
    if (click_was_drop || input_confirm_pressed)
    {
        try_drop();
    }

    update_physics();
    check_merges();
    update_pop_effects();
    update_float_scores();
    check_game_over();
}

function try_drop()
{
    if (drop_cooldown !== 0) { return; }
    spawn_potion(cursor_x, DROP_Y, current_tier);
    play_sfx("drop");
    current_tier = next_tier;
    next_tier    = pick_drop_tier();
    drop_cooldown = DROP_COOLDOWN_FRAMES;
}

// ===== 물리 / 머지 =====

function update_physics()
{
    var i, j, iter;
    var shaking = (shake_frames > 0);
    for (i = 0; i < potions.length; i++)
    {
        var p = potions[i];
        p.spawn_age++;
        p.vy += GRAVITY;
        p.vx *= FRICTION;
        p.x  += p.vx;
        p.y  += p.vy;
        resolve_walls(p);
        if (shaking) { resolve_shake_ceiling(p); }
    }
    // 안정성을 위해 충돌 해소를 여러 번 반복
    for (iter = 0; iter < 4; iter++)
    {
        for (i = 0; i < potions.length; i++)
        {
            for (j = i + 1; j < potions.length; j++)
            {
                resolve_collision(potions[i], potions[j]);
            }
            resolve_walls(potions[i]);
            if (shaking) { resolve_shake_ceiling(potions[i]); }
        }
    }
}

// 흔들기 중 위험선을 천장처럼 만든다 — 공이 빨간선 위로 절대 못 빠져나가게 함
function resolve_shake_ceiling(p)
{
    if (p.y - p.radius < DANGER_LINE_Y)
    {
        p.y = DANGER_LINE_Y + p.radius;
        if (p.vy < 0) { p.vy = -p.vy * BOUNCE; }
    }
}

// 흔들기 1프레임 — 통을 좌우로 흔드는 느낌의 양방향 임펄스 + 개별 랜덤 + 주기적 폭발
// 마지막 프레임에도 천장이 살아 있도록 shake_frames 감소는 맨 끝에서 처리
function update_shake()
{
    if (drop_cooldown > 0) { drop_cooldown--; }

    var i;
    // (1) 통 전체가 좌우로 진동하는 관성력 — 사인파, 모든 공에 같은 방향 적용
    var t = (SHAKE_DURATION - shake_frames);
    var sway = Math.sin(t * 0.4) * 9;

    // (2) 개별 공마다 강한 양방향 랜덤 — 진짜 "섞이는" 느낌의 핵심
    for (i = 0; i < potions.length; i++)
    {
        var p = potions[i];
        p.vx += sway + (Math.random() - 0.5) * 12;
        p.vy += (Math.random() - 0.5) * 8;
    }

    // (3) 18 프레임마다 폭발적 펄스 — 각 공이 서로 다른 방향으로 튕겨 더미를 부숨
    if (shake_frames % 18 === 0 && shake_frames > 1)
    {
        for (i = 0; i < potions.length; i++)
        {
            var p2 = potions[i];
            var angle = Math.random() * Math.PI * 2;
            var force = 9 + Math.random() * 6;
            p2.vx += Math.cos(angle) * force;
            p2.vy += Math.sin(angle) * force;
        }
    }

    update_physics();
    check_merges();
    update_pop_effects();
    update_float_scores();
    // 흔들기 중에는 게임오버 판정 생략 (천장이 위험선 위로 못 가게 막아주므로)

    // 마지막 프레임 — 천장이 풀린 다음 프레임에 깊은 곳의 공이 상승 속도로 빨간선을
    // 뚫고 올라가지 않도록, 위로 향하던 모든 속도를 0 으로 클램프
    if (shake_frames === 1)
    {
        var k;
        for (k = 0; k < potions.length; k++)
        {
            if (potions[k].vy < 0) { potions[k].vy = 0; }
        }
    }

    shake_frames--;
}

function check_merges()
{
    var i, j;
    var merged_any = false;
    for (i = 0; i < potions.length; i++)
    {
        for (j = i + 1; j < potions.length; j++)
        {
            var a = potions[i];
            var b = potions[j];
            if (a.tier !== b.tier)        { continue; }
            if (a.merging || b.merging)   { continue; }

            var dx = b.x - a.x;
            var dy = b.y - a.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            var min_dist = a.radius + b.radius;

            if (dist < min_dist)
            {
                a.merging = true;
                b.merging = true;
                merged_any = true;
                var mx = (a.x + b.x) * 0.5;
                var my = (a.y + b.y) * 0.5;

                if (a.tier >= POTION_TIERS.length - 1)
                {
                    // 무지개 + 무지개 — 무지개 생성 점수(60) 의 2배(120) 보너스
                    var bonus = POTION_TIERS[a.tier].score * 2;
                    score += bonus;
                    add_pop_effect(mx, my, a.radius * 1.3);
                    add_float_score(mx, my, "+" + bonus, "#fff8eb");
                }
                else
                {
                    var new_tier = a.tier + 1;
                    var gained = POTION_TIERS[new_tier].score;
                    score += gained;
                    spawn_potion(mx, my, new_tier);
                    add_pop_effect(mx, my, POTION_TIERS[new_tier].radius);
                    add_float_score(mx, my, "+" + gained, "#ffd060");
                }
            }
        }
    }
    if (merged_any) { play_sfx("merge"); }
    var alive = [];
    for (i = 0; i < potions.length; i++)
    {
        if (!potions[i].merging) { alive.push(potions[i]); }
    }
    potions = alive;
}

function spawn_potion(x, y, tier)
{
    potions.push(
    {
        x: x, y: y, vx: 0, vy: 0,
        radius: POTION_TIERS[tier].radius,
        tier: tier, merging: false, spawn_age: 0,
        passed_line: false  // 위험선 아래로 한번 내려간 적이 있는지 (게임오버 판정용)
    });
}

function add_pop_effect(x, y, r)
{
    pop_effects.push({ x: x, y: y, r: r, life: 24, max_life: 24 });
}

function update_pop_effects()
{
    var alive = [];
    var i;
    for (i = 0; i < pop_effects.length; i++)
    {
        pop_effects[i].life--;
        if (pop_effects[i].life > 0) { alive.push(pop_effects[i]); }
    }
    pop_effects = alive;
}

// 합치기 위치에 떠오르는 "+점수" 텍스트 추가
function add_float_score(x, y, text, color)
{
    float_scores.push({ x: x, y: y, text: text, color: color || "#ffe066", life: 70, max_life: 70 });
}

function update_float_scores()
{
    var alive = [];
    var i;
    for (i = 0; i < float_scores.length; i++)
    {
        var f = float_scores[i];
        f.life--;
        f.y -= 1.6;
        if (f.life > 0) { alive.push(f); }
    }
    float_scores = alive;
}

// 모든 포션이 충분히 정지한 상태에서만 위험선 검사 — 통과 시 폭발 연출 후 GAMEOVER 로 전환
// 게임오버 판정 — 단순한 룰
//  - 갓 떨어진 포션은 자연스럽게 위험선 위에서 시작하므로 처음에는 무시
//  - 일단 위험선 아래로 한 번 내려간 적이 있는 포션(passed_line=true) 이
//    다시 위험선 위로 올라가서 top 이 선에 닿으면 즉시 게임오버
function check_game_over()
{
    // 흔들기 중에는 천장 효과로 일시적으로 빨간선 위로 못 올라가므로 판정 생략
    if (shake_frames > 0) { return; }

    var i;
    for (i = 0; i < potions.length; i++)
    {
        var p = potions[i];
        var above_line = (p.y - p.radius < DANGER_LINE_Y);

        if (!p.passed_line)
        {
            // 아직 위험선을 통과한 적이 없는 포션 — 통과 여부만 갱신
            if (!above_line) { p.passed_line = true; }
        }
        else if (above_line)
        {
            // 통과 후 다시 올라옴 → 게임오버
            if (score > best_score) { best_score = score; }
            trigger_game_over();
            return;
        }
    }
}

// 게임 오버 — 모든 포션이 동시에 터지는 연출 후 잠시 뒤 GAMEOVER 씬으로
function trigger_game_over()
{
    var i;
    for (i = 0; i < potions.length; i++)
    {
        var p = potions[i];
        add_pop_effect(p.x, p.y, p.radius * 1.6);
        add_pop_effect(p.x + (Math.random() - 0.5) * p.radius * 0.6,
                       p.y + (Math.random() - 0.5) * p.radius * 0.6,
                       p.radius * 0.8);
    }
    play_sfx("gameover");
    if (score > best_score) { best_score = score; }
    potions = [];
    game_over_timer = 55;  // 약 0.9초간 폭발 보여준 뒤 전환
}

// 게임을 초기 상태로 되돌린다 (점수 / 물약 / 쿨다운 / 게임오버 타이머)
function reset_game()
{
    potions = [];
    pop_effects = [];
    float_scores = [];
    score = 0;
    drop_cooldown = DROP_COOLDOWN_FRAMES;
    current_tier = pick_drop_tier();
    next_tier    = pick_drop_tier();
    cursor_x = GAME_WIDTH / 2;
    game_over_timer = 0;
    shake_used = false;
    shake_frames = 0;
    last_drop_tier  = -1;
    last_drop_count = 0;
}

// ===== 렌더링 =====

function render()
{
    if (current_scene === SCENE_TITLE)
    {
        draw_title_screen();
        return;
    }

    // PLAY / PAUSE / GAMEOVER — 항상 게임 보드를 먼저 그린다
    draw_background();
    draw_sparkles();

    // 박스 + 패널 + 라벨 + 진화 차트는 한 번 그려둔 오프스크린 캔버스를 통째로 합성
    if (!play_ui_cache) { build_play_ui_cache(); }
    ctx.drawImage(play_ui_cache, 0, 0);

    draw_danger_line();

    var i;
    for (i = 0; i < potions.length; i++) { draw_potion(potions[i]); }
    draw_pop_effects();
    draw_float_scores();

    if (current_scene === SCENE_PLAY && game_over_timer === 0 && shake_frames === 0)
    {
        draw_cursor();
    }

    // 흔들기 진행 표시 — 박스 상단 위에 "SHAKE!" 펄스 텍스트
    if (current_scene === SCENE_PLAY && shake_frames > 0)
    {
        draw_shake_indicator();
    }

    // 동적 부분만 그리기 — 점수 숫자 + 액션 버튼
    draw_play_ui_dynamic();

    if (current_scene === SCENE_PLAY && game_over_timer === 0 && shake_frames === 0)
    {
        if (!pause_btn_cache) { build_pause_btn_cache(); }
        ctx.drawImage(pause_btn_cache, PAUSE_BUTTON.x, PAUSE_BUTTON.y);
    }

    if (current_scene === SCENE_PAUSE)    { draw_pause_screen(); }
    if (current_scene === SCENE_GAMEOVER) { draw_gameover_screen(); }
}

// 정적 PLAY UI 캐시 — 박스 + 양쪽 패널 + 정적 라벨 + 진화 차트를 한 번만 그려둔다
function build_play_ui_cache()
{
    play_ui_cache = document.createElement("canvas");
    play_ui_cache.width  = GAME_WIDTH;
    play_ui_cache.height = GAME_HEIGHT;
    var prev_ctx = ctx;
    ctx = play_ui_cache.getContext("2d");

    // 세로 모드 전용 렌더로 분기 — PC 모드는 아래 기존 코드 실행
    if (typeof PORTRAIT_MODE !== "undefined" && PORTRAIT_MODE && typeof build_play_ui_cache_portrait === "function")
    {
        build_play_ui_cache_portrait();
        ctx = prev_ctx;
        return;
    }

    // 메인 박스
    draw_box();

    // 좌측 점수 패널 + 정적 라벨
    draw_panel(40, 200, 300, 250);
    ctx.fillStyle = "rgba(255, 248, 235, 0.5)";
    ctx.font = "700 20px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("SCORE", 70, 226);

    ctx.strokeStyle = "rgba(255, 248, 235, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(70, 348);
    ctx.lineTo(310, 348);
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 248, 235, 0.42)";
    ctx.font = "700 17px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("BEST", 70, 366);

    // 좌측 컨트롤 패널 + 라벨
    draw_panel(40, 480, 300, 270);
    ctx.fillStyle = "rgba(255, 248, 235, 0.5)";
    ctx.font = "700 20px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("CONTROLS", 70, 502);

    // 우측 진화 차트 (정적)
    draw_tier_chart(1580, 210, 300, 770);

    ctx = prev_ctx;
}

// 일시정지 버튼 (idle 상태) 캐시 — 버튼 영역 크기의 작은 캔버스에 한 번만 그린다
function build_pause_btn_cache()
{
    pause_btn_cache = document.createElement("canvas");
    pause_btn_cache.width  = PAUSE_BUTTON.w;
    pause_btn_cache.height = PAUSE_BUTTON.h;
    var prev_ctx = ctx;
    ctx = pause_btn_cache.getContext("2d");

    // 캐시 좌표계 기준으로 그리기 위해 PAUSE_BUTTON 의 x/y 만큼 좌표를 옮긴다
    var ox = -PAUSE_BUTTON.x;
    var oy = -PAUSE_BUTTON.y;
    ctx.translate(ox, oy);
    draw_pause_button();

    ctx = prev_ctx;
}

// 배경 — 깊은 보라 ~ 밤하늘 톤의 절제된 그라데이션
// 첫 호출 때 오프스크린 캔버스에 한 번만 그리고 이후엔 drawImage 로 재사용
function draw_background()
{
    if (!bg_cache) { build_bg_cache(); }
    ctx.drawImage(bg_cache, 0, 0);
}

// 전체 화면 배경 그라데이션을 오프스크린 캔버스에 한 번 그려둔다
function build_bg_cache()
{
    bg_cache = document.createElement("canvas");
    bg_cache.width  = GAME_WIDTH;
    bg_cache.height = GAME_HEIGHT;
    var bctx = bg_cache.getContext("2d");
    var grad = bctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
    grad.addColorStop(0, "#2a1a55");
    grad.addColorStop(1, "#0a0420");
    bctx.fillStyle = grad;
    bctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
}

// 가운데 통 — 따뜻한 톤의 프로스티드 글래스 + 위쪽 미세 하이라이트
function draw_box()
{
    // 본체 — 따뜻한 톤의 옅은 fill
    ctx.fillStyle = "rgba(255, 248, 235, 0.06)";
    ctx.fillRect(BOX_X, BOX_Y, BOX_WIDTH, BOX_HEIGHT);

    // 위쪽 미세한 빛 — 유리 느낌
    var grad = ctx.createLinearGradient(0, BOX_Y, 0, BOX_Y + 60);
    grad.addColorStop(0, "rgba(255, 248, 235, 0.12)");
    grad.addColorStop(1, "rgba(255, 248, 235, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(BOX_X, BOX_Y, BOX_WIDTH, 60);

    // 좌 / 우 / 바닥 윤곽선
    ctx.strokeStyle = "rgba(255, 248, 235, 0.42)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(BOX_X - 1, BOX_Y);
    ctx.lineTo(BOX_X - 1, BOX_Y + BOX_HEIGHT + 1);
    ctx.lineTo(BOX_X + BOX_WIDTH + 1, BOX_Y + BOX_HEIGHT + 1);
    ctx.lineTo(BOX_X + BOX_WIDTH + 1, BOX_Y);
    ctx.stroke();
}

function draw_danger_line()
{
    if (shake_frames > 0)
    {
        // 흔들기 중 — 천장임을 알 수 있게 두꺼운 실선 + 따뜻한 외광
        ctx.save();
        ctx.shadowColor = "rgba(255, 170, 90, 0.6)";
        ctx.shadowBlur = 10;
        ctx.strokeStyle = "rgba(255, 200, 110, 0.95)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(BOX_X + 4, DANGER_LINE_Y);
        ctx.lineTo(BOX_X + BOX_WIDTH - 4, DANGER_LINE_Y);
        ctx.stroke();
        ctx.restore();
    }
    else
    {
        ctx.strokeStyle = "rgba(255, 110, 110, 0.55)";
        ctx.lineWidth = 2;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.moveTo(BOX_X + 4, DANGER_LINE_Y);
        ctx.lineTo(BOX_X + BOX_WIDTH - 4, DANGER_LINE_Y);
        ctx.stroke();
        ctx.setLineDash([]);
    }
}

// 흔들기 표시 — 박스 상단에 펄스되는 "SHAKE!" 텍스트
function draw_shake_indicator()
{
    if (shake_frames <= 0) { return; }
    var fade = Math.min(1, shake_frames / 25);  // 끝날 때 페이드 아웃
    var pulse = Math.sin(frame_count * 0.35) * 0.25 + 0.75;
    ctx.save();
    ctx.shadowColor = "rgba(255, 200, 100, 0.7)";
    ctx.shadowBlur = 22;
    ctx.fillStyle = "rgba(255, 220, 140, " + (fade * pulse).toFixed(3) + ")";
    ctx.font = "bold 56px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("💫  SHAKE!", BOX_X + BOX_WIDTH / 2, BOX_Y + 50);
    ctx.restore();
}

// 물약을 단순 구체로 그린다 — 내부 액체는 비스듬한 표면으로 찰랑임
function draw_potion(p)
{
    var tier = POTION_TIERS[p.tier];
    var r = p.radius;

    // 구체 — 색상 (또는 무지개 그라데이션)
    ctx.fillStyle = fill_for_tier(p.x, p.y, r, tier);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();

    // 액체 표면 — 안쪽 위쪽 빈 공간을 어둡게 칠해 비스듬히 찰랑이는 표면을 표현
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, r - 2, 0, Math.PI * 2);
    ctx.clip();

    var slosh_y = Math.sin(p.spawn_age * 0.09 + p.x * 0.02) * (r * 0.07);
    var slosh_t = Math.sin(p.spawn_age * 0.07 + p.x * 0.015) * (r * 0.22);
    var surface_y = p.y - r * 0.25 + slosh_y;

    // 표면 위 빈 공간
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.beginPath();
    ctx.moveTo(p.x - r * 2, surface_y - slosh_t);
    ctx.lineTo(p.x + r * 2, surface_y + slosh_t);
    ctx.lineTo(p.x + r * 2, p.y - r * 2);
    ctx.lineTo(p.x - r * 2, p.y - r * 2);
    ctx.closePath();
    ctx.fill();

    // 액체 표면 잔물결 — 큰 포션은 큰 step 으로, 작은 포션은 작은 step 으로 정점수 자동 조절
    // 기존 step=5 고정은 큰 포션에서 정점이 60개 가까이 되어 비용이 컸음
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.lineWidth = Math.max(2, r * 0.05);
    ctx.beginPath();
    var wave_step = Math.max(8, r * 0.15);  // 모든 크기에서 약 20 정점 내외
    var wx;
    var first = true;
    var wx_end = r * 1.5;
    var span = r * 3;
    var slosh_t2 = slosh_t * 2;
    var base_start = surface_y - slosh_t;
    var phase = p.spawn_age * 0.22;
    for (wx = -r * 1.5; wx <= wx_end; wx += wave_step)
    {
        var t = (wx + r * 1.5) / span;
        var base = base_start + slosh_t2 * t;
        var wave = Math.sin(wx * 0.25 + phase) * 2.5;
        var ly = base + wave;
        if (first) { ctx.moveTo(p.x + wx, ly); first = false; }
        else       { ctx.lineTo(p.x + wx, ly); }
    }
    ctx.stroke();

    ctx.restore();

    // 구체 윤곽 — 강한 흰색 테두리로 검은 포션도 잘 보이게
    ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
    ctx.lineWidth = Math.max(3, r * 0.09);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();

    // 광택 하이라이트 (왼쪽 위)
    ctx.fillStyle = "rgba(255, 255, 255, 0.32)";
    ctx.beginPath();
    ctx.arc(p.x - r * 0.4, p.y - r * 0.4, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
}

// 무지개 그라데이션의 색상 stop 정의
var RAINBOW_STOPS =
[
    [0.00, "#ff3b3b"],
    [0.17, "#ff8a1f"],
    [0.33, "#ffd83d"],
    [0.50, "#3fc257"],
    [0.67, "#2a8aff"],
    [0.83, "#9a3dd6"],
    [1.00, "#ff3bd1"]
];

function fill_for_tier(x, y, r, tier)
{
    if (tier.name === "rainbow")
    {
        var g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
        var i;
        for (i = 0; i < RAINBOW_STOPS.length; i++)
        {
            g.addColorStop(RAINBOW_STOPS[i][0], RAINBOW_STOPS[i][1]);
        }
        return g;
    }
    return tier.color;
}

function draw_cursor()
{
    var radius = POTION_TIERS[current_tier].radius;
    // 드롭 가이드 — 부드러운 점선
    ctx.strokeStyle = "rgba(255, 248, 235, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.moveTo(cursor_x, DROP_Y + radius);
    ctx.lineTo(cursor_x, BOX_Y + BOX_HEIGHT - 4);
    ctx.stroke();
    ctx.setLineDash([]);

    // 미리보기 포션 — 살짝 흔들림
    var bob = Math.sin(frame_count * 0.1) * 3;
    var preview = { x: cursor_x, y: DROP_Y + bob, radius: radius, tier: current_tier, spawn_age: frame_count };
    draw_potion(preview);
}

// 합치기 효과 — 따뜻한 크림 링이 부드럽게 퍼지며 사라짐
function draw_pop_effects()
{
    var i;
    for (i = 0; i < pop_effects.length; i++)
    {
        var p = pop_effects[i];
        var t = p.life / p.max_life;
        var rr = p.r * (1 + (1 - t) * 0.7);
        ctx.strokeStyle = "rgba(255, 232, 178, " + (t * 0.78) + ")";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rr, 0, Math.PI * 2);
        ctx.stroke();
    }
}

// 떠오르는 점수 텍스트 — 단단한 굵기, 미세한 빛
function draw_float_scores()
{
    var i;
    for (i = 0; i < float_scores.length; i++)
    {
        var f = float_scores[i];
        var alpha = Math.min(1, f.life / (f.max_life * 0.5));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.shadowColor = "rgba(255, 200, 130, 0.45)";
        ctx.shadowBlur = 10;
        ctx.font = "700 36px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
    }
}

// 배경 별빛 — 잔잔하게 깜빡이는 정적인 별
function draw_sparkles()
{
    var i;
    for (i = 0; i < sparkles.length; i++)
    {
        var s = sparkles[i];
        var twinkle = Math.sin(frame_count * s.speed + s.phase) * 0.5 + 0.5;
        var alpha = 0.08 + twinkle * 0.32;
        ctx.fillStyle = "rgba(255, 255, 255, " + alpha + ")";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
    }
}

// 플레이 화면 UI — 매 프레임 변하는 부분만 그린다
// 정적인 패널/라벨/차트는 play_ui_cache 오프스크린 캔버스가 담당
function draw_play_ui_dynamic()
{
    // 세로 모드 전용 렌더로 분기 — PC 모드는 아래 기존 코드 실행
    if (typeof PORTRAIT_MODE !== "undefined" && PORTRAIT_MODE && typeof draw_play_ui_dynamic_portrait === "function")
    {
        draw_play_ui_dynamic_portrait();
        return;
    }

    // 메인 점수 — 큰 굵은 골드 (값이 변할 때만 정규식 호출)
    ctx.fillStyle = "#ffd060";
    ctx.font = "700 70px sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.fillText(get_score_str(), 310, 252);

    // BEST 점수
    ctx.fillStyle = "rgba(255, 208, 96, 0.85)";
    ctx.font = "700 38px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(get_best_str(), 310, 388);

    // 좌/우 이동 버튼 (누르고 있는 동안 강조 — 상태에 따라 매 프레임 다시 그림)
    draw_action_button(LEFT_BUTTON,  "◀", input_left_ptr,  false);
    draw_action_button(RIGHT_BUTTON, "▶", input_right_ptr, false);

    // 드롭 버튼 — 주요 액션이므로 항상 골드 강조 (primary)
    draw_action_button(DROP_BUTTON,  "DROP", false, true);
}

// 화면 액션 버튼 — 누르는 동안 강조 (held), primary 면 항상 골드로 강조
function draw_action_button(rect, label, is_held, is_primary)
{
    draw_round_rect_path(rect.x, rect.y, rect.w, rect.h, 14);

    var label_color;
    if (is_held || is_primary)
    {
        // 강조 상태 — 따뜻한 골드 그라데이션
        var grad = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
        grad.addColorStop(0, "#ffe098");
        grad.addColorStop(1, "#d99a30");
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 248, 235, 0.85)";
        ctx.lineWidth = 2;
        ctx.stroke();
        label_color = "#1a0a3a";
    }
    else
    {
        // 기본 상태 — 옅은 글래스
        ctx.fillStyle = "rgba(255, 248, 235, 0.08)";
        ctx.fill();
        // 상단 미세 하이라이트
        ctx.save();
        draw_round_rect_path(rect.x, rect.y, rect.w, rect.h, 14);
        ctx.clip();
        var hl = ctx.createLinearGradient(0, rect.y, 0, rect.y + 26);
        hl.addColorStop(0, "rgba(255, 248, 235, 0.13)");
        hl.addColorStop(1, "rgba(255, 248, 235, 0)");
        ctx.fillStyle = hl;
        ctx.fillRect(rect.x, rect.y, rect.w, 26);
        ctx.restore();
        draw_round_rect_path(rect.x, rect.y, rect.w, rect.h, 14);
        ctx.strokeStyle = "rgba(255, 248, 235, 0.32)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        label_color = "rgba(255, 248, 235, 0.95)";
    }

    ctx.fillStyle = label_color;
    ctx.font = "700 32px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2);
}

// 숫자에 천 단위 구분 콤마를 붙인다 (예: 12345 → 12,345)
function format_number(n)
{
    return ("" + n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// 패널 — 따뜻한 글래스 + 상단 미세 하이라이트로 미묘한 깊이감
function draw_panel(x, y, w, h)
{
    // 본체
    draw_round_rect_path(x, y, w, h, 16);
    ctx.fillStyle = "rgba(255, 248, 235, 0.07)";
    ctx.fill();

    // 상단 안쪽 빛 — 글래스 텍스처
    ctx.save();
    draw_round_rect_path(x, y, w, h, 16);
    ctx.clip();
    var grad = ctx.createLinearGradient(0, y, 0, y + 50);
    grad.addColorStop(0, "rgba(255, 248, 235, 0.13)");
    grad.addColorStop(1, "rgba(255, 248, 235, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, 50);
    ctx.restore();

    // 외곽선
    draw_round_rect_path(x, y, w, h, 16);
    ctx.strokeStyle = "rgba(255, 248, 235, 0.24)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
}

function draw_round_rect_path(x, y, w, h, r)
{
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

function draw_pause_button()
{
    var b = PAUSE_BUTTON;
    draw_round_rect_path(b.x, b.y, b.w, b.h, 14);
    ctx.fillStyle = "rgba(255, 248, 235, 0.08)";
    ctx.fill();
    // 상단 미세 하이라이트
    ctx.save();
    draw_round_rect_path(b.x, b.y, b.w, b.h, 14);
    ctx.clip();
    var grad = ctx.createLinearGradient(0, b.y, 0, b.y + 30);
    grad.addColorStop(0, "rgba(255, 248, 235, 0.13)");
    grad.addColorStop(1, "rgba(255, 248, 235, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(b.x, b.y, b.w, 30);
    ctx.restore();
    draw_round_rect_path(b.x, b.y, b.w, b.h, 14);
    ctx.strokeStyle = "rgba(255, 248, 235, 0.32)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 248, 235, 0.95)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 30px sans-serif";
    ctx.fillText("II  PAUSE", b.x + b.w / 2, b.y + b.h / 2);
}

// 조합 차트 — 단계 사이를 잇는 chevron(>) 으로 진행 방향 표시
function draw_tier_chart(rx, ry, rw, rh)
{
    draw_panel(rx, ry, rw, rh);

    ctx.fillStyle = "rgba(255, 248, 235, 0.5)";
    ctx.font = "700 20px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("FORMULA", rx + rw / 2, ry + 26);

    var rows =
    [
        [0, 1, 2],   // Red, Orange, Yellow
        [3, 4, 5],   // Green, Blue, Indigo
        [6, 7],      // Purple, Black
        [8]          // Rainbow
    ];

    var chart_top = ry + 80;
    var row_h = 170;

    // 각 단계의 화면 좌표를 미리 계산 (chevron 그릴 때 같이 사용)
    var positions = [];
    var r_i, c_i;
    for (r_i = 0; r_i < rows.length; r_i++)
    {
        var items = rows[r_i];
        var cy = chart_top + r_i * row_h + 50;
        for (c_i = 0; c_i < items.length; c_i++)
        {
            var ratio = (c_i + 0.5) / items.length;
            positions[items[c_i]] = { x: rx + rw * ratio, y: cy };
        }
    }

    // 단계별 어느 행에 속하는지 미리 매핑 — 같은 행이면 직선, 다른 행이면 ㄹ 모양 stepped path
    var tier_row = [];
    var ri, ci;
    for (ri = 0; ri < rows.length; ri++)
    {
        for (ci = 0; ci < rows[ri].length; ci++)
        {
            tier_row[rows[ri][ci]] = ri;
        }
    }

    // 단계 진행 화살표 — 포션 아래에 먼저 그려서 라벨이 위에 깔끔하게 올라감
    var t;
    for (t = 0; t < positions.length - 1; t++)
    {
        if (tier_row[t] === tier_row[t + 1])
        {
            draw_chart_arrow_straight(positions[t], positions[t + 1]);
        }
        else
        {
            draw_chart_arrow_stepped(positions[t], positions[t + 1]);
        }
    }

    // 포션 + 라벨 그리기
    for (t = 0; t < POTION_TIERS.length; t++)
    {
        var pos = positions[t];
        var chart_potion =
        {
            x: pos.x, y: pos.y,
            radius: 30,
            tier: t,
            spawn_age: frame_count + t * 30
        };
        draw_potion(chart_potion);

        ctx.fillStyle = "rgba(255, 248, 235, 0.78)";
        ctx.font = "600 18px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(POTION_TIERS[t].label, pos.x, pos.y + 42);
    }
}

// ===== TITLE 씬 렌더 =====

function draw_title_screen()
{
    draw_background();
    draw_sparkles();
    draw_title_star_sparkles();

    // 정적 타이틀 요소들(코너 브래킷 4개 + 타이틀 텍스트 + 액센트 라인 2개 + 부제 + 데모 박스 외곽 + 풋터)
    // 매 프레임 shadowBlur 36 등의 비싼 연산을 반복하지 않도록 캐시 사용
    if (!title_static_cache) { build_title_static_cache(); }
    ctx.drawImage(title_static_cache, 0, 0);

    // 데모 — 동적 시뮬레이션 영역 (포션 + 머지 효과)
    draw_demo_dynamic();

    // 메뉴
    draw_menu(TITLE_MENU, TITLE_MENU_TOP_Y);

    // 팝업이 열려있으면 가장 위에 오버레이
    if (sound_popup_open) { draw_sound_popup(); }
}

// 타이틀 화면의 정적 부분을 오프스크린 캔버스에 한 번만 그려둔다
function build_title_static_cache()
{
    title_static_cache = document.createElement("canvas");
    title_static_cache.width  = GAME_WIDTH;
    title_static_cache.height = GAME_HEIGHT;
    var prev_ctx = ctx;
    ctx = title_static_cache.getContext("2d");

    // 세로 모드 — 타이틀 텍스트 Y 위치를 세로 비율에 맞게 내리고, 풋터는 터치 안내로 교체
    var is_portrait = (typeof PORTRAIT_MODE !== "undefined" && PORTRAIT_MODE);
    var accent1_y = is_portrait ? 300 : 150;
    var title_y   = is_portrait ? 400 : 218;
    var accent2_y = is_portrait ? 480 : 290;
    var sub_y     = is_portrait ? 530 : 330;

    // 네 모서리 골드 프레임
    draw_corner_bracket(78, 78,                1,  1);
    draw_corner_bracket(GAME_WIDTH - 78, 78,  -1,  1);
    draw_corner_bracket(78, GAME_HEIGHT - 78,  1, -1);
    draw_corner_bracket(GAME_WIDTH - 78, GAME_HEIGHT - 78, -1, -1);

    // 상단 장식 라인
    draw_title_accent_line(GAME_WIDTH / 2, accent1_y, 220);

    // 단일 라인 타이틀
    draw_title_oneline_gold("ELIXIR DROP", GAME_WIDTH / 2, title_y, 122);

    // 하단 장식 라인
    draw_title_accent_line(GAME_WIDTH / 2, accent2_y, 440);

    // 부제
    ctx.fillStyle = "rgba(255, 248, 235, 0.72)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "500 24px sans-serif";
    ctx.fillText("Drop   ·   Merge   ·   Evolve", GAME_WIDTH / 2, sub_y);

    // 데모 박스 외곽 + "HOW TO PLAY" 라벨 (정적 영역)
    ctx.fillStyle = "rgba(255, 248, 235, 0.55)";
    ctx.font = "700 16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("HOW TO PLAY", GAME_WIDTH / 2, DEMO_BOX_Y - 18);
    ctx.fillStyle = "rgba(255, 248, 235, 0.04)";
    ctx.fillRect(DEMO_BOX_X, DEMO_BOX_Y, DEMO_BOX_W, DEMO_BOX_H);
    ctx.strokeStyle = "rgba(255, 215, 130, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(DEMO_BOX_X, DEMO_BOX_Y, DEMO_BOX_W, DEMO_BOX_H);

    // 풋터 힌트 — 모바일은 터치 기반이므로 키보드 안내 대신 짧은 터치 힌트
    ctx.fillStyle = "rgba(255, 248, 235, 0.45)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 22px sans-serif";
    var footer = is_portrait ? "TAP MENU TO SELECT" : "↑ ↓   NAVIGATE        OK   SELECT";
    ctx.fillText(footer, GAME_WIDTH / 2, GAME_HEIGHT - 40);

    ctx = prev_ctx;
}

// 데모의 동적 부분만 그리기 — 박스 외곽/라벨은 캐시에 이미 포함됨
function draw_demo_dynamic()
{
    // 클립 후 포션 + 머지 효과 렌더 (외부로 빠져나가지 않도록)
    ctx.save();
    ctx.beginPath();
    ctx.rect(DEMO_BOX_X, DEMO_BOX_Y, DEMO_BOX_W, DEMO_BOX_H);
    ctx.clip();
    var i;
    for (i = 0; i < demo_potions.length; i++)
    {
        draw_potion(demo_potions[i]);
    }
    for (i = 0; i < demo_pop_effects.length; i++)
    {
        var pe = demo_pop_effects[i];
        var pt = pe.life / pe.max_life;
        var rr = pe.r * (1 + (1 - pt) * 0.8);
        ctx.strokeStyle = "rgba(255, 232, 178, " + (pt * 0.85) + ")";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pe.x, pe.y, rr, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.restore();
}

// ===== 타이틀 데모 — 실제 플레이를 작은 viewport 안에서 자동 시연 =====

function init_demo()
{
    demo_potions = [];
    demo_pop_effects = [];
    demo_loop_time = 0;
    demo_drop_idx = 0;
}

function add_demo_pop(x, y, r)
{
    demo_pop_effects.push({ x: x, y: y, r: r, life: 18, max_life: 18 });
}

function update_demo()
{
    demo_loop_time++;
    if (demo_loop_time >= DEMO_LOOP_FRAMES) { init_demo(); return; }

    // 스케줄에 도달한 항목 드롭
    while (demo_drop_idx < DEMO_SCHEDULE.length &&
           DEMO_SCHEDULE[demo_drop_idx].t <= demo_loop_time)
    {
        var d = DEMO_SCHEDULE[demo_drop_idx];
        demo_potions.push({
            x: DEMO_BOX_X + DEMO_BOX_W * d.xr,
            y: DEMO_BOX_Y + 12,
            vx: 0, vy: 0,
            radius: demo_radius(d.tier),
            tier: d.tier,
            merging: false,
            spawn_age: 0
        });
        demo_drop_idx++;
    }

    var i, j, iter;
    // 중력 + 벽
    for (i = 0; i < demo_potions.length; i++)
    {
        var p = demo_potions[i];
        p.spawn_age++;
        p.vy += DEMO_GRAVITY;
        p.vx *= DEMO_FRICTION;
        p.x += p.vx;
        p.y += p.vy;

        if (p.x - p.radius < DEMO_BOX_X)
        {
            p.x = DEMO_BOX_X + p.radius;
            p.vx = -p.vx * DEMO_BOUNCE;
        }
        if (p.x + p.radius > DEMO_BOX_X + DEMO_BOX_W)
        {
            p.x = DEMO_BOX_X + DEMO_BOX_W - p.radius;
            p.vx = -p.vx * DEMO_BOUNCE;
        }
        if (p.y + p.radius > DEMO_BOX_Y + DEMO_BOX_H)
        {
            p.y = DEMO_BOX_Y + DEMO_BOX_H - p.radius;
            p.vy = -p.vy * DEMO_BOUNCE;
            p.vx *= 0.9;
        }
    }

    // 충돌 해소 4회
    for (iter = 0; iter < 4; iter++)
    {
        for (i = 0; i < demo_potions.length; i++)
        {
            for (j = i + 1; j < demo_potions.length; j++)
            {
                demo_resolve_collision(demo_potions[i], demo_potions[j]);
            }
        }
    }

    // 같은 단계 머지 — 발생 시 황금 링 효과 추가
    var merged = false;
    for (i = 0; i < demo_potions.length; i++)
    {
        for (j = i + 1; j < demo_potions.length; j++)
        {
            var a = demo_potions[i], b = demo_potions[j];
            if (a.tier !== b.tier) { continue; }
            if (a.merging || b.merging) { continue; }
            var dx2 = b.x - a.x, dy2 = b.y - a.y;
            var minD = a.radius + b.radius;
            if (dx2 * dx2 + dy2 * dy2 < minD * minD)
            {
                a.merging = true;
                b.merging = true;
                var mx = (a.x + b.x) / 2;
                var my = (a.y + b.y) / 2;
                if (a.tier < POTION_TIERS.length - 1)
                {
                    var nt = a.tier + 1;
                    var new_r = demo_radius(nt);
                    demo_potions.push({
                        x: mx, y: my,
                        vx: 0, vy: 0,
                        radius: new_r, tier: nt,
                        merging: false, spawn_age: 0
                    });
                    add_demo_pop(mx, my, new_r * 1.1);
                }
                else
                {
                    add_demo_pop(mx, my, a.radius * 1.3);
                }
                merged = true;
            }
        }
    }
    if (merged)
    {
        var alive = [];
        for (i = 0; i < demo_potions.length; i++)
        {
            if (!demo_potions[i].merging) { alive.push(demo_potions[i]); }
        }
        demo_potions = alive;
    }

    // 데모 pop_effects 수명 갱신
    var alive_pops = [];
    var k;
    for (k = 0; k < demo_pop_effects.length; k++)
    {
        demo_pop_effects[k].life--;
        if (demo_pop_effects[k].life > 0) { alive_pops.push(demo_pop_effects[k]); }
    }
    demo_pop_effects = alive_pops;
}

function demo_radius(tier)
{
    // 메인 포션 반지름의 약 26% — 작은 viewport 안에서도 또렷이 보이는 크기
    return Math.max(9, POTION_TIERS[tier].radius * 0.26);
}

function demo_resolve_collision(a, b)
{
    var dx = b.x - a.x;
    var dy = b.y - a.y;
    var dist_sq = dx * dx + dy * dy;
    var min_dist = a.radius + b.radius;
    if (dist_sq >= min_dist * min_dist) { return; }
    if (dist_sq < 0.0001) { return; }
    var dist = Math.sqrt(dist_sq);
    var nx = dx / dist;
    var ny = dy / dist;
    var overlap = (min_dist - dist) * 0.5;
    a.x -= nx * overlap;
    a.y -= ny * overlap;
    b.x += nx * overlap;
    b.y += ny * overlap;
    var rvx = b.vx - a.vx;
    var rvy = b.vy - a.vy;
    var vn = rvx * nx + rvy * ny;
    if (vn > 0) { return; }
    var imp = -(1 + DEMO_BOUNCE) * vn * 0.5;
    a.vx -= imp * nx;
    a.vy -= imp * ny;
    b.vx += imp * nx;
    b.vy += imp * ny;
}

// ===== SOUND 팝업 (모달) =====

// 팝업 항목 i 의 사각형 좌표를 반환한다 (hit-test 와 렌더 동일 좌표)
function sound_popup_rect(i)
{
    return {
        x: SOUND_POPUP_ITEM_X,
        y: SOUND_POPUP_ITEM_TOP_Y + i * (SOUND_POPUP_ITEM_H + SOUND_POPUP_ITEM_GAP),
        w: SOUND_POPUP_ITEM_W,
        h: SOUND_POPUP_ITEM_H
    };
}

// 팝업 항목 활성화 (OK 또는 클릭)
function activate_sound_popup_item(id)
{
    if (id === "bgm")
    {
        bgm_on = !bgm_on;
        refresh_bgm(current_scene);
    }
    else if (id === "sfx")
    {
        sfx_on = !sfx_on;
    }
    else if (id === "close")
    {
        sound_popup_open = false;
        sound_popup_index = 0;
    }
}

// 팝업 입력 처리 — 위/아래로 항목 이동, OK 로 토글/닫기, ESC 또는 외부 클릭으로 닫기
function update_sound_popup()
{
    // ESC — 팝업 닫기
    if (input_pause_pressed)
    {
        sound_popup_open = false;
        sound_popup_index = 0;
        return;
    }

    if (input_up_pressed   && sound_popup_index > 0)                              { sound_popup_index--; }
    if (input_down_pressed && sound_popup_index < SOUND_POPUP_ITEMS.length - 1)   { sound_popup_index++; }

    // 마우스 hover 로 선택 위치 갱신
    if (input_pointer_moved)
    {
        var i;
        for (i = 0; i < SOUND_POPUP_ITEMS.length; i++)
        {
            if (point_in_rect(input_pointer_x, input_pointer_y, sound_popup_rect(i)))
            {
                sound_popup_index = i;
                break;
            }
        }
    }

    // 클릭 처리 — 항목 위면 활성화, 패널 바깥이면 닫기
    if (input_click_pending)
    {
        var j;
        for (j = 0; j < SOUND_POPUP_ITEMS.length; j++)
        {
            if (point_in_rect(input_click_x, input_click_y, sound_popup_rect(j)))
            {
                sound_popup_index = j;
                activate_sound_popup_item(SOUND_POPUP_ITEMS[j].id);
                return;
            }
        }
        var panel_rect = { x: SOUND_POPUP_X, y: SOUND_POPUP_Y, w: SOUND_POPUP_W, h: SOUND_POPUP_H };
        if (!point_in_rect(input_click_x, input_click_y, panel_rect))
        {
            sound_popup_open = false;
            sound_popup_index = 0;
        }
        return;
    }

    // 엔터 / OK
    if (input_confirm_pressed)
    {
        activate_sound_popup_item(SOUND_POPUP_ITEMS[sound_popup_index].id);
    }
}

// 팝업 렌더
function draw_sound_popup()
{
    // 배경 디머 — 뒤쪽이 충분히 어두워지면서 팝업으로 시선 집중
    ctx.fillStyle = "rgba(8, 4, 22, 0.82)";
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // 불투명 모달 패널 — 메뉴가 또렷이 보이도록 단색 진한 보라
    draw_round_rect_path(SOUND_POPUP_X, SOUND_POPUP_Y, SOUND_POPUP_W, SOUND_POPUP_H, 18);
    ctx.fillStyle = "#1a0f3a";
    ctx.fill();

    // 상단 안쪽 하이라이트 — 평평하지 않게 유리 느낌 살짝 가미
    ctx.save();
    draw_round_rect_path(SOUND_POPUP_X, SOUND_POPUP_Y, SOUND_POPUP_W, SOUND_POPUP_H, 18);
    ctx.clip();
    var hl_grad = ctx.createLinearGradient(0, SOUND_POPUP_Y, 0, SOUND_POPUP_Y + 70);
    hl_grad.addColorStop(0, "rgba(255, 248, 235, 0.16)");
    hl_grad.addColorStop(1, "rgba(255, 248, 235, 0)");
    ctx.fillStyle = hl_grad;
    ctx.fillRect(SOUND_POPUP_X, SOUND_POPUP_Y, SOUND_POPUP_W, 70);
    ctx.restore();

    // 골드 테두리
    draw_round_rect_path(SOUND_POPUP_X, SOUND_POPUP_Y, SOUND_POPUP_W, SOUND_POPUP_H, 18);
    ctx.strokeStyle = "rgba(255, 215, 130, 0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // 헤더 — 살짝 빛나는 골드 톤
    ctx.save();
    ctx.shadowColor = "rgba(255, 200, 100, 0.45)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#fff8eb";
    ctx.font = "700 36px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SOUND", GAME_WIDTH / 2, SOUND_POPUP_Y + 50);
    ctx.restore();

    // 구분선
    var sep_y = SOUND_POPUP_Y + 84;
    var sep_grad = ctx.createLinearGradient(SOUND_POPUP_X + 80, 0, SOUND_POPUP_X + SOUND_POPUP_W - 80, 0);
    sep_grad.addColorStop(0,   "rgba(255, 215, 130, 0)");
    sep_grad.addColorStop(0.5, "rgba(255, 215, 130, 0.6)");
    sep_grad.addColorStop(1,   "rgba(255, 215, 130, 0)");
    ctx.strokeStyle = sep_grad;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(SOUND_POPUP_X + 80, sep_y);
    ctx.lineTo(SOUND_POPUP_X + SOUND_POPUP_W - 80, sep_y);
    ctx.stroke();

    // 항목 버튼
    var i;
    for (i = 0; i < SOUND_POPUP_ITEMS.length; i++)
    {
        draw_menu_button(sound_popup_rect(i), SOUND_POPUP_ITEMS[i], i === sound_popup_index);
    }

    // 하단 ESC 안내
    ctx.fillStyle = "rgba(255, 248, 235, 0.5)";
    ctx.font = "600 18px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("ESC  CLOSE", GAME_WIDTH / 2, SOUND_POPUP_Y + SOUND_POPUP_H - 28);
}

// 화면 모서리에 얇은 골드 프레임 (┐ ┌ ┘ └ 모양) — 시선을 우아하게 가둠
// dx, dy: 안쪽을 향하는 방향 (모서리에서 아래/위 / 좌/우)
function draw_corner_bracket(x, y, dx, dy)
{
    var arm = 56;

    ctx.save();
    ctx.shadowColor = "rgba(255, 200, 100, 0.35)";
    ctx.shadowBlur = 5;
    ctx.strokeStyle = "rgba(255, 215, 130, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 두 갈래 직선이 모서리에서 만나는 L 형태
    ctx.beginPath();
    ctx.moveTo(x + arm * dx, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + arm * dy);
    ctx.stroke();

    // 모서리 정점에 작은 점 오너먼트
    ctx.fillStyle = "rgba(255, 215, 130, 0.9)";
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// 단일 라인 타이틀 — 굵은 serif + 어두운 외곽선 + 골드 수직 그라데이션 + 안쪽 상단 광택
function draw_title_oneline_gold(text, x, y, size)
{
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 " + size + "px serif";

    // 어두운 외곽선 + 따뜻한 외광
    ctx.save();
    ctx.shadowColor = "rgba(255, 195, 110, 0.7)";
    ctx.shadowBlur = 36;
    ctx.strokeStyle = "#4a1f08";
    ctx.lineWidth = 12;
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
    ctx.strokeText(text, x, y);
    ctx.restore();

    // 골드 수직 그라데이션 채움
    var grad = ctx.createLinearGradient(0, y - size * 0.55, 0, y + size * 0.55);
    grad.addColorStop(0,   "#fff4c2");
    grad.addColorStop(0.5, "#ffd060");
    grad.addColorStop(1,   "#b97216");
    ctx.fillStyle = grad;
    ctx.fillText(text, x, y);

    // 안쪽 상단 광택 — 글자 영역에만 마스킹
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    var hl = ctx.createLinearGradient(0, y - size * 0.5, 0, y);
    hl.addColorStop(0, "rgba(255, 255, 255, 0.4)");
    hl.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = hl;
    ctx.fillText(text, x, y);
    ctx.restore();
}

// 타이틀 아래 골드 액센트 라인 — 가운데가 진하고 양 끝이 페이드, 중앙에 작은 다이아몬드
function draw_title_accent_line(cx, y, width)
{
    var grad = ctx.createLinearGradient(cx - width / 2, 0, cx + width / 2, 0);
    grad.addColorStop(0,   "rgba(255, 215, 130, 0)");
    grad.addColorStop(0.5, "rgba(255, 215, 130, 0.85)");
    grad.addColorStop(1,   "rgba(255, 215, 130, 0)");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - width / 2, y);
    ctx.lineTo(cx + width / 2, y);
    ctx.stroke();

    // 중앙 작은 다이아몬드
    ctx.save();
    ctx.shadowColor = "rgba(255, 200, 100, 0.7)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = "#ffd060";
    var s = 5;
    ctx.beginPath();
    ctx.moveTo(cx, y - s);
    ctx.lineTo(cx + s, y);
    ctx.lineTo(cx, y + s);
    ctx.lineTo(cx - s, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

// 타이틀 주변 별빛 — 화면 중앙 시선을 방해하지 않도록 가장자리 위주로 배치
function draw_title_star_sparkles()
{
    var stars =
    [
        { x: 240,  y: 240, size: 7,  phase: 0.0 },
        { x: 1680, y: 240, size: 7,  phase: 1.0 },
        { x: 180,  y: 470, size: 6,  phase: 2.0 },
        { x: 1740, y: 470, size: 6,  phase: 0.6 },
        { x: 280,  y: 850, size: 8,  phase: 1.6 },
        { x: 1640, y: 850, size: 8,  phase: 3.0 },
        { x: 480,  y: 130, size: 5,  phase: 2.4 },
        { x: 1440, y: 130, size: 5,  phase: 3.6 }
    ];
    var i;
    for (i = 0; i < stars.length; i++)
    {
        var s = stars[i];
        var t = Math.sin(frame_count * 0.04 + s.phase) * 0.5 + 0.5;
        draw_star_sparkle(s.x, s.y, s.size * (0.65 + t * 0.4), 0.35 + t * 0.55);
    }
}

// 같은 행 인접 단계 사이의 직선 화살표 — 굵은 골드 라인 + 채움 삼각촉 + 따뜻한 광채
function draw_chart_arrow_straight(from, to)
{
    var dx = to.x - from.x;
    var dy = to.y - from.y;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 0.01) { return; }
    var ux = dx / len;
    var uy = dy / len;

    var clearance = 36;        // 포션 반지름(30) + 약간의 여유
    var arrowhead_len = 9;
    var sx = from.x + ux * clearance;
    var sy = from.y + uy * clearance;
    var tip_x = to.x - ux * clearance;
    var tip_y = to.y - uy * clearance;
    var ex = tip_x - ux * arrowhead_len;
    var ey = tip_y - uy * arrowhead_len;

    ctx.save();
    ctx.shadowColor = "rgba(255, 195, 90, 0.55)";
    ctx.shadowBlur = 8;
    ctx.strokeStyle = "#ffd060";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";

    // 라인
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    // 채움 삼각촉
    var px = -uy, py = ux;
    var half = 7;
    ctx.fillStyle = "#ffd060";
    ctx.beginPath();
    ctx.moveTo(tip_x, tip_y);
    ctx.lineTo(ex + px * half, ey + py * half);
    ctx.lineTo(ex - px * half, ey - py * half);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

// 행이 바뀌는 단계 사이의 ㄹ 형 stepped 화살표 — down → 가로 → down 으로 경로가 명확
function draw_chart_arrow_stepped(from, to)
{
    var below_offset    = 65;  // from 아래쪽 시작 위치 (라벨 아래로 충분히 내려감)
    var above_offset    = 32;  // to 위쪽 도착 위치 (포션 직전)
    var arrowhead_len   = 10;
    var corner_r        = 12;  // 모서리 둥글기 반경

    var sx = from.x;
    var sy = from.y + below_offset;
    var ex = to.x;
    var tip_y      = to.y - above_offset;
    var line_end_y = tip_y - arrowhead_len;
    var mid_y      = (sy + line_end_y) / 2;
    var dir_x      = (ex > sx) ? 1 : -1;  // 가로 진행 방향

    ctx.save();
    ctx.shadowColor = "rgba(255, 195, 90, 0.55)";
    ctx.shadowBlur = 8;
    ctx.strokeStyle = "#ffd060";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 둥근 모서리를 가진 ㄹ 형 경로 — quadraticCurveTo 로 코너 부드럽게
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, mid_y - corner_r);
    ctx.quadraticCurveTo(sx, mid_y, sx + corner_r * dir_x, mid_y);
    ctx.lineTo(ex - corner_r * dir_x, mid_y);
    ctx.quadraticCurveTo(ex, mid_y, ex, mid_y + corner_r);
    ctx.lineTo(ex, line_end_y);
    ctx.stroke();

    // 도착 지점에 아래를 향한 채움 삼각촉
    var half = 7;
    ctx.fillStyle = "#ffd060";
    ctx.beginPath();
    ctx.moveTo(ex, tip_y);
    ctx.lineTo(ex - half, line_end_y);
    ctx.lineTo(ex + half, line_end_y);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

// 4 갈래 별 모양 sparkle — 곡선으로 부드러운 광채
function draw_star_sparkle(x, y, size, alpha)
{
    ctx.fillStyle = "rgba(255, 235, 170, " + alpha + ")";
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.quadraticCurveTo(x + size * 0.18, y - size * 0.18, x + size, y);
    ctx.quadraticCurveTo(x + size * 0.18, y + size * 0.18, x, y + size);
    ctx.quadraticCurveTo(x - size * 0.18, y + size * 0.18, x - size, y);
    ctx.quadraticCurveTo(x - size * 0.18, y - size * 0.18, x, y - size);
    ctx.closePath();
    ctx.fill();
}

// ===== PAUSE 씬 렌더 =====

function draw_pause_screen()
{
    // 세로 모드 — 라벨/타이틀 Y 위치를 세로 화면 비율에 맞게 내림
    var is_portrait = (typeof PORTRAIT_MODE !== "undefined" && PORTRAIT_MODE);
    var label_y  = is_portrait ? 400 : 220;
    var title_y  = is_portrait ? 480 : 290;

    // 어두운 오버레이 (살짝의 블러 느낌)
    ctx.fillStyle = "rgba(10, 4, 24, 0.78)";
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // 라벨
    ctx.fillStyle = "rgba(255, 248, 235, 0.45)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 22px sans-serif";
    ctx.fillText("GAME PAUSED", GAME_WIDTH / 2, label_y);

    // 메인 타이틀 — 따뜻한 크림 + 부드러운 광채
    ctx.save();
    ctx.shadowColor = "rgba(255, 195, 110, 0.35)";
    ctx.shadowBlur = 22;
    ctx.fillStyle = "#fff8eb";
    ctx.font = "700 110px sans-serif";
    ctx.fillText("PAUSED", GAME_WIDTH / 2, title_y);
    ctx.restore();

    draw_menu(PAUSE_MENU, PAUSE_MENU_TOP_Y);

    // 풋터 — 모바일은 터치 중심이므로 키보드 안내 대신 짧은 힌트
    ctx.fillStyle = "rgba(255, 248, 235, 0.42)";
    ctx.font = "600 22px sans-serif";
    var footer = is_portrait ? "TAP MENU TO SELECT" : "↑ ↓   NAVIGATE       OK   SELECT       ESC   RESUME";
    ctx.fillText(footer, GAME_WIDTH / 2, GAME_HEIGHT - 50);

    // 팝업이 열려있으면 가장 위에 오버레이
    if (sound_popup_open) { draw_sound_popup(); }
}

// ===== GAMEOVER 씬 렌더 =====

function draw_gameover_screen()
{
    // 세로 모드 — 라벨/타이틀/점수 Y 위치를 세로 화면 비율에 맞게 재배치
    var is_portrait = (typeof PORTRAIT_MODE !== "undefined" && PORTRAIT_MODE);
    var label_y     = is_portrait ? 380 : 200;
    var title_y     = is_portrait ? 480 : 280;
    var divider_y   = is_portrait ? 580 : 372;
    var fscore_lbl  = is_portrait ? 620 : 400;
    var fscore_y    = is_portrait ? 720 : 475;

    ctx.fillStyle = "rgba(10, 4, 24, 0.82)";
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // 작은 상단 라벨
    ctx.fillStyle = "rgba(255, 248, 235, 0.45)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 22px sans-serif";
    ctx.fillText("ROUND COMPLETE", GAME_WIDTH / 2, label_y);

    // 메인 타이틀 — 단단한 굵기 + 따뜻한 빛
    ctx.save();
    ctx.shadowColor = "rgba(255, 195, 110, 0.4)";
    ctx.shadowBlur = 24;
    ctx.fillStyle = "#fff8eb";
    ctx.font = "700 104px sans-serif";
    ctx.fillText("GAME OVER", GAME_WIDTH / 2, title_y);
    ctx.restore();

    // 미세 구분선
    ctx.strokeStyle = "rgba(255, 248, 235, 0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(GAME_WIDTH / 2 - 120, divider_y);
    ctx.lineTo(GAME_WIDTH / 2 + 120, divider_y);
    ctx.stroke();

    // 점수 — 라벨 + 큰 숫자
    ctx.fillStyle = "rgba(255, 248, 235, 0.5)";
    ctx.font = "700 20px sans-serif";
    ctx.fillText("FINAL SCORE", GAME_WIDTH / 2, fscore_lbl);

    ctx.save();
    ctx.shadowColor = "rgba(255, 208, 96, 0.5)";
    ctx.shadowBlur = 20;
    ctx.fillStyle = "#ffd060";
    ctx.font = "700 92px sans-serif";
    ctx.fillText(get_score_str(), GAME_WIDTH / 2, fscore_y);
    ctx.restore();

    draw_menu(GAMEOVER_MENU, GAMEOVER_MENU_TOP_Y);
}

// ===== 메뉴 렌더 =====

function draw_menu(menu, top_y)
{
    var i;
    for (i = 0; i < menu.length; i++)
    {
        var rect = get_menu_rect(top_y, i);
        var is_selected = (menu_index === i);
        draw_menu_button(rect, menu[i], is_selected);
    }
}

// 메뉴 버튼 — 선택 시 따뜻한 크림 그라데이션, 비선택 시 얇은 글래스
function draw_menu_button(rect, item, is_selected)
{
    draw_round_rect_path(rect.x, rect.y, rect.w, rect.h, 18);

    var sub_color;
    if (is_selected)
    {
        var grad = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
        grad.addColorStop(0, "#fff8eb");
        grad.addColorStop(1, "#ffd5a5");
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 248, 235, 0.95)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#1a0a3a";
        sub_color = "rgba(26, 10, 58, 0.7)";
    }
    else
    {
        ctx.fillStyle = "rgba(255, 248, 235, 0.06)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 248, 235, 0.26)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = "rgba(255, 248, 235, 0.92)";
        sub_color = "rgba(255, 248, 235, 0.55)";
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // SHAKE 는 라벨 + 사용 제한 안내 두 줄로 표시
    if (item.id === "shake")
    {
        var main_color = ctx.fillStyle;
        ctx.font = "600 36px sans-serif";
        ctx.fillText(menu_label_for(item), rect.x + rect.w / 2, rect.y + rect.h / 2 - 12);

        ctx.fillStyle = sub_color;
        ctx.font = "500 16px sans-serif";
        // 무료 1회 사용 전: 안내, 사용 후: 보상형 광고 시청 안내
        var shake_sub = shake_used ? "(WATCH AD)" : "(ONCE PER GAME)";
        ctx.fillText(shake_sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 19);
        ctx.fillStyle = main_color;
    }
    else
    {
        ctx.font = "600 38px sans-serif";
        ctx.fillText(menu_label_for(item), rect.x + rect.w / 2, rect.y + rect.h / 2);
    }
}

// 토글 항목(BGM/SFX) 은 현재 상태를 라벨에 포함시킨다
function menu_label_for(item)
{
    if (item.id === "bgm")    { return "🔊  BGM:  " + (bgm_on ? "ON" : "OFF"); }
    if (item.id === "sfx")    { return "🎵  SFX:  " + (sfx_on ? "ON" : "OFF"); }
    if (item.id === "sound")  { return "🎚  SOUND";   }
    if (item.id === "shake")  { return shake_used ? "📺  SHAKE" : "💫  SHAKE"; }
    if (item.id === "close")  { return "✕  CLOSE";   }
    if (item.id === "back")   { return "↩  BACK";    }
    if (item.id === "start")   { return "▶  START";   }
    if (item.id === "resume")  { return "▶  RESUME";  }
    if (item.id === "restart") { return "🔄  RESTART"; }
    if (item.id === "home")    { return "🏠  HOME";    }
    if (item.id === "exit")    { return "🚪  EXIT";    }
    return item.label;
}
