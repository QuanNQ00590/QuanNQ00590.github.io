// Малювання слизнів кодом. Кожен колір має власний аксесуар — так кольори
// розрізняються навіть для гравців із порушеним сприйняттям кольору.
window.SSSlime = (function () {
  'use strict';

  const COLORS = [
    { body: '#ff5a6e', dark: '#b8283f', acc: 'horns' },
    { body: '#ffa53a', dark: '#bd6a12', acc: 'cat' },
    { body: '#ffe04a', dark: '#b8960c', acc: 'antenna' },
    { body: '#5ccf6a', dark: '#2a8a3a', acc: 'sprout' },
    { body: '#3cc7df', dark: '#16869b', acc: 'curl' },
    { body: '#4d7bff', dark: '#2647b8', acc: 'spikes' },
    { body: '#a064ff', dark: '#6633bd', acc: 'crown' },
    { body: '#ff79d5', dark: '#bd3f97', acc: 'bow' },
    { body: '#a8754f', dark: '#673f24', acc: 'bear' },
  ];

  function mix(hex, other, a) {
    const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const x = p(hex);
    const y = p(other);
    return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * a)).join(',') + ')';
  }
  COLORS.forEach((c) => { c.light = mix(c.body, '#ffffff', 0.45); });

  const INK = '#2b1d2e';
  const TAU = Math.PI * 2;

  // Тіло: купол зверху, пласке «дно». Центр (0,0), низ на y = 0.8r.
  function bodyPath(ctx, r) {
    ctx.beginPath();
    ctx.moveTo(-r, 0.55 * r);
    ctx.bezierCurveTo(-1.05 * r, -0.2 * r, -0.65 * r, -0.95 * r, 0, -0.95 * r);
    ctx.bezierCurveTo(0.65 * r, -0.95 * r, 1.05 * r, -0.2 * r, r, 0.55 * r);
    ctx.quadraticCurveTo(r, 0.8 * r, 0.7 * r, 0.8 * r);
    ctx.lineTo(-0.7 * r, 0.8 * r);
    ctx.quadraticCurveTo(-r, 0.8 * r, -r, 0.55 * r);
    ctx.closePath();
  }

  // Аксесуари, що визирають з-за тіла
  function back(ctx, r, col, acc) {
    ctx.strokeStyle = col.dark;
    ctx.lineWidth = r * 0.07;
    switch (acc) {
      case 'horns':
        ctx.fillStyle = col.dark;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * 0.25 * r, -0.82 * r);
          ctx.quadraticCurveTo(s * 0.3 * r, -1.15 * r, s * 0.52 * r, -1.3 * r);
          ctx.quadraticCurveTo(s * 0.64 * r, -1.0 * r, s * 0.64 * r, -0.68 * r);
          ctx.closePath();
          ctx.fill();
        }
        break;
      case 'cat':
        for (const s of [-1, 1]) {
          ctx.fillStyle = col.body;
          ctx.beginPath();
          ctx.moveTo(s * 0.2 * r, -0.88 * r);
          ctx.lineTo(s * 0.55 * r, -1.3 * r);
          ctx.lineTo(s * 0.8 * r, -0.55 * r);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffb3c8';
          ctx.beginPath();
          ctx.moveTo(s * 0.34 * r, -0.86 * r);
          ctx.lineTo(s * 0.54 * r, -1.12 * r);
          ctx.lineTo(s * 0.68 * r, -0.66 * r);
          ctx.closePath();
          ctx.fill();
        }
        break;
      case 'bear':
        for (const s of [-1, 1]) {
          ctx.fillStyle = col.body;
          ctx.beginPath();
          ctx.arc(s * 0.62 * r, -0.72 * r, 0.26 * r, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = col.dark;
          ctx.beginPath();
          ctx.arc(s * 0.62 * r, -0.72 * r, 0.12 * r, 0, TAU);
          ctx.fill();
        }
        break;
      case 'antenna':
        ctx.beginPath();
        ctx.moveTo(0, -0.9 * r);
        ctx.quadraticCurveTo(0.05 * r, -1.25 * r, 0.22 * r, -1.42 * r);
        ctx.stroke();
        ctx.fillStyle = col.light;
        ctx.beginPath();
        ctx.arc(0.22 * r, -1.42 * r, 0.13 * r, 0, TAU);
        ctx.fill();
        ctx.stroke();
        break;
      case 'spikes':
        ctx.fillStyle = col.dark;
        for (const x of [-0.45, 0, 0.45]) {
          const base = x === 0 ? -0.9 * r : -0.78 * r;
          ctx.beginPath();
          ctx.moveTo((x - 0.17) * r, base + 0.05 * r);
          ctx.lineTo(x * 1.15 * r, base - 0.34 * r);
          ctx.lineTo((x + 0.17) * r, base + 0.05 * r);
          ctx.closePath();
          ctx.fill();
        }
        break;
      case 'sprout':
        ctx.strokeStyle = '#25803a';
        ctx.beginPath();
        ctx.moveTo(0, -0.9 * r);
        ctx.lineTo(0, -1.22 * r);
        ctx.stroke();
        ctx.fillStyle = '#7be08a';
        ctx.beginPath();
        ctx.ellipse(-0.17 * r, -1.25 * r, 0.18 * r, 0.08 * r, -0.5, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0.17 * r, -1.28 * r, 0.18 * r, 0.08 * r, 0.5, 0, TAU);
        ctx.fill();
        ctx.stroke();
        break;
    }
  }

  // Аксесуари поверх тіла
  function front(ctx, r, col, acc) {
    switch (acc) {
      case 'crown':
        ctx.fillStyle = '#ffd23f';
        ctx.strokeStyle = '#a8740c';
        ctx.lineWidth = r * 0.05;
        ctx.beginPath();
        ctx.moveTo(-0.32 * r, -0.82 * r);
        ctx.lineTo(-0.36 * r, -1.18 * r);
        ctx.lineTo(-0.16 * r, -1.0 * r);
        ctx.lineTo(0, -1.24 * r);
        ctx.lineTo(0.16 * r, -1.0 * r);
        ctx.lineTo(0.36 * r, -1.18 * r);
        ctx.lineTo(0.32 * r, -0.82 * r);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      case 'bow': {
        const cx = 0.44 * r;
        const cy = -0.72 * r;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = col.dark;
        ctx.lineWidth = r * 0.05;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + s * 0.28 * r, cy - 0.17 * r);
          ctx.lineTo(cx + s * 0.28 * r, cy + 0.17 * r);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, 0.08 * r, 0, TAU);
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'curl':
        ctx.strokeStyle = col.dark;
        ctx.lineWidth = r * 0.08;
        ctx.beginPath();
        ctx.moveTo(-0.05 * r, -0.93 * r);
        ctx.quadraticCurveTo(-0.1 * r, -1.25 * r, 0.12 * r, -1.22 * r);
        ctx.quadraticCurveTo(0.26 * r, -1.15 * r, 0.12 * r, -1.05 * r);
        ctx.stroke();
        break;
    }
  }

  function blush(ctx, r) {
    ctx.fillStyle = 'rgba(255, 80, 120, 0.35)';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * 0.6 * r, 0.06 * r, 0.11 * r, 0.06 * r, 0, 0, TAU);
      ctx.fill();
    }
  }

  // mood: neutral | happy | grumpy | wow (піднятий) | joy (колба зібрана)
  function face(ctx, r, mood, t, ph, look) {
    const ex = 0.34 * r;
    const ey = -0.2 * r;
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = r * 0.08;

    if (mood === 'joy') {
      ctx.lineWidth = r * 0.09;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s * ex, ey + 0.06 * r, 0.13 * r, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      }
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(0, 0.12 * r, 0.2 * r, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff7b9c';
      ctx.beginPath();
      ctx.ellipse(0, 0.26 * r, 0.1 * r, 0.05 * r, 0, 0, TAU);
      ctx.fill();
      blush(ctx, r);
      return;
    }

    // сон (сумні мешканці домашньої планети): заплющені очі-дужки донизу, маленький рот
    if (mood === 'sleep') {
      ctx.lineWidth = r * 0.08;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s * ex, ey - 0.02 * r, 0.12 * r, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(0, 0.2 * r, 0.05 * r, 0.04 * r + Math.sin(t * 2 + ph * 6) * 0.015 * r, 0, 0, TAU);
      ctx.fill();
      return;
    }

    const blink = (t + ph * 9) % 4.2 < 0.13;
    const big = mood === 'wow' ? 1.15 : 1;
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(s * ex, ey, 0.19 * r * big, blink ? 0.03 * r : 0.23 * r * big, 0, 0, TAU);
      ctx.fill();
      if (!blink) {
        const px = s * ex + look * 0.07 * r;
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(px, ey + 0.03 * r, 0.11 * r * big, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(px - 0.04 * r, ey - 0.02 * r, 0.035 * r, 0, TAU);
        ctx.fill();
      }
    }

    if (mood === 'grumpy') {
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * (ex + 0.2 * r), ey - 0.33 * r);
        ctx.lineTo(s * (ex - 0.15 * r), ey - 0.2 * r);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0.34 * r, 0.15 * r, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (mood === 'happy') {
      ctx.beginPath();
      ctx.arc(0, 0.08 * r, 0.17 * r, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      blush(ctx, r);
    } else if (mood === 'wow') {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(0, 0.2 * r, 0.08 * r, 0.11 * r, 0, 0, TAU);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-0.08 * r, 0.2 * r);
      ctx.lineTo(0.08 * r, 0.2 * r);
      ctx.stroke();
    }
  }

  // (x, baseY) — точка «під ногами» слизня. o: { t, phase, mood, look, squash }
  function draw(ctx, x, baseY, r, c, o) {
    const col = COLORS[c % COLORS.length];
    // o.acc — індекс виду, чий аксесуар носить істота (гібриди з лабораторії)
    const acc = o.acc === undefined ? col.acc : COLORS[o.acc % COLORS.length].acc;
    const t = o.t || 0;
    const ph = o.phase || 0;
    const b = Math.sin(t * 2.4 + ph * TAU) * 0.03 + (o.squash || 0);

    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(1 + b, 1 - b);
    ctx.translate(0, -0.8 * r);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    back(ctx, r, col, acc);

    bodyPath(ctx, r);
    const g = ctx.createRadialGradient(-0.35 * r, -0.5 * r, 0.1 * r, 0, -0.1 * r, 1.25 * r);
    g.addColorStop(0, col.light);
    g.addColorStop(0.55, col.body);
    g.addColorStop(1, col.dark);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = col.dark;
    ctx.lineWidth = r * 0.08;
    ctx.stroke();
    if (o.star) starShine(ctx, r, t, ph);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.ellipse(-0.64 * r, -0.4 * r, 0.08 * r, 0.15 * r, 0.5, 0, TAU);
    ctx.fill();

    face(ctx, r, o.mood || 'neutral', t, ph, o.look || 0);
    front(ctx, r, col, acc);
    if (o.star) starTwinkles(ctx, r, t, ph);
    ctx.restore();
  }

  // ---------- зоряний Pal (нагорода щоденної серії) ----------
  // Золотий обідок і відблиск, що періодично пробігає тілом по діагоналі
  function starShine(ctx, r, t, ph) {
    ctx.save();
    bodyPath(ctx, r);
    ctx.clip();
    const sweep = ((t * 0.5 + ph) % 1.8) - 0.4;
    const c = (v) => Math.max(0, Math.min(1, v));
    const g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(c(sweep - 0.18), 'rgba(255,255,255,0)');
    g.addColorStop(c(sweep), 'rgba(255,250,210,0.6)');
    g.addColorStop(c(sweep + 0.18), 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-1.3 * r, -1.3 * r, 2.6 * r, 2.6 * r);
    ctx.restore();
    bodyPath(ctx, r);
    ctx.strokeStyle = '#ffd54a';
    ctx.lineWidth = r * 0.1;
    ctx.stroke();
  }

  // Три іскри, що спалахують по черзі довкола
  function starTwinkles(ctx, r, t, ph) {
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.9 + ph + i / 3) % 1;
      const s = Math.sin(k * Math.PI) * r * 0.2;
      if (s < 0.5) continue;
      const a = -2.4 + i * 1.2 + ph;
      const x = Math.cos(a) * r * 1.15;
      const y = Math.sin(a) * r * 1.05 - 0.1 * r;
      ctx.fillStyle = '#fff3a8';
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.quadraticCurveTo(x, y, x + s, y);
      ctx.quadraticCurveTo(x, y, x, y + s);
      ctx.quadraticCurveTo(x, y, x - s, y);
      ctx.quadraticCurveTo(x, y, x, y - s);
      ctx.fill();
    }
  }

  // Ім'я Pal: прикметник від кольору тіла + іменник від аксесуара («Ruby Kitty»)
  const COLOR_NAMES = ['Ruby', 'Amber', 'Lemon', 'Mint', 'Aqua', 'Cobalt', 'Violet', 'Rosy', 'Cocoa'];
  const ACC_NAMES = ['Imp', 'Kitty', 'Beeper', 'Sprout', 'Curly', 'Spiky', 'Royal', 'Bow', 'Bear'];
  const palName = (c, a, star) => (star ? 'Star ' : '') + COLOR_NAMES[c] + ' ' + ACC_NAMES[a];

  return { draw, COLORS, palName };
})();
