// Reklam çekirdeği — sağlayıcıdan bağımsız (Moto Extreme'den alındı; gerçek portal SDK'larıyla ölçülmüş).
// Portal adı, SDK adresi ve oyun kimliği YALNIZ js/portal/<portal>.js adaptöründe durur.
//
// Kurallar (sahibinin isteği):
//  - Reklam çıkınca oyun durur ve susar; bitince kaldığı yerden devam eder, ses geri gelir.
//  - Reklam gelmezse / yüklenmezse / başlamazsa oyun HİÇ durmaz, oyuncu kaldığı yerden oynar.
//  - Ödül yalnızca reklam sonuna kadar izlendiyse verilir; aksi hâlde verilmez.
//  - Ekrana "reklam yükleniyor" gibi hiçbir şey eklenmez. Oyun tarafında süre/sıklık kapısı yok.
//
// Adaptör sözleşmesi (varsayılan dışa aktarım):
//   id                       portal adı
//   attach(core)             mantığı bağla (SDK betiği yüklemeden; testler de bunu kullanır)
//   load()                   gerçek SDK betiğini sayfaya ekle
//   available()              SDK kullanılabilir mi
//   interstitial(etiket)     geçiş reklamı iste (sonucu beklenmez) → true: istek gitti; etiket = düğme kimliği
//   LAST_RESORT_MS           (isteğe bağlı) reklam açıkken çekirdeğin son çare süresi
//   rewarded() → Promise<bool>  true YALNIZ reklam sonuna kadar izlendiyse
//   event(e)                 SDK olay kanalı ({ name, message })
//   onRelease()              çekirdek oyunu bıraktı (olay ya da emniyet ağıyla) — süren ödüllüyü sonuçlandır
//   abandon()                çekirdek süren ödüllüyü "açılmadı" diye kapattı — iç durumu temizle
// Adaptör çekirdeği şöyle kullanır: core.hold() (reklam ekranda), core.release() (bitti),
// core.note(ad) (gelen her olay adı; reklamın gerçekten oynadığını anlamak için),
// core.adOnScreen() (duraklatma olayı vermeyen SDK'lar için; ölçülemiyorsa false).

const now = () => performance.now();
let hooks = { pause() { }, resume() { } };
let adapter = null;
let frozen = false, frozenAt = 0, lastSeen = 0;
let adActivity = false;   // durdurulduktan sonra gerçek reklam olayı geldi mi (IMPRESSION, STARTED, çeyrekler…)
let req = null;           // süren ödüllü istek
let watchdog = 0;

// IMA reklam olayları: portal SDK'ları bunları onEvent'e iletiyor (kaynaklarından okundu).
const AD_ACTIVITY = new Set(['LOADED', 'IMPRESSION', 'STARTED', 'FIRST_QUARTILE', 'MIDPOINT', 'THIRD_QUARTILE',
  'COMPLETE', 'SKIPPABLE_STATE_CHANGED', 'AD_METADATA', 'DURATION_CHANGE', 'PAUSED', 'RESUMED', 'CLICK',
  'INTERACTION', 'VOLUME_CHANGED', 'VOLUME_MUTED', 'LINEAR_CHANGED', 'SKIPPED', 'USER_CLOSE']);

// Reklam gerçekten ekranda mı? YALNIZ "sahipsiz duraklatma" emniyet ağında kullanılır; tek başına oyunu
// asla başlatmaz. Oyunun arayüzü #app içinde; SDK'lar kaplarını body'ye ekler.
// Tuzak (ölçüldü): sayfa arka plandayken SDK'nın opaklık geçişi ve setTimeout'u donar; reklam oynarken
// kap opacity 0 okunur. Bu yüzden document.hidden iken ölçüm "bilinmiyor" sayılır.
function shown(el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    const st = getComputedStyle(n);
    // Satır içi opacity HEDEFİNİ de say (ölçüldü, Brookhaven): SDK opaklığı CSS geçişiyle açıyor;
    // geçiş donunca hesaplanan değer 0 kalıyor ama style.opacity hedefi 1 — reklam aslında ekranda.
    const inline = n.style && n.style.opacity !== '' ? +n.style.opacity : 0;
    if (st.display === 'none' || st.visibility === 'hidden' || Math.max(+st.opacity, inline) < 0.05) return false;
  }
  return true;
}
function viewRect(el) {
  const r = el.getBoundingClientRect();
  return {
    w: Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)),
    h: Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)),
  };
}
function coversScreen(el, frac) {
  const { w, h } = viewRect(el);
  return w * h >= frac * innerWidth * innerHeight;
}
// Olaysız görsel reklamlar (ölçüldü, HoleCraft: 300×600 AdX iframe) "ekranın %20'si" ölçütünü masaüstünde
// kaçırıyor: ekran içinde ≥250×250 görünen medya da reklam sayılır (ekran dışına itilmiş boş kap sayılmaz).
function bigEnough(el) {
  const { w, h } = viewRect(el);
  return w >= 250 && h >= 250;
}
function opaque(el) {
  const m = getComputedStyle(el).backgroundColor.match(/rgba?\(([^)]+)\)/);
  if (!m) return false;
  const p = m[1].split(',').map(Number);
  return p.length < 4 || p[3] > 0.3;
}
function defaultAdOnScreen() {
  if (!document.body || !innerWidth || !innerHeight) return false;
  for (const root of document.body.children) {
    if (root.id === 'app' || /^(SCRIPT|STYLE|LINK|svg)$/i.test(root.tagName)) continue;
    const els = [root, ...root.querySelectorAll('*')].slice(0, 300);
    for (const el of els) {
      const media = /^(IFRAME|VIDEO|CANVAS|IMG)$/.test(el.tagName);
      if (!(media ? (coversScreen(el, 0.2) || bigEnough(el)) : (coversScreen(el, 0.5) && opaque(el)))) continue;
      if (shown(el)) return true;
    }
  }
  return false;
}

function settle(ok) {
  const r = req;
  if (!r || r.done) return;
  r.done = true; req = null;
  r.resolve(!!ok);
}

const core = {
  hold() {
    if (req) req.started = true;
    if (frozen) return;
    frozen = true; frozenAt = lastSeen = now(); adActivity = false;
    try { hooks.pause(); } catch (e) { console.error(e); }
  },
  release() {
    if (!frozen) return;
    frozen = false;
    try { hooks.resume(); } catch (e) { console.error(e); }
    try { adapter && adapter.onRelease && adapter.onRelease(); } catch (e) { console.error(e); }
  },
  adOnScreen() {
    return !document.hidden && innerWidth > 0 && innerHeight > 0 && Ads._adOnScreen();
  },
  note(name) {
    Ads.log.push(name); if (Ads.log.length > 60) Ads.log.shift();
    if (frozen && AD_ACTIVITY.has(name)) adActivity = true;
  },
  get frozen() { return frozen; },
};

// Emniyet ağı. Reklam AÇILDIKTAN sonra oyunu yalnız SDK'nın "bitti" olayı başlatır; süre ya da görünürlük
// tahminiyle erken başlatmak oyunu ekrandaki reklamın altında akıtır ve izlenen ödülü düşürür.
// İstisna "sahipsiz duraklatma": SDK durdurdu ama ardından hiçbir reklam olayı gelmedi VE ekranda ölçülebilir
// biçimde reklam yok (geç gelen olay, yüklenemeyen reklam) → oyun donmasın, RELEASE_MS sonra devam.
function tickWatchdog() {
  const t = now();
  const measurable = !document.hidden && innerWidth > 0 && innerHeight > 0;
  if (!measurable || Ads._adOnScreen()) lastSeen = t;   // ölçülemiyorsa "görünür" say: erken bırakma
  if (frozen) {
    if (!adActivity && t - lastSeen > Ads.RELEASE_MS) core.release();
    else if (t - frozenAt > ((adapter && adapter.LAST_RESORT_MS) || Ads.LAST_RESORT_MS)) core.release();   // SDK tamamen öldüyse son çare
  }
  if (req && !req.done && !req.started && !frozen && t - req.t0 > Ads.NO_SHOW_MS) {   // ödüllü reklam hiç açılmadı
    try { adapter && adapter.abandon && adapter.abandon(); } catch (e) { console.error(e); }
    settle(false);
  }
}

export const Ads = {
  RELEASE_MS: 4000,        // durdurulmuş ama ekranda reklam yok ve reklam olayı gelmedi → bu süre sonra devam
  NO_SHOW_MS: 15000,       // ödüllü istek hiç açılmadıysa (SDK'ların kendi emniyet saatleri ~12 sn)
  LAST_RESORT_MS: 180000,  // reklam olayları geldi ama "bitti" hiç gelmedi: en geç
  log: [],

  // hooks.pause(): oyunu dondur + sustur; hooks.resume(): kaldığı yerden devam + ses.
  // portal: js/portal/<ad>.js ('' ya da 'yok' → reklamsız). load=false: SDK betiği eklenmez (test).
  async init(h, { portal = '', load = true } = {}) {
    hooks = h || hooks;
    clearInterval(watchdog);
    watchdog = setInterval(tickWatchdog, 250);
    if (!portal || portal === 'yok') return null;
    const a = await Ads.usePortal(portal);
    if (a && load) { try { a.load(); } catch (e) { console.error(e); } }
    return a;
  },

  // Adaptörü yükle ve bağla (SDK betiği eklemeden). Yüklenemezse oyun reklamsız devam eder.
  // (Tek dosya sürümünde bu import başarısız olur → oyun reklamsız çalışır; tasarım gereği.)
  async usePortal(portal) {
    try {
      const mod = await import(`./portal/${portal}.js`);
      Ads.use(mod.default);
    } catch (e) {
      console.warn('[reklam] portal adaptörü yüklenemedi:', portal, e && e.message);
      adapter = null;
    }
    return adapter;
  },
  use(a) {
    if (frozen) core.release();
    if (req) settle(false);
    adapter = a;
    if (a) a.attach(core);
  },

  get adapter() { return adapter; },
  get portal() { return adapter ? adapter.id : null; },
  get frozen() { return frozen; },
  get busy() { return !!req; },
  available() { return !!(adapter && adapter.available()); },

  // Geçiş reklamı: düğmenin kendi işi BEKLEMEDEN yürür; reklam gelirse SDK duraklatma olayı oyunu dondurur.
  interstitial(label = '') {
    if (!adapter || frozen || req || !adapter.available()) return false;
    try { return !!adapter.interstitial(label); } catch (e) { console.error(e); return false; }
  },

  // Ödüllü reklam: yalnız sonuna kadar izlenirse true. Reklam yoksa hemen false (oyun durmaz).
  playAd() {
    if (!adapter || frozen || req || !adapter.available()) return Promise.resolve(false);
    return new Promise((resolve) => {
      const r = req = { t0: now(), started: false, done: false, resolve };
      let p;
      try { p = adapter.rewarded(); } catch (e) { console.error(e); p = Promise.resolve(false); }
      Promise.resolve(p).then((ok) => { if (req === r) settle(ok); }, () => { if (req === r) settle(false); });
    });
  },

  _adOnScreen: defaultAdOnScreen,
};
