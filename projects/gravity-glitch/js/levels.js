'use strict';
// Level construction: a library of obstacle "chunks" stitched together with rest runs.
// Every gap is computed from the flip physics so each pattern leaves a reaction window
// of at least `win` seconds at the level's speed.
(function () {
  const GG = window.GG, P = GG.PHYS;
  const FULL = P.FLOOR - P.CEIL - P.PS; // 250px flip travel
  const opp = (s) => (s === 'F' ? 'C' : 'F');

  class Builder {
    constructor(rng, opt) {
      this.r = rng; this.x = 0; this.opt = opt; this.sp = opt.sp; this.win = opt.win; this.len = opt.len || 1;
      this.solids = []; this.spikes = []; this.saws = []; this.coins = []; this.signs = []; this.rests = [];
      this.pads = []; this.zones = []; this.gates = []; this.prompts = [];
      this.lastS = { F: null, C: null }; this.ids = 0;
    }
    rr(a, b) { return a + this.r() * (b - a); }
    ri(a, b) { return Math.floor(a + this.r() * (b - a + 1)); }
    pick(a) { return a[Math.floor(this.r() * a.length)]; }
    t(d) { return GG.flipTime(d) * this.sp; } // horizontal px travelled while moving d px vertically
    get dF() { return this.t(FULL); }
    lane(side) { return side === 'F' ? P.FLOOR - P.PS / 2 : P.CEIL + P.PS / 2; }
    surf(side, x0, x1, y) {
      if (x1 - x0 < 1) return;
      const yy = y == null ? (side === 'F' ? P.FLOOR : P.CEIL) : y;
      const last = this.lastS[side];
      if (last && last.surf === yy && Math.abs(last.x + last.w - x0) < 0.5) { last.w = x1 - last.x; return; }
      const s = side === 'F' ? { x: x0, y: yy, w: x1 - x0, h: 900, k: 'F', surf: yy } : { x: x0, y: yy - 900, w: x1 - x0, h: 900, k: 'C', surf: yy };
      this.solids.push(s); this.lastS[side] = s;
    }
    gaps(side, x0, x1, gs) { let cx = x0; gs.sort((a, b) => a[0] - b[0]); for (const g of gs) { this.surf(side, cx, g[0]); cx = g[1]; } this.surf(side, cx, x1); }
    block(x, y, w, h, k) { this.solids.push({ x, y, w, h, k: k || 'B' }); }
    spike(side, x0, x1, y) { this.spikes.push({ x: x0, w: x1 - x0, side, y: y == null ? (side === 'F' ? P.FLOOR : P.CEIL) : y }); }
    pad(x, w, side) { this.pads.push({ x, w, side, y: side === 'F' ? P.FLOOR : P.CEIL, id: ++this.ids }); }
    zone(x, w) { this.zones.push({ x, w, id: ++this.ids }); }
    gate(x) { this.gates.push({ x, id: ++this.ids }); }
    coinLine(x0, x1, y, step) {
      step = step || 44; const n = Math.max(0, Math.floor((x1 - x0) / step)), st = n ? (x1 - x0) / n : 0;
      for (let i = 0; i <= n; i++) this.coins.push({ x: x0 + i * st, y, got: false });
    }
    movingSaw(sx, safe, per) {
      const k = (2 * Math.PI) / (per * this.sp), target = safe === 'F' ? -Math.PI / 2 : Math.PI / 2;
      this.saws.push({ x: sx, y: 200, r: 26, amp: 118, k, ph: target - k * (sx - P.PS / 2) });
    }
    // Tutorial: freeze and ask for a tap when the player is on the wrong side before a hazard.
    prompt(hazardX, need) { this.prompts.push({ x: hazardX - Math.max(170, this.dF + 60), need, done: false }); }
    rest(len) { const r = { x: this.x, len }; this.surf('F', this.x, this.x + len); this.surf('C', this.x, this.x + len); this.rests.push(r); this.x += len; return r; }
    restCoins(r, side) { const a = r.x + Math.min(r.len - 60, this.dF + 40), b = r.x + r.len - 20; if (b - a > 20) this.coinLine(a, b, this.lane(side)); }
    // gap between two alternating hazards (hPrev = height of hazard being left behind, hNext = height of the next one)
    zgap(hPrev, hNext, travel) { travel = travel || FULL; return Math.max(30, this.win * this.sp + P.PS + this.t(hNext) - this.t(travel - hPrev)); }
  }

  // ---------- chunk library (each returns the side the player should enter on) ----------
  const CH = {
    spikeF(B, o) { const L = o.L || B.rr(120, 210) * B.len, x = B.x, w = L + 80; B.surf('F', x, x + w); B.surf('C', x, x + w); B.spike('F', x + 40, x + 40 + L); B.coinLine(x + 40, x + 40 + L, B.lane('C')); if (o.prompt) B.prompt(x + 40, 'C'); B.x += w; return 'C'; },
    spikeC(B, o) { const L = o.L || B.rr(120, 210) * B.len, x = B.x, w = L + 80; B.surf('F', x, x + w); B.surf('C', x, x + w); B.spike('C', x + 40, x + 40 + L); B.coinLine(x + 40, x + 40 + L, B.lane('F')); if (o.prompt) B.prompt(x + 40, 'F'); B.x += w; return 'F'; },
    pitF(B, o) { const L = o.L || B.rr(100, 180) * B.len, x = B.x, w = L + 80; B.gaps('F', x, x + w, [[x + 40, x + 40 + L]]); B.surf('C', x, x + w); B.coinLine(x + 40, x + 40 + L, B.lane('C')); if (o.prompt) B.prompt(x + 40, 'C'); B.x += w; return 'C'; },
    pitC(B, o) { const L = o.L || B.rr(100, 180) * B.len, x = B.x, w = L + 80; B.surf('F', x, x + w); B.gaps('C', x, x + w, [[x + 40, x + 40 + L]]); B.coinLine(x + 40, x + 40 + L, B.lane('F')); if (o.prompt) B.prompt(x + 40, 'F'); B.x += w; return 'F'; },
    wallF(B, o) { const h = o.h || B.rr(120, 170), ww = B.rr(40, 64), x = B.x, w = ww + 160; B.surf('F', x, x + w); B.surf('C', x, x + w); B.block(x + 80, P.FLOOR - h, ww, h); B.coinLine(x + 50, x + 110 + ww, B.lane('C')); B.x += w; return 'C'; },
    wallC(B, o) { const h = o.h || B.rr(120, 170), ww = B.rr(40, 64), x = B.x, w = ww + 160; B.surf('F', x, x + w); B.surf('C', x, x + w); B.block(x + 80, P.CEIL, ww, h); B.coinLine(x + 50, x + 110 + ww, B.lane('F')); B.x += w; return 'F'; },
    zig(B, o) {
      const n = o.n || B.ri(B.opt.zigN[0], B.opt.zigN[1]), types = o.types || B.opt.zigTypes;
      let side = o.first || B.pick(['F', 'C']); const first = side, x0 = B.x; let cx = x0 + 40, prevH = null; const H = [];
      for (let i = 0; i < n; i++) {
        const t = B.pick(types), L = t === 'wall' ? B.rr(40, 60) : B.rr(90, 150) * B.len, hv = t === 'wall' ? B.rr(110, 160) : t === 'spike' ? 16 : 0;
        if (prevH !== null) cx += B.zgap(prevH, hv);
        H.push({ side, t, a: cx, b: cx + L, h: hv }); cx += L; prevH = hv; side = opp(side);
      }
      const x1 = cx + 60, gF = [], gC = [];
      for (const z of H) {
        if (z.t === 'pit') (z.side === 'F' ? gF : gC).push([z.a, z.b]);
        else if (z.t === 'spike') B.spike(z.side, z.a, z.b);
        else B.block(z.a, z.side === 'F' ? P.FLOOR - z.h : P.CEIL, z.b - z.a, z.h);
        B.coinLine(z.a, z.b, B.lane(opp(z.side)));
      }
      B.gaps('F', x0, x1, gF); B.gaps('C', x0, x1, gC); B.x = x1; return opp(first);
    },
    plat(B, o) {
      const L = o.L || B.rr(300, 420) * B.len, mode = o.mode || B.pick(B.opt.platModes), x = B.x, px = x + 130, w = L + 260, py = 185, th = 30;
      B.block(px, py, L, th, 'P');
      const g = [[px + 40, px + L - 40]]; B.gaps('F', x, x + w, g); B.gaps('C', x, x + w, g); B.x += w;
      if (mode === 'under') { B.coinLine(px + 70, px + L - 60, py + th + P.PS / 2); if (B.opt.platSpikes && L > 320) B.spike('F', px + L * 0.3, px + L * 0.7, py); return 'F'; }
      B.spike('C', px, px + L, py + th); B.coinLine(px + 70, px + L - 60, py - P.PS / 2); return 'C';
    },
    stepF(B, o) {
      const L = o.L || B.rr(260, 420) * B.len, RH = B.rr(70, 110), x = B.x, e = x + 70, w = L + 150;
      B.surf('F', x, e); B.surf('F', e, e + L, P.FLOOR - RH); B.surf('F', e + L, x + w); B.surf('C', x, x + w);
      B.coinLine(e + 50, e + L - 30, P.FLOOR - RH - P.PS / 2); B.x += w; return 'C';
    },
    stepC(B, o) {
      const L = o.L || B.rr(260, 420) * B.len, RH = B.rr(70, 110), x = B.x, e = x + 70, w = L + 150;
      B.surf('C', x, e); B.surf('C', e, e + L, P.CEIL + RH); B.surf('C', e + L, x + w); B.surf('F', x, x + w);
      B.coinLine(e + 50, e + L - 30, P.CEIL + RH + P.PS / 2); B.x += w; return 'F';
    },
    tunnel(B, o) {
      const L = o.L || B.rr(380, 520) * B.len, x = B.x, cl = x + 70, CL = P.CEIL + 100, FR = P.FLOOR - 80;
      const D = Math.max(60, B.win * B.sp + P.PS - (B.t(150) - B.t(80))), fr = cl + D, end = fr + L;
      B.surf('C', x, cl); B.surf('C', cl, end, CL); B.surf('C', end, end + 110);
      B.surf('F', x, fr); B.surf('F', fr, end, FR); B.surf('F', end, end + 110);
      B.coinLine(fr - 10, fr + 50, CL + P.PS / 2, 30);
      const inner = FR - CL - P.PS; let cx = fr + 70, side = 'F', prevH = null;
      for (;;) {
        const Lh = B.rr(70, 120), gap = prevH === null ? 0 : B.zgap(prevH, 16, inner);
        if (cx + gap + Lh > end - 50) break;
        cx += gap; B.spike(side, cx, cx + Lh, side === 'F' ? FR : CL);
        B.coinLine(cx, cx + Lh, side === 'F' ? CL + P.PS / 2 : FR - P.PS / 2, 36);
        cx += Lh; prevH = 16; side = opp(side);
      }
      B.x = end + 110; return 'F';
    },
    sawF(B, o) { const n = o.n || B.ri(1, 3), x = B.x, gap = 110, w = 120 + n * gap; B.surf('F', x, x + w); B.surf('C', x, x + w); for (let i = 0; i < n; i++) B.saws.push({ x: x + 80 + i * gap, y: P.FLOOR, r: 30 }); B.coinLine(x + 50, x + 110 + (n - 1) * gap, B.lane('C')); B.x += w; return 'C'; },
    sawC(B, o) { const n = o.n || B.ri(1, 3), x = B.x, gap = 110, w = 120 + n * gap; B.surf('F', x, x + w); B.surf('C', x, x + w); for (let i = 0; i < n; i++) B.saws.push({ x: x + 80 + i * gap, y: P.CEIL, r: 30 }); B.coinLine(x + 50, x + 110 + (n - 1) * gap, B.lane('F')); B.x += w; return 'F'; },
    sawMove(B, o) {
      const x = B.x, sx = x + 130, safe = o.safe || B.pick(['F', 'C']), w = 260;
      B.surf('F', x, x + w); B.surf('C', x, x + w); B.movingSaw(sx, safe, B.rr(1.3, 1.8)); B.coinLine(sx - 70, sx + 70, B.lane(safe)); B.x += w; return safe;
    },
    sawPair(B, o) {
      const x = B.x, s1 = x + 130, a = B.pick(['F', 'C']), b = B.r() < 0.5 ? a : opp(a);
      const s2 = s1 + (a === b ? 180 : 26 * 2 + P.PS + B.dF + B.win * B.sp + 40), w = s2 - x + 140;
      B.surf('F', x, x + w); B.surf('C', x, x + w);
      B.movingSaw(s1, a, B.rr(1.3, 1.7)); B.movingSaw(s2, b, B.rr(1.3, 1.7));
      B.coinLine(s1 - 60, s1 + 60, B.lane(a)); B.coinLine(s2 - 60, s2 + 60, B.lane(b)); B.x += w; return a;
    },
    // Flip pad: stepping on it flips you automatically; then flip back yourself.
    pad(B, o) {
      const side = o.side || B.pick(['F', 'C']), x = B.x, pw = 44, L1 = B.rr(120, 180) * B.len, L2 = B.rr(100, 160) * B.len;
      const p0 = x + 50, s1 = p0 + pw + 8; B.pad(p0, pw, side); B.spike(side, s1, s1 + L1);
      const c0 = s1 + L1 + B.zgap(16, 16); B.spike(opp(side), c0, c0 + L2);
      const w = c0 + L2 + 60 - x; B.surf('F', x, x + w); B.surf('C', x, x + w);
      B.coinLine(s1, s1 + L1, B.lane(opp(side))); B.coinLine(c0, c0 + L2, B.lane(side)); B.x += w; return side;
    },
    // Glitch gate: passing through mirrors you to the other lane.
    gate(B, o) {
      const x = B.x, A = o.side || B.pick(['F', 'C']), gx = x + 60 + B.rr(150, 220) * B.len, L = B.rr(150, 230) * B.len;
      B.spike(A, x + 30, gx - 45); B.gate(gx); B.spike(opp(A), gx + 32, gx + 32 + L);
      const w = gx + 32 + L + 60 - x; B.surf('F', x, x + w); B.surf('C', x, x + w);
      B.coinLine(x + 40, gx - 50, B.lane(opp(A))); B.coinLine(gx + 40, gx + 32 + L, B.lane(A)); B.x += w; return opp(A);
    },
    // Flip rings: both surfaces vanish; tap inside each ring to flip in mid-air.
    ring(B, o) {
      const n = o.n || B.ri(B.opt.ringN[0], B.opt.ringN[1]), x = B.x, a = x + 60, d = 0.29 * B.sp, zw = Math.max(60, 0.15 * B.sp);
      const cs = []; for (let i = 0, cx = a + 30; i < n; i++, cx += d) { B.zone(cx - zw / 2, zw); cs.push(cx); }
      const b = cs[n - 1] + d * 0.5;
      B.surf('F', x, a); B.surf('C', x, a); B.surf('F', b, b + 150); B.surf('C', b, b + 150);
      for (let i = 1; i < n; i++) B.coins.push({ x: (cs[i - 1] + cs[i]) / 2, y: 200, got: false });
      B.x = b + 150; return 'F';
    },
  };
  const WEIGHT = { zig: 1.8, plat: 1.3, sawMove: 1.4, sawPair: 1.5, tunnel: 1.2, pad: 1.3, gate: 1.2, ring: 1.3 };
  // Shown in the rest before a mechanic's first appearance.
  const INTRO = {
    pad: 'FLIP PADS\nflip you automatically', gate: 'GLITCH GATES\nswap you to the other side', ring: 'FLIP RINGS\ntap inside to flip in mid-air',
    sawF: 'SAWS!\nkeep away from them', sawC: 'SAWS!\nkeep away from them', sawMove: 'MOVING SAWS\nwatch their timing', plat: 'PLATFORMS\nland on or under them',
    stepF: 'STEPS\nyou can’t run into them', stepC: 'STEPS\nyou can’t run into them', tunnel: 'TUNNELS\nflip into the gap', wallF: 'WALLS\nblock your lane', zig: 'COMBOS\nflip, then flip back',
  };

  const DIFF = GG.DIFF = {
    easy: { label: 'EASY', speed: [320, 380], chunks: [9, 17], win: [0.56, 0.46], rest: [1.05, 0.8], cps: 2, len: [1, 1.25],
      zigN: [2, 2], zigTypes: ['spike', 'pit'], platModes: ['under'], platSpikes: 0, ringN: [2, 2], bonus: 15,
      pool: [['spikeF', 0], ['spikeC', 0], ['pitF', 1], ['pitC', 1], ['wallF', 2], ['wallC', 2], ['zig', 3], ['pad', 4], ['plat', 5], ['gate', 6], ['stepF', 7], ['stepC', 7]] },
    medium: { label: 'MEDIUM', speed: [395, 455], chunks: [12, 20], win: [0.44, 0.36], rest: [0.8, 0.62], cps: 1, len: [1.1, 1.35],
      zigN: [2, 3], zigTypes: ['spike', 'pit', 'wall'], platModes: ['under', 'over'], platSpikes: 1, ringN: [2, 3], bonus: 30,
      pool: [['spikeF', 0], ['spikeC', 0], ['pitF', 0], ['pitC', 0], ['wallF', 0], ['wallC', 0], ['zig', 0], ['pad', 0], ['gate', 0], ['sawF', 0], ['sawC', 0],
        ['plat', 1], ['ring', 2], ['sawMove', 3], ['stepF', 4], ['stepC', 4], ['tunnel', 6]] },
    hard: { label: 'HARD', speed: [470, 540], chunks: [15, 23], win: [0.34, 0.27], rest: [0.62, 0.48], cps: 0, len: [1.2, 1.45],
      zigN: [3, 4], zigTypes: ['spike', 'pit', 'wall'], platModes: ['under', 'over'], platSpikes: 1, ringN: [3, 4], bonus: 50,
      pool: [['spikeF', 0], ['spikeC', 0], ['pitF', 0], ['pitC', 0], ['wallF', 0], ['wallC', 0], ['zig', 0], ['sawF', 0], ['sawC', 0], ['plat', 0], ['sawMove', 0],
        ['stepF', 0], ['stepC', 0], ['tunnel', 0], ['pad', 0], ['gate', 0], ['ring', 0], ['sawPair', 1]] },
  };
  GG.LEVEL_NAMES = {
    easy: ['First Flip', 'Neon Alley', 'Rooftop Run', 'Pixel Drift', 'Pad Party', 'Skyline', 'Glitch Street', 'Night Shift', 'Upside Town', 'Neon Finale'],
    medium: ['Assembly Line', 'Saw Mill', 'Ring Toss', 'Grinder', 'Steam Vent', 'Iron Maze', 'Tunnel Vision', 'Overdrive', 'Meltdown', 'Factory Finale'],
    hard: ['Void Gate', 'Static', 'Null Pointer', 'Corrupted', 'Black Box', 'Singularity', 'Overflow', 'Kernel Panic', 'Event Horizon', 'The Core'],
  };

  // Tutorial: the first hazards freeze the game and ask for a tap.
  const TUTORIAL = [
    ['spikeF', { L: 140, prompt: 1 }, ''],
    ['spikeC', { L: 140, prompt: 1 }, ''],
    ['pitF', { L: 130, prompt: 1 }, ''],
    ['pitC', { L: 130 }, ''],
    ['wallF', { h: 150 }, ''],
    ['wallC', { h: 150 }, 'Grab coins to earn\n★ ★ ★'],
    ['zig', { n: 2, types: ['spike'], first: 'F' }, ''],
    ['spikeC', { L: 200 }, ''],
    ['zig', { n: 2, types: ['spike', 'pit'], first: 'C' }, ''],
  ];

  function weightedPick(r, names, last) {
    const w = names.map((n) => (n === last ? 0.15 : WEIGHT[n] || 1)); let s = w.reduce((a, b) => a + b, 0) * r();
    for (let i = 0; i < names.length; i++) { if ((s -= w[i]) < 0) return names[i]; } return names[names.length - 1];
  }

  function makeGrids(L) {
    for (const k of ['sg', 'kg', 'wg', 'cg', 'pg', 'zg', 'gg']) L[k] = new GG.Grid(256);
    const lists = [['spikes', 'kg', (o) => [o.x, o.x + o.w]], ['saws', 'wg', (o) => [o.x - o.r, o.x + o.r]], ['coins', 'cg', (o) => [o.x - 20, o.x + 20]],
      ['pads', 'pg', (o) => [o.x, o.x + o.w]], ['zones', 'zg', (o) => [o.x, o.x + o.w]], ['gates', 'gg', (o) => [o.x - 20, o.x + 20]]];
    L._n = {};
    L.addItems = (B) => {
      for (const s of B.solids) {
        if (s._g === undefined) { L.sg.add(s, s.x, s.x + s.w); s._g = s.x + s.w; }
        else if (s.x + s.w > s._g) { L.sg.add(s, s._g, s.x + s.w); s._g = s.x + s.w; }
      }
      for (const [name, grid, span] of lists) {
        const arr = B[name]; for (let i = L._n[name] || 0; i < arr.length; i++) { const [a, b] = span(arr[i]); L[grid].add(arr[i], a, b); }
        L._n[name] = arr.length;
      }
    };
  }

  GG.levels = {
    CH,
    build(diff, idx) {
      const D = DIFF[diff], t = idx / (GG.LEVELS_PER - 1);
      const r = GG.rng(GG.hash(diff + ':' + idx + ':gg1'));
      const sp = Math.round(GG.lerp(D.speed[0], D.speed[1], t));
      const B = new Builder(r, { sp, win: GG.lerp(D.win[0], D.win[1], t), len: GG.lerp(D.len[0], D.len[1], t), ringN: D.ringN,
        zigN: D.zigN, zigTypes: idx < 6 && diff === 'easy' ? ['spike', 'pit'] : D.zigTypes, platModes: D.platModes, platSpikes: D.platSpikes });
      const restLen = () => Math.max(GG.lerp(D.rest[0], D.rest[1], t) * sp, B.dF + 150);
      let list;
      if (diff === 'easy' && idx === 0) list = TUTORIAL;
      else {
        const n = Math.round(GG.lerp(D.chunks[0], D.chunks[1], t));
        const avail = D.pool.filter((p) => p[1] <= idx).map((p) => p[0]);
        // Mechanics that are new in this level (for the first level of a world: new to this world).
        const prev = GG.DIFFS.indexOf(diff) > 0 ? DIFF[GG.DIFFS[GG.DIFFS.indexOf(diff) - 1]].pool.map((p) => p[0]) : [];
        const fresh = D.pool.filter((p) => p[1] === idx && (idx > 0 || !prev.includes(p[0]))).map((p) => p[0]);
        list = []; let last = null;
        for (let i = 0; i < n; i++) {
          let c, sign = '';
          const fi = i - 1, fj = i - Math.floor(n * 0.6);
          if (fi >= 0 && fi < fresh.length) { c = fresh[fi]; sign = INTRO[c] || ''; }
          else if (fj >= 0 && fj < fresh.length) c = fresh[fj];
          else c = weightedPick(r, avail, last);
          list.push([c, {}, sign]); last = c;
        }
      }
      let r0 = B.rest(760);
      list.forEach(([name, o, sign], i) => {
        if (i > 0) r0 = B.rest(restLen() + (sign ? 120 : 0));
        if (sign) B.signs.push({ x: r0.x + Math.min(r0.len * 0.45, 300) + (i === 0 ? 120 : 0), text: sign });
        const entry = CH[name](B, o || {});
        B.restCoins(r0, entry);
      });
      B.rest(Math.max(restLen(), 420));
      const finishX = B.x - 140;
      B.rest(1800);
      const L = { mode: 'level', diff, idx, name: GG.LEVEL_NAMES[diff][idx], speed: sp, finishX, finale: idx === GG.LEVELS_PER - 1, tutorial: diff === 'easy' && idx === 0,
        solids: B.solids, spikes: B.spikes, saws: B.saws, coins: B.coins, signs: B.signs, rests: B.rests,
        pads: B.pads, zones: B.zones, gates: B.gates, prompts: B.prompts, cps: [] };
      const cand = B.rests.slice(1, -2);
      for (let k = 1; k <= D.cps && cand.length; k++) {
        const target = (finishX * k) / (D.cps + 1);
        let best = cand[0]; for (const rr of cand) if (Math.abs(rr.x - target) < Math.abs(best.x - target)) best = rr;
        if (!L.cps.some((c) => c.x === best.x + 40)) L.cps.push({ x: best.x + 40, on: false });
      }
      L.cps.sort((a, b) => a.x - b.x);
      makeGrids(L); L.addItems(B);
      L.totalCoins = B.coins.length;
      return L;
    },

    // Endless / attract world that keeps extending itself. `attract` keeps it gentle for menus.
    endless(attract) {
      const r = GG.rng((Math.random() * 1e9) >>> 0);
      const speedAt = attract ? () => 340 : (x) => Math.min(610, 340 + x / 110);
      const B = new Builder(r, { sp: 340, win: 0.55, len: 1, zigN: [2, 2], zigTypes: ['spike', 'pit'], platModes: ['under'], platSpikes: 0, ringN: [2, 2] });
      const L = { mode: attract ? 'attract' : 'endless', speedAt, solids: B.solids, spikes: B.spikes, saws: B.saws, coins: B.coins, signs: [], rests: B.rests,
        pads: B.pads, zones: B.zones, gates: B.gates, prompts: [], cps: [] };
      makeGrids(L);
      L.tierAt = (x) => (attract ? 'easy' : x < 7000 ? 'easy' : x < 18000 ? 'medium' : 'hard');
      B.rest(760);
      L.extend = (toX) => {
        if (B.x >= toX) return;
        while (B.x < toX) {
          const x = B.x, tier = L.tierAt(x), D = DIFF[tier], f = attract ? 0 : GG.clamp(x / 32000, 0, 1);
          B.sp = speedAt(x); B.win = GG.lerp(0.56, 0.3, f); B.len = GG.lerp(1, 1.4, f);
          Object.assign(B.opt, { zigN: D.zigN, zigTypes: D.zigTypes, platModes: D.platModes, platSpikes: D.platSpikes, ringN: D.ringN });
          const r0 = B.rest(Math.max(B.sp * GG.lerp(1, 0.52, f), B.dF + 150));
          const pool = D.pool.map((p) => p[0]).filter((n) => !attract || (n !== 'stepF' && n !== 'stepC'));
          const entry = CH[weightedPick(r, pool, L._last)](B, {});
          B.restCoins(r0, entry);
        }
        L.addItems(B);
      };
      L.prune = (x) => {
        const cut = x - 900;
        for (const k of ['sg', 'kg', 'wg', 'cg', 'pg', 'zg', 'gg']) L[k].prune(cut);
        const keep = (a) => a.filter((o) => (o.x + (o.w || o.r || 20)) > cut);
        for (const k of ['solids', 'spikes', 'saws', 'coins', 'pads', 'zones', 'gates']) { B[k] = keep(B[k]); L[k] = B[k]; if (k !== 'solids') L._n[k] = B[k].length; }
        while (B.rests.length > 3 && B.rests[1].x < cut) B.rests.shift();
      };
      L.extend(3000);
      return L;
    },
  };
})();
