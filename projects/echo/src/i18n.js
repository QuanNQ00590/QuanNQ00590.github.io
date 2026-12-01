/* Lingua. Si sceglie da sola in base al browser; se manca una chiave si ricade
   sull inglese, cosi una traduzione incompleta non lascia mai una schermata
   vuota. Inglese come base, diciotto lingue in tutto.

   NIENTE GERGO. La versione precedente diceva "PAR 8" e "SOTTO IL PAR": termini
   presi dal golf, che chi non gioca a golf non puo capire. Nella stessa
   schermata c era anche un "OBIETTIVO" riferito alla combo — due bersagli
   diversi con nomi che si confondevano fra loro. Adesso si scrive per esteso
   cosa serve per ciascuna stella ("Usa 8 mosse o meno", "Fai una combo da 4"):
   e piu lungo, ma non richiede di sapere niente in anticipo.

   Le scritture non latine (arabo, hindi, giapponese, coreano, cinese, thai)
   usano il carattere di sistema: la pila di font finisce con sans-serif e il
   browser sceglie da solo qualcosa che copra quella scrittura.                */
window.EC = window.EC || {};
EC.I18n = (function () {

  var D = {};

  D.en = {
    loading: 'LOADING…', play: 'PLAY', resume: 'CONTINUE  ·  LEVEL {n}', menu: 'MENU',
    daily: 'DAILY ECHO', dailyTitle: 'DAILY ECHO',
    dailySub: 'same board for everyone, changes at midnight',
    tagline: 'EVERY MOVE COMES BACK',
    level: 'LEVEL {n}', gems: 'GEMS', moves: 'MOVES',
    beatIn: 'ECHO IN {n}', beatNow: 'ECHO!',
    pass: 'WAIT', passHint: 'waiting costs one move',
    rewrite: 'ERASE', rewriteHint: 'tap a ball to erase its echo',
    noRewrite: 'NO ERASES LEFT', combo: 'COMBO ×{n}',
    cleared: 'CLEARED', failed: 'OUT OF MOVES', inMoves: 'IN {n} MOVES',
    starClear: 'Clear the whole board', starMoves: 'Use {n} moves or fewer',
    starCombo: 'Land a combo of {n}', youUsed: 'you used {n}', yourBest: 'your best ×{n}',
    next: 'NEXT LEVEL', retry: 'TRY AGAIN', restart: 'START OVER',
    share: 'COPY RESULT', copied: 'COPIED — paste it anywhere',
    howTitle: 'HOW TO PLAY',
    how1: 'Drag a ball. It moves one square.',
    how2: 'Every 3 turns EVERY ball you moved\nrepeats its move. Forever.',
    how3: 'Balls smash gems of their own colour.\nBreak them all before moves run out.',
    how4: 'Line several up for the same beat:\nthat is a combo, and that is the game.',
    howGo: 'GOT IT',
    sure: 'START OVER?', sureSub: 'you lose every level and every star',
    yes: 'YES, ERASE', no: 'CANCEL'
  };

  D.it = {
    loading: 'CARICAMENTO…', play: 'GIOCA', resume: 'CONTINUA  ·  LIVELLO {n}', menu: 'MENU',
    daily: 'ECO DEL GIORNO', dailyTitle: 'ECO DEL GIORNO',
    dailySub: 'stessa griglia per tutti, cambia a mezzanotte',
    tagline: 'OGNI MOSSA TORNA',
    level: 'LIVELLO {n}', gems: 'GEMME', moves: 'MOSSE',
    beatIn: 'ECO FRA {n}', beatNow: 'ECO!',
    pass: 'ASPETTA', passHint: 'aspettare costa una mossa',
    rewrite: 'CANCELLA', rewriteHint: 'tocca una sfera per cancellare il suo eco',
    noRewrite: 'CANCELLAZIONI FINITE', combo: 'COMBO ×{n}',
    cleared: 'RIPULITO', failed: 'MOSSE FINITE', inMoves: 'IN {n} MOSSE',
    starClear: 'Svuota tutta la griglia', starMoves: 'Usa {n} mosse o meno',
    starCombo: 'Fai una combo da {n}', youUsed: 'ne hai usate {n}',
    yourBest: 'la tua migliore ×{n}',
    next: 'LIVELLO SEGUENTE', retry: 'RIPROVA', restart: 'RICOMINCIA',
    share: 'COPIA RISULTATO', copied: 'COPIATO — incollalo dove vuoi',
    howTitle: 'COME SI GIOCA',
    how1: 'Trascina una sfera. Si sposta di una casella.',
    how2: 'Ogni 3 turni OGNI sfera che hai mosso\nripete la sua mossa. Per sempre.',
    how3: 'Le sfere spaccano le gemme del loro colore.\nRompile tutte prima che finiscano le mosse.',
    how4: 'Falle arrivare insieme sullo stesso battito:\nquella e la combo, e quello e il gioco.',
    howGo: 'HO CAPITO',
    sure: 'RICOMINCIARE?', sureSub: 'perdi tutti i livelli e tutte le stelle',
    yes: 'SI, CANCELLA', no: 'ANNULLA'
  };

  D.es = {
    loading: 'CARGANDO…', play: 'JUGAR', resume: 'CONTINUAR  ·  NIVEL {n}', menu: 'MENÚ',
    daily: 'ECO DEL DÍA', dailyTitle: 'ECO DEL DÍA',
    dailySub: 'el mismo tablero para todos, cambia a medianoche',
    tagline: 'CADA MOVIMIENTO VUELVE',
    level: 'NIVEL {n}', gems: 'GEMAS', moves: 'MOVIMIENTOS',
    beatIn: 'ECO EN {n}', beatNow: '¡ECO!',
    pass: 'ESPERAR', passHint: 'esperar cuesta un movimiento',
    rewrite: 'BORRAR', rewriteHint: 'toca una bola para borrar su eco',
    noRewrite: 'NO QUEDAN BORRADOS', combo: 'COMBO ×{n}',
    cleared: '¡COMPLETADO!', failed: 'SIN MOVIMIENTOS', inMoves: 'EN {n} MOVIMIENTOS',
    starClear: 'Vacía todo el tablero', starMoves: 'Usa {n} movimientos o menos',
    starCombo: 'Consigue un combo de {n}', youUsed: 'usaste {n}', yourBest: 'tu mejor ×{n}',
    next: 'SIGUIENTE NIVEL', retry: 'REINTENTAR', restart: 'REINICIAR',
    share: 'COPIAR RESULTADO', copied: 'COPIADO — pégalo donde quieras',
    howTitle: 'CÓMO JUGAR',
    how1: 'Arrastra una bola. Se mueve una casilla.',
    how2: 'Cada 3 turnos TODAS las bolas que moviste\nrepiten su movimiento. Para siempre.',
    how3: 'Las bolas rompen gemas de su color.\nRómpelas todas antes de quedarte sin movimientos.',
    how4: 'Haz que varias coincidan en el mismo latido:\neso es un combo, y ese es el juego.',
    howGo: 'ENTENDIDO',
    sure: '¿EMPEZAR DE NUEVO?', sureSub: 'pierdes todos los niveles y todas las estrellas',
    yes: 'SÍ, BORRAR', no: 'CANCELAR'
  };

  D.pt = {
    loading: 'CARREGANDO…', play: 'JOGAR', resume: 'CONTINUAR  ·  NÍVEL {n}', menu: 'MENU',
    daily: 'ECO DO DIA', dailyTitle: 'ECO DO DIA',
    dailySub: 'o mesmo tabuleiro para todos, muda à meia-noite',
    tagline: 'CADA JOGADA VOLTA',
    level: 'NÍVEL {n}', gems: 'GEMAS', moves: 'JOGADAS',
    beatIn: 'ECO EM {n}', beatNow: 'ECO!',
    pass: 'ESPERAR', passHint: 'esperar custa uma jogada',
    rewrite: 'APAGAR', rewriteHint: 'toque numa bola para apagar o eco dela',
    noRewrite: 'SEM APAGAMENTOS', combo: 'COMBO ×{n}',
    cleared: 'LIMPO!', failed: 'JOGADAS ESGOTADAS', inMoves: 'EM {n} JOGADAS',
    starClear: 'Limpe o tabuleiro todo', starMoves: 'Use {n} jogadas ou menos',
    starCombo: 'Faça um combo de {n}', youUsed: 'você usou {n}', yourBest: 'seu melhor ×{n}',
    next: 'PRÓXIMO NÍVEL', retry: 'TENTAR DE NOVO', restart: 'RECOMEÇAR',
    share: 'COPIAR RESULTADO', copied: 'COPIADO — cole onde quiser',
    howTitle: 'COMO JOGAR',
    how1: 'Arraste uma bola. Ela anda uma casa.',
    how2: 'A cada 3 turnos TODAS as bolas que você moveu\nrepetem a jogada. Para sempre.',
    how3: 'As bolas quebram gemas da própria cor.\nQuebre todas antes das jogadas acabarem.',
    how4: 'Faça várias coincidirem na mesma batida:\nisso é um combo, e é esse o jogo.',
    howGo: 'ENTENDI',
    sure: 'RECOMEÇAR?', sureSub: 'você perde todos os níveis e todas as estrelas',
    yes: 'SIM, APAGAR', no: 'CANCELAR'
  };

  D.fr = {
    loading: 'CHARGEMENT…', play: 'JOUER', resume: 'CONTINUER  ·  NIVEAU {n}', menu: 'MENU',
    daily: 'ÉCHO DU JOUR', dailyTitle: 'ÉCHO DU JOUR',
    dailySub: 'même grille pour tous, change à minuit',
    tagline: 'CHAQUE COUP REVIENT',
    level: 'NIVEAU {n}', gems: 'GEMMES', moves: 'COUPS',
    beatIn: 'ÉCHO DANS {n}', beatNow: 'ÉCHO !',
    pass: 'ATTENDRE', passHint: 'attendre coûte un coup',
    rewrite: 'EFFACER', rewriteHint: 'touche une bille pour effacer son écho',
    noRewrite: 'PLUS D’EFFACEMENTS', combo: 'COMBO ×{n}',
    cleared: 'TERMINÉ !', failed: 'PLUS DE COUPS', inMoves: 'EN {n} COUPS',
    starClear: 'Vide toute la grille', starMoves: 'Utilise {n} coups ou moins',
    starCombo: 'Réussis un combo de {n}', youUsed: 'tu en as utilisé {n}',
    yourBest: 'ton meilleur ×{n}',
    next: 'NIVEAU SUIVANT', retry: 'RÉESSAYER', restart: 'RECOMMENCER',
    share: 'COPIER LE SCORE', copied: 'COPIÉ — colle-le où tu veux',
    howTitle: 'COMMENT JOUER',
    how1: 'Fais glisser une bille. Elle avance d’une case.',
    how2: 'Tous les 3 tours, CHAQUE bille déplacée\nrépète son coup. Pour toujours.',
    how3: 'Les billes brisent les gemmes de leur couleur.\nBrise-les toutes avant la fin des coups.',
    how4: 'Fais-en coïncider plusieurs sur le même battement :\nc’est un combo, et c’est ça le jeu.',
    howGo: 'COMPRIS',
    sure: 'RECOMMENCER ?', sureSub: 'tu perds tous les niveaux et toutes les étoiles',
    yes: 'OUI, EFFACER', no: 'ANNULER'
  };

  D.de = {
    loading: 'LÄDT…', play: 'SPIELEN', resume: 'WEITER  ·  LEVEL {n}', menu: 'MENÜ',
    daily: 'ECHO DES TAGES', dailyTitle: 'ECHO DES TAGES',
    dailySub: 'gleiches Feld für alle, wechselt um Mitternacht',
    tagline: 'JEDER ZUG KOMMT ZURÜCK',
    level: 'LEVEL {n}', gems: 'STEINE', moves: 'ZÜGE',
    beatIn: 'ECHO IN {n}', beatNow: 'ECHO!',
    pass: 'WARTEN', passHint: 'Warten kostet einen Zug',
    rewrite: 'LÖSCHEN', rewriteHint: 'tippe eine Kugel an, um ihr Echo zu löschen',
    noRewrite: 'KEINE LÖSCHUNGEN MEHR', combo: 'COMBO ×{n}',
    cleared: 'GESCHAFFT!', failed: 'KEINE ZÜGE MEHR', inMoves: 'IN {n} ZÜGEN',
    starClear: 'Räume das ganze Feld leer', starMoves: 'Nutze {n} Züge oder weniger',
    starCombo: 'Lande eine Combo von {n}', youUsed: 'du brauchtest {n}',
    yourBest: 'dein bester ×{n}',
    next: 'NÄCHSTES LEVEL', retry: 'NOCHMAL', restart: 'NEU STARTEN',
    share: 'ERGEBNIS KOPIEREN', copied: 'KOPIERT — füg es überall ein',
    howTitle: 'ANLEITUNG',
    how1: 'Zieh eine Kugel. Sie rückt ein Feld vor.',
    how2: 'Alle 3 Züge wiederholt JEDE bewegte Kugel\nihren Zug. Für immer.',
    how3: 'Kugeln zerschlagen Steine ihrer Farbe.\nZerschlag alle, bevor die Züge ausgehen.',
    how4: 'Bring mehrere auf denselben Schlag:\ndas ist eine Combo, und darum geht es.',
    howGo: 'VERSTANDEN',
    sure: 'VON VORNE?', sureSub: 'du verlierst alle Level und alle Sterne',
    yes: 'JA, LÖSCHEN', no: 'ABBRECHEN'
  };

  D.ru = {
    loading: 'ЗАГРУЗКА…', play: 'ИГРАТЬ', resume: 'ПРОДОЛЖИТЬ  ·  УРОВЕНЬ {n}', menu: 'МЕНЮ',
    daily: 'ЭХО ДНЯ', dailyTitle: 'ЭХО ДНЯ',
    dailySub: 'одно поле для всех, меняется в полночь',
    tagline: 'КАЖДЫЙ ХОД ВОЗВРАЩАЕТСЯ',
    level: 'УРОВЕНЬ {n}', gems: 'КАМНИ', moves: 'ХОДЫ',
    beatIn: 'ЭХО ЧЕРЕЗ {n}', beatNow: 'ЭХО!',
    pass: 'ЖДАТЬ', passHint: 'ожидание стоит один ход',
    rewrite: 'СТЕРЕТЬ', rewriteHint: 'коснитесь шара, чтобы стереть его эхо',
    noRewrite: 'СТИРАНИЙ НЕ ОСТАЛОСЬ', combo: 'КОМБО ×{n}',
    cleared: 'ОЧИЩЕНО!', failed: 'ХОДЫ КОНЧИЛИСЬ', inMoves: 'ЗА {n} ХОДОВ',
    starClear: 'Очистите всё поле', starMoves: 'Уложитесь в {n} ходов',
    starCombo: 'Соберите комбо из {n}', youUsed: 'вы сделали {n}',
    yourBest: 'ваш рекорд ×{n}',
    next: 'СЛЕДУЮЩИЙ УРОВЕНЬ', retry: 'ЕЩЁ РАЗ', restart: 'ЗАНОВО',
    share: 'КОПИРОВАТЬ', copied: 'СКОПИРОВАНО — вставьте куда угодно',
    howTitle: 'КАК ИГРАТЬ',
    how1: 'Потяните шар. Он сдвинется на клетку.',
    how2: 'Каждые 3 хода КАЖДЫЙ сдвинутый шар\nповторяет свой ход. Всегда.',
    how3: 'Шары разбивают камни своего цвета.\nРазбейте все, пока не кончились ходы.',
    how4: 'Сведите несколько на один удар:\nэто комбо, и в этом вся игра.',
    howGo: 'ПОНЯТНО',
    sure: 'НАЧАТЬ ЗАНОВО?', sureSub: 'вы потеряете все уровни и все звёзды',
    yes: 'ДА, СТЕРЕТЬ', no: 'ОТМЕНА'
  };

  D.tr = {
    loading: 'YÜKLENİYOR…', play: 'OYNA', resume: 'DEVAM ET  ·  SEVİYE {n}', menu: 'MENÜ',
    daily: 'GÜNÜN YANKISI', dailyTitle: 'GÜNÜN YANKISI',
    dailySub: 'herkes için aynı tahta, gece yarısı değişir',
    tagline: 'HER HAMLE GERİ DÖNER',
    level: 'SEVİYE {n}', gems: 'MÜCEVHER', moves: 'HAMLE',
    beatIn: '{n} SONRA YANKI', beatNow: 'YANKI!',
    pass: 'BEKLE', passHint: 'beklemek bir hamleye mal olur',
    rewrite: 'SİL', rewriteHint: 'yankısını silmek için bir topa dokun',
    noRewrite: 'SİLME HAKKI KALMADI', combo: 'KOMBO ×{n}',
    cleared: 'TEMİZLENDİ!', failed: 'HAMLE BİTTİ', inMoves: '{n} HAMLEDE',
    starClear: 'Tahtanın tamamını temizle', starMoves: '{n} hamle veya daha az kullan',
    starCombo: '{n}’lik bir kombo yap', youUsed: 'sen {n} kullandın', yourBest: 'en iyin ×{n}',
    next: 'SONRAKİ SEVİYE', retry: 'TEKRAR DENE', restart: 'BAŞTAN BAŞLA',
    share: 'SONUCU KOPYALA', copied: 'KOPYALANDI — istediğin yere yapıştır',
    howTitle: 'NASIL OYNANIR',
    how1: 'Bir topu sürükle. Bir kare ilerler.',
    how2: 'Her 3 turda hareket ettirdiğin HER top\nhamlesini tekrarlar. Sonsuza dek.',
    how3: 'Toplar kendi renklerindeki mücevherleri kırar.\nHamleler bitmeden hepsini kır.',
    how4: 'Birkaçını aynı vuruşa denk getir:\nişte kombo bu, ve oyun bu.',
    howGo: 'ANLADIM',
    sure: 'BAŞTAN BAŞLA?', sureSub: 'tüm seviyeleri ve tüm yıldızları kaybedersin',
    yes: 'EVET, SİL', no: 'İPTAL'
  };

  D.pl = {
    loading: 'ŁADOWANIE…', play: 'GRAJ', resume: 'KONTYNUUJ  ·  POZIOM {n}', menu: 'MENU',
    daily: 'ECHO DNIA', dailyTitle: 'ECHO DNIA',
    dailySub: 'ta sama plansza dla wszystkich, zmienia się o północy',
    tagline: 'KAŻDY RUCH WRACA',
    level: 'POZIOM {n}', gems: 'KLEJNOTY', moves: 'RUCHY',
    beatIn: 'ECHO ZA {n}', beatNow: 'ECHO!',
    pass: 'CZEKAJ', passHint: 'czekanie kosztuje jeden ruch',
    rewrite: 'WYMAŻ', rewriteHint: 'dotknij kuli, aby wymazać jej echo',
    noRewrite: 'BRAK WYMAZAŃ', combo: 'COMBO ×{n}',
    cleared: 'WYCZYSZCZONE!', failed: 'KONIEC RUCHÓW', inMoves: 'W {n} RUCHACH',
    starClear: 'Wyczyść całą planszę', starMoves: 'Użyj {n} ruchów lub mniej',
    starCombo: 'Zrób combo z {n}', youUsed: 'użyto {n}', yourBest: 'twój najlepszy ×{n}',
    next: 'NASTĘPNY POZIOM', retry: 'SPRÓBUJ PONOWNIE', restart: 'OD NOWA',
    share: 'KOPIUJ WYNIK', copied: 'SKOPIOWANO — wklej gdzie chcesz',
    howTitle: 'JAK GRAĆ',
    how1: 'Przeciągnij kulę. Przesunie się o pole.',
    how2: 'Co 3 tury KAŻDA przesunięta kula\npowtarza swój ruch. Na zawsze.',
    how3: 'Kule rozbijają klejnoty w swoim kolorze.\nRozbij wszystkie, zanim skończą się ruchy.',
    how4: 'Zgraj kilka na to samo uderzenie:\nto jest combo, i o to w grze chodzi.',
    howGo: 'ROZUMIEM',
    sure: 'ZACZĄĆ OD NOWA?', sureSub: 'stracisz wszystkie poziomy i gwiazdki',
    yes: 'TAK, WYMAŻ', no: 'ANULUJ'
  };

  D.nl = {
    loading: 'LADEN…', play: 'SPELEN', resume: 'VERDER  ·  LEVEL {n}', menu: 'MENU',
    daily: 'ECHO VAN DE DAG', dailyTitle: 'ECHO VAN DE DAG',
    dailySub: 'hetzelfde bord voor iedereen, wisselt om middernacht',
    tagline: 'ELKE ZET KOMT TERUG',
    level: 'LEVEL {n}', gems: 'EDELSTENEN', moves: 'ZETTEN',
    beatIn: 'ECHO OVER {n}', beatNow: 'ECHO!',
    pass: 'WACHTEN', passHint: 'wachten kost één zet',
    rewrite: 'WISSEN', rewriteHint: 'tik op een bal om zijn echo te wissen',
    noRewrite: 'GEEN WISSERS MEER', combo: 'COMBO ×{n}',
    cleared: 'OPGERUIMD!', failed: 'ZETTEN OP', inMoves: 'IN {n} ZETTEN',
    starClear: 'Maak het hele bord leeg', starMoves: 'Gebruik {n} zetten of minder',
    starCombo: 'Maak een combo van {n}', youUsed: 'jij gebruikte {n}',
    yourBest: 'jouw beste ×{n}',
    next: 'VOLGEND LEVEL', retry: 'OPNIEUW', restart: 'OPNIEUW',
    share: 'RESULTAAT KOPIËREN', copied: 'GEKOPIEERD — plak het waar je wilt',
    howTitle: 'ZO SPEEL JE',
    how1: 'Sleep een bal. Hij gaat één vakje.',
    how2: 'Elke 3 beurten herhaalt ELKE verplaatste bal\nzijn zet. Voor altijd.',
    how3: 'Ballen slaan edelstenen van hun eigen kleur stuk.\nSla ze allemaal stuk voor je zetten op zijn.',
    how4: 'Laat er meerdere op dezelfde tel samenkomen:\ndat is een combo, en dat is het spel.',
    howGo: 'BEGREPEN',
    sure: 'OPNIEUW BEGINNEN?', sureSub: 'je verliest alle levels en alle sterren',
    yes: 'JA, WISSEN', no: 'ANNULEREN'
  };

  D.ar = {
    loading: 'جارٍ التحميل…', play: 'العب', resume: 'متابعة  ·  المستوى {n}', menu: 'القائمة',
    daily: 'صدى اليوم', dailyTitle: 'صدى اليوم',
    dailySub: 'نفس اللوحة للجميع، تتغيّر عند منتصف الليل',
    tagline: 'كل حركة تعود',
    level: 'المستوى {n}', gems: 'الجواهر', moves: 'الحركات',
    beatIn: 'الصدى بعد {n}', beatNow: 'صدى!',
    pass: 'انتظر', passHint: 'الانتظار يكلّف حركة',
    rewrite: 'امسح', rewriteHint: 'المس كرة لمسح صداها',
    noRewrite: 'لا يوجد مسح متبقٍ', combo: 'كومبو ×{n}',
    cleared: 'تم التنظيف!', failed: 'نفدت الحركات', inMoves: 'في {n} حركة',
    starClear: 'نظّف اللوحة بالكامل', starMoves: 'استخدم {n} حركة أو أقل',
    starCombo: 'حقّق كومبو من {n}', youUsed: 'استخدمت {n}', yourBest: 'أفضل لديك ×{n}',
    next: 'المستوى التالي', retry: 'حاول مجددًا', restart: 'ابدأ من جديد',
    share: 'انسخ النتيجة', copied: 'تم النسخ — الصقه أينما شئت',
    howTitle: 'كيف تلعب',
    how1: 'اسحب كرة. تتحرك مربعًا واحدًا.',
    how2: 'كل 3 أدوار تكرّر كل كرة حرّكتها\nحركتها. إلى الأبد.',
    how3: 'الكرات تحطّم الجواهر من لونها.\nحطّمها كلها قبل نفاد الحركات.',
    how4: 'اجعل عدة كرات تلتقي في النبضة نفسها:\nهذا هو الكومبو، وهذه هي اللعبة.',
    howGo: 'فهمت',
    sure: 'البدء من جديد؟', sureSub: 'ستفقد كل المستويات وكل النجوم',
    yes: 'نعم، امسح', no: 'إلغاء'
  };

  D.hi = {
    loading: 'लोड हो रहा है…', play: 'खेलें', resume: 'जारी रखें  ·  स्तर {n}', menu: 'मेनू',
    daily: 'आज की गूँज', dailyTitle: 'आज की गूँज',
    dailySub: 'सबके लिए एक ही बोर्ड, आधी रात को बदलता है',
    tagline: 'हर चाल लौटती है',
    level: 'स्तर {n}', gems: 'रत्न', moves: 'चालें',
    beatIn: '{n} बाद गूँज', beatNow: 'गूँज!',
    pass: 'रुकें', passHint: 'रुकने में एक चाल लगती है',
    rewrite: 'मिटाएँ', rewriteHint: 'किसी गेंद को छूकर उसकी गूँज मिटाएँ',
    noRewrite: 'कोई मिटाना बाकी नहीं', combo: 'कॉम्बो ×{n}',
    cleared: 'साफ़ हो गया!', failed: 'चालें खत्म', inMoves: '{n} चालों में',
    starClear: 'पूरा बोर्ड साफ़ करें', starMoves: '{n} या कम चालें लगाएँ',
    starCombo: '{n} का कॉम्बो बनाएँ', youUsed: 'आपने {n} लगाईं',
    yourBest: 'आपका सर्वश्रेष्ठ ×{n}',
    next: 'अगला स्तर', retry: 'फिर कोशिश करें', restart: 'फिर से शुरू',
    share: 'परिणाम कॉपी करें', copied: 'कॉपी हो गया — कहीं भी चिपकाएँ',
    howTitle: 'कैसे खेलें',
    how1: 'गेंद खींचें। वह एक खाना चलती है।',
    how2: 'हर 3 चालों पर आपकी हिलाई हुई हर गेंद\nअपनी चाल दोहराती है। हमेशा।',
    how3: 'गेंदें अपने रंग के रत्न तोड़ती हैं।\nचालें खत्म होने से पहले सब तोड़ें।',
    how4: 'कई को एक ही धड़कन पर मिलाएँ:\nवही कॉम्बो है, और वही खेल है।',
    howGo: 'समझ गया',
    sure: 'फिर से शुरू करें?', sureSub: 'आप सभी स्तर और सितारे खो देंगे',
    yes: 'हाँ, मिटाएँ', no: 'रद्द करें'
  };

  D.id = {
    loading: 'MEMUAT…', play: 'MAIN', resume: 'LANJUT  ·  LEVEL {n}', menu: 'MENU',
    daily: 'GEMA HARI INI', dailyTitle: 'GEMA HARI INI',
    dailySub: 'papan yang sama untuk semua, berganti tengah malam',
    tagline: 'SETIAP LANGKAH KEMBALI',
    level: 'LEVEL {n}', gems: 'PERMATA', moves: 'LANGKAH',
    beatIn: 'GEMA DALAM {n}', beatNow: 'GEMA!',
    pass: 'TUNGGU', passHint: 'menunggu memakan satu langkah',
    rewrite: 'HAPUS', rewriteHint: 'sentuh bola untuk menghapus gemanya',
    noRewrite: 'TAK ADA HAPUSAN LAGI', combo: 'KOMBO ×{n}',
    cleared: 'BERSIH!', failed: 'LANGKAH HABIS', inMoves: 'DALAM {n} LANGKAH',
    starClear: 'Bersihkan seluruh papan', starMoves: 'Pakai {n} langkah atau kurang',
    starCombo: 'Buat kombo {n}', youUsed: 'kamu memakai {n}', yourBest: 'terbaikmu ×{n}',
    next: 'LEVEL BERIKUTNYA', retry: 'COBA LAGI', restart: 'MULAI ULANG',
    share: 'SALIN HASIL', copied: 'TERSALIN — tempel di mana saja',
    howTitle: 'CARA BERMAIN',
    how1: 'Seret bola. Ia bergerak satu kotak.',
    how2: 'Setiap 3 giliran SETIAP bola yang kamu gerakkan\nmengulang langkahnya. Selamanya.',
    how3: 'Bola memecah permata sewarnanya.\nPecahkan semua sebelum langkah habis.',
    how4: 'Buat beberapa bertemu di ketukan yang sama:\nitulah kombo, dan itulah permainannya.',
    howGo: 'MENGERTI',
    sure: 'MULAI ULANG?', sureSub: 'kamu kehilangan semua level dan bintang',
    yes: 'YA, HAPUS', no: 'BATAL'
  };

  D.ja = {
    loading: '読み込み中…', play: 'プレイ', resume: 'つづきから  ·  レベル {n}', menu: 'メニュー',
    daily: '今日のエコー', dailyTitle: '今日のエコー',
    dailySub: '全員が同じ盤面、深夜に切り替わり',
    tagline: 'すべての手はくり返す',
    level: 'レベル {n}', gems: 'ジェム', moves: '手数',
    beatIn: 'エコーまで {n}', beatNow: 'エコー!',
    pass: 'まつ', passHint: '待つと1手つかいます',
    rewrite: 'けす', rewriteHint: 'ボールをタップしてエコーを消す',
    noRewrite: '消せる回数がありません', combo: 'コンボ ×{n}',
    cleared: 'クリア!', failed: '手数ぎれ', inMoves: '{n} 手',
    starClear: '盤面をすべて消す', starMoves: '{n} 手以内でクリア',
    starCombo: '{n} のコンボを決める', youUsed: '使った手数 {n}', yourBest: '自己最高 ×{n}',
    next: 'つぎのレベル', retry: 'もういちど', restart: 'やり直す',
    share: '結果をコピー', copied: 'コピーしました — どこにでも貼れます',
    howTitle: 'あそびかた',
    how1: 'ボールをドラッグ。1マス動きます。',
    how2: '3手ごとに、動かしたすべてのボールが\n同じ手をくり返します。ずっと。',
    how3: 'ボールは同じ色のジェムを割ります。\n手数が尽きる前にすべて割りましょう。',
    how4: '同じ拍にそろえて当てる。\nそれがコンボ、それがこのゲームです。',
    howGo: 'わかった',
    sure: 'はじめからやり直す?', sureSub: 'すべてのレベルと星を失います',
    yes: 'はい、消します', no: 'キャンセル'
  };

  D.ko = {
    loading: '불러오는 중…', play: '플레이', resume: '이어하기  ·  레벨 {n}', menu: '메뉴',
    daily: '오늘의 에코', dailyTitle: '오늘의 에코',
    dailySub: '모두 같은 판, 자정에 바뀝니다',
    tagline: '모든 수는 되돌아온다',
    level: '레벨 {n}', gems: '보석', moves: '수',
    beatIn: '에코까지 {n}', beatNow: '에코!',
    pass: '기다리기', passHint: '기다리면 한 수를 씁니다',
    rewrite: '지우기', rewriteHint: '공을 눌러 에코를 지우세요',
    noRewrite: '지우기 횟수 없음', combo: '콤보 ×{n}',
    cleared: '클리어!', failed: '수를 다 썼습니다', inMoves: '{n}수',
    starClear: '판을 모두 비우기', starMoves: '{n}수 이하로 클리어',
    starCombo: '{n} 콤보 달성', youUsed: '사용한 수 {n}', yourBest: '최고 ×{n}',
    next: '다음 레벨', retry: '다시 하기', restart: '처음부터',
    share: '결과 복사', copied: '복사됨 — 어디든 붙여넣기',
    howTitle: '플레이 방법',
    how1: '공을 끌어보세요. 한 칸 움직입니다.',
    how2: '3턴마다 움직였던 모든 공이\n같은 수를 반복합니다. 계속.',
    how3: '공은 같은 색 보석을 깹니다.\n수가 떨어지기 전에 모두 깨세요.',
    how4: '여러 개를 같은 박자에 맞추세요.\n그것이 콤보이고, 그것이 이 게임입니다.',
    howGo: '알겠어요',
    sure: '처음부터 다시?', sureSub: '모든 레벨과 별을 잃습니다',
    yes: '네, 지웁니다', no: '취소'
  };

  D.zh = {
    loading: '加载中…', play: '开始', resume: '继续  ·  第 {n} 关', menu: '菜单',
    daily: '每日回声', dailyTitle: '每日回声',
    dailySub: '所有人同一局，午夜更新',
    tagline: '每一步都会回来',
    level: '第 {n} 关', gems: '宝石', moves: '步数',
    beatIn: '回声还有 {n}', beatNow: '回声!',
    pass: '等待', passHint: '等待要花一步',
    rewrite: '擦除', rewriteHint: '点一颗球，擦掉它的回声',
    noRewrite: '没有擦除次数了', combo: '连击 ×{n}',
    cleared: '通关!', failed: '步数用尽', inMoves: '用了 {n} 步',
    starClear: '清空整个棋盘', starMoves: '用 {n} 步以内通关',
    starCombo: '打出 {n} 连击', youUsed: '你用了 {n}', yourBest: '你的最佳 ×{n}',
    next: '下一关', retry: '再试一次', restart: '从头开始',
    share: '复制结果', copied: '已复制 — 想贴哪就贴哪',
    howTitle: '怎么玩',
    how1: '拖动一颗球，它走一格。',
    how2: '每 3 回合，你移动过的每颗球\n都会重复那一步。永远。',
    how3: '球会打碎同色的宝石。\n在步数用完前全部打碎。',
    how4: '让几颗球落在同一拍上：\n那就是连击，这就是这个游戏。',
    howGo: '明白了',
    sure: '从头开始?', sureSub: '你会失去所有关卡和星星',
    yes: '是的，清除', no: '取消'
  };

  D.vi = {
    loading: 'ĐANG TẢI…', play: 'CHƠI', resume: 'TIẾP TỤC  ·  MÀN {n}', menu: 'MENU',
    daily: 'TIẾNG VỌNG HÔM NAY', dailyTitle: 'TIẾNG VỌNG HÔM NAY',
    dailySub: 'cùng một bàn cho mọi người, đổi lúc nửa đêm',
    tagline: 'MỌI NƯỚC ĐI ĐỀU QUAY LẠI',
    level: 'MÀN {n}', gems: 'ĐÁ QUÝ', moves: 'LƯỢT',
    beatIn: 'TIẾNG VỌNG SAU {n}', beatNow: 'TIẾNG VỌNG!',
    pass: 'CHỜ', passHint: 'chờ tốn một lượt',
    rewrite: 'XÓA', rewriteHint: 'chạm vào một quả bóng để xóa tiếng vọng',
    noRewrite: 'HẾT LƯỢT XÓA', combo: 'COMBO ×{n}',
    cleared: 'HOÀN THÀNH!', failed: 'HẾT LƯỢT', inMoves: 'TRONG {n} LƯỢT',
    starClear: 'Dọn sạch cả bàn', starMoves: 'Dùng {n} lượt hoặc ít hơn',
    starCombo: 'Tạo combo {n}', youUsed: 'bạn đã dùng {n}',
    yourBest: 'tốt nhất của bạn ×{n}',
    next: 'MÀN TIẾP THEO', retry: 'THỬ LẠI', restart: 'CHƠI LẠI',
    share: 'SAO CHÉP KẾT QUẢ', copied: 'ĐÃ SAO CHÉP — dán vào đâu cũng được',
    howTitle: 'CÁCH CHƠI',
    how1: 'Kéo một quả bóng. Nó đi một ô.',
    how2: 'Cứ 3 lượt, MỌI quả bóng bạn đã di chuyển\nlặp lại nước đi đó. Mãi mãi.',
    how3: 'Bóng đập vỡ đá quý cùng màu.\nĐập hết trước khi hết lượt.',
    how4: 'Cho nhiều quả trùng vào cùng một nhịp:\nđó là combo, và đó là trò chơi.',
    howGo: 'ĐÃ HIỂU',
    sure: 'CHƠI LẠI TỪ ĐẦU?', sureSub: 'bạn sẽ mất mọi màn chơi và mọi ngôi sao',
    yes: 'CÓ, XÓA HẾT', no: 'HỦY'
  };

  D.th = {
    loading: 'กำลังโหลด…', play: 'เล่น', resume: 'เล่นต่อ  ·  ด่าน {n}', menu: 'เมนู',
    daily: 'เอคโค่ประจำวัน', dailyTitle: 'เอคโค่ประจำวัน',
    dailySub: 'กระดานเดียวกันสำหรับทุกคน เปลี่ยนตอนเที่ยงคืน',
    tagline: 'ทุกการเดินจะย้อนกลับมา',
    level: 'ด่าน {n}', gems: 'อัญมณี', moves: 'ตา',
    beatIn: 'เอคโค่ในอีก {n}', beatNow: 'เอคโค่!',
    pass: 'รอ', passHint: 'การรอใช้ไปหนึ่งตา',
    rewrite: 'ลบ', rewriteHint: 'แตะลูกบอลเพื่อลบเอคโค่ของมัน',
    noRewrite: 'ลบไม่ได้แล้ว', combo: 'คอมโบ ×{n}',
    cleared: 'เคลียร์แล้ว!', failed: 'ตาหมดแล้ว', inMoves: 'ใน {n} ตา',
    starClear: 'เคลียร์กระดานให้หมด', starMoves: 'ใช้ {n} ตาหรือน้อยกว่า',
    starCombo: 'ทำคอมโบ {n}', youUsed: 'คุณใช้ไป {n}', yourBest: 'ดีที่สุดของคุณ ×{n}',
    next: 'ด่านถัดไป', retry: 'ลองใหม่', restart: 'เริ่มใหม่',
    share: 'คัดลอกผล', copied: 'คัดลอกแล้ว — วางที่ไหนก็ได้',
    howTitle: 'วิธีเล่น',
    how1: 'ลากลูกบอล มันจะขยับหนึ่งช่อง',
    how2: 'ทุก 3 ตา ลูกบอลทุกลูกที่คุณขยับ\nจะเดินซ้ำแบบเดิม ตลอดไป',
    how3: 'ลูกบอลทุบอัญมณีสีเดียวกับตัวเอง\nทุบให้หมดก่อนตาจะหมด',
    how4: 'ทำให้หลายลูกลงจังหวะเดียวกัน\nนั่นคือคอมโบ และนั่นคือเกมนี้',
    howGo: 'เข้าใจแล้ว',
    sure: 'เริ่มใหม่ทั้งหมด?', sureSub: 'คุณจะเสียทุกด่านและทุกดาว',
    yes: 'ใช่ ลบเลย', no: 'ยกเลิก'
  };

  /* Rilevamento: si guarda solo il prefisso di due lettere, quindi "pt-BR" e
     "pt-PT" prendono lo stesso dizionario, e cosi "zh-CN" e "zh-TW" (cinese
     semplificato per entrambi). Tutto il resto ricade sull inglese. */
  var lang = 'en';
  try {
    var l = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
    var two = l.slice(0, 2);
    if (D[two]) lang = two;
  } catch (e) {}

  function fill(str, params) {
    if (!params) return str;
    return String(str).replace(/\{(\w+)\}/g, function (m, k) {
      return params[k] !== undefined ? params[k] : m;
    });
  }

  return {
    lang: lang,
    codes: Object.keys(D),
    // setLang serve al collaudo, che deve poter attraversare tutte le lingue.
    setLang: function (v) { if (D[v]) lang = v; return lang; },
    t: function (key, params) {
      var dict = D[lang] || D.en;
      var v = dict[key];
      if (v === undefined) v = D.en[key];
      return fill(v === undefined ? key : v, params);
    }
  };
})();
