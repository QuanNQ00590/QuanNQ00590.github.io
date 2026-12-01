// 두 원의 충돌을 검사하고 위치와 속도를 보정한다 — 단순 동일 질량 모델
function resolve_collision(a, b)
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

    // 위치 분리
    a.x -= nx * overlap;
    a.y -= ny * overlap;
    b.x += nx * overlap;
    b.y += ny * overlap;

    // 상대 속도의 노멀 성분
    var rvx = b.vx - a.vx;
    var rvy = b.vy - a.vy;
    var vel_along_normal = rvx * nx + rvy * ny;

    if (vel_along_normal > 0) { return; }

    var impulse = -(1 + BOUNCE) * vel_along_normal * 0.5;
    a.vx -= impulse * nx;
    a.vy -= impulse * ny;
    b.vx += impulse * nx;
    b.vy += impulse * ny;
}

// 통 벽과 바닥에 대한 충돌 처리
function resolve_walls(f)
{
    if (f.x - f.radius < BOX_X)
    {
        f.x = BOX_X + f.radius;
        f.vx = -f.vx * BOUNCE;
    }
    if (f.x + f.radius > BOX_X + BOX_WIDTH)
    {
        f.x = BOX_X + BOX_WIDTH - f.radius;
        f.vx = -f.vx * BOUNCE;
    }
    if (f.y + f.radius > BOX_Y + BOX_HEIGHT)
    {
        f.y = BOX_Y + BOX_HEIGHT - f.radius;
        f.vy = -f.vy * BOUNCE;
        f.vx *= 0.9;
    }
}
