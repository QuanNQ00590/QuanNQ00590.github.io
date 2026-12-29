/* =========================================================================
 * STREAMER STUDIO TYCOON — world.js (cutaway "studio tower", 450 × 552)
 * Inspired by top-down hotel tycoon simulators (Royal Hotel: idle game):
 *   - a dollhouse-style cutaway of the studio: stream rooms left & right of a
 *     central carpeted corridor, a reception desk at the bottom of the corridor
 *     and rows of service stalls along the bottom edge
 *   - fans (Spine "Doodle" characters) enter at the left door, queue at the
 *     reception desk, walk up the corridor into a stream room to watch, detour
 *     around the desk to shop at a stall and leave; receptionists / runners /
 *     stall clerks are Spine staff doodles; stalls are Spine station objects
 *   - original room art (ROOMx_lvlN / SPA / prop_room) & env props are reused
 *     temporarily for this study build (extracted from the APK; clean assets
 *     only — no 18+ bundles, no "default" skins with adult attachment names)
 * Layers inside #worldBox:  world2d (static cache + live bars) · worldGL
 * (Spine, depth-sorted by baseline) · worldFx (bubbles, emotes, coins, text).
 * DOM round buttons (#btnCollectAll / #btnMerge) sit on the corridor top.
 * ========================================================================= */
(function (root) {
  'use strict';
  const G = root.Game, D = root.GAME_DATA, Art = root.Art;
  const W = 450, H = 552, RES = 2;
  const SPINE_DIR = 'assets/orig/spine/', ENV_DIR = 'assets/orig/env/', ROOM_DIR = 'assets/orig/rooms/', UI_DIR = 'assets/orig/ui/';
  const FONT_UI = '"FiraGame","Segoe UI",sans-serif';

  /* ---------------- geometry (logical px) ---------------- */
  const ROOM_X = [6, 260], ROOM_W = 184, ROOM_H = 97, ROOM_Y = [3, 104, 205];
  const COR_X0 = 190, COR_X1 = 260, COR_CX = 225, ROOMS_BOTTOM = 302;
  const QUEUE_N = 8, QUEUE_X0 = 130.5, QUEUE_DX = 27, QUEUE_Y = 340;
  const DESK = { x: 76, y: 354, w: 298, h: 26 };
  const RECEP_BASE_Y = 388;
  const SHOP_Y = 408, STALL_Y0 = 420, STALL_H = 62, STALL_GAP = 4;
  const ROOM_FAN_SLOTS = 4;

  const THEME = {
    z1: {
      wall1: '#43289f', wall2: '#1c1252', lobby1: '#3b2a94', lobby2: '#231761',
      carpet1: '#e0357a', carpet2: '#93144f', carpetTrim: '#ffcf6a',
      floorImg: 'floor_diamond.webp', floorTint: 'rgba(40,20,105,.42)',
      desk1: '#ff5d8c', desk2: '#b3154e', deskTrim: '#ffd27a',
      stallBg1: '#2e2388', stallBg2: '#181151', stallEdge: '#7b68e6',
      accent: '#ff8cc0', roomThemes: ['ROOM1', 'ROOM2', 'ROOM3', 'ROOM4', 'ROOM5', 'ROOM6'],
    },
    z2: {
      wall1: '#1b4aa0', wall2: '#0c1f55', lobby1: '#173f8f', lobby2: '#0d2459',
      carpet1: '#2f6fe0', carpet2: '#153a8c', carpetTrim: '#9fe0ff',
      floorImg: 'floor_diamond.webp', floorTint: 'rgba(10,36,102,.48)',
      desk1: '#3b9bff', desk2: '#1748a8', deskTrim: '#c8ecff',
      stallBg1: '#12306f', stallBg2: '#0a1c48', stallEdge: '#4b8cf5',
      accent: '#6fd0ff', roomThemes: ['ROOM7', 'ROOM8', 'SPA', 'prop_room', 'ROOM4'],
    },
    z3: {
      wall1: '#6b2a68', wall2: '#2a1338', lobby1: '#4b215a', lobby2: '#28103a',
      carpet1: '#c987ff', carpet2: '#6a2aa0', carpetTrim: '#ffe08a',
      floorImg: 'floor_service.webp', floorTint: 'rgba(70,24,86,.42)',
      desk1: '#b25cff', desk2: '#5a1f9a', deskTrim: '#ffe08a',
      stallBg1: '#3a1a4c', stallBg2: '#1f0d2e', stallEdge: '#a06bf0',
      accent: '#ffe27a', roomThemes: ['SPA', 'ROOM8', 'ROOM7', 'ROOM5', 'ROOM6'],
    },
  };

  // which original Spine station object illustrates each of our web stalls
  const STATION_ART = {
    z1s1: 'tea_station', z1s2: 'whiskey', z1s3: 'chocolate_station', z1s4: 'candles_station',
    z1s5: 'stations_cocktail', z1s6: 'sigar', z1s7: 'wheel_station', z1s8: 'vip_station',
    z2s1: 'masks_station', z2s2: 'umbrella_station', z2s3: 'phonetable', z2s4: 'pctable', z2s5: 'table_poker', z2s6: 'beer_station',
    z3s1: 'key_station', z3s2: 'masks_station', z3s3: 'dice_station', z3s4: 'candles_station', z3s5: 'vip_station', z3s6: 'wheel_station',
  };
  const FAN_FACES = ['😀', '😎', '🤩', '😍', '🤓', '😺', '🐶', '🦊', '🐼', '🐸', '🐰', '🐻', '🐨', '🐯', '😄', '🤠'];

  /* ---------------- DOM / canvases ---------------- */
  let box = null, cv2d = null, cvGL = null, cvFx = null, ctx2d = null, ctxFx = null;
  let cache = null, cacheCtx = null, bgDirty = true, bgSig = '';
  let zone = 'z1', cbs = {};
  let started = false, glTried = false, glOk = false, glLoading = false, glReady = false, actorsGL = false;
  let gl = null, renderer = null;
  let spine = root.spine || null;
  const atlases = {}, skData = {}, skinCache = {}, imgCache = {}, stationViews = {};

  /* ---------------- image helpers ---------------- */
  function loadImg(url, onload) {
    let im = imgCache[url];
    if (im) return im;
    im = new Image();
    im.onload = () => { bgDirty = true; if (onload) onload(); };
    im.onerror = () => { im._err = true; };
    im.src = url;
    imgCache[url] = im;
    return im;
  }
  function envImg(name) { return loadImg(ENV_DIR + name); }
  function uiImg(name) { return loadImg(UI_DIR + name); }
  function roomImg(theme, lvl) { return loadImg(ROOM_DIR + theme + '_lvl' + lvl + '.jpg'); }
  function avatarImg(def) {
    const key = 'av:' + def.id;
    if (!imgCache[key]) {
      const im = new Image();
      im.onload = () => { bgDirty = true; };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(Art.avatar(def));
      imgCache[key] = im;
    }
    return imgCache[key];
  }
  function imgReady(im) { return !!(im && im.complete && im.naturalWidth > 0); }

  /* ---------------- layout ---------------- */
  function layoutFor(zid) {
    const zd = G.ZONE_BY_ID[zid];
    const rooms = zd.rooms.map((r, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = ROOM_X[col], y = ROOM_Y[row];
      return { idx: i, x, y, w: ROOM_W, h: ROOM_H, cx: x + ROOM_W / 2, edgeX: col === 0 ? x + ROOM_W : x, doorY: y + ROOM_H - 22 };
    });
    const lounge = zd.rooms.length === 5 ? { x: ROOM_X[1], y: ROOM_Y[2], w: ROOM_W, h: ROOM_H } : null;
    const n = zd.stations.length, cols = n === 8 ? 4 : 3, gap = n === 8 ? 5 : 6;
    const cw = (W - 18 - (cols - 1) * gap) / cols;
    const stations = zd.stations.map((st, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      const x = 9 + c * (cw + gap), y = STALL_Y0 + r * (STALL_H + STALL_GAP);
      return { idx: i, sid: st.id, x, y, w: cw, h: STALL_H, cx: x + cw / 2 };
    });
    return { rooms, lounge, stations, cols, cw };
  }

  /* ---------------- small drawing helpers ---------------- */
  function rr(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arcTo(x + w, y, x + w, y + r, r);
    c.lineTo(x + w, y + h - r); c.arcTo(x + w, y + h, x + w - r, y + h, r);
    c.lineTo(x + r, y + h); c.arcTo(x, y + h, x, y + h - r, r);
    c.lineTo(x, y + r); c.arcTo(x, y, x + r, y, r); c.closePath();
  }
  function fitText(c, txt, maxW) {
    if (c.measureText(txt).width <= maxW) return txt;
    let t = txt;
    while (t.length > 2 && c.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }
  function starPath(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.46 : r;
      c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    c.closePath();
  }
  // decoration star x-positions (mirrored for the right-hand room column so filled stars
  // grow from the outer wall side)
  function decorStarXs(cell) {
    const mir = cell.x === ROOM_X[1], M = D.MERGE.decorMax, arr = [];
    for (let k = 0; k < M; k++) arr.push(mir ? cell.x + cell.w - 12 - k * 10.5 : cell.x + 12 + k * 10.5);
    return arr;
  }
  function drawDecorStars(c, xs, y, count, r) {
    xs.forEach((cx, k) => {
      const on = k < count;
      starPath(c, cx, y, r);
      if (on) { c.fillStyle = '#ffd75e'; c.fill(); c.lineWidth = 0.8; c.strokeStyle = '#7a4a00'; c.stroke(); }
      else { c.fillStyle = 'rgba(10,7,36,.6)'; c.fill(); c.lineWidth = 0.9; c.strokeStyle = 'rgba(255,255,255,.45)'; c.stroke(); }
    });
  }
  function pill(c, x, y, text, bg, fg, font, padX, h) {
    c.save(); c.font = font || '900 8px "Segoe UI",sans-serif';
    padX = padX === undefined ? 5 : padX; h = h || 13;
    const w = c.measureText(text).width + padX * 2;
    rr(c, x, y, w, h, h / 2); c.fillStyle = bg; c.fill();
    c.fillStyle = fg; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(text, x + padX, y + h / 2 + 0.5);
    c.textBaseline = 'alphabetic'; c.restore();
    return w;
  }

  /* ======================================================================
   * STATE SIGNATURE + STATIC 2D CACHE
   * ====================================================================== */
  function stateSig() {
    const S = G.getState(); const zs = S.zones[zone]; if (!zs || !zs.unlocked) return 'locked';
    const zd = G.ZONE_BY_ID[zone];
    return [zone,
      zd.rooms.map((r, i) => zs.roomLv[i] + ':' + (zs.roomStreamer[i] || '') + ':' + ((zs.roomDecor && zs.roomDecor[i]) || 0)).join(','),
      zd.stations.map((st) => (zs.stationLv[st.id] || 0) + ':' + (zs.stationBoost[st.id] || 0)).join(','),
      zs.staff.recep, zs.staff.runner, zs.staff.staff,
      zd.stations.map((st) => G.staffedSlot2(zone)[st.id] ? 1 : 0).join('')].join('|');
  }

  function composeStatic() {
    const S = G.getState(), zid = zone, zd = G.ZONE_BY_ID[zid], zs = S.zones[zid], th = THEME[zid], lay = layoutFor(zid);
    const c = cacheCtx;
    c.setTransform(RES, 0, 0, RES, 0, 0); c.clearRect(0, 0, W, H);
    c.textBaseline = 'alphabetic';

    // ---- outer wall backdrop (behind the rooms)
    const wg = c.createLinearGradient(0, 0, 0, ROOMS_BOTTOM);
    wg.addColorStop(0, th.wall1); wg.addColorStop(1, th.wall2);
    c.fillStyle = wg; c.fillRect(0, 0, W, ROOMS_BOTTOM);
    c.save(); c.globalAlpha = 0.06; c.strokeStyle = '#fff'; c.lineWidth = 1;
    for (let x = -ROOMS_BOTTOM; x < W; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + ROOMS_BOTTOM, ROOMS_BOTTOM); c.stroke(); }
    c.restore();

    // ---- corridor carpet (from the top wall down to the reception desk)
    const cg = c.createLinearGradient(COR_X0, 0, COR_X1, 0);
    cg.addColorStop(0, th.carpet2); cg.addColorStop(0.5, th.carpet1); cg.addColorStop(1, th.carpet2);
    c.fillStyle = cg; c.fillRect(COR_X0, 0, COR_X1 - COR_X0, 356);
    // rounded carpet end at the desk
    c.save(); rr(c, COR_X0 - 6, 330, COR_X1 - COR_X0 + 12, 30, 12); c.fillStyle = cg; c.fill(); c.restore();
    // carpet side trims + pattern
    c.fillStyle = th.carpetTrim; c.globalAlpha = 0.85;
    c.fillRect(COR_X0 + 4, 0, 2.5, 336); c.fillRect(COR_X1 - 6.5, 0, 2.5, 336);
    c.globalAlpha = 0.22;
    for (let y = 12; y < 336; y += 26) {
      c.beginPath(); c.moveTo(COR_CX, y - 6); c.lineTo(COR_CX + 7, y); c.lineTo(COR_CX, y + 6); c.lineTo(COR_CX - 7, y); c.closePath(); c.fillStyle = th.carpetTrim; c.fill();
    }
    c.globalAlpha = 1;
    // soft sheen down the corridor centre
    const sheen = c.createLinearGradient(COR_X0, 0, COR_X1, 0);
    sheen.addColorStop(0, 'rgba(0,0,0,.22)'); sheen.addColorStop(0.5, 'rgba(255,255,255,.10)'); sheen.addColorStop(1, 'rgba(0,0,0,.22)');
    c.fillStyle = sheen; c.fillRect(COR_X0, 0, COR_X1 - COR_X0, 330);

    // ---- lobby floor
    const lg = c.createLinearGradient(0, ROOMS_BOTTOM, 0, 420);
    lg.addColorStop(0, th.lobby1); lg.addColorStop(1, th.lobby2);
    c.fillStyle = lg; c.fillRect(0, ROOMS_BOTTOM, W, 420 - ROOMS_BOTTOM);
    const fimg = envImg(th.floorImg);
    if (imgReady(fimg)) {
      c.save(); c.beginPath(); c.rect(0, ROOMS_BOTTOM, W, 420 - ROOMS_BOTTOM); c.clip();
      c.globalAlpha = 0.5;
      const tile = 34;
      for (let y = ROOMS_BOTTOM; y < 420; y += tile) for (let x = 0; x < W; x += tile) c.drawImage(fimg, x, y, tile, tile);
      c.globalAlpha = 1; c.fillStyle = th.floorTint; c.fillRect(0, ROOMS_BOTTOM, W, 420 - ROOMS_BOTTOM);
      c.restore();
    }
    // wall base / lobby top edge
    c.fillStyle = 'rgba(6,4,26,.75)'; c.fillRect(0, ROOMS_BOTTOM - 1, W, 4);
    c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(0, ROOMS_BOTTOM + 3, W, 1.2);
    c.fillStyle = 'rgba(6,4,26,.85)'; c.fillRect(0, 418, W, 3);

    // ---- rooms (+ lounge / locked cells)
    lay.rooms.forEach((cell, i) => drawRoomStatic(c, S, zid, zd, zs, cell, i, th));
    if (lay.lounge) drawLoungeStatic(c, S, zid, zd, zs, lay.lounge, th);

    // ---- lobby decor: entrance & exit arrows on the left, plant & parcels on the right
    c.save();
    c.fillStyle = 'rgba(255,255,255,.16)'; rr(c, 2, 334, 16, 26, 5); c.fill();
    c.fillStyle = th.carpetTrim; c.font = '900 9px "Segoe UI",sans-serif'; c.textAlign = 'center'; c.fillText('➜', 10, 351);
    c.restore();
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '15px serif'; c.fillText('🪴', 434, 338); c.fillText('📦', 430, 410); c.fillText('🧳', 20, 398);
    c.textBaseline = 'alphabetic'; c.restore();

    // ---- lobby hint labels
    c.save();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.font = '800 7.5px "Segoe UI",sans-serif'; c.textAlign = 'left';
    c.fillText('LỐI VÀO', 24, 348);
    c.restore();

    // queue spots (subtle ovals above the desk)
    for (let k = 0; k < QUEUE_N; k++) {
      c.save(); c.globalAlpha = 0.25; c.strokeStyle = '#fff'; c.lineWidth = 1;
      c.beginPath(); c.ellipse(QUEUE_X0 + k * QUEUE_DX, QUEUE_Y + 2, 6.5, 2.2, 0, 0, Math.PI * 2); c.stroke(); c.restore();
    }

    // ---- reception desk (counter) + sign
    drawDeskStatic(c, th);

    // ---- stall strip background + cells
    const sg = c.createLinearGradient(0, STALL_Y0 - 2, 0, H);
    sg.addColorStop(0, th.stallBg1); sg.addColorStop(1, th.stallBg2);
    c.fillStyle = sg; c.fillRect(0, 421, W, H - 421);
    c.save(); c.globalAlpha = 0.07; c.fillStyle = '#fff';
    for (let i = 0; i < 30; i++) { const x = (i * 53 + 17) % W, y = 424 + ((i * 37) % (H - 428)); c.fillRect(x, y, 2, 2); }
    c.restore();
    lay.stations.forEach((cell) => drawStallStatic(c, S, zid, zd, zs, cell, th));
  }

  /* ---------------- rooms ---------------- */
  function drawRoomStatic(c, S, zid, zd, zs, cell, i, th) {
    const x = cell.x, y = cell.y, w = cell.w, h = cell.h;
    const lv = zs.roomLv[i], sid = zs.roomStreamer[i], rm = zd.rooms[i];
    const decor = (zs.roomDecor && zs.roomDecor[i]) || 0;
    const theme = th.roomThemes[i] || 'ROOM1';

    // drop shadow + clip
    rr(c, x - 2, y, w + 4, h + 4, 13); c.fillStyle = 'rgba(4,2,22,.55)'; c.fill();
    c.save(); rr(c, x, y, w, h, 10); c.clip();

    // room photo (cover crop focused on the upper-middle of the portrait image)
    const rim = roomImg(theme, lv > 0 ? lv : 1);
    if (imgReady(rim)) {
      const s = Math.max(w / rim.naturalWidth, h / rim.naturalHeight);
      const dw = rim.naturalWidth * s, dh = rim.naturalHeight * s;
      c.drawImage(rim, x + (w - dw) / 2, y + (h - dh) * 0.34, dw, dh);
    } else {
      const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#41339c'); g.addColorStop(1, '#1d1558');
      c.fillStyle = g; c.fillRect(x, y, w, h);
    }
    // readability gradients
    const tg = c.createLinearGradient(0, y, 0, y + 30); tg.addColorStop(0, 'rgba(6,4,28,.62)'); tg.addColorStop(1, 'rgba(6,4,28,0)');
    c.fillStyle = tg; c.fillRect(x, y, w, 30);
    const bg = c.createLinearGradient(0, y + h - 34, 0, y + h); bg.addColorStop(0, 'rgba(6,4,28,0)'); bg.addColorStop(1, 'rgba(6,4,28,.92)');
    c.fillStyle = bg; c.fillRect(x, y + h - 34, w, 34);

    // right-hand column rooms are mirrored: avatar & labels on the outer (right) side so
    // watching fans can gather near the corridor without covering them
    const mir = cell.x === ROOM_X[1];
    const avX = mir ? x + w - 31 : x + 31, avY = y + 42;
    const txtX = mir ? x + w - 48 : x + 48;
    const stars = decorStarXs(cell);

    if (lv <= 0) {
      // locked room
      c.fillStyle = 'rgba(8,6,30,.8)'; c.fillRect(x, y, w, h);
      c.textAlign = mir ? 'right' : 'left';
      c.font = '24px serif'; c.fillText('🔒', mir ? x + w - 16 : x + 16, y + 52);
      c.font = '900 10.5px "Segoe UI",sans-serif'; c.fillStyle = '#ffd9a8';
      c.fillText('Cần ' + rm.stars + '★ để mở', txtX, y + 43);
      c.font = '900 10px "Segoe UI",sans-serif'; c.fillStyle = '#ffe27a';
      c.fillText(rm.cost > 0 ? 'Mở: ' + G.fmt(rm.cost) + (zd.wallet === 'coins' ? ' 💰' : ' 💵') : 'Miễn phí — mở ngay!', txtX, y + 59);
      c.font = '700 8px "Segoe UI",sans-serif'; c.fillStyle = '#c9bfff';
      c.fillText('Chạm để xem chi tiết', txtX, y + 73);
      c.textAlign = 'left';
    } else if (!sid) {
      // empty room
      c.fillStyle = 'rgba(8,6,34,.5)'; c.fillRect(x, y, w, h);
      const plusX = mir ? x + w - 50 : x + 14;
      c.save(); c.strokeStyle = 'rgba(220,210,255,.78)'; c.setLineDash([4, 3]); c.lineWidth = 1.6;
      rr(c, plusX, y + 24, 36, 36, 11); c.stroke(); c.restore();
      c.fillStyle = '#efe9ff'; c.font = '900 22px sans-serif'; c.textAlign = 'center'; c.fillText('＋', plusX + 18, y + 49);
      c.textAlign = mir ? 'right' : 'left'; c.font = '900 10.5px "Segoe UI",sans-serif'; c.fillStyle = '#fff';
      c.fillText('Chọn streamer', mir ? x + w - 58 : x + 58, y + 38);
      c.font = '700 8.5px "Segoe UI",sans-serif'; c.fillStyle = '#d5ccff';
      c.fillText('để lên sóng', mir ? x + w - 58 : x + 58, y + 52);
      c.textAlign = 'left';
      drawDecorStars(c, stars, y + h - 14, decor, 4.2);
    } else {
      const def = G.STREAMER_BY_ID[sid]; const rar = (D.RARITY[def.rarity] || {}).color || '#9a86ff';
      // spotlight around the avatar
      const sp = c.createRadialGradient(avX, avY, 4, avX, avY, 46);
      sp.addColorStop(0, 'rgba(255,255,255,.32)'); sp.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sp; c.fillRect(avX - 46, y + 6, 92, 72);
      // avatar
      const av = avatarImg(def), asz = 38, acx = avX, acy = avY;
      c.save(); rr(c, acx - asz / 2, acy - asz / 2, asz, asz, 11); c.clip();
      if (imgReady(av)) c.drawImage(av, acx - asz / 2, acy - asz / 2, asz, asz);
      else { c.fillStyle = '#5b48cf'; c.fillRect(acx - asz / 2, acy - asz / 2, asz, asz); }
      c.restore();
      rr(c, acx - asz / 2 - 1.2, acy - asz / 2 - 1.2, asz + 2.4, asz + 2.4, 12); c.lineWidth = 2.2; c.strokeStyle = rar; c.stroke();
      rr(c, acx - asz / 2 - 3, acy - asz / 2 - 3, asz + 6, asz + 6, 13.5); c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,255,255,.55)'; c.stroke();
      // streamer name next to avatar
      c.font = '900 10.5px "Segoe UI",sans-serif'; c.textAlign = mir ? 'right' : 'left'; c.lineWidth = 2.6; c.strokeStyle = 'rgba(8,5,30,.85)';
      const nm = fitText(c, def.name, w - 66);
      const nx = mir ? x + w - 57 : x + 57;
      c.strokeText(nm, nx, y + 56); c.fillStyle = '#fff'; c.fillText(nm, nx, y + 56);
      c.textAlign = 'left';
      // decor stars
      drawDecorStars(c, stars, y + h - 14, decor, 4.2);
    }

    // room name pill (top-left)
    c.save(); c.font = '900 8.6px "Segoe UI",sans-serif';
    const nameTxt = fitText(c, rm.name, w - 78);
    const nw = c.measureText(nameTxt).width + 12;
    rr(c, x + 5, y + 5, nw, 14, 7); c.fillStyle = 'rgba(9,6,34,.78)'; c.fill();
    c.fillStyle = '#f2ecff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(nameTxt, x + 11, y + 12.5);
    c.textBaseline = 'alphabetic'; c.restore();
    // P.Lv pill (top-right)
    if (lv > 0) {
      c.save(); c.font = '900 8.4px "Segoe UI",sans-serif'; const t = 'P.Lv ' + lv, tw = c.measureText(t).width + 12;
      rr(c, x + w - tw - 5, y + 5, tw, 14, 7); c.fillStyle = 'rgba(12,8,42,.86)'; c.fill();
      c.fillStyle = '#ffe27a'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t, x + w - tw + 1, y + 12.5);
      c.textBaseline = 'alphabetic'; c.restore();
    }
    c.restore(); // end clip

    // frame (5★ decor rooms get a golden frame + crown tag → "Bộ sưu tập hoàn hảo" reward)
    const maxDecor = lv > 0 && decor >= D.MERGE.decorMax;
    const frameCol = maxDecor ? '#ffd75e' : (sid ? ((D.RARITY[G.STREAMER_BY_ID[sid].rarity] || {}).color || '#9a86ff') : (lv > 0 ? '#8b78f0' : '#4d3fa5'));
    c.save(); rr(c, x + 1, y + 1, w - 2, h - 2, 9.5); c.lineWidth = maxDecor ? 2.6 : 2.2; c.strokeStyle = frameCol; c.stroke();
    c.restore();
    if (maxDecor) {
      c.save();
      rr(c, x + w / 2 - 13, y - 6, 26, 13, 6.5);
      const gg = c.createLinearGradient(0, y - 6, 0, y + 7); gg.addColorStop(0, '#fff3a0'); gg.addColorStop(1, '#ffb02e');
      c.fillStyle = gg; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#fff'; c.stroke();
      c.font = '9px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('👑', x + w / 2, y + 1);
      c.textBaseline = 'alphabetic'; c.restore();
    }
  }

  function drawLoungeStatic(c, S, zid, zd, zs, cell, th) {
    const x = cell.x, y = cell.y, w = cell.w, h = cell.h;
    rr(c, x - 2, y, w + 4, h + 4, 13); c.fillStyle = 'rgba(4,2,22,.55)'; c.fill();
    c.save(); rr(c, x, y, w, h, 10); c.clip();
    const g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, th.wall1); g.addColorStop(1, th.lobby2);
    c.fillStyle = g; c.fillRect(x, y, w, h);
    c.save(); c.globalAlpha = 0.08; c.strokeStyle = '#fff'; c.lineWidth = 1;
    for (let k = -h; k < w; k += 18) { c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + k + h, y + h); c.stroke(); }
    c.restore();
    // title
    c.font = '900 12px "Segoe UI",sans-serif'; c.fillStyle = '#ffe27a'; c.textAlign = 'left';
    c.fillText('🛋️ SẢNH CHỜ', x + 10, y + 21);
    // staff summary
    const st = zs.staff;
    c.font = '800 9.2px "Segoe UI",sans-serif'; c.fillStyle = '#efeaff';
    c.fillText('🎧 Lễ tân ×' + st.recep, x + 10, y + 42);
    c.fillText('🏃 Runner ×' + Math.max(0, st.runner - 1), x + 92, y + 42);
    c.fillStyle = '#cfc7ff'; c.font = '700 8.2px "Segoe UI",sans-serif';
    c.fillText('🧑‍💼 NV quầy ×' + Math.max(0, st.staff - 1), x + 10, y + 56);
    // star goal: unlock the next zone, or the Creator Hub (prestige) in the last zone
    const cur = G.totalStars();
    const zidx = D.ZONES.findIndex((z) => z.id === zid);
    let next = null;
    for (let k = zidx + 1; k < D.ZONES.length; k++) { if (!S.zones[D.ZONES[k].id].unlocked) { next = D.ZONES[k]; break; } }
    c.font = '900 8.6px "Segoe UI",sans-serif';
    let goalLabel, goalNeed;
    if (next) { goalLabel = 'mở ' + next.name; goalNeed = next.unlockStars; }
    else { goalLabel = 'Creator Hub'; goalNeed = D.PRESTIGE.minStars; }
    c.fillStyle = next ? '#ffe27a' : '#9ff5c0';
    c.fillText('⭐ ' + Math.min(cur, goalNeed) + '/' + goalNeed + '★ ' + goalLabel, x + 10, y + 75);
    const bw = w - 20, bx = x + 10, by = y + 81;
    rr(c, bx, by, bw, 6, 3); c.fillStyle = 'rgba(0,0,0,.45)'; c.fill();
    const p = Math.min(1, cur / goalNeed);
    if (p > 0.02) { rr(c, bx, by, Math.max(4, bw * p), 6, 3); c.fillStyle = next ? '#ffd75e' : '#6ef0b0'; c.fill(); }
    c.restore();
    rr(c, x + 1, y + 1, w - 2, h - 2, 9.5); c.lineWidth = 2; c.strokeStyle = th.stallEdge; c.stroke();
  }

  function drawDeskStatic(c, th) {
    const d = DESK;
    // contact shadow
    c.save(); c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(d.x + d.w / 2, d.y + d.h + 4, d.w * 0.48, 6, 0, 0, Math.PI * 2); c.fill(); c.restore();
    // front lip (darker)
    rr(c, d.x - 2, d.y + 5, d.w + 4, d.h, 13); c.fillStyle = 'rgba(30,6,30,.55)'; c.fill();
    // counter body
    const g = c.createLinearGradient(0, d.y, 0, d.y + d.h);
    g.addColorStop(0, th.desk1); g.addColorStop(0.45, th.desk1); g.addColorStop(1, th.desk2);
    rr(c, d.x, d.y, d.w, d.h, 13); c.fillStyle = g; c.fill();
    // top highlight + rim
    rr(c, d.x + 5, d.y + 3, d.w - 10, 6, 3); c.fillStyle = 'rgba(255,255,255,.32)'; c.fill();
    rr(c, d.x + 1, d.y + 1, d.w - 2, d.h - 2, 12); c.lineWidth = 2; c.strokeStyle = th.deskTrim; c.stroke();
    // studs at the ends
    for (const px of [d.x + 16, d.x + d.w - 16]) {
      c.beginPath(); c.arc(px, d.y + d.h / 2, 3.2, 0, Math.PI * 2); c.fillStyle = th.deskTrim; c.fill();
      c.lineWidth = 1.2; c.strokeStyle = 'rgba(60,30,0,.55)'; c.stroke();
    }
  }
  // front name plate (drawn on the FX layer so it sits in front of the receptionists behind the desk)
  function drawDeskSign(c) {
    const d = DESK, sw = 70, sh = 15, sx = d.x + d.w / 2 - sw / 2, sy = d.y + d.h - 5;
    c.save();
    rr(c, sx, sy, sw, sh, 7.5); c.fillStyle = '#fff7e6'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = '#6b3d0c'; c.stroke();
    c.font = '900 8.4px "Segoe UI",sans-serif'; c.fillStyle = '#5b2f05'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('🛎️ LỄ TÂN', sx + sw / 2, sy + sh / 2 + 0.6); c.textBaseline = 'alphabetic';
    c.restore();
  }

  /* ---------------- stalls ---------------- */
  function drawStallStatic(c, S, zid, zd, zs, cell, th) {
    const st = zd.stations[cell.idx], sid = st.id, lv = zs.stationLv[sid] || 0, b = zs.stationBoost[sid] || 0;
    const x = cell.x, y = cell.y, w = cell.w, h = cell.h, cx = cell.cx;
    // card
    rr(c, x, y + 2, w, h, 12); c.fillStyle = 'rgba(4,2,22,.4)'; c.fill();
    if (lv <= 0) {
      rr(c, x, y, w, h, 12); c.fillStyle = 'rgba(14,10,48,.62)'; c.fill();
      c.save(); c.setLineDash([4, 3]); c.lineWidth = 1.4; c.strokeStyle = 'rgba(165,155,240,.45)'; rr(c, x + 1, y + 1, w - 2, h - 2, 11); c.stroke(); c.restore();
      // dim badge
      c.beginPath(); c.arc(x + 17, y + 17, 12, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,.10)'; c.fill();
      c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,.3)'; c.stroke();
      c.font = '13px serif'; c.textAlign = 'center'; c.globalAlpha = 0.6; c.fillText(st.icon, x + 17, y + 21.5); c.globalAlpha = 1;
      const cost = G.stationNextCost(st, 0), wi = zd.wallet === 'coins' ? '💰' : '💵';
      c.font = '900 9.6px "Segoe UI",sans-serif'; c.fillStyle = '#ffe27a';
      c.fillText('🔒 ' + G.fmt(cost) + wi, cx + 8, y + 32);
      c.font = '900 8.4px "Segoe UI",sans-serif'; c.fillStyle = '#e6dfff';
      c.fillText(fitText(c, st.name, w - 8), cx, y + 54);
      return;
    }
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, th.stallBg1); g.addColorStop(1, th.stallBg2);
    rr(c, x, y, w, h, 12); c.fillStyle = g; c.fill();
    c.save(); rr(c, x + 1.2, y + 1.2, w - 2.4, h - 2.4, 11); c.lineWidth = 1.6; c.strokeStyle = th.stallEdge; c.stroke(); c.restore();
    // white round icon badge (uses crisp original icon PNG when available)
    c.beginPath(); c.arc(x + 17, y + 17, 12, 0, Math.PI * 2); c.fillStyle = '#f8f4ff'; c.fill();
    c.lineWidth = 2.2; c.strokeStyle = '#231855'; c.stroke();
    const stUrl = Art && Art.stationIconUrl ? Art.stationIconUrl(sid) : '';
    const stIm = stUrl ? loadImg(stUrl) : null;
    if (imgReady(stIm)) {
      c.drawImage(stIm, x + 7.5, y + 7.5, 19, 19);
    } else {
      c.font = '13px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(st.icon, x + 17, y + 17.8);
      c.textBaseline = 'alphabetic';
    }
    // level / boost text
    c.textAlign = 'left'; c.font = '900 9.4px ' + FONT_UI; c.fillStyle = '#ffe27a';
    c.fillText('Lv' + lv, x + 33, y + 15.5);
    if (b > 0) { c.font = '900 8.5px ' + FONT_UI; c.fillStyle = '#8ff0b6'; c.fillText('×' + Math.pow(2, b), x + 33, y + 25.5); }
    // stall name (bottom)
    c.textAlign = 'center'; c.font = '900 9px ' + FONT_UI; c.fillStyle = '#fff';
    c.fillText(fitText(c, st.name, w - 8), cx, y + 56.5);
  }

  /* ======================================================================
   * SPINE (original 4.2 skeletons on the WebGL overlay)
   * ====================================================================== */
  function b64ToBuf(b64) { const bin = atob(b64); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8.buffer; }

  function initGL() {
    if (glTried) return; glTried = true;
    if (!spine || !root.ORIG_SPINE_BUNDLE) return;
    try {
      gl = cvGL.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true }) || cvGL.getContext('experimental-webgl');
      if (!gl) return;
      renderer = new spine.SceneRenderer(cvGL, gl);
      const B = root.ORIG_SPINE_BUNDLE;
      let pending = 0;
      Object.keys(B.atlases).forEach((name) => {
        try {
          const atlas = new spine.TextureAtlas(B.atlases[name]);
          atlases[name] = atlas;
          atlas.pages.forEach((pg) => {
            pending++;
            const img = new Image();
            img.onload = () => { try { pg.setTexture(new spine.GLTexture(gl, img)); } catch (e) {} if (--pending === 0) finishSpine(B); };
            img.onerror = () => { if (--pending === 0) finishSpine(B); };
            img.src = SPINE_DIR + pg.name;
          });
        } catch (e) { /* skip broken atlas */ }
      });
      glLoading = true;
      if (pending === 0) finishSpine(B);
    } catch (e) { glOk = false; }
  }
  function finishSpine(B) {
    try {
      Object.keys(atlases).forEach((name) => {
        try {
          const loader = new spine.AtlasAttachmentLoader(atlases[name]);
          if (B.jsons[name]) skData[name] = new spine.SkeletonJson(loader).readSkeletonData(B.jsons[name]);
          else if (B.bins[name]) skData[name] = new spine.SkeletonBinary(loader).readSkeletonData(b64ToBuf(B.bins[name]));
        } catch (e) { /* skip */ }
      });
      glOk = !!(skData.doodle && skData.staff_doodle);
      glReady = true; glLoading = false;
      hideLoading();
      bgDirty = true;
    } catch (e) { glOk = false; glLoading = false; hideLoading(); }
  }

  function mkView(name, skinNames) {
    const sd = skData[name]; if (!sd) return null;
    const key = name + '|' + skinNames.join('+');
    let skin = skinCache[key];
    if (!skin) {
      skin = new spine.Skin('combo_' + name);
      skinNames.forEach((sn) => { const s = sd.findSkin(sn); if (s) skin.addSkin(s); });
      skinCache[key] = skin;
    }
    const sk = new spine.Skeleton(sd);
    sk.setSkin(skin); sk.setSlotsToSetupPose();
    const state = new spine.AnimationState(new spine.AnimationStateData(sd));
    return { name, sd, sk, state, cur: '' };
  }
  function setAnim(v, anim) {
    if (!v || v.cur === anim) return;
    const a = v.sd.findAnimation(anim); if (!a) return;
    v.cur = anim; v.state.setAnimation(0, anim, true);
  }
  function doodleSkins(variant) {
    const v = variant % 6; const arr = ['Body/Body-1', 'Head/Head-1'];
    if (v === 1 || v === 3 || v === 5) arr.push('Glass/Glasses-1');
    if (v === 2 || v === 3) arr.push('Hat/Hat-1');
    if (v === 4 || v === 5) arr.push('Hat/Hat-2');
    return arr;
  }
  function staffSkins(variant) { return ['Body/Body-1', 'Head/Head-1', (variant % 2 === 0) ? 'Hair/Hair-1' : 'Hair/Hair-2']; }
  function mkDoodle(variant) { return mkView('doodle', doodleSkins(variant)); }
  function mkStaff(variant) { return mkView('staff_doodle', staffSkins(variant)); }

  // draw one spine view at logical (cx, baseY) with logical scale
  function drawView(v, cx, baseY, scale, flip, dt) {
    const s = scale * RES, sd = v.sd;
    const gx = cx * RES, gy = (H - baseY) * RES, bcx = sd.x + sd.width / 2;
    v.sk.scaleX = flip ? -s : s; v.sk.scaleY = s;
    v.sk.x = flip ? gx + bcx * s : gx - bcx * s;
    v.sk.y = gy - sd.y * s;
    v.state.update(dt); v.state.apply(v.sk);
    v.sk.updateWorldTransform(spine.Physics.update);
    renderer.drawSkeleton(v.sk, true);
  }

  function getStationView(sid, lv, cellW) {
    const art = STATION_ART[sid]; if (!art || !skData[art]) return null;
    const sd = skData[art];
    const want = lv >= 25 ? 'Station-2' : (lv >= 12 ? 'Station-2' : 'Station-1');
    const hasWant = sd.skins.some((s) => s.name === want);
    const fallback = (sd.skins.find((s) => s.name.indexOf('Station') === 0) || sd.skins[0]).name;
    const useSkin = hasWant ? want : fallback;
    const key = art + '|' + useSkin;
    let sv = stationViews[sid];
    if (!sv || sv.key !== key) {
      const v = mkView(art, [useSkin]);
      if (!v) return null;
      const hasWork = !!sd.findAnimation('work');
      setAnim(v, hasWork ? 'work' : 'idle');
      sv = { key, v, anim: hasWork ? 'work' : 'idle' };
      stationViews[sid] = sv;
    }
    sv.fit = Math.min((cellW - 52) / Math.max(1, sd.width), 34 / Math.max(1, sd.height));
    return sv;
  }

  /* ======================================================================
   * ACTORS: staff, runners, fan walkers
   * ====================================================================== */
  let staffRecep = [], staffRunners = [], staffStalls = [];
  let walkers = new Map();
  let structSig = '', fxZone = '';
  let lastServed = 0, lastSales = 0;
  let stationProg = {};
  const particles = [], emotes = [], texts = [], stars = [], ripples = [];
  let vipFan = null, vipNextT = 18;
  let time = 0;

  function rebuildActors() {
    const S = G.getState(), zid = zone, zs = S.zones[zid], zd = G.ZONE_BY_ID[zid], lay = layoutFor(zid);
    staffRecep = []; staffRunners = []; staffStalls = [];
    if (!glOk) return;
    const recep = Math.min(4, zs.staff.recep || 0);
    for (let k = 0; k < recep; k++) {
      const v = mkStaff(k); if (!v) continue;
      setAnim(v, 'idle');
      const x = COR_CX + (k - (recep - 1) / 2) * 46;
      staffRecep.push({ v, x, y: RECEP_BASE_Y, flip: (k % 2 === 1) });
    }
    const runners = Math.min(3, Math.max(0, (zs.staff.runner || 1) - 1));
    for (let k = 0; k < runners; k++) {
      const v = mkStaff(k + 1); if (v) { setAnim(v, 'walk'); staffRunners.push({ v, k }); }
    }
    const smap = G.staffedSlot2(zid);
    zd.stations.forEach((st, idx) => {
      if (!smap[st.id]) return;
      const cell = lay.stations[idx], v = mkStaff(idx + 2);
      if (v) { setAnim(v, 'idle'); staffStalls.push({ v, x: cell.x + cell.w - 15, y: cell.y + 15, idx }); }
    });
  }

  function addWalker(uid, x, y) {
    const w = {
      uid, x, y, path: [], target: null, key: '', mode: 'queue', exit: false, facing: 1, moving: false,
      orphan: false, linger: 0,
      variant: (uid * 7 + 3) % 6, view: null, emoteT: 0.5 + (uid % 5) * 0.2,
    };
    walkers.set(uid, w);
    return w;
  }
  function ensureWalkerView(w) { if (!w.view && glOk) { w.view = mkDoodle(w.variant); if (w.view) setAnim(w.view, 'walk'); } }

  function buildPath(w, t) {
    const pts = [];
    const x = w.x, y = w.y;
    const inCorr = x > 188 && x < 262 && y < 332;
    const inRoom = y < 298 && (x <= 188 || x >= 262);
    const toCorr = () => {
      if (inCorr) { if (Math.abs(x - COR_CX) > 3) pts.push({ x: COR_CX, y: y }); }
      else if (inRoom) pts.push({ x: COR_CX, y: Math.max(44, Math.min(296, y)) });
      else pts.push({ x: COR_CX, y: 346 });
    };
    if (t.mode === 'queue') {
      pts.push({ x: t.x, y: t.y });
    } else if (t.mode === 'watch') {
      toCorr();
      pts.push({ x: COR_CX, y: t.doorY });
      pts.push({ x: t.x, y: t.y });
    } else if (t.mode === 'shop') {
      const sideX = t.x < COR_CX ? 36 : 414;
      const inLobbyLane = !inCorr && !inRoom && y >= 330 && y <= 352;
      if (!inLobbyLane) toCorr();
      pts.push({ x: sideX, y: 346 }, { x: sideX, y: 404 }, { x: t.x, y: t.y });
    } else if (t.mode === 'exit') {
      const belowDesk = !inCorr && !inRoom && y > 382;
      if (belowDesk) {
        // coming from a stall row behind the reception desk → walk around the desk end
        const sideX = x < COR_CX ? 36 : 414;
        pts.push({ x: sideX, y: y }, { x: sideX, y: 346 });
      } else {
        const inLobbyLane = !inCorr && !inRoom && y >= 330 && y <= 352;
        if (!inLobbyLane) toCorr();
      }
      pts.push({ x: 28, y: 346 }, { x: t.x, y: t.y });
    }
    const out = []; let px = x, py = y;
    for (const p of pts) { if (Math.hypot(p.x - px, p.y - py) > 4) { out.push(p); px = p.x; py = p.y; } }
    const last = out[out.length - 1];
    if (!last || Math.hypot(last.x - t.x, last.y - t.y) > 1.5) out.push({ x: t.x, y: t.y });
    return out;
  }

  function syncWalkers(S, zd, zs, lay) {
    const f = zs.fans; const seen = new Set();
    // queue
    f.queue.forEach((fan, k) => {
      seen.add(fan.uid);
      let w = walkers.get(fan.uid); if (!w) w = addWalker(fan.uid, -14, 346);
      const tx = QUEUE_X0 + Math.min(k, QUEUE_N - 1) * QUEUE_DX;
      const t = { x: tx, y: QUEUE_Y, mode: 'queue' };
      applyTarget(w, t);
    });
    // watching (inside their stream room)
    f.watch.forEach((fan) => {
      seen.add(fan.uid);
      let w = walkers.get(fan.uid); if (!w) w = addWalker(fan.uid, COR_CX, 346);
      const cell = lay.rooms[fan.room];
      if (!cell) { applyTarget(w, { x: COR_CX, y: 330, mode: 'queue' }); return; }
      // gather on the corridor side of the room (right side of left rooms, left side of right rooms)
      const slot = fan.uid % ROOM_FAN_SLOTS;
      const dir = cell.x === ROOM_X[0] ? -1 : 1;
      const tx = cell.edgeX + dir * (24 + slot * 19) + (((fan.uid >> 2) % 5) - 2);
      const ty = cell.y + 66;
      applyTarget(w, { x: tx, y: ty, mode: 'watch', room: fan.room, doorY: cell.doorY });
    });
    // shopping at a stall
    f.shop.forEach((fan) => {
      seen.add(fan.uid);
      let w = walkers.get(fan.uid); if (!w) w = addWalker(fan.uid, COR_CX, 346);
      const cell = lay.stations.find((c) => c.sid === fan.sid) || lay.stations.find((c) => (zs.stationLv[c.sid] || 0) > 0);
      if (!cell) { applyTarget(w, { x: 225, y: 346, mode: 'queue' }); return; }
      const tx = cell.cx + (((fan.uid * 29) % 15) - 7);
      applyTarget(w, { x: tx, y: SHOP_Y, mode: 'shop', sid: cell.sid });
    });
    // fans that left the simulation: finish walking to their room/stall (if still on the way),
    // linger for a moment, then walk out through the entrance
    walkers.forEach((w) => {
      if (seen.has(w.uid) || w.mode === 'exit') return;
      if (w.orphan || w.linger > 0) return;
      if (w.path.length) { w.orphan = true; return; }
      applyTarget(w, { x: -24, y: 346, mode: 'exit' });
    });
  }
  function applyTarget(w, t) {
    const key = t.mode + ':' + Math.round(t.x) + ',' + Math.round(t.y) + ':' + (t.room === undefined ? '' : t.room);
    if (w.key === key) return;
    w.key = key; w.target = t; w.mode = t.mode; w.exit = t.mode === 'exit';
    w.path = buildPath(w, t);
  }

  function updateWalkers(dt, fx) {
    walkers.forEach((w, uid) => {
      ensureWalkerView(w);
      let moving = false;
      let guard = 0;
      while (w.path.length && guard++ < 4) {
        const p = w.path[0]; const dx = p.x - w.x, dy = p.y - w.y; const d = Math.hypot(dx, dy);
        if (d < 2.6) { w.x = p.x; w.y = p.y; w.path.shift(); continue; }
        const sp = w.mode === 'exit' ? 108 : (w.mode === 'shop' ? 122 : 118);
        const step = Math.min(d, sp * dt);
        w.x += dx / d * step; w.y += dy / d * step;
        if (Math.abs(dx) > 0.8) w.facing = dx >= 0 ? 1 : -1;
        moving = true; break;
      }
      w.moving = moving;
      if (w.view) setAnim(w.view, moving ? 'walk' : 'idle');
      if (!moving) {
        if (w.linger > 0) {
          // pose briefly at the stall/room after the sale/session already completed
          w.linger -= dt; w.emoteT -= dt;
          if (w.emoteT <= 0) {
            w.emoteT = 0.5;
            if (w.mode === 'shop') fx.emote(w.x, w.y - 26, ['🛍️', '🛒', '💸', '👌'][Math.floor(Math.random() * 4)]);
            else fx.emote(w.x, w.y - 26, ['💖', '😍', '✨', '👏'][Math.floor(Math.random() * 4)]);
          }
          if (w.linger <= 0) { w.linger = 0; w.orphan = false; applyTarget(w, { x: -24, y: 346, mode: 'exit' }); }
        } else if (w.orphan) {
          // reached the target after the fan already left the simulation → linger, then leave
          w.orphan = false; w.linger = w.mode === 'shop' ? 0.85 : 0.45; w.emoteT = 0.05;
        } else {
          w.emoteT -= dt;
          if (w.emoteT <= 0) {
            if (w.mode === 'watch') {
              w.emoteT = 1.4 + Math.random() * 1.5;
              fx.emote(w.x + (Math.random() * 6 - 3), w.y - 26, ['💖', '😍', '🔥', '✨', '👏', '🎉', '💯'][Math.floor(Math.random() * 7)]);
            } else if (w.mode === 'shop') {
              w.emoteT = 1.6 + Math.random() * 1.2;
              fx.emote(w.x, w.y - 26, ['🛒', '🛍️', '💸', '👌'][Math.floor(Math.random() * 4)]);
            } else w.emoteT = 1.6;
          }
        }
      }
      if (w.exit && w.path.length === 0) walkers.delete(uid);
    });
  }

  /* ======================================================================
   * FX (particles / emotes / floating texts)
   * ====================================================================== */
  const fx = {
    emote(x, y, ch) { emotes.push({ x, y, ch, t: 0, dur: 1.25 }); },
    text(x, y, txt, color) { texts.push({ x, y, txt, color: color || '#ffe27a', t: 0, dur: 1.05 }); },
    ripple(x, y, color) { ripples.push({ x, y, color: color || '#ffe27a', t: 0, dur: 0.36 }); },
    coin(kind, x, y, n) {
      const cnt = n || 1;
      for (let i = 0; i < cnt; i++) {
        particles.push({
          kind,
          x0: x + (Math.random() * 24 - 12),
          y0: y + (Math.random() * 14 - 7),
          t: -i * 0.055,
          dur: 0.72 + Math.random() * 0.16,
          arc: 22 + Math.random() * 24,
        });
      }
    },
    stars(x, y, n) {
      for (let i = 0; i < (n || 7); i++) {
        const a = Math.random() * Math.PI * 2, sp = 28 + Math.random() * 46;
        stars.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 26, t: 0, dur: 0.75 + Math.random() * 0.25, ch: ['⭐', '✨', '🌟'][i % 3] });
      }
    },
    update(dt) {
      for (let i = emotes.length - 1; i >= 0; i--) { const e = emotes[i]; e.t += dt; e.y -= 18 * dt; if (e.t >= e.dur) emotes.splice(i, 1); }
      for (let i = texts.length - 1; i >= 0; i--) { const e = texts[i]; e.t += dt; e.y -= 24 * dt; if (e.t >= e.dur) texts.splice(i, 1); }
      for (let i = ripples.length - 1; i >= 0; i--) { const r = ripples[i]; r.t += dt; if (r.t >= r.dur) ripples.splice(i, 1); }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]; p.t += dt;
        if (p.t >= p.dur) {
          if (cbs.onCoinLand) cbs.onCoinLand(p.kind);
          particles.splice(i, 1);
        }
      }
      for (let i = stars.length - 1; i >= 0; i--) { const s = stars[i]; s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 90 * dt; if (s.t >= s.dur) stars.splice(i, 1); }
    },
  };

  /* ======================================================================
   * FRAME DRAW
   * ====================================================================== */
  function draw2dFrame(S, zid, zd, zs, lay, dt) {
    const c = ctx2d; c.setTransform(RES, 0, 0, RES, 0, 0); c.clearRect(0, 0, W, H);
    c.drawImage(cache, 0, 0, W, H);

    // ---- rooms: LIVE pill, timer text, progress bar, ready highlight
    lay.rooms.forEach((cell, i) => {
      const lv = zs.roomLv[i], sid = zs.roomStreamer[i]; if (lv <= 0 || !sid) return;
      const x = cell.x, y = cell.y, w = cell.w, h = cell.h;
      const acc = zs.roomAcc[i], cyc = G.roomCycle(zid, i), timer = zs.roomTimer[i], auto = G.roomAutoCollect(zid, i);
      // LIVE pill next to avatar (mirrored rooms: pill sits left of the avatar)
      const mir = cell.x === ROOM_X[1];
      const liveX = mir ? x + w - 89 : x + 55;
      const pulse = 0.55 + 0.45 * Math.sin(time * 5 + i);
      c.save();
      rr(c, liveX, y + 63, 34, 12.5, 6.2); c.fillStyle = 'rgba(224,28,76,.94)'; c.fill();
      c.globalAlpha = pulse; c.beginPath(); c.arc(liveX + 6, y + 69.4, 2.4, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.globalAlpha = 1;
      c.fillStyle = '#fff'; c.font = '900 7px "Segoe UI",sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText('LIVE', liveX + 10, y + 69.8); c.textBaseline = 'alphabetic';
      if (auto) { c.font = '8px serif'; c.textAlign = 'center'; c.fillText('🎙️', mir ? liveX - 8 : liveX + 42, y + 74); }
      c.restore();
      // timer text (outer side) + progress bar
      const pct = acc > 0 ? 1 : Math.min(1, timer / cyc);
      const bx = x + 6, by = y + h - 10, bw = w - 12;
      rr(c, bx, by, bw, 4.6, 2.3); c.fillStyle = 'rgba(6,4,26,.72)'; c.fill();
      if (pct > 0) {
        rr(c, bx, by, Math.max(2.6, bw * pct), 4.6, 2.3);
        c.fillStyle = acc > 0 ? '#ffd75e' : '#2ec844'; c.fill();
      }
      // Diegetic circular green radial pie timer in inner top corner (matches original gameplay!)
      const rx = mir ? x + 16 : x + w - 16, ry = y + 29, rad = 11.5;
      c.save();
      c.beginPath(); c.arc(rx, ry, rad, 0, Math.PI * 2);
      c.fillStyle = 'rgba(12, 16, 30, .78)'; c.fill();
      c.beginPath(); c.moveTo(rx, ry);
      c.arc(rx, ry, rad - 1.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      c.closePath();
      c.fillStyle = acc > 0 ? '#ffd75e' : '#2ec844'; c.fill();
      c.beginPath(); c.arc(rx, ry, rad, 0, Math.PI * 2);
      c.lineWidth = 2; c.strokeStyle = '#ffffff'; c.stroke();
      c.restore();

      c.save(); c.font = '900 8.2px ' + FONT_UI; c.textAlign = mir ? 'left' : 'right';
      c.fillStyle = acc > 0 ? '#ffe27a' : '#ffffff';
      const tTxt = acc > 0 ? 'Thu ngay!' : (Math.ceil(Math.max(0, cyc - timer)) + 's');
      c.fillText(tTxt, mir ? x + 8 : x + w - 8, y + h - 13.5); c.restore();
    });

    // ---- stalls: circular timer ring around the icon badge + green up badge
    lay.stations.forEach((cell) => {
      const st = zd.stations[cell.idx], sid = cell.sid, lv = zs.stationLv[sid] || 0; if (lv <= 0) return;
      const x = cell.x, y = cell.y, w = cell.w;
      stationProg[sid] = ((stationProg[sid] || 0) + dt) % st.cycle;
      const p = stationProg[sid] / st.cycle;
      const bx = x + 17, by = y + 17, br = 15.2;
      c.save();
      c.beginPath(); c.arc(bx, by, br, 0, Math.PI * 2); c.lineWidth = 3.2; c.strokeStyle = 'rgba(6,4,26,.55)'; c.stroke();
      if (p > 0.01) {
        c.beginPath(); c.arc(bx, by, br, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
        c.lineWidth = 3.2; c.lineCap = 'round'; c.strokeStyle = '#8af0ff'; c.stroke();
      }
      c.restore();
      // green "can upgrade" badge (top-right) like the reference game
      const maxed = lv >= D.STATION_MAX_LEVEL;
      if (!maxed) {
        const cost = G.stationNextCost(st, lv);
        if (S.wallet[zd.wallet] >= cost) {
          const ux = x + w - 14, uy = y + 14 + Math.sin(time * 5 + cell.idx) * 1.3;
          c.save();
          c.beginPath(); c.arc(ux, uy, 9, 0, Math.PI * 2); c.fillStyle = '#2fd47a'; c.fill();
          c.lineWidth = 1.8; c.strokeStyle = '#fff'; c.stroke();
          c.fillStyle = '#fff'; c.font = '900 11px "Segoe UI",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('↑', ux, uy + 0.6); c.textBaseline = 'alphabetic'; c.restore();
        }
      }
      // fallback art when WebGL is not available
      if (!glOk) {
        c.save(); c.font = '20px serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(st.icon, cell.cx + 12, y + 37); c.textBaseline = 'alphabetic'; c.restore();
      }
    });
  }

  function bubble(c, x, y, emoji, r) {
    r = r || 8.6;
    c.save();
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill();
    c.lineWidth = 1.7; c.strokeStyle = '#271a5e'; c.stroke();
    c.beginPath(); c.moveTo(x - 3.4, y + r - 1.2); c.lineTo(x + 3.4, y + r - 1.2); c.lineTo(x, y + r + 4.6); c.closePath();
    c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#271a5e'; c.stroke();
    c.beginPath(); c.arc(x, y, r - 0.9, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill();
    c.font = Math.round(r * 1.25) + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(emoji, x, y + 0.6); c.textBaseline = 'alphabetic';
    c.restore();
  }

  function drawFxFrame(S, zid, zd, zs, lay, dt) {
    const c = ctxFx; c.setTransform(RES, 0, 0, RES, 0, 0); c.clearRect(0, 0, W, H);
    // reception desk front plate (in front of the Spine receptionists)
    if (glOk) drawDeskSign(c);

    // ---- fallback emoji actors (no WebGL / Spine failed)
    if (!glOk) {
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      const recep = Math.min(4, zs.staff.recep || 0);
      for (let k = 0; k < recep; k++) { const x = COR_CX + (k - (recep - 1) / 2) * 46; c.font = '16px serif'; c.fillText('🎧', x, RECEP_BASE_Y - 2); }
      const runners = Math.min(3, Math.max(0, (zs.staff.runner || 1) - 1));
      for (let k = 0; k < runners; k++) {
        const u = (time * 0.085 + k * 0.37) % 2, off = u < 1 ? u : 2 - u;
        const lx = [204, 246, 225][k % 3], ly = 90 + off * 240;
        c.font = '15px serif'; c.fillText('🏃', lx + (u >= 1 ? 3 : -3), ly);
      }
      walkers.forEach((w) => {
        const bob = w.moving ? Math.abs(Math.sin(time * 11 + w.uid)) * 2.2 : 0;
        c.font = (w.mode === 'watch' ? 12 : 15) + 'px serif';
        const face = FAN_FACES[(w.uid * 5) % FAN_FACES.length];
        c.fillText(face, w.x, w.y - bob - 2);
      });
    }

    // ---- request / mood bubbles above fans (drawn above the Spine layer)
    walkers.forEach((w) => {
      if (w.path.length) return;
      if (w.mode === 'queue') {
        const bob = Math.sin(time * 4.5 + w.uid) * 1.6;
        bubble(c, w.x + 7, w.y - 27 + bob, '🎟️');
      } else if (w.mode === 'shop') {
        const bob = Math.sin(time * 4.5 + w.uid) * 1.4;
        bubble(c, w.x + 6, w.y - 26 + bob, '🛍️');
      }
    });

    // ---- room-ready bubbles + gold coin pile + golden ring
    const heapIm = uiImg('HeapOfCoins.png');
    lay.rooms.forEach((cell, i) => {
      const lv = zs.roomLv[i], sid = zs.roomStreamer[i]; if (lv <= 0 || !sid) return;
      const acc = zs.roomAcc[i]; if (acc <= 0) return;
      const mir = cell.x === ROOM_X[1];
      if (imgReady(heapIm)) {
        const hx = mir ? cell.x + 8 : cell.x + cell.w - 34, hy = cell.y + cell.h - 45;
        c.drawImage(heapIm, hx, hy, 26, 22);
      }
      const bx = cell.x + cell.w / 2, bo = Math.sin(time * 5 + i) * 2, by = cell.y + 21 + bo;
      const txt = 'Thu +' + G.fmt(acc) + (zd.wallet === 'coins' ? ' 💰' : ' 💵');
      c.save(); c.font = '900 10px "Segoe UI",sans-serif'; const tw = c.measureText(txt).width + 16, bw = Math.max(tw, 52), bh = 19;
      const g = c.createLinearGradient(0, by - bh / 2, 0, by + bh / 2); g.addColorStop(0, '#fff3a0'); g.addColorStop(1, '#ffae1f');
      rr(c, bx - bw / 2, by - bh / 2, bw, bh, 9.5); c.fillStyle = g; c.fill(); c.lineWidth = 1.7; c.strokeStyle = '#fff'; c.stroke();
      c.beginPath(); c.moveTo(bx - 4.5, by + bh / 2 - 1); c.lineTo(bx + 4.5, by + bh / 2 - 1); c.lineTo(bx, by + bh / 2 + 5); c.closePath(); c.fillStyle = '#ffc02e'; c.fill();
      c.fillStyle = '#482200'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, bx, by + 0.5); c.textBaseline = 'alphabetic';
      rr(c, cell.x + 1, cell.y + 1, cell.w - 2, cell.h - 2, 9.5); c.lineWidth = 2.8;
      c.globalAlpha = 0.5 + 0.45 * Math.sin(time * 6 + i); c.strokeStyle = '#ffe27a'; c.stroke();
      c.restore();
    });

    // ---- roaming VIP Fan active-play bonus (tap to claim!)
    if (vipFan) {
      const vx = vipFan.x, vy = vipFan.y;
      const bob = Math.abs(Math.sin(time * 9)) * 2.5;
      c.save();
      // golden aura ring under feet
      const gr = c.createRadialGradient(vx, vy - 2, 2, vx, vy - 2, 20);
      gr.addColorStop(0, 'rgba(255, 226, 122, .85)');
      gr.addColorStop(1, 'rgba(255, 176, 46, 0)');
      c.fillStyle = gr; c.beginPath(); c.arc(vx, vy - 2, 20, 0, Math.PI * 2); c.fill();
      if (!glOk || !vipFan.view) {
        c.font = '20px serif'; c.textAlign = 'center'; c.fillText('🤩', vx, vy - bob - 2);
      }
      // pulsing VIP! gift pill above head
      const by = vy - 34 + Math.sin(time * 6) * 2.4;
      const bw = 50, bh = 18;
      const g = c.createLinearGradient(0, by - bh / 2, 0, by + bh / 2);
      g.addColorStop(0, '#fff3a0'); g.addColorStop(1, '#ff9f1c');
      rr(c, vx - bw / 2, by - bh / 2, bw, bh, 9); c.fillStyle = g; c.fill();
      c.lineWidth = 1.8; c.strokeStyle = '#fff'; c.stroke();
      c.fillStyle = '#482200'; c.font = '900 9.5px ' + FONT_UI; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('🎁 VIP!', vx, by + 0.5); c.textBaseline = 'alphabetic';
      c.restore();
    }

    // ---- tap ripples
    ripples.forEach((r) => {
      const t = r.t / r.dur;
      c.save();
      c.globalAlpha = (1 - t) * 0.85;
      c.beginPath(); c.arc(r.x, r.y, 6 + t * 24, 0, Math.PI * 2);
      c.lineWidth = 2.6 * (1 - t * 0.6); c.strokeStyle = r.color; c.stroke();
      c.restore();
    });
    // ---- particles (flying coins / cash directly to their top HUD wallet!)
    const coinIm = uiImg('icon_coin.png');
    const starIm = uiImg('OrangeStar.png');
    particles.forEach((p) => {
      if (p.t < 0) return;
      const t = Math.min(1, p.t / p.dur), ease = t * t * (3 - 2 * t);
      const tx = p.kind === 'cash' ? 172 : 84, ty = -10;
      const x = p.x0 + (tx - p.x0) * ease, y = p.y0 + (ty - p.y0) * ease - Math.sin(t * Math.PI) * (p.arc || 28);
      const sc = t < 0.2 ? (0.7 + t * 2.2) : (1.14 - t * 0.35);
      c.save(); c.globalAlpha = t > 0.84 ? (1 - t) / 0.16 : 1;
      if (p.kind !== 'cash' && imgReady(coinIm)) {
        const sz = 16 * sc;
        c.drawImage(coinIm, x - sz / 2, y - sz / 2, sz, sz);
      } else {
        c.font = Math.round((p.kind === 'cash' ? 17 : 15) * sc) + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(p.kind === 'cash' ? '💵' : '💰', x, y);
      }
      c.restore();
    });
    // ---- emotes
    emotes.forEach((e) => {
      const t = e.t / e.dur; c.save(); c.globalAlpha = t > 0.65 ? Math.max(0, (1 - t) / 0.35) : 1;
      c.font = (12 + Math.min(3, t * 8)) + 'px serif'; c.textAlign = 'center'; c.fillText(e.ch, e.x, e.y); c.restore();
    });
    // ---- burst stars
    stars.forEach((s) => {
      const t = s.t / s.dur; c.save(); c.globalAlpha = 1 - t * t;
      if (imgReady(starIm)) {
        const sz = 13 * (1 - t * 0.35);
        c.drawImage(starIm, s.x - sz / 2, s.y - sz / 2, sz, sz);
      } else {
        c.font = '12px serif'; c.textAlign = 'center'; c.fillText(s.ch, s.x, s.y);
      }
      c.restore();
    });
    // ---- floating texts
    texts.forEach((e) => {
      const t = e.t / e.dur; c.save(); c.globalAlpha = t > 0.65 ? Math.max(0, (1 - t) / 0.35) : 1;
      c.font = '900 14px ' + FONT_UI; c.textAlign = 'center'; c.lineWidth = 3.4; c.strokeStyle = 'rgba(8,5,30,.9)';
      c.strokeText(e.txt, e.x, e.y); c.fillStyle = e.color; c.fillText(e.txt, e.x, e.y); c.restore();
    });
  }

  function drawGLFrame(S, zid, zd, zs, lay, dt) {
    if (!gl || !glOk) return;
    const cam = renderer.camera;
    cam.setViewport(W * RES, H * RES); cam.position.set(W * RES / 2, H * RES / 2, 0); cam.zoom = 1; cam.update();
    gl.viewport(0, 0, cvGL.width, cvGL.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    renderer.begin();
    const list = [];
    // receptionists standing right behind the desk
    staffRecep.forEach((s, k) => list.push({ v: s.v, cx: s.x, baseY: s.y, scale: 0.132, flip: s.flip, z: s.y + k * 0.05 }));
    // stall clerks behind their counters
    staffStalls.forEach((s) => list.push({ v: s.v, cx: s.x, baseY: s.y, scale: 0.105, flip: true, z: s.y }));
    // service stalls (Spine station objects)
    lay.stations.forEach((cell) => {
      const sid = cell.sid, lv = zs.stationLv[sid] || 0; if (lv <= 0) return;
      const sv = getStationView(sid, lv, cell.w); if (!sv) return;
      list.push({ v: sv.v, cx: cell.cx + 14, baseY: cell.y + 50, scale: sv.fit, flip: false, z: cell.y + 50 + cell.idx * 0.01 });
    });
    // runners patrol the corridor up and down
    staffRunners.forEach((r) => {
      const u = (time * 0.08 + r.k * 0.37) % 2, off = u < 1 ? u : 2 - u;
      const lane = [204, 246, 225][r.k % 3], y = 86 + off * 244;
      list.push({ v: r.v, cx: lane, baseY: y, scale: 0.118, flip: (r.k % 2 === 0) ? (u >= 1) : (u < 1), z: y });
    });
    // fan walkers
    walkers.forEach((w) => {
      list.push({ v: w.view, cx: w.x, baseY: w.y, scale: w.mode === 'watch' ? 0.102 : 0.118, flip: w.facing < 0, z: w.exit ? 999 : w.y });
    });
    if (vipFan && vipFan.view) {
      list.push({ v: vipFan.view, cx: vipFan.x, baseY: vipFan.y, scale: 0.138, flip: vipFan.dir < 0, z: vipFan.y + 10 });
    }
    list.sort((a, b) => a.z - b.z);
    for (const it of list) { if (!it.v) continue; drawView(it.v, it.cx, it.baseY, it.scale, it.flip, dt); }
    renderer.end();
  }

  /* ======================================================================
   * MAIN LOOP
   * ====================================================================== */
  let lastT = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    const S = G.getState(); if (!S || !box) return;
    // pause drawing while hidden underneath a full-screen window (saves battery)
    if (!box.isConnected || box.offsetParent === null) return;
    const wl = document.getElementById('winLayer');
    if (wl && wl.classList.contains('active')) return;
    const now = ts / 1000; let dt = now - lastT; lastT = now; if (dt <= 0 || dt > 0.1) dt = 0.016;
    const zs = S.zones[zone]; if (!zs || !zs.unlocked) return;
    const zd = G.ZONE_BY_ID[zone];
    time += dt;
    if (!glTried) initGL();
    // zone switch → reset transient visual state
    if (fxZone !== zone) {
      fxZone = zone; walkers.clear(); particles.length = 0; emotes.length = 0; texts.length = 0; stars.length = 0; ripples.length = 0; stationProg = {};
      lastServed = zs.counters.served; lastSales = zs.counters.sales; bgSig = ''; structSig = ''; bgDirty = true;
    }
    // Spine just finished loading → force actors & background rebuild
    if (glOk && !actorsGL) { actorsGL = true; bgDirty = true; structSig = ''; }
    // structural signature (rooms/stations/staff/decor) → recompose static bg + actors
    const sig = stateSig();
    if (sig !== bgSig || bgDirty) { bgSig = sig; bgDirty = false; composeStatic(); }
    if (sig !== structSig) { structSig = sig; rebuildActors(); }
    const lay = layoutFor(zone);
    // counters → coin/cash fly + reception popup
    if (zs.counters.served > lastServed) {
      const d = Math.min(3, zs.counters.served - lastServed); lastServed = zs.counters.served;
      const occ = lay.rooms.filter((c) => zs.roomLv[c.idx] > 0 && zs.roomStreamer[c.idx]);
      for (let k = 0; k < d && occ.length; k++) {
        const cell = occ[Math.floor(Math.random() * occ.length)];
        const tip = G.roomRatePerSec(zone, cell.idx) * 6 * G.roomTipMult(zone, cell.idx);
        fx.coin('coin', cell.cx, cell.y + 56);
        if (k === 0) {
          const px = COR_CX + (Math.random() * 80 - 40);
          fx.text(px, 334, '+' + G.fmt(tip), '#ffe27a');
        }
      }
    }
    if (zs.counters.sales > lastSales) {
      const d = Math.min(3, zs.counters.sales - lastSales); lastSales = zs.counters.sales;
      const open = lay.stations.filter((c) => (zs.stationLv[c.sid] || 0) > 0);
      for (let k = 0; k < d && open.length; k++) {
        const cell = open[Math.floor(Math.random() * open.length)];
        const sale = G.stationOutputPerSec(zone, cell.sid) * 8 * (1 + 0.15 * (zs.staff.runner - 1));
        fx.coin('cash', cell.cx, cell.y + 26);
        fx.text(cell.cx + 10, cell.y + 20, '+' + G.fmt(sale), '#8ff0b6');
      }
    }
    if (glOk) walkers.forEach((w) => ensureWalkerView(w));
    // update roaming VIP Fan
    if (vipFan) {
      if (glOk && !vipFan.view) { vipFan.view = mkDoodle(5); if (vipFan.view) setAnim(vipFan.view, 'walk'); }
      vipFan.x += vipFan.dir * 38 * dt;
      if ((vipFan.dir > 0 && vipFan.x > W + 24) || (vipFan.dir < 0 && vipFan.x < -24)) {
        vipFan = null; vipNextT = 42 + Math.random() * 20;
      }
    } else {
      vipNextT -= dt;
      if (vipNextT <= 0) {
        // daily cap (8/day): when exhausted the VIP fan stops appearing until the next day
        if (G.vipFansLeft && G.vipFansLeft() <= 0) { vipNextT = 30; }
        else {
          const dir = Math.random() < 0.5 ? 1 : -1;
          vipFan = { x: dir > 0 ? -16 : W + 16, y: 332, dir, view: glOk ? mkDoodle(5) : null };
          if (vipFan.view) setAnim(vipFan.view, 'walk');
        }
      }
    }
    syncWalkers(S, zd, zs, lay);
    updateWalkers(dt, fx);
    fx.update(dt);
    // draw layers
    draw2dFrame(S, zone, zd, zs, lay, dt);
    drawGLFrame(S, zone, zd, zs, lay, dt);
    drawFxFrame(S, zone, zd, zs, lay, dt);
    // First frame has rendered: the loading hint must never linger over the world.
    hideLoading();
  }
  function hideLoading() {
    if (!box) return;
    box.querySelectorAll('.world-loading').forEach((h) => { h.classList.add('hidden'); h.style.display = 'none'; });
  }

  /* ======================================================================
   * PUBLIC API
   * ====================================================================== */
  function buildDom() {
    box = document.createElement('div');
    box.id = 'worldBox'; box.className = 'world-box';
    box.innerHTML = '<canvas id="world2d" width="' + (W * RES) + '" height="' + (H * RES) + '"></canvas>' +
      '<canvas id="worldGL" width="' + (W * RES) + '" height="' + (H * RES) + '"></canvas>' +
      '<canvas id="worldFx" width="' + (W * RES) + '" height="' + (H * RES) + '"></canvas>' +
      '<button class="wb-round wb-collect" id="btnCollectAll" data-act="collectAll" title="Thu tất cả (Space)" aria-label="Thu tất cả"><span>💰</span><i class="wb-badge" id="wbCollectN" hidden>0</i></button>' +
      '<button class="wb-round wb-merge" id="btnMerge" data-act="openWindow" data-win="merge" title="Bàn ghép thiết bị" aria-label="Bàn ghép thiết bị"><span>🧩</span><i class="wb-dot" id="wbMergeDot" hidden></i></button>' +
      '<div class="world-loading">Đang tải sân khấu…</div>';
    cv2d = box.querySelector('#world2d'); cvGL = box.querySelector('#worldGL'); cvFx = box.querySelector('#worldFx');
    ctx2d = cv2d.getContext('2d'); ctxFx = cvFx.getContext('2d');
    cache = document.createElement('canvas'); cache.width = W * RES; cache.height = H * RES; cacheCtx = cache.getContext('2d');
    box.addEventListener('click', onBoxClick);
    // horizontal swipe gesture to switch zones smoothly on mobile
    let swX = 0, swY = 0, swT = 0;
    box.addEventListener('pointerdown', (e) => {
      if (e.target !== box) return;
      swX = e.clientX; swY = e.clientY; swT = performance.now(); box._swiped = false;
    });
    box.addEventListener('pointerup', (e) => {
      if (!swT) return;
      const dx = e.clientX - swX, dy = e.clientY - swY, dt = performance.now() - swT;
      swT = 0;
      if (dt < 550 && Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.45) {
        box._swiped = true;
        if (cbs.onSwipeZone) cbs.onSwipeZone(dx < 0 ? 1 : -1);
      }
    });
  }
  function onBoxClick(e) {
    if (e.target !== box) return; // DOM round buttons handle their own clicks
    if (box._swiped) { box._swiped = false; return; }
    const r = box.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    fx.ripple(x, y, '#ffe27a');
    // Check VIP Fan tap first (generous 34px hit radius!)
    if (vipFan && Math.hypot(x - vipFan.x, y - (vipFan.y - 16)) <= 34) {
      const vx = vipFan.x, vy = vipFan.y - 14;
      vipFan = null; vipNextT = 48 + Math.random() * 20;
      fx.stars(vx, vy, 12);
      fx.coin(G.ZONE_BY_ID[zone].wallet === 'cash' ? 'cash' : 'coin', vx, vy, 7);
      if (cbs.onVipFan) cbs.onVipFan(zone, e);
      return;
    }
    const lay = layoutFor(zone);
    if (y <= ROOMS_BOTTOM + 2) {
      const cell = lay.rooms.find((c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h);
      if (cell) { if (cbs.onRoom) cbs.onRoom(zone, cell.idx, e); return; }
      const l = lay.lounge;
      if (l && x >= l.x && x <= l.x + l.w && y >= l.y && y <= l.y + l.h) { if (cbs.onLounge) cbs.onLounge(zone, e); }
      return;
    }
    if (y >= 332 && y <= 400) { if (cbs.onDesk) cbs.onDesk(zone, e); return; }
    if (y >= 418) {
      const cell = lay.stations.find((c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h);
      if (cell && cbs.onStation) cbs.onStation(zone, cell.sid, e);
    }
  }
  function preloadEnv() {
    ['floor_diamond.webp', 'floor_service.webp', 'door.webp'].forEach((n) => envImg(n));
    ['icon_coin.png', 'OrangeStar.png', 'HeapOfCoins.png'].forEach((n) => uiImg(n));
    const names = ['ROOM1', 'ROOM2', 'ROOM3', 'ROOM4', 'ROOM5', 'ROOM6', 'ROOM7', 'ROOM8', 'SPA', 'prop_room'];
    names.forEach((t) => { for (let l = 1; l <= 5; l++) roomImg(t, l); });
  }

  const World = {
    W, H,
    el: function () { if (!box) buildDom(); return box; },
    stationAnchor(zid, sid) {
      const lay = layoutFor(zid || zone);
      const cell = lay.stations.find((c) => c.sid === sid);
      if (!cell || !box) return { cx: W / 2, topY: 420 };
      const br = box.getBoundingClientRect();
      const pr = document.getElementById('phone').getBoundingClientRect();
      const scale = pr.width / W;
      return {
        cx: cell.cx,
        topY: (br.top - pr.top) / scale + cell.y,
      };
    },
    setZone(zid) { if (zone !== zid) { zone = zid; bgDirty = true; bgSig = ''; structSig = ''; } hideLoading(); },
    setCallbacks(c) { cbs = c || {}; },
    start() {
      if (started) return; started = true; preloadEnv();
      try { if (!spine) spine = root.spine || null; } catch (e) {}
      // canvas labels use the FiraGame webfont — recompose cached text once the font is ready
      try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { bgDirty = true; }); } catch (e) {}
      requestAnimationFrame(frame);
    },
    pulseRoom(idx, burstWallet) {
      const lay = layoutFor(zone); const c = lay.rooms.find((r) => r.idx === idx);
      if (c) { fx.stars(c.cx, c.y + 42, 9); if (burstWallet) fx.coin(burstWallet === 'cash' ? 'cash' : 'coin', c.cx, c.y + 42, 5); }
    },
    pulseStation(sid) { const lay = layoutFor(zone); const c = lay.stations.find((s) => s.sid === sid); if (c) fx.stars(c.cx, c.y + 26, 9); },
    burstCollectAll(wallet) { fx.coin(wallet === 'cash' ? 'cash' : 'coin', COR_CX, 60, 7); },
    spawnVipNow() { vipFan = { x: 180, y: 332, dir: 1, view: glOk ? mkDoodle(5) : null }; if (vipFan.view) setAnim(vipFan.view, 'walk'); },
    sparkleAt(x, y) { fx.stars(x, y, 8); },
    isGL() { return glOk; },
    _debug: function () { return { zone, glOk, glReady, walkers: walkers.size, staffRecep: staffRecep.length, runners: staffRunners.length, data: Object.keys(skData) }; },
    _walkers: function () { const out = []; walkers.forEach((w) => out.push({ uid: w.uid, x: Math.round(w.x * 10) / 10, y: Math.round(w.y * 10) / 10, mode: w.mode, plen: w.path.length, exit: w.exit })); return out; },
  };

  root.World = World;
})(typeof window !== 'undefined' ? window : globalThis);
