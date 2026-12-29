/*
 * Dude vs Winter - Procedural Audio
 * Zero-dependency Web Audio synthesizer. Every sound is generated at runtime
 * from oscillators and filtered noise; no audio files are required.
 */
(function (root) {
  'use strict';

  if (!root) return;
  root.DVW = root.DVW || {};

  const MUTE_KEY = 'dvw.audio.muted';
  const MASTER_VOLUME = 0.8;
  const MIN_GAIN = 0.0001;
  const UNLOCK_EVENTS = ['pointerdown', 'mousedown', 'touchstart', 'keydown', 'click'];

  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let muted = readMuted();
  let unlockBound = false;

  function readMuted() {
    try {
      const stored = root.localStorage.getItem(MUTE_KEY);
      return stored === '1' || stored === 'true';
    } catch (err) {
      return false;
    }
  }

  function saveMuted() {
    try {
      root.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch (err) {
      /* storage is optional */
    }
  }

  function noop() {}

  function silencePromise(promise) {
    if (promise && typeof promise.catch === 'function') {
      promise.catch(noop);
    }
  }

  function buildNoiseBuffer(context) {
    const length = Math.max(1, Math.floor(context.sampleRate * 2));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function ensureContext() {
    if (ctx && ctx.state !== 'closed') return ctx;

    const AudioCtor = root.AudioContext || root.webkitAudioContext;
    if (typeof AudioCtor !== 'function') return null;

    let created = null;
    try {
      created = new AudioCtor({ latencyHint: 'interactive' });
    } catch (err) {
      try {
        created = new AudioCtor();
      } catch (err2) {
        return null;
      }
    }
    if (!created) return null;

    try {
      const bus = created.createGain();
      bus.gain.value = MASTER_VOLUME;
      bus.connect(created.destination);

      const buffer = buildNoiseBuffer(created);
      ctx = created;
      master = bus;
      noiseBuffer = buffer;
      return ctx;
    } catch (err3) {
      ctx = null;
      master = null;
      noiseBuffer = null;
      try {
        if (typeof created.close === 'function') silencePromise(created.close());
      } catch (err4) {
        /* ignore */
      }
      return null;
    }
  }

  function disposeContext() {
    const old = ctx;
    ctx = null;
    master = null;
    noiseBuffer = null;
    if (old && old.state !== 'closed') {
      try {
        if (typeof old.close === 'function') silencePromise(old.close());
      } catch (err) {
        /* ignore */
      }
    }
  }

  function resumeContext() {
    if (!ctx || ctx.state === 'closed' || ctx.state === 'running') return;
    try {
      if (typeof ctx.resume === 'function') silencePromise(ctx.resume());
    } catch (err) {
      /* ignore */
    }
  }

  function getAudio() {
    if (muted) return null;
    const active = ensureContext();
    if (!active) return null;
    if (active.state !== 'running') resumeContext();
    return ctx;
  }

  function unlockAudio() {
    if (muted) return;
    const active = ensureContext();
    if (!active) return;
    if (active.state !== 'running') resumeContext();
  }

  function installUnlockListeners() {
    if (unlockBound || typeof root.addEventListener !== 'function') return;
    unlockBound = true;
    const options = { passive: true, capture: true };
    for (let i = 0; i < UNLOCK_EVENTS.length; i += 1) {
      try {
        root.addEventListener(UNLOCK_EVENTS[i], unlockAudio, options);
      } catch (err) {
        try {
          root.addEventListener(UNLOCK_EVENTS[i], unlockAudio, true);
        } catch (err2) {
          /* ignore */
        }
      }
    }
  }

  function applyEnvelope(param, start, gain, attack, duration, hold) {
    const peak = Math.max(MIN_GAIN, gain);
    const attackTime = Math.max(0.003, attack || 0.004);
    const total = Math.max(0.02, duration || 0.05);
    const end = start + total;
    const attackEnd = Math.min(start + attackTime, end - 0.01);
    const holdTime = Math.max(0, hold || 0);
    const holdEnd = Math.min(end - 0.015, attackEnd + holdTime);

    param.cancelScheduledValues(start);
    param.setValueAtTime(MIN_GAIN, start);
    param.linearRampToValueAtTime(peak, attackEnd);
    if (holdEnd > attackEnd + 0.0005) {
      param.setValueAtTime(peak, holdEnd);
    }
    param.exponentialRampToValueAtTime(MIN_GAIN, end);
  }

  function scheduleTone(options) {
    if (!ctx || !master) return;
    const opts = options || {};
    const duration = Math.max(0.02, opts.duration || 0.15);
    const start = ctx.currentTime + Math.max(0, opts.when || 0);

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    gainNode.gain.value = 0;

    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(20, opts.freq || 440), start);
    if (opts.to != null) {
      const sweepTime = Math.max(0.01, opts.sweep || duration);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), start + sweepTime);
    }
    if (opts.detune) {
      osc.detune.setValueAtTime(opts.detune, start);
    }

    applyEnvelope(gainNode.gain, start, opts.gain != null ? opts.gain : 0.15, opts.attack, duration, opts.hold);

    osc.connect(gainNode);
    gainNode.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
    osc.onended = function cleanupTone() {
      try {
        osc.disconnect();
        gainNode.disconnect();
      } catch (err) {
        /* ignore */
      }
    };
  }

  function scheduleNoise(options) {
    if (!ctx || !master) return;
    if (!noiseBuffer) {
      try {
        noiseBuffer = buildNoiseBuffer(ctx);
      } catch (err) {
        return;
      }
    }

    const opts = options || {};
    const duration = Math.max(0.02, opts.duration || 0.15);
    const start = ctx.currentTime + Math.max(0, opts.when || 0);

    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gainNode = ctx.createGain();
    gainNode.gain.value = 0;

    src.buffer = noiseBuffer;
    src.loop = true;

    filter.type = opts.type || 'bandpass';
    filter.frequency.setValueAtTime(Math.max(20, opts.freq || 1200), start);
    if (opts.to != null) {
      const sweepTime = Math.max(0.01, opts.sweep || duration);
      filter.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), start + sweepTime);
    }
    filter.Q.setValueAtTime(opts.q != null ? opts.q : 1, start);

    applyEnvelope(gainNode.gain, start, opts.gain != null ? opts.gain : 0.15, opts.attack, duration, opts.hold);

    src.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(master);

    const bufferDuration = typeof noiseBuffer.duration === 'number' ? noiseBuffer.duration : 2;
    const offset = Math.random() * Math.max(0, bufferDuration - 0.2);
    src.start(start, offset);
    src.stop(start + duration + 0.05);
    src.onended = function cleanupNoise() {
      try {
        src.disconnect();
        filter.disconnect();
        gainNode.disconnect();
      } catch (err) {
        /* ignore */
      }
    };
  }

  function init() {
    installUnlockListeners();
    const active = ensureContext();
    if (!active) return false;
    if (!muted && active.state !== 'running') resumeContext();
    return true;
  }

  function toggleMute() {
    muted = !muted;
    saveMuted();

    if (muted) {
      disposeContext();
    } else {
      installUnlockListeners();
      const active = ensureContext();
      if (active && active.state !== 'running') resumeContext();
    }
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function playChop() {
    if (!getAudio()) return;
    // Sharp woody crack with a soft low thunk for weight.
    scheduleNoise({ type: 'bandpass', freq: 1680, to: 460, q: 1.15, duration: 0.085, gain: 0.19, attack: 0.002 });
    scheduleTone({ type: 'sine', freq: 190, to: 76, duration: 0.12, gain: 0.16, attack: 0.003 });
    scheduleTone({ type: 'triangle', freq: 500, to: 245, duration: 0.045, gain: 0.12, attack: 0.002, when: 0.004 });
  }

  function playMine() {
    if (!getAudio()) return;
    // Bright metallic ring plus a stony low-end knock.
    scheduleNoise({ type: 'bandpass', freq: 2800, to: 1100, q: 2.4, duration: 0.06, gain: 0.17, attack: 0.0015 });
    scheduleTone({ type: 'triangle', freq: 1240, to: 930, duration: 0.16, gain: 0.14, attack: 0.002 });
    scheduleTone({ type: 'sine', freq: 2380, to: 1850, duration: 0.11, gain: 0.12, attack: 0.002, when: 0.004 });
    scheduleTone({ type: 'sine', freq: 150, to: 65, duration: 0.14, gain: 0.16, attack: 0.003 });
  }

  function playHit() {
    if (!getAudio()) return;
    // Punchy impact for melee hits.
    scheduleNoise({ type: 'lowpass', freq: 1400, to: 320, q: 0.7, duration: 0.1, gain: 0.18, attack: 0.002 });
    scheduleTone({ type: 'sine', freq: 165, to: 58, duration: 0.15, gain: 0.2, attack: 0.003 });
    scheduleTone({ type: 'triangle', freq: 420, to: 130, duration: 0.055, gain: 0.12, attack: 0.002, when: 0.004 });
  }

  function playHurt() {
    if (!getAudio()) return;
    // Descending double tone with a short scrape for a readable "ouch".
    scheduleTone({ type: 'triangle', freq: 430, to: 185, duration: 0.27, gain: 0.17, attack: 0.006, hold: 0.02 });
    scheduleTone({ type: 'sine', freq: 520, to: 250, duration: 0.22, gain: 0.12, attack: 0.006, when: 0.012 });
    scheduleNoise({ type: 'bandpass', freq: 1100, to: 360, q: 0.9, duration: 0.11, gain: 0.14, attack: 0.002 });
  }

  function playBuild() {
    if (!getAudio()) return;
    // Two tidy hammer knocks.
    const knocks = [0, 0.115];
    for (let i = 0; i < knocks.length; i += 1) {
      const when = knocks[i];
      const pitch = i === 0 ? 1 : 1.06;
      scheduleNoise({
        type: 'bandpass',
        freq: 1550 * pitch,
        to: 520,
        q: 1.35,
        duration: 0.065,
        gain: i === 0 ? 0.18 : 0.16,
        attack: 0.002,
        when: when
      });
      scheduleTone({ type: 'triangle', freq: 270 * pitch, to: 150, duration: 0.075, gain: 0.14, attack: 0.002, when: when });
      scheduleTone({ type: 'sine', freq: 540 * pitch, to: 330, duration: 0.05, gain: 0.12, attack: 0.002, when: when + 0.004 });
    }
  }

  function playCook() {
    if (!getAudio()) return;
    // Soft sizzle with a few rising bubbles.
    scheduleNoise({ type: 'bandpass', freq: 3400, to: 5200, q: 0.65, duration: 0.42, gain: 0.16, attack: 0.07, hold: 0.1 });
    scheduleNoise({ type: 'highpass', freq: 5200, to: 4200, q: 0.7, duration: 0.22, gain: 0.12, attack: 0.04, hold: 0.04, when: 0.03 });
    scheduleTone({ type: 'sine', freq: 310, to: 470, duration: 0.075, gain: 0.12, attack: 0.012, when: 0.07 });
    scheduleTone({ type: 'sine', freq: 270, to: 410, duration: 0.07, gain: 0.12, attack: 0.012, when: 0.19 });
    scheduleTone({ type: 'sine', freq: 340, to: 520, duration: 0.065, gain: 0.12, attack: 0.012, when: 0.28 });
  }

  function playEat() {
    if (!getAudio()) return;
    // Three quick crunches followed by a little gulp.
    const crunches = [0, 0.09, 0.18];
    for (let i = 0; i < crunches.length; i += 1) {
      const when = crunches[i];
      scheduleNoise({
        type: 'bandpass',
        freq: 1250 - i * 170,
        to: 480,
        q: 1.05,
        duration: 0.075,
        gain: i === 0 ? 0.17 : 0.15,
        attack: 0.002,
        when: when
      });
      scheduleTone({ type: 'triangle', freq: 300 - i * 25, to: 175, duration: 0.055, gain: 0.12, attack: 0.003, when: when + 0.006 });
    }
    scheduleTone({ type: 'sine', freq: 185, to: 92, duration: 0.13, gain: 0.14, attack: 0.008, when: 0.28 });
  }

  function playArrow() {
    if (!getAudio()) return;
    // Bowstring twang, airy whoosh and a short rising zip.
    scheduleTone({ type: 'triangle', freq: 360, to: 138, duration: 0.17, gain: 0.16, attack: 0.003 });
    scheduleNoise({ type: 'bandpass', freq: 2100, to: 680, q: 1.05, duration: 0.2, gain: 0.15, attack: 0.012, hold: 0.015 });
    scheduleTone({ type: 'sine', freq: 900, to: 1450, duration: 0.13, gain: 0.12, attack: 0.012, when: 0.025 });
  }

  function playWolfHowl() {
    const active = getAudio();
    if (!active) return;

    // A mellow, slowly rising and falling howl with gentle vibrato.
    const t = active.currentTime + 0.02;
    const duration = 1.55;
    const end = t + duration;

    const gainNode = active.createGain();
    gainNode.gain.value = 0;
    applyEnvelope(gainNode.gain, t, 0.19, 0.16, duration, 0.72);
    gainNode.connect(master);

    const howl = active.createOscillator();
    howl.type = 'triangle';
    howl.frequency.setValueAtTime(235, t);
    howl.frequency.exponentialRampToValueAtTime(385, t + 0.28);
    howl.frequency.setValueAtTime(385, t + 0.62);
    howl.frequency.exponentialRampToValueAtTime(335, t + 1.05);
    howl.frequency.exponentialRampToValueAtTime(205, t + 1.5);

    const body = active.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(235, t);
    body.frequency.exponentialRampToValueAtTime(385, t + 0.28);
    body.frequency.setValueAtTime(385, t + 0.62);
    body.frequency.exponentialRampToValueAtTime(335, t + 1.05);
    body.frequency.exponentialRampToValueAtTime(205, t + 1.5);
    const bodyGain = active.createGain();
    bodyGain.gain.value = 0.35;
    body.connect(bodyGain);
    bodyGain.connect(gainNode);

    const vibrato = active.createOscillator();
    vibrato.type = 'sine';
    vibrato.frequency.value = 5.1;
    const vibratoDepth = active.createGain();
    vibratoDepth.gain.setValueAtTime(0, t);
    vibratoDepth.gain.linearRampToValueAtTime(5.5, t + 0.3);
    vibratoDepth.gain.setValueAtTime(5.5, t + 1.05);
    vibratoDepth.gain.linearRampToValueAtTime(0, t + 1.45);
    vibrato.connect(vibratoDepth);
    vibratoDepth.connect(howl.frequency);
    vibratoDepth.connect(body.frequency);

    howl.connect(gainNode);

    const stopAt = end + 0.06;
    howl.start(t);
    body.start(t);
    vibrato.start(t);
    howl.stop(stopAt);
    body.stop(stopAt);
    vibrato.stop(stopAt);

    howl.onended = function cleanupHowl() {
      try {
        howl.disconnect();
        body.disconnect();
        bodyGain.disconnect();
        vibrato.disconnect();
        vibratoDepth.disconnect();
        gainNode.disconnect();
      } catch (err) {
        /* ignore */
      }
    };
  }

  function playFishSplash() {
    if (!getAudio()) return;
    // Broad water burst that relaxes into a few rising droplets.
    scheduleNoise({ type: 'bandpass', freq: 1900, to: 560, q: 0.7, duration: 0.3, gain: 0.18, attack: 0.008, hold: 0.025 });
    scheduleNoise({ type: 'highpass', freq: 2700, to: 1300, q: 0.7, duration: 0.14, gain: 0.12, attack: 0.005, when: 0.01 });
    const drips = [0.13, 0.2, 0.27];
    for (let i = 0; i < drips.length; i += 1) {
      scheduleTone({ type: 'sine', freq: 520 + i * 130, to: 860 + i * 170, duration: 0.07, gain: 0.12, attack: 0.008, when: drips[i] });
    }
  }

  function playFishBite() {
    if (!getAudio()) return;
    // Double bobber "bloop" that is easy to recognise over ambient sound.
    scheduleNoise({ type: 'bandpass', freq: 1200, to: 560, q: 1.1, duration: 0.065, gain: 0.13, attack: 0.002 });
    scheduleTone({ type: 'sine', freq: 310, to: 150, duration: 0.1, gain: 0.17, attack: 0.004 });
    scheduleTone({ type: 'sine', freq: 390, to: 190, duration: 0.09, gain: 0.14, attack: 0.004, when: 0.105 });
  }

  function playFishCatch(isRare) {
    if (!getAudio()) return;
    const rare = Boolean(isRare);
    const notes = rare
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]
      : [523.25, 659.25, 783.99, 1046.5];
    const step = rare ? 0.085 : 0.075;

    for (let i = 0; i < notes.length; i += 1) {
      const when = i * step;
      const freq = notes[i];
      scheduleTone({
        type: 'triangle',
        freq: freq,
        duration: rare ? 0.36 : 0.28,
        gain: rare ? 0.14 : 0.16,
        attack: 0.008,
        hold: 0.04,
        when: when
      });
      scheduleTone({
        type: 'sine',
        freq: freq * 0.5,
        duration: 0.2,
        gain: 0.12,
        attack: 0.006,
        when: when + 0.008
      });
    }

    if (rare) {
      // Extra shimmer and a high finishing bell for a rare catch.
      scheduleNoise({ type: 'bandpass', freq: 5200, to: 7200, q: 0.8, duration: 0.5, gain: 0.12, attack: 0.08, hold: 0.12, when: 0.06 });
      scheduleTone({ type: 'sine', freq: 2093, duration: 0.35, gain: 0.12, attack: 0.01, when: 0.44 });
    }
  }

  function playThaw() {
    if (!getAudio()) return;
    // Icy crackle giving way to a warm rising shimmer.
    scheduleNoise({ type: 'highpass', freq: 3600, to: 5200, q: 0.75, duration: 0.12, gain: 0.14, attack: 0.004 });
    scheduleNoise({ type: 'bandpass', freq: 2700, to: 1300, q: 1.15, duration: 0.17, gain: 0.12, attack: 0.004, when: 0.055 });
    scheduleTone({ type: 'sine', freq: 440, to: 660, duration: 0.42, gain: 0.15, attack: 0.05, hold: 0.1, when: 0.07 });
    scheduleTone({ type: 'triangle', freq: 880, to: 1174.66, duration: 0.32, gain: 0.12, attack: 0.03, when: 0.16 });
    scheduleTone({ type: 'sine', freq: 1318.51, duration: 0.2, gain: 0.12, attack: 0.01, when: 0.25 });
  }

  function playClick() {
    if (!getAudio()) return;
    // Tiny UI blip.
    scheduleTone({ type: 'sine', freq: 780, to: 1040, duration: 0.07, gain: 0.16, attack: 0.003 });
    scheduleTone({ type: 'triangle', freq: 1560, duration: 0.035, gain: 0.12, attack: 0.002, when: 0.002 });
  }

  function playUpgrade() {
    if (!getAudio()) return;
    // Rising C-major fanfare resolving into a warm final chord.
    const arpeggio = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < arpeggio.length; i += 1) {
      const when = i * 0.09;
      const freq = arpeggio[i];
      scheduleTone({ type: 'triangle', freq: freq, duration: 0.3, gain: 0.16, attack: 0.008, hold: 0.05, when: when });
      scheduleTone({ type: 'sine', freq: freq * 0.5, duration: 0.22, gain: 0.12, attack: 0.006, when: when + 0.008 });
    }
    scheduleTone({ type: 'sine', freq: 523.25, duration: 0.52, gain: 0.13, attack: 0.02, hold: 0.14, when: 0.37 });
    scheduleTone({ type: 'sine', freq: 783.99, duration: 0.52, gain: 0.13, attack: 0.02, hold: 0.14, when: 0.37 });
    scheduleTone({ type: 'triangle', freq: 1046.5, duration: 0.52, gain: 0.12, attack: 0.02, hold: 0.14, when: 0.37 });
  }

  function playSwing() {
    if (!getAudio()) return;
    // Soft airy whoosh: rising breath of air followed by a fading tail.
    scheduleNoise({ type: 'bandpass', freq: 480, to: 1650, q: 0.75, duration: 0.16, gain: 0.11, attack: 0.035, hold: 0.015 });
    scheduleNoise({ type: 'bandpass', freq: 1500, to: 520, q: 0.65, duration: 0.2, gain: 0.085, attack: 0.03, hold: 0.01, when: 0.07 });
    scheduleTone({ type: 'sine', freq: 220, to: 340, duration: 0.16, gain: 0.035, attack: 0.04, when: 0.01 });
  }

  function playTreeFall() {
    if (!getAudio()) return;
    // Deep wooden creak that snaps into a heavy ground thump.
    scheduleTone({ type: 'sawtooth', freq: 92, to: 58, duration: 0.62, gain: 0.08, attack: 0.09, hold: 0.08, when: 0.0 });
    scheduleTone({ type: 'triangle', freq: 128, to: 76, duration: 0.5, gain: 0.09, attack: 0.08, hold: 0.05, when: 0.1 });
    scheduleNoise({ type: 'bandpass', freq: 720, to: 340, q: 1.6, duration: 0.55, gain: 0.07, attack: 0.12, hold: 0.04, when: 0.02 });
    scheduleNoise({ type: 'bandpass', freq: 1500, to: 700, q: 2.1, duration: 0.14, gain: 0.09, attack: 0.02, when: 0.16 });
    scheduleTone({ type: 'sine', freq: 105, to: 36, duration: 0.4, gain: 0.26, attack: 0.004, hold: 0.03, when: 0.55 });
    scheduleNoise({ type: 'lowpass', freq: 620, to: 120, q: 0.7, duration: 0.26, gain: 0.2, attack: 0.004, when: 0.55 });
    scheduleNoise({ type: 'bandpass', freq: 1100, to: 420, q: 0.9, duration: 0.18, gain: 0.09, attack: 0.006, when: 0.62 });
  }

  function playRockBreak() {
    if (!getAudio()) return;
    // Crisp stony crack followed by a crumble of smaller fragments.
    scheduleNoise({ type: 'highpass', freq: 2600, to: 1100, q: 0.8, duration: 0.11, gain: 0.17, attack: 0.0015 });
    scheduleNoise({ type: 'bandpass', freq: 1500, to: 520, q: 1.0, duration: 0.2, gain: 0.16, attack: 0.002 });
    scheduleTone({ type: 'sine', freq: 148, to: 54, duration: 0.13, gain: 0.17, attack: 0.003 });
    scheduleTone({ type: 'triangle', freq: 880, to: 300, duration: 0.055, gain: 0.11, attack: 0.002, when: 0.006 });
    const crumbs = [0.07, 0.13, 0.19, 0.26];
    for (let i = 0; i < crumbs.length; i += 1) {
      scheduleNoise({
        type: 'bandpass',
        freq: 1900 - i * 260,
        to: 680 - i * 70,
        q: 1.25,
        duration: 0.075,
        gain: 0.105 - i * 0.012,
        attack: 0.002,
        when: crumbs[i]
      });
    }
  }

  function playEnemyDie() {
    if (!getAudio()) return;
    // Low descending growl dissolving into a soft poof.
    scheduleTone({ type: 'sawtooth', freq: 155, to: 46, duration: 0.46, gain: 0.17, attack: 0.012, hold: 0.03 });
    scheduleTone({ type: 'triangle', freq: 78, to: 34, duration: 0.5, gain: 0.15, attack: 0.015, when: 0.02 });
    scheduleNoise({ type: 'lowpass', freq: 760, to: 170, q: 0.9, duration: 0.44, gain: 0.15, attack: 0.015, hold: 0.02 });
    scheduleNoise({ type: 'bandpass', freq: 950, to: 240, q: 0.55, duration: 0.34, gain: 0.11, attack: 0.02, when: 0.2 });
  }

  function playDeath() {
    if (!getAudio()) return;
    // Somber descending A-minor chord, each voice stepping downward.
    const chords = [
      [440.0, 349.23, 261.63],
      [392.0, 311.13, 233.08],
      [349.23, 277.18, 220.0],
      [293.66, 233.08, 174.61]
    ];
    for (let i = 0; i < chords.length; i += 1) {
      const when = i * 0.21;
      const chord = chords[i];
      const dur = i === chords.length - 1 ? 0.95 : 0.56;
      for (let j = 0; j < chord.length; j += 1) {
        const freq = chord[j];
        scheduleTone({ type: 'triangle', freq: freq, duration: dur, gain: 0.105, attack: 0.03, hold: 0.12, when: when });
        scheduleTone({ type: 'sine', freq: freq * 0.5, duration: dur, gain: 0.09, attack: 0.025, hold: 0.12, when: when + 0.01 });
      }
    }
    scheduleTone({ type: 'sine', freq: 110, to: 73.42, duration: 0.9, gain: 0.15, attack: 0.04, hold: 0.3, when: 0.06 });
  }

  const PLAY_DISPATCH = {
    swing: 'playSwing',
    hit: 'playHit',
    chop: 'playChop',
    mine: 'playMine',
    treefall: 'playTreeFall',
    rockbreak: 'playRockBreak',
    enemydie: 'playEnemyDie',
    thaw: 'playThaw',
    hurt: 'playHurt',
    death: 'playDeath',
    arrow: 'playArrow',
    build: 'playBuild',
    cook: 'playCook',
    eat: 'playEat',
    wolfhowl: 'playWolfHowl',
    fishsplash: 'playFishSplash',
    fishbite: 'playFishBite',
    fishcatch: 'playFishCatch',
    click: 'playClick',
    upgrade: 'playUpgrade'
  };

  const AUDIO_API = {
    init: init,
    toggleMute: toggleMute,
    isMuted: isMuted,
    playSwing: playSwing,
    playChop: playChop,
    playMine: playMine,
    playHit: playHit,
    playHurt: playHurt,
    playBuild: playBuild,
    playCook: playCook,
    playEat: playEat,
    playArrow: playArrow,
    playWolfHowl: playWolfHowl,
    playFishSplash: playFishSplash,
    playFishBite: playFishBite,
    playFishCatch: playFishCatch,
    playThaw: playThaw,
    playClick: playClick,
    playUpgrade: playUpgrade,
    playTreeFall: playTreeFall,
    playRockBreak: playRockBreak,
    playEnemyDie: playEnemyDie,
    playDeath: playDeath
  };

  function play(name, arg) {
    if (typeof name !== 'string') return false;
    const key = name.trim().toLowerCase();
    const method = PLAY_DISPATCH[key];
    if (!method) return false;
    const fn = AUDIO_API[method];
    if (typeof fn !== 'function') return false;
    fn(arg);
    return true;
  }

  AUDIO_API.play = play;
  root.DVW.Audio = AUDIO_API;

  // Prime the unlock listeners, but do not construct an AudioContext until the
  // player actually interacts or the game explicitly calls init().
  installUnlockListeners();
})(typeof window !== 'undefined' ? window : null);
