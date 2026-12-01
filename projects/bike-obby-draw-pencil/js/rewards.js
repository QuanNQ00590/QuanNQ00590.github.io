// Günlük ödül (7 günlük seri) ve Şans Çarkı (günde 1 bedava + reklamla 3 ek çevirme).
// Arayüz: #daily ve #wheel ekranları (index.html). Ödüller main.js'teki cüzdan fonksiyonlarıyla verilir.
import { t } from './i18n.js';

export const DAILY = [
  { coins: 50 }, { coins: 100 }, { coins: 150 }, { stars: 10 }, { coins: 300 }, { coins: 400 }, { coins: 600, stars: 25 },
];
// ağırlıklı dilimler (renk + ödül)
export const WHEEL = [
  { coins: 50, w: 22, color: '#27c8ff' }, { stars: 10, w: 14, color: '#ffd21a' }, { coins: 100, w: 18, color: '#ff4fa8' },
  { coins: 250, w: 9, color: '#3fd84a' }, { stars: 25, w: 6, color: '#ff9a1f' }, { coins: 75, w: 18, color: '#9c5cff' },
  { coins: 500, w: 4, color: '#ff3b5c' }, { trail: true, w: 9, color: '#17d6b4' },
];

const today = () => new Date().toISOString().slice(0, 10);
const yesterday = () => new Date(Date.now() - 864e5).toISOString().slice(0, 10);

// HTML döner (emoji yerine oyunun SVG ikonları → her cihazda aynı görünür)
const ico = (id) => `<svg class="pi"><use href="#i-${id}"/></svg>`;
export function prizeText(p) {
  const parts = [];
  if (p.coins) parts.push(`${p.coins}${ico('coin')}`);
  if (p.stars) parts.push(`${p.stars}${ico('star')}`);
  if (p.trailName) parts.push(`${p.trailName}${ico('sparkle')}`);
  else if (p.trail) parts.push(`${t('tab.trails')}${ico('sparkle')}`);
  return parts.join(' + ');
}

function star(ctx, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = '#ffd21a'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round'; ctx.stroke();
}
function sparkle(ctx, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * 0.3 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill();
}

export class Rewards {
  // ctx: { save, persist, give(prize) → açıklama, ads: (demo) => Promise<boolean>, sound, toast, $ }
  constructor(ctx) { this.c = ctx; this.spinning = false; this.angle = 0; }

  // ---------- günlük ----------
  dailyState() {
    const s = this.c.save.daily ??= { last: null, streak: 0 };
    const td = today();
    const claimed = s.last === td;
    const day = claimed ? s.streak : (s.last === yesterday() ? (s.streak + 1) % DAILY.length : 0);
    return { claimed, day };
  }
  canClaimDaily() { return !this.dailyState().claimed; }

  renderDaily() {
    const { claimed, day } = this.dailyState(), $ = this.c.$;
    const grid = $('dailyGrid'); grid.replaceChildren();
    DAILY.forEach((p, i) => {
      const el = document.createElement('div');
      el.className = 'dcell' + (i < day || (claimed && i === day) ? ' done' : '') + (i === day && !claimed ? ' today' : '') + (i === DAILY.length - 1 ? ' big' : '');
      el.innerHTML = `<small>${t('daily.day', { n: i + 1 })}</small><b>${prizeText(p)}</b>`;
      grid.appendChild(el);
    });
    $('btnClaim').hidden = claimed; $('btnClaim2x').hidden = claimed; $('dailyDone').hidden = !claimed;
  }
  async claimDaily(double) {
    const st = this.dailyState(); if (st.claimed) return;
    if (double && !(await this.c.ads())) { this.c.toast(t('ad.fail')); return; }
    const p = DAILY[st.day], k = double ? 2 : 1;
    this.c.give({ coins: (p.coins || 0) * k, stars: (p.stars || 0) * k });
    Object.assign(this.c.save.daily, { last: today(), streak: st.day });
    this.c.persist();
    this.c.sound.chestOpen();
    this.renderDaily();
  }

  // ---------- çark ----------
  wheelState() {
    const s = this.c.save.wheel ??= { last: null, ads: 0 };
    if (s.last !== today()) return { free: true, adsLeft: 3 };
    return { free: false, adsLeft: Math.max(0, 3 - (s.ads || 0)) };
  }
  drawWheel() {
    const cv = this.c.$('wheelCanvas'), ctx = cv.getContext('2d'), R = cv.width / 2;
    const total = WHEEL.reduce((a, p) => a + 1, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    WHEEL.forEach((p, i) => {
      const a0 = (i / total) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / total) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(R, R); ctx.arc(R, R, R - 8, a0, a1); ctx.closePath();
      ctx.fillStyle = p.color; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      ctx.save(); ctx.translate(R, R); ctx.rotate((a0 + a1) / 2);
      ctx.fillStyle = '#ffffff'; ctx.font = '700 30px Fredoka, Arial Rounded MT Bold, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(32,34,74,.5)'; ctx.shadowOffsetY = 3; ctx.shadowBlur = 0;
      const label = p.trail ? '' : String(p.stars || p.coins);
      ctx.fillText(label, R - 70, 0);
      // simge: altın = sarı daire, yıldız = 5 köşe, iz = pırıltı
      ctx.shadowColor = 'transparent';
      ctx.translate(R - 48, 0);
      if (p.trail) { ctx.translate(-40, 0); sparkle(ctx, 26); }
      else if (p.stars) star(ctx, 16);
      else { ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fillStyle = '#ffd21a'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fillStyle = '#ffae00'; ctx.fill(); }
      ctx.restore();
    });
    ctx.beginPath(); ctx.arc(R, R, 34, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.beginPath(); ctx.arc(R, R, 22, 0, Math.PI * 2); ctx.fillStyle = '#ff4fa8'; ctx.fill();
  }
  renderWheel() {
    const st = this.wheelState(), $ = this.c.$;
    $('btnSpin').hidden = !st.free; $('btnSpinAd').hidden = st.free || st.adsLeft <= 0;
    $('wheelMsg').textContent = !st.free && st.adsLeft <= 0 ? t('wheel.tomorrow') : '';
  }
  async spin(withAd) {
    if (this.spinning) return;
    const st = this.wheelState();
    if (!st.free && !withAd) return;
    if (withAd) { if (st.adsLeft <= 0) return; if (!(await this.c.ads())) { this.c.toast(t('ad.fail')); return; } }
    const s = this.c.save.wheel;
    if (s.last !== today()) { s.last = today(); s.ads = 0; }
    if (withAd) s.ads = (s.ads || 0) + 1;
    this.c.persist();
    // ağırlıklı seçim → hedef açıya dönüş animasyonu
    let r = Math.random() * WHEEL.reduce((a, p) => a + p.w, 0), idx = 0;
    for (let i = 0; i < WHEEL.length; i++) { if ((r -= WHEEL[i].w) <= 0) { idx = i; break; } }
    const seg = 360 / WHEEL.length, target = 360 * 5 + (360 - (idx + 0.5) * seg);
    this.spinning = true;
    const cv = this.c.$('wheelCanvas');
    this.angle = (this.angle % 360);
    cv.style.transition = 'none'; cv.style.transform = `rotate(${this.angle}deg)`;
    void cv.offsetWidth;
    this.angle = target;
    cv.style.transition = 'transform 4s cubic-bezier(.12,.72,.18,1)'; cv.style.transform = `rotate(${target}deg)`;
    this.c.sound.click();
    const ticks = setInterval(() => this.c.sound.click(), 180);
    await new Promise(ok => setTimeout(ok, 4100));
    clearInterval(ticks);
    this.spinning = false;
    const desc = this.c.give(WHEEL[idx]);
    this.c.sound.chestOpen();
    this.renderWheel();
    this.c.$('wheelMsg').innerHTML = t('wheel.won', { prize: desc });
  }
}
