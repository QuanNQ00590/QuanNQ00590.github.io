/* Tinker Bench — nhạc nền và hiệu ứng âm thanh tổng hợp hoàn toàn bằng Web Audio API.
   Không tải bất kỳ tệp âm thanh ngoài nào. */
(function () {
  'use strict';

  const TB = (window.TB = window.TB || {});
  const BPM = 84;
  const BEAT = 60 / BPM;
  const SIXTEENTH = BEAT / 4;

  // Vòng hợp âm ấm áp kiểu lo-fi: Fmaj7 → Am7 → Dm7 → Bbmaj7
  const PROGRESSION = [
    { root: 41, notes: [53, 57, 60, 64] },
    { root: 45, notes: [57, 60, 64, 67] },
    { root: 38, notes: [50, 53, 57, 60] },
    { root: 46, notes: [58, 62, 65, 69] }
  ];

  const MELODY = [
    [72, 76, 77, 76, 72, 69, 72, 65],
    [69, 72, 76, 72, 67, 64, 67, 69],
    [74, 77, 81, 77, 76, 72, 69, 72],
    [70, 74, 77, 74, 72, 69, 65, 69]
  ];
  const MELODY_CHANCE = [1, 1, 0.72, 0.86, 1, 0.68, 0.9, 1];

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.musicOut = null;
      this.sfxOut = null;
      this.noiseBuffer = null;
      this.musicOn = true;
      this.sfxOn = true;
      this._musicTimer = null;
      this._step = 0;
      this._nextTime = 0;
    }

    unlock() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        const ctx = new AC();
        this.ctx = ctx;

        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 22;
        comp.ratio.value = 3.2;
        comp.attack.value = 0.004;
        comp.release.value = 0.24;
        comp.connect(ctx.destination);

        this.master = ctx.createGain();
        this.master.gain.value = 0.82;
        this.master.connect(comp);

        this.musicOut = ctx.createGain();
        this.musicOut.gain.value = this.musicOn ? 0.55 : 0.0001;
        const musicShelf = ctx.createBiquadFilter();
        musicShelf.type = 'lowpass';
        musicShelf.frequency.value = 2400;
        musicShelf.Q.value = 0.4;
        this.musicOut.connect(musicShelf);
        musicShelf.connect(this.master);

        this.sfxOut = ctx.createGain();
        this.sfxOut.gain.value = this.sfxOn ? 0.9 : 0.0001;
        this.sfxOut.connect(this.master);

        // Bộ đệm nhiễu trắng dùng cho trống và hiệu ứng cọ / tua vít
        const len = Math.floor(ctx.sampleRate * 1.5);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this.noiseBuffer = buf;

        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        if (this.musicOn) this.startMusic();
      } catch (err) {
        this.ctx = null;
      }
    }

    setMusic(on) {
      this.musicOn = !!on;
      if (this.ctx && this.musicOut) {
        const now = this.ctx.currentTime;
        this.musicOut.gain.cancelScheduledValues(now);
        this.musicOut.gain.setTargetAtTime(this.musicOn ? 0.55 : 0.0001, now, 0.18);
        if (this.musicOn) this.startMusic();
      }
    }

    setSfx(on) {
      this.sfxOn = !!on;
      if (this.ctx && this.sfxOut) {
        const now = this.ctx.currentTime;
        this.sfxOut.gain.cancelScheduledValues(now);
        this.sfxOut.gain.setTargetAtTime(this.sfxOn ? 0.9 : 0.0001, now, 0.06);
      }
    }

    startMusic() {
      if (!this.ctx || !this.musicOn || this._musicTimer) return;
      this._step = 0;
      this._nextTime = this.ctx.currentTime + 0.16;
      this._musicTimer = setInterval(() => this._scheduler(), 45);
    }

    stopMusic() {
      if (this._musicTimer) {
        clearInterval(this._musicTimer);
        this._musicTimer = null;
      }
    }

    _scheduler() {
      if (!this.ctx) return;
      if (this.ctx.state !== 'running') return;
      // Nếu tab vừa bị treo / ẩn khiến bộ lập lịch chạy trễ, bỏ qua phần đã lỡ thay vì dồn nốt.
      if (this._nextTime < this.ctx.currentTime - 0.06) {
        this._nextTime = this.ctx.currentTime + 0.08;
      }
      const horizon = this.ctx.currentTime + 0.18;
      let guard = 0;
      while (this._nextTime < horizon && guard++ < 12) {
        const swing = this._step % 2 === 1 ? SIXTEENTH * 0.14 : 0;
        this._scheduleStep(this._step, this._nextTime + swing);
        this._nextTime += SIXTEENTH;
        this._step++;
      }
    }

    _scheduleStep(step, t) {
      const s = step % 16;
      const bar = Math.floor(step / 16) % PROGRESSION.length;
      const chord = PROGRESSION[bar];

      // Pad hợp âm đầu mỗi ô nhịp
      if (s === 0) {
        chord.notes.forEach((n, i) => {
          this._pad(n, t + i * 0.012, BEAT * 4, 0.03);
        });
      }

      // Giai điệu piano điện ở các nốt đơn
      if (s % 2 === 0) {
        const idx = s / 2;
        const note = MELODY[bar][idx];
        if (Math.random() < MELODY_CHANCE[idx]) {
          this._epiano(note, t + (Math.random() - 0.5) * 0.012, BEAT * 0.62, 0.075 + Math.random() * 0.02);
        }
      }

      // Bass
      if (s === 0) this._bass(chord.root, t, BEAT * 1.35, 0.12);
      if (s === 6) this._bass(chord.root + 7, t, BEAT * 0.45, 0.062);
      if (s === 10) this._bass(chord.root, t, BEAT * 1.0, 0.095);

      // Trống nhẹ nhàng
      if (s === 0) this._kick(t, 0.24);
      if (s === 7) this._kick(t, 0.11);
      if (s === 10) this._kick(t, 0.18);
      if (s === 4 || s === 12) this._snare(t, s === 12 ? 0.085 : 0.065);
      if (s % 2 === 0) this._hat(t, s === 14 ? 0.042 : 0.026, s === 14);
      if (s === 11 || s === 15) this._hat(t, 0.018, false);
    }

    _midi(n) {
      return 440 * Math.pow(2, (n - 69) / 12);
    }

    _pad(midi, t, dur, peak) {
      const ctx = this.ctx;
      const freq = this._midi(midi);
      const g = ctx.createGain();
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(520, t);
      filt.frequency.linearRampToValueAtTime(980, t + dur * 0.5);
      filt.frequency.linearRampToValueAtTime(520, t + dur);
      filt.Q.value = 0.5;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + Math.min(0.6, dur * 0.3));
      g.gain.setValueAtTime(peak, t + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.7);

      const o1 = ctx.createOscillator();
      o1.type = 'triangle';
      o1.frequency.value = freq;
      o1.detune.value = -4;
      const o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.value = freq;
      o2.detune.value = 5;
      o1.connect(filt);
      o2.connect(filt);
      filt.connect(g);
      g.connect(this.musicOut);
      o1.start(t);
      o2.start(t);
      o1.stop(t + dur + 0.8);
      o2.stop(t + dur + 0.8);
    }

    _epiano(midi, t, dur, peak) {
      const ctx = this.ctx;
      const freq = this._midi(midi);
      const g = ctx.createGain();
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(1900, t);
      filt.frequency.exponentialRampToValueAtTime(680, t + dur);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.35);

      const o1 = ctx.createOscillator();
      o1.type = 'sine';
      o1.frequency.value = freq;
      const o2 = ctx.createOscillator();
      o2.type = 'triangle';
      o2.frequency.value = freq * 2.002;
      const g2 = ctx.createGain();
      g2.gain.value = 0.18;
      o1.connect(filt);
      o2.connect(g2);
      g2.connect(filt);
      filt.connect(g);
      g.connect(this.musicOut);
      o1.start(t);
      o2.start(t);
      o1.stop(t + dur + 0.45);
      o2.stop(t + dur + 0.45);
    }

    _bass(midi, t, dur, peak) {
      const ctx = this.ctx;
      const freq = this._midi(midi);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.16);

      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, t);
      const o2 = ctx.createOscillator();
      o2.type = 'triangle';
      o2.frequency.setValueAtTime(freq * 2, t);
      const g2 = ctx.createGain();
      g2.gain.value = 0.2;
      o.connect(g);
      o2.connect(g2);
      g2.connect(g);
      g.connect(this.musicOut);
      o.start(t);
      o2.start(t);
      o.stop(t + dur + 0.25);
      o2.stop(t + dur + 0.25);
    }

    _kick(t, peak) {
      const ctx = this.ctx;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(125, t);
      o.frequency.exponentialRampToValueAtTime(46, t + 0.12);
      g.gain.setValueAtTime(peak, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g);
      g.connect(this.musicOut);
      o.start(t);
      o.stop(t + 0.25);
    }

    _snare(t, peak) {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 1750;
      filt.Q.value = 0.7;
      const g = ctx.createGain();
      g.gain.setValueAtTime(peak, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.musicOut);
      src.start(t, Math.random() * 0.8, 0.2);
    }

    _hat(t, peak, open) {
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = ctx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.value = 7600;
      const g = ctx.createGain();
      const dur = open ? 0.2 : 0.045;
      g.gain.setValueAtTime(peak, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.musicOut);
      src.start(t, Math.random() * 1.0, dur + 0.03);
    }

    /* ---------------- Hiệu ứng âm thanh ---------------- */

    _tone(opts) {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const t = ctx.currentTime + (opts.delay || 0);
      const dur = opts.dur || 0.12;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = opts.type || 'sine';
      o.frequency.setValueAtTime(opts.freq, t);
      if (opts.to) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t + dur);
      const peak = opts.vol || 0.1;
      const attack = opts.attack === undefined ? 0.005 : opts.attack;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + (opts.tail || 0.04));
      let node = o;
      if (opts.filter) {
        const f = ctx.createBiquadFilter();
        f.type = opts.filter;
        f.frequency.value = opts.filterFreq || 1200;
        f.Q.value = opts.q || 0.7;
        node.connect(f);
        node = f;
      }
      node.connect(g);
      g.connect(opts.dest === 'music' ? this.musicOut : this.sfxOut);
      o.start(t);
      o.stop(t + dur + (opts.tail || 0.04) + 0.03);
    }

    _noise(opts) {
      if (!this.ctx) return;
      const ctx = this.ctx;
      const t = ctx.currentTime + (opts.delay || 0);
      const dur = opts.dur || 0.08;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f = ctx.createBiquadFilter();
      f.type = opts.type || 'bandpass';
      f.frequency.value = opts.freq || 2000;
      if (opts.toFreq) f.frequency.exponentialRampToValueAtTime(opts.toFreq, t + dur);
      f.Q.value = opts.q === undefined ? 0.8 : opts.q;
      const g = ctx.createGain();
      const peak = opts.vol || 0.1;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + (opts.attack || 0.006));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.03);
      src.connect(f);
      f.connect(g);
      g.connect(this.sfxOut);
      src.start(t, Math.random() * 1.1, dur + 0.06);
    }

    sfx(name) {
      if (!this.ctx || !this.sfxOn) return;
      switch (name) {
        case 'click':
          this._tone({ freq: 620, to: 780, dur: 0.055, vol: 0.075, type: 'sine' });
          break;
        case 'tab':
          this._tone({ freq: 500, to: 660, dur: 0.05, vol: 0.06, type: 'triangle' });
          break;
        case 'uiOpen':
          this._tone({ freq: 440, to: 520, dur: 0.08, vol: 0.07, type: 'sine' });
          this._tone({ freq: 660, to: 780, dur: 0.1, vol: 0.06, type: 'sine', delay: 0.06 });
          break;
        case 'uiClose':
          this._tone({ freq: 560, to: 430, dur: 0.08, vol: 0.06, type: 'sine' });
          this._tone({ freq: 380, to: 300, dur: 0.1, vol: 0.05, type: 'sine', delay: 0.05 });
          break;
        case 'ratchet':
          this._noise({ type: 'highpass', freq: 2600, dur: 0.028, vol: 0.07, q: 0.6 });
          this._tone({ freq: 210 + Math.random() * 40, to: 150, dur: 0.03, vol: 0.032, type: 'square', filter: 'lowpass', filterFreq: 900 });
          break;
        case 'screwDone':
          this._noise({ type: 'highpass', freq: 3000, dur: 0.04, vol: 0.06 });
          this._tone({ freq: 500, to: 940, dur: 0.13, vol: 0.15, type: 'triangle' });
          this._tone({ freq: 1320, dur: 0.12, vol: 0.055, type: 'sine', delay: 0.06 });
          break;
        case 'coverPop':
          this._tone({ freq: 220, to: 72, dur: 0.2, vol: 0.22, type: 'sine' });
          this._noise({ type: 'lowpass', freq: 700, dur: 0.13, vol: 0.12 });
          break;
        case 'brush':
          this._noise({ type: 'bandpass', freq: 1200 + Math.random() * 1000, q: 0.9, dur: 0.13, vol: 0.085, attack: 0.03 });
          this._noise({ type: 'highpass', freq: 3600, dur: 0.07, vol: 0.025, attack: 0.02 });
          break;
        case 'dustDone':
          [660, 880, 1175].forEach((f, i) => this._tone({ freq: f, dur: 0.2, vol: 0.1, type: 'sine', delay: i * 0.07 }));
          break;
        case 'partOut':
          this._tone({ freq: 200, to: 82, dur: 0.14, vol: 0.11, type: 'square', filter: 'lowpass', filterFreq: 800 });
          this._noise({ type: 'lowpass', freq: 900, dur: 0.06, vol: 0.1 });
          break;
        case 'partIn':
          this._noise({ type: 'bandpass', freq: 2500, q: 2, dur: 0.04, vol: 0.15 });
          this._tone({ freq: 420, to: 570, dur: 0.09, vol: 0.13, type: 'triangle' });
          this._tone({ freq: 840, to: 880, dur: 0.12, vol: 0.07, type: 'sine', delay: 0.06 });
          break;
        case 'error':
          this._tone({ freq: 150, to: 118, dur: 0.12, vol: 0.075, type: 'sawtooth', filter: 'lowpass', filterFreq: 650 });
          this._tone({ freq: 150, to: 110, dur: 0.13, vol: 0.075, type: 'sawtooth', filter: 'lowpass', filterFreq: 650, delay: 0.15 });
          break;
        case 'snap':
          this._noise({ type: 'lowpass', freq: 1500, dur: 0.06, vol: 0.14 });
          this._tone({ freq: 270, to: 120, dur: 0.12, vol: 0.16, type: 'sine' });
          this._tone({ freq: 720, dur: 0.08, vol: 0.045, type: 'sine', delay: 0.03 });
          break;
        case 'coin':
          this._tone({ freq: 988, dur: 0.2, vol: 0.11, type: 'sine' });
          this._tone({ freq: 1319, dur: 0.26, vol: 0.11, type: 'sine', delay: 0.075 });
          this._tone({ freq: 1568, dur: 0.22, vol: 0.045, type: 'triangle', delay: 0.14 });
          break;
        case 'powerOn':
          this._tone({ freq: 85, to: 170, dur: 0.5, vol: 0.11, type: 'sine', attack: 0.06 });
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            this._tone({ freq: f, dur: 0.34, vol: 0.115, type: 'triangle', delay: i * 0.1, attack: 0.012 });
          });
          this._noise({ type: 'highpass', freq: 4200, dur: 0.55, vol: 0.035, attack: 0.12 });
          this._tone({ freq: 1318.5, dur: 0.5, vol: 0.055, type: 'sine', delay: 0.48, attack: 0.02 });
          this._tone({ freq: 1568, dur: 0.5, vol: 0.045, type: 'sine', delay: 0.56, attack: 0.02 });
          break;
        case 'jobDone':
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
            this._tone({ freq: f, dur: 0.42, vol: 0.11, type: 'triangle', delay: i * 0.09, attack: 0.01 });
          });
          this._tone({ freq: 130.8, dur: 0.55, vol: 0.1, type: 'sine', delay: 0.02 });
          this._noise({ type: 'highpass', freq: 5200, dur: 0.5, vol: 0.032, delay: 0.38, attack: 0.05 });
          break;
        case 'levelUp':
          [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach((f, i) => {
            this._tone({ freq: f, dur: 0.36, vol: 0.1, type: 'triangle', delay: i * 0.08, attack: 0.01 });
          });
          break;
        case 'scanOk':
          this._tone({ freq: 880, to: 1040, dur: 0.11, vol: 0.09, type: 'sine' });
          this._tone({ freq: 1320, dur: 0.16, vol: 0.075, type: 'sine', delay: 0.09 });
          break;
        case 'scanFault':
          this._tone({ freq: 240, to: 190, dur: 0.14, vol: 0.085, type: 'sawtooth', filter: 'lowpass', filterFreq: 720 });
          this._tone({ freq: 215, to: 160, dur: 0.16, vol: 0.08, type: 'sawtooth', filter: 'lowpass', filterFreq: 720, delay: 0.16 });
          break;
        case 'reconnect':
          this._noise({ type: 'bandpass', freq: 2300, q: 1.8, dur: 0.045, vol: 0.12 });
          this._tone({ freq: 520, to: 760, dur: 0.1, vol: 0.11, type: 'triangle' });
          this._tone({ freq: 1040, dur: 0.12, vol: 0.055, type: 'sine', delay: 0.07 });
          break;
        case 'paintSpray':
          this._noise({ type: 'bandpass', freq: 4200, q: 0.7, dur: 0.22, vol: 0.085, attack: 0.03 });
          this._tone({ freq: 1900, to: 1200, dur: 0.18, vol: 0.025, type: 'sine', delay: 0.02 });
          break;
        case 'cashRegister':
          this._noise({ type: 'bandpass', freq: 2800, q: 1.2, dur: 0.08, vol: 0.09 });
          this._tone({ freq: 1318.5, dur: 0.22, vol: 0.12, type: 'triangle' });
          this._tone({ freq: 1760, dur: 0.34, vol: 0.11, type: 'sine', delay: 0.09 });
          this._tone({ freq: 2093, dur: 0.3, vol: 0.05, type: 'sine', delay: 0.16 });
          break;
        case 'reward':
          [659.25, 880, 1108.7, 1318.5, 1760].forEach((f, i) => {
            this._tone({ freq: f, dur: 0.3, vol: 0.095, type: 'triangle', delay: i * 0.07, attack: 0.008 });
          });
          this._noise({ type: 'highpass', freq: 5200, dur: 0.35, vol: 0.03, delay: 0.22, attack: 0.04 });
          break;
        default:
          break;
      }
    }
  }

  TB.AudioEngine = AudioEngine;
})();
