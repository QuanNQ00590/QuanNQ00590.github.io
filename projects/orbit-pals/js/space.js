// Космічні декорації: фон, зорі, комети, планети, літаюча тарілка. Усе малюється кодом.
window.SSSpace = (function () {
  'use strict';

  const TAU = Math.PI * 2;

  const STYLES = [
    { light: '#a99cff', base: '#6b5bd6', dark: '#2a1f6e', glow: '120,100,255', craters: true },
    { light: '#8ff0e0', base: '#2fb3a6', dark: '#0f5a5a', glow: '80,230,210', ring: '#bff7ee', bands: true },
    { light: '#ffd0a8', base: '#d9895b', dark: '#6e3420', glow: '255,160,110', craters: true },
    { light: '#b8d4ff', base: '#4a78d8', dark: '#1a2c70', glow: '110,160,255', bands: true },
    { light: '#ffb0d8', base: '#c04f8a', dark: '#5a1a44', glow: '255,110,180', ring: '#ffd6ec' },
    { light: '#c9d0e6', base: '#6f7a98', dark: '#2a3048', glow: '180,190,230', craters: true },
  ];
  const CRATERS = [[-0.35, 0.1, 0.18], [0.3, 0.35, 0.13], [0.05, -0.3, 0.1], [-0.1, 0.55, 0.09], [0.5, -0.05, 0.08]];

  function mulberry32(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Фон із туманностями — малюється один раз в офскрін-канвас
  function renderBackground(W, H, dpr) {
    const c = document.createElement('canvas');
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    const lin = g.createLinearGradient(0, 0, 0, H);
    lin.addColorStop(0, '#0d0a28');
    lin.addColorStop(1, '#120f36');
    g.fillStyle = lin;
    g.fillRect(0, 0, W, H);

    const m = Math.max(W, H);
    const nebula = (x, y, rad, col, a) => {
      const rg = g.createRadialGradient(x, y, 0, x, y, rad);
      rg.addColorStop(0, 'rgba(' + col + ',' + a + ')');
      rg.addColorStop(1, 'rgba(' + col + ',0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, W, H);
    };
    nebula(W * 0.85, H * 0.15, m * 0.55, '150,70,220', 0.35);
    nebula(W * 0.1, H * 0.7, m * 0.5, '40,150,200', 0.25);
    nebula(W * 0.6, H * 0.6, m * 0.35, '230,80,160', 0.12);
    return c;
  }

  function makeStars(W, H) {
    const rng = mulberry32(42);
    const stars = [];
    const count = Math.round((W * H) / 2200);
    for (let i = 0; i < count; i++) {
      stars.push({ x: rng() * W, y: rng() * H, s: rng() < 0.08 ? 1.6 : 0.4 + rng() * 0.9, ph: rng() * TAU, sp: 0.6 + rng() * 2 });
    }
    return stars;
  }

  function drawStars(ctx, stars, t) {
    for (const s of stars) {
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
      ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.s, 0, TAU);
      ctx.fill();
    }
  }

  function drawComet(ctx, W, H, t) {
    const period = 7;
    const p = (t % period) / 1.2;
    if (p > 1) return;
    const seed = Math.floor(t / period);
    const sx = ((seed * 0.37) % 1) * W * 0.6 + W * 0.3;
    const sy = H * 0.08 + ((seed * 0.53) % 1) * H * 0.2;
    const x = sx - p * W * 0.35;
    const y = sy + p * W * 0.12;
    const len = Math.min(W, H) * 0.18;
    const g = ctx.createLinearGradient(x, y, x + len, y - len * 0.34);
    g.addColorStop(0, 'rgba(255,255,255,' + (1 - p) + ')');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y - len * 0.34);
    ctx.stroke();
  }

  function drawRing(ctx, cx, cy, R, color, half) {
    ctx.save();
    ctx.lineCap = 'round';
    const start = half === 'back' ? Math.PI : 0;
    const end = half === 'back' ? TAU : Math.PI;
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = R * 0.12;
    ctx.beginPath();
    ctx.ellipse(cx, cy, R * 1.55, R * 0.36, -0.22, start, end);
    ctx.stroke();
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = R * 0.05;
    ctx.beginPath();
    ctx.ellipse(cx, cy, R * 1.78, R * 0.42, -0.22, start, end);
    ctx.stroke();
    ctx.restore();
  }

  // o: { done (0..1 сила золотого сяйва), highlight (0..1 підказка/вибір), spin }
  function drawPlanet(ctx, cx, cy, R, style, t, o) {
    if (R <= 0.5) return;
    const done = o.done || 0;
    const hl = o.highlight || 0;

    const glowCol = done > 0 ? '255,213,74' : style.glow;
    const aura = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * (1.35 + done * 0.3));
    aura.addColorStop(0, 'rgba(' + glowCol + ',' + (0.35 + done * 0.2 + hl * 0.3) + ')');
    aura.addColorStop(1, 'rgba(' + glowCol + ',0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.7, 0, TAU);
    ctx.fill();

    if (style.ring) drawRing(ctx, cx, cy, R, style.ring, 'back');

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.clip();
    const body = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    body.addColorStop(0, style.light);
    body.addColorStop(0.45, style.base);
    body.addColorStop(1, style.dark);
    ctx.fillStyle = body;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

    if (style.bands) {
      const off = Math.sin(t * 0.2 + (o.spin || 0)) * R * 0.08;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (const [y, h] of [[-0.45, 0.12], [-0.05, 0.18], [0.4, 0.1]]) {
        ctx.beginPath();
        ctx.ellipse(cx + off, cy + y * R, R * 1.2, h * R, 0.08, 0, TAU);
        ctx.fill();
      }
    }
    if (style.craters) {
      // кратери повільно «прокручуються» — планета обертається
      const rot = (t * 0.03 + (o.spin || 0)) % 2;
      for (const [dx0, dy, rr] of CRATERS) {
        const dx = ((dx0 + 1 + rot) % 2) - 1;
        const squeeze = Math.sqrt(Math.max(0, 1 - dx * dx));
        ctx.fillStyle = 'rgba(0,0,30,0.22)';
        ctx.beginPath();
        ctx.ellipse(cx + dx * R, cy + dy * R, rr * R * squeeze + 0.01, rr * R * 0.8, 0, 0, TAU);
        ctx.fill();
      }
    }
    if (style.deco) drawDeco(ctx, cx, cy, R, style.deco, t, o.spin || 0);
    const shade = ctx.createRadialGradient(cx - R * 0.45, cy - R * 0.55, R * 0.2, cx - R * 0.2, cy - R * 0.2, R * 1.7);
    shade.addColorStop(0, 'rgba(0,0,20,0)');
    shade.addColorStop(0.6, 'rgba(0,0,20,0.1)');
    shade.addColorStop(1, 'rgba(0,0,20,0.6)');
    ctx.fillStyle = shade;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.restore();

    // рівне кільце по всьому колу лише для вибраної/підказаної або зібраної планети
    if (hl > 0 || done > 0) {
      ctx.strokeStyle = done > 0 ? 'rgba(255,220,110,' + 0.6 * done + ')' : 'rgba(255,255,255,' + 0.6 * hl + ')';
      ctx.lineWidth = Math.max(1.5, R * 0.035);
      ctx.beginPath();
      ctx.arc(cx, cy, R + ctx.lineWidth, 0, TAU);
      ctx.stroke();
    }

    if (style.ring) drawRing(ctx, cx, cy, R, style.ring, 'front');
  }

  // Літаюча тарілка. beam 0..1 — промінь донизу
  function drawUfo(ctx, x, y, s, t, beam) {
    if (beam > 0) {
      const len = s * 5;
      const g = ctx.createLinearGradient(x, y, x, y + len);
      g.addColorStop(0, 'rgba(160,240,255,' + 0.45 * beam + ')');
      g.addColorStop(1, 'rgba(160,240,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - s * 0.45, y + s * 0.15);
      ctx.lineTo(x + s * 0.45, y + s * 0.15);
      ctx.lineTo(x + s * 1.3, y + len);
      ctx.lineTo(x - s * 1.3, y + len);
      ctx.closePath();
      ctx.fill();
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 2.5) * 0.06);
    // купол
    const dome = ctx.createLinearGradient(0, -s * 0.7, 0, 0);
    dome.addColorStop(0, 'rgba(200,250,255,0.95)');
    dome.addColorStop(1, 'rgba(90,200,240,0.85)');
    ctx.fillStyle = dome;
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.12, s * 0.5, s * 0.5, 0, Math.PI, TAU);
    ctx.fill();
    // корпус
    const hull = ctx.createLinearGradient(0, -s * 0.2, 0, s * 0.3);
    hull.addColorStop(0, '#e4defa');
    hull.addColorStop(1, '#8a80b8');
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 1.1, s * 0.32, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#6d6399';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.12, s * 0.7, s * 0.14, 0, 0, TAU);
    ctx.fill();
    // вогники по колу
    for (let i = 0; i < 5; i++) {
      const lx = (i - 2) * s * 0.4;
      const on = Math.sin(t * 8 - i) > 0;
      ctx.fillStyle = on ? '#ffe066' : '#b8902a';
      ctx.beginPath();
      ctx.arc(lx, s * 0.05, s * 0.08, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // Чотирикутна зірочка для іскор
  function star4(ctx, x, y, s, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.quadraticCurveTo(x, y, x + s, y);
    ctx.quadraticCurveTo(x, y, x, y + s);
    ctx.quadraticCurveTo(x, y, x - s, y);
    ctx.quadraticCurveTo(x, y, x, y - s);
    ctx.fill();
  }

  // ---------- теми планет (магазин стилів) ----------
  // Кожна тема — кілька варіантів кольорів + власний декор поверхні. Ціни — у store.js (THEME_PRICES).
  const mk = (deco, list) => list.map(([light, base, dark, glow, ring]) => ({ light, base, dark, glow, ring, deco }));
  const THEMES = {
    classic: STYLES,
    ice: mk('ice', [
      ['#ffffff', '#bfe8ff', '#4a8ab8', '180,230,255'],
      ['#dff6ff', '#8fd0f0', '#2f6e9a', '150,215,245'],
      ['#f0f8ff', '#a9c8ff', '#4a62b8', '170,200,255', '#e8f6ff'],
      ['#e8fffb', '#9ef0e0', '#2f8a80', '160,240,225'],
    ]),
    garden: mk('garden', [
      ['#d8ffb8', '#6cc04a', '#2a5a1f', '150,230,120'],
      ['#fff4c8', '#e0c060', '#6a5a1f', '240,210,120'],
      ['#c8fff0', '#4ac0a0', '#1f5a4a', '120,220,190', '#e8ffd8'],
      ['#ffe0d0', '#d08a60', '#5a2f1f', '230,160,120'],
    ]),
    candy: mk('candy', [
      ['#fff0fa', '#ff9fd2', '#b8457f', '255,160,210'],
      ['#fff6e0', '#ffd27a', '#c08a1f', '255,210,130'],
      ['#e8fff4', '#8ff0c8', '#2f9a72', '150,240,200', '#ffffff'],
      ['#f0ecff', '#b9a3ff', '#6a4fc4', '190,170,255'],
    ]),
    lava: mk('lava', [
      ['#ffb38a', '#d9532b', '#4a1208', '255,120,60'],
      ['#ffcf7a', '#e07a1f', '#5a2108', '255,160,60'],
      ['#ff9a8a', '#b8322b', '#3a0a08', '255,90,70', '#ffb38a'],
      ['#d9a08a', '#7a3a2b', '#2a0e08', '230,120,80'],
    ]),
    crystal: mk('crystal', [
      ['#f3e8ff', '#a86bff', '#3e1a8a', '190,140,255'],
      ['#e8fbff', '#6fd6f0', '#1f5a8a', '130,220,245'],
      ['#ffe8f6', '#f07ac8', '#7a1f5a', '245,130,210', '#f3e8ff'],
      ['#eaffea', '#7ae08a', '#1f6a3a', '140,230,150'],
    ]),
    gold: mk('gold', [
      ['#fff6c8', '#ffcf3a', '#8a5a08', '255,210,90'],
      ['#fffbe8', '#f0e0a0', '#8a7a3a', '245,230,160'],
      ['#fff0d8', '#e8a84a', '#7a4a10', '240,180,90', '#fff6c8'],
      ['#f8f8ff', '#d8dce8', '#6a7088', '220,225,240'],
    ]),
  };
  const THEME_IDS = ['classic', 'ice', 'garden', 'candy', 'lava', 'crystal', 'gold'];

  // Детермінований «випадок» для розкладки декору конкретної планети
  function rand(seed) {
    let x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return () => {
      x = Math.sin(x * 12.9898 + 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
  }

  function drawDeco(ctx, cx, cy, R, deco, t, spin) {
    const rnd = rand(spin + 1);
    ctx.save();
    if (deco === 'ice') {
      // світлі крижані плями й мерехтливі кристалики
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.ellipse(cx + (rnd() - 0.5) * R * 1.4, cy + (rnd() - 0.5) * R * 1.4, R * (0.1 + rnd() * 0.18), R * (0.06 + rnd() * 0.1), rnd() * 3, 0, TAU);
        ctx.fill();
      }
      for (let i = 0; i < 7; i++) {
        const x = cx + (rnd() - 0.5) * R * 1.5;
        const y = cy + (rnd() - 0.5) * R * 1.5;
        const k = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
        star4(ctx, x, y, R * (0.04 + 0.05 * k), 'rgba(255,255,255,' + (0.4 + 0.6 * k) + ')');
      }
    } else if (deco === 'garden') {
      // зелені галявини й квіточки
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = 'rgba(120,210,90,0.45)';
        ctx.beginPath();
        ctx.ellipse(cx + (rnd() - 0.5) * R * 1.3, cy + (rnd() - 0.5) * R * 1.3, R * (0.15 + rnd() * 0.2), R * (0.1 + rnd() * 0.12), rnd() * 3, 0, TAU);
        ctx.fill();
      }
      const petals = ['#ffffff', '#ffd54a', '#ff8fb3', '#b9a3ff'];
      for (let i = 0; i < 10; i++) {
        const x = cx + (rnd() - 0.5) * R * 1.5;
        const y = cy + (rnd() - 0.5) * R * 1.5;
        const s = R * (0.025 + rnd() * 0.02);
        ctx.fillStyle = petals[i % petals.length];
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.arc(x + Math.cos((k * Math.PI) / 2) * s, y + Math.sin((k * Math.PI) / 2) * s, s * 0.8, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = '#ffd54a';
        ctx.beginPath();
        ctx.arc(x, y, s * 0.6, 0, TAU);
        ctx.fill();
      }
    } else if (deco === 'candy') {
      // смужки й кольорова посипка
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = R * 0.12;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * R * 0.42 - R, cy - R);
        ctx.lineTo(cx + i * R * 0.42 + R, cy + R);
        ctx.stroke();
      }
      const sprinkles = ['#ff5a6e', '#ffe04a', '#5ccf6a', '#4d7bff', '#ffffff', '#a064ff'];
      ctx.lineCap = 'round';
      ctx.lineWidth = R * 0.04;
      for (let i = 0; i < 18; i++) {
        const x = cx + (rnd() - 0.5) * R * 1.6;
        const y = cy + (rnd() - 0.5) * R * 1.6;
        const a = rnd() * Math.PI;
        ctx.strokeStyle = sprinkles[i % sprinkles.length];
        ctx.beginPath();
        ctx.moveTo(x - Math.cos(a) * R * 0.05, y - Math.sin(a) * R * 0.05);
        ctx.lineTo(x + Math.cos(a) * R * 0.05, y + Math.sin(a) * R * 0.05);
        ctx.stroke();
      }
    } else if (deco === 'lava') {
      // розжарені тріщини, що пульсують
      const glow = 0.6 + 0.4 * Math.sin(t * 2.5 + spin);
      ctx.strokeStyle = 'rgba(255,' + Math.round(170 + 60 * glow) + ',80,' + (0.55 + 0.4 * glow) + ')';
      ctx.shadowColor = '#ffb030';
      ctx.shadowBlur = R * 0.12 * glow;
      ctx.lineWidth = R * 0.035;
      ctx.lineJoin = 'round';
      for (let i = 0; i < 5; i++) {
        let x = cx + (rnd() - 0.5) * R * 1.4;
        let y = cy + (rnd() - 0.5) * R * 1.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 0; k < 4; k++) {
          x += (rnd() - 0.5) * R * 0.5;
          y += (rnd() - 0.5) * R * 0.5;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else if (deco === 'crystal') {
      // грані: світлі й темні трикутники, що повільно виблискують
      for (let i = 0; i < 9; i++) {
        const x = cx + (rnd() - 0.5) * R * 1.6;
        const y = cy + (rnd() - 0.5) * R * 1.6;
        const s = R * (0.2 + rnd() * 0.25);
        const a = rnd() * TAU;
        const shine = 0.5 + 0.5 * Math.sin(t * 1.5 + i);
        ctx.fillStyle = i % 2 ? 'rgba(255,255,255,' + (0.12 + 0.18 * shine) + ')' : 'rgba(20,0,60,0.18)';
        ctx.beginPath();
        for (let k = 0; k < 3; k++) ctx.lineTo(x + Math.cos(a + (k * TAU) / 3) * s, y + Math.sin(a + (k * TAU) / 3) * s);
        ctx.closePath();
        ctx.fill();
      }
    } else if (deco === 'gold') {
      // смуга блиску, що пробігає, і золоті іскри
      const k = ((t * 0.35 + spin) % 2) - 0.5;
      const g = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      const c = (v) => Math.max(0, Math.min(1, v));
      g.addColorStop(c(k - 0.15), 'rgba(255,255,255,0)');
      g.addColorStop(c(k), 'rgba(255,255,230,0.55)');
      g.addColorStop(c(k + 0.15), 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      for (let i = 0; i < 8; i++) {
        const x = cx + (rnd() - 0.5) * R * 1.5;
        const y = cy + (rnd() - 0.5) * R * 1.5;
        const tw = 0.5 + 0.5 * Math.sin(t * 4 + i * 2.1);
        star4(ctx, x, y, R * (0.03 + 0.05 * tw), 'rgba(255,250,210,' + (0.3 + 0.7 * tw) + ')');
      }
    }
    ctx.restore();
  }

  // Стиль i-ї планети в обраній темі
  const themeStyle = (theme, i) => {
    const list = THEMES[theme] || STYLES;
    return list[((i % list.length) + list.length) % list.length];
  };

  return { STYLES, THEMES, THEME_IDS, themeStyle, renderBackground, makeStars, drawStars, drawComet, drawPlanet, drawUfo, star4 };
})();
