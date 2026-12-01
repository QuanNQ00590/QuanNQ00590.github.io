// Домашня планета: тут живуть твої Pals. Щасливі — гуляють, підстрибують і збирають монети навіть
// поки гру закрито; сумні — сплять (без покарань, лише повільніший дохід). Годування — зоряним желе.
window.SSHome = (function () {
  'use strict';

  const S = window.SSSlime;
  const SP = window.SSSpace;
  const ST = window.SSStore;
  const A = window.SSAudio;
  const UI = window.SSUI;
  const $ = (id) => document.getElementById(id);
  const tr = (k) => UI.tr(k);
  const TAU = Math.PI * 2;
  const SLEEPY = 30; // нижче — мешканці засинають

  let running = false;
  let now = 0;
  let last = 0;
  let W = 0;
  let H = 0;
  let dpr = 1;
  let residents = [];
  let jellies = [];   // желе, що падає з тарілки
  let fx = [];        // серця й іскри
  let info = { happy: 60, bank: 0, jelly: 0, cap: 1 };
  let timer = null;

  // ---------- сцена ----------
  function geom() {
    const R = Math.min(W * 0.42, (H - 90) / 1.6);
    return { R, cx: W / 2, cy: H - R * 0.55, r: R * 0.13 };
  }

  function makeResidents() {
    const list = ST.residents();
    residents = list.map((p, i) => ({
      c: p.c,
      a: p.a,
      star: p.star,
      ang: -1 + (2 * (i + 0.5)) / list.length + (Math.random() - 0.5) * 0.05,
      dir: Math.random() < 0.5 ? -1 : 1,
      speed: 0.05 + Math.random() * 0.06,
      pauseUntil: 0,
      jumpT: -10,
      heartT: -10,
      phase: Math.random(),
    }));
  }

  function layout() {
    const stage = $('homeStage');
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth;
    H = stage.clientHeight;
    const cv = $('homeCanvas');
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
  }

  function ufoPos() {
    return { x: W / 2 + Math.sin(now * 0.7) * W * 0.18, y: 40 + Math.sin(now * 2.2) * 5 };
  }

  function update(dt) {
    const awake = info.happy >= SLEEPY;
    for (const p of residents) {
      if (!awake) continue;
      if (now > p.pauseUntil) {
        p.ang += p.dir * p.speed * dt;
        if (Math.abs(p.ang) > 1.05) {
          p.ang = Math.sign(p.ang) * 1.05;
          p.dir *= -1;
        }
        // час від часу зупиняються, розвертаються або підстрибують — частіше, коли щасливіші
        if (Math.random() < dt * 0.25) p.pauseUntil = now + 0.6 + Math.random() * 1.6;
        if (Math.random() < dt * 0.15) p.dir *= -1;
      }
      if (now - p.jumpT > 0.5 && Math.random() < dt * (0.05 + info.happy / 400)) p.jumpT = now;
    }

    // желе падає до вибраного мешканця, той ловить — серця
    const g = geom();
    jellies = jellies.filter((j) => {
      const k = Math.min(1, (now - j.t0) / 0.9);
      const target = residentPos(j.target, g);
      j.x = j.x0 + (target.x - j.x0) * k;
      j.y = j.y0 + (target.y - g.r * 1.6 - j.y0) * (k * k);
      if (k >= 1) {
        j.target.jumpT = now;
        j.target.heartT = now;
        for (let i = 0; i < 6; i++) {
          fx.push({ kind: 'heart', x: target.x, y: target.y - g.r * 1.5, vx: (Math.random() - 0.5) * 60, vy: -50 - Math.random() * 60, life: 1.2 });
        }
        A.plop();
        return false;
      }
      return true;
    });

    fx = fx.filter((p) => (p.life -= dt) > 0);
    for (const p of fx) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'spark') p.vy += 200 * dt;
    }
  }

  function residentPos(p, g) {
    const jump = Math.max(0, Math.sin(Math.min(1, (now - p.jumpT) / 0.45) * Math.PI)) * g.r * 0.9;
    const d = g.R + jump;
    return { x: g.cx + Math.sin(p.ang) * d, y: g.cy - Math.cos(p.ang) * d, a: p.ang };
  }

  function heart(ctx, x, y, s, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ff6b9a';
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.35);
    ctx.bezierCurveTo(x - s, y - s * 0.35, x - s * 0.45, y - s, x, y - s * 0.45);
    ctx.bezierCurveTo(x + s * 0.45, y - s, x + s, y - s * 0.35, x, y + s * 0.35);
    ctx.fill();
    ctx.restore();
  }

  function jelly(ctx, x, y, s) {
    const g = ctx.createRadialGradient(x - s * 0.3, y - s * 0.4, s * 0.1, x, y, s * 1.2);
    g.addColorStop(0, 'rgba(255,220,250,0.95)');
    g.addColorStop(1, 'rgba(200,90,230,0.9)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - s, y + s * 0.6);
    ctx.quadraticCurveTo(x - s * 1.05, y - s * 0.9, x, y - s * 0.95);
    ctx.quadraticCurveTo(x + s * 1.05, y - s * 0.9, x + s, y + s * 0.6);
    ctx.closePath();
    ctx.fill();
    SP.star4(ctx, x - s * 0.35, y - s * 0.35, s * 0.28, 'rgba(255,255,255,0.9)');
  }

  function draw() {
    const ctx = $('homeCanvas').getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const g = geom();
    const happyK = info.happy / 100;

    // планета: чим щасливіші мешканці, тим тепліше золоте сяйво
    SP.drawPlanet(ctx, g.cx, g.cy, g.R, SP.themeStyle(ST.data.theme, 1), now, { done: happyK > 0.7 ? (happyK - 0.7) / 0.3 : 0, spin: 0 });

    const ufo = ufoPos();
    SP.drawUfo(ctx, ufo.x, ufo.y, Math.max(20, g.R * 0.13), now, jellies.length ? 0.8 : 0);

    const awake = info.happy >= SLEEPY;
    // дальні (по краях) малюємо першими
    const order = residents.slice().sort((a, b) => Math.abs(b.ang) - Math.abs(a.ang));
    for (const p of order) {
      const q = residentPos(p, g);
      const loved = now - p.heartT < 2;
      const mood = !awake && !loved ? 'sleep' : loved || now - p.jumpT < 0.5 ? 'joy' : info.happy > 70 ? 'happy' : 'neutral';
      ctx.save();
      ctx.translate(q.x, q.y);
      ctx.rotate(q.a);
      S.draw(ctx, 0, g.r * 0.12, g.r, p.c, { t: now, phase: p.phase, mood, acc: p.a, star: p.star, look: p.dir * 0.6 });
      ctx.restore();
      // «zZ» над сонями
      if (mood === 'sleep') {
        const k = (now * 0.5 + p.phase) % 1;
        ctx.save();
        ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8;
        ctx.fillStyle = '#cfd8ff';
        ctx.font = '700 ' + Math.round(g.r * (0.5 + k * 0.4)) + 'px Fredoka, sans-serif';
        ctx.fillText('z', q.x + g.r * 0.6 + k * g.r * 0.5, q.y - g.r * 1.7 - k * g.r * 1.2);
        ctx.restore();
      }
    }

    for (const j of jellies) jelly(ctx, j.x, j.y, g.r * 0.45);
    for (const p of fx) {
      if (p.kind === 'heart') heart(ctx, p.x, p.y, g.r * 0.35, Math.min(1, p.life));
      else {
        ctx.globalAlpha = Math.min(1, p.life);
        SP.star4(ctx, p.x, p.y, p.s, p.c);
        ctx.globalAlpha = 1;
      }
    }
  }

  // ---------- кнопки ----------
  function refresh() {
    info = ST.homeTick();
    $('happyFill').style.width = Math.round(info.happy) + '%';
    $('happyFill').classList.toggle('low', info.happy < SLEEPY);
    $('happyVal').textContent = Math.round(info.happy) + '%';
    $('jellyCount').textContent = info.jelly;
    const feed = $('btnFeed');
    if (info.jelly > 0) {
      feed.querySelector('.lbl').textContent = tr('feed');
      feed.classList.remove('buy');
      $('jellyCount').hidden = false;
    } else {
      feed.querySelector('.lbl').innerHTML = tr('buyJelly').replace('{p}', UI.COIN_SVG + ST.HOME.jellyPrice);
      feed.classList.add('buy');
      $('jellyCount').hidden = true;
    }
    feed.disabled = info.jelly <= 0 && ST.data.coins < ST.HOME.jellyPrice;
    $('bankVal').textContent = '+' + info.bank;
    $('btnCollect').disabled = info.bank < 1;
    $('btnCollect').classList.toggle('full', info.bank >= Math.floor(info.cap));
    $('homeTip').textContent = info.bank >= Math.floor(info.cap) ? tr('bankFull') : info.happy < SLEEPY ? tr('homeSleepy') : tr('homeTip');
  }

  function onFeed() {
    if (ST.data.home.jelly <= 0) {
      if (ST.buyJelly()) A.sparkle();
      refresh();
      return;
    }
    if (!ST.feedHome()) return;
    // хто зловить желе — найближчий до тарілки, хто зараз не ловить
    const g = geom();
    const ufo = ufoPos();
    let best = residents[0];
    let bestD = Infinity;
    for (const p of residents) {
      const q = residentPos(p, g);
      const d = Math.abs(q.x - ufo.x) + (jellies.some((j) => j.target === p) ? 1e4 : 0);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    jellies.push({ x0: ufo.x, y0: ufo.y + 12, x: ufo.x, y: ufo.y, t0: now, target: best });
    A.boing();
    refresh();
  }

  function onCollect() {
    const n = ST.collectHome();
    if (!n) return;
    const g = geom();
    for (let i = 0; i < 24; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      const v = 120 + Math.random() * 180;
      fx.push({ kind: 'spark', x: g.cx, y: g.cy - g.R, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, s: 3 + Math.random() * 4, c: Math.random() < 0.5 ? '#ffd54a' : '#fff3c4' });
    }
    A.cheer();
    UI.toast('+' + n);
    refresh();
  }

  function loop(ms) {
    if (!running) return;
    requestAnimationFrame(loop);
    now = ms / 1000;
    const dt = Math.min(0.05, now - last || 0);
    last = now;
    // розмір області міг змінитися після відкриття екрана (розкладка ще не встигла) або при повороті екрана
    const stage = $('homeStage');
    if (!W || !H || stage.clientWidth !== W || stage.clientHeight !== H) {
      layout();
      if (!W || !H) return;
    }
    update(dt);
    draw();
  }

  function open() {
    running = true;
    jellies = [];
    fx = [];
    layout();
    makeResidents();
    refresh();
    requestAnimationFrame((ms) => {
      last = ms / 1000;
      loop(ms);
    });
    clearInterval(timer);
    timer = setInterval(refresh, 5000);
  }

  function close() {
    running = false;
    clearInterval(timer);
  }

  $('btnFeed').addEventListener('click', () => { A.unlock(); onFeed(); });
  $('btnCollect').addEventListener('click', () => { A.unlock(); onCollect(); });
  $('btnHomeBack').addEventListener('click', () => { A.unlock(); UI.showScreen('menu'); });
  $('btnPlanetStyle').addEventListener('click', () => { A.unlock(); if (window.SSShop) window.SSShop.open(); });
  window.addEventListener('resize', () => { if (running) layout(); });

  return { open, close, refresh: () => running && refresh() };
})();
