/* Level Once Again - ads layer (v27)
 * One file for every platform. The platform is chosen in ads.config.js:
 *   window.LOA_AD_CONFIG = { platform: "crazygames" | "poki" | "gamedistribution" | "adsense" | "test" | "none", ... }
 *
 * Rules
 *  - Hint (bulb): rewarded video. Watch the ad -> full solution for that room.
 *      * The first 3 easy rooms are free (tutorial).
 *      * Once unlocked, the hint for that room stays free for this session (restart / die is fine).
 *      * If no ad is available (no fill / ad blocker / SDK error) the hint is given for free.
 *      * If the player closes the ad early 2 times in the same room, the 3rd try is free.
 *  - Interstitial: after every 6 cleared levels OR every 15 deaths (whichever comes first).
 *      * Only at a calm moment: the start of a room, or right after a respawn.
 *      * Never inside a boss / mini-boss room (it waits for the next normal room).
 *      * At least 60 seconds between any two ads.
 *  - The game is frozen and muted while an ad (or the "watch ad?" box) is on screen.
 */
(() => {
  "use strict";
  const CFG = Object.assign({ platform: "none", levelsPerAd: 6, deathsPerAd: 15, minGapSec: 60 }, window.LOA_AD_CONFIG || {});
  const P = CFG.platform;
  const api = () => window.LOA_API;
  const hi = () => document.body.classList.contains("lang-hi");
  const T = (en, h) => (hi() ? h : en);
  const now = () => performance.now();

  // ---------------------------------------------------------------- state
  const S = {
    levels: 0, deaths: 0, pending: false, busy: false,
    lastAd: -1e9, deathAt: -1e9,
    unlocked: new Set(), fails: {},
    ready: P === "none" || P === "test",
  };

  const isBoss = (lv) => !!lv && (!!lv.boss || /BOSS/.test(lv.diff || ""));
  const isFree = (lv) => P === "none" || !lv || lv.diff === "EASY" || S.unlocked.has(lv.id) || (S.fails[lv.id] || 0) >= 2;

  // ---------------------------------------------------------------- freeze / mute
  let frozen = false;
  function freeze() {
    if (frozen) return; frozen = true;
    const a = api(); if (!a) return;
    const s = a.s();
    if (s.mode === "play") s.mode = "ad";
    const ctx = a.ctx(); if (ctx && ctx.state === "running") ctx.suspend().catch(() => {});
    document.body.classList.add("loa-ad");
    gameplay(false);
  }
  function unfreeze() {
    if (!frozen) return; frozen = false;
    const a = api(); if (!a) return;
    const s = a.s();
    window.dispatchEvent(new Event("blur")); // clears held keys / touch buttons (game ignores it while mode = "ad")
    if (s.mode === "ad") s.mode = "play";
    a.N();                                   // resume audio
    document.body.classList.remove("loa-ad");
  }

  // Keyboard is blocked while an ad is on screen (the "watch ad?" box handles its own keys)
  window.addEventListener("keydown", (e) => {
    if (!frozen) return;
    const ask = document.getElementById("loaAsk");
    if (ask && ask.classList.contains("show")) return;
    e.stopImmediatePropagation(); e.preventDefault();
  }, true);

  // ---------------------------------------------------------------- UI (ask box, fake ad, toast)
  const css = `
  #loaAsk,#loaFake{position:fixed;inset:0;z-index:9990;display:none;place-items:center;background:rgba(8,6,16,.72);font-family:Fredoka,system-ui,sans-serif}
  #loaAsk.show,#loaFake.show{display:grid}
  #loaAsk .c{max-width:min(92vw,420px);background:#1d1830;border:1px solid #3b3363;border-radius:18px;padding:22px 22px 18px;color:#efeaff;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.5)}
  #loaAsk h3{margin:0 0 8px;font-size:22px;color:#ffd166}
  #loaAsk p{margin:0 0 16px;font-size:16px;line-height:1.4;color:#cfc8ea}
  #loaAsk .r{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
  #loaAsk button{font:600 17px Fredoka,system-ui,sans-serif;border-radius:12px;padding:11px 18px;cursor:pointer;border:1px solid #3b3363;background:#2a2346;color:#efeaff;min-width:120px}
  #loaAsk button.go{background:#5eead4;border-color:#5eead4;color:#0d2a26}
  #loaAsk button:focus-visible{outline:3px solid #ffd166;outline-offset:2px}
  #loaFake .c{color:#fff;font:600 20px Fredoka,system-ui,sans-serif;text-align:center}
  #loaFake .c small{display:block;opacity:.7;font-size:14px;margin-top:6px}
  #btnHint .loa-adtag{position:absolute;right:-5px;bottom:-5px;font:700 9px/1 system-ui,sans-serif;letter-spacing:.3px;padding:3px 4px;border-radius:5px;background:#ffd166;color:#241a00;pointer-events:none;display:none}
  #btnHint.loa-needad .loa-adtag{display:block}
  #loaToast{position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:9991;background:#1d1830;color:#efeaff;border:1px solid #3b3363;border-radius:12px;padding:10px 16px;font:500 16px Fredoka,system-ui,sans-serif;opacity:0;transition:opacity .2s;pointer-events:none}
  #loaToast.show{opacity:1}`;
  function ui() {
    if (document.getElementById("loaAsk")) return;
    const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    const ask = document.createElement("div"); ask.id = "loaAsk"; ask.setAttribute("role", "dialog"); ask.setAttribute("aria-modal", "true");
    ask.innerHTML = '<div class="c"><h3></h3><p></p><div class="r"><button class="no" type="button"></button><button class="go" type="button"></button></div></div>';
    document.body.appendChild(ask);
    const fake = document.createElement("div"); fake.id = "loaFake"; fake.innerHTML = '<div class="c"></div>'; document.body.appendChild(fake);
    const toast = document.createElement("div"); toast.id = "loaToast"; document.body.appendChild(toast);
    const hb = document.getElementById("btnHint");
    if (hb && P !== "none") { const t = document.createElement("i"); t.className = "loa-adtag"; t.textContent = "AD"; hb.appendChild(t); }
  }
  let toastT = 0;
  function toast(msg) {
    const t = document.getElementById("loaToast"); if (!t) return;
    t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600);
  }
  // Ask "watch an ad for the hint?" -> resolves true (watch) / false (cancel)
  function askBox() {
    return new Promise((res) => {
      const box = document.getElementById("loaAsk");
      box.querySelector("h3").textContent = T("Need the solution?", "हल चाहिए?");
      box.querySelector("p").textContent = T("Watch a short video ad to see the full solution for this room.",
        "इस कमरे का पूरा हल देखने के लिए एक छोटा वीडियो विज्ञापन देखो।");
      const go = box.querySelector(".go"), no = box.querySelector(".no");
      go.textContent = T("▶ Watch ad", "▶ विज्ञापन देखो"); no.textContent = T("Not now", "अभी नहीं");
      const done = (v) => { box.classList.remove("show"); document.removeEventListener("keydown", key, true); res(v); };
      const key = (e) => {
        e.stopImmediatePropagation(); e.preventDefault();
        if (e.code === "Escape" || e.code === "KeyH") done(false);
        else if (e.code === "Enter" || e.code === "Space") done(document.activeElement !== no);
        else if (/Arrow/.test(e.code)) (document.activeElement === go ? no : go).focus();
      };
      go.onclick = (e) => { e.stopPropagation(); done(true); };
      no.onclick = (e) => { e.stopPropagation(); done(false); };
      box.onpointerdown = (e) => e.stopPropagation();
      box.onclick = (e) => { if (e.target === box) done(false); };
      document.addEventListener("keydown", key, true);
      box.classList.add("show"); setTimeout(() => go.focus(), 30);
    });
  }
  // "test" platform: fake 3-second ad, so you can check the flow on your own PC
  function fakeAd(kind) {
    return new Promise((res) => {
      const f = document.getElementById("loaFake"), c = f.querySelector(".c");
      let n = 3; const draw = () => { c.innerHTML = `TEST ${kind.toUpperCase()} AD · ${n}<small>(ads.config.js: platform "test")</small>`; };
      draw(); f.classList.add("show");
      const iv = setInterval(() => { n--; if (n <= 0) { clearInterval(iv); f.classList.remove("show"); res(kind === "rewarded" ? "reward" : "done"); } else draw(); }, 1000);
    });
  }

  // ---------------------------------------------------------------- platform adapters
  const loadScript = (src, attrs = {}) => new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = src; s.async = true;
    for (const k in attrs) s.setAttribute(k, attrs[k]);
    s.onload = () => res(); s.onerror = () => rej(new Error("load " + src)); document.head.appendChild(s);
  });
  const withTimeout = (p, ms, v) => Promise.race([p, new Promise((r) => setTimeout(() => r(v), ms))]);

  const A = { init: async () => {}, inter: async () => {}, rewarded: async () => "noad", start() {}, stop() {} };

  if (P === "test") {
    A.inter = () => fakeAd("interstitial");
    A.rewarded = () => fakeAd("rewarded");
  }

  if (P === "crazygames") {
    const sdk = () => window.CrazyGames && window.CrazyGames.SDK;
    A.init = async () => {
      await loadScript("data:text/javascript,void(0)");
      await sdk().init();
      try { sdk().game.loadingStop(); } catch (e) {}
    };
    const req = (type) => new Promise((res) => {
      let started = false;
      try {
        sdk().ad.requestAd(type, {
          adStarted: () => { started = true; },
          adFinished: () => res(type === "rewarded" ? "reward" : "done"),
          adError: () => res(started ? "skip" : "noad"),
        });
      } catch (e) { res("noad"); }
    });
    A.inter = () => req("midgame");
    A.rewarded = () => req("rewarded");
    A.start = () => { try { sdk().game.gameplayStart(); } catch (e) {} };
    A.stop = () => { try { sdk().game.gameplayStop(); } catch (e) {} };
  }

  if (P === "poki") {
    const sdk = () => window.PokiSDK;
    A.init = async () => {
      await loadScript("https://game-cdn.poki.com/scripts/v2/poki-sdk.js");
      try { await sdk().init(); } catch (e) { /* ad blocker: the game still works */ }
      try { sdk().gameLoadingFinished(); } catch (e) {}
    };
    A.inter = async () => { try { await sdk().commercialBreak(); } catch (e) {} return "done"; };
    A.rewarded = async () => { try { return (await sdk().rewardedBreak()) ? "reward" : "skip"; } catch (e) { return "noad"; } };
    A.start = () => { try { sdk().gameplayStart(); } catch (e) {} };
    A.stop = () => { try { sdk().gameplayStop(); } catch (e) {} };
  }

  if (P === "gamedistribution") {
    let watched = false, started = false;
    // GD_OPTIONS is already set in index.html <head> with a bridge to window.LOA_GD_EVENT.
    // We define the event handler here — ads.js loads after the SDK script tag is inserted,
    // so events that fire before ads.js loads are safely ignored (the bridge checks for existence).
    window.LOA_GD_EVENT = (ev) => {
      if (ev.name === "SDK_READY") { S.ready = true; }
      if (ev.name === "SDK_REWARDED_WATCH_COMPLETE") watched = true;
      if (ev.name === "SDK_GAME_PAUSE") { started = true; freeze(); }
      if (ev.name === "SDK_GAME_START") { unfreeze(); }
      if (ev.name === "SDK_GDPR_TRACKING") { /* user opted out of tracking — no action needed, GD SDK handles internally */ }
      if (ev.name === "SDK_GDPR_TARGETING") { /* user opted out of personalized ads — no action needed */ }
      if (ev.name === "SDK_GDPR_THIRD_PARTY") { /* user opted out of third-party services — no action needed */ }
      if (ev.name === "SDK_ERROR") { console.warn("[LOA ads] GD SDK error:", ev); }
    };
    const sdk = () => window.gdsdk;
    A.init = async () => {
      if (!CFG.gdGameId || /YOUR/.test(CFG.gdGameId)) console.warn("[LOA ads] gdGameId missing in ads.config.js");
      // SDK script is already loaded from <head>; wait for window.gdsdk to be available
      const start = performance.now();
      while (!window.gdsdk && performance.now() - start < 10000) { await new Promise(r => setTimeout(r, 100)); }
      if (window.gdsdk) S.ready = true;
      else console.warn("[LOA ads] GD SDK did not initialize (window.gdsdk undefined)");
      try { sdk().preloadAd && sdk().preloadAd("rewarded").catch(() => {}); } catch (e) {}
    };
    A.inter = async () => {
      if (typeof window.gdsdk === "undefined" || !window.gdsdk.showAd) return "done";
      try { await sdk().showAd(); } catch (e) {}
      return "done";
    };
    A.rewarded = async () => {
      if (typeof window.gdsdk === "undefined" || !window.gdsdk.showAd) return "noad";
      watched = false; started = false;
      try { await sdk().showAd("rewarded"); } catch (e) { return "noad"; }
      try { sdk().preloadAd && sdk().preloadAd("rewarded").catch(() => {}); } catch (e) {}
      return watched ? "reward" : started ? "skip" : "noad";
    };
  }

  if (P === "adsense") {
    // Google H5 Games Ads (Ad Placement API). Needs an approved AdSense account with H5 games ads turned on.
    window.adsbygoogle = window.adsbygoogle || [];
    const adBreak = (o) => window.adsbygoogle.push(o);
    const adConfig = (o) => window.adsbygoogle.push(o);
    A.init = async () => {
      if (!CFG.adsenseClient || /X{4}/.test(CFG.adsenseClient)) throw new Error("adsenseClient missing in ads.config.js (hints stay free)");
      await (window.LOA_CONSENT || Promise.resolve("all"));
      if (window.LOA_CONSENT_VALUE === "necessary") window.adsbygoogle.requestNonPersonalizedAds = 1;
      const attrs = { "data-ad-client": CFG.adsenseClient, crossorigin: "anonymous" };
      if (CFG.adsenseTest) attrs["data-adbreak-test"] = "on";
      if (CFG.adFrequencyHint) attrs["data-ad-frequency-hint"] = CFG.adFrequencyHint;
      await loadScript("https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(CFG.adsenseClient), attrs);
      adConfig({ preloadAdBreaks: "on", sound: "on" });
    };
    A.inter = () => withTimeout(new Promise((res) => {
      adBreak({ type: "next", name: "level_break", beforeAd: freeze, adBreakDone: () => res("done") });
    }), 90000, "done");
    // AdSense decides first if a rewarded ad exists (beforeReward); then we ask the player.
    A.rewardedFlow = () => new Promise((res) => {
      let settled = false, offered = false;
      const fin = (v) => { if (!settled) { settled = true; res(v); } };
      adBreak({
        type: "reward", name: "hint",
        beforeAd: () => {},
        beforeReward: async (showAdFn) => { offered = true; (await askBox()) ? showAdFn() : fin("cancel"); },
        adDismissed: () => fin("skip"),
        adViewed: () => fin("reward"),
        adBreakDone: () => fin(offered ? "skip" : "noad"),
      });
      setTimeout(() => { if (!offered) fin("noad"); }, 6000);
    });
  }

  // ---------------------------------------------------------------- gameplayStart / Stop (CrazyGames, Poki)
  let playing = false;
  function gameplay(on) {
    if (on === playing) return; playing = on;
    try { on ? A.start() : A.stop(); } catch (e) {}
  }
  setInterval(() => {
    const a = api(); if (!a || frozen) return;
    const s = a.s();
    gameplay(s.mode === "play" && !document.hidden);
  }, 400);

  // ---------------------------------------------------------------- rewarded hint
  let hintBusy = false;
  async function askHint(lv) {
    if (hintBusy || S.busy) return; hintBusy = true;
    freeze();
    let r;
    try {
      if (!S.ready) r = "noad";
      else if (A.rewardedFlow) r = await A.rewardedFlow();
      else r = (await askBox()) ? await withTimeout(A.rewarded(), 120000, "noad") : "cancel";
    } catch (e) { r = "noad"; }
    if (r === "reward" || r === "skip" || r === "done") S.lastAd = now();
    if (r === "reward" || r === "noad") S.unlocked.add(lv.id);
    else if (r === "skip") S.fails[lv.id] = (S.fails[lv.id] || 0) + 1;
    unfreeze();
    hintBusy = false;
    if (S.unlocked.has(lv.id)) { window.LOA_ADS.pass = true; api().hint(); }
    else if (r === "skip") toast((S.fails[lv.id] || 0) >= 2
      ? T("Ad closed early. Tap the bulb again - this time it's free.", "विज्ञापन जल्दी बंद हो गया। बल्ब फिर दबाओ - इस बार मुफ़्त।")
      : T("Ad closed early - no hint this time.", "विज्ञापन जल्दी बंद हो गया - इस बार हल नहीं।"));
    refreshTag();
  }

  // ---------------------------------------------------------------- interstitial scheduling
  function safeMoment() {
    const a = api(); if (!a) return false;
    const s = a.s();
    if (s.mode !== "play" || s.dead || s.exiting || hintBusy) return false;
    if (isBoss(a.cur())) return false;
    if (document.getElementById("hintBox") && document.getElementById("hintBox").classList.contains("show")) return false;
    const sinceDeath = now() - S.deathAt;
    return s.levelT < 1.0 || (sinceDeath > 950 && sinceDeath < 2600);
  }
  async function showInter() {
    S.busy = true; freeze();
    try { if (S.ready) await withTimeout(A.inter(), 90000, "done"); } catch (e) {}
    S.levels = 0; S.deaths = 0; S.pending = false; S.lastAd = now();
    unfreeze(); S.busy = false;
  }
  const GD = P === "gamedistribution";
  // GameDistribution rule: ads only right after a user input (click / tap / key), never on a timer.
  if (!GD) setInterval(() => {
    if (!S.pending || S.busy || frozen) return;
    if (now() - S.lastAd < CFG.minGapSec * 1000) return;
    if (safeMoment()) showInter();
  }, 200);
  if (GD) {
    const onInput = () => {
      if (!S.pending || S.busy || frozen || hintBusy) return;
      if (now() - S.lastAd < CFG.minGapSec * 1000) return;
      if (safeMoment()) showInter();
    };
    window.addEventListener("keydown", onInput, true);
    window.addEventListener("pointerup", onInput, true);
    window.addEventListener("touchend", onInput, true);

    // Pre-roll on the first Play press + mid-roll on menu buttons (outside gameplay).
    let preDone = false, bypass = false;
    const MID = ["btnAgain", "btnMenu", "btnEndMenu", "btnLevels"];
    document.addEventListener("click", (e) => {
      if (bypass) return;
      const b = e.target && e.target.closest && e.target.closest("button"); if (!b) return;
      const pre = b.id === "btnPlay" && !preDone;
      const mid = MID.includes(b.id) && preDone && now() - S.lastAd >= CFG.minGapSec * 1000;
      if (!pre && !mid) return;
      if (b.id === "btnPlay") preDone = true;
      if (S.busy || hintBusy) return;
      e.stopImmediatePropagation(); e.preventDefault();
      S.busy = true; freeze();
      // Wait for SDK readiness, then show ad (ensures pre-roll works even if SDK loads slowly)
      const showAd = async () => {
        const start = performance.now();
        while (!S.ready && performance.now() - start < 8000) { await new Promise(r => setTimeout(r, 100)); }
        try { if (S.ready) await withTimeout(A.inter(), 60000, "done"); } catch (e) {}
        S.lastAd = now(); S.busy = false; unfreeze();
        bypass = true; try { b.click(); } finally { bypass = false; }
      };
      showAd();
    }, true);
  }

  // ---------------------------------------------------------------- AD tag on the bulb
  function refreshTag() {
    const a = api(), hb = document.getElementById("btnHint"); if (!a || !hb) return;
    const s = a.s();
    hb.classList.toggle("loa-needad", s.mode === "play" && !s.hintShown && !isFree(a.cur()));
  }
  setInterval(refreshTag, 500);

  // ---------------------------------------------------------------- hooks called by game.min.js
  window.LOA_ADS = {
    pass: false,
    platform: P,
    canHint(lv) { if (this.pass) { this.pass = false; return true; } return isFree(lv); },
    askHint,
    onDeath() {
      S.deaths++; S.deathAt = now();
      if (S.deaths >= CFG.deathsPerAd) S.pending = true;
    },
    onLevelDone() {
      S.levels++;
      if (S.levels >= CFG.levelsPerAd) S.pending = true;
    },
    _state: S,
  };

  // ---------------------------------------------------------------- boot
  const boot = () => {
    ui();
    A.init().catch((e) => { console.warn("[LOA ads] SDK not loaded:", e && e.message); });
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();
