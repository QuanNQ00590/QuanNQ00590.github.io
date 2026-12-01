'use strict';
/* Math + geometry helpers shared by every file */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const avg = a => a.reduce((s, v) => s + v, 0) / (a.length || 1);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const easeOutBack = t => { t = clamp(t, 0, 1); const c = 1.7; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const easeOutCubic = t => 1 - (1 - clamp(t, 0, 1)) ** 3;
function seeded(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

function pathLen(p) { let L = 0; for (let i = 1; i < p.length; i++) L += dist(p[i], p[i - 1]); return L; }
function centroid(pts) { return { x: avg(pts.map(p => p.x)), y: avg(pts.map(p => p.y)) }; }
function resample(src, n) {
  const pts = src.map(p => ({ x: p.x, y: p.y }));
  const I = pathLen(pts) / (n - 1); let D = 0; const out = [{ x: pts[0].x, y: pts[0].y }];
  for (let i = 1; i < pts.length; i++) {
    const d = dist(pts[i], pts[i - 1]);
    if (d > 0 && D + d >= I) {
      const t = (I - D) / d, q = { x: pts[i - 1].x + t * (pts[i].x - pts[i - 1].x), y: pts[i - 1].y + t * (pts[i].y - pts[i - 1].y) };
      out.push(q); pts.splice(i, 0, q); D = 0;
    } else D += d;
  }
  while (out.length < n) out.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y });
  return out.slice(0, n);
}
function turnAngle(p, i, K, n, cyclic) {
  const a = cyclic ? p[(i - K + n) % n] : p[i - K], b = p[i], c = cyclic ? p[(i + K) % n] : p[i + K];
  const ax = b.x - a.x, ay = b.y - a.y, bx = c.x - b.x, by = c.y - b.y, m = Math.hypot(ax, ay) * Math.hypot(bx, by);
  return m ? Math.acos(clamp((ax * bx + ay * by) / m, -1, 1)) : 0;
}
function countCorners(raw, cyclic) {
  const n = 48, p = resample(raw, n), K = 2; let c = 0, last = -99, firstIdx = -1;
  for (let i = cyclic ? 0 : K; i < (cyclic ? n - 1 : n - K); i++) {
    if (turnAngle(p, i, K, cyclic ? n - 1 : n, cyclic) > 1.35) {
      if (i - last > K) { c++; if (firstIdx < 0) firstIdx = i; }
      last = i;
    }
  }
  if (cyclic && c > 1 && firstIdx <= K && last >= n - 1 - K) c--;
  return c;
}
function windTurns(raw) {
  const p = resample(raw, 64), c = centroid(p); let w = 0, pa = Math.atan2(p[0].y - c.y, p[0].x - c.x);
  for (let i = 1; i < p.length; i++) { const a = Math.atan2(p[i].y - c.y, p[i].x - c.x); let d = a - pa; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; w += d; pa = a; }
  return Math.abs(w) / TAU;
}
function isSpiral(raw) {
  const p = resample(raw, 60), c = centroid(p), rs = p.map(q => Math.hypot(q.x - c.x, q.y - c.y)), n = rs.length, k = Math.floor(n / 4);
  const r0 = avg(rs.slice(0, k)), r1 = avg(rs.slice(n - k)), rm = avg(rs);
  return Math.abs(r1 - r0) / (rm || 1) > 0.4;
}
function segDist(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  const t = l2 ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0, 1) : 0;
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}
function inPoly(x, y, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c; }
  return c;
}
function polyArea(P) { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += (P[j].x + P[i].x) * (P[j].y - P[i].y); return Math.abs(s / 2); }
function jagged(a, b, n, amp) {
  const out = [], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, px = -dy / l, py = dx / l;
  for (let j = 0; j < n; j++) { const t = j / n, o = j ? rand(-amp, amp) : 0; out.push({ x: a.x + dx * t + px * o, y: a.y + dy * t + py * o }); }
  out.push(b); return out;
}
function fmtTime(s) { return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); }
function fmtNum(n) { return Math.floor(n).toLocaleString('en-US'); }
