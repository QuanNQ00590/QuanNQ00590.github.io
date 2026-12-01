// Web Audio ile sentezlenen sesler — dosya indirmez, tek HTML içinde çalışır.
export class Sound {
  constructor() {
    this.ctx = null; this.on = true; this.musicOn = true;
    this.scratchG = null; this.musicT = 0; this.step = 0; this.theme = 'sky';
  }
  unlock() {
    if (this.held) return;   // reklam sırasında girdi geldi diye bağlam geri açılmasın
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = this.on ? 0.8 : 0; this.master.connect(ctx.destination);
    this.musicBus = ctx.createGain(); this.musicBus.gain.value = this.musicOn ? 0.22 : 0; this.musicBus.connect(this.master);
    // beyaz gürültü tamponu
    const len = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // sürekli kalem cızırtısı: bant geçiren gürültü, sesi çizim hızına bağlı
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 1.4;
    this.scratchG = ctx.createGain(); this.scratchG.gain.value = 0;
    src.connect(bp).connect(this.scratchG).connect(this.master); src.start();
    this.scratchBP = bp;
    // tekerlek vızıltısı
    const src2 = ctx.createBufferSource(); src2.buffer = this.noise; src2.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400;
    this.rollG = ctx.createGain(); this.rollG.gain.value = 0;
    src2.connect(lp).connect(this.rollG).connect(this.master); src2.start();
    this.rollLP = lp;
  }
  setOn(v) { this.on = v; if (this.master) this.master.gain.value = v ? 0.8 : 0; }
  setMusic(v) { this.musicOn = v; if (this.musicBus) this.musicBus.gain.value = v ? 0.22 : 0; }
  // Reklam: bağlamı askıya al (müzik zamanlayıcısı currentTime durunca kendiliğinden bekler).
  // Oyuncunun kendi ses/müzik ayarına dokunmaz; reklam bitince ses aynı ayarla geri gelir.
  adHold(on) {
    this.held = on;
    if (!this.ctx) return;
    try { if (on) this.ctx.suspend(); else if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume(); } catch { /* yoksay */ }
  }

  tone(freq, dur, { type = 'sine', vol = 0.3, slide = 0, delay = 0, bus = null } = {}) {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus || this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  noiseHit(dur, { vol = 0.3, freq = 1200, q = 0.8, delay = 0 } = {}) {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource(); s.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }

  jump() { this.tone(330, 0.22, { type: 'square', vol: 0.12, slide: 2.2 }); }
  star() { this.tone(988, 0.12, { type: 'triangle', vol: 0.25 }); this.tone(1318, 0.25, { type: 'triangle', vol: 0.22, delay: 0.07 }); }
  checkpoint() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.25, { type: 'triangle', vol: 0.22, delay: i * 0.08 })); }
  spring() { this.tone(180, 0.45, { type: 'sine', vol: 0.4, slide: 3.5 }); this.tone(260, 0.3, { type: 'triangle', vol: 0.15, slide: 2.5, delay: 0.03 }); }
  erase() { this.noiseHit(0.25, { vol: 0.35, freq: 900, q: 0.6 }); }
  clear() { for (let i = 0; i < 3; i++) this.noiseHit(0.18, { vol: 0.3, freq: 700 + i * 300, q: 0.5, delay: i * 0.09 }); }
  empty() { this.tone(220, 0.18, { type: 'square', vol: 0.1 }); this.tone(165, 0.25, { type: 'square', vol: 0.1, delay: 0.12 }); }
  ghost() { this.tone(600, 0.3, { type: 'sine', vol: 0.12, slide: 0.5 }); }
  click() { this.tone(660, 0.07, { type: 'triangle', vol: 0.2 }); }
  death() { this.noiseHit(0.35, { vol: 0.5, freq: 400, q: 0.4 }); this.tone(400, 0.6, { type: 'sawtooth', vol: 0.12, slide: 0.3, delay: 0.05 }); }
  coin() { this.tone(1568, 0.08, { type: 'square', vol: 0.07 }); this.tone(2093, 0.16, { type: 'triangle', vol: 0.12, delay: 0.05 }); }
  chest() { [392, 523, 659].forEach((f, i) => this.tone(f, 0.18, { type: 'triangle', vol: 0.18, delay: i * 0.06 })); }
  chestOpen() { this.noiseHit(0.2, { vol: 0.25, freq: 2500, q: 0.7 }); [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => this.tone(f, 0.22, { type: 'triangle', vol: 0.2, delay: 0.05 + i * 0.07 })); }
  // reklam sırasında oyun sesleri kısılır
  duck(on) { if (this.master) this.master.gain.setTargetAtTime(on || !this.on ? 0 : 0.8, this.ctx.currentTime, 0.05); }
  land(k) { this.noiseHit(0.12, { vol: 0.12 + k * 0.2, freq: 260, q: 0.6 }); this.tone(95, 0.12, { type: 'sine', vol: 0.12 + k * 0.15 }); }
  stageClear() { [659, 784, 988, 1318].forEach((f, i) => this.tone(f, 0.26, { type: 'square', vol: 0.09, delay: i * 0.09 })); [523, 659, 784].forEach((f) => this.tone(f, 0.7, { type: 'triangle', vol: 0.14, delay: 0.38 })); }
  firework() { this.noiseHit(0.5, { vol: 0.18, freq: 900, q: 0.3 }); this.tone(1200 + Math.random() * 800, 0.3, { type: 'sine', vol: 0.05, slide: 0.5 }); }
  setTheme(theme) { this.theme = theme; this.step = 0; this.musicT = 0; }
  win() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', vol: 0.25, delay: i * 0.11 })); }

  // her karede: çizim hızı (m/s) ve bisiklet hızı
  update(dt, drawSpeed, rollSpeed, grounded) {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime;
    this.scratchG.gain.setTargetAtTime(Math.min(0.28, drawSpeed * 0.03), t, 0.03);
    this.scratchBP.frequency.setTargetAtTime(2600 + Math.min(2000, drawSpeed * 150), t, 0.05);
    this.rollG.gain.setTargetAtTime(grounded ? Math.min(0.12, rollSpeed * 0.012) : 0, t, 0.08);
    this.rollLP.frequency.setTargetAtTime(250 + rollSpeed * 60, t, 0.1);
    if (this.musicOn) this._music(dt);
  }

  // Her dünyanın kendi müziği (sentezlenmiş, döngü)
  _music(dt) {
    this.musicT -= dt;
    if (this.musicT > 0) return;
    const bus = this.musicBus, s = this.step++;
    if (this.theme === 'cappadocia') {
      // hicaz tadında melodi (La–Si♭–Do♯–Re–Mi–Fa–Sol) + darbuka (düm … tek-ka)
      const beat = 60 / 112 / 2; this.musicT += beat;
      const sc = [220, 233.1, 277.2, 293.7, 329.6, 349.2, 392, 440];
      const mel = [7, 6, 5, 4, 5, 4, 3, 2, 3, 2, 1, 2, 3, 4, 3, 2, 0, 1, 2, 3, 4, 5, 4, 3, 2, 3, 2, 1, 0, -1, 0, -1];
      if (s % 8 === 0) this.tone(110, beat * 7, { type: 'triangle', vol: 0.32, bus });
      if (s % 8 === 4) this.tone(164.8, beat * 3, { type: 'triangle', vol: 0.18, bus });
      const n = mel[s % mel.length], oct = s % 32 >= 16 ? 1 : 2;
      if (n >= 0) { this.tone(sc[n] * oct, beat * 1.1, { type: 'square', vol: 0.05, bus }); this.tone(sc[n] * oct, beat * 1.3, { type: 'sine', vol: 0.14, bus }); }
      const dm = [1, 0, 2, 3, 1, 2, 0, 3][s % 8];      // 1 düm, 2 tek, 3 ka
      if (dm === 1) this.tone(80, 0.18, { type: 'sine', vol: 0.4, slide: 0.6, bus });
      else if (dm) this.noiseHitBus(0.06, { vol: dm === 2 ? 0.22 : 0.12, freq: dm === 2 ? 3200 : 2200, q: 1.5 });
      return;
    }
    if (this.theme === 'ice') {
      // müzik kutusu: çan melodisi + yumuşak akor (Mi minör – Do – Sol – Re)
      const beat = 60 / 96 / 2; this.musicT += beat;
      const chords = [[164.8, 196, 246.9], [130.8, 164.8, 196], [196, 246.9, 293.7], [146.8, 185, 220]];
      const ch = chords[Math.floor(s / 8) % 4];
      if (s % 8 === 0) for (const f of ch) this.tone(f, beat * 7.5, { type: 'sine', vol: 0.1, bus });
      const bell = [2, 1, 0, 1, 2, 2, 2, -1, 1, 1, 1, -1, 2, 0, 0, -1][s % 16];
      if (bell >= 0) { const f = ch[bell] * 4; this.tone(f, 0.9, { type: 'sine', vol: 0.16, bus }); this.tone(f * 2.01, 0.35, { type: 'sine', vol: 0.05, bus }); }
      return;
    }
    // Gökyüzü: neşeli bas + arpej (Do–Sol–La minör–Fa)
    const beat = 60 / 132 / 2; this.musicT += beat;
    const chords = [[261.6, 329.6, 392], [196, 246.9, 293.7], [220, 261.6, 329.6], [174.6, 220, 261.6]];
    const ch = chords[Math.floor(s / 8) % 4];
    if (s % 4 === 0) this.tone(ch[0] / 2, beat * 3.5, { type: 'triangle', vol: 0.5, bus });
    const arp = [0, 1, 2, 1, 2, 0, 1, 2][s % 8];
    this.tone(ch[arp] * 2, beat * 0.9, { type: s % 2 ? 'sine' : 'triangle', vol: 0.22, bus });
    if (s % 16 === 14) this.tone(ch[2] * 4, beat * 0.6, { type: 'sine', vol: 0.1, bus });
  }
  noiseHitBus(dur, { vol = 0.3, freq = 1200, q = 0.8 } = {}) {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.musicBus); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }
}
