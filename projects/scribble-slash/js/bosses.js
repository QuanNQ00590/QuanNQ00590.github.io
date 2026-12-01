'use strict';
/* Bosses: roster, AI, art, boss projectiles, shockwaves, ambience and the boss intro popup.
   Loaded before game.js; everything here only touches game state at call time. */

/* ================= Roster ================= */
const BOSS_ORDER = ['golem', 'dragon', 'spider', 'king', 'eraser', 'cannon'];
const BOSSES = {
  golem:  { name: 'PAINT GOLEM', tag: 'A mountain of dried paint that hurls boulders', tease: 'Something HEAVY is coming...',
            tips: ['Slash its paint rocks out of the air!', 'Hit it fast while it winds up a SLAM!'], rage: 'Triple rock throws!', color: '#8d7b68', r: 60, hp: 0.88, span: 1.6 },
  dragon: { name: 'INK DRAGON', tag: 'It circles you and breathes fire', tease: 'Something with WINGS...',
            tips: ['Slash its fireballs before they hit you!', 'Hit it 3x while it charges to cancel the breath'], rage: 'Longer, faster fire!', color: '#e0442f', r: 50, hp: 0.85, span: 2.3 },
  spider: { name: 'SPIDER QUEEN', tag: 'She lays eggs and spits sticky webs', tease: 'Eight legs. So many eggs...',
            tips: ['Slash the eggs before they hatch!', 'Hit her twice when she yells BITE!'], rage: 'More eggs, more webs!', color: '#5b3a8c', r: 48, hp: 0.65, span: 1.9 },
  king:   { name: 'BLOB KING', tag: 'Ruler of all blobs, never comes alone', tease: 'It wears a crown...',
            tips: ['Slash his minions and his crown!'], rage: 'More minions incoming!', color: '#7b3fc4', r: 58, hp: 1, span: 1.5 },
  eraser: { name: 'THE ERASER', tag: 'It deletes any ink that touches it', tease: 'It HATES ink...',
            tips: ['It erases slashes near it!', 'Lasso, Zap or Tornado it!'], rage: 'It dashes faster!', color: '#ff9ec7', r: 50, hp: 0.45, span: 1.7 },
  cannon: { name: 'SPLATTER CANNON', tag: 'It never stops firing ink', tease: 'BOOM. BOOM. BOOM.',
            tips: ['Slash the ink balls out of the air!'], rage: 'Bigger ink volleys!', color: '#f07b18', r: 52, hp: 1, span: 1.7 }
};
const bossKindAt = idx => BOSS_ORDER[idx % BOSS_ORDER.length];
const PAINTS = ['#ff5a5f', '#4fa3ff', '#ffc83d', '#5fd068', '#9b5de5', '#ff6fa8'];
let bossIntro = null, waves = [], webT = 0;
function resetBossState() { bossIntro = null; waves = []; webT = 0; Sound.bossMode = false; }

/** where a boss enters from */
function bossSpawnPoint(kind) {
  if (kind === 'spider') return { x: clamp(vw / 2 + rand(-120, 120), 120, vw - 120), y: -110 };
  if (kind === 'dragon') { const left = Math.random() < 0.5; return { x: left ? -140 : vw + 140, y: HERO.y - 80 }; }
  return edgePoint();
}
function bossSetup(e) {
  e.st = null; e.stT = 2; e.hits = 0;
  if (e.boss === 'golem') e.spd = 50;
  e.face = HERO.x >= e.x ? 1 : -1;
}
/** called from damage(): hits during a wind-up count toward a stagger / interrupt */
function bossOnHit(e) { if (e.st === 'slam' || e.st === 'charge' || e.st === 'bitewind') e.hits++; }

/* ================= Boss AI =================
   Each moves the boss itself. The shared contact / knockback code in update() still applies. */
const onScreen = (e, m = 0) => e.x > m && e.x < vw - m && e.y > hudBottom() * 0.5 && e.y < vh - m;
const BOSS_AI = {
  golem(e, dt, sf, dx, dy, d) {
    const sd = dt * sf * (e.slowT > 0 ? 0.6 : 1);
    if (!e.st) { e.st = 'walk'; e.stT = 2; e.stepT = 0; e.slamCD = 3; }
    e.stT -= sd; e.slamCD -= sd; e.face = dx >= 0 ? 1 : -1;
    if (e.st === 'walk') {
      const sp = e.spd * (d > 240 ? 1 : 0.3);
      e.x += dx / d * sp * sd; e.y += dy / d * sp * sd;
      e.stepT -= sd;
      if (e.stepT <= 0) { e.stepT = 0.55; shake = Math.max(shake, 2.5); smokePuff(e.x + rand(-24, 24), e.y + e.r, 1, '#cfc4b0'); Sound.play('thud', 1.3); }
      if (e.stT <= 0 && onScreen(e, 20)) {
        if (d < 215 && e.slamCD <= 0) { e.st = 'slam'; e.stT = e.windup = e.enraged ? 1.1 : e.bidx ? 1.3 : 1.6; e.need = e.bidx ? 3 : 2; e.hits = 0; e.slamCD = 7; floatText(e.x, e.y - e.r * 1.9, 'SLAM INCOMING!', '#c0392b', 22, true); Sound.play('rumble'); }
        else { e.st = 'throw'; e.stT = e.enraged ? 0.55 : 0.8; }
      }
    } else if (e.st === 'throw') {
      if (e.stT <= 0) {
        const n = e.enraged ? 3 : 1, side = Math.atan2(dy, dx) + Math.PI / 2;
        for (let i = 0; i < n; i++) {
          // a single rock scatters around you (first golem: often a near miss); the enraged volley brackets you
          const off = n > 1 ? (i - (n - 1) / 2) * 85 : rand(-1, 1) * (e.bidx ? 45 : 80);
          throwRock(e, HERO.x + Math.cos(side) * off + rand(-8, 8), HERO.y + Math.sin(side) * off + rand(-8, 8), 1.05 + Math.abs(off) * 0.0015);
        }
        e.st = 'walk'; e.stT = e.enraged ? 1.9 : e.bidx ? 2.6 : 3.6; Sound.play('whoosh', 0.6);
      }
    } else if (e.st === 'slam') {
      if (e.hits >= e.need) { e.st = 'stun'; e.stT = 1.8; floatText(e.x, e.y - e.r * 1.9, 'STAGGERED!', '#2f9e44', 28, true); Sound.play('clank', 0.5); starBurst(e.x, e.y - e.r, 6, COL.yellow); }
      else if (e.stT <= 0) {
        waves.push({ x: e.x, y: e.y + e.r * 0.6, r: e.r * 0.7, maxR: 270, spd: 540, hit: false, color: '#8d7b68', dmg: e.bidx ? 2 : 1 });
        shake = 18; flashT = 0.08; Sound.play('boom', 0.6); Sound.play('rumble');
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; smokePuff(e.x + Math.cos(a) * e.r, e.y + e.r * 0.8 + Math.sin(a) * e.r * 0.3, 1, '#cfc4b0'); }
        e.st = 'walk'; e.stT = 2.3;
      }
    } else if (e.st === 'stun') { if (e.stT <= 0) { e.st = 'walk'; e.stT = 1.2; } }
  },
  dragon(e, dt, sf, dx, dy, d) {
    const sd = dt * sf * (e.slowT > 0 ? 0.6 : 1);
    if (!e.st) { e.st = 'fly'; e.stT = 3.2; e.ang = Math.atan2(e.y - HERO.y, e.x - HERO.x); e.dir = Math.random() < 0.5 ? 1 : -1; }
    e.stT -= sd;
    const rx = Math.min(vw / 2 - e.r * 1.9, 330), ry = Math.min((vh - hudBottom() - 90) / 2 - e.r * 0.5, 300);
    if (e.st === 'fly') e.ang += e.dir * (e.enraged ? 0.75 : 0.5) * sd;
    const tx = HERO.x + Math.cos(e.ang) * rx, ty = clamp(HERO.y + Math.sin(e.ang) * ry + Math.sin(e.t * 2.2) * 14, hudBottom() + e.r * 1.9, vh - e.r * 1.3);
    const k = Math.min(1, sd * (e.st === 'fly' ? 1.5 : 0.7));
    e.x += (tx - e.x) * k; e.y += (ty - e.y) * k;
    e.face = HERO.x >= e.x ? 1 : -1;
    if (e.st === 'fly') {
      if (e.stT <= 0 && onScreen(e, 30)) { e.st = 'charge'; e.stT = e.windup = e.enraged ? 0.9 : 1.2; e.need = 3; e.hits = 0; Sound.play('roar', 1.3); }
    } else if (e.st === 'charge') {
      const m = dragonMouth(e);
      if (Math.random() < 0.7) { const a = rand(0, TAU), rr = rand(30, 60); addPart({ x: m.x + Math.cos(a) * rr, y: m.y + Math.sin(a) * rr, vx: -Math.cos(a) * rr * 2.5, vy: -Math.sin(a) * rr * 2.5, size: rand(2, 4), shape: 'ember', color: '#ff9f1c', life: 0.35, max: 0.35, grow: 0.5 }); }
      if (e.hits >= e.need) { e.st = 'stun'; e.stT = 1.4; floatText(e.x, e.y - e.r * 1.6, 'INTERRUPTED!', '#2f9e44', 28, true); Sound.play('clank', 0.5); smokePuff(m.x, m.y, 4, '#6b6558'); }
      else if (e.stT <= 0) { e.st = 'breath'; e.stT = e.enraged ? 1.1 : 0.8; e.fireAcc = 0; }
    } else if (e.st === 'breath') {
      e.fireAcc -= sd;
      if (e.fireAcc <= 0) {
        // big, readable fireballs in a burst: each one can be slashed
        e.fireAcc = 0.28; const m = dragonMouth(e), a = Math.atan2(HERO.y - m.y, HERO.x - m.x) + rand(-0.06, 0.06);
        shots.push({ kind: 'fire', x: m.x, y: m.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, r: 15, color: '#ff7a1a', t: 0 });
        Sound.play('fire'); shake = Math.max(shake, 3);
      }
      if (e.stT <= 0) { e.st = 'fly'; e.stT = e.enraged ? 2.8 : rand(3.6, 4.4); if (Math.random() < 0.35) e.dir *= -1; }
    } else if (e.st === 'stun') { if (e.stT <= 0) { e.st = 'fly'; e.stT = 2.4; } }
  },
  spider(e, dt, sf, dx, dy, d) {
    const sd = dt * sf * (e.slowT > 0 ? 0.6 : 1), homeY = hudBottom() + (portrait ? 150 : 48) + e.r * 0.8;
    if (!e.st) { e.st = 'descend'; e.ax = e.x; e.axT = e.x; e.eggT = 2.5; e.webT = 4; e.biteT = 7.5; }
    e.stT -= sd;
    if (e.st === 'descend') { e.y += 170 * sd; if (e.y >= homeY) { e.st = 'hang'; Sound.play('thud', 0.8); } return; }
    if (e.st === 'hang') {
      if (Math.abs(e.axT - e.ax) < 10) e.axT = rand(vw * 0.22, vw * 0.78);
      e.ax += Math.sign(e.axT - e.ax) * 45 * sd;
      e.x = e.ax + Math.sin(e.t * 1.6) * 38; e.y += (homeY + Math.sin(e.t * 2.3) * 8 - e.y) * Math.min(1, sd * 3);
      e.eggT -= sd; e.webT -= sd; e.biteT -= sd;
      if (e.eggT <= 0) { e.eggT = e.enraged ? 4.5 : 6; layEggs(e, e.enraged ? 3 : 2); }
      else if (e.webT <= 0) { e.webT = e.enraged ? 3 : 4.5; spitWeb(e, e.enraged ? 2 : 1); }
      else if (e.biteT <= 0) { e.biteT = e.enraged ? 6 : 8; e.st = 'bitewind'; e.stT = e.windup = 1.0; e.need = 2; e.hits = 0; floatText(e.x, e.y - e.r * 1.6, 'BITE!', '#c0392b', 24, true); Sound.play('web', 0.6); }
    } else if (e.st === 'bitewind') {
      e.x += Math.sin(e.t * 40) * 1.2;
      if (e.hits >= e.need) { e.st = 'retract'; floatText(e.x, e.y - e.r * 1.6, 'BLOCKED!', '#2f9e44', 26, true); Sound.play('clank', 0.5); }
      else if (e.stT <= 0) { e.st = 'lunge'; e.stT = 1; }
    } else if (e.st === 'lunge') {
      e.x += dx / d * 340 * sd; e.y += dy / d * 340 * sd;
      if (e.stT <= 0) e.st = 'retract';
    } else if (e.st === 'retract') {
      const hx = e.ax - e.x, hy = homeY - e.y, hd = Math.hypot(hx, hy) || 1;
      e.x += hx / hd * Math.min(hd, 280 * sd); e.y += hy / hd * Math.min(hd, 280 * sd);
      if (hd < 6) e.st = 'hang';
    }
  }
};
const dragonMouth = e => ({ x: e.x + e.face * e.r * 1.78, y: e.y - e.r * 0.62 });

/* ---------- attacks ---------- */
function throwRock(e, tx, ty, T) {
  const sx = e.x + e.face * e.r * 0.5, sy = e.y - e.r * 1.3;
  shots.push({ kind: 'rock', sx, sy, tx: clamp(tx, 20, vw - 20), ty: clamp(ty, hudBottom(), vh - 20), k: 0, T, H: 150, r: 16, x: sx, y: sy, spin: rand(0, TAU), color: pick(PAINTS), dmg: e.bidx ? 2 : 1 });
}
function layEggs(e, n) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), rr = rand(150, 230);
    const tx = clamp(HERO.x + Math.cos(a) * rr, 40, vw - 40), ty = clamp(HERO.y + Math.sin(a) * rr * 0.8, hudBottom() + 30, vh - 40);
    const g = mk('egg', e.x, e.y + e.r); g.fall = { sx: e.x, sy: e.y + e.r, tx, ty, k: -i * 0.15 }; g.hatchT = 4.5; newEnemies.push(g);
  }
  Sound.play('pop', 0.6);
}
function spitWeb(e, n) {
  const base = Math.atan2(HERO.y - e.y, HERO.x - e.x);
  for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.35; shots.push({ kind: 'web', x: e.x, y: e.y + e.r * 0.6, vx: Math.cos(a) * 175, vy: Math.sin(a) * 175, r: 13, color: '#efeaf6', t: 0 }); }
  Sound.play('web');
}
function webHit() {
  if (shieldHits > 0) return heroHit(1); // the bubble eats it
  ink = Math.max(0, ink - 45); webT = 2.5;
  floatText(HERO.x, HERO.y - 64, 'WEBBED!  -INK', '#5b3a8c', 26, true); Sound.play('web', 0.8); shake = 6;
}

/* ---------- special projectiles ---------- */
const SHOT_UPDATE = {
  rock(s, dt) {
    s.k += dt / s.T; const k = Math.min(1, s.k);
    s.x = lerp(s.sx, s.tx, k); s.y = lerp(s.sy, s.ty, k) - Math.sin(Math.PI * k) * s.H; s.spin += dt * 7;
    if (s.k >= 1) {
      s.dead = true;
      inkSplash(s.tx, s.ty, s.color, 16, 1.1); smokePuff(s.tx, s.ty, 4, '#cfc4b0'); shake = Math.max(shake, 7); Sound.play('rock');
      stains.push({ x: s.tx, y: s.ty, r: 22, color: s.color, life: 8, seed: rand(0, 10), drops: Array.from({ length: 5 }, () => ({ a: rand(0, TAU), d: rand(1.2, 2.2), s: rand(0.12, 0.3) })) });
      if (Math.hypot(s.tx - HERO.x, s.ty - HERO.y) < HERO.r + 30) heroHit(s.dmg);
    }
  }
};
const MINION_AI = {
  egg(e, dt) {
    if (e.fall) {
      const f = e.fall; f.k += dt / 0.6; const k = clamp(f.k, 0, 1);
      e.x = lerp(f.sx, f.tx, k); e.y = lerp(f.sy, f.ty, k) - Math.sin(Math.PI * k) * 70;
      if (f.k >= 1) { e.fall = null; smokePuff(e.x, e.y + 10, 2, '#d9cfbd'); }
      return;
    }
    e.hatchT -= dt;
    if (e.hatchT <= 0) {
      e.dead = true;
      for (let i = 0; i < 3; i++) { const a = rand(0, TAU); newEnemies.push(mk('spiderling', e.x + Math.cos(a) * 16, e.y + Math.sin(a) * 16)); }
      inkSplash(e.x, e.y, '#efe6d2', 10); floatText(e.x, e.y - 26, 'HATCHED!', '#5b3a8c', 20, true); Sound.play('pop', 0.5);
    }
  }
};
function updateBossFx(dt) {
  webT -= dt;
  for (const w of waves) {
    w.r += w.spd * dt;
    const hd = Math.hypot(HERO.x - w.x, HERO.y - w.y);
    if (!w.hit && Math.abs(hd - w.r) < HERO.r + 14) { w.hit = true; heroHit(w.dmg); if (screen !== 'play') return; }
  }
  waves = waves.filter(w => w.r < w.maxR);
  Sound.bossMode = enemies.some(e => e.type === 'boss');
}

/* ================= Art ================= */
function lumpyPath(r, sx, sy, seed, n = 11) {
  ctx.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = i / n * TAU, k = 1 + 0.09 * Math.sin(i * 2.7 + seed) + 0.05 * Math.cos(i * 5.1 + seed * 2);
    const x = Math.cos(a) * r * k * sx, y = Math.sin(a) * r * k * sy;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}
function glowEyes(pts, size, color, t) {
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = size * 2.2;
  for (const [x, y, rot] of pts) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.beginPath(); ctx.moveTo(-size, -size * 0.25); ctx.lineTo(size, -size * 0.55); ctx.lineTo(size * 0.7, size * 0.45); ctx.lineTo(-size * 0.8, size * 0.35); ctx.closePath();
    ctx.fillStyle = color; ctx.fill(); ctx.restore();
  }
  ctx.restore();
  for (const [x, y] of pts) { ctx.beginPath(); ctx.arc(x + size * 0.2, y - size * 0.05, size * 0.22, 0, TAU); ctx.fillStyle = '#fffbe6'; ctx.fill(); }
}
/** 3 pips over a boss during a counterable wind-up */
function windupPips(e, y) {
  if (e.noPips || (e.st !== 'slam' && e.st !== 'charge' && e.st !== 'bitewind')) return;
  const p = 1 + Math.sin(anim * 18) * 0.08;
  ctx.save(); ctx.translate(e.x, y); ctx.scale(p, p);
  text('!', 0, -22, 34, '#e03131', { title: true, outline: '#fffef8', ow: 6 });
  const n = e.need || 3; for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc((i - (n - 1) / 2) * 16, 6, 6, 0, TAU); ctx.fillStyle = i < e.hits ? COL.green : '#fffef8'; ctx.fill(); outline(2.2); }
  ctx.restore();
}
function stunStars(x, y, r) { for (let i = 0; i < 3; i++) { const a = anim * 5 + i * TAU / 3; ctx.save(); ctx.translate(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.35); ctx.scale(0.8, 0.8); starPath(5, 9, 4); ctx.fillStyle = COL.yellow; ctx.fill(); outline(2); ctx.restore(); } }

const CUSTOM_ART = {
  /* ---------- PAINT GOLEM ---------- */
  golem(e, fx, fy, t) {
    const r = e.r, walk = e.st === 'walk' || !e.st, sw = walk ? Math.sin(e.t * 5.7) : 0, st = e.st;
    const rage = e.enraged, eyeCol = rage ? '#ff3b3b' : '#ffcf3f', body = e.flash > 0 ? '#ffffff' : e.color;
    // slam telegraph on the ground
    if (st === 'slam') {
      const k = 1 - Math.max(0, e.stT) / (e.windup || 1.25);
      ctx.save(); ctx.globalAlpha = 0.25 + 0.35 * k; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.ellipse(e.x, e.y + r * 0.6, 270 * k, 270 * k * 0.9, 0, 0, TAU); outline(4, '#e03131'); ctx.setLineDash([]); ctx.restore();
    }
    groundShadow(e.x, e.y + r * 1.08, r * 1.15, r * 0.28, 0.2);
    ctx.save(); ctx.translate(e.x, e.y + Math.abs(sw) * -3);
    const fist = (x, y, s, holdRock) => {
      ctx.save(); ctx.translate(x, y);
      if (holdRock) { ctx.beginPath(); ctx.arc(0, -r * 0.42, r * 0.3, 0, TAU); ctx.fillStyle = holdRock; ctx.fill(); outline(3); }
      shadedBody(() => lumpyPath(r * 0.36 * s, 1, 0.9, 3.1), r * 0.36 * s, e.flash > 0 ? '#fff' : shade(e.color, -0.08), false);
      ctx.beginPath(); ctx.moveTo(-r * 0.12, -r * 0.05); ctx.lineTo(r * 0.12, -r * 0.08); outline(2.2, shade(e.color, -0.45));
      ctx.restore();
    };
    // legs
    for (const s of [-1, 1]) { rrect(s * r * 0.42 - r * 0.2, r * 0.55 + (s * sw > 0 ? -5 : 0), r * 0.4, r * 0.5, 10); ctx.fillStyle = body === '#ffffff' ? body : shade(e.color, -0.18); ctx.fill(); outline(3); }
    // arms (behind the body when walking)
    let L = [-r * 1.12, r * 0.12 + sw * 7], Rr = [r * 1.12, r * 0.12 - sw * 7], holdL = null, holdR = null;
    if (st === 'throw') { const k = 1 - Math.max(0, e.stT) / 0.8; if (e.face > 0) { Rr = [r * 0.75, -r * (0.4 + 1.0 * k)]; holdR = PAINTS[0]; } else { L = [-r * 0.75, -r * (0.4 + 1.0 * k)]; holdL = PAINTS[1]; } }
    if (st === 'slam') { const j = Math.sin(anim * 40) * 2; L = [-r * 0.55 + j, -r * 1.45]; Rr = [r * 0.55 - j, -r * 1.45]; }
    if (st === 'stun') { L = [-r * 1.0, r * 0.6]; Rr = [r * 1.0, r * 0.6]; }
    // torso
    const torso = () => lumpyPath(r, 1.05, 0.92, e.seed);
    shadedBody(torso, r, body, e.flash > 0);
    if (e.flash <= 0) {
      // paint poured over the head, dripping down (clipped to the rock)
      ctx.save(); torso(); ctx.clip();
      PAINTS.slice(0, 4).forEach((c, i) => {
        const px = -r * 0.75 + i * r * 0.5, py = -r * 0.95;
        ctx.beginPath(); ctx.ellipse(px, py, r * 0.36, r * 0.3, 0, 0, TAU); ctx.fillStyle = c; ctx.fill();
        const len = r * (0.35 + 0.25 * Math.sin(i * 2.1 + 1)) + Math.sin(t * 2 + i) * 3;
        rrect(px - r * 0.07, py, r * 0.14, len + r * 0.3, r * 0.07); ctx.fill();
        ctx.beginPath(); ctx.arc(px, py + len + r * 0.3, r * 0.1, 0, TAU); ctx.fill();
      });
      // cracks
      ctx.strokeStyle = shade(e.color, -0.45); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-r * 0.7, r * 0.2); ctx.lineTo(-r * 0.45, r * 0.35); ctx.lineTo(-r * 0.5, r * 0.6);
      ctx.moveTo(r * 0.55, r * 0.05); ctx.lineTo(r * 0.38, r * 0.3); ctx.lineTo(r * 0.55, r * 0.45); ctx.stroke();
      ctx.restore(); torso(); outline(Math.max(3, r * 0.07));
    }
    // face
    const ex = fx * r * 0.08, ey = -r * 0.12 + fy * r * 0.05;
    for (const sgn of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sgn * r * 0.55 + ex, ey - r * 0.3); ctx.lineTo(sgn * r * 0.1 + ex, ey - r * 0.14); outline(r * 0.1, shade(e.color, -0.5)); } // angry brow
    if (st === 'stun') { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.3 - r * 0.1 + ex, ey - r * 0.08); ctx.lineTo(s * r * 0.3 + r * 0.1 + ex, ey + r * 0.08); ctx.moveTo(s * r * 0.3 + r * 0.1 + ex, ey - r * 0.08); ctx.lineTo(s * r * 0.3 - r * 0.1 + ex, ey + r * 0.08); outline(3.5); } }
    else glowEyes([[-r * 0.3 + ex, ey, 0.12], [r * 0.3 + ex, ey, -0.12]], r * 0.15, eyeCol, t);
    ctx.beginPath(); ctx.moveTo(-r * 0.3 + ex, r * 0.3); for (let i = 1; i <= 6; i++) ctx.lineTo(-r * 0.3 + ex + i * r * 0.1, r * 0.3 + (i % 2 ? r * 0.08 : 0) + (st === 'slam' ? r * 0.05 : 0));
    outline(4, shade(e.color, -0.55));
    // fists last so raised ones sit on top
    fist(L[0], L[1], 1, holdL); fist(Rr[0], Rr[1], 1, holdR);
    if (st === 'stun') stunStars(0, -r * 1.15, r * 0.6);
    ctx.restore();
    windupPips(e, e.y - r * 2.1);
  },

  /* ---------- INK DRAGON ---------- */
  dragon(e, fx, fy, t) {
    const r = e.r, st = e.st, body = e.flash > 0 ? '#ffffff' : e.color, dark = shade(e.color, -0.35), belly = '#ffc36b';
    const charge = st === 'charge', breath = st === 'breath', open = charge ? 0.25 : breath ? 0.45 : 0.05;
    const flap = st === 'stun' ? Math.sin(e.t * 3) * 0.3 : Math.sin(e.t * (charge ? 4 : 7.5));
    groundShadow(e.x, e.y + r * 2.1, r * 1.5 * (0.85 + 0.1 * flap), r * 0.3, 0.12);
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(e.face || 1, 1);
    const wing = (ox, col, sc) => {
      const fy1 = -r * (1.1 + flap * 0.55) * sc, fy2 = -r * (1.6 + flap * 0.85) * sc;
      const A = [ox - r * 0.1, -r * 0.35], S = [ox - r * 0.25, fy1], T = [ox - r * 1.75 * sc, fy2];
      const P = [[ox - r * 1.55 * sc, -r * (0.55 + flap * 0.2)], [ox - r * 1.0 * sc, -r * (0.45 + flap * 0.1)], [ox - r * 0.55 * sc, -r * 0.2]];
      ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(S[0], S[1]); ctx.lineTo(T[0], T[1]);
      let prev = T; for (const p of P) { ctx.quadraticCurveTo((prev[0] + p[0]) / 2 + r * 0.05, (prev[1] + p[1]) / 2 - r * 0.28, p[0], p[1]); prev = p; }
      ctx.closePath(); ctx.fillStyle = col; ctx.fill(); outline(3);
      ctx.beginPath(); for (const p of P) { ctx.moveTo(S[0], S[1]); ctx.lineTo(p[0], p[1]); } outline(2, alpha(INK, 0.55));
      ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(S[0], S[1]); ctx.lineTo(T[0], T[1]); outline(4.5);
    };
    wing(r * 0.45, e.flash > 0 ? '#fff' : shade(e.color, -0.45), 0.85); // far wing
    // tail
    const tw = Math.sin(e.t * 3) * r * 0.35;
    ctx.beginPath(); ctx.moveTo(-r * 0.7, r * 0.1); ctx.quadraticCurveTo(-r * 1.5, r * 0.55 + tw, -r * 2.1, r * 0.15 + tw * 1.4);
    ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = r * 0.34 + 5; ctx.stroke(); ctx.strokeStyle = body; ctx.lineWidth = r * 0.34; ctx.stroke();
    ctx.save(); ctx.translate(-r * 2.1, r * 0.15 + tw * 1.4); ctx.rotate(-0.4); ctx.beginPath(); ctx.moveTo(0, -r * 0.25); ctx.lineTo(-r * 0.4, 0); ctx.lineTo(0, r * 0.25); ctx.lineTo(r * 0.08, 0); ctx.closePath(); ctx.fillStyle = dark; ctx.fill(); outline(2.5); ctx.restore();
    // legs
    for (const lx of [-r * 0.35, r * 0.35]) { ctx.beginPath(); ctx.moveTo(lx, r * 0.45); ctx.lineTo(lx + r * 0.08, r * 0.85); ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = r * 0.2 + 4; ctx.stroke(); ctx.strokeStyle = dark; ctx.lineWidth = r * 0.2; ctx.stroke(); }
    // back spikes
    ctx.fillStyle = dark;
    for (let i = 0; i < 5; i++) { const x = -r * 0.7 + i * r * 0.32, y = -r * 0.62 + Math.abs(i - 2) * r * 0.06; ctx.beginPath(); ctx.moveTo(x - r * 0.12, y + r * 0.1); ctx.lineTo(x, y - r * 0.28); ctx.lineTo(x + r * 0.12, y + r * 0.1); ctx.closePath(); ctx.fill(); outline(2.2); }
    // body
    const torso = () => { ctx.beginPath(); ctx.ellipse(0, 0, r * 1.02, r * 0.68, 0, 0, TAU); };
    shadedBody(torso, r * 0.8, body, e.flash > 0);
    if (e.flash <= 0) {
      ctx.save(); torso(); ctx.clip();
      ctx.beginPath(); ctx.ellipse(r * 0.12, r * 0.42, r * 0.78, r * 0.36, 0, 0, TAU); ctx.fillStyle = belly; ctx.fill();
      ctx.strokeStyle = shade(belly, -0.25); ctx.lineWidth = 2; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(r * 0.12 + i * r * 0.26, r * 0.2, r * 0.16, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); }
      ctx.restore(); torso(); outline(3.5);
    }
    // neck
    const hx = r * 1.3, hy = -r * 0.62 + Math.sin(e.t * 2.2 + 1) * 3;
    ctx.beginPath(); ctx.moveTo(r * 0.55, -r * 0.15); ctx.quadraticCurveTo(r * 1.05, -r * 0.25, hx, hy);
    ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = r * 0.44 + 6; ctx.stroke(); ctx.strokeStyle = body; ctx.lineWidth = r * 0.44; ctx.stroke();
    wing(-r * 0.05, e.flash > 0 ? '#fff' : shade(e.color, -0.15), 1); // near wing
    // head
    ctx.save(); ctx.translate(hx, hy);
    // horns
    ctx.fillStyle = '#f3ead2';
    for (const k of [0, 1]) { ctx.beginPath(); ctx.moveTo(-r * 0.1 - k * r * 0.14, -r * 0.2); ctx.quadraticCurveTo(-r * 0.45 - k * r * 0.1, -r * 0.55, -r * 0.62 - k * r * 0.12, -r * 0.42 + k * 0.1 * r); ctx.lineTo(-r * 0.22 - k * r * 0.12, -r * 0.1); ctx.closePath(); ctx.fill(); outline(2.5); }
    // lower jaw (opens to charge / breathe)
    ctx.save(); ctx.translate(-r * 0.05, r * 0.05); ctx.rotate(open);
    rrect(-r * 0.05, -r * 0.02, r * 0.72, r * 0.2, r * 0.08); ctx.fillStyle = dark; ctx.fill(); outline(2.8);
    ctx.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(r * (0.22 + i * 0.16), -r * 0.02); ctx.lineTo(r * (0.29 + i * 0.16), -r * 0.12); ctx.lineTo(r * (0.36 + i * 0.16), -r * 0.02); ctx.fill(); }
    ctx.restore();
    if (charge || breath) { const g = ctx.createRadialGradient(r * 0.5, r * 0.08, 2, r * 0.5, r * 0.08, r * 0.45); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, 'rgba(255,140,30,0.9)'); g.addColorStop(1, 'rgba(255,80,20,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(r * 0.5, r * 0.08, r * 0.45, 0, TAU); ctx.fill(); }
    // skull + snout
    ctx.beginPath(); ctx.ellipse(0, -r * 0.08, r * 0.42, r * 0.3, -0.1, 0, TAU); ctx.fillStyle = body; ctx.fill(); outline(3);
    rrect(r * 0.1, -r * 0.2, r * 0.7, r * 0.26, r * 0.12); ctx.fillStyle = body; ctx.fill(); outline(3);
    ctx.beginPath(); ctx.arc(r * 0.68, -r * 0.13, r * 0.04, 0, TAU); ctx.fillStyle = INK; ctx.fill(); // nostril
    if (st === 'stun') { ctx.beginPath(); ctx.moveTo(-r * 0.05, -r * 0.2); ctx.lineTo(r * 0.15, -r * 0.05); ctx.moveTo(r * 0.15, -r * 0.2); ctx.lineTo(-r * 0.05, -r * 0.05); outline(3.5); }
    else glowEyes([[r * 0.06, -r * 0.13, -0.25]], r * 0.13, e.enraged || charge ? '#ff3b3b' : '#ffcf3f', t);
    ctx.beginPath(); ctx.moveTo(-r * 0.12, -r * 0.3); ctx.lineTo(r * 0.24, -r * 0.2); outline(4); // brow
    ctx.restore();
    if (st === 'stun') stunStars(hx, hy - r * 0.5, r * 0.45);
    ctx.restore();
    windupPips(e, e.y + r * 1.55);
    if (Math.random() < 0.03 && e.flash <= 0) { const m = dragonMouth(e); smokePuff(m.x - e.face * r * 0.2, m.y - 6, 1, '#b9b2a4'); }
  },

  /* ---------- SPIDER QUEEN ---------- */
  spider(e, fx, fy, t) {
    const r = e.r, st = e.st, body = e.flash > 0 ? '#ffffff' : e.color, legC = '#2d1f45', wind = st === 'bitewind', lunge = st === 'lunge';
    // silk thread up to the top of the page
    ctx.beginPath(); ctx.moveTo(e.ax ?? e.x, -20); ctx.quadraticCurveTo(((e.ax ?? e.x) + e.x) / 2, e.y * 0.5, e.x, e.y - r * 0.9); outline(2.2, 'rgba(80,70,100,0.6)');
    groundShadow(e.x, e.y + r * 1.9, r * 1.1, r * 0.25, 0.12);
    ctx.save(); ctx.translate(e.x, e.y);
    // legs: 4 per side, two segments, scuttling
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const ph = Math.sin(e.t * (lunge ? 16 : 6) + i * 1.3 + (s > 0 ? 1.5 : 0)), up = wind ? r * 0.5 : 0;
      const hipX = s * r * 0.35, hipY = r * (0.1 + i * 0.16);
      const kx = s * r * (1.1 + i * 0.12), ky = -r * (0.55 - i * 0.28) - up + ph * r * 0.12;
      const fx2 = s * r * (1.55 + i * 0.08), fy2 = r * (0.3 + i * 0.32) - up * 0.6 + ph * r * 0.08;
      ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(kx, ky); ctx.lineTo(fx2, fy2);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = r * 0.13 + 4; ctx.stroke(); ctx.strokeStyle = legC; ctx.lineWidth = r * 0.13; ctx.stroke();
      ctx.beginPath(); ctx.arc(kx, ky, r * 0.07, 0, TAU); ctx.fillStyle = '#7a52b3'; ctx.fill();
    }
    // abdomen (top) with hourglass
    const abd = () => { ctx.beginPath(); ctx.ellipse(0, -r * 0.3, r * 0.82, r * 0.72, 0, 0, TAU); };
    shadedBody(abd, r * 0.8, body, e.flash > 0);
    if (e.flash <= 0) {
      ctx.beginPath(); ctx.moveTo(-r * 0.22, -r * 0.7); ctx.lineTo(r * 0.22, -r * 0.7); ctx.lineTo(-r * 0.22, -r * 0.1); ctx.lineTo(r * 0.22, -r * 0.1); ctx.closePath();
      ctx.fillStyle = e.enraged ? '#ff3355' : '#ff6fa8'; ctx.fill(); outline(2.2);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (const [x, y] of [[-r * 0.5, -r * 0.45], [r * 0.52, -r * 0.4], [-r * 0.45, -r * 0.05], [r * 0.46, -r * 0.02]]) { ctx.beginPath(); ctx.arc(x, y, r * 0.07, 0, TAU); ctx.fill(); }
    }
    // tiara
    ctx.save(); ctx.translate(0, -r * 1.02); ctx.scale(1.3, 1.3); icon('crown', 0, 0, 22); ctx.restore();
    // head
    ctx.beginPath(); ctx.arc(0, r * 0.5, r * 0.5, 0, TAU); ctx.fillStyle = e.flash > 0 ? '#fff' : shade(e.color, -0.3); ctx.fill(); outline(3);
    // fangs
    const fo = wind || lunge ? 0.35 : 0.1;
    for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * r * 0.16, r * 0.88); ctx.rotate(s * fo); ctx.beginPath(); ctx.moveTo(-r * 0.07, 0); ctx.quadraticCurveTo(0, r * 0.28, s * r * 0.08, r * 0.3); ctx.lineTo(r * 0.07, 0); ctx.closePath(); ctx.fillStyle = '#fffaf0'; ctx.fill(); outline(2.2); ctx.restore(); }
    // 6 glowing eyes
    const eyeC = e.enraged || wind ? '#ff2244' : '#ff5c7a';
    ctx.save(); ctx.shadowColor = eyeC; ctx.shadowBlur = 10;
    for (const [x, y, s] of [[-0.18, 0.42, 0.12], [0.18, 0.42, 0.12], [-0.34, 0.3, 0.07], [0.34, 0.3, 0.07], [-0.08, 0.24, 0.06], [0.08, 0.24, 0.06]]) { ctx.beginPath(); ctx.arc(x * r + fx * r * 0.04, y * r + fy * r * 0.03, s * r, 0, TAU); ctx.fillStyle = eyeC; ctx.fill(); }
    ctx.restore();
    for (const [x, y] of [[-0.18, 0.42], [0.18, 0.42]]) { ctx.beginPath(); ctx.arc(x * r - r * 0.03, y * r - r * 0.04, r * 0.035, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); }
    ctx.restore();
    windupPips(e, e.y + r * 1.9);
  },

  /* ---------- minions ---------- */
  egg(e, fx, fy, t) {
    const r = e.r, soon = !e.fall && e.hatchT < 1.8, wob = soon ? Math.sin(t * 30) * 0.12 : Math.sin(t * 3 + e.seed) * 0.04;
    groundShadow(e.x, e.y + r * 1.1, r * 0.8, r * 0.22, 0.14);
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(wob);
    const p = () => { ctx.beginPath(); ctx.ellipse(0, 0, r * 0.82, r, 0, 0, TAU); };
    shadedBody(p, r * 0.8, e.flash > 0 ? '#fff' : e.color, e.flash > 0);
    ctx.fillStyle = 'rgba(91,58,140,0.7)'; for (const [x, y] of [[-0.3, -0.3], [0.25, -0.1], [-0.1, 0.35], [0.35, 0.4], [0.05, -0.55]]) { ctx.beginPath(); ctx.arc(x * r, y * r, r * 0.1, 0, TAU); ctx.fill(); }
    if (soon) { ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.2); ctx.lineTo(-r * 0.2, 0); ctx.lineTo(0, -r * 0.25); ctx.lineTo(r * 0.25, 0); ctx.lineTo(r * 0.5, -r * 0.2); outline(2.2); }
    ctx.restore();
    if (!e.fall) { ctx.beginPath(); ctx.arc(e.x, e.y, r + 7, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(e.hatchT / 4.5, 0, 1)); outline(3, '#e03131'); }
  },
  spiderling(e, fx, fy, t) {
    const r = e.r;
    groundShadow(e.x, e.y + r, r, r * 0.25, 0.12);
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(Math.atan2(fy, fx) - Math.PI / 2);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const ph = Math.sin(t * 20 + i * 2 + s) * r * 0.25; ctx.beginPath(); ctx.moveTo(0, (i - 1) * r * 0.4); ctx.lineTo(s * r * 1.5, (i - 1) * r * 0.7 + ph); outline(2.4, '#2d1f45'); }
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = e.flash > 0 ? '#fff' : e.color; ctx.fill(); outline(2.4);
    ctx.fillStyle = '#ff4466'; ctx.beginPath(); ctx.arc(-r * 0.35, r * 0.4, r * 0.2, 0, TAU); ctx.arc(r * 0.35, r * 0.4, r * 0.2, 0, TAU); ctx.fill();
    ctx.restore();
  }
};

/* ---------- boss projectile + effect drawing ---------- */
function drawShot(s) {
  if (s.kind === 'rock') {
    // landing marker grows more urgent as the rock falls
    const k = clamp(s.k, 0, 1);
    ctx.save(); ctx.globalAlpha = 0.35 + 0.5 * k; ctx.beginPath(); ctx.ellipse(s.tx, s.ty, 30 - 10 * k, (30 - 10 * k) * 0.45, 0, 0, TAU); outline(3, '#e03131');
    ctx.beginPath(); ctx.moveTo(s.tx - 8, s.ty); ctx.lineTo(s.tx + 8, s.ty); ctx.moveTo(s.tx, s.ty - 4); ctx.lineTo(s.tx, s.ty + 4); outline(2.5, '#e03131'); ctx.restore();
    groundShadow(lerp(s.sx, s.tx, k), lerp(s.sy, s.ty, k) + 8, 14 * (0.5 + 0.5 * k), 5, 0.15);
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.spin);
    shadedBody(() => lumpyPath(s.r, 1, 0.9, 1.7, 8), s.r, '#9a8874', false);
    ctx.save(); lumpyPath(s.r, 1, 0.9, 1.7, 8); ctx.clip(); ctx.beginPath(); ctx.ellipse(-s.r * 0.2, -s.r * 0.6, s.r * 0.9, s.r * 0.55, 0.3, 0, TAU); ctx.fillStyle = s.color; ctx.fill(); ctx.restore();
    lumpyPath(s.r, 1, 0.9, 1.7, 8); outline(2.6);
    ctx.restore(); return;
  }
  if (s.kind === 'fire') {
    s.t = (s.t || 0) + 0.016;
    const g = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, s.r * 1.9); g.addColorStop(0, '#fff6c2'); g.addColorStop(0.35, '#ffb020'); g.addColorStop(0.75, 'rgba(240,70,20,0.85)'); g.addColorStop(1, 'rgba(240,70,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 1.9, 0, TAU); ctx.fill();
    if (Math.random() < 0.3) addPart({ x: s.x, y: s.y, vx: -s.vx * 0.15 + rand(-20, 20), vy: -s.vy * 0.15 - 20, size: rand(2, 3.5), shape: 'ember', color: '#ff8a1a', life: 0.3, max: 0.3, grow: 0.3 });
    return;
  }
  if (s.kind === 'web') {
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(anim * 3);
    ctx.beginPath(); ctx.arc(0, 0, s.r, 0, TAU); ctx.fillStyle = 'rgba(240,236,250,0.85)'; ctx.fill(); outline(2.2, '#7a6a96');
    ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; ctx.moveTo(Math.cos(a) * s.r, Math.sin(a) * s.r); ctx.lineTo(-Math.cos(a) * s.r, -Math.sin(a) * s.r); } outline(1.4, '#7a6a96');
    ctx.beginPath(); ctx.arc(0, 0, s.r * 0.5, 0, TAU); outline(1.4, '#7a6a96');
    ctx.restore(); return;
  }
  // default ink ball
  groundShadow(s.x, s.y + 10, 6, 2, 0.1); ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fillStyle = INK; ctx.fill(); outline(2.5, '#ff9f1c');
  ctx.beginPath(); ctx.arc(s.x - 2, s.y - 2, 2, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
}
function drawBossFx() {
  for (const w of waves) {
    const k = w.r / w.maxR;
    ctx.save(); ctx.globalAlpha = 1 - k * 0.8;
    ctx.beginPath(); ctx.ellipse(w.x, w.y, w.r, w.r * 0.9, 0, 0, TAU); outline(14 * (1 - k) + 4, w.color);
    ctx.beginPath(); ctx.ellipse(w.x, w.y, w.r - 8, (w.r - 8) * 0.9, 0, 0, TAU); outline(3, '#fffef8');
    ctx.restore();
  }
  if (webT > 0) { // sticky web over the hero
    ctx.save(); ctx.globalAlpha = clamp(webT, 0, 1) * 0.85; ctx.translate(HERO.x, HERO.y);
    ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 46, Math.sin(a) * 46); } outline(1.8, '#8a7aa6');
    for (const rr of [16, 30, 44]) { ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 3 + 0.3; i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } outline(1.6, '#8a7aa6'); }
    ctx.restore();
  }
}
/** pulsing red edges while a boss is on the page */
function drawBossAmbience() {
  if (!Sound.bossMode || screen !== 'play') return;
  const p = 0.16 + Math.sin(anim * 2.4) * 0.05, g = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.35, vw / 2, vh / 2, Math.max(vw, vh) * 0.72);
  g.addColorStop(0, 'rgba(120,0,20,0)'); g.addColorStop(1, 'rgba(120,0,20,' + p + ')');
  ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
}

/* ================= Boss intro popup ================= */
const bossImg = {};
/** renders a boss into a small offscreen image (full colour or as a dark silhouette).
    Must be called outside render(): it borrows the top-left corner of the main canvas for one frame. */
function makeBossImage(kind, dark) {
  const key = kind + (dark ? '_d' : ''); if (bossImg[key]) return bossImg[key];
  const S = 256, B = BOSSES[kind];
  if (canvas.width < S || canvas.height < S) return null;
  try {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, S, S);
    const sc = S / (B.r * B.span * 2.25);
    ctx.setTransform(sc, 0, 0, sc, S / 2, S / 2 + (kind === 'dragon' ? B.r * 0.5 * sc : kind === 'spider' ? B.r * 0.1 * sc : B.r * 0.15 * sc));
    const fake = { type: 'boss', boss: kind, x: 0, y: 0, r: B.r, color: B.color, t: 0.35, seed: 1, flash: 0, alpha: 1, face: 1, ax: 0, hp: 1, maxhp: 1, st: kind === 'dragon' ? 'charge' : null, hits: 0, noPips: true };
    const keep = parts.length;
    drawMonster(fake, 0, 400, 1);
    parts.length = keep; // art may spawn smoke particles; drop them
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
    g.drawImage(canvas, 0, 0, S, S, 0, 0, S, S);
    if (dark) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#140d1c'; g.fillRect(0, 0, S, S); }
    ctx.restore();
    bossImg[key] = c; return c;
  } catch (err) { try { ctx.restore(); } catch (e2) {} return null; }
}
function openBossIntro(kind, idx) {
  const next = [1, 2].map(i => ({ kind: bossKindAt(idx + i), stage: stage + 5 * i }));
  for (const n of next) makeBossImage(n.kind, !save.seen.includes('boss_' + n.kind));
  if (!save.seen.includes('boss_' + kind)) save.seen.push('boss_' + kind);
  bossIntro = { kind, idx, t: 0, next, first: bossIdx === 0 };
  if (stroke) stroke = null;
  SDK.gameplayStop();
  Sound.play('roar'); Sound.play('rumble'); shake = 14;
}
function dismissBossIntro() {
  if (!bossIntro) return;
  bossIntro = null; SDK.gameplayStart();
  banner = { t: 'FIGHT!', s: '', life: 1.1, max: 1.1, boss: true };
  Sound.play('roar', 0.8); shake = 10; flashT = 0.1;
}
function hazardTape(y, h, off) {
  ctx.save(); ctx.beginPath(); ctx.rect(0, y, vw, h); ctx.clip();
  ctx.fillStyle = '#ffc83d'; ctx.fillRect(0, y, vw, h);
  ctx.fillStyle = '#1b1622'; for (let x = -h * 2 + (off % (h * 2)); x < vw + h * 2; x += h * 2) { ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + h, y); ctx.lineTo(x + h * 2, y); ctx.lineTo(x + h, y + h); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function drawBossIntro() {
  const I = bossIntro; if (!I) return;
  const B = BOSSES[I.kind], k = clamp(I.t / 0.35, 0, 1), pop = easeOutBack(clamp((I.t - 0.1) / 0.5, 0, 1));
  UI.hits = [];
  ctx.fillStyle = 'rgba(16,9,20,' + 0.88 * k + ')'; ctx.fillRect(0, 0, vw, vh);
  const vg = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.3, vw / 2, vh / 2, Math.max(vw, vh) * 0.75);
  vg.addColorStop(0, 'rgba(160,0,30,0)'); vg.addColorStop(1, 'rgba(160,0,30,' + (0.35 + Math.sin(anim * 5) * 0.1) * k + ')'); ctx.fillStyle = vg; ctx.fillRect(0, 0, vw, vh);
  ctx.save(); ctx.globalAlpha = k;
  hazardTape(8, 22, anim * 60); hazardTape(vh - 30, 22, -anim * 60);
  // layout
  const colW = Math.min(vw - 2 * M, 900), x0 = vw / 2 - colW / 2;
  let px, py, pr, tx, ty, align, nx, ny, nw, nh, bx, by;
  if (!portrait) {
    pr = Math.min(150, vh * 0.26); px = x0 + colW * 0.27; py = vh * 0.43;
    tx = x0 + colW * 0.52; ty = vh * 0.2; align = 'left';
    nw = Math.min(170, (colW * 0.48 - 14) / 2); nh = 124; nx = tx; ny = vh * 0.535;
    bx = vw / 2; by = vh - M - 64;
  } else {
    pr = Math.min(190, vw * 0.36, vh * 0.17); px = vw / 2; py = M + 70 + pr;
    tx = vw / 2; ty = py + pr + 64; align = 'center';
    nw = Math.min(200, (colW - 14) / 2); nh = 170; nx = vw / 2 - nw - 7; ny = ty + 150 + Math.max(0, (vh - ty - 150 - nh - 190) * 0.4);
    bx = vw / 2; by = Math.min(vh - M - 80, ny + nh + 90);
  }
  text(I.first ? 'YOUR FIRST BOSS!' : 'BOSS FIGHT  •  STAGE ' + stage, portrait ? vw / 2 : px, portrait ? M + 58 : M + 50, 22, '#ffc83d', { title: true, outline: '#1b1622', ow: 5, maxW: portrait ? vw - 2 * M : colW * 0.5 });
  // spotlight + big boss
  ctx.save(); ctx.translate(px, py); ctx.scale(pop, pop);
  const sg = ctx.createRadialGradient(0, 0, 4, 0, 0, pr * 1.15); sg.addColorStop(0, 'rgba(255,240,210,0.95)'); sg.addColorStop(0.7, 'rgba(255,220,180,0.55)'); sg.addColorStop(1, 'rgba(255,200,150,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, pr * 1.15, 0, TAU); ctx.fill();
  const sc = pr * 1.55 / (B.r * B.span * 2);
  ctx.scale(sc, sc); ctx.translate(0, I.kind === 'dragon' ? B.r * 0.55 : B.r * 0.15);
  const fake = { type: 'boss', boss: I.kind, x: 0, y: 0, r: B.r, color: B.color, t: anim, seed: 1, flash: 0, alpha: 1, face: 1, ax: 0, hp: 1, maxhp: 1, st: I.kind === 'dragon' ? 'charge' : I.kind === 'golem' ? 'walk' : I.kind === 'spider' ? 'bitewind' : null, hits: 0, enraged: true, noPips: true };
  const keep = parts.length; drawMonster(fake, 0, 400, anim); parts.length = keep;
  ctx.restore();
  // name + tag + tips
  const tk = clamp((I.t - 0.25) / 0.4, 0, 1), sh = (1 - tk) * 30;
  ctx.save(); ctx.globalAlpha = k * tk;
  const nameW = portrait ? vw - 2 * M : colW * 0.48;
  text(B.name, tx + (portrait ? 0 : sh), ty, portrait ? 50 : 54, '#ff5a5f', { title: true, align, outline: '#1b1622', ow: 9, maxW: nameW });
  text(B.tag, tx, ty + 46, 19, '#f3ead2', { align, maxW: nameW });
  B.tips.forEach((tip, i) => {
    const yy = ty + 84 + i * 30, tw = measure(tip, 18);
    const ix = align === 'left' ? tx + 10 : tx - Math.min(tw, nameW - 30) / 2 - 16;
    icon('check', ix, yy, 18, COL.green); text(tip, ix + 16, yy, 18, '#ffffff', { align: 'left', maxW: nameW - 30 });
  });
  ctx.restore();
  // UP NEXT: the next two bosses; unseen ones are dark silhouettes with a teaser line
  ctx.save(); ctx.globalAlpha = k * clamp((I.t - 0.5) / 0.4, 0, 1);
  text('UP NEXT', portrait ? vw / 2 : nx, ny - 20, 17, '#ffc83d', { title: true, align: portrait ? 'center' : 'left' });
  I.next.forEach((n, i) => {
    const cx = nx + i * (nw + 14), seen = save.seen.includes('boss_' + n.kind), NB = BOSSES[n.kind];
    rrect(cx, ny, nw, nh, 14); ctx.fillStyle = seen ? 'rgba(255,254,248,0.1)' : 'rgba(0,0,0,0.35)'; ctx.fill(); outline(2.5, seen ? '#ffc83d' : '#6b5a7a');
    const img = bossImg[n.kind + (seen ? '' : '_d')] || null, is = nh * 0.72;
    if (img) {
      if (!seen) { ctx.save(); ctx.shadowColor = 'rgba(255,60,90,0.8)'; ctx.shadowBlur = 14 + Math.sin(anim * 3 + i) * 6; }
      ctx.drawImage(img, cx + nw / 2 - is / 2, ny - 2, is, is);
      if (!seen) ctx.restore();
    }
    if (!seen) text('?', cx + nw - 24, ny + 26, 34, '#ff5a5f', { title: true, outline: '#140d1c', ow: 6 });
    text(seen ? NB.name : NB.tease, cx + nw / 2, ny + nh - 34, seen ? 15 : 14, seen ? '#ffffff' : '#d8c8e8', { title: seen, maxW: nw - 14 });
    text('Stage ' + n.stage, cx + nw / 2, ny + nh - 14, 14, '#ffc83d', { maxW: nw - 14 });
  });
  ctx.restore();
  ctx.restore();
  // FIGHT button with an auto-start timer
  if (I.t > 0.6) {
    button('fight', bx - 110, by - 29, 220, 58, { color: COL.red, label: 'FIGHT!', title: true, size: 30, icon: 'bolt', iconColor: '#fff', textColor: '#fff' }, dismissBossIntro);
    const f = clamp(1 - (I.t - 0.6) / 7.4, 0, 1); rrect(bx - 90, by + 38, 180, 6, 3); ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fill(); rrect(bx - 90, by + 38, 180 * f, 6, 3); ctx.fillStyle = '#ffc83d'; ctx.fill();
    if (I.t > 1.2) UI.hits.unshift({ id: 'introBg', x: 0, y: 0, w: vw, h: vh, action: dismissBossIntro, sfx: 'click' }); // tap anywhere
  }
}
