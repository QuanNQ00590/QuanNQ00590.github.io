'use strict';
/* Boot, main loop, input routing. */

/* ---------- error safety ---------- */
let frameErrors = 0;
function reportError(where, e) {
  frameErrors++;
  if (frameErrors <= 3) console.warn('[Scribble Slash] recovered from ' + where + ' error:', e && (e.stack || e.message || e));
}
/** runs a handler without letting an error escape (an uncaught error counts as a crash) */
const safe = fn => function (...a) { try { return fn.apply(this, a); } catch (e) { reportError('handler', e); } };

/* ---------- strokes ---------- */
function startStroke(p) {
  stroke = { pts: [p], id: ++strokeId, kills: 0, len: 0, t0: anim, style: freeInk() ? 'rainbow' : save.pen, lw: fatT > 0 ? 13 : feverT > 0 ? 9 : 6 };
}
function moveStroke(p) {
  if (!stroke || screen !== 'play' || cardPick || paused || bossIntro) return;
  const a = stroke.pts[stroke.pts.length - 1], seg = dist(a, p);
  if (seg < 3) return;
  if (eraserNear(a, p)) return eraseStroke(p);
  if (!freeInk()) {
    const cost = seg / 7;
    if (ink < cost) { floatText(p.x, p.y, 'Out of ink!', '#e84a5f', 20); finishStroke(); return; }
    ink -= cost;
  }
  stroke.len += seg; stroke.pts.push(p);
  slashSeg(a, p);
  if (!stroke) return;
  stroke.trailAcc = (stroke.trailAcc || 0) + seg;
  while (stroke.trailAcc >= 10) { stroke.trailAcc -= 10; const tp = trailParticle(save.trail, p.x + rand(-4, 4), p.y + rand(-4, 4)); if (tp) addPart(tp); }
  if (stroke.pts.length > 400) finishStroke();
}

/* ---------- input ---------- */
const toLogical = e => ({ x: e.clientX / SC, y: e.clientY / SC });
let activePointer = null;
canvas.addEventListener('pointerdown', safe(e => {
  e.preventDefault();
  UI.touch = e.pointerType !== 'mouse';
  Sound.unlock();
  // a new *primary* pointer means every earlier one has ended, even if the browser never sent its pointerup
  // (seen on some mobile browsers). Without this, a lost pointerup would ignore all later taps.
  if (activePointer !== null && !e.isPrimary) return;
  if (activePointer !== null) { UI.pressId = null; if (stroke) finishStroke(); }
  activePointer = e.pointerId;
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  if (SDK.busy) return;
  const p = toLogical(e), b = UI.find(p);
  if (b) { UI.pressId = b.id; return; }
  if (screen === 'play' && paused) return;
  if (screen === 'play' && !cardPick && !bossIntro) startStroke(p);
}));
canvas.addEventListener('pointermove', safe(e => {
  const p = toLogical(e);
  if (e.pointerType === 'mouse') {
    const b = UI.find(p); UI.hoverId = b ? b.id : null;
    canvas.style.cursor = b ? 'pointer' : screen === 'play' && !paused && !cardPick ? 'crosshair' : 'default';
  }
  if (e.pointerId !== activePointer || UI.pressId) return;
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  if (evs.length > 1) for (const ce of evs) moveStroke(toLogical(ce)); else moveStroke(p);
}));
function endPointer(e, cancel) {
  if (e.pointerId !== activePointer) return;
  activePointer = null;
  if (UI.pressId) {
    const id = UI.pressId, b = UI.find(toLogical(e)); UI.pressId = null;
    if (!cancel && b && b.id === id && !SDK.busy) { Sound.play(b.sfx || 'click'); b.action(); }
    return;
  }
  if (stroke) { if (cancel) stroke = null; else finishStroke(); }
}
canvas.addEventListener('pointerup', safe(e => endPointer(e, false)));
canvas.addEventListener('pointercancel', safe(e => endPointer(e, true)));
canvas.addEventListener('lostpointercapture', safe(e => endPointer(e, true)));
canvas.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('keydown', safe(e => {
  // Escape is reserved by the browser for leaving fullscreen, so pause is on P only
  if ((e.key === 'p' || e.key === 'P') && screen === 'play' && !cardPick && !bossIntro) {
    paused = !paused; stroke = null; paused ? SDK.gameplayStop() : SDK.gameplayStart();
  }
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault(); // CrazyGames: never scroll the page
}));
// CrazyGames handles focus loss itself, so we pause the game but do NOT send gameplayStop here
function autoPause() { if (screen === 'play' && !paused && !cardPick && !bossIntro) { paused = true; stroke = null; } }
document.addEventListener('visibilitychange', safe(() => { if (document.hidden) autoPause(); }));
window.addEventListener('blur', safe(autoPause));
window.addEventListener('resize', safe(resize));
window.addEventListener('orientationchange', () => setTimeout(safe(resize), 200));

/* ---------- loop ---------- */
// The loop must never die: the next frame is scheduled first, and any error inside one frame is caught,
// logged once and skipped (an uncaught error here used to freeze the whole game = a "crash").
let lastT = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  try {
    if (sizeChanged()) resize();
    const raw = clamp((now - lastT) / 1000, 0, 0.05); lastT = now;
    anim += raw; screenT += raw; fadeT = Math.max(0, fadeT - raw); noticeT -= raw;
    if (!SDK.busy) {
      if (screen === 'play' && !paused && !cardPick && !bossIntro) { if (hitstop > 0) hitstop -= raw; else update(raw); }
      if (!(screen === 'play' && paused)) updateFx(raw);
      if (bossIntro && !paused) { bossIntro.t += raw; if (bossIntro.t > 8) dismissBossIntro(); }
    }
  } catch (e) { reportError('update', e); }
  try { render(); } catch (e) {
    reportError('render', e);
    // unwind any unbalanced save() so the next frame draws with a clean state
    try { for (let i = 0; i < 32; i++) ctx.restore(); ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.setLineDash([]); ctx.globalCompositeOperation = 'source-over'; } catch (e2) {}
  }
}
function render() {
  ctx.setTransform(SC * DPR, 0, 0, SC * DPR, 0, 0);
  ctx.globalAlpha = 1;
  if (paperCanvas && paperCanvas.width > 0 && paperCanvas.height > 0) ctx.drawImage(paperCanvas, 0, 0, vw, vh);
  else { ctx.fillStyle = COL.paper; ctx.fillRect(0, 0, vw, vh); }
  UI.begin();
  if (screen === 'loading') drawLoading();
  else if (screen === 'play' || screen === 'over') {
    ctx.save();
    if (shake > 0) ctx.translate(rand(-shake, shake) * 0.5, rand(-shake, shake) * 0.5);
    drawWorld();
    ctx.restore();
    drawBossAmbience();
    if (freezeT > 0) { ctx.fillStyle = 'rgba(111,220,240,0.08)'; ctx.fillRect(0, 0, vw, vh); }
    if (hurtT > 0) { const g = ctx.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.3, vw / 2, vh / 2, Math.max(vw, vh) * 0.7); g.addColorStop(0, 'rgba(255,60,60,0)'); g.addColorStop(1, 'rgba(255,60,60,' + hurtT * 0.6 + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh); }
    if (feverT > 0) { ctx.save(); ctx.lineWidth = 10; ctx.strokeStyle = 'hsl(' + (anim * 300 % 360) + ',80%,60%)'; ctx.globalAlpha = 0.55; ctx.strokeRect(5, 5, vw - 10, vh - 10); ctx.restore(); }
    if (flashT > 0) { ctx.fillStyle = 'rgba(255,255,230,' + Math.min(0.5, flashT * 3) + ')'; ctx.fillRect(0, 0, vw, vh); }
    if (screen === 'play') {
      if (!cardPick && !bossIntro) { drawHUD(); drawHint(); drawBanner(); }
      if (cardPick) drawCardPick();
      if (bossIntro) drawBossIntro();
      if (paused) drawPause();
    } else drawOver();
  }
  else if (screen === 'menu') drawMenu();
  else if (screen === 'shop') drawShop();
  else if (screen === 'moves') drawMoves();
  if (screen === 'menu' || screen === 'shop') for (const p of parts) drawPart(p);
  if (fadeT > 0) { ctx.fillStyle = 'rgba(253,250,241,' + (fadeT / 0.22) + ')'; ctx.fillRect(0, 0, vw, vh); }
  if (noticeT > 0) {
    const a = clamp(noticeT * 2, 0, 1), w = Math.min(460, vw - 2 * M), y = vh - M - 70;
    ctx.save(); ctx.globalAlpha = a; pill(vw / 2 - w / 2, y, w, 42, '#fff4c9'); text(noticeText, vw / 2, y + 21, 18, INK, { maxW: w - 30 }); ctx.restore();
  }
  if (adDemo) drawAdOverlay();
}

/* ---------- boot ---------- */
async function boot() {
  // start the loop first: whatever fails below, the game keeps drawing and can recover
  requestAnimationFrame(frame);
  try { resize(); } catch (e) { reportError('boot resize', e); }
  // the SDK must never be able to hang the start (blocked script, slow network)
  try { await Promise.race([SDK.init(), new Promise(r => setTimeout(r, 6000))]); } catch (e) { reportError('sdk init', e); }
  try { SDK.loadingStart(); } catch (e) {}
  try { loadSave(); } catch (e) { reportError('save', e); }
  const fonts = document.fonts
    ? Promise.race([Promise.all([document.fonts.load('40px "Permanent Marker"'), document.fonts.load('20px "Patrick Hand"')]), new Promise(r => setTimeout(r, 3000))])
    : Promise.resolve();
  try { await fonts; } catch (e) {}
  try { SDK.loadingStop(); } catch (e) {}
  // New players land straight in gameplay with the tutorial hints. Only players with real progress
  // (a finished run with a score, or coins) see the menu, so a stale/empty save never skips the tutorial.
  const returning = !!save.tut && (save.best > 0 || save.coins > 0);
  console.log('[Scribble Slash] save loaded:', returning ? 'returning player -> menu' : 'new player -> gameplay', { tut: save.tut, best: save.best, coins: save.coins, env: SDK.env });
  // GameDistribution: everyone starts on the menu, so the pre-roll ad can play on the PLAY button (their rule: ads only after a tap)
  try { if (returning || IS_GD) goto('menu'); else { save.tut = 0; startRun(); } }
  catch (e) { reportError('start', e); goto('menu'); }
}
boot();
