// Dil desteği: Türkçe / İngilizce / Rusça. HTML'de data-i18n="anahtar" (metin), data-i18n-html="anahtar" (logo gibi
// işaretli metin), JS'te t('anahtar', { değişken }). İlk açılışta tarayıcı diline göre tr/ru/en seçilir; menüden değiştirilebilir.
// Oyun adı her dilde farklıdır: TR "Çiz & Pedalla — Kalem Obby", EN "Bike Obby Draw Pencil", RU "Вело Обби: Рисуй Карандашом".
// Not: Kiril harfler için index.html'de "Fredoka" ailesine M PLUS Rounded 1c yaması var (unicode-range).
const DICT = {
  tr: {
    title: 'Çiz & Pedalla — Kalem Obby', 'meta.desc': 'Kalemle yolunu çiz, bisikletinle obby dünyalarını geç — 3B HTML5 oyun',
    'logo.l1': '<b>ÇİZ</b> <i>&amp;</i> PEDALLA', 'logo.sub': 'KALEM OBBY',
    'bb.capp': 'CAPPADOCIA', 'bb.country': 'TÜRKİYE', 'banner.final': 'FİNAL',
    play: 'OYNA', market: 'Bisiklet Marketi', 'market.short': 'Market', sound: 'Ses', music: 'Müzik',
    daily: 'Günlük Ödül', wheel: 'Şans Çarkı', lang: 'Dil: Türkçe', ghost: 'Hayalet: Açık', 'ghost.off': 'Hayalet: Kapalı',
    'quality.auto': 'Kalite: Otomatik', 'quality.high': 'Kalite: Yüksek', 'quality.low': 'Kalite: Düşük', 'quality.is.high': 'yüksek', 'quality.is.low': 'düşük',
    'keys.pedal': 'pedal', 'keys.jump': 'zıpla', 'keys.draw': 'çiz', 'keys.mouse': 'Sol tık', 'keys.space': 'Boşluk', 'keys.pen': 'kalem', 'keys.eraser': 'silgi', 'keys.clear': 'temizle',
    'touch.pedal': 'pedal', 'touch.jump': 'zıpla', 'touch.draw': 'ekrana parmağınla çiz',
    'hud.menu': 'Menü', 'hud.map': 'Bölümler', 'hud.reset': 'Sıfırla', stage: 'Etap', 'stage.of': 'Etap {n}/{total}',
    'dead.title': 'Ups!', 'dead.sub': 'Hadi bir daha dene!', respawn: 'Tekrar Dene', skip: 'Engeli Geç',
    'menu.title': 'Duraklatıldı', resume: 'Devam Et', restart: 'Bölümü Baştan Başlat', 'clear.warn': 'Tüm kayıtlı ilerlemeyi siler:', clear: 'Verileri Sil',
    'chapters.title': 'Dünyalar', 'ch.sky': 'Gökyüzü', 'ch.cappadocia': 'Kapadokya', 'ch.ice': 'Buz Dağı', 'ch.n': 'Bölüm {n}',
    'hello.sky': 'Hadi başlayalım!', 'hello.cappadocia': 'Kapadokya\'ya hoş geldin!', 'hello.ice': 'Buz Dağı\'na hoş geldin! Dikkat, kaygan!',
    'continue.saved': 'Kaldığın yerden devam!', new: 'YENİ!',
    'win.title': 'Dünya Tamamlandı!', again: 'Tekrar Oyna', next: 'Sonraki Dünya',
    'stage.done': 'Etap {n} Tamam!', 'stage.continue': 'Devam', 'stage.best': 'En iyi: {t}', 'stage.record': 'YENİ REKOR!', 'stage.final': 'FİNAL ETABI!',
    'chest.title': 'Ödül Sandığı', 'chest.offer1': 'Kısa bir reklam izle,', 'chest.offer2': 'altın kazan!', 'chest.watch': 'İzle ve +{n} Kazan', 'chest.no': 'Hayır, teşekkürler', 'chest.label': 'Ödül sandığı',
    'ad.tag': 'REKLAM', 'ad.demo': 'DEMO REKLAM ALANI', 'ad.line': 'Yeni bisikletler Markette!', 'ad.sub': 'Gerçek reklam ağı bağlandığında burada reklam oynatılır.', 'ad.close': 'Kapat ×', 'ad.fail': 'Reklam yarıda kaldı',
    'mk.title': 'MARKET', 'tab.bikes': 'Bisikletler', 'tab.pens': 'Kalemler', 'tab.outfits': 'Kostümler', 'tab.trails': 'İzler',
    buy: 'Satın Al', select: 'Seç', selected: 'Seçili ✓', owned: 'SENDE', 'sel.tag': 'SEÇİLİ', 'need.coins': '{n} altın daha lazım!', 'need.stars': '{n} yıldız daha lazım!', 'got.item': '{name} senin!',
    'st.speed': 'Hız', 'st.accel': 'Hızlanma', 'st.jump': 'Zıplama', 'st.grip': 'Tutuş',
    'daily.title': 'Günlük Ödül', 'daily.day': '{n}. Gün', 'daily.claim': 'Al', 'daily.claim2x': '2 Kat Al', 'daily.done': 'Yarın yine gel!',
    'wheel.title': 'Şans Çarkı', 'wheel.spin': 'Çevir (Bedava)', 'wheel.spinAd': 'Reklamla Çevir', 'wheel.won': 'Kazandın: {prize}', 'wheel.tomorrow': 'Bedava çevirme yarın yenilenir',
    'load.title': 'Yükleniyor…', 'tip.1': 'İpucu: Beyaz noktalar nereye çizeceğini gösterir.', 'tip.2': 'İpucu: Sandığın yanında 3 saniye dur, ödülü aç!', 'tip.3': 'İpucu: Silgi çizgiyi siler ve mürekkebini geri verir.', 'tip.4': 'İpucu: Yıldızlarla markette kostüm alabilirsin.', 'tip.5': 'İpucu: Hayalet bisiklet en iyi süreni gösterir. Onu geç!',
    'ink.empty': 'Mürekkep bitti!', 'coins.plus': '+{n} Altın!', 'hand.draw': 'Buraya çiz!',
    // dünya etiketleri (dokunmatik sürümü _t)
    'lb.bridge': 'Sol tık basılı tut ve ÇİZ!', 'lb.bridge_t': 'Parmağınla boşluğa ÇİZ!', 'lb.jumps': 'Zıpla! W / Boşluk', 'lb.jumps_t': 'Zıpla! Yukarı oka bas',
    'lb.wallRamp': 'Rampa çiz!', 'lb.pit': 'Kırmızıya dokunma, çiz!', 'lb.stairs': 'Basamaklardan zıpla!', 'lb.ghost': 'Hayalet bloklar! Hızlı geç',
    'lb.rampSpring': 'Trambolin!', 'lb.springUp': 'Trambolinle zıpla!', 'lb.slide': 'Uzun kaydırak çiz!', 'lb.mover': 'Hareketli platform!',
    'lb.tunnel': 'Tavan alçak, zıplama → çiz!', 'lb.wallJump': 'Rampa çiz, üstünden uç!', 'lb.drop': 'Aşağı in!', 'lb.killBlocks': 'Kırmızı bloğun üstünden zıpla!',
    'lb.balloonLift': 'Kapı açılınca sepete bin!', 'lb.gondolaLift': 'Kapı açılınca teleferiğe bin!', 'lb.icyRun': 'Buz kaygan! Kırmızıdan zıpla',
    'lb.laser': 'Lazer sönünce geç!', 'lb.updraft': 'Sıcak hava seni uçuracak, hızlan!', 'lb.crumble': 'Buz köprü çöküyor, durma!', 'lb.finale': 'FİNAL!',
    // bisikletler
    'bike.classic': 'Klasik Şehir', 'bike.classic.d': 'Kırmızı kadro, beyaz çamurluk ve ön sepet. Her işe yarar!',
    'bike.bmx': 'Şimşek BMX', 'bike.bmx.d': 'Küçük mag jantlar, kalın lastikler, ayak pimleri. En yükseğe o zıplar!',
    'bike.mtb': 'Dağ Kaplanı', 'bike.mtb.d': 'Amortisörlü çatal, arka şok, dişli lastikler ve disk fren. Yol tutuşu süper.',
    'bike.road': 'Rüzgar Yarışçısı', 'bike.road.d': 'İnce lastikler, derin jantlar ve koç boynuzu gidon. Düzlükte uçar!',
    'bike.cruiser': 'Pembe Chopper', 'bike.cruiser.d': 'Uzun çatal, muz sele, yüksek gidon, beyaz yanaklı lastikler ve püsküller!',
    'bike.fat': 'Kar Canavarı', 'bike.fat.d': 'Dev şişman lastikler buzda bile kaymaz. Arka bagaj ve çamurluklar dahil.',
    'bike.neon': 'Neon Elektrik', 'bike.neon.d': 'Parlayan jantlar, batarya ve far. Geleceğin bisikleti: hızlı ve güçlü!',
    'bike.pencil': 'Altın Kalem', 'bike.pencil.d': 'Kadrosu dev kalemlerden! Silgi sele, silgi lastikler. En iyisi bu.',
    // kalemler
    'pen.classic': 'Sarı Kalem', 'pen.classic.d': 'Klasik sarı-turuncu çizgi.',
    'pen.rainbow': 'Gökkuşağı Kalem', 'pen.rainbow.d': 'Her çizgi gökkuşağı renklerinde parlar.',
    'pen.jelly': 'Jöle Kalem', 'pen.jelly.d': 'Pembe jöle çizgi: üstüne düşünce hoplatır!',
    'pen.neon': 'Neon Kalem', 'pen.neon.d': 'Karanlıkta bile parlayan camgöbeği ışık çizgisi.',
    // kostümler
    'fit.noob': 'Klasik Noob', 'fit.noob.d': 'Sarı ten, mavi tişört, yeşil pantolon.',
    'fit.ninja': 'Ninja', 'fit.ninja.d': 'Siyah kıyafet ve kırmızı alın bandı.',
    'fit.cowboy': 'Kovboy', 'fit.cowboy.d': 'Kovboy şapkası, yelek ve kot.',
    'fit.pirate': 'Korsan', 'fit.pirate.d': 'Çizgili tişört, kırmızı bandana, göz bandı.',
    'fit.royal': 'Kral', 'fit.royal.d': 'Altın taç ve mor pelerin.',
    'fit.astro': 'Astronot', 'fit.astro.d': 'Beyaz uzay giysisi ve cam kask.',
    'fit.hero': 'Süper Kahraman', 'fit.hero.d': 'Kırmızı kostüm, mavi pelerin, maske.',
    'fit.robot': 'Robot', 'fit.robot.d': 'Gümüş gövde ve anten. Bip bop!',
    // izler
    'trail.none': 'İz Yok', 'trail.none.d': 'Sade sürüş.',
    'trail.rainbow': 'Gökkuşağı İzi', 'trail.rainbow.d': 'Arka tekerden renk renk kıvılcımlar.',
    'trail.fire': 'Ateş İzi', 'trail.fire.d': 'Turuncu alevler saçarak git!',
    'trail.stars': 'Yıldız İzi', 'trail.stars.d': 'Parlak sarı yıldızcıklar.',
    'trail.hearts': 'Kalp İzi', 'trail.hearts.d': 'Pembe kalpler uçuşsun.',
    'trail.snow': 'Kar İzi', 'trail.snow.d': 'Beyaz kar taneleri.',
  },
  en: {
    title: 'Bike Obby Draw Pencil', 'meta.desc': 'Draw your path with a pencil and ride your bike through obby worlds — a 3D HTML5 game',
    'logo.l1': '<b>BIKE</b> <i>OBBY</i>', 'logo.sub': 'DRAW PENCIL',
    'bb.capp': 'CAPPADOCIA', 'bb.country': 'TÜRKİYE', 'banner.final': 'FINAL',
    play: 'PLAY', market: 'Bike Shop', 'market.short': 'Shop', sound: 'Sound', music: 'Music',
    daily: 'Daily Reward', wheel: 'Lucky Wheel', lang: 'Language: English', ghost: 'Ghost: On', 'ghost.off': 'Ghost: Off',
    'quality.auto': 'Quality: Auto', 'quality.high': 'Quality: High', 'quality.low': 'Quality: Low', 'quality.is.high': 'high', 'quality.is.low': 'low',
    'keys.pedal': 'pedal', 'keys.jump': 'jump', 'keys.draw': 'draw', 'keys.mouse': 'Left click', 'keys.space': 'Space', 'keys.pen': 'pen', 'keys.eraser': 'eraser', 'keys.clear': 'clear',
    'touch.pedal': 'pedal', 'touch.jump': 'jump', 'touch.draw': 'draw with your finger',
    'hud.menu': 'Menu', 'hud.map': 'Worlds', 'hud.reset': 'Reset', stage: 'Stage', 'stage.of': 'Stage {n}/{total}',
    'dead.title': 'Oops!', 'dead.sub': 'Give it another try!', respawn: 'Try Again', skip: 'Skip Obstacle',
    'menu.title': 'Paused', resume: 'Resume', restart: 'Restart World', 'clear.warn': 'Deletes all saved progress:', clear: 'Delete Data',
    'chapters.title': 'Worlds', 'ch.sky': 'Sky Park', 'ch.cappadocia': 'Cappadocia', 'ch.ice': 'Ice Mountain', 'ch.n': 'World {n}',
    'hello.sky': 'Let\'s go!', 'hello.cappadocia': 'Welcome to Cappadocia!', 'hello.ice': 'Welcome to Ice Mountain! Careful, it\'s slippery!',
    'continue.saved': 'Continuing where you left off!', new: 'NEW!',
    'win.title': 'World Complete!', again: 'Play Again', next: 'Next World',
    'stage.done': 'Stage {n} Clear!', 'stage.continue': 'Continue', 'stage.best': 'Best: {t}', 'stage.record': 'NEW RECORD!', 'stage.final': 'FINAL STAGE!',
    'chest.title': 'Reward Chest', 'chest.offer1': 'Watch a short ad,', 'chest.offer2': 'coins!', 'chest.watch': 'Watch & Get +{n}', 'chest.no': 'No, thanks', 'chest.label': 'Reward chest',
    'ad.tag': 'AD', 'ad.demo': 'DEMO AD SPACE', 'ad.line': 'New bikes in the Shop!', 'ad.sub': 'A real ad plays here once an ad network is connected.', 'ad.close': 'Close ×', 'ad.fail': 'Ad was not completed',
    'mk.title': 'SHOP', 'tab.bikes': 'Bikes', 'tab.pens': 'Pens', 'tab.outfits': 'Outfits', 'tab.trails': 'Trails',
    buy: 'Buy', select: 'Select', selected: 'Selected ✓', owned: 'OWNED', 'sel.tag': 'SELECTED', 'need.coins': 'You need {n} more coins!', 'need.stars': 'You need {n} more stars!', 'got.item': '{name} is yours!',
    'st.speed': 'Speed', 'st.accel': 'Accel', 'st.jump': 'Jump', 'st.grip': 'Grip',
    'daily.title': 'Daily Reward', 'daily.day': 'Day {n}', 'daily.claim': 'Claim', 'daily.claim2x': 'Claim 2x', 'daily.done': 'Come back tomorrow!',
    'wheel.title': 'Lucky Wheel', 'wheel.spin': 'Spin (Free)', 'wheel.spinAd': 'Spin with Ad', 'wheel.won': 'You won: {prize}', 'wheel.tomorrow': 'Free spin refreshes tomorrow',
    'load.title': 'Loading…', 'tip.1': 'Tip: White dots show where to draw.', 'tip.2': 'Tip: Stand next to a chest for 3 seconds to open it!', 'tip.3': 'Tip: The eraser removes a line and refunds its ink.', 'tip.4': 'Tip: Buy outfits with stars in the Shop.', 'tip.5': 'Tip: The ghost bike shows your best time. Beat it!',
    'ink.empty': 'Out of ink!', 'coins.plus': '+{n} Coins!', 'hand.draw': 'Draw here!',
    'lb.bridge': 'Hold left click and DRAW!', 'lb.bridge_t': 'DRAW across the gap with your finger!', 'lb.jumps': 'Jump! W / Space', 'lb.jumps_t': 'Jump! Tap the up arrow',
    'lb.wallRamp': 'Draw a ramp!', 'lb.pit': 'Don\'t touch red, draw!', 'lb.stairs': 'Jump up the steps!', 'lb.ghost': 'Ghost blocks! Go fast',
    'lb.rampSpring': 'Trampoline!', 'lb.springUp': 'Bounce on the trampoline!', 'lb.slide': 'Draw a long slide!', 'lb.mover': 'Moving platform!',
    'lb.tunnel': 'Low ceiling, don\'t jump → draw!', 'lb.wallJump': 'Draw a ramp and fly over!', 'lb.drop': 'Drop down!', 'lb.killBlocks': 'Jump over the red block!',
    'lb.balloonLift': 'Board the basket when the gate opens!', 'lb.gondolaLift': 'Board the cable car when the gate opens!', 'lb.icyRun': 'Slippery ice! Jump the red',
    'lb.laser': 'Go when the laser is off!', 'lb.updraft': 'Hot air lifts you, speed up!', 'lb.crumble': 'The ice bridge crumbles, keep going!', 'lb.finale': 'FINALE!',
    'bike.classic': 'City Classic', 'bike.classic.d': 'Red frame, white fender and a front basket. Good at everything!',
    'bike.bmx': 'Lightning BMX', 'bike.bmx.d': 'Small mag wheels, fat tires, foot pegs. Jumps the highest!',
    'bike.mtb': 'Mountain Tiger', 'bike.mtb.d': 'Suspension fork, rear shock, knobby tires and disc brakes. Super grip.',
    'bike.road': 'Wind Racer', 'bike.road.d': 'Thin tires, deep rims and drop bars. Flies on the flat!',
    'bike.cruiser': 'Pink Chopper', 'bike.cruiser.d': 'Long fork, banana seat, high bars, whitewall tires and tassels!',
    'bike.fat': 'Snow Monster', 'bike.fat.d': 'Giant fat tires grip even on ice. Rear rack and fenders included.',
    'bike.neon': 'Neon Electric', 'bike.neon.d': 'Glowing rims, battery and headlight. Fast and strong!',
    'bike.pencil': 'Golden Pencil', 'bike.pencil.d': 'A frame made of giant pencils! Eraser seat and tires. The best.',
    'pen.classic': 'Yellow Pen', 'pen.classic.d': 'The classic yellow-orange line.',
    'pen.rainbow': 'Rainbow Pen', 'pen.rainbow.d': 'Every line shines in rainbow colors.',
    'pen.jelly': 'Jelly Pen', 'pen.jelly.d': 'Pink jelly line: bounces you when you land on it!',
    'pen.neon': 'Neon Pen', 'pen.neon.d': 'A glowing cyan light line.',
    'fit.noob': 'Classic Noob', 'fit.noob.d': 'Yellow skin, blue shirt, green pants.',
    'fit.ninja': 'Ninja', 'fit.ninja.d': 'Black outfit with a red headband.',
    'fit.cowboy': 'Cowboy', 'fit.cowboy.d': 'Cowboy hat, vest and jeans.',
    'fit.pirate': 'Pirate', 'fit.pirate.d': 'Striped shirt, red bandana, eye patch.',
    'fit.royal': 'King', 'fit.royal.d': 'Golden crown and purple cape.',
    'fit.astro': 'Astronaut', 'fit.astro.d': 'White space suit and glass helmet.',
    'fit.hero': 'Superhero', 'fit.hero.d': 'Red suit, blue cape and mask.',
    'fit.robot': 'Robot', 'fit.robot.d': 'Silver body and antenna. Beep boop!',
    'trail.none': 'No Trail', 'trail.none.d': 'Plain riding.',
    'trail.rainbow': 'Rainbow Trail', 'trail.rainbow.d': 'Colorful sparks from the rear wheel.',
    'trail.fire': 'Fire Trail', 'trail.fire.d': 'Ride leaving orange flames!',
    'trail.stars': 'Star Trail', 'trail.stars.d': 'Shiny little yellow stars.',
    'trail.hearts': 'Heart Trail', 'trail.hearts.d': 'Pink hearts flying.',
    'trail.snow': 'Snow Trail', 'trail.snow.d': 'White snowflakes.',
  },
  ru: {
    title: 'Вело Обби: Рисуй Карандашом', 'meta.desc': 'Рисуй путь карандашом и проезжай обби-миры на велосипеде — 3D HTML5 игра',
    'logo.l1': '<b>ВЕЛО</b> <i>ОББИ</i>', 'logo.sub': 'РИСУЙ КАРАНДАШОМ',
    'bb.capp': 'КАППАДОКИЯ', 'bb.country': 'ТУРЦИЯ', 'banner.final': 'ФИНАЛ',
    play: 'ИГРАТЬ', market: 'Магазин велосипедов', 'market.short': 'Магазин', sound: 'Звук', music: 'Музыка',
    daily: 'Ежедневная награда', wheel: 'Колесо удачи', lang: 'Язык: Русский', ghost: 'Призрак: Вкл', 'ghost.off': 'Призрак: Выкл',
    'quality.auto': 'Качество: Авто', 'quality.high': 'Качество: Высокое', 'quality.low': 'Качество: Низкое', 'quality.is.high': 'высокое', 'quality.is.low': 'низкое',
    'keys.pedal': 'педали', 'keys.jump': 'прыжок', 'keys.draw': 'рисовать', 'keys.mouse': 'ЛКМ', 'keys.space': 'Пробел', 'keys.pen': 'карандаш', 'keys.eraser': 'ластик', 'keys.clear': 'стереть',
    'touch.pedal': 'педали', 'touch.jump': 'прыжок', 'touch.draw': 'рисуй пальцем по экрану',
    'hud.menu': 'Меню', 'hud.map': 'Миры', 'hud.reset': 'Сброс', stage: 'Этап', 'stage.of': 'Этап {n}/{total}',
    'dead.title': 'Упс!', 'dead.sub': 'Попробуй ещё раз!', respawn: 'Ещё раз', skip: 'Пропустить',
    'menu.title': 'Пауза', resume: 'Продолжить', restart: 'Начать мир заново', 'clear.warn': 'Удаляет весь сохранённый прогресс:', clear: 'Удалить данные',
    'chapters.title': 'Миры', 'ch.sky': 'Небесный парк', 'ch.cappadocia': 'Каппадокия', 'ch.ice': 'Ледяная гора', 'ch.n': 'Мир {n}',
    'hello.sky': 'Поехали!', 'hello.cappadocia': 'Добро пожаловать в Каппадокию!', 'hello.ice': 'Добро пожаловать на Ледяную гору! Осторожно, скользко!',
    'continue.saved': 'Продолжаем с того же места!', new: 'НОВОЕ!',
    'win.title': 'Мир пройден!', again: 'Играть снова', next: 'Следующий мир',
    'stage.done': 'Этап {n} пройден!', 'stage.continue': 'Дальше', 'stage.best': 'Рекорд: {t}', 'stage.record': 'НОВЫЙ РЕКОРД!', 'stage.final': 'ФИНАЛЬНЫЙ ЭТАП!',
    'chest.title': 'Сундук с наградой', 'chest.offer1': 'Посмотри короткую рекламу,', 'chest.offer2': 'получи монеты!', 'chest.watch': 'Смотреть и получить +{n}', 'chest.no': 'Нет, спасибо', 'chest.label': 'Сундук с наградой',
    'ad.tag': 'РЕКЛАМА', 'ad.demo': 'МЕСТО ДЛЯ РЕКЛАМЫ', 'ad.line': 'Новые велосипеды в Магазине!', 'ad.sub': 'Здесь будет реклама, когда подключится рекламная сеть.', 'ad.close': 'Закрыть ×', 'ad.fail': 'Реклама не досмотрена',
    'mk.title': 'МАГАЗИН', 'tab.bikes': 'Велосипеды', 'tab.pens': 'Карандаши', 'tab.outfits': 'Костюмы', 'tab.trails': 'Следы',
    buy: 'Купить', select: 'Выбрать', selected: 'Выбрано ✓', owned: 'ТВОЁ', 'sel.tag': 'ВЫБРАНО', 'need.coins': 'Нужно ещё {n} монет!', 'need.stars': 'Нужно ещё {n} звёзд!', 'got.item': '{name} — теперь у тебя!',
    'st.speed': 'Скорость', 'st.accel': 'Разгон', 'st.jump': 'Прыжок', 'st.grip': 'Сцепление',
    'daily.title': 'Ежедневная награда', 'daily.day': 'День {n}', 'daily.claim': 'Забрать', 'daily.claim2x': 'Забрать x2', 'daily.done': 'Возвращайся завтра!',
    'wheel.title': 'Колесо удачи', 'wheel.spin': 'Крутить (бесплатно)', 'wheel.spinAd': 'Крутить за рекламу', 'wheel.won': 'Выигрыш: {prize}', 'wheel.tomorrow': 'Бесплатное вращение обновится завтра',
    'load.title': 'Загрузка…', 'tip.1': 'Совет: белые точки показывают, где рисовать.', 'tip.2': 'Совет: постой у сундука 3 секунды, чтобы открыть его!', 'tip.3': 'Совет: ластик стирает линию и возвращает чернила.', 'tip.4': 'Совет: покупай костюмы за звёзды в Магазине.', 'tip.5': 'Совет: призрак показывает твоё лучшее время. Обгони его!',
    'ink.empty': 'Чернила закончились!', 'coins.plus': '+{n} монет!', 'hand.draw': 'Рисуй здесь!',
    // dünya etiketleri (dokunmatik sürümü _t)
    'lb.bridge': 'Зажми ЛКМ и РИСУЙ!', 'lb.bridge_t': 'НАРИСУЙ мост пальцем!', 'lb.jumps': 'Прыгай! W / Пробел', 'lb.jumps_t': 'Прыгай! Жми стрелку вверх',
    'lb.wallRamp': 'Нарисуй рампу!', 'lb.pit': 'Не касайся красного, рисуй!', 'lb.stairs': 'Прыгай по ступенькам!', 'lb.ghost': 'Блоки-призраки! Проезжай быстро',
    'lb.rampSpring': 'Батут!', 'lb.springUp': 'Прыгай на батуте!', 'lb.slide': 'Нарисуй длинную горку!', 'lb.mover': 'Движущаяся платформа!',
    'lb.tunnel': 'Низкий потолок — не прыгай, рисуй!', 'lb.wallJump': 'Нарисуй рампу и перелети!', 'lb.drop': 'Спускайся вниз!', 'lb.killBlocks': 'Перепрыгни красный блок!',
    'lb.balloonLift': 'Садись в корзину, когда откроются ворота!', 'lb.gondolaLift': 'Садись в кабинку, когда откроются ворота!', 'lb.icyRun': 'Скользкий лёд! Перепрыгивай красное',
    'lb.laser': 'Проезжай, когда лазер погас!', 'lb.updraft': 'Горячий воздух поднимет тебя — разгонись!', 'lb.crumble': 'Ледяной мост рушится — не останавливайся!', 'lb.finale': 'ФИНАЛ!',
    // bisikletler
    'bike.classic': 'Городской классик', 'bike.classic.d': 'Красная рама, белое крыло и корзинка спереди. Хорош во всём!',
    'bike.bmx': 'Молния BMX', 'bike.bmx.d': 'Маленькие литые диски, толстые шины, пеги. Прыгает выше всех!',
    'bike.mtb': 'Горный тигр', 'bike.mtb.d': 'Вилка с амортизатором, задний амортизатор, зубастые шины и дисковые тормоза. Супер-сцепление.',
    'bike.road': 'Гонщик ветра', 'bike.road.d': 'Узкие шины, высокие обода и руль-баран. Летит по прямой!',
    'bike.cruiser': 'Розовый чоппер', 'bike.cruiser.d': 'Длинная вилка, седло-банан, высокий руль, белые шины и кисточки!',
    'bike.fat': 'Снежный монстр', 'bike.fat.d': 'Огромные толстые шины не скользят даже на льду. Багажник и крылья в комплекте.',
    'bike.neon': 'Неоновый электро', 'bike.neon.d': 'Светящиеся обода, батарея и фара. Велосипед будущего: быстрый и мощный!',
    'bike.pencil': 'Золотой карандаш', 'bike.pencil.d': 'Рама из гигантских карандашей! Седло-ластик и шины-ластики. Лучший из всех.',
    // kalemler
    'pen.classic': 'Жёлтый карандаш', 'pen.classic.d': 'Классическая жёлто-оранжевая линия.',
    'pen.rainbow': 'Радужный карандаш', 'pen.rainbow.d': 'Каждая линия сияет цветами радуги.',
    'pen.jelly': 'Желейный карандаш', 'pen.jelly.d': 'Розовая желейная линия: подбрасывает при приземлении!',
    'pen.neon': 'Неоновый карандаш', 'pen.neon.d': 'Светящаяся голубая линия — видна даже в темноте.',
    // kostümler
    'fit.noob': 'Классический нуб', 'fit.noob.d': 'Жёлтая кожа, синяя футболка, зелёные штаны.',
    'fit.ninja': 'Ниндзя', 'fit.ninja.d': 'Чёрный костюм и красная повязка.',
    'fit.cowboy': 'Ковбой', 'fit.cowboy.d': 'Ковбойская шляпа, жилет и джинсы.',
    'fit.pirate': 'Пират', 'fit.pirate.d': 'Полосатая футболка, красная бандана, повязка на глазу.',
    'fit.royal': 'Король', 'fit.royal.d': 'Золотая корона и фиолетовый плащ.',
    'fit.astro': 'Космонавт', 'fit.astro.d': 'Белый скафандр и стеклянный шлем.',
    'fit.hero': 'Супергерой', 'fit.hero.d': 'Красный костюм, синий плащ и маска.',
    'fit.robot': 'Робот', 'fit.robot.d': 'Серебряный корпус и антенна. Бип-боп!',
    // izler
    'trail.none': 'Без следа', 'trail.none.d': 'Просто езда.',
    'trail.rainbow': 'Радужный след', 'trail.rainbow.d': 'Разноцветные искры из заднего колеса.',
    'trail.fire': 'Огненный след', 'trail.fire.d': 'Оставляй за собой оранжевое пламя!',
    'trail.stars': 'Звёздный след', 'trail.stars.d': 'Блестящие жёлтые звёздочки.',
    'trail.hearts': 'Сердечный след', 'trail.hearts.d': 'Летящие розовые сердечки.',
    'trail.snow': 'Снежный след', 'trail.snow.d': 'Белые снежинки.',
  },
};

export const LANGS = ['tr', 'en', 'ru'];

let lang = 'tr';
export const getLang = () => lang;
export function setLang(l) { lang = DICT[l] ? l : 'tr'; document.documentElement.lang = lang; applyDom(); }
export const detectLang = () => {
  const n = (navigator.language || 'en').toLowerCase();
  return n.startsWith('tr') ? 'tr' : n.startsWith('ru') ? 'ru' : 'en';
};

export function t(key, vars) {
  let s = DICT[lang][key] ?? DICT.en[key] ?? DICT.tr[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
  return s;
}
export const has = (key) => key in DICT[lang] || key in DICT.en || key in DICT.tr;

// data-i18n="anahtar" → metin; data-i18n-html="anahtar" → innerHTML (yalnız logo gibi sözlükteki güvenli işaretleme);
// data-i18n-aria="anahtar" → aria-label. Sekme başlığı ve açıklaması da dile uyar.
export function applyDom(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  root.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  document.title = t('title');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.desc'));
}
