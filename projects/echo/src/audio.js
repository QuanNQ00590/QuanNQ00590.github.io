/* Audio interamente procedurale (WebAudio) — zero file, zero peso, zero licenze. */
window.EC = window.EC || {};
EC.Audio = (function () {
  var ctx = null, master = null, musicGain = null, sfxGain = null;
  var muted = false, adMuted = false, portalMuted = false, started = false, musicTimer = null, step = 0;

  function ensure() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      sfxGain = ctx.createGain(); sfxGain.gain.value = 0.85; sfxGain.connect(master);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.16; musicGain.connect(master);
    } catch (e) { ctx = null; }
    return ctx;
  }

  function resume() {
    ensure();
    if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
  }

  function noiseBuffer(dur) {
    var n = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function tone(freq, dur, type, vol, slideTo, dest) {
    if (!ensure() || muted) return;
    var t = ctx.currentTime;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || sfxGain);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, f0, f1, q) {
    if (!ensure() || muted) return;
    var t = ctx.currentTime;
    var s = ctx.createBufferSource(); s.buffer = noiseBuffer(dur);
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.setValueAtTime(f0, t); bp.Q.value = q || 1.2;
    if (f1) bp.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp); bp.connect(g); g.connect(sfxGain);
    s.start(t); s.stop(t + dur + 0.02);
  }

  /* Il volume dipende da tre interruttori indipendenti. Quello del portale ha la
     precedenza su tutti: CrazyGames richiede esplicitamente che il suo comando di
     mute prevalga sulle impostazioni audio interne al gioco. */
  function applyVolume() {
    if (master) master.gain.value = (portalMuted || muted || adMuted) ? 0 : 0.9;
  }

  var API = {
    unlock: function () { resume(); },

    /* Comandato dal portale tramite SDK.game.settings.muteAudio. */
    setPortalMute: function (v) {
      portalMuted = !!v;
      ensure();
      applyVolume();
      if (portalMuted) API.musicStop();
    },
    isPortalMuted: function () { return portalMuted; },
    isMuted: function () { return muted; },
    /* Vero se in questo istante non esce alcun suono, per qualunque motivo
       (scelta dell utente o annuncio in corso). Usato dai test. */
    isSilenced: function () { return !master || master.gain.value === 0; },
    toggleMute: function () {
      muted = !muted;
      applyVolume();
      try { localStorage.setItem('hh_muted', muted ? '1' : '0'); } catch (e) {}
      return muted;
    },
    /* Silenziamento forzato durante un annuncio. E un requisito di CrazyGames:
       l audio del gioco non deve mai sovrapporsi a quello dello spot. Non tocca
       la preferenza dell utente, che viene ripristinata alla fine. */
    pauseForAd: function () {
      if (!ensure()) return;
      adMuted = true;
      applyVolume();
      API.musicStop();
    },
    resumeAfterAd: function () {
      adMuted = false;
      applyVolume();
      if (!muted && !portalMuted) API.musicStart();
      resume();
    },

    load: function () {
      try { muted = localStorage.getItem('hh_muted') === '1'; } catch (e) {}
      return muted;
    },

    /* Suoni del puzzle. Tutti generati: nessun file, nessuna licenza. */
    slide: function () { noise(0.07, 0.05, 700, 260, 1.2); },

    collapse: function (chain, size) {
      var n = Math.min(chain || 1, 6);
      // La catena sale di tono: e il segnale che dice "sta succedendo qualcosa".
      var base = 330 * Math.pow(1.18, n - 1);
      tone(base, 0.16, 'triangle', 0.16, base * 1.5);
      tone(base * 2, 0.10, 'sine', 0.08, base * 3);
      noise(0.10, 0.09 + 0.02 * n, 1800, 500, 1.0);
    },

    crack: function () { noise(0.09, 0.10, 420, 160, 1.6); tone(120, 0.09, 'square', 0.10, 60); },

    /* Il battito e il cuore del gioco: ogni terzo turno tutta la macchina si
       muove insieme. Deve sentirsi come un colpo di grancassa, non come un
       effetto di contorno — e il momento su cui il giocatore conta. */
    beat: function () {
      tone(150, 0.16, 'sine', 0.18, 82);
      tone(300, 0.09, 'triangle', 0.07, 190);
      noise(0.05, 0.05, 1200, 300, 1.0);
    },

    // Passo di un eco: secco e breve, se ne sentono cinque di fila.
    echoStep: function (i) { tone(480 + 60 * Math.min(i || 0, 5), 0.05, 'triangle', 0.05, 720); },

    // Attesa volontaria: un respiro, non un errore.
    wait: function () { tone(300, 0.10, 'sine', 0.05, 240); },

    spawn: function () { tone(880, 0.05, 'sine', 0.04, 1100); },

    ruleIn: function () {
      // Tre note secche in salita: il momento della regola nuova deve suonare
      // come un evento, non come una notifica.
      [392, 523, 784].forEach(function (f, i) {
        setTimeout(function () { tone(f, 0.22, 'triangle', 0.16, f * 1.01); }, i * 110);
      });
      noise(0.5, 0.06, 300, 2600, 0.6);
    },

    levelUp: function () {
      [523, 659, 880].forEach(function (f, i) {
        setTimeout(function () { tone(f, 0.20, 'sine', 0.14, f); }, i * 80);
      });
    },

    gameOver: function () {
      [440, 349, 262, 196].forEach(function (f, i) {
        setTimeout(function () { tone(f, 0.36, 'sawtooth', 0.12, f * 0.94); }, i * 150);
      });
    },

    ui: function () { tone(680, 0.05, 'square', 0.06, 900); },

    musicStart: function () {
      if (!ensure() || started) return;
      started = true;
      var root = [110, 110, 146.83, 98];
      musicTimer = setInterval(function () {
        if (muted || portalMuted || adMuted || !ctx || ctx.state !== 'running') return;
        var bar = Math.floor(step / 8) % 4, r = root[bar];
        if (step % 2 === 0) tone(r, 0.20, 'triangle', 0.20, r, musicGain);
        if (step % 8 === 4) tone(r * 3, 0.14, 'sine', 0.09, r * 3, musicGain);
        if (step % 4 === 2) noise(0.05, 0.05, 2600, 1800, 1.4);
        step++;
      }, 250);
    },
    musicStop: function () { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; started = false; } }
  };
  return API;
})();
