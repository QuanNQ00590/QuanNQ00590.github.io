'use strict';
/* Game data, save data, missions and all gameplay logic + world rendering. */

/* ================= Data ================= */
const ET = {
  blob:     { hp: 1, spd: 48, r: 16, color: '#9b5de5', score: 10, xp: 1 },
  speedy:   { hp: 1, spd: 92, r: 12, color: '#ff5a5f', score: 15, xp: 1 },
  armor:    { hp: 2, spd: 40, r: 18, color: '#6c8aa3', score: 25, xp: 2 },
  splitter: { hp: 1, spd: 42, r: 19, color: '#43c465', score: 20, xp: 1 },
  mini:     { hp: 1, spd: 85, r: 10, color: '#8be08f', score: 5,  xp: 0.5 },
  shooter:  { hp: 1, spd: 45, r: 16, color: '#ff9f1c', score: 25, xp: 2 },
  ghost:    { hp: 1, spd: 55, r: 15, color: '#d8e1ec', score: 30, xp: 2 },
  boss:     { hp: 14, spd: 22, r: 42, color: '#7b3fc4', score: 500, xp: 15 },
  friend:   { hp: 1, spd: 70, r: 17, color: '#ffd84a', score: 0, xp: 0 },
  egg:      { hp: 1, spd: 0,  r: 17, color: '#e4d2ff', score: 15, xp: 1 },   // Spider Queen eggs
  spiderling: { hp: 1, spd: 88, r: 10, color: '#3b2d4f', score: 5, xp: 0.5 }
};
/* the boss roster, AI and art live in bosses.js */
const UPG = {
  pot:    { name: 'Ink Pot', desc: '+20 max ink', icon: 'pot',    max: 5, cost: l => 60 + l * 60 },
  refill: { name: 'Refill',  desc: 'Faster ink',  icon: 'drop',   max: 5, cost: l => 60 + l * 60 },
  heart:  { name: 'Hearts',  desc: '+1 heart',    icon: 'heart',  max: 2, cost: l => 200 + l * 200 }
};
const PENS = {
  classic: { name: 'Pencil', cost: 0 }, fire: { name: 'Fire', cost: 300 }, neon: { name: 'Neon', cost: 500 },
  ice: { name: 'Frost', cost: 600 }, candy: { name: 'Candy', cost: 700 }, toxic: { name: 'Toxic', cost: 800 },
  galaxy: { name: 'Galaxy', cost: 1000 }, gold: { name: 'Gold', cost: 1500 }
};
const CARDS = {
  fire:     { name: 'Fire Ink',      icon: 'flame',     max: 3, color: '#f0632c', d: l => 'Slashes leave burning ink for ' + (1 + l * 0.5) + 's' },
  hole:     { name: 'Black Hole',    icon: 'vortex',    max: 3, color: '#5a2a9c', d: l => 'Lassos leave a vortex that sucks monsters in' },
  chain:    { name: 'Chain Zap',     icon: 'bolt',      max: 3, color: '#fde047', d: l => 'Zap strikes ' + (4 + 2 * l) + ' monsters' },
  boom:     { name: 'Kaboom',        icon: 'burst',     max: 3, color: '#f43f5e', d: l => (25 * l) + '% chance defeated monsters explode' },
  pot:      { name: 'Overflow',       icon: 'pot',       max: 3, color: '#34459f', d: l => '+30 max ink' },
  quick:    { name: 'Quick Ink',     icon: 'drop',      max: 3, color: '#3d8ee8', d: l => 'Ink refills ' + (25 * l) + '% faster' },
  nib:      { name: 'Sharp Nib',     icon: 'nib',       max: 2, color: '#56606b', d: l => 'Slashes deal +' + l + ' damage' },
  brush:    { name: 'Wide Brush',    icon: 'brush',     max: 3, color: '#a0703f', d: l => 'Slashes hit a wider area' },
  magnet:   { name: 'Magnet',        icon: 'magnet',    max: 1, color: '#16a085', d: l => 'Pickups fly to you automatically' },
  orbit:    { name: 'Pencil Guards', icon: 'pencil',    max: 4, color: '#5b9a2e', d: l => l + ' pencil' + (l > 1 ? 's' : '') + ' orbit you and stab monsters' },
  shield:   { name: 'Bubble',        icon: 'bubble',    max: 3, color: '#1fa2b8', d: l => 'Blocks a hit, recharges every ' + (24 - 6 * l) + 's' },
  vamp:     { name: 'Ink Thief',     icon: 'mask',      max: 3, color: '#8e2453', d: l => 'Every defeat gives +' + (1.5 * l) + ' ink' },
  heal:     { name: 'Second Wind',   icon: 'heartPlus', max: 2, color: '#e84a5f', d: l => '+1 max heart and heal' },
  frosty:   { name: 'Frost Nib',     icon: 'snow',      max: 2, color: '#35b8d6', d: l => 'Slashed monsters slow down for ' + (1 + l * 0.5) + 's' },
  feverup:  { name: 'Party Mode',    icon: 'party',     max: 2, color: '#e84393', d: l => 'FEVER charges ' + (40 * l) + '% faster' },
  bombplus: { name: 'Big Bomb',      icon: 'bomb',      max: 3, color: '#3a3a4a', d: l => 'Tap bombs are bigger and cheaper' }
};
const MDEFS = [
  { id: 'slice',   text: g => 'Slice ' + g + ' in one stroke',         goal: 5,    reward: 120, key: 'slice', mode: 'max' },
  { id: 'lasso',   text: g => 'Lasso ' + g + ' at once',               goal: 6,    reward: 150, key: 'lasso', mode: 'max' },
  { id: 'stage',   text: g => 'Reach stage ' + g,                      goal: 8,    reward: 150, key: 'stage', mode: 'max' },
  { id: 'kills',   text: g => 'Defeat ' + g + ' monsters',             goal: 300,  reward: 120, key: 'kill', mode: 'sum' },
  { id: 'zap',     text: g => 'Zap ' + g + ' monsters',                goal: 40,   reward: 100, key: 'zapkill', mode: 'sum' },
  { id: 'fever',   text: g => 'Trigger FEVER ' + g + 'x in one run',   goal: 3,    reward: 150, key: 'fever', mode: 'run' },
  { id: 'boss',    text: g => 'Defeat ' + g + ' boss' + (g > 1 ? 'es' : ''), goal: 1, reward: 200, key: 'boss', mode: 'sum' },
  { id: 'score',   text: g => 'Score ' + fmtNum(g) + ' in one run',    goal: 5000, reward: 150, key: 'score', mode: 'max' },
  { id: 'tornado', text: g => 'Defeat ' + g + ' with tornadoes',       goal: 20,   reward: 120, key: 'tornadokill', mode: 'sum' },
  { id: 'bomb',    text: g => 'Defeat ' + g + ' with ink bombs',       goal: 25,   reward: 100, key: 'bombkill', mode: 'sum' },
  { id: 'combo',   text: g => 'Reach a ' + g + ' combo',               goal: 40,   reward: 150, key: 'combo', mode: 'max' },
  { id: 'cards',   text: g => 'Pick ' + g + ' power cards in one run', goal: 8,    reward: 120, key: 'card', mode: 'run' }
];
const MOVES = [
  { name: 'SLASH', desc: 'Swipe through monsters' }, { name: 'LASSO', desc: 'Circle around a group' },
  { name: 'ZAP', desc: 'Scribble a zigzag' }, { name: 'TORNADO', desc: 'Draw a spiral' },
  { name: 'SHIELD', desc: 'Draw a triangle' }, { name: 'INK BOMB', desc: 'Quick tap' }
];
/* ---------- pacing: something new every ~20-30s so there is always a "what's next?" ----------
   Stages 1-6 last 20s, then 30s. Content (new monsters, bosses) follows the stage;
   difficulty (speed, spawn rate) follows the old gentle time curve so the game is not harder, just busier. */
const stageAt = t => t < 100 ? 1 + Math.floor(t / 20) : 6 + Math.floor((t - 100) / 30);
const stageStart = s => s <= 6 ? (s - 1) * 20 : 100 + (s - 6) * 30;
const diffStage = () => 1 + runTime / 30;
const REVEALS = {
  2: { id: 'speedy', name: 'SPEEDY', s: 'Fast and wiggly!' },
  3: { id: 'friend', name: 'FLOWERS', s: "DON'T slash them!" },
  4: { id: 'armor', name: 'ARMOR', s: 'Hit it twice!' },
  6: { id: 'splitter', name: 'SPLITTER', s: 'Bursts into minis!' },
  7: { id: 'shooter', name: 'SHOOTER', s: 'Slash its ink balls!' },
  8: { id: 'elite', name: 'ELITES', s: 'Golden and tough, but worth 3x!' },
  11: { id: 'ghost', name: 'GHOST', s: 'Hit it when it is visible!' }
};
/** the next thing coming up, for the HUD teaser. Unseen monsters are shown as ??? */
function nextEvent() {
  for (let s = stage + 1; s <= stage + 12; s++) {
    if (s % 5 === 0) return { s, boss: true, name: 'BOSS', t: stageStart(s) - runTime };
    const r = REVEALS[s]; if (r) return { s, name: save.seen.includes(r.id) ? r.name : '???', t: stageStart(s) - runTime };
  }
  return null;
}
const WELCOME_GIFT = 100, FREE_REVIVE_RUNS = 3;

/* ================= Save ================= */
let save = { coins: 0, best: 0, pot: 0, refill: 0, heart: 0, tut: 0, pens: ['classic'], pen: 'classic', avatars: ['classic'], avatar: 'classic', trails: ['none'], trail: 'none', hats: ['none'], hat: 'none', missions: [], mtier: 0, sfx: true, music: true, dailyDay: '', streak: 0, runs: 0, welcome: 0, seen: [], rank: 1, rxp: 0, ckpt: 0, ckptUsed: 0, dcDay: '' };
function persist() { SDK.save('ss_save', JSON.stringify(save)); }
function loadSave() {
  try {
    const v = SDK.load('ss_save');
    if (typeof v === 'string' && v.charAt(0) === '{') { const o = JSON.parse(v); if (o && typeof o === 'object') Object.assign(save, o); }
  } catch (e) { console.warn('[Scribble Slash] could not read save', e); }
  save.coins = +save.coins || 0; save.best = +save.best || 0; save.runs = +save.runs || 0;
  if (!Array.isArray(save.seen)) save.seen = [];
  save.rank = Math.max(1, Math.floor(+save.rank || 1)); save.rxp = Math.max(0, +save.rxp || 0); save.ckpt = Math.max(0, +save.ckpt || 0);
  // players from before the welcome gift already have coins/progress: don't gift them again
  if (!save.welcome && (save.best > 0 || save.coins > 0)) save.welcome = 1;
  for (const [list, cur, def] of [['pens', 'pen', 'classic'], ['avatars', 'avatar', 'classic'], ['trails', 'trail', 'none'], ['hats', 'hat', 'none']]) {
    if (!Array.isArray(save[list])) save[list] = [def];
    if (!save[list].includes(def)) save[list].unshift(def);
    if (!save[list].includes(save[cur])) save[cur] = def;
  }
  Sound.sfxOn = save.sfx; Sound.musicOn = save.music; Sound.applyVolume();
  refreshMissions();
}
/* ---------- daily reward ---------- */
const DAILY = [50, 75, 100, 150, 200, 250, 500];
const dayKey = (d = new Date()) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
const dailyAvailable = () => save.tut && save.dailyDay !== dayKey();
function dailyStreakNext() { const y = new Date(); y.setDate(y.getDate() - 1); return save.dailyDay === dayKey(y) ? save.streak % 7 + 1 : 1; }
function claimDaily() {
  const day = dailyStreakNext(), coins = DAILY[day - 1];
  save.streak = day; save.dailyDay = dayKey(); save.coins += coins; persist();
  Sound.play('coin'); confettiBurst(vw / 2, vh / 2, 50); sparkleBurst(vw / 2, vh / 2, 16);
  return coins;
}
const maxInkBase = () => 100 + save.pot * 20;
const inkRegenBase = () => 26 + save.refill * 5;

/* ================= Missions ================= */
const mdef = id => MDEFS.find(d => d.id === id);
const mGoal = m => Math.round(mdef(m.id).goal * (1 + 0.25 * m.tier));
function newMission(exclude) { const pool = MDEFS.filter(d => !exclude.includes(d.id)); return { id: pick(pool).id, prog: 0, done: false, tier: save.mtier }; }
function refreshMissions() {
  save.missions = (save.missions || []).filter(m => mdef(m.id));
  for (let i = 0; i < save.missions.length; i++) if (save.missions[i].done) save.missions[i] = newMission(save.missions.map(m => m.id));
  while (save.missions.length < 3) save.missions.push(newMission(save.missions.map(m => m.id)));
}
let runCounts = {}, runMissionCoins = 0, toasts = [];
function track(key, v) {
  if (screen !== 'play') return;
  for (const m of save.missions) {
    const d = mdef(m.id); if (!d || d.key !== key || m.done) continue;
    if (d.mode === 'sum') m.prog += v;
    else if (d.mode === 'max') m.prog = Math.max(m.prog, v);
    else { runCounts[key] = (runCounts[key] || 0) + v; m.prog = Math.max(m.prog, runCounts[key]); }
    if (m.prog >= mGoal(m)) {
      m.done = true; m.prog = mGoal(m); save.coins += d.reward; runMissionCoins += d.reward; save.mtier++;
      toasts.push({ t: d.text(mGoal(m)), reward: d.reward, life: 3.5, max: 3.5 });
      Sound.play('coin'); persist();
    }
  }
}

/* ================= Run state ================= */
let paused = false, cardPick = null;
let score = 0, combo = 0, comboT = 0, lives = 3, ink = 100, level = 1, xp = 0, stage = 1, runTime = 0, bossIdx = 0, kills = 0;
let fever = 0, feverT = 0, cards = {};
let enemies = [], newEnemies = [], shots = [], pickups = [], texts = [], trails = [], bolts = [], lassos = [], stains = [], rings = [], vortexes = [], fireSegs = [], pendingBooms = [];
let slashes = [], stroke = null, strokeId = 0, spawnT = 0, friendT = 0, invuln = 0, shake = 0, hitstop = 0, flashT = 0, hurtT = 0;
let rainbowT = 0, fatT = 0, freezeT = 0, banner = null, anim = 0;
let shieldHits = 0, shieldCD = 0, triCD = 0, pendingLevels = 0;
let revived = false, doubled = false, pendingCoins = 0, newBest = false, tutorial = false, overScore = 0;
// revives: new players get 1 free one (first 3 runs); then coins that double each time (250, 500, 1000).
// The rewarded-ad revive is offered at most once per run (CrazyGames: not on every death).
let revives = 0, paidRevives = 0, freeRevUsed = false, adRevUsed = false, watchedRewarded = false, runSpent = 0;
const MAX_REVIVES = 3;
const reviveCost = () => REVIVE_COST * Math.pow(2, paidRevives);
/** coins usable right now: banked + earned this run (not banked until the game over screen closes) */
const spendable = () => save.coins + pendingCoins;
function spendCoins(n) { const fromRun = Math.min(pendingCoins, n); pendingCoins -= fromRun; runSpent += fromRun; save.coins -= n - fromRun; persist(); }
let runBonus = 0, welcomeCoins = 0, treasureT = 0;

const C = id => cards[id] || 0;
const maxLivesRun = () => 3 + save.heart + C('heal');
const maxInkRun = () => maxInkBase() + 30 * C('pot');
const inkRegenRun = () => inkRegenBase() * (1 + 0.25 * C('quick'));
const freeInk = () => feverT > 0 || rainbowT > 0;
const xpNeed = lv => lv === 1 ? 5 : Math.round(4 + lv * 3 + lv * lv * 0.25); // first power card comes fast
const comboMult = () => (1 + Math.min(4, Math.floor(combo / 5))) * (feverT > 0 ? 2 : 1);

let lastMode = {};
function startRun(opts = {}) {
  lastMode = opts;
  paused = false; cardPick = null;
  score = 0; combo = 0; comboT = 0; level = 1; xp = 0; stage = 1; runTime = 0; bossIdx = 0; kills = 0;
  fever = 0; feverT = 0; cards = {}; lives = maxLivesRun(); ink = maxInkRun();
  enemies = []; newEnemies = []; shots = []; pickups = []; stains = []; trails = []; bolts = []; lassos = []; rings = []; vortexes = []; fireSegs = []; pendingBooms = []; toasts = []; texts = []; parts = []; slashes = [];
  stroke = null; spawnT = 1.2; friendT = 12; invuln = 0; rainbowT = fatT = freezeT = 0; hurtT = 0;
  shieldHits = 0; shieldCD = 0; triCD = 0; pendingLevels = 0;
  revived = false; doubled = false; newBest = false; tutorial = !save.tut; runCounts = {}; runMissionCoins = 0;
  revives = 0; paidRevives = 0; freeRevUsed = false; adRevUsed = false; watchedRewarded = false; runSpent = 0;
  runBonus = 0; welcomeCoins = 0; treasureT = 11; save.runs++; resetBossState();
  dmod = opts.daily ? todayMod().id : null; dailyBonus = 0; runRxp = 0; runBosses = 0; rankView = null; worldBannerT = 0;
  banner = { t: 'GO!', s: dmod ? 'DAILY: ' + todayMod().name : '', life: dmod ? 2 : 1.1, max: dmod ? 2 : 1.1 };
  if (opts.fromStage > 1) {
    // checkpoint: jump to just after the last boss beaten, with a matching level and a few free power cards
    tutorial = false;
    stage = opts.fromStage; runTime = stageStart(stage); bossIdx = Math.floor((stage - 1) / 5);
    level = 1 + Math.round(stage * 1.1); pendingLevels = Math.min(4, 1 + bossIdx);
    lives = maxLivesRun(); ink = maxInkRun();
    banner = { t: 'STAGE ' + stage, s: 'Pick your power cards!', life: 2, max: 2 };
  }
  runStartT = runTime; setWorld(bossIdx); tutStart();
  goto('play'); Sound.tempo = 116; SDK.gameplayStart();
  SDK.context({ stage: 1, avatar: save.avatar, pen: save.pen, trail: save.trail });
}
function gameOver() {
  track('score', score);
  stroke = null; cardPick = null;
  welcomeCoins = save.welcome ? 0 : WELCOME_GIFT;
  runRxp = runRankXp(); rankView = rankPreview(runRxp);
  dailyBonus = dmod && !dailyDone() && runTime >= DAILY_GOAL ? DAILY_BONUS : 0;
  pendingCoins = Math.max(0, Math.floor(Math.sqrt(score) * 1.5) * (doubled ? 2 : 1) * (dmod ? 2 : 1) + runBonus + welcomeCoins + rankView.coins + dailyBonus - runSpent);
  if (score > save.best) { save.best = score; newBest = true; }
  save.tut = 1; persist(); SDK.gameplayStop();
  overScore = 0; Sound.tempo = 96; Sound.bossMode = false; bossIntro = null; goto('over');
}
const REVIVE_COST = 250, REROLL_COST = 50;
function bank() {
  if (welcomeCoins) { save.welcome = 1; welcomeCoins = 0; }
  if (dailyBonus) { save.dcDay = dayKey(); dailyBonus = 0; }
  commitRank();
  save.coins += pendingCoins; pendingCoins = 0; refreshMissions(); persist();
}

/* ================= Spawning ================= */
function edgePoint() {
  const s = Math.floor(Math.random() * 4), top = hudBottom() * 0.6;
  if (s === 0) return { x: rand(0, vw), y: -30 };
  if (s === 1) return { x: vw + 30, y: rand(top, vh) };
  if (s === 2) return { x: rand(0, vw), y: vh + 30 };
  return { x: -30, y: rand(top, vh) };
}
function mk(type, x, y, elite) {
  const ds = diffStage(), E = ET[type], spdMul = Math.min(2.1, 1 + (ds - 1) * 0.035 + Math.max(0, ds - 15) * 0.04);
  const e = { type, x, y, r: E.r, hp: E.hp, maxhp: E.hp, spd: E.spd * spdMul, color: E.color, t: 0, seed: rand(0, 10), flash: 0,
    hitStroke: -1, shootT: 1, kb: 0, vx: 0, slowT: 0, burnCD: 0, orbCD: 0, vtick: 0, elite: false, dead: false };
  if (elite) { e.elite = true; e.hp += 1; e.maxhp = e.hp; e.r *= 1.25; }
  if (dmod === 'speed' && type !== 'friend') e.spd *= 1.3;
  if (dmod === 'giant' && type !== 'boss' && type !== 'friend' && type !== 'egg') { e.r *= 1.35; e.hp += 1; e.maxhp = e.hp; }
  return e;
}
function spawnBoss() {
  const kind = bossKindAt(bossIdx), B = BOSSES[kind], p = bossSpawnPoint(kind);
  const e = mk('boss', p.x, p.y);
  e.boss = kind; e.bidx = bossIdx; e.r = B.r; e.color = B.color; e.name = B.name;
  // HP grows with each boss AND with the player's level, so power cards don't trivialise the fight.
  e.hp = e.maxhp = Math.round(BOSS_HP * B.hp * (1 + bossIdx * 0.35) * (1 + 0.04 * (level - 1)) * (bossIdx === 0 ? 0.8 : 1));
  e.spawnT = 3; e.dashT = 4; e.dash = 0; e.shootT = 2; e.aoeCD = 0; e.shieldT = 0; e.enraged = false;
  bossSetup(e);
  enemies.push(e);
  openBossIntro(kind, bossIdx); // the big "BOSS FIGHT / UP NEXT" popup
  bossIdx++;
}
function spawnTreasure() {
  const left = Math.random() < 0.5, y = rand(hudBottom() + 40, vh - 90);
  const e = mk('blob', left ? -30 : vw + 30, y, true);
  e.treasure = true; e.color = '#ffc83d'; e.hp = e.maxhp = 2; e.vx = (left ? 1 : -1) * 115;
  enemies.push(e);
  floatText(left ? 130 : vw - 130, y - 44, 'TREASURE BLOB!', '#d99a00', 24, true);
  Sound.play('power', 0.8);
}
const BOSS_HP = 40;
const treasureCoins = () => 10 + 5 * Math.min(4, bossIdx);
function spawnTick(dt) {
  spawnT -= dt;
  if (spawnT <= 0) {
    // a bigger screen gets proportionally more monsters
    const area = clamp((vw * vh) / (960 * 540), 0.8, 1.35), ds = diffStage();
    // the first two minutes are a little calmer: more things *happen*, but fewer monsters rush you
    // the very first run (tutorial) is extra gentle for its first minute: most new players decide in that minute
    const ease = (runTime < 120 ? lerp(1.3, 1, runTime / 120) : 1) * (tutorial && runTime < 60 ? 1.35 : 1);
    const bossE = enemies.find(e => e.type === 'boss'), bossOn = !!bossE; // boss fights focus on the boss: fewer regular monsters
    spawnT = Math.max(0.25, 1.35 * Math.pow(0.925, ds - 1)) * rand(0.7, 1.3) * ease * (bossOn ? (bossE.bidx ? 2 : 2.6) : 1) / area;
    const pool = ['blob', 'blob'];
    if (stage >= 2) pool.push('speedy');
    if (stage >= 4) pool.push('armor');
    if (stage >= 6) pool.push('splitter');
    if (stage >= 7) pool.push('shooter');
    if (stage >= 11) pool.push('ghost', 'ghost');
    if (stage >= 14) pool.push('armor', 'speedy');
    const eliteChance = stage >= 8 ? Math.min(0.3, (ds - 5) * 0.03) : 0;
    const count = ds >= 20 ? 2 + (Math.random() < 0.5 ? 1 : 0) : ds >= 16 ? 2 : ds >= 12 && Math.random() < 0.35 ? 2 : 1;
    for (let k = 0; k < count; k++) {
      // blob packs from the very start: multi-slices and lassos feel great right away
      if (!bossOn && Math.random() < (stage === 1 ? 0.32 : 0.15 + ds * 0.01)) {
        const p = edgePoint(), n = 3 + Math.floor(Math.random() * (2 + ds / 4));
        for (let i = 0; i < n; i++) enemies.push(mk('blob', p.x + rand(-30, 30), p.y + rand(-30, 30)));
        if (runTime < 120) spawnT += 0.6; // a pack counts as a bigger spawn early on
      } else { const p = edgePoint(); enemies.push(mk(pick(pool), p.x, p.y, Math.random() < eliteChance)); }
    }
  }
  // treasure blob: a golden runaway worth coins. First one at 11s, then every 35-55s
  treasureT -= dt;
  if (treasureT <= 0) { treasureT = dmod === 'gold' ? 12 : rand(35, 55); spawnTreasure(); }
  if (stage >= 3) {
    friendT -= dt;
    if (friendT <= 0) {
      friendT = rand(7, 13);
      const left = Math.random() < 0.5, f = mk('friend', left ? -30 : vw + 30, rand(hudBottom() + 30, vh - 70));
      f.vx = (left ? 1 : -1) * ET.friend.spd; enemies.push(f);
    }
  }
}

/* ================= Combat ================= */
const ghostVisible = e => Math.sin(e.t * 2.2 + e.seed) > -0.35;
const hittable = e => !e.dead && !(e.type === 'ghost' && !ghostVisible(e));
function heroHit(n, force) {
  if (invuln > 0 && !force) return;
  if (shieldHits > 0 && !force) {
    shieldHits--; invuln = 0.6; shake = 6; Sound.play('clank', 0.6);
    rings.push({ x: HERO.x, y: HERO.y, r: 70, life: 0.35, max: 0.35, color: '#2ec4b6' });
    floatText(HERO.x, HERO.y - 56, 'BLOCKED!', '#1fa2b8', 26, true);
    return;
  }
  lives -= n; invuln = 1.2; shake = 14; combo = 0; hurtT = 0.5; Sound.play('hurt');
  inkSplash(HERO.x, HERO.y, '#34459f', 18, 1.2); popRing(HERO.x, HERO.y, 70, COL.red);
  // tutorial safety net: a brand-new player can't lose their last heart in the first minute
  if (lives <= 0 && tutorial && runTime < 60) { lives = 1; invuln = 2; floatText(HERO.x, HERO.y - 70, 'Keep slashing!', '#2f9e44', 26, true); return; }
  if (lives <= 0) { lives = 0; gameOver(); }
}
function damage(e, n, src) {
  if (e.dead) return false;
  if (e.type === 'friend') {
    e.dead = true; splat(e);
    floatText(e.x, e.y - 26, 'OOPS! Not the flower!', '#e84a5f', 24, true); Sound.play('oops'); heroHit(1, true);
    return false;
  }
  if (e.type === 'boss') {
    // shield phase: nothing gets through
    if (e.shieldT > 0) { Sound.play('clank', 0.5); sparks(e.x, e.y, 5, '#9fe8ff'); return false; }
    // passive/area damage (Kaboom, Fire Ink, Pencil Guards, Tornado) can only chip a boss every 0.5s
    if (src === 'boom' || src === 'fire' || src === 'orbit' || src === 'tornado') { if (e.aoeCD > 0) return false; e.aoeCD = 0.5; }
    bossOnHit(e);
  }
  e.hp -= n; e.flash = 0.1;
  if (e.type === 'boss' && !e.enraged && e.hp > 0 && e.hp <= e.maxhp / 2) enrage(e);
  if (e.hp > 0) { Sound.play('clank'); sparks(e.x, e.y, 7, '#fff3a0'); popRing(e.x, e.y, e.r * 1.4, '#ffffff'); if (e.type === 'boss') shake = 4; return false; }
  e.dead = true; kill(e, src); return true;
}
/** half HP: the boss shields up for 2.5s, knocks back and fights harder in phase 2 */
function enrage(e) {
  e.enraged = true; e.shieldT = 2.5; e.kb = 0.5; e.spd *= 1.35;
  banner = { t: 'ENRAGED!', s: BOSSES[e.boss].rage, life: 1.8, max: 1.8, boss: true };
  Sound.play('roar', 1.1);
  shake = 12; flashT = 0.12; Sound.play('level', 0.5);
  rings.push({ x: e.x, y: e.y, r: e.r * 2.6, life: 0.5, max: 0.5, color: '#4fc3f7' });
}
function kill(e, src) {
  kills++; track('kill', 1);
  if (src === 'zap') track('zapkill', 1);
  if (src === 'tornado') track('tornadokill', 1);
  if (src === 'bomb') track('bombkill', 1);
  combo++; comboT = 2.2; track('combo', combo);
  const mult = comboMult() * (e.elite ? 3 : 1);
  const base = e.type === 'boss' ? 500 * (1 + e.bidx) : ET[e.type].score, pts = base * mult;
  score += pts; floatText(e.x, e.y - e.r - 6, '+' + pts, feverT > 0 ? '#e84393' : '#34459f', 19);
  splat(e); Sound.play('pop', Math.min(2.2, 1 + combo * 0.04));
  if (e.treasure) {
    const c = treasureCoins(); runBonus += c;
    floatText(e.x, e.y - e.r - 34, '+' + c + ' COINS!', '#d99a00', 26, true);
    sparkleBurst(e.x, e.y, 18); Sound.play('coin');
  }
  xp += ET[e.type].xp * (e.elite ? 3 : 1);
  while (xp >= xpNeed(level)) { xp -= xpNeed(level); level++; pendingLevels++; }
  if (C('vamp')) ink = Math.min(maxInkRun(), ink + 1.5 * C('vamp'));
  if (feverT <= 0) {
    fever += (3 + Math.min(5, combo / 10)) * (1 + 0.4 * C('feverup')) * (dmod === 'party' ? 2 : 1);
    if (fever >= 100) { fever = 0; feverT = 8; banner = { t: 'FEVER!', s: 'Free ink + double score!', life: 1.6, max: 1.6, fever: true }; Sound.play('fever'); flashT = 0.15; track('fever', 1); Sound.tempo = 132; }
  }
  if (C('boom') && Math.random() < 0.25 * C('boom')) pendingBooms.push({ x: e.x, y: e.y });
  if (e.type === 'splitter') for (const k of [-1, 1]) newEnemies.push(mk('mini', e.x + k * 14, e.y + k * 8));
  if (e.type === 'boss') {
    shake = 18; hitstop = 0.2; SDK.happytime(); track('boss', 1); onBossDefeated(e);
    banner = { t: e.name + ' DEFEATED!', s: '+' + fmtNum(pts), life: 2, max: 2 };
    addPickup('heart', e.x - 34, e.y); addPickup(pick(['rainbow', 'fat', 'freeze']), e.x + 34, e.y); addPickup('ink', e.x, e.y + 34);
    return;
  }
  const r = Math.random();
  if (r < 0.1) addPickup('ink', e.x, e.y);
  else if (r < 0.13) addPickup(pick(['rainbow', 'fat', 'freeze']), e.x, e.y);
  else if (r < 0.142 && lives < maxLivesRun()) addPickup('heart', e.x, e.y);
}
function addPickup(kind, x, y) { pickups.push({ kind, x: clamp(x, M + 24, vw - M - 24), y: clamp(y, hudBottom() + 20, vh - 60), life: 6 }); }
function collect(pk) {
  if (pk.dead) return; pk.dead = true; Sound.play('power');
  const names = { ink: '+Ink', heart: '+1 Heart', rainbow: 'RAINBOW PEN!', fat: 'FAT MARKER!', freeze: 'FREEZE!' };
  if (pk.kind === 'ink') ink = Math.min(maxInkRun(), ink + 35);
  if (pk.kind === 'heart') lives = Math.min(maxLivesRun(), lives + 1);
  if (pk.kind === 'rainbow') rainbowT = 6;
  if (pk.kind === 'fat') fatT = 8;
  if (pk.kind === 'freeze') freezeT = 5;
  floatText(pk.x, pk.y - 22, names[pk.kind], '#16a085', 22, true);
  sparkleBurst(pk.x, pk.y, 12); popRing(pk.x, pk.y, 34, '#2ec4b6');
}
const slashRadius = () => 8 + (fatT > 0 ? 12 : 0) + (feverT > 0 ? 6 : 0) + C('brush') * 6;
function slashSeg(a, b) {
  const rad = slashRadius(), dmg = 1 + C('nib'), st = stroke;
  for (const e of enemies) {
    if (!hittable(e) || e.hitStroke === st.id) continue;
    if (segDist(e, a, b) < e.r + rad) {
      e.hitStroke = st.id;
      slashes.push({ x: e.x, y: e.y, a: Math.atan2(b.y - a.y, b.x - a.x), len: e.r * 1.5, color: e.color, life: 0.18, max: 0.18 });
      if (C('frosty') && e.type !== 'friend') e.slowT = 1 + 0.5 * C('frosty');
      if (damage(e, dmg, 'slash')) {
        st.kills++; track('slice', st.kills); tutEvent('slash');
        if (st.kills >= 2) { floatText(e.x, e.y - 38, 'x' + st.kills + ' SLICE!', '#e8590c', 22 + Math.min(16, st.kills * 2), true); hitstop = 0.035; }
      }
      if (screen !== 'play') return;
    }
  }
  for (const s of shots) if (!s.dead && segDist(s, a, b) < s.r + rad) {
    s.dead = true; score += s.kind === 'rock' ? 15 : 5; burst(s.x, s.y, s.color || '#ff9f1c', s.kind === 'rock' ? 14 : 6);
    // fighting back refuels you: smashed rocks / fireballs give ink
    if (s.kind === 'rock') { floatText(s.x, s.y - 20, 'SMASH! +INK', '#8d7b68', 22, true); smokePuff(s.x, s.y, 3, '#cfc4b0'); ink = Math.min(maxInkRun(), ink + 8); }
    if (s.kind === 'fire') ink = Math.min(maxInkRun(), ink + 2);
    Sound.play(s.kind === 'rock' ? 'rock' : 'clank');
  }
  for (const pk of pickups) if (!pk.dead && segDist(pk, a, b) < 20 + rad) collect(pk);
  if (C('fire')) { fireSegs.push({ a, b, life: 1 + 0.5 * C('fire'), max: 1 + 0.5 * C('fire') }); if (fireSegs.length > 300) fireSegs.shift(); }
}
function finishStroke() {
  if (!stroke) return;
  const s = stroke; stroke = null;
  trails.push({ pts: s.pts, life: 0.35, max: 0.35, style: s.style, lw: s.lw });
  if (s.len < 12 && anim - s.t0 < 0.35) return inkBomb(s.pts[0]);
  if (s.pts.length < 5) return;
  const first = s.pts[0], last = s.pts[s.pts.length - 1];
  if (s.len > 150 && windTurns(s.pts) >= 1.5 && isSpiral(s.pts)) return tornado(s.pts);
  const closed = s.len > 120 && dist(first, last) < Math.max(45, s.len * 0.15) && polyArea(s.pts) > 2000;
  if (closed) { if (countCorners(s.pts, true) === 3) return triangleShield(s.pts); return lasso(s.pts); }
  if (s.len > 110 && countCorners(s.pts, false) >= 3) lightning(s.pts);
}
function lasso(poly) {
  let n = 0;
  for (const e of enemies) if (hittable(e) && inPoly(e.x, e.y, poly)) { if (damage(e, e.type === 'boss' ? 2 : 3, 'lasso')) n++; }
  for (const s of shots) if (!s.dead && inPoly(s.x, s.y, poly)) s.dead = true;
  for (const pk of pickups) if (!pk.dead && inPoly(pk.x, pk.y, poly)) collect(pk);
  lassos.push({ pts: poly, life: 0.5, max: 0.5 });
  for (let i = 0; i < poly.length; i += 5) addPart({ x: poly[i].x, y: poly[i].y, vx: rand(-30, 30), vy: rand(-50, -10), size: rand(5, 8), shape: 'sparkle', color: pick(['#8ea2ff', '#ffffff', '#ffd84a']), rot: rand(0, TAU), vr: 5, life: 0.6, max: 0.6, grow: 0.1 });
  const c = centroid(poly);
  track('lasso', n); tutEvent('lasso');
  if (n >= 2) { const bonus = n * n * 10; score += bonus; floatText(c.x, c.y, 'LASSO x' + n + '!  +' + bonus, '#3d5afe', 30, true); shake = 7; hitstop = 0.06; }
  if (C('hole')) vortexes.push({ x: c.x, y: c.y, r: 120, life: 1.2 + 0.4 * C('hole'), max: 1.2 + 0.4 * C('hole'), color: '#5a2a9c' });
  Sound.play('boom');
}
function lightning(pts) {
  tutEvent('zap');
  const c = centroid(pts), d2 = e => (e.x - c.x) ** 2 + (e.y - c.y) ** 2;
  const targets = enemies.filter(e => hittable(e) && e.type !== 'friend' && d2(e) < 330 * 330).sort((a, b) => d2(a) - d2(b)).slice(0, 4 + 2 * C('chain'));
  if (!targets.length) { floatText(c.x, c.y, 'No targets!', '#8e887b', 20); return; }
  for (const t of targets) { bolts.push({ pts: jagged({ x: t.x + rand(-40, 40), y: -10 }, { x: t.x, y: t.y }, 10, 14), life: 0.25, max: 0.25 }); sparks(t.x, t.y, 8, '#ffd84a', 1.1); damage(t, t.type === 'boss' ? 1 : 2, 'zap'); }
  floatText(c.x, c.y, 'ZAP!', '#fde047', 32, true); flashT = 0.12; shake = 6; Sound.play('zap');
}
function tornado(pts) {
  const c = centroid(pts);
  vortexes.push({ x: c.x, y: c.y, r: 140, life: 2.5, max: 2.5, color: '#138d90', tornado: true }); tutEvent('tornado');
  floatText(c.x, c.y - 44, 'TORNADO!', '#138d90', 30, true); Sound.play('whoosh'); shake = 4;
}
function triangleShield(pts) {
  const c = centroid(pts);
  if (triCD > 0) { floatText(c.x, c.y, 'Shield recharging (' + Math.ceil(triCD) + 's)', '#8e887b', 20); return; }
  shieldHits = Math.max(shieldHits, 2); triCD = 12; tutEvent('shield');
  floatText(c.x, c.y, 'SHIELD UP!', '#1fa2b8', 30, true); Sound.play('power', 0.7);
  rings.push({ x: HERO.x, y: HERO.y, r: 60, life: 0.5, max: 0.5, color: '#2ec4b6' });
}
function inkBomb(p) {
  if (eraserNear(p, p)) return eraseStroke(p);
  const lb = C('bombplus'), cost = 15 - 3 * lb;
  if (!freeInk()) { if (ink < cost) { floatText(p.x, p.y, 'Out of ink!', '#e84a5f', 20); return; } ink -= cost; }
  const Rb = 55 + 20 * lb; tutEvent('bomb');
  for (const e of enemies) if (hittable(e) && Math.hypot(e.x - p.x, e.y - p.y) < Rb + e.r * 0.5) damage(e, e.type === 'boss' ? 1 : 2, 'bomb');
  for (const s of shots) if (!s.dead && Math.hypot(s.x - p.x, s.y - p.y) < Rb) s.dead = true;
  rings.push({ x: p.x, y: p.y, r: Rb, life: 0.3, max: 0.3, color: INK });
  inkSplash(p.x, p.y, INK, 18, 1.2); smokePuff(p.x, p.y, 7); sparks(p.x, p.y, 10, '#ffd84a'); Sound.play('boom', 1.2); shake = 4;
}
function eraserNear(a, b) { return enemies.some(e => !e.dead && e.boss === 'eraser' && segDist(e, a, b) < e.r + 22); }
function eraseStroke(p) {
  if (stroke) { trails.push({ pts: stroke.pts, life: 0.4, max: 0.4, style: 'erased', lw: stroke.lw }); stroke = null; }
  floatText(p.x, p.y - 22, 'ERASED!', '#ff6fa8', 26, true); Sound.play('erase');
}

/* ================= Effects ================= */
function floatText(x, y, s, color, size, big) { texts.push({ x, y, s, color, size, big, life: 1.1, max: 1.1 }); if (texts.length > 60) texts.shift(); }
function splat(e) {
  const big = e.type === 'boss';
  inkSplash(e.x, e.y, e.color, big ? 40 : 14, big ? 1.6 : 1);
  sparks(e.x, e.y, big ? 16 : 6, '#fff');
  popRing(e.x, e.y, e.r * 1.8, e.color);
  if (e.elite) starBurst(e.x, e.y, 8, COL.gold);
  if (big) { confettiBurst(e.x, e.y, 70, 1.3); smokePuff(e.x, e.y, 10); }
  const drops = Array.from({ length: 5 }, () => ({ a: rand(0, TAU), d: rand(1.2, 2.2), s: rand(0.12, 0.3) }));
  stains.push({ x: e.x, y: e.y, r: e.r * 1.15, color: e.color, life: 8, seed: rand(0, 10), drops });
  if (stains.length > 60) stains.shift();
}

/* ================= Cards ================= */
function openCards() {
  const avail = Object.keys(CARDS).filter(id => C(id) < CARDS[id].max), opts = [];
  while (opts.length < 3 && avail.length) opts.push(avail.splice(Math.floor(Math.random() * avail.length), 1)[0]);
  while (opts.length < 3) opts.push('bonus');
  cardPick = { opts, rerolled: cardPick ? cardPick.rerolled : false, t: 0 };
  if (stroke) finishStroke();
  Sound.play('level');
  SDK.gameplayStop(); // the card picker is a menu break
}
function takeCard(id) {
  if (id === 'bonus') score += 500;
  else {
    cards[id] = C(id) + 1;
    if (id === 'heal') lives++;
    if (id === 'pot') ink += 30;
    if (id === 'shield' && shieldHits === 0) shieldCD = 0;
  }
  track('card', 1); Sound.play('card'); confettiBurst(HERO.x, HERO.y - 20, 40); starBurst(HERO.x, HERO.y, 8, COL.yellow);
  pendingLevels--; cardPick = null; invuln = Math.max(invuln, 0.6);
  if (!pendingLevels) SDK.gameplayStart();
  floatText(HERO.x, HERO.y - 64, id === 'bonus' ? '+500 score' : CARDS[id].name + '!', '#2f9e44', 26, true);
}

/* ================= Update ================= */
function update(dt) {
  if (bossIntro) return; // the world waits while the boss popup is up
  runTime += dt;
  const ns = stageAt(runTime);
  if (ns > stage) {
    stage = ns; track('stage', stage); Sound.play('level');
    SDK.context({ stage, level, score, cards: Object.keys(cards).join(',') });
    if (stage % 5 === 0) spawnBoss();
    else {
      const r = REVEALS[stage];
      if (r) {
        const first = !save.seen.includes(r.id);
        if (first) save.seen.push(r.id);
        banner = { t: (first ? 'NEW: ' : '') + r.name, s: r.s, life: 2.2, max: 2.2 };
        flashT = 0.1;
      } else banner = { t: 'Stage ' + stage, s: '', life: 1.6, max: 1.6 };
    }
  }
  spawnTick(dt); tutUpdate(dt); updateMeta(dt);
  ink = Math.min(maxInkRun(), ink + inkRegenRun() * dt);
  invuln -= dt; rainbowT -= dt; fatT -= dt; freezeT -= dt; triCD -= dt; hurtT -= dt;
  if (feverT > 0) { feverT -= dt; if (feverT <= 0) Sound.tempo = 116; }
  comboT -= dt; if (comboT <= 0) combo = 0;
  if (C('shield') && shieldHits === 0) { shieldCD -= dt; if (shieldCD <= 0) { shieldHits = 1; shieldCD = 24 - 6 * C('shield'); } }
  const sf = freezeT > 0 ? 0.3 : 1;
  for (const e of enemies) {
    if (e.dead) continue;
    e.t += dt; e.flash -= dt; e.slowT -= dt; e.burnCD -= dt; e.orbCD -= dt; e.vtick -= dt;
    if (e.type === 'friend') {
      e.x += e.vx * dt * sf; e.y += Math.sin(e.t * 3) * 20 * dt;
      if (e.x < -60 || e.x > vw + 60) e.dead = true;
      continue;
    }
    if (e.treasure) { // runs across the page, never hurts you
      e.x += e.vx * dt * sf * (e.slowT > 0 ? 0.5 : 1); e.y = clamp(e.y + Math.sin(e.t * 4 + e.seed) * 50 * dt, hudBottom() + 20, vh - 50);
      if (Math.random() < 0.35) addPart({ x: e.x + rand(-10, 10), y: e.y + rand(-10, 10), vx: -e.vx * 0.2, vy: -20, size: rand(4, 7), shape: 'sparkle', color: '#ffd84a', rot: rand(0, TAU), vr: 4, life: 0.5, max: 0.5, grow: 0.1 });
      if ((e.vx > 0 && e.x > vw + 60) || (e.vx < 0 && e.x < -60)) { e.dead = true; floatText(clamp(e.x, 110, vw - 110), e.y, 'It got away!', COL.text2, 20); }
      continue;
    }
    if (MINION_AI[e.type]) { MINION_AI[e.type](e, dt * sf); continue; }
    const dx = HERO.x - e.x, dy = HERO.y - e.y, d = Math.hypot(dx, dy) || 1;
    if (e.type === 'boss') { e.aoeCD -= dt; e.shieldT -= dt; }
    if (e.kb > 0) { e.kb -= dt; e.x -= dx / d * 260 * dt; e.y -= dy / d * 260 * dt; continue; }
    if (e.type === 'boss' && BOSS_AI[e.boss]) BOSS_AI[e.boss](e, dt, sf, dx, dy, d);
    else {
    let sp = e.spd * sf * (e.slowT > 0 ? 0.5 : 1), vx = 0, vy = 0;
    if (e.type === 'boss') {
      if (e.boss === 'king') {
        e.spawnT -= dt;
        if (e.spawnT <= 0) { e.spawnT = e.enraged ? (e.bidx ? 2.4 : 3.4) : e.bidx ? 3 : 4; for (let i = 0; i < (e.bidx ? 3 : 2); i++) { const a = rand(0, TAU); newEnemies.push(mk('mini', e.x + Math.cos(a) * 52, e.y + Math.sin(a) * 52)); } }
      } else if (e.boss === 'eraser') {
        e.dashT -= dt; if (e.dashT <= 0) { e.dashT = e.enraged ? 3.2 : 5; e.dash = 0.5; }
        if (e.dash > 0) { e.dash -= dt; sp *= 4; }
      } else if (e.boss === 'cannon') {
        e.shootT -= dt * sf;
        if (e.shootT <= 0) {
          e.shootT = e.enraged ? 2 : 2.6; const base = Math.atan2(dy, dx), spread = e.enraged ? 3 : 2;
          for (let k = -spread; k <= spread; k++) { const a = base + k * 0.28; shots.push({ x: e.x, y: e.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, r: 8 }); }
          Sound.play('shoot', 0.7);
        }
        const orbitR = Math.min(260, Math.min(vw, vh) * 0.42);
        if (d < orbitR + 10) { vx = -dy / d * 45 * sf + dx / d * (d - orbitR) * 0.5; vy = dx / d * 45 * sf + dy / d * (d - orbitR) * 0.5; sp = 0; }
      }
    }
    if (e.type === 'shooter' && d < 240) {
      sp = 0; e.shootT -= dt * sf;
      if (e.shootT <= 0) { e.shootT = 2.4; shots.push({ x: e.x, y: e.y, vx: dx / d * 150, vy: dy / d * 150, r: 7 }); Sound.play('shoot'); }
    }
    vx += dx / d * sp; vy += dy / d * sp;
    if (e.type === 'speedy' || e.type === 'spiderling') { const w = Math.sin(e.t * 6 + e.seed) * sp * 0.8; vx += -dy / d * w; vy += dx / d * w; }
    e.x += vx * dt; e.y += vy * dt;
    }
    if (d < HERO.r + e.r * 0.8) {
      heroHit(e.type === 'boss' && e.bidx > 0 && e.boss !== 'spider' ? 2 : 1); // first boss + spider bite: 1 heart
      if (e.type === 'boss') { e.kb = e.bidx ? 0.6 : 1; if (e.st === 'lunge') e.st = 'retract'; } else { e.dead = true; splat(e); }
      if (screen !== 'play') return;
    }
  }
  for (const v of vortexes) {
    v.life -= dt;
    for (const e of enemies) {
      if (e.dead || e.type === 'friend') continue;
      const dx = v.x - e.x, dy = v.y - e.y, d = Math.hypot(dx, dy);
      if (d < v.r && d > 1) {
        const pull = Math.min(d, 110 * dt * (e.type === 'boss' ? 0.3 : 1));
        e.x += dx / d * pull; e.y += dy / d * pull;
        if (e.vtick <= 0 && hittable(e)) { e.vtick = 0.5; damage(e, 1, 'tornado'); }
      }
    }
  }
  vortexes = vortexes.filter(v => v.life > 0);
  for (const f of fireSegs) {
    f.life -= dt;
    for (const e of enemies) if (e.burnCD <= 0 && hittable(e) && e.type !== 'friend' && segDist(e, f.a, f.b) < e.r + 6) { e.burnCD = 0.5; damage(e, 1, 'fire'); }
  }
  fireSegs = fireSegs.filter(f => f.life > 0);
  const no = C('orbit');
  for (let i = 0; i < no; i++) {
    const a = anim * 2.5 + i * TAU / no, ox = HERO.x + Math.cos(a) * 80, oy = HERO.y + Math.sin(a) * 80;
    for (const e of enemies) if (e.orbCD <= 0 && hittable(e) && e.type !== 'friend' && Math.hypot(e.x - ox, e.y - oy) < e.r + 12) { e.orbCD = 0.6; damage(e, 1, 'orbit'); }
  }
  const booms = pendingBooms.splice(0, 6);
  for (const b of booms) {
    rings.push({ x: b.x, y: b.y, r: 60, life: 0.3, max: 0.3, color: '#f43f5e' }); sparks(b.x, b.y, 8, '#ffb13d'); smokePuff(b.x, b.y, 4, '#d9c9b5');
    for (const e of enemies) if (hittable(e) && e.type !== 'friend' && Math.hypot(e.x - b.x, e.y - b.y) < 60 + e.r * 0.5) damage(e, 1, 'boom');
    Sound.play('boom', 1.4);
  }
  for (const s of shots) {
    if (s.dead) continue;
    if (s.kind && SHOT_UPDATE[s.kind]) { SHOT_UPDATE[s.kind](s, dt * sf); if (screen !== 'play') return; continue; }
    s.x += s.vx * dt * sf; s.y += s.vy * dt * sf;
    if (s.x < -50 || s.x > vw + 50 || s.y < -50 || s.y > vh + 50) s.dead = true;
    if (Math.hypot(s.x - HERO.x, s.y - HERO.y) < HERO.r + s.r) { s.dead = true; if (s.kind === 'web') webHit(); else heroHit(1); if (screen !== 'play') return; }
  }
  updateBossFx(dt * sf); if (screen !== 'play') return;
  for (const pk of pickups) {
    pk.life -= dt; if (pk.life <= 0) pk.dead = true;
    if (C('magnet') && !pk.dead) {
      const dx = HERO.x - pk.x, dy = HERO.y - pk.y, d = Math.hypot(dx, dy) || 1;
      pk.x += dx / d * 260 * dt; pk.y += dy / d * 260 * dt; pk.life = Math.max(pk.life, 1.6);
      if (d < 30) collect(pk);
    }
  }
  enemies = enemies.filter(e => !e.dead).concat(newEnemies); newEnemies = [];
  shots = shots.filter(s => !s.dead); pickups = pickups.filter(p => !p.dead);
  if (pendingLevels > 0 && !cardPick && screen === 'play') {
    if (!Object.keys(CARDS).some(id => C(id) < CARDS[id].max)) { score += 500 * pendingLevels; floatText(HERO.x, HERO.y - 70, 'MAXED!  +' + 500 * pendingLevels, '#2f9e44', 28, true); pendingLevels = 0; }
    else { floatText(HERO.x, HERO.y - 70, 'LEVEL UP!', '#2f9e44', 34, true); openCards(); }
  }
}
function updateFx(dt) {
  updateParts(dt);
  for (const s of slashes) s.life -= dt; slashes = slashes.filter(s => s.life > 0);
  if (screen === 'play' && feverT > 0 && Math.random() < 0.5) { const a = rand(0, TAU); addPart({ x: HERO.x + Math.cos(a) * 44, y: HERO.y + Math.sin(a) * 44, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40 - 30, size: rand(5, 9), shape: 'sparkle', color: 'hsl(' + Math.floor(rand(0, 360)) + ',90%,65%)', rot: rand(0, TAU), vr: 4, life: 0.7, max: 0.7, grow: 0.1 }); }
  for (const t of texts) { t.y -= 30 * dt; t.life -= dt; }
  texts = texts.filter(t => t.life > 0);
  for (const a of [trails, bolts, lassos, stains, rings, toasts]) for (const g of a) g.life -= dt;
  trails = trails.filter(g => g.life > 0); bolts = bolts.filter(g => g.life > 0); lassos = lassos.filter(g => g.life > 0);
  stains = stains.filter(g => g.life > 0); rings = rings.filter(g => g.life > 0); toasts = toasts.filter(g => g.life > 0);
  if (banner) { banner.life -= dt; if (banner.life <= 0) banner = null; }
  shake = Math.max(0, shake - dt * 35); flashT -= dt;
  if (cardPick) cardPick.t += dt;
}

/* ================= World rendering ================= */
function drawStain(s) {
  ctx.save(); ctx.globalAlpha = 0.17 * Math.min(1, s.life / 3); ctx.fillStyle = s.color; ctx.beginPath();
  for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU, r = s.r * (0.8 + 0.35 * Math.abs(Math.sin(a * 2.3 + s.seed))); i ? ctx.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r) : ctx.moveTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r); }
  ctx.fill();
  for (const d of s.drops) { ctx.beginPath(); ctx.arc(s.x + Math.cos(d.a) * s.r * d.d, s.y + Math.sin(d.a) * s.r * d.d, s.r * d.s, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function drawVortex(v) {
  const a = clamp(v.life / v.max * 2, 0, 1);
  ctx.save(); ctx.translate(v.x, v.y); ctx.globalAlpha = a * 0.85;
  ctx.beginPath(); ctx.arc(0, 0, v.r, 0, TAU); ctx.fillStyle = alpha(v.tornado ? '#138d90' : '#5a2a9c', 0.08); ctx.fill();
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 30; i++) { const t = i / 30, ang = t * TAU * 1.5 + anim * 6 + k * TAU / 3, r = t * v.r * 0.9; i ? ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r) : ctx.moveTo(0, 0); }
    ctx.strokeStyle = v.color; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke();
  }
  ctx.restore();
}
function drawGuards() {
  const no = C('orbit');
  for (let i = 0; i < no; i++) {
    const a = anim * 2.5 + i * TAU / no; ctx.save(); ctx.translate(HERO.x + Math.cos(a) * 80, HERO.y + Math.sin(a) * 80); ctx.rotate(a + Math.PI / 2 - 0.75);
    icon('pencil', 0, 0, 30); ctx.restore();
  }
}
function drawWorld() {
  for (const s of stains) drawStain(s);
  for (const f of fireSegs) { ctx.globalAlpha = clamp(f.life / f.max, 0, 1) * 0.85; segLine(f.a, f.b, 'hsl(' + (15 + Math.sin(anim * 20 + f.a.x) * 15) + ',95%,52%)', 7); }
  ctx.globalAlpha = 1;
  vortexes.forEach(drawVortex);
  for (const l of lassos) {
    ctx.save(); ctx.globalAlpha = l.life / l.max; ctx.beginPath(); l.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
    ctx.fillStyle = 'rgba(61,90,254,0.22)'; ctx.fill(); outline(4, '#3d5afe'); ctx.restore();
  }
  for (const pk of pickups) drawPickup(pk.kind, pk.x, pk.y, anim, pk.life < 1.5);
  // hero (with shield bubble)
  if (shieldHits > 0) {
    ctx.beginPath(); ctx.arc(HERO.x, HERO.y, 48 + Math.sin(anim * 5) * 2, 0, TAU);
    ctx.fillStyle = 'rgba(46,196,182,0.12)'; ctx.fill(); outline(3, 'rgba(31,162,184,0.75)');
    if (shieldHits > 1) text('x' + shieldHits, HERO.x + 44, HERO.y - 38, 18, '#1fa2b8', { outline: '#fff' });
  }
  drawGuards();
  let look = { x: 0, y: 1 }, best = 1e9;
  for (const e of enemies) { const d = (e.x - HERO.x) ** 2 + (e.y - HERO.y) ** 2; if (e.type !== 'friend' && d < best) { best = d; look = { x: e.x - HERO.x, y: e.y - HERO.y }; } }
  if (!(invuln > 0 && Math.floor(anim * 12) % 2 === 0)) drawHero(HERO.x, HERO.y, anim, { look, hurt: hurtT > 0, fever: feverT > 0, skin: save.avatar });
  for (const e of enemies) {
    e.alpha = e.type === 'ghost' ? (ghostVisible(e) ? 0.92 : 0.18) : 1;
    e.slowed = freezeT > 0 || e.slowT > 0; e.hat = save.hat;
    drawMonster(e, HERO.x, HERO.y, anim);
    if (e.treasure) icon('coin', e.x, e.y - e.r - 16 + Math.sin(anim * 6) * 3, 22);
    if (e.type === 'boss' && e.shieldT > 0) { // phase-2 shield bubble
      ctx.save(); ctx.globalAlpha = Math.min(1, e.shieldT * 2) * (0.75 + Math.sin(anim * 14) * 0.15);
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 20, 0, TAU); ctx.fillStyle = 'rgba(79,195,247,0.18)'; ctx.fill(); outline(4, '#4fc3f7');
      ctx.restore();
    }
  }
  drawBossFx();
  for (const s of shots) drawShot(s);
  for (const b of bolts) { ctx.save(); ctx.globalAlpha = b.life / b.max; ctx.shadowColor = '#ffd43b'; ctx.shadowBlur = 12; strokePoly(b.pts, '#ffc83d', 7); ctx.shadowBlur = 0; strokePoly(b.pts, '#fff', 2.5); ctx.restore(); }
  for (const r of rings) { ctx.save(); const k = 1 - r.life / r.max; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (0.3 + 0.7 * k), 0, TAU); outline(4, r.color); ctx.restore(); }
  for (const s of slashes) {
    const k = s.life / s.max, l = s.len * (1.2 - k * 0.2), dx = Math.cos(s.a) * l, dy = Math.sin(s.a) * l;
    ctx.save(); ctx.globalAlpha = k; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s.x - dx, s.y - dy); ctx.lineTo(s.x + dx, s.y + dy); ctx.strokeStyle = alpha(s.color, 0.6); ctx.lineWidth = 9 * k + 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.x - dx, s.y - dy); ctx.lineTo(s.x + dx, s.y + dy); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5 * k + 1; ctx.stroke(); ctx.restore();
  }
  for (const t of trails) { ctx.save(); ctx.globalAlpha = t.life / t.max; drawInk(t.pts, t.lw, t.style, anim); ctx.restore(); }
  if (stroke) drawInk(stroke.pts, stroke.lw, stroke.style, anim);
  for (const p of parts) drawPart(p);
  for (const t of texts) {
    const k = 1 - t.life / t.max, pop = t.big ? easeOutBack(k / 0.25) : 1;
    ctx.save(); ctx.globalAlpha = clamp(t.life / t.max * 1.6, 0, 1); ctx.translate(t.x, t.y); ctx.scale(pop, pop);
    text(t.s, 0, 0, t.size, t.color, { title: t.big, outline: '#fffef8', ow: t.big ? 6 : 4 }); ctx.restore();
  }
}
function strokePoly(pts, color, lw) {
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
}
