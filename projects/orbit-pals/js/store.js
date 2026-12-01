// Збережений прогрес і економіка: відкриті рівні, зірки, монети, налаштування, кеш еталонів.
// Сховище: спершу localStorage; після ініціалізації порталу — його модуль (useBackend),
// на CrazyGames це SDK.data, що синхронізується з акаунтом гравця.
window.SSStore = (function () {
  'use strict';

  const KEY = 'orbit-pals.v1';
  // ключі робочої назви гри (Slime Sort) — прогрес переносимо
  const LEGACY_KEYS = ['slime-sort.v3'];
  const START_COINS = 50;

  // Ціни й нагороди — в одному місці, щоб легко балансувати
  const PRICES = { hint: 25, planet: 50, labBase: 100, labStep: 25 };
  const REWARD = { firstClear: 10, perStar: 5, replay: 3, adCoins: 20, allStarsFragmentCoins: 50 };
  // Щоденна серія: нагорода за 1-й…7-й день циклу; на 7-й — ще й зоряний Pal
  const DAILY_REWARDS = [30, 35, 40, 45, 50, 60, 100];
  const FRAGMENTS_PER_STAR = 5;

  // Космічне колесо: сектор = приз; w — шанс у відсотках і водночас ширина сектора на колесі (чесно)
  const WHEEL = [
    { kind: 'coins', n: 20, w: 22 },
    { kind: 'hint', n: 1, w: 18 },
    { kind: 'coins', n: 40, w: 16 },
    { kind: 'fragment', n: 1, w: 12 },
    { kind: 'planet', n: 1, w: 10 },
    { kind: 'coins', n: 60, w: 10 },
    { kind: 'hint', n: 2, w: 7 },
    { kind: 'coins', n: 100, w: 5 },
  ];
  const WHEEL_AD_SPINS = 3;

  // Домашня планета. Щастя падає на HOME.decay за годину; кожен мешканець приносить до HOME.rate монет/год:
  // повністю — коли щасливі, чверть — коли сумні. Скарбничка тримає максимум HOME.capHours годин доходу.
  const HOME = { decay: 4, feed: 25, rate: 0.5, capHours: 12, jellyPrice: 15, maxResidents: 14 };

  // Магазин стилів планет: ціни тем (вигляд — у space.js)
  const THEME_PRICES = { classic: 0, ice: 300, garden: 400, candy: 500, lava: 700, crystal: 900, gold: 1500 };

  // Локальна дата 'YYYY-MM-DD' — нова головоломка з'являється опівночі за часом гравця
  function dateKey(d) {
    const x = d || new Date();
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }
  function shiftKey(key, days) {
    const d = new Date(key + 'T12:00:00');
    d.setDate(d.getDate() + days);
    return dateKey(d);
  }
  const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);

  const local = {
    getItem: (k) => {
      try { return localStorage.getItem(k); } catch (e) { return null; }
    },
    setItem: (k, v) => {
      try { localStorage.setItem(k, v); } catch (e) { /* приватний режим */ }
    },
  };
  let backend = local;

  // pals — створені гібриди «тіло-риса» (базові 9 є завжди); equip — який вигляд носить кожен колір
  // daily: last — дата останнього пройденого виклику, streak — серія, days — зірки по датах
  // starPals — кольори, для яких відкрито зоряний вигляд; equipStar — які з них вдягнуті
  const defaults = () => ({
    unlocked: 1, stars: {}, par: {}, coins: START_COINS, musicVol: 0.7, sfxVol: 0.8, pals: [], equip: {},
    daily: { last: null, streak: 0, best: 0, days: {} }, starPals: [], equipStar: {},
    // запас (стартовий набір — і для тих, хто вже грав) і зоряні уламки
    items: { hint: 3, planet: 1 }, fragments: 0,
    // колесо: день останнього обертання, чи використано безкоштовне, скільки обертань за рекламу
    wheel: { day: null, free: false, ads: 0 },
    // домашня планета: щастя 0..100, час останнього розрахунку, накопичені монети (дробові), зоряне желе
    home: { happy: 60, t: 0, bank: 0, jelly: 3 },
    // стилі планет: куплені теми й обрана
    themes: ['classic'], theme: 'classic',
  });

  function normalize(obj) {
    const d = Object.assign(defaults(), obj || {});
    d.daily = Object.assign(defaults().daily, d.daily || {});
    d.items = Object.assign(defaults().items, d.items || {});
    d.wheel = Object.assign(defaults().wheel, d.wheel || {});
    d.home = Object.assign(defaults().home, d.home || {});
    // старі перемикачі -> гучність
    if (d.muted) d.sfxVol = 0;
    if (d.musicMuted) d.musicVol = 0;
    delete d.muted;
    delete d.musicMuted;
    return d;
  }

  function parse(raw) {
    try { return JSON.parse(raw); } catch (e) { return null; }
  }

  function loadLocal() {
    let raw = local.getItem(KEY);
    for (const k of LEGACY_KEYS) raw = raw || local.getItem(k);
    if (raw) return normalize(parse(raw));
    // перенесення прогресу з найпершої версії
    const old = parse(local.getItem('slime-sort.v2') || 'null');
    const d = defaults();
    if (old) {
      d.unlocked = Math.max(1, old.level || 1);
      if (old.muted) d.sfxVol = 0;
      if (old.musicMuted) d.musicVol = 0;
    }
    return d;
  }

  const data = loadLocal();
  const listeners = [];

  function save() {
    backend.setItem(KEY, JSON.stringify(data));
  }

  // Прогрес, перенесений зі старих ключів, одразу записуємо під новий ключ
  if (!local.getItem(KEY)) save();

  function emit() {
    listeners.forEach((fn) => fn(data));
  }

  return {
    data,
    PRICES,
    REWARD,
    save,
    onChange(fn) { listeners.push(fn); },
    // Переключитися на сховище порталу. Якщо там уже є прогрес — він головний;
    // якщо порожньо — переносимо туди локальний.
    useBackend(b) {
      if (!b) return;
      backend = b;
      let raw = null;
      try { raw = b.getItem(KEY); } catch (e) { raw = null; }
      const remote = raw && parse(raw);
      if (remote) {
        const fresh = normalize(remote);
        Object.keys(data).forEach((k) => { delete data[k]; });
        Object.assign(data, fresh);
        emit();
      } else {
        save();
      }
    },
    addCoins(n) {
      data.coins += n;
      save();
      emit();
    },
    // true — списали; false — не вистачає
    spend(n) {
      if (data.coins < n) return false;
      data.coins -= n;
      save();
      emit();
      return true;
    },
    starsOf: (level) => data.stars[level] || 0,
    isNewPlayer: () => data.unlocked <= 1 && !Object.keys(data.stars).length,
    // ---------- запас і зоряні уламки ----------
    itemCount: (k) => data.items[k] || 0,
    // true — використано з запасу
    useItem(k) {
      if (!data.items[k]) return false;
      data.items[k]--;
      save();
      emit();
      return true;
    },
    // Уламки: кожні FRAGMENTS_PER_STAR — новий зоряний Pal (випадковий ще не відкритий колір);
    // коли відкриті всі 9 — уламки йдуть монетами. Повертає колір нового Pal або null.
    _addFragments(n, res) {
      data.fragments += n;
      res.fragments += n;
      while (data.fragments >= FRAGMENTS_PER_STAR) {
        data.fragments -= FRAGMENTS_PER_STAR;
        const free = [];
        for (let c = 0; c < 9; c++) if (!data.starPals.includes(c)) free.push(c);
        if (!free.length) {
          data.coins += REWARD.allStarsFragmentCoins;
          res.coins += REWARD.allStarsFragmentCoins;
          continue;
        }
        const c = free[Math.floor(Math.random() * free.length)];
        data.starPals.push(c);
        data.equipStar[c] = true;
        if (res.starPal === null) res.starPal = c;
      }
    },
    _addJelly(n, res) {
      data.home.jelly += n;
      res.items.jelly = (res.items.jelly || 0) + n;
    },
    _addItem(k, n, res) {
      data.items[k] = (data.items[k] || 0) + n;
      res.items[k] = (res.items[k] || 0) + n;
    },
    // Записує результат рівня. Повертає { coins, items: {hint, planet}, fragments, starPal }.
    // Перше проходження кожного 5-го рівня — +1 підказка, кожного 10-го — +1 планета;
    // перші 3★ на рівні з домашніми планетами — +1 зоряний уламок.
    completeLevel(level, stars, homes) {
      const prev = data.stars[level] || 0;
      const res = { coins: 0, items: {}, fragments: 0, starPal: null };
      if (!prev) res.coins = REWARD.firstClear + stars * REWARD.perStar;
      else if (stars > prev) res.coins = (stars - prev) * REWARD.perStar;
      else res.coins = REWARD.replay;
      if (!prev) this._addJelly(1, res);
      if (!prev && level % 5 === 0) this._addItem('hint', 1, res);
      if (!prev && level % 10 === 0) this._addItem('planet', 1, res);
      data.stars[level] = Math.max(prev, stars);
      data.unlocked = Math.max(data.unlocked, level + 1);
      data.coins += res.coins;
      if (homes && stars === 3 && prev < 3) this._addFragments(1, res);
      save();
      emit();
      return res;
    },
    // ---------- лабораторія ----------
    ownsPal: (c, a) => c === a || data.pals.includes(c + '-' + a),
    palCount: () => 9 + data.pals.length,
    labPrice: () => PRICES.labBase + PRICES.labStep * data.pals.length,
    // true — створено (монети списано, новий Pal одразу вдягнуто)
    createPal(c, a) {
      if (c === a || data.pals.includes(c + '-' + a)) return false;
      const price = PRICES.labBase + PRICES.labStep * data.pals.length;
      if (data.coins < price) return false;
      data.coins -= price;
      data.pals.push(c + '-' + a);
      data.equip[c] = a;
      save();
      emit();
      return true;
    },
    equipped: (c) => (data.equip[c] === undefined ? c : data.equip[c]),
    equip(c, a) {
      data.equip[c] = a;
      save();
      emit();
    },
    // ---------- щоденний виклик ----------
    DAILY_REWARDS,
    FRAGMENTS_PER_STAR,
    dateKey,
    shiftKey,
    // Стан на сьогодні: пройдено, жива серія, чи можна врятувати (пропущено рівно один день)
    dailyInfo(today) {
      const d = data.daily;
      const gap = d.last ? daysBetween(d.last, today) : Infinity;
      const alive = gap <= 1;
      const streak = alive ? d.streak : 0;
      return {
        doneToday: gap === 0,
        streak,
        best: d.best,
        canRescue: gap === 2 && d.streak > 0,
        atRisk: gap === 2 ? d.streak : 0,
        // який день 7-денного циклу буде, якщо пройти сьогодні
        nextDay: (streak % 7) + 1,
        todayStars: d.days[today] || 0,
      };
    },
    // Порятунок серії: вважаємо, що вчора виклик пройдено
    rescueStreak(today) {
      if (!this.dailyInfo(today).canRescue) return false;
      data.daily.last = shiftKey(today, -1);
      save();
      emit();
      return true;
    },
    completeDaily(today, stars) {
      const d = data.daily;
      const info = this.dailyInfo(today);
      if (info.doneToday) {
        d.days[today] = Math.max(d.days[today] || 0, stars);
        save();
        return { coins: 0, repeat: true, streak: d.streak, day: ((d.streak - 1) % 7) + 1, starPal: null, items: {}, fragments: 0 };
      }
      const streak = info.streak + 1;
      const day = ((streak - 1) % 7) + 1;
      const coins = DAILY_REWARDS[day - 1];
      let starPal = null;
      if (day === 7) {
        // наступний ще не відкритий колір, порядок — від дати, щоб у різних гравців були різні
        const free = [];
        for (let c = 0; c < 9; c++) if (!data.starPals.includes(c)) free.push(c);
        if (free.length) {
          let h = 0;
          for (const ch of today) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
          starPal = free[h % free.length];
          data.starPals.push(starPal);
          data.equipStar[starPal] = true;
        }
      }
      d.last = today;
      d.streak = streak;
      d.best = Math.max(d.best, streak);
      d.days[today] = stars;
      data.coins += coins;
      // крім монет: 3-й день — підказка, 5-й — планета, щодня — зоряний уламок
      const res = { coins, repeat: false, streak, day, starPal, items: {}, fragments: 0 };
      this._addJelly(3, res);
      if (day === 3) this._addItem('hint', 1, res);
      if (day === 5) this._addItem('planet', 1, res);
      this._addFragments(1, res);
      if (res.starPal === null) res.starPal = starPal;
      save();
      emit();
      return res;
    },
    ownsStar: (c) => data.starPals.includes(c),
    starWorn: (c) => data.starPals.includes(c) && !!data.equipStar[c],
    toggleStar(c) {
      if (!data.starPals.includes(c)) return;
      data.equipStar[c] = !data.equipStar[c];
      save();
      emit();
    },
    // ---------- космічне колесо ----------
    WHEEL,
    WHEEL_AD_SPINS,
    wheelInfo(today) {
      const w = data.wheel;
      const sameDay = w.day === today;
      return { free: !sameDay || !w.free, adsLeft: sameDay ? Math.max(0, WHEEL_AD_SPINS - w.ads) : WHEEL_AD_SPINS };
    },
    // Обертання: виграшний сектор обирається тут (за вагами), колесо лише докручується до нього.
    // Повертає { index, prize, res } або null, якщо обертань не лишилось.
    spinWheel(today, viaAd) {
      const info = this.wheelInfo(today);
      if (viaAd ? info.adsLeft <= 0 : !info.free) return null;
      const w = data.wheel;
      if (w.day !== today) {
        w.day = today;
        w.free = false;
        w.ads = 0;
      }
      if (viaAd) w.ads++;
      else w.free = true;
      let roll = Math.random() * WHEEL.reduce((a, x) => a + x.w, 0);
      let index = 0;
      while (roll >= WHEEL[index].w && index < WHEEL.length - 1) roll -= WHEEL[index++].w;
      const prize = WHEEL[index];
      const res = { coins: 0, items: {}, fragments: 0, starPal: null };
      if (prize.kind === 'coins') {
        data.coins += prize.n;
        res.coins = prize.n;
      } else if (prize.kind === 'fragment') {
        this._addFragments(prize.n, res);
      } else {
        this._addItem(prize.kind, prize.n, res);
      }
      save();
      emit();
      return { index, prize, res };
    },
    // ---------- стилі планет ----------
    THEME_PRICES,
    ownsTheme: (id) => data.themes.includes(id),
    // купити (якщо ще немає) й одразу обрати; false — не вистачає монет
    buyTheme(id) {
      if (data.themes.includes(id)) return true;
      const price = THEME_PRICES[id];
      if (price === undefined || data.coins < price) return false;
      data.coins -= price;
      data.themes.push(id);
      data.theme = id;
      save();
      emit();
      return true;
    },
    setTheme(id) {
      if (!data.themes.includes(id)) return;
      data.theme = id;
      save();
      emit();
    },
    // ---------- домашня планета ----------
    HOME,
    // Мешканці: 9 базових видів (у вибраному вигляді) + створені гібриди; не більше HOME.maxResidents
    residents() {
      const list = [];
      for (let c = 0; c < 9; c++) list.push({ c, a: this.equipped(c), star: this.starWorn(c) });
      for (const key of data.pals.slice().reverse()) {
        if (list.length >= HOME.maxResidents) break;
        const [c, a] = key.split('-').map(Number);
        if (this.equipped(c) === a) continue; // цей вигляд уже є серед базових
        list.push({ c, a, star: false });
      }
      return list;
    },
    // Дорахувати щастя й монети за час, що минув (зокрема поки гру було закрито)
    homeTick(nowMs) {
      const h = data.home;
      const t = nowMs || Date.now();
      if (!h.t) h.t = t;
      const hours = Math.max(0, (t - h.t) / 3600000);
      if (hours > 0) {
        const h0 = h.happy;
        const h1 = Math.max(0, h0 - HOME.decay * hours);
        // середнє щастя за проміжок (лінійне падіння, далі нуль)
        let avg;
        if (h0 - HOME.decay * hours >= 0) avg = (h0 + h1) / 2;
        else {
          const tz = h0 / HOME.decay;
          avg = (h0 / 2) * (tz / hours);
        }
        const n = this.residents().length;
        h.bank = Math.min(n * HOME.rate * HOME.capHours, h.bank + n * HOME.rate * hours * (0.25 + 0.75 * avg / 100));
        h.happy = h1;
        h.t = t;
        save();
      }
      return { happy: h.happy, bank: Math.floor(h.bank), jelly: h.jelly, cap: this.residents().length * HOME.rate * HOME.capHours };
    },
    feedHome() {
      this.homeTick();
      const h = data.home;
      if (h.jelly <= 0) return false;
      h.jelly--;
      h.happy = Math.min(100, h.happy + HOME.feed);
      save();
      emit();
      return true;
    },
    buyJelly() {
      if (data.coins < HOME.jellyPrice) return false;
      data.coins -= HOME.jellyPrice;
      data.home.jelly++;
      save();
      emit();
      return true;
    },
    collectHome() {
      this.homeTick();
      const n = Math.floor(data.home.bank);
      if (n <= 0) return 0;
      data.home.bank -= n;
      data.coins += n;
      save();
      emit();
      return n;
    },
    getPar: (level) => data.par[level],
    setPar(level, par) {
      data.par[level] = par;
      save();
    },
    setSetting(k, v) {
      data[k] = v;
      save();
    },
  };
})();
