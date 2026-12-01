// Космічне колесо: 1 безкоштовне обертання на день + кілька за рекламу.
// Розмір сектора = шанс (див. WHEEL у store.js) — чесно й без «казино»-хитрощів.
// Приз визначає store.spinWheel(), колесо лише красиво докручується до нього.
window.SSWheel = (function () {
  'use strict';

  const S = window.SSSlime;
  const SP = window.SSSpace;
  const ST = window.SSStore;
  const A = window.SSAudio;
  const UI = window.SSUI;
  const $ = (id) => document.getElementById(id);
  const tr = (k) => UI.tr(k);
  const TAU = Math.PI * 2;

  const W = ST.WHEEL;
  const TOTAL = W.reduce((a, x) => a + x.w, 0);
  const SECTORS = [];
  {
    let a = 0;
    W.forEach((p) => {
      const span = (p.w / TOTAL) * TAU;
      SECTORS.push({ a0: a, span, mid: a + span / 2 });
      a += span;
    });
  }
  const COLORS = ['#4b3ab0', '#2b8a98', '#b3427a', '#c9922a', '#3b66c4', '#7442c0', '#2e9a66', '#d4a01e'];

  let running = false;
  let now = 0;
  let last = 0;
  let rot = 0;           // поточний поворот колеса
  let spin = null;       // { from, to, t0, dur, result, lastSector }
  let won = null;        // останній виграш — для підсвітки сектора й настрою Pal
  let size = 280;
  let dpr = 1;
  let sparks = [];
  let timer = null;

  // ---------- малювання ----------
  function sectorAt(r) {
    const p = (((-Math.PI / 2 - r) % TAU) + TAU) % TAU;
    for (let i = 0; i < SECTORS.length; i++) if (p >= SECTORS[i].a0 && p < SECTORS[i].a0 + SECTORS[i].span) return i;
    return SECTORS.length - 1;
  }

  function icon(ctx, kind, s) {
    ctx.lineWidth = s * 0.16;
    ctx.lineJoin = 'round';
    if (kind === 'coins') {
      ctx.fillStyle = '#ffd54a';
      ctx.strokeStyle = '#a8740c';
      ctx.beginPath();
      ctx.arc(0, 0, s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#e8a91c';
      ctx.lineWidth = s * 0.1;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.62, 0, TAU);
      ctx.stroke();
    } else if (kind === 'hint') {
      ctx.fillStyle = '#fff3a8';
      ctx.strokeStyle = '#7a5a10';
      ctx.beginPath();
      ctx.arc(0, -s * 0.2, s * 0.75, Math.PI * 0.8, Math.PI * 2.2);
      ctx.lineTo(s * 0.32, s * 0.7);
      ctx.lineTo(-s * 0.32, s * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7a5a10';
      ctx.fillRect(-s * 0.32, s * 0.82, s * 0.64, s * 0.2);
    } else if (kind === 'planet') {
      ctx.fillStyle = '#7ee0ff';
      ctx.strokeStyle = '#1a6a8a';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.72, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = s * 0.14;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 1.1, s * 0.32, -0.35, 0, TAU);
      ctx.stroke();
    } else if (kind === 'fragment') {
      ctx.fillStyle = '#ffe68a';
      ctx.strokeStyle = '#a8740c';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 ? s * 0.45 : s;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  function draw() {
    const cv = $('wheelCanvas');
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size + 40);
    const cx = size / 2;
    const cy = size / 2 + 34;
    const R = size * 0.44;
    const spinning = !!spin;

    // сяйво довкола
    const halo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.25);
    halo.addColorStop(0, 'rgba(150,120,255,0.35)');
    halo.addColorStop(1, 'rgba(150,120,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.25, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    SECTORS.forEach((sec, i) => {
      const g = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R);
      g.addColorStop(0, COLORS[i]);
      g.addColorStop(1, shade(COLORS[i], -0.25));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R, sec.a0, sec.a0 + sec.span);
      ctx.closePath();
      ctx.fill();
      // виграшний сектор після зупинки підсвічується
      if (won && won.index === i && !spinning) {
        ctx.fillStyle = 'rgba(255,240,150,' + (0.25 + 0.2 * Math.sin(now * 6)) + ')';
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // значок і число — вздовж радіуса, щоб уміщалися навіть у вузьких секторах
      const p = W[i];
      const arcW = R * 0.75 * sec.span;
      const s = Math.min(R * 0.1, arcW * 0.36);
      ctx.save();
      ctx.rotate(sec.mid);
      ctx.save();
      ctx.translate(R * 0.77, 0);
      ctx.rotate(Math.PI / 2);
      icon(ctx, p.kind, s);
      ctx.restore();
      const label = p.kind === 'coins' ? String(p.n) : p.n > 1 ? '×' + p.n : '';
      if (label) {
        ctx.font = '700 ' + Math.round(Math.min(R * 0.12, arcW * 0.5)) + 'px Fredoka, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(20,10,50,0.8)';
        ctx.fillStyle = '#fff';
        ctx.strokeText(label, R * 0.52, 0);
        ctx.fillText(label, R * 0.52, 0);
      }
      ctx.restore();
    });
    ctx.restore();

    // обідок з вогниками (під час обертання біжать швидше)
    ctx.strokeStyle = '#ffd54a';
    ctx.lineWidth = R * 0.06;
    ctx.beginPath();
    ctx.arc(cx, cy, R + R * 0.03, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU + rot * 0.15;
      const on = Math.sin(now * (spinning ? 18 : 5) + i * 1.3) > 0;
      ctx.fillStyle = on ? '#fff8d0' : '#a8740c';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * (R + R * 0.03), cy + Math.sin(a) * (R + R * 0.03), R * 0.022, 0, TAU);
      ctx.fill();
    }

    // центр: твій Pal (здивований під час обертання, радіє після виграшу)
    ctx.fillStyle = '#1e1446';
    ctx.strokeStyle = '#ffd54a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.24, 0, TAU);
    ctx.fill();
    ctx.stroke();
    const c = 3;
    S.draw(ctx, cx, cy + R * 0.14, R * 0.13, c, {
      t: now, phase: 0.2, mood: spinning ? 'wow' : won ? 'joy' : 'happy', acc: ST.equipped(c), star: ST.starWorn(c),
    });

    // покажчик: золотий трикутник, над ним гойдається тарілка
    const py = cy - R - R * 0.02;
    ctx.fillStyle = '#ffd54a';
    ctx.strokeStyle = '#7a5410';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, py + R * 0.12);
    ctx.lineTo(cx - R * 0.08, py - R * 0.04);
    ctx.lineTo(cx + R * 0.08, py - R * 0.04);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    SP.drawUfo(ctx, cx, py - R * 0.16 + Math.sin(now * 3) * 3, R * 0.11, now, spinning ? 0.6 : 0);

    // іскри після виграшу
    sparks = sparks.filter((p) => p.life > 0);
    for (const p of sparks) {
      ctx.globalAlpha = Math.min(1, p.life);
      SP.star4(ctx, p.x, p.y, p.s, p.c);
    }
    ctx.globalAlpha = 1;
  }

  function shade(hex, k) {
    const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    return 'rgb(' + v.map((x) => Math.round(k < 0 ? x * (1 + k) : x + (255 - x) * k)).join(',') + ')';
  }

  // ---------- обертання ----------
  function startSpin(viaAd) {
    if (spin) return;
    const today = ST.dateKey();
    (viaAd ? UI.rewarded() : Promise.resolve(true)).then((ok) => {
      if (!ok || spin) return;
      const result = ST.spinWheel(today, viaAd);
      if (!result) return;
      won = null;
      $('wheelResult').innerHTML = '';
      // зупинитися в межах виграшного сектора (не на самому краю), після кількох повних обертів
      const sec = SECTORS[result.index];
      const p = sec.a0 + sec.span * (0.2 + Math.random() * 0.6);
      const base = -Math.PI / 2 - p;
      const k = Math.ceil((rot + 5 * TAU - base) / TAU);
      spin = { from: rot, to: base + k * TAU, t0: now, dur: 4.2, result, lastSector: sectorAt(rot) };
      A.boing();
      updateUI();
    });
  }

  function step(dt) {
    for (const p of sparks) {
      p.vy += 300 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    if (!spin) return;
    const k = Math.min(1, (now - spin.t0) / spin.dur);
    const e = 1 - Math.pow(1 - k, 4);
    rot = spin.from + (spin.to - spin.from) * e;
    const s = sectorAt(rot);
    if (s !== spin.lastSector) {
      spin.lastSector = s;
      A.tick();
    }
    if (k >= 1) finish();
  }

  function finish() {
    const r = spin.result;
    spin = null;
    won = r;
    A.cheer();
    const cx = size / 2;
    const cy = size / 2 + 34;
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * TAU;
      const v = 80 + Math.random() * 180;
      sparks.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: 1.1, s: 3 + Math.random() * 4, c: ['#ffe68a', '#fff', COLORS[r.index]][i % 3] });
    }
    showResult(r);
    updateUI();
  }

  function showResult(r) {
    const p = r.prize;
    const ICON = {
      coins: UI.COIN_SVG,
      hint: '<svg viewBox="0 0 24 24" class="ic-hint"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
      planet: '<svg viewBox="0 0 24 24" class="ic-planet"><circle cx="12" cy="13" r="7"/><path d="M12 10v6M9 13h6"/></svg>',
      fragment: '<svg viewBox="0 0 24 24" class="ic-frag"><path d="M12 2l3 7 7 1-5 5 1.5 7L12 18l-3 2 1-6-6-4 7-1z"/></svg>',
    };
    const NAME = { coins: 'itemCoins', hint: 'itemHint', planet: 'itemPlanet', fragment: 'itemFragment' };
    let html = '<span class="item-chip">' + ICON[p.kind] + '+' + p.n + ' ' + tr(NAME[p.kind]) + '</span>';
    if (p.kind === 'fragment') html += '<span class="item-chip"><small>' + ST.data.fragments + '/' + ST.FRAGMENTS_PER_STAR + '</small></span>';
    if (r.res.starPal !== null) html += '<div class="wheel-star">' + tr('newStarPal') + ' ' + S.palName(r.res.starPal, ST.equipped(r.res.starPal), true) + '</div>';
    $('wheelResult').innerHTML = html;
  }

  // ---------- кнопки й відлік ----------
  function untilMidnight() {
    const n = new Date();
    const m = new Date(n);
    m.setHours(24, 0, 0, 0);
    const s = Math.max(0, Math.floor((m - n) / 1000));
    return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((v) => String(v).padStart(2, '0')).join(':');
  }

  function updateUI() {
    const info = ST.wheelInfo(ST.dateKey());
    if (!window.SSPlatform.adsAvailable()) info.adsLeft = 0;
    const btn = $('btnSpin');
    btn.disabled = !!spin || (!info.free && !info.adsLeft);
    btn.classList.toggle('ad-spin', !info.free);
    if (info.free) btn.innerHTML = tr('spinFree');
    else if (info.adsLeft) btn.innerHTML = '<span class="ad">▶</span>' + tr('spinAd');
    else btn.innerHTML = tr('wheelTomorrow');
    let sub = '';
    if (!info.free) {
      sub = tr('wheelNext').replace('{t}', untilMidnight());
      if (info.adsLeft) sub = tr('adSpinsLeft').replace('{n}', info.adsLeft) + ' · ' + sub;
    }
    $('wheelSub').textContent = sub;
  }

  function loop(ms) {
    if (!running) return;
    now = ms / 1000;
    const dt = Math.min(0.05, now - last || 0);
    last = now;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const card = $('wheelOverlay').querySelector('.card');
    size = Math.max(200, Math.min(300, card.clientWidth - 40));
    const cv = $('wheelCanvas');
    cv.width = Math.round(size * dpr);
    cv.height = Math.round((size + 40) * dpr);
    cv.style.width = size + 'px';
    cv.style.height = size + 40 + 'px';
  }

  function open() {
    $('wheelOverlay').classList.remove('hidden');
    won = null;
    $('wheelResult').innerHTML = '';
    layout();
    updateUI();
    if (!running) {
      running = true;
      requestAnimationFrame((ms) => {
        last = ms / 1000;
        loop(ms);
      });
    }
    clearInterval(timer);
    timer = setInterval(updateUI, 1000);
  }

  function close() {
    if (spin) return; // не закриваємо посеред обертання — приз уже нараховано, але хай гравець побачить
    $('wheelOverlay').classList.add('hidden');
    running = false;
    clearInterval(timer);
    UI.refreshMenu && UI.refreshMenu();
  }

  $('btnSpin').addEventListener('click', () => {
    A.unlock();
    startSpin(!ST.wheelInfo(ST.dateKey()).free);
  });
  $('btnWheelClose').addEventListener('click', close);
  $('wheelOverlay').addEventListener('click', (e) => { if (e.target === $('wheelOverlay')) close(); });

  return { open, close, isOpen: () => running };
})();
