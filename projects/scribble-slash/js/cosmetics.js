'use strict';
/* Shop cosmetics: hero avatars, pen trails, monster hats. (Pens live in game.js.) */

const AVATARS = {
  classic: { name: 'Classic', cost: 0,    body: ['#4659c4', '#27337d'], neck: '#34459f', cork: 'cork',  label: 'INK' },
  ruby:    { name: 'Ruby',    cost: 400,  body: ['#ff6b80', '#b3183a'], neck: '#c2253f', cork: 'cork',  label: 'INK' },
  slime:   { name: 'Slime',   cost: 600,  body: ['#9be15d', '#3f9a1f'], neck: '#4aa82a', cork: 'cork',  label: 'GOO', bubbles: true },
  kitty:   { name: 'Kitty',   cost: 800,  body: ['#ffb866', '#e0761f'], neck: '#e88a30', cork: 'none',  label: 'MEOW', acc: 'cat' },
  ninja:   { name: 'Ninja',   cost: 1000, body: ['#4a4a5e', '#17171f'], neck: '#2a2a38', cork: 'cork',  label: 'INK', acc: 'ninja' },
  robo:    { name: 'Robo',    cost: 1200, body: ['#c9d3dc', '#71808e'], neck: '#8795a3', cork: 'metal', label: 'RX-1', acc: 'antenna' },
  potion:  { name: 'Potion',  cost: 1400, body: ['#d08bff', '#6a1fb0'], neck: '#8a3fd1', cork: 'cork',  label: '???', shape: 'flask', bubbles: true },
  king:    { name: 'Ink King', cost: 2000, body: ['#ffe066', '#d99a00'], neck: '#e0a800', cork: 'cork', label: 'KING', acc: 'crown' }
};

const TRAILS = {
  none:     { name: 'None',       cost: 0 },
  sparkle:  { name: 'Sparkles',   cost: 250 },
  hearts:   { name: 'Hearts',     cost: 400 },
  bubbles:  { name: 'Bubbles',    cost: 500 },
  confetti: { name: 'Confetti',   cost: 700 },
  embers:   { name: 'Embers',     cost: 800 },
  snow:     { name: 'Snowflakes', cost: 900 },
  notes:    { name: 'Music',      cost: 1100 }
};

const HATS = {
  none:   { name: 'No hats',    cost: 0 },
  party:  { name: 'Party Hats', cost: 300 },
  shades: { name: 'Shades',     cost: 500 },
  tophat: { name: 'Top Hats',   cost: 700 },
  santa:  { name: 'Santa Hats', cost: 900 },
  viking: { name: 'Vikings',    cost: 1200 }
};

/** One trail particle at the pen tip (see fx.js for shapes) */
function trailParticle(kind, x, y) {
  const P = (o) => Object.assign({ x, y, vx: rand(-25, 25), vy: rand(-25, 25), g: 0, drag: 0.94, rot: rand(0, TAU), vr: rand(-4, 4), life: 0.7, max: 0.7, grow: 0.3 }, o);
  switch (kind) {
    case 'sparkle':  return P({ shape: 'sparkle', color: pick(['#fff3a0', '#ffffff', '#ffd84a']), size: rand(5, 9), g: -15 });
    case 'hearts':   return P({ shape: 'heart', color: pick(['#ff6fa8', '#ff5a5f', '#ff9ec7']), size: rand(6, 9), vy: rand(-50, -25), vr: rand(-1, 1), life: 0.9, max: 0.9 });
    case 'bubbles':  return P({ shape: 'bubble', color: '#8fdcff', size: rand(4, 9), vy: rand(-55, -30), vr: 0, life: 1, max: 1, grow: 1.3 });
    case 'confetti': return P({ shape: 'confetti', color: pick(['#ff5a5f', '#ffc83d', '#5fd068', '#4fa3ff', '#9b5de5', '#ff6fa8']), size: rand(4, 7), vx: rand(-90, 90), vy: rand(-90, -10), g: 260, vr: rand(-12, 12), life: 1, max: 1, grow: 1 });
    case 'embers':   return P({ shape: 'ember', color: pick(['#ff7a2f', '#ffb13d', '#ffd84a']), size: rand(2, 4), vy: rand(-70, -30), g: -30, life: 0.7, max: 0.7 });
    case 'snow':     return P({ shape: 'flake', color: '#9ad8f5', size: rand(5, 8), vy: rand(10, 30), g: 25, vr: rand(-2, 2), life: 1.2, max: 1.2, grow: 1 });
    case 'notes':    return P({ shape: 'note', color: pick(['#9b5de5', '#4fa3ff', '#ff6fa8', '#2f9e44']), size: rand(8, 11), vy: rand(-50, -30), vr: rand(-1, 1), life: 0.9, max: 0.9, grow: 1 });
  }
  return null;
}

/** Hat on a monster. Drawn in the monster's local space (0,0 = centre). */
function drawHat(kind, r, fx, fy) {
  const top = -r * 0.92;
  ctx.save();
  switch (kind) {
    case 'party': {
      ctx.save(); ctx.translate(r * 0.1, top + r * 0.1); ctx.rotate(0.18);
      ctx.beginPath(); ctx.moveTo(-r * 0.45, 0); ctx.lineTo(r * 0.45, 0); ctx.lineTo(0, -r * 1.05); ctx.closePath();
      ctx.fillStyle = '#ff6fa8'; ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#ffd84a'; for (let i = 0; i < 3; i++) ctx.fillRect(-r, -r * (0.25 + i * 0.32), r * 2, r * 0.12); ctx.restore();
      ctx.beginPath(); ctx.moveTo(-r * 0.45, 0); ctx.lineTo(r * 0.45, 0); ctx.lineTo(0, -r * 1.05); ctx.closePath(); outline(2);
      ctx.beginPath(); ctx.arc(0, -r * 1.08, r * 0.16, 0, TAU); ctx.fillStyle = '#4fa3ff'; ctx.fill(); outline(1.8);
      ctx.restore(); break;
    }
    case 'tophat': {
      ctx.beginPath(); ctx.ellipse(0, top + r * 0.12, r * 0.72, r * 0.16, 0, 0, TAU); ctx.fillStyle = '#26262f'; ctx.fill(); outline(2);
      rrect(-r * 0.45, top - r * 0.75, r * 0.9, r * 0.85, 3); ctx.fillStyle = '#26262f'; ctx.fill(); outline(2);
      ctx.fillStyle = '#e84a5f'; ctx.fillRect(-r * 0.45, top - r * 0.08, r * 0.9, r * 0.16);
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(-r * 0.35, top - r * 0.7, r * 0.12, r * 0.6);
      break;
    }
    case 'shades': {
      const ey = -r * 0.14 + fy * r * 0.1, ex = fx * r * 0.12, er = r * 0.32;
      for (const s of [-1, 1]) { rrect(ex + s * r * 0.36 - er, ey - er * 0.7, er * 2, er * 1.4, er * 0.5); ctx.fillStyle = '#1b1b24'; ctx.fill(); outline(1.8);
        ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(ex + s * r * 0.36 - er * 0.6, ey - er * 0.45, er * 0.5, er * 0.25); }
      ctx.beginPath(); ctx.moveTo(ex - r * 0.1, ey - er * 0.3); ctx.lineTo(ex + r * 0.1, ey - er * 0.3); outline(2.5, '#1b1b24');
      break;
    }
    case 'santa': {
      ctx.save(); ctx.translate(0, top + r * 0.12);
      ctx.beginPath(); ctx.moveTo(-r * 0.62, 0); ctx.quadraticCurveTo(-r * 0.3, -r * 1.1, r * 0.55, -r * 0.75); ctx.quadraticCurveTo(r * 0.5, -r * 0.3, r * 0.62, 0); ctx.closePath();
      ctx.fillStyle = '#e84a5f'; ctx.fill(); outline(2);
      rrect(-r * 0.7, -r * 0.14, r * 1.4, r * 0.3, r * 0.15); ctx.fillStyle = '#fff'; ctx.fill(); outline(1.8);
      ctx.beginPath(); ctx.arc(r * 0.6, -r * 0.72, r * 0.17, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); outline(1.8);
      ctx.restore(); break;
    }
    case 'viking': {
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * r * 0.55, top + r * 0.2); ctx.quadraticCurveTo(s * r * 1.15, top - r * 0.1, s * r * 1.0, top - r * 0.75);
        ctx.quadraticCurveTo(s * r * 0.85, top - r * 0.15, s * r * 0.4, top + r * 0.05); ctx.closePath(); ctx.fillStyle = '#fff7e3'; ctx.fill(); outline(1.8);
      }
      ctx.beginPath(); ctx.arc(0, top + r * 0.35, r * 0.7, Math.PI, 0); ctx.closePath();
      const g = ctx.createLinearGradient(0, top - r * 0.4, 0, top + r * 0.35); g.addColorStop(0, '#e2e8ee'); g.addColorStop(1, '#8f9dab'); ctx.fillStyle = g; ctx.fill(); outline(2);
      ctx.fillStyle = '#c99a00'; ctx.fillRect(-r * 0.7, top + r * 0.22, r * 1.4, r * 0.13);
      break;
    }
  }
  ctx.restore();
}
