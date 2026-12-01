/* Level Once Again v18 — mobile layout helpers + cross-browser fullscreen */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const d = document, de = d.documentElement, body = d.body;
  const touch = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
  const ua = navigator.userAgent || "";
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isStandalone = () =>
    matchMedia("(display-mode: fullscreen)").matches ||
    matchMedia("(display-mode: standalone)").matches ||
    navigator.standalone === true;
  const hi = () => body.classList.contains("lang-hi");
  const T = (en, h) => (hi() ? h : en);

  // ---------- Fullscreen API (standard + webkit) ----------
  const canReq = !!(de.requestFullscreen || de.webkitRequestFullscreen);
  const enabled = canReq && (d.fullscreenEnabled !== false || d.webkitFullscreenEnabled === true);
  const fsEl = () => d.fullscreenElement || d.webkitFullscreenElement || null;
  const isFs = () => !!fsEl() || isStandalone();
  // iPhone Safari has no fullscreen for pages -> show "Add to Home Screen" tip instead.
  const iosTipOnly = !enabled && isIOS && !isStandalone();

  function lockLandscape() {
    try { screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {}); } catch (e) {}
  }
  function enterFs() {
    if (fsEl()) return Promise.resolve();
    if (!enabled) { if (iosTipOnly) iosTip(); return Promise.resolve(); }
    let p;
    try {
      p = de.requestFullscreen ? de.requestFullscreen({ navigationUI: "hide" }) : de.webkitRequestFullscreen();
    } catch (e) { p = null; }
    return Promise.resolve(p).then(lockLandscape).catch(() => {});
  }
  function exitFs() {
    try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (e) {}
    const f = d.exitFullscreen || d.webkitExitFullscreen;
    if (f && fsEl()) { try { return Promise.resolve(f.call(d)).catch(() => {}); } catch (e) {} }
    return Promise.resolve();
  }
  function toggleFs() {
    if (fsEl()) { store("0"); return exitFs(); }
    store("1");
    return enterFs();
  }
  const store = (v) => { try { localStorage.setItem("loa_fs_auto", v); } catch (e) {} };
  const autoPref = () => { try { return localStorage.getItem("loa_fs_auto") !== "0"; } catch (e) { return true; } };

  // ---------- tip ----------
  let tipEl = null, tipT = 0;
  function tip(html, ms = 4200) {
    if (!tipEl) { tipEl = d.createElement("div"); tipEl.id = "fsTip"; tipEl.setAttribute("role", "status"); body.appendChild(tipEl); }
    tipEl.innerHTML = html;
    tipEl.classList.add("show");
    clearTimeout(tipT);
    tipT = setTimeout(() => tipEl.classList.remove("show"), ms);
  }
  function iosTip() {
    tip(T("For true full screen on iPhone: tap <b>Share</b> → <b>Add to Home Screen</b>, then open the game from the icon.",
          "iPhone पर पूरी स्क्रीन के लिए: <b>Share</b> → <b>Add to Home Screen</b> दबाएँ, फिर आइकन से गेम खोलें।"), 6500);
  }

  // ---------- UI: HUD button, menu button, rotate button ----------
  const ICON_EN = '<svg class="en" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICON_EX = '<svg class="ex" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const showFsUi = (enabled || iosTipOnly) && !isStandalone();
  if (!showFsUi) body.classList.add("no-fs");

  const hudR = d.querySelector("#hud .hud-right");
  const pauseBtn = $("btnPause");
  let hudBtn = null;
  if (hudR && pauseBtn) {
    hudBtn = d.createElement("button");
    hudBtn.className = "icon-btn";
    hudBtn.id = "btnFull";
    hudBtn.title = "Fullscreen";
    hudBtn.setAttribute("aria-label", "Fullscreen");
    hudBtn.innerHTML = ICON_EN + ICON_EX;
    hudBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleFs(); hudBtn.blur(); });
    hudR.insertBefore(hudBtn, pauseBtn);
  }

  const fab = d.createElement("button");
  fab.id = "fsFab";
  fab.type = "button";
  fab.innerHTML = ICON_EN.replace('class="en" ', "") + "<span></span>";
  fab.addEventListener("click", (e) => { e.stopPropagation(); store("1"); enterFs(); });
  body.appendChild(fab);

  const rot = $("rotate");
  let rotBtn = null;
  if (rot) {
    rotBtn = d.createElement("button");
    rotBtn.className = "fs-go";
    rotBtn.type = "button";
    rotBtn.addEventListener("click", () => { store("1"); enterFs(); });
    rot.appendChild(rotBtn);
  }

  // Settings -> Fullscreen toggle: make it work everywhere (webkit + iPhone tip)
  const setFull = $("setFull");
  if (setFull) {
    if (showFsUi) setFull.hidden = false;
    setFull.onclick = () => { toggleFs(); };
  }

  function labels() {
    const on = !!fsEl();
    body.classList.toggle("is-fs", on || isStandalone());
    if (hudBtn) { const t = on ? T("Exit fullscreen", "फ़ुल स्क्रीन बंद") : T("Fullscreen", "फ़ुल स्क्रीन"); hudBtn.title = t; hudBtn.setAttribute("aria-label", t); }
    const s = fab.querySelector("span"); if (s) s.textContent = T("Full screen", "फ़ुल स्क्रीन");
    if (rotBtn) rotBtn.textContent = T("Tap: full screen + landscape", "टैप करें: फ़ुल स्क्रीन + लैंडस्केप");
    if (setFull) {
      setFull.setAttribute("aria-pressed", on ? "true" : "false");
      const i = setFull.querySelector("i");
      if (i) i.textContent = on ? T("ON", "चालू") : T("OFF", "बंद");
    }
  }
  // show the menu "Full screen" chip only on menu-like screens
  const watch = ["menu", "levels", "about", "end"].map($).filter(Boolean);
  function fabState() {
    const story = $("story");
    const onMenu = watch.some((el) => el.classList.contains("show")) && !(story && story.classList.contains("show"));
    body.classList.toggle("fab-on", showFsUi && onMenu);
  }
  const mo = new MutationObserver(() => requestAnimationFrame(fabState));
  watch.forEach((el) => mo.observe(el, { attributes: true, attributeFilter: ["class"] }));
  const obsStory = () => { const s = $("story"); if (s && !s._fsObs) { s._fsObs = 1; mo.observe(s, { attributes: true, attributeFilter: ["class"] }); } };
  obsStory(); setTimeout(obsStory, 1500);
  new MutationObserver(() => requestAnimationFrame(labels)).observe(body, { attributes: true, attributeFilter: ["class"] });

  // ---------- Re-layout on every size change ----------
  let rz = 0;
  function relayout() {
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(() => window.dispatchEvent(new Event("resize")));
  }
  function onFsChange() {
    labels();
    relayout(); setTimeout(relayout, 120); setTimeout(relayout, 450);
  }
  d.addEventListener("fullscreenchange", onFsChange);
  d.addEventListener("webkitfullscreenchange", onFsChange);
  if (window.visualViewport) {
    let last = "";
    visualViewport.addEventListener("resize", () => {
      const k = Math.round(visualViewport.width) + "x" + Math.round(visualViewport.height);
      if (k !== last) { last = k; relayout(); }
    });
  }
  window.addEventListener("orientationchange", () => { setTimeout(relayout, 250); setTimeout(relayout, 700); });

  // ---------- Auto fullscreen on the first tap (phones / tablets) ----------
  let autoDone = false;
  function autoFs(e) {
    if (autoDone) return;
    if (!touch || !enabled || isStandalone() || fsEl() || !autoPref()) { autoDone = true; return; }
    // don't hijack the fullscreen / settings toggles themselves
    const t = e.target;
    if (t && t.closest && t.closest("#btnFull,#fsFab,#setFull,.fs-go,input,select,textarea")) return;
    autoDone = true;
    enterFs();
  }
  d.addEventListener("touchend", autoFs, { capture: true, passive: true });
  d.addEventListener("click", autoFs, true);

  // iPhone: one-time friendly hint on the first visit
  if (iosTipOnly && touch) {
    try {
      if (!localStorage.getItem("loa_ios_tip")) {
        localStorage.setItem("loa_ios_tip", "1");
        setTimeout(iosTip, 2500);
      }
    } catch (e) {}
  }

  // ======================================================================
  //  PHONE VIEW (v20): fixed camera (whole room, no zoom / no follow).
  //  The room is lifted so its floor sits ABOVE the arrow buttons:
  //  the buttons live on a strip of "ground" under the floor, so Veer and the
  //  buttons never overlap (classic mobile platformer layout).
  // ======================================================================
  const CT = 30;                          // v23: most of the 40px ceiling wall is trimmed (a thin ceiling line stays visible) -> bigger room
  // how much empty sky above the level can be hidden (per level, computed from the level map)
  function cropTop() {
    const g = G(), tt = g && g.tt;
    if (!tt || !tt.grid || !tt.lv || tt.mode === "menu") return CT;
    const lv = tt.lv;
    if (lv.flipView || lv.flipGrav || lv.boss || tt.boss) return CT;
    let top = 17;
    const gr = tt.grid;
    for (let y = 1; y < 17 && top === 17; y++)
      for (let x = 1; x < 31; x++) { const c = gr[y] && gr[y][x]; if (c && c !== "." && c !== " ") { top = y; break; } }
    let py = top * 40;
    for (const o of [tt.p, tt.door, tt.door2, tt.box, tt.key].concat(tt.buttons || [])) if (o && typeof o.y === "number") py = Math.min(py, o.y);
    return CT;
  }
  // v24: how many wall blocks (40px tiles) less on each side + how many blocks higher the ground sits
  const WIDE = 2;
  const FLOOR = 680;                      // top of the floor row (row 17) in game px
  const stageEl = $("stage"), uiEl = $("ui"), wrapEl = $("wrap"), cv = $("game");
  const G = () => window.__LOA || null;
  let pv = false, view = null, rectsDirty = true;
  const pref = (k, def) => { try { return localStorage.getItem(k) || def; } catch (e) { return def; } };
  const setPref = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  function probePx(v) {
    const p = d.createElement("div");
    p.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;width:1px;height:" + v;
    body.appendChild(p); const h = p.offsetHeight; p.remove(); return h;
  }
  // arrows' touch area starts just above the triangles (taps higher up always reach the room)
  let clipKey = "", clipLow = false, tcTop = null;
  function setClip(low) {
    clipLow = low;
    const tc = $("touch"); if (!tc || !view) return;
    if (tcTop === null || clipKey === "") tcTop = tc.getBoundingClientRect().top;
    const line = view.A + 4 <= view.triTop ? view.A + 4 : view.triTop - 16;
    const k = (low ? "L" : "H") + line.toFixed(0);
    if (k === clipKey) return;
    clipKey = k;
    tc.style.clipPath = "inset(" + Math.max(0, line - tcTop).toFixed(0) + "px -40px -40px -40px)";
  }
  // phones in "Fast" graphics: the vignette is baked into the background once instead of being drawn every frame
  function setNoVig(on) {
    if (!!window.LOA_NOVIG === on) return;
    window.LOA_NOVIG = on;
    const g = G(); if (g && g.rebuild) g.rebuild();
  }
  // v24 camera (vertical follow) state
  const cam = { on: false, y: null, yF: 0, yT: 0, need: false, lv: null, hold: 0, last: 0 };
  const m3 = (v, a, b) => Math.max(a, Math.min(b, v));
  // highest thing in the level (game px): walls / spikes / platforms and all objects
  function contentTop() {
    const g = G(), tt = g && g.tt;
    if (!tt || !tt.grid) return 40;
    let top = 680;
    const gr = tt.grid;
    for (let yy = 1; yy < 17 && top === 680; yy++)
      for (let xx = 1; xx < 31; xx++) { const c = gr[yy] && gr[yy][xx]; if (c && c !== "." && c !== " ") { top = yy * 40; break; } }
    for (const o of [tt.p, tt.door, tt.door2, tt.box, tt.key].concat(tt.buttons || [])) if (o && typeof o.y === "number") top = Math.min(top, o.y - 30);
    return Math.max(0, top);
  }
  function camStep() {
    if (!pv || !view || !cam.on) return;
    const g = G(), tt = g && g.tt, p = tt && tt.p;
    if (!tt || !p || tt.mode === "menu") return;
    const now = performance.now(), dt = Math.min(0.05, (now - (cam.last || now)) / 1000); cam.last = now;
    let ty = cam.yF;
    if (cam.need) {
      if (now < cam.hold) ty = cam.yT;                                   // level start: show the top first
      else {
        const py = tt.grav < 0 ? p.y : p.y + p.h / 2;
        ty = m3(view.A * 0.52 - py * view.z, cam.yF, cam.yT);        // keep Veer comfortably on screen
      }
    }
    const ny = cam.y + (ty - cam.y) * Math.min(1, dt * 5.5);
    if (Math.abs(ny - cam.y) < 0.15 && Math.abs(ty - cam.y) < 0.15) return;
    cam.y = Math.abs(ty - ny) < 0.15 ? ty : ny;
    view.y = cam.y;
    stageEl.style.transform = "translate3d(" + view.x.toFixed(1) + "px," + cam.y.toFixed(1) + "px,0) scale(" + view.z.toFixed(5) + ")";
  }
  function clearPv() {
    if (!pv) return;
    setNoVig(false);
    pv = false;
    body.classList.remove("pv");
    stageEl.style.left = stageEl.style.top = stageEl.style.margin = stageEl.style.transformOrigin = "";
    if (wrapEl) wrapEl.style.background = "";
    const tc = $("touch"); if (tc) tc.style.clipPath = "";
    window.LOA_NOTHRU = false; view = null; window.LOA_VIEW = null;
  }
  window.LOA_LAYOUT = function (setRes, fitCards) {
    const W = window.innerWidth, H = window.innerHeight;
    const phonePortrait = H > W && Math.min(W, H) < 600;
    if (!touch || phonePortrait || !stageEl || !uiEl) { clearPv(); return false; }
    body.classList.add("pv");
    const ti = probePx("var(--ti)"), tb = probePx("var(--tb)");
    const sb = probePx("env(safe-area-inset-bottom)");
    // arrows: centre line near the bottom of the screen
    const lift = probePx("var(--tlift)");
    let triC = H - Math.max(8, sb + 4) - lift - ti / 2 - 2;
    let triTop = triC - ti / 2;
    // v23: bigger room (like classic mobile platformers): the floor line sits at the arrows' centre line,
    // the arrows float over the ground strip and fade when Veer / the door is behind them
    let A = triC;
    const tt0 = G() && G().tt, flip = !!(tt0 && tt0.mode !== "menu" && tt0.lv && tt0.lv.flipView);
    let z, y;
    if (flip) {
      // mirror levels: the floor is drawn at the TOP -> keep it below the HUD, arrows get the (empty) ceiling side
      const hudB = Math.max(8, probePx("env(safe-area-inset-top)")) + probePx("clamp(42px,12.5vh,54px)") + 6;
      z = Math.min(W / 1228, (H - hudB) / (720 - 40 - CT));
      y = hudB - 40 * z;
    } else {
      z = Math.min(W / 1228, A / (FLOOR - cropTop()));      // tiny side trim allowed (26px per side)
      y = A - FLOOR * z;                                    // floor top exactly at A
      if (y > 0) y = Math.max(0, y / 2);                    // spare room (tablets): centre it
      // v25/v26: WIDE blocks less wall per side, and the WHOLE room stays on screen: thin ceiling line at the top,
      // floor + one block of ground at the bottom (ceiling traps / bosses always visible, no camera).
      // The arrows move down to the bottom edge and float over the lowest part of the room
      // (they fade when Veer / the door is behind them).
      const lv0 = tt0 && tt0.mode !== "menu" && tt0.lv;
      if (WIDE > 0 && lv0 && y <= 0) {
        const CT2 = 34;                                        // 6px of the ceiling wall stay visible
        const x0 = (W - 1280 * z) / 2, nx = Math.max(0, x0 - WIDE * 40 * z);
        // v26: arrows at the bottom edge, the floor line always ABOVE them (no overlap with the play area;
        // only the solid ground row may sit behind the arrows)
        triC = H - Math.max(6, sb + 4) - ti / 2 - 1;
        triTop = triC - ti / 2;
        const floorMax = triTop - 8;
        z = Math.min((W - 2 * nx) / 1280, W / 1228, H / (720 - CT2), floorMax / (FLOOR - CT2));
        y = -CT2 * z;
        A = y + FLOOR * z;
        cam.on = false; cam.y = null;
      } else { cam.on = false; cam.y = null; }
    }
    const rw = 1280 * z;
    const x = (W - rw) / 2;
    view = { x, y, z, A, W, H, triTop };
    setNoVig(!!window.LOA_LITE);
    window.LOA_VIEW = view;
    window.LOA_NOTHRU = true;   // arrows never cover the room now -> skip the per-frame fade check
    Object.assign(stageEl.style, {
      left: "0px", top: "0px", margin: "0", transformOrigin: "0 0", borderRadius: "0",
      transform: "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) scale(" + z.toFixed(5) + ")",
    });
    Object.assign(uiEl.style, { left: "0px", top: "0px", width: W + "px", height: H + "px" });
    body.style.setProperty("--tbot", (H - triC - tb / 2).toFixed(1) + "px");
    uiEl.classList.toggle("compact", H < 560 || W < 900);
    uiEl.classList.toggle("tiny", H < 400);
    body.classList.remove("portrait");
    pv = true;
    // lighter canvas on phones = smoother game (max ~1.25 device px per game px)
    const dpr = window.devicePixelRatio || 1;
    try { setRes(window.LOA_LITE ? Math.min(z, 1 / dpr) : z); } catch (e) {}
    try { fitCards && fitCards(); } catch (e) {}
    setTimeout(sampleGround, 60);
    // touch areas of the arrows end at the floor line -> taps on Veer / door / stars always reach the room
    clipKey = ""; requestAnimationFrame(() => setClip(clipLow));
    rectsDirty = true;
    return true;
  };

  // paint the free screen area with the room's own floor colour (read once per level, not every frame)
  let sctx = null;
  function sampleGround() {
    if (!pv || !cv || !wrapEl) return;
    try {
      sctx = sctx || cv.getContext("2d");
      const w = cv.width, h = cv.height, tt = G() && G().tt;
      const flip = tt && tt.lv && tt.lv.flipView;
      const a = sctx.getImageData(w >> 1, flip ? 4 : h - 4, 1, 1).data;
      const c = "rgb(" + a[0] + "," + a[1] + "," + a[2] + ")";
      // side gutters: repeat the room's own outer wall column so the walls reach the screen edges
      let img = "";
      if (view && view.x > 2) {
        const k = w / 1280, cw = Math.max(1, Math.round(22 * k));
        const oc = d.createElement("canvas"); oc.width = cw; oc.height = h;
        const ox = oc.getContext("2d");
        // v23: built from the static layers (background + tiles), never from a live frame ->
        // no frozen copies of Veer's glow, particles or text in the side strips
        const gg = G(), bgc = gg && gg.bg, tl = gg && gg.tiles, vg = gg && gg.vig;
        if (bgc && tl && bgc.width === w && tl.width === w) {
          ox.drawImage(bgc, 0, 0, cw, h, 0, 0, cw, h);
          if (flip) { ox.save(); ox.translate(0, h); ox.scale(1, -1); ox.drawImage(tl, 0, 0, cw, h, 0, 0, cw, h); ox.restore(); }
          else ox.drawImage(tl, 0, 0, cw, h, 0, 0, cw, h);
          if (!window.LOA_NOVIG && vg && vg.width === w) ox.drawImage(vg, 0, 0, cw, h, 0, 0, cw, h);
        } else ox.drawImage(cv, 0, 0, cw, h, 0, 0, cw, h);
        // dark rooms (Blackout, Flashlight, ...): the side walls are dark too
        const lvD = tt && tt.lv;
        if (lvD && (lvD.dark || lvD.flashlight || lvD.blind)) { ox.fillStyle = "rgba(4,3,10,.82)"; ox.fillRect(0, 0, cw, h); }
        // darken a little so the real room edge stays readable
        ox.fillStyle = "rgba(0,0,0,.18)"; ox.fillRect(0, 0, cw, h);
        img = "url(" + oc.toDataURL("image/png") + ")";
        wrapEl.style.background = c;
        for (const side of ["L", "R"]) {
          let el = $("loaSide" + side);
          if (!el) { el = d.createElement("div"); el.id = "loaSide" + side; el.className = "loa-side"; stageEl.appendChild(el); }
          el.style.backgroundImage = img;
        }
      } else wrapEl.style.background = c;
    } catch (e) {}
  }
  const lvlEl = $("lvlNum");
  if (lvlEl) new MutationObserver(() => { setTimeout(relayout, 0); setTimeout(sampleGround, 400); setTimeout(sampleGround, 1300); setTimeout(sampleGround, 2600); }).observe(lvlEl, { childList: true, characterData: true, subtree: true });
  const hudEl = $("hud");
  if (hudEl) new MutationObserver(() => setTimeout(sampleGround, 400)).observe(hudEl, { attributes: true, attributeFilter: ["class"] });

  // --- Settings (phone / tablet): Character size ---
  const CS = { normal: 1.4, big: 1.7, huge: 2.0 };
  const applyCS = () => { const g = G(); if (g && g.setCS) g.setCS(touch ? CS[pref("loa_cs2", "big")] || 1.7 : 1.35); };
  applyCS(); setTimeout(applyCS, 0);
  function addSetting(id, after, labelEn, labelHi, get, next) {
    const ref = $(after); if (!ref || !touch) return null;
    const bt = d.createElement("button");
    bt.className = "btn toggle"; bt.id = id; bt.type = "button";
    bt.innerHTML = "<span></span> <i></i>";
    const upd = () => { bt.querySelector("span").textContent = T(labelEn, labelHi); bt.querySelector("i").textContent = get(); };
    bt.addEventListener("click", () => { next(); upd(); });
    ref.parentNode.insertBefore(bt, ref.nextSibling);
    upd();
    new MutationObserver(upd).observe(body, { attributes: true, attributeFilter: ["class"] });
    return bt;
  }
  const csOrder = ["normal", "big", "huge"], csName = { normal: ["Normal", "सामान्य"], big: ["Big", "बड़ा"], huge: ["Huge", "बहुत बड़ा"] };
  addSetting("setCSize", "setTSize", "Character size", "किरदार का साइज़",
    () => { const n = csName[pref("loa_cs2", "big")] || csName.big; return T(n[0], n[1]); },
    () => { const i = csOrder.indexOf(pref("loa_cs2", "big")); setPref("loa_cs2", csOrder[(i + 1) % 3]); applyCS(); });

  addSetting("setGfx", "setCSize", "Graphics", "ग्राफ़िक्स",
    () => window.LOA_LITE ? T("Fast", "तेज़") : T("HD", "HD"),
    () => { window.LOA_LITE = !window.LOA_LITE; setPref("loa_gfx", window.LOA_LITE ? "fast" : "hd"); relayout(); });

  // Button size changes the layout (floor height) -> re-layout after the game swaps the class
  let tsKey = "";
  new MutationObserver(() => {
    const k = ["ts-m", "ts-l", "ts-xl", "tswap"].map((c) => body.classList.contains(c) ? 1 : 0).join("");
    if (k !== tsKey) { tsKey = k; relayout(); }
  }).observe(body, { attributes: true, attributeFilter: ["class"] });

  // HUD for touch: hint + restart go to the top-left corner (like classic mobile platformers)
  if (touch) {
    // plain white arrows (the button itself stays a big invisible touch area)
    const TRI = {
      left: '<svg class="tri" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 3.5 5.5 12 17 20.5Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
      right: '<svg class="tri" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5 18.5 12 7 20.5Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
      jump: '<svg class="tri" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 17 12 6.5 20.5 17Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    };
    d.querySelectorAll("#touch .t-btn").forEach((b) => {
      const k = b.dataset.k; if (!TRI[k]) return;
      const old = b.querySelector("svg"); if (old) old.classList.add("ring");
      b.insertAdjacentHTML("afterbegin", TRI[k]);
    });
  }

  // ======================================================================
  //  v21 touch HUD: right corner = deaths + hint + MENU, left corner = level info
  // ======================================================================
  if (touch) {
    body.classList.add("thud");
    // pause button becomes a "menu" button (hamburger)
    const pb = $("btnPause");
    if (pb) {
      pb.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 6.5h16M4 12h16M4 17.5h16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
      pb.setAttribute("aria-label", "Menu");
      pb.title = "Menu";
    }
    // pause menu gets Sound + Fullscreen (Restart, Settings, Main menu are already there)
    const col = d.querySelector("#pause .menu-btns");
    const sndBtn = $("btnSound");
    if (col) {
      const mk = (id) => { const b = d.createElement("button"); b.className = "btn"; b.id = id; b.type = "button"; return b; };
      const bs = mk("btnPSound");
      const bf = mk("btnPFull");
      const upd = () => {
        const muted = sndBtn && sndBtn.classList.contains("muted");
        const offIcon = sndBtn && sndBtn.querySelector(".off");
        const isMuted = muted || (offIcon && getComputedStyle(offIcon).display !== "none");
        bs.textContent = isMuted ? T("Sound: OFF", "आवाज़: बंद") : T("Sound: ON", "आवाज़: चालू");
        bf.textContent = fsEl() ? T("Exit full screen", "फ़ुल स्क्रीन बंद") : T("Full screen", "फ़ुल स्क्रीन");
      };
      bs.addEventListener("click", () => { if (sndBtn) sndBtn.click(); setTimeout(upd, 30); });
      bf.addEventListener("click", () => { toggleFs(); setTimeout(upd, 300); });
      const ref = $("btnPSettings");
      col.insertBefore(bs, ref); if (showFsUi) col.insertBefore(bf, ref);
      const po = $("pause");
      if (po) new MutationObserver(upd).observe(po, { attributes: true, attributeFilter: ["class"] });
      d.addEventListener("fullscreenchange", upd); d.addEventListener("webkitfullscreenchange", upd);
      upd();
    }
  }

  // Jump = one tap, full jump, never "stuck": every press always counts
  const jb = d.querySelector('#touch .t-btn[data-k="jump"]');
  let jHeld = false, jLast = 0, jQ = false;
  const jDown = () => {
    const g = G(), u = g && g.ut;
    jHeld = true; jLast = performance.now();
    const p = g && g.tt && g.tt.p; jQ = !!(p && !p.grounded);
    if (u && g.tt && g.tt.mode === "play") u.jumpPressed = true;
  };
  const jUp = () => { jHeld = false; jQ = false; };
  if (jb && touch) {
    jb.addEventListener("pointerdown", jDown, true);
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((ev) => jb.addEventListener(ev, jUp, true));
    // keep the jump pressed even if the finger slides a bit off the triangle
    jb.addEventListener("pointerdown", (e) => { try { jb.setPointerCapture(e.pointerId); } catch (_) {} });
    jb.addEventListener("pointerleave", (e) => { if (jHeld) e.stopImmediatePropagation(); }, true);
    (function autoHop() {
      requestAnimationFrame(autoHop);
      if (!jHeld) return;
      const g = G(), u = g && g.ut, tt = g && g.tt, p = tt && tt.p;
      if (!u || !p || tt.mode !== "play") return;
      u.jump = true;
      // pressed in the air and still held -> jump the moment Veer lands (no lost / late jumps)
      if (jQ && p.grounded && performance.now() - jLast > 30) { u.jumpPressed = true; jQ = false; }
    })();
  }

  // door / level messages (e.g. "Sealed! Tap the light bulb...") -> readable line in the top-left corner
  let msgEl = null, msgT = 0, lastMsg = "", lastMsgAt = 0;
  window.LOA_POP = function (text, color) {
    if (!touch || !pv) return;
    const s = String(text == null ? "" : text).replace(/<[^>]*>/g, "").trim();
    if (s.length < 8 || !/[a-zA-Z\u0900-\u097F]{3}/.test(s)) return;
    const now = performance.now();
    if (s === lastMsg && now - lastMsgAt < 1500) return;
    lastMsg = s; lastMsgAt = now;
    if (!msgEl) { msgEl = d.createElement("div"); msgEl.id = "loaMsg"; msgEl.setAttribute("role", "status"); uiEl.appendChild(msgEl); }
    msgEl.textContent = s;
    msgEl.style.color = /^#|^rgb/.test(color || "") ? color : "#ffe7a3";
    placeMsg();
    msgEl.classList.add("show");
    clearTimeout(msgT);
    msgT = setTimeout(() => msgEl.classList.remove("show"), Math.min(7000, 2600 + s.length * 45));
  };
  function placeMsg() {
    if (!msgEl) return;
    const bn = $("banner"), hl = d.querySelector("#hud .hud-left");
    let top = 0;
    for (const el of [hl, bn && bn.classList.contains("dock") ? bn : null]) {
      if (!el) continue; const r = el.getBoundingClientRect(); if (r.height) top = Math.max(top, r.bottom);
    }
    msgEl.style.top = (top + 4) + "px";
  }

  // v25 controls: the arrows ALWAYS work. Only while a "tap Veer / door / star" seal is active and the finger
  // lands on that target: a quick tap (< 0.2 s) counts as a tap in the room, holding it presses the arrow.
  let tapTgt = null, fwd = null, replay = false;
  const tcEl = $("touch");
  const inBox = (b, x, y) => b && x >= b.l && x <= b.r && y >= b.t && y <= b.b;
  const roomTap = (x, y, id) => { try { cv.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: id, pointerType: "touch", isPrimary: true })); } catch (e) {} };
  if (tcEl && touch) {
    tcEl.addEventListener("pointerdown", (e) => {
      if (replay || !pv || !tapTgt || !inBox(tapTgt.box, e.clientX, e.clientY)) return;
      e.stopImmediatePropagation(); e.preventDefault();
      if (tapTgt.pk === "holdVeer") { roomTap(e.clientX, e.clientY, e.pointerId); return; }
      const f = { id: e.pointerId, x: e.clientX, y: e.clientY, el: e.target };
      f.timer = setTimeout(() => {
        if (fwd !== f) return; fwd = null;
        replay = true;
        try { f.el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, clientX: f.x, clientY: f.y, pointerId: f.id, pointerType: "touch", isPrimary: true })); } catch (err) {}
        replay = false;
      }, 200);
      fwd = f;
    }, true);
    const up = (e) => { if (fwd && fwd.id === e.pointerId) { clearTimeout(fwd.timer); const f = fwd; fwd = null; roomTap(f.x, f.y, f.id); } };
    window.addEventListener("pointerup", up, true);
    window.addEventListener("pointercancel", (e) => { if (fwd && fwd.id === e.pointerId) { clearTimeout(fwd.timer); fwd = null; } }, true);
  }

  // HUD / level text fade out when Veer or the door is behind them (so nothing of the room is lost)
  (function hudFade() {
    requestAnimationFrame(hudFade);
    if (!pv || !view) return;
    camStep(); tapTgt = null;
    const g = G(), tt = g && g.tt;
    if (!tt || tt.mode !== "play" || !tt.p) return;
    const flip = tt.lv && tt.lv.flipView;
    const box = (o) => { const yy = flip ? 720 - o.y - o.h : o.y; return { l: view.x + o.x * view.z, t: view.y + yy * view.z, r: view.x + (o.x + o.w) * view.z, b: view.y + (yy + o.h) * view.z }; };
    const bs = [box(tt.p)]; if (tt.door) bs.push(box(tt.door));
    const now = performance.now();
    if (!hudFade.els || hudFade.n !== tt.lv || rectsDirty || now - hudFade.at > 400) {
      hudFade.n = tt.lv; rectsDirty = false; hudFade.at = now;
      hudFade.els = [...d.querySelectorAll("#hud .icon-btn, #hud .deaths, #hud .hud-left, #banner, #loaMsg, #hud, #hud .hud-right")].map((el) => [el, el.getBoundingClientRect(), el.id === "hud" || el.classList.contains("hud-right")]);
    }
    // seal puzzles that need a tap in the room: HUD above the target lets the tap through
    const pz = tt.pz, pk = pz && !pz.done ? pz.k : "";
    const st = pk === "star" && pz.star ? box({ x: pz.star.x - 30, y: pz.star.y - 30, w: 60, h: 60 })
      : (pk === "tapVeer" || pk === "holdVeer") ? box({ x: tt.p.x - 16, y: tt.p.y - 16, w: tt.p.w + 32, h: tt.p.h + 32 })
      : (pk === "tapDoor" && tt.door) ? box({ x: tt.door.x - 12, y: tt.door.y - 12, w: tt.door.w + 24, h: tt.door.h + 24 }) : null;
    // arrows fade when Veer / the door is behind them; tap seals move the touch line down to the floor
    if (!hudFade.arr || hudFade.arrAt !== hudFade.at) {
      hudFade.arrAt = hudFade.at;
      hudFade.arr = [...d.querySelectorAll("#touch .t-btn")].map((b) => { const t = b.querySelector("svg.tri") || b; const r = t.getBoundingClientRect(); return [b, { l: r.left - 6, t: r.top - 6, r: r.right + 6, b: r.bottom + 6 }]; });
    }
    for (const [b, r] of hudFade.arr) {
      if (!r || r.r - r.l < 8) continue;
      const hit = bs.some((q) => q.l < r.r && q.r > r.l && q.t < r.b && q.b > r.t);
      if (hit !== b.classList.contains("afade")) b.classList.toggle("afade", hit);
    }
    // tap seals: remember the target (screen box) so a quick tap on an arrow right over it goes to the room
    tapTgt = st ? { box: st, pk } : null;
    for (const [el, r, box0] of hudFade.els) {
      if (!r.width) continue;
      const ov = (q) => q.l < r.right + 4 && q.r > r.left - 4 && q.t < r.bottom + 4 && q.b > r.top - 4;
      const hit = !box0 && (bs.some(ov) || (st && ov(st)));
      if (hit !== el.classList.contains("hthru")) el.classList.toggle("hthru", hit);
      const pass = !!(st && ov(st));
      if (pass !== el.classList.contains("hpass")) el.classList.toggle("hpass", pass);
    }
  })();

  // v23 SMOOTH: 120/144 Hz phones draw every 2nd refresh in "Fast" graphics (steady ~60 FPS, half the work).
  // Game speed stays the same (physics runs on a fixed step).
  if (touch) {
    const ts = []; let lastT = 0, hz = 60;
    const applyCap = () => { window.LOA_FCAP = window.LOA_LITE && hz > 100 ? 1000 / 60 - 2.5 : 0; };
    const probe = (t) => {
      if (lastT) ts.push(t - lastT);
      lastT = t;
      if (ts.length < 40) return requestAnimationFrame(probe);
      ts.sort((a, b) => a - b);
      const med = ts[ts.length >> 1];
      hz = med > 0 ? 1000 / med : 60;
      applyCap();
    };
    setTimeout(() => requestAnimationFrame(probe), 1200);
    const gb = $("setGfx"); if (gb) gb.addEventListener("click", () => setTimeout(applyCap, 0));
  }

  labels(); fabState(); relayout();
})();
