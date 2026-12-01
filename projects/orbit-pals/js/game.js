(function () {
  'use strict';

  const L = window.SSLevels;
  const A = window.SSAudio;
  const S = window.SSSlime;
  const SP = window.SSSpace;
  const P = window.SSPlatform;
  const $ = (id) => document.getElementById(id);
  const TAU = Math.PI * 2;
  const CAP = 4;

  // ---------- i18n ----------
  const I18N = window.SSI18n;
  const tr = I18N.tr;

  // Навчальні рівні: фіксований розклад. steps — обов'язкові торкання з підказкою-пальцем,
  // tip — порада, що зникає після першого ходу.
  const TUTORIAL = {
    1: {
      tubes: [[3, 3, 3, 0], [0, 0, 0], [3]],
      steps: [{ tap: 0, text: 't1a' }, { tap: 1, text: 't1b' }, { tap: 2, text: 't1c' }, { tap: 0, text: 't1d' }],
      par: 2,
    },
    2: {
      tubes: [[1, 4, 1, 1], [4, 4, 4], [1]],
      steps: [{ tap: 0, text: 't2' }, { tap: 2, text: 't2' }],
      par: 3,
    },
    3: { tubes: [[0, 7, 7, 7], [7, 0, 0, 0], []], tip: 't3', par: 3 },
  };
  const TUTORIAL_COUNT = 3;

  // Домашні планети: з 15-го рівня через один (15, 17, 19…). Видів менше, ніж у звичайних рівнях
  // (від 5, +1 кожні 6 рівнів, до 8), бо саме правило вже додає складності.
  const HOMES_FROM = 15;
  const isHomesLevel = (n) => n >= HOMES_FROM && (n - HOMES_FROM) % 2 === 0;

  function levelData(n) {
    if (isHomesLevel(n)) {
      const colors = Math.min(8, 5 + Math.floor((n - HOMES_FROM) / 6));
      return L.generate(n - TUTORIAL_COUNT + 1, { group: true, homes: true, colors });
    }
    const t = TUTORIAL[n];
    if (t) {
      const colors = new Set();
      t.tubes.forEach((tube) => tube.forEach((c) => colors.add(c)));
      return { tubes: t.tubes.map((tube) => tube.slice()), colors: colors.size };
    }
    // після навчання — згенеровані рівні, починаючи з найпростіших
    return L.generate(n - TUTORIAL_COUNT + 1, { group: true });
  }
  I18N.apply();

  // ---------- збереження ----------
  const ST = window.SSStore;
  const store = ST.data;
  A.setMusicVolume(store.musicVol);
  A.setSfxVolume(store.sfxVol);

  // ---------- стан ----------
  const canvas = $('sky');
  const ctx = canvas.getContext('2d');
  let W = 0;
  let H = 0;
  let dpr = 1;
  let bg = null;
  let stars = [];
  let R = 40;          // радіус планети
  let r = 15;          // радіус істоти
  let areaTop = 0;
  let particles = [];
  let nextId = 1;
  let now = 0;
  let last = 0;
  let lastPlop = 0;

  // Планета: { tribe: [істота], x, y, tx, ty, style, spin, appearT0, doneAt, shakeT }
  // Істота: { c, id, phase, lift, liftTarget, fly, landed, rx, ry, ra }
  // tribe — зліва направо, «край» (звідки стрибають) праворуч.
  const state = {
    level: 1,
    colors: 0,
    planets: [],
    history: [],
    moves: 0,
    extraUsed: false,
    sel: -1,
    won: false,
    introUntil: 0,
    ufo: null,
    hint: null,
    outroT: null,
    tut: null,          // { steps, i } — керований навчальний рівень
    tip: null,          // ключ поради, що висить до першого ходу
    coachPending: false,
    lastFullToast: -10,
    lastRuleToast: -10,
    hover: -1,
    homes: null,
    par: null,          // еталон ходів для зірок
    parSearch: null,    // покроковий пошук еталону (по спробі на кадр)
    earned: 0,
  };
  let screen = 'loading';

  const top = (tribe) => tribe[tribe.length - 1];
  const isComplete = (tribe) => tribe.length === CAP && tribe.every((s) => s.c === tribe[0].c);
  // Стая «на місці»: зібрана, і (якщо в рівні є доми) саме на своїй планеті. p.home: колір-господар,
  // -1 — нейтральна планета домашнього рівня, undefined — звичайний рівень без домів
  const settled = (p) => isComplete(p.tribe) && (p.home === undefined || p.home === p.tribe[0].c);
  const levelSolved = () => state.planets.every((p) => (p.home === undefined ? !p.tribe.length || isComplete(p.tribe) : p.home >= 0 ? settled(p) : !p.tribe.length));
  const homesArr = () => (state.homes ? state.planets.map((p) => (p.home === undefined ? -1 : p.home)) : null);
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
  const easeOutBack = (p) => 1 + 2.4 * Math.pow(p - 1, 3) + 1.4 * Math.pow(p - 1, 2);

  function groupSize(tribe) {
    if (!tribe.length) return 0;
    const c = top(tribe).c;
    let n = 1;
    while (n < tribe.length && tribe[tribe.length - 1 - n].c === c) n++;
    return n;
  }

  function canMove(from, to) {
    const a = state.planets[from].tribe;
    const b = state.planets[to].tribe;
    if (from === to || !a.length || b.length >= CAP) return false;
    return !b.length || top(b).c === top(a).c;
  }

  function hasAnyMove() {
    for (let i = 0; i < state.planets.length; i++) {
      if (settled(state.planets[i])) continue;
      for (let j = 0; j < state.planets.length; j++) if (canMove(i, j)) return true;
    }
    return false;
  }

  const anyFlying = () => state.planets.some((p) => p.tribe.some((s) => s.fly));
  const busy = () => state.won || now < state.introUntil || state.outroT !== null;

  // ---------- рівень ----------
  // Домашня планета — у кольорі свого виду; нейтральна — сіра кам'яна
  function homeStyle(c) {
    const col = S.COLORS[c];
    const rgb = [1, 3, 5].map((k) => parseInt(col.body.slice(k, k + 2), 16)).join(',');
    return { light: col.light, base: col.body, dark: col.dark, glow: rgb, bands: true, ring: c % 3 === 0 ? col.light : undefined };
  }

  function newPlanet(i, appearT0, home) {
    let style = SP.themeStyle(store.theme, i + state.level);
    if (home >= 0) style = homeStyle(home);
    else if (home === -1) style = SP.STYLES[5];
    return {
      tribe: [],
      home,
      style,
      spin: i * 1.7,
      appearT0,
      doneAt: null,
      shakeT: -10,
    };
  }

  // daily — дата головоломки дня ('YYYY-MM-DD'); без неї — звичайний рівень n
  function startLevel(n, daily) {
    state.daily = daily || null;
    const lv = daily ? L.generateDaily(daily) : levelData(n);
    const tdef = daily ? null : TUTORIAL[n];
    state.homes = lv.homes || null;
    state.parKey = daily ? 'd' + daily : state.homes ? 'h' + n : n;
    state.starReveal = null;
    state.tut = tdef && tdef.steps ? { steps: tdef.steps, i: 0 } : null;
    state.tip = tdef && tdef.tip ? tdef.tip : null;
    // перший домашній рівень і недільна головоломка дня пояснюють нове правило
    if (state.homes && (n === HOMES_FROM || daily)) state.tip = 'tHomes';
    state.coachPending = !!(state.tut || state.tip);
    setCoach(null);
    state.level = n;
    state.colors = lv.colors;
    state.history = [];
    state.moves = 0;
    state.extraUsed = false;
    state.sel = -1;
    state.won = false;
    state.celebrated = false;
    state.hint = null;
    state.outroT = null;
    particles = [];
    $('winOverlay').classList.add('hidden');
    state.par = tdef ? tdef.par : ST.getPar(state.parKey) || null;
    state.parSearch = state.par ? null : L.bestSolveSteps(lv.tubes, CAP, { group: true, homes: state.homes }, 16, daily ? 7 : n);

    const t0 = now;
    state.planets = lv.tubes.map((tube, i) => {
      const p = newPlanet(i, t0 + i * 0.06, lv.homes ? lv.homes[i] : undefined);
      p.tribe = tube.map((c) => ({ c, id: nextId++, phase: Math.random(), lift: 0, liftTarget: 0 }));
      return p;
    });
    computeLayout(true);

    // Інтро: тарілка прилітає й розкидає істот по планетах у випадковому порядку
    const all = [];
    state.planets.forEach((p) => p.tribe.forEach((s) => all.push(s)));
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    const dropStart = t0 + 0.95;
    const stagger = Math.min(0.08, 1.5 / all.length);
    all.forEach((s, i) => {
      s.fly = { t0: dropStart + i * stagger, dur: 0.6, fromUfo: true, hidden: true };
    });
    const lastDrop = dropStart + (all.length - 1) * stagger;
    state.ufo = { t0: t0 + 0.4, dropFrom: dropStart - 0.05, leaveAt: lastDrop + 0.25 };
    state.introUntil = lastDrop + 0.6;
    setTimeout(() => A.ufo(), 400);

    updateHud();
    P.gameplayStart();
  }

  // ---------- навчання ----------
  // Підказка навчання стоїть у потоці під HUD, тож планети плавно з'їжджають, звільняючи їй місце
  function setCoach(text) {
    const el = $('coach');
    if (text) el.textContent = text;
    el.classList.toggle('show', !!text);
    if (state.planets.length) computeLayout(false);
  }

  function updateCoach() {
    if (state.tut && state.tut.i < state.tut.steps.length) setCoach(tr(state.tut.steps[state.tut.i].text));
    else if (state.tip) setCoach(tr(state.tip));
    else setCoach(null);
  }

  const tutStep = () => (state.tut && state.tut.i < state.tut.steps.length ? state.tut.steps[state.tut.i] : null);

  function skipIntro() {
    state.planets.forEach((p) => {
      p.appearT0 = Math.min(p.appearT0, now - 1);
      p.tribe.forEach((s) => { s.fly = null; });
    });
    state.introUntil = now;
    if (state.ufo) state.ufo.leaveAt = Math.min(state.ufo.leaveAt, now);
  }

  // ---------- розкладка ----------
  function computeLayout(snap) {
    const coach = $('coach');
    const hudB = coach.classList.contains('show') ? coach.getBoundingClientRect().bottom : $('hud').getBoundingClientRect().bottom;
    const barT = $('toolbar').getBoundingClientRect().top;
    areaTop = hudB + 4;
    const availH = Math.max(100, barT - areaTop - 4);
    const n = state.planets.length;

    let best = null;
    for (let cols = 2; cols <= 6; cols++) {
      const rows = Math.ceil(n / cols);
      if (rows * cols - n >= cols) continue;
      const cellW = W / cols;
      const cellH = availH / rows;
      const rr = Math.min(cellW * 0.25, cellH * 0.27, 95);
      if (!best || rr > best.R + 0.5) best = { cols, rows, cellW, cellH, R: rr };
    }
    R = best.R;
    r = R * 0.38;

    const { cols, rows, cellW, cellH } = best;
    state.planets.forEach((p, i) => {
      const row = Math.floor(i / cols);
      const col = i - row * cols;
      const inRow = row < rows - 1 ? cols : n - row * cols;
      const offsetX = ((cols - inRow) * cellW) / 2;
      // детермінований зсув, щоб планети не стояли рівною сіткою
      const jx = Math.sin(i * 12.9898 + state.level) * 0.06;
      const jy = Math.cos(i * 78.233 + state.level) * 0.05;
      p.tx = offsetX + cellW * (col + 0.5 + jx);
      p.ty = areaTop + cellH * (row + 0.5 + jy) + R * 0.55;
      if (snap || p.x === undefined) {
        p.x = p.tx;
        p.y = p.ty;
      }
    });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    if (!W || !H) return; // ще нема розміру — frame() повторить, щойно він з'явиться
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bg = SP.renderBackground(W, H, dpr);
    stars = SP.makeStars(W, H);
    initFloaters();
    if (state.planets.length) computeLayout(true);
  }

  function planetScale(p) {
    let s = easeOutBack(clamp01((now - p.appearT0) / 0.5));
    if (state.outroT !== null) s *= 1 - easeInOut(clamp01((now - state.outroT) / 0.4));
    return Math.max(0, s);
  }

  // купка центрується на верхівці планети: кут залежить від кількості істот
  const slotAngle = (k, n) => (k - (n - 1) / 2) * 0.64;

  function ufoPos(t) {
    const u = state.ufo;
    const hx = W / 2;
    const hy = areaTop + 34;
    const lt = t - u.t0;
    let x;
    let y;
    if (lt < 0.5) {
      const e = 1 - Math.pow(1 - clamp01(lt / 0.5), 3);
      x = hx - W * 0.4 * (1 - e);
      y = -60 + (hy + 60) * e;
    } else {
      // під час висадки тарілка гойдається вліво-вправо — істоти «розсипаються»
      x = hx + Math.sin((lt - 0.5) * 2.2) * W * 0.18;
      y = hy + Math.sin(lt * 5) * 4;
    }
    // відлітає вправо-вгору
    const lp = clamp01((t - u.leaveAt) / 0.6);
    x += lp * lp * W * 0.7;
    y -= lp * lp * (hy + 120);
    return { x, y };
  }

  // ---------- ходи ----------
  const snapshot = () => ({ tribes: state.planets.map((p) => p.tribe.slice()), moves: state.moves });

  function setSelection(pi) {
    state.sel = pi;
    state.planets.forEach((p, i) => {
      const from = i === pi ? p.tribe.length - groupSize(p.tribe) : Infinity;
      p.tribe.forEach((s, k) => { s.liftTarget = k >= from ? 1 : 0; });
    });
  }

  function onPlanet(pi) {
    // на керованих кроках навчання реагуємо лише на вказану планету
    const step = tutStep();
    if (step) {
      if (pi !== step.tap) return;
      state.tut.i++;
      // крок «підняти» не має завершитися скасуванням вибору — onPlanet нижче зробить потрібну дію
      setTimeout(updateCoach, 0);
    }
    const sel = state.sel;
    if (sel === -1) {
      if (pi === -1) return;
      const tribe = state.planets[pi].tribe;
      if (!tribe.length || settled(state.planets[pi])) {
        shake(pi);
        A.error();
        return;
      }
      setSelection(pi);
      A.pick();
      return;
    }
    if (pi === -1 || pi === sel) {
      setSelection(-1);
      A.drop();
      return;
    }
    if (canMove(sel, pi)) {
      move(sel, pi);
      return;
    }
    const tribe = state.planets[pi].tribe;
    // повна планета з тим самим видом з краю — гравець хотів туди, пояснюємо обмеження
    const selTribe = state.planets[sel].tribe;
    if (tribe.length >= CAP && !settled(state.planets[pi]) && top(tribe).c === top(selTribe).c) {
      shake(pi);
      A.error();
      if (now - state.lastFullToast > 3) {
        toast(tr('full'));
        state.lastFullToast = now;
      }
      return;
    }
    // на планеті є місце, але з краю чужий вид — сюди не можна: трусимо й пояснюємо правило, вибір лишаємо.
    // (Раніше вибір мовчки перемикався на цю планету, і здавалося, що хід «не спрацював».)
    if (tribe.length && tribe.length < CAP) {
      shake(pi);
      A.error();
      if (now - state.lastRuleToast > 3) {
        toast(tr('onlySame'));
        state.lastRuleToast = now;
      }
      return;
    }
    // повна планета — гравець, найпевніше, хоче брати звідти
    if (tribe.length && !settled(state.planets[pi])) {
      setSelection(pi);
      A.pick();
      return;
    }
    shake(pi);
    A.error();
  }

  function move(from, to) {
    const a = state.planets[from].tribe;
    const b = state.planets[to].tribe;
    const n = Math.min(groupSize(a), CAP - b.length);
    state.history.push(snapshot());
    const moved = a.splice(a.length - n, n);
    // першим стрибає крайній — він приземлиться найдалі
    moved.reverse().forEach((s, i) => {
      s.fly = { x0: s.rx, y0: s.ry, a0: s.ra, t0: now + i * 0.09, dur: 0.5 };
    });
    moved.reverse();
    b.push(...moved);
    state.planets[from].doneAt = null;
    setSelection(-1);
    moved.forEach((s) => { s.lift = 0; });
    state.moves++;
    state.hint = null;
    if (state.tip) {
      state.tip = null;
      updateCoach();
    }
    A.boing();

    if (levelSolved()) {
      state.won = true;
      P.gameplayStop();
    } else if (!hasAnyMove()) {
      setTimeout(() => toast(tr('stuck')), 700);
    }
    updateHud();
  }

  // Після зміни розкладу (скасування) — істоти, що змінили місце, перелітають
  function applyTribes(tribes) {
    const before = new Map();
    state.planets.forEach((p, pi) => p.tribe.forEach((s, k) => before.set(s.id, pi + ':' + k)));
    while (tribes.length < state.planets.length) tribes.push([]);
    state.planets.forEach((p, pi) => {
      p.tribe = tribes[pi];
      if (!settled(p)) p.doneAt = null;
    });
    state.planets.forEach((p, pi) => p.tribe.forEach((s, k) => {
      if (before.get(s.id) !== pi + ':' + k && s.rx !== undefined) {
        s.fly = { x0: s.rx, y0: s.ry, a0: s.ra, t0: now, dur: 0.4 };
      }
    }));
  }

  function undo() {
    if (busy() || tutStep() || !state.history.length) return;
    const prev = state.history.pop();
    applyTribes(prev.tribes);
    state.moves = prev.moves;
    setSelection(-1);
    state.hint = null;
    A.boing();
    updateHud();
  }

  // Оплата монетами, а якщо їх бракує — реклама з винагородою
  function pay(price) {
    if (ST.spend(price)) return Promise.resolve(true);
    if (!P.adsAvailable()) {
      toast(tr('needCoinsNoAd').replace('{n}', price - store.coins));
      A.error();
      return Promise.resolve(false);
    }
    return rewarded();
  }

  // Реклама з винагородою; якщо не вийшло (немає реклами, блокувальник) — пояснюємо гравцю
  function rewarded() {
    return P.rewardedAd().then((ok) => {
      if (!ok) toast(tr('adUnavailable'));
      return ok;
    });
  }

  function addPlanet() {
    if (busy() || tutStep()) return;
    if (state.extraUsed) {
      toast(tr('planetUsed'));
      return;
    }
    (ST.useItem('planet') ? Promise.resolve(true) : pay(ST.PRICES.planet)).then((ok) => {
      if (!ok) return;
      // у домашньому рівні додаткова планета нейтральна
      state.planets.push(newPlanet(state.planets.length, now, state.homes ? -1 : undefined));
      state.extraUsed = true;
      computeLayout(false);
      const p = state.planets[state.planets.length - 1];
      p.x = p.tx;
      p.y = p.ty;
      updateHud();
      A.sparkle();
    });
  }

  function showHint() {
    if (busy() || tutStep()) return;
    // спершу перевіряємо, що розв'язок є — за «немає розв'язку» не беремо плату
    const path = L.bestSolve(state.planets.map((p) => p.tribe.map((s) => s.c)), CAP, { group: true, homes: homesArr() }, 4, state.moves + 1);
    if (!path || !path.length) {
      toast(tr('noHint'));
      return;
    }
    (ST.useItem('hint') ? Promise.resolve(true) : pay(ST.PRICES.hint)).then((ok) => {
      if (!ok) return;
      setSelection(-1);
      state.hint = { from: path[0][0], to: path[0][1], t0: now };
    });
  }

  function finishParSearch() {
    if (!state.parSearch) return;
    while (!state.parSearch.step()) { /* дорахувати */ }
    state.par = state.parSearch.best ? state.parSearch.best.length : state.moves;
    ST.setPar(state.parKey, state.par);
    state.parSearch = null;
    updateHud();
  }

  // 3★ — не довше за еталон, 2★ — із невеликим запасом, інакше 1★
  function starsFor(moves) {
    if (!state.par) return 3;
    if (moves <= state.par) return 3;
    if (moves <= state.par + Math.max(2, Math.ceil(state.par * 0.3))) return 2;
    return 1;
  }

  // Звуки при приземленні: один на всю групу, і лише найважливіший —
  // фанфари рівня > «стаю зібрано» > «плюх». Під час інтро — тиша (там звучить тарілка).
  function onLand(s, pi) {
    s.landed = now;
    const p = state.planets[pi];
    const groupLanded = p.tribe.every((x) => !x.fly);
    const levelDone = state.won && !anyFlying();
    if (!p.doneAt && settled(p) && groupLanded) {
      p.doneAt = now;
      burst(p);
      updateHud();
      if (!levelDone) A.cheer();
    } else if (groupLanded && now >= state.introUntil && now - lastPlop > 0.15) {
      A.plop();
      lastPlop = now;
    }
    if (levelDone && !state.celebrated) celebrate();
  }

  function celebrate() {
    state.celebrated = true;
    A.win();
    confetti();
    finishParSearch();
    const stars = starsFor(state.moves);
    let res = null;
    if (state.daily) {
      res = ST.completeDaily(state.daily, stars);
      state.earned = res.coins;
    } else {
      res = ST.completeLevel(state.level, stars, !!state.homes);
      state.earned = res.coins;
    }
    renderWinItems(res);
    $('winMoves').textContent = tr('movesPar').replace('{m}', state.moves).replace('{p}', state.par);
    $('winCoins').textContent = '+' + state.earned;
    startLucky();
    // повтор головоломки дня нагороди не дає — блок монет ховаємо
    $('winCoinsRow').hidden = state.earned <= 0;
    $('btnNext').textContent = tr(state.daily ? 'done' : 'next');
    $('winStreak').hidden = !state.daily || res.repeat;
    if (state.daily && !res.repeat) $('winStreak').textContent = tr('streakLine').replace('{n}', res.streak).replace('{d}', res.day);
    state.starReveal = res && res.starPal !== null ? res.starPal : null;
    $('winStarPal').hidden = state.starReveal === null;
    if (state.starReveal !== null) {
      $('winStarName').textContent = S.palName(state.starReveal, ST.equipped(state.starReveal), true);
      P.happytime();
    }
    [...$('winStars').children].forEach((el, i) => el.classList.toggle('on', i < stars));
    setTimeout(() => $('winOverlay').classList.remove('hidden'), 1300);
  }

  function leaveLevel(then) {
    $('winOverlay').classList.add('hidden');
    state.outroT = now;
    state.celebrated = false;
    setTimeout(then, 420);
  }

  function nextLevel() {
    if (state.daily) {
      leaveLevel(() => showScreen('daily'));
      return;
    }
    // міжрівневої реклами немає навмисно: реклама в грі лише добровільна, «за щось» (рішення власника гри)
    const n = state.level + 1;
    leaveLevel(() => startLevel(n));
  }

  // Предмети, отримані за рівень: значки під монетами
  const ITEM_ICON = {
    hint: '<svg viewBox="0 0 24 24" class="ic-hint"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
    planet: '<svg viewBox="0 0 24 24" class="ic-planet"><circle cx="12" cy="13" r="7"/><path d="M12 10v6M9 13h6"/></svg>',
    jelly: '<svg class="jelly-ic" viewBox="0 0 24 24"><path d="M4 18c-1-8 3-13 8-13s9 5 8 13z" fill="#e7a2f5" stroke="#8a3aa8" stroke-width="1.5"/><path d="M8.5 9.5l1 1" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
    fragment: '<svg viewBox="0 0 24 24" class="ic-frag"><path d="M12 2l3 7 7 1-5 5 1.5 7L12 18l-3 2 1-6-6-4 7-1z"/></svg>',
  };
  function renderWinItems(res) {
    const chips = [];
    if (res.items.hint) chips.push(['itemHint', ITEM_ICON.hint + '+' + res.items.hint]);
    if (res.items.planet) chips.push(['itemPlanet', ITEM_ICON.planet + '+' + res.items.planet]);
    if (res.items.jelly) chips.push(['itemJelly', ITEM_ICON.jelly + '+' + res.items.jelly]);
    if (res.fragments) {
      chips.push(['itemFragment', ITEM_ICON.fragment + '+' + res.fragments + ' <small>' + ST.data.fragments + '/' + ST.FRAGMENTS_PER_STAR + '</small>']);
    }
    $('winItems').innerHTML = chips.map(([k, h]) => '<span class="item-chip" title="' + tr(k) + '">' + h + '</span>').join('');
    $('winItems').hidden = !chips.length;
  }

  // ---------- «Щасливий множник» ----------
  // Ширини секцій у відсотках; стрілка рухається синусоїдою — біля країв повільніше, тож ×2 випадає
  // найчастіше, а ×5 (вузька, по центру) — рідко. Базові монети вже зараховані; множник — за рекламу.
  const LUCKY = [{ m: 2, w: 26 }, { m: 3, w: 18 }, { m: 5, w: 12 }, { m: 3, w: 18 }, { m: 2, w: 26 }];
  const lucky = { active: false, frozen: false, claimed: false, pos: 0, t0: 0 };

  function luckyAt(pos) {
    let acc = 0;
    for (const s of LUCKY) {
      acc += s.w;
      if (pos * 100 <= acc) return s.m;
    }
    return LUCKY[LUCKY.length - 1].m;
  }

  function startLucky() {
    lucky.active = state.earned > 0 && P.adsAvailable();
    lucky.frozen = false;
    lucky.claimed = false;
    lucky.t0 = now;
    $('lucky').hidden = !lucky.active;
    $('lucky').classList.remove('claimed');
    $('btnLucky').disabled = false;
    updateLucky();
  }

  function updateLucky() {
    if (!lucky.active || lucky.frozen) return;
    lucky.pos = (Math.sin((now - lucky.t0) * 3.4 - Math.PI / 2) + 1) / 2;
    $('luckyNeedle').style.left = (lucky.pos * 100).toFixed(2) + '%';
    $('luckyLabel').textContent = tr('claimX').replace('{x}', luckyAt(lucky.pos));
  }

  function countUp(from, to) {
    const t0 = performance.now();
    const el = $('winCoins');
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / 700);
      el.textContent = '+' + Math.round(from + (to - from) * k);
      if (k < 1) requestAnimationFrame(step);
    };
    step();
    // підсумок — навіть якщо кадри не йдуть (фонова вкладка)
    setTimeout(() => { el.textContent = '+' + to; }, 750);
  }

  function claimLucky() {
    if (!lucky.active || lucky.frozen || lucky.claimed) return;
    // стрілка зупиняється там, де гравець натиснув
    lucky.frozen = true;
    const m = luckyAt(lucky.pos);
    A.pick();
    $('btnLucky').disabled = true;
    rewarded().then((ok) => {
      if (!ok) {
        lucky.frozen = false;
        $('btnLucky').disabled = false;
        return;
      }
      lucky.claimed = true;
      ST.addCoins(state.earned * (m - 1));
      countUp(state.earned, state.earned * m);
      $('luckyLabel').textContent = '×' + m + ' ✓';
      $('lucky').classList.add('claimed');
      A.sparkle();
    });
  }

  // ---------- ефекти ----------
  function shake(pi) {
    state.planets[pi].shakeT = now;
  }

  function shakeOffset(p) {
    const k = (now - p.shakeT) / 0.35;
    if (k >= 1) return 0;
    return Math.sin(k * Math.PI * 6) * R * 0.1 * (1 - k);
  }

  function squashOf(s) {
    if (s.landed === undefined) return 0;
    const k = (now - s.landed) / 0.3;
    if (k >= 1) return 0;
    return 0.22 * Math.sin(k * TAU) * (1 - k);
  }

  function burst(p) {
    const color = S.COLORS[p.tribe[0].c].body;
    for (let i = 0; i < 26; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
      const v = 140 + Math.random() * 240;
      particles.push({
        x: p.x, y: p.y - R * 1.1, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        g: 420, life: 1, max: 1, size: r * (0.15 + Math.random() * 0.2),
        color: Math.random() < 0.4 ? '#ffe68a' : color, shape: 'star', rot: 0, vr: 0,
      });
    }
  }

  function confetti() {
    const colors = S.COLORS.map((c) => c.body).concat(['#ffe68a', '#ffffff']);
    for (let i = 0; i < 150; i++) {
      particles.push({
        x: Math.random() * W, y: -20 - Math.random() * H * 0.4,
        vx: (Math.random() - 0.5) * 120, vy: 80 + Math.random() * 160,
        g: 120, life: 3.2, max: 3.2, size: 5 + Math.random() * 6,
        color: colors[i % colors.length], shape: Math.random() < 0.3 ? 'star' : 'rect',
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10,
      });
    }
  }

  function updateParticles(dt) {
    for (const p of particles) {
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.life -= dt;
    }
    particles = particles.filter((p) => p.life > 0 && p.y < H + 40);
    for (const p of particles) {
      ctx.globalAlpha = Math.min(1, p.life / (p.max * 0.4));
      if (p.shape === 'rect') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      } else {
        SP.star4(ctx, p.x, p.y, p.size, p.color);
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---------- малювання ----------
  function moodFor(tribe, k) {
    const c = tribe[k].c;
    let same = false;
    let diff = false;
    for (const j of [k - 1, k + 1]) {
      if (j < 0 || j >= tribe.length || tribe[j].fly) continue;
      if (tribe[j].c === c) same = true;
      else diff = true;
    }
    return diff ? 'grumpy' : same ? 'happy' : 'neutral';
  }

  // Поза істоти: на поверхні планети, з урахуванням підйому та польоту
  function pose(s, p, k, sc, dt) {
    const target = slotAngle(k, p.tribe.length);
    // плавне розсування сусідів, коли хтось прибуває чи йде
    if (s.ang === undefined || s.fly) s.ang = target;
    else s.ang += (target - s.ang) * Math.min(1, dt * 10);
    const a = s.ang;
    const lift = s.lift * r * 1.3 + Math.sin(now * 5 + s.id) * r * 0.12 * s.lift;
    const d = R * sc + lift;
    let x = p.x + shakeOffset(p) + Math.sin(a) * d;
    let y = p.y - Math.cos(a) * d;
    let ang = a;
    let flying = false;

    const f = s.fly;
    if (f) {
      if (now < f.t0) {
        if (f.hidden) return null;
        return { x: f.x0, y: f.y0, a: f.a0, flying: true };
      }
      if (f.x0 === undefined) {
        const u = ufoPos(f.t0);
        f.x0 = u.x;
        f.y0 = u.y + r * 0.6;
        f.a0 = 0;
      }
      if (f.arc === undefined) f.arc = r * 1.2 + Math.hypot(x - f.x0, y - f.y0) * 0.3;
      const k2 = clamp01((now - f.t0) / f.dur);
      const e = easeInOut(k2);
      x = f.x0 + (x - f.x0) * e;
      y = f.y0 + (y - f.y0) * e - f.arc * Math.sin(Math.PI * k2);
      ang = f.a0 + (ang - f.a0) * e + Math.sin(Math.PI * k2) * 0.5;
      flying = k2 < 1;
      if (k2 >= 1) {
        s.fly = null;
        onLand(s, state.planets.indexOf(p));
      }
    }
    return { x, y, a: ang, flying };
  }

  function drawBoard(dt) {
    dimPerf(dt);
    const sel = state.sel;
    let lookX = null;
    if (sel !== -1) lookX = state.planets[sel].x;

    let hintFrom = -1;
    let hintTo = -1;
    if (state.hint) {
      if (now - state.hint.t0 > 4) state.hint = null;
      else {
        hintFrom = state.hint.from;
        hintTo = state.hint.to;
      }
    }
    const pulse = 0.5 + 0.5 * Math.sin(now * 6);

    // планети плавно під'їжджають на нові місця (після додавання планети)
    const follow = Math.min(1, dt * 8);
    const fade = Math.min(1, dt * 9);
    state.planets.forEach((p, i) => {
      p.x += (p.tx - p.x) * follow;
      p.y += (p.ty - p.y) * follow;
      // поки група піднята, планети, куди їй не можна, плавно «відходять на задній план»
      const off = sel !== -1 && i !== sel && !canMove(sel, i) ? 1 : 0;
      p.dim = (p.dim || 0) + (off - (p.dim || 0)) * fade;
    });

    state.planets.forEach((p, i) => {
      const sc = planetScale(p);
      const done = p.doneAt !== null ? clamp01((now - p.doneAt) / 0.4) : 0;
      const hl = i === sel ? 0.6 : i === hintFrom || i === hintTo ? pulse : i === state.hover ? 0.3 : 0;
      ctx.save();
      applyDim(p.dim);
      SP.drawPlanet(ctx, p.x + shakeOffset(p), p.y, R * sc, p.style, now, { done, highlight: hl, spin: p.spin });
      // герб дому: напівпрозорий силует господаря на планеті
      if (p.home >= 0 && !done && sc > 0.5) {
        ctx.globalAlpha *= 0.35;
        S.draw(ctx, p.x + shakeOffset(p), p.y + R * sc * 0.32, R * sc * 0.3, p.home, { t: 0, mood: 'neutral', acc: ST.equipped(p.home) });
      }
      ctx.restore();
      ctx.save();
      applyDim(p.dim);
      if (!done) drawCapacity(p, sc);
      ctx.restore();
    });

    if (hintFrom !== -1) drawTrajectory(state.planets[hintFrom], state.planets[hintTo], pulse);

    // піднята група «тягнеться» до цілі — допоміжна траєкторія не потрібна, тож лише підсвічуємо можливі цілі
    if (sel !== -1) {
      const dragTarget = drag && drag.moved ? hitPlanet(drag.x, drag.y) : -1;
      state.planets.forEach((p, i) => {
        if (canMove(sel, i)) drawLandingZone(p, i === dragTarget ? 1 : 0.55 + pulse * 0.45);
      });
      if (drag && drag.moved && drag.from === sel) drawDragLine(state.planets[sel], drag.x, drag.y);
    }

    const flyingList = [];
    state.planets.forEach((p) => {
      const sc = planetScale(p);
      const done = p.doneAt !== null;
      const joyAge = done ? now - p.doneAt : 99;
      p.tribe.forEach((s, k) => {
        s.lift += (s.liftTarget - s.lift) * Math.min(1, dt * 14);
        const q = pose(s, p, k, sc, dt);
        if (!q) return;
        let mood = done ? 'joy' : moodFor(p.tribe, k);
        if (s.liftTarget > 0 || q.flying) mood = 'wow';
        let jump = 0;
        if (done && !q.flying) jump = Math.abs(Math.sin(joyAge * 7 + k * 0.8)) * r * (joyAge < 1.5 ? 0.4 : 0.06);
        if (state.celebrated) jump = Math.abs(Math.sin(now * 8 + k + p.spin)) * r * 0.5;
        const item = { s, q, mood, jump, sc: q.flying ? 1 : Math.max(0.01, sc), dim: q.flying ? 0 : p.dim };
        if (q.flying) flyingList.push(item);
        else drawCreature(item, lookX);
      });
    });
    // летючі — поверх усього
    flyingList.forEach((item) => drawCreature(item, null));

    drawUfoNow();
    drawTutorialPointer();
  }

  // Місткість: 4 крапки на планеті, зайняті — яскраві, вільні — контур
  function drawCapacity(p, sc) {
    if (sc < 0.5) return;
    const n = p.tribe.filter((s) => !s.fly || now >= s.fly.t0).length;
    const size = Math.max(2.5, R * 0.06);
    const gap = size * 3.2;
    const x0 = p.x + shakeOffset(p) - ((CAP - 1) * gap) / 2;
    const y = p.y + R * sc * 0.62;
    ctx.save();
    ctx.lineWidth = Math.max(1.2, size * 0.45);
    for (let i = 0; i < CAP; i++) {
      ctx.beginPath();
      ctx.arc(x0 + i * gap, y, size, 0, TAU);
      if (i < n) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Палець і хвилі навколо планети, яку треба торкнутися на кроці навчання
  function drawTutorialPointer() {
    const step = tutStep();
    if (!step || now < state.introUntil || anyFlying()) return;
    const p = state.planets[step.tap];
    // хвилі розходяться від краю самої планети
    for (let k = 0; k < 2; k++) {
      const ph = ((now * 0.9 + k * 0.5) % 1);
      ctx.strokeStyle = 'rgba(255,240,150,' + (0.7 * (1 - ph)) + ')';
      ctx.lineWidth = Math.max(2, r * 0.12);
      ctx.beginPath();
      ctx.arc(p.x, p.y, R * (1.08 + ph * 0.6), 0, TAU);
      ctx.stroke();
    }
    const bob = Math.sin(now * 5) * R * 0.12;
    const size = Math.max(28, R * 0.7);
    ctx.save();
    ctx.font = size + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 8;
    ctx.fillText('👆', p.x + R * 0.35, p.y + R * 0.1 + bob);
    ctx.restore();
  }

  // «Недоступна» планета: менше кольору, темніша й трохи прозора. Де canvas-фільтри не підтримуються
  // (старий Safari) — лише прозорість. Викликати між ctx.save() і ctx.restore().
  // ctx.filter на телефонах дуже повільний (окремий шар на кожну планету й кожного Pal — анімація
  // смикалась саме під час вибору планети). Тому фільтр лише на ПК з мишею, і вимикається сам,
  // якщо кадри все одно просідають; інакше — тільки прозорість (на темному космосі це й так затемнення).
  let useFilter = typeof ctx.filter === 'string' && !!(window.matchMedia && matchMedia('(pointer: fine)').matches);
  let dimSlow = 0;
  function dimPerf(dt) {
    if (!useFilter || state.sel === -1) return;
    dimSlow = dt > 1 / 40 ? dimSlow + 1 : Math.max(0, dimSlow - 1);
    if (dimSlow > 12) useFilter = false;
  }
  function applyDim(d) {
    if (!d || d < 0.01) return;
    // м'яко: кольори лишаються впізнаваними, щоб гравець міг планувати наступні ходи
    if (useFilter) {
      ctx.globalAlpha *= 1 - 0.3 * d;
      ctx.filter = 'saturate(' + (1 - 0.6 * d).toFixed(2) + ') brightness(' + (1 - 0.3 * d).toFixed(2) + ')';
    } else {
      ctx.globalAlpha *= 1 - 0.45 * d;
    }
  }

  function drawCreature(item, lookX) {
    const { s, q, mood, jump } = item;
    const x = q.x + Math.sin(q.a) * jump;
    const y = q.y - Math.cos(q.a) * jump;
    s.rx = x;
    s.ry = y;
    s.ra = q.a;
    const look = lookX === null ? 0 : Math.max(-1, Math.min(1, (lookX - x) / (R * 3)));
    ctx.save();
    applyDim(item.dim);
    ctx.translate(x, y);
    ctx.rotate(q.a);
    S.draw(ctx, 0, r * 0.12 * item.sc, r * item.sc, s.c, {
      t: now, phase: s.phase, mood, look, squash: q.flying ? -0.06 : squashOf(s), acc: ST.equipped(s.c), star: ST.starWorn(s.c),
    });
    ctx.restore();
  }

  // Під час перетягування — пунктир від піднятої групи до курсора
  function drawDragLine(p, x, y) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,240,150,0.85)';
    ctx.lineWidth = Math.max(2, r * 0.13);
    ctx.lineCap = 'round';
    ctx.setLineDash([r * 0.05, r * 0.4]);
    ctx.lineDashOffset = -now * r * 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - R - r * 1.6);
    ctx.quadraticCurveTo((p.x + x) / 2, Math.min(p.y - R, y) - r * 2, x, y);
    ctx.stroke();
    ctx.restore();
  }

  function drawLandingZone(p, alpha) {
    // м'яка заливка — щоб зону було видно навіть краєм ока
    ctx.save();
    ctx.fillStyle = 'rgba(255,240,150,' + alpha * 0.14 + ')';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - R * 0.92, R * 0.72, R * 0.22, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = 'rgba(255,240,150,' + alpha + ')';
    ctx.lineWidth = Math.max(2, r * 0.1);
    ctx.setLineDash([r * 0.3, r * 0.2]);
    ctx.lineDashOffset = -now * r;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - R * 0.92, R * 0.72, R * 0.22, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawTrajectory(a, b, pulse) {
    const ax = a.x;
    const ay = a.y - R - r * 1.5;
    const bx = b.x;
    const by = b.y - R - r * 0.6;
    const mx = (ax + bx) / 2;
    const my = Math.min(ay, by) - Math.abs(bx - ax) * 0.3 - r * 2;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,240,150,0.9)';
    ctx.lineWidth = Math.max(2, r * 0.13);
    ctx.lineCap = 'round';
    ctx.setLineDash([r * 0.05, r * 0.45]);
    ctx.lineDashOffset = -now * r * 2;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(mx, my, bx, by);
    ctx.stroke();
    ctx.restore();
    drawLandingZone(b, 0.4 + pulse * 0.5);
  }

  function drawUfoNow() {
    const u = state.ufo;
    if (!u || now < u.t0) return;
    if (now > u.leaveAt + 0.7) {
      state.ufo = null;
      return;
    }
    const pos = ufoPos(now);
    const beaming = now > u.dropFrom && now < u.leaveAt ? 1 : 0;
    SP.drawUfo(ctx, pos.x, pos.y, Math.max(22, R * 0.5), now, beaming);
  }

  function frame(ms) {
    // наступний кадр плануємо одразу: якщо в цьому кадрі щось кине помилку, анімація не зупиниться назавжди
    requestAnimationFrame(frame);
    now = ms / 1000;
    // вікно ще нульового розміру (фонова вкладка, iframe порталу до показу) — чекаємо, а потім перемальовуємо
    if (!W || !H || canvas.width !== Math.round(window.innerWidth * dpr)) {
      if (window.innerWidth && window.innerHeight) resize();
      if (!W || !H) return;
    }
    const dt = Math.min(0.05, now - last || 0);
    last = now;
    ctx.clearRect(0, 0, W, H);
    if (bg && bg.width && bg.height) ctx.drawImage(bg, 0, 0, W, H);
    SP.drawStars(ctx, stars, now);
    SP.drawComet(ctx, W, H, now);
    if (screen === 'game') {
      if (state.planets.length) drawBoard(dt);
      if (state.parSearch && state.parSearch.step()) finishParSearch();
    } else if (screen === 'menu') {
      drawMenuScene(dt);
    } else if (screen === 'loading') {
      // поки підвантажується портал — тарілка гойдається в центрі, щоб екран не був порожнім
      SP.drawUfo(ctx, W / 2 + Math.sin(now * 2) * 20, H * 0.45 + Math.sin(now * 3) * 8, Math.min(W, H) * 0.08, now, 0.6);
    }
    updateParticles(dt);
    if (state.starReveal !== null && state.starReveal !== undefined) drawStarReveal();
    if (state.celebrated) updateLucky();
    if (state.coachPending && now >= state.introUntil) {
      state.coachPending = false;
      updateCoach();
    }
  }

  function drawStarReveal() {
    const cv = $('winStarCanvas');
    const c = state.starReveal;
    const w = 120;
    if (cv.width !== w * dpr) {
      cv.width = w * dpr;
      cv.height = w * dpr;
      cv.style.width = w + 'px';
      cv.style.height = w + 'px';
    }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, w);
    const jump = Math.abs(Math.sin(now * 4)) * 8;
    S.draw(g, w / 2, w * 0.86 - jump, w * 0.3, c, { t: now, phase: 0.2, mood: 'joy', acc: ST.equipped(c), star: true });
  }

  // ---------- екрани ----------
  const COIN_SVG = '<svg class="coin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffd54a" stroke="#c48a12" stroke-width="2"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#e8a91c" stroke-width="1.5"/><path d="M12 8.2l1.2 2.5 2.7.3-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.3z" fill="#fff3c4"/></svg>';
  const STAR_PATH = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z';
  const LOCK_SVG = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

  function showScreen(name) {
    screen = name;
    document.body.dataset.screen = name;
    $('winOverlay').classList.add('hidden');
    setCoach(null);
    particles = [];
    state.starReveal = null;
    if (name !== 'game') {
      P.gameplayStop();
      state.planets = [];
      state.ufo = null;
      state.parSearch = null;
    }
    if (name === 'menu') {
      $('playLevel').textContent = tr('level') + ' ' + store.unlocked;
      updateDailyMenu();
    }
    if (name === 'levels') renderLevels();
    if (window.SSLab) {
      if (name === 'lab') window.SSLab.open();
      else window.SSLab.close();
    }
    if (window.SSDaily) {
      if (name === 'daily') window.SSDaily.open();
      else window.SSDaily.close();
    }
    if (window.SSHome) {
      if (name === 'home') window.SSHome.open();
      else window.SSHome.close();
    }
  }

  function startDaily(key) {
    showScreen('game');
    startLevel(Number(key.replace(/-/g, '')) % 997, key);
  }

  const shortDate = (key) => new Date(key + 'T12:00:00').toLocaleDateString(I18N.lang, { day: 'numeric', month: 'short' });

  // Кнопка дня в меню: серія і червона крапка, якщо сьогоднішню ще не пройдено
  function updateDailyMenu() {
    const info = ST.dailyInfo(ST.dateKey());
    $('menuStreak').textContent = info.streak || info.atRisk;
    $('menuStreakChip').hidden = !(info.streak || info.atRisk);
    $('dailyBadge').hidden = info.doneToday;
    // колесо: крапка, поки сьогоднішнє безкоштовне обертання не використане
    $('wheelBadge').hidden = !ST.wheelInfo(ST.dateKey()).free;
    // дім: є що забрати або мешканці зголодніли
    const home = ST.homeTick();
    $('homeBadge').hidden = !(home.bank >= 5 || home.happy < 30);
  }

  function startGame(n) {
    showScreen('game');
    startLevel(n);
  }

  function starsHtml(n, cls) {
    let h = '';
    for (let i = 0; i < 3; i++) h += '<svg class="' + cls + (i < n ? ' on' : '') + '" viewBox="0 0 24 24"><path d="' + STAR_PATH + '"/></svg>';
    return h;
  }

  // Сітка рівнів: відкриті до першого непройденого, далі — замки; завжди із запасом попереду
  function renderLevels() {
    const grid = $('levelGrid');
    grid.innerHTML = '';
    const total = Math.max(60, Math.ceil((store.unlocked + 15) / 10) * 10);
    let current = null;
    for (let n = 1; n <= total; n++) {
      const b = document.createElement('button');
      const locked = n > store.unlocked;
      b.className = 'lvl' + (locked ? ' locked' : '') + (n === store.unlocked ? ' current' : '');
      b.disabled = locked;
      b.innerHTML = locked ? LOCK_SVG : '<span class="num">' + n + '</span><span class="lvl-stars">' + starsHtml(ST.starsOf(n), 'st') + '</span>';
      if (!locked) b.addEventListener('click', () => { A.unlock(); startGame(n); });
      if (n === store.unlocked) current = b;
      grid.appendChild(b);
    }
    if (current) current.scrollIntoView({ block: 'center' });
  }

  // Меню: прибульці повільно пливуть у невагомості, внизу — планета з дружною стаєю
  let floaters = [];
  function initFloaters() {
    floaters = [];
    const base = Math.max(12, Math.min(26, Math.min(W, H) * 0.035));
    for (let i = 0; i < 10; i++) {
      floaters.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 28, vy: (Math.random() - 0.5) * 28,
        a: Math.random() * TAU, va: (Math.random() - 0.5) * 0.8,
        c: i % S.COLORS.length, phase: Math.random(),
        size: base * (0.7 + Math.random() * 0.6),
        mood: ['happy', 'wow', 'neutral', 'joy'][i % 4],
      });
    }
  }

  function drawMenuScene(dt) {
    for (const f of floaters) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.a += f.va * dt;
      const m = f.size * 2;
      if (f.x < -m) f.x = W + m;
      if (f.x > W + m) f.x = -m;
      if (f.y < -m) f.y = H + m;
      if (f.y > H + m) f.y = -m;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.a);
      S.draw(ctx, 0, f.size * 0.8, f.size, f.c, { t: now, phase: f.phase, mood: f.mood, acc: ST.equipped(f.c), star: ST.starWorn(f.c) });
      ctx.restore();
    }
    // планета внизу з дружною стаєю
    const pr = Math.min(W * 0.3, H * 0.13);
    const px = W / 2;
    const py = H + pr * 0.55;
    SP.drawPlanet(ctx, px, py, pr, SP.themeStyle(store.theme, 1), now, { spin: 0 });
    const cr = pr * 0.32;
    for (let k = 0; k < 4; k++) {
      const a = (k - 1.5) * 0.36;
      const jump = Math.abs(Math.sin(now * 3 + k * 0.9)) * cr * 0.25;
      ctx.save();
      ctx.translate(px + Math.sin(a) * (pr + jump), py - Math.cos(a) * (pr + jump));
      ctx.rotate(a);
      S.draw(ctx, 0, cr * 0.12, cr, 3, { t: now, phase: k * 0.3, mood: 'joy', acc: ST.equipped(3), star: ST.starWorn(3) });
      ctx.restore();
    }
  }

  // ---------- інтерфейс ----------
  let toastTimer = null;
  function toast(text, ms) {
    const el = $('toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms || 2500);
  }

  function updateHud() {
    // у режимі дня — значок календаря + дата (коротко, щоб не тіснити кнопки HUD)
    $('levelLabel').textContent = state.daily ? shortDate(state.daily) : tr('level') + ' ' + state.level;
    $('levelLabel').parentNode.classList.toggle('is-daily', !!state.daily);
    $('movesCount').textContent = state.moves;
    const stars = starsFor(state.moves);
    [...$('hudStars').children].forEach((el, i) => el.classList.toggle('on', i < stars));
    $('btnUndo').disabled = !state.history.length;
    $('btnPlanet').classList.toggle('used', state.extraUsed);
    updatePrices();
  }

  // Ціна на кнопці: монети, якщо вистачає, інакше значок реклами
  function updatePrices() {
    // є запас — показуємо, скільки лишилось (використовується безкоштовно); інакше ціна або реклама
    for (const [id, price, item] of [['priceHint', ST.PRICES.hint, 'hint'], ['pricePlanet', ST.PRICES.planet, 'planet']]) {
      const el = $(id);
      const stock = ST.itemCount(item);
      const afford = store.coins >= price;
      const ads = P.adsAvailable();
      el.classList.toggle('stock', stock > 0);
      el.classList.toggle('ad', !stock && !afford && ads);
      el.classList.toggle('short', !stock && !afford && !ads);
      el.innerHTML = stock > 0 ? String(stock) : afford || !ads ? COIN_SVG + price : '▶';
    }
  }

  function updateCoins() {
    document.querySelectorAll('.coin-count').forEach((el) => { el.textContent = store.coins; });
    updatePrices();
    if (screen === 'menu') updateDailyMenu();
    // позначка на кнопці лабораторії, коли вистачає на новий Pal
    $('labBadge').hidden = store.coins < ST.labPrice() || ST.palCount() >= 81;
  }
  ST.onChange(updateCoins);

  // ---------- налаштування / пауза ----------
  // Одне вікно на два випадки: з меню — лише налаштування, у грі — ще й «Продовжити / Рівні / Меню»
  function openSettings(inGame) {
    const ov = $('settingsOverlay');
    ov.classList.toggle('in-game', inGame);
    $('settingsTitle').textContent = tr(inGame ? 'paused' : 'settings');
    $('langSelect').value = I18N.lang;
    syncSliders();
    ov.classList.remove('hidden');
    if (inGame) P.gameplayStop();
  }

  function closeSettings() {
    const ov = $('settingsOverlay');
    const wasGame = ov.classList.contains('in-game');
    ov.classList.add('hidden');
    if (wasGame && screen === 'game') P.gameplayStart();
  }

  function syncSliders() {
    for (const [id, key] of [['musicVol', 'musicVol'], ['sfxVol', 'sfxVol']]) {
      const v = Math.round(store[key] * 100);
      $(id).value = v;
      $(id + 'Val').textContent = v + '%';
      $(id).style.setProperty('--fill', v + '%');
    }
  }

  let lastPreview = 0;
  function onSlider(id, key, apply) {
    $(id).addEventListener('input', () => {
      const v = Number($(id).value);
      $(id + 'Val').textContent = v + '%';
      $(id).style.setProperty('--fill', v + '%');
      A.unlock();
      apply(v / 100);
      ST.setSetting(key, v / 100);
      // ефекти: короткий звук-приклад, щоб чути нову гучність
      if (key === 'sfxVol' && now - lastPreview > 0.15) {
        A.pick();
        lastPreview = now;
      }
    });
  }
  onSlider('musicVol', 'musicVol', (v) => A.setMusicVolume(v));

  // Перемикач мови: усі тексти оновлюються одразу, без перезапуску рівня
  const langSelect = $('langSelect');
  I18N.LANGS.forEach(([code, name]) => {
    const o = document.createElement('option');
    o.value = code;
    o.textContent = name;
    langSelect.appendChild(o);
  });
  langSelect.addEventListener('change', () => I18N.setLang(langSelect.value));
  I18N.onChange(() => {
    const inGame = $('settingsOverlay').classList.contains('in-game');
    $('settingsTitle').textContent = tr(inGame ? 'paused' : 'settings');
    $('playLevel').textContent = tr('level') + ' ' + store.unlocked;
    if (screen === 'game') {
      updateHud();
      if (state.tut || state.tip) updateCoach();
      if (state.celebrated) $('winMoves').textContent = tr('movesPar').replace('{m}', state.moves).replace('{p}', state.par);
    }
    if (screen === 'lab' && window.SSLab) window.SSLab.refresh();
    if (screen === 'daily' && window.SSDaily) window.SSDaily.refresh();
    if (screen === 'menu') updateDailyMenu();
  });
  onSlider('sfxVol', 'sfxVol', (v) => A.setSfxVolume(v));

  function hitPlanet(x, y) {
    let best = -1;
    let bestD = Infinity;
    state.planets.forEach((p, i) => {
      const d = Math.hypot(x - p.x, y - (p.y - R * 0.6));
      if (d < R * 1.7 && d < bestD) {
        best = i;
        bestD = d;
      }
    });
    return best;
  }

  // Керування: клік-клік (як на телефоні) або перетягування мишею/пальцем з планети на планету
  let drag = null; // { from, x0, y0, x, y, moved }
  canvas.addEventListener('pointerdown', (e) => {
    A.unlock();
    if (screen !== 'game') return;
    if (now < state.introUntil) {
      skipIntro();
      return;
    }
    if (busy()) return;
    const pi = hitPlanet(e.clientX, e.clientY);
    const wasSel = state.sel;
    onPlanet(pi);
    // якщо це натискання підняло групу — можна тягнути її на іншу планету
    if (pi !== -1 && state.sel === pi && wasSel !== pi) {
      drag = { from: pi, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* не критично */ }
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (drag) {
      drag.x = e.clientX;
      drag.y = e.clientY;
      if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > 14) drag.moved = true;
    }
    if (e.pointerType === 'mouse' && screen === 'game') {
      const pi = hitPlanet(e.clientX, e.clientY);
      state.hover = pi;
      canvas.style.cursor = pi !== -1 ? 'pointer' : 'default';
    }
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (!d.moved || busy() || state.sel !== d.from) return;
    const pi = hitPlanet(e.clientX, e.clientY);
    // відпустили над іншою планетою — це як клік по ній; над порожнім місцем — група лишається піднятою
    if (pi !== -1 && pi !== d.from) onPlanet(pi);
  });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('pointerleave', () => { state.hover = -1; });

  const onClick = (id, fn) => $(id).addEventListener('click', () => { A.unlock(); fn(); });
  onClick('btnUndo', undo);
  onClick('btnRestart', () => { if (state.outroT === null) startLevel(state.level, state.daily); });
  onClick('btnPlanet', addPlanet);
  onClick('btnHint', showHint);
  // Міжрівнева реклама є лише у збірці для GameDistribution (там обов'язкова); на CrazyGames breakAd нічого не робить
  let breaking = false;
  function afterBreak(fn) {
    if (breaking) return;
    breaking = true;
    P.breakAd().then(() => { breaking = false; fn(); });
  }
  onClick('btnNext', () => afterBreak(nextLevel));
  onClick('btnLucky', claimLucky);
  onClick('btnReplay', () => leaveLevel(() => startLevel(state.level, state.daily)));
  onClick('btnDaily', () => showScreen('daily'));
  onClick('btnWheel', () => window.SSWheel && window.SSWheel.open());
  onClick('btnHome', () => showScreen('home'));
  onClick('btnWinLevels', () => showScreen('levels'));
  onClick('btnPause', () => openSettings(true));
  onClick('btnSettings', () => openSettings(false));
  onClick('btnResume', closeSettings);
  onClick('btnSettingsClose', closeSettings);
  onClick('btnPauseLevels', () => { closeSettings(); showScreen('levels'); });
  onClick('btnPauseMenu', () => { closeSettings(); showScreen('menu'); });
  onClick('btnPlay', () => afterBreak(() => startGame(store.unlocked)));
  onClick('btnLevels', () => showScreen('levels'));
  onClick('btnLevelsBack', () => showScreen('menu'));
  onClick('btnLab', () => showScreen('lab'));
  onClick('btnLabBack', () => showScreen('menu'));


  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (window.SSShop && window.SSShop.isOpen()) window.SSShop.close();
      else if (window.SSWheel && window.SSWheel.isOpen()) window.SSWheel.close();
      else if (!$('settingsOverlay').classList.contains('hidden')) closeSettings();
      else if (screen === 'game' && $('winOverlay').classList.contains('hidden')) openSettings(true);
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') undo();
  });
  window.addEventListener('resize', resize);

  P.onAdsAvailability(() => {
    updatePrices();
    if (!P.adsAvailable()) {
      lucky.active = false;
      $('lucky').hidden = true;
    }
    if (window.SSLab) window.SSLab.refresh();
    if (window.SSDaily) window.SSDaily.refresh();
  });

  // Спільне для інших модулів (лабораторія)
  window.SSUI = { tr, toast, COIN_SVG, STAR_PATH, showScreen, rewarded, startDaily, refreshMenu: () => screen === 'menu' && updateDailyMenu() };


  resize();
  updateCoins();
  // космос малюється одразу, ще до ініціалізації порталу
  requestAnimationFrame((ms) => {
    now = ms / 1000;
    last = now;
    requestAnimationFrame(frame);
  });

  P.init().then(() => {
    // прогрес — зі сховища порталу (на CrazyGames синхронізується з акаунтом)
    ST.useBackend(P.storage());
    A.setMusicVolume(store.musicVol);
    A.setSfxVolume(store.sfxVol);
    I18N.setAuto(P.locale());
    // під час реклами й за налаштуванням порталу — тиша
    A.setSystemMute('portal', P.muteAudio());
    P.onMuteSetting((m) => A.setSystemMute('portal', m));
    P.onAd((playing) => A.setSystemMute('ad', playing));
    updateCoins();
    // вимога порталів: новий гравець одразу потрапляє в гру, без меню.
    // Без очікування кадру: у фоновій вкладці кадрів немає, а екран має бути готовий одразу
    // (на GameDistribution — спершу меню: їхній pre-roll має бути на кнопці Play)
    if (ST.isNewPlayer() && !P.needsStartButton) startGame(1);
    else showScreen('menu');
    const done = () => P.loadingDone();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(done, done);
    else done();
  });
})();
