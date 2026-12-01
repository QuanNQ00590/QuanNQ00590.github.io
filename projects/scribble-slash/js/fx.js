'use strict';
/* Particle system + ready-made effects.
   Particle: {x,y,vx,vy,g,drag,life,max,size,shape,color,rot,vr,grow} */
let parts = [];
const MAX_PARTS = 800;

function addPart(p) {
  parts.push(Object.assign({ g: 0, drag: 0.92, rot: 0, vr: 0, grow: 0.4, size: 3, shape: 'dot' }, p));
  const cap = typeof LOWFX !== 'undefined' && LOWFX ? 320 : MAX_PARTS; // lighter on phones
  if (parts.length > cap) parts.splice(0, parts.length - cap);
}
function stepParts(arr, dt) {
  for (const p of arr) {
    p.vy += p.g * dt; const d = Math.pow(p.drag, dt * 60);
    p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.life -= dt;
  }
  return arr.filter(p => p.life > 0);
}
function updateParts(dt) { parts = stepParts(parts, dt); }
function drawPart(p) {
  const k = clamp(p.life / p.max, 0, 1), s = p.size * lerp(p.grow, 1, k), a = k < 0.35 ? k / 0.35 : 1;
  if (s <= 0.2) return;
  ctx.globalAlpha = a; ctx.fillStyle = p.color;
  switch (p.shape) {
    case 'dot': ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fill(); break;
    case 'drop': {
      const sp = Math.hypot(p.vx, p.vy), ang = Math.atan2(p.vy, p.vx), len = s * (1 + Math.min(2.2, sp / 110));
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang);
      ctx.beginPath(); ctx.ellipse(0, 0, len, s * 0.75, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(len * 0.25, -s * 0.25, len * 0.3, s * 0.2, 0, 0, TAU); ctx.fill();
      ctx.restore(); break;
    }
    case 'spark': {
      const sp = Math.hypot(p.vx, p.vy) || 1, l = Math.min(26, sp * 0.06 + 3);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx / sp * l, p.y - p.vy / sp * l);
      ctx.strokeStyle = p.color; ctx.lineWidth = s; ctx.lineCap = 'round'; ctx.stroke(); break;
    }
    case 'star': ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(s / 11, s / 11); starPath(5, 11, 5); ctx.fill(); outline(2.4); ctx.restore(); break;
    case 'sparkle': {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.beginPath(); for (let i = 0; i < 8; i++) { const ang = i * Math.PI / 4, rr = i % 2 ? s * 0.28 : s; i ? ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr) : ctx.moveTo(rr, 0); }
      ctx.closePath(); ctx.fill(); ctx.restore(); break;
    }
    case 'heart': ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot * 0.3); ctx.scale(s / 10, s / 10); heartPath(1); ctx.fill(); outline(2.2); ctx.restore(); break;
    case 'bubble': ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fillStyle = alpha('#bfeaff', 0.35); ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = p.color; ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x - s * 0.35, p.y - s * 0.35, s * 0.25, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill(); break;
    case 'confetti': ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(Math.cos(p.rot * 2.3), 1); ctx.fillRect(-s, -s * 0.5, s * 2, s); ctx.restore(); break;
    case 'ember': ctx.globalAlpha = a * 0.35; ctx.beginPath(); ctx.arc(p.x, p.y, s * 2.4, 0, TAU); ctx.fill(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fillStyle = '#fff3c4'; ctx.fill(); break;
    case 'flake': ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.strokeStyle = p.color; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) { const ang = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(Math.cos(ang) * s, Math.sin(ang) * s); ctx.lineTo(-Math.cos(ang) * s, -Math.sin(ang) * s); ctx.stroke(); }
      ctx.restore(); break;
    case 'note': ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.rot) * 0.3); ctx.beginPath(); ctx.ellipse(-s * 0.2, s * 0.45, s * 0.38, s * 0.28, -0.4, 0, TAU); ctx.fill();
      ctx.fillRect(s * 0.1, -s * 0.8, s * 0.16, s * 1.3); ctx.beginPath(); ctx.moveTo(s * 0.26, -s * 0.8); ctx.quadraticCurveTo(s * 0.8, -s * 0.5, s * 0.55, -s * 0.05); ctx.lineWidth = s * 0.14; ctx.strokeStyle = p.color; ctx.stroke(); ctx.restore(); break;
    case 'smoke': ctx.globalAlpha = a * 0.45; ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fill(); break;
    case 'ring': ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.strokeStyle = p.color; ctx.lineWidth = 3 * k + 1; ctx.stroke(); break;
  }
  ctx.globalAlpha = 1;
}

/* ---------- effect recipes ---------- */
/** Ink splash: stretched droplets that fly out and fall a little */
function inkSplash(x, y, color, n, power = 1) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), v = rand(80, 260) * power;
    addPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 380, drag: 0.9, size: rand(2.5, 5.5), shape: i % 4 ? 'drop' : 'dot', color, life: rand(0.35, 0.65), max: 0.65, grow: 0.6 });
  }
}
function sparks(x, y, n, color = '#fff', power = 1) {
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(160, 380) * power; addPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.86, size: rand(1.8, 3), shape: 'spark', color, life: rand(0.18, 0.32), max: 0.32, grow: 1 }); }
}
function starBurst(x, y, n, color = COL.yellow) {
  for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(-0.2, 0.2), v = rand(120, 220); addPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.88, size: rand(6, 9), shape: 'star', color, rot: rand(0, TAU), vr: rand(-6, 6), life: 0.7, max: 0.7, grow: 0.2 }); }
}
function sparkleBurst(x, y, n, colors = ['#fff3a0', '#ffffff', '#ffd84a']) {
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(40, 160); addPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 0.9, size: rand(5, 10), shape: 'sparkle', color: pick(colors), rot: rand(0, TAU), vr: rand(-5, 5), life: rand(0.4, 0.8), max: 0.8, grow: 0.1 }); }
}
function confettiBurst(x, y, n, power = 1) {
  const cols = ['#ff5a5f', '#ffc83d', '#5fd068', '#4fa3ff', '#9b5de5', '#ff6fa8'];
  for (let i = 0; i < n; i++) { const a = rand(-Math.PI, 0), v = rand(180, 420) * power; addPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 420, drag: 0.93, size: rand(4, 7), shape: 'confetti', color: pick(cols), rot: rand(0, TAU), vr: rand(-14, 14), life: rand(1, 1.6), max: 1.6, grow: 1 }); }
}
function smokePuff(x, y, n, color = '#bdb7a8') {
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(20, 90); addPart({ x: x + Math.cos(a) * 10, y: y + Math.sin(a) * 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, drag: 0.9, size: rand(10, 20), shape: 'smoke', color, life: rand(0.5, 0.9), max: 0.9, grow: 1.8 }); }
}
function popRing(x, y, r, color) { addPart({ x, y, vx: 0, vy: 0, size: r * 0.3, shape: 'ring', color, life: 0.3, max: 0.3, grow: 3.4 }); }
/** kept for older call sites: a nice generic burst */
function burst(x, y, color, n) { inkSplash(x, y, color, Math.ceil(n * 0.8)); sparks(x, y, Math.ceil(n * 0.3), '#fff'); }
