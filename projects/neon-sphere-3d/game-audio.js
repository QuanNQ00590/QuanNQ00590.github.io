/* Lightweight procedural sound for collecting/eating balls. */
(function () {
  'use strict';

  var AudioContextClass = window.AudioContext || window.webkitAudioContext;
  var context = null;
  var masterGain = null;
  var effectsGain = null;
  var muted = loadMuted();
  var adMuted = false;
  var gameplayActive = false;
  var gamePaused = true;
  var lastPlayed = {};

  function loadMuted() {
    try { return localStorage.getItem('ball2048.soundMuted') === '1'; } catch (error) { return false; }
  }

  function saveMuted() {
    try { localStorage.setItem('ball2048.soundMuted', muted ? '1' : '0'); } catch (error) {}
  }

  function ensureContext() {
    if (!AudioContextClass) return false;
    if (!context) {
      context = new AudioContextClass();
      masterGain = context.createGain();
      effectsGain = context.createGain();
      effectsGain.gain.value = 0.42;
      effectsGain.connect(masterGain);
      masterGain.connect(context.destination);
      syncMasterGain(true);
    }
    if (context.state === 'suspended') context.resume().catch(function () {});
    return true;
  }

  function syncMasterGain(immediate) {
    if (!masterGain || !context) return;
    var value = (muted || adMuted) ? 0 : 0.8;
    if (immediate) {
      masterGain.gain.setValueAtTime(value, context.currentTime);
    } else {
      masterGain.gain.cancelScheduledValues(context.currentTime);
      masterGain.gain.setTargetAtTime(value, context.currentTime, 0.025);
    }
  }

  function tone(frequency, duration, volume, type) {
    if (!ensureContext() || muted || adMuted) return;
    var start = context.currentTime;
    var oscillator = context.createOscillator();
    var gain = context.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume), start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(effectsGain);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  function canPlay(name, minimumGap) {
    var now = Date.now();
    if (lastPlayed[name] && now - lastPlayed[name] < minimumGap) return false;
    lastPlayed[name] = now;
    return true;
  }

  function play(name) {
    if (name !== 'collect' || !ensureContext() || muted || adMuted) return false;
    if (!canPlay(name, 75)) return false;
    tone(720, 0.08, 0.12, 'sine');
    return true;
  }

  function updateButton() {
    var button = document.getElementById('sound-btn');
    if (!button) return;
    button.textContent = muted ? '🔇' : '🔊';
    button.setAttribute('aria-label', muted ? 'Enable sound' : 'Mute sound');
    button.setAttribute('title', muted ? 'Enable sound' : 'Mute sound');
    button.setAttribute('aria-pressed', muted ? 'true' : 'false');
  }

  window.GameAudio = {
    play: play,
    setGameplayActive: function (active) {
      gameplayActive = active;
      if (active) ensureContext();
    },
    setGamePaused: function (paused) {
      gamePaused = paused;
    },
    setAdMuted: function (value) {
      adMuted = value;
      syncMasterGain(false);
    },
    setMuted: function (value) {
      muted = value;
      saveMuted();
      syncMasterGain(false);
      updateButton();
    },
    toggle: function () {
      ensureContext();
      muted = !muted;
      saveMuted();
      syncMasterGain(false);
      updateButton();
      return muted;
    },
    getState: function () {
      return {
        supported: Boolean(AudioContextClass),
        muted: muted,
        adMuted: adMuted,
        gameplayActive: gameplayActive,
        gamePaused: gamePaused,
        enabledSounds: ['collect']
      };
    }
  };

  var button = document.getElementById('sound-btn');
  if (button) button.addEventListener('click', function () { window.GameAudio.toggle(); });
  updateButton();
})();
