// 게임 제목
var GAME_TITLE = "ELIXIR DROP";

// 물약 단계별 이모지 (placeholder) — 나중에 이미지 경로로 교체할 수 있도록 한 곳에 모음
var POTION_SPRITES =
{
    red:     "🧪",
    orange:  "🧪",
    yellow:  "🧪",
    green:   "🧪",
    blue:    "🧪",
    indigo:  "🧪",
    purple:  "🧪",
    black:   "🧪",
    rainbow: "🌈"
};

// 단계별 정보 — RED → ORANGE → YELLOW → GREEN → BLUE → INDIGO → PURPLE → BLACK → RAINBOW
// 넓어진 통(1080px) 에 맞춰 다시 큼직하게 — 시각적 임팩트 ↑
var POTION_TIERS =
[
    { name: "red",     label: "RED",     radius: 32,  color: "#ff3b3b", score: 1   },
    { name: "orange",  label: "ORANGE",  radius: 44,  color: "#ff8a1f", score: 3   },
    { name: "yellow",  label: "YELLOW",  radius: 60,  color: "#ffd83d", score: 6   },
    { name: "green",   label: "GREEN",   radius: 78,  color: "#3fc257", score: 10  },
    { name: "blue",    label: "BLUE",    radius: 98,  color: "#2a8aff", score: 15  },
    { name: "indigo",  label: "INDIGO",  radius: 120, color: "#2b3a8a", score: 21  },
    { name: "purple",  label: "PURPLE",  radius: 144, color: "#9a3dd6", score: 30  },
    { name: "black",   label: "BLACK",   radius: 170, color: "#1a1a1a", score: 42  },
    { name: "rainbow", label: "RAINBOW", radius: 200, color: "#ffffff", score: 60  }
];

// 게임 영역 — TV 해상도 1920 x 1080
var GAME_WIDTH  = 1920;
var GAME_HEIGHT = 1080;

// 가운데 통 — 더 넓게 (1080px), 가운데 정렬
var BOX_WIDTH  = 1080;
var BOX_HEIGHT = 880;
var BOX_X      = (GAME_WIDTH - BOX_WIDTH) / 2;
var BOX_Y      = 160;

// 게임 오버 라인 (이 라인 위에 물약이 정지하면 게임 오버)
var DANGER_LINE_Y = BOX_Y + 90;

// 물약이 처음 떨어지는 Y 위치 (통 위쪽 바깥)
var DROP_Y = BOX_Y - 60;

// 물리 상수 — 초기 수박 게임 견본의 단순 값
var GRAVITY  = 0.6;
var FRICTION = 0.98;
var BOUNCE   = 0.3;

// 커서 이동 속도 (픽셀 / 프레임)
var CURSOR_SPEED = 12;

// 드롭 후 다음 드롭까지 쿨다운 (프레임)
var DROP_COOLDOWN_FRAMES = 20;

// 첫 드롭 가능 단계 — 0 부터 이 인덱스까지 무작위로 등장 (red ~ green)
var MAX_DROP_TIER = 3;

// 씬(scene) 식별자
var SCENE_TITLE    = "title";
var SCENE_PLAY     = "play";
var SCENE_PAUSE    = "pause";
var SCENE_GAMEOVER = "gameover";

// 메뉴 정의 — BGM/SFX 는 SOUND 서브메뉴로 통합
var TITLE_MENU =
[
    { id: "start", label: "START" },
    { id: "sound", label: "SOUND" }
];

var PAUSE_MENU =
[
    { id: "resume", label: "RESUME" },
    { id: "shake",  label: "SHAKE" },
    { id: "sound",  label: "SOUND" },
    { id: "home",   label: "HOME" }
];

// SOUND 클릭 시 팝업으로 표시되는 항목 — BGM/SFX 토글 + 닫기
var SOUND_POPUP_ITEMS =
[
    { id: "bgm" },
    { id: "sfx" },
    { id: "close" }
];

var GAMEOVER_MENU =
[
    { id: "restart", label: "RESTART" },
    { id: "home",    label: "HOME" }
];

// 메뉴 화면별 시작 Y 좌표 — 타이틀은 데모 viewport 자리를 위해 아래쪽으로 이동
var TITLE_MENU_TOP_Y    = 620;
var PAUSE_MENU_TOP_Y    = 380;
var GAMEOVER_MENU_TOP_Y = 620;

// 메뉴 버튼 크기
var MENU_BTN_W   = 540;
var MENU_BTN_H   = 90;
var MENU_BTN_GAP = 24;
