/* Wrapper portale: CrazyGames | GameDistribution | nessuno (locale).

   Un solo codice di gioco, due politiche pubblicitarie diverse, perche i due
   portali chiedono cose opposte:

   - CrazyGames vieta qualunque annuncio prima del gameplay: si deve atterrare
     direttamente nel gioco. Gli interstiziali stanno solo fra una partita e
     l altra, e mai alla prima.
   - GameDistribution al contrario *richiede* un pre-roll prima che il giocatore
     inizi, piu mid-roll fra una sessione e l altra.

   Ogni chiamata e protetta da try/catch e da una guardia temporale: con AdBlock,
   offline o fuori da un portale il gioco continua a funzionare senza bloccarsi. */
window.EC = window.EC || {};
EC.Portal = (function () {
  var kind = 'none', cg = null, env = 'none';
  var ready = false, playing = false, adOpen = false, adblock = null;
  var rewardedReady = false, sawPreroll = false, gdRewardComplete = false;
  var adStarted = false;

  /* Traccia del ciclo pubblicitario. Sempre attiva in console (poche righe, e
     senza di esse un problema di integrazione e impossibile da diagnosticare a
     distanza) e a schermo con ?hhdebug=1. */
  var TRACE = [];
  function log() {
    var msg = [].slice.call(arguments).join(' ');
    TRACE.push(msg);
    if (TRACE.length > 40) TRACE.shift();
    try { console.log('[EC ad]', msg); } catch (e) {}
    if (window.HH_TRACE_HOOK) { try { window.HH_TRACE_HOOK(msg); } catch (e) {} }
  }

  function detect() {
    try {
      if (window.CrazyGames && window.CrazyGames.SDK) { cg = window.CrazyGames.SDK; return 'crazygames'; }
    } catch (e) {}
    try { if (window.gdsdk || window.GD_OPTIONS) return 'gamedistribution'; } catch (e) {}
    return 'none';
  }

  /* Messaggio leggibile per ogni codice di errore. Serve a non lasciare mai il
     giocatore davanti a un pulsante che non fa niente. */
  var REASONS = {
    adsDisabledBasicLaunch: 'ADS ARE OFF DURING LAUNCH',
    unfilled: 'NO AD AVAILABLE RIGHT NOW',
    adblock: 'AD BLOCKED BY YOUR BROWSER',
    adCooldown: 'AD ALREADY SHOWN RECENTLY',
    other: 'AD COULD NOT BE LOADED'
  };

  function pauseForAd() {
    adOpen = true;
    EC.Audio.pauseForAd();
    try { if (kind === 'crazygames') cg.game.gameplayStop(); } catch (e) {}
    playing = false;
  }

  function resumeAfterAd() {
    adOpen = false;
    EC.Audio.resumeAfterAd();
  }

  /* GameDistribution non ha gameplayStart/Stop: e il portale a dire quando
     sospendere, tramite gli eventi SDK_GAME_PAUSE / SDK_GAME_START. Vengono
     inoltrati qui da GD_OPTIONS.onEvent, definito in index.html. */
  function gdEvent(name, detail) {
    log('evento', name, detail ? ('-> ' + String(detail).slice(0, 160)) : '');
    if (name === 'SDK_GAME_PAUSE') { adStarted = true; adOpen = true; EC.Audio.pauseForAd(); }
    else if (name === 'SDK_GAME_START') { adOpen = false; EC.Audio.resumeAfterAd(); }
    else if (name === 'SDK_REWARDED_WATCH_COMPLETE') { gdRewardComplete = true; }
  }
  window.EC_GD_EVENT = gdEvent;

  /* Un annuncio puo non partire mai (adblock, nessun inventario, SDK muto) oppure
     partire e durare mezzo minuto. Un timeout unico non va bene per entrambi i
     casi: o taglia gli annunci veri, o lascia il giocatore fermo a fissare il
     nulla. Quindi si aspetta poco perche l annuncio *inizi*, e molto perche
     finisca una volta iniziato. */
  var WAIT_START = 4500, WAIT_FINISH = 60000;

  function armGuard(finish) {
    adStarted = false;
    setTimeout(function () {
      if (adStarted) setTimeout(finish, WAIT_FINISH);   // e partito: lascialo finire
      else finish();                                     // non e mai partito: prosegui
    }, WAIT_START);
  }

  var API = {
    trace: function () { return TRACE.slice(); },
    kind: function () { return kind; },
    env: function () { return env; },
    isAdOpen: function () { return adOpen; },
    hasAdblockCached: function () { return adblock; },

    adsPossible: function () {
      if (kind === 'crazygames') return env !== 'disabled';
      if (kind === 'gamedistribution') return true;
      return false;
    },
    reasonText: function (code) { return REASONS[code] || REASONS.other; },

    /* GameDistribution impone un annuncio prima della prima partita; CrazyGames
       lo vieta. Il gioco chiede qui quale politica seguire invece di deciderlo. */
    needsPreroll: function () { return kind === 'gamedistribution' && !sawPreroll; },

    /* matchCount = partite gia concluse. */
    shouldShowInterstitial: function (matchCount) {
      if (!this.adsPossible()) return false;
      if (kind === 'gamedistribution') return true;          // frequenza regolata dal loro SDK
      // CrazyGames: mai alle prime due, poi una ogni tre livelli conclusi.
      return matchCount >= 3 && matchCount % 3 === 0;
    },

    init: function (cb) {
      kind = detect(); log('portale rilevato:', kind);
      var done = false;
      var finish = function () {
        if (done) return;
        done = true; ready = true;

        if (kind === 'crazygames') {
          try { env = cg.environment || 'crazygames'; } catch (e) { env = 'crazygames'; }
          try {
            if (cg.ad && cg.ad.hasAdblock) {
              cg.ad.hasAdblock().then(function (v) { adblock = !!v; })
                .catch(function () { adblock = null; });
            }
          } catch (e) {}
          // Il portale puo chiedere di silenziare il gioco, e la sua impostazione
          // ha priorita su quella interna.
          try {
            if (cg.game) {
              if (cg.game.settings) EC.Audio.setPortalMute(!!cg.game.settings.muteAudio);
              if (cg.game.addSettingsChangeListener) {
                cg.game.addSettingsChangeListener(function (st) {
                  EC.Audio.setPortalMute(!!(st && st.muteAudio));
                });
              }
            }
          } catch (e) {}
        } else {
          env = kind;
        }
        log('ambiente:', env, '| gdsdk:', (typeof window.gdsdk), '| gameId:',
          (window.GD_OPTIONS && window.GD_OPTIONS.gameId) || '-');
        cb && cb(kind);
      };

      if (kind === 'crazygames') {
        setTimeout(finish, 3000);                       // non bloccare mai l avvio
        try {
          var p = cg.init();
          if (p && p.then) p.then(finish).catch(finish); else finish();
        } catch (e) { finish(); }
      } else if (kind === 'gamedistribution') {
        // Lo SDK segnala SDK_READY, ma il gioco non deve aspettarlo per partire.
        setTimeout(finish, 1200);
      } else finish();
    },

    loadingStart: function () { try { if (kind === 'crazygames') cg.game.loadingStart(); } catch (e) {} },
    loadingStop:  function () { try { if (kind === 'crazygames') cg.game.loadingStop(); } catch (e) {} },

    gameplayStart: function () {
      if (playing || adOpen) return; playing = true;
      try { if (kind === 'crazygames') cg.game.gameplayStart(); } catch (e) {}
    },
    gameplayStop: function () {
      if (!playing) return; playing = false;
      try { if (kind === 'crazygames') cg.game.gameplayStop(); } catch (e) {}
    },

    reportProgress: function (pct) {
      try {
        if (kind === 'crazygames' && cg.game && cg.game.reportGameCompletedPercentage) {
          cg.game.reportGameCompletedPercentage(Math.max(0, Math.min(100, Math.round(pct))));
        }
      } catch (e) {}
    },

    happytime: function () { try { if (kind === 'crazygames') cg.game.happytime(); } catch (e) {} },

    /* Interstiziale: pre-roll o mid-roll a seconda del portale. Va sempre chiamato
       da un gesto del giocatore (entrambi i portali lo richiedono). */
    midgameAd: function (cb) {
      var done = false;
      var finish = function () {
        if (done) return; done = true;
        // Il pre-roll si considera "fatto" solo se un annuncio e davvero partito.
        // Segnandolo anche sui fallimenti, un primo tentativo andato a vuoto lo
        // disattivava per tutta la sessione: sbagliato verso GameDistribution,
        // che il pre-roll lo richiede, e un ostacolo al test dell integrazione.
        if (adStarted) sawPreroll = true;
        resumeAfterAd();
        cb && cb();
      };
      log('richiesta interstiziale (preroll=' + this.needsPreroll() + ')');
      if (!this.adsPossible()) { log('  annunci non possibili su questo portale'); finish(); return; }
      pauseForAd();
      armGuard(function () { log('  guardia scaduta, si prosegue'); finish(); });

      if (kind === 'crazygames') {
        try {
          cg.ad.requestAd('midgame', {
            adStarted: function () { adStarted = true; log('midgame start'); },
            adFinished: finish,
            adError: function (err) { log('midgame err', err && err.code); finish(); }
          });
        } catch (e) { finish(); }
      } else if (kind === 'gamedistribution') {
        try {
          if (!window.gdsdk || typeof window.gdsdk.showAd !== 'function') {
            log('  gdsdk NON disponibile: nessun annuncio possibile');
            setTimeout(finish, 300); return;
          }
          log('  gdsdk.showAd() chiamata');
          var r = window.gdsdk.showAd();
          if (r && r.then) {
            r.then(function () { log('  showAd risolta'); finish(); })
             .catch(function (e) { log('  showAd rifiutata: ' + (e && e.message || e)); finish(); });
          } else { log('  showAd non ha restituito una promise'); setTimeout(finish, 1000); }
        } catch (e) { finish(); }
      } else finish();
    },

    /* Precarica un annuncio a ricompensa. Il pulsante viene mostrato solo se qui
       arriva una risposta positiva: meglio nessun pulsante che un pulsante inerte. */
    preloadRewarded: function () {
      rewardedReady = false;
      if (kind === 'crazygames') { rewardedReady = this.adsPossible(); return; }
      if (kind === 'gamedistribution') {
        try {
          var r = window.gdsdk && window.gdsdk.preloadAd('rewarded');
          if (r && r.then) {
            r.then(function () { rewardedReady = true; log('rewarded pronto'); })
             .catch(function () { rewardedReady = false; });
          }
        } catch (e) { rewardedReady = false; }
      }
    },
    rewardedReady: function () { return rewardedReady; },

    /* Annuncio con ricompensa, solo su scelta esplicita del giocatore. */
    rewardedAd: function (onReward, onFail) {
      var done = false;
      var end = function (ok, code) {
        if (done) return; done = true;
        resumeAfterAd();
        ok ? (onReward && onReward()) : (onFail && onFail(code || 'other'));
      };
      if (!this.adsPossible()) { end(false, 'other'); return; }
      pauseForAd();
      armGuard(function () { end(false, 'unfilled'); });

      if (kind === 'crazygames') {
        try {
          cg.ad.requestAd('rewarded', {
            adStarted: function () { adStarted = true; log('rewarded start'); },
            adFinished: function () { end(true); },
            adError: function (err) { end(false, err && err.code); }
          });
        } catch (e) { end(false, 'other'); }
      } else if (kind === 'gamedistribution') {
        gdRewardComplete = false;
        try {
          var r = window.gdsdk && window.gdsdk.showAd('rewarded');
          if (r && r.then) {
            // La documentazione di GameDistribution e esplicita: sul ramo di errore
            // la ricompensa NON va concessa.
            r.then(function () { end(gdRewardComplete !== false); })
             .catch(function () { end(false, 'unfilled'); });
          } else end(false, 'other');
        } catch (e) { end(false, 'other'); }
      } else end(false, 'other');
    }
  };
  return API;
})();
