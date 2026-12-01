'use strict';
// All game art is drawn procedurally: themes, parallax backgrounds, tiles, hazards, player skins.
(function () {
  const GG = window.GG, P = GG.PHYS;

  GG.THEMES = {
    easy: { key: 'easy', name: 'NEON CITY', music: 'city', sky: ['#07001c', '#2a0a58', '#ff3d8f'],
      far: '#2a0b52', near: '#15032f', win: '#ff78dc', ground: '#14042e', ground2: '#241050', edge: '#5ffcff', edge2: '#ff2bd6',
      block: '#220a4a', blockEdge: '#c56bff', spike: '#ff2bd6', spike2: '#6a0660', saw: '#ff5a8a', ui: '#5ffcff', abyss: '#12002a' },
    medium: { key: 'medium', name: 'CYBER FACTORY', music: 'factory', sky: ['#01080d', '#0a2430', '#ff7a1a'],
      far: '#0c2632', near: '#071a24', win: '#ffb000', ground: '#0f1e27', ground2: '#1a3240', edge: '#ffb000', edge2: '#ff5a1f',
      block: '#18303c', blockEdge: '#ffb000', spike: '#ff7a1a', spike2: '#5a1e00', saw: '#ffd23a', ui: '#ffb000', abyss: '#030c12' },
    hard: { key: 'hard', name: 'VOID CORE', music: 'void', sky: ['#000000', '#060017', '#22004a'],
      far: '#1a0a3a', near: '#0d0522', win: '#39ff88', ground: '#06030e', ground2: '#120a28', edge: '#39ff88', edge2: '#b388ff',
      block: '#0e0822', blockEdge: '#39ff88', spike: '#ff2050', spike2: '#4a0014', saw: '#ff2050', ui: '#39ff88', abyss: '#000000' },
  };

  GG.SKINS = [
    { id: 'glitch', name: 'Glitch', price: 0, body: '#5ffcff', dark: '#06283a', trail: '#5ffcff', scarf: '#ff2bd6' },
    { id: 'pinkwave', name: 'Pinkwave', price: 150, body: '#ff5ee8', dark: '#3a0a33', trail: '#ff5ee8', scarf: '#5ffcff' },
    { id: 'toxic', name: 'Toxic', price: 300, body: '#9dff3a', dark: '#1d3a05', trail: '#9dff3a', scarf: '#b388ff', antenna: 1 },
    { id: 'solar', name: 'Solar', price: 500, body: '#ffd23a', dark: '#3a2600', trail: '#ffb300', scarf: '#ff3d1f', visor: '#ff7a00' },
    { id: 'ghost', name: 'Ghost', price: 800, body: 'rgba(235,240,255,.72)', dark: '#1a1a2e', trail: '#ffffff', scarf: '#b3e5ff', ghost: 1 },
    { id: 'inferno', name: 'Inferno', price: 1200, body: '#ff5a1f', dark: '#3a0800', trail: '#ff9a1f', scarf: '#ffd23a', fire: 1 },
    { id: 'circuit', name: 'Circuit', price: 1600, body: '#10251a', dark: '#39ff88', trail: '#39ff88', scarf: '#39ff88', eye: '#10251a', circuit: 1 },
    { id: 'kitty', name: 'Kitty', price: 2200, body: '#ffb3d9', dark: '#4a1030', trail: '#ffb3d9', scarf: '#ff5ea0', ears: 1 },
    { id: 'rainbow', name: 'Rainbow', price: 3500, body: 'rainbow', dark: '#111122', trail: 'rainbow', scarf: 'rainbow' },
    { id: 'star', name: 'Superstar', stars: 45, body: '#fff1a0', dark: '#5a3a00', trail: '#ffe14d', scarf: '#ff2bd6', crown: 1 },
    { id: 'void', name: 'Void Walker', stars: 80, body: '#05030c', dark: '#b388ff', trail: '#b388ff', scarf: '#b388ff', eye: '#fff', outline: '#b388ff' },
  ];
  GG.skin = (id) => GG.SKINS.find((s) => s.id === id) || GG.SKINS[0];

  const A = GG.art = { t: 0 };
  const rrect = A.rrect = (c, x, y, w, h, r) => {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  };
  function sprite(w, h, res, fn) {
    const cv = document.createElement('canvas'); cv.width = Math.ceil(w * res); cv.height = Math.ceil(h * res);
    const x = cv.getContext('2d'); x.scale(res, res); fn(x); return cv;
  }
  const hash = (a, b) => ((Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663)) >>> 0);
  const glowCache = {};
  // Soft radial glow sprite in a given colour (drawn additively).
  A.glow = (col) => glowCache[col] || (glowCache[col] = sprite(64, 64, 1, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, col); g.addColorStop(0.35, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalAlpha = 0.9; c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  }));
  function glowAt(c, col, x, y, r, a) { c.globalAlpha = a; c.drawImage(A.glow(col), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }

  // ---------- pre-rendered layers & sprites ----------
  A.init = function () {
    const r = GG.rng(777);
    const L = A.layers = {};
    // Neon City skylines
    const cityFar = []; for (let x = 0; x < 1800;) { const w = 40 + r() * 70; cityFar.push({ x, w, h: 60 + r() * 130, ant: r() < 0.35 }); x += w + r() * 10; }
    A.antennas = cityFar.filter((b) => b.ant).map((b) => ({ x: b.x + b.w / 2, y: 200 - b.h - 18, ph: r() * 6 }));
    L.cityFar = { period: 1800, h: 200, c: sprite(1800, 200, 1.5, (c) => {
      for (const b of cityFar) {
        c.fillStyle = GG.THEMES.easy.far; c.fillRect(b.x, 200 - b.h, b.w, b.h);
        if (b.ant) { c.fillRect(b.x + b.w / 2 - 1, 200 - b.h - 18, 2, 18); }
        c.fillStyle = 'rgba(255,120,220,.18)';
        for (let y = 200 - b.h + 10; y < 195; y += 14) for (let x = b.x + 6; x < b.x + b.w - 6; x += 10) if (r() < 0.25) c.fillRect(x, y, 4, 6);
      }
    }) };
    const cityNear = []; for (let x = 0; x < 1600;) { const w = 60 + r() * 90; cityNear.push({ x, w, h: 40 + r() * 110 }); x += w + 8 + r() * 30; }
    L.cityNear = { period: 1600, h: 160, c: sprite(1600, 160, 1.5, (c) => {
      for (const b of cityNear) {
        const g = c.createLinearGradient(0, 160 - b.h, 0, 160); g.addColorStop(0, '#1d0640'); g.addColorStop(1, GG.THEMES.easy.near);
        c.fillStyle = g; c.fillRect(b.x, 160 - b.h, b.w, b.h);
        c.fillStyle = r() < 0.5 ? '#ff2bd6' : '#5ffcff'; c.globalAlpha = 0.8; c.fillRect(b.x, 160 - b.h, b.w, 2); c.globalAlpha = 1;
        for (let y = 160 - b.h + 10; y < 155; y += 12) for (let x = b.x + 5; x < b.x + b.w - 8; x += 9) {
          if (r() < 0.35) { c.fillStyle = r() < 0.7 ? 'rgba(255,120,220,.55)' : 'rgba(95,252,255,.55)'; c.fillRect(x, y, 4, 5); }
        }
      }
    }) };
    // neon billboards (glow baked in), placed on the near skyline
    const words = [['ARCADE', '#ff2bd6'], ['24/7', '#5ffcff'], ['FLIP!', '#ffe45e'], ['NEON', '#ff2bd6'], ['GLITCH', '#5ffcff']];
    A.signs = words.map(([w, col]) => ({ col, spr: sprite(120, 44, 2, (c) => {
      c.font = '900 22px "Arial Black",system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = 'rgba(10,0,30,.85)'; rrect(c, 6, 4, 108, 36, 8); c.fill();
      c.strokeStyle = col; c.lineWidth = 2; c.shadowColor = col; c.shadowBlur = 10; c.stroke();
      c.fillStyle = col; c.fillText(w, 60, 23); c.shadowBlur = 4; c.fillStyle = '#fff'; c.globalAlpha = 0.7; c.fillText(w, 60, 23);
    }) }));
    A.signPos = [[220, 70, 0], [700, 50, 1], [1080, 80, 2], [1420, 60, 3]].map(([x, h, i]) => ({ x, h, i, ph: r() * 9 }));
    A.cars = []; for (let i = 0; i < 6; i++) A.cars.push({ x: r() * 2400, y: 90 + r() * 150, p: 0.25 + r() * 0.35, v: 60 + r() * 120, col: r() < 0.5 ? '#5ffcff' : '#ff2bd6' });
    A.rain = []; for (let i = 0; i < 60; i++) A.rain.push([r(), r(), 0.5 + r() * 0.8]);
    // Cyber Factory structures
    const fac = []; for (let x = 0; x < 1500;) { const t = r(); const w = t < 0.35 ? 30 + r() * 20 : 70 + r() * 90; fac.push({ x, w, h: t < 0.35 ? 150 + r() * 60 : 60 + r() * 90, chim: t < 0.35 }); x += w + 10 + r() * 40; }
    L.facNear = { period: 1500, h: 220, lights: fac.filter((b) => b.chim).map((b) => ({ x: b.x + b.w / 2, y: 220 - b.h - 4 })), c: sprite(1500, 220, 1.5, (c) => {
      c.strokeStyle = '#0d2a36'; c.lineWidth = 2;
      c.beginPath(); for (let x = 0; x < 1500; x += 30) { c.moveTo(x, 150); c.lineTo(x + 30, 120); c.moveTo(x, 120); c.lineTo(x + 30, 150); } c.stroke();
      c.fillStyle = '#0d2a36'; c.fillRect(0, 118, 1500, 4); c.fillRect(0, 148, 1500, 4);
      for (const b of fac) {
        c.fillStyle = GG.THEMES.medium.near;
        if (b.chim) { c.fillRect(b.x, 220 - b.h, b.w, b.h); c.fillStyle = '#12303d'; c.fillRect(b.x - 3, 220 - b.h, b.w + 6, 8); c.fillRect(b.x - 3, 220 - b.h + 40, b.w + 6, 5); }
        else {
          rrect(c, b.x, 220 - b.h, b.w, b.h + 10, 10); c.fill();
          c.fillStyle = 'rgba(255,150,40,.5)'; for (let y = 220 - b.h + 14; y < 210; y += 18) c.fillRect(b.x + 8, y, b.w - 16, 3);
        }
      }
    }) };
    const gear = (R, teeth) => sprite(R * 2 + 4, R * 2 + 4, 1.5, (c) => {
      c.translate(R + 2, R + 2); c.fillStyle = '#0b2330'; c.beginPath();
      for (let i = 0; i < teeth * 2; i++) { const a = (i / (teeth * 2)) * Math.PI * 2, rr = i % 2 ? R * 0.84 : R; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); c.lineTo(Math.cos(a + Math.PI / teeth) * rr, Math.sin(a + Math.PI / teeth) * rr); }
      c.closePath(); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(0, 0, R * 0.3, 0, 7); c.fill();
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * R * 0.58, Math.sin(a) * R * 0.58, R * 0.14, 0, 7); c.fill(); }
    });
    A.gears = [gear(110, 14), gear(70, 10), gear(45, 8)];
    A.gearPos = [[150, 150, 0, 1], [390, 230, 1, -1], [560, 110, 2, 1], [900, 180, 0, -1], [1100, 250, 1, 1], [1260, 130, 2, -1]];
    A.sparks = []; for (let i = 0; i < 10; i++) A.sparks.push({ x: r() * 1400, y: 60 + r() * 120, ph: r() });
    A.dust = []; for (let i = 0; i < 30; i++) A.dust.push([r(), r(), 1 + r() * 2.5, r()]);
    // Void Core
    A.stars = []; for (let i = 0; i < 140; i++) A.stars.push([r() * 2000, r() * 360 - 60, r() * 1.6 + 0.4, r()]);
    A.cubes = []; for (let i = 0; i < 7; i++) A.cubes.push({ x: 100 + i * 260 + r() * 80, y: 80 + r() * 200, s: 20 + r() * 40, sp: 0.3 + r() * 0.7 });
    A.cols = []; for (let i = 0; i < 26; i++) A.cols.push([r(), 0.4 + r() * 0.8, r()]);
    A.shards = []; for (let i = 0; i < 9; i++) A.shards.push({ x: r() * 1600, y: 70 + r() * 240, s: 6 + r() * 12, v: 0.2 + r() * 0.8, ph: r() * 6 });
    // Saw sprites per theme
    A.saws = {};
    for (const k in GG.THEMES) {
      const th = GG.THEMES[k];
      A.saws[k] = sprite(92, 92, 3, (c) => {
        c.translate(46, 46);
        c.fillStyle = th.saw; c.globalAlpha = 0.25; c.beginPath(); c.arc(0, 0, 44, 0, 7); c.fill(); c.globalAlpha = 1;
        const g = c.createRadialGradient(-10, -10, 4, 0, 0, 40); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#c9cfdc'); g.addColorStop(1, th.saw);
        c.fillStyle = g; c.beginPath();
        for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; c.lineTo(Math.cos(a) * 40, Math.sin(a) * 40); c.lineTo(Math.cos(a + 0.2) * 30, Math.sin(a + 0.2) * 30); }
        c.closePath(); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1; c.stroke();
        c.fillStyle = '#1a1a26'; c.beginPath(); c.arc(0, 0, 14, 0, 7); c.fill();
        c.strokeStyle = th.saw; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 22, 0, 7); c.stroke();
        c.fillStyle = '#e8ecf5'; c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fill();
        c.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 3; i++) { const a = i * 2.1; c.fillRect(Math.cos(a) * 9 - 1.5, Math.sin(a) * 9 - 1.5, 3, 3); }
      });
    }
    A.coinSpr = sprite(40, 40, 3, (c) => {
      c.translate(20, 20);
      const gl = c.createRadialGradient(0, 0, 6, 0, 0, 20); gl.addColorStop(0, 'rgba(255,210,60,.55)'); gl.addColorStop(1, 'rgba(255,210,60,0)');
      c.fillStyle = gl; c.beginPath(); c.arc(0, 0, 20, 0, 7); c.fill();
      const g = c.createLinearGradient(0, -11, 0, 11); g.addColorStop(0, '#fff6b0'); g.addColorStop(0.5, '#ffc400'); g.addColorStop(1, '#c77800');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill();
      c.strokeStyle = '#a35c00'; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, 8, 0, 7); c.stroke();
      c.fillStyle = '#fff4c2'; c.beginPath(); c.moveTo(2, -7); c.lineTo(-4, 1); c.lineTo(0, 1); c.lineTo(-2, 7); c.lineTo(4, -1); c.lineTo(0, -1); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(-4, -5, 3, 1.6, -0.6, 0, 7); c.fill();
    });
  };

  // Draw only the visible slice of a repeating parallax layer.
  function tile(c, layer, camX, p, y, VW) {
    const per = layer.period, sc = layer.c.width / per;
    for (let dx = -wrap(camX * p, per); dx < VW; dx += per) {
      const v0 = Math.max(0, -dx), v1 = Math.min(per, VW - dx);
      if (v1 > v0) c.drawImage(layer.c, v0 * sc, 0, (v1 - v0) * sc, layer.c.height, dx + v0, y, v1 - v0, layer.h);
    }
  }
  const wrap = (v, m) => ((v % m) + m) % m;

  // Parts of the background that never move (sky, sun, glows, abyss), cached per theme and canvas size.
  const statics = {};
  function drawStatic(c, th, VW, top, bot) {
    const g = c.createLinearGradient(0, top, 0, P.FLOOR);
    g.addColorStop(0, th.sky[0]); g.addColorStop(0.6, th.sky[1]); g.addColorStop(1, th.sky[2]);
    c.fillStyle = g; c.fillRect(0, top, VW, P.FLOOR - top + 1);
    if (th.key === 'easy') {
      const cx = VW * 0.7, cy = 250, R = 120;
      glowAt(c, 'rgba(255,60,160,.6)', cx, cy - 20, R * 1.9, 0.5);
      c.save(); c.beginPath(); c.rect(cx - R, cy - R, R * 2, R * 0.55);
      for (let i = 0, y = cy - R * 0.45; y < cy + 10; i++) { const h = 12 - i * 1.5; c.rect(cx - R, y, R * 2, Math.max(2, h)); y += h + 3 + i * 1.2; }
      c.clip();
      const sg = c.createLinearGradient(0, cy - R, 0, cy + R * 0.2); sg.addColorStop(0, '#ffe45e'); sg.addColorStop(1, '#ff2bd6');
      c.fillStyle = sg; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill(); c.restore();
      const hz = c.createLinearGradient(0, P.FLOOR - 90, 0, P.FLOOR); hz.addColorStop(0, 'rgba(255,43,214,0)'); hz.addColorStop(1, 'rgba(255,43,214,.16)');
      c.fillStyle = hz; c.fillRect(0, P.FLOOR - 90, VW, 90);
    } else if (th.key === 'medium') {
      const hg = c.createRadialGradient(VW * 0.5, P.FLOOR, 10, VW * 0.5, P.FLOOR, VW * 0.7);
      hg.addColorStop(0, 'rgba(255,120,30,.35)'); hg.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = hg; c.fillRect(0, top, VW, P.FLOOR - top);
    }
    const ag = c.createLinearGradient(0, P.FLOOR, 0, P.FLOOR + 80);
    ag.addColorStop(0, th.abyss); ag.addColorStop(1, '#000'); c.fillStyle = ag; c.fillRect(0, P.FLOOR, VW, bot - P.FLOOR + 2);
  }

  // ---------- backgrounds ----------
  A.bg = function (c, th, camX, t, VW, top, bot) {
    const cv = c.canvas, key = th.key + ':' + cv.width + 'x' + cv.height;
    let st = statics[key];
    if (!st) {
      st = statics[key] = document.createElement('canvas'); st.width = cv.width; st.height = cv.height;
      const sx = st.getContext('2d'); sx.setTransform(c.getTransform()); drawStatic(sx, th, VW, top, bot);
    }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(st, 0, 0); c.restore();
    c.fillStyle = '#fff';
    const sOff = camX * 0.02;
    for (const s of A.stars) {
      const x = wrap(s[0] - sOff, 2000); if (x > VW || (th.key === 'easy' && x > VW * 0.52 && s[1] > 110)) continue;
      c.globalAlpha = (th.key === 'medium' ? 0.25 : 0.55) * (0.5 + 0.5 * Math.sin(t * 2 + s[3] * 9)); c.fillRect(x, s[1], s[2], s[2]);
    }
    c.globalAlpha = 1;
    if (th.key === 'easy') bgCity(c, th, camX, t, VW, top);
    else if (th.key === 'medium') bgFactory(c, th, camX, t, VW, top);
    else bgVoid(c, th, camX, t, VW, top, bot);
  };
  function bgCity(c, th, camX, t, VW, top) {
    tile(c, A.layers.cityFar, camX, 0.1, P.FLOOR - 200, VW);
    // blinking antenna lights
    const off = wrap(camX * 0.1, 1800);
    for (const a of A.antennas) for (let x = a.x - off; x < VW + 10; x += 1800) if (x > -10 && Math.sin(t * 3 + a.ph) > 0.2) glowAt(c, '#ff3040', x, P.FLOOR - 200 + a.y, 6, 0.9);
    // flying cars with light trails
    for (const car of A.cars) {
      const x = wrap(car.x - camX * car.p - t * car.v, 2400) - 200; if (x < -60 || x > VW + 60) continue;
      const s = 0.6 + car.p, y = car.y;
      const tg = c.createLinearGradient(x, 0, x + 60 * s, 0); tg.addColorStop(0, car.col); tg.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.35; c.fillStyle = tg; c.fillRect(x + 8 * s, y - 1, 60 * s, 2); c.globalAlpha = 1;
      c.fillStyle = '#0d0224'; rrect(c, x - 9 * s, y - 3 * s, 18 * s, 6 * s, 3 * s); c.fill();
      c.fillStyle = car.col; c.fillRect(x - 5 * s, y - 2 * s, 7 * s, 1.5 * s);
      glowAt(c, '#fff5c0', x - 9 * s, y, 7 * s, 0.8); glowAt(c, '#ff3040', x + 9 * s, y, 4 * s, 0.7);
    }
    tile(c, A.layers.cityNear, camX, 0.25, P.FLOOR - 160, VW);
    const off2 = wrap(camX * 0.25, 1600);
    for (const sp of A.signPos) {
      for (let x = sp.x - off2; x < VW + 130; x += 1600) {
        if (x < -130) continue;
        const flick = Math.sin(t * 13 + sp.ph) > -0.93 && !(Math.sin(t * 0.7 + sp.ph) > 0.97);
        const s = A.signs[sp.i]; c.globalAlpha = flick ? 0.42 : 0.12; c.drawImage(s.spr, x, P.FLOOR - 160 + sp.h - 44, 120, 44); c.globalAlpha = 1;
        c.fillStyle = '#12032a'; c.fillRect(x + 56, P.FLOOR - 160 + sp.h, 6, 60);
      }
    }
    // neon rain
    c.strokeStyle = 'rgba(160,240,255,.16)'; c.lineWidth = 1; c.beginPath();
    for (const [a, b2, v] of A.rain) {
      const x = wrap(a * 1400 - camX * 0.5 - t * 40, VW + 40) - 20, y = wrap(b2 * 500 + t * 420 * v, 500) + top - 60;
      c.moveTo(x, y); c.lineTo(x - 4, y + 14);
    }
    c.stroke();
  }
  function bgFactory(c, th, camX, t, VW, top) {
    const off = wrap(camX * 0.08, 1400);
    for (const [gx, gy, gi, dir] of A.gearPos) {
      for (let k = -1; k <= 1; k++) {
        const x = gx - off + k * 1400; const spr = A.gears[gi], hw = spr.width / 3; if (x < -hw || x > VW + hw) continue;
        c.save(); c.translate(x, gy); c.rotate(t * 0.4 * dir / (gi + 1)); c.drawImage(spr, -hw, -hw, hw * 2, hw * 2); c.restore();
      }
    }
    const ly = A.layers.facNear, off2 = wrap(camX * 0.25, ly.period), base = P.FLOOR - 220;
    // steam puffs from the chimneys
    c.fillStyle = 'rgb(190,215,225)';
    for (const L of ly.lights) for (let x = L.x - off2; x < VW + 40; x += ly.period) {
      if (x < -40) continue;
      for (let i = 0; i < 3; i++) { const ph = (t * 0.35 + i / 3 + L.x * 0.01) % 1; c.globalAlpha = (1 - ph) * 0.14; c.beginPath(); c.arc(x + Math.sin(ph * 5 + i) * 6, base + L.y - ph * 70, 5 + ph * 16, 0, 7); c.fill(); }
    }
    c.globalAlpha = 1;
    tile(c, ly, camX, 0.25, base, VW);
    if (Math.sin(t * 4) > 0) for (const L of ly.lights) for (let x = L.x - off2; x < VW; x += ly.period) if (x > -5) glowAt(c, '#ff3030', x, base + L.y, 6, 0.9);
    // falling sparks
    const off3 = wrap(camX * 0.3, 1400);
    for (const s of A.sparks) {
      const x0 = s.x - off3; if (x0 < -20 || x0 > VW + 20) continue;
      for (let i = 0; i < 4; i++) { const ph = (t * 1.2 + s.ph + i * 0.13) % 1; const x = x0 + ph * 18 + i * 3, y = s.y + ph * ph * 120; c.globalAlpha = (1 - ph) * 0.9; c.fillStyle = i % 2 ? '#ffd23a' : '#fff1b0'; c.fillRect(x, y, 2, 2); }
    }
    // floating dust
    for (const [a, b2, s, ph] of A.dust) { c.globalAlpha = 0.12 + 0.1 * Math.sin(t + ph * 9); c.fillStyle = '#ffb060'; const x = wrap(a * 1600 - camX * 0.4 + Math.sin(t * 0.5 + ph * 6) * 20, VW + 20) - 10; c.beginPath(); c.arc(x, top + 40 + b2 * (P.FLOOR - top - 60), s, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }
  function bgVoid(c, th, camX, t, VW, top, bot) {
    // aurora ribbons
    for (let k = 0; k < 2; k++) {
      const col = k ? 'rgba(179,136,255,' : 'rgba(57,255,136,', y0 = 110 + k * 60;
      c.beginPath(); c.moveTo(0, y0);
      for (let x = 0; x <= VW + 40; x += 40) c.lineTo(x, y0 + Math.sin(x * 0.006 + t * 0.6 + k * 2 - camX * 0.0008) * 30 + Math.sin(x * 0.013 - t * 0.4) * 12);
      for (let x = VW + 40; x >= 0; x -= 40) c.lineTo(x, y0 + 55 + Math.sin(x * 0.006 + t * 0.6 + k * 2 + 0.6 - camX * 0.0008) * 30);
      const ag = c.createLinearGradient(0, y0 - 30, 0, y0 + 90); ag.addColorStop(0, col + '0)'); ag.addColorStop(0.5, col + '.12)'); ag.addColorStop(1, col + '0)');
      c.fillStyle = ag; c.fill();
    }
    const rx = VW * 0.72 - (camX * 0.02) % 200, ry = 200;
    c.lineWidth = 2;
    for (let i = 0; i < 5; i++) { const R = ((t * 40 + i * 60) % 300); c.strokeStyle = `rgba(179,136,255,${0.35 * (1 - R / 300)})`; c.beginPath(); c.arc(rx, ry, R, 0, 7); c.stroke(); }
    glowAt(c, 'rgba(179,136,255,.8)', rx, ry, 40 + Math.sin(t * 3) * 6, 0.5);
    // digital rain
    for (const [a, v, ph] of A.cols) {
      const x = wrap(a * 1500 - camX * 0.12, VW + 20) - 10, head = wrap(t * 160 * v + ph * 600, 520) + top - 60;
      for (let i = 0; i < 7; i++) { c.globalAlpha = (1 - i / 7) * 0.28; c.fillStyle = i ? '#39ff88' : '#c8ffe0'; c.fillRect(x, head - i * 9, 3, 6); }
    }
    c.globalAlpha = 1;
    const off = wrap(camX * 0.15, 1900);
    for (const q of A.cubes) {
      for (let k = 0; k <= 1; k++) {
        const x = q.x - off + k * 1900; if (x < -80 || x > VW + 80) continue;
        drawCube(c, x, q.y, q.s, t * q.sp, q.sp > 0.6 ? th.edge : th.edge2);
      }
    }
    // drifting shards
    c.strokeStyle = th.edge2; c.lineWidth = 1.2;
    for (const s of A.shards) {
      const x = wrap(s.x - camX * 0.3 * s.v - t * 10, VW + 60) - 30, y = s.y + Math.sin(t * s.v + s.ph) * 12, a = t * s.v + s.ph;
      c.globalAlpha = 0.5; c.beginPath();
      for (let i = 0; i < 3; i++) { const aa = a + i * 2.094; c.lineTo(x + Math.cos(aa) * s.s, y + Math.sin(aa) * s.s * 0.7); }
      c.closePath(); c.stroke();
    }
    c.globalAlpha = 1;
    const gr = GG.rng(Math.floor(t * 9)); const n = Math.floor(gr() * 4);
    for (let i = 0; i < n; i++) { c.fillStyle = gr() < 0.5 ? 'rgba(57,255,136,.12)' : 'rgba(255,32,80,.12)'; c.fillRect(0, top + gr() * (bot - top), VW, 2 + gr() * 8); }
  }
  function drawCube(c, x, y, s, a, col) {
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(a * 0.7), sb = Math.sin(a * 0.7);
    const v = [];
    for (let i = 0; i < 8; i++) {
      const X = i & 1 ? s : -s, Y = i & 2 ? s : -s, Z = i & 4 ? s : -s;
      const x1 = X * ca - Z * sa; let z1 = X * sa + Z * ca; const y1 = Y * cb - z1 * sb; z1 = Y * sb + z1 * cb;
      const p = 300 / (300 + z1); v.push([x + x1 * p, y + y1 * p]);
    }
    c.strokeStyle = col; c.globalAlpha = 0.35; c.lineWidth = 1.5; c.beginPath();
    for (const [i, j] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) { c.moveTo(v[i][0], v[i][1]); c.lineTo(v[j][0], v[j][1]); }
    c.stroke(); c.globalAlpha = 1;
  }

  // ---------- level geometry ----------
  // Facade details inside floor/ceiling tiles (tile = 60px, varied by a hash of the tile index).
  function facade(c, th, a, b, sy, dir) {
    const t0 = Math.floor(a / 60), t1 = Math.ceil(b / 60), d = (v) => sy + dir * v;
    if (th.key === 'easy') {
      c.fillStyle = th.edge2; c.globalAlpha = 0.7;
      for (let x = Math.ceil(a / 30) * 30; x < b; x += 30) c.fillRect(x, d(7) - 1.5, 3, 3);
      for (let ti = t0; ti < t1; ti++) {
        const hsh = hash(ti, 7);
        for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
          if (!((hsh >> (row * 4 + col)) & 1)) continue;
          c.globalAlpha = 0.28; c.fillStyle = (hsh >> 20) & 1 ? '#ff78dc' : '#5ffcff';
          const x = ti * 60 + 8 + col * 12; if (x < a || x > b) continue;
          c.fillRect(x, dir > 0 ? d(26 + row * 12) : d(32 + row * 12), 6, 5);
        }
      }
    } else if (th.key === 'medium') {
      const y0 = dir > 0 ? sy + 3 : sy - 11;
      c.save(); c.beginPath(); c.rect(a, y0, b - a, 8); c.clip();
      c.fillStyle = '#ffb000'; c.fillRect(a, y0, b - a, 8); c.fillStyle = '#111';
      c.beginPath(); for (let x = Math.floor(a / 16) * 16 - 16; x < b; x += 16) { c.moveTo(x, y0 + 8); c.lineTo(x + 8, y0 + 8); c.lineTo(x + 16, y0); c.lineTo(x + 8, y0); }
      c.fill(); c.restore();
      for (let ti = t0; ti < t1; ti++) {
        const x = ti * 60, hsh = hash(ti, 3);
        if (x + 60 < a || x > b) continue;
        c.fillStyle = 'rgba(255,255,255,.14)';
        for (const [rx, ry] of [[6, 22], [52, 22], [6, 52], [52, 52]]) c.fillRect(x + rx, d(ry) - 1.5, 3, 3);
        if (hsh % 3 === 0) { c.fillStyle = '#081318'; c.fillRect(x + 14, dir > 0 ? d(30) : d(44), 32, 14); c.fillStyle = 'rgba(255,140,40,.35)'; for (let k = 0; k < 3; k++) c.fillRect(x + 17, (dir > 0 ? d(32) : d(42)) + k * 4, 26, 2); }
        if (hsh % 7 === 1 && Math.sin(A.t * 5 + ti) > 0) glowAt(c, '#ff3030', x + 30, d(24), 5, 0.9);
      }
    } else {
      c.strokeStyle = th.edge; c.lineWidth = 1.2;
      for (let ti = t0; ti < t1; ti++) {
        const x = ti * 60, hsh = hash(ti, 11); if (x + 60 < a || x > b) continue;
        c.globalAlpha = 0.18 + 0.12 * Math.sin(A.t * 2 + ti);
        const ya = d(18 + (hsh % 14)), yb = d(40 + (hsh % 10));
        c.beginPath(); c.moveTo(x + 6, ya); c.lineTo(x + 30, ya); c.lineTo(x + 38, yb); c.lineTo(x + 58, yb); c.stroke();
        c.fillStyle = th.edge; c.fillRect(x + 4, ya - 2, 4, 4); c.fillRect(x + 56, yb - 2, 4, 4);
      }
      c.globalAlpha = 1; c.fillStyle = th.edge;
      const tk = Math.floor(A.t * 6);
      for (let x = Math.ceil(a / 24) * 24; x < b; x += 24) {
        const hsh = hash(x / 24, tk);
        if (hsh % 9 === 0) { c.globalAlpha = 0.6; c.fillRect(x, sy + dir * (8 + (hsh % 20)), 5, 5); }
      }
      c.globalAlpha = 1;
    }
  }
  function body(c, th, s, a, b, yt, yb, dir) {
    c.fillStyle = th.ground; c.fillRect(a, yt, b - a, yb - yt);
    const sy = dir > 0 ? yt : yb, depth = 70;
    const g = c.createLinearGradient(0, sy, 0, sy + dir * depth); g.addColorStop(0, th.ground2); g.addColorStop(1, th.ground);
    c.fillStyle = g; if (dir > 0) c.fillRect(a, sy, b - a, depth); else c.fillRect(a, sy - depth, b - a, depth);
    c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(a, dir > 0 ? sy + 2 : sy - 6, b - a, 4);
    c.fillStyle = 'rgba(0,0,0,.4)';
    for (let x = Math.ceil(a / 60) * 60; x < b; x += 60) { if (dir > 0) c.fillRect(x, sy + 4, 2, yb - sy - 4); else c.fillRect(x, yt, 2, sy - 4 - yt); }
    facade(c, th, a, b, sy, dir);
    c.fillStyle = th.edge; c.globalAlpha = 0.18; c.fillRect(a, sy - 6, b - a, 12); c.globalAlpha = 0.35; c.fillRect(a, sy - 3, b - a, 6); c.globalAlpha = 1; c.fillRect(a, sy - 1.5, b - a, 3);
    c.fillStyle = '#fff'; c.globalAlpha = 0.5; c.fillRect(a, sy - 0.5, b - a, 1); c.globalAlpha = 1;
    c.fillStyle = th.edge2; c.globalAlpha = 0.85;
    const h0 = dir > 0 ? sy : yt, hh = dir > 0 ? yb - sy : sy - yt;
    if (s.x >= a - 1) c.fillRect(s.x, h0, 3, hh);
    if (s.x + s.w <= b + 1) c.fillRect(s.x + s.w - 3, h0, 3, hh);
    c.globalAlpha = 1;
  }
  function block(c, th, s) {
    c.fillStyle = th.block; c.fillRect(s.x, s.y, s.w, s.h);
    const g = c.createLinearGradient(s.x, s.y, s.x + s.w, s.y + s.h); g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(0,0,0,.25)');
    c.fillStyle = g; c.fillRect(s.x, s.y, s.w, s.h);
    c.save(); c.beginPath(); c.rect(s.x, s.y, s.w, s.h); c.clip();
    if (th.key === 'medium') {
      c.fillStyle = '#ffb000'; c.globalAlpha = 0.85;
      for (const y of [s.y + 3, s.y + s.h - 11]) { c.fillRect(s.x, y, s.w, 8); }
      c.fillStyle = '#111'; c.beginPath();
      for (const y of [s.y + 3, s.y + s.h - 11]) for (let x = s.x - 16; x < s.x + s.w; x += 16) { c.moveTo(x, y + 8); c.lineTo(x + 8, y + 8); c.lineTo(x + 16, y); c.lineTo(x + 8, y); }
      c.fill(); c.globalAlpha = 1;
    } else if (th.key === 'hard') {
      c.globalAlpha = 0.4 + 0.3 * Math.sin(A.t * 4 + s.x * 0.01); c.fillStyle = th.blockEdge;
      if (s.w < s.h) c.fillRect(s.x + s.w / 2 - 1.5, s.y + 8, 3, s.h - 16); else c.fillRect(s.x + 8, s.y + s.h / 2 - 1.5, s.w - 16, 3);
      c.globalAlpha = 1;
    } else {
      c.strokeStyle = th.blockEdge; c.globalAlpha = 0.16; c.lineWidth = 3; c.beginPath();
      for (let k = -s.h; k < s.w; k += 18) { c.moveTo(s.x + k, s.y + s.h); c.lineTo(s.x + k + s.h, s.y); }
      c.stroke(); c.globalAlpha = 1;
    }
    c.restore();
    c.strokeStyle = th.blockEdge; c.globalAlpha = 0.25; c.lineWidth = 8; c.strokeRect(s.x, s.y, s.w, s.h);
    c.globalAlpha = 1; c.lineWidth = 2.5; c.strokeRect(s.x + 1.25, s.y + 1.25, s.w - 2.5, s.h - 2.5);
    c.globalAlpha = 0.35; c.lineWidth = 1; c.strokeRect(s.x + 6, s.y + 6, s.w - 12, s.h - 12); c.globalAlpha = 1;
    c.fillStyle = th.blockEdge;
    for (const [x, y] of [[s.x + 6, s.y + 6], [s.x + s.w - 9, s.y + 6], [s.x + 6, s.y + s.h - 9], [s.x + s.w - 9, s.y + s.h - 9]]) c.fillRect(x, y, 3, 3);
  }
  A.solids = function (c, th, list, x0, x1, top, bot) {
    for (const s of list) if (s.k === 'F' || s.k === 'C') {
      const a = Math.max(s.x, x0), b = Math.min(s.x + s.w, x1); if (b <= a) continue;
      if (s.k === 'F') body(c, th, s, a, b, s.y, Math.min(bot + 5, s.y + s.h), 1);
      else body(c, th, s, a, b, Math.max(top - 5, s.y), s.y + s.h, -1);
    }
    for (const s of list) if (s.k === 'B' || s.k === 'P') { if (s.x + s.w > x0 && s.x < x1) block(c, th, s); }
  };
  A.spikes = function (c, th, list) {
    for (const k of list) {
      const n = Math.max(1, Math.round(k.w / 20)), sw = k.w / n, up = k.side === 'F', y0 = k.y, tip = up ? y0 - P.SPK : y0 + P.SPK, dir = up ? -1 : 1;
      c.fillStyle = th.spike; c.globalAlpha = 0.22; c.beginPath();
      for (let i = 0; i < n; i++) { const x = k.x + i * sw; c.moveTo(x - 3, y0); c.lineTo(x + sw / 2, tip + dir * 5); c.lineTo(x + sw + 3, y0); }
      c.fill(); c.globalAlpha = 1;
      c.fillStyle = th.spike; c.beginPath();
      for (let i = 0; i < n; i++) { const x = k.x + i * sw; c.moveTo(x, y0); c.lineTo(x + sw / 2, tip); c.lineTo(x + sw / 2, y0); }
      c.fill();
      c.fillStyle = th.spike2; c.beginPath();
      for (let i = 0; i < n; i++) { const x = k.x + i * sw; c.moveTo(x + sw / 2, y0); c.lineTo(x + sw / 2, tip); c.lineTo(x + sw, y0); }
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.2; c.beginPath();
      for (let i = 0; i < n; i++) { const x = k.x + i * sw; c.moveTo(x + 1, y0 + dir); c.lineTo(x + sw / 2, tip + dir * -1); }
      c.stroke();
      c.fillStyle = '#1a0a24'; c.fillRect(k.x - 2, up ? y0 - 3 : y0, k.w + 4, 3);
      c.fillStyle = th.spike; c.fillRect(k.x - 2, up ? y0 - 3 : y0 + 2, k.w + 4, 1);
    }
  };
  A.saw = function (c, th, s, y, t) {
    if (s.amp) {
      c.strokeStyle = th.saw; c.globalAlpha = 0.25; c.lineWidth = 3; c.setLineDash([6, 8]);
      c.beginPath(); c.moveTo(s.x, s.y - s.amp); c.lineTo(s.x, s.y + s.amp); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    }
    const R = s.r * 1.15;
    glowAt(c, th.saw, s.x, y, R * 1.5, 0.35);
    c.save(); c.translate(s.x, y); c.rotate(t * 9); c.drawImage(A.saws[th.key], -R, -R, R * 2, R * 2); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2; c.beginPath(); c.arc(s.x, y, s.r * 1.02, t * 9, t * 9 + 2); c.stroke();
  };
  A.coin = function (c, x, y, t, scale) {
    const k = scale || 1, w = (Math.abs(Math.cos(t * 3 + x * 0.013)) * 20 + 2) * k;
    c.drawImage(A.coinSpr, x - w / 2, y - 20 * k, w, 40 * k);
  };
  A.pad = function (c, th, p, t) {
    const up = p.side === 'F', dir = up ? -1 : 1, y = p.y;
    const g = c.createLinearGradient(0, y, 0, y + dir * 46); g.addColorStop(0, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(p.x, up ? y - 46 : y, p.w, 46);
    c.fillStyle = th.edge2; rrect(c, p.x - 2, up ? y - 6 : y, p.w + 4, 6, 2); c.fill();
    c.fillStyle = '#fff'; c.fillRect(p.x + 2, up ? y - 5 : y + 3, p.w - 4, 2);
    c.strokeStyle = th.edge2; c.lineWidth = 3; c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const ph = (t * 1.6 + i / 3) % 1, yy = y + dir * (10 + ph * 30);
      c.globalAlpha = 1 - ph; c.beginPath(); c.moveTo(p.x + 8, yy - dir * 6); c.lineTo(p.x + p.w / 2, yy); c.lineTo(p.x + p.w - 8, yy - dir * 6); c.stroke();
    }
    c.globalAlpha = 1; c.lineCap = 'butt';
  };
  A.zone = function (c, th, z, t, used) {
    const y0 = P.CEIL, y1 = P.FLOOR, cx = z.x + z.w / 2, a = used ? 0.35 : 1;
    c.globalAlpha = 0.12 * a; c.fillStyle = '#ffffff'; c.fillRect(z.x, y0, z.w, y1 - y0);
    c.globalAlpha = 0.7 * a; c.strokeStyle = th.edge2; c.lineWidth = 2; c.setLineDash([8, 8]); c.lineDashOffset = -t * 40;
    c.beginPath(); c.moveTo(z.x, y0); c.lineTo(z.x, y1); c.moveTo(z.x + z.w, y0); c.lineTo(z.x + z.w, y1); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
    const R = 16 + Math.sin(t * 6) * 2;
    c.globalAlpha = a; glowAt(c, th.edge2, cx, 200, 34, 0.5 * a);
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(cx, 200, R, 0, 7); c.stroke();
    c.strokeStyle = th.edge2; c.lineWidth = 3; c.lineCap = 'round';
    for (const d of [-1, 1]) for (let i = 0; i < 2; i++) {
      const ph = (t * 1.5 + i / 2) % 1, yy = 200 + d * (R + 10 + ph * 50);
      c.globalAlpha = (1 - ph) * a; c.beginPath(); c.moveTo(cx - 8, yy - d * 5); c.lineTo(cx, yy); c.lineTo(cx + 8, yy - d * 5); c.stroke();
    }
    c.globalAlpha = 1; c.lineCap = 'butt';
  };
  A.gate = function (c, th, gt, t) {
    const x = gt.x, y0 = P.CEIL, y1 = P.FLOOR, w = 22;
    glowAt(c, '#b388ff', x, 200, 90, 0.35);
    const r = GG.rng(Math.floor(t * 20) + gt.id * 97);
    for (let y = y0; y < y1; y += 6) { c.globalAlpha = 0.25 + r() * 0.5; c.fillStyle = r() < 0.5 ? '#ff2bd6' : r() < 0.5 ? '#5ffcff' : '#ffffff'; const ww = r() * w; c.fillRect(x - ww / 2 + (r() - 0.5) * 8, y, ww, 5); }
    c.globalAlpha = 1; c.fillStyle = '#ff2bd6'; c.fillRect(x - w / 2 - 3, y0, 2, y1 - y0); c.fillStyle = '#5ffcff'; c.fillRect(x + w / 2 + 1, y0, 2, y1 - y0);
    c.fillStyle = 'rgba(10,0,30,.8)'; rrect(c, x - 15, 182, 30, 36, 8); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath();
    c.moveTo(x - 5, 208); c.lineTo(x - 5, 190); c.moveTo(x - 9, 194); c.lineTo(x - 5, 189); c.lineTo(x - 1, 194);
    c.moveTo(x + 5, 192); c.lineTo(x + 5, 210); c.moveTo(x + 1, 206); c.lineTo(x + 5, 211); c.lineTo(x + 9, 206); c.stroke(); c.lineCap = 'butt';
  };
  A.checkpoint = function (c, th, cp, t) {
    const x = cp.x, y = P.FLOOR;
    c.fillStyle = '#d9dcef'; c.fillRect(x - 1.5, y - 92, 3, 92);
    const col = cp.on ? '#39ff88' : '#8a8fb0';
    if (cp.on) glowAt(c, '#39ff88', x + 14, y - 82, 30, 0.5);
    c.fillStyle = col; c.beginPath(); c.moveTo(x + 1.5, y - 92);
    for (let i = 0; i <= 6; i++) c.lineTo(x + 1.5 + i * 5, y - 92 + Math.sin(t * 7 - i) * 2 * (i / 6));
    for (let i = 6; i >= 0; i--) c.lineTo(x + 1.5 + i * 5, y - 72 + Math.sin(t * 7 - i) * 2 * (i / 6));
    c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.fillRect(x - 6, y - 4, 12, 4);
  };
  A.finish = function (c, th, x, t) {
    const y0 = P.CEIL, y1 = P.FLOOR, w = 28, sq = 14;
    glowAt(c, th.edge, x + 14, 200, 160, 0.3 + 0.1 * Math.sin(t * 5));
    for (let y = y0, r = 0; y < y1; y += sq, r++) for (let i = 0; i < 2; i++) { c.fillStyle = (r + i) % 2 ? '#ffffff' : '#141428'; c.fillRect(x + i * sq, y, sq, Math.min(sq, y1 - y)); }
    c.fillStyle = th.edge; c.fillRect(x - 3, y0, 3, y1 - y0); c.fillRect(x + w, y0, 3, y1 - y0);
    c.save(); c.translate(x - 16, 200); c.rotate(-Math.PI / 2); c.font = '900 22px "Arial Black",system-ui,sans-serif'; c.textAlign = 'center';
    c.fillStyle = '#fff'; c.shadowColor = th.edge; c.shadowBlur = 12; c.fillText('FINISH', 0, 0); c.restore();
  };
  A.sign = function (c, s, px, th) {
    const d = s.x - px; const a = GG.clamp(1 - (Math.abs(d - 150) - 250) / 150, 0, 1); if (a <= 0) return;
    const lines = s.text.split('\n');
    c.textAlign = 'center';
    c.font = '900 17px "Arial Black",system-ui,sans-serif';
    const w = Math.max(...lines.map((l) => c.measureText(l).width)) + 36, h = 26 + lines.length * 24, col = (th && th.edge) || '#5ffcff';
    c.globalAlpha = a; glowAt(c, col, s.x, 200, w * 0.6, 0.25 * a); c.globalAlpha = a;
    c.fillStyle = 'rgba(8,0,26,.82)'; rrect(c, s.x - w / 2, 200 - h / 2, w, h, 12); c.fill();
    c.strokeStyle = col; c.lineWidth = 2; c.stroke();
    lines.forEach((l, i) => { c.font = i === 0 ? '900 17px "Arial Black",system-ui,sans-serif' : '800 14px system-ui,sans-serif'; c.fillStyle = i === 0 ? col : '#fff'; c.fillText(l, s.x, 200 - h / 2 + 32 + i * 24); });
    c.globalAlpha = 1;
  };
  // Glitch storm chasing the player in each world's finale.
  A.chase = function (c, VW, top, bot, t, pct, px) {
    const w = Math.min(30 + pct * 0.5 + Math.sin(t * 3) * 8, (px - 40) / 1.5), r = GG.rng(Math.floor(t * 14));
    const hg = c.createLinearGradient(0, 0, w * 2.5, 0); hg.addColorStop(0, 'rgba(255,20,60,.45)'); hg.addColorStop(1, 'rgba(255,20,60,0)');
    c.fillStyle = hg; c.fillRect(0, top, w * 2.5, bot - top);
    for (let y = top; y < bot; y += 7) {
      const ww = w * (0.5 + r()); c.globalAlpha = 0.5 + r() * 0.5;
      c.fillStyle = r() < 0.15 ? '#ffffff' : r() < 0.5 ? '#ff2050' : r() < 0.7 ? '#5ffcff' : '#1a0010'; c.fillRect(0, y, ww, 6);
    }
    c.globalAlpha = 1;
  };
  // Tutorial prompt: spotlight the player and ask for a tap.
  A.prompt = function (c, x, y, g, VW, top, bot, t) {
    const sp = c.createRadialGradient(x, y, 30, x, y, 220); sp.addColorStop(0, 'rgba(0,0,0,0)'); sp.addColorStop(1, 'rgba(0,0,10,.6)');
    c.fillStyle = sp; c.fillRect(0, top, VW, bot - top);
    for (let i = 0; i < 2; i++) { const ph = (t * 1.4 + i / 2) % 1; c.strokeStyle = `rgba(255,255,255,${1 - ph})`; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 22 + ph * 40, 0, 7); c.stroke(); }
    const ty = g > 0 ? y - 95 : y + 105, bob = Math.sin(t * 8) * 4;
    c.fillStyle = 'rgba(8,0,26,.78)'; rrect(c, x - 118, ty - 44 + bob, 216, 78, 16); c.fill();
    c.strokeStyle = 'rgba(95,252,255,.6)'; c.lineWidth = 2; c.stroke();
    // pointing hand
    c.save(); c.translate(x + 34, ty + 28 + bob); c.rotate(-0.35); c.fillStyle = '#fff'; c.strokeStyle = '#1a0a3a'; c.lineWidth = 2.5;
    rrect(c, -4, -26, 9, 24, 4.5); c.fill(); c.stroke(); rrect(c, -9, -6, 26, 22, 8); c.fill(); c.stroke(); c.restore();
    c.textAlign = 'center'; c.font = '900 44px "Arial Black",system-ui,sans-serif';
    c.fillStyle = '#2a0b6b'; c.fillText('TAP!', x - 10, ty + 4 + bob); c.fillStyle = '#fff'; c.fillText('TAP!', x - 10, ty + bob);
    c.font = '800 15px system-ui,sans-serif'; c.fillStyle = '#9ef9ff'; c.fillText(g > 0 ? 'flip up to the ceiling' : 'flip down to the floor', x - 10, ty + 24);
  };
  A.vignette = function (c, VW, top, bot) {
    const VH = bot - top, vg = c.createRadialGradient(VW / 2, 200, Math.min(VW, VH) * 0.35, VW / 2, 200, Math.max(VW, VH) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)'); c.fillStyle = vg; c.fillRect(0, top, VW, VH);
  };
  // Horizontal slice displacement + colour bars, applied to the finished frame.
  A.glitch = function (c, k) {
    const cv = c.canvas, w = cv.width, h = cv.height;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    const n = Math.ceil(k * 22);
    for (let i = 0; i < n; i++) { const y = Math.random() * h, sh = 3 + Math.random() * h * 0.05, dx = (Math.random() - 0.5) * w * 0.05; c.drawImage(cv, 0, y, w, sh, dx, y, w, sh); }
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(0.3, k);
    c.fillStyle = '#ff0040'; c.fillRect(0, Math.random() * h, w, 2 + Math.random() * 8);
    c.fillStyle = '#00e5ff'; c.fillRect(0, Math.random() * h, w, 2 + Math.random() * 8);
    c.restore();
  };

  // ---------- player ----------
  A.skinColor = (skin, t) => (skin.body === 'rainbow' ? `hsl(${(t * 160) % 360},100%,62%)` : skin.body);
  A.trailColor = (skin, t, i) => (skin.trail === 'rainbow' ? `hsl(${(t * 160 - i * 25) % 360},100%,60%)` : skin.trail);
  A.scarf = function (c, pts, skin, t) {
    const n = pts.length; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 1; i < n; i++) {
      c.strokeStyle = skin.scarf === 'rainbow' ? `hsl(${(t * 160 + 180 - i * 20) % 360},100%,60%)` : skin.scarf;
      c.lineWidth = 7 * (1 - i / n) + 2; c.beginPath(); c.moveTo(pts[i - 1].x, pts[i - 1].y); c.lineTo(pts[i].x, pts[i].y); c.stroke();
    }
    c.lineCap = 'butt';
  };
  A.player = function (c, x, y, skin, o) {
    const s = P.PS, h = s / 2, t = o.t || 0, col = A.skinColor(skin, t), dark = skin.dark;
    c.save(); c.translate(x, y);
    const sq = o.sq || 0, fy = o.fy === undefined ? 1 : o.fy;
    c.scale(1 + sq * 0.25, (1 - sq * 0.25) * (Math.abs(fy) < 0.15 ? (fy < 0 ? -0.15 : 0.15) : fy));
    glowAt(c, skin.outline || (skin.body === 'rainbow' ? '#ffffff' : skin.trail), 0, 0, 30, 0.35);
    // feet
    c.fillStyle = dark;
    if (!o.air) {
      const ph = o.run || 0;
      for (let k = 0; k < 2; k++) { const a = ph + k * Math.PI, fx = (k ? 4 : -6) + Math.sin(a) * 5, lift = Math.max(0, Math.cos(a)) * 4; rrect(c, fx - 4, h - 3 - lift, 9, 6, 3); c.fill(); }
    } else { rrect(c, -11, h - 4, 8, 5, 2.5); c.fill(); rrect(c, 3, h - 4, 8, 5, 2.5); c.fill(); }
    if (skin.ears) { c.fillStyle = col; c.beginPath(); c.moveTo(-h + 2, -h + 2); c.lineTo(-h + 5, -h - 9); c.lineTo(-h + 12, -h + 1); c.moveTo(h - 12, -h + 1); c.lineTo(h - 5, -h - 9); c.lineTo(h - 2, -h + 2); c.fill(); }
    if (skin.antenna) { c.fillStyle = dark; c.fillRect(-1, -h - 9, 2, 9); c.fillStyle = col; c.beginPath(); c.arc(0, -h - 10, 3, 0, 7); c.fill(); }
    // body with shading
    c.fillStyle = col; rrect(c, -h, -h, s, s - 2, 8); c.fill();
    c.save(); rrect(c, -h, -h, s, s - 2, 8); c.clip();
    c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(-h, h - 11, s, 11);
    c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(-h, -h, s, 6); c.fillRect(-h, -h, 4, s);
    c.restore();
    if (skin.outline) { c.strokeStyle = skin.outline; c.lineWidth = 2; rrect(c, -h, -h, s, s - 2, 8); c.stroke(); }
    if (skin.circuit) {
      c.strokeStyle = dark; c.lineWidth = 1.5; c.globalAlpha = 0.8; c.beginPath();
      c.moveTo(-h + 4, h - 7); c.lineTo(-3, h - 7); c.lineTo(0, h - 11); c.moveTo(h - 4, 3); c.lineTo(6, 3); c.lineTo(6, h - 6); c.stroke(); c.globalAlpha = 1;
    }
    // visor + expressive eyes
    c.fillStyle = skin.visor || dark; rrect(c, -h + 3, -h + 7, s - 6, 13, 5); c.fill();
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(-h + 5, -h + 8, s - 10, 2);
    const eye = skin.eye || '#fff', ex = [1, 9], ey = -h + 13.5;
    c.fillStyle = eye; c.strokeStyle = eye;
    if (o.blink) { for (const e of ex) c.fillRect(e, ey, 5, 1.6); }
    else if (o.mood === 'happy') { c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); for (const e of ex) { c.moveTo(e, ey + 2); c.lineTo(e + 2.5, ey - 1); c.lineTo(e + 5, ey + 2); } c.stroke(); c.lineCap = 'butt'; }
    else if (o.mood === 'scared') { for (const e of ex) { rrect(c, e - 0.5, ey - 4, 6, 8, 3); c.fill(); } c.fillStyle = dark; for (const e of ex) c.fillRect(e + 2.5, ey - 1, 2, 2); }
    else { for (const e of ex) { rrect(c, e, ey - 3, 5, 6.5, 2.5); c.fill(); } c.fillStyle = dark; for (const e of ex) c.fillRect(e + 3, ey - 1, 1.8, 2.5); }
    // mouth
    c.strokeStyle = dark; c.fillStyle = dark; c.lineWidth = 1.6;
    if (o.mood === 'scared') { c.beginPath(); c.arc(6, 5, 2.2, 0, 7); c.fill(); }
    else { c.beginPath(); c.arc(6, 3, 3, 0.25, Math.PI - 0.25); c.stroke(); }
    if (skin.crown) {
      c.fillStyle = '#ffc400'; c.beginPath(); c.moveTo(-9, -h); c.lineTo(-9, -h - 7); c.lineTo(-4, -h - 3); c.lineTo(0, -h - 9); c.lineTo(4, -h - 3); c.lineTo(9, -h - 7); c.lineTo(9, -h); c.fill();
    }
    c.restore();
  };
  // Small standalone preview used by the skins shop.
  A.preview = function (canvas, skin, t) {
    const c = canvas.getContext('2d'), d = canvas.width;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, d, d); c.setTransform(d / 60, 0, 0, d / 60, 0, 0);
    const pts = []; for (let i = 0; i < 7; i++) pts.push({ x: 26 - i * 4.5, y: 26 + Math.sin(t * 8 - i * 0.8) * i * 0.6 + i * 0.8 });
    A.scarf(c, pts, skin, t);
    A.player(c, 32, 31, skin, { t, fy: 1, run: t * 10 });
  };
})();
