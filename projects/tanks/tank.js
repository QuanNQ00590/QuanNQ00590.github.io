// 플레이어 탱크 이동 속도 (픽셀/프레임)
var TANK_SPEED    = 3;
// 탱크 렌더링 크기 (픽셀) — 1타일(48px)보다 작아야 통로 통과 가능
var TANK_SIZE     = 40;
// 탱크 충돌 판정 크기 — 렌더보다 작게 설정해 모서리 통과 여유 확보
var TANK_COLLIDE  = 36;
// 발사 쿨다운 (프레임)
var FIRE_COOLDOWN = 30;

// 플레이어 탱크 상태
var player =
{
    x:                10 * TILE_SIZE,
    y:                13 * TILE_SIZE + TILE_SIZE / 2,
    dir:              "up",
    alive:            true,
    fire_cd:          0,
    respawn_timer:    0,
    invincible_timer: 0,   // 리스폰 후 무적 시간 (프레임)
    respawn_x:        10 * TILE_SIZE,
    respawn_y:        13 * TILE_SIZE + TILE_SIZE / 2,
    auto_dir:         "",  // 스와이프 자동 이동 방향 (Pac-Man 스타일)
    queued_dir:       "",  // 회전 대기 큐 (가능 지점에서 자동 회전)
    queued_timer:     0    // 큐 만료 타이머 (프레임)
};

// 그리드 스냅 관용 거리 (px) — 이 범위 내면 그리드 중앙으로 끌어당겨 회전 허용
var TURN_SNAP_TOLERANCE = 10;
// 큐 유지 시간 (프레임) — 60프레임=1초
var QUEUE_DECAY_FRAMES  = 60;

// 플레이어 스폰 위치: 기지 2×2 아래 벽돌 밖, 기지로부터 3행 아래
function get_player_spawn()
{
    return {
        x: (cur_player_base.col + 1) * TILE_SIZE,
        y: (cur_player_base.row + 3) * TILE_SIZE + TILE_SIZE / 2
    };
}

// 스폰 위치가 막혀있으면 주변 빈 타일을 탐색해 반환
function find_free_spawn(cx, cy)
{
    var half = TANK_SIZE / 2;
    if (!tank_collides(cx, cy, half)) return { x: cx, y: cy };

    // 바깥쪽으로 타일 단위로 확장하며 빈 위치 탐색
    var dr, dc, tx, ty;
    for (var r = 1; r <= 6; r++)
    {
        for (dr = -r; dr <= r; dr++)
        {
            for (dc = -r; dc <= r; dc++)
            {
                if (Math.abs(dr) !== r && Math.abs(dc) !== r) continue;
                tx = cx + dc * TILE_SIZE;
                ty = cy + dr * TILE_SIZE;
                if (tx < 0 || ty < 0) continue;
                if (!tank_collides(tx, ty, half)) return { x: tx, y: ty };
            }
        }
    }
    return { x: cx, y: cy };
}

// 플레이어 탱크 초기화
function init_player()
{
    var sp                   = get_player_spawn();
    var fp                   = find_free_spawn(sp.x, sp.y);
    player.x                 = fp.x;
    player.y                 = fp.y;
    player.respawn_x         = fp.x;
    player.respawn_y         = fp.y;
    player.dir               = "up";
    player.alive             = true;
    player.fire_cd           = 0;
    player.respawn_timer     = 0;
    player.invincible_timer  = 180;   // 스테이지 시작 시 3초 무적
    player.auto_dir          = "";
    player.queued_dir        = "";
    player.queued_timer      = 0;
}

// 특정 방향으로 1프레임 이동 가능한지 — 수직축으로 작은 오프셋(±tolerance)을 시도해
// 약간만 어긋나도 회전을 허용 (Pac-Man 스타일 forgiving turn).
// 가능하면 보정된 좌표를 반환, 불가하면 null
function probe_turn(dir)
{
    var half     = TANK_COLLIDE / 2;
    var sp       = TANK_SPEED;
    var tol      = TURN_SNAP_TOLERANCE;
    // 0 → ±작은값 → ±tolerance 순서로 시도 — 가장 적게 보정된 결과 우선
    var offsets  = [0, -2, 2, -4, 4, -6, 6, -8, 8, -tol, tol];
    var i, off;

    if (dir === "up" || dir === "down")
    {
        var ny = player.y + (dir === "up" ? -sp : sp);
        for (i = 0; i < offsets.length; i++)
        {
            off = offsets[i];
            if (Math.abs(off) > tol) continue;
            var tx = player.x + off;
            if (!tank_collides(tx, ny, half)) return { x: tx, y: player.y };
        }
    }
    else
    {
        var nx = player.x + (dir === "left" ? -sp : sp);
        for (i = 0; i < offsets.length; i++)
        {
            off = offsets[i];
            if (Math.abs(off) > tol) continue;
            var ty = player.y + off;
            if (!tank_collides(nx, ty, half)) return { x: player.x, y: ty };
        }
    }
    return null;
}

// 외부 호출(스와이프 처리) — 즉시 회전 가능하면 적용, 불가능하면 큐에 저장
function set_player_dir_intent(dir)
{
    if (!player.alive) return;
    var p = probe_turn(dir);
    if (p)
    {
        player.x          = p.x;
        player.y          = p.y;
        player.dir        = dir;
        player.auto_dir   = dir;
        player.queued_dir = "";
    }
    else
    {
        player.queued_dir   = dir;
        player.queued_timer = QUEUE_DECAY_FRAMES;
    }
}

// 플레이어 탱크 업데이트
function update_player()
{
    if (!player.alive)
    {
        player.respawn_timer -= 1;
        if (player.respawn_timer <= 0 && game_lives > 0)
        {
            respawn_player();
        }
        return;
    }

    // 무적 타이머 감소
    if (player.invincible_timer > 0) player.invincible_timer -= 1;

    if (player.fire_cd > 0) player.fire_cd -= 1;

    // 스와이프 입력을 방향 큐로 전달
    if (swipe_dir)
    {
        set_player_dir_intent(swipe_dir);
    }

    var dx = 0;
    var dy = 0;
    var key_active = false;

    if (keys_down["ArrowUp"]    || keys_down["KeyW"] || keys_down["w"]) { dy = -TANK_SPEED; player.dir = "up";    key_active = true; }
    if (keys_down["ArrowDown"]  || keys_down["KeyS"] || keys_down["s"]) { dy =  TANK_SPEED; player.dir = "down";  key_active = true; }
    if (keys_down["ArrowLeft"]  || keys_down["KeyA"] || keys_down["a"]) { dx = -TANK_SPEED; player.dir = "left";  key_active = true; }
    if (keys_down["ArrowRight"] || keys_down["KeyD"] || keys_down["d"]) { dx =  TANK_SPEED; player.dir = "right"; key_active = true; }

    // 대각 이동 방지 (상하 우선)
    if (dx !== 0 && dy !== 0) dx = 0;

    if (key_active)
    {
        // 키보드 입력 시 자동 이동/큐 클리어
        player.auto_dir     = "";
        player.queued_dir   = "";
        player.queued_timer = 0;
    }
    else
    {
        // 큐된 방향이 있으면 매 프레임 회전 시도
        if (player.queued_dir)
        {
            player.queued_timer -= 1;
            var qp = probe_turn(player.queued_dir);
            if (qp)
            {
                player.x          = qp.x;
                player.y          = qp.y;
                player.dir        = player.queued_dir;
                player.auto_dir   = player.queued_dir;
                player.queued_dir = "";
            }
            else if (player.queued_timer <= 0)
            {
                player.queued_dir = "";
            }
        }

        // 자동 이동 진행
        if (player.auto_dir)
        {
            if (player.auto_dir === "up")    { dy = -TANK_SPEED; player.dir = "up"; }
            if (player.auto_dir === "down")  { dy =  TANK_SPEED; player.dir = "down"; }
            if (player.auto_dir === "left")  { dx = -TANK_SPEED; player.dir = "left"; }
            if (player.auto_dir === "right") { dx =  TANK_SPEED; player.dir = "right"; }
        }
    }

    var half = TANK_COLLIDE / 2;
    var hit_wall = false;

    // x축 이동 시도
    if (dx !== 0)
    {
        var nx = player.x + dx;
        if (!tank_collides(nx, player.y, half))
        {
            player.x = nx;
        }
        else
        {
            // 타일 경계에 스냅
            player.x = snap_to_grid(player.x, dx);
            hit_wall = true;
        }
    }

    // y축 이동 시도
    if (dy !== 0)
    {
        var ny = player.y + dy;
        if (!tank_collides(player.x, ny, half))
        {
            player.y = ny;
        }
        else
        {
            player.y = snap_to_grid_y(player.y, dy);
            hit_wall = true;
        }
    }

    // 자동 이동 중 벽에 막히면 자동 이동 중지 (큐가 있으면 큐 시도는 계속됨)
    if (!key_active && hit_wall) player.auto_dir = "";

    // 이동 벽이 탱크를 밀고 들어온 경우 밀어내기
    push_out_of_moving_walls(player, half);

    // 발사 (스페이스 또는 Enter)
    if ((keys_pressed["Space"] || keys_pressed["Enter"]) && player.fire_cd <= 0)
    {
        fire_player();
        player.fire_cd = FIRE_COOLDOWN;
    }

    // wrap 모드: 화면 밖으로 나가면 반대편으로 이동
    var map_w = MAP_COLS * TILE_SIZE;
    var map_h = MAP_ROWS * TILE_SIZE;
    if (cur_wrap_mode >= 1)
    {
        if (player.x < 0)      player.x += map_w;
        if (player.x >= map_w) player.x -= map_w;
    }
    if (cur_wrap_mode >= 2)
    {
        if (player.y < 0)      player.y += map_h;
        if (player.y >= map_h) player.y -= map_h;
    }
}

// 탱크 AABB와 맵 + 이동 벽 충돌 검사
function tank_collides(cx, cy, half)
{
    if (rect_vs_moving_walls(cx, cy, half)) return true;
    var corners =
    [
        { x: cx - half + 2, y: cy - half + 2 },
        { x: cx + half - 2, y: cy - half + 2 },
        { x: cx - half + 2, y: cy + half - 2 },
        { x: cx + half - 2, y: cy + half - 2 }
    ];
    for (var i = 0; i < corners.length; i++)
    {
        var tc = px_to_tile(corners[i].x, corners[i].y);
        if (is_solid(tc.col, tc.row)) return true;
    }
    return false;
}

// x 방향 타일 스냅
function snap_to_grid(x, dx)
{
    if (dx > 0) return Math.floor(x / TILE_SIZE) * TILE_SIZE + TILE_SIZE / 2;
    return Math.ceil(x / TILE_SIZE) * TILE_SIZE - TILE_SIZE / 2;
}

// y 방향 타일 스냅
function snap_to_grid_y(y, dy)
{
    if (dy > 0) return Math.floor(y / TILE_SIZE) * TILE_SIZE + TILE_SIZE / 2;
    return Math.ceil(y / TILE_SIZE) * TILE_SIZE - TILE_SIZE / 2;
}

// 플레이어 발사
function fire_player()
{
    var bx = player.x;
    var by = player.y;
    var half = TANK_SIZE / 2 + 4;
    if (player.dir === "up")    by -= half;
    if (player.dir === "down")  by += half;
    if (player.dir === "left")  bx -= half;
    if (player.dir === "right") bx += half;
    play_fire_sound();
    create_bullet(bx, by, player.dir, "player");
}

// 플레이어 탱크 피격
function kill_player()
{
    if (!player.alive) return;
    // 리스폰 무적 상태면 피격 무시
    if (player.invincible_timer > 0) return;
    // 방패 무적 상태면 피격 무시
    if (typeof player_shield_timer !== "undefined" && player_shield_timer > 0)
    {
        player_shield_timer = 0;   // 방패 소모
        spawn_explosion(player.x, player.y, "small");
        return;
    }
    // 사망 위치 저장 → 리스폰 시 동일 위치 사용
    player.respawn_x = player.x;
    player.respawn_y = player.y;
    player.alive     = false;
    spawn_explosion(player.x, player.y, "big");
    // 화면 흔들림 트리거
    shake_timer     = 22;
    shake_intensity = 10;
    game_lives -= 1;
    update_ui();
    if (game_lives <= 0)
    {
        on_game_over();
    }
    else
    {
        player.respawn_timer = 120;
    }
}

// 플레이어 리스폰 — 사망 위치에서 부활 (막혀있으면 인근 빈 공간으로)
function respawn_player()
{
    var fp                  = find_free_spawn(player.respawn_x, player.respawn_y);
    player.x                = fp.x;
    player.y                = fp.y;
    player.dir              = "up";
    player.alive            = true;
    player.fire_cd          = 0;
    player.invincible_timer = 180;   // 리스폰 후 3초 무적
}

// 총알이 플레이어를 맞췄는지 검사
function check_bullet_vs_player(bul)
{
    if (!player.alive) return;
    var half = TANK_COLLIDE / 2;
    if (Math.abs(bul.x - player.x) < half && Math.abs(bul.y - player.y) < half)
    {
        bul.alive = false;
        spawn_explosion(player.x, player.y, "big");
        kill_player();
    }
}

// 플레이어 탱크 그리기
function draw_player(ctx)
{
    if (!player.alive)
    {
        // 리스폰 대기 중 깜빡임
        if (Math.floor(player.respawn_timer / 10) % 2 === 0) return;
    }

    // 무적 중 빠른 깜빡임 (6프레임 주기)
    if (player.alive && player.invincible_timer > 0)
    {
        if (Math.floor(player.invincible_timer / 4) % 2 === 0) return;
    }

    var x     = player.x;
    var y     = player.y;
    var s     = TANK_SIZE;
    var alpha = (!player.alive) ? 0.4 : 1;

    // (개선) 탱크 하단 부드러운 그림자 — 입체감
    ctx.save();
    ctx.globalAlpha = 0.38 * alpha;
    ctx.fillStyle   = "#000";
    ctx.translate(x, y + s * 0.16);
    ctx.scale(1, 0.42);
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.46, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // (성능 개선) 플레이어 외곽 푸른 글로우 — shadowBlur 대신 두 겹 알파 링으로
    if (player.alive)
    {
        ctx.save();
        ctx.lineWidth   = 4;
        ctx.strokeStyle = "rgba(66,165,245,0.18)";
        ctx.beginPath();
        ctx.arc(x, y, s * 0.62, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth   = 1.5;
        ctx.strokeStyle = "rgba(120,200,255,0.55)";
        ctx.beginPath();
        ctx.arc(x, y, s * 0.55, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);

    // 방향에 따라 회전
    var angle = 0;
    if (player.dir === "right") angle =  Math.PI / 2;
    if (player.dir === "down")  angle =  Math.PI;
    if (player.dir === "left")  angle = -Math.PI / 2;
    ctx.rotate(angle);

    // 2D 탑뷰 탱크 그리기 (파란색 아군)
    var half    = s / 2;
    var trk_w   = Math.round(s * 0.18);   // 궤도 너비
    var trk_h   = Math.round(s * 0.96);   // 궤도 높이
    var hull_w  = Math.round(s * 0.60);   // 차체 너비
    var hull_h  = Math.round(s * 0.80);   // 차체 높이
    var tur_r   = Math.round(s * 0.20);   // 포탑 반지름
    var bar_w   = Math.round(s * 0.11);   // 포신 너비
    var bar_h   = Math.round(s * 0.38);   // 포신 길이

    // 왼쪽 궤도
    ctx.fillStyle = "#0D47A1";
    ctx.fillRect(-half, -trk_h / 2, trk_w, trk_h);
    // 오른쪽 궤도
    ctx.fillRect(half - trk_w, -trk_h / 2, trk_w, trk_h);

    // 궤도 마디선
    ctx.strokeStyle = "#1565C0";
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
    ctx.fillStyle = "#1976D2";
    ctx.fillRect(-hull_w / 2, -hull_h / 2, hull_w, hull_h);

    // (개선) 차체 외곽 가는 선 — 어두운 배경에서 실루엣 또렷하게
    ctx.strokeStyle = "rgba(0,0,0,0.55)";
    ctx.lineWidth   = 1;
    ctx.strokeRect(-hull_w / 2 + 0.5, -hull_h / 2 + 0.5, hull_w - 1, hull_h - 1);

    // 차체 앞쪽 밝은 하이라이트 (전방 방향성 시각 단서)
    ctx.fillStyle = "#42A5F5";
    ctx.fillRect(-hull_w / 2 + 3, -hull_h / 2 + 2, hull_w - 6, 4);

    // (개선) 전방 미세 라이트 라인 — 진행 방향이 한눈에 보이도록
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fillRect(-hull_w / 2 + 5, -hull_h / 2 + 1, hull_w - 10, 1);

    // 포탑
    ctx.fillStyle = "#1565C0";
    ctx.beginPath();
    ctx.arc(0, -s * 0.06, tur_r, 0, Math.PI * 2);
    ctx.fill();

    // 포탑 하이라이트
    ctx.fillStyle = "#64B5F6";
    ctx.beginPath();
    ctx.arc(-tur_r * 0.25, -s * 0.06 - tur_r * 0.25, tur_r * 0.4, 0, Math.PI * 2);
    ctx.fill();

    // 포신 (위쪽 = 전방)
    var tur_top = -s * 0.06 - tur_r;
    ctx.fillStyle = "#0D47A1";
    ctx.fillRect(-bar_w / 2, tur_top - bar_h, bar_w, bar_h);

    // 포신 끝 하이라이트
    ctx.fillStyle = "#42A5F5";
    ctx.fillRect(-bar_w / 2 + 1, tur_top - bar_h, bar_w - 2, 3);

    // 아군 표시 (흰색 별)
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath();
    var _sr = 4;
    for (var _si = 0; _si < 5; _si++)
    {
        var _sa = (_si * 4 * Math.PI / 5) - Math.PI / 2;
        var _sax = Math.cos(_sa) * _sr;
        var _say = Math.sin(_sa) * _sr + s * 0.14;
        if (_si === 0) ctx.moveTo(_sax, _say);
        else ctx.lineTo(_sax, _say);
    }
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

// 포신 그리기 (공통)
function draw_barrel(ctx, x, y, dir, s)
{
    var bw = 8;
    var bl = s / 2 + 8;
    ctx.fillStyle = ctx.fillStyle;
    if (dir === "up")
    {
        ctx.fillRect(x - bw / 2, y - bl, bw, bl);
    }
    else if (dir === "down")
    {
        ctx.fillRect(x - bw / 2, y, bw, bl);
    }
    else if (dir === "left")
    {
        ctx.fillRect(x - bl, y - bw / 2, bl, bw);
    }
    else if (dir === "right")
    {
        ctx.fillRect(x, y - bw / 2, bl, bw);
    }
}
