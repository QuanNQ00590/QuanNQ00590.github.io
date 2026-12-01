// Bölüm motoru: veri → 3B mesh + planck gövdeleri + etkileşimler (kill brick, trambolin, hayalet blok, kontrol noktası, sandık…).
// Bölümler elle tek tek çizilmez: test edilmiş ENGEL ŞABLONLARI (her birinin ölçüleri botla doğrulandı) tohumlu rastgele
// sırayla birbirine bağlanır. Her engelden sonra kontrol noktalı bir dinlenme platformu gelir (altın kazanılır).
import * as THREE from 'three';
import { C } from './palette.js';
import { makeTextures, boxUVMeters, rng } from './textures.js';
import { lam, makeCheckpoint, makeStar, makeSpring, makeTrophy, makeChevrons, makeBalloon, makeChest, disposeObject } from './models.js';
import { t } from './i18n.js';

const pl = window.planck;
const Vec2 = pl.Vec2;
export const DEPTH = 2.4;   // yol genişliği (z)

// ===================== Bölüm tanımları =====================
// sections: şablon sayısı (en hızlı oyunda ~10 dk olacak şekilde bot süresine göre ayarlandı)
export const CHAPTERS = [
  {
    id: 'sky', theme: 'sky', seed: 101, sections: 104,
    parts: ['green', 'cyan', 'purple', 'pink', 'blue', 'teal'], accent: ['orange', 'yellow', 'lime'], ceiling: 'pink', ramp: 'pink',
    ghost: ['pink', 'purple', 'orange', 'lime', 'yellow', 'blue', 'pink'], stairs: ['orange', 'yellow', 'lime', 'teal', 'blue', 'purple'],
    intro: ['bridge', 'jumps', 'wallRamp', 'pit', 'stairs', 'drop', 'bridge', 'jumps', 'laser', 'ghost', 'rampSpring', 'mover'],
    weights: { bridge: 3, jumps: 2, wallRamp: 2, pit: 2, stairs: 2, ghost: 1.5, rampSpring: 1, springUp: 1, slide: 1.5, mover: 1.8, tunnel: 1.5, wallJump: 1.5, drop: 1.2, killBlocks: 1.5, laser: 2.2 },
    coin: 20, chestCoins: 150,
  },
  {
    id: 'cappadocia', theme: 'cappadocia', seed: 202, sections: 96,
    parts: ['terracotta', 'turquoise', 'lapis', 'rose'], accent: ['cini', 'sunset'], ceiling: 'cini', ramp: 'rose',
    ghost: ['rose', 'sunset', 'turquoise', 'lapis', 'terracotta', 'sunset', 'rose'], stairs: ['cini'],
    intro: ['bridge', 'jumps', 'pit', 'stairs', 'drop', 'bridge', 'lift', 'updraft', 'ghost', 'slide', 'springUp', 'mover'],
    weights: { bridge: 3, jumps: 2, wallRamp: 1.5, pit: 2, stairs: 2, ghost: 1.5, rampSpring: 1, springUp: 1.2, slide: 1.8, mover: 1.5, tunnel: 1.5, wallJump: 1.5, drop: 1.2, killBlocks: 1.5, lift: 2.0, updraft: 2.0 },
    lift: 'balloonLift', coin: 25, chestCoins: 200,
  },
  {
    id: 'ice', theme: 'ice', seed: 303, sections: 106,
    parts: ['snow', 'frost', 'violet', 'mint'], accent: ['berry', 'ice'], ceiling: 'ice', ramp: 'frost',
    ghost: ['ice', 'mint', 'frost', 'violet', 'berry', 'ice', 'mint'], stairs: ['ice', 'frost', 'snow'],
    intro: ['bridge', 'jumps', 'pit', 'icyRun', 'stairs', 'drop', 'bridge', 'crumble', 'lift', 'killBlocks', 'slide', 'ghost'],
    weights: { bridge: 3, jumps: 1.8, wallRamp: 1.5, pit: 2, stairs: 1.8, ghost: 1.5, rampSpring: 1, springUp: 1.2, slide: 1.8, mover: 1.5, tunnel: 1.5, wallJump: 1.5, drop: 1.2, killBlocks: 1.8, lift: 1.6, icyRun: 2.0, crumble: 2.0 },
    lift: 'gondolaLift', coin: 30, chestCoins: 250,
  },
];
CHAPTERS.forEach(ch => { ch.build = (L) => generate(L, ch); });

// ===================== Açık platform takibi =====================
// Pist tek parça kutulardan oluşur: "açık" platform uzatılır (flat), bir boşluk gelince kapatılıp yenisi açılır (land).
// Böylece aynı yükseklikte yan yana iki kutu (tekerleğin takıldığı ek yeri) oluşmaz.
class Track {
  constructor(L) { this.L = L; }
  open(x, y, h, color, ice = false) { this.px = this.x = x; this.y = y; this.h = h; this.color = color; this.ice = ice; }
  flat(len) { this.x += len; }
  close() { if (this.x - this.px > 0.05) this.L.plat(this.px, this.x, this.y, this.h, this.color, this.ice); }
  land(x, y, h = 1.4, color = this.color, ice = false) { this.close(); this.open(x, y, h, color, ice); }
}

// ===================== Engel şablonları =====================
// Her şablon: açık platformun ucundan (S.x, S.y) başlar, engeli kurar, iniş platformunu açar.
// dy: yükseklik değişimi (üretici pisti belli bir yükseklik aralığında tutmak için kullanır)
// L.bot(pts): test botunun çizeceği çizgi (oyuncuya görünmez). first: şablon bölümde ilk kez mi → öğretici etiket
const TEMPLATES = {
  bridge: {
    tier: 1, ink: 74,
    dy: [-2, 1.5],
    run(L, S, R, D, first) {
      const g = Math.min(13.8, 9 + S.stage * 0.6 + R() * 2.5), dy = R.pick(S.y > 14 ? [-2, -1, 0] : S.y < -2 ? [0, 1, 1.5] : [-2, -1, 0, 0, 1, 1.5]);
      const x = S.x, y = S.y;
      if (R() < 0.5) L.kill(x + 0.5, x + g - 0.5, Math.min(y, y + dy) - 5.5);
      L.hint([[x, y], [x + g, y + dy]]); L.bot([[x - 0.4, y + 0.05], [x + g + 0.4, y + dy + 0.05]]);
      L.star(x + g / 2, y + dy / 2 + 1.5);
      if (first) L.label(x + g / 2, y + 4.2, 'lb.bridge');
      S.land(x + g, y + dy, 1.4, R.color());
    },
  },
  jumps: {
    tier: 1, ink: 0,
    dy: [0, 0],
    run(L, S, R, D, first) {
      const n = Math.min(3, 1 + (R() * (2 + S.stage * 0.5) | 0)), acc = R.pick(D.accent);
      for (let i = 0; i < n; i++) {
        // bloklar arası 13 m: hızlı bisiklet ilk bloktan atlayınca ikincinin üstüne şahlanarak inmesin
        S.flat(i === 0 ? 5 : 13);
        L.block(S.x, S.y, 1.2, 1.1, acc);
        if (i === 0) { L.star(S.x + 0.6, S.y + 2.8); if (first) L.label(S.x, S.y + 3.8, 'lb.jumps'); }
        S.flat(1.2);
      }
      S.flat(5);
    },
  },
  wallRamp: {
    tier: 1, ink: 50,
    dy: [3.6, 3.6],
    run(L, S, R, D, first) {
      S.flat(9.5);
      const x = S.x, y = S.y;
      L.hint([[x - 8.5, y], [x, y + 3.6]]); L.bot([[x - 8.8, y + 0.05], [x + 0.3, y + 3.66]]);
      if (first) L.label(x - 5, y + 6.2, 'lb.wallRamp');
      S.land(x, y + 3.6, 5.6, R.color());
    },
  },
  pit: {
    tier: 1, ink: 76,
    dy: [-1, 2],
    run(L, S, R, D, first) {
      const x = S.x, y = S.y, g = 13 + S.stage * 0.2 + R() * 0.8, dy = R.pick(S.y > 14 ? [-1, 0] : [-1, 0, 0, 2]);
      L.kill(x + 0.5, x + g - 0.5, Math.min(y, y + dy) - 5.8);
      L.hint([[x, y], [x + g, y + dy]]); L.bot([[x - 0.2, y + 0.05], [x + g + 0.2, y + dy + 0.05]]);
      L.star(x + g * 0.35, y + 1.6); L.star(x + g * 0.65, y + dy * 0.6 + 1.6);
      if (first) L.label(x + g / 2, y + 4.4, 'lb.pit');
      S.land(x + g, y + dy, dy > 0 ? 4 : 1.4, R.color());
    },
  },
  stairs: {
    tier: 1, ink: 0,
    dy: [3.6, 6.3],
    run(L, S, R, D, first) {
      const n = S.y > 12 ? 3 : 3 + (R() * 4 | 0), x = S.x, y = S.y;
      for (let i = 0; i < n; i++) L.block(x + i * 3, y - 2, 3, (i + 1) * 0.9 + 2, D.stairs[(i + (R() * 2 | 0)) % D.stairs.length]);
      L.star(x + n * 1.5 + 0.5, y + n * 0.45 + 2.4);
      if (first) L.label(x + n * 1.5, y + n + 4, 'lb.stairs');
      S.land(x + 3 * n, y + (n + 1) * 0.9, 3, R.color());
    },
  },
  ghost: {
    tier: 2, ink: 0,
    dy: [0, 0],
    run(L, S, R, D, first) {
      const x = S.x, y = S.y;
      L.ghostRow(x, x + 14, y, D.ghost);
      L.star(x + 7, y + 1.9);
      if (first) L.label(x + 7, y + 3.8, 'lb.ghost');
      S.land(x + 14, y, 3, R.color());
    },
  },
  rampSpring: {
    tier: 2, ink: 0,
    dy: [1.2, 1.2], rest: 26,
    run(L, S, R, D, first) {
      const x = S.x, y = S.y;
      L.ramp(x, y, x + 10, y - 4.8, D.ramp);
      L.plat(x + 10, x + 18, y - 4.8, 2, R.pick(D.accent));
      L.spring(x + 13.5, y - 4.8, 18);
      if (first) L.label(x + 13.5, y - 0.6, 'lb.rampSpring');
      S.land(x + 19, y + 1.2, 3, R.color());
    },
  },
  springUp: {
    tier: 2, ink: 0,
    dy: [6, 6], rest: 26,
    run(L, S, R, D, first) {
      S.flat(3.5); L.spring(S.x, S.y, 18);
      if (first) L.label(S.x, S.y + 4.3, 'lb.springUp');
      S.flat(4.5);
      const x = S.x, y = S.y;
      S.land(x + 1, y + 6, 3, R.color());
    },
  },
  slide: {
    tier: 2, ink: 87,
    dy: [-6, -6],
    run(L, S, R, D, first) {
      const x = S.x, y = S.y;
      L.kill(x + 0.5, x + 15.5, y - 11.7);
      L.hint([[x, y], [x + 16, y - 6]]); L.bot([[x - 0.2, y + 0.05], [x + 16.2, y - 5.95]]);
      L.star(x + 4, y - 0.1); L.star(x + 12, y - 3.1);
      if (first) L.label(x + 8, y + 3.5, 'lb.slide');
      S.land(x + 16, y - 6, 2, R.color());
    },
  },
  mover: {
    tier: 2, ink: 93,
    dy: [0, 0],
    run(L, S, R, D, first) {
      const x = S.x, y = S.y;
      L.mover(x + 3, y, 4, 9, 0, 4.2, R.pick(D.accent));
      L.bot([[x - 0.2, y + 0.05], [x + 18.2, y + 0.05]]);
      L.star(x + 9, y + 1.8);
      if (first) L.label(x + 9, y + 3.8, 'lb.mover');
      S.land(x + 18, y, 3, R.color());
    },
  },
  tunnel: {
    tier: 3, ink: 74,
    dy: [0, 0],
    run(L, S, R, D, first) {
      const x = S.x, y = S.y;
      L.block(x - 2, y + 3.2, 18, 1.2, D.ceiling);
      L.kill(x + 0.5, x + 13.5, y - 2.8);
      L.hint([[x, y], [x + 14, y]]); L.bot([[x - 0.2, y + 0.05], [x + 14.2, y + 0.05]]);
      L.star(x + 4, y + 1.4); L.star(x + 10, y + 1.4);
      if (first) L.label(x + 7, y + 6.2, 'lb.tunnel');
      S.land(x + 14, y, 3, R.color());
    },
  },
  wallJump: {
    tier: 3, ink: 37,
    dy: [0, 0],
    run(L, S, R, D, first) {
      S.flat(8);
      const a = S.x, y = S.y;
      L.hint([[a, y], [a + 6, y + 3.2]]); L.bot([[a - 0.3, y + 0.05], [a + 6.1, y + 3.25]]);
      L.killWall(a + 7.3, y, 0.9, 1.9);
      L.star(a + 7.8, y + 4.7);
      if (first) L.label(a + 6, y + 6.2, 'lb.wallJump');
      S.flat(7.3 + 0.9 + 4);
    },
  },
  drop: {
    tier: 1, ink: 0,
    dy: [-4.5, -3],
    run(L, S, R, D, first) {
      const x = S.x, d = 3 + R() * 1.5;
      if (first) L.label(x + 2, S.y + 3, 'lb.drop');
      S.land(x, S.y - d, 1.4, R.color());
    },
  },
  killBlocks: {
    tier: 2, ink: 0,
    dy: [0, 0],
    run(L, S, R, D, first) {
      const n = S.stage >= 2 && R() < 0.6 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        // bloklar arası 15 m: en hızlı bisiklet bile (13 m/s) ilkinin üstünden atlayıp inince ikincisi için tekrar zıplayabilsin
        S.flat(i === 0 ? 6.5 : 15);
        L.killWall(S.x, S.y, 0.9, 0.7);
        if (i === 0) { L.star(S.x + 0.45, S.y + 2.6); if (first) L.label(S.x, S.y + 3.8, 'lb.killBlocks'); }
        S.flat(0.9);
      }
      S.flat(6.5);
    },
  },
  lift: {
    tier: 2, ink: 0,
    dy: [6.2, 6.2], only: (D) => !!D.lift,
    run(L, S, R, D, first) {
      S.flat(2);
      const x = S.x, y = S.y;
      L[D.lift](x + 0.2, y, 3.6, 6.2, LIFT.period);
      if (first) L.label(x + 2, y + (D.lift === 'balloonLift' ? 13.6 : 10.6), 'lb.' + D.lift);
      S.land(x + 4, y + 6.2, 7.2, R.color());
    },
  },
  icyRun: {
    tier: 2, ink: 0,
    dy: [-1.5, -1.5], only: (D) => D.id === 'ice',
    run(L, S, R, D, first) {
      const x = S.x, y = S.y - 1.5;
      S.land(x, y, 1.4, 'ice', true);
      S.flat(9);
      if (first) L.label(S.x - 3, y + 3.6, 'lb.icyRun');
      L.killWall(S.x, y, 0.9, 0.7);
      L.star(S.x + 0.45, y + 2.6);
      S.flat(0.9 + 8);
    },
  },
  // Gökyüzü: yanıp sönen lazer kapı — kırmızıyken geçilmez, sönünce hızla geç
  laser: {
    tier: 2, ink: 0, dy: [0, 0], only: (D) => D.id === 'sky',
    run(L, S, R, D, first) {
      S.flat(9);
      L.laser(S.x, S.y, R() * 3);
      if (first) L.label(S.x, S.y + 4.2, 'lb.laser');
      L.star(S.x + 3, S.y + 1.2);
      S.flat(9);
    },
  },
  // Kapadokya: sıcak hava bacası — boşluğun üstünde yukarı iten sıcak hava, bisikleti üst platforma taşır
  updraft: {
    tier: 2, ink: 0, dy: [4.5, 4.5], only: (D) => D.id === 'cappadocia',
    run(L, S, R, D, first) {
      S.flat(6);
      const x = S.x, y = S.y;
      L.updraft(x, y, 9, 4.5);
      if (first) L.label(x + 4.5, y + 9.5, 'lb.updraft');
      L.star(x + 4.5, y + 4.2);
      S.land(x + 9, y + 4.5, 5.4, R.color());
    },
  },
  // Buz Dağı: çöken buz köprü — üstüne basınca kısa süre sonra düşer, durma!
  crumble: {
    tier: 2, ink: 0, dy: [0, 0], only: (D) => D.id === 'ice',
    run(L, S, R, D, first) {
      const x = S.x, y = S.y, n = 6 + (S.stage >= 3 ? 2 : 0);
      L.kill(x + 0.5, x + n * 2.4 - 0.5, y - 7);
      L.crumbleRow(x, y, n);
      if (first) L.label(x + n * 1.2, y + 3.8, 'lb.crumble');
      L.star(x + n * 1.2, y + 1.6);
      S.land(x + n * 2.4, y, 3, R.color());
    },
  },
};

// Lazer kapı zamanlaması (s): 1.1 sn yanık, 1.9 sn sönük (son 0.45 sn sarı uyarı)
export const LASER = { on: 1.1, period: 3.0 };

// Asansör zamanlaması (s): altta bekle → çık → üstte bekle → in. Kapı, alttaki beklemenin son 0.9 sn'si hariç açık.
export const LIFT = { bottom: 2.6, up: 2.2, top: 2.2, down: 2.0, get period() { return this.bottom + this.up + this.top + this.down; } };
function liftK(ph) {
  const s = (u) => u * u * (3 - 2 * u), L = LIFT;
  if (ph < L.bottom) return 0;
  if (ph < L.bottom + L.up) return s((ph - L.bottom) / L.up);
  if (ph < L.bottom + L.up + L.top) return 1;
  return 1 - s((ph - L.bottom - L.up - L.top) / L.down);
}

// ===================== Bölüm üretici =====================
export const STAGES = 5;
function generate(L, D) {
  const rand = rng(D.seed);
  const R = () => rand();
  R.pick = (arr) => arr[(rand() * arr.length) | 0];
  const S = new Track(L);
  S.stage = 0;
  let lastColor = D.parts[0];
  R.color = () => { let c; do { c = R.pick(D.parts); } while (c === lastColor && D.parts.length > 1); return (lastColor = c); };

  // --- başlangıç
  S.open(-8, 0, 1.4, D.parts[0]);
  L.cp(0, 0);
  L.label(5, 3.8, 'hello.' + D.id);
  L.arrow(10, 2.2);
  L.star(8, 1.2); L.star(10.5, 1.2);
  S.flat(24);

  const perStage = Math.ceil(D.sections / STAGES);
  const seen = new Set();
  let prev = null, sinceChest = 0, chestId = 0, inkLeft = 0;   // inkLeft > 0: önceki şablondan sonra kontrol noktası yok (kombo)
  const allowed = (name) => {
    const t = TEMPLATES[name];
    if (!t || (t.only && !t.only(D))) return false;
    const [lo, hi] = t.dy;
    if (S.y + hi > 22 || S.y + lo < -6) return false;
    if (inkLeft > 0 && (t.ink > inkLeft || t.rest || name === 'lift')) return false;
    return true;
  };
  for (let i = 0; i < D.sections; i++) {
    S.stage = Math.min(STAGES - 1, Math.floor(i / perStage));
    const stageEnd = (i + 1) % perStage === 0 || i === D.sections - 1;
    const finalStage = S.stage === STAGES - 1;
    let name = inkLeft > 0 ? null : D.intro[i];
    if (!name || !allowed(name)) {
      // etap ilerledikçe zor şablonlar açılır ve ağırlaşır; yüksekteyken inişler, alçaktayken çıkışlar öne çıkar
      const maxTier = S.stage === 0 ? 1 : S.stage === 1 ? 2 : 3;
      const pool = Object.entries(D.weights).filter(([n]) => n !== prev && allowed(n) && TEMPLATES[n].tier <= maxTier).map(([n, w]) => {
        const t = TEMPLATES[n], mid = (t.dy[0] + t.dy[1]) / 2;
        const bias = S.y > 12 ? (mid < 0 ? 2 : mid > 0 ? 0.4 : 1) : S.y < 2 ? (mid > 0 ? 1.8 : mid < 0 ? 0.5 : 1) : 1;
        const hard = t.tier === 3 ? 1 + S.stage * 0.35 : t.tier === 1 ? Math.max(0.5, 1.3 - S.stage * 0.2) : 1;
        return [n, w * bias * hard];
      });
      let r = rand() * pool.reduce((a, [, w]) => a + w, 0);
      name = pool[0][0];
      for (const [n, w] of pool) { if ((r -= w) <= 0) { name = n; break; } }
    }
    const t = TEMPLATES[name];
    if (finalStage && stageEnd) L.finaleBanner(S.x + 2, S.y);
    t.run(L, S, R, D, !seen.has(name));
    seen.add(name); prev = name;
    L.sectionNames.push(name);

    // --- kombo: 4. etaptan sonra bazen iki engel arası kontrol noktası yok (toplam mürekkep 100'ü aşmayacak şekilde)
    const usedInk = inkLeft > 0 ? 90 - inkLeft + t.ink : t.ink;
    if (inkLeft > 0) inkLeft = 0;
    else if (S.stage >= 3 && !stageEnd && !t.rest && name !== 'lift' && t.ink <= 55 && rand() < 0.35) {
      inkLeft = 90 - usedInk;
      S.flat(6);
      continue;
    }

    // --- dinlenme platformu: kontrol noktası (+altın), bazen yıldızlar ve ödül sandığı
    sinceChest++;
    const chest = !stageEnd && sinceChest >= 6 + (rand() * 3 | 0);
    const rest = Math.max(t.rest || 0, chest ? 16 : stageEnd ? 14 : Math.max(8, 10 + rand() * 5 - S.stage * 0.6));
    S.flat(3);
    L.cp(S.x, S.y, stageEnd ? S.stage + 1 : 0);
    if (chest) { L.chest(S.x + 7, S.y, chestId++); sinceChest = 0; }
    else if (rand() < 0.5) { L.star(S.x + 4, S.y + 1.2); L.star(S.x + 5.5, S.y + 1.2); }
    S.flat(rest - 3);
  }
  // --- bitiş
  S.flat(18);
  L.finish(S.x, S.y);
  S.flat(26);
  S.close();
}

// ===================== Motor =====================
export class Level {
  constructor(world, scene, chapter, hooks = {}) {
    this.world = world; this.scene = scene; this.hooks = hooks;
    this.T = makeTextures();
    this.group = new THREE.Group(); scene.add(this.group);
    this.bodies = [];
    this.cps = []; this.stars = []; this.labels = []; this.hints = []; this.texts = [];
    this.springs = []; this.ghosts = []; this.movers = []; this.lavas = [];
    this.platforms = [];   // arka plan truss destekleri için: { x0, x1, top, bottom }
    this.chests = []; this.botStrokes = []; this.sectionNames = [];
    this.lasers = []; this.updrafts = []; this.crumbles = []; this.stages = [];
    this.neonMat = new THREE.MeshLambertMaterial({ map: this.T.neon, emissive: C.neon, emissiveIntensity: 0.8 });
    this.color = 'blue';
    this.finishX = 0; this.minY = 0; this.maxX = 0;
    this.time = 0;
    this.events = [];
    chapter.build(this);
    // etaplar: [başlangıç kp, bitiş kp]
    let from = 0;
    for (const c of this.cps) if (c.stageEnd) { this.stages.push({ n: c.stageEnd, from, to: c.idx, x0: this.cps[from].x, x1: c.x }); from = c.idx; }
    this._contacts();
  }

  _body(opts = {}) {
    const b = this.world.createBody({ type: 'static', ...opts });
    this.bodies.push(b);
    return b;
  }
  _track(x0, x1, y) { this.minY = Math.min(this.minY, y); this.maxX = Math.max(this.maxX, x1); }

  // Roblox parçası: ön/yan yüzler plastik tuğla, üst yüz çıtçıtlı
  _boxMesh(w, h, d, mat) {
    const geo = boxUVMeters(new THREE.BoxGeometry(w, h, d), w, h, d, 2);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  _mat(color) {
    this._mats ??= {};
    if (this._mats[color]) return this._mats[color];
    const t = this.T.part[color] || this.T.part.white;
    const side = new THREE.MeshLambertMaterial({ map: t.front }), top = new THREE.MeshLambertMaterial({ map: t.top });
    // BoxGeometry yüz sırası: +x, -x, +y(üst), -y, +z(ön), -z
    return this._mats[color] = [side, side, top, side, side, side];
  }

  // ice: kaygan buz zemin (düşük sürtünme)
  plat(x0, x1, y, h = 1.4, color = this.color, ice = false) {
    const w = x1 - x0;
    this.platforms.push({ x0, x1, top: y, bottom: y - h });
    const m = this._boxMesh(w, h, DEPTH, this._mat(color));
    m.position.set(x0 + w / 2, y - h / 2, 0); this.group.add(m);
    const b = this._body();
    b.createFixture(pl.Box(w / 2, h / 2, Vec2(x0 + w / 2, y - h / 2)), { friction: ice ? 0.05 : 0.9, userData: { type: 'ground', ice } });
    this._track(x0, x1, y - h);
    return m;
  }

  block(x0, y0, w, h, color = this.color) {
    if (w >= 2.5) this.platforms.push({ x0, x1: x0 + w, top: y0 + h, bottom: y0 });
    const m = this._boxMesh(w, h, DEPTH, this._mat(color));
    m.position.set(x0 + w / 2, y0 + h / 2, 0); this.group.add(m);
    const b = this._body();
    b.createFixture(pl.Box(w / 2, h / 2, Vec2(x0 + w / 2, y0 + h / 2)), { friction: 0.9, userData: { type: 'ground' } });
    this._track(x0, x0 + w, y0);
    return m;
  }

  ramp(x0, y0, x1, y1, color = 'pink', th = 0.6) {
    const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
    const nx = -Math.sin(a) * th / 2, ny = Math.cos(a) * th / 2;   // üst yüzey çizgi üzerinde
    const cx = (x0 + x1) / 2 - nx, cy = (y0 + y1) / 2 - ny;
    const m = this._boxMesh(L + 0.2, th, DEPTH * 0.9, this._mat(color));
    m.position.set(cx, cy, 0); m.rotation.z = a; this.group.add(m);
    const b = this._body();
    b.createFixture(pl.Box(L / 2 + 0.1, th / 2, Vec2(cx, cy), a), { friction: 0.9, userData: { type: 'ground' } });
    this._track(Math.min(x0, x1), Math.max(x0, x1), Math.min(y0, y1));
  }

  // Neon kırmızı kill brick zemini (Roblox)
  kill(x0, x1, y, h = 0.7) {
    const w = x1 - x0;
    this.platforms.push({ x0, x1, top: y, bottom: y - h });
    const mat = this.neonMat;
    const m = this._boxMesh(w, h, DEPTH, mat);
    m.position.set(x0 + w / 2, y - h / 2, 0); this.group.add(m);
    const b = this._body();
    b.createFixture(pl.Box(w / 2, h / 2, Vec2(x0 + w / 2, y - h / 2)), { userData: { type: 'kill' } });
    this.lavas.push({ m, mat, x0, x1, y });
    this._track(x0, x1, y - h);
  }

  killWall(x, y0, w, h) {
    const mat = this.neonMat;
    const m = this._boxMesh(w, h, DEPTH, mat);
    m.position.set(x + w / 2, y0 + h / 2, 0); this.group.add(m);
    const b = this._body();
    b.createFixture(pl.Box(w / 2, h / 2, Vec2(x + w / 2, y0 + h / 2)), { userData: { type: 'kill' } });
    this.lavas.push({ m, mat, x0: x, x1: x + w, y: y0 + h, wall: true });
  }

  ghostRow(x0, x1, y, colors, h = 1.2) {
    const n = colors.length, w = (x1 - x0) / n;
    colors.forEach((c, i) => {
      const [side, , top] = this._mat(c);
      const f = side.clone(), tp = top.clone();
      f.transparent = tp.transparent = true;
      const mat = [f, tp];
      const m = this._boxMesh(w - 0.06, h, DEPTH, [f, f, tp, f, f, f]);
      const cx = x0 + w * i + w / 2;
      m.position.set(cx, y - h / 2, 0); this.group.add(m);
      const b = this._body();
      const g = { m, mat, b, t: -1, off: 0, cx, cy: y - h / 2 };
      b.createFixture(pl.Box(w / 2 - 0.03, h / 2, Vec2(cx, y - h / 2)), { friction: 0.9, userData: { type: 'ghost', g } });
      this.ghosts.push(g);
    });
    this._track(x0, x1, y - h);
  }

  // profile: 'sine' (gidip gelir) ya da 'dwell' (asansör: altta bekler → çıkar → üstte bekler → iner)
  mover(x0, y, w, dx, dy, period, color = 'orange', h = 0.9, profile = 'sine') {
    const m = this._boxMesh(w, h, DEPTH, this._mat(color));
    this.group.add(m);
    const b = this._body({ type: 'kinematic', position: Vec2(x0 + w / 2, y - h / 2) });
    b.createFixture(pl.Box(w / 2, h / 2), { friction: 1.0, userData: { type: 'ground' } });
    const mv = { m, b, ox: x0 + w / 2, oy: y - h / 2, dx, dy, period, profile, prev: null, cur: null };
    mv.prev = mv.cur = { x: mv.ox, y: mv.oy };
    m.position.set(mv.ox, mv.oy, 0);
    this.movers.push(mv);
    this._track(x0, x0 + w + dx, y - h);
    return mv;
  }

  // Asansör kapısı: sepet aşağıda beklerken kalkar, sepet giderken iner → hızla gelen bisiklet boşluğa düşmez
  _liftGate(mv, x, y) {
    const b = this._body();
    b.createFixture(pl.Box(0.08, 0.75, Vec2(x, y + 0.75)), { friction: 0.2, userData: { type: 'gate' } });
    const g = new THREE.Group(); g.position.set(x, y, 1.0); this.group.add(g);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.8, 0.22), lam('#eef3f8')); post.position.y = 0.9; g.add(post);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff3040' })); lamp.position.y = 1.95; g.add(lamp);
    const arm = new THREE.Group(); arm.position.y = 1.2; g.add(arm);
    for (let i = 0; i < 5; i++) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.12), lam(i % 2 ? '#ffffff' : '#ff3040'));
      seg.position.y = -0.15 - i * 0.24; arm.add(seg);
    }
    arm.rotation.z = 0;
    mv.gate = { b, x, arm, lamp, open: 0 };
  }
  static liftPhase(mv, t) { return ((t % mv.period) + mv.period) % mv.period; }

  // Sıcak hava balonu asansörü: sepet (hareketli platform) + üstünde balon + halatlar. y = en alttaki üst yüzey
  balloonLift(x0, y, w, dy, period) {
    const mv = this.mover(x0, y, w, 0, dy, period, 'terracotta', 0.7, 'dwell');
    mv.lift = true;
    this._liftGate(mv, x0 - 0.1, y);
    const deco = new THREE.Group();
    const env = makeBalloon('#ff4f7b', '#ffd21a', 0, { basket: false });
    env.scale.setScalar(2.4); env.position.y = 7.4; deco.add(env);
    const rope = lam('#6b4a2e');
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1, 0.06), rope);
      const a = new THREE.Vector3(sx * w * 0.45, 0.35, sz * 1.05), b = new THREE.Vector3(sx * 0.9, 5.0, sz * 0.9);
      r.position.copy(a).lerp(b, 0.5); r.scale.y = a.distanceTo(b);
      r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      deco.add(r);
    }
    // sepet kenarları (hasır rengi)
    const wick = lam('#b9824a');
    for (const sz of [-1.15, 1.15]) { const e = new THREE.Mesh(new THREE.BoxGeometry(w, 0.45, 0.12), wick); e.position.set(0, 0.2, sz); deco.add(e); }
    this.group.add(deco);
    mv.deco = deco; mv.decoY = 0.35;
    return mv;
  }

  // Buz Dağı teleferiği: kabin (hareketli platform) + direkler + çatı + makara, üstte sabit çelik halat
  gondolaLift(x0, y, w, dy, period) {
    const mv = this.mover(x0, y, w, 0, dy, period, 'frost', 0.7, 'dwell');
    mv.lift = true;
    this._liftGate(mv, x0 - 0.1, y);
    const deco = new THREE.Group();
    const red = lam('#ff4a5a'), white = lam('#eef3f8'), steel = lam('#6f7c92');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.0, 0.1), white); p.position.set(sx * w * 0.47, 1.85, sz * 1.15); deco.add(p);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.28, 2.7), red); roof.position.y = 3.45; deco.add(roof);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.52, 0.1, 2.72), white); stripe.position.y = 3.3; deco.add(stripe);
    for (const sz of [-1.15, 1.15]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.1), red); rail.position.set(0, 1.1, sz); deco.add(rail); }
    const hanger = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 0.14), steel); hanger.position.y = 4.9; deco.add(hanger);
    const pulley = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.1, 8, 20), steel); pulley.position.y = 6.3; deco.add(pulley);
    this.group.add(deco);
    const cable = new THREE.Mesh(new THREE.BoxGeometry(0.06, 40, 0.06), lam('#3d4452'));
    cable.position.set(x0 + w / 2, y + dy + 6.6 + 20 - 6.2, 0); this.group.add(cable);
    mv.deco = deco; mv.decoY = 0.35;
    return mv;
  }

  // Ödül sandığı: üstünde durunca 3 sn geri sayım → ödüllü reklam paneli (main.js)
  chest(x, y, id) {
    const vis = makeChest(); vis.position.set(x, y, -0.55); vis.rotation.y = -0.25; this.group.add(vis);
    this.chests.push({ x, y, id, vis, t: 0, opened: false, declined: false });
  }

  bot(pts) { this.botStrokes.push({ cp: this.cps.length - 1, pts }); }

  spring(x, y, power = 16) {
    // zemine gömülü: yan yüzüne çarpıp hız kesilmez, üstünden geçen tekerlek algılayıcıyı tetikler
    const vis = makeSpring(); vis.position.set(x, y - 0.6, 0); this.group.add(vis);
    const b = this._body();
    const s = { vis, x, y, power, k: 0, cool: 0 };
    b.createFixture(pl.Box(0.9, 0.5, Vec2(x, y + 0.3)), { isSensor: true, userData: { type: 'spring', s } });
    this.springs.push(s);
  }

  // stageEnd: bu kontrol noktası kaçıncı etabın sonu (0 = sıradan)
  cp(x, y, stageEnd = 0) {
    const idx = this.cps.length;
    const flag = makeCheckpoint(idx === 0);
    flag.position.set(x, y, 0); this.group.add(flag);
    const b = this._body();
    b.createFixture(pl.Box(0.6, 2.5, Vec2(x, y + 2.5)), { isSensor: true, userData: { type: 'cp', idx } });
    this.cps.push({ x, y, flag, idx, stageEnd });
    if (stageEnd) this._stageArch(x, y, stageEnd);
  }

  // Etap sonu kemeri: iki renkli direk + dama bayrak şeridi + etap numarası
  _stageArch(x, y, n) {
    const g = new THREE.Group(); g.position.set(x - 1.2, y, 0); this.group.add(g);
    const cols = ['#ff4fa8', '#ffd21a', '#27c8ff', '#3fd84a', '#9c5cff'];
    for (const z of [-DEPTH / 2 - 0.35, DEPTH / 2 + 0.35]) {
      for (let k = 0; k < 5; k++) { const seg = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.1, 0.38), lam(cols[(k + n) % 5])); seg.position.set(0, 0.55 + k * 1.1, z); g.add(seg); }
    }
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
    const ctx = cv.getContext('2d');
    for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { ctx.fillStyle = (i + j) % 2 ? '#20224a' : '#ffffff'; ctx.fillRect(i * 16, j * 16, 16, 16); }
    ctx.fillStyle = '#ffd21a'; ctx.beginPath(); ctx.arc(128, 32, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#20224a'; ctx.font = '700 44px Fredoka, Arial Black, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(n), 128, 34);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.MeshBasicMaterial({ map: tex });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, DEPTH + 1.3), [lam('#20224a'), lam('#20224a'), lam('#fff'), lam('#fff'), face, lam('#fff')]);
    bar.position.set(0, 6.1, 0); g.add(bar);
    bar.userData.tex = tex;
  }

  // Final etabı: dev pankart (dile göre FİNAL/FINAL/ФИНАЛ) + havai fişek noktası (main.js fişekleri patlatır)
  finaleBanner(x, y) {
    this.finaleX = x;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    const ctx = cv.getContext('2d');
    const draw = () => {
      const gr = ctx.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, '#ff4fa8'); gr.addColorStop(0.5, '#ffd21a'); gr.addColorStop(1, '#27c8ff');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, 512, 128);
      ctx.font = '700 96px Fredoka, Arial Black, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.lineWidth = 14; ctx.strokeStyle = '#20224a'; ctx.strokeText(t('banner.final'), 256, 70); ctx.fillStyle = '#ffffff'; ctx.fillText(t('banner.final'), 256, 70);
    };
    draw();
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    // yazı tipi (Kiril dahil) yüklenince yeniden çiz; dil değişince Level.redrawTexts aynı işlevi çağırır
    const refresh = () => document.fonts?.load('700 96px "Fredoka"', t('banner.final')).then(() => { draw(); tex.needsUpdate = true; }).catch(() => {});
    refresh();
    this.texts.push(refresh);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    m.position.set(x, y + 9, -3); this.group.add(m);
    for (const dx of [-4.6, 4.6]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 9, 0.3), lam('#eef3f8')); p.position.set(x + dx, y + 4.5, -3); this.group.add(p); }
    this.label(x, y + 11.5, 'lb.finale');
  }

  // Lazer kapı: iki direk arasında belli aralıklarla yanan ölümcül ışın (çarpışma kontrolü step içinde)
  laser(x, y, phase) {
    const g = new THREE.Group(); g.position.set(x, y, 0); this.group.add(g);
    const post = lam('#eef3f8');
    const lamps = [];
    for (const z of [-DEPTH / 2 - 0.25, DEPTH / 2 + 0.25]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.34, 3.2, 0.34), post); p.position.set(0, 1.6, z); g.add(p);
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff2340' })); l.position.set(0, 3.35, z); g.add(l); lamps.push(l);
    }
    const beamMat = new THREE.MeshBasicMaterial({ color: '#ff2340', transparent: true, opacity: 0.75, depthWrite: false });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.9, DEPTH + 0.5), beamMat); beam.position.y = 1.5; g.add(beam);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.9, DEPTH + 0.3), new THREE.MeshBasicMaterial({ color: '#ff6f80', transparent: true, opacity: 0.2, depthWrite: false })); glow.position.y = 1.5; g.add(glow);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.03, DEPTH), new THREE.MeshBasicMaterial({ color: '#ffd21a' })); stripe.position.set(0, 0.02, 0); g.add(stripe);
    this.lasers.push({ x, y, phase, on: true, beam, glow, lamps });
  }
  static laserOn(t, phase) { return ((t + phase) % LASER.period) < LASER.on; }

  // Sıcak hava bacası: boşluk + dipte ızgaralı ocak + yükselen ısı sütunu
  updraft(x, y, w, rise) {
    this.kill(x + 0.5, x + w - 0.5, y - 8);
    const g = new THREE.Group(); g.position.set(x + w / 2, y, 0); this.group.add(g);
    const grill = new THREE.Mesh(new THREE.BoxGeometry(w - 1.5, 0.5, DEPTH), lam('#5a3a22')); grill.position.y = -7.4; g.add(grill);
    const flames = [];
    for (let i = 0; i < 5; i++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.6, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffb02e' : '#ff5a1a', transparent: true, opacity: 0.85 }));
      f.position.set(-w / 2 + 1.4 + i * (w - 2.8) / 4, -6.5, 0); g.add(f); flames.push(f);
    }
    const cv = document.createElement('canvas'); cv.width = 32; cv.height = 128;
    const ctx = cv.getContext('2d');
    const gr = ctx.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,150,40,0.55)'); gr.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 32, 128);
    for (let i = 0; i < 10; i++) { ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect((i * 7) % 30, (i * 37) % 128, 2, 30); }
    const tex = new THREE.CanvasTexture(cv); tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
    const col = new THREE.Mesh(new THREE.BoxGeometry(w - 1.2, 15, DEPTH * 0.8), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    col.position.y = 0; g.add(col);
    // tavan: tekerlekler üst platformun kenarını rahatça aşsın (şasi merkezi tekerlek altından ~0.8 m yukarıda)
    this.updrafts.push({ x0: x + 0.6, x1: x + w - 0.2, y0: y - 8, top: y + rise + 3.2, flames, tex });
    this._track(x, x + w, y - 8);
  }

  // Çöken buz köprü: üstüne basılınca 0.35 sn sonra düşen, 4 sn sonra geri gelen buz bloklar
  crumbleRow(x0, y, n) {
    const w = 2.4, h = 0.9;
    for (let i = 0; i < n; i++) {
      const cx = x0 + w * i + w / 2;
      const [side, , top] = this._mat('ice');
      const f = side.clone(), tp = top.clone(); f.transparent = tp.transparent = true;
      const m = this._boxMesh(w - 0.08, h, DEPTH, [f, f, tp, f, f, f]);
      m.position.set(cx, y - h / 2, 0); this.group.add(m);
      const b = this._body();
      const c = { m, mat: [f, tp], b, t: -1, cx, cy: y - h / 2 };
      b.createFixture(pl.Box(w / 2 - 0.04, h / 2, Vec2(cx, y - h / 2)), { friction: 0.6, userData: { type: 'crumble', c } });
      this.crumbles.push(c);
    }
    this._track(x0, x0 + w * n, y - h);
  }

  star(x, y) {
    const m = makeStar(); m.position.set(x, y, 0); this.group.add(m);
    const b = this._body();
    const s = { m, x, y, taken: false, b, idx: this.stars.length };
    b.createFixture(pl.Circle(Vec2(x, y), 0.55), { isSensor: true, userData: { type: 'star', s } });
    this.stars.push(s);
  }

  finish(x, y) {
    this.finishX = x;
    const tr = makeTrophy(); tr.scale.setScalar(1.6); tr.position.set(x + 3, y, -0.2); this.group.add(tr);
    this.trophy = tr;
    // dama desenli bitiş kemeri
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 32;
    const ctx = cv.getContext('2d');
    for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { ctx.fillStyle = (i + j) % 2 ? '#1b1b1b' : '#ffffff'; ctx.fillRect(i * 8, j * 8, 8, 8); }
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const banner = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1, DEPTH + 1), [lam('#1b1b1b'), lam('#1b1b1b'), lam('#fff'), lam('#fff'), new THREE.MeshLambertMaterial({ map: tex }), lam('#fff')]);
    banner.position.set(x, y + 4.6, 0); this.group.add(banner);
    for (const z of [-DEPTH / 2 - 0.3, DEPTH / 2 + 0.3]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 0.3), lam(C.part.pink)); p.position.set(x, y + 2.5, z); this.group.add(p);
    }
    const b = this._body();
    b.createFixture(pl.Box(0.5, 4, Vec2(x, y + 4)), { isSensor: true, userData: { type: 'finish' } });
    banner.castShadow = true; tr.castShadow = true;
  }

  label(x, y, key) { this.labels.push({ x, y, key }); }

  arrow(x, y) {
    const a = makeChevrons(); a.position.set(x, y, -0.4); this.group.add(a);
    (this.arrows ??= []).push(a);
  }

  // Noktalı çizim ipucu: "buraya çiz" diye nabız gibi atan beyaz boncuklar
  hint(pts) {
    const geo = new THREE.SphereGeometry(0.14, 10, 8);
    const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95 });
    const g = new THREE.Group(); g.userData.mat = mat; g.userData.x = pts[0][0]; g.userData.pts = pts;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
      const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / 0.6));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        const d = new THREE.Mesh(geo, mat);
        d.position.set(ax + (bx - ax) * t, ay + (by - ay) * t + 0.08, 0.9); d.userData.k = k;
        g.add(d);
      }
    }
    this.group.add(g); this.hints.push(g);
  }

  // ---------- temas ----------
  _contacts() {
    const onBegin = (ct) => {
      const fa = ct.getFixtureA(), fb = ct.getFixtureB();
      const ua = fa.getUserData() || {}, ub = fb.getUserData() || {};
      const bike = ua.type === 'bike' ? ua : ub.type === 'bike' ? ub : null;
      if (!bike) return;
      const other = bike === ua ? ub : ua;
      if (bike.part === 'head' && other.type !== 'kill' && other.type !== 'star' && other.type !== 'cp' && other.type !== 'finish') return;
      this.events.push({ other, part: bike.part });
    };
    this.world.on('begin-contact', onBegin);
    this._onBegin = onBegin;
  }

  // Fizik adımı sonrası olayları işle (dünya kilitliyken gövde değiştirilemez)
  step(dt, bike) {
    this.time += dt;
    for (const mv of this.movers) {
      // hedef konuma bir adımda varacak hız → kinematik gövde sarsıntısız izler
      const kn = mv.profile === 'dwell' ? liftK(Level.liftPhase(mv, this.time + dt)) : Math.sin(((this.time + dt) / mv.period) * Math.PI * 2) * 0.5 + 0.5;
      const p = mv.b.getPosition();
      mv.b.setLinearVelocity(Vec2((mv.ox + mv.dx * kn - p.x) / dt, (mv.oy + mv.dy * kn - p.y) / dt));
      mv.prev = mv.cur; mv.cur = { x: p.x, y: p.y };
      if (mv.gate) {
        const open = Level.liftPhase(mv, this.time) < LIFT.bottom - 0.9;
        const g = mv.gate, near = bike && Math.abs(bike.pos.x - g.x) < 1.4;
        // kapanırken bisiklet kapının içindeyse bekle (gövdeyi itip fırlatmasın)
        if (open && g.b.isActive()) g.b.setActive(false);
        else if (!open && !g.b.isActive() && !near) g.b.setActive(true);
      }
    }
    for (const e of this.events.splice(0)) {
      const o = e.other;
      switch (o.type) {
        case 'kill': this.hooks.onKill?.('lava'); break;
        case 'cp': this.hooks.onCheckpoint?.(this.cps[o.idx]); break;
        case 'star': if (!o.s.taken) { o.s.taken = true; this.hooks.onStar?.(o.s); } break;
        case 'finish': this.hooks.onFinish?.(); break;
        case 'spring':
          if (e.part === 'head' || o.s.cool > 0) break;
          if (bike && !bike.crashed) {
            const dir = Math.sign(bike.vel.x) || 1;
            for (const b of bike.bodies()) { const v = b.getLinearVelocity(); b.setLinearVelocity(Vec2(dir * Math.max(4, Math.abs(v.x)), o.s.power)); }
            bike.sinceGround = 99; o.s.cool = 0.4;
            o.s.k = 1; this.hooks.onSpring?.(o.s);
          }
          break;
        case 'ghost': if (o.g.t < 0) { o.g.t = 0; this.hooks.onGhost?.(o.g); } break;
        case 'crumble': if (o.c.t < 0 && e.part !== 'head') { o.c.t = 0; this.hooks.onCrumble?.(o.c); } break;
      }
    }
    for (const g of this.ghosts) {
      if (g.t < 0) continue;
      g.t += dt;
      if (g.t > 0.5 && g.b.isActive()) g.b.setActive(false);
      if (g.t > 3.2) {
        // bisiklet içindeyse geri gelme
        const p = bike?.pos;
        if (!p || Math.abs(p.x - g.cx) > 2.2 || Math.abs(p.y - g.cy) > 2.2) { g.b.setActive(true); g.t = -1; }
      }
    }
    for (const s of this.springs) { s.k = Math.max(0, s.k - dt * 3); s.cool -= dt; }
    // lazer: yanıkken ışın bisikletin gövde aralığıyla kesişirse ölüm
    for (const lz of this.lasers) {
      lz.on = Level.laserOn(this.time, lz.phase);
      if (lz.on && bike && !bike.crashed) {
        const rx = bike.rw.getPosition().x - bike.def.phys.R, fx = bike.fw.getPosition().x + bike.def.phys.R;
        if (fx > lz.x - 0.1 && rx < lz.x + 0.1 && bike.pos.y < lz.y + 3.2) this.hooks.onKill?.('laser');
      }
    }
    // sıcak hava: bölgedeki bisiklet yukarı itilir (tepe noktasına kadar)
    if (bike && !bike.crashed) {
      const p = bike.pos;
      for (const u of this.updrafts) {
        if (p.x > u.x0 && p.x < u.x1 && p.y > u.y0 && p.y < u.top) {
          for (const b of bike.bodies()) { const v = b.getLinearVelocity(); if (v.y < 8) b.setLinearVelocity(Vec2(v.x, Math.min(8, v.y + 48 * dt))); }
          bike.sinceGround = 99;
        }
      }
    }
    for (const c of this.crumbles) {
      if (c.t < 0) continue;
      c.t += dt;
      if (c.t > 0.35 && c.b.isActive()) c.b.setActive(false);
      if (c.t > 4) {
        const p = bike?.pos;
        if (!p || Math.abs(p.x - c.cx) > 2.4 || Math.abs(p.y - c.cy) > 2.4) { c.b.setActive(true); c.t = -1; }
      }
    }
    for (const s of this.stars) if (s.taken && s.b.isActive()) s.b.setActive(false);
  }

  resetDynamic() {
    for (const g of this.ghosts) { g.t = -1; g.b.setActive(true); }
    for (const c of this.crumbles) { c.t = -1; c.b.setActive(true); }
    this.events.length = 0;
  }

  render(t, dt, alpha, camX = 0) {
    const near = (x) => Math.abs(x - camX) < 70;
    for (const mv of this.movers) {
      mv.m.position.set(mv.prev.x + (mv.cur.x - mv.prev.x) * alpha, mv.prev.y + (mv.cur.y - mv.prev.y) * alpha, 0);
      if (mv.deco) { mv.deco.position.set(mv.m.position.x, mv.m.position.y + mv.decoY, 0); mv.deco.rotation.z = Math.sin(t * 0.8) * 0.02; }
      if (mv.gate) {
        const g = mv.gate, target = g.b.isActive() ? 0 : 1;
        g.open += (target - g.open) * Math.min(1, dt * 6);
        g.arm.rotation.z = g.open * 1.5; g.lamp.material.color.set(g.b.isActive() ? '#ff3040' : '#46f06a');
      }
    }
    for (const g of this.ghosts) {
      let op = 1, shake = 0;
      if (g.t >= 0) {
        if (g.t < 0.5) { shake = Math.sin(g.t * 80) * 0.05; op = 1 - g.t * 0.6; }
        else if (g.t < 3.2) op = Math.max(0.12, 0.7 - (g.t - 0.5) * 2);
        else op = 0.12;
      }
      for (const m of g.mat) { m.opacity = op; m.depthWrite = op > 0.9; }
      g.m.position.x = g.cx + shake;
    }
    for (const s of this.stars) {
      if (!near(s.x)) continue;
      if (s.taken) {
        if (s.m.visible) { s.m.scale.multiplyScalar(1 - dt * 6); s.m.position.y += dt * 4; if (s.m.scale.x < 0.05) s.m.visible = false; }
      } else {
        s.m.rotation.y = t * 2.4 + s.idx; s.m.position.y = s.y + Math.sin(t * 3 + s.idx) * 0.12;
      }
    }
    for (const s of this.springs) s.vis.userData.bounce(Math.sin(s.k * Math.PI) * s.k);
    for (const lz of this.lasers) {
      if (!near(lz.x)) continue;
      const on = Level.laserOn(this.time, lz.phase), warn = !on && ((this.time + lz.phase) % LASER.period) > LASER.period - 0.45;
      lz.beam.visible = on; lz.glow.visible = on || warn;
      lz.glow.material.opacity = on ? 0.22 + Math.sin(t * 40) * 0.08 : 0.1 + Math.sin(t * 30) * 0.08;
      for (const l of lz.lamps) l.material.color.set(on ? '#ff2340' : warn ? '#ffd21a' : '#46f06a');
    }
    for (const u of this.updrafts) {
      if (!near(u.x0)) continue;
      u.tex.offset.y = -t * 1.2;
      u.flames.forEach((f, i) => { f.scale.set(1, 0.8 + Math.abs(Math.sin(t * 9 + i * 1.7)) * 0.7, 1); });
    }
    for (const c of this.crumbles) {
      if (!near(c.cx)) continue;
      let op = 1, dy = 0, shake = 0;
      if (c.t >= 0) {
        if (c.t < 0.35) shake = Math.sin(c.t * 90) * 0.06;
        else if (c.t < 4) { const k = c.t - 0.35; dy = -10 * k * k; op = Math.max(0, 1 - k * 0.9); }
        else op = 0;
      }
      c.m.position.set(c.cx + shake, c.cy + dy, 0); c.m.visible = op > 0.02;
      for (const m of c.mat) { m.opacity = op; m.depthWrite = op > 0.9; }
    }
    for (const c of this.cps) if (near(c.x)) c.flag.userData.animate(t + c.idx * 0.3);
    for (const c of this.chests) if (near(c.x)) c.vis.userData.animate(t, c.t > 0 && !c.opened);
    this.neonMat.map.offset.x = t * 0.12; this.neonMat.emissiveIntensity = 0.75 + Math.sin(t * 4) * 0.2;
    for (const h of this.hints) {
      if (!near(h.userData.x)) continue;
      h.userData.mat.opacity = 0.7 + Math.sin(t * 4) * 0.25;
      for (const d of h.children) d.scale.setScalar(0.8 + 0.35 * Math.max(0, Math.sin(t * 5 - d.userData.k * 0.5)));
    }
    if (this.arrows) for (const a of this.arrows) a.userData.animate(t);
    if (this.trophy) this.trophy.rotation.y = t * 1.2;
  }

  // dil değişince tuvale çizilen yazıları (final pankartı vb.) yeni dille yeniden çiz
  redrawTexts() { for (const f of this.texts) f(); }

  dispose() {
    this.world.off('begin-contact', this._onBegin);
    for (const b of this.bodies) this.world.destroyBody(b);
    this.scene.remove(this.group);
    disposeObject(this.group);
    this.neonMat.dispose();
    this.texts.length = 0;
  }
}
