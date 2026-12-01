// 총알 속도
var BULLET_SPEED = 6;

// 총알 목록
var bullets = [];

// 폭발 이펙트 목록
var explosions = [];

// 총알 생성
function create_bullet(x, y, dir, owner)
{
    bullets.push(
    {
        x:     x,
        y:     y,
        dir:   dir,
        owner: owner,
        alive: true,
        size:  8
    });
}

// 총알 업데이트
function update_bullets()
{
    for (var i = 0; i < bullets.length; i++)
    {
        var b = bullets[i];
        if (!b.alive) continue;

        if (b.dir === "up")    b.y -= BULLET_SPEED;
        if (b.dir === "down")  b.y += BULLET_SPEED;
        if (b.dir === "left")  b.x -= BULLET_SPEED;
        if (b.dir === "right") b.x += BULLET_SPEED;

        // 이동 벽과 충돌 (파괴 불가)
        if (point_in_moving_walls(b.x, b.y))
        {
            b.alive = false;
            spawn_explosion(b.x, b.y, "small");
            continue;
        }

        // 맵 타일과 충돌
        var tc = px_to_tile(b.x, b.y);
        var t  = (tc.row >= 0 && tc.row < MAP_ROWS && tc.col >= 0 && tc.col < MAP_COLS)
                 ? map_data[tc.row][tc.col] : TILE.STEEL;

        if (t === TILE.STEEL)
        {
            b.alive = false;
            spawn_explosion(b.x, b.y, "small");
            continue;
        }

        if (t === TILE.BRICK)
        {
            hit_brick(tc.col, tc.row);
            b.alive = false;
            spawn_explosion(b.x, b.y, "small");
            continue;
        }

        // 아군 기지 피격 — 독수리 HP 차감
        if (t === TILE.BASE_P)
        {
            player_base_hp -= 1;
            b.alive = false;
            if (player_base_hp <= 0)
            {
                player_base_hp = 0;
                spawn_explosion(b.x, b.y, "big");
                on_player_base_destroyed();
            }
            else
            {
                spawn_explosion(b.x, b.y, "small");
            }
            continue;
        }

        // 적 기지 피격 — 아군 총알만 유효
        if (t === TILE.BASE_E)
        {
            b.alive = false;
            if (b.owner === "player")
            {
                enemy_base_hp -= 1;
                if (enemy_base_hp <= 0)
                {
                    enemy_base_hp = 0;
                    spawn_explosion(b.x, b.y, "big");
                    on_enemy_base_destroyed();
                }
                else
                {
                    spawn_explosion(b.x, b.y, "small");
                }
            }
            continue;
        }

        // 화면 밖 처리 (랩어라운드 또는 제거)
        var map_w = MAP_COLS * TILE_SIZE;
        var map_h = MAP_ROWS * TILE_SIZE;
        if (cur_wrap_mode >= 1)
        {
            if (b.x < 0)      b.x += map_w;
            if (b.x >= map_w) b.x -= map_w;
        }
        else if (b.x < 0 || b.x > map_w) { b.alive = false; }
        if (b.alive)
        {
            if (cur_wrap_mode >= 2)
            {
                if (b.y < 0)      b.y += map_h;
                if (b.y >= map_h) b.y -= map_h;
            }
            else if (b.y < 0 || b.y > map_h) { b.alive = false; }
        }
    }

    // 적 탱크와 충돌
    for (var j = 0; j < bullets.length; j++)
    {
        var bul = bullets[j];
        if (!bul.alive) continue;
        if (bul.owner === "player")
        {
            check_bullet_vs_enemies(bul);
        }
        else
        {
            check_bullet_vs_player(bul);
        }
    }

    // 죽은 총알 제거
    var alive_bullets = [];
    for (var k = 0; k < bullets.length; k++)
    {
        if (bullets[k].alive) alive_bullets.push(bullets[k]);
    }
    bullets = alive_bullets;

    // 폭발 이펙트 업데이트
    update_explosions();
}

// 폭발 파티클 생성 (방향별 불꽃 조각)
function make_exp_particles(ox, oy, size)
{
    var count  = (size === "big") ? 14 : 6;
    var spd    = (size === "big") ? 4.5 : 2.2;
    var parts  = [];
    for (var i = 0; i < count; i++)
    {
        var ang = (Math.PI * 2 / count) * i + (Math.random() - 0.5) * 0.5;
        var s   = spd * (0.6 + Math.random() * 0.8);
        parts.push(
        {
            x:     ox,
            y:     oy,
            vx:    Math.cos(ang) * s,
            vy:    Math.sin(ang) * s,
            r:     (size === "big") ? (4 + Math.random() * 5) : (2 + Math.random() * 3),
            life:  1.0,
            decay: 0.045 + Math.random() * 0.03
        });
    }
    return parts;
}

// 폭발 생성
function spawn_explosion(x, y, size)
{
    play_explosion_sound(size);
    var duration = (size === "big") ? 55 : 28;
    explosions.push(
    {
        x:         x,
        y:         y,
        size:      size,
        timer:     duration,
        max:       duration,
        particles: make_exp_particles(x, y, size)
    });
}

// 폭발 이펙트 업데이트
function update_explosions()
{
    var alive_exp = [];
    for (var i = 0; i < explosions.length; i++)
    {
        var exp = explosions[i];
        exp.timer -= 1;
        // 파티클 위치·수명 갱신
        for (var j = 0; j < exp.particles.length; j++)
        {
            var p  = exp.particles[j];
            p.x   += p.vx;
            p.y   += p.vy;
            p.vx  *= 0.92;
            p.vy  *= 0.92;
            p.life -= p.decay;
        }
        if (exp.timer > 0) alive_exp.push(exp);
    }
    explosions = alive_exp;
}

// 2D 총알 그리기 (방향에 맞춰 캡슐 형태로 렌더링)
function draw_bullets(ctx)
{
    for (var i = 0; i < bullets.length; i++)
    {
        var b = bullets[i];
        if (!b.alive) continue;

        var is_player = (b.owner === "player");
        var core_col  = is_player ? "#FFD700" : "#FF6D00";
        var glow_col  = is_player ? "rgba(255,230,80,0.45)" : "rgba(255,120,0,0.45)";
        var tail_col  = is_player ? "rgba(255,255,150,0.6)" : "rgba(255,180,50,0.6)";

        // 방향에 따른 총알 길이/너비 (긴 쪽이 이동 방향)
        var is_vert = (b.dir === "up" || b.dir === "down");
        var bw = is_vert ? 6 : 14;   // 총알 너비
        var bh = is_vert ? 14 : 6;   // 총알 높이

        ctx.save();
        ctx.translate(b.x, b.y);

        // 외곽 글로우
        ctx.fillStyle = glow_col;
        ctx.beginPath();
        ctx.arc(0, 0, bw * 1.4, 0, Math.PI * 2);
        ctx.fill();

        // 총알 본체 (둥근 사각형)
        var rx = -bw / 2;
        var ry = -bh / 2;
        var rad = Math.min(bw, bh) / 2;
        ctx.fillStyle = core_col;
        ctx.beginPath();
        ctx.moveTo(rx + rad, ry);
        ctx.lineTo(rx + bw - rad, ry);
        ctx.arcTo(rx + bw, ry, rx + bw, ry + rad, rad);
        ctx.lineTo(rx + bw, ry + bh - rad);
        ctx.arcTo(rx + bw, ry + bh, rx + bw - rad, ry + bh, rad);
        ctx.lineTo(rx + rad, ry + bh);
        ctx.arcTo(rx, ry + bh, rx, ry + bh - rad, rad);
        ctx.lineTo(rx, ry + rad);
        ctx.arcTo(rx, ry, rx + rad, ry, rad);
        ctx.closePath();
        ctx.fill();

        // 중앙 하이라이트
        ctx.fillStyle = "rgba(255,255,255,0.8)";
        ctx.beginPath();
        ctx.arc(-bw * 0.12, -bh * 0.12, rad * 0.55, 0, Math.PI * 2);
        ctx.fill();

        // 꼬리 (이동 반대 방향)
        ctx.fillStyle = tail_col;
        ctx.beginPath();
        if (b.dir === "up")
        {
            ctx.moveTo(-2, bh / 2);
            ctx.lineTo(2,  bh / 2);
            ctx.lineTo(0,  bh / 2 + 8);
        }
        else if (b.dir === "down")
        {
            ctx.moveTo(-2, -bh / 2);
            ctx.lineTo(2,  -bh / 2);
            ctx.lineTo(0,  -bh / 2 - 8);
        }
        else if (b.dir === "left")
        {
            ctx.moveTo(bw / 2, -2);
            ctx.lineTo(bw / 2,  2);
            ctx.lineTo(bw / 2 + 8, 0);
        }
        else
        {
            ctx.moveTo(-bw / 2, -2);
            ctx.lineTo(-bw / 2,  2);
            ctx.lineTo(-bw / 2 - 8, 0);
        }
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }

    draw_explosions(ctx);
}

// 2D 폭발 이펙트 그리기 (멀티레이어 불꽃 + 파티클 + 충격파)
function draw_explosions(ctx)
{
    for (var i = 0; i < explosions.length; i++)
    {
        var e     = explosions[i];
        var ratio = e.timer / e.max;        // 1.0→0.0
        var prog  = 1 - ratio;              // 0.0→1.0
        var r_max = (e.size === "big") ? 52 : 22;

        // 반경: 빠르게 팽창 후 천천히 수축
        var scale  = (prog < 0.35) ? (prog / 0.35) : (1 - (prog - 0.35) / 0.65 * 0.45);
        var radius = r_max * scale;

        ctx.save();

        // ── 충격파 링 (초기 빠른 팽창) ──────────────────────────
        if (prog < 0.45 && e.size === "big")
        {
            var ring_r   = r_max * 2.2 * (prog / 0.45);
            var ring_a   = (0.45 - prog) / 0.45 * 0.55;
            ctx.globalAlpha  = ring_a;
            ctx.strokeStyle  = "#FFFDE7";
            ctx.lineWidth    = 4;
            ctx.beginPath();
            ctx.arc(e.x, e.y, ring_r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.lineWidth = 1;
        }

        ctx.globalAlpha = Math.min(1, ratio * 2.2);

        // ── 외곽 불꽃 글로우 ─────────────────────────────────────
        var grd = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, radius * 1.3);
        grd.addColorStop(0,   "rgba(255,255,200,0.9)");
        grd.addColorStop(0.3, "rgba(255,160,0,0.75)");
        grd.addColorStop(0.7, "rgba(220,40,0,0.4)");
        grd.addColorStop(1,   "rgba(80,0,0,0)");
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(e.x, e.y, radius * 1.3, 0, Math.PI * 2);
        ctx.fill();

        // ── 메인 불꽃 원 ─────────────────────────────────────────
        ctx.fillStyle = "#FFD700";
        ctx.beginPath();
        ctx.arc(e.x, e.y, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#FF6600";
        ctx.beginPath();
        ctx.arc(e.x, e.y, radius * 0.68, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = prog < 0.45 ? "#FFFFFF" : "#FF3300";
        ctx.beginPath();
        ctx.arc(e.x, e.y, radius * 0.32, 0, Math.PI * 2);
        ctx.fill();

        // ── 방사형 스파이크 불꽃 (큰 폭발 전용) ─────────────────
        if (e.size === "big" && prog < 0.75)
        {
            var spike_alpha = (0.75 - prog) / 0.75;
            ctx.globalAlpha = spike_alpha * Math.min(1, ratio * 3);
            var spike_count = 8;
            for (var si = 0; si < spike_count; si++)
            {
                var ang  = (Math.PI * 2 / spike_count) * si + prog * 1.8;
                var slen = radius * (1.6 + Math.sin(prog * 12 + si) * 0.4);
                ctx.strokeStyle = (si % 2 === 0) ? "#FFD700" : "#FF8800";
                ctx.lineWidth   = 2.5 - si * 0.1;
                ctx.beginPath();
                ctx.moveTo(e.x + Math.cos(ang) * radius * 0.5,
                           e.y + Math.sin(ang) * radius * 0.5);
                ctx.lineTo(e.x + Math.cos(ang) * slen,
                           e.y + Math.sin(ang) * slen);
                ctx.stroke();
            }
            ctx.lineWidth = 1;
        }

        // ── 파티클 ───────────────────────────────────────────────
        for (var j = 0; j < e.particles.length; j++)
        {
            var p = e.particles[j];
            if (p.life <= 0) continue;
            var pr  = p.r * p.life;
            ctx.globalAlpha = p.life * 0.9;
            // 노랑→주황→빨강으로 수명에 따라 변화
            var hue_g = Math.round(200 * p.life);
            ctx.fillStyle = "rgb(255," + hue_g + ",0)";
            ctx.beginPath();
            ctx.arc(p.x, p.y, Math.max(1, pr), 0, Math.PI * 2);
            ctx.fill();
        }

        // ── 연기 잔상 (후반부) ────────────────────────────────────
        if (prog > 0.55)
        {
            var smoke_a = (prog - 0.55) / 0.45 * 0.35;
            ctx.globalAlpha = smoke_a * ratio;
            ctx.fillStyle   = "rgba(60,60,60,0.6)";
            ctx.beginPath();
            ctx.arc(e.x, e.y, radius * 1.1, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.globalAlpha = 1;
        ctx.restore();
    }
}
