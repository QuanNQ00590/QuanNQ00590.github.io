/** Grid Blast 2.0 — physics FX: tile shards with gravity & bounce, sparks, rings, shake, score pops */
const FX = (function () {
  var parts = [];
  var rings = [];
  var pops = [];
  var shakeMag = 0;
  var MAX_PARTS = 420;

  function addShake(p) {
    shakeMag = Math.min(16, shakeMag + p);
  }

  function getOffset() {
    if (shakeMag < 0.15) return { x: 0, y: 0 };
    return {
      x: (Math.random() * 2 - 1) * shakeMag,
      y: (Math.random() * 2 - 1) * shakeMag * 0.7
    };
  }

  /** Exploding tile: rounded shards that arc, spin, fall and bounce on floorY */
  function burstTile(cx, cy, size, color, floorY) {
    for (var i = 0; i < 6; i++) {
      if (parts.length >= MAX_PARTS) break;
      var a = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.6;
      var sp = 0.06 + Math.random() * 0.22;
      var life = 850 + Math.random() * 450;
      parts.push({
        kind: "shard",
        x: cx + (Math.random() - 0.5) * size * 0.5,
        y: cy + (Math.random() - 0.5) * size * 0.5,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 0.14 - Math.random() * 0.2,
        g: 0.0016,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.018,
        s: size * (0.16 + Math.random() * 0.2),
        life: life,
        ttl: life,
        color: color,
        floorY: floorY
      });
    }
    for (var j = 0; j < 4; j++) {
      if (parts.length >= MAX_PARTS) break;
      var sa = Math.random() * Math.PI * 2;
      var ssp = 0.15 + Math.random() * 0.3;
      var slife = 350 + Math.random() * 300;
      parts.push({
        kind: "spark",
        x: cx, y: cy,
        vx: Math.cos(sa) * ssp,
        vy: Math.sin(sa) * ssp - 0.08,
        g: 0.0006,
        s: 1.4 + Math.random() * 2,
        life: slife,
        ttl: slife,
        tint: color.light
      });
    }
  }

  /** Golden twinkle burst (star gems, rewards) */
  function sparkle(cx, cy, radius, tint) {
    tint = tint || "#ffe08a";
    for (var i = 0; i < 7; i++) {
      if (parts.length >= MAX_PARTS) break;
      var a = Math.random() * Math.PI * 2;
      var d = Math.random() * radius;
      var life = 400 + Math.random() * 400;
      parts.push({
        kind: "spark",
        x: cx + Math.cos(a) * d,
        y: cy + Math.sin(a) * d,
        vx: Math.cos(a) * 0.05,
        vy: Math.sin(a) * 0.05 - 0.05,
        g: 0.0002,
        s: 1.2 + Math.random() * 2.2,
        life: life,
        ttl: life,
        tint: tint
      });
    }
  }

  /** Small dust puff where a tile lands */
  function impact(cx, cy, size) {
    for (var i = 0; i < 3; i++) {
      if (parts.length >= MAX_PARTS) break;
      var life = 250 + Math.random() * 200;
      parts.push({
        kind: "spark",
        x: cx + (Math.random() - 0.5) * size * 0.7,
        y: cy,
        vx: (Math.random() - 0.5) * 0.14,
        vy: -0.03 - Math.random() * 0.05,
        g: 0.0003,
        s: 1 + Math.random() * 1.6,
        life: life,
        ttl: life,
        tint: "rgba(255,235,210,0.9)"
      });
    }
  }

  function ring(cx, cy, startR, tint) {
    rings.push({ x: cx, y: cy, r: startR, vr: 0.32, life: 420, ttl: 420, tint: tint || "#ffd166" });
  }

  function scorePop(cx, cy, text, tint, px) {
    pops.push({ x: cx, y: cy, text: text, tint: tint || "#fff", life: 850, ttl: 850, px: px || 15 });
  }

  function update(dt) {
    shakeMag *= Math.pow(0.85, dt / 16);
    if (shakeMag < 0.1) shakeMag = 0;

    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.vr) p.rot += p.vr * dt;
      if (p.floorY && p.y > p.floorY) {
        p.y = p.floorY;
        p.vy *= -0.45;
        p.vx *= 0.72;
        p.vr = (p.vr || 0) * 0.6;
        if (Math.abs(p.vy) < 0.04) {
          p.vy = 0;
          p.g = 0;
          p.ttl = Math.min(p.ttl, 240);
        }
      }
      p.ttl -= dt;
      if (p.ttl <= 0) parts.splice(i, 1);
    }

    for (var r = rings.length - 1; r >= 0; r--) {
      var rg = rings[r];
      rg.r += rg.vr * dt;
      rg.ttl -= dt;
      if (rg.ttl <= 0) rings.splice(r, 1);
    }

    for (var k = pops.length - 1; k >= 0; k--) {
      var po = pops[k];
      po.y -= 0.05 * dt;
      po.ttl -= dt;
      if (po.ttl <= 0) pops.splice(k, 1);
    }
  }

  function draw(ctx) {
    var i, p, a;

    for (i = 0; i < parts.length; i++) {
      p = parts[i];
      if (p.kind !== "shard") continue;
      a = Math.min(1, p.ttl / 260);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      Render.rrect(ctx, -p.s / 2, -p.s / 2, p.s, p.s, p.s * 0.28);
      ctx.fillStyle = p.color.fill;
      ctx.fill();
      Render.rrect(ctx, -p.s / 2, -p.s / 2, p.s, p.s * 0.45, p.s * 0.28);
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (i = 0; i < parts.length; i++) {
      p = parts[i];
      if (p.kind !== "spark") continue;
      a = Math.min(1, p.ttl / p.life * 1.4);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.tint;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
      ctx.fill();
    }
    for (i = 0; i < rings.length; i++) {
      var rg = rings[i];
      a = rg.ttl / rg.life;
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = rg.tint;
      ctx.lineWidth = 1 + 3.5 * a;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    for (i = 0; i < pops.length; i++) {
      var po = pops[i];
      a = Math.min(1, po.ttl / 300);
      var appear = Math.min(1, (po.life - po.ttl) / 120);
      var sc = 0.5 + 0.5 * (1 - (1 - appear) * (1 - appear));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(po.x, po.y);
      ctx.scale(sc, sc);
      ctx.font = "800 " + po.px + "px system-ui,sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillText(po.text, 1, 1.5);
      ctx.fillStyle = po.tint;
      ctx.fillText(po.text, 0, 0);
      ctx.restore();
    }
  }

  function clear() {
    parts = [];
    rings = [];
    pops = [];
    shakeMag = 0;
  }

  return { addShake, getOffset, burstTile, sparkle, impact, ring, scorePop, update, draw, clear };
})();
