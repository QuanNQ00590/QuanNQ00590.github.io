// Лабораторія гібридів: тіло (колір) одного виду + риса (аксесуар) іншого = новий Pal.
// Створений Pal «вдягається» на свій колір і з'являється в рівнях замість базового вигляду.
window.SSLab = (function () {
  'use strict';

  const S = window.SSSlime;
  const ST = window.SSStore;
  const A = window.SSAudio;
  const P = window.SSPlatform;
  const SP = window.SSSpace;
  const UI = window.SSUI;
  const $ = (id) => document.getElementById(id);
  const TAU = Math.PI * 2;
  const N = S.COLORS.length;

  let body = 0;
  let feat = 1;
  let running = false;
  let now = 0;
  let anim = null;      // { t0 } — анімація створення
  let particles = [];
  let dpr = 1;
  const cv = {};         // канваси: machine, body, feat, album
  const bubbles = [];

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const easeOutBack = (p) => 1 + 2.4 * Math.pow(p - 1, 3) + 1.4 * Math.pow(p - 1, 2);

  // ---------- канваси ----------
  function setup(id, w, h) {
    const el = $(id);
    el.width = Math.round(w * dpr);
    el.height = Math.round(h * dpr);
    el.style.width = w + 'px';
    el.style.height = h + 'px';
    const ctx = el.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cv[id] = { el, ctx, w, h };
  }

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.min($('labScroll').clientWidth - 32, 440);
    setup('labCanvas', w, Math.round(Math.min(250, w * 0.62)));
    const cell = w / N;
    setup('pickBody', w, Math.round(cell * 1.05));
    setup('pickFeat', w, Math.round(cell * 1.05));
    setup('albumCanvas', w, Math.round(cell * N));
    setup('starRow', w, Math.round(cell * 1.05));
    bubbles.length = 0;
    for (let i = 0; i < 18; i++) bubbles.push({ side: i % 2, x: Math.random(), y: Math.random(), s: 1 + Math.random() * 2.5, v: 0.15 + Math.random() * 0.3 });
  }

  function drawPal(ctx, x, y, r, c, a, mood, phase) {
    S.draw(ctx, x, y, r, c, { t: now, phase: phase || 0, mood: mood || 'happy', acc: a });
  }

  // ---------- машина ----------
  function tube(ctx, x, yTop, w, h, color) {
    const rr = w * 0.45;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - w / 2, yTop + rr);
    ctx.arcTo(x - w / 2, yTop, x, yTop, rr);
    ctx.arcTo(x + w / 2, yTop, x + w / 2, yTop + rr, rr);
    ctx.lineTo(x + w / 2, yTop + h - rr);
    ctx.arcTo(x + w / 2, yTop + h, x, yTop + h, rr);
    ctx.arcTo(x - w / 2, yTop + h, x - w / 2, yTop + h - rr, rr);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, yTop, 0, yTop + h);
    g.addColorStop(0, 'rgba(255,255,255,0.06)');
    g.addColorStop(0.35, color.replace('rgb', 'rgba').replace(')', ',0.18)'));
    g.addColorStop(1, color.replace('rgb', 'rgba').replace(')', ',0.45)'));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  const hexToRgb = (hex) => 'rgb(' + [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',') + ')';

  function drawMachine(dt) {
    const { ctx, w, h } = cv.labCanvas;
    ctx.clearRect(0, 0, w, h);
    const k = anim ? clamp01((now - anim.t0) / 1.7) : 1;
    const shake = anim && k > 0.3 && k < 0.65 ? Math.sin(now * 60) * 2.5 : 0;

    const tw = w * 0.2;
    const th = h * 0.62;
    const ty = h * 0.12;
    const lx = w * 0.14;
    const rx = w * 0.86;
    const cx = w / 2 + shake;
    const domeR = Math.min(w * 0.2, h * 0.36);
    const domeY = h * 0.78;
    const bodyCol = hexToRgb(S.COLORS[body].body);
    const featCol = hexToRgb(S.COLORS[feat].body);

    // труби від колб до купола: «пульс» біжить швидше під час створення
    const speed = anim && k < 0.6 ? 6 : 1.2;
    for (const [x, col] of [[lx, S.COLORS[body].body], [rx, S.COLORS[feat].body]]) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, ty + th);
      ctx.quadraticCurveTo(x, domeY + 4, cx + (x < cx ? -domeR * 0.9 : domeR * 0.9), domeY);
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.setLineDash([6, 10]);
      ctx.lineDashOffset = -now * 30 * speed;
      ctx.stroke();
      ctx.restore();
    }

    // колби з батьками
    tube(ctx, lx, ty, tw, th, bodyCol);
    tube(ctx, rx, ty, tw, th, featCol);
    for (const b of bubbles) {
      b.y -= b.v * dt * (anim ? 3 : 1);
      if (b.y < 0) {
        b.y = 1;
        b.x = Math.random();
      }
      const x = (b.side ? rx : lx) + (b.x - 0.5) * tw * 0.6;
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(x, ty + th * (0.15 + b.y * 0.8), b.s, 0, TAU);
      ctx.fill();
    }
    // під час створення батьки «стікають» у труби й повертаються після
    const parentScale = anim ? (k < 0.35 ? 1 - k / 0.35 : k > 0.75 ? easeOutBack(clamp01((k - 0.75) / 0.25)) : 0) : 1;
    const pr = tw * 0.36 * parentScale;
    if (pr > 0.5) {
      const bob = Math.sin(now * 2.5) * 4;
      drawPal(ctx, lx, ty + th * 0.62 + bob, pr, body, body, 'happy', 0.1);
      drawPal(ctx, rx, ty + th * 0.62 - bob, pr, feat, feat, 'happy', 0.6);
    }

    // платформа й купол
    ctx.fillStyle = '#4a4380';
    ctx.beginPath();
    ctx.ellipse(cx, domeY + 6, domeR * 1.2, domeR * 0.28, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#8a80c8';
    ctx.beginPath();
    ctx.ellipse(cx, domeY, domeR * 1.2, domeR * 0.26, 0, 0, TAU);
    ctx.fill();
    // вогники платформи
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (0.1 + (i / 6) * 0.8);
      const on = Math.sin(now * 6 - i + (anim ? now * 20 : 0)) > 0;
      ctx.fillStyle = on ? '#ffe066' : '#6d5a1a';
      ctx.beginPath();
      ctx.arc(cx - Math.cos(a) * domeR * 1.05, domeY + Math.sin(a) * domeR * 0.18, 2.5, 0, TAU);
      ctx.fill();
    }

    // результат у куполі
    const owned = ST.ownsPal(body, feat);
    let resultScale = 1;
    if (anim) resultScale = k < 0.65 ? 0 : easeOutBack(clamp01((k - 0.65) / 0.25));
    const rr = domeR * 0.55 * resultScale;
    if (rr > 0.5) {
      const jump = anim || owned ? Math.abs(Math.sin(now * 4)) * domeR * 0.12 : 0;
      ctx.save();
      if (!owned && !anim) ctx.globalAlpha = 0.55; // ще не створений — напівпрозорий «прев'ю»
      drawPal(ctx, cx, domeY - jump, rr, body, feat, anim ? 'joy' : owned ? 'happy' : 'wow', 0.3);
      ctx.restore();
    }
    if (!owned && !anim) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = '700 ' + Math.round(domeR * 0.45) + 'px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', cx + domeR * 0.62, domeY - domeR * 0.62);
    }

    // спалах і вихор під час створення
    if (anim && k > 0.3 && k < 0.8) {
      const f = Math.sin(((k - 0.3) / 0.5) * Math.PI);
      const g = ctx.createRadialGradient(cx, domeY - domeR * 0.4, 0, cx, domeY - domeR * 0.4, domeR * 1.4);
      g.addColorStop(0, 'rgba(255,255,255,' + 0.9 * f + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 10; i++) {
        const a = now * 8 + (i * TAU) / 10;
        const rad = domeR * (0.4 + 0.5 * (1 - f));
        SP.star4(ctx, cx + Math.cos(a) * rad, domeY - domeR * 0.45 + Math.sin(a) * rad * 0.6, 3 + 4 * f, i % 2 ? S.COLORS[body].body : S.COLORS[feat].body);
      }
    }

    // скляний купол
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, domeY, domeR, domeR * 1.05, 0, Math.PI, TAU);
    ctx.fillStyle = 'rgba(160,230,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,240,255,0.55)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, domeY, domeR * 0.8, domeR * 0.85, 0, Math.PI * 1.15, Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();

    // іскри після появи
    for (const p of particles) {
      p.vy += 300 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    particles = particles.filter((p) => p.life > 0);
    for (const p of particles) {
      ctx.globalAlpha = clamp01(p.life);
      SP.star4(ctx, p.x, p.y, p.s, p.c);
    }
    ctx.globalAlpha = 1;

    if (anim && !anim.popped && k >= 0.65) {
      anim.popped = true;
      A.cheer();
      for (let i = 0; i < 28; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.8;
        const v = 120 + Math.random() * 200;
        particles.push({
          x: cx, y: domeY - domeR * 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          life: 1, s: 3 + Math.random() * 4,
          c: [S.COLORS[body].body, S.COLORS[feat].body, '#ffe68a'][i % 3],
        });
      }
    }
    if (anim && k >= 1) {
      anim = null;
      updateUI();
    }
  }

  // ---------- вибір тіла/риси ----------
  // Кожна клітинка показує, що вийде з цим вибором: у рядку «Тіло» — колір i з поточною рисою, і навпаки
  function drawPicker(id, isBody) {
    const { ctx, w, h } = cv[id];
    ctx.clearRect(0, 0, w, h);
    const cell = w / N;
    for (let i = 0; i < N; i++) {
      const c = isBody ? i : body;
      const a = isBody ? feat : i;
      const x = cell * i + cell / 2;
      const sel = isBody ? i === body : i === feat;
      ctx.fillStyle = sel ? 'rgba(255,213,74,0.22)' : 'rgba(255,255,255,0.06)';
      ctx.strokeStyle = sel ? '#ffd54a' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = sel ? 2.5 : 1;
      roundRect(ctx, cell * i + 2, 2, cell - 4, h - 4, 10);
      ctx.fill();
      ctx.stroke();
      drawPal(ctx, x, h * 0.86, cell * 0.3, c, a, 'neutral', i * 0.1);
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---------- альбом ----------
  function drawAlbum() {
    const { ctx, w, h } = cv.albumCanvas;
    ctx.clearRect(0, 0, w, h);
    const cell = w / N;
    for (let c = 0; c < N; c++) {
      for (let a = 0; a < N; a++) {
        const x = a * cell;
        const y = c * cell;
        const owned = ST.ownsPal(c, a);
        const eq = ST.equipped(c) === a;
        const cur = c === body && a === feat;
        ctx.fillStyle = owned ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.25)';
        roundRect(ctx, x + 2, y + 2, cell - 4, cell - 4, 8);
        ctx.fill();
        if (eq || cur) {
          ctx.strokeStyle = eq ? '#ffd54a' : 'rgba(255,255,255,0.8)';
          ctx.lineWidth = eq ? 2.5 : 1.5;
          ctx.stroke();
        }
        if (owned) {
          drawPal(ctx, x + cell / 2, y + cell * 0.86, cell * 0.28, c, a, 'happy', (c + a) * 0.1);
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.font = '700 ' + Math.round(cell * 0.38) + 'px Fredoka, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('?', x + cell / 2, y + cell / 2);
        }
      }
    }
  }

  // ---------- зоряні Pals (нагорода щоденної серії) ----------
  // Відкритий — сяє у своєму поточному вигляді; золота рамка — вдягнутий у рівнях
  function drawStarRow() {
    const { ctx, w, h } = cv.starRow;
    ctx.clearRect(0, 0, w, h);
    const cell = w / N;
    for (let c = 0; c < N; c++) {
      const owned = ST.ownsStar(c);
      const worn = ST.starWorn(c);
      ctx.fillStyle = owned ? 'rgba(255,213,74,0.1)' : 'rgba(0,0,0,0.25)';
      ctx.strokeStyle = worn ? '#ffd54a' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = worn ? 2.5 : 1;
      roundRect(ctx, cell * c + 2, 2, cell - 4, h - 4, 10);
      ctx.fill();
      ctx.stroke();
      if (owned) {
        S.draw(ctx, cell * c + cell / 2, h * 0.86, cell * 0.3, c, { t: now, phase: c * 0.1, mood: 'happy', acc: ST.equipped(c), star: true });
      } else {
        SP.star4(ctx, cell * c + cell / 2, h / 2, cell * 0.14, 'rgba(255,255,255,0.18)');
      }
    }
    $('starCount').textContent = ST.data.starPals.length + '/' + N;
    const pips = $('fragPips');
    let html = '';
    for (let i = 0; i < ST.FRAGMENTS_PER_STAR; i++) html += '<i class="' + (i < ST.data.fragments ? 'on' : '') + '"></i>';
    if (pips.innerHTML !== html) pips.innerHTML = html;
  }

  // ---------- стан кнопок і підписів ----------
  function updateUI() {
    const owned = ST.ownsPal(body, feat);
    const eq = ST.equipped(body) === feat;
    const price = ST.labPrice();
    const btn = $('btnCreate');
    $('palName').textContent = S.palName(body, feat);
    btn.classList.remove('short');
    if (anim) {
      btn.disabled = true;
      $('palStatus').textContent = UI.tr('creating');
    } else if (owned) {
      btn.disabled = eq;
      btn.innerHTML = eq ? UI.tr('equipped') + ' ✓' : UI.tr('equip');
      $('palStatus').textContent = UI.tr(eq ? 'equippedHint' : 'owned');
    } else {
      btn.disabled = false;
      btn.innerHTML = UI.tr('create') + ' · ' + UI.COIN_SVG + price;
      btn.classList.toggle('short', ST.data.coins < price);
      $('palStatus').textContent = UI.tr('notDiscovered');
    }
    $('albumCount').textContent = ST.palCount() + '/' + N * N;
    $('btnFreeCoins').hidden = !window.SSPlatform.adsAvailable();
    drawPicker('pickBody', true);
    drawPicker('pickFeat', false);
    drawAlbum();
    drawStarRow();
  }

  function onCreate() {
    if (anim) return;
    if (ST.ownsPal(body, feat)) {
      ST.equip(body, feat);
      A.sparkle();
      updateUI();
      return;
    }
    const price = ST.labPrice();
    if (ST.data.coins < price) {
      UI.toast(UI.tr(window.SSPlatform.adsAvailable() ? 'needCoins' : 'needCoinsNoAd').replace('{n}', price - ST.data.coins));
      A.error();
      const fc = $('btnFreeCoins');
      fc.classList.remove('nudge');
      void fc.offsetWidth;
      fc.classList.add('nudge');
      return;
    }
    ST.createPal(body, feat);
    P.happytime();
    anim = { t0: now };
    A.ufo();
    updateUI();
  }

  function onFreeCoins() {
    UI.rewarded().then((ok) => {
      if (!ok) return;
      ST.addCoins(ST.REWARD.adCoins);
      A.sparkle();
      updateUI();
    });
  }

  function cellAt(id, e) {
    const rect = cv[id].el.getBoundingClientRect();
    const cell = rect.width / N;
    return { col: Math.floor((e.clientX - rect.left) / cell), row: Math.floor((e.clientY - rect.top) / cell) };
  }

  function bind() {
    $('pickBody').addEventListener('pointerdown', (e) => {
      if (anim) return;
      body = Math.max(0, Math.min(N - 1, cellAt('pickBody', e).col));
      A.pick();
      updateUI();
    });
    $('pickFeat').addEventListener('pointerdown', (e) => {
      if (anim) return;
      feat = Math.max(0, Math.min(N - 1, cellAt('pickFeat', e).col));
      A.pick();
      updateUI();
    });
    $('albumCanvas').addEventListener('pointerdown', (e) => {
      if (anim) return;
      const { col, row } = cellAt('albumCanvas', e);
      if (col < 0 || col >= N || row < 0 || row >= N) return;
      body = row;
      feat = col;
      A.pick();
      updateUI();
      $('labScroll').scrollTo({ top: 0, behavior: 'smooth' });
    });
    $('starRow').addEventListener('pointerdown', (e) => {
      const c = cellAt('starRow', e).col;
      if (c < 0 || c >= N || !ST.ownsStar(c)) return;
      ST.toggleStar(c);
      A.sparkle();
      drawStarRow();
    });
    $('btnCreate').addEventListener('click', () => { A.unlock(); onCreate(); });
    $('btnFreeCoins').addEventListener('click', () => { A.unlock(); onFreeCoins(); });
    window.addEventListener('resize', () => {
      if (running) {
        layout();
        updateUI();
      }
    });
  }

  let last = 0;
  function loop(ms) {
    if (!running) return;
    now = ms / 1000;
    const dt = Math.min(0.05, now - last || 0);
    last = now;
    drawMachine(dt);
    // прибульці в рядках вибору й альбомі кліпають і дихають — перемальовуємо зрідка
    if (Math.floor(now * 8) !== Math.floor((now - dt) * 8)) {
      drawPicker('pickBody', true);
      drawPicker('pickFeat', false);
      drawAlbum();
      drawStarRow();
    }
    requestAnimationFrame(loop);
  }

  function open() {
    // за замовчуванням — перша ще не відкрита комбінація, щоб одразу було що створити
    outer: for (let c = 0; c < N; c++) {
      for (let a = 0; a < N; a++) {
        if (!ST.ownsPal(c, a)) {
          body = c;
          feat = a;
          break outer;
        }
      }
    }
    running = true;
    anim = null;
    particles = [];
    $('labScroll').scrollTop = 0;
    layout();
    updateUI();
    requestAnimationFrame((ms) => {
      last = ms / 1000;
      loop(ms);
    });
  }

  function close() {
    running = false;
  }

  bind();
  return { open, close, refresh: () => running && updateUI() };
})();
