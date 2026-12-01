/* ECHO — logica pura. Niente Phaser, niente disegno, niente casualita.

   REGOLA UNICA: ogni mossa che fai torna dopo tre turni. E poi torna ancora. E
   ancora. Per sempre.

   Quindi non stai risolvendo un rompicapo: stai COSTRUENDO UNA MACCHINA e poi
   la guardi lavorare. La domanda smette di essere "cosa succede adesso" e
   diventa "cosa succedera quando il mio passato tornera".

   ------------------------------------------------------------------------
   PERCHE LE SFERE NON SI DISTRUGGONO FRA LORO

   La prima versione era un incastro a coppie: due sfere dello stesso colore si
   scontravano e sparivano entrambe. Misurato su dodici livelli, il risultato
   era netto e negativo: soffitto di combo ×2 ovunque, cioe "la mia mossa piu un
   eco". Nessuna macchina, mai.

   Il motivo era strutturale, non di taratura: se le sfere spariscono
   scontrandosi, OGNI ECO MUORE CON LA SUA SFERA. La macchina si smontava da
   sola a ogni colpo e non poteva crescere. Nessun aggiustamento dei numeri
   avrebbe potuto rimediare.

   Adesso le sfere sono OPERAI PERMANENTI, non munizioni. Non spariscono mai.
   Rompono le GEMME del proprio colore. Cosi ogni sfera che metti in movimento
   e un lavoratore che ti resta per tutta la partita, e la macchina si accumula
   invece di consumarsi: quattro sfere in moto spazzano la griglia da sole, e
   il turno in cui tre di loro colpiscono insieme e la combo che hai costruito.
   ------------------------------------------------------------------------

   Tre decisioni tengono in piedi il resto:

   1. UNA CASELLA PER VOLTA, non scivolare fino al muro. Scivolando fino in
      fondo la sfera resta incollata alla parete e il suo eco non fa piu niente.
      Una casella per volta la trasforma in un nastro che marcia, prevedibile a
      occhio.

   2. CHI SBATTE RIMBALZA. Un eco bloccato non muore e non si spegne: inverte la
      direzione. Da qui nascono le oscillazioni, cioe le macchine perpetue, e
      da qui nasce la leggibilita — una sfera che va avanti e indietro fra due
      muri si legge in un colpo d occhio, molto piu di una che riappare
      dall altro lato.

   3. UN SOLO METRONOMO PER TUTTA LA GRIGLIA. Nella prima versione ogni sfera
      aveva il suo conto alla rovescia, e la misura ha bocciato l idea: gli echi
      si SFASANO. Uno nato al turno 1 scatta a 4, 7, 10; uno nato al turno 2
      scatta a 5, 8, 11. Non coincidono mai, quindi la combo — il premio che il
      gioco promette — era rara per costruzione: soffitto ×2 su dodici livelli
      misurati.
      Adesso il battito e uno solo e vale per tutti: ogni terzo turno l INTERA
      macchina avanza insieme. Due turni per preparare, e al terzo tutto quello
      che hai messo in moto si muove in un colpo. La combo diventa la norma
      invece che un incidente, e sullo schermo c e un numero solo da guardare
      invece di dieci.

   4. SI PUO PASSARE IL TURNO. Sembra un dettaglio ed e meta del gioco:
      costruisci la macchina, poi ti fermi e la lasci lavorare. Senza, il
      giocatore e costretto a intervenire e non vede mai la sua opera
      funzionare.

   Zero casualita durante la partita: la griglia iniziale e tutto cio che
   esiste, e ogni sconfitta e una mossa tua.                                    */
window.EC = window.EC || {};
EC.Engine = (function () {
  var C = EC.C;

  var DIRS = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
               up:   { x: 0, y: -1 }, down:  { x: 0, y: 1 } };
  var DIR_NAMES = ['left', 'right', 'up', 'down'];
  var OPPOSITE = { left: 'right', right: 'left', up: 'down', down: 'up' };

  function State(spec) {
    spec = spec || {};
    this.cols = spec.cols || C.COLS;
    this.rows = spec.rows || C.ROWS;
    this.cells = new Array(this.cols * this.rows).fill(null);
    this.nextId = 1;
    this.stamp = 0;                // ordine di nascita degli echi
    this.turn = 0;
    this.beat = 0;                 // turni al prossimo battito della macchina
    this.period = spec.period || C.PERIOD;
    this.score = 0;
    this.combo = 0;
    this.best = 0;                 // combo migliore della partita
    this.level = spec.level || 1;
    this.par = spec.par || 0;
    this.goal = spec.goal || 0;    // combo che vale la terza stella
    this.moves = spec.moves || 0;
    this.used = 0;
    this.rewrites = spec.rewrites === undefined ? C.REWRITES : spec.rewrites;
    this.won = false;
    this.lost = false;
    var self = this;
    (spec.cells || []).forEach(function (d) { self.put(d.x, d.y, make(d, self)); });
  }

  function make(d, st) {
    var t = d.t || 'o';
    if (t === 'w') return { kind: 'wall' };
    if (t === 'g') return { kind: 'gem', c: d.c || 0, hits: d.hits || 1 };
    if (t === 'x') return { kind: 'gem', c: d.c || 0, hits: d.hits || 1, bomb: true };
    return { kind: 'orb', c: d.c || 0, id: st.nextId++, fast: !!d.fast, echo: null };
  }

  var P = State.prototype;

  // -------------------------------------------------------------- accesso
  P.idx = function (x, y) { return y * this.cols + x; };
  P.inside = function (x, y) { return x >= 0 && y >= 0 && x < this.cols && y < this.rows; };
  P.at = function (x, y) { return this.inside(x, y) ? this.cells[this.idx(x, y)] : undefined; };
  P.put = function (x, y, v) { if (this.inside(x, y)) this.cells[this.idx(x, y)] = v; };
  P.each = function (fn) {
    for (var y = 0; y < this.rows; y++)
      for (var x = 0; x < this.cols; x++) fn(this.cells[this.idx(x, y)], x, y);
  };
  P.find = function (id) {
    for (var i = 0; i < this.cells.length; i++) {
      var c = this.cells[i];
      if (c && c.id === id) return { cell: c, x: i % this.cols, y: (i / this.cols) | 0 };
    }
    return null;
  };

  /* Quante gemme restano. Vincere significa portarla a zero. Le sfere non si
     contano: non spariscono mai, sono gli attrezzi. */
  P.left = function () {
    var n = 0;
    this.each(function (c) { if (c && c.kind === 'gem') n += c.hits; });
    return n;
  };

  /* Quante gemme si VEDONO. Diverso da left(), che somma i colpi ancora da
     dare: una gemma dura ne vale due. Il risolutore vuole i colpi (misura il
     lavoro che resta), il giocatore vuole gli oggetti (conta quello che vede
     sullo schermo). Mostrare i colpi faceva apparire sette gemme come nove. */
  P.gemsLeft = function () {
    var n = 0;
    this.each(function (c) { if (c && c.kind === 'gem') n++; });
    return n;
  };

  P.orbs = function () {
    var out = [];
    this.each(function (c, x, y) { if (c && c.kind === 'orb') out.push({ cell: c, x: x, y: y }); });
    return out;
  };

  /* Quante sfere sono ARMATE: hanno un eco che punta dritto su una gemma del
     loro colore, quindi al prossimo battito la romperanno. E il numero che dice
     quanto e carica la macchina, e serve al generatore per cercare le
     sincronizzazioni invece di rompere le gemme una alla volta appena puo. */
  P.armed = function () {
    var n = 0, self = this;
    this.each(function (c, x, y) {
      if (!c || c.kind !== 'orb' || !c.echo) return;
      if (self.probe(x, y, c.echo.dir).result === 'break') n++;
    });
    return n;
  };

  P.echoes = function () {
    var out = [];
    this.each(function (c, x, y) {
      if (c && c.kind === 'orb' && c.echo) out.push({ cell: c, x: x, y: y, echo: c.echo });
    });
    out.sort(function (a, b) { return a.echo.stamp - b.echo.stamp; });
    return out;
  };

  // ------------------------------------------------------------ collisione
  /* Cosa succede se la sfera in (x,y) va in quella direzione. Non modifica
     niente: serve al gioco e serve all interfaccia, che deve poter mostrare in
     anticipo dove finira ogni eco — vedere il futuro E il gioco. */
  P.probe = function (x, y, dir) {
    var d = DIRS[dir], nx = x + d.x, ny = y + d.y;
    var me = this.at(x, y);
    if (!me || me.kind !== 'orb') return { result: 'none' };
    if (!this.inside(nx, ny)) return { result: 'bounce', to: null };
    var t = this.at(nx, ny);
    if (!t) return { result: 'move', to: { x: nx, y: ny } };
    if (t.kind === 'gem' && t.c === me.c) return { result: 'break', to: { x: nx, y: ny } };
    return { result: 'bounce', to: { x: nx, y: ny } };   // muro, altra sfera, gemma altrui
  };

  /* Esegue uno spostamento. `by` distingue la mossa del giocatore dall eco: il
     rimbalzo cambia la direzione dell eco, quindi vale solo per gli echi. */
  P.step = function (x, y, dir, by) {
    var pr = this.probe(x, y, dir);
    var ph = { by: by, dir: dir, from: { x: x, y: y }, to: pr.to || null,
               result: pr.result, broken: [], cracked: [] };
    var me = this.at(x, y);
    if (!me || me.kind !== 'orb') { ph.result = 'none'; return ph; }
    ph.id = me.id;
    ph.c = me.c;

    if (pr.result === 'move') {
      this.put(x, y, null);
      this.put(pr.to.x, pr.to.y, me);
      return ph;
    }

    if (pr.result === 'break') {
      var gem = this.at(pr.to.x, pr.to.y);
      gem.hits--;
      if (gem.hits > 0) {
        ph.result = 'crack';
        ph.cracked.push({ x: pr.to.x, y: pr.to.y, hits: gem.hits });
        return ph;                                  // la sfera resta dov e
      }
      this.shatter(pr.to.x, pr.to.y, ph);
      // La sfera entra nella casella liberata: si legge come "se l e mangiata".
      if (!this.at(pr.to.x, pr.to.y)) {
        this.put(x, y, null);
        this.put(pr.to.x, pr.to.y, me);
      }
      return ph;
    }

    /* Rimbalzo: la sfera resta ferma e il suo eco si inverte. E la ragione per
       cui la macchina non si spegne mai — sbattere non e una fine, e un giro
       di boa. */
    if (by === 'echo' && me.echo) {
      me.echo.dir = OPPOSITE[dir];
      ph.bounced = OPPOSITE[dir];
    }
    return ph;
  };

  /* Rompe una gemma. Le gemme-bomba portano via anche le quattro vicine, di
     qualunque colore, e una bomba fra quelle esplode a sua volta: e da qui che
     nascono le combo lunghe. */
  P.shatter = function (x, y, ph, depth) {
    var g = this.at(x, y);
    if (!g || g.kind !== 'gem') return;
    this.put(x, y, null);
    ph.broken.push({ x: x, y: y, c: g.c, bomb: !!g.bomb });
    if (!g.bomb || (depth || 0) > 12) return;
    for (var i = 0; i < DIR_NAMES.length; i++) {
      var d = DIRS[DIR_NAMES[i]];
      var n = this.at(x + d.x, y + d.y);
      if (n && n.kind === 'gem') { n.hits = 0; this.shatter(x + d.x, y + d.y, ph, (depth || 0) + 1); }
    }
  };

  // ------------------------------------------------------------------ turno
  /* Mosse legali: solo quelle che fanno davvero qualcosa. Sbattere contro un
     muro non e una mossa, e uno spreco, e il gioco non deve permetterlo. */
  P.legal = function () {
    var out = [], self = this;
    this.each(function (c, x, y) {
      if (!c || c.kind !== 'orb') return;
      for (var i = 0; i < DIR_NAMES.length; i++) {
        var r = self.probe(x, y, DIR_NAMES[i]).result;
        if (r === 'move' || r === 'break') out.push({ id: c.id, dir: DIR_NAMES[i] });
      }
    });
    return out;
  };

  /* Una mossa: sposta una sfera e le da una direzione, poi lascia scattare gli
     echi maturi, poi tira le somme. `id` nullo significa "passo": non muovo
     niente e lascio lavorare la macchina. */
  P.play = function (id, dir) {
    if (this.won || this.lost) return { ok: false, why: 'over' };
    var ev = { ok: true, turn: ++this.turn, phases: [], broken: 0, gained: 0,
               combo: 0, pass: id == null };

    if (id != null) {
      var f = this.find(id);
      if (!f) return { ok: false, why: 'gone' };
      var pr = this.probe(f.x, f.y, dir).result;
      if (pr !== 'move' && pr !== 'break') return { ok: false, why: 'blocked' };
      var ph = this.step(f.x, f.y, dir, 'you');
      ev.phases.push(ph);
      /* L eco nasce sempre: la sfera non puo morire, quindi ogni mossa lascia
         un operaio in moto. Muovere di nuovo la stessa sfera RIPUNTA il suo
         eco invece di crearne un secondo — e cosi che si guida la macchina. */
      var me = this.find(id);
      if (me && !this.noEcho) {
        me.cell.echo = { dir: dir, stamp: me.cell.echo ? me.cell.echo.stamp : ++this.stamp };
        ph.echoBorn = { id: id, dir: dir };
      }
    }

    /* Il battito. Non e un dettaglio di attuazione: e il ritmo del gioco.
       Due turni per preparare, al terzo tutto si muove insieme. */
    this.beat++;
    ev.beat = false;
    if (this.beat >= this.period) { this.beat = 0; ev.beat = true; this.fireEchoes(ev); }
    ev.toBeat = this.period - this.beat;

    for (var i = 0; i < ev.phases.length; i++) ev.broken += ev.phases[i].broken.length;
    ev.combo = ev.broken;
    var mul = C.COMBO_MUL[Math.min(ev.combo, C.COMBO_MUL.length - 1)];
    var byEcho = ev.phases.some(function (p) { return p.by === 'echo' && p.broken.length; });
    ev.gained = (ev.broken * (C.PT_POP + (byEcho ? C.PT_ECHO : 0)) * mul) | 0;
    this.score += ev.gained;
    this.best = Math.max(this.best, ev.combo);
    this.combo = ev.combo;

    this.used++;
    this.moves--;
    ev.movesLeft = this.moves;
    ev.cleared = this.left() === 0;
    if (ev.cleared) this.won = true;
    else if (this.moves <= 0) this.lost = true;
    ev.won = this.won; ev.lost = this.lost;
    return ev;
  };

  /* Gli echi maturi scattano in ordine di nascita: il piu vecchio per primo.
     L ordine deve essere fisso e visibile, altrimenti non si puo pianificare
     una sequenza — che e esattamente il gioco. */
  P.fireEchoes = function (ev) {
    var list = this.echoes();
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      var here = this.find(e.cell.id);
      if (!here) continue;
      // Le sfere rapide fanno due caselle per battito: sono marcate e si vede.
      var n = e.cell.fast ? 2 : 1;
      for (var k = 0; k < n; k++) {
        var now = this.find(e.cell.id);
        if (!now) break;
        var ph = this.step(now.x, now.y, e.cell.echo.dir, 'echo');
        ph.echoId = e.cell.id;
        ev.phases.push(ph);
        if (ph.result === 'bounce') break;         // rimbalzato: il resto del passo si perde
      }
    }
  };

  /* REWRITE: cancella un eco gia creato, senza spendere una mossa. E la
     risposta alla frustrazione di "se solo potessi tornare indietro", ed e
     limitato apposta: se fosse gratis, non ci sarebbe piu un passato da temere. */
  P.rewrite = function (id) {
    if (this.rewrites <= 0) return false;
    var f = this.find(id);
    if (!f || !f.cell.echo) return false;
    f.cell.echo = null;
    this.rewrites--;
    return true;
  };

  /* Dove sara questa sfera fra `n` turni, se nessuno la disturba. Serve
     all interfaccia per disegnare il futuro: e l informazione che trasforma il
     gioco da reattivo a strategico. */
  // ------------------------------------------------------- utilita interne
  P.hash = function () {
    var s = '';
    for (var i = 0; i < this.cells.length; i++) {
      var c = this.cells[i];
      if (!c) { s += '.'; continue; }
      if (c.kind === 'wall') s += '#';
      else if (c.kind === 'gem') s += (c.bomb ? 'X' : 'g') + c.c + c.hits;
      else {
        s += 'o' + c.c;
        if (c.echo) s += '>' + c.echo.dir.charAt(0);
      }
      s += ',';
    }
    return s + '@' + this.beat;
  };

  P.clone = function () {
    var s = Object.create(State.prototype);
    s.cols = this.cols; s.rows = this.rows;
    s.cells = this.cells.map(function (c) {
      if (!c) return null;
      var n = {}, k; for (k in c) n[k] = c[k];
      if (c.echo) { n.echo = {}; for (k in c.echo) n.echo[k] = c.echo[k]; }
      return n;
    });
    s.nextId = this.nextId; s.stamp = this.stamp; s.turn = this.turn;
    s.beat = this.beat; s.period = this.period;
    s.score = this.score; s.combo = this.combo; s.best = this.best;
    s.level = this.level; s.par = this.par; s.goal = this.goal;
    s.moves = this.moves; s.used = this.used;
    s.rewrites = this.rewrites; s.won = this.won; s.lost = this.lost;
    s.noEcho = this.noEcho;
    return s;
  };

  P.toSpec = function () {
    var cells = [];
    this.each(function (c, x, y) {
      if (!c) return;
      var d = { x: x, y: y };
      if (c.kind === 'wall') d.t = 'w';
      else if (c.kind === 'gem') { d.t = c.bomb ? 'x' : 'g'; d.c = c.c; d.hits = c.hits; }
      else { d.t = 'o'; d.c = c.c; if (c.fast) d.fast = true; }
      cells.push(d);
    });
    return { cols: this.cols, rows: this.rows, cells: cells,
             moves: this.moves, par: this.par, goal: this.goal, level: this.level };
  };

  return { State: State, DIRS: DIRS, DIR_NAMES: DIR_NAMES, OPPOSITE: OPPOSITE };
})();
