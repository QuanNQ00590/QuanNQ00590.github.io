/* Dude vs Winter - handcrafted 2D canvas renderer.
 * Attaches window.DVW.Renderer = { create, resize, render }.
 * World is drawn back-to-front; snow, lighting, frost and minimap are screen-space.
 */
(function () {
  'use strict';

  const DVW = (window.DVW = window.DVW || {});
  const PI = Math.PI;
  const TAU = PI * 2;
  const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

  /* ------------------------------------------------------------------ */
  /* Small utilities                                                     */
  /* ------------------------------------------------------------------ */

  const clamp = (v, a, b) => (v < a ? a : (v > b ? b : v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function firstNum() {
    for (let i = 0; i < arguments.length; i++) {
      const v = arguments[i];
      if (v === null || v === undefined || v === '' || typeof v === 'boolean') continue;
      const n = Number(v);
      if (Number.isFinite(n)) return n;
    }
    return undefined;
  }

  function num(v, fallback) {
    const n = firstNum(v);
    return n === undefined ? fallback : n;
  }

  function norm(v) {
    return String(v == null ? '' : v).toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function rgba(c, a) {
    return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + clamp(a, 0, 1).toFixed(3) + ')';
  }

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h | 0;
  }

  function hash2(x, y, s) {
    let h = Math.imul((x | 0) ^ 0x9e3779b9, 0x85ebca6b) ^
      Math.imul(((y | 0) + 0x7f4a7c15) | 0, 0xc2b2ae35) ^
      Math.imul(((s | 0) + 0x165667b1) | 0, 0x27d4eb2f);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    h ^= h >>> 15;
    return (h >>> 0) / 4294967296;
  }

  function sr(seed, i) { return hash2(seed | 0, i | 0, 73); }

  function ex(e) {
    return firstNum(e && e.x, e && e.pos && e.pos.x, e && e.position && e.position.x, e && e.cx);
  }

  function ey(e) {
    return firstNum(e && e.y, e && e.pos && e.pos.y, e && e.position && e.position.y, e && e.cy);
  }

  function hasCoords(e) { return !!e && typeof e === 'object' && ex(e) !== undefined && ey(e) !== undefined; }

  function seedOf(e, x, y) {
    const v = e && (e.variant !== undefined ? e.variant : (e.seed !== undefined ? e.seed : (e.id !== undefined ? e.id : (e.uid !== undefined ? e.uid : e.name))));
    if (typeof v === 'number' && Number.isFinite(v)) return (v | 0) ^ 17;
    return (hashStr(String(v === undefined ? '' : v)) ^ Math.imul(((x | 0) * 31 + (y | 0) * 17) | 0, 2654435761)) | 0;
  }

  function rawOf(e) {
    if (!e || typeof e !== 'object') return '';
    const keys = ['type', 'kind', 'category', 'entityType', 'subtype', 'buildingType', 'decorationType', 'decoType',
      'placementType', 'species', 'animalType', 'enemyType', 'name', 'building', 'item', 'key'];
    const parts = [];
    for (let i = 0; i < keys.length; i++) {
      const v = e[keys[i]];
      if (typeof v === 'string' || typeof v === 'number') parts.push(v);
    }
    return norm(parts.join(' '));
  }

  function rotationOf(e) {
    const deg = firstNum(e && e.rotationDeg, e && e.angleDeg);
    if (deg !== undefined) return deg * PI / 180;
    return firstNum(e && e.rotation, e && e.rot, e && e.angle, 0);
  }

  function pathRoundRect(ctx, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(Math.abs(r), Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function fillRoundRect(ctx, x, y, w, h, r, fill) {
    pathRoundRect(ctx, x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function circle(ctx, x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, r), 0, TAU);
  }

  function softShadow(ctx, x, y, rx, ry, alpha, tint) {
    if (rx <= 0 || ry <= 0) return;
    const col = tint || '16,30,48';
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, 'rgba(' + col + ',' + (0.95 * alpha).toFixed(3) + ')');
    g.addColorStop(0.58, 'rgba(' + col + ',' + (0.55 * alpha).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + col + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawSparkle(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.globalAlpha = clamp(ctx.globalAlpha * alpha, 0, 1);
    ctx.translate(x, y);
    ctx.fillStyle = color || '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.16, -r * 0.16, r, 0);
    ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r);
    ctx.quadraticCurveTo(-r * 0.16, r * 0.16, -r, 0);
    ctx.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  /* ------------------------------------------------------------------ */
  /* Config / world helpers                                              */
  /* ------------------------------------------------------------------ */

  function getWorldBounds(game) {
    const C = DVW.CONFIG || {};
    const W = DVW.World || {};
    const list = [
      game && game.world, game && game.map, W, C, C.WORLD, C.world, W.WORLD, W.world,
      game && game.worldBounds, game && game.environment, game
    ];
    const wk = ['worldWidth', 'WORLD_WIDTH', 'worldW', 'mapWidth', 'MAP_WIDTH', 'width', 'w', 'WIDTH', 'W'];
    const hk = ['worldHeight', 'WORLD_HEIGHT', 'worldH', 'mapHeight', 'MAP_HEIGHT', 'height', 'h', 'HEIGHT', 'H'];
    let bw, bh;

    for (let i = 0; i < list.length; i++) {
      const src = list[i];
      if (!src || (typeof src !== 'object' && typeof src !== 'function')) continue;
      const b = src.bounds || src.worldBounds || src.size;
      if (b && typeof b === 'object') {
        if (bw === undefined) {
          const n = firstNum(b.width, b.w, (b.maxX !== undefined && b.minX !== undefined) ? b.maxX - b.minX : undefined);
          if (n !== undefined && n > 0) bw = n;
        }
        if (bh === undefined) {
          const n = firstNum(b.height, b.h, (b.maxY !== undefined && b.minY !== undefined) ? b.maxY - b.minY : undefined);
          if (n !== undefined && n > 0) bh = n;
        }
      }
      if (bw === undefined) {
        for (let k = 0; k < wk.length; k++) {
          if (wk[k] in src) {
            const n = firstNum(src[wk[k]]);
            if (n !== undefined && n > 0 && n < 200000) { bw = n; break; }
          }
        }
      }
      if (bh === undefined) {
        for (let k = 0; k < hk.length; k++) {
          if (hk[k] in src) {
            const n = firstNum(src[hk[k]]);
            if (n !== undefined && n > 0 && n < 200000) { bh = n; break; }
          }
        }
      }
      if (bw !== undefined && bh !== undefined) break;
    }

    if ((bw === undefined || bh === undefined) && W && typeof W.getBounds === 'function') {
      try {
        const b = W.getBounds();
        if (b) {
          if (bw === undefined) bw = firstNum(b.width, b.w);
          if (bh === undefined) bh = firstNum(b.height, b.h);
        }
      } catch (err) { /* ignore custom world helper failures */ }
    }

    const w = Math.max(640, Math.round(bw === undefined ? 2400 : bw));
    const h = Math.max(480, Math.round(bh === undefined ? 1600 : bh));
    return { x: 0, y: 0, w: w, h: h, width: w, height: h };
  }

  function isValidPoint(o) {
    return !!o && typeof o === 'object' && ex(o) !== undefined && ey(o) !== undefined;
  }

  function resolveCampfire(game) {
    const direct = [game.campfire, game.campFire, game.world && game.world.campfire, game.base && game.base.campfire,
      game.structures && game.structures.campfire, DVW.CONFIG && DVW.CONFIG.CAMPFIRE, DVW.World && DVW.World.campfire,
      DVW.World && DVW.World.CAMPFIRE];
    for (let i = 0; i < direct.length; i++) {
      if (isValidPoint(direct[i])) return direct[i];
    }
    // Flat campfire constants (e.g. CONFIG.CAMPFIRE_X / CAMPFIRE_Y) are also supported.
    const flatSrc = [game, DVW.CONFIG || {}, DVW.World || {}];
    for (let i = 0; i < flatSrc.length; i++) {
      const src = flatSrc[i];
      const fx = firstNum(src.CAMPFIRE_X, src.campfireX, src.CAMP_FIRE_X);
      const fy = firstNum(src.CAMPFIRE_Y, src.campfireY, src.CAMP_FIRE_Y);
      if (fx !== undefined && fy !== undefined) {
        return { x: fx, y: fy, level: firstNum(src.CAMPFIRE_LEVEL, src.campfireLevel, game.campfireLevel, 1) };
      }
    }
    const lists = [game.entities, game.objects, game.props, game.world && game.world.entities];
    for (let l = 0; l < lists.length; l++) {
      const arr = lists[l];
      if (!Array.isArray(arr)) continue;
      for (let i = 0; i < arr.length; i++) {
        const e = arr[i];
        if (isValidPoint(e) && /camp ?fire|fire ?pit/.test(rawOf(e))) return e;
      }
    }
    return null;
  }

  function resolvePond(game, worldW, worldH, campfire) {
    const direct = [game.pond, game.world && game.world.pond, game.environment && game.environment.pond,
      DVW.CONFIG && DVW.CONFIG.POND, DVW.CONFIG && DVW.CONFIG.pond, DVW.World && DVW.World.pond,
      DVW.World && DVW.World.POND];
    const lists = [game.entities, game.objects, game.world && game.world.entities];
    for (let l = 0; l < lists.length; l++) {
      const arr = lists[l];
      if (!Array.isArray(arr)) continue;
      for (let i = 0; i < arr.length; i++) {
        if (isValidPoint(arr[i]) && /pond|lake|frozen water/.test(rawOf(arr[i]))) direct.push(arr[i]);
      }
    }
    for (let i = 0; i < direct.length; i++) {
      const p = direct[i];
      if (!isValidPoint(p)) continue;
      let rx = firstNum(p.rx, p.radiusX, p.radius, p.r, p.width ? p.width / 2 : undefined, p.w ? p.w / 2 : undefined);
      let ry = firstNum(p.ry, p.radiusY, p.radius, p.r, p.height ? p.height / 2 : undefined, p.h ? p.h / 2 : undefined);
      if (rx === undefined) rx = 210;
      if (ry === undefined) ry = rx * 0.62;
      return {
        x: ex(p), y: ey(p),
        rx: clamp(rx, 70, 650), ry: clamp(ry, 50, 420),
        hole: p.hole || null, holeX: firstNum(p.holeX), holeY: firstNum(p.holeY),
        source: p
      };
    }
    // Flat pond constants (e.g. CONFIG.POND_X / POND_Y / POND_RADIUS) are also supported.
    const flatSources = [DVW.CONFIG || {}, DVW.World || {}, game.pondConfig || {}];
    for (let i = 0; i < flatSources.length; i++) {
      const src = flatSources[i];
      const fx = firstNum(src.POND_X, src.pondX, src.POND_CENTER_X, src.pondCenterX);
      const fy = firstNum(src.POND_Y, src.pondY, src.POND_CENTER_Y, src.pondCenterY);
      if (fx === undefined || fy === undefined) continue;
      const frx = firstNum(src.POND_RX, src.POND_RADIUS_X, src.pondRx, src.POND_RADIUS, src.pondRadius, 210);
      const fry = firstNum(src.POND_RY, src.POND_RADIUS_Y, src.pondRy, src.POND_RADIUS, src.pondRadius, 210 * 0.62);
      return {
        x: fx, y: fy, rx: clamp(frx, 70, 650), ry: clamp(fry, 50, 420),
        hole: null, holeX: firstNum(src.POND_HOLE_X, src.pondHoleX), holeY: firstNum(src.POND_HOLE_Y, src.pondHoleY), source: null
      };
    }
    let fx = worldW * 0.68;
    let fy = worldH * 0.62;
    if (campfire) {
      const cx = ex(campfire), cy = ey(campfire);
      if (Math.hypot(cx - fx, cy - fy) < 280) fx = worldW * 0.28;
    }
    return {
      x: fx, y: fy,
      rx: clamp(worldW * 0.105, 150, 270), ry: clamp(worldH * 0.085, 100, 180),
      hole: null, holeX: undefined, holeY: undefined, source: null
    };
  }

  function isLit(e) {
    if (!e || typeof e !== 'object') return true;
    if (e.lit === false || e.lit === 0 || e.unlit === true || e.burning === false) return false;
    return true;
  }

  function placementRange(type, game, pl) {
    const direct = firstNum(pl && pl.range, pl && pl.effectRadius, pl && pl.radius);
    if (direct !== undefined && direct > 0) return direct;
    const C = DVW.CONFIG || {};
    const W = DVW.World || {};
    const keys = {
      watchtower: ['WATCHTOWER_RANGE', 'WATCHTOWER_RADIUS', 'TOWER_RANGE', 'WATCH_TOWER_RANGE', 'watchtowerRange', 'towerRange'],
      brazier: ['BRAZIER_RANGE', 'BRAZIER_RADIUS', 'WARMTH_RANGE', 'brazierRange'],
      cabin: ['CABIN_RANGE', 'CABIN_RADIUS', 'CABIN_WARMTH_RANGE', 'cabinRange']
    }[type] || [];
    const containers = ['BUILDINGS', 'BUILDING_DEFS', 'BUILDING', 'STRUCTURES', 'DEFS', 'DEFINITIONS', 'RANGES',
      'buildings', 'buildingDefs', 'structures', 'defs'];
    const srcs = [C, W, game && game.config, game && game.buildingDefs];
    for (let s = 0; s < srcs.length; s++) {
      const src = srcs[s];
      if (!src || typeof src !== 'object') continue;
      for (let k = 0; k < keys.length; k++) {
        const n = firstNum(src[keys[k]]);
        if (n !== undefined && n > 0) return n;
      }
      for (let c = 0; c < containers.length; c++) {
        const obj = src[containers[c]];
        if (!obj || typeof obj !== 'object') continue;
        const def = obj[type] || obj[type.replace('_', '')] || (obj[type] && obj[type].range);
        if (def && typeof def === 'object') {
          const n = firstNum(def.range, def.radius, def.effectRadius, def.warmthRange);
          if (n !== undefined && n > 0) return n;
        }
        const alt = firstNum(obj[type + 'Range'], obj[type + 'Radius'], obj[type + '_RANGE'], obj[type + '_RADIUS']);
        if (alt !== undefined && alt > 0) return alt;
      }
    }
    return { watchtower: 380, brazier: 165, cabin: 210 }[type] || 0;
  }

  /* ------------------------------------------------------------------ */
  /* Atmosphere                                                          */
  /* ------------------------------------------------------------------ */

  const ATMO = {
    day: { name: 'day', color: [22, 48, 78], alpha: 0.035, topColor: [255, 255, 255], topAlpha: 0, darkness: 0.03, snowSpeed: 1.0, blood: 0 },
    dusk: { name: 'dusk', color: [72, 33, 74], alpha: 0.4, topColor: [255, 124, 58], topAlpha: 0.16, darkness: 0.72, snowSpeed: 1.25, blood: 0 },
    night: { name: 'night', color: [7, 14, 38], alpha: 0.68, topColor: [14, 26, 62], topAlpha: 0.05, darkness: 1.0, snowSpeed: 1.62, blood: 0 },
    dawn: { name: 'dawn', color: [96, 64, 90], alpha: 0.22, topColor: [255, 176, 148], topAlpha: 0.1, darkness: 0.5, snowSpeed: 1.14, blood: 0 },
    bloodMoon: { name: 'bloodMoon', color: [52, 5, 16], alpha: 0.68, topColor: [168, 12, 28], topAlpha: 0.16, darkness: 1.0, snowSpeed: 2.05, blood: 1 }
  };

  const ATMO_KEYS = [
    { t: 0.0, a: ATMO.dawn }, { t: 0.075, a: ATMO.day }, { t: 0.36, a: ATMO.day },
    { t: 0.46, a: ATMO.dusk }, { t: 0.54, a: ATMO.night }, { t: 0.78, a: ATMO.night },
    { t: 0.88, a: ATMO.dawn }, { t: 1.0, a: ATMO.dawn }
  ];

  function atmoFromString(s) {
    const n = norm(s);
    if (n.indexOf('blood') !== -1) return ATMO.bloodMoon;
    if (n.indexOf('night') !== -1 || n.indexOf('midnight') !== -1) return ATMO.night;
    if (n.indexOf('dusk') !== -1 || n.indexOf('evening') !== -1 || n.indexOf('sunset') !== -1) return ATMO.dusk;
    if (n.indexOf('dawn') !== -1 || n.indexOf('sunrise') !== -1 || n.indexOf('morning') !== -1) return ATMO.dawn;
    if (n.indexOf('day') !== -1 || n.indexOf('noon') !== -1 || n.indexOf('afternoon') !== -1) return ATMO.day;
    return null;
  }

  function interpolateAtmo(cycle) {
    const c = ((cycle % 1) + 1) % 1;
    let a = ATMO_KEYS[0], b = ATMO_KEYS[1];
    for (let i = 0; i < ATMO_KEYS.length - 1; i++) {
      if (c >= ATMO_KEYS[i].t && c <= ATMO_KEYS[i + 1].t) { a = ATMO_KEYS[i]; b = ATMO_KEYS[i + 1]; break; }
    }
    const span = Math.max(0.0001, b.t - a.t);
    const k = clamp((c - a.t) / span, 0, 1);
    if (k <= 0.001 && a.a === b.a) return a.a;
    if (k >= 0.999 && a.a === b.a) return b.a;
    const A = a.a, B = b.a;
    return {
      name: k < 0.5 ? A.name : B.name,
      color: [Math.round(lerp(A.color[0], B.color[0], k)), Math.round(lerp(A.color[1], B.color[1], k)), Math.round(lerp(A.color[2], B.color[2], k))],
      alpha: lerp(A.alpha, B.alpha, k),
      topColor: [Math.round(lerp(A.topColor[0], B.topColor[0], k)), Math.round(lerp(A.topColor[1], B.topColor[1], k)), Math.round(lerp(A.topColor[2], B.topColor[2], k))],
      topAlpha: lerp(A.topAlpha, B.topAlpha, k),
      darkness: lerp(A.darkness, B.darkness, k),
      snowSpeed: lerp(A.snowSpeed, B.snowSpeed, k),
      blood: lerp(A.blood, B.blood, k)
    };
  }

  function resolveAtmosphere(game, t) {
    const bmFlag = game.bloodMoon;
    if (bmFlag === true || (typeof bmFlag === 'number' && bmFlag > 0) || (bmFlag && typeof bmFlag === 'object' && bmFlag.active !== false) ||
      game.isBloodMoon === true || game.bloodMoonActive === true || game.bloodMoonTimer > 0 || game.bloodMoonTime > 0 ||
      game.isBloodMoonActive === true || game.event === 'bloodMoon' || game.event === 'blood_moon' ||
      game.weather && (game.weather.bloodMoon === true || game.weather === 'bloodMoon' || game.weather === 'blood_moon')) return ATMO.bloodMoon;

    const phaseCandidates = [game.phase, game.timeOfDay, game.dayPhase, game.atmosphere, game.timePhase,
      game.world && game.world.phase, game.environment && game.environment.phase, game.weather && game.weather.phase];
    for (let i = 0; i < phaseCandidates.length; i++) {
      if (typeof phaseCandidates[i] === 'string' && phaseCandidates[i].trim()) {
        const a = atmoFromString(phaseCandidates[i]);
        if (a) return a;
      }
    }
    if (game.isNight === true || game.night === true) return ATMO.night;
    if (game.isDusk === true || game.evening === true) return ATMO.dusk;
    if (game.isDawn === true || game.morning === true) return ATMO.dawn;
    if (game.isDay === true || game.daylight === true) return ATMO.day;

    let cycle;
    const clocks = [game.clock, game.timeString, game.world && game.world.clock];
    for (let i = 0; i < clocks.length; i++) {
      if (typeof clocks[i] === 'string') {
        const m = /^\s*(\d{1,2})(?::(\d{2}))?/.exec(clocks[i]);
        if (m) {
          const hr = (Number(m[1]) % 24) + Number(m[2] || 0) / 60;
          cycle = (((hr / 24) - 0.25) + 1) % 1;
          break;
        }
      }
    }

    if (cycle === undefined) {
      const tod = firstNum(game.timeOfDay, game.world && game.world.timeOfDay);
      if (tod !== undefined) cycle = tod > 1 ? ((((tod % 24) / 24) - 0.25) + 1) % 1 : ((tod % 1) + 1) % 1;
    }
    if (cycle === undefined) {
      const hour = firstNum(game.hour, game.clockHour, game.timeOfDayHours);
      if (hour !== undefined) cycle = ((((hour % 24) / 24) - 0.25) + 1) % 1;
    }
    if (cycle === undefined) {
      const prog = firstNum(game.dayProgress, game.dayCycle, game.cycleProgress, game.dayPercent,
        game.dayPhase, game.timePhase, game.cycle, game.dayTime,
        game.environment && game.environment.dayProgress, game.world && game.world.dayProgress);
      if (prog !== undefined) cycle = ((prog % 1) + 1) % 1;
    }
    if (cycle === undefined) {
      const ph = firstNum(game.phase);
      if (ph !== undefined) {
        if (Number.isInteger(ph) && ph >= 0 && ph <= 3) return [ATMO.day, ATMO.dusk, ATMO.night, ATMO.dawn][ph];
        cycle = ((ph % 1) + 1) % 1;
      }
    }
    if (cycle === undefined) {
      const hour = new Date().getHours();
      // If the game does not own a clock, stay in a pleasant late-morning daylight.
      cycle = clamp(0.2 + Math.sin(hour * 0.1) * 0.02, 0.08, 0.34);
    }
    return interpolateAtmo(cycle);
  }

  /* ------------------------------------------------------------------ */
  /* Snow particles / lifecycle                                          */
  /* ------------------------------------------------------------------ */

  function makeSnow(w, h) {
    const arr = [];
    for (let i = 0; i < 110; i++) {
      const layer = Math.random();
      const r = lerp(0.85, 3.1, layer * layer);
      arr.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: r,
        speed: lerp(24, 78, layer),
        drift: -(7 + Math.random() * 20) * (0.55 + layer * 0.6),
        sway: 7 + Math.random() * 22,
        swayFreq: 0.7 + Math.random() * 1.4,
        phase: Math.random() * TAU,
        alpha: lerp(0.38, 0.9, layer),
        layer: layer
      });
    }
    return arr;
  }

  function create(canvas) {
    const doc = (canvas && canvas.ownerDocument) || document;
    const cw = firstNum(canvas && canvas.width), ch = firstNum(canvas && canvas.height);
    const w = Math.max(1, Math.floor(cw && cw > 0 ? cw : num(canvas && canvas.clientWidth, 1280)));
    const h = Math.max(1, Math.floor(ch && ch > 0 ? ch : num(canvas && canvas.clientHeight, 720)));
    const lightCanvas = doc.createElement('canvas');
    lightCanvas.width = w;
    lightCanvas.height = h;
    const renderer = {
      canvas: canvas,
      ctx: canvas.getContext('2d'),
      width: w,
      height: h,
      lightCanvas: lightCanvas,
      lightCtx: lightCanvas.getContext('2d'),
      snowParticles: makeSnow(w, h),
      time: 0,
      frame: 0,
      camera: { x: 0, y: 0, shakeX: 0, shakeY: 0 },
      view: { x: 0, y: 0 },
      minimap: { size: 150, margin: 16, top: 92 },
      frostCanvas: null,
      frostW: 0,
      frostH: 0
    };
    return renderer;
  }

  function resize(renderer, w, h) {
    if (!renderer) return;
    const nw = Math.max(1, Math.round(num(w, num(renderer.canvas && renderer.canvas.clientWidth, num(renderer.width, 1280)))));
    const nh = Math.max(1, Math.round(num(h, num(renderer.canvas && renderer.canvas.clientHeight, num(renderer.height, 720)))));
    const oldW = Math.max(1, num(renderer.width, nw));
    const oldH = Math.max(1, num(renderer.height, nh));
    renderer.width = nw;
    renderer.height = nh;
    if (renderer.canvas) {
      if (renderer.canvas.width !== nw) renderer.canvas.width = nw;
      if (renderer.canvas.height !== nh) renderer.canvas.height = nh;
    }
    if (renderer.lightCanvas) {
      if (renderer.lightCanvas.width !== nw) renderer.lightCanvas.width = nw;
      if (renderer.lightCanvas.height !== nh) renderer.lightCanvas.height = nh;
      if (renderer.lightCtx) renderer.lightCtx.setTransform(1, 0, 0, 1, 0, 0);
    }
    if (renderer.ctx) renderer.ctx.setTransform(1, 0, 0, 1, 0, 0);
    const sx = nw / oldW, sy = nh / oldH;
    if (Array.isArray(renderer.snowParticles)) {
      for (let i = 0; i < renderer.snowParticles.length; i++) {
        const p = renderer.snowParticles[i];
        p.x = ((p.x * sx) % nw + nw) % nw;
        p.y = ((p.y * sy) % nh + nh) % nh;
      }
    }
    renderer.frostCanvas = null;
    renderer.frostW = 0;
    renderer.frostH = 0;
    return renderer;
  }

  /* ------------------------------------------------------------------ */
  /* Main render                                                         */
  /* ------------------------------------------------------------------ */

  function render(renderer, game, dt) {
    if (!renderer || !renderer.ctx) return;
    game = game || {};
    const ctx = renderer.ctx;
    const w = Math.max(1, num(renderer.width, num(renderer.canvas && renderer.canvas.width, 1)));
    const h = Math.max(1, num(renderer.height, num(renderer.canvas && renderer.canvas.height, 1)));

    if (renderer.lightCanvas && (renderer.lightCanvas.width !== w || renderer.lightCanvas.height !== h)) {
      resize(renderer, w, h);
    }
    if (!renderer.lightCanvas) {
      const doc = renderer.canvas.ownerDocument || document;
      renderer.lightCanvas = doc.createElement('canvas');
      renderer.lightCanvas.width = w;
      renderer.lightCanvas.height = h;
      renderer.lightCtx = renderer.lightCanvas.getContext('2d');
    }
    if (!Array.isArray(renderer.snowParticles)) renderer.snowParticles = makeSnow(w, h);

    const step = clamp(num(dt, 1 / 60), 0, 0.1);
    renderer.time += step;
    renderer.frame++;
    const t = renderer.time;

    const bounds = getWorldBounds(game);
    const worldW = bounds.w, worldH = bounds.h;
    const player = (game.player && typeof game.player === 'object') ? game.player : {};
    const px = firstNum(player.x, player.pos && player.pos.x, player.position && player.position.x, worldW / 2);
    const py = firstNum(player.y, player.pos && player.pos.y, player.position && player.position.y, worldH / 2);

    // Camera: follow the Dude, clamp to the world, then shake in screen pixels.
    const camX = axisCamera(px, worldW, w);
    const camY = axisCamera(py, worldH, h);
    const shake = computeShake(game, t);
    renderer.camera.x = camX;
    renderer.camera.y = camY;
    renderer.camera.shakeX = shake.x;
    renderer.camera.shakeY = shake.y;
    const viewX = camX - shake.x;
    const viewY = camY - shake.y;
    renderer.view.x = viewX;
    renderer.view.y = viewY;

    const atmo = resolveAtmosphere(game, t);
    const campfire = resolveCampfire(game);
    const pond = resolvePond(game, worldW, worldH, campfire);
    const drawables = collectDrawables(game, player, campfire);

    // 1) Clear and establish the world-space camera transform.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'none';
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0b1a2c';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(-viewX, -viewY);

    // 2) Snowy terrain and pond.
    drawTerrain(ctx, game, worldW, worldH, viewX, viewY, w, h, t, campfire, pond, player, bounds);

    // 3) Y-sorted entities.
    for (let i = 0; i < drawables.length; i++) {
      const d = drawables[i];
      const x = ex(d.e), y = ey(d.e);
      if (x < viewX - 300 || x > viewX + w + 300 || y < viewY - 360 || y > viewY + h + 260) continue;
      if (d.kind === 'tree') drawTree(ctx, d.e, t);
      else if (d.kind === 'rock') drawRock(ctx, d.e, t);
      else if (d.kind === 'campfire') drawCampfire(ctx, d.e, t, game);
      else if (d.kind === 'building' || d.kind === 'decoration') drawStructure(ctx, d.e, d.kind, d.subtype, t, game);
      else if (d.kind === 'mitts') drawMitts(ctx, d.e, t, player, px, py);
      else if (d.kind === 'player') drawPlayer(ctx, d.e, t, game, px, py);
      else if (d.kind === 'enemy' || d.kind === 'wildlife') drawCreature(ctx, d.e, d.kind, t, px, py);
    }

    // 4) Projectiles, particles and floating combat text.
    drawProjectiles(ctx, game, t, viewX, viewY, w, h);
    drawParticles(ctx, game, t, viewX, viewY, w, h);
    drawFloatingTexts(ctx, game, t, viewX, viewY, w, h);

    // 5) Placement ghost.
    drawPlacement(ctx, game, player, px, py, t);

    ctx.restore();

    // 6) Dynamic lighting overlay.
    const lights = collectLights(drawables, player, t);
    drawLighting(renderer, ctx, atmo, lights, viewX, viewY, w, h, t, game);

    // 7) Screen-space snow and low-warmth frost.
    updateAndDrawSnow(renderer, ctx, w, h, step, t, atmo);
    drawFrost(renderer, ctx, w, h, game, player, t);

    // 8) Minimap.
    drawMinimap(ctx, w, h, game, drawables, worldW, worldH, campfire, pond, px, py, t, atmo);
  }

  function axisCamera(center, world, view) {
    if (world <= view) return (world - view) / 2;
    return clamp(center - view / 2, 0, world - view);
  }

  function computeShake(game, t) {
    if (!game || game.mode !== 'playing') return { x: 0, y: 0 };
    // Screen shake is strictly timer-gated: once shakeTime is gone it can never shake again.
    if (typeof game.shakeTime !== 'number' || !(game.shakeTime > 0)) return { x: 0, y: 0 };
    let s = game.shake;
    if (s && typeof s === 'object') {
      s = firstNum(s.intensity, s.amount, s.magnitude, s.amplitude, s.power, s.trauma, 0);
    }
    if (typeof s !== 'number' || !isFinite(s) || s <= 0) s = game.screenShake;
    if ((typeof s !== 'number' || !isFinite(s) || s <= 0) && game.camera) s = game.camera.shake;
    if (typeof s !== 'number' || !isFinite(s) || s <= 0) return { x: 0, y: 0 };
    const dur = Math.max(0.01, Number(game.shakeDuration) || 0.2);
    const ratio = clamp(game.shakeTime / dur, 0, 1);
    const amp = Math.min(5, Math.max(0, s)) * ratio;
    if (!(amp > 0)) return { x: 0, y: 0 };
    return { x: Math.sin(t * 93.1) * amp, y: Math.cos(t * 81.7) * amp * 0.8 };
  }

  /* ------------------------------------------------------------------ */
  /* Terrain                                                             */
  /* ------------------------------------------------------------------ */

  function drawTerrain(ctx, game, worldW, worldH, viewX, viewY, w, h, t, campfire, pond, player, bounds) {
    const vx0 = Math.max(0, viewX), vy0 = Math.max(0, viewY);
    const vx1 = Math.min(worldW, viewX + w), vy1 = Math.min(worldH, viewY + h);
    if (vx1 <= vx0 || vy1 <= vy0) return;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, worldW, worldH);
    ctx.clip();

    // Base snow colour requested by the design: #e8f1f8.
    ctx.fillStyle = '#e8f1f8';
    ctx.fillRect(0, 0, worldW, worldH);
    const base = ctx.createLinearGradient(viewX, viewY, viewX + w, viewY + h);
    base.addColorStop(0, 'rgba(244,250,255,0.74)');
    base.addColorStop(0.45, 'rgba(232,241,248,0.18)');
    base.addColorStop(1, 'rgba(203,224,240,0.62)');
    ctx.fillStyle = base;
    ctx.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0);

    // Subtle grid of wind-sculpted snowdrifts, determined per cell (no flicker).
    const cell = 220;
    const gx0 = Math.floor(vx0 / cell), gx1 = Math.floor((vx1 - 0.001) / cell);
    const gy0 = Math.floor(vy0 / cell), gy1 = Math.floor((vy1 - 0.001) / cell);
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const cellTint = hash2(gx, gy, 4);
        if (cellTint > 0.56) {
          ctx.fillStyle = 'rgba(255,255,255,' + (0.035 + (cellTint - 0.56) * 0.16).toFixed(3) + ')';
          ctx.fillRect(gx * cell, gy * cell, cell, cell);
        } else if (cellTint < 0.24) {
          ctx.fillStyle = 'rgba(180,206,227,' + (0.035 + cellTint * 0.14).toFixed(3) + ')';
          ctx.fillRect(gx * cell, gy * cell, cell, cell);
        }
        // Very faint crust seams keep the grid readable without looking mechanical.
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.fillRect(gx * cell, gy * cell, cell, 1);
        ctx.fillRect(gx * cell, gy * cell, 1, cell);

        for (let k = 0; k < 2; k++) {
          const s = k * 19 + 5;
          const cx = gx * cell + (0.14 + 0.72 * hash2(gx, gy, s)) * cell;
          const cy = gy * cell + (0.16 + 0.68 * hash2(gx, gy, s + 1)) * cell;
          const len = 32 + 58 * hash2(gx, gy, s + 2);
          const th = 6 + 7 * hash2(gx, gy, s + 3);
          const rot = (hash2(gx, gy, s + 4) - 0.5) * 0.9;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot);
          // Cool hollow under the drift.
          ctx.fillStyle = 'rgba(154,185,211,0.17)';
          ctx.beginPath();
          ctx.ellipse(2, th * 0.62, len, th * 0.72, 0, 0, TAU);
          ctx.fill();
          // Sunlit crest.
          const sg = ctx.createLinearGradient(0, -th, 0, th);
          sg.addColorStop(0, 'rgba(255,255,255,0.62)');
          sg.addColorStop(0.55, 'rgba(250,253,255,0.26)');
          sg.addColorStop(1, 'rgba(250,253,255,0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.moveTo(-len, 0);
          ctx.quadraticCurveTo(-len * 0.35, -th, len * 0.16, -th * 0.72);
          ctx.quadraticCurveTo(len * 0.78, -th * 0.45, len, 0);
          ctx.quadraticCurveTo(len * 0.35, th * 0.9, -len * 0.4, th * 0.55);
          ctx.quadraticCurveTo(-len * 0.8, th * 0.35, -len, 0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.38)';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(-len * 0.86, -1.5);
          ctx.quadraticCurveTo(-len * 0.3, -th * 0.95, len * 0.12, -th * 0.7);
          ctx.stroke();
          ctx.restore();
        }

        // Sparse twinkling snow crystals.
        for (let k = 0; k < 2; k++) {
          const s = 47 + k * 11;
          const hx = hash2(gx, gy, s);
          if (hx < 0.38) continue;
          const sx = gx * cell + hash2(gx, gy, s + 1) * cell;
          const sy = gy * cell + hash2(gx, gy, s + 2) * cell;
          const tw = 0.55 + 0.35 * Math.sin(t * 1.8 + gx * 1.7 + gy * 2.3 + k);
          drawSparkle(ctx, sx, sy, 2.4 + hx * 2.2, k === 0 ? '#ffffff' : '#d8efff', tw);
        }
      }
    }

    // Packed earth and boot marks around the campfire.
    if (campfire) {
      drawCampfireClearing(ctx, campfire, t);
      const cx = ex(campfire), cy = ey(campfire);
      if (pond) {
        const hx = pond.x + pond.rx * 0.18, hy = pond.y + pond.ry * 0.12;
        drawFootprintTrail(ctx, cx, cy, hx, hy, 118, Math.hypot(hx - cx, hy - cy) - Math.min(pond.rx, pond.ry) * 0.72, 0.26);
      } else {
        drawFootprintTrail(ctx, cx, cy, cx + 360, cy + 250, 122, 250, 0.2);
      }
    }

    // Frozen pond, reeds, cracks and fishing hole.
    if (pond) drawPond(ctx, pond, game, player, t);

    // Subtle icy frame inside the world bounds.
    ctx.strokeStyle = 'rgba(135,170,203,0.28)';
    ctx.lineWidth = 16;
    ctx.strokeRect(8, 8, worldW - 16, worldH - 16);
    ctx.strokeStyle = 'rgba(255,255,255,0.34)';
    ctx.lineWidth = 2;
    ctx.strokeRect(17, 17, worldW - 34, worldH - 34);

    ctx.restore();
  }

  function drawCampfireClearing(ctx, campfire, t) {
    const x = ex(campfire), y = ey(campfire);
    const seed = seedOf(campfire, x, y);
    const level = clamp(num(firstNum(campfire.level, campfire.upgradeLevel, campfire.tier, 1), 1), 1, 8);
    const radius = 112 + (level - 1) * 11;
    ctx.save();
    const g = ctx.createRadialGradient(x, y + 5, 8, x, y + 5, radius);
    g.addColorStop(0, 'rgba(117,96,77,0.55)');
    g.addColorStop(0.38, 'rgba(148,127,102,0.42)');
    g.addColorStop(0.72, 'rgba(177,157,131,0.2)');
    g.addColorStop(1, 'rgba(190,172,148,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y + 5, radius, radius * 0.72, 0, 0, TAU);
    ctx.fill();

    // Irregular scuffed patches.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + sr(seed, i) * 0.5;
      const r = radius * (0.24 + sr(seed, i + 20) * 0.5);
      const px = x + Math.cos(a) * r, py = y + 5 + Math.sin(a) * r * 0.62;
      ctx.fillStyle = i % 2 ? 'rgba(114,94,74,0.15)' : 'rgba(165,146,121,0.17)';
      ctx.beginPath();
      ctx.ellipse(px, py, 16 + sr(seed, i + 40) * 20, 8 + sr(seed, i + 60) * 8, a, 0, TAU);
      ctx.fill();
    }
    // Ash bed (the fire's own shadow sits over this).
    ctx.fillStyle = 'rgba(58,48,42,0.34)';
    ctx.beginPath();
    ctx.ellipse(x, y + 3, 52, 19, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(35,30,28,0.24)';
    ctx.beginPath();
    ctx.ellipse(x, y + 3, 30, 11, 0, 0, TAU);
    ctx.fill();

    // Scattered boot prints pressed into the thawed ground.
    const prints = [[-82, 24, 0.5], [-68, 45, 0.7], [86, 30, 2.1], [72, 48, 2.3], [-18, 70, 1.5], [28, 66, 1.7],
      [72, -38, 3.4], [46, -60, 3.6], [-70, -38, 5.4], [-42, -56, 5.6]];
    for (let i = 0; i < prints.length; i++) {
      const p = prints[i];
      drawFootprint(ctx, x + p[0], y + p[1], p[2] + Math.sin(t * 0.4 + i) * 0.01, 0.9, 0.26);
    }
    ctx.restore();
  }

  function drawFootprint(ctx, x, y, angle, scale, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(46,62,82,' + alpha.toFixed(3) + ')';
    ctx.beginPath();
    ctx.ellipse(0, -1.5, 3.3, 5.6, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 4.8, 2.4, 2.9, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawFootprintTrail(ctx, x1, y1, x2, y2, startDist, endDist, alpha) {
    const dx = x2 - x1, dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < 120 || endDist <= startDist + 30) return;
    const ux = dx / dist, uy = dy / dist;
    const dir = Math.atan2(dy, dx) - PI / 2;
    let i = 0;
    for (let d = startDist; d < endDist; d += 29, i++) {
      const side = (i % 2 ? 1 : -1) * (5 + sr(991, i) * 2.5);
      const px = x1 + ux * d - uy * side;
      const py = y1 + uy * d + ux * side;
      const fade = clamp(Math.min((d - startDist) / 45, (endDist - d) / 45 + 0.25), 0.2, 1);
      drawFootprint(ctx, px, py, dir + (sr(992, i) - 0.5) * 0.24, 0.92, alpha * fade);
    }
  }

  function drawIceCrack(ctx, x, y, angle, len, seed, alpha) {
    const pts = [[x, y]];
    let a = angle, px = x, py = y;
    for (let i = 1; i <= 6; i++) {
      a += (sr(seed, i) - 0.5) * 0.72;
      px += Math.cos(a) * len / 6;
      py += Math.sin(a) * len / 6;
      pts.push([px, py]);
    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(42,96,138,' + alpha.toFixed(3) + ')';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) { if (i) ctx.lineTo(pts[i][0], pts[i][1]); else ctx.moveTo(pts[i][0], pts[i][1]); }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,' + (alpha * 0.9).toFixed(3) + ')';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const X = pts[i][0] + 0.9, Y = pts[i][1] - 0.7;
      if (i) ctx.lineTo(X, Y); else ctx.moveTo(X, Y);
    }
    ctx.stroke();
    const branches = [[2, 1], [4, -1]];
    for (let k = 0; k < branches.length; k++) {
      const base = pts[branches[k][0]];
      if (!base) continue;
      let ba = a + branches[k][1] * (0.62 + sr(seed, 20 + k) * 0.35);
      let bx = base[0], by = base[1];
      ctx.strokeStyle = 'rgba(48,106,146,' + (alpha * 0.8).toFixed(3) + ')';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      for (let j = 0; j < 3; j++) {
        ba += (sr(seed, 30 + k * 5 + j) - 0.5) * 0.7;
        bx += Math.cos(ba) * len * 0.12;
        by += Math.sin(ba) * len * 0.12;
        ctx.lineTo(bx, by);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function isFishingNow(game, player) {
    const f = game.fishing;
    if (f === true) return true;
    if (f && typeof f === 'object') {
      if (f.active === true || f.isFishing === true || f.fishing === true) return true;
      if (typeof f.state === 'string' && f.state.toLowerCase().indexOf('fish') !== -1) return true;
    }
    if (game.isFishing === true) return true;
    if (player && (player.fishing === true || norm(player.state).indexOf('fish') !== -1 || norm(player.action).indexOf('fish') !== -1)) return true;
    return false;
  }

  function resolveHole(pond, game) {
    const f = (game.fishing && typeof game.fishing === 'object') ? game.fishing : {};
    const h = (pond.hole && typeof pond.hole === 'object') ? pond.hole : f.hole;
    const x = firstNum(h && h.x, pond.holeX, f.holeX, h && h.worldX, pond.x + pond.rx * 0.42);
    const y = firstNum(h && h.y, pond.holeY, f.holeY, h && h.worldY, pond.y + pond.ry * 0.16);
    return {
      x: x, y: y,
      rx: clamp(firstNum(h && h.rx, pond.rx * 0.13, 24), 16, 38),
      ry: clamp(firstNum(h && h.ry, pond.ry * 0.17, 16), 11, 26)
    };
  }

  function drawPond(ctx, pond, game, player, t) {
    const x = pond.x, y = pond.y, rx = pond.rx, ry = pond.ry;
    const seed = 3301;
    ctx.save();

    // Raised snow bank around the ice.
    ctx.fillStyle = 'rgba(112,146,178,0.2)';
    ctx.beginPath();
    ctx.ellipse(x + 5, y + 8, rx + 13, ry + 10, 0, 0, TAU);
    ctx.fill();
    const bank = ctx.createLinearGradient(x, y - ry - 14, x, y + ry + 14);
    bank.addColorStop(0, '#ffffff');
    bank.addColorStop(0.55, '#edf6fc');
    bank.addColorStop(1, '#c6dcec');
    ctx.fillStyle = bank;
    ctx.beginPath();
    ctx.ellipse(x, y, rx + 15, ry + 12, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(143,177,207,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Frozen surface.
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.clip();
    const ice = ctx.createLinearGradient(x - rx, y - ry, x + rx, y + ry);
    ice.addColorStop(0, '#d9f4fb');
    ice.addColorStop(0.3, '#a9dff2');
    ice.addColorStop(0.68, '#7fc5e6');
    ice.addColorStop(1, '#5ba6d2');
    ctx.fillStyle = ice;
    ctx.fillRect(x - rx - 4, y - ry - 4, rx * 2 + 8, ry * 2 + 8);

    // Sky reflection sweeping across the top-left.
    const refl = ctx.createRadialGradient(x - rx * 0.28, y - ry * 0.42, 4, x - rx * 0.28, y - ry * 0.42, rx * 0.8);
    refl.addColorStop(0, 'rgba(255,255,255,0.5)');
    refl.addColorStop(0.45, 'rgba(230,248,255,0.2)');
    refl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = refl;
    ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
    // Distant pine reflections along the lower shore.
    for (let i = 0; i < 7; i++) {
      const px = x - rx * 0.72 + i * rx * 0.24 + sr(seed, i) * 18;
      const py = y + ry * (0.42 + sr(seed, i + 9) * 0.22);
      ctx.fillStyle = 'rgba(32,88,97,0.09)';
      ctx.beginPath();
      ctx.ellipse(px, py, 20 + sr(seed, i + 3) * 16, 9 + sr(seed, i + 4) * 8, 0.08, 0, TAU);
      ctx.fill();
    }
    // Glossy ice streaks.
    ctx.lineCap = 'round';
    const streaks = [[-0.48, -0.34, 0.34, 0.07, -0.07], [-0.1, 0.36, 0.28, 0.055, 0.04], [0.18, -0.5, 0.2, 0.045, -0.1], [-0.62, 0.14, 0.18, 0.04, 0.12]];
    for (let i = 0; i < streaks.length; i++) {
      const s = streaks[i];
      ctx.strokeStyle = 'rgba(255,255,255,0.27)';
      ctx.lineWidth = Math.max(2, ry * 0.028);
      ctx.beginPath();
      ctx.ellipse(x + rx * s[0], y + ry * s[1], rx * s[2], ry * s[3], s[4], PI, TAU);
      ctx.stroke();
    }
    // Wind-blown powder patches hugging the shore.
    const powder = [[-0.7, -0.45, 0.24, 0.15], [0.62, -0.5, 0.25, 0.14], [0.7, 0.35, 0.22, 0.16], [-0.55, 0.55, 0.28, 0.16], [0.06, -0.8, 0.2, 0.12]];
    for (let i = 0; i < powder.length; i++) {
      const p = powder[i];
      ctx.fillStyle = 'rgba(248,252,255,0.6)';
      ctx.beginPath();
      ctx.ellipse(x + rx * p[0], y + ry * p[1], rx * p[2], ry * p[3], -0.12 + i * 0.08, 0, TAU);
      ctx.fill();
    }
    // Cracks.
    drawIceCrack(ctx, x - rx * 0.52, y - ry * 0.12, -0.3, rx * 0.48, 11, 0.62);
    drawIceCrack(ctx, x + rx * 0.06, y + ry * 0.1, 0.55, rx * 0.42, 27, 0.55);
    drawIceCrack(ctx, x + rx * 0.26, y - ry * 0.42, 2.3, rx * 0.3, 51, 0.5);
    drawIceCrack(ctx, x - rx * 0.2, y + ry * 0.42, -0.55, rx * 0.26, 83, 0.45);
    ctx.restore();

    // Inner rim highlight.
    ctx.strokeStyle = 'rgba(232,248,255,0.8)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(x, y, rx - 1.5, ry - 1.5, 0, 0, TAU);
    ctx.stroke();

    // Reeds at the shoreline.
    drawReeds(ctx, pond, t);

    // Dark fishing hole.
    const hole = resolveHole(pond, game);
    const fishing = isFishingNow(game, player);
    ctx.save();
    ctx.fillStyle = 'rgba(236,250,255,0.9)';
    ctx.beginPath();
    ctx.ellipse(hole.x, hole.y, hole.rx + 4.5, hole.ry + 4, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(136,186,219,0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const water = ctx.createRadialGradient(hole.x - hole.rx * 0.2, hole.y - hole.ry * 0.25, 1, hole.x, hole.y, hole.rx * 1.1);
    water.addColorStop(0, '#145684');
    water.addColorStop(0.5, '#0b365c');
    water.addColorStop(1, '#04172d');
    ctx.fillStyle = water;
    ctx.beginPath();
    ctx.ellipse(hole.x, hole.y, hole.rx, hole.ry, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(8,28,48,0.8)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Silver sliver of reflected sky in the open water.
    ctx.strokeStyle = 'rgba(166,224,250,0.42)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(hole.x - hole.rx * 0.14, hole.y - hole.ry * 0.1, hole.rx * 0.54, hole.ry * 0.48, -0.1, PI * 1.05, PI * 1.62);
    ctx.stroke();

    if (fishing) {
      // Expanding ripples and a bobbing float.
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.72 + i / 3) % 1;
        ctx.strokeStyle = 'rgba(157,229,255,' + ((1 - ph) * 0.68).toFixed(3) + ')';
        ctx.lineWidth = 1.7 - ph * 0.5;
        ctx.beginPath();
        ctx.ellipse(hole.x, hole.y, hole.rx * (0.36 + ph * 0.92), hole.ry * (0.36 + ph * 1.0), 0, 0, TAU);
        ctx.stroke();
      }
      const bob = Math.sin(t * 5.2) * 1.5;
      const bx = hole.x, by = hole.y + bob;
      // Line from the Dude's hands to the float.
      if (player && hasCoords(player)) {
        const handX = ex(player), handY = ey(player) - 30;
        const cx = lerp(handX, bx, 0.55), cy = Math.min(handY, by) - 26;
        ctx.strokeStyle = 'rgba(240,248,255,0.66)';
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(handX, handY);
        ctx.quadraticCurveTo(cx, cy, bx, by - 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#f9fbfc';
      ctx.beginPath();
      ctx.ellipse(bx, by + 1.8, 3.7, 2.7, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#e0423f';
      ctx.beginPath();
      ctx.arc(bx, by, 2.9, PI, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(8,20,32,0.65)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(bx, by, 2.9, PI, TAU);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(170,226,250,' + (0.22 + 0.12 * Math.sin(t * 1.6)).toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(hole.x - hole.rx * 0.16, hole.y - hole.ry * 0.08, hole.rx * 0.28, hole.ry * 0.2, -0.2, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawReeds(ctx, pond, t) {
    const clusters = [
      { a: 0.52, n: 5 }, { a: 2.24, n: 4 }, { a: 3.08, n: 3 },
      { a: 3.86, n: 5 }, { a: 5.16, n: 4 }, { a: 5.78, n: 3 }
    ];
    ctx.save();
    ctx.lineCap = 'round';
    for (let c = 0; c < clusters.length; c++) {
      const cl = clusters[c];
      for (let k = 0; k < cl.n; k++) {
        const a = cl.a + (k - (cl.n - 1) / 2) * 0.052 + (sr(500 + c, k) - 0.5) * 0.03;
        const bx = pond.x + Math.cos(a) * (pond.rx + 2) + (sr(510 + c, k) - 0.5) * 9;
        const by = pond.y + Math.sin(a) * (pond.ry + 3) + (sr(520 + c, k) - 0.5) * 6;
        const h = 26 + sr(530 + c, k) * 40;
        const sway = Math.sin(t * 1.45 + c * 1.7 + k * 0.6) * 4.2;
        ctx.strokeStyle = k % 2 ? '#7f8344' : '#9c874a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx + sway * 0.25, by - h * 0.55, bx + sway, by - h);
        ctx.stroke();
        // Narrow blade leaf.
        ctx.strokeStyle = 'rgba(104,124,62,0.86)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(bx, by - 3);
        ctx.quadraticCurveTo(bx - 7 + sway * 0.4, by - h * 0.6, bx - 12 + sway * 1.3, by - h * 0.82);
        ctx.stroke();
        if (k % 2 === 0) {
          // Cattail with a little snow cap.
          ctx.save();
          ctx.translate(bx + sway, by - h + 3);
          ctx.rotate(sway * 0.03);
          fillRoundRect(ctx, -2.7, -11, 5.4, 17, 2.7, '#6c4729');
          ctx.fillStyle = 'rgba(255,220,170,0.28)';
          ctx.beginPath();
          ctx.ellipse(-0.9, -5, 1, 6, 0, 0, TAU);
          ctx.fill();
          ctx.fillStyle = '#f7fbff';
          ctx.beginPath();
          ctx.ellipse(0, -11, 3.1, 2.3, 0, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /* Entity collection and sorting                                       */
  /* ------------------------------------------------------------------ */

  function structureType(e) {
    const raw = rawOf(e);
    if (!raw) return null;
    if (/watch ?tower|watchtower|lookout|tower/.test(raw)) return 'watchtower';
    if (/brazier|fire ?bowl|fire ?basket/.test(raw)) return 'brazier';
    if (/cook(ing)? ?spit|cook ?pot|cauldron|spit ?roast|spit/.test(raw)) return 'cooking_spit';
    if (/cabin|log ?house|lodge|hut|shelter|house/.test(raw)) return 'cabin';
    if (/stone ?wall|rock ?wall|masonry/.test(raw)) return 'stone_wall';
    if (/gate|gateway/.test(raw)) return 'gate';
    if (/fence|palisade|railing/.test(raw)) return 'fence';
    if (/snow ?man/.test(raw)) return 'snowman';
    if (/banner|pennant|flag|sign ?post/.test(raw)) return 'pine_banner';
    if (/statue|idol|monument|trophy/.test(raw)) return 'golden_statue';
    return null;
  }

  function classifyEntity(e, hint) {
    const raw = rawOf(e);
    if (!raw && !hint) return null;
    if (/projectile|arrow|bolt|particle|floating ?text|damage ?text/.test(raw)) return null;

    if (hint === 'tree') return 'tree';
    if (hint === 'rock') return 'rock';
    if (hint === 'mitts') return 'mitts';
    if (hint === 'building' || hint === 'decoration') return hint;
    if (hint === 'enemy') return 'enemy';
    if (hint === 'creature') {
      if (/alpha|boss|wolf|bear|boar|hostile|enemy/.test(raw) || e.hostile === true || e.isEnemy === true || e.faction === 'enemy' || e.team === 'enemy') return 'enemy';
      return 'wildlife';
    }

    if (structureType(e)) return /snow ?man|banner|pennant|flag|statue|monument/.test(raw) ? 'decoration' : 'building';
    if (/camp ?fire|fire ?pit|bonfire/.test(raw)) return 'campfire';
    if (/mitt|companion|buddy|sidekick/.test(raw)) return 'mitts';
    if (/pine|fir|spruce|evergreen|\btree\b/.test(raw)) return 'tree';
    if (/boulder|rock|stone ?node|ore ?node/.test(raw)) return 'rock';
    if (/alpha|boss|wolf|bear|boar|hostile|enemy|monster/.test(raw)) return 'enemy';
    if (/rabbit|hare|bunny|deer|stag|doe|elk|moose|wildlife|animal|critter|fox/.test(raw)) return 'wildlife';
    if (e.hostile === true || e.isEnemy === true || e.faction === 'enemy' || e.team === 'enemy') return 'enemy';
    if (/fence|gate|cabin|watchtower|brazier|spit|building|structure|wall/.test(raw)) return 'building';
    if (/snowman|statue|banner|decoration|decor/.test(raw)) return 'decoration';
    return null;
  }

  function eachItem(collection, fn) {
    if (!collection) return;
    if (Array.isArray(collection)) {
      for (let i = 0; i < collection.length; i++) fn(collection[i]);
    } else if (typeof Set !== 'undefined' && collection instanceof Set) {
      collection.forEach(fn);
    } else if (collection instanceof Map) {
      collection.forEach(function (v) { fn(v); });
    } else if (typeof collection === 'object') {
      if ('x' in collection || 'y' in collection) { fn(collection); return; }
      const vals = Object.keys(collection);
      for (let i = 0; i < vals.length; i++) {
        const v = collection[vals[i]];
        if (Array.isArray(v)) { for (let j = 0; j < v.length; j++) fn(v[j]); }
        else if (v && typeof v === 'object') fn(v);
      }
    }
  }

  function collectDrawables(game, player, campfire) {
    const queue = [];
    const seen = new Set();
    const seenIds = new Set();
    let seq = 0;
    let hasCampfire = false;

    function add(e, hint) {
      if (!e || typeof e !== 'object' || seen.has(e) || e === player) return;
      const x = ex(e), y = ey(e);
      if (x === undefined || y === undefined) return;
      let kind = hint || classifyEntity(e, null);
      if (!kind) return;
      if (kind === 'campfire') { if (hasCampfire) return; hasCampfire = true; }
      if ((kind === 'building' || kind === 'decoration') && !structureType(e)) {
        // Buildings may still be described by a nested definition.
        const def = e.def || e.definition || e.config;
        if (def && structureType(def)) kind = hint || kind;
      }
      const id = e.id !== undefined && e.id !== null ? e.id : e.uid;
      const idKey = id !== undefined ? kind + ':' + id : null;
      if (idKey && seenIds.has(idKey)) { seen.add(e); return; }
      seen.add(e);
      if (idKey) seenIds.add(idKey);
      const subtype = (kind === 'building' || kind === 'decoration') ? (structureType(e) || structureType(e.def || e.definition || {}) || (kind === 'building' ? 'crate' : 'bush')) : null;
      const sortY = firstNum(e.sortY, e.sortOffset !== undefined ? y + num(e.sortOffset, 0) : undefined, y);
      queue.push({ e: e, kind: kind, subtype: subtype, sortY: sortY, seq: seq++ });
    }

    if (hasCoords(player)) {
      seen.add(player);
      queue.push({ e: player, kind: 'player', subtype: null, sortY: firstNum(player.sortY, ey(player)), seq: seq++ });
    }
    if (campfire) add(campfire, 'campfire');

    const W = game.world || {};
    const lists = [
      [game.trees, 'tree'], [W.trees, 'tree'],
      [game.rocks, 'rock'], [game.boulders, 'rock'], [W.rocks, 'rock'],
      [game.buildings, 'building'], [game.structures, 'building'], [W.buildings, 'building'],
      [game.decorations, 'decoration'], [game.decor, 'decoration'], [W.decorations, 'decoration'],
      [game.mitts, 'mitts'], [game.companions, 'mitts'], [game.buddies, 'mitts'], [W.mitts, 'mitts'],
      [game.wildlife, 'creature'], [game.animals, 'creature'], [game.critters, 'creature'], [W.wildlife, 'creature'],
      [game.enemies, 'enemy'], [game.hostiles, 'enemy'], [game.bosses, 'enemy'], [W.enemies, 'enemy'],
      [game.boss, 'enemy'], [game.bloodAlpha, 'enemy'], [game.alpha, 'enemy'],
      [game.entities, null], [game.objects, null], [game.props, null], [game.spawns, null], [W.entities, null]
    ];
    for (let i = 0; i < lists.length; i++) {
      const list = lists[i][0], hint = lists[i][1];
      eachItem(list, function (e) {
        if (!e || typeof e !== 'object' || e === player) return;
        if (e === campfire) { add(e, 'campfire'); return; }
        if (hint) {
          // Respect explicit arrays while still skipping projectiles/particles that live in shared lists.
          if (/projectile|arrow|bolt|particle|floating ?text/.test(rawOf(e))) return;
          if (hint === 'building' || hint === 'decoration') {
            const t = structureType(e);
            if (t === 'snowman' || t === 'pine_banner' || t === 'golden_statue') add(e, 'decoration');
            else add(e, 'building');
          } else if (hint === 'creature') {
            add(e, classifyEntity(e, 'creature'));
          } else add(e, hint);
        } else {
          add(e, null);
        }
      });
    }

    queue.sort(function (a, b) { return a.sortY - b.sortY || a.seq - b.seq; });
    return queue;
  }

  /* ------------------------------------------------------------------ */
  /* Bars, hit shake, hurt flash                                         */
  /* ------------------------------------------------------------------ */

  const HEALTH_COLORS = {
    enemy: ['#ff8a76', '#dc3348'],
    wildlife: ['#a8ee9c', '#45b56b'],
    neutral: ['#ffec9b', '#eeb23f'],
    boss: ['#ffd36b', '#ff344d'],
    ally: ['#a5f3ff', '#2aa7d6']
  };

  function getHealthBar(e) {
    if (!e || typeof e !== 'object') return null;
    let hp = firstNum(e.hp, e.health, e.hpCurrent, e.currentHp, e.hitPoints, e.hits);
    let maxHp = firstNum(e.maxHp, e.maxHealth, e.maxHitPoints, e.hpMax, e.totalHits);
    if (hp === undefined || maxHp === undefined || maxHp <= 0) return null;
    if (hp >= maxHp - 0.0001) return null;
    return { hp: hp, maxHp: maxHp, ratio: clamp(hp / maxHp, 0, 1) };
  }

  function drawHealthBar(ctx, x, y, w, h, ratio, palette) {
    if (!(ratio < 0.999)) return;
    const p = HEALTH_COLORS[palette] || HEALTH_COLORS.neutral;
    ctx.save();
    pathRoundRect(ctx, x - w / 2 - 2, y - 2, w + 4, h + 4, (h + 4) / 2);
    ctx.fillStyle = 'rgba(8,15,26,0.8)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    pathRoundRect(ctx, x - w / 2, y, w, h, h / 2);
    ctx.fillStyle = 'rgba(26,36,50,0.95)';
    ctx.fill();
    const fw = Math.max(1.5, w * clamp(ratio, 0, 1));
    ctx.save();
    pathRoundRect(ctx, x - w / 2, y, w, h, h / 2);
    ctx.clip();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, p[0]);
    g.addColorStop(1, p[1]);
    ctx.fillStyle = g;
    ctx.fillRect(x - w / 2, y, fw, h);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(x - w / 2, y, fw, Math.max(1, h * 0.36));
    ctx.restore();
    ctx.restore();
  }

  function hitShake(e, t, seed) {
    let timer = firstNum(e && e.hitTimer, e && e.hitTime, e && e.shakeTimer, e && e.shakeTime, e && e.hurtTimer, e && e.hurtTime, 0);
    if (timer <= 0) return { x: 0, y: 0, flash: 0 };
    let amp = firstNum(e && e.hitShake, e && e.shake, e && e.hitStrength, e && e.shakeAmount, 1);
    if (amp > 10) amp = Math.min(amp / 6, 9);
    const k = clamp(timer * 5, 0, 1);
    return {
      x: Math.sin(t * 74 + seed * 0.001) * 4.2 * amp * k,
      y: Math.cos(t * 63 + seed * 0.002) * 1.7 * amp * k,
      flash: clamp(timer * 3.2, 0, 1)
    };
  }

  function hurtFlash(e) {
    let v = e && (e.hurtFlash !== undefined ? e.hurtFlash : (e.hitFlash !== undefined ? e.hitFlash : (e.flash !== undefined ? e.flash : undefined)));
    if (v === true) return 0.8;
    if (typeof v === 'number' && v > 0) return clamp(v > 1 ? 1 : v * 3.5, 0, 1);
    const timer = firstNum(e && e.hurtTimer, e && e.hurtTime, e && e.hitTimer, e && e.hitTime, 0);
    return timer > 0 ? clamp(timer * 5, 0, 1) : 0;
  }

  /* ------------------------------------------------------------------ */
  /* Trees and rocks                                                     */
  /* ------------------------------------------------------------------ */

  function drawPineTier(ctx, i, size, sway, seed, snow) {
    const bottom = -(22 + i * 26) * size;
    const halfW = (43 - i * 8) * size;
    const hgt = 57 * size;
    const top = bottom - hgt;
    ctx.save();
    ctx.translate(sway * ((i + 1) / 4), 0);

    // Dark lower silhouette gives the boughs some depth.
    ctx.beginPath();
    ctx.moveTo(0, top + 3 * size);
    ctx.quadraticCurveTo(-halfW * 0.25, top + hgt * 0.55, -halfW * 1.03, bottom + 4 * size);
    ctx.quadraticCurveTo(0, bottom + 12 * size, halfW * 1.03, bottom + 4 * size);
    ctx.quadraticCurveTo(halfW * 0.25, top + hgt * 0.55, 0, top + 3 * size);
    ctx.closePath();
    ctx.fillStyle = 'rgba(8,35,30,0.45)';
    ctx.fill();

    // Main bough with scalloped lower lobes.
    ctx.beginPath();
    ctx.moveTo(0, top);
    ctx.quadraticCurveTo(-halfW * 0.16, top + hgt * 0.4, -halfW, bottom);
    ctx.quadraticCurveTo(-halfW * 0.78, bottom + 5 * size, -halfW * 0.56, bottom + 6 * size);
    ctx.quadraticCurveTo(-halfW * 0.34, bottom + 1 * size, -halfW * 0.16, bottom + 5 * size);
    ctx.quadraticCurveTo(0, bottom + 10 * size, halfW * 0.16, bottom + 5 * size);
    ctx.quadraticCurveTo(halfW * 0.34, bottom + 1 * size, halfW * 0.56, bottom + 6 * size);
    ctx.quadraticCurveTo(halfW * 0.78, bottom + 5 * size, halfW, bottom);
    ctx.quadraticCurveTo(halfW * 0.16, top + hgt * 0.4, 0, top);
    ctx.closePath();
    const g = ctx.createLinearGradient(-halfW, 0, halfW, 0);
    g.addColorStop(0, '#318363');
    g.addColorStop(0.4, '#21654e');
    g.addColorStop(1, '#123f35');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,42,35,0.5)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Needle highlights on the lit shell.
    ctx.strokeStyle = 'rgba(140,214,177,0.2)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.2, top + hgt * 0.36);
    ctx.quadraticCurveTo(-halfW * 0.46, top + hgt * 0.64, -halfW * 0.74, bottom - 3 * size);
    ctx.moveTo(-halfW * 0.4, top + hgt * 0.48);
    ctx.quadraticCurveTo(-halfW * 0.62, top + hgt * 0.7, -halfW * 0.84, bottom + 1 * size);
    ctx.stroke();
    // Deep shadow ridge.
    ctx.strokeStyle = 'rgba(7,31,27,0.32)';
    ctx.beginPath();
    ctx.moveTo(halfW * 0.1, top + hgt * 0.3);
    ctx.quadraticCurveTo(halfW * 0.42, top + hgt * 0.6, halfW * 0.66, bottom + 1 * size);
    ctx.stroke();

    // Snow cap, thicker on the lower tiers.
    const snowH = clamp(snow, 0.2, 1.5);
    const cap = hgt * (0.43 + sr(seed, i * 3 + 2) * 0.07) * Math.min(1.15, snowH);
    ctx.beginPath();
    ctx.moveTo(0, top - 1.8 * size);
    ctx.quadraticCurveTo(-halfW * 0.18, top + cap * 0.45, -halfW * 0.47, top + cap);
    ctx.quadraticCurveTo(-halfW * 0.39, top + cap + 4.8 * size, -halfW * 0.27, top + cap + 2.2 * size);
    ctx.quadraticCurveTo(-halfW * 0.13, top + cap + 6.8 * size, 0, top + cap + 3.2 * size);
    ctx.quadraticCurveTo(halfW * 0.14, top + cap + 6.8 * size, halfW * 0.28, top + cap + 2.8 * size);
    ctx.quadraticCurveTo(halfW * 0.39, top + cap + 4.8 * size, halfW * 0.47, top + cap);
    ctx.quadraticCurveTo(halfW * 0.18, top + cap * 0.45, 0, top - 1.8 * size);
    ctx.closePath();
    const sg = ctx.createLinearGradient(0, top, 0, top + cap + 8 * size);
    sg.addColorStop(0, '#ffffff');
    sg.addColorStop(0.55, '#f1f8fe');
    sg.addColorStop(1, '#c9dff1');
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(133,173,207,0.55)';
    ctx.lineWidth = 1.25 * size;
    ctx.stroke();

    // Hanging snow clumps on the scalloped skirt.
    ctx.fillStyle = 'rgba(248,252,255,0.93)';
    ctx.beginPath();
    ctx.ellipse(-halfW * 0.54, bottom + 3.4 * size, halfW * 0.17, 3.4 * size, -0.08, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(halfW * 0.55, bottom + 3.2 * size, halfW * 0.15, 3 * size, 0.08, 0, TAU);
    ctx.fill();
    if (snowH > 0.7) {
      ctx.beginPath();
      ctx.ellipse(halfW * 0.02, bottom + 5.5 * size, halfW * 0.11, 2.6 * size, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTree(ctx, e, t) {
    const x = ex(e), y = ey(e);
    const seed = seedOf(e, x, y);
    const baseScale = clamp(num(firstNum(e.scale, e.size, 1), 1), 0.45, 2.4);
    const size = baseScale * (0.87 + sr(seed, 1) * 0.27);
    const snow = clamp(num(firstNum(e.snow, e.snowAmount, e.snowy, 1), 1), 0.3, 1.5);
    const hit = hitShake(e, t, seed);
    const swayAmp = num(firstNum(e.sway, e.swayAmount, 1), 1);
    const sway = (Math.sin(t * 1.35 + seed * 0.011) + Math.sin(t * 0.65 + x * 0.004) * 0.55 + Math.sin(t * 2.2 + seed * 0.02) * 0.22) * 3.1 * swayAmp;

    softShadow(ctx, x + 5 * size, y + 4 * size, 48 * size, 16 * size, 0.25);

    ctx.save();
    ctx.translate(x + hit.x, y + hit.y * 0.25);
    if (hit.flash > 0) ctx.filter = 'brightness(' + (1 + hit.flash * 0.55).toFixed(2) + ')';

    // Trunk.
    const tw = 9 * size, trunkH = 37 * size, tt = sway * 0.22;
    ctx.beginPath();
    ctx.moveTo(-tw * 1.15, 2);
    ctx.quadraticCurveTo(-tw * 0.8, -trunkH * 0.45, -tw * 0.62 + tt, -trunkH);
    ctx.lineTo(tw * 0.62 + tt, -trunkH);
    ctx.quadraticCurveTo(tw * 0.8, -trunkH * 0.45, tw * 1.15, 2);
    ctx.closePath();
    const tg = ctx.createLinearGradient(-tw, 0, tw, 0);
    tg.addColorStop(0, '#9a6844');
    tg.addColorStop(0.42, '#734a2d');
    tg.addColorStop(1, '#4a2d1b');
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(43,26,15,0.6)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(48,29,17,0.34)';
    ctx.lineWidth = 1;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(k * 3.2 * size + k * tt * 0.25, -4 * size);
      ctx.quadraticCurveTo(k * 2.5 * size + tt * 0.6, -trunkH * 0.55, k * 3 * size + tt * 0.9, -trunkH + 9 * size);
      ctx.stroke();
    }
    // Root flare hugs the snow.
    ctx.fillStyle = '#5c3b24';
    ctx.beginPath();
    ctx.moveTo(-tw * 1.15, 1); ctx.lineTo(-tw * 2, 4 * size); ctx.lineTo(-tw * 0.8, 5 * size); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(tw * 1.15, 1); ctx.lineTo(tw * 2.1, 4 * size); ctx.lineTo(tw * 0.8, 5 * size); ctx.closePath(); ctx.fill();

    // Snowy base mound.
    ctx.fillStyle = 'rgba(248,252,255,0.96)';
    ctx.beginPath();
    ctx.ellipse(1 * size, 3.4 * size, 19 * size, 5.6 * size, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(188,215,236,0.55)';
    ctx.beginPath();
    ctx.ellipse(-8 * size, 5.6 * size, 10 * size, 2.4 * size, 0.05, 0, TAU);
    ctx.fill();

    for (let i = 0; i < 4; i++) drawPineTier(ctx, i, size, sway, seed, snow);
    ctx.restore();

    const bar = getHealthBar(e);
    if (bar) drawHealthBar(ctx, x, y - (159 * size + 15), 48, 6, bar.ratio, 'neutral');
  }

  function drawRock(ctx, e, t) {
    const x = ex(e), y = ey(e);
    const seed = seedOf(e, x, y);
    const baseScale = clamp(num(firstNum(e.scale, e.size, 1), 1), 0.5, 2.8);
    const size = baseScale * (0.86 + sr(seed, 1) * 0.32);
    const w = 66 * size, h = 52 * size;
    const hit = hitShake(e, t, seed);
    softShadow(ctx, x + 4 * size, y + 3 * size, w * 0.62, h * 0.24, 0.25);

    const shape = [[-0.5, 0.02], [-0.58, -0.35], [-0.37, -0.78], [-0.08, -1.0], [0.25, -0.9], [0.48, -0.62], [0.55, -0.22], [0.4, 0.02]];
    const pts = [];
    for (let i = 0; i < shape.length; i++) {
      const jx = (sr(seed, i * 2 + 1) - 0.5) * 0.07, jy = (sr(seed, i * 2 + 2) - 0.5) * 0.07;
      pts.push([(shape[i][0] + jx) * w, (shape[i][1] + jy) * h]);
    }
    const C = [-0.06 * w, -0.42 * h];

    ctx.save();
    ctx.translate(x + hit.x, y + hit.y * 0.25);
    if (hit.flash > 0) ctx.filter = 'brightness(' + (1 + hit.flash * 0.7).toFixed(2) + ')';

    // Snowy plinth behind the stone.
    ctx.fillStyle = 'rgba(246,251,255,0.95)';
    ctx.beginPath();
    ctx.ellipse(0, 1.2 * size, w * 0.6, h * 0.16, 0, 0, TAU);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    const rg = ctx.createLinearGradient(-w * 0.5, -h, w * 0.5, 0);
    rg.addColorStop(0, '#93a5b8');
    rg.addColorStop(0.45, '#68798c');
    rg.addColorStop(1, '#3e4b5d');
    ctx.fillStyle = rg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(27,38,52,0.72)';
    ctx.lineWidth = 1.7;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Facets.
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(48,62,81,0.42)';
    tri(ctx, pts[1], pts[2], C);
    ctx.fillStyle = 'rgba(83,102,124,0.48)';
    tri(ctx, pts[2], pts[3], C);
    tri(ctx, pts[3], pts[4], C);
    ctx.fillStyle = 'rgba(206,224,239,0.27)';
    tri(ctx, pts[2], pts[3], [pts[2][0] + w * 0.24, pts[3][1] + h * 0.2]);
    ctx.fillStyle = 'rgba(29,42,60,0.36)';
    tri(ctx, C, pts[5], pts[6]);
    tri(ctx, C, pts[6], pts[7]);
    tri(ctx, C, pts[7], pts[0]);
    ctx.fillStyle = 'rgba(70,88,110,0.4)';
    tri(ctx, C, pts[4], pts[5]);
    ctx.strokeStyle = 'rgba(238,247,255,0.28)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(C[0], C[1]); ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.moveTo(C[0], C[1]); ctx.lineTo(pts[4][0], pts[4][1]);
    ctx.moveTo(C[0], C[1]); ctx.lineTo(pts[0][0], pts[0][1]);
    ctx.stroke();
    // Shale cracks.
    ctx.strokeStyle = 'rgba(25,35,48,0.5)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(C[0] + w * 0.08, C[1] - h * 0.04);
    ctx.lineTo(C[0] + w * 0.2, C[1] + h * 0.12);
    ctx.lineTo(C[0] + w * 0.17, C[1] + h * 0.26);
    ctx.moveTo(pts[2][0] + w * 0.05, pts[2][1] + h * 0.08);
    ctx.lineTo(C[0] - w * 0.07, C[1] + h * 0.13);
    ctx.stroke();
    // Cool rim light along the top-left shoulder.
    ctx.strokeStyle = 'rgba(228,242,255,0.36)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pts[1][0] + w * 0.05, pts[1][1] + h * 0.15);
    ctx.quadraticCurveTo(pts[2][0], pts[2][1] + h * 0.1, pts[3][0], pts[3][1] + h * 0.12);
    ctx.stroke();
    ctx.restore();

    // Snow cap draped over the summit.
    const cap = ctx.createLinearGradient(0, -h, 0, -h * 0.45);
    cap.addColorStop(0, '#ffffff');
    cap.addColorStop(0.6, '#f3f9fe');
    cap.addColorStop(1, '#cfe3f3');
    ctx.beginPath();
    ctx.moveTo(pts[1][0] - 2 * size, pts[1][1] - 2 * size);
    ctx.quadraticCurveTo(pts[2][0] - 7 * size, pts[2][1] - 5 * size, pts[2][0] + 1 * size, pts[2][1] - 4 * size);
    ctx.quadraticCurveTo(pts[3][0] - 1 * size, pts[3][1] - 9 * size, pts[3][0] + 10 * size, pts[3][1] + 2 * size);
    ctx.quadraticCurveTo(pts[4][0] + 4 * size, pts[4][1] - 5 * size, pts[4][0] + 1 * size, pts[4][1] + 6 * size);
    ctx.quadraticCurveTo(pts[5][0] - 3 * size, pts[5][1] - 6 * size, pts[5][0] - 2 * size, pts[5][1] + 8 * size);
    ctx.quadraticCurveTo(w * 0.27, -h * 0.62, w * 0.1, -h * 0.62);
    ctx.quadraticCurveTo(-w * 0.03, -h * 0.75, -w * 0.15, -h * 0.62);
    ctx.quadraticCurveTo(-w * 0.3, -h * 0.7, -w * 0.36, -h * 0.55);
    ctx.quadraticCurveTo(-w * 0.48, -h * 0.5, pts[1][0] - 2 * size, pts[1][1] - 2 * size);
    ctx.closePath();
    ctx.fillStyle = cap;
    ctx.fill();
    ctx.strokeStyle = 'rgba(131,168,201,0.65)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Powder piled in front.
    ctx.fillStyle = 'rgba(248,252,255,0.96)';
    ctx.beginPath(); ctx.ellipse(-w * 0.25, 2 * size, w * 0.26, h * 0.09, -0.05, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(w * 0.28, 2.4 * size, w * 0.2, h * 0.075, 0.06, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(190,216,237,0.55)';
    ctx.beginPath(); ctx.ellipse(-w * 0.32, 4 * size, w * 0.12, h * 0.035, 0, 0, TAU); ctx.fill();

    ctx.restore();

    const bar = getHealthBar(e);
    if (bar) drawHealthBar(ctx, x, y - h - 15, 50, 6, bar.ratio, 'neutral');
  }

  function tri(ctx, a, b, c) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
    ctx.closePath();
    ctx.fill();
  }

  /* ------------------------------------------------------------------ */
  /* Campfire                                                            */
  /* ------------------------------------------------------------------ */

  function flameTongue(ctx, bx, by, halfW, height, lean, fill) {
    ctx.beginPath();
    ctx.moveTo(bx - halfW * 0.5, by);
    ctx.bezierCurveTo(bx - halfW * 1.08, by - height * 0.28, bx - halfW * 0.58 + lean * 0.35, by - height * 0.72, bx + lean, by - height);
    ctx.bezierCurveTo(bx + halfW * 0.32 + lean * 0.7, by - height * 0.62, bx + halfW * 1.0, by - height * 0.28, bx + halfW * 0.5, by);
    ctx.quadraticCurveTo(bx, by + halfW * 0.24, bx - halfW * 0.5, by);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function fireLevelOf(e, game) {
    return clamp(num(firstNum(e && e.level, e && e.upgradeLevel, e && e.tier, e && e.fireLevel, game && game.campfireLevel, 1), 1), 1, 8);
  }

  function drawCampfire(ctx, e, t, game) {
    const x = ex(e), y = ey(e);
    const seed = seedOf(e, x, y);
    const level = fireLevelOf(e, game);
    const size = 1 + (level - 1) * 0.085;
    const flick = 0.5 + 0.5 * (Math.sin(t * 7.1 + seed * 0.02) * 0.65 + Math.sin(t * 11.7 + seed * 0.03) * 0.35);

    // Warm halo on the snow.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gl = ctx.createRadialGradient(x, y - 10, 2, x, y - 10, 140 * size);
    gl.addColorStop(0, 'rgba(255,168,74,' + (0.21 + level * 0.011).toFixed(3) + ')');
    gl.addColorStop(0.42, 'rgba(255,125,44,0.085)');
    gl.addColorStop(1, 'rgba(255,100,30,0)');
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.arc(x, y - 10, 140 * size, 0, TAU);
    ctx.fill();
    ctx.restore();

    softShadow(ctx, x + 3, y + 6, 50 * size, 15 * size, 0.23, '30,24,28');

    // Scorched earth ring.
    ctx.fillStyle = 'rgba(48,39,35,0.48)';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 40 * size, 15 * size, 0, 0, TAU);
    ctx.fill();

    // Stone ring, split into back and front halves so flames sit inside it.
    const stones = [];
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * TAU + 0.22;
      stones.push({
        x: x + Math.cos(a) * 35 * size, y: y + Math.sin(a) * 13.5 * size,
        r: (7.3 + sr(seed, i + 30) * 3.4) * size, tilt: sr(seed, i + 60) * 0.7 - 0.35,
        front: Math.sin(a) >= 0, i: i
      });
    }
    function stone(s, isFront) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.tilt);
      const sg = ctx.createLinearGradient(-s.r, -s.r * 0.7, s.r, s.r * 0.7);
      sg.addColorStop(0, '#b4c1ce');
      sg.addColorStop(0.48, '#7a8a9b');
      sg.addColorStop(1, '#455362');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(0, 0, s.r, s.r * 0.73, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(28,40,54,0.68)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.24)';
      ctx.beginPath();
      ctx.ellipse(-s.r * 0.24, -s.r * 0.26, s.r * 0.4, s.r * 0.17, -0.3, 0, TAU);
      ctx.fill();
      if (!isFront) {
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.ellipse(s.r * 0.1, -s.r * 0.42, s.r * 0.36, s.r * 0.13, 0.05, 0, TAU);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255,142,62,' + (0.16 + flick * 0.14).toFixed(3) + ')';
        ctx.beginPath();
        ctx.ellipse(s.r * 0.12, s.r * 0.1, s.r * 0.55, s.r * 0.32, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    for (let i = 0; i < stones.length; i++) if (!stones[i].front) stone(stones[i], false);

    // Charred logs radiating from the ember bed.
    ctx.save();
    ctx.translate(x, y - 3.5 * size);
    const logAngles = [-0.64, 0.82, 0.14];
    for (let k = 0; k < logAngles.length; k++) {
      ctx.save();
      ctx.rotate(logAngles[k]);
      const lw = 53 * size, lh = 9 * size;
      const lg = ctx.createLinearGradient(0, -lh / 2, 0, lh / 2);
      lg.addColorStop(0, '#9a6a3f');
      lg.addColorStop(0.5, '#6f472a');
      lg.addColorStop(1, '#452a18');
      fillRoundRect(ctx, -lw / 2, -lh / 2, lw, lh, lh / 2, lg);
      ctx.strokeStyle = 'rgba(35,20,11,0.7)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      // Charred ends and ember glow toward the middle.
      ctx.fillStyle = '#2a211d';
      ctx.beginPath(); ctx.ellipse(-lw / 2 + 2, 0, 3.2 * size, lh * 0.42, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(lw / 2 - 2, 0, 3.2 * size, lh * 0.42, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,128,48,' + (0.28 + flick * 0.28).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(k === 0 ? 0 : lw * 0.1, 0, lw * 0.19, lh * 0.36, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(30,18,10,0.38)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-lw * 0.28, -lh * 0.12); ctx.lineTo(lw * 0.22, -lh * 0.12); ctx.stroke();
      ctx.restore();
    }
    // Glowing coals.
    for (let i = 0; i < 5; i++) {
      const a = i * 1.31 + seed * 0.01;
      ctx.fillStyle = 'rgba(255,' + (120 + (i * 23) % 70) + ',42,' + (0.55 + flick * 0.3).toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 13 * size, Math.sin(a) * 5 * size, 3.3 * size, 2.1 * size, a, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // Multi-layered, flickering flames. Height and tongues scale with campfire level.
    const fs = (0.86 + size * 0.14) * (1 + 0.085 * (level - 1));
    const H = 58 * fs * (1 + Math.sin(t * 11 + seed) * 0.055 + Math.sin(t * 17.3 + seed * 1.3) * 0.04);
    const bx = x, by = y - 7 * size;
    const tongueCount = Math.min(6, 2 + Math.ceil(level * 0.6));
    ctx.save();
    ctx.shadowColor = 'rgba(255,110,20,0.8)';
    ctx.shadowBlur = 17 * fs;

    // Outer orange-red layer.
    let grad = ctx.createLinearGradient(0, by, 0, by - H);
    grad.addColorStop(0, '#ff4716');
    grad.addColorStop(0.55, '#ff7c1c');
    grad.addColorStop(1, 'rgba(255,95,26,0.55)');
    ctx.fillStyle = grad;
    for (let k = 1; k < tongueCount; k++) {
      const side = (k % 2 ? 1 : -1) * Math.ceil(k / 2);
      const sx = side * 9.2 * fs;
      const sh = H * (0.62 + sr(seed, k + 20) * 0.2) * (1 + Math.sin(t * (8 + k) + seed + side) * 0.05);
      flameTongue(ctx, bx + sx * 0.55, by + 1, 10.5 * fs * (1 - Math.min(0.35, Math.abs(side) * 0.1)), sh, side * 2.2 + Math.sin(t * 7.5 + k + seed) * 3.2 * fs, grad);
    }
    flameTongue(ctx, bx, by, 17 * fs * (1 + Math.sin(t * 9.3 + seed) * 0.035), H, Math.sin(t * 6.8 + seed) * 4.6 * fs, grad);

    // Middle amber layer.
    grad = ctx.createLinearGradient(0, by, 0, by - H * 0.76);
    grad.addColorStop(0, '#ff961c');
    grad.addColorStop(0.6, '#ffc23c');
    grad.addColorStop(1, 'rgba(255,205,76,0.6)');
    ctx.fillStyle = grad;
    for (let k = 0; k < Math.min(4, tongueCount - 1); k++) {
      const side = (k % 2 ? 1 : -1) * (1 + Math.floor(k / 2));
      const sx = side * 6.6 * fs;
      flameTongue(ctx, bx + sx, by - 1, 8 * fs, H * 0.65 * (1 + Math.sin(t * 10.2 + k + seed) * 0.05), Math.sin(t * 8.4 + k * 1.7 + seed) * 3 * fs, grad);
    }
    flameTongue(ctx, bx, by - 2, 11.5 * fs, H * 0.75, Math.sin(t * 7.9 + seed + 1.2) * 3.8 * fs, grad);

    // Golden heart.
    grad = ctx.createLinearGradient(0, by, 0, by - H * 0.48);
    grad.addColorStop(0, '#ffe36a');
    grad.addColorStop(0.6, '#fff0a4');
    grad.addColorStop(1, 'rgba(255,250,214,0.75)');
    ctx.fillStyle = grad;
    flameTongue(ctx, bx, by - 3, 7.2 * fs, H * 0.49, Math.sin(t * 9.1 + seed + 2) * 2.3 * fs, grad);

    // White-hot core.
    grad = ctx.createLinearGradient(0, by, 0, by - H * 0.3);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, 'rgba(255,247,214,0.72)');
    ctx.fillStyle = grad;
    flameTongue(ctx, bx, by - 3, 3.8 * fs, H * 0.3, Math.sin(t * 10.3 + seed) * 1.2 * fs, grad);
    ctx.restore();

    // Rising embers.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const ph = (t * (0.3 + sr(seed, i + 40) * 0.24) + sr(seed, i + 50)) % 1;
      const px = x + Math.sin(ph * 6 + i * 2.1 + seed * 0.01) * (8 + ph * 24) * size + (i - 4) * 1.6 * size;
      const py = y - 13 * size - ph * (54 + level * 4.5) * fs;
      ctx.fillStyle = 'rgba(255,' + (150 + ((i * 37) % 80)) + ',72,' + ((1 - ph) * 0.85).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(px, py, (1.1 + ph * 1.6) * size, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // Thin, lazy woodsmoke.
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.17 + i / 3 + sr(seed, i + 80) * 0.06) % 1;
      const sy = by - H * 0.82 - ph * 68 * fs;
      const sxx = x + Math.sin(ph * 4.4 + i * 2 + seed * 0.01) * 14 * fs + ph * 12 * fs;
      ctx.fillStyle = 'rgba(216,224,233,' + ((1 - ph) * 0.075).toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(sxx, sy, (8 + ph * 13) * fs, (6 + ph * 9) * fs, 0, 0, TAU);
      ctx.fill();
    }

    for (let i = 0; i < stones.length; i++) if (stones[i].front) stone(stones[i], true);
  }

  /* ------------------------------------------------------------------ */
  /* Placed structures and decorations                                   */
  /* ------------------------------------------------------------------ */

  function drawStructure(ctx, e, kind, subtype, t, game) {
    const type = subtype || structureType(e) || (kind === 'building' ? 'crate' : 'bush');
    switch (type) {
      case 'fence': drawFenceLike(ctx, e, t, 'fence'); break;
      case 'gate': drawFenceLike(ctx, e, t, 'gate'); break;
      case 'stone_wall': drawFenceLike(ctx, e, t, 'stone_wall'); break;
      case 'watchtower': drawWatchtower(ctx, e, t); break;
      case 'brazier': drawBrazier(ctx, e, t); break;
      case 'cooking_spit': drawCookingSpit(ctx, e, t); break;
      case 'cabin': drawCabin(ctx, e, t); break;
      case 'snowman': drawSnowman(ctx, e, t); break;
      case 'pine_banner': drawPineBanner(ctx, e, t); break;
      case 'golden_statue': drawGoldenStatue(ctx, e, t); break;
      default:
        if (kind === 'decoration' || type === 'bush') drawSnowBush(ctx, e, t);
        else drawSupplyCrate(ctx, e, t);
    }
  }

  function drawStructureBar(ctx, e, x, yTop, width) {
    const bar = getHealthBar(e);
    if (bar) drawHealthBar(ctx, x, yTop, width, 6, bar.ratio, e.hostile === true ? 'enemy' : 'neutral');
  }

  function drawWoodBeam(ctx, x1, y1, x2, y2, thick, dark) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = dark ? '#3f2a1b' : '#5c3b23';
    ctx.lineWidth = thick + 2.4;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = dark ? '#70492c' : '#a16b3f';
    ctx.lineWidth = thick;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,222,176,0.22)';
    ctx.lineWidth = Math.max(1, thick * 0.22);
    ctx.beginPath(); ctx.moveTo(x1, y1 - thick * 0.18); ctx.lineTo(x2, y2 - thick * 0.18); ctx.stroke();
    ctx.restore();
  }

  function drawFenceLike(ctx, e, t, type) {
    const x = ex(e), y = ey(e);
    const seed = seedOf(e, x, y);
    const hit = hitShake(e, t, seed);
    const s = clamp(num(firstNum(e.scale, e.size, 1), 1), 0.5, 2.2);
    const rot = rotationOf(e);
    const isGate = type === 'gate', isWall = type === 'stone_wall';
    const width = clamp(num(firstNum(e.width, e.length, e.w, e.len, isGate ? 118 : (isWall ? 118 : 96)), isGate ? 118 : (isWall ? 118 : 96)), 32, 260);
    softShadow(ctx, x + 4, y + 4, width * 0.58 * s, (isWall ? 16 : 11) * s, 0.22);

    ctx.save();
    ctx.translate(x + hit.x, y + hit.y * 0.3);
    ctx.rotate(rot);
    ctx.scale(s, s);
    if (hit.flash > 0) ctx.filter = 'brightness(' + (1 + hit.flash * 0.65).toFixed(2) + ')';
    const half = width / 2;

    if (isWall) {
      // Snowy dry-stone wall in staggered blocks.
      const blocks = Math.max(3, Math.round(width / 29));
      const bw = width / blocks;
      ctx.fillStyle = 'rgba(32,44,58,0.35)';
      ctx.beginPath(); ctx.ellipse(0, 1, half + 3, 8, 0, 0, TAU); ctx.fill();
      for (let i = 0; i < blocks; i++) {
        const bx = -half + i * bw + 1;
        const bh = 38 + sr(seed, i + 4) * 11;
        const bg = ctx.createLinearGradient(0, -bh, 0, -2);
        bg.addColorStop(0, '#8b9cad');
        bg.addColorStop(0.5, '#697a8c');
        bg.addColorStop(1, '#465463');
        fillRoundRect(ctx, bx, -bh, bw - 2, bh + 3, 4, bg);
        ctx.strokeStyle = 'rgba(27,39,53,0.72)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(235,246,255,0.2)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(bx + 4, -bh + 6); ctx.quadraticCurveTo(bx + bw * 0.45, -bh + 1, bx + bw - 6, -bh + 7); ctx.stroke();
        ctx.strokeStyle = 'rgba(28,39,52,0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(bx + bw * 0.35, -bh * 0.55); ctx.lineTo(bx + bw * 0.52, -bh * 0.36); ctx.lineTo(bx + bw * 0.46, -bh * 0.2); ctx.stroke();
      }
      // Wavy snow blanket along the top.
      ctx.beginPath();
      ctx.moveTo(-half - 2, -39);
      for (let i = 0; i < blocks; i++) {
        const x0 = -half + i * bw;
        const hh = 38 + sr(seed, i + 4) * 11;
        ctx.lineTo(x0 + 2, -hh - 1);
        ctx.quadraticCurveTo(x0 + bw * 0.2, -hh - 7 - sr(seed, i + 14) * 3, x0 + bw * 0.48, -hh - 3);
        ctx.quadraticCurveTo(x0 + bw * 0.76, -hh - 8, x0 + bw - 2, -hh - 1);
      }
      ctx.lineTo(half + 2, -39);
      ctx.quadraticCurveTo(half * 0.5, -33, 0, -38);
      ctx.quadraticCurveTo(-half * 0.5, -33, -half - 2, -39);
      ctx.closePath();
      const sg = ctx.createLinearGradient(0, -58, 0, -34);
      sg.addColorStop(0, '#ffffff'); sg.addColorStop(1, '#cfe3f3');
      ctx.fillStyle = sg; ctx.fill();
      ctx.strokeStyle = 'rgba(134,170,202,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = 'rgba(247,252,255,0.95)';
      ctx.beginPath(); ctx.ellipse(-half * 0.52, 2, half * 0.22, 5.5, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(half * 0.48, 2.4, half * 0.24, 5, 0, 0, TAU); ctx.fill();
    } else {
      // Posts.
      const postH = isGate ? 58 : 43;
      const postXs = isGate ? [-half, half] : (width > 78 ? [-half, 0, half] : [-half, half]);
      // Rails behind posts.
      for (let r = 0; r < (isGate ? 3 : 2); r++) {
        const ry = isGate ? -17 - r * 15 : -15 - r * 14;
        const rg = ctx.createLinearGradient(0, ry - 4, 0, ry + 4);
        rg.addColorStop(0, '#c08a55'); rg.addColorStop(0.55, '#94643a'); rg.addColorStop(1, '#684323');
        fillRoundRect(ctx, -half - 4, ry - 4, width + 8, 8, 3, rg);
        ctx.strokeStyle = 'rgba(44,27,14,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
        // Snow sitting on the upper edge of the rail.
        ctx.strokeStyle = 'rgba(250,253,255,0.88)';
        ctx.lineWidth = 3.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let px = -half; px <= half; px += 20) {
          const bumpy = Math.sin(px * 0.12 + r * 1.7 + seed * 0.01) * 1.4;
          if (px === -half) ctx.moveTo(px, ry - 4.5 + bumpy); else ctx.lineTo(px, ry - 4.5 + bumpy);
        }
        ctx.stroke();
      }
      if (isGate) {
        // Diagonal bracing and iron strap hinges.
        drawWoodBeam(ctx, -half + 7, -50, half - 7, -11, 5.5, false);
        drawWoodBeam(ctx, half - 7, -50, -half + 7, -11, 5.5, true);
        ctx.fillStyle = '#26323e';
        const hinges = [-half + 10, half - 10];
        for (let i = 0; i < hinges.length; i++) {
          ctx.beginPath(); ctx.arc(hinges[i], -42, 3, 0, TAU); ctx.fill();
          ctx.beginPath(); ctx.arc(hinges[i], -24, 3, 0, TAU); ctx.fill();
        }
        // Centre ring handle.
        ctx.strokeStyle = '#d8b259'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, -29, 5, 0, TAU); ctx.stroke();
      }
      for (let i = 0; i < postXs.length; i++) {
        const px = postXs[i];
        const pg = ctx.createLinearGradient(px - 6, 0, px + 6, 0);
        pg.addColorStop(0, '#b98452'); pg.addColorStop(0.5, '#8a5a35'); pg.addColorStop(1, '#5d3b22');
        fillRoundRect(ctx, px - 5.5, -postH, 11, postH + 2, 3, pg);
        ctx.strokeStyle = 'rgba(42,25,12,0.75)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.strokeStyle = 'rgba(38,24,13,0.32)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(px - 1.5, -postH + 8); ctx.lineTo(px - 1.5, -9); ctx.stroke();
        // Snow bonnet on every post.
        ctx.fillStyle = '#f9fcff';
        ctx.beginPath(); ctx.ellipse(px, -postH - 1, 7.4, 4.2, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(182,211,234,0.7)';
        ctx.beginPath(); ctx.ellipse(px + 1.5, -postH + 1.4, 5.4, 1.8, 0, 0, Math.PI); ctx.fill();
      }
      // Snow drifted at the feet of the fence.
      ctx.fillStyle = 'rgba(247,252,255,0.95)';
      ctx.beginPath(); ctx.ellipse(-half * 0.45, 2, half * 0.42, 5.5, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(half * 0.42, 2.5, half * 0.38, 5, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
    drawStructureBar(ctx, e, x, y - ((isWall ? 62 : (isGate ? 78 : 60)) * s), Math.min(70, width * 0.55));
  }

  function drawWatchtower(ctx, e, t) {
    const x = ex(e), y = ey(e);
    const seed = seedOf(e, x, y);
    const hit = hitShake(e, t, seed);
    const s = clamp(num(firstNum(e.scale, e.size, 1), 1), 0.6, 1.8);
    softShadow(ctx, x + 5, y + 5, 64 * s, 19 * s, 0.28);

    ctx.save();
    ctx.translate(x + hit.x, y + hit.y * 0.3);
    ctx.scale(s, s);
    if (hit.flash > 0) ctx.filter = 'brightness(' + (1 + hit.flash * 0.65).toFixed(2) + ')';

    // Powder at the base.
    ctx.fillStyle = 'rgba(244,250,255,0.96)';
    ctx.beginPath(); ctx.ellipse(0, 2, 53, 10, 0, 0, TAU); ctx.fill();

    // Rear stilts and braces.
    drawWoodBeam(ctx, -32, -2, -21, -119, 7, true);
    drawWoodBeam(ctx, 31, -2, 20, -119, 7, true);
    drawWoodBeam(ctx, -29, -23, 25, -102, 4.6, true);
    drawWoodBeam(ctx, 28, -23, -24, -102, 4.6, true);
    drawWoodBeam(ctx, -27, -64, 27, -64, 4.5, true);

    // Front stilts with cross bracing.
    drawWoodBeam(ctx, -23, -2, -16, -114, 8.6, false);
    drawWoodBeam(ctx, 23, -2, 16, -114, 8.6, false);
    drawWoodBeam(ctx, -21, -18, 19, -107, 5.2, false);
    drawWoodBeam(ctx, 21, -18, -19, -107, 5.2, false);
    drawWoodBeam(ctx, -23, -42, 23, -42, 5, false);
    drawWoodBeam(ctx, -20, -86, 20, -86, 4.6, true);

    // Ladder up the front.
    for (let side = -1; side <= 1; side += 2) {
      ctx.strokeStyle = '#4e3220'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(side * 4.2, -5); ctx.lineTo(side * 4.2, -112); ctx.stroke();
      ctx.strokeStyle = '#9a663c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(side * 4.2, -5); ctx.lineTo(side * 4.2, -112); ctx.stroke();
    }
    for (let ry = -13; ry > -110; ry -= 12.5) {
      ctx.strokeStyle = '#5b3b23'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-5.5, ry); ctx.lineTo(5.5, ry); ctx.stroke();
      ctx.strokeStyle = '#b07a49'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-5.5, ry - 0.7); ctx.lineTo(5.5, ry - 0.7); ctx.stroke();
    }

    // Platform support beams and deck planks.
    ctx.fillStyle = '#3d2819';
    fillRoundRect(ctx, -54, -124, 108, 8, 3, '#3d2819');
    for (let k = 0; k < 7; k++) {
      const px = -52 + k * 15;
      const pg = ctx.createLinearGradient(0, -124, 0, -110);
      pg.addColorStop(0, '#b98552'); pg.addColorStop(0.55, '#93623a'); pg.addColorStop(1, '#6e4728');
      fillRoundRect(ctx, px, -124, 14, 14, 2.5, pg);
      ctx.strokeStyle = 'rgba(45,27,14,0.65)'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,225,180,0.28)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px + 2, -122.5); ctx.lineTo(px + 11, -122.5); ctx.stroke();
    }
    // Snow heaped on the platform corners.
    ctx.fillStyle = 'rgba(248,252,255,0.95)';
    ctx.beginPath(); ctx.ellipse(-45, -123.5, 9, 3.6, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(44, -123, 8, 3.2, 0, 0, TAU); ctx.fill();

    // The archer watching from the deck.
    ctx.save();
    ctx.translate(1, -123);
    // legs and boots
    fillRoundRect(ctx, -4.4, -11, 3.8, 11, 1.8, '#3e3029');
    fillRoundRect(ctx, 0.8, -11, 3.8, 11, 1.8, '#332721');
    // green tunic
    ctx.beginPath();
    ctx.moveTo(-6, -10); ctx.lineTo(-5.2, -23); ctx.quadraticCurveTo(0, -26, 5.2, -23); ctx.lineTo(6.5, -10); ctx.closePath();
    ctx.fillStyle = '#3d7a5d'; ctx.fill();
    ctx.strokeStyle = 'rgba(17,46,36,0.8)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#8a5a34'; ctx.fillRect(-5.4, -15.5, 10.8, 2);
    // quiver on the back
    ctx.save(); ctx.rotate(-0.35);
    fillRoundRect(ctx, -12, -24, 4.5, 13, 2, '#7a4d2c');
    ctx.strokeStyle = '#e7d7b8'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-10.6, -24); ctx.lineTo(-11.6, -29); ctx.moveTo(-8.8, -24); ctx.lineTo(-8.2, -29); ctx.stroke();
    ctx.restore();
    // head and hood
    ctx.fillStyle = '#f0c29a'; circle(ctx, 0.4, -27.6, 5); ctx.fill();
    ctx.beginPath(); ctx.arc(0.4, -28.2, 5.7, Math.PI * 0.86, Math.PI * 2.08); ctx.lineTo(3.8, -31); ctx.quadraticCurveTo(-1, -35, -4.6, -31); ctx.closePath();
    ctx.fillStyle = '#2f6a50'; ctx.fill();
    ctx.strokeStyle = '#183c2d'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#2a2420'; ctx.beginPath(); ctx.arc(2.8, -27.7, 0.8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e4b17b'; // nose
    ctx.beginPath(); ctx.moveTo(4.9, -27.4); ctx.lineTo(7, -26.5); ctx.lineTo(4.7, -25.9); ctx.closePath(); ctx.fill();
    // bow held ahead, facing the edge of the platform.
    ctx.strokeStyle = '#6c4728'; ctx.lineWidth = 2.1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(8, -34); ctx.quadraticCurveTo(14.5, -26, 8, -17); ctx.stroke();
    ctx.strokeStyle = 'rgba(245,240,224,0.85)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(8, -34); ctx.lineTo(8, -17); ctx.stroke();
    ctx.restore();

    // Railing and front posts.
    const railPosts = [-46, -23, 22, 46];
    for (let i = 0; i < railPosts.length; i++) drawWoodBeam(ctx, railPosts[i], -123, railPosts[i], -146, 4.6, false);
    drawWoodBeam(ctx, -50, -145, 50, -145, 5, false);
    drawWoodBeam(ctx, -49, -134.5, 49, -134.5, 3.6, true);
    // Snow line on the top rail.
    ctx.strokeStyle = 'rgba(248,252,255,0.9)'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-46, -148.2); ctx.quadraticCurveTo(-10, -150.2, 20, -148.6); ctx.quadraticCurveTo(36, -149.4, 47, -148.2); ctx.stroke();

    // Roof posts.
    drawWoodBeam(ctx, -40, -145, -38, -174, 5, true);
    drawWoodBeam(ctx, 40, -145, 38, -174, 5, true);

    // Shingled roof base and heavy snow cap.
    ctx.beginPath();
    ctx.moveTo(0, -207); ctx.lineTo(-64, -168); ctx.lineTo(-56, -160); ctx.lineTo(56, -160); ctx.lineTo(64, -168);
    ctx.closePath();
    ctx.fillStyle = '#4b3020'; ctx.fill();
    ctx.strokeStyle = 'rgba(35,22,13,0.8)'; ctx.lineWidth = 1.7; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -208);
    ctx.quadraticCurveTo(-18, -191, -62, -171);
    ctx.quadraticCurveTo(-59, -162, -48, -165);
    ctx.quadraticCurveTo(-36, -158, -24, -163);
    ctx.quadraticCurveTo(-11, -157, 0, -162);
    ctx.quadraticCurveTo(11, -157, 24, -163);
    ctx.quadraticCurveTo(36, -158, 48, -165);
    ctx.quadraticCurveTo(59, -162, 62, -171);
    ctx.quadraticCurveTo(18, -191, 0, -208);
    ctx.closePath();
    const roofSnow = ctx.createLinearGradient(0, -208, 0, -158);
    roofSnow.addColorStop(0, '#ffffff'); roofSnow.addColorStop(0.55, '#f0f8fe'); roofSnow.addColorStop(1, '#c7def1');
    ctx.fillStyle = roofSnow; ctx.fill();
    ctx.strokeStyle = 'rgba(128,167,201,0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.strokeStyle = 'rgba(165,198,226,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-8, -198); ctx.quadraticCurveTo(-28, -183, -50, -171); ctx.stroke();
    // Icicles.
    ctx.fillStyle = 'rgba(222,245,255,0.9)';
    const drips = [-46, -32, -18, 4, 20, 36, 49];
    for (let i = 0; i < drips.length; i++) {
      const len = 5 + sr(seed, i + 200) * 9;
      ctx.beginPath(); ctx.moveTo(drips[i] - 2.4, -162); ctx.lineTo(drips[i] + 2.4, -162); ctx.lineTo(drips[i] + 0.3, -162 + len); ctx.closePath(); ctx.fill();
    }

    // Little watch pennant on the peak.
    ctx.strokeStyle = '#5a3a23'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -205); ctx.lineTo(0, -228); ctx.stroke();
    const wav = Math.sin(t * 4.6 + seed * 0.02) * 3;
    ctx.beginPath();
    ctx.moveTo(0.5, -227); ctx.quadraticCurveTo(9, -225 + wav * 0.5, 20, -220 + wav); ctx.lineTo(3, -214); ctx.closePath();
    ctx.fillStyle = '#cc4a3e'; ctx.fill();
    ctx.strokeStyle = 'rgba(90,24,22,0.65)'; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.fillStyle = '#f3d27c'; ctx.beginPath(); ctx.arc(0, -229, 2.6, 0, TAU); ctx.fill();

    // Foreground snow drift at the feet.
    ctx.fillStyle = 'rgba(248,252,255,0.96)';
    ctx.beginPath(); ctx.ellipse(-20, 3, 24, 6, -0.04, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(26, 3.4, 21, 5.4, 0.05, 0, TAU); ctx.fill();

    ctx.restore();
    drawStructureBar(ctx, e, x, y - 243 * s, 66 * s);
  }

  function drawBrazier(ctx, e, t) {
    const x = ex(e), y = ey(e);
    const seed = seedOf(e, x, y);
    const hit = hitShake(e, t, seed);
    const s = clamp(num(firstNum(e.scale, e.size, 1), 1), 0.55, 2.1);
    const lit = isLit(e);
    softShadow(ctx, x + 3, y + 4, 29 * s, 9 * s, 0.24);

    ctx.save();
    ctx.translate(x + hit.x, y + hit.y * 0.3);
    ctx.scale(s, s);
    if (hit.flash > 0) ctx.filter = 'brightness(' + (1 + hit.flash * 0.65).toFixed(2) + ')';
    ctx.fillStyle = 'rgba(244,250,255,0.92)';
    ctx.beginPath(); ctx.ellipse(0, 2.5, 24, 6.5, 0, 0, TAU); ctx.fill();

    if (lit) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const gl = ctx.createRadialGradient(0, -56, 2, 0, -56, 68);
      gl.addColorStop(0, 'rgba(255,170,70,0.24)'); gl.addColorStop(0.5, 'rgba(255,120,45,0.08)'); gl.addColorStop(1, 'rgba(255,100,30,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, -56, 68, 0, TAU); ctx.fill();
      ctx.restore();
    }

    // Three dark iron legs.
    ctx.lineCap = 'round';
    const legEnds = [[-15, 0], [15, 0], [0, 2]];
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = '#1a232c'; ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.moveTo(legEnds[i][0], legEnds[i][1]); ctx.lineTo(legEnds[i][0] * 0.42, -34); ctx.stroke();
      ctx.strokeStyle = '#526577'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(legEnds[i][0] - 0.8, legEnds[i][1] - 2); ctx.lineTo(legEnds[i][0] * 0.42 - 0.8, -33); ctx.stroke();
      ctx.fillStyle = '#2d3945';
      ctx.beginPath(); ctx.ellipse(legEnds[i][0], legEnds[i][1], 4.2, 2.3, 0, 0, TAU); ctx.fill();
    }
    // Decorative iron ring.
    ctx.strokeStyle = '#2e3c49'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12, -20); ctx.quadraticCurveTo(0, -11, 12, -20); ctx.stroke();
    ctx.strokeStyle = '#7c8d9d'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-12, -21.2); ctx.quadraticCurveTo(0, -12.2, 12, -21.2); ctx.stroke();

    // Bronze fire bowl.
    ctx.beginPath();
    ctx.moveTo(-26, -47); ctx.quadraticCurveTo(-23, -28, 0, -26); ctx.quadraticCurveTo(23, -28, 26, -47); ctx.closePath();
    const bowl = ctx.createLinearGradient(0, -47, 0, -26);
    bowl.addColorStop(0, '#66798b'); bowl.addColorStop(0.45, '#33424f'); bowl.addColorStop(1, '#141d26');
    ctx.fillStyle = bowl; ctx.fill();
    ctx.strokeStyle = 'rgba(10,16,22,0.85)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.strokeStyle = 'rgba(210,230,245,0.28)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-21, -42); ctx.quadraticCurveTo(-16, -31, -4, -29.5); ctx.stroke();
    ctx.fillStyle = '#2b3742';
    ctx.beginPath(); ctx.ellipse(0, -47, 26, 6.6, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8b9dad'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = lit ? '#3b1c0f' : '#1b2834';
    ctx.beginPath(); ctx.ellipse(0, -47.4, 20, 4.2, 0, 0, TAU); ctx.fill();
    // Snow perched on the rim edges.
    ctx.fillStyle = 'rgba(248,252,255,0.92)';
    ctx.beginPath(); ctx.ellipse(-22, -48, 5.2, 2.5, -0.15, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(22.5, -47.6, 4.5, 2.1, 0.15, 0, TAU); ctx.fill();

    if (lit) {
      const flick = 1 + Math.sin(t * 10.4 + seed * 0.02) * 0.07 + Math.sin(t * 16.1 + seed) * 0.04;
      const H = 35 * flick, by = -47;
      ctx.save();
      ctx.shadowColor = 'rgba(255,110,20,0.8)';
      ctx.shadowBlur = 13;
      let g = ctx.createLinearGradient(0, by, 0, by - H);
      g.addColorStop(0, '#ff4a18'); g.addColorStop(0.6, '#ff861e'); g.addColorStop(1, 'rgba(255,100,25,0.5)');
      ctx.fillStyle = g;
      flameTongue(ctx, -7, by, 7.5, H * 0.68, -2 + Math.sin(t * 8.3 + seed) * 2.5, g);
      flameTongue(ctx, 7.5, by, 7, H * 0.64, 2 + Math.sin(t * 9.2 + seed + 1) * 2.5, g);
      flameTongue(ctx, 0, by, 12, H, Math.sin(t * 7.2 + seed) * 3.2, g);
      g = ctx.createLinearGradient(0, by, 0, by - H * 0.72);
      g.addColorStop(0, '#ff9f24'); g.addColorStop(0.6, '#ffd04a'); g.addColorStop(1, 'rgba(255,220,100,0.6)');
      ctx.fillStyle = g;
      flameTongue(ctx, -2.5, by - 2, 7.5, H * 0.65, Math.sin(t * 8.7 + seed + 2) * 2.2, g);
      flameTongue(ctx, 3, by - 2, 5.2, H * 0.5, Math.sin(t * 10.1 + seed) * 1.8, g);
      g = ctx.createLinearGradient(0, by, 0, by - H * 0.42);
      g.addColorStop(0, '#ffe578'); g.addColorStop(1, 'rgba(255,248,210,0.8)');
      ctx.fillStyle = g;
      flameTongue(ctx, 0, by - 3, 4.3, H * 0.43, Math.sin(t * 9.4 + seed) * 1.3, g);
      ctx.restore();
      // Sparks.
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const ph = (t * (0.5 + sr(seed, i + 15) * 0.3) + sr(seed, i + 25)) % 1;
        ctx.fillStyle = 'rgba(255,196,88,' + ((1 - ph) * 0.85).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(Math.sin(ph * 8 + i * 2 + seed * 0.01) * (5 + ph * 11), -58 - ph * 34, 1 + ph * 1.3, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(226,244,255,0.9)';
      ctx.beginPath(); ctx.ellipse(0, -47.5, 18, 4.2, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
    drawStructureBar(ctx, e, x, y - 94 * s, 50 * s);
  }

  function drawCookingSpit(ctx, e, t) {
    const x = ex(e), y = ey(e);
    const seed = seedOf(e, x, y);
    const hit = hitShake(e, t, seed);
    const s = clamp(num(firstNum(e.scale, e.size, 1), 1), 0.55, 2);
    softShadow(ctx, x + 4, y + 4, 48 * s, 12 * s, 0.23);

    ctx.save();
    ctx.translate(x + hit.x, y + hit.y * 0.3);
    ctx.scale(s, s);
    if (hit.flash > 0) ctx.filter = 'brightness(' + (1 + hit.flash * 0.65).toFixed(2) + ')';
    // Ground snow and ash.
    ctx.fillStyle = 'rgba(244,250,255,0.93)';
    ctx.beginPath(); ctx.ellipse(0, 3, 46, 9, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(52,42,36,0.5)';
    ctx.beginPath(); ctx.ellipse(0, 1, 30, 8.5, 0, 0, TAU); ctx.fill();

    // Small cooking fire under the pot.
    ctx.save();
    ctx.shadowColor = 'rgba(255,120,30,0.7)'; ctx.shadowBlur = 10;
    let g = ctx.createLinearGradient(0, 4, 0, -22);
    g.addColorStop(0, '#ff4c1b'); g.addColorStop(0.6, '#ff941f'); g.addColorStop(1, 'rgba(255,190,70,0.5)');
    const H = 25 * (1 + Math.sin(t * 10 + seed) * 0.08);
    ctx.fillStyle = g;
    flameTongue(ctx, -8, 3, 6, H * 0.68, -1.5 + Math.sin(t * 8.6 + seed) * 2, g);
    flameTongue(ctx, 8, 3, 6, H * 0.62, 1.5 + Math.sin(t * 9.4 + seed) * 2, g);
    flameTongue(ctx, 0, 3, 9, H, Math.sin(t * 7.4 + seed) * 2.4, g);
    ctx.restore();
    // Charred logs.
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i += 2) {
      ctx.strokeStyle = '#3a2618'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-23, 2 + i * 3); ctx.lineTo(24, 5 - i * 3); ctx.stroke();
      ctx.strokeStyle = '#7b4f2f'; ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.moveTo(-23, 1 + i * 3); ctx.lineTo(24, 4 - i * 3); ctx.stroke();
    }

    // Forked posts.
    drawWoodBeam(ctx, -34, 0, -34, -64, 6.2, false);
    drawWoodBeam(ctx, 34, 0, 34, -64, 6.2, false);
    drawWoodBeam(ctx, -34, -62, -40, -74, 4.2, false);
    drawWoodBeam(ctx, -34, -62, -28, -74, 4.2, false);
    drawWoodBeam(ctx, 34, -62, 40, -74, 4.2, false);
    drawWoodBeam(ctx, 34, -62, 28, -74, 4.2, false);

    // Spit rod.
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#3a2515'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-43, -63); ctx.lineTo(43, -63); ctx.stroke();
    ctx.strokeStyle = '#a06b3e'; ctx.lineWidth = 4.6; ctx.beginPath(); ctx.moveTo(-43, -64); ctx.lineTo(43, -64); ctx.stroke();
    ctx.fillStyle = '#d7b165'; ctx.beginPath(); ctx.arc(-43, -63, 3.8, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(43, -63, 3.8, 0, TAU); ctx.fill();

    // Hanging chains.
    ctx.strokeStyle = '#8996a2'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-15, -62); ctx.lineTo(-15, -46); ctx.moveTo(15, -62); ctx.lineTo(15, -46); ctx.stroke();

    // Iron pot.
    const sway = Math.sin(t * 1.9 + seed * 0.01) * 0.8;
    ctx.save();
    ctx.translate(sway, 0);
    ctx.beginPath();
    ctx.moveTo(-21, -46);
    ctx.bezierCurveTo(-23, -31, -17, -15, 0, -14);
    ctx.bezierCurveTo(17, -15, 23, -31, 21, -46);
    ctx.closePath();
    const pot = ctx.createLinearGradient(-21, 0, 21, 0);
    pot.addColorStop(0, '#303b46'); pot.addColorStop(0.35, '#526170'); pot.addColorStop(0.65, '#222b34'); pot.addColorStop(1, '#0e141b');
    ctx.fillStyle = pot; ctx.fill();
    ctx.strokeStyle = 'rgba(7,12,17,0.85)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(205,226,243,0.32)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-14, -37); ctx.quadraticCurveTo(-13, -24, -4, -19); ctx.stroke();
    // Side handles.
    ctx.strokeStyle = '#394754'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-20, -41); ctx.quadraticCurveTo(-29, -38, -21, -29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, -41); ctx.quadraticCurveTo(29, -38, 21, -29); ctx.stroke();
    // Rim and bubbling stew.
    ctx.fillStyle = '#34434f';
    ctx.beginPath(); ctx.ellipse(0, -46, 22.5, 6.4, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#9aaab8'; ctx.lineWidth = 1.6; ctx.stroke();
    const stew = ctx.createRadialGradient(-4, -47, 1, 0, -46.5, 19);
    stew.addColorStop(0, '#f0b04a'); stew.addColorStop(0.55, '#c26a26'); stew.addColorStop(1, '#7d3d1c');
    ctx.fillStyle = stew;
    ctx.beginPath(); ctx.ellipse(0, -46.2, 17.4, 4.2, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 3; i++) {
      const ph = (t * 1.1 + i * 0.37 + sr(seed, i) * 0.2) % 1;
      ctx.strokeStyle = 'rgba(255,224,150,' + ((1 - ph) * 0.75).toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(-8 + i * 8, -46.2, 0.8 + ph * 2.8, 0, TAU); ctx.stroke();
    }
    // Steam.
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.26 + i * 0.31 + sr(seed, i + 7) * 0.1) % 1;
      const bx = -9 + i * 9 + Math.sin(ph * 6 + i) * 5;
      const by = -50 - ph * 35;
      ctx.strokeStyle = 'rgba(244,249,255,' + ((1 - ph) * 0.36).toFixed(3) + ')';
      ctx.lineWidth = 2.2 + ph * 2;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx - 6 + Math.sin(ph * 8 + i) * 4, by - 9, bx + 2, by - 19); ctx.stroke();
    }
    ctx.restore();

    // Snow heaped around the post feet.
    ctx.fillStyle = 'rgba(248,252,255,0.94)';
    ctx.beginPath(); ctx.ellipse(-34, 3, 12, 4.2, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(34, 3.4, 12, 4.2, 0, 0, TAU); ctx.fill();
    ctx.restore();
    drawStructureBar(ctx, e, x, y - 96 * s, 54 * s);
  }

  function drawCabinWindow(ctx, cx, cy, lit, t) {
    // Teal shutters.
    fillRoundRect(ctx, cx - 20, cy - 15, 7, 30, 2, '#2e6d6b');
    fillRoundRect(ctx, cx + 13, cy - 15, 7, 30, 2, '#2e6d6b');
    ctx.strokeStyle = 'rgba(15,46,46,0.65)'; ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(cx - 18.5, cy - 9 + i * 7); ctx.lineTo(cx - 14.5, cy - 9 + i * 7);
      ctx.moveTo(cx + 14.5, cy - 9 + i * 7); ctx.lineTo(cx + 18.5, cy - 9 + i * 7); ctx.stroke();
    }
    // Frame and glass.
    fillRoundRect(ctx, cx - 14, cy - 16, 28, 32, 3, '#3b2616');
    if (lit) {
      const g = ctx.createLinearGradient(0, cy - 13, 0, cy + 13);
      g.addColorStop(0, '#fff5c4'); g.addColorStop(0.55, '#ffd36e'); g.addColorStop(1, '#f09a3a');
      fillRoundRect(ctx, cx - 11, cy - 13, 22, 26, 1.5, g);
      // Tiny warm interior shapes.
      ctx.fillStyle = 'rgba(120,60,20,0.32)';
      ctx.beginPath(); ctx.ellipse(cx + 3, cy + 7, 6, 7, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,250,215,0.5)';
      ctx.beginPath(); ctx.moveTo(cx - 10, cy - 12); ctx.lineTo(cx - 2, cy - 12); ctx.lineTo(cx - 10, cy - 2); ctx.closePath(); ctx.fill();
    } else {
      const g = ctx.createLinearGradient(0, cy - 13, 0, cy + 13);
      g.addColorStop(0, '#50728a'); g.addColorStop(1, '#243b4f');
      fillRoundRect(ctx, cx - 11, cy - 13, 22, 26, 1.5, g);
      ctx.fillStyle = 'rgba(210,235,250,0.3)';
      ctx.beginPath(); ctx.moveTo(cx - 10, cy - 12); ctx.lineTo(cx - 2, cy - 12); ctx.lineTo(cx - 10, cy - 2); ctx.closePath(); ctx.fill();
    }
    // Mullions.
    ctx.strokeStyle = '#4a2f1a'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx, cy - 13); ctx.lineTo(cx, cy + 13); ctx.moveTo(cx - 11, cy); ctx.lineTo(cx + 11, cy); ctx.stroke();
    // Snow on the sill.
    ctx.fillStyle = '#f9fcff';
    ctx.beginPath(); ctx.ellipse(cx, cy + 17, 16, 3.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(180,211,235,0.7)';
    ctx.beginPath(); ctx.ellipse(cx + 2, cy + 19, 11, 1.5, 0, 0, Math.PI); ctx.fill();
    if (lit) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const gl = ctx.createRadialGradient(cx, cy, 2, cx, cy, 40);
      gl.addColorStop(0, 'rgba(255,190,86,0.24)'); gl.addColorStop(0.5, 'rgba(255,160,60,0.08)'); gl.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, 40, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawCabin(ctx, e, t) {
    const x = ex(e), y = ey(e);
    const seed = seedOf(e, x, y);
    const hit = hitShake(e, t, seed);
    const s = clamp(num(firstNum(e.scale, e.size, 1), 1), 0.6, 2);
    const widthScale = clamp(num(firstNum(e.width, e.w, 172), 172) / 172, 0.75, 1.8);
    const rot = rotationOf(e);
    const lit = isLit(e);
    softShadow(ctx, x + 6, y + 7, 104 * s * widthScale, 27 * s, 0.28);

    ctx.save();
    ctx.translate(x + hit.x, y + hit.y * 0.3);
    ctx.rotate(rot);
    ctx.scale(s * widthScale, s);
    if (hit.flash > 0) ctx.filter = 'brightness(' + (1 + hit.flash * 0.55).toFixed(2) + ')';

    // Snow banks behind the house.
    ctx.fillStyle = 'rgba(236,247,255,0.95)';
    ctx.beginPath(); ctx.ellipse(-58, -1, 58, 12, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(62, 1, 52, 11, 0, 0, TAU); ctx.fill();

    // Stone foundation.
    fillRoundRect(ctx, -74, -16, 148, 17, 4, '#566573');
    ctx.fillStyle = '#748494';
    for (let i = 0; i < 8; i++) fillRoundRect(ctx, -71 + i * 17.6, -14, 14.5, 11, 2.5, i % 2 ? '#6f8090' : '#7e8f9f');
    ctx.strokeStyle = 'rgba(29,40,52,0.5)'; ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(-63 + i * 17.6, -13); ctx.lineTo(-63 + i * 17.6, -2); ctx.stroke(); }
    ctx.fillStyle = 'rgba(248,252,255,0.9)';
    ctx.beginPath(); ctx.ellipse(-60, 1, 22, 5.2, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(63, 1.4, 20, 4.8, 0, 0, TAU); ctx.fill();

    // Log wall.
    const wall = ctx.createLinearGradient(0, -78, 0, -6);
    wall.addColorStop(0, '#a87649'); wall.addColorStop(0.55, '#8d603b'); wall.addColorStop(1, '#704a2c');
    fillRoundRect(ctx, -63, -79, 126, 66, 5, wall);
    ctx.save();
    pathRoundRect(ctx, -63, -79, 126, 66, 5);
    ctx.clip();
    ctx.strokeStyle = 'rgba(49,29,15,0.32)'; ctx.lineWidth = 1.7;
    for (let ly = -69; ly < -12; ly += 11.5) {
      ctx.beginPath(); ctx.moveTo(-66, ly); ctx.quadraticCurveTo(0, ly + 2.2, 66, ly); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,220,165,0.15)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-63, ly + 2.6); ctx.quadraticCurveTo(0, ly + 4.7, 63, ly + 2.6); ctx.stroke();
      ctx.strokeStyle = 'rgba(49,29,15,0.32)'; ctx.lineWidth = 1.7;
    }
    ctx.restore();
    // Corner logs with pale end-grain rings.
    for (let side = -1; side <= 1; side += 2) {
      const cxp = side * 59;
      const cg = ctx.createLinearGradient(cxp - 6, 0, cxp + 6, 0);
      cg.addColorStop(0, '#7c5433'); cg.addColorStop(0.5, '#9a6c43'); cg.addColorStop(1, '#5e3d24');
      fillRoundRect(ctx, cxp - 6.5, -80, 13, 69, 3, cg);
      ctx.strokeStyle = 'rgba(43,25,13,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
      for (let ly = -72; ly < -15; ly += 13) {
        ctx.fillStyle = '#bf9567'; ctx.beginPath(); ctx.arc(cxp, ly, 2.3, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(86,52,26,0.65)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(cxp, ly, 1, 0, TAU); ctx.stroke();
      }
    }

    // Windows on either side of the door.
    drawCabinWindow(ctx, -42, -47, lit, t);
    drawCabinWindow(ctx, 42, -47, lit, t);

    // Arched plank door.
    ctx.beginPath();
    ctx.moveTo(-19, -2); ctx.lineTo(-19, -48); ctx.quadraticCurveTo(-19, -67, 0, -67); ctx.quadraticCurveTo(19, -67, 19, -48); ctx.lineTo(19, -2); ctx.closePath();
    const door = ctx.createLinearGradient(-19, 0, 19, 0);
    door.addColorStop(0, '#6e4528'); door.addColorStop(0.5, '#5c381f'); door.addColorStop(1, '#432816');
    ctx.fillStyle = door; ctx.fill();
    ctx.strokeStyle = '#2c190d'; ctx.lineWidth = 2.3; ctx.stroke();
    ctx.strokeStyle = 'rgba(26,15,8,0.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-9.5, -64); ctx.lineTo(-9.5, -3); ctx.moveTo(0, -67); ctx.lineTo(0, -3); ctx.moveTo(9.5, -64); ctx.lineTo(9.5, -3);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,218,166,0.2)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-16.6, -46); ctx.lineTo(-16.6, -6); ctx.stroke();
    // Handle and letter slot.
    fillRoundRect(ctx, 9, -33, 4.8, 8, 2, '#e7bd57');
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(10.6, -31, 1, 0, TAU); ctx.fill();
    fillRoundRect(ctx, -6, -27, 12, 3, 1.5, '#2e1b10');
    // Pine wreath with red bow.
    ctx.strokeStyle = '#2d744f'; ctx.lineWidth = 4.8; ctx.beginPath(); ctx.arc(0, -46, 7.4, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(116,190,142,0.5)'; ctx.lineWidth = 1.4; ctx.setLineDash([2.4, 3.6]); ctx.beginPath(); ctx.arc(0, -46, 7.4, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.256 + 0.4;
      ctx.fillStyle = '#d84040'; ctx.beginPath(); ctx.arc(Math.cos(a) * 7.4, -46 + Math.sin(a) * 7.4, 1.25, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#d84040';
    ctx.beginPath(); ctx.moveTo(0, -38.5); ctx.lineTo(-4.6, -35.6); ctx.lineTo(-3.4, -39.2); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -38.5); ctx.lineTo(4.6, -35.6); ctx.lineTo(3.4, -39.2); ctx.closePath(); ctx.fill();
    // Step and snow piled against threshold.
    fillRoundRect(ctx, -25, -3, 50, 7, 3, '#697988');
    ctx.fillStyle = 'rgba(240,248,254,0.85)';
    ctx.beginPath(); ctx.ellipse(-16, 3, 11, 3, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(17, 3.2, 10, 2.8, 0, 0, TAU); ctx.fill();

    // Dark timber roof underlayer.
    ctx.beginPath();
    ctx.moveTo(0, -180); ctx.lineTo(-111, -82); ctx.lineTo(-96, -70); ctx.lineTo(96, -70); ctx.lineTo(111, -82);
    ctx.closePath();
    ctx.fillStyle = '#4a2f1e'; ctx.fill();
    ctx.strokeStyle = 'rgba(33,20,12,0.8)'; ctx.lineWidth = 1.9; ctx.lineJoin = 'round'; ctx.stroke();
    // Thick, snow-covered pitched roof with scalloped eaves.
    ctx.beginPath();
    ctx.moveTo(0, -180);
    ctx.quadraticCurveTo(-23, -157, -83, -109);
    ctx.quadraticCurveTo(-104, -96, -111, -85);
    ctx.quadraticCurveTo(-105, -74, -91, -78);
    ctx.quadraticCurveTo(-80, -71, -67, -76);
    ctx.quadraticCurveTo(-54, -70, -40, -76);
    ctx.quadraticCurveTo(-26, -71, -12, -76);
    ctx.quadraticCurveTo(0, -71, 12, -76);
    ctx.quadraticCurveTo(26, -71, 40, -76);
    ctx.quadraticCurveTo(54, -70, 67, -76);
    ctx.quadraticCurveTo(80, -71, 91, -78);
    ctx.quadraticCurveTo(105, -74, 111, -85);
    ctx.quadraticCurveTo(104, -96, 83, -109);
    ctx.quadraticCurveTo(23, -157, 0, -180);
    ctx.closePath();
    const roofSnow = ctx.createLinearGradient(0, -182, 0, -70);
    roofSnow.addColorStop(0, '#ffffff'); roofSnow.addColorStop(0.45, '#f4fafe'); roofSnow.addColorStop(0.8, '#d9eaf7'); roofSnow.addColorStop(1, '#bed9ee');
    ctx.fillStyle = roofSnow; ctx.fill();
    ctx.strokeStyle = 'rgba(122,163,199,0.7)'; ctx.lineWidth = 2.1; ctx.stroke();
    // Soft blue shadow under the snow lip and wind-carved roof ridges.
    ctx.strokeStyle = 'rgba(142,183,216,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-96, -84); ctx.quadraticCurveTo(-78, -78, -66, -82); ctx.quadraticCurveTo(-53, -76, -40, -82);
    ctx.quadraticCurveTo(-26, -77, -12, -82); ctx.quadraticCurveTo(0, -77, 12, -82);
    ctx.quadraticCurveTo(26, -77, 40, -82); ctx.quadraticCurveTo(53, -76, 66, -82); ctx.quadraticCurveTo(78, -78, 96, -84);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-12, -166); ctx.quadraticCurveTo(-38, -140, -66, -112); ctx.stroke();
    ctx.strokeStyle = 'rgba(169,201,228,0.42)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(16, -164); ctx.quadraticCurveTo(46, -133, 75, -104); ctx.stroke();
    // Icicles hanging from the front eaves.
    const drips = [-86, -72, -57, -42, -27, -10, 8, 24, 39, 55, 70, 86];
    for (let i = 0; i < drips.length; i++) {
      const len = 6 + sr(seed, i + 91) * 12;
      const dx = drips[i] + (sr(seed, i + 101) - 0.5) * 5;
      ctx.fillStyle = 'rgba(215,242,255,0.92)';
      ctx.beginPath(); ctx.moveTo(dx - 2.6, -76); ctx.lineTo(dx + 2.6, -76); ctx.lineTo(dx + 0.4, -76 + len); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(141,196,230,0.6)'; ctx.lineWidth = 0.9; ctx.stroke();
    }

    // Chimney rising through the snow on the right.
    ctx.fillStyle = '#627384';
    fillRoundRect(ctx, 32, -160, 23, 43, 2, '#627384');
    ctx.strokeStyle = 'rgba(29,40,53,0.75)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(28,39,51,0.4)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(33, -148); ctx.lineTo(54, -148); ctx.moveTo(33, -136); ctx.lineTo(54, -136); ctx.moveTo(43, -160); ctx.lineTo(43, -148);
    ctx.moveTo(38, -148); ctx.lineTo(38, -136); ctx.moveTo(49, -136); ctx.lineTo(49, -124); ctx.moveTo(43, -124); ctx.lineTo(43, -118);
    ctx.stroke();
    fillRoundRect(ctx, 28.5, -165, 30, 8, 2.5, '#4d5b69');
    ctx.strokeStyle = 'rgba(20,28,38,0.7)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = '#fbfdff';
    ctx.beginPath(); ctx.ellipse(43.5, -166, 16.5, 5.4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(180,211,236,0.75)';
    ctx.beginPath(); ctx.ellipse(44, -163.6, 13, 1.9, 0, 0, Math.PI); ctx.fill();
    if (lit) {
      // Smoke curls.
      for (let i = 0; i < 4; i++) {
        const ph = (t * 0.17 + i * 0.25 + sr(seed, i + 17) * 0.07) % 1;
        const sx = 44 - ph * 24 + Math.sin(ph * 8 + i * 1.8) * 6;
        const sy = -170 - ph * 54;
        ctx.fillStyle = 'rgba(226,235,243,' + ((1 - ph) * 0.24).toFixed(3) + ')';
        ctx.beginPath(); ctx.ellipse(sx, sy, 5 + ph * 10, 4.5 + ph * 8, -0.2, 0, TAU); ctx.fill();
      }
    }

    // Drifts in front of the foundation.
    ctx.fillStyle = 'rgba(249,253,255,0.95)';
    ctx.beginPath(); ctx.ellipse(-70, 2.5, 26, 8, -0.04, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(69, 3, 27, 8, 0.05, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(188,216,238,0.55)';
    ctx.beginPath(); ctx.ellipse(-78, 5.5, 12, 2.6, 0, 0, TAU); ctx.fill();
    ctx.restore();

    drawStructureBar(ctx, e, x, y - 196 * s, 72 * s * widthScale);
  }

  function drawSnowman(ctx, e, t) {
    const x = ex(e), y = ey(e);
    const seed = seedOf(e, x, y);
    const hit = hitShake(e, t, seed);
    const s = clamp(num(firstNum(e.scale, e.size, 1), 1), 0.55, 2.1);
    softShadow(ctx, x + 4, y + 3, 34 * s, 11 * s, 0.24);
    ctx.save();
    ctx.translate(x + hit.x, y + hit.y * 0.3);
    ctx.scale(s, s);
    if (hit.flash > 0) ctx.filter = 'brightness(' + (1 + hit.flash * 0.65).toFixed(2) + ')';

    // Snowy plinth and twig arms behind the body.
    ctx.fillStyle = 'rgba(247,252,255,0.95)';
    ctx.beginPath(); ctx.ellipse(0, 2, 35, 9, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#5b3a22'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // left twig arm
    ctx.beginPath(); ctx.moveTo(-19, -55); ctx.quadraticCurveTo(-30, -59, -39, -67); ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-29, -59); ctx.lineTo(-31, -70); ctx.moveTo(-35, -63); ctx.lineTo(-44, -61); ctx.stroke();
    // right twig arm, with a little red mitten tied on
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(19, -55); ctx.quadraticCurveTo(31, -58, 40, -66); ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(29, -58); ctx.lineTo(32, -70); ctx.moveTo(35, -62); ctx.lineTo(45, -59); ctx.stroke();
    ctx.fillStyle = '#d83c3c'; ctx.beginPath(); ctx.ellipse(41, -67, 5.2, 4.2, 0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f4eee2'; ctx.beginPath(); ctx.ellipse(38.5, -64.5, 2.4, 2, 0.4, 0, TAU); ctx.fill();

    // Three snowballs with soft blue shading.
    function snowBall(cx, cy, r) {
      const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.12, cx, cy, r);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#f4f9fd'); g.addColorStop(1, '#c9deee');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(116,154,187,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    snowBall(0, -23, 26);
    snowBall(0, -55, 19.5);
    snowBall(0, -82, 15);

    // Coal buttons.
    ctx.fillStyle = '#26313d';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0.8, -62 + i * 10.5, 2.3, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(0.1, -62.8, 0.8, 0, TAU); ctx.fill();

    // Red scarf and a fluttering tail.
    const flut = Math.sin(t * 2.6 + seed * 0.02) * 2.2;
    ctx.beginPath();
    ctx.moveTo(11, -68); ctx.quadraticCurveTo(20 + flut, -62, 18 + flut, -45 + flut * 0.4); ctx.lineTo(10 + flut, -46); ctx.quadraticCurveTo(12, -57, 5, -65); ctx.closePath();
    const sg = ctx.createLinearGradient(6, -68, 20, -45);
    sg.addColorStop(0, '#e44747'); sg.addColorStop(1, '#b52c34');
    ctx.fillStyle = sg; ctx.fill();
    ctx.strokeStyle = 'rgba(99,20,27,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,238,220,0.82)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(11.5 + flut * 0.7, -57); ctx.lineTo(17 + flut * 0.8, -56); ctx.moveTo(10.5 + flut, -50); ctx.lineTo(16.5 + flut, -49); ctx.stroke();
    fillRoundRect(ctx, -17, -70, 34, 8, 4, '#d93c3f');
    ctx.strokeStyle = 'rgba(95,18,25,0.65)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,236,214,0.85)';
    ctx.fillRect(-14, -69, 3, 6); ctx.fillRect(-4, -69, 3, 6); ctx.fillRect(6, -69, 3, 6);

    // Face: coal eyes, carrot nose, dotted smile.
    ctx.fillStyle = '#222c37';
    ctx.beginPath(); ctx.arc(-5, -85, 2, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(5.3, -85, 2, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.arc(-5.6, -85.7, 0.7, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(4.7, -85.7, 0.7, 0, TAU); ctx.fill();
    const ng = ctx.createLinearGradient(1, -81, 24, -78);
    ng.addColorStop(0, '#ffb347'); ng.addColorStop(1, '#e8741e');
    ctx.fillStyle = ng;
    ctx.beginPath(); ctx.moveTo(1.5, -82.5); ctx.lineTo(24, -77.4); ctx.lineTo(1.2, -77.4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(142,63,13,0.6)'; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.fillStyle = '#2a333d';
    for (let i = 0; i < 5; i++) {
      const mx = -8 + i * 3.8;
      ctx.beginPath(); ctx.arc(mx, -75.2 + Math.sin((i / 4) * PI) * 2.6, 1.05, 0, TAU); ctx.fill();
    }
    // Rosy apple cheeks.
    ctx.fillStyle = 'rgba(240,128,128,0.28)';
    ctx.beginPath(); ctx.ellipse(-9, -80.5, 3.2, 2.1, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9.8, -80.5, 3.2, 2.1, 0, 0, TAU); ctx.fill();

    // Top hat with a red band and a dusting of snow.
    ctx.fillStyle = '#27313d';
    ctx.beginPath(); ctx.ellipse(0, -96, 16.5, 4.6, -0.04, 0, TAU); ctx.fill();
    ctx.fillStyle = '#303c4a';
    ctx.beginPath();
    ctx.moveTo(-10.5, -97); ctx.lineTo(-9.2, -120); ctx.quadraticCurveTo(0, -123, 9.4, -120); ctx.lineTo(10.8, -97); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(13,19,27,0.75)'; ctx.lineWidth = 1.3; ctx.stroke();
    fillRoundRect(ctx, -10.2, -103, 20.5, 5, 1.5, '#d74242');
    ctx.fillStyle = '#fbfdff';
    ctx.beginPath(); ctx.ellipse(-3, -121, 9.5, 2.8, -0.05, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,140,0.24)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-7.6, -116); ctx.lineTo(-7.1, -104); ctx.stroke();
    ctx.restore();
    drawStructureBar(ctx, e, x, y - 132 * s, 54 * s);
  }

  function drawPineBanner(ctx, e, t) {
    const x = ex(e), y = ey(e);
    const seed = seedOf(e, x, y);
    const hit = hitShake(e, t, seed);
    const s = clamp(num(firstNum(e.scale, e.size, 1), 1), 0.55, 2.1);
    const flip = (e.flip === true || e.flipX === true || num(firstNum(e.facing, e.dir, 1), 1) < 0) ? -1 : 1;
    softShadow(ctx, x + 4, y + 3, 24 * s, 8 * s, 0.22);

    ctx.save();
    ctx.translate(x + hit.x, y + hit.y * 0.3);
    ctx.scale(s * flip, s);
    if (hit.flash > 0) ctx.filter = 'brightness(' + (1 + hit.flash * 0.65).toFixed(2) + ')';
    ctx.fillStyle = 'rgba(246,251,255,0.95)';
    ctx.beginPath(); ctx.ellipse(0, 2.4, 19, 6, 0, 0, TAU); ctx.fill();

    // Pole.
    const pole = ctx.createLinearGradient(-4, 0, 4, 0);
    pole.addColorStop(0, '#bd8955'); pole.addColorStop(0.5, '#8a5a34'); pole.addColorStop(1, '#56361f');
    fillRoundRect(ctx, -3.4, -128, 6.8, 131, 3, pole);
    ctx.strokeStyle = 'rgba(41,24,12,0.75)'; ctx.lineWidth = 1.2; ctx.stroke();
    // Gold finial.
    ctx.fillStyle = '#e3bd5a'; ctx.beginPath(); ctx.arc(0, -133, 5.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#8d651b'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(-1.5, -134.5, 1.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f9fcff'; ctx.beginPath(); ctx.ellipse(-0.5, -136.8, 5.6, 2.3, 0, 0, TAU); ctx.fill();

    // Cloth banner with a rolling wave.
    const w1 = Math.sin(t * 2.9 + seed * 0.02) * 5.2;
    const w2 = Math.sin(t * 2.9 + 1.3 + seed * 0.02) * 4.4;
    const w3 = Math.sin(t * 2.3 + 0.8 + seed * 0.02) * 3;
    ctx.beginPath();
    ctx.moveTo(3, -116);
    ctx.bezierCurveTo(22, -120 + w1 * 0.3, 44, -114 + w1 * 0.8, 69, -117 + w1);
    ctx.lineTo(66 + w2 * 0.3, -86 + w2 * 0.6);
    ctx.lineTo(69 + w3 * 0.3, -72 + w3);
    ctx.bezierCurveTo(45, -68 + w2 * 0.9, 24, -74 + w2 * 0.4, 3, -72);
    ctx.closePath();
    const bg = ctx.createLinearGradient(3, -118, 66, -72);
    bg.addColorStop(0, '#2c8762'); bg.addColorStop(0.5, '#1f6e52'); bg.addColorStop(1, '#16503f');
    ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = '#e6c46b'; ctx.lineWidth = 2.3; ctx.lineJoin = 'round'; ctx.stroke();
    // Inner stitched border.
    ctx.strokeStyle = 'rgba(246,231,174,0.55)'; ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(8, -112); ctx.quadraticCurveTo(35, -110 + w1 * 0.4, 62, -112 + w1 * 0.85);
    ctx.lineTo(61 + w2 * 0.2, -86 + w2 * 0.5); ctx.lineTo(62 + w3 * 0.25, -78 + w3 * 0.8);
    ctx.quadraticCurveTo(35, -78 + w2 * 0.7, 8, -77);
    ctx.closePath(); ctx.stroke();
    // Fold hints in the cloth.
    ctx.strokeStyle = 'rgba(8,45,34,0.28)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(25, -112 + w1 * 0.3); ctx.quadraticCurveTo(22 + w1 * 0.4, -94, 25, -76 + w2 * 0.4);
    ctx.moveTo(47, -112 + w1 * 0.7); ctx.quadraticCurveTo(44 + w2 * 0.4, -94, 47, -75 + w3 * 0.6);
    ctx.stroke();
    // White pine emblem.
    const emx = 35 + w1 * 0.3, emy = -96 + w1 * 0.15;
    ctx.fillStyle = '#f6f1da';
    for (let k = 0; k < 3; k++) {
      const ty = emy - 8 + k * 7.5;
      const hw = 4.5 + k * 3;
      ctx.beginPath(); ctx.moveTo(emx, ty - 7); ctx.lineTo(emx + hw, ty + 5); ctx.lineTo(emx - hw, ty + 5); ctx.closePath(); ctx.fill();
    }
    fillRoundRect(ctx, emx - 1.8, emy + 13, 3.6, 5, 1, '#e6c46b');
    // Gold tassels at the trailing corners.
    ctx.strokeStyle = '#e4bd5d'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(68 + w1 * 0.3, -114 + w1); ctx.lineTo(71 + w1 * 0.35, -104 + w1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(68 + w3 * 0.3, -76 + w3); ctx.lineTo(71 + w3 * 0.35, -65 + w3); ctx.stroke();

    // Crossbar and lashings.
    ctx.strokeStyle = '#4f331e'; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-5, -118); ctx.lineTo(72, -117 + w1 * 0.35); ctx.stroke();
    ctx.strokeStyle = '#a46e40'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-5, -118.6); ctx.lineTo(72, -117.6 + w1 * 0.35); ctx.stroke();
    ctx.fillStyle = '#e2bb5a'; ctx.beginPath(); ctx.arc(-5, -118, 3.4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(72, -117 + w1 * 0.35, 3.2, 0, TAU); ctx.fill();

    // Snow at the base and a frosted rope wrap.
    ctx.fillStyle = 'rgba(249,253,255,0.96)';
    ctx.beginPath(); ctx.ellipse(1, 3.4, 14, 4.8, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(230,218,190,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-3.8, -108); ctx.lineTo(3.8, -105); ctx.moveTo(-3.8, -104); ctx.lineTo(3.8, -101); ctx.stroke();
    ctx.restore();
    drawStructureBar(ctx, e, x, y - 154 * s, 52 * s);
  }

  function drawGoldenStatue(ctx, e, t) {
    const x = ex(e), y = ey(e);
    const seed = seedOf(e, x, y);
    const hit = hitShake(e, t, seed);
    const s = clamp(num(firstNum(e.scale, e.size, 1), 1), 0.55, 2.2);
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.1 + seed * 0.01);
    softShadow(ctx, x + 4, y + 4, 38 * s, 12 * s, 0.25, '30,24,20');

    ctx.save();
    ctx.translate(x + hit.x, y + hit.y * 0.3);
    ctx.scale(s, s);
    if (hit.flash > 0) ctx.filter = 'brightness(' + (1 + hit.flash * 0.55).toFixed(2) + ')';

    // Radiant gold aura.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const aura = ctx.createRadialGradient(0, -62, 4, 0, -62, 72);
    aura.addColorStop(0, 'rgba(255,214,105,' + (0.16 + pulse * 0.07).toFixed(3) + ')');
    aura.addColorStop(0.5, 'rgba(255,184,62,0.07)');
    aura.addColorStop(1, 'rgba(255,170,40,0)');
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, -62, 72, 0, TAU); ctx.fill();
    ctx.restore();

    // Pedestal and snow drift.
    ctx.fillStyle = 'rgba(246,251,255,0.95)';
    ctx.beginPath(); ctx.ellipse(0, 4, 36, 9, 0, 0, TAU); ctx.fill();
    const ped = ctx.createLinearGradient(-28, 0, 28, 0);
    ped.addColorStop(0, '#8c9da9'); ped.addColorStop(0.45, '#6e7f8f'); ped.addColorStop(1, '#3e4c5a');
    ctx.beginPath(); ctx.moveTo(-27, 2); ctx.lineTo(-23, -28); ctx.lineTo(23, -28); ctx.lineTo(27, 2); ctx.closePath();
    ctx.fillStyle = ped; ctx.fill();
    ctx.strokeStyle = 'rgba(25,35,47,0.75)'; ctx.lineWidth = 1.7; ctx.lineJoin = 'round'; ctx.stroke();
    fillRoundRect(ctx, -28, -33, 56, 8, 3, '#8b9ca9');
    ctx.strokeStyle = 'rgba(25,35,47,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
    // Stone seams.
    ctx.strokeStyle = 'rgba(30,42,55,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-9, -25); ctx.lineTo(-11, 1); ctx.moveTo(11, -25); ctx.lineTo(13, 1); ctx.moveTo(-23, -12); ctx.lineTo(24, -12); ctx.stroke();
    // Gold plaque.
    fillRoundRect(ctx, -15, -22, 30, 13, 2.5, '#e5bd57');
    ctx.strokeStyle = '#8f651e'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = 'rgba(107,72,16,0.72)';
    ctx.fillRect(-10, -18, 20, 1.4); ctx.fillRect(-7, -14.5, 14, 1.4);
    // Snow on pedestal shoulders.
    ctx.fillStyle = '#fafdff';
    ctx.beginPath(); ctx.ellipse(-21, -32, 9, 3.8, -0.1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(22, -31.5, 8, 3.4, 0.1, 0, TAU); ctx.fill();

    // Golden Dude trophy.
    const gold = ctx.createLinearGradient(-22, 0, 24, 0);
    gold.addColorStop(0, '#93641a'); gold.addColorStop(0.22, '#f8db7c'); gold.addColorStop(0.48, '#d59c2c');
    gold.addColorStop(0.72, '#fff1a6'); gold.addColorStop(1, '#8f6017');
    const goldDark = 'rgba(92,58,10,0.75)';

    // Statue boots and legs.
    fillRoundRect(ctx, -11, -40, 9.5, 8, 2.8, gold);
    fillRoundRect(ctx, 1.4, -40, 9.5, 8, 2.8, gold);
    // Parka torso, broad and heroic.
    ctx.beginPath();
    ctx.moveTo(-10, -39); ctx.quadraticCurveTo(-16, -42, -15.5, -53); ctx.quadraticCurveTo(-14, -63, -6, -65);
    ctx.lineTo(7, -65); ctx.quadraticCurveTo(15, -63, 15.5, -52); ctx.quadraticCurveTo(15, -42, 9.5, -39);
    ctx.closePath();
    ctx.fillStyle = gold; ctx.fill();
    ctx.strokeStyle = goldDark; ctx.lineWidth = 1.4; ctx.stroke();
    // Fur trim and zipper in relief.
    ctx.strokeStyle = 'rgba(255,247,196,0.75)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-9, -40.8); ctx.lineTo(9, -40.8); ctx.moveTo(0.6, -63); ctx.lineTo(0.6, -42); ctx.stroke();
    ctx.strokeStyle = goldDark; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-8, -50); ctx.lineTo(-3, -50); ctx.moveTo(4, -50); ctx.lineTo(9, -50); ctx.stroke();

    // Left arm on hip.
    ctx.strokeStyle = gold; ctx.lineWidth = 7.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-11, -60); ctx.quadraticCurveTo(-21, -54, -15.5, -45); ctx.lineTo(-8.5, -43); ctx.stroke();
    ctx.strokeStyle = goldDark; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-11.6, -63.5); ctx.quadraticCurveTo(-23.6, -55, -17.6, -44); ctx.stroke();

    // Right arm raised high, gripping the axe.
    ctx.strokeStyle = gold; ctx.lineWidth = 7.4;
    ctx.beginPath(); ctx.moveTo(11, -60); ctx.quadraticCurveTo(21, -64, 21, -76); ctx.stroke();
    ctx.strokeStyle = goldDark; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(12.8, -63); ctx.quadraticCurveTo(24, -65, 24.6, -76); ctx.stroke();

    // Golden axe, blade catching the light.
    ctx.save();
    ctx.translate(21.5, -77);
    ctx.rotate(0.22);
    ctx.strokeStyle = '#c8972d'; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, -31); ctx.stroke();
    ctx.strokeStyle = '#fff0a0'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-0.8, 5); ctx.lineTo(-0.8, -31); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -34); ctx.quadraticCurveTo(10, -38, 17, -31); ctx.quadraticCurveTo(18, -23, 11, -18); ctx.quadraticCurveTo(5, -21, 0, -21); ctx.closePath();
    ctx.fillStyle = gold; ctx.fill();
    ctx.strokeStyle = goldDark; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,252,220,0.8)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(9, -34); ctx.quadraticCurveTo(15, -31, 15, -25); ctx.stroke();
    ctx.restore();

    // Head, beanie and pom-pom.
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.arc(0.5, -73.5, 10.3, 0, TAU); ctx.fill();
    ctx.strokeStyle = goldDark; ctx.lineWidth = 1.4; ctx.stroke();
    // Face details in low relief.
    ctx.fillStyle = 'rgba(110,70,12,0.62)';
    ctx.beginPath(); ctx.ellipse(2.4, -74, 1.3, 1.8, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7.4, -74, 1.2, 1.7, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(110,70,12,0.6)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(2.4, -68.5); ctx.quadraticCurveTo(5.2, -66.8, 8, -68.6); ctx.stroke();
    // Beanie dome and folded cuff.
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.arc(0.5, -82, 10.8, PI, TAU); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = goldDark; ctx.lineWidth = 1.4; ctx.stroke();
    fillRoundRect(ctx, -11.3, -84.6, 23.8, 6, 3, gold);
    ctx.strokeStyle = goldDark; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(111,70,11,0.42)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-4.5, -92.5); ctx.lineTo(-5, -85); ctx.moveTo(4, -93); ctx.lineTo(4.4, -85); ctx.stroke();
    // Pom-pom.
    ctx.fillStyle = '#ffe99a'; ctx.beginPath(); ctx.arc(0.5, -95.2, 5.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = goldDark; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(-0.8, -96.8, 1.7, 0, TAU); ctx.fill();

    // Snow on the statue shoulders.
    ctx.fillStyle = 'rgba(250,253,255,0.95)';
    ctx.beginPath(); ctx.ellipse(-11.5, -63.8, 6.4, 2.2, -0.15, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9.2, -64.8, 5, 1.8, 0.2, 0, TAU); ctx.fill();

    // Animated glints and drifting golden motes.
    const glints = [[-19, -48], [14, -89], [25, -101], [-11, -79], [8, -28], [-30, -22], [20, -56]];
    for (let i = 0; i < glints.length; i++) {
      const tw = Math.max(0, Math.sin(t * 2.7 + i * 1.3 + seed * 0.01));
      if (tw > 0.12) drawSparkle(ctx, glints[i][0], glints[i][1], 2.4 + tw * 4.2, i % 2 ? '#fff7cf' : '#ffe27c', tw * 0.95);
    }
    for (let i = 0; i < 5; i++) {
      const ph = (t * 0.22 + i * 0.21 + sr(seed, i + 8) * 0.1) % 1;
      const gx2 = Math.sin(ph * 7 + i * 1.9) * (26 + ph * 12);
      const gy2 = -36 - ph * 64;
      ctx.fillStyle = 'rgba(255,225,125,' + ((1 - ph) * 0.7).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(gx2, gy2, 1.4 + ph * 1.2, 0, TAU); ctx.fill();
    }

    // Foreground drift.
    ctx.fillStyle = 'rgba(248,252,255,0.96)';
    ctx.beginPath(); ctx.ellipse(-19, 4.2, 15, 4.4, -0.05, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(22, 4.4, 13, 4, 0.08, 0, TAU); ctx.fill();
    ctx.restore();
    drawStructureBar(ctx, e, x, y - 138 * s, 56 * s);
  }

  function drawSnowBush(ctx, e, t) {
    const x = ex(e), y = ey(e), seed = seedOf(e, x, y);
    softShadow(ctx, x + 3, y + 3, 24, 8, 0.2);
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(246,251,255,0.94)'; ctx.beginPath(); ctx.ellipse(0, 2, 24, 6, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 4; i++) {
      const bx = -14 + i * 9.5, bh = 22 + sr(seed, i) * 16;
      ctx.fillStyle = i % 2 ? '#286851' : '#337a5e';
      ctx.beginPath(); ctx.moveTo(bx, 0); ctx.quadraticCurveTo(bx - 10, -bh * 0.5, bx + (sr(seed, i + 3) - 0.5) * 7, -bh); ctx.quadraticCurveTo(bx + 10, -bh * 0.5, bx + 2, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(248,252,255,0.9)';
      ctx.beginPath(); ctx.ellipse(bx + (sr(seed, i + 3) - 0.5) * 5, -bh * 0.7, 5.5, 2.8, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawSupplyCrate(ctx, e, t) {
    const x = ex(e), y = ey(e);
    softShadow(ctx, x + 3, y + 4, 28, 9, 0.22);
    ctx.save(); ctx.translate(x, y);
    const g = ctx.createLinearGradient(0, -36, 0, 0);
    g.addColorStop(0, '#b88450'); g.addColorStop(1, '#744b2b');
    fillRoundRect(ctx, -24, -36, 48, 38, 4, g);
    ctx.strokeStyle = 'rgba(43,26,13,0.75)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(48,29,15,0.45)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-24, -25); ctx.lineTo(24, -25); ctx.moveTo(-24, -12); ctx.lineTo(24, -12); ctx.moveTo(-10, -36); ctx.lineTo(-10, 2); ctx.moveTo(10, -36); ctx.lineTo(10, 2); ctx.stroke();
    ctx.fillStyle = 'rgba(248,252,255,0.95)';
    ctx.beginPath(); ctx.ellipse(0, -36, 25, 5.8, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /* Mitts - frozen companion and thawed helper                          */
  /* ------------------------------------------------------------------ */

  function getThawProgress(e) {
    let p = firstNum(e.thawProgress, e.thaw, e.progress, e.meltProgress, e.melt, e.rescueProgress);
    if (p === undefined) return undefined;
    const max = firstNum(e.thawMax, e.thawRequired, e.meltMax, e.progressMax);
    if (max && max > 0) p = p / max;
    else if (p > 1) p = p / 100;
    return clamp(p, 0, 1);
  }

  function isMittsFrozen(e) {
    if (typeof e.frozen === 'boolean') return e.frozen;
    if (typeof e.ice === 'boolean') return e.ice;
    const state = norm(e.state !== undefined ? e.state : (e.status !== undefined ? e.status : e.condition));
    if (state) {
      if (/\bfrozen\b|trapped|encased|iced|imprisoned/.test(state)) return true;
      if (/thawed|rescued|\bfreed\b|companion|following|working|carrying|\bidle\b|walk/.test(state)) return false;
    }
    const raw = rawOf(e);
    if (/\bfrozen\b|trapped|encased/.test(raw)) return true;
    if (/thawed|rescued|companion/.test(raw)) return false;
    if (typeof e.thawed === 'boolean') return !e.thawed;
    const p = getThawProgress(e);
    if (p !== undefined) return p < 0.999;
    return false;
  }

  function getCarryType(e) {
    const raw = rawOf(e);
    const c = e.carrying !== undefined ? e.carrying : (e.carry !== undefined ? e.carry : (e.load !== undefined ? e.load : (e.cargo !== undefined ? e.cargo : e.holding)));
    if (c && typeof c === 'object') {
      const t = norm(c.type !== undefined ? c.type : (c.kind !== undefined ? c.kind : (c.resource !== undefined ? c.resource : c.item)));
      const amt = firstNum(c.amount, c.count, c.qty);
      if (amt !== undefined && amt <= 0) return null;
      if (/wood|log|lumber|timber|plank/.test(t)) return 'wood';
      if (/stone|rock|ore|boulder/.test(t)) return 'stone';
      return null;
    }
    if (typeof c === 'string') {
      const t = norm(c);
      if (/wood|log|lumber|timber/.test(t)) return 'wood';
      if (/stone|rock|ore|boulder/.test(t)) return 'stone';
    }
    const ct = norm(e.carryType !== undefined ? e.carryType : (e.carryingType !== undefined ? e.carryingType : (e.resource !== undefined ? e.resource : (e.loadType !== undefined ? e.loadType : e.carryKind))));
    if (/wood|log|lumber|timber/.test(ct)) return 'wood';
    if (/stone|rock|ore|boulder/.test(ct)) return 'stone';
    const activity = norm(e.state !== undefined ? e.state : (e.task !== undefined ? e.task : e.job));
    if (/wood|log|lumber|timber/.test(activity)) return 'wood';
    if (/stone|rock|ore|quarry/.test(activity)) return 'stone';
    if (num(firstNum(e.wood, e.woodCount, 0), 0) > 0 && /wood|carry|lumber/.test(raw)) return 'wood';
    if (num(firstNum(e.stone, e.stoneCount, 0), 0) > 0 && /stone|carry|quarry/.test(raw)) return 'stone';
    return null;
  }

  function drawCarryLoad(ctx, carry, t, seed) {
    if (!carry) return;
    const bob = Math.sin(t * 6.2 + seed * 0.02) * 0.8;
    ctx.save();
    ctx.translate(0, bob);
    if (carry === 'wood') {
      // Three logs across the little helper's shoulders.
      for (let i = 0; i < 3; i++) {
        const ly = -36 - i * 6.3;
        const len = 66 - i * 5;
        ctx.save();
        ctx.translate(0, ly);
        ctx.rotate(-0.06 + i * 0.055);
        const wg = ctx.createLinearGradient(0, -4.2, 0, 4.2);
        wg.addColorStop(0, '#b57d49'); wg.addColorStop(0.5, '#8d5b34'); wg.addColorStop(1, '#5f3d22');
        fillRoundRect(ctx, -len / 2, -4.2, len, 8.4, 4.2, wg);
        ctx.strokeStyle = 'rgba(48,28,14,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
        // Cut ends.
        ctx.fillStyle = '#d9ad76';
        ctx.beginPath(); ctx.ellipse(-len / 2 + 2.5, 0, 3, 3.9, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(len / 2 - 2.5, 0, 3, 3.9, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(104,66,33,0.7)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.ellipse(-len / 2 + 2.5, 0, 1.3, 1.9, 0, 0, TAU); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(len / 2 - 2.5, 0, 1.3, 1.9, 0, 0, TAU); ctx.stroke();
        ctx.strokeStyle = 'rgba(42,24,12,0.32)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-len / 2 + 9, -1.2); ctx.quadraticCurveTo(0, 0.4, len / 2 - 9, -1.2); ctx.stroke();
        ctx.restore();
      }
      // Rope lashing.
      ctx.strokeStyle = '#ead9ac'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-2.5, -52); ctx.quadraticCurveTo(2.5, -45, -1, -31); ctx.stroke();
      ctx.strokeStyle = 'rgba(112,90,49,0.55)'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(-2.5, -52); ctx.lineTo(-1, -31); ctx.stroke();
    } else if (carry === 'stone') {
      // Frosty slate chunks stacked behind the hood.
      const rocks = [[-18, -31, 10.5, -0.2], [15, -33, 9.2, 0.3], [0, -43, 9.8, 0.1]];
      for (let i = 0; i < rocks.length; i++) {
        const r = rocks[i];
        ctx.save(); ctx.translate(r[0], r[1]); ctx.rotate(r[3]);
        const g = ctx.createLinearGradient(-r[2], -r[2], r[2], r[2]);
        g.addColorStop(0, '#9cacba'); g.addColorStop(0.5, '#6f8091'); g.addColorStop(1, '#485666');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-r[2], 1.5 * r[2] * 0.5); ctx.lineTo(-r[2] * 0.72, -r[2] * 0.62); ctx.lineTo(0, -r[2] * 0.9);
        ctx.lineTo(r[2] * 0.78, -r[2] * 0.5); ctx.lineTo(r[2], r[2] * 0.42); ctx.lineTo(0, r[2] * 0.68); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(26,38,52,0.7)'; ctx.lineWidth = 1.2; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.strokeStyle = 'rgba(235,246,255,0.3)'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(-r[2] * 0.7, -r[2] * 0.5); ctx.lineTo(0, -r[2] * 0.9); ctx.lineTo(r[2] * 0.4, -r[2] * 0.6); ctx.stroke();
        ctx.fillStyle = 'rgba(248,252,255,0.8)';
        ctx.beginPath(); ctx.ellipse(-r[2] * 0.1, -r[2] * 0.68, r[2] * 0.44, r[2] * 0.17, -0.1, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // Draws Mitts' cute companion body in local space (origin at the feet, facing +X).
  function drawCompanionBody(ctx, e, t, seed) {
    const carry = getCarryType(e);
    const moving = isMoving(e);
    const walk = t * 10.4 + seed * 0.013;
    const bob = moving ? -Math.abs(Math.sin(walk)) * 2.1 : Math.sin(t * 2.3 + seed * 0.03) * 0.75;

    // Boots stay close to the ground while the body bobs.
    for (let side = -1; side <= 1; side += 2) {
      const ph = walk + (side > 0 ? 0 : PI);
      const step = moving ? Math.sin(ph) * 3 : 0;
      const lift = moving ? Math.max(0, Math.sin(ph)) * 2.6 : 0;
      const bx = side * 7 + step;
      fillRoundRect(ctx, bx - 4.2, -6.4 - lift, 8.8, 6.4, 2.9, '#3d2f2b');
      ctx.fillStyle = 'rgba(255,225,190,0.2)';
      ctx.beginPath(); ctx.ellipse(bx + side * 1.7, -5.2 - lift, 2.8, 1.25, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(20,14,12,0.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(bx, -1.4 - lift, 4.2, 1.3, 0, 0, PI); ctx.stroke();
    }

    ctx.save();
    ctx.translate(0, bob);

    // Carried materials sit behind the body and hood.
    drawCarryLoad(ctx, carry, t, seed);

    // Teal winter cloak.
    ctx.beginPath();
    ctx.moveTo(-10, -41);
    ctx.quadraticCurveTo(-16, -31, -17, -11);
    ctx.quadraticCurveTo(0, -6.5, 17, -11);
    ctx.quadraticCurveTo(16, -31, 10, -41);
    ctx.quadraticCurveTo(0, -45, -10, -41);
    ctx.closePath();
    const cloak = ctx.createLinearGradient(-16, -42, 14, -8);
    cloak.addColorStop(0, '#35aeb2'); cloak.addColorStop(0.55, '#23888f'); cloak.addColorStop(1, '#15616a');
    ctx.fillStyle = cloak; ctx.fill();
    ctx.strokeStyle = '#0e4a52'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.stroke();
    // Quilted seams and a soft highlight.
    ctx.strokeStyle = 'rgba(9,66,73,0.36)'; ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-11.5, -32); ctx.quadraticCurveTo(-1, -27, 11.5, -32);
    ctx.moveTo(-13, -20); ctx.quadraticCurveTo(-1, -15.5, 13, -20);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(164,236,235,0.36)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-9.2, -37); ctx.quadraticCurveTo(-12.6, -29, -13, -21); ctx.stroke();
    // Front fur placket.
    ctx.strokeStyle = '#f4efe3'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(1, -40.5); ctx.quadraticCurveTo(3.2, -26, 2.2, -11.5); ctx.stroke();
    ctx.fillStyle = '#caa45a';
    ctx.beginPath(); ctx.arc(2.5, -32, 1.5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(2.7, -23, 1.5, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.ellipse(-7, -26, 4.4, 8, 0.18, 0, TAU); ctx.fill();
    // Fluffy cream hem.
    for (let fx = -15; fx <= 15; fx += 5) {
      const fy = -10.4 + (fx * fx) * 0.007;
      ctx.fillStyle = '#f3eee2';
      ctx.beginPath(); ctx.arc(fx, fy, 2.9, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(170,192,203,0.35)';
      ctx.beginPath(); ctx.arc(fx + 0.8, fy + 1.3, 1.45, 0, TAU); ctx.fill();
    }

    // Arms with red mittens.
    const swing = moving ? Math.sin(walk) * 3.2 : Math.sin(t * 1.9 + seed * 0.02) * 0.8;
    function arm(sx, sy, hx, hy, mittenR) {
      ctx.strokeStyle = '#0e4a52'; ctx.lineWidth = 7.8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.strokeStyle = '#2a9ca2'; ctx.lineWidth = 5.6;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(hx, hy); ctx.stroke();
      // Knit cuff.
      ctx.strokeStyle = '#f4efe3'; ctx.lineWidth = 4.2;
      const dx = hx - sx, dy = hy - sy, dl = Math.hypot(dx, dy) || 1;
      const cx = hx - dx / dl * 3.1, cy = hy - dy / dl * 3.1;
      ctx.beginPath(); ctx.moveTo(cx + dy / dl * 2.2, cy - dx / dl * 2.2); ctx.lineTo(cx - dy / dl * 2.2, cy + dx / dl * 2.2); ctx.stroke();
      // Red mitten.
      const mg = ctx.createRadialGradient(hx - 1.5, hy - 1.7, 0.5, hx, hy, mittenR + 0.7);
      mg.addColorStop(0, '#ff6b62'); mg.addColorStop(0.55, '#e43d3d'); mg.addColorStop(1, '#ad242b');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(hx, hy, mittenR, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(109,22,28,0.65)'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.fillStyle = 'rgba(255,235,225,0.38)';
      ctx.beginPath(); ctx.ellipse(hx - mittenR * 0.28, hy - mittenR * 0.3, mittenR * 0.32, mittenR * 0.2, -0.5, 0, TAU); ctx.fill();
    }
    if (carry) {
      arm(-8.6, -36, -15.5, -41.5, 4.3);
      arm(8.6, -36, 15.5, -41.5, 4.3);
    } else {
      const wave = Math.sin(t * 3.1 + seed * 0.02) * 1.7;
      arm(-8.4, -35, -16.4, -24 + swing, 4.3);
      arm(8.4, -35, 16.6, -25 - swing - wave, 4.3);
    }

    // Cream scarf with a fluttering tail.
    const flut = Math.sin(t * 2.7 + seed * 0.02) * 1.6;
    ctx.beginPath();
    ctx.moveTo(6, -43); ctx.quadraticCurveTo(13 + flut, -39, 12 + flut * 1.3, -30 + flut * 0.5); ctx.lineTo(7 + flut, -31);
    ctx.quadraticCurveTo(8.5, -36, 2, -43); ctx.closePath();
    ctx.fillStyle = '#ede4d1'; ctx.fill();
    ctx.strokeStyle = 'rgba(118,100,74,0.55)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = '#d74343'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(8.4 + flut * 0.8, -35.2); ctx.lineTo(11.4 + flut, -34.3); ctx.stroke();
    fillRoundRect(ctx, -10, -45.5, 20.5, 6.2, 3.1, '#f1e8d7');
    ctx.strokeStyle = 'rgba(118,100,74,0.5)'; ctx.lineWidth = 1; ctx.stroke();

    // Hood with a soft pointed crown.
    ctx.beginPath();
    ctx.moveTo(-7, -60); ctx.quadraticCurveTo(-11, -68.5, -2, -68); ctx.quadraticCurveTo(3, -67, 6, -61); ctx.closePath();
    ctx.fillStyle = '#1e7a83'; ctx.fill();
    ctx.strokeStyle = '#0e4a52'; ctx.lineWidth = 1.4; ctx.stroke();
    const hood = ctx.createRadialGradient(-5, -57, 2, 0, -50, 19);
    hood.addColorStop(0, '#43bfc1'); hood.addColorStop(0.55, '#25949a'); hood.addColorStop(1, '#14646d');
    ctx.fillStyle = hood;
    ctx.beginPath(); ctx.arc(0, -50, 16.6, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#0e4a52'; ctx.lineWidth = 1.7; ctx.stroke();
    // Ear-flap pompom buttons on the hood.
    ctx.fillStyle = '#f4efe3';
    ctx.beginPath(); ctx.arc(-14.6, -45.5, 3, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(86,99,102,0.45)'; ctx.lineWidth = 1; ctx.stroke();
    // Fluffy fur ring around the face.
    ctx.strokeStyle = '#f5f0e5'; ctx.lineWidth = 4.3;
    ctx.beginPath(); ctx.ellipse(0.6, -49.2, 12, 11.6, 0, 0, TAU); ctx.stroke();
    for (let i = 0; i < 10; i++) {
      const a = i * 0.628 + 0.3;
      ctx.fillStyle = i % 2 ? '#fbf7ee' : '#efe8d9';
      ctx.beginPath(); ctx.arc(0.6 + Math.cos(a) * 12.2, -49.2 + Math.sin(a) * 11.8, 2.5, 0, TAU); ctx.fill();
    }
    // Face.
    const face = ctx.createRadialGradient(-1.6, -52.2, 1.5, 1, -48.5, 11.2);
    face.addColorStop(0, '#ffe6ca'); face.addColorStop(0.7, '#f7cfa9'); face.addColorStop(1, '#eab88f');
    ctx.fillStyle = face;
    ctx.beginPath(); ctx.ellipse(1, -49, 9.4, 9.9, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(138,86,55,0.36)'; ctx.lineWidth = 1.1; ctx.stroke();
    // Rosy cheeks.
    ctx.fillStyle = 'rgba(240,122,117,0.4)';
    ctx.beginPath(); ctx.ellipse(-5.4, -45.2, 2.7, 1.8, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7.8, -45.1, 2.5, 1.7, 0, 0, TAU); ctx.fill();
    // Eyes looking forward.
    ctx.fillStyle = '#25201e';
    ctx.beginPath(); ctx.ellipse(-1.8, -49.8, 1.65, 2.1, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(5.2, -49.6, 1.6, 2.05, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath(); ctx.arc(-1.2, -50.6, 0.62, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(5.8, -50.4, 0.6, 0, TAU); ctx.fill();
    // Smile and button nose.
    ctx.strokeStyle = '#8f4e3f'; ctx.lineWidth = 1.25; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0.4, -44.4); ctx.quadraticCurveTo(2.2, -42.4, 4, -44.5); ctx.stroke();
    ctx.fillStyle = 'rgba(206,124,105,0.5)';
    ctx.beginPath(); ctx.ellipse(2.3, -46.7, 0.9, 0.7, 0, 0, TAU); ctx.fill();
    // Snowflake emblem stitched onto the hood.
    ctx.save();
    ctx.translate(-8.8, -58.2); ctx.rotate(0.2);
    ctx.strokeStyle = 'rgba(234,250,252,0.85)'; ctx.lineWidth = 1.15; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = i * PI / 3;
      ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 2.8, -Math.sin(a) * 2.8); ctx.lineTo(Math.cos(a) * 2.8, Math.sin(a) * 2.8); ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
  }

  function drawMitts(ctx, e, t, player, px, py) {
    const x = ex(e), y = ey(e);
    const seed = seedOf(e, x, y);
    const hit = hitShake(e, t, seed);
    const s = clamp(num(firstNum(e.scale, e.size, 1), 1), 0.65, 1.8);
    const facing = facingOf(e, px);
    const frozen = isMittsFrozen(e);
    softShadow(ctx, x + 3, y + 4, (frozen ? 33 : 26) * s, (frozen ? 10 : 8.5) * s, 0.24, '16,34,52');

    ctx.save();
    ctx.translate(x + hit.x, y + hit.y * 0.3);
    ctx.scale(facing * s, s);
    if (hit.flash > 0) ctx.filter = 'brightness(' + (1 + hit.flash * 0.7).toFixed(2) + ')';

    // Small snow plinth under Mitts.
    ctx.fillStyle = 'rgba(244,250,255,0.92)';
    ctx.beginPath(); ctx.ellipse(0, 2.5, frozen ? 30 : 22, frozen ? 7 : 5.2, 0, 0, TAU); ctx.fill();

    drawCompanionBody(ctx, e, t, seed);

    if (frozen) {
      // Translucent cyan ice block encasing the companion.
      const icePath = new Path2D();
      icePath.moveTo(-27, -2);
      icePath.lineTo(-31, -49);
      icePath.quadraticCurveTo(-30, -65, -15, -68);
      icePath.lineTo(13, -69);
      icePath.quadraticCurveTo(29, -67, 31, -48);
      icePath.lineTo(27, -2);
      icePath.quadraticCurveTo(25, 5, 14, 5);
      icePath.lineTo(-14, 5);
      icePath.quadraticCurveTo(-25, 5, -27, -2);
      icePath.closePath();

      const ig = ctx.createLinearGradient(0, -69, 0, 6);
      ig.addColorStop(0, 'rgba(208,249,255,0.66)');
      ig.addColorStop(0.45, 'rgba(108,208,244,0.4)');
      ig.addColorStop(1, 'rgba(64,154,208,0.58)');
      ctx.fillStyle = ig;
      ctx.fill(icePath);
      ctx.strokeStyle = 'rgba(204,247,255,0.92)';
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.stroke(icePath);

      // Inner glints, facets and frost cracks clipped to the block.
      ctx.save();
      ctx.clip(icePath);
      ctx.fillStyle = 'rgba(255,255,255,0.24)';
      ctx.beginPath(); ctx.moveTo(-22, -68); ctx.lineTo(-4, -68); ctx.lineTo(-18, -26); ctx.lineTo(-31, -32); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(18,95,150,0.18)';
      ctx.beginPath(); ctx.moveTo(31, -45); ctx.lineTo(31, 2); ctx.lineTo(15, 6); ctx.lineTo(18, -28); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-24, -54); ctx.lineTo(-12, -48); ctx.lineTo(-16, -37); ctx.lineTo(-6, -32);
      ctx.moveTo(22, -58); ctx.lineTo(12, -54); ctx.lineTo(16, -44);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(236,252,255,0.65)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-22, -3); ctx.quadraticCurveTo(0, 1.8, 23, -3); ctx.stroke();
      // Gleaming diagonal band.
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.moveTo(10, -72); ctx.lineTo(22, -72); ctx.lineTo(-8, 8); ctx.lineTo(-20, 8); ctx.closePath(); ctx.fill();
      ctx.restore();

      // Snowflake etched on the front of the ice.
      ctx.save();
      ctx.translate(0, -21);
      ctx.strokeStyle = 'rgba(236,253,255,0.72)';
      ctx.lineWidth = 1.45;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const a = i * PI / 3;
        const cx = Math.cos(a) * 7, cy = Math.sin(a) * 7;
        ctx.beginPath(); ctx.moveTo(-cx, -cy); ctx.lineTo(cx, cy); ctx.stroke();
        for (let side = -1; side <= 1; side += 2) {
          const bx = cx * 0.55, by = cy * 0.55;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(a + side * 0.85) * 2.6, by + Math.sin(a + side * 0.85) * 2.6);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Frosty sparkles around the block.
      drawSparkle(ctx, -20, -63, 3.6, '#ffffff', 0.65 + 0.3 * Math.sin(t * 2.4 + 1));
      drawSparkle(ctx, 25, -51, 3, '#e9fbff', 0.6 + 0.3 * Math.sin(t * 2.8 + 2.2));
      drawSparkle(ctx, 19, -8, 2.4, '#ffffff', 0.5 + 0.3 * Math.sin(t * 3.1 + 0.4));

      // Fresh snow at the foot of the block.
      ctx.fillStyle = 'rgba(248,252,255,0.96)';
      ctx.beginPath(); ctx.ellipse(-17, 4.5, 15, 4.4, -0.06, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(18, 4.8, 13, 4, 0.08, 0, TAU); ctx.fill();
    }
    ctx.restore();

    if (frozen) {
      // Thaw progress ring above the ice block.
      const progRaw = getThawProgress(e);
      const prog = progRaw === undefined ? 0 : progRaw;
      const rx = x, ry = y - 92 * s, rr = 12.5;
      ctx.save();
      ctx.translate(rx + hit.x * 0.4, ry);
      ctx.fillStyle = 'rgba(7,24,42,0.82)';
      ctx.beginPath(); ctx.arc(0, 0, rr + 4.5, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.stroke();
      if (prog > 0.001) {
        const pg = ctx.createLinearGradient(-rr, -rr, rr, rr);
        pg.addColorStop(0, '#ffb347'); pg.addColorStop(0.5, '#ffe66d'); pg.addColorStop(1, '#ff7b54');
        ctx.strokeStyle = pg;
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(0, 0, rr, -PI / 2, -PI / 2 + TAU * prog); ctx.stroke();
      }
      // Tiny warm sun/flame glyph in the centre.
      ctx.fillStyle = '#ffd36a';
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath(); ctx.arc(-1.2, -1.3, 1.4, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,211,106,0.75)'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const a = i * PI / 2 + t * 0.5;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 5.6, Math.sin(a) * 5.6); ctx.lineTo(Math.cos(a) * 7.1, Math.sin(a) * 7.1); ctx.stroke();
      }
      ctx.restore();
    } else {
      const bar = getHealthBar(e);
      if (bar) drawHealthBar(ctx, x, y - 88 * s, 44 * s, 5.5, bar.ratio, 'ally');
    }
  }

  /* ------------------------------------------------------------------ */
  /* Facing / movement helpers                                           */
  /* ------------------------------------------------------------------ */

  function facingOf(e, towardX) {
    if (!e || typeof e !== 'object') return 1;
    const f = e.facing !== undefined ? e.facing : (e.face !== undefined ? e.face : (e.dir !== undefined ? e.dir : e.direction));
    if (f && typeof f === 'object') {
      const fx = firstNum(f.x, f.dx);
      if (fx !== undefined && Math.abs(fx) > 0.01) return fx < 0 ? -1 : 1;
      if (e.flip === true || e.flipX === true) return -1;
    } else if (typeof f === 'string') {
      const n = norm(f);
      if (n.indexOf('left') !== -1 || n === 'w') return -1;
      if (n.indexOf('right') !== -1 || n === 'e') return 1;
      if (e.flip === true || e.flipX === true) return -1;
      if (towardX !== undefined && (n.indexOf('up') !== -1 || n.indexOf('down') !== -1)) return towardX < ex(e) ? -1 : 1;
    } else if (typeof f === 'number' && Number.isFinite(f)) {
      if (Math.abs(f) > 1.01) return Math.cos(f) >= 0 ? 1 : -1;
      if (f !== 0) return f < 0 ? -1 : 1;
    }
    const fx = firstNum(e.facingX, e.lookX, e.aimX);
    if (fx !== undefined && Math.abs(fx) > 0.01) return fx < 0 ? -1 : 1;
    const vx = firstNum(e.vx, e.velX, e.velocityX, e.dx, e.moveX, 0);
    if (Math.abs(vx) > 0.01) return vx < 0 ? -1 : 1;
    if (e.flip === true || e.flipX === true) return -1;
    if (e.flip === false || e.flipX === false) return 1;
    if (towardX !== undefined) return towardX < ex(e) ? -1 : 1;
    return 1;
  }

  function lookYOf(e) {
    if (!e || typeof e !== 'object') return 0;
    const f = e.facing !== undefined ? e.facing : e.face;
    if (f && typeof f === 'object') { const fy = firstNum(f.y, f.dy); if (fy !== undefined) return clamp(fy, -1, 1); }
    if (typeof f === 'string') {
      const n = norm(f);
      if (n.indexOf('up') !== -1) return -1;
      if (n.indexOf('down') !== -1) return 1;
    }
    return clamp(num(firstNum(e.facingY, e.lookY, e.aimY, 0), 0), -1, 1);
  }

  function isMoving(e) {
    if (!e || typeof e !== 'object') return false;
    if (e.moving === true || e.isMoving === true || e.walking === true || e.state === 'walking' || e.state === 'moving') return true;
    const vx = firstNum(e.vx, e.velX, e.velocityX, e.dx, e.moveX, 0);
    const vy = firstNum(e.vy, e.velY, e.velocityY, e.dy, e.moveY, 0);
    if (Math.hypot(vx, vy) > 0.05) return true;
    if (e.moving === false || e.isMoving === false) return false;
    if (e.anim && e.anim.moving === true) return true;
    return false;
  }

  function playerSwing(e, game, t) {
    const direct = firstNum(e.attackProgress, e.swingProgress, e.weaponSwingProgress, e.attackAnimProgress);
    if (direct !== undefined) return clamp(direct > 1 ? (direct <= 100 ? direct / 100 : (direct % 1)) : direct, 0, 1);
    const durations = [e.attackDuration, e.swingDuration, e.attackAnimDuration, 0.34];
    const dur = firstNum(durations[0], durations[1], durations[2], durations[3]);
    // Timers counting down from a duration.
    const down = [
      [e.attackTimer, firstNum(e.attackMaxTimer, dur)],
      [e.swingTimer, firstNum(e.swingMaxTimer, dur)],
      [e.swingTime, firstNum(e.swingMaxTime, dur)]
    ];
    for (let i = 0; i < down.length; i++) {
      const v = firstNum(down[i][0]);
      if (v !== undefined && v > 0) return clamp(1 - v / Math.max(0.05, down[i][1]), 0, 1);
    }
    // Elapsed timers.
    const elapsed = firstNum(e.attackElapsed, e.swingElapsed, e.attackTime, e.attackAnimTime, e.swingTimeElapsed);
    if (elapsed !== undefined && elapsed > 0) {
      const d = firstNum(e.attackDuration, e.swingDuration, e.animDuration, dur);
      return clamp((elapsed % Math.max(0.05, d)) / Math.max(0.05, d), 0, 1);
    }
    if (firstNum(game && game.attackTimer, 0) > 0) {
      const d = firstNum(game.attackDuration, dur, 0.3);
      return clamp(1 - firstNum(game.attackTimer, 0) / d, 0, 1);
    }
    const sw = e.swing !== undefined ? e.swing : (e.swinging !== undefined ? e.swinging : (e.weaponSwing !== undefined ? e.weaponSwing : undefined));
    if (sw === true) return (t * 3.15) % 1;
    if (typeof sw === 'object' && sw) {
      const p = firstNum(sw.progress, sw.t, sw.time);
      if (p !== undefined) return clamp(p > 1 ? (p % 1) : p, 0, 1);
    }
    if (typeof sw === 'number') {
      if (sw > 0 && sw <= 1) return clamp(sw, 0, 1);
      if (sw > 1) return (t * 3.15) % 1;
    }
    if (e.attacking === true || e.isAttacking === true || norm(e.action).indexOf('attack') !== -1 || norm(e.state).indexOf('attack') !== -1) return (t * 3.15) % 1;
    return null;
  }

  /* ------------------------------------------------------------------ */
  /* The Dude                                                            */
  /* ------------------------------------------------------------------ */

  function drawAxeWeapon(ctx, tier, t) {
    const gold = '#e6bd57';
    let handleLen = 34, handleDark = '#5a3a21', handleLight = '#a97345', glow = 0, glowColor = 'rgba(0,0,0,0)';
    if (tier >= 5) { handleLen = 50; handleDark = '#5c2f1b'; handleLight = '#d69a4a'; glow = 15; glowColor = 'rgba(255,150,40,0.9)'; }
    else if (tier === 4) { handleLen = 46; handleDark = '#263a5b'; handleLight = '#7fb5d9'; glow = 13; glowColor = 'rgba(110,225,255,0.9)'; }
    else if (tier === 3) { handleLen = 42; handleDark = '#4f321d'; handleLight = '#b27b45'; glow = 0; }
    else if (tier === 2) { handleLen = 37; glow = 0; }

    ctx.save();
    ctx.lineCap = 'round';
    // Shaft.
    ctx.strokeStyle = 'rgba(26,16,9,0.7)'; ctx.lineWidth = 6.4;
    ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(0, -handleLen + 2); ctx.stroke();
    const hg = ctx.createLinearGradient(-2.6, 0, 2.6, 0);
    hg.addColorStop(0, handleLight); hg.addColorStop(0.5, handleLight); hg.addColorStop(1, handleDark);
    ctx.strokeStyle = handleDark; ctx.lineWidth = 4.8;
    ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(0, -handleLen + 2); ctx.stroke();
    ctx.strokeStyle = hg; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-0.6, 8); ctx.lineTo(-0.6, -handleLen + 2); ctx.stroke();
    // Grip wraps.
    ctx.strokeStyle = tier === 4 ? '#d5edf8' : (tier === 5 ? '#f0c765' : '#3a271b');
    ctx.lineWidth = 1.2;
    for (let gy = 1; gy < 13; gy += 3.2) { ctx.beginPath(); ctx.moveTo(-2.7, gy); ctx.lineTo(2.7, gy + 1.3); ctx.stroke(); }
    // Pommel.
    fillRoundRect(ctx, -3.2, 8, 6.4, 4.4, 2, tier >= 3 ? gold : '#6d4a2e');

    if (glow > 0) { ctx.shadowColor = glowColor; ctx.shadowBlur = glow; }
    const y = -handleLen;

    if (tier <= 1) {
      // Simple iron hatchet.
      const g = ctx.createLinearGradient(0, y - 9, 19, y + 9);
      g.addColorStop(0, '#ced9e4'); g.addColorStop(0.5, '#8a99aa'); g.addColorStop(1, '#586777');
      ctx.beginPath();
      ctx.moveTo(0, y - 8.5); ctx.lineTo(15, y - 7); ctx.quadraticCurveTo(21, y, 16, y + 9); ctx.lineTo(0, y + 8); ctx.closePath();
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(28,38,50,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(15.5, y - 5.5); ctx.quadraticCurveTo(19, y, 15.5, y + 6); ctx.stroke();
    } else if (tier === 2) {
      // Bigger, sharpened steel axe with a leather collar.
      const g = ctx.createLinearGradient(0, y - 13, 23, y + 13);
      g.addColorStop(0, '#e2edf6'); g.addColorStop(0.45, '#9bafc3'); g.addColorStop(1, '#516579');
      ctx.beginPath();
      ctx.moveTo(-4, y - 9); ctx.lineTo(0, y - 12.5); ctx.lineTo(18, y - 11); ctx.quadraticCurveTo(26, y, 19, y + 12.5); ctx.lineTo(0, y + 10.5); ctx.lineTo(-4, y + 7); ctx.closePath();
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(24,35,49,0.85)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.7;
      ctx.beginPath(); ctx.moveTo(18.5, y - 9); ctx.quadraticCurveTo(23.8, y, 19, y + 10.5); ctx.stroke();
      ctx.fillStyle = '#6c4428'; ctx.fillRect(-4.5, y - 4, 8.5, 8);
      ctx.fillStyle = '#d8b05a'; ctx.beginPath(); ctx.arc(0.5, y - 5.6, 1.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(0.5, y + 5.6, 1.2, 0, TAU); ctx.fill();
    } else if (tier === 3) {
      // Broad double-bladed battle axe with gold collar.
      const g = ctx.createLinearGradient(0, y - 16, 24, y + 16);
      g.addColorStop(0, '#f0f6fb'); g.addColorStop(0.5, '#9bb0c4'); g.addColorStop(1, '#4e6074');
      // Right blade.
      ctx.beginPath();
      ctx.moveTo(1, y - 14); ctx.quadraticCurveTo(17, y - 17, 25, y - 8); ctx.quadraticCurveTo(27, y, 23, y + 11); ctx.quadraticCurveTo(15, y + 16, 1, y + 13); ctx.lineTo(1, y + 10.5); ctx.lineTo(4, y); ctx.lineTo(1, y - 11.5); ctx.closePath();
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(22,32,46,0.85)'; ctx.lineWidth = 1.5; ctx.stroke();
      // Left blade (slightly smaller).
      ctx.beginPath();
      ctx.moveTo(-1, y - 12); ctx.quadraticCurveTo(-13, y - 14, -20, y - 6); ctx.quadraticCurveTo(-21, y + 2, -17, y + 10); ctx.quadraticCurveTo(-11, y + 14, -1, y + 11.5); ctx.lineTo(-1, y + 9); ctx.lineTo(-3.5, y); ctx.lineTo(-1, y - 10); ctx.closePath();
      ctx.fillStyle = g; ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(22.4, y - 7.5); ctx.quadraticCurveTo(25.2, y, 21, y + 10);
      ctx.moveTo(-19.2, y - 5.8); ctx.quadraticCurveTo(-19.8, y + 2, -16.2, y + 8.8);
      ctx.stroke();
      // Gold collar and rivets.
      fillRoundRect(ctx, -4, y - 6, 8, 12, 2, gold);
      ctx.strokeStyle = 'rgba(104,71,17,0.8)'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.fillStyle = '#fff5bf'; ctx.beginPath(); ctx.arc(0, y, 1.8, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffefac'; ctx.beginPath(); ctx.arc(0, 10.2, 2.3, 0, TAU); ctx.fill();
    } else if (tier === 4) {
      // Crystal ice axe.
      const g = ctx.createLinearGradient(0, y - 18, 28, y + 16);
      g.addColorStop(0, '#f4ffff'); g.addColorStop(0.35, '#9eeeff'); g.addColorStop(0.7, '#3eb4e9'); g.addColorStop(1, '#1a6cb5');
      // Right shard.
      ctx.beginPath();
      ctx.moveTo(2, y - 16); ctx.lineTo(17, y - 15); ctx.lineTo(28, y - 5); ctx.lineTo(22, y + 6); ctx.lineTo(25, y + 15); ctx.lineTo(11, y + 15); ctx.lineTo(2, y + 10); ctx.lineTo(5, y); ctx.lineTo(2, y - 10); ctx.closePath();
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#e7fcff'; ctx.lineWidth = 1.7; ctx.lineJoin = 'round'; ctx.stroke();
      // Left shard.
      ctx.beginPath();
      ctx.moveTo(-2, y - 13); ctx.lineTo(-14, y - 12); ctx.lineTo(-23, y - 3); ctx.lineTo(-17, y + 5); ctx.lineTo(-20, y + 12); ctx.lineTo(-8, y + 12); ctx.lineTo(-2, y + 8); ctx.lineTo(-4.5, y); ctx.closePath();
      ctx.fillStyle = g; ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(5, y - 10); ctx.lineTo(17, y - 11); ctx.moveTo(5.5, y + 2); ctx.lineTo(17, y + 8); ctx.moveTo(-4, y - 8); ctx.lineTo(-13, y - 7); ctx.stroke();
      // Silver collar with icy gem.
      fillRoundRect(ctx, -4, y - 6, 8, 12, 2, '#d7eef9');
      ctx.strokeStyle = 'rgba(42,95,130,0.8)'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.fillStyle = '#3cb7ea'; ctx.beginPath(); ctx.arc(0, y, 2.3, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f0fdff'; ctx.beginPath(); ctx.arc(-0.7, y - 0.7, 0.9, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
      // Floating ice motes.
      for (let i = 0; i < 3; i++) {
        const ph = (t * 0.9 + i * 0.33) % 1;
        drawSparkle(ctx, (i - 1) * 11 + Math.sin(ph * 6 + i) * 4, y - 12 - ph * 12, 2.3 - ph, '#d8fbff', (1 - ph) * 0.8);
      }
    } else {
      // Tier 5+: gilded flame axe.
      const g = ctx.createLinearGradient(0, y - 19, 28, y + 17);
      g.addColorStop(0, '#fff4b8'); g.addColorStop(0.35, '#f7d15f'); g.addColorStop(0.72, '#d58b22'); g.addColorStop(1, '#8c4a13');
      ctx.beginPath();
      ctx.moveTo(2, y - 17); ctx.lineTo(18, y - 17); ctx.quadraticCurveTo(28, y - 11, 27, y - 2); ctx.lineTo(22, y + 5); ctx.lineTo(26, y + 15); ctx.lineTo(11, y + 16); ctx.lineTo(2, y + 11); ctx.lineTo(5.5, y); ctx.lineTo(2, y - 11); ctx.closePath();
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#5b3110'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-2, y - 14); ctx.lineTo(-15, y - 13); ctx.quadraticCurveTo(-24, y - 6, -21, y + 3); ctx.lineTo(-16, y + 7); ctx.lineTo(-19, y + 13); ctx.lineTo(-7, y + 13); ctx.lineTo(-2, y + 9); ctx.lineTo(-4.5, y); ctx.closePath();
      ctx.fillStyle = g; ctx.fill(); ctx.stroke();
      // Fiery inner edge.
      ctx.strokeStyle = 'rgba(255,110,30,0.9)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(21.2, y - 10); ctx.quadraticCurveTo(24.2, y, 20.8, y + 10); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,248,200,0.85)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(17, y - 10); ctx.lineTo(8, y - 10); ctx.moveTo(17, y + 9); ctx.lineTo(8, y + 10); ctx.stroke();
      // Ruby gem collar.
      fillRoundRect(ctx, -4.2, y - 6, 8.4, 12, 2, gold);
      ctx.strokeStyle = 'rgba(99,59,13,0.85)'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.fillStyle = '#d63b34'; ctx.beginPath(); ctx.arc(0, y, 2.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff0bb'; ctx.beginPath(); ctx.arc(-0.8, y - 0.8, 0.9, 0, TAU); ctx.fill();
      ctx.shadowBlur = 0;
      // Little licking flames.
      const fa = Math.sin(t * 9) * 1.8;
      ctx.fillStyle = 'rgba(255,150,42,0.85)';
      ctx.beginPath(); ctx.moveTo(14, y - 16); ctx.quadraticCurveTo(17 + fa, y - 24, 20, y - 16); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-11, y - 13); ctx.quadraticCurveTo(-9 - fa, y - 21, -5, y - 13); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 4; i++) {
        const ph = (t * 0.8 + i * 0.27) % 1;
        drawSparkle(ctx, (i % 2 ? 1 : -1) * (10 + i * 3) + Math.sin(ph * 7 + i) * 3, y - 15 - ph * 14, 2.2 - ph * 0.8, '#ffe58a', (1 - ph) * 0.85);
      }
    }
    ctx.restore();
  }

  function drawPlayer(ctx, e, t, game, px, py) {
    const x = ex(e), y = ey(e);
    const seed = seedOf(e, x, y);
    const facing = facingOf(e, undefined) || 1;
    const lookY = lookYOf(e);
    const moving = isMoving(e);
    const walk = t * 10.6 + seed * 0.013;
    const swing = playerSwing(e, game, t);
    const tier = clamp(Math.round(num(firstNum(e.weaponTier, e.axeTier, e.weaponLevel, e.axeLevel, e.upgradeTier, e.toolTier, e.weaponTierLevel, e.axeTierLevel, e.weapon, e.axe,
      game.weaponTier, game.axeTier, game.weaponLevel, game.axeLevel, game.upgrades && game.upgrades.axe, game.upgrades && game.upgrades.weapon, 1), 1)), 1, 6);
    const hurt = firstNum(e.invulnTimer, e.invulnTime, e.iframeTimer, e.hurtTimer, 0);
    const blink = hurt > 0 ? (Math.sin(t * 38) > -0.3 ? 1 : 0.45) : 1;

    softShadow(ctx, x + 2, y + 3.5, 27, 9.5, 0.3, '10,24,40');

    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(x, y);
    ctx.scale(facing, 1);

    // Walking boots (grounded, kicking up a little powder).
    for (let side = -1; side <= 1; side += 2) {
      const ph = walk + (side > 0 ? 0 : PI);
      const step = moving ? Math.sin(ph) * 4.8 : 0;
      const lift = moving ? Math.max(0, Math.sin(ph)) * 2.6 : 0;
      const bx = side * 6.6 + step;
      ctx.fillStyle = 'rgba(21,28,38,0.85)';
      ctx.beginPath(); ctx.ellipse(bx, -1.2 - lift * 0.3, 6.6, 2.3, 0, 0, TAU); ctx.fill();
      fillRoundRect(ctx, bx - 5.2, -7.5 - lift, 10.8, 7.2, 3.2, '#3a2d27');
      ctx.strokeStyle = 'rgba(20,14,12,0.75)'; ctx.lineWidth = 1.2; ctx.stroke();
      // Fur boot cuff and laces.
      fillRoundRect(ctx, bx - 5.6, -10 - lift, 11.2, 3.6, 1.8, '#c9b28e');
      ctx.strokeStyle = 'rgba(255,238,205,0.42)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(bx - 2.2, -7.5 - lift); ctx.lineTo(bx + 2.2, -4.6 - lift); ctx.stroke();
      // Toe highlight.
      ctx.fillStyle = 'rgba(255,225,190,0.24)';
      ctx.beginPath(); ctx.ellipse(bx + 2.2, -3 - lift, 2.6, 1.1, 0, 0, TAU); ctx.fill();
    }

    const bob = moving ? -Math.abs(Math.sin(walk)) * 2.3 : Math.sin(t * 2.0 + seed * 0.01) * 0.8;
    ctx.save();
    ctx.translate(0, bob);

    // Snow trousers between hem and boots.
    fillRoundRect(ctx, -8.8, -19, 7.4, 11, 3, '#2f4660');
    fillRoundRect(ctx, 1.4, -19, 7.4, 11, 3, '#283c54');
    ctx.strokeStyle = 'rgba(12,22,36,0.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0.2, -18); ctx.lineTo(0.2, -9); ctx.stroke();

    // Swing curve: idle carry, wind-up, strike, recover.
    const idleAngle = -0.55 + Math.sin(t * 2.1 + seed * 0.01) * 0.045 + (moving ? Math.sin(walk) * 0.1 : 0);
    let axeAngle = idleAngle;
    if (swing !== null) {
      const p = clamp(swing, 0, 1);
      if (p < 0.27) axeAngle = lerp(idleAngle, -1.36, easeOutCubic(p / 0.27));
      else if (p < 0.63) axeAngle = lerp(-1.36, 1.72, easeOutCubic((p - 0.27) / 0.36));
      else axeAngle = lerp(1.72, idleAngle, easeInOut((p - 0.63) / 0.37));
    }
    const weaponBehind = axeAngle < -0.22;
    const shoulder = { x: 6.8, y: -32.4 };
    const handAngle = 0.55 + axeAngle * 0.29;
    const hand = { x: shoulder.x + Math.cos(handAngle) * 12.6, y: shoulder.y + Math.sin(handAngle) * 12.6 };

    function drawWeaponArm() {
      // Puffy sleeve.
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(78,42,13,0.72)'; ctx.lineWidth = 9.2;
      ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(hand.x, hand.y); ctx.stroke();
      ctx.strokeStyle = '#d38c3c'; ctx.lineWidth = 6.8;
      ctx.beginPath(); ctx.moveTo(shoulder.x, shoulder.y); ctx.lineTo(hand.x, hand.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,205,125,0.35)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(shoulder.x - 0.8, shoulder.y - 2.4); ctx.lineTo(hand.x - 0.8, hand.y - 2.2); ctx.stroke();
      // Fur cuff.
      const ux = hand.x - shoulder.x, uy = hand.y - shoulder.y, ul = Math.hypot(ux, uy) || 1;
      const cx = hand.x - ux / ul * 3.6, cy = hand.y - uy / ul * 3.6;
      ctx.strokeStyle = '#f3ead8'; ctx.lineWidth = 5.2;
      ctx.beginPath(); ctx.moveTo(cx - uy / ul * 3.2, cy + ux / ul * 3.2); ctx.lineTo(cx + uy / ul * 3.2, cy - ux / ul * 3.2); ctx.stroke();
      // Mitten gripping the handle.
      const mg = ctx.createRadialGradient(hand.x - 1.4, hand.y - 1.5, 0.5, hand.x, hand.y, 5.6);
      mg.addColorStop(0, '#536b87'); mg.addColorStop(0.55, '#2f445e'); mg.addColorStop(1, '#1d2b3e');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(hand.x, hand.y, 4.9, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(10,18,29,0.7)'; ctx.lineWidth = 1.15; ctx.stroke();
      ctx.fillStyle = 'rgba(225,240,255,0.3)';
      ctx.beginPath(); ctx.ellipse(hand.x - 1.4, hand.y - 1.6, 1.6, 1, -0.5, 0, TAU); ctx.fill();
      // Axe, rotated about the hand.
      ctx.save();
      ctx.translate(hand.x, hand.y);
      ctx.rotate(axeAngle);
      drawAxeWeapon(ctx, tier, t);
      ctx.restore();
    }

    if (weaponBehind) drawWeaponArm();

    // Off-hand brass lantern, hanging from the back shoulder.
    const lanternSwing = moving ? Math.sin(walk) * 2.2 : Math.sin(t * 1.8 + 0.6) * 1.1;
    const lx = -20.2 + lanternSwing * 0.35, ly = -29.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(78,42,13,0.72)'; ctx.lineWidth = 8.4;
    ctx.beginPath(); ctx.moveTo(-8.6, -33.2); ctx.quadraticCurveTo(-15, -32.5, lx + 2.5, ly); ctx.stroke();
    ctx.strokeStyle = '#d38c3c'; ctx.lineWidth = 6.2;
    ctx.beginPath(); ctx.moveTo(-8.6, -33.2); ctx.quadraticCurveTo(-15, -32.5, lx + 2.5, ly); ctx.stroke();
    ctx.fillStyle = '#2f445e'; ctx.beginPath(); ctx.arc(lx + 2.2, ly + 0.4, 4.4, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(10,18,29,0.7)'; ctx.lineWidth = 1.1; ctx.stroke();
    // Lantern glow.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createRadialGradient(lx, ly + 12, 1, lx, ly + 12, 34);
    lg.addColorStop(0, 'rgba(255,198,96,0.26)'); lg.addColorStop(0.45, 'rgba(255,172,72,0.09)'); lg.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, ly + 12, 34, 0, TAU); ctx.fill();
    ctx.restore();
    // Lantern body.
    const lsway = lanternSwing * 0.6;
    ctx.save();
    ctx.translate(lx, ly + 4);
    ctx.rotate(lsway * 0.025);
    ctx.strokeStyle = '#6e5a36'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 4.2); ctx.stroke();
    fillRoundRect(ctx, -4.2, 3.2, 8.4, 3, 1.5, '#6b5a3a');
    ctx.strokeStyle = '#3d321f'; ctx.lineWidth = 1.1; ctx.stroke();
    const glass = ctx.createLinearGradient(0, 6.2, 0, 14);
    glass.addColorStop(0, '#fff6c6'); glass.addColorStop(0.5, '#ffd56e'); glass.addColorStop(1, '#e99536');
    fillRoundRect(ctx, -3.4, 6.2, 6.8, 7.8, 1.8, glass);
    ctx.strokeStyle = '#493b22'; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.strokeStyle = 'rgba(72,56,30,0.75)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 6.4); ctx.lineTo(0, 13.8); ctx.stroke();
    fillRoundRect(ctx, -4.6, 13.8, 9.2, 2.6, 1.2, '#6b5a3a');
    ctx.strokeStyle = '#342a1b'; ctx.lineWidth = 1; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,250,220,0.75)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 2.4, 3, PI * 0.95, PI * 1.95); ctx.stroke();
    ctx.restore();

    // Cozy mustard parka.
    ctx.beginPath();
    ctx.moveTo(-9.5, -38);
    ctx.bezierCurveTo(-16.5, -38, -17.2, -24, -15.4, -12.6);
    ctx.quadraticCurveTo(0, -7.6, 15.8, -12.6);
    ctx.bezierCurveTo(17.4, -24, 16.2, -38, 9.5, -38);
    ctx.quadraticCurveTo(0, -42, -9.5, -38);
    ctx.closePath();
    const coat = ctx.createLinearGradient(-15, -40, 15, -8);
    coat.addColorStop(0, '#f0ad55'); coat.addColorStop(0.35, '#dd9440'); coat.addColorStop(0.75, '#c07a2d'); coat.addColorStop(1, '#9b5a1f');
    ctx.fillStyle = coat;
    ctx.fill();
    ctx.strokeStyle = 'rgba(74,41,14,0.78)'; ctx.lineWidth = 1.8; ctx.lineJoin = 'round'; ctx.stroke();
    // Back hood peeking out behind the neck.
    ctx.beginPath();
    ctx.moveTo(-11, -36.5); ctx.quadraticCurveTo(-15.5, -43, -8.5, -46.2); ctx.quadraticCurveTo(-3, -46, -1.5, -39.5); ctx.closePath();
    ctx.fillStyle = '#b36f29'; ctx.fill();
    ctx.strokeStyle = 'rgba(74,41,14,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
    // Quilted seams.
    ctx.strokeStyle = 'rgba(104,55,16,0.3)'; ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(-12.6, -29.5); ctx.quadraticCurveTo(-1, -25.5, 12.7, -29.5);
    ctx.moveTo(-14, -19.5); ctx.quadraticCurveTo(-1, -15.8, 14.2, -19.5);
    ctx.stroke();
    // Soft wool highlight.
    ctx.strokeStyle = 'rgba(255,232,180,0.36)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-9, -36.5); ctx.quadraticCurveTo(-12.8, -28, -12.2, -18); ctx.stroke();
    // Pockets.
    ctx.strokeStyle = 'rgba(84,45,12,0.55)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(-11.4, -20); ctx.lineTo(-6.6, -19.2); ctx.moveTo(6.6, -19.2); ctx.lineTo(11.8, -19.8); ctx.stroke();
    // Zipper and brass pull.
    ctx.strokeStyle = '#f5e3b5'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(1.6, -38.4); ctx.quadraticCurveTo(3, -25, 2.5, -10.4); ctx.stroke();
    ctx.strokeStyle = 'rgba(95,58,22,0.5)'; ctx.lineWidth = 0.8;
    ctx.setLineDash([1.5, 2.2]);
    ctx.beginPath(); ctx.moveTo(1.8, -37); ctx.quadraticCurveTo(3.1, -25, 2.7, -11.5); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f2c45e'; ctx.beginPath(); ctx.arc(3.1, -30.6, 1.6, 0, TAU); ctx.fill();
    // Fluffy cream hem.
    ctx.fillStyle = '#f4ecdd';
    for (let fx = -14.5; fx <= 15; fx += 4.9) {
      const fy = -11.5 + (fx * fx) * 0.008;
      ctx.beginPath(); ctx.arc(fx, fy, 3.2, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = 'rgba(150,176,196,0.35)';
    for (let fx = -13; fx <= 14; fx += 6.2) {
      const fy = -9.7 + (fx * fx) * 0.008;
      ctx.beginPath(); ctx.arc(fx + 1, fy, 1.45, 0, TAU); ctx.fill();
    }

    // Teal striped scarf.
    const scarfFlut = Math.sin(t * 2.5 + seed * 0.01) * 1.6 + (moving ? Math.sin(walk + 0.6) * 1.3 : 0);
    ctx.beginPath();
    ctx.moveTo(6.8, -37.6); ctx.quadraticCurveTo(13 + scarfFlut, -34, 12.2 + scarfFlut * 1.4, -25 + scarfFlut * 0.5);
    ctx.lineTo(7.2 + scarfFlut * 0.8, -26); ctx.quadraticCurveTo(8.8, -31.5, 2, -37); ctx.closePath();
    const scg = ctx.createLinearGradient(5, -38, 13, -25);
    scg.addColorStop(0, '#3ca6aa'); scg.addColorStop(1, '#1e737b');
    ctx.fillStyle = scg; ctx.fill();
    ctx.strokeStyle = 'rgba(10,56,62,0.65)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(248,241,226,0.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(8.2 + scarfFlut * 0.7, -32); ctx.lineTo(11.6 + scarfFlut, -31); ctx.moveTo(7.8 + scarfFlut * 0.9, -28.2); ctx.lineTo(11.8 + scarfFlut * 1.15, -27.2); ctx.stroke();
    fillRoundRect(ctx, -9.8, -40.3, 20.2, 6.5, 3.2, '#2e9399');
    ctx.strokeStyle = 'rgba(10,56,62,0.65)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.strokeStyle = 'rgba(246,238,221,0.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-6.6, -39.8); ctx.lineTo(-5.7, -34.8); ctx.moveTo(4.4, -39.6); ctx.lineTo(5.3, -34.6); ctx.stroke();

    // Head with a friendly face, eyes that shift with facing.
    const headY = -46.2;
    const face = ctx.createRadialGradient(-2.6, headY - 4, 2, 0.6, headY, 14.5);
    face.addColorStop(0, '#ffe4c6'); face.addColorStop(0.65, '#f6cda7'); face.addColorStop(1, '#e8b48a');
    ctx.fillStyle = face;
    ctx.beginPath(); ctx.ellipse(0.7, headY, 11.8, 12.2, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(112,68,42,0.42)'; ctx.lineWidth = 1.25; ctx.stroke();
    // Ear on the back side.
    ctx.fillStyle = '#eebd94';
    ctx.beginPath(); ctx.ellipse(-9.6, headY + 0.6, 3, 4.2, -0.12, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(112,68,42,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    // Little tuft of hair.
    ctx.fillStyle = '#6b4a34';
    ctx.beginPath(); ctx.moveTo(-10.6, headY - 4); ctx.quadraticCurveTo(-13.6, headY + 0.5, -10.8, headY + 3.2); ctx.quadraticCurveTo(-9.2, headY, -8.2, headY - 3.8); ctx.closePath(); ctx.fill();
    // Cheeks.
    ctx.fillStyle = 'rgba(239,126,112,0.36)';
    ctx.beginPath(); ctx.ellipse(-4.6, headY + 4.8, 3.1, 2.1, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9.6, headY + 4.4, 2.9, 2, 0, 0, TAU); ctx.fill();
    // Eyes.
    const lookShift = lookY * 1.2;
    const ex1 = -1.4 + lookShift * 1.9, ex2 = 6.6 + lookShift * 1.9, ey1 = headY - 0.4 + lookY * 1.6, ey2 = headY - 0.2 + lookY * 1.6;
    ctx.fillStyle = '#2b2422';
    ctx.beginPath(); ctx.ellipse(ex1, ey1, 1.75, 2.3, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(ex2, ey2, 1.7, 2.25, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(ex1 + 0.6, ey1 - 0.8, 0.68, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(ex2 + 0.55, ey2 - 0.8, 0.66, 0, TAU); ctx.fill();
    // Brows, nose and smiling mouth.
    ctx.strokeStyle = '#6b4a32'; ctx.lineWidth = 1.25; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ex1 - 1.7, ey1 - 4.2); ctx.lineTo(ex1 + 1.6, ey1 - 4.5); ctx.moveTo(ex2 - 1.5, ey2 - 4.4); ctx.lineTo(ex2 + 1.8, ey2 - 4.1); ctx.stroke();
    ctx.strokeStyle = 'rgba(176,106,73,0.72)'; ctx.lineWidth = 1.15;
    ctx.beginPath(); ctx.moveTo(2.8, headY + 1.4); ctx.quadraticCurveTo(4.6, headY + 3.6, 2.9, headY + 4.2); ctx.stroke();
    ctx.strokeStyle = '#8d4d3a'; ctx.lineWidth = 1.35;
    ctx.beginPath(); ctx.moveTo(-1.2, headY + 6.7); ctx.quadraticCurveTo(2.8, headY + 9.3, 6.8, headY + 6.5); ctx.stroke();
    // Tiny smile crease.
    ctx.strokeStyle = 'rgba(141,77,58,0.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-2.4, headY + 6.1); ctx.lineTo(-3.2, headY + 7.3); ctx.moveTo(7.9, headY + 5.9); ctx.lineTo(8.8, headY + 7); ctx.stroke();

    // Red beanie with folded cuff, ribs and a fluffy pom-pom.
    ctx.beginPath();
    ctx.moveTo(-12.4, headY - 6.2);
    ctx.bezierCurveTo(-12.8, headY - 21.5, 11.4, headY - 22.6, 12.6, headY - 5.8);
    ctx.quadraticCurveTo(0.4, headY - 10.6, -12.4, headY - 6.2);
    ctx.closePath();
    const beanie = ctx.createLinearGradient(-12, headY - 22, 12, headY - 6);
    beanie.addColorStop(0, '#f04a45'); beanie.addColorStop(0.5, '#d93437'); beanie.addColorStop(1, '#a8212c');
    ctx.fillStyle = beanie; ctx.fill();
    ctx.strokeStyle = 'rgba(98,17,24,0.78)'; ctx.lineWidth = 1.7; ctx.lineJoin = 'round'; ctx.stroke();
    // Knit ribs.
    ctx.strokeStyle = 'rgba(116,21,27,0.42)'; ctx.lineWidth = 1.15;
    for (let i = -2; i <= 2; i++) {
      const rx = i * 3.8 + 0.3;
      ctx.beginPath(); ctx.moveTo(rx, headY - 19 + Math.abs(i) * 1.6); ctx.quadraticCurveTo(rx + i * 0.6, headY - 14, rx + i * 0.3, headY - 9.5); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,170,155,0.36)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-8.6, headY - 16); ctx.quadraticCurveTo(-6.5, headY - 19.3, -2, headY - 20.3); ctx.stroke();
    // Folded cuff.
    ctx.beginPath();
    ctx.moveTo(-13.2, headY - 5.4); ctx.quadraticCurveTo(0.2, headY - 10.8, 13.4, headY - 5.1); ctx.lineTo(12.8, headY + 0.3); ctx.quadraticCurveTo(0.2, headY - 4.7, -12.6, headY + 0.3); ctx.closePath();
    const cuff = ctx.createLinearGradient(0, headY - 8, 0, headY + 1);
    cuff.addColorStop(0, '#e43b3d'); cuff.addColorStop(1, '#b2242d');
    ctx.fillStyle = cuff; ctx.fill();
    ctx.strokeStyle = 'rgba(98,17,24,0.75)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = 'rgba(112,20,27,0.45)'; ctx.lineWidth = 1;
    for (let i = -4; i <= 4; i++) {
      const rx = i * 2.85 + 0.2;
      ctx.beginPath(); ctx.moveTo(rx, headY - 6.7 - (1 - Math.abs(i) / 5) * 2.2); ctx.lineTo(rx + 0.2, headY - 0.9 - (1 - Math.abs(i) / 5) * 1.8); ctx.stroke();
    }
    // Fresh snow dusting the beanie top.
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.beginPath(); ctx.ellipse(-4.5, headY - 19.6, 4.6, 1.7, -0.2, 0, TAU); ctx.fill();
    // Fluffy pom-pom, bobbing with movement.
    const pomY = headY - 24.2 + Math.sin(t * 5.2 + (moving ? walk * 0.5 : 0)) * 1.2 + (moving ? 0.8 : 0);
    const pomX = 0.6 + Math.sin(t * 3.1 + 0.4) * 0.9;
    ctx.fillStyle = '#f3ede2'; ctx.beginPath(); ctx.arc(pomX, pomY, 4.8, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(118,134,150,0.45)'; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + 0.3;
      ctx.beginPath(); ctx.arc(pomX + Math.cos(a) * 2.5, pomY + Math.sin(a) * 2.5, 1.45, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = 'rgba(197,214,230,0.55)';
    ctx.beginPath(); ctx.arc(pomX + 1.2, pomY + 2.4, 1.5, 0, TAU); ctx.fill();

    if (!weaponBehind) drawWeaponArm();
    ctx.restore();
    ctx.restore();

    // A tiny speed swirl of powder behind the boots while walking.
    if (moving && Math.sin(walk * 0.5) > 0.72) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      const wx = x - facing * 17, wy = y - 1;
      ctx.beginPath(); ctx.ellipse(wx, wy, 6, 2.3, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(wx - facing * 4, wy - 2.5, 3.2, 1.5, 0, 0, TAU); ctx.fill();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Wildlife and enemies                                                */
  /* ------------------------------------------------------------------ */

  function creatureKindOf(e, kindHint) {
    const raw = rawOf(e);
    if (/alpha|blood alpha|boss|dire ?wolf|werewolf/.test(raw) || e.boss === true || e.isBoss === true) return 'alpha';
    if (/rabbit|hare|bunny/.test(raw)) return 'rabbit';
    if (/deer|stag|doe|elk|moose|fawn/.test(raw)) return 'deer';
    if (/bear/.test(raw)) return 'bear';
    if (/wolf|hound|dog|fox/.test(raw)) return 'wolf';
    if (/boar|pig/.test(raw)) return 'bear';
    return kindHint === 'enemy' ? 'wolf' : 'rabbit';
  }

  function drawCreature(ctx, e, kindHint, t, px, py) {
    const x = ex(e), y = ey(e);
    const seed = seedOf(e, x, y);
    const kind = creatureKindOf(e, kindHint);
    const baseScale = clamp(num(firstNum(e.scale, e.size, 1), 1), 0.55, 2.8);
    const s = kind === 'alpha' ? baseScale * 1.22 : baseScale;
    const hit = hitShake(e, t, seed);
    const flash = hurtFlash(e);
    const moving = isMoving(e);
    const facing = facingOf(e, px);

    // Ground shadows are outside the mirrored body transform.
    const sh = { rabbit: [21, 7, 0.23], deer: [37, 11, 0.25], wolf: [36, 10, 0.26], bear: [48, 14, 0.29], alpha: [55, 16, 0.34] }[kind];
    softShadow(ctx, x + 3, y + 3.5, sh[0] * s, sh[1] * s, sh[2], kind === 'alpha' ? '34,6,12' : '16,30,48');

    if (kind === 'alpha') drawAlphaAura(ctx, x, y, s, t, seed);

    ctx.save();
    ctx.translate(x + hit.x, y + hit.y * 0.25);
    ctx.scale(facing * s, s);
    if (flash > 0) {
      ctx.filter = 'brightness(' + (1 + flash * 1.15).toFixed(2) + ') saturate(' + (1 + flash * 0.45).toFixed(2) + ')';
    }
    if (kind === 'rabbit') drawRabbit(ctx, e, t, seed, moving);
    else if (kind === 'deer') drawDeer(ctx, t, seed, moving);
    else if (kind === 'wolf') drawWolf(ctx, e, t, seed, moving, false);
    else if (kind === 'bear') drawBear(ctx, t, seed, moving);
    else drawWolf(ctx, e, t, seed, moving, true);
    ctx.restore();

    if (kind === 'alpha') drawAlphaAuraFront(ctx, x, y, s, t, seed);

    const bar = getHealthBar(e);
    if (bar) {
      const tops = { rabbit: 68, deer: 104, wolf: 76, bear: 88, alpha: 82 };
      const widths = { rabbit: 42, deer: 50, wolf: 50, bear: 60, alpha: 86 };
      const pal = kind === 'alpha' ? 'boss' : (kind === 'rabbit' || kind === 'deer' ? (kindHint === 'enemy' ? 'enemy' : 'wildlife') : 'enemy');
      drawHealthBar(ctx, x, y - tops[kind] * s, widths[kind] * (kind === 'alpha' ? s * 0.9 : Math.max(0.9, s * 0.9)), kind === 'alpha' ? 7.5 : 6, bar.ratio, pal);
    }
  }

  function drawRabbit(ctx, e, t, seed, moving) {
    const hop = moving ? Math.abs(Math.sin(t * 11.2 + seed * 0.02)) * 5.2 : 0;
    const breathe = Math.sin(t * 2.8 + seed * 0.02) * 0.8;
    // Paws stay near the ground.
    ctx.fillStyle = '#f6fafd'; ctx.strokeStyle = 'rgba(123,153,183,0.55)'; ctx.lineWidth = 1.15;
    ctx.beginPath(); ctx.ellipse(3, -4.3, 5, 3.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(10, -4.1 + (moving ? Math.sin(t * 11.2 + seed * 0.02) * 1.5 : 0), 4.2, 2.8, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-11, -4.6, 5.8, 3.4, -0.1, 0, TAU); ctx.fill(); ctx.stroke();

    ctx.save();
    ctx.translate(0, -hop);

    // Cotton tail.
    ctx.fillStyle = '#fbfdff'; ctx.strokeStyle = 'rgba(123,153,183,0.5)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(-18.5, -20 + breathe, 5.8, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(209,226,240,0.65)'; ctx.beginPath(); ctx.arc(-19.5, -18 + breathe, 2.4, 0, TAU); ctx.fill();

    // Round fluffy body.
    const body = ctx.createRadialGradient(-3, -24 + breathe, 2, 0, -18 + breathe, 20);
    body.addColorStop(0, '#ffffff'); body.addColorStop(0.58, '#f1f7fc'); body.addColorStop(1, '#ccdfee');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(-2, -18.5 + breathe, 16.5, 12.2, -0.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(113,145,177,0.58)'; ctx.lineWidth = 1.35; ctx.stroke();
    // Haunch.
    ctx.fillStyle = '#f7fbfe';
    ctx.beginPath(); ctx.ellipse(-9.5, -14 + breathe, 8.2, 7.4, -0.25, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(123,153,183,0.42)'; ctx.lineWidth = 1.1; ctx.stroke();
    ctx.strokeStyle = 'rgba(133,162,190,0.4)'; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(-10, -12.5 + breathe, 4.2, 0.2, PI * 1.2); ctx.stroke();

    // Ears, each with a soft pink interior.
    const twitch = Math.sin(t * 3.4 + seed * 0.01) * 0.06;
    for (let k = 0; k < 2; k++) {
      ctx.save();
      ctx.translate(k === 0 ? 8.3 : 13.2, -32.5 + breathe);
      ctx.rotate(k === 0 ? -0.24 + twitch : 0.16 - twitch * 0.6);
      const g = ctx.createLinearGradient(-4, 0, 4, 0);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d8e8f4');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(0, -11, 4.1, 13, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(108,142,174,0.62)'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.fillStyle = 'rgba(243,178,189,0.78)';
      ctx.beginPath(); ctx.ellipse(0.4, -10.4, 2.05, 9, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(213,142,155,0.4)'; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.restore();
    }

    // Head.
    const head = ctx.createRadialGradient(10, -31 + breathe, 1.5, 13, -27.4 + breathe, 11.5);
    head.addColorStop(0, '#ffffff'); head.addColorStop(0.62, '#f3f8fc'); head.addColorStop(1, '#d4e4f1');
    ctx.fillStyle = head;
    ctx.beginPath(); ctx.ellipse(13, -27.3 + breathe, 10.3, 9.3, 0.05, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(108,142,174,0.6)'; ctx.lineWidth = 1.35; ctx.stroke();
    // Cheek fluff.
    ctx.fillStyle = '#fbfdff';
    ctx.beginPath(); ctx.moveTo(6, -24 + breathe); ctx.quadraticCurveTo(1.5, -20, 6.6, -21.4); ctx.quadraticCurveTo(5.5, -17.2, 9.5, -21 + breathe); ctx.closePath(); ctx.fill();
    // Eye, nose and mouth.
    ctx.fillStyle = '#252326';
    ctx.beginPath(); ctx.ellipse(15.6, -29.2 + breathe, 1.85, 2.35, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(16.2, -30.1 + breathe, 0.72, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ee9aa6';
    ctx.beginPath(); ctx.ellipse(21.9, -26 + breathe, 1.85, 1.5, 0.15, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(245,130,130,0.35)';
    ctx.beginPath(); ctx.ellipse(17.6, -24.3 + breathe, 2.6, 1.7, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#81626c'; ctx.lineWidth = 1.05; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(21.5, -24.6 + breathe); ctx.quadraticCurveTo(20.2, -22.6 + breathe, 18.2, -23.6 + breathe); ctx.stroke();
    // Whiskers.
    ctx.strokeStyle = 'rgba(128,151,175,0.6)'; ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(20.4, -25.3 + breathe); ctx.lineTo(29, -27.7 + breathe);
    ctx.moveTo(20.4, -24.2 + breathe); ctx.lineTo(28.6, -22 + breathe);
    ctx.stroke();
    ctx.restore();
  }

  function drawDeer(ctx, t, seed, moving) {
    const walk = t * 7.2 + seed * 0.02;
    const bob = moving ? -Math.abs(Math.sin(walk)) * 1.9 : Math.sin(t * 1.7 + seed * 0.02) * 0.65;
    const stepA = moving ? Math.sin(walk) * 4 : 0, stepB = moving ? Math.sin(walk + PI) * 4 : 0;
    const brownDark = '#6a4428', brownMid = '#95613c', brownLight = '#b17b52';
    const hoof = '#2d2320';

    // Rear legs (darker, partly behind the body).
    function leg(lx, topY, len, color, swing, hoofColor, thick) {
      ctx.save();
      ctx.translate(lx, topY);
      ctx.rotate(swing * 0.032);
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(46,28,16,0.55)'; ctx.lineWidth = thick + 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-1.2, len * 0.55); ctx.lineTo(0.5 + swing * 0.3, len); ctx.stroke();
      ctx.strokeStyle = color; ctx.lineWidth = thick;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-1.2, len * 0.55); ctx.lineTo(0.5 + swing * 0.3, len); ctx.stroke();
      // Dark hoof.
      ctx.strokeStyle = hoofColor; ctx.lineWidth = thick + 0.8;
      ctx.beginPath(); ctx.moveTo(0.2 + swing * 0.3, len - 1.8); ctx.lineTo(1.2 + swing * 0.3, len + 0.4); ctx.stroke();
      ctx.fillStyle = hoofColor;
      ctx.beginPath(); ctx.ellipse(1.5 + swing * 0.3, len + 0.8, 3.7, 2.2, 0.05, 0, TAU); ctx.fill();
      ctx.restore();
    }
    leg(-16, -29, 28.5, brownDark, stepA, hoof, 5.2);
    leg(17, -29, 28.5, brownDark, stepB, hoof, 5);

    // Tail and body.
    ctx.save();
    ctx.translate(0, bob);
    ctx.fillStyle = '#f1e3ce';
    ctx.beginPath(); ctx.ellipse(-27, -37, 4.8, 6.5, 0.35, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(97,67,42,0.65)'; ctx.lineWidth = 1.25; ctx.stroke();
    const body = ctx.createLinearGradient(-26, -52, 17, -22);
    body.addColorStop(0, '#a56e46'); body.addColorStop(0.42, '#8c5c3a'); body.addColorStop(1, '#6a4529');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(-3, -37, 25.5, 13.8, -0.03, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(55,32,17,0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
    // Pale rump and belly.
    ctx.fillStyle = 'rgba(242,231,214,0.92)';
    ctx.beginPath(); ctx.ellipse(-20, -37, 7.4, 8.4, 0.12, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(205,172,136,0.48)';
    ctx.beginPath(); ctx.ellipse(-1, -27, 15, 4.8, 0.02, 0, TAU); ctx.fill();
    // Soft back highlight.
    ctx.strokeStyle = 'rgba(230,186,132,0.42)'; ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-17, -46); ctx.quadraticCurveTo(-2, -51.5, 12, -46); ctx.stroke();
    // Cream spots along the flank.
    ctx.fillStyle = 'rgba(246,229,202,0.68)';
    const spots = [[-12, -42, 2.6, 2], [-5, -44.5, 2.2, 1.7], [2, -43.5, 2.4, 1.8], [-9, -36.5, 1.9, 1.5], [7, -38, 1.8, 1.4]];
    for (let i = 0; i < spots.length; i++) {
      ctx.beginPath(); ctx.ellipse(spots[i][0], spots[i][1], spots[i][2], spots[i][3], 0.2, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = 'rgba(45,27,14,0.28)';
    ctx.beginPath(); ctx.ellipse(-3, -41.5, 21, 3.6, 0, 0, Math.PI); ctx.fill();

    // Front legs (near, lighter).
    leg(11.5, -30, 29.5, brownMid, stepB, hoof, 5);
    leg(18, -29, 28.8, brownLight, stepA, hoof, 4.7);

    // Neck.
    ctx.beginPath();
    ctx.moveTo(9, -44); ctx.quadraticCurveTo(15, -53, 19, -60); ctx.lineTo(26, -56); ctx.quadraticCurveTo(23, -46, 18, -35); ctx.closePath();
    const neck = ctx.createLinearGradient(8, -56, 25, -38);
    neck.addColorStop(0, '#a16a43'); neck.addColorStop(1, '#7c5233');
    ctx.fillStyle = neck; ctx.fill();
    ctx.strokeStyle = 'rgba(55,32,17,0.58)'; ctx.lineWidth = 1.4; ctx.stroke();
    // Pale throat.
    ctx.fillStyle = 'rgba(238,223,202,0.8)';
    ctx.beginPath(); ctx.ellipse(22, -49.5, 4.2, 8.5, -0.38, 0, TAU); ctx.fill();

    // Antlers sweep up and back before the head is drawn.
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    function beam(pts, width, col) {
      ctx.strokeStyle = 'rgba(62,44,24,0.55)'; ctx.lineWidth = width + 2.2;
      ctx.beginPath(); for (let i = 0; i < pts.length; i++) { if (i) ctx.lineTo(pts[i][0], pts[i][1]); else ctx.moveTo(pts[i][0], pts[i][1]); } ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = width;
      ctx.beginPath(); for (let i = 0; i < pts.length; i++) { if (i) ctx.lineTo(pts[i][0], pts[i][1]); else ctx.moveTo(pts[i][0], pts[i][1]); } ctx.stroke();
    }
    const browCol = '#d9c3a0', browShade = '#b99c73';
    // Far antler.
    beam([[22, -67], [23, -79], [27, -88]], 2.6, browShade);
    beam([[23.4, -80], [30, -84]], 2.1, browShade);
    beam([[25, -85], [22, -92]], 2, browShade);
    beam([[26, -87], [32, -92]], 2, browShade);
    // Near antler.
    beam([[18, -68], [13, -80], [10, -92]], 3.1, browCol);
    beam([[14.2, -81], [7, -84], [3, -83]], 2.3, browCol);
    beam([[12, -86], [15, -94], [13, -99]], 2.3, browCol);
    beam([[10.4, -91], [4, -94]], 2.2, browCol);
    beam([[17.2, -72], [23, -78], [25, -84]], 2.2, browCol);
    // Small highlight on antler tips.
    ctx.fillStyle = '#f2e6d2';
    ctx.beginPath(); ctx.arc(13, -99, 1.5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(3, -83, 1.4, 0, TAU); ctx.fill();

    // Ears.
    for (let k = 0; k < 2; k++) {
      ctx.save();
      ctx.translate(k === 0 ? 17 : 25, k === 0 ? -68 : -67.5);
      ctx.rotate(k === 0 ? -1.55 : -1.15);
      ctx.fillStyle = k === 0 ? '#9a6842' : '#835838';
      ctx.beginPath(); ctx.ellipse(0, -5, 4.1, 8.5, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(52,31,16,0.65)'; ctx.lineWidth = 1.25; ctx.stroke();
      ctx.fillStyle = 'rgba(236,190,161,0.75)';
      ctx.beginPath(); ctx.ellipse(0.6, -4.8, 2, 5.6, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }

    // Head and muzzle.
    const head = ctx.createRadialGradient(23, -65, 2, 26, -61, 14);
    head.addColorStop(0, '#b57d52'); head.addColorStop(0.55, '#95623e'); head.addColorStop(1, '#724b2f');
    ctx.fillStyle = head;
    ctx.beginPath(); ctx.ellipse(26, -61.4, 10.8, 8.7, 0.32, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(52,31,16,0.68)'; ctx.lineWidth = 1.45; ctx.stroke();
    // Pale muzzle and chin.
    ctx.fillStyle = '#ecd8bf';
    ctx.beginPath(); ctx.ellipse(32.2, -58.3, 6.4, 4.6, 0.22, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(242,231,214,0.8)';
    ctx.beginPath(); ctx.ellipse(27.4, -53.6, 5.2, 2.4, 0.2, 0, TAU); ctx.fill();
    // Nose, mouth and eye.
    ctx.fillStyle = '#2a2220';
    ctx.beginPath(); ctx.ellipse(36, -60, 2.1, 1.65, 0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.arc(35.4, -60.7, 0.65, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#553328'; ctx.lineWidth = 1.05; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(35, -57.8); ctx.quadraticCurveTo(32.6, -55.4, 29.8, -56.5); ctx.stroke();
    ctx.fillStyle = '#211b19';
    ctx.beginPath(); ctx.ellipse(27.2, -64, 1.85, 2.15, 0.1, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(27.8, -64.9, 0.65, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(74,45,25,0.75)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(25.2, -67.5); ctx.quadraticCurveTo(27.8, -68.8, 30, -66.8); ctx.stroke();
    ctx.restore();
  }

  function drawWolf(ctx, e, t, seed, moving, isAlpha) {
    const walk = t * (isAlpha ? 8.2 : 10.2) + seed * 0.02;
    const bob = moving ? -Math.abs(Math.sin(walk)) * (isAlpha ? 1.6 : 1.35) : Math.sin(t * 2 + seed * 0.02) * 0.5;
    const stepA = moving ? Math.sin(walk) * 4.6 : 0, stepB = moving ? Math.sin(walk + PI) * 4.6 : 0;
    const lunge = /attack|bite|lunge|pounce/.test(norm(e.state) + ' ' + norm(e.action)) ? 2.5 + Math.sin(t * 14) * 1.6 : 0;

    // Palette.
    const pal = isAlpha
      ? { dark: '#191218', mid: '#33252d', light: '#49343b', belly: '#594149', sock: '#140f14', claw: '#d8c8c0', ear: '#7a2d39', eye: '#ff344d', eyeGlow: 'rgba(255,35,65,0.95)' }
      : { dark: '#3e4955', mid: '#5c6976', light: '#7e8c99', belly: '#aab5c0', sock: '#2e3741', claw: '#e1d8cc', ear: '#8d6269', eye: '#ffd05a', eyeGlow: 'rgba(255,190,70,0.5)' };

    ctx.save();
    ctx.translate(lunge, 0);

    // Bushy tail sweeping behind.
    const tailSway = Math.sin(t * 3.6 + seed * 0.02) * 3.2;
    ctx.beginPath();
    ctx.moveTo(-21, -32);
    ctx.bezierCurveTo(-32, -40 + tailSway, -43, -40 + tailSway, -48, -30 + tailSway * 0.8);
    ctx.bezierCurveTo(-41, -33 + tailSway, -36, -26, -25, -24);
    ctx.closePath();
    const tail = ctx.createLinearGradient(-48, -40, -22, -24);
    tail.addColorStop(0, pal.mid); tail.addColorStop(1, pal.dark);
    ctx.fillStyle = tail; ctx.fill();
    ctx.strokeStyle = 'rgba(12,16,22,0.65)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = 'rgba(215,224,232,0.35)';
    ctx.beginPath(); ctx.ellipse(-45, -31 + tailSway * 0.8, 4.2, 2.3, 0.5, 0, TAU); ctx.fill();

    // Legs: rear pair first, then front pair after the body.
    function wolfLeg(lx, topY, len, color, sock, swing, thick, front) {
      ctx.save();
      ctx.translate(lx, topY);
      ctx.rotate(swing * 0.03);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(13,17,23,0.5)'; ctx.lineWidth = thick + 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(front ? -2 : 3, len * 0.52); ctx.lineTo(front ? 1.5 : -1 + swing * 0.4, len); ctx.stroke();
      ctx.strokeStyle = color; ctx.lineWidth = thick;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(front ? -2 : 3, len * 0.52); ctx.lineTo(front ? 1.5 : -1 + swing * 0.4, len); ctx.stroke();
      // Dark sock and paw.
      ctx.strokeStyle = sock; ctx.lineWidth = thick - 0.4;
      ctx.beginPath(); ctx.moveTo(front ? -0.8 : 1.6, len * 0.66); ctx.lineTo(front ? 1.5 : -1 + swing * 0.4, len); ctx.stroke();
      ctx.fillStyle = sock;
      ctx.beginPath(); ctx.ellipse((front ? 3.8 : 1.8) + swing * 0.4, len + 0.7, 5.6, 2.6, 0.04, 0, TAU); ctx.fill();
      // Claws.
      ctx.strokeStyle = pal.claw; ctx.lineWidth = 1.1;
      for (let c = -1; c <= 1; c++) {
        ctx.beginPath(); ctx.moveTo((front ? 7.2 : 5.2) + swing * 0.4, len + 0.2 + c * 1.2); ctx.lineTo((front ? 10.2 : 8.2) + swing * 0.4, len + 1 + c * 1.2); ctx.stroke();
      }
      ctx.restore();
    }
    wolfLeg(-16, -27, 27.5, pal.dark, pal.sock, stepA, isAlpha ? 6.6 : 5.3, false);
    wolfLeg(-6.5, -27, 26.5, pal.dark, pal.sock, stepB, isAlpha ? 6.2 : 5, false);

    ctx.save();
    ctx.translate(0, bob);
    // Torso.
    const body = ctx.createLinearGradient(-25, -46, 22, -22);
    body.addColorStop(0, pal.light); body.addColorStop(0.45, pal.mid); body.addColorStop(1, pal.dark);
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(-1, -32.5, 25.5, 12.4, -0.02, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(12,17,24,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
    // Pale underside.
    ctx.fillStyle = pal.belly;
    ctx.globalAlpha = 0.62;
    ctx.beginPath(); ctx.ellipse(0.5, -24.6, 17.5, 4.8, 0.02, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    // Jagged back fur.
    ctx.fillStyle = pal.dark;
    const furSpikes = isAlpha ? 7 : 5;
    for (let i = 0; i < furSpikes; i++) {
      const fx = -18 + i * (36 / (furSpikes - 1));
      const fh = (isAlpha ? 10 : 6.5) + sr(seed, i + 7) * (isAlpha ? 6 : 4);
      ctx.beginPath();
      ctx.moveTo(fx - 3.6, -42.4 + Math.abs(fx) * 0.11);
      ctx.lineTo(fx - 5 + sr(seed, i + 14) * 3, -42.4 - fh);
      ctx.lineTo(fx + 3.2, -42.4 + Math.abs(fx) * 0.11);
      ctx.closePath(); ctx.fill();
    }
    // Shoulder and haunch shading with fur strokes.
    ctx.fillStyle = 'rgba(20,26,34,0.24)';
    ctx.beginPath(); ctx.ellipse(-12, -35, 10, 8.5, 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(202,220,236,0.14)';
    ctx.beginPath(); ctx.ellipse(8, -38, 12, 5.2, -0.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(225,237,248,0.18)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-15, -40); ctx.quadraticCurveTo(-3, -45.5, 13, -40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -33); ctx.lineTo(-7, -31); ctx.moveTo(3, -35); ctx.lineTo(9, -33); ctx.stroke();

    // Front legs (near).
    wolfLeg(9.5, -29, 28.5, pal.mid, pal.sock, stepB, isAlpha ? 7.2 : 5.5, true);
    wolfLeg(18.5, -29, 28, pal.light, pal.sock, stepA, isAlpha ? 6.8 : 5.2, true);

    // Thick neck and ragged ruff.
    ctx.beginPath();
    ctx.moveTo(11, -40); ctx.quadraticCurveTo(17, -48, 22, -50); ctx.lineTo(30, -41); ctx.quadraticCurveTo(25, -33, 14, -25); ctx.closePath();
    ctx.fillStyle = pal.mid; ctx.fill();
    ctx.strokeStyle = 'rgba(12,17,24,0.66)'; ctx.lineWidth = 1.45; ctx.stroke();
    ctx.fillStyle = pal.dark;
    for (let i = 0; i < (isAlpha ? 5 : 3); i++) {
      const fx = 12 + i * 4.8;
      ctx.beginPath(); ctx.moveTo(fx, -36 - i * 2); ctx.lineTo(fx + 1, -29 - i * 2.5); ctx.lineTo(fx + 4, -37 - i * 2.2); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(220,232,244,0.34)';
    ctx.beginPath(); ctx.ellipse(22, -37.5, 4.2, 8.2, 0.55, 0, TAU); ctx.fill();

    // Ears behind the crown.
    for (let k = 0; k < 2; k++) {
      const bx = k === 0 ? 20.5 : 28, by = k === 0 ? -52 : -53;
      ctx.beginPath();
      ctx.moveTo(bx - 4.2, by + 2.5); ctx.lineTo(bx + (k === 0 ? -2.5 : 2), by - (isAlpha ? 12.5 : 9.5)); ctx.lineTo(bx + 4.3, by + 2);
      ctx.closePath();
      ctx.fillStyle = k === 0 ? pal.dark : pal.mid; ctx.fill();
      ctx.strokeStyle = 'rgba(10,14,19,0.7)'; ctx.lineWidth = 1.3; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.fillStyle = pal.ear;
      ctx.beginPath();
      ctx.moveTo(bx - 1.8, by + 1); ctx.lineTo(bx + (k === 0 ? -1.6 : 1.1), by - (isAlpha ? 8.2 : 6)); ctx.lineTo(bx + 2, by + 0.8);
      ctx.closePath(); ctx.fill();
    }

    // Head with wedge-shaped muzzle.
    const head = ctx.createRadialGradient(27, -50, 2, 31, -45, 18);
    head.addColorStop(0, pal.light); head.addColorStop(0.5, pal.mid); head.addColorStop(1, pal.dark);
    ctx.fillStyle = head;
    ctx.beginPath();
    ctx.moveTo(16, -50.5);
    ctx.quadraticCurveTo(22, -55.5, 30, -52.6);
    ctx.quadraticCurveTo(36, -49, 41.5, -45.4);
    ctx.lineTo(45.5, -41.4);
    ctx.quadraticCurveTo(45.5, -37.3, 40.6, -37.2);
    ctx.lineTo(32, -36.6);
    ctx.quadraticCurveTo(24, -35.4, 17.5, -40.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,14,20,0.75)'; ctx.lineWidth = 1.55; ctx.lineJoin = 'round'; ctx.stroke();

    // Snarl, muzzle and lower jaw.
    ctx.beginPath();
    ctx.moveTo(33.5, -41.4); ctx.quadraticCurveTo(40, -42, 45.4, -41.1); ctx.quadraticCurveTo(46.6, -37.6, 42.4, -36.2);
    ctx.quadraticCurveTo(39, -31.8, 33.4, -34.6); ctx.closePath();
    if (isAlpha) {
      ctx.fillStyle = '#2a0d13'; ctx.fill();
      // Hot maw.
      ctx.fillStyle = 'rgba(255,64,86,0.53)';
      ctx.beginPath(); ctx.ellipse(39.6, -37.4, 4.8, 2.4, 0.15, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = pal.dark; ctx.fill();
    }
    ctx.strokeStyle = 'rgba(10,14,20,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
    // Fangs.
    ctx.fillStyle = '#fff8ec';
    ctx.beginPath(); ctx.moveTo(39.2, -39.5); ctx.lineTo(40.8, -34.3); ctx.lineTo(42.2, -39.0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(43.6, -39.2); ctx.lineTo(44.8, -35.8); ctx.lineTo(45.9, -39.3); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(36.6, -37.6); ctx.lineTo(37.5, -34.8); ctx.lineTo(38.6, -37.6); ctx.closePath(); ctx.fill();
    // Muzzle bridge highlight.
    ctx.fillStyle = 'rgba(226,237,247,0.2)';
    ctx.beginPath(); ctx.ellipse(35, -45.8, 8, 2.5, 0.24, 0, TAU); ctx.fill();
    // Nose.
    ctx.fillStyle = '#15161c';
    ctx.beginPath(); ctx.ellipse(45.2, -41.4, 3.1, 2.5, 0.25, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.38)'; ctx.beginPath(); ctx.ellipse(44.3, -42.3, 1.1, 0.65, 0.2, 0, TAU); ctx.fill();

    // Glowing eye with brow ridge.
    ctx.save();
    ctx.shadowColor = pal.eyeGlow;
    ctx.shadowBlur = isAlpha ? 12 : 6;
    ctx.fillStyle = pal.eye;
    ctx.beginPath(); ctx.ellipse(isAlpha ? 34 : 31, -47.4, isAlpha ? 3.8 : 2.5, isAlpha ? 2.3 : 1.7, 0.3, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.fillStyle = isAlpha ? '#2a0509' : '#2a2116';
    ctx.beginPath(); ctx.ellipse(isAlpha ? 34.6 : 31.4, -47.4, isAlpha ? 1.1 : 0.75, isAlpha ? 2.2 : 1.45, 0.3, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath(); ctx.arc(isAlpha ? 33.2 : 30.5, -48.1, isAlpha ? 0.95 : 0.6, 0, TAU); ctx.fill();
    ctx.strokeStyle = isAlpha ? 'rgba(10,7,10,0.9)' : 'rgba(35,42,51,0.85)'; ctx.lineWidth = isAlpha ? 2.8 : 1.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(26.5, -50.8); ctx.lineTo(37, -46.8); ctx.stroke();

    // Cheek fur tufts.
    ctx.fillStyle = pal.dark;
    ctx.beginPath(); ctx.moveTo(19.5, -44); ctx.lineTo(11.5, -41.3); ctx.lineTo(18, -39.2); ctx.lineTo(14, -35.2); ctx.lineTo(22, -37.2); ctx.closePath(); ctx.fill();

    if (isAlpha) {
      // Burning crimson cracks and rune-like scars along the flank.
      ctx.save();
      ctx.shadowColor = 'rgba(255,40,62,0.95)';
      ctx.shadowBlur = 9;
      ctx.strokeStyle = 'rgba(255,70,86,0.9)';
      ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-15, -39.5); ctx.lineTo(-10, -35.8); ctx.lineTo(-12.5, -31.6); ctx.lineTo(-6, -27.6);
      ctx.moveTo(-10, -35.8); ctx.lineTo(-4.6, -36.6);
      ctx.moveTo(4, -41); ctx.lineTo(7.6, -36.8); ctx.lineTo(5, -32.2);
      ctx.stroke();
      ctx.fillStyle = '#ffb0a6';
      ctx.beginPath(); ctx.arc(-10, -35.8, 1.3, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(7.6, -36.8, 1.2, 0, TAU); ctx.fill();
      ctx.restore();
      // Extra dark mane spikes around the ruff.
      ctx.fillStyle = '#1d141b';
      for (let i = 0; i < 5; i++) {
        const bx = 10 + i * 4.2, by = -44 - i * 1.7;
        ctx.beginPath(); ctx.moveTo(bx - 2.5, by + 3.5); ctx.lineTo(bx - 6 - i * 0.5, by - 4.5); ctx.lineTo(bx + 2, by + 1.2); ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
    ctx.restore();
  }

  function drawBear(ctx, t, seed, moving) {
    const walk = t * 6.4 + seed * 0.02;
    const bob = moving ? -Math.abs(Math.sin(walk)) * 2.1 : Math.sin(t * 1.6 + seed * 0.02) * 0.75;
    const stepA = moving ? Math.sin(walk) * 4.2 : 0, stepB = moving ? Math.sin(walk + PI) * 4.2 : 0;
    const furDark = '#3d2515', furMid = '#5c3a22', furLight = '#7c5232', furHi = '#976a43';

    function bearLeg(lx, topY, len, color, swing, thick, front) {
      ctx.save();
      ctx.translate(lx, topY);
      ctx.rotate(swing * 0.022);
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(23,13,7,0.55)'; ctx.lineWidth = thick + 2.4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(front ? -1.5 + swing * 0.2 : 1.5, len - 3); ctx.stroke();
      ctx.strokeStyle = color; ctx.lineWidth = thick;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(front ? -1.5 + swing * 0.2 : 1.5, len - 3); ctx.stroke();
      // Broad paw.
      ctx.fillStyle = furDark;
      ctx.beginPath(); ctx.ellipse((front ? 4 : 2) + swing * 0.3, len, 10, 5.4, 0.02, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(22,13,7,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
      // Claws.
      ctx.fillStyle = '#ead9c1';
      for (let c = 0; c < 3; c++) {
        const cx = (front ? 10.8 : 8.8) + swing * 0.3 - c * 0.4;
        ctx.beginPath(); ctx.moveTo(cx, len - 1.8 + c * 2.2); ctx.lineTo(cx + 4.6, len + 0.5 + c * 2.2); ctx.lineTo(cx, len + 0.6 + c * 2.2); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    // Far legs.
    bearLeg(-20, -28, 27.5, furDark, stepA, 12.5, false);
    bearLeg(13, -29, 28.5, furDark, stepB, 12, false);

    ctx.save();
    ctx.translate(0, bob);
    // Rump/tail nub.
    ctx.fillStyle = furDark;
    ctx.beginPath(); ctx.arc(-31, -38, 6.2, 0, TAU); ctx.fill();

    // Massive barrel torso.
    const body = ctx.createRadialGradient(-4, -52, 4, -1, -38, 42);
    body.addColorStop(0, furHi); body.addColorStop(0.4, furMid); body.addColorStop(0.8, furDark); body.addColorStop(1, '#2f1c10');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(-1.5, -38.5, 32.5, 22.5, -0.03, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(22,13,7,0.75)'; ctx.lineWidth = 2; ctx.stroke();
    // Shoulder hump.
    const hump = ctx.createRadialGradient(9, -53, 2, 9, -47, 22);
    hump.addColorStop(0, furHi); hump.addColorStop(0.55, furMid); hump.addColorStop(1, furDark);
    ctx.fillStyle = hump;
    ctx.beginPath(); ctx.ellipse(8, -49, 19, 15.5, -0.12, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(28,16,8,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
    // Shaggy fur strokes on the flank and hump.
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(198,145,94,0.34)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-19, -50); ctx.quadraticCurveTo(-6, -58, 8, -57); ctx.quadraticCurveTo(17, -55, 21, -49);
    ctx.moveTo(-22, -40); ctx.quadraticCurveTo(-17, -44, -12, -43); ctx.moveTo(-6, -49); ctx.quadraticCurveTo(-1, -53, 4, -52);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(25,14,7,0.38)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-17, -31); ctx.quadraticCurveTo(-8, -25.5, 5, -25.8); ctx.moveTo(-9, -52); ctx.lineTo(-7, -46); ctx.moveTo(-1, -54); ctx.lineTo(0, -48);
    ctx.moveTo(7, -56); ctx.lineTo(8.5, -49); ctx.moveTo(15, -52); ctx.lineTo(15.5, -46);
    ctx.stroke();
    // Pale belly shadow.
    ctx.fillStyle = 'rgba(50,29,16,0.4)';
    ctx.beginPath(); ctx.ellipse(-1, -22, 24, 5.4, 0, 0, TAU); ctx.fill();

    // Near legs, big and heavy.
    bearLeg(-10, -28, 28, furMid, stepB, 13.5, true);
    bearLeg(21.5, -30, 29, furMid, stepA, 13, true);

    // Neck/ruff blending into the head.
    ctx.fillStyle = furMid;
    ctx.beginPath(); ctx.ellipse(20.5, -46, 15, 17.5, 0.15, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(24,14,7,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();

    // Ears.
    for (let k = 0; k < 2; k++) {
      const bx = k === 0 ? 22 : 38.5, by = k === 0 ? -62 : -63.5;
      ctx.fillStyle = k === 0 ? furDark : furMid;
      ctx.beginPath(); ctx.arc(bx, by, k === 0 ? 6.4 : 6, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(22,13,7,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#a3704b';
      ctx.beginPath(); ctx.arc(bx + (k === 0 ? 0.5 : -0.3), by + 0.5, k === 0 ? 3.4 : 3.2, 0, TAU); ctx.fill();
      // Snow dusting on top of the ear.
      ctx.fillStyle = 'rgba(245,250,255,0.65)';
      ctx.beginPath(); ctx.ellipse(bx - 1, by - 4.6, 3.3, 1.5, -0.2, 0, TAU); ctx.fill();
    }

    // Head.
    const head = ctx.createRadialGradient(29, -55, 3, 33, -48, 23);
    head.addColorStop(0, furHi); head.addColorStop(0.45, furMid); head.addColorStop(1, furDark);
    ctx.fillStyle = head;
    ctx.beginPath(); ctx.ellipse(33.5, -48, 17.5, 15.2, 0.08, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(22,13,7,0.78)'; ctx.lineWidth = 2; ctx.stroke();
    // Cheek fur.
    ctx.fillStyle = furMid;
    ctx.beginPath(); ctx.moveTo(19, -44); ctx.lineTo(11, -39); ctx.lineTo(20, -38.2); ctx.lineTo(15.5, -32.6); ctx.lineTo(26, -34.2); ctx.closePath(); ctx.fill();
    // Muzzle.
    const muzzle = ctx.createLinearGradient(35, -48, 48, -37);
    muzzle.addColorStop(0, '#d2a878'); muzzle.addColorStop(1, '#ab7c51');
    ctx.fillStyle = muzzle;
    ctx.beginPath(); ctx.ellipse(43.5, -43.2, 11, 8.6, 0.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(57,32,15,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    // Mouth line and chin.
    ctx.strokeStyle = '#432819'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(44, -39); ctx.quadraticCurveTo(41, -35.4, 37.6, -37.4); ctx.stroke();
    ctx.fillStyle = 'rgba(63,36,18,0.38)';
    ctx.beginPath(); ctx.ellipse(40.6, -35.1, 5.6, 2.1, 0.1, 0, TAU); ctx.fill();
    // Nose.
    ctx.fillStyle = '#1d1614';
    ctx.beginPath(); ctx.ellipse(50.4, -45.2, 5.3, 4.1, 0.15, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.beginPath(); ctx.ellipse(49, -46.6, 2.1, 1.1, 0.1, 0, TAU); ctx.fill();
    // Eyes: small, dark, with a glint.
    ctx.fillStyle = '#1c1512';
    ctx.beginPath(); ctx.ellipse(35.3, -51.6, 2.35, 2.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.86)'; ctx.beginPath(); ctx.arc(36, -52.5, 0.78, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,234,206,0.55)'; ctx.beginPath(); ctx.arc(35.1, -50.8, 0.45, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(37,21,10,0.85)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(30.4, -55.2); ctx.quadraticCurveTo(34.4, -56.8, 38.6, -54.4); ctx.stroke();
    // Small scar across the snout.
    ctx.strokeStyle = 'rgba(228,186,144,0.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(40.2, -50.8); ctx.lineTo(42.2, -47.6); ctx.stroke();
    ctx.restore();
  }

  function drawAlphaAura(ctx, x, y, s, t, seed) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.5 + seed * 0.01);
    const cx = x, cy = y - 45 * s;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, (96 + pulse * 16) * s * 0.72);
    g.addColorStop(0, 'rgba(196,16,38,' + (0.24 + pulse * 0.1).toFixed(3) + ')');
    g.addColorStop(0.48, 'rgba(135,8,26,0.12)');
    g.addColorStop(1, 'rgba(90,0,12,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, (96 + pulse * 16) * s * 0.72, 0, TAU);
    ctx.fill();
    ctx.restore();
    // Ground ring of blood mist.
    ctx.save();
    ctx.strokeStyle = 'rgba(255,54,76,' + (0.24 + pulse * 0.24).toFixed(3) + ')';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(x, y + 1, (48 + pulse * 7) * s, (16 + pulse * 2.5) * s, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawAlphaAuraFront(ctx, x, y, s, t, seed) {
    // Floating crimson motes around the Blood Alpha.
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.5 + seed * 0.01);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 10; i++) {
      const ph = (t * (0.22 + sr(seed, i + 3) * 0.2) + sr(seed, i + 40)) % 1;
      const a = i * 0.628 + t * 0.5 + seed * 0.001;
      const rad = (44 + 28 * ph) * s;
      const px = x + Math.cos(a) * rad;
      const py = y - 28 * s - ph * 72 * s + Math.sin(a * 2) * 7 * s;
      ctx.fillStyle = 'rgba(255,' + (40 + ((i * 29) % 45)) + ',66,' + ((1 - ph) * (0.62 + pulse * 0.25)).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(px, py, (1.5 + (1 - ph) * 1.9) * s, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /* Projectiles, particles, floating text                               */
  /* ------------------------------------------------------------------ */

  function collectFx(game, listKeys, extraCheck) {
    const out = [], seen = new Set();
    function push(v) {
      if (!v || typeof v !== 'object' || seen.has(v) || ex(v) === undefined || ey(v) === undefined) return;
      seen.add(v);
      out.push(v);
    }
    for (let i = 0; i < listKeys.length; i++) eachItem(game[listKeys[i]], push);
    const generic = [game.entities, game.world && game.world.entities];
    for (let i = 0; i < generic.length; i++) {
      eachItem(generic[i], function (v) {
        if (v && typeof v === 'object' && extraCheck(rawOf(v))) push(v);
      });
    }
    return out;
  }

  function drawProjectiles(ctx, game, t, viewX, viewY, w, h) {
    const list = collectFx(game, ['projectiles', 'arrows', 'bolts', 'shots'], function (raw) { return /projectile|arrow|bolt|shot/.test(raw); });
    ctx.save();
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const x = ex(p), y = ey(p);
      if (x < viewX - 80 || x > viewX + w + 80 || y < viewY - 80 || y > viewY + h + 80) continue;
      const raw = rawOf(p);
      const isArrow = /arrow|bolt/.test(raw) || (!/fireball|fire ball|orb|magic|rock|boulder|bomb|axe|ice ?ball/.test(raw));
      let angle;
      const vx = firstNum(p.vx, p.velX, p.velocityX), vy = firstNum(p.vy, p.velY, p.velocityY);
      if (vx !== undefined || vy !== undefined) angle = Math.atan2(vy || 0, vx || 0);
      else angle = firstNum(p.angle, p.rotation, p.rot, p.heading, 0);
      const scale = clamp(num(firstNum(p.scale, p.size, 1), 1), 0.6, 2.2);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(scale, scale);
      if (isArrow) {
        const enemyArrow = /enemy|alpha|wolf|bear|blood|hostile|dark/.test(raw) || p.fromPlayer === false || p.team === 'enemy' || p.friendly === false;
        const featherA = enemyArrow ? '#a8233a' : '#d94848';
        const featherB = enemyArrow ? '#2b2630' : '#f7f8fb';
        // Faint speed streak.
        const trail = ctx.createLinearGradient(-38, 0, -10, 0);
        trail.addColorStop(0, 'rgba(235,246,255,0)');
        trail.addColorStop(1, enemyArrow ? 'rgba(255,90,105,0.28)' : 'rgba(235,246,255,0.38)');
        ctx.strokeStyle = trail; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-38, 0); ctx.lineTo(-10, 0); ctx.stroke();
        // Shaft.
        ctx.strokeStyle = 'rgba(25,16,10,0.75)'; ctx.lineWidth = 3.8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(13, 0); ctx.stroke();
        ctx.strokeStyle = '#a77546'; ctx.lineWidth = 2.1;
        ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(13, 0); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,226,178,0.5)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(-12, -0.6); ctx.lineTo(10, -0.6); ctx.stroke();
        // Fletching (three feathers, top and bottom).
        ctx.fillStyle = featherA;
        ctx.beginPath(); ctx.moveTo(-15, -1.2); ctx.lineTo(-24, -6.2); ctx.lineTo(-19.5, -6.6); ctx.lineTo(-9, -1.6); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-15, 1.2); ctx.lineTo(-24, 6.2); ctx.lineTo(-19.5, 6.6); ctx.lineTo(-9, 1.6); ctx.closePath(); ctx.fill();
        ctx.fillStyle = featherB;
        ctx.beginPath(); ctx.moveTo(-10, -1.4); ctx.lineTo(-18.5, -5.6); ctx.lineTo(-14.6, -5.9); ctx.lineTo(-5.5, -1.5); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-10, 1.4); ctx.lineTo(-18.5, 5.6); ctx.lineTo(-14.6, 5.9); ctx.lineTo(-5.5, 1.5); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(40,24,14,0.55)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(-23, -6); ctx.lineTo(-10, -1.4); ctx.moveTo(-23, 6); ctx.lineTo(-10, 1.4); ctx.stroke();
        // Binding and steel head.
        ctx.fillStyle = enemyArrow ? '#e0b25a' : '#e7c97c';
        ctx.fillRect(-3.5, -2.2, 2, 4.4); ctx.fillRect(3.5, -2.2, 2, 4.4);
        const hg = ctx.createLinearGradient(8, -4, 23, 4);
        hg.addColorStop(0, '#f0f6fb'); hg.addColorStop(0.5, '#9badbf'); hg.addColorStop(1, '#526578');
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.moveTo(10, -4.1); ctx.lineTo(23, 0); ctx.lineTo(10, 4.1); ctx.lineTo(12.4, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(22,32,45,0.8)'; ctx.lineWidth = 1.1; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(12, -2.5); ctx.lineTo(20.5, -0.4); ctx.stroke();
      } else {
        // Generic glowing projectile fallback.
        const col = /ice|frost|snow/.test(raw) ? [120, 220, 255] : (/fire|flame/.test(raw) ? [255, 140, 50] : [255, 90, 90]);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 18);
        g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.3, rgba(col, 0.85)); g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-10, 0); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawParticles(ctx, game, t, viewX, viewY, w, h) {
    const list = collectFx(game, ['particles', 'fx', 'effects'], function (raw) { return /particle|spark|smoke|ember|snow|frost|ring|shock|dust|burst|effect/.test(raw); });
    if (!list.length) return;
    ctx.save();
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const x = ex(p), y = ey(p);
      if (x < viewX - 100 || x > viewX + w + 100 || y < viewY - 100 || y > viewY + h + 100) continue;
      const life = firstNum(p.life, p.lifetime, p.ttl, p.remaining, 1);
      if (life <= 0) continue;
      const maxLife = firstNum(p.maxLife, p.maxLifetime, p.totalLife, p.lifetime, p.ttl);
      const ratio = maxLife && maxLife > 0 ? clamp(life / maxLife, 0, 1) : clamp(life > 1 ? 1 : life, 0, 1);
      const baseAlpha = clamp(num(firstNum(p.alpha, p.opacity, 1), 1) * ratio, 0, 1);
      const raw = rawOf(p);
      let size = firstNum(p.size, p.radius, p.r, 3.5);
      if (Array.isArray(p.size)) size = (firstNum(p.size[0], 3) + firstNum(p.size[1], 3)) / 2;
      size = Math.max(0.6, size);
      const col = typeof p.color === 'string' ? p.color : (Array.isArray(p.color) ? rgba(p.color, 0.9) : null);
      ctx.save();
      ctx.globalAlpha = baseAlpha;
      if (/ring|shock|wave/.test(raw)) {
        ctx.strokeStyle = col || '#bdeaff';
        ctx.lineWidth = Math.max(1.2, num(firstNum(p.width, p.lineWidth, 2.5), 2.5) * (0.4 + ratio * 0.6));
        const rr = size * (1.8 - ratio * 0.9);
        ctx.beginPath(); ctx.ellipse(x, y, rr, rr * 0.7, 0, 0, TAU); ctx.stroke();
      } else if (/spark|ember|fire|glow|magic/.test(raw)) {
        ctx.globalCompositeOperation = 'lighter';
        const c = col || (/frost|ice|snow/.test(raw) ? '#bdefff' : '#ffc15a');
        ctx.shadowColor = c; ctx.shadowBlur = 8;
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.arc(x, y, size * (0.5 + ratio * 0.5), 0, TAU); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = baseAlpha * 0.55;
        ctx.beginPath(); ctx.arc(x, y, size * (1.2 + ratio * 0.6), 0, TAU); ctx.fill();
      } else if (/smoke|steam|cloud|puff/.test(raw)) {
        ctx.fillStyle = col || 'rgba(214,224,234,0.8)';
        const rr = size * (1.3 - ratio * 0.35);
        ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill();
        ctx.globalAlpha = baseAlpha * 0.45;
        ctx.beginPath(); ctx.arc(x - rr * 0.55, y + rr * 0.2, rr * 0.7, 0, TAU); ctx.fill();
      } else if (/snow|frost/.test(raw)) {
        ctx.fillStyle = col || '#ffffff';
        drawSparkle(ctx, x, y, size * (0.7 + ratio * 0.6), ctx.fillStyle, 1);
      } else {
        // Generic round particle, stretched into a tiny streak along its velocity when fast.
        ctx.fillStyle = col || '#ffffff';
        ctx.beginPath(); ctx.arc(x, y, size * (0.45 + ratio * 0.55), 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawFloatingTexts(ctx, game, t, viewX, viewY, w, h) {
    const list = collectFx(game, ['floatingTexts', 'floatingText', 'floaters', 'texts', 'damageTexts', 'popups', 'combatTexts'], function (raw) { return /floating|float text|damage text|popup|combat text/.test(raw); });
    if (!list.length) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      const val = f.text !== undefined ? f.text : (f.value !== undefined ? f.value : (f.amount !== undefined ? f.amount : f.label));
      if (val === undefined || val === null || val === '') continue;
      const x = ex(f), y = ey(f);
      if (x < viewX - 120 || x > viewX + w + 120 || y < viewY - 80 || y > viewY + h + 80) continue;
      const life = firstNum(f.life, f.lifetime, f.ttl, f.remaining, 1);
      const maxLife = firstNum(f.maxLife, f.maxLifetime, f.totalLife, f.duration);
      if (life !== undefined && life <= 0) continue;
      const ratio = maxLife && maxLife > 0 ? clamp(life / maxLife, 0, 1) : 1;
      const alpha = clamp(num(f.alpha, 1) * (ratio < 0.35 ? ratio / 0.35 : 1), 0, 1);
      const raw = rawOf(f);
      const isCrit = f.crit === true || /crit/.test(raw);
      const size = clamp(num(firstNum(f.size, f.fontSize, f.scale !== undefined ? f.scale * 16 : undefined, isCrit ? 23 : 16), isCrit ? 23 : 16), 10, 48);
      let color = f.color || f.colour;
      if (!color) {
        if (/heal|restore|warm|thaw/.test(raw)) color = '#8df2a4';
        else if (/crit/.test(raw)) color = '#ffd35c';
        else if (/damage|hurt|hit|burn/.test(raw)) color = '#ff746e';
        else if (/xp|gold|coin|loot|reward/.test(raw)) color = '#ffe08a';
        else if (/frost|ice|cold|freeze/.test(raw)) color = '#a9e9ff';
        else { const txt = String(val).trim(); color = txt.charAt(0) === '+' ? '#8df2a4' : (txt.charAt(0) === '-' ? '#ff746e' : '#ffffff'); }
      }
      const pop = isCrit ? 1 + Math.sin(clamp(ratio, 0, 1) * PI) * 0.08 : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.scale(pop, pop);
      ctx.font = '800 ' + Math.round(size) + 'px ' + FONT;
      ctx.lineWidth = Math.max(3, size * 0.24);
      ctx.strokeStyle = 'rgba(10,18,32,0.86)';
      ctx.strokeText(String(val), 0, 0);
      ctx.fillStyle = color;
      ctx.fillText(String(val), 0, 0);
      if (isCrit && !/crit/i.test(String(val))) {
        ctx.fillStyle = '#fff4c2';
        ctx.font = '800 ' + Math.max(9, Math.round(size * 0.45)) + 'px ' + FONT;
        ctx.strokeText('CRIT!', 0, -size * 0.82);
        ctx.fillText('CRIT!', 0, -size * 0.82);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /* Placement ghost                                                     */
  /* ------------------------------------------------------------------ */

  function placementTypeOf(pl) {
    const sub = structureType(pl);
    if (sub) return sub;
    const raw = rawOf(pl);
    if (/mitt|companion/.test(raw)) return 'mitts';
    if (/pine|tree|fir|spruce/.test(raw)) return 'tree';
    if (/rock|boulder/.test(raw)) return 'rock';
    if (/camp ?fire/.test(raw)) return 'campfire';
    return 'generic';
  }

  function drawPlacement(ctx, game, player, px, py, t) {
    const pl = game.placement;
    if (!pl || typeof pl !== 'object') return;
    if (!(pl.active === true || pl.placing === true || pl.isActive === true || pl.active === 1)) return;
    const x = firstNum(pl.x, pl.worldX, pl.mouseWorldX, pl.mx, pl.cursor && pl.cursor.x, px + 70);
    const y = firstNum(pl.y, pl.worldY, pl.mouseWorldY, pl.my, pl.cursor && pl.cursor.y, py + 12);
    if (x === undefined || y === undefined) return;
    const validRaw = pl.valid !== undefined ? pl.valid : (pl.canPlace !== undefined ? pl.canPlace : (pl.validPlacement !== undefined ? pl.validPlacement : undefined));
    const valid = validRaw !== undefined ? !!validRaw : !(pl.blocked === true || pl.invalid === true || pl.ok === false);
    const rot = rotationOf(pl);
    const type = placementTypeOf(pl);

    // Dashed range circle for light/defence buildings.
    if (type === 'watchtower' || type === 'brazier' || type === 'cabin') {
      const range = placementRange(type, game, pl);
      if (range > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, range, 0, TAU);
        ctx.fillStyle = valid ? 'rgba(84,224,146,0.065)' : 'rgba(255,92,108,0.07)';
        ctx.fill();
        ctx.setLineDash([10, 9]);
        ctx.lineDashOffset = -t * 22;
        ctx.strokeStyle = valid ? 'rgba(86,229,150,0.82)' : 'rgba(255,100,114,0.85)';
        ctx.lineWidth = 1.9;
        ctx.stroke();
        ctx.setLineDash([]);
        // Cardinal ticks.
        ctx.strokeStyle = valid ? 'rgba(120,240,172,0.7)' : 'rgba(255,128,140,0.75)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const a = i * PI / 2;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(a) * (range - 7), y + Math.sin(a) * (range - 7));
          ctx.lineTo(x + Math.cos(a) * (range + 5), y + Math.sin(a) * (range + 5));
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    const col = valid ? '#57e395' : '#ff6070';
    const soft = valid ? 'rgba(87,227,149,' : 'rgba(255,96,112,';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = 0.8;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.shadowColor = soft + '0.65)';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = col;
    ctx.fillStyle = soft + '0.22)';
    ctx.lineWidth = 2.3;

    function box(w, h, yTop) { fillRoundRect(ctx, -w / 2, yTop, w, h, 5, soft + '0.2)'); ctx.stroke(); }
    function ghostPoly(pts) {
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) { if (i) ctx.lineTo(pts[i][0], pts[i][1]); else ctx.moveTo(pts[i][0], pts[i][1]); }
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    if (type === 'cabin') {
      // Wall footprint, door and pitched roof.
      box(128, 64, -64);
      ctx.strokeRect(-19, -43, 38, 43);
      ctx.beginPath(); ctx.moveTo(-12, -39); ctx.lineTo(-12, -16); ctx.moveTo(12, -39); ctx.lineTo(12, -16); ctx.stroke();
      ghostPoly([[-78, -62], [0, -145], [78, -62]]);
      ctx.beginPath(); ctx.moveTo(0, -135); ctx.lineTo(0, -145); ctx.stroke();
      ctx.strokeRect(28, -106, 18, 26);
    } else if (type === 'watchtower') {
      ctx.beginPath(); ctx.ellipse(0, 0, 40, 13, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-22, 0); ctx.lineTo(-15, -112); ctx.moveTo(22, 0); ctx.lineTo(15, -112);
      ctx.moveTo(-20, -22); ctx.lineTo(19, -104); ctx.moveTo(20, -22); ctx.lineTo(-19, -104);
      ctx.stroke();
      ctx.fillRect(-46, -122, 92, 11); ctx.strokeRect(-46, -122, 92, 11);
      ctx.beginPath(); ctx.moveTo(-48, -144); ctx.lineTo(48, -144); ctx.moveTo(-44, -122); ctx.lineTo(-44, -144); ctx.moveTo(44, -122); ctx.lineTo(44, -144); ctx.stroke();
      ghostPoly([[-56, -158], [0, -202], [56, -158]]);
      ctx.beginPath(); ctx.moveTo(0, -198); ctx.lineTo(0, -218); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -218); ctx.lineTo(17, -212); ctx.lineTo(0, -206); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (type === 'brazier') {
      ctx.beginPath(); ctx.ellipse(0, 0, 23, 8, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(-6, -34); ctx.moveTo(15, 0); ctx.lineTo(6, -34); ctx.moveTo(0, 2); ctx.lineTo(0, -34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-25, -47); ctx.quadraticCurveTo(-21, -27, 0, -25); ctx.quadraticCurveTo(21, -27, 25, -47); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -47, 25, 6.4, 0, 0, TAU); ctx.stroke();
      // Stylised flame.
      ctx.beginPath(); ctx.moveTo(0, -50); ctx.bezierCurveTo(-13, -60, 6, -67, 1, -86); ctx.bezierCurveTo(17, -71, 13, -56, 0, -50); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (type === 'fence' || type === 'gate' || type === 'stone_wall') {
      const w = clamp(num(firstNum(pl.width, pl.length, pl.w, pl.len), type === 'fence' ? 96 : 116), 32, 260);
      if (type === 'stone_wall') {
        box(w, 38, -38);
        ctx.beginPath(); ctx.moveTo(-w * 0.16, -38); ctx.lineTo(-w * 0.16, 0); ctx.moveTo(w * 0.18, -38); ctx.lineTo(w * 0.18, 0); ctx.moveTo(-w / 2, -19); ctx.lineTo(w / 2, -19); ctx.stroke();
      } else {
        const ph = type === 'gate' ? 58 : 43;
        for (let px2 = -w / 2; px2 <= w / 2 + 0.1; px2 += w / 2) {
          ctx.fillRect(px2 - 5, -ph, 10, ph); ctx.strokeRect(px2 - 5, -ph, 10, ph);
        }
        ctx.fillRect(-w / 2 - 4, -30, w + 8, 7); ctx.strokeRect(-w / 2 - 4, -30, w + 8, 7);
        ctx.fillRect(-w / 2 - 4, -16, w + 8, 7); ctx.strokeRect(-w / 2 - 4, -16, w + 8, 7);
        if (type === 'gate') {
          ctx.beginPath(); ctx.moveTo(-w / 2 + 6, -48); ctx.lineTo(w / 2 - 6, -12); ctx.moveTo(w / 2 - 6, -48); ctx.lineTo(-w / 2 + 6, -12); ctx.stroke();
        }
      }
      ctx.beginPath(); ctx.ellipse(0, 2, w * 0.56, 11, 0, 0, TAU); ctx.stroke();
    } else if (type === 'cooking_spit') {
      ctx.beginPath(); ctx.ellipse(0, 1, 31, 9, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-34, -66); ctx.moveTo(34, 0); ctx.lineTo(34, -66); ctx.moveTo(-43, -63); ctx.lineTo(43, -63); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-19, -45); ctx.bezierCurveTo(-20, -25, 20, -25, 19, -45); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -45, 19, 5.2, 0, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-15, -63); ctx.lineTo(-15, -47); ctx.moveTo(15, -63); ctx.lineTo(15, -47); ctx.stroke();
    } else if (type === 'snowman') {
      ctx.beginPath(); ctx.arc(0, -23, 26, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -56, 19.5, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -82, 15, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-19, -55); ctx.lineTo(-39, -67); ctx.moveTo(19, -55); ctx.lineTo(39, -66); ctx.stroke();
      ctx.fillRect(-10, -119, 20, 23); ctx.strokeRect(-10, -119, 20, 23);
      ctx.beginPath(); ctx.ellipse(0, -97, 16, 4.6, 0, 0, TAU); ctx.fill(); ctx.stroke();
    } else if (type === 'pine_banner') {
      ctx.beginPath(); ctx.ellipse(0, 2, 16, 5.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -132); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, -117); ctx.lineTo(68, -114); ctx.lineTo(68, -72); ctx.lineTo(6, -74); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -134, 5, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(36, -106); ctx.lineTo(48, -86); ctx.lineTo(24, -86); ctx.closePath(); ctx.stroke();
    } else if (type === 'golden_statue') {
      ctx.beginPath(); ctx.ellipse(0, 3, 34, 9, 0, 0, TAU); ctx.stroke();
      ghostPoly([[-27, 2], [-23, -30], [23, -30], [27, 2]]);
      ctx.strokeRect(-28, -35, 56, 7);
      ctx.beginPath(); ctx.arc(0.5, -74, 10.5, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-11, -64); ctx.quadraticCurveTo(-16, -52, -9, -38); ctx.lineTo(9, -38); ctx.quadraticCurveTo(16, -52, 11, -64); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(11, -60); ctx.lineTo(21, -77); ctx.lineTo(0, -145); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(21, -108); ctx.lineTo(36, -98); ctx.lineTo(24, -86); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0.5, -95, 5.5, 0, TAU); ctx.stroke();
    } else if (type === 'tree') {
      ctx.beginPath(); ctx.ellipse(0, 2, 28, 9, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ghostPoly([[-44, -22], [0, -75], [44, -22]]);
      ghostPoly([[-35, -62], [0, -112], [35, -62]]);
      ghostPoly([[-26, -99], [0, -150], [26, -99]]);
      ctx.beginPath(); ctx.moveTo(-7, 2); ctx.lineTo(-5, -30); ctx.lineTo(5, -30); ctx.lineTo(7, 2); ctx.stroke();
    } else if (type === 'rock') {
      ghostPoly([[-36, 1], [-41, -22], [-26, -49], [-5, -62], [18, -55], [35, -38], [39, -12], [27, 2]]);
      ctx.beginPath(); ctx.moveTo(-6, -58); ctx.lineTo(-9, -39); ctx.lineTo(12, -25); ctx.moveTo(-9, -39); ctx.lineTo(-26, -32); ctx.stroke();
    } else if (type === 'mitts' || type === 'campfire') {
      ctx.beginPath(); ctx.ellipse(0, 2, type === 'campfire' ? 38 : 26, 10, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -24, 18, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -53, 15, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -82, 10, 0, TAU); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(0, 0, 36, 26, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.moveTo(0, -13); ctx.lineTo(0, 13); ctx.stroke();
    }

    // Footprint ring beneath every ghost.
    if (type !== 'mitts' && type !== 'campfire' && type !== 'snowman' && type !== 'pine_banner' && type !== 'golden_statue' && type !== 'tree' && type !== 'rock' && type !== 'brazier' && type !== 'cooking_spit' && type !== 'cabin') {
      ctx.beginPath(); ctx.ellipse(0, 3, Math.max(36, clamp(num(firstNum(pl.width, pl.length), 90) / 2, 36, 130)), 12, 0, 0, TAU); ctx.fillStyle = soft + '0.08)'; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /* Lighting                                                            */
  /* ------------------------------------------------------------------ */

  function collectLights(drawables, player, t) {
    const lights = [];
    for (let i = 0; i < drawables.length; i++) {
      const d = drawables[i], e = d.e;
      const x = ex(e), y = ey(e), seed = seedOf(e, x, y);
      if (d.kind === 'campfire') {
        const level = fireLevelOf(e, null);
        const size = 1 + (level - 1) * 0.085;
        const flicker = 1 + Math.sin(t * 6.9 + seed * 0.02) * 0.045 + Math.sin(t * 11.3 + seed * 0.03) * 0.025;
        lights.push({
          x: x, y: y - 17 * size, radius: (252 + (level - 1) * 27) * flicker,
          strength: 1, kind: 'campfire', level: level,
          glow: [255, 146, 58], glowStrength: 0.13 + level * 0.008
        });
      } else if (d.subtype === 'brazier' && isLit(e)) {
        const s = clamp(num(firstNum(e.scale, e.size, 1), 1), 0.55, 2.1);
        const flicker = 1 + Math.sin(t * 9.7 + seed * 0.02) * 0.055 + Math.sin(t * 14.3 + seed) * 0.025;
        lights.push({
          x: x, y: y - 56 * s, radius: (150 + num(firstNum(e.lightRadius, 0), 0)) * flicker,
          strength: 0.97, kind: 'brazier', glow: [255, 140, 56], glowStrength: 0.115
        });
      } else if (d.subtype === 'cabin' && isLit(e)) {
        const s = clamp(num(firstNum(e.scale, e.size, 1), 1), 0.6, 2);
        const flicker = 1 + Math.sin(t * 3.3 + seed * 0.02) * 0.018;
        lights.push({
          x: x, y: y - 46 * s, radius: (190 + num(firstNum(e.lightRadius, 0), 0)) * flicker,
          strength: 0.9, kind: 'cabin', glow: [255, 176, 88], glowStrength: 0.07
        });
      }
    }
    if (hasCoords(player)) {
      const x = ex(player), y = ey(player);
      const f = facingOf(player, undefined) || 1;
      lights.push({
        x: x - f * 20, y: y - 16, radius: 118 + Math.sin(t * 5.3) * 2.5,
        strength: 0.86, kind: 'player', glow: [255, 198, 112], glowStrength: 0.05
      });
    }
    return lights;
  }

  function drawLighting(renderer, ctx, atmo, lights, viewX, viewY, w, h, t, game) {
    const lc = renderer.lightCtx, lcan = renderer.lightCanvas;
    if (!lc || !lcan) return;
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.globalAlpha = 1;
    lc.globalCompositeOperation = 'source-over';
    lc.filter = 'none';
    lc.shadowBlur = 0;
    lc.clearRect(0, 0, w, h);

    // Base atmosphere wash.
    if (atmo.alpha > 0.003) {
      lc.fillStyle = rgba(atmo.color, atmo.alpha);
      lc.fillRect(0, 0, w, h);
    }
    if (atmo.topAlpha > 0.003) {
      const tg = lc.createLinearGradient(0, 0, 0, h);
      tg.addColorStop(0, rgba(atmo.topColor, atmo.topAlpha));
      tg.addColorStop(0.46, rgba(atmo.topColor, atmo.topAlpha * 0.36));
      tg.addColorStop(1, rgba(atmo.topColor, 0));
      lc.fillStyle = tg;
      lc.fillRect(0, 0, w, h);
    }
    // Subtle violets for dusk/dawn corners.
    if (atmo.name === 'dusk' || atmo.name === 'dawn') {
      const cg = lc.createRadialGradient(w * 0.5, h * 0.52, Math.min(w, h) * 0.25, w * 0.5, h * 0.52, Math.hypot(w, h) * 0.64);
      cg.addColorStop(0, 'rgba(65,32,88,0)');
      cg.addColorStop(1, atmo.name === 'dusk' ? 'rgba(48,24,80,0.2)' : 'rgba(78,44,86,0.13)');
      lc.fillStyle = cg;
      lc.fillRect(0, 0, w, h);
    }
    // Blood Moon: richer crimson wash on top.
    if (atmo.blood > 0.01) {
      const bg = lc.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.2, w * 0.5, h * 0.46, Math.hypot(w, h) * 0.65);
      bg.addColorStop(0, 'rgba(156,12,26,' + (0.03 * atmo.blood).toFixed(3) + ')');
      bg.addColorStop(0.6, 'rgba(116,6,20,' + (0.11 * atmo.blood).toFixed(3) + ')');
      bg.addColorStop(1, 'rgba(38,0,8,' + (0.24 * atmo.blood).toFixed(3) + ')');
      lc.fillStyle = bg;
      lc.fillRect(0, 0, w, h);
    }

    // Punch smooth holes for each warm light source.
    lc.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < lights.length; i++) {
      const L = lights[i];
      const sx = L.x - viewX, sy = L.y - viewY, r = L.radius;
      if (sx + r < -20 || sx - r > w + 20 || sy + r < -20 || sy - r > h + 20) continue;
      const s = clamp(L.strength, 0, 1);
      const g = lc.createRadialGradient(sx, sy, 0, sx, sy, r);
      g.addColorStop(0, 'rgba(0,0,0,' + (0.98 * s).toFixed(3) + ')');
      g.addColorStop(0.3, 'rgba(0,0,0,' + (0.82 * s).toFixed(3) + ')');
      g.addColorStop(0.58, 'rgba(0,0,0,' + (0.44 * s).toFixed(3) + ')');
      g.addColorStop(0.82, 'rgba(0,0,0,' + (0.14 * s).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lc.fillStyle = g;
      lc.beginPath();
      lc.arc(sx, sy, r, 0, TAU);
      lc.fill();
    }
    lc.globalCompositeOperation = 'source-over';

    // Composite the dark/tinted atmosphere onto the scene.
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'none';
    ctx.drawImage(lcan, 0, 0, w, h);

    // Blood Moon crimson tint & edge vignette over the whole scene.
    if (atmo.blood > 0.01) {
      const b = atmo.blood;
      ctx.fillStyle = 'rgba(143,10,26,' + (0.075 * b).toFixed(3) + ')';
      ctx.fillRect(0, 0, w, h);
      const vg = ctx.createRadialGradient(w * 0.5, h * 0.48, Math.min(w, h) * 0.28, w * 0.5, h * 0.48, Math.hypot(w, h) * 0.64);
      vg.addColorStop(0, 'rgba(28,0,7,0)');
      vg.addColorStop(0.7, 'rgba(45,2,12,' + (0.22 * b).toFixed(3) + ')');
      vg.addColorStop(1, 'rgba(16,0,4,' + (0.5 * b).toFixed(3) + ')');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
    }

    // Additive warm bloom so fires still glow through the night overlay.
    const dark = clamp(atmo.darkness, 0, 1.1);
    if (dark > 0.08) {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < lights.length; i++) {
        const L = lights[i];
        const sx = L.x - viewX, sy = L.y - viewY;
        const r = L.radius * (L.kind === 'cabin' ? 0.58 : 0.66);
        if (sx + r < 0 || sx - r > w || sy + r < 0 || sy - r > h) continue;
        const pulse = L.kind === 'cabin' ? 1 : (0.92 + 0.08 * Math.sin(t * 7.3 + sx * 0.01));
        const a = clamp((L.glowStrength || 0.08) * dark * pulse, 0, 0.35);
        const g = ctx.createRadialGradient(sx, sy, 1, sx, sy, r);
        g.addColorStop(0, rgba(L.glow, a));
        g.addColorStop(0.38, rgba(L.glow, a * 0.52));
        g.addColorStop(0.72, rgba(L.glow, a * 0.14));
        g.addColorStop(1, rgba(L.glow, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /* Screen-space snow, frost, minimap                                   */
  /* ------------------------------------------------------------------ */

  function updateAndDrawSnow(renderer, ctx, w, h, step, t, atmo) {
    const particles = renderer.snowParticles;
    if (!particles || !particles.length) return;
    const speedScale = clamp(atmo.snowSpeed || 1, 0.8, 2.4);
    const blood = atmo.blood > 0.35;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.y += p.speed * speedScale * step;
      p.x += (p.drift + Math.sin(t * p.swayFreq + p.phase) * p.sway) * (0.75 + speedScale * 0.25) * step;
      if (p.y > h + 7) { p.y = -7 - Math.random() * 18; p.x = Math.random() * w; }
      if (p.x < -9) p.x += w + 18;
      else if (p.x > w + 9) p.x -= w + 18;
      const alpha = p.alpha * (0.86 + 0.14 * Math.sin(t * 1.7 + p.phase));
      const near = p.layer > 0.68;
      // Soft halo on the nearest, largest flakes.
      if (near) {
        ctx.fillStyle = blood ? 'rgba(255,205,216,' + (alpha * 0.16).toFixed(3) + ')' : 'rgba(232,245,255,' + (alpha * 0.2).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.1, 0, TAU);
        ctx.fill();
      }
      const col = blood ? 'rgba(255,224,232,' : (near ? 'rgba(255,255,255,' : 'rgba(222,239,255,');
      ctx.fillStyle = col + alpha.toFixed(3) + ')';
      if (speedScale > 1.3 && p.layer > 0.55) {
        // Faster winter night wind stretches larger flakes into tiny streaks.
        const stretch = 1 + (speedScale - 1) * 0.72;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r * 0.82, p.r * stretch, -0.12, 0, TAU);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawFrostBranch(c, x, y, angle, len, depth, seed, thick) {
    const x2 = x + Math.cos(angle) * len;
    const y2 = y + Math.sin(angle) * len;
    const mx = (x + x2) / 2 + Math.cos(angle + PI / 2) * (sr(seed, 3) - 0.5) * len * 0.18;
    const my = (y + y2) / 2 + Math.sin(angle + PI / 2) * (sr(seed, 3) - 0.5) * len * 0.18;
    c.strokeStyle = 'rgba(232,248,255,' + (0.26 + depth * 0.075).toFixed(3) + ')';
    c.lineWidth = Math.max(0.7, thick);
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(mx, my, x2, y2);
    c.stroke();
    if (depth <= 0) return;
    const fracs = [0.32, 0.55, 0.76];
    for (let i = 0; i < fracs.length; i++) {
      const f = fracs[i];
      const px = lerp(x, x2, f), py = lerp(y, y2, f);
      const side = ((i + seed) % 2 === 0) ? 1 : -1;
      const ba = angle + side * (0.72 + sr(seed, i + 11) * 0.32);
      const bl = len * (0.3 + sr(seed, i + 21) * 0.13) * (1 - f * 0.25);
      const bx2 = px + Math.cos(ba) * bl, by2 = py + Math.sin(ba) * bl;
      c.strokeStyle = 'rgba(238,251,255,' + (0.2 + depth * 0.06).toFixed(3) + ')';
      c.lineWidth = Math.max(0.65, thick * 0.66);
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(bx2, by2);
      c.stroke();
      if (depth > 1) {
        const sa = ba + (side > 0 ? 0.7 : -0.7);
        c.lineWidth = Math.max(0.55, thick * 0.45);
        c.beginPath();
        c.moveTo(lerp(px, bx2, 0.5), lerp(py, by2, 0.5));
        c.lineTo(lerp(px, bx2, 0.5) + Math.cos(sa) * bl * 0.34, lerp(py, by2, 0.5) + Math.sin(sa) * bl * 0.34);
        c.stroke();
      }
    }
  }

  function ensureFrostCanvas(renderer) {
    const w = Math.round(renderer.width), h = Math.round(renderer.height);
    if (renderer.frostCanvas && renderer.frostW === w && renderer.frostH === h) return renderer.frostCanvas;
    const doc = (renderer.canvas && renderer.canvas.ownerDocument) || document;
    const oc = doc.createElement('canvas');
    oc.width = w; oc.height = h;
    const c = oc.getContext('2d');
    const minDim = Math.min(w, h);

    // Cold bluish-white radial vignette.
    const rg = c.createRadialGradient(w / 2, h / 2, minDim * 0.3, w / 2, h / 2, Math.hypot(w / 2, h / 2) * 1.02);
    rg.addColorStop(0, 'rgba(196,226,249,0)');
    rg.addColorStop(0.55, 'rgba(182,217,244,0.04)');
    rg.addColorStop(0.78, 'rgba(186,222,248,0.25)');
    rg.addColorStop(0.92, 'rgba(218,240,255,0.58)');
    rg.addColorStop(1, 'rgba(240,251,255,0.86)');
    c.fillStyle = rg;
    c.fillRect(0, 0, w, h);

    // Extra icy gradient hugging each edge.
    const edge = Math.max(70, minDim * 0.11);
    let eg = c.createLinearGradient(0, 0, 0, edge);
    eg.addColorStop(0, 'rgba(232,248,255,0.72)'); eg.addColorStop(0.45, 'rgba(208,235,253,0.3)'); eg.addColorStop(1, 'rgba(200,230,250,0)');
    c.fillStyle = eg; c.fillRect(0, 0, w, edge);
    eg = c.createLinearGradient(0, h, 0, h - edge);
    eg.addColorStop(0, 'rgba(232,248,255,0.72)'); eg.addColorStop(0.45, 'rgba(208,235,253,0.3)'); eg.addColorStop(1, 'rgba(200,230,250,0)');
    c.fillStyle = eg; c.fillRect(0, h - edge, w, edge);
    eg = c.createLinearGradient(0, 0, edge, 0);
    eg.addColorStop(0, 'rgba(232,248,255,0.74)'); eg.addColorStop(0.45, 'rgba(208,235,253,0.3)'); eg.addColorStop(1, 'rgba(200,230,250,0)');
    c.fillStyle = eg; c.fillRect(0, 0, edge, h);
    eg = c.createLinearGradient(w, 0, w - edge, 0);
    eg.addColorStop(0, 'rgba(232,248,255,0.74)'); eg.addColorStop(0.45, 'rgba(208,235,253,0.3)'); eg.addColorStop(1, 'rgba(200,230,250,0)');
    c.fillStyle = eg; c.fillRect(w - edge, 0, edge, h);

    // Feathery frost ferns growing inward from the corners and edge midpoints.
    c.save();
    const corners = [
      { x: 0, y: 0, a0: 0.12, a1: PI / 2 - 0.12, n: 6, len: 150 },
      { x: w, y: 0, a0: PI / 2 + 0.12, a1: PI - 0.12, n: 6, len: 150 },
      { x: w, y: h, a0: PI + 0.12, a1: PI * 1.5 - 0.12, n: 6, len: 150 },
      { x: 0, y: h, a0: PI * 1.5 + 0.12, a1: TAU - 0.12, n: 6, len: 150 }
    ];
    for (let ci = 0; ci < corners.length; ci++) {
      const co = corners[ci];
      for (let i = 0; i < co.n; i++) {
        const k = co.n === 1 ? 0.5 : i / (co.n - 1);
        const a = lerp(co.a0, co.a1, k) + (sr(900 + ci, i) - 0.5) * 0.16;
        const len = co.len * (0.46 + sr(910 + ci, i) * 0.56) * (minDim / 800 + 0.24);
        drawFrostBranch(c, co.x, co.y, a, Math.min(len, 250), 2, 100 + ci * 11 + i * 7, 2.6);
      }
    }
    // Edge crystals at midpoints and along the sides.
    const edges = [
      { x: w * 0.3, y: 0, a: PI / 2 + 0.1 }, { x: w * 0.62, y: 0, a: PI / 2 - 0.12 },
      { x: w * 0.18, y: h, a: -PI / 2 - 0.1 }, { x: w * 0.55, y: h, a: -PI / 2 + 0.1 }, { x: w * 0.84, y: h, a: -PI / 2 - 0.14 },
      { x: 0, y: h * 0.32, a: 0.08 }, { x: 0, y: h * 0.7, a: -0.1 },
      { x: w, y: h * 0.36, a: PI - 0.1 }, { x: w, y: h * 0.72, a: PI + 0.08 }
    ];
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const len = 62 + sr(950, i) * 54;
      drawFrostBranch(c, e.x, e.y, e.a, len, 2, 300 + i * 9, 2.1);
    }
    // Tiny crystalline barbs along the frozen border.
    for (let i = 0; i < 90; i++) {
      const side = i % 4;
      const tpos = sr(970, i);
      const depthIn = 4 + sr(971, i) * 34;
      let x, y, a;
      if (side === 0) { x = tpos * w; y = depthIn * 0.4; a = PI / 2 + (sr(972, i) - 0.5) * 0.8; }
      else if (side === 1) { x = w - depthIn * 0.55; y = tpos * h; a = PI + (sr(972, i) - 0.5) * 0.8; }
      else if (side === 2) { x = tpos * w; y = h - depthIn * 0.4; a = -PI / 2 + (sr(972, i) - 0.5) * 0.8; }
      else { x = depthIn * 0.55; y = tpos * h; a = (sr(972, i) - 0.5) * 0.8; }
      const len = 5 + sr(973, i) * 17;
      c.strokeStyle = 'rgba(240,251,255,' + (0.22 + sr(974, i) * 0.38).toFixed(3) + ')';
      c.lineWidth = 1 + sr(975, i) * 1.3;
      c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); c.stroke();
    }
    // Ice sparkles in the frost zone.
    c.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 80; i++) {
      const side = i % 4;
      const tpos = sr(990, i);
      const depthIn = 6 + sr(991, i) * 52;
      let x, y;
      if (side === 0) { x = tpos * w; y = depthIn; }
      else if (side === 1) { x = w - depthIn; y = tpos * h; }
      else if (side === 2) { x = tpos * w; y = h - depthIn; }
      else { x = depthIn; y = tpos * h; }
      c.globalAlpha = 0.25 + sr(992, i) * 0.5;
      c.beginPath(); c.arc(x, y, 0.7 + sr(993, i) * 1.5, 0, TAU); c.fill();
    }
    c.restore();
    renderer.frostCanvas = oc;
    renderer.frostW = w;
    renderer.frostH = h;
    return oc;
  }

  function getWarmth(game, player) {
    let w = firstNum(player && player.warmth, player && player.warmthValue, player && player.temperature, player && player.bodyTemp,
      game.warmth, game.playerWarmth, game.warmthLevel, game.stats && game.stats.warmth, game.stats && game.stats.warmthValue,
      game.hud && game.hud.warmth);
    if (w === undefined) return undefined;
    const C = DVW.CONFIG || {};
    const max = firstNum(C.WARMTH_MAX, C.warmthMax, C.MAX_WARMTH, game.maxWarmth, player && player.maxWarmth);
    if (max !== undefined && max > 0 && max <= 1.5) return w * 100 / max;
    return w;
  }

  function drawFrost(renderer, ctx, w, h, game, player, t) {
    const warmth = getWarmth(game, player);
    if (warmth === undefined || warmth >= 35) return;
    let intensity = clamp((35 - warmth) / 35, 0, 1);
    intensity = Math.pow(intensity, 0.72);
    const fc = ensureFrostCanvas(renderer);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = clamp(intensity * 0.96, 0, 1);
    ctx.drawImage(fc, 0, 0, w, h);
    // Subtle cold breath pulse on very low warmth.
    if (intensity > 0.55) {
      ctx.globalAlpha = (intensity - 0.55) * 0.36 * (0.65 + 0.35 * Math.sin(t * 1.8));
      const rg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.34, w / 2, h / 2, Math.hypot(w / 2, h / 2));
      rg.addColorStop(0, 'rgba(190,225,250,0)');
      rg.addColorStop(0.8, 'rgba(190,225,250,0.24)');
      rg.addColorStop(1, 'rgba(225,245,255,0.84)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  function drawMinimap(ctx, w, h, game, drawables, worldW, worldH, campfire, pond, px, py, t, atmo) {
    const S = 150, margin = 16, top = 92;
    const x = Math.round(Math.max(8, w - S - margin));
    const y = Math.round(top);
    const blood = atmo.blood > 0.35;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // Panel body and drop shadow.
    ctx.save();
    ctx.shadowColor = 'rgba(3,12,24,0.55)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 5;
    pathRoundRect(ctx, x, y, S, S, 22);
    ctx.fillStyle = 'rgba(8,21,36,0.94)';
    ctx.fill();
    ctx.restore();
    // Metallic blue bezel gradient.
    const bezel = ctx.createLinearGradient(x, y, x + S, y + S);
    if (blood) { bezel.addColorStop(0, '#ff7e88'); bezel.addColorStop(0.5, '#b73142'); bezel.addColorStop(1, '#ff596b'); }
    else { bezel.addColorStop(0, '#d6edf9'); bezel.addColorStop(0.5, '#6e9bb8'); bezel.addColorStop(1, '#b5d9ee'); }
    pathRoundRect(ctx, x + 1.2, y + 1.2, S - 2.4, S - 2.4, 21);
    ctx.strokeStyle = bezel;
    ctx.lineWidth = 2;
    ctx.stroke();
    pathRoundRect(ctx, x + 4.4, y + 4.4, S - 8.8, S - 8.8, 18);
    ctx.strokeStyle = 'rgba(4,14,26,0.72)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Clipped map viewport.
    const clipX = x + 6.5, clipY = y + 6.5, clipW = S - 13, clipH = S - 13, clipR = 16.5;
    ctx.save();
    pathRoundRect(ctx, clipX, clipY, clipW, clipH, clipR);
    ctx.clip();
    const off = ctx.createLinearGradient(clipX, clipY, clipX + clipW, clipY + clipH);
    off.addColorStop(0, '#17364f'); off.addColorStop(1, '#091b2e');
    ctx.fillStyle = off;
    ctx.fillRect(clipX, clipY, clipW, clipH);

    // Fit the whole world inside the little screen, preserving aspect ratio.
    const pad = 4.5;
    const usableW = clipW - pad * 2, usableH = clipH - pad * 2;
    const sc = Math.min(usableW / worldW, usableH / worldH);
    const mw = worldW * sc, mh = worldH * sc;
    const ox = clipX + (clipW - mw) / 2, oy = clipY + (clipH - mh) / 2;
    function mapX(wx) { return ox + wx * sc; }
    function mapY(wy) { return oy + wy * sc; }

    pathRoundRect(ctx, ox, oy, mw, mh, Math.min(9, mw * 0.1));
    const mg = ctx.createLinearGradient(ox, oy, ox + mw, oy + mh);
    if (blood) { mg.addColorStop(0, '#d7d5e2'); mg.addColorStop(0.5, '#aab7c9'); mg.addColorStop(1, '#7f8ca4'); }
    else { mg.addColorStop(0, '#eff8fd'); mg.addColorStop(0.55, '#cfe4f2'); mg.addColorStop(1, '#9fc5de'); }
    ctx.fillStyle = mg;
    ctx.fill();

    // Map interior: soft drifts, grid, pond, world border.
    ctx.save();
    pathRoundRect(ctx, ox, oy, mw, mh, Math.min(9, mw * 0.1));
    ctx.clip();
    for (let i = 0; i < 9; i++) {
      const dx = ox + (0.12 + sr(700, i) * 0.76) * mw, dy = oy + (0.1 + sr(701, i) * 0.8) * mh;
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.22)' : 'rgba(117,153,184,0.13)';
      ctx.beginPath(); ctx.ellipse(dx, dy, mw * (0.08 + sr(702, i) * 0.08), mh * (0.025 + sr(703, i) * 0.02), sr(704, i) * 2, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(46,86,119,0.14)';
    ctx.lineWidth = 0.7;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(ox + mw * i / 4, oy); ctx.lineTo(ox + mw * i / 4, oy + mh); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ox, oy + mh * i / 4); ctx.lineTo(ox + mw, oy + mh * i / 4); ctx.stroke();
    }
    if (pond) {
      const prx = Math.max(3.5, pond.rx * sc), pry = Math.max(2.4, pond.ry * sc);
      ctx.fillStyle = blood ? '#78b6d4' : '#7bcfee';
      ctx.strokeStyle = 'rgba(247,253,255,0.92)';
      ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.ellipse(mapX(pond.x), mapY(pond.y), clamp(prx, 2, 45), clamp(pry, 2, 45), 0, 0, TAU); ctx.fill(); ctx.stroke();
      const hole = resolveHole(pond, game);
      ctx.fillStyle = '#0a2d50';
      ctx.beginPath(); ctx.ellipse(mapX(hole.x), mapY(hole.y), 1.6, 1.2, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
    pathRoundRect(ctx, ox, oy, mw, mh, Math.min(9, mw * 0.1));
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    pathRoundRect(ctx, ox - 1, oy - 1, mw + 2, mh + 2, Math.min(10, mw * 0.1 + 1));
    ctx.strokeStyle = 'rgba(10,34,56,0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Faint connection trail between campfire and pond.
    if (campfire && pond) {
      ctx.strokeStyle = 'rgba(95,107,120,0.3)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2.2, 2.8]);
      ctx.beginPath(); ctx.moveTo(mapX(ex(campfire)), mapY(ey(campfire))); ctx.lineTo(mapX(pond.x + pond.rx * 0.2), mapY(pond.y + pond.ry * 0.12)); ctx.stroke();
      ctx.setLineDash([]);
    }

    // Buildings & decorations as warm little squares.
    for (let i = 0; i < drawables.length; i++) {
      const d = drawables[i];
      if (d.kind !== 'building' && d.kind !== 'decoration') continue;
      const mx = mapX(ex(d.e)), my = mapY(ey(d.e));
      if (mx < ox || mx > ox + mw || my < oy || my > oy + mh) continue;
      const big = d.subtype === 'cabin' || d.subtype === 'watchtower';
      const isDeco = d.kind === 'decoration';
      const bw = big ? 5 : 3.4, bh = big ? 4.2 : 3.2;
      ctx.fillStyle = isDeco ? 'rgba(104,214,190,0.95)' : (d.subtype === 'watchtower' ? '#ffd078' : '#dba45d');
      ctx.strokeStyle = 'rgba(24,36,48,0.85)';
      ctx.lineWidth = 0.9;
      pathRoundRect(ctx, mx - bw / 2, my - bh / 2, bw, bh, 1);
      ctx.fill(); ctx.stroke();
    }

    // Mitts markers (icy cyan).
    for (let i = 0; i < drawables.length; i++) {
      const d = drawables[i];
      if (d.kind !== 'mitts') continue;
      const mx = mapX(ex(d.e)), my = mapY(ey(d.e));
      if (mx < ox || mx > ox + mw || my < oy || my > oy + mh) continue;
      ctx.fillStyle = isMittsFrozen(d.e) ? '#82e9ff' : '#54f0dd';
      ctx.strokeStyle = 'rgba(6,42,65,0.9)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(mx, my, 2.7, 0, TAU); ctx.fill(); ctx.stroke();
      if (isMittsFrozen(d.e)) {
        ctx.strokeStyle = 'rgba(196,248,255,0.75)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.arc(mx, my, 4.4, 0, TAU); ctx.stroke();
      }
    }

    // Hostile enemies: red dots, bosses larger and pulsing.
    for (let i = 0; i < drawables.length; i++) {
      const d = drawables[i];
      if (d.kind !== 'enemy') continue;
      const mx = mapX(ex(d.e)), my = mapY(ey(d.e));
      if (mx < ox || mx > ox + mw || my < oy || my > oy + mh) continue;
      const alpha = /alpha|boss/.test(rawOf(d.e)) || d.e.boss === true || d.e.isBoss === true;
      if (alpha) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);
        ctx.strokeStyle = 'rgba(255,68,84,' + (0.35 + pulse * 0.45).toFixed(3) + ')';
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(mx, my, 5 + pulse * 2.8, 0, TAU); ctx.stroke();
        ctx.fillStyle = '#ff2f45';
        ctx.beginPath(); ctx.arc(mx, my, 4.1, 0, TAU); ctx.fill();
        ctx.fillStyle = '#ffd5cc';
        ctx.beginPath(); ctx.arc(mx - 1.1, my - 1.2, 1, 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = '#ff4a58';
        ctx.strokeStyle = 'rgba(46,8,16,0.9)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.arc(mx, my, 2.5, 0, TAU); ctx.fill(); ctx.stroke();
      }
    }

    // Campfire marker with warm glow.
    if (campfire) {
      const mx = mapX(ex(campfire)), my = mapY(ey(campfire));
      const cg = ctx.createRadialGradient(mx, my, 0.5, mx, my, 7.5);
      cg.addColorStop(0, 'rgba(255,179,76,0.72)'); cg.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(mx, my, 7.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ff9a3c'; ctx.strokeStyle = 'rgba(70,30,8,0.9)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(mx, my, 3.3, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff1ad'; ctx.beginPath(); ctx.arc(mx, my, 1.35, 0, TAU); ctx.fill();
    }

    // Player marker: pulsing halo, bright dot and a tiny facing pointer.
    if (Number.isFinite(px) && Number.isFinite(py)) {
      const ppx = mapX(px), ppy = mapY(py);
      const pulse = (Math.sin(t * 3.4) + 1) / 2;
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.66 - pulse * 0.36).toFixed(3) + ')';
      ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.arc(ppx, ppy, 4.4 + pulse * 3.4, 0, TAU); ctx.stroke();
      const facing = facingOf(game.player, undefined) || 1;
      ctx.fillStyle = 'rgba(57,224,210,0.95)';
      ctx.strokeStyle = 'rgba(8,32,46,0.9)'; ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(ppx + facing * 7.5, ppy); ctx.lineTo(ppx + facing * 3.2, ppy - 2.9); ctx.lineTo(ppx + facing * 3.2, ppy + 2.9); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#17415a'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(ppx, ppy, 3.5, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#39e0d2'; ctx.beginPath(); ctx.arc(ppx, ppy, 1.55, 0, TAU); ctx.fill();
    }

    // Glass sheen across the face.
    const sheen = ctx.createLinearGradient(clipX, clipY, clipX + clipW * 0.75, clipY + clipH * 0.72);
    sheen.addColorStop(0, 'rgba(255,255,255,0.2)'); sheen.addColorStop(0.32, 'rgba(255,255,255,0.04)'); sheen.addColorStop(0.55, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(clipX, clipY, clipW, clipH);
    ctx.restore();

    // Compass badge in the top-right corner (inside the rounded bezel).
    const nx = x + S - 19.5, ny = y + 19.5;
    ctx.fillStyle = 'rgba(6,19,33,0.92)';
    ctx.strokeStyle = blood ? 'rgba(255,132,144,0.8)' : 'rgba(196,229,247,0.7)';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(nx, ny, 9.2, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff7b78';
    ctx.beginPath(); ctx.moveTo(nx, ny - 7.5); ctx.lineTo(nx + 2.3, ny - 2); ctx.lineTo(nx - 2.3, ny - 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ecf7ff';
    ctx.font = '800 8px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', nx, ny + 3.8);
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /* Public API                                                          */
  /* ------------------------------------------------------------------ */

  const Renderer = {
    create: create,
    resize: resize,
    render: render
  };

  DVW.Renderer = Renderer;
})();
