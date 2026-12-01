'use strict';
/* Tiny synth: sound effects + a procedural background tune. No audio files needed. */
const SFX = {
  pop: [520, 260, 0.08, 'triangle', 0.12], clank: [900, 700, 0.06, 'square', 0.05], zap: [1200, 150, 0.25, 'sawtooth', 0.06],
  boom: [180, 50, 0.3, 'triangle', 0.22], hurt: [150, 60, 0.35, 'sawtooth', 0.12], power: [400, 1200, 0.2, 'square', 0.05],
  shoot: [300, 200, 0.08, 'triangle', 0.05], oops: [300, 100, 0.3, 'square', 0.07], level: [500, 1000, 0.3, 'triangle', 0.1],
  whoosh: [200, 600, 0.35, 'sawtooth', 0.04], erase: [700, 90, 0.2, 'square', 0.06], fever: [300, 1500, 0.5, 'square', 0.07],
  click: [660, 520, 0.05, 'triangle', 0.08], coin: [990, 1480, 0.12, 'square', 0.05], card: [440, 880, 0.15, 'triangle', 0.09],
  // boss sounds
  roar: [170, 42, 0.9, 'sawtooth', 0.14], rumble: [70, 32, 0.7, 'triangle', 0.3], fire: [420, 90, 0.22, 'sawtooth', 0.035],
  rock: [230, 60, 0.2, 'square', 0.08], web: [620, 240, 0.18, 'triangle', 0.07], thud: [95, 40, 0.22, 'triangle', 0.26]
};
const Sound = {
  ctx: null, master: null, sfxGain: null, musicGain: null,
  sfxOn: true, musicOn: true, adMuted: false, platformMuted: false, tempo: 100, lastPop: 0, bossMode: false,
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
        this.sfxGain = this.ctx.createGain(); this.sfxGain.connect(this.master);
        this.musicGain = this.ctx.createGain(); this.musicGain.connect(this.master);
        this.applyVolume(); this.startMusic();
      }
      if (this.ctx.state === 'suspended' && !this.adMuted) this.ctx.resume();
    } catch (e) {}
  },
  applyVolume() {
    if (!this.ctx) return;
    this.master.gain.value = this.adMuted || this.platformMuted ? 0 : 1;
    this.sfxGain.gain.value = this.sfxOn ? 1 : 0;
    this.musicGain.gain.value = this.musicOn ? 0.5 : 0;
  },
  setAdMute(m) {
    this.adMuted = m; this.applyVolume();
    try { if (this.ctx) m ? this.ctx.suspend() : this.ctx.resume(); } catch (e) {}
  },
  play(k, pitch = 1) {
    if (!this.ctx || !this.sfxOn || this.adMuted || this.platformMuted) return;
    if (k === 'pop') { if (this.ctx.currentTime - this.lastPop < 0.03) return; this.lastPop = this.ctx.currentTime; }
    const P = SFX[k]; if (!P) return;
    try {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(), t = this.ctx.currentTime;
      o.type = P[3]; o.frequency.setValueAtTime(P[0] * pitch, t); o.frequency.exponentialRampToValueAtTime(P[1] * pitch, t + P[2]);
      g.gain.setValueAtTime(P[4], t); g.gain.exponentialRampToValueAtTime(0.001, t + P[2]);
      o.connect(g); g.connect(this.sfxGain); o.start(t); o.stop(t + P[2] + 0.02);
    } catch (e) {}
  },
  tone(freq, t, dur, type, vol) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.musicGain); o.start(t); o.stop(t + dur + 0.05);
  },
  startMusic() {
    this.step = 0; this.nextT = this.ctx.currentTime + 0.1;
    setInterval(() => this.schedule(), 60);
  },
  schedule() {
    try { this._schedule(); } catch (e) {} // a bad audio frame must never throw out of the timer
  },
  _schedule() {
    if (!this.ctx || this.ctx.state !== 'running' || !this.musicOn) { if (this.ctx) this.nextT = this.ctx.currentTime + 0.1; return; }
    const eighth = 60 / this.tempo / 2;
    while (this.nextT < this.ctx.currentTime + 0.25) { this.note(this.step, this.nextT); this.nextT += eighth; this.step++; }
  },
  note(i, t) {
    // I - vi - IV - V in C, 2 bars each. Boss fights switch to a darker Am - F - G - E with a pounding drum.
    const prog = this.bossMode ? [[-3, 0, 4], [-7, -3, 0], [-5, -1, 2], [-8, -4, -1]] : [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]];
    const chord = prog[Math.floor(i / 16) % 4];
    const f = s => 261.63 * Math.pow(2, s / 12);
    if (this.bossMode) {
      if (i % 4 === 0) this.tone(55, t, 0.2, 'sine', 0.3);
      if (i % 8 === 6) this.tone(62, t, 0.15, 'sine', 0.2);
      if (i % 2 === 1) this.tone(f(chord[0] - 12), t, 0.08, 'sawtooth', 0.02);
    }
    if (i % 4 === 0) this.tone(f(chord[0] - 24), t, 0.35, 'triangle', 0.13);
    if (i % 8 !== 7) { const n = chord[i % 3] + (Math.floor(i / 3) % 2 ? 12 : 0); this.tone(f(n), t, 0.16, 'triangle', 0.045); }
    if (i % 16 === 14) this.tone(f(chord[2] + 12), t, 0.3, 'sine', 0.04);
  }
};

// iOS suspends/interrupts the AudioContext when the app is backgrounded; it can only resume inside a user gesture
['touchend', 'click'].forEach(ev => document.addEventListener(ev, () => {
  if (Sound.ctx && Sound.ctx.state !== 'running' && !Sound.adMuted) { try { Sound.ctx.resume(); } catch (e) {} }
}, { passive: true }));
