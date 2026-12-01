'use strict';
(function () {
  const GG = window.GG, P = GG.PHYS, H = P.H;

  GG.sawY = (s, px) => (s.amp ? s.y + s.amp * Math.sin(s.k * px + s.ph) : s.y);

  // Deterministic fixed-step physics shared by the game, the menu bot and the QA solver.
  GG.phys = {
    zoneAt(b, L) {
      const zs = L.zg.query(b.x, b.x + P.PS);
      for (let i = 0; i < zs.length; i++) { const z = zs[i]; if (b.x + P.PS > z.x && b.x < z.x + z.w && b.lastZone !== z.id) return z; }
      return null;
    },
    canFlip(b, L) { return b.grounded || b.coyote > 0 || !!this.zoneAt(b, L); },
    flip(b, ev) { b.g = -b.g; b.vy = b.g * P.FLIPV; b.grounded = false; b.coyote = 0; b.buffer = 0; b.ev = ev; },
    step(b, L, sp) {
      const PS = P.PS;
      if (b.buffer > 0) b.buffer -= H;
      if (b.grounded) b.coyote = 0.07; else b.coyote -= H;
      if (b.buffer > 0) {
        if (b.coyote > 0) this.flip(b, 'flip');
        else { const z = this.zoneAt(b, L); if (z) { this.flip(b, 'ring'); b.vy *= 1.1; b.lastZone = z.id; } }
      }
      if (b.grounded) { // flip pads
        const ps = L.pg.query(b.x, b.x + PS);
        for (let i = 0; i < ps.length; i++) {
          const p = ps[i];
          if (b.x + PS > p.x + 4 && b.x < p.x + p.w - 4 && ((p.side === 'F' && b.g > 0 && Math.abs(b.y + PS - p.y) < 1) || (p.side === 'C' && b.g < 0 && Math.abs(b.y - p.y) < 1))) { this.flip(b, 'pad'); break; }
        }
      }
      b.vy += P.G * b.g * H; if (b.vy > P.MAXV) b.vy = P.MAXV; else if (b.vy < -P.MAXV) b.vy = -P.MAXV;
      const dx = sp * H, sol = L.sg.query(b.x - 2, b.x + PS + dx + 2);
      let ny = b.y + b.vy * H; b.grounded = false;
      for (let i = 0; i < sol.length; i++) {
        const s = sol[i]; if (b.x + PS <= s.x || b.x >= s.x + s.w) continue;
        if (b.vy >= 0 && b.y + PS <= s.y + 0.5 && ny + PS > s.y) { ny = s.y - PS; b.vy = 0; if (b.g > 0) b.grounded = true; }
        else if (b.vy <= 0 && b.y >= s.y + s.h - 0.5 && ny < s.y + s.h) { ny = s.y + s.h; b.vy = 0; if (b.g < 0) b.grounded = true; }
      }
      b.y = ny;
      const nx = b.x + dx;
      for (let i = 0; i < sol.length; i++) {
        const s = sol[i]; if (b.y + PS <= s.y + 0.5 || b.y >= s.y + s.h - 0.5) continue;
        if (b.x + PS <= s.x + 0.01 && nx + PS > s.x) {
          if (b.g > 0 && b.y + PS - s.y <= 9) { b.y = s.y - PS; b.vy = 0; b.grounded = true; }
          else if (b.g < 0 && s.y + s.h - b.y <= 9) { b.y = s.y + s.h; b.vy = 0; b.grounded = true; }
          else return 'wall';
        }
      }
      // glitch gates mirror the player to the other lane when their centre crosses the gate
      const gs = L.gg.query(b.x, nx + PS);
      for (let i = 0; i < gs.length; i++) {
        const gt = gs[i];
        if (b.x + PS / 2 < gt.x && nx + PS / 2 >= gt.x) { b.y = P.FLOOR + P.CEIL - PS - b.y; b.g = -b.g; b.vy = -b.vy; b.ev = 'gate'; }
      }
      b.x = nx;
      const hx = b.x + 6, hy = b.y + 6, hw = PS - 12;
      const ks = L.kg.query(hx, hx + hw);
      for (let i = 0; i < ks.length; i++) {
        const k = ks[i], top = k.side === 'F' ? k.y - P.SPK + 7 : k.y, bot = k.side === 'F' ? k.y : k.y + P.SPK - 7;
        if (hx < k.x + k.w - 3 && hx + hw > k.x + 3 && hy < bot && hy + hw > top) return 'spike';
      }
      const ws = L.wg.query(hx - 2, hx + hw + 2);
      for (let i = 0; i < ws.length; i++) {
        const s = ws[i], sy = GG.sawY(s, b.x), cx = Math.max(hx, Math.min(s.x, hx + hw)), cy = Math.max(hy, Math.min(sy, hy + hw));
        if ((cx - s.x) * (cx - s.x) + (cy - sy) * (cy - sy) < s.r * s.r * 0.68) return 'saw';
      }
      if (b.y > 520 || b.y < -150) return 'fall';
      return null;
    },
  };

  const A = () => GG.art;
  const G = GG.game = {
    mode: 'attract', state: 'idle', L: null, b: null, sp: 340, acc: 0, t: 0, VW: 700, S: 1, oy: 0,
    parts: [], trail: [], fly: [], scarf: [], shake: 0, flash: 0, glitchT: 0, camKick: 0, camX: 0, theme: GG.THEMES.easy,
    fy: 1, sq: 0, blink: 0, blinkT: 2, run: 0, mood: null, moodT: 0, streak: 0, streakT: 9,
    ts: 1, tsTarget: 1, prompt: null,
    coinsGot: 0, banked: 0, attempt: 1, cp: null, revived: false, deathX: 0, deadT: 0, winT: 0, pct: 0, tier: 'easy', stepN: 0,

    body(x, g) { return { x, y: g > 0 ? P.FLOOR - P.PS : P.CEIL, vy: 0, g, grounded: true, coyote: 0, buffer: 0, lastZone: -1, ev: null }; },
    px() { return GG.clamp(this.VW * 0.22, 110, 230); },
    skin() { return GG.skin(GG.save.d.skin); },

    startAttract(themeKey) {
      this.mode = 'attract'; this.L = GG.levels.endless(true); this.sp = 340;
      this.theme = GG.THEMES[themeKey] || GG.THEMES.easy; this.resetRun(0); this.state = 'attract';
    },
    setAttractTheme(k) { if (this.mode === 'attract') this.theme = GG.THEMES[k] || this.theme; },

    startLevel(diff, idx, sameLevel) {
      this.mode = 'level'; this.diff = diff; this.idx = idx;
      this.L = GG.levels.build(diff, idx); this.sp = this.L.speed; this.theme = GG.THEMES[diff];
      if (!sameLevel) this.attempt = 1;
      this.cp = null; this.revived = false; this.resetRun(0);
      GG.audio.music(this.theme.music); this.begin(true);
    },
    startEndless() {
      this.mode = 'endless'; this.L = GG.levels.endless(false); this.tier = 'easy'; this.theme = GG.THEMES.easy;
      this.revived = false; this.banked = 0; this.attempt = 1; this.resetRun(0); this.coinsGot = 0;
      GG.audio.music(this.theme.music); this.begin(true);
    },
    // Start running right away (new run) or wait for a tap (after pause / revive / an ad).
    begin(now) {
      if (now && GG.sdk.takeAfterAd()) now = false;
      if (now) { this.state = 'play'; GG.sdk.gameplayStart(); GG.ui.onRunBegin(true); }
      else { this.state = 'ready'; GG.ui.onRunBegin(false); }
    },
    resetRun(x) {
      this.b = this.body(x, 1); this.parts = []; this.trail = []; this.fly = []; this.fy = 1; this.sq = 0; this.shake = 0; this.acc = 0;
      this.ts = 1; this.tsTarget = 1; this.prompt = null; this.glitchT = 0; this.streak = 0; this.mood = null;
      this.scarf = []; for (let i = 0; i < 8; i++) this.scarf.push({ x: x + 5 - i * 6, y: P.FLOOR - 21 });
      if (this.mode === 'level') {
        for (const c of this.L.coins) if (c.x > x) c.got = false;
        for (const c of this.L.cps) c.on = c.x <= x;
        for (const p of this.L.prompts) p.done = p.x < x;
        this.coinsGot = this.L.coins.reduce((n, c) => n + (c.got ? 1 : 0), 0);
        this.pct = GG.clamp(Math.floor((x / this.L.finishX) * 100), 0, 100);
      }
      this.camX = this.b.x - this.px();
    },
    restartLevel() { this.attempt++; this.cp = null; this.revived = false; this.resetRun(0); this.begin(true); },
    respawn() { // checkpoint or full restart
      if (this.mode === 'level' && this.cp) { this.attempt++; this.resetRun(this.cp.x); this.begin(true); }
      else if (this.mode === 'endless') this.startEndless();
      else this.restartLevel();
    },
    lastRestX() {
      const rs = this.L.rests; let best = rs[0];
      for (const r of rs) if (r.x < this.deathX - 20) best = r;
      return Math.max(best.x + 10, this.cp ? this.cp.x : 0);
    },
    continueHere() {
      const x = this.lastRestX(), got = this.coinsGot;
      this.revived = true; this.resetRun(x);
      if (this.mode !== 'level') this.coinsGot = got;
      this.begin(false);
    },

    tap() {
      GG.audio.unlock();
      if (this.state === 'ready') { this.state = 'play'; GG.sdk.gameplayStart(); GG.audio.play('go'); GG.ui.onRunGo(); return; }
      if (this.state !== 'play') return;
      if (this.prompt) { this.prompt.done = true; this.prompt = null; this.tsTarget = 1; GG.ui.onPrompt(false); }
      this.b.buffer = 0.13;
    },
    pause() {
      if (this.state !== 'play' && this.state !== 'ready') return false;
      this.state = 'paused'; GG.sdk.gameplayStop(); return true;
    },
    resume() { if (this.state === 'paused') this.begin(false); },
    toMenu() { GG.sdk.gameplayStop(); this.bankEndless(); this.startAttract(GG.save.d.tab); },

    bankEndless() {
      if (this.mode !== 'endless') return;
      const d = this.coinsGot - this.banked; if (d > 0) { GG.save.addCoins(d); this.banked = this.coinsGot; }
    },
    dist() { return Math.floor(this.b.x / 20); },

    update(dt) {
      this.t += dt; GG.art.t = this.t;
      this.ts += (this.tsTarget - this.ts) * Math.min(1, dt * (this.tsTarget < this.ts ? 14 : 5));
      const gdt = dt * this.ts;
      this.shake = Math.max(0, this.shake - dt * 1.6); this.flash = Math.max(0, this.flash - dt * 2.2); this.glitchT = Math.max(0, this.glitchT - dt);
      this.camKick *= Math.pow(0.001, dt); this.streakT += gdt; this.moodT -= dt;
      if ((this.blinkT -= dt) < 0) { this.blink = 0.12; this.blinkT = 2 + Math.random() * 3; } this.blink = Math.max(0, this.blink - dt);
      const running = this.state === 'play' || this.state === 'attract' || this.state === 'win';
      if (running) {
        this.acc += gdt; let n = 0;
        while (this.acc >= H && n < 10) { this.acc -= H; n++; this.fixed(); if (!(this.state === 'play' || this.state === 'attract' || this.state === 'win')) break; }
        if (n >= 10) this.acc = 0;
      }
      if (this.state === 'dead') {
        this.deadT += dt;
        if (this.deadT > 0.75 && !this.deadShown) {
          this.deadShown = true;
          if (this.mode === 'attract') { this.resetRun(this.lastRestX()); this.state = 'attract'; } else GG.ui.onDeath();
        }
      }
      if (this.state === 'win') { this.winT += dt; if (this.winT > 1.2 && !this.winShown) { this.winShown = true; GG.ui.onWin(this.result); } if (this.winT > 2.6) this.state = 'won'; }
      const b = this.b;
      if (b) {
        this.fy += (b.g - this.fy) * Math.min(1, gdt * 16); this.sq *= Math.pow(0.0005, gdt);
        if (b.grounded && running) this.run += gdt * this.sp / 9;
        this.camX = b.x - this.px();
        this.updateScarf(gdt);
        if (this.moodT <= 0) this.mood = running && this.danger() ? 'scared' : null;
      }
      for (const p of this.parts) { p.life -= gdt; p.x += p.vx * gdt; p.y += p.vy * gdt; p.vy += (p.gr || 0) * gdt; p.vx *= p.drag || 1; p.rot += (p.vr || 0) * gdt; }
      if (this.parts.length) this.parts = this.parts.filter((p) => p.life > 0);
      for (const f of this.fly) { f.t += dt * 1.8; if (f.t >= 1 && !f.done) { f.done = true; GG.ui.bumpCoins(); } }
      if (this.fly.length) this.fly = this.fly.filter((f) => f.t < 1);
    },
    // The scarf trails behind the character as a simple rope.
    updateScarf(dt) {
      const b = this.b, s = this.scarf, seg = 6;
      s[0].x = b.x + 6; s[0].y = b.y + 15 - 7 * this.fy;
      for (let i = 1; i < s.length; i++) {
        const p = s[i], q = s[i - 1];
        p.y += (this.fy * 40 + Math.sin(this.t * 16 - i * 0.9) * 30) * dt;
        const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1;
        if (d > seg) { p.x = q.x + (dx / d) * seg; p.y = q.y + (dy / d) * seg; }
      }
    },
    // Is a hazard just ahead in the current lane?
    danger() {
      const b = this.b, x0 = b.x + 30, x1 = b.x + 150, L = this.L;
      for (const k of L.kg.query(x0, x1)) if (k.x + k.w > x0 && k.x < x1 && Math.abs((k.side === 'F' ? k.y - 11 : k.y + 11) - (b.y + 15)) < 40) return true;
      for (const s of L.wg.query(x0, x1)) if (s.x > x0 && Math.abs(GG.sawY(s, b.x) - (b.y + 15)) < 45) return true;
      return false;
    },

    fixed() {
      const b = this.b, L = this.L;
      const sp = this.mode === 'level' ? this.sp : L.speedAt(b.x);
      this.stepN++;
      if (this.state === 'attract') this.bot(sp);
      const wasG = b.grounded; b.ev = null;
      const res = GG.phys.step(b, L, sp);
      if (b.ev) this.onEvent(b.ev);
      if (!wasG && b.grounded) this.onLand();
      if (res) { this.die(res); return; }
      for (const c of L.cg.query(b.x - 8, b.x + P.PS + 8)) {
        if (!c.got && Math.abs(c.x - (b.x + 15)) < 22 && Math.abs(c.y - (b.y + 15)) < 22) this.collect(c);
      }
      if (this.mode === 'level' && this.state === 'play') {
        for (const cp of L.cps) if (!cp.on && b.x >= cp.x) {
          cp.on = true; this.cp = cp; GG.audio.play('cp'); GG.ui.toast('CHECKPOINT!');
          for (let i = 0; i < 20; i++) this.part(cp.x + 12, P.FLOOR - 82, (Math.random() - 0.5) * 300, (Math.random() - 0.7) * 300, 0.7, '#39ff88', 4, 'sq', 400);
        }
        for (const p of L.prompts) {
          if (p.done || b.x < p.x) continue;
          const wrong = b.grounded && ((p.need === 'C' && b.g > 0) || (p.need === 'F' && b.g < 0));
          if (wrong && !this.prompt) { this.prompt = p; this.tsTarget = 0; GG.ui.onPrompt(true); } else if (!wrong && this.prompt !== p) p.done = true;
        }
        this.pct = GG.clamp(Math.floor((b.x / L.finishX) * 100), 0, 100);
        if (b.x >= L.finishX) this.win();
      }
      if (this.mode !== 'level') {
        L.extend(b.x + 2600);
        if (this.stepN % 240 === 0) L.prune(b.x);
        if (this.mode === 'endless') {
          const tier = L.tierAt(b.x);
          if (tier !== this.tier) { this.tier = tier; this.theme = GG.THEMES[tier]; this.flash = 0.8; this.glitchT = 0.3; GG.audio.music(this.theme.music); GG.ui.toast('ZONE: ' + this.theme.name); }
        }
      }
      if (this.stepN % 2 === 0) {
        this.trail.push({ x: b.x + 15, y: b.y + 15 }); if (this.trail.length > 14) this.trail.shift();
        if (this.skin().fire && this.state !== 'win') this.part(b.x + 4, b.y + 15 + (Math.random() - 0.5) * 16, -60 - Math.random() * 60, (Math.random() - 0.5) * 40 - b.g * 30, 0.35, Math.random() < 0.5 ? '#ffb000' : '#ff3d1f', 5, 'dot');
      }
    },
    collect(c) {
      c.got = true; this.coinsGot++;
      this.streak = this.streakT < 0.5 ? this.streak + 1 : 0; this.streakT = 0;
      if (this.streak === 6) { this.mood = 'happy'; this.moodT = 0.7; }
      if (this.state === 'attract') return;
      GG.audio.play('coin', this.streak);
      for (let i = 0; i < 6; i++) this.part(c.x, c.y, (Math.random() - 0.5) * 220, (Math.random() - 0.5) * 220, 0.4, '#ffd23a', 3, 'dot');
      if (this.fly.length < 14) this.fly.push({ x: c.x - this.camX, y: c.y, t: 0 });
    },

    // Menu autopilot: flips when the current lane leads to a crash and flipping does not.
    bot(sp) {
      const b = this.b; if (!b.grounded || b.buffer > 0 || this.stepN % 3) return;
      const look = Math.ceil((GG.flipTime(250) + 0.35) / H);
      const dies = (flip, n) => { const c = Object.assign({}, b); if (flip) c.buffer = 0.1; for (let i = 0; i < n; i++) if (GG.phys.step(c, this.L, sp)) return true; return false; };
      if (!dies(false, look)) return;
      if (!dies(true, look) || dies(false, 14)) b.buffer = 0.1;
    },

    onEvent(ev) {
      const b = this.b, quiet = this.state === 'attract', skin = this.skin();
      if (ev === 'gate') {
        this.glitchT = 0.18; if (!quiet) GG.audio.play('gate');
        for (let i = 0; i < 18; i++) this.part(b.x + 15, P.CEIL + Math.random() * (P.FLOOR - P.CEIL), (Math.random() - 0.5) * 200, (Math.random() - 0.5) * 60, 0.4, i % 2 ? '#ff2bd6' : '#5ffcff', 4, 'sq');
        return;
      }
      if (!quiet) GG.audio.play(ev === 'flip' ? 'flip' : ev, b.g);
      this.camKick = -b.g * 5;
      const y = b.g < 0 ? b.y + P.PS : b.y;
      const col = ev === 'ring' ? '#ffffff' : ev === 'pad' ? this.theme.edge2 : null;
      for (let i = 0; i < (ev === 'flip' ? 10 : 18); i++) this.part(b.x + 15 + (Math.random() - 0.5) * 20, ev === 'ring' ? b.y + 15 : y, (Math.random() - 0.5) * 200 - 80, (ev === 'ring' ? (Math.random() - 0.5) * 300 : b.g * Math.random() * 60), 0.4, col || A().trailColor(skin, this.t, i), 3, 'sq');
    },
    onLand() {
      this.sq = 1; const b = this.b, y = b.g > 0 ? b.y + P.PS : b.y;
      for (let i = 0; i < 6; i++) this.part(b.x + 15, y, (Math.random() - 0.5) * 200 - 60, -b.g * Math.random() * 50, 0.3, 'rgba(255,255,255,.7)', 2.5, 'dot');
    },
    part(x, y, vx, vy, life, col, size, shape, gr) { if (this.parts.length < 400) this.parts.push({ x, y, vx, vy, life, max: life, col, size, shape, gr: gr || 0, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, drag: 0.99 }); },

    die(reason) {
      const b = this.b; this.state = 'dead'; this.deadT = 0; this.deadShown = false; this.deathX = b.x;
      const skin = this.skin();
      if (this.mode !== 'attract') { this.shake = 1; this.flash = 0.45; this.glitchT = 0.45; this.ts = 0.25; this.tsTarget = 1; GG.audio.play('die'); GG.sdk.gameplayStop(); }
      for (let i = 0; i < 16; i++) this.part(b.x + 15, b.y + 15, (Math.random() - 0.5) * 520, (Math.random() - 0.5) * 520, 0.9, A().skinColor(skin, this.t), 6 + Math.random() * 5, 'sq', 600);
      for (let i = 0; i < 26; i++) this.part(b.x + 15, b.y + 15, (Math.random() - 0.5) * 700, (Math.random() - 0.5) * 700, 0.5, i % 2 ? '#fff' : this.theme.edge2, 2.5, 'dot');
      if (this.mode === 'level') {
        const rec = GG.save.lvl(this.diff, this.idx);
        if (this.pct > (rec.best || 0)) GG.save.setLvl(this.diff, this.idx, Object.assign({}, rec, { best: this.pct }));
      } else if (this.mode === 'endless') {
        this.bankEndless();
        if (this.dist() > GG.save.d.endlessBest) { GG.save.d.endlessBest = this.dist(); GG.save.write(); this.newBest = true; } else this.newBest = false;
      }
      void reason;
    },
    win() {
      this.state = 'win'; this.winT = 0; this.winShown = false; GG.sdk.gameplayStop(); GG.audio.play('win');
      const L = this.L, D = GG.DIFF[this.diff], pctC = L.totalCoins ? this.coinsGot / L.totalCoins : 1;
      const stars = 1 + (pctC >= 0.5 ? 1 : 0) + (pctC >= 0.8 ? 1 : 0);
      const prev = GG.save.lvl(this.diff, this.idx), first = !prev.done;
      const reward = this.coinsGot + D.bonus * (first ? 2 : 1);
      GG.save.setLvl(this.diff, this.idx, { done: true, stars: Math.max(prev.stars || 0, stars), best: 100 });
      if (L.tutorial) GG.save.d.tutorialDone = true;
      GG.save.addCoins(reward);
      if (stars === 3) GG.sdk.happytime();
      this.result = { stars, prevStars: prev.stars || 0, first, reward, coins: this.coinsGot, total: L.totalCoins, attempt: this.attempt };
      for (let i = 0; i < 60; i++) this.part(L.finishX + 14, P.CEIL + Math.random() * (P.FLOOR - P.CEIL), Math.random() * 400, (Math.random() - 0.5) * 300, 1.2, `hsl(${Math.random() * 360},100%,65%)`, 5, 'sq', 300);
    },

    draw(ctx, W, Hh, dpr) {
      const S = Math.min(Hh / 400, W / 600), VW = W / S, VH = Hh / S, oy = (VH - 400) / 2;
      this.VW = VW; this.S = S; this.oy = oy;
      const top = -oy, bot = 400 + oy, th = this.theme, L = this.L, art = GG.art;
      // The background is rendered at ~540px height and scaled up (it is soft by design and fill-rate heavy).
      const Wp = ctx.canvas.width, Hp = ctx.canvas.height, f = Math.min(1, 540 / Hp), bw = Math.max(1, Math.round(Wp * f)), bh = Math.max(1, Math.round(Hp * f));
      if (!this.bgc || this.bgc.width !== bw || this.bgc.height !== bh) {
        this.bgc = document.createElement('canvas'); this.bgc.width = bw; this.bgc.height = bh; this.bgx = this.bgc.getContext('2d', { alpha: false });
        this.vig = document.createElement('canvas'); this.vig.width = Math.max(1, Math.round(Wp / 4)); this.vig.height = Math.max(1, Math.round(Hp / 4));
        const vx = this.vig.getContext('2d'); vx.setTransform(dpr * S / 4, 0, 0, dpr * S / 4, 0, dpr * S * oy / 4); art.vignette(vx, VW, top, bot);
      }
      const bs = (bw / Wp) * dpr * S;
      this.bgx.setTransform(bs, 0, 0, bs, 0, bs * oy);
      art.bg(this.bgx, th, this.camX, this.t, VW, top, bot);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this.bgc, 0, 0, Wp, Hp);
      ctx.setTransform(dpr * S, 0, 0, dpr * S, 0, dpr * S * oy);
      const sx = this.shake ? (Math.random() - 0.5) * 16 * this.shake : 0, sy = (this.shake ? (Math.random() - 0.5) * 16 * this.shake : 0) + this.camKick;
      ctx.save(); ctx.translate(-this.camX + sx, sy);
      const x0 = this.camX - 60, x1 = this.camX + VW + 60, b = this.b;
      for (const z of L.zg.query(x0, x1)) art.zone(ctx, th, z, this.t, b.lastZone === z.id);
      art.solids(ctx, th, L.sg.query(x0, x1), x0, x1, top, bot);
      for (const p of L.pg.query(x0, x1)) art.pad(ctx, th, p, this.t);
      art.spikes(ctx, th, L.kg.query(x0, x1));
      for (const s of L.wg.query(x0 - 40, x1 + 40)) art.saw(ctx, th, s, GG.sawY(s, b.x), this.t);
      for (const gt of L.gg.query(x0, x1)) art.gate(ctx, th, gt, this.t);
      for (const cp of L.cps) if (cp.x > x0 && cp.x < x1) art.checkpoint(ctx, th, cp, this.t);
      if (L.finishX && L.finishX > x0 - 100 && L.finishX < x1) art.finish(ctx, th, L.finishX, this.t);
      for (const c of L.cg.query(x0, x1)) if (!c.got) art.coin(ctx, c.x, c.y, this.t);
      for (const s of L.signs) if (s.x > x0 - 200 && s.x < x1 + 200) art.sign(ctx, s, b.x, th);
      const skin = this.skin();
      if (this.state !== 'dead') {
        for (let i = 0; i < this.trail.length; i++) {
          const p = this.trail[i], a = (i / this.trail.length) * (skin.ghost ? 0.25 : 0.35), s = 6 + (i / this.trail.length) * 12;
          ctx.globalAlpha = a; ctx.fillStyle = art.trailColor(skin, this.t, this.trail.length - i); ctx.fillRect(p.x - s / 2 - (this.trail.length - i) * 2, p.y - s / 2, s, s);
        }
        ctx.globalAlpha = 1;
        art.scarf(ctx, this.scarf, skin, this.t);
        const lift = this.sq * 4 * (b.g > 0 ? 1 : -1);
        art.player(ctx, b.x + 15, b.y + 15 + lift, skin, { t: this.t, fy: this.fy, sq: this.sq, blink: this.blink > 0, run: this.run, air: !b.grounded, mood: this.mood });
      }
      for (const p of this.parts) {
        ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.col;
        if (p.shape === 'sq') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size); ctx.restore(); }
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill(); }
      }
      ctx.globalAlpha = 1; ctx.restore();
      if (L.finale && this.mode === 'level') art.chase(ctx, VW, top, bot, this.t, this.pct, this.px());
      // coins flying into the HUD counter
      if (this.fly.length) {
        const tg = GG.ui.coinTarget(), tx = tg ? tg.x / S : VW - 40, ty = tg ? tg.y / S - oy : top + 24;
        for (const f of this.fly) { const k = f.t * f.t * (3 - 2 * f.t), x = f.x + (tx - f.x) * k, y = f.y + (ty - f.y) * k - Math.sin(f.t * Math.PI) * 40; art.coin(ctx, x, y, this.t * 2, 0.8); }
      }
      if (this.prompt && this.ts < 0.5) art.prompt(ctx, b.x - this.camX + 15, b.y + 15, b.g, VW, top, bot, this.t);
      if (this.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${this.flash * 0.6})`; ctx.fillRect(0, top, VW, bot - top); }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this.vig, 0, 0, Wp, Hp);
      if (this.glitchT > 0) art.glitch(ctx, this.glitchT, dpr);
    },
  };
})();
