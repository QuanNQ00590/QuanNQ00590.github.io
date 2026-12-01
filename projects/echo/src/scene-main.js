/* Scena unica: menu, partita, animazioni, fine livello.
   Tutto disegnato a runtime: nessuna immagine, nessun font esterno.

   LA COSA PIU IMPORTANTE CHE FA QUESTO FILE non e animare: e MOSTRARE IL
   FUTURO. Ogni sfera con un eco ha davanti a se un fantasma nella casella dove
   finira al prossimo battito, e ogni gemma che sta per essere colpita ha un
   mirino addosso. Senza questo il giocatore reagisce; con questo pianifica —
   ed e l unica differenza fra i due che rende il gioco quello che promette. */
window.EC = window.EC || {};

EC.Main = function () {
  var C = EC.C, E = EC.Engine;
  var T = function (k, p) { return EC.I18n.t(k, p); };
  /* Il carattere sta in C.FONT. La pila di ripiego "Arial Black / Impact" e il
     segnale piu forte di gioco gratuito del web: e quella che usano tutti, e il
     colpo d occhio la riconosce prima ancora di guardare il resto. */

  var Scene = new Phaser.Class({
    Extends: Phaser.Scene,
    initialize: function MainScene() { Phaser.Scene.call(this, { key: 'main' }); },

    // ------------------------------------------------------------------ CREATE
    create: function () {
      this.mode = 'menu';
      this.busy = false;
      this.orbSprites = {};       // id -> container
      this.gemSprites = {};       // "x,y" -> container
      this.sel = null;            // sfera selezionata (tocco senza trascinare)
      this.drag = null;

      this.gBg = this.add.graphics();
      this.gGrid = this.add.graphics().setDepth(4);
      this.layer = this.add.container(0, 0).setDepth(10);   // sfere e gemme
      /* I segni del futuro stanno SOPRA i pezzi. Sotto, il mirino su una gemma
         e la mezzaluna di rimbalzo finivano nascosti dai pezzi stessi: proprio
         le due informazioni che servono per decidere la mossa. I cerchi
         tratteggiati cadono su caselle vuote, quindi non coprono niente. */
      this.gGhost = this.add.graphics().setDepth(12);
      this.gFx = this.add.graphics().setDepth(30);

      this.drawBackdrop();
      this.buildHUD();
      this.bindInput();
      /* Il pannello sovrapposto sta SOPRA il menu, non sotto: le istruzioni si
         aprono dal menu, e con l ordine invertito i tasti del menu restavano
         disegnati sopra il testo. */
      this.menu = this.add.container(0, 0).setDepth(100);
      this.overlay = this.add.container(0, 0).setDepth(120);
      this.showMenu();
    },

    // ------------------------------------------------------------------ SFONDO
    /* Il fondo fa tre cose, e sono le tre che distinguono una schermata
       "disegnata" da un gradiente piatto: la sfumatura notturna, la
       VIGNETTATURA che scurisce i bordi e porta l occhio al centro, e la GRANA,
       cioe il rumore finissimo che toglie l aspetto di vettoriale sterile.
       Costano una volta sola: si disegnano alla creazione e non si toccano piu. */
    drawBackdrop: function () {
      var g = this.gBg; g.clear();
      var r0 = (C.BG_TOP >> 16) & 255, g0 = (C.BG_TOP >> 8) & 255, b0 = C.BG_TOP & 255;
      var r1 = (C.BG_BOT >> 16) & 255, g1 = (C.BG_BOT >> 8) & 255, b1 = C.BG_BOT & 255;
      var i, k;
      for (i = 0; i < 64; i++) {
        k = i / 63;
        g.fillStyle(((r0 + (r1 - r0) * k) | 0) << 16 | ((g0 + (g1 - g0) * k) | 0) << 8 |
                    ((b0 + (b1 - b0) * k) | 0), 1);
        g.fillRect(0, k * C.H, C.W, C.H / 64 + 2);
      }

      /* Vignettatura: anelli rettangolari sempre piu tenui verso il centro.
         Lo spessore del tratto deve COMBACIARE col passo, altrimenti gli anelli
         si sovrappongono a strati diversi e agli angoli compaiono bande
         squadrate — si vedevano, ed erano peggio del non averla affatto. */
      var STEP = 11, N = 44;
      for (i = 0; i < N; i++) {
        var t = i / (N - 1);
        g.lineStyle(STEP + 1, 0x000000, 0.030 * (1 - t) * (1 - t));
        g.strokeRect(-STEP / 2 + i * STEP, -STEP / 2 + i * STEP,
                     C.W + STEP - i * STEP * 2, C.H + STEP - i * STEP * 2);
      }

      /* Grana. Deterministica apposta: se cambiasse a ogni avvio si vedrebbe
         "sfarfallare" nei confronti fra schermate e negli screenshot dei test. */
      var seed = 1234567;
      var rnd = function () {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        return seed / 0x7fffffff;
      };
      for (i = 0; i < 1500; i++) {
        var x = rnd() * C.W, y = rnd() * C.H, a = 0.012 + rnd() * 0.030;
        g.fillStyle(rnd() < 0.35 ? 0x000000 : 0xa9c4ff, a);
        g.fillRect(x, y, 1.6, 1.6);
      }
    },

    boardRect: function () {
      var w = C.COLS * C.CELL + (C.COLS - 1) * C.GAP;
      var h = C.ROWS * C.CELL + (C.ROWS - 1) * C.GAP;
      return { x: (C.W - w) / 2, y: C.BOARD_Y, w: w, h: h };
    },
    cellXY: function (cx, cy) {
      var r = this.boardRect();
      return { x: r.x + cx * (C.CELL + C.GAP) + C.CELL / 2,
               y: r.y + cy * (C.CELL + C.GAP) + C.CELL / 2 };
    },
    xyCell: function (px, py) {
      var r = this.boardRect();
      var cx = Math.floor((px - r.x) / (C.CELL + C.GAP));
      var cy = Math.floor((py - r.y) / (C.CELL + C.GAP));
      if (cx < 0 || cy < 0 || cx >= C.COLS || cy >= C.ROWS) return null;
      return { x: cx, y: cy };
    },

    /* Adatta un testo alla larghezza disponibile riducendone la scala.
       L italiano e sistematicamente piu lungo dell inglese: accorciare le
       singole stringhe risolve una schermata e ne rompe un altra, questo vale
       per tutte. Restituisce la scala, che chi anima DEVE usare come punto di
       arrivo: un tween verso 1 annullerebbe l adattamento e il testo uscirebbe
       dallo schermo — errore gia fatto una volta. */
    fit: function (obj, maxW) {
      obj.setScale(1);
      if (obj.width > maxW) obj.setScale(maxW / obj.width);
      return obj.scaleX;
    },

    /* Un solo costruttore di testo per tutta la scena, cosi peso, spaziatura e
       ombra sono coerenti ovunque. Il sesto parametro accetta ancora un numero
       (lo spessore del contorno) per non dover riscrivere ogni chiamata. */
    txt: function (x, y, s, size, colour, opt) {
      if (typeof opt === 'number') opt = { stroke: opt };
      opt = opt || {};
      var t = this.add.text(x, y, s, {
        fontFamily: C.FONT,
        fontSize: size + 'px',
        fontStyle: String(opt.weight || 800),
        color: colour || '#ffffff',
        align: 'center'
      }).setOrigin(0.5);
      /* La spaziatura fra le lettere e meta dell aspetto "strumento inciso", ma
         va compensata con un margine a destra: Phaser dimensiona la texture del
         testo senza contare lo spazio aggiunto DOPO l ultimo carattere, e senza
         margine l ultima lettera viene tagliata a meta ("COPIA RISULTATC"). */
      if (opt.track) {
        try {
          t.setLetterSpacing(opt.track);
          // Simmetrico, non solo a destra: con l origine al centro un margine
          // asimmetrico sposta visivamente il testo di meta del margine.
          var pad = Math.ceil(opt.track) + 2;
          t.setPadding(pad, 0, pad, 0);
        } catch (e) {}
      }
      if (opt.stroke) t.setStroke('#04060e', opt.stroke);
      if (opt.shadow !== false) t.setShadow(0, 3, 'rgba(4,6,14,0.75)', 7, false, true);
      return t;
    },

    // --------------------------------------------------------------------- HUD
    buildHUD: function () {
      var s = this;
      this.hud = this.add.container(0, 0).setDepth(50);

      this.btnMenu = this.txt(74, 40, '‹ ' + T('menu'), 26, '#ffffff').setAlpha(0.55)
        .setDepth(70).setInteractive({ useHandCursor: true });
      this.btnMenu.on('pointerover', function () { s.btnMenu.setAlpha(1); });
      this.btnMenu.on('pointerout', function () { s.btnMenu.setAlpha(0.55); });
      this.btnMenu.on('pointerup', function (p, x, y, e) {
        if (e) e.stopPropagation();
        EC.Audio.ui(); s.leaveLevel(); s.showMenu();
      });

      this.btnMute = this.txt(C.W - 46, 40, '', 28, '#ffffff').setAlpha(0.55)
        .setDepth(70).setInteractive({ useHandCursor: true });
      this.btnMute.on('pointerup', function (p, x, y, e) {
        if (e) e.stopPropagation();
        EC.Audio.toggleMute(); s.refreshMute();
      });
      this.refreshMute();

      this.txtLevel = this.txt(C.W / 2, 100, '', 40, '#f0e2c6',
                               { track: C.TRACK_TITLE, stroke: 0 });

      /* Tre quadranti: gemme a sinistra, scappamento al centro, mosse a destra.
         I numeri grandi e le etichette piccole e spaziate sono il modo in cui
         si leggono gli strumenti veri — la gerarchia la fa la dimensione, non
         il colore. */
      this.txtGemsN = this.txt(132, 200, '0', 44, '#ffffff');
      this.txtGemsL = this.txt(132, 240, T('gems'), 15, '#7d8aa8',
                               { weight: 500, track: C.TRACK_LABEL });
      this.txtMovesN = this.txt(C.W - 132, 200, '0', 44, '#ffffff');
      this.txtMovesL = this.txt(C.W - 132, 240, T('moves'), 15, '#7d8aa8',
                                { weight: 500, track: C.TRACK_LABEL });

      this.gBeat = this.add.graphics().setDepth(51);
      this.txtBeat = this.txt(C.W / 2, 252, '', 16, '#c9ab68',
                              { weight: 500, track: C.TRACK_LABEL });

      // Filetti d ottone che separano i tre quadranti.
      this.gHudRule = this.add.graphics().setDepth(49);
      this.gHudRule.lineStyle(1, C.BRASS.base, 0.28);
      this.gHudRule.lineBetween(238, 176, 238, 250);
      this.gHudRule.lineBetween(C.W - 238, 176, C.W - 238, 250);
      this.gHudRule.lineStyle(1, C.BRASS.base, 0.18);
      this.gHudRule.lineBetween(56, 138, C.W - 56, 138);

      this.hud.add([this.txtLevel, this.txtGemsN, this.txtGemsL,
                    this.txtMovesN, this.txtMovesL, this.gBeat, this.txtBeat,
                    this.gHudRule]);

      // Comandi in basso: aspettare e riscrivere sono azioni, non ripieghi.
      this.btnWait = this.makeButton(C.W / 2 - 174, 1188, 300, 88, T('pass'), 0x1a2036, function () {
        s.doWait();
      });
      this.btnRewrite = this.makeButton(C.W / 2 + 174, 1188, 300, 88, T('rewrite'), 0x392a5c, function () {
        s.toggleRewrite();
      });
      this.hud.add([this.btnWait.box, this.btnRewrite.box]);
    },

    /* Le etichette fisse dell interfaccia vengono scritte una volta sola alla
       creazione della scena. Basta per il gioco vero — la lingua del browser non
       cambia a meta partita — ma NON basta per il collaudo, che attraversa tutte
       e diciotto le lingue: le intestazioni restavano nella lingua di partenza e
       quindi non venivano mai controllate davvero. Ora si riscrivono. */
    refreshLabels: function () {
      this.btnMenu.setText('‹ ' + T('menu'));
      this.txtGemsL.setText(T('gems'));
      this.fit(this.txtGemsL, 240);
      this.txtMovesL.setText(T('moves'));
      this.fit(this.txtMovesL, 240);
      this.btnWait.setLabel(T('pass'));
    },

    refreshMute: function () {
      this.btnMute.setText(EC.Audio.isMuted() ? '♪̸' : '♪');
    },

    makeButton: function (cx, cy, w, h, label, colour, onTap) {
      var s = this;
      /* Lastra con bordo d ottone inciso. Niente riflesso bianco in alto:
         quel gradiente chiaro e il linguaggio dei giochi mobile del 2012 ed era
         uno dei segnali piu forti di "gioco gratuito". Qui il volume lo danno
         un filo di luce sul bordo superiore e un ombra su quello inferiore —
         la stessa sorgente di luce del resto della scena. */
      var box = this.add.container(cx, cy).setDepth(60);
      var g = this.add.graphics();
      var R = 14, hw = w / 2, hh = h / 2;
      g.fillStyle(0x000000, 0.5); g.fillRoundedRect(-hw, -hh + 7, w, h, R);
      g.fillStyle(colour, 1); g.fillRoundedRect(-hw, -hh, w, h, R);
      // Fondo: appena piu scuro in basso, per dare peso alla lastra.
      g.fillStyle(0x000000, 0.16);
      g.fillRoundedRect(-hw, -hh + h * 0.55, w, h * 0.45, R);
      g.lineStyle(2.5, C.BRASS.deep, 0.95); g.strokeRoundedRect(-hw, -hh, w, h, R);
      g.lineStyle(1.4, C.BRASS.light, 0.55);
      g.strokeRoundedRect(-hw + 4, -hh + 4, w - 8, h - 8, R - 3);
      g.lineStyle(1.6, C.BRASS.pale, 0.42);
      g.lineBetween(-hw + R, -hh + 4.5, hw - R, -hh + 4.5);

      /* Il corpo del testo scala col tasto. Con una misura fissa, un tasto
         stretto con un etichetta lunga finiva rimpicciolito al 67% accanto a
         uno al 100%: il testo ci stava, ma due tasti gemelli con scritte di
         dimensione diversa e uno dei segnali piu forti di interfaccia
         improvvisata. */
      var fs = w < 300 ? 23 : 26;
      var t = this.txt(0, 1, label, fs, '#f6ecd8', { track: C.TRACK_LABEL });
      this.fit(t, w - 34);
      box.add([g, t]);
      box.setSize(w, h).setInteractive({ useHandCursor: true });
      // Il tasto si ABBASSA quando lo si punta, non si gonfia: e una lastra.
      box.on('pointerover', function () { box.y = cy + 2; t.setColor('#fff8e8'); });
      box.on('pointerout', function () { box.y = cy; t.setColor('#f6ecd8'); });
      box.on('pointerup', function (p, x, y, e) {
        if (e) e.stopPropagation();
        if (box.disabled) return;
        EC.Audio.ui(); onTap();
      });
      var api = { box: box, g: g, label: t, w: w, h: h,
        setLabel: function (v) { api.label.setText(v); s.fit(api.label, w - 34); },
        enable: function (v) { box.disabled = !v; box.setAlpha(v ? 1 : 0.4); } };
      return api;
    },

    /* Medaglione d ottone al posto dell emoji stella. Le emoji cambiano forma
       su ogni sistema operativo — su Windows, su Mac e su Android sono tre
       disegni diversi — e sono sempre il dettaglio piu economico dello schermo.
       Qui la stella e incisa in un disco, come su una medaglia. */
    makeStar: function (x, y, on, r) {
      r = r || 34;
      var box = this.add.container(x, y);
      var g = this.add.graphics();
      var i, a, pts = [];
      for (i = 0; i < 10; i++) {
        a = -Math.PI / 2 + i * Math.PI / 5;
        var rr = (i % 2 ? r * 0.42 : r * 0.86);
        pts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr });
      }
      // Disco
      g.fillStyle(0x000000, 0.45); g.fillCircle(0, 3, r);
      g.fillStyle(on ? C.BRASS.deep : 0x141a2c, 1); g.fillCircle(0, 0, r);
      g.lineStyle(2.5, on ? C.BRASS.base : 0x242c46, 1); g.strokeCircle(0, 0, r);
      g.lineStyle(1.2, on ? C.BRASS.pale : 0x2e3757, on ? 0.7 : 1);
      g.strokeCircle(0, 0, r - 5);
      // Stella incisa
      if (on) {
        g.fillStyle(C.BRASS.light, 1); g.fillPoints(pts, true);
        g.fillStyle(C.BRASS.pale, 0.75);
        g.fillPoints(pts.map(function (q) { return { x: q.x * 0.62, y: q.y * 0.62 - 2 }; }), true);
        g.lineStyle(1.5, C.BRASS.deep, 0.8); g.strokePoints(pts, true);
      } else {
        g.lineStyle(2, 0x333d5e, 1); g.strokePoints(pts, true);
      }
      box.add(g);
      return box;
    },

    /* Disco d ottone liscio, per le pastiglie numerate. Riusare il medaglione a
       stella con dentro una cifra dava un ibrido senza senso: la stella e un
       premio, il numero e un indice, e non devono avere la stessa forma. */
    makeDisc: function (x, y, r) {
      var g = this.add.graphics().setPosition(x, y);
      g.fillStyle(0x000000, 0.45); g.fillCircle(0, 2.5, r);
      g.fillStyle(0x161c30, 1); g.fillCircle(0, 0, r);
      g.lineStyle(2, C.BRASS.base, 0.85); g.strokeCircle(0, 0, r);
      g.lineStyle(1, C.BRASS.pale, 0.35); g.strokeCircle(0, 0, r - 3.5);
      return g;
    },

    // Spunta e croce disegnate: stessa ragione delle stelle.
    makeMark: function (x, y, on) {
      var g = this.add.graphics().setPosition(x, y);
      if (on) {
        g.lineStyle(7, 0x000000, 0.45);
        g.lineBetween(-11, 2, -3, 10); g.lineBetween(-3, 10, 12, -8);
        g.lineStyle(4.5, 0x7fd8a4, 1);
        g.lineBetween(-11, 0, -3, 8); g.lineBetween(-3, 8, 12, -10);
      } else {
        g.lineStyle(6, 0x000000, 0.4);
        g.lineBetween(-9, -7, 9, 11); g.lineBetween(9, -7, -9, 11);
        g.lineStyle(4, 0x5d6788, 1);
        g.lineBetween(-9, -9, 9, 9); g.lineBetween(9, -9, -9, 9);
      }
      return g;
    },

    // ------------------------------------------------------------------ LIVELLO
    startLevel: function (n, daily) {
      this.leaveLevel();
      var st = daily ? EC.Levels.daily() : EC.Levels.get(n);
      if (!st) { this.showMenu(); return; }
      this.st = st;
      this.isDaily = !!daily;
      this.levelNo = daily ? st.level : n;
      this.mode = 'play';
      this.rewriting = false;
      this.hud.setVisible(true);
      this.btnMenu.setVisible(true);
      this.btnMute.setVisible(true);
      this.btnWait.box.setVisible(true);
      this.btnRewrite.box.setVisible(true);
      this.overlay.removeAll(true);
      this.menu.removeAll(true);
      this.drawGrid();
      this.rebuild();
      this.refreshLabels();
      this.refreshHUD();
      EC.Portal.gameplayStart();
      if (this.levelNo <= 1 && !daily) this.showHow();
    },

    leaveLevel: function () {
      // Gli appuntamenti in sospeso appartengono al livello che si sta
      // lasciando: eseguirli dopo significherebbe agire su una partita finita.
      this.time.removeAllEvents();
      this.clearSprites();
      this.gGrid.clear(); this.gGhost.clear(); this.gFx.clear(); this.gBeat.clear();
      this.st = null;
      this.sel = null; this.drag = null; this.busy = false;
      EC.Portal.gameplayStop();
    },

    clearSprites: function () {
      var k;
      for (k in this.orbSprites) this.orbSprites[k].destroy();
      for (k in this.gemSprites) this.gemSprites[k].destroy();
      this.orbSprites = {}; this.gemSprites = {};
    },

    /* La piastra dello strumento: acciaio brunito, cornice d ottone, rivetti
       agli angoli, caselle INCASSATE. La versione precedente era un rettangolo
       arrotondato con dentro dei quadrati appena piu chiari — leggibile ma
       senza materia, ed era uno dei motivi per cui l insieme sapeva di gioco
       gratuito. Qui ogni casella ha un ombra in alto e una luce in basso: e
       cio che la fa leggere come un incavo invece che come una macchia. */
    drawGrid: function () {
      var g = this.gGrid; g.clear();
      var r = this.boardRect(), pad = 22, R = 26;
      var x0 = r.x - pad, y0 = r.y - pad, w = r.w + pad * 2, h = r.h + pad * 2;
      var i, x, y, p;

      /* Alone caldo dietro la piastra: la stacca dal fondo senza un bordo netto.
         Va tenuto BASSO e STRETTO — a quattordici strati diventava una foschia
         verdastra sopra la griglia e sembrava sporco, non luce. */
      for (i = 9; i > 0; i--) {
        g.fillStyle(C.BRASS.base, 0.008);
        g.fillRoundedRect(x0 - i * 3.5, y0 - i * 3.5, w + i * 7, h + i * 7, R + i * 3);
      }

      g.fillStyle(0x000000, 0.5);
      g.fillRoundedRect(x0, y0 + 9, w, h, R);
      g.fillStyle(C.PLATE.edge, 1);
      g.fillRoundedRect(x0, y0, w, h, R);
      g.fillStyle(C.PLATE.face, 1);
      g.fillRoundedRect(x0 + 4, y0 + 4, w - 8, h - 8, R - 3);

      // Cornice: filo d ottone scuro fuori, filo chiaro dentro. Due tratti
      // sottili leggono come metallo; uno spesso legge come contorno disegnato.
      g.lineStyle(3, C.BRASS.deep, 0.95); g.strokeRoundedRect(x0, y0, w, h, R);
      g.lineStyle(1.5, C.BRASS.light, 0.55);
      g.strokeRoundedRect(x0 + 5, y0 + 5, w - 10, h - 10, R - 4);

      // Rivetti: quattro, agli angoli della cornice.
      var rv = [[x0 + 17, y0 + 17], [x0 + w - 17, y0 + 17],
                [x0 + 17, y0 + h - 17], [x0 + w - 17, y0 + h - 17]];
      for (i = 0; i < 4; i++) {
        g.fillStyle(C.BRASS.deep, 1); g.fillCircle(rv[i][0], rv[i][1] + 1, 6);
        g.fillStyle(C.BRASS.base, 1); g.fillCircle(rv[i][0], rv[i][1], 5.4);
        g.fillStyle(C.BRASS.pale, 0.85); g.fillCircle(rv[i][0] - 1.6, rv[i][1] - 1.8, 2);
      }

      // Caselle incassate: fondo scuro, ombra in alto, luce in basso.
      var c2 = C.CELL / 2;
      for (y = 0; y < C.ROWS; y++) {
        for (x = 0; x < C.COLS; x++) {
          p = this.cellXY(x, y);
          g.fillStyle(C.PLATE.recess, 1);
          g.fillRoundedRect(p.x - c2, p.y - c2, C.CELL, C.CELL, 15);
          g.lineStyle(3, 0x000000, 0.42);
          g.beginPath();
          g.arc(p.x, p.y, c2 - 2, Math.PI * 1.08, Math.PI * 1.92, false);
          g.strokePath();
          g.lineStyle(2, C.PLATE.line, 0.75);
          g.beginPath();
          g.arc(p.x, p.y, c2 - 3, Math.PI * 0.08, Math.PI * 0.92, false);
          g.strokePath();
        }
      }

      // Righello inciso sulla cornice: quattro tacche per lato, appena visibili.
      g.lineStyle(1, C.BRASS.light, 0.20);
      for (i = 1; i < C.COLS; i++) {
        x = r.x + i * (C.CELL + C.GAP) - C.GAP / 2;
        g.lineBetween(x, y0 + 9, x, y0 + 17);
        g.lineBetween(x, y0 + h - 17, x, y0 + h - 9);
      }
      for (i = 1; i < C.ROWS; i++) {
        y = r.y + i * (C.CELL + C.GAP) - C.GAP / 2;
        g.lineBetween(x0 + 9, y, x0 + 17, y);
        g.lineBetween(x0 + w - 17, y, x0 + w - 9, y);
      }
    },

    // ------------------------------------------------------------------ PEZZI
    rebuild: function () {
      this.clearSprites();
      var s = this;
      this.st.each(function (c, x, y) {
        if (!c) return;
        if (c.kind === 'wall') s.makeWall(x, y);
        else if (c.kind === 'gem') s.gemSprites[x + ',' + y] = s.makeGem(c, x, y);
        else s.orbSprites[c.id] = s.makeOrb(c, x, y);
      });
      this.drawGhosts();
    },

    /* Blocco di bronzo imbullonato: fisso, pesante, evidentemente non tuo.
       Deve leggersi come MATERIA — una casella appena piu chiara delle altre
       spariva a schermo, e un ostacolo invisibile in un gioco dove si pianifica
       il percorso e il difetto peggiore possibile. */
    makeWall: function (x, y) {
      var p = this.cellXY(x, y), g = this.add.graphics();
      var h = C.CELL / 2 - 3, i;
      g.fillStyle(0x000000, 0.5); g.fillRoundedRect(-h, -h + 6, h * 2, h * 2, 11);
      g.fillStyle(C.WALL.deep, 1); g.fillRoundedRect(-h, -h, h * 2, h * 2, 11);
      g.fillStyle(C.WALL.face, 1); g.fillRoundedRect(-h + 4, -h + 4, h * 2 - 8, h * 2 - 8, 8);

      /* Zigrinatura diagonale, RITAGLIATA dentro il blocco. Disegnata a occhio,
         le diagonali proseguivano sulla piastra: il muro sembrava graffiare il
         tavolo. Ogni riga e la retta x + y = k, e la si taglia sul quadrato
         risolvendo l intervallo di x — niente maschere, niente costo. */
      var a = h - 7;
      for (var k = -2 * a; k <= 2 * a; k += 17) {
        var xa = Math.max(-a, k - a), xb = Math.min(a, k + a);
        if (xb - xa < 2) continue;
        g.lineStyle(3, C.WALL.deep, 0.7);
        g.lineBetween(xa, k - xa, xb, k - xb);
        /* Il filo di luce va spostato in PERPENDICOLARE alla riga, non lungo di
           essa: la direzione della riga e (1,-1), quindi la normale e (1,1) e
           basta spostare k. Sommando (2,-2) si scorreva sulla stessa retta e la
           luce spariva sotto l ombra. */
        var k2 = k + 3, xc = Math.max(-a, k2 - a), xd = Math.min(a, k2 + a);
        if (xd - xc > 2) {
          g.lineStyle(1.2, C.WALL.light, 0.22);
          g.lineBetween(xc, k2 - xc, xd, k2 - xd);
        }
      }
      // Smusso: luce in alto a sinistra, ombra in basso a destra.
      g.lineStyle(2, C.WALL.light, 0.55);
      g.beginPath(); g.moveTo(-h + 4, h - 8); g.lineTo(-h + 4, -h + 4); g.lineTo(h - 8, -h + 4);
      g.strokePath();
      g.lineStyle(2, 0x000000, 0.45);
      g.beginPath(); g.moveTo(h - 4, -h + 8); g.lineTo(h - 4, h - 4); g.lineTo(-h + 8, h - 4);
      g.strokePath();

      // Quattro bulloni.
      var d = h - 15;
      for (i = 0; i < 4; i++) {
        var bx = (i & 1 ? d : -d), by = (i & 2 ? d : -d);
        g.fillStyle(C.WALL.deep, 1); g.fillCircle(bx, by + 1, 5);
        g.fillStyle(C.BRASS.base, 0.85); g.fillCircle(bx, by, 4.2);
        g.lineStyle(1.5, 0x000000, 0.5); g.lineBetween(bx - 2.4, by, bx + 2.4, by);
        g.fillStyle(C.BRASS.pale, 0.6); g.fillCircle(bx - 1.3, by - 1.4, 1.3);
      }
      g.x = p.x; g.y = p.y;
      this.layer.add(g);
      this.gemSprites['w' + x + ',' + y] = g;
      return g;
    },

    /* Gemma: rombo sfaccettato. Forma diversa dalle sfere apposta — bersaglio e
       attrezzo non devono somigliarsi nemmeno con la coda dell occhio. */
    makeGem: function (cell, x, y) {
      var p = this.cellXY(x, y);
      var box = this.add.container(p.x, p.y);
      var g = this.add.graphics();
      this.paintGem(g, cell);
      box.add(g);
      box.gfx = g; box.cell = cell;
      this.layer.add(box);
      return box;
    },

    /* Cristallo sfaccettato con castone d ottone.

       Il rombo piatto di prima era leggibile ma inerte. Un vero taglio a gemma
       si legge perche le FACCETTE hanno luminosita diverse fra loro: tavola
       chiara in alto, padiglione scuro in basso, e i due fianchi a meta strada.
       Sono sei poligoni, non una texture, e costano quanto il rombo di prima. */
    paintGem: function (g, cell) {
      g.clear();
      var col = C.ORB[cell.c % C.ORB.length], r = 37, i;
      var T = -r, B = r, S = r * 0.98, m = r * 0.30;      // vertici del taglio

      g.fillStyle(0x000000, 0.42);
      g.fillEllipse(1, r * 0.78, r * 1.5, r * 0.55);

      // Castone: quattro griffe d ottone agli angoli del taglio.
      g.lineStyle(4, C.BRASS.deep, 0.9);
      g.strokePoints([{ x: 0, y: T }, { x: S, y: 0 }, { x: 0, y: B }, { x: -S, y: 0 }], true);

      // Padiglione (la parte bassa, in ombra) e corpo.
      g.fillStyle(col.ink, 1);
      g.fillPoints([{ x: 0, y: T }, { x: S, y: 0 }, { x: 0, y: B }, { x: -S, y: 0 }], true);
      g.fillStyle(col.dark, 1);
      g.fillPoints([{ x: -S * 0.9, y: 0 }, { x: 0, y: -m }, { x: S * 0.9, y: 0 },
                    { x: 0, y: B * 0.94 }], true);
      // Tavola: il piano superiore, il piu chiaro.
      g.fillStyle(col.fill, 1);
      g.fillPoints([{ x: 0, y: T * 0.96 }, { x: S * 0.66, y: -m * 0.15 },
                    { x: 0, y: m * 0.85 }, { x: -S * 0.66, y: -m * 0.15 }], true);
      g.fillStyle(col.glow, 0.95);
      g.fillPoints([{ x: 0, y: T * 0.96 }, { x: -S * 0.66, y: -m * 0.15 },
                    { x: -S * 0.12, y: m * 0.1 }], true);
      g.fillStyle(0xffffff, 0.62);
      g.fillPoints([{ x: -S * 0.06, y: T * 0.88 }, { x: -S * 0.46, y: -m * 0.20 },
                    { x: -S * 0.16, y: -m * 0.05 }], true);
      // Scintilla sul fianco destro: un solo tratto, ma cambia tutto.
      g.lineStyle(2.5, 0xffffff, 0.5);
      g.lineBetween(S * 0.55, -m * 0.18, S * 0.84, 0);
      g.lineStyle(2, col.glow, 0.95);
      g.strokePoints([{ x: 0, y: T }, { x: S, y: 0 }, { x: 0, y: B }, { x: -S, y: 0 }], true);

      if (cell.bomb) {
        // Gemma instabile: anello inciso e raggi. Deve dire "questa esplode".
        g.lineStyle(3.5, C.BRASS.pale, 0.95); g.strokeCircle(0, 0, r * 0.40);
        for (i = 0; i < 8; i++) {
          var a = i * Math.PI / 4 + Math.PI / 8;
          g.lineStyle(2.5, C.BRASS.light, 0.9);
          g.lineBetween(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48,
                        Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68);
        }
        g.fillStyle(C.BRASS.pale, 0.95); g.fillCircle(0, 0, 4);
      } else if (cell.hits > 1) {
        // Gemma dura: due colpi. Una fenditura netta lo dice senza scritte.
        g.lineStyle(4.5, 0x000000, 0.45);
        g.lineBetween(-r * 0.34, -r * 0.30, r * 0.06, r * 0.10);
        g.lineBetween(r * 0.06, r * 0.10, -r * 0.10, r * 0.60);
        g.lineStyle(2, 0xffffff, 0.75);
        g.lineBetween(-r * 0.32, -r * 0.30, r * 0.08, r * 0.10);
        g.lineBetween(r * 0.08, r * 0.10, -r * 0.08, r * 0.60);
      }
    },

    /* Sfera: cerchio pieno con luce in alto a sinistra, piu la freccia dell eco.
       La freccia e dentro la sfera, non accanto: e una proprieta della sfera,
       non un segnalino che le sta vicino. */
    makeOrb: function (cell, x, y) {
      var p = this.cellXY(x, y);
      var box = this.add.container(p.x, p.y);
      var g = this.add.graphics();
      var arrow = this.add.graphics();
      box.add([g, arrow]);
      box.gfx = g; box.arrow = arrow; box.cell = cell;
      this.paintOrb(g, cell);
      this.paintArrow(arrow, cell);
      this.layer.add(box);
      return box;
    },

    /* Sfera di vetro colorato dentro una montatura d ottone.

       Le due cose che la fanno leggere come un OGGETTO e non come un cerchio
       colorato sono la luce coerente (sorgente in alto a sinistra, sempre, in
       tutta la scena) e il RIFLESSO DI RIMBALZO in basso a destra: e quello,
       piu della luce diretta, che il cervello legge come volume. */
    paintOrb: function (g, cell) {
      g.clear();
      var col = C.ORB[cell.c % C.ORB.length], r = 40;

      g.fillStyle(0x000000, 0.45); g.fillEllipse(1, 9, r * 1.85, r * 1.5);

      // Montatura: anello d ottone con la parte bassa in ombra.
      g.lineStyle(5, C.BRASS.deep, 1); g.strokeCircle(0, 1, r + 1);
      g.lineStyle(3, C.BRASS.base, 1); g.strokeCircle(0, 0, r + 1);
      g.lineStyle(1.5, C.BRASS.pale, 0.8);
      g.beginPath(); g.arc(0, 0, r + 1, Math.PI * 1.05, Math.PI * 1.85, false); g.strokePath();

      // Vetro: bordo profondo, corpo, cuore illuminato.
      g.fillStyle(col.ink, 1); g.fillCircle(0, 0, r - 1);
      g.fillStyle(col.dark, 1); g.fillCircle(0, 0, r - 3);
      g.fillStyle(col.fill, 1); g.fillCircle(-r * 0.06, -r * 0.10, r - 7);
      g.fillStyle(col.glow, 0.55); g.fillCircle(-r * 0.26, -r * 0.30, r * 0.42);

      // Luce diretta in alto a sinistra.
      g.fillStyle(0xffffff, 0.85); g.fillEllipse(-r * 0.32, -r * 0.40, r * 0.42, r * 0.30);
      g.fillStyle(0xffffff, 0.35); g.fillEllipse(-r * 0.20, -r * 0.26, r * 0.72, r * 0.50);
      // Rimbalzo in basso a destra: e questo che da il volume.
      g.lineStyle(3.5, col.glow, 0.55);
      g.beginPath(); g.arc(0, 0, r - 8, Math.PI * 0.12, Math.PI * 0.62, false); g.strokePath();

      if (cell.fast) {
        // Sfera rapida: due caselle per battito. Doppio anello inciso.
        g.lineStyle(2.5, C.BRASS.pale, 0.9); g.strokeCircle(0, 0, r - 11);
        g.lineStyle(1.5, C.BRASS.light, 0.55); g.strokeCircle(0, 0, r - 16);
      }
    },

    /* La freccia dell eco e INCISA nella sfera: solco scuro sotto, filo d ottone
       chiaro sopra. Una freccia bianca piatta sembrerebbe un adesivo appiccicato
       addosso; incisa appartiene all oggetto, che e la differenza fra un segno
       di interfaccia e una proprieta della cosa. */
    paintArrow: function (g, cell) {
      g.clear();
      if (!cell.echo) return;
      var d = E.DIRS[cell.echo.dir], L = 19;
      var ax = d.x * L, ay = d.y * L;
      var x1 = -ax * 0.55, y1 = -ay * 0.55, x2 = ax * 0.62, y2 = ay * 0.62;

      g.lineStyle(7, 0x000000, 0.45); g.lineBetween(x1, y1 + 1.5, x2, y2 + 1.5);
      g.lineStyle(4.5, C.BRASS.pale, 0.98); g.lineBetween(x1, y1, x2, y2);

      var px = ax * 0.92, py = ay * 0.92, s = 11;
      var ax1 = px - d.x * s + d.y * s * 0.78, ay1 = py - d.y * s + d.x * s * 0.78;
      var ax2 = px - d.x * s - d.y * s * 0.78, ay2 = py - d.y * s - d.x * s * 0.78;
      g.fillStyle(0x000000, 0.45);
      g.fillTriangle(px, py + 1.5, ax1, ay1 + 1.5, ax2, ay2 + 1.5);
      g.fillStyle(C.BRASS.pale, 0.98);
      g.fillTriangle(px, py, ax1, ay1, ax2, ay2);
    },

    /* IL FUTURO. Per ogni sfera con un eco: fantasma nella casella dove finira
       al prossimo battito, oppure mirino sulla gemma che rompera, oppure
       freccia invertita se rimbalzera. Questo disegno e il gioco. */
    drawGhosts: function () {
      var g = this.gGhost; g.clear();
      if (!this.st || this.mode !== 'play') return;
      var s = this, st = this.st;

      /* Anello tratteggiato invece di un disco pieno: un fantasma pieno si
         legge come UN ALTRA SFERA spenta, ed e il contrario di quello che
         deve dire. Vuoto e tratteggiato dice "qui non c e ancora niente". */
      /* Alloggiamento INCISO nella piastra, non anello che le galleggia sopra.
         Solco scuro sotto, filo d ottone chiaro sopra: la stessa coppia di
         tratti che si usa per la freccia sulle sfere e per le tacche del
         righello. Cosi il futuro appartiene allo strumento invece di essere un
         segno di interfaccia appiccicato addosso. */
      function ring(p, colour) {
        var n = 20, i, a0, a1;
        for (i = 0; i < n; i++) {
          if (i % 2) continue;
          a0 = (i / n) * Math.PI * 2; a1 = ((i + 1.1) / n) * Math.PI * 2;
          g.lineStyle(6, 0x000000, 0.45);
          g.beginPath(); g.arc(p.x, p.y + 1.5, 32, a0, a1, false); g.strokePath();
          g.lineStyle(3.5, C.BRASS.light, 0.8);
          g.beginPath(); g.arc(p.x, p.y, 32, a0, a1, false); g.strokePath();
        }
        // Velo appena accennato nella tinta della sfera: dice DI CHI e il posto.
        g.fillStyle(colour, 0.13); g.fillCircle(p.x, p.y, 29);
      }

      /* Il solco dell orbita fra la sfera e il suo futuro: dice "sei tu che ci
         vai". Anche qui inciso — ombra sotto, ottone sopra. */
      function trail(a, b) {
        var dx = b.x - a.x, dy = b.y - a.y, len = Math.sqrt(dx * dx + dy * dy);
        if (len < 1) return;
        var n = Math.max(2, Math.round(len / 13)), i, t0, t1;
        for (i = 1; i < n; i++) {
          if (i % 2) continue;
          t0 = i / n; t1 = Math.min(1, (i + 1) / n);
          g.lineStyle(6, 0x000000, 0.42);
          g.lineBetween(a.x + dx * t0, a.y + dy * t0 + 1.5,
                        a.x + dx * t1, a.y + dy * t1 + 1.5);
          g.lineStyle(3.5, C.BRASS.light, 0.7);
          g.lineBetween(a.x + dx * t0, a.y + dy * t0, a.x + dx * t1, a.y + dy * t1);
        }
      }

      st.each(function (c, x, y) {
        if (!c || c.kind !== 'orb' || !c.echo) return;
        var col = C.ORB[c.c % C.ORB.length];
        var steps = c.fast ? 2 : 1, cx = x, cy = y, dir = c.echo.dir;
        for (var k = 0; k < steps; k++) {
          var pr = st.probe(cx, cy, dir);
          var here = s.cellXY(cx, cy);
          if (pr.result === 'move') {
            var p = s.cellXY(pr.to.x, pr.to.y);
            trail(here, p);
            ring(p, col.glow);
            cx = pr.to.x; cy = pr.to.y;
          } else if (pr.result === 'break') {
            var q = s.cellXY(pr.to.x, pr.to.y);
            trail(here, q);
            /* Mirino a quattro angoli: vuol dire "questa cade al prossimo
               battito". E l informazione che permette di sincronizzare piu
               sfere, cioe di costruire una combo invece di trovarla. */
            for (var i = 0; i < 4; i++) {
              var sx = (i & 1) ? 1 : -1, sy = (i & 2) ? 1 : -1;
              var cx0 = q.x + sx * 47, cy0 = q.y + sy * 47;
              g.lineStyle(7, 0x000000, 0.5);
              g.lineBetween(cx0, cy0 + 1.5, cx0 - sx * 20, cy0 + 1.5);
              g.lineBetween(cx0, cy0 + 1.5, cx0, cy0 - sy * 20 + 1.5);
              g.lineStyle(4.5, C.BRASS.pale, 0.98);
              g.lineBetween(cx0, cy0, cx0 - sx * 20, cy0);
              g.lineBetween(cx0, cy0, cx0, cy0 - sy * 20);
            }
            break;
          } else {
            // Rimbalzo: mezzaluna e freccia nella direzione NUOVA.
            var nd = E.DIRS[E.OPPOSITE[dir]], od = E.DIRS[dir];
            var a0 = Math.atan2(od.y, od.x) - 1.9, a1 = Math.atan2(od.y, od.x) + 1.9;
            g.lineStyle(7, 0x000000, 0.5);
            g.beginPath();
            g.arc(here.x + od.x * 30, here.y + od.y * 30 + 1.5, 17, a0, a1, false);
            g.strokePath();
            g.lineStyle(4.5, C.BRASS.pale, 0.95);
            g.beginPath();
            g.arc(here.x + od.x * 30, here.y + od.y * 30, 17, a0, a1, false);
            g.strokePath();
            g.fillStyle(C.BRASS.pale, 0.95);
            var tipx = here.x + nd.x * 34, tipy = here.y + nd.y * 34, w = 11;
            g.fillTriangle(tipx, tipy,
                           tipx - nd.x * w + nd.y * w * 0.8, tipy - nd.y * w + nd.x * w * 0.8,
                           tipx - nd.x * w - nd.y * w * 0.8, tipy - nd.y * w - nd.x * w * 0.8);
            break;
          }
        }
      });

      if (this.sel) {
        var f = st.find(this.sel);
        if (f) {
          var p2 = this.cellXY(f.x, f.y);
          // Sfera selezionata: ghiera d ottone, non un cerchio bianco.
          g.lineStyle(5, 0x000000, 0.45); g.strokeCircle(p2.x, p2.y + 1.5, 47);
          g.lineStyle(3, C.BRASS.pale, 0.9); g.strokeCircle(p2.x, p2.y, 47);
        }
      }
    },

    refreshHUD: function () {
      var st = this.st;
      if (!st) return;
      this.txtLevel.setText(this.isDaily ? T('dailyTitle') : T('level', { n: this.levelNo }));
      this.fit(this.txtLevel, C.W - 220);
      this.txtGemsN.setText(String(st.gemsLeft()));
      this.txtMovesN.setText(String(Math.max(0, st.moves)));
      this.txtMovesN.setColor(st.moves <= 3 ? '#e8798f' : '#ffffff');

      var to = st.period - st.beat;
      this.txtBeat.setText(T('beatIn', { n: to }));
      var g = this.gBeat; g.clear();
      /* Lo SCAPPAMENTO: arco d ottone con una tacca per turno e una lancetta
         che avanza. Prima erano tre pallini che si accendevano. La differenza
         non e ornamentale — un quadrante con la lancetta dice "questo e un
         meccanismo che sta contando", e il gioco intero e costruito su quel
         conteggio. */
      var cx = C.W / 2, cy = 222, R = 42, i;
      var A0 = Math.PI * 1.16, A1 = Math.PI * 1.84;      // arco superiore

      g.lineStyle(9, 0x000000, 0.4);
      g.beginPath(); g.arc(cx, cy + 1.5, R, A0, A1, false); g.strokePath();
      g.lineStyle(6, C.BRASS.deep, 0.95);
      g.beginPath(); g.arc(cx, cy, R, A0, A1, false); g.strokePath();
      g.lineStyle(2, C.BRASS.base, 0.7);
      g.beginPath(); g.arc(cx, cy, R - 3.5, A0, A1, false); g.strokePath();

      // Tacche: una per turno del ciclo; quelle gia passate sono accese.
      var n = st.period;
      for (i = 0; i <= n; i++) {
        var a = A0 + (A1 - A0) * (i / n);
        var lit = i <= st.beat;
        g.lineStyle(i === 0 || i === n ? 3.5 : 2.5,
                    lit ? C.BRASS.pale : C.BRASS.deep, lit ? 0.95 : 0.85);
        g.lineBetween(cx + Math.cos(a) * (R - 9), cy + Math.sin(a) * (R - 9),
                      cx + Math.cos(a) * (R + 8), cy + Math.sin(a) * (R + 8));
      }

      // Lancetta: dal perno alla tacca corrente.
      var ap = A0 + (A1 - A0) * (st.beat / n);
      g.lineStyle(5, 0x000000, 0.45);
      g.lineBetween(cx, cy + 1.5, cx + Math.cos(ap) * (R - 6), cy + Math.sin(ap) * (R - 6) + 1.5);
      g.lineStyle(3, C.BRASS.pale, 1);
      g.lineBetween(cx, cy, cx + Math.cos(ap) * (R - 6), cy + Math.sin(ap) * (R - 6));
      g.fillStyle(C.BRASS.deep, 1); g.fillCircle(cx, cy, 7);
      g.fillStyle(C.BRASS.base, 1); g.fillCircle(cx, cy, 5);
      g.fillStyle(C.BRASS.pale, 0.9); g.fillCircle(cx - 1.4, cy - 1.6, 2);
      this.btnRewrite.setLabel(T('rewrite') + '  ' + st.rewrites);
      this.btnRewrite.enable(st.rewrites > 0 && st.echoes().length > 0);
      this.drawGhosts();
    },

    // ------------------------------------------------------------------ INPUT
    bindInput: function () {
      var s = this;
      this.input.on('pointerdown', function (p) { s.onDown(p); });
      this.input.on('pointermove', function (p) { s.onMove(p); });
      this.input.on('pointerup',   function (p) { s.onUp(p); });

      this.input.keyboard.on('keydown', function (e) {
        if (s.mode !== 'play' || s.busy) return;
        var map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
                    a: 'left', d: 'right', w: 'up', s: 'down' };
        var dir = map[e.key];
        if (dir && s.sel != null) { s.tryMove(s.sel, dir); e.preventDefault(); }
        else if (e.key === ' ') { s.doWait(); e.preventDefault(); }
        else if (e.key === 'r' || e.key === 'R') s.toggleRewrite();
      });
    },

    onDown: function (p) {
      if (this.mode !== 'play' || this.busy) return;
      var c = this.xyCell(p.x, p.y);
      if (!c) return;
      var cell = this.st.at(c.x, c.y);
      if (!cell || cell.kind !== 'orb') return;

      if (this.rewriting) {
        if (this.st.rewrite(cell.id)) {
          EC.Audio.crack();
          this.paintArrow(this.orbSprites[cell.id].arrow, cell);
          this.flash(this.cellXY(c.x, c.y), 0xffffff);
        }
        this.rewriting = false;
        this.btnRewrite.box.setAlpha(1);
        this.refreshHUD();
        return;
      }
      this.drag = { id: cell.id, x0: p.x, y0: p.y, from: c };
      this.sel = cell.id;
      this.drawGhosts();
    },

    onMove: function (p) {
      if (!this.drag || this.busy) return;
      var dx = p.x - this.drag.x0, dy = p.y - this.drag.y0;
      var box = this.orbSprites[this.drag.id];
      if (!box) return;
      // La sfera "cede" verso il dito: si sente cosa si sta muovendo e dove.
      var dir = this.dirOf(dx, dy);
      var base = this.cellXY(this.drag.from.x, this.drag.from.y);
      if (!dir) { box.x = base.x; box.y = base.y; box.setScale(1); return; }
      var d = E.DIRS[dir], m = Math.min(26, Math.max(Math.abs(dx), Math.abs(dy)) * 0.4);
      box.x = base.x + d.x * m;
      box.y = base.y + d.y * m;
      box.setScale(1.06);
    },

    dirOf: function (dx, dy) {
      var ax = Math.abs(dx), ay = Math.abs(dy);
      if (Math.max(ax, ay) < 18) return null;
      return ax > ay ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    },

    onUp: function (p) {
      if (!this.drag) return;
      var d = this.drag; this.drag = null;
      var box = this.orbSprites[d.id];
      if (box) {
        var base = this.cellXY(d.from.x, d.from.y);
        box.x = base.x; box.y = base.y; box.setScale(1);
      }
      var dir = this.dirOf(p.x - d.x0, p.y - d.y0);
      if (dir) this.tryMove(d.id, dir);
    },

    toggleRewrite: function () {
      if (this.mode !== 'play' || this.busy) return;
      if (this.st.rewrites <= 0) { this.toast(T('noRewrite')); return; }
      this.rewriting = !this.rewriting;
      this.btnRewrite.box.setAlpha(this.rewriting ? 0.65 : 1);
      if (this.rewriting) this.toast(T('rewriteHint'));
    },

    doWait: function () {
      if (this.mode !== 'play' || this.busy) return;
      /* Aspettare costa una mossa, e non e ovvio: il tasto sembra gratuito.
         Lo si dice una volta sola, la prima volta che serve — dirlo sempre
         sarebbe rumore, non dirlo mai sarebbe una trappola. */
      if (!this.saidWait) { this.saidWait = true; this.toast(T('passHint')); }
      EC.Audio.wait();
      this.doTurn(this.st.play(null, null));
    },

    tryMove: function (id, dir) {
      if (this.mode !== 'play' || this.busy) return;
      var ev = this.st.play(id, dir);
      if (!ev.ok) { this.shake(id); return; }
      EC.Audio.slide();
      this.doTurn(ev);
    },

    shake: function (id) {
      var box = this.orbSprites[id];
      if (!box) return;
      var x = box.x;
      this.tweens.add({ targets: box, x: x + 9, duration: 55, yoyo: true, repeat: 2,
                        onComplete: function () { box.x = x; } });
    },

    // -------------------------------------------------------------- ANIMAZIONE
    /* Le fasi si animano in fila, non tutte insieme: il battito deve potersi
       CONTARE. Se cinque sfere partissero nello stesso istante, la combo
       sarebbe un lampo indistinto invece di una sequenza costruita da chi
       guarda. */
    doTurn: function (ev) {
      var s = this;
      /* Una mossa puo essere rifiutata: livello gia concluso, sfera sparita,
         direzione bloccata. Senza questa guardia il turno partirebbe con un
         resoconto vuoto e l animazione morirebbe a meta, lasciando la scena
         occupata per sempre. */
      if (!ev || !ev.ok || !ev.phases) { this.busy = false; return; }
      this.busy = true;
      this.sel = null;
      this.gGhost.clear();

      var queue = ev.phases.slice(), i = 0;
      var beatShown = false;

      function nextPhase() {
        if (i >= queue.length) return finish();
        var ph = queue[i++];
        if (ph.by === 'echo' && !beatShown) {
          beatShown = true;
          // Gli echi partono sullo SCATTO, non prima: la carica e attesa vuota
          // apposta, ed e quella che fa alzare lo sguardo sulla griglia.
          s.beatPulse(function () { s.playPhase(ph, i - 1, nextPhase); });
          return;
        }
        s.playPhase(ph, i - 1, nextPhase);
      }

      function finish() {
        if (ev.combo >= 2) s.comboPop(ev.combo);
        s.refreshHUD();
        s.busy = false;
        if (!ev.won && !ev.lost) return;
        /* Il livello e deciso ADESSO, anche se la schermata arriva fra qualche
           istante: senza questo, nei 420 ms di pausa il giocatore puo ancora
           muovere, iniziare un altro livello, e vedersi comparire sopra la
           schermata di sconfitta di quello appena lasciato. Successo davvero. */
        s.mode = 'ending';
        s.busy = true;
        var mine = s.st;
        s.time.delayedCall(420, function () {
          if (s.st !== mine) return;              // il giocatore e gia altrove
          s.busy = false;
          s.endLevel(ev.won);
        });
      }

      nextPhase();
    },

    playPhase: function (ph, index, done) {
      var s = this;
      var box = this.orbSprites[ph.id];
      var gap = ph.by === 'echo' ? C.T_ECHO_GAP : C.T_TURN_GAP;

      if (ph.by === 'echo') EC.Audio.echoStep(index);

      if (ph.result === 'bounce') {
        // Strattone verso il muro e ritorno: la macchina ha PROVATO e non e
        // riuscita. Vederlo evita che sembri un errore del gioco.
        if (box) {
          var d = E.DIRS[ph.dir], x0 = box.x, y0 = box.y;
          this.tweens.add({ targets: box, x: x0 + d.x * 14, y: y0 + d.y * 14,
                            duration: 90, yoyo: true, ease: 'Quad.easeOut',
                            onComplete: function () {
                              box.x = x0; box.y = y0;
                              if (box.cell) s.paintArrow(box.arrow, box.cell);
                            } });
        }
        this.time.delayedCall(200, done);
        return;
      }

      var to = ph.to ? this.cellXY(ph.to.x, ph.to.y) : null;

      if (ph.result === 'crack') {
        var gem = this.gemSprites[ph.to.x + ',' + ph.to.y];
        if (gem) {
          gem.cell.hits = ph.cracked.length ? ph.cracked[0].hits : gem.cell.hits;
          this.paintGem(gem.gfx, gem.cell);
          this.tweens.add({ targets: gem, scale: 0.82, duration: 90, yoyo: true });
        }
        EC.Audio.crack();
        if (box && to) this.nudge(box, ph.dir);
        this.time.delayedCall(gap + 90, done);
        return;
      }

      if (ph.broken.length) {
        for (var k = 0; k < ph.broken.length; k++) this.breakGem(ph.broken[k]);
        EC.Audio.collapse(Math.min(ph.broken.length, 6), ph.broken.length);
      }

      if (box && to) {
        this.tweens.add({ targets: box, x: to.x, y: to.y, duration: C.T_SLIDE,
                          ease: 'Quad.easeOut' });
        if (box.cell) this.paintArrow(box.arrow, box.cell);
      }
      this.time.delayedCall(gap + C.T_SLIDE * 0.5, done);
    },

    nudge: function (box, dir) {
      var d = E.DIRS[dir], x0 = box.x, y0 = box.y;
      this.tweens.add({ targets: box, x: x0 + d.x * 10, y: y0 + d.y * 10,
                        duration: 80, yoyo: true,
                        onComplete: function () { box.x = x0; box.y = y0; } });
    },

    breakGem: function (b) {
      var key = b.x + ',' + b.y, gem = this.gemSprites[key];
      var p = this.cellXY(b.x, b.y);
      if (gem) {
        delete this.gemSprites[key];
        this.tweens.add({ targets: gem, scale: 1.5, alpha: 0, angle: 90,
                          duration: C.T_POP, ease: 'Quad.easeOut',
                          onComplete: function () { gem.destroy(); } });
      }
      this.burst(p, C.ORB[(b.c || 0) % C.ORB.length].glow, b.bomb ? 16 : 9);
      this.flash(p, b.bomb ? C.BOMB.fill : C.ORB[(b.c || 0) % C.ORB.length].fill);
    },

    burst: function (p, colour, n) {
      var s = this;
      for (var i = 0; i < n; i++) {
        var a = (i / n) * Math.PI * 2 + Math.random(), r = 22 + Math.random() * 40;
        var dot = this.add.graphics().setDepth(31);
        dot.fillStyle(colour, 1); dot.fillCircle(0, 0, 3 + Math.random() * 4);
        dot.x = p.x; dot.y = p.y;
        this.tweens.add({ targets: dot, x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r,
                          alpha: 0, duration: 340 + Math.random() * 220,
                          ease: 'Quad.easeOut',
                          onComplete: function () { this.targets[0].destroy(); } });
      }
    },

    flash: function (p, colour) {
      var g = this.add.graphics().setDepth(29);
      g.fillStyle(colour, 0.6); g.fillCircle(p.x, p.y, 30);
      this.tweens.add({ targets: g, alpha: 0, scale: 2.1, duration: 300,
                        onComplete: function () { g.destroy(); } });
    },

    /* Il battito. Un lampo su tutta la griglia piu un colpo secco: e il momento
       che il giocatore stava aspettando, e deve sentirsi. */
    /* IL BATTITO, in tre tempi: carica, scatto, assestamento.

       Prima era un lampo secco: succedeva e basta. L ANTICIPAZIONE e cio che lo
       trasforma da effetto grafico in meccanismo — il congegno si tende, poi
       scatta. E anche la differenza pratica fra un giocatore che subisce il
       battito e uno che lo aspetta, perche gli da duecento millesimi per
       spostare lo sguardo dove sta per succedere qualcosa. */
    beatPulse: function (onStrike) {
      var s = this, r = this.boardRect(), pad = 22, R = 26;
      var x0 = r.x - pad, y0 = r.y - pad, w = r.w + pad * 2, h = r.h + pad * 2;

      // 1) CARICA: una ghiera d ottone si stringe verso la piastra.
      var wind = this.add.graphics().setDepth(28);
      wind.lineStyle(3, C.BRASS.light, 0.85);
      wind.strokeRoundedRect(x0, y0, w, h, R);
      wind.setScale(1.035).setAlpha(0);
      this.tweens.add({ targets: wind, scale: 1, alpha: 0.9,
                        duration: C.T_BEAT_WIND, ease: 'Quad.easeIn' });
      // Il perno dello scappamento si carica insieme alla ghiera.
      this.tweens.add({ targets: this.gBeat, scaleX: 1.06, scaleY: 1.06,
                        duration: C.T_BEAT_WIND, ease: 'Quad.easeIn', yoyo: true });

      this.time.delayedCall(C.T_BEAT_WIND, function () {
        wind.destroy();
        // 2) SCATTO: colpo secco, la piastra vibra, la luce d ottone la investe.
        EC.Audio.beat();
        s.cameras.main.shake(C.T_BEAT_HIT, 0.0022);

        var hit = s.add.graphics().setDepth(28);
        hit.fillStyle(C.BRASS.light, 0.13);
        hit.fillRoundedRect(x0, y0, w, h, R);
        hit.lineStyle(5, C.BRASS.pale, 0.95);
        hit.strokeRoundedRect(x0, y0, w, h, R);
        s.tweens.add({ targets: hit, alpha: 0, scale: 1.012,
                       duration: C.T_BEAT_SETTLE, ease: 'Quad.easeOut',
                       onComplete: function () { hit.destroy(); } });

        // 3) ASSESTAMENTO: una lama di luce attraversa la piastra in diagonale.
        var sweep = s.add.graphics().setDepth(29);
        for (var i = 0; i < 7; i++) {
          sweep.fillStyle(C.BRASS.pale, 0.05 - i * 0.006);
          sweep.fillRect(-70 + i * 9, -h, 16, h * 3);
        }
        sweep.setAngle(18).setPosition(x0 - 40, y0 + h / 2);
        var mask = s.make.graphics().fillStyle(0xffffff)
          .fillRoundedRect(x0, y0, w, h, R);
        sweep.setMask(mask.createGeometryMask());
        s.tweens.add({ targets: sweep, x: x0 + w + 70,
                       duration: C.T_BEAT_SETTLE, ease: 'Sine.easeOut',
                       onComplete: function () { sweep.destroy(); mask.destroy(); } });

        var t = s.txt(C.W / 2, 252, T('beatNow'), 22, '#f6e6bd',
                      { track: C.TRACK_TITLE, stroke: 0 }).setDepth(60);
        s.tweens.add({ targets: t, y: 228, alpha: 0, duration: 640,
                       ease: 'Quad.easeOut',
                       onComplete: function () { t.destroy(); } });

        if (onStrike) onStrike();
      });
    },

    comboPop: function (n) {
      var t = this.txt(C.W / 2, C.H / 2 - 40, T('combo', { n: n }), 92, '#ffffff', 12).setDepth(80);
      var sc = this.fit(t, C.W - 90);
      t.setScale(sc * 0.5);
      this.tweens.add({ targets: t, scale: sc, duration: 260, ease: 'Back.easeOut' });
      this.tweens.add({ targets: t, alpha: 0, y: C.H / 2 - 110, delay: 460, duration: 420,
                        onComplete: function () { t.destroy(); } });
      EC.Portal.happytime();
    },

    toast: function (msg) {
      if (this.toastObj) this.toastObj.destroy();
      var t = this.txt(C.W / 2, 1120, msg, 24, '#c8b998', { weight: 500, stroke: 0 }).setDepth(90);
      this.fit(t, C.W - 80);
      this.toastObj = t;
      this.tweens.add({ targets: t, alpha: 0, delay: 1400, duration: 400,
                        onComplete: function () { t.destroy(); } });
    },

    // ---------------------------------------------------------- FINE LIVELLO
    stars: function () {
      var st = this.st;
      if (!st.won) return 0;
      var n = 1;
      if (st.used <= st.par) n++;
      if (st.goal >= 2 && st.best >= st.goal) n++;
      return n;
    },

    endLevel: function (win) {
      var s = this, st = this.st, n = win ? this.stars() : 0;
      this.mode = 'over';
      this.gGhost.clear();
      if (win) { EC.Audio.levelUp(); EC.Save.clear(this.levelNo, n, this.isDaily, st); }
      else EC.Audio.gameOver();

      this.btnWait.box.setVisible(false);
      this.btnRewrite.box.setVisible(false);

      var o = this.overlay;
      o.removeAll(true);
      var veil = this.add.graphics();
      veil.fillStyle(0x05070f, 0.82); veil.fillRect(0, 0, C.W, C.H);
      o.add(veil);

      var title = this.txt(C.W / 2, 300, win ? T('cleared') : T('failed'), 78,
                           win ? '#f6e6bd' : '#d4677f',
                           { track: C.TRACK_TITLE, stroke: 0 });
      var tsc = this.fit(title, C.W - 150);   // il titolo non deve toccare i bordi
      title.setScale(tsc * 0.7);
      this.tweens.add({ targets: title, scale: tsc, duration: 380, ease: 'Back.easeOut' });
      o.add(title);

      if (win) {
        // Stelle: una per aver finito, una entro il par, una per la combo.
        for (var i = 0; i < 3; i++) {
          var got = i < n;
          var st1 = this.makeStar(C.W / 2 - 108 + i * 108, 416, got);
          o.add(st1);
          if (got) {
            // Ogni medaglione arriva col suo ritardo: la gratificazione va
            // servita a rate, non tutta in un fotogramma.
            st1.setScale(0).setAngle(-40);
            this.tweens.add({ targets: st1, scale: 1, angle: 0, duration: 380,
                              delay: 260 + i * 180, ease: 'Back.easeOut' });
          }
        }
        /* Si scrive per esteso COSA serve per ciascuna stella, spuntata o no.
           Prima c era scritto "PAR 8": termine del golf, incomprensibile a chi
           non ci gioca, e per giunta accanto a un "OBIETTIVO" che si riferiva a
           tutt altro. Tre righe con la spunta dicono tutto senza gergo, e
           insegnano cosa inseguire al tentativo successivo. */
        var got2 = st.used <= st.par, got3 = st.goal >= 2 && st.best >= st.goal;
        var rows = [
          { on: true,  text: T('starClear'), note: '' },
          { on: got2,  text: T('starMoves', { n: st.par }), note: T('youUsed', { n: st.used }) }
        ];
        if (st.goal >= 2) {
          rows.push({ on: got3, text: T('starCombo', { n: st.goal }),
                      note: T('yourBest', { n: st.best }) });
        }
        for (i = 0; i < rows.length; i++) {
          var r = rows[i];
          var mark = this.makeMark(146, 516 + i * 64, r.on);
          var ln = this.add.text(186, 516 + i * 64, r.text, {
            fontFamily: C.FONT, fontSize: '25px', fontStyle: '800',
            color: r.on ? '#f2e7d2' : '#8792ad' }).setOrigin(0, 0.5);
          this.fit(ln, 400);
          o.add([mark, ln]);
          if (r.note) {
            var nt = this.add.text(186, 545 + i * 64, r.note, {
              fontFamily: C.FONT, fontSize: '18px', fontStyle: '500',
              color: '#6b7699' }).setOrigin(0, 0.5);
            this.fit(nt, 400);
            o.add(nt);
          }
        }
      } else {
        var why = this.txt(C.W / 2, 400, T('gems') + ': ' + st.gemsLeft(), 26, '#93a2c0', { weight: 500, stroke: 0 });
        this.fit(why, C.W - 90); o.add(why);
      }

      // Le tre righe delle stelle scendono fino a circa 665: i tasti partono sotto.
      var y = win ? 740 : 540;
      if (win && !this.isDaily) {
        var b1 = this.makeButton(C.W / 2, y, 460, 96, T('next'), 0x1c3f2e, function () {
          s.startLevel(s.levelNo + 1);
        });
        o.add(b1.box); y += 118;
      }
      if (!win) {
        var b2 = this.makeButton(C.W / 2, y, 460, 96, T('retry'), 0x1d3358, function () {
          s.startLevel(s.levelNo, s.isDaily);
        });
        o.add(b2.box); y += 118;
      }
      /* Niente coppia stretta: due tasti a piena larghezza, uno sotto l altro.
         "copia il risultato" e una frase in quasi tutte le lingue, e affiancarlo
         a "menu" obbligava a rimpicciolirlo — misurato, scendeva al 67% mentre
         il vicino restava al 100%, che e uno dei segnali piu forti di
         interfaccia improvvisata. Impilarli costa spazio verticale, che c e. */
      var b3 = this.makeButton(C.W / 2, y, 460, 84, T('share'), 0x3d3418, function () {
        s.copyResult(win, n);
      });
      var b4 = this.makeButton(C.W / 2, y + 102, 460, 84, T('menu'), 0x1a2036, function () {
        s.leaveLevel(); s.showMenu();
      });
      o.add([b3.box, b4.box]);

      EC.Portal.reportProgress(Math.min(99, Math.round(this.levelNo / 1.6)));
      /* L annuncio si conta sui livelli CONCLUSI in questa sessione, non sul
         numero del livello: passando il numero, chi riprovava lo stesso livello
         difficile si prendeva una pubblicita a ogni tentativo, e chi arrivava al
         livello 40 ne vedeva una ogni due. E solo dopo una vittoria: interrompere
         chi ha appena perso e il momento peggiore per farlo. */
      if (win) {
        this.levelsDone = (this.levelsDone || 0) + 1;
        if (EC.Portal.shouldShowInterstitial(this.levelsDone)) EC.Portal.midgameAd(function () {});
      }
    },

    /* Risultato da incollare dove si vuole. Nessun server, nessun collegamento:
       e solo testo, e funziona ovunque — anche offline. */
    resultText: function (win, stars) {
      var st = this.st;
      var head = this.isDaily
        ? 'ECHO — ' + T('dailyTitle') + ' ' + String(st.dailyKey || '')
        : 'ECHO — ' + T('level', { n: this.levelNo });
      var line = win
        ? '⭐'.repeat(stars) + '☆'.repeat(3 - stars) + '  ' +
          T('inMoves', { n: st.used }) + ' · ' + T('combo', { n: st.best })
        : T('failed') + ' · ' + st.gemsLeft() + ' ' + T('gems');
      return head + '\n' + line + '\n' + T('tagline');
    },

    copyResult: function (win, stars) {
      var txt = this.resultText(win, stars), s = this;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () { s.toast(T('copied')); },
                                                  function () { s.fallbackCopy(txt); });
        } else this.fallbackCopy(txt);
      } catch (e) { this.fallbackCopy(txt); }
    },

    fallbackCopy: function (txt) {
      try {
        var a = document.createElement('textarea');
        a.value = txt; document.body.appendChild(a); a.select();
        document.execCommand('copy'); document.body.removeChild(a);
        this.toast(T('copied'));
      } catch (e) { this.toast(txt.split('\n')[1] || ''); }
    },

    // ------------------------------------------------------------------- MENU
    showMenu: function () {
      var s = this;
      this.mode = 'menu';
      this.leaveLevel();
      this.overlay.removeAll(true);
      // I tween in corso vanno fermati PRIMA di distruggere i loro bersagli,
      // altrimenti continuano a scrivere su oggetti che non esistono piu.
      if (this.menu.list.length) this.tweens.killTweensOf(this.menu.list.slice());
      this.menu.removeAll(true);
      this.menu.setVisible(true);
      this.hud.setVisible(false);
      this.btnMenu.setVisible(false);
      this.btnMute.setVisible(true);
      this.btnWait.box.setVisible(false);
      this.btnRewrite.box.setVisible(false);

      var m = this.menu;

      /* EMBLEMA: due orbite d ottone e un corpo che le percorre. E il gioco
         detto in un disegno solo — e sostituisce il titolo che pulsava, che era
         un modo un po povero di dire "la pagina non e congelata". Qui a muoversi
         e una cosa che ha un significato. */
      var em = this.add.container(C.W / 2, 258);
      var eg = this.add.graphics();
      eg.lineStyle(2, C.BRASS.deep, 0.9); eg.strokeCircle(0, 2, 74);
      eg.lineStyle(1.4, C.BRASS.base, 0.75); eg.strokeCircle(0, 0, 74);
      eg.lineStyle(1.2, C.BRASS.base, 0.45); eg.strokeCircle(0, 0, 50);
      eg.fillStyle(C.BRASS.deep, 1); eg.fillCircle(0, 0, 13);
      eg.fillStyle(C.BRASS.base, 1); eg.fillCircle(0, 0, 10);
      eg.fillStyle(C.BRASS.pale, 0.9); eg.fillCircle(-2.6, -3, 4);
      em.add(eg);
      var orbit = this.add.container(0, 0);
      var og = this.add.graphics();
      og.fillStyle(0x000000, 0.5); og.fillCircle(74, 3, 11);
      og.fillStyle(C.ORB[0].dark, 1); og.fillCircle(74, 0, 11);
      og.fillStyle(C.ORB[0].fill, 1); og.fillCircle(74, -1, 8.5);
      og.fillStyle(0xffffff, 0.8); og.fillCircle(71.5, -3.5, 3);
      orbit.add(og);
      em.add(orbit);
      m.add(em);
      this.tweens.add({ targets: orbit, angle: 360, duration: 14000, repeat: -1 });

      var title = this.txt(C.W / 2, 404, 'ECHO', 88, '#f6e6bd',
                           { track: 18, stroke: 0 });
      this.fit(title, C.W - 140);
      m.add(title);

      // Filetto d ottone sotto il titolo: chiude la testata come un frontespizio.
      var rule = this.add.graphics();
      rule.lineStyle(1, C.BRASS.base, 0.5); rule.lineBetween(200, 452, C.W - 200, 452);
      rule.fillStyle(C.BRASS.light, 0.9); rule.fillCircle(C.W / 2, 452, 2.5);
      m.add(rule);

      var tag = this.txt(C.W / 2, 486, T('tagline'), 19, '#93a2c0',
                         { weight: 500, track: 4, stroke: 0 });
      this.fit(tag, C.W - 120); m.add(tag);

      var save = EC.Save.read();
      var next = Math.max(1, save.level || 1);

      var b1 = this.makeButton(C.W / 2, 640, 440, 92,
        next > 1 ? T('resume', { n: next }) : T('play'), 0x1d3358, function () {
          s.startLevel(next);
        });
      m.add(b1.box);

      var doneToday = save.daily === EC.Levels.dailyKey();
      var b2 = this.makeButton(C.W / 2, 752, 440, 80,
        T('daily'), doneToday ? 0x1a2036 : 0x392a5c, function () {
          s.startLevel(0, true);
        });
      m.add(b2.box);
      if (doneToday) {
        var tick = this.makeMark(C.W / 2 + 176, 752, true);
        m.add(tick);
      }

      var sub = this.txt(C.W / 2, 812, T('dailySub'), 16, '#6b7699',
                         { weight: 500, stroke: 0 });
      this.fit(sub, C.W - 120); m.add(sub);

      var b3 = this.makeButton(C.W / 2 - 118, 906, 224, 70, T('howTitle'), 0x1a2036, function () {
        s.showHow(true);
      });
      m.add(b3.box);
      var b4 = this.makeButton(C.W / 2 + 118, 906, 224, 70, T('restart'), 0x4a1f2a, function () {
        s.confirmReset();
      });
      m.add(b4.box);

      // Bilancio delle stelle: medaglione piccolo e cifra, senza emoji.
      var stars = EC.Save.totalStars();
      var badge = this.makeStar(C.W / 2 - 30, 1024, stars > 0, 19);
      var stn = this.txt(C.W / 2 + 20, 1024, String(stars), 30, '#e6c882',
                         { track: 1, stroke: 0 });
      m.add([badge, stn]);
    },

    /* Azzerare i progressi cancella ogni livello e ogni stella, e il tasto sta
       accanto a quelli che si premono spesso: senza una conferma, un tocco
       sbagliato porta via tutto senza rimedio. */
    confirmReset: function () {
      var s = this, o = this.overlay;
      o.removeAll(true);
      this.menu.setVisible(false);
      var veil = this.add.graphics();
      veil.fillStyle(0x05070f, 0.92); veil.fillRect(0, 0, C.W, C.H);
      o.add(veil);
      var t = this.txt(C.W / 2, 480, T('sure'), 46, '#d4677f',
                       { track: C.TRACK_TITLE, stroke: 0 });
      this.fit(t, C.W - 90);
      var sub = this.txt(C.W / 2, 556, T('sureSub'), 21, '#93a2c0',
                         { weight: 500, stroke: 0 });
      this.fit(sub, C.W - 90);
      o.add([t, sub]);
      var yes = this.makeButton(C.W / 2, 700, 420, 96, T('yes'), 0x5a2028, function () {
        EC.Save.reset(); o.removeAll(true); s.menu.setVisible(true); s.showMenu();
      });
      var no = this.makeButton(C.W / 2, 820, 420, 96, T('no'), 0x1a2036, function () {
        o.removeAll(true); s.menu.setVisible(true); s.showMenu();
      });
      o.add([yes.box, no.box]);
    },

    /* Le regole in quattro righe. Se servisse una quinta, il gioco sarebbe
       sbagliato: la promessa era "swipe, le mosse tornano", e basta. */
    showHow: function (fromMenu) {
      var s = this;
      var o = this.overlay;
      o.removeAll(true);
      // Il menu si nasconde del tutto: lasciarlo dietro un velo semitrasparente
      // e solo rumore sotto un testo che va letto.
      if (fromMenu) this.menu.setVisible(false);
      var veil = this.add.graphics();
      veil.fillStyle(0x04060e, 0.93); veil.fillRect(0, 0, C.W, C.H);
      o.add(veil);
      var t = this.txt(C.W / 2, 262, T('howTitle'), 46, '#f6e6bd',
                       { track: C.TRACK_TITLE, stroke: 0 });
      this.fit(t, C.W - 90); o.add(t);
      var rule = this.add.graphics();
      rule.lineStyle(1, C.BRASS.base, 0.45); rule.lineBetween(210, 300, C.W - 210, 300);
      o.add(rule);

      /* Quattro passi numerati. La numerazione non e decorativa: dice che sono
         in ORDINE, e le prime due righe da sole bastano per iniziare. */
      var keys = ['how1', 'how2', 'how3', 'how4'];
      for (var i = 0; i < keys.length; i++) {
        var num = this.makeDisc(84, 388 + i * 152, 20);
        var ng = this.txt(84, 389 + i * 152, String(i + 1), 20, '#e6c882',
                          { stroke: 0, shadow: false });
        var ln = this.add.text(126, 388 + i * 152, T(keys[i]), {
          fontFamily: C.FONT, fontSize: '25px', fontStyle: '500',
          color: '#dfe6f2', align: 'left' }).setOrigin(0, 0.5);
        ln.setLineSpacing(11);
        this.fit(ln, C.W - 190);
        o.add([num, ng, ln]);
      }
      var b = this.makeButton(C.W / 2, 1042, 360, 88, T('howGo'), 0x1c3f2e, function () {
        o.removeAll(true);
        if (fromMenu) { s.menu.setVisible(true); s.showMenu(); }
      });
      o.add(b.box);
    }
  });

  return Scene;
};
