/* Avvio e salvataggio.

   Tutto sta nel browser di chi gioca: nessun account, nessun server, nessuna
   classifica in rete. Il gioco funziona identico offline, e l Eco del Giorno
   pure — la griglia si ricava dalla data, non da una richiesta.               */
window.EC = window.EC || {};

EC.Save = (function () {
  var KEY = 'echo_save_v1';
  var mem = null;                 // se localStorage e vietato, si tiene in memoria

  function read() {
    if (mem) return mem;
    var d = { level: 1, daily: 0, stars: {} };
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === 'object') d = { level: p.level || 1, daily: p.daily || 0,
                                              stars: p.stars || {} };
      }
    } catch (e) {}
    mem = d;
    return d;
  }

  function write() {
    try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {}
  }

  return {
    read: read,

    // Livello superato: si avanza, e si tiene il MIGLIOR numero di stelle.
    clear: function (level, stars, isDaily, st) {
      var d = read();
      if (isDaily) {
        d.daily = (st && st.dailyKey) || EC.Levels.dailyKey();
      } else {
        if (level + 1 > d.level) d.level = level + 1;
        var was = d.stars[level] || 0;
        if (stars > was) d.stars[level] = stars;
      }
      write();
    },

    totalStars: function () {
      var d = read(), n = 0;
      for (var k in d.stars) n += d.stars[k];
      return n;
    },

    starsFor: function (level) { return read().stars[level] || 0; },

    reset: function () { mem = { level: 1, daily: 0, stars: {} }; write(); }
  };
})();

(function boot() {
  var C = EC.C;

  /* Il carattere va caricato PRIMA di costruire la scena. Phaser misura ogni
     testo nell istante in cui lo crea: se in quel momento Manrope non e ancora
     pronto, misura il carattere di ripiego, e l adattamento alla larghezza
     resta tarato su misure sbagliate anche dopo che il font arriva. Si aspetta
     con un tetto di tempo, perche un carattere che non arriva non deve
     impedire di giocare. */
  function withFont(next) {
    var done = false;
    var go = function () { if (!done) { done = true; next(); } };
    setTimeout(go, 2500);
    try {
      if (!document.fonts) return go();
      Promise.all([
        document.fonts.load('800 100px Manrope'),
        document.fonts.load('500 100px Manrope')
      ]).then(function () { return document.fonts.ready; }).then(go, go);
    } catch (e) { go(); }
  }

  function start() {
    EC.Audio.load();

    var game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game',
      width: C.W, height: C.H,
      backgroundColor: '#05070f',
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: C.W, height: C.H
      },
      render: { antialias: true, roundPixels: false },
      scene: [EC.Main()]
    });
    EC.game = game;

    // Il primo tocco sblocca l audio: i browser non lo permettono prima.
    var unlock = function () {
      EC.Audio.unlock();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);

    var boot = document.getElementById('boot');
    if (boot) boot.classList.add('gone');
  }

  /* Il portale (CrazyGames o GameDistribution) va interrogato PRIMA di partire:
     su GameDistribution la pubblicita iniziale e obbligatoria, su CrazyGames e
     vietata. Il wrapper conosce la differenza; qui si aspetta solo che abbia
     finito. */
  EC.Portal.init(function () {
    EC.Portal.loadingStart();
    var go = function () { withFont(start); };
    if (EC.Portal.needsPreroll()) EC.Portal.midgameAd(go);
    else go();
  });
})();
