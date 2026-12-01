// Çiz & Pedalla Obby — ana modül: render, sabit adımlı fizik, kamera, giriş, oyun akışı (dünya → 5 etap),
// ekonomi (altın + yıldız), market, sandık/reklam, günlük ödül, şans çarkı, hayalet bisiklet, arayüz.
import * as THREE from 'three';
import { Bike } from './bike.js';
import { Drawing, INK } from './draw.js';
import { Level, CHAPTERS, STAGES } from './level.js';
import { Backdrop, FX } from './backdrop.js';
import { Sound } from './audio.js';
import { Ads } from './ads.js';
import { PORTAL } from './portal.js';
import { BIKES, bikeById } from './bikes.js';
import { PENS, OUTFITS, TRAILS, byId } from './cosmetics.js';
import { Showroom } from './market.js';
import { resolveQuality, DprGovernor } from './quality.js';
import { t, has, setLang, getLang, detectLang, applyDom, LANGS } from './i18n.js';
import { GhostStore, GhostRecorder, GhostPlayer } from './ghost.js';
import { Rewards, prizeText } from './rewards.js';

const pl = window.planck;
const Vec2 = pl.Vec2;
const STEP = 1 / 60;
const $ = (id) => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');

// ---------------- Kayıt ----------------
const SAVE_KEY = 'ciz-pedalla-v1';
const SAVE_VER = 2;
const save = (() => {
  const d = {
    ver: SAVE_VER, ch: 0, prog: {}, sound: true, music: true, quality: 'auto', lang: null, ghost: true,
    coins: 0, starBank: 0, bikes: ['classic'], bike: 'classic', pens: ['classic'], pen: 'classic',
    outfits: ['noob'], outfit: 'noob', trails: ['none'], trail: 'none', tut: { drawn: false },
  };
  let stored = {};
  try { stored = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch { /* gizli sekme vb. */ }
  Object.assign(d, stored);
  // v1 bölümleri kısaydı: kontrol noktası numaraları artık farklı → ilerleme sıfırlanır, ses ayarları korunur
  if (Object.keys(stored).length && stored.ver !== SAVE_VER) { d.prog = {}; d.ch = 0; d.ver = SAVE_VER; delete d.cp; delete d.stars; delete d.best; }
  for (const [list, base] of [['bikes', 'classic'], ['pens', 'classic'], ['outfits', 'noob'], ['trails', 'none']]) {
    if (!Array.isArray(d[list])) d[list] = [];
    if (!d[list].includes(base)) d[list].unshift(base);
  }
  d.tut ??= { drawn: false };
  return d;
})();
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* yoksay */ } }
setLang(save.lang || detectLang());

// ---------------- Render ----------------
const canvas = $('c');
// kenar yumuşatma bağlam oluşturulurken seçilir → kalite değişince sayfa yeniden yüklenir
const Q = resolveQuality(save.quality);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: Q.antialias, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = Q.shadows;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#d6f2ff');
scene.fog = new THREE.Fog('#d6f2ff', 130, 560);
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 1300);
const hemi = new THREE.HemisphereLight('#ffffff', '#cfe8d4', 1.75);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff6e6', 2.1);
sun.castShadow = Q.shadows;
sun.shadow.mapSize.set(Q.shadowSize, Q.shadowSize);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 16, bottom: -16, near: 1, far: 80 });
sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);

const dprGov = new DprGovernor(renderer, Q.maxDpr);
function resize() {
  renderer.setPixelRatio(dprGov.dpr);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();
window.visualViewport?.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 150));

// ---------------- Dünya ----------------
const world = new pl.World({ gravity: Vec2(0, -20) });
const sound = new Sound();
sound.setOn(save.sound); sound.setMusic(save.music);
const fx = new FX(scene, Q.particles);
let chapter = CHAPTERS[0], chapterIdx = 0;
const prog = () => (save.prog[chapter.id] ??= { cp: 0, stars: [], chests: [], stage: 0, bests: {} });
const currentBike = () => bikeById(save.bike);
const currentOutfit = () => byId(OUTFITS, save.outfit);
// Reklam: SDK_GAME_PAUSE oyunu dondurup susturur, SDK_GAME_START kaldığı yerden başlatır (ses geri gelir).
// Reklam hiç gelmezse duraklatma olayı da gelmez → oyun hiç durmaz. Yerelde ?portal=yok reklamsız dener.
const urlParams = new URLSearchParams(location.search);
Ads.init({
  pause() {                                  // reklam çıktı: dur + sus (frame() Ads.frozen ile durur)
    keys.clear(); syncKeys(); touchState.left = touchState.right = touchState.jump = false;
    pointer.down = false; drawing.end();
    sound.adHold(true);
  },
  resume() {                                 // reklam bitti: kaldığı yerden devam + ses
    keys.clear(); syncKeys();                // reklam iframe'i keyup'ı yutmuş olabilir: pedal takılı kalmasın
    last = performance.now();
    sound.adHold(false);
  },
}, { portal: urlParams.get('portal') ?? PORTAL, load: !urlParams.has('noads') });

const game = {
  mode: 'start', cpIdx: 0, time: 0, deaths: 0, stars: new Set(), acc: 0, deadT: -1, winT: -1,
  tool: 'pen', t: 0, zoom: 1, runCoins: 0,
  stage: 0, stageStart: 0, stageClean: true, stageCoins: 0, stageStars: 0, skipped: false,
  timeScale: 1, onStep: null,        // test botu için: simülasyon hızı ve her fizik adımında çağrılan kanca
  fireT: 0,
};

let level = null, backdrop = null;
const levelHooks = {
  onKill: () => killBike('kill'),
  onCheckpoint: (cp) => reachCheckpoint(cp),
  onStar: (s) => takeStar(s),
  onFinish: () => finish(),
  onSpring: (s) => { sound.spring(); fx.burst(s.x, s.y + 1, 18, 6, { life: 0.5, size: 0.35, color: '#b8ff6a', grav: 4 }); },
  onGhost: () => sound.ghost(),
  onCrumble: (c) => { sound.ghost(); fx.burst(c.cx, c.cy + 0.3, 10, 3, { life: 0.6, size: 0.3, color: '#dff6ff', grav: 6, kind: 1 }); },
};

const drawing = new Drawing(world, scene, {
  onInk: () => updateInk(),
  onEmpty: () => { sound.empty(); toast(t('ink.empty')); },
  onErase: () => sound.erase(),
  onDraw: (x, y) => { if (Math.random() < 0.5) fx.emit(x, y, 0.7, (Math.random() - 0.5) * 3, Math.random() * 3, 0, { life: 0.45, size: 0.18, color: Math.random() < 0.5 ? '#ffd23e' : '#f5c99b', grav: 12, kind: 1 }); },
});
drawing.setPen(byId(PENS, save.pen));

let bike = null, bikeVis = null;
const bikeHooks = {
  onJump: () => sound.jump(),
  onCrash: () => { sound.death(); game.deaths++; game.deadT = 0; game.stageClean = false; fx.burst(bike.pos.x, bike.pos.y + 0.6, 26, 7, { life: 0.6, size: 0.5, color: '#ffffff', grav: 6 }); },
  onLand: (k) => sound.land(k),
};
drawing.obstacles = () => {
  if (!bike || bike.crashed) return [];
  const c = bike.chassis, r = bike.rw.getPosition(), f = bike.fw.getPosition();
  const head = c.getWorldPoint(Vec2(0, 0.95)), R = bike.def.phys.R;
  return [{ x: r.x, y: r.y, r: R }, { x: f.x, y: f.y, r: R }, { x: c.getPosition().x, y: c.getPosition().y, r: 0.45 }, { x: head.x, y: head.y, r: 0.5 }];
};

// ---------------- Hayalet (zamana karşı) ----------------
const recorder = new GhostRecorder();
const ghost = new GhostPlayer(scene);
const ghostId = (s) => `${chapter.id}:${s}`;
const stageOfCp = (idx) => { const st = level.stages.findIndex(s => idx >= s.from && idx < s.to); return st < 0 ? level.stages.length - 1 : st; };
function beginStage(s) {
  game.stage = s; game.stageStart = game.time; game.stageClean = true; game.stageCoins = 0; game.stageStars = 0;
  recorder.start();
  ghost.set(save.ghost ? GhostStore.get(ghostId(s)) : null);
  const p = prog(); p.stage = Math.max(p.stage || 0, s);
  updateStageHud();
}

function spawnAt(idx) {
  const cp = level.cps[Math.min(idx, level.cps.length - 1)];
  if (bike) { bikeVis = bike.vis; bike.destroy(); }
  bike = new Bike(world, scene, cp.x, cp.y + 0.8, bikeHooks, bikeVis, currentBike(), currentOutfit());
  game.deadT = -1;
  level.resetDynamic();
  for (const c of level.chests) c.t = 0;
  drawing.end(); drawing.refill();
  camState.snap = true;
  // etabın başındaki kontrol noktasından doğunca etap (ve hayalet) baştan başlar
  const s = stageOfCp(idx);
  if (level.stages[s] && level.stages[s].from === idx) beginStage(s);
  else { game.stageClean = false; if (game.stage !== s) { game.stage = s; updateStageHud(); } }
}

// ---------------- Oyun olayları ----------------
function killBike(reason) { if (bike && !bike.crashed && !bike.finished) bike.crash(reason); }

function reachCheckpoint(cp) {
  if (cp.idx <= game.cpIdx) return;
  for (let i = game.cpIdx + 1; i <= cp.idx; i++) level.cps[i].flag.userData.setActive(true);
  game.cpIdx = cp.idx;
  prog().cp = cp.idx;
  addCoins(chapter.coin, cp.x, cp.y + 2.5);
  drawing.refill();
  sound.checkpoint();
  fx.confetti(cp.x, cp.y + 2, 40);
  if (cp.stageEnd && cp.stageEnd < STAGES) stageComplete(cp.stageEnd - 1);
  persist();
}

function stageComplete(s) {
  const time = game.time - game.stageStart;
  const data = recorder.stop();
  const p = prog();
  p.bests ??= {};
  const prev = p.bests[s];
  const record = game.stageClean && (!prev || time < prev);
  if (record) { p.bests[s] = +time.toFixed(2); if (data && data.length > 6) GhostStore.set(ghostId(s), time, data); }
  sound.stageClear();
  fx.confetti(bike.pos.x + 3, bike.pos.y + 3, 120);
  const next = s + 1;
  if (!game.onStep) {
    $('sdTitle').textContent = t('stage.done', { n: s + 1 });
    $('sdTime').textContent = fmtTime(time);
    $('sdCoins').textContent = `+${game.stageCoins}`;
    $('sdStars').textContent = `+${game.stageStars}`;
    $('sdBest').textContent = prev || record ? t('stage.best', { t: fmtTime(record ? time : prev) }) : '';
    $('sdRecord').hidden = !(record && prev);
    $('sdNextInfo').textContent = next === STAGES - 1 ? t('stage.final') : t('stage.of', { n: next + 1, total: STAGES });
    openScreen('stageDone');
    game.mode = 'stage';
  }
  beginStage(Math.min(next, STAGES - 1));
}

function takeStar(s) {
  game.stars.add(s.idx);
  prog().stars = [...game.stars];
  save.starBank += 1; game.stageStars++;
  addCoins(2, s.x, s.y + 0.6);
  sound.star();
  fx.burst(s.x, s.y, 20, 5, { life: 0.5, size: 0.35, color: '#ffe44d', grav: 2, kind: 2 });
  walletHud();
  const box = $('starBox'); box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
}

function finish() {
  if (!bike || bike.finished || bike.crashed) return;
  bike.finished = true;
  sound.win();
  const last = level.stages.length - 1;
  const time = game.time - game.stageStart, data = recorder.stop(), p = prog();
  p.bests ??= {};
  if (game.stageClean && (!p.bests[last] || time < p.bests[last])) { p.bests[last] = +time.toFixed(2); if (data) GhostStore.set(ghostId(last), time, data); }
  fx.confetti(level.finishX, level.cps.at(-1).y + 3, 220);
  game.winT = 0;
  if (!p.best || game.time < p.best) p.best = game.time;
  p.cp = 0; p.stage = STAGES - 1; p.done = true;
  addCoins(300, level.finishX, level.cps.at(-1).y + 4);
  persist();
}

// ---------------- Cüzdan: altın + yıldız ----------------
function walletHud() {
  $('coinCount').textContent = save.coins; $('starCount').textContent = save.starBank;
  $('mkCoins').textContent = save.coins; $('mkStars').textContent = save.starBank;
}
const _v = new THREE.Vector3();
function addCoins(n, wx, wy) {
  save.coins += n; game.runCoins += n; game.stageCoins += n;
  walletHud();
  sound.coin();
  const box = $('coinBox'); box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
  if (wx === undefined || game.onStep) return;
  // dünyadaki noktadan sayaca uçan "+20"
  _v.set(wx, wy, 0).project(camera);
  const el = document.createElement('div');
  el.className = 'coinPop'; el.innerHTML = `<svg><use href="#i-coin"/></svg>+${n}`;
  const sx = (_v.x * 0.5 + 0.5) * innerWidth, sy = (-_v.y * 0.5 + 0.5) * innerHeight;
  el.style.left = `${sx}px`; el.style.top = `${sy}px`;
  $('labels').appendChild(el);
  const r = box.getBoundingClientRect();
  requestAnimationFrame(() => { el.style.transform = `translate(${r.left + 20 - sx}px, ${r.top + 14 - sy}px) scale(.6)`; el.style.opacity = '0.2'; });
  setTimeout(() => el.remove(), 900);
}
// ödül (günlük / çark): { coins, stars, trail } → açıklama metni
function give(p) {
  const got = { ...p };
  if (p.trail) {
    const locked = TRAILS.filter(tr => !save.trails.includes(tr.id));
    if (locked.length) { const tr = locked[(Math.random() * locked.length) | 0]; save.trails.push(tr.id); got.trailName = t('trail.' + tr.id); }
    else got.coins = (got.coins || 0) + 300;
  }
  if (got.coins) { save.coins += got.coins; }
  if (got.stars) { save.starBank += got.stars; }
  persist(); walletHud();
  return prizeText({ coins: got.coins, stars: got.stars, trailName: got.trailName });
}

// ---------------- Ödül sandığı + ödüllü reklam ----------------
let offerChest = null;
function updateChests(dt) {
  if (!bike || bike.crashed || bike.finished) return;
  const p = bike.pos;
  for (const c of level.chests) {
    if (c.opened) continue;
    const near = Math.abs(p.x - c.x) < 1.9 && Math.abs(p.y - (c.y + 0.8)) < 1.6;
    if (near && !c.declined && bike.grounded && Math.abs(bike.vel.x) < 2.2) {
      c.t += dt;
      if (c.t >= 3) { c.t = 0; openChestOffer(c); }
    } else {
      c.t = 0;
      if (!near) c.declined = false;
    }
  }
}
function openChestOffer(c) {
  offerChest = c;
  $('offerAmt').textContent = chapter.chestCoins;
  $('watchText').textContent = t('chest.watch', { n: chapter.chestCoins });
  openScreen('chestOffer');
  sound.chest();
}
// Ödüllü reklam: true YALNIZ reklam sonuna kadar izlendiyse (IMA COMPLETE). Reklam yoksa/yüklenmezse
// hemen false döner — oyun durmaz, ödül verilmez. Duraklatma/ses SDK olaylarına bağlı (Ads.init kancaları).
function rewardedAd() {
  return Ads.playAd();
}
async function watchChestAd() {
  const c = offerChest; if (!c) return;
  $('chestOffer').hidden = true;
  const ok = await rewardedAd();
  offerChest = null;
  closeScreens();
  if (!ok) { c.declined = true; toast(t('ad.fail')); return; }
  c.opened = true; c.openK = 0;
  (prog().chests ??= []).push(c.id);
  sound.chestOpen();
  fx.confetti(c.x, c.y + 1.2, 90);
  addCoins(chapter.chestCoins, c.x, c.y + 1.5);
  persist();
  toast(t('coins.plus', { n: chapter.chestCoins }));
}

// ---------------- Giriş ----------------
const input = { left: false, right: false, jump: false, tiltBack: false };
const keys = new Set();
const touchState = { left: false, right: false, jump: false };
function syncKeys() {
  input.left = keys.has('KeyA') || keys.has('ArrowLeft') || touchState.left;
  input.right = keys.has('KeyD') || keys.has('ArrowRight') || touchState.right;
  input.tiltBack = keys.has('KeyS') || keys.has('ArrowDown');
  input.jump = keys.has('KeyW') || keys.has('ArrowUp') || keys.has('Space') || touchState.jump;
}
window.addEventListener('keydown', (e) => {
  if (Ads.frozen) return;                    // reklam ekranda: girdi oyuna işlemez
  if (e.repeat && !['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].includes(e.code)) { e.preventDefault(); return; }
  sound.unlock();
  if (game.mode === 'start' && !panelOpen() && (e.code === 'Enter' || e.code === 'Space')) { startGame(); e.preventDefault(); return; }
  if (game.mode === 'dead' && (e.code === 'Enter' || e.code === 'Space')) { respawn(); e.preventDefault(); return; }
  if (game.mode === 'stage' && (e.code === 'Enter' || e.code === 'Space')) { continueStage(); e.preventDefault(); return; }
  if (e.code === 'Escape') {
    if (game.mode === 'market') closeMarket();
    else if (panelOpen()) closePanel();
    else if (game.mode === 'pause') { if (offerChest) { offerChest.declined = true; offerChest = null; } closeScreens(); }
    else if (game.mode === 'play') openScreen('menu');
    return;
  }
  if (game.mode !== 'play') return;
  keys.add(e.code); syncKeys();
  if (e.code === 'KeyQ') setTool('pen');
  if (e.code === 'KeyE') setTool('eraser');
  if (e.code === 'KeyR') clearAll();
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});
window.addEventListener('keyup', (e) => { keys.delete(e.code); syncKeys(); });
window.addEventListener('blur', () => { keys.clear(); syncKeys(); pointer.down = false; drawing.end(); });
// Sekme/uygulama arka plana geçince: oyun menüde duraklar, ses kesilir (platform kuralı + pil tasarrufu)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (game.mode === 'play' && !game.onStep && !Ads.frozen) openScreen('menu');   // reklam sırasında menü açılmaz
    sound.ctx?.suspend();
  } else if (!Ads.frozen) sound.ctx?.resume();
});

// Ekran → dünya (z=0 çizim düzlemi)
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
function toWorld(sx, sy) {
  ndc.set((sx / innerWidth) * 2 - 1, -(sy / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, y: hit.y } : null;
}
const pointer = { x: -999, y: -999, down: false, id: null, inside: false, lastWorld: null, drawSpeed: 0 };
canvas.addEventListener('pointerdown', (e) => {
  if (Ads.frozen) return;                    // reklam ekranda: çizim başlamaz
  sound.unlock();
  if (game.mode !== 'play' || pointer.down) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  pointer.down = true; pointer.id = e.pointerId; pointer.x = e.clientX; pointer.y = e.clientY;
  const w = toWorld(e.clientX, e.clientY);
  if (!w) return;
  if (game.tool === 'pen') drawing.begin(w); else drawing.eraseAt(w);
  pointer.lastWorld = w;
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse' || e.pointerId === pointer.id) { pointer.x = e.clientX; pointer.y = e.clientY; pointer.inside = true; }
});
const endPointer = (e) => { if (e.pointerId !== pointer.id) return; pointer.down = false; pointer.id = null; drawing.end(); };
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') pointer.inside = false; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
for (const [id, key] of [['tLeft', 'left'], ['tRight', 'right'], ['tJump', 'jump']]) {
  const el = $(id);
  const set = (v) => (e) => { e.preventDefault(); sound.unlock(); touchState[key] = v; el.classList.toggle('on', v); syncKeys(); };
  el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); set(true)(e); });
  el.addEventListener('pointerup', set(false)); el.addEventListener('pointercancel', set(false)); el.addEventListener('lostpointercapture', set(false));
}
if (isTouch) $('touch').hidden = false;

function setTool(tool) {
  game.tool = tool;
  $('toolPen').setAttribute('aria-pressed', tool === 'pen');
  $('toolEraser').setAttribute('aria-pressed', tool === 'eraser');
  $('cursorPen').toggleAttribute('hidden', tool !== 'pen');
  $('cursorEraser').toggleAttribute('hidden', tool !== 'eraser');
  sound.click();
}
function clearAll() { drawing.clearAll(); sound.clear(); }
$('toolPen').onclick = () => setTool('pen');
$('toolEraser').onclick = () => setTool('eraser');
$('toolBroom').onclick = () => clearAll();

// ---------------- Ekranlar ----------------
const screens = ['start', 'dead', 'menu', 'chapters', 'win', 'chestOffer', 'market', 'stageDone', 'daily', 'wheel'];
const panels = ['daily', 'wheel'];                   // başlangıç ekranının üstünde açılan paneller
const panelOpen = () => panels.some(p => !$(p).hidden);
function openScreen(id) {
  if (id === 'market') { openMarket(); return; }
  for (const s of screens) $(s).hidden = s !== id;
  if (['menu', 'chapters', 'chestOffer'].includes(id)) game.mode = 'pause';
  if (id === 'chapters') renderChapterCards();
  pointer.down = false; drawing.end();
  keys.clear(); syncKeys();
  sound.click();
}
function closeScreens() {
  for (const s of screens) $(s).hidden = true;
  if (!level) return;
  game.mode = bike && bike.crashed ? 'dead' : 'play';
  $('hud').hidden = false;
  if (game.mode === 'dead') $('dead').hidden = false;
}
function openPanel(id) {
  $(id).hidden = false; sound.click();
  if (id === 'daily') rewards.renderDaily();
  if (id === 'wheel') { rewards.drawWheel(); rewards.renderWheel(); }
}
function closePanel() { for (const p of panels) $(p).hidden = true; refreshStartBadges(); sound.click(); }
function continueStage() {
  if (game.mode !== 'stage') return;
  $('stageDone').hidden = true;
  closeScreens();
}

// ---------------- Market (4 sekme) ----------------
const showroom = new Showroom();
const TABS = {
  bikes: { list: BIKES, owned: 'bikes', sel: 'bike', cur: 'coins', key: 'bike', icon: '#i-bike2', color: (b) => b.colors.frame },
  pens: { list: PENS, owned: 'pens', sel: 'pen', cur: 'coins', key: 'pen', icon: '#i-pencil', color: (p) => p.front || '#ff4fa8' },
  outfits: { list: OUTFITS, owned: 'outfits', sel: 'outfit', cur: 'stars', key: 'fit', icon: '#i-shirt', color: (o) => o.shirt },
  trails: { list: TRAILS, owned: 'trails', sel: 'trail', cur: 'coins', key: 'trail', icon: '#i-sparkle', color: (tr) => tr.colors?.[0] || '#b9c2cc' },
};
let mkTab = 'bikes', mkIdx = 0, mkReturn = 'start', mkDirty = false;
function openMarket(tab = mkTab) {
  mkReturn = game.mode === 'start' ? 'start' : 'game';
  for (const s of screens) $(s).hidden = s !== 'market';
  $('hud').hidden = true; $('labels').hidden = true;
  game.mode = 'market';
  pointer.down = false; drawing.end(); keys.clear(); syncKeys();
  selectTab(tab);
  walletHud(); sound.click();
}
function closeMarket() {
  $('market').hidden = true; $('labels').hidden = false;
  if (mkReturn === 'start') { game.mode = 'start'; $('start').hidden = false; }
  else {
    if (mkDirty && level && bike && !bike.finished) spawnAt(game.cpIdx);   // bisiklet/kostüm değiştiyse aynı kontrol noktasında yeniden doğ
    closeScreens();
  }
  mkDirty = false;
  sound.click();
}
function selectTab(tab) {
  mkTab = tab;
  const T = TABS[tab];
  mkIdx = Math.max(0, T.list.findIndex(x => x.id === save[T.sel]));
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === tab));
  buildMarketGrid(); showItem(mkIdx);
}
function buildMarketGrid() {
  const T = TABS[mkTab], grid = $('mkGrid');
  grid.replaceChildren();
  T.list.forEach((item, i) => {
    const btn = document.createElement('button');
    const owned = save[T.owned].includes(item.id), sel = save[T.sel] === item.id;
    btn.className = 'mk-card' + (i === mkIdx ? ' on' : '') + (sel ? ' sel' : '');
    btn.style.setProperty('--bc', T.color(item));
    btn.innerHTML = `<svg><use href="${T.icon}"/></svg><span class="nm">${t(`${T.key}.${item.id}`)}</span>` +
      (sel ? `<span class="tag">${t('sel.tag')}</span>` : owned ? `<span class="tag own">${t('owned')}</span>` : `<span class="tag price"><svg><use href="${T.cur === 'stars' ? '#i-star' : '#i-coin'}"/></svg>${item.price}</span>`);
    btn.onclick = () => { mkIdx = i; showItem(i); buildMarketGrid(); sound.click(); };
    grid.appendChild(btn);
  });
}
const STAT_KEYS = ['speed', 'accel', 'jump', 'grip'];
function showItem(i) {
  const T = TABS[mkTab], item = T.list[i];
  const bikeDef = mkTab === 'bikes' ? item : currentBike();
  const outfit = mkTab === 'outfits' ? item : currentOutfit();
  showroom.show(bikeDef, outfit, { pen: mkTab === 'pens' ? item : null, trail: mkTab === 'trails' ? item : null });
  $('mkName').textContent = t(`${T.key}.${item.id}`);
  $('mkDesc').textContent = t(`${T.key}.${item.id}.d`);
  $('mkStats').hidden = mkTab !== 'bikes';
  if (mkTab === 'bikes') $('mkStats').innerHTML = STAT_KEYS.map(k => `<div class="st"><span>${t('st.' + k)}</span><i>${'<b></b>'.repeat(item.stats[k])}${'<u></u>'.repeat(5 - item.stats[k])}</i></div>`).join('');
  const buy = $('mkBuy'), owned = save[T.owned].includes(item.id), wallet = T.cur === 'stars' ? save.starBank : save.coins;
  buy.classList.remove('shake');
  if (save[T.sel] === item.id) { buy.className = 'btn gray'; buy.textContent = t('selected'); }
  else if (owned) { buy.className = 'btn green'; buy.textContent = t('select'); }
  else {
    buy.className = 'btn blue' + (wallet < item.price ? ' poor' : '');
    buy.innerHTML = `${t('buy')} <span class="pc"><svg><use href="${T.cur === 'stars' ? '#i-star' : '#i-coin'}"/></svg>${item.price}</span>`;
  }
}
function buySelect() {
  const T = TABS[mkTab], item = T.list[mkIdx], buy = $('mkBuy');
  if (save[T.sel] === item.id) return;
  if (!save[T.owned].includes(item.id)) {
    const field = T.cur === 'stars' ? 'starBank' : 'coins';
    if (save[field] < item.price) {
      buy.classList.remove('shake'); void buy.offsetWidth; buy.classList.add('shake');
      sound.empty(); toast(t(T.cur === 'stars' ? 'need.stars' : 'need.coins', { n: item.price - save[field] }));
      return;
    }
    save[field] -= item.price; save[T.owned].push(item.id);
    sound.chestOpen();
    toast(t('got.item', { name: t(`${T.key}.${item.id}`) }));
  } else sound.click();
  save[T.sel] = item.id; persist();
  if (mkTab === 'pens') drawing.setPen(item);
  if (mkTab === 'bikes' || mkTab === 'outfits') mkDirty = true;
  walletHud(); showItem(mkIdx); buildMarketGrid();
}
$('mkClose').onclick = closeMarket;
$('mkBuy').onclick = buySelect;
$('mkPrev').onclick = () => { const n = TABS[mkTab].list.length; mkIdx = (mkIdx + n - 1) % n; showItem(mkIdx); buildMarketGrid(); sound.click(); };
$('mkNext').onclick = () => { const n = TABS[mkTab].list.length; mkIdx = (mkIdx + 1) % n; showItem(mkIdx); buildMarketGrid(); sound.click(); };
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { selectTab(b.dataset.tab); sound.click(); });

// ---------------- Günlük ödül ve çark ----------------
const rewards = new Rewards({ save, persist, give, ads: () => rewardedAd(), sound, toast, $ });
function refreshStartBadges() {
  $('dailyDot').hidden = !rewards.canClaimDaily();
  $('wheelDot').hidden = !rewards.wheelState().free;
}
$('btnDaily').onclick = () => { sound.unlock(); openPanel('daily'); };
$('btnWheel').onclick = () => { sound.unlock(); openPanel('wheel'); };
$('btnClaim').onclick = () => rewards.claimDaily(false);
$('btnClaim2x').onclick = () => rewards.claimDaily(true);
$('btnSpin').onclick = () => rewards.spin(false);
$('btnSpinAd').onclick = () => rewards.spin(true);

// ---------------- Düğmeler ----------------
$('btnMarket').onclick = () => openMarket();
$('btnMarket2').onclick = () => { sound.unlock(); openMarket(); };
$('btnMenuMarket').onclick = () => openMarket();
$('btnWatch').onclick = () => watchChestAd();
$('btnNoThanks').onclick = () => { if (offerChest) offerChest.declined = true; offerChest = null; closeScreens(); sound.click(); };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => (panels.includes(b.closest('.screen')?.id) ? closePanel() : closeScreens()));
$('btnMenu').onclick = () => openScreen('menu');
$('btnChapters').onclick = () => openScreen('chapters');
$('btnReset').onclick = () => { sound.click(); respawn(); };
$('btnResume').onclick = closeScreens;
$('btnStageNext').onclick = () => continueStage();
$('btnRestart').onclick = () => restart();
$('btnClear').onclick = () => { try { localStorage.removeItem(SAVE_KEY); } catch { /* yoksay */ } GhostStore.clear(); location.reload(); };
$('btnRespawn').onclick = () => respawn();
// Engeli atla: ödüllü reklam karşılığı (bedava olursa ekonomi ve zorluk anlamsızlaşır)
$('btnSkip').onclick = async () => {
  const ok = await rewardedAd();
  if (!ok) { toast(t('ad.fail')); return; }
  game.cpIdx = Math.min(game.cpIdx + 1, level.cps.length - 1);
  reachFlags(); prog().cp = game.cpIdx; persist(); respawn();
};
$('btnAgain').onclick = () => restart();
$('btnNext').onclick = async () => { await loadChapter(Math.min(chapterIdx + 1, CHAPTERS.length - 1), 0); startGame(); };
$('btnPlay').onclick = () => startGame();

// Her düğme tıklanışında geçiş reklamı denenir (sahibinin isteği: Oyna, Tekrar Dene… tüm düğmeler);
// SDK kendi sıklık sınırını uygular, oyun tarafında süre kapısı yok. Reklam gelirse SDK_GAME_PAUSE oyunu
// dondurur; gelmezse düğmenin işi hiç kesilmeden sürer. Hariç: ödüllü akışın düğmeleri (arkasından ödüllü
// reklam gelir; önce geçiş istemek SDK sayacını başlatıp ödülü düşürür) ve oyun içi kontroller (araçlar,
// dokunmatik pedal/zıplama tuşları).
const NO_INTERSTITIAL = '#btnWatch, #btnSkip, #btnSpinAd, #btnClaim2x, #adClose, #touch, #touch *, .tool';
$('app').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled || b.matches(NO_INTERSTITIAL)) return;
  Ads.interstitial(b.id || 'button');
}, true);

function bindToggle(ids, key, apply) {
  const els = ids.map($);
  const paint = () => els.forEach(el => el.setAttribute('aria-pressed', save[key]));
  els.forEach(el => el.onclick = () => { save[key] = !save[key]; apply(save[key]); persist(); paint(); sound.unlock(); sound.click(); });
  paint();
}
bindToggle(['tgSound', 'tgSound2'], 'sound', v => sound.setOn(v));
bindToggle(['tgMusic', 'tgMusic2'], 'music', v => sound.setMusic(v));
bindToggle(['tgGhost'], 'ghost', v => { ghost.set(v ? GhostStore.get(ghostId(game.stage)) : null); paintSettings(); });
$('tgQuality').onclick = () => { save.quality = { auto: 'high', high: 'low', low: 'auto' }[save.quality]; persist(); location.reload(); };
for (const id of ['btnLang', 'btnLang2']) $(id).onclick = () => { save.lang = LANGS[(LANGS.indexOf(getLang()) + 1) % LANGS.length]; persist(); setLang(save.lang); relabel(); sound.click(); };
function paintSettings() {
  $('qualityText').textContent = t('quality.' + save.quality) + (save.quality === 'auto' ? ` (${t('quality.is.' + Q.name)})` : '');
  $('ghostText').textContent = t(save.ghost ? 'ghost' : 'ghost.off');
}
// dil değişince dinamik metinleri de yenile
function relabel() {
  applyDom(); paintSettings();
  if (level) { buildLabels(); updateStageHud(); level.redrawTexts(); }
  backdrop?.redrawTexts();
  if (!$('market').hidden) { buildMarketGrid(); showItem(mkIdx); }
  if (!$('daily').hidden) rewards.renderDaily();
  if (!$('wheel').hidden) { rewards.drawWheel(); rewards.renderWheel(); }
  if (!$('chapters').hidden) renderChapterCards();
}

function reachFlags() { level.cps.forEach((c, i) => c.flag.userData.setActive(i <= game.cpIdx)); }

// ---------------- Dünya/etap yükleme ----------------
const TIPS = ['tip.1', 'tip.2', 'tip.3', 'tip.4', 'tip.5'];
// yükleme ekranının çizilmesi için bir kare bekle (sekme arka plandaysa kare gelmez → kısa zaman aşımı)
const nextFrame = () => new Promise(r => { requestAnimationFrame(() => r()); setTimeout(r, 60); });
// stageStart: null = kayıttan devam, sayı = o etabın başından başla
async function loadChapter(i, stageStart = null) {
  const overlay = $('loading');
  $('loadTip').textContent = t(TIPS[(Math.random() * TIPS.length) | 0]);
  overlay.hidden = false;
  if (!game.onStep) { await nextFrame(); await nextFrame(); }
  chapterIdx = i; chapter = CHAPTERS[i];
  save.ch = i; persist();
  pointer.down = false;
  drawing.reset();
  if (bike) { bike.vis.dispose(scene); bike.destroy(); bike = null; bikeVis = null; }
  level?.dispose(); backdrop?.dispose(); fx.clear();
  level = new Level(world, scene, chapter, levelHooks);
  backdrop = new Backdrop(scene, level, { theme: chapter.theme, density: Q.density, snow: Q.snow });
  hemi.groundColor.set(backdrop.hemiGround);
  sound.setTheme(chapter.theme);
  buildLabels(); buildProgressTicks();
  const p = prog();
  game.stars = new Set(p.stars);
  game.cpIdx = stageStart === null ? Math.min(p.cp, level.cps.length - 1) : level.stages[stageStart].from;
  game.time = 0; game.deaths = 0; game.winT = -1; game.runCoins = 0;
  reachFlags();
  for (const s of level.stars) if (game.stars.has(s.idx)) { s.taken = true; s.m.visible = false; s.b.setActive(false); }
  const opened = new Set(p.chests || []);
  for (const c of level.chests) if (opened.has(c.id)) { c.opened = true; c.openK = 1; c.vis.userData.setOpen(1); }
  walletHud();
  game.stage = -1;
  spawnAt(game.cpIdx);
  if (!game.onStep) renderer.compile(scene, camera);
  overlay.hidden = true;
}

function startGame() {
  sound.unlock();
  for (const s of screens) $(s).hidden = true;
  $('hud').hidden = false;
  game.mode = 'play';
  spawnAt(game.cpIdx);
  toast(game.cpIdx === 0 ? t('hello.' + chapter.id) : t('continue.saved'));
}
function respawn() {
  for (const s of screens) $(s).hidden = true;
  game.mode = 'play';
  spawnAt(game.cpIdx);
}
async function restart() {
  const p = prog(); p.cp = 0; p.stars = []; p.chests = p.chests || []; persist();
  await loadChapter(chapterIdx, 0);
  startGame();
}

// Dünya kartları: her dünyanın 5 etap noktası; ulaşılmış etaba tıklayınca oradan başlar
function renderChapterCards() {
  document.querySelectorAll('[data-chapter]').forEach(card => {
    const ch = +card.dataset.chapter, id = CHAPTERS[ch].id, p = save.prog[id] || {};
    const dots = card.querySelector('.stages'); dots.replaceChildren();
    for (let s = 0; s < STAGES; s++) {
      const b = document.createElement('button');
      const reached = s <= (p.stage || 0), best = p.bests?.[s];
      b.className = 'sdot' + (best ? ' done' : '') + (reached ? '' : ' locked');
      b.textContent = s + 1;
      b.title = best ? fmtTime(best) : '';
      b.onclick = async (e) => {
        e.stopPropagation();
        if (!reached) return;
        await loadChapter(ch, s); startGame();
      };
      dots.appendChild(b);
    }
    card.onclick = async () => { await loadChapter(ch); startGame(); };
  });
}

let toastTimer = 0;
function toast(text) {
  if (game.onStep) return;
  const el = $('toast');
  el.textContent = text; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 1600);
}
const fmtTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

// ---------------- HUD ----------------
function updateInk() {
  const f = drawing.inkFrac;
  $('inkRect').setAttribute('width', 50 + f * 478);   // kalem gövdesi (50) → uç (528)
  $('inkText').textContent = `${Math.ceil(drawing.ink)}`;
  $('inkBar').classList.toggle('low', f < 0.2);
}
updateInk();

let labelEls = [];
function buildLabels() {
  for (const el of labelEls) el.remove();   // sandık sayacı ve uçan altınlar aynı katmanda kalır
  labelEls = level.labels.map(l => {
    const el = document.createElement('div');
    el.className = 'wlabel';
    el.textContent = t(isTouch && has(l.key + '_t') ? l.key + '_t' : l.key);
    $('labels').appendChild(el);
    return el;
  });
}
function updateLabels() {
  const w = innerWidth, h = innerHeight;
  level.labels.forEach((l, i) => {
    _v.set(l.x, l.y, 0).project(camera);
    const el = labelEls[i];
    const on = game.mode !== 'start' && _v.z < 1 && Math.abs(_v.x) < 1.4 && Math.abs(_v.y) < 1.3;
    if (!on) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
    el.style.display = '';
    el.style.transform = `translate(${(_v.x * 0.5 + 0.5) * w}px, ${(-_v.y * 0.5 + 0.5) * h}px) translate(-50%, -50%)`;
  });
}

function updateChestTimer() {
  const el = $('chestTimer');
  const c = game.mode === 'play' && level.chests.find(k => k.t > 0 && !k.opened);
  if (!c) { if (!el.hidden) el.hidden = true; return; }
  _v.set(c.x, c.y + 3.1, 0).project(camera);
  el.hidden = false;
  el.style.transform = `translate(${(_v.x * 0.5 + 0.5) * innerWidth}px, ${(-_v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -50%)`;
  const left = Math.max(1, Math.ceil(3 - c.t));
  const num = $('chestNum');
  if (num.textContent !== String(left)) { num.textContent = left; num.classList.remove('tick'); void num.offsetWidth; num.classList.add('tick'); sound.click(); }
  el.style.setProperty('--p', `${(c.t / 3) * 360}deg`);
}

// ilerleme çubuğu: tüm dünya, etap sınırları çentikli
function buildProgressTicks() {
  const box = $('progTicks'); box.replaceChildren();
  const x0 = level.cps[0].x, x1 = level.finishX;
  for (const s of level.stages.slice(0, -1)) {
    const tick = document.createElement('i');
    tick.style.left = `${((s.x1 - x0) / (x1 - x0)) * 100}%`;
    box.appendChild(tick);
  }
}
function updateStageHud() {
  if (!level) return;
  $('stageChip').textContent = t('stage.of', { n: Math.max(0, game.stage) + 1, total: STAGES });
}
function updateProgress() {
  if (!bike) return;
  const x0 = level.cps[0].x, x1 = level.finishX;
  const k = Math.max(0, Math.min(1, (bike.pos.x - x0) / (x1 - x0)));
  $('progFill').style.width = `${k * 100}%`;
  $('progHead').style.left = `${k * 100}%`;
  const st = game.time - game.stageStart, best = prog().bests?.[game.stage];
  const txt = fmtTime(Math.max(0, st)) + (best ? ` / ${fmtTime(best)}` : '');
  const tm = $('timer'); if (tm.textContent !== txt) tm.textContent = txt;
}

const cursorEl = $('cursor');
function updateCursor() {
  const show = !isTouch && game.mode === 'play' && pointer.inside;
  cursorEl.toggleAttribute('hidden', !show);   // SVG öğesinde .hidden özelliği yoktur
  document.body.classList.toggle('drawing', show);
  if (show) {
    const tilt = pointer.down ? -6 + Math.sin(game.t * 40) * 3 : 0;
    cursorEl.style.transform = `translate(${pointer.x - 6}px, ${pointer.y - 114}px) rotate(${tilt}deg)`;
  }
}

// Öğretici el: oyuncu hiç çizmediyse ilk çizim ipucunun üstünde "buraya çiz" hareketi yapar
function updateHand() {
  const el = $('hand');
  if (save.tut.drawn || game.mode !== 'play' || !bike) { if (!el.hidden) el.hidden = true; return; }
  if (drawing.strokes.length) { save.tut.drawn = true; persist(); el.hidden = true; return; }
  const h = level.hints.find(g => g.userData.pts && g.userData.x > bike.pos.x - 2 && g.userData.x - bike.pos.x < 20);
  if (!h) { if (!el.hidden) el.hidden = true; return; }
  const [a, b] = h.userData.pts, k = Math.min(1, ((game.t % 1.8) / 1.3));
  _v.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 0).project(camera);
  const sx = (_v.x * 0.5 + 0.5) * innerWidth, sy = (-_v.y * 0.5 + 0.5) * innerHeight;
  if (sx > innerWidth - 60) { if (!el.hidden) el.hidden = true; return; }   // ekran dışındaysa gösterme
  el.hidden = false;
  el.style.transform = `translate(${sx}px, ${sy}px)`;
  el.classList.toggle('press', k > 0.02 && k < 1);
}

// ---------------- Kamera ----------------
const camState = { x: 0, y: 2, lx: 0, snap: true };
function updateCamera(dt) {
  if (!bike) return;
  const p = bike.vis.chassis.position, v = bike.vel;
  // yatayda görünen genişlik ≥16.4 m; dikey ekranda 16.4 → 12 m'ye iner (bisiklet çok küçülmesin)
  const a = camera.aspect, TAN = 0.728;   // 2·tan(20°)
  const viewW = a >= 1 ? 15.5 * TAN * Math.max(a, 1.45) : 12 + Math.max(0, Math.min(1, (a - 0.45) / 0.55)) * 4.4;
  const dist = (viewW / (TAN * a)) * (isTouch && a >= 1 ? 0.95 : 1) * game.zoom;
  const portraitLift = a < 1 ? dist * TAN * 0.07 : 0;   // dikeyde alt kontroller yer kapladığı için bisikleti biraz yukarı al
  const look = Math.max(-2, Math.min(4.5, v.x * 0.4));
  camState.lx += (look - camState.lx) * Math.min(1, dt * 2);
  // dokunmatikte alt araç çubuğu ekranı kapladığı için kamera biraz aşağı bakar → bisiklet yukarıda kalır
  const tx = p.x + (2.5 + camState.lx) * game.zoom, ty = p.y + 0.45 + ((isTouch ? -0.4 : 0.95) - portraitLift) * game.zoom;
  if (camState.snap || game.mode === 'start') { camState.x = tx; camState.y = ty; camState.snap = false; }
  camState.x += (tx - camState.x) * Math.min(1, dt * 5);
  camState.y += (ty - camState.y) * Math.min(1, dt * 3.2);
  let cx = camState.x;
  const cy = camState.y;
  if (game.mode === 'start') cx += Math.sin(game.t * 0.3) * 1.5;
  camera.position.set(cx - 1.4 * game.zoom, cy + 2.2 * game.zoom, dist);
  camera.lookAt(cx, cy, 0);
  sun.position.set(cx - 10, cy + 24, 16);
  sun.target.position.set(cx, cy - 2, 0);
}

// ---------------- Döngü ----------------
function stepGame() {
  const playing = game.mode === 'play';
  const inp = playing ? input : { left: false, right: false, jump: false };
  bike.pre();
  bike.control(inp, STEP);
  world.step(STEP, 8, 3);
  level.step(STEP, bike);
  bike.post(STEP);
  if (playing && !bike.crashed && !bike.finished) {
    game.time += STEP;
    recorder.push(STEP, bike);
    const cp = level.cps[game.cpIdx];
    if (bike.pos.y < Math.min(cp.y, level.minY) - 12 || bike.pos.y < cp.y - 16) { bike.grace = 0; killBike('void'); }
    updateChests(STEP);
  }
  if (bike.crashed && game.deadT >= 0) {
    game.deadT += STEP;
    if (game.deadT > 0.8 && game.mode === 'play') { game.mode = 'dead'; $('dead').hidden = false; }
  }
  if (game.winT >= 0) {
    game.winT += STEP;
    if (game.winT > 1.6 && game.mode === 'play') {
      game.mode = 'win'; game.winT = -1;
      $('winStars').textContent = `${game.stars.size}/${level.stars.length}`;
      $('winTime').textContent = fmtTime(game.time);
      $('winDeaths').textContent = `${game.deaths}`;
      $('winCoins').textContent = `+${game.runCoins}`;
      $('btnNext').hidden = chapterIdx >= CHAPTERS.length - 1;
      $('win').hidden = false;
    }
  }
  game.onStep?.(STEP);
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (Ads.frozen) { last = now; return; }   // reklam ekranda: fizik, çizim ve render tamamen durur
  const dtRaw = (now - last) / 1000, dt = Math.min(0.1, dtRaw); last = now;
  dprGov.update(dtRaw);
  game.t += dt;
  if (!level || !bike) return;

  // çizim: kamera kayarken sabit parmak/fare de doğru dünya noktasını izler
  let drawSpeed = 0;
  if (pointer.down && game.mode === 'play') {
    const w = toWorld(pointer.x, pointer.y);
    if (w) {
      if (game.tool === 'pen') drawing.move(w); else drawing.eraseAt(w);
      if (pointer.lastWorld && game.tool === 'pen' && drawing.last) drawSpeed = Math.hypot(w.x - pointer.lastWorld.x, w.y - pointer.lastWorld.y) / Math.max(dt, 1e-3);
      pointer.lastWorld = w;
    }
  }
  pointer.drawSpeed += (drawSpeed - pointer.drawSpeed) * 0.3;

  if (game.mode === 'market') {
    showroom.render(renderer, dt, innerWidth, innerHeight, document.body.classList.contains('compact') || document.body.classList.contains('portrait'));
    return;
  }
  if (game.mode === 'play' || game.mode === 'start' || game.mode === 'dead' || game.mode === 'win') {
    game.acc += dt * game.timeScale;
    let n = 0;
    const maxSteps = 5 * game.timeScale;
    while (game.acc >= STEP && n < maxSteps) { stepGame(); game.acc -= STEP; n++; }
    if (n >= maxSteps) game.acc = 0;
  }
  const alpha = game.mode === 'pause' || game.mode === 'stage' ? 1 : game.acc / STEP;

  const aim = pointer.down && game.tool === 'pen' && game.mode === 'play' ? toWorld(pointer.x, pointer.y) : null;
  bike.render(alpha, game.t, dt, aim ? { x: aim.x, y: aim.y } : null);
  level.render(game.t, dt, alpha, camera.position.x);
  for (const c of level.chests) if (c.opened && c.openK < 1) { c.openK = Math.min(1, c.openK + dt * 2.5); c.vis.userData.setOpen(1 - Math.pow(1 - c.openK, 3)); }
  ghost.update(game.mode === 'start' ? -1 : game.time - game.stageStart);
  updateCamera(dt);
  backdrop.update(camera, game.t, dt);

  if (game.mode === 'play' && bike.grounded && Math.abs(bike.vel.x) > 1.5) {
    const r = bike.rw.getPosition(), R = bike.def.phys.R, tr = byId(TRAILS, save.trail);
    if (tr.colors && Math.random() < Math.min(1, Math.abs(bike.vel.x) * 0.09)) {
      fx.emit(r.x - 0.2, r.y - R * 0.6, (Math.random() - 0.5) * 0.8, -bike.vel.x * 0.15, tr.rise * (0.4 + Math.random()), 0,
        { life: 0.8, size: tr.size, color: tr.colors[(Math.random() * tr.colors.length) | 0], grav: tr.kind === 1 ? 4 : -0.3, kind: tr.kind });
    } else if (Math.abs(bike.vel.x) > 4 && Math.random() < 0.35) {
      fx.emit(r.x - 0.2, r.y - 0.3, (Math.random() - 0.5) * 1.2, -bike.vel.x * 0.1, 0.6 + Math.random(), 0, { life: 0.5, size: 0.35, color: '#ffffff', alpha: 0.7, grav: -1 });
    }
  }
  // final etabı ve bitiş: havai fişekler
  if (level.finaleX && bike.pos.x > level.finaleX - 10 && (game.mode === 'play' || game.mode === 'win')) {
    game.fireT -= dt;
    if (game.fireT <= 0) {
      game.fireT = 0.35 + Math.random() * 0.5;
      const fxX = bike.pos.x + 6 + Math.random() * 22, fxY = bike.pos.y + 7 + Math.random() * 7;
      const col = ['#ff4fa8', '#ffd21a', '#27c8ff', '#3fd84a', '#9c5cff', '#ff9a1f'][(Math.random() * 6) | 0];
      fx.burst(fxX, fxY, 36, 9, { life: 1.1, size: 0.34, color: col, grav: 3, kind: Math.random() < 0.4 ? 2 : 0 });
      sound.firework();
    }
  }
  fx.update(dt);
  sound.update(dt, game.mode === 'play' ? pointer.drawSpeed : 0, Math.abs(bike.vel.x), bike.grounded && game.mode === 'play');

  updateLabels();
  updateChestTimer();
  updateProgress();
  updateCursor();
  updateHand();
  renderer.render(scene, camera);
}

// ---------------- Başlangıç ----------------
applyDom(); paintSettings();
walletHud();
refreshStartBadges();
loadChapter(Math.min(save.ch || 0, CHAPTERS.length - 1)).then(() => {
  // GM inceleme şartı: ilk reklam oyun yüklenir yüklenmez (yükleme perdesi kalktıktan sonra).
  // SDK henüz hazır değilse GM adaptörü bu bayrağı SDK_READY'de okur. Diğer portallar olayı yok sayar.
  window.__OYUN_YUKLENDI = true;
  window.dispatchEvent(new CustomEvent('oyun-yuklendi'));
});
requestAnimationFrame(frame);

// Hata ayıklama ve otomatik test için
window.__game = {
  THREE, game, Ads, sound, get level() { return level; }, loadChapter, drawing, save, BIKES, openMarket, renderer, world, camera, input, INK,
  get bike() { return bike; }, spawnAt, startGame, respawn, toWorld, setLang: (l) => { save.lang = l; setLang(l); relabel(); }, persist,
  // test: çizim yapmadan n fizik adımı (sekme arka plandayken de çalışır)
  sim: (n) => { for (let i = 0; i < n && game.onStep; i++) if (game.mode === 'play' || game.mode === 'dead' || game.mode === 'win') stepGame(); else break; },
  selectBike: (id) => { if (!save.bikes.includes(id)) save.bikes.push(id); save.bike = id; if (level) spawnAt(game.cpIdx); },
};
