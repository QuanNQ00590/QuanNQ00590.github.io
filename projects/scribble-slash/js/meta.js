'use strict';
/* Meta progression, the reasons to play "one more run" and to come back tomorrow:
   - Ink Rank: a permanent level that fills every run, with coin rewards and free unlocks
   - Worlds: the page changes after every boss you beat
   - Checkpoint start: begin a run right after the last boss you beat
   - Daily Challenge: a different twist every day, x2 coins, bonus for finishing it */

/* ================= Ink Rank ================= */
const rankNeed = r => 40 + 40 * (r - 1); // first run always ranks up
let runRxp = 0, runBosses = 0, rankView = null, runStartT = 0; // rankView: preview shown on the game over screen
/** rank xp earned by the current run */
const runRankXp = () => Math.round(((runTime - runStartT) / 5 + kills * 0.25 + runBosses * 30 + stage * 2) * (dmod ? 1.5 : 1));
/** what adding `add` xp would do, without committing it */
function rankPreview(add) {
  let r = save.rank, x = save.rxp + add; const ups = [];
  while (x >= rankNeed(r)) { x -= rankNeed(r); r++; ups.push({ rank: r, coins: 50 + 25 * r, unlock: r % 3 === 0 }); }
  return { from: save.rank, fromX: save.rxp, rank: r, rxp: x, ups, add, coins: ups.reduce((s, u) => s + u.coins, 0), unlock: ups.some(u => u.unlock) ? rankUnlock() : null };
}
/** the cheapest cosmetic the player doesn't own yet (a free rank reward every 3 ranks) */
function rankUnlock() {
  const c = [];
  for (const [tab, [defs]] of Object.entries(SHOP_CATS)) for (const [k, d] of Object.entries(defs)) if (!save[tab].includes(k) && d.cost > 0) c.push({ tab, k, name: d.name + ({ pens: ' Pen', avatars: ' Bottle', trails: ' Trail', hats: '' }[tab]), cost: d.cost });
  c.sort((a, b) => a.cost - b.cost); return c[0] || null;
}
/** called when the run's coins are banked: makes the rank-ups real */
function commitRank() {
  if (!rankView) return;
  const p = rankView; rankView = null; runRxp = 0;
  save.rank = p.rank; save.rxp = p.rxp;
  for (const u of p.ups) if (u.unlock) { const it = rankUnlock(); if (it) { save[it.tab].push(it.k); showNotice('Rank ' + u.rank + ' reward: ' + it.name + ' unlocked!'); } }
}

/* ================= Worlds ================= */
const THEMES = [
  { name: 'NOTEBOOK',    paper: '#fdfaf1', line: 'rgba(96,140,200,0.2)',  style: 'lines' },
  { name: 'GRAPH PAPER', paper: '#f1faf3', line: 'rgba(70,150,100,0.22)', style: 'grid' },
  { name: 'STICKY NOTE', paper: '#fff5c4', line: 'rgba(190,150,30,0.24)', style: 'lines' },
  { name: 'BLUEPRINT',   paper: '#e8f1ff', line: 'rgba(60,110,200,0.25)', style: 'grid' },
  { name: 'PARCHMENT',   paper: '#f5e8cf', line: 'rgba(130,95,45,0.22)',  style: 'dots' },
  { name: 'LAVENDER',    paper: '#f3eefe', line: 'rgba(120,90,190,0.22)', style: 'lines' }
];
let worldIdx = 0, worldBannerT = 0;
const theme = () => THEMES[worldIdx % THEMES.length];
function setWorld(i) {
  if (worldIdx === i) return;
  worldIdx = i;
  try { buildPaper(vw, vh, SC * DPR); } catch (e) {}
}
function onBossDefeated(e) {
  runBosses++;
  save.ckpt = Math.max(save.ckpt || 0, 5 * ((e && e.bidx || 0) + 1)); // the boss's own stage
  worldBannerT = 2.4; // after the "DEFEATED" banner: move to the next world
}
function updateMeta(dt) {
  if (worldBannerT > 0) {
    worldBannerT -= dt;
    if (worldBannerT <= 0) {
      setWorld(worldIdx + 1);
      banner = { t: 'WORLD ' + (worldIdx + 1), s: theme().name, life: 2.3, max: 2.3 };
      flashT = 0.3; Sound.play('level', 1.25); confettiBurst(vw / 2, vh * 0.34, 44);
    }
  }
}

/* ================= Checkpoint start ================= */
// start right after the last boss you beat, with the level and power cards you'd have by then
const ckptStage = () => (save.ckpt || 0) + 1;
const ckptCost = () => save.ckptUsed ? 60 * Math.round((save.ckpt || 0) / 5) : 0; // the first one is free
function startCheckpoint() {
  if (!save.ckpt) return;
  const cost = ckptCost();
  if (save.coins < cost) { Sound.play('clank'); showNotice('You need ' + cost + ' coins to start at stage ' + ckptStage()); return; }
  save.coins -= cost; save.ckptUsed = 1; persist();
  startRun({ fromStage: ckptStage() });
}

/* ================= Daily Challenge ================= */
const DMODS = [
  { id: 'speed', name: 'SPEED RUSH',  d: 'Monsters are 30% faster' },
  { id: 'giant', name: 'GIANT DAY',   d: 'Big monsters with +1 HP' },
  { id: 'party', name: 'PARTY TIME',  d: 'FEVER charges twice as fast' },
  { id: 'gold',  name: 'GOLD RUSH',   d: 'Treasure blobs every 12 seconds' }
];
const DAILY_GOAL = 90, DAILY_BONUS = 150; // survive 1:30 in the daily for the bonus
let dmod = null, dailyBonus = 0;
const dayNum = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
const todayMod = () => DMODS[dayNum() % DMODS.length];
const dailyDone = () => save.dcDay === dayKey();
const startDaily = () => startRun({ daily: true });
/** the line that tells players why to come back tomorrow */
function tomorrowText() {
  const next = save.dailyDay === dayKey() ? save.streak % 7 + 1 : dailyStreakNext();
  return 'Come back tomorrow: Day ' + next + ' reward +' + DAILY[next - 1] + ' coins & a new challenge';
}
