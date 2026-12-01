// Brain Jam — головоломка «выведи машину из затора». Ванильный canvas, без зависимостей.
(() => {
  const N = 6, EXIT_ROW = 2;
  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d');
  const el = (id) => document.getElementById(id);

  // палитра взята с иконки игры
  const BODY = ['#e8342a', '#ffc61e', '#2e86de', '#5fbf3a', '#f0932b', '#8e6fe0', '#26c6c6', '#e05a8e'];
  const INK = '#2b2118';
  const SAVE = 'brainjam';

  let li = 0;              // индекс уровня кампании
  let mode = 'campaign';   // 'campaign' | 'daily'
  let level = null;        // { par, cars }
  let cars = [];
  let moveCount = 0;
  let startedAt = 0;
  let drag = null;
  let won = false;
  let hintCar = -1;
  let shake = 0;           // отдача при упоре в соседа
  let confetti = [];       // частицы победы: {x,y,vx,vy,c,r,a}
  let cell = 90, pad = 16;
  let liveKcal = 0;        // калории, накопленные на текущем уровне
  let focus = 1;           // множитель концентрации: растёт, пока игрок думает
  let lastMoveAt = 0;
  let lastTick = 0;
  let hintUsed = false;
  let splashUp = true;     // пока висит заставка, мозг не считаем
  let levelSeed = 0;       // от него зависит, какие машины выпадут на уровне
  let history = [];        // стек ходов для отмены: {i, from}
  let freeHint = true;     // первая подсказка на уровне идёт без рекламы

  // --- сохранёнка ---------------------------------------------------------

  // Номер дня по локальной полуночи: Date.UTC от локальных Y/M/D даёт стабильное
  // число, которое растёт ровно в 00:00 по часам игрока.
  function dayIndex() {
    const d = new Date();
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  }
  const msToTomorrow = () => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d;
  };

  function loadSave() {
    let s = {};
    try { s = JSON.parse(Portal.storage.getItem(SAVE)) || {}; } catch (e) { s = {}; }
    if (s.day !== dayIndex()) { s.day = dayIndex(); s.kcal = 0; s.dailyDone = false; }
    s.level = s.level || 0;
    return s;
  }
  // Читаем сохранёнку не сразу, а после инициализации SDK: до неё хранилище портала
  // ещё не поднято, и прогресс залогиненного игрока не подхватился бы.
  let save = { level: 0 };
  const persist = () => Portal.storage.setItem(SAVE, JSON.stringify(save));

  // --- звук (генерим тоном, без файлов) -----------------------------------

  let actx = null;
  let muted = false;            // портал требует глушить звук на время ролика
  let soundOn = true;           // выключатель игрока, поднимается из сохранёнки ниже
  let portalMuted = false;      // кнопка звука самого портала, она главнее нашей
  function beep(freq, dur = 0.07, type = 'square', vol = 0.05) {
    if (muted || portalMuted || !soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.value = vol;
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.connect(g); g.connect(actx.destination);
      o.start(); o.stop(actx.currentTime + dur);
    } catch (e) { /* звук не критичен */ }
  }
  const fanfare = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 0.16, 'triangle', 0.06), i * 90));
  // короткая отдача в палец: на телефоне это половина ощущения от игры
  const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

  // Музыка генерится кодом: ноль килобайт ассетов и никаких лицензий.
  // Пентатоника выбрана намеренно - в ней ноты не могут сфальшивить друг к другу,
  // поэтому спокойная петля не приедается и не мешает думать.
  const PENTA = [261.63, 293.66, 329.63, 392.00, 440.00];
  // Четыре фразы по 8 шагов; null - пауза, без них петля звучит как заводской гудок.
  const PHRASES = [
    [0, 2, 4, null, 3, 2, null, 1],
    [4, 3, 2, null, 1, 2, 3, null],
    [0, null, 1, 3, 4, null, 3, 2],
    [2, 4, null, 3, 1, null, 0, 2],
  ];
  // Смещение по ступеням: даёт ощущение смены аккорда, оставаясь в пентатонике.
  const SHIFTS = [0, 0, 2, 1, 0, 3, 2, 1];
  let mStep = 0, mPhrase = 0, mBar = 0, mTimer = null;

  const noteAt = (deg) => {
    const i = deg % PENTA.length;
    const oct = Math.floor(deg / PENTA.length);
    return PENTA[i] * Math.pow(2, oct);
  };

  function musicNote() {
    const phrase = PHRASES[mPhrase];
    const s = phrase[mStep];
    const shift = SHIFTS[mBar % SHIFTS.length];

    if (s !== null) {
      const soft = mStep % 2 ? 0.018 : 0.026;                      // слабая доля тише
      beep(noteAt(s + shift + 5), 0.55, 'sine', soft);             // мелодия октавой выше
    }
    if (mStep === 0) beep(noteAt(shift), 1.1, 'triangle', 0.022);  // бас на начало такта
    if (mStep === 4) beep(noteAt(shift + 2), 0.9, 'triangle', 0.016);
    if (mStep % 2 === 0) beep(7200, 0.015, 'square', 0.006);       // тихий тик вместо ударных

    mStep++;
    if (mStep >= phrase.length) {                                  // такт кончился
      mStep = 0; mBar++;
      // фразу меняем не подряд, иначе слышен цикл
      mPhrase = (mPhrase + (mBar % 3 === 0 ? 2 : 1)) % PHRASES.length;
    }
  }
  const musicStart = () => { if (!mTimer) { musicNote(); mTimer = setInterval(musicNote, 415); } };
  const musicStop = () => { clearInterval(mTimer); mTimer = null; };

  // --- модель -------------------------------------------------------------

  // Машина упакована в число: ((x*6+y)*2+(len-2))*2+h
  const unpack = (code) => ({
    h: (code & 1) === 1,
    len: ((code >> 1) & 1) + 2,
    y: (code >> 2) % 6,
    x: Math.floor((code >> 2) / 6),
  });

  function grid(skip = -1) {
    const g = new Int8Array(N * N).fill(-1);
    cars.forEach((c, i) => {
      if (i === skip) return;
      for (let k = 0; k < c.len; k++) {
        const x = c.h ? c.x + k : c.x, y = c.h ? c.y : c.y + k;
        if (x < N && y < N) g[y * N + x] = i;
      }
    });
    return g;
  }

  function freeRange(i) {
    const c = cars[i], g = grid(i);
    const at = (d) => (c.h ? g[c.y * N + d] : g[d * N + c.x]);
    let lo = c.h ? c.x : c.y, hi = lo;
    while (lo - 1 >= 0 && at(lo - 1) === -1) lo--;
    while (hi + c.len < N && at(hi + c.len) === -1) hi++;
    return [lo, hi];
  }

  const escaped = () => cars[0].x + cars[0].len >= N;

  // --- солвер для подсказки ----------------------------------------------

  const key = (cs) => cs.map((c) => (c.h ? c.x : c.y)).join(',');

  function rangeIn(st, i) {
    const g = new Int8Array(N * N).fill(-1);
    st.forEach((c, j) => {
      if (j === i) return;
      for (let k = 0; k < c.len; k++) {
        const x = c.h ? c.x + k : c.x, y = c.h ? c.y : c.y + k;
        if (x < N && y < N) g[y * N + x] = j;
      }
    });
    const c = st[i];
    const at = (d) => (c.h ? g[c.y * N + d] : g[d * N + c.x]);
    let lo = c.h ? c.x : c.y, hi = lo;
    while (lo - 1 >= 0 && at(lo - 1) === -1) lo--;
    while (hi + c.len < N && at(hi + c.len) === -1) hi++;
    return [lo, hi];
  }

  function nextBestMove() {
    const start = cars.map((c) => ({ x: c.x, y: c.y, len: c.len, h: c.h }));
    if (start[0].x + start[0].len >= N) return null;
    const seen = new Map([[key(start), null]]);
    let frontier = [start], depth = 0;
    while (frontier.length && depth++ < 60) {
      const next = [];
      for (const st of frontier) {
        const firstMove = seen.get(key(st));
        for (let i = 0; i < st.length; i++) {
          const [lo, hi] = rangeIn(st, i);
          const cur = st[i].h ? st[i].x : st[i].y;
          for (let p = lo; p <= hi; p++) {
            if (p === cur) continue;
            const cand = st.map((c, j) => (j === i ? { ...c, [c.h ? 'x' : 'y']: p } : c));
            const k = key(cand);
            if (seen.has(k)) continue;
            const fm = firstMove || { i, pos: p };
            if (cand[0].x + cand[0].len >= N) return fm;
            seen.set(k, fm);
            next.push(cand);
          }
        }
      }
      frontier = next;
    }
    return null;
  }

  // --- калории мозга ------------------------------------------------------

  // Мозг съедает ~20% калорий тела, около 0.35 ккал в минуту. Считаем честно
  // от времени решения, плюс капля за каждый ход — это и есть вся «наука».
  // Мозг жжёт калории, когда ДУМАЕТ, а не когда возит машинки. Поэтому счётчик
  // капает в реальном времени, а множитель концентрации растёт, пока игрок
  // смотрит на поле и не ходит. Отошёл от игры - начисление замирает, иначе
  // калории фармились бы просто открытой вкладкой.
  const TIMES_SIGN = '\u00d7';
  const IDLE_STOP = 90000;   // столько бездействия считаем «отошёл от игры»
  const FOCUS_MAX = 3;
  const FOCUS_RAMP = 9000;   // за столько раздумий множитель дорастает до потолка
  const MOVE_KCAL = 0.02;    // за сам ход тоже капает

  // сложный уровень = выше базовая ставка; par берём как меру сложности
  const levelRate = () => 0.30 + Math.min(0.30, (level ? level.par : 8) * 0.012);

  function tickBrain(now) {
    if (splashUp || won || !level) { lastTick = now; return; }
    const dt = Math.min(250, now - lastTick);   // вкладку сворачивали - не начисляем разом
    lastTick = now;
    const idle = now - lastMoveAt;
    if (idle > IDLE_STOP) { focus = 1; return; }
    focus = Math.min(FOCUS_MAX, 1 + idle / FOCUS_RAMP);
    liveKcal += levelRate() * (dt / 60000) * focus;
  }

  const COMPARISONS = [
    [0.15, 'That is about one deep sigh. Baby steps.'],
    [0.3, 'Roughly 40 blinks worth of energy.'],
    [0.5, 'Same as standing up. Twice.'],
    [0.8, 'About 4 seconds of actual jogging.'],
    [1.2, 'You just out-thought a small nap.'],
    [2, 'Nearly one hundredth of a donut. Nearly.'],
    [99, 'Certified brain workout. Have a snack.'],
  ];
  const comparisonFor = (k) => (COMPARISONS.find((c) => k <= c[0]) || COMPARISONS[6])[1];

  // --- уровни -------------------------------------------------------------

  function start(lv, kind) {
    mode = kind;
    level = lv;
    cars = lv.cars.map((code, idx) => {
      const c = unpack(code);
      return { ...c, vx: c.x, vy: c.y, color: idx === 0 ? BODY[0] : BODY[1 + (idx % (BODY.length - 1))] };
    });
    moveCount = 0; won = false; hintCar = -1; drag = null; shake = 0;
    liveKcal = 0; focus = 1; hintUsed = false; history = []; confetti = [];
    freeHint = true;           // одна подсказка на уровень всегда бесплатная
    if (typeof paintHint === 'function') paintHint();
    levelSeed = kind === 'daily' ? dayIndex() : li;
    startedAt = lastMoveAt = lastTick = Date.now();
    el('win').classList.remove('show');
    el('undo').disabled = true;
    refreshMoves();
    // подпись в span.lbl - на узком экране она прячется, остаётся только номер
    el('modechip').innerHTML = kind === 'daily'
      ? '<span class="lbl">Daily </span><b>#' + (dayIndex() % 1000) + '</b>'
      : '<span class="lbl">Level </span><b>' + (li + 1) + '</b>';
    refreshKcal();
    resize();
  }

  const loadCampaign = (i) => {
    li = Math.max(0, Math.min(CAMPAIGN.length - 1, i));
    save.level = li; persist();
    start(CAMPAIGN[li], 'campaign');
  };
  const loadDaily = () => start(DAILY_POOL[dayIndex() % DAILY_POOL.length], 'daily');

  function maybeTip() {
    if (save.tipSeen || splashUp || won || focus < 1.6) return;
    save.tipSeen = true; persist();
    const t = el('tip');
    t.textContent = 'You are thinking, so calories now count ' + TIMES_SIGN + '2';
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3600);
  }

  // Показываем, во сколько ходов уложился бы идеальный игрок: без этого числа
  // непонятно, хорош твой результат или так себе.
  const refreshMoves = () => {
    el('moves').textContent = moveCount;
    el('par').textContent = level ? ' / ' + level.par : '';
    const chip = el('moveschip');
    chip.classList.toggle('over', !!level && moveCount > level.par);
    chip.classList.toggle('par', !!level && moveCount <= level.par);
  };

  const refreshKcal = () => {
    el('kcal').textContent = (save.kcal + liveKcal).toFixed(2);
    maybeTip();
    el('focus').textContent = '\u00d7' + focus.toFixed(1);
    el('kcalchip').classList.toggle('hot', focus >= 2);
  };

  // Праздник рисуем теми же средствами, что и поле: горсть цветных лоскутов,
  // которые разлетаются из центра и падают. Ни одной новой зависимости.
  function spawnConfetti() {
    const size = cv.width / (window.devicePixelRatio || 1);
    confetti = [];
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 5;
      confetti.push({
        x: size / 2, y: size / 2,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 3,
        c: BODY[1 + Math.floor(Math.random() * (BODY.length - 1))],
        r: Math.random() * Math.PI, w: 4 + Math.random() * 5, a: 1,
      });
    }
  }

  function drawConfetti(size) {
    if (!confetti.length) return;
    for (const p of confetti) {
      p.x += p.vx; p.y += p.vy;
      p.vy += 0.22;                 // притяжение
      p.vx *= 0.99;
      p.r += 0.12;
      p.a -= 0.011;
      if (p.a <= 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.a);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2);
      ctx.restore();
    }
    confetti = confetti.filter((p) => p.a > 0 && p.y < size + 40);
  }

  const untilTomorrow = () => {
    const mins = Math.round(msToTomorrow() / 60000);
    const h = Math.floor(mins / 60);
    return h ? h + 'h ' + (mins % 60) + 'm' : mins + 'm';
  };

  function win() {
    won = true;
    const secs = (Date.now() - startedAt) / 1000;
    const perfect = moveCount <= level.par;
    const think = liveKcal;                       // накапало за раздумья
    const moved = MOVE_KCAL * moveCount;
    const mult = (perfect ? 1.5 : 1) * (hintUsed ? 0.6 : 1);
    const k = Math.round((think + moved) * mult * 100) / 100;
    save.kcal = Math.round((save.kcal + k) * 100) / 100;
    liveKcal = 0; focus = 1;                      // счёт уровня закрыт, чип больше не тикает
    buzz([0, 30, 40, 60]);
    spawnConfetti();
    const solved = Object.keys(save.best || {}).filter((k) => k[0] === 'c').length;
    Portal.progress(Math.round(solved / CAMPAIGN.length * 100));
    const key = mode === 'daily' ? 'd' + dayIndex() : 'c' + li;
    save.best = save.best || {};
    const prevBest = save.best[key];
    const hadBest = prevBest !== undefined;                 // ноль ходов - тоже результат
    const isRecord = !hadBest || moveCount < prevBest;
    if (isRecord) save.best[key] = moveCount;
    if (mode === 'daily') {
      save.dailyDone = true; el('daily').classList.add('done');
      const d = dayIndex();
      save.streak = save.lastDaily === d - 1 ? (save.streak || 0) + 1 : 1;   // серия дней
      save.lastDaily = d;
    }
    persist();
    refreshKcal();
    fanfare();
    Portal.gameplayStop();   // открылся экран победы - активная игра прервалась
    Portal.happytime();      // момент радости, портал по нему подбирает время рекламы

    el('wintitle').textContent = moveCount <= level.par ? 'Perfect!' : 'Escaped!';
    el('winsub').textContent = moveCount + ' moves · par ' + level.par + ' · ' + Math.round(secs) + 's';
    el('winkcal').textContent = k.toFixed(2) + ' kcal burned';
    const bestLine = isRecord
      ? (hadBest ? 'New personal best, was ' + prevBest + ' moves' : 'Your first run on this one')
      : 'Your best here: ' + prevBest + ' moves';
    const streakLine = mode === 'daily' && save.streak > 1
      ? '  \u00b7  ' + save.streak + ' days in a row' : '';
    const nextLine = mode === 'daily' ? '  \u00b7  next puzzle in ' + untilTomorrow() : '';
    el('winbest').textContent = bestLine + streakLine + nextLine;
    el('winbreak').textContent = think.toFixed(2) + ' for thinking + ' + moved.toFixed(2) + ' for moves'
      + (perfect ? '  \u00d71.5 perfect' : '') + (hintUsed ? '  \u00d70.6 hint' : '');
    el('wincmp').textContent = comparisonFor(k);
    el('next').textContent = mode === 'daily' ? 'Back to levels'
      : (li + 1 < CAMPAIGN.length ? 'Next level →' : 'Play again');
    setTimeout(() => el('win').classList.add('show'), 620); // сначала машина уезжает
  }

  // --- отрисовка ----------------------------------------------------------

  function resize() {
    const size = Math.max(240, Math.min(540, window.innerWidth - 20, window.innerHeight - 200));
    const dpr = window.devicePixelRatio || 1;
    cv.style.width = cv.style.height = size + 'px';
    cv.width = cv.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pad = Math.round(size * 0.035);
    cell = (size - pad * 2) / N;
  }

  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };

  function drawCar(c, i) {
    const w = (c.h ? c.len : 1) * cell, h = (c.h ? 1 : c.len) * cell;
    const m = cell * 0.09;                       // отступ от границ клетки
    const x = pad + c.vx * cell + m, y = pad + c.vy * cell + m;
    const bw = w - m * 2, bh = h - m * 2;
    const r = Math.min(bw, bh) * 0.32;
    const lift = i === hintCar ? Math.sin(Date.now() / 120) * 2 : 0;

    // если есть спрайт-лист — рисуем картинкой, иначе кодом (ниже)
    const sp = Sprites.pick(i, c.len, levelSeed);
    if (sp) {
      // Генератор картинок не держит точные 2:1 и 3:1, поэтому вписываем по
      // пропорции, а потом дотягиваем до клетки — но не больше чем в 1.4 раза,
      // иначе машина выглядит раздутой.
      const slotW = c.h ? bw : bh, slotH = c.h ? bh : bw;
      const k = Math.min(slotW / sp.w, slotH / sp.h);
      const STRETCH = 1.4;
      const dw = Math.min(slotW * 0.99, sp.w * k * STRETCH);
      const dh = Math.min(slotH * 0.96, sp.h * k * STRETCH);
      const vw = c.h ? dw : dh, vh = c.h ? dh : dw;   // размеры на экране после поворота

      ctx.fillStyle = 'rgba(0,0,0,.2)';               // тень строго под машиной
      rr(x + bw / 2 - vw / 2 + 3, y + bh / 2 - vh / 2 + 5 + lift, vw, vh, Math.min(vw, vh) * 0.3);
      ctx.fill();

      ctx.save();
      ctx.translate(x + bw / 2, y + bh / 2 + lift);
      if (!c.h) ctx.rotate(Math.PI / 2);              // спрайты нарисованы горизонтально
      ctx.drawImage(sp.canvas, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
      return;
    }

    // тень
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    rr(x + 3, y + 5 + lift, bw, bh, r); ctx.fill();

    // кузов с обводкой
    ctx.fillStyle = c.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(3, cell * 0.06);
    rr(x, y + lift, bw, bh, r);
    ctx.fill(); ctx.stroke();

    // колёса
    ctx.fillStyle = '#31353d';
    const ww = c.h ? bw * 0.17 : bw * 0.34, wh = c.h ? bh * 0.34 : bh * 0.17;
    const pairs = c.h
      ? [[x + bw * 0.14, y - wh * 0.28], [x + bw * 0.69, y - wh * 0.28],
         [x + bw * 0.14, y + bh - wh * 0.72], [x + bw * 0.69, y + bh - wh * 0.72]]
      : [[x - ww * 0.28, y + bh * 0.14], [x - ww * 0.28, y + bh * 0.69],
         [x + bw - ww * 0.72, y + bh * 0.14], [x + bw - ww * 0.72, y + bh * 0.69]];
    pairs.forEach((p) => { rr(p[0], p[1] + lift, ww, wh, 4); ctx.fill(); });

    // стекло
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    const gx = c.h ? x + bw * 0.52 : x + bw * 0.16, gy = c.h ? y + bh * 0.16 : y + bh * 0.52;
    rr(gx, gy + lift, c.h ? bw * 0.32 : bw * 0.68, c.h ? bh * 0.68 : bh * 0.32, r * 0.5);
    ctx.fill();

    // блик по верху
    ctx.fillStyle = 'rgba(255,255,255,.3)';
    rr(x + bw * 0.1, y + bh * 0.08 + lift, bw * 0.8, bh * 0.12, 6); ctx.fill();

    // герой: мозг в очках за рулём + фары спереди
    if (i === 0) {
      const cx = x + bw * 0.31, cy = y + bh * 0.5 + lift, rad = Math.min(bw, bh) * 0.29;
      ctx.fillStyle = '#ffb3c7'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, cell * 0.035);
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // извилины, чтобы читался мозг, а не просто кружок
      ctx.strokeStyle = '#e2809b'; ctx.lineWidth = Math.max(1.4, cell * 0.02);
      ctx.beginPath(); ctx.arc(cx - rad * 0.38, cy - rad * 0.32, rad * 0.34, 0.15 * Math.PI, 1.25 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + rad * 0.36, cy + rad * 0.18, rad * 0.32, 1.0 * Math.PI, 2.1 * Math.PI); ctx.stroke();

      // очки: две линзы с перемычкой
      ctx.fillStyle = INK;
      const gw = rad * 0.66, gh = rad * 0.44, gy2 = cy - rad * 0.26;
      rr(cx - rad * 0.95, gy2, gw, gh, gh * 0.42); ctx.fill();
      rr(cx + rad * 0.29, gy2, gw, gh, gh * 0.42); ctx.fill();
      ctx.fillRect(cx - rad * 0.29, gy2 + gh * 0.34, rad * 0.58, gh * 0.22);

      // улыбка
      ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.4, cell * 0.022);
      ctx.beginPath(); ctx.arc(cx, cy + rad * 0.3, rad * 0.36, 0.16 * Math.PI, 0.84 * Math.PI); ctx.stroke();

      ctx.fillStyle = '#ffe08a';                            // фары
      const hx = x + bw - cell * 0.12;
      ctx.beginPath(); ctx.arc(hx, y + bh * 0.28 + lift, cell * 0.07, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(hx, y + bh * 0.72 + lift, cell * 0.07, 0, Math.PI * 2); ctx.fill();
    }
  }

  let uiAt = 0;
  function draw() {
    const now = Date.now();
    tickBrain(now);
    if (now - uiAt > 120) { uiAt = now; refreshKcal(); }   // чип обновляем реже кадров
    const size = cv.width / (window.devicePixelRatio || 1);
    ctx.save();
    if (shake > 0) { ctx.translate(Math.sin(Date.now() / 18) * shake, 0); shake *= 0.85; }

    // асфальт
    ctx.fillStyle = '#585e69';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#4b515b';
    ctx.fillRect(pad * 0.4, pad * 0.4, size - pad * 0.8, size - pad * 0.8);

    // разметка
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = 2; ctx.setLineDash([9, 9]);
    for (let i = 1; i < N; i++) {
      ctx.beginPath(); ctx.moveTo(pad + i * cell, pad); ctx.lineTo(pad + i * cell, pad + N * cell); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pad, pad + i * cell); ctx.lineTo(pad + N * cell, pad + i * cell); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3;
    ctx.strokeRect(pad, pad, N * cell, N * cell);

    // выход: жёлто-чёрная полоса и стрелка
    const ey = pad + EXIT_ROW * cell;
    ctx.fillStyle = '#ffc61e';
    ctx.fillRect(pad + N * cell - 2, ey + 4, size - (pad + N * cell) + 2, cell - 8);
    ctx.fillStyle = INK;
    for (let s = 0; s < cell - 8; s += 12) {
      ctx.fillRect(pad + N * cell - 2, ey + 4 + s, size - (pad + N * cell) + 2, 5);
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(size - pad * 0.5, ey + cell / 2);
    ctx.lineTo(size - pad * 1.1, ey + cell * 0.32);
    ctx.lineTo(size - pad * 1.1, ey + cell * 0.68);
    ctx.closePath(); ctx.fill();

    // машины: герой рисуется последним, чтобы уезжал поверх остальных
    cars.forEach((c, i) => {
      if (!drag || drag.i !== i) {
        c.vx += (c.x - c.vx) * 0.35;
        c.vy += (c.y - c.vy) * 0.35;
      }
      if (i > 0) drawCar(c, i);
    });
    if (cars[0]) drawCar(cars[0], 0);   // уровень приезжает после SDK: до него машин ещё нет
    drawConfetti(size);

    ctx.restore();
    requestAnimationFrame(draw);
  }

  // --- ввод ---------------------------------------------------------------

  const toCell = (e) => {
    const r = cv.getBoundingClientRect();
    return { cx: (e.clientX - r.left - pad) / cell, cy: (e.clientY - r.top - pad) / cell };
  };

  cv.addEventListener('pointerdown', (e) => {
    if (won) return;
    const p = toCell(e);
    const gx = Math.floor(p.cx), gy = Math.floor(p.cy);
    if (gx < 0 || gy < 0 || gx >= N || gy >= N) return;
    const i = grid()[gy * N + gx];
    if (i < 0) return;
    hintCar = -1;
    const c = cars[i];
    drag = { i, grab: c.h ? p.cx - c.x : p.cy - c.y, from: c.h ? c.x : c.y, blocked: false };
    beep(320, 0.04, 'sine', 0.03);
    cv.setPointerCapture(e.pointerId);
  });

  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const c = cars[drag.i];
    const p = toCell(e);
    const [lo, hi] = freeRange(drag.i);
    const raw = (c.h ? p.cx : p.cy) - drag.grab;
    const pos = Math.max(lo, Math.min(hi, raw));
    // упёрлись в соседа — коротко тряхнём поле, один раз за перетаскивание
    if (!drag.blocked && (raw < lo - 0.35 || raw > hi + 0.35)) {
      drag.blocked = true; shake = 4; beep(120, 0.05, 'square', 0.03); buzz(18);
    }
    if (c.h) { c.vx = pos; c.x = Math.round(pos); }
    else { c.vy = pos; c.y = Math.round(pos); }
  });

  function endDrag() {
    if (!drag) return;
    const c = cars[drag.i];
    const now = c.h ? c.x : c.y;
    if (now !== drag.from) {
      moveCount++;
      refreshMoves();
      lastMoveAt = Date.now();   // подумал и сходил - концентрация копится заново
      history.push({ i: drag.i, from: drag.from });
      el('undo').disabled = false;
      el('moves').textContent = moveCount;
      beep(440, 0.05, 'sine', 0.035);
    }
    if (c.h) c.vx = c.x; else c.vy = c.y;
    drag = null;
    if (!won && escaped()) { cars[0].x = N + 2; win(); }   // уезжает за край
  }
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);

  // --- кнопки -------------------------------------------------------------

  // на время ролика глушим звук и роняем перетаскивание, после - возвращаем игру
  const pause = () => { muted = true; drag = null; musicStop(); Portal.gameplayStop(); };
  const resume = () => { muted = false; if (soundOn) musicStart(); Portal.gameplayStart(); };

  el('restart').onclick = () => (mode === 'daily' ? loadDaily() : loadCampaign(li));
  el('hint').onclick = () => {
    if (won) return;
    const mv = nextBestMove();
    if (!mv) return;
    const show = () => {
      hintUsed = true;           // за игрока подумали - итог уровня режется
      hintCar = mv.i;
      beep(880, 0.08, 'triangle', 0.04);
      setTimeout(() => { if (hintCar === mv.i) hintCar = -1; }, 2400);
    };
    // Первая подсказка на уровне - бесплатно: игрок должен понять, зачем кнопка,
    // до того как ему предложат ролик. Дальше подсказка идёт за rewarded, а если
    // реклама не показалась (адблок, unfilled, локалка) - всё равно отдаём.
    if (freeHint) { freeHint = false; paintHint(); show(); return; }
    Portal.rewarded(pause, () => { resume(); show(); });
  };
  el('daily').onclick = () => loadDaily();

  // Карта уровней: без неё прогресс невидим - игрок не понимает, сколько прошёл
  // и куда движется. Заперть уровни не стали: на портале это лишний барьер.
  function openLevels() {
    const grid = el('levelsgrid');
    grid.innerHTML = '';
    const best = save.best || {};
    let done = 0;
    CAMPAIGN.forEach((lv, i) => {
      const b = best['c' + i];
      if (b !== undefined) done++;
      const btn = document.createElement('button');
      btn.className = 'lvbtn' + (b !== undefined ? ' done' : '') + (i === li ? ' current' : '');
      btn.innerHTML = (i + 1) + '<small>' + (b !== undefined ? b + '/' + lv.par : 'par ' + lv.par) + '</small>';
      btn.onclick = () => { closeLevels(); loadCampaign(i); };
      grid.appendChild(btn);
    });
    el('levelsprogress').textContent = done + ' of ' + CAMPAIGN.length + ' solved';
    el('levels').classList.add('show');
    Portal.gameplayStop();
  }
  const closeLevels = () => { el('levels').classList.remove('show'); Portal.gameplayStart(); };

  el('modechip').onclick = openLevels;
  el('levelsclose').onclick = closeLevels;

  // Отмена хода. Калории за раздумья НЕ возвращаем: мозг-то уже поработал,
  // а вот ход из счётчика убираем - иначе отменять невыгодно и кнопка мертва.
  el('undo').onclick = () => {
    if (won || !history.length) return;
    const h = history.pop();
    const c = cars[h.i];
    if (c.h) { c.x = c.vx = h.from; } else { c.y = c.vy = h.from; }
    moveCount = Math.max(0, moveCount - 1);
    refreshMoves();
    hintCar = -1;
    el('undo').disabled = !history.length;
    beep(300, 0.05, 'sine', 0.035);
  };

  const paintSound = () => { el('sound').classList.toggle('muted', !soundOn); };
  const paintHint = () => el('hint').classList.toggle('rewarded', Portal.ready() && !freeHint);
  el('sound').onclick = () => {
    soundOn = !soundOn;
    save.sound = soundOn; persist();
    paintSound();
    if (soundOn) { musicStart(); beep(660, 0.06, 'triangle', 0.04); } else musicStop();
  };

  // стартовый экран: первый тап заодно разблокирует звук в мобильных браузерах
  const closeSplash = () => {
    const sp = el('splash');
    sp.classList.add('hide');
    setTimeout(() => { sp.style.display = 'none'; }, 260);
    splashUp = false;
    lastMoveAt = lastTick = Date.now();
    if (soundOn) musicStart();
    resize();
  };
  // Старт игры идёт через Portal.preroll: у агрегаторов (GameDistribution) ролик перед
  // первой партией обязателен, у CrazyGames метод — заглушка и onEnd зовётся сразу.
  const startPlaying = (after) => {
    el('play').disabled = el('playdaily').disabled = true;   // пока крутится ролик — не кликать
    Portal.preroll(() => {}, () => {
      el('play').disabled = el('playdaily').disabled = false;
      closeSplash();
      after();
      Portal.gameplayStart();
    });
  };
  el('play').onclick = () => startPlaying(() => beep(660, 0.07, 'triangle', 0.04));
  el('playdaily').onclick = () => startPlaying(loadDaily);
  el('next').onclick = () => {
    const go = () => {
      if (mode === 'daily') loadCampaign(li);
      else loadCampaign(li + 1 < CAMPAIGN.length ? li + 1 : 0);
      resume();
    };
    Portal.midgame(pause, go);   // обёртка сама держит паузу в 3 минуты между роликами
  };
  el('share').onclick = async () => {
    const txt = 'Brain Jam ' + (mode === 'daily' ? 'Daily #' + (dayIndex() % 1000) : 'Level ' + (li + 1)) +
      ' · ' + moveCount + ' moves · brain burned ' + el('winkcal').textContent.replace(' kcal burned', ' kcal');
    try { await navigator.clipboard.writeText(txt); el('sharetext').textContent = 'Copied!'; }
    catch (e) { el('sharetext').textContent = txt; }
    setTimeout(() => { el('sharetext').textContent = 'Copy result'; }, 1800);
  };

  window.addEventListener('resize', resize);
  // Играть даём только когда готовы оба: и картинки, и сохранёнка из портала.
  let artReady = false, saveReady = false;
  function letPlay() {
    if (!artReady || !saveReady) return;
    el('loader').classList.add('done');
    el('play').disabled = false;
    el('playtext').textContent = 'PLAY';
    el('play').insertAdjacentHTML('afterbegin', '<svg class="ic" aria-hidden="true"><use href="#i-play"/></svg>');
    el('playdaily').disabled = false;
  }

  // заставка работает как loading screen портала
  Portal.loadingStart();
  Sprites.load((s) => {
    console.log('[BrainJam] спрайты:', JSON.stringify(s));
    artReady = true;
    letPlay();
    draw();                                   // первый кадр уже со спрайтами
  }, (done, total) => {
    el('loaderbar').style.width = Math.round(done / total * 100) + '%';
  });

  Portal.init().then((env) => {
    console.log('[BrainJam] портал:', env, '· реклама:', Portal.ready());
    save = loadSave();                        // хранилище портала уже поднято
    soundOn = save.sound !== false;
    paintSound();
    paintHint();
    if (save.dailyDone) el('daily').classList.add('done');
    Portal.onMuteChange((m) => { portalMuted = m; if (m) musicStop(); else if (soundOn) musicStart(); });
    Portal.loadingStop();
    saveReady = true;
    letPlay();
    loadCampaign(save.level || 0);
  });
  draw();
})();
