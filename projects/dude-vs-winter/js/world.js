/* Dude vs Winter - world generation, building placement, collision, warmth & resources */
(function () {
  'use strict';

  window.DVW = window.DVW || {};

  const WORLD_WIDTH = 2400;
  const WORLD_HEIGHT = 2400;
  const WORLD_CENTER = 1200;

  const DRIFT_TARGET = 60;
  const TREE_TARGET = 85;
  const ROCK_TARGET = 45;

  const TREE_CLEARING = 220;
  const ROCK_CLEARING = 240;
  const TREE_SPACING = 75;
  const ROCK_SPACING = 75;
  const RESOURCE_RESPAWN_TIME = 120;

  const FALLBACK_DEFS = {
    campfire: {
      id: 'campfire', name: 'Campfire', width: 44, height: 44,
      hp: 120, maxHp: 120, passableByPlayer: false,
      warmthRate: 6, warmthRadius: 150, lightRadius: 220
    },
    brazier: {
      id: 'brazier', name: 'Brazier', width: 32, height: 32,
      hp: 80, maxHp: 80, passableByPlayer: false,
      warmthRate: 4.5, warmthRadius: 140, lightRadius: 180,
      fuel: 100, maxFuel: 100
    },
    cabin: {
      id: 'cabin', name: 'Cabin', width: 144, height: 120,
      hp: 400, maxHp: 400, passableByPlayer: true,
      warmthRate: 0.9, warmthRadius: 200, lightRadius: 160
    },
    wall: {
      id: 'wall', name: 'Wall', width: 48, height: 48,
      hp: 150, maxHp: 150, passableByPlayer: false
    },
    door: {
      id: 'door', name: 'Door', width: 48, height: 48,
      hp: 100, maxHp: 100, passableByPlayer: true
    },
    floor: {
      id: 'floor', name: 'Floor', width: 48, height: 48,
      hp: 80, maxHp: 80, passableByPlayer: true
    },
    bed: {
      id: 'bed', name: 'Bed', width: 56, height: 40,
      hp: 80, maxHp: 80, passableByPlayer: true
    },
    chest: {
      id: 'chest', name: 'Chest', width: 40, height: 34,
      hp: 90, maxHp: 90, passableByPlayer: false
    },
    workbench: {
      id: 'workbench', name: 'Workbench', width: 56, height: 36,
      hp: 120, maxHp: 120, passableByPlayer: false
    },
    fence: {
      id: 'fence', name: 'Fence', width: 48, height: 12,
      hp: 60, maxHp: 60, passableByPlayer: false
    }
  };

  /* ------------------------------------------------------------------ */
  /* Small utilities                                                     */
  /* ------------------------------------------------------------------ */

  function cfg() {
    return (window.DVW && window.DVW.CONFIG) || {};
  }

  function pickNum() {
    for (let i = 0; i < arguments.length; i++) {
      const v = arguments[i];
      if (typeof v === 'number' && isFinite(v)) return v;
    }
    return undefined;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function makeRng(seed) {
    let h;
    if (typeof seed === 'number' && isFinite(seed)) {
      h = seed >>> 0;
    } else {
      const str = String(seed);
      h = 2166136261 >>> 0;
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
    }
    let a = (h || 0x9e3779b9) >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function normRot(rotation) {
    let r = Number(rotation);
    if (!isFinite(r)) return 0;
    // Values well beyond a full turn are treated as degrees.
    if (Math.abs(r) > Math.PI * 2 + 0.01) {
      r = r * Math.PI / 180;
    }
    const twoPi = Math.PI * 2;
    r = r % twoPi;
    if (r < 0) r += twoPi;
    return r;
  }

  /* ------------------------------------------------------------------ */
  /* Geometry helpers                                                    */
  /* ------------------------------------------------------------------ */

  function obbCorners(cx, cy, hw, hh, rot) {
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const ux = c, uy = s;
    const vx = -s, vy = c;
    return [
      { x: cx + ux * hw + vx * hh, y: cy + uy * hw + vy * hh },
      { x: cx - ux * hw + vx * hh, y: cy - uy * hw + vy * hh },
      { x: cx - ux * hw - vx * hh, y: cy - uy * hw - vy * hh },
      { x: cx + ux * hw - vx * hh, y: cy + uy * hw - vy * hh }
    ];
  }

  function closestPointOnOBB(cx, cy, hw, hh, rot, px, py) {
    const dx = px - cx;
    const dy = py - cy;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const lx = dx * c + dy * s;
    const ly = -dx * s + dy * c;
    const qx = clamp(lx, -hw, hw);
    const qy = clamp(ly, -hh, hh);
    return {
      x: cx + qx * c - qy * s,
      y: cy + qx * s + qy * c,
      lx: lx, ly: ly, qx: qx, qy: qy
    };
  }

  function circleIntersectsOBB(cx, cy, r, bx, by, hw, hh, rot) {
    if (!(r > 0)) return false;
    const q = closestPointOnOBB(bx, by, hw, hh, rot, cx, cy);
    const dx = cx - q.x;
    const dy = cy - q.y;
    return dx * dx + dy * dy < r * r;
  }

  function obbOverlap(a, b) {
    const aCos = Math.cos(a.rot), aSin = Math.sin(a.rot);
    const bCos = Math.cos(b.rot), bSin = Math.sin(b.rot);
    const axes = [
      { x: aCos, y: aSin },
      { x: -aSin, y: aCos },
      { x: bCos, y: bSin },
      { x: -bSin, y: bCos }
    ];
    const ca = obbCorners(a.x, a.y, a.hw, a.hh, a.rot);
    const cb = obbCorners(b.x, b.y, b.hw, b.hh, b.rot);
    for (let i = 0; i < axes.length; i++) {
      const ax = axes[i];
      let minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
      for (let j = 0; j < 4; j++) {
        const pa = ca[j].x * ax.x + ca[j].y * ax.y;
        if (pa < minA) minA = pa;
        if (pa > maxA) maxA = pa;
        const pb = cb[j].x * ax.x + cb[j].y * ax.y;
        if (pb < minB) minB = pb;
        if (pb > maxB) maxB = pb;
      }
      if (maxA <= minB + 1e-9 || maxB <= minA + 1e-9) return false;
    }
    return true;
  }

  function pushOutCircle(entity, r, cx, cy, cr) {
    const dx = entity.x - cx;
    const dy = entity.y - cy;
    const minDist = r + cr;
    if (!(minDist > 0)) return false;
    const d2 = dx * dx + dy * dy;
    if (d2 >= minDist * minDist) return false;
    const d = Math.sqrt(d2);
    if (d < 1e-6) {
      entity.x = cx + minDist;
      return true;
    }
    const k = minDist / d;
    entity.x = cx + dx * k;
    entity.y = cy + dy * k;
    return true;
  }

  function pushOutEllipse(entity, r, pond) {
    const a = pond.rx + r;
    const b = pond.ry + r;
    if (!(a > 0) || !(b > 0)) return false;
    const dx = entity.x - pond.x;
    const dy = entity.y - pond.y;
    const nx = dx / a;
    const ny = dy / b;
    const d2 = nx * nx + ny * ny;
    if (d2 >= 1) return false;
    if (d2 < 1e-9) {
      entity.x = pond.x + a;
      return true;
    }
    const k = 1 / Math.sqrt(d2);
    entity.x = pond.x + dx * k;
    entity.y = pond.y + dy * k;
    return true;
  }

  function resolveCircleOBB(entity, r, cx, cy, hw, hh, rot) {
    const dx = entity.x - cx;
    const dy = entity.y - cy;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const lx = dx * c + dy * s;
    const ly = -dx * s + dy * c;
    const qx = clamp(lx, -hw, hw);
    const qy = clamp(ly, -hh, hh);

    let nx, ny; // local-space push

    if (lx === qx && ly === qy) {
      // Entity centre is inside the rectangle: eject along the shallowest axis.
      const penX = hw - Math.abs(lx) + r;
      const penY = hh - Math.abs(ly) + r;
      if (penX < penY) {
        nx = (lx >= 0 ? 1 : -1) * penX;
        ny = 0;
      } else {
        nx = 0;
        ny = (ly >= 0 ? 1 : -1) * penY;
      }
    } else {
      const ddx = lx - qx;
      const ddy = ly - qy;
      const dist = Math.sqrt(ddx * ddx + ddy * ddy);
      if (dist >= r) return false;
      if (dist < 1e-6) {
        const penX = hw - Math.abs(lx) + r;
        const penY = hh - Math.abs(ly) + r;
        if (penX < penY) {
          nx = (lx >= 0 ? 1 : -1) * penX;
          ny = 0;
        } else {
          nx = 0;
          ny = (ly >= 0 ? 1 : -1) * penY;
        }
      } else {
        const push = (r - dist) / dist;
        nx = ddx * push;
        ny = ddy * push;
      }
    }

    entity.x += nx * c - ny * s;
    entity.y += nx * s + ny * c;
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* World queries                                                       */
  /* ------------------------------------------------------------------ */

  function isPointInPond(world, x, y, pad) {
    if (!world || !world.pond) return false;
    const pond = world.pond;
    const rx = Number(pond.rx) || 0;
    const ry = Number(pond.ry) || 0;
    const p = typeof pad === 'number' && isFinite(pad) ? pad : 0;
    const ax = rx + p;
    const ay = ry + p;
    if (!(ax > 0) || !(ay > 0)) return false;
    const dx = (x - pond.x) / ax;
    const dy = (y - pond.y) / ay;
    return dx * dx + dy * dy <= 1;
  }

  function getBuildingDef(typeId) {
    if (typeId === undefined || typeId === null) return null;
    const C = cfg();
    const sources = [C.BUILDINGS, C.BUILDING_DEFS, C.BUILD_DEFS, C.STRUCTURES, C.STRUCTURE_DEFS];
    for (let s = 0; s < sources.length; s++) {
      const src = sources[s];
      if (!src) continue;
      if (Array.isArray(src)) {
        for (let i = 0; i < src.length; i++) {
          const item = src[i];
          if (!item) continue;
          if (item.id === typeId || item.typeId === typeId || item.type === typeId || item.key === typeId) {
            return item;
          }
        }
      } else if (typeof src === 'object') {
        if (src[typeId] !== undefined && src[typeId] !== null) {
          if (typeof src[typeId] === 'object') return src[typeId];
        }
        if (src.types && typeof src.types === 'object' && src.types[typeId]) {
          return src.types[typeId];
        }
        const keys = Object.keys(src);
        for (let i = 0; i < keys.length; i++) {
          const v = src[keys[i]];
          if (v && typeof v === 'object' &&
              (v.id === typeId || v.typeId === typeId || v.type === typeId)) {
            return v;
          }
        }
      }
    }
    return FALLBACK_DEFS[typeId] || null;
  }

  function dimsOf(def) {
    def = def || {};
    const C = cfg();
    const tile = pickNum(def.tileSize, C.TILE_SIZE, C.GRID_SIZE, 48);
    const fp = def.footprint;
    const w = pickNum(
      def.width, def.w, def.tileWidth,
      def.widthTiles !== undefined ? def.widthTiles * tile : undefined,
      def.size,
      fp && !Array.isArray(fp) ? fp.w : undefined,
      fp && !Array.isArray(fp) ? fp.width : undefined,
      Array.isArray(fp) ? fp[0] : undefined,
      48
    );
    const h = pickNum(
      def.height, def.h, def.tileHeight,
      def.heightTiles !== undefined ? def.heightTiles * tile : undefined,
      def.size,
      fp && !Array.isArray(fp) ? fp.h : undefined,
      fp && !Array.isArray(fp) ? fp.height : undefined,
      Array.isArray(fp) ? (fp[1] !== undefined ? fp[1] : fp[0]) : undefined,
      w
    );
    const width = w > 0 ? w : 48;
    const height = h > 0 ? h : width;
    return { width: width, height: height, hw: width / 2, hh: height / 2 };
  }

  function buildingShape(b) {
    const def = getBuildingDef(b.typeId || b.type) || {};
    const dims = dimsOf(def);
    return {
      x: b.x,
      y: b.y,
      hw: pickNum(b.hw, b.halfWidth, typeof b.width === 'number' ? b.width / 2 : undefined, dims.hw),
      hh: pickNum(b.hh, b.halfHeight, typeof b.height === 'number' ? b.height / 2 : undefined, dims.hh),
      rot: normRot(b.rotation)
    };
  }

  function obbIntersectsPond(cx, cy, hw, hh, rot, pond) {
    const rx = Number(pond.rx) || 0;
    const ry = Number(pond.ry) || 0;
    if (!(rx > 0) || !(ry > 0)) return false;
    const pad = 4;

    // Corner closest-point test from pond centre.
    const q = closestPointOnOBB(cx, cy, hw, hh, rot, pond.x, pond.y);
    const qnx = (q.x - pond.x) / (rx + pad);
    const qny = (q.y - pond.y) / (ry + pad);
    if (qnx * qnx + qny * qny <= 1) return true;

    // Sample building corners, edge midpoints and centre against the ellipse.
    const pts = obbCorners(cx, cy, hw, hh, rot);
    const samples = [
      { x: cx, y: cy },
      pts[0], pts[1], pts[2], pts[3],
      { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
      { x: (pts[1].x + pts[2].x) / 2, y: (pts[1].y + pts[2].y) / 2 },
      { x: (pts[2].x + pts[3].x) / 2, y: (pts[2].y + pts[3].y) / 2 },
      { x: (pts[3].x + pts[0].x) / 2, y: (pts[3].y + pts[0].y) / 2 }
    ];
    for (let i = 0; i < samples.length; i++) {
      const nx = (samples[i].x - pond.x) / (rx + pad);
      const ny = (samples[i].y - pond.y) / (ry + pad);
      if (nx * nx + ny * ny <= 1) return true;
    }

    // Pond edge point nearest to the building centre.
    const dx = cx - pond.x;
    const dy = cy - pond.y;
    if (dx !== 0 || dy !== 0) {
      const ang = Math.atan2(dy / ry, dx / rx);
      const bx = pond.x + rx * Math.cos(ang);
      const by = pond.y + ry * Math.sin(ang);
      if (circleIntersectsOBB(bx, by, pad, cx, cy, hw, hh, rot)) return true;
    }

    return false;
  }

  /* ------------------------------------------------------------------ */
  /* World creation                                                      */
  /* ------------------------------------------------------------------ */

  function create(seed) {
    const hasSeed = seed !== undefined && seed !== null;
    const effectiveSeed = hasSeed ? seed : ((Date.now() ^ 0x9e3779b9) >>> 0);
    const rng = makeRng(effectiveSeed);

    const world = {
      width: WORLD_WIDTH,
      height: WORLD_HEIGHT,
      centerX: WORLD_CENTER,
      centerY: WORLD_CENTER,
      seed: effectiveSeed,
      campfire: {
        x: 1200, y: 1200, radius: 26,
        level: 1, fuel: 85, maxFuel: 100,
        warmthRadius: 150, lightRadius: 220
      },
      pond: {
        x: 1560, y: 1120,
        rx: 145, ry: 95,
        holeX: 1510, holeY: 1120, holeRadius: 20
      },
      snowDrifts: [],
      trees: [],
      rocks: [],
      buildings: [],
      _nextBuildingId: 1
    };

    const margin = 40;
    const minX = margin;
    const maxX = WORLD_WIDTH - margin;
    const minY = margin;
    const maxY = WORLD_HEIGHT - margin;

    /* ---- Trees ---- */
    let attempts = 0;
    while (world.trees.length < TREE_TARGET && attempts < 15000) {
      attempts++;
      const x = minX + rng() * (maxX - minX);
      const y = minY + rng() * (maxY - minY);

      if (Math.hypot(x - WORLD_CENTER, y - WORLD_CENTER) < TREE_CLEARING) continue;
      if (isPointInPond(world, x, y, 30)) continue;

      let ok = true;
      for (let i = 0; i < world.trees.length; i++) {
        const t = world.trees[i];
        const dx = t.x - x;
        const dy = t.y - y;
        if (dx * dx + dy * dy < TREE_SPACING * TREE_SPACING) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;

      const idx = world.trees.length;
      const scale = Math.round((0.85 + rng() * 0.4) * 100) / 100;
      world.trees.push({
        id: 'tree-' + (idx + 1),
        x: Math.round(x * 100) / 100,
        y: Math.round(y * 100) / 100,
        radius: 22,
        hp: 45,
        maxHp: 45,
        variant: Math.floor(rng() * 4),
        scale: scale,
        shake: 0,
        respawnTimer: 0,
        alive: true
      });
    }

    /* ---- Rocks ---- */
    attempts = 0;
    while (world.rocks.length < ROCK_TARGET && attempts < 15000) {
      attempts++;
      const x = minX + rng() * (maxX - minX);
      const y = minY + rng() * (maxY - minY);

      if (Math.hypot(x - WORLD_CENTER, y - WORLD_CENTER) < ROCK_CLEARING) continue;
      if (isPointInPond(world, x, y, 28)) continue;

      let ok = true;
      for (let i = 0; i < world.rocks.length; i++) {
        const k = world.rocks[i];
        const dx = k.x - x;
        const dy = k.y - y;
        if (dx * dx + dy * dy < ROCK_SPACING * ROCK_SPACING) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;

      // Keep boulders from sitting directly on top of a pine trunk.
      for (let i = 0; i < world.trees.length; i++) {
        const t = world.trees[i];
        const dx = t.x - x;
        const dy = t.y - y;
        if (dx * dx + dy * dy < 60 * 60) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;

      const idx = world.rocks.length;
      const scale = Math.round((0.8 + rng() * 0.45) * 100) / 100;
      world.rocks.push({
        id: 'rock-' + (idx + 1),
        x: Math.round(x * 100) / 100,
        y: Math.round(y * 100) / 100,
        radius: 24,
        hp: 65,
        maxHp: 65,
        variant: Math.floor(rng() * 3),
        scale: scale,
        shake: 0,
        respawnTimer: 0,
        alive: true
      });
    }

    /* ---- Decorative snow drifts ---- */
    attempts = 0;
    while (world.snowDrifts.length < DRIFT_TARGET && attempts < 20000) {
      attempts++;
      const x = 20 + rng() * (WORLD_WIDTH - 40);
      const y = 20 + rng() * (WORLD_HEIGHT - 40);

      if (isPointInPond(world, x, y, 12)) continue;
      if (Math.hypot(x - WORLD_CENTER, y - WORLD_CENTER) < 70) continue;

      world.snowDrifts.push({
        x: Math.round(x * 100) / 100,
        y: Math.round(y * 100) / 100,
        rx: Math.round((18 + rng() * 34) * 100) / 100,
        ry: Math.round((8 + rng() * 16) * 100) / 100,
        rotation: Math.round(rng() * Math.PI * 100) / 100,
        opacity: Math.round((0.45 + rng() * 0.35) * 100) / 100,
        variant: Math.floor(rng() * 3)
      });
    }

    return world;
  }

  /* ------------------------------------------------------------------ */
  /* Buildings                                                           */
  /* ------------------------------------------------------------------ */

  function canPlaceBuilding(world, typeId, x, y, rotation) {
    if (!world) return false;
    const def = getBuildingDef(typeId);
    if (!def) return false;
    if (typeof x !== 'number' || typeof y !== 'number' || !isFinite(x) || !isFinite(y)) return false;

    const dims = dimsOf(def);
    const hw = dims.hw;
    const hh = dims.hh;
    const rot = normRot(rotation);

    // Inside world bounds?
    const corners = obbCorners(x, y, hw, hh, rot);
    for (let i = 0; i < corners.length; i++) {
      const c = corners[i];
      if (c.x < 2 || c.y < 2 || c.x > world.width - 2 || c.y > world.height - 2) return false;
    }

    // Campfire.
    const cf = world.campfire;
    if (cf) {
      const cr = pickNum(cf.collisionRadius, cf.radius, cfg().CAMPFIRE_COLLISION_RADIUS, 26);
      if (circleIntersectsOBB(cf.x, cf.y, cr + 2, x, y, hw, hh, rot)) return false;
    }

    // Pond.
    const pond = world.pond;
    if (pond && obbIntersectsPond(x, y, hw, hh, rot, pond)) return false;

    // Trees (alive ones only).
    const trees = world.trees || [];
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i];
      if (!t || !t.alive) continue;
      const tr = pickNum(t.radius, 22) + 2;
      if (circleIntersectsOBB(t.x, t.y, tr, x, y, hw, hh, rot)) return false;
    }

    // Rocks (alive ones only).
    const rocks = world.rocks || [];
    for (let i = 0; i < rocks.length; i++) {
      const k = rocks[i];
      if (!k || !k.alive) continue;
      const kr = pickNum(k.radius, 24) + 2;
      if (circleIntersectsOBB(k.x, k.y, kr, x, y, hw, hh, rot)) return false;
    }

    // Existing buildings.
    const mine = { x: x, y: y, hw: hw, hh: hh, rot: rot };
    const buildings = world.buildings || [];
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (!b || b.alive === false) continue;
      if (obbOverlap(mine, buildingShape(b))) return false;
    }

    // Non-passable decorations, if the world has any.
    const decorations = world.decorations || [];
    for (let i = 0; i < decorations.length; i++) {
      const d = decorations[i];
      if (!d) continue;
      if (d.collidable === false) continue;
      if (d.passable !== false && d.passableByPlayer !== false && d.collidable !== true) continue;
      if (d.radius !== undefined || d.r !== undefined) {
        const dr = pickNum(d.radius, d.r, 12) + 2;
        if (circleIntersectsOBB(d.x, d.y, dr, x, y, hw, hh, rot)) return false;
      } else {
        const dhw = pickNum(d.hw, d.halfWidth, typeof d.width === 'number' ? d.width / 2 : undefined, 12);
        const dhh = pickNum(d.hh, d.halfHeight, typeof d.height === 'number' ? d.height / 2 : undefined, 12);
        if (obbOverlap(mine, { x: d.x, y: d.y, hw: dhw, hh: dhh, rot: normRot(d.rotation) })) return false;
      }
    }

    return true;
  }

  function addBuilding(world, typeId, x, y, rotation, opts) {
    if (!world) return null;
    const force = !!(opts && opts.force === true);
    if (!force && !canPlaceBuilding(world, typeId, x, y, rotation)) return null;

    const def = getBuildingDef(typeId);
    if (!def) return null;

    const dims = dimsOf(def);
    const hw = dims.hw;
    const hh = dims.hh;
    const rot = normRot(rotation);
    if (!Array.isArray(world.buildings)) world.buildings = [];

    if (force) {
      const trees = world.trees || [];
      for (let i = 0; i < trees.length; i++) {
        const t = trees[i];
        if (!t || !t.alive) continue;
        const tr = pickNum(t.radius, 22) + 2;
        if (circleIntersectsOBB(t.x, t.y, tr, x, y, hw, hh, rot)) t.alive = false;
      }
      const rocks = world.rocks || [];
      for (let i = 0; i < rocks.length; i++) {
        const k = rocks[i];
        if (!k || !k.alive) continue;
        const kr = pickNum(k.radius, 24) + 2;
        if (circleIntersectsOBB(k.x, k.y, kr, x, y, hw, hh, rot)) k.alive = false;
      }
    }

    const n = world._nextBuildingId || 1;
    world._nextBuildingId = n + 1;

    const hp = pickNum(def.hp, def.maxHp, def.health, 100);
    const maxHp = Math.max(hp, pickNum(def.maxHp, def.health, hp));

    const building = {
      id: 'b' + n,
      type: typeId,
      typeId: typeId,
      x: x,
      y: y,
      rotation: rot,
      width: dims.width,
      height: dims.height,
      hw: dims.hw,
      hh: dims.hh,
      hp: hp,
      maxHp: maxHp,
      passableByPlayer: def.passableByPlayer === true ||
        (def.passableByPlayer === undefined && def.passable === true),
      lightRadius: pickNum(def.lightRadius, def.light, 0),
      warmthRadius: pickNum(def.warmthRadius, 0),
      alive: true,
      shake: 0,
      respawnTimer: 0
    };

    const maxFuel = pickNum(def.maxFuel, def.fuel, undefined);
    if (maxFuel !== undefined) {
      building.maxFuel = maxFuel;
      building.fuel = maxFuel;
      building.fuelDrain = pickNum(def.fuelDrain, 0.25);
    }
    const warmthRate = pickNum(def.warmthRate, def.warmthGain, def.warmthPerSecond, undefined);
    if (warmthRate !== undefined) building.warmthRate = warmthRate;

    world.buildings.push(building);
    return building;
  }

  /* ------------------------------------------------------------------ */
  /* Warmth                                                              */
  /* ------------------------------------------------------------------ */

  function getWarmthAt(world, x, y) {
    if (!world || typeof x !== 'number' || typeof y !== 'number' || !isFinite(x) || !isFinite(y)) {
      return 0;
    }
    const C = cfg();
    const W = C.WARMTH || {};
    let rate = 0;

    /* Campfire warmth (only while it has fuel). */
    const cf = world.campfire;
    if (cf && (cf.fuel === undefined || cf.fuel > 0)) {
      const radius = pickNum(cf.warmthRadius, W.CAMPFIRE_RADIUS, 150);
      if (radius > 0) {
        const d = Math.hypot(x - cf.x, y - cf.y);
        if (d <= radius) {
          const base = pickNum(
            W.CAMPFIRE_RATE, W.CAMPFIRE, W.CAMPFIRE_WARMTH,
            C.CAMPFIRE_WARMTH_RATE, C.CAMPFIRE_WARMTH, C.WARMTH_RATE,
            6
          );
          const t = clamp(1 - d / radius, 0, 1);
          rate += base * (0.5 + 0.5 * t);
        }
      }
    }

    /* Braziers, cabins and any custom warm buildings. */
    const buildings = world.buildings || [];
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (!b || b.alive === false || b.built === false) continue;

      const typeId = b.typeId || b.type;
      const def = getBuildingDef(typeId) || {};
      const isBrazier = typeId === 'brazier';
      const isCabin = typeId === 'cabin';

      const defRate = pickNum(def.warmthRate, def.warmthGain, def.warmthPerSecond, def.warmth);
      const customRate = pickNum(b.warmthRate, defRate);
      if (!isBrazier && !isCabin && !(customRate > 0)) continue;

      // Braziers only emit warmth while their fuel is strictly positive.
      if (isBrazier && !(b.fuel > 0)) continue;
      // Other fueled buildings only emit warmth while they have fuel.
      if (b.fuel !== undefined && b.fuel <= 0) continue;

      const radius = pickNum(b.warmthRadius, def.warmthRadius, isCabin ? 200 : 140);
      if (!(radius > 0)) continue;

      const d = Math.hypot(x - b.x, y - b.y);
      if (d > radius) continue;

      let base;
      if (isCabin) {
        base = pickNum(defRate, W.CABIN_RATE, W.CABIN, W.CABIN_WARMTH, C.CABIN_WARMTH_RATE, C.CABIN_WARMTH, 0.9);
      } else if (isBrazier) {
        base = pickNum(customRate, W.BRAZIER_RATE, W.BRAZIER, W.BRAZIER_WARMTH, C.BRAZIER_WARMTH_RATE, C.BRAZIER_WARMTH, 4.5);
      } else {
        base = customRate;
      }
      if (!(base > 0)) continue;

      const t = clamp(1 - d / radius, 0, 1);
      rate += base * (0.5 + 0.5 * t);
    }

    return rate > 0 ? rate : 0;
  }

  /* ------------------------------------------------------------------ */
  /* Collision                                                           */
  /* ------------------------------------------------------------------ */

  function resolveCollision(world, entity, isPlayer) {
    if (!world || !entity) return entity;
    const C = cfg();
    const defaultRadius = isPlayer
      ? pickNum(C.PLAYER_RADIUS, C.PLAYER && C.PLAYER.RADIUS, 14)
      : pickNum(C.NPC_RADIUS, C.ENTITY_RADIUS, 12);
    const r = Math.max(0, pickNum(entity.radius, entity.r, defaultRadius));
    const W = world.width;
    const H = world.height;

    const clampToWorld = function () {
      const maxX = Math.max(r, W - r);
      const maxY = Math.max(r, H - r);
      if (entity.x < r) entity.x = r;
      if (entity.y < r) entity.y = r;
      if (entity.x > maxX) entity.x = maxX;
      if (entity.y > maxY) entity.y = maxY;
    };

    for (let pass = 0; pass < 3; pass++) {
      clampToWorld();

      /* Campfire. */
      const cf = world.campfire;
      if (cf) {
        const cr = pickNum(
          cf.collisionRadius,
          C.CAMPFIRE_COLLISION_RADIUS,
          C.CAMPFIRE && C.CAMPFIRE.COLLISION_RADIUS,
          26
        );
        pushOutCircle(entity, r, cf.x, cf.y, cr);
      }

      /* Pond. */
      const pond = world.pond;
      if (pond && pond.rx > 0 && pond.ry > 0) {
        pushOutEllipse(entity, r, pond);
      }

      /* Buildings. */
      const buildings = world.buildings || [];
      for (let i = 0; i < buildings.length; i++) {
        const b = buildings[i];
        if (!b || b.alive === false) continue;
        const def = getBuildingDef(b.typeId || b.type) || {};
        const passable = typeof b.passableByPlayer === 'boolean'
          ? b.passableByPlayer
          : (def.passableByPlayer === true ||
             (def.passableByPlayer === undefined && def.passable === true));
        if (isPlayer && passable) continue;

        const shape = buildingShape(b);
        const bound = Math.hypot(shape.hw, shape.hh) + r + 2;
        if (Math.abs(entity.x - shape.x) > bound || Math.abs(entity.y - shape.y) > bound) continue;
        resolveCircleOBB(entity, r, shape.x, shape.y, shape.hw, shape.hh, shape.rot);
      }

      /* Non-passable decorations (snow drifts themselves are walkable). */
      const decorations = world.decorations || [];
      for (let i = 0; i < decorations.length; i++) {
        const d = decorations[i];
        if (!d) continue;
        if (d.collidable === false) continue;
        const passable = typeof d.passableByPlayer === 'boolean' ? d.passableByPlayer : d.passable === true;
        if (passable) continue;
        if (d.passable === undefined && d.passableByPlayer === undefined && d.collidable !== true) continue;

        if (d.radius !== undefined || d.r !== undefined) {
          const dr = pickNum(d.radius, d.r, 12);
          if (Math.abs(entity.x - d.x) > r + dr || Math.abs(entity.y - d.y) > r + dr) continue;
          pushOutCircle(entity, r, d.x, d.y, dr);
        } else {
          const chew = pickNum(d.hw, d.halfWidth, typeof d.width === 'number' ? d.width / 2 : undefined, typeof d.w === 'number' ? d.w / 2 : undefined, 12);
          const chh = pickNum(d.hh, d.halfHeight, typeof d.height === 'number' ? d.height / 2 : undefined, typeof d.h === 'number' ? d.h / 2 : undefined, 12);
          const bound = Math.hypot(chew, chh) + r + 2;
          if (Math.abs(entity.x - d.x) > bound || Math.abs(entity.y - d.y) > bound) continue;
          resolveCircleOBB(entity, r, d.x, d.y, chew, chh, normRot(d.rotation));
        }
      }

      /* Alive trees. */
      const trees = world.trees || [];
      for (let i = 0; i < trees.length; i++) {
        const t = trees[i];
        if (!t || !t.alive) continue;
        const tr = pickNum(t.radius, 22);
        if (Math.abs(entity.x - t.x) > r + tr || Math.abs(entity.y - t.y) > r + tr) continue;
        pushOutCircle(entity, r, t.x, t.y, tr);
      }

      /* Alive rocks. */
      const rocks = world.rocks || [];
      for (let i = 0; i < rocks.length; i++) {
        const k = rocks[i];
        if (!k || !k.alive) continue;
        const kr = pickNum(k.radius, 24);
        if (Math.abs(entity.x - k.x) > r + kr || Math.abs(entity.y - k.y) > r + kr) continue;
        pushOutCircle(entity, r, k.x, k.y, kr);
      }
    }

    clampToWorld();
    return entity;
  }

  /* ------------------------------------------------------------------ */
  /* Resource upkeep                                                     */
  /* ------------------------------------------------------------------ */

  var SHAKE_TIMER_KEYS = ['shake', 'shakeTime', 'shakeTimer', 'hitTimer', 'hitTime'];
  function decayShakeTimers(item, dt) {
    if (!item || typeof item !== 'object') return;
    for (var i = 0; i < SHAKE_TIMER_KEYS.length; i++) {
      var key = SHAKE_TIMER_KEYS[i];
      if (typeof item[key] === 'number' && isFinite(item[key]) && item[key] > 0) {
        item[key] = Math.max(0, item[key] - dt);
      }
    }
  }
  function clearShakeTimers(item) {
    if (!item || typeof item !== 'object') return;
    for (var i = 0; i < SHAKE_TIMER_KEYS.length; i++) item[SHAKE_TIMER_KEYS[i]] = 0;
  }

  function updateResources(world, dt) {
    if (!world || typeof dt !== 'number' || !isFinite(dt) || dt <= 0) return;

    const respawnBlocked = function (item, defaultRadius) {
      const ir = pickNum(item.radius, defaultRadius);
      const buildings = world.buildings || [];
      for (let i = 0; i < buildings.length; i++) {
        const b = buildings[i];
        if (!b || b.alive === false) continue;
        const shape = buildingShape(b);
        const br = Math.hypot(shape.hw, shape.hh);
        if (Math.hypot(item.x - shape.x, item.y - shape.y) < ir + br + 12) return true;
      }
      const cf = world.campfire;
      if (cf && cf.alive !== false) {
        const cr = pickNum(cf.collisionRadius, cf.radius, 26);
        if (Math.hypot(item.x - cf.x, item.y - cf.y) < ir + cr + 12) return true;
      }
      return false;
    };

    const lists = [world.trees, world.rocks];
    for (let l = 0; l < lists.length; l++) {
      const list = lists[l];
      if (!Array.isArray(list)) continue;
      const defaultRadius = l === 0 ? 22 : 24;
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (!item) continue;

        // Decay all shake/hit timers every frame.
        decayShakeTimers(item, dt);

        if (!item.alive) {
          // Depleted resources never keep shaking while waiting to respawn.
          clearShakeTimers(item);
          // Depleted resource: count down to respawn.
          item.respawnTimer = (typeof item.respawnTimer === 'number' ? item.respawnTimer : 0) + dt;
          if (item.respawnTimer >= RESOURCE_RESPAWN_TIME) {
            if (respawnBlocked(item, defaultRadius)) {
              // Blocked by a building/campfire: keep depleted and retry in 15s.
              item.alive = false;
              item.respawnTimer = RESOURCE_RESPAWN_TIME - 15;
              clearShakeTimers(item);
            } else {
              item.alive = true;
              item.hp = item.maxHp;
              item.respawnTimer = 0;
              clearShakeTimers(item);
            }
          }
        } else if (typeof item.hp === 'number' && item.hp <= 0) {
          // Depleted externally: start the respawn timer.
          item.hp = 0;
          item.alive = false;
          item.respawnTimer = 0;
          clearShakeTimers(item);
        }
      }
    }

    // Buildings: decay shake and drain fuel on alive braziers.
    if (Array.isArray(world.buildings)) {
      for (let i = 0; i < world.buildings.length; i++) {
        const b = world.buildings[i];
        if (!b) continue;
        decayShakeTimers(b, dt);
        if (b.alive === false || b.destroyed === true || b.dead === true) clearShakeTimers(b);
        const typeId = b.typeId || b.type;
        if (typeId === 'brazier' && b.alive !== false && typeof b.fuel === 'number') {
          const def = getBuildingDef(typeId) || {};
          const drain = pickNum(b.fuelDrain, def.fuelDrain, 0.25);
          b.fuel = Math.max(0, b.fuel - drain * dt);
        }
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Public API                                                          */
  /* ------------------------------------------------------------------ */

  window.DVW.World = {
    create: create,
    isPointInPond: isPointInPond,
    getBuildingDef: getBuildingDef,
    canPlaceBuilding: canPlaceBuilding,
    addBuilding: addBuilding,
    resolveCollision: resolveCollision,
    getWarmthAt: getWarmthAt,
    updateResources: updateResources
  };
})();
