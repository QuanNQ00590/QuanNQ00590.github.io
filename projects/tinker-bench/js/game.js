/* Tinker Bench v2.1 — logic game, giao diện, vòng lặp và tương tác.
   Quy trình chuẩn 11 bước: lau bụi vỏ → tháo ốc → tháo vỏ → lau bụi trong →
   tháo nguồn (cáp pin, cáp màn hình) → kiểm tra linh kiện → thay linh kiện →
   lắp nguồn → lắp vỏ → lắp ốc → bật thử ON/OFF (có kiểm tra điều kiện & báo lỗi). */
(function () {
  'use strict';

  const TB = window.TB;
  const DATA = TB.DATA;
  const {
    GADGETS, GADGET_ORDER, FAULTS, PARTS, UPGRADES, THEMES, DECOR,
    IAP_PRODUCTS, GEM_EXCHANGE, PAINT_COLORS, PAINT_FINISHES, PAINT_STICKERS,
    DAILY_REWARD, FREE_COIN_REWARD, FREE_COIN_DAILY_LIMIT,
    PASS_DAILY_GEMS, PASS_DAILY_COINS, PASS_DURATION_DAYS
  } = DATA;
  const Art = TB.Art;
  const { W, H, CX, CY, TRAY, COVER_OFF } = Art;

  const SAVE_KEY = 'tinkerbench_save_v2';
  const LEGACY_SAVE_KEY = 'tinkerbench_save_v1';
  const PIXEL_SCALE = 1.5;
  const STAGES = ['wipe', 'unscrew', 'removeCover', 'clean', 'disconnectPower', 'inspect', 'replace', 'reconnectPower', 'attachCover', 'screwInstall', 'powerTest'];
  const STEP_META = [
    { id: 'wipe', label: 'Lau bụi' },
    { id: 'unscrew', label: 'Tháo ốc' },
    { id: 'removeCover', label: 'Tháo vỏ' },
    { id: 'clean', label: 'Lau bụi' },
    { id: 'disconnectPower', label: 'Tháo nguồn' },
    { id: 'inspect', label: 'Kiểm tra' },
    { id: 'replace', label: 'Thay linh kiện' },
    { id: 'reconnectPower', label: 'Lắp nguồn' },
    { id: 'attachCover', label: 'Lắp vỏ' },
    { id: 'screwInstall', label: 'Lắp ốc' },
    { id: 'powerTest', label: 'Bật thử' }
  ];
  const CABLE_KEYS = ['battery', 'screen'];
  const CABLE_NAMES = { battery: 'Cáp pin', screen: 'Cáp màn hình' };
  const CABLE_PORTS = { battery: 'cổng PIN', screen: 'cổng MÀN HÌNH' };
  const SCREW_TRAY_STAGES = ['unscrew', 'removeCover', 'clean', 'disconnectPower', 'inspect', 'reconnectPower', 'attachCover', 'screwInstall'];
  const CABLES_VISIBLE_STAGES = ['disconnectPower', 'inspect', 'replace', 'reconnectPower'];
  const CONFETTI_COLORS = ['#ffd166', '#ff8a65', '#6fd3c7', '#7ea8ff', '#f28bb0', '#b8f2c9', '#ffe08a'];
  const SPEED_DURATION = 180;
  const SPEED_REVIVE_SECONDS = 30;
  const SPEED_BASE_MULT = 1.4;
  const INTERSTITIAL_EVERY = 3;
  const INTERSTITIAL_COOLDOWN_MS = 180000;
  const RECONNECT_LABELS = ['Cáp màn hình lỏng', 'Chân sạc lỏng', 'Tiếp điểm sạc lỏng', 'Ống kính lỏng'];

  const $ = (sel) => document.querySelector(sel);
  const canvas = $('#game');
  const ctx = canvas.getContext('2d');
  canvas.width = W * PIXEL_SCALE;
  canvas.height = H * PIXEL_SCALE;

  const audio = new TB.AudioEngine();
  const monetization = new TB.MonetizationService();

  let state = null;
  let job = null;
  let started = false;
  let modal = null;
  let marketTab = 'broken';
  let currentResult = null;

  let particles = [];
  let pointer = { x: CX, y: CY + 180, inside: false, down: false };
  let drag = null;
  let timeNow = 0;
  let lastFrame = 0;
  let lastCursor = 'default';
  let hintCache = '';
  let hoverScrew = -1;
  let brushSfxT = 0;
  let speed = { active: false, ended: true, remaining: SPEED_DURATION, combo: 0, score: 0, jobs: 0, revived: false, restartAt: 0 };

  /* ============================================================
     TIỆN ÍCH
     ============================================================ */

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function rand(a, b) { return a + Math.random() * (b - a); }

  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function dateLabel(d) {
    d = d || new Date();
    return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
  }

  function fmt(n) { return Number(n).toLocaleString('vi-VN'); }

  function upLvl(id) { return (state && state.upgrades && state.upgrades[id]) || 0; }
  function driverFactor() { return 1 / (1 + 0.22 * upLvl('driver')); }
  function brushRadius() { return 36 + 9 * upLvl('brush'); }
  function brushSpeed() { return 0.82 * (1 + 0.28 * upLvl('brush')); }
  function xpNeed(level) { return 80 + (level - 1) * 55; }
  function themeObj(id) { return THEMES.find((t) => t.id === id) || THEMES[0]; }
  function productById(id) { return IAP_PRODUCTS.find((p) => p.id === id); }
  function speedComboMult() { return 1 + Math.min(1, speed.combo * 0.1); }
  function passActive() { return (state.passUntil || 0) > Date.now(); }

  function passRemainingLabel() {
    const ms = Math.max(0, (state.passUntil || 0) - Date.now());
    const days = Math.floor(ms / 86400000);
    const hours = Math.floor((ms % 86400000) / 3600000);
    if (days <= 0) return hours + ' giờ';
    return days + ' ngày' + (hours > 0 ? ' ' + hours + ' giờ' : '');
  }

  /* ============================================================
     LƯU / TẢI
     ============================================================ */

  function firstOrders() {
    const orders = [];
    let lastType = null;
    for (let i = 0; i < 3; i++) {
      const o = DATA.makeOrder(1, lastType);
      orders.push(o);
      lastType = o.type;
    }
    return orders;
  }

  function defaultState() {
    const market = [DATA.makeMarketOffer(1), DATA.makeMarketOffer(1), DATA.makeMarketOffer(1)];
    return {
      coins: 160, gems: 0, rep: 4.7, xp: 0, level: 1, completed: 0, totalEarned: 0,
      orders: firstOrders(), orderIndex: 0, market,
      showcase: [], upgrades: { driver: 0, brush: 0, lamp: 0 },
      ownedThemes: ['teal'], matTheme: 'teal', decor: {},
      dailyClaimed: null, settings: { music: true, sfx: true, personalizedAds: false }, tutorialSeen: false,
      entitlements: { removeAds: false, starterPack: false },
      passUntil: 0, passClaimedDate: null,
      freeCoinDate: null, freeCoinCount: 0,
      ads: { jobsSinceInterstitial: 0, lastInterstitialAt: 0 },
      speedBest: 0, iapLedger: []
    };
  }

  function sanitizeOrder(o, level) {
    if (!o || !GADGETS[o.type]) return null;
    let faults = Array.isArray(o.faults) ? o.faults.filter((f) => FAULTS[f] && GADGETS[o.type].faults.includes(f)) : [];
    const used = new Set();
    faults = faults.filter((f) => { const sk = FAULTS[f].slot; if (used.has(sk) || !GADGETS[o.type].slots[sk]) return false; used.add(sk); return true; });
    if (!faults.length) {
      faults = DATA.pickFaults(o.type, 1, true);
      if (!faults.length) return null;
    }
    const base = Math.max(70, Math.round(Number(o.reward) || GADGETS[o.type].base));
    return {
      id: o.id || DATA.uid('ord'), type: o.type, faults,
      name: typeof o.name === 'string' ? o.name : pick(DATA.NAMES),
      avColor: typeof o.avColor === 'string' ? o.avColor : pick(DATA.AVATAR_COLORS),
      quote: typeof o.quote === 'string' ? o.quote : pick(FAULTS[faults[0]].quotes),
      reward: base, createdAt: o.createdAt || Date.now()
    };
  }

  function sanitizeMarket(m) {
    if (!m || !GADGETS[m.type]) return null;
    let faults = Array.isArray(m.faults) ? m.faults.filter((f) => FAULTS[f] && GADGETS[m.type].faults.includes(f)) : [];
    const used = new Set();
    faults = faults.filter((f) => { const sk = FAULTS[f].slot; if (used.has(sk) || !GADGETS[m.type].slots[sk]) return false; used.add(sk); return true; });
    if (!faults.length) return null;
    const rare = !!m.rare;
    return {
      id: m.id || DATA.uid('mkt'), type: m.type, faults: faults.slice(0, rare ? 2 : 1), rare,
      price: Math.max(10, Math.round(Number(m.price) || 35)),
      sale: Math.max(20, Math.round(Number(m.sale) || 65)),
      variant: typeof m.variant === 'string' ? m.variant : ''
    };
  }

  function sanitizeShowcaseItem(it) {
    if (!it || !GADGETS[it.type]) return null;
    return {
      uid: it.uid || DATA.uid('col'), type: it.type,
      rarity: it.rarity === 'epic' ? 'epic' : 'rare',
      title: typeof it.title === 'string' ? it.title : GADGETS[it.type].short,
      variant: typeof it.variant === 'string' ? it.variant : '',
      note: typeof it.note === 'string' ? it.note : '',
      date: typeof it.date === 'string' ? it.date : '',
      emoji: GADGETS[it.type].emoji,
      paint: it.paint && typeof it.paint === 'object' ? { color: it.paint.color || null, finish: it.paint.finish || 'matte', sticker: it.paint.sticker || 'none' } : null
    };
  }

  /* ---------- Retention / Analytics / FTUE helpers ---------- */
  let ftueDismissed = false;

  function workshopTierInfo(s) {
    const st = s || state;
    if (TB.Retention && typeof TB.Retention.getWorkshopTier === 'function') {
      try { const tier = TB.Retention.getWorkshopTier(st); if (tier) return tier; } catch (err) { /* bỏ qua */ }
    }
    return null;
  }

  function asBonusRate(v) {
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return n > 1 ? n / 100 : n;
  }

  function payoutBonusRate(s) {
    const tier = workshopTierInfo(s);
    return asBonusRate(tier ? tier.payoutBonus : 0);
  }

  function masteryBonusRate(s, gadgetType) {
    if (TB.Retention && typeof TB.Retention.getDeviceMastery === 'function') {
      try {
        const m = TB.Retention.getDeviceMastery(s || state, gadgetType);
        return asBonusRate(m ? m.bonus : 0);
      } catch (err) { return 0; }
    }
    return 0;
  }

  function applyBonusStack(baseAmount, tierRate, masteryRate) {
    const b = Math.max(0, Math.round(Number(baseAmount) || 0));
    const tierBonus = Math.round(b * (Number(tierRate) || 0));
    const masteryBonus = Math.round((b + tierBonus) * (Number(masteryRate) || 0));
    return { base: b, tierBonus, masteryBonus, total: b + tierBonus + masteryBonus };
  }

  function orderSlotsCount(s) {
    const st = s || state;
    const tier = workshopTierInfo(st);
    const n = tier ? Number(tier.orderSlots) : 3;
    return clamp(Math.round(Number.isFinite(n) && n > 0 ? n : 3), 3, 5);
  }

  function isVipOrder(o) {
    return !!(o && (o.vip || o.isVip));
  }

  function isHiTechTier(s) {
    const st = s || state;
    if (st && st.workshopTier === 'hitech') return true;
    const tier = workshopTierInfo(st);
    return !!(tier && (tier.id === 'hitech' || tier.key === 'hitech' || tier.tier === 'hitech'));
  }

  function makeVipQueueOrder(s) {
    if (typeof DATA.makeVipOrder !== 'function') return null;
    try {
      const o = DATA.makeVipOrder(s.level);
      if (o) { o.vip = true; return o; }
    } catch (err) { /* bỏ qua */ }
    return null;
  }

  function makeQueueOrder(s, prevType) {
    // ~25% VIP chance from level 2+ (hitech tier also guarantees one VIP slot)
    if (s.level >= 2 && Math.random() < 0.25) {
      const vip = makeVipQueueOrder(s);
      if (vip) return vip;
    }
    return DATA.makeOrder(s.level, prevType || null);
  }

  function fillOrderQueue(s, prevType) {
    const slots = orderSlotsCount(s);
    let prev = prevType || (s.orders.length ? s.orders[s.orders.length - 1].type : null);
    const hitech = isHiTechTier(s);
    let needVip = hitech && !s.orders.some(isVipOrder);
    while (s.orders.length < slots) {
      let order = needVip ? makeVipQueueOrder(s) : null;
      if (order) needVip = false;
      else order = makeQueueOrder(s, prev);
      if (!order) break;
      s.orders.push(order);
      if (order.type) prev = order.type;
    }
    if (s.orders.length > slots) s.orders = s.orders.slice(0, slots);
    // Hitech tier: guaranteed 1 VIP slot even for an existing queue.
    if (hitech && s.orders.length && !s.orders.some(isVipOrder)) {
      const vip = makeVipQueueOrder(s);
      if (vip) s.orders[s.orders.length - 1] = vip;
    }
    return s.orders;
  }

  function markAchievementNotified(id) {
    if (!id || !state || !state.achievements) return false;
    const notified = state.achievements.notified;
    if (Array.isArray(notified)) {
      if (notified.includes(id)) return true;
      notified.push(id);
      return false;
    }
    if (notified && typeof notified === 'object') {
      if (notified[id]) return true;
      notified[id] = true;
      return false;
    }
    return false;
  }

  function achievementName(item) {
    let id = null;
    let raw = null;
    if (typeof item === 'string') id = item;
    else if (item && typeof item === 'object') {
      id = item.id || item.key || null;
      raw = item.title || item.name || item.label || null;
    }
    if (!raw && id) {
      const list = (DATA && Array.isArray(DATA.ACHIEVEMENTS)) ? DATA.ACHIEVEMENTS : [];
      const found = list.find((a) => a && (a.id === id || a.key === id));
      if (found) raw = found.title || found.name || found.label || found.desc || null;
    }
    if (raw) {
      const reward = item && typeof item === 'object' ? (item.rewardCoins || item.coins || 0) : 0;
      return String(raw) + (reward > 0 ? ` (+${fmt(reward)} xu)` : '');
    }
    return id ? String(id) : '';
  }

  function notifyAchievements(result) {
    let list = [];
    if (Array.isArray(result)) list = result;
    else if (result && typeof result === 'object') {
      if (Array.isArray(result.unlocked)) list = result.unlocked;
      else if (Array.isArray(result.newAchievements)) list = result.newAchievements;
      else if (Array.isArray(result.achievements)) list = result.achievements;
      else if (result.achievement) list = [result.achievement];
      else if (result.id || result.title || result.name) list = [result];
    } else if (typeof result === 'string') list = [result];
    const seen = new Set();
    list.forEach((item) => {
      const id = (item && typeof item === 'object') ? (item.id || item.key || item.title || item.name) : String(item || '');
      if (!id || seen.has(id)) return;
      seen.add(id);
      markAchievementNotified(id);
      const name = achievementName(item);
      if (name) toast(`🏆 Thành tựu mới: ${name}`, 'good');
    });
  }

  function retainEvent(eventType, payload, analyticsExtra) {
    const data = payload || {};
    let result = null;
    if (TB.Retention && typeof TB.Retention.recordEvent === 'function') {
      try { result = TB.Retention.recordEvent(state, eventType, data); } catch (err) { result = null; }
      notifyAchievements(result);
    }
    if (TB.Analytics && typeof TB.Analytics.track === 'function') {
      try {
        const trackData = analyticsExtra ? Object.assign({}, data, analyticsExtra) : Object.assign({}, data);
        TB.Analytics.track(eventType, trackData);
      } catch (err) { /* bỏ qua */ }
    }
    return result;
  }

  function ftueCoachInfo() {
    if (!job) {
      const order = state.orders[state.orderIndex];
      const g = order ? GADGETS[order.type] : null;
      return {
        icon: '👋',
        title: 'Bắt đầu ca sửa chữa đầu tiên',
        text: order
          ? `Chọn đơn bên trái rồi bấm “Nhận việc” để sửa ${g ? g.short : 'máy'} đầu tiên. Mình sẽ hướng dẫn từng bước!`
          : 'Chọn đơn bên trái rồi bấm “Nhận việc” để bắt đầu ca sửa chữa đầu tiên.',
        step: 0,
        total: STAGES.length,
        stage: ''
      };
    }
    const steps = {
      wipe: ['🧽', 'Lau bụi vỏ máy', 'Giữ chuột và kéo cọ qua các vết bẩn trên vỏ máy cho thật sạch.'],
      unscrew: ['🔩', 'Tháo ốc nắp máy', 'Giữ chuột/ngón tay lên từng con ốc đến khi vòng tiến độ đầy.'],
      removeCover: ['📦', 'Tháo vỏ máy', 'Kéo nắp máy ra khỏi khung (hoặc chạm nhẹ vào nắp) để lộ bo mạch.'],
      clean: ['🧹', 'Lau bụi bo mạch', 'Giữ và kéo cọ qua các đám bụi bên trong bo mạch.'],
      disconnectPower: ['🔌', 'Tháo nguồn', 'Chạm lần lượt Cáp pin và Cáp màn hình để rút khỏi bo mạch.'],
      inspect: ['🔎', 'Kiểm tra linh kiện', 'Chạm từng linh kiện để đo: viền đỏ = cần thay, viền cam ↯ = nối lại cáp lỏng.'],
      replace: ['🔧', 'Thay linh kiện', 'Chạm linh kiện đỏ để tháo, chọn linh kiện mới ở khay rồi lắp vào ô trống.'],
      reconnectPower: ['🔌', 'Lắp nguồn', 'Chạm đầu cáp rồi chạm đúng cổng PIN / MÀN HÌNH để cắm lại.'],
      attachCover: ['📦', 'Lắp vỏ máy', 'Kéo nắp máy về đúng khung rồi thả tay để đậy máy.'],
      screwInstall: ['🔩', 'Lắp ốc', 'Giữ lên từng lỗ ốc trống trên nắp để lấy ốc từ khay và bắt vào.'],
      powerTest: ['⚡', 'Bật thử ON/OFF', 'Chạm nút nguồn. Làm đủ 11 bước thì máy sẽ lên nguồn!']
    };
    const row = steps[job.stage] || ['👉', 'Làm theo gợi ý', 'Làm theo gợi ý trên thanh hướng dẫn để hoàn tất ca đầu tiên nhé!'];
    let text = row[2];
    if (job.mode === 'speed') text = 'Chạy đua: ' + text;
    else if (job.mode === 'market' && job.stage === 'powerTest') text += ' Sau đó chọn sơn để bán giá cao hơn.';
    else if (job.mode === 'daily' && job.stage === 'powerTest') text += ' Hộp quà ngày sẽ mở sau khi máy lên nguồn.';
    return {
      icon: row[0],
      title: row[1],
      text,
      step: Math.max(0, STAGES.indexOf(job.stage)) + 1,
      total: STAGES.length,
      stage: job.stage
    };
  }

  function updateFtueCoach() {
    const el = $('#ftueCoach');
    if (!el) return;
    const show = !!(started && state && !state.tutorialSeen && !ftueDismissed);
    if (!show) { el.classList.add('hidden'); return; }
    const info = ftueCoachInfo();
    const key = [info.icon, info.title, info.text, info.step, info.total, job ? job.mode : ''].join('|');
    if (el.dataset.ftueMsg !== key) {
      el.dataset.ftueMsg = key;
      const dots = info.step > 0
        ? `<span class="ftue-dots" aria-hidden="true">${STAGES.map((_, i) => `<i class="${i === info.step - 1 ? 'on' : ''}"></i>`).join('')}</span>`
        : '';
      el.innerHTML = `
        <span class="ftue-ic" aria-hidden="true">${info.icon}</span>
        <div class="ftue-main">
          ${info.step > 0 ? `<small class="ftue-step">Bước ${info.step}/${info.total}</small>` : ''}
          <b class="ftue-title">${info.title}</b>
          <span class="ftue-text">${info.text}</span>
        </div>
        <div class="ftue-actions">
          ${dots}
          <button type="button" class="ghost" data-ftue-dismiss="1" aria-label="Bỏ qua hướng dẫn">Bỏ qua hướng dẫn</button>
        </div>`;
    }
    el.classList.remove('hidden');
  }

  function loadState() {
    let parsed = null;
    try {
      const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem(LEGACY_SAVE_KEY);
      if (raw) parsed = JSON.parse(raw);
    } catch (err) { parsed = null; }
    if (!parsed || typeof parsed !== 'object') {
      const fresh = defaultState();
      if (TB.Retention) {
        try {
          if (typeof TB.Retention.ensureState === 'function') TB.Retention.ensureState(fresh);
          if (typeof TB.Retention.checkDailyLogin === 'function') TB.Retention.checkDailyLogin(fresh);
          if (typeof TB.Retention.ensureQuests === 'function') TB.Retention.ensureQuests(fresh);
        } catch (err) { /* bỏ qua */ }
      }
      return fresh;
    }

    const base = defaultState();
    const s = Object.assign(base, parsed);
    s.coins = Number.isFinite(Number(parsed.coins)) ? Math.max(0, Math.round(Number(parsed.coins))) : base.coins;
    s.gems = Number.isFinite(Number(parsed.gems)) ? Math.max(0, Math.round(Number(parsed.gems))) : 0;
    s.rep = Number.isFinite(Number(parsed.rep)) ? clamp(Number(parsed.rep), 0, 5) : base.rep;
    s.xp = Number.isFinite(Number(parsed.xp)) ? Math.max(0, Math.round(Number(parsed.xp))) : 0;
    s.level = Number.isFinite(Number(parsed.level)) ? Math.max(1, Math.round(Number(parsed.level))) : 1;
    s.completed = Number.isFinite(Number(parsed.completed)) ? Math.max(0, Math.round(Number(parsed.completed))) : 0;
    s.totalEarned = Number.isFinite(Number(parsed.totalEarned)) ? Math.max(0, Math.round(Number(parsed.totalEarned))) : 0;
    s.speedBest = Number.isFinite(Number(parsed.speedBest)) ? Math.max(0, Math.round(Number(parsed.speedBest))) : 0;
    s.dailyClaimed = typeof parsed.dailyClaimed === 'string' ? parsed.dailyClaimed : null;
    s.passClaimedDate = typeof parsed.passClaimedDate === 'string' ? parsed.passClaimedDate : null;
    s.freeCoinDate = typeof parsed.freeCoinDate === 'string' ? parsed.freeCoinDate : null;
    s.freeCoinCount = Number.isFinite(Number(parsed.freeCoinCount)) ? clamp(Math.round(Number(parsed.freeCoinCount)), 0, FREE_COIN_DAILY_LIMIT) : 0;
    s.passUntil = Number.isFinite(Number(parsed.passUntil)) ? Math.max(0, Number(parsed.passUntil)) : 0;
    s.tutorialSeen = !!parsed.tutorialSeen;
    s.settings = Object.assign({ music: true, sfx: true, personalizedAds: false }, parsed.settings || {});
    s.settings.music = s.settings.music !== false;
    s.settings.sfx = s.settings.sfx !== false;
    s.settings.personalizedAds = !!s.settings.personalizedAds;

    const ent = parsed.entitlements || {};
    s.entitlements = { removeAds: !!ent.removeAds, starterPack: !!ent.starterPack };

    s.upgrades = Object.assign({ driver: 0, brush: 0, lamp: 0 }, parsed.upgrades || {});
    UPGRADES.forEach((u) => { s.upgrades[u.id] = clamp(Math.round(Number(s.upgrades[u.id]) || 0), 0, u.costs.length); });

    const validThemeIds = new Set(THEMES.map((t) => t.id));
    let owned = Array.isArray(parsed.ownedThemes) ? parsed.ownedThemes.filter((id) => validThemeIds.has(id)) : [];
    if (!owned.includes('teal')) owned.unshift('teal');
    if (s.entitlements.starterPack && !owned.includes('aurora')) owned.push('aurora');
    s.ownedThemes = Array.from(new Set(owned));
    s.matTheme = validThemeIds.has(parsed.matTheme) && s.ownedThemes.includes(parsed.matTheme) ? parsed.matTheme : 'teal';

    s.decor = {};
    const validDecor = new Set(DECOR.map((d) => d.id));
    if (parsed.decor && typeof parsed.decor === 'object') {
      Object.keys(parsed.decor).forEach((id) => { if (validDecor.has(id) && parsed.decor[id]) s.decor[id] = true; });
    }

    if (TB.Retention) {
      try {
        if (typeof TB.Retention.ensureState === 'function') TB.Retention.ensureState(s);
        if (typeof TB.Retention.checkDailyLogin === 'function') TB.Retention.checkDailyLogin(s);
        if (typeof TB.Retention.ensureQuests === 'function') TB.Retention.ensureQuests(s);
      } catch (err) { /* bỏ qua */ }
    }

    const level = s.level;
    const orders = [];
    if (Array.isArray(parsed.orders)) {
      parsed.orders.forEach((raw) => {
        const o = sanitizeOrder(raw, level);
        if (!o) return;
        if (raw && (raw.vip || raw.isVip)) o.vip = true;
        orders.push(o);
      });
    }
    s.orders = orders;
    fillOrderQueue(s, null);
    s.orderIndex = clamp(Math.round(Number(parsed.orderIndex) || 0), 0, s.orders.length - 1);

    const market = Array.isArray(parsed.market) ? parsed.market.map(sanitizeMarket).filter(Boolean) : [];
    while (market.length < 3) market.push(DATA.makeMarketOffer(level, market.length ? market[market.length - 1].type : null));
    s.market = market.slice(0, 3);

    s.showcase = Array.isArray(parsed.showcase) ? parsed.showcase.map(sanitizeShowcaseItem).filter(Boolean) : [];
    const ads = parsed.ads || {};
    s.ads = {
      jobsSinceInterstitial: Number.isFinite(Number(ads.jobsSinceInterstitial)) ? Math.max(0, Math.round(Number(ads.jobsSinceInterstitial))) : 0,
      lastInterstitialAt: Number.isFinite(Number(ads.lastInterstitialAt)) ? Math.max(0, Number(ads.lastInterstitialAt)) : 0
    };
    s.iapLedger = Array.isArray(parsed.iapLedger) ? parsed.iapLedger.slice(-30) : [];
    return s;
  }

  function save() {
    if (!state) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (err) { /* bỏ qua */ }
  }

  /* ============================================================
     TOAST & HUD
     ============================================================ */

  function toast(msg, type) {
    const root = $('#toastRoot');
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.textContent = msg;
    root.appendChild(el);
    while (root.children.length > 3) root.removeChild(root.firstChild);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 2800);
  }

  function updateHUD(bumpCoin, bumpGem) {
    $('#coinsVal').textContent = fmt(state.coins);
    $('#gemsVal').textContent = fmt(state.gems);
    $('#repVal').textContent = state.rep.toFixed(1);
    $('#levelVal').textContent = state.level;
    const need = xpNeed(state.level);
    $('#xpFill').style.width = clamp((state.xp / need) * 100, 0, 100).toFixed(1) + '%';
    $('#dailyDot').classList.toggle('hidden', state.dailyClaimed === todayKey());
    const questDot = $('#questDot');
    if (questDot) {
      let claimable = 0;
      if (TB.Retention && typeof TB.Retention.getClaimableCount === 'function') {
        try { claimable = Number(TB.Retention.getClaimableCount(state)) || 0; } catch (err) { claimable = 0; }
      }
      questDot.classList.toggle('hidden', claimable <= 0);
      questDot.textContent = claimable > 0 ? String(claimable) : '';
      questDot.dataset.count = String(claimable);
      questDot.title = claimable > 0 ? `${claimable} phần thưởng có thể nhận` : '';
      questDot.style.fontSize = '8px';
      questDot.style.fontWeight = '900';
      questDot.style.lineHeight = '1';
      questDot.style.color = '#fff';
      questDot.style.display = 'flex';
      questDot.style.alignItems = 'center';
      questDot.style.justifyContent = 'center';
    }
    if (bumpCoin) {
      const el = $('#statCoins');
      el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    }
    if (bumpGem) {
      const el = $('#statGems');
      el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    }
    updateFtueCoach();
  }

  function updateStartInfo() {
    const hasProgress = state.completed > 0 || state.showcase.length > 0 || state.level > 1 || state.coins !== 160 || state.gems > 0 || state.entitlements.starterPack || state.entitlements.removeAds;
    const btn = $('#btnStart');
    btn.innerHTML = hasProgress ? 'Tiếp tục ca làm <span>→</span>' : 'Bắt đầu ca làm <span>→</span>';
    const info = $('#startSaveInfo');
    if (hasProgress) {
      info.innerHTML = `Xưởng hiện có <b>${fmt(state.coins)} xu</b> · <b>${fmt(state.gems)} ngọc</b> · Cấp <b>${state.level}</b> · Đã hoàn thành <b>${state.completed}</b> việc`;
    } else {
      info.textContent = 'Xưởng mới bắt đầu với 160 xu vốn liếng. Tiến trình được lưu tự động trên trình duyệt này.';
    }
  }

  function addXp(n) {
    state.xp += n;
    let ups = 0;
    let guard = 0;
    while (state.xp >= xpNeed(state.level) && guard++ < 50) {
      state.xp -= xpNeed(state.level);
      state.level++;
      state.coins += 30;
      state.totalEarned += 30;
      ups++;
    }
    return ups;
  }

  /* ============================================================
     PARTICLE
     ============================================================ */

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      if (p.drag) { const d = Math.pow(p.drag, dt * 60); p.vx *= d; p.vy *= d; }
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.vr) p.rot += p.vr * dt;
    }
  }

  function spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 170;
      const spark = i % 3 === 0;
      particles.push({
        shape: spark ? 'spark' : 'dot', x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        gravity: 250, drag: 0.985, life: 0.42 + Math.random() * 0.45, maxLife: 0.87, fade: 0.28,
        size: spark ? 4 + Math.random() * 3 : 2.6 + Math.random() * 3.4,
        color, rot: Math.random() * 6, vr: (Math.random() * 2 - 1) * 6
      });
    }
  }

  function spawnSparkles(x, y, count) {
    count = count || 8;
    for (let i = 0; i < count; i++) {
      particles.push({
        shape: 'spark', x: x + rand(-34, 34), y: y + rand(-28, 28),
        vx: rand(-40, 40), vy: rand(-75, -15), gravity: -8, drag: 0.99,
        life: rand(0.55, 1.05), maxLife: 1.05, fade: 0.4, size: rand(4, 7.5),
        color: pick(['#ffe08a', '#b8ffe6', '#ffffff', '#ffd166']), rot: rand(0, 6), vr: rand(-3, 3)
      });
    }
  }

  function spawnConfetti() {
    for (let i = 0; i < 90; i++) {
      particles.push({
        shape: 'confetti', x: CX + rand(-430, 430), y: rand(20, 110),
        vx: rand(-150, 150), vy: rand(30, 150), gravity: 150, drag: 0.987,
        life: rand(1.7, 2.8), maxLife: 2.8, fade: 0.65, size: rand(5, 10),
        color: pick(CONFETTI_COLORS), rot: rand(0, 6), vr: rand(-9, 9)
      });
    }
  }

  function floatText(x, y, text, color) {
    particles.push({
      shape: 'text', text, x, y, vx: rand(-8, 8), vy: -42, gravity: -4, drag: 0.99,
      life: 1.15, maxLife: 1.15, fade: 0.42, size: 19, color: color || '#ffe08a'
    });
  }

  function drawParticles(c) {
    particles.forEach((p) => {
      const alpha = clamp(p.life / (p.fade || 0.35), 0, 1) * (p.alpha === undefined ? 1 : p.alpha);
      if (alpha <= 0) return;
      c.save();
      c.globalAlpha = alpha;
      if (p.shape === 'text') {
        c.font = `900 ${p.size || 19}px ${Art.FONT}`;
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
        c.lineWidth = 5; c.strokeStyle = 'rgba(22,18,14,.5)';
        c.strokeText(p.text, p.x, p.y);
        c.fillStyle = p.color || '#ffe08a';
        c.fillText(p.text, p.x, p.y);
      } else if (p.shape === 'ring') {
        const prog = 1 - p.life / p.maxLife;
        c.globalAlpha = alpha * 0.75;
        c.strokeStyle = p.color || '#ffe08a';
        c.lineWidth = Math.max(1.5, 5 * (1 - prog));
        c.beginPath(); c.arc(p.x, p.y, p.size + (p.grow || 160) * prog, 0, Math.PI * 2); c.stroke();
      } else if (p.shape === 'confetti') {
        c.translate(p.x, p.y); c.rotate(p.rot);
        c.scale(1, 0.5 + 0.5 * Math.abs(Math.sin(p.rot * 1.3)));
        c.fillStyle = p.color;
        c.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
      } else if (p.shape === 'spark') {
        const s = p.size;
        c.translate(p.x, p.y); c.rotate(p.rot || 0);
        c.fillStyle = p.color;
        c.beginPath();
        c.moveTo(0, -s * 1.7);
        c.quadraticCurveTo(s * 0.35, -s * 0.35, s * 1.7, 0);
        c.quadraticCurveTo(s * 0.35, s * 0.35, 0, s * 1.7);
        c.quadraticCurveTo(-s * 0.35, s * 0.35, -s * 1.7, 0);
        c.quadraticCurveTo(-s * 0.35, -s * 0.35, 0, -s * 1.7);
        c.fill();
      } else {
        c.fillStyle = p.color || '#fff';
        c.beginPath(); c.arc(p.x, p.y, p.size || 3, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    });
  }

  /* ============================================================
     TẠO VIỆC & THÀNH PHẦN
     ============================================================ */

  function makeDust(g, faultCount) {
    const count = 6 + (faultCount > 1 ? 2 : 0);
    const box = g.dustBox;
    const out = [];
    let guard = 0;
    while (out.length < count && guard++ < 500) {
      const rx = rand(-box.rx, box.rx);
      const ry = rand(-box.ry, box.ry);
      if (out.some((d) => dist(d.rx, d.ry, rx, ry) < 34)) continue;
      out.push({ rx, ry, x: CX + rx, y: CY + ry, r: rand(23, 32), amount: 1, seed: Math.random() });
    }
    let fill = 0;
    while (out.length < count && fill < 200) {
      const a = (fill / count) * Math.PI * 2;
      const rx = Math.cos(a) * box.rx * (0.35 + (fill % 3) * 0.2);
      const ry = Math.sin(a * 1.3) * box.ry * (0.3 + (fill % 4) * 0.16);
      if (!out.some((d) => dist(d.rx, d.ry, rx, ry) < 26)) {
        out.push({ rx, ry, x: CX + rx, y: CY + ry, r: rand(23, 32), amount: 1, seed: Math.random() });
      }
      fill++;
    }
    return out;
  }

  function makeExteriorDust(g) {
    const count = 3;
    const rx = Math.min(g.w * 0.3, 84);
    const ry = Math.min(g.h * 0.27, 48);
    const out = [];
    let guard = 0;
    while (out.length < count && guard++ < 300) {
      const x = rand(-rx, rx);
      const y = rand(-ry, ry);
      if (out.some((d) => dist(d.rx, d.ry, x, y) < 42)) continue;
      out.push({ rx: x, ry: y, x, y, r: rand(22, 29), amount: 1, seed: Math.random() });
    }
    let fill = 0;
    while (out.length < count && fill < 60) {
      const x = Math.cos(fill * 2.1) * rx * 0.55;
      const y = Math.sin(fill * 2.1) * ry * 0.55;
      if (!out.some((d) => dist(d.rx, d.ry, x, y) < 28)) out.push({ rx: x, ry: y, x, y, r: rand(22, 28), amount: 1, seed: Math.random() });
      fill++;
    }
    return out;
  }

  function makeTray(g, faults) {
    const required = [];
    faults.forEach((fid) => {
      const f = FAULTS[fid];
      if (f.fix === 'replace' && !required.includes(f.part)) required.push(f.part);
    });
    const gadgetParts = Array.from(new Set(g.faults.filter((fid) => FAULTS[fid] && FAULTS[fid].fix === 'replace').map((fid) => FAULTS[fid].part)));
    const list = required.slice();
    // Unique decoys from this gadget's own parts first...
    const decoyPool = gadgetParts.filter((p) => !list.includes(p));
    while (list.length < 4 && decoyPool.length) {
      const idx = Math.floor(Math.random() * decoyPool.length);
      list.push(decoyPool.splice(idx, 1)[0]);
    }
    // ...then fill any remaining slots with other unique parts from PARTS.
    const fallbackPool = Object.keys(PARTS).filter((p) => !list.includes(p));
    while (list.length < 4 && fallbackPool.length) {
      const idx = Math.floor(Math.random() * fallbackPool.length);
      list.push(fallbackPool.splice(idx, 1)[0]);
    }
    // shuffle
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list.slice(0, 4).map((partId, i) => ({ partId, id: i, placed: false }));
  }

  function makeJobSpec(opts) {
    return Object.assign({}, opts, {
      faults: (opts.faults || []).slice(),
      customer: opts.customer ? Object.assign({}, opts.customer) : null,
      paint: opts.paint ? Object.assign({}, opts.paint) : null
    });
  }

  function startJob(opts) {
    const g = GADGETS[opts.type];
    const faults = opts.faults.slice();
    const slots = faults.map((fid) => {
      const f = FAULTS[fid];
      return { faultId: fid, slotKey: f.slot, fix: f.fix, diagnosed: false, removed: false, installed: false };
    });
    const dust = makeDust(g, faults.length);
    const extDust = makeExteriorDust(g);
    const dustInitial = dust.reduce((a, d) => a + d.amount, 0);
    const extInitial = extDust.reduce((a, d) => a + d.amount, 0);

    job = {
      mode: opts.mode, type: opts.type, faults, title: opts.title || g.name,
      customer: opts.customer || null, orderId: opts.orderId || null,
      reward: opts.reward || 0, salePrice: opts.salePrice || 0, rare: !!opts.rare, variant: opts.variant || '',
      sourceTitle: opts.sourceTitle || '', maxTip: opts.maxTip === undefined ? Math.round((opts.reward || 0) * 0.3) : opts.maxTip,
      spec: makeJobSpec(opts),
      slots, needsTray: slots.some((s) => s.fix === 'replace'), tray: makeTray(g, faults),
      diag: {}, fullyDiagnosed: false,
      dust, extDust, dustInitial, extInitial, totalDirtInitial: dustInitial + extInitial,
      extDone: false, extSkipped: false, dustDone: false, cleanSkipped: false,
      mistakes: 0, elapsed: 0, paint: opts.paint || null,
      screws: g.screws.map((s) => ({ x: s[0], y: s[1], state: 'on', progress: 0 })),
      // 'on' = ốc đang bắt trên máy, 'out' = ốc nằm trong khay, 'in' = ốc đã lắp lại xong
      cables: {
        battery: { connected: true, port: 'battery' },
        screen: { connected: true, port: 'screen' }
      },
      selectedCable: null, skipReconnect: false,
      coverRemovedOk: false, cablesDisconnectedOk: false, coverInstalled: false,
      powerOn: false, powerFail: null, powerAttempts: 0, shakeT: 0,
      heldPart: null,
      cover: { x: 0, y: 0, rot: 0, visible: true, alpha: 1, tweening: false, removing: false, returning: false, tx: 0, ty: 0, trot: 0 },
      bootStarted: false, bootT: 0, finished: false, screwSfxT: 0, _pct: -1,
      stage: 'wipe', pendingStage: null, recoverToPowerTest: false
    };
    drag = null; pointer.down = false; particles = []; currentResult = null; hoverScrew = -1; hintCache = '';
    enterStage('wipe');
    updateHUD();
    renderOrderCard();
    save();
  }

  function enterStage(name) {
    if (!job) return;
    job.stage = name;
    job.pendingStage = null;
    job._pct = -1;

    if (name === 'wipe') { drag = null; brushSfxT = 0; }
    if (name === 'unscrew') { hoverScrew = -1; brushSfxT = 0; drag = null; }
    if (name === 'removeCover') { drag = null; }
    if (name === 'clean') {
      brushSfxT = 0; drag = null;
      if (job.recoverToPowerTest) {
        // Dust recovery: open the case, refill board dust, keep every repaired slot intact.
        job.cleanSkipped = false; job.dustDone = false;
        job.dust.forEach((d) => { d.amount = 1; });
        const c = job.cover;
        c.visible = false; c.tweening = false; c.removing = false; c.returning = false;
        c.x = COVER_OFF.x; c.y = COVER_OFF.y; c.rot = COVER_OFF.rot; c.alpha = 1;
        job.coverInstalled = false;
      }
    }
    if (name === 'disconnectPower') { drag = null; job.heldPart = null; job.selectedCable = null; }
    if (name === 'inspect') { drag = null; job.heldPart = null; job.selectedCable = null; }
    if (name === 'replace') { drag = null; job.heldPart = null; job.selectedCable = null; }
    if (name === 'reconnectPower') { drag = null; job.heldPart = null; job.selectedCable = null; }
    if (name === 'attachCover') {
      const c = job.cover;
      c.x = COVER_OFF.x; c.y = COVER_OFF.y; c.rot = COVER_OFF.rot;
      c.visible = true; c.alpha = 1; c.tweening = false; c.removing = false; c.returning = false;
      job.heldPart = null; job.selectedCable = null; drag = null;
    }
    if (name === 'screwInstall') {
      job.coverInstalled = true;
      job.screws.forEach((s) => { s.state = 'out'; s.progress = 0; });
      drag = null; hoverScrew = -1; audio.sfx('click');
    }
    if (name === 'powerTest') {
      job.bootStarted = false; job.bootT = 0; job.powerOn = false; job.selectedCable = null;
      drag = null; hoverScrew = -1;
      if (job.recoverToPowerTest) {
        // Return to the assembled machine after redoing skipped dust; repaired slots are untouched.
        const c = job.cover;
        c.visible = true; c.tweening = false; c.removing = false; c.returning = false;
        c.x = 0; c.y = 0; c.rot = 0; c.alpha = 1;
        job.coverInstalled = true;
        job.screws.forEach((s) => { s.state = 'in'; s.progress = 1; });
        job.recoverToPowerTest = false;
      }
    }

    updateSteps();
    renderOrderCard();
    refreshHint(true);
    updateSkipButton();
    updateFtueCoach();
    job._pct = jobPercent();
  }

  /* ============================================================
     THANH BƯỚC & GỢI Ý
     ============================================================ */

  function buildSteps() {
    const bar = $('#stepBar');
    bar.innerHTML = STEP_META.map((s, i) => (
      `<div class="step" data-step="${s.id}"><span class="num">${i + 1}</span><span class="s-label">${s.label}</span></div>`
    )).join('');
  }

  function updateSteps() {
    const bar = $('#stepBar');
    if (!started || !job) { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    const idx = STAGES.indexOf(job.stage);
    bar.querySelectorAll('.step').forEach((el, i) => {
      const done = job.finished || i < idx;
      const active = !job.finished && i === idx;
      el.classList.toggle('done', done);
      el.classList.toggle('active', active);
      const num = el.querySelector('.num');
      if (num) num.textContent = done ? '✓' : String(i + 1);
    });
  }

  function scannedCount() {
    if (!job) return 0;
    return Object.keys(GADGETS[job.type].slots).filter((k) => job.diag && job.diag[k]).length;
  }

  function cableConnectedCount() {
    if (!job) return 0;
    return CABLE_KEYS.filter((k) => job.cables[k].connected).length;
  }

  function stageFraction() {
    if (!job) return 0;
    switch (job.stage) {
      case 'wipe': return job.extDone || job.extSkipped ? 1 : clamp(1 - extRemaining() / job.extInitial, 0, 1);
      case 'unscrew':
        return job.screws.reduce((sum, s) => sum + (s.state === 'out' ? 1 : (s.progress || 0)), 0) / job.screws.length;
      case 'removeCover': return 0;
      case 'clean': return job.dustDone || job.cleanSkipped ? 1 : clamp(1 - dustRemaining() / job.dustInitial, 0, 1);
      case 'disconnectPower': return (CABLE_KEYS.length - cableConnectedCount()) / CABLE_KEYS.length;
      case 'inspect': return scannedCount() / Object.keys(GADGETS[job.type].slots).length;
      case 'replace': return job.slots.filter((s) => s.installed).length / job.slots.length;
      case 'reconnectPower': return cableConnectedCount() / CABLE_KEYS.length;
      case 'attachCover': return 0;
      case 'screwInstall':
        return job.screws.reduce((sum, s) => sum + (s.state === 'in' ? 1 : (s.progress || 0)), 0) / job.screws.length;
      case 'powerTest': return job.bootStarted ? clamp(job.bootT / 1.8, 0, 1) : 0;
      default: return 0;
    }
  }

  function jobPercent() {
    if (!job) return 0;
    if (job.finished) return 100;
    const idx = STAGES.indexOf(job.stage);
    if (idx < 0) return 0;
    return Math.min(99, Math.round(((idx + stageFraction()) / STAGES.length) * 100));
  }

  function computeHint() {
    if (!job) return { icon: '👈', text: 'Chọn một đơn hàng bên trái rồi bấm “Nhận việc” để bắt đầu ca sửa chữa.' };
    if (job.finished) return { icon: '✨', text: 'Hoàn tất! Em máy đã lên nguồn.' };
    if (job.pendingStage) {
      switch (job.pendingStage.name) {
        case 'unscrew': return { icon: '✨', text: job.extSkipped ? 'Bỏ qua lau bụi vỏ — chuyển sang tháo ốc...' : 'Vỏ máy đã sạch! Chuẩn bị tháo ốc...' };
        case 'removeCover': return { icon: '✨', text: 'Đã tháo xong 4 ốc! Chuẩn bị tháo vỏ...' };
        case 'disconnectPower': return { icon: '✨', text: job.cleanSkipped ? 'Bỏ qua lau bụi trong — chuyển sang tháo nguồn...' : 'Bo mạch đã sạch! Chuẩn bị tháo nguồn...' };
        case 'inspect': return { icon: '✨', text: 'Đã tháo cả 2 cáp nguồn! Chuẩn bị kiểm tra linh kiện...' };
        case 'replace': return { icon: '✨', text: 'Đã kiểm tra xong! Chuẩn bị thay linh kiện...' };
        case 'reconnectPower': return { icon: '✨', text: 'Đã thay linh kiện xong! Chuẩn bị lắp nguồn...' };
        case 'attachCover': return { icon: '✨', text: job.skipReconnect ? 'Bỏ qua lắp nguồn — chuẩn bị lắp vỏ...' : 'Đã cắm cáp nguồn! Chuẩn bị lắp vỏ...' };
        case 'screwInstall': return { icon: '✨', text: 'Đã lắp vỏ! Chuẩn bị lắp ốc...' };
        case 'powerTest': return { icon: '✨', text: 'Đã lắp đủ 4 ốc! Chuẩn bị bật thử...' };
        default: break;
      }
    }
    switch (job.stage) {
      case 'wipe':
        return { icon: '🧽', text: 'Lau bụi vỏ máy: giữ và kéo cọ qua các vết bẩn trên vỏ. Làm sạch hết (bỏ qua sẽ làm máy không lên nguồn khi bật thử).' };
      case 'unscrew':
        return { icon: '🔩', text: 'Tháo ốc: giữ chuột/ngón tay lên từng con ốc đến khi vòng tiến độ đầy. Ốc tháo ra sẽ bay vào khay từ tính bên phải.' };
      case 'removeCover':
        return { icon: '🔧', text: 'Tháo vỏ: kéo nắp máy ra khỏi khung (hoặc chạm nhẹ vào nắp) để xem bo mạch bên trong.' };
      case 'clean': {
        const pct = job.dustInitial > 0 ? Math.round(clamp((1 - dustRemaining() / job.dustInitial) * 100, 0, 100)) : 100;
        return { icon: '🧹', text: `Lau bụi trong: giữ và kéo cọ qua bụi bẩn trên bo mạch. Đã làm sạch ${pct}% (bỏ qua sẽ bị lỗi khi bật thử).` };
      }
      case 'disconnectPower': {
        const still = CABLE_KEYS.filter((k) => job.cables[k].connected).map((k) => CABLE_NAMES[k]);
        if (!still.length) return { icon: '✨', text: 'Đã tháo nguồn! Chuẩn bị kiểm tra linh kiện...' };
        return { icon: '🔌', text: `Tháo nguồn: chạm vào đầu cắm ${still.join(' và ')} để rút khỏi bo mạch. Còn ${still.length} cáp chưa tháo.` };
      }
      case 'inspect': {
        const all = Object.keys(GADGETS[job.type].slots).length;
        const left = Math.max(0, all - scannedCount());
        return { icon: '🔎', text: left > 0 ? `Kiểm tra linh kiện: chạm từng linh kiện để đo. Còn ${left} linh kiện chưa kiểm tra.` : 'Đã kiểm tra xong! Chuẩn bị thay linh kiện...' };
      }
      case 'replace': {
        const reconnectPending = job.slots.some((s) => s.fix === 'reconnect' && !s.installed);
        const replacePending = job.slots.some((s) => s.fix === 'replace' && (!s.removed || !s.installed));
        if (job.heldPart !== null && job.tray[job.heldPart]) {
          const it = job.tray[job.heldPart];
          return { icon: '👆', text: `Đang cầm ${PARTS[it.partId].short.toLowerCase()}. Chạm vào ô trống cùng loại để lắp (hoặc kéo thả vào ô).` };
        }
        if (job.slots.some((s) => s.fix === 'replace' && s.removed && !s.installed)) {
          return { icon: '🔋', text: 'Chọn linh kiện mới ở khay bên phải rồi lắp vào ô trống đang nhấp nháy.' };
        }
        if (reconnectPending && !replacePending) return { icon: '🔌', text: 'Chạm vào linh kiện viền cam (↯) để nối lại cáp lỏng cho máy.' };
        if (reconnectPending && replacePending) return { icon: '🔧', text: 'Chạm linh kiện viền đỏ để tháo và thay mới; chạm linh kiện viền cam ↯ để nối lại cáp lỏng.' };
        if (replacePending) return { icon: '🔧', text: 'Chạm vào linh kiện bị lỗi (viền đỏ nhấp nháy) để tháo nó ra khỏi máy.' };
        return { icon: '✨', text: 'Đã thay xong linh kiện! Chuẩn bị lắp nguồn...' };
      }
      case 'reconnectPower': {
        const connected = cableConnectedCount();
        if (job.selectedCable) {
          return { icon: '🔌', text: `Đang cầm ${CABLE_NAMES[job.selectedCable]}. Chạm vào ${CABLE_PORTS[job.selectedCable]} trên bo mạch để cắm (chạm cổng khác sẽ bị đấu nhầm).` };
        }
        if (connected === 0) return { icon: '🔌', text: 'Lắp nguồn: chạm đầu cắm Cáp pin hoặc Cáp màn hình rồi chạm cổng PIN / MÀN HÌNH để cắm. Có thể bấm “Bỏ qua lắp nguồn” nhưng máy sẽ không lên!' };
        if (connected < 2) return { icon: '🔌', text: `Đã cắm ${connected}/2 cáp. Chạm đầu cắm còn lại rồi chạm cổng tương ứng (chạm cáp đã cắm để rút ra nếu cần).` };
        return { icon: '✨', text: 'Đã cắm đủ 2 cáp nguồn! Chuẩn bị lắp vỏ...' };
      }
      case 'attachCover':
        return { icon: '🧲', text: 'Lắp vỏ: kéo nắp máy về đúng khung (hoặc chạm nhẹ vào nắp) rồi thả tay để lắp lại vỏ.' };
      case 'screwInstall': {
        const left = job.screws.filter((s) => s.state === 'out').length;
        return { icon: '🔧', text: `Lắp ốc: giữ lên từng lỗ ốc trống trên nắp để lấy ốc từ khay từ tính và bắt vào. Còn ${left} ốc.` };
      }
      case 'powerTest':
        if (job.bootStarted) return { icon: '✨', text: 'Máy đã lên nguồn! Màn hình sáng — đang khởi động...' };
        if (job.powerFail && job.powerFail.length) return { icon: '⚠️', text: 'Máy chưa lên nguồn! Chạm nút nguồn để kiểm tra lại và xem danh sách lỗi còn thiếu.' };
        return { icon: '⚡', text: 'Bật thử ON/OFF: chạm nút nguồn. Nếu đủ đúng 11 bước, màn hình sẽ sáng; nếu thiếu/sai bước, máy sẽ báo lỗi và không lên nguồn.' };
      default:
        return { icon: '👆', text: '' };
    }
  }

  function refreshHint(force) {
    const bar = $('#hintBar');
    if (!started) { bar.classList.add('hidden'); return; }
    const h = computeHint();
    const key = h.icon + '|' + h.text;
    if (!force && key === hintCache) return;
    hintCache = key;
    bar.classList.remove('hidden');
    $('#hintIcon').textContent = h.icon;
    $('#hintText').textContent = h.text;
    updateFtueCoach();
  }

  function updateSkipButton() {
    const btn = $('#btnSkipClean');
    if (!btn) return;
    const stageOk = job && (job.stage === 'wipe' || job.stage === 'clean' || job.stage === 'reconnectPower');
    const show = !!(started && job && !job.finished && !job.pendingStage && stageOk);
    btn.classList.toggle('hidden', !show);
    if (show) {
      btn.textContent = job.stage === 'wipe' ? '⏭ Bỏ qua lau bụi vỏ'
        : job.stage === 'clean' ? '⏭ Bỏ qua lau bụi trong'
        : '⏭ Bỏ qua lắp nguồn (sẽ lỗi)';
    }
  }

  function skipCleanStage() {
    if (!job || job.pendingStage) return;
    if (job.stage === 'wipe' && !job.extDone) {
      job.extSkipped = true;
      audio.sfx('click');
      toast('Đã bỏ qua lau bụi vỏ — máy sẽ không lên nguồn khi bật thử!', 'warn');
      const nextAfterWipe = job.recoverToPowerTest
        ? ((job.cleanSkipped || !job.dustDone) ? 'clean' : 'powerTest')
        : 'unscrew';
      job.pendingStage = { name: nextAfterWipe, t: 0.3 };
      refreshHint(true); updateSkipButton();
    } else if (job.stage === 'clean' && !job.dustDone) {
      job.cleanSkipped = true;
      audio.sfx('click');
      toast('Đã bỏ qua lau bụi trong — máy sẽ không lên nguồn khi bật thử!', 'warn');
      job.pendingStage = { name: job.recoverToPowerTest ? 'powerTest' : 'disconnectPower', t: 0.3 };
      refreshHint(true); updateSkipButton();
    } else if (job.stage === 'reconnectPower') {
      job.skipReconnect = true;
      job.selectedCable = null;
      audio.sfx('click');
      toast('Đã bỏ qua lắp nguồn — máy sẽ không lên nguồn khi bật thử!', 'warn');
      job.pendingStage = { name: 'attachCover', t: 0.35 };
      refreshHint(true); updateSkipButton();
    }
  }

  /* ============================================================
     XỬ LÝ BỤI BẨN
     ============================================================ */

  function dustRemaining() {
    if (!job) return 0;
    return job.dust.reduce((sum, d) => sum + Math.max(0, d.amount), 0);
  }

  function extRemaining() {
    if (!job) return 0;
    return job.extDust.reduce((sum, d) => sum + Math.max(0, d.amount), 0);
  }

  function cleanlinessPct() {
    if (!job) return 100;
    const total = job.totalDirtInitial || 0;
    if (total <= 0) return 100;
    const left = extRemaining() + dustRemaining();
    return clamp(Math.round((1 - left / total) * 100), 0, 100);
  }

  function fullResult(rarity, note, paint) {
    const d = dateLabel();
    const it = DATA.makeShowcaseItem(job.type, rarity, d, note, paint || null);
    if (job.variant) {
      it.variant = job.variant;
      it.title = GADGETS[job.type].short + ' — ' + job.variant;
    }
    return it;
  }

  function cleanAt(x, y, amount) {
    if (!job || job.stage !== 'clean' || job.dustDone || job.cleanSkipped) return 0;
    const radius = brushRadius();
    let touched = 0;
    job.dust.forEach((d) => {
      if (d.amount <= 0) return;
      const reach = radius + d.r * 0.56;
      const dd = Math.hypot(x - d.x, y - d.y);
      if (dd < reach) {
        const falloff = 0.55 + 0.45 * (1 - dd / reach);
        const before = d.amount;
        d.amount = Math.max(0, d.amount - amount * falloff);
        touched++;
        if (before > 0 && d.amount <= 0) spawnBurst(d.x, d.y, '#f3e2c2', 7);
      }
    });
    if (touched > 0 && dustRemaining() <= 0.02) {
      job.dust.forEach((d) => { d.amount = 0; });
      job.dustDone = true;
      audio.sfx('dustDone');
      spawnSparkles(CX, CY, 14);
      floatText(CX, CY - 76, 'Sạch bong!', '#b8ffe6');
      job.pendingStage = { name: job.recoverToPowerTest ? 'powerTest' : 'disconnectPower', t: 0.5 };
      refreshHint(true);
      updateSkipButton();
    }
    return touched;
  }

  function cleanExteriorAt(rx, ry, amount) {
    if (!job || job.stage !== 'wipe' || job.extDone || job.extSkipped) return 0;
    const g = GADGETS[job.type];
    const radius = brushRadius();
    let touched = 0;
    job.extDust.forEach((d) => {
      if (d.amount <= 0) return;
      const reach = radius + d.r * 0.56;
      const dd = Math.hypot(rx - d.rx, ry - d.ry);
      if (dd < reach) {
        const falloff = 0.55 + 0.45 * (1 - dd / reach);
        const before = d.amount;
        d.amount = Math.max(0, d.amount - amount * falloff);
        touched++;
        if (before > 0 && d.amount <= 0) spawnBurst(CX + d.rx, CY + d.ry, '#f3e2c2', 7);
      }
    });
    if (touched > 0 && extRemaining() <= 0.02) {
      job.extDust.forEach((d) => { d.amount = 0; });
      job.extDone = true;
      audio.sfx('dustDone');
      spawnSparkles(CX, CY, 12);
      floatText(CX, CY - g.h * 0.36, 'Vỏ sạch bóng!', '#b8ffe6');
      const nextAfterWipe = job.recoverToPowerTest
        ? ((job.cleanSkipped || !job.dustDone) ? 'clean' : 'powerTest')
        : 'unscrew';
      job.pendingStage = { name: nextAfterWipe, t: 0.42 };
      refreshHint(true);
      updateSkipButton();
    }
    return touched;
  }

  /* ============================================================
     THẺ ĐƠN HÀNG
     ============================================================ */

  function renderOrderCard() {
    const el = $('#orderCard');
    if (!started) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');

    if (!job) {
      if (speed.active && !speed.ended) {
        el.innerHTML = `
          <div class="ticket-top"><span class="kicker hot">CHẠY ĐUA · CHUẨN BỊ MÁY KẾ TIẾP</span></div>
          <div class="cust">
            <div class="avatar big" style="--av:#2e9b91">⚡</div>
            <div>
              <div class="cust-name">Đang lấy máy mới...</div>
              <div class="cust-sub">Combo ×${speedComboMult().toFixed(1)} · Còn ${Math.ceil(speed.remaining)} giây</div>
            </div>
          </div>`;
        return;
      }
      const order = state.orders[state.orderIndex];
      if (!order) { el.innerHTML = ''; return; }
      const g = GADGETS[order.type];
      el.innerHTML = `
        <div class="ticket-top">
          <span class="kicker">ĐƠN HÀNG TIẾP THEO${isVipOrder(order) ? ' <span class="vip-badge">★ VIP</span>' : ''}</span>
          <div class="pager">
            <button type="button" data-act="prev" aria-label="Đơn trước">‹</button>
            <span>${state.orderIndex + 1}/${state.orders.length}</span>
            <button type="button" data-act="next" aria-label="Đơn sau">›</button>
          </div>
        </div>
        <div class="cust">
          <div class="avatar" style="--av:${order.avColor}">${DATA.initials(order.name)}</div>
          <div>
            <div class="cust-name">${order.name}</div>
            <div class="cust-sub">Khách ghé xưởng · mang theo ${g.emoji}</div>
          </div>
        </div>
        <p class="quote">“${order.quote}”</p>
        <div class="device-line">
          <span class="dev-emoji">${g.emoji}</span>
          <div>
            <strong>${g.name}</strong>
            <div class="fault-row"><span class="fault-chip unknown">🔎 Cần kiểm tra khi nhận việc</span></div>
          </div>
        </div>
        <div class="ticket-divider"></div>
        <div class="reward-row"><span>Tiền công ước tính</span><b>${order.reward} <small>xu</small></b></div>
        <button type="button" class="btn coral wfull" data-act="accept">Nhận việc <span>→</span></button>
      `;
      return;
    }

    const g = GADGETS[job.type];
    const pct = jobPercent();
    const isVipJob = job.mode === 'order' && !!(job.vip || (job.spec && job.spec.vip));
    const modeKicker = job.mode === 'order' ? 'ĐANG SỬA ĐƠN KHÁCH'
      : job.mode === 'market' ? (job.rare ? 'HÀNG HIẾM · ĐANG HỒI SINH' : 'HÀNG CHỢ · ĐANG HỒI SINH')
      : job.mode === 'speed' ? `CHẠY ĐUA · CHUỖI ${speed.jobs} MÁY`
      : 'HỘP QUÀ NGÀY · ĐANG HỒI SINH';

    let chipsHtml;
    if (job.fullyDiagnosed) {
      chipsHtml = job.slots.map((s) => {
        const f = FAULTS[s.faultId];
        const cls = s.fix === 'reconnect' ? 'loose' : '';
        return `<span class="fault-chip ${cls}">${f.emoji} ${f.label}</span>`;
      }).join('');
    } else {
      chipsHtml = '<span class="fault-chip unknown">🔎 Chưa kiểm tra</span>';
    }

    let custHtml;
    if (job.mode === 'order' && job.customer) {
      custHtml = `
        <div class="cust">
          <div class="avatar" style="--av:${job.customer.avColor}">${DATA.initials(job.customer.name)}</div>
          <div>
            <div class="cust-name">${job.customer.name}</div>
            <div class="cust-sub">“${job.customer.quote}”</div>
          </div>
        </div>`;
    } else if (job.mode === 'speed') {
      custHtml = `
        <div class="cust">
          <div class="avatar big" style="--av:#2e9b91">⚡</div>
          <div>
            <div class="cust-name">${g.short}</div>
            <div class="cust-sub">Chạy đua · Combo ×${speedComboMult().toFixed(1)} · Còn ${Math.ceil(speed.remaining)} giây</div>
          </div>
        </div>`;
    } else {
      const sub = job.mode === 'daily' ? 'Hộp quà ngày · 2 lỗi ẩn' : (job.rare ? 'Bản giới hạn · 2 lỗi ẩn' : `Đồ hỏng mua từ chợ · ${job.faults.length} lỗi ẩn`);
      custHtml = `
        <div class="cust">
          <div class="avatar big" style="--av:${job.mode === 'daily' ? '#8b6ee8' : '#e0835e'}">${job.mode === 'daily' ? '🎁' : '🏷️'}</div>
          <div>
            <div class="cust-name">${job.mode === 'daily' ? job.title : (job.rare ? job.title : g.name)}</div>
            <div class="cust-sub">${sub}</div>
          </div>
        </div>`;
    }

    const isSpeed = job.mode === 'speed';
    const rewardLabel = isSpeed ? 'Thưởng tốc độ (×1.4 × combo)' : job.mode === 'order' ? 'Tiền công' : job.mode === 'market' ? 'Giá bán cơ bản' : 'Phần thưởng';
    const rewardVal = isSpeed ? Math.round(job.reward * SPEED_BASE_MULT) : job.mode === 'order' ? job.reward : job.mode === 'market' ? job.salePrice : job.reward;
    const actionBtn = isSpeed
      ? '<button type="button" class="btn ghost small wfull" data-act="stopSpeed">Dừng Chạy đua</button>'
      : '<button type="button" class="btn ghost small wfull" data-act="abandon">Tạm dừng &amp; bỏ việc này</button>';

    el.innerHTML = `
      <div class="ticket-top">
        <span class="kicker hot">${modeKicker}${isVipJob ? ' <span class="vip-badge">★ VIP</span>' : ''}</span>
        <span class="kicker">${pct}%</span>
      </div>
      ${custHtml}
      <div class="ticket-divider"></div>
      <div class="device-line">
        <span class="dev-emoji">${g.emoji}</span>
        <div>
          <strong>${job.mode === 'market' && job.rare ? job.title : (job.mode === 'speed' ? job.title : g.name)}</strong>
          <div class="fault-row">${chipsHtml}</div>
        </div>
      </div>
      <div class="ticket-divider"></div>
      <div class="reward-row"><span>${rewardLabel}</span><b>${rewardVal} <small>xu</small></b></div>
      ${actionBtn}
    `;
  }

  function acceptOrder() {
    if (job || modal || (speed.active && !speed.ended)) return;
    const o = state.orders[state.orderIndex];
    if (!o) return;
    const g = GADGETS[o.type];
    const vip = isVipOrder(o);
    audio.sfx('uiOpen');
    startJob({
      mode: 'order', type: o.type, faults: o.faults, reward: o.reward, title: g.name,
      orderId: o.id, maxTip: Math.round(o.reward * 0.3), vip,
      customer: { name: o.name, avColor: o.avColor, quote: o.quote }
    });
    if (job) job.vip = vip;
    toast(vip
      ? `Đã nhận đơn VIP: ${g.short} của ${o.name}. Lau bụi vỏ rồi tháo ốc nhé!`
      : `Đã nhận việc: ${g.short} của ${o.name}. Lau bụi vỏ rồi tháo ốc nhé!`, 'good');
  }

  function cycleOrder(delta) {
    if (job) return;
    state.orderIndex = (state.orderIndex + delta + state.orders.length) % state.orders.length;
    audio.sfx('click');
    renderOrderCard();
    save();
  }

  function finalizeJob() {
    job = null; drag = null; currentResult = null; pointer.down = false; particles = []; hoverScrew = -1; hintCache = '';
    updateSteps();
    renderOrderCard();
    refreshHint(true);
    updateSkipButton();
    updateHUD();
    save();
  }

  /* ============================================================
     NẮP MÁY, ỐC VÍT, CÁP NGUỒN, KIỂM TRA, SỬA CHỮA
     ============================================================ */

  function getCoverNow(t) {
    const c = job.cover;
    const bobbing = job.stage === 'attachCover' && !c.tweening && !c.removing && !(drag && drag.kind === 'closeCover');
    if (bobbing) {
      return { x: c.x + Math.sin(t * 2.1) * 5, y: c.y + Math.cos(t * 1.7) * 4, rot: c.rot + Math.sin(t * 1.5) * 0.018 };
    }
    return { x: c.x, y: c.y, rot: c.rot };
  }

  function tweenCoverTo(x, y, rot, flags) {
    const c = job.cover;
    flags = flags || {};
    c.tweening = true; c.tx = x; c.ty = y; c.trot = rot;
    c.removing = !!flags.removing; c.returning = !!flags.returning;
  }

  function removeCover() {
    if (!job || job.stage !== 'removeCover') return;
    const c = job.cover;
    c.removing = true; c.returning = false;
    job.coverRemovedOk = true;
    tweenCoverTo(COVER_OFF.x, COVER_OFF.y, COVER_OFF.rot, { removing: true });
    audio.sfx('coverPop');
    spawnBurst(CX + c.x, CY + c.y, '#ffe6b8', 12);
    enterStage('clean');
  }

  function snapCoverHome() {
    if (!job || job.stage !== 'attachCover') return;
    drag = null; pointer.down = false;
    audio.sfx('snap');
    spawnBurst(CX, CY, '#ffe6b8', 10);
    tweenCoverTo(0, 0, 0, { returning: true });
  }

  /* ---------- Cáp nguồn: Cáp pin & Cáp màn hình ---------- */

  function cableWorld(key, layout) {
    const P = layout || Art.cablePositions(job.type, job);
    return { x: CX + P[key].x, y: CY + P[key].y };
  }

  function hitConnectedCable(p) {
    if (!job) return null;
    const P = Art.cablePositions(job.type, job);
    let best = null, bd = 30;
    CABLE_KEYS.forEach((k) => {
      if (!P[k].connected) return;
      const wx = CX + P[k].x, wy = CY + P[k].y;
      const d = dist(p.x, p.y, wx, wy);
      if (d <= 30 && d < bd) { best = k; bd = d; }
    });
    return best;
  }

  function hitCablePlug(p) {
    if (!job) return null;
    const P = Art.cablePositions(job.type, job);
    let best = null, bd = 30;
    CABLE_KEYS.forEach((k) => {
      if (P[k].connected) return;
      const wx = CX + P[k].x, wy = CY + P[k].y;
      const d = dist(p.x, p.y, wx, wy);
      if (d <= 30 && d < bd) { best = k; bd = d; }
    });
    return best;
  }

  function hitCablePort(p) {
    if (!job) return null;
    const ports = Art.cablePositions(job.type, job).ports;
    let best = null, bd = 25;
    CABLE_KEYS.forEach((k) => {
      const wx = CX + ports[k].x, wy = CY + ports[k].y;
      const d = dist(p.x, p.y, wx, wy);
      if (d <= 25 && d < bd) { best = k; bd = d; }
    });
    return best;
  }

  function nearestCableInfo(p) {
    const P = Art.cablePositions(job.type, job);
    const out = { connected: null, plug: null, port: null };
    CABLE_KEYS.forEach((k) => {
      const dk = dist(p.x, p.y, CX + P[k].x, CY + P[k].y);
      if (P[k].connected) {
        if (dk <= 32 && (!out.connected || dk < out.connected.d)) out.connected = { k, d: dk };
      } else if (dk <= 32 && (!out.plug || dk < out.plug.d)) {
        out.plug = { k, d: dk };
      }
      const dp = dist(p.x, p.y, CX + P.ports[k].x, CY + P.ports[k].y);
      if (dp <= 26 && (!out.port || dp < out.port.d)) out.port = { k, d: dp };
    });
    return out;
  }

  function disconnectCable(k) {
    if (!job || job.stage !== 'disconnectPower') return;
    const c = job.cables[k];
    if (!c.connected) return;
    const pos = cableWorld(k);
    c.connected = false; c.port = null; job.selectedCable = null;
    audio.sfx('partOut');
    spawnBurst(pos.x, pos.y, k === 'battery' ? '#ffb39c' : '#a8e9f7', 10);
    floatText(pos.x, pos.y - 28, `Đã rút ${CABLE_NAMES[k]}`, '#ffe0c2');
    if (CABLE_KEYS.every((x) => !job.cables[x].connected)) {
      job.cablesDisconnectedOk = true;
      job.pendingStage = { name: 'inspect', t: 0.55 };
      floatText(CX, CY - 96, 'Đã tháo nguồn!', '#ffe0a3');
    }
    refreshHint(true);
    updateSkipButton();
  }

  function unplugCable(k) {
    if (!job || job.stage !== 'reconnectPower') return;
    const c = job.cables[k];
    if (!c || !c.connected) return;
    const pos = cableWorld(k);
    c.connected = false; c.port = null;
    job.selectedCable = k;
    job.pendingStage = null;
    job.skipReconnect = false;
    audio.sfx('partOut');
    spawnBurst(pos.x, pos.y, k === 'battery' ? '#ffb39c' : '#a8e9f7', 8);
    floatText(pos.x, pos.y - 28, `Đã rút ${CABLE_NAMES[k]}`, '#ffe0c2');
    refreshHint(true);
    updateSkipButton();
  }

  function selectCable(k) {
    if (!job || job.stage !== 'reconnectPower') return;
    if (job.cables[k].connected) return;
    job.selectedCable = job.selectedCable === k ? null : k;
    audio.sfx('click');
    refreshHint(true);
  }

  function plugCable(portKey) {
    if (!job || job.stage !== 'reconnectPower') return;
    let k = job.selectedCable;
    if (!k) {
      if (job.cables[portKey] && !job.cables[portKey].connected) k = portKey;
      else k = CABLE_KEYS.find((x) => !job.cables[x].connected) || null;
      if (!k) { toast('Cả hai cáp đã được cắm. Chạm vào cáp đã cắm để rút ra nếu muốn đổi cổng.', 'info'); return; }
    }
    const ports = Art.cablePositions(job.type, job).ports;
    const px = CX + ports[portKey].x, py = CY + ports[portKey].y;
    job.cables[k].connected = true;
    job.cables[k].port = portKey;
    job.selectedCable = null;
    job.skipReconnect = false;
    audio.sfx('reconnect');
    spawnBurst(px, py, k === 'battery' ? '#ffb39c' : '#a8e9f7', 10);
    spawnSparkles(px, py, 4);
    floatText(px, py - 28, `Đã cắm ${CABLE_NAMES[k]}`, '#fff0c2');
    if (cableConnectedCount() === CABLE_KEYS.length) {
      job.pendingStage = { name: 'attachCover', t: 0.7 };
    }
    refreshHint(true);
    updateSkipButton();
    renderOrderCard();
  }

  /* ---------- Kiểm tra ON/OFF khi bật thử ---------- */

  function evaluatePower() {
    if (!job) return [];
    const fails = [];
    const add = (ok, text, stage) => { if (!ok) fails.push({ text, stage: stage || null }); };
    add(job.extDone && !job.extSkipped, 'Chưa lau bụi vỏ máy (bước 1).', 'wipe');
    add(job.screws.length > 0 && job.coverRemovedOk, 'Chưa tháo ốc & tháo vỏ đúng quy trình.', 'restart');
    add(job.dustDone && !job.cleanSkipped, 'Chưa lau bụi bên trong bo mạch (bước 4).', 'clean');
    add(job.cablesDisconnectedOk, 'Chưa tháo nguồn (cáp pin, cáp màn hình) trước khi kiểm tra / thay linh kiện.', 'restart');
    add(job.fullyDiagnosed, 'Chưa kiểm tra linh kiện (bước 6).', 'restart');
    add(job.slots.every((s) => s.installed), 'Còn linh kiện lỗi chưa được thay hoặc nối lại.', 'restart');
    const b = job.cables.battery, s = job.cables.screen;
    const missing = [];
    if (!b.connected) missing.push('Cáp pin');
    if (!s.connected) missing.push('Cáp màn hình');
    add(missing.length === 0, `Chưa lắp lại ${missing.join(' và ')} vào bo mạch.`, 'reconnectPower');
    const wrong = [];
    if (b.connected && b.port !== 'battery') wrong.push('Cáp pin đang cắm nhầm sang cổng MÀN HÌNH');
    if (s.connected && s.port !== 'screen') wrong.push('Cáp màn hình đang cắm nhầm sang cổng PIN');
    add(wrong.length === 0, wrong.length ? wrong.join('; ') + '.' : '', 'reconnectPower');
    add(!!job.coverInstalled && job.cover.visible && Math.hypot(job.cover.x, job.cover.y) < 2, 'Chưa lắp vỏ máy (bước 9).', 'attachCover');
    add(job.screws.every((x) => x.state === 'in'), 'Chưa lắp đủ 4 ốc vào nắp máy (bước 10).', 'screwInstall');
    return fails.filter((f) => f.text);
  }

  function runPowerCheck() {
    if (!job || job.stage !== 'powerTest' || job.bootStarted || job.finished) return;
    job.powerAttempts += 1;
    const fails = evaluatePower();
    if (fails.length === 0) {
      job.powerFail = null;
      job.powerOn = true;
      job.bootStarted = true;
      job.bootT = 0;
      audio.sfx('powerOn');
      spawnSparkles(CX, CY, 16);
      particles.push({ shape: 'ring', x: CX, y: CY, vx: 0, vy: 0, gravity: 0, life: 0.8, maxLife: 0.8, size: 30, grow: 230, color: '#ffe08a' });
      refreshHint(true);
      renderOrderCard();
      return;
    }
    job.powerOn = false;
    job.bootStarted = false;
    job.powerFail = fails;
    job.shakeT = 0.5;
    retainEvent('power_fail', {
      count: 1, type: job.type, attempts: job.powerAttempts,
      stages: fails.map((f) => f.stage || 'dust')
    }, { mode: job.mode, level: state.level, reasons: fails.map((f) => f.text) });
    audio.sfx('error');
    spawnBurst(CX, CY, '#ff7a6b', 16);
    floatText(CX, CY - 116, 'Không lên nguồn!', '#ffb4a8');
    openPowerErrorModal(fails);
  }

  function openPowerErrorModal(fails) {
    const canReconnect = fails.every((f) => f.stage === 'reconnectPower');
    // Only skipped dust (wipe/clean) failed and there is no unrecoverable structural error:
    // offer a clean recovery back to the skipped dust stage without resetting repaired slots.
    const isDustStage = (f) => f && (f.stage === 'wipe' || f.stage === 'clean');
    const dustFails = fails.filter(isDustStage);
    const canClean = dustFails.length > 0 && fails.every((f) => isDustStage(f) || f.stage === 'reconnectPower') &&
      !!(job && (job.extSkipped || job.cleanSkipped || !job.extDone || !job.dustDone));
    const html = `
      <div class="complete-emoji" style="background:linear-gradient(135deg,#ffd0c8,#ff9d8d)">🔌</div>
      <div class="complete-stars" style="color:#e0584a">✕ ✕ ✕</div>
      <h2>Máy không lên nguồn!</h2>
      <p class="complete-sub">Màn hình vẫn tối vì quy trình còn thiếu hoặc sai bước. Hãy kiểm tra danh sách sau:</p>
      <div class="receipt power-error-list">
        ${fails.map((f) => `<div class="receipt-line power-error-line"><span>✕</span><b>${f.text}</b></div>`).join('')}
      </div>
      <div class="complete-actions">
        ${canReconnect ? '<button type="button" class="btn teal" id="btnPowerReconnect">Quay lại lắp nguồn</button>' : ''}
        ${canClean ? '<button type="button" class="btn teal" id="btnPowerClean">Quay lại lau bụi</button>' : ''}
        <button type="button" class="btn coral" id="btnPowerRestart">Làm lại từ đầu</button>
      </div>`;
    openModal(html, { type: 'power_error', cls: 'complete', locked: true, closable: false });
    const rec = $('#btnPowerReconnect');
    if (rec) rec.addEventListener('click', () => { audio.sfx('uiClose'); closeModal(true); recoverToReconnect(); });
    const cln = $('#btnPowerClean');
    if (cln) cln.addEventListener('click', () => { audio.sfx('uiClose'); closeModal(true); recoverToDustStage(); });
    const rst = $('#btnPowerRestart');
    if (rst) rst.addEventListener('click', () => { audio.sfx('uiOpen'); closeModal(true); restartCurrentJob(); });
  }

  function recoverToReconnect() {
    if (!job) return;
    const c = job.cover;
    c.visible = false; c.tweening = false; c.removing = false; c.returning = false;
    c.x = COVER_OFF.x; c.y = COVER_OFF.y; c.rot = COVER_OFF.rot; c.alpha = 1;
    job.coverInstalled = false;
    job.screws.forEach((s) => { s.state = 'out'; s.progress = 0; });
    job.bootStarted = false; job.bootT = 0; job.powerOn = false; job.powerFail = null;
    job.selectedCable = null; job.skipReconnect = false; job.shakeT = 0;
    drag = null; pointer.down = false; particles = []; hoverScrew = -1;
    enterStage('reconnectPower');
    retainEvent('reconnect', { count: 1, type: job.type }, { mode: job.mode, level: state.level });
    toast('Đã mở lại nắp để sửa phần nguồn. Cắm đúng cáp rồi lắp lại vỏ và ốc nhé!', 'info');
  }

  function recoverToDustStage() {
    if (!job) return;
    const needWipe = !!job.extSkipped || !job.extDone;
    const needClean = !!job.cleanSkipped || !job.dustDone;
    // Redo the skipped dust step(s); keep every repaired slot, diagnosis and cable intact.
    job.extSkipped = false;
    job.cleanSkipped = false;
    job.bootStarted = false; job.bootT = 0; job.powerOn = false; job.powerFail = null;
    job.selectedCable = null; job.skipReconnect = false; job.shakeT = 0;
    job.pendingStage = null;
    job.recoverToPowerTest = true;
    drag = null; pointer.down = false; particles = []; hoverScrew = -1; hintCache = '';
    // Assemble the machine so exterior wipe can be done; screws/cover return to the fitted state.
    const c = job.cover;
    c.visible = true; c.tweening = false; c.removing = false; c.returning = false;
    c.x = 0; c.y = 0; c.rot = 0; c.alpha = 1;
    job.coverInstalled = true;
    job.screws.forEach((s) => { s.state = 'in'; s.progress = 1; });
    if (needWipe) {
      job.extDone = false;
      job.extDust.forEach((d) => { d.amount = 1; });
      enterStage('wipe');
      toast('Đã quay lại bước lau bụi vỏ máy. Các bước đã làm vẫn được giữ nguyên!', 'info');
    } else if (needClean) {
      job.dustDone = false;
      job.dust.forEach((d) => { d.amount = 1; });
      enterStage('clean');
      toast('Đã mở lại nắp máy để lau bụi bên trong. Các linh kiện đã sửa vẫn được giữ nguyên!', 'info');
    } else {
      job.recoverToPowerTest = false;
      enterStage('powerTest');
    }
    refreshHint(true);
    updateSkipButton();
    renderOrderCard();
  }

  function restartCurrentJob() {
    if (!job) return;
    const spec = job.spec;
    if (!spec) return;
    const paintCopy = job.paint ? Object.assign({}, job.paint) : null;
    const payload = Object.assign({}, spec, { paint: paintCopy });
    // Chạy đua: giữ nguyên đồng hồ khi làm lại máy hiện tại vì startJob không đụng tới phiên speed.
    startJob(payload);
    audio.sfx('uiOpen');
    toast('Đã làm lại từ đầu ca này. Lần này hãy làm đủ 11 bước nhé!', 'info');
  }

  function hitScrew(p) {
    if (!job) return -1;
    const g = GADGETS[job.type];
    const cover = getCoverNow(timeNow);
    for (let i = 0; i < g.screws.length; i++) {
      const pos = Art.coverPoint(cover, g.screws[i][0], g.screws[i][1]);
      if (dist(p.x, p.y, pos.x, pos.y) <= 24) return i;
    }
    return -1;
  }

  function hitDiagnoseModule(p) {
    if (!job) return null;
    const g = GADGETS[job.type];
    for (const key of Object.keys(g.slots)) {
      const r = g.slots[key];
      if (Math.abs(p.x - (CX + r.x)) <= r.w / 2 + 8 && Math.abs(p.y - (CY + r.y)) <= r.h / 2 + 8) return key;
    }
    return null;
  }

  function hitEmptySocket(p, pad) {
    if (!job) return -1;
    pad = pad === undefined ? 9 : pad;
    const g = GADGETS[job.type];
    for (let i = 0; i < job.slots.length; i++) {
      const slot = job.slots[i];
      if (slot.fix !== 'replace' || !slot.removed || slot.installed) continue;
      const r = g.slots[slot.slotKey];
      if (Math.abs(p.x - (CX + r.x)) <= r.w / 2 + pad && Math.abs(p.y - (CY + r.y)) <= r.h / 2 + pad) return i;
    }
    return -1;
  }

  function hitFault(p) {
    if (!job) return -1;
    const g = GADGETS[job.type];
    for (let i = 0; i < job.slots.length; i++) {
      const slot = job.slots[i];
      if (slot.installed) continue;
      if (slot.fix === 'replace' && slot.removed) continue;
      const r = g.slots[slot.slotKey];
      if (Math.abs(p.x - (CX + r.x)) <= r.w / 2 + 4 && Math.abs(p.y - (CY + r.y)) <= r.h / 2 + 4) return i;
    }
    return -1;
  }

  function hitTray(p) {
    if (!job || !job.needsTray) return -1;
    const rects = Art.trayRects();
    for (let i = 0; i < job.tray.length; i++) {
      if (job.tray[i].placed) continue;
      if (Art.pointInRect(p.x, p.y, rects[i], 0)) return i;
    }
    return -1;
  }

  function checkReplaceComplete() {
    if (!job) return;
    if (job.slots.every((s) => s.installed) && !job.pendingStage) {
      job.pendingStage = { name: 'reconnectPower', t: 0.62 };
      refreshHint(true);
      renderOrderCard();
    }
  }

  function removeSlot(idx) {
    const slot = job && job.slots[idx];
    if (!slot || slot.fix !== 'replace' || slot.removed) return;
    slot.removed = true; slot.installed = false;
    const r = GADGETS[job.type].slots[slot.slotKey];
    spawnBurst(CX + r.x, CY + r.y, '#ffb08a', 10);
    floatText(CX + r.x, CY + r.y - 26, 'Đã tháo linh kiện cũ', '#ffe0c2');
    audio.sfx('partOut');
    refreshHint(true);
  }

  function reconnectSlot(idx) {
    const slot = job && job.slots[idx];
    if (!slot || slot.fix !== 'reconnect' || slot.installed) return;
    slot.installed = true; slot.removed = false;
    const r = GADGETS[job.type].slots[slot.slotKey];
    spawnBurst(CX + r.x, CY + r.y, '#ffe0a3', 13);
    spawnSparkles(CX + r.x, CY + r.y, 6);
    floatText(CX + r.x, CY + r.y - 30, 'Đã nối lại cáp!', '#fff0c2');
    audio.sfx('reconnect');
    retainEvent('reconnect', { count: 1, type: job.type, fault: slot.faultId }, { mode: job.mode, level: state.level, slot: slot.slotKey });
    refreshHint(true);
    checkReplaceComplete();
  }

  function tryInstallSlot(idx) {
    const slot = job && job.slots[idx];
    if (!slot || slot.fix !== 'replace' || !slot.removed || slot.installed) return;
    if (job.heldPart === null || !job.tray[job.heldPart]) {
      toast('Chọn linh kiện mới ở khay bên phải trước nhé!', 'warn');
      return;
    }
    const item = job.tray[job.heldPart];
    const need = FAULTS[slot.faultId].part;
    const r = GADGETS[job.type].slots[slot.slotKey];
    const px = CX + r.x, py = CY + r.y;
    if (item.partId === need) {
      slot.installed = true; item.placed = true; job.heldPart = null;
      spawnBurst(px, py, '#9ff5cf', 12); spawnSparkles(px, py, 4);
      floatText(px, py - 32, 'Lắp xong!', '#b8ffe6');
      audio.sfx('partIn');
      refreshHint(true);
      checkReplaceComplete();
      retainEvent('part_replaced', { count: 1, type: job.type }, { mode: job.mode, level: state.level });
    } else {
      job.mistakes += 1;
      audio.sfx('error');
      toast(`Không khớp! Ô này cần ${PARTS[need].short.toLowerCase()}, không phải ${PARTS[item.partId].short.toLowerCase()}. (Lỗi thao tác +1)`, 'bad');
      refreshHint(true);
    }
  }

  function diagnoseModule(key) {
    if (!job || job.stage !== 'inspect' || job.diag[key]) return;
    const g = GADGETS[job.type];
    if (!g.slots[key]) return;
    job.diag[key] = true;
    const r = g.slots[key];
    const x = CX + r.x, y = CY + r.y;
    const idx = job.slots.findIndex((s) => s.slotKey === key);
    if (idx >= 0) {
      const slot = job.slots[idx];
      slot.diagnosed = true;
      const loose = slot.fix === 'reconnect';
      audio.sfx('scanFault');
      spawnBurst(x, y, loose ? '#ffcf7a' : '#ff9a86', 9);
      floatText(x, y - 28, loose ? 'Cáp lỏng!' : 'Linh kiện lỗi!', loose ? '#ffe0a3' : '#ffc4b8');
    } else {
      audio.sfx('scanOk');
      spawnBurst(x, y, '#9ff5cf', 7);
      floatText(x, y - 28, 'Hoạt động tốt', '#b8ffe6');
    }
    const keys = Object.keys(g.slots);
    if (keys.every((k) => job.diag[k])) {
      job.fullyDiagnosed = true;
      job.pendingStage = { name: 'replace', t: 0.62 };
      renderOrderCard();
    }
    refreshHint(true);
  }

  /* ============================================================
     SỰ KIỆN CON TRỎ
     ============================================================ */

  function getPos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  }

  function inStage(p) { return p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H; }

  function onPointerDown(e) {
    if (!started || modal || monetization.isBusy()) return;
    e.preventDefault();
    audio.unlock();
    const p = getPos(e);
    pointer.x = p.x; pointer.y = p.y; pointer.inside = inStage(p); pointer.down = true;
    if (!job || job.finished) return;
    const stage = job.stage;

    if (stage === 'wipe' || stage === 'clean') {
      drag = { kind: 'brush', pointerId: e.pointerId, startX: p.x, startY: p.y, moved: false };
      if (stage === 'wipe' && !job.extSkipped && !job.extDone) cleanExteriorAt(p.x - CX, p.y - CY, 0.055 * brushSpeed());
      if (stage === 'clean' && !job.cleanSkipped && !job.dustDone) cleanAt(p.x, p.y, 0.055 * brushSpeed());
      brushSfxT = 0.06;
      refreshHint(true);
      return;
    }

    if (stage === 'unscrew') {
      const idx = hitScrew(p);
      if (idx >= 0) {
        const sc = job.screws[idx];
        if (sc.state === 'on' && sc.progress < 1) {
          drag = { kind: 'screw', index: idx, pointerId: e.pointerId };
          job.screwSfxT = 0;
        }
        return;
      }
      // Cố tình tháo vỏ khi chưa tháo hết ốc → báo lỗi sai bước
      const coverTmp = getCoverNow(timeNow);
      const leftScrew = job.screws.filter((s) => s.state !== 'out').length;
      if (leftScrew > 0 && Art.coverPointAt(job.type, coverTmp, p.x, p.y)) {
        job.shakeT = 0.25;
        audio.sfx('error');
        toast(`Còn ${leftScrew} ốc chưa tháo! Giữ lên từng con ốc để tháo hết trước khi tháo vỏ nhé.`, 'warn');
      }
      return;
    }

    if (stage === 'removeCover') {
      const cover = getCoverNow(timeNow);
      if (Art.coverPointAt(job.type, cover, p.x, p.y)) {
        drag = { kind: 'cover', pointerId: e.pointerId, startX: p.x, startY: p.y, baseX: job.cover.x, baseY: job.cover.y, moved: false, lifted: false };
      }
      return;
    }

    if (stage === 'disconnectPower') {
      const ck = hitConnectedCable(p);
      if (ck) disconnectCable(ck);
      return;
    }

    if (stage === 'inspect') {
      const key = hitDiagnoseModule(p);
      if (key) diagnoseModule(key);
      return;
    }

    if (stage === 'replace') {
      const emptyIdx = hitEmptySocket(p, 10);
      if (emptyIdx >= 0) {
        if (job.heldPart !== null) tryInstallSlot(emptyIdx);
        else { toast('Chọn linh kiện mới ở khay bên phải trước nhé!', 'warn'); audio.sfx('error'); }
        return;
      }
      const faultyIdx = hitFault(p);
      if (faultyIdx >= 0) {
        const slot = job.slots[faultyIdx];
        if (slot.fix === 'reconnect') reconnectSlot(faultyIdx);
        else removeSlot(faultyIdx);
        return;
      }
      const trayIdx = hitTray(p);
      if (trayIdx >= 0) {
        drag = { kind: 'part', pointerId: e.pointerId, index: trayIdx, startX: p.x, startY: p.y, x: p.x, y: p.y, moved: false };
      }
      return;
    }

    if (stage === 'reconnectPower') {
      if (job.selectedCable) {
        const pk = hitCablePort(p);
        if (pk) { plugCable(pk); return; }
      }
      const info = nearestCableInfo(p);
      if (info.connected && (!info.plug || info.connected.d <= info.plug.d)) { unplugCable(info.connected.k); return; }
      if (info.plug) { selectCable(info.plug.k); return; }
      if (info.port) { plugCable(info.port.k); return; }
      return;
    }

    if (stage === 'attachCover') {
      const visual = getCoverNow(timeNow);
      if (Art.coverPointAt(job.type, visual, p.x, p.y)) {
        const c = job.cover;
        c.x = visual.x; c.y = visual.y; c.rot = visual.rot; c.tweening = false;
        drag = { kind: 'closeCover', pointerId: e.pointerId, startX: p.x, startY: p.y, baseX: c.x, baseY: c.y, baseRot: c.rot, moved: false, lifted: false };
      }
      return;
    }

    if (stage === 'screwInstall') {
      const idx = hitScrew(p);
      if (idx >= 0) {
        const sc = job.screws[idx];
        if (sc.state === 'out' && sc.progress < 1) {
          drag = { kind: 'screw', index: idx, pointerId: e.pointerId };
          job.screwSfxT = 0;
        }
      }
      return;
    }

    if (stage === 'powerTest' && !job.bootStarted) {
      const pw = GADGETS[job.type].power;
      if (dist(p.x, p.y, CX + pw.x, CY + pw.y) <= 46) runPowerCheck();
    }
  }

  function onPointerMove(e) {
    const p = getPos(e);
    pointer.x = p.x; pointer.y = p.y; pointer.inside = inStage(p);
    if (!drag || e.pointerId !== drag.pointerId) return;
    if (!job) { drag = null; return; }

    if (drag.kind === 'brush') {
      if (dist(p.x, p.y, drag.startX, drag.startY) > 1.2) drag.moved = true;
      return;
    }

    if (drag.kind === 'cover') {
      const dx = p.x - drag.startX, dy = p.y - drag.startY;
      if (!drag.lifted && Math.hypot(dx, dy) > 5) drag.lifted = true;
      if (drag.lifted) {
        const c = job.cover;
        c.x = drag.baseX + dx; c.y = drag.baseY + dy; c.rot = dx * 0.0009; drag.moved = true;
      }
      return;
    }

    if (drag.kind === 'closeCover') {
      const dx = p.x - drag.startX, dy = p.y - drag.startY;
      if (!drag.lifted && Math.hypot(dx, dy) > 5) drag.lifted = true;
      if (drag.lifted) {
        const c = job.cover;
        c.x = drag.baseX + dx; c.y = drag.baseY + dy; c.rot = drag.baseRot + dx * 0.0007; drag.moved = true;
      }
      return;
    }

    if (drag.kind === 'part') {
      const dx = p.x - drag.startX, dy = p.y - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) > 7) {
        drag.moved = true; job.heldPart = drag.index; refreshHint(true);
      }
      drag.x = p.x; drag.y = p.y;
    }
  }

  function onPointerUp(e) {
    if (drag && e.pointerId === drag.pointerId) {
      const d = drag;
      if (job && !job.finished) {
        if (d.kind === 'cover') {
          const cover = getCoverNow(timeNow);
          const moved = Math.hypot(cover.x, cover.y);
          if ((d.lifted && moved >= 55) || !d.lifted) {
            drag = null; pointer.down = false; removeCover(); return;
          }
          tweenCoverTo(0, 0, 0, {});
        } else if (d.kind === 'closeCover') {
          const c = job.cover;
          if (d.lifted) {
            if (Math.hypot(c.x, c.y) < 110) { drag = null; pointer.down = false; snapCoverHome(); return; }
            tweenCoverTo(COVER_OFF.x, COVER_OFF.y, COVER_OFF.rot, {});
          } else {
            drag = null; pointer.down = false; snapCoverHome(); return;
          }
        } else if (d.kind === 'part') {
          if (d.moved) {
            const slotIdx = hitEmptySocket(pointer, 18);
            if (slotIdx >= 0) { drag = null; pointer.down = false; tryInstallSlot(slotIdx); return; }
            job.heldPart = null; refreshHint(true);
          } else {
            if (job.heldPart === d.index) job.heldPart = null;
            else job.heldPart = d.index;
            audio.sfx('click');
            refreshHint(true);
          }
        }
      }
      drag = null;
    }
    pointer.down = false;
  }

  function computeCursor() {
    if (!started || !job || modal) return 'default';
    if (drag) {
      if (drag.kind === 'cover' || drag.kind === 'closeCover') return drag.lifted ? 'grabbing' : 'grab';
      if (drag.kind === 'part') return drag.moved ? 'grabbing' : 'pointer';
      if (drag.kind === 'brush') return pointer.inside ? 'none' : 'default';
      return 'pointer';
    }
    const g = GADGETS[job.type];
    switch (job.stage) {
      case 'wipe':
      case 'clean':
        return pointer.inside ? 'none' : 'default';
      case 'unscrew':
        return hoverScrew >= 0 ? 'pointer' : 'default';
      case 'removeCover':
        return Art.coverPointAt(job.type, getCoverNow(timeNow), pointer.x, pointer.y) ? 'grab' : 'default';
      case 'disconnectPower':
        return hitConnectedCable(pointer) ? 'pointer' : 'default';
      case 'inspect': {
        const key = hitDiagnoseModule(pointer);
        return key && !job.diag[key] ? 'pointer' : 'default';
      }
      case 'replace': {
        if (hitEmptySocket(pointer, 10) >= 0 || hitFault(pointer) >= 0 || hitTray(pointer) >= 0) return 'pointer';
        return 'default';
      }
      case 'reconnectPower': {
        if (hitCablePort(pointer) || hitCablePlug(pointer) || hitConnectedCable(pointer)) return 'pointer';
        return 'default';
      }
      case 'attachCover':
        return Art.coverPointAt(job.type, getCoverNow(timeNow), pointer.x, pointer.y) ? 'grab' : 'default';
      case 'screwInstall':
        return hoverScrew >= 0 ? 'pointer' : 'default';
      case 'powerTest':
        if (!job.bootStarted && dist(pointer.x, pointer.y, CX + g.power.x, CY + g.power.y) <= 46) return 'pointer';
        return 'default';
      default:
        return 'default';
    }
  }

  /* ============================================================
     CẬP NHẬT LOGIC
     ============================================================ */

  function handleScrewHold(dt) {
    if (!drag || drag.kind !== 'screw') return;
    const stage = job.stage;
    if (stage !== 'unscrew' && stage !== 'screwInstall') return;
    const sc = job.screws[drag.index];
    const unscrewing = stage === 'unscrew';
    if (!sc) { drag = null; return; }
    if (unscrewing ? sc.state !== 'on' : sc.state !== 'out') { drag = null; return; }
    const g = GADGETS[job.type];
    const cover = getCoverNow(timeNow);
    const pos = Art.coverPoint(cover, g.screws[drag.index][0], g.screws[drag.index][1]);
    if (dist(pointer.x, pointer.y, pos.x, pos.y) > 32) return;

    const base = unscrewing ? 0.95 : 0.72;
    sc.progress = Math.min(1, sc.progress + dt / (base * driverFactor()));
    job.screwSfxT -= dt;
    if (job.screwSfxT <= 0) { audio.sfx('ratchet'); job.screwSfxT = 0.085; }
    if (sc.progress >= 1) {
      sc.progress = 1;
      sc.state = unscrewing ? 'out' : 'in';
      audio.sfx('screwDone');
      spawnBurst(pos.x, pos.y, '#ffe09a', 10);
      floatText(pos.x, pos.y - 28, unscrewing ? 'Đã tháo!' : 'Đã lắp ốc!', '#ffeab5');
      drag = null;
      const allDone = job.screws.every((s) => unscrewing ? s.state === 'out' : s.state === 'in');
      if (allDone) job.pendingStage = { name: unscrewing ? 'removeCover' : 'powerTest', t: 0.45 };
      refreshHint(true);
      renderOrderCard();
    }
  }

  function handleBrush(dt) {
    if (!job || !drag || drag.kind !== 'brush' || !pointer.down) return false;
    if (job.stage === 'wipe' && !job.extSkipped && !job.extDone) {
      const speedF = brushSpeed() * (drag.moved ? 1.25 : 0.8);
      const touched = cleanExteriorAt(pointer.x - CX, pointer.y - CY, dt * speedF);
      return touched > 0;
    }
    if (job.stage === 'clean' && !job.dustDone && !job.cleanSkipped) {
      const speedF = brushSpeed() * (drag.moved ? 1.25 : 0.8);
      const touched = cleanAt(pointer.x, pointer.y, dt * speedF);
      return touched > 0;
    }
    return false;
  }

  function update(dt, t) {
    updateParticles(dt);
    if (!started) return;

    // Chạy đua: đồng hồ chỉ chạy khi không có modal / quảng cáo / giao dịch
    if (speed.active && !speed.ended && !modal && !monetization.isBusy()) {
      if (speed.remaining > 0) {
        speed.remaining = Math.max(0, speed.remaining - dt);
        updateSpeedHud();
        if (speed.remaining <= 0) {
          handleSpeedTimeUp();
        }
      }
    }
    if (speed.active && !speed.ended && !job && !modal && !monetization.isBusy() && speed.remaining > 0 && timeNow >= speed.restartAt) {
      startSpeedJob();
    }

    if (!job) {
      refreshHint(false);
      updateSkipButton();
      if (lastCursor !== 'default') { lastCursor = 'default'; canvas.style.cursor = 'default'; }
      return;
    }

    if (!job.finished) job.elapsed += dt;

    const c = job.cover;
    if (c.tweening) {
      const k = 1 - Math.exp(-13 * dt);
      c.x += (c.tx - c.x) * k; c.y += (c.ty - c.y) * k; c.rot += (c.trot - c.rot) * k;
      if (Math.hypot(c.tx - c.x, c.ty - c.y) < 1.2 && Math.abs(c.trot - c.rot) < 0.01) {
        c.x = c.tx; c.y = c.ty; c.rot = c.trot; c.tweening = false;
        if (c.removing) { c.removing = false; c.visible = false; }
        if (c.returning) { c.returning = false; job.coverInstalled = true; enterStage('screwInstall'); }
      }
    }
    if (job.shakeT > 0) job.shakeT = Math.max(0, job.shakeT - dt);

    if (job.pendingStage && !job.finished) {
      job.pendingStage.t -= dt;
      if (job.pendingStage.t <= 0) {
        const nm = job.pendingStage.name;
        job.pendingStage = null;
        enterStage(nm);
      }
    }
    if (!job) return;

    if (job.stage === 'unscrew' || job.stage === 'screwInstall') handleScrewHold(dt);

    const cleaningNow = (job.stage === 'wipe' || job.stage === 'clean') ? handleBrush(dt) : false;
    if (cleaningNow) {
      brushSfxT -= dt;
      if (brushSfxT <= 0) { audio.sfx('brush'); brushSfxT = 0.13; }
    }

    if (job.stage === 'powerTest' && job.bootStarted && !job.finished) {
      job.bootT += dt;
      if (Math.random() < dt * 9) {
        const g = GADGETS[job.type];
        spawnSparkles(CX + rand(-g.w * 0.5, g.w * 0.5), CY + rand(-g.h * 0.42, g.h * 0.42), 1);
      }
      if (job.bootT >= 1.8) {
        if (job.mode === 'speed') finishSpeedJob();
        else finishJob();
      }
    }
    if (!job) return;

    hoverScrew = -1;
    if (job.stage === 'unscrew' || job.stage === 'screwInstall') {
      const idx = hitScrew(pointer);
      if (idx >= 0) {
        const sc = job.screws[idx];
        if ((job.stage === 'unscrew' && sc.state === 'on') || (job.stage === 'screwInstall' && sc.state === 'out')) hoverScrew = idx;
      }
    }

    const pct = jobPercent();
    if (pct !== job._pct) {
      job._pct = pct;
      renderOrderCard();
    }
    refreshHint(false);
    updateSkipButton();
    const cur = computeCursor();
    if (cur !== lastCursor) { lastCursor = cur; canvas.style.cursor = cur; }
  }

  /* ============================================================
     HOÀN THÀNH VIỆC — CHẤM ĐIỂM, THƯỞNG, QUẢNG CÁO
     ============================================================ */

  function gradeOf(jobRef) {
    const clean = cleanlinessPct();
    const mistakes = jobRef ? jobRef.mistakes : 0;
    const quality = clean - mistakes * 8;
    let grade = 'B', stars = 1;
    if (quality >= 90) { grade = 'S'; stars = 3; }
    else if (quality >= 65) { grade = 'A'; stars = 2; }
    return { grade, stars, clean, mistakes, quality };
  }

  function finishJob() {
    if (!job || job.finished) return;
    job.finished = true;
    const g = GADGETS[job.type];
    const gr = gradeOf(job);
    const lamp = upLvl('lamp');
    const baseAmount = job.mode === 'market' ? job.salePrice : job.reward;
    const lampBonus = Math.round(baseAmount * 0.15 * lamp);
    const tierRate = payoutBonusRate(state);
    const masteryRate = masteryBonusRate(state, job.type);
    const isVip = job.mode === 'order' && !!(job.vip || (job.spec && job.spec.vip));
    state.ads.jobsSinceInterstitial = (state.ads.jobsSinceInterstitial || 0) + 1;
    // FTUE: the coach marks itself seen when Job 1 finishes.
    if (!state.tutorialSeen) { state.tutorialSeen = true; ftueDismissed = false; updateFtueCoach(); }

    if (job.mode === 'order') {
      const gradeTipFactor = gr.grade === 'S' ? 1 : gr.grade === 'A' ? 0.7 : 0.35;
      const cleanFactor = gr.clean / 100;
      const mistakeFactor = Math.max(0, 1 - job.mistakes * 0.2);
      const tip = Math.round(job.maxTip * cleanFactor * gradeTipFactor * mistakeFactor * (1 + 0.1 * lamp));
      const baseTotal = job.reward + lampBonus + tip;
      const bonusPack = applyBonusStack(baseTotal, tierRate, masteryRate);
      const lines = [{ label: 'Tiền công', val: job.reward }];
      if (lampBonus > 0) lines.push({ label: 'Đèn soi lỗi (+15%/cấp)', val: lampBonus });
      if (tip > 0) lines.push({ label: 'Khách bo thêm (' + (job.mistakes ? 'trừ lỗi thao tác' : 'theo hạng ' + gr.grade) + ')', val: tip });
      if (bonusPack.tierBonus > 0) lines.push({ label: 'Thưởng xưởng (+' + Math.round(tierRate * 100) + '%)', val: bonusPack.tierBonus });
      if (bonusPack.masteryBonus > 0) lines.push({ label: 'Tay nghề ' + g.short + ' (+' + Math.round(masteryRate * 100) + '%)', val: bonusPack.masteryBonus });
      const total = bonusPack.total;
      const xpGain = Math.max(1, Math.round(total * 0.25));
      state.coins += total; state.totalEarned += total;
      state.rep = Math.min(5, state.rep + (gr.grade === 'S' ? 0.03 : gr.grade === 'A' ? 0.02 : 0.01));
      state.completed++;
      const ups = addXp(xpGain);
      state.orders = state.orders.filter((o) => o.id !== job.orderId);
      fillOrderQueue(state, job.type);
      state.orderIndex = clamp(state.orderIndex, 0, state.orders.length - 1);
      retainEvent(isVip ? 'vip_job' : 'job_done', {
        type: job.type, gadgetType: job.type, errors: gr.mistakes, perfect: gr.mistakes === 0,
        coins: total, speed: false, vip: isVip, dailyBox: false, count: 1
      }, {
        grade: gr.grade, mode: 'order', level: state.level, orderId: job.orderId, vip: isVip,
        tierBonus: bonusPack.tierBonus, masteryBonus: bonusPack.masteryBonus, workshopTier: state.workshopTier
      });
      if (gr.grade === 'S') {
        retainEvent('s_rank', { count: 1, type: job.type }, { grade: gr.grade, mode: 'order', type: job.type, level: state.level });
      }
      audio.sfx('jobDone');
      currentResult = {
        mode: 'order', emoji: g.emoji, stars: gr.stars, grade: gr.grade, clean: gr.clean, mistakes: gr.mistakes,
        lines, total, xpGain, levelUp: ups > 0, levelledTo: state.level,
        unlockText: ups > 0 ? DATA.unlockedAt(state.level).map((x) => x.short).join(', ') : '',
        canDouble: true, doubled: false, vip: isVip,
        title: gr.grade === 'S' ? 'Tuyệt tác! Khách hài lòng rời xưởng!' : gr.grade === 'A' ? 'Khách hài lòng rời xưởng!' : 'Đã sửa xong, nhưng còn lỗi thao tác!',
        sub: `${job.customer ? job.customer.name : 'Khách'} đã nhận lại ${g.short}. Hạng ${gr.grade} · Độ sạch ${gr.clean}% · Lỗi thao tác ${gr.mistakes}.`
      };
    } else if (job.mode === 'daily') {
      const baseTotal = DAILY_REWARD + lampBonus;
      const bonusPack = applyBonusStack(baseTotal, tierRate, masteryRate);
      const lines = [{ label: 'Phần thưởng Hộp quà ngày', val: DAILY_REWARD }];
      if (lampBonus > 0) lines.push({ label: 'Đèn soi lỗi (+15%/cấp)', val: lampBonus });
      if (bonusPack.tierBonus > 0) lines.push({ label: 'Thưởng xưởng (+' + Math.round(tierRate * 100) + '%)', val: bonusPack.tierBonus });
      if (bonusPack.masteryBonus > 0) lines.push({ label: 'Tay nghề ' + g.short + ' (+' + Math.round(masteryRate * 100) + '%)', val: bonusPack.masteryBonus });
      const total = bonusPack.total;
      const xpGain = 65;
      const item = DATA.makeShowcaseItem(job.type, 'epic', dateLabel(), 'Hộp quà ngày · ' + dateLabel());
      state.showcase.unshift(item);
      state.coins += total; state.totalEarned += total;
      state.rep = Math.min(5, state.rep + 0.03); state.completed++;
      const ups = addXp(xpGain);
      retainEvent('daily_box', {
        type: job.type, gadgetType: job.type, errors: gr.mistakes, perfect: gr.mistakes === 0,
        coins: total, speed: false, vip: false, dailyBox: true, count: 1
      }, {
        grade: gr.grade, mode: 'daily', level: state.level,
        tierBonus: bonusPack.tierBonus, masteryBonus: bonusPack.masteryBonus, workshopTier: state.workshopTier
      });
      if (gr.grade === 'S') {
        retainEvent('s_rank', { count: 1, type: job.type }, { grade: gr.grade, mode: 'daily', type: job.type, level: state.level });
      }
      audio.sfx('jobDone');
      currentResult = {
        mode: 'daily', emoji: g.emoji, stars: gr.stars, grade: gr.grade, clean: gr.clean, mistakes: gr.mistakes,
        lines, total, xpGain, levelUp: ups > 0, levelledTo: state.level,
        unlockText: ups > 0 ? DATA.unlockedAt(state.level).map((x) => x.short).join(', ') : '',
        canDouble: true, doubled: false, collectible: item,
        title: 'Hộp quà ngày — Mở khóa!',
        sub: `Bạn nhận được xu và một vật phẩm cực hiếm cho tủ trưng bày. Hạng ${gr.grade} · Độ sạch ${gr.clean}%.`
      };
    } else if (job.mode === 'market') {
      // Chưa cộng tiền bán: mở xưởng sơn & định giá trước
      const xpGain = 35 + (job.rare ? 15 : 0);
      const ups = addXp(xpGain);
      job.retentionTierRate = tierRate;
      job.retentionMasteryRate = masteryRate;
      state.rep = Math.min(5, state.rep + 0.01); state.completed++;
      job.xpGain = xpGain; job.levelUp = ups > 0; job.levelledTo = state.level;
      job.unlockText = ups > 0 ? DATA.unlockedAt(state.level).map((x) => x.short).join(', ') : '';
      retainEvent('job_done', {
        type: job.type, gadgetType: job.type, errors: gr.mistakes, perfect: gr.mistakes === 0,
        coins: 0, speed: false, vip: false, dailyBox: false, count: 1
      }, {
        grade: gr.grade, mode: 'market', level: state.level,
        tierBonus: 0, masteryBonus: 0, workshopTier: state.workshopTier
      });
      if (gr.grade === 'S') {
        retainEvent('s_rank', { count: 1, type: job.type }, { grade: gr.grade, mode: 'market', type: job.type, level: state.level });
      }
      audio.sfx('jobDone');
      spawnConfetti();
      updateHUD(true);
      save();
      openPaintModal(gr);
      return;
    }

    updateHUD(true);
    save();
    spawnConfetti();
    showCompleteModal(currentResult);
    if (currentResult.levelUp) setTimeout(() => { if (started) audio.sfx('levelUp'); }, 650);
  }

  function collectiblePreviewHTML(it, noteText) {
    const rar = it.rarity === 'epic' ? 'Cực hiếm ✦' : 'Hiếm ✧';
    const paintText = it.paint && it.paint.color ? ' · Đã sơn' : '';
    return `
      <div class="collectible-preview">
        <div class="cp-emoji">${it.emoji}</div>
        <div>
          <strong>${it.title}</strong>
          <span>${noteText || rar + paintText} · Đã thêm vào Tủ trưng bày</span>
        </div>
      </div>`;
  }

  function openModalFromResult(result) {
    const shownTotal = result.total * (result.doubled ? 2 : 1);
    let linesHtml = result.lines.map((l) => `<div class="receipt-line"><span>${l.label}</span><b>+${fmt(l.val)} xu</b></div>`).join('');
    if (result.doubled) linesHtml += `<div class="receipt-line"><span>Thưởng xem quảng cáo (×2)</span><b>+${fmt(result.total)} xu</b></div>`;
    const stars = '★'.repeat(result.stars) + '☆'.repeat(3 - result.stars);
    const gradeHtml = result.grade ? `<div class="grade-pill"><span class="grade-letter">Hạng ${result.grade}</span><span>Độ sạch ${result.clean}% · Lỗi thao tác ${result.mistakes}</span></div>` : '';

    let html = `
      <div class="complete-emoji">${result.emoji}</div>
      <div class="complete-stars">${stars}</div>
      <h2>${result.title}</h2>
      <p class="complete-sub">${result.sub}</p>
      ${gradeHtml}
      <div class="receipt">
        ${linesHtml}
        <div class="receipt-total"><span>Tổng nhận</span><b>+${fmt(shownTotal)} xu</b></div>
      </div>`;
    if (result.levelUp) html += `<div class="levelup-note">🎉 Lên cấp ${result.levelledTo}! Bạn được thưởng thêm 30 xu. ${result.unlockText ? 'Mở khóa thiết bị mới: ' + result.unlockText + '!' : 'Các đơn hàng mới sẽ giá trị hơn.'}</div>`;
    if (result.collectible) html += collectiblePreviewHTML(result.collectible);
    if (result.doubled) html += `<div class="double-note">✓ Đã nhân đôi phần thưởng bằng quảng cáo có thưởng (mô phỏng).</div>`;
    html += `<div class="complete-actions">`;
    if (result.canDouble && !result.doubled) {
      html += `<button type="button" class="btn ad-btn" id="btnDoubleReward">📺 Xem QC ×2 thưởng (+${fmt(result.total)} xu)</button>`;
    }
    html += `<button type="button" class="btn coral" id="btnCompleteOk">${result.doubled ? 'Tuyệt vời!' : (result.mode === 'order' ? 'Tuyệt vời!' : 'Tiếp tục')}</button></div>`;

    openModal(html, { type: 'complete', cls: 'complete', locked: false, closable: false });

    const doubleBtn = $('#btnDoubleReward');
    if (doubleBtn) {
      doubleBtn.addEventListener('click', async () => {
        if (doubleBtn.disabled || result.doubled) return;
        doubleBtn.disabled = true;
        doubleBtn.textContent = 'Đang mở quảng cáo...';
        audio.unlock();
        const r = await monetization.showRewarded('double_reward');
        if (r.completed) {
          state.coins += result.total; state.totalEarned += result.total;
          result.doubled = true;
          retainEvent('ad_watched', {
            count: 1, placement: 'double_reward', mode: result.mode, amount: result.total
          }, { placement: 'double_reward', mode: result.mode, rewardCoins: result.total, level: state.level });
          updateHUD(true); save();
          audio.sfx('reward');
          toast(`Đã cộng thêm ${fmt(result.total)} xu từ quảng cáo có thưởng!`, 'good');
          openModalFromResult(result);
        } else {
          audio.sfx('click');
          toast('Chưa xem hết quảng cáo nên chưa được nhân đôi. Bạn có thể thử lại.', 'warn');
          doubleBtn.disabled = false;
          doubleBtn.textContent = `📺 Xem QC ×2 thưởng (+${fmt(result.total)} xu)`;
        }
      });
    }
    const ok = $('#btnCompleteOk');
    if (ok) {
      ok.addEventListener('click', () => {
        audio.sfx('uiClose');
        closeModal(true);
        finalizeJob();
        maybeShowInterstitial();
      });
    }
  }

  function showCompleteModal(result) { openModalFromResult(result); }

  /* ============================================================
     XƯỞNG SƠN & ĐỊNH GIÁ (CHỢ ĐỒ HỎNG)
     ============================================================ */

  function computePaintSale(jobRef) {
    const lampBonus = Math.round(jobRef.salePrice * 0.15 * upLvl('lamp'));
    const base = jobRef.salePrice + lampBonus;
    const tierRate = asBonusRate(jobRef.retentionTierRate != null ? jobRef.retentionTierRate : payoutBonusRate(state));
    const masteryRate = asBonusRate(jobRef.retentionMasteryRate != null ? jobRef.retentionMasteryRate : masteryBonusRate(state, jobRef.type));
    if (!jobRef.paint || !jobRef.paint.color) {
      const plainPack = applyBonusStack(base, tierRate, masteryRate);
      return { base, lampBonus, finishBonus: 0, stickerBonus: 0, retentionBonus: plainPack.tierBonus + plainPack.masteryBonus, total: plainPack.total, finishName: 'Nguyên bản', stickerName: 'Không tem' };
    }
    const fin = PAINT_FINISHES.find((f) => f.id === jobRef.paint.finish) || PAINT_FINISHES[0];
    const st = PAINT_STICKERS.find((s) => s.id === jobRef.paint.sticker) || PAINT_STICKERS[0];
    const pct = fin.bonus + st.bonus;
    const paintPack = applyBonusStack(Math.round(base * (1 + pct)), tierRate, masteryRate);
    return { base, lampBonus, finishBonus: fin.bonus, stickerBonus: st.bonus, retentionBonus: paintPack.tierBonus + paintPack.masteryBonus, total: paintPack.total, finishName: fin.name, stickerName: st.name };
  }

  function openPaintModal(gr) {
    if (!job) return;
    if (!job.paint) job.paint = { color: PAINT_COLORS[0].hex, finish: 'matte', sticker: 'none' };
    const g = GADGETS[job.type];
    const html = `
      ${modalHead('Xưởng sơn & định giá', `${g.name} đã lên nguồn! Chọn màu sơn, lớp hoàn thiện và tem dán để tăng giá bán.`, false)}
      <div class="paint-layout">
        <div class="paint-preview-wrap">
          <canvas id="paintPreview" width="480" height="360" aria-label="Xem trước thiết bị đã sơn"></canvas>
          <span class="paint-preview-label">XEM TRƯỚC · ${g.short.toUpperCase()}</span>
        </div>
        <div class="paint-controls">
          <div class="paint-group-title">Màu sơn</div>
          <div class="swatch-row" id="paintSwatches">
            ${PAINT_COLORS.map((p) => `<button type="button" class="swatch" data-color="${p.hex}" style="background:${p.hex}" title="${p.name}" aria-label="Sơn ${p.name}"></button>`).join('')}
          </div>
          <div class="paint-group-title">Lớp hoàn thiện</div>
          <div class="finish-row" id="paintFinishes">
            ${PAINT_FINISHES.map((f) => `<button type="button" class="finish-chip" data-finish="${f.id}">${f.name}<small>${f.desc}</small></button>`).join('')}
          </div>
          <div class="paint-group-title">Tem dán</div>
          <div class="sticker-row" id="paintStickers">
            ${PAINT_STICKERS.map((s) => `<button type="button" class="sticker-chip" data-sticker="${s.id}">${s.icon} ${s.name}${s.bonus > 0 ? ` · +${Math.round(s.bonus * 100)}%` : ''}</button>`).join('')}
          </div>
          <div class="paint-price-box"><span>Giá bán sau khi sơn</span><b id="paintPriceVal">0 xu</b></div>
          <p class="paint-note" id="paintPriceNote"></p>
          ${job.levelUp ? `<div class="levelup-note" style="margin-top:0">🎉 Lên cấp ${job.levelledTo}! Bạn được thưởng thêm 30 xu.${job.unlockText ? ' Mở khóa thiết bị mới: ' + job.unlockText + '!' : ''}</div>` : ''}
          <div class="modal-actions" style="margin-top:2px;justify-content:flex-start">
            <button type="button" class="btn teal" id="btnPaintSell">Bán ngay</button>
            ${job.rare ? '<button type="button" class="btn amber" id="btnPaintKeep">Trưng bày vào tủ</button>' : ''}
          </div>
        </div>
      </div>`;
    openModal(html, { type: 'paint', cls: 'paint', locked: true, closable: false });

    const refreshPaintUI = () => {
      if (!job || !$('#paintSwatches')) return;
      document.querySelectorAll('#paintSwatches .swatch').forEach((b) => b.classList.toggle('active', !!job.paint.color && b.dataset.color === job.paint.color));
      document.querySelectorAll('#paintFinishes .finish-chip').forEach((b) => b.classList.toggle('active', b.dataset.finish === job.paint.finish));
      document.querySelectorAll('#paintStickers .sticker-chip').forEach((b) => b.classList.toggle('active', b.dataset.sticker === job.paint.sticker));
      const preview = $('#paintPreview');
      Art.drawPaintPreview(preview, job.type, job.paint);
      const sale = computePaintSale(job);
      const valEl = $('#paintPriceVal');
      if (valEl) valEl.textContent = fmt(sale.total) + ' xu';
      const note = $('#paintPriceNote');
      if (note) {
        const extras = [];
        if (sale.lampBonus > 0) extras.push(`đèn soi lỗi +${fmt(sale.lampBonus)} xu`);
        if (sale.finishBonus > 0 || sale.stickerBonus > 0) extras.push(`thưởng sơn/tem +${Math.round((sale.finishBonus + sale.stickerBonus) * 100)}%`);
        note.textContent = `Giá cơ bản ${fmt(job.salePrice)} xu` + (extras.length ? ' · ' + extras.join(' · ') : ' · Chọn lớp sơn bóng/kim loại hoặc tem dán để tăng giá bán.');
      }
      const sellBtn = $('#btnPaintSell');
      if (sellBtn) sellBtn.textContent = `Bán ngay · +${fmt(sale.total)} xu`;
    };

    document.querySelectorAll('#paintSwatches .swatch').forEach((b) => {
      b.addEventListener('click', () => { if (!job) return; job.paint.color = b.dataset.color; audio.sfx('paintSpray'); refreshPaintUI(); });
    });
    document.querySelectorAll('#paintFinishes .finish-chip').forEach((b) => {
      b.addEventListener('click', () => { if (!job) return; job.paint.finish = b.dataset.finish; audio.sfx('paintSpray'); refreshPaintUI(); });
    });
    document.querySelectorAll('#paintStickers .sticker-chip').forEach((b) => {
      b.addEventListener('click', () => { if (!job) return; job.paint.sticker = b.dataset.sticker; audio.sfx('click'); refreshPaintUI(); });
    });
    $('#btnPaintSell').addEventListener('click', () => {
      if (!job) return;
      const sale = computePaintSale(job);
      const title = job.title;
      const paintNote = sale.finishName + (job.paint && job.paint.sticker !== 'none' ? ' + ' + sale.stickerName : '');
      state.coins += sale.total; state.totalEarned += sale.total;
      const soldType = job.type;
      const soldFromMarket = job.mode === 'market';
      retainEvent('paint_sold', { count: 1, type: soldType }, { mode: job.mode, level: state.level, coins: sale.total });
      retainEvent('coins_earned', { amount: sale.total, type: soldType }, { mode: job.mode, level: state.level, coins: sale.total });
      if (soldFromMarket) retainEvent('market_flip', { count: 1, type: soldType }, { mode: 'market', level: state.level, coins: sale.total });
      audio.sfx('cashRegister');
      closeModal(true);
      finalizeJob();
      updateHUD(true); save();
      toast(`Đã bán ${title} với +${fmt(sale.total)} xu (${paintNote})!`, 'good');
      maybeShowInterstitial();
    });
    const keep = $('#btnPaintKeep');
    if (keep) {
      keep.addEventListener('click', () => {
        if (!job) return;
        const item = fullResult('rare', job.sourceTitle || 'Hàng hiếm mua từ chợ', Object.assign({}, job.paint));
        state.showcase.unshift(item);
        audio.sfx('levelUp');
        closeModal(true);
        finalizeJob();
        updateHUD(); save();
        toast(`Đã đưa ${item.title} vào tủ trưng bày!`, 'good');
        maybeShowInterstitial();
      });
    }
    refreshPaintUI();
  }

  /* ============================================================
     SPEED FIX — CHẠY ĐUA 180 GIÂY
     ============================================================ */

  function updateSpeedHud() {
    const hud = $('#speedHud');
    if (!hud) return;
    const show = started && speed.active && !speed.ended;
    hud.classList.toggle('hidden', !show);
    $('#btnSpeed').classList.toggle('active', show);
    if (!show) return;
    const rem = Math.max(0, Math.ceil(speed.remaining));
    const m = Math.floor(rem / 60), s = rem % 60;
    $('#speedTimer').textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    $('#speedCombo').textContent = `Combo ×${speedComboMult().toFixed(1)}`;
    $('#speedScore').textContent = `${fmt(speed.score)} xu`;
  }

  function buildSpeedPayload() {
    const types = DATA.getUnlockedTypes(state.level);
    const type = pick(types);
    const g = GADGETS[type];
    const count = Math.random() < 0.35 ? 2 : 1;
    const faults = DATA.pickFaults(type, count, true);
    const reward = Math.max(70, Math.round((g.base + (state.level - 1) * 4) / 5) * 5);
    return { mode: 'speed', type, faults, reward, title: g.name, maxTip: 0 };
  }

  function startSpeedJob() {
    if (!speed.active || speed.ended) return;
    const payload = buildSpeedPayload();
    startJob(payload);
  }

  function startSpeedRun() {
    if (!started) return;
    if (job) { toast('Bạn đang có việc dở. Hoàn tất hoặc bỏ việc trước khi vào Chạy đua nhé!', 'warn'); return; }
    if (modal) return;
    speed = { active: true, ended: false, remaining: SPEED_DURATION, combo: 0, score: 0, jobs: 0, revived: false, restartAt: 0 };
    hideAllModalsForSpeed();
    updateSpeedHud();
    audio.sfx('uiOpen');
    startSpeedJob();
    toast('Chạy đua 180 giây bắt đầu! Sửa nhanh để nhân combo nhé!', 'good');
  }

  function hideAllModalsForSpeed() {
    if (modal && modal.type !== 'speed_summary') closeModal(true);
  }

  function finishSpeedJob() {
    if (!job || job.finished) return;
    if (job.mode !== 'speed') { finishJob(); return; }
    job.finished = true;
    const g = GADGETS[job.type];
    const gr = gradeOf(job);
    const clean = cleanlinessPct() / 100;
    const quality = clamp(0.7 + 0.3 * clean - job.mistakes * 0.05, 0.5, 1);
    const comboMult = speedComboMult();
    const lamp = upLvl('lamp');
    const rawBase = Math.round((job.reward + Math.round(job.reward * 0.15 * lamp)) * SPEED_BASE_MULT * comboMult * quality);
    const tierRate = payoutBonusRate(state);
    const masteryRate = masteryBonusRate(state, job.type);
    const bonusPack = applyBonusStack(rawBase, tierRate, masteryRate);
    const base = bonusPack.total;
    const xpGain = Math.max(1, Math.round(base * 0.25));
    const ups = addXp(xpGain);
    state.coins += base; state.totalEarned += base; state.completed++;
    state.rep = Math.min(5, state.rep + 0.01);
    speed.score += base; speed.jobs += 1; speed.combo += 1;
    if (!state.tutorialSeen) { state.tutorialSeen = true; ftueDismissed = false; updateFtueCoach(); }
    retainEvent('speed_job', {
      type: job.type, gadgetType: job.type, errors: gr.mistakes, perfect: gr.mistakes === 0,
      coins: base, speed: true, vip: false, dailyBox: false, count: 1
    }, {
      grade: gr.grade, mode: 'speed', level: state.level, combo: speed.combo,
      tierBonus: bonusPack.tierBonus, masteryBonus: bonusPack.masteryBonus, workshopTier: state.workshopTier
    });
    if (gr.grade === 'S') {
      retainEvent('s_rank', { count: 1, type: job.type }, { grade: gr.grade, mode: 'speed', type: job.type, level: state.level });
    }

    audio.sfx('coin');
    spawnBurst(CX, CY - 50, '#ffe08a', 18);
    spawnConfetti();
    floatText(CX, CY - 110, `+${fmt(base)} xu · Chuỗi ${speed.jobs}`, '#ffe08a');
    const unlockedNow = ups > 0 ? DATA.unlockedAt(state.level) : [];
    toast(`Hoàn tất ${g.short}! +${fmt(base)} xu · Combo kế tiếp ×${speedComboMult().toFixed(1)} (${ups > 0 ? 'Lên cấp ' + state.level + (unlockedNow.length ? ', mở khóa ' + unlockedNow.map((x) => x.short).join(', ') : '') + '! ' : ''}${job.mistakes ? 'Lỗi thao tác: ' + job.mistakes : 'Hạng ' + gr.grade})`, ups > 0 ? 'good' : 'info');

    job = null; drag = null; pointer.down = false; currentResult = null; hoverScrew = -1; hintCache = '';
    speed.restartAt = timeNow + 0.85;
    updateSteps(); renderOrderCard(); refreshHint(true); updateSkipButton(); updateSpeedHud(); updateHUD(true); save();
    if (ups > 0) audio.sfx('levelUp');
  }

  function handleSpeedTimeUp() {
    if (!speed.active || speed.ended || modal) return;
    if (!speed.revived) openSpeedTimeoutModal();
    else endSpeedRun();
  }

  function openSpeedTimeoutModal() {
    audio.sfx('error');
    const html = `
      <div class="complete-emoji">⏰</div>
      <div class="complete-stars">⚡ HẾT GIỜ</div>
      <h2>Hết 180 giây!</h2>
      <p class="complete-sub">Bạn đã sửa ${speed.jobs} máy, kiếm ${fmt(speed.score)} xu. Xem một quảng cáo có thưởng để được cộng thêm 30 giây (1 lần mỗi lượt) hoặc nhận kết quả ngay.</p>
      <div class="complete-actions">
        <button type="button" class="btn teal ad-btn" id="btnSpeedRevive">📺 Xem QC +30 giây</button>
        <button type="button" class="btn coral" id="btnSpeedEnd">Nhận kết quả</button>
      </div>`;
    openModal(html, { type: 'speed_timeout', cls: 'complete', locked: true, closable: false });
    const revive = $('#btnSpeedRevive');
    revive.addEventListener('click', async () => {
      if (revive.disabled) return;
      revive.disabled = true; revive.textContent = 'Đang mở quảng cáo...';
      audio.unlock();
      const r = await monetization.showRewarded('speed_revive');
      if (r.completed) {
        speed.revived = true; speed.remaining = SPEED_REVIVE_SECONDS;
        closeModal(true);
        updateSpeedHud();
        if (!job && !speed.ended) speed.restartAt = timeNow + 0.25;
        retainEvent('ad_watched', { count: 1, placement: 'speed_revive', seconds: SPEED_REVIVE_SECONDS }, { placement: 'speed_revive', seconds: SPEED_REVIVE_SECONDS, level: state.level });
        audio.sfx('reward');
        toast('Đã cộng thêm 30 giây! Cố lên nhé!', 'good');
      } else {
        revive.disabled = false; revive.textContent = '📺 Xem QC +30 giây';
        toast('Chưa xem hết quảng cáo nên chưa được cộng giờ. Bạn có thể thử lại hoặc nhận kết quả.', 'warn');
      }
    });
    $('#btnSpeedEnd').addEventListener('click', () => {
      closeModal(true);
      endSpeedRun();
    });
  }

  function endSpeedRun() {
    if (speed.ended) return;
    speed.ended = true; speed.active = false;
    if (job) {
      job = null; drag = null; pointer.down = false; particles = []; currentResult = null; hintCache = '';
      updateSteps(); renderOrderCard(); refreshHint(true); updateSkipButton();
    }
    speed.restartAt = 0;
    const prevBest = state.speedBest || 0;
    const isNew = speed.score > prevBest;
    if (isNew) state.speedBest = speed.score;
    updateSpeedHud();
    updateHUD();
    save();
    const html = `
      <div class="complete-emoji">⚡</div>
      <div class="complete-stars">${isNew ? '★ KỶ LỤC MỚI ★' : '★ ★ ★'}</div>
      <h2>Kết thúc Chạy đua</h2>
      <p class="complete-sub">${isNew ? 'Bạn vừa phá kỷ lục cá nhân!' : 'Cố thêm chút nữa để phá kỷ lục nhé!'} Điểm được cộng thẳng vào ví và XP ngay khi hoàn tất từng máy.</p>
      <div class="receipt">
        <div class="receipt-line"><span>Số máy đã sửa</span><b>${speed.jobs} máy</b></div>
        <div class="receipt-line"><span>Tổng xu kiếm được</span><b>+${fmt(speed.score)} xu</b></div>
        <div class="receipt-line"><span>Kỷ lục cá nhân</span><b>${fmt(state.speedBest)} xu</b></div>
        <div class="receipt-total"><span>Điểm lượt này</span><b>${fmt(speed.score)} xu</b></div>
      </div>
      <div class="complete-actions">
        <button type="button" class="btn teal" id="btnSpeedAgain">Chơi lại</button>
        <button type="button" class="btn coral" id="btnSpeedDone">Về xưởng</button>
      </div>`;
    openModal(html, { type: 'speed_summary', cls: 'complete', locked: false, closable: false });
    $('#btnSpeedAgain').addEventListener('click', () => { closeModal(true); startSpeedRun(); });
    $('#btnSpeedDone').addEventListener('click', () => {
      closeModal(true);
      updateSpeedHud();
      renderOrderCard(); refreshHint(true); updateSkipButton();
    });
  }

  function openSpeedQuitConfirm() {
    if (!speed.active || modal) return;
    const html = `
      <div class="confirm-emoji">⚡</div>
      <h2>Dừng lượt Chạy đua?</h2>
      <p>Điểm hiện tại (${fmt(speed.score)} xu, ${speed.jobs} máy) sẽ được ghi nhận và so với kỷ lục cá nhân. Máy đang sửa dở (nếu có) sẽ bị bỏ.</p>
      <div class="complete-actions">
        <button type="button" class="btn ghost" id="btnSpeedQuitNo">Chạy tiếp đã</button>
        <button type="button" class="btn danger" id="btnSpeedQuitYes">Dừng &amp; xem kết quả</button>
      </div>`;
    openModal(html, { type: 'confirm', cls: 'confirm', locked: true, closable: false });
    $('#btnSpeedQuitNo').addEventListener('click', () => { audio.sfx('uiClose'); closeModal(true); });
    $('#btnSpeedQuitYes').addEventListener('click', () => { closeModal(true); speed.remaining = 0; endSpeedRun(); });
  }

  /* ============================================================
     QUẢNG CÁO CHÈN GIỮA CÁC ĐƠN
     ============================================================ */

  async function maybeShowInterstitial() {
    if (!started || job || modal || monetization.isBusy()) return;
    if (speed.active) return;
    if (state.entitlements.removeAds) return;
    if (state.completed < INTERSTITIAL_EVERY) return;
    if ((state.ads.jobsSinceInterstitial || 0) < INTERSTITIAL_EVERY) return;
    const now = Date.now();
    if ((state.ads.lastInterstitialAt || 0) > 0 && now - state.ads.lastInterstitialAt < INTERSTITIAL_COOLDOWN_MS) return;
    state.ads.jobsSinceInterstitial = 0;
    state.ads.lastInterstitialAt = now;
    save();
    await monetization.showInterstitial('between_jobs');
  }

  /* ============================================================
     MODAL
     ============================================================ */

  function openModal(html, opts) {
    opts = opts || {};
    const root = $('#modalRoot');
    root.innerHTML = `<div class="modal-scrim" data-close="1"></div><div class="modal-card ${opts.cls || ''}" role="document">${html}</div>`;
    root.classList.remove('hidden');
    modal = { type: opts.type || 'generic', locked: !!opts.locked, closable: opts.closable !== false };
    const first = root.querySelector('button:not([disabled])');
    if (first) {
      setTimeout(() => { try { first.focus({ preventScroll: true }); } catch (err) { /* bỏ qua */ } }, 40);
    }
  }

  function closeModal(force) {
    if (!force && modal && (modal.locked || modal.closable === false)) return;
    const root = $('#modalRoot');
    root.classList.add('hidden');
    root.innerHTML = '';
    modal = null;
  }

  function modalHead(title, sub, closable) {
    return `
      <div class="modal-head">
        <div>
          <h2>${title}</h2>
          ${sub ? `<p class="modal-sub">${sub}</p>` : ''}
        </div>
        ${closable === false ? '' : '<button type="button" class="modal-x" data-close="1" aria-label="Đóng">✕</button>'}
      </div>`;
  }

  /* ---------- Hướng dẫn ---------- */

  const HELP_ITEMS = [
    ['1. Lau bụi vỏ', 'Giữ và kéo cọ qua bụi trên vỏ máy. Có thể bấm “Bỏ qua” nhưng máy sẽ báo lỗi khi bật thử và mất hạng sao.'],
    ['2. Tháo ốc', 'Giữ chuột/ngón tay lên từng con ốc đến khi vòng tiến độ đầy. Ốc tháo ra bay vào khay từ tính bên phải. Còn ốc thì chưa tháo được vỏ.'],
    ['3. Tháo vỏ', 'Kéo nắp máy ra khỏi khung (hoặc chạm nhẹ vào nắp) để lộ bo mạch bên trong.'],
    ['4. Lau bụi trong', 'Giữ và kéo cọ qua các đám bụi trên bo mạch. Bỏ qua vẫn đi tiếp được nhưng sẽ bị lỗi khi bật thử.'],
    ['5. Tháo nguồn', 'Chạm lần lượt vào đầu cắm Cáp pin (PIN) và Cáp màn hình (MH) để rút khỏi bo mạch. Phải tháo cả 2 cáp mới được kiểm tra.'],
    ['6. Kiểm tra linh kiện', 'Chạm vào từng linh kiện để đo: viền đỏ = hỏng cần thay, viền cam ↯ = cáp lỏng cần nối lại, ✓ xanh = hoạt động tốt.'],
    ['7. Thay linh kiện', 'Chạm linh kiện đỏ để tháo, chọn linh kiện mới ở khay bên phải rồi chạm/kéo vào ô trống. Linh kiện cam ↯ chỉ cần chạm để nối lại cáp.'],
    ['8. Lắp nguồn', 'Chạm đầu cắm rồi chạm cổng PIN / MÀN HÌNH để cắm lại 2 cáp. Chạm cáp đã cắm để rút ra. Cắm nhầm cổng hoặc bỏ qua sẽ làm máy không lên nguồn!'],
    ['9. Lắp vỏ', 'Kéo nắp máy về đúng khung (hoặc chạm nhẹ vào nắp) rồi thả tay để lắp vỏ.'],
    ['10. Lắp ốc', 'Giữ lên từng lỗ ốc trống trên nắp để lấy ốc từ khay từ tính và bắt vào. Phải lắp đủ 4 ốc.'],
    ['11. Bật thử ON/OFF', 'Chạm nút nguồn. Nếu làm đủ và đúng cả 10 bước trước, màn hình sẽ sáng và máy khởi động. Nếu thiếu/sai bước (bỏ qua lau bụi, quên cắm cáp, cắm nhầm cáp…), máy không lên nguồn và hiện báo lỗi cụ thể.']
  ];

  function openHelp(locked) {
    const items = HELP_ITEMS.map((it, i) => (
      `<div class="help-item"><span class="help-num">${i + 1}</span><div><b>${it[0].replace(/^\d+\.\s*/, '')}</b><span>${it[1]}</span></div></div>`
    )).join('');
    const html = `
      ${modalHead('Sổ tay thợ sửa chữa', 'Quy trình chuẩn 11 bước từ máy “nghỉ hưu” đến lúc màn hình sáng — và vài mẹo kiếm thêm.', !locked)}
      <div class="help-grid">${items}</div>
      <div class="help-keys">
        <span class="keycap">Chuột / Cảm ứng</span> thao tác trên bàn
        <span class="keycap">H</span> mở sổ tay
        <span class="keycap">Esc</span> đóng hộp thoại
      </div>
      <div class="help-tip">💡 <b>Mẹo:</b> Hạng S cần độ sạch ≥ 90% và không lỗi thao tác — đừng bỏ qua vệ sinh nhé! Thử <b>Chạy đua 180 giây</b> để nhân combo, mở <b>Hộp quà ngày</b> trong Cửa hàng, và ghé tab <b>Nạp &amp; Ưu đãi</b> để xem quảng cáo có thưởng hoặc các gói mở rộng.</div>
      <div class="modal-actions">
        <button type="button" class="btn coral" id="btnHelpOk">${locked ? 'Đã hiểu — Vào xưởng thôi!' : 'Rõ rồi, cảm ơn!'}</button>
      </div>`;
    openModal(html, { type: 'help', locked: !!locked, closable: !locked });
    $('#btnHelpOk').addEventListener('click', () => {
      closeModal(true);
      if (locked) {
        state.tutorialSeen = true; save(); audio.sfx('uiOpen');
        toast('Chào mừng đến Tinker Bench! Ca làm đầu tiên bắt đầu ngay bây giờ.', 'good');
      } else audio.sfx('uiClose');
    });
  }

  /* ---------- Cửa hàng: các tab ---------- */

  function marketBrokenHTML() {
    const claimed = state.dailyClaimed === todayKey();
    const busy = !!job;
    const offers = state.market.map((o, i) => {
      const g = GADGETS[o.type];
      const canBuy = !busy && state.coins >= o.price;
      const title = o.rare ? `${g.short} — ${o.variant}` : g.name;
      const btnText = busy ? 'Đang có việc' : (state.coins < o.price ? 'Chưa đủ xu' : 'Mua &amp; sửa');
      return `
        <div class="offer-card">
          <div class="offer-top" style="background:${g.css}">
            ${o.rare ? '<span class="rare-badge">✦ HÀNG HIẾM</span>' : ''}
            <span class="offer-emoji">${g.emoji}</span>
          </div>
          <div class="offer-body">
            <div class="offer-name">${title}</div>
            <div class="offer-meta">${o.rare ? 'Bản giới hạn' : 'Đồ hỏng'} · Lỗi ẩn ×${o.faults.length} · ${g.category}${g.unlockLevel > state.level ? ' · Khóa Lv' + g.unlockLevel : ''}</div>
            <div class="offer-price-row">
              <span class="offer-price">${fmt(o.price)} <small>xu</small></span>
              <span class="offer-sale">Thu về ~${fmt(o.sale)} xu${o.rare ? ' + quà trưng bày' : ''}</span>
            </div>
            <button type="button" class="btn ${o.rare ? 'amber' : 'teal'} wfull small" data-buy="${i}" ${canBuy ? '' : 'disabled'}>${btnText} <span>→</span></button>
          </div>
        </div>`;
    }).join('');

    return `
      ${busy ? '<div class="notice">🧰 Bạn đang sửa dở một em máy. Hoàn tất (hoặc bỏ việc) trước khi mua món mới nhé!</div>' : ''}
      <div class="daily-banner ${claimed ? 'done' : ''}">
        <div class="daily-gift">🎁</div>
        <div class="daily-info">
          <h3>Hộp quà ngày ${claimed ? '— đã nhận hôm nay' : '— miễn phí!'}</h3>
          <p>2 lỗi ẩn phải kiểm tra · ${DAILY_REWARD} xu + 1 vật phẩm <b>cực hiếm</b> cho tủ trưng bày. Mỗi ngày một lần.</p>
        </div>
        <button type="button" class="btn amber small" id="btnDaily" ${(claimed || busy) ? 'disabled' : ''}>${claimed ? 'Đã nhận ✓' : (busy ? 'Đang có việc' : 'Mở hộp quà')}</button>
      </div>
      <div class="market-grid">${offers}</div>`;
  }

  function marketUpgradesHTML() {
    const rows = UPGRADES.map((u) => {
      const lvl = upLvl(u.id);
      const max = u.costs.length;
      const maxed = lvl >= max;
      const cost = maxed ? 0 : u.costs[lvl];
      const can = !maxed && state.coins >= cost;
      const pips = Array.from({ length: max }, (_, i) => `<span class="pip ${i < lvl ? 'on' : ''}"></span>`).join('');
      const label = maxed ? 'Đã tối đa' : `Nâng cấp · ${fmt(cost)} xu`;
      const note = maxed ? '' : (can ? 'Đủ xu để nâng cấp' : `Còn thiếu ${fmt(cost - state.coins)} xu`);
      return `
        <div class="upgrade-card">
          <div class="up-ic" style="background:${u.accent}26">${u.icon}</div>
          <div class="up-main">
            <div class="up-name">${u.name}</div>
            <div class="up-desc">${u.desc}</div>
            <div class="pips">${pips}<span class="up-lvl">Cấp ${lvl}/${max}</span></div>
          </div>
          <div class="up-buy">
            ${maxed ? '' : `<span class="up-cost">${note}</span>`}
            <button type="button" class="btn ${can ? 'amber' : 'ghost'} small" data-upgrade="${u.id}" ${can ? '' : 'disabled'}>${label}</button>
          </div>
        </div>`;
    }).join('');
    return `<div class="upgrade-list">${rows}</div>`;
  }

  function workshopTiersHTML() {
    const tiers = Array.isArray(DATA.WORKSHOP_TIERS) ? DATA.WORKSHOP_TIERS : [];
    if (!tiers.length) return '';
    const current = workshopTierInfo(state);
    let curIdx = -1;
    tiers.forEach((t, i) => { if (current && t.id === current.id) curIdx = i; });
    if (curIdx === -1) curIdx = 0;
    const cards = tiers.map((t, i) => {
      const active = i === curIdx;
      const owned = i < curIdx;
      const isNext = i === curIdx + 1;
      const price = Math.max(0, Number(t.price) || 0);
      const levelOk = state.level >= (Number(t.unlockLevel) || 1);
      const canAfford = state.coins >= price;
      const canUpgrade = isNext && levelOk && canAfford;
      const locked = i > curIdx + 1 || (isNext && !levelOk);
      const bonusPct = Math.round((Number(t.payoutBonus) || 0) * 100);
      const priceLabel = active ? 'Đang sử dụng' : (price > 0 ? fmt(price) + ' xu' : 'Miễn phí');
      let btnLabel;
      if (active) btnLabel = '✓ Bậc hiện tại';
      else if (owned) btnLabel = '✓ Đã sở hữu';
      else if (!isNext) btnLabel = '🔒 Cần bậc trước';
      else if (!levelOk) btnLabel = `🔒 Cần Cấp ${t.unlockLevel}`;
      else if (!canAfford) btnLabel = `Thiếu ${fmt(price - state.coins)} xu`;
      else btnLabel = `⬆️ Nâng cấp · ${fmt(price)} xu`;
      let note;
      if (active) note = 'Đang hoạt động';
      else if (owned) note = 'Đã nâng cấp';
      else if (!isNext) note = `Cần ${tiers[i - 1] ? tiers[i - 1].name : 'bậc trước'}`;
      else if (!levelOk) note = `Mở khóa ở Cấp ${t.unlockLevel}`;
      else if (canAfford) note = 'Đủ điều kiện nâng cấp';
      else note = `Còn thiếu ${fmt(price - state.coins)} xu`;
      return `
        <div class="tier-card ${active ? 'active current' : ''} ${owned ? 'owned' : ''} ${locked ? 'locked' : ''}" style="--tier-accent:${t.accent || '#ffcf75'}">
          <div class="tier-ic">${t.icon || '🏠'}</div>
          <div class="tier-name">${t.name}</div>
          <p class="tier-desc">${t.desc || ''}</p>
          <div class="tier-perks">
            <span class="tier-perk">📋 ${Number(t.orderSlots) || 3} đơn cùng lúc</span>
            <span class="tier-perk">+${bonusPct}% tiền công</span>
          </div>
          <div class="tier-foot">
            <span class="tier-price">${priceLabel}</span>
            <span class="tier-note">${note}</span>
          </div>
          <button type="button" data-tier-upgrade="${t.id}" ${canUpgrade ? '' : 'disabled'}>${btnLabel}</button>
        </div>`;
    }).join('');
    return `
      <div class="studio-section-title">Nâng cấp Quy mô Xưởng (${tiers.length} bậc)</div>
      <div class="tier-grid">${cards}</div>`;
  }

  function studioHTML() {
    const themes = THEMES.map((t) => {
      const owned = state.ownedThemes.includes(t.id) || (t.currency === 'coins' && t.price === 0);
      const active = state.matTheme === t.id;
      const isGem = t.currency === 'gems';
      const can = owned || (isGem ? state.gems >= t.gemPrice : state.coins >= t.price);
      const priceLabel = active ? 'Đang sử dụng' : owned ? 'Đã sở hữu' : isGem ? `${t.gemPrice} 💎` : (t.price === 0 ? 'Miễn phí' : `${fmt(t.price)} xu`);
      const btnLabel = active ? '✓ Đang dùng' : owned ? 'Sử dụng' : (isGem ? `Mua · ${t.gemPrice} 💎` : `Mua · ${fmt(t.price)} xu`);
      return `
        <div class="theme-card ${active ? 'active' : ''}">
          <div class="theme-swatch" style="background:linear-gradient(135deg, ${t.bg}, ${t.inner}); color:${t.label}; border-color:${t.edge};">ESD · TINKER</div>
          <div class="theme-name">${t.name}</div>
          <div class="theme-desc">${t.desc}</div>
          <div class="studio-card-foot">
            <span class="studio-price ${owned ? 'owned' : ''}">${priceLabel}</span>
            <button type="button" class="btn ${active ? 'ghost' : 'amber'} tiny" data-theme="${t.id}" ${(active || !can) ? 'disabled' : ''}>${btnLabel}</button>
          </div>
        </div>`;
    }).join('');
    const decor = DECOR.map((d) => {
      const owned = !!state.decor[d.id];
      const can = !owned && state.coins >= d.price;
      return `
        <div class="decor-card">
          <div class="decor-ic">${d.icon}</div>
          <div class="decor-main">
            <div class="decor-name">${d.name}</div>
            <div class="decor-desc">${d.desc}</div>
            <div class="studio-card-foot">
              <span class="studio-price ${owned ? 'owned' : ''}">${owned ? 'Đã đặt trong xưởng' : fmt(d.price) + ' xu'}</span>
              <button type="button" class="btn ${owned ? 'ghost' : 'amber'} tiny" data-decor="${d.id}" ${(owned || !can) ? 'disabled' : ''}>${owned ? '✓ Đã mua' : 'Mua &amp; đặt'}</button>
            </div>
          </div>
        </div>`;
    }).join('');
    const locked = GADGET_ORDER.filter((t) => GADGETS[t].unlockLevel > state.level).map((t) => GADGETS[t]);
    const lockPreview = locked.slice(0, 4).map((g) => `${g.short} (Lv${g.unlockLevel})`);
    const lockText = locked.length
      ? `Còn ${locked.length}/${GADGET_ORDER.length} thiết bị chưa mở khóa — gần nhất: ${lockPreview.join(', ')}${locked.length > 4 ? '…' : ''}.`
      : `Bạn đã mở khóa toàn bộ ${GADGET_ORDER.length} thiết bị!`;
    return `
      <div class="studio-hero"><div class="sh-ic">🎨</div><div><b>Xưởng của bạn, phong cách của bạn</b><span>${lockText} Thảm và decor mua bằng xu, có hiệu lực ngay trên bàn sửa chữa.</span></div></div>
      ${workshopTiersHTML()}
      <div class="studio-section-title">Thảm sửa chữa (${THEMES.length})</div>
      <div class="studio-grid">${themes}</div>
      <div class="studio-section-title">Trang trí xưởng (${DECOR.length})</div>
      <div class="decor-grid">${decor}</div>`;
  }

  function offersHTML() {
    const isMock = monetization.isMock();
    const passOn = passActive();
    const today = todayKey();
    const coinCount = state.freeCoinDate === today ? (state.freeCoinCount || 0) : 0;
    const passClaimedToday = state.passClaimedDate === today;
    const cards = IAP_PRODUCTS.map((p) => {
      const nonCons = p.type === 'nonconsumable';
      const owned = (p.id === 'starter_pack' && state.entitlements.starterPack) || (p.id === 'remove_ads' && state.entitlements.removeAds);
      let label;
      if (p.type === 'pass') label = (passOn ? 'Gia hạn · ' : 'Mua · ') + p.priceLabel;
      else if (owned) label = '✓ Đã sở hữu';
      else label = 'Mua · ' + p.priceLabel;
      return `
        <div class="iap-card ${nonCons ? 'one' : 'pack'} ${owned ? 'owned' : ''}">
          <div class="iap-icon">${p.icon}</div>
          <div class="iap-main">
            <div class="iap-name">${p.name}${p.tag ? ` <span class="iap-tag ${p.type === 'nonconsumable' || p.id === 'gems_3000' ? 'good' : ''}">${p.tag}</span>` : ''}</div>
            <div class="iap-desc">${p.desc}</div>
            <div class="iap-buy-row">
              <span class="iap-price">${p.priceLabel}</span>
              <button type="button" class="btn ${owned ? 'ghost' : (p.type === 'pass' || p.id === 'starter_pack' ? 'amber' : 'teal')} tiny" data-iap="${p.id}" ${owned ? 'disabled' : ''}>${label}</button>
            </div>
          </div>
        </div>`;
    }).join('');
    const exch = GEM_EXCHANGE.map((x) => {
      const can = state.gems >= x.gems;
      return `
        <div class="exchange-card">
          <div class="ex-gain">+${fmt(x.coins)} xu</div>
          <div class="ex-cost">${x.gems} 💎</div>
          <button type="button" class="btn ${can ? 'teal' : 'ghost'} tiny wfull" data-exchange="${x.id}" ${can ? '' : 'disabled'}>${can ? 'Đổi ngay' : 'Thiếu ngọc'}</button>
        </div>`;
    }).join('');
    const passBanner = passOn ? `
      <div class="free-ad-box" style="background:linear-gradient(120deg,#2b3158,#47336b);border-color:transparent;">
        <div class="fa-ic">🎫</div>
        <div class="fa-main">
          <b style="color:#ffd166">Thẻ Thợ Cả đang hoạt động · còn ${passRemainingLabel()}</b>
          <span style="color:rgba(255,244,223,.75)">Mỗi ngày nhận ${PASS_DAILY_GEMS} ngọc + ${fmt(PASS_DAILY_COINS)} xu. Gia hạn sẽ cộng dồn thêm ${PASS_DURATION_DAYS} ngày.</span>
        </div>
        <button type="button" class="btn amber small" id="btnClaimPass" ${passClaimedToday ? 'disabled' : ''}>${passClaimedToday ? 'Đã nhận hôm nay ✓' : `Nhận ${PASS_DAILY_GEMS} 💎 + ${PASS_DAILY_COINS} xu`}</button>
      </div>` : '';
    const freeCan = coinCount < FREE_COIN_DAILY_LIMIT && !job;
    return `
      <div class="wallet-strip">
        <span class="wallet-pill">💰 <b>${fmt(state.coins)}</b> xu</span>
        <span class="wallet-pill gem">💎 <b>${fmt(state.gems)}</b> ngọc</span>
        <span class="wallet-pill pass">🎫 <b>${passOn ? 'Thẻ Thợ Cả · còn ' + passRemainingLabel() : 'Chưa có Thẻ Thợ Cả'}</b></span>
      </div>
      <div class="mock-banner ${isMock ? '' : 'real'}">
        <span>${isMock ? '🧪' : '🔒'}</span>
        <span>${isMock
          ? '<b>Chế độ mô phỏng:</b> cửa hàng và quảng cáo đang chạy thử trong game, <b>không trừ tiền thật</b>. Khi phát hành, tích hợp SDK thanh toán/quảng cáo thật qua <code>window.TinkerBenchBridge</code>; giao dịch thật phải được xác minh ở máy chủ.'
          : `<b>Đã kết nối nhà cung cấp:</b> ${monetization.providerName()}. Giá hiển thị theo bảng giá nền tảng; quyền lợi chỉ cấp sau khi giao dịch được xác minh.`}</span>
      </div>
      <div class="studio-section-title">Gói nạp &amp; quyền lợi</div>
      <div class="iap-grid">${cards}</div>
      ${passBanner}
      <div class="studio-section-title">Đổi ngọc thành xu</div>
      <div class="exchange-grid">${exch}</div>
      <div class="free-ad-box">
        <div class="fa-ic">📺</div>
        <div class="fa-main">
          <b>Quảng cáo có thưởng — nhận ${FREE_COIN_REWARD} xu miễn phí</b>
          <span>Mỗi ngày tối đa ${FREE_COIN_DAILY_LIMIT} lượt, chỉ nhận thưởng khi xem hết quảng cáo. Hôm nay đã dùng ${coinCount}/${FREE_COIN_DAILY_LIMIT} lượt.</span>
        </div>
        <button type="button" class="btn teal small ad-btn" id="btnFreeCoins" ${freeCan ? '' : 'disabled'}>${coinCount >= FREE_COIN_DAILY_LIMIT ? 'Hết lượt hôm nay' : (job ? 'Đang có việc' : `📺 Xem QC +${FREE_COIN_REWARD} xu`)}</button>
      </div>
      <div class="offers-footer">
        <div class="fine">Giá tham chiếu bằng VNĐ, đã gồm thuế. Vật phẩm tiêu hao (ngọc, xu) không hoàn tiền sau khi nhận; gói mua một lần có thể khôi phục trên thiết bị mới. Chơi quá 180 phút mỗi ngày có thể ảnh hưởng sức khỏe — hãy chơi điều độ.</div>
        <button type="button" class="btn ghost small" id="btnRestore">↺ Khôi phục mua hàng</button>
      </div>`;
  }

  const MARKET_TABS = [
    { id: 'broken', label: '🛒 Chợ đồ hỏng' },
    { id: 'upgrades', label: '🛠️ Nâng cấp dụng cụ' },
    { id: 'studio', label: '🎨 Xưởng' },
    { id: 'offers', label: '💎 Nạp & Ưu đãi' }
  ];

  function marketBodyHTML(tab) {
    if (tab === 'upgrades') return marketUpgradesHTML();
    if (tab === 'studio') return studioHTML();
    if (tab === 'offers') return offersHTML();
    return marketBrokenHTML();
  }

  function refreshMarketBody() {
    if (!modal || modal.type !== 'market') return;
    const body = $('#marketBody');
    if (body) {
      body.innerHTML = marketBodyHTML(marketTab);
      bindMarketBody();
    }
  }

  function bindMarketBody() {
    const daily = $('#btnDaily');
    if (daily) daily.addEventListener('click', () => { if (!daily.disabled) startDaily(); });

    document.querySelectorAll('#modalRoot [data-buy]').forEach((b) => {
      b.addEventListener('click', () => { if (!b.disabled) buyMarket(parseInt(b.dataset.buy, 10)); });
    });
    document.querySelectorAll('#modalRoot [data-upgrade]').forEach((b) => {
      b.addEventListener('click', () => { if (!b.disabled) buyUpgrade(b.dataset.upgrade); });
    });
    document.querySelectorAll('#modalRoot [data-theme]').forEach((b) => {
      b.addEventListener('click', () => { if (!b.disabled) handleThemeClick(b.dataset.theme); });
    });
    document.querySelectorAll('#modalRoot [data-decor]').forEach((b) => {
      b.addEventListener('click', () => { if (!b.disabled) handleDecorClick(b.dataset.decor); });
    });
    document.querySelectorAll('#modalRoot [data-iap]').forEach((b) => {
      b.addEventListener('click', () => { if (!b.disabled) handleIapClick(b.dataset.iap); });
    });
    document.querySelectorAll('#modalRoot [data-exchange]').forEach((b) => {
      b.addEventListener('click', () => { if (!b.disabled) handleExchange(b.dataset.exchange); });
    });
    document.querySelectorAll('#modalRoot [data-tier-upgrade]').forEach((b) => {
      b.addEventListener('click', () => { if (!b.disabled) handleWorkshopUpgrade(); });
    });
    const freeBtn = $('#btnFreeCoins');
    if (freeBtn) freeBtn.addEventListener('click', () => { if (!freeBtn.disabled) handleFreeCoins(); });
    const passBtn = $('#btnClaimPass');
    if (passBtn) passBtn.addEventListener('click', () => { if (!passBtn.disabled) handleClaimPass(); });
    const restoreBtn = $('#btnRestore');
    if (restoreBtn) restoreBtn.addEventListener('click', () => { handleRestore(); });
  }

  function showMarketTab(tab) {
    marketTab = tab;
    if (!modal || modal.type !== 'market') return;
    const root = $('#modalRoot');
    root.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    const body = $('#marketBody');
    if (body) {
      body.innerHTML = marketBodyHTML(tab);
      bindMarketBody();
    }
    audio.sfx('tab');
  }

  function openMarket(tab) {
    marketTab = tab || marketTab || 'broken';
    if (speed.active && !speed.ended) {
      toast('Không thể mở cửa hàng khi đang Chạy đua. Hãy dừng lượt chơi trước nhé!', 'warn');
      return;
    }
    const html = `
      ${modalHead('Cửa hàng &amp; Xưởng', 'Mua đồ hỏng về hồi sinh, nâng cấp dụng cụ, trang trí xưởng và xem ưu đãi.')}
      <div class="tabs">
        ${MARKET_TABS.map((t) => `<button type="button" class="tab ${marketTab === t.id ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`).join('')}
      </div>
      <div id="marketBody">${marketBodyHTML(marketTab)}</div>`;
    openModal(html, { type: 'market', closable: true });
    document.querySelectorAll('#modalRoot .tab').forEach((b) => {
      b.addEventListener('click', () => { if (b.dataset.tab !== marketTab) showMarketTab(b.dataset.tab); });
    });
    bindMarketBody();
  }

  function buyMarket(idx) {
    if (job) { toast('Bạn đang sửa dở một em máy. Hoàn tất hoặc bỏ việc trước khi mua thêm nhé!', 'warn'); return; }
    if (speed.active) { toast('Không thể mua đồ khi đang Chạy đua.', 'warn'); return; }
    const offer = state.market[idx];
    if (!offer) return;
    if (state.coins < offer.price) { audio.sfx('error'); toast('Chưa đủ xu để mua món này. Cố thêm vài đơn nữa nhé!', 'bad'); return; }
    const g = GADGETS[offer.type];
    state.coins -= offer.price;
    state.market[idx] = DATA.makeMarketOffer(state.level, offer.type);
    retainEvent('market_buy', { count: 1, type: offer.type, price: offer.price }, { mode: 'market', type: offer.type, price: offer.price, level: state.level });
    const title = offer.rare ? `${g.short} — ${offer.variant}` : g.name;
    updateHUD(); save();
    closeModal(true);
    audio.sfx('coin');
    startJob({
      mode: 'market', type: offer.type, faults: offer.faults, salePrice: offer.sale, rare: offer.rare, variant: offer.variant,
      title, sourceTitle: offer.rare ? 'Hàng hiếm mua từ chợ' : 'Hàng chợ hồi sinh', maxTip: 0,
      paint: { color: PAINT_COLORS[0].hex, finish: 'matte', sticker: 'none' }
    });
    toast(`Đã mua ${title} với ${fmt(offer.price)} xu. Mang lên bàn sửa ngay!`, 'good');
  }

  function buyUpgrade(id) {
    const u = UPGRADES.find((x) => x.id === id);
    if (!u) return;
    const lvl = upLvl(id);
    if (lvl >= u.costs.length) { audio.sfx('error'); return; }
    const cost = u.costs[lvl];
    if (state.coins < cost) { audio.sfx('error'); toast('Chưa đủ xu để nâng cấp món này. Kiếm thêm chút nữa nhé!', 'bad'); return; }
    state.coins -= cost; state.upgrades[id] = lvl + 1;
    save(); updateHUD(true); audio.sfx('levelUp');
    refreshMarketBody();
    toast(`Đã nâng cấp ${u.name} lên cấp ${lvl + 1}!`, 'good');
  }

  function handleWorkshopUpgrade() {
    if (!TB.Retention || typeof TB.Retention.upgradeWorkshopTier !== 'function') {
      audio.sfx('error');
      toast('Tính năng nâng cấp xưởng chưa sẵn sàng.', 'warn');
      return;
    }
    const res = TB.Retention.upgradeWorkshopTier(state);
    if (!res || !res.ok) {
      audio.sfx('error');
      const reason = res && res.reason;
      if (reason === 'max_tier') toast('Xưởng của bạn đã đạt bậc cao nhất rồi!', 'info');
      else if (reason === 'level_locked') toast(`Cần đạt Cấp ${res.nextTier ? res.nextTier.unlockLevel : '?'} để nâng cấp lên ${res.nextTier ? res.nextTier.name : 'bậc tiếp theo'}.`, 'warn');
      else if (reason === 'insufficient_coins') toast(`Chưa đủ xu để nâng cấp xưởng (cần ${fmt(res.cost || 0)} xu).`, 'warn');
      else toast('Chưa thể nâng cấp xưởng lúc này.', 'warn');
      refreshMarketBody();
      return;
    }
    fillOrderQueue(state);
    renderOrderCard();
    updateHUD(true);
    save();
    audio.sfx('levelUp');
    const tierName = (res.tier && res.tier.name) || res.title || 'bậc mới';
    toast(`Đã nâng cấp xưởng lên ${tierName}! Nhận thêm đơn hàng và tiền công cao hơn.`, 'good');
    refreshMarketBody();
  }

  function handleThemeClick(id) {
    const t = THEMES.find((x) => x.id === id);
    if (!t) return;
    if (state.matTheme === id) return;
    const owned = state.ownedThemes.includes(id) || (t.currency === 'coins' && t.price === 0);
    if (!owned) {
      if (t.currency === 'gems') {
        if (state.gems < t.gemPrice) { audio.sfx('error'); toast(`Cần ${t.gemPrice} ngọc để mở khóa thảm ${t.name}. Nạp ngọc hoặc nhận từ Thẻ Thợ Cả nhé!`, 'warn'); return; }
        state.gems -= t.gemPrice;
        state.ownedThemes.push(id);
      } else {
        if (state.coins < t.price) { audio.sfx('error'); toast(`Cần ${fmt(t.price)} xu để mua thảm ${t.name}.`, 'warn'); return; }
        state.coins -= t.price;
        state.ownedThemes.push(id);
      }
    }
    state.matTheme = id;
    save(); updateHUD(true, false); audio.sfx('levelUp');
    refreshMarketBody();
    toast(`Đã ${owned ? 'đổi' : 'mua và dùng'} thảm ${t.name}!`, 'good');
  }

  function handleDecorClick(id) {
    const d = DECOR.find((x) => x.id === id);
    if (!d) return;
    if (state.decor[id]) { toast(`${d.name} đã được đặt trong xưởng rồi.`, 'info'); return; }
    if (state.coins < d.price) { audio.sfx('error'); toast(`Cần ${fmt(d.price)} xu để mua ${d.name}.`, 'warn'); return; }
    state.coins -= d.price;
    state.decor[id] = true;
    save(); updateHUD(true); audio.sfx('cashRegister');
    refreshMarketBody();
    toast(`Đã đặt ${d.name} vào xưởng!`, 'good');
  }

  async function handleIapClick(id) {
    if (monetization.isBusy()) return;
    const product = productById(id);
    if (!product) return;
    if (id === 'starter_pack' && state.entitlements.starterPack) { toast('Bạn đã sở hữu Gói Khởi Nghiệp rồi.', 'info'); return; }
    if (id === 'remove_ads' && state.entitlements.removeAds) { toast('Bạn đã có gói Bỏ quảng cáo chèn rồi.', 'info'); return; }
    audio.unlock();
    audio.sfx('click');
    const res = await monetization.purchase(product);
    if (res.status === 'success') {
      grantProduct(product, res);
    } else if (res.status === 'cancelled') {
      toast('Đã hủy giao dịch. Không phát sinh khoản trừ nào.', 'info');
    } else {
      audio.sfx('error');
      toast('Giao dịch chưa thành công. Bạn chưa bị trừ tiền — hãy thử lại sau nhé.', 'bad');
    }
  }

  function grantProduct(product, res) {
    if (product.gems) state.gems += product.gems;
    if (product.coins) state.coins += product.coins;
    if (product.theme && !state.ownedThemes.includes(product.theme)) {
      state.ownedThemes.push(product.theme);
      state.matTheme = product.theme;
    }
    if (product.id === 'starter_pack') state.entitlements.starterPack = true;
    if (product.id === 'remove_ads') {
      state.entitlements.removeAds = true;
      state.ads.jobsSinceInterstitial = 0;
    }
    if (product.type === 'pass') {
      const wasActive = passActive();
      if (!wasActive) state.passClaimedDate = null;
      state.passUntil = Math.max(Date.now(), state.passUntil || 0) + PASS_DURATION_DAYS * 86400000;
    }
    state.iapLedger = (state.iapLedger || []).concat([{
      id: (res && res.orderId) || ('local_' + Date.now().toString(36)),
      productId: product.id, at: Date.now(),
      provider: (res && res.provider) || monetization.providerName(),
      mock: !!(res && res.mock)
    }]).slice(-30);
    retainEvent('iap_purchase', { count: 1, productId: product.id, productType: product.type, mock: !!(res && res.mock) }, { productId: product.id, productType: product.type, mock: !!(res && res.mock), level: state.level });
    save();
    updateHUD(true, true);
    audio.sfx(product.type === 'consumable' ? 'coin' : 'cashRegister');
    refreshMarketBody();
    const prefix = res && res.mock ? 'Đã kích hoạt (mô phỏng)' : 'Giao dịch thành công';
    toast(`${prefix}: ${product.name}. ${product.type === 'pass' ? 'Thẻ có hạn ' + passRemainingLabel() + '.' : 'Quyền lợi đã được cộng ngay.'}`, 'good');
  }

  async function handleRestore() {
    if (monetization.isBusy()) return;
    audio.unlock();
    const res = await monetization.restorePurchases();
    if (res.status === 'success') {
      let restoredAny = false;
      if (Array.isArray(res.entitlements)) {
        res.entitlements.forEach((id) => {
          const product = productById(id);
          if (!product) return;
          if (id === 'starter_pack' && !state.entitlements.starterPack) {
            state.entitlements.starterPack = true;
            state.gems += product.gems || 0; state.coins += product.coins || 0;
            if (product.theme && !state.ownedThemes.includes(product.theme)) state.ownedThemes.push(product.theme);
            restoredAny = true;
          }
          if (id === 'remove_ads' && !state.entitlements.removeAds) { state.entitlements.removeAds = true; restoredAny = true; }
        });
      }
      if (restoredAny) { save(); updateHUD(true, true); refreshMarketBody(); }
      audio.sfx('uiOpen');
      toast(res.mock
        ? 'Chế độ mô phỏng: quyền lợi vẫn được giữ theo bản lưu trên thiết bị này.'
        : (restoredAny ? 'Đã khôi phục quyền lợi mua hàng thành công!' : 'Không có giao dịch mua một lần nào cần khôi phục thêm.'), 'good');
    } else {
      audio.sfx('error');
      toast('Không thể khôi phục mua hàng lúc này. Vui lòng kiểm tra kết nối và thử lại.', 'bad');
    }
  }

  function handleExchange(id) {
    const x = GEM_EXCHANGE.find((e) => e.id === id);
    if (!x) return;
    if (state.gems < x.gems) { audio.sfx('error'); toast(`Cần ${x.gems} ngọc để đổi ${fmt(x.coins)} xu.`, 'warn'); return; }
    state.gems -= x.gems; state.coins += x.coins;
    save(); updateHUD(true, true); audio.sfx('coin');
    refreshMarketBody();
    toast(`Đã đổi ${x.gems} ngọc lấy ${fmt(x.coins)} xu.`, 'good');
  }

  async function handleFreeCoins() {
    if (monetization.isBusy() || job) return;
    const today = todayKey();
    const count = state.freeCoinDate === today ? (state.freeCoinCount || 0) : 0;
    if (count >= FREE_COIN_DAILY_LIMIT) { toast('Hôm nay bạn đã dùng hết lượt quảng cáo nhận xu rồi. Mai quay lại nhé!', 'warn'); return; }
    audio.unlock();
    const r = await monetization.showRewarded('free_coins');
    if (r.completed) {
      if (state.freeCoinDate !== today) { state.freeCoinDate = today; state.freeCoinCount = 0; }
      state.freeCoinCount = (state.freeCoinCount || 0) + 1;
      state.coins += FREE_COIN_REWARD; state.totalEarned += FREE_COIN_REWARD;
      retainEvent('ad_watched', { count: 1, placement: 'free_coins', amount: FREE_COIN_REWARD }, { placement: 'free_coins', rewardCoins: FREE_COIN_REWARD, level: state.level });
      save(); updateHUD(true); audio.sfx('reward');
      refreshMarketBody();
      const left = FREE_COIN_DAILY_LIMIT - state.freeCoinCount;
      toast(`Đã nhận ${FREE_COIN_REWARD} xu từ quảng cáo có thưởng! Còn ${left} lượt hôm nay.`, 'good');
    } else {
      toast('Chưa xem hết quảng cáo nên chưa nhận được xu. Bạn có thể thử lại nhé!', 'warn');
    }
  }

  function handleClaimPass() {
    if (!passActive()) { toast('Bạn chưa có Thẻ Thợ Cả đang hoạt động.', 'warn'); return; }
    const today = todayKey();
    if (state.passClaimedDate === today) { toast('Hôm nay bạn đã nhận quà Thẻ Thợ Cả rồi. Mai quay lại nhé!', 'info'); return; }
    state.passClaimedDate = today;
    state.gems += PASS_DAILY_GEMS; state.coins += PASS_DAILY_COINS; state.totalEarned += PASS_DAILY_COINS;
    save(); updateHUD(true, true); audio.sfx('reward');
    refreshMarketBody();
    toast(`Thẻ Thợ Cả: đã nhận ${PASS_DAILY_GEMS} ngọc + ${fmt(PASS_DAILY_COINS)} xu hôm nay!`, 'good');
  }

  function startDaily() {
    if (job) { toast('Bạn đang sửa dở một em máy. Hoàn tất hoặc bỏ việc trước nhé!', 'warn'); return; }
    if (speed.active) { toast('Không thể mở Hộp quà ngày khi đang Chạy đua.', 'warn'); return; }
    if (state.dailyClaimed === todayKey()) { toast('Hôm nay bạn đã mở Hộp quà ngày rồi. Mai quay lại nhé!', 'warn'); return; }
    const types = DATA.getUnlockedTypes(state.level);
    const type = pick(types);
    const faults = DATA.pickFaults(type, 2, false);
    const g = GADGETS[type];
    state.dailyClaimed = todayKey();
    closeModal(true);
    save(); updateHUD();
    startJob({
      mode: 'daily', type, faults, reward: DAILY_REWARD, title: `${g.short} — Hộp quà ngày`,
      sourceTitle: 'Hộp quà ngày · ' + dateLabel(), maxTip: 0
    });
    audio.sfx('uiOpen');
    toast('Hộp quà ngày đã mở! Hãy kiểm tra 2 lỗi ẩn và hồi sinh em máy này.', 'good');
  }

  /* ---------- Nhiệm vụ, điểm danh, thành tựu & sổ tay ---------- */

  const RETENTION_TABS = [
    { id: 'login', label: '📅 Điểm danh 7 ngày' },
    { id: 'daily', label: '📋 Nhiệm vụ ngày' },
    { id: 'weekly', label: '🗓️ Hợp đồng tuần' },
    { id: 'achievements', label: '🏆 Thành tựu 18 mốc' }
  ];
  const MASTERY_LABELS = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold' };

  function masteryLabel(t) {
    if (!t) return '';
    const en = MASTERY_LABELS[t.id] || '';
    const vi = t.name || '';
    if (vi && en && vi !== en) return `${vi} (${en})`;
    return en || vi || t.id || '';
  }

  function retentionEnsure() {
    if (!TB.Retention) return;
    try {
      if (typeof TB.Retention.ensureState === 'function') TB.Retention.ensureState(state);
      if (typeof TB.Retention.checkDailyLogin === 'function') TB.Retention.checkDailyLogin(state);
      if (typeof TB.Retention.ensureQuests === 'function') TB.Retention.ensureQuests(state);
    } catch (err) { /* bỏ qua */ }
  }

  function rewardText(reward) {
    const r = reward || {};
    const coins = Math.max(0, Math.round(Number(r.coins) || 0));
    const gems = Math.max(0, Math.round(Number(r.gems) || 0));
    return `+${fmt(coins)} xu${gems > 0 ? ` +${gems} 💎` : ''}`;
  }

  function achievementProgress(ach) {
    if (TB.Retention && typeof TB.Retention.getAchievementProgress === 'function') {
      try { return TB.Retention.getAchievementProgress(state, ach); } catch (err) { /* bỏ qua */ }
    }
    const claimed = !!(state.achievements && Array.isArray(state.achievements.claimed) && state.achievements.claimed.indexOf(ach.id) !== -1);
    const target = Math.max(1, Number(ach.target) || 1);
    return { id: ach.id, value: 0, progress: 0, target, percent: 0, completed: false, claimed, claimable: false };
  }

  function retentionClaimableCount(tab) {
    retentionEnsure();
    if (tab === 'login') {
      const login = state.login || {};
      let count = login.claimedToday ? 0 : 1;
      const streak = Number(login.streak) || 0;
      const claimed = Array.isArray(login.claimedMilestones) ? login.claimedMilestones : [];
      (Array.isArray(DATA.STREAK_MILESTONES) ? DATA.STREAK_MILESTONES : []).forEach((m) => {
        if (streak >= m.days && claimed.indexOf(m.days) === -1) count += 1;
      });
      return count;
    }
    if (tab === 'daily' || tab === 'weekly') {
      const list = tab === 'daily' ? (state.dailyQuests && state.dailyQuests.items) : (state.weeklyQuests && state.weeklyQuests.items);
      return (Array.isArray(list) ? list : []).filter((q) => q && !q.claimed && Number(q.progress) >= Number(q.target)).length;
    }
    if (tab === 'achievements') {
      return (Array.isArray(DATA.ACHIEVEMENTS) ? DATA.ACHIEVEMENTS : []).filter((ach) => {
        const p = achievementProgress(ach);
        return !!(p && p.claimable);
      }).length;
    }
    return 0;
  }

  function finishRetentionClaim(res, tab, fallbackName) {
    if (res && res.ok) {
      save();
      updateHUD(true, true);
      audio.sfx('coin');
      const parts = [];
      if (Number(res.coins) > 0) parts.push(`+${fmt(res.coins)} xu`);
      if (Number(res.gems) > 0) parts.push(`+${fmt(res.gems)} 💎`);
      const rewardStr = parts.length ? ` ${parts.join(' + ')}` : '';
      const name = res.title ? `“${res.title}”` : (fallbackName || 'phần thưởng');
      toast(`Đã nhận ${name}:${rewardStr || ' phần thưởng đã được cộng!'}`, 'good');
    } else {
      audio.sfx('error');
      const reason = res && res.reason;
      if (reason === 'not_completed') toast('Nhiệm vụ chưa hoàn thành nên chưa thể nhận thưởng.', 'warn');
      else if (reason === 'locked') toast('Bạn chưa đạt đủ chuỗi ngày cho cột mốc này.', 'warn');
      else if (reason === 'already_claimed') toast('Phần thưởng này đã được nhận rồi.', 'info');
      else toast('Chưa thể nhận phần thưởng lúc này.', 'warn');
    }
    openRetentionModal(tab);
  }

  function openRetentionModal(tab) {
    retentionEnsure();
    if (RETENTION_TABS.every((t) => t.id !== tab)) tab = 'login';
    const login = state.login || { streak: 0, totalDays: 0, lastDate: null, claimedToday: false, cycleDay: 1, claimedMilestones: [] };

    let bodyHtml = '';
    let title = 'Nhiệm vụ & Điểm danh';
    let subtitle = '';

    if (tab === 'login') {
      title = 'Điểm danh & chuỗi ngày';
      subtitle = `Chuỗi hiện tại: ${Number(login.streak) || 0} ngày · Tổng điểm danh: ${Number(login.totalDays) || 0} ngày · ${login.claimedToday ? 'Hôm nay đã nhận thưởng ✓' : 'Hôm nay chưa nhận thưởng'}.`;
      const calendar = Array.isArray(DATA.LOGIN_CALENDAR) ? DATA.LOGIN_CALENDAR : [];
      const milestones = Array.isArray(DATA.STREAK_MILESTONES) ? DATA.STREAK_MILESTONES : [];
      const cycleDay = Math.max(1, Math.min(7, Number(login.cycleDay) || 1));
      const claimedMiles = Array.isArray(login.claimedMilestones) ? login.claimedMilestones : [];
      const streak = Number(login.streak) || 0;
      const calendarHtml = calendar.map((entry) => {
        const isToday = entry.day === cycleDay;
        const isClaimed = entry.day < cycleDay || (isToday && !!login.claimedToday);
        const isLocked = !isClaimed && !isToday;
        const canClaim = isToday && !login.claimedToday;
        return `
          <div class="login-day ${entry.special ? 'special' : ''} ${isToday ? 'today' : ''} ${isClaimed ? 'claimed' : ''} ${isLocked ? 'locked' : ''}">
            <span class="day-num">Ngày ${entry.day}</span>
            <span class="day-ic">${entry.icon || '🎁'}</span>
            <b class="day-reward">${rewardText(entry)}</b>
            <small class="day-label">${entry.label || ''}</small>
            ${isToday ? `<button type="button" data-claim-login="1" ${canClaim ? '' : 'disabled'}>${login.claimedToday ? 'Đã nhận ✓' : 'Nhận thưởng'}</button>` : ''}
          </div>`;
      }).join('');
      const milestoneHtml = milestones.map((m) => {
        const claimed = claimedMiles.indexOf(m.days) !== -1;
        const reached = !claimed && streak >= m.days;
        const cls = claimed ? 'claimed' : reached ? 'reached unlocked' : 'locked';
        return `
          <div class="milestone-card ${cls}">
            <span class="ms-ic">${m.icon || '🔥'}</span>
            <b>${m.label || `Chuỗi ${m.days} ngày`}</b>
            <span>${m.desc || ''}</span>
            <small>Thưởng: ${rewardText(m)} · Mốc D${m.days}</small>
            <button type="button" class="btn ${reached ? 'amber' : 'ghost'} small" data-claim-milestone="${m.days}" ${reached ? '' : 'disabled'}>${claimed ? 'Đã nhận ✓' : reached ? 'Nhận thưởng' : `Cần chuỗi ${m.days} ngày`}</button>
          </div>`;
      }).join('');
      bodyHtml = `
        <div class="notice">🔥 Chuỗi ${streak} ngày · ${login.claimedToday ? 'Bạn đã điểm danh hôm nay.' : 'Nhấn “Nhận thưởng” ở ô hôm nay để nhận xu và ngọc.'}</div>
        <div class="login-grid">${calendarHtml}</div>
        <div class="studio-section-title">Cột mốc chuỗi ngày (D7 · D14 · D30)</div>
        <div class="milestone-row">${milestoneHtml}</div>`;
    } else if (tab === 'daily' || tab === 'weekly') {
      const weekly = tab === 'weekly';
      const items = weekly ? (state.weeklyQuests && state.weeklyQuests.items) : (state.dailyQuests && state.dailyQuests.items);
      const list = Array.isArray(items) ? items : [];
      const attr = weekly ? 'data-claim-weekly' : 'data-claim-daily';
      title = weekly ? 'Hợp đồng tuần' : 'Nhiệm vụ ngày';
      subtitle = weekly
        ? '3 hợp đồng dài hạn mỗi tuần với phần thưởng lớn hơn. Hợp đồng được làm mới mỗi tuần.'
        : '3 nhiệm vụ mỗi ngày. Hoàn thành để nhận thêm xu và ngọc — làm mới sau mỗi ngày.';
      const questsHtml = list.map((q) => {
        const target = Math.max(1, Number(q.target) || 1);
        const progress = Math.max(0, Math.min(target, Number(q.progress) || 0));
        const pct = Math.round((progress / target) * 100);
        const done = progress >= target;
        const claimed = !!q.claimed;
        const cls = claimed ? 'claimed' : done ? 'done claimable' : '';
        return `
          <div class="quest-card ${cls}">
            <span class="q-ic">${q.icon || '📋'}</span>
            <div class="q-main">
              <b class="q-title">${q.title || ''}</b>
              <p class="q-desc">${q.desc || ''}</p>
              <div class="quest-bar ${done || claimed ? 'full' : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${progress}"><i style="width:${pct}%"></i></div>
              <small class="q-meta">Tiến độ: ${progress}/${target} · ${pct}%</small>
            </div>
            <span class="q-reward">🎁 ${rewardText(q.reward)}</span>
            <button type="button" class="btn ${done && !claimed ? 'amber' : 'ghost'} small" ${attr}="${q.id}" ${done && !claimed ? '' : 'disabled'}>${claimed ? 'Đã nhận ✓' : done ? 'Nhận thưởng' : `${progress}/${target}`}</button>
          </div>`;
      }).join('');
      bodyHtml = list.length
        ? `<div class="quest-list">${questsHtml}</div>`
        : '<div class="notice">Chưa có nhiệm vụ nào. Hãy quay lại sau nhé!</div>';
    } else {
      const achievements = Array.isArray(DATA.ACHIEVEMENTS) ? DATA.ACHIEVEMENTS : [];
      let claimedCount = 0;
      let claimableCount = 0;
      const achHtml = achievements.map((ach) => {
        const p = achievementProgress(ach) || {};
        const claimed = !!p.claimed;
        const completed = !!p.completed;
        const claimable = !!p.claimable;
        if (claimed) claimedCount += 1;
        if (claimable) claimableCount += 1;
        const target = Math.max(1, Number(p.target) || Number(ach.target) || 1);
        const progress = Math.max(0, Math.min(target, Number(p.progress) || 0));
        const pct = Math.max(0, Math.min(100, Number(p.percent) || 0));
        const cls = claimed ? 'claimed' : claimable ? 'claimable ready done completed' : (completed ? 'done completed' : 'locked');
        return `
          <div class="ach-card ${cls}">
            <span class="ach-ic">${ach.icon || '🏅'}</span>
            <div class="ach-main">
              <b class="ach-title">${ach.title || ''}</b>
              <p class="ach-desc">${ach.desc || ''}</p>
              <div class="quest-bar ${completed || claimed ? 'full' : ''}" role="progressbar" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${progress}"><i style="width:${pct}%"></i></div>
              <span class="ach-meta">Tiến độ: ${progress}/${target} · Ngày ${ach.day || '—'}</span>
              <span class="ach-reward">🎁 ${rewardText(ach.reward)}</span>
            </div>
            <button type="button" class="btn ${claimable ? 'amber' : 'ghost'} small" data-claim-ach="${ach.id}" ${claimable ? '' : 'disabled'}>${claimed ? 'Đã nhận ✓' : claimable ? 'Nhận thưởng' : `${progress}/${target}`}</button>
          </div>`;
      }).join('');
      title = 'Thành tựu';
      subtitle = `Đã nhận ${claimedCount}/${achievements.length} thành tựu · ${claimableCount} phần thưởng đang chờ nhận.`;
      bodyHtml = `<div class="ach-grid">${achHtml}</div>`;
    }

    const tabsHtml = `<div class="tabs">${RETENTION_TABS.map((t) => {
      const count = retentionClaimableCount(t.id);
      return `<button type="button" class="tab ${t.id === tab ? 'active' : ''}" data-ret-tab="${t.id}">${t.label}${count > 0 ? ` (${count})` : ''}</button>`;
    }).join('')}</div>`;
    const html = `${modalHead(title, subtitle)}${tabsHtml}${bodyHtml}`;
    openModal(html, { type: 'retention', closable: true });

    document.querySelectorAll('#modalRoot [data-ret-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.dataset.retTab === tab) return;
        audio.sfx('tab');
        openRetentionModal(b.dataset.retTab);
      });
    });
    const loginBtn = $('#modalRoot [data-claim-login]');
    if (loginBtn) {
      loginBtn.addEventListener('click', () => {
        if (loginBtn.disabled) return;
        const res = TB.Retention && typeof TB.Retention.claimLoginReward === 'function' ? TB.Retention.claimLoginReward(state) : null;
        finishRetentionClaim(res, 'login', 'điểm danh hằng ngày');
      });
    }
    document.querySelectorAll('#modalRoot [data-claim-milestone]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.disabled) return;
        const days = parseInt(b.dataset.claimMilestone, 10);
        const res = TB.Retention && typeof TB.Retention.claimStreakMilestone === 'function' ? TB.Retention.claimStreakMilestone(state, days) : null;
        finishRetentionClaim(res, 'login', `cột mốc ${days} ngày`);
      });
    });
    document.querySelectorAll('#modalRoot [data-claim-daily]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.disabled) return;
        const res = TB.Retention && typeof TB.Retention.claimQuest === 'function' ? TB.Retention.claimQuest(state, b.dataset.claimDaily, false) : null;
        finishRetentionClaim(res, 'daily', 'nhiệm vụ ngày');
      });
    });
    document.querySelectorAll('#modalRoot [data-claim-weekly]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.disabled) return;
        const res = TB.Retention && typeof TB.Retention.claimQuest === 'function' ? TB.Retention.claimQuest(state, b.dataset.claimWeekly, true) : null;
        finishRetentionClaim(res, 'weekly', 'hợp đồng tuần');
      });
    });
    document.querySelectorAll('#modalRoot [data-claim-ach]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.disabled) return;
        const res = TB.Retention && typeof TB.Retention.claimAchievement === 'function' ? TB.Retention.claimAchievement(state, b.dataset.claimAch) : null;
        finishRetentionClaim(res, 'achievements', 'thành tựu');
      });
    });
  }

  function masteryTierDefs() {
    return Array.isArray(DATA.MASTERY_TIERS) ? DATA.MASTERY_TIERS : [];
  }

  function deviceMastery(type) {
    const fallbackCount = (state.mastery && Number(state.mastery[type])) || 0;
    if (TB.Retention && typeof TB.Retention.getDeviceMastery === 'function') {
      try {
        const m = TB.Retention.getDeviceMastery(state, type);
        if (m) return m;
      } catch (err) { /* bỏ qua */ }
    }
    const tiers = masteryTierDefs().slice().sort((a, b) => (Number(a.minJobs) || 0) - (Number(b.minJobs) || 0));
    let tier = null;
    let nextTier = null;
    tiers.forEach((t) => {
      const need = Number(t.minJobs !== undefined ? t.minJobs : t.jobs) || 0;
      if (fallbackCount >= need) tier = t;
      else if (!nextTier) nextTier = t;
    });
    return { count: fallbackCount, tier, nextTier, bonus: tier ? (Number(tier.bonus) || 0) : 0 };
  }

  function openCodexModal() {
    retentionEnsure();
    const order = Array.isArray(DATA.GADGET_ORDER) ? DATA.GADGET_ORDER : GADGET_ORDER;
    const tierDefs = masteryTierDefs();
    let unlockedCount = 0;
    let masteredCount = 0;
    const cards = order.map((type) => {
      const g = GADGETS[type];
      if (!g) return '';
      const unlocked = state.level >= (Number(g.unlockLevel) || 1);
      if (unlocked) unlockedCount += 1;
      const m = deviceMastery(type);
      const tier = m.tier;
      const tierId = tier && tier.id ? tier.id : 'none';
      if (tier) masteredCount += 1;
      const badgeLabel = tier ? `${tier.icon || '🏅'} ${masteryLabel(tier)}` : 'Chưa có bậc';
      const bonusPct = Math.round((Number(m.bonus) || 0) * 100);
      const next = m.nextTier;
      const nextNeed = next ? Math.max(0, (Number(next.minJobs !== undefined ? next.minJobs : next.jobs) || 0) - (Number(m.count) || 0)) : 0;
      const nextText = next
        ? `Bậc kế: ${masteryLabel(next)} (+${Math.round((Number(next.bonus) || 0) * 100)}%) · còn ${nextNeed} đơn`
        : 'Đã đạt bậc Vàng tối đa · +15% tiền công';
      return `
        <div class="codex-card ${unlocked ? 'unlocked' : 'locked'} ${tier ? 'mastered' : ''}">
          <div class="codex-top">
            <div class="codex-ic">${unlocked ? g.emoji : '🔒'}</div>
            <div>
              <b class="codex-name">${g.name}</b>
              <div class="codex-cat">${g.category} · ${unlocked ? 'Đã mở khóa' : `Khóa · cần Cấp ${g.unlockLevel}`}</div>
            </div>
          </div>
          <span class="mastery-badge ${tierId}" data-tier="${tierId}">${badgeLabel}</span>
          <div class="codex-meta">
            <span>🔧 Đã sửa: ${Number(m.count) || 0} đơn</span>
            <span>Thưởng: +${bonusPct}%</span>
          </div>
          <p class="codex-desc">${nextText}</p>
        </div>`;
    }).join('');
    const legend = tierDefs.map((t) => {
      const need = Number(t.minJobs !== undefined ? t.minJobs : t.jobs) || 0;
      return `<span class="mastery-badge ${t.id}" data-tier="${t.id}">${t.icon || ''} ${masteryLabel(t)} · ${need} đơn · +${Math.round((Number(t.bonus) || 0) * 100)}%</span>`;
    }).join(' ');
    const html = `
      ${modalHead('Sổ tay thiết bị &amp; bậc thợ', `Đã mở khóa ${unlockedCount}/${order.length} thiết bị · ${masteredCount} thiết bị đã đạt bậc thợ. Hoàn thành đơn cùng loại để nâng bậc và nhận thêm tiền công.`)}
      <div class="notice" style="flex-wrap:wrap">${legend}</div>
      <div class="codex-grid">${cards}</div>`;
    openModal(html, { type: 'codex', closable: true });
  }

  /* ---------- Tủ trưng bày ---------- */

  function openShowcase() {
    const rareCount = state.showcase.filter((x) => x.rarity === 'rare').length;
    const epicCount = state.showcase.filter((x) => x.rarity === 'epic').length;
    let body;
    if (!state.showcase.length) {
      body = `
        <div class="empty-state">
          <span class="big-emoji">🧰</span>
          <h3>Tủ trưng bày đang trống trơn</h3>
          <p>Hoàn thành <b>Hộp quà ngày</b> để nhận vật phẩm cực hiếm, hoặc săn <b>hàng hiếm</b> ở chợ đồ hỏng rồi chọn “Trưng bày vào tủ” sau khi sơn xong.</p>
          <button type="button" class="btn amber" id="btnShowcaseGo">Mở cửa hàng <span>→</span></button>
        </div>`;
    } else {
      body = `
        <div class="showcase-grid">
          ${state.showcase.map((it) => {
            const g = GADGETS[it.type];
            const rar = it.rarity === 'epic' ? 'Cực hiếm ✦' : 'Hiếm ✧';
            const p = it.paint && it.paint.color;
            const bg = p
              ? `linear-gradient(135deg, ${Art.mixHex(p, '#ffffff', 0.32)}, ${p} 55%, ${Art.mixHex(p, '#0a0f1c', 0.34)})`
              : g.css;
            return `
              <div class="show-card ${it.rarity}" style="--show-bg:${bg}">
                <div class="show-emoji">${it.emoji || g.emoji}</div>
                <div class="show-rarity">${rar}${p ? ' · Đã sơn' : ''}</div>
                <div class="show-title">${it.title}</div>
                ${it.note ? `<div class="show-note">${it.note}</div>` : ''}
                ${it.date ? `<div class="show-date">${it.date}</div>` : ''}
              </div>`;
          }).join('')}
        </div>`;
    }
    const html = `
      ${modalHead('Tủ trưng bày', 'Những em máy hiếm, bản sơn độc bản và kỷ vật bạn đã hồi sinh thành công.')}
      <div class="show-stats">
        <div class="show-stat"><b>${state.showcase.length}</b><span>Vật phẩm đang trưng bày</span></div>
        <div class="show-stat"><b>${rareCount}</b><span>Bản hiếm ✧</span></div>
        <div class="show-stat"><b>${epicCount}</b><span>Bản cực hiếm ✦</span></div>
      </div>
      ${body}`;
    openModal(html, { type: 'showcase', closable: true });
    const go = $('#btnShowcaseGo');
    if (go) go.addEventListener('click', () => { audio.sfx('tab'); if (speed.active) { toast('Hãy dừng Chạy đua trước khi mở cửa hàng nhé!', 'warn'); return; } openMarket('broken'); });
  }

  /* ---------- Cài đặt ---------- */

  function openSettings() {
    const isMock = monetization.isMock();
    const lang = TB.I18N && typeof TB.I18N.getLang === 'function' ? TB.I18N.getLang() : 'vi';
    let totalEvents = 0;
    try {
      if (TB.Analytics && typeof TB.Analytics.summary === 'function') {
        const evSummary = TB.Analytics.summary() || {};
        totalEvents = Object.keys(evSummary).reduce((sum, k) => sum + (Number(evSummary[k]) || 0), 0);
      }
    } catch (err) { totalEvents = 0; }
    const html = `
      ${modalHead('Cài đặt', 'Tùy chỉnh âm thanh, quảng cáo cá nhân hóa và quản lý dữ liệu xưởng lưu trên trình duyệt này.')}
      <div class="setting-row">
        <div><b>🎵 Nhạc nền</b><span>Giai điệu lo-fi ấm áp, tổng hợp trực tiếp bằng Web Audio.</span></div>
        <label class="switch"><input type="checkbox" id="chkMusic" ${state.settings.music ? 'checked' : ''} aria-label="Bật nhạc nền"><span class="slider"></span></label>
      </div>
      <div class="setting-row">
        <div><b>🔔 Hiệu ứng âm thanh</b><span>Tiếng ốc vít, cọ bụi, kiểm tra linh kiện, cắm cáp, máy khởi động, máy tính tiền.</span></div>
        <label class="switch"><input type="checkbox" id="chkSfx" ${state.settings.sfx ? 'checked' : ''} aria-label="Bật hiệu ứng âm thanh"><span class="slider"></span></label>
      </div>
      <div class="setting-row">
        <div><b>📺 Quảng cáo phù hợp sở thích</b><span>Mặc định tắt. Khi bật, cờ này được chuyển cho SDK quảng cáo thật (nếu có) để xin phép/điều chỉnh quảng cáo cá nhân hóa. Game không tự thu thập dữ liệu cá nhân.</span></div>
        <label class="switch"><input type="checkbox" id="chkPersonalized" ${state.settings.personalizedAds ? 'checked' : ''} aria-label="Bật quảng cáo cá nhân hóa"><span class="slider"></span></label>
      </div>
      <div class="setting-row">
        <div><b>🌐 Ngôn ngữ</b><span>Chọn ngôn ngữ hiển thị giao diện (Tiếng Việt / English).</span></div>
        <div class="lang-toggle" role="group" aria-label="Ngôn ngữ">
          <button type="button" class="lang-btn ${lang === 'vi' ? 'active' : ''}" data-lang="vi" aria-pressed="${lang === 'vi' ? 'true' : 'false'}">Tiếng Việt</button>
          <button type="button" class="lang-btn ${lang === 'en' ? 'active' : ''}" data-lang="en" aria-pressed="${lang === 'en' ? 'true' : 'false'}">English</button>
        </div>
      </div>
      <div class="setting-row">
        <div><b>💾 Tiến trình đã lưu</b><span>${state.completed} việc hoàn thành · ${fmt(state.coins)} xu · ${fmt(state.gems)} ngọc · Cấp ${state.level} · ${state.showcase.length} vật phẩm trưng bày · Kỷ lục Chạy đua ${fmt(state.speedBest)} xu.</span></div>
      </div>
      <div class="setting-row">
        <div><b>🛒 Kênh quảng cáo &amp; thanh toán</b><span>${isMock ? 'Đang ở chế độ mô phỏng (không phát sinh giao dịch thật). Tích hợp SDK thật qua window.TinkerBenchBridge.' : 'Đã kết nối: ' + monetization.providerName() + '.'}</span></div>
        <button type="button" class="btn ghost small" id="btnRestoreSettings">↺ Khôi phục mua hàng</button>
      </div>
      <div class="legal-box">
        <b>⚖️ Pháp lý &amp; an toàn</b>
        <p>⏱️ <b>Chơi quá 180 phút mỗi ngày có thể ảnh hưởng sức khỏe</b> — hãy chơi điều độ và nghỉ ngơi hợp lý.</p>
        <p>📊 Tổng sự kiện phân tích đã ghi nhận: <b>${fmt(totalEvents)}</b></p>
        <div class="legal-actions">
          <button type="button" id="btnPrivacyPolicy">🔒 Privacy Policy</button>
          <button type="button" id="btnTermsOfService">📜 Terms of Service</button>
        </div>
      </div>
      <div class="settings-footer">
        <div class="fine">Tinker Bench là game nguyên bản. Toàn bộ hình ảnh, nhân vật, nhạc và hiệu ứng được tạo ngay trong game, không sử dụng tài sản của bên thứ ba.</div>
        <button type="button" class="btn danger small" id="btnReset">Xóa tiến trình &amp; chơi lại</button>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn coral" id="btnSettingsOk">Xong</button>
      </div>`;
    openModal(html, { type: 'settings', closable: true });

    $('#chkMusic').addEventListener('change', (e) => { state.settings.music = e.target.checked; audio.setMusic(state.settings.music); save(); });
    $('#chkSfx').addEventListener('change', (e) => { state.settings.sfx = e.target.checked; audio.setSfx(state.settings.sfx); if (state.settings.sfx) audio.sfx('click'); save(); });
    $('#chkPersonalized').addEventListener('change', (e) => {
      state.settings.personalizedAds = e.target.checked; save();
      toast(state.settings.personalizedAds ? 'Đã bật cờ quảng cáo cá nhân hóa (áp dụng khi có SDK thật).' : 'Đã tắt quảng cáo cá nhân hóa.', 'info');
    });
    document.querySelectorAll('#modalRoot .lang-toggle [data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextLang = btn.dataset.lang;
        if (!TB.I18N || typeof TB.I18N.setLang !== 'function') return;
        try { TB.I18N.setLang(nextLang); } catch (err) { /* bỏ qua */ }
        audio.sfx('click');
        toast(nextLang === 'en' ? 'Đã chuyển ngôn ngữ giao diện sang English.' : 'Đã chuyển ngôn ngữ giao diện sang Tiếng Việt.', 'info');
        openSettings();
      });
    });
    const privacyBtn = $('#btnPrivacyPolicy');
    if (privacyBtn) privacyBtn.addEventListener('click', () => {
      audio.sfx('click');
      toast('Privacy Policy: tiến trình chơi và phân tích được lưu cục bộ trên trình duyệt này; game không tự thu thập dữ liệu cá nhân.', 'info');
    });
    const termsBtn = $('#btnTermsOfService');
    if (termsBtn) termsBtn.addEventListener('click', () => {
      audio.sfx('click');
      toast('Terms of Service: game giải trí nguyên bản; giao dịch mô phỏng không trừ tiền thật; chơi quá 180 phút/ngày có thể ảnh hưởng sức khỏe.', 'info');
    });
    $('#btnRestoreSettings').addEventListener('click', handleRestore);
    $('#btnReset').addEventListener('click', openResetConfirm);
    $('#btnSettingsOk').addEventListener('click', () => { audio.sfx('uiClose'); closeModal(true); });
  }

  function openResetConfirm() {
    const html = `
      <div class="confirm-emoji">🧹</div>
      <h2>Xóa toàn bộ tiến trình?</h2>
      <p>Xưởng sẽ trở về ngày đầu tiên với 160 xu. Toàn bộ cấp độ, nâng cấp, ngọc, quyền lợi mua một lần, thảm, decor, vật phẩm trưng bày và Hộp quà ngày sẽ bị xóa. Không thể hoàn tác!</p>
      <div class="complete-actions">
        <button type="button" class="btn ghost" id="btnResetNo">Giữ lại</button>
        <button type="button" class="btn danger" id="btnResetYes">Xóa hết &amp; chơi lại</button>
      </div>`;
    openModal(html, { type: 'confirm', cls: 'confirm', closable: true });
    $('#btnResetNo').addEventListener('click', () => { audio.sfx('uiClose'); openSettings(); });
    $('#btnResetYes').addEventListener('click', () => {
      try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(LEGACY_SAVE_KEY); } catch (err) { /* bỏ qua */ }
      try { location.reload(); } catch (err) { /* bỏ qua */ }
    });
  }

  /* ---------- Bỏ việc ---------- */

  function openAbandonConfirm() {
    if (!job) return;
    if (job.mode === 'speed') { openSpeedQuitConfirm(); return; }
    const extra = job.mode === 'market'
      ? 'Em máy mua từ chợ sẽ bị mất và bạn không được hoàn xu.'
      : job.mode === 'daily'
        ? 'Hộp quà ngày hôm nay vẫn được tính là đã nhận, bạn sẽ không mở lại được trong hôm nay.'
        : 'Đơn hàng này vẫn sẽ ở lại danh sách cho lần sau.';
    const html = `
      <div class="confirm-emoji">🧰</div>
      <h2>Tạm dừng việc đang làm?</h2>
      <p>${extra} Tiến độ sửa chữa hiện tại sẽ không được giữ lại.</p>
      <div class="complete-actions">
        <button type="button" class="btn ghost" id="btnAbandonNo">Làm tiếp đã</button>
        <button type="button" class="btn danger" id="btnAbandonYes">Bỏ việc này</button>
      </div>`;
    openModal(html, { type: 'confirm', cls: 'confirm', closable: true });
    $('#btnAbandonNo').addEventListener('click', () => { audio.sfx('uiClose'); closeModal(true); });
    $('#btnAbandonYes').addEventListener('click', () => {
      closeModal(true);
      job = null; drag = null; pointer.down = false; particles = []; currentResult = null; hintCache = '';
      updateSteps(); renderOrderCard(); refreshHint(true); updateSkipButton(); updateHUD(); save();
      audio.sfx('uiClose');
      toast('Đã rời bàn sửa. Bạn có thể nhận việc khác.', 'info');
    });
  }

  /* ============================================================
     RENDER
     ============================================================ */

  function renderJob(t) {
    const c = ctx;
    const type = job.type;
    const g = GADGETS[type];
    const coverNow = getCoverNow(t);
    const dropSlot = (job.stage === 'replace' && drag && drag.kind === 'part' && drag.moved) ? hitEmptySocket(pointer, 14) : -1;

    Art.drawDeviceShadow(c, type, CX, CY, 1);
    Art.drawInternals(c, type, CX, CY, { job, t, dropSlot });

    if (job.stage === 'clean') {
      Art.drawDust(c, job, t);
    } else if (CABLES_VISIBLE_STAGES.includes(job.stage)) {
      Art.drawPowerCables(c, type, CX, CY, job, t, {});
    }

    const cv = job.cover;
    const power = (job.stage === 'powerTest' && job.bootStarted) ? clamp(job.bootT / 0.8, 0, 1) : 0;
    const coverStages = ['wipe', 'unscrew', 'removeCover', 'attachCover', 'screwInstall', 'powerTest'];
    const showCover = cv.visible && (coverStages.includes(job.stage) || cv.removing || cv.returning);

    if (showCover) {
      Art.drawCover(c, type, CX + coverNow.x, CY + coverNow.y, coverNow.rot, cv.alpha, { power, t });
      if (job.stage === 'wipe' || job.stage === 'unscrew' || job.stage === 'removeCover') {
        Art.drawExteriorDust(c, job, coverNow, t);
      }
      if (power > 0) Art.drawPowerAura(c, type, power, t);
      Art.drawScrews(c, type, coverNow, job.screws, {
        hover: hoverScrew,
        active: (drag && drag.kind === 'screw') ? drag.index : -1,
        t,
        stage: job.stage
      });
    } else if (power > 0) {
      Art.drawPowerAura(c, type, power, t);
    }

    if (job.stage === 'removeCover' && !cv.removing && !cv.tweening && !(drag && drag.kind === 'cover' && drag.lifted)) {
      Art.drawCoverHint(c, type, coverNow, 'open', t);
    }
    if (job.stage === 'attachCover' && !cv.tweening && !(drag && drag.kind === 'closeCover' && drag.lifted)) {
      Art.drawCoverHint(c, type, coverNow, 'close', t);
    }
    if (job.stage === 'powerTest' && !job.bootStarted) {
      Art.drawPowerTarget(c, type, g.power, t);
    }
    if (job.stage === 'replace' && job.needsTray) {
      Art.drawTray(c, job, drag, pointer, t);
    }
    if (SCREW_TRAY_STAGES.includes(job.stage)) {
      Art.drawScrewTray(c, job, t, job.stage === 'screwInstall' ? 'install' : 'remove');
    }
  }

  function render(t) {
    ctx.setTransform(PIXEL_SCALE, 0, 0, PIXEL_SCALE, 0, 0);
    ctx.clearRect(0, 0, W, H);
    Art.drawWorkshop(ctx, t, { theme: themeObj(state.matTheme), decor: state.decor, workshopTier: state.workshopTier });
    if (!started || !job) Art.drawIdleDevice(ctx, t);
    else if (job.shakeT > 0) {
      // Rung nhẹ khi máy không lên nguồn (bước Bật thử ON/OFF thất bại)
      ctx.save();
      ctx.translate(Math.sin(t * 84) * job.shakeT * 8, Math.cos(t * 63) * job.shakeT * 2.5);
      renderJob(t);
      ctx.restore();
    } else renderJob(t);
    drawParticles(ctx);
    if (started && job && (job.stage === 'clean' || job.stage === 'wipe')) {
      Art.drawBrushCursor(ctx, pointer, brushRadius(), !!(pointer.down && drag && drag.kind === 'brush'), t);
    }
  }

  let lastRafAt = 0;

  function step(now) {
    const t = now / 1000;
    let dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0.016;
    if (!(dt > 0)) dt = 0.016;
    lastFrame = now;
    timeNow = t;
    update(dt, t);
    render(t);
  }

  function loop(now) {
    lastRafAt = performance.now();
    step(now);
    requestAnimationFrame(loop);
  }

  function startFallbackTicker() {
    setInterval(() => {
      const now = performance.now();
      if (now - lastRafAt > 150) step(now);
    }, 40);
  }

  /* ============================================================
     GẮN SỰ KIỆN & KHỞI ĐỘNG
     ============================================================ */

  function bindEvents() {
    $('#btnStart').addEventListener('click', () => {
      if (started) return;
      audio.unlock();
      audio.setMusic(state.settings.music);
      audio.setSfx(state.settings.sfx);
      audio.sfx('uiOpen');
      started = true;
      $('#startScreen').classList.add('hidden');
      $('#hud').classList.remove('hidden');
      $('#orderCard').classList.remove('hidden');
      updateHUD(); renderOrderCard(); refreshHint(true); updateSkipButton(); updateSpeedHud();
      save();
      if (!state.tutorialSeen) {
        ftueDismissed = false;
        updateFtueCoach();
        toast('Chào mừng đến xưởng! Làm theo thanh hướng dẫn nhanh để bắt đầu ca đầu tiên nhé.', 'good');
      } else {
        updateFtueCoach();
        toast('Chào mừng trở lại xưởng! Chúc bạn một ca làm thật vui.', 'good');
      }
    });

    const ftueBar = $('#ftueCoach');
    if (ftueBar) {
      ftueBar.addEventListener('click', (e) => {
        const dismissBtn = e.target.closest('[data-ftue-dismiss]');
        if (!dismissBtn) return;
        e.preventDefault();
        audio.sfx('click');
        ftueDismissed = true;
        state.tutorialSeen = true;
        save();
        updateFtueCoach();
        updateHUD();
        toast('Đã ẩn hướng dẫn nhanh. Bạn có thể mở lại sổ tay chi tiết bất cứ lúc nào bằng nút ? hoặc phím H.', 'info');
      });
    }

    $('#btnSpeed').addEventListener('click', () => {
      if (!started || modal) return;
      audio.unlock();
      if (job) { toast('Bạn đang có việc dở. Hoàn tất hoặc bỏ việc trước khi vào Chạy đua nhé!', 'warn'); return; }
      if (speed.active) return;
      startSpeedRun();
    });

    $('#btnShop').addEventListener('click', () => {
      if (!started || modal) return;
      audio.unlock();
      if (speed.active) { toast('Không thể mở cửa hàng khi đang Chạy đua. Hãy dừng lượt chơi trước nhé!', 'warn'); return; }
      audio.sfx('uiOpen');
      openMarket('broken');
    });
    $('#btnShowcase').addEventListener('click', () => {
      if (!started || modal) return;
      audio.unlock(); audio.sfx('uiOpen'); openShowcase();
    });
    const questsBtn = $('#btnQuests');
    if (questsBtn) {
      questsBtn.addEventListener('click', () => {
        if (!started || modal) return;
        audio.unlock(); audio.sfx('uiOpen'); openRetentionModal('login');
      });
    }
    const codexBtn = $('#btnCodex');
    if (codexBtn) {
      codexBtn.addEventListener('click', () => {
        if (!started || modal) return;
        audio.unlock(); audio.sfx('uiOpen'); openCodexModal();
      });
    }
    $('#btnSettings').addEventListener('click', () => {
      if (!started || modal) return;
      audio.unlock(); audio.sfx('uiOpen'); openSettings();
    });
    $('#btnHelp').addEventListener('click', () => {
      if (!started || modal) return;
      audio.unlock(); audio.sfx('uiOpen'); openHelp(false);
    });
    $('#btnSkipClean').addEventListener('click', () => {
      if (!started || modal || !job) return;
      audio.unlock(); skipCleanStage();
    });
    $('#btnSpeedQuit').addEventListener('click', () => {
      if (!started || modal || !speed.active) return;
      audio.unlock(); openSpeedQuitConfirm();
    });

    $('#orderCard').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn || !started || modal) return;
      audio.unlock();
      const act = btn.dataset.act;
      if (act === 'prev') cycleOrder(-1);
      else if (act === 'next') cycleOrder(1);
      else if (act === 'accept') acceptOrder();
      else if (act === 'abandon') { audio.sfx('click'); openAbandonConfirm(); }
      else if (act === 'stopSpeed') { audio.sfx('click'); openSpeedQuitConfirm(); }
    });

    const root = $('#modalRoot');
    root.addEventListener('click', (e) => {
      const closer = e.target.closest('[data-close]');
      if (!closer || !modal) return;
      if (modal.locked || modal.closable === false) return;
      if (modal.type === 'paint') return;
      audio.sfx('uiClose');
      closeModal(true);
    });

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('blur', () => {
      if (drag && job && !job.finished) {
        if (drag.kind === 'cover' && job.stage === 'removeCover') tweenCoverTo(0, 0, 0, {});
        else if (drag.kind === 'closeCover' && job.stage === 'attachCover') tweenCoverTo(COVER_OFF.x, COVER_OFF.y, COVER_OFF.rot, {});
        else if (drag.kind === 'part') { job.heldPart = null; refreshHint(true); }
      }
      pointer.down = false;
      drag = null;
    });

    window.addEventListener('keydown', (e) => {
      if (monetization.isBusy()) return;
      if (e.key === 'Escape') {
        if (modal && !modal.locked && modal.closable !== false && modal.type !== 'paint') {
          audio.sfx('uiClose'); closeModal(true);
        }
        return;
      }
      if ((e.key === 'h' || e.key === 'H') && started && !modal) {
        audio.sfx('uiOpen'); openHelp(false);
      }
    });
  }

  function init() {
    state = loadState();
    if (TB.Retention) {
      try {
        if (typeof TB.Retention.ensureState === 'function') TB.Retention.ensureState(state);
        if (typeof TB.Retention.checkDailyLogin === 'function') TB.Retention.checkDailyLogin(state);
        if (typeof TB.Retention.ensureQuests === 'function') TB.Retention.ensureQuests(state);
      } catch (err) { /* bỏ qua */ }
    }
    fillOrderQueue(state, null);
    save();
    if (TB.I18N && typeof TB.I18N.applyDOM === 'function') {
      try { TB.I18N.applyDOM(); } catch (err) { /* bỏ qua */ }
    }
    audio.musicOn = state.settings.music;
    audio.sfxOn = state.settings.sfx;
    buildSteps();
    bindEvents();
    updateStartInfo();
    updateHUD();
    updateSpeedHud();
    monetization.init();
    lastFrame = performance.now();
    lastRafAt = performance.now();
    requestAnimationFrame(loop);
    startFallbackTicker();
  }

  init();
})();
