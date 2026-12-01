// Canvas ile üretilen dokular (harici görsel yok → tek dosya derlemesi sunucusuz çalışır).
import * as THREE from 'three';
import { C } from './palette.js';

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

function canvasTex(size, draw, { repeat = true, h = size } = {}) {
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = h;
  draw(cv.getContext('2d'), size, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.userData.shared = true;   // önbellekteki ortak doku: bölüm değişince silinmez
  return t;
}

const shade = (hex, k) => {
  const c = new THREE.Color(hex);
  const hsl = {}; c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l + k)));
  return '#' + c.getHexString();
};

// Roblox plastik tuğla ön yüz: 2 m × 2 m döşeme, 1 m yüksekliğinde 2 sıra, 2 m'lik tuğlalar (alt sıra 1 m kaydırılmış).
// Her tuğlada üstte parlak kenar, altta hafif gölge → cilalı plastik hissi.
function brickFront(ctx, S, col) {
  const h = S / 2;
  const brick = (x, y, w, tone) => {
    ctx.fillStyle = shade(col, tone); ctx.fillRect(x, y, w, h);
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(255,255,255,0.34)'); g.addColorStop(0.12, 'rgba(255,255,255,0.08)');
    g.addColorStop(0.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  };
  brick(0, 0, S, 0.02);
  brick(-h, h, S, -0.02); brick(h, h, S, -0.02);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(0, h - 2, S, 4); ctx.fillRect(0, 0, S, 2); ctx.fillRect(0, S - 2, S, 2);
  ctx.fillRect(0, 0, 3, h); ctx.fillRect(h - 2, h, 4, h);
}

// Çıtçıtlı (stud) üst yüz: 2 m'de 4×4 çıtçıt
function studTop(ctx, S, col) {
  ctx.fillStyle = shade(col, 0.03); ctx.fillRect(0, 0, S, S);
  const n = 4, cell = S / n, R = cell * 0.3;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const cx = (i + 0.5) * cell, cy = (j + 0.5) * cell;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.arc(cx + 3, cy + 3, R, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = shade(col, 0.06); ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, R - 3, Math.PI * 1.0, Math.PI * 1.6); ctx.stroke();
  }
}

// Türk çinisi: 1 m'lik karolar — lacivert bordür, 8 yapraklı çiçek, kırmızı göbek, köşelerde turkuaz daireler
function ciniFront(ctx, S) {
  const t = S / 2;
  ctx.fillStyle = C.part.cini; ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x = i * t, y = j * t, cx = x + t / 2, cy = y + t / 2;
    ctx.strokeStyle = '#1d4fb8'; ctx.lineWidth = 5; ctx.strokeRect(x + 7, y + 7, t - 14, t - 14);
    ctx.fillStyle = '#1d4fb8';
    for (let k = 0; k < 8; k++) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(k * Math.PI / 4);
      ctx.beginPath(); ctx.ellipse(0, -t * 0.19, t * 0.065, t * 0.15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#16bdb5';
    for (let k = 0; k < 8; k++) {
      const a = (k + 0.5) * Math.PI / 4;
      ctx.beginPath(); ctx.arc(cx + Math.sin(a) * t * 0.25, cy - Math.cos(a) * t * 0.25, t * 0.035, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#e8403c'; ctx.beginPath(); ctx.arc(cx, cy, t * 0.075, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#16bdb5';
  for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) { ctx.beginPath(); ctx.arc(i * t, j * t, t * 0.13, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, 0, S, 2); ctx.fillRect(0, t - 1, S, 2); ctx.fillRect(0, 0, 2, S); ctx.fillRect(t - 1, 0, 2, S);
}

// Buz blok: açık mavi zemin, beyaz çatlak çizgileri, parlak yansıma şeritleri, üstünde kar saçağı
function iceFront(ctx, S) {
  const g = ctx.createLinearGradient(0, 0, S, S);
  g.addColorStop(0, '#c9f1ff'); g.addColorStop(0.5, '#9fe3ff'); g.addColorStop(1, '#7fd2ff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  const r = rng(9);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    let x = r() * S, y = r() * S; ctx.beginPath(); ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 60; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(r() * S, 0); ctx.rotate(0.5); ctx.fillRect(0, -20, 14, S * 1.6); ctx.restore(); }
  ctx.fillStyle = 'rgba(40,120,200,0.18)'; ctx.fillRect(0, S / 2 - 2, S, 4); ctx.fillRect(S / 2 - 2, 0, 4, S);
}

let cache = null;
export function makeTextures() {
  if (cache) return cache;
  const T = {};
  T.part = {};
  for (const [k, col] of Object.entries(C.part)) {
    const front = k === 'cini' ? ciniFront : k === 'ice' ? iceFront : (ctx, S) => brickFront(ctx, S, col);
    T.part[k] = { front: canvasTex(256, (ctx, S) => front(ctx, S)), top: canvasTex(128, (ctx, S) => studTop(ctx, S, k === 'ice' ? C.part.snow : col)) };
  }
  // Neon kill brick: parlak kırmızı + yavaş kayan açık şeritler
  T.neon = canvasTex(128, (ctx, S) => {
    ctx.fillStyle = C.neon; ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 4; i++) {
      const g = ctx.createLinearGradient(i * S / 4, 0, i * S / 4 + S / 4, 0);
      g.addColorStop(0, 'rgba(255,170,185,0)'); g.addColorStop(0.5, 'rgba(255,170,185,0.35)'); g.addColorStop(1, 'rgba(255,170,185,0)');
      ctx.fillStyle = g; ctx.fillRect(i * S / 4, 0, S / 4, S);
    }
  });
  // Şelale: aşağı akan açık mavi çizgiler
  T.water = canvasTex(64, (ctx, S, H) => {
    ctx.fillStyle = 'rgba(80,200,255,0.85)'; ctx.fillRect(0, 0, S, H);
    const r = rng(5);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.5})`;
      ctx.fillRect((r() * S) | 0, (r() * H) | 0, 2 + (r() * 3 | 0), 12 + r() * 50);
    }
  }, { h: 256 });
  // Kontrol noktası ışık sütunu: altta opak, yukarı doğru saydam
  T.beam = canvasTex(8, (ctx, S, H) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0.9)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, H);
  }, { repeat: false, h: 128 });
  // SpawnLocation zemin logosu: halka + onay işareti
  T.spawn = canvasTex(128, (ctx, S) => {
    ctx.clearRect(0, 0, S, S);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(S / 2, S / 2, S * 0.38, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(S * 0.32, S * 0.52); ctx.lineTo(S * 0.45, S * 0.65); ctx.lineTo(S * 0.7, S * 0.36); ctx.stroke();
  }, { repeat: false });
  // Yumuşak ışıma (parçacıklar)
  T.glow = canvasTex(64, (ctx, S) => {
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  }, { repeat: false });
  // Karakter yüzü: kocaman yuvarlak gözler + gülümseme
  T.face = canvasTex(256, (ctx, S) => {
    ctx.clearRect(0, 0, S, S);
    const eye = (x) => {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(x, 104, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.arc(x + 6, 108, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 10, 102, 5, 0, Math.PI * 2); ctx.fill();
    };
    eye(88); eye(172);
    ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(130, 158, 38, 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();
    ctx.fillStyle = 'rgba(255,120,90,0.45)';
    ctx.beginPath(); ctx.ellipse(54, 162, 18, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(206, 162, 18, 10, 0, 0, Math.PI * 2); ctx.fill();
  }, { repeat: false });
  cache = T;
  return T;
}

// Kutunun UV'lerini metre cinsinden ölçekle: doku her zaman aynı fiziksel boyutta tekrar etsin
export function boxUVMeters(geo, w, h, d, texMeters = 2) {
  const uv = geo.getAttribute('uv');
  // BoxGeometry yüz sırası: +x, -x, +y, -y, +z, -z (her biri 4 köşe)
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const [su, sv] = dims[f];
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, uv.getX(i) * su / texMeters, uv.getY(i) * sv / texMeters);
    }
  }
  uv.needsUpdate = true;
  return geo;
}
