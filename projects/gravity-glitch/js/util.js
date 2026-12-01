'use strict';
window.GG = window.GG || {};
(function () {
  const GG = window.GG;

  GG.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  GG.lerp = (a, b, t) => a + (b - a) * t;
  GG.hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  GG.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // Physics constants shared by the game, the level builder and the QA solver.
  GG.PHYS = { G: 3400, FLIPV: 200, MAXV: 1500, PS: 30, FLOOR: 340, CEIL: 60, SPK: 22, H: 1 / 120 };
  // Time needed to travel `d` pixels after a flip.
  GG.flipTime = (d) => (d <= 0 ? 0 : (-GG.PHYS.FLIPV + Math.sqrt(GG.PHYS.FLIPV * GG.PHYS.FLIPV + 2 * GG.PHYS.G * d)) / GG.PHYS.G);

  GG.DIFFS = ['easy', 'medium', 'hard'];
  GG.LEVELS_PER = 10;

  // Bucketed spatial index along x.
  GG.Grid = class {
    constructor(size) { this.s = size || 256; this.m = new Map(); this.q = 0; }
    add(o, x0, x1) {
      for (let i = Math.floor(x0 / this.s), e = Math.floor(x1 / this.s); i <= e; i++) {
        let a = this.m.get(i); if (!a) this.m.set(i, (a = [])); a.push(o);
      }
    }
    query(x0, x1) {
      const out = [], q = ++this.q;
      for (let i = Math.floor(x0 / this.s), e = Math.floor(x1 / this.s); i <= e; i++) {
        const a = this.m.get(i); if (!a) continue;
        for (let j = 0; j < a.length; j++) { const o = a[j]; if (o._q !== q) { o._q = q; out.push(o); } }
      }
      return out;
    }
    prune(x) { for (const k of [...this.m.keys()]) if ((k + 1) * this.s < x) this.m.delete(k); }
  };

  // ---------- save data ----------
  const KEY = 'gravity_glitch_save_v1';
  GG.save = {
    d: null,
    def() { return { coins: 0, skin: 'glitch', owned: ['glitch'], lv: { easy: [], medium: [], hard: [] }, endlessBest: 0, music: true, sfx: true, tab: 'easy', tutorialDone: false }; },
    load() {
      let d = null;
      try { const s = GG.sdk.getItem(KEY); if (s) d = JSON.parse(s); } catch (e) { d = null; }
      const def = this.def();
      this.d = Object.assign(def, d || {});
      if (!this.d.lv || typeof this.d.lv !== 'object') this.d.lv = def.lv;
      for (const k of GG.DIFFS) if (!Array.isArray(this.d.lv[k])) this.d.lv[k] = [];
      if (!Array.isArray(this.d.owned)) this.d.owned = ['glitch'];
    },
    write() { try { GG.sdk.setItem(KEY, JSON.stringify(this.d)); } catch (e) { /* storage unavailable */ } },
    lvl(diff, i) { return this.d.lv[diff][i] || { done: false, stars: 0, best: 0 }; },
    setLvl(diff, i, o) { this.d.lv[diff][i] = o; this.write(); },
    unlocked(diff, i) { return i === 0 || this.lvl(diff, i - 1).done || (diff === 'easy' && i === 1 && this.d.tutorialDone); },
    stars(diff) { let n = 0; for (let i = 0; i < GG.LEVELS_PER; i++) n += this.lvl(diff, i).stars || 0; return n; },
    totalStars() { return GG.DIFFS.reduce((a, k) => a + this.stars(k), 0); },
    addCoins(n) { this.d.coins = Math.max(0, Math.round(this.d.coins + n)); this.write(); },
  };
})();
