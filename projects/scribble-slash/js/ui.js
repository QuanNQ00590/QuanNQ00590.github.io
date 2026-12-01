'use strict';
/* Viewport, responsive layout and an immediate-mode button system.
   Logical units: the short side of the screen is ~540 units, so everything scales crisply. */
let vw = 960, vh = 540, portrait = false, SC = 1, DPR = 1;
let M = 22;                         // margin from screen edges (+ device safe-area insets)
const HERO = { x: 480, y: 295, r: 30 };

let lastW = 0, lastH = 0;
function resize() {
  const de = document.documentElement || {};
  const w = window.innerWidth || de.clientWidth || 0, h = window.innerHeight || de.clientHeight || 0;
  // CrazyGames can load / resize the game frame while it is hidden (0x0). Dividing by zero there used to
  // build a broken background and throw, which froze the game. Ignore tiny sizes; frame() re-checks later.
  if (w < 16 || h < 16) return false;
  lastW = w; lastH = h;
  DPR = Math.min(window.devicePixelRatio || 1, LOWFX ? 1.5 : 2);
  portrait = h > w * 1.05;
  SC = portrait ? Math.min(w / 540, h / 780) : Math.min(h / 540, w / 760);
  vw = w / SC; vh = h / SC;
  M = 22 + safeInset() / SC;
  canvas.width = Math.round(w * DPR); canvas.height = Math.round(h * DPR);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  try { buildPaper(vw, vh, SC * DPR); } catch (e) { console.warn('[Scribble Slash] paper', e); }
  layoutHero();
  return true;
}
/** true when the window size changed without us getting a resize event (common in iframes) */
const sizeChanged = () => { const w = window.innerWidth || 0, h = window.innerHeight || 0; return w >= 16 && h >= 16 && (w !== lastW || h !== lastH); };
/* Touch devices get a lighter effects mode: lower pixel ratio, fewer particles, no glow blur */
const LOWFX = (() => { try { const s = window.screen || {}; return (navigator.maxTouchPoints || 0) > 0 && Math.min(s.width || 9999, s.height || 9999) < 900; } catch (e) { return false; } })();
// glow blur is by far the most expensive canvas effect on phones: switch it off there in one place
if (LOWFX) { try { Object.defineProperty(ctx, 'shadowBlur', { get: () => 0, set: () => {} }); } catch (e) {} }
let insetProbe = null;
/** largest CSS safe-area inset (notches / rounded corners, e.g. inside the CrazyGames app) */
function safeInset() {
  try {
    if (!insetProbe) {
      insetProbe = document.createElement('div');
      insetProbe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
      document.body.appendChild(insetProbe);
    }
    const cs = getComputedStyle(insetProbe);
    return Math.max(...['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'].map(k => parseFloat(cs[k]) || 0));
  } catch (e) { return 0; }
}
const hudBottom = () => portrait ? 150 : 100;
function layoutHero() {
  const top = hudBottom(), bottom = portrait ? 80 : 50;
  HERO.x = vw / 2; HERO.y = top + (vh - top - bottom) / 2;
}

/* ---------- screens + transitions ---------- */
let screen = 'loading', screenT = 0, fadeT = 0;
function goto(s) { screen = s; screenT = 0; fadeT = 0.22; UI.pressId = null; }
/** 0..1 pop-in factor for elements that appear `delay` seconds after the screen opens */
const appearK = delay => easeOutBack((screenT - delay) / 0.35);

/* ---------- immediate-mode buttons ---------- */
const UI = {
  hits: [], hoverId: null, pressId: null, touch: false,
  begin() { this.hits = []; },
  add(id, x, y, w, h, action, sfx) { this.hits.push({ id, x, y, w, h, action, sfx }); },
  find(p) { for (let i = this.hits.length - 1; i >= 0; i--) { const b = this.hits[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b; } return null; }
};
/** Sticker button. o = stickerButton options + { appear: delaySeconds, sfx } */
function button(id, x, y, w, h, o, action) {
  const k = o.appear != null ? appearK(o.appear) : 1;
  if (k <= 0.01) return;
  const hover = !UI.touch && UI.hoverId === id, press = UI.pressId === id;
  ctx.save();
  if (k < 1) { const cx = x + w / 2, cy = y + h / 2; ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-cx, -cy); ctx.globalAlpha *= clamp(k * 1.4, 0, 1); }
  stickerButton(x, y, w, h, { ...o, hover, press });
  ctx.restore();
  if (action && !(o.disabled && !o.clickable)) UI.add(id, x, y, w, h, action, o.sfx || 'click');
}
/** Round icon-only sticker button centred on cx,cy */
function iconButton(id, cx, cy, size, iconName, o, action) {
  button(id, cx - size / 2, cy - size / 2, size, size, { ...o, icon: iconName, iconSize: size * 0.5, r: size / 2 }, action);
}
/** Simple rect helpers for layout */
const R = (x, y, w, h) => ({ x, y, w, h });
function rowRects(x, y, w, h, n, gap) { const bw = (w - gap * (n - 1)) / n; return Array.from({ length: n }, (_, i) => R(x + i * (bw + gap), y, bw, h)); }
function colRects(x, y, w, h, n, gap) { const bh = (h - gap * (n - 1)) / n; return Array.from({ length: n }, (_, i) => R(x, y + i * (bh + gap), w, bh)); }
function gridRects(x, y, w, h, cols, rows, gx, gy) {
  const cw = (w - gx * (cols - 1)) / cols, ch = (h - gy * (rows - 1)) / rows, out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push(R(x + c * (cw + gx), y + r * (ch + gy), cw, ch));
  return out;
}
/** Centered screen header: back button left, title centre, optional coins right */
function header(title, onBack, showCoins) {
  const cy = M + 22;
  if (onBack) iconButton('back', M + 22, cy, 44, 'back', { color: COL.white, appear: 0 }, onBack);
  text(title, vw / 2, cy, portrait ? 34 : 38, INK, { title: true, maxW: vw - 260 });
  if (showCoins) coinPill(vw - M, cy, 'right');
}
function coinPill(x, cy, align = 'left') {
  const s = fmtNum(save.coins), tw = measure(s, 19), w = tw + 50, px = align === 'right' ? x - w : x;
  pill(px, cy - 17, w, 34); icon('coin', px + 19, cy, 20); text(s, px + 34, cy, 19, INK, { align: 'left' });
  return w;
}
