// Crazy Chess — Audio system.
// Procedural Web-Audio synth is the PRIMARY sound system (always works, no files needed).
// File-based sounds are an OPTIONAL enhancement: if real audio files are added to
// assets/audio/sfx/ and assets/audio/music/, they'll be layered on top. But the game
// always has sound via procedural synthesis.
//
// Public API:
//   CC.sfx.play(name)            — play an event sound (select/hit/ko/win/lose/...)
//   CC.sfx.pieceMove(type)       — play a piece-specific move sound
//   CC.sfx.pieceAttack(type)     — play a piece-specific attack sound
//   CC.isMuted() / CC.setMuted(v)        — sound on/off (instant)
//   CC.isMusicEnabled() / CC.setMusicEnabled(v) — music on/off (instant)
//   CC.startMusic() / CC.stopMusic()
//   CC.subscribeMuted(fn) / CC.subscribeMusic(fn)

(function (global) {
  "use strict";

  const MUTE_STORAGE = "crezy-chess-sound";
  const MUSIC_STORAGE = "crezy-chess-music";

  let ctx = null;
  let masterGain = null;
  let muted = false;
  let externalMuted = false;
  let musicEnabled = true;
  const muteListeners = new Set();
  const musicListeners = new Set();

  // ---- AudioContext (for procedural synth) ----
  function getCtx() {
    if (typeof window === "undefined") return null;
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.32;
        masterGain.connect(ctx.destination);
      } catch (e) { return null; }
    }
    if (ctx && ctx.state === "suspended") ctx.resume().catch(function () {});
    return ctx;
  }

  // =====================================================================
  //  Procedural synth (PRIMARY — always works)
  // =====================================================================
  function tone(freq, duration, opts) {
    opts = opts || {};
    const c = getCtx();
    if (!c || !masterGain) return;
    const type = opts.type || "sine";
    const gain = opts.gain != null ? opts.gain : 0.3;
    const attack = opts.attack != null ? opts.attack : 0.005;
    const release = opts.release != null ? opts.release : 0.08;
    const delay = opts.delay || 0;
    const sweepTo = opts.sweepTo;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (sweepTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), t0 + duration);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration + release);
    osc.connect(g); g.connect(masterGain);
    osc.start(t0); osc.stop(t0 + duration + release + 0.02);
  }

  function noise(duration, opts) {
    opts = opts || {};
    const c = getCtx();
    if (!c || !masterGain) return;
    const gain = opts.gain != null ? opts.gain : 0.25;
    const filter = opts.filter || "lowpass";
    const freq = opts.freq != null ? opts.freq : 1200;
    const delay = opts.delay || 0;
    const t0 = c.currentTime + delay;
    const frames = Math.floor(c.sampleRate * duration);
    const buffer = c.createBuffer(1, frames, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const src = c.createBufferSource(); src.buffer = buffer;
    const filt = c.createBiquadFilter(); filt.type = filter; filt.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filt); filt.connect(g); g.connect(masterGain);
    src.start(t0); src.stop(t0 + duration + 0.02);
  }

  // procedural synth per piece type
  const synthPiece = {
    grunt:     function () { tone(180, 0.1, { type: "sine", gain: 0.2, sweepTo: 120, release: 0.06 }); noise(0.06, { gain: 0.08, filter: "lowpass", freq: 600 }); },
    tank:      function () { tone(90, 0.18, { type: "square", gain: 0.22, sweepTo: 60, release: 0.1 }); noise(0.1, { gain: 0.18, filter: "lowpass", freq: 400 }); },
    jumper:    function () { tone(440, 0.06, { type: "triangle", gain: 0.16, sweepTo: 880, release: 0.08 }); tone(660, 0.08, { type: "sine", gain: 0.12, delay: 0.05, sweepTo: 990 }); },
    sniper:    function () { tone(1200, 0.04, { type: "sawtooth", gain: 0.14, sweepTo: 400, release: 0.06 }); noise(0.08, { gain: 0.12, filter: "highpass", freq: 2000 }); },
    berserker: function () { tone(220, 0.12, { type: "sawtooth", gain: 0.2, sweepTo: 110, release: 0.1 }); noise(0.1, { gain: 0.15, filter: "lowpass", freq: 1200 }); tone(330, 0.06, { type: "square", gain: 0.1, delay: 0.02 }); },
    boss:      function () { tone(110, 0.2, { type: "triangle", gain: 0.22, sweepTo: 165, release: 0.12 }); tone(220, 0.15, { type: "sine", gain: 0.12, delay: 0.05 }); noise(0.06, { gain: 0.1, filter: "lowpass", freq: 800 }); },
  };

  const synthEvent = {
    select:  function () { tone(660, 0.06, { type: "triangle", gain: 0.18, release: 0.05 }); tone(880, 0.05, { type: "sine", gain: 0.1, delay: 0.04 }); },
    hit:     function () { tone(140, 0.12, { type: "square", gain: 0.22, sweepTo: 70, release: 0.1 }); noise(0.12, { gain: 0.3, filter: "lowpass", freq: 1800 }); tone(300, 0.08, { type: "sawtooth", gain: 0.1, delay: 0.02 }); },
    ko:      function () { tone(440, 0.5, { type: "sawtooth", gain: 0.25, sweepTo: 80, release: 0.4 }); tone(220, 0.6, { type: "square", gain: 0.18, sweepTo: 50, delay: 0.05 }); noise(0.4, { gain: 0.35, filter: "lowpass", freq: 2200 }); tone(120, 0.8, { type: "sine", gain: 0.15, sweepTo: 40, delay: 0.15 }); },
    powerup: function () { [523,659,784,1047].forEach(function (f, i) { tone(f, 0.12, { type: "triangle", gain: 0.18, delay: i * 0.05 }); }); },
    crazy:   function () { tone(300, 0.4, { type: "sawtooth", gain: 0.18, sweepTo: 600, release: 0.2 }); tone(450, 0.4, { type: "sine", gain: 0.12, sweepTo: 250, delay: 0.1 }); noise(0.3, { gain: 0.15, filter: "bandpass", freq: 800 }); },
    win:     function () { [523,659,784,1047,1319].forEach(function (f, i) { tone(f, 0.18, { type: "triangle", gain: 0.2, delay: i * 0.12 }); }); tone(1047, 0.6, { type: "sine", gain: 0.15, delay: 5 * 0.12 }); },
    lose:    function () { [440,392,349,294,220].forEach(function (f, i) { tone(f, 0.3, { type: "sawtooth", gain: 0.18, delay: i * 0.18, release: 0.2 }); }); },
    resign:  function () { tone(220, 0.3, { type: "sawtooth", gain: 0.18, sweepTo: 110, release: 0.2 }); tone(165, 0.4, { type: "sine", gain: 0.12, delay: 0.1, sweepTo: 80 }); },
    click:   function () { tone(800, 0.03, { type: "square", gain: 0.12, release: 0.02 }); },
  };

  // =====================================================================
  //  Public SFX API (always uses procedural synth — reliable, no files needed)
  // =====================================================================
  function playEvent(name) {
    if (muted) return;
    getCtx();
    try { (synthEvent[name] || synthEvent.click)(); } catch (e) {}
  }

  function playPiece(type, isAttack) {
    if (muted) return;
    getCtx();
    try { (synthPiece[type] || synthPiece.grunt)(); } catch (e) {}
    // attacks also play the generic hit sound for impact
    if (isAttack) {
      try { synthEvent.hit(); } catch (e) {}
    }
  }

  const sfx = {
    play: playEvent,
    pieceMove: function (type) { playPiece(type, false); },
    pieceAttack: function (type) { playPiece(type, true); },
    select: function () { playEvent("select"); },
    move: function (type) { playPiece(type || "grunt", false); },
    hit: function (type) { playPiece(type || "grunt", true); },
    kill: function () { playEvent("ko"); },
    powerup: function () { playEvent("powerup"); },
    crazy: function () { playEvent("crazy"); },
    win: function () { playEvent("win"); },
    lose: function () { playEvent("lose"); },
    resign: function () { playEvent("resign"); },
    click: function () { playEvent("click"); },
  };

  // =====================================================================
  //  Sound mute store (instant)
  // =====================================================================
  function isMuted() { return muted || externalMuted; }
  function setMuted(v) {
    if (v === muted) return;
    muted = v;
    try { localStorage.setItem(MUTE_STORAGE, v ? "1" : "0"); } catch (e) {}
    if (!isMuted()) getCtx();
    muteListeners.forEach(function (fn) { fn(); });
    if (isMuted()) stopMusic(); else if (musicEnabled) startMusic();
  }
  function setExternalMuted(v) {
    v = !!v;
    if (v === externalMuted) return;
    externalMuted = v;
    muteListeners.forEach(function (fn) { fn(); });
    if (isMuted()) stopMusic(); else if (musicEnabled) startMusic();
  }
  function subscribeMuted(fn) { muteListeners.add(fn); return function () { muteListeners.delete(fn); }; }
  function initSoundPrefs() {
    try {
      const v = localStorage.getItem(MUTE_STORAGE);
      if (v !== null && (v === "1") !== muted) { muted = v === "1"; muteListeners.forEach(function (fn) { fn(); }); }
    } catch (e) {}
  }

  // =====================================================================
  //  Background music (procedural — always works, no files needed)
  // =====================================================================
  let musicPlaying = false;
  let musicTimer = null;

  function playMusicLoop() {
    const c = getCtx();
    if (!c || !masterGain || muted || !musicEnabled) { musicPlaying = false; return; }
    const t0 = c.currentTime + 0.05;
    // gentle 4-bar melody
    [[523,0],[659,0.5],[784,1.0],[659,1.5],[523,2.0],[440,2.5],[494,3.0],[587,3.5]].forEach(function (n) {
      tone(n[0], 0.4, { type: "triangle", gain: 0.05, delay: (t0 - c.currentTime) + n[1], release: 0.15 });
    });
    // bass
    [[131,0],[131,2.0],[165,4.0]].forEach(function (n) {
      tone(n[0], 1.5, { type: "sine", gain: 0.04, delay: (t0 - c.currentTime) + n[1], release: 0.3 });
    });
    musicTimer = setTimeout(playMusicLoop, 5000);
  }

  function startMusic() {
    if (musicPlaying) return;
    if (muted || !musicEnabled) return;
    musicPlaying = true;
    playMusicLoop();
  }

  function stopMusic() {
    musicPlaying = false;
    if (musicTimer) { clearTimeout(musicTimer); musicTimer = null; }
  }

  function isMusicEnabled() { return musicEnabled; }
  function setMusicEnabled(v) {
    musicEnabled = v;
    try { localStorage.setItem(MUSIC_STORAGE, v ? "1" : "0"); } catch (e) {}
    if (v) startMusic(); else stopMusic();
    musicListeners.forEach(function (fn) { fn(); });
  }
  function subscribeMusic(fn) { musicListeners.add(fn); return function () { musicListeners.delete(fn); }; }
  function initMusicPrefs() {
    try {
      const v = localStorage.getItem(MUSIC_STORAGE);
      if (v !== null) musicEnabled = v === "1";
    } catch (e) {}
  }

  // ---- haptics (mobile vibration, safe, minimal) ----
  function vibrate(pattern) {
    try {
      if (navigator && typeof navigator.vibrate === "function") navigator.vibrate(pattern);
    } catch (e) {}
  }

  global.CrazyChess = global.CrazyChess || {};
  Object.assign(global.CrazyChess, {
    sfx: sfx,
    isMuted: isMuted, setMuted: setMuted, setExternalMuted: setExternalMuted,
    subscribeMuted: subscribeMuted, initSoundPrefs: initSoundPrefs,
    isMusicEnabled: isMusicEnabled, setMusicEnabled: setMusicEnabled, subscribeMusic: subscribeMusic, initMusicPrefs: initMusicPrefs,
    startMusic: startMusic, stopMusic: stopMusic,
    vibrate: vibrate,
  });
})(window);
