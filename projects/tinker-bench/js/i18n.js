/* Tinker Bench v3.0 — lớp đa ngữ (i18n) cho giao diện (UI chrome).
 *
 * Ngôn ngữ mặc định là tiếng Việt ('vi'); hỗ trợ thêm tiếng Anh ('en').
 *
 * Cách dùng:
 *   TB.I18N.getLang()                         -> 'vi' | 'en'
 *   TB.I18N.setLang('en')                     -> đổi ngôn ngữ, lưu localStorage, cập nhật DOM
 *   TB.I18N.t('hud.shop')                     -> 'Cửa hàng' / 'Shop'
 *   TB.I18N.t('khoa.khong.co', 'Dự phòng')    -> 'Dự phòng' khi thiếu khoá dịch
 *   TB.I18N.applyDOM()                        -> dịch mọi phần tử có [data-i18n]
 *
 * Phần tử HTML:
 *   <span data-i18n="hud.shop"></span>                    thay textContent
 *   <input data-i18n="settings.language" data-i18n-attr="title,aria-label">  thay thuộc tính
 *   data-i18n-fallback="..."                              dùng khi thiếu khoá dịch
 */
(function () {
  'use strict';

  const TB = (window.TB = window.TB || {});
  const DEFAULT_LANG = 'vi';
  const SUPPORTED = ['vi', 'en'];
  const STORAGE_KEY = 'tinkerbench_lang';

  /* ------------------------------------------------------------------ */
  /* Bộ nhãn 11 bước sửa chữa (dùng chung cho cả hai ngôn ngữ)           */
  /* ------------------------------------------------------------------ */

  const STEPS = [
    { n: 1, id: 'wipe', vi: 'Lau bụi', en: 'Wipe Dust' },
    { n: 2, id: 'unscrew', vi: 'Tháo ốc', en: 'Unscrew' },
    { n: 3, id: 'removeCover', vi: 'Tháo vỏ', en: 'Remove Cover' },
    { n: 4, id: 'clean', vi: 'Lau bụi trong', en: 'Clean Inside' },
    { n: 5, id: 'disconnectPower', vi: 'Tháo nguồn', en: 'Disconnect Power' },
    { n: 6, id: 'inspect', vi: 'Kiểm tra', en: 'Inspect' },
    { n: 7, id: 'replace', vi: 'Thay linh kiện', en: 'Replace Part' },
    { n: 8, id: 'reconnectPower', vi: 'Lắp nguồn', en: 'Reconnect Power' },
    { n: 9, id: 'attachCover', vi: 'Lắp vỏ', en: 'Attach Cover' },
    { n: 10, id: 'screwInstall', vi: 'Lắp ốc', en: 'Install Screws' },
    { n: 11, id: 'powerTest', vi: 'Bật thử', en: 'Power Test' }
  ];

  /* ------------------------------------------------------------------ */
  /* Từ điển tiếng Việt (mặc định)                                      */
  /* ------------------------------------------------------------------ */

  const VI = {
    // HUD buttons
    'hud.speedRun': 'Chạy đua',
    'hud.shop': 'Cửa hàng',
    'hud.quests': 'Nhiệm vụ',
    'hud.codex': 'Cẩm nang',
    'hud.showcase': 'Tủ trưng bày',
    'hud.settings': 'Cài đặt',
    'hud.help': 'Hướng dẫn',

    // Shop
    'shop.title': 'Cửa hàng & Xưởng',
    'shop.subtitle': 'Mua đồ hỏng về hồi sinh, nâng cấp dụng cụ, trang trí xưởng và xem ưu đãi.',
    'shop.tab.broken': 'Chợ đồ hỏng',
    'shop.tab.upgrades': 'Nâng cấp dụng cụ',
    'shop.tab.studio': 'Xưởng',
    'shop.tab.offers': 'Nạp & Ưu đãi',

    // Retention tabs
    'retention.loginCalendar': 'Lịch điểm danh',
    'retention.dailyQuests': 'Nhiệm vụ ngày',
    'retention.weeklyContracts': 'Hợp đồng tuần',
    'retention.achievements': 'Thành tựu',

    // Settings
    'settings.title': 'Cài đặt',
    'settings.subtitle': 'Tùy chỉnh âm thanh, quảng cáo cá nhân hóa, ngôn ngữ và quản lý dữ liệu xưởng lưu trên trình duyệt này.',
    'settings.music': 'Nhạc nền',
    'settings.musicDesc': 'Giai điệu lo-fi ấm áp, tổng hợp trực tiếp bằng Web Audio.',
    'settings.sfx': 'Hiệu ứng âm thanh',
    'settings.sfxDesc': 'Tiếng ốc vít, cọ bụi, kiểm tra linh kiện, cắm cáp, máy khởi động, máy tính tiền.',
    'settings.personalizedAds': 'Quảng cáo phù hợp sở thích',
    'settings.personalizedAdsDesc': 'Mặc định tắt. Khi bật, cờ này được chuyển cho SDK quảng cáo thật (nếu có) để xin phép hoặc điều chỉnh quảng cáo cá nhân hóa. Game không tự thu thập dữ liệu cá nhân.',
    'settings.language': 'Ngôn ngữ',
    'settings.languageDesc': 'Chọn ngôn ngữ hiển thị giao diện.',
    'settings.langVi': 'Tiếng Việt',
    'settings.langEn': 'English',
    'settings.savedProgress': 'Tiến trình đã lưu',
    'settings.savedProgressDesc': 'Toàn bộ tiến trình được lưu cục bộ trên trình duyệt này.',
    'settings.channel': 'Kênh quảng cáo & thanh toán',
    'settings.channelDesc': 'Trạng thái kết nối SDK quảng cáo và thanh toán.',
    'settings.restore': 'Khôi phục mua hàng',
    'settings.reset': 'Xóa tiến trình & chơi lại',
    'settings.done': 'Xong',
    'settings.legal': 'Pháp lý & an toàn',
    'settings.privacyPolicy': 'Chính sách quyền riêng tư',
    'settings.termsOfService': 'Điều khoản dịch vụ',
    'settings.ageNotice': 'Thông báo độ tuổi'
  };

  /* ------------------------------------------------------------------ */
  /* Từ điển tiếng Anh                                                  */
  /* ------------------------------------------------------------------ */

  const EN = {
    // HUD buttons
    'hud.speedRun': 'Speed Run',
    'hud.shop': 'Shop',
    'hud.quests': 'Quests',
    'hud.codex': 'Codex',
    'hud.showcase': 'Showcase',
    'hud.settings': 'Settings',
    'hud.help': 'Help',

    // Shop
    'shop.title': 'Shop & Workshop',
    'shop.subtitle': 'Buy broken devices to revive them, upgrade your tools, decorate your workshop and browse offers.',
    'shop.tab.broken': 'Broken Market',
    'shop.tab.upgrades': 'Tool Upgrades',
    'shop.tab.studio': 'Workshop',
    'shop.tab.offers': 'Top-Up & Offers',

    // Retention tabs
    'retention.loginCalendar': 'Login Calendar',
    'retention.dailyQuests': 'Daily Quests',
    'retention.weeklyContracts': 'Weekly Contracts',
    'retention.achievements': 'Achievements',

    // Settings
    'settings.title': 'Settings',
    'settings.subtitle': 'Adjust sound, personalized ads, language and manage workshop data saved in this browser.',
    'settings.music': 'Background Music',
    'settings.musicDesc': 'Warm lo-fi tunes synthesized live with Web Audio.',
    'settings.sfx': 'Sound Effects',
    'settings.sfxDesc': 'Screwdriver, brush, part checks, cable clicks, boot-up and cash register sounds.',
    'settings.personalizedAds': 'Personalized Ads',
    'settings.personalizedAdsDesc': 'Off by default. When enabled, this flag is passed to the real ads SDK (if connected) to request or limit personalized advertising. The game does not collect personal data itself.',
    'settings.language': 'Language',
    'settings.languageDesc': 'Choose the interface language.',
    'settings.langVi': 'Tiếng Việt',
    'settings.langEn': 'English',
    'settings.savedProgress': 'Saved Progress',
    'settings.savedProgressDesc': 'All progress is stored locally in this browser.',
    'settings.channel': 'Ads & Payments Channel',
    'settings.channelDesc': 'Connection status of the ads and payments SDK.',
    'settings.restore': 'Restore Purchases',
    'settings.reset': 'Reset Progress & Replay',
    'settings.done': 'Done',
    'settings.legal': 'Legal & Safety',
    'settings.privacyPolicy': 'Privacy Policy',
    'settings.termsOfService': 'Terms of Service',
    'settings.ageNotice': 'Age Notice'
  };

  // Gắn nhãn 11 bước dưới cả hai dạng khoá: steps.<số> và steps.<id>
  STEPS.forEach((step) => {
    VI['steps.' + step.n] = step.vi;
    VI['steps.' + step.id] = step.vi;
    EN['steps.' + step.n] = step.en;
    EN['steps.' + step.id] = step.en;
  });

  const DICTS = { vi: VI, en: EN };

  // Bí danh cho các khoá hay dùng (giữ từ điển chính gọn gàng)
  const KEY_ALIASES = {
    'hud.speed': 'hud.speedRun',
    'hud.store': 'hud.shop',
    'hud.quest': 'hud.quests',
    'hud.trophy': 'hud.showcase',
    'settings.privacy': 'settings.privacyPolicy',
    'settings.terms': 'settings.termsOfService',
    'settings.age': 'settings.ageNotice',
    'settings.lang': 'settings.language',
    'shop.tab.market': 'shop.tab.broken',
    'retention.calendar': 'retention.loginCalendar',
    'retention.login': 'retention.loginCalendar',
    'retention.daily': 'retention.dailyQuests',
    'retention.weekly': 'retention.weeklyContracts'
  };

  /* ------------------------------------------------------------------ */
  /* Trạng thái & tiện ích                                              */
  /* ------------------------------------------------------------------ */

  function normalizeLang(lang) {
    if (lang === null || lang === undefined) return null;
    const code = String(lang).trim().toLowerCase();
    if (!code) return null;
    const base = code.split(/[-_]/)[0];
    if (base === 'vi' || code === 'vn') return 'vi';
    if (base === 'en') return 'en';
    return null;
  }

  function readStoredLang() {
    try {
      const store = window.localStorage;
      if (!store) return null;
      return normalizeLang(store.getItem(STORAGE_KEY));
    } catch (err) {
      return null;
    }
  }

  function persistLang(lang) {
    try {
      const store = window.localStorage;
      if (store) store.setItem(STORAGE_KEY, lang);
    } catch (err) { /* localStorage có thể bị chặn hoặc đầy */ }
  }

  function canonicalKey(key) {
    const k = String(key);
    if (Object.prototype.hasOwnProperty.call(KEY_ALIASES, k)) return KEY_ALIASES[k];
    if (k.indexOf('step.') === 0) return 'steps.' + k.slice(5);
    return k;
  }

  function lookupIn(dict, key) {
    if (!dict || !key) return undefined;
    if (Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
    return undefined;
  }

  // Trả về bản dịch hoặc undefined nếu không có trong từ điển hiện tại lẫn mặc định
  function resolve(key) {
    if (key === null || key === undefined) return undefined;
    const canonical = canonicalKey(key);
    const value = lookupIn(DICTS[lang], canonical);
    if (value !== undefined) return value;
    if (lang !== DEFAULT_LANG) {
      const fallbackValue = lookupIn(DICTS[DEFAULT_LANG], canonical);
      if (fallbackValue !== undefined) return fallbackValue;
    }
    return undefined;
  }

  let lang = normalizeLang(readStoredLang()) || DEFAULT_LANG;

  /* ------------------------------------------------------------------ */
  /* API công khai                                                      */
  /* ------------------------------------------------------------------ */

  function getLang() {
    return lang;
  }

  function setLang(next) {
    const code = normalizeLang(next);
    if (!code) return lang;
    const changed = code !== lang;
    lang = code;
    persistLang(lang);
    if (typeof document !== 'undefined') {
      if (document.documentElement) document.documentElement.lang = lang;
      applyDOM();
      if (changed) {
        try {
          document.dispatchEvent(new CustomEvent('tb:langchange', { detail: { lang: lang } }));
        } catch (err) {
          try { document.dispatchEvent(new Event('tb:langchange')); } catch (err2) { /* bỏ qua */ }
        }
      }
    }
    return lang;
  }

  function t(key, fallback) {
    const value = resolve(key);
    if (value !== undefined) return value;
    if (fallback !== undefined && fallback !== null) return String(fallback);
    return key === null || key === undefined ? '' : String(key);
  }

  function applyDOM(root) {
    if (typeof document === 'undefined') return 0;
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    if (!scope || typeof scope.querySelectorAll !== 'function') return 0;
    const nodes = scope.querySelectorAll('[data-i18n]');
    let count = 0;
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      const key = el.getAttribute('data-i18n');
      if (!key) continue;
      let text = resolve(key);
      if (text === undefined) {
        const fb = el.getAttribute('data-i18n-fallback');
        if (fb === null) continue;
        text = fb;
      }
      const attrList = el.getAttribute('data-i18n-attr');
      if (attrList) {
        const attrs = attrList.split(/[\s,]+/);
        for (let j = 0; j < attrs.length; j++) {
          if (attrs[j]) el.setAttribute(attrs[j], text);
        }
      } else {
        el.textContent = text;
      }
      count++;
    }
    return count;
  }

  // Đồng bộ thuộc tính lang của thẻ <html> theo ngôn ngữ hiện tại (nếu có DOM)
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.lang = lang;
  }

  const I18N = {
    defaultLang: DEFAULT_LANG,
    languages: SUPPORTED.slice(),
    storageKey: STORAGE_KEY,
    dict: DICTS,
    dictionaries: DICTS,
    getLang: getLang,
    setLang: setLang,
    t: t,
    applyDOM: applyDOM
  };

  TB.I18N = I18N;
})();
