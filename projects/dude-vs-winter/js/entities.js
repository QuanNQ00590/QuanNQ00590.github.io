(function () {
  'use strict';

  var root = typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this);
  var DVW = root.DVW = root.DVW || {};
  var Entities = {};
  DVW.Entities = Entities;

  var TWO_PI = Math.PI * 2;
  var EMPTY_LIST = [];
  var entityIdCounter = 0;

  // ---------------------------------------------------------------------------
  // Small shared helpers
  // ---------------------------------------------------------------------------

  function isFiniteNumber(value) {
    return typeof value === 'number' && isFinite(value);
  }

  function num(value, fallback) {
    if (typeof value === 'number' && isFinite(value)) return value;
    if (typeof value === 'string' && value.replace(/\s+/g, '') !== '') {
      var parsed = Number(value);
      if (isFinite(parsed)) return parsed;
    }
    return fallback;
  }

  function firstFinite() {
    for (var i = 0; i < arguments.length; i++) {
      var value = arguments[i];
      if (typeof value === 'number' && isFinite(value)) return value;
      if (typeof value === 'string' && value.replace(/\s+/g, '') !== '') {
        var parsed = Number(value);
        if (isFinite(parsed)) return parsed;
      }
    }
    return undefined;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function normalizeAngle(angle) {
    angle = (angle + Math.PI) % TWO_PI;
    if (angle < 0) angle += TWO_PI;
    return angle - Math.PI;
  }

  function angleDifference(a, b) {
    return normalizeAngle(a - b);
  }

  function distance(a, b) {
    if (!a || !b) return Infinity;
    var dx = num(b.x, 0) - num(a.x, 0);
    var dy = num(b.y, 0) - num(a.y, 0);
    return Math.sqrt(dx * dx + dy * dy);
  }

  function nextEntityId(prefix) {
    entityIdCounter += 1;
    return 'dv_' + (prefix || 'entity') + '_' + entityIdCounter;
  }

  function ensureEntityId(entity, prefix) {
    if (!entity || typeof entity !== 'object') return null;
    if (entity.id !== undefined && entity.id !== null) return entity.id;
    entity.id = nextEntityId(prefix);
    return entity.id;
  }

  function findById(list, id) {
    if (!Array.isArray(list) || id === null || id === undefined) return null;
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item) continue;
      if (item.id === id) return item;
      if (item.id !== undefined && item.id !== null && String(item.id) === String(id)) return item;
    }
    return null;
  }

  function getDvw() {
    return root.DVW || {};
  }

  function getConfig() {
    var dvw = getDvw();
    return (dvw && dvw.CONFIG) || {};
  }

  function getAudio() {
    var dvw = getDvw();
    return dvw && dvw.Audio;
  }

  function getWorld() {
    var dvw = getDvw();
    return dvw && dvw.World;
  }

  function playAudio(name, details) {
    var audio = getAudio();
    if (!audio || !name) return;
    var methods = ['play', 'playSound', 'playSfx', 'sfx'];
    var i;
    for (i = 0; i < methods.length; i++) {
      var fn = audio[methods[i]];
      if (typeof fn === 'function') {
        try {
          fn.call(audio, name, details);
          return;
        } catch (err) { /* try the next available audio API */ }
      }
    }
    var direct = [name, 'play' + name.charAt(0).toUpperCase() + name.slice(1)];
    for (i = 0; i < direct.length; i++) {
      var directFn = audio[direct[i]];
      if (typeof directFn === 'function') {
        try {
          directFn.call(audio, details);
          return;
        } catch (err2) { /* ignore audio failures */ }
      }
    }
  }

  function getFxList(game, kind, create) {
    if (!game) return null;
    var keys = kind === 'particles'
      ? ['particles', 'particleList']
      : ['floatingTexts', 'texts', 'floatTexts', 'floatingText'];
    for (var i = 0; i < keys.length; i++) {
      if (Array.isArray(game[keys[i]])) return game[keys[i]];
    }
    if (create) {
      var canonical = kind === 'particles' ? 'particles' : 'floatingTexts';
      game[canonical] = [];
      return game[canonical];
    }
    return null;
  }

  function triggerShake(game, amount, duration) {
    if (!game) return;
    amount = Math.min(4.5, Math.max(0, num(amount, 0)));
    duration = Math.max(0, num(duration, 0.16));
    if (amount <= 0 || duration <= 0) return;
    if (typeof game.addShake === 'function') {
      try { game.addShake(amount, duration); } catch (err) { /* ignore optional hook */ }
    } else {
      if (game.shake && typeof game.shake === 'object') {
        game.shake.intensity = Math.min(4.5, Math.max(num(game.shake.intensity, num(game.shake.amount, 0)), amount));
        if (typeof game.shake.amount === 'number') game.shake.amount = Math.min(4.5, Math.max(game.shake.amount, amount));
        game.shake.time = Math.max(num(game.shake.time, 0), duration);
      } else {
        game.shake = Math.min(4.5, Math.max(num(game.shake, 0), amount));
      }
      game.shakeTime = Math.max(num(game.shakeTime, 0), duration);
      game.shakeDuration = Math.max(0.01, duration, game.shakeTime);
    }
    if (game.camera && typeof game.camera === 'object') {
      if (typeof game.camera.shake === 'number') {
        game.camera.shake = Math.min(4.5, Math.max(game.camera.shake, amount));
      } else if (game.camera.shake === undefined) {
        game.camera.shake = amount;
      }
      game.camera.shakeTime = Math.max(num(game.camera.shakeTime, 0), duration);
    }
  }

  function getHealth(entity) {
    if (!entity || typeof entity !== 'object') return null;
    if (typeof entity.hp === 'number' && isFinite(entity.hp)) return entity.hp;
    if (typeof entity.health === 'number' && isFinite(entity.health)) return entity.health;
    if (typeof entity.durability === 'number' && isFinite(entity.durability)) return entity.durability;
    if (typeof entity.maxHp === 'number' && isFinite(entity.maxHp)) return entity.maxHp;
    if (typeof entity.maxHealth === 'number' && isFinite(entity.maxHealth)) return entity.maxHealth;
    return null;
  }

  function setEntityHealth(entity, value) {
    if (!entity) return;
    value = Math.max(0, num(value, 0));
    var updated = false;
    var keys = ['hp', 'health', 'durability'];
    for (var i = 0; i < keys.length; i++) {
      if (typeof entity[keys[i]] === 'number') {
        entity[keys[i]] = value;
        updated = true;
      }
    }
    if (!updated) entity.hp = value;
  }

  function isAliveEntity(entity) {
    if (!entity || typeof entity !== 'object') return false;
    if (entity.alive === false || entity.dead === true || entity.destroyed === true || entity.removed === true) {
      return false;
    }
    var state = String(entity.state || '').toUpperCase();
    if (state === 'DEAD' || state === 'DESTROYED' || state === 'STUMP' || state === 'DEPLETED' || state === 'REMOVED') {
      return false;
    }
    var health = getHealth(entity);
    if (health !== null && health <= 0) return false;
    return true;
  }

  function isPlayerAlive(player) {
    if (!player) return false;
    if (player.dead === true || player.alive === false) return false;
    if (typeof player.hp === 'number' && player.hp <= 0) return false;
    return true;
  }

  function ensureInventory(player) {
    if (!player) return null;
    if (!player.inventory || typeof player.inventory !== 'object') player.inventory = {};
    var inventory = player.inventory;
    var keys = ['wood', 'stone', 'meat', 'cooked', 'bait', 'goldfish'];
    for (var i = 0; i < keys.length; i++) {
      inventory[keys[i]] = num(inventory[keys[i]], 0);
    }
    return inventory;
  }

  function addInventoryItem(inventory, key, amount) {
    if (!inventory) return;
    inventory[key] = num(inventory[key], 0) + amount;
  }

  // ---------------------------------------------------------------------------
  // World-aware movement. World integration is optional and defensive so the
  // entities module also works in isolated tests or with a minimal World stub.
  // ---------------------------------------------------------------------------

  function moveEntityTo(game, entity, nx, ny) {
    if (!entity) return false;
    var ox = entity.x;
    var oy = entity.y;
    if (!isFiniteNumber(ox) || !isFiniteNumber(oy) || !isFiniteNumber(nx) || !isFiniteNumber(ny)) {
      return false;
    }
    var dx = nx - ox;
    var dy = ny - oy;
    var stepLength = Math.sqrt(dx * dx + dy * dy);
    if (stepLength <= 0) return false;

    var world = getWorld();
    var gameWorld = game && game.world;
    var moverNames = ['moveEntity', 'moveWithCollision', 'tryMove', 'moveCircle', 'resolveEntityMovement'];
    var movers = [];
    var i;

    if (world) {
      for (i = 0; i < moverNames.length; i++) {
        if (typeof world[moverNames[i]] === 'function') {
          movers.push({ fn: world[moverNames[i]], ctx: world });
        }
      }
    }
    if (gameWorld && gameWorld !== world) {
      for (i = 0; i < moverNames.length; i++) {
        if (typeof gameWorld[moverNames[i]] === 'function') {
          movers.push({ fn: gameWorld[moverNames[i]], ctx: gameWorld });
        }
      }
    }

    for (i = 0; i < movers.length; i++) {
      var mover = movers[i];
      var beforeX = entity.x;
      var beforeY = entity.y;
      try {
        var result = mover.fn.call(mover.ctx, entity, dx, dy, game);
        if (result === false) {
          entity.x = beforeX;
          entity.y = beforeY;
          return false;
        }
        if (result && typeof result === 'object' && isFiniteNumber(result.x) && isFiniteNumber(result.y)) {
          entity.x = result.x;
          entity.y = result.y;
        }
        if (!isFiniteNumber(entity.x) || !isFiniteNumber(entity.y)) {
          entity.x = beforeX;
          entity.y = beforeY;
          continue;
        }
        var movedLength = Math.sqrt((entity.x - ox) * (entity.x - ox) + (entity.y - oy) * (entity.y - oy));
        // If the World method appears to use a different argument convention,
        // reject the huge jump and fall back to another movement path.
        if (movedLength > stepLength * 1.75 + 4) {
          entity.x = beforeX;
          entity.y = beforeY;
          continue;
        }
        if (entity.x === beforeX && entity.y === beforeY &&
            (result === undefined || result === true || result === null)) {
          // Either blocked by the world or unsupported signature; respecting
          // the world's refusal is the safer choice.
          return false;
        }
        return true;
      } catch (err) {
        entity.x = beforeX;
        entity.y = beforeY;
      }
    }

    // Fallback: query a world blocking test when one is provided.
    var blockedFn = null;
    var blockedCtx = null;
    if (world && typeof world.isBlocked === 'function') {
      blockedFn = world.isBlocked;
      blockedCtx = world;
    } else if (gameWorld && typeof gameWorld.isBlocked === 'function') {
      blockedFn = gameWorld.isBlocked;
      blockedCtx = gameWorld;
    }
    if (blockedFn) {
      var radius = num(entity.radius, 14);
      try {
        if (!blockedFn.call(blockedCtx, nx, ny, radius, game)) {
          entity.x = nx;
          entity.y = ny;
          return true;
        }
        if (!blockedFn.call(blockedCtx, nx, oy, radius, game)) {
          entity.x = nx;
          return true;
        }
        if (!blockedFn.call(blockedCtx, ox, ny, radius, game)) {
          entity.y = ny;
          return true;
        }
        return false;
      } catch (err2) { /* fall through to unconstrained movement */ }
    }

    entity.x = nx;
    entity.y = ny;
    return true;
  }

  function moveToward(game, entity, targetX, targetY, speed, dt, stopDistance) {
    if (!entity || !isFiniteNumber(entity.x) || !isFiniteNumber(entity.y)) return 0;
    if (!isFiniteNumber(targetX) || !isFiniteNumber(targetY)) return 0;
    var dx = targetX - entity.x;
    var dy = targetY - entity.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    var stop = Math.max(0, num(stopDistance, 0));
    if (d <= stop + 0.000001) return 0;
    var maxStep = Math.max(0, num(speed, 0)) * Math.max(0, num(dt, 0));
    if (maxStep <= 0) return 0;
    var step = Math.min(maxStep, d - stop);
    if (step <= 0.000001) return 0;
    var ox = entity.x;
    var oy = entity.y;
    moveEntityTo(game, entity, entity.x + (dx / d) * step, entity.y + (dy / d) * step);
    var movedX = entity.x - ox;
    var movedY = entity.y - oy;
    return Math.sqrt(movedX * movedX + movedY * movedY);
  }

  // ---------------------------------------------------------------------------
  // Collection helpers
  // ---------------------------------------------------------------------------

  function getPlayer(game) {
    return game && game.player ? game.player : null;
  }

  function getEnemyList(game) {
    if (!game) return EMPTY_LIST;
    if (Array.isArray(game.enemies)) return game.enemies;
    if (Array.isArray(game.enemyList)) return game.enemyList;
    if (Array.isArray(game.mobs)) return game.mobs;
    if (game.world) {
      if (Array.isArray(game.world.enemies)) return game.world.enemies;
      if (Array.isArray(game.world.enemyList)) return game.world.enemyList;
    }
    return EMPTY_LIST;
  }

  function getTrees(game) {
    if (!game) return EMPTY_LIST;
    if (Array.isArray(game.trees)) return game.trees;
    if (Array.isArray(game.treeList)) return game.treeList;
    if (game.world && Array.isArray(game.world.trees)) return game.world.trees;
    var world = getWorld();
    if (world && Array.isArray(world.trees)) return world.trees;
    return EMPTY_LIST;
  }

  function getRocks(game) {
    if (!game) return EMPTY_LIST;
    if (Array.isArray(game.rocks)) return game.rocks;
    if (Array.isArray(game.rockList)) return game.rockList;
    if (game.world && Array.isArray(game.world.rocks)) return game.world.rocks;
    var world = getWorld();
    if (world && Array.isArray(world.rocks)) return world.rocks;
    return EMPTY_LIST;
  }

  function getProjectiles(game, create) {
    if (!game) return null;
    if (Array.isArray(game.projectiles)) return game.projectiles;
    if (Array.isArray(game.projectileList)) return game.projectileList;
    if (Array.isArray(game.arrows)) return game.arrows;
    if (create) {
      game.projectiles = [];
      return game.projectiles;
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // Entity factories
  // ---------------------------------------------------------------------------

  function createPlayer() {
    return {
      x: 1200,
      y: 1278,
      vx: 0,
      vy: 0,
      radius: 16,
      facingAngle: -1.57,
      hp: 100,
      maxHp: 100,
      warmth: 100,
      maxWarmth: 100,
      hunger: 100,
      maxHunger: 100,
      speed: 210,
      attackDamage: 14,
      gatherSpeed: 1,
      warmthDrainReduction: 0,
      swingTimer: 0,
      swingDuration: 0.24,
      actionCooldown: 0,
      hurtTimer: 0,
      walkPhase: 0,
      upgrades: [],
      inventory: { wood: 8, stone: 4, meat: 1, cooked: 1, bait: 3, goldfish: 0 }
    };
  }

  function createMitts() {
    return {
      x: 1060,
      y: 1165,
      radius: 15,
      frozen: true,
      thawProgress: 0,
      thawRequired: 100,
      task: 'wood',
      state: 'IDLE',
      targetId: null,
      carryType: null,
      carryAmount: 0,
      speed: 145,
      actionTimer: 0,
      walkPhase: 0,
      facingAngle: 0,
      hp: 120,
      maxHp: 120
    };
  }

  // ---------------------------------------------------------------------------
  // Particles and floating text
  // ---------------------------------------------------------------------------

  function spawnParticles(list, x, y, color, count, speed, life) {
    if (!Array.isArray(list)) return [];
    count = Math.max(0, Math.floor(num(count, 8)));
    speed = Math.max(0, num(speed, 110));
    life = Math.max(0, num(life, 0.45));
    color = color || '#ffffff';
    var spawned = [];
    for (var i = 0; i < count; i++) {
      var angle = Math.random() * TWO_PI;
      var magnitude = speed * (0.35 + Math.random() * 0.65);
      var particle = {
        x: num(x, 0),
        y: num(y, 0),
        vx: Math.cos(angle) * magnitude,
        vy: Math.sin(angle) * magnitude,
        life: life,
        maxLife: life,
        color: color,
        size: 2 + Math.random() * 3,
        alpha: 1,
        gravity: 90,
        drag: 0.985
      };
      list.push(particle);
      spawned.push(particle);
    }
    return spawned;
  }

  function spawnFloatingText(list, x, y, text, color) {
    if (!Array.isArray(list)) return null;
    var item = {
      x: num(x, 0),
      y: num(y, 0),
      text: String(text === undefined || text === null ? '' : text),
      color: color || '#ffffff',
      life: 1,
      maxLife: 1,
      vy: -38,
      vx: 0,
      alpha: 1
    };
    list.push(item);
    return item;
  }

  function updateParticlesAndTexts(game, dt) {
    if (!game) return;
    var step = Math.max(0, num(dt, 0));
    var i;

    var particles = getFxList(game, 'particles', false);
    if (particles) {
      for (i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        if (!p) {
          particles.splice(i, 1);
          continue;
        }
        var pLife = num(p.life, 0) - step;
        if (pLife <= 0) {
          particles.splice(i, 1);
          continue;
        }
        var drag = num(p.drag, 1);
        var dragFactor = Math.pow(Math.max(0, drag), step * 60);
        var gravity = num(p.gravity, 0);
        p.x = num(p.x, 0) + num(p.vx, 0) * step;
        p.y = num(p.y, 0) + num(p.vy, 0) * step;
        p.vy = num(p.vy, 0) * dragFactor + gravity * step;
        p.vx = num(p.vx, 0) * dragFactor;
        p.life = pLife;
        var pMax = num(p.maxLife, pLife + step);
        p.alpha = pMax > 0 ? clamp(pLife / pMax, 0, 1) : 0;
      }
    }

    var texts = getFxList(game, 'texts', false);
    if (texts) {
      for (i = texts.length - 1; i >= 0; i--) {
        var t = texts[i];
        if (!t) {
          texts.splice(i, 1);
          continue;
        }
        var tLife = num(t.life, 0) - step;
        if (tLife <= 0) {
          texts.splice(i, 1);
          continue;
        }
        t.x = num(t.x, 0) + num(t.vx, 0) * step;
        t.y = num(t.y, 0) + num(t.vy, -38) * step;
        t.life = tLife;
        var tMax = num(t.maxLife, tLife + step);
        t.alpha = tMax > 0 ? clamp(tLife / tMax, 0, 1) : 0;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Enemy configuration and spawning
  // ---------------------------------------------------------------------------

  var FALLBACK_ENEMIES = {
    rabbit: {
      name: 'Rabbit', hp: 16, speed: 95, radius: 9, damage: 0, hostile: false,
      attackRange: 0, attackCooldown: 1, fleeRadius: 150, drops: { meat: 1 }, color: '#d8c7b0'
    },
    deer: {
      name: 'Deer', hp: 30, speed: 120, radius: 14, damage: 0, hostile: false,
      attackRange: 0, attackCooldown: 1, fleeRadius: 190, drops: { meat: 2 }, color: '#b98255'
    },
    wolf: {
      name: 'Wolf', hp: 55, speed: 150, radius: 15, damage: 9, hostile: true,
      attackRange: 30, attackCooldown: 1, aggroRange: 340, drops: { meat: 1, pelt: 1 }, color: '#7f8c9a'
    },
    bear: {
      name: 'Bear', hp: 140, speed: 105, radius: 25, damage: 18, hostile: true,
      attackRange: 34, attackCooldown: 1.25, aggroRange: 300, drops: { meat: 2, pelt: 1 }, color: '#6b4a2f'
    },
    blood_alpha: {
      name: 'Blood Alpha', hp: 230, speed: 170, radius: 23, damage: 22, hostile: true,
      attackRange: 36, attackCooldown: 0.95, aggroRange: 420,
      drops: { meat: 3, pelt: 2, goldfish: 1 }, color: '#9b1c1c'
    }
  };

  function normalizeEnemyKey(typeId) {
    return String(typeId === undefined || typeId === null ? '' : typeId)
      .trim()
      .toLowerCase()
      .replace(/[\s\-]+/g, '_');
  }

  function defaultHostileForType(typeId) {
    var key = normalizeEnemyKey(typeId);
    if (!key) return false;
    if (/rabbit|deer|prey|critter|animal/.test(key)) return false;
    return /wolf|bear|alpha|boar|boss|enemy|monster|predator|hostile/.test(key);
  }

  function isEnemyDefMatch(def, typeId, key) {
    if (!def || typeof def !== 'object') return false;
    var candidates = [def.id, def.type, def.typeId, def.key, def.name];
    for (var i = 0; i < candidates.length; i++) {
      if (candidates[i] === undefined || candidates[i] === null) continue;
      if (candidates[i] === typeId) return true;
      if (normalizeEnemyKey(candidates[i]) === key) return true;
    }
    return false;
  }

  function findConfigEnemyDef(typeId) {
    var config = getConfig();
    var table = config.ENEMIES || config.enemies || config.ENEMY_TYPES || config.enemyTypes || null;
    if (!table) return null;
    var key = normalizeEnemyKey(typeId);

    if (Array.isArray(table)) {
      for (var i = 0; i < table.length; i++) {
        if (isEnemyDefMatch(table[i], typeId, key)) return table[i];
      }
      return null;
    }

    if (typeof table === 'object') {
      if (Object.prototype.hasOwnProperty.call(table, typeId) && table[typeId] && typeof table[typeId] === 'object') {
        return table[typeId];
      }
      var keys = Object.keys(table);
      for (var k = 0; k < keys.length; k++) {
        var tableKey = keys[k];
        if (normalizeEnemyKey(tableKey) === key && table[tableKey] && typeof table[tableKey] === 'object') {
          return table[tableKey];
        }
      }
      for (var j = 0; j < keys.length; j++) {
        if (isEnemyDefMatch(table[keys[j]], typeId, key)) return table[keys[j]];
      }
    }
    return null;
  }

  function getEnemyDefOrDefault(typeId) {
    var def = findConfigEnemyDef(typeId);
    if (def) return def;
    var key = normalizeEnemyKey(typeId);
    if (FALLBACK_ENEMIES[key]) return FALLBACK_ENEMIES[key];
    if (key === 'alpha') return FALLBACK_ENEMIES.blood_alpha;
    return null;
  }

  function resolveHostileFlag(def, typeId) {
    def = def || {};
    if (typeof def.hostile === 'boolean') return def.hostile;
    if (def.hostile === 1 || def.hostile === 0) return !!def.hostile;
    if (typeof def.aggressive === 'boolean') return def.aggressive;
    if (def.aggressive === 1 || def.aggressive === 0) return !!def.aggressive;
    if (typeof def.isHostile === 'boolean') return def.isHostile;
    if (def.passive === true || def.friendly === true || def.tameable === true) return false;
    var behavior = String(def.behavior || def.ai || def.aiType || '').toLowerCase();
    if (/hostile|aggress|chase|hunt|predator|attack/.test(behavior)) return true;
    if (/passive|prey|flee|wander|herbivore/.test(behavior)) return false;
    return defaultHostileForType(typeId || def.id || def.type || '');
  }

  function isHostileEnemy(enemy) {
    if (!enemy) return false;
    if (enemy.hostile === true) return true;
    if (enemy.hostile === false) return false;
    if (enemy.aggressive === true) return true;
    if (enemy.aggressive === false) return false;
    if (enemy.passive === true) return false;
    var typeId = enemy.typeId || enemy.type || enemy.kind || enemy.configId || enemy.name || '';
    var def = getEnemyDefOrDefault(typeId);
    if (def) {
      if (typeof def.hostile === 'boolean') return def.hostile;
      if (def.hostile === 1 || def.hostile === 0) return !!def.hostile;
      if (typeof def.aggressive === 'boolean') return def.aggressive;
      if (def.aggressive === 1 || def.aggressive === 0) return !!def.aggressive;
      if (typeof def.isHostile === 'boolean') return def.isHostile;
      if (def.passive === true || def.friendly === true) return false;
      var behavior = String(def.behavior || def.ai || def.aiType || '').toLowerCase();
      if (/hostile|aggress|chase|hunt|predator|attack/.test(behavior)) return true;
      if (/passive|prey|flee|wander|herbivore/.test(behavior)) return false;
    }
    return defaultHostileForType(typeId);
  }

  function spawnEnemy(typeId, x, y) {
    typeId = typeId === undefined || typeId === null ? '' : typeId;
    var def = findConfigEnemyDef(typeId);
    var key = normalizeEnemyKey(typeId);
    if (!def) {
      def = FALLBACK_ENEMIES[key] || (key === 'alpha' ? FALLBACK_ENEMIES.blood_alpha : null) || {};
    }

    var hostile = resolveHostileFlag(def, typeId);
    var radius = num(firstFinite(def.radius, def.size, def.hitRadius, def.r), hostile ? 16 : 12);
    var defaultHp = key.indexOf('deer') >= 0 ? 30 : (hostile ? 55 : 18);
    var maxHp = Math.max(1, num(firstFinite(def.hp, def.maxHp, def.health, def.maxHealth), defaultHp));
    var speed = Math.max(0, num(firstFinite(def.speed, def.moveSpeed, def.baseSpeed), hostile ? 130 : 95));
    var damage = Math.max(0, num(firstFinite(def.damage, def.attackDamage, def.attack, def.attackPower), hostile ? 8 : 0));
    var attackRange;
    if (def.attackRange !== undefined || def.range !== undefined || def.reach !== undefined) {
      attackRange = Math.max(0, num(firstFinite(def.attackRange, def.range, def.reach), radius + 24));
    } else {
      attackRange = radius + (hostile ? 24 : 0);
    }
    var attackCooldown = firstFinite(def.attackCooldown, def.cooldown, def.attackDelay);
    if (attackCooldown === undefined) {
      var attackRate = firstFinite(def.attackRate, def.attackSpeed);
      attackCooldown = attackRate !== undefined && attackRate > 0 ? 1 / attackRate : 1;
    }
    if (!(attackCooldown > 0)) attackCooldown = 1;

    var rawDrops = def.drops;
    if (rawDrops === undefined || rawDrops === null) rawDrops = def.drop;
    if (rawDrops === undefined || rawDrops === null) rawDrops = def.loot;
    if (rawDrops === undefined || rawDrops === null) rawDrops = {};

    var canonicalType = def.id || def.type || def.typeId || (key || typeId || 'enemy');
    var enemy = {};
    for (var prop in def) {
      if (Object.prototype.hasOwnProperty.call(def, prop)) enemy[prop] = def[prop];
    }

    var startX = num(x, 0);
    var startY = num(y, 0);

    enemy.id = nextEntityId('enemy');
    enemy.type = typeId || canonicalType;
    enemy.typeId = canonicalType;
    enemy.kind = canonicalType;
    enemy.name = def.name || (key ? key.charAt(0).toUpperCase() + key.slice(1) : 'Enemy');
    enemy.x = startX;
    enemy.y = startY;
    enemy.homeX = startX;
    enemy.homeY = startY;
    enemy.vx = 0;
    enemy.vy = 0;
    enemy.radius = radius;
    enemy.hp = maxHp;
    enemy.maxHp = maxHp;
    enemy.speed = speed;
    enemy.baseSpeed = speed;
    enemy.wanderSpeed = Math.max(0, num(firstFinite(def.wanderSpeed, def.wanderSpeedValue), speed * 0.36));
    enemy.damage = damage;
    enemy.attackDamage = damage;
    enemy.attackRange = attackRange;
    enemy.attackCooldown = attackCooldown;
    enemy.attackTimer = Math.max(0, num(def.attackTimer, 0));
    enemy.aggroRange = Math.max(0, num(firstFinite(def.aggroRange, def.aggroRadius, def.detectRange, def.sightRange), hostile ? 340 : 0));
    enemy.fleeRadius = Math.max(0, num(firstFinite(def.fleeRadius, def.fleeRange, def.scareRadius), key.indexOf('deer') >= 0 ? 190 : 150));
    enemy.hostile = hostile;
    enemy.aggressive = hostile;
    enemy.passive = !hostile;
    enemy.alive = true;
    enemy.dead = false;
    enemy.state = hostile ? 'CHASE' : 'WANDER';
    enemy.targetId = null;
    enemy.targetType = null;
    enemy.blockerId = null;
    enemy.provokedTimer = 0;
    enemy.fleeTimer = 0;
    enemy.fleeAngle = num(def.facingAngle, 0);
    enemy.wanderAngle = Math.random() * TWO_PI;
    enemy.wanderTimer = 0.4 + Math.random() * 1.6;
    enemy.facingAngle = num(def.facingAngle, 0);
    enemy.walkPhase = 0;
    enemy.hurtTimer = 0;
    enemy.hitFlash = 0;
    enemy.hitTimer = 0;
    enemy.hitTime = 0;
    enemy.shakeTimer = 0;
    enemy.shakeTime = 0;
    enemy.drops = rawDrops;

    return enemy;
  }

  // ---------------------------------------------------------------------------
  // Drops
  // ---------------------------------------------------------------------------

  function normalizeDrops(raw) {
    var drops = [];
    if (raw === null || raw === undefined) return drops;

    if (typeof raw === 'string') {
      drops.push({ type: raw, amount: 1, chance: 1 });
      return drops;
    }

    if (Array.isArray(raw)) {
      for (var i = 0; i < raw.length; i++) {
        var entry = raw[i];
        if (entry === null || entry === undefined) continue;
        if (typeof entry === 'string') {
          drops.push({ type: entry, amount: 1, chance: 1 });
          continue;
        }
        if (typeof entry !== 'object') continue;
        var entryType = entry.type || entry.id || entry.item || entry.resource || entry.key || entry.name;
        if (!entryType) continue;
        var entryAmount;
        var min = firstFinite(entry.min, entry.minAmount);
        var max = firstFinite(entry.max, entry.maxAmount);
        if (min !== undefined && max !== undefined && max > min) {
          entryAmount = Math.floor(min + Math.random() * (max - min + 1));
        } else {
          entryAmount = firstFinite(entry.amount, entry.count, entry.quantity, entry.value, min, 1);
        }
        var entryChance = firstFinite(entry.chance, entry.probability, entry.rate, 1);
        drops.push({ type: entryType, amount: entryAmount, chance: entryChance });
      }
      return drops;
    }

    if (typeof raw === 'object') {
      var keys = Object.keys(raw);
      for (var k = 0; k < keys.length; k++) {
        var type = keys[k];
        var value = raw[type];
        if (value === null || value === undefined) continue;
        if (typeof value === 'number') {
          drops.push({ type: type, amount: value, chance: 1 });
        } else if (typeof value === 'string') {
          var parsed = Number(value);
          drops.push({ type: type, amount: isFinite(parsed) ? parsed : 1, chance: 1 });
        } else if (typeof value === 'object' && !Array.isArray(value)) {
          var dMin = firstFinite(value.min, value.minAmount);
          var dMax = firstFinite(value.max, value.maxAmount);
          var amount;
          if (dMin !== undefined && dMax !== undefined && dMax > dMin) {
            amount = Math.floor(dMin + Math.random() * (dMax - dMin + 1));
          } else {
            amount = firstFinite(value.amount, value.count, value.quantity, value.value, dMin, 1);
          }
          var chance = firstFinite(value.chance, value.probability, value.rate, 1);
          drops.push({ type: type, amount: amount, chance: chance });
        }
      }
    }
    return drops;
  }

  function dropsForEnemy(enemy) {
    if (!enemy) return null;
    if (enemy.drops !== undefined && enemy.drops !== null) return enemy.drops;
    if (enemy.drop !== undefined && enemy.drop !== null) return enemy.drop;
    if (enemy.loot !== undefined && enemy.loot !== null) return enemy.loot;
    var def = getEnemyDefOrDefault(enemy.typeId || enemy.type || enemy.kind);
    if (def) {
      if (def.drops !== undefined && def.drops !== null) return def.drops;
      if (def.drop !== undefined && def.drop !== null) return def.drop;
      if (def.loot !== undefined && def.loot !== null) return def.loot;
    }
    return null;
  }

  function grantEnemyDrops(game, enemy) {
    var player = getPlayer(game);
    if (!player || !enemy) return;
    var inventory = ensureInventory(player);
    if (!inventory) return;
    var rawDrops = dropsForEnemy(enemy);
    var drops = normalizeDrops(rawDrops);
    if (!drops.length) return;
    var texts = getFxList(game, 'texts', true);
    var peltWood = 0;
    var peltBait = 0;
    var textRow = 0;
    var baseY = enemy.y - num(enemy.radius, 14) - 18;

    function addText(text, color) {
      spawnFloatingText(texts, enemy.x, baseY - textRow * 18, text, color);
      textRow += 1;
    }

    for (var i = 0; i < drops.length; i++) {
      var drop = drops[i];
      var chance = num(drop.chance, 1);
      if (chance < 1 && Math.random() > chance) continue;
      var amount = Math.floor(num(drop.amount, 1));
      if (!(amount > 0)) continue;
      var type = String(drop.type || '').toLowerCase().replace(/[\s_\-]+/g, '');
      if (type === 'meat' || type === 'rawmeat') {
        addInventoryItem(inventory, 'meat', amount);
        addText('+' + amount + ' Meat', '#fca5a5');
      } else if (type === 'goldfish' || type === 'fish') {
        addInventoryItem(inventory, 'goldfish', amount);
        addText('+' + amount + ' Goldfish', '#fbbf24');
      } else if (type === 'pelt' || type === 'fur' || type === 'hide') {
        for (var p = 0; p < amount; p++) {
          if (Math.random() < 0.5) peltWood += 1;
          else peltBait += 1;
        }
      } else if (type === 'wood') {
        addInventoryItem(inventory, 'wood', amount);
        addText('+' + amount + ' Wood', '#f5c26b');
      } else if (type === 'stone') {
        addInventoryItem(inventory, 'stone', amount);
        addText('+' + amount + ' Stone', '#cbd5e1');
      } else if (type === 'bait') {
        addInventoryItem(inventory, 'bait', amount);
        addText('+' + amount + ' Bait', '#93c5fd');
      } else if (type === 'cooked' || type === 'cookedmeat') {
        addInventoryItem(inventory, 'cooked', amount);
        addText('+' + amount + ' Cooked', '#fdba74');
      } else {
        addInventoryItem(inventory, type, amount);
        addText('+' + amount + ' ' + type.charAt(0).toUpperCase() + type.slice(1), '#e5e7eb');
      }
    }

    if (peltWood > 0) {
      addInventoryItem(inventory, 'wood', peltWood);
      addText('+' + peltWood + ' Wood', '#f5c26b');
    }
    if (peltBait > 0) {
      addInventoryItem(inventory, 'bait', peltBait);
      addText('+' + peltBait + ' Bait', '#93c5fd');
    }
  }

  function killEnemy(game, enemy) {
    if (!enemy || enemy.dead === true) return;
    enemy.alive = false;
    enemy.dead = true;
    enemy.state = 'DEAD';
    setEntityHealth(enemy, 0);
    enemy.targetId = null;
    enemy.blockerId = null;
    spawnParticles(getFxList(game, 'particles', true), enemy.x, enemy.y, enemy.bloodColor || '#ef4444', 16, 180, 0.65);
    triggerShake(game, 4.2, 0.18);
    playAudio('enemyDeath', { type: enemy.typeId || enemy.type || enemy.kind || 'enemy' });
    grantEnemyDrops(game, enemy);
    if (typeof game.onEnemyKilled === 'function') {
      try { game.onEnemyKilled(enemy); } catch (err) { /* ignore optional hook */ }
    }
  }

  function applyEnemyDamage(game, enemy, rawDamage) {
    if (!enemy || !isAliveEntity(enemy)) return false;
    var damage = Math.max(1, Math.round(num(rawDamage, 1)));
    var health = getHealth(enemy);
    if (health === null) health = Math.max(1, num(firstFinite(enemy.maxHp, enemy.maxHealth), 30));
    var newHealth = Math.max(0, health - damage);
    setEntityHealth(enemy, newHealth);
    enemy.hurtTimer = Math.max(num(enemy.hurtTimer, 0), 0.18);
    enemy.hitFlash = 0.18;
    if (newHealth <= 0) killEnemy(game, enemy);
    return true;
  }

  // ---------------------------------------------------------------------------
  // Player automatic action
  // ---------------------------------------------------------------------------

  function getPlayerAutoReach(target, kind) {
    var config = getConfig();
    var playerCfg = config.PLAYER || {};
    var base = firstFinite(
      playerCfg.attackRange,
      playerCfg.autoAttackRange,
      playerCfg.autoRange,
      playerCfg.reach,
      playerCfg.interactRange,
      config.PLAYER_ATTACK_RANGE,
      58
    );
    if (kind === 'tree') {
      var treeCfg = config.TREES || config.TREE || {};
      base = firstFinite(treeCfg.chopRange, treeCfg.interactRange, treeCfg.harvestRange, base);
    } else if (kind === 'rock') {
      var rockCfg = config.ROCKS || config.ROCK || {};
      base = firstFinite(rockCfg.mineRange, rockCfg.interactRange, rockCfg.harvestRange, base);
    }
    return Math.max(0, num(base, 58)) + num(target && target.radius, 0);
  }

  function getPlayerFacingHalfArc() {
    var config = getConfig();
    var playerCfg = config.PLAYER || {};
    var arc = firstFinite(
      playerCfg.autoAimArc,
      playerCfg.facingArc,
      playerCfg.facingCone,
      playerCfg.attackArc,
      config.FACING_ARC,
      Math.PI * 0.5
    );
    arc = Math.max(0, num(arc, Math.PI * 0.5));
    if (arc > Math.PI) arc = Math.PI;
    return arc;
  }

  function isInPlayerAutoRangeAndFacing(player, target, kind) {
    if (!player || !target) return false;
    var dx = num(target.x, 0) - num(player.x, 0);
    var dy = num(target.y, 0) - num(player.y, 0);
    var d = Math.sqrt(dx * dx + dy * dy);
    var reach = getPlayerAutoReach(target, kind);
    if (d > reach + 0.0001) return false;
    if (d > 0.0001) {
      var facing = num(player.facingAngle, -1.57);
      var targetAngle = Math.atan2(dy, dx);
      var halfArc = getPlayerFacingHalfArc();
      if (Math.abs(angleDifference(targetAngle, facing)) > halfArc + 0.0001) return false;
    }
    return true;
  }

  function findAutoTarget(game, player) {
    if (!player) return null;
    var enemies = getEnemyList(game);
    var trees = getTrees(game);
    var rocks = getRocks(game);
    var i;

    var nearestHostile = null;
    var nearestHostileDist = Infinity;
    var nearestPrey = null;
    var nearestPreyDist = Infinity;

    for (i = 0; i < enemies.length; i++) {
      var enemy = enemies[i];
      if (!enemy || !isAliveEntity(enemy)) continue;
      var harmful = isHostileEnemy(enemy);
      if (!isInPlayerAutoRangeAndFacing(player, enemy, 'enemy')) continue;
      var ed = distance(player, enemy);
      if (harmful) {
        if (ed < nearestHostileDist) {
          nearestHostileDist = ed;
          nearestHostile = enemy;
        }
      } else if (ed < nearestPreyDist) {
        nearestPreyDist = ed;
        nearestPrey = enemy;
      }
    }

    if (nearestHostile) return { kind: 'enemy', target: nearestHostile };
    if (nearestPrey) return { kind: 'enemy', target: nearestPrey };

    var nearestNode = null;
    var nearestNodeKind = null;
    var nearestNodeDist = Infinity;

    for (i = 0; i < trees.length; i++) {
      var tree = trees[i];
      if (!tree || !isAliveEntity(tree)) continue;
      if (!isInPlayerAutoRangeAndFacing(player, tree, 'tree')) continue;
      var td = distance(player, tree);
      if (td < nearestNodeDist) {
        nearestNodeDist = td;
        nearestNode = tree;
        nearestNodeKind = 'tree';
      }
    }
    for (i = 0; i < rocks.length; i++) {
      var rock = rocks[i];
      if (!rock || !isAliveEntity(rock)) continue;
      if (!isInPlayerAutoRangeAndFacing(player, rock, 'rock')) continue;
      var rd = distance(player, rock);
      if (rd < nearestNodeDist) {
        nearestNodeDist = rd;
        nearestNode = rock;
        nearestNodeKind = 'rock';
      }
    }

    if (nearestNode) return { kind: nearestNodeKind, target: nearestNode };
    return null;
  }

  function applyResourceDamage(game, node, rawDamage, kind, source) {
    if (!node || !isAliveEntity(node)) return false;
    var damage = Math.max(1, Math.round(num(rawDamage, 14)));
    var health = getHealth(node);
    var killed = false;

    if (health !== null) {
      var newHealth = Math.max(0, health - damage);
      setEntityHealth(node, newHealth);
      if (newHealth <= 0) {
        node.alive = false;
        node.dead = true;
        killed = true;
      }
    }

    var radius = num(node.radius, kind === 'tree' ? 26 : 20);
    var hitX = node.x;
    var hitY = node.y;
    if (source && isFiniteNumber(source.x) && isFiniteNumber(source.y)) {
      var dx = node.x - source.x;
      var dy = node.y - source.y;
      var dl = Math.sqrt(dx * dx + dy * dy) || 1;
      hitX = node.x - (dx / dl) * radius * 0.45;
      hitY = node.y - (dy / dl) * radius * 0.45;
    }
    var color = kind === 'tree'
      ? (node.particleColor || node.woodColor || '#a16207')
      : (node.particleColor || node.rockColor || '#9ca3af');
    spawnParticles(getFxList(game, 'particles', true), hitX, hitY, color, kind === 'tree' ? 10 : 8, 125, 0.5);
    // No screen shake for routine chops/mining; only the node itself shudders.
    // A tiny screen nudge fires only when a tree falls or a rock breaks.
    if (killed) triggerShake(game, 1.8, 0.10);
    node.shake = Math.max(num(node.shake, 0), 1.2);
    node.shakeTime = 0.16;
    node.shakeTimer = 0.16;
    node.hitTimer = 0.16;
    node.hitFlash = 0.16;
    playAudio(kind === 'tree' ? 'chop' : 'mine', { x: node.x, y: node.y, amount: damage });
    return true;
  }

  function playerChopTree(game, player, tree) {
    if (!tree || !isAliveEntity(tree)) return false;
    var damage = Math.max(1, Math.round(num(player.attackDamage, 14)));
    if (!applyResourceDamage(game, tree, damage, 'tree', player)) return false;
    var inventory = ensureInventory(player);
    if (!inventory) return true;

    var woodGain = 2 + Math.floor(Math.random() * 3);
    addInventoryItem(inventory, 'wood', woodGain);
    var texts = getFxList(game, 'texts', true);
    spawnFloatingText(
      texts,
      tree.x,
      tree.y - num(tree.radius, 26) - 10,
      '+' + woodGain + ' Wood',
      '#f5c26b'
    );

    if (Math.random() < 0.2) {
      addInventoryItem(inventory, 'bait', 1);
      spawnFloatingText(
        texts,
        tree.x + 14,
        tree.y - num(tree.radius, 26) - 28,
        '+1 Bait',
        '#93c5fd'
      );
    }
    return true;
  }

  function playerMineRock(game, player, rock) {
    if (!rock || !isAliveEntity(rock)) return false;
    var damage = Math.max(1, Math.round(num(player.attackDamage, 14)));
    if (!applyResourceDamage(game, rock, damage, 'rock', player)) return false;
    var inventory = ensureInventory(player);
    if (!inventory) return true;

    var stoneGain = 2 + Math.floor(Math.random() * 3);
    addInventoryItem(inventory, 'stone', stoneGain);
    spawnFloatingText(
      getFxList(game, 'texts', true),
      rock.x,
      rock.y - num(rock.radius, 20) - 10,
      '+' + stoneGain + ' Stone',
      '#e2e8f0'
    );
    return true;
  }

  function playerHitEnemy(game, player, enemy) {
    if (!enemy || !isAliveEntity(enemy)) return false;
    var damage = Math.max(1, Math.round(num(player.attackDamage, 14)));
    var angle = Math.atan2(enemy.y - player.y, enemy.x - player.x);
    var enemyRadius = num(enemy.radius, 13);
    var hitX = enemy.x - Math.cos(angle) * enemyRadius * 0.4;
    var hitY = enemy.y - Math.sin(angle) * enemyRadius * 0.4;
    var wasHostile = isHostileEnemy(enemy);

    if (!applyEnemyDamage(game, enemy, damage)) return false;

    spawnParticles(getFxList(game, 'particles', true), hitX, hitY, '#ef4444', 9, 140, 0.45);
    spawnFloatingText(
      getFxList(game, 'texts', true),
      enemy.x,
      enemy.y - enemyRadius - 14,
      '-' + damage,
      '#ffe08a'
    );
    triggerShake(game, enemy.dead ? 4.2 : 2.5, 0.16);
    playAudio('hit', { enemy: enemy.typeId || enemy.type || enemy.kind, damage: damage, source: 'player' });

    if (isAliveEntity(enemy)) {
      if (wasHostile) {
        enemy.provokedTimer = Math.max(num(enemy.provokedTimer, 0), 6);
        enemy.targetId = 'player';
        enemy.targetType = 'player';
      } else {
        enemy.fleeTimer = Math.max(num(enemy.fleeTimer, 0), 3);
        enemy.fleeAngle = angle;
      }
    }
    return true;
  }

  function updatePlayerAutoAction(game, dt) {
    if (!game) return false;
    var player = game.player;
    if (!player) return false;
    var step = Math.max(0, num(dt, 0));

    player.swingTimer = Math.max(0, num(player.swingTimer, 0) - step);
    player.actionCooldown = Math.max(0, num(player.actionCooldown, 0) - step);
    if (num(player.hurtTimer, 0) > 0) {
      player.hurtTimer = Math.max(0, num(player.hurtTimer, 0) - step);
    }

    if (!isPlayerAlive(player)) return false;
    if (num(player.actionCooldown, 0) > 0) return false;

    var pick = findAutoTarget(game, player);
    if (!pick) return false;

    var duration = firstFinite(player.swingDuration, (getConfig().PLAYER || {}).swingDuration, 0.24);
    if (!(duration > 0)) duration = 0.24;
    player.swingDuration = duration;
    player.swingTimer = duration;
    player.actionCooldown = duration;

    if (pick.kind === 'enemy') {
      playerHitEnemy(game, player, pick.target);
    } else if (pick.kind === 'tree') {
      playerChopTree(game, player, pick.target);
    } else if (pick.kind === 'rock') {
      playerMineRock(game, player, pick.target);
    }
    return true;
  }

  // ---------------------------------------------------------------------------
  // Campfires and Mitts
  // ---------------------------------------------------------------------------

  function isCampfireActive(fire) {
    if (!fire || typeof fire !== 'object') return false;
    if (fire.alive === false || fire.dead === true || fire.destroyed === true) return false;
    if (fire.extinguished === true || fire.lit === false || fire.active === false) return false;
    if (typeof fire.fuel === 'number' && fire.fuel <= 0) return false;
    if (typeof fire.hp === 'number' && fire.hp <= 0) return false;
    return true;
  }

  function isCampfireUsable(fire) {
    if (!fire || typeof fire !== 'object') return false;
    if (fire.alive === false || fire.dead === true || fire.destroyed === true) return false;
    if (typeof fire.hp === 'number' && fire.hp <= 0) return false;
    return true;
  }

  function getCampfireCandidates(game) {
    var candidates = [];
    function add(fire) {
      if (fire && typeof fire === 'object' && isFiniteNumber(fire.x) && isFiniteNumber(fire.y)) {
        if (candidates.indexOf(fire) < 0) candidates.push(fire);
      }
    }
    if (!game) return candidates;
    if (Array.isArray(game.campfires)) {
      for (var i = 0; i < game.campfires.length; i++) add(game.campfires[i]);
    }
    if (game.campfire) add(game.campfire);
    if (game.fire) add(game.fire);
    if (game.base) {
      if (Array.isArray(game.base.campfires)) {
        for (var b = 0; b < game.base.campfires.length; b++) add(game.base.campfires[b]);
      }
      if (game.base.campfire) add(game.base.campfire);
    }
    if (game.world) {
      if (Array.isArray(game.world.campfires)) {
        for (var w = 0; w < game.world.campfires.length; w++) add(game.world.campfires[w]);
      }
      if (game.world.campfire) add(game.world.campfire);
    }
    if (!candidates.length) {
      var config = getConfig();
      if (config.CAMPFIRE && isFiniteNumber(config.CAMPFIRE.x) && isFiniteNumber(config.CAMPFIRE.y)) {
        add(config.CAMPFIRE);
      }
    }
    return candidates;
  }

  function findCampfire(game, reference, activeOnly) {
    var candidates = getCampfireCandidates(game);
    if (!candidates.length) return null;
    var usable = [];
    var active = [];
    for (var i = 0; i < candidates.length; i++) {
      if (isCampfireUsable(candidates[i])) usable.push(candidates[i]);
      if (isCampfireActive(candidates[i])) active.push(candidates[i]);
    }
    var pool = active.length ? active : (activeOnly ? [] : usable);
    if (!pool.length) return null;
    if (!reference || !isFiniteNumber(reference.x) || !isFiniteNumber(reference.y)) return pool[0];
    var best = pool[0];
    var bestDistance = distance(reference, best);
    for (var j = 1; j < pool.length; j++) {
      var d = distance(reference, pool[j]);
      if (d < bestDistance) {
        bestDistance = d;
        best = pool[j];
      }
    }
    return best;
  }

  function getCampfireReach(mitts, fire) {
    var config = getConfig();
    var mittsCfg = config.MITTS || {};
    var gap = firstFinite(mittsCfg.campfireRange, mittsCfg.depositRange, 14);
    return num(mitts && mitts.radius, 15) + num(fire && fire.radius, 26) + Math.max(0, num(gap, 14));
  }

  function onMittsThawed(game, mitts) {
    mitts.state = 'IDLE';
    mitts.targetId = null;
    var texts = getFxList(game, 'texts', true);
    spawnParticles(getFxList(game, 'particles', true), mitts.x, mitts.y, '#bae6fd', 16, 120, 0.75);
    spawnFloatingText(texts, mitts.x, mitts.y - num(mitts.radius, 15) - 22, 'Mitts thawed!', '#93c5fd');
    playAudio('thaw', { x: mitts.x, y: mitts.y });
    if (typeof game.onMittsThawed === 'function') {
      try { game.onMittsThawed(mitts); } catch (err) { /* ignore optional hook */ }
    }
  }

  function depositMittsCarry(game, mitts) {
    var type = mitts.carryType;
    var amount = Math.floor(num(mitts.carryAmount, 0));
    if (type && amount > 0) {
      var player = getPlayer(game);
      if (player) {
        var inventory = ensureInventory(player);
        if (inventory) addInventoryItem(inventory, type, amount);
      }
      var label = type === 'wood' ? 'Wood' : (type === 'stone' ? 'Stone' : type.charAt(0).toUpperCase() + type.slice(1));
      var color = type === 'wood' ? '#f5c26b' : (type === 'stone' ? '#e2e8f0' : '#e5e7eb');
      spawnFloatingText(
        getFxList(game, 'texts', true),
        mitts.x,
        mitts.y - num(mitts.radius, 15) - 24,
        '+' + amount + ' ' + label,
        color
      );
      playAudio('collect', { type: type, amount: amount, source: 'mitts' });
      if (typeof game.onMittsDeposit === 'function') {
        try { game.onMittsDeposit(mitts, type, amount); } catch (err) { /* ignore optional hook */ }
      }
    }
    mitts.carryType = null;
    mitts.carryAmount = 0;
    mitts.targetId = null;
    mitts.state = 'IDLE';
    mitts.actionTimer = 0;
  }

  function updateMittsReturn(game, mitts, dt) {
    var fire = findCampfire(game, mitts, false);
    if (!fire) {
      mitts.state = 'RETURNING';
      return;
    }
    var reach = getCampfireReach(mitts, fire);
    var d = distance(mitts, fire);
    mitts.facingAngle = Math.atan2(fire.y - mitts.y, fire.x - mitts.x);
    if (d > reach) {
      var moved = moveToward(game, mitts, fire.x, fire.y, num(mitts.speed, 145), dt, reach);
      if (moved > 0) mitts.walkPhase = num(mitts.walkPhase, 0) + moved * 0.085;
      if (distance(mitts, fire) > reach + 0.5) return;
    }
    depositMittsCarry(game, mitts);
  }

  function updateMittsIdle(game, mitts, dt) {
    var fire = findCampfire(game, mitts, false);
    mitts.state = 'IDLE';
    mitts.targetId = null;
    mitts._patrolPoint = null;
    mitts._patrolPause = 0;
    if (!fire) return;

    var config = getConfig();
    var mittsCfg = config.MITTS || {};
    var gap = firstFinite(mittsCfg.warmDistance, mittsCfg.warmRange, 24);
    var warmReach = num(mitts.radius, 15) + num(fire.radius, 26) + Math.max(0, num(gap, 24));
    var d = distance(mitts, fire);
    if (d > warmReach) {
      var moved = moveToward(game, mitts, fire.x, fire.y, num(mitts.speed, 145) * 0.85, dt, warmReach);
      if (moved > 0) mitts.walkPhase = num(mitts.walkPhase, 0) + moved * 0.085;
    }
    if (distance(mitts, fire) > 0.001) {
      mitts.facingAngle = Math.atan2(fire.y - mitts.y, fire.x - mitts.x);
    }
  }

  function getMittsGatherReach(mitts, target, type) {
    var mittsCfg = getConfig().MITTS || {};
    var base;
    if (type === 'wood') {
      base = firstFinite(mittsCfg.chopRange, mittsCfg.woodRange, mittsCfg.workRange, mittsCfg.gatherRange, mittsCfg.interactRange, 20);
    } else {
      base = firstFinite(mittsCfg.mineRange, mittsCfg.stoneRange, mittsCfg.workRange, mittsCfg.gatherRange, mittsCfg.interactRange, 20);
    }
    return num(mitts.radius, 15) + num(target && target.radius, 24) + Math.max(0, num(base, 20));
  }

  function mittsGatherStrike(game, mitts, target, type) {
    var mittsCfg = getConfig().MITTS || {};
    var interval;
    if (type === 'wood') {
      interval = firstFinite(mittsCfg.chopInterval, mittsCfg.workInterval, mittsCfg.actionInterval, 0.7);
    } else {
      interval = firstFinite(mittsCfg.mineInterval, mittsCfg.workInterval, mittsCfg.actionInterval, 0.7);
    }
    mitts.actionTimer = Math.max(0.05, num(interval, 0.7));

    var damage;
    if (type === 'wood') {
      damage = firstFinite(mittsCfg.chopDamage, mittsCfg.gatherDamage, mittsCfg.workDamage, 12);
    } else {
      damage = firstFinite(mittsCfg.mineDamage, mittsCfg.gatherDamage, mittsCfg.workDamage, 12);
    }
    var didHit = applyResourceDamage(game, target, num(damage, 12), type === 'wood' ? 'tree' : 'rock', mitts);
    if (!didHit) {
      mitts.state = 'IDLE';
      mitts.targetId = null;
      return;
    }

    var yieldPerStrike = Math.max(1, num(firstFinite(mittsCfg.gatherYield, mittsCfg.yieldPerStrike), 2));
    mitts.carryType = type;
    mitts.carryAmount = num(mitts.carryAmount, 0) + yieldPerStrike;

    var capacity = Math.max(1, num(firstFinite(mittsCfg.carryCapacity, mittsCfg.capacity), 6));
    if (!isAliveEntity(target) || mitts.carryAmount >= capacity) {
      mitts.state = 'RETURNING';
    }
  }

  function updateMittsGather(game, mitts, dt, type) {
    var nodes = type === 'wood' ? getTrees(game) : getRocks(game);
    var target = mitts.targetId !== null && mitts.targetId !== undefined
      ? findById(nodes, mitts.targetId)
      : null;
    if (target && !isAliveEntity(target)) target = null;

    if (!target && mitts.state === 'WORKING') {
      mitts.targetId = null;
      if (num(mitts.carryAmount, 0) > 0) {
        mitts.state = 'RETURNING';
        updateMittsReturn(game, mitts, dt);
      } else {
        mitts.state = 'IDLE';
        updateMittsIdle(game, mitts, dt);
      }
      return;
    }

    if (!target) {
      var best = null;
      var bestDistance = Infinity;
      for (var i = 0; i < nodes.length; i++) {
        var node = nodes[i];
        if (!node || !isAliveEntity(node)) continue;
        var nd = distance(mitts, node);
        if (nd < bestDistance) {
          bestDistance = nd;
          best = node;
        }
      }
      if (!best) {
        mitts.targetId = null;
        if (num(mitts.carryAmount, 0) > 0) {
          mitts.state = 'RETURNING';
          updateMittsReturn(game, mitts, dt);
          return;
        }
        mitts.state = 'IDLE';
        updateMittsIdle(game, mitts, dt);
        return;
      }
      target = best;
      mitts.targetId = ensureEntityId(target, type === 'wood' ? 'tree' : 'rock');
      mitts.state = 'MOVING';
      mitts.actionTimer = 0;
    }

    var reach = getMittsGatherReach(mitts, target, type);
    var d = distance(mitts, target);
    mitts.facingAngle = Math.atan2(target.y - mitts.y, target.x - mitts.x);

    if (d > reach + 2) {
      if (mitts.state !== 'MOVING') {
        mitts.state = 'MOVING';
        mitts.actionTimer = 0;
      }
      var moved = moveToward(game, mitts, target.x, target.y, num(mitts.speed, 145), dt, reach);
      if (moved > 0) mitts.walkPhase = num(mitts.walkPhase, 0) + moved * 0.085;
      d = distance(mitts, target);
      if (d > reach) return;
      mitts.state = 'WORKING';
      mitts.actionTimer = 0;
    } else if (mitts.state !== 'WORKING') {
      mitts.state = 'WORKING';
      mitts.actionTimer = 0;
    }

    if (num(mitts.actionTimer, 0) > 0) return;
    mittsGatherStrike(game, mitts, target, type);
  }

  function findNearestHostile(game, fromX, fromY, range, anchor) {
    var enemies = getEnemyList(game);
    var best = null;
    var bestDistance = Infinity;
    var hasAnchor = anchor && isFiniteNumber(anchor.x) && isFiniteNumber(anchor.y);
    for (var i = 0; i < enemies.length; i++) {
      var enemy = enemies[i];
      if (!enemy || !isAliveEntity(enemy) || !isHostileEnemy(enemy)) continue;
      if (!isFiniteNumber(enemy.x) || !isFiniteNumber(enemy.y)) continue;
      var ex = enemy.x - fromX;
      var ey = enemy.y - fromY;
      var d = Math.sqrt(ex * ex + ey * ey);
      var enemyRadius = num(enemy.radius, 14);
      var nearMitts = d <= range + enemyRadius;
      var nearAnchor = false;
      if (hasAnchor) {
        var ax = enemy.x - anchor.x;
        var ay = enemy.y - anchor.y;
        var ad = Math.sqrt(ax * ax + ay * ay);
        nearAnchor = ad <= range + enemyRadius + num(anchor.radius, 0);
      }
      if (!nearMitts && !nearAnchor) continue;
      if (d < bestDistance) {
        bestDistance = d;
        best = enemy;
      }
    }
    return best;
  }

  function mittsAttackEnemy(game, mitts, enemy, rawDamage) {
    if (!enemy || !isAliveEntity(enemy)) return false;
    var damage = Math.max(1, Math.round(num(rawDamage, 10)));
    var angle = Math.atan2(enemy.y - mitts.y, enemy.x - mitts.x);
    var enemyRadius = num(enemy.radius, 14);
    if (!applyEnemyDamage(game, enemy, damage)) return false;

    spawnParticles(
      getFxList(game, 'particles', true),
      enemy.x - Math.cos(angle) * enemyRadius * 0.4,
      enemy.y - Math.sin(angle) * enemyRadius * 0.4,
      '#ef4444',
      7,
      130,
      0.4
    );
    spawnFloatingText(
      getFxList(game, 'texts', true),
      enemy.x,
      enemy.y - enemyRadius - 13,
      '-' + damage,
      '#fde68a'
    );
    triggerShake(game, enemy.dead ? 4.0 : 2.5, 0.14);
    playAudio('hit', { enemy: enemy.typeId || enemy.type || enemy.kind, damage: damage, source: 'mitts' });

    if (isAliveEntity(enemy)) {
      enemy.provokedTimer = Math.max(num(enemy.provokedTimer, 0), 6);
      enemy.targetId = 'player';
      enemy.targetType = 'player';
    } else if (mitts.targetId !== null && enemy.id === mitts.targetId) {
      mitts.targetId = null;
    }
    return true;
  }

  function updateMittsDefend(game, mitts, dt) {
    var config = getConfig();
    var mittsCfg = config.MITTS || {};
    var anchor = findCampfire(game, mitts, false);
    var defendRange = Math.max(0, num(firstFinite(mittsCfg.defendRange, mittsCfg.defendRadius, config.DEFEND_RANGE), 380));

    var enemy = findNearestHostile(game, mitts.x, mitts.y, defendRange, anchor);
    if (enemy) {
      mitts.targetId = ensureEntityId(enemy, 'enemy');
      var reach = num(mitts.radius, 15) + num(enemy.radius, 14) +
        Math.max(0, num(firstFinite(mittsCfg.attackRange, mittsCfg.attackReach, 16), 16));
      var d = distance(mitts, enemy);
      mitts.facingAngle = Math.atan2(enemy.y - mitts.y, enemy.x - mitts.x);

      if (d > reach) {
        mitts.state = 'CHASE';
        var chaseMultiplier = firstFinite(mittsCfg.defendChaseMultiplier, mittsCfg.chaseSpeedMultiplier, 1.05);
        var moved = moveToward(game, mitts, enemy.x, enemy.y, num(mitts.speed, 145) * Math.max(0.1, num(chaseMultiplier, 1.05)), dt, reach);
        if (moved > 0) mitts.walkPhase = num(mitts.walkPhase, 0) + moved * 0.085;
        d = distance(mitts, enemy);
        if (d > reach + 0.5) return;
      }

      mitts.state = 'ATTACKING';
      if (num(mitts.actionTimer, 0) > 0) return;

      var cooldown = Math.max(0.05, num(firstFinite(mittsCfg.attackCooldown, mittsCfg.defendCooldown, mittsCfg.actionInterval), 0.75));
      var damage = firstFinite(mittsCfg.attackDamage, mittsCfg.damage, mittsCfg.defendDamage, 10);
      mitts.actionTimer = cooldown;
      mittsAttackEnemy(game, mitts, enemy, num(damage, 10));
      if (!isAliveEntity(enemy)) {
        mitts.targetId = null;
        mitts.state = 'PATROL';
      }
      return;
    }

    if (mitts.state !== 'PATROL') {
      mitts.targetId = null;
      mitts.state = 'PATROL';
    }

    var center = anchor && isFiniteNumber(anchor.x) && isFiniteNumber(anchor.y)
      ? anchor
      : { x: mitts.x, y: mitts.y, radius: 0 };
    var anchorRadius = num(center.radius, 0);
    var patrolRadius = Math.max(0, num(firstFinite(mittsCfg.patrolRadius, mittsCfg.defendPatrolRadius), 90));

    if (num(mitts._patrolPause, 0) > 0) {
      mitts._patrolPause = Math.max(0, mitts._patrolPause - dt);
      if (mitts._patrolPause > 0) return;
    }

    if (!mitts._patrolPoint || !isFiniteNumber(mitts._patrolPoint.x) || !isFiniteNumber(mitts._patrolPoint.y)) {
      var patrolAngle = Math.random() * TWO_PI;
      var patrolDistance = anchorRadius + 26 + Math.random() * (patrolRadius + 24);
      mitts._patrolPoint = {
        x: center.x + Math.cos(patrolAngle) * patrolDistance,
        y: center.y + Math.sin(patrolAngle) * patrolDistance
      };
    }

    var pd = distance(mitts, mitts._patrolPoint);
    if (pd > 8) {
      var patrolSpeed = num(mitts.speed, 145) * Math.max(0.1, num(firstFinite(mittsCfg.patrolSpeedMultiplier, mittsCfg.patrolSpeed), 0.62));
      var pMoved = moveToward(game, mitts, mitts._patrolPoint.x, mitts._patrolPoint.y, patrolSpeed, dt, 6);
      if (pMoved > 0) mitts.walkPhase = num(mitts.walkPhase, 0) + pMoved * 0.085;
      mitts.facingAngle = Math.atan2(mitts._patrolPoint.y - mitts.y, mitts._patrolPoint.x - mitts.x);
    } else {
      mitts._patrolPoint = null;
      mitts._patrolPause = 0.4 + Math.random() * 1.2;
      if (anchor) mitts.facingAngle = Math.atan2(center.y - mitts.y, center.x - mitts.x);
    }
  }

  function updateMitts(game, dt) {
    if (!game) return;
    var mitts = game.mitts;
    if (!mitts) return;
    var step = Math.max(0, num(dt, 0));

    if (num(mitts.hp, 1) <= 0) {
      mitts.state = 'DEAD';
      return;
    }

    // A frozen Mitts is dormant. Thaw progress is normally driven by the game
    // (warming near a campfire); completing the required progress also releases
    // the frozen flag here for convenience.
    if (mitts.frozen) {
      var required = Math.max(0, num(mitts.thawRequired, 100));
      var progress = num(mitts.thawProgress, 0);
      if (required <= 0) {
        mitts.thawProgress = 0;
        mitts.frozen = false;
        onMittsThawed(game, mitts);
      } else if (progress >= required) {
        mitts.thawProgress = required;
        mitts.frozen = false;
        onMittsThawed(game, mitts);
      } else {
        return;
      }
    }

    if (typeof mitts.actionTimer !== 'number') mitts.actionTimer = 0;
    if (mitts.actionTimer > 0) mitts.actionTimer = Math.max(0, mitts.actionTimer - step);
    if (typeof mitts.walkPhase !== 'number') mitts.walkPhase = 0;
    if (typeof mitts.facingAngle !== 'number') mitts.facingAngle = 0;

    var task = String(mitts.task || 'idle').trim().toLowerCase();
    if (task !== 'wood' && task !== 'stone' && task !== 'defend' && task !== 'idle') task = 'idle';

    var previousTask = mitts._activeTask;
    if (previousTask && previousTask !== task) {
      mitts._patrolPoint = null;
      mitts._patrolPause = 0;
      if (mitts.state === 'MOVING' || mitts.state === 'WORKING' || mitts.state === 'PATROL' ||
          mitts.state === 'CHASE' || mitts.state === 'ATTACKING') {
        if (num(mitts.carryAmount, 0) > 0 && mitts.carryType) {
          mitts.state = 'RETURNING';
        } else {
          mitts.state = 'IDLE';
          mitts.targetId = null;
          mitts.actionTimer = 0;
        }
      }
    }
    mitts._activeTask = task;

    var carrying = mitts.carryType && num(mitts.carryAmount, 0) > 0;
    if (carrying && mitts.state === 'RETURNING') {
      updateMittsReturn(game, mitts, step);
      return;
    }
    // Carrying while not actively working (task switch, interrupted action)
    // means the load should be delivered before starting anything else.
    if (carrying && mitts.state !== 'WORKING') {
      mitts.state = 'RETURNING';
      updateMittsReturn(game, mitts, step);
      return;
    }

    if (task === 'defend') {
      updateMittsDefend(game, mitts, step);
    } else if (task === 'wood' || task === 'stone') {
      updateMittsGather(game, mitts, step, task);
    } else {
      updateMittsIdle(game, mitts, step);
    }
  }

  // ---------------------------------------------------------------------------
  // Enemy AI
  // ---------------------------------------------------------------------------

  function getBlockingStructures(game) {
    if (!game) return EMPTY_LIST;
    var found = [];
    var sources = [game];
    if (game.world) sources.push(game.world);
    var keys = ['fences', 'walls', 'buildings', 'structures', 'barricades', 'defenses', 'blocks'];
    var campfires = [];
    if (Array.isArray(game.campfires)) campfires = game.campfires.slice();
    if (game.campfire) campfires.push(game.campfire);
    if (game.world) {
      if (Array.isArray(game.world.campfires)) campfires = campfires.concat(game.world.campfires);
      if (game.world.campfire) campfires.push(game.world.campfire);
    }

    for (var s = 0; s < sources.length; s++) {
      var source = sources[s];
      if (!source) continue;
      for (var k = 0; k < keys.length; k++) {
        var list = source[keys[k]];
        if (!Array.isArray(list)) continue;
        for (var i = 0; i < list.length; i++) {
          var item = list[i];
          if (!item || typeof item !== 'object') continue;
          if (found.indexOf(item) >= 0) continue;
          if (item === game.campfire || campfires.indexOf(item) >= 0 || item.isCampfire === true) continue;
          var type = String(item.type || item.kind || item.structureType || item.category || '').toLowerCase();
          if (type.indexOf('campfire') >= 0 || type === 'fire' || type === 'watchtower' && item.blocksMovement === false) continue;
          if (item.blocksMovement === false || item.blocking === false || item.isBlocking === false ||
              item.solid === false || item.walkable === true) continue;
          if (item.built === false || item.constructed === false || item.complete === false ||
              item.underConstruction === true) continue;
          if (!isAliveEntity(item)) continue;
          found.push(item);
        }
      }
    }
    return found;
  }

  function findBlockingStructure(game, enemy, target) {
    var world = getWorld();
    if (world) {
      var hooks = ['findBlockingStructure', 'findBlocker', 'getBlockingStructureBetween'];
      for (var h = 0; h < hooks.length; h++) {
        if (typeof world[hooks[h]] !== 'function') continue;
        try {
          var hookResult = world[hooks[h]](game, enemy, target);
          if (hookResult && typeof hookResult === 'object' && isFiniteNumber(hookResult.x) && isFiniteNumber(hookResult.y)) {
            return hookResult;
          }
        } catch (err) { /* ignore optional World hook */ }
      }
    }

    var structures = getBlockingStructures(game);
    if (!structures.length) return null;

    var enemyRadius = num(enemy.radius, 14);
    var attackRange = Math.max(0, num(firstFinite(enemy.attackRange, enemy.range, enemy.reach), enemyRadius + 24));
    var dx = num(target.x, 0) - num(enemy.x, 0);
    var dy = num(target.y, 0) - num(enemy.y, 0);
    var total = Math.sqrt(dx * dx + dy * dy);
    if (total < 0.0001) return null;
    var ux = dx / total;
    var uy = dy / total;
    var targetRadius = num(target.radius, 16);
    var speed = num(enemy.speed, 100);
    var best = null;
    var bestDistance = Infinity;

    for (var i = 0; i < structures.length; i++) {
      var structure = structures[i];
      if (!isFiniteNumber(structure.x) || !isFiniteNumber(structure.y)) continue;
      var br = Math.max(6, num(firstFinite(structure.radius, structure.size, structure.hitRadius), 18));
      var bx = structure.x - enemy.x;
      var by = structure.y - enemy.y;
      var distToBlocker = Math.sqrt(bx * bx + by * by);
      var along = bx * ux + by * uy;
      var perp = Math.abs(bx * uy - by * ux);
      var contact = enemyRadius + br + attackRange + 6;

      // The structure must lie ahead and before the blocking target edge.
      if (along <= -br) continue;
      if (along - br > total - targetRadius + 4) continue;

      var withinContact = distToBlocker <= contact;
      var lookahead = Math.min(total + br, contact + 70 + speed * 0.35);
      var inCorridor = along <= lookahead + br && perp <= enemyRadius + br + 4;
      if (!withinContact && !inCorridor) continue;

      if (distToBlocker < bestDistance) {
        bestDistance = distToBlocker;
        best = structure;
      }
    }
    return best;
  }

  function chooseHostileTarget(game, enemy) {
    var player = getPlayer(game);
    var playerAlive = isPlayerAlive(player) && isFiniteNumber(player.x) && isFiniteNumber(player.y);
    var fire = findCampfire(game, enemy, true);
    var fireAlive = fire && isCampfireActive(fire);
    var playerDistance = playerAlive ? distance(enemy, player) : Infinity;
    var fireDistance = fireAlive ? distance(enemy, fire) : Infinity;
    var aggroRange = Math.max(0, num(firstFinite(enemy.aggroRange, enemy.aggroRadius, enemy.detectRange), 340));
    var provoked = num(enemy.provokedTimer, 0) > 0;

    if (playerAlive && (provoked || playerDistance <= aggroRange || !fireAlive)) {
      return { target: player, type: 'player' };
    }
    if (fireAlive) return { target: fire, type: 'campfire' };
    if (playerAlive) return { target: player, type: 'player' };
    return null;
  }

  function damagePlayerByEnemy(game, player, enemy) {
    if (!isPlayerAlive(player)) return;
    var raw = firstFinite(enemy.damage, enemy.attackDamage, enemy.attack, 8);
    var damage = Math.max(1, Math.round(num(raw, 8)));
    player.hp = Math.max(0, num(player.hp, 100) - damage);
    player.hurtTimer = Math.max(num(player.hurtTimer, 0), 0.35);
    var radius = num(player.radius, 16);

    spawnParticles(getFxList(game, 'particles', true), player.x, player.y, '#ef4444', 10, 140, 0.5);
    spawnFloatingText(
      getFxList(game, 'texts', true),
      player.x,
      player.y - radius - 16,
      '-' + damage,
      '#ff6b6b'
    );
    triggerShake(game, 3.8, 0.18);
    playAudio('hurt', { damage: damage, enemy: enemy.typeId || enemy.type || enemy.kind });
    if (typeof game.onPlayerHurt === 'function') {
      try { game.onPlayerHurt(damage, enemy); } catch (err) { /* ignore optional hook */ }
    }
    if (player.hp <= 0) {
      player.hurtTimer = Math.max(num(player.hurtTimer, 0), 0.6);
      spawnFloatingText(
        getFxList(game, 'texts', true),
        player.x,
        player.y - radius - 36,
        'Down!',
        '#ff6b6b'
      );
      playAudio('playerDeath');
      if (typeof game.onPlayerDeath === 'function') {
        try { game.onPlayerDeath(enemy); } catch (err2) { /* ignore optional hook */ }
      }
    }
  }

  function destroyStructure(game, structure, kind) {
    if (!structure) return;
    structure.alive = false;
    structure.dead = true;
    structure.destroyed = true;
    structure.blocking = false;
    structure.isBlocking = false;
    if (structure.blocksMovement !== undefined) structure.blocksMovement = false;
    if (kind === 'campfire') {
      structure.lit = false;
      structure.extinguished = true;
    }
    var radius = num(structure.radius, kind === 'campfire' ? 28 : 20);
    var color = kind === 'campfire' ? '#fb923c' : '#d6c2a1';
    spawnParticles(getFxList(game, 'particles', true), structure.x, structure.y, color, 22, 190, 0.8);
    triggerShake(game, 4.2, 0.18);
    playAudio(kind === 'campfire' ? 'campfireDestroyed' : 'structureDestroyed', {
      type: structure.type || structure.kind || kind
    });
    spawnFloatingText(
      getFxList(game, 'texts', true),
      structure.x,
      structure.y - radius - 16,
      kind === 'campfire' ? 'Campfire destroyed!' : 'Destroyed!',
      '#fca5a5'
    );
    if (typeof game.onStructureDestroyed === 'function') {
      try { game.onStructureDestroyed(structure, kind); } catch (err) { /* ignore optional hook */ }
    }
    if (kind === 'campfire' && typeof game.onCampfireDestroyed === 'function') {
      try { game.onCampfireDestroyed(structure); } catch (err2) { /* ignore optional hook */ }
    }
  }

  function attackStructureByEnemy(game, enemy, structure) {
    if (!structure || !isAliveEntity(structure)) return;
    var damage = Math.max(1, Math.round(num(firstFinite(enemy.damage, enemy.attackDamage, enemy.attack), 8)));
    var health = getHealth(structure);
    var destroyed = false;

    if (health !== null) {
      var newHealth = Math.max(0, health - damage);
      setEntityHealth(structure, newHealth);
      destroyed = newHealth <= 0;
    } else {
      var handled = false;
      var world = getWorld();
      if (world && typeof world.damageStructure === 'function') {
        try {
          var worldResult = world.damageStructure(structure, damage, game, enemy);
          handled = worldResult !== false && worldResult !== undefined && worldResult !== null;
        } catch (err) { /* ignore optional World hook */ }
      }
      if (!handled && typeof game.damageStructure === 'function') {
        try {
          var gameResult = game.damageStructure(structure, damage, enemy);
          handled = gameResult !== false && gameResult !== undefined && gameResult !== null;
        } catch (err2) { /* ignore optional hook */ }
      }
      destroyed = !isAliveEntity(structure) || structure.destroyed === true || structure.alive === false;
    }

    var radius = num(structure.radius, 18);
    spawnParticles(
      getFxList(game, 'particles', true),
      structure.x,
      structure.y - radius * 0.3,
      structure.hitColor || '#d6c2a1',
      8,
      110,
      0.45
    );
    spawnFloatingText(
      getFxList(game, 'texts', true),
      structure.x,
      structure.y - radius - 10,
      '-' + damage,
      '#fca5a5'
    );
    triggerShake(game, 2.5, 0.14);
    playAudio('hit', { structure: structure.type || structure.kind, damage: damage, source: 'enemy' });

    if (destroyed) destroyStructure(game, structure, 'structure');
  }

  function attackCampfireByEnemy(game, enemy, fire) {
    if (!fire || !isCampfireActive(fire)) return;
    var damage = Math.max(1, Math.round(num(firstFinite(enemy.damage, enemy.attackDamage, enemy.attack), 8)));
    var health = getHealth(fire);
    var destroyed = false;

    if (health !== null) {
      var newHealth = Math.max(0, health - damage);
      setEntityHealth(fire, newHealth);
      destroyed = newHealth <= 0;
    } else if (typeof game.damageCampfire === 'function') {
      try {
        var result = game.damageCampfire(damage, enemy, fire);
        destroyed = result === true || !isCampfireActive(fire);
      } catch (err) { /* ignore optional hook */ }
    } else {
      var world = getWorld();
      if (world && typeof world.damageStructure === 'function') {
        try {
          world.damageStructure(fire, damage, game, enemy);
          destroyed = !isCampfireActive(fire);
        } catch (err2) { /* ignore optional World hook */ }
      }
    }

    var radius = num(fire.radius, 28);
    spawnParticles(getFxList(game, 'particles', true), fire.x, fire.y - 4, '#fb923c', 8, 105, 0.45);
    spawnFloatingText(
      getFxList(game, 'texts', true),
      fire.x,
      fire.y - radius - 10,
      '-' + damage,
      '#fdba74'
    );
    triggerShake(game, 3.2, 0.14);
    playAudio('hit', { structure: 'campfire', damage: damage, source: 'enemy' });

    if (destroyed) destroyStructure(game, fire, 'campfire');
  }

  function performEnemyAttack(game, enemy, chosen, blocker) {
    if (blocker) {
      if (isAliveEntity(blocker)) attackStructureByEnemy(game, enemy, blocker);
      return;
    }
    if (!chosen) return;
    if (chosen.type === 'player') {
      if (isPlayerAlive(chosen.target)) damagePlayerByEnemy(game, chosen.target, enemy);
    } else if (chosen.type === 'campfire') {
      if (isCampfireActive(chosen.target)) attackCampfireByEnemy(game, enemy, chosen.target);
    }
  }

  function updateHostileEnemy(game, enemy, dt) {
    var chosen = chooseHostileTarget(game, enemy);
    if (!chosen) {
      enemy.state = 'IDLE';
      enemy.targetId = null;
      enemy.blockerId = null;
      return;
    }

    var target = chosen.target;
    var enemyRadius = num(enemy.radius, 14);
    var targetRadius = num(target.radius, chosen.type === 'campfire' ? 28 : 16);
    var attackRange = Math.max(0, num(firstFinite(enemy.attackRange, enemy.range, enemy.reach), enemyRadius + 24));
    var directReach = attackRange + targetRadius;
    var directDistance = distance(enemy, target);

    // When the target is already in reach, hit it directly. Otherwise see if a
    // fence/wall/building is physically blocking the path first.
    var blocker = null;
    if (directDistance > directReach) {
      blocker = findBlockingStructure(game, enemy, target);
      if (blocker && blocker !== target) {
        var blockerRadius = num(firstFinite(blocker.radius, blocker.size, blocker.hitRadius), 18);
        targetRadius = blockerRadius;
      } else {
        blocker = null;
      }
    }
    var attackTarget = blocker || target;
    var reach = attackRange + targetRadius;

    if (blocker) {
      enemy.targetType = 'structure';
      enemy.targetId = ensureEntityId(blocker, 'structure');
      enemy.blockerId = enemy.targetId;
    } else if (chosen.type === 'player') {
      enemy.targetType = 'player';
      enemy.targetId = target.id !== undefined && target.id !== null ? target.id : 'player';
      enemy.blockerId = null;
    } else {
      enemy.targetType = 'campfire';
      enemy.targetId = ensureEntityId(target, 'campfire');
      enemy.blockerId = null;
    }

    var dx = attackTarget.x - enemy.x;
    var dy = attackTarget.y - enemy.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    enemy.facingAngle = Math.atan2(dy, dx);
    var cooldown = Math.max(0.05, num(firstFinite(enemy.attackCooldown, enemy.cooldown), 1));

    if (d <= reach) {
      enemy.state = 'ATTACK';
      if (num(enemy.attackTimer, 0) <= 0) {
        enemy.attackTimer = cooldown;
        performEnemyAttack(game, enemy, chosen, blocker);
      }
      return;
    }

    enemy.state = 'CHASE';
    var speed = Math.max(0, num(firstFinite(enemy.chaseSpeed, enemy.speed, enemy.moveSpeed), 100));
    var moved = moveToward(game, enemy, attackTarget.x, attackTarget.y, speed, dt, reach);
    if (moved > 0) enemy.walkPhase = num(enemy.walkPhase, 0) + moved * 0.08;

    // Large dt or a very short distance can bring the enemy into reach within
    // the same update, so perform the strike immediately when appropriate.
    var ndx = attackTarget.x - enemy.x;
    var ndy = attackTarget.y - enemy.y;
    if (Math.sqrt(ndx * ndx + ndy * ndy) <= reach + 0.001) {
      enemy.state = 'ATTACK';
      if (num(enemy.attackTimer, 0) <= 0) {
        enemy.attackTimer = cooldown;
        performEnemyAttack(game, enemy, chosen, blocker);
      }
    }
  }

  function updatePreyEnemy(game, enemy, dt) {
    var player = getPlayer(game);
    var playerAlive = isPlayerAlive(player) && isFiniteNumber(player.x) && isFiniteNumber(player.y);
    var typeId = enemy.typeId || enemy.type || enemy.kind || '';
    var def = getEnemyDefOrDefault(typeId);
    var defaultFlee = /deer/i.test(String(typeId)) ? 190 : 150;
    var fleeRadius = Math.max(0, num(firstFinite(enemy.fleeRadius, enemy.fleeRange, def && def.fleeRadius, def && def.fleeRange), defaultFlee));

    if (num(enemy.fleeTimer, 0) > 0) {
      enemy.fleeTimer = Math.max(0, num(enemy.fleeTimer, 0) - dt);
    }

    var nearPlayer = false;
    var dx = 0;
    var dy = 0;
    var d = 0;
    if (playerAlive) {
      dx = enemy.x - player.x;
      dy = enemy.y - player.y;
      d = Math.sqrt(dx * dx + dy * dy);
      if (d <= fleeRadius) nearPlayer = true;
    }

    var fleeing = false;
    var fx = 0;
    var fy = 0;

    if (nearPlayer) {
      if (d > 0.0001) {
        fx = dx / d;
        fy = dy / d;
      } else {
        var fallbackAngle = num(enemy.fleeAngle, num(enemy.facingAngle, 0));
        fx = Math.cos(fallbackAngle);
        fy = Math.sin(fallbackAngle);
      }
      enemy.fleeAngle = Math.atan2(fy, fx);
      enemy.fleeTimer = Math.max(num(enemy.fleeTimer, 0), 0.2);
      fleeing = true;
    } else if (num(enemy.fleeTimer, 0) > 0 && isFiniteNumber(enemy.fleeAngle)) {
      fx = Math.cos(enemy.fleeAngle);
      fy = Math.sin(enemy.fleeAngle);
      fleeing = true;
    }

    if (fleeing) {
      enemy.state = 'FLEE';
      enemy.facingAngle = Math.atan2(fy, fx);
      var beforeX = enemy.x;
      var beforeY = enemy.y;
      var fleeMoved = moveToward(
        game,
        enemy,
        enemy.x + fx * 2000,
        enemy.y + fy * 2000,
        Math.max(0, num(enemy.speed, 95)),
        dt,
        0
      );
      if (fleeMoved > 0) {
        enemy.walkPhase = num(enemy.walkPhase, 0) + fleeMoved * 0.085;
      } else if (enemy.x === beforeX && enemy.y === beforeY && dt > 0) {
        enemy.fleeAngle = normalizeAngle(num(enemy.fleeAngle, 0) + Math.PI * 0.35);
      }
      return;
    }

    enemy.state = 'WANDER';
    if (!isFiniteNumber(enemy.wanderTimer)) enemy.wanderTimer = 0.4 + Math.random() * 1.6;
    enemy.wanderTimer -= dt;

    var homeX = num(enemy.homeX, enemy.x);
    var homeY = num(enemy.homeY, enemy.y);
    var hx = enemy.x - homeX;
    var hy = enemy.y - homeY;
    var homeDistance = Math.sqrt(hx * hx + hy * hy);
    var wanderRadius = Math.max(20, num(firstFinite(enemy.wanderRadius, def && def.wanderRadius), 220));

    if (enemy.wanderTimer <= 0 || !isFiniteNumber(enemy.wanderAngle)) {
      if (homeDistance > wanderRadius) {
        enemy.wanderAngle = Math.atan2(homeY - enemy.y, homeX - enemy.x) + (Math.random() - 0.5) * 0.6;
      } else {
        enemy.wanderAngle = Math.random() * TWO_PI;
      }
      enemy.wanderTimer = Math.max(0.4, num(firstFinite(enemy.wanderInterval, def && def.wanderInterval), 1.3)) + Math.random() * 1.8;
    }

    var wanderSpeed = Math.max(0, num(firstFinite(enemy.wanderSpeed, def && def.wanderSpeed), num(enemy.speed, 95) * 0.36));
    var wanderAngle = enemy.wanderAngle;
    var beforeWanderX = enemy.x;
    var beforeWanderY = enemy.y;
    var moved = moveToward(
      game,
      enemy,
      enemy.x + Math.cos(wanderAngle) * 300,
      enemy.y + Math.sin(wanderAngle) * 300,
      wanderSpeed,
      dt,
      0
    );
    if (moved > 0) {
      enemy.walkPhase = num(enemy.walkPhase, 0) + moved * 0.085;
      enemy.facingAngle = wanderAngle;
    } else if (enemy.x === beforeWanderX && enemy.y === beforeWanderY && wanderSpeed > 0 && dt > 0) {
      // Bumped into a boundary or obstacle; pick another direction soon.
      enemy.wanderTimer = 0;
      enemy.wanderAngle = Math.random() * TWO_PI;
    }
  }

  function updateEnemies(game, dt) {
    if (!game) return;
    var enemies = getEnemyList(game);
    if (!Array.isArray(enemies) || !enemies.length) return;
    var step = Math.max(0, num(dt, 0));

    for (var i = 0; i < enemies.length; i++) {
      var enemy = enemies[i];
      if (!enemy) continue;

      // Decay all hit/shake timers every frame, even on dead or idle entities.
      var timerKeys = ['attackTimer', 'hurtTimer', 'hitFlash', 'provokedTimer', 'hitTimer', 'hitTime', 'shakeTimer', 'shakeTime'];
      for (var tk = 0; tk < timerKeys.length; tk++) {
        var key = timerKeys[tk];
        if (!isFiniteNumber(enemy[key])) enemy[key] = 0;
        else if (enemy[key] > 0) enemy[key] = Math.max(0, enemy[key] - step);
      }
      if (!isAliveEntity(enemy)) continue;
      if (!isFiniteNumber(enemy.x) || !isFiniteNumber(enemy.y)) continue;

      if (!isFiniteNumber(enemy.vx)) enemy.vx = 0;
      if (!isFiniteNumber(enemy.vy)) enemy.vy = 0;
      if (!isFiniteNumber(enemy.radius)) enemy.radius = num(firstFinite(enemy.size, enemy.hitRadius), 14);
      if (!isFiniteNumber(enemy.speed)) enemy.speed = Math.max(0, num(firstFinite(enemy.moveSpeed, enemy.baseSpeed), 100));
      if (!isFiniteNumber(enemy.walkPhase)) enemy.walkPhase = 0;
      if (!isFiniteNumber(enemy.facingAngle)) enemy.facingAngle = 0;

      if (isHostileEnemy(enemy)) {
        updateHostileEnemy(game, enemy, step);
      } else {
        updatePreyEnemy(game, enemy, step);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Watchtowers and arrows
  // ---------------------------------------------------------------------------

  function getTowerList(game) {
    if (!game) return EMPTY_LIST;
    var result = [];

    function addArray(list) {
      if (!Array.isArray(list)) return;
      for (var i = 0; i < list.length; i++) {
        var item = list[i];
        if (item && typeof item === 'object' && result.indexOf(item) < 0) result.push(item);
      }
    }

    addArray(game.watchtowers);
    addArray(game.towers);
    addArray(game.watchTowers);
    addArray(game.towerList);
    if (game.watchtower) addArray([game.watchtower]);
    if (game.tower) addArray([game.tower]);
    if (game.world) {
      addArray(game.world.watchtowers);
      addArray(game.world.towers);
      addArray(game.world.watchTowers);
    }

    var extraLists = [game.buildings, game.structures, game.world && game.world.buildings, game.world && game.world.structures];
    for (var l = 0; l < extraLists.length; l++) {
      var list = extraLists[l];
      if (!Array.isArray(list)) continue;
      for (var j = 0; j < list.length; j++) {
        var building = list[j];
        if (!building || typeof building !== 'object') continue;
        var type = String(building.type || building.kind || building.structureType || '').toLowerCase();
        if (type.indexOf('tower') >= 0 && result.indexOf(building) < 0) result.push(building);
      }
    }
    return result;
  }

  function isTowerOperational(tower) {
    if (!tower || typeof tower !== 'object') return false;
    if (!isAliveEntity(tower)) return false;
    if (tower.built === false || tower.constructed === false || tower.complete === false ||
        tower.underConstruction === true || tower.enabled === false) return false;
    return true;
  }

  var TOWER_TIMER_KEYS = ['cooldownTimer', 'attackTimer', 'fireTimer', 'shootTimer', 'reloadTimer'];

  function readTowerTimer(tower) {
    for (var i = 0; i < TOWER_TIMER_KEYS.length; i++) {
      var key = TOWER_TIMER_KEYS[i];
      if (typeof tower[key] === 'number' && isFinite(tower[key])) return tower[key];
    }
    return 0;
  }

  function writeTowerTimer(tower, value) {
    var keys = TOWER_TIMER_KEYS;
    var found = false;
    for (var i = 0; i < keys.length; i++) {
      if (typeof tower[keys[i]] === 'number') {
        tower[keys[i]] = value;
        found = true;
      }
    }
    if (!found) tower.cooldownTimer = value;
  }

  function resolveTowerCooldown(tower, towerCfg) {
    var explicit = firstFinite(
      tower.fireCooldown,
      tower.attackCooldown,
      tower.shootCooldown,
      tower.reloadTime,
      tower.cooldownTime,
      towerCfg.fireCooldown,
      towerCfg.attackCooldown,
      towerCfg.shootCooldown,
      towerCfg.reloadTime,
      towerCfg.cooldownTime
    );
    if (explicit !== undefined && explicit > 0) return explicit;
    var rate = firstFinite(
      tower.fireRate,
      tower.attacksPerSecond,
      tower.shotsPerSecond,
      towerCfg.fireRate,
      towerCfg.attacksPerSecond,
      towerCfg.shotsPerSecond
    );
    if (rate !== undefined && rate > 0) return 1 / rate;
    var cooldown = firstFinite(tower.cooldown, towerCfg.cooldown, 1);
    return cooldown > 0 ? cooldown : 1;
  }

  function findNearestHostileInRange(game, x, y, range) {
    var enemies = getEnemyList(game);
    var best = null;
    var bestDistance = Infinity;
    for (var i = 0; i < enemies.length; i++) {
      var enemy = enemies[i];
      if (!enemy || !isAliveEntity(enemy) || !isHostileEnemy(enemy)) continue;
      if (!isFiniteNumber(enemy.x) || !isFiniteNumber(enemy.y)) continue;
      var dx = enemy.x - x;
      var dy = enemy.y - y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d > range + num(enemy.radius, 0)) continue;
      if (d < bestDistance) {
        bestDistance = d;
        best = enemy;
      }
    }
    return best;
  }

  function createArrow(game, tower, target, towerCfg) {
    var config = getConfig();
    var arrowCfg = config.ARROW || config.ARROWS || {};
    var range = Math.max(0, num(firstFinite(tower.range, tower.attackRange, towerCfg.range, towerCfg.attackRange), 330));
    var damage = Math.max(1, num(firstFinite(tower.damage, tower.attackDamage, towerCfg.damage, towerCfg.attackDamage), 12));
    var arrowSpeed = Math.max(1, num(firstFinite(
      tower.arrowSpeed,
      tower.projectileSpeed,
      towerCfg.arrowSpeed,
      towerCfg.projectileSpeed,
      arrowCfg.speed
    ), 470));
    var arrowLife = Math.max(0.1, num(firstFinite(tower.arrowLife, arrowCfg.life, towerCfg.arrowLife), 2.6));
    var angle = Math.atan2(target.y - tower.y, target.x - tower.x);
    var offset = num(tower.radius, 22) + 8;
    var startX = tower.x + Math.cos(angle) * offset;
    var startY = tower.y + Math.sin(angle) * offset;
    var arrow = {
      x: startX,
      y: startY,
      vx: Math.cos(angle) * arrowSpeed,
      vy: Math.sin(angle) * arrowSpeed,
      speed: arrowSpeed,
      angle: angle,
      radius: Math.max(1, num(firstFinite(arrowCfg.radius, towerCfg.arrowRadius), 4)),
      damage: damage,
      life: arrowLife,
      maxLife: arrowLife,
      type: 'arrow',
      owner: 'tower',
      source: 'tower',
      friendly: true,
      hostile: false,
      target: target,
      targetId: ensureEntityId(target, 'enemy'),
      towerId: tower.id !== undefined && tower.id !== null ? tower.id : null,
      color: arrowCfg.color || '#fde68a',
      alive: true,
      dead: false,
      range: range
    };
    return arrow;
  }

  function updateWatchtowers(game, towers, projectiles, dt) {
    var config = getConfig();
    var towerCfg = config.TOWER || config.TOWERS || config.WATCHTOWER || {};

    for (var i = 0; i < towers.length; i++) {
      var tower = towers[i];
      if (!isTowerOperational(tower)) continue;
      if (!isFiniteNumber(tower.x) || !isFiniteNumber(tower.y)) continue;

      var timer = Math.max(0, num(readTowerTimer(tower), 0));
      if (timer > 0) {
        timer = Math.max(0, timer - dt);
        writeTowerTimer(tower, timer);
        if (timer > 0) {
          tower.state = 'RELOAD';
          continue;
        }
      }

      var range = Math.max(0, num(firstFinite(tower.range, tower.attackRange, towerCfg.range, towerCfg.attackRange), 330));
      var target = findNearestHostileInRange(game, tower.x, tower.y, range);
      if (!target) {
        tower.targetId = null;
        tower.state = 'IDLE';
        continue;
      }

      tower.targetId = ensureEntityId(target, 'enemy');
      tower.state = 'ATTACK';
      tower.facingAngle = Math.atan2(target.y - tower.y, target.x - tower.x);

      var cooldown = resolveTowerCooldown(tower, towerCfg);
      writeTowerTimer(tower, cooldown);
      var arrow = createArrow(game, tower, target, towerCfg);
      projectiles.push(arrow);
      playAudio('arrow', { x: tower.x, y: tower.y, damage: arrow.damage });
    }
  }

  function updateProjectiles(game, projectiles, dt) {
    var config = getConfig();
    var arrowCfg = config.ARROW || config.ARROWS || {};
    var defaultArrowSpeed = Math.max(1, num(firstFinite(arrowCfg.speed, (config.TOWER || {}).arrowSpeed, (config.TOWER || {}).projectileSpeed), 470));
    var defaultArrowLife = Math.max(0.1, num(firstFinite(arrowCfg.life), 2.6));
    var enemies = getEnemyList(game);
    var i;

    for (i = 0; i < projectiles.length; i++) {
      var p = projectiles[i];
      if (!p || typeof p !== 'object') continue;
      if (p.alive === false || p.dead === true) continue;

      var type = String(p.type || '').toLowerCase().replace(/[\s_\-]+/g, '');
      var isArrow = type === '' || type === 'arrow' || type === 'towerarrow' || type === 'tower_arrow' ||
        p.owner === 'tower' || p.source === 'tower' || p.owner === 'watchtower';
      if (!isArrow) continue;
      if (p.hostile === true || p.friendly === false || p.targets === 'player' || p.owner === 'enemy') continue;

      if (num(p.vx, 0) === 0 && num(p.vy, 0) === 0 && num(p.speed, 0) > 0 && isFiniteNumber(p.angle)) {
        p.vx = Math.cos(p.angle) * p.speed;
        p.vy = Math.sin(p.angle) * p.speed;
      }

      // Resolve/refresh the homing target when it is still alive.
      var target = null;
      if (p.target && typeof p.target === 'object' && isFiniteNumber(p.target.x) && isFiniteNumber(p.target.y)) {
        target = p.target;
      } else if (p.targetId !== null && p.targetId !== undefined) {
        target = findById(enemies, p.targetId);
      }
      if (target && (!isAliveEntity(target) || !isHostileEnemy(target))) target = null;

      if (target) {
        var tdx = target.x - p.x;
        var tdy = target.y - p.y;
        var td = Math.sqrt(tdx * tdx + tdy * tdy);
        if (td > 0.0001) {
          var speedNow = Math.max(1, num(firstFinite(Math.sqrt(num(p.vx, 0) * num(p.vx, 0) + num(p.vy, 0) * num(p.vy, 0)), p.speed, defaultArrowSpeed), defaultArrowSpeed));
          p.vx = (tdx / td) * speedNow;
          p.vy = (tdy / td) * speedNow;
          p.speed = speedNow;
          p.angle = Math.atan2(tdy, tdx);
        }
      }

      p.x = num(p.x, 0);
      p.y = num(p.y, 0);
      p.vx = num(p.vx, 0);
      p.vy = num(p.vy, 0);
      var life = num(p.life, defaultArrowLife);
      var vx = p.vx;
      var vy = p.vy;
      var travel = Math.sqrt(vx * vx + vy * vy) * dt;
      var substeps = Math.max(1, Math.min(64, Math.ceil(travel / Math.max(8, num(p.radius, 4) + 6))));
      var hit = false;

      for (var s = 0; s < substeps && !hit; s++) {
        p.x += (vx * dt) / substeps;
        p.y += (vy * dt) / substeps;

        for (var j = 0; j < enemies.length; j++) {
          var enemy = enemies[j];
          if (!enemy || !isAliveEntity(enemy) || !isHostileEnemy(enemy)) continue;
          if (!isFiniteNumber(enemy.x) || !isFiniteNumber(enemy.y)) continue;
          var collisionRadius = num(p.radius, 4) + num(enemy.radius, 14) + 2;
          var edx = enemy.x - p.x;
          var edy = enemy.y - p.y;
          if (edx * edx + edy * edy > collisionRadius * collisionRadius) continue;

          var hitX = p.x;
          var hitY = p.y;
          var damage = Math.max(1, Math.round(num(firstFinite(p.damage, p.attackDamage), 12)));
          if (applyEnemyDamage(game, enemy, damage)) {
            spawnParticles(getFxList(game, 'particles', true), hitX, hitY, p.color || '#fde68a', 8, 130, 0.4);
            spawnFloatingText(
              getFxList(game, 'texts', true),
              enemy.x,
              enemy.y - num(enemy.radius, 14) - 13,
              '-' + damage,
              '#fde68a'
            );
            triggerShake(game, enemy.dead ? 3.6 : 2.5, 0.14);
            playAudio('hit', {
              enemy: enemy.typeId || enemy.type || enemy.kind,
              damage: damage,
              source: 'arrow'
            });
          }
          p.alive = false;
          p.dead = true;
          p.hitTargetId = enemy.id !== undefined && enemy.id !== null ? enemy.id : p.targetId;
          hit = true;
          break;
        }
      }

      if (hit) continue;
      life -= dt;
      p.life = life;
      if (life <= 0) {
        p.alive = false;
        p.dead = true;
      }
    }

    for (i = projectiles.length - 1; i >= 0; i--) {
      var projectile = projectiles[i];
      if (!projectile || projectile.alive === false || projectile.dead === true) {
        projectiles.splice(i, 1);
      }
    }
  }

  function updateTowersAndProjectiles(game, dt) {
    if (!game) return;
    var step = Math.max(0, num(dt, 0));
    var towers = getTowerList(game);
    var projectiles = getProjectiles(game, false);

    if (towers.length) {
      if (!projectiles) projectiles = getProjectiles(game, true);
      updateWatchtowers(game, towers, projectiles, step);
    }
    if (projectiles && projectiles.length) {
      updateProjectiles(game, projectiles, step);
    }
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  Entities.createPlayer = createPlayer;
  Entities.createMitts = createMitts;
  Entities.spawnEnemy = spawnEnemy;
  Entities.spawnParticles = spawnParticles;
  Entities.spawnFloatingText = spawnFloatingText;
  Entities.updatePlayerAutoAction = updatePlayerAutoAction;
  Entities.updateMitts = updateMitts;
  Entities.updateEnemies = updateEnemies;
  Entities.updateTowersAndProjectiles = updateTowersAndProjectiles;
  Entities.updateParticlesAndTexts = updateParticlesAndTexts;
})();
