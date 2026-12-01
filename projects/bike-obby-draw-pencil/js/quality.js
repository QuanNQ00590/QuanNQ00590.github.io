// Görüntü kalitesi: 'auto' (cihaza göre), 'high', 'low' + oyun sırasında kare hızına göre çözünürlük ayarı.
// Düşük kalite: gölge yok, kenar yumuşatma yok, arka plan detayı ~yarı, daha az parçacık, düşük çözünürlük.

export const PROFILES = {
  high: { name: 'high', antialias: true, shadows: true, shadowSize: 2048, maxDpr: 2, density: 1, particles: 1200, snow: 900 },
  low: { name: 'low', antialias: false, shadows: false, shadowSize: 1024, maxDpr: 1.25, density: 0.45, particles: 500, snow: 350 },
};

export function detectQuality() {
  const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 8;
  const small = Math.min(screen.width, screen.height) < 700;
  if (mem <= 4 || cores <= 4 || (touch && (small || cores <= 6))) return 'low';
  return 'high';
}

export const resolveQuality = (pref) => PROFILES[pref === 'high' || pref === 'low' ? pref : detectQuality()];

// Kare hızı 48'in altına düşerse piksel oranını azaltır, 57'nin üstünde kalırsa geri artırır.
export class DprGovernor {
  constructor(renderer, maxDpr) {
    this.r = renderer; this.max = Math.min(maxDpr, window.devicePixelRatio || 1);
    this.dpr = this.max; this.frames = 0; this.acc = 0; this.cool = 3;
  }
  apply() { this.r.setPixelRatio(this.dpr); this.r.setSize(innerWidth, innerHeight, false); }
  update(dt) {
    if (dt > 0.25) return;                           // sekme dönüşü gibi uzun duraklamaları sayma
    this.frames++; this.acc += dt; this.cool -= dt;
    if (this.acc < 1.5) return;
    const fps = this.frames / this.acc;
    this.frames = 0; this.acc = 0;
    if (this.cool > 0) return;
    if (fps < 48 && this.dpr > 0.7) { this.dpr = Math.max(0.7, this.dpr - 0.15); this.apply(); this.cool = 2; }
    else if (fps > 57 && this.dpr < this.max) { this.dpr = Math.min(this.max, this.dpr + 0.1); this.apply(); this.cool = 4; }
  }
}
