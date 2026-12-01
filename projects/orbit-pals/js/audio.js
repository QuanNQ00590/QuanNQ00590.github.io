// Усі звуки й музика синтезуються WebAudio — жодних аудіофайлів.
// Схема: ефекти -> sfx (+ луна) -> master; музика -> music -> master.
window.SSAudio = (function () {
  'use strict';

  let ac = null;
  let master = null;
  let sfx = null;
  let music = null;
  // Гучність з налаштувань 0..1. Слайдер лінійний, а гучність — квадратична: так середина слайдера
  // звучить як «половина», а не майже на повну.
  let sfxLevel = 0.8;
  let musicLevel = 0.7;
  const SFX_MAX = 0.75;
  const MUSIC_MAX = 0.3;
  const sfxGain = () => SFX_MAX * sfxLevel * sfxLevel;
  const musicGain = () => MUSIC_MAX * musicLevel * musicLevel;
  const sfxMuted = () => sfxLevel <= 0;
  // Причини повної тиші поза налаштуваннями гравця: реклама, налаштування порталу
  const systemMute = new Set();
  const masterGain = () => (systemMute.size ? 0 : 1);
  const musicMuted = () => musicLevel <= 0;

  // ---------- ініціалізація ----------
  // Браузери дозволяють звук лише після жесту користувача — викликати з обробників кліків.
  function unlock() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = masterGain();
      master.connect(ac.destination);

      sfx = ac.createGain();
      sfx.gain.value = sfxGain();
      sfx.connect(master);
      // легка «космічна» луна для ефектів
      const delay = ac.createDelay(1);
      delay.delayTime.value = 0.19;
      const fb = ac.createGain();
      fb.gain.value = 0.16;
      const damp = ac.createBiquadFilter();
      damp.type = 'lowpass';
      damp.frequency.value = 2200;
      const send = ac.createGain();
      send.gain.value = 0.45;
      sfx.connect(send);
      send.connect(delay);
      delay.connect(damp);
      damp.connect(fb);
      fb.connect(delay);
      damp.connect(master);

      music = ac.createGain();
      music.gain.value = musicGain();
      music.connect(master);
    }
    if (ac.state !== 'running' && !document.hidden) ac.resume();
    startMusic();
  }

  // На порталах вкладку часто перемикають — пауза, щоб музика не грала у фоні
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) ac.suspend();
    else ac.resume();
  });

  // ---------- ефекти ----------
  function tone(f0, f1, dur, type, vol, delay) {
    if (!ac || sfxMuted()) return;
    const t = ac.currentTime + (delay || 0);
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(sfx);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function ufo() {
    if (!ac || sfxMuted()) return;
    const t = ac.currentTime;
    const o = ac.createOscillator();
    const lfo = ac.createOscillator();
    const depth = ac.createGain();
    const g = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(760, t);
    o.frequency.exponentialRampToValueAtTime(420, t + 1.2);
    lfo.frequency.value = 9;
    depth.gain.value = 50;
    lfo.connect(depth);
    depth.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.1, t + 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    o.connect(g);
    g.connect(sfx);
    o.start(t);
    lfo.start(t);
    o.stop(t + 1.25);
    lfo.stop(t + 1.25);
  }

  // Тимчасово притишує музику, щоб ефект не змішувався з нею
  function duck(level, dur) {
    if (!music || musicMuted()) return;
    const t = ac.currentTime;
    const g = music.gain;
    const full = musicGain();
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(full * level, t + 0.08);
    g.setValueAtTime(full * level, t + dur);
    g.linearRampToValueAtTime(full, t + dur + 0.8);
  }

  // «Зоряний» дзвіночок: основний тон + негармонічний обертон, як у металевого дзвону
  function bell(m, delay, vol, len) {
    if (!ac || sfxMuted()) return;
    const t = ac.currentTime + (delay || 0);
    const f = 440 * Math.pow(2, (m - 69) / 12);
    for (const [mul, v] of [[1, 1], [2.76, 0.35], [5.4, 0.12]]) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'sine';
      o.frequency.value = f * mul;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * v, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (len || 1.2) / mul);
      o.connect(g);
      g.connect(sfx);
      o.start(t);
      o.stop(t + (len || 1.2) + 0.05);
    }
  }

  // Радісне «уі!» прибульця: швидкий вигин частоти вгору-вниз
  function chirp(base, delay, vol) {
    if (!ac || sfxMuted()) return;
    const t = ac.currentTime + (delay || 0);
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(base, t);
    o.frequency.exponentialRampToValueAtTime(base * 2.1, t + 0.06);
    o.frequency.exponentialRampToValueAtTime(base * 1.4, t + 0.14);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g);
    g.connect(sfx);
    o.start(t);
    o.stop(t + 0.2);
  }

  // Наростаючий «космічний» шум-свіп під фінал рівня
  function swell(delay, dur) {
    if (!ac || sfxMuted()) return;
    const t = ac.currentTime + (delay || 0);
    const o = ac.createOscillator();
    const f = ac.createBiquadFilter();
    const g = ac.createGain();
    o.type = 'sawtooth';
    o.frequency.value = 110;
    f.type = 'lowpass';
    f.Q.value = 8;
    f.frequency.setValueAtTime(200, t);
    f.frequency.exponentialRampToValueAtTime(3200, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.4);
    o.connect(f);
    f.connect(g);
    g.connect(sfx);
    o.start(t);
    o.stop(t + dur + 0.5);
  }

  // Стаю зібрано: мерехтливий зоряний розсип + «уі-уі» від прибульців
  function flockDone() {
    duck(0.45, 0.9);
    const notes = [84, 88, 91, 93, 96]; // мажорна пентатоніка, високо — як зорі
    notes.forEach((m, i) => bell(m, i * 0.045, 0.12, 0.9));
    chirp(700, 0.12, 0.12);
    chirp(880, 0.26, 0.1);
  }

  // Рівень пройдено: свіп, висхідна мелодія дзвонами (до-мажор, як і музика), фінальний акорд і хор «уі»
  function levelWin() {
    duck(0.2, 2.4);
    swell(0, 0.7);
    [72, 76, 79, 84].forEach((m, i) => bell(m, 0.15 + i * 0.13, 0.16, 1.4));
    [72, 79, 84, 88, 91].forEach((m) => bell(m, 0.72, 0.1, 2.2));
    [620, 760, 900, 700].forEach((f, i) => chirp(f, 0.8 + i * 0.09, 0.08));
  }

  // ---------- музика ----------
  // Спокійний космічний ембієнт: пади на акордах + рідкісні «зоряні» арпеджіо.
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const CHORDS = [
    [57, 60, 64, 67], // Am7
    [53, 57, 60, 64], // Fmaj7
    [48, 52, 55, 59], // Cmaj7
    [55, 59, 62, 66], // G(add #11) — трохи «космосу»
  ];
  const BAR = 3.2; // секунд на такт
  let musicTimer = null;
  let nextBarT = 0;
  let bar = 0;

  function pad(notes, t, dur) {
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(700, t);
    filter.frequency.linearRampToValueAtTime(1300, t + dur * 0.5);
    filter.frequency.linearRampToValueAtTime(700, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 1.1);
    g.gain.setValueAtTime(0.09, t + dur - 0.9);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.6);
    filter.connect(g);
    g.connect(music);
    notes.forEach((m) => {
      for (const det of [-7, 7]) {
        const o = ac.createOscillator();
        o.type = 'triangle';
        o.frequency.value = mtof(m);
        o.detune.value = det;
        o.connect(filter);
        o.start(t);
        o.stop(t + dur + 0.7);
      }
    });
    // бас
    const b = ac.createOscillator();
    const bg = ac.createGain();
    b.type = 'sine';
    b.frequency.value = mtof(notes[0] - 12);
    bg.gain.setValueAtTime(0.0001, t);
    bg.gain.linearRampToValueAtTime(0.12, t + 0.4);
    bg.gain.linearRampToValueAtTime(0.0001, t + dur + 0.3);
    b.connect(bg);
    bg.connect(music);
    b.start(t);
    b.stop(t + dur + 0.4);
  }

  function pluck(m, t, vol) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'sine';
    o.frequency.value = mtof(m);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    o.connect(g);
    g.connect(music);
    o.start(t);
    o.stop(t + 1.2);
  }

  function playBar(t, i) {
    const chord = CHORDS[i % CHORDS.length];
    pad(chord, t, BAR);
    // 8 восьмих; частину пропускаємо, щоб звучало вільно, а не механічно
    for (let k = 0; k < 8; k++) {
      if (Math.random() < 0.45) continue;
      const note = chord[Math.floor(Math.random() * chord.length)] + (Math.random() < 0.5 ? 12 : 24);
      pluck(note, t + (k * BAR) / 8, 0.035 + Math.random() * 0.025);
    }
  }

  function schedule() {
    if (!ac) return;
    while (nextBarT < ac.currentTime + 1.2) {
      playBar(nextBarT, bar++);
      nextBarT += BAR;
    }
  }

  function startMusic() {
    if (!ac || musicMuted() || musicTimer) return;
    nextBarT = Math.max(nextBarT, ac.currentTime + 0.1);
    schedule();
    musicTimer = setInterval(schedule, 300);
  }

  function stopMusic() {
    clearInterval(musicTimer);
    musicTimer = null;
  }

  return {
    unlock,
    pick: () => tone(420, 760, 0.12, 'sine', 0.35),
    drop: () => tone(520, 240, 0.14, 'sine', 0.35),
    grumble: () => {
      tone(160, 120, 0.16, 'sawtooth', 0.07);
      tone(150, 105, 0.16, 'sawtooth', 0.07, 0.13);
    },
    error: () => tone(180, 140, 0.1, 'square', 0.06),
    cheer: flockDone,
    win: levelWin,
    // поява додаткової планети — короткий дзвінкий «дзинь»
    sparkle: () => { bell(88, 0, 0.12, 0.8); bell(95, 0.06, 0.08, 0.8); },
    boing: () => tone(300, 640, 0.16, 'sine', 0.3),
    plop: () => tone(720, 300, 0.08, 'sine', 0.22),
    tick: () => tone(1500, 1100, 0.03, 'square', 0.035),
    ufo,
    setSystemMute(reason, on) {
      if (on) systemMute.add(reason);
      else systemMute.delete(reason);
      if (master) master.gain.setTargetAtTime(masterGain(), ac.currentTime, 0.02);
    },
    setSfxVolume(v) {
      sfxLevel = Math.max(0, Math.min(1, v));
      if (sfx) sfx.gain.setTargetAtTime(sfxGain(), ac.currentTime, 0.03);
    },
    setMusicVolume(v) {
      musicLevel = Math.max(0, Math.min(1, v));
      if (music) {
        music.gain.cancelScheduledValues(ac.currentTime);
        music.gain.setTargetAtTime(musicGain(), ac.currentTime, 0.05);
      }
      // на нулі не тратимо ресурси на синтез
      if (musicMuted()) stopMusic();
      else startMusic();
    },
  };
})();
