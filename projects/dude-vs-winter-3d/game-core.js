/* Dude vs Winter 3D — shared deterministic game fold (vanilla JS mirror of raea/edit.tsx step).
   Pure state -> state; the WebGL build and the native raea composition run the same rules. */
(function (root) {
  "use strict";

  const DAY = 150;
  const NIGHT = 150;
  const CYCLE = DAY + NIGHT;
  const PLAYER_SPEED = 0.105;
  const MITTS_SPEED = 0.11;
  const PLAYER_DMG = 36;
  const PLAYER_CD = 14;
  const PLAYER_RANGE = 2.25;
  const TREE_RANGE = 1.95;
  const ROCK_RANGE = 1.95;
  const POND = { x: -7.2, z: 2.6, r: 2.1 };
  const START = { x: 0.6, z: 1.9 };
  const MITTS_HOME = { x: 2.8, z: 1.7 };

  const TREE_DEFS = [
    { x: 2.5, z: -4.6, size: 0.95 },
    { x: 5.8, z: -5.7, size: 1.15 },
    { x: -3.4, z: -6.6, size: 1.1 },
    { x: -9.6, z: -6.8, size: 1.25 },
    { x: -10.3, z: -0.3, size: 1.15 },
    { x: -10.8, z: 5.7, size: 1.0 },
    { x: 8.7, z: -0.8, size: 1.05 },
    { x: 9.4, z: 4.3, size: 1.05 },
    { x: 6.7, z: 7.2, size: 0.95 },
    { x: 0.6, z: -9.5, size: 1.3 },
    { x: -5.6, z: -9.2, size: 1.35 },
    { x: 10.7, z: -6.2, size: 1.35 },
    { x: -11.3, z: -7.9, size: 1.4 },
    { x: 2.3, z: -12.2, size: 1.45 },
    { x: 12.4, z: 0.8, size: 1.3 },
    { x: -3.6, z: 8.4, size: 0.92 },
  ];

  const ROCK_DEFS = [
    { x: -1.9, z: -4.9, size: 1.0 },
    { x: 6.1, z: 0.7, size: 0.95 },
    { x: 7.6, z: -3.8, size: 1.05 },
    { x: -7.4, z: -4.6, size: 1.0 },
    { x: -10.6, z: 2.0, size: 0.95 },
    { x: 10.8, z: 3.4, size: 1.1 },
    { x: 3.9, z: 7.2, size: 0.9 },
    { x: -6.3, z: 7.8, size: 1.0 },
  ];

  const BUILD_SLOTS = {
    fence: { x: 4.5, z: 2.9, rot: 0.42 },
    watchtower: { x: 5.0, z: -1.95, rot: -0.55 },
    brazier: { x: -3.75, z: 2.65, rot: 0.2 },
    cabin: { x: -5.1, z: -2.35, rot: 0.3 },
  };

  const BUILD_COSTS = {
    fence: { wood: 4, stone: 0, hp: 120 },
    watchtower: { wood: 6, stone: 4, hp: 140 },
    brazier: { wood: 2, stone: 2, hp: 80 },
    cabin: { wood: 6, stone: 2, hp: 180 },
  };

  // cost to go from the current level to the next (index = current level)
  const UPGRADE_COSTS = [null, { wood: 4, stone: 2 }, { wood: 4, stone: 2 }, { wood: 5, stone: 3 }, null];
  const LEVEL_NAMES = ["", "Ember", "Campfire", "Bonfire", "Beacon"];

  const ENEMY_STATS = {
    wolf: { hp: 45, speed: 0.075, stop: 1.5, dmg: 5, cd: 38, scale: 1.0 },
    bear: { hp: 95, speed: 0.054, stop: 1.8, dmg: 9, cd: 44, scale: 1.05 },
    alpha: { hp: 180, speed: 0.086, stop: 2.0, dmg: 12, cd: 40, scale: 1.0 },
  };

  const SPAWN_ANGLES = [0.55, 2.5, 3.75, 0.25, 2.95, 4.3, 1.15, 1.85, 3.2, 0.85];

  function maxFuel(level) {
    return 100 + (level - 1) * 25;
  }

  function upgradeCost(level) {
    return level < 4 ? UPGRADE_COSTS[level] : null;
  }

  function canUpgrade(s) {
    const c = upgradeCost(s.campfire.level);
    return !!c && s.wood >= c.wood && s.stone >= c.stone;
  }

  function dist(ax, az, bx, bz) {
    return Math.hypot(ax - bx, az - bz);
  }

  function createInitial() {
    return {
      clock: 0,
      day: 1,
      phase: "day",
      bloodMoon: false,
      player: {
        x: START.x, z: START.z, yaw: Math.PI / 2, hp: 100, warmth: 100, hunger: 75,
        manual: false, moving: false, walk: 0, attackCd: 0, swingTick: -99, hitTick: -99,
        invuln: 0, focusX: 0, focusZ: 1,
      },
      prevKeys: [],
      mitts: {
        x: MITTS_HOME.x, z: MITTS_HOME.z, yaw: 0, thawed: false, moving: false, walk: 0,
        state: "frozen", target: -1, carry: 0, cd: 0, thawTick: -99, depositTick: -99, swingTick: -99,
      },
      campfire: { x: 0, z: 0, fuel: 80, level: 1 },
      wood: 9, stone: 6, food: 2,
      fishCd: 0, eatCd: 0,
      trees: TREE_DEFS.map((d, i) => ({
        id: i, x: d.x, z: d.z, size: d.size, alive: true, hp: 3, maxHp: 3, hitTick: -99, respawn: 0,
      })),
      rocks: ROCK_DEFS.map((d, i) => ({
        id: i, x: d.x, z: d.z, size: d.size, alive: true, hp: 3, maxHp: 3, hitTick: -99, respawn: 0,
      })),
      enemies: [],
      buildings: [],
      arrows: [],
      spawnTimer: 0, spawned: 0, waveSize: 0, waveDay: 0,
      bossId: -1,
      nextId: 1000,
      kills: 0,
      msg: "Thaw Mitts, feed the campfire, and survive the Blood Moon.",
      msgTick: 0,
      msgKind: "info",
      icicleTick: -99,
    };
  }

  function cloneState(s) {
    return {
      ...s,
      player: { ...s.player },
      mitts: { ...s.mitts },
      campfire: { ...s.campfire },
      prevKeys: s.prevKeys.slice(),
      trees: s.trees.map((t) => ({ ...t })),
      rocks: s.rocks.map((r) => ({ ...r })),
      enemies: s.enemies.map((e) => ({ ...e })),
      buildings: s.buildings.map((b) => ({ ...b })),
      arrows: s.arrows.map((a) => ({ ...a })),
    };
  }

  function say(s, text, kind) {
    s.msg = text;
    s.msgTick = s.clockFrame;
    s.msgKind = kind || "info";
  }

  function findBuilding(s, type) {
    return s.buildings.find((b) => b.type === type) || null;
  }

  function spawnEnemy(n, kind, index, frame, day) {
    const st = ENEMY_STATS[kind];
    const ang = SPAWN_ANGLES[(index * 3 + day * 2) % SPAWN_ANGLES.length] + (day % 2 ? 0.07 : -0.05);
    const r = 6.9 + (index % 3) * 0.42;
    const hpScale = 1 + Math.min(0.5, Math.max(0, day - 3) * 0.08);
    const id = n.nextId++;
    const e = {
      id, kind, x: Math.cos(ang) * r, z: Math.sin(ang) * r,
      yaw: 0, hp: Math.round(st.hp * hpScale), maxHp: Math.round(st.hp * hpScale),
      cd: 26 + (index % 3) * 8, hitTick: -99, attackTick: -99, walk: index * 1.7,
      moving: true, spawnTick: frame, dead: false,
    };
    n.enemies.push(e);
    if (kind === "alpha") n.bossId = id;
  }

  function waveForDay(day) {
    if (day === 1) return ["wolf", "wolf", "wolf"];
    if (day === 2) return ["wolf", "bear", "wolf", "wolf"];
    if (day === 3) return ["wolf", "alpha", "bear", "wolf", "bear", "wolf"];
    const wolves = 3 + (day % 2);
    const bears = 1 + Math.floor(day / 3);
    const out = [];
    for (let i = 0; i < wolves; i++) out.push("wolf");
    for (let i = 0; i < Math.min(4, bears); i++) out.push("bear");
    if (day % 3 === 0) out.push("alpha");
    return out;
  }

  function demoHeld(s, f) {
    const k = [];
    // cardinal segments only: one held key at a time keeps every patrol step exact
    if (f >= 6 && f <= 13) k.push("d");
    if (f >= 24 && f <= 70) k.push("w");
    if (f >= 73 && f <= 81) k.push("d");
    if (f >= 104 && f <= 132) k.push("a");
    if (f >= 135 && f <= 139) k.push("w");
    if (f >= 187 && f <= 194) k.push("d");
    if (f >= 188 && f <= 216) k.push("s");
    if (f >= 306 && f <= 349) k.push("a");
    if (f >= 351 && f <= 372) k.push("s");
    if (f >= 414 && f <= 435) k.push("w");
    if (f >= 437 && f <= 480) k.push("d");
    if (f >= 606 && f <= 630) k.push("w");
    if (f >= 633 && f <= 653) k.push("d");
    if (f >= 676 && f <= 704) k.push("a");
    if (f >= 678 && f <= 682) k.push("w");
    if (f >= 737 && f <= 744) k.push("d");
    if (f >= 740 && f <= 768) k.push("s");
    return k;
  }

  function demoPresses(s, f) {
    const out = [];
    const px = s.player.x, pz = s.player.z;
    const dFire = Math.hypot(px - s.campfire.x, pz - s.campfire.z);
    const dPond = Math.hypot(px - POND.x, pz - POND.z);

    if (f === 20) out.push(" ");
    if ((f === 378 || f === 408) && dPond < 3.05) out.push(" ");

    const allBuilt = ["fence", "watchtower", "brazier", "cabin"].every((t) => !!findBuilding(s, t));
    if (f >= 210 && f % 20 === 0 && dFire < 2.75) {
      const c = s.campfire;
      const wantUpgrade = canUpgrade(s) && (c.level === 1 || allBuilt);
      if (wantUpgrade || c.fuel < 0.38 * maxFuel(c.level)) out.push(" ");
    }

    const builds = [["1", "fence", 302], ["3", "brazier", 306], ["2", "watchtower", 318], ["4", "cabin", 424]];
    for (const [key, type, earliest] of builds) {
      if (f >= earliest && (f - earliest) % 8 === 0 && !findBuilding(s, type)) out.push(key);
    }

    if (f % 20 === 0 && s.food > 0 && s.player.hunger < 62 && f >= 370) out.push("e");
    return out;
  }

  function step(prev, input, frame) {
    const n = cloneState(prev);
    n.clockFrame = frame;
    const p = n.player;
    const m = n.mitts;
    const c = n.campfire;
    const rawKeys = (input && input.keys ? input.keys : []).map((k) => String(k).length === 1 ? String(k).toLowerCase() : String(k).toLowerCase());
    const liveFrame = !!(input && input.live) || rawKeys.length > 0;
    if (liveFrame) p.manual = true;
    const demo = !p.manual;

    // ---- clock, day/night, Blood Moon --------------------------------------
    const wasNight = n.phase === "night";
    const prevDay = n.day;
    let clock = n.clock + 1;
    if (clock >= CYCLE) { clock -= CYCLE; n.day += 1; }
    n.clock = clock;
    n.phase = clock >= DAY ? "night" : "day";
    n.bloodMoon = n.phase === "night" && n.day % 3 === 0;
    if (!wasNight && n.phase === "night") {
      const wave = waveForDay(n.day);
      n.waveSize = wave.length;
      n.waveDay = n.day;
      n.spawned = 0;
      n.spawnTimer = 0;
      n.nextSpawnKind = wave.slice();
      say(n, n.bloodMoon ? "BLOOD MOON RISES — the Blood Alpha hunts tonight!" : "Night falls. The pack is coming.", n.bloodMoon ? "blood" : "warn");
    } else if (wasNight && n.phase === "day") {
      n.enemies = [];
      n.arrows = [];
      n.bossId = -1;
      n.spawned = n.waveSize;
      say(n, "Dawn breaks over the snow. Rebuild and gather.", "good");
    }
    void prevDay;

    // ---- input -------------------------------------------------------------
    const held = demo ? demoHeld(n, frame) : rawKeys;
    const pressed = [];
    if (demo) {
      for (const k of demoPresses(n, frame)) pressed.push(k);
      n.prevKeys = [];
    } else {
      for (const k of rawKeys) if (!n.prevKeys.includes(k)) pressed.push(k);
      n.prevKeys = rawKeys.slice();
    }

    // ---- timers ------------------------------------------------------------
    p.attackCd = Math.max(0, p.attackCd - 1);
    p.invuln = Math.max(0, p.invuln - 1);
    n.fishCd = Math.max(0, n.fishCd - 1);
    n.eatCd = Math.max(0, n.eatCd - 1);
    m.cd = Math.max(0, m.cd - 1);

    // ---- campfire fuel -----------------------------------------------------
    const maxF = maxFuel(c.level);
    if (c.fuel > 0) {
      const drain = (n.phase === "night" ? 0.1 : 0.07) * (1 - 0.06 * (c.level - 1));
      c.fuel = Math.max(0, c.fuel - drain);
      if (c.fuel === 0) say(n, "The campfire has gone out! Press SPACE by the ring to relight it.", "warn");
    }

    // ---- respawns ----------------------------------------------------------
    for (const t of n.trees) {
      if (!t.alive) {
        t.respawn = Math.max(0, t.respawn - 1);
        if (t.respawn === 0) { t.alive = true; t.hp = t.maxHp; t.hitTick = -99; }
      }
    }
    for (const r of n.rocks) {
      if (!r.alive) {
        r.respawn = Math.max(0, r.respawn - 1);
        if (r.respawn === 0) { r.alive = true; r.hp = r.maxHp; r.hitTick = -99; }
      }
    }
    // ---- player movement ---------------------------------------------------
    let mx = 0, mz = 0;
    for (const k of held) {
      if (k === "a" || k === "arrowleft") mx -= 1;
      else if (k === "d" || k === "arrowright") mx += 1;
      else if (k === "w" || k === "arrowup") mz -= 1;
      else if (k === "s" || k === "arrowdown") mz += 1;
    }
    if (mx !== 0 || mz !== 0) {
      const len = Math.hypot(mx, mz) || 1;
      mx /= len; mz /= len;
      p.x = Math.max(-13.2, Math.min(13.2, p.x + mx * PLAYER_SPEED));
      p.z = Math.max(-11.8, Math.min(9.2, p.z + mz * PLAYER_SPEED));
      p.yaw = Math.atan2(mx, mz);
      p.walk += 0.3;
      p.moving = true;
      p.focusX = p.x + mx;
      p.focusZ = p.z + mz;
    } else {
      p.moving = false;
    }
    void frame;

    // ---- Mitts: thawed companion gathers wood ------------------------------
    if (m.thawed) {
      let carryingFull = m.carry >= 4;
      let target = m.target >= 0 ? n.trees[m.target] : null;
      if (target && (!target.alive || target.hp <= 0)) { target = null; m.target = -1; }
      if (!carryingFull && !target) {
        let closestToPlayer = -1, closestD = 8.6;
        for (const t of n.trees) {
          if (!t.alive) continue;
          const dp = dist(t.x, t.z, p.x, p.z);
          if (dp < closestD) { closestD = dp; closestToPlayer = t.id; }
        }
        let best = -1, bestD = 1e9;
        for (const t of n.trees) {
          if (!t.alive || t.id === closestToPlayer) continue;
          const dm = dist(t.x, t.z, m.x, m.z);
          if (dm < bestD) { bestD = dm; best = t.id; }
        }
        if (best < 0) {
          for (const t of n.trees) {
            if (!t.alive) continue;
            const dm = dist(t.x, t.z, m.x, m.z);
            if (dm < bestD) { bestD = dm; best = t.id; }
          }
        }
        m.target = best;
        target = best >= 0 ? n.trees[best] : null;
      }
      if (carryingFull || !target) {
        m.state = m.carry > 0 ? "return" : "idle";
        const df = dist(m.x, m.z, c.x, c.z);
        if (m.carry > 0 && df <= 1.35) {
          const delivered = m.carry;
          n.wood += delivered;
          m.depositTick = frame;
          m.carry = 0;
          m.target = -1;
          m.cd = 0;
          say(n, "Mitts delivered +" + delivered + " wood.", "good");
          m.moving = false;
        } else if (m.carry > 0 && df > 1.35) {
          const dx = c.x - m.x, dz = c.z - m.z;
          m.x += (dx / df) * MITTS_SPEED;
          m.z += (dz / df) * MITTS_SPEED;
          m.yaw = Math.atan2(dx, dz);
          m.walk += 0.28;
          m.moving = true;
        } else {
          m.moving = false;
        }
      } else {
        m.state = "toTree";
        const dx = target.x - m.x, dz = target.z - m.z;
        const dt = Math.hypot(dx, dz) || 1;
        const stop = 1.35;
        if (dt > stop) {
          m.x += (dx / dt) * MITTS_SPEED;
          m.z += (dz / dt) * MITTS_SPEED;
          m.yaw = Math.atan2(dx, dz);
          m.walk += 0.28;
          m.moving = true;
        } else {
          m.moving = false;
          m.yaw = Math.atan2(dx, dz);
          if (m.cd <= 0) {
            target.hp = Math.max(0, target.hp - 1);
            target.hitTick = frame;
            m.carry += 1;
            m.cd = 10;
            m.swingTick = frame;
            if (target.hp <= 0) {
              target.alive = false;
              target.respawn = 420;
              m.target = -1;
            }
            if (m.carry >= 4) m.target = -1;
          }
        }
      }
    } else {
      m.moving = false;
    }

    // ---- Dude auto-attack / auto-chop / auto-mine --------------------------
    let targetEnemy = null, targetEnemyD = PLAYER_RANGE;
    for (const e of n.enemies) {
      const d = dist(e.x, e.z, p.x, p.z);
      if (d < targetEnemyD) { targetEnemyD = d; targetEnemy = e; }
    }
    if (targetEnemy) {
      p.focusX = targetEnemy.x;
      p.focusZ = targetEnemy.z;
      if (!p.moving) p.yaw = Math.atan2(targetEnemy.x - p.x, targetEnemy.z - p.z);
      if (p.attackCd <= 0) {
        targetEnemy.hp -= PLAYER_DMG;
        targetEnemy.hitTick = frame;
        p.attackCd = PLAYER_CD;
        p.swingTick = frame;
        p.yaw = Math.atan2(targetEnemy.x - p.x, targetEnemy.z - p.z);
      }
    } else if (p.attackCd <= 0) {
      let bestTree = null, bestTreeD = TREE_RANGE;
      for (const t of n.trees) {
        if (!t.alive || t.hp <= 0) continue;
        const d = dist(t.x, t.z, p.x, p.z);
        if (d < bestTreeD) { bestTreeD = d; bestTree = t; }
      }
      let bestRock = null, bestRockD = ROCK_RANGE;
      for (const r of n.rocks) {
        if (!r.alive || r.hp <= 0) continue;
        const d = dist(r.x, r.z, p.x, p.z);
        if (d < bestRockD) { bestRockD = d; bestRock = r; }
      }
      if (bestTree && (!bestRock || bestTreeD <= bestRockD)) {
        bestTree.hp -= 1;
        bestTree.hitTick = frame;
        n.wood += 1;
        p.attackCd = PLAYER_CD;
        p.swingTick = frame;
        p.yaw = Math.atan2(bestTree.x - p.x, bestTree.z - p.z);
        p.focusX = bestTree.x;
        p.focusZ = bestTree.z;
        if (bestTree.hp <= 0) {
          bestTree.alive = false;
          bestTree.respawn = 420;
          n.wood += 2;
          say(n, "Timber! The pine falls — +3 wood.", "good");
        }
      } else if (bestRock) {
        bestRock.hp -= 1;
        bestRock.hitTick = frame;
        n.stone += 1;
        p.attackCd = PLAYER_CD;
        p.swingTick = frame;
        p.yaw = Math.atan2(bestRock.x - p.x, bestRock.z - p.z);
        p.focusX = bestRock.x;
        p.focusZ = bestRock.z;
        if (bestRock.hp <= 0) {
          bestRock.alive = false;
          bestRock.respawn = 420;
          n.stone += 2;
          say(n, "Boulder cracked! +3 stone.", "good");
        }
      }
    }

    // ---- actions (Space / 1-4 / E) -----------------------------------------
    const dFire = dist(p.x, p.z, c.x, c.z);
    const dMitts = dist(p.x, p.z, m.x, m.z);
    const dPond = Math.hypot(p.x - POND.x, p.z - POND.z);

    function stokeOrUpgrade() {
      const mf = maxFuel(c.level);
      if (c.fuel <= 0) {
        if (n.wood > 0) {
          n.wood -= 1;
          c.fuel = Math.min(mf, 32);
          say(n, "Campfire relit. The warmth returns.", "good");
        } else {
          say(n, "The campfire is out and you have no wood!", "warn");
        }
        return;
      }
      if (canUpgrade(n) && c.fuel >= 0.3 * mf) {
        const cost = upgradeCost(c.level);
        n.wood -= cost.wood;
        n.stone -= cost.stone;
        c.level += 1;
        const nmf = maxFuel(c.level);
        c.fuel = Math.min(nmf, c.fuel + 24);
        say(n, "Campfire upgraded to Lv." + c.level + " — " + LEVEL_NAMES[c.level] + "!", "good");
        return;
      }
      if (n.wood > 0 && c.fuel < mf - 0.5) {
        n.wood -= 1;
        c.fuel = Math.min(mf, c.fuel + 20 + 4 * c.level);
        say(n, "Stoked the fire. +" + (20 + 4 * c.level) + " fuel.", "good");
      } else if (c.level < 4) {
        const cost = upgradeCost(c.level);
        say(n, "Upgrade to Lv." + (c.level + 1) + " needs " + cost.wood + " wood & " + cost.stone + " stone. Stoke with logs in the meantime.", "info");
      } else if (n.wood <= 0) {
        say(n, "Campfire Lv.4 is burning low — gather more wood!", "warn");
      } else {
        say(n, "Campfire is already a roaring Lv.4 beacon.", "info");
      }
    }

    function build(type, key) {
      const slot = BUILD_SLOTS[type];
      const cost = BUILD_COSTS[type];
      if (findBuilding(n, type)) { say(n, "The " + type + " is already built.", "info"); return; }
      if (n.wood < cost.wood || n.stone < cost.stone) {
        say(n, "Need " + cost.wood + " wood and " + cost.stone + " stone to build the " + type + ".", "warn");
        return;
      }
      n.wood -= cost.wood;
      n.stone -= cost.stone;
      const id = n.nextId++;
      n.buildings.push({ id, type, x: slot.x, z: slot.z, rot: slot.rot, hp: cost.hp, maxHp: cost.hp, built: frame, cooldown: 0, lastShot: -99 });
      say(n, ({ fence: "Fence", watchtower: "Watchtower", brazier: "Brazier", cabin: "Cabin" })[type] + " built! (" + key + ")", "good");
    }

    for (const key of pressed) {
      if (key === " " || key === "space" || key === "spacebar" || key === "enter") {
        if (!m.thawed && dMitts < 2.5) {
          if (c.fuel > 0) {
            m.thawed = true;
            m.thawTick = frame;
            m.state = "toTree";
            m.cd = 0;
            m.target = -1;
            say(n, "Mitts is thawed! They're heading out to gather wood.", "good");
          } else {
            say(n, "The fire is out — thaw Mitts beside a burning campfire.", "warn");
          }
        } else if (dFire < 2.75) {
          stokeOrUpgrade();
        } else if (dPond < 2.95) {
          if (n.fishCd > 0) {
            say(n, "The line is still in the ice… wait a moment.", "info");
          } else {
            n.food += 1;
            n.fishCd = 30;
            n.icicleTick = frame;
            say(n, "Caught a fish through the ice! +1 Food.", "good");
            p.yaw = Math.atan2(POND.x - p.x, POND.z - p.z);
          }
        } else {
          say(n, "Nothing to use here. Try the campfire, Mitts, or the frozen pond.", "info");
        }
      } else if (key === "1" || key === "numpad1") build("fence", "1");
      else if (key === "2" || key === "numpad2") build("watchtower", "2");
      else if (key === "3" || key === "numpad3") build("brazier", "3");
      else if (key === "4" || key === "numpad4") build("cabin", "4");
      else if (key === "e") {
        if (n.eatCd > 0) continue;
        if (n.food > 0 && p.hunger < 98) {
          n.food -= 1;
          p.hunger = Math.min(100, p.hunger + 34);
          p.warmth = Math.min(100, p.warmth + 4);
          n.eatCd = 20;
          say(n, "Dude ate some fish. +34 Hunger.", "good");
        } else if (n.food <= 0) {
          say(n, "No food left! Fish at the frozen pond with SPACE.", "warn");
        } else {
          say(n, "Dude isn't hungry right now.", "info");
        }
      }
    }

    // ---- watchtower shoots real 3D arrows ----------------------------------
    const tower = findBuilding(n, "watchtower");
    if (tower) {
      tower.cooldown = Math.max(0, tower.cooldown - 1);
      if (tower.cooldown <= 0 && n.enemies.length > 0) {
        let best = null, bestD = 13.5;
        for (const e of n.enemies) {
          if (e.hp <= 0) continue;
          const d = dist(e.x, e.z, tower.x, tower.z);
          if (d < bestD) { bestD = d; best = e; }
        }
        if (best) {
          const id = n.nextId++;
          n.arrows.push({
            id, sx: tower.x, sy: 3.55, sz: tower.z, tx: best.x, tz: best.z,
            t: 0, dur: 18 + Math.round(bestD * 0.55), dmg: 26, target: best.id,
          });
          tower.cooldown = 34;
          tower.lastShot = frame;
          p.focusX = best.x; p.focusZ = best.z;
        }
      }
    }

    for (const a of n.arrows) {
      a.t += 1;
      if (a.t >= a.dur) {
        const e = n.enemies.find((q) => q.id === a.target);
        if (e && e.hp > 0) { e.hp -= a.dmg; e.hitTick = frame; }
      }
    }
    n.arrows = n.arrows.filter((a) => a.t < a.dur);

    // ---- enemies ------------------------------------------------------------
    if (n.phase === "night" && n.spawned < n.waveSize) {
      n.spawnTimer -= 1;
      if (n.spawnTimer <= 0) {
        const wave = n.nextSpawnKind || waveForDay(n.day);
        const kind = wave[n.spawned % wave.length];
        spawnEnemy(n, kind, n.spawned, frame, n.day);
        n.spawned += 1;
        n.spawnTimer = 4 + (n.spawned % 2) * 2;
      }
    }

    const bm = n.bloodMoon;
    const speedMult = bm ? 1.1 : 1;
    const dmgMult = bm ? 1.15 : 1;
    for (const e of n.enemies) {
      if (e.hp <= 0) continue;
      const st = ENEMY_STATS[e.kind];
      e.cd = Math.max(0, e.cd - 1);
      if (e.attackTick !== undefined && frame - e.attackTick > 10) e.moving = false;
      let dx = p.x - e.x, dz = p.z - e.z;
      const d = Math.hypot(dx, dz) || 1;
      dx /= d; dz /= d;
      if (e.kind === "wolf" && d > st.stop + 0.8) {
        const w = Math.sin(frame * 0.085 + e.id * 1.3) * 0.32;
        const ox = dx - dz * w, oz = dz + dx * w;
        const ol = Math.hypot(ox, oz) || 1;
        dx = ox / ol; dz = oz / ol;
      }
      const stop = st.stop + (e.kind === "wolf" ? Math.sin(frame * 0.11 + e.id) * 0.06 : 0);
      if (d > stop) {
        const sp = st.speed * speedMult * (e.kind === "wolf" ? (d > 4.5 ? 1.15 : 0.9) : 1);
        e.x += dx * sp;
        e.z += dz * sp;
        e.yaw = Math.atan2(dx, dz);
        e.walk += sp * 11;
        e.moving = true;
      } else {
        e.yaw = Math.atan2(dx, dz);
        e.moving = false;
        if (e.cd <= 0 && p.invuln <= 0) {
          p.hp -= st.dmg * dmgMult;
          p.hitTick = frame;
          e.cd = st.cd;
          e.attackTick = frame;
          e.moving = false;
        }
      }
      // keep enemies from stacking on the exact same spot
      for (const o of n.enemies) {
        if (o === e || o.hp <= 0) continue;
        const ox = e.x - o.x, oz = e.z - o.z;
        const od = Math.hypot(ox, oz);
        const minD = (e.kind === "wolf" ? 0.55 : 0.8);
        if (od > 0.001 && od < minD) {
          e.x += (ox / od) * (minD - od) * 0.25;
          e.z += (oz / od) * (minD - od) * 0.25;
        }
      }
    }

    // ---- reap defeated enemies ---------------------------------------------
    if (n.enemies.some((e) => e.hp <= 0)) {
      for (const e of n.enemies) {
        if (e.hp > 0) continue;
        n.kills += 1;
        if (e.kind === "alpha") {
          say(n, "The BLOOD ALPHA is slain! The crimson night howls in retreat.", "good");
          if (n.bossId === e.id) n.bossId = -1;
        } else if (e.kind === "bear") {
          say(n, "A snow bear crashes into the drifts!", "good");
        } else {
          say(n, "A frost wolf is driven back into the pines.", "good");
        }
      }
      n.enemies = n.enemies.filter((e) => e.hp > 0);
    }

    // ---- warmth, hunger, health --------------------------------------------
    const nearFire = c.fuel > 0 && dFire < 3.25 + 0.28 * c.level;
    let heat = 0;
    if (nearFire) heat += 0.18 + 0.018 * c.level;
    else if (c.fuel > 0 && dFire < 10.5) heat += 0.012;
    const brazier = findBuilding(n, "brazier");
    if (brazier && dist(p.x, p.z, brazier.x, brazier.z) < 3.3) heat += 0.05;
    const cabin = findBuilding(n, "cabin");
    if (cabin && dist(p.x, p.z, cabin.x, cabin.z) < 2.7) heat += 0.04;
    const coldDrain = (n.phase === "night" ? 0.034 : 0.016) + (bm ? 0.012 : 0);
    p.warmth = Math.max(0, Math.min(100, p.warmth + heat - coldDrain));
    p.hunger = Math.max(0, p.hunger - (n.phase === "night" ? 0.03 : 0.026));

    if (p.warmth <= 0) p.hp -= 0.045;
    if (p.hunger <= 0) p.hp -= 0.03;
    if (nearFire && p.hunger > 22 && p.warmth > 35 && p.hp > 0 && p.hp < 100) p.hp = Math.min(100, p.hp + 0.045);

    if (p.hp <= 0) {
      p.hp = 72;
      p.warmth = Math.max(p.warmth, 62);
      p.hunger = Math.max(p.hunger, 38);
      p.invuln = 80;
      p.x = 0.35; p.z = 1.75;
      p.hitTick = frame;
      say(n, "Dude collapsed! Mitts dragged him back to the warmth of the fire.", "warn");
    }

    return n;
  }

  const api = {
    DAY, NIGHT, CYCLE, POND, START, MITTS_HOME, TREE_DEFS, ROCK_DEFS, BUILD_SLOTS, BUILD_COSTS,
    UPGRADE_COSTS, LEVEL_NAMES, maxFuel, upgradeCost, canUpgrade, createInitial, step, demoHeld, demoPresses,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.DudeWinterCore = api;
})(typeof window !== "undefined" ? window : globalThis);
