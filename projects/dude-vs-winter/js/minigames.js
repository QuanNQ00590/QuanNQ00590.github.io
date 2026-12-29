/* Dude vs Winter - Ice Fishing minigame and Cooking helper */
(function () {
  'use strict';

  window.DVW = window.DVW || {};

  var BITE_WINDOW = 1.6;
  var CURSOR_SPEED = 1.25;

  var WAIT_MESSAGE = 'Waiting for a bite...';
  var BITE_MESSAGE = 'BITE! Press SPACE to hook!';
  var REEL_MESSAGE = 'Reel it in! Press SPACE when the cursor is in the zone!';
  var ESCAPED_MESSAGE = 'The fish escaped!';
  var TIMEOUT_MESSAGE = 'Too slow! The fish escaped.';

  // Reel zone sizes by rarity. Rarer loot gets a narrower window.
  var RARITY_ZONE = {
    common: { base: 0.32, variance: 0.03 },
    uncommon: { base: 0.24, variance: 0.02 },
    rare: { base: 0.17, variance: 0.015 },
    epic: { base: 0.125, variance: 0.01 },
    legendary: { base: 0.085, variance: 0.008 }
  };

  var RARITY_COLORS = {
    common: '#ffffff',
    uncommon: '#8bc34a',
    rare: '#4fc3f7',
    epic: '#ba68c8',
    legendary: '#ffd700'
  };

  var DEFAULT_LOOT_TABLE = [
    { id: 'trout', name: 'Trout', weight: 45, rarity: 'common' },
    { id: 'salmon', name: 'Salmon', weight: 25, rarity: 'uncommon' },
    { id: 'supply_crate', name: 'Supply Crate', weight: 12, rarity: 'rare' },
    { id: 'golden_fish', name: 'Golden Fish', weight: 6, rarity: 'legendary' },
    { id: 'old_boot', name: 'Old Boot', weight: 12, rarity: 'common' }
  ];

  var internalState = null;

  /* ------------------------------------------------------------------ */
  /* Fishing state                                                       */
  /* ------------------------------------------------------------------ */

  function createFishingState() {
    return {
      active: false,
      phase: 'idle',
      waitTimer: 0,
      biteWindow: 0,
      cursorPos: 0.5,
      cursorDir: 1,
      cursorSpeed: 1.25,
      zoneStart: 0.36,
      zoneWidth: 0.24,
      lootItem: null
    };
  }

  function resetFishingState(state) {
    state.active = false;
    state.phase = 'idle';
    state.waitTimer = 0;
    state.biteWindow = 0;
    state.cursorPos = 0.5;
    state.cursorDir = 1;
    state.cursorSpeed = 1.25;
    state.zoneStart = 0.36;
    state.zoneWidth = 0.24;
    state.lootItem = null;
  }

  // The game loop may keep its own state on game.fishing / game.fishingState.
  // Fall back to the module state when it does not.
  function getState(game) {
    if (game && typeof game === 'object') {
      if (game.fishing && typeof game.fishing === 'object' && typeof game.fishing.phase === 'string') {
        return game.fishing;
      }
      if (game.fishingState && typeof game.fishingState === 'object' && typeof game.fishingState.phase === 'string') {
        return game.fishingState;
      }
    }
    if (!internalState) internalState = createFishingState();
    return internalState;
  }

  /* ------------------------------------------------------------------ */
  /* Small helpers                                                       */
  /* ------------------------------------------------------------------ */

  function getInventory(game) {
    return game && game.player && game.player.inventory ? game.player.inventory : null;
  }

  function showToast(game, message) {
    if (game && typeof game.showToast === 'function') {
      game.showToast(message);
    }
  }

  function refreshHud(game) {
    if (!game) return;
    if (typeof game.updateHUD === 'function') {
      game.updateHUD();
    } else if (typeof game.updateHud === 'function') {
      game.updateHud();
    }
  }

  function playSound(name) {
    var audio = window.DVW && window.DVW.Audio;
    if (!audio || typeof audio[name] !== 'function') return;
    var args = Array.prototype.slice.call(arguments, 1);
    try {
      audio[name].apply(audio, args);
    } catch (err) {
      // Sound should never be able to break gameplay.
    }
  }

  function getElement(id) {
    return typeof document !== 'undefined' ? document.getElementById(id) : null;
  }

  function percentString(value) {
    var n = Number(value);
    if (!isFinite(n)) n = 0;
    n = Math.max(0, Math.min(1, n));
    return (Math.round(n * 10000) / 100) + '%';
  }

  function showFishingOverlay(visible) {
    var overlay = getElement('fishing-overlay');
    if (!overlay) return;
    if (overlay.classList) {
      if (visible) {
        overlay.classList.remove('hidden');
        overlay.classList.add('active');
      } else {
        overlay.classList.add('hidden');
        overlay.classList.remove('active');
      }
    }
    overlay.style.display = visible ? 'flex' : 'none';
    if (typeof overlay.setAttribute === 'function') {
      overlay.setAttribute('aria-hidden', visible ? 'false' : 'true');
    }
  }

  function setFishingStatus(message) {
    var status = getElement('fishing-status');
    if (status) status.textContent = message;
  }

  function updateFishingDom(state) {
    var zone = getElement('fishing-zone');
    if (zone) {
      zone.style.left = percentString(state.zoneStart);
      zone.style.width = percentString(state.zoneWidth);
    }
    var cursor = getElement('fishing-cursor');
    if (cursor) {
      cursor.style.left = percentString(state.cursorPos);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Floating text                                                       */
  /* ------------------------------------------------------------------ */

  function spawnFloatingText(game, text, color) {
    if (!game) return;
    if (!Array.isArray(game.floatingTexts)) game.floatingTexts = [];
    var player = game.player || {};
    var x = typeof player.x === 'number' ? player.x : 0;
    var y = typeof player.y === 'number' ? player.y - 32 : 0;
    if (window.DVW && window.DVW.Entities && typeof window.DVW.Entities.spawnFloatingText === 'function') {
      window.DVW.Entities.spawnFloatingText(game.floatingTexts, x, y, text, color);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Loot table                                                          */
  /* ------------------------------------------------------------------ */

  function slugify(value) {
    return String(value === undefined || value === null ? '' : value)
      .trim()
      .toLowerCase()
      .replace(/['"]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  function prettifyId(id) {
    return String(id || '')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, function (ch) { return ch.toUpperCase(); });
  }

  function classifyLootString(value) {
    var id = slugify(value);
    if (!id) return '';
    if (id.indexOf('trout') !== -1) return 'trout';
    if (id.indexOf('salmon') !== -1) return 'salmon';
    if (id.indexOf('boot') !== -1) return 'old_boot';
    if (id.indexOf('crate') !== -1 || id.indexOf('supply') !== -1) return 'supply_crate';
    if (id.indexOf('golden') !== -1 || id === 'goldfish' || id === 'gold_fish') return 'golden_fish';
    return id;
  }

  function canonicalLootId(source) {
    if (source === undefined || source === null) return '';
    if (typeof source !== 'object') return classifyLootString(source);

    var candidates = [
      source.id,
      source.item,
      source.itemId,
      source.type,
      source.key,
      source.loot,
      source.lootId,
      source.species,
      source.name,
      source.label
    ];
    var first = '';

    for (var i = 0; i < candidates.length; i++) {
      if (candidates[i] === undefined || candidates[i] === null || candidates[i] === '') continue;
      var id = classifyLootString(candidates[i]);
      if (!id) continue;
      if (!first) first = id;
      if (isKnownLootId(id)) return id;
    }
    return first;
  }

  function isKnownLootId(id) {
    var config = window.DVW && window.DVW.CONFIG;
    var raw = config && config.FISHING_LOOT;
    if (!raw) return false;
    if (Array.isArray(raw)) {
      for (var i = 0; i < raw.length; i++) {
        var entry = raw[i];
        var rawId = entry && typeof entry === 'object'
          ? (entry.id || entry.item || entry.itemId || entry.type || entry.key || entry.loot || entry.lootId || entry.species || entry.name || entry.label)
          : entry;
        if (classifyLootString(rawId) === id) return true;
      }
    } else if (typeof raw === 'object') {
      var keys = Object.keys(raw);
      for (var j = 0; j < keys.length; j++) {
        if (classifyLootString(keys[j]) === id) return true;
        var val = raw[keys[j]];
        var valId = val && typeof val === 'object'
          ? (val.id || val.item || val.itemId || val.type || val.key || val.loot || val.lootId || val.species || val.name || val.label)
          : val;
        if (classifyLootString(valId) === id) return true;
      }
    }
    return false;
  }

  function findConfigLootItem(id) {
    var config = window.DVW && window.DVW.CONFIG;
    var table = normalizeLootTable(config && config.FISHING_LOOT);
    for (var i = 0; i < table.length; i++) {
      if (table[i].id === id) return table[i];
    }
    return null;
  }

  function normalizeRarity(value, fallbackId) {
    if (value && typeof value === 'object') {
      value = value.name || value.label || value.tier || value.level;
    }
    if (typeof value === 'number' && isFinite(value)) {
      if (value <= 1) return 'common';
      if (value === 2) return 'uncommon';
      if (value === 3) return 'rare';
      if (value === 4) return 'epic';
      return 'legendary';
    }

    var s = slugify(value);
    if (!s) {
      if (fallbackId === 'golden_fish') return 'legendary';
      if (fallbackId === 'supply_crate') return 'rare';
      if (fallbackId === 'salmon') return 'uncommon';
      return 'common';
    }
    if (/^\d+(\.\d+)?$/.test(s)) return normalizeRarity(Number(s), fallbackId);
    if (s === 'legendary' || s === 'mythic' || s === 'ultra_rare' || s === 'ultrarare' || s === 'gold') {
      return 'legendary';
    }
    if (s === 'epic' || s === 'very_rare' || s === 'veryrare' || s === 'super_rare' || s === 'superrare') {
      return 'epic';
    }
    if (s === 'rare') return 'rare';
    if (s === 'uncommon') return 'uncommon';
    if (s === 'common' || s === 'basic' || s === 'junk') return 'common';
    return 'common';
  }

  function readWeight(source) {
    var candidates = [source.weight, source.chance, source.probability, source.odds, source.rate];
    for (var i = 0; i < candidates.length; i++) {
      var candidate = candidates[i];
      if (candidate === undefined || candidate === null || candidate === '') continue;
      var n = Number(candidate);
      if (isFinite(n)) return n;
    }
    return 1;
  }

  function buildLootEntry(entry, key, index) {
    var source;
    var numericWeight = null;

    if (typeof entry === 'string') {
      source = { id: key || entry };
    } else if (typeof entry === 'number') {
      source = { id: key || ('loot_' + index) };
      numericWeight = entry;
    } else if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      source = entry;
    } else {
      return null;
    }

    var rawId = source.id || source.item || source.itemId || source.type || source.key ||
      source.loot || source.lootId || source.species || key || source.name || source.label || ('loot_' + index);
    var id = canonicalLootId(source);
    if (!id) id = canonicalLootId(rawId);
    if (!id) return null;

    var weight = numericWeight !== null ? numericWeight : readWeight(source);
    if (!isFinite(weight) || weight <= 0) return null;

    var rarityValue = source.rarity !== undefined ? source.rarity : source.tier;
    if ((rarityValue === undefined || rarityValue === null || rarityValue === '') &&
        (source.isRare === true || source.rare === true)) {
      rarityValue = 'rare';
    }

    var normalized = {};
    for (var prop in source) {
      if (Object.prototype.hasOwnProperty.call(source, prop)) normalized[prop] = source[prop];
    }
    normalized.id = id;
    normalized.name = source.name || source.label || prettifyId(id);
    normalized.weight = weight;
    normalized.rarity = normalizeRarity(rarityValue, id);
    return normalized;
  }

  function normalizeLootTable(raw) {
    var entries = [];
    if (Array.isArray(raw)) {
      for (var i = 0; i < raw.length; i++) {
        var fromArray = buildLootEntry(raw[i], null, i);
        if (fromArray && fromArray.weight > 0) entries.push(fromArray);
      }
    } else if (raw && typeof raw === 'object') {
      var keys = Object.keys(raw);
      for (var j = 0; j < keys.length; j++) {
        var built = buildLootEntry(raw[keys[j]], keys[j], j);
        if (built && built.weight > 0) entries.push(built);
      }
    }
    return entries;
  }

  function getLootTable() {
    var config = window.DVW && window.DVW.CONFIG;
    var table = normalizeLootTable(config && config.FISHING_LOOT);
    if (!table.length) table = normalizeLootTable(DEFAULT_LOOT_TABLE);
    return table;
  }

  function rollLoot() {
    var table = getLootTable();
    var total = 0;
    var i;
    for (i = 0; i < table.length; i++) total += table[i].weight;
    if (total <= 0) return normalizeLootTable(DEFAULT_LOOT_TABLE)[0];

    var roll = Math.random() * total;
    for (i = 0; i < table.length; i++) {
      roll -= table[i].weight;
      if (roll < 0) return table[i];
    }
    return table[table.length - 1];
  }

  function rollReelZone(loot) {
    var tier = normalizeRarity(loot && loot.rarity, loot && loot.id);
    var zone = RARITY_ZONE[tier] || RARITY_ZONE.common;
    var width = zone.base + (Math.random() * 2 - 1) * zone.variance;
    width = Math.max(0.06, Math.min(0.45, width));
    var start = Math.random() * Math.max(0, 1 - width);
    return {
      zoneStart: start,
      zoneWidth: width,
      rarity: tier
    };
  }

  function isRareLoot(loot) {
    if (!loot) return false;
    if (loot.rare === true || loot.isRare === true) return true;
    if (loot.id === 'golden_fish') return true;
    var tier = normalizeRarity(loot.rarity, loot.id);
    return tier === 'rare' || tier === 'epic' || tier === 'legendary';
  }

  /* ------------------------------------------------------------------ */
  /* Ice Fishing                                                         */
  /* ------------------------------------------------------------------ */

  function startFishing(game) {
    var inv = getInventory(game);
    if (!inv) return false;

    var bait = Number(inv.bait);
    if (!isFinite(bait)) bait = 0;

    if (bait < 1) {
      showToast(game, 'Need Bait to fish! Chop trees or hunt to find bait.');
      return false;
    }

    var state = getState(game);
    inv.bait = bait - 1;

    resetFishingState(state);
    state.active = true;
    state.phase = 'waiting';
    state.waitTimer = 1.5 + Math.random() * 2; // 1.5 - 3.5 seconds
    state.biteWindow = 0;
    state.cursorSpeed = CURSOR_SPEED;

    showFishingOverlay(true);
    setFishingStatus(WAIT_MESSAGE);
    updateFishingDom(state);
    playSound('playFishSplash');
    refreshHud(game);

    return true;
  }

  function updateFishing(game, dt) {
    var state = getState(game);
    if (!state.active) return;

    var delta = Number(dt);
    if (!isFinite(delta) || delta < 0) delta = 0;

    if (state.phase === 'waiting') {
      state.waitTimer -= delta;
      if (state.waitTimer <= 0) {
        state.waitTimer = 0;
        state.phase = 'bite';
        state.biteWindow = BITE_WINDOW;
        setFishingStatus(BITE_MESSAGE);
        playSound('playFishBite');
      }
      return;
    }

    if (state.phase === 'bite') {
      state.biteWindow -= delta;
      if (state.biteWindow <= 0) {
        state.biteWindow = 0;
        showToast(game, TIMEOUT_MESSAGE);
        cancelFishing(game);
      }
      return;
    }

    if (state.phase === 'reeling') {
      var speed = Number(state.cursorSpeed);
      if (!isFinite(speed) || speed <= 0) speed = CURSOR_SPEED;
      var dir = state.cursorDir < 0 ? -1 : 1;
      var position = state.cursorPos + dir * speed * delta;

      // Reflect the cursor back and forth across [0, 1] using a triangle wave.
      var wrapped = ((position % 2) + 2) % 2;
      if (wrapped <= 1) {
        state.cursorPos = wrapped;
        state.cursorDir = 1;
      } else {
        state.cursorPos = 2 - wrapped;
        state.cursorDir = -1;
      }

      updateFishingDom(state);
    }
  }

  function addRewards(inv, rewards) {
    if (!inv || !rewards) return;
    Object.keys(rewards).forEach(function (key) {
      inv[key] = (Number(inv[key]) || 0) + rewards[key];
    });
  }

  function handleFishingAction(game) {
    var state = getState(game);
    if (!state.active) return false;

    if (state.phase === 'bite') {
      var loot = rollLoot();
      var zone = rollReelZone(loot);

      state.lootItem = loot;
      state.zoneStart = zone.zoneStart;
      state.zoneWidth = zone.zoneWidth;
      state.biteWindow = 0;
      state.cursorPos = 0;
      state.cursorDir = 1;
      state.phase = 'reeling';

      setFishingStatus(REEL_MESSAGE);
      updateFishingDom(state);
      return true;
    }

    if (state.phase === 'reeling') {
      var start = state.zoneStart;
      var end = state.zoneStart + state.zoneWidth;
      var caught = state.cursorPos >= start && state.cursorPos <= end;

      if (caught) {
        var caughtLoot = state.lootItem || rollLoot();
        var lootItem = findConfigLootItem(caughtLoot.id) || caughtLoot;
        var grants = lootItem && lootItem.grants && typeof lootItem.grants === 'object' ? lootItem.grants : null;
        var tier = normalizeRarity(caughtLoot.rarity, caughtLoot.id);
        var rare = isRareLoot(caughtLoot);
        var displayName = caughtLoot.name || lootItem.name || 'Fish';
        var inv = getInventory(game);
        var rewardParts = [];
        if (game) {
          var stats = game.stats || (game.stats = {});
          stats.fishCaught = (Number(stats.fishCaught) || 0) + 1;
        }

        if (grants && inv) {
          Object.keys(grants).forEach(function (k) {
            var amount = Number(grants[k]) || 0;
            inv[k] = (Number(inv[k]) || 0) + amount;
            rewardParts.push('+' + amount + ' ' + prettifyId(k));
          });
        }

        var rewardText = rewardParts.join(', ');
        playSound('playFishCatch', rare);
        spawnFloatingText(
          game,
          rewardText || displayName,
          RARITY_COLORS[tier] || RARITY_COLORS.common
        );
        showToast(game, 'Caught ' + displayName + '!' + (rewardText ? ' ' + rewardText : ''));
        refreshHud(game);
        cancelFishing(game);
        return true;
      }

      showToast(game, ESCAPED_MESSAGE);
      cancelFishing(game);
      return false;
    }

    return false;
  }

  function cancelFishing(game) {
    var state = getState(game);
    resetFishingState(state);
    showFishingOverlay(false);
  }

  /* ------------------------------------------------------------------ */
  /* Cooking                                                             */
  /* ------------------------------------------------------------------ */

  function addCookedMeat(inv, amount) {
    var key = 'cooked';
    if (!Object.prototype.hasOwnProperty.call(inv, 'cooked')) {
      if (Object.prototype.hasOwnProperty.call(inv, 'cookedMeat')) key = 'cookedMeat';
      else if (Object.prototype.hasOwnProperty.call(inv, 'cooked_meat')) key = 'cooked_meat';
    }
    inv[key] = (Number(inv[key]) || 0) + (amount || 1);
  }

  function cookFood(game, bonusCount) {
    var inv = getInventory(game);
    if (!inv) return false;

    var meat = Number(inv.meat);
    if (!isFinite(meat)) meat = 0;
    if (meat < 1) {
      showToast(game, 'Need Meat to cook!');
      return false;
    }

    var bonus = Number(bonusCount);
    if (!isFinite(bonus) || bonus < 0) bonus = 0;
    bonus = Math.floor(bonus);

    inv.meat = meat - 1;
    addCookedMeat(inv, 1 + bonus);

    playSound('playCook');
    spawnFloatingText(
      game,
      bonus > 0 ? ('+' + (1 + bonus) + ' Cooked Meat (Spit Bonus!)') : '+1 Cooked Meat',
      '#ffcc66'
    );
    refreshHud(game);

    return true;
  }

  /* ------------------------------------------------------------------ */
  /* Export                                                              */
  /* ------------------------------------------------------------------ */

  window.DVW.Minigames = {
    createFishingState: createFishingState,
    startFishing: startFishing,
    updateFishing: updateFishing,
    handleFishingAction: handleFishingAction,
    cancelFishing: cancelFishing,
    cookFood: cookFood,
    getFishingState: function (game) {
      return getState(game);
    }
  };
})();
