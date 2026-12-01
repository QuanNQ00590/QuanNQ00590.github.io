'use strict';
/* Every screen + the in-game HUD. Each has a landscape and a portrait layout. */

/* ================= HUD ================= */
function hudLayout() {
  const L = {};
  const n = maxLivesRun(), hw = 28 + n * 30;
  if (!portrait) {
    L.hearts = R(M, M, hw, 44);
    L.level = R(M, M + 54, 206, 34);
    const bw = clamp(vw * 0.3, 220, 330);
    L.ink = R(vw / 2 - bw / 2 + 14, M + 8, bw, 22);
    L.fever = R(vw / 2 - bw / 2 + 14, M + 38, bw, 12);
    L.scoreRight = vw - M; L.scoreY = M;
    L.stage = { right: vw - M, y: M + 54 };
    L.stackY = M + 60; L.stackW = vw - 2 * M - 2 * 236;
  } else {
    L.hearts = R(M, M, hw, 44);
    L.scoreRight = vw - M; L.scoreY = M;
    L.ink = R(M + 34, M + 58, vw - 2 * M - 34, 22);
    L.fever = R(M + 34, M + 88, vw - 2 * M - 34, 12);
    L.level = R(M, M + 112, 206, 34);
    L.stage = { right: vw - M, y: M + 112 };
    L.stackY = M + 156; L.stackW = vw - 2 * M;
  }
  // "coming next" teaser sits under the stage chip; in portrait it pushes the centre stack down
  L.next = { right: vw - M, y: L.stage.y + 42 };
  if (portrait) L.stackY += 40;
  return L;
}
function drawHUD() {
  const L = hudLayout();
  // hearts
  pill(L.hearts.x, L.hearts.y, L.hearts.w, L.hearts.h);
  for (let i = 0; i < maxLivesRun(); i++) {
    const hx = L.hearts.x + 29 + i * 30, hy = L.hearts.y + 22, beat = i === lives - 1 && lives === 1 ? 1 + Math.sin(anim * 10) * 0.12 : 1;
    icon(i < lives ? 'heart' : 'heartEmpty', hx, hy, 26 * beat);
  }
  // level + xp
  const lv = L.level;
  pill(lv.x + 14, lv.y, lv.w - 14, lv.h);
  ctx.beginPath(); ctx.arc(lv.x + 18, lv.y + lv.h / 2, 20, 0, TAU); ctx.fillStyle = COL.green; ctx.fill(); outline(2.5);
  text(String(level), lv.x + 18, lv.y + lv.h / 2, level > 99 ? 15 : 20, '#fff', { title: true, outline: INK, ow: 4 });
  text('LV', lv.x + 48, lv.y + lv.h / 2, 16, COL.text2, { align: 'left', title: true });
  progressBar(lv.x + 76, lv.y + lv.h / 2 - 6, lv.w - 90, 12, xp / xpNeed(level), '#69db7c', { lw: 2 });
  // stage chip
  const st = 'STAGE ' + stage, sw = measure(st, 18, true) + 32;
  pill(L.stage.right - sw, L.stage.y, sw, 34); text(st, L.stage.right - sw / 2, L.stage.y + 17, 18, INK, { title: true });
  // coming next: BOSS / new monster countdown (unseen monsters are a mystery "???")
  const nx = enemies.some(e => e.type === 'boss') ? null : nextEvent(); // no teaser mid boss fight
  if (nx && nx.t > 0) {
    const lab = (nx.boss ? 'BOSS' : nx.name === '???' ? 'NEW ???' : 'NEXT: ' + nx.name) + '  ' + fmtTime(Math.ceil(nx.t));
    const ic = nx.boss ? 'crown' : 'sparkle', nw = measure(lab, 15, true) + 50, soon = nx.t < 5;
    const pop = soon ? 1 + Math.max(0, Math.sin(anim * 10)) * 0.06 : 1, cx = L.next.right - nw / 2, cy = L.next.y + 14;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(pop, pop);
    pill(-nw / 2, -14, nw, 28, nx.boss ? '#ffe1e1' : '#fff4c9');
    icon(ic, -nw / 2 + 18, 0, 18, nx.boss ? '#e03131' : '#e0a800');
    text(lab, 12, 0, 15, nx.boss ? '#c0392b' : '#8a6400', { title: true, maxW: nw - 40 });
    ctx.restore();
  }
  // score
  const sc = fmtNum(score), scw = Math.max(120, measure(sc, 28, true) + 66);
  pill(L.scoreRight - scw, L.scoreY, scw, 44); icon('star', L.scoreRight - scw + 26, L.scoreY + 22, 26);
  text(sc, L.scoreRight - 18, L.scoreY + 22, 28, INK, { title: true, align: 'right', maxW: scw - 60 });
  // ink + fever
  const inkF = ink / maxInkRun(), low = inkF < 0.2 && !freeInk();
  icon('drop', L.ink.x - 20, L.ink.y + 11, 26, low && Math.floor(anim * 6) % 2 ? COL.red : COL.navy);
  if (freeInk()) {
    rrect(L.ink.x, L.ink.y, L.ink.w, L.ink.h, 11); const g = ctx.createLinearGradient(L.ink.x, 0, L.ink.x + L.ink.w, 0);
    ['#ff5a5f', '#ffc83d', '#5fd068', '#4fa3ff', '#9b5de5'].forEach((c, i) => g.addColorStop((i / 4 + anim * 0.3) % 1, c));
    ctx.fillStyle = g; ctx.fill(); outline(2.5);
    text('FREE INK!', L.ink.x + L.ink.w / 2, L.ink.y + 11, 15, '#fff', { title: true, outline: INK, ow: 3 });
  } else progressBar(L.ink.x, L.ink.y, L.ink.w, L.ink.h, inkF, low ? COL.red : '#3f51b5');
  icon('party', L.fever.x - 20, L.fever.y + 6, 20);
  progressBar(L.fever.x, L.fever.y, L.fever.w, L.fever.h, feverT > 0 ? feverT / 8 : fever / 100, feverT > 0 ? 'hsl(' + (anim * 400 % 360) + ',80%,60%)' : COL.pink, { lw: 2 });
  // centre stack below the bars: boss bar -> combo -> power timers -> mission toasts
  let sy = L.stackY;
  const boss = enemies.find(e => e.type === 'boss');
  if (boss) {
    const bw = Math.min(440, L.stackW);
    text(boss.name, vw / 2, sy + 10, 18, '#c0392b', { title: true, outline: '#fffef8', ow: 5 });
    progressBar(vw / 2 - bw / 2, sy + 22, bw, 14, boss.hp / boss.maxhp, COL.red);
    sy += 46;
  }
  if (combo >= 2) {
    const m = comboMult(), pop = 1 + Math.max(0, comboT - 1.9) * 1.2;
    ctx.save(); ctx.globalAlpha = clamp(comboT * 1.5, 0, 1); ctx.translate(vw / 2, sy + 15); ctx.scale(pop, pop);
    text('COMBO ' + combo + (m > 1 ? '  x' + m : ''), 0, 0, 24, m > 1 ? '#e8590c' : INK, { title: true, outline: '#fffef8', ow: 6 });
    ctx.restore();
  }
  sy += 32;
  const pw = [];
  if (feverT > 0) pw.push(['FEVER', feverT, COL.pink]); if (rainbowT > 0) pw.push(['RAINBOW', rainbowT, COL.purple]);
  if (fatT > 0) pw.push(['FAT', fatT, INK]); if (freezeT > 0) pw.push(['FREEZE', freezeT, '#35b8d6']);
  if (pw.length) {
    const ws = pw.map(p => measure(p[0] + ' ' + Math.ceil(p[1]), 15, true) + 22), tot = ws.reduce((a, b) => a + b, 0) + (pw.length - 1) * 8;
    let x = vw / 2 - tot / 2;
    pw.forEach((p, i) => { rrect(x, sy, ws[i], 26, 13); ctx.fillStyle = p[2]; ctx.fill(); outline(2); text(p[0] + ' ' + Math.ceil(p[1]), x + ws[i] / 2, sy + 13, 15, '#fff', { title: true, outline: INK, ow: 3 }); x += ws[i] + 8; });
    sy += 34;
  }
  L.toastY = sy + 4;
  // owned power cards (bottom-left)
  const ids = Object.keys(cards), cs = portrait ? 34 : 36, maxN = Math.floor((vw - 2 * M - 70) / (cs + 6));
  ids.slice(0, maxN).forEach((id, i) => {
    const cx = M + cs / 2 + i * (cs + 6), cy = vh - M - cs / 2, Cd = CARDS[id];
    ctx.beginPath(); ctx.arc(cx, cy, cs / 2, 0, TAU); ctx.fillStyle = Cd.color; ctx.fill(); outline(2.5);
    icon(Cd.icon, cx, cy, cs * 0.58, '#fff');
    if (cards[id] > 1) { ctx.beginPath(); ctx.arc(cx + cs * 0.36, cy - cs * 0.36, 9, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); outline(2); text(String(cards[id]), cx + cs * 0.36, cy - cs * 0.36, 13, INK, { title: true }); }
  });
  // pause
  if (!cardPick) iconButton('pause', vw - M - 23, vh - M - 23, 46, 'pause', { color: COL.white }, () => { paused = true; stroke = null; SDK.gameplayStop(); });
  // mission toasts
  toasts.slice(0, 2).forEach((t, i) => {
    const k = easeOutBack((t.max - t.life) / 0.4), a = clamp(t.life * 2, 0, 1), tw = Math.min(520, vw - 2 * M), y = L.toastY + i * 52;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(vw / 2, y + 22); ctx.scale(k, k);
    rrect(-tw / 2, -22, tw, 44, 14); ctx.fillStyle = '#fff4c9'; ctx.fill(); outline(2.5, '#c99a00');
    icon('check', -tw / 2 + 26, 0, 24, COL.green);
    text('MISSION: ' + t.t, -tw / 2 + 48, 0, 19, INK, { align: 'left', maxW: tw - 150 });
    icon('coin', tw / 2 - 64, 0, 22); text('+' + t.reward, tw / 2 - 48, 0, 20, '#a07400', { align: 'left', title: true });
    ctx.restore();
  });
}
function drawBanner() {
  if (!banner || cardPick) return;
  const k = 1 - banner.life / banner.max, a = clamp(Math.min(banner.life * 3, k * 8), 0, 1), s = easeOutBack(k / 0.2);
  const y = portrait ? vh * 0.36 : vh * 0.34, size = Math.min(banner.boss ? 50 : 58, vw * 0.1);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(vw / 2, y); ctx.scale(s, s);
  const col = banner.fever ? 'hsl(' + (anim * 300 % 360) + ',80%,55%)' : banner.boss ? '#c0392b' : INK;
  text(banner.t, 0, 0, size, col, { title: true, outline: '#fffef8', ow: 9, maxW: vw - 2 * M });
  if (banner.s) text(banner.s, 0, size * 0.85, 24, banner.boss ? INK : '#c0392b', { outline: '#fffef8', ow: 6, maxW: vw - 2 * M });
  ctx.restore();
}
const HINTS = [[0, 7, 'Swipe THROUGH monsters to slash them!'], [7, 15, 'Draw a CIRCLE around a group to LASSO!'], [15, 23, 'Scribble a ZIGZAG for LIGHTNING!'],
  [23, 31, 'Quick TAP to drop an INK BOMB!'], [31, 40, 'Draw a SPIRAL for a TORNADO!'], [40, 49, 'Draw a TRIANGLE for a SHIELD!']];
function drawHint() {
  if (typeof drawTutorial === 'function') return drawTutorial(); // interactive tutorial (tutorial.js)
  if (!tutorial || cardPick || paused) return;
  const h = HINTS.find(([a, b]) => runTime >= a && runTime < b); if (!h) return;
  const k = clamp(Math.min(runTime - h[0], h[1] - runTime) * 3, 0, 1), w = Math.min(560, vw - 2 * M - 120), y = vh - M - (portrait ? 110 : 84);
  ctx.save(); ctx.globalAlpha = k;
  rrect(vw / 2 - w / 2, y - 22, w, 44, 22); ctx.fillStyle = '#fff4c9'; ctx.fill(); outline(2.5, '#c99a00');
  icon('pencil', vw / 2 - w / 2 + 28, y, 24); text(h[2], vw / 2 + 12, y, 21, INK, { maxW: w - 80 });
  ctx.restore();
}

/* ================= Menu ================= */
function drawTitle(cx, cy, size, lines) {
  const cols = ['#3d5afe', '#e8590c', '#2f9e44', '#9b5de5', '#138d90', '#e84a5f', '#f08c00'];
  let ci = 0;
  lines.forEach((ln, li) => {
    const y = cy + li * size * 0.95; ctx.font = font(size, true);
    const ws = [...ln].map(c => ctx.measureText(c).width), tw = ws.reduce((a, b) => a + b, 0); let x = cx - tw / 2;
    [...ln].forEach((c, i) => {
      if (c !== ' ') {
        const yy = y + Math.sin(anim * 2.5 + ci * 0.6) * 3, rot = Math.sin(ci * 1.7) * 0.06;
        ctx.save(); ctx.translate(x + ws[i] / 2, yy); ctx.rotate(rot);
        text(c, 0, 0, size, cols[ci % cols.length], { title: true, outline: INK, ow: size * 0.13, shadow: 'rgba(43,43,58,0.25)' });
        ctx.restore(); ci++;
      }
      x += ws[i];
    });
  });
}
/** Hero with 3 monsters orbiting on a flat ellipse, back ones drawn first */
function menuHero(cx, cy, s, rx) {
  const ry = rx * 0.28, mons = [0, 1, 2].map(i => {
    const a = anim * 0.6 + i * TAU / 3;
    return { a, e: { type: ['blob', 'speedy', 'splitter'][i], x: cx + Math.cos(a) * rx, y: cy + 14 * s + Math.sin(a) * ry, r: [15, 11, 16][i] * s, color: ['#9b5de5', '#ff5a5f', '#43c465'][i], seed: i * 3, flash: 0, hp: 1, hat: save.hat } };
  });
  mons.filter(m => Math.sin(m.a) < 0).forEach(m => drawMonster(m.e, cx, cy, anim));
  drawHero(cx, cy, anim, { scale: s, look: { x: Math.cos(anim), y: 0.5 }, skin: save.avatar });
  mons.filter(m => Math.sin(m.a) >= 0).forEach(m => drawMonster(m.e, cx, cy, anim));
}
function soundButtons(rightX, cy, appear = 0) { // used on the pause card
  iconButton('music', rightX - 26, cy, 46, save.music ? 'music' : 'musicOff', { color: COL.white, appear }, toggleMusic);
  iconButton('sfx', rightX - 84, cy, 46, save.sfx ? 'sound' : 'mute', { color: COL.white, appear }, toggleSfx);
}
const toggleMusic = () => { save.music = !save.music; Sound.musicOn = save.music; Sound.applyVolume(); persist(); };
const toggleSfx = () => { save.sfx = !save.sfx; Sound.sfxOn = save.sfx; Sound.applyVolume(); persist(); };
/** compact pill with icon + number, returns width */
/** Ink Rank pill: number in a star + a thin progress bar */
function rankPill(x, cy) {
  const w = 118; pill(x, cy - 17, w, 34);
  ctx.save(); ctx.translate(x + 19, cy); starPath(5, 13, 6); ctx.fillStyle = COL.purple; ctx.fill(); outline(2); ctx.restore();
  text(String(save.rank), x + 19, cy + 1, 12, '#fff', { title: true });
  text('RANK', x + 36, cy - 6, 12, COL.text2, { align: 'left', title: true });
  progressBar(x + 36, cy + 3, w - 50, 8, save.rxp / rankNeed(save.rank), COL.purple, { lw: 1.6 });
  return w;
}
function statPill(x, cy, ic, str) {
  const w = measure(str, 19) + 50; pill(x, cy - 17, w, 34); icon(ic, x + 19, cy, 20); text(str, x + 34, cy, 19, INK, { align: 'left' }); return w;
}
/** round sticker button with a small label underneath */
function roundAction(id, cx, cy, d, ic, color, label, action, appear, badge) {
  iconButton(id, cx, cy, d, ic, { color, appear, iconColor: color === COL.white ? undefined : '#fff' }, action);
  const k = appearK(appear); if (k <= 0.01) return;
  ctx.save(); ctx.globalAlpha = clamp(k, 0, 1);
  text(label, cx, cy + d / 2 + 20, 16, INK, { title: true });
  ctx.restore();
  if (badge && k >= 1) { ctx.beginPath(); ctx.arc(cx + d * 0.36, cy - d * 0.36, 11, 0, TAU); ctx.fillStyle = COL.red; ctx.fill(); outline(2); text(String(badge), cx + d * 0.36, cy - d * 0.36, 13, '#fff', { title: true }); }
}
let menuModal = null, menuModalT = 0;
const openMissions = () => { menuModal = 'missions'; menuModalT = anim; };
const openSettings = () => { menuModal = 'settings'; menuModalT = anim; };
function drawMenu() {
  // top bar: currencies left, settings right
  if (worldIdx) setWorld(0); // the menu is always the home notebook
  const topY = M + 20;
  const cw = statPill(M, topY, 'coin', fmtNum(save.coins));
  const tw2 = statPill(M + cw + 8, topY, 'trophy', fmtNum(save.best));
  rankPill(M + cw + tw2 + 16, topY);
  iconButton('settings', vw - M - 22, topY, 44, 'gear', { color: COL.white, appear: 0.05 }, openSettings);
  // SDK.navAd() is the GameDistribution pre-roll / mid-roll; on CrazyGames it does nothing
  const play = () => SDK.navAd().then(() => startRun()), shop = () => goto('shop'), how = () => goto('moves');
  const done = save.missions.filter(m => m.done).length;
  // one clear column: title -> hero -> PLAY -> three small round actions
  const ts = portrait ? Math.min(62, vw * 0.12) : Math.min(66, vw * 0.068, vh * 0.125);
  const titleY = portrait ? vh * 0.19 : vh * 0.2;
  drawTitle(vw / 2, titleY, ts, portrait ? ['SCRIBBLE', 'SLASH!'] : ['SCRIBBLE SLASH']);
  const heroY = portrait ? vh * 0.43 : vh * 0.455, heroS = portrait ? clamp(vh / 640, 1.4, 1.75) : 1.35;
  menuHero(vw / 2, heroY, heroS, portrait ? Math.min(150, vw / 2 - M - 40) : Math.min(150, vw * 0.14));
  const pw = portrait ? 230 : 210, ph = portrait ? 66 : 60, py = portrait ? vh * 0.575 : vh * 0.6;
  button('play', vw / 2 - pw / 2, py, pw, ph, { color: COL.yellow, label: 'PLAY', title: true, size: 32, icon: 'play', iconSize: 28, appear: 0.12 }, play);
  // side modes: Daily Challenge (left) and checkpoint start (right); stacked under PLAY in portrait
  const modes = [];
  if (save.tut) modes.push('daily');
  if (save.ckpt) modes.push('ckpt');
  let extraH = 0;
  if (modes.length) {
    const bw = portrait ? Math.min(205, (Math.min(440, vw - 2 * M) - 12) / 2) : 176, bh = portrait ? 54 : 50;
    const slots = portrait
      ? (modes.length === 1 ? [vw / 2 - bw / 2] : [vw / 2 - bw - 6, vw / 2 + 6])
      : modes.map(m => m === 'daily' ? vw / 2 - pw / 2 - 16 - bw : vw / 2 + pw / 2 + 16);
    const by = portrait ? py + ph + 16 : py + (ph - bh) / 2;
    modes.forEach((m, i) => {
      const bx = slots[i];
      if (m === 'daily') {
        const mod = todayMod(), fresh = !dailyDone();
        button('daily', bx, by, bw, bh, { color: COL.purple, label: 'DAILY  x2', icon: 'star', iconColor: '#fff', textColor: '#fff', title: true, size: 18, appear: 0.16 }, () => SDK.navAd().then(startDaily));
        text(mod.name, bx + bw / 2, by + bh + 16, 15, '#6a3fb0', { title: true, maxW: bw });
        if (fresh && appearK(0.16) >= 1) { ctx.beginPath(); ctx.arc(bx + bw - 6, by + 4, 11, 0, TAU); ctx.fillStyle = COL.red; ctx.fill(); outline(2); text('!', bx + bw - 6, by + 4, 15, '#fff', { title: true }); }
      } else {
        const cost = ckptCost();
        button('ckpt', bx, by, bw, bh, { color: COL.teal, label: 'STAGE ' + ckptStage(), icon: 'play', iconColor: '#fff', textColor: '#fff', title: true, size: 18, appear: 0.18 }, () => SDK.navAd().then(startCheckpoint));
        text(cost ? cost + ' coins' : 'FREE start', bx + bw / 2, by + bh + 16, 15, '#138d90', { title: true, maxW: bw });
      }
    });
    if (portrait) extraH = bh + 40;
  }
  const d = portrait ? 62 : 56, gap = portrait ? 118 : 108;
  const rowY = portrait ? py + ph + extraH + Math.max(40, vh * 0.06) + d / 2 : vh - M - 58 - d / 2 + 6;
  roundAction('shop', vw / 2 - gap, rowY, d, 'shop', COL.pink, 'SHOP', shop, 0.2);
  roundAction('missions', vw / 2, rowY, d, 'target', COL.white, 'MISSIONS', openMissions, 0.25, done);
  roundAction('how', vw / 2 + gap, rowY, d, 'book', COL.blue, 'HOW TO', how, 0.3);
  if (!menuModal && dailyAvailable() && screenT > 0.5) { menuModal = 'daily'; menuModalT = anim; }
  if (menuModal === 'missions') drawMissionsModal();
  if (menuModal === 'settings') drawSettingsModal();
  if (menuModal === 'daily') drawDailyModal();
}
function drawDailyModal() {
  UI.hits = [];
  ctx.fillStyle = 'rgba(35,30,45,0.55)'; ctx.fillRect(0, 0, vw, vh);
  const w = Math.min(560, vw - 2 * M), h = portrait ? 380 : 302, x = vw / 2 - w / 2, y = vh / 2 - h / 2, k = easeOutBack((anim - menuModalT) / 0.3);
  const today = dailyStreakNext();
  ctx.save(); ctx.translate(vw / 2, vh / 2); ctx.scale(k, k); ctx.translate(-vw / 2, -vh / 2);
  paperCard(x, y, w, h, {});
  text('DAILY REWARD', vw / 2, y + 46, 34, INK, { title: true });
  text('Come back every day for bigger rewards!', vw / 2, y + 82, 18, COL.text2, { maxW: w - 40 });
  // 7 day tiles: 7 in a row (landscape) or 4 + 3 (portrait)
  const cols = portrait ? 4 : 7, rows = portrait ? 2 : 1, gy = y + 104, gh = portrait ? 180 : 110;
  const cells = gridRects(x + 20, gy, w - 40, gh, cols, rows, 8, 10);
  DAILY.forEach((c, i) => {
    let r = cells[i]; if (portrait && i >= 4) r = R(r.x + (r.w + 8) / 2, r.y, r.w, r.h); // centre the 3 tiles of row 2
    const d = i + 1, past = d < today, now = d === today;
    rrect(r.x, r.y, r.w, r.h, 12); ctx.fillStyle = now ? '#fff4c9' : past ? '#eaf8ec' : '#fbf6e9'; ctx.fill(); outline(now ? 2.8 : 2, now ? '#c99a00' : past ? COL.green : '#d8cfb8');
    text('DAY ' + d, r.x + r.w / 2, r.y + 16, 13, COL.text2, { title: true });
    if (past) icon('check', r.x + r.w / 2, r.y + r.h / 2 + 2, 26, COL.green);
    else icon(d === 7 ? 'trophy' : 'coin', r.x + r.w / 2, r.y + r.h / 2 + 2, d === 7 ? 28 : 24);
    text(String(c), r.x + r.w / 2, r.y + r.h - 16, 16, now ? '#a07400' : INK, { title: true });
  });
  ctx.restore();
  if (k >= 0.99) button('claim', vw / 2 - 110, y + h - 72, 220, 50, { color: COL.green, label: 'CLAIM ' + DAILY[today - 1], icon: 'coin', title: true, size: 20 }, () => {
    const c = claimDaily(); showNotice('+' + c + ' coins!  Come back tomorrow for +' + DAILY[save.streak % 7]); menuModal = null;
  });
}
function toggleSwitch(x, y, on) {
  rrect(x, y, 60, 32, 16); ctx.fillStyle = on ? COL.green : '#ddd6c8'; ctx.fill(); outline(2.2);
  const kx = on ? x + 44 : x + 16; ctx.beginPath(); ctx.arc(kx, y + 16, 11, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); outline(2);
}
function drawSettingsModal() {
  UI.hits = [];
  ctx.fillStyle = 'rgba(35,30,45,0.5)'; ctx.fillRect(0, 0, vw, vh);
  UI.add('modalBg', 0, 0, vw, vh, () => { menuModal = null; }, 'click');
  const w = Math.min(380, vw - 2 * M), h = Sound.platformMuted ? 266 : 238, x = vw / 2 - w / 2, y = vh / 2 - h / 2, k = easeOutBack((anim - menuModalT) / 0.3);
  UI.add('modalCard', x, y, w, h, () => {}, 'none');
  ctx.save(); ctx.translate(vw / 2, vh / 2); ctx.scale(k, k); ctx.translate(-vw / 2, -vh / 2);
  paperCard(x, y, w, h, { tape: false });
  text('SETTINGS', vw / 2, y + 44, 32, INK, { title: true });
  if (Sound.platformMuted) text('Audio is muted by CrazyGames', vw / 2, y + h - 22, 15, COL.text2);
  const rows = [['sound', 'Sound effects', save.sfx, toggleSfx], ['music', 'Music', save.music, toggleMusic]];
  rows.forEach(([ic, label, on, fn], i) => {
    const ry = y + 86 + i * 70, r = R(x + 20, ry, w - 40, 58);
    rrect(r.x, r.y, r.w, r.h, 14); ctx.fillStyle = '#fbf6e9'; ctx.fill(); outline(2, '#d8cfb8');
    icon(ic, r.x + 30, r.y + 29, 24); text(label, r.x + 56, r.y + 29, 21, INK, { align: 'left' });
    toggleSwitch(r.x + r.w - 76, r.y + 13, on);
    if (k >= 0.99) UI.add('set_' + ic, r.x, r.y, r.w, r.h, fn, 'click');
  });
  ctx.restore();
  if (k >= 0.99) iconButton('closeS', x + w - 10, y + 10, 40, 'close', { color: COL.white }, () => { menuModal = null; });
}
function drawMissionsModal() {
  UI.hits = []; // block the menu behind
  ctx.fillStyle = 'rgba(35,30,45,0.55)'; ctx.fillRect(0, 0, vw, vh);
  UI.add('modalBg', 0, 0, vw, vh, () => { menuModal = null; }, 'click');
  const w = Math.min(580, vw - 2 * M), h = Math.min(440, vh - 2 * M), x = vw / 2 - w / 2, y = vh / 2 - h / 2, k = easeOutBack((anim - menuModalT) / 0.3);
  UI.add('modalCard', x, y, w, h, () => {}, 'none');
  ctx.save(); ctx.translate(vw / 2, vh / 2); ctx.scale(k, k); ctx.translate(-vw / 2, -vh / 2);
  paperCard(x, y, w, h, { lined: true, lineStart: 110 });
  icon('target', vw / 2 - measure('MISSIONS', 40, true) / 2 - 26, y + 50, 32);
  text('MISSIONS', vw / 2 + 18, y + 50, 40, INK, { title: true });
  text('Finish missions during your runs to earn coins!', vw / 2, y + 88, 19, COL.text2, { maxW: w - 40 });
  const rows = colRects(x + 22, y + 116, w - 44, h - 116 - 60, 3, 12);
  save.missions.forEach((m, i) => {
    const d = mdef(m.id); if (!d) return; const r = rows[i], g = mGoal(m), cy = r.y + r.h / 2;
    rrect(r.x, r.y, r.w, r.h, 14); ctx.fillStyle = m.done ? '#eaf8ec' : '#fbf6e9'; ctx.fill(); outline(2, m.done ? COL.green : '#d8cfb8');
    ctx.beginPath(); ctx.arc(r.x + 30, cy, 16, 0, TAU); ctx.fillStyle = m.done ? COL.green : '#fff'; ctx.fill(); outline(2.2);
    if (m.done) icon('check', r.x + 30, cy, 20, '#fff');
    const rw = 84, tx = r.x + 58, tw = r.w - 58 - rw - 14;
    text(d.text(g), tx, cy - 12, 21, INK, { align: 'left', maxW: tw });
    progressBar(tx, cy + 8, tw - 64, 12, m.prog / g, m.done ? COL.green : COL.yellow, { lw: 2 });
    text(Math.floor(m.prog) + ' / ' + g, tx + tw, cy + 14, 16, COL.text2, { align: 'right' });
    pill(r.x + r.w - rw - 6, cy - 18, rw, 36, '#fff4c9'); icon('coin', r.x + r.w - rw + 16, cy, 22); text(String(d.reward), r.x + r.w - rw + 32, cy, 20, '#a07400', { align: 'left', title: true });
  });
  text('Mission level ' + (save.mtier + 1) + '  •  goals grow as you complete them', vw / 2, y + h - 30, 17, COL.text2, { maxW: w - 40 });
  ctx.restore();
  if (k >= 0.99) iconButton('closeM', x + w - 10, y + 10, 40, 'close', { color: COL.white }, () => { menuModal = null; });
}

/* ================= Shop ================= */
let shopTab = 'upgrades', previewParts = {}, lastPreviewT = 0;
const SHOP_TABS = [['upgrades', 'UPGRADES', 'star', COL.green], ['pens', 'PENS', 'pencil', COL.blue], ['avatars', 'AVATARS', 'bottle', COL.purple], ['trails', 'TRAILS', 'sparkle', COL.pink], ['hats', 'MONSTERS', 'blobface', COL.orange]];
const SHOP_CATS = { pens: [PENS, 'pen'], avatars: [AVATARS, 'avatar'], trails: [TRAILS, 'trail'], hats: [HATS, 'hat'] };
function shopBuy(cat, key, cost, fx, fy) {
  const eq = SHOP_CATS[cat][1];
  if (save[cat].includes(key)) { save[eq] = key; persist(); sparkleBurst(fx, fy, 8); return; }
  if (save.coins < cost) { Sound.play('clank'); return; }
  save.coins -= cost; save[cat].push(key); save[eq] = key; persist(); Sound.play('coin');
  confettiBurst(fx, fy, 36); sparkleBurst(fx, fy, 12);
}
function drawShop() {
  header('SHOP', () => goto('menu'), true);
  const tabsY = M + 62, tabH = portrait ? 58 : 44;
  const rs = rowRects(M, tabsY, vw - 2 * M, tabH, SHOP_TABS.length, portrait ? 8 : 12);
  let activeCol = COL.green;
  SHOP_TABS.forEach(([id, label, ic, col], i) => {
    const on = shopTab === id, r = rs[i]; if (on) activeCol = col;
    button('tab_' + id, r.x, r.y, r.w, r.h, { color: on ? col : COL.white, label, icon: ic, iconColor: on && ic === 'sparkle' ? '#fff' : undefined, title: true, size: portrait ? 14 : 16, stack: portrait, iconSize: portrait ? 24 : 20, textColor: INK }, () => { shopTab = id; });
    if (on) { ctx.beginPath(); ctx.moveTo(r.x + r.w / 2 - 10, r.y + r.h + 10); ctx.lineTo(r.x + r.w / 2 + 10, r.y + r.h + 10); ctx.lineTo(r.x + r.w / 2, r.y + r.h + 19); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); outline(2); }
  });
  const cy0 = tabsY + tabH + 22, card = R(M, cy0, vw - 2 * M, vh - M - cy0);
  const tabName = SHOP_TABS.find(t => t[0] === shopTab)[1];
  paperCard(card.x, card.y, card.w, card.h, { band: alpha(activeCol, 0.28), bandH: 46, tape: false });
  const blurb = { upgrades: 'Permanent boosts for every run', pens: 'Change how your ink looks', avatars: 'Dress up your ink bottle', trails: 'Particles that follow your pen', hats: 'Hats for the monsters (they still look like themselves!)' }[shopTab];
  text(tabName, card.x + 22, card.y + 23, 22, INK, { title: true, align: 'left' });
  if (!portrait) text(blurb, card.x + card.w - 22, card.y + 23, 17, COL.text2, { align: 'right', maxW: card.w - 60 - measure(tabName, 22, true) });
  const inner = R(card.x + 14, card.y + 60, card.w - 28, card.h - 74);
  if (shopTab === 'upgrades') return drawUpgrades(inner);
  const [defs] = SHOP_CATS[shopTab], keys = Object.keys(defs), cols = portrait ? 2 : 4, rows = Math.ceil(keys.length / cols);
  const cells = gridRects(inner.x, inner.y, inner.w, inner.h, cols, rows, 12, 12);
  const dt = clamp(anim - lastPreviewT, 0, 0.05); lastPreviewT = anim;
  keys.forEach((k, i) => shopTile(shopTab, k, defs[k], cells[i], i, dt));
}
function drawUpgrades(inner) {
  const cw = Math.min(inner.w, 780), rows = colRects(inner.x + (inner.w - cw) / 2, inner.y, cw, Math.min(inner.h, 3 * 96 + 24), 3, 12);
  ['pot', 'refill', 'heart'].forEach((k, i) => {
    const U = UPG[k], lv = save[k], maxed = lv >= U.max, cost = U.cost(lv), r = rows[i], cy = r.y + r.h / 2;
    rrect(r.x, r.y, r.w, r.h, 14); ctx.fillStyle = '#fbf6e9'; ctx.fill(); outline(2, '#d8cfb8');
    ctx.beginPath(); ctx.arc(r.x + 38, cy, 25, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); outline(2.2); icon(U.icon, r.x + 38, cy, 30);
    const bw = Math.min(124, r.w * 0.28), bx = r.x + r.w - bw - 14, pipW = U.max * 18, px = bx - pipW - 18;
    const tx = r.x + 76, tw = (portrait ? bx : px) - tx - 12;
    text(U.name, tx, cy - 13, 23, INK, { align: 'left', title: true, maxW: tw });
    text(U.desc, tx, cy + 13, 18, COL.text2, { align: 'left', maxW: tw });
    const pX = portrait ? tx + measure(U.name, 23, true) + 14 : px, pY = portrait ? cy - 18 : cy - 5;
    if (!portrait || pX + pipW < bx - 8) for (let p = 0; p < U.max; p++) { rrect(pX + p * 18, pY, 14, 10, 3); ctx.fillStyle = p < lv ? COL.green : '#ece6d8'; ctx.fill(); outline(1.6); }
    const can = save.coins >= cost;
    button('up_' + k, bx, cy - 20, bw, 40, maxed ? { color: COL.gray, label: 'MAX', title: true, size: 17, disabled: true }
      : { color: can ? COL.green : COL.gray, label: String(cost), icon: 'coin', size: 18, title: true, clickable: true, disabled: !can },
      maxed ? null : () => {
        if (save.coins < cost) { Sound.play('clank'); return; }
        save.coins -= cost; save[k]++; persist(); Sound.play('coin'); confettiBurst(bx + bw / 2, cy, 24);
      });
  });
}
function shopTile(cat, key, item, c, i, dt) {
  const eqKey = SHOP_CATS[cat][1], owned = save[cat].includes(key), eq = save[eqKey] === key;
  rrect(c.x, c.y, c.w, c.h, 14); ctx.fillStyle = eq ? '#fff4c9' : '#fbf6e9'; ctx.fill(); outline(eq ? 2.5 : 2, eq ? '#c99a00' : '#d8cfb8');
  const bh = Math.min(32, c.h * 0.22), b = R(c.x + 12, c.y + c.h - bh - 14, c.w - 24, bh), nameY = b.y - 14;
  const pv = R(c.x + 8, c.y + 8, c.w - 16, nameY - 14 - (c.y + 8)), pcx = pv.x + pv.w / 2, pcy = pv.y + pv.h / 2;
  ctx.save(); rrect(c.x + 2, c.y + 2, c.w - 4, nameY - 10 - c.y, 12); ctx.clip();
  if (cat === 'pens') {
    const amp = Math.min(14, pv.h * 0.28), pts = Array.from({ length: 30 }, (_, j) => ({ x: pv.x + 14 + j * (pv.w - 28) / 29, y: pcy + Math.sin(j * 0.45 + anim * 3) * amp }));
    drawInk(pts, 7, key, anim);
  } else if (cat === 'avatars') {
    const sc = clamp(Math.min(pv.h / 80, pv.w / 70), 0.5, 1.5); drawHero(pcx, pcy + (AVATARS[key].acc === 'crown' || AVATARS[key].acc === 'antenna' ? 9 : 2) * sc, anim + i, { skin: key, scale: sc, look: { x: Math.sin(anim + i), y: 0.6 } });
  } else if (cat === 'hats') {
    const r = clamp(Math.min(pv.h * 0.3, pv.w * 0.22), 12, 34), e = { type: 'blob', x: pcx, y: pcy + r * 0.35, r, color: ['#9b5de5', '#ff5a5f', '#43c465', '#ff9f1c', '#4fa3ff', '#6c8aa3'][i % 6], seed: i, flash: 0, hp: 1, hat: key };
    drawMonster(e, pcx, pcy + 200, anim);
  } else if (cat === 'trails') {
    const P = tt => ({ x: pcx + Math.sin(tt * 1.7 + i) * pv.w * 0.36, y: pcy + Math.sin(tt * 3.4 + i) * pv.h * 0.26 });
    const path = Array.from({ length: 14 }, (_, j) => P(anim - j * 0.03)).reverse();
    drawInk(path, 5, save.pen, anim);
    const arr = previewParts[key] || (previewParts[key] = []);
    const head = P(anim); if (key !== 'none' && Math.random() < 0.6) { const tp = trailParticle(key, head.x, head.y); if (tp) arr.push(tp); }
    previewParts[key] = stepParts(arr, dt); previewParts[key].forEach(drawPart);
  }
  ctx.restore();
  text(item.name, c.x + c.w / 2, nameY, 17, INK, { title: true, maxW: c.w - 16 });
  const fx = c.x + c.w / 2, fy = c.y + c.h / 2;
  if (eq) button(cat + '_' + key, b.x, b.y, b.w, b.h, { color: COL.yellow, label: 'EQUIPPED', size: 14, title: true }, () => {});
  else if (owned) button(cat + '_' + key, b.x, b.y, b.w, b.h, { color: COL.white, label: 'EQUIP', size: 15, title: true }, () => shopBuy(cat, key, 0, fx, fy));
  else { const can = save.coins >= item.cost; button(cat + '_' + key, b.x, b.y, b.w, b.h, { color: can ? COL.green : COL.gray, label: String(item.cost), icon: 'coin', size: 15, title: true, disabled: !can, clickable: true }, () => shopBuy(cat, key, item.cost, fx, fy)); }
}

/* ================= How to play ================= */
function drawMoveDemo(i, cx, cy, s) {
  const ph = (anim * 0.7 + i * 0.13) % 1, S = v => v * s;
  const blob = (x, y, r) => drawMonster({ type: 'blob', x, y, r, color: '#9b5de5', seed: x, flash: 0, hp: 1 }, cx, cy + 200, anim);
  const pen = (pts, c) => drawInk(pts, 6, 'classic', anim);
  if (i === 0) { blob(cx, cy, S(18)); pen([{ x: cx - S(55), y: cy + S(30) }, { x: cx - S(55) + S(110) * ph, y: cy + S(30) - S(60) * ph }]); }
  if (i === 1) { [[-22, 8], [20, -10], [6, 20]].forEach(([dx, dy]) => blob(cx + S(dx), cy + S(dy), S(12))); pen(Array.from({ length: 41 }, (_, k) => ({ x: cx + Math.cos(k / 40 * TAU * ph - 1.5) * S(48), y: cy + Math.sin(k / 40 * TAU * ph - 1.5) * S(42) }))); }
  if (i === 2) { pen([[-44, 16], [-22, -16], [0, 16], [22, -16], [44, 16]].map(([a, b]) => ({ x: cx + S(a), y: cy + S(b) }))); if (ph > 0.5) strokePoly(jagged({ x: cx + 6, y: cy - S(70) }, { x: cx, y: cy - S(6) }, 6, 8), '#ffc83d', 5); }
  if (i === 3) pen(Array.from({ length: 60 }, (_, k) => { const t = k / 59 * Math.max(0.05, ph), a = t * TAU * 2.3; return { x: cx + Math.cos(a) * S(4 + t * 44), y: cy + Math.sin(a) * S(4 + t * 38) }; }));
  if (i === 4) {
    const T = [{ x: cx, y: cy - S(40) }, { x: cx + S(44), y: cy + S(30) }, { x: cx - S(44), y: cy + S(30) }, { x: cx, y: cy - S(40) }], n = ph * 3, pts = [T[0]];
    for (let k = 1; k <= 3; k++) { if (n >= k) pts.push(T[k]); else { const f = n - (k - 1); if (f > 0) pts.push({ x: lerp(T[k - 1].x, T[k].x, f), y: lerp(T[k - 1].y, T[k].y, f) }); break; } }
    pen(pts);
  }
  if (i === 5) { ctx.beginPath(); ctx.arc(cx, cy, S(8 + ph * 44), 0, TAU); ctx.globalAlpha = 1 - ph; outline(4); ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, TAU); ctx.fillStyle = INK; ctx.fill(); }
}
function drawMoves() {
  header('HOW TO PLAY', () => goto('menu'));
  const top = M + 66, tipsH = portrait ? 150 : 56, bottom = vh - M - tipsH - 14;
  const cols = portrait ? 2 : 3, rows = portrait ? 3 : 2, cells = gridRects(M, top, vw - 2 * M, bottom - top, cols, rows, 16, 16);
  MOVES.forEach((mv, i) => {
    const c = cells[i], k = appearK(0.05 + i * 0.05); if (k <= 0.01) return;
    ctx.save(); ctx.translate(c.x + c.w / 2, c.y + c.h / 2); ctx.scale(k, k); ctx.translate(-(c.x + c.w / 2), -(c.y + c.h / 2));
    paperCard(c.x, c.y, c.w, c.h, { tape: false });
    const s = clamp(Math.min(c.w / 190, (c.h - 70) / 105), 0.55, 1.5);
    drawMoveDemo(i, c.x + c.w / 2, c.y + (c.h - 62) / 2 + 6, s);
    text(mv.name, c.x + c.w / 2, c.y + c.h - 46, 24, INK, { title: true, maxW: c.w - 20 });
    text(mv.desc, c.x + c.w / 2, c.y + c.h - 20, 18, COL.text2, { maxW: c.w - 20 });
    ctx.restore();
  });
  const tips = [['star', 'Level up to pick POWER CARDS'], ['party', 'Fill FEVER: free ink + 2x score'], ['heart', "Don't slash the flowers!"]];
  const tr = portrait ? colRects(M, vh - M - tipsH, vw - 2 * M, tipsH, 3, 8) : rowRects(M, vh - M - tipsH, vw - 2 * M, tipsH, 3, 12);
  tips.forEach(([ic, s], i) => { const r = tr[i]; pill(r.x, r.y, r.w, r.h); icon(ic, r.x + 28, r.y + r.h / 2, 24); text(s, r.x + 52 + (r.w - 68) / 2, r.y + r.h / 2, portrait ? 21 : 19, INK, { maxW: r.w - 68 }); });
}

/* ================= Power cards ================= */
function drawCardPick() {
  ctx.fillStyle = 'rgba(35,30,45,0.72)'; ctx.fillRect(0, 0, vw, vh);
  const t = cardPick.t, n = cardPick.opts.length, titleBlock = 104, rerollBlock = 76;
  let rects, gy;
  if (!portrait) {
    const cw = Math.min(250, (vw - 2 * M - 40) / 3), ch = Math.min(330, vh - 2 * M - titleBlock - rerollBlock);
    gy = (vh - (titleBlock + ch + rerollBlock)) / 2;
    rects = rowRects(vw / 2 - (cw * 3 + 40) / 2, gy + titleBlock, cw * 3 + 40, ch, 3, 20);
  } else {
    const ch = Math.min(168, (vh - 2 * M - titleBlock - rerollBlock - 28) / 3);
    gy = (vh - (titleBlock + ch * 3 + 28 + rerollBlock)) / 2;
    rects = colRects(M, gy + titleBlock, vw - 2 * M, ch * 3 + 28, 3, 14);
  }
  const tk = easeOutBack(t / 0.3);
  ctx.save(); ctx.translate(vw / 2, gy + 34); ctx.scale(tk, tk);
  text('LEVEL ' + level + '!', 0, 0, portrait ? 50 : 54, COL.yellow, { title: true, outline: INK, ow: 8 });
  text('Choose a power', 0, 46, 22, '#fff');
  ctx.restore();
  cardPick.opts.forEach((id, i) => {
    const r = rects[i], k = easeOutBack((t - 0.12 - i * 0.08) / 0.4); if (k <= 0.01) return;
    const hover = !UI.touch && UI.hoverId === 'card' + i, lift = hover ? -8 : 0;
    ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2 + (1 - k) * 60 + lift); ctx.scale(k, k); ctx.translate(-(r.x + r.w / 2), -(r.y + r.h / 2));
    drawPowerCard(id, r, hover);
    ctx.restore();
    if (t > 0.35) UI.add('card' + i, r.x, r.y, r.w, r.h, () => takeCard(id), 'card');
  });
  if (!cardPick.rerolled && t > 0.5) {
    const last = rects[n - 1], by = last.y + last.h + 20, ads = SDK.canRewarded();
    const bw = ads ? Math.min(180, (vw - 2 * M - 12) / 2) : Math.min(200, vw - 2 * M), tot = ads ? bw * 2 + 12 : bw, bx = vw / 2 - tot / 2;
    const reroll = () => { openCards(); cardPick.rerolled = true; cardPick.t = 0.2; sparkleBurst(vw / 2, vh / 2, 16); };
    if (ads) button('reroll', bx, by, bw, 44, { color: COL.green, label: 'Reroll', icon: 'film', iconColor: '#fff', size: 18, title: true }, () => {
      SDK.ad('rewarded').then(ok => { if (ok && cardPick) reroll(); });
    });
    const can = save.coins >= REROLL_COST;
    button('rerollCoins', ads ? bx + bw + 12 : bx, by, bw, 44, { color: can ? COL.yellow : COL.gray, label: 'Reroll ' + REROLL_COST, icon: 'coin', size: 17, title: true, disabled: !can, clickable: true }, () => {
      if (!can) { Sound.play('clank'); showNotice('You need ' + REROLL_COST + ' coins to reroll'); return; }
      save.coins -= REROLL_COST; persist(); Sound.play('coin'); reroll();
    });
  }
}
function drawPowerCard(id, r, hover) {
  const Cd = CARDS[id] || { name: 'Bonus', icon: 'star', max: 1, color: COL.gold, d: () => '+500 score' };
  const lv = C(id);
  if (hover) { ctx.save(); ctx.shadowColor = alpha('#ffc83d', 0.9); ctx.shadowBlur = 24; rrect(r.x, r.y, r.w, r.h, 18); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); }
  if (!portrait) {
    paperCard(r.x, r.y, r.w, r.h, { band: Cd.color, bandH: r.h * 0.34, tape: false, r: 18 });
    const icy = r.y + r.h * 0.34;
    ctx.beginPath(); ctx.arc(r.x + r.w / 2, icy, 38, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); outline(3);
    icon(Cd.icon, r.x + r.w / 2, icy, 46, Cd.icon === 'vortex' || Cd.icon === 'snow' ? Cd.color : undefined);
    text(lv === 0 ? 'NEW!' : 'LEVEL ' + (lv + 1), r.x + r.w / 2, r.y + 26, 18, '#fff', { title: true, outline: INK, ow: 4 });
    text(Cd.name, r.x + r.w / 2, icy + 62, 26, INK, { title: true, maxW: r.w - 24 });
    pips(r.x + r.w / 2, icy + 92, Cd.max, lv, Cd.color);
    paragraph(Cd.d(lv + 1), r.x + r.w / 2, (icy + 110 + r.y + r.h - 14) / 2, 20, COL.text2, r.w - 32, 24, 3);
  } else {
    paperCard(r.x, r.y, r.w, r.h, { tape: false, r: 18 });
    ctx.save(); rrect(r.x, r.y, r.w, r.h, 18); ctx.clip(); ctx.fillStyle = Cd.color; ctx.fillRect(r.x, r.y, 108, r.h); ctx.restore(); rrect(r.x, r.y, r.w, r.h, 18); outline(2.5);
    ctx.beginPath(); ctx.arc(r.x + 54, r.y + r.h / 2, 36, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); outline(3);
    icon(Cd.icon, r.x + 54, r.y + r.h / 2, 42, Cd.icon === 'vortex' || Cd.icon === 'snow' ? Cd.color : undefined);
    const tx = r.x + 126, tw = r.w - 140;
    text(Cd.name, tx, r.y + 30, 25, INK, { title: true, align: 'left', maxW: tw - 70 });
    text(lv === 0 ? 'NEW!' : 'LV ' + (lv + 1), r.x + r.w - 16, r.y + 30, 17, Cd.color, { title: true, align: 'right' });
    const lines = wrapLines(Cd.d(lv + 1), 21, tw).slice(0, 3); lines.forEach((l, i) => text(l, tx, r.y + 64 + i * 24, 21, COL.text2, { align: 'left' }));
    pipsLeft(tx, r.y + r.h - 20, Cd.max, lv, Cd.color);
  }
}
function pips(cx, cy, max, lv, color) {
  for (let i = 0; i < max; i++) {
    ctx.beginPath(); ctx.arc(cx - (max - 1) * 11 + i * 22, cy, 7.5, 0, TAU);
    ctx.fillStyle = i < lv ? color : i === lv ? (Math.floor(anim * 4) % 2 ? color : '#fff') : '#ece6d8'; ctx.fill(); outline(2);
  }
}
function pipsLeft(x, cy, max, lv, color) { pips(x + (max - 1) * 11 + 8, cy, max, lv, color); }

/* ================= Pause ================= */
function drawPause() {
  ctx.fillStyle = 'rgba(35,30,45,0.55)'; ctx.fillRect(0, 0, vw, vh);
  const w = Math.min(380, vw - 2 * M), h = 352, x = vw / 2 - w / 2, y = vh / 2 - h / 2;
  paperCard(x, y, w, h, { lined: true, lineStart: 80 });
  text('PAUSED', vw / 2, y + 50, 44, INK, { title: true });
  const bw = w - 60, bx = vw / 2 - bw / 2;
  const resume = () => { paused = false; SDK.gameplayStart(); };
  button('resume', bx, y + 96, bw, 52, { color: COL.yellow, label: 'RESUME', icon: 'play', title: true, size: 22 }, resume);
  button('restart', bx, y + 162, bw, 46, { color: COL.white, label: 'RESTART', icon: 'retry', title: true, size: 18 }, () => { paused = false; startRun(); });
  button('quit', bx, y + 222, bw, 46, { color: COL.white, label: 'END RUN', icon: 'home', title: true, size: 18 }, () => { paused = false; gameOver(); });
  soundButtons(vw / 2 + 57, y + h - 42);
}

/* ================= Game over ================= */
function statTile(r, label, value, ic) {
  rrect(r.x, r.y, r.w, r.h, 12); ctx.fillStyle = '#fbf6e9'; ctx.fill(); outline(2, '#d8cfb8');
  icon(ic, r.x + 24, r.y + r.h / 2, 22);
  text(label, r.x + 44, r.y + r.h / 2 - 10, 15, COL.text2, { align: 'left' });
  text(value, r.x + 44, r.y + r.h / 2 + 10, 21, INK, { align: 'left', title: true, maxW: r.w - 52 });
}
function missionRows(x, y, w, h) {
  const rowH = h / 3;
  save.missions.forEach((m, i) => {
    const d = mdef(m.id); if (!d) return; const g = mGoal(m), cy = y + i * rowH + rowH / 2;
    ctx.beginPath(); ctx.arc(x + 12, cy, 11, 0, TAU); ctx.fillStyle = m.done ? COL.green : '#fff'; ctx.fill(); outline(2);
    if (m.done) icon('check', x + 12, cy, 15, '#fff');
    text(d.text(g), x + 30, cy - 8, 17, m.done ? COL.text2 : INK, { align: 'left', maxW: w - 40 });
    progressBar(x + 30, cy + 7, w - 36, 8, m.prog / g, m.done ? COL.green : COL.yellow, { lw: 1.6 });
  });
}
/** cheapest thing the player doesn't own yet: shown on game over so every run moves toward something */
function nextUnlock() {
  const c = [], suffix = { pens: ' Pen', avatars: ' Bottle', trails: ' Trail', hats: '' };
  for (const [id, u] of Object.entries(UPG)) if (save[id] < u.max) c.push({ name: u.name + (save[id] ? ' Lv ' + (save[id] + 1) : ''), cost: u.cost(save[id]), tab: 'upgrades' });
  for (const [tab, [defs]] of Object.entries(SHOP_CATS)) for (const [k, d] of Object.entries(defs)) if (!save[tab].includes(k)) c.push({ name: d.name + suffix[tab], cost: d.cost, tab });
  c.sort((a, b) => a.cost - b.cost);
  return c[0] || null;
}
function drawOver() {
  ctx.fillStyle = 'rgba(35,30,45,0.4)'; ctx.fillRect(0, 0, vw, vh);
  const adOffers = [], ads = SDK.canRewarded(), cost = reviveCost();
  const freeRev = !freeRevUsed && save.runs <= FREE_REVIVE_RUNS;
  // revive ladder: free (new players) -> ad once per run / 250 coins -> 500 -> 1000, max 3 revives a run.
  // The coin revive only shows when it is affordable (no "you're too poor" button).
  if (revives < MAX_REVIVES) {
    if (freeRev) adOffers.push('reviveFree');
    else { if (ads && !adRevUsed) adOffers.push('revive'); if (spendable() >= cost) adOffers.push('reviveCoins'); }
  }
  if (!doubled && pendingCoins > 0 && ads) adOffers.push('double');
  const w = Math.min(560, vw - 2 * M), h = Math.min(adOffers.length ? 486 : 430, vh - 2 * M);
  const x = vw / 2 - w / 2, y = vh / 2 - h / 2, cx = vw / 2, k = easeOutBack(screenT / 0.4);
  ctx.save(); ctx.translate(cx, vh / 2); ctx.scale(k, k); ctx.translate(-cx, -vh / 2);
  paperCard(x, y, w, h, {});
  text('INK SPILLED!', cx, y + 50, 42, COL.red, { title: true, outline: INK, ow: 6, maxW: w - 40 });
  // score
  const shown = Math.round(score * easeOutCubic(screenT / 1.2));
  text(newBest ? 'NEW BEST SCORE!' : 'SCORE   \u2022   BEST ' + fmtNum(save.best), cx, y + 98, 15, newBest ? '#e8590c' : COL.text2, { title: true, maxW: w - 40 });
  text(fmtNum(shown), cx, y + 132, 46, INK, { title: true, maxW: w - 60 });
  // Ink Rank: the bar fills with this run's xp; rank-ups pop
  if (rankView) {
    const rv = rankView, rw = Math.min(380, w - 70), rx = cx - rw / 2, ry = y + 178, t = easeOutCubic(clamp((screenT - 0.3) / 1.2, 0, 1));
    const upd = rv.ups.length && t > 0.55, curR = upd ? rv.rank : rv.from;
    const f = rv.ups.length ? (t < 0.55 ? lerp(rv.fromX / rankNeed(rv.from), 1, t / 0.55) : lerp(0, rv.rxp / rankNeed(rv.rank), (t - 0.55) / 0.45)) : lerp(rv.fromX, rv.rxp, t) / rankNeed(rv.from);
    ctx.save(); ctx.translate(rx + 16, ry); const pp = upd ? 1 + Math.max(0, Math.sin((t - 0.55) * 18)) * 0.15 : 1; ctx.scale(pp, pp);
    starPath(5, 13, 6.2); ctx.fillStyle = COL.purple; ctx.fill(); outline(2); ctx.restore();
    text(String(curR), rx + 16, ry + 1, 11, '#fff', { title: true });
    progressBar(rx + 40, ry - 6, rw - 130, 12, f, COL.purple, { lw: 1.8 });
    text(upd ? 'RANK UP!' : '+' + rv.add + ' XP', rx + rw, ry, upd ? 17 : 16, upd ? '#9b5de5' : COL.text2, { title: true, align: 'right' });
  }
  // stats: one calm row, no boxes
  const stats = [['star', String(stage), 'Stage'], ['nib', String(level), 'Level'], ['burst', fmtNum(kills), 'Defeated'], ['retry', fmtTime(runTime), 'Time']];
  const sw = (w - 48) / 4, sy = y + 214;
  stats.forEach(([ic, v, l], i) => {
    const sx = x + 24 + sw * i + sw / 2;
    if (i) { ctx.beginPath(); ctx.moveTo(x + 24 + sw * i, sy - 18); ctx.lineTo(x + 24 + sw * i, sy + 22); outline(1.5, '#e2d9c4'); }
    const vwid = measure(v, 22, true); icon(ic, sx - vwid / 2 - 12, sy - 4, 18);
    text(v, sx + 10, sy - 4, 22, INK, { title: true, maxW: sw - 36 });
    text(l, sx, sy + 18, 14, COL.text2);
  });
  // coins earned + progress toward the next unlock
  const nu = nextUnlock(), total = save.coins + pendingCoins, canBuy = nu && total >= nu.cost;
  const cs = '+' + fmtNum(pendingCoins), cw = measure(cs, 22, true) + 64, rowL = x + 28, rowR = x + w - 28;
  const coinX = nu ? rowL : cx - cw / 2, ux = rowL + cw + 18, uw = rowR - ux;
  pill(coinX, y + 250, cw, 40, '#fff4c9'); icon('coin', coinX + 22, y + 270, 22); text(cs, coinX + 40, y + 270, 22, '#a07400', { align: 'left', title: true });
  if (nu && !canBuy) {
    const ratio = total + '/' + nu.cost, rw = measure(ratio, 15) + 10;
    text('Next: ' + nu.name, ux, y + 259, 16, INK, { align: 'left', maxW: uw - rw });
    text(ratio, rowR, y + 259, 15, COL.text2, { align: 'right' });
    progressBar(ux, y + 272, uw, 11, total / nu.cost, COL.yellow, { lw: 1.8 });
  }
  // first run: explain the gift; otherwise the closest mission, one line
  const open = save.missions.filter(m => !m.done && mdef(m.id));
  const m = open.sort((a, b) => b.prog / mGoal(b) - a.prog / mGoal(a))[0];
  // curiosity hook: how close you were to the boss, or what boss is coming next (??? if never seen)
  const bossNow = enemies.find(e => e.type === 'boss' && !e.dead), nk = bossKindAt(bossIdx), nSeen = save.seen.includes('boss_' + nk);
  const teaser = bossNow ? 'So close! ' + bossNow.name + ' had only ' + Math.max(1, Math.round(bossNow.hp / bossNow.maxhp * 100)) + '% HP left'
    : 'Next boss at Stage ' + (Math.floor(stage / 5) + 1) * 5 + ':  ' + (nSeen ? BOSSES[nk].name : '???  ' + BOSSES[nk].tease);
  // one info line, most important first: welcome gift > daily result > rank reward > come back tomorrow > boss teaser
  let info = null;
  if (welcomeCoins) info = ['party', 'Includes a ' + welcomeCoins + ' coin welcome gift!', '#e8590c'];
  else if (dmod) info = dailyBonus ? ['star', 'DAILY CHALLENGE COMPLETE!  +' + dailyBonus + ' coins (x2 run)', '#6a3fb0'] : dailyDone() ? ['star', 'Daily Challenge: x2 coins this run', '#6a3fb0'] : ['star', 'Daily Challenge: survive ' + fmtTime(DAILY_GOAL) + ' for +' + DAILY_BONUS + ' coins', '#6a3fb0'];
  else if (!bossNow && rankView && rankView.unlock) info = ['star', 'Rank ' + rankView.ups.find(u => u.unlock).rank + ' reward: FREE ' + rankView.unlock.name + '!', '#6a3fb0'];
  else if (!bossNow && rankView && rankView.ups.length) info = ['star', 'Rank ' + rankView.rank + '!  +' + rankView.coins + ' coins', '#6a3fb0'];
  else if (!bossNow && save.dailyDay === dayKey() && save.runs % 3 === 0) info = ['coin', tomorrowText(), '#a07400'];
  if (info) {
    const tw = Math.min(measure(info[1], 17), w - 90);
    icon(info[0], cx - tw / 2 - 16, y + 316, 20, info[0] === 'star' ? COL.purple : undefined); text(info[1], cx + 10, y + 316, 17, info[2], { maxW: w - 90 });
  } else if (teaser) {
    const tw = Math.min(measure(teaser, 17), w - 90);
    icon('crown', cx - tw / 2 - 16, y + 316, 20, '#e03131'); text(teaser, cx + 10, y + 316, 17, '#c0392b', { maxW: w - 90 });
  } else if (m) {
    const d = mdef(m.id), g = mGoal(m), my = y + 316, bw = Math.min(150, w * 0.3), lab = d.text(g);
    const tw = Math.min(measure(lab, 17), w - bw - 120), tot = 24 + tw + 12 + bw, mx = cx - tot / 2;
    icon('target', mx + 10, my, 20); text(lab, mx + 26, my, 17, INK, { align: 'left', maxW: tw });
    progressBar(mx + 26 + tw + 12, my - 5, bw, 10, m.prog / g, COL.yellow, { lw: 1.8 });
  }
  ctx.restore();
  if (screenT < 0.35) return;
  // actions: small ad offers on top, then the two main buttons
  // CrazyGames: no midgame ad right after the player chose a rewarded ad this run
  const mode = lastMode.daily ? { daily: true } : {}; // play again keeps the daily challenge going
  const again = () => { bank(); if (watchedRewarded) startRun(mode); else SDK.ad('midgame').then(() => startRun(mode)); };
  const home = () => { bank(); Sound.tempo = 100; SDK.clearContext(); SDK.navAd().then(() => goto('menu')); };
  const doRevive = (how) => {
    // a revive must feel like a real second chance: clear the page (bosses stay), full ink, 3s of safety
    revived = true; revives++;
    if (how === 'free') freeRevUsed = true; else paidRevives++;
    if (how === 'ad') { adRevUsed = true; watchedRewarded = true; }
    lives = 2; invuln = 3; shots = []; ink = maxInkRun(); spawnT = 1.5; waves = [];
    for (const e of enemies) if (e.type !== 'friend' && e.type !== 'boss' && !e.treasure) { e.dead = true; splat(e); }
    enemies = enemies.filter(e => !e.dead);
    banner = { t: 'BACK IN ACTION!', s: '', life: 1.4, max: 1.4 }; screen = 'play'; screenT = 1; Sound.tempo = 116; SDK.gameplayStart();
    confettiBurst(HERO.x, HERO.y - 20, 40);
  };
  const revive = () => SDK.ad('rewarded').then(ok => { if (ok) doRevive('ad'); });
  const reviveCoins = () => {
    if (spendable() < cost) { Sound.play('clank'); showNotice('You need ' + cost + ' coins to revive'); return; }
    spendCoins(cost); Sound.play('coin'); doRevive('coins');
  };
  const dbl = () => SDK.ad('rewarded').then(ok => { if (ok) { pendingCoins *= 2; doubled = true; watchedRewarded = true; Sound.play('coin'); showNotice('Coins doubled!  +' + fmtNum(pendingCoins)); sparkleBurst(vw / 2, vh / 2, 20); } });
  // both rows share the same left and right edges
  const rowW = Math.min(adOffers.length > 2 ? 440 : 360, w - 48), gx = cx - rowW / 2, mainY = y + h - 28 - 48;
  if (adOffers.length) {
    const ow = (rowW - 12 * (adOffers.length - 1)) / adOffers.length, oy = mainY - 16 - 48;
    adOffers.forEach((id, i) => {
      const bx = gx + i * (ow + 12), ap = 0.35 + i * 0.05;
      if (id === 'reviveFree') button('reviveFree', bx, oy, ow, 48, { color: COL.green, label: 'Second chance  (free)', icon: 'heartPlus', title: true, size: 17, appear: ap }, () => doRevive('free'));
      else if (id === 'revive') button('revive', bx, oy, ow, 48, { color: COL.green, label: 'Revive', icon: 'film', iconColor: '#fff', title: true, size: 17, appear: ap }, revive);
      else if (id === 'reviveCoins') button('reviveCoins', bx, oy, ow, 48, { color: COL.green, label: 'Revive ' + fmtNum(cost), icon: 'coin', title: true, size: 16, appear: ap }, reviveCoins);
      else button('double', bx, oy, ow, 48, { color: COL.blue, label: '2x Coins', icon: 'film', iconColor: '#fff', title: true, size: 17, appear: ap }, dbl);
    });
  }
  if (canBuy) {
    const toShop = () => { bank(); shopTab = nu.tab; Sound.tempo = 100; SDK.clearContext(); goto('shop'); };
    button('buyNow', ux, y + 250, uw, 40, { color: COL.green, label: 'Buy ' + nu.name + '!', icon: 'shop', title: true, size: 16, appear: 0.4 }, toShop);
  }
  if (SDK.adblock) text('Ad rewards are unavailable with an ad blocker', cx, mainY - (adOffers.length ? 78 : 18), 14, COL.text2);
  const hw = 120, pw = rowW - hw - 14, bottom = mainY + 48;
  button('home', gx, bottom - 48, hw, 48, { color: COL.white, label: 'Home', icon: 'home', title: true, size: 18, appear: 0.45 }, home);
  button('again', gx + hw + 14, bottom - 48, pw, 48, { color: COL.yellow, label: 'Play again', icon: 'retry', title: true, size: 20, appear: 0.5 }, again);
}

/* ================= Loading + ad overlay ================= */
function drawLoading() {
  drawTitle(vw / 2, vh * 0.4, Math.min(70, vw * 0.1), portrait ? ['SCRIBBLE', 'SLASH!'] : ['SCRIBBLE SLASH']);
  ctx.save(); ctx.translate(vw / 2, vh * 0.66); ctx.rotate(anim * 4); icon('pencil', 0, 0, 40); ctx.restore();
  text('Sharpening pencils...', vw / 2, vh * 0.66 + 44, 20, COL.text2);
}
function drawAdOverlay() {
  ctx.fillStyle = 'rgba(20,18,28,0.85)'; ctx.fillRect(0, 0, vw, vh);
  icon('film', vw / 2, vh / 2 - 50, 56, '#fff');
  text((adDemo === 'rewarded' ? 'Rewarded' : 'Midgame') + ' ad plays here', vw / 2, vh / 2 + 10, 34, '#fff', { title: true, maxW: vw - 2 * M });
  text('Demo mode: the CrazyGames SDK is not loaded', vw / 2, vh / 2 + 50, 20, '#bbb', { maxW: vw - 2 * M });
}
