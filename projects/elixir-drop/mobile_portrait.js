// ==================================================
// 모바일 세로 모드 전용 레이아웃 + 렌더
// iPhone / Android / iPad 등에서만 활성화 — PC 모드는 건드리지 않는다
// 핵심: apply_portrait_layout() 가 호출되면 PORTRAIT_MODE = true 가 되고
//      게임의 모든 레이아웃 상수가 세로 모드 값으로 재할당된다.
//      이후 game.js 의 빌드/렌더 함수들은 PORTRAIT_MODE 분기로 세로 전용 렌더를 호출한다.
// ==================================================

var PORTRAIT_MODE = false;

// 세로 모드용 추가 UI 상수
var P_TOP_PAD       = 60;     // 상단 안전 영역
var P_PANEL_H       = 200;    // 상단 점수 + PAUSE 영역 높이
var P_FOOTER_PAD    = 60;     // 하단 안전 영역
var P_NEXT_BOX      = { x: 0, y: 0, w: 0, h: 0 }; // 하단 NEXT 미리보기 (apply 시 채워짐)
var P_CHART_BOX     = { x: 0, y: 0, w: 0, h: 0 }; // 하단 단계 차트 영역

// 세로 모드 레이아웃 적용 — init_game() 초기에 호출된다
function apply_portrait_layout()
{
    PORTRAIT_MODE = true;

    // ----- 캔버스 / 화면 -----
    GAME_WIDTH  = 1080;
    GAME_HEIGHT = 1920;

    // ----- 메인 박스 (플레이 영역) -----
    // BOX_Y 는 상단 점수 패널(Y=60~240) 과 드롭 미리보기 포션이 겹치지 않을 만큼 충분히 내려서 배치
    BOX_X       = 40;
    BOX_WIDTH   = 1000;
    BOX_Y       = 400;
    BOX_HEIGHT  = 1200;  // 박스 바닥(1600) 이하에 NEXT / 차트 영역 확보

    DANGER_LINE_Y = BOX_Y + 90;
    DROP_Y        = BOX_Y - 60;

    // ----- 상단 일시정지 버튼 (오른쪽 코너, 큰 터치 영역) -----
    PAUSE_BUTTON = { x: 820, y: 60, w: 200, h: 180 };

    // ----- 좌/우/드롭 UI 버튼 — 세로 모드에서는 사용 안 함 (터치 기반 직접 조작) -----
    LEFT_BUTTON  = { x: -2000, y: -2000, w: 0, h: 0 };
    RIGHT_BUTTON = { x: -2000, y: -2000, w: 0, h: 0 };
    DROP_BUTTON  = { x: -2000, y: -2000, w: 0, h: 0 };

    // ----- 메뉴 화면별 시작 Y -----
    TITLE_MENU_TOP_Y    = 1180;   // 타이틀 화면 메뉴 (3 항목)
    PAUSE_MENU_TOP_Y    = 600;    // 일시정지 메뉴 (4 항목)
    GAMEOVER_MENU_TOP_Y = 1100;   // 게임오버 메뉴 (2 항목)

    // ----- 메뉴 버튼 — 터치 친화적으로 크게 -----
    MENU_BTN_W   = 720;
    MENU_BTN_H   = 110;
    MENU_BTN_GAP = 28;

    // ----- SOUND 팝업 — 가로 1080 폭에 맞춰 중앙 정렬 -----
    SOUND_POPUP_X          = (GAME_WIDTH - SOUND_POPUP_W) / 2;
    SOUND_POPUP_Y          = (GAME_HEIGHT - SOUND_POPUP_H) / 2;
    SOUND_POPUP_ITEM_X     = (GAME_WIDTH - SOUND_POPUP_ITEM_W) / 2;
    SOUND_POPUP_ITEM_TOP_Y = SOUND_POPUP_Y + 110;

    // ----- 타이틀 데모 박스 — 타이틀과 메뉴 사이 영역 -----
    DEMO_BOX_W = 900;
    DEMO_BOX_H = 360;
    DEMO_BOX_X = (GAME_WIDTH - DEMO_BOX_W) / 2;
    DEMO_BOX_Y = 700;

    // ----- 하단 NEXT 미리보기 박스 -----
    P_NEXT_BOX  = { x: 40,  y: 1640, w: 240, h: 220 };
    // ----- 하단 단계 차트 영역 (NEXT 옆) -----
    P_CHART_BOX = { x: 300, y: 1640, w: 740, h: 220 };
}

// 점수 패널의 화면 좌표 (정적 캐시에 그릴 때 + 동적 텍스트가 같은 좌표 공유)
// 패널 하단(Y=240) 과 박스 상단의 드롭 미리보기 사이에 충분한 여백을 둔다
var P_SCORE_PANEL = { x: 40, y: 60, w: 760, h: 180 };

// 세로 모드 PLAY UI 정적 캐시 빌드 — game.js 의 build_play_ui_cache 가 PORTRAIT_MODE 일 때 호출
function build_play_ui_cache_portrait()
{
    // 메인 박스
    draw_box();

    // 상단 점수 패널
    draw_panel(P_SCORE_PANEL.x, P_SCORE_PANEL.y, P_SCORE_PANEL.w, P_SCORE_PANEL.h);

    // SCORE 라벨
    ctx.fillStyle = "rgba(255, 248, 235, 0.5)";
    ctx.font = "700 28px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("SCORE", P_SCORE_PANEL.x + 32, P_SCORE_PANEL.y + 22);

    // BEST 라벨 — SCORE 와 구분되도록 우측 컬럼에 배치
    ctx.fillStyle = "rgba(255, 248, 235, 0.42)";
    ctx.font = "700 24px sans-serif";
    ctx.fillText("BEST", P_SCORE_PANEL.x + 430, P_SCORE_PANEL.y + 28);

    // 좌/우 컬럼 분리 미세 선
    ctx.strokeStyle = "rgba(255, 248, 235, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(P_SCORE_PANEL.x + 410, P_SCORE_PANEL.y + 30);
    ctx.lineTo(P_SCORE_PANEL.x + 410, P_SCORE_PANEL.y + P_SCORE_PANEL.h - 30);
    ctx.stroke();

    // 하단 NEXT 미리보기 패널 (라벨만 정적)
    draw_panel(P_NEXT_BOX.x, P_NEXT_BOX.y, P_NEXT_BOX.w, P_NEXT_BOX.h);
    ctx.fillStyle = "rgba(255, 248, 235, 0.5)";
    ctx.font = "700 22px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText("NEXT", P_NEXT_BOX.x + P_NEXT_BOX.w / 2, P_NEXT_BOX.y + 16);

    // 하단 단계(진화) 차트 — 가로형 간소화 (한 줄)
    draw_tier_chart_horizontal(P_CHART_BOX.x, P_CHART_BOX.y, P_CHART_BOX.w, P_CHART_BOX.h);
}

// 세로 모드 동적 PLAY UI — 점수 숫자 + NEXT 미리보기 (좌/우/드롭 버튼은 그리지 않음)
function draw_play_ui_dynamic_portrait()
{
    // 메인 점수 — 큰 굵은 골드
    ctx.fillStyle = "#ffd060";
    ctx.font = "700 78px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(get_score_str(), P_SCORE_PANEL.x + 32, P_SCORE_PANEL.y + 90);

    // BEST 점수 — 우측 컬럼
    ctx.fillStyle = "rgba(255, 208, 96, 0.85)";
    ctx.font = "700 42px sans-serif";
    ctx.fillText(get_best_str(), P_SCORE_PANEL.x + 430, P_SCORE_PANEL.y + 95);

    // 하단 NEXT 미리보기 — 다음에 떨어질 포션
    var nb = P_NEXT_BOX;
    var next_radius = Math.min(POTION_TIERS[next_tier].radius * 0.6, 70);
    var next_preview =
    {
        x: nb.x + nb.w / 2,
        y: nb.y + 60 + nb.h / 2 - 30,
        radius: next_radius,
        tier: next_tier,
        spawn_age: frame_count + 17
    };
    draw_potion(next_preview);
}

// 세로 모드용 가로형 단계 차트 — 9 단계를 한 줄에 압축하여 배치
function draw_tier_chart_horizontal(rx, ry, rw, rh)
{
    draw_panel(rx, ry, rw, rh);

    ctx.fillStyle = "rgba(255, 248, 235, 0.5)";
    ctx.font = "700 22px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("FORMULA", rx + 22, ry + 16);

    var n = POTION_TIERS.length;
    // 좌측 라벨 폭(110)을 제외한 영역에 9 단계를 균등 배치
    var content_x = rx + 130;
    var content_w = rw - 150;
    var cy = ry + rh / 2 + 14;

    var i;
    var positions = [];
    for (i = 0; i < n; i++)
    {
        var ratio = (i + 0.5) / n;
        positions.push({ x: content_x + content_w * ratio, y: cy });
    }

    // 인접 단계 사이에 작은 골드 화살표
    for (i = 0; i < n - 1; i++)
    {
        draw_chart_mini_arrow(positions[i], positions[i + 1]);
    }

    // 포션 — 작은 사이즈로
    for (i = 0; i < n; i++)
    {
        var p =
        {
            x: positions[i].x, y: positions[i].y,
            radius: 22,
            tier: i,
            spawn_age: frame_count + i * 30
        };
        draw_potion(p);
    }
}

// 가로형 차트 사이의 짧은 골드 화살표
function draw_chart_mini_arrow(from, to)
{
    var dx = to.x - from.x;
    var ux = dx > 0 ? 1 : -1;
    var clearance = 26;
    var sx = from.x + ux * clearance;
    var tip_x = to.x - ux * clearance;

    ctx.save();
    ctx.shadowColor = "rgba(255, 195, 90, 0.45)";
    ctx.shadowBlur = 6;
    ctx.strokeStyle = "#ffd060";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(sx, from.y);
    ctx.lineTo(tip_x, to.y);
    ctx.stroke();

    // 작은 삼각촉
    ctx.fillStyle = "#ffd060";
    ctx.beginPath();
    ctx.moveTo(tip_x + ux * 6, to.y);
    ctx.lineTo(tip_x, to.y - 4);
    ctx.lineTo(tip_x, to.y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}
