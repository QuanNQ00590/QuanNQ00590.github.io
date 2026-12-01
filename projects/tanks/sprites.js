// 게임에 사용되는 모든 스프라이트 경로 / 색상 설정
var SPRITES =
{
    player_tank:  "assets/player_tank.png",
    enemy_tank:   "assets/enemy_tank.png",
    brick_sheet:  "assets/brick_sheet.png",
    bullet_sheet: "assets/bullet_sheet.png",
    eagle_sheet:  "assets/eagle_sheet.png",
    steel_color:  "#1E2B33",
    grass_color:  "#66BB6A",
    ground_color: "#1C2214",
    brick_colors: ["#C0732A", "#A85020", "#8A3810", "#6A2000"]
};

// -------------------------------------------------------
// 벽돌 시트 크롭 (244×244 이미지 기준)
// 상단 5종: 정상 벽돌 (타일 위치별로 다양하게 표시)
// 하단 3종: 피격 손상 단계 (HP 줄수록 더 파괴된 이미지)
// HP=0 → 타일 소멸
// -------------------------------------------------------
var BRICK_INTACT_CROPS =    // 상단 5개 (정상)
[
    { sx: 5,   sy: 5, sw: 42, sh: 108 },
    { sx: 52,  sy: 5, sw: 42, sh: 108 },
    { sx: 99,  sy: 5, sw: 42, sh: 108 },
    { sx: 146, sy: 5, sw: 42, sh: 108 },
    { sx: 193, sy: 5, sw: 42, sh: 108 }
];

var BRICK_DAMAGED_CROPS =   // 하단 3개 (손상 단계)
[
    { sx: 5,   sy: 127, sw: 74, sh: 108 },  // 피격1
    { sx: 84,  sy: 127, sw: 74, sh: 108 },  // 피격2
    { sx: 163, sy: 127, sw: 74, sh: 108 }   // 피격3 (직전)
];

// -------------------------------------------------------
// 포탄 크롭 (244×244, 4행×7열, 기본 방향: 왼쪽)
// 행1=주황(적), 행2=파랑(아군), 행3=빨강, 행4=폭발6프레임
// -------------------------------------------------------
var BULLET_CROPS =
{
    player: { sx: 8, sy: 65,  sw: 33, sh: 50 },
    enemy:  { sx: 8, sy: 10,  sw: 33, sh: 50 }
};

var EXPLOSION_CROPS =
[
    { sx: 8,   sy: 175, sw: 36, sh: 62 },
    { sx: 46,  sy: 175, sw: 38, sh: 62 },
    { sx: 86,  sy: 175, sw: 38, sh: 62 },
    { sx: 126, sy: 175, sw: 38, sh: 62 },
    { sx: 166, sy: 175, sw: 38, sh: 62 },
    { sx: 206, sy: 175, sw: 30, sh: 62 }
];

// -------------------------------------------------------
// 독수리 기지 크롭 (244×244, 2×2 배치)
// 좌상=온전, 우상=손상, 좌하=화염, 우하=파괴
// -------------------------------------------------------
var EAGLE_CROPS =
{
    intact:    { sx: 8,   sy: 8,   sw: 110, sh: 110 },
    damaged:   { sx: 128, sy: 8,   sw: 108, sh: 110 },
    burning:   { sx: 8,   sy: 130, sw: 110, sh: 106 },
    destroyed: { sx: 128, sy: 130, sw: 108, sh: 106 }
};

// -------------------------------------------------------
// 로드된 이미지 객체
// -------------------------------------------------------
var player_tank_img    = null;
var enemy_tank_img     = null;
var brick_sheet_img    = null;
var bullet_sheet_img   = null;
var eagle_sheet_img    = null;
var eagle_enemy_canvas = null;

// 이미지 로드 완료 여부 확인 (naturalWidth 체크로 실패 감지)
function img_ready(img)
{
    return img && img.complete && img.naturalWidth > 0;
}

// 탱크 이미지 로드
function init_tank_images()
{
    player_tank_img     = new Image();
    player_tank_img.src = SPRITES.player_tank;

    enemy_tank_img     = new Image();
    enemy_tank_img.src = SPRITES.enemy_tank;
}



// 벽돌 이미지 로드
function init_brick_image()
{
    brick_sheet_img     = new Image();
    brick_sheet_img.src = SPRITES.brick_sheet;
}

// 포탄 + 폭발 이미지 로드
function init_bullet_image()
{
    bullet_sheet_img     = new Image();
    bullet_sheet_img.src = SPRITES.bullet_sheet;
}

// 독수리 기지 이미지 로드
// 아군=원본, 적군=getImageData 성공 시 빨간 틴트 캔버스 / 실패 시 원본+붉은 오버레이
function init_eagle_image()
{
    eagle_sheet_img        = new Image();
    eagle_sheet_img.onload = function()
    {
        try
        {
            var w     = eagle_sheet_img.width;
            var h     = eagle_sheet_img.height;
            var c     = document.createElement("canvas");
            c.width   = w;
            c.height  = h;
            var c_ctx = c.getContext("2d");
            c_ctx.drawImage(eagle_sheet_img, 0, 0);
            var data  = c_ctx.getImageData(0, 0, w, h);
            var d     = data.data;
            for (var i = 0; i < d.length; i += 4)
            {
                if (d[i + 3] > 10)
                {
                    if (d[i] > 230 && d[i + 1] > 230 && d[i + 2] > 230)
                    {
                        d[i + 3] = 0;
                        continue;
                    }
                    d[i]     = Math.min(255, Math.floor(d[i] * 1.5));
                    d[i + 1] = Math.floor(d[i + 1] * 0.35);
                    d[i + 2] = Math.floor(d[i + 2] * 0.25);
                }
            }
            c_ctx.putImageData(data, 0, 0);
            eagle_enemy_canvas = c;
        }
        catch (err)
        {
            eagle_enemy_canvas = null;
        }
    };
    eagle_sheet_img.src = SPRITES.eagle_sheet;
}
