/* ECHO — costanti di gioco e di presentazione, tutte in un posto solo.

   DIREZIONE ARTISTICA: "ORRERY", il planetario meccanico da tavolo.

   Non e una decorazione scelta a caso: il tema SPIEGA la meccanica invece di
   coprirla. Le sfere non sono palline, sono corpi su un orbita — e "ogni mossa
   torna" smette di essere una regola da imparare e diventa una cosa che gia si
   sa dei pianeti. Il metronomo non e un contatore: e lo scappamento di un
   orologio che scatta. E "sto costruendo una macchina" diventa letterale.

   Le tre scelte che tengono in piedi l aspetto:

   1. QUATTRO TINTE ARMONIZZATE, non cinque a saturazione piena. Ciano, rosa,
      oro, verde e viola al massimo su fondo nero sono la tavolozza della sala
      giochi, ed erano uno dei segnali piu forti di "gioco gratuito". Qui il
      contrasto lo fa la LUMINOSITA contro un fondo blu notte e le tinte stanno
      tutte su una croma media: si leggono come vetro colorato, non plastica.

   2. OTTONE CONTRO BLU FREDDO. Una sola famiglia calda (l ottone della
      montatura) contro una fredda (l acciaio brunito della piastra) fa tutta
      la gerarchia senza aggiungere colori.

   3. NIENTE RIFLESSO BIANCO SUI TASTI. Il gradiente chiaro in alto e il
      linguaggio dei giochi mobile del 2012. Qui i tasti sono lastre con bordo
      d ottone inciso.                                                        */
window.EC = window.EC || {};
EC.C = {
  W: 720, H: 1280,              // verticale: stesso layout su portale e su telefono

  COLS: 6, ROWS: 7,             // piccola apposta: gli echi devono essere LEGGIBILI
  CELL: 104,
  GAP: 8,
  BOARD_Y: 344,

  /* Ogni mossa torna dopo questo numero di turni, e poi continua a tornare per
     sempre. Tre e il numero giusto: due non da il tempo di dimenticarla, quattro
     la fa perdere di vista. */
  PERIOD: 3,

  PT_POP: 60,                   // punti per gemma
  PT_ECHO: 40,                  // in piu se a romperla e stato un eco
  COMBO_MUL: [1, 1, 2, 3, 5, 8, 12, 16, 24],

  /* Mosse concesse OLTRE il minimo trovato dal generatore, e sono volutamente
     tante. Con le mosse contate la scelta ottima e sempre spingere le sfere a
     mano e la macchina di echi non si costruisce mai (misurato: combo massima 1,
     zero attese). La difficolta sta nella combo da raggiungere. */
  MOVES_SLACK: 7,
  MOVES_SLACK_MIN: 4,
  MOVES_SLACK_EVERY: 16,
  REWRITES: 1,                  // quante volte puoi cancellare un eco gia creato

  // Tempi di animazione, in millisecondi.
  T_SLIDE: 170,
  T_POP: 300,
  T_ECHO_GAP: 165,              // pausa fra un eco e il successivo: si devono contare
  T_TURN_GAP: 120,
  /* Il battito in tre tempi. Prima c era solo il lampo: succedeva e basta.
     L anticipazione e cio che lo rende un MECCANISMO invece di un effetto — il
     congegno si carica, scatta, si assesta. */
  T_BEAT_WIND: 210,             // carica: il meccanismo si tende
  T_BEAT_HIT: 90,               // scatto
  T_BEAT_SETTLE: 460,           // assestamento della luce

  /* Vetro colorato. Quattro tinte in uso (la quinta e di riserva), su croma
     media e separate anche in LUMINOSITA, non solo in tinta: cosi restano
     distinguibili a chi confonde rosso e verde. */
  ORB: [
    { fill: 0x4fb8e8, dark: 0x1b4c68, glow: 0xc2ecff, ink: 0x0b2432 },   // ghiaccio
    { fill: 0xe0466b, dark: 0x6d1f31, glow: 0xffb6c6, ink: 0x330d17 },   // rubino
    { fill: 0xf0b23c, dark: 0x785316, glow: 0xffe5ae, ink: 0x3a2708 },   // ambra
    { fill: 0x46c78d, dark: 0x175c40, glow: 0xb6f4d6, ink: 0x0a2e1f },   // smeraldo
    { fill: 0x9b6ee0, dark: 0x452c78, glow: 0xdcc4ff, ink: 0x221338 }    // ametista
  ],

  // Ottone: la famiglia calda. Montature, incisioni, cornici, stelle.
  BRASS: { deep: 0x4a3a16, base: 0xa9873c, light: 0xe6c882, pale: 0xf6e6bd },
  // Acciaio brunito: la piastra. Freddo, scuro, con un fondo blu.
  PLATE: { face: 0x161c30, edge: 0x0a0f1e, recess: 0x0d1223, line: 0x2b3556 },
  WALL:  { face: 0x3d3524, light: 0x8a7854, deep: 0x1a1610 },
  /* Lampo delle gemme instabili. Era sparito riscrivendo la palette, ma il
     renderer continuava a leggerlo: rompere una gemma-bomba sollevava
     un eccezione a meta turno e il gioco restava bloccato per sempre. Le bombe
     compaiono dal livello 11 e i collaudi giocavano ai livelli 5, 6 e 9, quindi
     non lo incontravano mai. */
  BOMB:  { fill: 0xff9a3c, dark: 0x8a4a10, glow: 0xffd9a0 },

  ACCENT: 0xe6c882,             // ottone chiaro: l accento dell interfaccia
  BG_TOP: 0x0a1024, BG_BOT: 0x04060e,
  INK: 0x05070f,

  // Tipografia. Manrope incorporato; le scritture non coperte cadono sul sistema.
  FONT: 'Manrope, system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
  TRACK_TITLE: 5,               // spaziatura fra le lettere dei titoli
  TRACK_LABEL: 2
};
