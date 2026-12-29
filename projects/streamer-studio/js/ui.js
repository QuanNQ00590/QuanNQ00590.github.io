/* =========================================================================
 * STREAMER STUDIO TYCOON — ui.js (mobile 9:16 portrait edition)
 * Layout mirrors the original game's portrait HUD:
 *   Top HUD (quest chip · zone arrows + wallets + settings · zone banner)
 *   Scene (fan floor strip · 3-col stream rooms · 2-col station stalls)
 *   Floating Travel button (Creator Hub) + Bonus buttons (×2 / piggy)
 *   Bottom nav (Streamer · Chiêu mộ · Nâng cấp)
 *   Full-frame Windows, bottom Sheets, centered Modals, toasts, floating text.
 * A 450px-wide logical canvas is scaled to the viewport (phone-mode = full
 * bleed; desktop = centered 9:16 phone frame).
 * ========================================================================= */
(function () {
  'use strict';
  const root = window;
  const G = window.Game, D = window.GAME_DATA, Art = window.Art;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const SAVE_KEY = 'streamer-studio-tycoon-v2';
  const WALLET_ICON = { coins: '💰', cash: '💵', gems: '💎', parts: '⚙️' };
  const ZONE_ORDER = ['z1', 'z2', 'z3'];
  const WHEEL_COLORS = ['#7c3aed', '#e83e8c', '#0ea5e9', '#f59e0b', '#10b981', '#8b5cf6', '#ef4444', '#facc15'];
  const QUEST_ICON = { serve: '🙋', stationLevel: '⬆️', upgrades: '🛠️', sellAny: '🛒', sellStation: '🛍️', owned: '🎤', stars: '⭐', assigned: '🎥', roomCollects: '💰', roomsUnlocked: '🚪', boosts: '🚀', zoneOpen: '🗺️', gearLevel: '🎙️' };

  const U = {
    scale: 1, W: 450, H: 800, phoneMode: false,
    activeZone: 'z1',
    stack: [],        // window stack: [{name, id?}]
    sheets: [],       // sheet stack: [{type:'station'|'room'|'picker', zid, sid?, idx?}]
    callout: null,    // anchored station callout: {zid, sid} | null
    modal: null, modalArg: null,
    lastPull: null, gachaHistory: [],
    soundOn: true,
    refs: {},
    wheelRot: 0, spinning: false, spinResult: '',
    floorSig: '', floorT: 0,
    stationProg: {},
    mergePopK: -1,
    buyQty: 1,        // 1 | 10 | 'max'
    streamerFilter: 'all', // 'all' | 'live' | 'idle' | 'locked'
    resetArmed: 0,
    saveOk: true,
    audioCtx: null, lastTickAt: 0,
    upDotT: 0, upDot: false,
    lastWallets: { coins: 0, cash: 0, gems: 0, parts: 0 },
    popTimers: {},
    sfxCache: {},
    holdTimer: null, holdInt: null, holdCount: 0, holdDidRun: false,
    dragMerge: null,
    skipGemConfirm: false,
    pendingConfirm: null,
    pendingIap: null,
    ftueSig: '',
    lastToastKey: '', lastToastAt: 0,
  };
  let S = null;

  /* ---------------- lightweight analytics stub (see docs/GDD.md §Analytics) ---------------- */
  const ANALYTICS = {
    events: [],
    add(name, props) {
      const e = Object.assign({ t: Date.now(), name }, props || {});
      this.events.push(e);
      if (this.events.length > 300) this.events.shift();
      try { window.__SS_EVENTS = this.events; } catch (err) {}
    },
  };
  function track(name, props) { try { ANALYTICS.add(name, props); } catch (e) {} }
  function toastOnce(key, msg, kind, icon, ms) {
    const now = performance.now();
    if (U.lastToastKey === key && now - U.lastToastAt < (ms || 2200)) return;
    U.lastToastKey = key; U.lastToastAt = now;
    toast(msg, kind, icon);
  }

  /* ======================================================================
   * UTILITIES
   * ====================================================================== */
  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function fmt(n) { return G.fmt(n); }
  function wi(w) { return WALLET_ICON[w] || '❔'; }
  function zoneOf(zid) { return G.ZONE_BY_ID[zid]; }
  function streamerOf(id) { return G.STREAMER_BY_ID[id]; }
  function stars() { return G.totalStars(); }
  function pill(key, icon) { return `<span class="pill"><i>${icon || wi(key)}</i><b data-pill="${key}">${fmt(S.wallet[key])}</b></span>`; }
  function topWindow() { return U.stack.length ? U.stack[U.stack.length - 1] : null; }
  function topSheet() { return U.sheets.length ? U.sheets[U.sheets.length - 1] : null; }

  function setText(sel, txt) { const e = $(sel); if (e && e.textContent !== txt) e.textContent = txt; }

  function toast(msg, kind, icon) {
    const root = $('#toastLayer'); if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || 'info');
    el.innerHTML = (icon ? `<span class="t-ico">${icon}</span>` : '') + `<span>${msg}</span>`;
    root.appendChild(el);
    while (root.children.length > 3) root.removeChild(root.firstChild);
    setTimeout(() => el.classList.add('out'), 2500);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 2950);
  }

  // float text at logical coordinates inside #phone
  function floatAtPoint(x, y, text, color) {
    const root = $('#floatLayer'); if (!root) return;
    const el = document.createElement('div');
    el.className = 'float-text';
    el.textContent = text;
    if (color) el.style.color = color;
    x = Math.max(30, Math.min(U.W - 30, x)); y = Math.max(50, Math.min(U.H - 30, y));
    el.style.left = x + 'px'; el.style.top = y + 'px';
    root.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 1000);
  }
  function pointFromEvent(e) {
    const phone = $('#phone'); const r = phone.getBoundingClientRect();
    if (e && typeof e.clientX === 'number' && (e.clientX || e.clientY)) {
      return { x: (e.clientX - r.left) / U.scale, y: (e.clientY - r.top) / U.scale };
    }
    return { x: U.W / 2, y: U.H * 0.45 };
  }
  function floatFromEvent(e, text, color) { const p = pointFromEvent(e); floatAtPoint(p.x, p.y, text, color); }

  /* ---------------- original SFX + WebAudio fallback + haptics ---------------- */
  const SFX_FILES = {
    click: 'tap.ogg',
    open: 'open.ogg',
    close: 'close.ogg',
    buy: 'upgrade.ogg',
    collect: 'collect.ogg',
    star: 'star.ogg',
    pull: 'tick.ogg',
    epic: 'epic.ogg',
    quest: 'quest.ogg',
    merge: 'merge.ogg',
    install: 'install.ogg',
    spin: 'tick.ogg',
    result: 'result.ogg',
  };
  function haptic(pat) {
    if (!U.soundOn) return;
    try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(pat || 8); } catch (e) {}
  }
  function popWallet(key) {
    const idMap = { coins: '#walletCoins', cash: '#walletCash', gems: '#walletGems', parts: '#walletParts' };
    const el = $(idMap[key]); if (!el) return;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
    clearTimeout(U.popTimers[key]);
    U.popTimers[key] = setTimeout(() => el.classList.remove('pop'), 180);
  }
  function ensureAudio() {
    if (!U.audioCtx) { try { U.audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { U.audioCtx = null; } }
    if (U.audioCtx && U.audioCtx.state === 'suspended') { try { U.audioCtx.resume(); } catch (e) {} }
    return U.audioCtx;
  }
  function playOrigSfx(kind, rate) {
    const f = SFX_FILES[kind];
    if (!f) return false;
    try {
      let base = U.sfxCache[f];
      if (!base) {
        base = new Audio('assets/orig/audio/' + f);
        base.preload = 'auto';
        U.sfxCache[f] = base;
      }
      const a = base.cloneNode();
      a.volume = kind === 'click' ? 0.35 : (kind === 'epic' || kind === 'star' ? 0.62 : 0.48);
      if (rate && rate !== 1) a.playbackRate = Math.min(1.6, Math.max(0.8, rate));
      const pr = a.play();
      if (pr && pr.catch) pr.catch(() => {});
      return true;
    } catch (e) { return false; }
  }
  function sfx(kind, rate) {
    if (!U.soundOn) return;
    if (kind === 'star' || kind === 'epic') haptic([16, 28, 28]);
    else if (kind === 'merge' || kind === 'quest') haptic([14, 22]);
    else if (kind === 'collect' || kind === 'buy') haptic(10);
    else if (kind === 'click' || kind === 'open') haptic(6);
    if (kind !== 'bad' && playOrigSfx(kind, rate)) return;
    const ctx = ensureAudio(); if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const notes = {
        click: [[520, 0.04, 'sine', 0.04]],
        buy: [[440, 0.07, 'triangle', 0.06], [660, 0.09, 'triangle', 0.05]],
        collect: [[780, 0.06, 'sine', 0.06], [1040, 0.1, 'sine', 0.05]],
        star: [[660, 0.08, 'triangle', 0.07], [880, 0.08, 'triangle', 0.07], [1320, 0.16, 'triangle', 0.06]],
        pull: [[520, 0.08, 'sine', 0.05], [660, 0.08, 'sine', 0.05], [880, 0.14, 'sine', 0.06]],
        epic: [[784, 0.1, 'triangle', 0.07], [988, 0.1, 'triangle', 0.07], [1318, 0.28, 'triangle', 0.08]],
        quest: [[700, 0.08, 'sine', 0.06], [900, 0.08, 'sine', 0.06], [1200, 0.2, 'sine', 0.07]],
        bad: [[220, 0.12, 'sawtooth', 0.04]],
        spin: [[400, 0.05, 'square', 0.03], [500, 0.05, 'square', 0.03], [600, 0.06, 'square', 0.03], [800, 0.12, 'triangle', 0.06]],
      }[kind] || [];
      notes.forEach((n, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = n[2]; o.frequency.value = n[0] * (rate || 1);
        const t0 = now + i * 0.07;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(n[3], t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1]);
        o.connect(g); g.connect(ctx.destination);
        o.start(t0); o.stop(t0 + n[1] + 0.03);
      });
    } catch (e) { /* ignore */ }
  }

  /* ======================================================================
   * FRAME FIT — 450 × 800 logical (9:16), scaled; full-bleed on phones
   * ====================================================================== */
  function fitFrame() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const slot = $('#phoneSlot'), phone = $('#phone');
    const phoneMode = vw <= 640 || (vw / vh) < 0.72;
    U.phoneMode = phoneMode;
    const W = 450; let H = 800, scale;
    if (phoneMode) {
      scale = vw / W; H = vh / scale;
      slot.classList.add('full');
      slot.style.width = vw + 'px'; slot.style.height = vh + 'px';
      phone.style.left = '0px'; phone.style.top = '0px';
      document.body.classList.remove('desktop-mode');
    } else {
      scale = Math.min((vh - 62) / (800 + 20), (vw - 44) / (W + 20));
      scale = Math.min(scale, 1.2);
      const sw = (W + 20) * scale, sh = (H + 20) * scale;
      slot.classList.remove('full');
      slot.style.width = sw + 'px'; slot.style.height = sh + 'px';
      phone.style.left = (10 * scale) + 'px'; phone.style.top = (10 * scale) + 'px';
      document.body.classList.add('desktop-mode');
    }
    phone.style.width = W + 'px'; phone.style.height = H + 'px';
    phone.style.transform = `scale(${scale})`;
    U.scale = scale; U.W = W; U.H = H;
  }

  /* ======================================================================
   * SAVE / BOOT / LOOP
   * ====================================================================== */
  function saveNow() {
    try { localStorage.setItem(SAVE_KEY, G.serialize()); U.saveOk = true; } catch (e) { U.saveOk = false; }
  }
  function loadSave() {
    try { const raw = localStorage.getItem(SAVE_KEY); if (!raw) return null; return G.load(raw); } catch (e) { return null; }
  }

  function boot() {
    fitFrame();
    window.addEventListener('resize', fitFrame);
    window.addEventListener('orientationchange', () => setTimeout(fitFrame, 120));
    if (window.visualViewport) window.visualViewport.addEventListener('resize', fitFrame);
    const loaded = loadSave();
    const now = Date.now();
    if (loaded) G.init(loaded, now); else { G.init(G.newState(now), now); G.getState().lastSeen = now; }
    S = G.getState();
    U.soundOn = S.settings.sound !== false;
    const off = S.pendingOffline ? null : G.computeOffline(now);
    S.lastSeen = now;
    bindEvents();
    syncUI();
    if (root.World) {
      root.World.setCallbacks({
        onRoom: onWorldRoom,
        onStation: onWorldStation,
        onLounge: onWorldLounge,
        onDesk: onWorldDesk,
        onSwipeZone: (dir) => cycleZone(dir),
        onCoinLand: (kind) => popWallet(kind === 'cash' ? 'cash' : 'coins'),
        onVipFan: (zid, e) => {
          const r = G.claimVipFan(zid);
          if (r.ok) {
            sfx('star');
            const ico = r.kind === 'gems' ? '💎' : wi(r.kind);
            floatFromEvent(e, '+' + fmt(r.amount) + ' ' + ico, '#ffe27a');
            toast(`🤩 Fan VIP tặng nóng: +${fmt(r.amount)} ${ico}!`, 'star', '🎁');
            hotTop();
          }
        },
      });
      root.World.start();
    }
    if (off || S.pendingOffline) openModal('offline');
    U.lastTickAt = performance.now();
    setInterval(loop, 100);
    setInterval(() => { if (S) saveNow(); }, 5000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
    window.addEventListener('beforeunload', saveNow);
  }

  function loop() {
    const perf = performance.now();
    let dt = (perf - U.lastTickAt) / 1000; U.lastTickAt = perf;
    if (dt < 0) dt = 0; if (dt > 8) dt = 8;
    G.tick(dt, Date.now());
    hotTick(dt);
  }

  /* ======================================================================
   * TOP HUD
   * ====================================================================== */
  function renderTopBadges() {
    const dots = $('#zoneDots');
    if (dots) dots.innerHTML = ZONE_ORDER.map((z) => `<button type="button" class="${z === U.activeZone ? 'on' : ''}" data-act="goZoneDirect" data-z="${z}" aria-label="${esc(zoneOf(z).name)}"></button>`).join('');
  }

  function hotTop() {
    // wallets (top + header pills inside windows/sheets) + pop on increase
    ['coins', 'cash', 'gems', 'parts'].forEach((k) => {
      const v = S.wallet[k] || 0;
      if (v > (U.lastWallets[k] || 0) && U.lastWallets[k] !== undefined && (k === 'gems' || k === 'parts')) popWallet(k);
      U.lastWallets[k] = v;
    });
    setText('#wCoins', fmt(S.wallet.coins));
    setText('#wCash', fmt(S.wallet.cash));
    setText('#wGems', fmt(S.wallet.gems));
    setText('#wParts', fmt(S.wallet.parts));
    $$('[data-pill]').forEach((el) => { const k = el.dataset.pill; const v = fmt(S.wallet[k]); if (el.textContent !== v) el.textContent = v; });

    // quest chip (inline green progress bar + reward preview + 1-tap ✓ claim!)
    const q = G.currentQuest();
    const qc = $('#questChip');
    if (q) {
      const p = G.questProgress(q);
      const pctQ = Math.min(100, (p.cur / Math.max(1, p.target)) * 100);
      if (qc) qc.classList.toggle('ready', !!p.done);
      setText('#qcIco', QUEST_ICON[q.type] || '📜');
      setText('#qcTitle', p.done ? 'NHẬN THƯỞNG!' : ('NV ' + (S.quests.idx + 1) + '/' + D.QUESTS.length));
      setText('#qcDesc', q.text);
      const qf = $('#qcFill'); if (qf) qf.style.width = pctQ.toFixed(1) + '%';
      setText('#qcCount', p.done ? 'Hoàn thành!' : (fmt(Math.min(p.raw, p.target)) + '/' + fmt(p.target)));
      const rw = q.reward || {};
      const rwTxt = rw.gems ? '💎' : rw.parts ? '⚙️' : rw.cash ? '💵' : '💰';
      setText('#qcRw', rwTxt);
      const b = $('#qcBadge'); if (b) b.hidden = !p.done;
      if (qc) qc.classList.toggle('daily-ready', G.dailyQuestsReady() > 0);
    } else {
      if (qc) { qc.classList.toggle('ready', G.canPrestige()); qc.classList.toggle('daily-ready', G.dailyQuestsReady() > 0); }
      setText('#qcIco', '🏆');
      setText('#qcTitle', '30/30');
      setText('#qcDesc', G.canPrestige() ? 'Chuyển lên Creator Hub ngay!' : 'Đạt 31★ để chuyển chi nhánh');
      const qf = $('#qcFill'); if (qf) qf.style.width = '100%';
      setText('#qcCount', '30/30');
      setText('#qcRw', '🌟');
      const b = $('#qcBadge'); if (b) b.hidden = !G.canPrestige();
    }
    // zone banner
    const zd = zoneOf(U.activeZone), zs = S.zones[U.activeZone];
    setText('#zbIco', zd.icon); setText('#zbName', zd.name);
    if (zs.unlocked) {
      const live = zd.rooms.reduce((a, r, i) => a + ((zs.roomLv[i] > 0 && zs.roomStreamer[i]) ? 1 : 0), 0);
      setText('#zbRate', '+' + fmt(G.zoneRate(U.activeZone) * 60) + ' ' + zd.walletName + '/phút');
      setText('#zbLive', live > 0 ? '· 🔴 ' + live + ' live' : '· ⚪ chưa live');
    } else {
      setText('#zbRate', '🔒 Cần ' + zd.unlockStars + '★ · có ' + stars() + '★');
      setText('#zbLive', '');
    }

    // mini buttons
    const sb = $('#spinBadge'); if (sb) { sb.hidden = S.spin.free <= 0; sb.textContent = S.spin.free; }
    const sd = $('#shopDot'); if (sd) sd.hidden = !(G.sponsorReady() || G.dailyAvailable());

    // Dollar wallet visibility (matches original DollarWalletVisibility: hidden in Zone 1 until unlocked or > 0)
    const wc = $('#walletCash');
    if (wc) wc.hidden = !(S.zones.z2.unlocked || S.zones.z3.unlocked || S.wallet.cash > 0);

    // bottom nav badges
    setText('#navStreamerSub', G.ownedCount() + '/24');
    const sdNav = $('#navStreamerDot'); if (sdNav) sdNav.hidden = !G.anyStreamerUpgradeReady();
    const gd = $('#navGachaDot'); if (gd) gd.hidden = S.wallet.gems < D.GACHA.cost10;
    const ud = $('#navUpDot'); if (ud) ud.hidden = !U.upDot;

    // Progress Pass button (Lộ trình Sao)
    const pr = G.passReadyCount();
    setText('#passSub', Math.min(stars(), 31) + '/31★');
    const pbPass = $('#passBadge'); if (pbPass) { pbPass.hidden = pr <= 0; pbPass.textContent = String(pr); }
    const pBtn = $('#passBtn'); if (pBtn) pBtn.classList.toggle('ready', pr > 0);

    // travel button (Creator Hub)
    const req = G.prestigeReq();
    const pct = Math.min(100, (req.quests / req.questsTotal * 70) + (Math.min(req.stars, req.minStars) / req.minStars * 30));
    setText('#tvTitle', G.branchName() === 'Gara Khởi Nghiệp' ? 'Creator Hub' : 'Chi nhánh mới');
    setText('#tvSub', req.quests + '/' + req.questsTotal + ' NV · ' + req.stars + '/' + req.minStars + '★');
    const fill = $('#tvFill'); if (fill) fill.style.width = pct.toFixed(0) + '%';
    const tb = $('#travelBtn'); if (tb) tb.classList.toggle('ready', G.canPrestige());

    // bonus buttons (Flash Offer + ×2 + Piggy)
    const fl = G.flashOfferState(U.activeZone);
    const bf = $('#bonusFlash');
    if (bf) {
      const show = fl.active && !(S.flags && S.flags.flashImp === S.flash.until);
      bf.hidden = !fl.active;
      if (fl.active) {
        if (S.flags.flashImp !== S.flash.until) { S.flags.flashImp = S.flash.until; track('offer_impression', { offer: 'flash', gems: fl.gems }); }
        setText('#bonusFlashSub', fl.gems + '💎·' + fl.left + 's');
        bf.title = `Ưu đãi chớp nhoáng: ${fl.gems}💎 → +${fmt(fl.amount)} ${fl.walletName} (${fl.seconds}s thu nhập)`;
      }
    }
    const pb = $('#piggyBadge');
    const bp = $('#bonusPiggy');
    const piggyOpen = G.piggyUnlocked();
    if (bp) bp.hidden = !piggyOpen;
    if (pb) { pb.hidden = !piggyOpen || S.piggy.gems < 30; pb.textContent = S.piggy.gems; }
    const x2 = $('#bonusX2');
    if (x2) {
      const act = G.boosterActive();
      const xs = G.x2OfferState();
      x2.classList.toggle('active', act);
      x2.classList.toggle('is-ad', !act && xs.mode === 'ad' && xs.can);
      x2.classList.toggle('is-soldout', !act && xs.mode === 'soldout');
      const left = act ? G.boosterTimeLeft() : 0;
      let sub, tip;
      if (left > 0) { sub = G.fmtTime(left); tip = 'Đang ×2 thu nhập' + (xs.cap ? ' (đã đạt giới hạn cộng dồn)' : xs.mode === 'free' ? ` — còn ${xs.freeLeft} lượt miễn phí` : xs.mode === 'ad' && xs.cooldown <= 0 ? ` — xem tài trợ +3 phút (còn ${xs.adsLeft} lượt/ngày)` : ''); }
      else if (xs.mode === 'free') { sub = 'FREE'; tip = `Miễn phí ×2 (${xs.freeLeft} lượt khởi đầu)`; }
      else if (xs.mode === 'ad') { sub = xs.cooldown > 0 ? G.fmtTime(xs.cooldown) : '📺 3p'; tip = xs.cooldown > 0 ? `Tài trợ hồi sau ${G.fmtTime(xs.cooldown)}` : `Xem tài trợ (mô phỏng): ×2 thu nhập 3 phút — còn ${xs.adsLeft} lượt hôm nay`; }
      else { sub = 'HẾT'; tip = 'Hết lượt tài trợ hôm nay — mua ×2 bằng 💎 trong Cửa hàng'; }
      setText('#bonusX2Sub', sub);
      x2.title = tip;
    }
    G.advanceFtue();
    renderFtue();
  }

  // "any affordable upgrade" dot for bottom-right nav (recomputed twice per second)
  function computeUpDot(dt) {
    U.upDotT -= dt; if (U.upDotT > 0) return;
    U.upDotT = 0.5;
    const zid = U.activeZone, zs = S.zones[zid];
    let can = false;
    if (zs.unlocked) {
      const zd = zoneOf(zid);
      for (const u of zd.upgrades) { const inf = G.upgradeInfo(zid, u.key); if (!inf.maxed && S.wallet[inf.wallet] >= inf.next) { can = true; break; } }
    }
    U.upDot = can;
  }

  /* ======================================================================
   * SCENE
   * ====================================================================== */
  function syncUI(opts) {
    opts = opts || {};
    hotTop();
    const scene = $('#scene');
    const prevTop = scene ? scene.scrollTop : 0;
    renderScene();
    if (scene && !opts.resetScroll) scene.scrollTop = prevTop; else if (scene) scene.scrollTop = 0;
    renderTopBadges();
    if (!opts.skipWindow) refreshWindow(false);
    renderSheets();
    renderCallout();
  }

  // The scene DOM (world + dock) only needs to be rebuilt when the active zone or its lock state changes;
  // every other syncUI() (purchases, sheets, windows…) reuses the mounted world → much cheaper on mobile.
  function renderScene(force) {
    const inner = $('#sceneInner'); if (!inner) return;
    const zid = U.activeZone, zd = zoneOf(zid), zs = S.zones[zid];
    const sig = zid + ':' + (zs.unlocked ? '1' : '0');
    if (!force && inner.dataset.sig === sig) { if (root.World) root.World.setZone(zid); return; }
    inner.dataset.sig = sig;
    if (U.callout && U.callout.zid !== zid) U.callout = null;
    if (!zs.unlocked) { inner.innerHTML = zoneLockedHTML(zd); return; }
    inner.innerHTML = `<div id="worldSlot"></div>
      <div class="world-dock" id="worldDock">
        <div class="wd-chips">
          <span class="wd-chip wd-live"><i>🔴</i><b id="wdLive">0</b> live</span>
          <span class="wd-chip"><i>🎟️</i><b id="wdQueue">0</b> chờ</span>
          <span class="wd-chip"><i>👀</i><b id="wdWatch">0</b> xem</span>
          <span class="wd-chip"><i>🛍️</i><b id="wdShop">0</b> mua</span>
          <span class="wd-chip wd-decor"><i>🛋️</i><b id="wdDecor">0</b>★</span>
        </div>
      </div>`;
    // mount the animated cutaway studio (rooms + corridor + reception + stalls, original Spine assets)
    const slotEl = $('#worldSlot');
    if (slotEl && root.World) { root.World.setZone(zid); const wel = root.World.el(); if (wel.parentNode) wel.parentNode.removeChild(wel); slotEl.replaceWith(wel); }
  }

  function zoneLockedHTML(zd) {
    const zs = S.zones[zd.id], st = stars(), ok = st >= zd.unlockStars;
    return `<div class="zone-locked">
      <div class="zl-ico">${zd.icon}</div>
      <h2 class="zl-title">${esc(zd.name)}</h2>
      <p class="zl-sub">${esc(zd.subtitle)}</p>
      <div class="zl-req">
        <div class="zl-row"><span>⭐ Sao cần thiết</span><b>${zd.unlockStars}★</b></div>
        <div class="zl-row"><span>⭐ Bạn đang có</span><b>${st}★</b></div>
        <div class="zl-bar"><i style="width:${Math.min(100, st / zd.unlockStars * 100).toFixed(0)}%"></i></div>
      </div>
      <div class="zl-preview">
        <div><b>${zd.stations.length}</b><span>quầy mới</span></div>
        <div><b>${zd.rooms.length}</b><span>phòng mới</span></div>
        <div><b>${zd.walletName}</b><span>tiền tệ</span></div>
        <div><b>${zd.upgrades.length}</b><span>nâng cấp</span></div>
      </div>
      <p class="zl-hint">Nâng quầy ở các khu đã mở lên Cấp 10/20/30/40/50 để nhận thêm ⭐. Mở khóa tặng ngay quầy đầu + phòng đầu + ít ${zd.walletName}.</p>
      <button class="btn btn-big ${ok ? 'btn-gold' : 'btn-ghost'}" data-act="unlockZone" data-z="${zd.id}" ${ok ? '' : 'disabled'}>${ok ? '🔓 Mở khóa ' + esc(zd.name) + ' ngay!' : '🔒 Còn thiếu ' + (zd.unlockStars - st) + '★'}</button>
    </div>`;
  }

  /* ======================================================================
   * HOT TICK — scene + overlay dynamic updates
   * ====================================================================== */
  function hotTick(dt) {
    hotTop();
    computeUpDot(dt);
    // zone scene hot (everything inside the studio cutaway renders on canvas; these are the DOM round buttons)
    const zid = U.activeZone, zd = zoneOf(zid), zs = S.zones[zid];
    if (zs.unlocked) {
      let ready = 0, liveN = 0, decorN = 0;
      zd.rooms.forEach((rm, i) => {
        if (zs.roomLv[i] > 0) { decorN += G.roomDecor(zid, i); if (zs.roomStreamer[i]) { liveN++; if (zs.roomAcc[i] > 0) ready++; } }
      });
      // dock summary chips under the studio
      setText('#wdLive', String(liveN)); setText('#wdQueue', String(zs.fans.queue.length));
      setText('#wdWatch', String(zs.fans.watch.length)); setText('#wdShop', String(zs.fans.shop.length));
      setText('#wdDecor', String(decorN));
      const cb = $('#btnCollectAll');
      if (cb) {
        if (cb.disabled !== (ready === 0)) cb.disabled = ready === 0;
        cb.classList.toggle('has-ready', ready > 0);
        const bd = $('#wbCollectN'); if (bd) { bd.hidden = ready === 0; const t = String(ready); if (bd.textContent !== t) bd.textContent = t; }
      }
      // merge shortcut badge (lit when charges are full or a Lv5 kit is waiting on the board)
      const mg = $('#btnMerge'), md = $('#wbMergeDot');
      if (mg && md) {
        const gi = G.mergeGenInfo();
        const hasLv5 = S.merge.grid.some((it) => it && it.lv >= D.MERGE.chain.length);
        const showDot = hasLv5 || gi.charges >= gi.max;
        if (md.hidden === showDot) md.hidden = !showDot;
        const hot = hasLv5 || gi.charges >= gi.max;
        if (mg.classList.contains('ready') !== hot) mg.classList.toggle('ready', hot);
      }
    }
    hotOverlay();
  }

  function syncDailyRow(q) {
    const inf = G.dailyQuestInfo(q);
    const f = $('#dqFill-' + q.id); if (f) f.style.width = (inf.cur / inf.target * 100).toFixed(0) + '%';
    const btn = $('#dqBtn-' + q.id); if (!btn) return;
    let html = null;
    if (inf.claimed) { if (btn.dataset.act) html = `<button class="btn btn-ghost btn-sm" id="dqBtn-${q.id}" disabled>✓</button>`; }
    else if (inf.done) { if (btn.dataset.act !== 'claimDailyQ') html = `<button class="btn btn-green btn-sm can" id="dqBtn-${q.id}" data-act="claimDailyQ" data-id="${q.id}">Nhận!</button>`; }
    else { const t = inf.cur + '/' + inf.target; if (btn.dataset.act) html = `<button class="btn btn-ghost btn-sm" id="dqBtn-${q.id}" disabled>${t}</button>`; else if (btn.textContent !== t) btn.textContent = t; }
    if (html) btn.outerHTML = html;
  }
  function hotOverlay() {
    const top = topWindow();
    if (top) {
      if (top.name === 'quests') {
        const q = G.currentQuest();
        if (q) {
          const p = G.questProgress(q);
          const fill = $('#qwFill'); if (fill) fill.style.width = Math.min(100, p.cur / p.target * 100) + '%';
          setText('#qwCount', `${fmt(Math.min(p.raw, p.target))} / ${fmt(p.target)} ${G.questWord(q)}`.trim());
          const btn = $('#btnClaimQuest'); if (btn && !btn.dataset.busy) { btn.disabled = !p.done; btn.classList.toggle('can', p.done); }
        }
        D.DAILY.quests.forEach(syncDailyRow);
      } else if (top.name === 'merge') {
        const gi = G.mergeGenInfo();
        const gb = $('#btnMergeGen'), can = gi.charges > 0 && gi.free > 0;
        if (gb) { if (gb.disabled !== !can) gb.disabled = !can; if (gb.classList.contains('can') !== can) gb.classList.toggle('can', can); }
        setText('#mgCharges', gi.charges + '/' + gi.max);
        setText('#mgGenCd', gi.charges >= gi.max ? 'Đã tích đủ lượt nhận' : 'Lượt kế tiếp sau ' + Math.ceil(gi.nextIn) + 's');
        hotCan('#winLayer [data-need]');
      } else if (top.name === 'shop') {
        const spLeft = G.sponsorLeftToday();
        const cd = $('#shopSponsorCd'); if (cd) cd.textContent = spLeft <= 0 ? 'Hết lượt hôm nay' : (G.sponsorReady() ? 'Sẵn sàng nhận!' : 'Hồi sau ' + G.fmtTime(G.sponsorTimeLeft()));
        const btn = $('#btnSponsor'); if (btn) { const dis = !G.sponsorReady(); if (btn.disabled !== dis) btn.disabled = dis; }
        hotCan('#winLayer [data-need]');
      } else if (top.name === 'spin') {
        const st = $('#spinTimer');
        if (st) st.textContent = S.spin.free >= 3 ? 'Đã tích đủ 3 lượt miễn phí' : 'Lượt miễn phí tiếp theo sau ' + G.fmtTime(D.SPIN_FREE_COOLDOWN - S.spin.rechT);
        hotCan('#winLayer [data-need]');
      } else if (['streamer', 'upgrades', 'pass', 'store', 'legacy'].includes(top.name)) {
        hotCan('#winLayer [data-need]');
      }
    }
    const sh = topSheet();
    if (sh) {
      if (sh.type === 'room') { hotCan('#sheetLayer [data-need]'); hotRoomSheet(sh); }
    }
    if (U.callout) hotCan('#calloutLayer [data-need]');
    if (U.modal === 'offline') { /* static */ }
  }
  function hotCan(sel) {
    $$(sel).forEach((btn) => {
      const w = btn.dataset.needWallet, need = parseFloat(btn.dataset.need);
      if (!w || !isFinite(need)) return;
      const ok = S.wallet[w] >= need;
      if (btn.disabled !== !ok) btn.disabled = !ok;
    });
  }
  function hotRoomSheet(sh) {
    const zs = S.zones[sh.zid];
    const acc = zs.roomAcc[sh.idx];
    const btn = $('#shCollectBtn');
    if (btn) {
      if (acc > 0) { btn.hidden = false; const t = '+ ' + fmt(acc) + ' ' + wi(zoneOf(sh.zid).wallet); const sp = btn.querySelector('span'); if (sp && sp.textContent !== t) sp.textContent = t; }
      else btn.hidden = true;
    }
    const tl = $('#shRoomTimer');
    if (tl && zs.roomStreamer[sh.idx]) {
      const cyc = G.roomCycle(sh.zid, sh.idx);
      const txt = zs.roomAcc[sh.idx] > 0 ? 'Đã đầy — thu ngay!' : (G.roomAutoCollect(sh.zid, sh.idx) ? 'Tự động thu sau ' + Math.ceil(Math.max(0, cyc - zs.roomTimer[sh.idx])) + 's' : 'Còn ' + Math.ceil(Math.max(0, cyc - zs.roomTimer[sh.idx])) + 's');
      if (tl.textContent !== txt) tl.textContent = txt;
    }
  }

  /* ======================================================================
   * WINDOWS
   * ====================================================================== */
  function openWindow(name) { U.stack = [{ name }]; sfx('open'); renderWindows(true); }
  function pushWindow(name, id) { U.stack.push({ name, id }); sfx('open'); renderWindows(true); }
  function backWindow() {
    if (U.modal) { if (U.modal !== 'offline') closeModal(); return; }
    if (U.sheets.length) { closeSheet(); return; }
    if (U.stack.length) { U.stack.pop(); sfx('close'); renderWindows(true); }
  }
  let lastWinSig = '';
  function renderWindows(resetScroll) {
    const layer = $('#winLayer');
    const top = topWindow();
    if (!top) { layer.innerHTML = ''; layer.classList.remove('active'); lastWinSig = ''; return; }
    layer.classList.add('active');
    // replay the entrance slide only when a different window opens; data refreshes (buying, merging,
    // claiming…) must keep the layout still, otherwise the whole window shifts under the finger
    const winSig = top.name + '|' + (top.id == null ? '' : top.id) + '|' + U.stack.length;
    const animate = winSig !== lastWinSig;
    lastWinSig = winSig;
    let keep = 0;
    if (!resetScroll) { const prev = layer.querySelector('.win-body'); if (prev) keep = prev.scrollTop; }
    layer.innerHTML = windowHTML(top);
    if (!animate) { const winEl = layer.querySelector('.window'); if (winEl) winEl.classList.add('no-anim'); }
    const nb = layer.querySelector('.win-body'); if (nb && keep) nb.scrollTop = keep;
    if (top.name === 'spin') applyWheelRotation(false);
  }
  function refreshWindow(resetScroll) {
    // re-render top window (keeps inner scroll unless resetScroll)
    renderWindows(!!resetScroll);
  }

  function windowHTML(entry) {
    switch (entry.name) {
      case 'streamers': return winFrame('Streamer', 'Bộ sưu tập · ' + G.ownedCount() + '/24', pill('gems') + pill('parts'), bodyStreamers(), 'streamers');
      case 'streamer': return winFrame('Hồ sơ Streamer', 'Chi tiết & nâng cấp', pill('gems') + pill('parts'), bodyStreamerDetail(entry.id), 'streamer');
      case 'gacha': return winFrame('Chiêu mộ', 'Tuyển streamer mới', pill('gems'), bodyGacha(), 'gacha');
      case 'upgrades': return winFrame('Nâng cấp', esc(zoneOf(U.activeZone).name), pill(zoneOf(U.activeZone).wallet), bodyUpgrades(), 'upgrades');
      case 'merge': return winFrame('Bàn ghép thiết bị', 'Ghép 2 món cùng cấp → Lv5', pill(zoneOf(U.activeZone).wallet), bodyMerge(), 'merge');
      case 'shop': return winFrame('Cửa hàng', 'Ưu đãi & vật phẩm', pill('gems') + pill('parts'), bodyShop(), 'shop');
      case 'spin': return winFrame('Vòng quay may mắn', '1 lượt miễn phí mỗi 10 phút', pill('gems'), bodySpin(), 'spin');
      case 'quests': return winFrame('Nhiệm vụ', S.quests.idx + '/' + D.QUESTS.length + ' hoàn thành', pill('coins') + pill('cash'), bodyQuests(), 'quests');
      case 'pass': return winFrame('Lộ trình Sao', 'Đang có ' + Math.min(stars(), 31) + '/31★ · nhận thưởng mốc', pill('gems') + pill('parts'), bodyPass(), 'pass');
      case 'store': return winFrame('Cửa hàng đặc biệt', 'Ưu đãi & nạp — mô phỏng, không thu tiền thật', pill('gems'), bodyStore(), 'store');
      case 'legacy': return winFrame('Cửa hàng Di sản', 'Nâng cấp vĩnh viễn cho mọi chi nhánh', `<span class="pill"><i>🏛️</i><b>${S.legacy.pts || 0} LP</b></span>`, bodyLegacy(), 'legacy');
      case 'settings': return winFrame('Cài đặt', 'Hệ thống & tiến trình', '', bodySettings(), 'settings');
      case 'help': return winFrame('Cách chơi', 'Hướng dẫn nhanh', '', bodyHelp(), 'help');
      case 'prestige': return winFrame('Chi nhánh mới', 'Creator Hub', '', bodyPrestige(), 'prestige');
      default: return '';
    }
  }

  function winFrame(title, sub, pills, body, winName) {
    return `<div class="window" data-win="${winName || ''}">
      <div class="win-head">
        <button class="win-back" data-act="winBack" aria-label="Quay lại">◀</button>
        <div class="win-title"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div>
        <div class="win-pills">${pills || ''}</div>
      </div>
      <div class="win-body" id="winBody">${body}</div>
    </div>`;
  }

  /* ---------- streamer collection ---------- */
  function sortedOwned() {
    return Object.keys(S.streamers).sort((a, b) => {
      const ra = D.RARITY_ORDER.indexOf(streamerOf(b).rarity), rb = D.RARITY_ORDER.indexOf(streamerOf(a).rarity);
      if (ra !== rb) return ra - rb;
      return streamerOf(b).base - streamerOf(a).base;
    });
  }
  function bodyStreamers() {
    const owned = sortedOwned();
    const f = U.streamerFilter || 'all';
    const unowned = D.STREAMERS.filter((d) => !S.streamers[d.id]).sort((a, b) => D.RARITY_ORDER.indexOf(b.rarity) - D.RARITY_ORDER.indexOf(a.rarity));
    const filteredOwned = owned.filter((id) => {
      const loc = G.streamerZone(id);
      if (f === 'live') return !!loc;
      if (f === 'idle') return !loc;
      return true;
    });
    const ownedCards = f === 'locked' ? '' : filteredOwned.map((id) => {
      const def = streamerOf(id), st = S.streamers[id];
      const loc = G.streamerZone(id); const tier = D.LOYALTY_TIERS[G.loyaltyTier(st.loyalty)];
      const req = G.cardLevelReq(st.lv); const pct = req ? Math.min(100, st.shards / req.shards * 100) : 100;
      return `<button class="scard rarity-${def.rarity}" data-act="openStreamer" data-id="${id}">
        <div class="sc-top"><span class="sc-rar">${def.rarity} · ${D.RARITY[def.rarity].label}</span><span class="sc-live ${loc ? '' : 'off'}">${loc ? '🔴 LIVE' : 'Rảnh'}</span></div>
        <div class="sc-ava">${Art.avatar(def, { cls: 'av-sc' })}</div>
        <b class="sc-name">${esc(def.name)}</b>
        <span class="sc-lv">Lv.${st.lv}${st.lv >= 6 ? ' · Bậc 2' : ''} · ${tier.icon}</span>
        <span class="sc-shards">${req ? st.shards + '/' + req.shards + ' mảnh' : 'Đã tối đa'}</span>
        <span class="sc-bar"><i style="width:${pct}%"></i></span>
      </button>`;
    }).join('');
    const lockedCards = (f === 'all' || f === 'locked') ? unowned.map((def) => `<button class="scard locked-card rarity-${def.rarity}" data-act="openWindow" data-win="gacha" title="Chiêu mộ để mở khóa">
        <div class="sc-top"><span class="sc-rar">${def.rarity} · ${D.RARITY[def.rarity].label}</span><span class="sc-live off">🔒</span></div>
        <div class="sc-ava">${Art.avatar(def, { cls: 'av-sc' })}</div>
        <b class="sc-name">${esc(def.name)}</b>
        <span class="sc-lv">${esc(def.niche)}</span>
        <span class="sc-shards">Chiêu mộ để mở</span>
      </button>`).join('') : '';
    const cards = ownedCards + lockedCards;
    return `<div class="sum-card">Sở hữu <b>${owned.length}/24</b> · Đang live <b>${G.assignedCount()}</b> · Rảnh <b>${Math.max(0, owned.length - G.assignedCount())}</b></div>
      <div class="filter-tabs">
        <button class="ftab${f === 'all' ? ' on' : ''}" data-act="setStreamerFilter" data-f="all">Tất cả (${D.STREAMERS.length})</button>
        <button class="ftab${f === 'live' ? ' on' : ''}" data-act="setStreamerFilter" data-f="live">🔴 Live (${G.assignedCount()})</button>
        <button class="ftab${f === 'idle' ? ' on' : ''}" data-act="setStreamerFilter" data-f="idle">Rảnh (${Math.max(0, owned.length - G.assignedCount())})</button>
        <button class="ftab${f === 'locked' ? ' on' : ''}" data-act="setStreamerFilter" data-f="locked">🔒 (${unowned.length})</button>
      </div>
      <div class="streamer-grid">${cards || '<div class="note-box" style="grid-column:1/-1;text-align:center">Không có streamer nào trong mục này.</div>'}</div>
      <div class="note-box">💡 Thẻ trùng từ <b>Chiêu mộ</b> tự chuyển thành mảnh. Mỗi cấp ×1.3 thu nhập; mốc <b>Lv.6 (Bậc 2)</b> thêm ×1.5. Chạm thẻ để nâng cấp, tặng quà & nâng thiết bị.</div>`;
  }

  /* ---------- streamer detail ---------- */
  function bodyStreamerDetail(id) {
    const def = streamerOf(id); if (!def) return '';
    const st = S.streamers[id]; const rar = D.RARITY[def.rarity];
    const tierIdx = G.loyaltyTier(st.loyalty), tier = D.LOYALTY_TIERS[tierIdx], nextTier = D.LOYALTY_TIERS[tierIdx + 1] || null;
    const loc = G.streamerZone(id);
    const req = G.cardLevelReq(st.lv);
    const lvPct = nextTier ? Math.min(100, (st.loyalty - tier.need) / (nextTier.need - tier.need) * 100) : 100;
    const mult = G.cardLevelMult(st.lv) * (1 + D.LOYALTY_BONUS_PER_TIER * tierIdx) * (1 + D.GEAR[0].per * st.gear[0]) * (1 + D.GEAR[1].per * st.gear[1]);
    const baseCycle = def.base * mult;

    let status;
    if (loc) status = `<span class="live">🔴 Live · ${esc(zoneOf(loc.zid).name)} / ${esc(zoneOf(loc.zid).rooms[loc.idx].name)}</span><button class="btn btn-ghost btn-sm" data-act="unassign" data-id="${id}">Rút khỏi phòng</button>`;
    else status = `<span class="idle">⚪ Đang rảnh — chạm phòng stream trên sân khấu để xếp vào</span>`;

    const canLv = req && st.shards >= req.shards && S.wallet.gems >= req.gems;
    let lvBtn;
    if (!req) lvBtn = `<button class="btn btn-ghost btn-big" disabled>ĐÃ TỐI ĐA Lv.10</button>`;
    else lvBtn = `<button class="btn btn-gold btn-big btn-block${canLv ? ' can' : ''}" data-act="lvCard" data-id="${id}" data-need="1" data-need-wallet="x">${req.gradeUp ? '🌟 Đột phá Bậc 2 — Lv.' + (st.lv + 1) : 'Nâng cấp — Lv.' + (st.lv + 1)} · ${req.shards} mảnh · ${req.gems}💎</button>`;
    // fix data-need: custom affordability handled by us (needs shards+gems) -> remove data-need attr & manage class in hot via [data-afford]
    lvBtn = lvBtn.replace('data-need="1" data-need-wallet="x"', `data-afford="card" data-id="${id}"`);

    const giftBtns = D.GIFTS.map((g, gi) => {
      const ok = S.wallet.gems >= g.price;
      return `<button class="gift-btn" data-act="gift" data-id="${id}" data-g="${gi}" data-need="${g.price}" data-need-wallet="gems" title="Tặng ${esc(g.name)}: +${g.add} fan loyalty">
        ${Art.giftIconHTML(gi, g.icon)}<b>${esc(g.name)}</b><small>+${g.add} · ${g.price}💎</small></button>`;
    }).join('');

    const gearRows = D.GEAR.map((g, gi) => {
      const glv = st.gear[gi] || 0; const maxed = glv >= D.GEAR_MAX_LEVEL; const cost = maxed ? 0 : D.GEAR_PART_COST[glv];
      const pips = Array.from({ length: D.GEAR_MAX_LEVEL }, (_, k) => `<i class="${k < glv ? 'on' : ''}"></i>`).join('');
      let note = '';
      if (gi === 0) note = glv >= st.lv ? `<span class="ok-txt">✓ Đang bật tự động thu (Mic ${glv} ≥ Lv.${st.lv})</span>` : `<span class="warn-txt">Cần Mic cấp ${st.lv} để tự động thu (hiện cấp ${glv})</span>`;
      return `<div class="gear-row">
        <div class="gear-ico">${g.icon}</div>
        <div class="gear-mid"><b>${esc(g.name)} <em>Lv.${glv}</em></b><small>${esc(g.desc)}</small><div class="pips">${pips}</div>${note}</div>
        <div class="gear-btn">${maxed ? '<span class="note-box" style="padding:4px 6px">Max</span>' : `<button class="btn btn-blue btn-sm" data-act="gearUp" data-id="${id}" data-g="${gi}" data-need="${cost}" data-need-wallet="parts">${cost}⚙️</button>`}</div>
      </div>`;
    }).join('');

    return `<div class="sd-hero rarity-${def.rarity}">
        <div class="sd-ava">${Art.avatar(def, { cls: 'av-sd' })}</div>
        <div class="sd-info">
          <div class="sd-tags"><span class="tag rar">${def.rarity} · ${rar.label}</span><span class="tag">${tier.icon} ${esc(tier.name)}</span></div>
          <div class="sd-name">${esc(def.name)}</div>
          <div class="sd-handle">@${esc(def.handle)} · ${def.icon} ${esc(def.niche)}</div>
          <p class="sd-quote">“${esc(def.quote)}”</p>
          <div class="sd-status">${status}</div>
        </div>
      </div>
      <div class="stat-row">
        <div class="stat-box"><small>Thu nhập cơ bản/chu kỳ</small><b>${fmt(baseCycle)} ${wi(loc ? zoneOf(loc.zid).wallet : 'coins')}</b></div>
        <div class="stat-box"><small>Hệ số hiện tại</small><b>×${mult.toFixed(2)}</b></div>
        <div class="stat-box"><small>Mảnh thẻ</small><b>${st.shards}${req ? '/' + req.shards : ''}</b></div>
      </div>
      <div class="g-card">
        <div class="g-head"><b>🎴 Cấp thẻ — Lv.${st.lv}/10 ${st.lv >= 6 ? '· Bậc 2' : '· Bậc 1'}</b><span>${req ? 'Mảnh ' + Math.min(st.shards, req.shards) + '/' + req.shards : 'Tối đa'}</span></div>
        <div class="pbar"><i style="width:${req ? Math.min(100, st.shards / req.shards * 100) : 100}%"></i></div>
        <div class="g-row">${lvBtn}</div>
        <div class="g-row"><small>Mỗi cấp ×1.3 thu nhập; Lv.6 (Đột phá Bậc 2) thêm ×1.5 và mở 5 cấp tiếp theo. Mảnh thẻ nhận từ Chiêu mộ trùng thẻ, vòng quay & cửa hàng.</small></div>
      </div>
      <div class="g-card">
        <div class="g-head"><b>💗 Fan Loyalty — ${tier.icon} ${esc(tier.name)}</b><span>${st.loyalty}${nextTier ? ' / ' + nextTier.need : ''} · +${Math.round(tierIdx * D.LOYALTY_BONUS_PER_TIER * 100)}% thu nhập</span></div>
        <div class="pbar"><i style="width:${lvPct.toFixed(1)}%"></i></div>
        <div class="gift-grid">${giftBtns}</div>
        <div class="g-row"><small>Tặng quà tăng điểm fan loyalty. Mỗi hạng mới +${Math.round(D.LOYALTY_BONUS_PER_TIER * 100)}% thu nhập của streamer này kèm thưởng ngọc & linh kiện.</small></div>
      </div>
      <div class="g-card">
        <div class="g-head"><b>🎧 Thiết bị stream</b><span>Nâng bằng Linh kiện ⚙️</span></div>
        ${gearRows}
      </div>`;
  }

  /* ---------- gacha ---------- */
  function bodyGacha() {
    const g = S.gacha;
    const leftS = Math.max(0, D.GACHA.pityS - g.sinceS), leftA = Math.max(0, D.GACHA.pityA - g.sinceA);
    const pctA = Math.min(100, (g.sinceA / D.GACHA.pityA) * 100);
    const pctS = Math.min(100, (g.sinceS / D.GACHA.pityS) * 100);
    const feat = ['aurora', 'nova'].map((id) => streamerOf(id));
    const topPool = D.STREAMERS.filter((d) => d.rarity === 'S' || d.rarity === 'A').slice(0, 8);
    const hist = U.gachaHistory.slice(0, 10).map((r) => {
      const d = streamerOf(r.id), c = D.RARITY[r.rarity].color;
      return `<span class="hist-dot" style="--c:${c}" title="${esc(d.name)} (${r.rarity})${r.isNew ? ' · MỚI' : ' · +' + r.shards + ' mảnh'}">${d.icon}</span>`;
    }).join('');
    return `<div class="gacha-banner">
        <div class="gb-txt">
          <span class="gb-tag">BỘ THẺ THƯỜNG</span>
          <b>Chiêu mộ<br>Streamer</b>
          <small>24 nhân tài livestream — 2 Huyền thoại (S) đang chờ bạn!</small>
        </div>
        <div class="gb-feat">${feat.map((d) => `<div class="gb-ava">${Art.avatar(d, { cls: 'av-gb' })}<span>${esc(d.name)}</span></div>`).join('')}</div>
      </div>
      <div class="rate-row">
        ${D.RARITY_ORDER.slice().reverse().map((k) => `<div class="rate-pill" style="--c:${D.RARITY[k].color}"><b>${k}</b><em>${D.RARITY[k].label}</em><span>${D.GACHA.rates[k]}%</span></div>`).join('')}
      </div>
      <div class="pity-bars" id="gachaPity">
        <div class="pity-bar-card">
          <div class="pb-top"><span>Bảo hiểm A+</span><b>còn ${leftA} lượt</b></div>
          <div class="pbar"><i style="width:${pctA.toFixed(0)}%"></i></div>
        </div>
        <div class="pity-bar-card">
          <div class="pb-top"><span>Bảo hiểm S</span><b>còn ${leftS} lượt</b></div>
          <div class="pbar"><i style="width:${pctS.toFixed(0)}%"></i></div>
        </div>
      </div>
      <div class="pull-btns">
        <button class="btn ${g.freeFirstPull ? 'btn-green can' : 'btn-blue'} btn-big" data-act="pull" data-n="1"><b>Chiêu mộ ×1</b><small>${g.freeFirstPull ? 'MIỄN PHÍ · Bảo đảm B!' : '100 💎'}</small></button>
        <button class="btn btn-gold btn-big" data-act="pull" data-n="10"><b>Chiêu mộ ×10</b><small>900 💎 <s>1.000</s></small></button>
      </div>
      ${hist ? `<div class="hist-row"><span>Gần đây:</span>${hist}</div>` : ''}
      <div class="sec-title"><b>🌟 Nhân tài nổi bật (S & A)</b><span>Đã quay ${g.pulls} lượt</span></div>
      <div class="gacha-pool-preview">
        ${topPool.map((d) => `<div class="gp-item" style="--rc:${D.RARITY[d.rarity].color}"><div class="gp-ava">${Art.avatar(d)}</div><span>${esc(d.name)}</span><small>${d.rarity}${S.streamers[d.id] ? ' · ✓' : ''}</small></div>`).join('')}
      </div>
      <div class="note-box">💡 Thẻ trùng → mảnh: C+10 · B+15 · A+25 · S+40. <b>Chiêu mộ ×10 bảo đảm ít nhất 1 streamer MỚI</b> khi bộ sưu tập chưa đủ 24. Ngọc 💎 kiếm miễn phí từ nhiệm vụ, Lộ trình Sao, vòng quay, điểm danh & tiếp thị đối tác.</div>`;
  }

  /* ---------- upgrades ---------- */
  function bodyUpgrades() {
    const zid = U.activeZone, zd = zoneOf(zid), zs = S.zones[zid];
    const tabs = D.ZONES.map((z) => {
      const zz = S.zones[z.id];
      const sub = zz.unlocked ? (z.id === zid ? 'Đang xem' : 'Đã mở') : '🔒 ' + z.unlockStars + '★';
      return `<button class="ztab${z.id === zid ? ' active' : ''}${zz.unlocked ? '' : ' locked'}" data-act="winZoneTab" data-z="${z.id}"><span>${z.icon}</span><b>${esc(z.name)}</b><small>${sub}</small></button>`;
    }).join('');
    if (!zs.unlocked) {
      return `<div class="ztabs">${tabs}</div>
        <div class="zone-locked" style="margin-top:2px">
          <div class="zl-ico">${zd.icon}</div>
          <h2 class="zl-title">${esc(zd.name)}</h2>
          <p class="zl-sub">Chưa mở khóa — cần ${zd.unlockStars}★ (bạn có ${stars()}★)</p>
          <button class="btn btn-gold btn-big" data-act="goZone" data-z="${zd.id}">Xem khu vực & mở khóa</button>
        </div>`;
    }
    const wicon = wi(zd.wallet);
    const cards = zd.upgrades.map((u) => {
      const inf = G.upgradeInfo(zid, u.key);
      const lvTxt = (u.key === 'recep' || u.key === 'staff' || u.key === 'runner') ? `Đang có ${inf.cur}` : `Cấp ${inf.cur}/${u.max}`;
      const btn = inf.maxed ? '<button class="btn btn-sm" disabled>TỐI ĐA</button>'
        : `<button class="btn btn-gold btn-sm" data-act="buyUp" data-z="${zid}" data-k="${u.key}" data-need="${inf.next}" data-need-wallet="${inf.wallet}">Nâng<br><small>${fmt(inf.next)}${wicon}</small></button>`;
      return `<div class="up-card">
        <div class="up-ico">${u.icon}</div>
        <div class="up-mid"><b>${esc(u.name)}</b><small>${esc(u.desc)}</small><em>${lvTxt}</em></div>
        <div class="up-btn">${btn}</div>
      </div>`;
    }).join('');
    return `<div class="ztabs">${tabs}</div>
      ${cards}
      <div class="note-box"><b>Mẹo vận hành:</b> Lễ tân đón fan (mỗi lễ tân 1 fan/1.4s). Nhân viên quầy giúp slot phụ (mở ở Cấp 10) chạy 100% thay vì 35%. Runner tăng tiền boa +15%/người. Mời thêm fan +2 sức chứa & fan ghé nhanh hơn. Tăng tốc nhân viên +20% mọi tốc độ. Nâng cấp toàn khu +25% mọi quầy.</div>`;
  }

  /* ---------- merge table (Bàn ghép thiết bị) ---------- */
  function mergeCellHTML(k, sel, popK) {
    const M = D.MERGE, it = S.merge.grid[k];
    let cls = 'mg-cell', inner = '';
    if (it) {
      const c = M.chain[it.lv - 1];
      cls += ' has lv' + it.lv;
      if (sel === k) cls += ' sel';
      else if (sel >= 0) {
        const si = S.merge.grid[sel];
        if (si && si.lv === it.lv && it.lv < M.chain.length) cls += ' target';
      }
      if (popK === k) cls += ' pop';
      inner = `<span class="mg-ico">${c.icon}</span><i class="mg-lv">Lv${it.lv}</i>`;
    }
    return `<button class="${cls}" data-act="mergeCell" data-k="${k}" aria-label="Ô ${k + 1}">${inner}</button>`;
  }
  function bodyMerge() {
    const M = D.MERGE, zid = U.activeZone, zd = zoneOf(zid), zs = S.zones[zid];
    const sel = G.getMergeSel(), g = S.merge.grid, gi = G.mergeGenInfo();
    const popK = U.mergePopK; U.mergePopK = -1;
    const targetIdx = G.mergeRoomTarget(zid);
    // decoration stars per room of the active zone
    const roomRows = zd.rooms.map((rm, i) => {
      if (zs.roomLv[i] <= 0) return `<div class="mg-room locked"><span class="mg-rn">${esc(rm.name)}</span><span class="mg-rs"><i>★</i><i>★</i><i>★</i><i>★</i><i>★</i></span><em>Chưa mở</em></div>`;
      const d = G.roomDecor(zid, i);
      const stars = Array.from({ length: M.decorMax }, (_, k) => `<i class="${k < d ? 'on' : ''}">★</i>`).join('');
      return `<div class="mg-room${d >= M.decorMax ? ' full' : ''}${targetIdx === i ? ' next' : ''}"><span class="mg-rn">${esc(rm.name)}</span><span class="mg-rs">${stars}</span><em>${d >= M.decorMax ? '+1⭐ đã nhận' : '+' + Math.round((G.decorMult(zid, i) - 1) * 100) + '% thu'}</em></div>`;
    }).join('');
    const cells = g.map((_, k) => mergeCellHTML(k, sel, popK)).join('');
    // selection info / install button
    let selHTML = `<div class="mg-hint">👆 <b>Kéo thả</b> hoặc chạm 2 món <b>cùng cấp</b> để ghép (tối đa Lv5). Chạm <b>📦 Nhận thiết bị</b> để lấy Mic Lv1.</div>`;
    if (sel >= 0 && g[sel]) {
      const it = g[sel], ch = M.chain[it.lv - 1];
      let btns = '';
      if (it.lv >= M.chain.length) {
        if (targetIdx >= 0) btns = `<button class="btn btn-gold btn-sm" data-act="mergeInstall">🛠️ Lắp vào ${esc(zd.rooms[targetIdx].name)} (+1★)</button>`;
        else btns = `<button class="btn btn-ghost btn-sm" disabled>${zd.rooms.every((r, i) => zs.roomLv[i] <= 0) ? 'Mở phòng trước để lắp' : 'Các phòng đã đủ 5★'}</button>`;
      }
      selHTML = `<div class="mg-selbox"><span class="mg-sico">${ch.icon}</span><div class="mg-stxt"><b>${esc(ch.name)} <em>Lv${it.lv}</em></b><small>${esc(ch.desc)}</small></div><div class="mg-sbtns">${btns}<button class="btn btn-ghost btn-sm" data-act="mergeDiscard" title="Bỏ thiết bị này" aria-label="Bỏ thiết bị">🗑️</button></div></div>`;
    }
    const openRooms = zd.rooms.filter((r, i) => zs.roomLv[i] > 0).length;
    const fullRooms = G.fullDecorRooms(zid);
    const setDone = G.decorSetDone(zid);
    const canGen = gi.charges > 0 && gi.free > 0;
    const cdTxt = gi.charges >= gi.max ? 'Đã tích đủ lượt nhận' : 'Lượt kế tiếp sau ' + Math.ceil(gi.nextIn) + 's';
    const rf = M.refill, canRefill = gi.charges < gi.max;
    return `<div class="mg-top">
        <div class="mg-stat"><span>🛋️ Trang trí <b>${esc(zd.name)}</b>${setDone ? ' <i class="set-done">🏆 Bộ sưu tập hoàn hảo +' + Math.round(M.setBonus * 100) + '% thu khu!</i>' : ''}</span><em>${fullRooms}/${openRooms} phòng đủ 5★ · +${fullRooms}⭐</em></div>
        <div class="mg-rooms">${roomRows}</div>
      </div>
      <div class="mg-bar">
        <button class="btn btn-gold mg-gen${canGen ? ' can' : ''}" data-act="mergeGen" id="btnMergeGen" ${canGen ? '' : 'disabled'}><span>📦 Nhận thiết bị</span><small id="mgCharges">${gi.charges}/${gi.max}</small></button>
        <button class="btn btn-blue btn-sm mg-refill" data-act="refillCrates" data-need="${rf.gems}" data-need-wallet="gems" ${canRefill ? '' : 'disabled'} title="Nạp đầy +${rf.charges} lượt nhận bằng ${rf.gems}💎">⚡ +${rf.charges} · ${rf.gems}💎</button>
        <div class="mg-cd" id="mgGenCd">${cdTxt}</div>
      </div>
      <div class="mg-grid" id="mergeGrid">${cells}</div>
      ${selHTML}
      <div class="note-box">💡 <b>Luồng trang trí:</b> Ghép Mic Lv1 → Bộ trộn âm Lv2 → Đèn Lv3 → Camera Lv4 → <b>Gói studio Lv5</b>. Lắp Gói studio vào phòng = <b>+1★ trang trí</b> (+${Math.round(M.decorPerStar * 100)}% thu nhập phòng, tối đa ${M.decorMax}★). Phòng đủ <b>5★</b> tặng thêm <b>+1⭐ thế giới</b>. Khi <b>tất cả phòng của khu</b> đều đã mở và đạt 5★: <b>Bộ sưu tập hoàn hảo +${Math.round(M.setBonus * 100)}% thu nhập cả khu</b> + khung 👑 vàng. Lượt nhận hồi ${gi.cooldown}s/lượt (giảm bởi Di sản), tích tối đa ${M.genMaxCharges}.</div>`;
  }

  /* ---------- shop ---------- */
  function bodyShop() {
    const boosters = D.SHOP.boosters.map((b) => `<div class="shop-card">
        <div class="shop-ico">${b.icon}</div>
        <div class="shop-mid"><b>${esc(b.name)}</b><small>${esc(b.desc)}</small></div>
        <button class="btn btn-gold btn-sm" data-act="buyBooster" data-id="${b.id}" data-need="${b.gems}" data-need-wallet="gems">${b.gems} 💎</button>
      </div>`).join('');
    const piggy = S.piggy.gems;
    const piggyOpen = G.piggyUnlocked();
    const spLeft = G.sponsorLeftToday();
    const ds = G.dailyStreakInfo();
    const stAvail = G.starterPackAvailable();
    const days = Array.from({ length: D.DAILY.streakCycle }, (_, k) =>
      `<span class="st-day${k === ds.dayIdx && !ds.claimedToday ? ' cur' : ''}${k < ds.dayIdx || (k === ds.dayIdx && ds.claimedToday) ? ' past' : ''}${k === D.DAILY.streakCycle - 1 ? ' big' : ''}" title="Ngày ${k + 1}: ${D.DAILY.streakGems[k]}💎 + ${D.DAILY.streakParts[k]}⚙️"><i>${k + 1}</i><b>${D.DAILY.streakGems[k]}</b></span>`).join('');
    return `<div class="shop-grid">
        <div class="shop-card shop-store-cta" data-act="openWindow" data-win="store" role="button" tabindex="0">
          <div class="shop-ico">💳</div>
          <div class="shop-mid"><b>Cửa hàng đặc biệt ${stAvail ? '<i class="x2tag">Gói Khởi Đầu đang mở!</i>' : ''}</b><small>Gói Khởi Đầu ${D.STORE.starter.usd}$ · VIP Pass ${D.STORE.vipPass.usd}$ · Túi Ngọc · thông tin tài trợ (mô phỏng)</small></div>
          <span class="btn btn-pink btn-sm">Mở ➜</span>
        </div>
      </div>
      <div class="sec-title"><b>🎁 Miễn phí mỗi ngày</b><span>Chơi là có — không nạp tiền thật</span></div>
      <div class="shop-grid">
        <div class="shop-card shop-free">
          <div class="shop-ico">📣</div>
          <div class="shop-mid"><b>Tiếp thị đối tác</b><small>+${D.SHOP.sponsorGems} 💎 mỗi ${D.SHOP.sponsorCooldown / 60} phút · còn <b>${spLeft}/${D.SHOP.sponsorDailyLimit}</b> lượt hôm nay</small><span class="shop-cd" id="shopSponsorCd">${spLeft <= 0 ? 'Hết lượt hôm nay' : (G.sponsorReady() ? 'Sẵn sàng nhận!' : 'Hồi sau ' + G.fmtTime(G.sponsorTimeLeft()))}</span></div>
          <button class="btn btn-gold btn-sm" data-act="sponsor" id="btnSponsor" ${spLeft <= 0 ? 'disabled' : ''}>Nhận</button>
        </div>
        <div class="shop-card shop-free shop-daily">
          <div class="shop-ico">📅</div>
          <div class="shop-mid"><b>Điểm danh ${D.DAILY.streakCycle} ngày</b><small>${ds.claimedToday ? 'Đã điểm danh hôm nay · chuỗi ' + S.daily.streak + ' ngày' : `Hôm nay (ngày ${ds.dayNo}/${D.DAILY.streakCycle}): +${ds.gems} 💎 · +${ds.parts} ⚙️${ds.weekBonus ? ' 🎉 thưởng tuần!' : ''}`}</small>
            <div class="streak-row">${days}</div>
          </div>
          <button class="btn ${ds.claimedToday ? 'btn-ghost' : 'btn-gold'} btn-sm" data-act="daily" ${ds.claimedToday ? 'disabled' : ''}>${ds.claimedToday ? 'Đã nhận' : 'Điểm danh'}</button>
        </div>
      </div>
      <div class="sec-title"><b>⏩ Tua nhanh thời gian</b><span>Nhận ngay thu nhập của mọi quầy + phòng</span></div>
      <div class="shop-grid">${boosters}</div>
      <div class="sec-title"><b>⭐ Ưu đãi khác</b><span>Dùng Ngọc 💎</span></div>
      <div class="shop-grid">
        <div class="shop-card"><div class="shop-ico">🚀</div><div class="shop-mid"><b>Nhân đôi thu nhập ×2</b><small>×2 mọi thu nhập trong ${D.SHOP.x2.seconds / 60} phút (cộng dồn tối đa ${D.SHOP.x2Ad.maxStackSec / 60} phút)</small></div><button class="btn btn-gold btn-sm" data-act="buyX2" data-need="${D.SHOP.x2.gems}" data-need-wallet="gems">${D.SHOP.x2.gems} 💎</button></div>
        <div class="shop-card"><div class="shop-ico">🃏</div><div class="shop-mid"><b>Túi mảnh thẻ</b><small>+${D.SHOP.shardPack.parts} mảnh cho 1 streamer ngẫu nhiên bạn sở hữu</small></div><button class="btn btn-gold btn-sm" data-act="buyShardPack" data-need="${D.SHOP.shardPack.gems}" data-need-wallet="gems">${D.SHOP.shardPack.gems} 💎</button></div>
        <div class="shop-card"><div class="shop-ico">⚙️</div><div class="shop-mid"><b>Túi linh kiện</b><small>+${D.SHOP.partsPack.parts} ⚙️ nâng thiết bị streamer</small></div><button class="btn btn-gold btn-sm" data-act="buyPartsPack" data-need="${D.SHOP.partsPack.gems}" data-need-wallet="gems">${D.SHOP.partsPack.gems} 💎</button></div>
        <div class="shop-card">
          <div class="shop-ico">🐷</div>
          <div class="shop-mid"><b>Heo tiết kiệm</b><small>${piggyOpen ? `Mỗi lần nâng quầy/phòng thả thêm ngọc vào heo (tối đa ${D.PIGGY_CAP} 💎). Đập heo khi có ≥ 30 💎.` : '🔒 Mở khóa khi đạt 6★ để tích lũy ngọc tự động!'}</small>
            ${piggyOpen ? `<div class="pbar" style="margin:3px 0"><i id="piggyFill" style="width:${(piggy / D.PIGGY_CAP * 100).toFixed(0)}%"></i></div><span class="shop-cd">Heo đang có ${piggy} / ${D.PIGGY_CAP} 💎</span>` : ''}
          </div>
          <button class="btn btn-gold btn-sm" data-act="popPiggy" ${piggyOpen && piggy >= 30 ? '' : 'disabled'}>${piggyOpen ? 'Đập heo' : '🔒 6★'}</button>
        </div>
      </div>
      <div class="note-box">Bản web mô phỏng học tập — không có giao dịch thật. Tua nhanh tính theo thu nhập hiện tại của mọi quầy + phòng (chưa kể boa). Nạp hộp ghép bằng 💎 nằm trong cửa sổ Bàn ghép.</div>`;
  }

  /* ---------- spin ---------- */
  function wheelGradient() {
    const n = D.SPIN_SECTORS.length, step = 360 / n;
    return `conic-gradient(${D.SPIN_SECTORS.map((s, i) => `${WHEEL_COLORS[i % WHEEL_COLORS.length]} ${i * step}deg ${(i + 1) * step}deg`).join(',')})`;
  }
  function bodySpin() {
    const n = D.SPIN_SECTORS.length, step = 360 / n;
    const labels = D.SPIN_SECTORS.map((s, i) => {
      const ang = i * step + step / 2;
      return `<div class="wheel-label" style="transform: rotate(${ang}deg) translateY(-88px) rotate(${-ang}deg)"><span>${s.icon}</span><small>${esc(s.label)}</small></div>`;
    }).join('');
    const freeTxt = S.spin.free > 0 ? `Quay miễn phí (còn ${S.spin.free})` : 'Hết lượt miễn phí';
    return `<div class="wheel-wrap">
        <div class="wheel-pointer">▼</div>
        <div class="wheel" id="wheel" style="background:${wheelGradient()}">${labels}<div class="wheel-hub">🎡</div></div>
      </div>
      <div class="spin-result" id="spinResult">${U.spinResult || 'Nhấn quay để thử vận may! Phần thưởng tính theo thu nhập hiện tại.'}</div>
      <div class="spin-btns">
        <button class="btn btn-gold btn-big" data-act="spinFree" id="btnSpinFree" ${S.spin.free > 0 && !U.spinning ? '' : 'disabled'}>${freeTxt}</button>
        <button class="btn btn-blue btn-big" data-act="spinPaid" data-need="${D.SPIN_EXTRA_COST}" data-need-wallet="gems" ${!U.spinning ? '' : 'disabled'}>Quay thêm · ${D.SPIN_EXTRA_COST} 💎</button>
      </div>
      <div class="spin-timer" id="spinTimer">${S.spin.free >= 3 ? 'Đã tích đủ 3 lượt miễn phí' : 'Lượt miễn phí tiếp theo sau ' + G.fmtTime(D.SPIN_FREE_COOLDOWN - S.spin.rechT)}</div>
      <div class="note-box">Mỗi ${D.SPIN_FREE_COOLDOWN / 60} phút được 1 lượt quay miễn phí (tích tối đa 3). Ô "Xu/$ nhỏ-lớn" nhân theo thu nhập/phút hiện tại của bạn.</div>`;
  }
  function applyWheelRotation(animate) {
    const w = $('#wheel'); if (!w) return;
    if (!animate) { w.style.transition = 'none'; w.style.transform = `rotate(${U.wheelRot}deg)`; void w.offsetWidth; w.style.transition = ''; return; }
    w.style.transition = 'transform 3.4s cubic-bezier(.16,.84,.24,1)';
    w.style.transform = `rotate(${U.wheelRot}deg)`;
  }
  function spinRewardText(res) {
    const r = res.reward;
    if (r.coins) return `+${fmt(r.coins)} 💰`;
    if (r.cash) return `+${fmt(r.cash)} 💵`;
    if (r.gems) return `+${fmt(r.gems)} 💎`;
    if (r.parts) return `+${fmt(r.parts)} ⚙️`;
    if (r.shards) return `+${r.shards} mảnh ${esc(streamerOf(r.shardId).name)} 🃏`;
    if (r.boost) return `×2 thu nhập trong ${r.boost / 60} phút 🚀`;
    return 'phần thưởng!';
  }
  function doSpin(useFree) {
    if (U.spinning) return;
    const res = G.spin(useFree);
    if (!res.ok) {
      if (res.reason === 'free') toast('Hết lượt quay miễn phí — chờ hồi hoặc quay bằng 💎', 'info', '🎡');
      else toast('Không đủ ngọc! Cần ' + res.cost + ' 💎', 'bad', '💎');
      sfx('bad'); return;
    }
    U.spinning = true;
    const step = 360 / D.SPIN_SECTORS.length;
    const targetMid = res.idx * step + step / 2;
    const cur = ((U.wheelRot % 360) + 360) % 360;
    const need = (360 - targetMid - cur + 360) % 360;
    U.wheelRot += 360 * 5 + need;
    applyWheelRotation(true);
    const sf = $('#btnSpinFree'), sp = $('#btnSpinPaid');
    if (sf) sf.disabled = true; if (sp) sp.disabled = true;
    sfx('spin');
    const txt = spinRewardText(res);
    setTimeout(() => {
      U.spinning = false;
      U.spinResult = `${res.sector.icon} <b>${esc(res.sector.label)}</b> — ${txt}`;
      refreshWindow(false);
      hotTop();
      toast('Vòng quay: ' + res.sector.label + ' — ' + txt, 'star', res.sector.icon);
      sfx(res.reward.gems >= 100 ? 'epic' : 'quest');
    }, 3500);
  }

  /* ---------- quests ---------- */
  function rewardHTML(r) {
    const parts = [];
    if (r.coins) parts.push(`<span class="rw">💰 ${fmt(r.coins)}</span>`);
    if (r.cash) parts.push(`<span class="rw">💵 ${fmt(r.cash)}</span>`);
    if (r.gems) parts.push(`<span class="rw">💎 ${fmt(r.gems)}</span>`);
    if (r.parts) parts.push(`<span class="rw">⚙️ ${fmt(r.parts)}</span>`);
    return parts.join('');
  }
  function secsToMidnight() {
    const d = new Date(G.nowMs()); const n = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0);
    return Math.max(0, Math.floor((n.getTime() - d.getTime()) / 1000));
  }
  function bodyQuests() {
    const idx = S.quests.idx, q = G.currentQuest();
    let html = `<div class="qtop"><span>Hành trình studio</span><b>${idx}/${D.QUESTS.length}</b></div>
      <div class="pbar"><i style="width:${idx / D.QUESTS.length * 100}%"></i></div>`;
    if (q) {
      html += `<div class="qw-card">
          <div class="qw-ico">${QUEST_ICON[q.type] || '📜'}</div>
          <div class="qw-body">
            <div class="qw-tag">Nhiệm vụ #${idx + 1}</div>
            <div class="qw-text">${esc(q.text)}</div>
            <div class="pbar"><i id="qwFill" style="width:0%"></i></div>
            <div class="qw-row"><span id="qwCount">0 / 0</span><span class="rw-list">${rewardHTML(q.reward)}</span></div>
          </div>
        </div>
        <button class="btn btn-gold btn-big btn-block" id="btnClaimQuest" data-act="claimQuest" disabled>Nhận thưởng</button>`;
      const nexts = D.QUESTS.slice(idx + 1, idx + 3);
      if (nexts.length) html += `<div class="qn-box"><div class="qn-title">Tiếp theo</div>${nexts.map((nq) => `<div class="qn-row"><span>${QUEST_ICON[nq.type] || '📜'}</span><span>${esc(nq.text)}</span></div>`).join('')}</div>`;
      if (G.canPrestige()) html += prestigeTeaserHTML();
    } else {
      html += `<div class="qw-card done"><div class="qw-ico">🏆</div><div class="qw-body"><div class="qw-text">Hoàn thành toàn bộ 30 nhiệm vụ!</div><div class="qw-row"><span>Hành trình đầu tiên đã trọn vẹn — Creator Hub đang chờ.</span></div></div></div>`;
      html += prestigeTeaserHTML();
    }
    // daily quests (reset every local midnight)
    const dq = D.DAILY.quests.map((q) => {
      const inf = G.dailyQuestInfo(q);
      const pct = Math.min(100, inf.cur / inf.target * 100);
      const btn = inf.claimed ? `<button class="btn btn-ghost btn-sm" id="dqBtn-${q.id}" disabled>✓</button>`
        : inf.done ? `<button class="btn btn-green btn-sm can" id="dqBtn-${q.id}" data-act="claimDailyQ" data-id="${q.id}">Nhận!</button>`
        : `<button class="btn btn-ghost btn-sm" id="dqBtn-${q.id}" disabled>${inf.cur}/${inf.target}</button>`;
      return `<div class="dq-row" data-dq="${q.id}">
          <span class="dq-ico">${q.icon}</span>
          <div class="dq-mid"><b>${esc(q.name)} <em>${inf.cur}/${inf.target}</em></b><div class="pbar"><i id="dqFill-${q.id}" style="width:${pct.toFixed(0)}%"></i></div></div>
          <span class="rw-list">${rewardHTML(q.reward)}</span>
          ${btn}
        </div>`;
    }).join('');
    html += `<div class="sec-title"><b>📅 Nhiệm vụ hằng ngày</b><span>Làm mới sau ${G.fmtTime(secsToMidnight())}</span></div>
      <div class="dq-box">${dq}</div>
      <div class="note-box">Nhiệm vụ chính nhận thưởng theo thứ tự (nhận nhanh bằng cách chạm thanh nhiệm vụ trên cùng khi đã xong). Nhiệm vụ hằng ngày làm mới lúc 0h mỗi ngày — nhận thưởng ngay trong bảng này.</div>`;
    return html;
  }
  function prestigeTeaserHTML() {
    return `<div class="prestige-teaser"><b>🌟 Đã đủ điều kiện chuyển lên Creator Hub!</b><span>Làm mới khu vực, giữ streamer & ngọc, nhận ×${D.PRESTIGE.mult} thu nhập vĩnh viễn.</span><button class="btn btn-gold btn-block" data-act="openWindow" data-win="prestige">🌟 Chuyển chi nhánh ngay</button></div>`;
  }

  /* ---------- Progress Pass (Dual-Track: Free + VIP Premium — VIP is a simulated IAP) ---------- */
  function bodyPass() {
    const st = stars();
    const cl = S.passClaimed || {}, clv = S.passClaimedVip || {};
    const hasVip = G.hasVipPass();
    const tot = G.passTotals();
    const vipBanner = hasVip
      ? `<div class="pass-vip-banner"><div><b>👑 VIP Pass Đang Kích Hoạt</b><small>Danh hiệu "${esc(D.PASS.vipTitle)}" · nhận thưởng cột VIP ở mọi mốc Sao!</small></div><span class="set-ok">✓ VIP</span></div>`
      : `<div class="pass-vip-banner"><div><b>👑 Mở khóa VIP Pass</b><small>Cột VIP: +${fmt(tot.vip.gems)} 💎 & +${fmt(tot.vip.parts)} ⚙️ + danh hiệu "${esc(D.PASS.vipTitle)}"</small></div><button class="btn btn-gold btn-sm can" data-act="iapBuy" data-sku="vip_pass">${D.STORE.vipPass.usd}$</button></div>`;
    const rows = D.PASS.milestones.map((m, i) => {
      const fClaimed = !!cl[i], fReady = !fClaimed && st >= m.stars;
      const vClaimed = !!clv[i], vReady = hasVip && !vClaimed && st >= m.stars;
      const fBtn = fClaimed ? '<button class="btn btn-ghost btn-sm" disabled>✓ Đã nhận</button>'
        : fReady ? `<button class="btn btn-green btn-sm can" data-act="claimPass" data-i="${i}">Nhận!</button>`
        : `<button class="btn btn-ghost btn-sm" disabled>${m.stars}★</button>`;
      const vBtn = !hasVip ? `<button class="btn btn-ghost btn-sm" data-act="iapBuy" data-sku="vip_pass" title="Mở khóa VIP Pass (${D.STORE.vipPass.usd}$ — mô phỏng)">🔒 ${D.STORE.vipPass.usd}$</button>`
        : vClaimed ? '<button class="btn btn-ghost btn-sm" disabled>✓ Đã nhận</button>'
        : vReady ? `<button class="btn btn-gold btn-sm can" data-act="claimPass" data-i="${i}" data-vip="1">Nhận VIP!</button>`
        : `<button class="btn btn-ghost btn-sm" disabled>${m.stars}★</button>`;
      return `<div class="pass-dual-row" title="${esc(m.title)}">
        <div class="pass-star"><span>${m.stars}★</span></div>
        <div class="pass-cell${fReady ? ' ready' : ''}${fClaimed ? ' claimed' : ''}">
          <div class="rw-list">${rewardHTML(m.reward)}</div>${fBtn}
        </div>
        <div class="pass-cell vip${vReady ? ' ready' : ''}${vClaimed ? ' claimed' : ''}">
          <div class="rw-list">${rewardHTML(m.vip)}</div>${vBtn}
        </div>
      </div>`;
    }).join('');
    return `${vipBanner}
      <div class="qtop"><span>Tiến độ Sao toàn Studio</span><b>${Math.min(st, 31)} / 31★</b></div>
      <div class="pbar"><i style="width:${Math.min(100, st / 31 * 100).toFixed(0)}%"></i></div>
      <div class="pass-totals">Tổng nhận miễn phí: <b>+${fmt(tot.free.gems)}💎 · +${fmt(tot.free.parts)}⚙️</b> · VIP: <b>+${fmt(tot.vip.gems)}💎 · +${fmt(tot.vip.parts)}⚙️</b></div>
      <div class="pass-dual-head"><span>Mốc</span><span>Miễn phí</span><span>👑 VIP</span></div>
      ${rows}
      <div class="note-box">⭐ Kiếm Sao bằng cách nâng quầy hàng lên mốc <b>10/20/30/40/50</b> hoặc trang trí đủ <b>5★</b> cho phòng stream qua Bàn ghép. VIP Pass dùng thanh toán <b>mô phỏng</b> (${D.STORE.vipPass.usd}$) — bản study không thu tiền thật.</div>`;
  }

  /* ---------- Special store (simulated IAP + rewarded-ad info) ---------- */
  function bodyStore() {
    const cat = G.iapCatalog();
    let starterHTML;
    if (cat.starter.state.owned) {
      starterHTML = `<div class="store-card owned"><div class="shop-ico">🌟</div><div class="shop-mid"><b>Gói Khởi Đầu — Đã mua</b><small>Cảm ơn bạn! Streamer A + ${cat.starter.gems}💎 + ${cat.starter.parts}⚙️ đã được trao.</small></div><span class="set-ok">✓</span></div>`;
    } else if (cat.starter.state.available) {
      starterHTML = `<div class="store-card hot"><div class="shop-ico">🌟</div><div class="shop-mid"><b>Gói Khởi Đầu <em class="store-tag">1 lần · còn ${G.fmtTime(cat.starter.state.left)}</em></b><small>1 Streamer hạng A chắc chắn + ${cat.starter.gems}💎 + ${cat.starter.parts}⚙️</small></div><button class="btn btn-gold btn-sm can" data-act="iapBuy" data-sku="starter">${cat.starter.usd}$</button></div>`;
    } else {
      starterHTML = `<div class="store-card locked"><div class="shop-ico">🌟</div><div class="shop-mid"><b>Gói Khởi Đầu</b><small>${cat.starter.state.expired ? 'Ưu đãi đã hết hạn — hẹn gặp ở chi nhánh sau!' : `Mở khóa khi đạt ${cat.starter.state.needStars}★ (bạn có ${stars()}★)`}</small></div><span class="set-ok">🔒</span></div>`;
    }
    const packs = cat.gemPacks.map((p) => `<div class="store-card">
        <div class="shop-ico">${p.icon}</div>
        <div class="shop-mid"><b>${esc(p.name)} <em class="store-gems">${fmt(p.gems)} 💎${p.doubled ? ' <i class="x2tag">×2 lần đầu!</i>' : ''}</em></b><small>${p.doubled ? 'Lần mua đầu tiên của gói này được nhân đôi ngọc!' : 'Giao ngay vào ví Ngọc'}</small></div>
        <button class="btn btn-gold btn-sm" data-act="iapBuy" data-sku="${p.sku}">${p.usd}$</button>
      </div>`).join('');
    const vipCard = cat.vipPass.owned
      ? `<div class="store-card owned"><div class="shop-ico">👑</div><div class="shop-mid"><b>VIP Pass — Đang kích hoạt</b><small>Cột thưởng VIP trong Lộ trình Sao + danh hiệu "${esc(D.PASS.vipTitle)}".</small></div><span class="set-ok">✓</span></div>`
      : `<div class="store-card hot"><div class="shop-ico">👑</div><div class="shop-mid"><b>VIP Pass <em class="store-tag">theo mùa chi nhánh</em></b><small>Cột thưởng VIP: +${fmt(G.passTotals().vip.gems)}💎 + ${fmt(G.passTotals().vip.parts)}⚙️ + danh hiệu "${esc(D.PASS.vipTitle)}"</small></div><button class="btn btn-gold btn-sm can" data-act="iapBuy" data-sku="vip_pass">${cat.vipPass.usd}$</button></div>`;
    const ads = G.adViewsLeft();
    return `<div class="store-note">💳 <b>Cửa hàng mô phỏng:</b> các nút $ chỉ ghi nhận "đã mua" trong trình duyệt của bạn — <b>không có giao dịch thật</b>. Toàn bộ vật phẩm đều có thể đạt được khi chơi miễn phí.</div>
      <div class="sec-title"><b>🔥 Ưu đãi theo tiến độ</b><span>Mở khóa ở mốc 3★</span></div>
      ${starterHTML}
      <div class="sec-title"><b>👑 VIP Pass</b><span>Mở cột thưởng VIP</span></div>
      ${vipCard}
      <div class="sec-title"><b>💎 Túi Ngọc</b><span>Mỗi gói được ×2 ngọc ở lần mua đầu</span></div>
      ${packs}
      <div class="sec-title"><b>📺 Tài trợ (Rewarded ads — mô phỏng)</b><span>Còn ${ads}/${D.SHOP.adDailyLimit} lượt hôm nay</span></div>
      <div class="note-box">Xem "tài trợ" để nhận <b>×2 thu nhập 3 phút</b> (nút ×2 cạnh màn hình, nghỉ ${D.SHOP.x2Ad.cooldown / 60} phút giữa các lượt, cộng dồn tối đa ${D.SHOP.x2Ad.maxStackSec / 60} phút) hoặc <b>×2 thu nhập offline</b> khi quay lại. Tổng tối đa ${D.SHOP.adDailyLimit} lượt/ngày.</div>
      <div class="note-box">Đã chi tiêu (mô phỏng): <b>${cat.totalUsd.toFixed(2)}$</b>${S.iap && S.iap.log.length ? ' · ' + S.iap.log.slice(-3).reverse().map((l) => `${esc(l.name)} ${l.usd}$`).join(' · ') : ''}</div>`;
  }

  /* ---------- Legacy Shop (permanent prestige upgrades) ---------- */
  function bodyLegacy() {
    const lp = S.legacy.pts || 0;
    const cards = D.LEGACY.upgrades.map((u) => {
      const inf = G.legacyInfo(u.key);
      const pips = Array.from({ length: u.max }, (_, k) => `<i class="${k < inf.lv ? 'on' : ''}"></i>`).join('');
      const btn = inf.maxed ? '<button class="btn btn-ghost btn-sm" disabled>TỐI ĐA</button>'
        : `<button class="btn btn-gold btn-sm" data-act="legacyBuy" data-k="${u.key}">${inf.next} 🏛️</button>`;
      return `<div class="up-card legacy-card">
        <div class="up-ico">${u.icon}</div>
        <div class="up-mid"><b>${esc(u.name)}</b><small>${esc(u.desc)}</small><div class="pips">${pips}</div><em>Cấp ${inf.lv}/${u.max}${inf.maxed ? '' : ' · kế tiếp: ' + inf.next + ' LP'}</em></div>
        <div class="up-btn">${btn}</div>
      </div>`;
    }).join('');
    const gainNow = G.legacyGain(stars(), S.quests.idx);
    return `<div class="legacy-hero"><div class="lh-pts"><b>${lp}</b><small>Điểm Di sản (LP)</small></div><div class="lh-txt"><b>Cách nhận LP:</b> mỗi lần chuyển chi nhánh (Creator Hub) nhận <b>${D.LEGACY.gainBase} + ⌊★/${D.LEGACY.gainPerStars}⌋ + ⌊nhiệm vụ/10⌋</b> LP. Hiện tại bạn sẽ nhận <b>${gainNow} LP</b> khi chuyển chi nhánh. Nâng cấp ở đây <b>được giữ vĩnh viễn</b> qua mọi lần prestige.</div></div>
      ${cards}
      <div class="note-box">🏛️ LP không tiêu vào khu/quầy/phòng — chỉ dùng cho các nâng cấp vĩnh viễn trên. Chuyển chi nhánh còn nhận ×${D.PRESTIGE.mult} thu nhập vĩnh viễn mỗi lần và giữ toàn bộ streamer, ngọc, LP.</div>`;
  }

  /* ---------- settings / help / prestige ---------- */
  function bodySettings() {
    const armed = U.resetArmed > 0;
    const vip = G.hasVipPass() ? ` · 👑 ${esc(D.PASS.vipTitle)}` : '';
    return `<div class="set-row"><div><b>🔊 Hiệu ứng âm thanh</b><small>Tiếng bấm, thu tiền, thăng sao (file gốc + WebAudio dự phòng)</small></div><button class="btn btn-sm ${U.soundOn ? 'btn-green' : 'btn-ghost'}" data-act="toggleSound">${U.soundOn ? 'Đang bật' : 'Đang tắt'}</button></div>
      <div class="set-row"><div><b>💾 Lưu tự động</b><small>${U.saveOk ? 'Đã lưu vào trình duyệt (localStorage) mỗi 5 giây' : 'Không lưu được — hãy mở bằng localhost thay vì file://'}</small></div><span class="set-ok">${U.saveOk ? '✓ Bật' : '⚠ Lỗi'}</span></div>
      <div class="set-row"><div><b>📊 Thống kê</b><small>Chi nhánh ${S.branch + 1}${vip} · ${G.ownedCount()}/24 streamer · ${G.roomsUnlockedCount()} phòng · ${stars()}⭐ · 🏛️ ${S.legacy.pts || 0} LP · ${fmt(S.stats.fansServed)} fan đã phục vụ · ${fmt(S.stats.pulls)} lượt chiêu mộ · Đã chi (mô phỏng) ${((S.iap && S.iap.totalUsd) || 0).toFixed(2)}$</small></div></div>
      <button class="btn btn-blue btn-big btn-block" data-act="openHelp">❓ Xem hướng dẫn cách chơi</button>
      <div class="set-row"><div><b>🔄 Chơi lại từ đầu</b><small>Xóa toàn bộ tiến trình đã lưu, bắt đầu lại từ Gara Khởi Nghiệp.</small></div><button class="btn btn-sm ${armed ? 'btn-danger' : 'btn-ghost'}" data-act="resetGame">${armed ? 'Chắc chắn? Bấm lần nữa' : 'Đặt lại'}</button></div>
      <div class="note-box center">Streamer Studio Tycoon · bản mobile 9:16 · Lưu cục bộ trên máy bạn · Mọi giao dịch $ / tài trợ chỉ là mô phỏng, không phát sinh tiền thật.</div>`;
  }
  function bodyHelp() {
    return D.LOOP_GUIDE.map((g) => `<div class="help-item"><span class="hi-ico">${g.icon}</span><div><b>${esc(g.title)}</b><p>${g.text}</p></div></div>`).join('')
      + `<div class="note-box"><b>Mẹo nhanh:</b> Chạm bong bóng vàng trên phòng để thu · nút 💰 đầu hành lang để thu tất cả · giữ nút nâng cấp quầy để nâng liên tục (×1/×10/MAX) · nâng Mic bằng Linh kiện để phòng tự động thu · tặng quà tăng thu nhập streamer · phòng đủ 5★ trang trí mở khóa "Bộ sưu tập hoàn hảo" (+25% thu nhập cả khu) · hoàn thành 30 nhiệm vụ và 31★ rồi chuyển lên Creator Hub (×2.5 vĩnh viễn + Điểm Di sản).</div>
      <div class="note-box"><b>Ghi công & bản quyền:</b> Bản study cá nhân — cơ chế lấy cảm hứng từ nghiên cứu reverse-engineering "Slutty Hotel 3.10.2" (xem <code>reverse/out/EXTRACTION_REPORT.md</code>) và học bố cục từ các tycoon simulator (như "Royal Hotel: idle game"). Chữ, nhân vật, avatar, bảng cân bằng và văn bản là nội dung mới. Sân khấu gameplay đang dùng tạm ảnh phòng, skeleton Spine, một số icon và hiệu ứng âm thanh trích từ APK gốc (đã lọc bỏ nội dung 18+; bản quyền thuộc Shishka Games / EROLABS) — chỉ dùng cho mục đích học tập, không phát hành lại. Font Fira Sans Condensed theo giấy phép SIL OFL 1.1. Các nút $ / tài trợ chỉ là mô phỏng.</div>`;
  }
  function bodyPrestige() {
    const req = G.prestigeReq(), ok = G.canPrestige(), nextMult = Math.pow(D.PRESTIGE.mult, S.branch + 1);
    const nextName = D.BRANCH_NAMES[Math.min(S.branch + 1, D.BRANCH_NAMES.length - 1)];
    return `<div class="gacha-banner" style="background:linear-gradient(135deg,#f59e0b 0%,#ec4899 60%,#7c3aed 100%);border-color:#fff3b0">
        <div class="gb-txt"><span class="gb-tag">CHI NHÁNH ${S.branch + 2}</span><b>${esc(nextName)}</b><small>Mở văn phòng mới toanh, giữ lại toàn bộ streamer & ngọc!</small></div>
        <div class="gb-feat"><div class="gb-ava" style="width:62px"><div style="font-size:48px;line-height:1">🌟</div></div></div>
      </div>
      <div class="pc-compare">
        <div class="pc-col keep"><b>✓ Được giữ</b><ul><li>Streamer, cấp thẻ, mảnh</li><li>Fan loyalty & thiết bị</li><li>Ngọc 💎 & pity</li><li>Vòng quay, điểm danh, Lộ trình Sao</li><li>🏛️ Điểm Di sản & nâng cấp Di sản</li></ul></div>
        <div class="pc-col reset"><b>↻ Làm mới</b><ul><li>Quầy, phòng, nâng cấp khu</li><li>Xu, Đô-la, Sao, heo</li><li>30 nhiệm vụ & lượt fan</li></ul></div>
      </div>
      <div class="pc-req">
        <div class="${req.questsDone ? 'ok' : 'no'}">${req.questsDone ? '✓' : '○'} Hoàn thành 30/30 nhiệm vụ (${req.quests}/${req.questsTotal})</div>
        <div class="${req.stars >= req.minStars ? 'ok' : 'no'}">${req.stars >= req.minStars ? '✓' : '○'} Đạt tối thiểu ${req.minStars}⭐ (${req.stars}⭐)</div>
      </div>
      <div class="pc-reward">Phần thưởng vĩnh viễn: <b>×${D.PRESTIGE.mult} thu nhập</b> mỗi chi nhánh (kế tiếp ×${fmt(nextMult)}) + <b>${D.PRESTIGE.bonusGems} 💎</b> chào mừng + <b>🏛️ ${G.legacyGain(req.stars, req.quests)} Điểm Di sản</b> (LP) để nâng cấp vĩnh viễn!</div>
      <button class="btn btn-gold btn-big btn-block" data-act="doPrestige" ${ok ? '' : 'disabled'}>${ok ? '🌟 Mở chi nhánh mới ngay!' : '🔒 Chưa đủ điều kiện'}</button>
      <button class="btn btn-blue btn-big btn-block" data-act="openWindow" data-win="legacy">🏛️ Cửa hàng Di sản (${S.legacy.pts || 0} LP)</button>
      <div class="note-box">Sau khi chuyển chi nhánh, bạn bắt đầu lại từ Sảnh Studio nhưng mọi thu nhập được nhân ×${fmt(Math.pow(D.PRESTIGE.mult, S.branch + 1))} — dùng streamer mạnh đã tích lũy và nâng cấp Di sản để bứt phá nhanh hơn!</div>`;
  }

  /* ======================================================================
   * ANCHORED FLOATING STATION CALLOUT (Eatventure / original gameplay style)
   * ====================================================================== */
  function openCallout(zid, sid) {
    U.callout = { zid, sid };
    sfx('open');
    renderCallout();
  }
  function closeCallout() {
    if (!U.callout) return;
    U.callout = null;
    sfx('close');
    renderCallout();
  }
  let lastCalloutSig = '';
  function renderCallout() {
    const layer = $('#calloutLayer'); if (!layer) return;
    let co = U.callout;
    // a callout belongs to the zone that is currently on screen — drop it when switching zones
    if (co && co.zid !== U.activeZone) { U.callout = null; co = null; }
    if (!co || U.stack.length || U.sheets.length || U.modal) {
      layer.innerHTML = ''; layer.classList.remove('active'); lastCalloutSig = ''; return;
    }
    // pop-in only when the callout opens for a station; refreshes (hold-to-upgrade, hot sync) keep it still
    const coSig = co.zid + '|' + co.sid;
    const coAnimate = coSig !== lastCalloutSig;
    lastCalloutSig = coSig;
    const zd = zoneOf(co.zid), zs = S.zones[co.zid], st = G.STATION_BY_ID[co.sid].def;
    const lv = zs.stationLv[co.sid] || 0, b = zs.stationBoost[co.sid] || 0, wicon = wi(zd.wallet);
    const anc = root.World ? root.World.stationAnchor(co.zid, co.sid) : { cx: 225, topY: 420 };
    const cw = 282;
    const left = Math.max(10, Math.min(U.W - cw - 10, anc.cx - cw / 2));
    const arrowX = Math.max(22, Math.min(cw - 22, anc.cx - left));
    const bottom = Math.max(110, U.H - anc.topY + 12);

    const icoHTML = Art.stationIconHTML(st);
    let inner = '';
    if (lv === 0) {
      const cost = G.stationNextCost(st, 0);
      const can = S.wallet[zd.wallet] >= cost;
      inner = `<div class="co-head"><div class="co-ico">${icoHTML}</div><div class="co-title"><b>CHƯA MỞ</b><small>${esc(st.name)}</small></div></div>
        <div class="co-stats"><span>${wicon} +${fmt(st.income)}</span><span>⏱️ ${st.cycle}s</span></div>
        <div class="co-cta-row"><button class="co-up-btn" data-act="stLevel" data-z="${co.zid}" data-s="${co.sid}" data-need="${cost}" data-need-wallet="${zd.wallet}" ${can ? '' : 'disabled'}>🔓 Mở · ${fmt(cost)} ${wicon}</button></div>`;
    } else {
      const maxed = lv >= D.STATION_MAX_LEVEL;
      const inc = G.stationIncomePerCycle(st, lv, b, co.zid);
      const multi = calcStationMulti(st, lv, S.wallet[zd.wallet], U.buyQty);
      const stageMod = lv % D.STATION_STAGE_STEP;
      const stepInStage = stageMod === 0 && lv > 0 && !maxed ? 0 : stageMod;
      const pct = maxed ? 100 : (stepInStage / D.STATION_STAGE_STEP * 100);
      const stage = Math.floor(lv / D.STATION_STAGE_STEP);
      const bcost = G.stationBoostCost(co.zid, co.sid), bmax = !isFinite(bcost);
      const canUp = !maxed && S.wallet[zd.wallet] >= multi.cost;
      const q = U.buyQty;
      const starsRow = [1, 2, 3, 4, 5].map((k) => `<i class="${stage >= k ? 'on' : ''}">★</i>`).join('');
      const upTxt = maxed ? '🏆 TỐI ĐA' : (multi.n > 1 ? `+${multi.n} · ${fmt(multi.cost)} ${wicon}` : `${fmt(multi.cost)} ${wicon}`);
      inner = `<div class="co-head">
          <div class="co-ico">${icoHTML}</div>
          <div class="co-title"><b>LEVEL ${lv}</b><small>${esc(st.name)}${b ? ' · ×' + Math.pow(2, b) : ''}</small></div>
          <div class="co-qty">
            <button class="${q === 1 ? 'on' : ''}" data-act="setQty" data-q="1">×1</button>
            <button class="${q === 10 ? 'on' : ''}" data-act="setQty" data-q="10">×10</button>
            <button class="${q === 'max' ? 'on' : ''}" data-act="setQty" data-q="max">MAX</button>
          </div>
        </div>
        <div class="co-stars">${starsRow}</div>
        <div class="co-prog-row">
          <div class="co-pbar"><i style="width:${pct.toFixed(0)}%"></i></div>
          <span class="co-mult">×${D.STATION_STAGE_MULT}</span>
        </div>
        <div class="co-stats"><span>${wicon} ${fmt(inc)}</span><span>⏱️ ${st.cycle}s</span></div>
        <div class="co-cta-row">
          <button class="co-up-btn" data-act="stLevel"${maxed ? '' : ' data-hold="1"'} data-z="${co.zid}" data-s="${co.sid}"${maxed ? '' : ` data-need="${multi.cost}" data-need-wallet="${zd.wallet}"`} ${canUp ? '' : 'disabled'}>${upTxt}</button>
          ${bmax ? '' : `<button class="co-boost-btn" data-act="stBoost" data-z="${co.zid}" data-s="${co.sid}" data-need="${bcost}" data-need-wallet="${zd.wallet}" ${S.wallet[zd.wallet] >= bcost ? '' : 'disabled'}>×2<br><small>${fmt(bcost)}</small></button>`}
        </div>`;
    }
    layer.classList.add('active');
    layer.innerHTML = `<div class="callout-backdrop" data-act="closeCallout"></div>
      <div class="st-callout" style="left:${left.toFixed(1)}px;bottom:${bottom.toFixed(1)}px;--ax:${arrowX.toFixed(1)}px">${inner}</div>`;
    if (!coAnimate) $$('.callout-backdrop, .st-callout', layer).forEach((el) => el.classList.add('no-anim'));
  }

  /* ======================================================================
   * SHEETS
   * ====================================================================== */
  function openSheet(sh) { U.sheets.push(sh); sfx('open'); renderSheets(); }
  function closeSheet() { if (!U.sheets.length) return; U.sheets.pop(); sfx('close'); renderSheets(); }
  let lastSheetSig = '';
  function renderSheets() {
    const layer = $('#sheetLayer'); const top = topSheet();
    if (!top) { layer.innerHTML = ''; layer.classList.remove('active'); lastSheetSig = ''; return; }
    layer.classList.add('active');
    // slide-up only when a new sheet opens; re-renders from syncUI must not move the sheet under the finger
    const sig = [top.type, U.sheets.length, top.zid || '', top.idx == null ? '' : top.idx].join('|');
    const animate = sig !== lastSheetSig;
    lastSheetSig = sig;
    let keep = 0; const prev = layer.querySelector('.sheet'); if (prev) keep = prev.scrollTop;
    layer.innerHTML = `<div class="sheet-backdrop" data-act="sheetBackdrop"></div>` + sheetHTML(top);
    if (!animate) $$('.sheet-backdrop, .sheet', layer).forEach((el) => el.classList.add('no-anim'));
    const ns = layer.querySelector('.sheet'); if (ns && keep) ns.scrollTop = keep;
  }
  function sheetHTML(sh) {
    let inner = '';
    if (sh.type === 'room') inner = sheetRoom(sh);
    else if (sh.type === 'picker') inner = sheetPicker(sh);
    return `<div class="sheet" data-sheet="${sh.type}"><div class="sheet-handle-hit"><div class="sheet-handle"></div></div><button class="sheet-x" data-act="closeSheet" aria-label="Đóng">✕</button>${inner}</div>`;
  }

  /* ---------- multi-buy cost calculator ---------- */
  function calcStationMulti(st, lv, walletAmt, qtyMode) {
    const maxRem = Math.max(0, D.STATION_MAX_LEVEL - lv);
    if (maxRem <= 0) return { n: 0, cost: 0 };
    const want = qtyMode === 'max' ? maxRem : Math.min(maxRem, qtyMode);
    let total = 0, bought = 0;
    for (let k = 0; k < want; k++) {
      const c = G.stationNextCost(st, lv + k);
      if (qtyMode === 'max') {
        if (bought > 0 && total + c > walletAmt) break;
        total += c; bought++;
        if (total > walletAmt) break;
      } else {
        total += c; bought++;
      }
    }
    return { n: bought, cost: total };
  }

  /* ---------- room sheet ---------- */
  const ROOM_THEME_MAP = {
    z1: ['ROOM1', 'ROOM2', 'ROOM3', 'ROOM4', 'ROOM5', 'ROOM6'],
    z2: ['ROOM7', 'ROOM8', 'SPA', 'prop_room', 'ROOM4'],
    z3: ['SPA', 'ROOM8', 'ROOM7', 'ROOM5', 'ROOM6'],
  };
  function roomCompareHTML(zid, idx, lv) {
    const arr = ROOM_THEME_MAP[zid] || ROOM_THEME_MAP.z1;
    const th = arr[idx % arr.length];
    const curL = Math.max(1, Math.min(5, lv));
    const nextL = Math.min(5, curL + 1);
    const dots = Array.from({ length: D.ROOM_MAX_LEVEL }, (_, k) => `<i class="${k < lv ? 'on' : ''}"></i>`).join('');
    if (lv >= D.ROOM_MAX_LEVEL) {
      return `<div class="room-dots">${dots}</div>`;
    }
    return `<div class="room-compare">
        <div class="rc-shot">
          <img src="assets/orig/rooms/${th}_lvl${curL}.jpg" alt="Lv${curL}" loading="lazy">
          <span class="rc-shot-tag">P.Lv ${curL}</span>
          <span class="rc-shot-sub">×${D.ROOM_MULT[curL - 1]} · ${D.ROOM_CYCLE[curL - 1]}s</span>
        </div>
        <span class="rc-arrow">➜</span>
        <div class="rc-shot next">
          <img src="assets/orig/rooms/${th}_lvl${nextL}.jpg" alt="Lv${nextL}" loading="lazy">
          <span class="rc-shot-tag">P.Lv ${nextL}</span>
          <span class="rc-shot-sub">×${D.ROOM_MULT[nextL - 1]} · ${D.ROOM_CYCLE[nextL - 1]}s</span>
        </div>
      </div>
      <div class="room-dots">${dots}</div>`;
  }
  function decorRowHTML(zid, idx) {
    const d = G.roomDecor(zid, idx), M = D.MERGE;
    const pct = Math.round((G.decorMult(zid, idx) - 1) * 100);
    const stars = Array.from({ length: M.decorMax }, (_, k) => `<i class="${k < d ? 'on' : ''}">★</i>`).join('');
    return `<div class="sh-decor">
        <span class="sh-decor-stars">${stars}</span>
        <span class="sh-decor-txt">Trang trí <b>${d}/${M.decorMax}★</b> · <b>+${pct}%</b> thu nhập phòng${d >= M.decorMax ? ' · <em>+1⭐ thế giới</em>' : ''}</span>
        <button class="btn btn-blue btn-sm" data-act="openMerge" title="Mở Bàn ghép thiết bị">🧩 Ghép</button>
      </div>`;
  }
  function sheetRoom(sh) {
    const zid = sh.zid, idx = sh.idx, zd = zoneOf(zid), zs = S.zones[zid], rm = zd.rooms[idx], lv = zs.roomLv[idx], wicon = wi(zd.wallet);
    if (lv <= 0) {
      const st = stars(), okStar = st >= rm.stars, okCost = S.wallet[zd.wallet] >= rm.cost;
      return `<div class="sh-head"><div class="sh-ico">🔒</div><div class="sh-title"><b>${esc(rm.name)} <em>Chưa mở</em></b><small>${esc(zd.name)} · Phòng stream</small></div></div>
        <div class="sh-info">
          <div class="sh-box"><small>Sao cần thiết</small><b>${rm.stars}★</b></div>
          <div class="sh-box"><small>Bạn đang có</small><b>${st}★</b></div>
        </div>
        <div class="sh-btns"><button class="btn btn-gold btn-big" data-act="roomUnlock" data-z="${zid}" data-i="${idx}" ${okStar && okCost ? '' : 'disabled'}>${okStar ? (rm.cost > 0 ? 'Mở khóa phòng · ' + fmt(rm.cost) + wicon : 'Mở khóa miễn phí') : '🔒 Cần ' + rm.stars + '★ (còn thiếu ' + (rm.stars - st) + '★)'}</button></div>
        <div class="sh-sub">Mở phòng để xếp thêm streamer lên sóng. Mở phòng tốn ${zd.walletName}, không tiêu hao ⭐.</div>`;
    }
    const sid = zs.roomStreamer[idx];
    if (!sid) {
      const cost = G.roomUpgradeCost(zid, idx);
      return `<div class="sh-head"><div class="sh-ico">🎥</div><div class="sh-title"><b>${esc(rm.name)} <em>P.Lv ${lv}</em></b><small>${esc(zd.name)} · Phòng đang trống</small></div></div>
        <div class="rs-empty"><div class="rc-plus">＋</div><span>Chưa có streamer nào lên sóng</span></div>
        ${decorRowHTML(zid, idx)}
        <div class="sh-btns">
          <button class="btn btn-gold btn-big" data-act="roomPicker" data-z="${zid}" data-i="${idx}">🎤 Chọn streamer lên sóng</button>
          ${lv >= D.ROOM_MAX_LEVEL ? '' : `<button class="btn btn-blue btn-big" data-act="roomUp" data-z="${zid}" data-i="${idx}" data-need="${cost}" data-need-wallet="${zd.wallet}">Nâng cấp phòng → P.Lv ${lv + 1} · ${fmt(cost)}${wicon}</button>`}
        </div>
        <div class="sh-sub">Phòng càng cao cấp: thu nhập ×${D.ROOM_MULT[lv - 1]} → ×${lv < D.ROOM_MAX_LEVEL ? D.ROOM_MULT[lv] : D.ROOM_MULT[lv - 1]}, chu kỳ ${D.ROOM_CYCLE[lv - 1]}s${lv < D.ROOM_MAX_LEVEL ? ' → ' + D.ROOM_CYCLE[lv] + 's' : ''}.</div>`;
    }
    const def = streamerOf(sid), st = S.streamers[sid], tier = D.LOYALTY_TIERS[G.loyaltyTier(st.loyalty)];
    const inc = G.roomIncome(zid, idx), cyc = G.roomCycle(zid, idx), auto = G.roomAutoCollect(zid, idx);
    const acc = zs.roomAcc[idx];
    const upCost = G.roomUpgradeCost(zid, idx), maxLv = lv >= D.ROOM_MAX_LEVEL;
    const maxCyc = D.ROOM_CYCLE[lv - 1];
    return `<div class="sh-head"><div class="sh-ico">🎥</div><div class="sh-title"><b>${esc(rm.name)} <em>P.Lv ${lv}</em></b><small>${esc(zd.name)} · ${auto ? '🎙️ Tự động thu' : 'Thu thủ công'}</small></div></div>
      <div class="rs-hero rarity-${def.rarity}">
        <div class="rs-ava">${Art.avatar(def, { cls: 'av-rs' })}</div>
        <div class="rs-txt"><b>${esc(def.name)}</b><small>Lv.${st.lv} · ${def.rarity} · ${tier.icon} ${esc(tier.name)}</small><small id="shRoomTimer" style="color:#ffe27a">…</small></div>
      </div>
      <div class="sh-info">
        <div class="sh-box"><small>Thu nhập mỗi chu kỳ</small><b class="green">+${fmt(inc)} ${wicon}</b></div>
        <div class="sh-box"><small>Chu kỳ / tốc độ</small><b>${cyc}s · ${fmt(inc / cyc)}/s</b></div>
      </div>
      ${roomCompareHTML(zid, idx, lv)}
      ${decorRowHTML(zid, idx)}
      <div class="sh-btns">
        <button class="btn btn-gold btn-big" data-act="collectRoom" data-z="${zid}" data-i="${idx}" id="shCollectBtn" ${acc > 0 ? '' : 'hidden'}><span>+ ${fmt(acc || inc)} ${wicon}</span></button>
        ${maxLv ? '<button class="btn btn-ghost btn-big" disabled>🏆 Phòng đã tối đa P.Lv 5</button>' : `<button class="btn btn-gold btn-big" data-act="roomUp" data-z="${zid}" data-i="${idx}" data-need="${upCost}" data-need-wallet="${zd.wallet}">Nâng cấp phòng → P.Lv ${lv + 1} · ${fmt(upCost)}${wicon}</button>`}
        <button class="btn btn-blue btn-big" data-act="roomPicker" data-z="${zid}" data-i="${idx}">🔁 Đổi streamer</button>
        <button class="btn btn-ghost btn-sm" data-act="unassign" data-id="${sid}" data-close-sheets="1">Rút ${esc(def.name)} khỏi phòng</button>
      </div>
      <div class="sh-sub">Phòng P.Lv ${lv}: thu nhập ×${D.ROOM_MULT[lv - 1]}, chu kỳ ${maxCyc}s. ${maxLv ? '' : `Cấp ${lv + 1}: ×${D.ROOM_MULT[lv]}, ${D.ROOM_CYCLE[lv]}s.`} Nâng Mic ≥ Lv.${st.lv} để phòng tự thu.</div>`;
  }

  /* ---------- picker sheet ---------- */
  function sheetPicker(sh) {
    const zid = sh.zid, idx = sh.idx, zd = zoneOf(zid), zs = S.zones[zid], rm = zd.rooms[idx];
    const cur = zs.roomStreamer[idx];
    const rows = sortedOwned().map((id) => {
      const def = streamerOf(id), st = S.streamers[id];
      const loc = G.streamerZone(id); const here = id === cur;
      let stTxt, stCls;
      if (here) { stTxt = 'Đang ở phòng này'; stCls = 'here-t'; }
      else if (loc) { stTxt = 'Đang live: ' + zoneOf(loc.zid).name + ' / ' + zoneOf(loc.zid).rooms[loc.idx].name; stCls = 'other-t'; }
      else { stTxt = 'Đang rảnh'; stCls = ''; }
      const tierIdx = G.loyaltyTier(st.loyalty);
      const mult = G.cardLevelMult(st.lv) * (1 + D.LOYALTY_BONUS_PER_TIER * tierIdx) * (1 + D.GEAR[0].per * st.gear[0]) * (1 + D.GEAR[1].per * st.gear[1]);
      const preview = def.base * mult * D.ROOM_MULT[Math.max(0, zs.roomLv[idx] - 1)] * zd.roomScale * G.zoneMult(zid) * G.globalMult() * G.decorMult(zid, idx);
      return `<button class="pick-row rarity-${def.rarity}${here ? ' here' : ''}" data-act="pickAssign" data-id="${id}" ${here ? 'disabled' : ''}>
        <span class="pk-ava">${Art.avatar(def, { cls: 'av-pk' })}</span>
        <span class="pk-mid"><b>${esc(def.name)} <i>${def.rarity}</i> · Lv.${st.lv}</b><small class="${stCls}">${stTxt}</small></span>
        <span class="pk-inc">+${fmt(preview)}<small>/ ${G.roomCycle(zid, idx)}s</small></span>
      </button>`;
    }).join('');
    return `<div class="sh-head"><div class="sh-ico">🎤</div><div class="sh-title"><b>Chọn Streamer</b><small>${esc(rm.name)} · ${esc(zd.name)} · P.Lv ${zs.roomLv[idx]}</small></div></div>
      <div class="pick-list">${rows}</div>
      ${cur ? `<button class="btn btn-ghost btn-big btn-block" data-act="unassign" data-id="${cur}" data-close-sheets="1">Rút ${esc(streamerOf(cur).name)} khỏi phòng</button>` : ''}
      <div class="sh-sub">Streamer đang ở phòng khác sẽ được chuyển sang đây (thu nhập đang chờ ở phòng cũ tự động thu).</div>`;
  }

  /* ======================================================================
   * MODALS
   * ====================================================================== */
  function openModal(name, arg) { U.modal = name; if (arg !== undefined) U.modalArg = arg; renderModal(); }
  function closeModal() {
    if (U.modal === 'offline' && S.pendingOffline) return;
    U.modal = null; U.modalArg = null; renderModal();
    refreshWindow(false);
  }
  function renderModal() {
    const layer = $('#modalLayer');
    if (!U.modal) { layer.innerHTML = ''; layer.classList.remove('active'); return; }
    layer.classList.add('active');
    let inner = '';
    if (U.modal === 'gachaResult') inner = modalGachaResult();
    else if (U.modal === 'offline') inner = modalOffline();
    else if (U.modal === 'confirm') inner = modalConfirm();
    else if (U.modal === 'iapConfirm') inner = modalIap();
    if (U.modal === 'offline') layer.innerHTML = `<div class="modal-backdrop">${inner}</div>`;
    else layer.innerHTML = `<div class="modal-backdrop" data-act="modalBackdrop">${inner}</div>`;
  }
  function triggerGachaFlash(rarity) {
    if (rarity !== 'S' && rarity !== 'A' && rarity !== 'B') return;
    const app = $('#app'); if (!app) return;
    const fl = document.createElement('div');
    fl.className = 'gacha-flash rar-' + rarity;
    app.appendChild(fl);
    setTimeout(() => { if (fl.parentNode) fl.parentNode.removeChild(fl); }, 780);
  }
  // only large gem spends ask for confirmation (×10 pull = 900, …); small spends like a ×1 pull go straight through
  function confirmGems(cost, title, desc, onOk) {
    if (cost < 500 || U.skipGemConfirm) { onOk(); return; }
    U.pendingConfirm = { cost, title, desc, onOk };
    openModal('confirm');
  }
  function modalIap() {
    const p = U.pendingIap; if (!p) return '';
    return `<div class="modal center iap-modal">
        <h3 class="modal-title">💳 Xác nhận mua (mô phỏng)</h3>
        <div class="confirm-cost">${esc(p.usd)}$</div>
        <p class="modal-sub"><b>${esc(p.name)}</b><br>${p.desc}</p>
        <div class="note-box">Đây là bản study — không có cổng thanh toán và <b>không thu tiền thật</b>. Bấm "Mua (mô phỏng)" để nhận vật phẩm ngay.</div>
        <div class="confirm-btns">
          <button class="btn btn-ghost btn-big" data-act="iapCancel">Hủy</button>
          <button class="btn btn-gold btn-big" data-act="iapConfirm">Mua (mô phỏng) · ${esc(p.usd)}$</button>
        </div>
      </div>`;
  }
  function modalConfirm() {
    const c = U.pendingConfirm; if (!c) return '';
    return `<div class="modal center">
        <h3 class="modal-title">💎 Xác nhận tiêu Ngọc</h3>
        <div class="confirm-cost">💎 ${fmt(c.cost)}</div>
        <p class="modal-sub"><b>${esc(c.title)}</b><br>${esc(c.desc)}</p>
        <label class="confirm-chk"><input type="checkbox" id="chkSkipGem" ${U.skipGemConfirm ? 'checked' : ''}> Không hỏi lại trong phiên này</label>
        <div class="confirm-btns">
          <button class="btn btn-ghost btn-big" data-act="confirmCancel">Hủy</button>
          <button class="btn btn-gold btn-big" data-act="confirmOk">Đồng ý · ${fmt(c.cost)}💎</button>
        </div>
      </div>`;
  }
  function modalGachaResult() {
    const res = U.lastPull; if (!res) return '';
    const cards = res.map((r, i) => {
      const def = streamerOf(r.id);
      return `<div class="gr-card rarity-${r.rarity}${r.isNew ? ' is-new' : ''}" style="animation-delay:${i * 0.11}s">
        <div class="gr-ava">${Art.avatar(def, { cls: 'av-gr' })}</div><span class="gr-rar">${r.rarity}</span>
        <b>${esc(def.name)}</b><small>${r.isNew ? 'MỚI!' : '+' + r.shards + ' mảnh'}</small>
      </div>`;
    }).join('');
    const best = res.some((r) => r.rarity === 'S') ? 'S' : res.some((r) => r.rarity === 'A') ? 'A' : res.some((r) => r.rarity === 'B') ? 'B' : 'C';
    const bestTxt = best === 'S' ? '🌟 HUYỀN THOẠI XUẤT HIỆN!' : best === 'A' ? '💜 Có Sử thi!' : best === 'B' ? '💙 Có Hiếm!' : 'Chúc may mắn lần sau!';
    const shakeCls = (best === 'S' || best === 'A') ? ' shake' : '';
    return `<div class="modal${shakeCls}">
        <h3 class="modal-title">✨ Kết quả chiêu mộ<small>${bestTxt}</small></h3>
        <div class="gr-grid${res.length === 1 ? ' cols-1' : ''}">${cards}</div>
        <div class="gr-note">Thẻ mới đã vào bộ sưu tập · Thẻ trùng đã chuyển thành mảnh.</div>
        <button class="btn btn-gold btn-big btn-block" data-act="closeModal">Tuyệt vời!</button>
      </div>`;
  }

  /* ---------- FTUE 5-Step Guided Tutorial (hand position computed live from DOM / world anchor) ---------- */
  const FTUE_STEPS = [
    { title: 'Bước 1/5 · Nâng quầy hàng', desc: 'Chạm quầy Trà chanh và bấm nút xanh để nâng lên Cấp 2!' },
    { title: 'Bước 2/5 · Mở phòng Live', desc: 'Chạm phòng Góc Live (góc trên trái) để mở khóa miễn phí!' },
    { title: 'Bước 3/5 · Xếp Streamer', desc: 'Chạm Góc Live → Chọn Mochi Ngọt để bắt đầu phát sóng!' },
    { title: 'Bước 4/5 · Chiêu mộ miễn phí', desc: 'Chạm nút Chiêu mộ (giữa đáy) nhận lượt quay MIỄN PHÍ bảo đảm hạng B!' },
    { title: 'Bước 5/5 · Nhận thưởng Nhiệm vụ', desc: 'Đón đủ fan rồi chạm thanh Nhiệm vụ trên cùng để nhận thưởng!' },
  ];
  function ftueHandPos(step) {
    const phone = $('#phone'); if (!phone) return null;
    const pr = phone.getBoundingClientRect(); const sc = pr.width / U.W; if (!sc) return null;
    const rectOf = (el) => { const r = el.getBoundingClientRect(); return { x: (r.left - pr.left) / sc, y: (r.top - pr.top) / sc, w: r.width / sc, h: r.height / sc }; };
    const elCenter = (sel, fx, fy) => { const el = $(sel); if (!el) return null; const r = rectOf(el); return { x: r.x + r.w * (fx === undefined ? 0.5 : fx), y: r.y + r.h * (fy === undefined ? 0.5 : fy) }; };
    if (step === 0) {
      const wb = document.getElementById('worldBox');
      const wp = (root.World && root.World.stationAnchor) ? root.World.stationAnchor('z1', 'z1s1') : null;
      if (wb && wp) return { x: wp.cx - 35, y: wp.topY + 20 }; // round icon badge of stall 0 (cell.x + 17)
      return elCenter('#btnCollectAll');
    }
    if (step === 1 || step === 2) {
      const wb = document.getElementById('worldBox'); if (!wb) return null; const r = rectOf(wb);
      return { x: r.x + 98 / 450 * r.w, y: r.y + 52 / 552 * r.h }; // centre of room 0 cell (6..190 × 3..100)
    }
    if (step === 3) return elCenter('#navGacha', 0.5, 0.42);
    if (step === 4) return elCenter('#questChip', 0.62, 0.5);
    return null;
  }
  function renderFtue() {
    const layer = $('#ftueLayer'); if (!layer) return;
    const hide = !S || !S.ftue || S.ftue.done || U.activeZone !== 'z1' || U.stack.length > 0 || U.sheets.length > 0 || U.modal;
    if (S && S.ftue && S.ftue.done && !U.ftueDoneLogged) { U.ftueDoneLogged = true; track('ftue_done', { quests: S.quests.idx }); }
    const sig = hide ? 'off' : String(S.ftue.step) + ':' + (U.callout ? 'co' : '');
    if (U.ftueSig !== sig) {
      U.ftueSig = sig;
      if (hide) { layer.innerHTML = ''; return; }
      const st = FTUE_STEPS[S.ftue.step];
      if (!st) { layer.innerHTML = ''; layer.classList.remove('ftue-top', 'ftue-bot'); return; }
      layer.classList.toggle('ftue-top', S.ftue.step === 0);
      layer.classList.toggle('ftue-bot', S.ftue.step === 1 || S.ftue.step === 2);
      if (U.lastFtueStep !== S.ftue.step) { U.lastFtueStep = S.ftue.step; track('ftue_step', { step: S.ftue.step + 1 }); }
      layer.innerHTML = `${U.callout ? '' : '<div class="ftue-hand">👆</div>'}
        <div class="ftue-banner">
          <div class="ftue-step">${S.ftue.step + 1}/5</div>
          <div class="ftue-txt"><b>${st.title}</b><small>${st.desc}</small></div>
          <button class="ftue-skip" data-act="skipFtue">Bỏ qua</button>
        </div>`;
    }
    const hand = layer.querySelector('.ftue-hand');
    if (hand) {
      const p = ftueHandPos(S.ftue.step);
      if (p) { hand.style.left = p.x.toFixed(1) + 'px'; hand.style.top = p.y.toFixed(1) + 'px'; }
    }
  }
  function modalOffline() {
    const p = S.pendingOffline; if (!p) return '';
    const p1 = G.offlinePreview(1) || { coins: p.coins, cash: p.cash, offMult: 1 };
    const p2 = G.offlinePreview(2) || { coins: p.coins * 2, cash: p.cash * 2, offMult: 1 };
    const adsLeft = G.adViewsLeft();
    return `<div class="modal">
        <div class="off-emoji">🌙</div>
        <h3 class="modal-title">Chào mừng trở lại!</h3>
        <p class="modal-sub">Studio đã vận hành trong lúc bạn vắng mặt <b>${G.fmtTime(p.seconds)}</b>${p.seconds > D.OFFLINE.maxSeconds ? ' (tính tối đa ' + (D.OFFLINE.maxSeconds / 3600) + ' giờ)' : ''}.</p>
        <div class="off-box">
          <div class="off-rw"><span>💰</span><b>+${fmt(p1.coins)}</b><small>Xu</small></div>
          ${p1.cash > 0.01 ? `<div class="off-rw"><span>💵</span><b>+${fmt(p1.cash)}</b><small>Đô-la</small></div>` : ''}
        </div>
        <div class="modal-sub" style="margin-bottom:8px">Thu nhập offline = thu nhập tự động × thời gian vắng ÷ ${D.OFFLINE.divide} × hệ số Di sản <b>×${p1.offMult.toFixed(2)}</b> (tối đa ${D.OFFLINE.maxSeconds / 3600} giờ). Nhận ×2 = <b>+${fmt(p2.coins)} 💰</b>${p2.cash > 0.01 ? ' + <b>' + fmt(p2.cash) + ' 💵</b>' : ''} (tốn 1 lượt tài trợ — còn ${adsLeft}/${D.SHOP.adDailyLimit} hôm nay).</div>
        <div class="off-btns">
          <button class="btn btn-ghost btn-big" data-act="claimOffline" data-m="1">Nhận</button>
          <button class="btn btn-gold btn-big" data-act="claimOffline" data-m="2" ${adsLeft <= 0 ? 'disabled' : ''}>${adsLeft <= 0 ? 'Hết lượt tài trợ' : 'Nhận ×2'}<small>${adsLeft <= 0 ? 'quay lại ngày mai' : '(xem tài trợ — mô phỏng)'}</small></button>
        </div>
      </div>`;
  }

  /* ======================================================================
   * ACTIONS
   * ====================================================================== */
  // callbacks from the animated world canvas
  function onWorldRoom(zid, idx, e) {
    const zs = S.zones[zid];
    if (zs.roomLv[idx] > 0 && zs.roomAcc[idx] > 0) {
      const amt = G.collectRoom(zid, idx);
      if (amt > 0) {
        const w = zoneOf(zid).wallet;
        sfx('collect'); floatFromEvent(e, '+' + fmt(amt) + ' ' + wi(w), '#ffe27a');
        if (root.World) root.World.pulseRoom(idx, w);
        hotTop();
      }
    } else { openSheet({ type: 'room', zid, idx }); }
  }
  function onWorldStation(zid, sid, e) {
    if (U.callout && U.callout.zid === zid && U.callout.sid === sid) { closeCallout(); return; }
    openCallout(zid, sid);
  }
  function onWorldLounge(zid, e) { openWindow('upgrades'); }
  function onWorldDesk(zid, e) { toast('Quầy lễ tân & nhân viên — nâng cấp trong cửa sổ Nâng cấp.', 'info', '🛎️'); openWindow('upgrades'); }

  function cycleZone(dir) {
    let i = ZONE_ORDER.indexOf(U.activeZone); i = (i + dir + ZONE_ORDER.length) % ZONE_ORDER.length;
    U.activeZone = ZONE_ORDER[i]; U.callout = null; sfx('click');
    syncUI({ resetScroll: true, skipWindow: true });
    const wb = $('#worldBox');
    if (wb) {
      wb.classList.remove('zone-slide-l', 'zone-slide-r');
      void wb.offsetWidth;
      wb.classList.add(dir > 0 ? 'zone-slide-l' : 'zone-slide-r');
    }
  }
  function refreshAfford() {
    // card level-up button affordability (needs shards + gems)
    $$('[data-afford="card"]').forEach((btn) => {
      const id = btn.dataset.id, st = S.streamers[id]; if (!st) return;
      const req = G.cardLevelReq(st.lv); const ok = req && st.shards >= req.shards && S.wallet.gems >= req.gems;
      btn.disabled = !ok;
    });
    hotCan('[data-need]');
  }

  function onClick(e) {
    const target = e.target.closest('[data-act]');
    if (!target) return;
    if (target.disabled) return;
    const act = target.dataset.act;
    ensureAudio();
    switch (act) {
      /* ----- navigation ----- */
      case 'zonePrev': cycleZone(-1); break;
      case 'zoneNext': cycleZone(1); break;
      case 'goZoneDirect': {
        const z = target.dataset.z;
        if (z && z !== U.activeZone) {
          const dir = ZONE_ORDER.indexOf(z) > ZONE_ORDER.indexOf(U.activeZone) ? 1 : -1;
          U.activeZone = z; U.callout = null; sfx('click'); syncUI({ resetScroll: true, skipWindow: true });
          const wb = $('#worldBox');
          if (wb) { wb.classList.remove('zone-slide-l', 'zone-slide-r'); void wb.offsetWidth; wb.classList.add(dir > 0 ? 'zone-slide-l' : 'zone-slide-r'); }
        }
        break;
      }
      case 'openWindow': {
        // 1-tap instant quest claim when quest chip is ready!
        if (target.id === 'questChip') {
          const q = G.currentQuest();
          if (q && G.questProgress(q).done) {
            const r = G.claimQuest();
            if (r.ok) {
              const txt = [];
              if (r.reward.coins) txt.push('+' + fmt(r.reward.coins) + ' 💰');
              if (r.reward.cash) txt.push('+' + fmt(r.reward.cash) + ' 💵');
              if (r.reward.gems) txt.push('+' + fmt(r.reward.gems) + ' 💎');
              if (r.reward.parts) txt.push('+' + fmt(r.reward.parts) + ' ⚙️');
              floatFromEvent(e, txt[0] || 'Hoàn thành!', '#ffe27a');
              toast(`Nhiệm vụ hoàn thành! ${txt.join(' · ')}`, 'star', '📜');
              track('quest_claim', { idx: S.quests.idx });
              sfx('quest'); syncUI(); break;
            }
          }
        }
        if (target.dataset.win === 'store') track('iap_impression', { source: 'ui' });
        openWindow(target.dataset.win); break;
      }
      case 'setQty': {
        const q = target.dataset.q;
        U.buyQty = q === 'max' ? 'max' : (+q || 1);
        sfx('click'); renderSheets(); renderCallout(); break;
      }
      case 'closeCallout': closeCallout(); break;
      case 'setStreamerFilter': {
        U.streamerFilter = target.dataset.f || 'all';
        sfx('click'); refreshWindow(true); break;
      }
      case 'winBack': backWindow(); break;
      case 'openHelp': pushWindow('help'); break;
      case 'closeModal': closeModal(); break;
      case 'modalBackdrop': if (e.target === target) { if (U.modal === 'gachaResult') closeModal(); } break;
      case 'sheetBackdrop': if (e.target === target) closeSheet(); break;
      case 'closeSheet': closeSheet(); break;
      case 'winZoneTab': U.activeZone = target.dataset.z; U.callout = null; U.stack = [{ name: 'upgrades' }]; syncUI({ resetScroll: true, skipWindow: true }); refreshWindow(true); sfx('click'); break;
      case 'goZone': U.activeZone = target.dataset.z; U.callout = null; U.stack = []; syncUI({ resetScroll: true, skipWindow: true }); refreshWindow(); sfx('click'); break;

      /* ----- zone / rooms ----- */
      case 'unlockZone': {
        const r = G.unlockZone(target.dataset.z);
        if (r.ok) { toast(`Đã mở khóa ${r.name}! Quầy & phòng đầu tiên đã sẵn sàng.`, 'good', '🔓'); sfx('star'); }
        else toast(r.reason === 'stars' ? `Cần ${r.need}★ để mở khu này!` : 'Không thể mở khóa', 'bad', '🔒');
        syncUI({ resetScroll: true }); break;
      }
      case 'collectAll': {
        const r = G.collectAll();
        if (r.n > 0) {
          sfx('collect');
          const parts = []; if (r.coins > 0) parts.push('+' + fmt(r.coins) + ' 💰'); if (r.cash > 0) parts.push('+' + fmt(r.cash) + ' 💵');
          floatFromEvent(e, parts.join('  '), '#ffe27a');
          toast(`Đã thu ${r.n} phòng: ${parts.join(' · ')}`, 'good', '💰');
          if (root.World) root.World.burstCollectAll(r.cash > 0 && r.coins <= 0 ? 'cash' : 'coins');
          syncUI({ resetScroll: false, skipWindow: true });
        } else toast('Chưa có phòng nào tích đủ thu nhập để thu.', 'info', '⏳');
        break;
      }
      case 'roomUnlock': {
        const zid = target.dataset.z, i = +target.dataset.i;
        const r = G.unlockRoom(zid, i);
        if (r.ok) { toast(`Đã mở phòng ${r.name}! Chạm phòng để xếp streamer.`, 'good', '🚪'); sfx('buy'); }
        else if (r.reason === 'stars') toast(`Cần ${r.need}⭐ để mở phòng này.`, 'bad', '⭐');
        else toast('Không đủ tiền để mở phòng.', 'bad', '🪙');
        syncUI(); break;
      }
      case 'roomUp': {
        const zid = target.dataset.z, i = +target.dataset.i;
        const r = G.upgradeRoom(zid, i);
        if (r.ok) { toast(`Phòng nâng lên P.Lv ${r.lv}: thu nhập tăng, chu kỳ ngắn hơn!`, 'good', '🏗️'); sfx('buy'); }
        else if (r.reason === 'poor') toast('Không đủ tiền nâng phòng.', 'bad', '💰');
        syncUI(); if (r.ok && root.World && zid === U.activeZone) root.World.pulseRoom(i); break;
      }
      case 'roomPicker': openSheet({ type: 'picker', zid: target.dataset.z, idx: +target.dataset.i }); break;
      case 'pickAssign': {
        const sh = topSheet(); if (!sh || sh.type !== 'picker') break;
        const r = G.assignStreamer(sh.zid, sh.idx, target.dataset.id);
        if (r.ok) { toast(`${streamerOf(target.dataset.id).name} đã lên sóng!`, 'good', '🎥'); sfx('quest'); }
        U.sheets.pop(); // remove picker -> reveal room sheet beneath (refreshed)
        syncUI(); break;
      }
      case 'openMerge': U.sheets = []; renderSheets(); openWindow('merge'); break;

      /* ----- merge table (Bàn ghép thiết bị) ----- */
      case 'mergeCell': {
        const r = G.mergeTap(+target.dataset.k);
        if (r.ok) {
          if (r.action === 'merge') {
            U.mergePopK = r.idx;
            if (r.lv >= D.MERGE.chain.length) { sfx('star'); toast(`🎬 Ghép thành ${D.MERGE.chain[r.lv - 1].name} Lv${r.lv}! Chạm thiết bị rồi bấm "Lắp vào phòng" để +1★ trang trí.`, 'good', '🎬'); }
            else sfx('merge', 0.92 + r.lv * 0.08);
          } else sfx('click');
        } else if (r.reason === 'maxlv') {
          toast('Gói studio Lv5 là cấp tối đa — hãy lắp vào phòng stream!', 'info', '🎬');
        }
        refreshWindow(false); break;
      }
      case 'mergeGen': {
        const r = G.mergeGen();
        if (r.ok) { U.mergePopK = r.idx; sfx('click'); refreshWindow(false); }
        else if (r.reason === 'charge') toast(`Chưa có lượt nhận! Lượt kế tiếp sau ${Math.ceil(r.wait)}s.`, 'info', '📦');
        else toast('Bàn ghép đã đầy — hãy ghép hoặc bỏ bớt thiết bị.', 'info', '📦');
        break;
      }
      case 'mergeInstall': {
        const zid = U.activeZone;
        const r = G.mergeInstall(zid);
        if (r.ok) {
          sfx(r.starGain ? 'star' : 'install');
          if (r.starGain) toast(`🛠️ Đã lắp Gói studio vào ${r.roomName}: 5★ trang trí (+${Math.round((r.mult - 1) * 100)}% thu nhập phòng) và nhận +1⭐ thế giới!`, 'star', '⭐');
          else toast(`🛠️ Đã lắp Gói studio vào ${r.roomName}: ${r.decor}/${D.MERGE.decorMax}★ trang trí (+${Math.round((r.mult - 1) * 100)}% thu nhập phòng).`, 'good', '🛋️');
          if (root.World) root.World.pulseRoom(r.idx);
          refreshWindow(false); hotTop();
        } else if (r.reason === 'needroom') toast('Cần mở ít nhất 1 phòng stream trước khi lắp trang trí!', 'info', '🚪');
        else if (r.reason === 'full') toast('Các phòng đang mở đã đủ 5★ trang trí — hãy mở thêm phòng!', 'info', '🛋️');
        break;
      }
      case 'mergeDiscard': {
        const r = G.mergeDiscard();
        if (r.ok) { sfx('click'); refreshWindow(false); }
        break;
      }
      case 'refillCrates': {
        const r = G.refillCrates();
        if (r.ok) { sfx('collect'); toast(`⚡ Đã nạp +${r.added} lượt nhận thiết bị (−${r.cost} 💎).`, 'good', '📦'); refreshWindow(false); hotTop(); }
        else if (r.reason === 'poor') { toast(`Cần ${r.cost} 💎 để nạp hộp ghép!`, 'bad', '💎'); sfx('bad'); }
        else if (r.reason === 'full') toast('Hộp ghép đã đầy lượt nhận.', 'info', '📦');
        break;
      }
      case 'unassign': {
        const id = target.dataset.id; const loc = G.streamerZone(id);
        if (loc) { G.assignStreamer(loc.zid, loc.idx, null); toast(`Đã rút ${streamerOf(id).name} khỏi phòng.`, 'info', '🎥'); sfx('click'); }
        if (target.dataset.closeSheets) U.sheets = [];
        syncUI(); break;
      }
      case 'collectRoom': {
        const zid = target.dataset.z, i = +target.dataset.i, zs = S.zones[zid];
        if (zs.roomAcc[i] > 0) {
          const amt = G.collectRoom(zid, i);
          if (amt > 0) { sfx('collect'); floatFromEvent(e, '+' + fmt(amt) + ' ' + wi(zoneOf(zid).wallet), '#ffe27a'); toast(`Đã thu phòng: +${fmt(amt)} ${wi(zoneOf(zid).wallet)}`, 'good', '💰'); syncUI(); }
        }
        break;
      }

      /* ----- stations ----- */
      case 'stLevel': {
        if (U.holdDidRun) { U.holdDidRun = false; break; }
        const zid = target.dataset.z, sid = target.dataset.s;
        doStationLevel(zid, sid, e, false);
        break;
      }
      case 'stBoost': {
        const zid = target.dataset.z, sid = target.dataset.s;
        const r = G.buyStationBoost(zid, sid);
        if (r.ok) { toast(`${G.STATION_BY_ID[sid].def.name}: cường hóa ×${Math.pow(2, r.boost)}!`, 'good', '🚀'); sfx('buy'); syncUI(); if (root.World && zid === U.activeZone) root.World.pulseStation(sid); }
        else if (r.reason === 'poor') { toast('Không đủ tiền cường hóa quầy!', 'bad', '💰'); sfx('bad'); }
        break;
      }
      case 'buyUp': {
        const zid = target.dataset.z, k = target.dataset.k;
        const r = G.buyUpgrade(zid, k);
        if (r.ok) { toast(`${r.name} đã nâng cấp!`, 'good', '⬆️'); sfx('buy'); syncUI(); }
        else if (r.reason === 'poor') { toast('Không đủ tiền nâng cấp!', 'bad', '💰'); sfx('bad'); }
        break;
      }

      /* ----- streamers ----- */
      case 'openStreamer': pushWindow('streamer', target.dataset.id); break;
      case 'lvCard': {
        const id = target.dataset.id;
        const r = G.levelUpStreamer(id);
        if (r.ok) {
          toast(r.gradeUp ? `🌟 ${streamerOf(id).name} ĐỘT PHÁ BẬC 2! Thu nhập thêm ×1.5` : `${streamerOf(id).name} lên Lv.${r.lv}!`, 'good', r.gradeUp ? '🌟' : '🎤');
          sfx(r.gradeUp ? 'star' : 'quest'); syncUI();
        } else if (r.reason === 'shards') { toast(`Thiếu mảnh thẻ: cần ${r.need} mảnh.`, 'bad', '🃏'); sfx('bad'); }
        else if (r.reason === 'gems') { toast(`Thiếu ngọc: cần ${r.need} 💎.`, 'bad', '💎'); sfx('bad'); }
        hotOverlay(); refreshAfford(); break;
      }
      case 'gift': {
        const id = target.dataset.id, gi = +target.dataset.g;
        const r = G.giveGift(id, gi);
        if (r.ok) {
          const g = D.GIFTS[gi];
          floatFromEvent(e, '+' + r.add + ' 💗', '#ff9cc8');
          if (r.tierUps.length) {
            const last = r.tierUps[r.tierUps.length - 1];
            toast(`💗 ${streamerOf(id).name} đạt hạng "${last.name}"! +${Math.round(D.LOYALTY_BONUS_PER_TIER * 100)}%/hạng thu nhập + thưởng.`, 'good', '💗');
            sfx('quest');
          } else { toast(`Đã tặng ${g.name}: +${r.add} điểm fan loyalty.`, 'good', g.icon); sfx('click'); }
          syncUI();
        } else { toast('Không đủ ngọc để mua quà!', 'bad', '💎'); sfx('bad'); }
        break;
      }
      case 'gearUp': {
        const id = target.dataset.id, gi = +target.dataset.g;
        const r = G.gearUp(id, gi);
        if (r.ok) { toast(`${D.GEAR[gi].name} lên Cấp ${r.lv}!`, 'good', D.GEAR[gi].icon); sfx('buy'); syncUI(); }
        else if (r.reason === 'parts') { toast(`Thiếu linh kiện: cần ${r.cost} ⚙️.`, 'bad', '⚙️'); sfx('bad'); }
        break;
      }
      case 'pull': {
        const n = +target.dataset.n;
        const isFree = n === 1 && S.gacha.freeFirstPull;
        const cost = isFree ? 0 : (n === 10 ? D.GACHA.cost10 : D.GACHA.cost1 * n);
        if (!isFree && S.wallet.gems < cost) { toast('Không đủ ngọc! Cần ' + cost + ' 💎', 'bad', '💎'); sfx('bad'); break; }
        const runPull = () => {
          const res = G.pull(n);
          if (!res.ok) { toast('Không đủ ngọc! Cần ' + res.cost + ' 💎', 'bad', '💎'); sfx('bad'); return; }
          U.lastPull = res.results;
          U.gachaHistory = res.results.slice().reverse().concat(U.gachaHistory).slice(0, 12);
          const best = res.results.some((r) => r.rarity === 'S') ? 'S' : res.results.some((r) => r.rarity === 'A') ? 'A' : res.results.some((r) => r.rarity === 'B') ? 'B' : 'C';
          sfx(best === 'S' ? 'epic' : best === 'A' ? 'star' : 'pull');
          triggerGachaFlash(best);
          track('gacha_pull', { n, best, free: !!res.free, cost: res.cost || 0 });
          hotTop(); refreshWindow(false); openModal('gachaResult');
        };
        confirmGems(cost, `Chiêu mộ ×${n} Streamer`, 'Dùng Ngọc để tuyển thêm nhân tài livestream.', runPull);
        break;
      }
      case 'skipFtue': { G.skipFtue(); track('ftue_skip', { step: (S.ftue && S.ftue.step) || 0 }); U.ftueSig = ''; renderFtue(); sfx('click'); break; }
      case 'confirmCancel': { U.pendingConfirm = null; closeModal(); break; }
      case 'confirmOk': {
        const chk = $('#chkSkipGem'); if (chk && chk.checked) U.skipGemConfirm = true;
        const fn = U.pendingConfirm && U.pendingConfirm.onOk;
        U.pendingConfirm = null; closeModal();
        if (fn) fn();
        break;
      }
      /* ----- simulated IAP store + Legacy Shop + daily quests ----- */
      case 'iapBuy': doIapBuy(target.dataset.sku); break;
      case 'iapCancel': { U.pendingIap = null; closeModal(); break; }
      case 'iapConfirm': {
        const sku = U.pendingIap && U.pendingIap.sku;
        U.pendingIap = null; closeModal();
        if (sku) doIap(sku);
        break;
      }
      case 'legacyBuy': {
        const r = G.buyLegacy(target.dataset.k);
        if (r.ok) { toast(`🏛️ ${r.name} lên Cấp ${r.lv}! (vĩnh viễn)`, 'star', '🏛️'); sfx('star'); track('legacy_buy', { key: r.key, lv: r.lv }); syncUI(); }
        else if (r.reason === 'pts') { toast(`Cần ${r.need} LP — chuyển chi nhánh để nhận thêm Điểm Di sản!`, 'bad', '🏛️'); sfx('bad'); }
        break;
      }
      case 'claimDailyQ': {
        const r = G.claimDailyQuest(target.dataset.id);
        if (r.ok) {
          const txt = []; if (r.reward.gems) txt.push('+' + r.reward.gems + ' 💎'); if (r.reward.parts) txt.push('+' + r.reward.parts + ' ⚙️');
          toast(`📅 Nhiệm vụ ngày "${r.quest.name}": ${txt.join(' · ')}!`, 'star', '📅'); sfx('quest'); track('daily_quest_claim', { id: r.quest.id }); syncUI();
        }
        break;
      }
      case 'claimQuest': {
        const r = G.claimQuest();
        if (r.ok) {
          const txt = [];
          if (r.reward.coins) txt.push('+' + fmt(r.reward.coins) + ' 💰');
          if (r.reward.cash) txt.push('+' + fmt(r.reward.cash) + ' 💵');
          if (r.reward.gems) txt.push('+' + fmt(r.reward.gems) + ' 💎');
          if (r.reward.parts) txt.push('+' + fmt(r.reward.parts) + ' ⚙️');
          toast(`Nhiệm vụ hoàn thành! ${txt.join(' · ')}`, 'star', '📜');
          sfx('quest'); syncUI();
        }
        break;
      }
      case 'doPrestige': {
        const r = G.doPrestige();
        if (r.ok) {
          U.stack = []; U.sheets = []; U.activeZone = 'z1'; U.callout = null;
          syncUI({ resetScroll: true });
          sfx('epic');
          track('prestige', { branch: r.branch, legacyGain: r.legacyGain });
          toast(`🌟 Chào mừng đến ${r.name}! ×${fmt(r.mult)} thu nhập vĩnh viễn + ${D.PRESTIGE.bonusGems} 💎 + 🏛️ ${r.legacyGain} LP!`, 'star', '🌟');
        }
        break;
      }
      case 'quickX2': {
        const r = G.claimX2Sponsor();
        if (r.ok) {
          const label = r.wasFree ? `🚀 Miễn phí khởi đầu: ×2 mọi thu nhập trong ${Math.max(1, Math.round(r.seconds / 60))} phút!`
            : `📺 Tài trợ (mô phỏng): ×2 thu nhập ${Math.max(1, Math.round(r.seconds / 60))} phút · còn ${r.adsLeft}/${D.SHOP.adDailyLimit} lượt hôm nay`;
          track('ad_view', { kind: r.wasFree ? 'x2_free' : 'x2_ad' });
          toast(r.wasFree ? label : label, 'good', '🚀');
          sfx('star'); syncUI();
        } else if (r.reason === 'cap') toast(`Đã đạt tối đa ${Math.round(r.max / 60)} phút ×2 cộng dồn — hãy dùng bớt rồi quay lại!`, 'info', '⏳');
        else if (r.reason === 'cooldown') toast(`Tài trợ hồi sau ${G.fmtTime(r.left)} (hoặc mua ×2 bằng 💎 trong Cửa hàng).`, 'info', '📺');
        else if (r.reason === 'adlimit') { toast('Hết lượt tài trợ hôm nay — mua ×2 bằng 💎 trong Cửa hàng nhé!', 'info', '💎'); openWindow('shop'); }
        break;
      }
      case 'claimPass': {
        const isVip = target.dataset.vip === '1';
        const r = G.claimPass(+target.dataset.i, isVip);
        if (r.ok) {
          toast(`${isVip ? '👑' : '⭐'} Đã nhận mốc ${r.milestone.stars}★${isVip ? ' (VIP)' : ''}: ${r.milestone.title}!`, 'star', isVip ? '👑' : '⭐');
          track('pass_claim', { idx: +target.dataset.i, vip: isVip });
          sfx('quest'); syncUI();
        }
        break;
      }
      case 'buyFlashOffer': {
        const r = G.buyFlashOffer(U.activeZone);
        if (r.ok) {
          sfx('star'); track('offer_click', { offer: 'flash', bought: true, gems: r.gems });
          floatFromEvent(e, '+' + fmt(r.amount) + ' ' + wi(r.wallet), '#ffe27a');
          toast(`⚡ Ưu đãi chớp nhoáng: +${fmt(r.amount)} ${wi(r.wallet)}!`, 'star', '⚡');
          if (root.World) root.World.burstCollectAll(r.wallet);
          syncUI();
        } else if (r.reason === 'poor') {
          toast(`Cần ${r.cost} 💎 cho ưu đãi chớp nhoáng!`, 'bad', '💎'); sfx('bad');
        }
        break;
      }
      case 'buyStageHint': openWindow('upgrades'); break;

      /* ----- shop / daily / spin ----- */
      case 'sponsor': {
        const r = G.doSponsor();
        if (r.ok) { toast(`Tiếp thị đối tác: +${r.gems} 💎 · còn ${r.leftToday} lượt hôm nay!`, 'good', '📣'); sfx('collect'); track('sponsor', { gems: r.gems }); syncUI(); }
        else if (r.reason === 'limit') toast(`Hết ${D.SHOP.sponsorDailyLimit} lượt tiếp thị hôm nay — quay lại ngày mai nhé!`, 'info', '📣');
        else toast('Chưa hồi xong, thử lại sau ' + G.fmtTime(r.left), 'info', '📣');
        hotOverlay(); break;
      }
      case 'daily': {
        const r = G.claimDaily();
        if (r.ok) {
          toast(`📅 Điểm danh ngày ${r.dayNo}/${D.DAILY.streakCycle}: +${r.gems} 💎 và +${r.parts} ⚙️!${r.weekBonus ? ' 🎉 Thưởng ngày 7!' : ' Chuỗi ' + r.streak + ' ngày.'}`, 'star', '📅');
          sfx(r.weekBonus ? 'star' : 'collect'); track('daily_claim', { dayNo: r.dayNo, streak: r.streak }); syncUI();
        }
        break;
      }
      case 'buyBooster': {
        const r = G.buyShopBooster(target.dataset.id);
        if (r.ok) {
          sfx('collect');
          const parts = []; if (r.coins > 0) parts.push('+' + fmt(r.coins) + ' 💰'); if (r.cash > 0) parts.push('+' + fmt(r.cash) + ' 💵');
          toast(`${r.def.name}: ${parts.join(' · ')}`, 'good', r.def.icon); syncUI();
        } else { toast('Không đủ ngọc!', 'bad', '💎'); sfx('bad'); }
        break;
      }
      case 'buyX2': {
        const r = G.buyX2();
        if (r.ok) { toast(`🚀 ×2 mọi thu nhập trong ${Math.round(r.seconds / 60)} phút!`, 'good', '🚀'); sfx('star'); syncUI(); }
        else if (r.reason === 'cap') { toast(`Đã đạt tối đa ${D.SHOP.x2Ad.maxStackSec / 60} phút ×2 cộng dồn!`, 'info', '⏳'); sfx('bad'); }
        else { toast('Không đủ ngọc!', 'bad', '💎'); sfx('bad'); }
        break;
      }
      case 'buyShardPack': {
        const r = G.buyShardPack();
        if (r.ok) { toast(`+${r.shards} mảnh ${streamerOf(r.id).name}!`, 'good', '🃏'); sfx('collect'); syncUI(); }
        else { toast('Không đủ ngọc!', 'bad', '💎'); sfx('bad'); }
        break;
      }
      case 'buyPartsPack': {
        const r = G.buyPartsPack();
        if (r.ok) { toast(`+${r.parts} ⚙️ linh kiện!`, 'good', '⚙️'); sfx('collect'); syncUI(); }
        else { toast('Không đủ ngọc!', 'bad', '💎'); sfx('bad'); }
        break;
      }
      case 'popPiggy': {
        const r = G.popPiggy();
        if (r.ok) { toast(`Đập heo: +${r.gems} 💎!`, 'good', '🐷'); sfx('collect'); syncUI(); }
        else toast('Heo cần tối thiểu 30 💎 mới đập được.', 'info', '🐷');
        break;
      }
      case 'spinFree': doSpin(true); break;
      case 'spinPaid': doSpin(false); break;

      /* ----- system ----- */
      case 'claimOffline': {
        const mult = +target.dataset.m;
        const r = G.claimOffline(mult);
        if (r.ok) {
          const parts = []; if (r.coins > 0) parts.push('+' + fmt(r.coins) + ' 💰'); if (r.cash > 0) parts.push('+' + fmt(r.cash) + ' 💵');
          if (mult >= 2) track('ad_view', { kind: 'offline_x2' });
          closeModal(); sfx('collect'); toast(`Thu nhập offline${mult >= 2 ? ' ×2' : ''}: ${parts.join(' · ')}${r.offMult > 1 ? ' (Di sản ×' + r.offMult.toFixed(2) + ')' : ''}`, 'star', '🌙'); syncUI();
        } else if (r.reason === 'adlimit') {
          toast('Hết lượt tài trợ hôm nay — hãy nhận ×1 hoặc quay lại ngày mai!', 'info', '📺');
        }
        break;
      }
      case 'toggleSound':
        U.soundOn = !U.soundOn; S.settings.sound = U.soundOn; saveNow();
        refreshWindow(false); if (U.soundOn) sfx('click'); break;
      case 'resetGame':
        if (U.resetArmed > 0) {
          U.resetArmed = 0;
          try { localStorage.removeItem(SAVE_KEY); } catch (err) {}
          G.init(G.newState(Date.now()), Date.now()); S = G.getState(); S.lastSeen = Date.now();
          U.stack = []; U.sheets = []; U.modal = null; U.callout = null; U.activeZone = 'z1'; U.gachaHistory = []; U.spinResult = '';
          U.ftueSig = ''; U.lastFtueStep = -1; U.ftueDoneLogged = false; U.skipGemConfirm = false; U.pendingIap = null; U.buyQty = 1;
          U.lastWallets = { coins: 0, cash: 0, gems: 0, parts: 0 };
          renderModal(); renderCallout(); syncUI({ resetScroll: true }); sfx('star'); toast('Đã đặt lại trò chơi. Chúc may mắn!', 'star', '🔄');
        } else {
          U.resetArmed = 1; refreshWindow(false);
          setTimeout(() => { if (U.resetArmed === 1) { U.resetArmed = 0; if (topWindow() && topWindow().name === 'settings') refreshWindow(false); } }, 4000);
        }
        break;
      default: break;
    }
  }

  /* ---------- simulated IAP store flow ---------- */
  function doIapBuy(sku) {
    const cat = G.iapCatalog();
    let name = '', usd = 0, desc = '';
    if (sku === 'starter') {
      const st = cat.starter.state;
      if (st.owned) { toast('Bạn đã mua Gói Khởi Đầu rồi.', 'info', '🌟'); return; }
      if (!st.available) { toast(st.expired ? 'Gói Khởi Đầu đã hết hạn.' : `Gói Khởi Đầu mở khóa khi đạt ${st.needStars}★.`, 'info', '🔒'); return; }
      name = 'Gói Khởi Đầu'; usd = D.STORE.starter.usd;
      desc = `1 Streamer hạng A chắc chắn + ${D.STORE.starter.gems} 💎 + ${D.STORE.starter.parts} ⚙️. Còn ${G.fmtTime(st.left)}.`;
    } else if (sku === 'vip_pass') {
      if (cat.vipPass.owned) { toast('VIP Pass đã kích hoạt.', 'info', '👑'); return; }
      name = 'VIP Pass'; usd = D.STORE.vipPass.usd;
      const t = G.passTotals().vip;
      desc = `Mở cột thưởng VIP của Lộ trình Sao: +${fmt(t.gems)} 💎, +${fmt(t.parts)} ⚙️ và danh hiệu "${D.PASS.vipTitle}".`;
    } else {
      const p = cat.gemPacks.find((x) => x.sku === sku); if (!p) return;
      name = p.name + ' (' + fmt(p.gems) + ' 💎)'; usd = p.usd;
      desc = `Nhận ${fmt(p.gems)} Ngọc${p.doubled ? ' ×2 lần mua đầu = ' + fmt(p.gems * 2) + ' Ngọc' : ''} vào ví.`;
    }
    U.pendingIap = { sku, name, usd: usd.toFixed(2), desc };
    track('iap_click', { sku });
    openModal('iapConfirm');
  }
  function doIap(sku) {
    const r = G.purchaseIap(sku);
    if (!r.ok) {
      toast(r.reason === 'owned' ? 'Bạn đã sở hữu ưu đãi này.' : 'Ưu đãi không còn khả dụng.', 'info', '💳');
      refreshWindow(false); return;
    }
    track('iap_purchase', { sku, usd: r.usd });
    if (sku === 'starter') {
      U.lastPull = [r.pull];
      sfx('epic'); triggerGachaFlash('A');
      toast(`🌟 Đã mua Gói Khởi Đầu (mô phỏng): 1 Streamer A + ${r.gems}💎 + ${r.parts}⚙️!`, 'star', '🌟');
      syncUI(); openModal('gachaResult');
    } else if (sku === 'vip_pass') {
      sfx('epic');
      toast(`👑 Đã mở khóa VIP Pass (mô phỏng)! Nhận thưởng cột VIP trong Lộ trình Sao!`, 'star', '👑');
      syncUI();
    } else {
      sfx('collect');
      toast(`💎 +${r.gems} Ngọc${r.doubled ? ' (×2 lần mua đầu của gói!)' : ''} — cảm ơn bạn đã ủng hộ (mô phỏng)!`, 'star', '💎');
      syncUI();
    }
  }

  function doStationLevel(zid, sid, e, fromHold) {
    const zd = zoneOf(zid), zs = S.zones[zid], st = G.STATION_BY_ID[sid].def;
    const lv = zs.stationLv[sid] || 0;
    const count = fromHold || lv === 0 ? 1 : (U.buyQty === 'max' ? 50 : U.buyQty);
    let bought = 0, lastRes = null, starHit = null;
    for (let k = 0; k < count; k++) {
      const r = G.buyStationLevel(zid, sid);
      if (!r.ok) { if (k === 0) lastRes = r; break; }
      bought++; lastRes = r;
      if (r.starGain) starHit = r;
    }
    if (bought > 0) {
      if (starHit) {
        toast(`⭐ ${starHit.name} đạt Cấp ${starHit.lv}! +1 Sao, thu nhập ×${D.STATION_STAGE_MULT}${starHit.slot2 ? ', mở slot phụ' : ''}!`, 'star', '⭐');
        sfx('star'); floatFromEvent(e, '+1 ⭐', '#ffe27a');
      } else {
        sfx('buy', fromHold ? Math.min(1.45, 1 + U.holdCount * 0.04) : 1);
      }
      syncUI();
      if (root.World && zid === U.activeZone) root.World.pulseStation(sid);
      return true;
    } else if (lastRes && lastRes.reason === 'poor' && !fromHold) {
      toast('Không đủ tiền nâng quầy!', 'bad', '💰'); sfx('bad');
    }
    return false;
  }

  function stopHoldUpgrade() {
    if (U.holdTimer) { clearTimeout(U.holdTimer); U.holdTimer = null; }
    if (U.holdInt) { clearInterval(U.holdInt); U.holdInt = null; }
    $$('.btn.holding, .co-up-btn.holding').forEach((b) => b.classList.remove('holding'));
    // the synthetic click that follows pointerup consumes holdDidRun right away; if no click arrives
    // (button re-rendered / released outside) clear the flag shortly after so the next tap is not swallowed
    if (U.holdDidRun) setTimeout(() => { U.holdDidRun = false; }, 90);
  }

  function bindHoldUpgrade(phone) {
    phone.addEventListener('pointerdown', (e) => {
      const btn = e.target.closest('[data-act="stLevel"][data-hold="1"]');
      if (!btn || btn.disabled) return;
      stopHoldUpgrade();
      const zid = btn.dataset.z, sid = btn.dataset.s;
      U.holdCount = 0; U.holdDidRun = false;
      btn.classList.add('holding');
      U.holdTimer = setTimeout(() => {
        U.holdDidRun = true;
        const step = () => {
          U.holdCount++;
          const ok = doStationLevel(zid, sid, e, true);
          if (!ok) stopHoldUpgrade();
        };
        step();
        U.holdInt = setInterval(step, 95);
      }, 280);
    });
    window.addEventListener('pointerup', stopHoldUpgrade);
    window.addEventListener('pointercancel', stopHoldUpgrade);
  }

  function bindDragMerge(phone) {
    let dm = null;
    function cleanup() {
      if (!dm) return;
      if (dm.ghost && dm.ghost.parentNode) dm.ghost.parentNode.removeChild(dm.ghost);
      $$('.mg-cell.drag-src,.mg-cell.drag-over').forEach((el) => el.classList.remove('drag-src', 'drag-over'));
      dm = null;
    }
    phone.addEventListener('pointerdown', (e) => {
      const cell = e.target.closest('.mg-cell.has');
      if (!cell || !cell.closest('#mergeGrid')) return;
      const k = +cell.dataset.k, it = S.merge.grid[k];
      if (!it) return;
      dm = { k, lv: it.lv, sx: e.clientX, sy: e.clientY, active: false, ghost: null, overK: -1, cell };
    });
    window.addEventListener('pointermove', (e) => {
      if (!dm) return;
      const dist = Math.hypot(e.clientX - dm.sx, e.clientY - dm.sy);
      if (!dm.active) {
        if (dist < 10) return;
        dm.active = true;
        dm.cell.classList.add('drag-src');
        const ch = D.MERGE.chain[dm.lv - 1];
        const g = document.createElement('div');
        g.className = 'mg-ghost';
        g.innerHTML = `<span class="mg-ico">${ch.icon}</span><i class="mg-lv">Lv${dm.lv}</i>`;
        document.body.appendChild(g);
        dm.ghost = g;
        haptic(6);
      }
      dm.ghost.style.left = e.clientX + 'px';
      dm.ghost.style.top = e.clientY + 'px';
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const targetCell = el ? el.closest('.mg-cell') : null;
      const tk = targetCell ? +targetCell.dataset.k : -1;
      if (tk !== dm.overK) {
        $$('.mg-cell.drag-over').forEach((c) => c.classList.remove('drag-over'));
        dm.overK = tk;
        if (targetCell && tk !== dm.k) {
          const tit = S.merge.grid[tk];
          if (!tit || (tit.lv === dm.lv && dm.lv < D.MERGE.chain.length)) targetCell.classList.add('drag-over');
        }
      }
    });
    window.addEventListener('pointerup', () => {
      if (!dm) return;
      const wasActive = dm.active, fromK = dm.k, toK = dm.overK;
      cleanup();
      if (!wasActive) return;
      // suppress the synthetic click that follows pointerup
      phone._suppressClickOnce = true;
      setTimeout(() => { phone._suppressClickOnce = false; }, 60);
      if (toK >= 0 && toK !== fromK) {
        // make sure only the dragged cell is selected: a previously selected same-level item would
        // otherwise be merged with the drag source by the first mergeTap(fromK)
        const prevSel = G.getMergeSel();
        if (prevSel !== fromK) {
          if (prevSel >= 0) G.mergeTap(prevSel); // toggles the old selection off
          G.mergeTap(fromK);                      // select the drag source
        }
        const r = G.mergeTap(toK);
        if (r.ok && r.action === 'merge') {
          U.mergePopK = r.idx;
          if (r.lv >= D.MERGE.chain.length) { sfx('star'); toast(`🎬 Ghép thành ${D.MERGE.chain[r.lv - 1].name} Lv${r.lv}! Chạm thiết bị rồi bấm "Lắp vào phòng".`, 'good', '🎬'); }
          else sfx('merge', 0.92 + r.lv * 0.08);
        } else if (r.ok) { sfx('click'); }
        refreshWindow(false);
      }
    });
    window.addEventListener('pointercancel', cleanup);
  }

  function bindSheetSwipe(phone) {
    let sy = 0, dy = 0, shEl = null;
    phone.addEventListener('pointerdown', (e) => {
      const hit = e.target.closest('.sheet-handle-hit');
      const sheet = e.target.closest('.sheet');
      if (!sheet) return;
      if (!hit && sheet.scrollTop > 0) return;
      if (!hit && e.target.closest('button')) return;
      shEl = sheet; sy = e.clientY; dy = 0;
    });
    window.addEventListener('pointermove', (e) => {
      if (!shEl) return;
      dy = e.clientY - sy;
      if (dy > 8) {
        shEl.classList.add('dragging');
        shEl.style.transform = `translateY(${dy / U.scale}px)`;
      }
    });
    window.addEventListener('pointerup', () => {
      if (!shEl) return;
      const el = shEl; shEl = null;
      el.classList.remove('dragging');
      if (dy / U.scale > 85) {
        el.style.transform = 'translateY(100%)';
        setTimeout(() => closeSheet(), 140);
      } else {
        el.style.transform = '';
      }
      dy = 0;
    });
  }

  /* ======================================================================
   * EVENTS
   * ====================================================================== */
  function bindEvents() {
    const phone = $('#phone');
    phone.addEventListener('click', (e) => {
      if (phone._suppressClickOnce) { phone._suppressClickOnce = false; return; }
      onClick(e);
    });
    bindHoldUpgrade(phone);
    bindDragMerge(phone);
    bindSheetSwipe(phone);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { if (U.modal) closeModal(); else if (U.callout) closeCallout(); else if (U.sheets.length) closeSheet(); else if (U.stack.length) backWindow(); }
      else if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); if (!U.modal && !U.sheets.length && !U.stack.length) { const b = $('#btnCollectAll'); if (b && !b.disabled) b.click(); } }
    });
    // block context menu / long-press callout inside the phone
    phone.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  window.StudioUI = { U, boot, toast, openWindow, openSheet, closeModal, syncUI, refreshWindow, fitFrame, pointFromEvent, track, analytics: ANALYTICS };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
