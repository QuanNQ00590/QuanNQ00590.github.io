// 100스테이지 난이도 설정 — 단계별로 뚜렷하게 어려워지도록 설계
var STAGE_CONFIG = [];
for (var _si = 0; _si < 100; _si++)
{
    var _t = _si / 99;   // 0.0 ~ 1.0

    // 난이도 구간별 가중치 (초반 완만, 후반 급격)
    var _curve = Math.pow(_t, 0.7);

    // 방어 탱크: 초반 2대 확보, 후반 최대 8대
    var _def = _si < 10  ? 2 :
               _si < 25  ? 3 :
               _si < 45  ? 4 :
               _si < 65  ? 5 :
               _si < 80  ? 6 : Math.min(8, 6 + Math.floor((_si - 80) / 10));

    // 방어 탱크 HP: 초반 2, 중반 3, 후반 4
    var _def_hp = _si < 30 ? 2 : _si < 65 ? 3 : 4;

    STAGE_CONFIG.push(
    {
        max_sim:   Math.round(4 + _curve * 10),          // 4 → 14
        speed:     Math.round((1.2 + _curve * 3.8) * 10) / 10, // 1.2 → 5.0
        spawn_ivl: Math.max(30,  Math.round(150 - _curve * 120)), // 150 → 30
        fire_min:  Math.max(20,  Math.round(120 - _curve * 100)), // 120 → 20
        fire_max:  Math.max(40,  Math.round(180 - _curve * 140)), // 180 → 40
        defenders: _def,
        def_hp:    _def_hp
    });
}

// 공격 탱크 스폰 위치 (맵 상단)
var ENEMY_SPAWN_TILES =
[
    { col: 2,  row: 1 },
    { col: 10, row: 1 },
    { col: 17, row: 1 }
];

// 현재 스테이지 파라미터
var cur_enemy_speed     = 2;
var cur_enemy_max       = 4;
var cur_enemy_spawn_ivl = 180;
var cur_fire_min        = 60;
var cur_fire_max        = 120;
var cur_defender_count  = 2;
var cur_def_hp          = 2;   // 방어 탱크 HP

var enemies             = [];
var enemy_spawn_count   = 0;
var enemy_spawn_timer   = 0;
var enemy_killed_count  = 0;
var defender_spawned    = 0;
var defender_respawn_timer = 0;  // 방어 탱크 보충 대기 타이머

// 기지 위협 감지 상태
var enemy_base_alert        = false;
var alert_threat_x          = 0;
var alert_threat_y          = 0;
var alert_persist_timer     = 0;  // 위협 사라진 뒤에도 alert 유지하는 타이머
var ALERT_PERSIST_FRAMES    = 180; // 3초간 유지

function init_enemies(stage_idx)
{
    var idx = stage_idx || 0;
    var cfg = STAGE_CONFIG[idx] || STAGE_CONFIG[STAGE_CONFIG.length - 1];

    cur_enemy_speed        = cfg.speed;
    cur_enemy_max          = cfg.max_sim;
    cur_enemy_spawn_ivl    = cfg.spawn_ivl;
    cur_fire_min           = cfg.fire_min;
    cur_fire_max           = cfg.fire_max;
    cur_defender_count     = cfg.defenders;
    cur_def_hp             = cfg.def_hp;

    enemies                = [];
    enemy_spawn_count      = 0;
    enemy_spawn_timer      = 0;
    enemy_killed_count     = 0;
    defender_spawned       = 0;
    defender_respawn_timer = 0;
    enemy_base_alert       = false;
    alert_persist_timer    = 0;

    // 시작 즉시 방어 탱크 먼저 전부 스폰, 이후 공격 탱크 채움
    for (var _i = 0; _i < Math.min(cur_enemy_max, cur_defender_count + 2); _i++)
    {
        spawn_enemy();
    }
}

// 방어 탱크 스폰 위치 (기지 주변 8방향 확장)
function get_defender_spawn(def_idx)
{
    var col_offsets = [-2, 3, -4, 4, -1, 2, -3, 3];
    var row_offsets = [ 2, 2,  3, 3,  4, 4,  1, 1];
    var idx = def_idx % col_offsets.length;
    var col = Math.max(1, Math.min(MAP_COLS - 2, cur_enemy_base.col + col_offsets[idx]));
    var row = Math.max(1, Math.min(MAP_ROWS - 2, cur_enemy_base.row + row_offsets[idx]));
    return { x: col * TILE_SIZE + TILE_SIZE / 2, y: row * TILE_SIZE + TILE_SIZE / 2 };
}

// 방어 탱크 경비 위치 (기지 바로 옆, 촘촘하게)
function get_guard_pos(def_idx)
{
    var col_offsets = [-2, 3, -3, 4, -1, 2, -4, 5];
    var row_offsets = [ 1, 1,  2, 2,  3, 3,  1, 1];
    var idx = def_idx % col_offsets.length;
    var col = Math.max(1, Math.min(MAP_COLS - 2, cur_enemy_base.col + col_offsets[idx]));
    var row = Math.max(1, Math.min(MAP_ROWS - 2, cur_enemy_base.row + row_offsets[idx]));
    return { x: col * TILE_SIZE + TILE_SIZE / 2, y: row * TILE_SIZE + TILE_SIZE / 2 };
}

// 현재 생존 중인 방어 탱크 수
function count_alive_defenders()
{
    var cnt = 0;
    for (var i = 0; i < enemies.length; i++)
    {
        if (enemies[i].alive && enemies[i].role === "defender") cnt++;
    }
    return cnt;
}

// 방어 탱크 즉시 보충 스폰
function spawn_defender_reinforcement()
{
    if (count_alive_enemies() >= cur_enemy_max) return;
    var def_idx = count_alive_defenders();
    var sp_pos  = get_defender_spawn(def_idx);
    var gp      = get_guard_pos(def_idx);
    enemies.push(
    {
        x:             sp_pos.x,
        y:             sp_pos.y,
        dir:           "down",
        alive:         true,
        fire_cd:       cur_fire_min,
        move_timer:    0,
        move_duration: 20,
        target_dir:    "down",
        role:          "defender",
        guard_x:       gp.x,
        guard_y:       gp.y,
        patrol_toggle: false,
        hp:            cur_def_hp,
        max_hp:        cur_def_hp
    });
    enemy_spawn_count += 1;
}

// 현재 생존 중인 적 수를 반환
function count_alive_enemies()
{
    var cnt = 0;
    for (var i = 0; i < enemies.length; i++)
    {
        if (enemies[i].alive) cnt++;
    }
    return cnt;
}

function spawn_enemy()
{
    if (count_alive_enemies() >= cur_enemy_max) return;

    var is_defender = (defender_spawned < cur_defender_count);
    var sp, guard_x, guard_y;

    if (is_defender)
    {
        var sp_pos  = get_defender_spawn(defender_spawned);
        sp          = { x: sp_pos.x, y: sp_pos.y };
        var gp      = get_guard_pos(defender_spawned);
        guard_x     = gp.x;
        guard_y     = gp.y;
        defender_spawned += 1;
    }
    else
    {
        var att_idx = (enemy_spawn_count - cur_defender_count) % ENEMY_SPAWN_TILES.length;
        var tile    = ENEMY_SPAWN_TILES[att_idx];
        sp      = { x: tile.col * TILE_SIZE + TILE_SIZE / 2, y: tile.row * TILE_SIZE + TILE_SIZE / 2 };
        guard_x = 0;
        guard_y = 0;
    }

    // 방어 탱크는 스테이지별 HP, 공격 탱크는 HP 1
    var max_hp = is_defender ? cur_def_hp : 1;

    // 공격 탱크 일부에 아이템 드롭 속성 부여 (방어 탱크는 제외)
    var bonus_type = null;
    if (!is_defender)
    {
        var roll = Math.random();
        if      (roll < 0.08)  bonus_type = "life";    // 8% 확률
        else if (roll < 0.14)  bonus_type = "steel";   // 6%
        else if (roll < 0.19)  bonus_type = "shield";  // 5%
        else if (roll < 0.23)  bonus_type = "cannon";  // 4%
    }

    enemies.push(
    {
        x:             sp.x,
        y:             sp.y,
        dir:           "down",
        alive:         true,
        fire_cd:       cur_fire_min + Math.floor(Math.random() * (cur_fire_max - cur_fire_min)),
        move_timer:    0,
        move_duration: 30,
        target_dir:    "down",
        role:          is_defender ? "defender" : "attacker",
        guard_x:       guard_x,
        guard_y:       guard_y,
        patrol_toggle: false,
        hp:            max_hp,
        max_hp:        max_hp,
        bonus_type:    bonus_type
    });

    enemy_spawn_count += 1;
}

// 기지 위협 감지 — 범위를 넓히고 위협 소멸 후에도 잠시 유지
function update_base_alert()
{
    var base_cx     = (cur_enemy_base.col + 1) * TILE_SIZE;
    var base_cy     = cur_enemy_base.row * TILE_SIZE + TILE_SIZE / 2;
    var bullet_range = 10 * TILE_SIZE;
    var player_range = 16 * TILE_SIZE;
    var threat_found = false;

    for (var i = 0; i < bullets.length; i++)
    {
        var b = bullets[i];
        if (!b.alive || b.owner !== "player") continue;
        if (Math.abs(b.x - base_cx) < bullet_range && Math.abs(b.y - base_cy) < bullet_range)
        {
            threat_found   = true;
            alert_threat_x = b.x;
            alert_threat_y = b.y;
            break;
        }
    }

    if (!threat_found && player.alive)
    {
        if (Math.abs(player.x - base_cx) < player_range &&
            Math.abs(player.y - base_cy) < player_range)
        {
            threat_found   = true;
            alert_threat_x = player.x;
            alert_threat_y = player.y;
        }
    }

    if (threat_found)
    {
        // 새로 alert 발생 시 모든 탱크 즉각 반응
        if (!enemy_base_alert)
        {
            for (var j = 0; j < enemies.length; j++)
            {
                if (enemies[j].alive) enemies[j].move_timer = 0;
            }
        }
        enemy_base_alert    = true;
        alert_persist_timer = ALERT_PERSIST_FRAMES;
    }
    else if (alert_persist_timer > 0)
    {
        alert_persist_timer -= 1;
        enemy_base_alert = true;
    }
    else
    {
        enemy_base_alert = false;
    }
}

function update_enemies()
{
    update_base_alert();

    // 방어 탱크 부족 시 우선 보충 (짧은 대기)
    var alive_defs = count_alive_defenders();
    if (alive_defs < cur_defender_count)
    {
        if (defender_respawn_timer > 0)
        {
            defender_respawn_timer -= 1;
        }
        else
        {
            spawn_defender_reinforcement();
            defender_respawn_timer = Math.max(60, cur_enemy_spawn_ivl / 2);
        }
    }

    // 일반 공격 탱크 보충
    if (count_alive_enemies() < cur_enemy_max)
    {
        if (enemy_spawn_timer > 0)
        {
            enemy_spawn_timer -= 1;
        }
        else
        {
            spawn_enemy();
            enemy_spawn_timer = cur_enemy_spawn_ivl;
        }
    }

    var map_w = MAP_COLS * TILE_SIZE;
    var map_h = MAP_ROWS * TILE_SIZE;

    for (var i = 0; i < enemies.length; i++)
    {
        var e = enemies[i];
        if (!e.alive) continue;

        if (e.role === "defender") update_defender(e);
        else                       update_attacker(e);

        var dx = 0;
        var dy = 0;
        if (e.dir === "up")    dy = -cur_enemy_speed;
        if (e.dir === "down")  dy =  cur_enemy_speed;
        if (e.dir === "left")  dx = -cur_enemy_speed;
        if (e.dir === "right") dx =  cur_enemy_speed;

        var half  = TANK_COLLIDE / 2;
        var moved = false;

        if (dx !== 0)
        {
            var nx = e.x + dx;
            if (!tank_collides_enemy(nx, e.y, half, i)) { e.x = nx; moved = true; }
        }
        if (dy !== 0)
        {
            var ny = e.y + dy;
            if (!tank_collides_enemy(e.x, ny, half, i)) { e.y = ny; moved = true; }
        }

        if (!moved) e.move_timer = 0;

        // 이동 벽이 적 탱크를 밀고 들어온 경우 밀어내기
        push_out_of_moving_walls(e, TANK_COLLIDE / 2);

        // wrap 이동 처리
        if (cur_wrap_mode >= 1)
        {
            if (e.x < 0)      e.x += map_w;
            if (e.x >= map_w) e.x -= map_w;
        }
        if (cur_wrap_mode >= 2)
        {
            if (e.y < 0)      e.y += map_h;
            if (e.y >= map_h) e.y -= map_h;
        }

        // 발사
        if (e.fire_cd > 0) e.fire_cd -= 1;
        if (e.fire_cd <= 0)
        {
            fire_enemy(e);
            var extra = (e.role === "defender" && enemy_base_alert) ? -20 : 0;
            e.fire_cd = cur_fire_min + Math.floor(Math.random() * (cur_fire_max - cur_fire_min)) + extra;
            if (e.fire_cd < 20) e.fire_cd = 20;
        }
    }

    var alive_list = [];
    for (var j = 0; j < enemies.length; j++)
    {
        if (enemies[j].alive) alive_list.push(enemies[j]);
    }
    enemies = alive_list;

    // 스테이지 종료 조건: 적 기지 파괴뿐
}

function update_attacker(e)
{
    e.move_timer -= 1;
    if (e.move_timer > 0) return;

    if (enemy_base_alert)
    {
        // alert 시 공격 탱크도 즉시 위협 방향으로 전환
        e.move_duration = 10 + Math.floor(Math.random() * 10);
        e.move_timer    = e.move_duration;
        e.target_dir    = dir_toward(e.x, e.y, alert_threat_x, alert_threat_y);
        e.dir           = e.target_dir;
        return;
    }

    e.move_duration = 40 + Math.floor(Math.random() * 80);
    e.move_timer    = e.move_duration;
    e.target_dir    = pick_attacker_dir(e);
    e.dir           = e.target_dir;
}

function update_defender(e)
{
    e.move_timer -= 1;
    if (e.move_timer > 0) return;

    if (enemy_base_alert)
    {
        // alert 시 빠르게 위협 방향으로 이동
        e.move_duration = 8 + Math.floor(Math.random() * 8);
        e.move_timer    = e.move_duration;
        e.target_dir    = dir_toward(e.x, e.y, alert_threat_x, alert_threat_y);
        e.dir           = e.target_dir;
        return;
    }

    // 평시: 경비 위치에서 타일 1칸 이내로 촘촘하게 유지
    e.move_duration = 20 + Math.floor(Math.random() * 20);
    e.move_timer    = e.move_duration;

    var dist_x = e.x - e.guard_x;
    var dist_y = e.y - e.guard_y;
    var dist   = Math.sqrt(dist_x * dist_x + dist_y * dist_y);
    if (dist > TILE_SIZE)
    {
        // 경비 위치 복귀
        e.target_dir = dir_toward(e.x, e.y, e.guard_x, e.guard_y);
    }
    else
    {
        // 좌우 짧은 순찰
        e.patrol_toggle = !e.patrol_toggle;
        e.target_dir    = e.patrol_toggle ? "left" : "right";
    }

    e.dir = e.target_dir;
}

function dir_toward(fx, fy, tx, ty)
{
    var dx = tx - fx;
    var dy = ty - fy;
    if (Math.abs(dx) > Math.abs(dy)) return (dx > 0) ? "right" : "left";
    return (dy > 0) ? "down" : "up";
}

function pick_attacker_dir(e)
{
    var dirs = ["up", "down", "left", "right"];
    if (Math.random() < 0.6 && player.alive)
        return dir_toward(e.x, e.y, player.x, player.y);
    return dirs[Math.floor(Math.random() * dirs.length)];
}

function tank_collides_enemy(cx, cy, half, self_idx)
{
    if (tank_collides(cx, cy, half)) return true;
    if (rect_vs_moving_walls(cx, cy, half)) return true;
    for (var i = 0; i < enemies.length; i++)
    {
        if (i === self_idx || !enemies[i].alive) continue;
        if (Math.abs(cx - enemies[i].x) < TANK_COLLIDE && Math.abs(cy - enemies[i].y) < TANK_COLLIDE)
            return true;
    }
    return false;
}

function fire_enemy(e)
{
    var bx   = e.x;
    var by   = e.y;
    var half = TANK_SIZE / 2 + 4;
    if (e.dir === "up")    by -= half;
    if (e.dir === "down")  by += half;
    if (e.dir === "left")  bx -= half;
    if (e.dir === "right") bx += half;
    play_enemy_fire_sound();
    create_bullet(bx, by, e.dir, "enemy");
}

function check_bullet_vs_enemies(bul)
{
    var half = TANK_COLLIDE / 2;
    for (var i = 0; i < enemies.length; i++)
    {
        var e = enemies[i];
        if (!e.alive) continue;
        if (Math.abs(bul.x - e.x) < half && Math.abs(bul.y - e.y) < half)
        {
            bul.alive = false;
            // 대포 파워업 시 적 HP를 무시하고 즉시 파괴
            var kill_power = (typeof player_cannon_timer !== "undefined" && player_cannon_timer > 0);
            if (kill_power) e.hp = 0;
            else            e.hp -= 1;

            if (e.hp <= 0)
            {
                e.alive = false;
                enemy_killed_count += 1;
                game_score         += 100;
                update_ui();
                spawn_explosion(e.x, e.y, "big");
                // 보너스 탱크 처리 — 아이템 드롭
                if (e.bonus_type === "life")
                {
                    give_bonus_life(e.x, e.y);
                }
                else if (e.bonus_type)
                {
                    spawn_item(e.x, e.y, e.bonus_type);
                }
            }
            else
            {
                // 피격 — 작은 폭발 이펙트
                spawn_explosion(bul.x, bul.y, "small");
            }
            break;
        }
    }
}

function check_tank_vs_tank()
{
    if (!player.alive) return;
    for (var i = 0; i < enemies.length; i++)
    {
        var e = enemies[i];
        if (!e.alive) continue;
        if (Math.abs(player.x - e.x) < TANK_COLLIDE - 4 && Math.abs(player.y - e.y) < TANK_COLLIDE - 4)
        {
            e.alive = false;
            enemy_killed_count += 1;
            game_score         += 50;
            spawn_explosion(e.x, e.y, "big");
            update_ui();
            // 보너스 탱크 충돌 처리
            if (e.bonus_type === "life")
            {
                give_bonus_life(e.x, e.y);
            }
            else if (e.bonus_type)
            {
                spawn_item(e.x, e.y, e.bonus_type);
            }
            kill_player();
        }
    }
}

function draw_enemies(ctx)
{
    for (var i = 0; i < enemies.length; i++)
    {
        var e = enemies[i];
        if (!e.alive) continue;

        var x = e.x;
        var y = e.y;
        var s = TANK_SIZE;

        // (개선) 적 탱크 하단 부드러운 그림자 — 입체감
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle   = "#000";
        ctx.translate(x, y + s * 0.16);
        ctx.scale(1, 0.42);
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.46, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(x, y);

        // 방향에 따라 회전 (이미지 기본 방향: 위쪽)
        var angle = 0;
        if (e.dir === "right") angle =  Math.PI / 2;
        if (e.dir === "down")  angle =  Math.PI;
        if (e.dir === "left")  angle = -Math.PI / 2;
        ctx.rotate(angle);

        // 2D 탑뷰 탱크 그리기 (빨간색 적군)
        var half    = s / 2;
        var trk_w   = Math.round(s * 0.18);
        var trk_h   = Math.round(s * 0.96);
        var hull_w  = Math.round(s * 0.60);
        var hull_h  = Math.round(s * 0.80);
        var tur_r   = Math.round(s * 0.20);
        var bar_w   = Math.round(s * 0.11);
        var bar_h   = Math.round(s * 0.38);

        // 보너스 탱크 플래시 링 (드롭 타입별 색상)
        if (e.bonus_type)
        {
            var b_flash = (global_frame % 24 < 12);
            if (b_flash)
            {
                var b_col = e.bonus_type === "life"   ? "#FFD700" :
                            e.bonus_type === "steel"  ? "#4FC3F7" :
                            e.bonus_type === "shield" ? "#66BB6A" : "#FF7043";
                ctx.save();
                ctx.globalAlpha = 0.55;
                ctx.fillStyle   = b_col;
                ctx.beginPath();
                ctx.arc(0, 0, s * 0.58, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }

        // 방어 탱크는 진한 적색, 공격 탱크는 주황적색으로 구분
        var is_def   = (e.role === "defender");
        var trk_col  = is_def ? "#4A0000" : "#7B1010";
        var hull_col = is_def ? "#8B0000" : "#B71C1C";
        var tur_col  = is_def ? "#7B0000" : "#C62828";
        var hi_col   = is_def ? "#E57373" : "#EF9A9A";

        // 왼쪽 궤도
        ctx.fillStyle = trk_col;
        ctx.fillRect(-half, -trk_h / 2, trk_w, trk_h);
        // 오른쪽 궤도
        ctx.fillRect(half - trk_w, -trk_h / 2, trk_w, trk_h);

        // 궤도 마디선
        ctx.strokeStyle = hull_col;
        ctx.lineWidth = 1;
        for (var _ti = -2; _ti <= 2; _ti++)
        {
            var _ty = _ti * (trk_h / 5);
            ctx.beginPath();
            ctx.moveTo(-half,         _ty);
            ctx.lineTo(-half + trk_w, _ty);
            ctx.moveTo(half - trk_w,  _ty);
            ctx.lineTo(half,           _ty);
            ctx.stroke();
        }

        // 차체
        ctx.fillStyle = hull_col;
        ctx.fillRect(-hull_w / 2, -hull_h / 2, hull_w, hull_h);

        // (개선) 차체 외곽 가는 선 — 어두운 배경에서 실루엣 또렷하게
        ctx.strokeStyle = "rgba(0,0,0,0.6)";
        ctx.lineWidth   = 1;
        ctx.strokeRect(-hull_w / 2 + 0.5, -hull_h / 2 + 0.5, hull_w - 1, hull_h - 1);

        // 차체 앞쪽 하이라이트 (전방 방향성 시각 단서)
        ctx.fillStyle = hi_col;
        ctx.fillRect(-hull_w / 2 + 3, -hull_h / 2 + 2, hull_w - 6, 4);

        // 포탑
        ctx.fillStyle = tur_col;
        ctx.beginPath();
        ctx.arc(0, -s * 0.06, tur_r, 0, Math.PI * 2);
        ctx.fill();

        // 포탑 하이라이트
        ctx.fillStyle = hi_col;
        ctx.beginPath();
        ctx.arc(-tur_r * 0.25, -s * 0.06 - tur_r * 0.25, tur_r * 0.4, 0, Math.PI * 2);
        ctx.fill();

        // 포신
        var tur_top = -s * 0.06 - tur_r;
        ctx.fillStyle = trk_col;
        ctx.fillRect(-bar_w / 2, tur_top - bar_h, bar_w, bar_h);

        // 포신 끝 하이라이트
        ctx.fillStyle = hi_col;
        ctx.fillRect(-bar_w / 2 + 1, tur_top - bar_h, bar_w - 2, 3);

        ctx.restore();

        // HP 바 — max_hp > 1 인 탱크만 표시
        if (e.max_hp > 1)
        {
            var bar_total_w = 36;
            var bar_total_h = 5;
            var bar_bx      = e.x - bar_total_w / 2;
            var bar_by      = e.y - s / 2 - 10;

            // 배경 (어두운 회색)
            ctx.fillStyle = "rgba(0,0,0,0.7)";
            ctx.fillRect(bar_bx - 1, bar_by - 1, bar_total_w + 2, bar_total_h + 2);

            // HP 채움 색상
            var hp_ratio = e.hp / e.max_hp;
            ctx.fillStyle = hp_ratio > 0.5 ? "#06b6d4" : "#FF5722";
            ctx.fillRect(bar_bx, bar_by, Math.round(bar_total_w * hp_ratio), bar_total_h);

            // 테두리
            ctx.strokeStyle = "rgba(255,255,255,0.4)";
            ctx.lineWidth   = 1;
            ctx.strokeRect(bar_bx, bar_by, bar_total_w, bar_total_h);
        }
    }
}
