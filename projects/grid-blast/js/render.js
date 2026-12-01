const Render = (function () {
  function hexRgb(hex) {
    const h = hex.replace("#", "");
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16)
    ];
  }

  function rgba(rgb, a) {
    return "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + a + ")";
  }

  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ---------- pre-baked glossy gem sprites (fast + rich lighting) ---------- */

  let tileCache = {};
  let shineCache = {};

  function bakeTile(color, s) {
    const pad = Math.ceil(s * 0.2);
    const cv = document.createElement("canvas");
    cv.width = cv.height = s + pad * 2;
    const c = cv.getContext("2d");
    const padIn = s * 0.07;
    const depth = s * 0.11;
    const ix = pad + padIn, iy = pad + padIn;
    const iw = s - padIn * 2, ih = s - padIn * 2;
    const r = iw * 0.26;
    const dark = hexRgb(color.dark);
    const light = hexRgb(color.light);

    // extruded right side
    c.fillStyle = rgba([Math.max(0, dark[0] - 15), Math.max(0, dark[1] - 15), Math.max(0, dark[2] - 15)], 0.92);
    c.beginPath();
    c.moveTo(ix + iw, iy + r * 0.3);
    c.lineTo(ix + iw + depth * 0.75, iy + depth * 0.5 + r * 0.2);
    c.lineTo(ix + iw + depth * 0.75, iy + ih + depth * 0.5 - r * 0.2);
    c.lineTo(ix + iw, iy + ih - r * 0.3);
    c.closePath();
    c.fill();

    // extruded bottom side
    c.fillStyle = rgba([Math.max(0, dark[0] - 25), Math.max(0, dark[1] - 25), Math.max(0, dark[2] - 25)], 0.88);
    c.beginPath();
    c.moveTo(ix + r * 0.3, iy + ih);
    c.lineTo(ix + iw - r * 0.3, iy + ih);
    c.lineTo(ix + iw + depth * 0.5, iy + ih + depth * 0.55);
    c.lineTo(ix + depth * 0.5, iy + ih + depth * 0.55);
    c.closePath();
    c.fill();

    // glass body
    const top = c.createLinearGradient(ix, iy, ix + iw * 0.9, iy + ih);
    top.addColorStop(0, color.light);
    top.addColorStop(0.32, color.fill);
    top.addColorStop(0.72, color.fill);
    top.addColorStop(1, color.dark);
    c.fillStyle = top;
    rrect(c, ix, iy, iw, ih, r);
    c.fill();

    // inner refraction glow (light entering from top-left)
    c.save();
    c.globalCompositeOperation = "screen";
    const glass = c.createRadialGradient(ix + iw * 0.3, iy + ih * 0.24, 0, ix + iw * 0.38, iy + ih * 0.4, iw * 0.62);
    glass.addColorStop(0, "rgba(255,255,255,0.5)");
    glass.addColorStop(0.4, "rgba(255,255,255,0.13)");
    glass.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = glass;
    rrect(c, ix, iy, iw, ih, r);
    c.fill();

    // bounced light (GI) pooling at the bottom of the gem
    const gi = c.createRadialGradient(ix + iw * 0.5, iy + ih * 1.05, 0, ix + iw * 0.5, iy + ih * 1.05, iw * 0.6);
    gi.addColorStop(0, rgba(light, 0.5));
    gi.addColorStop(0.55, rgba(light, 0.14));
    gi.addColorStop(1, rgba(light, 0));
    c.fillStyle = gi;
    rrect(c, ix, iy, iw, ih, r);
    c.fill();

    // caustic crescent near the lower-right inner edge
    c.strokeStyle = rgba(light, 0.55);
    c.lineWidth = Math.max(1.5, s * 0.045);
    c.beginPath();
    c.arc(ix + iw * 0.52, iy + ih * 0.52, iw * 0.34, Math.PI * 0.18, Math.PI * 0.62);
    c.stroke();
    c.restore();

    // sheen band across the top third
    c.save();
    rrect(c, ix, iy, iw, ih, r);
    c.clip();
    const sheen = c.createLinearGradient(ix, iy, ix + iw * 0.5, iy + ih * 0.55);
    sheen.addColorStop(0, "rgba(255,255,255,0.5)");
    sheen.addColorStop(0.55, "rgba(255,255,255,0.1)");
    sheen.addColorStop(0.56, "rgba(255,255,255,0)");
    sheen.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = sheen;
    c.fillRect(ix, iy, iw, ih);
    c.restore();

    // fresnel rim: bright top-left edge fading out
    const rim = c.createLinearGradient(ix, iy, ix + iw, iy + ih);
    rim.addColorStop(0, "rgba(255,255,255,0.85)");
    rim.addColorStop(0.5, "rgba(255,255,255,0.15)");
    rim.addColorStop(1, rgba(light, 0.4));
    c.strokeStyle = rim;
    c.lineWidth = Math.max(1, s * 0.028);
    rrect(c, ix + 0.5, iy + 0.5, iw - 1, ih - 1, r);
    c.stroke();

    // inner ambient occlusion at the very bottom
    c.save();
    rrect(c, ix, iy, iw, ih, r);
    c.clip();
    const ao = c.createLinearGradient(0, iy + ih * 0.72, 0, iy + ih);
    ao.addColorStop(0, "rgba(0,0,0,0)");
    ao.addColorStop(1, "rgba(0,0,0,0.22)");
    c.fillStyle = ao;
    c.fillRect(ix, iy, iw, ih);
    c.restore();

    // hot specular highlights
    c.fillStyle = "rgba(255,255,255,0.95)";
    c.beginPath();
    c.ellipse(ix + iw * 0.24, iy + ih * 0.18, iw * 0.1, ih * 0.062, -0.6, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(255,255,255,0.5)";
    c.beginPath();
    c.ellipse(ix + iw * 0.42, iy + ih * 0.1, iw * 0.045, ih * 0.028, -0.5, 0, Math.PI * 2);
    c.fill();

    return { cv: cv, pad: pad };
  }

  function tileSprite(color, size) {
    const s = Math.round(size);
    const key = color.fill + "_" + s;
    if (!tileCache[key]) {
      if (Object.keys(tileCache).length > 96) tileCache = {};
      tileCache[key] = bakeTile(color, s);
    }
    return tileCache[key];
  }

  function shineSprite(size) {
    const s = Math.round(size);
    if (!shineCache[s]) {
      if (Object.keys(shineCache).length > 24) shineCache = {};
      const pad = Math.ceil(s * 0.2);
      const cv = document.createElement("canvas");
      cv.width = cv.height = s + pad * 2;
      const c = cv.getContext("2d");
      const padIn = s * 0.07;
      const ix = pad + padIn, iy = pad + padIn;
      const iw = s - padIn * 2, ih = s - padIn * 2;
      const g = c.createLinearGradient(ix, iy, ix + iw, iy + ih);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.42, "rgba(255,255,255,0.05)");
      g.addColorStop(0.5, "rgba(255,255,255,0.9)");
      g.addColorStop(0.58, "rgba(255,255,255,0.05)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      rrect(c, ix, iy, iw, ih, iw * 0.26);
      c.fill();
      shineCache[s] = { cv: cv, pad: pad };
    }
    return shineCache[s];
  }

  /** Glossy 3D gem block (sprite-cached) with dynamic glow, sweep light & squash scale */
  function drawTile(ctx, x, y, size, color, opts) {
    opts = opts || {};
    if (opts.invalid) {
      ctx.save();
      ctx.globalAlpha = opts.alpha || 0.3;
      const ipad = size * 0.08;
      rrect(ctx, x + ipad, y + ipad, size - ipad * 2, size - ipad * 2, size * 0.22);
      ctx.fillStyle = "rgba(255,60,80,0.4)";
      ctx.fill();
      ctx.restore();
      return;
    }

    const alpha = opts.alpha !== undefined ? opts.alpha : 1;
    const glow = opts.glow || 0;
    const t = opts.time || 0;
    const lift = opts.lift || 0;
    const scale = opts.scale || 1;
    const pulse = 0.82 + 0.18 * Math.sin(t * 0.006);
    const sp = tileSprite(color, size);

    ctx.save();
    ctx.globalAlpha = alpha;

    if (scale !== 1) {
      const ccx = x + size / 2, ccy = y + size / 2 - lift;
      ctx.translate(ccx, ccy);
      ctx.scale(scale, scale);
      ctx.translate(-ccx, -ccy);
    }

    // grounded contact shadow (stays low, softens as the gem lifts)
    const liftK = Math.min(1, lift / size);
    ctx.fillStyle = "rgba(0,0,0," + (0.42 * (1 - liftK * 0.5)) + ")";
    ctx.beginPath();
    ctx.ellipse(x + size * 0.52, y + size * 0.92, size * 0.4 * (1 - liftK * 0.3), size * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();

    if (glow > 0) {
      ctx.shadowColor = color.glow;
      ctx.shadowBlur = 26 * glow * pulse;
    }
    ctx.drawImage(sp.cv, x - sp.pad, y - sp.pad - lift);
    ctx.shadowBlur = 0;

    // roaming light sweep travelling diagonally across the board
    if (opts.sweep !== false) {
      let p = (x + y) * 0.0026 - t * 0.00042;
      p -= Math.floor(p);
      if (p < 0.14) {
        const sa = Math.sin((p / 0.14) * Math.PI) * 0.5;
        const sh = shineSprite(size);
        ctx.globalAlpha = alpha * sa;
        ctx.globalCompositeOperation = "screen";
        ctx.drawImage(sh.cv, x - sh.pad, y - sh.pad - lift);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = alpha;
      }
    }

    if (glow > 0.3) {
      const light = hexRgb(color.light);
      const padIn = size * 0.07;
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.strokeStyle = rgba(light, 0.35 * glow);
      ctx.lineWidth = 2;
      rrect(ctx, x + padIn - 1, y + padIn - 1 - lift, size - padIn * 2 + 2, size - padIn * 2 + 2, size * 0.24);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  /** Mirrored gem for the glossy-floor reflection below the board */
  function drawTileReflection(ctx, x, y, size, color, alpha, axisY) {
    const sp = tileSprite(color, size);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(0, axisY);
    ctx.scale(1, -1);
    ctx.translate(0, -axisY);
    ctx.drawImage(sp.cv, x - sp.pad, y - sp.pad);
    ctx.restore();
  }

  function drawCell(ctx, x, y, size) {
    const inset = 2.5;
    const ix = x + inset, iy = y + inset, iw = size - inset * 2, ih = size - inset * 2;
    ctx.save();
    rrect(ctx, ix, iy, iw, ih, size * 0.13);
    const well = ctx.createLinearGradient(ix, iy, ix + iw, iy + ih);
    well.addColorStop(0, "rgba(0,0,0,0.35)");
    well.addColorStop(0.5, "rgba(32,24,28,0.55)");
    well.addColorStop(1, "rgba(0,0,0,0.65)");
    ctx.fillStyle = well;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    ctx.beginPath();
    ctx.moveTo(ix + 3, iy + 2);
    ctx.lineTo(ix + iw - 3, iy + 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawBoardFrame(ctx, x, y, w, h, flash, time) {
    time = time || 0;
    const depth = Math.max(10, w * 0.025);
    ctx.save();

    ctx.shadowColor = "rgba(0,0,0,0.65)";
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = depth + 6;
    rrect(ctx, x, y, w, h, 20);
    ctx.fillStyle = "rgba(0,0,0,0.15)";
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    const face = ctx.createLinearGradient(x, y, x + w * 0.4, y + h);
    face.addColorStop(0, "rgba(72,58,68,0.96)");
    face.addColorStop(0.6, "rgba(42,34,40,0.98)");
    face.addColorStop(1, "rgba(28,22,26,1)");
    ctx.fillStyle = face;
    rrect(ctx, x, y, w, h, 20);
    ctx.fill();

    ctx.fillStyle = "rgba(18,14,16,1)";
    ctx.beginPath();
    ctx.moveTo(x + 16, y + h);
    ctx.lineTo(x + w - 16, y + h);
    ctx.quadraticCurveTo(x + w, y + h, x + w, y + h - 14);
    ctx.lineTo(x + w, y + h + depth);
    ctx.lineTo(x, y + h + depth);
    ctx.lineTo(x, y + h - 14);
    ctx.quadraticCurveTo(x, y + h, x + 16, y + h);
    ctx.fill();

    ctx.save();
    ctx.globalCompositeOperation = "overlay";
    const shimmer = 0.5 + 0.5 * Math.sin(time * 0.0025);
    ctx.fillStyle = "rgba(255,255,255," + (0.03 + shimmer * 0.04) + ")";
    rrect(ctx, x + 5, y + 5, w - 10, h * 0.35, 14);
    ctx.fill();
    ctx.restore();

    const rim = ctx.createLinearGradient(x, y, x + w, y + h);
    if (flash > 0) {
      rim.addColorStop(0, "rgba(255,230,120,0.95)");
      rim.addColorStop(0.5, "rgba(255,120,220,0.85)");
      rim.addColorStop(1, "rgba(100,180,255,0.9)");
    } else {
      rim.addColorStop(0, "rgba(255,210,170,0.5)");
      rim.addColorStop(0.5, "rgba(255,255,255,0.18)");
      rim.addColorStop(1, "rgba(220,160,140,0.45)");
    }
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.5 + flash * 2;
    rrect(ctx, x, y, w, h, 20);
    ctx.stroke();
    ctx.restore();
  }

  function drawRotateHint(ctx, cx, cy, flash) {
    ctx.save();
    ctx.font = "600 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = flash ? "rgba(255, 220, 120, 0.95)" : "rgba(255, 240, 220, 0.38)";
    ctx.fillText("↻ tap", cx, cy);
    ctx.restore();
  }

  function drawTrayHint(ctx, cx, cy) {
    ctx.save();
    ctx.font = "500 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(255, 230, 200, 0.28)";
    ctx.fillText("drag to slot to swap", cx, cy);
    ctx.restore();
  }

  function drawStarGem(ctx, x, y, size, time) {
    time = time || 0;
    var cx = x + size * 0.5;
    var cy = y + size * 0.5;
    var pulse = 0.72 + 0.28 * Math.sin(time * 0.008);
    var r = size * 0.18 * pulse;
    ctx.save();
    ctx.shadowColor = "rgba(255, 210, 80, 0.85)";
    ctx.shadowBlur = 14 * pulse;
    ctx.fillStyle = "rgba(255, 220, 100, " + (0.35 + pulse * 0.25) + ")";
    ctx.beginPath();
    for (var i = 0; i < 5; i++) {
      var a = -Math.PI / 2 + i * Math.PI * 2 / 5;
      var ax = cx + Math.cos(a) * r;
      var ay = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(ax, ay); else ctx.lineTo(ax, ay);
      var a2 = a + Math.PI / 5;
      ctx.lineTo(cx + Math.cos(a2) * r * 0.42, cy + Math.sin(a2) * r * 0.42);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255, 255, 240, 0.9)";
    ctx.font = "700 " + Math.max(8, size * 0.14) + "px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("★", cx, cy + 1);
    ctx.restore();
  }

  /** Bomb gem: dark orb, fizzing fuse spark, pulsing danger glow */
  function drawBombGem(ctx, x, y, size, time) {
    time = time || 0;
    var cx = x + size * 0.5;
    var cy = y + size * 0.54;
    var pulse = 0.6 + 0.4 * Math.sin(time * 0.007);
    var r = size * 0.2;
    ctx.save();

    // danger glow ring
    ctx.strokeStyle = "rgba(255, 90, 70, " + (0.25 + pulse * 0.35) + ")";
    ctx.lineWidth = 1.5 + pulse * 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r * (1.45 + pulse * 0.22), 0, Math.PI * 2);
    ctx.stroke();

    // orb body
    ctx.shadowColor = "rgba(255, 80, 60, " + (0.5 + pulse * 0.3) + ")";
    ctx.shadowBlur = 10 + pulse * 8;
    var body = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.1, cx, cy, r * 1.15);
    body.addColorStop(0, "#6a6a78");
    body.addColorStop(0.5, "#2e2e3a");
    body.addColorStop(1, "#14141c");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // specular
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.38, cy - r * 0.42, r * 0.2, r * 0.12, -0.6, 0, Math.PI * 2);
    ctx.fill();

    // fuse
    ctx.strokeStyle = "#c9a06a";
    ctx.lineWidth = Math.max(1.5, size * 0.03);
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.25, cy - r * 0.85);
    ctx.quadraticCurveTo(cx + r * 0.7, cy - r * 1.5, cx + r * 1.1, cy - r * 1.35);
    ctx.stroke();

    // fuse spark (flickering)
    var flick = 0.5 + 0.5 * Math.sin(time * 0.045);
    ctx.fillStyle = "rgba(255, 220, 120, " + (0.6 + flick * 0.4) + ")";
    ctx.shadowColor = "rgba(255, 180, 60, 0.9)";
    ctx.shadowBlur = 8 + flick * 6;
    ctx.beginPath();
    ctx.arc(cx + r * 1.1, cy - r * 1.35, size * 0.045 * (0.8 + flick * 0.6), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawTraySlot(ctx, x, y, w, h) {
    ctx.save();
    rrect(ctx, x + 8, y + 2, w - 16, h, 16);
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, "rgba(255,255,255,0.07)");
    g.addColorStop(1, "rgba(0,0,0,0.18)");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 220, 190, 0.12)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawSpotlight(ctx, cx, cy, radius, time) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = 0.35 + Math.sin(time * 0.003) * 0.1;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    g.addColorStop(0, "rgba(255,200,150,0.32)");
    g.addColorStop(0.6, "rgba(255,140,120,0.08)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  function drawClearHighlight(ctx, bx, by, cellSize, lines, time) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const a = Math.min(1, lines.ttl / 200) * 0.7;
    const span = cellSize * GRID_SIZE;
    lines.rows.forEach(function (r) {
      const g = ctx.createLinearGradient(bx, by + r * cellSize, bx + span, by + r * cellSize + cellSize);
      g.addColorStop(0, "rgba(255,200,80,0)");
      g.addColorStop(0.5, "rgba(255,240,140," + a + ")");
      g.addColorStop(1, "rgba(255,200,80,0)");
      ctx.fillStyle = g;
      ctx.fillRect(bx, by + r * cellSize, span, cellSize);
    });
    lines.cols.forEach(function (c) {
      const g = ctx.createLinearGradient(bx + c * cellSize, by, bx + c * cellSize + cellSize, by + span);
      g.addColorStop(0, "rgba(255,200,80,0)");
      g.addColorStop(0.5, "rgba(255,240,140," + a + ")");
      g.addColorStop(1, "rgba(255,200,80,0)");
      ctx.fillStyle = g;
      ctx.fillRect(bx + c * cellSize, by, cellSize, span);
    });
    ctx.restore();
  }

  function drawFloatingText(ctx, x, y, text, ttl, big, life) {
    const a = Math.min(1, ttl / 300);
    const appear = Math.min(1, (Math.max(life || 700, ttl) - ttl) / 130);
    const backOut = 1 + 1.9 * Math.pow(appear - 1, 3) + 0.9 * Math.pow(appear - 1, 2);
    const scale = (0.55 + 0.45 * backOut) * (1 + (1 - a) * 0.15);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.textAlign = "center";
    ctx.font = (big ? "800 24px" : "700 19px") + " system-ui,sans-serif";
    ctx.shadowColor = "rgba(255,200,80,0.8)";
    ctx.shadowBlur = big ? 16 : 8;
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillText(text, 1, 1);
    ctx.fillStyle = big ? "#ffd166" : "#fff";
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  function drawShape(ctx, ox, oy, cellSize, shape, color, opts) {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c]) {
          drawTile(ctx, ox + c * cellSize, oy + r * cellSize, cellSize, color, opts);
        }
      }
    }
  }

  function drawLightRays(ctx, w, h, time) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 5; i++) {
      const x = w * (0.1 + i * 0.2) + Math.sin(time * 0.0005 + i * 1.4) * 35;
      const g = ctx.createLinearGradient(x, 0, x + 60, h * 0.75);
      g.addColorStop(0, "rgba(255,200,140,0.1)");
      g.addColorStop(0.5, "rgba(255,160,120,0.04)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - 25, 0);
      ctx.lineTo(x + 70, h * 0.72);
      ctx.lineTo(x - 70, h * 0.72);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFloor(ctx, w, h, time) {
    const horizon = h * 0.72;
    ctx.save();
    const floor = ctx.createLinearGradient(0, horizon, 0, h);
    floor.addColorStop(0, "rgba(40,30,35,0)");
    floor.addColorStop(0.35, "rgba(35,28,32,0.35)");
    floor.addColorStop(1, "rgba(20,16,18,0.75)");
    ctx.fillStyle = floor;
    ctx.fillRect(0, horizon, w, h - horizon);

    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = "rgba(255,180,140,0.18)";
    ctx.lineWidth = 1;
    const vanX = w * 0.5;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(vanX + i * w * 0.04, horizon);
      ctx.lineTo(vanX + i * w * 0.35, h + 20);
      ctx.stroke();
    }
    for (let r = 0; r < 6; r++) {
      const p = r / 6;
      const y = horizon + (h - horizon) * p * p;
      ctx.globalAlpha = 0.08 * (1 - p);
      ctx.beginPath();
      ctx.moveTo(vanX - w * 0.5 * p, y);
      ctx.lineTo(vanX + w * 0.5 * p, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAurora(ctx, w, h, time) {
    const bands = [
      [255, 130, 170, 0.16],
      [140, 190, 255, 0.2],
      [255, 190, 120, 0.32]
    ];
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < bands.length; i++) {
      const b = bands[i];
      const yBase = h * b[3];
      const amp = h * (0.035 + i * 0.012);
      const thick = h * 0.1;
      const grad = ctx.createLinearGradient(0, yBase - thick, 0, yBase + thick);
      grad.addColorStop(0, "rgba(" + b[0] + "," + b[1] + "," + b[2] + ",0)");
      grad.addColorStop(0.5, "rgba(" + b[0] + "," + b[1] + "," + b[2] + ",0.055)");
      grad.addColorStop(1, "rgba(" + b[0] + "," + b[1] + "," + b[2] + ",0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      const step = w / 20;
      ctx.moveTo(-4, yBase - thick + Math.sin(time * 0.00022 + i * 2.3) * amp);
      for (let x = 0; x <= w + step; x += step) {
        ctx.lineTo(x, yBase - thick + Math.sin(x * 0.0035 + time * 0.00022 + i * 2.3) * amp);
      }
      for (let x2 = w + step; x2 >= -step; x2 -= step) {
        ctx.lineTo(x2, yBase + thick + Math.sin(x2 * 0.003 - time * 0.00018 + i * 1.7) * amp);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBackground(ctx, w, h, time) {
    const g = ctx.createLinearGradient(0, 0, w * 0.2, h);
    g.addColorStop(0, "#2a2228");
    g.addColorStop(0.4, "#322830");
    g.addColorStop(1, "#1e181c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    drawAurora(ctx, w, h, time);
    drawLightRays(ctx, w, h, time);

    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const pulse = 0.5 + 0.5 * Math.sin(time * 0.0008);
    [
      [0.28, 0.22, 255, 180, 120],
      [0.78, 0.18, 255, 140, 160],
      [0.55, 0.72, 240, 180, 200],
      [0.15, 0.65, 255, 210, 150]
    ].forEach(function (o, i) {
      const ox = w * (o[0] + Math.sin(time * 0.00035 + i * 2.1) * 0.07);
      const oy = h * (o[1] + Math.cos(time * 0.00028 + i) * 0.06);
      const orb = ctx.createRadialGradient(ox, oy, 0, ox, oy, w * 0.42);
      orb.addColorStop(0, "rgba(" + o[2] + "," + o[3] + "," + o[4] + "," + (0.14 * pulse) + ")");
      orb.addColorStop(0.55, "rgba(" + o[2] + "," + o[3] + "," + o[4] + "," + (0.04 * pulse) + ")");
      orb.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = orb;
      ctx.fillRect(0, 0, w, h);
    });
    ctx.restore();

    drawFloor(ctx, w, h, time);

    ctx.save();
    for (let i = 0; i < 55; i++) {
      const px = (i * 137 + time * 0.01) % w;
      const py = (i * 89 + time * 0.007) % (h * 0.65);
      const tw = 0.3 + 0.7 * Math.sin(time * 0.004 + i);
      ctx.globalAlpha = tw * 0.35;
      ctx.fillStyle = i % 5 === 0 ? "rgba(255,220,180,0.85)" : "#fff";
      ctx.beginPath();
      ctx.arc(px, py, i % 7 === 0 ? 1.8 : 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const vig = ctx.createRadialGradient(w * 0.5, h * 0.4, w * 0.05, w * 0.5, h * 0.48, w * 0.92);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.5)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  return {
    drawTile, drawCell, drawBoardFrame, drawTraySlot, drawClearHighlight,
    drawFloatingText, drawShape, drawBackground, drawSpotlight, drawRotateHint,
    drawTrayHint, drawStarGem, drawBombGem, drawTileReflection, rrect
  };
})();
