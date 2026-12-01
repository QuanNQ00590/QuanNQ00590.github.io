'use strict';
/* Interactive first-run tutorial.
   Each step shows an animated pencil drawing the move, and only moves on once the player has done it
   (or after 14 s, so nobody gets stuck: they can still read HOW TO later). */
const TUT_STEPS = [
  { id: 'slash',   text: 'SWIPE through a monster to SLASH it!', demo: 'slash' },
  { id: 'lasso',   text: 'Draw a CIRCLE around the group: LASSO!', demo: 'lasso', setup: 'pack' },
  { id: 'zap',     text: 'Scribble a quick ZIGZAG: LIGHTNING!', demo: 'zap' },
  { id: 'bomb',    text: 'Quick TAP a monster: INK BOMB!', demo: 'tap' },
  { id: 'tornado', text: 'Draw a SPIRAL: TORNADO!', demo: 'spiral' },
  { id: 'shield',  text: 'Draw a TRIANGLE around you: SHIELD!', demo: 'triangle' }
];
const TUT_SKIP = 14;
let tut = null; // { i, t, doneT }
function tutStart() { tut = tutorial ? { i: 0, t: 0, doneT: 0 } : null; }
/** called by the move code whenever the player performs a move */
function tutEvent(id) {
  if (!tut || tut.doneT > 0) return;
  const s = TUT_STEPS[tut.i];
  if (!s || s.id !== id) return;
  tut.doneT = 1.1;
  Sound.play('coin');
  floatText(HERO.x, HERO.y - 84, pick(['NICE!', 'GREAT!', 'AWESOME!', 'PERFECT!']), '#2f9e44', 34, true);
  confettiBurst(HERO.x, HERO.y - 40, 26); sparkleBurst(HERO.x, HERO.y - 40, 10);
}
function tutNext() {
  tut.i++; tut.t = 0; tut.doneT = 0;
  if (tut.i >= TUT_STEPS.length) {
    tut = null;
    banner = { t: "YOU'RE READY!", s: 'Survive as long as you can!', life: 2.2, max: 2.2 };
    Sound.play('level'); confettiBurst(vw / 2, vh * 0.35, 50);
    return;
  }
  const s = TUT_STEPS[tut.i];
  if (s.setup === 'pack') { // a tidy group to practise the lasso on
    const a = rand(0, TAU), cx = clamp(HERO.x + Math.cos(a) * 250, 60, vw - 60), cy = clamp(HERO.y + Math.sin(a) * 190, hudBottom() + 60, vh - M - 170); // clear of the HUD and the instruction bar
    for (let i = 0; i < 4; i++) { const b = mk('blob', cx + Math.cos(i * 1.57) * 22, cy + Math.sin(i * 1.57) * 22); b.spd *= 0.6; newEnemies.push(b); }
  }
}
function tutUpdate(dt) {
  if (!tut) return;
  tut.t += dt;
  if (tut.doneT > 0) { tut.doneT -= dt; if (tut.doneT <= 0) tutNext(); return; }
  if (tut.t > TUT_SKIP) tutNext();
}

/* ---------- demo drawing ---------- */
function tutTarget() {
  let best = null, bd = 1e9;
  for (const e of enemies) {
    if (e.dead || e.type === 'friend' || e.type === 'boss' || e.x < 20 || e.x > vw - 20 || e.y < hudBottom() || e.y > vh - 20) continue;
    const d = Math.hypot(e.x - HERO.x, e.y - HERO.y); if (d < bd) { bd = d; best = e; }
  }
  return best;
}
function tutGroupCenter() {
  const t = tutTarget(); if (!t) return null;
  const near = enemies.filter(e => !e.dead && e.type !== 'friend' && e.type !== 'boss' && Math.hypot(e.x - t.x, e.y - t.y) < 90);
  return { x: near.reduce((s, e) => s + e.x, 0) / near.length, y: near.reduce((s, e) => s + e.y, 0) / near.length };
}
/** the path the demo pencil draws, in world coordinates */
function tutPath(demo) {
  const pts = [], P = (x, y) => pts.push({ x, y });
  if (demo === 'slash') {
    const t = tutTarget() || { x: HERO.x + 150, y: HERO.y - 40 };
    for (let i = 0; i <= 12; i++) P(t.x - 75 + i * 12.5, t.y - 45 + i * 7.5);
  } else if (demo === 'lasso') {
    const c = tutGroupCenter() || { x: HERO.x + 170, y: HERO.y }, r = 72;
    for (let i = 0; i <= 28; i++) { const a = -Math.PI / 2 + i / 28 * TAU; P(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.85); }
  } else if (demo === 'zap') {
    const t = tutTarget() || { x: HERO.x, y: HERO.y - 150 }, cx = (t.x + HERO.x) / 2, cy = (t.y + HERO.y) / 2 - 20;
    for (let i = 0; i <= 5; i++) P(cx - 70 + i * 28, cy + (i % 2 ? -26 : 26));
  } else if (demo === 'spiral') {
    const cx = clamp(HERO.x + 160, 80, vw - 80), cy = HERO.y - 20;
    for (let i = 0; i <= 44; i++) { const k = i / 44, a = k * TAU * 2.2, r = 8 + k * 58; P(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
  } else if (demo === 'triangle') {
    const r = 92, c = [0, 1, 2, 3].map(i => ({ x: HERO.x + Math.cos(-Math.PI / 2 + i * TAU / 3) * r, y: HERO.y + Math.sin(-Math.PI / 2 + i * TAU / 3) * r }));
    for (let s = 0; s < 3; s++) for (let i = 0; i < 8; i++) P(lerp(c[s].x, c[s + 1].x, i / 8), lerp(c[s].y, c[s + 1].y, i / 8));
    P(c[3].x, c[3].y);
  }
  return pts;
}
function drawTutorial() {
  if (!tut || cardPick || paused || bossIntro) return;
  const s = TUT_STEPS[tut.i]; if (!s) return;
  const done = tut.doneT > 0, fadeIn = clamp(tut.t * 3, 0, 1);
  // demo pencil (hidden once the step is done)
  if (!done) {
    ctx.save(); ctx.globalAlpha = fadeIn;
    if (s.demo === 'tap') {
      const t = tutTarget();
      if (t) {
        const ph = (anim % 1.1) / 1.1, press = ph < 0.25;
        ctx.beginPath(); ctx.arc(t.x, t.y, t.r + 12 + Math.sin(anim * 8) * 3, 0, TAU); ctx.setLineDash([6, 6]); outline(3, '#e8590c'); ctx.setLineDash([]);
        if (press) { ctx.beginPath(); ctx.arc(t.x, t.y, 10 + ph * 80, 0, TAU); outline(3, alpha('#e8590c', 1 - ph * 4)); }
        ctx.save(); ctx.translate(t.x + 14, t.y - 18 - (press ? 0 : 14)); ctx.rotate(-0.5); icon('pencil', 0, 0, 34); ctx.restore();
      }
    } else {
      const pts = tutPath(s.demo);
      if (pts.length > 1) {
        // faint guide of the whole shape
        ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
        ctx.setLineDash([7, 8]); outline(3, 'rgba(232,89,12,0.45)'); ctx.setLineDash([]);
        // animated stroke: draw over 1.3 s, hold 0.5 s, repeat
        const cyc = (anim % 1.8) / 1.3, k = clamp(cyc, 0, 1), n = Math.max(2, Math.round(k * (pts.length - 1)) + 1);
        ctx.beginPath(); for (let i = 0; i < n; i++) i ? ctx.lineTo(pts[i].x, pts[i].y) : ctx.moveTo(pts[i].x, pts[i].y);
        outline(6, '#e8590c');
        const tip = pts[n - 1];
        ctx.save(); ctx.translate(tip.x + 10, tip.y - 16); ctx.rotate(-0.5); icon('pencil', 0, 0, 34); ctx.restore();
      }
    }
    ctx.restore();
  }
  // instruction bar with step counter
  const w = Math.min(600, vw - 2 * M - 90), y = vh - M - (portrait ? 110 : 84), x = vw / 2 - w / 2;
  ctx.save(); ctx.globalAlpha = fadeIn;
  rrect(x, y - 24, w, 48, 24); ctx.fillStyle = done ? '#d9f7dc' : '#fff4c9'; ctx.fill(); outline(2.5, done ? '#2f9e44' : '#c99a00');
  if (done) icon('check', x + 28, y, 24, COL.green); else icon('pencil', x + 28, y, 24);
  text(done ? 'Nice! ' + (tut.i + 1 < TUT_STEPS.length ? 'Next move...' : 'Last one done!') : s.text, vw / 2 + 4, y, 20, INK, { maxW: w - 120 });
  text((tut.i + 1) + '/' + TUT_STEPS.length, x + w - 30, y, 17, COL.text2, { title: true });
  // time-left sliver before auto-skip
  if (!done && tut.t > 6) { const f = 1 - (tut.t - 6) / (TUT_SKIP - 6); rrect(x + 24, y + 17, (w - 48) * clamp(f, 0, 1), 3, 1.5); ctx.fillStyle = 'rgba(201,154,0,0.5)'; ctx.fill(); }
  ctx.restore();
}
