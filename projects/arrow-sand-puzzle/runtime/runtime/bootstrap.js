"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // h5-portals/src/Ads.ts
  var Ads = class {
    constructor(platform, invoke, changed, waitMs = 6e4, adMs = 18e4, completionGraceMs = 1500) {
      this.platform = platform;
      this.invoke = invoke;
      this.changed = changed;
      this.waitMs = waitMs;
      this.adMs = adMs;
      this.completionGraceMs = completionGraceMs;
      __publicField(this, "state", "loading");
      __publicField(this, "pending");
      __publicField(this, "showing", false);
      __publicField(this, "quarantined", false);
      __publicField(this, "lastReward", -Infinity);
      __publicField(this, "resumeTimer");
    }
    get blocked() {
      return !!this.pending || this.showing;
    }
    sync() {
      this.changed(this.blocked);
    }
    finish(r, reason) {
      if (this.pending !== r) return;
      clearTimeout(r.timer);
      clearTimeout(r.closeTimer);
      this.pending = void 0;
      const completed = r.kind === "rewarded" && r.started && r.watched && !r.failed && reason === "complete";
      if (completed) this.lastReward = Date.now();
      console.info("PORTAL_AD_RESULT", r.kind, completed, reason);
      this.sync();
      r.resolve({ completed, reason });
    }
    timeout(r) {
      if (this.pending !== r) return;
      this.quarantined = true;
      this.state = "timed-out";
      this.stopShowing();
      this.finish(r, "timeout");
    }
    stopShowing() {
      clearTimeout(this.resumeTimer);
      this.showing = false;
    }
    event(name) {
      console.info("PORTAL_AD_EVENT", name);
      const r = this.pending;
      if (name === "SDK_READY") {
        if (!this.quarantined) this.state = "ready";
        return;
      }
      if (name === "SDK_GAME_PAUSE") {
        if (this.quarantined) return;
        this.showing = true;
        clearTimeout(this.resumeTimer);
        this.resumeTimer = setTimeout(() => {
          this.stopShowing();
          this.quarantined = true;
          if (this.pending) this.timeout(this.pending);
          else this.sync();
        }, this.adMs);
        if (r) {
          r.started = true;
          r.resumed = false;
          clearTimeout(r.closeTimer);
          clearTimeout(r.timer);
          r.timer = setTimeout(() => this.timeout(r), this.adMs);
        }
        this.sync();
        return;
      }
      if (name === (this.platform === "gamedistribution" ? "SDK_REWARDED_WATCH_COMPLETE" : "COMPLETE")) {
        if (r && r.kind === "rewarded" && !r.failed && (r.started || this.platform === "gamedistribution")) {
          r.started = true;
          r.watched = true;
          if (r.resumed || this.platform === "gamedistribution") this.finish(r, "complete");
        }
        return;
      }
      if (name === "SDK_GAME_START") {
        this.stopShowing();
        if (r) {
          r.resumed = true;
          if (r.watched && !r.failed) this.finish(r, "complete");
          else if (r.failed || r.kind === "interstitial" || this.platform !== "gamedistribution") this.finish(r, "closed");
          else if (r.started && !r.closeTimer) {
            r.closeTimer = setTimeout(() => {
              if (this.pending !== r) return;
              this.quarantined = true;
              this.finish(r, "closed");
            }, this.completionGraceMs);
          }
        }
        this.sync();
        return;
      }
      if (name === "SKIPPED" || name === "USER_CLOSE") {
        if (r) {
          r.failed = true;
          r.watched = false;
        }
        return;
      }
      if (["SDK_BLOCKED", "SDK_ERROR", "SCRIPT_ERROR"].includes(name)) this.state = "unavailable";
      if (["SDK_BLOCKED", "SDK_ERROR", "SCRIPT_ERROR", "AD_ERROR", "AD_CANCELED", "AD_SDK_ERROR", "AD_SAFETY_TIMER", "SKIPPED", "USER_CLOSE"].includes(name)) {
        if (r?.started) this.quarantined = true;
        this.stopShowing();
        if (r) {
          r.watched = false;
          this.finish(r, "unavailable");
        }
        this.sync();
      }
    }
    request(kind) {
      if (this.blocked) return Promise.resolve({ completed: false, reason: "busy" });
      if (this.quarantined || this.state !== "ready") return Promise.resolve({ completed: false, reason: "unavailable" });
      if (kind === "interstitial" && Date.now() - this.lastReward < 3e4) return Promise.resolve({ completed: false, reason: "recent-reward" });
      return new Promise((resolve) => {
        const r = { kind, resolve, started: false, resumed: false, watched: false, failed: false, timer: setTimeout(() => this.timeout(r), this.waitMs) };
        this.pending = r;
        this.sync();
        try {
          const result = this.invoke(kind);
          Promise.resolve(result).catch(() => {
            if (this.pending === r) {
              this.quarantined = true;
              this.stopShowing();
              this.finish(r, "error");
            }
          });
        } catch {
          this.quarantined = true;
          this.stopShowing();
          this.finish(r, "error");
        }
      });
    }
  };
  function loadAds(platform, gameId, onBlocked) {
    const host = window;
    const ads2 = new Ads(platform, (kind) => {
      if (platform === "gamedistribution") {
        if (!host.gdsdk) throw Error("SDK unavailable");
        return kind === "rewarded" ? host.gdsdk.showAd("rewarded") : host.gdsdk.showAd();
      }
      if (!host.sdk) throw Error("SDK unavailable");
      return host.sdk.showBanner();
    }, onBlocked);
    const options = { gameId, onEvent: (event) => ads2.event(event.name) };
    if (platform === "gamedistribution") host.GD_OPTIONS = options;
    else host.SDK_OPTIONS = options;
    const script = document.createElement("script");
    script.async = true;
    script.src = platform === "gamedistribution" ? "data:text/javascript,void(0)" : "data:text/javascript,void(0)";
    script.onerror = () => ads2.event("SCRIPT_ERROR");
    document.head.append(script);
    return ads2;
  }

  // h5-portals/src/Environment.ts
  var entryScript = document.currentScript;
  var baseUrl = new URL("../", entryScript?.src || new URL("runtime/bootstrap.js", document.baseURI).href);
  var assetUrl = (path) => new URL(path.replace(/^\//, ""), baseUrl).href;
  var memory = /* @__PURE__ */ new Map();
  var persistent = true;
  try {
    localStorage.setItem("arrow-sand-probe", "1");
    localStorage.removeItem("arrow-sand-probe");
  } catch {
    persistent = false;
  }
  var storage = {
    getItem(key) {
      if (persistent) {
        try {
          return localStorage.getItem(key);
        } catch {
          persistent = false;
        }
      }
      return memory.get(key) ?? null;
    },
    setItem(key, value) {
      memory.set(key, value);
      if (persistent) {
        try {
          localStorage.setItem(key, value);
        } catch {
          persistent = false;
        }
      }
    },
    removeItem(key) {
      memory.delete(key);
      if (persistent) {
        try {
          localStorage.removeItem(key);
        } catch {
          persistent = false;
        }
      }
    }
  };
  var hasPersistentStorage = () => persistent;

  // node_modules/fflate/esm/browser.js
  var u8 = Uint8Array;
  var u16 = Uint16Array;
  var i32 = Int32Array;
  var fleb = new u8([
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    1,
    1,
    2,
    2,
    2,
    2,
    3,
    3,
    3,
    3,
    4,
    4,
    4,
    4,
    5,
    5,
    5,
    5,
    0,
    /* unused */
    0,
    0,
    /* impossible */
    0
  ]);
  var fdeb = new u8([
    0,
    0,
    0,
    0,
    1,
    1,
    2,
    2,
    3,
    3,
    4,
    4,
    5,
    5,
    6,
    6,
    7,
    7,
    8,
    8,
    9,
    9,
    10,
    10,
    11,
    11,
    12,
    12,
    13,
    13,
    /* unused */
    0,
    0
  ]);
  var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
  var freb = function(eb, start) {
    var b = new u16(31);
    for (var i = 0; i < 31; ++i) {
      b[i] = start += 1 << eb[i - 1];
    }
    var r = new i32(b[30]);
    for (var i = 1; i < 30; ++i) {
      for (var j = b[i]; j < b[i + 1]; ++j) {
        r[j] = j - b[i] << 5 | i;
      }
    }
    return { b, r };
  };
  var _a = freb(fleb, 2);
  var fl = _a.b;
  var revfl = _a.r;
  fl[28] = 258, revfl[258] = 28;
  var _b = freb(fdeb, 0);
  var fd = _b.b;
  var revfd = _b.r;
  var rev = new u16(32768);
  for (i = 0; i < 32768; ++i) {
    x = (i & 43690) >> 1 | (i & 21845) << 1;
    x = (x & 52428) >> 2 | (x & 13107) << 2;
    x = (x & 61680) >> 4 | (x & 3855) << 4;
    rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
  }
  var x;
  var i;
  var hMap = function(cd, mb, r) {
    var s = cd.length;
    var i = 0;
    var l = new u16(mb);
    for (; i < s; ++i) {
      if (cd[i])
        ++l[cd[i] - 1];
    }
    var le = new u16(mb);
    for (i = 1; i < mb; ++i) {
      le[i] = le[i - 1] + l[i - 1] << 1;
    }
    var co;
    if (r) {
      co = new u16(1 << mb);
      var rvb = 15 - mb;
      for (i = 0; i < s; ++i) {
        if (cd[i]) {
          var sv = i << 4 | cd[i];
          var r_1 = mb - cd[i];
          var v = le[cd[i] - 1]++ << r_1;
          for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
            co[rev[v] >> rvb] = sv;
          }
        }
      }
    } else {
      co = new u16(s);
      for (i = 0; i < s; ++i) {
        if (cd[i]) {
          co[i] = rev[le[cd[i] - 1]++] >> 15 - cd[i];
        }
      }
    }
    return co;
  };
  var flt = new u8(288);
  for (i = 0; i < 144; ++i)
    flt[i] = 8;
  var i;
  for (i = 144; i < 256; ++i)
    flt[i] = 9;
  var i;
  for (i = 256; i < 280; ++i)
    flt[i] = 7;
  var i;
  for (i = 280; i < 288; ++i)
    flt[i] = 8;
  var i;
  var fdt = new u8(32);
  for (i = 0; i < 32; ++i)
    fdt[i] = 5;
  var i;
  var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
  var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
  var max = function(a) {
    var m = a[0];
    for (var i = 1; i < a.length; ++i) {
      if (a[i] > m)
        m = a[i];
    }
    return m;
  };
  var bits = function(d, p, m) {
    var o = p / 8 | 0;
    return (d[o] | d[o + 1] << 8) >> (p & 7) & m;
  };
  var bits16 = function(d, p) {
    var o = p / 8 | 0;
    return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p & 7);
  };
  var shft = function(p) {
    return (p + 7) / 8 | 0;
  };
  var slc = function(v, s, e) {
    if (s == null || s < 0)
      s = 0;
    if (e == null || e > v.length)
      e = v.length;
    return new u8(v.subarray(s, e));
  };
  var ec = [
    "unexpected EOF",
    "invalid block type",
    "invalid length/literal",
    "invalid distance",
    "stream finished",
    "no stream handler",
    ,
    "no callback",
    "invalid UTF-8 data",
    "extra field too long",
    "date not in range 1980-2099",
    "filename too long",
    "stream finishing",
    "invalid zip data"
    // determined by unknown compression method
  ];
  var err = function(ind, msg, nt) {
    var e = new Error(msg || ec[ind]);
    e.code = ind;
    if (Error.captureStackTrace)
      Error.captureStackTrace(e, err);
    if (!nt)
      throw e;
    return e;
  };
  var inflt = function(dat, st, buf, dict) {
    var sl = dat.length, dl = dict ? dict.length : 0;
    if (!sl || st.f && !st.l)
      return buf || new u8(0);
    var noBuf = !buf;
    var resize = noBuf || st.i != 2;
    var noSt = st.i;
    if (noBuf)
      buf = new u8(sl * 3);
    var cbuf = function(l2) {
      var bl = buf.length;
      if (l2 > bl) {
        var nbuf = new u8(Math.max(bl * 2, l2));
        nbuf.set(buf);
        buf = nbuf;
      }
    };
    var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
    var tbts = sl * 8;
    do {
      if (!lm) {
        final = bits(dat, pos, 1);
        var type = bits(dat, pos + 1, 3);
        pos += 3;
        if (!type) {
          var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
          if (t > sl) {
            if (noSt)
              err(0);
            break;
          }
          if (resize)
            cbuf(bt + l);
          buf.set(dat.subarray(s, t), bt);
          st.b = bt += l, st.p = pos = t * 8, st.f = final;
          continue;
        } else if (type == 1)
          lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
        else if (type == 2) {
          var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
          var tl = hLit + bits(dat, pos + 5, 31) + 1;
          pos += 14;
          var ldt = new u8(tl);
          var clt = new u8(19);
          for (var i = 0; i < hcLen; ++i) {
            clt[clim[i]] = bits(dat, pos + i * 3, 7);
          }
          pos += hcLen * 3;
          var clb = max(clt), clbmsk = (1 << clb) - 1;
          var clm = hMap(clt, clb, 1);
          for (var i = 0; i < tl; ) {
            var r = clm[bits(dat, pos, clbmsk)];
            pos += r & 15;
            var s = r >> 4;
            if (s < 16) {
              ldt[i++] = s;
            } else {
              var c = 0, n = 0;
              if (s == 16)
                n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i - 1];
              else if (s == 17)
                n = 3 + bits(dat, pos, 7), pos += 3;
              else if (s == 18)
                n = 11 + bits(dat, pos, 127), pos += 7;
              while (n--)
                ldt[i++] = c;
            }
          }
          var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
          lbt = max(lt);
          dbt = max(dt);
          lm = hMap(lt, lbt, 1);
          dm = hMap(dt, dbt, 1);
        } else
          err(1);
        if (pos > tbts) {
          if (noSt)
            err(0);
          break;
        }
      }
      if (resize)
        cbuf(bt + 131072);
      var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
      var lpos = pos;
      for (; ; lpos = pos) {
        var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
        pos += c & 15;
        if (pos > tbts) {
          if (noSt)
            err(0);
          break;
        }
        if (!c)
          err(2);
        if (sym < 256)
          buf[bt++] = sym;
        else if (sym == 256) {
          lpos = pos, lm = null;
          break;
        } else {
          var add = sym - 254;
          if (sym > 264) {
            var i = sym - 257, b = fleb[i];
            add = bits(dat, pos, (1 << b) - 1) + fl[i];
            pos += b;
          }
          var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
          if (!d)
            err(3);
          pos += d & 15;
          var dt = fd[dsym];
          if (dsym > 3) {
            var b = fdeb[dsym];
            dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
          }
          if (pos > tbts) {
            if (noSt)
              err(0);
            break;
          }
          if (resize)
            cbuf(bt + 131072);
          var end = bt + add;
          if (bt < dt) {
            var shift = dl - dt, dend = Math.min(dt, end);
            if (shift + bt < 0)
              err(3);
            for (; bt < dend; ++bt)
              buf[bt] = dict[shift + bt];
          }
          for (; bt < end; ++bt)
            buf[bt] = buf[bt - dt];
        }
      }
      st.l = lm, st.p = lpos, st.b = bt, st.f = final;
      if (lm)
        final = 1, st.m = lbt, st.d = dm, st.n = dbt;
    } while (!final);
    return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
  };
  var et = /* @__PURE__ */ new u8(0);
  var gzs = function(d) {
    if (d[0] != 31 || d[1] != 139 || d[2] != 8)
      err(6, "invalid gzip data");
    var flg = d[3];
    var st = 10;
    if (flg & 4)
      st += (d[10] | d[11] << 8) + 2;
    for (var zs = (flg >> 3 & 1) + (flg >> 4 & 1); zs > 0; zs -= !d[st++])
      ;
    return st + (flg & 2);
  };
  var gzl = function(d) {
    var l = d.length;
    return (d[l - 4] | d[l - 3] << 8 | d[l - 2] << 16 | d[l - 1] << 24) >>> 0;
  };
  function gunzipSync(data, opts) {
    var st = gzs(data);
    if (st + 8 > data.length)
      err(6, "invalid gzip data");
    return inflt(data.subarray(st, -8), { i: 2 }, opts && opts.out || new u8(gzl(data)), opts && opts.dictionary);
  }
  var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
  var tds = 0;
  try {
    td.decode(et, { stream: true });
    tds = 1;
  } catch (e) {
  }

  // h5-portals/src/BrowserRequests.ts
  var AssetRequest = class {
    constructor() {
      __publicField(this, "controller", new AbortController());
      __publicField(this, "paramsCache", { method: "GET", url: "" });
      __publicField(this, "signal", this.controller.signal);
      __publicField(this, "abort", () => this.controller.abort());
      __publicField(this, "openAndSend", async (url, init) => {
        const parsed = new URL(url, location.href);
        this.paramsCache = { method: init.method ?? "GET", url };
        const assetIndex = parsed.pathname.indexOf("/StreamingAssets/");
        const mapped = assetIndex >= 0 ? assetUrl(parsed.pathname.slice(assetIndex)) : url;
        if (parsed.pathname === "/v1/auth/login") {
          console.info("OFFLINE_GUEST_SESSION: local browser only");
          const data = {
            uid: "offline-guest",
            openId: "",
            nickname: "Guest",
            avatar: "",
            isNewUser: !storage.getItem("arrowsand:archive-envelope"),
            config: {
              configVersion: "v4",
              startup: ["startup_v4_20260904122820_p0"],
              keys: { common: "common_20260801060429" }
            },
            tokenPair: {
              token: "offline-local-only",
              accessToken: "offline-local-only",
              refreshToken: "offline-local-only",
              expiresIn: 31536e3
            }
          };
          return {
            status: 200,
            url: "offline:guest-session",
            headers: new Headers(),
            parsedBody: new TextEncoder().encode(
              JSON.stringify({
                code: 0,
                message: "offline guest mode",
                data
              })
            )
          };
        }
        if (parsed.pathname === "/v1/archive/load") {
          return {
            status: 200,
            url: "offline:local-save",
            headers: new Headers(),
            parsedBody: new TextEncoder().encode(
              JSON.stringify({ code: 0, data: {} })
            )
          };
        }
        if (parsed.pathname === "/v1/archive/save") {
          const content = typeof init.body === "string" ? init.body : init.body instanceof Uint8Array ? new TextDecoder().decode(init.body) : "{}";
          storage.setItem("arrowsand:archive-envelope", content);
          console.info(
            "LOCAL_ARCHIVE_SAVED",
            Object.keys(JSON.parse(content))
          );
          return {
            status: 200,
            url: "offline:local-save",
            headers: new Headers(),
            parsedBody: new TextEncoder().encode(
              JSON.stringify({ code: 0, data: {} })
            )
          };
        }
        if (parsed.pathname.startsWith("/v1/leaderboard/")) {
          console.info("OFFLINE_UNAVAILABLE: online leaderboard");
          return {
            status: 200,
            url: "offline:unavailable",
            headers: new Headers(),
            parsedBody: new TextEncoder().encode(
              JSON.stringify({
                code: 503,
                message: "Leaderboards are unavailable in this version.",
                data: null
              })
            )
          };
        }
        if (parsed.hostname === "res.wqop2018.com" && parsed.pathname.includes("/config/")) {
          const filename = parsed.pathname.split("/").pop();
          const result2 = await fetch(assetUrl("configs/" + filename));
          return {
            status: result2.status,
            url: result2.url,
            headers: result2.headers,
            parsedBody: new Uint8Array(await result2.arrayBuffer())
          };
        }
        if (parsed.hostname === "res.wqop2018.com" && parsed.pathname.startsWith("/mp/projects/szxc/Config/")) {
          const result2 = await fetch(assetUrl("original-assets" + parsed.pathname));
          return {
            status: result2.status,
            url: result2.url,
            headers: result2.headers,
            parsedBody: new Uint8Array(await result2.arrayBuffer())
          };
        }
        if (new URL(mapped, baseUrl).origin !== baseUrl.origin) {
          console.warn(
            "EXTERNAL_REQUEST",
            parsed.origin + parsed.pathname,
            init.method
          );
          throw new Error(
            "Offline adapter has no route for " + parsed.pathname
          );
        }
        const result = await fetch(mapped, { ...init, signal: this.signal });
        const parsedBody = new Uint8Array(await result.arrayBuffer());
        return {
          status: result.status,
          url: result.url,
          headers: result.headers,
          parsedBody
        };
      });
    }
  };

  // h5-portals/src/CanvasInput.ts
  function bindCanvasInput(canvas2) {
    let activeId = null;
    let last = null;
    const send = (type, touch, pressed) => canvas2.dispatchEvent(
      new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        view: window,
        clientX: touch.clientX,
        clientY: touch.clientY,
        screenX: touch.screenX,
        screenY: touch.screenY,
        button: 0,
        buttons: pressed ? 1 : 0
      })
    );
    const handle = (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.type === "touchstart" && activeId === null) {
        const touch2 = event.changedTouches[0];
        activeId = touch2.identifier;
        last = touch2;
        send("mousemove", touch2, false);
        send("mousedown", touch2, true);
        return;
      }
      const touch = Array.from(event.changedTouches).find(
        (t) => t.identifier === activeId
      );
      if (!touch) return;
      last = touch;
      if (event.type === "touchmove") send("mousemove", touch, true);
      else if (event.type === "touchend" || event.type === "touchcancel") {
        send("mouseup", touch, false);
        activeId = null;
        last = null;
      }
    };
    for (const type of ["touchstart", "touchmove", "touchend", "touchcancel"])
      canvas2.addEventListener(type, handle, {
        capture: true,
        passive: false
      });
    window.addEventListener("blur", () => {
      if (last) send("mouseup", last, false);
      activeId = null;
      last = null;
    });
  }

  // h5-portals/src/BrowserFiles.ts
  var files = /* @__PURE__ */ new Map();
  var directories = /* @__PURE__ */ new Set(["/idbfs"]);
  function readFileSync(filename, encoding) {
    const bytes = files.get(filename);
    if (!bytes) throw new Error("readFile:fail no such file");
    return encoding ? new TextDecoder().decode(bytes) : bytes.slice().buffer;
  }
  function writeFileSync(filename, data) {
    files.set(
      filename,
      typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data)
    );
  }
  function accessSync(filename) {
    if (!files.has(filename) && !directories.has(filename))
      throw new Error("access:fail no such file");
  }
  function asyncCall(options, action) {
    queueMicrotask(() => {
      let result;
      try {
        result = action();
        options.success?.(result);
      } catch (error) {
        result = { errMsg: String(error) };
        options.fail?.(result);
      }
      options.complete?.(result);
    });
  }
  var browserFiles = {
    accessSync,
    readFileSync,
    writeFileSync,
    mkdirSync: (filename) => directories.add(filename),
    access: (options) => asyncCall(options, () => {
      accessSync(options.path);
      return { errMsg: "access:ok" };
    }),
    mkdir: (options) => asyncCall(options, () => {
      directories.add(options.dirPath);
      return { errMsg: "mkdir:ok" };
    }),
    readFile: (options) => asyncCall(options, () => ({
      data: readFileSync(options.filePath, options.encoding),
      errMsg: "readFile:ok"
    })),
    writeFile: (options) => asyncCall(options, () => {
      writeFileSync(options.filePath, options.data);
      return { errMsg: "writeFile:ok" };
    }),
    unlinkSync: (filename) => files.delete(filename)
  };
  function downloadFile(options) {
    const controller = new AbortController();
    const url = new URL(options.url, location.href);
    const assetIndex = url.pathname.indexOf("/StreamingAssets/");
    const localUrl = url.pathname.includes("/config/") ? assetUrl("configs/" + url.pathname.split("/").pop()) : assetIndex >= 0 ? assetUrl(url.pathname.slice(assetIndex)) : url.origin === baseUrl.origin ? url.href : "";
    if (!localUrl) throw new Error("Unmapped download: " + url.pathname);
    const progress = /* @__PURE__ */ new Set();
    void fetch(localUrl, { signal: controller.signal }).then(async (result) => {
      if (!result.ok) throw new Error("HTTP " + result.status);
      const bytes = await result.arrayBuffer();
      const filePath = options.filePath ?? "/idbfs/tmp/" + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2));
      writeFileSync(filePath, bytes);
      progress.forEach(
        (listener) => listener({
          progress: 100,
          totalBytesWritten: bytes.byteLength,
          totalBytesExpectedToWrite: bytes.byteLength
        })
      );
      const response = {
        statusCode: 200,
        tempFilePath: filePath,
        filePath,
        errMsg: "downloadFile:ok"
      };
      options.success?.(response);
      options.complete?.(response);
    }).catch((error) => {
      const response = { errMsg: String(error) };
      options.fail?.(response);
      options.complete?.(response);
    });
    return {
      abort: () => controller.abort(),
      onProgressUpdate: (listener) => progress.add(listener),
      offProgressUpdate: (listener) => progress.delete(listener),
      onHeadersReceived: () => {
      },
      offHeadersReceived: () => {
      }
    };
  }

  // h5-portals/src/PlatformNotice.ts
  function showPlatformNotice(message) {
    let element = document.getElementById("platform-notice");
    if (!element) {
      element = document.createElement("div");
      element.id = "platform-notice";
      element.setAttribute("role", "status");
      element.style.cssText = "position:fixed;left:50%;bottom:15%;transform:translateX(-50%);max-width:80vw;padding:12px 18px;border-radius:8px;background:#222e;color:white;font:14px sans-serif;text-align:center;pointer-events:none;z-index:10";
      document.body.append(element);
    }
    element.textContent = message;
    const current = element;
    setTimeout(() => {
      if (current.textContent === message) current.remove();
    }, 2800);
  }

  // h5-portals/src/RenderBudget.ts
  function renderSize(cssWidth, cssHeight, dpr) {
    const width = Math.max(1, Number.isFinite(cssWidth) ? cssWidth : 1);
    const height = Math.max(1, Number.isFinite(cssHeight) ? cssHeight : 1);
    const ratio = Math.min(
      Math.max(1, Number.isFinite(dpr) ? dpr : 1),
      1.5,
      Math.sqrt(1920 * 1080 / (width * height)),
      2048 / Math.max(width, height)
    );
    return {
      width: Math.max(1, Math.floor(width * ratio)),
      height: Math.max(1, Math.floor(height * ratio)),
      ratio
    };
  }

  // h5-portals/src/Bootstrap.ts
  var canvas = document.querySelector("#unity-canvas");
  var canvasSize = () => true ? renderSize(canvas.clientWidth, canvas.clientHeight, devicePixelRatio || 1) : {
    width: Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2)),
    height: Math.round(canvas.clientHeight * Math.min(devicePixelRatio || 1, 2)),
    ratio: Math.min(devicePixelRatio || 1, 2)
  };
  var adBlocked = false;
  var audioContexts = /* @__PURE__ */ new Set();
  var suspendedAudio = /* @__PURE__ */ new Set();
  var BaseAudio = window.AudioContext || window.webkitAudioContext;
  var blocked = () => adBlocked || document.hidden;
  var pauseOwned = false;
  var syncPause = () => {
    const module = globalThis.Module;
    canvas.style.pointerEvents = adBlocked ? "none" : "";
    if (blocked()) {
      if (!pauseOwned && module?.pauseMainLoop) {
        module.pauseMainLoop();
        pauseOwned = true;
      }
      audioContexts.forEach((c) => {
        if (c.state === "running") {
          suspendedAudio.add(c);
          void c.suspend().catch(() => {
          });
        }
      });
    } else {
      if (pauseOwned) {
        module?.resumeMainLoop?.();
        pauseOwned = false;
      }
      suspendedAudio.forEach((c) => {
        if (c.state !== "closed") void c.resume().catch(() => {
        });
      });
      suspendedAudio.clear();
    }
  };
  var ManagedAudio = class extends BaseAudio {
    constructor(options) {
      super(options);
      audioContexts.add(this);
      if (blocked()) {
        suspendedAudio.add(this);
        void super.suspend();
      }
    }
    resume() {
      if (blocked()) {
        suspendedAudio.add(this);
        return Promise.resolve();
      }
      return super.resume();
    }
  };
  var nativeAudio = ManagedAudio;
  var resumeAudio = () => {
    if (!blocked()) audioContexts.forEach((c) => {
      if (c.state !== "closed") void c.resume().catch(() => {
      });
    });
  };
  var ads = loadAds("gamedistribution", "90397cd629954e31a1a7a7ba42ad1fbe", (value) => {
    adBlocked = value;
    syncPause();
  });
  for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "mousemove", "touchstart", "touchmove", "touchend", "keydown", "keyup"])
    canvas.addEventListener(type, (event) => {
      if (adBlocked) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, { capture: true, passive: false });
  bindCanvasInput(canvas);
  document.addEventListener("visibilitychange", syncPause);
  window.addEventListener("focus", resumeAudio);
  canvas.addEventListener("pointerdown", resumeAudio);
  var noop = () => {
  };
  var namespace = {
    DATA_CDN: baseUrl.href,
    isLoopRunnerEnable: true,
    ttlAssetBundle: 5,
    WXAssetBundles: /* @__PURE__ */ new Map(),
    PathInFileOS: (value) => value,
    isWXAssetBundle: () => false
  };
  var systemInfo = () => ({
    platform: "windows",
    system: "Windows 11",
    SDKVersion: "3.10.0",
    version: "8.0.0",
    screenWidth: canvas.clientWidth,
    screenHeight: canvas.clientHeight,
    windowWidth: canvas.clientWidth,
    windowHeight: canvas.clientHeight,
    pixelRatio: canvasSize().ratio,
    safeArea: {
      left: 0,
      top: 0,
      width: canvas.clientWidth,
      height: canvas.clientHeight,
      right: canvas.clientWidth,
      bottom: canvas.clientHeight
    }
  });
  var unityLoader = {
    SystemInfo: {
      browser: "Chrome",
      browserVersion: "140",
      os: "Windows",
      osVersion: "11",
      gpu: "WebGL 2",
      width: screen.width,
      height: screen.height,
      hasWebGL: 2,
      hasCursorLock: true,
      hasFullscreen: true,
      mobile: false
    },
    UnityCache: { XMLHttpRequest: AssetRequest }
  };
  namespace.UnityLoader = unityLoader;
  var storagePrefix = "arrowsand:";
  function saveValue(key, value) {
    const previous = storage.getItem(storagePrefix + key);
    storage.setItem(storagePrefix + key, value);
    if (key.endsWith("seeg_archive_game_LevelIdx_wx_gbsbw") && previous !== null && Number(value) > Number(previous))
      queueMicrotask(() => {
        void ads.request("interstitial");
      });
  }
  var sdk = {
    canvasContext: void 0,
    WXStorageGetIntSync: (key, fallback) => Number(storage.getItem(storagePrefix + key) ?? fallback),
    WXStorageGetFloatSync: (key, fallback) => Number(storage.getItem(storagePrefix + key) ?? fallback),
    WXStorageGetStringSync: (key, fallback) => storage.getItem(storagePrefix + key) ?? fallback,
    WXStorageSetIntSync: (key, value) => saveValue(key, String(value)),
    WXStorageSetFloatSync: (key, value) => saveValue(key, String(value)),
    WXStorageSetStringSync: (key, value) => saveValue(key, value),
    WXStorageHasKeySync: (key) => storage.getItem(storagePrefix + key) !== null,
    WXStorageDeleteKeySync: (key) => storage.removeItem(storagePrefix + key),
    WXInitializeSDK: () => {
      const helper = requirePublished("unitygame/unity-sdk/module-helper").default;
      helper.init();
      helper.send("Inited", 200);
    },
    WXIsCloudTest: () => false,
    WXGetUserDataPath: () => "/idbfs",
    WXHideLoadingPage: noop,
    WXGetOpenDataContext: () => 0,
    WXDataContextPostMessage: () => {
    },
    WXHideOpenData: noop,
    WXShowOpenData: () => showPlatformNotice("Leaderboards are unavailable in this version.")
  };
  var wx = {
    env: { USER_DATA_PATH: "/idbfs" },
    getSystemInfoSync: systemInfo,
    getDeviceInfo: systemInfo,
    getWindowInfo: systemInfo,
    getAppBaseInfo: systemInfo,
    getFileSystemManager: () => browserFiles,
    downloadFile,
    createWebAudioContext: () => new nativeAudio(),
    getLaunchOptionsSync: () => ({ scene: 1001, query: {} }),
    getAccountInfoSync: () => ({ miniProgram: { envVersion: "release" } }),
    canIUse: () => false,
    setPreferredFramesPerSecond: noop,
    vibrateShort: (options) => {
      const available = Boolean(
        navigator.userActivation?.hasBeenActive && navigator.vibrate?.(15)
      );
      const result = {
        errMsg: available ? "vibrateShort:ok" : "vibrateShort:fail unavailable in this browser"
      };
      if (available) options.success?.(result);
      else options.fail?.(result);
      options.complete?.(result);
    },
    showToast: (options) => showPlatformNotice(options.title),
    login: (options) => queueMicrotask(() => {
      const result = {
        code: "offline-guest",
        errMsg: "offline guest adapter"
      };
      options.success?.(result);
      options.complete?.({ errMsg: result.errMsg });
    }),
    onShow: noop,
    onHide: noop,
    onError: noop,
    onUnhandledRejection: noop
  };
  var definitions = /* @__PURE__ */ new Map();
  var instances = /* @__PURE__ */ new Map();
  function requirePublished(name, parent = "") {
    const parts = (name.startsWith(".") ? parent.split("/").slice(0, -1).join("/") + "/" + name : name).split("/");
    const resolved = [];
    for (const part of parts) {
      if (part === "..") resolved.pop();
      else if (part !== ".") resolved.push(part);
    }
    const id = resolved.join("/").replace(/\.js$/, "") + ".js";
    if (instances.has(id)) return instances.get(id).exports;
    const factory = definitions.get(id);
    if (!factory) throw new Error("Missing module " + id);
    const module = { exports: {} };
    instances.set(id, module);
    factory((child) => requirePublished(child, id), module, module.exports);
    return module.exports;
  }
  Object.assign(globalThis, {
    GameGlobal: globalThis,
    unityNamespace: namespace,
    UnityLoader: unityLoader,
    canvas,
    wx,
    WXWASMSDK: sdk,
    DownloadedTextures: {},
    registerPublishedModule: (name, factory) => definitions.set(name, factory),
    manager: {
      isVisible: true,
      Logger: { eventLog: noop, pluginLog: noop },
      TimeLogger: { timeStart: noop, timeEnd: noop },
      reporter: { alarm: { malloc: noop } }
    },
    managerConfig: { contextConfig: { contextType: 2 } },
    logmanager: { warn: console.warn },
    realtimeLogManager: { error: console.error },
    seeg: {
      implCfg: {
        ad: { open: false },
        share: { open: false },
        wxGetUserLabel: 0,
        reportSa: false,
        platform: "web",
        gameId: "zswx01kxfm174b80zcdn",
        gid: "wx_ngs",
        gameName: "Arrow Sand Puzzle",
        cfgVersion: "v4",
        version: "v4"
      }
    }
  });
  function showError(error) {
    console.error(error);
    const element = document.getElementById("error");
    element.textContent = "Unable to start the game. Please reload to retry.\n" + String(error);
    element.style.display = "block";
  }
  async function startAsync() {
    if (!globalThis.WebAssembly || !document.createElement("canvas").getContext("webgl2")) throw new Error("This game needs WebGL 2 and WebAssembly. Please use a recent Chrome, Edge or QQ browser in Chromium mode.");
    if (!hasPersistentStorage()) showPlatformNotice("Progress can only be saved for this session.");
    const initialSize = canvasSize();
    canvas.width = initialSize.width;
    canvas.height = initialSize.height;
    const readPayload = async (name) => {
      const response = await fetch(assetUrl(name));
      if (!response.ok) throw new Error("Could not load game files (HTTP " + response.status + "). Please reload.");
      const bytes = new Uint8Array(await response.arrayBuffer());
      return (bytes[0] === 31 && bytes[1] === 139 ? gunzipSync(bytes) : bytes).slice().buffer;
    };
    const [wasm, data] = await Promise.all([
      readPayload("Build/game.wasm.gz"),
      readPayload("Build/game.data.gz")
    ]);
    async function loadScript(path) {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = assetUrl(path);
        script.onload = () => resolve();
        script.onerror = reject;
        document.head.append(script);
      });
    }
    await loadScript("/runtime/sdk-modules.js");
    for (const moduleName of [
      "audio/unity-audio",
      "sdk",
      "fs",
      "touch/index",
      "TCPSocket/index",
      "UDPSocket/index",
      "bluetooth/index",
      "gyroscope/index"
    ]) {
      Object.assign(
        sdk,
        requirePublished("unitygame/unity-sdk/" + moduleName).default
      );
    }
    canvas.addEventListener("pointerdown", () => {
      if (!blocked()) sdk._JS_Sound_ResumeIfNeeded();
    });
    await loadScript("/runtime/framework.js");
    const module = {
      canvas,
      // Unity reads this separately from the WeChat system-info adapter.
      // Both must describe the same backing resolution to keep UI and input aligned.
      ...true ? { devicePixelRatio: canvasSize().ratio } : {},
      preRun: [],
      postRun: [],
      deinitializers: [],
      wasmBinary: new Uint8Array(wasm),
      wasmBin: wasm,
      streamingAssetsUrl: assetUrl("StreamingAssets"),
      autoSyncPersistentDataPath: true,
      // Unity redraws each frame. Retaining the previous backbuffer forces
      // extra GPU memory/bandwidth, particularly on mobile tile renderers.
      webglContextAttributes: { preserveDrawingBuffer: false },
      instantiateWasm: (imports, receive) => {
        imports.env.portalReward = (handle) => {
          void ads.request("rewarded").then((result) => {
            if (!result.completed) showPlatformNotice("Ad unavailable or not completed. Please try again later.");
            const native = module.asm;
            try {
              native.portalComplete(handle, result.completed ? 1 : 0);
            } finally {
              native.portalRelease(handle);
            }
          }).catch(showError);
        };
        imports.env.recoveryPlatformUnavailable = (kind) => {
          console.info(
            "OFFLINE_UNAVAILABLE: online leaderboard " + (kind === 1 ? "submission skipped" : "query disabled")
          );
          if (kind === 2)
            showPlatformNotice("Leaderboards are unavailable in this version.");
        };
        void WebAssembly.instantiate(wasm, imports).then((result) => receive(result.instance)).catch(showError);
        return {};
      },
      print: console.log,
      printErr: console.warn,
      locateFile: () => assetUrl("Build/game.wasm"),
      wasmInstantiated: () => {
        const view = new DataView(data);
        const bytes = new Uint8Array(data);
        const decoder = new TextDecoder();
        for (let cursor = 20; cursor < view.getUint32(16, true); ) {
          const offset = view.getUint32(cursor, true), size = view.getUint32(cursor + 4, true), length = view.getUint32(cursor + 8, true);
          cursor += 12;
          const filename = decoder.decode(
            bytes.subarray(cursor, cursor + length)
          );
          cursor += length;
          const split = filename.lastIndexOf("/");
          const parent = split < 0 ? "/" : "/" + filename.slice(0, split);
          if (split >= 0)
            module.FS_createPath(
              "/",
              filename.slice(0, split),
              true,
              true
            );
          module.FS_createDataFile(
            parent,
            filename.slice(split + 1),
            bytes.subarray(offset, offset + size),
            true,
            true,
            true
          );
        }
        module.removeRunDependency("wasm-preloadAssets");
      },
      onRuntimeInitialized: () => {
        console.log("H5_RUNTIME_READY");
        syncPause();
      },
      onAbort: showError
    };
    namespace.Module = module;
    Object.assign(globalThis, { unityModule: module, Module: module });
    const factory = namespace.UnityModule;
    await factory(module);
    const resize = () => {
      const { width, height, ratio } = canvasSize();
      if (true) module.devicePixelRatio = ratio;
      if (width > 0 && height > 0 && (canvas.width !== width || canvas.height !== height))
        module.setCanvasSize(width, height);
    };
    new ResizeObserver(resize).observe(canvas);
    window.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("resize", resize);
    resize();
  }
  void startAsync().catch(showError);
})();
