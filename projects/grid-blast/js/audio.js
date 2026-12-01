const GameAudio = (function () {
  let ctx = null;
  let enabled = true;
  let adMuted = false;

  function init() {
    try {
      enabled = localStorage.getItem("gb_sound") !== "0";
    } catch (e) { enabled = true; }
  }

  function isEnabled() { return enabled && !adMuted; }

  function setAdMuted(m) {
    adMuted = !!m;
    if (adMuted && ctx && ctx.state === "running") {
      try { ctx.suspend(); } catch (e) {}
    } else if (!adMuted && enabled && ctx && ctx.state === "suspended") {
      try { ctx.resume(); } catch (e) {}
    }
  }

  function setEnabled(on) {
    enabled = !!on;
    try { localStorage.setItem("gb_sound", enabled ? "1" : "0"); } catch (e) {}
  }

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  let noiseBuf = null;

  function tone(freq, dur, type, vol, delay) {
    if (!enabled) return;
    var ac = ensureCtx();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol || 0.08, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  function noiseBurst(dur, vol, cutoff, delay) {
    if (!enabled) return;
    var ac = ensureCtx();
    if (!ac) return;
    if (!noiseBuf) {
      var len = Math.floor(ac.sampleRate * 0.5);
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      var data = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    var t0 = ac.currentTime + (delay || 0);
    var src = ac.createBufferSource();
    src.buffer = noiseBuf;
    var filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff || 900;
    var gain = ac.createGain();
    gain.gain.setValueAtTime(vol || 0.08, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(t0);
    src.stop(t0 + dur);
  }

  function place() {
    tone(200, 0.07, "triangle", 0.09);
    tone(95, 0.11, "sine", 0.06);
    noiseBurst(0.05, 0.035, 1400);
  }

  function clear(lines, streak) {
    lines = lines || 1;
    var notes = [523, 659, 784, 1047, 1319];
    var n = Math.min(2 + lines, notes.length);
    var shift = Math.min(streak || 0, 4) * 0.02;
    for (var i = 0; i < n; i++) {
      tone(notes[i] * (1 + shift), 0.14, "triangle", 0.09, i * 0.05);
      tone(notes[i] * (1 + shift), 0.1, "sine", 0.04, i * 0.05);
    }
    if (lines >= 2) {
      noiseBurst(0.32, 0.12, 700);
      tone(140, 0.28, "sawtooth", 0.045);
    } else {
      noiseBurst(0.12, 0.05, 1000);
    }
  }
  function boom() {
    noiseBurst(0.5, 0.18, 480);
    tone(72, 0.4, "sine", 0.12);
    tone(48, 0.5, "sine", 0.08, 0.05);
    tone(1200, 0.06, "square", 0.03);
  }

  function gameOver() { tone(220, 0.3, "sawtooth", 0.06); }
  function tap() { tone(520, 0.05, "sine", 0.04); }
  function rotate() { tone(580, 0.06, "sine", 0.05); tone(720, 0.05, "sine", 0.03); }
  function muteToggle(isOn) { if (isOn) tone(660, 0.07, "sine", 0.05); }
  function gem() { tone(880, 0.08, "sine", 0.07); tone(1100, 0.1, "triangle", 0.06); tone(1320, 0.08, "sine", 0.04); }
  function swap() { tone(480, 0.05, "sine", 0.05); tone(620, 0.06, "sine", 0.04); }
  function reward() { tone(660, 0.1, "triangle", 0.08); tone(880, 0.12, "sine", 0.06); tone(1040, 0.14, "triangle", 0.05); }

  return { init, isEnabled, setEnabled, setAdMuted, place, clear, gameOver, tap, rotate, muteToggle, gem, swap, reward, boom, ensureCtx };
})();
