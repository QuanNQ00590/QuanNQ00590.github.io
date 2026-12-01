// Генерація рівнів і розв'язувач. Рівень n завжди однаковий (seed = n),
// тому «Заново» дає той самий розклад, а щоденна головоломка — через seed дати.
//
// «Домашні планети» (opts.homes): кожен вид має свою кольорову планету, і рівень пройдено,
// лише коли кожна стая зібрана саме на своїй; нейтральні (сірі) планети мають лишитися порожніми.
// homes[i] — колір-господар планети i, або -1 для нейтральної.
(function (root) {
  'use strict';

  const CAPACITY = 4;

  function mulberry32(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(arr, rng) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function params(n) {
    return { colors: Math.min(3 + Math.floor((n - 1) / 2), 9), empty: 2, capacity: CAPACITY };
  }

  const uniform = (t) => t.every((x) => x === t[0]);
  const full = (t, cap) => t.length === cap && uniform(t);

  function isSolved(tubes, cap, homes) {
    if (homes) return tubes.every((t, i) => (homes[i] >= 0 ? full(t, cap) && t[0] === homes[i] : t.length === 0));
    return tubes.every((t) => t.length === 0 || full(t, cap));
  }

  // DFS з пам'яттю відвіданих станів.
  // opts.group: хід переносить усю крайню групу однакових (скільки влізе), а не одного.
  // opts.homes: умова перемоги з домашніми планетами (див. угорі).
  // opts.rng: впорядковувати ходи евристикою (з випадковим розкидом) — дає коротші розв'язки.
  // opts.maxDepth: не шукати розв'язків, довших за це (для покращення вже знайденого).
  // Повертає список ходів [[from, to], ...] або null.
  function solve(start, cap, opts) {
    const limit = (opts && opts.limit) || 200000;
    const group = !!(opts && opts.group);
    const homes = (opts && opts.homes) || null;
    const rng = opts && opts.rng;
    const maxDepth = (opts && opts.maxDepth) || Infinity;
    const tubes = start.map((t) => t.slice());
    const visited = new Map(); // стан -> глибина, на якій його вже бачили
    const path = [];
    let nodes = 0;

    // Ключ стану. Без домів колби взаємозамінні — сортуємо всі.
    // З домами взаємозамінні лише нейтральні планети, домашні — на своїх місцях.
    function stateKey() {
      if (!homes) return tubes.map((t) => t.join('')).sort().join('|');
      const fixed = [];
      const free = [];
      tubes.forEach((t, i) => (homes[i] >= 0 ? fixed : free).push(t.join('')));
      return fixed.join('|') + '#' + free.sort().join('|');
    }

    function candidates() {
      const list = [];
      for (let i = 0; i < tubes.length; i++) {
        const from = tubes[i];
        if (!from.length) continue;
        const c = from[from.length - 1];
        const fromUniform = uniform(from);
        // зібрана стая на своєму місці — більше не рухаємо
        if (fromUniform && from.length === cap && (!homes || homes[i] === c)) continue;
        let size = 1;
        if (group) while (size < from.length && from[from.length - 1 - size] === c) size++;
        let triedNeutralEmpty = false;
        for (let j = 0; j < tubes.length; j++) {
          if (i === j) continue;
          const to = tubes[j];
          if (to.length >= cap) continue;
          if (to.length) {
            if (to[to.length - 1] !== c) continue;
          } else if (!homes) {
            // переносити однорідну колбу в порожню безглуздо; порожні колби рівнозначні
            if (fromUniform || triedNeutralEmpty) continue;
            triedNeutralEmpty = true;
          } else if (homes[j] < 0) {
            // нейтральні порожні рівнозначні; однорідну групу з нейтральної в нейтральну — безглуздо
            if (triedNeutralEmpty || (fromUniform && homes[i] < 0)) continue;
            triedNeutralEmpty = true;
          }
          const n = Math.min(size, cap - to.length);
          let score = 0;
          if (rng) {
            if (to.length) score += 2;
            if (to.length && uniform(to) && to.length + n === cap) score += 4;
            if (homes && homes[j] === c) score += 3;
            if (homes && homes[i] === c) score -= 2;
            if (n === from.length) score += 1;
            score += rng() * 1.5;
          }
          list.push({ i, j, n, score });
        }
      }
      if (rng) list.sort((a, b) => b.score - a.score);
      return list;
    }

    function dfs() {
      if (isSolved(tubes, cap, homes)) return true;
      if (path.length >= maxDepth) return false;
      if (++nodes > limit) return false;
      const key = stateKey();
      const seen = visited.get(key);
      if (seen !== undefined && seen <= path.length) return false;
      visited.set(key, path.length);

      for (const m of candidates()) {
        const from = tubes[m.i];
        const to = tubes[m.j];
        for (let k = 0; k < m.n; k++) to.push(from.pop());
        path.push([m.i, m.j]);
        if (dfs()) return true;
        path.pop();
        for (let k = 0; k < m.n; k++) from.push(to.pop());
      }
      return false;
    }

    return dfs() ? path.slice() : null;
  }

  // Кілька пошуків з різним порядком ходів, кожен наступний — коротший за найкращий.
  // Результат — майже оптимальний розв'язок; його довжина служить «еталоном» для зірок.
  // Покроковий варіант: step() робить одну спробу (до ~20 мс), щоб рознести пошук по кадрах.
  function bestSolveSteps(start, cap, opts, tries, seed) {
    const rng = mulberry32(seed || 12345);
    const total = tries || 16;
    let best = solve(start, cap, opts);
    let t = 0;
    return {
      step() {
        if (!best || t >= total) return true;
        const res = solve(start, cap, Object.assign({}, opts, { rng, maxDepth: best.length - 1, limit: 8000 }));
        if (res && res.length < best.length) best = res;
        t++;
        return t >= total;
      },
      get best() { return best; },
    };
  }

  function bestSolve(start, cap, opts, tries, seed) {
    const s = bestSolveSteps(start, cap, opts, tries, seed);
    while (!s.step()) { /* усі спроби одразу */ }
    return s.best;
  }

  // opts.colors / opts.seed — перевизначити складність і зерно (щоденна головоломка)
  // opts.homes = true — рівень з домашніми планетами
  function generate(n, opts) {
    const p = params(n);
    if (opts && opts.colors) p.colors = opts.colors;
    const cap = p.capacity;
    const withHomes = !!(opts && opts.homes);
    const rng = mulberry32(opts && opts.seed !== undefined ? opts.seed : n * 9973 + 17);
    const total = p.colors + p.empty;
    let tubes = null;
    let homes = null;
    for (let attempt = 0; attempt < 80; attempt++) {
      const pool = [];
      for (let c = 0; c < p.colors; c++) for (let k = 0; k < cap; k++) pool.push(c);
      shuffle(pool, rng);
      const filled = [];
      for (let t = 0; t < p.colors; t++) filled.push(pool.slice(t * cap, (t + 1) * cap));
      if (withHomes) {
        // доми й стартові купки розкидані по планетах незалежно: стая рідко стартує вдома
        homes = shuffle([...Array(p.colors).keys()].concat(Array(p.empty).fill(-1)), rng);
        const slots = shuffle([...Array(total).keys()], rng).slice(0, p.colors);
        tubes = Array.from({ length: total }, () => []);
        slots.forEach((s, k) => { tubes[s] = filled[k]; });
        if (tubes.some((t, i) => full(t, cap) && t[0] === homes[i])) continue;
      } else {
        tubes = filled.concat(Array.from({ length: p.empty }, () => []));
        // одразу зібраних колб на старті не має бути
        if (tubes.some((t) => full(t, cap))) continue;
      }
      if (solve(tubes, cap, Object.assign({}, opts, { homes }))) break;
    }
    return { tubes, capacity: cap, colors: p.colors, homes };
  }

  // Головоломка дня: однакова для всіх у цю дату ('2026-10-07').
  // Складність росте від понеділка (6 видів) до суботи (8); неділя — «правило дня»: домашні планети, 7 видів.
  function generateDaily(dateKey) {
    let h = 2166136261;
    for (const ch of 'orbit-daily:' + dateKey) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const dow = new Date(dateKey + 'T12:00:00').getDay(); // 0 — неділя
    const colors = [7, 6, 6, 7, 7, 8, 8][dow];
    return generate(1, { group: true, colors, seed: h >>> 0, homes: dow === 0 });
  }

  root.SSLevels = { generate, generateDaily, solve, bestSolve, bestSolveSteps, isSolved, CAPACITY };
})(typeof window !== 'undefined' ? window : globalThis);
