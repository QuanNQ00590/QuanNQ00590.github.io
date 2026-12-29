/* =========================================================================
 * STREAMER STUDIO TYCOON — game.js
 * Pure game logic (no DOM). Runs in the browser (window.Game) and in Node
 * (module.exports) so the economy can be simulated / tested headlessly.
 * ========================================================================= */
(function (root) {
  'use strict';
  const D = root.GAME_DATA || (typeof require !== 'undefined' ? require('./data.js') : null);

  const STREAMER_BY_ID = {};
  D.STREAMERS.forEach((s) => { STREAMER_BY_ID[s.id] = s; });
  const ZONE_BY_ID = {};
  D.ZONES.forEach((z) => { ZONE_BY_ID[z.id] = z; });
  const STATION_BY_ID = {};
  D.ZONES.forEach((z) => z.stations.forEach((s, i) => { STATION_BY_ID[s.id] = { zone: z, def: s, index: i }; }));

  /* ---------- formatting ---------- */
  const SUFFIX = ['', 'K', 'M', 'B', 'T', 'aa', 'ab', 'ac', 'ad', 'ae', 'af', 'ag', 'ah', 'ai', 'aj', 'ak', 'al', 'am', 'an', 'ao', 'ap'];
  function fmt(n) {
    if (n === undefined || n === null || isNaN(n)) return '0';
    if (!isFinite(n)) return '∞';
    const neg = n < 0; n = Math.abs(n);
    if (n < 1000) {
      const v = n < 10 && Math.floor(n) !== n ? Math.round(n * 10) / 10 : Math.floor(n);
      return (neg ? '-' : '') + String(v);
    }
    let tier = Math.floor(Math.log10(n) / 3);
    if (tier >= SUFFIX.length) tier = SUFFIX.length - 1;
    let v = n / Math.pow(1000, tier);
    if (v >= 999.5) { tier = Math.min(tier + 1, SUFFIX.length - 1); v = n / Math.pow(1000, tier); }
    let s = v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2);
    s = s.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
    return (neg ? '-' : '') + s + SUFFIX[tier];
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h > 0) return h + 'g ' + String(m).padStart(2, '0') + 'p';
    if (m > 0) return m + 'p ' + String(s).padStart(2, '0') + 's';
    return s + 's';
  }
  function fmtMin(sec) { // short "m" unit for timers like 3p20s
    return fmtTime(sec);
  }

  /* ---------- state ---------- */
  function newZoneState(def) {
    const stationLv = {}, stationBoost = {};
    def.stations.forEach((s) => { stationLv[s.id] = 0; stationBoost[s.id] = 0; });
    const staff = {};
    def.upgrades.forEach((u) => { if (u.key === 'recep' || u.key === 'staff' || u.key === 'runner') staff[u.key] = u.start; });
    const upLv = {};
    def.upgrades.forEach((u) => { if (u.key === 'fans' || u.key === 'speed' || u.key === 'zoneMult') upLv[u.key] = 0; });
    const n = def.rooms.length;
    return {
      unlocked: def.unlockStars === 0,
      stationLv, stationBoost,
      roomLv: new Array(n).fill(0),
      roomStreamer: new Array(n).fill(null),
      roomAcc: new Array(n).fill(0),
      roomTimer: new Array(n).fill(0),
      roomDecor: new Array(n).fill(0),
      staff, upLv,
      fans: { queue: [], watch: [], shop: [], spawnT: 1.2, recepAcc: 0 },
      counters: { served: 0, sales: 0, left: 0 },
    };
  }

  function newState(nowMs) {
    nowMs = nowMs || Date.now();
    const zones = {};
    D.ZONES.forEach((z) => { zones[z.id] = newZoneState(z); });
    // Zone 1 starts with the first station open at level 1
    zones.z1.stationLv.z1s1 = 1;
    const today = dayKey(nowMs);
    return {
      v: 2,
      createdAt: nowMs, lastSeen: nowMs, playTime: 0,
      branch: 0,
      wallet: { coins: 50, cash: 0, gems: 50, parts: 10 },
      zones,
      streamers: { mochi: { lv: 1, shards: 0, loyalty: 0, gear: [0, 0, 0] } },
      gacha: { pulls: 0, sinceS: 0, sinceA: 0, freeFirstPull: true },
      quests: { idx: 0 },
      stats: { fansServed: 0, salesTotal: 0, stationSales: {}, stationLevelUps: 0, upgradesBought: 0, pulls: 0, roomCollects: 0, boostsBought: 0, questsClaimed: 0, merges: 0, decorInstalled: 0 },
      piggy: { gems: 0 },
      merge: { grid: new Array(D.MERGE.cols * D.MERGE.rows).fill(null), charges: D.MERGE.genMaxCharges, genRech: 0, uid: 1 },
      spin: { free: 3, rechT: 0 },
      shop: { lastAd: 0 },
      booster: { until: 0 },
      passClaimed: {},
      passClaimedVip: {},
      offers: { starterBought: false, starterUntil: 0, vipPass: false, x2FreeLeft: D.SHOP.x2Ad.freeStarter },
      iap: { totalUsd: 0, log: [], doubled: {} },
      legacy: { pts: 0, lv: { income: 0, offline: 0, merge: 0, fans: 0 } },
      daily: { day: '', lastClaim: '', streak: 0, progress: { serve: 0, levels: 0, collects: 0, merges: 0 }, claimed: {} },
      ftue: { step: 0, done: false },
      flash: { nextAt: nowMs + D.SHOP.flash.firstDelayMs, until: 0 },
      flags: { daily: '', adDay: '', adCount: 0, adX2At: 0, vipDay: '', vipCount: 0, sponsorDay: '', sponsorCount: 0 },
      pendingOffline: null,
      settings: { sound: true },
      lifetime: { coins: 0, cash: 0, gemsSpent: 0, partsSpent: 0, pullsTotal: 0 },
    };
  }

  function dayKey(ms) {
    const d = new Date(ms);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  let S = null; // active state
  let _now = 0; // current wall clock ms (set by tick / init)
  let fanSeq = 0; // running uid for fans (used by the animated world view)
  let mergeSel = -1; // selected merge-table cell (UI state, not persisted)

  function init(state, nowMs) {
    S = state || newState(nowMs);
    _now = nowMs || Date.now();
    fanSeq = 0;
    mergeSel = -1;
    ensureState(S);
    return S;
  }
  function getState() { return S; }
  function nowMs() { return _now || Date.now(); }
  function nowSec() { return nowMs() / 1000; }

  // Defensive: fill missing fields after loading an old save
  function ensureState(s) {
    const fresh = newState(s.createdAt || Date.now());
    for (const k of Object.keys(fresh)) if (s[k] === undefined) s[k] = fresh[k];
    for (const k of Object.keys(fresh.wallet)) if (s.wallet[k] === undefined) s.wallet[k] = 0;
    for (const k of ['sound']) if (s.settings[k] === undefined) s.settings[k] = fresh.settings[k];
    if (s.gacha && s.gacha.freeFirstPull === undefined) s.gacha.freeFirstPull = (s.gacha.pulls || 0) === 0;
    if (!s.offers || typeof s.offers !== 'object') s.offers = {};
    ['starterBought', 'starterUntil', 'vipPass', 'x2FreeLeft'].forEach((k) => { if (s.offers[k] === undefined) s.offers[k] = fresh.offers[k]; });
    if (!s.passClaimed) s.passClaimed = {};
    if (!s.passClaimedVip) s.passClaimedVip = {};
    if (!s.iap || typeof s.iap !== 'object') s.iap = { totalUsd: 0, log: [], doubled: {} };
    if (!s.iap.log) s.iap.log = [];
    if (!s.iap.doubled) s.iap.doubled = {};
    if (s.iap.totalUsd === undefined) s.iap.totalUsd = 0;
    if (!s.legacy || typeof s.legacy !== 'object') s.legacy = { pts: 0, lv: {} };
    if (!s.legacy.lv) s.legacy.lv = {};
    D.LEGACY.upgrades.forEach((u) => {
      if (s.legacy.lv[u.key] === undefined) s.legacy.lv[u.key] = 0;
      s.legacy.lv[u.key] = Math.max(0, Math.min(u.max, s.legacy.lv[u.key] | 0));
    });
    if (s.legacy.pts === undefined) s.legacy.pts = 0;
    if (!s.daily || typeof s.daily !== 'object') s.daily = { day: '', streak: 0, progress: {}, claimed: {} };
    if (!s.daily.progress) s.daily.progress = {};
    D.DAILY.quests.forEach((q) => { if (s.daily.progress[q.id] === undefined) s.daily.progress[q.id] = 0; });
    if (!s.daily.claimed) s.daily.claimed = {};
    if (s.daily.streak === undefined) s.daily.streak = 0;
    if (s.daily.lastClaim === undefined) s.daily.lastClaim = s.flags.daily || '';
    ['adDay', 'adCount', 'adX2At', 'vipDay', 'vipCount', 'sponsorDay', 'sponsorCount'].forEach((k) => { if (s.flags[k] === undefined) s.flags[k] = fresh.flags[k]; });
    if (!s.flash || typeof s.flash !== 'object') s.flash = fresh.flash;
    if (s.flash.nextAt === undefined) s.flash.nextAt = 0;
    if (s.flash.until === undefined) s.flash.until = 0;
    if (!s.ftue) {
      const progressed = (s.zones && s.zones.z1 && ((s.zones.z1.stationLv && s.zones.z1.stationLv.z1s1 > 1) || (s.zones.z1.roomLv && s.zones.z1.roomLv[0] > 0)));
      s.ftue = { step: progressed ? 5 : 0, done: !!progressed };
    }
    D.ZONES.forEach((def) => {
      if (!s.zones[def.id]) s.zones[def.id] = newZoneState(def);
      const z = s.zones[def.id], fz = newZoneState(def);
      for (const k of Object.keys(fz)) if (z[k] === undefined) z[k] = fz[k];
      def.stations.forEach((st) => {
        if (z.stationLv[st.id] === undefined) z.stationLv[st.id] = 0;
        if (z.stationBoost[st.id] === undefined) z.stationBoost[st.id] = 0;
      });
      for (const k of Object.keys(fz.staff)) if (z.staff[k] === undefined) z.staff[k] = fz.staff[k];
      for (const k of Object.keys(fz.upLv)) if (z.upLv[k] === undefined) z.upLv[k] = fz.upLv[k];
      for (const k of Object.keys(fz.fans)) if (z.fans[k] === undefined) z.fans[k] = fz.fans[k];
      // assign stable uids to existing fans (for the animated world)
      ['queue', 'watch', 'shop'].forEach((arrName) => {
        z.fans[arrName].forEach((fan) => {
          if (!fan.uid) { fan.uid = ++fanSeq; }
          if (fan.uid > fanSeq) fanSeq = fan.uid;
        });
      });
      for (const k of Object.keys(fz.counters)) if (z.counters[k] === undefined) z.counters[k] = 0;
      if (!Array.isArray(z.roomDecor)) z.roomDecor = [];
      while (z.roomLv.length < fz.roomLv.length) { z.roomLv.push(0); z.roomStreamer.push(null); z.roomAcc.push(0); z.roomTimer.push(0); z.roomDecor.push(0); }
      while (z.roomDecor.length < fz.roomDecor.length) z.roomDecor.push(0);
      for (let i = 0; i < z.roomDecor.length; i++) {
        const d = z.roomDecor[i] | 0;
        z.roomDecor[i] = Math.max(0, Math.min(D.MERGE.decorMax, d));
      }
    });
    // merge table (Bàn ghép thiết bị)
    if (!s.merge || typeof s.merge !== 'object') s.merge = { grid: [], charges: D.MERGE.genMaxCharges, genRech: 0, uid: 1 };
    if (!Array.isArray(s.merge.grid)) s.merge.grid = [];
    const cells = D.MERGE.cols * D.MERGE.rows;
    if (s.merge.grid.length !== cells) s.merge.grid = new Array(cells).fill(null);
    for (let i = 0; i < cells; i++) {
      const it = s.merge.grid[i];
      if (it && (typeof it !== 'object' || !(it.lv >= 1))) s.merge.grid[i] = null;
      else if (it) { it.lv = Math.min(D.MERGE.chain.length, it.lv | 0); if (!it.uid) it.uid = ++s.merge.uid; }
    }
    if (s.merge.charges === undefined) s.merge.charges = D.MERGE.genMaxCharges;
    s.merge.charges = Math.max(0, Math.min(D.MERGE.genMaxCharges, s.merge.charges | 0));
    if (s.merge.genRech === undefined) s.merge.genRech = 0;
    if (s.merge.uid === undefined) s.merge.uid = 1;
    Object.keys(s.streamers).forEach((id) => {
      const st = s.streamers[id];
      if (!st.gear) st.gear = [0, 0, 0];
      while (st.gear.length < 3) st.gear.push(0);
      if (st.shards === undefined) st.shards = 0;
      if (st.loyalty === undefined) st.loyalty = 0;
      if (st.lv === undefined) st.lv = 1;
    });
  }

  /* ---------- multipliers & basic queries ---------- */
  function prestigeMult() { return Math.pow(D.PRESTIGE.mult, S.branch); }
  function boosterActive() { return S.booster.until > nowMs(); }
  function legacyLv(key) { return (S.legacy && S.legacy.lv && S.legacy.lv[key]) || 0; }
  function legacyIncomeMult() { return 1 + 0.10 * legacyLv('income'); }
  function globalMult() { return prestigeMult() * (boosterActive() ? 2 : 1) * legacyIncomeMult(); }
  function zoneMultLv(zid) { return S.zones[zid].upLv.zoneMult || 0; }
  // "Bộ sưu tập hoàn hảo": every room of the zone is open and has 5★ decoration
  function decorSetDone(zid) {
    const zd = ZONE_BY_ID[zid], zs = S.zones[zid];
    if (!zd || !zs || !zs.unlocked) return false;
    let any = false;
    for (let i = 0; i < zd.rooms.length; i++) {
      if (zs.roomLv[i] <= 0) return false;
      any = true;
      if (((zs.roomDecor && zs.roomDecor[i]) || 0) < D.MERGE.decorMax) return false;
    }
    return any;
  }
  function zoneMult(zid) { return Math.pow(1.25, zoneMultLv(zid)) * (decorSetDone(zid) ? 1 + D.MERGE.setBonus : 1); }

  function totalStars() {
    let n = 0;
    D.ZONES.forEach((z) => z.stations.forEach((st) => {
      const lv = S.zones[z.id].stationLv[st.id] || 0;
      n += Math.min(5, Math.floor(lv / D.STATION_STAGE_STEP));
    }));
    // fully decorated rooms (5★ from the merge table) grant +1 global star each
    D.ZONES.forEach((z) => { n += fullDecorRooms(z.id); });
    return n;
  }
  function starsLabel() {
    const s = totalStars();
    return s + ' / ' + (D.ZONES.reduce((a, z) => a + z.stations.length, 0) * 5 + D.ZONES.reduce((a, z) => a + z.rooms.length, 0));
  }

  function cardLevelMult(lv) { return D.cardLevelMult(lv); }
  function loyaltyTier(loyalty) {
    let t = 0;
    for (let i = 0; i < D.LOYALTY_TIERS.length; i++) if (loyalty >= D.LOYALTY_TIERS[i].need) t = i;
    return t;
  }
  function ownedCount() { return Object.keys(S.streamers).length; }
  function assignedCount() {
    let n = 0;
    D.ZONES.forEach((z) => { S.zones[z.id].roomStreamer.forEach((id) => { if (id) n++; }); });
    return n;
  }
  function roomsUnlockedCount() {
    let n = 0;
    D.ZONES.forEach((z) => { S.zones[z.id].roomLv.forEach((lv) => { if (lv > 0) n++; }); });
    return n;
  }
  function maxGearLevel() {
    let m = 0;
    Object.values(S.streamers).forEach((st) => st.gear.forEach((g) => { if (g > m) m = g; }));
    return m;
  }
  function streamerZone(id) {
    for (const z of D.ZONES) {
      const zs = S.zones[z.id];
      for (let i = 0; i < z.rooms.length; i++) if (zs.roomStreamer[i] === id) return { zid: z.id, idx: i };
    }
    return null;
  }

  /* ---------- stations ---------- */
  function stationNextCost(st, lv) {
    if (lv >= D.STATION_MAX_LEVEL) return Infinity;
    if (lv === 0) return st.cost;
    stationLevelMult(1); // ensure tables are built
    return st.cost * 0.6 * STATION_COST_MULT[lv];
  }
  let STATION_LV_MULT = null;  // income multiplier per level (index = level 1..50)
  let STATION_COST_MULT = null; // cumulative cost multiplier for incrementing to level k (k>=1)
  function stationCostGrowthAt(k) {
    const g = D.STATION_COST_GROWTH;
    return k <= g.earlyTo ? g.early : k <= g.midTo ? g.mid : k <= g.lateTo ? g.late : g.end;
  }
  function stationLevelMult(lv) {
    if (!STATION_LV_MULT) {
      STATION_LV_MULT = [0, 1];
      STATION_COST_MULT = [0, 1];
      const g = D.STATION_INCOME_GROWTH;
      for (let k = 2; k <= D.STATION_MAX_LEVEL; k++) {
        const ri = k <= g.earlyTo ? g.early : k <= g.midTo ? g.mid : g.late;
        const stageHere = (k % D.STATION_STAGE_STEP === 0) ? D.STATION_STAGE_MULT : 1;
        STATION_LV_MULT[k] = STATION_LV_MULT[k - 1] * ri * stageHere;
        // cost to move (k-1)->k uses growth factor for target level k
        STATION_COST_MULT[k] = STATION_COST_MULT[k - 1] * stationCostGrowthAt(k);
      }
    }
    return STATION_LV_MULT[Math.max(1, Math.min(D.STATION_MAX_LEVEL, lv | 0))];
  }
  function stationIncomePerCycle(st, lv, boost, zid) {
    if (lv <= 0) return 0;
    return st.income * stationLevelMult(lv)
      * Math.pow(2, boost) * zoneMult(zid) * globalMult();
  }
  // Which stations get a staffed 2nd slot (first N slot-2 stations in zone order)
  function staffedSlot2(zid) {
    const zs = S.zones[zid], zd = ZONE_BY_ID[zid];
    const res = {};
    let left = zs.staff.staff;
    zd.stations.forEach((st) => {
      if ((zs.stationLv[st.id] || 0) >= D.STATION_STAGE_STEP) {
        if (left > 0) { res[st.id] = true; left--; } else res[st.id] = false;
      }
    });
    return res;
  }
  function stationSlotMult(zid, sid, staffedMap) {
    const lv = S.zones[zid].stationLv[sid] || 0;
    if (lv < D.STATION_STAGE_STEP) return 1;
    const map = staffedMap || staffedSlot2(zid);
    return 1 + (map[sid] ? 1 : D.SLOT2_UNSTAFFED);
  }
  function stationOutputPerSec(zid, sid, staffedMap) {
    const zs = S.zones[zid], info = STATION_BY_ID[sid], st = info.def;
    const lv = zs.stationLv[sid] || 0;
    if (lv <= 0) return 0;
    const boost = zs.stationBoost[sid] || 0;
    return stationIncomePerCycle(st, lv, boost, zid) * stationSlotMult(zid, sid, staffedMap) / st.cycle;
  }
  function stationBoostCost(zid, sid) {
    const zs = S.zones[zid], st = STATION_BY_ID[sid].def;
    const b = zs.stationBoost[sid] || 0;
    if (b >= D.STATION_BOOST_COSTS.length) return Infinity;
    return st.cost * D.STATION_BOOST_COSTS[b];
  }
  function unlockedStations(zid) {
    const zs = S.zones[zid], zd = ZONE_BY_ID[zid];
    return zd.stations.filter((st) => (zs.stationLv[st.id] || 0) > 0);
  }

  /* ---------- rooms ---------- */
  function roomUnlockInfo(zid, idx) { const r = ZONE_BY_ID[zid].rooms[idx]; return { stars: r.stars, cost: r.cost, wallet: ZONE_BY_ID[zid].wallet }; }
  function roomDecor(zid, idx) { const zs = S.zones[zid]; return (zs && zs.roomDecor && zs.roomDecor[idx]) || 0; }
  function decorMult(zid, idx) { return 1 + D.MERGE.decorPerStar * roomDecor(zid, idx); }
  function fullDecorRooms(zid) {
    const zs = S.zones[zid], z = ZONE_BY_ID[zid];
    let n = 0;
    for (let i = 0; i < z.rooms.length; i++) if (zs.roomLv[i] > 0 && roomDecor(zid, i) >= D.MERGE.decorMax) n++;
    return n;
  }
  function roomIncome(zid, idx) {
    const zs = S.zones[zid], zd = ZONE_BY_ID[zid], r = zd.rooms[idx];
    const sid = zs.roomStreamer[idx]; const rlv = zs.roomLv[idx];
    if (!sid || rlv <= 0) return 0;
    const st = S.streamers[sid]; const def = STREAMER_BY_ID[sid];
    if (!st || !def) return 0;
    const tier = loyaltyTier(st.loyalty);
    const mult = cardLevelMult(st.lv) * (1 + D.LOYALTY_BONUS_PER_TIER * tier)
      * (1 + D.GEAR[0].per * st.gear[0]) * (1 + D.GEAR[1].per * st.gear[1]);
    return def.base * mult * D.ROOM_MULT[rlv - 1] * zd.roomScale * zoneMult(zid) * globalMult() * decorMult(zid, idx);
  }
  function roomCycle(zid, idx) {
    const lv = S.zones[zid].roomLv[idx];
    return lv > 0 ? D.ROOM_CYCLE[lv - 1] : D.ROOM_CYCLE[0];
  }
  function roomRatePerSec(zid, idx) {
    return roomIncome(zid, idx) / roomCycle(zid, idx);
  }
  function roomUpgradeCost(zid, idx) {
    const zs = S.zones[zid], r = ZONE_BY_ID[zid].rooms[idx], lv = zs.roomLv[idx];
    if (lv <= 0 || lv >= D.ROOM_MAX_LEVEL) return Infinity;
    return r.upBase * D.ROOM_UP_MULT[lv - 1];
  }
  function roomAutoCollect(zid, idx) {
    const zs = S.zones[zid], sid = zs.roomStreamer[idx];
    if (!sid) return false;
    return S.streamers[sid].gear[0] >= S.streamers[sid].lv;
  }
  function roomTipMult(zid, idx) {
    const zs = S.zones[zid], zd = ZONE_BY_ID[zid];
    const sid = zs.roomStreamer[idx];
    const cam = sid ? S.streamers[sid].gear[2] : 0;
    return (1 + 0.15 * (zs.staff.runner - 1)) * (1 + D.GEAR[2].per * cam);
  }

  /* ---------- rates ---------- */
  function rates() {
    const out = { coins: 0, cash: 0, coinsStations: 0, cashStations: 0, coinsRooms: 0, cashRooms: 0 };
    D.ZONES.forEach((zd) => {
      const zs = S.zones[zd.id];
      if (!zs.unlocked) return;
      const smap = staffedSlot2(zd.id);
      let stSum = 0;
      zd.stations.forEach((st) => { stSum += stationOutputPerSec(zd.id, st.id, smap); });
      let rmSum = 0;
      zd.rooms.forEach((r, i) => { if (zs.roomLv[i] > 0 && zs.roomStreamer[i]) rmSum += roomRatePerSec(zd.id, i); });
      const w = zd.wallet;
      out[w + 'Stations'] += stSum; out[w + 'Rooms'] += rmSum; out[w] += stSum + rmSum;
    });
    return out;
  }
  function perMin(wallet) { return rates()[wallet] * 60; }
  // income per second produced by one zone (stations + stream rooms, in that zone's wallet)
  function zoneRate(zid) {
    const zd = ZONE_BY_ID[zid], zs = S.zones[zid];
    if (!zs.unlocked) return 0;
    const smap = staffedSlot2(zid);
    let sum = 0;
    zd.stations.forEach((st) => { sum += stationOutputPerSec(zid, st.id, smap); });
    zd.rooms.forEach((r, i) => { if (zs.roomLv[i] > 0 && zs.roomStreamer[i]) sum += roomRatePerSec(zid, i); });
    return sum;
  }

  /* ---------- wallet ---------- */
  function canAfford(wallet, amount) { return S.wallet[wallet] >= amount; }
  function spend(wallet, amount) {
    if (S.wallet[wallet] + 1e-9 < amount) return false;
    S.wallet[wallet] -= amount;
    if (S.wallet[wallet] < 0) S.wallet[wallet] = 0;
    if (wallet === 'gems') S.lifetime.gemsSpent += amount;
    else if (wallet === 'parts') S.lifetime.partsSpent = (S.lifetime.partsSpent || 0) + amount;
    return true;
  }
  function earn(wallet, amount) {
    if (!(amount > 0)) return;
    S.wallet[wallet] += amount;
    if (S.lifetime[wallet] !== undefined) S.lifetime[wallet] += amount;
  }
  function piggyAdd(n) { S.piggy.gems = Math.min(D.PIGGY_CAP, S.piggy.gems + n); }

  /* ---------- actions: stations ---------- */
  function buyStationLevel(zid, sid) {
    const zs = S.zones[zid], zd = ZONE_BY_ID[zid], info = STATION_BY_ID[sid];
    const lv = zs.stationLv[sid] || 0;
    if (lv >= D.STATION_MAX_LEVEL) return { ok: false, reason: 'max' };
    const cost = stationNextCost(info.def, lv);
    if (!spend(zd.wallet, cost)) return { ok: false, reason: 'poor', cost };
    zs.stationLv[sid] = lv + 1;
    S.stats.stationLevelUps++;
    dailyAdd('levels', 1);
    piggyAdd(1);
    const newLv = lv + 1;
    let starGain = 0;
    if (newLv % D.STATION_STAGE_STEP === 0) { starGain = 1; piggyAdd(3); }
    return { ok: true, lv: newLv, cost, starGain, slot2: newLv === 10, name: info.def.name };
  }
  function buyStationBoost(zid, sid) {
    const zs = S.zones[zid], zd = ZONE_BY_ID[zid];
    const cost = stationBoostCost(zid, sid);
    if (!isFinite(cost)) return { ok: false, reason: 'max' };
    if (!spend(zd.wallet, cost)) return { ok: false, reason: 'poor', cost };
    zs.stationBoost[sid] = (zs.stationBoost[sid] || 0) + 1;
    S.stats.boostsBought++;
    return { ok: true, boost: zs.stationBoost[sid], cost };
  }

  /* ---------- actions: rooms ---------- */
  function unlockRoom(zid, idx) {
    const zd = ZONE_BY_ID[zid], zs = S.zones[zid], r = zd.rooms[idx];
    if (!zs.unlocked) return { ok: false, reason: 'zone' };
    if (zs.roomLv[idx] > 0) return { ok: false, reason: 'open' };
    if (totalStars() < r.stars) return { ok: false, reason: 'stars', need: r.stars };
    if (!spend(zd.wallet, r.cost)) return { ok: false, reason: 'poor', cost: r.cost };
    zs.roomLv[idx] = 1; zs.roomTimer[idx] = 0; zs.roomAcc[idx] = 0;
    piggyAdd(2);
    return { ok: true, name: r.name };
  }
  function upgradeRoom(zid, idx) {
    const zd = ZONE_BY_ID[zid], zs = S.zones[zid], lv = zs.roomLv[idx];
    if (lv <= 0 || lv >= D.ROOM_MAX_LEVEL) return { ok: false, reason: 'max' };
    const cost = roomUpgradeCost(zid, idx);
    if (!spend(zd.wallet, cost)) return { ok: false, reason: 'poor', cost };
    zs.roomLv[idx] = lv + 1;
    S.stats.upgradesBought++;
    piggyAdd(2);
    return { ok: true, lv: lv + 1, cost };
  }
  function assignStreamer(zid, idx, streamerId) {
    const zs = S.zones[zid];
    if (zs.roomLv[idx] <= 0) return { ok: false, reason: 'locked' };
    if (streamerId && !S.streamers[streamerId]) return { ok: false, reason: 'notowned' };
    // unassign previous
    const prev = zs.roomStreamer[idx];
    if (prev) {
      // auto-collect pending income before removing
      if (zs.roomAcc[idx] > 0) { earn(ZONE_BY_ID[zid].wallet, zs.roomAcc[idx]); zs.roomAcc[idx] = 0; }
      zs.roomTimer[idx] = 0;
    }
    if (streamerId) {
      const loc = streamerZone(streamerId);
      if (loc && !(loc.zid === zid && loc.idx === idx)) {
        // unassign from the other room
        const oz = S.zones[loc.zid], ozd = ZONE_BY_ID[loc.zid];
        if (oz.roomAcc[loc.idx] > 0) { earn(ozd.wallet, oz.roomAcc[loc.idx]); oz.roomAcc[loc.idx] = 0; }
        oz.roomTimer[loc.idx] = 0; oz.roomStreamer[loc.idx] = null;
      }
    }
    zs.roomStreamer[idx] = streamerId || null;
    if (!streamerId) { zs.roomTimer[idx] = 0; zs.roomAcc[idx] = 0; }
    else if (!prev) { zs.roomTimer[idx] = 0; }
    return { ok: true };
  }
  function collectRoom(zid, idx) {
    const zs = S.zones[zid];
    if (zs.roomLv[idx] <= 0 || !zs.roomStreamer[idx]) return 0;
    const amt = zs.roomAcc[idx];
    if (amt <= 0) return 0;
    earn(ZONE_BY_ID[zid].wallet, amt);
    zs.roomAcc[idx] = 0; zs.roomTimer[idx] = 0;
    S.stats.roomCollects++;
    dailyAdd('collects', 1);
    return amt;
  }
  function collectAll() {
    let coins = 0, cash = 0, n = 0;
    D.ZONES.forEach((zd) => zd.rooms.forEach((r, i) => {
      const zs = S.zones[zd.id];
      if (zs.roomLv[i] > 0 && zs.roomStreamer[i] && zs.roomAcc[i] > 0) {
        const amt = collectRoom(zd.id, i);
        if (zd.wallet === 'coins') coins += amt; else cash += amt;
        n++;
      }
    }));
    return { coins, cash, n };
  }

  /* ---------- merge table (Bàn ghép thiết bị) ---------- */
  // legacy "Xưởng thiết bị": -15% cooldown per level, never below 2 s
  function mergeCooldownSec() { return Math.max(2, D.MERGE.genCooldown * (1 - 0.15 * legacyLv('merge'))); }
  function mergeGenInfo() {
    const M = D.MERGE, ms = S.merge, cd = mergeCooldownSec();
    let free = 0; for (let i = 0; i < ms.grid.length; i++) if (!ms.grid[i]) free++;
    return {
      charges: ms.charges, max: M.genMaxCharges, rech: ms.genRech || 0, cooldown: cd, free,
      nextIn: ms.charges >= M.genMaxCharges ? 0 : Math.max(0, cd - (ms.genRech || 0)),
      refill: M.refill,
    };
  }
  // gem sink: instantly refill crate charges
  function refillCrates() {
    const ms = S.merge, M = D.MERGE;
    if (ms.charges >= M.genMaxCharges) return { ok: false, reason: 'full' };
    if (!spend('gems', M.refill.gems)) return { ok: false, reason: 'poor', cost: M.refill.gems };
    const before = ms.charges;
    ms.charges = Math.min(M.genMaxCharges, ms.charges + M.refill.charges);
    ms.genRech = 0;
    return { ok: true, added: ms.charges - before, charges: ms.charges, cost: M.refill.gems };
  }
  function getMergeSel() { return mergeSel; }
  function mergeGen() {
    const ms = S.merge, M = D.MERGE;
    if (ms.charges < 1) return { ok: false, reason: 'charge', wait: Math.max(0, M.genCooldown - (ms.genRech || 0)) };
    // place into the bottom-most, left-most free cell
    let idx = -1;
    for (let r = M.rows - 1; r >= 0 && idx < 0; r--) {
      for (let c = 0; c < M.cols; c++) { const k = r * M.cols + c; if (!ms.grid[k]) { idx = k; break; } }
    }
    if (idx < 0) return { ok: false, reason: 'full' };
    ms.grid[idx] = { lv: 1, uid: ++ms.uid };
    ms.charges--;
    return { ok: true, idx, item: ms.grid[idx] };
  }
  function mergeTap(k) {
    const ms = S.merge, M = D.MERGE, grid = ms.grid;
    if (!(k >= 0 && k < grid.length)) return { ok: false };
    const cur = grid[k];
    if (cur) {
      if (mergeSel === k) { mergeSel = -1; return { ok: true, action: 'deselect' }; }
      const selIt = mergeSel >= 0 ? grid[mergeSel] : null;
      if (selIt && selIt.lv === cur.lv) {
        if (cur.lv >= M.chain.length) return { ok: false, reason: 'maxlv', idx: k };
        const nlv = cur.lv + 1;
        grid[k] = { lv: nlv, uid: ++ms.uid };
        grid[mergeSel] = null;
        mergeSel = -1;
        S.stats.merges = (S.stats.merges || 0) + 1;
        dailyAdd('merges', 1);
        return { ok: true, action: 'merge', idx: k, lv: nlv, item: grid[k] };
      }
      mergeSel = k;
      return { ok: true, action: 'select', idx: k };
    }
    if (mergeSel >= 0 && grid[mergeSel]) {
      grid[k] = grid[mergeSel]; grid[mergeSel] = null; mergeSel = k;
      return { ok: true, action: 'move', idx: k };
    }
    mergeSel = -1;
    return { ok: true, action: 'clear' };
  }
  function mergeRoomTarget(zid) {
    const zd = ZONE_BY_ID[zid], zs = S.zones[zid];
    if (!zd || !zs || !zs.unlocked) return -1;
    // finish one room at a time (highest decor below max) so a 5★ room — and its +1 global
    // star — is reached every 5 kits; ties go to the lowest room index
    let best = -1, bestD = -1;
    for (let i = 0; i < zd.rooms.length; i++) {
      if (zs.roomLv[i] <= 0) continue;
      const d = (zs.roomDecor && zs.roomDecor[i]) || 0;
      if (d < D.MERGE.decorMax && d > bestD) { best = i; bestD = d; }
    }
    return best;
  }
  function mergeInstall(zid) {
    const ms = S.merge, M = D.MERGE, k = mergeSel;
    if (k < 0 || !ms.grid[k]) return { ok: false, reason: 'nosel' };
    const it = ms.grid[k];
    if (it.lv < M.chain.length) return { ok: false, reason: 'notmax', lv: it.lv };
    const zd = ZONE_BY_ID[zid], zs = S.zones[zid];
    if (!zd || !zs || !zs.unlocked) return { ok: false, reason: 'zone' };
    const openRooms = zd.rooms.filter((r, i) => zs.roomLv[i] > 0).length;
    if (openRooms === 0) return { ok: false, reason: 'needroom' };
    const idx = mergeRoomTarget(zid);
    if (idx < 0) return { ok: false, reason: 'full' };
    const before = (zs.roomDecor && zs.roomDecor[idx]) || 0;
    if (!zs.roomDecor) zs.roomDecor = new Array(zd.rooms.length).fill(0);
    zs.roomDecor[idx] = before + 1;
    ms.grid[k] = null; mergeSel = -1;
    S.stats.decorInstalled = (S.stats.decorInstalled || 0) + 1;
    piggyAdd(2);
    return { ok: true, idx, roomName: zd.rooms[idx].name, decor: zs.roomDecor[idx], starGain: zs.roomDecor[idx] >= M.decorMax, mult: decorMult(zid, idx), wallet: zd.wallet };
  }
  function mergeDiscard() {
    const ms = S.merge, k = mergeSel;
    if (k < 0 || !ms.grid[k]) return { ok: false, reason: 'nosel' };
    ms.grid[k] = null; mergeSel = -1;
    return { ok: true };
  }

  /* ---------- actions: staff / zone upgrades ---------- */
  function upgradeInfo(zid, key) {
    const zd = ZONE_BY_ID[zid], zs = S.zones[zid];
    const def = zd.upgrades.find((u) => u.key === key);
    const isStaff = (key === 'recep' || key === 'staff' || key === 'runner');
    const cur = isStaff ? zs.staff[key] : zs.upLv[key];
    const idx = cur - def.start;
    const maxed = cur >= def.max;
    return { def, cur, maxed, next: maxed ? Infinity : def.costs[idx], wallet: zd.wallet, level: idx + 1 };
  }
  function buyUpgrade(zid, key) {
    const inf = upgradeInfo(zid, key);
    if (inf.maxed) return { ok: false, reason: 'max' };
    if (!spend(inf.wallet, inf.next)) return { ok: false, reason: 'poor', cost: inf.next };
    const zs = S.zones[zid];
    if (key === 'recep' || key === 'staff' || key === 'runner') zs.staff[key]++; else zs.upLv[key]++;
    S.stats.upgradesBought++;
    piggyAdd(2);
    return { ok: true, cur: inf.cur + 1, cost: inf.next, name: inf.def.name };
  }
  function unlockZone(zid) {
    const zd = ZONE_BY_ID[zid], zs = S.zones[zid];
    if (zs.unlocked) return { ok: false, reason: 'open' };
    if (totalStars() < zd.unlockStars) return { ok: false, reason: 'stars', need: zd.unlockStars };
    zs.unlocked = true;
    // free first station + first room
    const first = zd.stations[0];
    if ((zs.stationLv[first.id] || 0) === 0) zs.stationLv[first.id] = 1;
    if (zd.rooms[0].cost === 0 && zs.roomLv[0] === 0) zs.roomLv[0] = 1;
    // welcome grant so the new zone can start
    earn(zd.wallet, zd.id === 'z3' ? 60 : 25);
    return { ok: true, name: zd.name };
  }

  /* ---------- actions: streamers ---------- */
  function cardLevelReq(lv) { return lv >= D.CARD_MAX_LEVEL ? null : D.CARD_LEVEL_REQ[lv - 1]; }
  function levelUpStreamer(id) {
    const st = S.streamers[id];
    if (!st) return { ok: false, reason: 'notowned' };
    const req = cardLevelReq(st.lv);
    if (!req) return { ok: false, reason: 'max' };
    if (st.shards < req.shards) return { ok: false, reason: 'shards', need: req.shards };
    if (S.wallet.gems < req.gems) return { ok: false, reason: 'gems', need: req.gems };
    st.shards -= req.shards; spend('gems', req.gems);
    st.lv++;
    S.stats.upgradesBought++;
    return { ok: true, lv: st.lv, gradeUp: !!req.gradeUp };
  }
  function gearUp(id, gi) {
    const st = S.streamers[id];
    const lv = st.gear[gi];
    if (lv >= D.GEAR_MAX_LEVEL) return { ok: false, reason: 'max' };
    const cost = D.GEAR_PART_COST[lv];
    if (!spend('parts', cost)) return { ok: false, reason: 'parts', cost };
    st.gear[gi]++;
    S.stats.upgradesBought++;
    return { ok: true, lv: st.gear[gi], cost };
  }
  function giveGift(id, giftIdx) {
    const st = S.streamers[id], gift = D.GIFTS[giftIdx];
    if (!st || !gift) return { ok: false };
    if (!spend('gems', gift.price)) return { ok: false, reason: 'gems', cost: gift.price };
    const before = loyaltyTier(st.loyalty);
    st.loyalty += gift.add;
    const after = loyaltyTier(st.loyalty);
    const tierUps = [];
    for (let t = before + 1; t <= after; t++) {
      const rw = D.LOYALTY_TIERS[t].reward;
      if (rw) { grantReward(rw); tierUps.push({ tier: t, name: D.LOYALTY_TIERS[t].name, reward: rw }); }
    }
    return { ok: true, loyalty: st.loyalty, tier: after, tierUps, add: gift.add };
  }

  /* ---------- gacha ---------- */
  function rollRarity() {
    const g = S.gacha;
    let r;
    if (g.sinceS + 1 >= D.GACHA.pityS) r = 'S';
    else {
      const roll = Math.random() * 100; let acc = 0;
      r = 'C';
      for (const k of ['C', 'B', 'A', 'S']) { acc += D.GACHA.rates[k]; if (roll < acc) { r = k; break; } }
      if ((r === 'C' || r === 'B') && g.sinceA + 1 >= D.GACHA.pityA) r = 'A';
    }
    if (r === 'S') { g.sinceS = 0; g.sinceA = 0; }
    else { g.sinceS++; if (r === 'A') g.sinceA = 0; else g.sinceA++; }
    return r;
  }
  function rollOne(forceRarity) {
    const rarity = forceRarity || rollRarity();
    // forced rolls (free first pull, starter pack) also refresh the matching pity counters
    if (forceRarity) {
      if (rarity === 'S') { S.gacha.sinceS = 0; S.gacha.sinceA = 0; }
      else if (rarity === 'A') { S.gacha.sinceA = 0; }
    }
    const pool = D.STREAMERS.filter((s) => s.rarity === rarity);
    const def = pool[Math.floor(Math.random() * pool.length)];
    let res;
    if (S.streamers[def.id]) {
      const sh = D.RARITY[rarity].dupe;
      S.streamers[def.id].shards += sh;
      res = { id: def.id, rarity, isNew: false, shards: sh };
    } else {
      S.streamers[def.id] = { lv: 1, shards: 0, loyalty: 0, gear: [0, 0, 0] };
      res = { id: def.id, rarity, isNew: true, shards: 0 };
    }
    S.gacha.pulls++; S.stats.pulls++; S.lifetime.pullsTotal++;
    return res;
  }
  function pull(count) {
    if (count !== 1 && count !== 10) return { ok: false, reason: 'count' };
    // First x1 recruitment is FREE and guaranteed B-rank (FTUE scripted excitement!)
    if (count === 1 && S.gacha.freeFirstPull) {
      S.gacha.freeFirstPull = false;
      const results = [rollOne('B')];
      return { ok: true, cost: 0, free: true, results };
    }
    const cost = count === 10 ? D.GACHA.cost10 : D.GACHA.cost1 * count;
    if (!spend('gems', cost)) return { ok: false, reason: 'gems', cost };
    const results = [];
    for (let i = 0; i < count; i++) results.push(rollOne());
    // early-game mercy: while the roster has fewer than 3 streamers, a paid ×1 pull never rolls a duplicate
    if (count === 1 && ownedCount() < 3 && ownedCount() < D.STREAMERS.length && results[0] && !results[0].isNew) {
      const unowned = D.STREAMERS.filter((d) => !S.streamers[d.id]);
      if (unowned.length) {
        const st = S.streamers[results[0].id];
        if (st) st.shards = Math.max(0, st.shards - results[0].shards);
        const pick = unowned[Math.floor(Math.random() * unowned.length)];
        S.streamers[pick.id] = { lv: 1, shards: 0, loyalty: 0, gear: [0, 0, 0] };
        results[0] = { id: pick.id, rarity: pick.rarity, isNew: true, shards: 0, guaranteedNew: true };
      }
    }
    // "new card guarantee": a ×10 pull always yields at least one NEW streamer while the collection is incomplete
    if (count === 10 && ownedCount() < D.STREAMERS.length && !results.some((r) => r.isNew)) {
      const unowned = D.STREAMERS.filter((d) => !S.streamers[d.id]);
      if (unowned.length) {
        const pick = unowned[Math.floor(Math.random() * unowned.length)];
        const last = results[results.length - 1];
        if (last && !last.isNew) {
          const st = S.streamers[last.id];
          if (st) st.shards = Math.max(0, st.shards - last.shards);
        }
        S.streamers[pick.id] = { lv: 1, shards: 0, loyalty: 0, gear: [0, 0, 0] };
        results[results.length - 1] = { id: pick.id, rarity: pick.rarity, isNew: true, shards: 0, guaranteedNew: true };
      }
    }
    return { ok: true, cost, results };
  }

  /* ---------- rewards / quests ---------- */
  function grantReward(rw) {
    if (!rw) return;
    if (rw.coins) earn('coins', rw.coins);
    if (rw.cash) earn('cash', rw.cash);
    if (rw.gems) earn('gems', rw.gems);
    if (rw.parts) earn('parts', rw.parts);
  }
  function currentQuest() {
    return S.quests.idx < D.QUESTS.length ? D.QUESTS[S.quests.idx] : null;
  }
  function questProgress(q) {
    if (!q) return { cur: 0, target: 1, done: true };
    let cur = 0;
    switch (q.type) {
      case 'serve': cur = S.stats.fansServed; break;
      case 'stationLevel': cur = S.zones[q.zone].stationLv[q.station] || 0; break;
      case 'upgrades': cur = S.stats.upgradesBought; break;
      case 'sellAny': cur = S.stats.salesTotal; break;
      case 'sellStation': cur = S.stats.stationSales[q.station] || 0; break;
      case 'owned': cur = ownedCount(); break;
      case 'stars': cur = totalStars(); break;
      case 'assigned': cur = assignedCount(); break;
      case 'roomCollects': cur = S.stats.roomCollects; break;
      case 'roomsUnlocked': cur = roomsUnlockedCount(); break;
      case 'boosts': cur = S.stats.boostsBought; break;
      case 'zoneOpen': cur = S.zones[q.zone].unlocked ? 1 : 0; break;
      case 'gearLevel': cur = maxGearLevel(); break;
      default: cur = 0;
    }
    const target = q.type === 'zoneOpen' ? 1 : q.target;
    return { cur: Math.min(cur, target), target, done: cur >= target, raw: cur };
  }
  function claimQuest() {
    const q = currentQuest();
    if (!q) return { ok: false, reason: 'none' };
    const p = questProgress(q);
    if (!p.done) return { ok: false, reason: 'notdone' };
    grantReward(q.reward);
    S.quests.idx++;
    S.stats.questsClaimed++;
    return { ok: true, reward: q.reward, idx: S.quests.idx };
  }
  function questWord(q) {
    const s = String(q.text);
    if (s.indexOf('Sao') >= 0) return 'sao';
    if (s.indexOf('fan') >= 0) return 'fan';
    if (s.indexOf('lượt') >= 0) return 'lượt';
    if (s.indexOf('lần') >= 0) return 'lần';
    return '';
  }

  /* ---------- daily reset helpers (day-scoped counters, quests, streaks) ---------- */
  function dailyEnsure() {
    const now = nowMs();
    const key = dayKey(now);
    if (!S.daily) S.daily = { day: '', lastClaim: '', streak: 0, progress: {}, claimed: {} };
    if (S.daily.day !== key) {
      S.daily.day = key; S.daily.progress = { serve: 0, levels: 0, collects: 0, merges: 0 }; S.daily.claimed = {};
    }
    if (!S.daily.progress) S.daily.progress = { serve: 0, levels: 0, collects: 0, merges: 0 };
    if (!S.daily.claimed) S.daily.claimed = {};
    if (S.flags.adDay !== key) { S.flags.adDay = key; S.flags.adCount = 0; S.flags.adX2At = 0; }
    if (S.flags.vipDay !== key) { S.flags.vipDay = key; S.flags.vipCount = 0; }
    if (S.flags.sponsorDay !== key) { S.flags.sponsorDay = key; S.flags.sponsorCount = 0; }
  }
  function dailyAdd(id, n) { dailyEnsure(); S.daily.progress[id] = (S.daily.progress[id] || 0) + (n || 1); }

  /* ---------- shop / spin / daily ---------- */
  function sponsorLeftToday() { dailyEnsure(); return Math.max(0, D.SHOP.sponsorDailyLimit - (S.flags.sponsorCount || 0)); }
  function sponsorReady() { return sponsorLeftToday() > 0 && (nowSec() - S.shop.lastAd) >= D.SHOP.sponsorCooldown; }
  function sponsorTimeLeft() { return Math.max(0, D.SHOP.sponsorCooldown - (nowSec() - S.shop.lastAd)); }
  function doSponsor() {
    dailyEnsure();
    if (sponsorLeftToday() <= 0) return { ok: false, reason: 'limit', left: 0 };
    if ((nowSec() - S.shop.lastAd) < D.SHOP.sponsorCooldown) return { ok: false, reason: 'cooldown', left: sponsorTimeLeft() };
    S.shop.lastAd = nowSec();
    S.flags.sponsorCount = (S.flags.sponsorCount || 0) + 1;
    earn('gems', D.SHOP.sponsorGems);
    return { ok: true, gems: D.SHOP.sponsorGems, leftToday: sponsorLeftToday() };
  }
  function buyShopBooster(id) {
    const def = D.SHOP.boosters.find((b) => b.id === id);
    if (!def) return { ok: false };
    if (!spend('gems', def.gems)) return { ok: false, reason: 'gems', cost: def.gems };
    const r = rates();
    const coins = r.coins * def.seconds, cash = r.cash * def.seconds;
    earn('coins', coins); earn('cash', cash);
    return { ok: true, coins, cash, def };
  }
  // add booster seconds with a hard cap on stacked time (prevents infinite stacking)
  function addBoosterSec(sec) {
    const now = nowMs();
    const base = Math.max(S.booster.until || 0, now);
    const cap = now + D.SHOP.x2Ad.maxStackSec * 1000;
    const next = Math.min(cap, base + sec * 1000);
    const added = Math.max(0, Math.round((next - base) / 1000));
    S.booster.until = next;
    return added;
  }
  function buyX2() {
    if (boosterTimeLeft() >= D.SHOP.x2Ad.maxStackSec) return { ok: false, reason: 'cap' };
    if (!spend('gems', D.SHOP.x2.gems)) return { ok: false, reason: 'gems', cost: D.SHOP.x2.gems };
    const added = addBoosterSec(D.SHOP.x2.seconds);
    return { ok: true, seconds: added };
  }
  function buyShardPack() {
    if (ownedCount() === 0) return { ok: false, reason: 'none' };
    if (!spend('gems', D.SHOP.shardPack.gems)) return { ok: false, reason: 'gems', cost: D.SHOP.shardPack.gems };
    const ids = Object.keys(S.streamers);
    const id = ids[Math.floor(Math.random() * ids.length)];
    S.streamers[id].shards += D.SHOP.shardPack.parts;
    return { ok: true, id, shards: D.SHOP.shardPack.parts };
  }
  function buyPartsPack() {
    if (!spend('gems', D.SHOP.partsPack.gems)) return { ok: false, reason: 'gems', cost: D.SHOP.partsPack.gems };
    earn('parts', D.SHOP.partsPack.parts);
    return { ok: true, parts: D.SHOP.partsPack.parts };
  }
  function popPiggy() {
    if (S.piggy.gems < 30) return { ok: false, reason: 'low', cur: S.piggy.gems };
    const g = S.piggy.gems; S.piggy.gems = 0; earn('gems', g);
    return { ok: true, gems: g };
  }
  // 7-day check-in streak: rewards grow across the week and reset on day 7
  function dailyStreakInfo() {
    dailyEnsure();
    const now = nowMs();
    const key = dayKey(now), yKey = dayKey(now - 86400000);
    const claimedToday = S.daily.lastClaim === key;
    const nextStreak = claimedToday ? S.daily.streak : (S.daily.lastClaim === yKey ? S.daily.streak + 1 : 1);
    const cycle = D.DAILY.streakCycle;
    const dayIdx = ((claimedToday ? nextStreak : nextStreak) - 1 + cycle * 1000) % cycle;
    return {
      claimedToday, nextStreak, dayIdx: Math.max(0, Math.min(cycle - 1, dayIdx)), dayNo: Math.max(0, Math.min(cycle - 1, dayIdx)) + 1,
      gems: D.DAILY.streakGems[Math.max(0, Math.min(cycle - 1, dayIdx))], parts: D.DAILY.streakParts[Math.max(0, Math.min(cycle - 1, dayIdx))],
      cycle, weekBonus: Math.max(0, Math.min(cycle - 1, dayIdx)) === cycle - 1,
    };
  }
  function claimDaily() {
    dailyEnsure();
    const info = dailyStreakInfo();
    if (info.claimedToday) return { ok: false, reason: 'done' };
    const today = dayKey(nowMs());
    S.daily.lastClaim = today; S.flags.daily = today;
    S.daily.streak = info.nextStreak;
    earn('gems', info.gems); earn('parts', info.parts);
    return { ok: true, gems: info.gems, parts: info.parts, streak: info.nextStreak, dayNo: info.dayNo, weekBonus: info.weekBonus };
  }
  function dailyAvailable() { dailyEnsure(); return S.daily.lastClaim !== dayKey(nowMs()); }
  function dailyQuestInfo(q) {
    dailyEnsure();
    const cur = Math.min(q.target, S.daily.progress[q.id] || 0);
    return { q, cur, target: q.target, done: cur >= q.target, claimed: !!S.daily.claimed[q.id] };
  }
  function dailyQuestsReady() {
    let n = 0;
    D.DAILY.quests.forEach((q) => { const inf = dailyQuestInfo(q); if (inf.done && !inf.claimed) n++; });
    return n;
  }
  function claimDailyQuest(id) {
    const q = D.DAILY.quests.find((x) => x.id === id); if (!q) return { ok: false };
    const inf = dailyQuestInfo(q);
    if (inf.claimed) return { ok: false, reason: 'claimed' };
    if (!inf.done) return { ok: false, reason: 'notdone' };
    S.daily.claimed[id] = true;
    grantReward(q.reward);
    return { ok: true, quest: q, reward: q.reward };
  }

  function sectorReward(sec) {
    const r = rates();
    switch (sec.kind) {
      case 'rateCoins': return { coins: Math.max(20, r.coins * sec.mult) };
      case 'rateCash': return { cash: Math.max(5, r.cash * sec.mult) };
      case 'gems': return { gems: sec.amount };
      case 'parts': return { parts: sec.amount };
      case 'shards': {
        const ids = Object.keys(S.streamers);
        if (!ids.length) return { parts: 10 };
        const id = ids[Math.floor(Math.random() * ids.length)];
        S.streamers[id].shards += sec.amount;
        return { shards: sec.amount, shardId: id };
      }
      case 'boost': S.booster.until = Math.max(S.booster.until, nowMs()) + sec.seconds * 1000; return { boost: sec.seconds };
      default: return {};
    }
  }
  function spin(useFree) {
    if (useFree) {
      if (S.spin.free <= 0) return { ok: false, reason: 'free' };
      S.spin.free--;
    } else {
      if (!spend('gems', D.SPIN_EXTRA_COST)) return { ok: false, reason: 'gems', cost: D.SPIN_EXTRA_COST };
    }
    const total = D.SPIN_SECTORS.reduce((a, s) => a + s.weight, 0);
    let roll = Math.random() * total, idx = 0;
    for (let i = 0; i < D.SPIN_SECTORS.length; i++) { roll -= D.SPIN_SECTORS[i].weight; if (roll < 0) { idx = i; break; } }
    const sec = D.SPIN_SECTORS[idx];
    const reward = sectorReward(sec);
    return { ok: true, idx, sector: sec, reward };
  }

  /* ---------- prestige ---------- */
  function canPrestige() {
    return S.quests.idx >= D.QUESTS.length && totalStars() >= D.PRESTIGE.minStars;
  }
  function prestigeReq() {
    return { questsDone: S.quests.idx >= D.QUESTS.length, quests: S.quests.idx, questsTotal: D.QUESTS.length, stars: totalStars(), minStars: D.PRESTIGE.minStars };
  }
  function legacyGain(stars, questsDone) {
    return D.LEGACY.gainBase + Math.floor((stars || 0) / D.LEGACY.gainPerStars) + Math.floor((questsDone || 0) / 10);
  }
  function doPrestige() {
    if (!canPrestige()) return { ok: false, req: prestigeReq() };
    // legacy points are computed from the run that is being closed (stars + completed quests)
    const gain = legacyGain(totalStars(), S.quests.idx);
    // keep: wallet.gems, parts, streamers, gacha, lifetime, settings, flags, spin, shop, pass, offers, legacy, merge
    S.branch++;
    const zones = {};
    D.ZONES.forEach((z) => { zones[z.id] = newZoneState(z); });
    zones.z1.stationLv.z1s1 = 1;
    S.zones = zones;
    S.wallet.coins = 80 + 40 * S.branch; S.wallet.cash = 0;
    S.wallet.gems += D.PRESTIGE.bonusGems;
    if (!S.legacy) S.legacy = { pts: 0, lv: {} };
    S.legacy.pts = (S.legacy.pts || 0) + gain;
    S.stats = { fansServed: 0, salesTotal: 0, stationSales: {}, stationLevelUps: 0, upgradesBought: 0, pulls: 0, roomCollects: 0, boostsBought: 0, questsClaimed: 0, merges: 0, decorInstalled: 0 };
    S.quests.idx = 0;
    S.piggy.gems = 0;
    S.booster.until = 0;
    S.pendingOffline = null;
    return { ok: true, branch: S.branch, mult: prestigeMult(), name: branchName(), legacyGain: gain, legacyPts: S.legacy.pts };
  }
  function branchName() { return D.BRANCH_NAMES[Math.min(S.branch, D.BRANCH_NAMES.length - 1)] + (S.branch >= D.BRANCH_NAMES.length ? ' #' + (S.branch + 1) : ''); }

  /* ---------- offline ---------- */
  function offlineMult() { return 1 + 0.20 * legacyLv('offline'); }
  function computeOffline(now) {
    const dt = (now - S.lastSeen) / 1000;
    // merge crate charges keep recharging while away (legacy "Xưởng thiết bị" shortens the cooldown)
    const ms = S.merge, M = D.MERGE;
    const cd = mergeCooldownSec();
    if (ms && ms.charges < M.genMaxCharges && dt > 0) {
      const total = (ms.genRech || 0) + dt;
      const add = Math.floor(total / cd);
      if (add > 0) {
        ms.charges = Math.min(M.genMaxCharges, ms.charges + add);
        ms.genRech = ms.charges >= M.genMaxCharges ? 0 : total - add * cd;
      } else ms.genRech = total;
    }
    if (!(dt >= D.OFFLINE.minSeconds) || S.createdAt === S.lastSeen) return null;
    const capped = Math.min(dt, D.OFFLINE.maxSeconds);
    const r = rates();
    const coins = r.coins * capped / D.OFFLINE.divide;
    const cash = r.cash * capped / D.OFFLINE.divide;
    if (coins < 1 && cash < 0.01) return null;
    S.pendingOffline = { seconds: Math.floor(dt), capped: Math.floor(capped), coins, cash };
    return S.pendingOffline;
  }
  function offlinePreview(mult) {
    const p = S.pendingOffline; if (!p) return null;
    mult = mult || 1;
    const om = offlineMult();
    return { coins: p.coins * mult * om, cash: p.cash * mult * om, mult, offMult: om };
  }
  function claimOffline(mult) {
    const p = S.pendingOffline; if (!p) return { ok: false };
    mult = mult || 1;
    let usedAd = false;
    if (mult >= 2) {
      if (!D.SHOP.offlineAd) return { ok: false, reason: 'noad' };
      if (adViewsLeft() <= 0) return { ok: false, reason: 'adlimit' };
      S.flags.adCount = (S.flags.adCount || 0) + 1; usedAd = true;
    }
    const pv = offlinePreview(mult);
    earn('coins', pv.coins); earn('cash', pv.cash);
    S.pendingOffline = null;
    return { ok: true, coins: pv.coins, cash: pv.cash, mult, offMult: pv.offMult, usedAd };
  }

  /* ---------- tick: fans simulation + timers ---------- */
  const FAN_EPS = 1e-9;
  function tickFansZ(zid, dt) {
    const zd = ZONE_BY_ID[zid], zs = S.zones[zid], f = zs.fans;
    if (!zs.unlocked) return;
    const activeRooms = [];
    zd.rooms.forEach((r, i) => { if (zs.roomLv[i] > 0 && zs.roomStreamer[i]) activeRooms.push(i); });
    const speedLv = zs.upLv.speed || 0, fanLv = zs.upLv.fans || 0;
    // pop done watchers/shoppers first
    for (let i = f.watch.length - 1; i >= 0; i--) {
      const w = f.watch[i]; w.t -= dt;
      if (w.t <= 0) {
        const ridx = w.room;
        if (zs.roomLv[ridx] > 0 && zs.roomStreamer[ridx]) {
          const tip = roomRatePerSec(zid, ridx) * 6 * roomTipMult(zid, ridx);
          earn(zd.wallet, tip);
          S.stats.fansServed++; zs.counters.served++;
          dailyAdd('serve', 1);
          // pick a station to shop at
          const open = unlockedStations(zid);
          if (open.length) {
            const st = open[Math.floor(Math.random() * open.length)];
            f.shop.push({ ic: w.ic, sid: st.id, t: 1.5, uid: w.uid });
          }
        }
        f.watch.splice(i, 1);
      }
    }
    for (let i = f.shop.length - 1; i >= 0; i--) {
      const sh = f.shop[i]; sh.t -= dt;
      if (sh.t <= 0) {
        const sale = stationOutputPerSec(zid, sh.sid) * 8 * (1 + 0.15 * (zs.staff.runner - 1));
        earn(zd.wallet, sale);
        S.stats.salesTotal++; zs.counters.sales++;
        S.stats.stationSales[sh.sid] = (S.stats.stationSales[sh.sid] || 0) + 1;
        f.shop.splice(i, 1);
      }
    }
    // queue age
    for (let i = f.queue.length - 1; i >= 0; i--) {
      f.queue[i].age += dt;
      if (f.queue[i].age > 40) { f.queue.splice(i, 1); zs.counters.left++; }
    }
    // spawn (legacy "Cộng đồng trung thành" adds +1 fan capacity per level)
    const capacity = 3 + 2 * fanLv + legacyLv('fans');
    const totalNow = f.queue.length + f.watch.length + f.shop.length;
    if (activeRooms.length > 0) {
      f.spawnT -= dt * (1 + 0.06 * fanLv) * (1 + 0.08 * speedLv);
      if (f.spawnT <= 0) {
        f.spawnT += zd.baseSpawn;
        if (totalNow < capacity && f.queue.length < 8) {
          f.queue.push({ ic: zd.fanIcons[Math.floor(Math.random() * zd.fanIcons.length)], age: 0, uid: ++fanSeq });
        }
      }
    } else { f.spawnT = Math.min(f.spawnT, 0.8); }
    // reception
    if (f.queue.length > 0 && activeRooms.length > 0) {
      const recepCount = zs.staff.recep;
      const rate = recepCount * (1 + 0.15 * speedLv) / 1.4; // fans per second
      f.recepAcc += dt * rate;
      while (f.recepAcc >= 1 - FAN_EPS && f.queue.length > 0 && activeRooms.length > 0) {
        f.recepAcc -= 1;
        const fan = f.queue.shift();
        const room = activeRooms[Math.floor(Math.random() * activeRooms.length)];
        f.watch.push({ ic: fan.ic, room, t: 8, uid: fan.uid });
      }
      if (f.recepAcc > 2) f.recepAcc = 2;
    } else if (f.queue.length === 0) {
      f.recepAcc = Math.min(f.recepAcc, 0);
    }
  }

  function tickRoomsZ(zid, dt, events) {
    const zd = ZONE_BY_ID[zid], zs = S.zones[zid];
    if (!zs.unlocked) return;
    for (let i = 0; i < zd.rooms.length; i++) {
      if (zs.roomLv[i] <= 0 || !zs.roomStreamer[i]) continue;
      const cyc = roomCycle(zid, i);
      if (zs.roomAcc[i] > 0 || zs.roomTimer[i] > 0) {
        // has pending accumulated income or is filling
      }
      if (zs.roomAcc[i] > 0) continue; // waiting for manual collect
      zs.roomTimer[i] += dt;
      if (zs.roomTimer[i] >= cyc) {
        const inc = roomIncome(zid, i);
        if (roomAutoCollect(zid, i)) {
          earn(zd.wallet, inc);
          S.stats.roomCollects++;
          zs.roomTimer[i] = 0;
          if (events) events.push({ type: 'autoCollect', zid, idx: i, amount: inc, wallet: zd.wallet });
        } else {
          zs.roomAcc[i] = inc; zs.roomTimer[i] = cyc;
          if (events) events.push({ type: 'roomReady', zid, idx: i, amount: inc, wallet: zd.wallet });
        }
      }
    }
  }

  function tick(dt, now) {
    if (!S) return;
    if (now) _now = now; else _now = Date.now();
    dt = Math.min(Math.max(dt, 0), 5);
    S.playTime += dt;
    S.lastSeen = _now;
    // booster expiry is implicit via until
    // merge crate recharge (cooldown shortened by legacy "Xưởng thiết bị")
    const ms = S.merge, MM = D.MERGE, mcd = mergeCooldownSec();
    if (ms.charges < MM.genMaxCharges) {
      ms.genRech = (ms.genRech || 0) + dt;
      while (ms.genRech >= mcd && ms.charges < MM.genMaxCharges) { ms.genRech -= mcd; ms.charges++; }
      if (ms.charges >= MM.genMaxCharges) ms.genRech = 0;
    } else ms.genRech = 0;
    // spin recharge
    if (S.spin.free < 3) {
      S.spin.rechT += dt;
      while (S.spin.rechT >= D.SPIN_FREE_COOLDOWN && S.spin.free < 3) { S.spin.rechT -= D.SPIN_FREE_COOLDOWN; S.spin.free++; }
      if (S.spin.free >= 3) S.spin.rechT = 0;
    }
    // timed flash offer: 30 s window every 10 min, only after 3★ (config: D.SHOP.flash)
    dailyEnsure();
    const fl = D.SHOP.flash;
    if (!S.flash) S.flash = { nextAt: _now + fl.firstDelayMs, until: 0 };
    if (S.flash.until > 0 && _now >= S.flash.until) {
      S.flash.until = 0;
      if (!S.flash.nextAt || S.flash.nextAt < _now) S.flash.nextAt = _now + fl.cooldownMs;
    } else if (S.flash.until === 0 && _now >= (S.flash.nextAt || 0)) {
      if (totalStars() >= fl.minStars) {
        S.flash.until = _now + fl.windowMs;
        S.flash.nextAt = S.flash.until + fl.cooldownMs;
      } else S.flash.nextAt = _now + 10000;
    }
    const events = [];
    D.ZONES.forEach((zd) => { if (S.zones[zd.id].unlocked) { tickRoomsZ(zd.id, dt, events); tickFansZ(zd.id, dt); } });
    return events;
  }

  /* ---------- Progress Pass (Dual-Track: Free + VIP Premium) ---------- */
  const PASS_MILESTONES = D.PASS.milestones;
  function passReadyCount() {
    const st = totalStars();
    const cl = S.passClaimed || {}, clv = S.passClaimedVip || {};
    const hasVip = !!(S.offers && S.offers.vipPass);
    let n = 0;
    PASS_MILESTONES.forEach((m, i) => {
      if (st >= m.stars && !cl[i]) n++;
      if (hasVip && st >= m.stars && !clv[i]) n++;
    });
    return n;
  }
  function passTotals() {
    const t = { free: { gems: 0, parts: 0, coins: 0, cash: 0 }, vip: { gems: 0, parts: 0, coins: 0, cash: 0 } };
    PASS_MILESTONES.forEach((m) => {
      Object.keys(t.free).forEach((k) => { t.free[k] += m.reward[k] || 0; t.vip[k] += m.vip[k] || 0; });
    });
    return t;
  }
  function claimPass(idx, isVip) {
    const m = PASS_MILESTONES[idx]; if (!m) return { ok: false };
    if (totalStars() < m.stars) return { ok: false, reason: 'stars', need: m.stars };
    if (isVip) {
      if (!S.offers || !S.offers.vipPass) return { ok: false, reason: 'novip' };
      if (!S.passClaimedVip) S.passClaimedVip = {};
      if (S.passClaimedVip[idx]) return { ok: false, reason: 'claimed' };
      S.passClaimedVip[idx] = true;
      grantReward(m.vip);
      return { ok: true, milestone: m, isVip: true };
    }
    if (!S.passClaimed) S.passClaimed = {};
    if (S.passClaimed[idx]) return { ok: false, reason: 'claimed' };
    S.passClaimed[idx] = true;
    grantReward(m.reward);
    return { ok: true, milestone: m, isVip: false };
  }
  function hasVipPass() { return !!(S.offers && S.offers.vipPass); }

  /* ---------- Rewarded-ad simulation (no real ads) ---------- */
  function adViewsLeft() { dailyEnsure(); return Math.max(0, D.SHOP.adDailyLimit - (S.flags.adCount || 0)); }
  function x2AdCooldownLeft() {
    dailyEnsure();
    const elapsed = Math.floor((nowMs() - (S.flags.adX2At || 0)) / 1000);
    return Math.max(0, D.SHOP.x2Ad.cooldown - elapsed);
  }
  // ×2 button state: free starter charges → rewarded-ad views (daily cap + cooldown) → gem purchase
  function x2OfferState() {
    dailyEnsure();
    const left = boosterTimeLeft();
    const freeLeft = Math.max(0, (S.offers && S.offers.x2FreeLeft) || 0);
    const cap = left >= D.SHOP.x2Ad.maxStackSec;
    if (freeLeft > 0) return { mode: 'free', freeLeft, can: !cap, left, cap };
    if (adViewsLeft() <= 0) return { mode: 'soldout', adsLeft: 0, can: false, left, cap, cooldown: 0 };
    const cd = x2AdCooldownLeft();
    return { mode: 'ad', adsLeft: adViewsLeft(), cooldown: cd, can: cd <= 0 && !cap, left, cap };
  }
  function claimX2Sponsor() {
    dailyEnsure();
    if (!S.offers) S.offers = { starterBought: false, starterUntil: 0, vipPass: false, x2FreeLeft: D.SHOP.x2Ad.freeStarter };
    const sec = D.SHOP.x2Ad.seconds;
    if (boosterTimeLeft() >= D.SHOP.x2Ad.maxStackSec) return { ok: false, reason: 'cap', max: D.SHOP.x2Ad.maxStackSec };
    if ((S.offers.x2FreeLeft || 0) > 0) {
      S.offers.x2FreeLeft--;
      const added = addBoosterSec(sec);
      return { ok: true, seconds: added, wasFree: true };
    }
    if (adViewsLeft() <= 0) return { ok: false, reason: 'adlimit', adsLeft: 0 };
    const cd = x2AdCooldownLeft();
    if (cd > 0) return { ok: false, reason: 'cooldown', left: cd };
    S.flags.adCount = (S.flags.adCount || 0) + 1;
    S.flags.adX2At = nowMs();
    const added = addBoosterSec(sec);
    return { ok: true, seconds: added, wasFree: false, adsLeft: adViewsLeft() };
  }
  // roaming VIP fan: max 8 per day, ~4💎 or 60s of zone income
  function vipFansLeft() { dailyEnsure(); return Math.max(0, 8 - (S.flags.vipCount || 0)); }
  function claimVipFan(zid) {
    dailyEnsure();
    if ((S.flags.vipCount || 0) >= 8) return { ok: false, reason: 'limit', left: 0 };
    S.flags.vipCount = (S.flags.vipCount || 0) + 1;
    const zd = ZONE_BY_ID[zid] || ZONE_BY_ID.z1;
    if (Math.random() < 0.35) {
      earn('gems', 4);
      return { ok: true, kind: 'gems', amount: 4, left: 8 - S.flags.vipCount };
    }
    const amt = Math.max(zd.wallet === 'coins' ? 100 : 30, zoneRate(zd.id) * 60);
    earn(zd.wallet, amt);
    return { ok: true, kind: zd.wallet, amount: amt, left: 8 - S.flags.vipCount };
  }

  /* ---------- Progressive offers, simulated IAP store & flash offer ---------- */
  function piggyUnlocked() { return totalStars() >= 6; }
  function starterPackState() {
    if (S.offers.starterBought) return { available: false, owned: true, left: 0 };
    if (totalStars() < D.STORE.starter.minStars) return { available: false, owned: false, left: 0, needStars: D.STORE.starter.minStars };
    if (!S.offers.starterUntil) S.offers.starterUntil = nowMs() + D.STORE.starter.windowMs;
    const left = Math.max(0, Math.ceil((S.offers.starterUntil - nowMs()) / 1000));
    if (left <= 0) return { available: false, owned: false, expired: true, left: 0 };
    return { available: true, owned: false, left, usd: D.STORE.starter.usd };
  }
  function starterPackAvailable() { return starterPackState().available; }
  function iapCatalog() {
    const st = starterPackState();
    return {
      starter: { ...D.STORE.starter, state: st },
      vipPass: { ...D.STORE.vipPass, owned: hasVipPass() },
      gemPacks: D.STORE.gemPacks.map((p) => ({ ...p, doubled: !!(S.iap && S.iap.doubled && S.iap.doubled[p.sku]) })),
      totalUsd: (S.iap && S.iap.totalUsd) || 0,
      firstGemDouble: D.STORE.firstGemDouble,
    };
  }
  function logIap(sku, usd, name) {
    if (!S.iap) S.iap = { totalUsd: 0, log: [], doubled: {} };
    S.iap.totalUsd = Math.round(((S.iap.totalUsd || 0) + usd) * 100) / 100;
    S.iap.log.push({ t: nowMs(), sku, usd, name });
    if (S.iap.log.length > 50) S.iap.log.shift();
  }
  // Simulated purchase — the study build never charges real money.
  function purchaseIap(sku) {
    if (sku === 'starter') {
      const st = starterPackState();
      if (!st.available) return { ok: false, reason: st.owned ? 'owned' : 'unavailable' };
      const p = D.STORE.starter;
      S.offers.starterBought = true;
      const pullRes = rollOne(p.guarantee);
      earn('gems', p.gems); earn('parts', p.parts);
      logIap(p.sku, p.usd, 'Gói Khởi Đầu');
      return { ok: true, sku, usd: p.usd, gems: p.gems, parts: p.parts, pull: pullRes };
    }
    if (sku === 'vip_pass') {
      if (hasVipPass()) return { ok: false, reason: 'owned' };
      S.offers.vipPass = true;
      logIap(D.STORE.vipPass.sku, D.STORE.vipPass.usd, 'VIP Pass');
      return { ok: true, sku, usd: D.STORE.vipPass.usd };
    }
    const pack = D.STORE.gemPacks.find((p) => p.sku === sku);
    if (!pack) return { ok: false, reason: 'sku' };
    let gems = pack.gems, doubled = false;
    if (!S.iap.doubled) S.iap.doubled = {};
    if (D.STORE.firstGemDouble && !S.iap.doubled[sku]) { S.iap.doubled[sku] = true; gems *= 2; doubled = true; }
    earn('gems', gems);
    logIap(pack.sku, pack.usd, pack.name);
    return { ok: true, sku, usd: pack.usd, gems, doubled, base: pack.gems };
  }

  /* ---------- Legacy Shop (permanent prestige upgrades) ---------- */
  function legacyInfo(key) {
    const def = D.LEGACY.upgrades.find((u) => u.key === key);
    if (!def) return null;
    const lv = legacyLv(key), maxed = lv >= def.max;
    return { def, key, lv, maxed, next: maxed ? Infinity : def.costs[lv] };
  }
  function buyLegacy(key) {
    const inf = legacyInfo(key);
    if (!inf) return { ok: false, reason: 'key' };
    if (inf.maxed) return { ok: false, reason: 'max' };
    if ((S.legacy.pts || 0) < inf.next) return { ok: false, reason: 'pts', need: inf.next };
    S.legacy.pts -= inf.next; S.legacy.lv[key] = inf.lv + 1;
    return { ok: true, key, lv: inf.lv + 1, cost: inf.next, name: inf.def.name };
  }

  /* ---------- FTUE 5-Step Guided Tutorial ---------- */
  function advanceFtue() {
    if (!S.ftue || S.ftue.done) return;
    const zs = S.zones.z1;
    let s = S.ftue.step || 0;
    if (s === 0 && (zs.stationLv.z1s1 || 0) >= 2) s = 1;
    if (s === 1 && (zs.roomLv[0] || 0) >= 1) s = 2;
    if (s === 2 && zs.roomStreamer[0]) s = 3;
    if (s === 3 && !S.gacha.freeFirstPull) s = 4;
    if (s === 4 && S.quests.idx >= 1) { s = 5; S.ftue.done = true; }
    S.ftue.step = s;
  }
  function skipFtue() { if (!S.ftue) S.ftue = { step: 5, done: true }; else { S.ftue.step = 5; S.ftue.done = true; } }

  /* ---------- Timed Flash Offer (35💎 → 180 s of income; 10 min cooldown; from 3★) ---------- */
  function flashOfferState(zid) {
    const fl = D.SHOP.flash;
    if (!S.flash || !S.flash.until || nowMs() >= S.flash.until) return { active: false, left: 0 };
    if (totalStars() < fl.minStars) return { active: false, left: 0 };
    const zd = ZONE_BY_ID[zid] || ZONE_BY_ID.z1;
    const base = Math.max(zd.wallet === 'coins' ? fl.minCoins : 300, zoneRate(zd.id) * fl.seconds);
    return { active: true, left: Math.max(0, Math.ceil((S.flash.until - nowMs()) / 1000)), gems: fl.gems, amount: base, seconds: fl.seconds, wallet: zd.wallet, walletName: zd.walletName };
  }
  function buyFlashOffer(zid) {
    const st = flashOfferState(zid);
    if (!st.active) return { ok: false, reason: 'expired' };
    if (!spend('gems', st.gems)) return { ok: false, reason: 'poor', cost: st.gems };
    earn(st.wallet, st.amount);
    S.flash.until = 0;
    S.flash.nextAt = nowMs() + D.SHOP.flash.cooldownMs;
    return { ok: true, amount: st.amount, wallet: st.wallet, gems: st.gems };
  }

  /* ---------- Streamer Upgrade Ready Check (girlCollectionUpgradeMark) ---------- */
  function anyStreamerUpgradeReady() {
    const ids = Object.keys(S.streamers);
    for (const id of ids) {
      const st = S.streamers[id];
      const req = cardLevelReq(st.lv);
      if (req && st.shards >= req.shards && S.wallet.gems >= req.gems) return true;
      for (let gi = 0; gi < D.GEAR.length; gi++) {
        const glv = (st.gear && st.gear[gi]) || 0;
        if (glv < D.GEAR_MAX_LEVEL && S.wallet.parts >= D.GEAR_PART_COST[glv]) return true;
      }
    }
    return false;
  }
  function boosterTimeLeft() {
    if (!S.booster || !S.booster.until) return 0;
    return Math.max(0, Math.ceil((S.booster.until - nowMs()) / 1000));
  }

  /* ---------- save / load ---------- */
  function serialize() { return JSON.stringify(S); }
  function load(json) {
    try {
      const obj = typeof json === 'string' ? JSON.parse(json) : json;
      if (!obj || obj.v !== 2) return null;
      S = obj; ensureState(S); _now = Date.now();
      return S;
    } catch (e) { return null; }
  }

  const Game = {
    D, STREAMER_BY_ID, ZONE_BY_ID, STATION_BY_ID,
    fmt, fmtTime, fmtMin,
    init, newState, getState, ensureState, nowMs, nowSec, setNow(ms) { _now = ms; },
    prestigeMult, boosterActive, globalMult, zoneMult, totalStars, starsLabel,
    legacyLv, legacyIncomeMult, decorSetDone,
    cardLevelMult, loyaltyTier, ownedCount, assignedCount, roomsUnlockedCount, maxGearLevel, streamerZone,
    stationNextCost, stationIncomePerCycle, stationLevelMult, stationOutputPerSec, stationBoostCost, staffedSlot2, stationSlotMult, unlockedStations,
    roomUnlockInfo, roomIncome, roomCycle, roomRatePerSec, roomUpgradeCost, roomAutoCollect, roomTipMult,
    roomDecor, decorMult, fullDecorRooms,
    mergeGenInfo, mergeCooldownSec, refillCrates, getMergeSel, mergeGen, mergeTap, mergeRoomTarget, mergeInstall, mergeDiscard,
    rates, perMin, zoneRate, canAfford, spend, earn,
    buyStationLevel, buyStationBoost, unlockRoom, upgradeRoom, assignStreamer, collectRoom, collectAll,
    upgradeInfo, buyUpgrade, unlockZone,
    cardLevelReq, levelUpStreamer, gearUp, giveGift,
    rollRarity, rollOne, pull,
    grantReward, currentQuest, questProgress, claimQuest, questWord,
    dailyEnsure, dailyStreakInfo, dailyAvailable, dailyQuestInfo, dailyQuestsReady, claimDailyQuest,
    sponsorReady, sponsorLeftToday, sponsorTimeLeft, doSponsor, buyShopBooster, buyX2, addBoosterSec, buyShardPack, buyPartsPack, popPiggy, claimDaily,
    adViewsLeft, x2AdCooldownLeft, x2OfferState, claimX2Sponsor, vipFansLeft, claimVipFan,
    spin, sectorReward,
    canPrestige, prestigeReq, doPrestige, legacyGain, legacyInfo, buyLegacy, branchName,
    PASS_MILESTONES, passReadyCount, passTotals, claimPass, hasVipPass,
    piggyUnlocked, starterPackState, starterPackAvailable, iapCatalog, purchaseIap,
    advanceFtue, skipFtue,
    flashOfferState, buyFlashOffer, anyStreamerUpgradeReady, boosterTimeLeft,
    computeOffline, offlineMult, offlinePreview, claimOffline,
    tick, tickFansZ, tickRoomsZ,
    serialize, load,
  };

  root.Game = Game;
  if (typeof module !== 'undefined' && module.exports) module.exports = Game;
})(typeof window !== 'undefined' ? window : globalThis);
