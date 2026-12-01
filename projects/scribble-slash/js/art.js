'use strict';
/* All drawing: palette, text, shapes, icons, paper background, characters, ink strokes. */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const INK = '#2b2b3a';
const FONT_BODY = '"Patrick Hand","Comic Sans MS","Chalkboard SE",cursive';
const FONT_TITLE = '"Permanent Marker","Patrick Hand","Comic Sans MS",cursive';
const COL = {
  paper: '#fdfaf1', card: '#fffef8', yellow: '#ffc83d', green: '#5fd068', blue: '#4fa3ff', pink: '#ff6fa8',
  red: '#ff5a5f', purple: '#9b5de5', orange: '#ff9f1c', teal: '#2ec4b6', white: '#ffffff', gray: '#d9d4c7',
  navy: '#2c3e91', gold: '#ffb400', coin: '#ffcf3f', text2: '#6b6558', mint: '#c9f2d0'
};

/* ---------- colour helpers ---------- */
function hexRgb(hex) {
  let c = hex.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join('');
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}
function shade(hex, amt) {
  const f = v => amt < 0 ? Math.round(v * (1 + amt)) : Math.round(v + (255 - v) * amt);
  const [r, g, b] = hexRgb(hex); return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
}
function alpha(hex, a) { const [r, g, b] = hexRgb(hex); return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; }

/* ---------- text ---------- */
function font(size, title) { return (Math.round(size * 10) / 10) + 'px ' + (title ? FONT_TITLE : FONT_BODY); }
function measure(s, size, title) { ctx.font = font(size, title); return ctx.measureText(s).width; }
function fitSize(s, size, maxW, title) { if (!maxW) return size; const w = measure(s, size, title); return w > maxW ? size * maxW / w : size; }
/** Draws text centred on (x,y) by default. opts: align, title, maxW, outline, ow, shadow */
function text(s, x, y, size, color, o = {}) {
  const title = !!o.title; size = fitSize(s, size, o.maxW, title);
  ctx.font = font(size, title); ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'middle';
  const yy = y + size * (title ? 0.04 : 0.06); // optical centring for these fonts
  if (o.shadow) { ctx.fillStyle = o.shadow; ctx.fillText(s, x, yy + Math.max(2, size * 0.07)); }
  if (o.outline) { ctx.lineWidth = o.ow || Math.max(3, size * 0.16); ctx.lineJoin = 'round'; ctx.strokeStyle = o.outline; ctx.strokeText(s, x, yy); }
  ctx.fillStyle = color; ctx.fillText(s, x, yy);
  return size;
}
function wrapLines(s, size, maxW, title) {
  ctx.font = font(size, title); const words = s.split(' '), lines = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line); return lines;
}
/** Paragraph centred horizontally on x, vertically centred on cy. */
function paragraph(s, x, cy, size, color, maxW, lh, maxLines = 4) {
  let lines = wrapLines(s, size, maxW);
  while (lines.length > maxLines && size > 10) { size *= 0.92; lines = wrapLines(s, size, maxW); }
  lh = lh || size * 1.15; const top = cy - (lines.length - 1) * lh / 2;
  lines.forEach((l, i) => text(l, x, top + i * lh, size, color));
}

/* ---------- shapes ---------- */
function rrect(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function outline(lw = 2.5, color = INK) { ctx.lineWidth = lw; ctx.strokeStyle = color; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
function groundShadow(x, y, rx, ry, a = 0.14) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fillStyle = 'rgba(60,45,20,' + a + ')'; ctx.fill(); }
function tape(x, y, w, h, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath(); const z = 3;
  ctx.moveTo(-w / 2, -h / 2); for (let i = 0; i <= 4; i++) ctx.lineTo(-w / 2 + (i % 2 ? z : 0), -h / 2 + h * i / 4);
  ctx.lineTo(w / 2, h / 2); for (let i = 4; i >= 0; i--) ctx.lineTo(w / 2 - (i % 2 ? z : 0), -h / 2 + h * i / 4);
  ctx.closePath(); ctx.fillStyle = 'rgba(255,233,150,0.78)'; ctx.fill();
  ctx.strokeStyle = 'rgba(170,140,50,0.35)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
}
/** Paper card: soft shadow, off-white fill, ink outline, optional tape + lines. */
function paperCard(x, y, w, h, o = {}) {
  const r = o.r ?? 16;
  ctx.fillStyle = 'rgba(70,55,25,0.16)'; rrect(x + 3, y + 7, w, h, r); ctx.fill();
  rrect(x, y, w, h, r); ctx.fillStyle = o.fill || COL.card; ctx.fill();
  if (o.lined) {
    ctx.save(); rrect(x, y, w, h, r); ctx.clip(); ctx.strokeStyle = 'rgba(96,140,200,0.16)'; ctx.lineWidth = 1;
    for (let yy = y + (o.lineStart || 50); yy < y + h - 6; yy += 26) { ctx.beginPath(); ctx.moveTo(x + 8, yy); ctx.lineTo(x + w - 8, yy); ctx.stroke(); }
    ctx.restore();
  }
  if (o.band) { ctx.save(); rrect(x, y, w, h, r); ctx.clip(); ctx.fillStyle = o.band; ctx.fillRect(x, y, w, o.bandH || 56); ctx.restore(); }
  rrect(x, y, w, h, r); outline(2.5);
  if (o.tape !== false) { tape(x + Math.min(60, w * 0.2), y + 2, 64, 20, -0.14); tape(x + w - Math.min(60, w * 0.2), y + 2, 64, 20, 0.12); }
}
/** Pill-shaped HUD container */
function pill(x, y, w, h, fill = 'rgba(255,254,248,0.94)') {
  ctx.fillStyle = 'rgba(70,55,25,0.14)'; rrect(x + 2, y + 4, w, h, h / 2); ctx.fill();
  rrect(x, y, w, h, h / 2); ctx.fillStyle = fill; ctx.fill(); outline(2.5);
}
/** Progress bar with ink outline and gloss */
function progressBar(x, y, w, h, f, color, o = {}) {
  rrect(x, y, w, h, h / 2); ctx.fillStyle = o.back || '#f1ece0'; ctx.fill();
  f = clamp(f, 0, 1);
  if (f > 0) {
    ctx.save(); rrect(x, y, w, h, h / 2); ctx.clip();
    ctx.fillStyle = color; ctx.fillRect(x, y, w * f, h);
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(x, y + 2, w * f, h * 0.32);
    ctx.restore();
  }
  rrect(x, y, w, h, h / 2); outline(o.lw || 2.5);
}

/* ---------- sticker button ---------- */
function stickerButton(x, y, w, h, o) {
  const r = o.r ?? Math.min(18, h / 2), depth = Math.max(4, Math.round(h * 0.1));
  const lift = o.press ? depth - 1 : o.hover ? -2 : 0;
  const base = o.disabled ? '#d7d2c6' : o.color || COL.white;
  ctx.fillStyle = 'rgba(60,45,20,0.18)'; rrect(x + 2, y + depth + 4, w, h, r); ctx.fill();
  rrect(x, y + depth, w, h, r); ctx.fillStyle = shade(base, -0.28); ctx.fill(); outline(2.5);
  const fy = y + lift;
  const g = ctx.createLinearGradient(0, fy, 0, fy + h); g.addColorStop(0, shade(base, 0.22)); g.addColorStop(1, base);
  rrect(x, fy, w, h, r); ctx.fillStyle = g; ctx.fill();
  ctx.save(); rrect(x, fy, w, h, r); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(x, fy, w, h * 0.42); ctx.restore();
  rrect(x + 4, fy + 4, w - 8, h - 8, Math.max(2, r - 4)); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  rrect(x, fy, w, h, r); outline(2.5);
  const tc = o.disabled ? '#8e887b' : o.textColor || INK, cy = fy + h / 2, cx = x + w / 2;
  const size = o.size || h * 0.44, isz = o.icon ? (o.iconSize || size * 1.15) : 0, gap = o.icon && o.label ? size * 0.35 : 0;
  const pad = Math.max(10, h * 0.25), maxT = w - pad * 2 - isz - gap;
  if (o.stack) {
    const ic = o.iconSize || h * 0.36, ls = fitSize(o.label, o.size || h * 0.2, w - 16, o.title);
    if (o.icon) icon(o.icon, cx, cy - h * 0.14, ic, o.iconColor);
    text(o.label, cx, cy + h * 0.24, ls, tc, { title: o.title });
    return;
  }
  if (o.sub) {
    const s1 = o.label ? fitSize(o.label, size, maxT, o.title) : 0;
    const w1 = o.label ? measure(o.label, s1, o.title) : 0, tot = isz + gap + w1, sx = cx - tot / 2;
    if (o.icon) icon(o.icon, sx + isz / 2, cy - h * 0.15, isz, o.iconColor);
    if (o.label) text(o.label, sx + isz + gap, cy - h * 0.15, s1, tc, { align: 'left', title: o.title });
    text(o.sub, cx, cy + h * 0.24, size * 0.72, o.subColor || tc, { maxW: w - pad * 2 });
    return;
  }
  const s = o.label ? fitSize(o.label, size, maxT, o.title) : 0, tw = o.label ? measure(o.label, s, o.title) : 0;
  const tot = isz + gap + tw, sx = cx - tot / 2;
  if (o.icon) icon(o.icon, sx + isz / 2, cy, isz, o.iconColor);
  if (o.label) text(o.label, sx + isz + gap, cy, s, tc, { align: 'left', title: o.title, outline: o.textOutline, ow: 4 });
}

/* ---------- icons (drawn in a 24x24 box centred on x,y) ---------- */
function starPath(n, R, r, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? r : R; i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath();
}
function heartPath(s = 1) {
  ctx.beginPath(); ctx.moveTo(0, 9 * s);
  ctx.bezierCurveTo(-13 * s, 0, -9 * s, -12 * s, 0, -5 * s); ctx.bezierCurveTo(9 * s, -12 * s, 13 * s, 0, 0, 9 * s); ctx.closePath();
}
function icon(name, x, y, size, color) {
  const k = size / 24; ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  const lw = 2.2, f = (c) => { ctx.fillStyle = c; ctx.fill(); }, o = () => outline(lw);
  switch (name) {
    case 'heart': heartPath(1); f(color || COL.red); o(); ctx.beginPath(); ctx.ellipse(-5, -3, 2.5, 1.6, -0.6, 0, TAU); f('rgba(255,255,255,0.6)'); break;
    case 'heartEmpty': heartPath(1); f('#ece6d8'); o(); break;
    case 'coin': ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); f(color || COL.coin); o(); ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, TAU); ctx.strokeStyle = shade(COL.coin, -0.3); ctx.lineWidth = 1.6; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-1, -4); ctx.lineTo(-1, 4); ctx.moveTo(1.5, -4); ctx.lineTo(1.5, 4); ctx.strokeStyle = shade(COL.coin, -0.35); ctx.lineWidth = 1.8; ctx.stroke(); break;
    case 'star': starPath(5, 11, 5); f(color || COL.yellow); o(); break;
    case 'drop': ctx.beginPath(); ctx.moveTo(0, -11); ctx.bezierCurveTo(9, 0, 9, 10, 0, 10); ctx.bezierCurveTo(-9, 10, -9, 0, 0, -11); f(color || COL.navy); o(); ctx.beginPath(); ctx.ellipse(-3, 3, 1.8, 3, 0.3, 0, TAU); f('rgba(255,255,255,0.5)'); break;
    case 'pause': rrect(-8, -9, 5.5, 18, 2); f(color || INK); rrect(2.5, -9, 5.5, 18, 2); f(color || INK); break;
    case 'play': ctx.beginPath(); ctx.moveTo(-6, -9); ctx.lineTo(9, 0); ctx.lineTo(-6, 9); ctx.closePath(); f(color || INK); ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = color || INK; ctx.stroke(); break;
    case 'home': ctx.beginPath(); ctx.moveTo(-10, -1); ctx.lineTo(0, -10); ctx.lineTo(10, -1); ctx.lineTo(7, -1); ctx.lineTo(7, 9); ctx.lineTo(-7, 9); ctx.lineTo(-7, -1); ctx.closePath(); f(color || '#fff'); o(); rrect(-2.5, 2, 5, 7, 1); f(INK); break;
    case 'retry': ctx.beginPath(); ctx.arc(0, 0, 8, -0.3 * Math.PI, 1.35 * Math.PI); ctx.lineWidth = 3.5; ctx.strokeStyle = color || INK; ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3, -12); ctx.lineTo(8.5, -6.5); ctx.lineTo(1.5, -4); ctx.closePath(); f(color || INK); break;
    case 'sound': case 'mute':
      ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-5, -4); ctx.lineTo(1, -9); ctx.lineTo(1, 9); ctx.lineTo(-5, 4); ctx.lineTo(-10, 4); ctx.closePath(); f(color || INK);
      ctx.strokeStyle = color || INK; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      if (name === 'sound') { ctx.beginPath(); ctx.arc(2, 0, 5, -0.9, 0.9); ctx.stroke(); ctx.beginPath(); ctx.arc(2, 0, 9, -0.9, 0.9); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(5, -5); ctx.lineTo(11, 5); ctx.moveTo(11, -5); ctx.lineTo(5, 5); ctx.stroke(); }
      break;
    case 'music': case 'musicOff':
      ctx.fillStyle = color || INK; ctx.beginPath(); ctx.ellipse(-4, 7, 4.5, 3.5, -0.3, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(7, 4, 4.5, 3.5, -0.3, 0, TAU); ctx.fill();
      ctx.fillRect(-0.5, -9, 2.2, 16); ctx.fillRect(10.3, -12, 2.2, 16); ctx.beginPath(); ctx.moveTo(-0.5, -9); ctx.lineTo(12.5, -12); ctx.lineTo(12.5, -8); ctx.lineTo(-0.5, -5); ctx.fill();
      if (name === 'musicOff') { ctx.beginPath(); ctx.moveTo(-11, -11); ctx.lineTo(12, 11); ctx.lineWidth = 3; ctx.strokeStyle = COL.red; ctx.stroke(); }
      break;
    case 'film': rrect(-11, -8, 22, 16, 4); f(color || INK); o(); ctx.beginPath(); ctx.moveTo(-3, -4.5); ctx.lineTo(5, 0); ctx.lineTo(-3, 4.5); ctx.closePath(); f(color && color.toLowerCase() === '#fff' ? INK : '#fff'); break;
    case 'lock': ctx.beginPath(); ctx.arc(0, -3, 6, Math.PI, 0); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); rrect(-8, -3, 16, 12, 3); f(color || COL.gray); o(); break;
    case 'check': ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-2, 6); ctx.lineTo(9, -7); ctx.lineWidth = 4; ctx.strokeStyle = color || COL.green; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); break;
    case 'shop': ctx.beginPath(); ctx.moveTo(-9, -3); ctx.lineTo(9, -3); ctx.lineTo(7, 10); ctx.lineTo(-7, 10); ctx.closePath(); f(color || COL.pink); o();
      ctx.beginPath(); ctx.arc(0, -3, 5, Math.PI, 0); ctx.lineWidth = 2.4; ctx.strokeStyle = INK; ctx.stroke(); break;
    case 'book': ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(-6, -10, -11, -8); ctx.lineTo(-11, 8); ctx.quadraticCurveTo(-6, 6, 0, 10); ctx.quadraticCurveTo(6, 6, 11, 8); ctx.lineTo(11, -8); ctx.quadraticCurveTo(6, -10, 0, -6); ctx.closePath(); f(color || '#fff'); o();
      ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, 10); o(); break;
    case 'trophy': ctx.beginPath(); ctx.moveTo(-7, -9); ctx.lineTo(7, -9); ctx.lineTo(6, 0); ctx.quadraticCurveTo(0, 5, -6, 0); ctx.closePath(); f(color || COL.gold); o();
      ctx.beginPath(); ctx.arc(-8, -4, 3.5, Math.PI * 0.5, Math.PI * 1.5); ctx.moveTo(8, -7.5); ctx.arc(8, -4, 3.5, -Math.PI * 0.5, Math.PI * 0.5); o(2); rrect(-5, 6, 10, 4, 1); f(color || COL.gold); o(2); ctx.fillRect(-1.2, 2, 2.4, 4); break;
    case 'close': ctx.beginPath(); ctx.moveTo(-7, -7); ctx.lineTo(7, 7); ctx.moveTo(7, -7); ctx.lineTo(-7, 7); ctx.lineWidth = 4; ctx.strokeStyle = color || INK; ctx.lineCap = 'round'; ctx.stroke(); break;
    case 'back': ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-7, 0); ctx.moveTo(-1, -7); ctx.lineTo(-8, 0); ctx.lineTo(-1, 7); ctx.lineWidth = 3.6; ctx.strokeStyle = color || INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); break;
    case 'flame': ctx.beginPath(); ctx.moveTo(0, -12); ctx.bezierCurveTo(10, -2, 9, 10, 0, 10); ctx.bezierCurveTo(-9, 10, -10, 0, -3, -5); ctx.quadraticCurveTo(-2, 0, 0, -12); f(color || '#ff7a2f'); o();
      ctx.beginPath(); ctx.moveTo(0, -2); ctx.bezierCurveTo(5, 3, 4, 8, 0, 8); ctx.bezierCurveTo(-4, 8, -4, 3, 0, -2); f('#ffd54a'); break;
    case 'vortex': ctx.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * TAU * 2.2, r = 1 + t * 10; i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.lineWidth = 3; ctx.strokeStyle = color || '#fff'; ctx.lineCap = 'round'; ctx.stroke(); break;
    case 'bolt': ctx.beginPath(); ctx.moveTo(3, -12); ctx.lineTo(-7, 2); ctx.lineTo(-1, 2); ctx.lineTo(-4, 12); ctx.lineTo(7, -3); ctx.lineTo(1, -3); ctx.closePath(); f(color || COL.yellow); o(); break;
    case 'burst': starPath(8, 12, 6); f(color || '#ff8a3d'); o(); starPath(8, 6, 3); f('#ffe066'); break;
    case 'pot': rrect(-8, -5, 16, 15, 4); f(color || COL.navy); o(); rrect(-4, -10, 8, 5, 1.5); f('#b58b63'); o(2); break;
    case 'nib': ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(-7, -2); ctx.lineTo(-4, -11); ctx.lineTo(4, -11); ctx.lineTo(7, -2); ctx.closePath(); f(color || '#cfd6de'); o(); ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, 0); o(2); ctx.beginPath(); ctx.arc(0, -1, 1.8, 0, TAU); f(INK); break;
    case 'brush': ctx.save(); ctx.rotate(0.6); rrect(-2.5, -12, 5, 12, 2); f('#c58b52'); o(2); ctx.beginPath(); ctx.moveTo(-5, 0); ctx.quadraticCurveTo(-6, 9, 0, 12); ctx.quadraticCurveTo(6, 9, 5, 0); ctx.closePath(); f(color || INK); o(2); ctx.restore(); break;
    case 'magnet': ctx.beginPath(); ctx.arc(0, -1, 9, Math.PI, 0); ctx.lineTo(9, 9); ctx.lineTo(4, 9); ctx.lineTo(4, -1); ctx.arc(0, -1, 4, 0, Math.PI, true); ctx.lineTo(-4, 9); ctx.lineTo(-9, 9); ctx.closePath(); f(color || COL.red); o();
      ctx.fillStyle = '#e7e7e7'; ctx.fillRect(-8.5, 5, 4, 3.5); ctx.fillRect(4.5, 5, 4, 3.5); break;
    case 'pencil': ctx.save(); ctx.rotate(0.75); rrect(-3.5, -12, 7, 17, 1.5); f(color || COL.yellow); o(2); ctx.beginPath(); ctx.moveTo(-3.5, 5); ctx.lineTo(0, 12); ctx.lineTo(3.5, 5); ctx.closePath(); f('#f3d2a8'); o(2); ctx.fillStyle = COL.pink; ctx.fillRect(-3.5, -12, 7, 3); ctx.restore(); break;
    case 'bubble': ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); f(alpha('#7fe3f0', 0.55)); o(); ctx.beginPath(); ctx.arc(-3.5, -3.5, 3, 0, TAU); f('rgba(255,255,255,0.85)'); break;
    case 'mask': ctx.beginPath(); ctx.moveTo(-12, -2); ctx.quadraticCurveTo(0, -8, 12, -2); ctx.quadraticCurveTo(12, 6, 5, 5); ctx.quadraticCurveTo(0, 2, -5, 5); ctx.quadraticCurveTo(-12, 6, -12, -2); f(color || INK);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-5, 0, 2.6, 1.8, 0, 0, TAU); ctx.ellipse(5, 0, 2.6, 1.8, 0, 0, TAU); ctx.fill(); break;
    case 'heartPlus': heartPath(0.85); f(color || COL.red); o(); ctx.fillStyle = '#fff'; ctx.fillRect(-1.3, -4.5, 2.6, 8); ctx.fillRect(-4, -1.8, 8, 2.6); break;
    case 'snow': ctx.strokeStyle = color || '#fff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); ctx.lineTo(-Math.cos(a) * 10, -Math.sin(a) * 10); ctx.stroke(); } break;
    case 'party': ctx.beginPath(); ctx.moveTo(-10, 11); ctx.lineTo(-3, -6); ctx.lineTo(7, 4); ctx.closePath(); f(color || COL.pink); o();
      [[4, -9, COL.yellow], [10, -3, COL.blue], [1, -12, COL.green], [11, -10, COL.red]].forEach(([a, b, c]) => { ctx.fillStyle = c; ctx.fillRect(a - 1.5, b - 1.5, 3, 3); }); break;
    case 'bomb': ctx.beginPath(); ctx.arc(-1, 3, 8.5, 0, TAU); f(color || INK); ctx.beginPath(); ctx.moveTo(4, -4); ctx.quadraticCurveTo(8, -10, 11, -9); ctx.lineWidth = 2; ctx.strokeStyle = '#8d6e63'; ctx.stroke();
      starPath(5, 3.5, 1.5); ctx.save(); ctx.translate(11, -9); ctx.restore(); ctx.beginPath(); ctx.arc(11, -9, 2.5, 0, TAU); f(COL.yellow); ctx.beginPath(); ctx.arc(-4, 0, 2, 0, TAU); f('rgba(255,255,255,0.5)'); break;
    case 'sparkle': ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? 3.5 : 11; i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(rr, 0); } ctx.closePath(); f(color || COL.yellow); o();
      ctx.beginPath(); ctx.arc(8, -8, 2.2, 0, TAU); f(color || COL.yellow); break;
    case 'blobface': blobPath(11, 1, 3, 0.07); f(color || COL.purple); o(); ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-4, -2, 3.2, 0, TAU); ctx.arc(4, -2, 3.2, 0, TAU); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-3.5, -1.5, 1.5, 0, TAU); ctx.arc(4.5, -1.5, 1.5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-7, -7); ctx.lineTo(-1.5, -5); ctx.moveTo(7, -7); ctx.lineTo(1.5, -5); o(1.8); break;
    case 'bottle': rrect(-8, -6, 16, 17, 5); f(color || COL.navy); o(); rrect(-4, -11, 8, 5, 1.5); f('#c99a6b'); o(1.8);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-3, 0, 1.8, 0, TAU); ctx.arc(3, 0, 1.8, 0, TAU); ctx.fill(); break;
    case 'gear': ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, rr = (i % 4 < 2) ? 11 : 8.2; const a2 = a + TAU / 32; i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); ctx.lineTo(Math.cos(a2) * rr, Math.sin(a2) * rr); }
      ctx.closePath(); f(color || '#cfd6de'); o(); ctx.beginPath(); ctx.arc(0, 0, 3.8, 0, TAU); f('#fff'); o(2); break;
    case 'crown': ctx.beginPath(); ctx.moveTo(-10, 7); ctx.lineTo(-11, -6); ctx.lineTo(-5, -1); ctx.lineTo(0, -9); ctx.lineTo(5, -1); ctx.lineTo(11, -6); ctx.lineTo(10, 7); ctx.closePath(); f(color || COL.gold); o(); break;
    case 'target': ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); f('#fff'); o(); ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); f(color || COL.red); ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, TAU); f('#fff'); break;
  }
  ctx.restore();
}

/* ---------- paper background (cached per resize) ---------- */
let paperCanvas = null, noisePattern = null;
function makeNoise() {
  const n = document.createElement('canvas'); n.width = n.height = 128; const g = n.getContext('2d'), img = g.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) { const v = 120 + Math.random() * 80; img.data[i] = v; img.data[i + 1] = v * 0.95; img.data[i + 2] = v * 0.85; img.data[i + 3] = Math.random() * 14; }
  g.putImageData(img, 0, 0); return n;
}
function buildPaper(vw, vh, sc) {
  paperCanvas = document.createElement('canvas'); paperCanvas.width = Math.ceil(vw * sc); paperCanvas.height = Math.ceil(vh * sc);
  const g = paperCanvas.getContext('2d'); g.setTransform(sc, 0, 0, sc, 0, 0);
  // world theme (meta.js): each world is a different kind of paper
  const T = typeof THEMES !== 'undefined' && typeof worldIdx !== 'undefined' ? THEMES[worldIdx % THEMES.length] : { paper: COL.paper, line: 'rgba(96,140,200,0.2)', style: 'lines' };
  g.fillStyle = T.paper; g.fillRect(0, 0, vw, vh);
  try { if (!noisePattern) noisePattern = makeNoise(); const p = g.createPattern(noisePattern, 'repeat'); g.fillStyle = p; g.fillRect(0, 0, vw, vh); } catch (e) {}
  g.strokeStyle = T.line; g.lineWidth = 1;
  if (T.style === 'dots') {
    g.fillStyle = T.line; for (let y = 30; y < vh; y += 30) for (let x = 30; x < vw; x += 30) { g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); }
  } else {
    for (let y = T.style === 'grid' ? 30 : 96; y < vh; y += 30) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(vw, y + 0.5); g.stroke(); }
    if (T.style === 'grid') for (let x = 30; x < vw; x += 30) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, vh); g.stroke(); }
  }
  const mx = vw < 700 ? 46 : 70;
  if (T.style === 'lines') { g.strokeStyle = 'rgba(226,90,90,0.35)'; g.beginPath(); g.moveTo(mx, 0); g.lineTo(mx, vh); g.moveTo(mx + 4, 0); g.lineTo(mx + 4, vh); g.stroke(); }
  [0.18, 0.5, 0.82].forEach(f => {
    const y = vh * f; g.beginPath(); g.arc(mx / 2 - 2, y, 9, 0, TAU); g.fillStyle = '#ebe5d6'; g.fill();
    g.beginPath(); g.arc(mx / 2 - 2, y + 1.5, 9, Math.PI * 1.1, Math.PI * 1.9); g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 2; g.stroke();
  });
  const rnd = seeded(11);
  g.strokeStyle = 'rgba(140,95,45,0.07)'; g.lineWidth = 7;
  for (let k = 0; k < 3; k++) { const a0 = rnd() * TAU; g.beginPath(); g.arc(vw - 120, vh - 95, 52 + k * 2, a0, a0 + 4.6); g.stroke(); }
  g.strokeStyle = 'rgba(70,70,90,0.1)'; g.lineWidth = 2; g.lineCap = 'round';
  const doodle = (x, y, fn) => { g.save(); g.translate(x, y); fn(); g.restore(); };
  doodle(vw - 70, 140, () => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 7 : 16; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.stroke(); });
  doodle(mx + 60, vh - 60, () => { g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * TAU * 2.5, r = 2 + t * 16; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); });
  doodle(vw * 0.5, vh - 30, () => { g.beginPath(); g.moveTo(-30, 0); for (let i = 1; i <= 6; i++) g.lineTo(-30 + i * 10, i % 2 ? -8 : 0); g.stroke(); });
  const vg = g.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.35, vw / 2, vh / 2, Math.max(vw, vh) * 0.75);
  vg.addColorStop(0, 'rgba(120,95,50,0)'); vg.addColorStop(1, 'rgba(120,95,50,0.13)'); g.fillStyle = vg; g.fillRect(0, 0, vw, vh);
}

/* ---------- ink strokes (tapered, per pen style) ---------- */
function taperWidth(i, n, lw) { const t = n > 1 ? i / (n - 1) : 0.5; return lw * (0.35 + 0.65 * Math.sin(Math.PI * clamp(t, 0, 1))); }
function segLine(a, b, color, lw) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke(); }
function taper(pts, lw, colorFn) { const n = pts.length; for (let i = 1; i < n; i++) segLine(pts[i - 1], pts[i], colorFn(i), taperWidth(i, n, lw)); }
function drawInk(pts, lw, style, t) {
  if (pts.length < 2) return;
  switch (style) {
    case 'rainbow': taper(pts, lw, i => 'hsl(' + ((i * 12 + t * 400) % 360) + ',85%,55%)'); break;
    case 'erased': ctx.save(); ctx.setLineDash([4, 7]); taper(pts, lw, () => COL.pink); ctx.restore(); break;
    case 'fire': taper(pts, lw + 1, i => 'hsl(' + (8 + ((i * 7 + t * 200) % 40)) + ',95%,50%)'); taper(pts, lw * 0.35, () => 'rgba(255,240,150,0.9)'); break;
    case 'neon': ctx.save(); ctx.shadowColor = '#00e5ff'; ctx.shadowBlur = 16; taper(pts, lw, () => '#00e5ff'); ctx.restore(); taper(pts, lw * 0.4, () => '#e8fdff'); break;
    case 'candy': taper(pts, lw + 1, () => '#ff5fa2'); ctx.save(); ctx.setLineDash([7, 9]); taper(pts, lw * 0.5, () => '#fff'); ctx.restore(); break;
    case 'galaxy': taper(pts, lw + 1.5, () => '#2a1466'); taper(pts, lw * 0.45, () => '#8e6bff'); ctx.fillStyle = '#fff';
      for (let i = 0; i < pts.length; i += 4) { const s = 1 + (Math.sin(t * 8 + i) + 1); ctx.fillRect(pts[i].x - s / 2, pts[i].y - s / 2, s, s); } break;
    case 'gold': taper(pts, lw + 1, () => '#f0a500'); taper(pts, lw * 0.35, () => '#fff4a8'); break;
    case 'ice': taper(pts, lw + 2, () => '#8fd6f5'); taper(pts, lw * 0.45, () => '#ffffff'); ctx.fillStyle = '#e8f8ff';
      for (let i = 2; i < pts.length; i += 5) { ctx.save(); ctx.translate(pts[i].x, pts[i].y); ctx.rotate(i + t); ctx.fillRect(-1, -4, 2, 8); ctx.fillRect(-4, -1, 8, 2); ctx.restore(); } break;
    case 'toxic': ctx.save(); ctx.shadowColor = '#8dff4f'; ctx.shadowBlur = 14; taper(pts, lw + 1, () => '#62d626'); ctx.restore(); taper(pts, lw * 0.4, () => '#eaffd6');
      ctx.fillStyle = '#62d626'; for (let i = 3; i < pts.length; i += 7) { ctx.beginPath(); ctx.arc(pts[i].x + Math.sin(i) * 5, pts[i].y + 6 + ((t * 30 + i * 3) % 10), 2, 0, TAU); ctx.fill(); } break;
    default: taper(pts, lw + 0.5, () => '#2b2b3a'); taper(pts, lw * 0.25, () => 'rgba(255,255,255,0.18)');
  }
}

/* ---------- characters ---------- */
function blobPath(r, w, lumps = 3, amp = 0.08) {
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, rr = r * (1 + amp * Math.sin(a * lumps + w)); i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath();
}
/** fills current-path-generator with body colour, shadow crescent, highlight and outline */
function shadedBody(pathFn, r, color, flash) {
  pathFn(); ctx.fillStyle = flash ? '#fff' : color; ctx.fill();
  if (!flash) {
    ctx.save(); pathFn(); ctx.clip();
    ctx.fillStyle = shade(color, -0.2); ctx.beginPath(); ctx.ellipse(r * 0.2, r * 0.95, r * 1.35, r * 0.85, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.38)'; ctx.beginPath(); ctx.ellipse(-r * 0.38, -r * 0.5, r * 0.34, r * 0.2, -0.6, 0, TAU); ctx.fill();
    ctx.restore();
  }
  pathFn(); outline(Math.max(2.2, r * 0.13));
}
function eyes(r, fx, fy, o = {}) {
  const er = r * (o.big ? 0.34 : 0.28), sp = r * 0.36;
  const blink = o.blink, eyePos = s => [s * sp + fx * r * 0.12, -r * 0.14 + fy * r * 0.1];
  for (const s of [-1, 1]) {
    const [ex, ey] = eyePos(s);
    if (blink) { ctx.beginPath(); ctx.moveTo(ex - er, ey); ctx.lineTo(ex + er, ey); outline(Math.max(2, r * 0.1)); continue; }
    ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); outline(Math.max(1.5, r * 0.08));
    ctx.beginPath(); ctx.arc(ex + fx * er * 0.4, ey + fy * er * 0.4, er * 0.5, 0, TAU); ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.arc(ex + fx * er * 0.4 - er * 0.18, ey + fy * er * 0.4 - er * 0.18, er * 0.17, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
  }
  if (o.angry) {
    for (const s of [-1, 1]) {
      const [ex, ey] = eyePos(s);
      ctx.beginPath(); ctx.moveTo(ex - er * 1.05, ey - er * (s < 0 ? 1.55 : 1.05)); ctx.lineTo(ex + er * 1.05, ey - er * (s < 0 ? 1.05 : 1.55));
      outline(Math.max(2, r * 0.12));
    }
  }
}
function mouth(r, kind) {
  ctx.beginPath();
  if (kind === 'grr') { ctx.moveTo(-r * 0.28, r * 0.42); for (let i = 1; i <= 4; i++) ctx.lineTo(-r * 0.28 + i * r * 0.14, r * 0.42 + (i % 2 ? -r * 0.08 : 0)); outline(Math.max(1.8, r * 0.09)); }
  else if (kind === 'o') { ctx.ellipse(0, r * 0.45, r * 0.12, r * 0.15, 0, 0, TAU); ctx.fillStyle = INK; ctx.fill(); }
  else if (kind === 'smile') { ctx.arc(0, r * 0.28, r * 0.25, 0.15 * Math.PI, 0.85 * Math.PI); outline(Math.max(1.8, r * 0.09)); }
  else { ctx.moveTo(-r * 0.2, r * 0.45); ctx.quadraticCurveTo(0, r * 0.36, r * 0.2, r * 0.45); outline(Math.max(1.8, r * 0.09)); }
}

/** Monster art. e: {type,r,color,hp,elite,boss,flash,slowed,seed,t,alpha}; hx,hy = where it looks */
function drawMonster(e, hx, hy, t) {
  const w = t * 7 + e.seed, bob = Math.sin(w) * 1.6, r = e.r;
  const dx = hx - e.x, dy = hy - e.y, dl = Math.hypot(dx, dy) || 1, fx = dx / dl, fy = dy / dl;
  const blink = Math.sin(t * 0.9 + e.seed * 3) > 0.985;
  // big bosses + their minions have their own art (bosses.js)
  const custom = typeof CUSTOM_ART !== 'undefined' && CUSTOM_ART[e.type === 'boss' ? e.boss : e.type];
  if (custom) { ctx.save(); ctx.globalAlpha = e.alpha ?? 1; custom(e, fx, fy, t, blink); ctx.restore(); return; }
  groundShadow(e.x, e.y + r * 0.95, r * 0.85, r * 0.25, 0.13 * (e.alpha ?? 1));
  ctx.save(); ctx.translate(e.x, e.y + bob); ctx.globalAlpha = e.alpha ?? 1;
  if (e.type === 'friend') {
    ctx.rotate(Math.sin(t * 2 + e.seed) * 0.15);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * 0.8; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, r * 0.5, r * 0.4, a, 0, TAU); ctx.fillStyle = '#ff9ec7'; ctx.fill(); outline(2); }
    ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, TAU); ctx.fillStyle = '#ffd84a'; ctx.fill(); outline(2.2);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-r * 0.22, -r * 0.1, r * 0.08, 0, TAU); ctx.arc(r * 0.22, -r * 0.1, r * 0.08, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,120,150,0.6)'; ctx.beginPath(); ctx.arc(-r * 0.36, r * 0.12, r * 0.1, 0, TAU); ctx.arc(r * 0.36, r * 0.12, r * 0.1, 0, TAU); ctx.fill();
    mouth(r * 0.7, 'smile'); ctx.restore(); return;
  }
  if (e.elite) { ctx.beginPath(); ctx.arc(0, 0, r + 7 + Math.sin(t * 6) * 2, 0, TAU); ctx.strokeStyle = alpha('#ffb400', 0.9); ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]); }
  if (e.type === 'speedy') {
    const px = -fy, py = fx; ctx.strokeStyle = 'rgba(43,43,58,0.35)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-fx * (r + 4) + px * i * 6, -fy * (r + 4) + py * i * 6); ctx.lineTo(-fx * (r + 14 + (i ? 0 : 5)) + px * i * 6, -fy * (r + 14 + (i ? 0 : 5)) + py * i * 6); ctx.stroke(); }
  }
  if (e.type === 'shooter' || e.boss === 'cannon') {
    const s = e.boss ? 1.8 : 1; ctx.save(); ctx.rotate(Math.atan2(fy, fx));
    rrect(r * 0.55, -6 * s, 16 * s, 12 * s, 3 * s); ctx.fillStyle = '#5b4a42'; ctx.fill(); outline(2.2);
    rrect(r * 0.55 + 12 * s, -7.5 * s, 6 * s, 15 * s, 2 * s); ctx.fillStyle = '#3d312c'; ctx.fill(); outline(2.2); ctx.restore();
  }
  if (e.boss === 'eraser') {
    ctx.beginPath(); ctx.arc(0, 0, r + 22, 0, TAU); ctx.fillStyle = 'rgba(255,111,168,0.1)'; ctx.fill();
    ctx.setLineDash([6, 8]); ctx.strokeStyle = 'rgba(255,111,168,0.55)'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.setLineDash([]);
    ctx.save(); ctx.rotate(Math.sin(t * 2) * 0.12);
    const bw = r * 2.1, bh = r * 1.45;
    ctx.fillStyle = 'rgba(60,45,20,0.15)'; rrect(-bw / 2 + 3, -bh / 2 + 6, bw, bh, 12); ctx.fill();
    rrect(-bw / 2, -bh / 2, bw, bh, 12); ctx.fillStyle = e.flash > 0 ? '#fff' : '#ff9ec7'; ctx.fill();
    ctx.save(); rrect(-bw / 2, -bh / 2, bw, bh, 12); ctx.clip(); ctx.fillStyle = '#4fa3ff'; ctx.fillRect(-bw / 2, -bh / 2, bw * 0.38, bh);
    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(-bw / 2, -bh / 2, bw, bh * 0.25); ctx.restore();
    rrect(-bw / 2, -bh / 2, bw, bh, 12); outline(3);
    ctx.restore();
    ctx.save(); ctx.translate(r * 0.25, 0); eyes(r * 0.9, fx, fy, { angry: true, blink }); mouth(r * 0.9, 'grr'); ctx.restore();
    ctx.restore(); return;
  }
  const lumps = e.type === 'splitter' ? 2 : e.boss === 'king' ? 5 : 3;
  let bodyFn = () => blobPath(r, w, lumps, e.type === 'boss' ? 0.06 : 0.08);
  if (e.type === 'ghost') {
    bodyFn = () => {
      ctx.beginPath(); ctx.arc(0, -r * 0.1, r, Math.PI, 0); ctx.lineTo(r, r * 0.8);
      for (let i = 0; i <= 4; i++) ctx.quadraticCurveTo(r - (i + 0.5) * r * 0.5, r * (1.15 + (i % 2 ? -0.3 : 0.1) + Math.sin(t * 5 + i) * 0.05), r - (i + 1) * r * 0.5, r * 0.8);
      ctx.closePath();
    };
  }
  shadedBody(bodyFn, r, e.color, e.flash > 0);
  if (e.type === 'splitter') { ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(0, -r * 0.95); ctx.lineTo(r * 0.1, 0); ctx.lineTo(0, r * 0.95); outline(2); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(-3, -r); ctx.quadraticCurveTo(-8, -r - 10, -1, -r - 12); ctx.moveTo(3, -r); ctx.quadraticCurveTo(8, -r - 9, 2, -r - 12); outline(2); }
  if (e.slowed) { ctx.strokeStyle = '#6fdcf0'; ctx.lineWidth = 3; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
  const angry = e.type !== 'mini' && e.type !== 'ghost';
  eyes(r, fx, fy, { angry, blink, big: e.type === 'mini' || e.type === 'ghost' });
  mouth(r, e.type === 'ghost' ? 'o' : e.type === 'boss' || e.type === 'armor' ? 'grr' : e.type === 'mini' ? 'o' : 'frown');
  if (e.type === 'armor') {
    if (e.hp > 1) {
      ctx.beginPath(); ctx.arc(0, -r * 0.15, r * 1.06, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath();
      const g = ctx.createLinearGradient(0, -r, 0, 0); g.addColorStop(0, '#e6ebf0'); g.addColorStop(1, '#9aa7b4'); ctx.fillStyle = g; ctx.fill(); outline(2.5);
      ctx.fillStyle = INK; [-0.6, 0, 0.6].forEach(k => { ctx.beginPath(); ctx.arc(k * r * 0.8, -r * 0.3 - Math.abs(k) * r * 0.05 * -1, 1.8, 0, TAU); ctx.fill(); });
    } else { ctx.save(); ctx.rotate(0.5); rrect(-r * 0.5, -r * 0.85, r, r * 0.25, 3); ctx.fillStyle = '#f5e6c8'; ctx.fill(); outline(1.8); ctx.restore(); }
  }
  if (e.hat && e.hat !== 'none' && !e.boss && !(e.type === 'armor' && e.hp > 1)) drawHat(e.hat, r, fx, fy);
  if (e.boss === 'king') {
    ctx.save(); ctx.translate(0, -r - 8); ctx.scale(1.6, 1.6); icon('crown', 0, 0, 24); ctx.restore();
    ctx.fillStyle = 'rgba(255,120,150,0.45)'; ctx.beginPath(); ctx.arc(-r * 0.55, r * 0.2, r * 0.12, 0, TAU); ctx.arc(r * 0.55, r * 0.2, r * 0.12, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

/** The hero: a living ink bottle. o.skin picks an avatar from AVATARS (cosmetics.js). */
function drawHero(x, y, t, o = {}) {
  const S = (typeof AVATARS !== 'undefined' && AVATARS[o.skin]) || { body: ['#4659c4', '#27337d'], neck: '#34459f', cork: 'cork', label: 'INK' };
  const bob = Math.sin(t * 3) * 2, s = o.scale || 1, flask = S.shape === 'flask';
  groundShadow(x, y + 34 * s, 30 * s, 8 * s, 0.16);
  ctx.save(); ctx.translate(x, y + bob * s); ctx.scale(s, s);
  const squash = o.hurt ? 1 + Math.sin(t * 40) * 0.05 : 1; ctx.scale(1 / squash, squash);
  // top: cork / metal cap / antenna
  if (S.cork === 'cork') {
    rrect(-11, -42, 22, 15, 4); ctx.fillStyle = '#c99a6b'; ctx.fill(); outline(2.5);
    ctx.strokeStyle = 'rgba(90,60,30,0.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-5, -39); ctx.lineTo(-5, -30); ctx.moveTo(3, -40); ctx.lineTo(3, -31); ctx.stroke();
  } else if (S.cork === 'metal') {
    rrect(-12, -40, 24, 12, 3); ctx.fillStyle = '#9aa7b4'; ctx.fill(); outline(2.5);
    ctx.fillStyle = INK; [-6, 0, 6].forEach(k => { ctx.beginPath(); ctx.arc(k, -34, 1.6, 0, TAU); ctx.fill(); });
  }
  if (S.acc === 'antenna') { ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(0, -54); outline(2.5); ctx.beginPath(); ctx.arc(0, -57, 4.5 + Math.sin(t * 6), 0, TAU); ctx.fillStyle = Math.sin(t * 5) > 0 ? '#ff5a5f' : '#ffd84a'; ctx.fill(); outline(2); }
  if (S.acc === 'crown') { ctx.save(); ctx.translate(0, -48); ctx.scale(1.1, 1.1); icon('crown', 0, 0, 24); ctx.restore(); }
  // neck
  rrect(-14, -30, 28, 8, 3); ctx.fillStyle = S.neck; ctx.fill(); outline(2.5);
  // body
  const body = flask ? () => { ctx.beginPath(); ctx.arc(0, 6, 29, 0, TAU); } : () => rrect(-26, -24, 52, 58, 16);
  const g = ctx.createLinearGradient(-26, 0, 26, 0);
  if (o.fever) { const h = (t * 300) % 360; g.addColorStop(0, 'hsl(' + h + ',70%,58%)'); g.addColorStop(1, 'hsl(' + ((h + 60) % 360) + ',70%,40%)'); }
  else { g.addColorStop(0, S.body[0]); g.addColorStop(1, S.body[1]); }
  body(); ctx.fillStyle = g; ctx.fill();
  ctx.save(); body(); ctx.clip();
  ctx.fillStyle = 'rgba(15,15,40,0.28)'; ctx.fillRect(-30, 14 + Math.sin(t * 2) * 2, 60, 30);
  if (S.bubbles) for (let i = 0; i < 4; i++) { const by = 30 - ((t * 22 + i * 17) % 50), bx = -14 + i * 9 + Math.sin(t * 3 + i) * 2; ctx.beginPath(); ctx.arc(bx, by, 2 + (i % 2), 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,0.28)'; rrect(flask ? -20 : -20, flask ? -12 : -18, 8, flask ? 26 : 34, 4); ctx.fill();
  ctx.restore();
  body(); outline(2.8);
  // accessories behind the face
  if (S.acc === 'cat') for (const sx of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sx * 22, -18); ctx.lineTo(sx * 18, -38); ctx.lineTo(sx * 6, -24); ctx.closePath(); ctx.fillStyle = S.body[0]; ctx.fill(); outline(2.5);
    ctx.beginPath(); ctx.moveTo(sx * 17, -21); ctx.lineTo(sx * 16, -31); ctx.lineTo(sx * 10, -24); ctx.closePath(); ctx.fillStyle = '#ffb3c7'; ctx.fill();
  }
  // label
  rrect(-17, 8, 34, 18, 4); ctx.fillStyle = '#fff6df'; ctx.fill(); outline(2);
  text(S.label, 0, 17, 12, INK, { title: true, maxW: 30 });
  if (S.acc === 'ninja') {
    rrect(-27, -16, 54, 14, 4); ctx.fillStyle = '#e84a5f'; ctx.fill(); outline(2);
    ctx.beginPath(); ctx.moveTo(25, -10); ctx.quadraticCurveTo(36, -14 + Math.sin(t * 8) * 3, 42, -6 + Math.sin(t * 8) * 4); ctx.moveTo(25, -8); ctx.quadraticCurveTo(34, -4, 38, 2 + Math.sin(t * 7) * 3); outline(3.5, '#e84a5f');
  }
  // face
  const lx = o.look ? o.look.x : 0, ly = o.look ? o.look.y : 0, ll = Math.hypot(lx, ly) || 1;
  const blink = Math.sin(t * 1.1) > 0.992;
  for (const sx of [-1, 1]) {
    const ex = sx * 10, ey = -8;
    if (blink) { ctx.beginPath(); ctx.moveTo(ex - 6, ey); ctx.lineTo(ex + 6, ey); outline(2.5, '#fff'); continue; }
    ctx.beginPath(); ctx.arc(ex, ey, 7.5, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); outline(2);
    ctx.beginPath(); ctx.arc(ex + lx / ll * 3, ey + ly / ll * 3, 3.6, 0, TAU); ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.arc(ex + lx / ll * 3 - 1.3, ey + ly / ll * 3 - 1.3, 1.2, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,130,160,0.55)'; ctx.beginPath(); ctx.arc(-17, 1, 3.5, 0, TAU); ctx.arc(17, 1, 3.5, 0, TAU); ctx.fill();
  ctx.beginPath();
  if (o.hurt) { ctx.ellipse(0, 3, 3.5, 4, 0, 0, TAU); ctx.fillStyle = INK; ctx.fill(); }
  else if (S.acc === 'cat') { ctx.moveTo(-5, 1); ctx.quadraticCurveTo(-2.5, 5, 0, 1); ctx.quadraticCurveTo(2.5, 5, 5, 1); outline(2.2, '#fff'); }
  else { ctx.arc(0, 0, 5.5, 0.15 * Math.PI, 0.85 * Math.PI); outline(2.5, '#fff'); }
  ctx.restore();
}

/** Pickup sticker */
function drawPickup(kind, x, y, t, blink) {
  if (blink && Math.floor(t * 10) % 2 === 0) return;
  const by = y + Math.sin(t * 4 + x) * 3;
  groundShadow(x, y + 20, 14, 4, 0.12);
  ctx.save(); ctx.translate(x, by); ctx.rotate(Math.sin(t * 2 + x) * 0.12);
  ctx.beginPath(); ctx.arc(0, 0, 21 + Math.sin(t * 6) * 1.5, 0, TAU); ctx.strokeStyle = 'rgba(46,196,182,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([4, 5]); ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); outline(2.2);
  const map = { ink: ['drop'], heart: ['heart'], rainbow: ['star', '#ff6fa8'], fat: ['brush'], freeze: ['snow', '#4fc3f7'] };
  const [nm, c] = map[kind] || ['star'];
  icon(nm, 0, 0, 20, c);
  ctx.restore();
}
