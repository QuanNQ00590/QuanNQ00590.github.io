// 아이템 시스템 — 특정 적 탱크 파괴 시 드롭, 플레이어 탱크가 통과하면 획득
var items = [];

var ITEM_SIZE = 38;   // 아이템 타일 크기 (px)

// 아이템 타입 목록
// "life"   : +1 아군 탱크
// "steel"  : 아군 기지 주변 벽돌 강화
// "shield" : 일정 시간 무적
// "cannon" : 일정 시간 적 탱크 1격 파괴
var ITEM_LABEL =
{
    life:   "1UP",
    steel:  "BASE",
    shield: "SHD",
    cannon: "GUN"
};

// 아이템 색상 설정
var ITEM_COLOR =
{
    life:   { bg: "#FFD700", border: "#FF8F00", text: "#000" },
    steel:  { bg: "#4FC3F7", border: "#0277BD", text: "#FFF" },
    shield: { bg: "#66BB6A", border: "#2E7D32", text: "#FFF" },
    cannon: { bg: "#FF7043", border: "#BF360C", text: "#FFF" }
};

// 무적 / 파워업 남은 프레임
var player_shield_timer = 0;
var player_cannon_timer = 0;

// 아이템 스폰
function spawn_item(x, y, type)
{
    items.push({ x: x, y: y, type: type, alive: true, anim_timer: 0 });
}

// 아이템 업데이트 — 플레이어 충돌 시 획득
function update_items()
{
    // 방패 / 대포 타이머 감소
    if (player_shield_timer > 0) player_shield_timer -= 1;
    if (player_cannon_timer > 0) player_cannon_timer -= 1;

    if (!player.alive) return;
    for (var i = 0; i < items.length; i++)
    {
        var it = items[i];
        if (!it.alive) continue;
        it.anim_timer += 1;

        var half = ITEM_SIZE / 2 + TANK_SIZE / 2 - 4;
        if (Math.abs(player.x - it.x) < half && Math.abs(player.y - it.y) < half)
        {
            it.alive = false;
            apply_item(it.type, it.x, it.y);
        }
    }

    // 비활성 아이템 제거
    var live = [];
    for (var j = 0; j < items.length; j++)
    {
        if (items[j].alive) live.push(items[j]);
    }
    items = live;
}

// 아이템 효과 적용
function apply_item(type, x, y)
{
    if (type === "life")
    {
        give_bonus_life(x, y);
    }
    else if (type === "steel")
    {
        fortify_player_base();
        add_bonus_popup(x, y, "BASE UP!");
    }
    else if (type === "shield")
    {
        player_shield_timer = 60 * 10;   // 10초
        add_bonus_popup(x, y, "SHIELD!");
    }
    else if (type === "cannon")
    {
        player_cannon_timer = 60 * 8;    // 8초
        add_bonus_popup(x, y, "POWER UP!");
    }
}

// 아이템 그리기
function draw_items(ctx)
{
    for (var i = 0; i < items.length; i++)
    {
        var it = items[i];
        if (!it.alive) continue;

        // 깜빡임 (30프레임 주기)
        var blink = (Math.floor(it.anim_timer / 15) % 2 === 0);
        var col   = ITEM_COLOR[it.type] || ITEM_COLOR.life;
        var hs    = ITEM_SIZE / 2;
        var x     = it.x;
        var y     = it.y;

        ctx.save();
        ctx.globalAlpha = blink ? 1.0 : 0.65;

        // 바깥 글로우
        ctx.shadowColor = col.bg;
        ctx.shadowBlur  = blink ? 10 : 4;

        // 배경
        ctx.fillStyle = col.bg;
        ctx.fillRect(x - hs, y - hs, ITEM_SIZE, ITEM_SIZE);

        // 테두리
        ctx.strokeStyle = col.border;
        ctx.lineWidth   = 2;
        ctx.strokeRect(x - hs, y - hs, ITEM_SIZE, ITEM_SIZE);
        ctx.shadowBlur  = 0;

        // 텍스트
        ctx.font         = "bold 11px Arial Black, Arial";
        ctx.textAlign    = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle    = col.text;
        ctx.fillText(ITEM_LABEL[it.type] || it.type, x, y);

        ctx.restore();
    }
}

// 아이템 전체 초기화 (스테이지 로드 시)
function clear_items()
{
    items              = [];
    player_shield_timer = 0;
    player_cannon_timer = 0;
}

// 무적 상태 표시 (플레이어 탱크 위에 방패 아이콘)
function draw_player_status(ctx)
{
    if (player_shield_timer > 0)
    {
        // 방패 이펙트 — 탱크 주변 반투명 원형 글로우
        ctx.save();
        var pulse = Math.sin(player_shield_timer * 0.15) * 0.25 + 0.55;
        ctx.globalAlpha = pulse;
        ctx.strokeStyle = "#66BB6A";
        ctx.lineWidth   = 4;
        ctx.shadowColor = "#66BB6A";
        ctx.shadowBlur  = 12;
        ctx.beginPath();
        ctx.arc(player.x, player.y, TANK_SIZE * 0.7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
    if (player_cannon_timer > 0)
    {
        // 대포 이펙트 — 탱크 주변 주황 반짝임
        ctx.save();
        var pulse2 = Math.sin(player_cannon_timer * 0.2) * 0.3 + 0.5;
        ctx.globalAlpha = pulse2;
        ctx.strokeStyle = "#FF7043";
        ctx.lineWidth   = 3;
        ctx.shadowColor = "#FF7043";
        ctx.shadowBlur  = 14;
        ctx.beginPath();
        ctx.arc(player.x, player.y, TANK_SIZE * 0.65, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
}
