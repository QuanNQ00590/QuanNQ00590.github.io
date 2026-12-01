
/* Prompt 11: Deeper Security Systems + Networked Counterplay */
(() => {
'use strict';

/* ---------- helpers ---------- */
const TAU = Math.PI * 2;
let booting = true;
const BUILD_ID = 'hc-gd-audit-20261004-1';
const diagnostics = (() => {
  const events=[], errors=[], frames=[];
  const enabled = new URLSearchParams(location.search).get('hcDebug') === '1';
  const push=(a,v,n)=>{a.push(v);if(a.length>n)a.splice(0,a.length-n);};
  function event(name,data={}){push(events,{name,at:Math.round(performance.now()),...data},160);}
  function error(err,context={}){const item={message:String(err&&err.message||err),stack:String(err&&err.stack||''),...context};push(errors,item,30);console.error('[Heist Crew]',item);}
  function frame(ms){if(enabled)push(frames,ms,3600);}
  const snapshot=()=>({build:BUILD_ID,events:events.slice(),errors:errors.slice(),frameIntervals:frames.slice(),viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},userAgent:navigator.userAgent});
  window.HeistDiagnostics=Object.freeze({snapshot});
  event('load');return {event,error,frame,enabled};
})();
let saveDurable=true;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const angNorm = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const turnTo = (from, to, max) => from + clamp(angNorm(to - from), -max, max);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
const fmtTime = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const fmtMoney = v => { const a = Math.abs(v), s = v < 0 ? '\u2212$' : '$'; return s + (a >= 999500 ? (a >= 9950000 ? Math.round(a / 1e6) : Math.round(a / 1e5) / 10) + 'M' : a >= 1000 ? Math.round(a / 1000) + 'K' : Math.round(a)); };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const sysReduceMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
let reduceMotion = sysReduceMotion;
const FD = '"HC Display", "Arial Black", sans-serif';
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
};
/* player settings: motion follows the system unless the player picks a side */
const settings = Object.assign({ motion: 'auto', shake: true, lowGraphics: false }, store.get('hc_settings', null) || {});
function sanitizeSettings(){
  if(!['auto','reduce','full'].includes(settings.motion)) settings.motion='auto';
  if(typeof settings.shake!=='boolean') settings.shake=true;
  if(typeof settings.lowGraphics!=='boolean') settings.lowGraphics=false;
}
function applySettings() {
  sanitizeSettings();
  reduceMotion = settings.motion === 'reduce' || (settings.motion === 'auto' && sysReduceMotion);
  document.documentElement.classList.toggle('rm', reduceMotion);
}
function saveSettings() { store.set('hc_settings', settings); applySettings(); }
applySettings();

/* ---------- sound: a tiny synth, no audio files ---------- */
const Sound = (() => {
  let ac = null, master = null, noiseBuf = null;
  let muted = store.get('hc_muted', false), adMute = false;
  const vol = () => (muted || adMute) ? 0 : 0.45;
  function ensure() {
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ac = new AC();
        master = ac.createGain(); master.gain.value = vol(); master.connect(ac.destination);
        noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.6), ac.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') { const resumed=ac.resume();if(resumed&&resumed.catch)resumed.catch(()=>{}); }
    } catch (e) { ac = null; }
  }
  function tone(freq, dur, type, vol, slide, delay) {
    if (!ac || muted || adMute) return;
    try {
      const t = ac.currentTime + (delay || 0);
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur + 0.03);
    } catch (e) { /* ignore */ }
  }
  function noise(dur, vol, freq, delay) {
    if (!ac || muted || adMute || !noiseBuf) return;
    try {
      const t = ac.currentTime + (delay || 0);
      const s = ac.createBufferSource(); s.buffer = noiseBuf;
      const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 1500;
      const g = ac.createGain();
      g.gain.setValueAtTime(vol || 0.3, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(master);
      s.start(t); s.stop(t + dur + 0.03);
    } catch (e) { /* ignore */ }
  }
  let hornId = 'classic';
  const horns = {
    classic() { tone(370, 0.26, 'square', 0.16); tone(466, 0.26, 'square', 0.12); tone(370, 0.22, 'square', 0.16, 0, 0.3); tone(466, 0.22, 'square', 0.12, 0, 0.3); },
    jingle() { [784, 988, 1175, 988, 1319].forEach((f, i) => tone(f, 0.14, 'triangle', 0.2, 0, i * 0.1)); },
    duck() { tone(640, 0.13, 'square', 0.11, 280); tone(640, 0.16, 'square', 0.11, 320, 0.19); },
    tuba() { tone(147, 0.3, 'sawtooth', 0.2, -18); tone(110, 0.44, 'sawtooth', 0.22, -8, 0.3); },
    fanfare() { [523, 659, 784].forEach((f, i) => tone(f, 0.11, 'square', 0.1, 0, i * 0.09)); tone(1047, 0.38, 'square', 0.12, 0, 0.27); },
  };
  const sfx = {
    pow() { noise(0.16, 0.5, 900); tone(150, 0.16, 'sine', 0.4, -90); },
    crash() { noise(0.55, 0.6, 2600); tone(95, 0.3, 'sawtooth', 0.22, -45); },
    honk() { (horns[hornId] || horns.classic)(); },
    buy() { tone(988, 0.07, 'square', 0.09); tone(1319, 0.08, 'square', 0.09, 0, 0.07); tone(1760, 0.24, 'triangle', 0.18, 0, 0.14); noise(0.05, 0.1, 5200, 0.03); },
    nope() { tone(233, 0.14, 'square', 0.08, -40); },
    scan() { tone(1560, 0.05, 'square', 0.05); tone(1560, 0.05, 'square', 0.05, 0, 0.11); },
    cardOk() { tone(1175, 0.06, 'square', 0.07); tone(1568, 0.11, 'square', 0.07, 0, 0.07); },
    cardNo() { tone(196, 0.18, 'square', 0.08, -30); },
    dataTick() { tone(1700 + Math.random() * 500, 0.03, 'square', 0.035); },
    dataDone() { [880, 1175, 1568, 2093].forEach((f, i) => tone(f, 0.09, 'square', 0.07, 0, i * 0.06)); },
    grab() { tone(988, 0.08, 'triangle', 0.16); tone(1480, 0.2, 'triangle', 0.14, 0, 0.07); },
    chalDone() { [1319, 1760].forEach((f, i) => tone(f, 0.12, 'triangle', 0.14, 0, i * 0.08)); },
    chalFail() { tone(330, 0.22, 'triangle', 0.12, -120); },
    plan() { tone(700, 0.04, 'square', 0.05); },
    route() { noise(0.06, 0.07, 3000); tone(620, 0.09, 'triangle', 0.1, 240); },
    tick() { tone(1400, 0.035, 'square', 0.04); },
    hacked() { [660, 880, 1320].forEach((f, i) => tone(f, 0.11, 'square', 0.09, 0, i * 0.08)); },
    cash() { tone(1318, 0.09, 'triangle', 0.24); tone(1760, 0.3, 'triangle', 0.2, 0, 0.08); },
    spot() { tone(520, 0.12, 'square', 0.1, 380); },
    alarm() { tone(900, 0.4, 'sawtooth', 0.09, -320); },
    cuff() { tone(320, 0.26, 'square', 0.14, -190); noise(0.08, 0.2, 3000, 0.02); },
    jam() { tone(110, 0.36, 'sawtooth', 0.16); },
    toss() { noise(0.12, 0.14, 1800); },
    click() { tone(900, 0.03, 'square', 0.05); },
    pick() { tone(500, 0.07, 'triangle', 0.15, 220); },
    radio() { noise(0.1, 0.16, 2600); tone(1240, 0.06, 'square', 0.06, 0, 0.1); tone(1240, 0.06, 'square', 0.06, 0, 0.22); },
    radioOk() { noise(0.07, 0.12, 2200); tone(880, 0.07, 'triangle', 0.15, 0, 0.05); tone(1320, 0.14, 'triangle', 0.15, 0, 0.13); },
    open() { tone(320, 0.1, 'triangle', 0.14, 240); },
    boom() { noise(0.7, 0.5, 600); tone(62, 0.5, 'sine', 0.45, -20); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.2, 0, i * 0.12)); },
    lose() { [392, 349, 311, 262].forEach((f, i) => tone(f, 0.28, 'triangle', 0.17, 0, i * 0.18)); },
  };
  return {
    ensure, sfx,
    isMuted: () => muted,
    setMuted(m) { muted = m; store.set('hc_muted', m); if (master) master.gain.value = vol(); },
    setAdMute(m) { adMute = m; if (master) master.gain.value = vol(); },
    setHorn(id) { hornId = horns[id] ? id : 'classic'; },
    previewHorn(id) { ensure(); (horns[id] || horns.classic)(); },
  };
})();

/* ---------- the map ----------
   =  road          ,  sidewalk     %  hedge       u  dumpster
   #  wall          P  pillar/crate t  counter/desk
   :  lobby floor   .  staff floor  s  security    b  break room   v  vault
   K  staff door    B  back door    F  front doors V  vault door
   S  camera terminal   H  vault panel   $ / G  cash / gold bags        */
const TILE = 32;
const MAP = [
  '========================================',
  '========================================',
  '===,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
  '===,,,,,,,,uu,,,,,,,,,,,,,,,,,,,,,,,,,,,',
  '===,,,,##########B###############,,,,,,,',
  '===,,,,#ttbbbb#P....P#vvvvvvvvvv#,,,,,,,',
  '===,,,,#bbbbbb#......#v$v$vvvGvv#,,%%%,,',
  '===,,,,#bbbbbb.......#vvvvvvvvvv#,,%%%,,',
  '===,,,,#bbbbbb#....PP#v$v$vvvGvv#,,%%%,,',
  '===,,,,#bbbbbb#......#vvvvvvvvvv#,,,,,,,',
  '===,,,,####.######.######VV#H####,,,,,,,',
  '===,,,,#tssss#..................#,,,,,,,',
  '===,,,,#tssss#...P..............#,,,,,,,',
  '===,,,,#sssss....P......P.......#,,,,,,,',
  '===,,,,Ssssss#..........P.......#,,,,,,,',
  '===,,,,#sssss#.....tt.......tt..#,,,,,,,',
  '===,,,,#################K########,,,,,,,',
  '===,,,,#::::::::::::::::::::::::#,,,,,,,',
  '===,,,,#::::::::::::::::::::::::#,,,,,,,',
  '===,,,,#:::P::::P:::::tttttttttt#,,%%%,,',
  '===,,,,#:::P::::P:::::::::::::::#,,%%%,,',
  '===,,,,#::::::::::::::::::::::::#,,%%%,,',
  '===,,,,#::::::::::::::::::::::::#,,,,,,,',
  '===,,,,#::::::::::::::::::::::::#,,,,,,,',
  '===,,,,############FF############,,,,,,,',
  '===,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
  '===,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
  '========================================',
  '========================================',
  '========================================',
];
const MW = MAP[0].length, MH = MAP.length;
const grid = MAP.map(r => r.split(''));
const bagSpawns = [];
for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
  const c = grid[y][x];
  if (c === '$' || c === 'G') { bagSpawns.push({ x, y, type: c === 'G' ? 'gold' : 'cash' }); grid[y][x] = 'v'; }
}
const tileAt = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH) ? null : grid[y][x];
const tX = p => Math.floor(p / TILE);

/* ---------- 100 jobs: every bank is generated from its job number ---------- */
const BX0 = 7, BX1 = 32, BY0 = 4, BY1 = 24;
const FRAME = MAP.map(r => r.split('').map(c => (c === '$' || c === 'G') ? 'v' : c));
const zoneGrid = MAP.map(r => r.split('').map(() => 'out'));
const SPEC = { K: {}, B: {}, F: {}, V: {}, H: {}, S: {}, patrols: {}, cams: [], lasers: [], labels: [], rug: null, walt: null,
  managerRoute: [], inspectRoute: [], officeSide: 'left', theme: 0, atms: [], vault: { x0: 0, x1: 0 }, wA: 10, wB: 16, coffee: [10, 7] };
const SPOT = { K: { x: 0, y: 0 }, B: { x: 0, y: 0 }, throughK: { x: 0, y: 0 }, throughB: { x: 0, y: 0 }, panel: { x: 0, y: 0 },
  alley: { x: 0, y: 0 }, vaultC: { x: 0, y: 0 }, coffee: { x: 0, y: 0 } };
const LOW_FURN = new Set(['t', 'd', 'm', 'k', 'o', 'T', 'p', 'g', 'D', 'Z']);
const HARD = new Set(['#', 'P', '%', 'u', 't', 'S', 'H', 'd', 'm', 'k', 'o', 'T', 'p', 'x', 'f', 'r', 'g', 'D', 'Z', 'C', 'M']);
function mulberry(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function generateBank(seed, opts) {
  const R = mulberry(seed), ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
  const G = FRAME.map(r => r.slice()), Z = FRAME.map(r => r.map(() => 'out'));
  const set = (x, y, c, z) => { G[y][x] = c; if (z) Z[y][x] = z; };
  const fill = (x0, y0, x1, y1, c, z) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c, z); };
  const IX0 = BX0 + 1, IX1 = BX1 - 1, IY0 = BY0 + 1, IY1 = BY1 - 1;
  for (let y = BY0; y <= BY1; y++) for (let x = BX0; x <= BX1; x++) {
    const edge = x === BX0 || x === BX1 || y === BY0 || y === BY1;
    set(x, y, edge ? '#' : ':', edge ? 'wall' : 'lobby');
  }
  for (let x = 3; x < MW; x++) if (G[3][x] === 'u') G[3][x] = ',';
  const topH = opts.topH || pick([5, 6]), midH = opts.midH || pick([4, 5]);
  const wA = IY0 + topH, wB = wA + midH + 1;
  fill(IX0, wA, IX1, wA, '#', 'wall'); fill(IX0, wB, IX1, wB, '#', 'wall');
  // back row: vault, storage and break room in some order
  const order = opts.order || pick(['VHB', 'VBH', 'BHV', 'HBV', 'HVB', 'BVH']);
  let vw = ri(9, 11), hw = ri(5, 7), bw = 22 - vw - hw;
  while (bw < 4) { if (hw > 5) hw--; else vw--; bw = 22 - vw - hw; }
  const W = { V: vw, H: hw, B: bw }, rm = {};
  let cx = IX0;
  order.split('').forEach((k, i) => { rm[k] = { x0: cx, x1: cx + W[k] - 1 }; cx += W[k]; if (i < 2) { fill(cx, IY0, cx, wA - 1, '#', 'wall'); cx++; } });
  const V = rm.V, HL = rm.H, BK = rm.B;
  fill(V.x0, IY0, V.x1, wA - 1, 'v', 'vault'); fill(HL.x0, IY0, HL.x1, wA - 1, 'h', 'hall'); fill(BK.x0, IY0, BK.x1, wA - 1, 'b', 'break');
  const vMid = (V.x0 + V.x1) / 2, vaultSide = vMid < 16 ? 'left' : vMid > 23 ? 'right' : 'mid';
  const officeSide = opts.officeSide || (vaultSide === 'left' ? 'right' : vaultSide === 'right' ? 'left' : pick(['left', 'right']));
  // middle row: open office, security room at one end
  const oW = ri(5, 6);
  fill(IX0, wA + 1, IX1, wB - 1, '.', 'staff');
  const off = officeSide === 'left' ? { x0: IX0, x1: IX0 + oW - 1, wx: IX0 + oW, outX: BX0, inX: IX0, dir: 1 }
                                    : { x0: IX1 - oW + 1, x1: IX1, wx: IX1 - oW, outX: BX1, inX: IX1, dir: -1 };
  fill(off.x0, wA + 1, off.x1, wB - 1, 's', 'office');
  fill(off.wx, wA + 1, off.wx, wB - 1, '#', 'wall');
  const offDoorY = ri(wA + 2, wB - 2);
  set(off.wx, offDoorY, '.', 'staff');
  const sx0 = officeSide === 'left' ? off.wx + 1 : IX0, sx1 = officeSide === 'left' ? IX1 : off.wx - 1;
  // vault door (2 wide), crack panel 3 tiles to its right
  const vxLo = Math.max(V.x0 + 1, sx0 + 1), vxHi = Math.min(V.x1 - 4, sx1 - 4);
  if (vxLo > vxHi) return null;
  const vx = ri(vxLo, vxHi), hx = vx + 3;
  set(vx, wA, 'V', 'staff'); set(vx + 1, wA, 'V', 'staff'); set(hx, wA, 'H', 'wall');
  const doorCols = r => { const out = []; for (let x = r.x0; x <= r.x1; x++) if (x >= sx0 + 1 && x <= sx1 - 1 && x < vx - 1 || (x > hx + 1 && x >= sx0 + 1 && x <= sx1 - 1)) out.push(x); return out; };
  const hCols = doorCols(HL); if (!hCols.length) return null;
  const hallDoorX = pick(hCols); set(hallDoorX, wA, '.', 'staff');
  const adjHB = Math.abs(order.indexOf('H') - order.indexOf('B')) === 1;
  let breakDoorX = -1;
  if (adjHB) set(order.indexOf('H') < order.indexOf('B') ? HL.x1 + 1 : HL.x0 - 1, ri(IY0 + 1, wA - 2), 'h', 'hall');
  if (!adjHB || R() < 0.5) {
    const bCols = doorCols(BK).filter(x => Math.abs(x - hallDoorX) > 1);
    if (bCols.length) { breakDoorX = pick(bCols); set(breakDoorX, wA, '.', 'staff'); } else if (!adjHB) return null;
  }
  const bx = ri(HL.x0 + 1, HL.x1 - 1);
  set(bx, BY0, 'B', 'out');
  const dmp = clamp(bx > 20 ? ri(9, bx - 4) : ri(bx + 3, 29), 9, 29); G[3][dmp] = 'u'; G[3][dmp + 1] = 'u';
  // lobby: teller counter on one side, staff door behind it
  const counterSide = opts.counterSide || (R() < 0.7 ? (officeSide === 'left' ? 'right' : 'left') : officeSide);
  const cl = ri(8, 11), cr = wB + 3;
  const cx0 = counterSide === 'right' ? IX1 - cl + 1 : IX0, cx1 = counterSide === 'right' ? IX1 : IX0 + cl - 1;
  const ac = counterSide === 'right' ? cx0 - 1 : cx1 + 1;
  fill(cx0, wB + 1, cx1, cr - 1, 'w', 'lobby'); fill(cx0, cr, cx1, cr, 't', 'lobby');
  const kCols = []; for (let x = cx0 + 1; x <= cx1 - 1; x++) if (x >= sx0 + 1 && x <= sx1 - 1) kCols.push(x);
  if (!kCols.length) return null;
  const kx = pick(kCols); set(kx, wB, 'K', 'staff');
  const custX0 = counterSide === 'right' ? IX0 : ac + 1, custX1 = counterSide === 'right' ? ac - 1 : IX1;
  const fLo = Math.max(custX0 + 2, 10), fHi = Math.min(custX1 - 3, 28);
  if (fLo > fHi) return null;
  const fx = ri(fLo, fHi); set(fx, BY1, 'F', 'out'); set(fx + 1, BY1, 'F', 'out');
  // vault: deposit boxes along the back, loot on the floor
  fill(V.x0, IY0, V.x1, IY0, 'x', 'vault');
  const spots = [];
  for (const yy of [IY0 + 1, IY0 + 3]) for (let xx = V.x0 + 1; xx <= V.x1 - 1; xx += 2) spots.push([xx, yy]);
  spots.sort((a, b) => Math.hypot(b[0] - vx - 0.5, b[1] - wA) - Math.hypot(a[0] - vx - 0.5, a[1] - wA));
  const chosen = spots.slice(0, 8);
  chosen.forEach(([xx, yy], i) => set(xx, yy, i < 3 ? 'G' : '$', 'vault'));
  // storage: crates against the side walls
  for (let i = ri(1, 3); i > 0; i--) {
    const cxx = pick([HL.x0, HL.x1]), cyy = ri(IY0 + 1, wA - 2), beyond = cxx === HL.x0 ? cxx - 1 : cxx + 1;
    if (cxx === bx || G[cyy][cxx] !== 'h' || G[cyy][beyond] !== '#') continue;
    set(cxx, cyy, 'P', 'hall');
  }
  // break room: kitchen along the back, a table
  const kLen = Math.min(3, BK.x1 - BK.x0), kStart = R() < 0.5 ? BK.x0 : BK.x1 - kLen + 1;
  fill(kStart, IY0, kStart + kLen - 1, IY0, 'k', 'break');
  if (BK.x1 - BK.x0 >= 4) set(Math.round((BK.x0 + BK.x1) / 2), IY0 + 2, 'T', 'break');
  // security room: monitor desk, camera terminal in the outside wall, a cabinet
  set(off.inX, wA + 1, 'm', 'office'); set(off.inX, wA + 2, 'm', 'office');
  const sy = ri(wA + 3, wB - 1);
  set(off.outX, sy, 'S', 'wall');
  if (sy !== wB - 1) set(off.inX, wB - 1, 'f', 'office');
  // open office: desks along the front wall, maybe a pillar pair
  let placed = 0;
  for (let tries = 0; tries < 14 && placed < 3; tries++) {
    const d0 = ri(sx0, sx1 - 1);
    if (Math.abs(d0 - kx) <= 1 || Math.abs(d0 + 1 - kx) <= 1) continue;
    if (G[wB - 1][d0] !== '.' || G[wB - 1][d0 + 1] !== '.' || G[wB - 1][d0 - 1] === 'd' || G[wB - 1][d0 + 2] === 'd') continue;
    set(d0, wB - 1, 'd', 'staff'); set(d0 + 1, wB - 1, 'd', 'staff'); placed++;
  }
  if (midH === 5) {
    const px = ri(sx0 + 2, sx1 - 2);
    if ([hx, vx, vx + 1, hallDoorX, breakDoorX, kx].every(c => Math.abs(px - c) > 1) && Math.abs(px - off.wx) > 2) { set(px, wA + 2, 'P', 'staff'); set(px, wA + 3, 'P', 'staff'); }
  }
  if (Math.abs(sx1 - hx) > 1 && G[wA][sx1] === '#') set(sx1, wA + 1, 'p', 'staff');
  // lobby: pillars, a bench, plants
  if (R() < 0.75) {
    const p1 = counterSide === 'right' ? custX0 + 3 : custX1 - 3;
    for (const ppx of [p1, counterSide === 'right' ? p1 + 5 : p1 - 5]) {
      if (ppx <= custX0 || ppx >= custX1 || Math.abs(ppx - ac) < 2 || (ppx >= fx - 1 && ppx <= fx + 2)) continue;
      set(ppx, cr, 'P', 'lobby'); set(ppx, cr + 1, 'P', 'lobby');
    }
  }
  const benchX = counterSide === 'right' ? IX0 : IX1;
  if (R() < 0.7) for (let y = wB + 3; y <= wB + 4; y++) if (G[y][benchX] === ':') set(benchX, y, 'o', 'lobby');
  for (const [ppx, ppy] of [[custX0, IY1], [custX1, IY1], [counterSide === 'right' ? custX0 : custX1, wB + 1]])
    if (G[ppy][ppx] === ':' && (ppx < fx - 1 || ppx > fx + 2) && ppx !== ac) set(ppx, ppy, 'p', 'lobby');
  // is every part of the job actually doable?
  const T = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH) ? null : G[y][x];
  const walk = open => (x, y) => { const c = T(x, y); if (c === null || HARD.has(c)) return true; if (c === 'K' || c === 'B' || c === 'V' || c === 'Q' || c === 'E' || c === 'L') return !open; return false; };
  const gSolid = (x, y) => { const c = T(x, y); return c === null || HARD.has(c) || c === 'V'; };
  const reach = (a, b, solid) => !!findPath(a[0], a[1], b[0], b[1], solid);
  const start = [15, 25], apK = [kx, wB + 1], apB = [bx, BY0 - 1], panel = [hx, wA + 1], sTile = [off.outX + off.dir, sy];
  if (!reach(start, apK, walk(false)) || !reach(start, apB, walk(false))) return null;
  if (!reach(apK, panel, walk(true)) || !reach(apB, panel, walk(true)) || !reach(panel, sTile, walk(true))) return null;
  for (const b of chosen) if (!reach(panel, b, walk(true))) return null;

  /* ---- DISTRICT DRESSING, SIDE ENTRANCES, MISSION TARGETS, KEYCARD SPOTS ----
     Uses its own random stream so the classic layout underneath stays the same. */
  const R2 = mulberry((seed ^ 0x5bd1e995) >>> 0), o2 = opts || {}, props = o2.props || 'none', tk = o2.tkind || null;
  const keepCols = [hx, vx, vx + 1, hallDoorX, breakDoorX, kx], clearCol = x => keepCols.every(c => Math.abs(x - c) > 1);
  const isF = (x, y, ch) => T(x, y) === ch, floors = {}, relabel = {}, extraLabels = [], cards = {};
  let tgt = null, side = null, Qd = null;
  if (props === 'cubicles' || props === 'crates' || props === 'machines') {         // staff area back wall
    const ch = props === 'cubicles' ? 'd' : props === 'crates' ? 'C' : 'M';
    for (let x = sx0 + 1; x <= sx1 - 1; x++) {
      if (!clearCol(x) || !isF(x, wA + 1, '.') || R2() < 0.35) continue;
      set(x, wA + 1, ch, 'staff');
      if (ch !== 'C' && isF(x + 1, wA + 1, '.') && clearCol(x + 1)) { set(x + 1, wA + 1, ch, 'staff'); x++; }
      x += 2;
    }
    if (props === 'crates') floors.staff = 'concrete';
    if (props === 'machines') { floors.staff = 'epoxy'; extraLabels.push({ t: 'PRESS ROOM', x: (sx0 + sx1 + 1) / 2, y: wB - 0.35, s: 9, c: 'rgba(255,240,190,0.3)' }); }
    if (props === 'cubicles') extraLabels.push({ t: 'OPEN OFFICE', x: (sx0 + sx1 + 1) / 2, y: wB - 0.35, s: 9, c: 'rgba(230,236,246,0.3)' });
  }
  const serverRoom = props === 'servers' || tk === 'server';
  if (serverRoom || props === 'crates' || props === 'machines') {                   // storage room side walls
    const ch = serverRoom ? 'r' : props === 'crates' ? 'C' : 'M';
    for (const x of [HL.x0, HL.x1]) for (let y = IY0 + 2; y <= wA - 2; y++) {
      const out = x === HL.x0 ? T(x - 1, y) : T(x + 1, y);
      if (!isF(x, y, 'h') || x === bx || out !== '#' || (ch !== 'r' && R2() < 0.5)) continue;
      set(x, y, ch, 'hall');
    }
    if (serverRoom) { floors.hall = 'server'; relabel.STORAGE = 'SERVER ROOM'; }
    else relabel.STORAGE = props === 'crates' ? 'WAREHOUSE' : 'COIN STORE';
  }
  if (tk === 'server') {
    const xs = []; for (let x = HL.x0 + 1; x <= HL.x1 - 1; x++) if (Math.abs(x - bx) >= 2 && isF(x, IY0, 'h') && isF(x, IY0 + 1, 'h')) xs.push(x);
    if (!xs.length) return null;
    const zx = xs[Math.floor(R2() * xs.length)]; set(zx, IY0, 'Z', 'hall');
    tgt = { kind: 'server', x: zx, y: IY0, ax: zx, ay: IY0 + 1 };
  }
  if (props === 'cases' || tk === 'case') {                                         // showroom
    for (let x = BK.x0; x <= BK.x1; x++) if (isF(x, IY0, 'k')) set(x, IY0, 'g', 'break');
    const cx = Math.round((BK.x0 + BK.x1) / 2);
    if (isF(cx, IY0 + 2, 'T') || (tk === 'case' && isF(cx, IY0 + 2, 'b'))) set(cx, IY0 + 2, tk === 'case' ? 'D' : 'g', 'break');
    else if (tk === 'case') return null;
    if (tk === 'case') tgt = { kind: 'case', x: cx, y: IY0 + 2, ax: cx, ay: IY0 + 3 };
    floors.break = 'gallery'; relabel['BREAK ROOM'] = 'SHOWROOM';
  }
  if (tk === 'box') {                                                               // one deposit box in the vault, clear of the loot bags
    const xs = []; for (let x = V.x0 + 1; x <= V.x1 - 1; x++) if (isF(x, IY0, 'x')) xs.push(x);
    const clearXs = xs.filter(x => !chosen.some(c => c[0] === x && Math.abs(c[1] - (IY0 + 1)) <= 1));
    const pool = clearXs.length ? clearXs : xs;
    if (!pool.length) return null;
    const bxC = pool[Math.floor(R2() * pool.length)];
    tgt = { kind: 'box', x: bxC, y: IY0, ax: bxC, ay: IY0 + 1 };
  }
  if (tk === 'sab') {                                                               // security office
    if (o2.sabMode === 'bug') tgt = { kind: 'sab', x: off.inX, y: wA + 1, ax: off.inX + off.dir, ay: wA + 1 };
    else {
      let spot = isF(off.inX, wB - 1, 'f') ? [off.inX, wB - 1] : null;
      for (let y = wB - 1; !spot && y >= wA + 3; y--) if (isF(off.inX, y, 's') && y !== sy) spot = [off.inX, y];
      if (!spot) return null;
      set(spot[0], spot[1], 'Z', 'office');
      tgt = { kind: 'sab', x: spot[0], y: spot[1], ax: spot[0] + off.dir, ay: spot[1] };
    }
  }
  if (tk === 'crate') {                                                             // heavy package in storage
    let best = null, bd = -1;
    for (let y = IY0 + 2; y <= wA - 1; y++) for (let x = HL.x0 + 1; x <= HL.x1 - 1; x++) {
      if (!isF(x, y, 'h')) continue;
      const dd = Math.abs(x - bx) + Math.abs(y - IY0) + R2() * 0.5; if (dd > bd) { bd = dd; best = [x, y]; }
    }
    if (!best) return null;
    tgt = { kind: 'crate', x: best[0], y: best[1], ax: best[0], ay: best[1] };
  }
  if (o2.side) {                                                                    // service door or loading shutter
    const left = officeSide === 'left', wx = left ? BX1 : BX0, ix = left ? IX1 : IX0, ox = left ? BX1 + 1 : BX0 - 1, h2 = o2.side === 'loading' ? 2 : 1;
    const rows = [];
    for (let y = wA + 1; y + h2 - 1 <= wB - 1; y++) {
      let ok = true;
      for (let k = 0; k < h2; k++) if (!isF(ix, y + k, '.') || T(ox, y + k) !== ',' || T(wx, y + k) !== '#') ok = false;
      if (ok) rows.push(y);
    }
    if (!rows.length) return null;
    const y0 = rows[Math.floor(R2() * rows.length)];
    for (let k = 0; k < h2; k++) set(wx, y0 + k, h2 === 2 ? 'L' : 'E', 'staff');
    if (left) { for (let y = y0 - 1; y <= 26; y++) for (let x = 33; x <= 35; x++) set(x, y, '=', 'out'); }
    else { for (let y = y0 - 1; y <= y0 + h2; y++) for (let x = 3; x <= 5; x++) set(x, y, '=', 'out'); }
    side = { kind: o2.side, x: wx, y: y0, h: h2, ix, ox, dir: left ? 1 : -1,
      park: left ? { x: 34.5, y: y0 + 3.4, a: -Math.PI / 2 } : { x: 4.0, y: y0 + h2 / 2, a: Math.PI } };
    extraLabels.push({ t: h2 === 2 ? 'LOADING' : 'SERVICE', x: left ? 33.5 : 6.5, y: y0 - 0.55, s: 7, c: 'rgba(255,211,92,0.75)' });
  }
  if (o2.secDoor) { set(off.wx, offDoorY, 'Q', 'staff'); Qd = { x: off.wx, y: offDoorY, dir: off.dir }; }
  { // keycard spots: a teller window, a break-room locker, a drawer in the security office
    const pick = a => a.length ? a[Math.floor(R2() * a.length)] : null, wT = [], bT = [], oT = [];
    for (let y = wB + 1; y <= IY1; y++) for (let x = IX0; x <= IX1; x++) if (isF(x, y, 'w') && Math.abs(x - kx) > 1) wT.push([x, y]);
    for (let y = IY0 + 1; y <= wA - 1; y++) for (const x of [BK.x0, BK.x1]) if (isF(x, y, 'b')) bT.push([x, y]);
    for (let y = wA + 1; y <= wB - 1; y++) for (let x = off.x0; x <= off.x1; x++) if (isF(x, y, 's') && !(x === off.inX && y === sy)) oT.push([x, y]);
    cards.staff = pick(wT); cards.security = pick(bT); cards.vault = pick(oT);
  }
  // re-check that the dressed map is still fully doable
  if (!reach(start, apK, walk(false)) || !reach(start, apB, walk(false))) return null;
  if (!reach(apK, panel, walk(true)) || !reach(apB, panel, walk(true)) || !reach(panel, sTile, walk(true))) return null;
  for (const b of chosen) if (!reach(panel, b, walk(true))) return null;
  if (side) {
    const vs = (x, y) => T(x, y) !== '=', pk = [Math.floor(side.park.x), Math.floor(side.park.y)];
    if (!reach(start, [side.ox, side.y], walk(false)) || !reach([side.ix, side.y], panel, walk(true))) return null;
    if (!reach([clamp(fx, 4, 34), 28], pk, vs) || !reach(pk, [MW - 1, 28], vs)) return null;
  }
  if (tgt) {
    const nb = [[tgt.ax, tgt.ay], [tgt.x, tgt.y + 1], [tgt.x - 1, tgt.y], [tgt.x + 1, tgt.y], [tgt.x, tgt.y - 1]];
    const okN = nb.find(p => !walk(true)(p[0], p[1]) && reach(panel, p, walk(true)));
    if (!okN) return null;
    tgt.ax = okN[0]; tgt.ay = okN[1];
    if (tgt.kind === 'crate' && !reach([tgt.x, tgt.y], apB, walk(true))) return null;
  }
  if (cards.staff && !reach(start, cards.staff, walk(false))) cards.staff = null;
  if (cards.security && !reach(panel, cards.security, walk(true))) cards.security = null;
  if (cards.vault && !reach(panel, cards.vault, walk(true))) cards.vault = null;
  const park = { front: { x: clamp(fx, 5, 31) + 0.2, y: 28.3, a: 0 }, alley: { x: clamp(bx, 5, 34) + 0.5, y: 0.95, a: 0 }, side: side ? side.park : null };

  // patrol routes, nudged onto free floor
  const free = (x, y, zone) => {
    for (let rad = 0; rad <= 4; rad++) for (let yy = y - rad; yy <= y + rad; yy++) for (let xx = x - rad; xx <= x + rad; xx++) {
      if (Math.max(Math.abs(xx - x), Math.abs(yy - y)) !== rad) continue;
      const c = T(xx, yy); if (c === null || HARD.has(c) || 'KBVFQEL$G'.includes(c)) continue;
      if (zone && Z[yy][xx] !== zone) continue;
      return [xx, yy];
    }
    return null;
  };
  const loop = (pts, zone) => { const out = []; for (const [x, y] of pts) { const f = free(Math.round(x), Math.round(y), zone); if (f && !out.some(o => o[0] === f[0] && o[1] === f[1])) out.push(f); } return out.length >= 2 ? out : null; };
  const cyTop = wB + 2, cyBot = IY1 - 1, smid = Math.round((sx0 + sx1) / 2), easyX = counterSide === 'right' ? custX0 + 2 : custX1 - 7;
  const hcx = Math.round((HL.x0 + HL.x1) / 2), bcx = Math.round((BK.x0 + BK.x1) / 2);
  const tx0 = counterSide === 'right' ? ac : IX0 + 1, tx1 = counterSide === 'right' ? IX1 - 1 : ac;
  const pat = {
    lobbyEasy: loop([[easyX, cyTop], [easyX + 5, cyTop], [easyX + 5, cyBot], [easyX, cyBot]], 'lobby'),
    lobby: loop([[custX0 + 2, cyTop], [custX1 - 1, cyTop], [custX1 - 1, cyBot], [custX0 + 2, cyBot]], 'lobby'),
    staff: loop([[sx0 + 1, wA + 1], [sx1 - 1, wA + 1], [sx1 - 1, wB - 2], [sx0 + 1, wB - 2]], 'staff'),
    top: adjHB ? loop([[bcx, IY0 + 1], [hcx, IY0 + 1], [hcx, wA - 1], [bcx, wA - 1]], null) : loop([[HL.x0 + 1, IY0 + 1], [HL.x1 - 1, IY0 + 1], [HL.x1 - 1, wA - 1], [HL.x0 + 1, wA - 1]], 'hall'),
    teller: loop([[tx0, cyBot], [tx1, cyBot], [tx1, cr + 1], [tx0, cr + 1]], 'lobby'),
    staff2: loop([[sx1 - 2, wB - 2], [smid, wB - 2], [smid, wA + 1], [sx1 - 2, wA + 1]], 'staff'),
    lobby2: loop([[fx - 3, IY1 - 1], [fx + 4, IY1 - 1]], 'lobby'),
    vaultGuard: loop([[vx - 2, wA + 1], [hx + 2, wA + 1]], 'staff'),
  };
  for (const k in pat) { const w = pat[k]; if (!w) return null; for (let i = 1; i < w.length; i++) if (!reach(w[0], w[i], gSolid)) return null; }
  const offCx = Math.round((off.x0 + off.x1) / 2);
  const managerRoute = [[fx, 25], [fx, IY1 - 1], [kx, wB + 1], [kx, wB - 1], [off.wx - off.dir, offDoorY], [offCx, offDoorY]];
  const inspectRoute = [[Math.round((custX0 + custX1) / 2), IY1 - 2], [kx, wB + 1], [hx, wA + 1], [smid, wB - 2]];
  for (let i = 1; i < managerRoute.length; i++) if (!reach(managerRoute[i - 1], managerRoute[i], gSolid)) return null;
  // cameras and lasers, in the order jobs switch them on
  const panelRight = hx > (sx0 + sx1) / 2;
  const cams = [
    panelRight ? { name: 'staff camera', x: sx1 + 0.75, y: wA + 1.25, center: Math.PI * 0.75 } : { name: 'staff camera', x: sx0 + 0.25, y: wA + 1.25, center: Math.PI * 0.25 },
    counterSide === 'right' ? { name: 'lobby camera', x: IX0 + 0.25, y: wB + 1.25, center: Math.PI * 0.25 } : { name: 'lobby camera', x: IX1 + 0.75, y: wB + 1.25, center: Math.PI * 0.75 },
    bx - HL.x0 >= HL.x1 - bx ? { name: 'storage camera', x: HL.x0 + 0.25, y: wA - 0.25, center: -Math.PI / 3 } : { name: 'storage camera', x: HL.x1 + 0.75, y: wA - 0.25, center: -Math.PI * 2 / 3 },
    counterSide === 'right' ? { name: 'entrance camera', x: IX1 + 0.75, y: IY1 + 0.75, center: -Math.PI * 0.75 } : { name: 'entrance camera', x: IX0 + 0.25, y: IY1 + 0.75, center: -Math.PI * 0.25 },
    panelRight ? { name: 'office camera', x: sx0 + 0.25, y: wB - 0.25, center: -Math.PI * 0.25 } : { name: 'office camera', x: sx1 + 0.75, y: wB - 0.25, center: -Math.PI * 0.75 },
  ];
  cams.forEach((c, i) => Object.assign(c, { amp: [0.7, 0.7, 0.5, 0.55, 0.6][i], period: [8, 7, 6, 7.5, 9][i], range: 7.5, half: 0.36 }));
  const lasers = [{ x1: ac + 0.5, y1: wB + 1.02, x2: ac + 0.5, y2: cr - 0.02 }];
  const mid = Math.round((hallDoorX + hx) / 2);
  search: for (let dd = 0; dd < 7; dd++) for (const lx of [mid + dd, mid - dd]) {
    if (lx <= sx0 || lx >= sx1 || [kx, hallDoorX, breakDoorX, vx, vx + 1].includes(lx) || Math.abs(lx - hx) < 2) continue;
    let ok = true; for (let yy = wA + 1; yy <= wB - 1; yy++) if (G[yy][lx] !== '.') ok = false;
    if (ok) { lasers.push({ x1: lx + 0.5, y1: wA + 1.02, x2: lx + 0.5, y2: wB - 0.02 }); break search; }
  }
  let rowOk = true; for (let xx = HL.x0; xx <= HL.x1; xx++) if (G[IY0 + 1][xx] !== 'h') rowOk = false;
  if (rowOk) lasers.push({ x1: HL.x0 + 0.02, y1: IY0 + 1.5, x2: HL.x1 + 0.98, y2: IY0 + 1.5 });
  lasers.forEach(l => Object.assign(l, { on: 2.2 + R() * 0.6, off: 1.4 + R() * 0.4, phase: R() * 3 }));
  // motion sensors, in the order jobs switch them on: vault panel, staff door, back door, storage
  const sensors = [];
  const addSensor = (x, y, zone, r) => {
    const f = free(Math.round(x), Math.round(y), zone); if (!f) return;
    if (sensors.some(s => Math.hypot(s.x - f[0] - 0.5, s.y - f[1] - 0.5) < 3)) return;
    sensors.push({ x: f[0] + 0.5, y: f[1] + 0.5, r });
  };
  addSensor(vx + 2, wA + 2, 'staff', 1.9); addSensor(kx, wB - 2, 'staff', 1.6); addSensor(bx, IY0 + 1, null, 1.6); addSensor(hcx, wA - 2, 'hall', 1.5);
  sensors.forEach(s => Object.assign(s, { on: 2.0 + R() * 0.5, off: 2.4 + R() * 0.9, phase: R() * 4 }));
  const labels = [
    { t: 'VAULT', x: (V.x0 + V.x1 + 1) / 2, y: wA - 0.75, s: 18, c: 'rgba(255,255,255,0.2)' },
    { t: 'LOBBY', x: (custX0 + custX1 + 1) / 2, y: IY1 + 0.25, s: 20, c: 'rgba(80,60,40,0.11)' },
    { t: 'STAFF ONLY', x: kx + 0.5, y: wB + 1.5, s: 7, c: 'rgba(70,45,20,0.55)' },
    { t: 'SECURITY', x: (off.x0 + off.x1 + 1) / 2, y: wB - 0.3, s: 8, c: 'rgba(230,236,246,0.42)' },
    { t: 'BREAK ROOM', x: (BK.x0 + BK.x1 + 1) / 2, y: wA - 0.3, s: 8, c: 'rgba(80,60,40,0.42)' },
    { t: 'STORAGE', x: (HL.x0 + HL.x1 + 1) / 2, y: wA - 0.3, s: 8, c: 'rgba(40,40,40,0.4)' },
  ];
  for (const l of labels) if (relabel[l.t]) l.t = relabel[l.t];
  labels.push(...extraLabels);
  const coffee = free(bcx, IY0 + 1, 'break') || [bcx, IY0 + 1];
  return { G, Z, spec: { K: { x: kx, y: wB }, B: { x: bx, y: BY0 }, F: { x: fx, y: BY1 }, V: { x: vx, y: wA }, H: { x: hx, y: wA }, S: { x: off.outX, y: sy, dir: off.dir },
    patrols: pat, cams, lasers, sensors, droneRoutes: [pat.staff, pat.top, pat.lobby], labels, managerRoute, side, Q: Qd, tgt, cards, park, floors, props, inspectRoute, officeSide, coffee, wA, wB, vault: { x0: V.x0, x1: V.x1 },
    walt: { post: [off.inX + off.dir, wA + 2], lookSeq: officeSide === 'left' ? [[Math.PI, 5.5], [Math.PI / 2, 1.8], [0, 1.8]] : [[0, 5.5], [Math.PI / 2, 1.8], [Math.PI, 1.8]] },
    rug: { x0: fx - 2, y0: IY1 - 3, x1: fx + 3, y1: IY1 - 1 }, atms: [fx - 3, fx + 4] } };
}
function genOpts(L) {
  return { side: L.side || null, secDoor: !!L.secDoor, props: L.props || 'none', tkind: L.target ? L.target.kind : null, sabMode: L.target ? L.target.mode : null };
}
function buildLevel(li) {
  const L = LEVELS[li];
  let res = null;
  const go = genOpts(L);
  if(L.endless)res=generateUnderworldBank(L);
  for (let t = 0; t < 80 && !res; t++) { res = generateBank(L.seed + t * 7777, Object.assign({}, L.layout || {}, go)); if (res && (res.spec.lasers.length < L.lasers || res.spec.sensors.length < (L.sensors || 0)) && t < 79) res = null; }
  if (!res) for (let s = 1; !res && s < 500; s++) res = generateBank(s, Object.assign({ order: 'BHV', officeSide: 'left', counterSide: 'right' }, go));
  if (!res) for (let s = 1; !res && s < 500; s++) res = generateBank(s, { order: 'BHV', officeSide: 'left', counterSide: 'right', tkind: go.tkind, sabMode: go.sabMode });
  if(!res)throw new Error('Could not build a reachable mission');
  if(li===0&&teachingFor(0))res=tutorialBank(res);
  bagSpawns.length = 0;
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const c = res.G[y][x];
    if (c === '$' || c === 'G') { bagSpawns.push({ x, y, type: c === 'G' ? 'gold' : 'cash' }); grid[y][x] = 'v'; } else grid[y][x] = c;
    zoneGrid[y][x] = res.Z[y][x];
  }
  const s = res.spec, T = TILE;
  Object.assign(SPEC, s); SPEC.theme = L.district;
  if(L.endless)SPEC.labels=[...s.labels,{t:'UNDERWORLD / '+L.endlessNumber,x:19,y:26.7,s:12,c:'rgba(95,239,208,.65)'}];
  Object.assign(SPOT.K, { x: (s.K.x + 0.5) * T, y: (s.K.y + 1.5) * T });
  Object.assign(SPOT.B, { x: (s.B.x + 0.5) * T, y: (s.B.y - 0.6) * T });
  Object.assign(SPOT.throughK, { x: (s.K.x + 0.5) * T, y: (s.K.y - 0.6) * T });
  Object.assign(SPOT.throughB, { x: (s.B.x + 0.5) * T, y: (s.B.y + 1.6) * T });
  Object.assign(SPOT.panel, { x: (s.H.x + 0.5) * T, y: (s.H.y + 1.5) * T });
  Object.assign(SPOT.alley, { x: (s.B.x + 0.5) * T, y: T });
  Object.assign(SPOT.vaultC, { x: (s.vault.x0 + s.vault.x1 + 1) / 2 * T, y: (BY0 + 1 + s.wA) / 2 * T });
  Object.assign(SPOT.coffee, { x: (s.coffee[0] + 0.5) * T, y: (s.coffee[1] + 0.5) * T });
  SPOT.E = s.side ? { x: (s.side.ox + 0.5) * T, y: (s.side.y + s.side.h / 2) * T } : null;
  SPOT.throughE = s.side ? { x: (s.side.ix + 0.5) * T, y: (s.side.y + s.side.h / 2) * T } : null;
}

/* ---------- the difficulty curve across 100 jobs ---------- */
const DISTRICTS = [
  { name: 'Maple Street', sub: 'Small-town branch', col: '#4fdcb0' }, { name: 'Downtown', sub: 'Busy city branch', col: '#8fb8ff' },
  { name: 'Harbor', sub: 'Dockside branch', col: '#6fd3c7' }, { name: 'Uptown', sub: 'Private bank', col: '#c7a8ff' },
  { name: 'Federal Reserve', sub: 'The big one', col: '#ffd35c' },
  { name: 'Skyline Tower', sub: 'Corporate bank with motion sensors', col: '#7fb2ff', fresh: true },
  { name: 'Diamond District', sub: 'Jewelry exchange with security drones', col: '#9ee7e1', fresh: true },
  { name: 'The Mint', sub: 'Where the money gets printed', col: '#e0c070', fresh: true },
];
const JOB_COUNT = DISTRICTS.length * 20, DAILY = JOB_COUNT;
const jobLabel = i => i === DAILY ? 'Daily job' : i === DAILY + 1 && LEVELS[i] ? `Underworld · Level ${LEVELS[i].endlessNumber}` : `Job ${i + 1}`;
const ADJ = ['Quiet', 'Rainy', 'Lazy', 'Busy', 'Foggy', 'Sunny', 'Windy', 'Lucky', 'Sleepy', 'Frosty', 'Stormy', 'Golden', 'Silent', 'Crazy', 'Early', 'Late', 'Humid', 'Snowy', 'Misty', 'Wild'];
const NOUN = ['Monday', 'Tuesday', 'Payday', 'Friday', 'Morning', 'Rush', 'Deposit', 'Audit', 'Holiday', 'Weekend', 'Lunch Break', 'Shift', 'Closing', 'Opening', 'Heatwave', 'Blackout', 'Jackpot', 'Detour', 'Stakeout', 'Getaway'];
const RADIO_FROM = 8, RADIO_FAKES = 2;
const NEW_THINGS = {
  0: 'Pixel hacks doors and cracks the vault. Anyone can carry loot to the truck.',
  1: 'Sneak Brick up behind a guard and PUNCH. Then TIE UP, or the guard wakes up and calls it in.',
  5: 'Cameras! Knock out Walt in the security room, or have Pixel hack his terminal, to blind them.',
  8: 'Radio checks! Dispatch calls every guard you knock out. Hold ANSWER next to the guard to fake the reply. You only get 2 fakes per job.',
  11: 'Lasers blink on and off. Cross while they\u2019re off, or hack the security terminal to kill them.',
  20: 'Downtown banks have bigger guard teams. Watch the patrols before you move.',
  39: 'Lights out. You only see what flashlights and your crew light up. A guard patrols outside too.',
  40: 'Harbor vaults jam more often. Keep Pixel close to the panel.',
  60: 'Uptown: a guard patrols the alley and the side street on every job.',
  80: 'The Federal Reserve. Everything at once. Good luck.',
  100: 'Motion sensors! When the ring on the floor turns red, stop moving until it turns green again. Hacking the security terminal switches them off.',
  110: 'Sensors now watch the doors too. Plan where your crew stops.',
  120: 'Security drones fly a patrol with a spotlight. Stay out of the light, or hack the security terminal to ground them.',
  140: 'The Mint. Sensors, drones, cameras and lasers, all on one job.',
};
const LATE_TIPS = ['Standing still is always safe from a motion sensor, even while it scans.', 'Hacking the security terminal shuts off cameras, lasers, sensors and drones at once.',
  'Drones stop and look around at every corner of their route. Slip past while they turn.', 'Switch crew members while a sensor scans. Whoever you leave behind stands still.',
  'Follow mode moves everyone, so turn it off before you walk through a sensor.'];
function blurbOf(L) {
  const bits = [`${L.guards.length} guard${L.guards.length > 1 ? 's' : ''}`, L.cams ? `${L.cams} camera${L.cams > 1 ? 's' : ''}` : 'no cameras'];
  if (L.lasers) bits.push(`${L.lasers} laser${L.lasers > 1 ? 's' : ''}`);
  if (L.sensors) bits.push(`${L.sensors} motion sensor${L.sensors > 1 ? 's' : ''}`);
  if (L.drones) bits.push(`${L.drones} drone${L.drones > 1 ? 's' : ''}`);
  return bits.join(', ').replace(/, ([^,]*)$/, ' and $1') + '.' + (L.night ? ' Lights out.' : '');
}
/* districts 6 to 8: difficulty starts a notch below the Fed so each new gadget can be learned */
function makeLateLevel(n) {
  const d = Math.floor(n / 20), k = (n % 20) / 19;
  const e = Math.min(1, [0.7, 0.8, 0.9][d - 5] + 0.25 * k), li = (a, b) => Math.round(a + (b - a) * e);
  const gc = d === 5 ? (k < 0.3 ? 4 : k < 0.7 ? 5 : 6) : d === 6 ? (k < 0.5 ? 5 : 6) : (k < 0.4 ? 6 : 7);
  const roles = ['lobby', 'staff', 'top', 'teller', 'staff2', 'lobby2', 'vaultGuard'].slice(0, gc);
  const cams = d === 5 ? (k < 0.4 ? 2 : k < 0.8 ? 3 : 4) : d === 6 ? (k < 0.5 ? 3 : 4) : (k < 0.5 ? 4 : 5);
  const lasers = d === 7 ? (k < 0.5 ? 2 : 3) : (k < 0.5 ? 1 : 2);
  const sensors = d === 5 ? 1 + (k > 0.3 ? 1 : 0) + (k > 0.7 ? 1 : 0) : d === 6 ? (k < 0.5 ? 0 : 1) : (k < 0.5 ? 1 : 2);
  const drones = d === 5 ? 0 : 1 + (k > 0.5 ? 1 : 0);
  const night = d === 7 ? n % 3 === 2 : n % 4 === 3;
  if (cams) roles.push('operator');
  roles.push('outside');
  const L = {
    n, district: d, name: `${ADJ[(n * 13 + 5) % 20]} ${NOUN[(n * 7 + d * 3) % 20]}`,
    tag: d === 5 ? (k < 0.4 ? 'Hard' : 'Expert') : d === 6 ? (k < 0.5 ? 'Expert' : 'Legend') : 'Legend',
    guards: roles, cams, lasers, bags: k < 0.3 ? 7 : 8, night, tutorial: false, vaultTime: li(24, 34), detect: +(0.5 + 0.78 * e).toFixed(2),
    jams: k < 0.5 ? 3 : 4, events: 2, radio: true, radioT: li(9, 7),
    timers: [li(30, 8), li(90, 34), li(130, 58), li(180, 95)], chase: +(0.85 + 0.3 * e).toFixed(2), ko: li(35, 18), speed: +(1.5 + 0.25 * e).toFixed(2),
    seed: 7919 * (n + 1) + 104729, layout: null, sensors, drones,
    newThing: NEW_THINGS[n] || '', tip: n % 2 ? LATE_TIPS[(n >> 1) % LATE_TIPS.length] : JOB_TIPS[n % JOB_TIPS.length],
  };
  L.blurb = blurbOf(L);
  return L;
}
const JOB_TIPS = ['Brick can throw bags straight into the truck.', 'Honk the truck to pull a guard outside.', 'Tie up knocked-out guards, or they wake up and call it in.',
  'Park the truck in the back alley for shorter trips.', 'Hacking the security terminal shuts off cameras and lasers.', 'Turn on Follow so your crew moves as a group.',
  'A guard\u2019s cone turns red when they spot you. Break line of sight fast.', 'You can leave early. Any loot in the truck passes the job.', 'No knockouts and no alarm earns a ghost bonus.'];
function makeLevel(n) {
  if (n >= 100) return makeLateLevel(n);
  const e = (t => t * t * (3 - 2 * t))(Math.min(1, n / 99)), li = (a, b) => Math.round(a + (b - a) * e);
  const gc = n === 0 ? 1 : n < 4 ? 2 : n < 10 ? 3 : n < 25 ? 4 : n < 45 ? 5 : n < 70 ? 6 : 7;
  const roles = n === 0 ? ['lobbyEasy'] : ['lobby', 'staff', 'top', 'teller', 'staff2', 'lobby2', 'vaultGuard'].slice(0, gc);
  const cams = n < 5 ? 0 : n < 8 ? 1 : n < 12 ? 2 : n < 30 ? 3 : n < 60 ? 4 : 5;
  const night = n >= 39 && (n % 4 === 3 || (n >= 80 && n % 2 === 1));
  if (cams) roles.push('operator');
  if (night || n >= 60) roles.push('outside');
  const lasers = n < 11 ? 0 : n < 25 ? 1 : n < 60 ? 2 : 3;
  const bags = n < 3 ? 3 : n < 10 ? 4 : n < 25 ? 5 : n < 50 ? 6 : n < 75 ? 7 : 8;
  const name = n === 0 ? 'Practice run' : `${ADJ[(n * 7 + 3) % 20]} ${NOUN[(n * 11 + Math.floor(n / 20) * 3) % 20]}`;
  const bits = [`${roles.length} guard${roles.length > 1 ? 's' : ''}`, cams ? `${cams} camera${cams > 1 ? 's' : ''}` : 'no cameras'];
  if (lasers) bits.push(`${lasers} laser${lasers > 1 ? 's' : ''}`);
  return {
    n, district: Math.floor(n / 20), name, tag: n < 10 ? 'Easy' : n < 30 ? 'Medium' : n < 60 ? 'Hard' : n < 85 ? 'Expert' : 'Legend',
    guards: roles, cams, lasers, bags, night, tutorial: n === 0, vaultTime: li(10, 32), detect: +(0.5 + 0.78 * e).toFixed(2),
    jams: n < 3 ? 0 : n < 15 ? 1 : n < 40 ? 2 : n < 70 ? 3 : 4, events: n < 6 ? 0 : n < 35 ? 1 : 2, radio: n >= RADIO_FROM, radioT: li(10, 7),
    timers: [li(30, 8), li(90, 34), li(130, 58), li(180, 95)], chase: +(0.85 + 0.3 * e).toFixed(2), ko: li(35, 18), speed: +(1.5 + 0.25 * e).toFixed(2),
    seed: 7919 * (n + 1) + 104729, layout: n === 0 ? { order: 'BHV', officeSide: 'left', counterSide: 'right', topH: 5, midH: 5 } : null,
    newThing: NEW_THINGS[n] || '', tip: JOB_TIPS[n % JOB_TIPS.length],
    blurb: (n === 0 ? 'One sleepy guard and no cameras. The Boss talks you through it.' : bits.join(', ').replace(/, ([^,]*)$/, ' and $1') + '.') + (night ? ' Lights out.' : ''),
  };
}
/* ==========================================================================
   MISSION DEFINITIONS: every job is one of these archetypes
   ========================================================================== */
const MTYPES = {
  vault: { tag: 'Vault', ic: 'dial', col: '#ffd35c', steps: ['Break in', 'Crack the vault', 'Load the loot', 'Drive away'], stepIc: ['lock', 'dial', 'bag', 'truck'],
    goal: 'Crack the vault and get the bags into the truck.', need: 'Get at least one bag into the truck first.',
    notes: 'Pixel cracks the vault while Brick handles the guards. Park Wheels wherever the bags travel least.',
    plan: [['lock', 'Break in', 'Pixel hacks a door, Brick smashes one, or a keycard opens it.'], ['dial', 'Crack the vault', 'Pixel holds CRACK at the panel beside the vault.'], ['bag', 'Load the loot', 'Anyone carries bags to the ice cream truck.'], ['truck', 'Drive away', 'Everyone in the truck, then Wheels drives off the map.']] },
  deposit: { tag: 'Safe box', ic: 'key', col: '#ffd35c', steps: ['Break in', 'Crack the vault', 'Open the box', 'Drive away'], stepIc: ['lock', 'dial', 'key', 'truck'],
    goal: 'Crack the vault, open one deposit box and get what\u2019s inside to the truck.', need: 'Get the box\u2019s contents into the truck first.',
    notes: 'Pixel cracks the vault and unlocks the box quietly. Brick can pry the box, but it\u2019s noisy. The bags are a bonus.',
    plan: [['lock', 'Break in', 'Any door works. Pick the quiet one.'], ['dial', 'Crack the vault', 'Pixel holds CRACK at the vault panel.'], ['key', 'Open the box', 'Pixel unlocks it, or Brick pries it open.'], ['truck', 'Drive away', 'Target in the truck, crew in, drive off.']] },
  diamond: { tag: 'Diamond', ic: 'gem', col: '#8fe3ff', steps: ['Break in', 'Open the case', 'Get it out', 'Drive away'], stepIc: ['lock', 'gem', 'bag', 'truck'],
    goal: 'Open the display case and get the jewel to the truck. No vault needed.', need: 'Get the jewel into the truck first.',
    notes: 'Pixel hacks the case quietly. Brick smashes the glass fast, but that trips the case alarm unless the security terminal is down.',
    plan: [['lock', 'Break in', 'Reach the showroom behind the staff area.'], ['gem', 'Open the case', 'Pixel hacks it, or Brick smashes the glass.'], ['bag', 'Get it out', 'Anyone carries the jewel to the truck.'], ['truck', 'Drive away', 'Crew in, then Wheels drives off.']] },
  data: { tag: 'Data', ic: 'laptop', col: '#7fe0ff', steps: ['Break in', 'Download', 'Regroup', 'Drive away'], stepIc: ['lock', 'laptop', 'follow', 'truck'],
    goal: 'Pixel downloads the files from the server, then the crew gets away.', need: 'Pixel has to finish the download first.',
    notes: 'Only Pixel can download. Brick keeps guards off her, and Wheels waits close to the exit she\u2019ll use.',
    plan: [['lock', 'Break in', 'Get Pixel inside.'], ['laptop', 'Download', 'Pixel holds DOWNLOAD at the server. Progress is kept.'], ['follow', 'Regroup', 'Everyone back to the truck.'], ['truck', 'Drive away', 'Wheels drives off the map.']] },
  sabotage: { tag: 'Sabotage', ic: 'burst', col: '#ff9a7a', steps: ['Break in', 'Sabotage', 'Regroup', 'Drive away'], stepIc: ['lock', 'burst', 'follow', 'truck'],
    goal: 'Get into the security office, do the sabotage and get out. The client pays for the job.', need: 'Finish the sabotage first.',
    notes: 'Pixel does it quietly but slowly. Brick does it fast and loud. Guards come running to noise.',
    plan: [['lock', 'Break in', 'Reach the security office.'], ['burst', 'Sabotage', 'Quiet with Pixel, fast with Brick.'], ['follow', 'Regroup', 'Everyone back to the truck.'], ['truck', 'Drive away', 'Wheels drives off the map.']] },
  package: { tag: 'Package', ic: 'crate', col: '#e3a857', steps: ['Break in', 'Find it', 'Haul it out', 'Drive away'], stepIc: ['lock', 'crate', 'bag', 'truck'],
    goal: 'Haul a heavy package from the storage room to the truck.', need: 'Get the package into the truck first.',
    notes: 'Brick carries the package fastest. Park the truck close, and use the loading door if there is one.',
    plan: [['lock', 'Break in', 'Reach the storage room.'], ['crate', 'Find it', 'The package waits in storage.'], ['bag', 'Haul it out', 'It\u2019s heavy. Brick moves it fastest.'], ['truck', 'Drive away', 'Package in, crew in, drive off.']] },
  multi: { tag: 'Big score', ic: 'star', col: '#ffe38f', steps: ['Vault card', 'Crack the vault', 'Take the prize', 'Drive away'], stepIc: ['card', 'dial', 'star', 'truck'],
    goal: 'Get the vault card, crack the vault and take the prize from its deposit box.', need: 'Get the prize into the truck first.',
    notes: 'The chief carries the vault card, and there\u2019s a spare in the security office. Pixel still has to crack the vault.',
    plan: [['card', 'Get the vault card', 'Take it off the chief, or find the spare.'], ['dial', 'Crack the vault', 'The panel only works with the card.'], ['star', 'Take the prize', 'Open its deposit box.'], ['truck', 'Drive away', 'Prize in, crew in, drive off.']] },
};
const MLETTER = { V: 'vault', B: 'deposit', P: 'package', D: 'diamond', A: 'data', X: 'sabotage', M: 'multi' };
/* which archetype each job uses, district by district. The first ten jobs stay classic, and jobs that
   introduce a new security gadget stay classic so there's only one new thing at a time. */
const MISSION_PLAN = [
  'VVVVVVVVVV' + 'VVBVVPVBVX', 'VBVXVAVPVB' + 'VXDVBVAPVV', 'VPPBPVXPVP' + 'BPVPDPVBPP', 'VBXBVDBVXV' + 'BXVBDVXBVB',
  'VMVBMVXMVB' + 'MVMBVMXMVM', 'VAVAXAVBAX' + 'VAAXABAVAA', 'VDVDBDVDPD' + 'DVDBDPDVDD', 'VPADXMVPAD' + 'XMPADMXPAM',
];

/* ---------- DISTRICT CONFIG: what makes each district play differently ---------- */
const DCFG = [
  { side: null, secDoor: false, card: 0, props: 'none', mech: 'Small-town branch. Simple routes and sleepy guards. Learn the basics here.' },
  { side: 'service', secDoor: false, card: 1, props: 'cubicles', mech: 'Busy city branch. A service door on the side skips the crowded lobby, if Pixel can crack it.' },
  { side: 'loading', secDoor: false, card: 1, props: 'crates', mech: 'Dockside warehouse. Park in the loading bay and haul heavy loot out the shutter.' },
  { side: 'service', secDoor: true, card: 2, props: 'gold', mech: 'Private bank. The security office is locked: bring a keycard, or let Pixel and Brick argue with the door.' },
  { side: 'service', secDoor: true, card: 2, props: 'checkpoint', heavy: true, mech: 'Federal vaults. Heavy doors, layered locks, and the biggest jobs need the vault card first.' },
  { side: 'service', secDoor: true, card: 2, props: 'servers', mech: 'Corporate tower. The server room holds the real prize, and motion sensors watch the halls.' },
  { side: 'service', secDoor: true, card: 2, props: 'cases', mech: 'Jewelry exchange. Alarmed glass cases, a showroom full of sparkle, and drones overhead.' },
  { side: 'loading', secDoor: true, card: 2, props: 'machines', heavy: true, mech: 'The Mint. Money presses, every lock in the book and every gadget at once.' },
];

/* ---------- SPECIAL TARGETS ---------- */
const TGT = {
  deposit: { kind: 'box', ic: 'key', base: 110000, per: 25000, names: ['the black book', 'the bearer bonds', 'the evidence folder', 'the family jewels', 'the secret will', 'the mayor\u2019s letters'] },
  multi: { kind: 'box', ic: 'star', base: 200000, per: 40000, names: ['the Crown Bonds', 'the master printing plates', 'the royal tiara', 'the gold reserve ledger'] },
  diamond: { kind: 'case', ic: 'gem', base: 150000, per: 30000, names: ['the Azure Diamond', 'the Pink Star', 'the Duchess Emerald', 'the Midnight Sapphire', 'the Sunburst Ruby'] },
  data: { kind: 'server', ic: 'laptop', base: 120000, per: 30000, names: ['the client files', 'the audit ledger', 'the offshore records', 'the vault codes', 'the board minutes'] },
  package: { kind: 'crate', ic: 'crate', base: 170000, per: 35000, names: ['the prototype crate', 'the gold statue', 'the painting crate', 'the robot prototype', 'the rare coin chest'] },
  sabotage: { kind: 'sab', ic: 'burst', base: 100000, per: 25000 },
};
const SAB = {
  records: { name: 'the surveillance records', goal: 'Wipe the surveillance records', pixel: 'WIPE', pDur: 6, brick: 'WRECK', bDur: 1.3, sub: 'Pixel wipes them quietly. Brick wrecks the server fast, and loud.' },
  panel: { name: 'the backup alarm panel', goal: 'Knock out the backup alarm panel', pixel: 'DISABLE', pDur: 5, brick: 'SMASH', bDur: 1.1, sub: 'Pixel disables it quietly. Brick smashes it fast, and loud.' },
  bug: { name: 'the listening bug', goal: 'Plant the bug on the security desk', any: 'PLANT', anyDur: 2.5, sub: 'Anyone can plant it. Just don\u2019t get seen doing it.' },
};
const CHAL_POOL = ['noalarm', 'noko', 'nocuff', 'quiet', 'nohint', 'lobby', 'fast', 'crew'];
function pickChallenges(L, R) {
  const n = L.n;
  if (n < 10) return [];
  if (n === 10) return ['noko'];
  const cnt = n < 20 ? 1 : n < 60 ? 1 + (R() < 0.45 ? 1 : 0) : n < 100 ? 2 : 2 + (R() < 0.4 ? 1 : 0);
  const pool = CHAL_POOL.slice();
  if (L.mission === 'vault') pool.push('sweep', 'sweep');
  if (L.cams) pool.push('camson');
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const out = [];
  for (const c of pool) { if (!out.includes(c)) out.push(c); if (out.length >= cnt) break; }
  return out;
}
function planMission(L, forcedType = null) {
  const n = L.n, d = L.district, DC = DCFG[d] || DCFG[0], R = mulberry(n * 7717 + 13);
  const type = forcedType || MLETTER[(MISSION_PLAN[d] || MISSION_PLAN[0])[n % 20]] || 'vault';
  L.mission = type; L.secDoor = DC.secDoor; L.cardLv = DC.card; L.props = DC.props;
  L.side = DC.side && (type === 'package' || R() < 0.75) ? DC.side : null;
  L.target = null;
  if (type !== 'vault') {
    const T = TGT[type];
    L.target = { type, kind: T.kind, ic: T.ic, value: Math.round((T.base + T.per * d) / 5000) * 5000 };
    if (type === 'sabotage') { const ks = Object.keys(SAB), m = ks[Math.floor(R() * ks.length)]; L.target.mode = m; L.target.name = SAB[m].name; }
    else L.target.name = T.names[Math.floor(R() * T.names.length)];
    L.bags = clamp(Math.round(L.bags * 0.5), 2, 4);
  }
  L.box = 100 + Math.floor(R() * 850);
  L.cardPick = { staff: R() < 0.55, security: R() < 0.5 };
  L.challenges = pickChallenges(L, R);
  return L;
}
const LEVELS = Array.from({ length: JOB_COUNT }, (_, n) => planMission(makeLevel(n)));
/* ---------- v3: progressive first session ---------- */
const EARLY_JOBS = [
  ['First score','vault','Move. Hack. Take the cash. Escape.'],
  ['Meet Brick','vault','Brick handles guards and forces doors.'],
  ['Better together','vault','Switch crew, then use Follow to regroup.'],
  ['Keys to the getaway','vault','Crew aboard. Wheels drives to the exit.'],
  ['Eyes off the prize','vault','Pixel can disable cameras at the security terminal.'],
  ['One box. One target.','deposit','Identify the box, take its contents, escape.'],
  ['Heavy lifting','package','Brick carries heavy packages faster.'],
  ['Copy. Paste. Escape.','data','Pixel starts the download. Keep the crew safe.'],
  ['A little disruption','sabotage','Complete the sabotage, then beat the response.'],
  ['The Maple Street score','vault','Your first major score. Put the crew to work.']
];
function curateEarlyJobs(){
  EARLY_JOBS.forEach(([name,type,lesson],i)=>{
    const L=planMission(makeLevel(i),type);
    Object.assign(L,{name,lesson,newThing:lesson,tutorial:false,early:true,radio:false,jams:0,events:0,night:false,
      vaultTime:i<4?4:8,detect:i<4?.28:.42,chase:.65,speed:1.05,ko:75,
      timers:[55,120,165,225],bags:i===0?1:i<4?2:i===9?4:2,loot:i===9?1.8:1,
      guards:i===0?[]:i===2||i===3?[]:i===1?['lobbyEasy']:['lobbyEasy','staff'],cams:i===4||i===9?1:0,
      lasers:0,sensors:0,drones:0,challenges:[],cardLv:0,secDoor:false,side:null,props:'none',
      tag:i===9?'Major score':'Easy'});
    if(L.cams)L.guards.push('operator');
    if(i===6)L.target.value=120000;
    L.blurb=blurbOf(L);LEVELS[i]=L;
  });
}
function teachingFor(i,p=loadProgress()){
  return i>=0&&i<4&&!p.onboardingComplete&&!(p.stars[i]>0);
}
function lessonActive(){return !!(game&&game.lesson);}
function lessonAllows(action){
  if(!lessonActive())return true;
  const n=game.lesson.job;
  return action==='switch'?n>0:action==='drive'?n>=3:action==='follow'?n>=2:action==='orders'?false:action==='hint'?false:true;
}
function tutorialBank(res){
  // A small deterministic branch with one entrance, one vault and a clear return path.
  const G=res.G,Z=res.Z,S=res.spec;
  const put=(x,y,c,z)=>{G[y][x]=c;Z[y][x]=z;};
  for(let y=4;y<=24;y++)for(let x=7;x<=32;x++)put(x,y,',','out');
  for(let y=14;y<=24;y++)for(let x=12;x<=27;x++)put(x,y,x===12||x===27||y===14||y===24?'#':'.',x===12||x===27||y===14||y===24?'wall':'staff');
  for(let y=15;y<=17;y++)for(let x=20;x<=26;x++)put(x,y,'v','vault');
  for(let y=14;y<=18;y++)put(19,y,'#','wall');
  for(let x=19;x<=27;x++)put(x,18,'#','wall');
  put(21,18,'V','vault');put(22,18,'V','vault');put(24,18,'H','wall');
  put(19,24,'K','staff');put(13,14,'B','hall');put(12,17,'S','wall');put(23,16,'$','vault');
  put(14,16,'d','staff');put(15,16,'d','staff');put(25,22,'p','staff');
  Object.assign(S,{K:{x:19,y:24},B:{x:13,y:14},F:{x:19,y:24},V:{x:21,y:18},H:{x:24,y:18},S:{x:12,y:17,dir:1},
    wA:18,wB:24,vault:{x0:20,x1:26},coffee:[14,18],Q:null,side:null,tgt:null,cards:{},cams:[],lasers:[],sensors:[],
    floors:[],props:[],rug:null,atms:[],labels:[{t:'MAPLE STREET / CASH OFFICE',x:19.5,y:21.9,s:9,c:'rgba(70,55,35,.5)'},{t:'THE SCORE',x:23.5,y:15.6,s:8,c:'rgba(230,235,250,.6)'}]});
  return res;
}
function setupLesson(){
  const p=loadProgress(),active=teachingFor(levelIdx,p)&&!level.endless&&!level.daily&&!(levelIdx>0&&!isTouch&&playerCount>1);
  game.lesson=active?{job:levelIdx,key:'',idle:0,best:Infinity,guideT:0,followLearned:false,switchLearned:false,escape:null}:null;
  document.body.dataset.lesson=active?String(levelIdx+1):'';
  if(!active)return;
  game.tipQ=[];game.tip=null;game.complications.max=0;game.districtFx.nextAt=Infinity;
  game.coop=[];game.hints=0;clearMissionTimers();civilians=[];
  if(levelIdx===0){
    pixel.x=19.5*TILE;pixel.y=26.2*TILE;van.x=19.5*TILE;van.y=28.3*TILE;
    brick.inVan=true;door.K.hackDur=1.15;game.vaultTime=2.2;
    // Only the teaching action is offered. No optional terminal, throw or overclock.
  }else if(levelIdx===1){
    game.controlled=1;pixel.inVan=true;
    const g=guards[0];if(g){g.x=brick.x+2.8*TILE;g.y=brick.y;g.wps=[[tX(g.x),tX(g.y)],[tX(g.x),tX(g.y)-1]];g.wp=0;g.path=null;g.facing=-Math.PI/2;g.faceTarget=g.facing;g.speed=.38*TILE;}
    door.V.open=true;game.vault.state='open';game.vault.prog=1;
    door.K.locked=false;door.K.how='opened';
  }else if(levelIdx===2){game.controlled=0;}
  if(levelIdx===3){
    // A clear road is sufficient for the first driving lesson; security comes later.
    guards=[];civilians=[];
    van.x=25*TILE;van.y=28.3*TILE;
  }
  ui.kbdHint.textContent='WASD / arrows to move · Hold E to interact';
}
function lessonObjective(){
  const l=game.lesson,e=roster[game.controlled],n=l.job;
  const make=(key,text,target,step=0,who=null,sub='')=>{l.nextKey=key;return{step,who,text,sub,target,alts:[]};};
  const moveCopy=isTouch?'Drag the left stick':'WASD / arrows';
  const actCopy=isTouch?'Hold the action button':'Hold E / Space';
  const switchCopy=isTouch?'Tap the glowing portrait':'Tab to switch · 1 Pixel / 2 Brick';
  if(l.escape)return make('escape','NICE WORK. HOLD TIGHT.',van,3);
  if(n===0){
    if(door.K.locked)return make('door',dist(pixel.x,pixel.y,door.K.x,door.K.y)<1.65*TILE?'HOLD HACK':'MOVE TO THE DOOR',SPOT.K,0,pixel,dist(pixel.x,pixel.y,door.K.x,door.K.y)<1.65*TILE?actCopy:moveCopy);
    if(game.vault.state!=='open')return make('vault',game.vault.state==='running'?'OPENING THE VAULT':'OPEN THE SMALL VAULT',SPOT.panel,1,pixel,game.vault.state==='running'?'Almost there…':actCopy);
    if(!pixel.carrying&&game.lootValue===0)return make('cash','TAKE THE CASH',bags[0],2,pixel,isTouch?'Tap GRAB':'Press E to grab');
    return make('van','GET TO THE VAN',van,3,pixel,moveCopy);
  }
  if(n===1&&guards[0]&&!guards[0].tied){
    const g=guards[0];return make('brick',g.state==='ko'?'HOLD TIE UP':'BRICK: SNEAK UP & PUNCH',g,0,brick,g.state==='ko'?actCopy:isTouch?'Move close, then tap PUNCH':'Move close, then press E');
  }
  if(n===2&&!l.switchLearned)return make('switch','SWITCH TO BRICK',null,0,brick,switchCopy);
  if(n===2&&!l.followLearned)return make('follow','TURN ON FOLLOW',null,0,null,isTouch?'Tap Follow':'Press F');
  if(n===2&&game.vault.state==='locked'&&game.controlled!==0)return make('pixel','SWITCH TO PIXEL',SPOT.K,0,pixel,switchCopy);
  const ready=game.lootValue>0,carried=crew.find(c=>c.carrying);
  if(n<3&&(ready||carried))return make('return','GET TO THE VAN',van,3,carried||e,moveCopy);
  if(n===3&&ready){
    const outside=crew.find(c=>!c.inVan);
    if(outside)return make('board','EVERYONE INTO THE VAN',van,3,outside,isTouch?'Follow brings your mate. Tap GET IN.':'F: Follow · E: Get in · Tab: switch');
    if(e!==van)return make('wheels','SWITCH TO WHEELS',null,3,van,isTouch?'Tap Wheels':'Press 3');
    return make('drive','DRIVE TO THE EXIT',exitPoint(),3,van,moveCopy);
  }
  const o=game.tgt?specialObjective():vaultObjective();l.nextKey='core'+o.step;return o;
}
function tutorialAction(e){
  if(!lessonActive()||game.lesson.job!==0)return null;
  const near=t=>dist(e.x,e.y,t.x,t.y)<1.8*TILE;
  if(game.lesson.escape)return {label:'ESCAPING',disabled:true};
  if(e.carrying)return{label:'TO VAN',disabled:true};
  if(door.K.locked&&near(door.K))return{label:'HACK',kind:'hold',dur:1.15,get:()=>door.K.hack,set:v=>door.K.hack=v,done:()=>openDoor(door.K,e,'hacked'),target:door.K};
  if(!door.K.locked&&game.vault.state==='locked'&&near(term.H))return{label:'CRACK',kind:'hold',dur:.9,get:()=>term.H.hold,set:v=>term.H.hold=v,done:startCrack,target:term.H};
  if(game.vault.state==='open'&&bags[0]&&!bags[0].carrier&&!bags[0].secured&&near(bags[0]))return{label:'GRAB',kind:'press',run:()=>pickUp(e,bags[0]),target:bags[0]};
  return {label:game.vault.state==='running'?'OPENING':'ACT',disabled:true};
}
function updateLesson(dt){
  const l=game.lesson;if(!l)return;
  if(l.job===2){if(game.controlled===1)l.switchLearned=true;if(l.switchLearned&&game.follow)l.followLearned=true;}
  const e=roster[game.controlled];
  if(l.job<3){
    if(e!==van&&e.carrying&&dist(e.x,e.y,van.x,van.y)<2*TILE)secureBag(e.carrying);
    if(game.lootValue>0&&e!==van&&(e.inVan||dist(e.x,e.y,van.x,van.y)<2*TILE)&&!l.escape){
      crew.forEach(c=>{if(c.carrying)secureBag(c.carrying);c.inVan=true;crewOrderClear(c)});
      van.auto=null;l.escape={t:0};game.follow=false;resetInput();banner('SCORE SECURED','Wheels has the getaway.','gold');
    }
    if(l.escape){l.escape.t+=dt;van.x+=dt*5*TILE;van.angle=0;game.controlled=2;if(l.escape.t>1.15)endGame('escaped');return;}
  }
  const o=lessonObjective(),target=o.target,dd=target?dist(e.x,e.y,target.x,target.y):Infinity;
  const working=game.currentAction&&!game.currentAction.disabled&&actionHeldNow();
  if(l.nextKey!==l.key||dd<l.best-8||working){l.idle=0;l.best=dd;l.key=l.nextKey;}else l.idle+=dt;
  if(target){l.guideT-=dt;if(l.guideT<=0){l.guideT=.5;game.hint={text:'',from:e,to:target,path:hintPath(e,target,e===van),t:1};}}
  document.body.classList.toggle('lesson-help',l.idle>8);
  if(l.idle>16)o.sub=(isTouch?'Follow the gold trail. ':'Follow the gold trail. ')+(game.currentAction&&!game.currentAction.disabled?(isTouch?'Use the action button.':'Use E / Space.'):(o.sub||''));
  game.lessonObjective=o;
}

/* ---------- THE UNDERWORLD: one reusable level slot, bounded saves ---------- */
const ENDLESS=DAILY+1, UW_SALT='HC-UW-1';
const UW_MODS={
 clean:{name:'CLEAN JOB',text:'No alarm: +$35K bonus.'},jackpot:{name:'JACKPOT',text:'More valuable loot; extra security.'},hot:{name:'HOT EXTRACTION',text:'Alarm starts when the primary score is secured.'},
 blackout:{name:'BLACKOUT',text:'Crew lights reveal the dark facility.'},alert:{name:'HIGH ALERT',text:'Faster suspicion, with normal escape windows.'},
 cameras:{name:'CAMERA GRID',text:'Wider, faster camera sweeps. Pixel can cut the network.'},radio:{name:'RADIO STORM',text:'Shorter radio checks; two replies available.'},
 oneWay:{name:'ONE WAY OUT',text:'After the score, use the north tunnel exit.'},lockdown:{name:'LOCKDOWN',text:'After the score the lobby shutters close. Back access stays open.'},
 heavy:{name:'HEAVY SCORE',text:'A valuable package. Bring Brick.'},digital:{name:'DIGITAL FORTRESS',text:'Extract the data through layered electronics.'},getaway:{name:'GETAWAY TEST',text:'Use the far north tunnel. Keep Wheels ready.'}
};
function uwNumber(v,fallback=161){return Number.isSafeInteger(+v)&&+v>=161?Math.min(+v,Number.MAX_SAFE_INTEGER-1):fallback;}
function uwHash(text){let h=2166136261;for(const c of text){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0;}
function uwTitle(inf){return inf>=100?'UNDERWORLD MYTH':inf>=50?'CRIME LEGEND':inf>=25?'MASTER THIEF':inf>=10?'PROFESSIONAL':'ROOKIE OUTLAW';}
function uwMilestone(num){return num%50===0?'UNDERWORLD MILESTONE':num%25===0?'LEGEND HEIST':num%10===0?'ELITE HEIST':num%5===0?'MILESTONE':'ENDLESS HEIST';}
function makeUnderworld(num,choice=0){
  num=uwNumber(num);choice=clamp(choice|0,0,2);
  const seed=uwHash(`${UW_SALT}:${num}:${choice}`),R=mulberry(seed),depth=num-160;
  const tier=num<=170?1:num<=190?2:num<=220?3:4,pressure=1-Math.exp(-depth/90);
  const L=makeLateLevel(149+(num%10));L.district=Math.floor(R()*8);
  let type=['vault','deposit','package','data','sabotage','diamond','multi'][(num+choice*2)%7];
  const mods=[['clean','jackpot','hot'][choice]],extra=['blackout','alert','cameras','radio','oneWay','heavy','digital','getaway','lockdown'];
  if(tier>=2){const pool=extra.filter(id=>!(id==='lockdown'&&choice===2));mods.push(pool[Math.floor(R()*pool.length)]);}
  if(mods.includes('heavy'))type='package';if(mods.includes('digital'))type='data';
  planMission(L,type);
  Object.assign(L,{endless:true,endlessNumber:num,choice,seed,n:ENDLESS,tutorial:false,early:false,tier,
    name:['The quiet score','Jackpot run','Hot extraction'][choice]+' / '+['Deep vault','Relay station','Blacksite','Smuggler depot','Forgotten reserve'][num%5],
    tag:uwMilestone(num),mods,night:mods.includes('blackout'),jams:tier<3?1:2,events:2,
    detect:Math.min(1.55,1.3+pressure*.15+(mods.includes('alert')?.1:0)),speed:1.8+pressure*.16,chase:1.16+pressure*.08,
    vaultTime:23+Math.round(pressure*8),ko:30,radio:true,radioT:mods.includes('radio')?7:9,
    cams:5,lasers:3,
    sensors:2+(tier>=3?1:0),drones:tier>=3?3:2,bags:type==='vault'?6:3,
    timers:[20,55,85,130],cardLv:2,cardPick:{staff:true,security:true},secDoor:true,
    loot:1.15+pressure*.5+(choice===1?.5:0)+(num%5===0?.15:0),
    challenges:choice===0?['noalarm','noko']:['crew','fast'],newThing:mods.map(m=>UW_MODS[m].text).join(' '),tip:'Planning is optional. Every crew role is available.'});
  L.guards=['lobby','staff','top','teller','staff2','lobby2','vaultGuard','operator','outside'];
  if(choice===1)L.guards.splice(L.guards.length-1,0,'staff');
  if(L.target)L.target.value=Math.round((180000+pressure*110000)*(choice===1?1.35:1)/5000)*5000;
  L.blurb=blurbOf(L);return L;
}
function validateGenerated(res,L){
  if(!res||!res.G||!res.spec)return false;
  const G=res.G,S=res.spec,at=(x,y)=>G[y]&&G[y][x];
  function flood(start,openVault,road=false){
    const ok=(x,y)=>{const c=at(x,y);return c!=null&&(road?c==='=':!HARD.has(c)&&(openVault||c!=='V'));};
    const seen=new Set(),q=[start];if(!ok(...start))return seen;seen.add(start.join(','));
    for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(!seen.has(k)&&ok(nx,ny)){seen.add(k);q.push([nx,ny]);}}}return seen;
  }
  const pre=flood([15,25],false),post=flood([15,25],true),has=(set,x,y)=>set.has(x+','+y);
  if(!has(pre,S.H.x,S.H.y+1))return false;
  if(![[S.S.x-1,S.S.y],[S.S.x+1,S.S.y]].some(p=>has(pre,...p)))return false;
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if('$G'.includes(at(x,y))&&!has(post,x,y))return false;
  if(S.tgt&&!has(post,S.tgt.ax,S.tgt.ay))return false;
  if(L.mission==='multi'&&(!S.cards.vault||!has(pre,...S.cards.vault)))return false;
  const drive=flood([15,28],true,true);
  if(!has(drive,MW-1,28)||!has(drive,MW-1,1)||!has(drive,Math.floor(S.park.alley.x),Math.floor(S.park.alley.y)))return false;
  // Each open approach and primary objective belongs to the same accessible component.
  return has(pre,S.K.x,S.K.y+1)&&has(pre,S.B.x,S.B.y-1);
}
function generateUnderworldBank(L){
  const go=genOpts(L);let res=null;
  for(let i=0;i<32;i++){
    res=generateBank((L.seed+Math.imul(i,7777))>>>0,go);
    if(validateGenerated(res,L)&&res.spec.lasers.length>=L.lasers&&res.spec.sensors.length>=L.sensors){L.generationAttempt=i;L.effectiveSeed=(L.seed+Math.imul(i,7777))>>>0;return res;}
  }
  // Safe fixed topology; target type and contract identity remain intact.
  for(let i=1;i<=64;i++){
    res=generateBank(i,{order:'BHV',officeSide:'left',counterSide:'right',tkind:go.tkind,sabMode:go.sabMode});
    if(validateGenerated(res,L)){L.generationAttempt=32+i;L.effectiveSeed=i;L.fallback=true;L.lasers=Math.min(L.lasers,res.spec.lasers.length);L.sensors=Math.min(L.sensors,res.spec.sensors.length);L.blurb=blurbOf(L);return res;}
  }
  throw new Error('No reachable Underworld layout');
}
function stageUnderworld(choice){
  const p=loadProgress();if(!p.endlessUnlocked)return false;
  if(choice!==undefined)p.currentEndlessChoice=clamp(choice|0,0,2);
  const L=makeUnderworld(p.currentEndlessLevel,p.currentEndlessChoice);
  p.currentEndlessContractSeed=L.seed;commitProgress(p);LEVELS[ENDLESS]=L;return true;
}
function startUnderworld(){
  const p=loadProgress();if(!p.endlessUnlocked)return;
  if(!p.endlessIntroSeen){openUnderworldReveal();return;}
  if(stageUnderworld())playLevel(ENDLESS,false);
}
function openUnderworldChoices(){
  const p=loadProgress();if(!p.endlessUnlocked)return;
  Sound.ensure();$('uwTitle').textContent=`LEVEL ${p.currentEndlessLevel}`;
  $('uwRank').textContent=`INFAMY ${p.infamy} · ${uwTitle(p.infamy)} · NEXT MILESTONE ${Math.ceil((p.currentEndlessLevel)/5)*5}`;
  $('uwContracts').innerHTML=[0,1,2].map(c=>{
    const L=makeUnderworld(p.currentEndlessLevel,c),world=generateUnderworldBank(L);
    const values=world.G.flat().filter(v=>v==='$'||v==='G').sort((a,b)=>(a==='G')-(b==='G')).slice(0,L.bags);
    const potential=values.reduce((sum,v)=>sum+(v==='G'?60000:25000)*L.loot,0)+(L.target?L.target.value:0);
    return `<article class="uw-contract ${p.currentEndlessChoice===c?'selected':''}"><small>${L.tag} / TIER ${L.tier}</small><h3>${L.name.split(' / ')[0]}</h3><p>${DISTRICTS[L.district].name} · ${MTYPES[L.mission].tag}</p><div class="uw-mods">${L.mods.map(m=>`<b>${UW_MODS[m].name}</b><span>${UW_MODS[m].text}</span>`).join('')}</div><p>${blurbOf(L)}</p><p class="uw-pay">SCORE UP TO <b>${fmtMoney(potential)}</b></p><small>Optional: ${L.challenges.map(x=>CHAL[x].name).join(' / ')}</small><div class="btn-col"><button class="btn primary" data-uw-play="${c}">Take contract</button><button class="btn secondary" data-uw-plan="${c}">Plan heist</button></div></article>`;
  }).join('');
  show('underworld');
}
function openUnderworldReveal(){
  if(!loadProgress().endlessUnlocked)return;
  Sound.ensure();show('reveal');$('revealScreen').classList.remove('revealing');void $('revealScreen').offsetWidth;$('revealScreen').classList.add('revealing');
}
function completeUnderworldReveal(){
  const p=loadProgress();if(!p.endlessUnlocked)return;p.campaignEndingSeen=true;p.endlessIntroSeen=true;commitProgress(p);startUnderworld();
}
function applyUnderworld(){
  if(!level.endless)return;
  game.uw={triggered:false};game.districtFx.nextAt=32;
  game.complications.seed=level.seed;game.complications.nextAt=30;game.complications.max=2;
  // Guard patrols and all structural security are seeded; incidental reactions may vary.
  const R=mulberry(level.seed^0xa911);cameras.forEach(c=>{c.phase=R()*TAU;if(level.mods.includes('cameras')){c.period*=.78;c.range*=1.12;}});
  if(level.mods.includes('getaway'))game.uw.exit='top';
  document.body.classList.add('underworld-play');
}
function updateUnderworld(){
  if(!level.endless||!game.uw||game.uw.triggered)return;
  const scored=game.tgt?['done','secured'].includes(game.tgt.state):game.bagsSecured>0;
  if(!scored)return;game.uw.triggered=true;
  if(level.mods.includes('oneWay')||level.mods.includes('getaway')){game.uw.exit='top';police.blocks=police.blocks.filter(b=>b.route!=='top');police.roadblocks=police.blocks;police.blockedRoutes=police.blockedRoutes.filter(r=>r!=='top');banner('NORTH TUNNEL ONLY','Follow the gold exit arrows.','gold');}
  if(level.mods.includes('lockdown')){door.F.closed=true;door.B.locked=false;door.B.how='opened';banner('LOBBY SHUTTERS CLOSED','Back access remains open.','orange');mmDirty=true;}
  if(level.mods.includes('hot'))raiseAlarm('Underworld extraction beacon tripped',pixel);
}
function finishUnderworld(prog,stars){
  if(!level.endless||!stars)return 0;
  const n=level.endlessNumber;if(n<=prog.highestEndlessLevelCompleted)return 0;
  prog.highestEndlessLevelCompleted=n;prog.currentEndlessLevel=uwNumber(n+1,n);prog.infamy=Math.max(0,n-160);prog.currentEndlessContractSeed=null;
  let bonus=level.mods.includes('clean')&&game.alarm.level===0?35000:0;
  if(n%5===0&&n>prog.claimedEndlessMilestones.through){
    bonus+=n%50===0?150000:n%25===0?90000:n%10===0?50000:20000;prog.claimedEndlessMilestones.through=n;
    if(n%25===0&&!prog.paints.includes('underworld'))prog.paints.push('underworld');
    if(n%50===0&&!prog.paints.includes('legend'))prog.paints.push('legend');
  }
  return bonus;
}

curateEarlyJobs();
/* the daily job: one generated job per calendar day, with a twist and a first-clear bonus */
const TWISTS = [
  { name: 'Payday', text: 'Every bag is worth double today.', f: L => { L.loot = 2; } },
  { name: 'Blackout', text: 'The power is out, so it\u2019s lights out for the whole job.', f: L => { L.night = true; if (!L.guards.includes('outside')) L.guards.push('outside'); } },
  { name: 'Skeleton crew', text: 'Two guards called in sick, but the Boss is off too. No hints today.', f: L => {
    const pat = L.guards.filter(r => r !== 'operator' && r !== 'outside');
    L.guards = [...pat.slice(0, Math.max(1, pat.length - 2)), ...L.guards.filter(r => r === 'operator' || r === 'outside')]; L.noHints = true; } },
  { name: 'Jumpy guards', text: 'Guards spot you faster, and every bag pays 50% more.', f: L => { L.detect = +(L.detect * 1.2).toFixed(2); L.loot = 1.5; } },
  { name: 'Rush hour', text: 'The cops are close by. Alarm timers run 30% faster, and every bag pays 50% more.', f: L => { L.timers = L.timers.map(t => Math.max(6, Math.round(t * 0.7))); L.loot = 1.5; } },
  { name: 'Laser show', text: 'The cameras are out for repairs, but every laser is on.', f: L => { L.cams = 0; L.guards = L.guards.filter(r => r !== 'operator'); L.lasers = 3; } },
];
function todayKey() { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
function makeDaily() {
  const key = todayKey(), p = loadProgress();
  if (p.daily.key !== key) { p.daily = { key, base: clamp((p.unlocked | 0) - 1, 3, JOB_COUNT - 1), stars: 0, best: 0, paid: false }; commitProgress(p); }
  const R = mulberry(key), base = clamp(p.daily.base | 0, 3, JOB_COUNT - 1), tw = TWISTS[Math.floor(R() * TWISTS.length)];
  const L0 = makeLevel(base); L0.district = Math.floor(R() * (Math.floor(base / 20) + 1)); planMission(L0);
  const L = Object.assign(L0, { n: DAILY, daily: key, base, tag: 'Daily', tutorial: false, layout: null, seed: (key * 7 + 12345) | 0 });
  L.name = tw.name; L.twist = tw.name; L.newThing = tw.text; L.bonus = 100000 + base * 4000;
  tw.f(L); L.blurb = blurbOf(L); L.tip = JOB_TIPS[key % JOB_TIPS.length];
  LEVELS[DAILY] = L;
  return L;
}

/* ---------- state ---------- */
let game = null, pixel = null, brick = null, van = null;
let crew = [], roster = [], guards = [], civilians = [], cameras = [], bags = [];
let police = { cars: [], blocks: [] }, popups = [], particles = [], noisePulses = [], logList = [], stats = {};
const DISTRICT_HEARING = [1.0, 0.9, 0.82, 1.12, 1.05, 1.0, 1.12, 0.86];
const DISTRICT_MECH = [
  {id:'maple',name:'LEARN THE CREW',passive:'sleepy'},
  {id:'downtown',name:'BUSY PUBLIC SPACE',passive:'publicMask'},
  {id:'harbor',name:'LOGISTICS + LOADING',passive:'machinery'},
  {id:'uptown',name:'PRIVATE SECURITY',event:'audit'},
  {id:'federal',name:'PROCEDURAL SECURITY',event:'checkpoint'},
  {id:'skyline',name:'VERTICAL CORPORATE NETWORK',event:'heartbeat'},
  {id:'diamond',name:'HIGH-VALUE SHOWROOM',event:'inspection'},
  {id:'mint',name:'SYSTEMS WORK TOGETHER',event:'sync'},
];
function makeDistrictMechanics(L){
  const d=L.district|0, seed=((L.seed||L.n||1)*2654435761+d*97)>>>0, R=mulberry(seed);
  return {id:d,profile:DISTRICT_MECH[d],nextAt:d<2?rand(34,54):rand(24,42),activeUntil:0,lastAt:-99,shown:false,phase:0,machineryOn:false,auditDoor:null,inspection:null,sectorUntil:0,rng:R};
}
function districtPublicMaskAt(x,y){
  if(!game||!game.districtFx)return 1; const d=level.district|0, z=zoneOf(tX(x),tX(y));
  if(d===1 && (z==='lobby'||z==='outside'))return .78;
  if(d===2 && game.districtFx.machineryOn && (z==='outside'||z==='staff'||z==='vault'))return .68;
  return 1;
}
function districtTip(text){if(!game.districtFx.shown){game.districtFx.shown=true;toast(text,3.4);}}
function districtEventConflict(){return complicationActive('restart')||complicationActive('camera');}
function districtSecurityIncident(x,y,severity=1){
  if(game.alarm.level>0)return; const inc=makeIncident('SECURITY_FAULT',x,y,severity,severity,null); setSecurityAwareness(Math.max(game.security.awareness,severity>=2?1:0),inc);
  const g=guards.filter(q=>q.state!=='ko').sort((a,b)=>dist(a.x,a.y,x,y)-dist(b.x,b.y,x,y))[0]; if(g)giveGuardIncident(g,inc,inc.confidence,true);
}
function districtRadioCheck(){
  const pool=guards.filter(g=>g.kind!=='manager'&&g.kind!=='swat'&&g.state!=='chase'); if(!pool.length)return;
  const ko=pool.filter(g=>g.state==='ko'), g=(ko.length?ko:pool)[Math.floor(game.districtFx.rng()*(ko.length?ko:pool).length)];
  popup(g.x,g.y-28,'RADIO CHECK','#8fe3ff',12); Sound.sfx.radio();
  if(g.state==='ko'){if(!g.call)g.call={t:0,delay:(level.district===4?1.7:2.2),dur:level.radioT,ans:0,rung:false,ringT:0};else if(!g.call.rung)g.call.t=Math.max(g.call.t,g.call.delay-.3);}
  else popup(g.x,g.y-42,'ALL CLEAR','#4fdcb0',11);
}
function districtEvent(){
  const f=game.districtFx,d=level.district|0; if(game.alarm.level>0||!f||districtEventConflict())return false;
  if(d===0){const g=guards.find(q=>q.state==='patrol');if(g){setLook(g,2.2,false,g.facing);toast('A familiar customer holds the guard in conversation.',2.5);}return !!g;}
  if(d===1){for(const c of civilians.slice(0,Math.min(3,civilians.length)))if(c.state==='normal')c.pause=Math.max(c.pause,.8+f.rng()*1.4);toast('LOBBY RUSH — more eyes are crossing the public floor.',2.6);districtTip('Downtown street noise masks small sounds, but witnesses still see everything.');return true;}
  if(d===2){f.machineryOn=true;f.activeUntil=game.time+10;toast('MACHINERY RUNNING',2.5);districtTip('Harbor machinery masks modest sounds while it runs.');return true;}
  if(d===3){const ds=Object.values(door).filter(q=>q&&q.key&&q.how&&q.how!=='card');if(!ds.length)return false;const q=ds[Math.floor(f.rng()*ds.length)];f.auditDoor=q;toast('ACCESS AUDIT',2.5);missionTimeout(()=>{if(game.districtFx===f&&game.alarm.level===0){districtSecurityIncident(q.x,q.y,q.how==='smashed'?2:1);}},1800,q);districtTip('Uptown audits unusual secure-door access after a delay.');return true;}
  if(d===4){districtRadioCheck();const live=guards.filter(g=>g.state!=='ko'&&g.kind!=='operator');if(live.length){const g=live[Math.floor(f.rng()*live.length)];g.wp=(g.wp+1)%(g.wps?.length||1);g.path=null;}toast('CHECKPOINT ROTATION',2.5);districtTip('Federal security relies on disciplined posts and radio confirmation.');return true;}
  if(d===5){toast('NETWORK HEARTBEAT — temporary hacks being checked.',3);districtTip("Skyline's network periodically revalidates temporary software hacks.");missionTimeout(()=>{if(game.districtFx===f&&!term.S.hacked){securityRestartResync();Sound.sfx.hacked();}},1700);return true;}
  if(d===6){const t=game.tgt;if(!t||t.kind!=='case')return false;f.inspection=t;toast('DISPLAY INSPECTION',2.5);districtTip('Diamond managers periodically inspect high-value displays.');missionTimeout(()=>{if(game.districtFx===f&&game.alarm.level===0&&(t.displayState==='BROKEN'||t.moved)){districtSecurityIncident(t.x,t.y,t.displayState==='BROKEN'?2:1);}},2200,t);return true;}
  if(d===7){toast('SECURITY SYNC — status check incoming.',3);districtTip('The Mint synchronizes existing security systems, but cannot repair destroyed hardware or undo a master hack.');missionTimeout(()=>{if(game.districtFx===f&&!term.S.hacked){securityRestartResync();districtRadioCheck();const live=guards.filter(g=>g.state!=='ko'&&g.kind!=='swat');if(live.length){const g=live[Math.floor(f.rng()*live.length)];g.wp=(g.wp+1)%(g.wps?.length||1);g.path=null;}if(game.security.awareness>=2){const ds=Object.values(door).filter(q=>q&&q.key&&!q.locked&&q!==door.F);if(ds.length){const q=ds[0];q.locked=true;f.sectorUntil=game.time+7;missionTimeout(()=>{if(game.districtFx===f&&q){q.locked=false;normalizeDoorState(q);}},7000,q);}}}},1800);return true;}
  return false;
}
function updateDistrictMechanics(dt){
  if(level.early)return;
  const f=game.districtFx;if(!f)return;if(f.machineryOn&&game.time>=f.activeUntil)f.machineryOn=false;
  if(game.alarm.level>0)return;if(game.time<f.nextAt)return;
  if(districtEvent()){f.lastAt=game.time;f.nextAt=game.time+rand(level.district<3?42:34,level.district<6?64:54);}else f.nextAt=game.time+8;
}

const door = {}, term = {};
const fx = { shake: 0 };
let mmDirty = true;
let lasers = [], sensors = [], drones = [], cardPicks = [], level = LEVELS[0], levelIdx = 0, bgDirty = true;

/* ---------- what blocks what ---------- */
function isWallTile(x, y) { const c = tileAt(x, y); return c === '#' || c === 'S' || c === 'H' || c === 'x'; }
function solidForCrew(x, y) {
  const c = tileAt(x, y);
  if (c === null || HARD.has(c)) return true;
  switch (c) { case 'K': return door.K.locked; case 'B': return door.B.locked; case 'V': return !door.V.open; case 'F': return door.F.closed; case 'Q': return !!door.Q && door.Q.locked; case 'E': case 'L': return !!door.E && door.E.locked; default: return false; }
}
function solidForGuard(x, y) {   // guards carry keys, so K and B never stop them
  const c = tileAt(x, y);
  if (c === null || HARD.has(c)) return true;
  if (c === 'V') return !door.V.open;
  if (c === 'F') return door.F.closed;
  return false;
}
function solidForBag(x, y) { return LOW_FURN.has(tileAt(x, y)) ? false : solidForCrew(x, y); }
const SIGHT = new Set(['#', 'P', '%', 'u', 'S', 'H', 'x', 'f', 'r', 'C', 'M']);
function blocksSight(x, y) {
  const c = tileAt(x, y);
  if (c === null || SIGHT.has(c)) return true;
  switch (c) { case 'K': return door.K.locked; case 'B': return door.B.locked; case 'V': return !door.V.open; case 'F': return door.F.closed; case 'Q': return !!door.Q && door.Q.locked; case 'E': case 'L': return !!door.E && door.E.locked; default: return false; }
}
function exitsOpen() { return !!game && (game.lootValue > 0 || game.alarm.level > 0); }
function solidForVan(x, y) {
  if(game&&game.uw&&game.uw.exit==='top'&&x>=MW-2&&y>3)return true;
  if (y < 0 || y >= MH || x < 0) return true;
  if (x >= MW) return !(exitsOpen() && (y <= 1 || y >= 27));
  return grid[y][x] !== '=';
}
function zoneOf(x, y) { return (x < 0 || y < 0 || x >= MW || y >= MH) ? 'out' : zoneGrid[y][x]; }
function inStaffArea(c) { if (c.inVan) return false; const z = zoneOf(tX(c.x), tX(c.y)); return z !== 'out' && z !== 'lobby'; }

/* ---------- line of sight ---------- */
function raycast(ox, oy, dx, dy, maxD) {
  let mx = tX(ox), my = tX(oy);
  const stepX = dx < 0 ? -1 : 1, stepY = dy < 0 ? -1 : 1;
  const ddx = dx === 0 ? 1e9 : Math.abs(TILE / dx), ddy = dy === 0 ? 1e9 : Math.abs(TILE / dy);
  let sx = dx === 0 ? 1e9 : (dx < 0 ? (ox - mx * TILE) / -dx : ((mx + 1) * TILE - ox) / dx);
  let sy = dy === 0 ? 1e9 : (dy < 0 ? (oy - my * TILE) / -dy : ((my + 1) * TILE - oy) / dy);
  for (let i = 0; i < 80; i++) {
    let d;
    if (sx < sy) { d = sx; sx += ddx; mx += stepX; } else { d = sy; sy += ddy; my += stepY; }
    if (d >= maxD) return maxD;
    if (blocksSight(mx, my)) return d;
  }
  return maxD;
}
function sightDist(ox, oy, facing, half, range, tx, ty) {
  const dx = tx - ox, dy = ty - oy, d = Math.hypot(dx, dy);
  if (d > range) return -1;
  if (d < 2) return 0;
  if (Math.abs(angNorm(Math.atan2(dy, dx) - facing)) > half) return -1;
  return raycast(ox, oy, dx / d, dy / d, d) >= d - 1 ? d : -1;
}

/* ---------- pathfinding (A*, 8 directions, no corner cutting) ---------- */
const NN = MW * MH;
const gS = new Float32Array(NN), fS = new Float32Array(NN), came = new Int32Array(NN), closedA = new Uint8Array(NN);
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
function heapPush(h, i) {
  h.push(i); let k = h.length - 1;
  while (k > 0) { const p = (k - 1) >> 1; if (fS[h[p]] <= fS[h[k]]) break; const t = h[p]; h[p] = h[k]; h[k] = t; k = p; }
}
function heapPop(h) {
  const top = h[0], last = h.pop();
  if (h.length) {
    h[0] = last; let k = 0;
    for (;;) {
      const l = 2 * k + 1, r = l + 1; let m = k;
      if (l < h.length && fS[h[l]] < fS[h[m]]) m = l;
      if (r < h.length && fS[h[r]] < fS[h[m]]) m = r;
      if (m === k) break;
      const t = h[m]; h[m] = h[k]; h[k] = t; k = m;
    }
  }
  return top;
}
function nearestOpen(x, y, solid) {
  if (!solid(x, y)) return [x, y];
  for (let r = 1; r <= 6; r++) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < MW && ny < MH && !solid(nx, ny)) return [nx, ny];
    }
  }
  return null;
}
function findPath(sx, sy, tx, ty, solid) {
  const s = nearestOpen(clamp(sx, 0, MW - 1), clamp(sy, 0, MH - 1), solid);
  const t = nearestOpen(clamp(tx, 0, MW - 1), clamp(ty, 0, MH - 1), solid);
  if (!s || !t) return null;
  sx = s[0]; sy = s[1]; tx = t[0]; ty = t[1];
  const start = sy * MW + sx, goal = ty * MW + tx;
  if (start === goal) return [];
  gS.fill(Infinity); closedA.fill(0); came.fill(-1);
  const h = [];
  const heur = (x, y) => { const ax = Math.abs(x - tx), ay = Math.abs(y - ty); return Math.max(ax, ay) + 0.414 * Math.min(ax, ay); };
  gS[start] = 0; fS[start] = heur(sx, sy); heapPush(h, start);
  let found = false;
  while (h.length) {
    const cur = heapPop(h);
    if (closedA[cur]) continue;
    if (cur === goal) { found = true; break; }
    closedA[cur] = 1;
    const cx = cur % MW, cy = (cur / MW) | 0;
    for (const [dx, dy, cost] of DIRS) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= MW || ny >= MH || solid(nx, ny)) continue;
      if (dx && dy && (solid(cx + dx, cy) || solid(cx, cy + dy))) continue;
      const ni = ny * MW + nx;
      if (closedA[ni]) continue;
      const ng = gS[cur] + cost;
      if (ng < gS[ni]) { gS[ni] = ng; came[ni] = cur; fS[ni] = ng + heur(nx, ny); heapPush(h, ni); }
    }
  }
  if (!found) return null;
  const path = [];
  for (let c = goal; c !== start && c !== -1; c = came[c]) path.push({ x: (c % MW + 0.5) * TILE, y: (((c / MW) | 0) + 0.5) * TILE });
  return path.reverse();
}

/* ---------- circle vs tile collision ---------- */
function pushOut(cx, cy, r, solid) {
  let px = 0, py = 0;
  const x0 = tX(cx - r), x1 = tX(cx + r), y0 = tX(cy - r), y1 = tX(cy + r);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (!solid(tx, ty)) continue;
    const ccx = cx + px, ccy = cy + py;
    const nx = clamp(ccx, tx * TILE, tx * TILE + TILE), ny = clamp(ccy, ty * TILE, ty * TILE + TILE);
    const dx = ccx - nx, dy = ccy - ny, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) continue;
    if (d2 > 1e-6) { const d = Math.sqrt(d2), k = (r - d) / d; px += dx * k; py += dy * k; }
    else {
      const l = ccx - tx * TILE, rt = tx * TILE + TILE - ccx, tp = ccy - ty * TILE, bt = ty * TILE + TILE - ccy;
      const m = Math.min(l, rt, tp, bt);
      if (m === l) px -= l + r; else if (m === rt) px += rt + r; else if (m === tp) py -= tp + r; else py += bt + r;
    }
  }
  return [px, py];
}
function resolve(e, solid) { const p = pushOut(e.x, e.y, e.r, solid); e.x += p[0]; e.y += p[1]; return p[0] !== 0 || p[1] !== 0; }
function moveCircle(e, dx, dy, solid) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (TILE * 0.3)));
  let hit = false;
  for (let i = 0; i < steps; i++) { e.x += dx / steps; e.y += dy / steps; if (resolve(e, solid)) hit = true; }
  return hit;
}
function circleHits(x, y, r, solid) {
  const x0 = tX(x - r), x1 = tX(x + r), y0 = tX(y - r), y1 = tX(y + r);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (!solid(tx, ty)) continue;
    const nx = clamp(x, tx * TILE, tx * TILE + TILE), ny = clamp(y, ty * TILE, ty * TILE + TILE);
    if ((x - nx) * (x - nx) + (y - ny) * (y - ny) < r * r) return true;
  }
  return false;
}

/* ---------- entities ---------- */
function makeCrew(id, name, role, color, tx, ty) {
  const muscle = role === 'muscle';
  return { id, name, role, color, x: tx * TILE, y: ty * TILE, r: (muscle ? 0.37 : 0.31) * TILE, facing: -Math.PI / 2,
    speed: (muscle ? 3.0 : 3.5) * TILE, carrying: null, inVan: false, cuffed: false, grab: 0, freeP: 0,
    punchCD: 0, punchFx: 0, walkT: 0, moving: false,
    skin: muscle ? '#c98b5e' : '#f0c29a', hat: muscle ? '#2e2b3a' : '#6d4fd0' };
}
function makeGuard(o) {
  const g = Object.assign({
    name: 'Guard', kind: 'guard', x: 0, y: 0, r: 0.34 * TILE, facing: Math.PI / 2, faceTarget: 0,
    state: 'patrol', wps: null, wp: 0, post: null, lookSeq: null, lookIdx: 0, lookT: 0,
    path: null, pi: 0, pathT: 0, stuckT: 0, lastX: 0, lastY: 0,
    meter: 0, noticed: false, hp: 1, stun: 0, koT: 0, koMax: 1, koAngle: 0.6, tied: false, tieP: 0,
    speed: 1.6 * TILE, chaseSpeed: 3.1 * TILE, pauseT: 0, pauseBase: 0,
    target: null, lastSeen: null, lastSeenAt: -99, lastSeenDir: 0, lostT: 99, huntPos: null, huntT: 0,
    searchPts: null, searchIdx: 0, searchT: 0, alertT: 0, awarenessState: 'calm',
    lastHeard: null, heardType: null, heardAt: -99, heardIntensity: 0, hearDecisionAt: -99, hornIgnoreUntil: -99, distractMem:{count:0,last:-99,x:0,y:0},
    evidenceSeen: new Set(), evidenceSenseT: rand(.12,.48), evidenceConfirm: null, evidenceTarget: null, evidenceSeverity: 0, evidencePriorityUntil: -99,
    knownIncident: null, knownIncidentType: null, knownIncidentPos: null, knownIncidentTime: -99, knownConfidence: 0,
    radioState: null, shoutCooldown: -99, contactCooldown: rand(.2,.8), lostReportAt: -99, responderIncident: null,
    searchRole:null, searchAssign:null, searchRoleUntil:0, searchOriginal:null, searchRetry:0, searchPause:0,
    lookDur: 2.5, lookBase: 0, lookRot: true, walkT: 0, moving: false, coffee: false, oneWay: false, skin: '#e8b48c'
  }, o);
  g.faceTarget = g.facing;
  return g;
}
function spawnPatrol(o) {
  const g = makeGuard(o);
  if (g.wps) {
    const i = randInt(0, g.wps.length - 1);
    g.x = (g.wps[i][0] + 0.5) * TILE; g.y = (g.wps[i][1] + 0.5) * TILE;
    g.wp = (i + 1) % g.wps.length; g.pauseT = rand(0.2, 1.4); g.pauseBase = rand(-Math.PI, Math.PI); g.facing = g.pauseBase;
  } else if (g.post) {
    g.x = (g.post[0] + 0.5) * TILE; g.y = (g.post[1] + 0.5) * TILE;
    g.facing = g.lookSeq[0][0]; g.lookT = g.lookSeq[0][1] * rand(0.4, 1);
  }
  g.faceTarget = g.facing;
  return g;
}
/* ---------- Prompt 18: stability / anti-softlock hardening ---------- */
let missionRunSeq=0, missionTimers=new Set(), saveWarned=false;
function clearMissionTimers(){ missionTimers.clear(); }
function missionTimeout(fn,ms,target=null){const task={ref:game,rid:game&&game.runId,at:(game?game.time:0)+ms/1000,fn,target};missionTimers.add(task);return task;}
function updateMissionTimers(){for(const task of Array.from(missionTimers)){if(task.ref!==game||task.rid!==game.runId){missionTimers.delete(task);continue;}if(game.time<task.at)continue;missionTimers.delete(task);if(!task.target||!task.target._invalid)task.fn();}}

function finite(n){return Number.isFinite(n);}
function safePoint(x,y,r=.25*TILE){return finite(x)&&finite(y)&&x>-TILE&&y>-TILE&&x<(MW+1)*TILE&&y<(MH+1)*TILE&&!circleHits(x,y,r,solidForBag);}
function normalizeDoorState(q){if(!q)return;if(q.how==='smashed'||q.destroyed){q.locked=false;q.open=true;q.smash=Math.max(1,+q.smash||1);}if(q.open)q.locked=false;q.hack=Math.max(0,+q.hack||0);q.smash=Math.max(0,+q.smash||0);}
function validateObjectiveState(){if(!game||game.mode==='end')return;const t=game.tgt;if(!t)return;if(t.bag){const b=t.bag;if(b.secured&&b.carrier){if(b.carrier.carrying===b)b.carrier.carrying=null;b.carrier=null;}if(!b.secured&&!b.carrier&&!safePoint(b.x,b.y,b.r||.25*TILE)){const sx=finite(t.x)?t.x:15*TILE,sy=finite(t.y)?t.y:15*TILE;b.x=clamp(sx,TILE,(MW-1)*TILE);b.y=clamp(sy,TILE,(MH-1)*TILE);b.vx=b.vy=0;resolve(b,solidForBag);}}if(level.mission==='diamond'&&t.state==='open'&&!t.bag)spawnTargetBag(t.x,t.y);if(level.mission==='package'&&!t.bag&&t.state!=='secured')spawnTargetBag(t.x,t.y);}
function validateCrewState(){if(!game||!roster.length)return;game.controlled=clamp(game.controlled|0,0,roster.length-1);const used=new Set([game.controlled]);game.coop=(game.coop||[]).map((ri,k)=>{ri=clamp(ri|0,0,roster.length-1);if(used.has(ri))ri=nextFreeCrew(ri,k);used.add(ri);return ri;});for(const c of crew){if(c.inVan){c.cuffed=false;if(c.order)crewOrderClear(c);if(c.carrying){const b=c.carrying;c.carrying=null;b.carrier=null;if(!b.secured){b.x=van.x;b.y=van.y;secureBag(b);}}}if((c===roster[game.controlled]||game.coop.some(i=>roster[i]===c))&&c.order)crewOrderClear(c);if(!finite(c.x)||!finite(c.y)){c.x=van.x-1.2*TILE;c.y=van.y;}}}
function validateVanState(){if(!van)return;if(!finite(van.x)||!finite(van.y)||!finite(van.speed)||!finite(van.angle)){van.x=15.2*TILE;van.y=28.3*TILE;van.speed=0;van.angle=0;}van.speed=clamp(van.speed,-12*TILE,18*TILE);van.angle=angNorm(van.angle);if(game&&game.mode==='play'&&van.x<-TILE){van.x=TILE;van.speed=0;}resolveVan();}
function validateReplayState(){if(!game)return;if(!game.replay)game.replay=makeReplayState(level);if(game.resultCommitted&&game.mode!=='end')game.resultCommitted=false;}
function validateMissionState(){if(!game)return;Object.values(door).forEach(normalizeDoorState);for(const c of cameras){if(c.destroyed){c.loopUntil=0;c.meter=0;}c.hackCD=Math.max(0,+c.hackCD||0);}for(const s of sensors){s.hackCD=Math.max(0,+s.hackCD||0);if(s.damaged)s.jamUntil=0;}for(const d of drones){d.hackCD=Math.max(0,+d.hackCD||0);if(d.damaged)d.hackUntil=0;}validateObjectiveState();validateCrewState();validateVanState();validateReplayState();}
function planEvents(n) {
  const pool = shuffle(['manager', 'coffee', 'flicker', 'inspection']), list = [];
  for (let i = 0; i < n; i++) list.push({ type: pool[i], at: i === 0 ? rand(35, 70) : rand(90, 140), done: false });
  return list;
}
function newGame(li) {
  clearMissionTimers();
  levelIdx = clamp(li | 0, 0, LEVELS.length - 1); level = LEVELS[levelIdx];
  buildLevel(levelIdx);
  const T = TILE, S = SPEC;
  door.K = { key: 'K', locked: true, how: null, hack: 0, smash: 0, fall: -1, x: (S.K.x + 0.5) * T, y: (S.K.y + 0.5) * T, name: 'staff door' };
  door.B = { key: 'B', locked: true, how: null, hack: 0, smash: 0, fall: 1, x: (S.B.x + 0.5) * T, y: (S.B.y + 0.5) * T, name: 'back door' };
  door.F = { closed: false };
  door.V = { open: false };
  const cardLv = level.cardLv || 0;
  Object.assign(door.K, { card: cardLv >= 1 ? 'staff' : null, hackDur: 3.0, smashDur: 1.1, inside: e => e.y < door.K.y });
  Object.assign(door.B, { card: cardLv >= 1 ? 'staff' : null, hackDur: 3.0, smashDur: 1.1, inside: e => e.y > door.B.y });
  door.Q = S.Q ? { key: 'Q', locked: true, how: null, hack: 0, smash: 0, fall: 1, vert: true, x: (S.Q.x + 0.5) * T, y: (S.Q.y + 0.5) * T, name: 'security office door',
    card: 'security', hackDur: 2.6, smashDur: 1.1, inside: e => (S.Q.dir > 0 ? e.x < door.Q.x : e.x > door.Q.x) } : null;
  const sd = S.side;
  door.E = sd ? { key: sd.h === 2 ? 'L' : 'E', locked: true, how: null, hack: 0, smash: 0, fall: 1, vert: true, w: sd.h, x: (sd.x + 0.5) * T, y: (sd.y + sd.h / 2) * T,
    name: sd.h === 2 ? 'loading shutter' : 'service door', card: sd.h === 2 || cardLv < 2 ? 'staff' : 'security', steel: sd.h !== 2, force: sd.h === 2,
    hackDur: sd.h === 2 ? 3.0 : 4.0, smashDur: 1.8, inside: e => (sd.dir > 0 ? e.x < door.E.x : e.x > door.E.x) } : null;
  term.S = { hacked: false, prog: 0, x: (S.S.x + 0.5) * T, y: (S.S.y + 0.5) * T, dir: S.S.dir };
  term.H = { hold: 0, x: (S.H.x + 0.5) * T, y: (S.H.y + 0.5) * T };
  const jams = [];
  for (let i = 0; i < level.jams; i++) jams.push((i + 1) / (level.jams + 1) + rand(-0.05, 0.05));
  game = {
    mode: 'play', time: 0, runId: ++missionRunSeq, resultCommitted:false, safetyT:0, lootValue: 0, bagsSecured: 0, maxLoot: 0,
    alarm: { level: 0, t: 0, reason: '', at: 0, sirenT: 0 },
    T: { lockdown: level.timers[0], police: level.timers[1], swat: level.timers[2], surround: level.timers[3] },
    vaultTime: level.vaultTime * DRILL_K[gl('drill')],
    vault: { state: 'locked', prog: 0, jams, jamIdx: 0 },
    flickerT: 0, controlled: 0, autoSwitchT: 0, exitToastT: -99, currentAction: null, objective: null,
    events: [], complications: makeComplicationState(level), caught: false, tickT: 0, guardAwarenessHint: false, civilianHint: false, noiseSeq: 0, noiseActionT: 0,
    missionFlow:{stage:0,identified:false,wrongBox:false,trace:0,transfer:0,transferOn:false,tamperUntil:0,sabotageUntil:0,optional:null,overclockUsed:false,packageKnown:false},
    districtFx: makeDistrictMechanics(level),
    evidenceCache: [], evidenceCacheAt: -99,
    security: { awareness:0, incidents:[], seq:0, score:0, lastIncidentAt:-99, lastDecayAt:0, searchPos:null, lastToastAt:-99, searchPlan:null, searchPlanSeq:0 },
    distract: {uses:3, aiming:false, dir:{x:1,y:0}, cd:0, tip:false, pixelTip:false, deviceCD:{}, deviceHi:null, thrown:0},
    follow: false, commandMode:null, commandActor:null, crewReservations:{}, inside: false, hints: level.noHints ? 0 : 2 + gl('notes'), hintsUsed: 0, hint: null, guide: null, guideT: 0, radioFakes: RADIO_FAKES + gl('walkie'),
    coachIdx: 0, coachHidden: -1, intro: null, coop: [],
  };
  pixel = makeCrew('pixel', 'Pixel', 'hacker', '#a78bfa', 15.5, 25.6);
  brick = makeCrew('brick', 'Brick', 'muscle', '#ff9a3c', 17.4, 25.6);
  crew = [pixel, brick];
  van = { name: 'Wheels', x: 15.2 * T, y: 28.3 * T, angle: 0, speed: 0, r: 0.6 * T, honkCD: 0, honkFx: 0, hornSpam: 0, hornLast: -99, impactT:0, stuckT:0, stuckX:0, stuckY:0, steerSlowT:0, routeHint:null, color: '#4fdcb0' };
  roster = [pixel, brick, van];
  const names = shuffle(['Gary', 'Doug', 'Rhonda', 'Earl', 'Linda', 'Hank', 'Bev', 'Stan', 'Pat', 'Cyrus']);
  const skins = ['#e8b48c', '#8d5a3b', '#c68a5c', '#b07850', '#f0c7a0', '#e0ac80', '#6b4430', '#d9a67e'];
  guards = level.guards.map((role, i) => {
    let d;
    if (role === 'operator') d = { name: 'Walt', kind: 'operator', post: S.walt.post, lookSeq: S.walt.lookSeq, skin: '#f0c7a0' };
    else if (role === 'outside') d = { name: 'Moe', wps: [[5, 2], [34, 2], [34, 20], [34, 2]], skin: '#e0ac80' };
    else d = { name: levelIdx === 0 ? 'Gary' : names[i % names.length], wps: S.patrols[role], skin: skins[i % skins.length] };
    return spawnPatrol(Object.assign({}, d, { speed: (role === 'lobbyEasy' ? 1.3 : level.speed) * T, chaseSpeed: 3.1 * level.chase * T }));
  });
  spawnCivilians();
  cameras = S.cams.slice(0, level.cams).map(d => ({ name: d.name, x: d.x * T, y: d.y * T, center: d.center, amp: d.amp, period: d.period * (level.night ? 0.85 : 1),
    phase: rand(0, TAU), range: d.range * T, half: d.half, meter: 0, angle: d.center, reportT: 0, loopUntil:0, hackCD:0, destroyed:false, faultSent:false, partialSent:false }));
  lasers = S.lasers.slice(0, level.lasers).map((d,i) => ({ x1: d.x1 * T, y1: d.y1 * T, x2: d.x2 * T, y2: d.y2 * T, on: d.on, off: d.off, phase: d.phase, bank: Math.min(2,Math.floor(i/2)), pauseUntil:0, hackCD:0, damaged:false, faultSent:false }));
  sensors = (S.sensors || []).slice(0, level.sensors || 0).map(d => ({ x: d.x * T, y: d.y * T, r: d.r * T, on: d.on, off: d.off, phase: d.phase, meter: 0, was: false, jamUntil:0, hackCD:0, damaged:false, edgeSent:false, faultSent:false }));
  drones = (S.droneRoutes || []).filter(Boolean).slice(0, level.drones || 0).map((wps, i) => {
    const w = wps[i % wps.length];
    return { wps, wp: i % wps.length, x: (w[0] + 0.5) * T, y: (w[1] + 0.5) * T, sx: (w[0] + 0.5) * T, sy: (w[1] + 0.5) * T, facing: rand(0, TAU), path: [], pi: 0,
      pause: 1 + i * 1.5, meter: 0, reportT: 0, alt: 1, spin: rand(0, TAU), R: 1.35 * T, mode:'patrol', hackUntil:0, hackCD:0, damaged:false, faultSent:false, investigatePos:null, investigateUntil:0 };
  });
  const spawns = bagSpawns.slice().sort((a, b) => (a.type === 'gold') - (b.type === 'gold')).slice(0, level.bags);
  bags = spawns.map((s,bi) => ({ id:`bag-${game.runId}-${bi}`, type: s.type, value: (s.type === 'gold' ? 60000 : 25000) * (level.loot || 1), x: (s.x + 0.5) * T, y: (s.y + 0.5) * T,
    vx: 0, vy: 0, r: (s.type === 'gold' ? 0.3 : 0.27) * T, carrier: null, secured: false, thrower: null, spin: 0, evidenceTouched: false }));
  game.maxLoot = bags.reduce((s, b) => s + b.value, 0);
  game.cards = { staff: false, security: false, vault: false };
  const pickG = roles => { for (const r of roles) { const i = level.guards.indexOf(r); if (i >= 0 && guards[i] && !guards[i].card) return guards[i]; } return null; };
  if (cardLv >= 1) { const g = pickG(['teller', 'lobby', 'lobbyEasy', 'lobby2', 'staff']); if (g) g.card = 'staff'; }
  if (cardLv >= 2) { const g = pickG(['operator', 'staff', 'staff2', 'top']); if (g) g.card = 'security'; }
  if (level.mission === 'multi') { const g = pickG(['vaultGuard', 'staff2', 'staff', 'top', 'lobby']); if (g) { g.card = 'vault'; g.chief = true; } }
  cardPicks = [];
  const cs = S.cards || {}, cpk = level.cardPick || {};
  const addPick = (kind, at) => { if (at) cardPicks.push({ kind, x: (at[0] + 0.5) * T, y: (at[1] + 0.5) * T, taken: false }); };
  if (cardLv >= 1 && cpk.staff) addPick('staff', cs.staff);
  if (cardLv >= 2 && cpk.security) addPick('security', cs.security);
  if (level.mission === 'multi') addPick('vault', cs.vault);
  game.tgt = null;
  if (level.target && S.tgt) {
    const t = S.tgt, L = level.target;
    game.tgt = { type: L.type, kind: t.kind, ic: L.ic, name: L.name, value: L.value, mode: L.mode || null, box: level.box, x: (t.x + 0.5) * T, y: (t.y + 0.5) * T,
      ax: (t.ax + 0.5) * T, ay: (t.ay + 0.5) * T, state: t.kind === 'crate' ? 'free' : 'locked', prog: 0, prog2: 0, prog3: 0, bag: null, moved: false, extra: 0, displayState:t.kind==='case'?'SECURED':null, heavy:!!(t.kind==='crate'&&level.district>=4) };
    if (t.kind === 'crate') { spawnTargetBag(game.tgt.x, game.tgt.y); game.missionFlow.packageKnown = level.district < 2; }
  }
  game.par = Math.round(95 + (!level.target || level.target.kind === 'box' ? game.vaultTime : 25) + level.guards.length * 7);
  game.chal = (level.challenges || []).map(id => ({ id, st: 'on' }));
  game.lobby = false; game.route = null; game.tipQ = []; game.tip = null; game.approach = 'front';
  for(const c of crew)crewOrderClear(c); if(game){game.crewReservations={};game.commandMode=null;game.commandActor=null;}
  van.auto = null;
  police = { cars: [], blocks: [], phase:0, arrivalPoints:[], blockedRoutes:[], pursuitTarget:null, lastKnownVanPos:null, lastVanSeenAt:-99, searchOrigin:null, unitAssignments:[], roadblocks:[], responseSeed:Math.floor(Math.random()*1e9), surrounded:false, swatUnits:[] };
  popups = []; particles = []; noisePulses = []; logList = [];
  stats = { spotted: 0, ko: 0, smashed: 0, cuffed: 0, thrown: 0, civReports:0, destroyedSecurity:0, optionalLoot:0, radioFakes:0 };
  game.replay = makeReplayState(level);
  validateMissionState();
  fx.shake = 0; mmDirty = true; bgDirty = true;
  log('The crew rolled up to the bank in an ice cream truck.', 1);
}

/* ---------- feedback helpers ---------- */
function log(text, w) { logList.push({ t: game ? game.time : 0, text, w: w || 1 }); if(logList.length>160)logList.splice(0,logList.length-160); }
function popup(x, y, text, color, size, life) { popups.push({ x, y, text, color: color || '#fff', size: size || 14, life: life || 1.1, t: 0 }); if(popups.length>80)popups.splice(0,popups.length-80); }
function shake(n) { if (!reduceMotion && settings.shake) fx.shake = Math.max(fx.shake, n); }
function burst(x, y, n, colors, spd, w, h) {
  const room=Math.max(0,220-particles.length), count=Math.min(n,room);
  for (let i = 0; i < count; i++) {
    const a = rand(0, TAU), s = rand(0.3, 1) * spd;
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.4, 0.9), t: 0, color: colors[i % colors.length], w, h, rot: rand(0, TAU), vr: rand(-12, 12) });
  }
  if(particles.length>220)particles.splice(0,particles.length-220);
}


/* ---------- civilians + witnesses + reporting (Prompt 04) ---------- */
const CIV_ROLE = {
  customer:{speed:1.42, zones:['lobby'], color:'#6fb3d2', skin:'#e8b48c'},
  teller:{speed:1.28, zones:['lobby','staff'], color:'#6b8f71', skin:'#f0c7a0'},
  staff:{speed:1.38, zones:['staff','hall','office'], color:'#7186b5', skin:'#c68a5c'},
  janitor:{speed:1.34, zones:['staff','hall'], color:'#8a9a5b', skin:'#8d5a3b'},
  manager:{speed:1.32, zones:['lobby','staff','hall','office','security'], color:'#8b6d9c', skin:'#d9a67e'}
};
const CIV_COUNTS = [[1,3],[3,6],[1,3],[3,5],[1,4],[3,6],[4,7],[2,5]];
const CIV_DISTRICT_WITNESS = [0.86,0.92,0.84,1.12,1.18,1.0,1.16,1.12];
function civilOpen(tx,ty){ return tx>=0&&ty>=0&&tx<MW&&ty<MH&&!solidForCrew(tx,ty)&&zoneOf(tx,ty)!=='vault'; }
function civilCandidates(zones){
  const a=[]; for(let y=1;y<MH-1;y++) for(let x=1;x<MW-1;x++){ const z=zoneOf(x,y); if(zones.includes(z)&&civilOpen(x,y)) a.push([x,y]); }
  return a;
}
function pickCivilPoint(zones, avoid){
  let a=civilCandidates(zones); if(!a.length) a=civilCandidates(['lobby','staff','hall','office']);
  if(avoid&&a.length>8) a=a.filter(p=>dist((p[0]+.5)*TILE,(p[1]+.5)*TILE,avoid.x,avoid.y)>2*TILE) || a;
  const p=a.length?a[randInt(0,a.length-1)]:[15,15]; return {x:(p[0]+.5)*TILE,y:(p[1]+.5)*TILE,tx:p[0],ty:p[1]};
}
function civilRolePool(){
  const d=level.district|0;
  if(d===0) return ['customer','customer','teller'];
  if(d===1) return ['customer','customer','staff','teller','staff'];
  if(d===2) return ['staff','janitor','staff'];
  if(d===3) return ['staff','manager','customer','customer','teller'];
  if(d===4) return ['staff','manager','staff','teller'];
  if(d===5) return ['staff','staff','janitor','manager','customer'];
  if(d===6) return ['customer','customer','staff','manager','teller','customer'];
  return ['staff','staff','janitor','manager','teller'];
}
function makeCivilian(role,i){
  const R=CIV_ROLE[role]||CIV_ROLE.customer, p=pickCivilPoint(R.zones), routes=[];
  routes.push(p); let last=p; const n=role==='customer'?3:2+randInt(0,1);
  for(let k=1;k<n;k++){ const q=pickCivilPoint(R.zones,last); routes.push(q); last=q; }
  const c={kind:'civilian',name:cap(role),role,x:p.x,y:p.y,r:.3*TILE,facing:rand(-Math.PI,Math.PI),faceTarget:0,
    state:'normal',witness:0,panic:false,moving:false,walkT:0,speed:R.speed*TILE,skin:R.skin,color:R.color,
    route:routes,ri:routes.length>1?1:0,path:null,pi:0,pauseT:rand(.5,2.2),senseT:rand(.05,.45),
    reportTarget:null,reportP:0,reportNeed:rand(2.2,3.7),incident:null,gone:false,hideT:0,heardT:-99};
  c.faceTarget=c.facing; return c;
}
function spawnCivilians(){
  civilians=[]; if(level.early&&level.n<4)return; const rr=CIV_COUNTS[level.district|0]||[2,4];
  const base=clamp(1+Math.floor(levelIdx/18),rr[0],rr[1]), count=clamp(base+randInt(0,1),rr[0],rr[1]);
  const pool=civilRolePool(); for(let i=0;i<count;i++) civilians.push(makeCivilian(pool[i%pool.length],i));
  if(civilians.length&&!game.civilianHint){ game.civilianHint=true; missionTimeout(()=>{toast("Guards aren't the only eyes here. Witnesses can call security.",4.2);},350); }
}
function civilPathTo(c,p){ if(!p){c.path=null;return;} c.path=findPath(tX(c.x),tX(c.y),tX(p.x),tX(p.y),solidForCrew)||[]; c.pi=0; }
function civilFollow(c,dt){
  c.moving=false; if(!c.path||c.pi>=c.path.length) return true;
  const p=c.path[c.pi],dx=p.x-c.x,dy=p.y-c.y,d=Math.hypot(dx,dy); if(d<5){c.pi++;return c.pi>=c.path.length;}
  const st=Math.min(d,c.speed*dt); moveCircle(c,dx/d*st,dy/d*st,solidForCrew); c.faceTarget=Math.atan2(dy,dx); c.facing=turnTo(c.facing,c.faceTarget,10*dt); c.walkT+=st/TILE;c.moving=true; return false;
}
function civilReportPoints(){
  const a=[]; const add=(x,y,type)=>{if(Number.isFinite(x)&&Number.isFinite(y)&&civilOpen(tX(x),tX(y)))a.push({x,y,type});};
  if(term.S) add(term.S.x,term.S.y,'SECURITY'); if(term.H) add(term.H.x,term.H.y,'PANEL');
  if(SPOT.panel) add(SPOT.panel.x,SPOT.panel.y,'PHONE'); if(door.Q) add(door.Q.x,door.Q.y,'SECURITY');
  return a;
}
function civilExitPoint(c){
  const cand=civilCandidates(['lobby']); if(!cand.length) return pickCivilPoint(['lobby']);
  let best=cand[0],score=1e9; for(const p of cand){const e=Math.min(p[0],MW-1-p[0],p[1],MH-1-p[1]);const d=dist(c.x,c.y,(p[0]+.5)*TILE,(p[1]+.5)*TILE)/TILE; if(e*2+d<score){score=e*2+d;best=p;}}
  return {x:(best[0]+.5)*TILE,y:(best[1]+.5)*TILE};
}
function civilChooseReport(c){
  const pts=civilReportPoints().filter(p=>dist(c.x,c.y,p.x,p.y)<16*TILE && acousticAttenuation(c.x,c.y,p.x,p.y)>.08);
  if(!pts.length) return null; pts.sort((a,b)=>dist(c.x,c.y,a.x,a.y)-dist(c.x,c.y,b.x,b.y)); return pts[0];
}
function civilPanic(c,incident,forceReport){
  if(c.gone||c.state==='report'||c.state==='flee'||c.state==='hide') return;
  c.witness=1;c.panic=true;c.incident=incident||{x:c.x,y:c.y}; popup(c.x,c.y-c.r-15,'!','#ff625f',18); Sound.sfx.spot();
  const reportBias=c.role==='manager'?.9:c.role==='staff'||c.role==='teller'?.72:c.role==='janitor'?.52:.35;
  const rp=civilChooseReport(c); if(rp&&(forceReport||Math.random()<reportBias)){c.state='report';c.reportTarget=rp;c.reportP=0;civilPathTo(c,rp);}
  else {c.state='flee';c.reportTarget=civilExitPoint(c);civilPathTo(c,c.reportTarget);}
}
function civilNervous(c,amt,pos){
  if(c.gone||c.panic)return; c.witness=clamp(c.witness+amt,0,1); if(pos)c.faceTarget=Math.atan2(pos.y-c.y,pos.x-c.x);
  if(c.witness>=.75) civilPanic(c,pos||{x:c.x,y:c.y}); else if(c.witness>=.22&&c.state==='normal'){c.state='nervous';popup(c.x,c.y-c.r-14,'?','#ffd35c',15);}
}
function civilSeeCrime(c){
  if(c.gone||c.panic)return; const range=5.8*TILE; let best=null,bestD=1e9;
  for(const cr of crew){ if(cr.inVan||cr.cuffed)continue; const d=dist(c.x,c.y,cr.x,cr.y); if(d>range||d>=bestD)continue; if(raycast(c.x,c.y,(cr.x-c.x)/Math.max(1,d),(cr.y-c.y)/Math.max(1,d),d)<d-5)continue; best=cr;bestD=d; }
  if(best){
    const z=zoneOf(tX(best.x),tX(best.y)); let amt=0; if(z!=='lobby'&&z!=='out')amt=.16; if(best.carrying)amt=Math.max(amt,.48);
    const a=game.currentAction, active=roster[game.controlled]===best&&a&&!a.disabled?String(a.label||'').toUpperCase():'';
    if(/SMASH|FORCE/.test(active)) amt=.9; else if(/HACK|CRACK|DRILL|DISABLE|SABOT|DOWNLOAD/.test(active)) amt=Math.max(amt,.5);
    if(z==='vault'||z==='security')amt=Math.max(amt,.6); if(amt) civilNervous(c,amt*(CIV_DISTRICT_WITNESS[level.district]||1),{x:best.x,y:best.y});
  }
  if(!c.panic) for(const g of guards){ if(g.state!=='ko')continue; const d=dist(c.x,c.y,g.x,g.y); if(d<4*TILE&&raycast(c.x,c.y,(g.x-c.x)/Math.max(1,d),(g.y-c.y)/Math.max(1,d),d)>=d-5){civilPanic(c,{x:g.x,y:g.y},true);break;} }
  if(!c.panic && game.tgt){
    const t=game.tgt, obvious=t.broken||(t.kind==='sab'&&t.state==='done');
    if(obvious){ const d=dist(c.x,c.y,t.x,t.y); if(d<4.8*TILE&&raycast(c.x,c.y,(t.x-c.x)/Math.max(1,d),(t.y-c.y)/Math.max(1,d),d)>=d-5) civilPanic(c,{x:t.x,y:t.y},true); }
  }
}
function hearCivilianNoise(c,n){
  if(c.gone)return false; const d=dist(c.x,c.y,n.x,n.y); if(d>n.radius)return false; const reach=(1-d/n.radius)*n.intensity*acousticAttenuation(n.x,n.y,c.x,c.y);
  if(reach<.09)return false; c.faceTarget=Math.atan2(n.y-c.y,n.x-c.x); c.heardT=game.time;
  if(n.type==='HORN'){civilNervous(c,.05,{x:n.x,y:n.y});return true;}
  if(n.type==='DISTRACTION'||n.type==='ELECTRONIC_DISTRACTION'){civilNervous(c,.07*reach,{x:n.x,y:n.y});return true;}
  const major=['SMASH','GLASS_BREAK','CRASH','ALARM','PUNCH','BODY_DROP'].includes(n.type);
  const med=['BAG_THROW','BAG_DROP','DRILL','VAULT','ELECTRICAL'].includes(n.type);
  if(major&&reach>.22) civilNervous(c,.72*reach+.2,{x:n.x,y:n.y}); else if(med&&reach>.22) civilNervous(c,.28*reach,{x:n.x,y:n.y}); else if(reach>.35) civilNervous(c,.08,{x:n.x,y:n.y});
  return true;
}
function civilTellGuard(c){
  if(!c.panic||!c.incident)return false; let best=null,bd=1.35*TILE; for(const g of guards){if(g.state==='ko')continue;const d=dist(c.x,c.y,g.x,g.y);if(d<bd){best=g;bd=d;}}
  if(!best)return false;
  const inc=makeIncident('WITNESS_REPORT',c.incident.x,c.incident.y,.82,3,c);
  best.meter=Math.max(best.meter,.76);best.awarenessState='investigating';best.lastHeard={x:c.incident.x,y:c.incident.y};best.heardAt=game.time;best.heardIntensity=.9;
  giveGuardIncident(best,inc,.82,false); goInvestigate(best,best.lastHeard,3.2,true);popup(best.x,best.y-25,'!','#ff9a3c',17); nearbyGuardShout(best,inc); startGuardRadio(best,inc,false);
  c.state='flee';c.reportTarget=civilExitPoint(c);civilPathTo(c,c.reportTarget); return true;
}
function updateCivilian(c,dt){
  if(c.gone)return; c.facing=turnTo(c.facing,c.faceTarget,8*dt); c.senseT-=dt;
  if(c.senseT<=0){c.senseT=rand(.28,.52);civilSeeCrime(c);}
  if(game.alarm.level>0&&!c.panic) civilPanic(c,{x:c.x,y:c.y},false);
  if((c.state==='report'||c.state==='flee')&&civilTellGuard(c)) return;
  if(c.state==='report'){
    if(c.path&&c.pi<c.path.length){civilFollow(c,dt);return;} c.moving=false;c.reportP+=dt/c.reportNeed;
    if(c.reportP>=1){popup(c.x,c.y-25,'REPORTED','#ff625f',11);raiseAlarm('A witness reported the crew',c);c.state='flee';c.reportTarget=civilExitPoint(c);civilPathTo(c,c.reportTarget);} return;
  }
  if(c.state==='flee'){
    if(civilFollow(c,dt)){c.gone=true;c.moving=false;} return;
  }
  if(c.state==='hide'){c.hideT-=dt;c.moving=false;if(c.hideT<=0&&game.alarm.level===0){c.state='nervous';c.witness=Math.min(c.witness,.45);}return;}
  if(c.pauseT>0){c.pauseT-=dt;c.moving=false;return;}
  if(!c.path||c.pi>=c.path.length){const p=c.route[c.ri%c.route.length];c.ri=(c.ri+1)%c.route.length;civilPathTo(c,p);c.pauseT=rand(.3,1.1);}
  if(c.path&&civilFollow(c,dt)){c.path=null;c.pauseT=rand(.8,2.8);}
  if(c.state==='nervous'&&c.witness>.05)c.witness=Math.max(.12,c.witness-dt*.018);
}
function drawCivilian(c){
  if(c.gone)return; const formal=c.role==='manager', maint=c.role==='janitor';
  const look={skin:c.skin,top:c.color,top2:formal?'#4e4058':maint?'#687342':'#4c6278',pants:formal?'#34313a':'#39404a',shoe:'#202127',hat:maint?'cap':formal?'bald':null,hatCol:maint?'#65754a':'#4b3a2f',build:formal?1.0:.96,tie:formal?'#b94b55':null};
  drawPerson(c.x,c.y,c.facing,c.r,look,{moving:c.moving,walk:c.walkT||0});
  if(c.state==='nervous'){ctx.fillStyle='#ffd35c';ctx.font=`900 12px ${FB}`;ctx.textAlign='center';ctx.fillText('?',c.x,c.y-c.r-10);}
  else if(c.panic&&c.state!=='report'){ctx.fillStyle='#ff625f';ctx.font=`900 13px ${FB}`;ctx.textAlign='center';ctx.fillText('!',c.x,c.y-c.r-10);}
  if(c.state==='report'){
    tag(c.x,c.y-c.r-21,c.reportTarget&&c.reportTarget.type==='PANEL'?'ALARM':'PHONE','#ff9a3c',9);
    const w=25,y=c.y-c.r-10;ctx.fillStyle='rgba(20,24,32,.78)';ctx.fillRect(c.x-w/2,y,w,4);ctx.fillStyle='#ff625f';ctx.fillRect(c.x-w/2,y,w*clamp(c.reportP,0,1),4);
  }
}

/* ---------- gameplay noise + guard hearing ---------- */
function noisePulse(x, y, radius, type) {
  if (reduceMotion || !['SMASH','GLASS_BREAK','BAG_THROW','BAG_DROP','HORN','CRASH','VAULT','DISTRACTION','ELECTRONIC_DISTRACTION'].includes(type)) return;
  noisePulses.push({ x, y, r: Math.min(radius, 6 * TILE), t: 0, life: .55, type });
  if(noisePulses.length>48)noisePulses.splice(0,noisePulses.length-48);
}
function acousticAttenuation(x1, y1, x2, y2) {
  const dx=x2-x1, dy=y2-y1, d=Math.hypot(dx,dy), steps=Math.max(1,Math.ceil(d/(TILE*.65)));
  let walls=0, secure=0, last='';
  for(let i=1;i<steps;i++){
    const k=i/steps, tx=tX(x1+dx*k), ty=tX(y1+dy*k), c=tileAt(tx,ty);
    if(c===last) continue; last=c;
    if(c===null || SIGHT.has(c)) walls++;
    if(c==='K'&&door.K.locked || c==='B'&&door.B.locked || c==='V'&&!door.V.open || c==='F'&&door.F.closed || c==='Q'&&door.Q&&door.Q.locked || (c==='E'||c==='L')&&door.E&&door.E.locked) secure++;
  }
  return Math.max(.12, Math.pow(.68,walls)*Math.pow(.58,secure));
}
function hearNoise(g, n) {
  if(g.state==='ko' || g.state==='chase' || game.alarm.level>0) return false;
  if(g.radioState && g.radioState.incident && g.radioState.incident.severity>=3 && ['DISTRACTION','ELECTRONIC_DISTRACTION','HORN'].includes(n.type)) return false;
  const d=dist(g.x,g.y,n.x,n.y); if(d>n.radius) return false;
  let reach=(1-d/n.radius)*n.intensity*acousticAttenuation(n.x,n.y,g.x,g.y)*(DISTRICT_HEARING[level.district]||1)*districtPublicMaskAt(n.x,n.y);
  if(n.type==='HORN' && game.time<g.hornIgnoreUntil) reach*=.25;
  if(reach<.08) return false;
  const minorBait=n.type==='DISTRACTION'||n.type==='ELECTRONIC_DISTRACTION'||n.type==='HORN';
  if(minorBait && g.evidenceSeverity>=3 && game.time<g.evidencePriorityUntil) return false;
  const face=Math.atan2(n.y-g.y,n.x-g.x); g.faceTarget=face;
  if(reach<.18){ if(g.state==='patrol') setLook(g,1.0,false,face); return true; }
  const old=g.awarenessState;
  g.meter=Math.min(.96, g.meter + reach*(n.suspicious===false?.16:.38));
  g.lastHeard={x:n.x,y:n.y}; g.heardType=n.type; g.heardAt=game.time; g.heardIntensity=reach;
  const now=guardAwareness(g.meter); g.awarenessState=now;
  if(old==='calm' && now!=='calm') { popup(g.x,g.y-26,'?','#ffb347',18); Sound.sfx.spot(); }
  if(game.time < g.hearDecisionAt) return true;
  const visualFresh=g.lastSeen && game.time-g.lastSeenAt<1.0;
  if(visualFresh && reach < .62) return true;
  g.hearDecisionAt=game.time+.65;
  if(n.type==='HORN') { g.hornIgnoreUntil=game.time+Math.max(2.5,n.repeatPenalty||0); rememberDistraction(g,n); }
  if(n.type==='DISTRACTION'||n.type==='ELECTRONIC_DISTRACTION') rememberDistraction(g,n);
  if(reach>=.32 || g.meter>=.5){
    g.state='investigate'; g.coffee=false; g.searchPts=null; g.lastSeen={x:n.x,y:n.y};
    pathTo(g,tX(n.x),tX(n.y)); g.lookDur=2.5+Math.min(2,reach*2); g.lookRot=true;
  } else if(g.state==='patrol') setLook(g,1.5,false,face);
  return true;
}
function emitNoise(o) {
  if(!game || game.mode!=='play') return [];
  const n={ id:++game.noiseSeq, x:o.x, y:o.y, radius:Math.max(TILE*.5,o.radius||TILE), intensity:clamp(o.intensity==null?1:o.intensity,0,2), type:o.type||'NOISE', source:o.source||null, suspicious:o.suspicious!==false, repeatPenalty:o.repeatPenalty||0, at:game.time };
  noisePulse(n.x,n.y,n.radius,n.type);
  const heard=[]; for(const g of guards) if(hearNoise(g,n)) heard.push(g); for(const c of civilians) hearCivilianNoise(c,n); return heard;
}
function rememberDistraction(g,n){
  if(!g.distractMem) g.distractMem={count:0,last:-99,x:n.x,y:n.y};
  const m=g.distractMem, near=dist(m.x,m.y,n.x,n.y)<4*TILE, fresh=game.time-m.last<12;
  m.count=(near&&fresh)?Math.min(3,m.count+1):1; m.last=game.time; m.x=n.x; m.y=n.y;
  if(m.count>=2) g.meter=Math.min(.98,g.meter+.07*m.count);
  if(m.count>=3) g.hearDecisionAt=Math.max(g.hearDecisionAt,game.time+1.1);
}
function throwTarget(c){
  const d=game.distract.dir||{x:1,y:0}, R=5*TILE; let x=c.x+d.x*R,y=c.y+d.y*R;
  for(let k=1;k>=.3;k-=.1){ const xx=c.x+d.x*R*k,yy=c.y+d.y*R*k; if(!blocksMove(xx,yy,c.r||10)){x=xx;y=yy;break;} }
  return {x,y};
}
function toggleDistraction(){
  if(!game||game.mode!=='play'||game.intro) return; const c=roster[game.controlled];
  if(!c||c===van||c.inVan||c.cuffed) return toast('Switch to an on-foot crew member.',2);
  if(game.distract.cd>0) return toast('Distraction not ready yet.',1.6);
  if(game.distract.uses<=0) return toast('No washers left this job.',1.8);
  game.distract.aiming=!game.distract.aiming;
  if(game.distract.aiming&&!game.distract.tip){game.distract.tip=true;toast('Guards chase sounds too. Aim, then press G / DISTRACT again.',4);}
}
function aimDistraction(dx,dy){ if(!game.distract.aiming||!(dx||dy))return; const m=Math.hypot(dx,dy)||1; game.distract.dir={x:dx/m,y:dy/m}; }
function fireDistraction(){
  const c=roster[game.controlled]; if(!game.distract.aiming||!c||c===van)return;
  const t=throwTarget(c); game.distract.aiming=false; game.distract.uses--; game.distract.cd=1.1; game.distract.thrown++;
  popup(t.x,t.y-12,'CLINK','#ffd35c',11); const heard=emitNoise({x:t.x,y:t.y,radius:5*TILE,intensity:.62,type:'DISTRACTION',source:c,suspicious:true});
  noisePulse(t.x,t.y,4*TILE,'BAG_THROW'); for(const g of heard) rememberDistraction(g,{x:t.x,y:t.y});
}
function electronicDistractionDevices(){
  const out=[];
  if(term.S) out.push({id:'security-terminal',x:term.S.x,y:term.S.y,label:'BEEP',radius:4.5*TILE});
  if(term.H) out.push({id:'vault-panel',x:term.H.x,y:term.H.y,label:'BUZZ',radius:4.0*TILE});
  for(let i=0;i<cameras.length;i++) out.push({id:'camera-'+i,x:cameras[i].x,y:cameras[i].y,label:'CLICK',radius:3.6*TILE});
  return out;
}
function pixelElectronicDistraction(){
  if(!game||game.mode!=='play')return; const c=roster[game.controlled]; if(c!==pixel||c.inVan||c.cuffed)return false;
  const maxR=6*TILE; let best=null, bestScore=1e9;
  for(const d of electronicDistractionDevices()){
    const dd=dist(c.x,c.y,d.x,d.y); if(dd>maxR || (game.distract.deviceCD[d.id]||0)>game.time) continue;
    const att=acousticAttenuation(c.x,c.y,d.x,d.y); if(att<.28) continue;
    const score=dd/Math.max(.3,att); if(score<bestScore){best=d;bestScore=score;}
  }
  if(!best){toast('NO DEVICE IN RANGE',1.8);return true;}
  game.distract.deviceCD[best.id]=game.time+8;
  game.distract.deviceHi={x:best.x,y:best.y,until:game.time+1.1};
  popup(best.x,best.y-12,best.label,'#7ee7ff',11); Sound.sfx.spot();
  emitNoise({x:best.x,y:best.y,radius:best.radius,intensity:.52,type:'ELECTRONIC_DISTRACTION',source:null,suspicious:true});
  if(!game.distract.pixelTip){game.distract.pixelTip=true;toast('Pixel can make nearby electronics chirp without standing beside them.',4);} return true;
}
function movementNoise(c, dt) {
  if(!c.moving || c.inVan || c.cuffed) { c.noiseStepT=Math.max(0,(c.noiseStepT||0)-dt); return; }
  c.noiseStepT=(c.noiseStepT||0)-dt; if(c.noiseStepT>0) return;
  const fast=(c.speed*carryMult(c))>3.15*TILE;
  c.noiseStepT=fast?.42:.72;
  emitNoise({x:c.x,y:c.y,radius:(fast?2.8:1.15)*TILE,intensity:fast?.42:.13,type:fast?'RUNNING':'FOOTSTEP',source:c,suspicious:false});
}
function actionNoiseTick(action, actor, dt) {
  // Only callers actually advancing a held action may emit interaction noise.
  if(!action||action.disabled||action.kind!=='hold'||!actor||actor===van||actor.cuffed||actor.inVan)return;
  const label=String(action.label||'').toUpperCase();
  const drill=/CRACK|DRILL/.test(label), electrical=/HACK|DOWNLOAD|DISABLE|REBOOT/.test(label);
  if(!drill&&!electrical)return;
  const previous=actor.actionNoise;
  if(!previous||previous.target!==action.target||previous.label!==label)actor.actionNoise={target:action.target,label,next:game.time};
  const state=actor.actionNoise;
  if(game.time+1e-6<state.next)return;
  state.next=game.time+(drill?.8:1.2);
  emitNoise({x:actor.x,y:actor.y,radius:(drill?5:1.3)*TILE,intensity:drill?.65:.12,type:drill?'DRILL':'ELECTRICAL',source:actor});
}

/* ---------- crew ---------- */
function carryMult(c) {
  if (!c.carrying) return 1;
  const gold = c.carrying.type === 'gold', s = gl('straps');
  return c.role === 'muscle' ? Math.min(1, (gold ? 0.8 : 0.92) + s * (gold ? 0.07 : 0.04) + (hasUpgrade('brick','packMule')?.13:0) + (game.alarm.level&&hasUpgrade('brick','ironNerves')?.05:0)) : (gold ? 0.45 : 0.62) + s * 0.1;
}
function updateCrew(c, dt, mv, leader) {
  if (c.punchCD > 0) c.punchCD -= dt;
  if (c.punchFx > 0) c.punchFx -= dt;
  c.moving = false;
  if (c.inVan) { c.x = van.x; c.y = van.y; return; }
  if (c.cuffed) return;
  if (!mv) { if (c.order) crewGo(c, dt); else if (leader) crewFollow(c, leader, dt); }
  if (mv) {
    const m = Math.min(1, Math.hypot(mv.x, mv.y));
    if (m > 0.12) {
      const a = Math.atan2(mv.y, mv.x), sp = c.speed * m * carryMult(c);
      moveCircle(c, Math.cos(a) * sp * dt, Math.sin(a) * sp * dt, solidForCrew);
      c.facing = turnTo(c.facing, a, 16 * dt);
      c.moving = true; c.walkT += dt * sp / TILE;markRun('first_movement');
    }
  }
  movementNoise(c, dt);
  if (c.carrying) {
    const b = c.carrying;
    b.x = c.x - Math.cos(c.facing) * c.r * 0.55; b.y = c.y - Math.sin(c.facing) * c.r * 0.55;
  }
}
function crewFollow(c, leader, dt) {
  const idx=crew.indexOf(c), side=idx===0?-1:1, tx=leader.x-Math.cos(leader.facing)*1.25*TILE+Math.cos(leader.facing+Math.PI/2)*side*.55*TILE, ty=leader.y-Math.sin(leader.facing)*1.25*TILE+Math.sin(leader.facing+Math.PI/2)*side*.55*TILE; if (dist(c.x,c.y,tx,ty)<.65*TILE){c.fpath=null;return;}
  c.followT = (c.followT || 0) - dt;
  if (!c.fpath || c.followT <= 0) { c.followT = 0.45; c.fpath = findPath(tX(c.x), tX(c.y), tX(tx), tX(ty), solidForCrew) || []; c.fpi = 0; }
  if (c.fpi >= c.fpath.length) return;
  const p = c.fpath[c.fpi], dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy);
  if (d < 5) { c.fpi++; return; }
  const step = Math.min(d, c.speed * carryMult(c) * 0.95 * dt);
  moveCircle(c, dx / d * step, dy / d * step, solidForCrew);
  c.facing = turnTo(c.facing, Math.atan2(dy, dx), 12 * dt); c.moving = true; c.walkT += step / TILE;
}

/* ---------- the ice cream truck ---------- */
function updateVan(dt, mv) {
  const v=van,T=TILE,vk=ENGINE_K[gl('engine')],quick=hasUpgrade('wheels','quickStart'),tight=hasUpgrade('wheels','tightTurn'),impact=hasUpgrade('wheels','impactControl');
  if(v.honkCD>0)v.honkCD-=dt;if(v.honkFx>0)v.honkFx-=dt;if(v.impactT>0)v.impactT-=dt;if(v.steerSlowT>0)v.steerSlowT-=dt;
  const mag=mv?Math.min(1,Math.hypot(mv.x,mv.y)):0, maxF=7.8*T*vk, maxR=3.15*T*vk;
  if(mag>.12){
    const target=Math.atan2(mv.y,mv.x), diff=angNorm(target-v.angle), reverseIntent=Math.abs(diff)>2.45;
    const speedN=clamp(Math.abs(v.speed)/Math.max(1,maxF),0,1), steer=(4.1-1.45*speedN)*(v.steerSlowT>0?.72:1);
    if(reverseIntent && Math.abs(v.speed)<2.0*T){
      const rd=angNorm(target-(v.angle+Math.PI));v.angle+=clamp(rd,-steer*dt,steer*dt);
      const want=-maxR*mag;v.speed+=clamp(want-v.speed,-(quick?10:9)*T*dt,(quick?8.5:7)*T*dt);
    }else{
      v.angle+=clamp(diff,-steer*dt,steer*dt);
      const corner=clamp(Math.abs(diff)/1.5,0,1), want=maxF*mag*(1-(tight?.27:.38)*corner);
      v.speed+=clamp(want-v.speed,-16*T*dt,(quick?12.6:10.8)*T*vk*dt);
      if(speedN>.48&&Math.abs(diff)>.72)v.speed*=Math.max(tight?.978:.965,1-(tight?.035:.055)*dt*60);
    }
  }else{
    const brake=Math.abs(v.speed)>.25*T?10.5*T:7*T, dec=brake*dt;
    v.speed=Math.abs(v.speed)<=dec?0:v.speed-Math.sign(v.speed)*dec;
  }
  // Arcade drag keeps momentum readable while still letting Wheels coast into a loading position.
  if(mag>.12)v.speed*=Math.max(.985,1-.006*dt*60);
  if(v.speed!==0){
    const ox=v.x,oy=v.y,dx=Math.cos(v.angle)*v.speed*dt,dy=Math.sin(v.angle)*v.speed*dt;
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(T*.24)));let hit=false;
    for(let i=0;i<steps;i++){v.x+=dx/steps;v.y+=dy/steps;if(resolveVan())hit=true;}
    if(hit){const moved=Math.hypot(v.x-ox,v.y-oy),asked=Math.hypot(dx,dy);const sev=clamp(Math.abs(v.speed)/(7*T),0,1);v.speed*=impact?(sev>.68?.43:sev>.34?.6:.76):(sev>.68?.28:sev>.34?.48:.66);v.impactT=(impact?.12:.18)+(impact?.16:.25)*sev;v.steerSlowT=(impact?.1:.15)+(impact?.18:.3)*sev;shake(2+6*sev);if(moved<asked*.25)v.stuckT+=dt;else v.stuckT=0;}else v.stuckT=Math.max(0,v.stuckT-dt*2);
  }else{if(police.cars.length)resolveVan();v.stuckT=Math.max(0,v.stuckT-dt);}
  // Small anti-wedge correction only; never relocates the van across the map.
  if(v.stuckT>(impact?1.8:2.4)&&Math.abs(v.speed)<.65*T){const a=v.angle+Math.PI,x=v.x+Math.cos(a)*.32*T,y=v.y+Math.sin(a)*.32*T;if(!circleHits(x,y,v.r*.9,solidForVan)){v.x=x;v.y=y;v.speed=-.45*T;}v.stuckT=0;}
  v.angle=angNorm(v.angle);
  if(!exitsOpen()&&v.x>(MW-1.8)*T&&game.time-game.exitToastT>4){game.exitToastT=game.time;toast(game.tgt?`Not leaving yet. ${MTYPES[level.mission].need}`:'Not leaving empty-handed. Get at least one bag into the truck first.');}
}
function resolveVan() {
  const ca = Math.cos(van.angle), sa = Math.sin(van.angle), off = 0.5 * TILE, r = 0.55 * TILE;
  let hit = false;
  for (let it = 0; it < 2; it++) {
    for (const s of [1, -1, 0]) {
      const p = pushOut(van.x + ca * off * s, van.y + sa * off * s, s === 0 ? 0.58 * TILE : r, solidForVan);
      if (p[0] || p[1]) { van.x += p[0]; van.y += p[1]; hit = true; }
    }
  }
  for (const p of police.cars) {
    const d = dist(van.x, van.y, p.x, p.y), min = 0.6 * TILE + p.r;
    if (d < min && d > 0.01) { const k = (min - d) / d; van.x += (van.x - p.x) * k; van.y += (van.y - p.y) * k; hit = true; }
  }
  for (const b of police.blocks) {
    for (const s of [1, -1, 0]) {
      const cx = van.x + ca * off * s, cy = van.y + sa * off * s;
      const nx = clamp(cx, b.x, b.x + b.w), ny = clamp(cy, b.y, b.y + b.h);
      const dx = cx - nx, dy = cy - ny, d = Math.hypot(dx, dy);
      if (d < r) { if (d < 0.01) van.x -= r; else { const k = (r - d) / d; van.x += dx * k; van.y += dy * k; } hit = true; }
    }
  }
  if(hit && Math.abs(van.speed)>2.2*TILE && (!van.crashNoiseAt || game.time-van.crashNoiseAt>.8)){ van.crashNoiseAt=game.time; emitNoise({x:van.x,y:van.y,radius:11*TILE,intensity:1.45,type:'CRASH',source:van,suspicious:true}); }
  return hit;
}

/* ---------- guards ---------- */
function followPath(g, speed, dt) {
  g.moving = false;
  if (!g.path || g.pi >= g.path.length) return true;
  const p = g.path[g.pi], dx = p.x - g.x, dy = p.y - g.y, d = Math.hypot(dx, dy);
  if (d < 5) { g.pi++; return g.pi >= g.path.length; }
  const step = Math.min(d, speed * dt);
  moveCircle(g, dx / d * step, dy / d * step, solidForGuard);
  g.faceTarget = Math.atan2(dy, dx);
  g.walkT += step / TILE; g.moving = true;
  g.stuckT += dt;
  if (g.stuckT > 0.8) {
    if (dist(g.x, g.y, g.lastX, g.lastY) < 4) {
      const last = g.path[g.path.length - 1];
      g.path = findPath(tX(g.x), tX(g.y), tX(last.x), tX(last.y), solidForGuard) || []; g.pi = 0;
    }
    g.stuckT = 0; g.lastX = g.x; g.lastY = g.y;
  }
  return false;
}
function pathTo(g, tx, ty) { g.path = findPath(tX(g.x), tX(g.y), tx, ty, solidForGuard) || []; g.pi = 0; }
function goInvestigate(g, pos, lookDur, rot) {
  if (!pos) { goReturn(g); return; }
  g.state = 'investigate'; g.lookDur = lookDur || 2.5; g.lookRot = rot !== false;
  pathTo(g, tX(pos.x), tX(pos.y));
}
function goReturn(g) {
  g.state = 'return'; g.coffee = false;
  const t = g.post || (g.wps ? g.wps[g.wp] : null);
  if (!t) { g.state = 'patrol'; g.path = null; return; }
  pathTo(g, t[0], t[1]);
}
function setLook(g, dur, rot, face) {
  g.state = 'look'; g.lookT = dur; g.lookDur = dur; g.lookRot = rot; g.lookBase = g.facing; g.path = null;
  if (face !== undefined) g.faceTarget = face;
}
function setHunt(g, pos) { g.state = 'hunt'; g.huntPos = pos || null; g.huntT = 0; g.path = null; g.coffee = false; }
function patrol(g, dt) {
  if (g.post) {
    const px = (g.post[0] + 0.5) * TILE, py = (g.post[1] + 0.5) * TILE;
    if (dist(g.x, g.y, px, py) > 6) {
      if (!g.path || g.pi >= g.path.length) pathTo(g, g.post[0], g.post[1]);
      followPath(g, g.speed, dt);
      return;
    }
    g.moving = false;
    g.lookT -= dt;
    if (g.lookT <= 0) { g.lookIdx = (g.lookIdx + 1) % g.lookSeq.length; g.lookT = g.lookSeq[g.lookIdx][1] * rand(0.8, 1.25); }
    g.faceTarget = g.lookSeq[g.lookIdx][0];
    return;
  }
  if (!g.wps) return;
  if (g.pauseT > 0) {
    g.pauseT -= dt; g.moving = false;
    g.faceTarget = g.pauseBase + Math.sin((1.2 - g.pauseT) * 3) * 0.8;
    return;
  }
  if (!g.path) { const w = g.wps[g.wp]; pathTo(g, w[0], w[1]); }
  if (followPath(g, g.speed, dt)) {
    g.path = null;
    if (g.oneWay && g.wp === g.wps.length - 1) {
      g.post = g.wps[g.wp]; g.wps = null; g.lookSeq = [[Math.PI / 2, 2.6], [0, 2], [Math.PI, 2.4]]; g.lookIdx = 0; g.lookT = 2.6;
      return;
    }
    g.wp = (g.wp + 1) % g.wps.length; g.pauseT = 1.2; g.pauseBase = g.facing;
  }
}
function guardZoneFactor(c) {
  const z = zoneOf(tX(c.x), tX(c.y));
  if (z === 'lobby' || z === 'out') return 0.12;
  if (z === 'staff' || z === 'hall') return 1.25;
  if (z === 'security' || z === 'office') return 1.75;
  if (z === 'vault') return 2.5;
  return inStaffArea(c) ? 1.35 : 0.3;
}
function guardEvidenceFactor(c) {
  let k = guardZoneFactor(c);
  if (c.carrying) k = Math.max(k, 2.25);
  const a = game.currentAction;
  if (roster[game.controlled] === c && a && !a.disabled) {
    const lab = String(a.label || '').toUpperCase();
    if (/SMASH|FORCE|CRACK/.test(lab)) k = Math.max(k, c === brick ? 5 : 3.5);
    else if (/HACK|DISABLE|SABOT|OPEN|REBOOT/.test(lab)) k = Math.max(k, 2.8);
  }
  return k;
}
function guardAwareness(m) { return m >= 1 ? 'confirmed' : m >= .8 ? 'searching' : m >= .5 ? 'investigating' : m >= .25 ? 'curious' : 'calm'; }

/* ---------- guard communication + staged security alerts (Prompt 07) ---------- */
const SECURITY_NAMES=['CLEAR','SUSPICIOUS','SEARCH ALERT','FULL ALARM'];
const DISTRICT_COMM=[
  {report:1.18,responders:1,decay:24,precision:.58},
  {report:1.00,responders:2,decay:29,precision:.62},
  {report:1.12,responders:1,decay:26,precision:.55},
  {report:.90,responders:2,decay:30,precision:.66},
  {report:.76,responders:3,decay:36,precision:.78},
  {report:.82,responders:3,decay:34,precision:.76},
  {report:.80,responders:3,decay:33,precision:.74},
  {report:.68,responders:3,decay:40,precision:.82}
];
function commProfile(){ return DISTRICT_COMM[level.district|0]||DISTRICT_COMM[1]; }
function securityOperatorState(){
  const op=guards.find(g=>g.kind==='operator');
  const active=!!op&&op.state!=='ko'&&!term.S.hacked;
  const weak=!!op&&(op.state==='ko'||term.S.hacked);
  return {active,weak,reportK:active?.82:weak?1.18:1,respondK:active?1.25:weak?.72:1,precisionK:active?1.14:weak?.82:1};
}
function incidentTypeForEvidence(type){
  return ({SMASHED_DOOR:'BROKEN_DOOR',BROKEN_CASE:'BROKEN_CASE',DOWNED_GUARD:'BODY_FOUND',TIED_GUARD:'BODY_FOUND',DROPPED_LOOT:'DROPPED_LOOT',BREACHED_SECURE_AREA:'VAULT_BREACH',SABOTAGED_TARGET:'SECURITY_TAMPER',MISSING_SPECIAL_TARGET:'MISSING_TARGET',SECURITY_COMPROMISE:'SECURITY_TAMPER'})[type]||'ANOMALY';
}
function makeIncident(type,x,y,confidence,severity,source,id){
  if(!game||!game.security) return null;
  const sec=game.security, iid=id||`inc:${++sec.seq}`;
  let i=sec.incidents.find(q=>q.id===iid);
  if(i){ i.time=game.time; i.confidence=Math.max(i.confidence,confidence||.5); i.severity=Math.max(i.severity,severity||1); if(source)i.source=source; return i; }
  i={id:iid,type:type||'ANOMALY',x,y,confidence:clamp(confidence==null?.5:confidence,.1,1),severity:clamp(severity||1,1,4),time:game.time,source:source||null,communications:0};
  sec.incidents.push(i); if(sec.incidents.length>10) sec.incidents.splice(0,sec.incidents.length-10); return i;
}
function approxIncident(i,confidence){
  const op=securityOperatorState(), p=commProfile();
  const c=clamp((confidence==null?i.confidence:confidence)*p.precision*op.precisionK,.25,.98);
  const spread=(1-c)*2.2*TILE, a=rand(0,TAU), r=rand(0,spread);
  return {x:i.x+Math.cos(a)*r,y:i.y+Math.sin(a)*r};
}
function giveGuardIncident(g,i,confidence,respond){
  if(!g||!i||g.state==='ko') return false;
  const c=clamp(confidence==null?i.confidence:confidence,.15,1), pos=approxIncident(i,c);
  g.knownIncident=i; g.knownIncidentType=i.type; g.knownIncidentPos=pos; g.knownIncidentTime=game.time; g.knownConfidence=c;
  if(g.state!=='chase'){
    g.meter=Math.max(g.meter,respond?Math.min(.92,.38+i.severity*.12):Math.min(.48,.12+i.severity*.07));
    g.awarenessState=guardAwareness(g.meter); g.alertT=Math.max(g.alertT||0,respond?9:5);
    if(respond){ g.lastSeen={x:pos.x,y:pos.y}; g.lastSeenAt=Math.max(g.lastSeenAt||-99,game.time-2); g.searchPts=null; goInvestigate(g,pos,2.8+i.severity*.35,true); g.responderIncident=i.id; }
  }
  return true;
}
function setSecurityAwareness(n,i){
  if(!game||!game.security||game.alarm.level>0) return;
  const sec=game.security, prev=sec.awareness; sec.awareness=clamp(n|0,0,2); if(i)sec.searchPos={x:i.x,y:i.y,id:i.id};
  if(sec.awareness>prev && game.time-sec.lastToastAt>2){ sec.lastToastAt=game.time; toast(sec.awareness===2?'SECURITY SEARCHING':'SECURITY SUSPICIOUS',2.5); }
}
function noteCommunicatedIncident(i,weight){
  if(!i||game.alarm.level>0) return;
  const sec=game.security, repeat=i.communications>0; i.communications++;
  sec.score=Math.min(20,sec.score+i.severity*(weight||1)*(repeat?.35:1)); sec.lastIncidentAt=game.time;
  if(i.severity>=3||sec.score>=6.5) setSecurityAwareness(2,i); else if(i.severity>=2||sec.score>=2.4) setSecurityAwareness(1,i);
  const recentSerious=sec.incidents.filter(q=>q.severity>=3&&game.time-q.time<18&&q.communications>0).length;
  if(sec.score>=14&&recentSerious>=2&&game.alarm.level===0) raiseAlarm('Security linked multiple serious incidents',{x:i.x,y:i.y});
}
function nearbyGuardShout(from,i){
  if(!from||!i||game.alarm.level>0||game.time<(from.shoutCooldown||-99)) return 0;
  from.shoutCooldown=game.time+2.2; let n=0;
  const list=guards.filter(g=>g!==from&&g.state!=='ko'&&g.state!=='chase').map(g=>({g,d:dist(from.x,from.y,g.x,g.y)})).filter(q=>q.d<4.5*TILE&&acousticAttenuation(from.x,from.y,q.g.x,q.g.y)>.18).sort((a,b)=>a.d-b.d);
  if(list.length){ popup(from.x,from.y-28,i.severity>=3?'BODY!':'CHECK THAT!','#ffd35c',10); Sound.sfx.spot(); }
  for(const q of list.slice(0,i.severity>=3?2:1)){ giveGuardIncident(q.g,i,Math.min(.82,i.confidence*.82),true); n++; }
  if(n) noteCommunicatedIncident(i,.35);
  return n;
}
function startGuardRadio(g,i,fast){
  if(!g||!i||game.alarm.level>0||g.state==='ko'||g.state==='chase') return false;
  if(g.radioState) return true;
  const p=commProfile(), op=securityOperatorState();
  let dur=rand(.78,1.28)*p.report*op.reportK; if(fast||i.severity>=4) dur*=.72;
  g.radioState={incident:i,t:Math.max(.55,dur),total:Math.max(.55,dur)}; g.path=null; g.moving=false;
  g.knownIncident=i; g.knownIncidentType=i.type; g.knownIncidentPos={x:i.x,y:i.y}; g.knownIncidentTime=game.time; g.knownConfidence=i.confidence;
  popup(g.x,g.y-29,'RADIO...','#8fd3f4',10); Sound.sfx.radio();
  return true;
}
/* ---------- coordinated guard search + sector containment (Prompt 08) ---------- */
const DISTRICT_SEARCH=[
  {max:2,dur:[8,12],block:.10,posts:.28},{max:2,dur:[9,13],block:.15,posts:.30},{max:2,dur:[10,15],block:.10,posts:.26},{max:3,dur:[9,14],block:.20,posts:.34},
  {max:3,dur:[11,16],block:.42,posts:.48},{max:3,dur:[10,15],block:.30,posts:.40},{max:3,dur:[10,15],block:.30,posts:.40},{max:4,dur:[12,18],block:.48,posts:.52}
];
function searchProfile(){return DISTRICT_SEARCH[level.district|0]||DISTRICT_SEARCH[1];}
function clearSearchAssignment(g,restore=true){
  if(!g)return; const o=g.searchOriginal;
  g.searchRole=null;g.searchAssign=null;g.searchRoleUntil=0;g.searchRetry=0;g.searchPause=0;g.responderIncident=null;
  if(restore&&o&&g.state!=='ko'&&g.state!=='chase'&&game.alarm.level===0){
    g.wps=o.wps;g.wp=o.wp;g.post=o.post;g.path=null;g.searchPts=null;g.meter=Math.min(g.meter,.38);goReturn(g);
  }
  g.searchOriginal=null;
}
function clearSearchPlan(restore=true){
  if(!game?.security)return; for(const g of guards)if(g.searchRole)clearSearchAssignment(g,restore); game.security.searchPlan=null;
}
function guardIsImportantPost(g){
  if(g.kind==='operator')return true; const z=zoneOf(tX(g.x),tX(g.y));
  return !!g.post || z==='security'||z==='vault'||z==='lobby'||z==='out';
}
function searchCandidatePoints(i){
  const bx=tX(i.x),by=tX(i.y), pts=[], seen=new Set();
  const dirs=[[0,0],[2,0],[-2,0],[0,2],[0,-2],[3,1],[-3,1],[1,3],[-1,-3],[4,0],[-4,0],[0,4],[0,-4],[2,3],[-2,3],[3,-2],[-3,-2]];
  for(const [dx,dy] of dirs){
    const x=bx+dx,y=by+dy,k=x+','+y;if(seen.has(k)||!validSearchPoint(x,y))continue;seen.add(k);
    pts.push({x:(x+.5)*TILE,y:(y+.5)*TILE,zone:zoneOf(x,y),dx,dy});
  }
  return pts;
}
function chooseSeparatedPoint(points,used,g,role,i){
  let best=null,score=-1e9;
  for(const p of points){
    if(used.some(u=>dist(u.x,u.y,p.x,p.y)<1.7*TILE))continue;
    const path=findPath(tX(g.x),tX(g.y),tX(p.x),tX(p.y),solidForGuard); if(!path)continue;
    let sc=-dist(g.x,g.y,p.x,p.y)/TILE;
    if(role==='LEAD')sc-=dist(i.x,i.y,p.x,p.y)/TILE*2.2;
    if(role==='SWEEPER')sc+=dist(i.x,i.y,p.x,p.y)/TILE*.35;
    if(role==='FLANK'){
      const a=g.lastSeenDir||0, vx=Math.cos(a),vy=Math.sin(a); sc+=(p.x-i.x)*vx/TILE+(p.y-i.y)*vy/TILE;
    }
    if(role==='BLOCKER')sc+=(p.zone==='hall'||p.zone==='lobby'||p.zone==='staff')?3:0;
    if(sc>score){score=sc;best=p;}
  }
  return best;
}
function assignSearchRole(g,role,p,i,plan){
  if(!g||!p)return false;
  if(!g.searchOriginal)g.searchOriginal={wps:g.wps,wp:g.wp,post:g.post};
  const sp=searchProfile();g.searchRole=role;g.searchAssign={x:p.x,y:p.y,zone:p.zone,incidentId:i.id};g.searchRoleUntil=game.time+rand(sp.dur[0],sp.dur[1]);g.searchRetry=0;g.searchPause=0;
  g.responderIncident=i.id;g.knownIncident=i;g.knownIncidentPos={x:i.x,y:i.y};g.knownConfidence=i.confidence;g.path=null;g.searchPts=null;
  g.meter=Math.max(g.meter,.56);g.awarenessState='investigating';g.state='investigate';pathTo(g,tX(p.x),tX(p.y));
  popup(g.x,g.y-25,role==='BLOCKER'?'HOLD':role==='LEAD'?'SEARCH':'CHECK','#ffd35c',9);
  plan.assignments.push({guard:g,role,target:p});return true;
}
function createSearchPlan(i,reporter){
  if(!i||game.alarm.level>0||game.security.awareness<2)return null;
  const sec=game.security, old=sec.searchPlan;
  if(old&&old.incidentId===i.id&&game.time-old.createdAt<2)return old;
  if(old&&old.confidence>(i.confidence||0)+.12&&game.time<old.expireAt)return old;
  clearSearchPlan(true);
  const sp=searchProfile(), pts=searchCandidatePoints(i), plan={id:++sec.searchPlanSeq,incidentId:i.id,center:{x:i.x,y:i.y},confidence:i.confidence||.5,createdAt:game.time,expireAt:game.time+rand(sp.dur[0]+3,sp.dur[1]+5),assignments:[]};sec.searchPlan=plan;
  let desired=i.confidence>=.85?Math.min(sp.max,3):i.confidence>=.55?Math.min(sp.max,2):1;
  if(i.severity>=4)desired=Math.min(sp.max,desired+1);
  let pool=guards.filter(g=>g.state!=='ko'&&g.state!=='chase'&&!g.radioState);
  pool.sort((a,b)=>dist(a.x,a.y,i.x,i.y)-dist(b.x,b.y,i.x,i.y));
  const nonPost=pool.filter(g=>!guardIsImportantPost(g)), post=pool.filter(guardIsImportantPost);
  pool=nonPost.concat(post.slice(0,Math.max(0,desired-nonPost.length)));
  const roles=['LEAD','SWEEPER','FLANK']; if(desired>=4||((level.district|0)>=4&&desired>=3&&Math.random()<sp.block))roles.push('BLOCKER');
  const used=[];
  if(reporter&&pool.includes(reporter)){pool=pool.filter(g=>g!==reporter);pool.unshift(reporter);}
  for(let n=0;n<desired&&n<pool.length;n++){
    const g=pool[n],role=roles[Math.min(n,roles.length-1)],p=chooseSeparatedPoint(pts,used,g,role,i)||pts.find(q=>!used.includes(q));
    if(p&&assignSearchRole(g,role,p,i,plan))used.push(p);
  }
  return plan;
}
function updateCoordinatedSearch(g,dt){
  if(!g.searchRole)return false;
  if(game.alarm.level>0||game.security.awareness<2){clearSearchAssignment(g,true);return false;}
  if(g.state==='ko'||g.state==='chase'){clearSearchAssignment(g,false);return false;}
  if(game.time>=g.searchRoleUntil){clearSearchAssignment(g,true);return false;}
  const a=g.searchAssign;if(!a){clearSearchAssignment(g,true);return false;}
  if(g.searchPause>0){g.searchPause-=dt;g.moving=false;g.faceTarget+=dt*(g.searchRole==='BLOCKER'?.7:1.4);return true;}
  if(!g.path)pathTo(g,tX(a.x),tX(a.y));
  if(followPath(g,(g.searchRole==='BLOCKER'?1.75:1.95)*TILE,dt)){
    g.path=null;
    if(g.searchRole==='BLOCKER'){g.searchPause=Math.min(4.5,g.searchRoleUntil-game.time);return true;}
    const plan=game.security.searchPlan,pts=plan?searchCandidatePoints({x:a.x,y:a.y}):[];
    const used=plan?plan.assignments.filter(x=>x.guard!==g).map(x=>x.target):[];
    const p=chooseSeparatedPoint(pts,used,g,g.searchRole,plan?{x:plan.center.x,y:plan.center.y}:a);
    if(p&&g.searchRetry<2){g.searchRetry++;g.searchAssign={x:p.x,y:p.y,zone:p.zone,incidentId:a.incidentId};pathTo(g,tX(p.x),tX(p.y));g.searchPause=.45;}
    else {g.searchPause=rand(.8,1.5); if(g.searchRetry>=2)g.searchRoleUntil=Math.min(g.searchRoleUntil,game.time+1.5);}
  } else if(g.path&&g.path.length===0){
    if(g.searchRetry++<1){g.path=null;g.searchAssign.x+=rand(-1,1)*TILE;g.searchAssign.y+=rand(-1,1)*TILE;}else clearSearchAssignment(g,true);
  }
  return true;
}
function updateSearchPlan(){
  const sec=game.security;if(!sec?.searchPlan)return;
  if(game.alarm.level>0||sec.awareness<2||game.time>sec.searchPlan.expireAt){clearSearchPlan(true);return;}
  sec.searchPlan.assignments=sec.searchPlan.assignments.filter(a=>a.guard&&a.guard.searchRole);
}
function spreadSecurityIncident(i,reporter){
  if(!i||game.alarm.level>0) return;
  const p=commProfile(), op=securityOperatorState();
  let count=Math.max(1,Math.round(p.responders*op.respondK)); if(game.security.awareness<2)count=Math.min(count,2);
  const cand=guards.filter(g=>g!==reporter&&g.state!=='ko'&&g.state!=='chase').map(g=>({g,d:dist(g.x,g.y,i.x,i.y)})).sort((a,b)=>a.d-b.d);
  for(const q of cand.slice(0,count)) giveGuardIncident(q.g,i,Math.min(1,i.confidence*(op.active?.96:op.weak?.72:.84)),true);
  for(const q of cand.slice(count)) { q.g.alertT=Math.max(q.g.alertT||0,5); q.g.meter=Math.max(q.g.meter,.16); q.g.awarenessState=guardAwareness(q.g.meter); }
  if(game.security.awareness>=2) createSearchPlan(i,reporter);
}
function completeGuardRadio(g,i){
  if(!i||game.alarm.level>0) return;
  popup(g.x,g.y-29,'REPORTED','#8fd3f4',10); Sound.sfx.radioOk();
  noteCommunicatedIncident(i,1.35); spreadSecurityIncident(i,g);
  if(g.state!=='chase'){ g.lastSeen={x:i.x,y:i.y}; g.lastSeenAt=game.time-1; goInvestigate(g,{x:i.x,y:i.y},3.2,true); }
}
function updateGuardRadioReport(g,dt){
  const r=g.radioState; if(!r) return false;
  if(g.state==='ko'){ g.radioState=null; return false; }
  if(game.alarm.level>0||g.state==='chase'){ g.radioState=null; return false; }
  g.moving=false; r.t-=dt;
  if(r.t>0) return true;
  g.radioState=null; completeGuardRadio(g,r.incident); return false;
}
function guardContactShare(g,dt){
  if(!g.knownIncident||g.state==='ko'||g.state==='chase'||game.alarm.level>0) return;
  g.contactCooldown=(g.contactCooldown||0)-dt; if(g.contactCooldown>0)return; g.contactCooldown=rand(.65,1.15);
  for(const q of guards){
    if(q===g||q.state==='ko'||q.state==='chase')continue;
    if(q.knownIncident&&q.knownIncident.id===g.knownIncident.id)continue;
    if(dist(g.x,g.y,q.x,q.y)>1.35*TILE)continue;
    giveGuardIncident(q,g.knownIncident,Math.min(.78,g.knownConfidence*.88),g.knownIncident.severity>=2); popup(g.x,g.y-25,'CHECK THAT!','#ffd35c',9); break;
  }
}
function updateSecurityAwareness(dt){
  if(!game||!game.security)return; const sec=game.security;
  sec.incidents=sec.incidents.filter(i=>game.time-i.time<55);
  if(game.alarm.level>0){sec.awareness=3;if(sec.searchPlan)clearSearchPlan(false);return;}
  if(sec.score>0) sec.score=Math.max(0,sec.score-dt*.055);
  const quiet=game.time-sec.lastIncidentAt, cool=commProfile().decay;
  if(sec.awareness===2&&quiet>cool){ clearSearchPlan(true); sec.awareness=1; sec.searchPos=null; sec.lastIncidentAt=game.time; if(game.time-sec.lastToastAt>2){sec.lastToastAt=game.time;toast('SECURITY COOLING DOWN',2.2);} }
  else if(sec.awareness===1&&quiet>Math.max(12,cool*.55)){ sec.awareness=0; sec.searchPos=null; sec.score=Math.min(sec.score,1); }
}

/* ---------- environmental evidence + guard discovery (Prompt 06) ---------- */
const EVIDENCE_NAME = {
  SMASHED_DOOR:'BROKEN!', BROKEN_CASE:'BROKEN!', DOWNED_GUARD:'BODY!', TIED_GUARD:'BODY!', DROPPED_LOOT:'LOOT!',
  BREACHED_SECURE_AREA:'BREACH!', SABOTAGED_TARGET:'SABOTAGE!', MISSING_SPECIAL_TARGET:'MISSING!', SECURITY_COMPROMISE:'TAMPER!'
};
function evidenceTier(n){ return n>=4?'CRITICAL':n>=3?'HIGH':n>=2?'MEDIUM':'LOW'; }
function evidenceList(){
  if(!game) return [];
  if(game.evidenceCacheAt>=0 && game.time-game.evidenceCacheAt<.18) return game.evidenceCache;
  const out=[], add=(id,type,x,y,severity,meta)=>{ if(Number.isFinite(x)&&Number.isFinite(y)) out.push({id,type,x,y,severity,active:true,meta:meta||null}); };
  const doors=[['K',door.K],['B',door.B],['Q',door.Q],['E',door.E]];
  for(const [k,d] of doors){
    if(!d || d.how!=='smashed') continue;
    const high=k==='Q'||k==='E'||/security|loading/i.test(d.name||'');
    add('door:'+k,'SMASHED_DOOR',d.x,d.y,high?3:2,{door:k});
  }
  for(let i=0;i<guards.length;i++){
    const b=guards[i]; if(b.state!=='ko') continue;
    add('guard:'+i+':body',b.tied?'TIED_GUARD':'DOWNED_GUARD',b.x,b.y,3,{guard:b});
  }
  for(let i=0;i<bags.length;i++){
    const b=bags[i]; if(b.secured||b.carrier||!b.evidenceTouched) continue;
    if(Math.hypot(b.vx||0,b.vy||0)>1.2*TILE) continue;
    add('loot:'+i,'DROPPED_LOOT',b.x,b.y,b.special?2:1,{bag:b});
  }
  const t=game.tgt;
  if(t){
    if(t.broken) add('target:broken','BROKEN_CASE',t.x,t.y,(t.moved||t.grabbed||t.state==='secured')?3:2,{target:t});
    if(t.kind==='sab' && t.state==='done') add('target:sabotaged','SABOTAGED_TARGET',t.x,t.y,3,{target:t});
    const missing=(t.moved||t.grabbed||t.state==='secured') && !['server','sab'].includes(t.kind);
    if(missing) add('target:missing','MISSING_SPECIAL_TARGET',t.x,t.y,3,{target:t});
  }
  if(door.V && door.V.open){
    const disturbed=lootBags().some(b=>b.evidenceTouched||b.secured) || !!(t&&(t.moved||t.grabbed||t.state==='secured'));
    add('breach:vault','BREACHED_SECURE_AREA',(SPEC.V.x+.5)*TILE,(SPEC.V.y+.5)*TILE,disturbed?4:2,{vault:true});
  }
  // Only observable physical security damage counts. A quietly looped camera feed is intentionally NOT evidence.
  if(term.S && (term.S.damaged||term.S.broken||term.S.visibleTamper)) add('security:terminal','SECURITY_COMPROMISE',term.S.x,term.S.y,2,{terminal:true});
  cameras.forEach((c,i)=>{if(c.destroyed)add('security:cam:'+i,'SECURITY_COMPROMISE',c.x,c.y,2,{camera:true});});
  sensors.forEach((q,i)=>{if(q.damaged)add('security:sensor:'+i,'SECURITY_COMPROMISE',q.x,q.y,2,{sensor:true});});
  drones.forEach((q,i)=>{if(q.damaged)add('security:drone:'+i,'SECURITY_COMPROMISE',q.x,q.y,3,{drone:true});});
  for(let i=0;i<cameras.length;i++) if(cameras[i].damaged||cameras[i].destroyed) add('security:camera:'+i,'SECURITY_COMPROMISE',cameras[i].x,cameras[i].y,2,{camera:i});
  game.evidenceCache=out; game.evidenceCacheAt=game.time; return out;
}
function evidenceVisibleToGuard(g,e){
  const range=(e.severity>=3?6.5:5.4)*TILE, half=e.severity>=3?.88:.76;
  return sightDist(g.x,g.y,g.facing,half,range,e.x,e.y)>=0;
}
function nearbyEvidenceScore(e,list){
  let score=e.severity;
  for(const q of list){ if(q===e) continue; if(dist(e.x,e.y,q.x,q.y)<=2.6*TILE) score+=Math.min(2,q.severity*.55); }
  return Math.min(4,score);
}
function evidenceDiscovery(g,e,list){
  if(!g.evidenceSeen) g.evidenceSeen=new Set();
  if(g.evidenceSeen.has(e.id)) return false;
  g.evidenceSeen.add(e.id);
  const sev=nearbyEvidenceScore(e,list), tier=evidenceTier(sev), label=EVIDENCE_NAME[e.type]||'!';
  const incident=makeIncident(incidentTypeForEvidence(e.type),e.x,e.y,sev>=3?.92:sev>=2?.68:.42,sev,g,'evidence:'+e.id);
  g.evidenceTarget={id:e.id,type:e.type,x:e.x,y:e.y,severity:sev,incident}; g.evidenceSeverity=sev; g.evidencePriorityUntil=game.time+(sev>=3?9:4);
  g.lastSeen={x:e.x,y:e.y}; g.coffee=false; g.searchPts=null;
  g.meter=Math.max(g.meter,sev>=4?.94:sev>=3?.86:sev>=2?.58:.34); g.awarenessState=guardAwareness(g.meter);
  g.faceTarget=Math.atan2(e.y-g.y,e.x-g.x); giveGuardIncident(g,incident,incident.confidence,false);
  popup(g.x,g.y-27,sev>=3?'!':'?','#ffb347',18); popup(e.x,e.y-18,label,sev>=3?'#ff625f':'#ffd35c',11);
  if(game.alarm.level===0) { Sound.sfx.spot(); log(`${cap(g.name)} found ${e.type.toLowerCase().replaceAll('_',' ')}.`,sev>=3?4:2); }
  if(game.alarm.level>0){ if(g.state!=='chase'){g.huntPos={x:e.x,y:e.y};g.huntT=0;} return true; }
  if(sev>=2) nearbyGuardShout(g,incident);
  if(sev>=3){
    g.evidenceConfirm={id:e.id,x:e.x,y:e.y,severity:sev,t:rand(.65,1.15),tier,incident};
    g.state='curious'; g.path=null; g.moving=false;
  } else {
    goInvestigate(g,{x:e.x,y:e.y},sev>=2?3.4:2.4,true);
  }
  return true;
}
function scanGuardEvidence(g){
  if(g.state==='ko'||g.state==='chase') return false;
  const list=evidenceList(); if(!list.length) return false;
  let best=null,bestScore=Infinity;
  for(const e of list){
    if(g.evidenceSeen&&g.evidenceSeen.has(e.id)) continue;
    const d=dist(g.x,g.y,e.x,e.y); if(!evidenceVisibleToGuard(g,e)) continue;
    const score=d-e.severity*.9*TILE; if(score>=bestScore) continue;
    best=e;bestScore=score;
  }
  return best?evidenceDiscovery(g,best,list):false;
}
function updateEvidenceConfirm(g,dt){
  const c=g.evidenceConfirm; if(!c||g.state==='chase') return false;
  g.moving=false; g.faceTarget=Math.atan2(c.y-g.y,c.x-g.x); c.t-=dt;
  if(c.t>0) return true;
  g.evidenceConfirm=null;
  if(game.alarm.level===0){
    if(c.severity>=3){
      const inc=c.incident||makeIncident('SERIOUS_EVIDENCE',c.x,c.y,.9,c.severity,g);
      startGuardRadio(g,inc,c.severity>=4);
    } else goInvestigate(g,{x:c.x,y:c.y},3.2,true);
  } else if(g.state!=='chase') { g.huntPos={x:c.x,y:c.y}; g.huntT=0; }
  return false;
}
function validSearchPoint(x, y) { return !solidForGuard(x, y) && !blocksSight(x, y); }
function buildSearchPoints(g) {
  const base = g.lastSeen || {x:g.x,y:g.y}, bx=tX(base.x), by=tX(base.y), pts=[];
  const cand=[[0,0],[2,0],[-2,0],[0,2],[0,-2],[2,2],[-2,2],[2,-2],[-2,-2],[3,0],[-3,0],[0,3],[0,-3]];
  for (const q of cand) {
    const x=bx+q[0], y=by+q[1];
    if (validSearchPoint(x,y) && findPath(tX(g.x),tX(g.y),x,y,solidForGuard)) pts.push({x:(x+.5)*TILE,y:(y+.5)*TILE});
    if (pts.length>=3) break;
  }
  return pts;
}
function beginSearch(g) {
  g.state='searching'; g.awarenessState='searching'; g.searchPts=buildSearchPoints(g); g.searchIdx=0; g.searchT=rand(5.5,8.5); g.path=null;
}
function updateSearch(g, dt) {
  g.searchT -= dt; g.moving=false;
  if (g.searchT <= 0 || !g.searchPts || !g.searchPts.length) {
    g.meter=Math.min(g.meter,.38); g.alertT=6; g.searchPts=null; goReturn(g); return;
  }
  const q=g.searchPts[g.searchIdx % g.searchPts.length];
  if (!g.path) pathTo(g,tX(q.x),tX(q.y));
  if (followPath(g,1.9*TILE,dt)) { g.path=null; g.searchIdx++; g.faceTarget += rand(-1.4,1.4); }
}
function updateGuard(g, dt) {
  if (g.state === 'ko') { g.moving=false; if (!g.tied) { g.koT-=dt; if (g.koT<=0) wakeGuard(g); } return; }
  if (g.stun > 0) { g.stun-=dt; g.moving=false; return; }
  const alarm=game.alarm.level>0, range=(alarm?7:5.5)*TILE, half=alarm?.8:.66;
  let seen=null, seenD=Infinity;
  for (const c of crew) {
    if (c.inVan || c.cuffed) continue;
    let d=sightDist(g.x,g.y,g.facing,half,range,c.x,c.y);
    if (!alarm && dist(g.x,g.y,c.x,c.y)<g.r+c.r+2) { d=0; g.meter=Math.max(g.meter,.9); }
    if (d>=0 && d<seenD) { seen=c; seenD=d; }
  }
  if (seen) {
    const evidence=alarm?3.5:guardEvidenceFactor(seen);
    const distanceK=lerp(1.55,.42,seenD/range);
    const stateK=(g.awarenessState==='investigating'||g.awarenessState==='searching')?1.15:1;
    const rate=distanceK*evidence*stateK*(g.kind==='manager'?.8:1)*level.detect*sneakK();
    g.meter=Math.min(1,g.meter+rate*dt);
    g.lastSeen={x:seen.x,y:seen.y}; g.lastSeenAt=game.time; g.lastSeenDir=seen.facing||0; g.lostT=0;
    const old=g.awarenessState, now=guardAwareness(g.meter); g.awarenessState=now;
    if (old==='calm' && now!=='calm') {
      g.noticed=true; stats.spotted++; Sound.sfx.spot(); popup(g.x,g.y-26,'?','#ffb347',18); log(`${cap(g.name)} is getting suspicious of ${seen.name}.`,2);
      if (!game.guardAwarenessHint) { game.guardAwarenessHint=true; toast('Yellow means suspicious, not certain. Break line of sight and guards may cool off.',4.2); }
    }
    if (g.meter>=1) {
      if (!alarm) {
        const inc=makeIncident('INTRUDER_SEEN',seen.x,seen.y,1,4,g);
        nearbyGuardShout(g,inc);
        raiseAlarm(`${cap(g.name)} confirmed ${seen.name}`,seen);
      }
      if (g.state!=='chase') { popup(g.x,g.y-26,'!','#ff4d4d',20); g.pathT=0; }
      if(g.searchRole)clearSearchAssignment(g,false); g.state='chase'; g.awarenessState='confirmed'; g.target=seen; g.coffee=false; g.searchPts=null;
    } else if (!alarm) {
      if (g.meter>=.5) g.state='investigating'; else if (g.meter>=.25) g.state='curious';
      if (g.state==='curious') g.path=null;
      g.coffee=false;
    }
  } else {
    g.lostT+=dt;
    if (!alarm) {
      if(g.meter>=.76 && game.time-g.lastSeenAt<1.65 && game.time-(g.lostReportAt||-99)>10 && !g.radioState){
        g.lostReportAt=game.time;
        const sev=g.meter>=.88?3:2, inc=makeIncident('INTRUDER_SEEN',g.lastSeen.x,g.lastSeen.y,.58,sev,g);
        giveGuardIncident(g,inc,.58,false);
        if(sev>=3) startGuardRadio(g,inc,false); else nearbyGuardShout(g,inc);
      }
      const decay=(g.state==='searching'?.035:g.alertT>0?.055:.11)*dt;
      g.meter=Math.max(0,g.meter-decay); if (g.alertT>0) g.alertT-=dt;
      g.awarenessState=guardAwareness(g.meter); if (g.meter<.05) g.noticed=false;
    }
  }
  if (!seen && g.state!=='chase') {
    g.evidenceSenseT-=dt;
    if(g.evidenceSenseT<=0){ g.evidenceSenseT=rand(.28,.56); scanGuardEvidence(g); }
  }
  if(g.evidenceConfirm && g.state!=='chase' && updateEvidenceConfirm(g,dt)){ g.facing=turnTo(g.facing,g.faceTarget,7*dt); return; }
  if(g.radioState && updateGuardRadioReport(g,dt)){ g.facing=turnTo(g.facing,g.faceTarget,7*dt); return; }
  guardContactShare(g,dt);
  if(!seen && g.searchRole && updateCoordinatedSearch(g,dt)){ g.facing=turnTo(g.facing,g.faceTarget,7*dt); return; }
  if (!seen && g.lastHeard && g.heardAt > g.lastSeenAt && game.time-g.heardAt < 8 && (g.state==='curious'||g.state==='investigating') && !(g.evidenceSeverity>=3&&game.time<g.evidencePriorityUntil)) g.lastSeen={x:g.lastHeard.x,y:g.lastHeard.y};
  switch(g.state) {
    case 'patrol': patrol(g,dt); break;
    case 'curious':
      g.moving=false; if (g.lastSeen) g.faceTarget=Math.atan2(g.lastSeen.y-g.y,g.lastSeen.x-g.x);
      if (!seen && g.lostT>.45) goInvestigate(g,g.lastSeen,1.5,true); break;
    case 'investigating':
      if (seen) { g.moving=false; if (g.lastSeen) g.faceTarget=Math.atan2(g.lastSeen.y-g.y,g.lastSeen.x-g.x); }
      else { if (!g.path && g.lastSeen) pathTo(g,tX(g.lastSeen.x),tX(g.lastSeen.y)); if (followPath(g,2.05*TILE,dt)) beginSearch(g); }
      break;
    case 'investigate':
      if (followPath(g,(alarm?2.4:2.05)*TILE,dt)) beginSearch(g); break;
    case 'searching': updateSearch(g,dt); break;
    case 'look':
      g.moving=false; g.lookT-=dt; if (g.lookRot) g.faceTarget=g.lookBase+Math.sin((g.lookDur-g.lookT)*2.2)*1.2;
      if (g.lookT<=0) { if (alarm) setHunt(g,null); else if (g.meter>=.25) beginSearch(g); else goReturn(g); } break;
    case 'return':
      if (followPath(g,1.8*TILE,dt)) { g.state='patrol'; g.path=null; g.pauseT=g.post?0:.6; g.pauseBase=g.facing; } break;
    case 'chase': chase(g,dt,seen); break;
    case 'hunt': hunt(g,dt); break;
  }
  g.facing=turnTo(g.facing,g.faceTarget,7*dt);
}
function chase(g, dt, seen) {
  let t = g.target;
  if (!t || t.cuffed || t.inVan) {
    if (seen && seen !== t) { g.target = t = seen; }
    else { setHunt(g, g.lastSeen); return; }
  }
  if (g.lostT > 3.5) { setHunt(g, g.lastSeen); return; }
  const visible = seen === t;
  const goal = visible ? t : g.lastSeen;
  if (!goal) { setHunt(g, null); return; }
  const d = dist(g.x, g.y, goal.x, goal.y);
  if (visible && d < 3 * TILE) {
    const a = Math.atan2(goal.y - g.y, goal.x - g.x);
    if (d > g.r + t.r) {
      const st = Math.min(d - g.r - t.r + 2, g.chaseSpeed * dt);
      moveCircle(g, Math.cos(a) * st, Math.sin(a) * st, solidForGuard); g.moving = true; g.walkT += st / TILE;
    } else g.moving = false;
    g.faceTarget = a; g.path = null;
    return;
  }
  g.pathT -= dt;
  if (g.pathT <= 0 || !g.path) { g.pathT = 0.4; pathTo(g, tX(goal.x), tX(goal.y)); }
  if (followPath(g, g.chaseSpeed, dt) && !visible) setHunt(g, null);
}
function hunt(g, dt) {
  g.huntT -= dt;
  const swat = g.kind === 'swat';
  if (g.huntT <= 0) {
    g.huntT = swat ? 1.0 : rand(4, 6);
    const free = crew.filter(c => !c.inVan && !c.cuffed);
    let goal = g.huntPos;
    if (swat && free.length) goal = free.reduce((a, b) => dist(a.x, a.y, g.x, g.y) < dist(b.x, b.y, g.x, g.y) ? a : b);
    else if (!goal && free.length) {
      const c = free[randInt(0, free.length - 1)];
      goal = { x: c.x + rand(-2.5, 2.5) * TILE, y: c.y + rand(-2.5, 2.5) * TILE };
    }
    g.huntPos = null;
    if (goal) pathTo(g, tX(goal.x), tX(goal.y)); else g.path = [];
  }
  if (followPath(g, swat ? 3.3 * TILE : 2.4 * TILE, dt)) { g.moving = false; g.huntT = Math.min(g.huntT, 1.0); g.faceTarget += dt * 1.5; }
}
function koGuard(g, by, how, bagType) {
  g.state = 'ko'; g.koMax = g.koT = game.alarm.level > 0 ? level.ko * 0.7 : level.ko; g.tied = false; g.tieP = 0; game.evidenceCacheAt=-99;
  g.path = null; g.meter = 0; g.stun = 0; g.coffee = false; g.koAngle = rand(0, TAU); g.target = null; g.radioState=null; g.responderIncident=null; if(g.searchRole)clearSearchAssignment(g,false);
  stats.ko++; shake(5);
  popup(g.x, g.y - 24, how === 'bag' ? 'BONK!' : 'POW!', '#ffd35c', 20);
  if (how === 'bag') log(`${by.name} knocked out ${g.name} with a flying bag of ${bagType === 'gold' ? 'gold' : 'cash'}.`, 6);
  else log(`${by.name} punched ${g.name} into a nap.`, 3);
  if (g.kind === 'operator' && game.alarm.level === 0 && !term.S.hacked) toast('Walt is out cold. Nobody is watching the cameras.');
  g.call = (level.radio && game.alarm.level === 0 && g.kind !== 'manager') ? { t: 0, delay: 2.2, dur: level.radioT, ans: 0, rung: false, ringT: 0 } : null;
}
function wakeGuard(g) {
  g.call = null; g.hp = Math.max(g.hp, 2); g.meter = 1; g.noticed = true; game.evidenceCacheAt=-99;
  popup(g.x, g.y - 26, 'HEY!!', '#ff4d4d', 18);
  log(`${cap(g.name)} woke up and was not happy about it.`, 5);
  setHunt(g, null);
  if (game.alarm.level === 0) raiseAlarm(`${cap(g.name)} woke up and raised the alarm`, null);
}
function tieGuard(g, by) {
  g.tied = true; g.tieP = 0; game.evidenceCacheAt=-99; Sound.sfx.pick();
  popup(g.x, g.y - 22, 'TIED UP', '#eaf2ff', 12);
  log(`${by.name} zip-tied ${g.name}.`, 1);
}

/* ---------- radio checks: dispatch calls every guard you take out ---------- */
function ringingCall() {
  let best = null;
  for (const g of guards) if (g.call && g.call.rung && (!best || g.call.t - g.call.delay > best.call.t - best.call.delay)) best = g;
  return best;
}
function updateRadio(dt) {
  if (!level.radio) return;
  for (const g of guards) {
    const c = g.call; if (!c) continue;
    if (game.alarm.level > 0 || g.state !== 'ko') { g.call = null; continue; }
    c.t += dt;
    if (c.t < c.delay) continue;
    if (!c.rung) {
      c.rung = true; c.ringT = 1.3; Sound.sfx.radio();
      toast(game.radioFakes > 0 ? `Radio check! Dispatch is calling ${g.name}. Get anyone over there and hold ANSWER.` : `Dispatch is calling ${g.name}, and you have no radio fakes left.`, 3.4);
      log(`Dispatch radioed ${g.name}, who was busy being unconscious.`, 3);
    } else if ((c.ringT -= dt) <= 0) { c.ringT = 1.3; Sound.sfx.radio(); }
    if (c.t >= c.delay + c.dur) { g.call = null; raiseAlarm(`${cap(g.name)} missed a radio check`, null); return; }
  }
}
function answerRadio(g, by) {
  if (!g.call || game.radioFakes <= 0) return;
  game.radioFakes -= 1; stats.radioFakes=(stats.radioFakes||0)+1; g.call = null;
  popup(g.x, g.y - 26, 'ALL CLEAR', '#4fdcb0', 14);
  Sound.sfx.radioOk();
  log(`${by.name} answered ${g.name}'s radio in a very convincing guard voice.`, 4);
  const n = game.radioFakes;
  toast(n > 0 ? `Faked it. ${n} radio fake${n === 1 ? '' : 's'} left.` : 'Faked it. That was your last radio fake, so the next knockout trips the alarm.', 3.4);
}

/* ---------- alarm escalation ---------- */
function raiseAlarm(reason, who) {
  const a = game.alarm;
  if (a.level > 0) return;
  a.level = 1; a.t = 0; a.at = game.time; a.reason = reason; a.sirenT = 0; stats.alarmReached=1; updateReplayContract();
  if(game.security){ game.security.awareness=3; game.security.lastIncidentAt=game.time; if(game.security.searchPlan)clearSearchPlan(false); }
  for(const q of guards) q.radioState=null;
  banner('ALARM!', reason + '.', 'red');
  Sound.sfx.alarm(); shake(9);
  log(reason + '. Alarm raised.', 5);
  const pos = who ? { x: who.x, y: who.y } : null;
  for (const g of guards) {
    if (g.state === 'ko') continue;
    g.hp = Math.max(g.hp, g.kind === 'swat' ? 3 : 2);
    if (g.state !== 'chase') setHunt(g, pos);
  }
}
function updateAlarm(dt) {
  const a = game.alarm;
  if (a.level === 0) return;
  a.t += dt; a.sirenT -= dt;
  if (a.sirenT <= 0) { a.sirenT = 1.1; Sound.sfx.alarm(); }
  if (a.level === 1 && a.t >= game.T.lockdown) { a.level = 2; lockdown(); }
  else if (a.level === 2 && a.t >= game.T.police) { a.level = 3; policeArrive(); }
  else if (a.level === 3 && a.t >= game.T.swat) { a.level = 4; swatBreach(); }
  else if (a.level === 4 && a.t >= game.T.surround) { a.level = 5; surroundedStage(); }
}
function policeProfile(){
  const d=clamp(level.district||0,0,7);
  return {district:d, arrivals:d<2?1:d<5?2:3, cars:d<2?1:2, units:d<2?2:d<5?3:4, swat:d<4?3:d<7?4:5, roadblocks:d<2?1:d<6?2:3};
}
function policeArrivalPoints(){
  const pts=[
    {x:(MW+2.5)*TILE,y:1*TILE,side:'east-north'},
    {x:(MW+2.5)*TILE,y:28.5*TILE,side:'east-south'},
    {x:2*TILE,y:-2*TILE,side:'north'},
    {x:6*TILE,y:(MH+2)*TILE,side:'south'}
  ];
  return pts.filter(p=>dist(p.x,p.y,van.x,van.y)>5*TILE);
}
function policePostPoints(){
  const out=[];
  const add=(x,y,role)=>{ if(x>=0&&x<MW&&y>=0&&y<MH&&!solidForGuard(x,y))out.push({x:(x+.5)*TILE,y:(y+.5)*TILE,role}); };
  add(SPEC.F.x,SPEC.F.y-1,'front'); add(SPEC.F.x+1,SPEC.F.y-1,'front');
  add(SPEC.B.x,SPEC.B.y+1,'rear'); add(SPEC.B.x+1,SPEC.B.y+1,'rear');
  if(SPEC.side) add(SPEC.side.x+(SPEC.side.dir>0?-1:1),SPEC.side.y,'side');
  add(MW-2,2,'street'); add(MW-2,MH-3,'parking');
  return out;
}
function policeCanSeeVan(p){
  if(!p||!van)return false; const dx=van.x-p.x,dy=van.y-p.y,d=Math.hypot(dx,dy); if(d>11*TILE)return false;
  return raycast(p.x,p.y,dx/d,dy/d,d)>=d-8;
}
function noteVanSeen(source){
  if(!game||!police||!van)return; police.lastKnownVanPos={x:van.x,y:van.y,vx:Math.cos(van.angle)*van.speed,vy:Math.sin(van.angle)*van.speed}; police.lastVanSeenAt=game.time; police.pursuitTarget='van';
}
function spawnPoliceUnit(pos,role='officer',post=null){
  let sx=clamp(pos.x,1.5*TILE,(MW-1.5)*TILE), sy=clamp(pos.y,1.5*TILE,(MH-1.5)*TILE);
  if(solidForGuard(tX(sx),tX(sy))){const fb=validSearchPoint(tX(sx),tX(sy),4);if(fb){sx=(fb.x+.5)*TILE;sy=(fb.y+.5)*TILE;}}
  const g=makeGuard({name:role==='swat'?'SWAT':'Officer',kind:role==='swat'?'swat':'police',x:sx,y:sy,r:.36*TILE,hp:role==='swat'?3:2,speed:(role==='swat'?2.2:1.9)*TILE,chaseSpeed:(role==='swat'?3.5:3.25)*TILE,facing:Math.PI,skin:role==='swat'?'#15181f':'#44566c'});
  g.policeRole=role; g.containmentPost=post; g.policeStuck=0; g.policeLastX=g.x; g.policeLastY=g.y;
  if(post) goInvestigate(g,post,6,false); else setHunt(g,police.searchOrigin);
  guards.push(g); police.unitAssignments.push(g); if(role==='swat')police.swatUnits.push(g); return g;
}
function validRoadblock(x,y,w,h){
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(w)||!Number.isFinite(h))return false;
  if(dist(x+w/2,y+h/2,van.x,van.y)<3*TILE)return false;
  return true;
}
function addRoadblock(route,strong=false){
  if(game&&game.uw&&game.uw.exit==='top'&&route==='top')return false;
  if(police.blocks.some(b=>b.route===route))return false;
  const top=route==='top', y=(top?1:27.5)*TILE, x=(strong?39:36)*TILE, w=.8*TILE,h=top?2.2*TILE:2.2*TILE;
  if(!validRoadblock(x,y,w,h))return false;
  // Fairness: never hard-block both true escape lanes. Second route becomes a narrow pressure post only.
  const hard=police.blocks.filter(b=>b.hard).length===0;
  police.blocks.push({x,y,w,h,route,hard}); police.roadblocks=police.blocks; police.blockedRoutes.push(route);
  return true;
}
function lockdown() {
  police.phase=2; door.F.closed = true; mmDirty = true;
  for (const e of [...crew, ...guards]) {
    if (e.inVan) continue;
    const tx = tX(e.x), ty = tX(e.y);
    if (ty === SPEC.F.y && (tx === SPEC.F.x || tx === SPEC.F.x + 1)) e.y = e.y < (SPEC.F.y + 0.5) * TILE ? (SPEC.F.y - 0.6) * TILE : (SPEC.F.y + 1.6) * TILE;
    resolve(e, e.kind ? solidForGuard : solidForCrew); if (e.path) e.path = null;
  }
  for (const b of bags) if (!b.carrier && !b.secured && tX(b.y) === SPEC.F.y && (tX(b.x) === SPEC.F.x || tX(b.x) === SPEC.F.x + 1)) { b.y = (SPEC.F.y - 0.6) * TILE; b.vx = b.vy = 0; }
  const posts=policePostPoints(); guards.filter(g=>g.state!=='ko'&&g.kind!=='swat').slice(0,Math.min(2,posts.length)).forEach((g,i)=>goInvestigate(g,posts[i],5,false));
  banner('LOCKDOWN', 'Entrances are tightening. The back route is still open.', 'red'); Sound.sfx.boom(); shake(8); log('Lockdown. Security moved to contain the exits.',3);
}
function policeArrive() {
  police.phase=3; const pf=policeProfile(), arrivals=policeArrivalPoints(); police.arrivalPoints=arrivals.slice(0,pf.arrivals); police.searchOrigin=game.security&&game.security.searchPos?{...game.security.searchPos}:{x:(SPEC.F.x+1)*TILE,y:(SPEC.F.y-1)*TILE};
  const targets=[24,31,34];
  for(let i=0;i<pf.cars;i++){const a=arrivals[i%arrivals.length]||{x:(MW+2)*TILE,y:(i?28.5:1)*TILE};police.cars.push({x:a.x,y:a.y,tx:targets[i%targets.length]*TILE,ty:a.y,angle:Math.PI,r:.6*TILE,moving:true,role:i?'contain':'arrival',lastSeenVan:-99});}
  addRoadblock(Math.abs(van.y-1*TILE)<Math.abs(van.y-28.5*TILE)?'bottom':'top');
  const posts=policePostPoints(); for(let i=0;i<pf.units;i++){const a=arrivals[i%arrivals.length]||{x:(MW+1)*TILE,y:15*TILE};const post=posts[i%Math.max(1,posts.length)]||police.searchOrigin;spawnPoliceUnit({x:a.x,y:a.y},'officer',post);}
  banner('COPS ARE HERE', 'Police are containing the streets. Find the open route.', 'red'); Sound.sfx.boom(); log('Police arrived and started containing the exits.',3);
}
function updatePolice(dt) {
  if(!police||!game)return;
  for (const p of police.cars) {
    if(policeCanSeeVan(p)){noteVanSeen(p);p.lastSeenVan=game.time;}
    if (p.moving) {
      let tx=p.tx,ty=p.ty||p.y;
      if(police.pursuitTarget==='van'&&police.lastKnownVanPos&&game.time-police.lastVanSeenAt<7){const k=police.lastKnownVanPos;tx=k.x+clamp(k.vx||0,-3*TILE,3*TILE)*(hasUpgrade('wheels','escapeArtist')?.28:.45);ty=k.y+clamp(k.vy||0,-3*TILE,3*TILE)*(hasUpgrade('wheels','escapeArtist')?.28:.45);}
      const dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy); if(d<8){p.moving=false;continue;} const sp=5.4*TILE*dt; p.x+=dx/d*Math.min(d,sp);p.y+=dy/d*Math.min(d,sp);p.angle=Math.atan2(dy,dx);
      if(dist(p.x,p.y,van.x,van.y)<p.r+van.r+18){p.moving=false;const a=Math.atan2(p.y-van.y,p.x-van.x);p.x+=Math.cos(a)*.28*TILE;p.y+=Math.sin(a)*.28*TILE;van.x-=Math.cos(a)*.16*TILE;van.y-=Math.sin(a)*.16*TILE;van.speed*=.52;van.impactT=.35;van.steerSlowT=.35;shake(6);}
    } else if((police.pursuitTarget==='van'||police.pursuitTarget==='search')&&police.lastKnownVanPos&&game.time-police.lastVanSeenAt<14&&dist(p.x,p.y,police.lastKnownVanPos.x,police.lastKnownVanPos.y)>3*TILE){p.tx=police.lastKnownVanPos.x;p.ty=police.lastKnownVanPos.y;p.moving=true;}
  }
  // Once visual contact is lost, units search the last-known road area instead of receiving hidden van coordinates.
  if(police.pursuitTarget==='van'&&game.time-police.lastVanSeenAt>(hasUpgrade('wheels','escapeArtist')?6.5:8))police.pursuitTarget='search';
  for(const g of police.unitAssignments){if(!g||g.state==='ko'||g.state==='chase')continue;if(g.containmentPost&&dist(g.x,g.y,g.containmentPost.x,g.containmentPost.y)<.7*TILE){const lk=police.lastKnownVanPos;if(lk&&game.time-police.lastVanSeenAt<10)g.faceTarget=Math.atan2(lk.y-g.y,lk.x-g.x);} if(policeCanSeeVan(g))noteVanSeen(g);}
}
function swatBreach() {
  police.phase=4; const pf=policeProfile(), posts=policePostPoints();
  const breach=[{x:(SPEC.F.x+.5)*TILE,y:(SPEC.F.y-.7)*TILE},{x:(SPEC.B.x+.5)*TILE,y:(SPEC.B.y+1.2)*TILE}];
  if(SPEC.side)breach.push({x:(SPEC.side.x+(SPEC.side.dir>0?-1.2:1.2))*TILE,y:(SPEC.side.y+.5)*TILE});
  const safe=breach.filter(p=>crew.every(c=>c.inVan||dist(c.x,c.y,p.x,p.y)>2.2*TILE)); const src=safe.length?safe:breach;
  for(let i=0;i<pf.swat;i++){const b=src[i%src.length],post=posts[(i+2)%Math.max(1,posts.length)]||police.searchOrigin;const g=spawnPoliceUnit({x:b.x+(i%2)*.45*TILE,y:b.y+(i%3)*.25*TILE},'swat',i===0?post:null); if(i>0)setHunt(g,police.searchOrigin);}
  banner('SWAT BREACH', 'Entry teams are sweeping. The perimeter is tightening.', 'red'); Sound.sfx.boom(); shake(10); log('SWAT breached from multiple access points.',4);
}
function surroundedStage(){
  police.phase=5;police.surrounded=true; const pf=policeProfile();
  // Maximum pressure, not automatic loss: one route may be hard-blocked, the other only watched/narrowed.
  if(police.blocks.length<pf.roadblocks)addRoadblock(police.blocks.some(b=>b.route==='top')?'bottom':'top',true);
  const posts=policePostPoints(); const arrivals=policeArrivalPoints(); for(let i=0;i<Math.min(2,pf.units);i++){const a=arrivals[(i+1)%Math.max(1,arrivals.length)]||{x:(MW+1)*TILE,y:15*TILE};spawnPoliceUnit(a,'swat',posts[(i+4)%Math.max(1,posts.length)]||null);}
  banner('SURROUNDED', 'Maximum containment. One escape line is still open—move!', 'red'); Sound.sfx.boom();shake(12);log('Police tightened the perimeter, but the crew still has an escape line.',5);
}

/* ---------- Prompt 11: lightweight networked security counterplay ---------- */
function securityDistrictK(){return clamp((level.district||0)/7,0,1);}
function localHackWindow(base){return base*(1-.32*securityDistrictK());}
function securityFault(type,obj,severity=1){
  if(!game||game.alarm.level>0||!obj||obj.faultSent)return;
  obj.faultSent=true;
  const inc=makeIncident?makeIncident('SECURITY_FAULT',obj.x||((obj.x1+obj.x2)/2),obj.y||((obj.y1+obj.y2)/2),Math.min(3,severity),Math.min(3,severity),null):null;
  if(inc){ setSecurityAwareness(Math.max(game.security.awareness,severity>=2?1:0),inc); const nearG=guards.filter(g=>g.state!=='ko').sort((a,b)=>dist(a.x,a.y,inc.x,inc.y)-dist(b.x,b.y,inc.x,inc.y))[0]; if(nearG) giveGuardIncident(nearG,inc,inc.confidence,true); }
}
function cameraEffectiveState(c){if(term.S.hacked)return'DISABLED';if(c.destroyed)return'FAULT';if(c.loopUntil>game.time)return'LOOPED';if(!camerasOnline())return'DISABLED';return'ONLINE';}
function sensorEffectiveState(s){if(term.S.hacked)return'DISABLED';if(s.damaged)return'FAULT';if(s.jamUntil>game.time)return'LOOPED';return'ONLINE';}
function droneEffectiveState(d){if(term.S.hacked)return'DISABLED';if(d.damaged)return'FAULT';if(d.hackUntil>game.time)return'LOOPED';return'ONLINE';}
function laserBankState(bank){if(term.S.hacked)return'DISABLED';const ls=lasers.filter(l=>l.bank===bank);if(ls.some(l=>l.damaged))return'FAULT';if(ls.some(l=>l.pauseUntil>game.time))return'LOOPED';return'ONLINE';}
function loopCamera(c,who){c.loopUntil=game.time+localHackWindow(hasUpgrade('pixel','deepLoop')?21:16);c.hackCD=game.time+(hasUpgrade('pixel','deepLoop')?19:24);c.meter=0;c.partialSent=false;Sound.sfx.hacked();popup(c.x,c.y-18,'LOOPED','#4fdcb0',11);}
function smashCamera(c,who){stats.destroyedSecurity=(stats.destroyedSecurity||0)+1;c.destroyed=true;c.meter=0;Sound.sfx.crash();emitNoise({x:c.x,y:c.y,radius:5*TILE,intensity:.75,type:'SMASH',source:who,suspicious:true});popup(c.x,c.y-18,'OFFLINE','#ff6b6b',11);securityFault('CAMERA',c,2);if(game)game.evidenceCacheAt=-99;}
function jamSensor(s,who){s.jamUntil=game.time+localHackWindow(hasUpgrade('pixel','signalJammer')?17:13);s.hackCD=game.time+(hasUpgrade('pixel','signalJammer')?16:21);s.meter=0;Sound.sfx.hacked();popup(s.x,s.y-18,'JAMMED','#4fdcb0',11);}
function freezeDrone(d,who){d.hackUntil=game.time+localHackWindow(hasUpgrade('pixel','signalJammer')?15:11);d.hackCD=game.time+(hasUpgrade('pixel','signalJammer')?15:20);d.meter=0;d.mode='return';Sound.sfx.hacked();popup(d.x,d.y-20,'LOOPED','#4fdcb0',11);}
function pauseLaserBank(l,who){const bank=l.bank||0;for(const q of lasers)if((q.bank||0)===bank)q.pauseUntil=game.time+localHackWindow(hasUpgrade('pixel','signalJammer')?13:9);Sound.sfx.hacked();popup((l.x1+l.x2)/2,(l.y1+l.y2)/2-12,'PAUSED','#4fdcb0',11);}
function securityRestartResync(){
  if(term.S.hacked)return;
  for(const c of cameras)if(!c.destroyed){c.loopUntil=0;c.meter=0;c.phase=rand(0,TAU);}
  for(const s of sensors)if(!s.damaged){s.jamUntil=0;s.meter=0;s.was=false;}
  for(const d of drones)if(!d.damaged){d.hackUntil=0;d.mode='return';d.path=[];d.pi=0;d.meter=0;}
  for(const l of lasers)if(!l.damaged)l.pauseUntil=0;
}
/* ---------- cameras ---------- */
function complicationActive(type) {
  return !!(game && game.complications && game.complications.active.some(r => r.type === type && r.fired && game.time < r.end));
}
function cameraRebootActive() { return complicationActive('camera'); }
function securityRestartActive() { return complicationActive('restart'); }
function camerasOnline() {
  if (!game || game.flickerT > 0) return false;
  if (term.S.hacked) return false;
  const force = cameraRebootActive() || securityRestartActive();
  if (force) return true;
  const op = guards.find(g => g.kind === 'operator');
  return !!op && op.state !== 'ko';
}
function updateCameras(dt) {
  const on = camerasOnline(), alarm = game.alarm.level > 0, reboot = cameraRebootActive() || securityRestartActive();
  for (const cam of cameras) {
    const state=cameraEffectiveState(cam);
    const sweepK = reboot ? 1.18 : 1;
    cam.angle = cam.center + cam.amp * Math.sin(game.time * sweepK * TAU / cam.period + cam.phase);
    if (!on || state!=='ONLINE') { cam.meter = Math.max(0, cam.meter - dt); continue; }
    let seen = null, sd = Infinity;
    for (const c of crew) {
      if (c.inVan || c.cuffed) continue;
      const d = sightDist(cam.x, cam.y, cam.angle, cam.half, cam.range, c.x, c.y);
      if (d >= 0 && d < sd) { seen = c; sd = d; }
    }
    if (seen) {
      if (cam.meter === 0) Sound.sfx.tick();
      cam.meter = Math.min(1, cam.meter + (alarm ? 3 : 0.85 * level.detect * sneakK()) * dt);
      if (cam.meter >= 1) {
        if (!alarm) raiseAlarm(`The ${cam.name} caught ${seen.name}`, seen);
        cam.reportT -= dt;
        if (cam.reportT <= 0) {
          cam.reportT = 2.5;
          for (const g of guards) if (g.state === 'hunt' && g.kind !== 'swat') { g.huntPos = { x: seen.x, y: seen.y }; g.huntT = 0; }
        }
      }
    } else { if(cam.meter>.68&&!cam.partialSent&&game.alarm.level===0){cam.partialSent=true;securityFault('CAMERA_GLIMPSE',cam,1);} cam.meter = Math.max(0, cam.meter - 0.45 * dt); if(cam.meter<.15)cam.partialSent=false; }
  }
}

/* ---------- loot ---------- */
function updateBags(dt) {
  for (const b of bags) {
    if (b.secured || b.carrier) continue;
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > 2) {
      b.spin += dt * sp * 0.04;
      const ox = b.x, oy = b.y;
      b.x += b.vx * dt; if (circleHits(b.x, b.y, b.r, solidForBag)) { b.x = ox; b.vx *= -0.35; }
      b.y += b.vy * dt; if (circleHits(b.x, b.y, b.r, solidForBag)) { b.y = oy; b.vy *= -0.35; }
      const ns = Math.max(0, sp - 16 * TILE * dt), k = ns / sp;
      b.vx *= k; b.vy *= k;
      if (sp > 4 * TILE) {
        for (const g of guards) {
          if (g.state === 'ko' || dist(b.x, b.y, g.x, g.y) > b.r + g.r) continue;
          bonk(b, g, sp); break;
        }
      }
      if (b.thrower) {
        for (const c of crew) {
          if (c === b.thrower || c.carrying || c.cuffed || c.inVan) continue;
          if (dist(b.x, b.y, c.x, c.y) < b.r + c.r + 4) { catchBag(c, b); break; }
        }
      }
    } else {
      if (b.noiseAir) { b.noiseAir=false; emitNoise({x:b.x,y:b.y,radius:(b.special?5:3.8)*TILE,intensity:b.special?.8:.58,type:'BAG_THROW',source:b.thrower,suspicious:true}); }
      b.vx = 0; b.vy = 0;
    }
    if (!b.carrier && !b.secured && Math.abs(van.speed)<1.15*TILE && dist(b.x,b.y,van.x,van.y)<van.r+b.r+10) secureBag(b,b.thrower);
  }
}
function bonk(b, g, sp) {
  const ko = b.type === 'gold' || sp > 9 * TILE;
  b.vx *= -0.3; b.vy *= -0.3;
  Sound.sfx.pow();
  if (ko) koGuard(g, b.thrower || brick, 'bag', b.type);
  else { g.stun = 1.2; popup(g.x, g.y - 22, 'OOF!', '#ffd35c', 14); if (game.alarm.level === 0) g.meter = Math.max(g.meter, 0.6); }
}
function pickUp(c, b) {
  c.carrying = b; b.carrier = c; b.thrower = null; b.vx = 0; b.vy = 0; b.evidenceTouched = true; game.evidenceCacheAt = -99; Sound.sfx.pick();
  if (b.special && game.tgt) {
    Sound.sfx.grab(); game.tgt.moved = true; game.evidenceCacheAt=-99;
    if (!game.tgt.grabbed) { game.tgt.grabbed = true; log(`${c.name} grabbed ${game.tgt.name}.`, 3); popup(c.x, c.y - 26, 'GOT IT', '#ffd35c', 14); }
  }
}
function throwBag(c) {
  const b = c.carrying; if (!b) return;
  c.carrying = null; b.carrier = null; b.thrower = c; b.evidenceTouched = true; game.evidenceCacheAt = -99;
  const sp = (c.role === 'muscle' ? 11 : 7) * TILE * (b.type === 'gold' ? 0.85 : 1);
  const fx_ = Math.cos(c.facing), fy_ = Math.sin(c.facing);
  b.x = c.x + fx_ * (c.r + b.r + 1); b.y = c.y + fy_ * (c.r + b.r + 1);
  if (circleHits(b.x, b.y, b.r, solidForBag)) { b.x = c.x; b.y = c.y; }
  b.vx = fx_ * sp; b.vy = fy_ * sp;
  Sound.sfx.toss(); stats.thrown++; b.noiseAir=true;
}
function catchBag(c, b) {
  const from = b.thrower;
  c.carrying = b; b.carrier = c; b.vx = 0; b.vy = 0; b.thrower = null;
  Sound.sfx.pick(); popup(c.x, c.y - 24, 'NICE CATCH', '#4fdcb0', 12);
  if (!game.caught && from) { game.caught = true; log(`${from.name} tossed a bag to ${c.name}. Nice hands.`, 4); }
}
function secureBag(b) {
  if (!b||b.secured||b._securing) return;
  b._securing=true;
  if(Math.abs(van.speed)>1.15*TILE){b._securing=false;popup(van.x,van.y-28,'SLOW DOWN','#ffb0a0',11);return;}
  if (b.carrier) { b.carrier.carrying = null; b.carrier = null; }
  markRun('first_loot');
  b.secured = true;b.vx=b.vy=0;b.thrower=null; game.lootValue += Math.max(0,+b.value||0);
  if (b.special) { securedTarget(b); return; }
  game.bagsSecured++; replaySplit('firstLoot'); stats.optionalLoot=Math.max(stats.optionalLoot||0,Math.max(0,game.bagsSecured-1));
  Sound.sfx.cash();
  popup(van.x, van.y - 30, '+' + fmtMoney(b.value), '#ffd35c', 18);
  burst(van.x, van.y, 12, ['#6fcf7a', '#ffd35c', '#9be59f'], 150, 7, 4);
  if (game.bagsSecured === 1) { log('First bag in the truck.', 2); if (bags.length > 1 && !game.tgt) toast('Loot is in! Grab more, or drive off the map whenever you like.'); }
  if (!lessonActive() && game.bagsSecured === lootBags().length) banner('THAT\u2019S ALL OF IT', 'Get the crew in the truck and go.', 'gold');
}

/* ---------- crew actions ---------- */
function enterVan(c) { if(Math.abs(van.speed)>(game.alarm.level?1.15:.8)*TILE){popup(c.x,c.y-24,'TOO FAST','#ffb0a0',11);return false;} c.inVan=true;c.grab=0;if(crew.every(q=>q.inVan))replaySplit('crewAboard');Sound.sfx.open();popup(van.x,van.y-24,'IN','#4fdcb0',12);return true; }
function hopOut(c) {
  const ca = Math.cos(van.angle), sa = Math.sin(van.angle);
  const cands = [[-sa, ca, 1.15], [sa, -ca, 1.15], [-ca, -sa, 1.6], [ca, sa, 1.6]];
  for (const [dx, dy, d] of cands) {
    const x = van.x + dx * d * TILE, y = van.y + dy * d * TILE;
    if (x > 0 && x < MW * TILE && !circleHits(x, y, c.r, solidForCrew)) { c.x = x; c.y = y; c.inVan = false; c.facing = Math.atan2(dy, dx); Sound.sfx.open(); return; }
  }
  c.x = van.x; c.y = van.y; c.inVan = false;
}
function freeCrew(m, by) {
  m.cuffed = false; m.grab = 0; m.freeP = 0; Sound.sfx.hacked();
  popup(m.x, m.y - 24, 'FREE!', '#4fdcb0', 14);
  log(`${by.name} freed ${m.name}.`, 3);
}
function cuffCrew(c, byName) {
  if (c.cuffed) return;
  const carried = c.carrying;
  c.cuffed = true; c.grab = 0; c.freeP = 0; stats.cuffed++; if(c.order)crewOrderClear(c);
  if (carried) { carried.carrier = null; carried.vx = 0; carried.vy = 0; carried.evidenceTouched = true; game.evidenceCacheAt = -99; c.carrying = null; emitNoise({x:carried.x,y:carried.y,radius:(carried.special?4:3)*TILE,intensity:carried.special?.7:.45,type:'BAG_DROP',source:c,suspicious:true}); }
  Sound.sfx.cuff(); shake(4);
  popup(c.x, c.y - 24, 'CUFFED!', '#ff4d4d', 16);
  log(`${c.name} got cuffed by ${byName}${carried ? ` while holding ${fmtMoney(carried.value)}` : ''}.`, 5);
  if (roster[game.controlled] === c) game.autoSwitchT = 1.3;
  const other = crew.find(o => o !== c && !o.cuffed);
  toast(other ? `${c.name} got cuffed. Send ${other.name} over to free them.` : `${c.name} got cuffed. Wheels can still make a run for it.`);
}
function updateGrabs(dt) {
  if(lessonActive()&&game.lesson.job<4){for(const c of crew)c.grab=0;return;}
  const alarm = game.alarm.level > 0;
  for (const c of crew) {
    if (c.inVan || c.cuffed) { c.grab = 0; continue; }
    let rate = 0, by = null, n = 0;
    if (alarm) {
      for (const g of guards) {
        if (g.state === 'ko' || g.stun > 0 || (g.state !== 'chase' && g.state !== 'hunt')) continue;
        if (dist(g.x, g.y, c.x, c.y) < g.r + c.r + 5) { n++; by = by || g; }
      }
      if (n) rate += Math.min(2, n) / (c.role === 'muscle' ? 1.4 : 0.55);
    }
    for (const p of police.cars) {
      if (!p.moving && dist(p.x, p.y, c.x, c.y) < 2.2 * TILE) { rate += 1 / (c.role === 'muscle' ? 1.8 : 0.9); by = by || { name: 'the cops' }; }
    }
    if (rate > 0) { c.grab += rate * dt; if (c.grab >= 1) cuffCrew(c, by.name); }
    else c.grab = Math.max(0, c.grab - 1.2 * dt);
  }
}
function punch(c, g) {
  if (c.punchCD > 0) return;
  c.punchCD = 0.45; c.punchFx = 0.15;
  const a = Math.atan2(g.y - c.y, g.x - c.x); c.facing = a;
  g.hp -= 1; c.grab = 0;
  Sound.sfx.pow(); shake(5); emitNoise({x:g.x,y:g.y,radius:4*TILE,intensity:.65,type:'PUNCH',source:c,suspicious:true});
  moveCircle(g, Math.cos(a) * 0.7 * TILE, Math.sin(a) * 0.7 * TILE, solidForGuard);
  if (g.hp <= 0) koGuard(g, c, 'punch');
  else {
    g.stun = 0.75; popup(g.x, g.y - 22, 'BIFF!', '#ffd35c', 14);
    if (game.alarm.level === 0) raiseAlarm(`${cap(g.name)} took a punch and called it in`, c);
  }
}
function openDoor(d, who, how) {
  if (!d.locked) return;
  d.locked = false; d.how = how; mmDirty = true; if(game) game.evidenceCacheAt=-99;
  if (how === 'smashed') {
    d.fall = d.vert ? (d.x > who.x ? 1 : -1) : (d.y > who.y ? 1 : -1);
    Sound.sfx.crash(); shake(10); stats.smashed++;
    popup(d.x, d.y - 8, 'CRASH!', '#ffd35c', 20);
    burst(d.x, d.y, 14, ['#7b8aa6', '#5b6b86', '#c9d2e3'], 170, 4, 4);
    const heard = emitNoise({x:d.x,y:d.y,radius:(hasUpgrade('brick','breachControl')?7.2:9)*TILE,intensity:hasUpgrade('brick','breachControl')?1.05:1.25,type:'SMASH',source:who,suspicious:true});
    log(`${who.name} smashed the ${d.name}. ${heard.length ? 'Everyone heard.' : 'Somehow nobody heard.'}`, 4);
  } else if (how === 'hacked') {
    Sound.sfx.hacked(); popup(d.x, d.y - 8, 'ACCESS GRANTED', '#4fdcb0', 12);
    log(`${who.name} hacked the ${d.name}.`, 1);
  } else if (how === 'card') {
    Sound.sfx.cardOk(); popup(d.x, d.y - 8, 'CARD ACCEPTED', '#8fd3ff', 12);
    log(`${who.name} swiped a keycard at the ${d.name}.`, 1);
  } else { Sound.sfx.open(); popup(d.x, d.y - 8, 'OPEN', '#eaf2ff', 12); }
}
function hackCameras() {
  term.S.hacked = true; term.S.prog = 0; Sound.sfx.hacked();
  popup(term.S.x + 12, term.S.y - 12, 'CAMERAS LOOPED', '#4fdcb0', 12);
  toast(sensors.length || drones.length ? 'Security system down. Cameras, lasers, sensors and drones are all off.' : 'Camera feeds looped. The cameras can\u2019t see you now.');
  for (const d of drones) d.meter = 0;
  log('Pixel looped the camera feeds.', 2);
  if ((level.cardLv || 0) >= 2 && !game.cards.security) { game.cards.security = true; Sound.sfx.cardOk(); popup(term.S.x + 12, term.S.y - 28, 'SECURITY CARD CLONED', '#8fd3ff', 11); }
}
function startCrack() {
  replaySplit('objectiveStarted'); game.vault.state = 'running'; term.H.hold = 0; Sound.sfx.hacked();
  toast(level.early?'Opening the vault…':'Vault crack started. It runs by itself, but it may jam.');
  log('Pixel started cracking the vault.', 2);
}
function fixJam() { game.vault.state = 'running'; term.H.hold = 0; Sound.sfx.hacked(); popup(term.H.x, term.H.y + 16, 'REBOOTED', '#4fdcb0', 12); }
function updateVault(dt) {
  const v = game.vault;
  if (v.state !== 'running') return;
  v.prog += dt / game.vaultTime;
  if (v.jamIdx < v.jams.length && v.prog >= v.jams[v.jamIdx]) {
    v.state = 'jammed'; v.jamIdx++;
    Sound.sfx.jam(); popup(term.H.x, term.H.y + 16, 'JAMMED', '#ff4d4d', 14);
    toast('The vault crack jammed. Pixel has to reboot it at the panel.');
    log('The vault crack jammed. Of course it did.', 2);
  } else if (v.prog >= 1) {
    v.prog = 1; v.state = 'open'; door.V.open = true; mmDirty = true; game.evidenceCacheAt=-99;
    Sound.sfx.boom(); Sound.sfx.win(); shake(6);
    banner('VAULT OPEN', 'Get the bags into the ice cream truck.', 'gold');
    log('The vault swung open.', 3);
  }
}
function makeNoise(x, y, radiusTiles) { // legacy bridge for older actions
  return emitNoise({x,y,radius:radiusTiles*TILE,intensity:.9,type:'SMASH',suspicious:true});
}
function honk() {
  van.honkCD = HORN_CD[gl('horn')]; van.honkFx = 0.6;
  Sound.sfx.honk(); popup(van.x, van.y - 30, 'HONK!', '#ff7aa8', 16);
  const rapid=game.time-van.hornLast<4; van.hornSpam=rapid?Math.min(4,van.hornSpam+1):Math.max(0,van.hornSpam-1); van.hornLast=game.time;
  const lured=emitNoise({x:van.x,y:van.y,radius:HORN_R[gl('horn')]*TILE,intensity:.9+van.hornSpam*.08,type:'HORN',source:van,suspicious:false,repeatPenalty:2.5+van.hornSpam*1.5});
  if (lured.length) log(`Wheels honked and ${lured[0].name} heard the truck.`, 5);
}

/* ---------- context action ---------- */
function nearestGuard(e, rangeTiles, pred) {
  let best = null, bd = rangeTiles * TILE;
  for (const g of guards) { if (!pred(g)) continue; const d = dist(e.x, e.y, g.x, g.y); if (d < bd) { bd = d; best = g; } }
  return best;
}
function getAction(e) {
  const taught=tutorialAction(e);if(taught)return taught;
  if (e === van) return van.honkCD > 0 ? { label: 'HONK', disabled: true } : { label: 'HONK', kind: 'press', run: honk };
  if (e.cuffed) return { label: 'CUFFED', disabled: true };
  if (e.inVan) return { label: 'HOP OUT', kind: 'press', run: () => hopOut(e) };
  if (game.radioFakes > 0) {
    const rg = nearestGuard(e, 1.45, x => x.call && x.call.rung);
    if (rg) return { label: 'ANSWER', kind: 'hold', dur: 1.2, get: () => (rg.call ? rg.call.ans : 0), set: v => { if (rg.call) rg.call.ans = v; }, done: () => answerRadio(rg, e), target: rg };
  }
  const isP = e.role === 'hacker', isB = e.role === 'muscle';
  const near = (x, y, r) => dist(e.x, e.y, x, y) < (r + (lessonActive()?.22:0)) * TILE;
  if (e.carrying) {
    if (near(van.x,van.y,game.alarm.level?2.05:1.8)) return {label:Math.abs(van.speed)<1.15*TILE?'LOAD':'SLOW VAN',kind:'press',disabled:Math.abs(van.speed)>=1.15*TILE,run:()=>secureBag(e.carrying),target:van};
    if (e.carrying.special) return { label: 'DROP', kind: 'press', run: () => dropCarried(e) };
    return { label: 'THROW', kind: 'press', run: () => throwBag(e) };
  }
  if (isB) {
    const g = nearestGuard(e, 1.25, x => x.state !== 'ko');
    if (g) return { label: 'PUNCH', kind: 'press', run: () => punch(e, g), target: g, disabled: e.punchCD > 0 };
  }
  const mate = crew.find(o => o !== e && o.cuffed && near(o.x, o.y, 1.4));
  if (mate) return { label: 'FREE', kind: 'hold', dur: isB ? 1.4 * gloveK() : 1.4, get: () => mate.freeP, set: v => { mate.freeP = v; }, done: () => freeCrew(mate, e), target: mate };
  const kc = nearestGuard(e, 1.3, x => x.state === 'ko' && !!x.card);
  if (kc) return { label: 'TAKE CARD', kind: 'press', run: () => takeCard(kc.card, e, kc), target: kc };
  const cpk = cardPicks.find(p => !p.taken && near(p.x, p.y, 1.1));
  if (cpk) return { label: 'TAKE CARD', kind: 'press', run: () => { cpk.taken = true; takeCard(cpk.kind, e); }, target: cpk };
  const ko = nearestGuard(e, 1.3, x => x.state === 'ko' && !x.tied);
  if (ko) return { label: 'TIE UP', kind: 'hold', dur: isB ? 1.0 * gloveK() * (hasUpgrade('brick','cleanTakedown')?.78:1) : 1.8, get: () => ko.tieP, set: v => { ko.tieP = v; }, done: () => tieGuard(ko, e), target: ko };
  for (const d of lockDoors()) {
    if (!d.locked || !near(d.x, d.y, d.w > 1 ? 1.75 : 1.35)) continue;
    if (d.inside(e)) return { label: 'OPEN', kind: 'press', run: () => openDoor(d, e, 'opened'), target: d };
    if (d.card && game.cards[d.card]) return { label: 'OPEN', kind: 'press', run: () => openDoor(d, e, 'card'), target: d, card: true };
    if (isP) return { label: 'HACK', kind: 'hold', dur: d.hackDur * hackK() * pixelLocalK(), get: () => d.hack, set: v => { d.hack = v; }, done: () => openDoor(d, e, 'hacked'), target: d };
    if (d.steel) return { label: 'LOCKED', disabled: true, target: d, why: 'steel', card: d.card };
    return { label: d.force ? 'FORCE' : 'SMASH', kind: 'hold', dur: d.smashDur * gloveK() * brickForceK(), get: () => d.smash, set: v => { d.smash = v; }, done: () => openDoor(d, e, 'smashed'), target: d };
  }
  // Prompt 11 local security-device actions. Explicit interaction only.
  if(!term.S.hacked){
    let cam=null,cd=1.15*TILE;for(const q of cameras){const d=dist(e.x,e.y,q.x,q.y);if(d<cd&&!q.destroyed){cd=d;cam=q;}}
    if(cam){if(isP)return cam.hackCD>game.time?{label:'COOLDOWN',disabled:true,target:cam}:{label:'LOOP CAM',kind:'hold',dur:1.7*hackK()*pixelLocalK(),get:()=>cam.localProg||0,set:v=>cam.localProg=v,done:()=>{cam.localProg=0;loopCamera(cam,e)},target:cam};if(isB)return{label:'DISABLE CAM',kind:'hold',dur:1.15*gloveK()*brickForceK(),get:()=>cam.breakProg||0,set:v=>cam.breakProg=v,done:()=>{cam.breakProg=0;smashCamera(cam,e)},target:cam};}
    let sen=null,sd=1.1*TILE;for(const q of sensors){const d=dist(e.x,e.y,q.x,q.y);if(d<sd&&!q.damaged){sd=d;sen=q;}}
    if(sen&&isP)return sen.hackCD>game.time?{label:'COOLDOWN',disabled:true,target:sen}:{label:'JAM SENSOR',kind:'hold',dur:1.5*hackK()*pixelLocalK(),get:()=>sen.localProg||0,set:v=>sen.localProg=v,done:()=>{sen.localProg=0;jamSensor(sen,e)},target:sen};
    let dr=null,dd=1.2*TILE;for(const q of drones){const d=dist(e.x,e.y,q.x,q.y);if(d<dd&&!q.damaged){dd=d;dr=q;}}
    if(dr&&isP)return dr.hackCD>game.time?{label:'COOLDOWN',disabled:true,target:dr}:{label:'FREEZE DRONE',kind:'hold',dur:1.8*hackK()*pixelLocalK(),get:()=>dr.localProg||0,set:v=>dr.localProg=v,done:()=>{dr.localProg=0;freezeDrone(dr,e)},target:dr};
    let las=null,ld=1.05*TILE;for(const q of lasers){const x=(q.x1+q.x2)/2,y=(q.y1+q.y2)/2,d=dist(e.x,e.y,x,y);if(d<ld&&!q.damaged){ld=d;las=q;}}
    if(las&&isP)return{label:'PAUSE LASER',kind:'hold',dur:1.4*hackK()*pixelLocalK(),get:()=>las.localProg||0,set:v=>las.localProg=v,done:()=>{las.localProg=0;pauseLaserBank(las,e)},target:las};
  }
  if (!term.S.hacked && near(term.S.x, term.S.y, 1.35)) {
    if (isP) return { label: 'HACK', kind: 'hold', dur: 3.5 * hackK() * pixelMasterK(), get: () => term.S.prog, set: v => { term.S.prog = v; }, done: hackCameras, target: term.S };
    return { label: 'PIXEL ONLY', disabled: true, target: term.S };
  }
  if (near(term.H.x, term.H.y, 1.35)) {
    const vs = game.vault.state;
    if (isP && vs === 'running' && near(term.H.x, term.H.y, 1.35) && !missionFlow().overclockUsed) return {label:'OVERCLOCK',kind:'hold',dur:1.5*hackK()*pixelLocalK(),get:()=>term.H.over||0,set:v=>term.H.over=v,done:()=>{term.H.over=0;vaultOverclock(e)},target:term.H};
    if (vs === 'locked' || vs === 'jammed') {
      if (level.mission === 'multi' && vs === 'locked' && !game.cards.vault) return { label: 'VAULT CARD', disabled: true, target: term.H, why: 'vault' };
      if (isP) return { label: vs === 'locked' ? 'CRACK' : 'REBOOT', kind: 'hold', dur: 1.5 * hackK(), get: () => term.H.hold, set: v => { term.H.hold = v; }, done: vs === 'locked' ? startCrack : fixJam, target: term.H };
      return { label: 'PIXEL ONLY', disabled: true, target: term.H };
    }
  }
  if (game.tgt) { const ta = targetAction(e, game.tgt, isP, near); if (ta) return ta; }
  let bag = null, bd = (lessonActive()?1.35:1)*TILE;
  for (const b of bags) {
    if (b.secured || b.carrier || Math.hypot(b.vx, b.vy) > 3 * TILE) continue;
    const d = dist(e.x, e.y, b.x, b.y); if (d < bd) { bd = d; bag = b; }
  }
  const prize = game.tgt && game.tgt.bag;
  if (prize && !prize.secured && !prize.carrier && dist(e.x, e.y, prize.x, prize.y) < TILE) bag = prize;
  if (bag) return { label: 'GRAB', kind: 'press', run: () => pickUp(e, bag), target: bag };
  if (near(van.x,van.y,game.alarm.level?2.1:1.8)) return {label:Math.abs(van.speed)<(game.alarm.level?1.15:.8)*TILE?'GET IN':'TOO FAST',kind:'press',disabled:Math.abs(van.speed)>=(game.alarm.level?1.15:.8)*TILE,run:()=>enterVan(e),target:van};
  return { label: 'ACT', disabled: true };
}
function handleAction(ent, dt, pin) {
  const act = getAction(ent);
  if (pin === PIN[0]) game.currentAction = act;
  pin.action = act;
  if (act.disabled) { if (act.why && pin.pressed()) deniedFeedback(ent, act); return; }
  if (act.kind === 'press') { if (pin.pressed()) {act.run();markRun('first_action',{action:act.label});} return; }
  if (act.kind === 'hold' && pin.held()) {
    markRun('first_action',{action:act.label});
    actionNoiseTick(act,ent,dt);
    const p = act.get() + dt / act.dur;
    if (p >= 1) { act.set(0); act.done(); }
    else {
      act.set(p);
      game.tickT -= dt;
      if (game.tickT <= 0) { game.tickT = 0.14; (act.tick === 'data' ? Sound.sfx.dataTick : Sound.sfx.tick)(); }
    }
  }
}

/* ---------- dynamic mission complications ---------- */
const COMP_NAMES={shift:'SECURITY SHIFT CHANGE',check:'STAFF CHECK',camera:'CAMERA NETWORK REBOOT',lock:'SECURE DOOR CYCLING',staff:'STAFF MOVEMENT',visitor:'DELIVERY ARRIVING',flicker:'POWER FLICKER',restart:'SECURITY SYSTEM RESTART',radio:'RADIO CHECK WAVE',relocate:'TARGET MOVED',patrol:'EXTRA PATROL',break:'LUCKY BREAK',drill:'SECURITY DRILL',getaway:'PARKING CHECK'};
const COMP_BY_DIST=[
 ['staff','visitor','break','shift'], ['staff','visitor','check','shift'], ['staff','check','shift','patrol'], ['staff','check','lock','shift'],
 ['shift','radio','lock','check','patrol'], ['camera','restart','staff','check','shift'], ['camera','check','staff','restart','relocate'], ['shift','radio','lock','restart','drill','patrol','getaway']
];
function makeComplicationState(L){
 const d=L.district||0, max=d<2?1:d<5?2:3, seed=((L.seed||1)^(Date.now()&0x7fffffff))>>>0;
 return {seed,max,active:[],done:{},nextAt:22+((seed%1700)/100),tick:0,count:0,lastTrigger:'',warning:null};
}
function compRand(){ let c=game.complications; c.seed=(Math.imul(c.seed,1664525)+1013904223)>>>0; return c.seed/4294967296; }
function compPick(a){return a[Math.floor(compRand()*a.length)];}
function compMissionPool(){
 let p=(COMP_BY_DIST[level.district]||COMP_BY_DIST[0]).slice(), m=level.mission;
 if(m==='vault'||m==='multi')p.push('check','lock','shift');
 if(m==='deposit')p.push('staff','visitor','check');
 if(m==='diamond')p.push('camera','staff','relocate');
 if(m==='data')p.push('camera','restart','staff','relocate');
 if(m==='sabotage')p.push('check','restart','staff');
 if(m==='package')p.push('visitor','relocate','staff');
 return p;
}
function compSafe(type){
 if(!game||game.mode!=='play'||game.alarm.level>0)return false;
 if(game.security&&game.security.awareness>=2 && ['break','drill','visitor','staff'].includes(type))return false;
 if(type==='camera' && (!cameras.length||term.S.hacked))return false;
 if(type==='restart' && (term.S.hacked || !(cameras.length||sensors.length||drones.length)))return false;
 if(type==='radio' && !level.radio)return false;
 if(type==='lock' && ![door.K,door.B,door.Q,door.E].some(d=>d&&!d.locked&&d.how!=='smashed'))return false;
 if(type==='relocate'){
   const t=game.tgt; if(!t||t.state!=='locked'||t.moved||t.prog>0||t.prog2>0||t.bag&&t.bag.carrier)return false;
   if(!['case','server','crate'].includes(t.kind))return false;
 }
 if(type==='getaway' && !(game.tgt ? ['done','secured'].includes(game.tgt.state) : game.lootValue>0))return false;
 return true;
}
function compAnnounce(type,sub){banner(COMP_NAMES[type]||'PLANS CHANGED',sub||'The plan just changed.','orange'); log(`${COMP_NAMES[type]||type}.`,2);}
function compGuardEntry(name='relief guard'){
 const pts=[[4.5,25.5],[34.5,20.5],[5.5,2.5]], p=compPick(pts), g=makeGuard({name,kind:'guard',x:p[0]*TILE,y:p[1]*TILE,speed:level.speed*TILE,chaseSpeed:3.1*level.chase*TILE,wps:SPEC.inspectRoute||SPEC.managerRoute,skin:'#d9a47a'});
 g.tempComp=true; g.tempUntil=game.time+rand(18,30); guards.push(g); return g;
}
function compRelocateTarget(){
 const t=game.tgt, z=zoneOf(tX(t.x),tX(t.y)), candidates=[];
 for(let y=2;y<MH-2;y++)for(let x=2;x<MW-2;x++)if(zoneOf(x,y)===z&&civilOpen(x,y)){const px=(x+.5)*TILE,py=(y+.5)*TILE,d=dist(px,py,t.x,t.y);if(d>2*TILE&&d<8*TILE)candidates.push([px,py]);}
 if(!candidates.length)return false; const q=compPick(candidates), dx=q[0]-t.x,dy=q[1]-t.y; t.x=q[0];t.y=q[1];t.ax+=dx;t.ay+=dy;t.moved=true;
 if(t.bag&&!t.bag.carrier&&!t.bag.secured){t.bag.x+=dx;t.bag.y+=dy;} game.evidenceCacheAt=-99; return true;
}
function startComplication(type){
 if(!compSafe(type))return false; const c=game.complications, rec={type,start:game.time,end:game.time+rand(8,18),data:null};
 if(type==='shift'){ const live=guards.filter(g=>g.state!=='ko'&&!g.tempComp); if(live.length){const g=compPick(live);g.wp=(g.wp+1+(compRand()>.5?1:0))%(g.wps?g.wps.length:1);g.path=null;} if(level.district>=3||compRand()>.55)compGuardEntry('relief guard'); compAnnounce(type,'Patrol assignments are changing.'); }
 else if(type==='check'){ const live=guards.filter(g=>g.state!=='ko'&&g.state!=='chase'); if(!live.length)return false; const g=compPick(live), q=compPick([SPOT.coffee,{x:term.S.x,y:term.S.y},{x:term.H.x,y:term.H.y}]); goInvestigate(g,q,rand(8,14),false); compAnnounce(type,'Security is checking a restricted route.'); }
 else if(type==='camera'){ rec.warnUntil=game.time+(level.district<5?5:3); rec.end=rec.warnUntil+10; rec.data={camera:true}; compAnnounce(type,`Cameras rebooting in ${Math.ceil(rec.warnUntil-game.time)} sec.`); }
 else if(type==='lock'){ const ds=[door.K,door.B,door.Q,door.E].filter(d=>d&&!d.locked&&d.how!=='smashed'); if(!ds.length)return false; const d=compPick(ds); d.locked=true; rec.data={door:d}; rec.end=game.time+10; compAnnounce(type,'A secure door automatically relocked.'); }
 else if(type==='staff'){ const cands=civilians.filter(x=>!x.gone&&!x.panic); if(!cands.length)return false; const cv=compPick(cands); cv.pauseT=0; cv.route=[pickCivilPoint(cv.role),pickCivilPoint(cv.role)];cv.ri=0;cv.path=null; compAnnounce(type,'An employee is making an unscheduled round.'); }
 else if(type==='visitor'){ const p=pickCivilPoint('customer'); const cv=makeCivilian('customer',p.x,p.y);cv.tempComp=true;cv.tempUntil=game.time+18;civilians.push(cv);compAnnounce(type,'A visitor just entered the lobby.'); }
 else if(type==='flicker'){game.flickerT=Math.max(game.flickerT,6);rec.end=game.time+6;compAnnounce(type,'Security electronics flicker for a moment.');}
 else if(type==='restart'){rec.warnUntil=game.time+(level.district<6?5:3);rec.end=rec.warnUntil+8;rec.data={restart:true};compAnnounce(type,'Security systems are restarting.');}
 else if(type==='radio'){
   const pool=guards.filter(g=>g.kind!=='manager'&&g.kind!=='swat'&&g.state!=='chase'); if(!pool.length)return false;
   const ko=pool.filter(g=>g.state==='ko'), g=compPick(ko.length&&compRand()<0.7?ko:pool);
   popup(g.x,g.y-28,'RADIO CHECK','#8fe3ff',12); Sound.sfx.radio();
   if(g.state==='ko'){
     if(!g.call) g.call={t:0,delay:2.2,dur:level.radioT,ans:0,rung:false,ringT:0};
     else if(!g.call.rung) g.call.t=Math.max(g.call.t,g.call.delay-0.35);
     compAnnounce(type,`Dispatch is making an extra check on ${cap(g.name)}.`);
   } else {
     popup(g.x,g.y-42,'ALL CLEAR','#4fdcb0',11);
     compAnnounce(type,`${cap(g.name)} acknowledged dispatch.`);
   }
 }
 else if(type==='relocate'){if(!compRelocateTarget())return false;compAnnounce(type,'Staff moved the objective to a backup position.');}
 else if(type==='patrol'){compGuardEntry('extra patrol');compAnnounce(type,'An extra patrol is passing through.');}
 else if(type==='break'){const live=guards.filter(g=>g.state!=='ko'&&g.state!=='chase'&&!g.post);if(!live.length)return false;const g=compPick(live);g.coffee=true;goInvestigate(g,{x:SPOT.coffee.x,y:SPOT.coffee.y},18,false);compAnnounce(type,`${cap(g.name)} stepped away from the post.`);}
 else if(type==='drill'){const live=guards.filter(g=>g.state!=='ko'&&g.state!=='chase').slice(0,3);for(const g of live){const q=compPick([{x:term.S.x,y:term.S.y},{x:term.H.x,y:term.H.y},SPOT.coffee]);goInvestigate(g,q,10,false);}rec.end=game.time+10;compAnnounce(type,'Guards are moving to temporary checkpoints.');}
 else if(type==='getaway'){const live=guards.filter(g=>g.state!=='ko'&&g.state!=='chase');if(!live.length)return false;goInvestigate(compPick(live),{x:van.x,y:van.y},10,false);compAnnounce(type,'A patrol is checking the parking area.');}
 c.active.push(rec);c.done[type]=(c.done[type]||0)+1;c.count++;return true;
}
function updateComplications(dt){
 if(level.early)return;
 const c=game.complications;if(!c)return;c.tick-=dt;
 for(let i=c.active.length-1;i>=0;i--){const r=c.active[i]; if(game.alarm.level>0){c.active.splice(i,1);continue;} if(r.warnUntil&&game.time>=r.warnUntil&&!r.fired){
     r.fired=true;
     if(r.type==='camera'&&!term.S.hacked){
       r.data.forceCamera=true;
       for(const cam of cameras){cam.phase=rand(0,TAU);cam.meter=Math.min(cam.meter,.25);}
       toast('Camera network rebooted — sweep rate temporarily increased.',2.4);
     }
     if(r.type==='restart'&&!term.S.hacked){
       r.data.restart=true;
       for(const s of sensors){s.phase=game.time;s.meter=0;s.was=false;}
       securityRestartResync(); for(const d of drones){d.path=[];d.pi=0;d.pause=.35;d.meter=Math.min(d.meter,.2);}
       for(const cam of cameras){cam.phase=rand(0,TAU);cam.meter=Math.min(cam.meter,.2);}
       toast('Security systems restarted — automated patrols re-synced.',2.4);
     }
   }
   if(game.time>=r.end)c.active.splice(i,1);
 }
 for(let i=guards.length-1;i>=0;i--){const g=guards[i];if(g.tempComp&&game.time>g.tempUntil&&g.state!=='chase'&&game.alarm.level===0)guards.splice(i,1);}
 for(let i=civilians.length-1;i>=0;i--){const v=civilians[i];if(v.tempComp&&game.time>v.tempUntil&&!v.panic)civilians.splice(i,1);}
 if(c.tick>0||c.count>=c.max||game.time<c.nextAt||game.alarm.level>0)return;c.tick=.75;
 const pool=compMissionPool().filter(t=>compSafe(t)&&(c.done[t]||0)<1); if(!pool.length){c.nextAt+=10;return;}
 const type=compPick(pool); if(startComplication(type))c.nextAt=game.time+rand(level.district<3?35:25,level.district<5?60:48); else c.nextAt=game.time+8;
}
function updateEvents(){ updateComplications(.016); }
function triggerEvent(type){ return startComplication(type); }
/* ---------- laser tripwires ---------- */
function laserPhase(l) { const cyc = l.on + l.off; return ((game.time + l.phase) % cyc + cyc) % cyc; }
function laserOn(l) { return laserBankState(l.bank||0)==='ONLINE' && laserPhase(l) < l.on; }
function laserWarn(l) { return laserBankState(l.bank||0)==='ONLINE' && laserPhase(l) >= l.on + l.off - 0.45; }
function segDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy;
  const t = L2 ? clamp(((px - x1) * dx + (py - y1) * dy) / L2, 0, 1) : 0;
  return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
}
function updateLasers() {
  if (!lasers.length || game.alarm.level > 0) return;
  for (const l of lasers) {
    if (!laserOn(l)) continue;
    for (const c of crew) {
      if (c.inVan || c.cuffed) continue;
      if (segDist(c.x, c.y, l.x1, l.y1, l.x2, l.y2) < c.r * 0.8) {
        popup(c.x, c.y - 24, 'ZAP!', '#ff4d4d', 18); shake(6);
        raiseAlarm(`${c.name} walked into a laser`, c); return;
      }
    }
  }
}

/* ---------- motion sensors: freeze while the ring is red ---------- */
function sensorsLive() { return !!game && !term.S.hacked && game.alarm.level === 0; }
function sensorPhase(s) { const cyc = s.on + s.off; return ((game.time + s.phase) % cyc + cyc) % cyc; }
function sensorScan(s) { return sensorsLive() && sensorEffectiveState(s)==='ONLINE' && sensorPhase(s) >= s.off; }
function sensorWarn(s) { const p = sensorPhase(s); return sensorsLive() && p >= s.off - 0.7 && p < s.off; }
function updateSensors(dt) {
  for (const s of sensors) {
    const scan = sensorScan(s);
    if (scan && !s.was && crew.some(c => !c.inVan && dist(c.x, c.y, s.x, s.y) < 6 * TILE)) Sound.sfx.scan();
    s.was = scan;
    let mover = null;
    if (scan) for (const c of crew) { if (!c.inVan && !c.cuffed && c.moving && dist(c.x, c.y, s.x, s.y) < s.r + c.r * 0.4) { mover = c; break; } }
    if (!mover) { if(s.meter>.42&&s.meter<1&&!s.edgeSent){s.edgeSent=true;securityFault('SENSOR_EDGE',s,1);} s.meter = Math.max(0, s.meter - 2 * dt); if(s.meter<.08)s.edgeSent=false; continue; }
    s.meter += 3.4 * dt;
    if (s.meter >= 1) {
      s.meter = 0; popup(mover.x, mover.y - 24, 'MOTION!', '#ff4d4d', 16); shake(6);
      raiseAlarm(`${mover.name} moved while a motion sensor was scanning`, mover); return;
    }
  }
}

/* ---------- security drones: a spotlight on a patrol loop ---------- */
function dronesLive() { return !!game && !term.S.hacked; }
function solidForDrone(x, y) {
  const c = tileAt(x, y);
  if (c === null || c === '#' || c === 'S' || c === 'H' || c === 'x' || c === 'P' || c === '%' || c === 'u') return true;
  switch (c) { case 'K': return door.K.locked; case 'B': return door.B.locked; case 'V': return !door.V.open; case 'F': return door.F.closed; case 'Q': return !!door.Q && door.Q.locked; case 'E': case 'L': return !!door.E && door.E.locked; default: return false; }
}
function updateDrones(dt) {
  const live = dronesLive(), alarm = game.alarm.level > 0;
  for (const d of drones) {
    const dstate=droneEffectiveState(d), dlive=live&&dstate==='ONLINE';
    d.spin += dt * (dlive ? 32 : 3);
    d.alt = clamp(d.alt + (dlive ? 1.5 : -1.2) * dt, 0, 1);
    if (!dlive) { d.meter = Math.max(0, d.meter - dt); continue; }
    if (d.pause > 0) { d.pause -= dt; d.facing += dt * 1.2; }
    else if (d.pi >= d.path.length) {
      d.wp = (d.wp + 1) % d.wps.length; const w = d.wps[d.wp];
      d.path = findPath(tX(d.x), tX(d.y), w[0], w[1], solidForDrone) || []; d.pi = 0; d.pause = 0.9;
    } else {
      const p = d.path[d.pi], dx = p.x - d.x, dy = p.y - d.y, dd = Math.hypot(dx, dy);
      if (dd < 4) d.pi++;
      else { const st = Math.min(dd, (alarm ? 2.6 : 1.75) * TILE * dt); d.x += dx / dd * st; d.y += dy / dd * st; d.facing = turnTo(d.facing, Math.atan2(dy, dx), 5 * dt); }
    }
    d.sx = d.x + Math.cos(d.facing) * 0.6 * TILE; d.sy = d.y + Math.sin(d.facing) * 0.6 * TILE;
    let seen = null;
    for (const c of crew) {
      if (c.inVan || c.cuffed || dist(c.x, c.y, d.sx, d.sy) > d.R + c.r * 0.5) continue;
      const lx = c.x - d.x, ly = c.y - d.y, ll = Math.hypot(lx, ly);
      if (ll > 2 && raycast(d.x, d.y, lx / ll, ly / ll, ll) < ll - 1) continue;
      seen = c; break;
    }
    if (!seen) { if(d.meter>.5&&d.meter<1&&!d.investigatePos){d.investigatePos={x:d.sx,y:d.sy};d.investigateUntil=game.time+5;d.mode='investigate';securityFault('DRONE_GLIMPSE',d,1);} d.meter = Math.max(0, d.meter - 0.5 * dt); if(d.investigateUntil&&game.time>d.investigateUntil){d.investigatePos=null;d.mode='return';} continue; }
    if (d.meter === 0) Sound.sfx.tick();
    d.meter = Math.min(1, d.meter + (alarm ? 3 : 1.2 * level.detect * sneakK()) * dt);
    if (d.meter < 1) continue;
    if (!alarm) raiseAlarm(`A security drone spotted ${seen.name}`, seen);
    d.reportT -= dt;
    if (d.reportT <= 0) { d.reportT = 2.5; for (const g of guards) if (g.state === 'hunt' && g.kind !== 'swat') { g.huntPos = { x: seen.x, y: seen.y }; g.huntT = 0; } }
  }
}

/* ==========================================================================
   ACCESS / KEYCARDS
   ========================================================================== */
const CARD_COL = { staff: '#7fb2ff', security: '#ff6b6b', vault: '#ffd35c' };
function lockDoors() { const a = [door.K, door.B]; if (door.Q) a.push(door.Q); if (door.E) a.push(door.E); return a; }
function takeCard(kind, who, g) {
  if (g) g.card = null;
  const had = game.cards[kind]; game.cards[kind] = true; mmDirty = true;
  Sound.sfx.cardOk(); popup(who.x, who.y - 26, `${kind.toUpperCase()} CARD`, CARD_COL[kind], 13);
  if (!had) {
    log(`${who.name} lifted the ${kind} keycard${g ? ` off ${g.name}` : ''}.`, 2);
    toast(kind === 'vault' ? 'Vault card! The vault panel will take it now.' : `Got the ${kind} card. ${kind === 'staff' ? 'Staff and back doors' : 'The security and service doors'} open quietly now.`, 3);
  }
}
function deniedFeedback(e, act) {
  Sound.sfx.cardNo();
  const msg = act.why === 'vault' ? 'The vault panel needs the vault card first.' : act.why === 'pixel' ? 'Only Pixel can do this one.'
    : act.why === 'steel' ? `Too solid for ${e.name}. Bring Pixel${act.card ? ` or a ${act.card} keycard` : ''}.` : 'Can\u2019t do that here.';
  toast(msg, 2.4);
}

/* ==========================================================================
   SPECIAL TARGETS: carried, downloaded or sabotaged, one shared code path
   ========================================================================== */
const lootBags = () => bags.filter(b => !b.special);
function spawnTargetBag(x, y) {
  const t = game.tgt, heavy = t.kind === 'crate' && (t.heavy || level.district>=4);
  if(t.bag&&!t.bag._invalid)return t.bag;
  const b = { id:`target-${game.runId}`, type: 'target', special: true, heavy, value: t.value, x, y, vx: 0, vy: 0, z: 0, vz: 0, r: (heavy ? 0.42 : 0.26) * TILE, carrier: null, secured: false, thrower: null, spin: 0, evidenceTouched: false };
  bags.push(b); t.bag = b; return b;
}
function dropCarried(c) {
  const b = c.carrying; if (!b) return;
  c.carrying = null; b.carrier = null; b.evidenceTouched = true; game.evidenceCacheAt = -99; b.x = c.x + Math.cos(c.facing) * 10; b.y = c.y + Math.sin(c.facing) * 10;
  resolve(b, solidForBag); Sound.sfx.toss();
}
/* Prompt 15: lightweight staged mission-archetype depth. */
function missionFlow(){ return game.missionFlow||(game.missionFlow={stage:0,identified:false,wrongBox:false,trace:0,transfer:0,transferOn:false,tamperUntil:0,sabotageUntil:0,optional:null,overclockUsed:false,packageKnown:false}); }
function archetypeIncident(x,y,sev,label){
  if(typeof spreadSecurityIncident==='function') spreadSecurityIncident({x,y,severity:sev||1,type:label||'MISSION_ACTIVITY'},null);
  else if(game.security){game.security.awareness=Math.max(game.security.awareness,sev>1?2:1);game.security.searchPos={x,y};}
}
function identifyDeposit(e){const f=missionFlow();f.identified=true;Sound.sfx.hacked();popup(game.tgt.x,game.tgt.y-28,'BOX '+game.tgt.box,'#8fe3ff',12);toast(`Ledger checked. Box ${game.tgt.box} is the target.`);log(`${e.name} identified the correct deposit box.`,2);}
function startDataTransfer(e){replaySplit('objectiveStarted');const f=missionFlow();if(f.transferOn)return;f.transferOn=true;f.stage=1;Sound.sfx.hacked();popup(game.tgt.x,game.tgt.y-24,'TRANSFER STARTED','#4fdcb0',12);toast('Data transfer running. Network pressure will build if you stay too long.');log(`${e.name} started the data transfer.`,2);}
function finishDataTransfer(){replaySplit('objectiveDone');const t=game.tgt,f=missionFlow();if(t.state!=='locked')return;t.state='done';f.transferOn=false;f.transfer=1;t.prog=0;game.lootValue+=t.value;Sound.sfx.dataDone();banner('FILES COPIED','Regroup and get to Wheels.','gold');popup(t.x,t.y-24,'TRANSFER COMPLETE','#4fdcb0',13);}
function updateMissionFlow(dt){
 const f=missionFlow(),t=game.tgt;if(!t)return;
 if(level.mission==='data'&&f.transferOn&&t.state==='locked'){
   const paused=securityRestartActive&&securityRestartActive();
   if(!paused) f.transfer=Math.min(1,f.transfer+dt/(10+level.district*.8));
   const traceK=hasUpgrade('pixel','networkMaster')?.72:1;f.trace=Math.min(1,f.trace+dt*.018*(1+level.district*.06)*traceK);
   if(f.trace>.42&&!f.traceWarn){f.traceWarn=true;toast('TRACE rising. Security is noticing the transfer.');archetypeIncident(t.x,t.y,1,'DATA_TRACE');}
   if(f.trace>.78&&!f.traceHigh){f.traceHigh=true;archetypeIncident(t.x,t.y,2,'DATA_TRACE');toast('TRACE HIGH — finish the transfer or leave the network.');}
   if(f.trace>=1&&game.alarm.level===0)raiseAlarm('The data transfer was traced',pixel);
   if(f.transfer>=1)finishDataTransfer();
 }
 if(level.mission==='diamond'&&f.tamperUntil&&game.time>=f.tamperUntil&&t.state==='locked'){f.tamperUntil=0;archetypeIncident(t.x,t.y,2,'DISPLAY_TAMPER');if(game.alarm.level===0)raiseAlarm('The display tamper timer expired',t);}
 if(level.mission==='sabotage'&&f.sabotageUntil&&game.time>=f.sabotageUntil){f.sabotageUntil=0;archetypeIncident(t.x,t.y,2,'SABOTAGE_FAULT');toast('The sabotage fault has been discovered. Time to leave.');}
}
function vaultOverclock(e){const f=missionFlow(),v=game.vault;if(f.overclockUsed||v.state!=='running')return;f.overclockUsed=true;v.prog=Math.min(.96,v.prog+.18);if(v.jamIdx<v.jams.length&&Math.random()<.38)v.jams[v.jamIdx]=Math.min(v.jams[v.jamIdx],v.prog+.025);Sound.sfx.hacked();popup(term.H.x,term.H.y+18,'OVERCLOCK','#ffd35c',12);toast('Vault overclocked. Faster crack, higher jam risk.');}
function targetAction(e, t, isP, near) {
  if (t.state === 'secured') return null;
  const close = near(t.ax, t.ay, 1.3) || near(t.x, t.y, 1.5);
  if (!close) return null;
  const hold = (label, dur, key, done, extra) => Object.assign({ label, kind: 'hold', dur, get: () => t[key], set: v => { t[key] = v; }, done, target: t }, extra || {});
  if (t.kind === 'case' && t.state === 'locked') {
    if (term.S.hacked) return hold('OPEN CASE', 1.0, 'prog', () => openTarget(e, 'quiet'));
    if (isP) return hold('BYPASS DISPLAY', 3.2 * hackK()*pixelLocalK(), 'prog', () => openTarget(e, 'hacked'));
    return hold('SMASH DISPLAY', 0.6 * gloveK()*brickForceK(), 'prog2', () => openTarget(e, 'smashed'));
  }
  if (t.kind === 'box' && t.state === 'locked' && door.V.open) {
    const f=missionFlow();
    if(level.mission==='deposit'&&!f.identified&&isP)return hold('CHECK LEDGER',1.7*hackK()*pixelLocalK(),'prog3',()=>{t.prog3=0;identifyDeposit(e)});
    if(level.mission==='deposit'&&!f.identified&&!isP)return {label:'IDENTIFY BOX',disabled:true,target:t,why:'pixel'};
    if (isP) return hold('UNLOCK BOX', 2.4 * hackK()*pixelLocalK(), 'prog', () => openTarget(e, 'hacked'));
    return hold('PRY', 1.0 * gloveK()*brickForceK(), 'prog2', () => openTarget(e, 'pried'));
  }
  if (t.kind === 'server') {
    if (t.state === 'locked') return isP ? (missionFlow().transferOn?{label:'TRANSFER RUNNING',disabled:true,target:t}:hold('START TRANSFER', 2.2 * hackK()*pixelLocalK(), 'prog', () => {t.prog=0;startDataTransfer(e)}, { tick: 'data' })) : { label: 'PIXEL ONLY', disabled: true, target: t, why: 'pixel' };
    if (t.state === 'done' && !t.extra && isP) return hold('EXTRA FILES', 5 * hackK(), 'prog3', () => extraFiles(e), { tick: 'data' });
  }
  if (t.kind === 'sab' && t.state === 'locked') {
    const m = SAB[t.mode] || SAB.records;
    if (m.any) return hold(m.any, m.anyDur, 'prog', () => finishTarget(e, 'quiet'));
    if (isP) return hold(m.pixel, m.pDur * hackK(), 'prog', () => finishTarget(e, 'quiet'));
    return hold(m.brick, m.bDur * gloveK(), 'prog2', () => finishTarget(e, 'loud'));
  }
  return null;
}
function openTarget(e, how) {
  const t = game.tgt; if (t.state !== 'locked') return;
  t.state = 'free'; t.prog = t.prog2 = 0; if(t.kind==='case')t.displayState=(how==='smashed'?'BROKEN':'BYPASSED'); game.evidenceCacheAt=-99;
  if (how === 'smashed' || how === 'pried') {
    stats.smashed++; Sound.sfx.crash(); shake(how === 'smashed' ? 8 : 4);
    burst(t.x, t.y, how === 'smashed' ? 16 : 8, how === 'smashed' ? ['#cfefff', '#9fdcff', '#ffffff'] : ['#8a93a3', '#c9d2e3'], 160, 3, 3);
    emitNoise({x:t.x,y:t.y,radius:(how==='smashed'?9:6)*TILE,intensity:how==='smashed'?1.3:.7,type:how==='smashed'?'GLASS_BREAK':'SMASH',source:e,suspicious:true});
    popup(t.x, t.y - 22, how === 'smashed' ? 'SMASH!' : 'CREAK!', '#ffd35c', 16);
    t.broken = how === 'smashed';
    if (how === 'smashed' && !term.S.hacked && game.alarm.level === 0) { const f=missionFlow(); f.tamperUntil=game.time+3.5; archetypeIncident(t.x,t.y,2,'DISPLAY_BREAK'); }
    else log(`${e.name} ${how === 'smashed' ? 'smashed the display case' : `pried open box ${t.box}`}.`, 3);
  } else {
    Sound.sfx.hacked(); popup(t.x, t.y - 22, t.kind === 'case' ? 'CASE OPEN' : 'BOX OPEN', '#4fdcb0', 12);
    log(`${e.name} opened ${t.kind === 'case' ? 'the display case' : `box ${t.box}`} without a sound.`, 2);
  }
  spawnTargetBag(t.ax, t.ay);
  toast(`Grab ${t.name}!`, 2.4);
}
function finishTarget(e, how) {
  replaySplit('objectiveDone'); const t = game.tgt; if (t.state !== 'locked') return;
  t.state = 'done'; t.prog = t.prog2 = 0; game.evidenceCacheAt=-99; game.lootValue += t.value; if(t.kind==='sab'){const f=missionFlow();f.sabotageUntil=game.time+(how==='loud'?3:10);f.stage=2;}
  if (how === 'loud') { Sound.sfx.crash(); shake(8); makeNoise(t.x, t.y, 9); burst(t.x, t.y, 14, ['#ffd35c', '#ff9a3c', '#c9d2e3'], 170, 4, 4); }
  else (t.kind === 'server' ? Sound.sfx.dataDone : Sound.sfx.hacked)();
  popup(t.x, t.y - 24, t.kind === 'server' ? 'FILES COPIED' : 'DONE', '#4fdcb0', 14);
  log(t.kind === 'server' ? `${e.name} copied ${t.name}.` : `${e.name} took care of ${t.name}${how === 'loud' ? ', loudly' : ''}.`, 3);
  banner(t.kind === 'server' ? 'FILES COPIED' : 'JOB DONE', 'Now get everyone back to the truck.', 'gold');
}
function extraFiles(e) {
  const t = game.tgt; t.extra = Math.round(t.value * 0.3 / 5000) * 5000; t.prog3 = 0; game.lootValue += t.extra;
  Sound.sfx.dataDone(); popup(t.x, t.y - 24, '+' + fmtMoney(t.extra), '#ffd35c', 14); log(`${e.name} grabbed some extra files on the way out.`, 1);
}
function securedTarget(b) {
  replaySplit('firstLoot'); const t = game.tgt; t.state = 'secured'; t.bag = b; game.evidenceCacheAt=-99;
  Sound.sfx.cash(); Sound.sfx.grab();
  popup(van.x, van.y - 30, '+' + fmtMoney(b.value), '#ffd35c', 20);
  burst(van.x, van.y, 18, ['#ffd35c', '#8fe3ff', '#ffffff'], 170, 7, 5);
  banner('GOT IT', `${cap(t.name)} is in the truck. Now drive off the map.`, 'gold');
  log(`${cap(t.name)} made it into the truck.`, 3);
}

/* ==========================================================================
   MISSION OBJECTIVES: a small state machine for the non-vault jobs
   ========================================================================== */
function entryDoors() {
  const a = [{ d: door.K, spot: SPOT.K, thru: SPOT.throughK }, { d: door.B, spot: SPOT.B, thru: SPOT.throughB }];
  if (door.E && SPOT.E) a.push({ d: door.E, spot: SPOT.E, thru: SPOT.throughE });
  return a;
}
function breakIn(o, who) {
  const list = entryDoors(), open = list.find(r => !r.d.locked);
  o.who = who;
  if (open) { o.target = { x: open.thru.x, y: open.thru.y }; o.text = `Get ${who ? who.name : 'the crew'} through the open ${open.d.name}`; return o; }
  const me = who || roster[game.controlled], pos = me === van || me.inVan ? van : me;
  const best = list.reduce((a, r) => (dist(pos.x, pos.y, r.spot.x, r.spot.y) < dist(pos.x, pos.y, a.spot.x, a.spot.y) ? r : a), list[0]);
  o.target = best.spot; o.alts = list.map(r => r.spot);
  o.text = who === pixel ? 'Pixel: walk to a door and hold HACK' : 'Pick a way in';
  const names = ['the staff door behind the counter', 'the back door in the alley'];
  if (door.E) names.push(door.E.w > 1 ? 'the loading shutter on the side' : 'the service door on the side');
  o.sub = `${cap(names.slice(0, -1).join(', '))} or ${names[names.length - 1]}.${door.K.card ? ' A keycard opens them quietly.' : ''}`;
  return o;
}
function specialObjective() {
  const t = game.tgt, v = game.vault, ctrl = roster[game.controlled], mt = level.mission;
  const o = { step: 0, who: null, text: '', sub: '', target: null, alts: [], mark: null };
  const mf=missionFlow();
  if (t.state === 'done' || t.state === 'secured') {
    const allIn = crew.every(c => c.inVan || c.cuffed);
    o.step = (t.kind === 'server' || t.kind === 'sab') && !allIn ? 2 : 3;
    if (ctrl !== van && !ctrl.inVan) { o.text = allIn ? 'Get into the truck' : (o.step === 2 ? 'Regroup at the truck' : 'Everyone into the truck'); o.target = { x: van.x, y: van.y }; o.mark = 'EXTRACTION'; }
    else { o.who = van; o.text = allIn ? 'Wheels: drive off the map at the arrows' : 'Load the crew, then drive off the map'; o.target = exitPoint(); o.mark = 'EXIT'; }
    if (t.kind === 'server' && !t.extra && t.state === 'done') o.sub = 'Optional: Pixel can grab extra files at the server first.';
    else if (door.V.open && lootBags().some(b => !b.secured)) o.sub = 'Optional: grab bags from the vault on the way out.';
    return radioOverride(o);
  }
  if (mt === 'multi' && !game.cards.vault) {
    const chief = guards.find(g => g.card === 'vault'), spare = cardPicks.find(p => p.kind === 'vault' && !p.taken);
    o.text = 'Get the vault card';
    o.sub = chief ? `${cap(chief.name)} carries it. Knock them out and TAKE CARD${spare ? ', or find the spare in the security office' : ''}.` : 'The spare is in a drawer in the security office.';
    const pts = []; if (chief) pts.push({ x: chief.x, y: chief.y }); if (spare) pts.push({ x: spare.x, y: spare.y });
    o.target = pts[0] || null; o.alts = pts; o.mark = 'CARD';
    return radioOverride(o);
  }
  if (!game.inside) { breakIn(o, t.kind === 'server' || t.kind === 'case' ? pixel : null); o.step = 0; return radioOverride(o); }
  if(mt==='deposit'&&door.V.open&&t.state==='locked'&&!mf.identified){o.step=1;o.who=pixel;o.text='Find the deposit ledger';o.sub=`Identify the correct box before opening it.`;o.target={x:t.ax,y:t.ay};o.mark='LEDGER';return radioOverride(o);}
  if(mt==='data'&&t.state==='locked'){o.step=1;o.who=pixel;o.target={x:t.ax,y:t.ay};o.mark='DATA';if(!mf.transferOn){o.text='Pixel: start the data transfer';o.sub='Once started, it runs in the background.';}else{o.text=`Download ${Math.floor(mf.transfer*100)}%`;o.sub=`TRACE ${Math.floor(mf.trace*100)}% — keep security under control.`;}return radioOverride(o);}
  if(mt==='sabotage'&&t.state==='done'&&mf.sabotageUntil){o.step=2;o.text='Sabotage armed — leave';o.sub='The fault is delayed. Use the window before security understands it.';o.target={x:van.x,y:van.y};o.mark='EXTRACTION';return radioOverride(o);}

  const carry = () => {
    const b = t.bag; o.step = 2;
    if (b && b.carrier) { o.who = b.carrier; o.text = `Get ${t.name} to the truck`; o.sub = b.heavy ? 'HEAVY PACKAGE — Brick carries it best. Park Wheels close to the loading route.' : 'Press LOAD next to the truck.'; o.target = { x: van.x, y: van.y }; o.mark = 'EXTRACTION'; }
    else if (b) { o.text = `Grab ${t.name}`; o.sub = b.heavy ? 'It\u2019s heavy. Brick carries it fastest.' : 'Anyone can carry it.'; o.target = { x: b.x, y: b.y }; o.mark = 'TARGET'; }
  };
  if (t.kind === 'box') {
    if (v.state !== 'open') {
      o.step = 1; o.who = pixel;
      if (v.state === 'locked') { o.text = 'Pixel: hold CRACK at the vault panel'; o.target = PANEL_SPOT; }
      else if (v.state === 'running') { o.text = `Vault cracking: ${Math.floor(v.prog * 100)}%`; o.sub = 'It opens by itself. Keep Pixel out of sight.'; }
      else { o.text = 'Jammed! Pixel: hold REBOOT at the panel'; o.target = PANEL_SPOT; }
    } else if (t.state === 'locked') { o.step = 2; o.text = `Open box ${t.box}`; o.sub = `Pixel unlocks it quietly. Brick pries it open, but it\u2019s noisy.`; o.target = { x: t.ax, y: t.ay }; o.mark = 'TARGET'; }
    else carry();
  } else if (t.kind === 'case') {
    if (t.state === 'locked') {
      o.step = 1; o.target = { x: t.ax, y: t.ay }; o.mark = 'TARGET';
      if (term.S.hacked) { o.text = `Open the case: ${t.name}`; o.sub = 'The case alarm is down. Anyone can open it quietly.'; }
      else { o.who = pixel; o.text = 'Pixel: hack the display case'; o.sub = 'Or Brick smashes the glass: fast, loud, and it trips the case alarm.'; }
    } else carry();
  } else if (t.kind === 'crate') {
    if (!t.moved) { o.step = 1; o.text = `Find ${t.name} in storage`; o.sub = 'It\u2019s heavy. Brick carries it fastest.'; o.target = t.bag ? { x: t.bag.x, y: t.bag.y } : { x: t.x, y: t.y }; o.mark = 'TARGET'; }
    else carry();
  } else if (t.kind === 'server') {
    o.step = 1; o.who = pixel; o.text = 'Pixel: hold DOWNLOAD at the server'; o.target = { x: t.ax, y: t.ay }; o.mark = 'TARGET';
    o.sub = t.prog > 0 ? `${Math.floor(t.prog * 100)}% copied. Progress is kept if you stop.` : 'Only Pixel can do it. Brick keeps the guards busy.';
  } else if (t.kind === 'sab') {
    const m = SAB[t.mode] || SAB.records;
    o.step = 1; o.text = m.goal; o.sub = t.prog > 0 ? `${Math.floor(t.prog * 100)}% done. ${m.sub}` : m.sub; o.target = { x: t.ax, y: t.ay }; o.mark = 'TARGET';
  }
  return radioOverride(o);
}
function specialHint() {
  const o = game.objective || objectiveInfo(), t = game.tgt;
  let who = o.who || (t.kind === 'crate' ? brick : pixel);
  if (who.cuffed || who.inVan) who = crew.find(c => !c.cuffed && !c.inVan) || van;
  let text = `${o.text}. ${o.sub || ''}`.trim();
  if (t.kind === 'case' && t.state === 'locked' && !term.S.hacked) text += ' Hacking the security terminal first means anyone can open the case without an alarm.';
  if (door.Q && door.Q.locked && (t.kind === 'sab' || (level.mission === 'multi' && !game.cards.vault))) text += ` The security office is locked: a security card, Pixel\u2019s HACK or Brick\u2019s SMASH gets you in.`;
  if (level.mission === 'multi' && !game.cards.vault) text += ' Brick can knock the chief out, then anyone presses TAKE CARD.';
  return { who, text, from: who === van ? van : who, to: o.target, van: who === van };
}

/* ==========================================================================
   OPTIONAL CHALLENGES
   ========================================================================== */
const CHAL = {
  noalarm: { name: 'No alarm', ic: 'siren', text: 'Get away without tripping the alarm.', live: () => (game.alarm.level ? 'fail' : 'on') },
  noko: { name: 'Hands off', ic: 'burst', text: 'No knockouts. Leave every guard standing.', live: () => (stats.ko ? 'fail' : 'on') },
  nocuff: { name: 'Nobody cuffed', ic: 'cuffs', text: 'Nobody on the crew gets cuffed.', live: () => (stats.cuffed ? 'fail' : 'on') },
  quiet: { name: 'No smashing', ic: 'door', text: 'Don\u2019t smash doors, glass or boxes.', live: () => (stats.smashed ? 'fail' : 'on') },
  camson: { name: 'Cameras stay on', ic: 'eye', text: 'Don\u2019t hack the security terminal.', live: () => (term.S.hacked ? 'fail' : 'on') },
  nohint: { name: 'No hints', ic: 'bulb', text: 'Finish without using a hint.', live: () => (game.hintsUsed ? 'fail' : 'on') },
  lobby: { name: 'Skip the lobby', ic: 'lock', text: 'Nobody sets foot in the lobby.', live: () => (game.lobby ? 'fail' : 'on') },
  sweep: { name: 'Clean sweep', ic: 'bag', text: 'Get every bag into the truck.', needDone: true, live: () => (lootBags().every(b => b.secured) ? 'done' : 'on') },
  fast: { name: 'Speed run', ic: 'truck', text: 'Drive off within {par}.', live: () => (game.time > game.par ? 'fail' : 'on') },
  crew: { name: 'All aboard', ic: 'follow', text: 'The whole crew escapes in the truck.', end: () => crew.every(c => c.inVan), live: () => 'on' },
};
const chalBonus = () => 20000 + 5000 * Math.min(7, level.district || 0);
const chalText = id => CHAL[id].text.replace('{par}', fmtTime(game && game.par ? game.par : 180));
function updateChallenges() {
  for (const c of game.chal) {
    if (c.st === 'fail') continue;
    const s = CHAL[c.id].live();
    if (s === c.st) continue;
    if (s === 'fail') { c.st = 'fail'; Sound.sfx.chalFail(); toast(`Challenge missed: ${CHAL[c.id].name}. The job still counts.`, 2.6); log(`Challenge missed: ${CHAL[c.id].name}.`, 1); }
    else if (s === 'done') { c.st = 'done'; Sound.sfx.chalDone(); toast(`Challenge done: ${CHAL[c.id].name}!`, 2.4); }
  }
}

/* ==========================================================================
   CREW COMMANDS: come here, wait here, follow me, move the truck
   ========================================================================== */
function crewOrderClear(c, feedback){
  if(!c)return;
  if(c.order&&c.order.reserveKey&&game&&game.crewReservations) delete game.crewReservations[c.order.reserveKey];
  c.order=null; c.aiActP=0; c.aiStuck=0; c.aiLastX=c.x; c.aiLastY=c.y;
  if(feedback) popup(c.x,c.y-24,feedback,'#ffb0a0',11);
}
function crewOrderKey(target){
  if(!target)return null;
  if(!target._crewOrderKey) target._crewOrderKey='ct'+Math.random().toString(36).slice(2,8);
  return target._crewOrderKey;
}
function reserveCrewTarget(c,target){
  const k=crewOrderKey(target); if(!k)return true;
  const owner=game.crewReservations[k]; if(owner&&owner!==c.name)return false;
  game.crewReservations[k]=c.name; return k;
}
function aiHumanControlled(c){
  if(!game||!c)return false;
  if(roster[game.controlled]===c)return true;
  return game.coop.some(i=>roster[i]===c);
}
function issueCrewOrder(c,type,opt={}){
  if(!c||c===van||c.cuffed||c.inVan||aiHumanControlled(c))return false;
  crewOrderClear(c);
  const target=opt.target||null, rk=target?reserveCrewTarget(c,target):null;
  if(target&&!rk){ popup(c.x,c.y-24,'BUSY','#ffb0a0',11); return false; }
  c.order={type,x:opt.x??(target?target.x:c.x),y:opt.y??(target?target.y:c.y),target,after:opt.after||'HOLD',path:null,pi:0,repath:0,stuckCheck:1.2,lastX:c.x,lastY:c.y,retries:0,reserveKey:rk,explicit:true};
  c.fpath=null; popup(c.x,c.y-24,type==="INTERACT"?(c.role==='hacker'?'HACK':'FORCE'):type,'#ffd35c',11); return true;
}
function crewOrderArrive(c,o){
  if(o.type==='MOVE'){ crewOrderClear(c); c.holdPos={x:c.x,y:c.y}; popup(c.x,c.y-24,'HOLD','#ffd35c',10); return; }
  if(o.type==='GETAWAY'){if(dist(c.x,c.y,van.x,van.y)<(game.alarm.level?2.1:1.9)*TILE){if(enterVan(c))crewOrderClear(c);}return;}
  if(o.type==='DELIVER'&&c.carrying&&dist(c.x,c.y,van.x,van.y)<1.9*TILE){if(Math.abs(van.speed)<1.15*TILE){secureBag(c.carrying);if(!c.carrying){crewOrderClear(c);c.holdPos={x:c.x,y:c.y};}}return;}
  if(o.type==='LOOT'&&o.target&&!o.target.secured&&!o.target.carrier&&dist(c.x,c.y,o.target.x,o.target.y)<1.1*TILE){ pickUp(c,o.target); const deliver=o.after==='DELIVER'; crewOrderClear(c); if(deliver)issueCrewOrder(c,'DELIVER',{x:van.x,y:van.y,target:van}); else c.holdPos={x:c.x,y:c.y}; return; }
  if(o.type==='INTERACT'){
    const act=getAction(c);
    if(!act||act.disabled||act.target!==o.target){ crewOrderClear(c,'BLOCKED'); return; }
    if(act.kind==='press'){ act.run(); crewOrderClear(c); c.holdPos={x:c.x,y:c.y}; return; }
    if(act.kind==='hold'){
      const p=act.get()+1/Math.max(.01,act.dur)*0.05; // advanced by update below using dt scale marker
      act.set(Math.min(1,p));
      if(p>=1){act.set(0);act.done();crewOrderClear(c);c.holdPos={x:c.x,y:c.y};}
    }
  }
}
function crewGo(c, dt) {
  const o=c.order; if(!o)return;
  if(c.cuffed||c.inVan||aiHumanControlled(c)){crewOrderClear(c);return;}
  if(o.target){ if(o.type==='LOOT'&& (o.target.secured||(o.target.carrier&&o.target.carrier!==c))){crewOrderClear(c,'BUSY');return;} o.x=o.target===van?van.x:o.target.x; o.y=o.target===van?van.y:o.target.y; }
  const reach=(o.type==='INTERACT'?1.15:o.type==='DELIVER'||o.type==='GETAWAY'?1.65:.72)*TILE;
  if(dist(c.x,c.y,o.x,o.y)<reach){
    if(o.type==='INTERACT'){
      const act=getAction(c); if(!act||act.disabled||act.target!==o.target){crewOrderClear(c,'BLOCKED');return;}
      if(act.kind==='press'){act.run();crewOrderClear(c);c.holdPos={x:c.x,y:c.y};return;}
      const p=act.get()+dt/act.dur; if(p>=1){act.set(0);act.done();crewOrderClear(c);c.holdPos={x:c.x,y:c.y};} else {act.set(p); actionNoiseTick(act,c,dt);}
      return;
    }
    crewOrderArrive(c,o); return;
  }
  o.repath-=dt; o.stuckCheck-=dt;
  if(!o.path||o.repath<=0){o.repath=1.1;o.path=findPath(tX(c.x),tX(c.y),tX(o.x),tX(o.y),solidForCrew);o.pi=0;if(!o.path){if(++o.retries>1)crewOrderClear(c,'BLOCKED');return;}}
  if(o.stuckCheck<=0){o.stuckCheck=1.2; if(dist(c.x,c.y,o.lastX,o.lastY)<.18*TILE){o.path=null;if(++o.retries>2){crewOrderClear(c,'BLOCKED');return;}} else o.retries=0;o.lastX=c.x;o.lastY=c.y;}
  if(o.pi>=o.path.length){o.path=null;return;}
  const p=o.path[o.pi],dx=p.x-c.x,dy=p.y-c.y,d=Math.hypot(dx,dy);if(d<5){o.pi++;return;}
  // Do not knowingly walk directly through a visible calm guard.
  if(game.alarm.level===0){const danger=guards.some(g=>g.state!=='ko'&&dist(c.x,c.y,g.x,g.y)<1.25*TILE&&raycast(c.x,c.y,(g.x-c.x)/Math.max(1,dist(c.x,c.y,g.x,g.y)),(g.y-c.y)/Math.max(1,dist(c.x,c.y,g.x,g.y)),dist(c.x,c.y,g.x,g.y))>=dist(c.x,c.y,g.x,g.y)-5);if(danger)return;}
  const step=Math.min(d,c.speed*carryMult(c)*(game.alarm.level?1.02:.92)*dt);moveCircle(c,dx/d*step,dy/d*step,solidForCrew);c.facing=turnTo(c.facing,Math.atan2(dy,dx),12*dt);c.moving=true;c.walkT+=step/TILE;
}
function commandCandidate(){
  const ctrl=roster[game.controlled];
  const free=crew.filter(c=>c!==ctrl&&!c.cuffed&&!c.inVan&&!aiHumanControlled(c));
  if(!free.length)return null;
  // Prefer the specialist that can perform the controlled character's nearby contextual target.
  const act=getAction(ctrl);
  if(act&&act.target){
    const pix=free.find(c=>c.role==='hacker'), br=free.find(c=>c.role==='muscle');
    if(/HACK|CRACK|REBOOT|DOWNLOAD|DISABLE|OPEN CASE|UNLOCK/.test(String(act.label)))return pix||free[0];
    if(/SMASH|FORCE|PRY/.test(String(act.label)))return br||free[0];
  }
  return free[0];
}
function orderContextInteract(){
  if(game.mode!=='play'||game.intro)return; const ctrl=roster[game.controlled], act=getAction(ctrl), c=commandCandidate(); closeOrders();
  if(!c||!act||act.disabled||!act.target)return toast('Stand by a door, terminal, target or loot first.',2);
  if(act.label==='GRAB'){ if(issueCrewOrder(c,'LOOT',{target:act.target,after:'HOLD'}))toast(`${c.name}: pick up that loot.`,1.8); return; }
  // Re-evaluate suitability at destination; explicit order is what permits loud Brick action.
  if(issueCrewOrder(c,'INTERACT',{target:act.target}))toast(`${c.name}: handle that ${String(act.label).toLowerCase()} task.`,2);
}
function orderDeliver(){
  closeOrders(); const c=crew.find(x=>x.carrying&&!x.cuffed&&!x.inVan&&!aiHumanControlled(x));
  if(!c)return toast('No AI crew member is carrying loot.',1.8); issueCrewOrder(c,'DELIVER',{target:van}); toast(`${c.name}: bring it to Wheels.`,1.8);
}
function orderRegroup(){
  if(game.mode!=='play')return; closeOrders(); const lead=roster[game.controlled]; game.follow=true;
  for(const c of crew){if(c!==lead&&!aiHumanControlled(c)&&!c.cuffed&&!c.inVan){crewOrderClear(c);c.holdPos=null;c.fpath=null;}}
  Sound.sfx.click(); toast('REGROUP — available crew are following.',1.8);
}
function orderMoveMode(){
  if(game.mode!=='play'||game.intro)return; const c=commandCandidate(); closeOrders(); if(!c)return toast('No AI crew member is free.',1.8);
  game.commandMode='MOVE';game.commandActor=c;toast(`MOVE ${c.name}: tap/click a destination.`,2.2);
}
function freeCrewFor(lead) { return crew.filter((c, i) => c !== lead && takenBy(i) === -1 && !c.cuffed && !c.inVan); }
function orderCome() {
  if (game.mode !== 'play' || game.intro) return;
  const lead = roster[game.controlled], at = lead === van || lead.inVan ? van : lead, who = freeCrewFor(lead);
  closeOrders();
  if (!who.length) { toast('Nobody is free to send.', 1.8); return; }
  game.follow = false;
  for (const c of who) { c.holdPos=null; issueCrewOrder(c,'MOVE',{x:at.x,y:at.y}); c.fpath=null; }
  Sound.sfx.click(); popup(at.x, at.y - 30, 'OVER HERE', '#ffd35c', 12);
  toast(`${who.map(c => c.name).join(' and ')} ${who.length > 1 ? 'are' : 'is'} on the way.`, 2);
}
function orderWait() {
  if (game.mode !== 'play' || game.intro) return;
  game.follow = false; for (const c of crew){ if(!aiHumanControlled(c)){crewOrderClear(c);c.holdPos={x:c.x,y:c.y};} }
  closeOrders(); Sound.sfx.click(); toast('The crew holds position.', 1.8);
}
function parkSpots() {
  const P = SPEC.park || {}, T = TILE, out = [];
  if (P.front) out.push({ id: 'front', name: 'front street', x: P.front.x * T, y: P.front.y * T });
  if (P.alley) out.push({ id: 'alley', name: 'back alley', x: P.alley.x * T, y: P.alley.y * T });
  if (P.side) out.push({ id: 'side', name: SPEC.side && SPEC.side.h === 2 ? 'loading bay' : 'side lot', x: P.side.x * T, y: P.side.y * T });
  return out;
}
function orderPark() {
  if (game.mode !== 'play' || game.intro) return;
  closeOrders();
  if (game.controlled === 2 || takenBy(2) >= 0) { toast('Someone is already driving. Park wherever you like.', 2); return; }
  const spots = parkSpots();
  const cur = van.auto ? spots.findIndex(p => p.id === van.auto.spot.id) : spots.reduce((bi, p, i) => (dist(van.x, van.y, p.x, p.y) < dist(van.x, van.y, spots[bi].x, spots[bi].y) ? i : bi), 0);
  const next = spots[(cur + 1) % spots.length];
  van.auto = { spot: next, path: null, pi: 0, t: 0, stuckT: 0, lx: van.x, ly: van.y };
  Sound.sfx.click(); toast(`Wheels is heading to the ${next.name}.`, 2.2);
}
function vanAutoInput(dt) {
  const a = van.auto; if (!a) return null;
  const sp = a.spot, dd = dist(van.x, van.y, sp.x, sp.y);
  if (dd < 0.9 * TILE) { van.auto = null; toast(`Wheels parked in the ${sp.name}.`, 2); return null; }
  a.t -= dt; a.stuckT += dt;
  if (a.stuckT > 2.5) {
    if (dist(van.x, van.y, a.lx, a.ly) < 0.4 * TILE) { van.auto = null; toast('Wheels is stuck. Take the wheel yourself.', 2.4); return null; }
    a.stuckT = 0; a.lx = van.x; a.ly = van.y;
  }
  if (!a.path || a.t <= 0) { a.t = 1.2; a.path = findPath(tX(van.x), tX(van.y), tX(sp.x), tX(sp.y), solidForVan) || []; a.pi = 0; }
  while (a.pi < a.path.length && dist(van.x, van.y, a.path[a.pi].x, a.path[a.pi].y) < 1.2 * TILE) a.pi++;
  const g = a.pi < a.path.length ? a.path[Math.min(a.path.length - 1, a.pi + 1)] : sp;
  const dx = g.x - van.x, dy = g.y - van.y, m = Math.hypot(dx, dy) || 1, k = dd < 3 * TILE ? 0.38 : 0.62;
  return { x: dx / m * k, y: dy / m * k };
}
let ordersT = 0;
function toggleOrders(force) {
  const open = force !== undefined ? force : ui.orders.hidden;
  if(open&&!lessonAllows('orders'))return;
  if (open && game.mode !== 'play') return;
  ui.orders.hidden = !open;
  if (open) { const sp = parkSpots(), cur = sp.reduce((bi, p, i) => (dist(van.x, van.y, p.x, p.y) < dist(van.x, van.y, sp[bi].x, sp[bi].y) ? i : bi), 0); ui.ordPark.textContent = `Truck to ${sp[(cur + 1) % sp.length].name}`; ui.ordFollow.textContent = game.follow ? 'Stop following' : 'Follow me'; clearTimeout(ordersT); ordersT = setTimeout(() => toggleOrders(false), 5000); }
}
function closeOrders() { if (!ui.orders.hidden) toggleOrders(false); }

/* ==========================================================================
   PLANNING: the chosen way in sets where the crew and truck start
   ========================================================================== */
const approachFor = Object.assign({},store.get('hc_routes',{})||{});
function approachList() {
  const a = [{ id: 'front', name: 'Front', note: 'Shortest walk to the staff door, but the lobby has cameras and witnesses.' },
    { id: 'back', name: 'Back alley', note: 'Quiet alley, straight into storage. A guard often patrols back there.' }];
  if (SPEC.side) a.push(SPEC.side.h === 2 ? { id: 'side', name: 'Loading bay', note: 'Park right by the shutter. Pixel hacks it quietly, Brick forces it loudly.' }
    : { id: 'side', name: 'Service door', note: 'Straight into the staff area. Steel door: Pixel or a keycard only.' });
  return a;
}
function applyApproach(a) {
  const T = TILE, S = SPEC; let pts = null, vp = null;
  if(game&&game.replay){game.replay.run.approach=a;game.replay.run.approach=a;}
  if (a === 'back') { pts = [[S.B.x - 0.3, 2.55], [S.B.x + 1.3, 2.55]]; vp = { x: S.park.alley.x, y: S.park.alley.y, a: 0 }; }
  else if (a === 'side' && S.side) { const sd = S.side, ox = sd.ox + 0.5; pts = [[ox, sd.y + 0.5 - 0.6], [ox, sd.y + 0.5 + 0.6 * sd.h]]; vp = S.park.side; }
  game.approach = pts ? a : 'front';
  if (pts) {
    pixel.x = pts[0][0] * T; pixel.y = pts[0][1] * T; brick.x = pts[1][0] * T; brick.y = pts[1][1] * T;
    resolve(pixel, solidForCrew); resolve(brick, solidForCrew);
    van.x = vp.x * T; van.y = vp.y * T; van.angle = vp.a; van.speed = 0;
  }
  const goal = game.approach === 'back' ? SPOT.B : game.approach === 'side' ? SPOT.E : SPOT.K;
  const path = goal ? findPath(tX(pixel.x), tX(pixel.y), tX(goal.x), tX(goal.y), solidForCrew) : null;
  game.route = path ? { path, t: 11 } : null;
}
function setupMissionHUD() {
  const mt = MTYPES[level.mission] || MTYPES.vault;
  ui.stepper.querySelectorAll('li[data-s] .st-ic').forEach((el, i) => { el.innerHTML = svg(mt.stepIc[i]); });
  ui.orders.hidden = true;
}

/* ---------- one-time tips from the Boss ---------- */
const TIPS = {
  challenge: 'Optional: leave everyone standing. The bonus is yours if Brick keeps his fists to himself.',
  challenges: 'Optional challenges pay a bonus. Miss one and the job still counts. Check them in the pause menu.',
  target: 'This time we don\u2019t need the whole vault. Take the target and get out.',
  data: 'Pixel downloads the files. If a guard wanders in she can stop, and her progress is kept.',
  package: 'That package is heavy. Brick carries it best, and parking the truck close helps.',
  sabotage: 'We\u2019re here to break something, not steal it. Do the job, then get out clean.',
  multi: 'The vault needs a card. Knock out the chief and take his, or dig the spare out of the security office.',
  keycard: 'Some doors take a keycard. Grab one off a guard, or let Pixel bypass the lock.',
  side: 'There\u2019s a side way in on this one. Pick your entrance in the plan, or improvise.',
  get orders() { return isTouch ? 'Tap Orders to call the crew over, make them wait, or send the truck to another parking spot.' : 'Crew orders: X calls the others to you, Z makes them wait, V sends the truck to another parking spot.'; },
};
function queueTips() {
  game.tipQ = []; game.tip = null;
  if (lessonActive() || level.early) return;
  const seen = loadProgress().tips, q = [];
  const add = k => { if (!seen[k] && !q.includes(k)) q.push(k); };
  if (game.chal.length) add(level.challenges[0] === 'noko' && !seen.challenge ? 'challenge' : 'challenges');
  if (level.target) { add('target'); if (['data', 'package', 'sabotage', 'multi'].includes(level.mission)) add(level.mission); }
  if ((level.cardLv || 0) >= 1) add('keycard');
  if (SPEC.side) add('side');
  if (levelIdx >= 6) add('orders');
  game.tipQ = q.slice(0, 3);
}
function updateTips(dt) {
  if (game.tip) { game.tip.t -= dt; if (game.tip.t <= 0) { game.tip = null; memo.coach = null; } return; }
  if (!game.tipQ || !game.tipQ.length || game.intro || game.time < (level.newThing ? 11.5 : 1.5)) return;
  const k = game.tipQ.shift();
  game.tip = { k, text: TIPS[k], t: 9 };
  const p = loadProgress(); p.tips[k] = 1; commitProgress(p);
}

/* ---------- the plan: 4 steps ---------- */
const APPROACH_K = SPOT.K, APPROACH_B = SPOT.B, PANEL_SPOT = SPOT.panel, ALLEY_SPOT = SPOT.alley;
function exitPoint() {
  if(game&&game.uw&&game.uw.exit==='top')return{x:38.6*TILE,y:TILE,route:'top'};
  const alley = { x: 38.6 * TILE, y: 1 * TILE, route:'top' }, main = { x: 38.6 * TILE, y: 28.5 * TILE, route:'bottom' };
  const hard = new Set((police&&police.blocks?police.blocks:[]).filter(b=>b&&b.hard).map(b=>b.route));
  const viable = [alley,main].filter(q=>!hard.has(q.route));
  const pool = viable.length ? viable : [alley,main];
  return pool.reduce((best,q)=>dist(van.x,van.y,q.x,q.y)<dist(van.x,van.y,best.x,best.y)?q:best,pool[0]);
}
function currentStep() {
  if (game.tgt) return specialObjective().step;
  if (game.vault.state === 'open') return (game.lootValue > 0 && (bags.every(b => b.secured) || game.alarm.level >= 3)) ? 3 : 2;
  return game.inside ? 1 : 0;
}
function nearestLooseBag(from) {
  let best = null, bd = Infinity;
  for (const b of bags) { if (b.secured || b.carrier) continue; const d = dist(b.x, b.y, from.x, from.y); if (d < bd) { bd = d; best = b; } }
  return best;
}
function objectiveInfo() { return lessonActive() ? (game.lessonObjective || lessonObjective()) : game.tgt ? specialObjective() : vaultObjective(); }
function vaultObjective() {
  const step = currentStep(), v = game.vault, ctrl = roster[game.controlled];
  const o = { step, who: null, text: '', sub: '', target: null, alts: [] };
  if (step === 0) {
    o.who = pixel;
    breakIn(o, pixel);
  } else if (step === 1) {
    o.who = pixel;
    if (v.state === 'locked') { o.text = 'Pixel: hold CRACK at the vault panel'; o.target = PANEL_SPOT; }
    else if (v.state === 'running') { o.text = `Vault cracking: ${Math.floor(v.prog * 100)}%`; o.sub = 'It opens by itself. Keep Pixel out of sight.'; }
    else { o.text = 'Jammed! Pixel: hold REBOOT at the panel'; o.target = PANEL_SPOT; }
  } else if (step === 2) {
    const n = bags.filter(b => b.secured).length;
    o.text = `Carry the loot to the truck (${n} of ${bags.length})`;
    o.sub = n > 0 ? 'Or get in the truck and drive off now.' : 'Anyone can carry. Brick is fastest.';
    if (ctrl !== van && ctrl.carrying) o.target = { x: van.x, y: van.y };
    else { const b = nearestLooseBag(ctrl === van ? brick : ctrl); o.target = b ? { x: b.x, y: b.y } : { x: van.x, y: van.y }; }
  } else {
    const allIn = crew.every(c => c.inVan || c.cuffed);
    if (ctrl !== van && !ctrl.inVan) { o.text = 'Everyone into the truck'; o.target = { x: van.x, y: van.y }; }
    else { o.who = van; o.text = allIn ? 'Wheels: drive off the map at the arrows' : 'Load the crew, then drive off the map'; o.target = exitPoint(); }
  }
  return radioOverride(o);
}
function radioOverride(o) {
  const rc = level.radio ? ringingCall() : null;
  if (rc) {
    o.radio = true; o.alts = [];
    if (game.radioFakes > 0) { o.who = null; o.text = `Answer ${rc.name}'s radio!`; o.sub = `Hold ANSWER right next to ${rc.name}. ${game.radioFakes} fake${game.radioFakes === 1 ? '' : 's'} left.`; o.target = { x: rc.x, y: rc.y }; }
    else { o.text = 'No radio fakes left. The alarm is coming'; o.sub = 'Grab what you can and get to the truck.'; }
  }
  return o;
}
function updateGuide(dt) {
  game.guideT -= dt;
  if (game.guideT > 0) return;
  game.guideT = 0.4;
  const o = game.objective, ctrl = roster[game.controlled];
  if (!o || !o.target || (o.who && o.who !== ctrl) || (ctrl !== van && (ctrl.inVan || ctrl.cuffed))) { game.guide = null; return; }
  const solid = ctrl === van ? solidForVan : solidForCrew;
  game.guide = { target: o.target, path: findPath(tX(ctrl.x), tX(ctrl.y), tX(o.target.x), tX(o.target.y), solid) };
}

/* ---------- the Boss on the radio ---------- */
function coachLine() {
  if(game.intro||lessonActive())return '';
  if(game.tip)return game.tip.text;
  return game.time<6&&game.coachHidden!==0&&level.newThing?level.newThing:'';
}

/* ---------- hints ---------- */
function hintPath(from, to, byVan) {
  if (!from || !to) return null;
  return findPath(tX(from.x), tX(from.y), tX(to.x), tX(to.y), byVan ? solidForVan : solidForCrew);
}
function getHint() {
  const step = currentStep(), v = game.vault, a = game.alarm.level;
  const cuffed = crew.find(c => c.cuffed), free = crew.find(c => !c.cuffed && !c.inVan);
  const rc = level.radio && game.radioFakes > 0 ? ringingCall() : null;
  if (rc) {
    const near = crew.filter(c => !c.cuffed && !c.inVan).sort((a, b) => dist(a.x, a.y, rc.x, rc.y) - dist(b.x, b.y, rc.x, rc.y))[0];
    if (near) return { who: near, text: `Dispatch is calling ${rc.name}. Walk ${near.name} right next to ${rc.name} and hold ANSWER before the ring runs out.`, from: near, to: rc };
  }
  if (cuffed && free) return { who: free, text: `${cuffed.name} is cuffed. Walk ${free.name} right next to them and hold FREE.`, from: free, to: cuffed };
  if (game.tgt && !(a > 0 && game.lootValue > 0)) return specialHint();
  if (a > 0 && game.lootValue > 0) return { who: van, text: 'The alarm is on. Get everyone into the truck and drive off the map before the roads close. The back alley exit stays open longest.', from: van, to: exitPoint(), van: true };
  if (a > 0 && step <= 1) return { who: pixel, text: 'The alarm is on, but it\u2019s not over. Rush Pixel to the vault panel. Brick can punch guards who get too close.', from: pixel, to: PANEL_SPOT };
  if (step === 0) {
    const front = dist(pixel.x, pixel.y, APPROACH_K.x, APPROACH_K.y) <= dist(pixel.x, pixel.y, APPROACH_B.x, APPROACH_B.y) * 1.1;
    let text = front ? 'Walk Pixel to the staff door behind the teller counter and hold HACK. Wait until the guard walks away.'
                     : 'Walk Pixel around the building to the back door in the alley and hold HACK.';
    if (levelIdx >= 1) text += ' Or sneak Brick up behind a guard, PUNCH, then TIE UP.';
    if (lasers.length && !term.S.hacked) text += ' Lasers blink off for a moment. Cross then.';
    if (sensors.length && sensorsLive()) text += ' Motion sensors scan in pulses: stop moving while the ring is red.';
    if (drones.length && dronesLive()) text += ' Keep out of the drone spotlights.';
    return { who: pixel, text, from: pixel, to: front ? APPROACH_K : APPROACH_B };
  }
  if (step === 1) {
    if (v.state === 'jammed') return { who: pixel, text: 'The crack jammed. Get Pixel back to the vault panel and hold REBOOT.', from: pixel, to: PANEL_SPOT };
    if (v.state === 'running') return { who: van, text: 'While the vault cracks, drive the truck around to the back alley. It\u2019s right behind the vault, so the bags travel less.', from: van, to: ALLEY_SPOT, van: true };
    if ((sensors.length && sensorsLive()) || (drones.length && dronesLive()))
      return { who: pixel, text: `Hack the security terminal in the security room on the ${SPEC.officeSide}. It switches off the sensors and drones, plus the cameras and lasers.`, from: pixel, to: term.S };
    if (camerasOnline() && cameras.length) {
      const walt = guards.find(g => g.kind === 'operator' && g.state !== 'ko');
      return { who: brick, text: `A camera watches the vault panel. Knock out Walt in the security room on the ${SPEC.officeSide} (sneak up behind him), or have Pixel hack his terminal.`, from: brick, to: walt || term.S };
    }
    return { who: pixel, text: 'Walk Pixel to the glowing panel just right of the vault door and hold CRACK.', from: pixel, to: PANEL_SPOT };
  }
  if (step === 2) {
    const carrier = crew.find(c => c.carrying && !c.cuffed);
    if (carrier) return { who: carrier, text: `Carry the bag to the truck and press LOAD. ${carrier.role === 'muscle' ? 'Brick can also THROW it into the truck, or to Pixel.' : 'Pixel is slow with bags. Brick carries faster.'}`, from: carrier, to: van };
    const who = (brick.cuffed || brick.inVan) ? pixel : brick;
    return { who, text: 'Walk into a bag in the vault and press GRAB, then carry it to the truck. Parking the truck in the back alley makes every trip shorter.', from: who, to: nearestLooseBag(who) || van };
  }
  return { who: van, text: 'Walk everyone into the truck (GET IN), then switch to Wheels and drive off the map where the yellow arrows are.', from: van, to: exitPoint(), van: true };
}

/* ---------- progress ---------- */
/* Save format v2 adds the stash, gear, paint, horn and the daily job. Older saves are upgraded
   in place: every past best take is banked into the stash, and nothing else changes. */
let progMem = null;
window.addEventListener('storage',event=>{if(event.key==='hc_progress')progMem=null;});
function readSavedProgress(){
  for(const key of ['hc_progress','hc_progress_backup']){
    try{const raw=localStorage.getItem(key);if(!raw)continue;const p=JSON.parse(raw);
      if(p&&typeof p==='object'&&!Array.isArray(p)){
        if(key==='hc_progress_backup')diagnostics.event('save_backup_restored');
        return p;
      }
    }catch(e){diagnostics.event('save_read_failed',{key});}
  }
  return null;
}
function loadProgress() {
  let p = progMem ? JSON.parse(JSON.stringify(progMem)) : readSavedProgress();
  if(!p||typeof p!=='object'||Array.isArray(p))p={unlocked:0,stars:[],best:[]};
  if(!Array.isArray(p.stars))p.stars=[];
  if (!Array.isArray(p.best)) p.best = [];
  p.stars=p.stars.slice(0,JOB_COUNT).map(v=>clamp(Number.isFinite(+v)?(+v|0):0,0,3));p.best=p.best.slice(0,JOB_COUNT).map(v=>Math.max(0,Number.isFinite(+v)?Math.round(+v):0));
  if (!(+p.v >= 2) && !Number.isFinite(+p.cash)) { p.cash=p.best.reduce((sum,b)=>sum+(b||0),0);p.earned=p.cash; }
  p.v=Math.max(3,Number.isFinite(+p.v)?+p.v:0);
  p.cash = Math.max(0, Math.round(Number.isFinite(+p.cash)?+p.cash:0)); p.earned = Math.max(p.cash, Math.round(Number.isFinite(+p.earned)?+p.earned:0));
  p.unlocked = clamp(Number.isFinite(+p.unlocked)?(+p.unlocked|0):0,0,JOB_COUNT-1);
  for (let i = 0; i < p.stars.length && i < JOB_COUNT; i++) if (p.stars[i] > 0) p.unlocked = Math.max(p.unlocked, Math.min(JOB_COUNT - 1, i + 1));
  if (!p.gear || typeof p.gear !== 'object') p.gear = {};
  if (!p.abilities || typeof p.abilities !== 'object') p.abilities = {}; // Prompt 14 role-specialization migration
  if (!Array.isArray(p.paints)) p.paints = ['frosty'];
  if (!p.paints.includes(p.paint)) p.paint = 'frosty';
  if (!Array.isArray(p.horns)) p.horns = ['classic'];
  if (!p.horns.includes(p.horn)) p.horn = 'classic';
  if (!p.daily || typeof p.daily !== 'object') p.daily = {};
  if (!p.tips || typeof p.tips !== 'object') p.tips = {};
  // Prompt 17 replayability migration: compact, additive and old-save safe.
  if (!p.medals || typeof p.medals !== 'object') p.medals = {};
  if (!p.records || typeof p.records !== 'object') p.records = {};
  if (!p.cleanRuns || typeof p.cleanRuns !== 'object') p.cleanRuns = {};
  if (!p.contracts || typeof p.contracts !== 'object') p.contracts = {};
  if (!p.mastery || typeof p.mastery !== 'object') p.mastery = {};
  if (!p.splits || typeof p.splits !== 'object') p.splits = {};
  if (!p.weekly || typeof p.weekly !== 'object') p.weekly = {};
  for(const k of ['gear','abilities','daily','tips','medals','records','cleanRuns','contracts','mastery','splits','weekly','introSeen'])if(!p[k]||typeof p[k]!=='object'||Array.isArray(p[k]))p[k]={};
  for(const k of ['medals','records'])for(const id of Object.keys(p[k]))if(!p[k][id]||typeof p[k][id]!=='object')p[k][id]={};
  const meaningful=p.unlocked>0||p.stars.some(v=>v>0)||p.best.some(v=>v>0);
  if(typeof p.onboardingComplete!=='boolean')p.onboardingComplete=meaningful;
  p.onboardingStage=clamp(Number.isFinite(+p.onboardingStage)?Math.floor(+p.onboardingStage):p.onboardingComplete?4:0,0,4);
  if(p.stars[3]>0){p.onboardingComplete=true;p.onboardingStage=4;}
  p.firstHeistCompleted=!!(p.firstHeistCompleted||p.stars[0]>0||meaningful&&p.onboardingComplete);
  // Job 160's earned star is the source of truth, not the last unlocked index.
  p.endlessUnlocked=(p.stars[JOB_COUNT-1]||0)>0;
  p.campaignEndingSeen=!!p.campaignEndingSeen;p.endlessIntroSeen=!!p.endlessIntroSeen;
  p.highestEndlessLevelCompleted=p.endlessUnlocked?uwNumber(p.highestEndlessLevelCompleted,160):160;
  p.currentEndlessLevel=p.endlessUnlocked?Math.max(161,p.highestEndlessLevelCompleted+1):161;
  p.currentEndlessLevel=uwNumber(p.currentEndlessLevel);
  p.currentEndlessChoice=clamp(p.currentEndlessChoice|0,0,2);p.infamy=Math.max(0,p.highestEndlessLevelCompleted-160);
  if(!p.claimedEndlessMilestones||typeof p.claimedEndlessMilestones!=='object'||Array.isArray(p.claimedEndlessMilestones))p.claimedEndlessMilestones={through:160};
  p.claimedEndlessMilestones.through=Math.min(p.highestEndlessLevelCompleted,Math.max(160,+p.claimedEndlessMilestones.through||160));
  return p;
}
function commitProgress(p) {
  const serialized=JSON.stringify(p);progMem=JSON.parse(serialized);
  try{
    const prior=localStorage.getItem('hc_progress');
    if(prior&&prior!==serialized){try{const parsed=JSON.parse(prior);if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))localStorage.setItem('hc_progress_backup',prior);}catch(e){/* A backup must never prevent a primary save. */}}
    localStorage.setItem('hc_progress',serialized);saveDurable=true;
  }catch(e){saveDurable=false;diagnostics.event('save_write_failed');if(!saveWarned){saveWarned=true;setTimeout(()=>toast('Storage unavailable: progress is kept only until this page closes.',5),0);}}
  refreshLoadout(p);
}

function saveProgress(stars, total, ghostRun) {
  const p = loadProgress();
  if (ghostRun) { p.ghost = Array.isArray(p.ghost) ? p.ghost : []; p.ghost[levelIdx] = 1; }
  p.stars[levelIdx] = Math.max(p.stars[levelIdx] || 0, stars);
  p.best[levelIdx] = Math.max(p.best[levelIdx] || 0, total);
  if (stars > 0) p.unlocked = Math.max(p.unlocked || 0, Math.min(JOB_COUNT - 1, levelIdx + 1));
  commitProgress(p);
  return p;
}

/* ---------- Prompt 17: local replayability records ---------- */
const MEDAL_N={none:0,bronze:1,silver:2,gold:3};
const MEDAL_NAME=['NONE','BRONZE','SILVER','GOLD'];
function replayJobKey(){return level&&level.endless?'underworld':level&&level.daily?'daily:'+level.daily:String(levelIdx);}
function replayMedalName(n){return MEDAL_NAME[clamp(n|0,0,3)];}
function isoWeekKey(d=new Date()){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()+4-(x.getDay()||7));const y=new Date(x.getFullYear(),0,1);return `${x.getFullYear()}-W${String(Math.ceil((((x-y)/86400000)+1)/7)).padStart(2,'0')}`;}
function contractPool(L){
 const a=[
  {id:'no_ko',name:'NO KNOCKOUTS',reward:9000,ok:()=>stats.ko===0,fail:()=>stats.ko>0},
  {id:'no_alarm',name:'NO FULL ALARM',reward:12000,ok:()=>game.alarm.level===0,fail:()=>game.alarm.level>0},
  {id:'no_smash',name:'NO SMASHING',reward:9000,ok:()=>stats.smashed===0,fail:()=>stats.smashed>0},
  {id:'no_master',name:'NO MASTER HACK',reward:10000,ok:()=>!term.S.hacked,fail:()=>term.S.hacked},
  {id:'crew_safe',name:'ALL CREW UNCUFFED',reward:8000,ok:()=>stats.cuffed===0&&crew.every(c=>!c.cuffed),fail:()=>false},
  {id:'back_route',name:'USE BACK APPROACH',reward:7000,ok:()=>game.approach==='back',fail:()=>game.approach!=='back'&&game.time>3},
  {id:'no_radio_fake',name:'NO RADIO FAKES',reward:9000,ok:()=>stats.radioFakes===0,fail:()=>stats.radioFakes>0},
  {id:'optional_loot',name:'TAKE EXTRA LOOT',reward:11000,ok:()=>stats.optionalLoot>0,fail:()=>false},
 ];
 return a.filter(c=>contractValid(c,L));
}
function contractValid(c,L){
 if(!c||!L)return false;
 if(c.id==='back_route')return !!SPEC&&!!SPEC.B;
 if(c.id==='optional_loot')return (L.bags||0)>1||!!(L.target&&['vault','data'].includes(L.mission));
 if(c.id==='no_radio_fake')return !!L.radio||L.district>=4;
 if(c.id==='no_master')return !!L.cams||!!L.sensors||!!L.drones||!!L.lasers;
 return true;
}
function deterministicContract(L){const pool=contractPool(L);if(!pool.length)return null;const seed=((L.seed||L.n||levelIdx+1)*1103515245+(L.district||0)*97)>>>0;return pool[seed%pool.length];}
function replayModifierFor(L){
 const mods=[{id:'extra_patrol',name:'EXTRA PATROL',mult:1.08},{id:'fast_security',name:'FAST SECURITY',mult:1.08},{id:'heavy_loot',name:'HEAVY LOOT',mult:1.06},{id:'short_police',name:'SHORT POLICE TIMERS',mult:1.10},{id:'double_comp',name:'DOUBLE COMPLICATION CHANCE',mult:1.08}];
 const valid=mods.filter(m=>m.id!=='heavy_loot'||(L.bags||0)>0||L.mission==='package'); if(!valid.length)return null;
 return valid[((L.seed||levelIdx+3)+(L.district||0)*5)%valid.length];
}
function makeReplayState(L){
 const p=loadProgress(), completed=!L.endless&&!L.daily&&(p.stars[levelIdx]||0)>0, c=completed?deterministicContract(L):null;
 return {eligible:completed,contract:c,contractState:c?'ACTIVE':null,modifier:completed?replayModifierFor(L):null,modifierOn:false,dailyKey:L.daily||null,weeklyKey:isoWeekKey(),run:{alarm:0,civReport:0,destroyed:0,evidence:0,optionalLoot:0,approach:'front',radioFakes:0},splits:{entry:0,objectiveStarted:null,objectiveDone:null,firstLoot:null,crewAboard:null,escape:null}};
}
function replaySplit(name){if(game&&game.replay&&game.replay.splits&&game.replay.splits[name]==null)game.replay.splits[name]=+game.time.toFixed(2);}
function updateReplayContract(){const r=game&&game.replay;if(!r||!r.contract||r.contractState!=='ACTIVE')return;if(r.contract.fail&&r.contract.fail()){r.contractState='FAILED';toast(`CONTRACT FAILED — ${r.contract.name.toLowerCase()}`);}}
function medalResults(escaped,primary,take,left){
 const d=level.district||0, alarm=game.alarm.level>0, disruption=stats.ko+stats.smashed+stats.cuffed+(stats.civReports||0)+(stats.destroyedSecurity||0);
 let stealth=1;if(escaped&&primary&&!alarm&&disruption<=1)stealth=3;else if(escaped&&primary&&game.alarm.level<3&&disruption<=4)stealth=2;
 const max=Math.max(1,game.maxLoot||take||1), ratio=take/max;let loot=escaped&&primary?(ratio>=.9?3:ratio>=.55?2:1):0;
 const par=Math.max(55,game.par||120)*(1+d*.025);let time=escaped&&primary?(game.time<=par*.82?3:game.time<=par*1.15?2:1):0;
 return {stealth,loot,time};
}
function masteryGrade(v){return v>=55?'MASTER':v>=24?'PRO':v>0?'ROOKIE':'—';}
function replayFinish(prog,escaped,primary,take,left,isDaily){
 const r=game.replay||makeReplayState(level), key=replayJobKey(), clean=escaped&&primary&&game.alarm.level===0&&(stats.civReports||0)===0&&(stats.destroyedSecurity||0)===0&&!left.length;
 const med=medalResults(escaped,primary,take,left), old=prog.medals[key]||{};
 prog.medals[key]={stealth:Math.max(old.stealth||0,med.stealth),loot:Math.max(old.loot||0,med.loot),time:Math.max(old.time||0,med.time)};
 const rec=prog.records[key]||{};if(escaped&&primary){rec.time=rec.time?Math.min(rec.time,game.time):game.time;rec.take=Math.max(rec.take||0,take);rec.stealth=Math.max(rec.stealth||0,med.stealth);}prog.records[key]=rec;
 let cleanBonus=0;if(clean){prog.cleanRuns[key]=(prog.cleanRuns[key]||0)+1;if(prog.cleanRuns[key]===1)cleanBonus=7500;}
 r.splits.escape=+game.time.toFixed(2);if(escaped&&primary&&(!prog.splits[key]||game.time<(prog.records[key]?.splitTime||Infinity))){prog.splits[key]=r.splits;prog.records[key].splitTime=game.time;}
 let contractBonus=0, contractComplete=false;if(escaped&&primary&&r.contract&&r.contractState==='ACTIVE'&&r.contract.ok()){r.contractState='COMPLETE';const cid=key+':'+r.contract.id;if(!prog.contracts[cid]){prog.contracts[cid]=1;contractBonus=r.contract.reward;contractComplete=true;}}
 if(!isDaily&&escaped&&primary){const mk='d'+(level.district||0);prog.mastery[mk]=(prog.mastery[mk]||0)+1+Object.values(med).filter(v=>v===3).length+(clean?1:0)+(contractComplete?1:0);const ak='a:'+level.mission;prog.mastery[ak]=(prog.mastery[ak]||0)+1;}
 if(isDaily&&escaped&&primary){prog.daily.medal=Math.max(prog.daily.medal||0,med.stealth,med.loot,med.time);prog.daily.clean=!!(prog.daily.clean||clean);}
 const wk=r.weeklyKey||isoWeekKey();if(!prog.weekly.key||prog.weekly.key!==wk)prog.weekly={key:wk,done:false};if(escaped&&primary&&!prog.weekly.done&&clean){prog.weekly.done=true;prog.weekly.job=levelIdx;prog.weekly.reward=12000;contractBonus+=12000;}
 return {med,clean,cleanBonus,contractBonus,contractComplete,contractState:r.contractState,contract:r.contract,weekly:prog.weekly.key===wk&&prog.weekly.done};
}

/* ---------- the hideout: gear, paint and horns bought with the stash ---------- */
const HACK_K = [1, 0.8, 0.65, 0.5], DRILL_K = [1, 0.88, 0.76, 0.64], GLOVE_K = [1, 0.75, 0.6, 0.45], SHOES_K = [1, 0.9, 0.82, 0.74];
const ENGINE_K = [1, 1.12, 1.25], HORN_R = [8, 10, 12], HORN_CD = [3.5, 2.8, 2.2], BAIL_K = [1, 0.5, 0];
const KITS = [
  { who: 'pixel', name: 'Pixel', role: 'the hacker', col: '#a78bfa' }, { who: 'brick', name: 'Brick', role: 'the muscle', col: '#ff9a3c' },
  { who: 'wheels', name: 'Wheels', role: 'the driver', col: '#4fdcb0' }, { who: 'crew', name: 'Whole crew', role: 'everyone', col: '#ffd35c' },
];
const GEAR = [
  { id: 'laptop', who: 'pixel', name: 'Laptop upgrade', ic: 'laptop', what: 'Pixel hacks doors, terminals and the vault panel faster.', lv: ['20% faster', '35% faster', '50% faster'], price: [120000, 320000, 700000] },
  { id: 'drill', who: 'pixel', name: 'Vault drill', ic: 'dial', what: 'The vault crack finishes sooner.', lv: ['12% sooner', '24% sooner', '36% sooner'], price: [150000, 380000, 800000] },
  { id: 'gloves', who: 'brick', name: 'Work gloves', ic: 'burst', what: 'Brick ties up guards, smashes doors and frees the crew faster.', lv: ['25% faster', '40% faster', '55% faster'], price: [100000, 260000, 600000] },
  { id: 'straps', who: 'brick', name: 'Duffel straps', ic: 'bag', what: 'Everyone moves faster while carrying loot.', lv: ['A bit faster', 'A lot faster'], price: [140000, 360000] },
  { id: 'engine', who: 'wheels', name: 'Engine tune', ic: 'truck', what: 'The truck gets a higher top speed.', lv: ['12% faster', '25% faster'], price: [100000, 250000] },
  { id: 'horn', who: 'wheels', name: 'Megahorn', ic: 'honk', what: 'Honks reach farther and recharge sooner.', lv: ['25% farther', '50% farther'], price: [90000, 220000] },
  { id: 'shoes', who: 'crew', name: 'Soft shoes', ic: 'eye', what: 'Guards, cameras and drones take longer to spot the crew.', lv: ['10% slower', '18% slower', '26% slower'], price: [250000, 600000, 1200000] },
  { id: 'walkie', who: 'crew', name: 'Walkie-talkies', ic: 'radio', what: 'Extra radio fakes on every job.', lv: ['3 fakes', '4 fakes'], price: [300000, 750000] },
  { id: 'notes', who: 'crew', name: 'The Boss\u2019s notebook', ic: 'bulb', what: 'Extra free hints on every job.', lv: ['3 hints', '4 hints'], price: [200000, 500000] },
  { id: 'lawyer', who: 'crew', name: 'Lawyer on call', ic: 'cuffs', what: 'Less bail when someone gets left behind.', lv: ['Half bail', 'No bail'], price: [120000, 400000] },
];
/* Prompt 14: lightweight role specialization layered onto the existing stash/gear economy. */
const ABILITY_TIERS=[0,20,50,90,130], ABILITY_COST=[70000,150000,300000,550000,900000];
const ABILITIES=[
 {id:'quickJack',who:'pixel',name:'Quick Jack',ic:'laptop',what:'Local device and door hacks complete faster.',tier:0},
 {id:'deepLoop',who:'pixel',name:'Deep Loop',ic:'eye',what:'Local camera loops last longer and recover sooner.',tier:1},
 {id:'signalJammer',who:'pixel',name:'Signal Jammer',ic:'radio',what:'Local sensor/drone/laser hacks hold longer with a shorter cooldown.',tier:2},
 {id:'ghostAccess',who:'pixel',name:'Ghost Access',ic:'key',what:'Doors Pixel hacks stay crew-accessible without repeat hacking.',tier:3},
 {id:'networkMaster',who:'pixel',name:'Network Master',ic:'dial',what:'Master security hack is faster and software faults draw slower operator response.',tier:4},
 {id:'heavyHands',who:'brick',name:'Heavy Hands',ic:'burst',what:'Brick forces doors and disables reachable cameras faster; noise still carries.',tier:0},
 {id:'packMule',who:'brick',name:'Pack Mule',ic:'bag',what:'Brick keeps near-full speed while carrying heavy loot.',tier:1},
 {id:'cleanTakedown',who:'brick',name:'Clean Takedown',ic:'eye',what:'Rear takedowns and tie-ups are quicker and slightly quieter.',tier:2},
 {id:'breachControl',who:'brick',name:'Breach Control',ic:'burst',what:'Brick controlled breaches make a smaller, but still obvious, noise radius.',tier:3},
 {id:'ironNerves',who:'brick',name:'Iron Nerves',ic:'cuffs',what:'Brick resists cuff pressure better and carries efficiently during alarms.',tier:4},
 {id:'quickStart',who:'wheels',name:'Quick Start',ic:'truck',what:'The van accelerates and engages reverse more quickly from low speed.',tier:0},
 {id:'tightTurn',who:'wheels',name:'Tight Turn',ic:'truck',what:'Fast alley turns bleed less momentum.',tier:1},
 {id:'impactControl',who:'wheels',name:'Impact Control',ic:'burst',what:'Crashes lose less momentum and steering recovers sooner.',tier:2},
 {id:'lowProfile',who:'wheels',name:'Low Profile',ic:'eye',what:'Quiet low-speed repositioning creates less attention; crashes and horn stay loud.',tier:3},
 {id:'escapeArtist',who:'wheels',name:'Escape Artist',ic:'truck',what:'Police interception lead is shorter and stale van sightings age sooner.',tier:4}
];
function abilityUnlocked(a,p){return (p.unlocked|0)>=ABILITY_TIERS[a.tier];}
function hasUpgrade(role,id){const a=ABILITIES.find(x=>x.id===id&&x.who===role);return !!(a&&LOAD.abilities[id]);}
function abilityCost(a){return ABILITY_COST[a.tier];}
function roleAbilityHTML(k,p){return ABILITIES.filter(a=>a.who===k.who).map(a=>{const own=!!p.abilities[a.id],open=abilityUnlocked(a,p),price=abilityCost(a);const act=own?'<span class="tag-max">Owned</span>':!open?`<span class="tag-max">Unlock Job ${ABILITY_TIERS[a.tier]+1}</span>`:`<button type="button" class="buy${p.cash>=price?'':' short'}" data-ability="${a.id}">${fmtMoney(price)}</button>`;return `<li class="tagw"><div class="tag" data-id="ability-${a.id}"><span class="tag-hole"></span><span class="tag-ic">${svg(a.ic)}</span><div class="tag-main"><div class="tag-head"><b>${a.name}</b><span class="pips"><i class="${own?'on':''}"></i></span></div><p class="tag-what">${a.what}</p><p class="tag-lv">${own?'Role specialization active.':open?'Available from campaign progress.':'Keep clearing jobs to unlock.'}</p></div>${act}</div></li>`}).join('');}
const PAINTS = [
  { id:'underworld',name:'Underworld neon',body:'#172b34',stripe:'#5ef1da',trim:'#c891ff',ink:'#ecffff',price:0,milestone:25 },
  { id:'legend',name:'Crime legend',body:'#252035',stripe:'#efc969',trim:'#eee2bf',ink:'#ffffff',price:0,milestone:50 },
  { id: 'frosty', name: 'Frosty', body: '#fff4f7', stripe: '#ff7aa8', trim: '#4fdcb0', price: 0 },
  { id: 'mintchip', name: 'Mint chip', body: '#e3fff3', stripe: '#27b886', trim: '#7a5236', price: 150000 },
  { id: 'lemon', name: 'Lemon drop', body: '#fff6c7', stripe: '#efb000', trim: '#ff7aa8', price: 250000 },
  { id: 'blueberry', name: 'Blueberry', body: '#e7ebff', stripe: '#5566ff', trim: '#ffd35c', price: 400000 },
  { id: 'midnight', name: 'Midnight', body: '#343a60', stripe: '#a78bfa', trim: '#4fdcb0', ink: '#eaf2ff', price: 800000 },
  { id: 'goldrush', name: 'Gold rush', body: '#ffe38f', stripe: '#b8841a', trim: '#fff4f7', price: 2000000 },
];
const HORNS = [
  { id: 'classic', name: 'Two-tone', note: 'The truck\u2019s original honk.', price: 0 },
  { id: 'jingle', name: 'Ice cream jingle', note: 'A cheerful little tune.', price: 60000 },
  { id: 'duck', name: 'Rubber duck', note: 'Squeak, squeak.', price: 120000 },
  { id: 'tuba', name: 'Tuba', note: 'Low, slow and proud.', price: 150000 },
  { id: 'fanfare', name: 'Fanfare', note: 'For a grand exit.', price: 250000 },
];
const LOAD = { gear: {}, abilities:{}, paint: PAINTS.find(p=>p.id==='frosty') };
function refreshLoadout(p) {
  p = p || loadProgress();
  for (const g of GEAR) LOAD.gear[g.id] = clamp(p.gear[g.id] | 0, 0, g.price.length);
  LOAD.abilities={}; for(const a of ABILITIES) LOAD.abilities[a.id]=!!(p.abilities&&p.abilities[a.id]);
  LOAD.paint = PAINTS.find(x => x.id === p.paint) || PAINTS.find(x=>x.id==='frosty');
  Sound.setHorn(p.horn);
  const rs = document.documentElement.style;
  rs.setProperty('--van-body', LOAD.paint.body); rs.setProperty('--van-stripe', LOAD.paint.stripe); rs.setProperty('--van-trim', LOAD.paint.trim); rs.setProperty('--van-ink', LOAD.paint.ink || '#1d2033');
}
const gl = id => LOAD.gear[id] || 0;
const hackK = () => HACK_K[gl('laptop')], gloveK = () => GLOVE_K[gl('gloves')], sneakK = () => SHOES_K[gl('shoes')];
const pixelLocalK=()=>hasUpgrade('pixel','quickJack')?.78:1, pixelMasterK=()=>hasUpgrade('pixel','networkMaster')?.82:1, brickForceK=()=>hasUpgrade('brick','heavyHands')?.78:1;

/* ---------- main update ---------- */
function takenBy(i) { if (game.controlled === i) return 0; const k = game.coop.indexOf(i); return k >= 0 ? k + 1 : -1; }
function nextFreeCrew(from, self) {
  for (let s = 1; s <= roster.length; s++) {
    const i = (from + s) % roster.length, e = roster[i], t = takenBy(i);
    if(!lessonAllows(i===2?'drive':'switch'))continue;
    if (t !== -1 && t !== self + 1) continue;
    if (e !== van && e.cuffed) continue;
    return i;
  }
  return from;
}
function switchCoop(k) { const j = nextFreeCrew(game.coop[k], k); if (j !== game.coop[k]) { game.coop[k] = j; Sound.sfx.click(); } }
function markRun(name,data={}){if(!game)return;const marks=game.auditMarks||(game.auditMarks={});if(marks[name])return;marks[name]=true;diagnostics.event(name,{job:levelIdx+1,run:game.runId,...data});}
function update(dt) {
  for(const sec of [30,60,120])if(game.time>=sec)markRun('active_'+sec+'s');
  if(lessonActive()&&game.lesson.escape){game.time+=dt;updateLesson(dt);return;}
  game.time += dt; updateMissionTimers();game.safetyT=(game.safetyT||0)+dt;if(game.safetyT>=1.5){game.safetyT=0;validateMissionState();}
  if (input.switchPressed) selectCrew(nextFreeCrew(game.controlled, -1));
  for (let k = 0; k < game.coop.length; k++) if (PIN[k + 1].sp) switchCoop(k);
  if (game.autoSwitchT > 0) {
    game.autoSwitchT -= dt;
    if (game.autoSwitchT <= 0) {
      const cur = roster[game.controlled];
      if (cur !== van && cur.cuffed) game.controlled = nextFreeCrew(game.controlled, -1);
    }
  }
  for (let k = 0; k < game.coop.length; k++) { const e = roster[game.coop[k]]; if (e !== van && e.cuffed) game.coop[k] = nextFreeCrew(game.coop[k], k); }
  const ctrl = roster[game.controlled];
  const mv = readMove();
  const mates = game.coop.map((ri, k) => ({ ent: roster[ri], pin: PIN[k + 1] }));
  const leader = game.follow && ctrl !== van && !ctrl.inVan && !ctrl.cuffed ? ctrl : null;
  for (const c of crew) {
    if (c === ctrl) { if(c.order)crewOrderClear(c); c.holdPos=null; updateCrew(c, dt, mv, null); continue; }
    const m = mates.find(q => q.ent === c);
    if (m&&c.order) crewOrderClear(c);
    updateCrew(c, dt, m ? readMoveFor(m.pin) : null, m ? null : leader);
  }
  const vm = mates.find(q => q.ent === van);
  if ((ctrl === van || vm) && van.auto) van.auto = null;
  updateVan(dt, ctrl === van ? mv : vm ? readMoveFor(vm.pin) : vanAutoInput(dt));
  handleAction(ctrl, dt, PIN[0]);
  for (const m of mates) handleAction(m.ent, dt, m.pin);

  updateBags(dt);
  for (const g of guards) updateGuard(g, dt);
  for (const c of civilians) updateCivilian(c, dt);
  updateSecurityAwareness(dt);
  updateSearchPlan();
  updateCameras(dt);
  updateLasers();
  if (sensors.length) updateSensors(dt);
  if (drones.length) updateDrones(dt);
  updateGrabs(dt);
  updateVault(dt);
  updateMissionFlow(dt);
  updateAlarm(dt);
  if (game.mode !== 'play') return;
  if (!game.inside && (inStaffArea(pixel) || (game.tgt && inStaffArea(brick)))) game.inside = true;
  if (!game.lobby && crew.some(c => !c.inVan && zoneOf(tX(c.x), tX(c.y)) === 'lobby')) game.lobby = true;
  if (game.chal.length) updateChallenges();
  updateTips(dt);
  if (game.route) { game.route.t -= dt; if (game.route.t <= 0 || game.inside) game.route = null; }
  updateComplications(dt);
  updateDistrictMechanics(dt); updateReplayContract();
  updateRadio(dt);
  updatePolice(dt);
  if (game.flickerT > 0) game.flickerT -= dt;
  if (game.hint) { game.hint.t -= dt; if (game.hint.t <= 0) game.hint = null; }
  game.objective = objectiveInfo();
  updateLesson(dt);updateUnderworld();
  game.objective=objectiveInfo();updateGuide(dt);
  if (van.x > (MW + 0.35) * TILE) endGame('escaped');
}

/* ---------- the end ---------- */
function endGame(kind, reason) {
  if (!game||game.mode === 'end'||game.resultCommitted) return;
  markRun('result',{outcome:kind});
  game.resultCommitted=true; clearMissionTimers();
  game.mode = 'end';
  const escaped = kind === 'escaped';
  const left = crew.filter(c => !c.inVan);
  const take = game.lootValue;
  const bail = escaped ? left.length * 20000 * BAIL_K[gl('lawyer')] : 0;
  const tg = game.tgt, primary = !tg || tg.state === 'done' || tg.state === 'secured';
  const quiet = escaped && primary && game.alarm.level === 0 && take > 0 ? 25000 : 0;
  const ghostRun = quiet > 0 && stats.ko === 0;
  const ghost = ghostRun ? 25000 : 0;
  const chal = (game.chal || []).map(c => {
    const C = CHAL[c.id], ok = escaped && primary && c.st !== 'fail' && (!C.needDone || c.st === 'done') && (!C.end || C.end());
    return { name: C.name, text: chalText(c.id), ic: C.ic, ok, bonus: ok ? chalBonus() : 0 };
  });
  const chalSum = chal.reduce((a, c) => a + c.bonus, 0);
  const total = escaped ? Math.max(0, take - bail + quiet + ghost + chalSum) : 0;
  let stars = 0;
  if (tg) { if (escaped && primary) stars = left.length ? 1 : game.alarm.level === 0 ? 3 : 2; }
  else if (escaped && take > 0) stars = (game.bagsSecured === lootBags().length && !left.length) ? 3 : take >= game.maxLoot * 0.55 ? 2 : 1;
  let stamp = 'Got away', tone = 'gold';
  if (!escaped) { stamp = 'Busted'; tone = 'red'; }
  else if (take === 0) { stamp = 'Empty-handed'; tone = 'orange'; }
  else if (!primary) { stamp = 'Missed the target'; tone = 'orange'; }
  else if (ghostRun) { stamp = 'Ghost run'; tone = 'ghost'; }
  else if (stars === 3) { stamp = 'Clean getaway'; tone = 'mint'; }
  if (escaped) log('Wheels floored it.', 2);
  const isDaily = !!level.daily, before = loadProgress();
  const prevBest = isDaily ? (before.daily.key === level.daily ? before.daily.best || 0 : 0) : (before.best[levelIdx] || 0);
  const prog = loadProgress();
  if(!isDaily&&!level.endless){if(ghostRun){prog.ghost=Array.isArray(prog.ghost)?prog.ghost:[];prog.ghost[levelIdx]=1;}prog.stars[levelIdx]=Math.max(prog.stars[levelIdx]||0,stars);prog.best[levelIdx]=Math.max(prog.best[levelIdx]||0,total);if(stars>0)prog.unlocked=Math.max(prog.unlocked||0,Math.min(JOB_COUNT-1,levelIdx+1));}
  let bonus = finishUnderworld(prog,stars);
  if(stars>0&&!isDaily&&!level.endless){
    if(levelIdx===0)prog.firstHeistCompleted=true;
    if(levelIdx<4){prog.onboardingStage=Math.max(prog.onboardingStage,levelIdx+1);if(levelIdx===3)prog.onboardingComplete=true;}
    if(levelIdx===1&&!prog.starterGearClaimed){prog.gear.gloves=Math.max(1,+prog.gear.gloves||0);prog.starterGearClaimed=true;}
    if(levelIdx===159)prog.endlessUnlocked=true;
  }
  if (isDaily) {
    if (prog.daily.key !== level.daily) prog.daily = { key: level.daily, base: level.base, stars: 0, best: 0, paid: false };
    prog.daily.stars = Math.max(prog.daily.stars || 0, stars); prog.daily.best = Math.max(prog.daily.best || 0, total);
    if (stars > 0 && !prog.daily.paid) { bonus = level.bonus || 0; prog.daily.paid = true; }
  }
  const replay = replayFinish(prog,escaped,primary,take,left,isDaily);
  const replayBonus=(replay.cleanBonus||0)+(replay.contractBonus||0);
  const cut = total + bonus + replayBonus;
  if (cut > 0) { prog.cash += cut; prog.earned += cut; }
  commitProgress(prog);
  const rows = [
    ['Loot in the truck', `${game.bagsSecured} of ${lootBags().length} bags, ${fmtMoney(lootBags().filter(b => b.secured).reduce((a, b) => a + b.value, 0))}`],
    escaped ? ['Crew', left.length ? `${left.map(c => c.name).join(' and ')} left behind, ${fmtMoney(-bail)} bail` : 'Everyone made it out']
            : ['What happened', reason],
    quiet ? ['Alarm', `Never went off, +${fmtMoney(quiet)} quiet bonus`] : ['Alarm', game.alarm.level ? `Raised at ${fmtTime(game.alarm.at)}` : 'Never went off'],
    ['Knockouts', stats.ko ? String(stats.ko) : ghost ? `None, +${fmtMoney(ghost)} ghost bonus` : 'None'],
    ['Time on the job', fmtTime(game.time)],
    ['Hints used', String(game.hintsUsed)],
  ];
  if (bonus) rows.push([level.endless?'Underworld reward':'Daily bonus', `+${fmtMoney(bonus)}`]);
  if(escaped&&primary){rows.push(['Medals',`STEALTH ${replayMedalName(replay.med.stealth)} · LOOT ${replayMedalName(replay.med.loot)} · TIME ${replayMedalName(replay.med.time)}`]);}
  if(replay.clean)rows.push(['Clean run',`CLEAN RUN${replay.cleanBonus?' · +'+fmtMoney(replay.cleanBonus):''}`]);
  if(replay.contract)rows.push(['Replay contract',`${replay.contract.name}: ${replay.contractState}${replay.contractBonus?' · +'+fmtMoney(replay.contractBonus):''}`]);
  if(replay.weekly&&replay.contractBonus>=12000)rows.push(['Weekly contract','LOCAL WEEKLY COMPLETE']);
  if (tg) rows.unshift(['Target', primary ? `${cap(tg.name)}, +${fmtMoney(tg.value)}${tg.extra ? `, extra files +${fmtMoney(tg.extra)}` : ''}` : `${cap(tg.name)}: missed`]);
  if (chal.length) rows.push(['Challenges', `${chal.filter(c => c.ok).length} of ${chal.length} done${chalSum ? `, +${fmtMoney(chalSum)}` : ''}`]);
  const reel = logList.slice().sort((a, b) => b.w - a.w || a.t - b.t).slice(0, 5).sort((a, b) => a.t - b.t);
  let tip = '';
  if (!escaped) tip = 'Tip: once the alarm goes off, head for the truck. The back alley exit stays open longest.';
  else if (tg && !primary) tip = 'Tip: the job only counts once the main objective is done.';
  else if (take === 0) tip = 'Tip: you need at least one bag in the truck to pass the job.';
  else if (tg && stars === 1) tip = 'Tip: 2 stars needs the whole crew out. 3 stars also needs no alarm.';
  else if (tg && stars === 2) tip = 'Tip: 3 stars needs a getaway with no alarm at all.';
  else if (stars === 1) tip = 'Tip: 2 stars needs more than half the loot. 3 stars needs every bag and the whole crew.';
  else if (stars === 2) tip = 'Tip: 3 stars needs every bag in the truck and nobody left behind.';
  else if (!ghostRun && levelIdx >= 1) tip = 'Tip: finish with no knockouts and no alarm for a ghost bonus.';
  showEnd({ stamp, tone, total, stars, rows, chal, reel, tip, best: total > prevBest && total > 0, cut, stash: prog.cash, stashBefore: prog.cash - cut, daily: isDaily,
    next: !isDaily && stars > 0 && (level.endless || levelIdx <= JOB_COUNT - 1), unlockedNew: !isDaily && stars > 0 && (before.unlocked || 0) < prog.unlocked });
  if (escaped && take > 0) Sound.sfx.win(); else Sound.sfx.lose();
  Ads.gameplay(false);
}

/* ---------- rendering: setup and helpers ---------- */
const app = document.getElementById('app');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const mini = document.getElementById('minimap');
const mctx = mini.getContext('2d');
const mmBase = document.createElement('canvas');
let cssW = 1, cssH = 1, dpr = 1;
const view = { x: 20 * TILE, y: 14 * TILE, scale: 1 };

function rr(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function circ(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
function shadow(x, y, rx, ry) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); }
function star(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  ctx.closePath(); ctx.fill();
}
function tag(x, y, text, color, size) {
  text = String(text).toUpperCase();
  ctx.font = `${size}px ${FD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1d2033'; ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}
function ring(x, y, r, p, col) {
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(12,22,42,0.7)'; circ(x, y, r); ctx.stroke();
  ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(p, 0, 1)); ctx.stroke();
}
function drawRadioCall(g) {
  const c = g.call, left = clamp(1 - (c.t - c.delay) / c.dur, 0, 1), can = game.radioFakes > 0;
  const col = !can ? '#ff4d4d' : left < 0.35 ? '#ff8c3c' : '#ffd35c';
  ring(g.x, g.y, g.r + 13, left, col);
  const s = 1 + Math.sin(game.time * 12) * 0.07;
  ctx.save(); ctx.translate(g.x + g.r + 19, g.y - 18); ctx.scale(s, s);
  if (can) {
    const k = (game.time * 1.6) % 1;
    ctx.lineWidth = 2; ctx.strokeStyle = col;
    for (let j = 0; j < 2; j++) { const q = (k + j * 0.5) % 1; ctx.globalAlpha = 1 - q; ctx.beginPath(); ctx.arc(3.5, -15, 4 + q * 9, -Math.PI * 0.8, -Math.PI * 0.2); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#1d2033'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(3.5, -8); ctx.lineTo(3.5, -15); ctx.stroke();
  ctx.fillStyle = col; rr(-7, -9, 14, 18, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1d2033'; rr(-4, -5.5, 8, 5, 1.2); ctx.fill();
  for (let i = -1; i <= 1; i++) { circ(i * 2.8, 4, 1.1); ctx.fill(); }
  ctx.restore();
}
function led(x, y, col) { ctx.fillStyle = col; circ(x, y, 2.6); ctx.fill(); ctx.globalAlpha = 0.3; circ(x, y, 6); ctx.fill(); ctx.globalAlpha = 1; }

/* ---------- tiles ---------- */

/* ---------- the world, painted once per job into an offscreen canvas ---------- */
let BGS = settings.lowGraphics ? 1 : 2;
const bgCv = document.createElement('canvas'), bg = bgCv.getContext('2d');
const monitors = [];
const THEMES = [
  { marble: ['#ece5d6', '#e2dac9'], vein: 'rgba(150,128,100,0.22)', grout: '#c9bda7', wood: '#a67449', woodDark: '#80552f', carpet: '#6f7d8c', office: '#4f5869', wall: '#cfc7b9', wallTop: '#e2dccf', wallEdge: '#80786c', rug: '#7a2230', rugEdge: '#caa45a' },
  { marble: ['#e7e9ec', '#dbdee3'], vein: 'rgba(110,120,135,0.22)', grout: '#c1c6cd', wood: '#8f6a4c', woodDark: '#6a4d37', carpet: '#5d6b62', office: '#434b57', wall: '#c7ccd3', wallTop: '#dfe2e7', wallEdge: '#767c86', rug: '#1f3b63', rugEdge: '#c9cfd8' },
  { marble: ['#e8e0d2', '#dbd1c0'], vein: 'rgba(130,110,85,0.24)', grout: '#c2b6a1', wood: '#9a6b44', woodDark: '#744e30', carpet: '#6e6a5e', office: '#4b4f55', wall: '#cbc0ae', wallTop: '#ded5c6', wallEdge: '#7d7364', rug: '#2f5a4a', rugEdge: '#d9c089' },
  { marble: ['#f2ede5', '#e7e0d4'], vein: 'rgba(160,140,120,0.2)', grout: '#d1c7b7', wood: '#7b4e33', woodDark: '#5a3822', carpet: '#6a5363', office: '#4a4150', wall: '#d8cfc2', wallTop: '#ebe4d9', wallEdge: '#857c70', rug: '#4a1f3a', rugEdge: '#d4b06a' },
  { marble: ['#dadbdd', '#cecfd2'], vein: 'rgba(100,100,110,0.24)', grout: '#b6b8bc', wood: '#6e5a48', woodDark: '#4f4032', carpet: '#47515f', office: '#3b414b', wall: '#b5b9c0', wallTop: '#cdd0d5', wallEdge: '#696e76', rug: '#262a33', rugEdge: '#b08d57' },
  { marble: ['#e8ecf2', '#dce2ea'], vein: 'rgba(90,110,140,0.2)', grout: '#c1c9d4', wood: '#5d4a3c', woodDark: '#3f3128', carpet: '#3b4d66', office: '#2d3848', wall: '#c1c8d2', wallTop: '#dbe0e8', wallEdge: '#687180', rug: '#17324f', rugEdge: '#7fb2d9' },
  { marble: ['#f3f6f6', '#e6eded'], vein: 'rgba(60,150,150,0.22)', grout: '#c6d4d4', wood: '#7a5a44', woodDark: '#56402f', carpet: '#2e5b60', office: '#2b4346', wall: '#ccd9da', wallTop: '#e3ecec', wallEdge: '#6c8182', rug: '#0f4c5c', rugEdge: '#9ee7e1' },
  { marble: ['#e2e8dd', '#d5dccf'], vein: 'rgba(80,110,80,0.22)', grout: '#bac4b4', wood: '#6b5b3e', woodDark: '#4c402a', carpet: '#3e5944', office: '#334539', wall: '#bfc8b8', wallTop: '#d7ded1', wallEdge: '#687362', rug: '#1e4d2b', rugEdge: '#d6b86a' },
];
function hsh(x, y, s) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul((s | 0) + 1, 982451653); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function bR(c, x, y, w, h) { bg.fillStyle = c; bg.fillRect(x, y, w, h); }
function bRR(x, y, w, h, r) { bg.beginPath(); bg.moveTo(x + r, y); bg.arcTo(x + w, y, x + w, y + h, r); bg.arcTo(x + w, y + h, x, y + h, r); bg.arcTo(x, y + h, x, y, r); bg.arcTo(x, y, x + w, y, r); bg.closePath(); }
function bC(x, y, r) { bg.beginPath(); bg.arc(x, y, r, 0, TAU); }
function speck(px, py, n, seed, dark, light) {
  for (let i = 0; i < n; i++) { bg.fillStyle = (i & 1) ? dark : light; bg.fillRect(px + hsh(px + i, py, seed + i) * 31, py + hsh(py + i, px, seed + 31 * i) * 31, 1.2, 1); }
}
const isWallC = c => c === '#' || c === 'S' || c === 'H';
function shade(x, y, w, h, r) { bg.fillStyle = 'rgba(0,0,0,0.22)'; bRR(x + 2, y + 3, w, h, r || 3); bg.fill(); }
function aoEdge(px, py, dir, a, d) {
  const T = TILE; let g;
  if (dir === 0) g = bg.createLinearGradient(0, py, 0, py + d);
  else if (dir === 2) g = bg.createLinearGradient(0, py + T, 0, py + T - d);
  else if (dir === 3) g = bg.createLinearGradient(px, 0, px + d, 0);
  else g = bg.createLinearGradient(px + T, 0, px + T - d, 0);
  g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); bg.fillStyle = g;
  if (dir === 0) bg.fillRect(px, py, T, d); else if (dir === 2) bg.fillRect(px, py + T - d, T, d); else if (dir === 3) bg.fillRect(px, py, d, T); else bg.fillRect(px + T - d, py, d, T);
}
/* floors */
function pAsphalt(px, py, x, y) { bR('#3a3d43', px, py, 32, 32); speck(px, py, 14, x * 7 + y * 13, 'rgba(0,0,0,0.28)', 'rgba(255,255,255,0.07)'); if (hsh(x, y, 5) < 0.07) { bg.fillStyle = 'rgba(0,0,0,0.13)'; bRR(px + 4, py + 7, 18, 12, 5); bg.fill(); } }
function pWalk(px, py, x, y) {
  const t = Math.round(hsh(x, y, 9) * 12 - 6);
  bR(`rgb(${201 + t},${196 + t},${185 + t})`, px, py, 32, 32); speck(px, py, 10, x * 3 + y, 'rgba(0,0,0,0.09)', 'rgba(255,255,255,0.14)');
  bR('rgba(90,85,75,0.35)', px, py + 31, 32, 1); bR('rgba(90,85,75,0.35)', px + 31, py, 1, 32);
  if (hsh(x, y, 21) < 0.08) { bg.strokeStyle = 'rgba(80,75,65,0.35)'; bg.lineWidth = 0.7; bg.beginPath(); bg.moveTo(px + 5, py + 8); bg.lineTo(px + 14, py + 15); bg.lineTo(px + 12, py + 24); bg.stroke(); }
}
function pGrass(px, py, x, y) { bR('#557f3b', px, py, 32, 32); speck(px, py, 24, x + y * 9, 'rgba(20,50,10,0.3)', 'rgba(170,220,120,0.25)'); }
function pMarble(px, py, x, y, th) {
  const sx = x >> 1, sy = y >> 1;
  bR(th.marble[(sx + sy) & 1], px, py, 32, 32);
  bg.save(); bg.beginPath(); bg.rect(px, py, 32, 32); bg.clip();
  const ox = sx * 64, oy = sy * 64; bg.strokeStyle = th.vein; bg.lineWidth = 0.9;
  for (let v = 0; v < 2; v++) { bg.beginPath(); bg.moveTo(ox + hsh(sx, sy, 3 + v) * 64, oy); bg.bezierCurveTo(ox + hsh(sx, sy, 7 + v) * 64, oy + 22, ox + hsh(sx, sy, 11 + v) * 64, oy + 42, ox + hsh(sx, sy, 13 + v) * 64, oy + 64); bg.stroke(); }
  bg.restore();
  bg.fillStyle = th.grout; if (!(x & 1)) bg.fillRect(px, py, 1, 32); if (!(y & 1)) bg.fillRect(px, py, 32, 1);
  bR('rgba(255,255,255,0.06)', px, py + 1, 32, 2);
}
function pWood(px, py, x, y, th) {
  bR(th.wood, px, py, 32, 32);
  for (let i = 0; i < 4; i++) {
    const yy = py + i * 8, j = hsh(x, y * 4 + i, 17);
    bR(`rgba(${j < 0.5 ? '0,0,0' : '255,255,255'},${0.04 + j * 0.05})`, px, yy, 32, 8);
    bR('rgba(40,22,8,0.35)', px, yy + 7.4, 32, 0.8); bR('rgba(40,22,8,0.35)', px + ((x * 13 + i * 11) % 4) * 8 + 4, yy, 0.8, 8);
  }
}
function pCarpet(px, py, x, y, col) { bR(col, px, py, 32, 32); speck(px, py, 30, x * 11 + y * 5, 'rgba(0,0,0,0.16)', 'rgba(255,255,255,0.08)'); if (!(x & 1)) bR('rgba(0,0,0,0.05)', px, py, 1, 32); if (!(y & 1)) bR('rgba(0,0,0,0.05)', px, py, 32, 1); }
function pChecker(px, py, x, y) { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) bR(((x * 2 + i + y * 2 + j) & 1) ? '#cfc8b8' : '#e3ddd0', px + i * 16, py + j * 16, 16, 16); speck(px, py, 8, x + y * 3, 'rgba(0,0,0,0.06)', 'rgba(255,255,255,0.1)'); }
function pConcrete(px, py, x, y) { bR('#a3a098', px, py, 32, 32); speck(px, py, 22, x * 5 + y * 17, 'rgba(0,0,0,0.13)', 'rgba(255,255,255,0.1)'); if (x % 3 === 0) bR('rgba(0,0,0,0.12)', px, py, 1, 32); if (y % 3 === 0) bR('rgba(0,0,0,0.12)', px, py, 32, 1); }
function pSteel(px, py) {
  const g = bg.createLinearGradient(px, py, px + 32, py + 32); g.addColorStop(0, '#9da4ac'); g.addColorStop(1, '#838a93');
  bg.fillStyle = g; bg.fillRect(px, py, 32, 32);
  bR('rgba(255,255,255,0.2)', px, py, 32, 1); bR('rgba(255,255,255,0.2)', px, py, 1, 32); bR('rgba(0,0,0,0.25)', px, py + 31, 32, 1); bR('rgba(0,0,0,0.25)', px + 31, py, 1, 32);
  bg.fillStyle = 'rgba(40,44,50,0.5)'; for (const [a, b] of [[4, 4], [28, 4], [4, 28], [28, 28]]) { bC(px + a, py + b, 1.3); bg.fill(); }
}
/* furniture */
function fCounter(px, py, x, th) {
  shade(px, py + 6, 32, 20, 2); bR(th.woodDark, px, py + 6, 32, 20); bR(th.wood, px, py + 6, 32, 16); bR('rgba(255,255,255,0.14)', px, py + 6, 32, 1.5);
  bR('rgba(170,210,235,0.6)', px, py + 23, 32, 3); bR('rgba(255,255,255,0.7)', px, py + 23, 32, 0.8);
  if (x % 2 === 0) { bR('#20242b', px + 9, py + 8, 14, 5); bR('#5fb7e8', px + 10, py + 9, 12, 1.5); bR('#d6d8dc', px + 10, py + 15, 12, 3); }
  else { bR('#f3f0e8', px + 8, py + 10, 9, 7); bR('#e6e1d6', px + 19, py + 11, 6, 5); }
}
function fDesk(px, py, x) {
  bg.fillStyle = '#2c3038'; bC(px + 16, py + 5, 6); bg.fill(); bR('#3a3f49', px + 10, py - 1, 12, 3);
  shade(px + 2, py + 7, 28, 22, 3); bR('#b8a07e', px + 2, py + 7, 28, 22); bR('rgba(255,255,255,0.16)', px + 2, py + 7, 28, 1.5); bR('rgba(0,0,0,0.18)', px + 2, py + 27, 28, 1.5);
  bR('#d8dade', px + 10, py + 12, 12, 3.5); bR('#1f2229', px + 8, py + 18, 16, 5); bR('#63b5e6', px + 9, py + 19, 14, 1.6);
  if (x % 2) bR('#f2efe8', px + 24, py + 10, 5, 7); else { bg.fillStyle = '#c8553d'; bC(px + 26, py + 13, 2.2); bg.fill(); }
}
function fMonitors(px, py) {
  shade(px + 2, py + 1, 26, 30, 3); bR('#2b323d', px + 2, py + 1, 26, 30); bR('rgba(255,255,255,0.08)', px + 2, py + 1, 26, 1.5);
  const sx = SPEC.S.dir > 0 ? px + 3 : px + 21;
  for (const yy of [py + 4, py + 17]) { bR('#0f1319', sx, yy, 8, 11); monitors.push([sx + 1.5, yy + 1.5, 5, 8]); }
  bR('#c9ccd2', SPEC.S.dir > 0 ? px + 14 : px + 8, py + 10, 8, 3); bg.fillStyle = '#3a3f49'; bC(SPEC.S.dir > 0 ? px + 25 : px + 7, py + 16, 5); bg.fill();
}
function fKitchen(px, py, x) {
  shade(px, py + 2, 32, 23, 2); bR('#dcd7cd', px, py + 2, 32, 23); bR('#f0ece4', px, py + 2, 32, 2); bR('rgba(0,0,0,0.15)', px, py + 24, 32, 1);
  const k = x % 3;
  if (k === 0) { bg.fillStyle = '#b9c0c8'; bRR(px + 7, py + 6, 18, 12, 3); bg.fill(); bR('#8e969f', px + 15, py + 4, 2, 4); }
  else if (k === 1) { bR('#262a31', px + 9, py + 5, 14, 13); bg.fillStyle = '#ff5a4d'; bC(px + 19, py + 8, 1.2); bg.fill(); bR('#6b4a33', px + 12, py + 13, 5, 4); }
  else { bR('#e9e9ea', px + 6, py + 5, 20, 12); bR('#3a3f47', px + 8, py + 7, 12, 8); }
}
function fTable(px, py) {
  bg.fillStyle = 'rgba(0,0,0,0.2)'; bC(px + 18, py + 19, 12); bg.fill();
  for (const [a, b] of [[16, 2], [16, 30], [2, 16], [30, 16]]) { bg.fillStyle = '#4a4f59'; bC(px + a, py + b, 4.5); bg.fill(); }
  bg.fillStyle = '#8b6a4d'; bC(px + 16, py + 16, 11); bg.fill(); bg.fillStyle = 'rgba(255,255,255,0.13)'; bC(px + 13, py + 13, 6); bg.fill();
  bg.fillStyle = '#f1efe9'; bC(px + 20, py + 18, 2.5); bg.fill();
}
function fSofa(px, py, x, y) {
  const left = isWallC(tileAt(x - 1, y));
  shade(px + 3, py + 1, 26, 30, 5); bg.fillStyle = '#4b3a34'; bRR(px + 3, py + 1, 26, 30, 5); bg.fill();
  bg.fillStyle = '#6d544a'; bRR(left ? px + 9 : px + 5, py + 3, 18, 26, 4); bg.fill(); bR('rgba(0,0,0,0.22)', left ? px + 9 : px + 5, py + 16, 18, 1);
}
function fPlant(px, py, x, y) {
  const cx = px + 16, cy = py + 16;
  bg.fillStyle = 'rgba(0,0,0,0.22)'; bC(cx + 2, cy + 3, 10); bg.fill();
  bg.fillStyle = '#a95d3a'; bC(cx, cy, 8.5); bg.fill(); bg.fillStyle = '#4a3326'; bC(cx, cy, 6.5); bg.fill();
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + hsh(x, y, i) * 0.6, L = 9 + hsh(y, x, i) * 4;
    bg.fillStyle = i % 2 ? '#3f7a3a' : '#58984a'; bg.beginPath(); bg.ellipse(cx + Math.cos(a) * L * 0.55, cy + Math.sin(a) * L * 0.55, L * 0.55, 3.2, a, 0, TAU); bg.fill();
  }
  bg.fillStyle = '#72b65e'; bC(cx, cy, 3); bg.fill();
}
function fBoxes(px, py) {
  bR('#979da5', px, py, 32, 32);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const bx = px + 1 + i * 10.3, by = py + 1 + j * 10.3;
    bR('#b8bec6', bx, by, 9.3, 9.3); bR('rgba(0,0,0,0.3)', bx, by + 8.6, 9.3, 0.8); bR('rgba(255,255,255,0.4)', bx, by, 9.3, 0.7);
    bg.fillStyle = '#5e646c'; bC(bx + 6.5, by + 4.6, 0.9); bg.fill();
  }
  bR('rgba(0,0,0,0.35)', px, py + 30, 32, 2);
}
function fCabinet(px, py) { shade(px + 5, py + 3, 22, 26, 2); bR('#8d949e', px + 5, py + 3, 22, 26); bR('rgba(255,255,255,0.2)', px + 5, py + 3, 22, 1.5); for (let i = 0; i < 3; i++) { bR('rgba(0,0,0,0.25)', px + 5, py + 11 + i * 7, 22, 1); bR('#d7dbe0', px + 13, py + 6 + i * 7, 6, 1.6); } }
function fPillar(px, py, z, th) {
  if (z === 'hall' || z === 'vault') {
    shade(px + 3, py + 3, 26, 26, 2); bR('#a57a4a', px + 3, py + 3, 26, 26); bg.strokeStyle = '#7a5530'; bg.lineWidth = 2; bg.strokeRect(px + 4, py + 4, 24, 24);
    bg.beginPath(); bg.moveTo(px + 5, py + 5); bg.lineTo(px + 27, py + 27); bg.moveTo(px + 27, py + 5); bg.lineTo(px + 5, py + 27); bg.stroke(); bR('rgba(255,255,255,0.15)', px + 4, py + 4, 24, 1.5); return;
  }
  if (z === 'lobby') {
    shade(px + 3, py + 3, 26, 26, 3); bR(th.wallTop, px + 3, py + 3, 26, 26); bR('rgba(0,0,0,0.12)', px + 3, py + 27, 26, 2);
    const g = bg.createRadialGradient(px + 12, py + 11, 2, px + 16, py + 16, 12); g.addColorStop(0, '#ffffff'); g.addColorStop(1, th.marble[1]);
    bg.fillStyle = g; bC(px + 16, py + 16, 11); bg.fill(); bg.strokeStyle = 'rgba(0,0,0,0.2)'; bg.lineWidth = 1; bg.stroke(); return;
  }
  shade(px + 4, py + 4, 24, 24, 2);
  const g = bg.createLinearGradient(px, py, px + 32, py + 32); g.addColorStop(0, '#d6d3cc'); g.addColorStop(1, '#aeaaa2');
  bg.fillStyle = g; bg.fillRect(px + 4, py + 4, 24, 24); bg.strokeStyle = 'rgba(0,0,0,0.25)'; bg.lineWidth = 1; bg.strokeRect(px + 4.5, py + 4.5, 23, 23);
}
/* ---------- district floors and props ---------- */
function pEpoxy(px, py, x, y) {
  bR((x >> 1) + (y >> 1) & 1 ? '#3d6a50' : '#416f54', px, py, TILE, TILE);
  if (!(x & 1) && !(y & 1)) bR('rgba(255,255,255,0.05)', px + 2, py + 2, TILE * 2 - 4, 2);
  speck(px, py, 3, x * 7 + y * 13, 'rgba(0,0,0,0.1)', 'rgba(255,255,255,0.05)');
}
function pGallery(px, py, x, y) {
  bR((x + y) & 1 ? '#2c3145' : '#30364b', px, py, TILE, TILE);
  bR('rgba(255,255,255,0.045)', px + 3, py + 3, TILE - 6, 2); bR('rgba(0,0,0,0.18)', px, py + TILE - 1, TILE, 1);
}
function pServerFloor(px, py, x, y) {
  bR('#3a4557', px, py, TILE, TILE); bg.strokeStyle = 'rgba(0,0,0,0.32)'; bg.lineWidth = 1; bg.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  if ((x * 3 + y) % 4 === 0) { bg.fillStyle = 'rgba(0,0,0,0.28)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { bC(px + 5.5 + i * 7, py + 5.5 + j * 7, 1.2); bg.fill(); } }
}
function fRack(px, py, x, y) {
  shade(px + 3, py + 2, 26, 28, 2); bR('#1c2230', px + 3, py + 2, 26, 28); bR('#2a3242', px + 5, py + 4, 22, 24);
  for (let i = 0; i < 5; i++) { bR('#12161f', px + 6, py + 5 + i * 5, 20, 3); bR(hsh(x, y + i, 4) < 0.5 ? '#4fdcb0' : '#5fb8ff', px + 8 + Math.floor(hsh(x + i, y, 2) * 14), py + 6 + i * 5, 2, 1.5); }
}
function fCase(px, py, x, y) {
  shade(px + 3, py + 5, 26, 24, 2); bR('#6b5a48', px + 3, py + 20, 26, 9); bR('#4f4234', px + 3, py + 27, 26, 2);
  bR('rgba(190,235,255,0.32)', px + 4, py + 5, 24, 16); bg.strokeStyle = 'rgba(225,245,255,0.75)'; bg.lineWidth = 1.2; bg.strokeRect(px + 4.5, py + 5.5, 23, 15);
  const cols = ['#ff8fc7', '#6fd3ff', '#5fe3a1', '#ffd35c'];
  for (let i = 0; i < 3; i++) { bg.fillStyle = cols[Math.floor(hsh(x + i, y, 7) * 4)]; bC(px + 9 + i * 7, py + 15, 2.4); bg.fill(); }
}
function fPedestal(px, py) {
  shade(px + 5, py + 6, 22, 22, 3); bR('#d8d3c8', px + 5, py + 10, 22, 18); bR('#b9b3a6', px + 5, py + 24, 22, 4); bR('rgba(255,255,255,0.4)', px + 6, py + 11, 20, 2);
}
function fConsole(px, py) {
  shade(px + 3, py + 4, 26, 24, 2); bR('#27303f', px + 3, py + 4, 26, 24); bR('#151b25', px + 6, py + 7, 20, 11); bR('#3a4557', px + 6, py + 21, 20, 4);
}
function fCrate(px, py, x, y) {
  shade(px + 2, py + 3, 28, 27, 2); const c = hsh(x, y, 5) < 0.5 ? '#b58550' : '#9f7445';
  bR(c, px + 2, py + 3, 28, 27); bg.strokeStyle = 'rgba(60,35,15,0.7)'; bg.lineWidth = 2; bg.strokeRect(px + 3, py + 4, 26, 25);
  bR('rgba(60,35,15,0.55)', px + 3, py + 15, 26, 2); bR('rgba(255,255,255,0.14)', px + 3, py + 4, 26, 1.5);
  bg.font = `900 6px ${FB}`; bg.fillStyle = 'rgba(40,20,5,0.55)'; bg.textAlign = 'center'; bg.textBaseline = 'middle'; bg.fillText(hsh(x, y, 9) < 0.5 ? 'FRAGILE' : 'CARGO', px + 16, py + 10);
}
function fMachine(px, py, x, y) {
  shade(px + 2, py + 3, 28, 27, 2); bR('#6f7a84', px + 2, py + 3, 28, 27); bR('#56616b', px + 2, py + 24, 28, 6);
  bR('#2f6b4a', px + 5, py + 6, 22, 9); bR('#9fe0b8', px + 7, py + 8, 6 + Math.floor(hsh(x, y, 3) * 10), 2);
  bg.fillStyle = '#3c454e'; bC(px + 10, py + 21, 3.5); bg.fill(); bC(px + 22, py + 21, 3.5); bg.fill();
}
function sideDecor() {
  const sd = SPEC.side; if (!sd) return;
  const T = TILE, ox = sd.ox * T, y0 = sd.y * T, h = sd.h * T;
  if (sd.h === 2) {
    bg.save(); bg.beginPath(); bg.rect(ox, y0 - 4, T, h + 8); bg.clip();
    bR('#e8c547', ox, y0 - 4, T, h + 8); bg.fillStyle = '#1d2033';
    for (let i = -2; i < 8; i++) { bg.beginPath(); bg.moveTo(ox, y0 - 4 + i * 12); bg.lineTo(ox + T, y0 - 4 + i * 12 + 12); bg.lineTo(ox + T, y0 + 2 + i * 12 + 12); bg.lineTo(ox, y0 + 2 + i * 12); bg.closePath(); bg.fill(); }
    bg.restore();
  } else { bR('#d7dbe2', ox + (sd.dir > 0 ? 2 : T - 8), y0 + 4, 6, 10); bR('#3a4557', ox + (sd.dir > 0 ? 3 : T - 7), y0 + 6, 4, 4); }
}
function fHedge(px, py, x, y) {
  for (let i = 0; i < 4; i++) {
    const r = 7 + hsh(x + i, y, 3) * 4, cx = px + 6 + hsh(x, y, i) * 20, cy = py + 6 + hsh(y, x, i + 9) * 20;
    bg.fillStyle = 'rgba(0,0,0,0.2)'; bC(cx + 2, cy + 2, r); bg.fill();
    const g = bg.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 1, cx, cy, r); g.addColorStop(0, '#6fae57'); g.addColorStop(1, '#3d6e34'); bg.fillStyle = g; bC(cx, cy, r); bg.fill();
  }
}
function fDumpster(px, py, x, y) {
  const l = tileAt(x - 1, y) === 'u', r = tileAt(x + 1, y) === 'u', x0 = px + (l ? 0 : 3), x1 = px + 32 - (r ? 0 : 3);
  bR('rgba(0,0,0,0.25)', x0 + 2, py + 6, x1 - x0, 24); bR('#2e5b43', x0, py + 4, x1 - x0, 24); bR('#3b7055', x0, py + 4, x1 - x0, 3); bR('rgba(0,0,0,0.3)', x0, py + 15, x1 - x0, 1);
}
function trees() {
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
    let all = true; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (tileAt(x + i, y + j) !== '%') all = false;
    if (!all) continue;
    const cx = (x + 0.5) * TILE, cy = (y + 0.5) * TILE, r = TILE * 1.35;
    bg.fillStyle = 'rgba(0,0,0,0.25)'; bC(cx + 6, cy + 8, r); bg.fill();
    const g = bg.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r); g.addColorStop(0, '#80c063'); g.addColorStop(0.7, '#4c8a3f'); g.addColorStop(1, '#2f5e2c');
    bg.fillStyle = g; bC(cx, cy, r); bg.fill();
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; bg.fillStyle = 'rgba(255,255,255,0.06)'; bC(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.32); bg.fill(); }
  }
}
function paintWalls(th) {
  const T = TILE, nearDoor = ['B', 'F', 'K', 'V', 'S', 'Q', 'E', 'L'];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const c = grid[y][x]; if (!isWallC(c)) continue;
    const px = x * T, py = y * T, outer = x === BX0 || x === BX1 || y === BY0 || y === BY1;
    bR(outer ? th.wall : th.wallTop, px, py, T, T); speck(px, py, 6, x * 3 + y * 7, 'rgba(0,0,0,0.05)', 'rgba(255,255,255,0.12)');
    const nb = (xx, yy) => isWallC(tileAt(xx, yy));
    bg.fillStyle = th.wallEdge;
    if (!nb(x, y - 1)) bg.fillRect(px, py, T, 2);
    if (!nb(x, y + 1)) bg.fillRect(px, py + T - 2, T, 2);
    if (!nb(x - 1, y)) bg.fillRect(px, py, 2, T);
    if (!nb(x + 1, y)) bg.fillRect(px + T - 2, py, 2, T);
    if (!nb(x, y - 1)) bR('rgba(255,255,255,0.4)', px + 2, py + 2, T - 4, 1);
    if (outer && c === '#' && (x + y) % 3 === 0) {
      const corner = (x === BX0 || x === BX1) && (y === BY0 || y === BY1);
      const adj = [tileAt(x - 1, y), tileAt(x + 1, y), tileAt(x, y - 1), tileAt(x, y + 1)];
      if (!corner && !adj.some(n => nearDoor.includes(n)) && !(SPEC.atms || []).includes(x)) {
        if (y === BY0 || y === BY1) { bR('rgba(110,165,205,0.92)', px + 4, py + 11, T - 8, 10); bR('rgba(255,255,255,0.55)', px + 6, py + 13, T - 16, 1.5); }
        else { bR('rgba(110,165,205,0.92)', px + 11, py + 4, 10, T - 8); bR('rgba(255,255,255,0.55)', px + 13, py + 6, 1.5, T - 16); }
      }
    }
  }
  for (const ax of SPEC.atms || []) {
    if (tileAt(ax, BY1) !== '#') continue;
    const px = ax * T, py = BY1 * T;
    bR('rgba(0,0,0,0.3)', px + 8, py + T - 1, T - 12, 8); bR('#3b4250', px + 6, py + T - 6, T - 12, 10); bR('#79d0ff', px + 10, py + T - 4, T - 20, 4); bR('#ffd35c', px + 12, py + T + 2, 8, 1.5);
  }
}
function roadMarks() {
  const T = TILE, cw0 = (SPEC.F.x - 0.7) * T, cw1 = (SPEC.F.x + 2.7) * T;
  bg.fillStyle = '#e8c547';
  for (let x = 3.4 * T; x < MW * T; x += 30) { bg.fillRect(x, T - 1.5, 16, 3); if (x + 16 < cw0 || x > cw1) bg.fillRect(x, 28.5 * T - 1.5, 16, 3); }
  for (let y = 2.4 * T; y < 26.8 * T; y += 30) bg.fillRect(1.5 * T - 1.5, y, 3, 16);
  bg.fillStyle = 'rgba(240,240,232,0.5)';
  bg.fillRect(3 * T, 27 * T + 3, (MW - 3) * T, 2); bg.fillRect(3 * T, 2 * T - 5, (MW - 3) * T, 2); bg.fillRect(3 * T - 5, 2 * T, 2, 25 * T);
  bg.fillStyle = 'rgba(245,245,238,0.88)';
  for (let x = cw0 + 3; x < cw1 - 6; x += 16) bg.fillRect(x, 27 * T + 8, 9, 3 * T - 14);
  for (const [mx, my] of [[9.5, 0.95], [30.5, 28.6], [1.4, 10]]) {
    bg.fillStyle = '#2d3035'; bC(mx * T, my * T, 9); bg.fill(); bg.strokeStyle = 'rgba(255,255,255,0.09)'; bg.lineWidth = 1;
    for (let r = 3; r < 9; r += 3) { bC(mx * T, my * T, r); bg.stroke(); }
  }
}
function curbs() {
  const T = TILE, road = (x, y) => tileAt(x, y) === '=';
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const c = grid[y][x]; if (c !== ',' && c !== 'u' && c !== '%') continue;
    const px = x * T, py = y * T;
    if (road(x, y - 1)) { bR('#dcd8ce', px, py, T, 3); bR('rgba(0,0,0,0.4)', px, py, T, 1); }
    if (road(x, y + 1)) { bR('#dcd8ce', px, py + T - 3, T, 3); bR('rgba(0,0,0,0.4)', px, py + T - 1, T, 1); }
    if (road(x - 1, y)) { bR('#dcd8ce', px, py, 3, T); bR('rgba(0,0,0,0.4)', px, py, 1, T); }
    if (road(x + 1, y)) { bR('#dcd8ce', px + T - 3, py, 3, T); bR('rgba(0,0,0,0.4)', px + T - 1, py, 1, T); }
  }
}
function paintRug(th) {
  const r = SPEC.rug; if (!r) return;
  const T = TILE, x0 = r.x0 * T + 6, y0 = r.y0 * T + 6, w = (r.x1 - r.x0 + 1) * T - 12, h = (r.y1 - r.y0 + 1) * T - 12;
  bR('rgba(0,0,0,0.15)', x0 + 2, y0 + 3, w, h); bR(th.rug, x0, y0, w, h);
  bg.strokeStyle = th.rugEdge; bg.lineWidth = 3; bg.strokeRect(x0 + 5, y0 + 5, w - 10, h - 10); bg.lineWidth = 1; bg.strokeRect(x0 + 10, y0 + 10, w - 20, h - 20);
  const cx = x0 + w / 2, cy = y0 + h / 2, rr0 = Math.min(w, h) * 0.24;
  bg.lineWidth = 2; bC(cx, cy, rr0); bg.stroke();
  bg.font = `900 ${Math.round(rr0 * 1.1)}px ${FB}`; bg.fillStyle = th.rugEdge; bg.textAlign = 'center'; bg.textBaseline = 'middle'; bg.fillText('$', cx, cy + 1);
}
function streetStuff() {
  const T = TILE;
  for (const [lx, ly] of STREET_LAMPS) { bg.fillStyle = 'rgba(0,0,0,0.28)'; bC(lx * T + 2, ly * T + 3, 5); bg.fill(); bg.fillStyle = '#3c4048'; bC(lx * T, ly * T, 4); bg.fill(); bg.fillStyle = '#ece6cd'; bC(lx * T, ly * T, 2); bg.fill(); }
  const hx = SPEC.F.x > 20 ? 9.5 : 30.5, bx = SPEC.F.x > 20 ? 12.5 : 27.5;
  bg.fillStyle = 'rgba(0,0,0,0.25)'; bC(hx * T + 2, 26.3 * T + 2, 6); bg.fill(); bg.fillStyle = '#c9362f'; bC(hx * T, 26.3 * T, 5.5); bg.fill(); bg.fillStyle = '#e8574d'; bC(hx * T - 1, 26.3 * T - 1, 2.5); bg.fill();
  bR('rgba(0,0,0,0.25)', bx * T - 5, 26.1 * T - 3, 15, 12); bR('#3f4a3f', bx * T - 7, 26.1 * T - 6, 14, 14); bR('#56655a', bx * T - 7, 26.1 * T - 6, 14, 3);
}
function paintLabels() {
  bg.textAlign = 'center'; bg.textBaseline = 'middle';
  for (const l of SPEC.labels) { bg.font = `900 ${l.s}px ${FB}`; bg.fillStyle = l.c; bg.fillText(l.t, l.x * TILE, l.y * TILE); }
  bg.font = `900 13px ${FB}`; bg.fillStyle = 'rgba(255,255,255,0.15)'; bg.textAlign = 'left';
  bg.fillText('MAIN ST', 4 * TILE, 29.5 * TILE); bg.fillText('BACK ALLEY', 4 * TILE, 0.5 * TILE);
}
function buildBackground() {
  bgDirty = false; monitors.length = 0;
  const T = TILE, th = THEMES[SPEC.theme % THEMES.length], DF = SPEC.floors || {};
  bgCv.width = Math.round(MW * T * BGS); bgCv.height = Math.round(MH * T * BGS);
  bg.setTransform(BGS, 0, 0, BGS, 0, 0);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const c = grid[y][x], z = zoneOf(x, y), px = x * T, py = y * T;
    if (isWallC(c)) continue;
    if (c === '=') pAsphalt(px, py, x, y);
    else if (c === 'K' || c === 'V' || c === 'B' || c === 'F' || c === 'Q' || c === 'E' || c === 'L') { bR('#8a857c', px, py, T, T); bR('rgba(0,0,0,0.2)', px, py + 4, T, 2); bR('rgba(0,0,0,0.2)', px, py + T - 6, T, 2); }
    else if (z === 'out') { if (c === '%') pGrass(px, py, x, y); else pWalk(px, py, x, y); }
    else if (z === 'lobby') { if (c === 'w' || c === 't') pWood(px, py, x, y, th); else pMarble(px, py, x, y, th); }
    else if (z === 'staff') { if (DF.staff === 'concrete') pConcrete(px, py, x, y); else if (DF.staff === 'epoxy') pEpoxy(px, py, x, y); else pCarpet(px, py, x, y, th.carpet); }
    else if (z === 'office') pCarpet(px, py, x, y, th.office);
    else if (z === 'break') { if (DF.break === 'gallery') pGallery(px, py, x, y); else pChecker(px, py, x, y); }
    else if (z === 'hall') { if (DF.hall === 'server') pServerFloor(px, py, x, y); else pConcrete(px, py, x, y); }
    else if (z === 'vault') pSteel(px, py);
    else pWalk(px, py, x, y);
  }
  roadMarks(); curbs(); paintRug(th);
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
    if (isWallC(grid[y][x])) continue;
    const w = (xx, yy) => isWallC(tileAt(xx, yy)), px = x * T, py = y * T;
    if (zoneOf(x, y) !== 'out') { if (w(x, y - 1)) aoEdge(px, py, 0, 0.24, 9); if (w(x - 1, y)) aoEdge(px, py, 3, 0.17, 7); if (w(x + 1, y)) aoEdge(px, py, 1, 0.12, 6); if (w(x, y + 1)) aoEdge(px, py, 2, 0.08, 5); }
    else { if (w(x, y - 1)) aoEdge(px, py, 0, 0.32, 12); if (w(x - 1, y)) aoEdge(px, py, 3, 0.26, 10); }
  }
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const px = x * T, py = y * T;
    switch (grid[y][x]) {
      case 't': fCounter(px, py, x, th); break;
      case 'd': fDesk(px, py, x); break;
      case 'm': fMonitors(px, py); break;
      case 'k': fKitchen(px, py, x); break;
      case 'T': fTable(px, py); break;
      case 'o': fSofa(px, py, x, y); break;
      case 'p': fPlant(px, py, x, y); break;
      case 'x': fBoxes(px, py); break;
      case 'f': fCabinet(px, py); break;
      case 'P': fPillar(px, py, zoneOf(x, y), th); break;
      case '%': fHedge(px, py, x, y); break;
      case 'u': fDumpster(px, py, x, y); break;
      case 'r': fRack(px, py, x, y); break;
      case 'g': fCase(px, py, x, y); break;
      case 'D': fPedestal(px, py); break;
      case 'Z': fConsole(px, py); break;
      case 'C': fCrate(px, py, x, y); break;
      case 'M': fMachine(px, py, x, y); break;
    }
  }
  trees(); paintWalls(th); streetStuff(); sideDecor(); paintLabels();
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { bgDirty = true; });
function drawTiles(x0, x1, y0, y1) {
  if (bgDirty) buildBackground();
  const T = TILE, sx = x0 * T, sy = y0 * T, w = (x1 - x0 + 1) * T, h = (y1 - y0 + 1) * T;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bgCv, sx * BGS, sy * BGS, w * BGS, h * BGS, sx, sy, w, h);
}
function drawMarkings() {
  if (!monitors.length) return;
  const on = camerasOnline(), t = game.time;
  for (const [x, y, w, h] of monitors) {
    ctx.fillStyle = on ? `rgba(95,210,255,${0.7 + 0.2 * Math.sin(t * 3 + x)})` : '#1a222c'; ctx.fillRect(x, y, w, h);
    if (on) { ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(x, y + ((t * 8 + x) % h), w, 0.8); }
  }
}
const ROOFS = [[-7.6, -7.6, 55.2, 7], [-7.6, 30.6, 55.2, 6], [-7.6, 2.4, 7.2, 5.2], [-7.6, 8.2, 7.2, 8.6], [-7.6, 17.4, 7.2, 9], [40.4, 2.4, 7.2, 7], [40.4, 10, 7.2, 8], [40.4, 18.6, 7.2, 7.8]];
function drawOutside() {
  const T = TILE;
  ctx.fillStyle = '#34373d'; ctx.fillRect(-8 * T, -8 * T, (MW + 16) * T, (MH + 22) * T);
  ctx.fillStyle = '#3a3d43';
  for (const [x, w] of [[-8, 8], [MW, 8]]) { ctx.fillRect(x * T, 0, w * T, 2 * T); ctx.fillRect(x * T, 27 * T, w * T, 3 * T); }
  ctx.fillStyle = '#e8c547';
  for (let x = MW * T + 10; x < (MW + 8) * T; x += 30) { ctx.fillRect(x, T - 1.5, 16, 3); ctx.fillRect(x, 28.5 * T - 1.5, 16, 3); }
  for (const [x, y, w, h] of ROOFS) {
    ctx.fillStyle = '#5a5f68'; ctx.fillRect(x * T, y * T, w * T, h * T);
    ctx.fillStyle = '#646973'; ctx.fillRect(x * T + 6, y * T + 6, w * T - 12, h * T - 12);
    ctx.fillStyle = '#8b9098';
    for (let i = 0; i < Math.min(3, Math.floor(w / 3)); i++) { const ax = (x + 1.2 + i * 2.6) * T, ay = (y + h / 2 - 0.5) * T; ctx.fillRect(ax, ay, 26, 26); ctx.fillStyle = '#50555e'; circ(ax + 13, ay + 13, 8); ctx.fill(); ctx.fillStyle = '#8b9098'; }
  }
}

/* ---------- doors and terminals ---------- */
function drawDoorSlab(d, px, py, col, dark) {
  const T = TILE;
  if (d.locked) {
    ctx.fillStyle = col; ctx.fillRect(px + 1, py + 2, T - 2, T - 4);
    ctx.fillStyle = dark; ctx.fillRect(px + 1, py + T - 9, T - 2, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(px + 4, py + 5, T - 8, 3);
    led(px + T - 7, py + 10, '#ff4d4d');
    const p = Math.max(d.hack, d.smash);
    if (p > 0) { ctx.fillStyle = d.hack >= d.smash ? 'rgba(79,220,176,0.8)' : 'rgba(255,154,60,0.8)'; ctx.fillRect(px + 1, py + T - 4, (T - 2) * p, 3); }
  } else {
    ctx.fillStyle = dark; ctx.fillRect(px, py, 3, T); ctx.fillRect(px + T - 3, py, 3, T);
    if (d.how === 'smashed') {
      ctx.save(); ctx.translate(px + T / 2 + 3, py + T / 2 + d.fall * 16); ctx.rotate(0.45 * d.fall);
      ctx.fillStyle = col; ctx.fillRect(-T / 2 + 3, -4, T - 6, 8); ctx.restore();
    } else { ctx.fillStyle = col; ctx.fillRect(px + 3, py + 2, 5, T - 4); led(px + T - 7, py + 10, '#4fdcb0'); }
  }
}
function drawVertDoor(d, tx, ty, col, dark) {
  const T = TILE; ctx.save(); ctx.translate((tx + 0.5) * T, (ty + 0.5) * T); ctx.rotate(Math.PI / 2);
  drawDoorSlab(d, -T / 2, -T / 2, col, dark); ctx.restore();
  if (d.locked && d.card) { ctx.fillStyle = CARD_COL[d.card]; ctx.fillRect((tx + 0.5) * T - 3, ty * T + 2, 6, 3); }
}
function drawShutter(d, tx, ty) {
  const T = TILE, px = tx * T, py = ty * T, h = 2 * T;
  if (d.locked) {
    ctx.fillStyle = '#8b909c'; ctx.fillRect(px + 2, py, T - 4, h);
    ctx.fillStyle = '#6f7480'; for (let i = 0; i < 12; i++) ctx.fillRect(px + 2, py + 3 + i * 5, T - 4, 1.5);
    led(px + T / 2, py + 6, '#ff4d4d');
    const p = Math.max(d.hack, d.smash);
    if (p > 0) { ctx.fillStyle = d.hack >= d.smash ? 'rgba(79,220,176,0.85)' : 'rgba(255,154,60,0.85)'; ctx.fillRect(px + T - 6, py + h * (1 - p), 3, h * p); }
  } else {
    ctx.fillStyle = '#4f545e'; ctx.fillRect(px, py, T, 4); ctx.fillRect(px, py + h - 4, T, 4);
    if (d.how === 'smashed') { ctx.save(); ctx.translate(px + T / 2 + d.fall * 12, py + h / 2); ctx.rotate(0.25 * d.fall); ctx.fillStyle = '#8b909c'; ctx.fillRect(-5, -h / 2 + 6, 10, h - 12); ctx.restore(); }
  }
}
function drawDoors() {
  const T = TILE;
  const hv = !!(DCFG[level.district] || {}).heavy;
  drawDoorSlab(door.K, SPEC.K.x * T, SPEC.K.y * T, hv ? '#55606f' : '#63728e', hv ? '#3b4452' : '#48546b');
  drawDoorSlab(door.B, SPEC.B.x * T, SPEC.B.y * T, hv ? '#5e5a55' : '#8a5a34', hv ? '#433f3a' : '#6a4224');
  if (door.Q) drawVertDoor(door.Q, SPEC.Q.x, SPEC.Q.y, '#7c4b5c', '#5a3442');
  if (door.E) { if (door.E.w > 1) drawShutter(door.E, SPEC.side.x, SPEC.side.y); else drawVertDoor(door.E, SPEC.side.x, SPEC.side.y, '#5f6a7c', '#454f60'); }
  const fx0 = SPEC.F.x * T, fy0 = SPEC.F.y * T;
  if (!door.F.closed) {
    ctx.fillStyle = 'rgba(150,205,240,0.8)'; ctx.fillRect(fx0 + 1, fy0 + 3, 7, T - 6); ctx.fillRect(fx0 + 2 * T - 8, fy0 + 3, 7, T - 6);
  } else {
    ctx.fillStyle = '#8b909c'; ctx.fillRect(fx0, fy0 + 1, 2 * T, T - 2);
    ctx.fillStyle = '#737884'; for (let i = 0; i < 4; i++) ctx.fillRect(fx0, fy0 + 4 + i * 5, 2 * T, 1.5);
    ctx.save(); ctx.beginPath(); ctx.rect(fx0, fy0 + T - 9, 2 * T, 7); ctx.clip();
    ctx.fillStyle = '#ffd35c'; ctx.fillRect(fx0, fy0 + T - 9, 2 * T, 7);
    ctx.fillStyle = '#1d2033';
    for (let i = -1; i < 10; i++) {
      ctx.beginPath(); ctx.moveTo(fx0 + i * 8, fy0 + T - 2); ctx.lineTo(fx0 + i * 8 + 4, fy0 + T - 2);
      ctx.lineTo(fx0 + i * 8 + 11, fy0 + T - 9); ctx.lineTo(fx0 + i * 8 + 7, fy0 + T - 9); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  const vx = SPEC.V.x * T, vy = SPEC.V.y * T;
  if (!door.V.open) {
    ctx.fillStyle = '#a3acbe'; ctx.fillRect(vx, vy, 2 * T, T);
    ctx.fillStyle = '#8e97ab'; ctx.fillRect(vx, vy + T - 8, 2 * T, 8);
    ctx.strokeStyle = '#6b748c'; ctx.lineWidth = 2; ctx.strokeRect(vx + 1, vy + 1, 2 * T - 2, T - 2);
    const cx = vx + T, cy = vy + T / 2 - 1, rot = game.vault.state === 'running' ? game.time * 2.5 : 0;
    ctx.strokeStyle = '#4c5469'; ctx.lineWidth = 3; circ(cx, cy, 10); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.beginPath();
    for (let i = 0; i < 3; i++) { const a = rot + i * Math.PI / 3; ctx.moveTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10); ctx.lineTo(cx - Math.cos(a) * 10, cy - Math.sin(a) * 10); }
    ctx.stroke(); ctx.fillStyle = '#4c5469'; circ(cx, cy, 3.5); ctx.fill();
  } else {
    ctx.fillStyle = '#5e6475'; ctx.fillRect(vx, vy, 2 * T, T);
    ctx.fillStyle = '#353a4a'; ctx.fillRect(vx - 1, vy, 4, T); ctx.fillRect(vx + 2 * T - 3, vy, 4, T);
    ctx.fillStyle = '#a3acbe'; ctx.fillRect(vx - 7, vy - T * 1.5, 6, T * 1.5);
  }
  const blink = 0.55 + 0.45 * Math.sin(game.time * 5);
  let px = SPEC.S.x * T, py = SPEC.S.y * T;
  ctx.save(); if (SPEC.S.dir < 0) { ctx.translate(2 * px + T, 0); ctx.scale(-1, 1); }
  ctx.fillStyle = '#101c2b'; rr(px + 15, py + 4, 15, T - 8, 3); ctx.fill();
  ctx.fillStyle = term.S.hacked ? '#4fdcb0' : `rgba(95,227,255,${blink})`; ctx.fillRect(px + 18, py + 7, 9, T - 14);
  ctx.restore();
  px = SPEC.H.x * T; py = SPEC.H.y * T;                                 // vault panel, faces south
  ctx.fillStyle = '#101c2b'; rr(px + 4, py + 14, T - 8, 15, 3); ctx.fill();
  const vs = game.vault.state;
  ctx.fillStyle = vs === 'locked' ? `rgba(95,227,255,${blink})` : vs === 'running' ? '#ffc24b'
    : vs === 'jammed' ? (Math.floor(game.time * 6) % 2 ? '#ff4d4d' : '#6a1a1a') : '#4fdcb0';
  ctx.fillRect(px + 7, py + 17, T - 14, 9);
}

/* ---------- mission targets, special items and keycards ---------- */
function gemCol(name) { return /Pink|Ruby/.test(name) ? '#ff7fb6' : /Emerald/.test(name) ? '#56e0a0' : /Sapphire/.test(name) ? '#7b8cff' : '#79d8ff'; }
function drawGem(x, y, col, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = col; ctx.strokeStyle = '#1d2033'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-7, -3); ctx.lineTo(-4, -7); ctx.lineTo(4, -7); ctx.lineTo(7, -3); ctx.lineTo(0, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(-1, -6); ctx.lineTo(-3, -3); ctx.closePath(); ctx.fill();
  const tw = (Math.sin(game.time * 5) + 1) / 2; ctx.fillStyle = `rgba(255,255,255,${0.5 * tw})`; ctx.fillRect(5, -9, 2, 2);
  ctx.restore();
}
function drawTargets() {
  const t = game.tgt, tm = game.time, pulse = 0.5 + 0.4 * Math.sin(tm * 4);
  if (t.kind === 'case') {
    const x = t.x, y = t.y - 6;
    if (t.state === 'locked') drawGem(x, y, gemCol(t.name), 1);
    if (t.state === 'locked') {
      ctx.fillStyle = 'rgba(190,235,255,0.26)'; rr(x - 12, y - 13, 24, 21, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(225,245,255,0.85)'; ctx.lineWidth = 1.5; ctx.stroke();
      led(x + 10, y + 12, term.S.hacked ? '#4fdcb0' : '#ff4d4d');
      if (t.prog > 0) ring(x, y - 24, 8, t.prog, '#4fdcb0'); else if (t.prog2 > 0) ring(x, y - 24, 8, t.prog2, '#ff9a3c');
    } else if (t.broken) {
      ctx.fillStyle = 'rgba(210,240,255,0.7)';
      for (let i = 0; i < 6; i++) { const a = i * 1.05, r = 10 + (i % 3) * 3; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r, y + 8 + Math.sin(a) * r * 0.5); ctx.lineTo(x + Math.cos(a) * r + 3, y + 8 + Math.sin(a) * r * 0.5 + 2); ctx.lineTo(x + Math.cos(a) * r - 2, y + 9 + Math.sin(a) * r * 0.5 + 3); ctx.closePath(); ctx.fill(); }
    } else { ctx.strokeStyle = 'rgba(225,245,255,0.6)'; ctx.lineWidth = 1.5; rr(x - 12, y - 22, 24, 8, 3); ctx.stroke(); }
  } else if (t.kind === 'box') {
    const x = t.x, y = t.y;
    if (t.state === 'locked') {
      ctx.strokeStyle = `rgba(255,211,92,${pulse})`; ctx.lineWidth = 2.5; ctx.strokeRect(x - 13, y - 11, 26, 22);
      ctx.fillStyle = '#1d2033'; ctx.font = `8px ${FD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(t.box), x, y + 1);
      if (t.prog > 0) ring(x, y + 22, 7, t.prog, '#4fdcb0'); else if (t.prog2 > 0) ring(x, y + 22, 7, t.prog2, '#ff9a3c');
    } else { ctx.fillStyle = '#12161f'; ctx.fillRect(x - 10, y - 8, 20, 16); ctx.fillStyle = '#8e97ab'; ctx.fillRect(x - 13, y - 8, 3, 16); }
  } else if (t.kind === 'server') {
    const x = t.x, y = t.y;
    ctx.fillStyle = t.state === 'done' ? '#4fdcb0' : `rgba(95,210,255,${0.65 + 0.25 * Math.sin(tm * 3)})`; ctx.fillRect(x - 10, y - 9, 20, 11);
    if (t.state === 'locked') {
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x - 10, y - 9 + ((tm * 10) % 11), 20, 0.8);
      ctx.fillStyle = '#12161f'; ctx.fillRect(x - 12, y + 8, 24, 5); ctx.fillStyle = '#4fdcb0'; ctx.fillRect(x - 11, y + 9, 22 * t.prog, 3);
    } else if (t.prog3 > 0) { ctx.fillStyle = '#12161f'; ctx.fillRect(x - 12, y + 8, 24, 5); ctx.fillStyle = '#ffd35c'; ctx.fillRect(x - 11, y + 9, 22 * t.prog3, 3); }
  } else if (t.kind === 'sab') {
    const x = t.x, y = t.y;
    if (t.state === 'locked') {
      ctx.strokeStyle = `rgba(255,120,100,${pulse})`; ctx.lineWidth = 2.5; ctx.strokeRect(x - 14, y - 13, 28, 26);
      if (t.mode === 'panel') { ctx.fillStyle = '#c9362f'; ctx.fillRect(x - 7, y - 8, 14, 10); led(x + 4, y + 6, Math.floor(tm * 3) % 2 ? '#ff4d4d' : '#6a1a1a'); }
      const p = Math.max(t.prog, t.prog2); if (p > 0) ring(x, y - 24, 8, p, t.prog2 > t.prog ? '#ff9a3c' : '#4fdcb0');
    } else if (t.mode === 'bug') { ctx.fillStyle = '#1d2033'; circ(x + 4, y - 2, 3); ctx.fill(); led(x + 4, y - 2, '#4fdcb0'); }
    else { ctx.fillStyle = 'rgba(20,20,26,0.6)'; ctx.fillRect(x - 10, y - 8, 20, 14); ctx.strokeStyle = '#ffd35c'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 8, y - 6); ctx.lineTo(x + 8, y + 4); ctx.stroke(); }
  }
}
function drawSpecialItem(b, carried) {
  const t = game.tgt, r = b.r;
  ctx.save(); ctx.translate(b.x, b.y);
  if (!carried) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, r * 0.8, r * 1.05, r * 0.42, 0, 0, TAU); ctx.fill(); }
  if (b.heavy) {
    ctx.fillStyle = '#c88f50'; ctx.strokeStyle = '#1d2033'; ctx.lineWidth = 2; rr(-r, -r * 0.85, r * 2, r * 1.7, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd35c'; ctx.fillRect(-r, -3, r * 2, 5); ctx.fillStyle = '#1d2033'; ctx.font = `9px ${FD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('\u2605', 0, -r * 0.4);
  } else if (t && t.type === 'diamond') drawGem(0, carried ? -2 : Math.sin(game.time * 3) * 1.5 - 2, gemCol(t.name), 1.05);
  else {
    ctx.fillStyle = t && t.type === 'multi' ? '#ffe38f' : '#f0d27a'; ctx.strokeStyle = '#1d2033'; ctx.lineWidth = 2; rr(-9, -7, 18, 13, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1d2033'; ctx.font = `9px ${FD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t && t.type === 'multi' ? '\u2605' : '\u2709', 0, 0);
  }
  if (!carried) { ctx.strokeStyle = `rgba(255,211,92,${0.45 + 0.35 * Math.sin(game.time * 4)})`; ctx.lineWidth = 2; circ(0, 0, r + 7); ctx.stroke(); }
  ctx.restore();
}
function cardIcon(x, y, kind, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = CARD_COL[kind]; ctx.strokeStyle = '#1d2033'; ctx.lineWidth = 1.6; rr(-7, -5, 14, 10, 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-4.5, -2, 4, 4); ctx.fillRect(1, -1.5, 4, 1.2); ctx.fillRect(1, 1, 3, 1.2);
  ctx.restore();
}
function drawCardPicks() {
  for (const p of cardPicks) {
    if (p.taken) continue;
    const y = p.y - 3 + Math.sin(game.time * 3 + p.x) * 1.5;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 7, 7, 3, 0, 0, TAU); ctx.fill();
    cardIcon(p.x, y, p.kind, 1);
  }
}
function drawGuardCards() { for (const g of guards) if (g.card) cardIcon(g.x + 10, g.y - 17, g.card, 0.72); }
function parkSign(sp) {
  const T = TILE;
  ctx.save(); ctx.translate(sp.x, sp.y); ctx.rotate(sp.a || 0); ctx.globalAlpha = 0.9;
  ctx.strokeStyle = '#4fdcb0'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); rr(-T * 1.12, -T * 0.6, T * 2.24, T * 1.2, 6); ctx.stroke(); ctx.setLineDash([]);
  ctx.rotate(-(sp.a || 0)); ctx.fillStyle = '#4fdcb0'; ctx.font = `13px ${FD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('P', 0, 1);
  ctx.restore();
  tag(sp.x, sp.y + T * 0.95, sp.name, '#4fdcb0', 9);
}
function drawWorldTags() {
  if (game.mode !== 'play' || game.intro) return;
  const tm = game.time, o = game.objective, ctrl = roster[game.controlled], t = game.tgt;
  if (game.route && game.route.path && game.route.path.length > 1) {
    const p = game.route.path;
    ctx.save(); ctx.globalAlpha = Math.min(1, game.route.t / 2) * 0.8; ctx.strokeStyle = '#4fdcb0'; ctx.lineWidth = 3; ctx.setLineDash([7, 8]); ctx.lineDashOffset = -tm * 20;
    ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x, p[i].y); ctx.stroke(); ctx.restore();
  }
  if (t && t.state !== 'secured' && !(t.bag && t.bag.carrier)) {
    const p = t.bag && t.state !== 'locked' ? t.bag : t;
    tag(p.x, p.y - 32 + Math.sin(tm * 3) * 2, t.state === 'done' ? 'DONE' : 'TARGET', t.state === 'done' ? '#4fdcb0' : '#ffd35c', 11);
  }
  if (o && o.mark === 'EXTRACTION' && ctrl !== van && !ctrl.inVan) tag(van.x, van.y - 36, 'EXTRACTION', '#4fdcb0', 11);
  if (ctrl !== van && !ctrl.inVan && !ctrl.cuffed) for (const d of lockDoors()) {
    if (!d.locked || d.inside(ctrl)) continue;
    const dd = dist(ctrl.x, ctrl.y, d.x, d.y); if (dd > 5.5 * TILE || dd < 1.5 * TILE) continue;
    let txt = null, col = '#eaf2ff';
    if (d.card && game.cards[d.card]) { txt = 'CARD OPENS IT'; col = CARD_COL[d.card]; }
    else if (ctrl.role === 'muscle' && d.steel) { txt = 'PIXEL NEEDED'; col = '#c7a8ff'; }
    else if (d.card) { txt = `${d.card} card or ${ctrl.role === 'hacker' ? 'hack' : d.force ? 'force' : 'smash'}`; col = CARD_COL[d.card]; }
    else if (d.force && ctrl.role === 'hacker') { txt = 'BRICK CAN FORCE'; col = '#ffb46b'; }
    if (txt) tag(d.x, d.y - 22, txt, col, 9);
  }
  if (t && t.kind === 'server' && t.state === 'locked' && ctrl === brick && dist(ctrl.x, ctrl.y, t.x, t.y) < 4 * TILE) tag(t.x, t.y + 26, 'PIXEL NEEDED', '#c7a8ff', 9);
  if (ctrl === van || (o && (o.mark === 'EXTRACTION' || o.mark === 'EXIT'))) {
    const pk = SPEC.park || {};
    for (const sp of parkSpots()) { if (dist(van.x, van.y, sp.x, sp.y) < 1.4 * TILE) continue; sp.a = (pk[sp.id] || {}).a || 0; parkSign(sp); }
  }
  for (const c of crew) if (c.order) { ctx.fillStyle = c.color; ctx.strokeStyle = '#1d2033'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(c.order.x, c.order.y); ctx.lineTo(c.order.x, c.order.y - 16); ctx.stroke(); ctx.beginPath(); ctx.moveTo(c.order.x, c.order.y - 16); ctx.lineTo(c.order.x + 10, c.order.y - 12); ctx.lineTo(c.order.x, c.order.y - 8); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (van.auto) { const sp = van.auto.spot; ctx.strokeStyle = 'rgba(79,220,176,0.8)'; ctx.lineWidth = 2; circ(sp.x, sp.y, 12 + Math.sin(tm * 5) * 2); ctx.stroke(); }
}

/* ---------- vision ---------- */
function drawCone(x, y, facing, half, range, rgb, a0) {
  const n = Math.max(8, Math.ceil(half * 2 / 0.055));
  ctx.beginPath(); ctx.moveTo(x, y);
  for (let i = 0; i <= n; i++) {
    const a = facing - half + (half * 2 * i) / n, dx = Math.cos(a), dy = Math.sin(a);
    const d = raycast(x, y, dx, dy, range);
    ctx.lineTo(x + dx * d, y + dy * d);
  }
  ctx.closePath();
  const gr = ctx.createRadialGradient(x, y, 4, x, y, range);
  gr.addColorStop(0, `rgba(${rgb},${a0})`); gr.addColorStop(1, `rgba(${rgb},${a0 * 0.15})`);
  ctx.fillStyle = gr; ctx.fill();
  ctx.strokeStyle = `rgba(${rgb},${Math.min(1, a0 * 1.4)})`; ctx.lineWidth = 1; ctx.stroke();
}
function drawCones() {
  const alarm = game.alarm.level > 0;
  for (const g of guards) {
    if (g.state === 'ko') continue;
    let rgb = '255,232,130', a = 0.34;
    if (g.state === 'chase' || alarm) rgb = '255,84,84';
    else if (g.meter > 0.02) { rgb = g.meter > 0.5 ? '255,140,60' : '255,190,90'; a = 0.4; }
    drawCone(g.x, g.y, g.facing, alarm ? 0.8 : 0.66, (alarm ? 7 : 5.5) * TILE, rgb, g.stun > 0 ? 0.1 : a);
  }
  if (camerasOnline()) for (const c of cameras) drawCone(c.x, c.y, c.angle, c.half, c.range, c.meter > 0.02 ? '255,110,90' : '120,205,255', 0.3);
}
function drawCameras() {
  const on = camerasOnline();
  for (const c of cameras) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.angle);
    ctx.fillStyle = '#2a2f3d'; rr(-6, -5, 14, 10, 3); ctx.fill();
    ctx.fillStyle = '#12151d'; ctx.fillRect(7, -3.5, 4, 7);
    ctx.restore();
    ctx.fillStyle = on ? (Math.floor(game.time * 3) % 2 ? '#ff4d4d' : '#8a2323') : '#56627a';
    circ(c.x, c.y, 2.3); ctx.fill();
  }
}

/* ---------- loot ---------- */
function drawBag(b, carried) {
  if (b.special) { drawSpecialItem(b, carried); return; }
  const gold = b.type === 'gold', r = b.r;
  ctx.save(); ctx.translate(b.x, b.y);
  if (!carried) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, r * 0.75, r, r * 0.42, 0, 0, TAU); ctx.fill(); }
  if (!carried && (b.vx || b.vy)) ctx.rotate(b.spin);
  ctx.fillStyle = gold ? '#f2c14e' : '#d9c592'; ctx.strokeStyle = gold ? '#8a6414' : '#6f5e38'; ctx.lineWidth = 2;
  circ(0, 1, r); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4.5, -r + 2); ctx.lineTo(0, -r - 5); ctx.lineTo(4.5, -r + 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = gold ? '#8a6414' : '#2f7a45'; ctx.font = `${Math.round(r * 1.25)}px ${FD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('$', 0, 2.5);
  ctx.restore();
}

/* ---------- people ---------- */
/* ---------- people: top-down figures with arms, legs and outfits ---------- */
const PCOL = ['#ffd35c', '#4fd6ff', '#ff7aa8'];
const CREW_LOOK = {
  hacker: { skin: '#f0c29a', top: '#7355d8', top2: '#5438b0', pants: '#2b2d42', shoe: '#18181f', hat: 'hood', hatCol: '#5a3fc0', build: 0.95, pack: '#2d2350', phones: true },
  muscle: { skin: '#c98b5e', top: '#f07a1a', top2: '#c65f0e', pants: '#26262e', shoe: '#1b1b1f', hat: 'beanie', hatCol: '#26232e', build: 1.12, stripe: '#ffffff' },
};
function guardLook(g) {
  if (g.kind === 'swat') return { skin: g.skin, top: '#2a2f38', top2: '#171a20', pants: '#1c1f25', shoe: '#0f1114', hat: 'helmet', hatCol: '#15181d', build: 1.08, vest: '#434a55', gun: true };
  if (g.kind === 'manager') return { skin: g.skin, top: '#5b6270', top2: '#444a56', pants: '#3a3f4a', shoe: '#1a1a1e', hat: 'bald', hatCol: '#8a8f99', build: 1.0, tie: '#c8323c' };
  if (g.name === 'the inspector') return { skin: g.skin, top: '#6f5a9e', top2: '#574680', pants: '#2e2a3a', shoe: '#1a1a1e', hat: 'fedora', hatCol: '#4a3b2c', build: 0.98, clip: true };
  return { skin: g.skin, top: '#2b4677', top2: '#1b2f54', pants: '#1f2a40', shoe: '#121418', hat: 'cap', hatCol: '#172440', build: 1.0, badge: true, torch: g.kind !== 'operator' };
}
function drawPerson(x, y, f, r, L, st) {
  const sh = r * L.build, ph = st.moving ? Math.sin(st.walk * 7) : 0, O = '#15171f';
  ctx.fillStyle = 'rgba(0,0,0,0.26)'; ctx.beginPath(); ctx.ellipse(x + 2, y + 3, sh * 1.08, r * 0.72, f, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(x, y); ctx.rotate(f); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (st.moving && !st.cuffed) for (const s of [-1, 1]) {
    const fx = ph * s * r * 0.62;
    ctx.strokeStyle = L.pants; ctx.lineWidth = r * 0.36; ctx.beginPath(); ctx.moveTo(-r * 0.05, s * r * 0.33); ctx.lineTo(fx, s * r * 0.36); ctx.stroke();
    ctx.fillStyle = L.shoe; ctx.beginPath(); ctx.ellipse(fx + r * 0.08, s * r * 0.36, r * 0.25, r * 0.15, 0, 0, TAU); ctx.fill();
  }
  if (L.pack) { ctx.fillStyle = L.pack; rr(-r * 1.0, -sh * 0.55, r * 0.52, sh * 1.1, r * 0.2); ctx.fill(); ctx.strokeStyle = O; ctx.lineWidth = 1; ctx.stroke(); }
  const hands = [];
  for (const s of [-1, 1]) {
    let hx, hy;
    if (st.cuffed) { hx = -r * 0.62; hy = s * r * 0.16; }
    else if (st.carry) { hx = r * 0.3; hy = s * sh * 0.66; }
    else if (st.punch && s === 1) { hx = r * 1.4; hy = sh * 0.3; }
    else if (L.gun) { hx = r * (s === 1 ? 0.8 : 0.45); hy = s * sh * 0.35; }
    else { hx = -ph * s * r * 0.5; hy = s * sh * 1.02; }
    const ax = r * 0.02, ay = s * sh * 0.8;
    ctx.strokeStyle = O; ctx.lineWidth = r * 0.38 + 2; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = L.top2; ctx.lineWidth = r * 0.38; ctx.stroke();
    hands.push([hx, hy]);
  }
  if (L.gun) { ctx.fillStyle = '#0c0d10'; rr(r * 0.15, sh * 0.08, r * 1.45, r * 0.22, 2); ctx.fill(); }
  const tg = ctx.createLinearGradient(-r * 0.5, -sh, r * 0.4, sh); tg.addColorStop(0, L.top); tg.addColorStop(1, L.top2);
  ctx.fillStyle = tg; rr(-r * 0.48, -sh, r * 0.86, sh * 2, r * 0.44); ctx.fill(); ctx.strokeStyle = O; ctx.lineWidth = 1.4; ctx.stroke();
  if (L.stripe) { ctx.strokeStyle = L.stripe; ctx.lineWidth = 1.6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-r * 0.3, s * sh * 0.62); ctx.lineTo(r * 0.28, s * sh * 0.62); ctx.stroke(); } }
  if (L.vest) { ctx.fillStyle = L.vest; rr(-r * 0.36, -sh * 0.7, r * 0.66, sh * 1.4, r * 0.2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(-r * 0.2, -sh * 0.5, r * 0.3, sh); }
  if (L.badge) { ctx.fillStyle = '#e9c35a'; circ(r * 0.2, -sh * 0.45, r * 0.12); ctx.fill(); }
  if (L.tie) { ctx.fillStyle = '#f2f2f2'; ctx.beginPath(); ctx.moveTo(r * 0.38, -r * 0.22); ctx.lineTo(r * 0.38, r * 0.22); ctx.lineTo(r * 0.1, 0); ctx.closePath(); ctx.fill(); ctx.fillStyle = L.tie; ctx.fillRect(r * 0.12, -r * 0.05, r * 0.26, r * 0.1); }
  for (const [hx, hy] of hands) { ctx.fillStyle = L.skin; circ(hx, hy, r * 0.19); ctx.fill(); ctx.strokeStyle = O; ctx.lineWidth = 1; ctx.stroke(); }
  if (L.torch && !st.cuffed) { const [hx, hy] = hands[1]; ctx.fillStyle = '#23262c'; rr(hx - r * 0.05, hy - r * 0.1, r * 0.5, r * 0.2, 1.5); ctx.fill(); ctx.fillStyle = '#fff3c4'; ctx.fillRect(hx + r * 0.42, hy - r * 0.08, r * 0.07, r * 0.16); }
  if (L.clip) { const [hx, hy] = hands[0]; ctx.fillStyle = '#f5f1e6'; ctx.fillRect(hx - r * 0.1, hy - r * 0.35, r * 0.45, r * 0.6); ctx.fillStyle = '#8b6a44'; ctx.fillRect(hx - r * 0.02, hy - r * 0.38, r * 0.22, r * 0.08); }
  const hr0 = r * 0.47, hx0 = r * 0.06;
  if (L.hat === 'hood') { ctx.fillStyle = L.hatCol; circ(hx0 - r * 0.16, 0, hr0 * 1.3); ctx.fill(); ctx.strokeStyle = O; ctx.lineWidth = 1.2; ctx.stroke(); }
  ctx.fillStyle = L.skin; for (const s of [-1, 1]) { circ(hx0 - r * 0.02, s * hr0 * 0.98, r * 0.1); ctx.fill(); }
  circ(hx0, 0, hr0); ctx.fill(); ctx.strokeStyle = O; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.fillStyle = L.hatCol || '#3a2a20';
  switch (L.hat) {
    case 'hood': ctx.beginPath(); ctx.arc(hx0, 0, hr0 * 1.02, Math.PI * 0.38, Math.PI * 1.62); ctx.closePath(); ctx.fill(); break;
    case 'beanie': ctx.beginPath(); ctx.arc(hx0, 0, hr0 * 1.05, Math.PI * 0.3, Math.PI * 1.7); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(hx0, 0, hr0 * 0.72, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke(); break;
    case 'cap': circ(hx0 - r * 0.04, 0, hr0 * 1.03); ctx.fill(); ctx.beginPath(); ctx.ellipse(hx0 + hr0 * 0.8, 0, hr0 * 0.52, hr0 * 0.8, 0, -Math.PI / 2, Math.PI / 2); ctx.fill(); ctx.fillStyle = '#e9c35a'; circ(hx0 + hr0 * 0.3, 0, r * 0.07); ctx.fill(); break;
    case 'helmet': circ(hx0, 0, hr0 * 1.14); ctx.fill(); ctx.strokeStyle = '#3fb6e0'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(hx0, 0, hr0 * 0.82, -0.8, 0.8); ctx.stroke(); break;
    case 'fedora': circ(hx0, 0, hr0 * 1.3); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,0.28)'; circ(hx0, 0, hr0 * 0.8); ctx.fill(); ctx.fillStyle = L.hatCol; circ(hx0, 0, hr0 * 0.7); ctx.fill(); break;
    case 'bald': ctx.strokeStyle = L.hatCol; ctx.lineWidth = r * 0.14; ctx.beginPath(); ctx.arc(hx0, 0, hr0 * 0.82, Math.PI * 0.55, Math.PI * 1.45); ctx.stroke(); break;
    default: ctx.beginPath(); ctx.arc(hx0, 0, hr0, Math.PI * 0.35, Math.PI * 1.65); ctx.closePath(); ctx.fill();
  }
  if (L.phones) {
    ctx.strokeStyle = '#1f1838'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(hx0 - r * 0.05, -hr0 * 1.05); ctx.quadraticCurveTo(hx0 - hr0 * 0.6, 0, hx0 - r * 0.05, hr0 * 1.05); ctx.stroke();
    ctx.fillStyle = '#1f1838'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(hx0 - r * 0.02, s * hr0 * 1.02, r * 0.13, r * 0.18, 0, 0, TAU); ctx.fill(); }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.13)'; circ(hx0 + hr0 * 0.88, 0, r * 0.07); ctx.fill();
  ctx.restore();
}
function drawLying(x, y, ang, r, L, tied) {
  const sh = r * L.build, O = '#15171f';
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x + 2, y + 4, r * 1.7, sh * 0.95, ang, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.strokeStyle = O; ctx.lineWidth = r * 0.4 + 2; ctx.beginPath(); ctx.moveTo(-r * 0.4, s * r * 0.28); ctx.lineTo(-r * 1.5, s * r * 0.42); ctx.stroke(); ctx.strokeStyle = L.pants; ctx.lineWidth = r * 0.4; ctx.stroke();
    ctx.fillStyle = L.shoe; circ(-r * 1.58, s * r * 0.44, r * 0.2); ctx.fill();
    ctx.strokeStyle = O; ctx.lineWidth = r * 0.34 + 2; ctx.beginPath(); ctx.moveTo(r * 0.3, s * sh * 0.75); ctx.lineTo(r * 0.75, s * sh * 1.45); ctx.stroke(); ctx.strokeStyle = L.top2; ctx.lineWidth = r * 0.34; ctx.stroke();
    ctx.fillStyle = L.skin; circ(r * 0.78, s * sh * 1.5, r * 0.18); ctx.fill();
  }
  ctx.fillStyle = L.top; rr(-r * 0.55, -sh * 0.85, r * 1.05, sh * 1.7, r * 0.4); ctx.fill(); ctx.strokeStyle = O; ctx.lineWidth = 1.4; ctx.stroke();
  if (L.vest) { ctx.fillStyle = L.vest; rr(-r * 0.4, -sh * 0.6, r * 0.75, sh * 1.2, r * 0.2); ctx.fill(); }
  const hx = r * 0.85, h2 = r * 0.47, hel = L.hat === 'helmet';
  ctx.fillStyle = hel ? L.hatCol : L.skin; circ(hx, 0, h2); ctx.fill(); ctx.strokeStyle = O; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.strokeStyle = hel ? '#3fb6e0' : O; ctx.lineWidth = 1.3;
  for (const s of [-1, 1]) { const ex = hx + h2 * 0.3, ey = s * h2 * 0.38; ctx.beginPath(); ctx.moveTo(ex - 2, ey - 2); ctx.lineTo(ex + 2, ey + 2); ctx.moveTo(ex + 2, ey - 2); ctx.lineTo(ex - 2, ey + 2); ctx.stroke(); }
  if (L.hat === 'cap') { ctx.fillStyle = L.hatCol; circ(hx + r * 0.95, sh * 0.95, h2 * 0.8); ctx.fill(); }
  if (tied) { ctx.strokeStyle = '#c08a45'; ctx.lineWidth = 2.5; for (const o of [-r * 0.9, -r * 0.2, r * 0.4]) { ctx.beginPath(); ctx.moveTo(o, -sh * 0.9); ctx.lineTo(o + 2, sh * 0.9); ctx.stroke(); } }
  ctx.restore();
}
function playerOf(e) { const i = roster.indexOf(e); return i < 0 ? -1 : takenBy(i); }
function drawCrewMember(c) {
  const pl = game.mode === 'play' ? playerOf(c) : -1, co = game.coop && game.coop.length > 0;
  if (pl >= 0) {
    const p = 0.5 + 0.5 * Math.sin(game.time * 5);
    ctx.globalAlpha = 0.45 + 0.45 * p; ctx.strokeStyle = co ? PCOL[pl] : c.color; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(c.x, c.y + c.r * 0.3, c.r + 9, (c.r + 9) * 0.62, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
  }
  drawPerson(c.x, c.y, c.facing, c.r, CREW_LOOK[c.role], { moving: c.moving, walk: c.walkT, carry: !!c.carrying, cuffed: c.cuffed, punch: c.punchFx > 0 });
  if(!c.cuffed){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.facing);ctx.strokeStyle='#152536';ctx.lineWidth=1.5;ctx.fillStyle=c.color;if(c===pixel){ctx.fillRect(-9,5,9,7);ctx.strokeRect(-9,5,9,7);ctx.fillStyle='#d7fff3';ctx.fillRect(-7,6,5,3);}else if(c===brick){ctx.fillStyle='#b3b8bc';ctx.fillRect(-4,8,14,3);ctx.strokeRect(-4,8,14,3);}else{ctx.strokeStyle='#ffe19a';circ(-6,9,3);ctx.stroke();ctx.fillStyle='#ffe19a';ctx.fillRect(-5,10,2,6);}ctx.restore();}
  if (c.cuffed) { ctx.strokeStyle = '#d7deea'; ctx.lineWidth = 1.6; for (const s of [-1, 1]) { circ(c.x + s * 4, c.y - c.r - 10, 3.2); ctx.stroke(); } }
  if (pl >= 0 && co) tag(c.x, c.y - c.r - 20, 'P' + (pl + 1), PCOL[pl], 11);
}
function drawGuard(g) {
  drawPerson(g.x, g.y, g.facing, g.r, guardLook(g), { moving: g.moving, walk: g.walkT || 0 });
  if(g.radioState){
    const r=g.radioState, p=clamp(1-r.t/Math.max(.01,r.total),0,1), y=g.y-g.r-29, w=29;
    tag(g.x,y-5,'RADIO...','#8fd3f4',8); ctx.fillStyle='rgba(18,21,29,.8)';ctx.fillRect(g.x-w/2,y+2,w,3);ctx.fillStyle='#8fd3f4';ctx.fillRect(g.x-w/2,y+2,w*p,3);
  }
  if (g.stun > 0) { ctx.fillStyle = '#ffd35c'; for (let i = 0; i < 3; i++) { const a = game.time * 6 + i * 2.1; star(g.x + Math.cos(a) * 10, g.y - g.r - 6 + Math.sin(a) * 3, 3.5); } }
  if (g.meter > .02 && g.state !== 'ko') {
    const y=g.y-g.r-17, w=24; ctx.fillStyle='rgba(18,21,29,.78)'; ctx.fillRect(g.x-w/2,y,w,4);
    ctx.fillStyle=g.meter>=.8?'#ff704d':g.meter>=.5?'#ff9a3c':'#ffd35c'; ctx.fillRect(g.x-w/2,y,w*clamp(g.meter,0,1),4);
    ctx.strokeStyle='#1d2033'; ctx.lineWidth=1; ctx.strokeRect(g.x-w/2,y,w,4);
    const mark=g.meter>=.8?'!!':g.meter>=.5?'!':'?'; ctx.font=`900 12px ${FB}`; ctx.textAlign='center'; ctx.textBaseline='bottom'; ctx.fillText(mark,g.x,y-2);
  }
}
function drawKO(g) {
  drawLying(g.x, g.y, g.koAngle, g.r, guardLook(g), g.tied);
  if (!g.tied) { ctx.fillStyle = '#ffd35c'; for (let i = 0; i < 3; i++) { const a = game.time * 4 + i * 2.1; star(g.x + Math.cos(a) * 11, g.y - 14 + Math.sin(a) * 4, 3.5); } }
}
function drawCharacters() {
  const list = guards.slice();
  for (const c of civilians) if (!c.gone) list.push(c);
  for (const c of crew) if (!c.inVan) list.push(c);
  list.sort((a, b) => a.y - b.y);
  for (const e of list) {
    if (e.kind === 'civilian') drawCivilian(e);
    else if (e.kind) { if (e.state === 'ko') drawKO(e); else drawGuard(e); }
    else drawCrewMember(e);
  }
  for (const c of crew) if (c.carrying && !c.inVan) drawBag(c.carrying, true);
}

/* ---------- vehicles ---------- */
function drawVan() {
  const v = van, T = TILE, L = 2.15 * T, W = 1.2 * T;
  ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rr(-L / 2 + 3, -W / 2 + 5, L, W, 9); ctx.fill();
  ctx.fillStyle = '#1d2033';
  for (const sx of [-0.3, 0.3]) for (const sy of [-1, 1]) ctx.fillRect(sx * L - 7, sy * W / 2 - 3, 14, 6);
  const pt = LOAD.paint;
  ctx.fillStyle = pt.body; rr(-L / 2, -W / 2, L, W, 9); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = '#1d2033'; ctx.stroke();
  ctx.fillStyle = pt.stripe; ctx.fillRect(-L / 2 + 4, -W / 2 + 2, L * 0.62, 4); ctx.fillRect(-L / 2 + 4, W / 2 - 6, L * 0.62, 4);
  ctx.fillStyle = '#8fd3f4'; rr(L / 2 - 17, -W / 2 + 5, 11, W - 10, 3); ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = pt.trim; circ(L / 2 - 24, -W * 0.18, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e3a857'; ctx.beginPath(); ctx.moveTo(-L * 0.12, 0); ctx.lineTo(-L * 0.34, -7); ctx.lineTo(-L * 0.34, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = pt.stripe; circ(-L * 0.36, 0, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = pt.trim; circ(-L * 0.36 - 3, -3, 3.2); ctx.fill();
  ctx.fillStyle = '#ff4d4d'; circ(-L * 0.36 + 3, 3, 2.2); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.fillRect(L / 2 - 3, -W / 2 + 4, 3, 6); ctx.fillRect(L / 2 - 3, W / 2 - 10, 3, 6);
  ctx.restore();
  const aboard = crew.filter(c => c.inVan);
  aboard.forEach((c, i) => { ctx.fillStyle = c.color; circ(v.x - 8 + i * 16, v.y - 30, 6); ctx.fill(); ctx.strokeStyle = '#1d2033'; ctx.lineWidth = 2; ctx.stroke(); });
  if (v.honkFx > 0) {
    const k = 1 - v.honkFx / 0.6;
    ctx.strokeStyle = `rgba(255,122,168,${1 - k})`; ctx.lineWidth = 3;
    for (let i = 0; i < 2; i++) { circ(v.x, v.y, 24 + k * 40 + i * 14); ctx.stroke(); }
  }
}
function drawPolice() {
  const T = TILE;
  for (const b of police.blocks) {
    ctx.save(); if(b.hard===false)ctx.globalAlpha=.5; ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
    ctx.fillStyle = '#f4f4f0'; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#e63946';
    for (let y = b.y - b.w; y < b.y + b.h; y += 14) { ctx.beginPath(); ctx.moveTo(b.x, y); ctx.lineTo(b.x + b.w, y + b.w); ctx.lineTo(b.x + b.w, y + b.w + 7); ctx.lineTo(b.x, y + 7); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = '#1d2033'; ctx.lineWidth = 2; ctx.strokeRect(b.x, b.y, b.w, b.h);
  }
  const flash = Math.floor(game.time * 6) % 2;
  for (const p of police.cars) {
    if (!p.moving) {
      ctx.fillStyle = 'rgba(255,77,77,0.07)'; circ(p.x, p.y, 2.2 * T); ctx.fill();
      ctx.strokeStyle = 'rgba(255,77,77,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([7, 6]);
      circ(p.x, p.y, 2.2 * T); ctx.stroke(); ctx.setLineDash([]);
    }
    const L = 1.9 * T, W = 1.05 * T;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; rr(-L / 2 + 3, -W / 2 + 5, L, W, 8); ctx.fill();
    ctx.fillStyle = '#1b1e27'; rr(-L / 2, -W / 2, L, W, 8); ctx.fill();
    ctx.fillStyle = '#f2f4f8'; ctx.fillRect(-L * 0.2, -W / 2, L * 0.4, W);
    ctx.fillStyle = '#8fb8d8'; ctx.fillRect(L * 0.22, -W / 2 + 4, 7, W - 8);
    ctx.fillStyle = flash ? '#ff3b3b' : '#6b1a1a'; ctx.fillRect(-4, -W / 2 + 3, 8, W / 2 - 3);
    ctx.fillStyle = flash ? '#27306b' : '#3b6bff'; ctx.fillRect(-4, 0, 8, W / 2 - 3);
    ctx.restore();
    ctx.globalAlpha = 0.25; ctx.fillStyle = flash ? '#ff3b3b' : '#3b6bff'; circ(p.x, p.y, 22); ctx.fill(); ctx.globalAlpha = 1;
  }
}

/* ---------- world-space UI ---------- */
function drawWorldUI() {
  const act = game.mode === 'play' ? game.currentAction : null, t = game.time;
  if (exitsOpen()) {
    const a = 0.45 + 0.35 * Math.sin(t * 5);
    const hardRoutes=new Set(police.blocks.filter(b=>b.hard).map(b=>b.route)); const rows=[]; if(!hardRoutes.has('top'))rows.push(1); if(!hardRoutes.has('bottom')&&!(game.uw&&game.uw.exit==='top'))rows.push(28.5); if(!rows.length)rows.push(van.y<MH*TILE/2?1:28.5);
    ctx.lineCap = 'round'; ctx.lineWidth = 4;
    for (const ry of rows) for (let i = 0; i < 3; i++) {
      const x = (37.6 + i * 0.7) * TILE, y = ry * TILE;
      ctx.strokeStyle = `rgba(255,211,92,${clamp(a - i * 0.12 + 0.2, 0.15, 1)})`;
      ctx.beginPath(); ctx.moveTo(x - 5, y - 9); ctx.lineTo(x + 5, y); ctx.lineTo(x - 5, y + 9); ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }
  if (act && act.target && !act.disabled) {
    const p = 0.5 + 0.5 * Math.sin(t * 7), tg = act.target;
    ctx.strokeStyle = `rgba(255,211,92,${0.45 + p * 0.5})`; ctx.lineWidth = 2.5; circ(tg.x, tg.y, 19 + p * 3); ctx.stroke();
  }
  if(game.distract&&game.distract.deviceHi&&game.time<game.distract.deviceHi.until){ const h=game.distract.deviceHi; ctx.save(); ctx.strokeStyle='#7ee7ff'; ctx.lineWidth=2; circ(h.x,h.y,14); ctx.stroke(); ctx.restore(); }
  if (act && act.kind === 'hold' && act.get && act.get() > 0) ring(act.target.x, act.target.y - 28, 11, act.get(), '#4fdcb0');
  if (!term.S.hacked && term.S.prog > 0 && !(act && act.target === term.S)) ring(term.S.x + 18, term.S.y - 22, 9, term.S.prog, '#4fdcb0');
  const v = game.vault;
  if (v.state === 'running' || v.state === 'jammed') {
    const bx = (SPEC.V.x - 0.4) * TILE, by = (SPEC.V.y - 0.75) * TILE, bw = 4.8 * TILE;
    ctx.fillStyle = 'rgba(12,22,42,0.85)'; rr(bx - 3, by - 3, bw + 6, 12, 5); ctx.fill();
    ctx.fillStyle = v.state === 'jammed' ? '#ff4d4d' : '#ffc24b'; rr(bx, by, Math.max(6, bw * v.prog), 6, 3); ctx.fill();
    for (let i = v.jamIdx; i < v.jams.length; i++) { ctx.fillStyle = 'rgba(255,77,77,0.85)'; ctx.fillRect(bx + bw * v.jams[i] - 1, by - 2, 2, 10); }
    tag(bx + bw / 2, by - 11, v.state === 'jammed' ? 'JAMMED' : `CRACKING ${Math.floor(v.prog * 100)}%`, v.state === 'jammed' ? '#ff4d4d' : '#ffc24b', 10);
  }
  const alarmOn = game.alarm.level > 0;
  for (const g of guards) {
    if (g.state === 'ko') { if (!g.tied) ring(g.x, g.y - 22, 6, g.koT / g.koMax, '#9fb2d6'); if (g.call && g.call.rung) drawRadioCall(g); continue; }
    if (g.state === 'chase') tag(g.x, g.y - 26, '!', '#ff4d4d', 18);
    else if (!alarmOn && (g.meter > 0.02 || g.state === 'suspicious' || g.state === 'investigate' || (g.state === 'look' && !g.coffee))) {
      ring(g.x, g.y - 27, 8, g.meter, g.meter > 0.5 ? '#ff8c3c' : '#ffc15a'); tag(g.x, g.y - 27, '?', '#ffc15a', 11);
    }
    if (g.coffee && g.state === 'look') {
      ctx.fillStyle = '#eaf2ff'; ctx.fillRect(g.x + 10, g.y - 24, 8, 9);
      ctx.strokeStyle = '#1d2033'; ctx.lineWidth = 1.5; ctx.strokeRect(g.x + 10, g.y - 24, 8, 9);
    }
  }
  for (const c of crew) {
    if (c.inVan) continue;
    if (!c.cuffed && c.grab > 0) ring(c.x, c.y, c.r + 6, c.grab, '#ff4d4d');
    if (c.cuffed) {
      const b = Math.sin(t * 6) * 2;
      ctx.fillStyle = '#ff4d4d'; rr(c.x - 21, c.y - 41 + b, 42, 16, 5); ctx.fill();
      ctx.font = `10px ${FD}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('HELP!', c.x, c.y - 33 + b);
      ctx.strokeStyle = '#c9d2e3'; ctx.lineWidth = 2; circ(c.x - 4, c.y + 3, 3.5); ctx.stroke(); circ(c.x + 4, c.y + 3, 3.5); ctx.stroke();
      if (c.freeP > 0) ring(c.x, c.y, c.r + 6, c.freeP, '#4fdcb0');
    }
  }
}

/* ---------- effects ---------- */
function updateFx(dt) {
  for (const p of popups) p.t += dt;
  popups = popups.filter(p => p.t < p.life);
  for (const p of particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const d = Math.pow(0.04, dt); p.vx *= d; p.vy *= d; p.rot += p.vr * dt;
  }
  particles = particles.filter(p => p.t < p.life);
  for (const n of noisePulses) n.t += dt;
  noisePulses = noisePulses.filter(n => n.t < n.life);if(noisePulses.length>48)noisePulses.splice(0,noisePulses.length-48);if(particles.length>220)particles.splice(0,particles.length-220);if(popups.length>80)popups.splice(0,popups.length-80);
  if (fx.shake > 0) fx.shake = Math.max(0, fx.shake - 30 * dt);
}
function drawFx() {
  if(game&&game.distract&&game.distract.aiming){ const c=roster[game.controlled],t=c&&c!==van?throwTarget(c):null; if(t){ctx.save();ctx.setLineDash([6,6]);ctx.strokeStyle='#ffd35c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(c.x,c.y);ctx.lineTo(t.x,t.y);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle='#7ee7ff';ctx.lineWidth=2;circ(t.x,t.y,10);ctx.stroke();ctx.restore();}}
  for (const n of noisePulses) { const k=n.t/n.life; ctx.save(); ctx.globalAlpha=(1-k)*.45; ctx.strokeStyle='#ffd35c'; ctx.lineWidth=2; circ(n.x,n.y,8+(n.r-8)*k); ctx.stroke(); ctx.restore(); }
  for (const p of particles) {
    ctx.save(); ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
  }
  for (const p of popups) {
    const k = p.t / p.life, sc = p.t < 0.12 ? 0.6 + (p.t / 0.12) * 0.5 : 1.1 - Math.min(0.1, p.t - 0.12);
    ctx.save(); ctx.translate(p.x, p.y - k * 22); ctx.scale(sc, sc); ctx.globalAlpha = clamp(1 - k * k, 0, 1);
    tag(0, 0, p.text, p.color, p.size); ctx.restore();
  }
}

/* ---------- screen-space overlays ---------- */
function drawEdgeIndicators(ox, oy, s) {
  if (game.mode !== 'play') return;
  const minX = 22, maxX = cssW - 22, minY = document.body.classList.contains('compact') ? 116 : 150, maxY = Math.max(minY, cssH - (isTouch ? 165 : 60));
  for (let i = 0; i < roster.length; i++) {
    if (i === game.controlled) continue;
    const e = roster[i];
    if (e !== van && e.inVan) continue;
    const sx = (e.x * s + ox) / dpr, sy = (e.y * s + oy) / dpr;
    if (sx > 0 && sx < cssW && sy > 0 && sy < cssH) continue;
    const cx = clamp(sx, minX, maxX), cy = clamp(sy, minY, maxY);
    const a = Math.atan2(sy - cy, sx - cx);
    const alert = e !== van && e.cuffed;
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = alert ? '#ff4d4d' : e.color; ctx.strokeStyle = '#1d2033'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * 21, Math.sin(a) * 21); ctx.lineTo(Math.cos(a + 2.4) * 12, Math.sin(a + 2.4) * 12); ctx.lineTo(Math.cos(a - 2.4) * 12, Math.sin(a - 2.4) * 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    circ(0, 0, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1d2033'; ctx.font = `11px ${FD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(alert ? '!' : e.name[0], 0, 1);
    ctx.restore();
  }
  const o = game.objective;
  if (o && o.target && !game.intro) {
    const sx = (o.target.x * s + ox) / dpr, sy = (o.target.y * s + oy) / dpr;
    if (!(sx > 0 && sx < cssW && sy > 0 && sy < cssH)) {
      const cx = clamp(sx, minX + 20, maxX - 20), cy = clamp(sy, minY + 20, maxY - 20), a = Math.atan2(sy - cy, sx - cx);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
      ctx.fillStyle = '#ffd35c'; ctx.strokeStyle = '#1d2033'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(-7, -11); ctx.lineTo(-2, 0); ctx.lineTo(-7, 11); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      tag(cx - Math.cos(a) * 26, cy - Math.sin(a) * 18, o.mark || 'GOAL', '#ffd35c', 9);
    }
  }
}
function drawVignette() {
  if (game.mode !== 'play' || game.alarm.level === 0) return;
  const a = 0.2 + 0.12 * Math.sin(game.time * 7);
  const g = ctx.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.3, cssW / 2, cssH / 2, Math.hypot(cssW, cssH) * 0.55);
  g.addColorStop(0, 'rgba(255,40,40,0)'); g.addColorStop(1, `rgba(255,40,40,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, cssW, cssH);
}

/* ---------- frame render ---------- */
function render() {
  const W = canvas.width, H = canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#262b37'; ctx.fillRect(0, 0, W, H);
  const s = view.scale * dpr;
  let ox = W / 2 - view.x * s, oy = H / 2 - view.y * s;
  if (fx.shake > 0) { ox += (Math.random() * 2 - 1) * fx.shake * dpr; oy += (Math.random() * 2 - 1) * fx.shake * dpr; }
  ox = Math.round(ox); oy = Math.round(oy);
  ctx.setTransform(s, 0, 0, s, ox, oy);
  const x0 = clamp(Math.floor(-ox / s / TILE) - 1, 0, MW - 1), x1 = clamp(Math.ceil((W - ox) / s / TILE) + 1, 0, MW - 1);
  const y0 = clamp(Math.floor(-oy / s / TILE) - 1, 0, MH - 1), y1 = clamp(Math.ceil((H - oy) / s / TILE) + 1, 0, MH - 1);
  drawOutside();
  drawTiles(x0, x1, y0, y1);
  drawMarkings();
  drawDoors();
  drawLasers();
  if (sensors.length) drawSensors();
  if (game.tgt) drawTargets();
  if (cardPicks.length) drawCardPicks();
  for (const b of bags) if (!b.secured && !b.carrier) drawBag(b, false);
  if (drones.length) drawDroneLights();
  drawCones();
  drawCameras();
  drawPolice();
  drawVan();
  drawCharacters();
  drawGuardCards();
  if (drones.length) drawDrones();
  drawNight(ox, oy, s);
  drawHintPath();
  drawObjectiveMarkers();
  drawWorldUI();
  if(!lessonActive())drawWorldTags();
  drawGuide();
  drawPrompt();
  drawIntro();
  drawFx();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawEdgeIndicators(ox, oy, s);
  drawVignette();
}

/* ---------- lasers ---------- */
const FB = '"HC Body", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
function drawLasers() {
  for (const l of lasers) {
    const on = laserOn(l), warn = !on && laserWarn(l), dead = term.S.hacked;
    for (const [x, y] of [[l.x1, l.y1], [l.x2, l.y2]]) {
      ctx.fillStyle = '#2a2f3d'; circ(x, y, 4.5); ctx.fill();
      ctx.fillStyle = dead ? '#3a4050' : on ? '#ff4d4d' : warn ? '#ff9a9a' : '#6b2a2a'; circ(x, y, 2.3); ctx.fill();
    }
    if (dead) continue;
    ctx.lineCap = 'round';
    if (on || (warn && Math.floor(game.time * 20) % 2)) {
      ctx.strokeStyle = on ? 'rgba(255,60,60,0.32)' : 'rgba(255,130,130,0.22)'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
      ctx.strokeStyle = on ? '#ff3b3b' : 'rgba(255,160,160,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255,90,90,0.3)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 6]);
      ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.lineCap = 'butt';
  }
}

/* ---------- motion sensors and drones ---------- */
function drawSensors() {
  const live = sensorsLive(), t = game.time;
  for (const s of sensors) {
    const scan = sensorScan(s), warn = sensorWarn(s);
    if (!live) {
      ctx.strokeStyle = 'rgba(150,160,180,0.4)'; ctx.lineWidth = 2; ctx.setLineDash([4, 7]); circ(s.x, s.y, s.r); ctx.stroke(); ctx.setLineDash([]);
    } else {
      const col = scan ? '255,70,70' : warn ? '255,170,80' : '79,220,176';
      const blink = warn && !reduceMotion ? (Math.floor(t * 10) % 2 ? 1 : 0.4) : 1;
      ctx.fillStyle = `rgba(${col},${(scan ? 0.2 : 0.07) * blink})`; circ(s.x, s.y, s.r); ctx.fill();
      ctx.strokeStyle = `rgba(${col},${0.9 * blink})`; ctx.lineWidth = scan ? 3 : 2; ctx.setLineDash(scan ? [] : [7, 6]); circ(s.x, s.y, s.r); ctx.stroke(); ctx.setLineDash([]);
      if (scan && !reduceMotion) { const k = (t * 1.5) % 1; ctx.strokeStyle = `rgba(255,90,90,${0.55 * (1 - k)})`; ctx.lineWidth = 2; circ(s.x, s.y, s.r * k); ctx.stroke(); }
    }
    ctx.fillStyle = '#2a2f3d'; circ(s.x, s.y, 6.5); ctx.fill();
    ctx.fillStyle = !live ? '#56627a' : scan ? '#ff4d4d' : warn ? '#ffb057' : '#4fdcb0'; circ(s.x, s.y, 3.2); ctx.fill();
    if (live && (scan || warn) && crew.some(c => !c.inVan && !c.cuffed && dist(c.x, c.y, s.x, s.y) < s.r + 1.2 * TILE)) tag(s.x, s.y + s.r + 12, scan ? 'FREEZE' : 'GET READY', scan ? '#ff5a5a' : '#ffb057', 12);
  }
}
function drawDroneLights() {
  if (!dronesLive()) return;
  for (const d of drones) {
    const hot = d.meter > 0.02 || game.alarm.level > 0;
    const g = ctx.createRadialGradient(d.sx, d.sy, 2, d.sx, d.sy, d.R);
    g.addColorStop(0, hot ? 'rgba(255,110,90,0.45)' : 'rgba(150,215,255,0.45)'); g.addColorStop(1, hot ? 'rgba(255,110,90,0.12)' : 'rgba(120,195,255,0.14)');
    ctx.fillStyle = g; circ(d.sx, d.sy, d.R); ctx.fill();
    ctx.strokeStyle = hot ? 'rgba(235,70,60,0.9)' : 'rgba(60,150,225,0.9)'; ctx.lineWidth = 2; circ(d.sx, d.sy, d.R); ctx.stroke();
  }
}
function drawDrones() {
  const live = dronesLive();
  for (const d of drones) {
    const h = 3 + 13 * d.alt;
    ctx.fillStyle = `rgba(0,0,0,${0.14 + 0.12 * (1 - d.alt)})`; ctx.beginPath(); ctx.ellipse(d.x + 2, d.y + 4, 13, 8, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(d.x, d.y - h); ctx.rotate(d.facing);
    ctx.strokeStyle = '#1d2033'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const [ax, ay] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ax * 9, ay * 9); ctx.stroke(); }
    for (const [ax, ay] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      ctx.fillStyle = 'rgba(225,235,248,0.4)'; circ(ax * 9, ay * 9, 6); ctx.fill();
      const a = d.spin * ax * ay;
      ctx.strokeStyle = 'rgba(29,32,51,0.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ax * 9 - Math.cos(a) * 5.5, ay * 9 - Math.sin(a) * 5.5); ctx.lineTo(ax * 9 + Math.cos(a) * 5.5, ay * 9 + Math.sin(a) * 5.5); ctx.stroke();
    }
    ctx.lineCap = 'butt';
    ctx.fillStyle = '#e9eef6'; ctx.strokeStyle = '#1d2033'; ctx.lineWidth = 2; rr(-6.5, -5.5, 13, 11, 3.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1d2033'; circ(6.5, 0, 2.8); ctx.fill();
    ctx.fillStyle = !live ? '#56627a' : (d.meter > 0.02 || game.alarm.level > 0) ? '#ff4d4d' : '#4fdcb0'; circ(-2, 0, 2.2); ctx.fill();
    ctx.restore();
    if (live && d.meter > 0.02 && game.alarm.level === 0) ring(d.x, d.y - h - 18, 8, d.meter, '#ff6b5a');
  }
}

/* ---------- night shift: darkness with light cut out ---------- */
const darkCv = document.createElement('canvas'), dctx = darkCv.getContext('2d');
const STREET_LAMPS = [[6, 1.9], [16, 1.9], [26, 1.9], [36, 1.9], [6, 26.3], [16, 26.3], [26, 26.3], [36, 26.3], [1.5, 14]];
function lightCircle(x, y, r, a) {
  const g = dctx.createRadialGradient(x, y, r * 0.15, x, y, r);
  g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  dctx.fillStyle = g; dctx.beginPath(); dctx.arc(x, y, r, 0, TAU); dctx.fill();
}
function lightCone(x, y, facing, half, range, a) {
  const n = Math.max(8, Math.ceil(half * 2 / 0.07));
  dctx.beginPath(); dctx.moveTo(x, y);
  for (let i = 0; i <= n; i++) {
    const an = facing - half + (half * 2 * i) / n, dx = Math.cos(an), dy = Math.sin(an);
    const d = raycast(x, y, dx, dy, range); dctx.lineTo(x + dx * d, y + dy * d);
  }
  dctx.closePath();
  const g = dctx.createRadialGradient(x, y, 6, x, y, range);
  g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0.3)');
  dctx.fillStyle = g; dctx.fill();
}
function drawNight(ox, oy, s) {
  if (!level.night) return;
  if (darkCv.width !== canvas.width || darkCv.height !== canvas.height) { darkCv.width = canvas.width; darkCv.height = canvas.height; }
  dctx.setTransform(1, 0, 0, 1, 0, 0);
  dctx.globalCompositeOperation = 'source-over';
  dctx.clearRect(0, 0, darkCv.width, darkCv.height);
  dctx.fillStyle = 'rgba(4,8,22,0.85)'; dctx.fillRect(0, 0, darkCv.width, darkCv.height);
  dctx.setTransform(s, 0, 0, s, ox, oy);
  dctx.globalCompositeOperation = 'destination-out';
  for (const [x, y] of STREET_LAMPS) lightCircle(x * TILE, y * TILE, 3.3 * TILE, 0.72);
  for (const c of crew) if (!c.inVan) lightCircle(c.x, c.y, 3.4 * TILE, 1);
  lightCircle(van.x, van.y, 2.4 * TILE, 0.9);
  lightCone(van.x + Math.cos(van.angle) * 30, van.y + Math.sin(van.angle) * 30, van.angle, 0.45, 5 * TILE, 0.85);
  const alarm = game.alarm.level > 0;
  for (const g of guards) if (g.state !== 'ko') { lightCone(g.x, g.y, g.facing, alarm ? 0.8 : 0.66, (alarm ? 7 : 5.5) * TILE, 1); lightCircle(g.x, g.y, 0.9 * TILE, 0.6); }
  if (camerasOnline()) for (const c of cameras) { lightCircle(c.x, c.y, 0.8 * TILE, 0.8); lightCone(c.x, c.y, c.angle, c.half, c.range, 0.5); }
  lightCircle(term.H.x, term.H.y + 16, 1.4 * TILE, 0.7);
  lightCircle(term.S.x + 16 * term.S.dir, term.S.y, 1.2 * TILE, 0.6);
  for (const l of lasers) if (laserOn(l)) lightCircle((l.x1 + l.x2) / 2, (l.y1 + l.y2) / 2, 1.3 * TILE, 0.5);
  if (sensorsLive()) for (const q of sensors) lightCircle(q.x, q.y, q.r * 1.1, sensorScan(q) ? 0.55 : 0.3);
  if (dronesLive()) for (const d of drones) { lightCircle(d.sx, d.sy, d.R * 1.35, 0.95); lightCircle(d.x, d.y, 0.8 * TILE, 0.5); }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(darkCv, 0, 0); ctx.restore();
  ctx.fillStyle = 'rgba(255,226,140,0.9)';
  for (const [x, y] of STREET_LAMPS) { circ(x * TILE, y * TILE, 3); ctx.fill(); }
}

/* ---------- guidance ---------- */
function drawObjectiveMarkers() {
  const o = game.objective; if (!o || game.mode !== 'play' || game.intro) return;
  const act = game.currentAction, t = game.time;
  const pts = o.alts && o.alts.length ? o.alts : (o.target ? [o.target] : []);
  for (const m of pts) {
    if (act && act.target && !act.disabled && dist(act.target.x, act.target.y, m.x, m.y) < 44) continue;
    const k = (t * 1.1) % 1;
    ctx.strokeStyle = `rgba(255,211,92,${1 - k})`; ctx.lineWidth = 2.5; circ(m.x, m.y, 12 + k * 16); ctx.stroke();
    const b = Math.sin(t * 4) * 4;
    ctx.fillStyle = '#ffd35c'; ctx.strokeStyle = '#1d2033'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(m.x - 9, m.y - 36 + b); ctx.lineTo(m.x + 9, m.y - 36 + b); ctx.lineTo(m.x, m.y - 24 + b); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}
function drawGuide() {
  if (game.mode !== 'play' || game.intro) return;
  const gd = game.guide, e = roster[game.controlled];
  if (!gd || !gd.target || dist(e.x, e.y, gd.target.x, gd.target.y) < 2.2 * TILE) return;
  let ax = gd.target.x, ay = gd.target.y;
  if (gd.path && gd.path.length) { const n = gd.path[Math.min(2, gd.path.length - 1)]; ax = n.x; ay = n.y; }
  const a = Math.atan2(ay - e.y, ax - e.x), R = (e === van ? 46 : e.r + 24) + Math.sin(game.time * 6) * 2.5;
  ctx.save(); ctx.translate(e.x + Math.cos(a) * R, e.y + Math.sin(a) * R); ctx.rotate(a);
  ctx.fillStyle = '#ffd35c'; ctx.strokeStyle = '#1d2033'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-7, -10); ctx.lineTo(-2, 0); ctx.lineTo(-7, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function drawHintPath() {
  const h = game.hint; if (!h || !h.path || !h.path.length || game.mode !== 'play') return;
  const from = h.from || h.path[0];
  ctx.save(); ctx.globalAlpha = Math.min(1, h.t / 1.2); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const trace = () => { ctx.beginPath(); ctx.moveTo(from.x, from.y); for (const p of h.path) ctx.lineTo(p.x, p.y); ctx.stroke(); };
  ctx.strokeStyle = 'rgba(29,32,51,0.5)'; ctx.lineWidth = 9; trace();
  ctx.strokeStyle = '#ffd35c'; ctx.lineWidth = 4.5; ctx.setLineDash([1, 12]); ctx.lineDashOffset = -game.time * 40; trace();
  ctx.setLineDash([]);
  const last = h.path[h.path.length - 1];
  ctx.strokeStyle = '#ffd35c'; ctx.lineWidth = 3; circ(last.x, last.y, 13 + Math.sin(game.time * 6) * 3); ctx.stroke();
  ctx.restore();
}
function drawPrompt() {
  if (game.mode !== 'play' || game.intro) return;
  const list = [[game.currentAction, isTouch ? '' : 'E', '#ffd35c']];
  (game.coop || []).forEach((ri, k) => list.push([PIN[k + 1].action, k === 0 ? 'ENTER' : 'A', PCOL[k + 1]]));
  for (const [act, key, col] of list) {
    if (!act || !act.target || act.disabled) continue;
    const x = act.target.x, y = act.target.y - 46, label = act.label;
    ctx.font = `12px ${FD}`; const lw = ctx.measureText(label).width;
    ctx.font = `10px ${FD}`; const kw = key ? Math.max(16, ctx.measureText(key).width + 8) : 0;
    const w = lw + 16 + (key ? kw + 6 : 0);
    ctx.fillStyle = 'rgba(12,22,42,0.92)'; rr(x - w / 2, y - 12, w, 24, 12); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.stroke();
    let tx = x - w / 2 + 8; ctx.textBaseline = 'middle';
    if (key) { ctx.fillStyle = col; rr(tx, y - 8, kw, 16, 4); ctx.fill(); ctx.fillStyle = '#1d2033'; ctx.textAlign = 'center'; ctx.fillText(key, tx + kw / 2, y + 1); tx += kw + 6; }
    ctx.fillStyle = col; ctx.font = `12px ${FD}`; ctx.textAlign = 'left'; ctx.fillText(label, tx, y + 1);
  }
}
function drawIntro() {
  const it = game.intro; if (!it) return;
  if (it.t > 0.8 && it.t < 2.75) {
    ctx.save(); ctx.globalAlpha = clamp(Math.min(it.t - 0.8, 2.75 - it.t) * 3, 0, 1);
    tag(SPOT.vaultC.x, SPOT.vaultC.y - 0.8 * TILE, 'THE LOOT', '#ffd35c', 24);
    ctx.font = `800 13px ${FB}`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#1d2033';
    ctx.strokeText('Get it into the ice cream truck', SPOT.vaultC.x, SPOT.vaultC.y); ctx.fillStyle = '#fff'; ctx.fillText('Get it into the ice cream truck', SPOT.vaultC.x, SPOT.vaultC.y);
    ctx.restore();
  }
  if (it.t > 2.9) {
    ctx.save(); ctx.globalAlpha = clamp((it.t - 2.9) * 3, 0, 1);
    tag(van.x, van.y - 42, 'YOUR GETAWAY', '#ff7aa8', 13);
    ctx.restore();
  }
}

/* ---------- icons and portraits ---------- */
const IC = {
  pause: '<rect x="6" y="4.5" width="4" height="15" rx="1.2" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1.2" fill="currentColor"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  follow: '<circle cx="9" cy="8" r="3.2" fill="currentColor"/><path d="M3 20c.4-3.8 2.7-6 6-6s5.6 2.2 6 6z" fill="currentColor"/><circle cx="17" cy="9" r="2.6" fill="currentColor" opacity=".65"/><path d="M15.2 14.3c.6-.2 1.2-.3 1.8-.3 2.6 0 4.4 1.9 4.8 5.2h-5" fill="currentColor" opacity=".65"/>',
  swap: '<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.6"/>',
  dial: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3" stroke="currentColor" stroke-width="2.4"/>',
  bag: '<path d="M9 3h6l-1.5 3.3c3.9 1.2 6 4.5 6 8 0 3.9-3 6.2-7.5 6.2S4.5 18.2 4.5 14.3c0-3.5 2.1-6.8 6-8z" fill="currentColor"/>',
  truck: '<path d="M2 6h12.5v9H2zM14.5 9.5h3.8l3.2 3.3V15h-7z" fill="currentColor"/><circle cx="6.5" cy="17" r="2.3" fill="currentColor"/><circle cx="17.5" cy="17" r="2.3" fill="currentColor"/>',
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>',
  siren: '<path d="M6 17v-5a6 6 0 0 1 12 0v5z" fill="currentColor"/><rect x="4" y="17" width="16" height="3.5" rx="1" fill="currentColor"/><path d="M12 2v2.5M3.5 6l1.8 1.8M20.5 6l-1.8 1.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  radio: '<rect x="6" y="7" width="12" height="15" rx="2.5" fill="currentColor"/><path d="M15 7V2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="8.5" y="10" width="7" height="4" rx="1" fill="#1d2033"/><circle cx="9.5" cy="18" r="1.1" fill="#1d2033"/><circle cx="12" cy="18" r="1.1" fill="#1d2033"/><circle cx="14.5" cy="18" r="1.1" fill="#1d2033"/>',
  play: '<rect x="2.5" y="5" width="19" height="14" rx="3.5" fill="currentColor"/><path d="M10 9l5 3-5 3z" fill="#ff7aa8"/>',
  laptop: '<rect x="4.5" y="4.5" width="15" height="10.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M2.5 18.5h19" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M9.5 8l-2 1.8 2 1.8M14.5 8l2 1.8-2 1.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  burst: '<path d="M12 2l2.3 5.4L20 5.2l-2.7 5.2 4.7 3.1-5.6.8.6 5.9-5-3.5-5 3.5.6-5.9-5.6-.8 4.7-3.1L4 5.2l5.7 2.2z" fill="currentColor"/>',
  throw: '<path d="M4 19C6 9.5 12 6 19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M14.8 3.3L19.5 7l-4 4.1" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  honk: '<path d="M3.5 9h4l5.5-4.5v15L7.5 15h-4z" fill="currentColor"/><path d="M16.3 8.5a5 5 0 0 1 0 7M19 5.8a9 9 0 0 1 0 12.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  key: '<circle cx="8" cy="12" r="4.3" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M12.3 12h9M18.5 12v3.2M21.3 12v2.2" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  clap: '<path d="M4 10h16v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="currentColor"/><path d="M3.3 6.2 18.4 2.8l.9 4-15.1 3.4z" fill="currentColor"/><path d="M7 5.3l2.7 3.1M11.2 4.4l2.7 3.1M15.4 3.4l2.7 3.1" stroke="#1d2033" stroke-width="1.7"/><path d="M10 13v5l4.3-2.5z" fill="#1d2033"/>',
  ghost: '<path d="M12 2.8a7.2 7.2 0 0 0-7.2 7.2v11l2.4-1.8 2.4 1.8L12 19.2l2.4 1.8 2.4-1.8 2.4 1.8V10A7.2 7.2 0 0 0 12 2.8z" fill="currentColor"/><circle cx="9.4" cy="10.4" r="1.5" fill="#1d2033"/><circle cx="14.6" cy="10.4" r="1.5" fill="#1d2033"/>',
  rope: '<path d="M5 12c0-4 3-6.5 7-6.5s7 2.5 7 6.5-3 6.5-7 6.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M12 18.5l-3.2 3M12 18.5l3.2 3" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  door: '<rect x="6" y="2.5" width="12" height="19" rx="1.2" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="14.5" cy="12" r="1.5" fill="currentColor"/>',
  cuffs: '<circle cx="7.5" cy="14" r="4.3" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="16.5" cy="14" r="4.3" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M11 10.5h2" stroke="currentColor" stroke-width="2.4"/>',
};
IC.map = '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 4v13.5M15 6.5V20" stroke="currentColor" stroke-width="2"/>';
const POR = {
  pixel: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" fill="#a78bfa"/><path d="M4 32c1-8 6-11 12-11s11 3 12 11z" fill="#6d4fd0"/><circle cx="16" cy="14" r="9.5" fill="#6d4fd0"/><circle cx="16" cy="15.5" r="7.5" fill="#f0c29a"/><rect x="8.5" y="12.8" width="15" height="4" rx="2" fill="#15151d"/><circle cx="12.8" cy="14.8" r="1.1" fill="#fff"/><circle cx="19.2" cy="14.8" r="1.1" fill="#fff"/><path d="M6.5 15a9.5 9.5 0 0 1 19 0" fill="none" stroke="#2a1b55" stroke-width="2"/><circle cx="6.8" cy="16" r="2.2" fill="#2a1b55"/><circle cx="25.2" cy="16" r="2.2" fill="#2a1b55"/></svg>',
  brick: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" fill="#ff9a3c"/><path d="M3 32c1-8 6-11 13-11s12 3 13 11z" fill="#ffb066"/><path d="M3.5 26h25M3 29.5h26" stroke="#c96a1c" stroke-width="2"/><circle cx="16" cy="15.5" r="8.5" fill="#c98b5e"/><path d="M7.5 14a8.5 8.5 0 0 1 17 0z" fill="#2e2b3a"/><rect x="7.5" y="13.5" width="17" height="4" rx="2" fill="#15151d"/><circle cx="12.5" cy="15.5" r="1.1" fill="#fff"/><circle cx="19.5" cy="15.5" r="1.1" fill="#fff"/></svg>',
  wheels: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" fill="#4fdcb0"/><rect x="3.5" y="12" width="16.5" height="10" rx="2" fill="#fff4f7" stroke="#1d2033" stroke-width="1.6"/><path d="M20 15h4l4 4v3h-8z" fill="#fff4f7" stroke="#1d2033" stroke-width="1.6" stroke-linejoin="round"/><rect x="5.5" y="14" width="7" height="4" rx="1" fill="#8fd3f4"/><rect x="4.3" y="19" width="15" height="1.6" fill="#ff7aa8"/><circle cx="8.5" cy="23" r="2.4" fill="#1d2033"/><circle cx="24" cy="23" r="2.4" fill="#1d2033"/><path d="M10.5 12l1.5-4 1.5 4z" fill="#e3a857"/><circle cx="12" cy="7" r="2.2" fill="#ff7aa8"/></svg>',
};
IC.gear = '<circle cx="12" cy="12" r="7.4" fill="none" stroke="currentColor" stroke-width="3.4" stroke-dasharray="2.9 2.91"/><circle cx="12" cy="12" r="5.3" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/>';
IC.calendar = '<rect x="3.5" y="5" width="17" height="15.5" rx="2.6" fill="none" stroke="currentColor" stroke-width="2.3"/><path d="M3.5 10.2h17M8 2.8v4.4M16 2.8v4.4" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><rect x="7" y="13.2" width="4.2" height="3.8" rx="1" fill="currentColor"/>';
IC.back = '<path d="M14.5 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>';
IC.roller = '<rect x="3.5" y="3.5" width="14.5" height="6.5" rx="2" fill="currentColor"/><path d="M18 6.7h2.5v5.8h-8.6v2.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><rect x="10.1" y="15" width="3.6" height="6.5" rx="1.3" fill="currentColor"/>';
IC.gem = '<path d="M6 4h12l4 5-10 11L2 9z" fill="currentColor"/><path d="M2 9h20M9 4l-2 5 5 11 5-11-2-5" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.4" stroke-linejoin="round"/>';
IC.crate = '<rect x="3" y="5" width="18" height="15" rx="2" fill="currentColor"/><path d="M3 10h18M3 15h18M8 5v15M16 5v15" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/>';
IC.card = '<rect x="2.5" y="5.5" width="19" height="13" rx="2.5" fill="currentColor"/><rect x="5" y="9" width="6" height="5" rx="1" fill="rgba(0,0,0,.35)"/><path d="M13.5 10h5M13.5 13h3.5" stroke="rgba(0,0,0,.35)" stroke-width="1.6" stroke-linecap="round"/>';
IC.star = '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.2l-5.9 3.3 1.3-6.6-4.9-4.5 6.6-.8z" fill="currentColor"/>';
IC.flag = '<path d="M5 21V4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M6 4h11l-2.5 4L17 12H6z" fill="currentColor"/>';
IC.hand = '<path d="M8 11V5.5a1.5 1.5 0 013 0V10h.5V4a1.5 1.5 0 013 0v6h.5V5.5a1.5 1.5 0 013 0V14c0 4-2.6 7-6.5 7S5 18.6 4.2 16l-1-3.4a1.4 1.4 0 012.6-1L7 13.5V11z" fill="currentColor"/>';
const svg = k => IC[k] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>` : '';
const TRUCK_SVG = '<svg class="truck" viewBox="0 0 160 92" aria-hidden="true"><g stroke="#1d2033" stroke-width="3" stroke-linejoin="round">' +
  '<path d="M74 16 L90 16 L82 32 Z" fill="#e3a857"/><circle class="vs" cx="82" cy="11" r="8.5"/><circle cx="86" cy="3.5" r="3" fill="#ff4d4d" stroke-width="2"/>' +
  '<rect class="vb" x="6" y="30" width="104" height="44" rx="8"/><path class="vb" d="M110 42 H132 L148 58 V74 H110 Z"/>' +
  '<path d="M115 47 H130 L141 58 H115 Z" fill="#8fd3f4" stroke-width="2.5"/><rect x="16" y="38" width="42" height="22" rx="4" fill="#8fd3f4" stroke-width="2.5"/>' +
  '<circle class="vt" cx="99" cy="40" r="4" stroke-width="2"/></g>' +
  '<rect class="vs" x="7.5" y="62" width="101" height="6"/><rect class="vs" x="111.5" y="62" width="35" height="6"/>' +
  '<text class="vx" x="84" y="55" text-anchor="middle" font-family="HC Display, Arial Black, sans-serif" font-size="11">FROSTY</text>' +
  '<g stroke="#1d2033" stroke-width="3"><circle cx="36" cy="76" r="10" fill="#1d2033"/><circle cx="36" cy="76" r="3.5" fill="#cfd6e6" stroke="none"/>' +
  '<circle cx="126" cy="76" r="10" fill="#1d2033"/><circle cx="126" cy="76" r="3.5" fill="#cfd6e6" stroke="none"/></g></svg>';
document.querySelectorAll('[data-truck]').forEach(el => { el.outerHTML = TRUCK_SVG; });
const ACT_IC = { ANSWER: 'radio', HACK: 'laptop', CRACK: 'dial', REBOOT: 'dial', SMASH: 'burst', PUNCH: 'burst', GRAB: 'bag', THROW: 'throw', LOAD: 'truck',
  'GET IN': 'truck', 'HOP OUT': 'door', HONK: 'honk', FREE: 'key', 'TIE UP': 'rope', OPEN: 'door', CUFFED: 'cuffs', 'PIXEL ONLY': 'lock',
  'TAKE CARD': 'card', 'VAULT CARD': 'card', DROP: 'bag', 'OPEN CASE': 'gem', 'HACK CASE': 'laptop', 'UNLOCK BOX': 'key', PRY: 'burst', DOWNLOAD: 'laptop', 'EXTRA FILES': 'laptop',
  WIPE: 'laptop', WRECK: 'burst', DISABLE: 'laptop', PLANT: 'radio', FORCE: 'burst', LOCKED: 'lock' };
document.querySelectorAll('[data-ic]').forEach(el => { el.innerHTML = svg(el.dataset.ic); });
document.querySelectorAll('[data-por]').forEach(el => { el.innerHTML = POR[el.dataset.por]; });

/* ---------- DOM ---------- */
const $ = id => document.getElementById(id);
const ui = {
  hud: $('hud'), cards: Array.from(document.querySelectorAll('.cc')), stepper: $('stepper'), stepName: $('stepName'),
  objText: $('objText'), objSub: $('objSub'), objWho: $('objWho'), take: $('take'), bagRow: $('bagRow'),
  stealth: $('stealth'), stealthTxt: $('stealthTxt'), stealthBar: $('stealthBar'), stealthIc: $('stealthIc'),
  hintBtn: $('hintBtn'), hintBadge: $('hintBadge'), hintCard: $('hintCard'), hintText: $('hintText'), hintSwitch: $('hintSwitch'), hintClose: $('hintClose'),
  coach: $('coach'), coachText: $('coachText'), coachClose: $('coachClose'), toast: $('toast'), banner: $('banner'),
  followBtn: $('followBtn'), followTop: $('followTop'), pauseBtn: $('pauseBtn'), skipIntro: $('skipIntro'),
  actionBtn: $('actionBtn'), actionLabel: $('actionLabel'), actionIcon: $('actionIcon'), switchBtn: $('switchBtn'), stick: $('stick'), knob: $('knob'),
  title: $('titleScreen'), levels: $('levelScreen'), brief: $('briefScreen'), pause: $('pauseScreen'), end: $('endScreen'), adScreen: $('adScreen'),
  playBtn: $('playBtn'), bestTxt: $('bestTxt'), jobList: $('jobList'), levelsBack: $('levelsBack'),
  hqNav: $('hqNav'), hqProgress: $('hqProgress'), hqDistrict: $('hqDistrict'), hqJobs: $('hqJobs'), hqStars: $('hqStars'), hqCash: $('hqCash'), homeProgress: $('homeProgress'), continueTxt: $('continueTxt'),
  jobPreview: $('jobPreview'), jobPreviewIcon: $('jobPreviewIcon'), jobPreviewNum: $('jobPreviewNum'), jobPreviewName: $('jobPreviewName'), jobPreviewMeta: $('jobPreviewMeta'), jobPreviewChips: $('jobPreviewChips'), jobPreviewResult: $('jobPreviewResult'), jobPreviewBtn: $('jobPreviewBtn'), briefCrew: $('briefCrew'),
  briefNum: $('briefNum'), briefName: $('briefName'), briefTags: $('briefTags'), briefBlurb: $('briefBlurb'), briefPlan: $('briefPlan'), briefNew: $('briefNew'),
  briefBack: $('briefBack'), briefGo: $('briefGo'),
  resumeBtn: $('resumeBtn'), restartBtn: $('restartBtn'), pauseSettings: $('pauseSettings'), quitBtn: $('quitBtn'), pausePlan: $('pausePlan'),
  endJob: $('endJob'), stamp: $('stamp'), endTake: $('endTake'), endStars: $('endStars'), endUnlock: $('endUnlock'), endTip: $('endTip'),
  endBreakdown: $('endBreakdown'), endReel: $('endReel'), nextBtn: $('nextBtn'), againBtn: $('againBtn'), jobsBtn: $('jobsBtn'),
  adRing: $('adRing'), adCount: $('adCount'), adClaim: $('adClaim'), adSkip: $('adSkip'),
  status: $('status'), objective: $('objective'), mapBtn: $('mapBtn'), distTabs: $('distTabs'), distHead: $('distHead'),
  playerPick: $('playerPick'), playerNote: $('playerNote'), briefNewH: $('briefNewH'),
  boot: $('bootScreen'), bootBar: $('bootBar'), offer: $('offerScreen'), offerKeep: $('offerKeep'), offerWatch: $('offerWatch'),
  radioChip: $('radioChip'), radioTxt: $('radioTxt'),
  shop: $('shopScreen'), shopBack: $('shopBack'), shopCash: $('shopCash'), shopTabs: Array.from(document.querySelectorAll('.seg [data-tab]')), shopBoard: $('shopBoard'), shopMsg: $('shopMsg'),
  settings: $('settingsScreen'), settingsList: $('settingsList'), settingsBack: $('settingsBack'), settingsBtn: $('settingsBtn'),
  shopBtn: $('shopBtn'), shopStash: $('shopStash'), dailyBtn: $('dailyBtn'), dailyTxt: $('dailyTxt'), lvStash: $('lvStash'), lvStashTxt: $('lvStashTxt'),
  briefRec: $('briefRec'), endCut: $('endCut'), endCutAmt: $('endCutAmt'), endStash: $('endStash'), endShopBtn: $('endShopBtn'), kbdHint: $('kbdHint'),
  orders: $('orders'), ordPark: $('ordPark'), ordFollow: $('ordFollow'), ordersTop: $('ordersTop'), ordersBtn: $('ordersBtn'), cardsChip: $('cardsChip'), chalBox: $('chalBox'),
  briefTarget: $('briefTarget'), briefTgtIc: $('briefTgtIc'), briefType: $('briefType'), briefTgtName: $('briefTgtName'), briefGoal: $('briefGoal'), briefPay: $('briefPay'),
  briefRoutes: $('briefRoutes'), routeNote: $('routeNote'), chalSec: $('chalSec'), briefChal: $('briefChal'), briefNotes: $('briefNotes'), briefDist: $('briefDist'),
  endChalBox: $('endChalBox'), endChal: $('endChal'), pauseChal: $('pauseChal'),
};
const bTitle = ui.banner.querySelector('.b-title'), bSub = ui.banner.querySelector('.b-sub');
let isTouch = false;
function setTouch(on) { if (isTouch === on) return; isTouch = on; document.body.classList.toggle('touch', on); }
setTouch(!!(window.matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window));
const distractBtn=document.createElement('button'); distractBtn.type='button'; distractBtn.id='distractBtn'; distractBtn.textContent='DISTRACT';
distractBtn.style.cssText='position:absolute;right:18px;bottom:178px;z-index:7;padding:10px 12px;border-radius:12px;border:2px solid rgba(255,255,255,.3);background:#16294d;color:#fff;font-weight:900;display:none';
document.getElementById('app').appendChild(distractBtn);
distractBtn.addEventListener('pointerdown',e=>{e.preventDefault();Sound.ensure();setTouch(true);if(game.distract.aiming)fireDistraction();else toggleDistraction();});


let toastT = 0, bannerT = 0;
function toast(text, dur) { ui.toast.textContent = text; ui.toast.classList.add('show'); toastT = dur || 3.4; }
function banner(title, sub, tone) {
  bTitle.textContent = title; bSub.textContent = sub || ''; bSub.style.display = sub ? '' : 'none';
  ui.banner.className = 'banner ' + (tone || ''); void ui.banner.offsetWidth; ui.banner.classList.add('show'); bannerT = 2.7;
}
function uiTimers(dt) {
  if(game&&game.distract){game.distract.cd=Math.max(0,game.distract.cd-dt); const c=roster&&roster[game.controlled]; distractBtn.style.display=(isTouch&&game.mode==='play'&&c&&c!==van&&!c.inVan)?'block':'none'; distractBtn.textContent=game.distract.aiming?'THROW':('DISTRACT '+game.distract.uses);}
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) ui.toast.classList.remove('show'); }
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) ui.banner.classList.remove('show'); }
}

/* ---------- HUD ---------- */
const memo = {};
function setText(el, k, v) { if (memo[k] !== v) { memo[k] = v; el.textContent = v; return true; } return false; }
const STEP_NAMES = ['Break in', 'Crack the vault', 'Load the loot', 'Drive away'];
const BADGE_IC = { cuffed: 'cuffs', van: 'truck', bag: 'bag' };
function suspicion() {
  let s = 0;
  for (const g of guards) if (g.state !== 'ko') s = Math.max(s, g.meter);
  for (const c of cameras) s = Math.max(s, c.meter);
  for (const d of drones) s = Math.max(s, d.meter);
  for (const q of sensors) s = Math.max(s, q.meter);
  return s;
}
function updateHUD() {
  const o = game.objective;
  roster.forEach((m, i) => {
    const card = ui.cards[i], sel = i === game.controlled;
    if (memo['sel' + i] !== sel) { memo['sel' + i] = sel; card.setAttribute('aria-pressed', String(sel)); }
    const b = m === van ? '' : m.cuffed ? 'cuffed' : m.inVan ? 'van' : m.carrying ? 'bag' : '';
    if (memo['b' + i] !== b) { memo['b' + i] = b; const el = card.querySelector('.badge'); el.hidden = !b; el.innerHTML = b ? svg(BADGE_IC[b]) : ''; }
    const danger = m !== van && m.cuffed;
    if (memo['dg' + i] !== danger) { memo['dg' + i] = danger; card.classList.toggle('danger', danger); }
    const pl = takenBy(i), pb = game.coop.length && pl >= 0 ? 'P' + (pl + 1) : '';
    if (memo['pb' + i] !== pb) { memo['pb' + i] = pb; const el = card.querySelector('.pb'); el.hidden = !pb; el.textContent = pb; el.style.background = pb ? PCOL[pl] : ''; }
    const need = !!(o && o.who === m && pl < 0 && !game.intro);
    if (memo['nd' + i] !== need) { memo['nd' + i] = need; card.querySelector('.need').hidden = !need; }
  });
  if (o) {
    const cls = [0, 1, 2, 3].map(s => s < o.step ? 'done' : s === o.step ? 'active' : '').join(',');
    if (memo.steps !== cls) { memo.steps = cls; const lis = ui.stepper.querySelectorAll('li[data-s]'); cls.split(',').forEach((c, s) => { lis[s].className = c; }); }
    setText(ui.stepName, 'stepName', `${o.step + 1}. ${(MTYPES[level.mission] || MTYPES.vault).steps[o.step]}`);
    setText(ui.objText, 'objText', o.text);
    setText(ui.objSub, 'objSub', o.sub || '');
    const who = o.who ? (o.who.id || 'wheels') : '';
    if (memo.who !== who) { memo.who = who; ui.objWho.hidden = !who; ui.objWho.innerHTML = who ? POR[who] : ''; }
    const orad = !!o.radio;
    if (memo.orad !== orad) { memo.orad = orad; ui.objective.classList.toggle('radio', orad); }
  }
  setText(ui.take, 'take', fmtMoney(game.lootValue));
  const bagKey = bags.map(b => (b.secured ? 1 : 0)).join('');
  if (memo.bags !== bagKey) { memo.bags = bagKey; ui.bagRow.innerHTML = bags.map(b => `<i class="${b.secured ? 'got' : ''}"></i>`).join(''); }
  const a = game.alarm;
  let st, cls, pct;
  if (a.level > 0) {
    cls = 'stealth alarm'; pct = 1;
    if (a.level === 1) st = `Alarm! Lockdown in ${Math.max(0,Math.ceil(game.T.lockdown - a.t))}s`;
    else if (a.level === 2) st = `Cops arrive in ${Math.max(0,Math.ceil(game.T.police - a.t))}s`;
    else if (a.level === 3) st = `SWAT in ${Math.max(0,Math.ceil(game.T.swat - a.t))}s`;
    else if(a.level===4) st = `Surrounded in ${fmtTime(Math.max(0,game.T.surround - a.t))}`;
    else st = 'SURROUNDED — escape route still open';
  } else {
    pct = suspicion();
    st = pct < 0.02 ? 'Hidden' : pct < 0.4 ? 'Noticed' : pct < 0.75 ? 'Suspicious!' : 'Almost seen!';
    cls = pct < 0.02 ? 'stealth' : pct < 0.5 ? 'stealth warn' : 'stealth hot';
  }
  setText(ui.stealthTxt, 'st', st);
  ui.stealth.dataset.pressure = String(a.level||0);
  if (memo.stc !== cls) { memo.stc = cls; ui.stealth.className = cls; ui.stealthIc.innerHTML = svg(a.level ? 'siren' : 'eye'); ui.status.classList.toggle('alarm', a.level > 0); }
  const pw = Math.round(pct * 100);
  if (memo.pw !== pw) { memo.pw = pw; ui.stealthBar.style.width = pw + '%'; }
  const hb = game.hints > 0 ? String(game.hints) : Ads.canReward() ? 'ad' : '0';
  if (memo.hb !== hb) {
    memo.hb = hb; ui.hintBadge.className = 'hint-badge' + (hb === 'ad' ? ' ad' : ''); ui.hintBadge.innerHTML = hb === 'ad' ? svg('clap') : hb;
    ui.hintBtn.setAttribute('aria-label', hb === 'ad' ? 'Get a hint by watching a video (H)' : hb === '0' ? 'No hints left on this job (H)' : `Get a hint, ${hb} free (H)`);
  }
  const rk = level.radio ? `${game.radioFakes}|${ringingCall() ? 1 : 0}` : '';
  if (memo.rk !== rk) {
    memo.rk = rk; ui.radioChip.hidden = !rk;
    if (rk) { const n = game.radioFakes; ui.radioTxt.textContent = `${n} radio fake${n === 1 ? '' : 's'}`; ui.radioChip.className = 'radio-chip' + (n === 0 ? ' out' : n === 1 ? ' low' : '') + (rk.endsWith('|1') ? ' ring' : ''); }
  }
  const fl = String(game.follow);
  if (memo.fl !== fl) { memo.fl = fl; ui.followBtn.setAttribute('aria-pressed', fl); ui.followTop.setAttribute('aria-pressed', fl); }
  const cl = game.hint ? '' : coachLine();
  if (memo.coach !== cl) { memo.coach = cl; ui.coach.hidden = !cl; ui.coachText.textContent = cl; }
  if (lessonActive())ui.hintCard.hidden=true;
  if (!game.hint && !ui.hintCard.hidden) ui.hintCard.hidden = true;
  const act = game.currentAction || { label: 'ACT', disabled: true };
  if (setText(ui.actionLabel, 'act', act.label)) { ui.actionBtn.setAttribute('aria-label', act.label); ui.actionIcon.innerHTML = svg(ACT_IC[act.label]); }
  const gesture=act.disabled?'':act.kind==='hold'?'HOLD':'TAP';
  setText($('actionGesture'),'gesture',gesture);
  ui.actionBtn.setAttribute('aria-disabled',String(!!act.disabled));
  const dis = !!act.disabled;
  if (memo.dis !== dis) { memo.dis = dis; ui.actionBtn.classList.toggle('disabled', dis); }
  const sz = act.label.length <= 5 ? 'l' : act.label.length <= 7 ? 'm' : 's';
  if (memo.sz !== sz) { memo.sz = sz; ui.actionBtn.dataset.size = sz; }
  const p = act.kind === 'hold' && act.get ? Math.round(act.get() * 50) / 50 : 0;
  if (memo.p !== p) { memo.p = p; ui.actionBtn.style.setProperty('--p', p); }
  const kh = !lessonActive() && !game.intro && (game.time < 14 || (level.tutorial && game.coachIdx < 2));
  if (memo.kh !== kh) { memo.kh = kh; ui.kbdHint.classList.toggle('show', kh); }
  const ck = ['staff', 'security', 'vault'].filter(k => game.cards && game.cards[k]).join(',');
  if (memo.cards !== ck) { memo.cards = ck; ui.cardsChip.hidden = !ck; ui.cardsChip.innerHTML = ck ? ck.split(',').map(k => `<span class="kc" style="--kc:${CARD_COL[k]}">${svg('card')}<em>${k}</em></span>`).join('') : ''; }
  const chk = game.chal.map(c => c.st).join(',');
  if (memo.chal !== chk) {
    memo.chal = chk; ui.chalBox.hidden = !game.chal.length;
    ui.chalBox.innerHTML = game.chal.map(c => `<span class="ch ${c.st}" title="${chalText(c.id)}">${svg(CHAL[c.id].ic)}<em>${CHAL[c.id].name}</em><i>${c.st === 'fail' ? '\u2717' : c.st === 'done' ? '\u2713' : '\u2022'}</i></span>`).join('');
  }
}

/* ---------- minimap ---------- */
function bakeMini() {
  const s = 6; mmBase.width = MW * s; mmBase.height = MH * s;
  const m = mmBase.getContext('2d');
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const c = grid[y][x]; let col;
    switch (c) {
      case '=': col = '#1b2944'; break;
      case ',': col = '#243658'; break;
      case '%': case 'u': col = '#2f4a70'; break;
      case '#': case 'S': case 'H': col = '#d3e2ff'; break;
      case 'P': col = '#8fa8d2'; break;
      case 't': case 'd': case 'm': case 'k': case 'o': case 'T': case 'p': case 'f': col = '#5f7bab'; break;
      case 'x': col = '#8fa8d2'; break;
      case 'r': case 'g': case 'D': case 'Z': case 'C': case 'M': col = '#5f7bab'; break;
      case 'Q': col = door.Q && door.Q.locked ? '#ff7a7a' : '#4fdcb0'; break;
      case 'E': case 'L': col = door.E && door.E.locked ? '#ff7a7a' : '#4fdcb0'; break;
      case 'K': col = door.K.locked ? '#ff7a7a' : '#4fdcb0'; break;
      case 'B': col = door.B.locked ? '#ff7a7a' : '#4fdcb0'; break;
      case 'F': col = door.F.closed ? '#ff7a7a' : '#2e5089'; break;
      case 'V': col = door.V.open ? '#4fdcb0' : '#ffd35c'; break;
      default: col = zoneOf(x, y) === 'vault' ? '#3d5c92' : '#2e5089';
    }
    m.fillStyle = col; m.fillRect(x * s, y * s, s, s);
  }
  mmDirty = false;
}
function renderMinimap() {
  if (mmDirty) bakeMini();
  const m = mctx, W = mini.width, H = mini.height, k = W / (MW * TILE);
  m.clearRect(0, 0, W, H); m.drawImage(mmBase, 0, 0, W, H);
  const dot = (x, y, r, col, stroke) => { m.beginPath(); m.arc(x * k, y * k, r, 0, TAU); m.fillStyle = col; m.fill(); if (stroke) { m.lineWidth = 1.5; m.strokeStyle = stroke; m.stroke(); } };
  m.strokeStyle = '#ff4d4d'; m.lineWidth = 2;
  for (const l of lasers) if (laserOn(l)) { m.beginPath(); m.moveTo(l.x1 * k, l.y1 * k); m.lineTo(l.x2 * k, l.y2 * k); m.stroke(); }
  for (const b of bags) if (!b.secured && !b.carrier) dot(b.x, b.y, 3, '#ffd35c', '#0b1730');
  const on = camerasOnline();
  for (const c of cameras) dot(c.x, c.y, 2.5, on ? '#7fd8ff' : '#56627a');
  for (const s of sensors) { m.strokeStyle = !sensorsLive() ? '#56627a' : sensorScan(s) ? '#ff4d4d' : '#4fdcb0'; m.lineWidth = 1.5; m.beginPath(); m.arc(s.x * k, s.y * k, Math.max(3, s.r * k), 0, TAU); m.stroke(); }
  for (const d of drones) dot(d.x, d.y, 3, dronesLive() ? (d.meter > 0.02 ? '#ff6b5a' : '#c9f0ff') : '#56627a', '#0b1730');
  for (const p of cardPicks) if (!p.taken) dot(p.x, p.y, 2.5, CARD_COL[p.kind]);
  if (game.tgt && game.tgt.state !== 'secured') { const tp = game.tgt.bag && game.tgt.state !== 'locked' ? game.tgt.bag : game.tgt; dot(tp.x, tp.y, 4.5, '#ffd35c', '#1d2033'); }
  for (const g of guards) dot(g.x, g.y, 3.5, g.state === 'ko' ? '#6d7891' : (g.state === 'chase' || g.kind === 'swat') ? '#ff5a5a' : '#5a9bff', '#0b1730');
  const fl = Math.floor(game.time * 6) % 2;
  for (const p of police.cars) dot(p.x, p.y, 4, fl ? '#ff4d4d' : '#4d7dff');
  m.fillStyle = '#ff4d4d'; for (const b of police.blocks) m.fillRect(b.x * k, b.y * k, Math.max(3, b.w * k), b.h * k);
  m.save(); m.translate(van.x * k, van.y * k); m.rotate(van.angle);
  m.fillStyle = LOAD.paint.stripe; m.fillRect(-8, -4.5, 16, 9); m.strokeStyle = '#0b1730'; m.lineWidth = 1.5; m.strokeRect(-8, -4.5, 16, 9); m.restore();
  crew.forEach((c, i) => { if (!c.inVan) dot(c.x, c.y, i === game.controlled ? 5 : 4, c.cuffed ? '#ff4d4d' : c.color, i === game.controlled ? '#ffffff' : '#0b1730'); });
  const o = game.objective;
  if (o && o.target && Math.floor(game.time * 3) % 2) { m.strokeStyle = '#ffd35c'; m.lineWidth = 2; m.beginPath(); m.arc(o.target.x * k, o.target.y * k, 7, 0, TAU); m.stroke(); }
  const vw = cssW / view.scale, vh = cssH / view.scale;
  m.strokeStyle = 'rgba(234,242,255,0.6)'; m.lineWidth = 1.5; m.strokeRect((view.x - vw / 2) * k, (view.y - vh / 2) * k, vw * k, vh * k);
}

/* ---------- input ---------- */
const keys = new Set();
const input = { actionPressed: false, switchPressed: false, btnHeld: false, stick: { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 } };
const ACT_KEYS = ['KeyE', 'Space', 'Enter'];
const P2 = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', act: ['Enter', 'ShiftRight', 'Numpad0', 'Slash'], sw: ['ControlRight', 'Period', 'Numpad1'] };
const coopOn = () => !!(game && game.coop && game.coop.length);
const pads = [0, 1, 2].map(() => ({ x: 0, y: 0, act: false, sw: false, start: false }));
function padFor(p) { const n = coopOn() ? game.coop.length + 1 : 1; return n === 3 ? (p === 2 ? 0 : -1) : p; }
function pollPads() {
  const list = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
  for (let i = 0; i < 3; i++) {
    const s = pads[i], gp = list[i];
    if (!gp) { s.x = s.y = 0; s.act = s.sw = s.start = false; continue; }
    const b = k => !!(gp.buttons[k] && gp.buttons[k].pressed);
    let x = gp.axes[0] || 0, y = gp.axes[1] || 0; const m = Math.hypot(x, y);
    if (m < 0.22) { x = 0; y = 0; } else if (m > 1) { x /= m; y /= m; }
    if (b(14)) x = -1; if (b(15)) x = 1; if (b(12)) y = -1; if (b(13)) y = 1;
    s.x = x; s.y = y;
    const distract=b(10);
    const act = b(0) || b(7), sw = b(2) || b(3) || b(4) || b(5), start = b(9), fo = b(1), co = b(6), pk = b(8);
    if (game.mode === 'play' && !game.intro) { if (fo && !s.fo) toggleFollow(); if (co && !s.co) orderCome(); if (pk && !s.pk) orderPark(); }
    s.fo = fo; s.co = co; s.pk = pk;
    const p = [0, 1, 2].find(q => padFor(q) === i);
    if(p===0&&game.mode==='play'){
      if(game.distract.aiming && (s.x||s.y)) aimDistraction(s.x,s.y);
      if(distract&&!s.dis){ if(game.distract.aiming)fireDistraction();else toggleDistraction(); }
    } s.dis=distract;
    if (p !== undefined && game.mode === 'play') {
      if ((act && !s.act || sw && !s.sw) && game.intro) endIntro();
      else {
        if (act && !s.act) { if (p === 0) input.actionPressed = true; else PIN[p].ap = true; }
        if (sw && !s.sw) { if (p === 0) input.switchPressed = true; else PIN[p].sp = true; }
      }
    }
    if (start && !s.start) { if (game.mode === 'play') pauseGame(); else if (game.mode === 'pause') resumeGame(); }
    s.act = act; s.sw = sw; s.start = start;
  }
}
function padMove(p) { const i = padFor(p); if (i < 0) return null; const s = pads[i]; return (s.x || s.y) ? { x: s.x, y: s.y } : null; }
function padHeld(p) { const i = padFor(p); return i >= 0 && pads[i].act; }
function actionHeldNow() { return input.btnHeld || keys.has('KeyE') || keys.has('Space') || (!coopOn() && keys.has('Enter')) || padHeld(0); }
const norm = (x, y) => { const m = Math.hypot(x, y); return { x: x / m, y: y / m }; };
function readMove() {
  const co = coopOn(); let x = 0, y = 0;
  if (keys.has('KeyA') || (!co && keys.has('ArrowLeft'))) x -= 1;
  if (keys.has('KeyD') || (!co && keys.has('ArrowRight'))) x += 1;
  if (keys.has('KeyW') || (!co && keys.has('ArrowUp'))) y -= 1;
  if (keys.has('KeyS') || (!co && keys.has('ArrowDown'))) y += 1;
  if (x || y) { const q=norm(x,y); if(game&&game.distract&&game.distract.aiming) aimDistraction(q.x,q.y); return q; }
  const pm = padMove(0); if (pm) { if(game&&game.distract&&game.distract.aiming){ aimDistraction(pm.x,pm.y); return null; } return pm; }
  if (input.stick.active) return { x: input.stick.x, y: input.stick.y };
  return null;
}
function readMoveFor(pin) {
  if (pin.i === 1) {
    let x = 0, y = 0;
    if (keys.has(P2.left)) x -= 1; if (keys.has(P2.right)) x += 1; if (keys.has(P2.up)) y -= 1; if (keys.has(P2.down)) y += 1;
    if (x || y) return norm(x, y);
  }
  return padMove(pin.i);
}
const PIN = [
  { i: 0, action: null, pressed: () => input.actionPressed, held: () => actionHeldNow() },
  { i: 1, action: null, ap: false, sp: false, pressed() { return this.ap; }, held() { return P2.act.some(k => keys.has(k)) || padHeld(1); } },
  { i: 2, action: null, ap: false, sp: false, pressed() { return this.ap; }, held() { return padHeld(2); } },
];
window.addEventListener('keydown', e => {
  if (Ads.busy() || booting || orientationBlocked) return;
  Sound.ensure();
  if (game.mode === 'play' && game.intro) { e.preventDefault(); endIntro(); return; }
  if (game.mode === 'title' && e.code === 'Enter' && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); onPlay(); return; }
  if (!ui.shop.hidden) { if (e.code === 'Escape') { e.preventDefault(); closeShop(); } return; }
  if (game.mode === 'settings') { if (e.code === 'Escape') { e.preventDefault(); closeSettings(); } return; }
  if (e.code === 'Escape' && (game.mode === 'brief' || game.mode === 'levels')) { e.preventDefault(); (game.mode === 'brief' ? ui.briefBack : ui.levelsBack).click(); return; }
  if (game.mode === 'end' && e.code === 'KeyR' && !e.repeat) { e.preventDefault(); playLevel(levelIdx, true); return; }
  if (game.mode === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) { e.preventDefault(); requestResume(); return; }
  if (game.mode === 'offer') { if (e.code === 'Escape') { e.preventDefault(); closeHintOffer(false); } return; }
  if (game.mode !== 'play') return;
  if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Slash', 'Period'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  setTouch(false);
  keys.add(e.code);
  if (coopOn() && (P2.act.includes(e.code) || P2.sw.includes(e.code) || e.code.startsWith('Arrow'))) {
    if (P2.act.includes(e.code)) PIN[1].ap = true; else if (P2.sw.includes(e.code)) PIN[1].sp = true;
    return;
  }
  if (ACT_KEYS.includes(e.code)) input.actionPressed = true;
  else if (e.code === 'Tab' || e.code === 'KeyQ') input.switchPressed = true;
  else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') selectCrew(+e.code.slice(5) - 1);
  else if (e.code === 'Escape' || e.code === 'KeyP') pauseGame();
  else if (e.code === 'KeyM') toggleMute();
  else if (e.code === 'KeyF') toggleFollow();
  else if (e.code === 'KeyX'&&lessonAllows('orders')) orderCome();
  else if (e.code === 'KeyZ'&&lessonAllows('orders')) orderWait();
  else if (e.code === 'KeyV'&&lessonAllows('drive')) orderPark();
  else if(e.code==='KeyB'&&lessonAllows('orders'))orderMoveMode();
  else if(e.code==='KeyN'&&lessonAllows('orders'))orderContextInteract();
  else if (e.code === 'KeyC') toggleOrders();
  else if (e.code === 'KeyH') useHint();
  else if (!lessonActive() && e.code === 'KeyG') { if(game.distract.aiming) fireDistraction(); else toggleDistraction(); }
  else if (!lessonActive() && e.code === 'KeyR' && roster[game.controlled]===pixel) pixelElectronicDistraction();
});
window.addEventListener('keyup', e => keys.delete(e.code));
/* Embedded portals may place the game in a scrollable page: keep gameplay keys and the wheel inside the game. */
window.addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End'].includes(e.key)) e.preventDefault();
  else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) e.preventDefault();
});
window.addEventListener('wheel', e => {
  const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY), d = horiz ? e.deltaX : e.deltaY;
  for (let el = e.target instanceof Element ? e.target : null; el && el !== document.body; el = el.parentElement) {
    const room = horiz ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight;
    if (room > 1 && /(auto|scroll)/.test(horiz ? getComputedStyle(el).overflowX : getComputedStyle(el).overflowY)) {
      const pos = horiz ? el.scrollLeft : el.scrollTop;
      if (d > 0 ? pos < room - 1 : pos > 0) return; // an inner panel can still scroll this way
    }
  }
  e.preventDefault();
}, { passive: false });
window.addEventListener('blur', () => { keys.clear(); input.btnHeld = false; });

function stickXY(e) { const r = app.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
canvas.addEventListener('pointerdown', e => {
  if (Ads.busy()||booting||orientationBlocked) return;
  Sound.ensure();
  if (e.pointerType === 'touch') setTouch(true);
  if (game.mode === 'play' && game.intro) { endIntro(); return; }
  if (game.mode !== 'play' || input.stick.active) return;
  const [px, py] = stickXY(e);
  if(game.commandMode==='MOVE'&&game.commandActor){const wx=(px*dpr-(canvas.width/2-view.x*view.scale*dpr))/(view.scale*dpr),wy=(py*dpr-(canvas.height/2-view.y*view.scale*dpr))/(view.scale*dpr);const c=game.commandActor;game.commandMode=null;game.commandActor=null;if(!circleHits(wx,wy,c.r,solidForCrew)&&issueCrewOrder(c,'MOVE',{x:wx,y:wy})){toast(`${c.name}: moving.`,1.4);popup(wx,wy-10,'MOVE',c.color,11);}else toast('BLOCKED — choose a clear floor point.',1.8);e.preventDefault();return;}
  if(game.distract&&game.distract.aiming&&e.pointerType==='touch'){ const c=roster[game.controlled], wx=(px*dpr-(canvas.width/2-view.x*view.scale*dpr))/(view.scale*dpr), wy=(py*dpr-(canvas.height/2-view.y*view.scale*dpr))/(view.scale*dpr); aimDistraction(wx-c.x,wy-c.y); fireDistraction(); e.preventDefault(); return; }
  if (px > cssW * 0.6) return;
  const st = input.stick; st.active = true; st.id = e.pointerId; st.ox = px; st.oy = py; st.x = 0; st.y = 0;
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  ui.stick.classList.remove('idle'); ui.stick.style.left = px + 'px'; ui.stick.style.top = py + 'px'; ui.stick.style.bottom = 'auto';
  ui.knob.style.transform = '';
  e.preventDefault();
});
canvas.addEventListener('pointermove', e => {
  const st = input.stick; if (!st.active || e.pointerId !== st.id) return;
  const [px, py] = stickXY(e); const dx = px - st.ox, dy = py - st.oy, R = 52, d = Math.hypot(dx, dy), k = d > R ? R / d : 1;
  st.x = dx * k / R; st.y = dy * k / R;
  ui.knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
});
function endStick() {
  const st = input.stick; st.active = false; st.id = null; st.x = 0; st.y = 0;
  ui.stick.classList.add('idle'); ui.stick.style.left = ''; ui.stick.style.top = ''; ui.stick.style.bottom = ''; ui.knob.style.transform = '';
}
canvas.addEventListener('pointerup', e => { if (e.pointerId === input.stick.id) endStick(); });
canvas.addEventListener('pointercancel', e => { if (e.pointerId === input.stick.id) endStick(); });
ui.actionBtn.addEventListener('pointerdown', e => {
  e.preventDefault(); if (Ads.busy() || booting || orientationBlocked || game.mode!=='play') return; Sound.ensure(); if (e.pointerType === 'touch') setTouch(true);
  if (game.intro) { endIntro(); return; }
  input.btnHeld = true; input.actionPressed = true;
  try { ui.actionBtn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => ui.actionBtn.addEventListener(ev, () => { input.btnHeld = false; }));
ui.actionBtn.addEventListener('contextmenu', e => e.preventDefault());
ui.switchBtn.addEventListener('pointerdown', e => { e.preventDefault(); if(game.mode!=='play'||Ads.busy()||orientationBlocked)return; Sound.ensure(); input.switchPressed = true; });
ui.followBtn.addEventListener('pointerdown', e => { e.preventDefault(); Sound.ensure(); toggleFollow(); });
ui.ordersBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Sound.ensure(); toggleOrders(); });
ui.ordersTop.addEventListener('click', () => { Sound.ensure(); toggleOrders(); });
ui.orders.addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-ord]'); if (!b) return;
  e.preventDefault(); e.stopPropagation(); Sound.ensure();
  const k = b.dataset.ord;
  if(k==='come')orderCome();else if(k==='wait')orderWait();else if(k==='follow'){closeOrders();toggleFollow();}else if(k==='park')orderPark();else if(k==='move')orderMoveMode();else if(k==='interact')orderContextInteract();else if(k==='deliver')orderDeliver();else if(k==='regroup')orderRegroup();
});
ui.followTop.addEventListener('click', () => { toggleFollow(); ui.followTop.blur(); });
ui.hintBtn.addEventListener('click', () => { Sound.ensure(); useHint(); ui.hintBtn.blur(); });
ui.hintClose.addEventListener('click', () => { game.hint = null; ui.hintCard.hidden = true; });
ui.hintSwitch.addEventListener('click', () => { selectCrew(+ui.hintSwitch.dataset.i); ui.hintSwitch.hidden = true; });
ui.coachClose.addEventListener('click', () => { if (game.tip) game.tip = null; else game.coachHidden = level.tutorial ? game.coachIdx : 0; memo.coach = null; });
ui.cards.forEach(ch => ch.addEventListener('click', () => { Sound.ensure(); selectCrew(+ch.dataset.i); ch.blur(); }));

ui.mapBtn.addEventListener('click', e => {
  e.stopPropagation(); const on = !document.body.classList.contains('map-on');
  document.body.classList.toggle('map-on', on); ui.mapBtn.setAttribute('aria-pressed', String(on)); store.set('hc_map', on); ui.mapBtn.blur();
});
if (store.get('hc_map', false)) { document.body.classList.add('map-on'); ui.mapBtn.setAttribute('aria-pressed', 'true'); }
let objOpenT = null;
ui.objective.addEventListener('click', () => {
  if (!document.body.classList.contains('compact')) return;
  ui.objective.classList.toggle('open'); clearTimeout(objOpenT); objOpenT = setTimeout(() => ui.objective.classList.remove('open'), 5000);
});

/* ---------- GameDistribution SDK: owned requests and SDK pause authority ---------- */
const Ads = (() => {
  const MIN_MIDGAME_GAMEPLAY_MS=60000;
  let ready=false, adBusy=false, sdkPaused=false, gameplayOn=false, preRollDone=false;
  let gameplayStartedAt=0, gameplayMs=0, rewardAvailable=false, preloadPending=false, activeAd=null;
  let lastAdAt=-Infinity, disabledForSession=false, externalRecoveryTimer=null;
  const sdk=()=>window.gdsdk;
  const usable=()=>ready&&!disabledForSession&&sdk()&&typeof sdk().showAd==='function';
  const busy=()=>adBusy||sdkPaused;
  const playedMs=()=>gameplayMs+(gameplayOn?Math.max(0,performance.now()-gameplayStartedAt):0);
  function setBlock(on,type){
    adBusy=!!on;ui.adScreen.hidden=!on;
    $('adRecovery').hidden=true;
    if(on){ui.adClaim.textContent=type==='rewarded'?'Reward video':'Ad break';ui.adSkip.textContent='Your heist is paused while the video loads.';}
  }
  function gameplay(on){
    on=!!on&&!!game&&game.mode==='play'&&!game.intro&&!orientationBlocked&&!document.hidden&&!busy();
    if(on===gameplayOn)return;
    if(on){gameplayOn=true;gameplayStartedAt=performance.now();}
    else {if(gameplayOn)gameplayMs+=Math.max(0,performance.now()-gameplayStartedAt);gameplayOn=false;}
  }
  function finish(a,ok){
    if(activeAd!==a||!a||a.settled)return;
    a.settled=true;clearTimeout(a.watchdog);clearTimeout(a.recoveryTimer);activeAd=null;
    Sound.setAdMute(sdkPaused);setBlock(sdkPaused,a.type);
    diagnostics.event('ad_end',{type:a.type,reward:!!ok&&a.type==='rewarded'});
    if(a.cb)a.cb(!!ok);
    gameplay(true);
  }
  function preloadRewarded(){
    if(!usable()||preloadPending||typeof sdk().preloadAd!=='function')return;
    preloadPending=true;
    try{Promise.resolve(sdk().preloadAd('rewarded')).then(()=>{rewardAvailable=true;},()=>{rewardAvailable=false;}).finally(()=>{preloadPending=false;});}
    catch(e){preloadPending=false;rewardAvailable=false;console.warn('[GameDistribution] Reward preload unavailable',e);}
  }
  function handleEvent(event){
    if(!event||!event.name)return;
    diagnostics.event('sdk',{sdkEvent:event.name});
    if(event.name==='SDK_READY'){ready=true;preloadRewarded();return;}
    if(event.name==='SDK_GAME_PAUSE'){
      sdkPaused=true;gameplay(false);resetInput();Sound.setAdMute(true);
      setBlock(true,activeAd?activeAd.type:'midgame');
      if(activeAd){activeAd.started=true;clearTimeout(activeAd.watchdog);}
      else {clearTimeout(externalRecoveryTimer);externalRecoveryTimer=setTimeout(()=>{if(!sdkPaused)return;ui.adSkip.textContent='The ad has not returned control. Reload to recover your last saved progress.';$('adRecovery').hidden=false;diagnostics.event('ad_terminal_missing',{type:'external'});},120000);}
      return;
    }
    if(event.name==='SDK_REWARDED_WATCH_COMPLETE'){
      if(activeAd&&activeAd.type==='rewarded')activeAd.rewarded=true;
      return;
    }
    if(event.name==='SDK_GAME_START'){
      clearTimeout(externalRecoveryTimer);
      sdkPaused=false;Sound.setAdMute(false);
      const a=activeAd;
      if(a){finish(a,a.type!=='rewarded'||a.rewarded);}
      else {setBlock(false);gameplay(true);}
      return;
    }
    if(event.name==='AD_ERROR'||event.name==='SDK_ERROR'){
      clearTimeout(externalRecoveryTimer);
      console.warn('[GameDistribution]',event.name,event);
      sdkPaused=false;Sound.setAdMute(false);
      if(activeAd)finish(activeAd,false);else setBlock(false);
      gameplay(true);
    }
  }
  // Drain the bootstrap queue once, then receive live events without keeping history.
  const queued=(window.hcGDEvents||[]).splice(0);
  window.hcGDListening=true;
  window.addEventListener('hc-gd-event',e=>handleEvent(e.detail));
  for(const e of queued)handleEvent(e);
  async function init(){
    try{await window.hcSDKReady;ready=!!(sdk()&&typeof sdk().showAd==='function');if(ready)preloadRewarded();return ready;}
    catch(e){console.warn('[GameDistribution] SDK unavailable',e);return false;}
  }
  function request(type,cb){
    if(!usable()||busy()){if(cb)cb(false);return;}
    gameplay(false);resetInput();setBlock(true,type);lastAdAt=performance.now();
    const a=activeAd={type,cb,started:false,rewarded:false,settled:false,watchdog:null,recoveryTimer:null};
    diagnostics.event('ad_request',{type});
    a.watchdog=setTimeout(()=>{
      if(activeAd!==a||a.started||sdkPaused)return;
      // A late SDK may still pause us; disable new requests to avoid ambiguous ownership.
      disabledForSession=true;diagnostics.event('ad_load_timeout',{type});finish(a,false);
    },15000);
    a.recoveryTimer=setTimeout(()=>{
      if(activeAd!==a)return;
      ui.adSkip.textContent='The ad has not returned control. Reload to recover your last saved progress.';
      $('adRecovery').hidden=false;
      diagnostics.event('ad_terminal_missing',{type});
      // Never advance gameplay underneath an ad that still owns the screen.
    },120000);
    try{
      const result=type==='rewarded'?sdk().showAd('rewarded'):sdk().showAd();
      if(result&&typeof result.then==='function')result.then(()=>{
        if(activeAd!==a||a.settled||sdkPaused)return;
        finish(a,a.type!=='rewarded'||a.rewarded);
      },e=>{
        if(activeAd!==a||a.settled)return;
        console.warn('[GameDistribution] Ad unavailable',e);sdkPaused=false;finish(a,false);
      });
    }catch(e){console.warn('[GameDistribution] Ad request failed',e);sdkPaused=false;finish(a,false);}
  }
  function preroll(cb){if(preRollDone){cb();return;}preRollDone=true;if(!usable()){cb();return;}request('preroll',()=>cb());}
  function commercial(cb){
    if(!usable()||lessonActive()||(!level.endless&&!level.daily&&levelIdx<3)||playedMs()<MIN_MIDGAME_GAMEPLAY_MS||performance.now()-lastAdAt<180000){cb();return;}
    request('midgame',()=>cb());
  }
  const canReward=()=>usable()&&rewardAvailable&&levelIdx!==0&&!lessonActive();
  function rewarded(cb){if(!canReward()){cb(false);return;}rewardAvailable=false;request('rewarded',ok=>{preloadRewarded();cb(ok);});}
  return {init,loaded(){},gameplay,preroll,commercial,canReward,rewarded,busy};
})();

/* ---------- hints ---------- */
function useHint() {
  if (game.mode !== 'play' || game.intro || Ads.busy() || !lessonAllows('hint')) return;
  if (game.hints > 0) { game.hints -= 1; game.hintsUsed += 1; revealHint(false); return; }
  if (!Ads.canReward()) { toast('No hints left on this job.', 2.4); return; }
  game.mode = 'offer'; keys.clear(); input.btnHeld = false; endStick();
  game.hint = null; ui.hintCard.hidden = true;
  Ads.gameplay(false);
  ui.offer.hidden = false; ui.offerKeep.focus({ preventScroll: true });
}
function closeHintOffer(watch) {
  if (game.mode !== 'offer' || Ads.busy()) return;
  ui.offer.hidden = true;
  const offeredGame=game;
  const back = () => { if(game!==offeredGame||game.mode!=='offer')return;game.mode = 'play'; lastT = performance.now(); blurActive(); Ads.gameplay(true); };
  if (!watch) { back(); return; }
  Ads.rewarded(ok => {
    if (game!==offeredGame||game.mode !== 'offer') return;
    back();
    if (ok) { game.hintsUsed += 1; revealHint(true); } else toast('No hint this time.', 2.4);
  });
}
function revealHint(reward) {
  const h = getHint();
  const path = h.to ? hintPath(h.from, h.to, h.van) : null;
  game.hint = { text: h.text, from: h.from, to: h.to, path, t: 13 };
  ui.hintText.textContent = h.text;
  const wi = roster.indexOf(h.who);
  if (wi >= 0 && wi !== game.controlled) { ui.hintSwitch.hidden = false; ui.hintSwitch.textContent = `Switch to ${roster[wi].name}`; ui.hintSwitch.dataset.i = wi; }
  else ui.hintSwitch.hidden = true;
  ui.hintCard.hidden = false;
  if (reward) { ui.hintCard.classList.remove('pop'); void ui.hintCard.offsetWidth; ui.hintCard.classList.add('pop'); Sound.sfx.cash(); toast('Hint unlocked. Thanks for watching!', 2.6); }
  else Sound.sfx.hacked();
}
function toggleFollow() {
  if (game.mode !== 'play'||!lessonAllows('follow')) return;
  game.follow = !game.follow;
  for(const c of crew)crewOrderClear(c); if(game){game.crewReservations={};game.commandMode=null;game.commandActor=null;}
  toast(game.follow ? 'Follow on: the others walk behind whoever you control.' : 'Follow off: the others wait where they are.', 2.6);
  Sound.sfx.click();
}

/* ---------- screens ---------- */
const MENU = new Set(['title', 'levels', 'brief', 'shop', 'settings','underworld','reveal']);
const PLAN = [
  ['lock', 'Break in', 'Pixel hacks the staff door or the back door.'],
  ['dial', 'Crack the vault', 'Pixel holds CRACK at the panel beside the vault.'],
  ['bag', 'Load the loot', 'Anyone carries bags to the ice cream truck.'],
  ['truck', 'Drive away', 'Everyone in the truck, then Wheels drives off the map.'],
];
const planHTML = () => (MTYPES[level.mission] || MTYPES.vault).plan.map((p, i) => `<li><span class="n">${i + 1}</span><span class="pi">${svg(p[0])}</span><span><b>${p[1]}</b><span>${p[2]}</span></span></li>`).join('');
const starHTML = n => [0, 1, 2].map(i => `<span class="${i < n ? '' : 'off'}">\u2605</span>`).join('');
const guardLine = L => `${L.guards.length} guard${L.guards.length > 1 ? 's' : ''}`;
let briefIdx = 0;
function show(name) {
  if(name!=='play')Ads.gameplay(false);
  if(name!=='end')cancelAnimationFrame(stashAnim);
  for(const [id,key] of [['underworldScreen','underworld'],['revealScreen','reveal'],['recoveryScreen','recovery']])$(id).hidden=name!==key;
  if(name==='recovery')game.mode='recovery';
  document.body.classList.toggle('underworld-play',name==='play'&&!!level.endless);
  document.body.classList.remove('lesson-help');
  document.body.dataset.screen = name;
  if(name === 'pause') { $('pauseObjective').textContent = ui.objText.textContent; $('pauseCrew').textContent = roster.map(c => c.name + ': ' + (c===van ? 'Getaway ready' : c.cuffed ? 'Cuffed' : c.inVan ? 'In van' : c.carrying ? 'Carrying loot' : 'On site')).join(' · '); }
  if(typeof keys!=='undefined')keys.clear();input.actionPressed=false;input.switchPressed=false;input.btnHeld=false;if(game){game.commandMode=null;}
  ui.title.hidden = name !== 'title'; ui.levels.hidden = name !== 'levels'; ui.brief.hidden = name !== 'brief';
  ui.pause.hidden = name !== 'pause'; ui.end.hidden = name !== 'end';
  ui.shop.hidden = name !== 'shop'; ui.settings.hidden = name !== 'settings';
  ui.hud.hidden = !(name === 'play' || name === 'pause');
  const inHQ = name === 'title' || name === 'levels' || name === 'brief' || name === 'shop' || name === 'settings';
  if (ui.hqNav) ui.hqNav.hidden = !inHQ;
  if (ui.hqProgress) ui.hqProgress.hidden = !inHQ || name === 'title';
  if (inHQ) refreshHQHeader(name);
  if (MENU.has(name)) game.mode = name;
}
function refreshHQHeader(active) {
  const p = loadProgress();
  const stars = p.stars.reduce((a, b) => a + (b || 0), 0);
  const nextCase = clamp(p.unlocked || 0,0,JOB_COUNT-1), nextL = LEVELS[nextCase];
  $('homeJobNumber').textContent=String(nextCase+1).padStart(2,'0'); $('homeJobName').textContent=nextL.name; $('homeJobType').textContent=(MTYPES[nextL.mission]||MTYPES.vault).tag + ' / ' + guardLine(nextL); $('homeDistrictName').textContent=DISTRICTS[nextL.district].name;
  document.querySelectorAll('[data-city]').forEach(el=>el.classList.toggle('current',+el.dataset.city===nextL.district));
  $('weeklyNotice').textContent=p.weekly && p.weekly.key===isoWeekKey() && p.weekly.done ? 'Filed & paid. Nice work.' : 'Clean getaway / $12,000 bonus';
  const cleared = p.stars.filter(v => (v || 0) > 0).length;
  const d = clamp(Math.floor((p.unlocked || 0) / 20), 0, DISTRICTS.length - 1);
  if (ui.hqDistrict) ui.hqDistrict.textContent = DISTRICTS[d].name;
  if (ui.hqJobs) ui.hqJobs.textContent = `${cleared} / ${JOB_COUNT}`;
  if (ui.hqStars) ui.hqStars.textContent = `${stars}`;
  if (ui.hqCash) ui.hqCash.textContent = fmtMoney(p.cash);
  if (ui.hqNav) ui.hqNav.querySelectorAll('[data-hq]').forEach(b => {
    const key = b.dataset.hq, current = (active === 'levels' && key === 'jobs') || (active === 'shop' && key === 'shop') || (active === 'settings' && key === 'settings') || (active === 'title' && key === 'title') || (active === 'brief' && key === 'jobs');
    if (current) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  if (ui.homeProgress) {
    const next = clamp(p.unlocked || 0, 0, JOB_COUNT - 1);
    ui.homeProgress.innerHTML = `<span><b>${cleared}</b> / ${JOB_COUNT} jobs cleared</span><span><b>${stars}</b> stars</span><span>Stash <b>${fmtMoney(p.cash)}</b></span><span>Next: <b>Job ${next + 1}</b></span>`;
  }
  if (ui.continueTxt) ui.continueTxt.textContent = cleared ? `Continue from Job ${clamp((p.unlocked || 0) + 1, 1, JOB_COUNT)}` : 'Choose your first contract';
}
function refreshBest() {
  const p = loadProgress(), s = p.stars.reduce((a, b) => a + (b || 0), 0);
  const gh = Array.isArray(p.ghost) ? p.ghost.filter(Boolean).length : 0;
  const gold=Object.values(p.medals||{}).reduce((n,m)=>n+['stealth','loot','time'].filter(k=>(m[k]||0)>=3).length,0), clean=Object.values(p.cleanRuns||{}).filter(Boolean).length, contracts=Object.keys(p.contracts||{}).length;
  ui.bestTxt.textContent = s > 0 ? `${s} of ${JOB_COUNT * 3} stars collected` + (gh ? `, ${gh} ghost run${gh === 1 ? '' : 's'}` : '') + ` · ${gold} gold medals · ${clean} clean runs · ${contracts} contracts` : '';
}
function refreshTitle() {
  refreshBest();
  const p = loadProgress();
  refreshHQHeader('title');refreshFrontDoor(p);
  ui.shopStash.textContent = p.cash > 0 ? `${fmtMoney(p.cash)} in the stash` : 'Spend your cut on gear';
  const ok = (p.unlocked | 0) >= 2;
  ui.dailyBtn.disabled = !ok; ui.dailyBtn.classList.remove('hot');
  if (!ok) { ui.dailyTxt.textContent = 'Unlocks after job 2'; return; }
  const L = makeDaily(), d = loadProgress().daily;
  if (d.paid) ui.dailyTxt.textContent = `Done today, best ${fmtMoney(d.best || 0)}`;
  else { ui.dailyTxt.textContent = `Today: ${L.twist}, +${fmtMoney(L.bonus)}`; ui.dailyBtn.classList.add('hot'); }
}
function resetMemo() { for (const k in memo) delete memo[k]; }
function blurActive() { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
let curDistrict = 0, selectedJob = null, playerCount = clamp(store.get('hc_players', 1) | 0, 1, 3);
function selectJobPreview(i, focusButton) {
  const p = loadProgress(), L = LEVELS[i];
  if (!L || i > (p.unlocked || 0)) return;
  selectedJob = i;
  ui.jobList.querySelectorAll('.lv').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.job === i)));
  const mt = MTYPES[L.mission] || MTYPES.vault, stars = p.stars[i] || 0, best = p.best[i] || 0;
  ui.jobPreviewIcon.innerHTML = svg(mt.ic); ui.jobPreviewIcon.style.background = mt.col;
  ui.jobPreviewNum.textContent = `Job ${i + 1} // ${DISTRICTS[L.district].name}`;
  ui.jobPreviewName.textContent = L.name;
  ui.jobPreviewMeta.textContent = `${mt.tag} contract. ${L.blurb}`;
  const chips = [L.tag, guardLine(L), L.night ? 'Night' : null, L.cams ? `${L.cams} cameras` : 'No cameras', L.lasers ? `${L.lasers} lasers` : null, L.sensors ? `${L.sensors} sensors` : null, L.drones ? `${L.drones} drones` : null].filter(Boolean);
  ui.jobPreviewChips.innerHTML = chips.map(x => `<span>${x}</span>`).join('');
  ui.jobPreviewResult.innerHTML = best ? `Best take <b>${fmtMoney(best)}</b> · ${stars}/3 stars` : `${stars}/3 stars earned · No best take yet`;
  const med=p.medals[String(i)]||{}, contract=best>0?deterministicContract(L):null;
  ui.jobPreviewResult.innerHTML += '<br>Medals: S '+replayMedalName(med.stealth||0)+' / L '+replayMedalName(med.loot||0)+' / T '+replayMedalName(med.time||0)+(contract?'<br>Replay: '+contract.name+' · +'+fmtMoney(contract.reward):'');
  ui.jobPreviewBtn.disabled = false;
  ui.jobPreviewBtn.setAttribute('aria-label', `View briefing for Job ${i + 1}: ${L.name}`);
  if (focusButton) ui.jobPreviewBtn.focus({ preventScroll: true });
}
function renderJobs() {
  const p = loadProgress(), un = p.unlocked || 0;
  ui.distTabs.textContent = '';
  DISTRICTS.forEach((D, d) => {
    const t = document.createElement('button'), got = p.stars.slice(d * 20, d * 20 + 20).reduce((sum, v) => sum + (v || 0), 0);
    const open = un >= d * 20;
    t.type = 'button'; t.className = 'dist' + (open ? '' : ' locked'); t.setAttribute('aria-pressed', String(d === curDistrict)); t.style.setProperty('--dc', D.col);
    t.innerHTML = `<span></span><small></small><i class="dbar" aria-hidden="true"><i style="width:${Math.round(got / 60 * 100)}%"></i></i>` + (D.fresh && !got ? '<em class="dnew">New</em>' : '');
    t.firstChild.textContent = `${d + 1}. ${D.name}`; t.children[1].textContent = open ? `${got} of 60 stars` : 'Locked';
    t.addEventListener('click', () => { curDistrict = d; selectedJob = null; Sound.sfx.click(); renderJobs(); const nt = ui.distTabs.children[d]; if (nt) nt.focus({ preventScroll: true }); });
    ui.distTabs.appendChild(t);
  });
  requestAnimationFrame(centerDistrict);
  document.body.dataset.district=curDistrict;
  $('campaignStrip').innerHTML='<span>'+['NEIGHBORHOOD WATCH / MOSTLY NAPPING','CITY CENTER / EYES EVERYWHERE','PORT AUTHORITY / HANDLE WITH CARE','PRIVATE PROPERTY / PUBLIC AMBITION','RESTRICTED / NEED TO KNOW','SKYLINE / ACCESS DENIED','PRECIOUS CARGO / PLEASE DO NOT TOUCH','THE MINT / MONEY DOES GROW HERE'][curDistrict]+'</span><b>SECTOR 0'+(curDistrict+1)+'</b>';
  const D = DISTRICTS[curDistrict], districtStart = curDistrict * 20, districtEnd = districtStart + 19;
  const districtStars = p.stars.slice(districtStart, districtStart + 20).reduce((sum, v) => sum + (v || 0), 0);
  ui.distHead.textContent = `${D.name} // ${D.sub} // Jobs ${districtStart + 1}–${districtEnd + 1} // ${districtStars}/60 stars`;
  ui.jobList.textContent = '';
  for (let i = districtStart; i <= districtEnd; i++) {
    const L = LEVELS[i], locked = i > un, stars = p.stars[i] || 0, li = document.createElement('li'), btn = document.createElement('button');
    const mt = MTYPES[L.mission] || MTYPES.vault;
    btn.type = 'button'; btn.className = 'lv' + (i === un ? ' next' : '') + (L.night ? ' night' : ''); btn.disabled = locked; btn.dataset.job = i; btn.style.setProperty('--mc', mt.col);
    const gh = !locked && Array.isArray(p.ghost) && !!p.ghost[i], fresh = !locked && !!L.newThing;
    if (locked) btn.innerHTML = `${svg('lock')}<span class="job-no">JOB ${i + 1}</span><span class="job-title">CLASSIFIED</span><span class="job-meta"><i>LOCKED</i></span>`;
    else btn.innerHTML = `<span class="job-card-top"><span class="job-no">JOB ${i + 1}</span><span class="job-stars">${starHTML(stars)}</span></span><span class="job-title">${L.name}</span><span class="job-meta"><i>${mt.tag}</i><i>${L.tag}</i>${L.night ? '<i>NIGHT</i>' : ''}</span>${gh ? `<span class="lg">${svg('ghost')}</span>` : ''}${fresh ? '<span class="lnew" aria-hidden="true"></span>' : ''}<span class="lm" style="--mc:${mt.col}" aria-hidden="true">${svg(mt.ic)}</span>`;
    if(!locked){const meta=document.createElement('span');meta.className='file-intel';meta.textContent=guardLine(L)+' · '+(L.cams||0)+' cams'+(L.target?' · Target '+fmtMoney(L.target.value):'');btn.appendChild(meta);}
    btn.setAttribute('aria-label', `Job ${i + 1}: ${L.name}, ${mt.tag} job${locked ? ', locked' : `, ${stars} of 3 stars${gh ? ', ghost run' : ''}${fresh ? ', something new' : ''}`}`);
    btn.addEventListener('click', () => { Sound.sfx.click(); selectJobPreview(i); });
    li.appendChild(btn); ui.jobList.appendChild(li);
  }
  ui.lvStashTxt.textContent = fmtMoney(p.cash);
  const auto = selectedJob != null && selectedJob >= districtStart && selectedJob <= districtEnd && selectedJob <= un ? selectedJob : clamp(un, districtStart, Math.min(un, districtEnd));
  if (auto >= districtStart && auto <= districtEnd && auto <= un) selectJobPreview(auto);
  else { selectedJob = null; ui.jobPreviewName.textContent = 'District locked'; ui.jobPreviewMeta.textContent = 'Clear the previous district to open these case files.'; ui.jobPreviewChips.textContent = ''; ui.jobPreviewResult.textContent = ''; ui.jobPreviewIcon.innerHTML = svg('lock'); ui.jobPreviewBtn.disabled = true; }
  refreshHQHeader('levels');
}
function centerDistrict() {
  const at = ui.distTabs.children[curDistrict];
  if (!at || ui.distTabs.scrollWidth <= ui.distTabs.clientWidth) return;
  const cr = ui.distTabs.getBoundingClientRect(), ar = at.getBoundingClientRect();
  ui.distTabs.scrollLeft += (ar.left + ar.width / 2) - (cr.left + cr.width / 2);
}
function openLevels() {
  Sound.ensure(); Sound.sfx.click();
  curDistrict = Math.min(DISTRICTS.length - 1, Math.floor((loadProgress().unlocked || 0) / 20));
  renderJobs(); show('levels'); ui.levels.scrollTop = 0;
  const nx = ui.jobList.querySelector('.lv.next') || ui.jobList.querySelector('.lv:not(:disabled)');
  if (nx) nx.focus({ preventScroll: true });
}
const PLAYER_NOTES = ['Solo: switch between the crew with Tab or 1 to 3. Controllers work too.',
  'Player 1: WASD, E to act, Tab to switch. Player 2: arrow keys, Enter to act, Right Ctrl to switch. Controllers work too.',
  'Players 1 and 2 use the keyboard as above. Player 3 needs a game controller: left stick, A to act, X to switch.'];
function renderPlayers() {
  ui.playerPick.querySelectorAll('.pbtn').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.n === playerCount)));
  ui.playerNote.textContent = PLAYER_NOTES[playerCount - 1];
}
ui.playerPick.addEventListener('click', e => {
  const b = e.target.closest('.pbtn'); if (!b) return;
  playerCount = +b.dataset.n; store.set('hc_players', playerCount); Sound.sfx.click(); renderPlayers();
});
/* ==========================================================================
   PLANNING PANEL: target, payout, routes, challenges, crew notes
   ========================================================================== */
function drawPlanningMap(route) {
  const c=$('planningMap'), g=c.getContext('2d');
  renderMinimap(); g.fillStyle='#102e39';g.fillRect(0,0,c.width,c.height);
  g.drawImage(mini,0,0,c.width,c.height);
  g.fillStyle='#ffe19a';g.font='bold 15px monospace';g.fillText('ENTRY / '+route.toUpperCase(),14,24);
}
function renderPlanning(i, L) {
  const mt = MTYPES[L.mission] || MTYPES.vault, t = L.target, cb = 20000 + 5000 * Math.min(7, L.district);
  ui.briefTarget.style.setProperty('--mc', mt.col); ui.briefTgtIc.innerHTML = svg(mt.ic);
  ui.briefType.textContent = `${mt.tag} job`;
  ui.briefTgtName.textContent = t ? t.name.replace(/^the /, '') : 'The vault';
  ui.briefGoal.textContent = mt.goal;
  const loose = lootBags().reduce((a, b) => a + b.value, 0);
  ui.briefPay.textContent = fmtMoney((t ? t.value : 0) + loose + 50000 + (L.challenges || []).length * cb);
  const list = approachList(), cur = list.some(a => a.id === approachFor[i]) ? approachFor[i] : 'front';
  ui.briefRoutes.innerHTML = list.map(a => `<button type="button" class="route" role="radio" aria-checked="${a.id === cur}" data-route="${a.id}">${svg(a.id === 'front' ? 'door' : a.id === 'back' ? 'lock' : 'truck')}<b>${a.name}</b><small>${a.note}</small></button>`).join('');
  drawPlanningMap(cur);
  ui.routeNote.textContent = list.find(a => a.id === cur).note;
  const ch = L.challenges || [];
  ui.chalSec.hidden = !ch.length;
  ui.briefChal.innerHTML = ch.map(id => `<li><span class="ci">${svg(CHAL[id].ic)}</span><span><b>${CHAL[id].name}.</b> ${chalText(id)}</span><span class="cb">+${fmtMoney(cb)}</span></li>`).join('');
  ui.briefNotes.textContent = mt.notes + ((L.cardLv || 0) >= 1 ? ' Guards carry keycards, and spares turn up in drawers and lockers.' : '');
  ui.briefDist.textContent = `${DISTRICTS[L.district].name}. ${DCFG[L.district].mech}`; ui.briefDist.style.setProperty('--dc', DISTRICTS[L.district].col);
  const pp = loadProgress();
  const crewData = [
    ['pixel','Pixel','Hacker','Quiet access / electronics',['laptop','drill']],
    ['brick','Brick','Muscle','Force / carry / loud solutions',['gloves','straps']],
    ['wheels','Wheels','Driver','Getaway / horn / positioning',['engine','horn']]
  ];
  ui.briefCrew.innerHTML = crewData.map(([id,name,role,note,gear]) => {
    const levels = gear.map(gid => `${GEAR.find(g=>g.id===gid).name.replace(/ upgrade$/,'')}: ${pp.gear[gid] | 0}`).join(' · ');
    return `<div class="crew-file"><span class="por">${POR[id]}</span><span><b>${name} // ${role}</b><small>${note}<br>${levels}</small></span><em>READY</em></div>`;
  }).join('');
}
ui.briefRoutes.addEventListener('click', e => {
  const b = e.target.closest('[data-route]'); if (!b) return;
  approachFor[briefIdx] = b.dataset.route; store.set('hc_routes',approachFor); Sound.ensure(); Sound.sfx.route();
  renderPlanning(briefIdx, LEVELS[briefIdx]);
  const nb = ui.briefRoutes.querySelector(`[data-route="${b.dataset.route}"]`); if (nb) nb.focus({ preventScroll: true });
});
function renderPauseChal() {
  const ch = game.chal || [];
  ui.pauseChal.hidden = !ch.length;
  ui.pauseChal.innerHTML = ch.map(c => `<li class="${c.st === 'fail' ? 'fail' : c.st === 'done' ? 'ok' : 'on'}"><span class="ci">${svg(CHAL[c.id].ic)}</span><span><b>${CHAL[c.id].name}.</b> ${chalText(c.id)}</span><span class="cb">${c.st === 'fail' ? 'Missed' : c.st === 'done' ? 'Done' : 'On track'}</span></li>`).join('');
}
let briefFrom = 'levels';
function openBrief(i, from) {
  if(Ads.busy()||!Number.isInteger(i)||i<0||i>ENDLESS)return;
  const access=loadProgress();if(i<DAILY&&i>access.unlocked)return;if(i===ENDLESS&&!access.endlessUnlocked)return;
  briefFrom = from || 'levels';
  if (i === DAILY) makeDaily();
  newGame(i);
  briefIdx = i; const L = LEVELS[i], p = loadProgress(), daily = i === DAILY;
  ui.brief.classList.toggle('daily-brief', daily);
  ui.briefNum.textContent = daily ? `Daily job, ${new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}` : `Job ${i + 1} of ${JOB_COUNT}, ${DISTRICTS[L.district].name}`;
  if(L.endless)ui.briefNum.textContent=`THE UNDERWORLD · LEVEL ${L.endlessNumber} · ${L.tag}`;
  ui.briefName.textContent = L.name;
  ui.briefBlurb.textContent = L.blurb;
  ui.briefNewH.textContent = daily ? 'Today\u2019s twist' : L.newThing ? 'New on this job' : 'Tip';
  ui.briefNew.textContent = L.newThing || L.tip;
  const tags = [[L.tag, 'tag-' + L.tag.toLowerCase()], [guardLine(L), ''], [L.cams ? `${L.cams} camera${L.cams > 1 ? 's' : ''}` : 'No cameras', ''], [`${L.bags} bags`, '']];
  if (L.lasers) tags.push([`${L.lasers} laser${L.lasers > 1 ? 's' : ''}`, 'tag-hard']);
  if (L.sensors) tags.push([`${L.sensors} motion sensor${L.sensors > 1 ? 's' : ''}`, 'tag-gadget']);
  if (L.drones) tags.push([`${L.drones} drone${L.drones > 1 ? 's' : ''}`, 'tag-gadget']);
  if (L.night) tags.push(['Lights out', 'tag-expert']);
  if (L.radio) tags.push(['Radio checks', '']);
  if (L.loot > 1) tags.push([L.loot >= 2 ? 'Double loot' : 'Loot +50%', 'tag-twist']);
  if (L.noHints) tags.push(['No hints', 'tag-expert']);
  ui.briefTags.innerHTML = tags.map(([t, c]) => `<span class="chip2 ${c}">${t}</span>`).join('');
  if (daily) {
    const d = p.daily.key === L.daily ? p.daily : {};
    ui.briefRec.innerHTML = d.paid ? `Bonus collected. Best today: <b>${fmtMoney(d.best || 0)}</b>. A new job shows up tomorrow.` : `Pass it today for a <b>+${fmtMoney(L.bonus)}</b> bonus on top of your take.`;
  } else {
    const best = p.best[i] || 0;
    const m=p.medals[String(i)]||{}, c=best>0?deterministicContract(L):null, rec=p.records[String(i)]||{};
    ui.briefRec.innerHTML = best > 0 ? `Your best: <b>${fmtMoney(best)}</b>, ${p.stars[i] || 0} of 3 stars.${m.stealth?` Medals: <b>S ${replayMedalName(m.stealth)} / L ${replayMedalName(m.loot)} / T ${replayMedalName(m.time)}</b>.`:''}${rec.time?` Fastest <b>${fmtTime(rec.time)}</b>.`:''}${c?` Replay contract: <b>${c.name}</b> (+${fmtMoney(c.reward)} once).`:''}` : '';
  }
  renderPlanning(i, L);
  ui.briefPlan.innerHTML = planHTML();
  renderPlayers();
  show('brief'); ui.brief.scrollTop = 0;
  ui.briefGo.focus({ preventScroll: true });
}
function startLevel(i, quick=false) {
  const p=loadProgress();
  if(!Number.isInteger(i)||i<0||i>ENDLESS)i=clamp(p.unlocked,0,JOB_COUNT-1);
  if(i<DAILY&&i>p.unlocked)return;
  if(i===ENDLESS&&(!p.endlessUnlocked||!LEVELS[ENDLESS]))return;
  Ads.gameplay(false);resetInput();faultState.count=0;
  if (i === DAILY && (!LEVELS[DAILY] || LEVELS[DAILY].daily !== todayKey())) makeDaily();
  Sound.ensure(); Sound.sfx.click();
  const transitionStarted=performance.now();
  newGame(i); game.mode = 'play';
  diagnostics.event('mission_start',{job:i+1,setupMs:+(performance.now()-transitionStarted).toFixed(2)});
  applyApproach(approachFor[i] || 'front'); setupLesson();applyUnderworld();setupMissionHUD();queueTips();
  if(!lessonActive())ui.kbdHint.textContent='WASD move · E act · Tab switch · F follow · C orders · P pause';
  if (!lessonActive() && !isTouch && playerCount > 1) game.coop = playerCount === 2 ? [1] : [1, 2];
  show('play');
  keys.clear(); input.btnHeld = false; input.actionPressed = false; input.switchPressed = false; endStick();
  resetMemo(); toastT = 0; ui.toast.classList.remove('show'); ui.hintCard.hidden = true; ui.offer.hidden = true; if (ui.adScreen) ui.adScreen.hidden = true;
  ui.pausePlan.innerHTML = planHTML();
  game.objective = objectiveInfo();
  const introKey=level.endless?'uw':String(i);
  if(!quick&&!lessonActive()&&!level.early&&!level.endless&&!p.introSeen[introKey]){p.introSeen[introKey]=true;commitProgress(p);game.intro={t:0,dur:2};ui.skipIntro.hidden=false;}
  else ui.skipIntro.hidden = true;
  snapView(); view.scale = view.base;
  if (!game.intro&&!lessonActive()) banner(jobLabel(i), LEVELS[i].name, 'gold');
  updateOrientation();updateHUD();
  blurActive(); lastT = performance.now();
  if (!game.intro) Ads.gameplay(true);
}
function playLevel(i, withAdBreak = false) {
  Sound.ensure();if(Ads.busy()||launchPending||game.mode==='play'||orientationBlocked)return;
  launchPending=true;const seq=++transitionSeq;
  const go=()=>{if(seq!==transitionSeq)return;launchPending=false;try{startLevel(i,game.mode!=='brief')}catch(e){recoverFault(e);show('recovery')}};
  if(withAdBreak)Ads.commercial(go);else go();
}
function onPlay() {
  if(booting||Ads.busy()||game.mode!=='title')return;
  diagnostics.event('start_click');
  const p=loadProgress();const go=()=>{if(p.endlessUnlocked)startUnderworld();else playLevel(p.firstHeistCompleted||p.onboardingComplete?p.unlocked:0,false);};Ads.preroll(go);
}
function endIntro() { if (!game.intro) return; game.intro = null; ui.skipIntro.hidden = true; banner(jobLabel(levelIdx), level.name, 'gold'); if (game.mode === 'play') Ads.gameplay(true); }
function pauseGame() {
  if (game.mode !== 'play') return;
  game.mode = 'pause'; keys.clear(); input.btnHeld = false; endStick();
  renderSettings(); renderPauseChal(); closeOrders();
  show('pause'); ui.resumeBtn.focus({ preventScroll: true });
  Ads.gameplay(false);
}
function resumeGame() {
  if (game.mode !== 'pause') return;
  game.mode = 'play'; show('play'); lastT = performance.now(); blurActive();
  if (!game.intro) Ads.gameplay(true);
}
function requestResume() { if (game.mode !== 'pause' || Ads.busy()) return; resumeGame(); }
function toLevels() {
  if (Ads.busy()) return;
  Ads.gameplay(false);
  clearMissionTimers();resetInput();game.mode = 'levels';
  renderJobs(); refreshBest(); show('levels'); snapView();
}
function toggleMute() { Sound.setMuted(!Sound.isMuted()); renderSettings(); toast(Sound.isMuted() ? 'Sound off. Press M to turn it back on.' : 'Sound on.', 2); }
function selectCrew(i) {
  if (game.mode !== 'play' || i < 0 || i >= roster.length || !lessonAllows(i===2?'drive':'switch')) return;
  resetInput();
  const tk = takenBy(i); if (tk > 0) { toast(`Player ${tk + 1} is playing ${roster[i].name}.`, 2); return; }
  if (i !== game.controlled) { game.controlled = i; game.guideT = 0; Sound.sfx.click(); }
}
function showEnd(r) {
  show('end'); endStick(); input.btnHeld = false; keys.clear();
  ui.endJob.textContent = `${jobLabel(levelIdx)}: ${level.name}`;
  ui.stamp.textContent = r.stamp; ui.stamp.className = 'stamp ' + r.tone;
  const displayTake=game.lesson&&r.stars>0?r.cut:r.total;
  ui.endTake.textContent = fmtMoney(displayTake);
  if(!reduceMotion && r.total>0){const endRun=game.runId,started=performance.now();const tick=now=>{if(ui.end.hidden||game.runId!==endRun)return;const k=Math.min(1,(now-started)/480);ui.endTake.textContent=fmtMoney(Math.round(displayTake*(1-Math.pow(1-k,3))));if(k<1)requestAnimationFrame(tick);};requestAnimationFrame(tick);}
  ui.endStars.innerHTML = starHTML(r.stars); ui.endStars.setAttribute('aria-label', `${r.stars} of 3 stars`);
  ui.endCut.hidden = !(r.cut > 0);
  if (r.cut > 0) { ui.endCutAmt.textContent = '+' + fmtMoney(r.cut); countStash(r.stashBefore, r.stash); }
  const last = levelIdx === JOB_COUNT - 1;
  if (r.unlockedNew) { ui.endUnlock.hidden = false; ui.endUnlock.textContent = `New job unlocked: ${LEVELS[levelIdx + 1].name}`; }
  else if (last && r.stars > 0) { ui.endUnlock.hidden = false; ui.endUnlock.textContent = 'You beat every job. Go for 3 stars on all of them!'; }
  else ui.endUnlock.hidden = true;
  ui.endTip.textContent = r.tip || '';
  ui.endBreakdown.textContent = '';
  for (const [k, v] of r.rows) {
    const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span');
    a.textContent = k; b.textContent = v; li.append(a, b); ui.endBreakdown.appendChild(li);
  }
  if (r.best) { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'); a.textContent = 'New best'; b.textContent = r.daily ? 'For today\u2019s job' : 'For this job'; li.append(a, b); ui.endBreakdown.appendChild(li); }
  const ch = r.chal || [];
  ui.endChalBox.hidden = !ch.length;
  ui.endChal.innerHTML = ch.map(c => `<li class="${c.ok ? 'ok' : 'fail'}"><span class="ci">${svg(c.ic)}</span><span><b>${c.name}.</b> ${c.text}</span><span class="cb">${c.ok ? '+' + fmtMoney(c.bonus) : 'Missed'}</span></li>`).join('');
  ui.endReel.textContent = '';
  for (const e of r.reel) {
    const li = document.createElement('li'), t = document.createElement('time'), p = document.createElement('span');
    t.textContent = fmtTime(e.t); p.textContent = e.text; li.append(t, p); ui.endReel.appendChild(li);
  }
  document.body.classList.toggle('first-result',levelIdx===0&&!!game.lesson);
  document.body.classList.toggle('early-result',!!game.lesson);
  $('endPlan').hidden=!r.next||!!(game.lesson&&game.lesson.job===0);
  $('endHQ').hidden=false;
  ui.nextBtn.textContent=level.endless?'NEXT CONTRACT':last?'ENTER THE UNDERWORLD':'NEXT JOB';
  ui.againBtn.textContent=level.endless?'RETRY CONTRACT':'RETRY JOB';
  if(game.lesson&&r.stars>0){
    ui.stamp.textContent=levelIdx===0?'WELCOME TO THE CREW':'HEIST COMPLETE';
    ui.nextBtn.textContent=levelIdx===0?'MEET BRICK · JOB 2':levelIdx===1?'TEAM UP · JOB 3':levelIdx===2?'DRIVE THE GETAWAY · JOB 4':'NEXT HEIST';
    ui.endTip.textContent=['NEXT: SNEAK UP, PUNCH & TIE UP — EARN BRICK’S WORK GLOVES','FREE WORK GLOVES EQUIPPED · FASTER BRICK ACTIONS','NEXT: WHEELS & THE GETAWAY','CREW TRAINING COMPLETE · THE CITY IS YOURS'][levelIdx];
  }else if(levelIdx===9&&r.stars>0){ui.stamp.textContent='FIRST MAJOR SCORE';ui.endTip.textContent='Next milestone: Job 20 · Maple Street finale';}
  if(last&&r.stars>0){ui.stamp.textContent='THE FINAL SCORE';ui.endUnlock.textContent='160 jobs. Eight districts. One legendary crew.';ui.endTip.textContent='There is something beneath the city…';}
  if(level.endless){const p=loadProgress();ui.endJob.textContent=`THE UNDERWORLD · LEVEL ${level.endlessNumber} · ${level.tag}`;ui.endTip.textContent=`INFAMY ${p.infamy} · ${uwTitle(p.infamy)} · NEXT MILESTONE ${Math.ceil(p.currentEndlessLevel/5)*5}`;if(r.stars&&level.endlessNumber%25===0)ui.endTip.textContent+=' · NEW VAN PAINT EARNED';}
  refreshResultGoal();
  ui.nextBtn.hidden = !r.next;
  ui.againBtn.className = 'btn ' + (r.next ? 'secondary' : 'primary');
  ui.end.scrollTop = 0;
  setTimeout(() => { if(!ui.end.hidden) (r.next ? ui.nextBtn : ui.againBtn).focus({ preventScroll: true }); }, 60);
}

function refreshResultGoal(){
  const el=$('resultGoal'),p=loadProgress();
  el.hidden=!!game.lesson; if(el.hidden)return;
  const candidates=GEAR.filter(g=>(p.gear[g.id]|0)<g.price.length).map(g=>({name:g.name,price:g.price[p.gear[g.id]|0]})).sort((a,b)=>a.price-b.price);
  const goal=candidates[0];
  el.textContent=goal?(p.cash>=goal.price?`Ready in the Hideout: ${goal.name} (${fmtMoney(goal.price)}).`:`Next gear: ${goal.name} — ${fmtMoney(Math.max(0,goal.price-p.cash))} to go.`):'Your crew is fully equipped. Replay a job for a cleaner or faster getaway.';
  const best=p.records[replayJobKey()];if(best&&best.time)el.textContent+=` Best escape: ${fmtTime(best.time)}.`;
}
let stashAnim = 0;
function countStash(from, to) {
  cancelAnimationFrame(stashAnim);
  const put = v => { ui.endStash.textContent = `Stash: ${fmtMoney(v)}`; };
  if (reduceMotion || to <= from) { put(to); return; }
  const t0 = performance.now(), dur = 900;
  put(from);
  const step = now => { if(game.mode!=='end'||ui.end.hidden)return;const k = Math.min(1, (now - t0) / dur); put(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))); if (k < 1) stashAnim = requestAnimationFrame(step); };
  stashAnim = requestAnimationFrame(step);
}

/* ---------- the hideout ---------- */
let shopTab = 'gear', shopFrom = 'title', paintPick = null;
function shopSay(text, bad) { ui.shopMsg.textContent = text; ui.shopMsg.classList.toggle('bad', !!bad); }
function kitHTML(k, p) {
  const por = POR[k.who] ? `<span class="kit-por">${POR[k.who]}</span>` : `<span class="kit-por ic">${svg('follow')}</span>`;
  const tags = GEAR.filter(g => g.who === k.who).map(g => {
    const max = g.price.length, lv = clamp(p.gear[g.id] | 0, 0, max), done = lv >= max, price = done ? 0 : g.price[lv];
    const pips = Array.from({ length: max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
    const now = `${lv ? `Now ${g.lv[lv - 1]}.` : ''} ${done ? 'Fully upgraded.' : `Next: ${g.lv[lv]}.`}`.trim();
    const act = done ? '<span class="tag-max">Maxed</span>'
      : `<button type="button" class="buy${p.cash >= price ? '' : ' short'}" data-buy="${g.id}" aria-label="Buy ${g.name}, level ${lv + 1} of ${max}, for ${fmtMoney(price)}">${fmtMoney(price)}</button>`;
    return `<li class="tagw"><div class="tag" data-id="${g.id}"><span class="tag-hole" aria-hidden="true"></span><span class="tag-ic" aria-hidden="true">${svg(g.ic)}</span>` +
      `<div class="tag-main"><div class="tag-head"><b>${g.name}</b><span class="pips" role="img" aria-label="Level ${lv} of ${max}">${pips}</span></div>` +
      `<p class="tag-what">${g.what}</p><p class="tag-lv">${now}</p></div>${act}</div></li>`;
  }).join('') + roleAbilityHTML(k,p);
  return `<section class="kit" style="--c:${k.col}"><h3 class="kit-h">${por}<span>${k.name} <small>${k.role}</small></span></h3><ul class="tags">${tags}</ul></section>`;
}
function paintHTML(p) {
  const pick = PAINTS.find(x => x.id === (paintPick || p.paint)) || PAINTS[0], owned = p.paints.includes(pick.id), on = p.paint === pick.id;
  const act = on ? '<button class="btn secondary" type="button" disabled>On the truck</button>'
    : owned ? `<button class="btn primary" type="button" data-paint="${pick.id}">Paint the truck</button>`
    : pick.milestone ? `<button class="btn secondary" disabled>Earn at Level ${pick.milestone===25?175:200}</button>`
    : `<button class="btn primary${p.cash >= pick.price ? '' : ' short'}" type="button" data-paint="${pick.id}">Buy for ${fmtMoney(pick.price)}</button>`;
  const sw = PAINTS.map(x => {
    const note = x.id === p.paint ? 'On the truck' : p.paints.includes(x.id) ? 'Owned' : x.milestone ? `Level ${x.milestone===25?175:200} reward` : fmtMoney(x.price);
    return `<li><button type="button" class="sw" data-sw="${x.id}" aria-pressed="${x.id === pick.id}" style="--b:${x.body};--s:${x.stripe}"><span class="chip" aria-hidden="true"></span><b>${x.name}</b><small class="${x.id === p.paint ? 'on' : ''}">${note}</small></button></li>`;
  }).join('');
  return `<div class="paint-stage" style="--van-body:${pick.body};--van-stripe:${pick.stripe};--van-trim:${pick.trim};--van-ink:${pick.ink || '#1d2033'}">${TRUCK_SVG}<p class="paint-name">${pick.name}</p></div>` +
    `<ul class="swatches">${sw}</ul>${act}`;
}
function hornHTML(p) {
  return `<ul class="horns">${HORNS.map(h => {
    const own = p.horns.includes(h.id), on = p.horn === h.id;
    const btn = on ? '<button type="button" class="pill-btn on" disabled>In the truck</button>'
      : own ? `<button type="button" class="pill-btn" data-horn="${h.id}">Use this</button>`
      : `<button type="button" class="pill-btn ${p.cash >= h.price ? 'buyable' : 'short'}" data-horn="${h.id}" aria-label="Buy ${h.name} for ${fmtMoney(h.price)}">${fmtMoney(h.price)}</button>`;
    return `<li class="horn${on ? ' on' : ''}"><button type="button" class="play-btn" data-play="${h.id}" aria-label="Play ${h.name}">${svg('honk')}</button><span><b>${h.name}</b><small>${h.note}</small></span>${btn}</li>`;
  }).join('')}</ul>`;
}
function renderShop(focusSel) {
  const p = loadProgress();
  ui.shopCash.textContent = fmtMoney(p.cash);
  ui.shopTabs.forEach(b => { const on = b.dataset.tab === shopTab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  ui.shopBoard.innerHTML = shopTab === 'gear' ? KITS.map(k => kitHTML(k, p)).join('') : shopTab === 'paint' ? paintHTML(p) : hornHTML(p);
  if (focusSel) (ui.shopBoard.querySelector(focusSel) || ui.shopTabs.find(b => b.dataset.tab === shopTab)).focus({ preventScroll: true });
}
function buyGear(id) {
  const g = GEAR.find(x => x.id === id), p = loadProgress(), lv = p.gear[id] | 0;
  if (!g || lv >= g.price.length) return;
  const price = g.price[lv];
  if (p.cash < price) { Sound.sfx.nope(); shopSay(`You need ${fmtMoney(price - p.cash)} more for ${g.name}.`, true); return; }
  p.cash -= price; p.gear[id] = lv + 1; commitProgress(p);
  Sound.sfx.buy(); shopSay(`Bought ${g.name}: ${g.lv[lv]}.`);
  renderShop(`[data-buy="${id}"]`);
  const t = ui.shopBoard.querySelector(`.tag[data-id="${id}"]`); if (t) t.classList.add('just');
}
function buyAbility(id){
  const a=ABILITIES.find(x=>x.id===id),p=loadProgress(); if(!a||p.abilities[id])return;
  if(!abilityUnlocked(a,p)){Sound.sfx.nope();shopSay(`${a.name} unlocks later in the campaign.`,true);return;}
  const price=abilityCost(a); if(p.cash<price){Sound.sfx.nope();shopSay(`You need ${fmtMoney(price-p.cash)} more for ${a.name}.`,true);return;}
  p.cash-=price;p.abilities[id]=1;commitProgress(p);Sound.sfx.buy();shopSay(`Unlocked ${a.name}. ${a.what}`);renderShop(`[data-id="ability-${id}"]`);
}
function paintAction(id) {
  const x = PAINTS.find(q => q.id === id), p = loadProgress(); if (!x || x.milestone&&!p.paints.includes(id)) return;
  if (!p.paints.includes(id)) {
    if (p.cash < x.price) { Sound.sfx.nope(); shopSay(`You need ${fmtMoney(x.price - p.cash)} more for ${x.name}.`, true); return; }
    p.cash -= x.price; p.paints.push(id); Sound.sfx.buy(); shopSay(`Bought ${x.name}. The truck has a fresh coat of paint.`);
  } else { Sound.sfx.click(); shopSay(`The truck is painted ${x.name} now.`); }
  p.paint = id; commitProgress(p); paintPick = id; renderShop('.sw[aria-pressed="true"]');
}
function hornAction(id) {
  const h = HORNS.find(q => q.id === id), p = loadProgress(); if (!h) return;
  if (!p.horns.includes(id)) {
    if (p.cash < h.price) { Sound.sfx.nope(); shopSay(`You need ${fmtMoney(h.price - p.cash)} more for ${h.name}.`, true); return; }
    p.cash -= h.price; p.horns.push(id); Sound.sfx.buy(); shopSay(`Bought ${h.name}. Wheels honks with it from now on.`);
  } else { Sound.sfx.click(); shopSay(`Wheels honks with ${h.name} now.`); }
  p.horn = id; commitProgress(p); renderShop(`[data-play="${id}"]`);
  setTimeout(() => Sound.previewHorn(id), 420);
}
function openShop(from) {
  if (Ads.busy()) return;
  Sound.ensure(); Sound.sfx.click();
  shopFrom = from || 'title'; paintPick = null; shopSay('');
  renderShop(); show('shop'); if (shopFrom === 'end') game.mode = 'end';
  ui.shop.scrollTop = 0;
  ui.shopTabs.find(b => b.dataset.tab === shopTab).focus({ preventScroll: true });
}
function closeShop() {
  Sound.sfx.click();
  if (shopFrom === 'end') { show('end'); game.mode = 'end'; ui.endStash.textContent = `Stash: ${fmtMoney(loadProgress().cash)}`; ui.endShopBtn.focus({ preventScroll: true }); }
  else if (shopFrom === 'levels') { renderJobs(); show('levels'); ui.lvStash.focus({ preventScroll: true }); }
  else if (shopFrom === 'brief') { show('brief'); ui.briefGo.focus({ preventScroll: true }); }
  else { show('title'); refreshTitle(); ui.shopBtn.focus({ preventScroll: true }); }
}
ui.shopBoard.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  Sound.ensure();
  if (b.dataset.buy) buyGear(b.dataset.buy);
  else if (b.dataset.ability) buyAbility(b.dataset.ability);
  else if (b.dataset.sw) { paintPick = b.dataset.sw; Sound.sfx.click(); shopSay(''); renderShop(`[data-sw="${b.dataset.sw}"]`); }
  else if (b.dataset.paint) paintAction(b.dataset.paint);
  else if (b.dataset.play) { if (Sound.isMuted()) shopSay('Sound is off. Turn it on in Settings to hear the horns.', true); else Sound.previewHorn(b.dataset.play); }
  else if (b.dataset.horn) hornAction(b.dataset.horn);
});
ui.shopTabs.forEach(b => b.addEventListener('click', () => { shopTab = b.dataset.tab; Sound.sfx.click(); shopSay(''); renderShop(); b.focus({ preventScroll: true }); }));
ui.shopTabs[0].parentElement.addEventListener('keydown', e => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  const n = ui.shopTabs.length, i = ui.shopTabs.findIndex(b => b.dataset.tab === shopTab), j = (i + (e.key === 'ArrowRight' ? 1 : n - 1)) % n;
  shopTab = ui.shopTabs[j].dataset.tab; Sound.sfx.click(); shopSay(''); renderShop(); ui.shopTabs[j].focus({ preventScroll: true });
});

/* ---------- settings ---------- */
const SET_ROWS = [
  {id:'graphics',name:'Low graphics',note:'Lower rendering resolution; all gameplay stays active',get:()=>settings.lowGraphics,set:v=>{settings.lowGraphics=v;saveSettings();BGS=v?1:2;bgDirty=true;resize();}},
  { id: 'sound', name: 'Sound', note: 'Effects, honks and the siren', get: () => !Sound.isMuted(), set: v => Sound.setMuted(!v) },
  { id: 'motion', name: 'Reduce motion', note: 'Steadier camera, no flashing', get: () => reduceMotion, set: v => { settings.motion = v ? 'reduce' : 'full'; saveSettings(); } },
  { id: 'shake', name: 'Screen shake', note: 'Shakes on crashes and alarms', get: () => settings.shake, set: v => { settings.shake = v; saveSettings(); } },
];
function renderSettings() {
  const html = SET_ROWS.map(r => `<button type="button" class="set-row" role="switch" aria-checked="${r.get()}" data-set="${r.id}"><span><b>${r.name}</b><small>${r.note}</small></span><span class="switch" aria-hidden="true"><i></i></span></button>`).join('');
  ui.settingsList.innerHTML = html; ui.pauseSettings.innerHTML = html;
}
[ui.settingsList, ui.pauseSettings].forEach(box => box.addEventListener('click', e => {
  const b = e.target.closest('[data-set]'); if (!b) return;
  const r = SET_ROWS.find(x => x.id === b.dataset.set);
  r.set(!r.get()); Sound.ensure(); Sound.sfx.click();
  renderSettings(); const nb = box.querySelector(`[data-set="${r.id}"]`); if (nb) nb.focus({ preventScroll: true });
}));
let settingsFrom = 'title';
function openSettings(from) { Sound.ensure(); Sound.sfx.click(); settingsFrom = from || game.mode || 'title'; renderSettings(); show('settings'); ui.settingsList.querySelector('.set-row').focus({ preventScroll: true }); }
function closeSettings() {
  Sound.sfx.click();
  if (settingsFrom === 'levels') { renderJobs(); show('levels'); }
  else if (settingsFrom === 'brief') { show('brief'); ui.briefGo.focus({ preventScroll: true }); }
  else if (settingsFrom === 'shop') { show('shop'); }
  else { show('title'); refreshTitle(); ui.settingsBtn.focus({ preventScroll: true }); }
}

ui.jobPreviewBtn.addEventListener('click', () => { if (selectedJob != null) { Sound.ensure(); Sound.sfx.click(); openBrief(selectedJob); } });
if (ui.hqNav) ui.hqNav.addEventListener('click', e => {
  const b = e.target.closest('[data-hq]'); if (!b) return;
  const a = b.dataset.hq; Sound.ensure(); Sound.sfx.click();
  if (a === 'title') { show('title'); refreshTitle(); }
  else if (a === 'jobs') openLevels();
  else if (a === 'daily') { const p = loadProgress(); if ((p.unlocked | 0) >= 2) openBrief(DAILY, 'title'); else { show('title'); refreshTitle(); } }
  else if (a === 'shop') openShop(game.mode === 'levels' ? 'levels' : game.mode === 'brief' ? 'brief' : 'title');
  else if (a === 'settings') openSettings(game.mode);
});
ui.playBtn.addEventListener('click', onPlay);
ui.levelsBack.addEventListener('click', () => { Sound.sfx.click(); show('title'); refreshTitle(); ui.playBtn.focus({ preventScroll: true }); });
ui.briefBack.addEventListener('click', () => {
  Sound.sfx.click();
  if(briefFrom==='underworld'){openUnderworldChoices();return;}
  if (briefFrom === 'title') { show('title'); refreshTitle(); ui.dailyBtn.focus({ preventScroll: true }); } else { renderJobs(); show('levels'); }
});
ui.shopBtn.addEventListener('click', () => openShop('title'));
ui.lvStash.addEventListener('click', () => openShop('levels'));
ui.endShopBtn.addEventListener('click', () => openShop('end'));
ui.shopBack.addEventListener('click', closeShop);
ui.dailyBtn.addEventListener('click', () => { Sound.ensure(); Sound.sfx.click(); openBrief(DAILY, 'title'); });
ui.settingsBtn.addEventListener('click', () => openSettings('title'));
ui.settingsBack.addEventListener('click', closeSettings);
ui.briefGo.addEventListener('click', () => playLevel(briefIdx, false));
ui.resumeBtn.addEventListener('click', requestResume);
ui.restartBtn.addEventListener('click', () => playLevel(levelIdx, false));
ui.quitBtn.addEventListener('click', returnHQ);
ui.pauseBtn.addEventListener('click', () => { Sound.ensure(); pauseGame(); });
ui.nextBtn.addEventListener('click', nextResult);
ui.againBtn.addEventListener('click', () => playLevel(levelIdx, true));
ui.offerKeep.addEventListener('click', () => closeHintOffer(false));
ui.offerWatch.addEventListener('click', () => closeHintOffer(true));
ui.jobsBtn.addEventListener('click', toLevels);

/* ---------- camera ---------- */
function resize() {
  const r = app.getBoundingClientRect();
  cssW = Math.max(1, r.width); cssH = Math.max(1, r.height);
  dpr = Math.min(window.devicePixelRatio || 1, settings.lowGraphics ? 1 : 2);
  canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
  view.base = Math.min(cssW, cssH) / ((cssW < 600 ? 12.5 : 15) * TILE); view.scale = view.base;
  const compact = cssW < 760 || cssH < 520;
  document.body.classList.toggle('compact', compact); document.body.classList.toggle('land', compact && cssW > cssH);
  updateOrientation();
}
const easeIO = k => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
function viewTarget() {
  let tx, ty;
  if (MENU.has(game.mode)) {
    const t = reduceMotion ? 0 : game.time;
    tx = 20 * TILE + Math.sin(t * 0.13) * 6 * TILE; ty = 14 * TILE + Math.cos(t * 0.1) * 4 * TILE;
  } else if (game.intro) {
    const t = game.intro.t, k = t < 1.1 ? easeIO(t / 1.1) : t < 2.5 ? 1 : 1 - easeIO(Math.min(1, (t - 2.5) / 1.1));
    tx = lerp(pixel.x, SPOT.vaultC.x, k); ty = lerp(pixel.y, SPOT.vaultC.y + TILE, k);
  } else if (game.coop && game.coop.length) {
    const es = [roster[game.controlled], ...game.coop.map(i => roster[i])].map(e => (e !== van && e.inVan) ? van : e);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const e of es) { x0 = Math.min(x0, e.x); y0 = Math.min(y0, e.y); x1 = Math.max(x1, e.x); y1 = Math.max(y1, e.y); }
    tx = (x0 + x1) / 2; ty = (y0 + y1) / 2;
    view.fit = Math.min(1, cssW * 0.75 / ((x1 - x0 + 5 * TILE) * view.base), cssH * 0.65 / ((y1 - y0 + 5 * TILE) * view.base));
  } else {
    const e = roster[game.controlled];
    tx = e.x; ty = e.y;
    if (e === van) { tx += Math.cos(van.angle) * van.speed * 0.3; ty += Math.sin(van.angle) * van.speed * 0.3; }

  }
  const vw = cssW / view.scale, vh = cssH / view.scale, mw = MW * TILE, mh = MH * TILE;
  tx = vw >= mw ? mw / 2 : clamp(tx, vw / 2, mw - vw / 2);
  const padB = (isTouch && !MENU.has(game.mode)) ? Math.min(12 * TILE, 250 / view.scale) : 0;
  ty = vh >= mh + padB ? (mh + padB) / 2 : clamp(ty, vh / 2, mh - vh / 2 + padB);
  return [tx, ty];
}
function snapView() { const [x, y] = viewTarget(); view.x = x; view.y = y; }
function updateView(dt) {
  const [x, y] = viewTarget(), k = 1 - Math.pow(game.intro ? 0.02 : 0.0008, dt);
  view.x += (x - view.x) * k; view.y += (y - view.y) * k;
  const want = view.base * (game.mode === 'play' && game.coop && game.coop.length ? clamp(view.fit || 1, 0.55, 1) : 1);
  view.scale += (want - view.scale) * (1 - Math.pow(0.05, dt));
}
function attractUpdate(dt) {
  game.time += dt;
  for (const g of guards) { patrol(g, dt); g.facing = turnTo(g.facing, g.faceTarget, 7 * dt); }
  for (const c of cameras) c.angle = c.center + c.amp * Math.sin(game.time * TAU / c.period + c.phase);
}

/* ---------- loop ---------- */
let lastT = performance.now();
function frame(now) {
  diagnostics.frame(now-lastT);
  const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000)); lastT = now;
  try {
    if(!booting&&!orientationBlocked&&!document.hidden&&!Ads.busy()&&game.mode!=='recovery')pollPads();
    if (game.mode === 'play'&&!orientationBlocked&&!document.hidden&&!Ads.busy()) {
      if (game.intro) { game.intro.t += dt; if (game.intro.t >= game.intro.dur) endIntro(); }
      else update(dt);
    }
    if (!orientationBlocked&&game.mode !== 'pause' && game.mode !== 'offer'&&game.mode!=='recovery') updateFx(dt);
    uiTimers(dt);
    if(game.mode!=='recovery')updateView(dt);
    const visibleWorld=!document.hidden&&!orientationBlocked&&!Ads.busy()&&!MENU.has(game.mode)&&game.mode!=='recovery';
    if(visibleWorld)render();
    if (visibleWorld && (game.mode === 'play' || game.mode === 'pause' || game.mode === 'offer')) {
      if(!lessonActive()&&(!document.body.classList.contains('compact')||document.body.classList.contains('map-on')))renderMinimap();
      updateHUD();
    }
  } catch (err) { recoverFault(err); }
  input.actionPressed = false; input.switchPressed = false;
  PIN[1].ap = PIN[1].sp = PIN[2].ap = PIN[2].sp = false;
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => { if(document.hidden){keys.clear();input.btnHeld=false;endStick();pauseGame();} lastT = performance.now(); });
window.addEventListener('blur',()=>{keys.clear();input.btnHeld=false;endStick();if(game&&game.mode==='play')pauseGame();});
window.addEventListener('resize', resize);

/* ---------- session, input and recovery boundaries ---------- */
let orientationBlocked=false,launchPending=false,transitionSeq=0;
const touchDevice=!!((window.matchMedia&&matchMedia('(pointer: coarse)').matches)||(navigator.maxTouchPoints>0&&/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)));
const faultState={signature:'',count:0,last:0,total:0};
function resetInput(){
  keys.clear();input.actionPressed=false;input.switchPressed=false;input.btnHeld=false;
  const pid=input.stick.id;if(pid!=null)try{canvas.releasePointerCapture(pid)}catch(_){}
  endStick();for(const p of PIN){p.action=null;p.ap=false;p.sp=false;}
  if(game){game.currentAction=null;game.commandMode=null;game.commandActor=null;}
}
function updateOrientation(){
  const blocked=touchDevice&&window.innerHeight>window.innerWidth;
  if(blocked!==orientationBlocked){diagnostics.event(blocked?'rotation_blocked':'rotation_cleared');orientationBlocked=blocked;resetInput();lastT=performance.now();}
  $('rotateGate').hidden=!blocked;document.body.classList.toggle('orientation-blocked',blocked);
  if(blocked)Ads.gameplay(false);
  else if(game&&game.mode==='play'&&!game.intro&&!document.hidden&&!Ads.busy())Ads.gameplay(true);
}
function returnHQ(){
  if(Ads.busy())return;transitionSeq++;launchPending=false;clearMissionTimers();clearTimeout(ordersT);cancelAnimationFrame(stashAnim);
  resetInput();show('title');refreshTitle();snapView();
}
function nextResult(){
  if(game.mode!=='end'||launchPending)return;
  if(level.endless){stageUnderworld();playLevel(ENDLESS,true);}
  else if(levelIdx===JOB_COUNT-1&&loadProgress().endlessUnlocked)startUnderworld();
  else if(!level.daily&&levelIdx<JOB_COUNT-1)playLevel(levelIdx+1,true);
}
function recoverFault(err,async=false){
  const sig=String(err&&err.message||err).slice(0,180),now=performance.now();
  if(sig===faultState.signature&&now-faultState.last<3000)faultState.count++;else{faultState.signature=sig;faultState.count=1;diagnostics.error(err,{mode:game&&game.mode,job:levelIdx+1,run:game&&game.runId,crew:game&&game.controlled});}
  faultState.last=now;faultState.total++;
  if(!game)return;
  if(!async&&faultState.count===1){resetInput();try{validateMissionState()}catch(e){diagnostics.error(e,{system:'validation'});}}
  if(async||faultState.count>=3){
    launchPending=false;transitionSeq++;resetInput();game.intro=null;ui.offer.hidden=true;ui.hintCard.hidden=true;show('recovery');
    $('recoveryNote').textContent=saveDurable?'Completed jobs and stash are saved. This unfinished heist may need a restart.':'Progress is kept in this page only. Browser storage is unavailable; avoid closing or reloading.';
  }
}
window.addEventListener('error',e=>{
  if(e.filename&&/gamedistribution|main\.min\.js/i.test(e.filename)){diagnostics.error(e.error||e.message,{system:'external_sdk'});return;}
  recoverFault(e.error||e.message,true);
});
window.addEventListener('unhandledrejection',e=>recoverFault(e.reason,true));
window.addEventListener('pointercancel',()=>resetInput());
window.addEventListener('orientationchange',()=>{resetInput();lastT=performance.now();requestAnimationFrame(resize)});
$('adRecovery').addEventListener('click',()=>location.reload());
$('planBtn').addEventListener('click',openLevels);
$('uwBtn').addEventListener('click',openUnderworldChoices);
$('uwBack').addEventListener('click',returnHQ);
$('revealGo').addEventListener('click',completeUnderworldReveal);
$('revealHQ').addEventListener('click',()=>{const p=loadProgress();p.campaignEndingSeen=true;p.endlessIntroSeen=true;commitProgress(p);returnHQ()});
$('recoveryResume').addEventListener('click',()=>{faultState.count=0;try{validateMissionState();game.mode='pause';resumeGame()}catch(e){recoverFault(e)}});
$('recoveryRestart').addEventListener('click',()=>{faultState.count=0;playLevel(levelIdx,false)});
$('recoveryHQ').addEventListener('click',returnHQ);
$('endHQ').addEventListener('click',returnHQ);
$('endPlan').addEventListener('click',()=>{if(game.mode!=='end')return;if(level.endless)openUnderworldChoices();else if(levelIdx<JOB_COUNT-1)openBrief(Math.min(levelIdx+1,loadProgress().unlocked),'end');else openLevels()});
$('uwContracts').addEventListener('click',e=>{const b=e.target.closest('[data-uw-play],[data-uw-plan]');if(!b||game.mode!=='underworld')return;const c=+(b.dataset.uwPlay??b.dataset.uwPlan);if(!stageUnderworld(c))return;if(b.hasAttribute('data-uw-plan'))openBrief(ENDLESS,'underworld');else startUnderworld()});
function refreshFrontDoor(p){
  const fresh=!p.firstHeistCompleted&&!p.onboardingComplete;
  document.body.classList.toggle('fresh-player',fresh);
  $('playBtn').querySelector('b').textContent=fresh?'START HEIST':p.endlessUnlocked?'CONTINUE UNDERWORLD':'CONTINUE HEIST';
  $('continueTxt').textContent=fresh?'One door. One score. One getaway.':p.endlessUnlocked?`Level ${p.currentEndlessLevel} · Infamy ${p.infamy}`:`Job ${p.unlocked+1} · ${LEVELS[p.unlocked].name}`;
  $('planBtn').textContent=p.endlessUnlocked?'REPLAY CAMPAIGN':'PLAN HEIST';$('uwBtn').hidden=!p.endlessUnlocked;
  if(fresh){$('homeProgress').textContent='Your first score starts here.';if(ui.hqNav)ui.hqNav.hidden=true;}
  else if(p.endlessUnlocked){$('homeJobNumber').textContent=p.currentEndlessLevel;$('homeJobName').textContent='THE UNDERWORLD';$('homeJobType').textContent=`${uwMilestone(p.currentEndlessLevel)} · ${uwTitle(p.infamy)}`;$('homeDistrictName').textContent='ENDLESS HEISTS';$('homeProgress').textContent=`CAMPAIGN COMPLETE · INFAMY ${p.infamy} · NEXT MILESTONE ${Math.ceil(p.currentEndlessLevel/5)*5}`;}
  else {$('homeProgress').textContent=`${DISTRICTS[Math.floor(p.unlocked/20)].name.toUpperCase()} · JOB ${p.unlocked%20+1} / 20 · STASH ${fmtMoney(p.cash)}`;}
}

/* ---------- loading screen ---------- */
function boot() {
  const t0 = performance.now(), wait = ms => new Promise(r => setTimeout(r, ms));
  let p = 0.12; ui.bootBar.style.width = '12%';
  const tick = setInterval(() => { p = Math.min(0.9, p + 0.08); ui.bootBar.style.width = Math.round(p * 100) + '%'; }, 110);
  const fonts = document.fonts && document.fonts.load
    ? Promise.race([Promise.all([document.fonts.load(`40px ${FD}`), document.fonts.load(`16px ${FB}`)]).catch(() => {}), wait(500)])
    : Promise.resolve();
  Promise.all([Ads.init(), fonts]).then(() => {
    clearInterval(tick); ui.bootBar.style.width = '100%';
    setTimeout(() => {
      booting = false; Ads.loaded();diagnostics.event('ready',{elapsedMs:Math.round(performance.now()-t0)});
      ui.boot.classList.add('gone'); setTimeout(() => { ui.boot.hidden = true; }, 380);
      if (!isTouch) ui.playBtn.focus({ preventScroll: true });
    }, 0);
  }).catch(e=>recoverFault(e,true));
}
document.body.dataset.screen='title';
resize();
newGame(0); game.mode = 'title';
refreshLoadout(); refreshTitle();
if (ui.hqNav) ui.hqNav.hidden = false; refreshHQHeader('title');refreshFrontDoor(loadProgress());commitProgress(loadProgress());
snapView();
requestAnimationFrame(t => { lastT = t; frame(t); });
boot();
})();

/* Prompt 09: Smart Crew Commands + contextual coordinated actions. */

/* Prompt 15 mission archetype expansion complete. */

