'use strict';
// Procedural sound effects and synthwave music (Web Audio, no files).
(function () {
  const GG = window.GG;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const PENT = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];

  // 16 steps per bar. prog = [semitone offset, 0 minor / 1 major] per bar.
  // Songs cycle through 4-bar sections: intro -> groove -> lead -> breakdown.
  // lead = [step within 2 bars, semitone above root, length in steps]
  const TRACKS = {
    menu: { bpm: 100, root: 57, prog: [[0, 0], [-4, 1], [3, 1], [-2, 1]],
      kick: 'x.......x.......', snare: '........x.......', hat: '..x...x...x...x.',
      bass: 'o.....o...o.....', arp: 'x.x.x.x.x.x.x.x.', seq: [0, 7, 12, 7, 3, 7], bassW: 'triangle', leadW: 'triangle',
      lead: [[0, 12, 4], [4, 15, 2], [6, 14, 2], [8, 12, 6], [16, 10, 4], [20, 12, 2], [22, 7, 2], [24, 10, 8]] },
    city: { bpm: 112, root: 52, prog: [[0, 0], [-4, 1], [-7, 1], [-2, 1]],
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.',
      bass: 'o.oOo.oOo.oOo.oO', arp: 'xxxxxxxxxxxxxxxx', seq: [0, 3, 7, 12, 7, 3], bassW: 'sawtooth', leadW: 'square',
      lead: [[0, 19, 3], [3, 17, 3], [6, 15, 2], [8, 12, 4], [12, 15, 4], [16, 19, 3], [19, 22, 3], [22, 24, 2], [24, 22, 4], [28, 19, 4]] },
    factory: { bpm: 126, root: 50, prog: [[0, 0], [0, 0], [-2, 1], [-4, 1]],
      kick: 'x..x..x.x..x..x.', snare: '....x.......x..x', hat: 'xxxxxxxxxxxxxxxx',
      bass: 'o.o.O.o.o.o.O.oo', arp: '.x.x.x.x.x.x.x.x', seq: [0, 7, 10, 12, 15, 12, 10, 7], bassW: 'square', leadW: 'sawtooth',
      lead: [[0, 12, 2], [2, 12, 2], [4, 15, 2], [6, 12, 2], [8, 17, 4], [12, 15, 4], [16, 12, 2], [18, 12, 2], [20, 10, 2], [22, 12, 2], [24, 7, 8]] },
    void: { bpm: 140, root: 49, prog: [[0, 0], [1, 1], [-4, 1], [-5, 0]],
      kick: 'x...x...x...x.x.', snare: '....x.......x...', hat: '.xxx.xxx.xxx.xxx',
      bass: 'oooOoooOoooOoOoO', arp: 'x..x..x..x..x.x.', seq: [0, 12, 7, 3, 15, 10], bassW: 'sawtooth', leadW: 'square',
      lead: [[0, 24, 2], [2, 22, 2], [4, 19, 4], [8, 15, 2], [10, 19, 2], [12, 13, 4], [16, 24, 2], [18, 27, 2], [20, 24, 4], [24, 19, 8]] },
  };

  const A = GG.audio = {
    ctx: null, ext: false, ad: false, hidden: false, track: null, trackName: null, step: 0, nextT: 0, timer: null,

    init() {
      if (this.ctx) return;
      try {
        const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
        const c = this.ctx = new C();
        const comp = c.createDynamicsCompressor();
        comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
        this.master = c.createGain(); this.master.connect(comp); comp.connect(c.destination);
        this.mus = c.createGain(); this.mus.connect(this.master);
        this.fx = c.createGain(); this.fx.connect(this.master);
        // reverb send (generated impulse)
        const len = Math.floor(c.sampleRate * 1.8), ir = c.createBuffer(2, len, c.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
        const rev = c.createConvolver(); rev.buffer = ir; this.rev = c.createGain(); this.rev.gain.value = 0.35; this.rev.connect(rev); rev.connect(this.mus);
        // sidechain-style ducking bus for pads and arps
        this.duck = c.createGain(); this.duck.connect(this.mus); this.duck.connect(this.rev);
        this.arpBus = c.createGain(); this.arpBus.connect(this.duck);
        const dl = c.createDelay(1); dl.delayTime.value = 0.27; const fb = c.createGain(); fb.gain.value = 0.3;
        this.arpBus.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(this.duck);
        this.leadBus = c.createGain(); this.leadBus.connect(this.mus); this.leadBus.connect(this.rev); this.leadBus.connect(dl);
        const nl = c.sampleRate; this.noiseBuf = c.createBuffer(1, nl, c.sampleRate);
        const nd = this.noiseBuf.getChannelData(0); for (let i = 0; i < nl; i++) nd[i] = Math.random() * 2 - 1;
        this.apply();
      } catch (e) { this.ctx = null; }
    },
    unlock() {
      this.init(); if (!this.ctx) return;
      if (this.ctx.state === 'suspended' && !this.hidden) this.ctx.resume().catch(() => {});
      if (this.track && !this.timer) { this.nextT = this.ctx.currentTime + 0.1; this.timer = setInterval(() => this.sched(), 25); }
    },
    apply() {
      if (!this.ctx) return;
      const s = GG.save.d || { music: true, sfx: true }, t = this.ctx.currentTime;
      this.master.gain.setTargetAtTime(this.ext || this.ad || this.hidden ? 0 : 1, t, 0.02);
      this.mus.gain.setTargetAtTime(s.music ? 0.32 : 0, t, 0.05);
      this.fx.gain.setTargetAtTime(s.sfx ? 0.5 : 0, t, 0.02);
    },
    setExt(m) { this.ext = m; this.apply(); },
    setAd(m) { this.ad = m; this.apply(); },
    setHidden(h) { this.hidden = h; this.apply(); },

    osc(type, f, t, dur, vol, dest, f2, attack, detune) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (detune) o.detune.value = detune;
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (attack || 0.005));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.03);
    },
    // Oscillator through a low-pass filter (bass, pads, leads).
    voice(type, f, t, dur, vol, dest, cut, attack, detune) {
      const c = this.ctx, o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain();
      o.type = type; o.frequency.value = f; if (detune) o.detune.value = detune;
      fl.type = 'lowpass'; fl.frequency.setValueAtTime(cut, t); fl.Q.value = 2;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (attack || 0.01)); g.gain.setTargetAtTime(0.0001, t + dur * 0.7, dur * 0.25);
      o.connect(fl); fl.connect(g); g.connect(dest); o.start(t); o.stop(t + dur * 1.6 + 0.05);
      return fl;
    },
    noise(t, dur, vol, dest, ftype, freq, q) {
      const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.noiseBuf; f.type = ftype; f.frequency.value = freq; f.Q.value = q || 1;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
    },

    play(name, arg) {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime, d = this.fx;
      switch (name) {
        case 'flip': arg > 0 ? this.osc('square', 700, t, 0.1, 0.07, d, 330) : this.osc('square', 330, t, 0.1, 0.07, d, 700);
          this.noise(t, 0.12, 0.14, d, 'bandpass', arg > 0 ? 1800 : 3200, 1.5); break;
        case 'pad': this.osc('sine', 260, t, 0.25, 0.25, d, 900); this.osc('square', 520, t, 0.12, 0.05, d, 1400); break;
        case 'ring': [1319, 1760, 2637].forEach((f, i) => this.osc('triangle', f, t + i * 0.03, 0.35, 0.09, d)); this.noise(t, 0.2, 0.08, d, 'highpass', 6000); break;
        case 'gate': for (let i = 0; i < 6; i++) this.osc('square', 200 + Math.random() * 1400, t + i * 0.025, 0.03, 0.06, d); this.noise(t, 0.2, 0.15, d, 'bandpass', 1200, 3); break;
        case 'land': this.noise(t, 0.05, 0.1, d, 'lowpass', 500); break;
        case 'coin': { const f = 988 * Math.pow(2, PENT[Math.min(arg || 0, PENT.length - 1)] / 12); this.osc('square', f, t, 0.06, 0.05, d); this.osc('square', f * 1.335, t + 0.05, 0.14, 0.05, d); this.osc('sine', f * 2, t + 0.05, 0.2, 0.03, d); break; }
        case 'die': this.noise(t, 0.55, 0.45, d, 'lowpass', 1600); this.osc('sawtooth', 320, t, 0.5, 0.16, d, 40);
          for (let i = 0; i < 4; i++) this.osc('square', 900 - i * 180, t + i * 0.04, 0.04, 0.05, d); break;
        case 'cp': [523, 659, 784, 1047].forEach((f, i) => this.osc('triangle', f, t + i * 0.07, 0.22, 0.13, d)); break;
        case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => this.osc('square', f, t + i * 0.09, 0.3, 0.06, d));
          [262, 330, 392].forEach((f) => this.osc('triangle', f, t, 1, 0.08, d)); break;
        case 'star': { const i = Math.min(2, arg || 0); this.osc('triangle', [784, 988, 1319][i], t, 0.35, 0.15, d); this.osc('sine', [1568, 1976, 2637][i], t, 0.25, 0.05, d); break; }
        case 'click': this.osc('triangle', 620, t, 0.05, 0.08, d, 900); break;
        case 'buy': [880, 1109, 1319, 1760].forEach((f, i) => this.osc('square', f, t + i * 0.05, 0.12, 0.05, d)); break;
        case 'error': this.osc('square', 180, t, 0.2, 0.08, d, 110); break;
        case 'go': this.noise(t, 0.35, 0.16, d, 'bandpass', 900, 0.8); this.osc('sawtooth', 110, t, 0.35, 0.07, d, 440); break;
      }
    },

    music(name) {
      if (this.trackName === name) return;
      this.trackName = name; this.track = TRACKS[name] || null; this.step = 0;
      if (!this.ctx) return;
      this.nextT = this.ctx.currentTime + 0.08;
      if (!this.timer) this.timer = setInterval(() => this.sched(), 25);
    },
    sched() {
      const c = this.ctx; if (!c || !this.track || c.state !== 'running') return;
      if (this.nextT < c.currentTime - 0.2) this.nextT = c.currentTime + 0.05;
      const spb = 60 / this.track.bpm / 4;
      while (this.nextT < c.currentTime + 0.12) { this.playStep(this.step, this.nextT, spb); this.nextT += spb; this.step++; }
    },
    playStep(s, t, spb) {
      const T = this.track, st = s % 16, barN = Math.floor(s / 16), bar = barN % 4, sec = Math.floor(barN / 4) % 4, m = this.mus;
      const [ro, q] = T.prog[bar], root = T.root + ro, third = q ? 4 : 3;
      const drums = sec !== 3, full = sec === 1 || sec === 2;
      if (drums && T.kick[st] === 'x') {
        this.osc('sine', 150, t, 0.28, 0.9, m, 38);
        this.duck.gain.setValueAtTime(0.4, t); this.duck.gain.linearRampToValueAtTime(1, t + spb * 2.5);
      }
      if (full && T.snare[st] === 'x') { this.noise(t, 0.16, 0.3, m, 'bandpass', 1900, 0.7); this.noise(t, 0.3, 0.06, this.rev, 'bandpass', 1900, 0.7); this.osc('triangle', 210, t, 0.08, 0.14, m, 120); }
      if (sec === 3 && bar === 3 && st >= 8 && st % 2 === 0) this.noise(t, 0.08, 0.05 + st * 0.012, m, 'bandpass', 1900, 0.7);
      if (drums && T.hat[st] === 'x') this.noise(t, 0.035, st % 4 === 2 ? 0.09 : (full ? 0.05 : 0.03), m, 'highpass', 7500);
      const b = T.bass[st];
      if (sec !== 3 && (b === 'o' || b === 'O')) {
        const f = this.voice(T.bassW, mtof(root - 12 + (b === 'O' ? 12 : 0)), t, spb * 1.4, 0.24, m, 900);
        f.frequency.exponentialRampToValueAtTime(240, t + spb * 1.5);
        if (st % 4 === 0) this.osc('sine', mtof(root - 24), t, spb * 2, 0.18, m);
      }
      if (sec !== 0 && T.arp[st] === 'x') {
        let n = T.seq[s % T.seq.length]; if (n === 3) n = third; if (n === 15) n = 12 + third;
        this.osc(T.leadW, mtof(root + 12 + n), t, spb * 0.9, 0.028, this.arpBus);
      }
      if (st === 0 && (sec === 0 || sec === 3 || T.pad)) {
        for (const n of [0, third, 7, 12]) for (const dt of [-8, 8]) this.voice('sawtooth', mtof(root + n), t, spb * 16, 0.012, this.duck, 1100, 0.35, dt);
      }
      if (sec === 2) {
        const p = s % 32;
        for (const [ls, semi, len] of T.lead) if (ls === p) {
          this.voice(T.leadW, mtof(T.root + semi), t, spb * len, 0.05, this.leadBus, 2400, 0.01);
          this.voice('sine', mtof(T.root + semi + 12), t, spb * len, 0.02, this.leadBus, 4000, 0.01);
        }
      }
    },
  };
})();
