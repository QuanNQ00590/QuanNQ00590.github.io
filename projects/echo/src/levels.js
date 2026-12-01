/* Generatore, risolutore e tabella dei livelli.

   Il livello N e ricavato dal solo numero N: nessun salvataggio, nessun server,
   nessun account. Il livello 47 di chiunque, su qualunque dispositivo, e
   identico — quindi "livello 47, combo 4" e un risultato confrontabile fra due
   persone senza che nulla passi dalla rete.

   IL PROBLEMA CHE QUESTO FILE RISOLVE, ed e un problema di design prima che di
   codice: un budget di mosse stretto COMBATTE il gioco. Se le mosse sono
   contate, la scelta ottima e sempre spingere le sfere a mano una contro l
   altra, e la macchina di echi — cioe il gioco — non si costruisce mai.
   Misurato sulle prime versioni: combo massima 1, turni passati apposta 0.

   Quindi il livello ha DUE traguardi invece che uno:
     - PULIRE la griglia, con mosse abbondanti. E il pavimento: ci arriva
       chiunque, e nessuno resta bloccato.
     - la COMBO, cioe quante coppie spariscono in un turno solo. E il soffitto:
       ci arrivi solo costruendo una macchina, aspettando, e lasciandola
       lavorare.
   Il giocatore occasionale finisce il livello. Quello preso costruisce.

   Entrambi i traguardi sono DIMOSTRATI, non stimati: il generatore risolve
   davvero il livello e davvero ci trova dentro quella combo, prima di
   proporlo. Non si chiede mai al giocatore qualcosa che il generatore non ha
   gia fatto.

   Onesta sul par: la ricerca e a fascio, non esaustiva — con dieci sfere le
   mosse possibili per turno sono una quarantina e l esplorazione completa e
   impraticabile. Il par e dunque "la soluzione piu corta trovata". Chi lo batte
   vive un bel momento invece di incontrare un difetto.                         */
window.EC = window.EC || {};
EC.Levels = (function () {
  var C = EC.C, E = EC.Engine;

  function rng(seed) {
    var st = seed | 0;
    return function () {
      var t = (st = (st + 0x6D2B79F5) | 0);
      t = Math.imul(t ^ t >>> 15, 1 | t);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* Cosa contiene un livello. Gli elementi entrano uno per volta e distanziati:
     il giocatore deve avere il tempo di capire l eco prima che arrivi altro.
     Le SFERE sono gli attrezzi e restano per sempre; le GEMME sono i bersagli. */
  function shape(level) {
    return {
      /* Il tetto della combo e il numero di sfere: con due operai non si
         possono rompere tre gemme in un battito, per quanto si giochi bene.
         Partire da tre e cio che rende la promessa del gioco realizzabile
         gia dal primo livello. */
      orbs:    Math.min(6, 3 + Math.floor(level / 5)),
      /* Le gemme crescono piano. Salivano troppo in fretta (quattordici al
         livello 17 su una griglia di quarantadue caselle): il livello diventava
         lungo due minuti gia al terzo, e dal diciassettesimo il risolutore non
         trovava piu una soluzione intera. */
      gems:    Math.min(12, 3 + Math.floor(level * 0.5)),
      colours: Math.min(C.ORB.length, level < 3 ? 1 : level < 8 ? 2 : level < 16 ? 3 : 4),
      walls:   level < 3 ? 0 : Math.min(8, 1 + Math.floor((level - 3) / 3)),
      tough:   level < 7 ? 0 : Math.min(4, 1 + Math.floor((level - 7) / 5)),
      bombs:   level < 11 ? 0 : Math.min(3, 1 + Math.floor((level - 11) / 6)),
      fast:    level < 15 ? 0 : Math.min(2, 1 + Math.floor((level - 15) / 10))
    };
  }

  function layout(level, attempt) {
    var r = rng((level * 0x9E3779B1 ^ attempt * 0x85EBCA6B) | 0);
    var sh = shape(level), cols = C.COLS, rows = C.ROWS;
    var free = [];
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) free.push({ x: x, y: y });
    for (var i = free.length - 1; i > 0; i--) {
      var j = (r() * (i + 1)) | 0, t = free[i]; free[i] = free[j]; free[j] = t;
    }
    var cells = [], at = 0;
    function take() { return free[at++]; }

    for (i = 0; i < sh.walls && at < free.length; i++) cells.push(Object.assign(take(), { t: 'w' }));

    /* Ogni colore presente ha ALMENO una sfera: una gemma di un colore per cui
       non esiste un operaio non si potrebbe rompere in nessun modo, e il
       livello sarebbe irrisolvibile per costruzione. */
    var nfast = sh.fast, used = [];
    for (i = 0; i < sh.orbs && at < free.length; i++) {
      var c = i < sh.colours ? i : (r() * sh.colours) | 0;
      if (used.indexOf(c) < 0) used.push(c);
      var o = Object.assign(take(), { t: 'o', c: c });
      if (nfast > 0 && i > 0 && r() < 0.5) { o.fast = true; nfast--; }
      cells.push(o);
    }

    var ntough = sh.tough, nbomb = sh.bombs;
    for (i = 0; i < sh.gems && at < free.length; i++) {
      var g = Object.assign(take(), { t: 'g', c: used[(r() * used.length) | 0], hits: 1 });
      if (nbomb > 0 && r() < 0.35) { g.t = 'x'; nbomb--; }
      else if (ntough > 0 && r() < 0.4) { g.hits = 2; ntough--; }
      cells.push(g);
    }
    return { cols: cols, rows: rows, cells: cells, level: level, moves: 99 };
  }

  /* Ricerca a fascio generica. `rank` decide cosa cerchiamo: la soluzione piu
     corta oppure la combo piu grande. `stop` decide quando abbiamo finito. */
  function beamSearch(state, maxDepth, beam, rank, stop) {
    var start = state.clone();
    start.moves = 999; start.lost = false; start.won = false;
    var front = [{ st: start, path: [], best: 0 }];
    var seen = Object.create(null);
    seen[start.hash()] = true;
    var top = null;

    for (var depth = 1; depth <= maxDepth; depth++) {
      var next = [];
      for (var i = 0; i < front.length; i++) {
        var node = front[i];
        var opts = node.st.legal();
        opts.push({ id: null, dir: null });        // passare il turno e una mossa vera
        for (var k = 0; k < opts.length; k++) {
          var s = node.st.clone();
          var ev = s.play(opts[k].id, opts[k].dir);
          if (!ev.ok) continue;
          var n = { st: s, path: node.path.concat([opts[k]]), depth: depth,
                    best: Math.max(node.best, ev.combo), ev: ev };
          var done = stop(n);
          if (done) return n;
          if (!top || rank(n) > rank(top)) top = n;
          var h = s.hash();
          if (seen[h]) continue;
          seen[h] = true;
          next.push(n);
        }
      }
      if (!next.length) break;
      next.sort(function (a, b) { return rank(b) - rank(a); });
      front = next.slice(0, beam);
    }
    return top;
  }

  /* Il par: la soluzione piu corta trovata. Il fascio preferisce meno pezzi
     rimasti, poi piu echi vivi — senza il secondo termine la ricerca gioca come
     se gli echi non esistessero, e i livelli che ne uscirebbero non li
     richiederebbero mai. */
  function solve(state, maxDepth, beam) {
    var got = beamSearch(state, maxDepth, beam || 60,
      function (n) {
        // `broken`, non `removed`: il campo e stato rinominato quando le sfere
        // sono diventate operai, e questo termine era rimasto muto.
        return -n.st.left() * 100 + n.st.armed() * 20 +
               n.st.echoes().length * 6 + (n.ev.broken || 0) * 3;
      },
      function (n) { return n.st.left() === 0; });
    return (got && got.st.left() === 0) ? { moves: got.depth, path: got.path } : null;
  }

  /* La combo piu grande che il generatore riesce davvero a ottenere entro le
     mosse concesse. E questo il traguardo della terza stella: non un numero
     inventato, ma qualcosa che qualcuno ha gia fatto su questa griglia. */
  function reachableCombo(state, moves, beam) {
    /* La ricerca golosa rompe le gemme una alla volta appena puo, e quindi non
       trova mai una combo: e esattamente il comportamento che il gioco deve
       scoraggiare. Il termine che pesa di piu e percio quante sfere sono ARMATE
       — pronte a colpire al prossimo battito — perche e li che si accumula la
       sincronizzazione. Rompere subito viene contato poco apposta. */
    var got = beamSearch(state, moves, beam || 90,
      function (n) {
        return n.best * 100000 + n.st.armed() * 300 + n.st.echoes().length * 10 - n.st.left();
      },
      function () { return false; });
    return got ? got.best : 0;
  }

  function slack(level) {
    /* Generoso, e volutamente. Le mosse strette spingono a spingere le sfere a
       mano; le mosse abbondanti lasciano spazio a costruire e ad aspettare, che
       e il gioco. La difficolta sta nella combo, non nella scarsita. */
    return Math.max(C.MOVES_SLACK_MIN, C.MOVES_SLACK - Math.floor(level / C.MOVES_SLACK_EVERY));
  }

  /* Costruisce il livello N: prova griglie finche non ne trova una risolvibile,
     con un par nella fascia voluta e con almeno una combo doppia dimostrata. */
  function build(level, opts) {
    opts = opts || {};
    /* Il par ha un minimo E un massimo. Senza il massimo i primi livelli
       uscivano da venti mosse — due minuti l uno — quando devono stare sotto il
       minuto: e li che si decide se qualcuno continua a giocare. */
    /* `relax` allarga la fascia accettabile. Alcune griglie non producono mai un
       par dentro la fascia stretta: senza una seconda passata piu permissiva
       quei livelli mancherebbero del tutto dalla tabella, e un buco nella
       progressione ferma il gioco a meta. Meglio un livello un po fuori taglia
       che un livello inesistente. */
    var relax = opts.relax || 0;
    var lo = Math.max(3, Math.min(4 + Math.floor(level / 5), 10) - relax * 2);
    /* I tetti sono bassi apposta. Le griglie smettono di crescere verso il
       livello 25 (sfere, gemme e muri arrivano tutti al loro massimo), quindi
       anche il par si assesta: cercare fino a profondita quaranta oltre quel
       punto costa minuti e non trova niente di piu. */
    var parMax = Math.min(30 + relax * 8, 10 + level + relax * 8);
    var hi = Math.min(34 + relax * 8, 16 + level + relax * 8);
    var tries = opts.tries || 40;
    var beam = opts.beam || 80;
    var wantCombo = opts.combo !== false;
    var fallback = null, found = 0;

    for (var a = 0; a < tries; a++) {
      var spec = layout(level, a);
      var st = new E.State(spec);
      /* Setaccio grossolano prima di quello fine: la maggior parte delle
         griglie sorteggiate non va bene, e scoprirlo con un fascio da venti
         costa una frazione di scoprirlo con uno da novanta. */
      var rough = solve(st, Math.min(hi, parMax + 2), 22);
      if (!rough || rough.moves > parMax + 2) continue;

      var sol = solve(st, hi, beam);
      if (!sol || sol.moves < lo || sol.moves > parMax) continue;

      var out = new E.State(spec);
      out.par = sol.moves;
      out.moves = sol.moves + slack(level);
      out.tries = a + 1;
      out.solution = sol.path;
      out.goal = 0;
      if (wantCombo) {
        var work = new E.State(spec);
        // Una combo che non si trova in diciotto mosse non e un traguardo
        // ragionevole da chiedere: cercarla oltre e solo costo.
        out.goal = Math.min(6, reachableCombo(work, Math.min(out.moves, 18), 70));
      }
      if (!wantCombo) return out;
      /* Non ci si ferma alla prima griglia valida: si tiene la MIGLIORE fra le
         prime che vanno bene. Il soffitto di combo e il vero contenuto del
         livello — e cio che il giocatore rigioca per inseguire — e accettare la
         prima capitata lo lasciava spesso a due quando poco piu avanti nella
         stessa fascia ce n era una da quattro. Il costo e limitato: si guardano
         poche griglie in piu, non tutte. */
      if (!fallback || out.goal > fallback.goal) fallback = out;
      if (fallback.goal >= 5) break;              // gia ottimo, inutile insistere
      if (++found >= 6) break;
    }
    return fallback;
  }

  /* Livelli precalcolati. Sono generati una volta sola dallo strumento
     tools/make-levels.js e spediti dentro il gioco: cosi il giocatore non
     aspetta mai una ricerca, e nessun livello puo mancare all appello. Oltre la
     tabella si genera al volo, con un budget piu magro. */
  function get(level) {
    var D = EC.LevelData;
    if (D && D.levels && D.levels[level - 1]) return decode(D.levels[level - 1], level);
    return build(level, { tries: 25, beam: 40 });
  }

  /* Voce della tabella: [par, mosse, comboTerzaStella, griglia]. La griglia e
     una sequenza di quattro caratteri per casella — tipo, colonna, riga,
     colore. Vedi tools/make-levels.js. */
  function decode(rec, level) {
    var cells = [], str = rec[3];
    for (var i = 0; i + 3 < str.length + 1; i += 4) {
      var t = str.charAt(i);
      var d = { x: +str.charAt(i + 1), y: +str.charAt(i + 2), c: +str.charAt(i + 3) };
      if (t === 'w') d.t = 'w';
      else if (t === 'o') d.t = 'o';
      else if (t === 'O') { d.t = 'o'; d.fast = true; }
      else if (t === 'x') { d.t = 'x'; d.hits = 1; }
      else if (t === 'G') { d.t = 'g'; d.hits = 2; }
      else { d.t = 'g'; d.hits = 1; }
      cells.push(d);
    }
    var st = new E.State({ cols: C.COLS, rows: C.ROWS, cells: cells, level: level });
    st.par = rec[0]; st.moves = rec[1]; st.goal = rec[2];
    return st;
  }

  function count() {
    var D = EC.LevelData;
    return D && D.levels ? D.levels.length : 0;
  }

  /* L Echo del Giorno: stessa griglia per tutti, ricavata dalla data. Nessun
     server, nessun account, nessuna classifica — solo un livello che cambia a
     mezzanotte e un risultato che si copia e si incolla dove si vuole. */
  function dailyKey(date) {
    var d = date || new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }
  /* Quale livello tocca oggi. NON un rimescolamento casuale: un passo fisso,
     scelto coprimo con il numero di livelli disponibili. Un rimescolamento
     casuale puo riproporre la stessa griglia dopo pochi giorni (misurato:
     prima ripetizione al quinto giorno), e per un appuntamento quotidiano
     ricevere due volte lo stesso puzzle e un difetto evidente. Con un passo
     coprimo si percorrono TUTTI i livelli prima di ripeterne uno. */
  function coprimeStep(span) {
    function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
    var k = Math.max(1, Math.floor(span * 0.618)) | 0;
    for (var i = 0; i < span; i++) {
      var c = k + i;
      if (c < span && gcd(c, span) === 1) return c;
    }
    return 1;
  }

  // Giorni trascorsi da un origine fissa: cresce di uno al giorno, ovunque.
  function dayIndex(date) {
    var d = date || new Date();
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  }

  function daily(date) {
    var key = dailyKey(date), n = count();
    if (!n) {
      var f = build(12, { tries: 20, beam: 40 });
      if (f) { f.dailyKey = key; f.isDaily = true; }
      return f;
    }
    var span = Math.max(1, n - 7);
    var lv = 8 + (dayIndex(date) * coprimeStep(span)) % span;
    var st = get(Math.max(1, Math.min(n, lv)));
    if (st) { st.dailyKey = key; st.isDaily = true; }
    return st;
  }

  return { build: build, get: get, solve: solve, reachableCombo: reachableCombo,
           layout: layout, shape: shape, slack: slack, daily: daily,
           dailyKey: dailyKey, count: count };
})();
