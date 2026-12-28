/* Tinker Bench v3.0 — retention.js
 * Động cơ giữ chân người chơi D7–D14–D30 (TB.Retention).
 *
 * Toàn bộ tên khóa/cấu hình lấy trực tiếp từ TB.DATA (data.js):
 *   WORKSHOP_TIERS, LOGIN_CALENDAR, STREAK_MILESTONES,
 *   DAILY_QUEST_TEMPLATES, WEEKLY_CONTRACT_TEMPLATES, ACHIEVEMENTS,
 *   MASTERY_TIERS, GADGET_ORDER.
 *
 * Trạng thái bổ sung vào state (tương thích ngược với save cũ):
 *   workshopTier : 'home' | 'street' | 'hitech'
 *   login        : { streak, totalDays, lastDate, claimedToday, cycleDay, claimedMilestones }
 *   dailyQuests  : { date, items }
 *   weeklyQuests : { weekKey, items }
 *   achievements : { claimed, notified }   // notified: đã hiện toast, tránh lặp
 *   mastery      : { [gadgetType]: số đơn hoàn thành }
 *   stats        : { sRanks, paintSold, speedJobs, reconnects, marketBuys, dailyBoxes, vipJobs }
 *
 * Sự kiện cho recordEvent(state, eventType, payload):
 *   'job_done'      { type|gadgetType, errors|mistakes, perfect, coins|reward|earned|payout,
 *                     speed, vip, grade|rank, sRank, dailyBox, count }
 *                   -> jobs_done, perfect_jobs (errors === 0 hoặc perfect: true),
 *                      coins_earned, mastery[type] + các chỉ số speed/vip/sRanks/dailyBoxes
 *   'vip_job'       như 'job_done' nhưng tự bật cờ vip
 *   'speed_job'     như 'job_done' nhưng tự bật cờ speed
 *   'daily_box'     như 'job_done' nhưng tự bật cờ dailyBox
 *   'part_replaced' { count } -> parts_replaced
 *   'reconnect'     { count } -> reconnects (nhiệm vụ) + stats.reconnects
 *   'coins_earned'  { amount|coins|earned } -> coins_earned (thu nhập ngoài đơn)
 *   'market_flip'   { count } -> market_flips (đã sửa xong và bán máy từ chợ)
 *   'market_buy'    { count } -> stats.marketBuys (mua máy hỏng từ chợ)
 *   'paint_sold'    { count } -> stats.paintSold
 *   's_rank'        { count } -> stats.sRanks
 *
 * Mỗi đơn hoàn thành chỉ gọi ĐÚNG MỘT lần recordEvent('job_done', ...) (hoặc
 * 'vip_job' / 'speed_job' / 'daily_box'); không gọi trùng cả hai.
 */
(function () {
  'use strict';

  const TB = (window.TB = window.TB || {});
  const DATA = TB.DATA || {};

  const WORKSHOP_TIERS = Array.isArray(DATA.WORKSHOP_TIERS) ? DATA.WORKSHOP_TIERS : [];
  const LOGIN_CALENDAR = Array.isArray(DATA.LOGIN_CALENDAR) ? DATA.LOGIN_CALENDAR : [];
  const STREAK_MILESTONES = Array.isArray(DATA.STREAK_MILESTONES) ? DATA.STREAK_MILESTONES : [];
  const DAILY_QUEST_TEMPLATES = Array.isArray(DATA.DAILY_QUEST_TEMPLATES) ? DATA.DAILY_QUEST_TEMPLATES : [];
  const WEEKLY_CONTRACT_TEMPLATES = Array.isArray(DATA.WEEKLY_CONTRACT_TEMPLATES) ? DATA.WEEKLY_CONTRACT_TEMPLATES : [];
  const ACHIEVEMENTS = Array.isArray(DATA.ACHIEVEMENTS) ? DATA.ACHIEVEMENTS : [];
  const MASTERY_TIERS = Array.isArray(DATA.MASTERY_TIERS) ? DATA.MASTERY_TIERS : [];
  const GADGET_ORDER = Array.isArray(DATA.GADGET_ORDER) ? DATA.GADGET_ORDER : [];

  const DAILY_QUEST_COUNT = 3;
  const WEEKLY_QUEST_COUNT = 3;
  const LOGIN_CYCLE_DAYS = 7;
  const DEFAULT_WORKSHOP_TIER = 'home';
  const STAT_KEYS = ['sRanks', 'paintSold', 'speedJobs', 'reconnects', 'marketBuys', 'dailyBoxes', 'vipJobs'];

  /* ============================================================
     TIỆN ÍCH
     ============================================================ */

  function isPlainObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function nonNegInt(v, fallback) {
    const n = Number(v);
    if (!isFinite(n) || n <= 0) return fallback !== undefined ? fallback : 0;
    return Math.floor(n);
  }

  function firstFiniteNumber() {
    for (let i = 0; i < arguments.length; i++) {
      const v = arguments[i];
      if (v === undefined || v === null || v === '') continue;
      const n = Number(v);
      if (isFinite(n)) return n;
    }
    return undefined;
  }

  /* ---------- Ngày tháng (theo giờ địa phương) ---------- */

  function localDateKey(d) {
    const dt = d instanceof Date ? d : new Date();
    return dt.getFullYear() + '-' + pad2(dt.getMonth() + 1) + '-' + pad2(dt.getDate());
  }

  // Trả về 'YYYY-MM-DD' nếu hợp lệ, ngược lại null.
  function normalizeDateKey(v) {
    if (typeof v !== 'string') return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.trim());
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (y < 1970 || y > 9999 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    const dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return m[1] + '-' + m[2] + '-' + m[3];
  }

  // Số ngày tuyệt đối (UTC) từ khóa 'YYYY-MM-DD' — an toàn với DST.
  function dayNumber(key) {
    const k = normalizeDateKey(key);
    if (!k) return null;
    const p = k.split('-');
    return Math.floor(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2])) / 86400000);
  }

  // Khóa tuần ISO 8601 theo ngày địa phương, dạng 'YYYY-Www'.
  function isoWeekKey(d) {
    const dt = d instanceof Date ? d : new Date();
    const date = new Date(Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()));
    const dayNum = date.getUTCDay() || 7; // Thứ 2 = 1 ... Chủ nhật = 7
    date.setUTCDate(date.getUTCDate() + 4 - dayNum); // Thứ 5 của tuần ISO
    const isoYear = date.getUTCFullYear();
    const yearStart = new Date(Date.UTC(isoYear, 0, 1));
    const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
    return isoYear + '-W' + pad2(weekNo);
  }

  /* ---------- Chọn ngẫu nhiên có hạt giống (ổn định theo ngày/tuần) ---------- */

  function hashString(str) {
    let h = 2166136261 >>> 0;
    const s = String(str);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pickQuestTemplates(templates, count, seedKey) {
    const arr = templates.slice();
    const rnd = mulberry32(hashString(seedKey));
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr.slice(0, Math.min(count, arr.length));
  }

  /* ============================================================
     1) ensureState — khởi tạo tương thích ngược
     ============================================================ */

  function ensureState(state) {
    if (!isPlainObject(state)) return state;

    // --- workshopTier ---
    let tierOk = false;
    for (let i = 0; i < WORKSHOP_TIERS.length; i++) {
      if (WORKSHOP_TIERS[i].id === state.workshopTier) { tierOk = true; break; }
    }
    if (!tierOk) state.workshopTier = DEFAULT_WORKSHOP_TIER;

    // --- login ---
    const rawLogin = isPlainObject(state.login) ? state.login : {};
    const login = Object.assign({
      streak: 0,
      totalDays: 0,
      lastDate: null,
      claimedToday: false,
      cycleDay: 1,
      claimedMilestones: []
    }, rawLogin);

    login.streak = nonNegInt(login.streak);
    login.totalDays = nonNegInt(login.totalDays);
    login.lastDate = normalizeDateKey(login.lastDate);
    login.claimedToday = login.claimedToday === true;

    let cycle = Math.floor(Number(login.cycleDay));
    if (!isFinite(cycle) || cycle < 1 || cycle > LOGIN_CYCLE_DAYS) {
      cycle = login.streak > 0 ? ((login.streak - 1) % LOGIN_CYCLE_DAYS) + 1 : 1;
    }
    login.cycleDay = cycle;

    const validMilestoneDays = STREAK_MILESTONES.map(function (m) { return m.days; });
    const claimedMilestones = [];
    if (Array.isArray(rawLogin.claimedMilestones)) {
      for (let i = 0; i < rawLogin.claimedMilestones.length; i++) {
        const d = Math.floor(Number(rawLogin.claimedMilestones[i]));
        if (validMilestoneDays.indexOf(d) !== -1 && claimedMilestones.indexOf(d) === -1) {
          claimedMilestones.push(d);
        }
      }
    }
    claimedMilestones.sort(function (a, b) { return a - b; });
    login.claimedMilestones = claimedMilestones;
    state.login = login;

    // --- dailyQuests / weeklyQuests ---
    const rawDaily = isPlainObject(state.dailyQuests) ? state.dailyQuests : {};
    state.dailyQuests = {
      date: normalizeDateKey(rawDaily.date),
      items: Array.isArray(rawDaily.items) ? rawDaily.items.slice() : []
    };

    const rawWeekly = isPlainObject(state.weeklyQuests) ? state.weeklyQuests : {};
    const wk = typeof rawWeekly.weekKey === 'string' ? rawWeekly.weekKey.trim() : '';
    state.weeklyQuests = {
      weekKey: /^\d{4}-W\d{2}$/.test(wk) ? wk : null,
      items: Array.isArray(rawWeekly.items) ? rawWeekly.items.slice() : []
    };

    // --- achievements ---
    const rawAch = isPlainObject(state.achievements) ? state.achievements : {};
    const validAchIds = ACHIEVEMENTS.map(function (a) { return a.id; });
    state.achievements = {
      claimed: cleanIdList(rawAch.claimed, validAchIds),
      notified: cleanIdList(rawAch.notified, validAchIds)
    };

    // --- mastery ---
    const rawMastery = isPlainObject(state.mastery) ? state.mastery : {};
    const mastery = {};
    for (let i = 0; i < GADGET_ORDER.length; i++) {
      const type = GADGET_ORDER[i];
      const c = nonNegInt(rawMastery[type]);
      if (c > 0) mastery[type] = c;
    }
    state.mastery = mastery;

    // --- stats ---
    const rawStats = isPlainObject(state.stats) ? state.stats : {};
    const stats = {};
    for (let i = 0; i < STAT_KEYS.length; i++) {
      stats[STAT_KEYS[i]] = nonNegInt(rawStats[STAT_KEYS[i]]);
    }
    state.stats = stats;

    return state;
  }

  function cleanIdList(list, validIds) {
    const out = [];
    if (!Array.isArray(list)) return out;
    for (let i = 0; i < list.length; i++) {
      const id = list[i];
      if (typeof id === 'string' && validIds.indexOf(id) !== -1 && out.indexOf(id) === -1) out.push(id);
    }
    return out;
  }

  /* ============================================================
     2) checkDailyLogin — điểm danh theo ngày địa phương
     ============================================================ */

  // Trả về state.login (đã chuẩn hóa). Gọi nhiều lần trong cùng ngày không đổi gì.
  function checkDailyLogin(state) {
    if (!isPlainObject(state)) return null;
    ensureState(state);

    const login = state.login;
    const today = localDateKey(new Date());
    const todayNum = dayNumber(today);
    const lastNum = dayNumber(login.lastDate);

    // Lần đầu điểm danh (hoặc lastDate hỏng): bắt đầu chuỗi mới.
    if (lastNum === null) {
      login.streak = 1;
      login.totalDays = nonNegInt(login.totalDays) + 1;
      login.lastDate = today;
      login.cycleDay = 1;
      login.claimedToday = false;
      return login;
    }

    const diff = todayNum - lastNum;

    if (diff > 0) {
      // Ngày mới: hôm qua thì tăng chuỗi, cách quãng thì về 1.
      login.streak = diff === 1 ? Math.max(1, nonNegInt(login.streak) + 1) : 1;
      login.totalDays = nonNegInt(login.totalDays) + 1;
      login.lastDate = today;
      login.cycleDay = ((login.streak - 1) % LOGIN_CYCLE_DAYS) + 1;
      login.claimedToday = false;
    } else if (diff === 0) {
      // Cùng ngày: giữ nguyên, chỉ đảm bảo bất biến cycleDay.
      if (login.streak < 1) login.streak = 1;
      if (login.totalDays < 1) login.totalDays = 1;
      login.cycleDay = ((login.streak - 1) % LOGIN_CYCLE_DAYS) + 1;
    }
    // diff < 0: đồng hồ bị lùi ngày -> không mở ngày mới, tránh nhận thưởng lặp.

    return login;
  }

  /* ============================================================
     3) ensureQuests — 3 nhiệm vụ ngày + 3 hợp đồng tuần
     ============================================================ */

  function buildQuestItem(tpl) {
    return {
      id: tpl.id,
      title: tpl.title,
      desc: tpl.desc,
      metric: tpl.metric,
      target: Math.max(1, Math.floor(Number(tpl.target) || 1)),
      icon: tpl.icon,
      reward: {
        coins: Math.max(0, Math.round(Number(tpl.reward && tpl.reward.coins) || 0)),
        gems: Math.max(0, Math.round(Number(tpl.reward && tpl.reward.gems) || 0))
      },
      progress: 0,
      claimed: false
    };
  }

  // Giữ tiến độ đã lưu nếu danh sách hợp lệ; trả về null nếu cần sinh lại.
  function normalizeQuestItems(items, templates, expectedCount) {
    if (!Array.isArray(items) || items.length !== expectedCount) return null;
    const byId = {};
    for (let i = 0; i < templates.length; i++) byId[templates[i].id] = templates[i];

    const seen = {};
    const out = [];
    for (let i = 0; i < items.length; i++) {
      const raw = items[i];
      if (!isPlainObject(raw)) return null;
      const tpl = byId[raw.id];
      if (!tpl || seen[tpl.id]) return null;
      seen[tpl.id] = true;
      const item = buildQuestItem(tpl);
      item.progress = Math.min(item.target, nonNegInt(raw.progress));
      item.claimed = raw.claimed === true;
      out.push(item);
    }
    return out;
  }

  function ensureQuests(state) {
    if (!isPlainObject(state)) return state;
    ensureState(state);

    const now = new Date();
    const today = localDateKey(now);
    const week = isoWeekKey(now);

    // --- Nhiệm vụ ngày ---
    let dailyItems = null;
    if (state.dailyQuests.date === today) {
      dailyItems = normalizeQuestItems(state.dailyQuests.items, DAILY_QUEST_TEMPLATES, DAILY_QUEST_COUNT);
    }
    if (!dailyItems) {
      dailyItems = pickQuestTemplates(DAILY_QUEST_TEMPLATES, DAILY_QUEST_COUNT, 'daily|' + today).map(buildQuestItem);
      state.dailyQuests.date = today;
    }
    state.dailyQuests.items = dailyItems;

    // --- Hợp đồng tuần (tuần ISO) ---
    let weeklyItems = null;
    if (state.weeklyQuests.weekKey === week) {
      weeklyItems = normalizeQuestItems(state.weeklyQuests.items, WEEKLY_CONTRACT_TEMPLATES, WEEKLY_QUEST_COUNT);
    }
    if (!weeklyItems) {
      weeklyItems = pickQuestTemplates(WEEKLY_CONTRACT_TEMPLATES, WEEKLY_QUEST_COUNT, 'weekly|' + week).map(buildQuestItem);
      state.weeklyQuests.weekKey = week;
    }
    state.weeklyQuests.items = weeklyItems;

    return state;
  }

  /* ============================================================
     4) recordEvent — ghi nhận sự kiện, cập nhật tiến độ
     ============================================================ */

  const EVENT_ALIASES = {
    job: 'job_done',
    job_completed: 'job_done',
    order_done: 'job_done',
    order_completed: 'job_done',
    repair_done: 'job_done',
    vip_order: 'vip_job',
    vip_order_done: 'vip_job',
    vip_completed: 'vip_job',
    speed: 'speed_job',
    speed_order: 'speed_job',
    speed_run: 'speed_job',
    dailybox: 'daily_box',
    open_daily_box: 'daily_box',
    daily_gift: 'daily_box',
    replace: 'part_replaced',
    part_replace: 'part_replaced',
    replacement: 'part_replaced',
    reconnected: 'reconnect',
    reconnect_fix: 'reconnect',
    earn: 'coins_earned',
    earn_coins: 'coins_earned',
    flip: 'market_flip',
    market_sale: 'market_flip',
    sell_market: 'market_flip',
    market_purchase: 'market_buy',
    buy_market: 'market_buy',
    paint: 'paint_sold',
    sell_paint: 'paint_sold',
    srank: 's_rank',
    rank_s: 's_rank'
  };

  const JOB_EVENT_FLAGS = {
    job_done: {},
    vip_job: { vip: true },
    speed_job: { speed: true },
    daily_box: { dailyBox: true }
  };

  function eventCount(payload, fallback) {
    const raw = payload && payload.count !== undefined ? Number(payload.count) : fallback;
    if (!isFinite(raw)) return fallback;
    return Math.max(0, Math.min(10000, Math.round(raw)));
  }

  function addInc(bucket, key, amount) {
    if (!(amount > 0)) return;
    bucket[key] = (bucket[key] || 0) + amount;
  }

  function applyQuestProgress(items, questInc) {
    if (!Array.isArray(items)) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const delta = questInc[item.metric] || 0;
      if (delta > 0 && !item.claimed) {
        item.progress = Math.min(item.target, nonNegInt(item.progress) + delta);
      }
    }
  }

  // Trả về mảng thông báo toast cho các thành tựu vừa đạt đủ điều kiện (chưa báo lần nào).
  function recordEvent(state, eventType, payload) {
    if (!isPlainObject(state)) return [];
    ensureState(state);
    ensureQuests(state);

    const p = isPlainObject(payload) ? payload : {};
    const rawName = String(eventType === undefined || eventType === null ? '' : eventType)
      .trim().toLowerCase().replace(/[\s-]+/g, '_');
    const name = EVENT_ALIASES[rawName] || rawName;

    // Gia số theo metric nhiệm vụ / stats / mastery
    const inc = { quest: {}, stats: {}, mastery: {} };

    if (Object.prototype.hasOwnProperty.call(JOB_EVENT_FLAGS, name)) {
      const forced = JOB_EVENT_FLAGS[name];
      const count = eventCount(p, 1);
      const errors = firstFiniteNumber(p.errors, p.mistakes, p.mistakeCount);
      const perfect = p.perfect === true || p.perfect === 1 || (errors !== undefined && errors === 0);
      const speed = forced.speed === true || p.speed === true || p.speedRun === true || p.speedMode === true || p.mode === 'speed';
      const vip = forced.vip === true || p.vip === true || p.isVip === true || p.vipOrder === true;
      const dailyBox = forced.dailyBox === true || p.dailyBox === true || p.dailyBox === 1 || p.source === 'daily_box';
      const gradeRaw = p.grade !== undefined ? p.grade : p.rank;
      const grade = String(gradeRaw === undefined || gradeRaw === null ? '' : gradeRaw).trim().toUpperCase();
      const sRank = grade === 'S' || p.sRank === true || p.sRank === 'S' || p.sRank === 's';
      const coinsRaw = firstFiniteNumber(p.coins, p.reward, p.earned, p.payout, p.amount, 0);
      const coins = Math.max(0, Math.round(coinsRaw || 0));

      addInc(inc.quest, 'jobs_done', count);
      if (perfect) addInc(inc.quest, 'perfect_jobs', count);
      if (coins > 0) addInc(inc.quest, 'coins_earned', coins);
      if (speed) {
        addInc(inc.quest, 'speed_jobs', count);
        addInc(inc.stats, 'speedJobs', count);
      }
      if (vip) {
        addInc(inc.quest, 'vip_jobs', count);
        addInc(inc.stats, 'vipJobs', count);
      }
      if (sRank) addInc(inc.stats, 'sRanks', count);
      if (dailyBox) addInc(inc.stats, 'dailyBoxes', count);

      const gadgetType = p.gadgetType || p.type || p.gadget || p.deviceType || p.device;
      if (typeof gadgetType === 'string' && GADGET_ORDER.indexOf(gadgetType) !== -1) {
        addInc(inc.mastery, gadgetType, count);
      }
    } else {
      switch (name) {
        case 'part_replaced':
          addInc(inc.quest, 'parts_replaced', eventCount(p, 1));
          break;
        case 'reconnect': {
          const n = eventCount(p, 1);
          addInc(inc.quest, 'reconnects', n);
          addInc(inc.stats, 'reconnects', n);
          break;
        }
        case 'coins_earned': {
          const amt = Math.max(0, Math.round(firstFiniteNumber(p.amount, p.coins, p.earned, p.value, p.payout, 0) || 0));
          addInc(inc.quest, 'coins_earned', amt);
          break;
        }
        case 'market_flip':
          addInc(inc.quest, 'market_flips', eventCount(p, 1));
          break;
        case 'market_buy':
          addInc(inc.stats, 'marketBuys', eventCount(p, 1));
          break;
        case 'paint_sold':
          addInc(inc.stats, 'paintSold', eventCount(p, 1));
          break;
        case 's_rank':
          addInc(inc.stats, 'sRanks', eventCount(p, 1));
          break;
        default:
          // Sự kiện chưa biết: vẫn kiểm tra thành tựu (ví dụ thành tựu ngày đã đủ).
          break;
      }
    }

    // Cập nhật nhiệm vụ ngày + hợp đồng tuần
    applyQuestProgress(state.dailyQuests.items, inc.quest);
    applyQuestProgress(state.weeklyQuests.items, inc.quest);

    // Cập nhật stats
    const statKeys = Object.keys(inc.stats);
    for (let i = 0; i < statKeys.length; i++) {
      const k = statKeys[i];
      state.stats[k] = nonNegInt(state.stats[k]) + inc.stats[k];
    }

    // Cập nhật mastery
    const masteryKeys = Object.keys(inc.mastery);
    for (let i = 0; i < masteryKeys.length; i++) {
      const k = masteryKeys[i];
      if (GADGET_ORDER.indexOf(k) === -1) continue;
      state.mastery[k] = nonNegInt(state.mastery[k]) + inc.mastery[k];
    }

    // Kiểm tra thành tựu mới hoàn thành -> thông báo toast (mỗi thành tựu 1 lần)
    const notices = [];
    for (let i = 0; i < ACHIEVEMENTS.length; i++) {
      const ach = ACHIEVEMENTS[i];
      if (state.achievements.claimed.indexOf(ach.id) !== -1) continue;
      if (state.achievements.notified.indexOf(ach.id) !== -1) continue;
      const prog = computeAchievementProgress(state, ach);
      if (!prog.completed) continue;
      state.achievements.notified.push(ach.id);
      notices.push({
        type: 'achievement',
        id: ach.id,
        achId: ach.id,
        title: ach.title,
        desc: ach.desc,
        icon: ach.icon,
        reward: { coins: ach.reward.coins, gems: ach.reward.gems },
        coins: ach.reward.coins,
        gems: ach.reward.gems,
        message: 'Thành tựu: ' + ach.title
      });
    }

    return notices;
  }

  /* ============================================================
     Tiện ích nhận thưởng
     ============================================================ */

  function failResult(reason) {
    return { ok: false, coins: 0, gems: 0, special: false, title: '', reason: reason || 'unavailable' };
  }

  // Cộng xu/ngọc an toàn (không bao giờ tạo số âm / NaN), trả về số thực nhận.
  function credit(state, coins, gems) {
    const c = Math.max(0, Math.round(Number(coins) || 0));
    const g = Math.max(0, Math.round(Number(gems) || 0));
    state.coins = nonNegInt(state.coins) + c;
    state.gems = nonNegInt(state.gems) + g;
    return { coins: c, gems: g };
  }

  /* ============================================================
     5) Các hàm nhận thưởng — { ok, coins, gems, special, title }
     ============================================================ */

  function claimLoginReward(state) {
    if (!isPlainObject(state)) return failResult('invalid_state');
    checkDailyLogin(state);
    const login = state.login;

    if (login.claimedToday) return failResult('already_claimed');

    const day = Math.max(1, Math.min(LOGIN_CYCLE_DAYS, nonNegInt(login.cycleDay, 1)));
    let entry = null;
    for (let i = 0; i < LOGIN_CALENDAR.length; i++) {
      if (LOGIN_CALENDAR[i].day === day) { entry = LOGIN_CALENDAR[i]; break; }
    }
    if (!entry && LOGIN_CALENDAR.length) entry = LOGIN_CALENDAR[Math.min(day, LOGIN_CALENDAR.length) - 1];
    if (!entry) return failResult('no_reward');

    login.cycleDay = entry.day;
    login.claimedToday = true;
    const got = credit(state, entry.coins, entry.gems);

    return {
      ok: true,
      coins: got.coins,
      gems: got.gems,
      special: entry.special === true,
      title: entry.label || '',
      day: entry.day,
      icon: entry.icon || '🎁',
      reason: null
    };
  }

  function claimStreakMilestone(state, days) {
    if (!isPlainObject(state)) return failResult('invalid_state');
    ensureState(state);

    const d = Math.floor(Number(days));
    let milestone = null;
    for (let i = 0; i < STREAK_MILESTONES.length; i++) {
      if (STREAK_MILESTONES[i].days === d) { milestone = STREAK_MILESTONES[i]; break; }
    }
    if (!milestone) return failResult('invalid_milestone');

    const login = state.login;
    if (login.claimedMilestones.indexOf(d) !== -1) return failResult('already_claimed');
    if (login.streak < milestone.days) return failResult('locked');

    login.claimedMilestones.push(d);
    login.claimedMilestones.sort(function (a, b) { return a - b; });
    const got = credit(state, milestone.coins, milestone.gems);

    return {
      ok: true,
      coins: got.coins,
      gems: got.gems,
      special: false,
      title: milestone.label || '',
      days: milestone.days,
      icon: milestone.icon || '🔥',
      reason: null
    };
  }

  function claimQuest(state, questId, isWeekly) {
    if (!isPlainObject(state)) return failResult('invalid_state');
    ensureQuests(state);

    const weekly = isWeekly === true || isWeekly === 1 || isWeekly === 'weekly';
    const list = weekly ? state.weeklyQuests.items : state.dailyQuests.items;
    const id = String(questId === undefined || questId === null ? '' : questId);

    let item = null;
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === id) { item = list[i]; break; }
    }
    if (!item) return failResult('not_found');
    if (item.claimed) return failResult('already_claimed');
    if (nonNegInt(item.progress) < item.target) return failResult('not_completed');

    item.claimed = true;
    item.progress = item.target;
    const got = credit(state, item.reward.coins, item.reward.gems);

    return {
      ok: true,
      coins: got.coins,
      gems: got.gems,
      special: false,
      title: item.title || '',
      id: item.id,
      weekly: weekly,
      icon: item.icon || '📋',
      reason: null
    };
  }

  function claimAchievement(state, achId) {
    if (!isPlainObject(state)) return failResult('invalid_state');
    ensureState(state);

    const id = String(achId === undefined || achId === null ? '' : achId);
    let ach = null;
    for (let i = 0; i < ACHIEVEMENTS.length; i++) {
      if (ACHIEVEMENTS[i].id === id) { ach = ACHIEVEMENTS[i]; break; }
    }
    if (!ach) return failResult('not_found');
    if (state.achievements.claimed.indexOf(ach.id) !== -1) return failResult('already_claimed');

    const prog = computeAchievementProgress(state, ach);
    if (!prog.completed) return failResult('not_completed');

    state.achievements.claimed.push(ach.id);
    if (state.achievements.notified.indexOf(ach.id) === -1) state.achievements.notified.push(ach.id);
    const got = credit(state, ach.reward.coins, ach.reward.gems);

    return {
      ok: true,
      coins: got.coins,
      gems: got.gems,
      special: false,
      title: ach.title || '',
      id: ach.id,
      day: ach.day,
      icon: ach.icon || '🏅',
      reason: null
    };
  }

  /* ============================================================
     6) Thành tựu, mastery, xưởng & tổng số phần thưởng chờ nhận
     ============================================================ */

  function metricValue(state, metric) {
    const stats = state.stats || {};
    const login = state.login || {};
    switch (metric) {
      case 'days_active': return nonNegInt(login.totalDays);
      case 'streak': return nonNegInt(login.streak);
      case 'reconnects': return nonNegInt(stats.reconnects);
      case 'speed_jobs': return nonNegInt(stats.speedJobs);
      case 'vip_jobs': return nonNegInt(stats.vipJobs);
      case 'market_flips': return nonNegInt(stats.marketBuys);
      case 'market_buys': return nonNegInt(stats.marketBuys);
      case 'paint_sold': return nonNegInt(stats.paintSold);
      case 's_ranks': return nonNegInt(stats.sRanks);
      case 'daily_boxes': return nonNegInt(stats.dailyBoxes);
      default:
        if (Object.prototype.hasOwnProperty.call(stats, metric)) return nonNegInt(stats[metric]);
        if (typeof state[metric] === 'number') return nonNegInt(state[metric]);
        return 0;
    }
  }

  function computeAchievementProgress(state, ach) {
    if (!isPlainObject(ach)) {
      return { id: null, metric: '', value: 0, progress: 0, target: 0, percent: 0, completed: false, claimed: false, claimable: false };
    }
    const target = Math.max(1, Math.floor(Number(ach.target) || 1));
    const value = metricValue(state, ach.metric);
    const progress = Math.min(value, target);
    const claimed = !!(state.achievements && state.achievements.claimed.indexOf(ach.id) !== -1);
    const completed = value >= target;
    return {
      id: ach.id,
      metric: ach.metric,
      value: value,
      progress: progress,
      target: target,
      percent: Math.min(100, Math.round((progress / target) * 100)),
      completed: completed,
      claimed: claimed,
      claimable: completed && !claimed
    };
  }

  // ach: object trong ACHIEVEMENTS hoặc chuỗi id.
  function getAchievementProgress(state, ach) {
    const s = ensureState(isPlainObject(state) ? state : {});
    let def = ach;
    if (typeof ach === 'string') {
      def = null;
      for (let i = 0; i < ACHIEVEMENTS.length; i++) {
        if (ACHIEVEMENTS[i].id === ach) { def = ACHIEVEMENTS[i]; break; }
      }
    }
    return computeAchievementProgress(s, def);
  }

  function getDeviceMastery(state, type) {
    const s = ensureState(isPlainObject(state) ? state : {});
    const key = typeof type === 'string' ? type : '';
    const count = nonNegInt(s.mastery[key]);

    const tiers = MASTERY_TIERS.slice().sort(function (a, b) {
      const ma = Number(a.minJobs !== undefined ? a.minJobs : a.jobs) || 0;
      const mb = Number(b.minJobs !== undefined ? b.minJobs : b.jobs) || 0;
      return ma - mb;
    });

    let tier = null;
    let nextTier = null;
    for (let i = 0; i < tiers.length; i++) {
      const need = Number(tiers[i].minJobs !== undefined ? tiers[i].minJobs : tiers[i].jobs) || 0;
      if (count >= need) tier = tiers[i];
      else if (!nextTier) nextTier = tiers[i];
    }

    return {
      count: count,
      tier: tier,
      nextTier: nextTier,
      bonus: tier ? (Number(tier.bonus) || 0) : 0
    };
  }

  function tierIndexById(id) {
    for (let i = 0; i < WORKSHOP_TIERS.length; i++) {
      if (WORKSHOP_TIERS[i].id === id) return i;
    }
    return -1;
  }

  function getWorkshopTier(state) {
    if (!WORKSHOP_TIERS.length) return null;
    const s = isPlainObject(state) ? ensureState(state) : null;
    let idx = s ? tierIndexById(s.workshopTier) : -1;
    if (idx === -1) idx = tierIndexById(DEFAULT_WORKSHOP_TIER);
    return WORKSHOP_TIERS[idx === -1 ? 0 : idx];
  }

  function getNextWorkshopTier(state) {
    const current = getWorkshopTier(state);
    const idx = current ? tierIndexById(current.id) : -1;
    if (idx === -1 || idx + 1 >= WORKSHOP_TIERS.length) return null;
    return WORKSHOP_TIERS[idx + 1];
  }

  function upgradeWorkshopTier(state) {
    if (!isPlainObject(state)) return failResult('invalid_state');
    ensureState(state);

    const current = getWorkshopTier(state);
    const next = getNextWorkshopTier(state);

    function fail(reason, cost) {
      const res = failResult(reason);
      res.cost = cost || 0;
      res.spent = 0;
      res.tier = current;
      res.nextTier = next;
      res.workshopTier = current ? current.id : null;
      return res;
    }

    if (!next) return fail('max_tier', 0);

    const price = Math.max(0, Math.round(Number(next.price) || 0));
    const level = Math.max(1, Math.floor(Number(state.level) || 1));
    if (level < next.unlockLevel) return fail('level_locked', price);

    const coins = nonNegInt(state.coins);
    if (coins < price) return fail('insufficient_coins', price);

    state.coins = coins - price;
    state.workshopTier = next.id;

    const nextIdx = tierIndexById(next.id);
    const following = nextIdx !== -1 && nextIdx + 1 < WORKSHOP_TIERS.length ? WORKSHOP_TIERS[nextIdx + 1] : null;

    return {
      ok: true,
      coins: 0,
      gems: 0,
      special: false,
      title: next.name || '',
      cost: price,
      spent: price,
      tier: next,
      nextTier: following,
      workshopTier: next.id,
      reason: null
    };
  }

  // Tổng số phần thưởng đang chờ nhận: điểm danh + mốc chuỗi + ngày + tuần + thành tựu.
  function getClaimableCount(state) {
    if (!isPlainObject(state)) return 0;
    checkDailyLogin(state);
    ensureQuests(state);

    let count = 0;

    // 1) Điểm danh hằng ngày
    if (!state.login.claimedToday) count += 1;

    // 2) Mốc chuỗi
    const streak = state.login.streak;
    for (let i = 0; i < STREAK_MILESTONES.length; i++) {
      const m = STREAK_MILESTONES[i];
      if (streak >= m.days && state.login.claimedMilestones.indexOf(m.days) === -1) count += 1;
    }

    // 3) Nhiệm vụ ngày
    const daily = state.dailyQuests.items;
    for (let i = 0; i < daily.length; i++) {
      if (!daily[i].claimed && daily[i].progress >= daily[i].target) count += 1;
    }

    // 4) Hợp đồng tuần
    const weekly = state.weeklyQuests.items;
    for (let i = 0; i < weekly.length; i++) {
      if (!weekly[i].claimed && weekly[i].progress >= weekly[i].target) count += 1;
    }

    // 5) Thành tựu
    for (let i = 0; i < ACHIEVEMENTS.length; i++) {
      const ach = ACHIEVEMENTS[i];
      if (state.achievements.claimed.indexOf(ach.id) !== -1) continue;
      if (computeAchievementProgress(state, ach).completed) count += 1;
    }

    return count;
  }

  /* ============================================================
     API CÔNG KHAI
     ============================================================ */

  TB.Retention = {
    ensureState: ensureState,
    checkDailyLogin: checkDailyLogin,
    ensureQuests: ensureQuests,
    recordEvent: recordEvent,
    claimLoginReward: claimLoginReward,
    claimStreakMilestone: claimStreakMilestone,
    claimQuest: claimQuest,
    claimAchievement: claimAchievement,
    getAchievementProgress: getAchievementProgress,
    getDeviceMastery: getDeviceMastery,
    getWorkshopTier: getWorkshopTier,
    getNextWorkshopTier: getNextWorkshopTier,
    upgradeWorkshopTier: upgradeWorkshopTier,
    getClaimableCount: getClaimableCount
  };
})();
