// 벽 기본 패턴 10종 (속도 1배 기준)
var WALL_BASE_PATTERNS =
[
    [],  // 패턴 0: 없음
    [    // 패턴 1: 가로 1개
        { x:480, y:360, w:96, h:48, vx:1,  vy:0, min:144, max:816 }
    ],
    [    // 패턴 2: 가로+세로
        { x:480, y:312, w:96, h:48, vx:1,  vy:0, min:144, max:816 },
        { x:240, y:384, w:48, h:96, vx:0,  vy:1, min:240, max:480 }
    ],
    [    // 패턴 3: 가로 2개
        { x:480, y:288, w:96, h:48, vx: 1, vy:0, min:144, max:816 },
        { x:720, y:432, w:96, h:48, vx:-1, vy:0, min:144, max:816 }
    ],
    [    // 패턴 4: 가로 2개+세로 1개
        { x:480, y:312, w:96, h:48, vx: 1, vy:0, min:144, max:816 },
        { x:720, y:432, w:96, h:48, vx:-1, vy:0, min:144, max:816 },
        { x:240, y:384, w:48, h:96, vx:0,  vy:1, min:240, max:480 }
    ],
    [    // 패턴 5: 가로 2개+세로 1개 (반대)
        { x:336, y:312, w:96, h:48, vx: 1, vy:0, min:144, max:816 },
        { x:624, y:408, w:96, h:48, vx:-1, vy:0, min:144, max:816 },
        { x:480, y:360, w:48, h:96, vx:0,  vy:1, min:240, max:480 }
    ],
    [    // 패턴 6: 가로 2개+세로 2개
        { x:288, y:288, w:96, h:48, vx: 1, vy:0,  min:144, max:816 },
        { x:672, y:432, w:96, h:48, vx:-1, vy:0,  min:144, max:816 },
        { x:240, y:408, w:48, h:96, vx:0,  vy: 1, min:240, max:480 },
        { x:720, y:336, w:48, h:96, vx:0,  vy:-1, min:240, max:480 }
    ],
    [    // 패턴 7: 가로 2개+세로 2개 (교차)
        { x:288, y:288, w:96, h:48, vx: 1, vy:0,  min:144, max:816 },
        { x:480, y:336, w:48, h:96, vx:0,  vy: 1, min:192, max:528 },
        { x:672, y:408, w:96, h:48, vx:-1, vy:0,  min:144, max:816 },
        { x:720, y:312, w:48, h:96, vx:0,  vy: 1, min:192, max:528 }
    ],
    [    // 패턴 8: 가로 3개+세로 2개
        { x:240, y:288, w:96, h:48, vx: 1, vy:0,  min:144, max:816 },
        { x:480, y:312, w:48, h:96, vx:0,  vy: 1, min:192, max:528 },
        { x:720, y:432, w:96, h:48, vx:-1, vy:0,  min:144, max:816 },
        { x:240, y:432, w:48, h:96, vx:0,  vy:-1, min:192, max:528 },
        { x:480, y:408, w:96, h:48, vx: 1, vy:0,  min:144, max:816 }
    ],
    [    // 패턴 9: 가로 3개+세로 2개 (고속)
        { x:192, y:288, w:96, h:48, vx: 1, vy:0,  min:144, max:816 },
        { x:384, y:312, w:48, h:96, vx:0,  vy: 1, min:192, max:528 },
        { x:576, y:432, w:96, h:48, vx:-1, vy:0,  min:144, max:816 },
        { x:720, y:360, w:48, h:96, vx:0,  vy:-1, min:192, max:528 },
        { x:480, y:408, w:96, h:48, vx: 1, vy:0,  min:144, max:816 }
    ]
];

// 100스테이지 이동 벽 설정 생성
// 스테이지 0-9: 없음, 10-19: 패턴1, ..., 90-99: 패턴9
// 속도 배율: 1.0(스테이지1) → 3.5(스테이지100) 선형 증가
var STAGE_WALL_CONFIG = [];
for (var _wi = 0; _wi < 100; _wi++)
{
    var tier       = Math.floor(_wi / 10);
    var speed_mult = 1 + _wi / 40;
    var base       = WALL_BASE_PATTERNS[tier];
    var walls      = [];
    for (var _wj = 0; _wj < base.length; _wj++)
    {
        var wb = base[_wj];
        walls.push(
        {
            x:   wb.x,
            y:   wb.y,
            w:   wb.w,
            h:   wb.h,
            vx:  Math.round(wb.vx * speed_mult * 10) / 10,
            vy:  Math.round(wb.vy * speed_mult * 10) / 10,
            min: wb.min,
            max: wb.max
        });
    }
    STAGE_WALL_CONFIG.push(walls);
}

// 현재 스테이지 이동 벽 목록
var moving_walls   = [];
var wall_anim_tick = 0;

function init_moving_walls(stage_idx)
{
    moving_walls   = [];
    wall_anim_tick = 0;
    var cfg = STAGE_WALL_CONFIG[stage_idx] || [];
    for (var i = 0; i < cfg.length; i++)
    {
        var c = cfg[i];
        moving_walls.push({ x: c.x, y: c.y, w: c.w, h: c.h, vx: c.vx, vy: c.vy, min: c.min, max: c.max });
    }
}

function update_moving_walls()
{
    wall_anim_tick += 1;
    for (var i = 0; i < moving_walls.length; i++)
    {
        var w = moving_walls[i];
        w.x += w.vx;
        w.y += w.vy;
        if (w.vx !== 0)
        {
            if (w.x - w.w / 2 <= w.min) { w.x =  w.min + w.w / 2; w.vx = -w.vx; }
            if (w.x + w.w / 2 >= w.max) { w.x =  w.max - w.w / 2; w.vx = -w.vx; }
        }
        if (w.vy !== 0)
        {
            if (w.y - w.h / 2 <= w.min) { w.y = w.min + w.h / 2; w.vy = -w.vy; }
            if (w.y + w.h / 2 >= w.max) { w.y = w.max - w.h / 2; w.vy = -w.vy; }
        }
    }
}

function point_in_moving_walls(px, py)
{
    for (var i = 0; i < moving_walls.length; i++)
    {
        var w = moving_walls[i];
        if (px >= w.x - w.w / 2 && px <= w.x + w.w / 2 &&
            py >= w.y - w.h / 2 && py <= w.y + w.h / 2)
        {
            return true;
        }
    }
    return false;
}

function rect_vs_moving_walls(cx, cy, half)
{
    for (var i = 0; i < moving_walls.length; i++)
    {
        var w = moving_walls[i];
        if (Math.abs(cx - w.x) < half + w.w / 2 &&
            Math.abs(cy - w.y) < half + w.h / 2)
        {
            return true;
        }
    }
    return false;
}

// 이동 벽과 겹친 경우 탱크를 밀어내 분리
function push_out_of_moving_walls(entity, half)
{
    for (var i = 0; i < moving_walls.length; i++)
    {
        var w       = moving_walls[i];
        var ovlp_x  = (half + w.w / 2) - Math.abs(entity.x - w.x);
        var ovlp_y  = (half + w.h / 2) - Math.abs(entity.y - w.y);

        if (ovlp_x > 0 && ovlp_y > 0)
        {
            // 더 얕은 축 방향으로 밀어냄 (최소 분리)
            if (ovlp_x <= ovlp_y)
            {
                if (entity.x < w.x) entity.x -= ovlp_x;
                else                entity.x += ovlp_x;
            }
            else
            {
                if (entity.y < w.y) entity.y -= ovlp_y;
                else                entity.y += ovlp_y;
            }
        }
    }
}

function draw_moving_walls(ctx)
{
    for (var i = 0; i < moving_walls.length; i++)
    {
        var w      = moving_walls[i];
        var lx     = w.x - w.w / 2;
        var ty     = w.y - w.h / 2;
        var stripe;

        // 벽 본체 (주황색 경고 배리어)
        ctx.fillStyle = "#FF8F00";
        ctx.fillRect(lx, ty, w.w, w.h);

        // 경고 대각 줄무늬
        ctx.save();
        ctx.beginPath();
        ctx.rect(lx, ty, w.w, w.h);
        ctx.clip();
        ctx.strokeStyle = "rgba(0,0,0,0.3)";
        ctx.lineWidth   = 6;
        for (stripe = -w.h; stripe < w.w + w.h; stripe += 16)
        {
            ctx.beginPath();
            ctx.moveTo(lx + stripe, ty);
            ctx.lineTo(lx + stripe + w.h, ty + w.h);
            ctx.stroke();
        }
        ctx.restore();

        // 테두리 (고정색)
        ctx.strokeStyle = "#E65100";
        ctx.lineWidth   = 2;
        ctx.strokeRect(lx, ty, w.w, w.h);
    }
}

// 외벽 구멍 위치에만 통로 화살표 표시 (깜빡임 없음)
function draw_hole_arrows(ctx)
{
    if (cur_hole_mode === 0) return;

    var ts    = TILE_SIZE;
    var mid_r = Math.floor(MAP_ROWS / 2);
    var mid_c = Math.floor(MAP_COLS / 2);

    ctx.save();
    ctx.font         = "bold 18px Arial";
    ctx.textAlign    = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle    = "#4FC3F7";
    ctx.globalAlpha  = 0.85;

    if (cur_hole_mode >= 1)
    {
        var hy0 = (mid_r - 1) * ts + ts / 2;
        var hy1 = mid_r       * ts + ts / 2;
        ctx.fillText("◄", ts / 2,                          hy0);
        ctx.fillText("◄", ts / 2,                          hy1);
        ctx.fillText("►", (MAP_COLS - 1) * ts + ts / 2,    hy0);
        ctx.fillText("►", (MAP_COLS - 1) * ts + ts / 2,    hy1);
    }

    if (cur_hole_mode >= 3)
    {
        var hx0 = (mid_c - 1) * ts + ts / 2;
        var hx1 = mid_c       * ts + ts / 2;
        ctx.fillText("▲", hx0, ts / 2);
        ctx.fillText("▲", hx1, ts / 2);
        ctx.fillText("▼", hx0, (MAP_ROWS - 1) * ts + ts / 2);
        ctx.fillText("▼", hx1, (MAP_ROWS - 1) * ts + ts / 2);
    }

    ctx.restore();
}
