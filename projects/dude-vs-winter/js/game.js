/* Dude vs Winter — 2D Edition: main game loop, survival, day/night director, build & Mitts UI */
(function () {
  'use strict';

  const DVW = (window.DVW = window.DVW || {});
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const near = (a, b, r) => !!a && !!b && Math.hypot(a.x - b.x, a.y - b.y) <= r;
  const toNum = (v, fallback) => (typeof v === 'number' && isFinite(v) ? v : (typeof v === 'string' && v !== '' && isFinite(+v) ? +v : fallback));
  const rand = (a, b) => a + Math.random() * (b - a);
  const cfg = () => DVW.CONFIG || {};

  const SAVE_KEY = 'dvw_2d_save_v1';
  const TAU = Math.PI * 2;
  const TABS = ['buildings', 'upgrades', 'decor'];
  const RES_KEYS = ['wood', 'stone', 'meat', 'cooked', 'bait', 'goldfish'];
  const RES_LABELS = { wood: 'Wood', stone: 'Stone', goldfish: 'Goldfish', meat: 'Meat', cooked: 'Cooked', bait: 'Bait', fiber: 'Fiber' };
  const TASK_LABELS = { wood: 'gathering wood', stone: 'gathering stone', defend: 'defending the camp', idle: 'resting by the fire' };
  const ITEM_ICONS = {
    fence: '🪵', stone_wall: '🧱', gate: '🚪', watchtower: '🗼', brazier: '🔥', cooking_spit: '🍖', cabin: '🏠',
    snowman: '⛄', pine_banner: '🎏', golden_statue: '🏆',
    stone_axe: '🪓', iron_axe: '⚒️', battle_axe: '⚔️', fur_coat: '🧥', boots: '🥾'
  };
  const TUNE = {
    fireDrain: 0.36,
    fireStoke: 25,
    brazierStoke: 35,
    warmGain: 1.7,
    coldDrain: 1.15,
    nightCold: 1.5,
    bloodMoonCold: 1.3,
    hungerDrain: 0.35,
    nightHunger: 1.1,
    freezeDps: 4,
    starveDps: 5,
    hpRegen: 2.0,
    regenWarmth: 50,
    regenHunger: 55,
    eatHunger: 35,
    eatHp: 20,
    eatWarmth: 8,
    mittsThawStep: 34,
    mittsThawRequired: 100,
    mittsFireThawRate: 10,
    campfireHp: 300,
    campfireRebuild: { wood: 8, stone: 5 },
    maxHostiles: 9,
    maxHostilesBlood: 16,
    maxPrey: 8,
    maxEnemies: 30,
    autosave: 20
  };

  const ui = {};
  const keys = Object.create(null);
  const joy = { x: 0, y: 0, active: false, id: null };
  const pointer = { x: 0, y: 0, active: false };
  let renderer = null;
  let lastTs = 0;
  let hudKey = '';

  /* Required gameplay state (plus module-friendly extras). */
  function initialFishing() {
    const M = DVW.Minigames;
    if (M && typeof M.createFishingState === 'function') {
      try { return M.createFishingState(); } catch (e) { /* ignore */ }
    }
    return { active: false, phase: 'idle', waitTimer: 0, biteWindow: 0, cursorPos: 0.5, cursorDir: 1, cursorSpeed: 1.25, zoneStart: 0.36, zoneWidth: 0.24, lootItem: null };
  }
  const freshPlacement = () => ({ active: false, typeId: null, rotation: 0, worldX: 0, worldY: 0, valid: false, kind: null, rot: 0, x: 0, y: 0 });

  const Game = {
    mode: 'menu',
    world: null,
    player: null,
    mitts: null,
    trees: [],
    rocks: [],
    buildings: [],
    campfire: null,
    pond: null,
    snowDrifts: [],
    enemies: [],
    projectiles: [],
    particles: [],
    floatingTexts: [],
    day: 1,
    timeInCycle: 0,
    isNight: false,
    isBloodMoon: false,
    nightAlpha: 0,
    placement: freshPlacement(),
    fishing: initialFishing(),
    stats: { daysSurvived: 1, enemiesSlain: 0, treesChopped: 0, fishCaught: 0, mealsEaten: 0 },
    activeBuildTab: 'buildings',

    /* Extras used by the renderer / entities / audio */
    bloodMoon: false,
    dayTime: 0.25,
    nightHandled: 0,
    spawnTimer: 0,
    waveTimer: 0,
    preyTimer: 0,
    warnTimer: 0,
    waveCount: 0,
    saveTimer: 0,
    touchMode: false,
    shake: 0,
    shakeTime: 0,
    shakeDuration: 0.2,
    screenShake: 0,
    _fireOutNotified: false,
    _fireDestroyedNotified: false
  };

  function resetShake() {
    Game.shake = 0;
    Game.shakeTime = 0;
    Game.screenShake = 0;
    Game.shakeDuration = 0.2;
    const targets = [Game.camera, renderer && renderer.camera];
    for (const cam of targets) {
      if (!cam || typeof cam !== 'object') continue;
      cam.shake = 0;
      cam.shakeTime = 0;
      cam.shakeX = 0;
      cam.shakeY = 0;
    }
  }
  function addShake(amount, duration) {
    if (Game.mode !== 'playing') return;
    amount = clamp(toNum(amount, 0), 0, 4.5);
    duration = clamp(toNum(duration, 0.18), 0.04, 0.35);
    Game.shake = Math.min(4.5, Math.max(toNum(Game.shake, 0), amount));
    Game.screenShake = Math.min(4.5, Math.max(toNum(Game.screenShake, 0), amount));
    Game.shakeTime = Math.max(toNum(Game.shakeTime, 0), duration);
    Game.shakeDuration = Math.max(duration, Game.shakeTime);
  }
  function updateShake(dt) {
    if (!(Game.shakeTime > 0)) {
      if (toNum(Game.shake, 0) !== 0 || toNum(Game.screenShake, 0) !== 0) resetShake();
      return;
    }
    Game.shakeTime -= toNum(dt, 0);
    if (Game.shakeTime <= 0) resetShake();
  }

  /* ------------------------------------------------------------------ */
  /* Sound / toast / fx helpers                                          */
  /* ------------------------------------------------------------------ */
  function sfx(name) {
    const A = DVW.Audio;
    if (!A) return;
    try {
      if (typeof A[name] === 'function') { const r = A[name].apply(A, Array.prototype.slice.call(arguments, 1)); if (r && typeof r.catch === 'function') r.catch(() => {}); return; }
      if (typeof A.play === 'function') { const r = A.play(name); if (r && typeof r.catch === 'function') r.catch(() => {}); }
    } catch (e) { /* audio must never break gameplay */ }
  }
  function showToast(msg, type) {
    const box = ui.toastContainer || $('toast-container');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.textContent = String(msg == null ? '' : msg);
    box.appendChild(el);
    while (box.children.length > 5) box.removeChild(box.firstChild);
    setTimeout(() => { el.classList.add('fade'); setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 360); }, 3000);
  }
  function floatText(x, y, text, color) {
    const E = DVW.Entities;
    if (E && typeof E.spawnFloatingText === 'function' && Array.isArray(Game.floatingTexts)) E.spawnFloatingText(Game.floatingTexts, x, y, text, color);
  }
  function burst(x, y, color, n) {
    const E = DVW.Entities;
    if (E && typeof E.spawnParticles === 'function' && Array.isArray(Game.particles)) E.spawnParticles(Game.particles, x, y, color, n || 8, 110, 0.5);
  }
  function setVisible(el, on) {
    if (!el) return;
    on = !!on;
    if (!on) {
      const active = document.activeElement;
      if (active && el.contains(active) && typeof active.blur === 'function') active.blur();
    }
    el.classList.toggle('hidden', !on);
    el.hidden = !on;
    if (on) el.removeAttribute('hidden');
    if (el.setAttribute) el.setAttribute('aria-hidden', on ? 'false' : 'true');
  }
  const isOpen = (el) => !!el && !el.classList.contains('hidden');
  function setText(el, txt) {
    if (!el) return;
    txt = String(txt == null ? '' : txt);
    if (el.textContent !== txt) el.textContent = txt;
  }
  function setBar(el, k) { if (el) el.style.width = (clamp(k, 0, 1) * 100).toFixed(1) + '%'; }
  function setPrompt(el, txt) {
    if (!el) return;
    txt = String(txt || '');
    if (el._text === txt) return;
    el._text = txt;
    el.textContent = txt;
    el.classList.toggle('hidden', !txt);
    if (txt) { el.classList.remove('hidden'); el.removeAttribute('hidden'); }
    else { el.classList.add('hidden'); el.setAttribute('hidden', ''); }
  }
  function setButtonLabel(btn, text) {
    if (!btn) return;
    const span = btn.querySelector('span');
    if (span) { if (span.textContent !== text) span.textContent = text; }
    else if (btn.textContent !== text) btn.textContent = text;
  }
  function clearKeys() { for (const k in keys) keys[k] = false; }
  function ensureInventoryShape(p) {
    if (!p) return null;
    if (!p.inventory || typeof p.inventory !== 'object') p.inventory = {};
    RES_KEYS.forEach((k) => { if (!(k in p.inventory)) p.inventory[k] = 0; p.inventory[k] = Math.max(0, Math.floor(toNum(p.inventory[k], 0))); });
    return p.inventory;
  }

  /* ------------------------------------------------------------------ */
  /* DOM cache                                                           */
  /* ------------------------------------------------------------------ */
  function cacheUi() {
    ui.canvas = $('gameCanvas');
    ui.barHp = $('bar-hp'); ui.valHp = $('val-hp');
    ui.barWarmth = $('bar-warmth'); ui.valWarmth = $('val-warmth');
    ui.barHunger = $('bar-hunger'); ui.valHunger = $('val-hunger');
    ui.campfireCard = $('campfire-status'); ui.campfireLevel = $('campfire-level'); ui.campfireFuel = $('campfire-fuel'); ui.campfireFuelText = $('campfire-fuel-text');
    ui.dayDisplay = $('day-display'); ui.phaseDisplay = $('phase-display'); ui.objectiveText = $('objective-text');
    ui.dayIconUse = document.querySelector('.day-chip .day-icon use');
    ui.res = { wood: $('res-wood'), stone: $('res-stone'), meat: $('res-meat'), cooked: $('res-cooked'), bait: $('res-bait'), goldfish: $('res-goldfish') };
    ui.btnMute = $('btn-mute'); ui.btnBuildMenu = $('btn-build-menu'); ui.btnPause = $('btn-pause');
    ui.interactPrompt = $('interact-prompt'); ui.placementHint = $('placement-hint');
    ui.fishingOverlay = $('fishing-overlay'); ui.btnFishAction = $('btn-fish-action'); ui.fishingBtnLabel = ui.btnFishAction ? ui.btnFishAction.querySelector('span') : null;
    ui.buildModal = $('build-modal'); ui.buildGrid = $('build-grid'); ui.btnCloseBuild = $('btn-close-build');
    ui.tabButtons = { buildings: $('tab-buildings'), upgrades: $('tab-upgrades'), decor: $('tab-decor') };
    ui.mittsModal = $('mitts-modal'); ui.mittsStatus = $('mitts-status'); ui.btnCloseMitts = $('btn-close-mitts');
    ui.taskButtons = $$('#mitts-modal [data-task]');
    ui.menuOverlay = $('menu-overlay'); ui.gameTitle = $('game-title'); ui.gameoverStats = $('gameover-stats');
    ui.btnStartGame = $('btn-start-game'); ui.btnContinueGame = $('btn-continue-game'); ui.btnRestartGame = $('btn-restart-game');
    ui.touchControls = $('touch-controls'); ui.joystickZone = $('joystick-zone'); ui.joystickKnob = $('joystick-knob');
    ui.btnTouchRotate = $('btn-touch-rotate'); ui.btnTouchBuild = $('btn-touch-build'); ui.btnTouchEat = $('btn-touch-eat'); ui.btnTouchInteract = $('btn-touch-interact');
    ui.touchInteractLabel = ui.btnTouchInteract ? ui.btnTouchInteract.querySelector('span') : null;
    ui.touchInteractUse = ui.btnTouchInteract ? ui.btnTouchInteract.querySelector('use') : null;
    ui.toastContainer = $('toast-container');
    ui.minimapHolder = $('minimap-holder');
    ui.hud = $('hud');
    /* The renderer paints the minimap onto the main canvas; keep the HUD slot transparent so it does not cover it. */
    if (ui.minimapHolder) {
      ui.minimapHolder.innerHTML = '<span style="display:none"></span>';
      ui.minimapHolder.style.background = 'transparent';
      ui.minimapHolder.style.borderColor = 'transparent';
      ui.minimapHolder.style.boxShadow = 'none';
    }
  }

  /* ------------------------------------------------------------------ */
  /* Catalog / economy                                                   */
  /* ------------------------------------------------------------------ */
  function registerDefs() {
    const C = DVW.CONFIG || {};
    if (C.DECORATIONS) C.BUILDING_DEFS = Object.assign({}, C.DECORATIONS, C.BUILDING_DEFS || {});
  }
  function catalog(tab) {
    const C = cfg();
    if (tab === 'upgrades') return Array.isArray(C.UPGRADES) ? C.UPGRADES.map((u) => Object.assign({}, u)) : [];
    const src = tab === 'decor' ? C.DECORATIONS : C.BUILDINGS;
    if (!src) return [];
    return Object.keys(src).map((k) => Object.assign({}, src[k] || {}, { id: (src[k] && src[k].id) || k }));
  }
  function upgradeDef(id) { return catalog('upgrades').find((u) => u.id === id) || null; }
  function upgradeName(id) { const u = upgradeDef(id); return u ? (u.name || id) : String(id); }
  function costText(cost) {
    const parts = Object.keys(cost || {}).filter((k) => (Number(cost[k]) || 0) > 0).map((k) => (Number(cost[k]) || 0) + ' ' + (RES_LABELS[k] || k));
    return parts.length ? parts.join(' · ') : 'Free';
  }
  function inventory() { return (Game.player && Game.player.inventory) || {}; }
  function canAfford(cost) {
    const inv = inventory();
    return !cost || Object.keys(cost).every((k) => (Number(inv[k]) || 0) >= (Number(cost[k]) || 0));
  }
  function pay(cost) {
    const inv = inventory();
    Object.keys(cost || {}).forEach((k) => {
      const n = Number(cost[k]) || 0;
      if (n > 0) inv[k] = Math.max(0, (Number(inv[k]) || 0) - n);
    });
  }
  function getBuildingDef(typeId) {
    const W = DVW.World;
    if (W && typeof W.getBuildingDef === 'function') {
      try { const def = W.getBuildingDef(typeId); if (def) return def; } catch (e) { /* ignore */ }
    }
    const C = cfg();
    return (C.BUILDINGS && C.BUILDINGS[typeId]) || (C.DECORATIONS && C.DECORATIONS[typeId]) || (C.BUILDING_DEFS && C.BUILDING_DEFS[typeId]) || null;
  }
  function normalizeBuilding(b, def) {
    if (!b) return b;
    def = def || getBuildingDef(b.typeId || b.type) || {};
    if (!b.typeId && b.type) b.typeId = b.type;
    if (!b.type && b.typeId) b.type = b.typeId;
    b.kind = b.typeId || b.type || b.kind;
    const rot = toNum(b.rotation, toNum(b.rot, 0));
    b.rotation = rot; b.rot = rot;
    ['range', 'damage', 'fireRate', 'projectileSpeed', 'cookBonus', 'attackInterval'].forEach((k) => {
      if (typeof def[k] === 'number' && b[k] === undefined) b[k] = def[k];
    });
    if (b.hp == null) b.hp = toNum(def.hp, 100);
    if (b.maxHp == null) b.maxHp = Math.max(toNum(b.hp, 1), toNum(def.hp, toNum(def.maxHp, toNum(b.hp, 100))));
    if (typeof b.alive !== 'boolean') b.alive = true;
    return b;
  }
  function initCampfire(cf) {
    if (!cf) return;
    const levels = cfg().CAMPFIRE_LEVELS || {};
    const lvl = Math.max(1, Math.floor(toNum(cf.level, 1)));
    const def = levels[lvl] || {};
    cf.kind = 'campfire'; cf.type = cf.type || 'campfire'; cf.typeId = cf.typeId || 'campfire';
    cf.level = lvl;
    cf.maxFuel = Math.max(1, toNum(cf.maxFuel, toNum(def.maxFuel, 100)));
    cf.fuel = clamp(toNum(cf.fuel, 85), 0, cf.maxFuel);
    cf.warmthRadius = toNum(cf.warmthRadius, toNum(def.warmthRadius, 150));
    cf.lightRadius = toNum(cf.lightRadius, toNum(def.lightRadius, 220));
    if (cf.radius == null) cf.radius = 26;
    if (cf.maxHp == null) cf.maxHp = TUNE.campfireHp;
    if (cf.hp == null) cf.hp = cf.maxHp;
    syncCampfireFields(cf);
  }
  function syncCampfireFields(cf) {
    if (!cf) return;
    if (cf.dead || cf.destroyed || cf.alive === false) {
      cf.dead = true; cf.destroyed = true; cf.alive = false; cf.fuel = 0; cf.out = true; cf.lit = false; cf.extinguished = true; cf.hp = 0;
      return;
    }
    cf.alive = true;
    cf.out = toNum(cf.fuel, 0) <= 0;
    cf.lit = !cf.out;
    cf.extinguished = cf.out;
    if (cf.hp == null) cf.hp = cf.maxHp;
  }

  /* ------------------------------------------------------------------ */
  /* Build / upgrade / decor modal                                       */
  /* ------------------------------------------------------------------ */
  function escHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function syncBuildTabs() {
    TABS.forEach((t) => {
      const el = ui.tabButtons && ui.tabButtons[t];
      if (!el) return;
      const on = t === Game.activeBuildTab;
      el.classList.toggle('active', on);
      el.classList.toggle('is-active', on);
      el.setAttribute('aria-selected', on ? 'true' : 'false');
      el.tabIndex = on ? 0 : -1;
    });
  }
  function renderBuildGrid() {
    const grid = ui.buildGrid;
    if (!grid) return;
    if (!TABS.includes(Game.activeBuildTab)) Game.activeBuildTab = 'buildings';
    syncBuildTabs();
    const p = Game.player;
    if (!p) { grid.innerHTML = ''; return; }
    const tab = Game.activeBuildTab;
    const items = catalog(tab);
    if (!items.length) { grid.innerHTML = '<p>Nothing available yet.</p>'; return; }
    grid.innerHTML = items.map((item) => {
      const id = String(item.id);
      const cost = item.cost || {};
      const afford = canAfford(cost);
      const owned = tab === 'upgrades' && p.upgrades.includes(item.id);
      const locked = tab === 'upgrades' && !!item.requires && !p.upgrades.includes(item.requires);
      const selected = !!(Game.placement && Game.placement.active && Game.placement.typeId === id);
      const cls = 'build-item' + (afford ? '' : ' unaffordable') + (owned ? ' owned' : '') + (locked ? ' locked' : '') + (selected ? ' selected' : '');
      let em;
      if (owned) em = 'Owned';
      else if (locked) em = 'Requires ' + upgradeName(item.requires);
      else em = costText(cost);
      const icon = ITEM_ICONS[id] || '🔨';
      const desc = item.description || item.desc || '';
      return '<button type="button" class="' + cls + '" data-build-id="' + id + '" data-tab="' + tab + '"' + (owned || locked ? ' disabled' : '') + ' aria-disabled="' + (owned || locked || !afford) + '">' +
        '<strong>' + icon + ' ' + escHtml(item.name || id) + '</strong>' +
        '<small>' + escHtml(desc) + '</small>' +
        '<em>' + escHtml(em) + '</em>' +
        '</button>';
    }).join('');
  }
  function setBuildTab(tab) {
    if (!TABS.includes(tab)) return;
    Game.activeBuildTab = tab;
    renderBuildGrid();
    sfx('playClick');
  }
  function toggleBuildModal(force) {
    if (Game.mode !== 'playing') return;
    if (Game.fishing && Game.fishing.active) {
      if (force !== false) showToast('Finish fishing first.', 'warn');
      return;
    }
    const open = force !== undefined ? !!force : !isOpen(ui.buildModal);
    if (open) {
      resetShake();
      setVisible(ui.mittsModal, false);
      clearKeys(); resetJoystickUi();
      renderBuildGrid();
      setVisible(ui.buildModal, true);
      sfx('playClick');
    } else {
      setVisible(ui.buildModal, false);
    }
    updatePrompts();
  }
  function selectBlueprint(tab, item) {
    if (Game.mode !== 'playing' || !item || !Game.player) return;
    if (!canAfford(item.cost)) {
      showToast('Not enough resources for ' + (item.name || item.id) + ' (' + costText(item.cost) + ').', 'warn');
      sfx('playHit');
      return;
    }
    const p = Game.player;
    const a = toNum(p.facingAngle, -Math.PI / 2);
    const wx = p.x + Math.cos(a) * 96, wy = p.y + Math.sin(a) * 96;
    Game.placement = {
      active: true, typeId: item.id, rotation: 0, worldX: wx, worldY: wy, valid: false,
      kind: item.id, rot: 0, x: wx, y: wy, name: item.name || item.id, cost: Object.assign({}, item.cost || {}),
      tab, range: typeof item.range === 'number' ? item.range : undefined
    };
    pointer.active = false;
    setVisible(ui.buildModal, false);
    clearKeys(); resetJoystickUi();
    updatePlacement();
    updatePrompts();
    showToast('Placing ' + (item.name || item.id) + ' — left click or SPACE to place, R rotates, ESC cancels.', 'info');
    sfx('playClick');
  }
  function applyUpgradeBonuses(p, bonuses, addToCurrent) {
    if (!p || !bonuses) return;
    if (bonuses.attackDamage) p.attackDamage = toNum(p.attackDamage, 14) + bonuses.attackDamage;
    if (bonuses.gatherSpeed) {
      p.gatherSpeed = clamp(toNum(p.gatherSpeed, 1) + bonuses.gatherSpeed, 0.5, 3);
      if (toNum(p.swingDuration, 0) > 0) p.swingDuration = Math.max(0.1, p.baseSwingDuration / p.gatherSpeed);
    }
    if (bonuses.maxWarmth) {
      p.maxWarmth = Math.max(1, toNum(p.maxWarmth, 100) + bonuses.maxWarmth);
      if (addToCurrent) p.warmth = Math.min(p.maxWarmth, toNum(p.warmth, 0) + bonuses.maxWarmth);
      p.warmth = clamp(toNum(p.warmth, 0), 0, p.maxWarmth);
    }
    if (bonuses.warmthDrainReduction) p.warmthDrainReduction = clamp(toNum(p.warmthDrainReduction, 0) + bonuses.warmthDrainReduction, 0, 0.8);
    if (bonuses.speed) p.speed = toNum(p.speed, 210) + bonuses.speed;
  }
  function buyUpgrade(item) {
    const p = Game.player;
    if (!p || !item) return false;
    if (p.upgrades.includes(item.id)) { showToast('Already owned.', 'info'); return false; }
    if (item.requires && !p.upgrades.includes(item.requires)) { showToast('Requires ' + upgradeName(item.requires) + ' first.', 'warn'); return false; }
    if (!canAfford(item.cost)) { showToast('Not enough resources for ' + (item.name || item.id) + ' (' + costText(item.cost) + ').', 'warn'); sfx('playHit'); return false; }
    pay(item.cost);
    p.upgrades.push(item.id);
    applyUpgradeBonuses(p, item.bonuses || {}, true);
    sfx('playUpgrade');
    floatText(p.x, p.y - 38, (item.name || item.id) + ' acquired!', '#ffe08a');
    showToast((item.name || item.id) + ' acquired!', 'good');
    renderBuildGrid();
    updateHud(true);
    updatePrompts();
    saveGame();
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* Placement                                                           */
  /* ------------------------------------------------------------------ */
  function cameraPos() {
    const cam = renderer && renderer.camera;
    return { x: toNum(cam && cam.x, 0), y: toNum(cam && cam.y, 0) };
  }
  function updatePlacement() {
    const pl = Game.placement, p = Game.player;
    if (!pl || !pl.active || !p) return;
    if (pointer.active) {
      const cam = cameraPos();
      pl.worldX = pointer.x + cam.x;
      pl.worldY = pointer.y + cam.y;
    } else {
      const a = toNum(p.facingAngle, -Math.PI / 2);
      pl.worldX = p.x + Math.cos(a) * 96;
      pl.worldY = p.y + Math.sin(a) * 96;
    }
    pl.kind = pl.typeId; pl.rot = pl.rotation; pl.x = pl.worldX; pl.y = pl.worldY;
    const W = DVW.World;
    const placeOk = !!(W && typeof W.canPlaceBuilding === 'function' && Game.world && W.canPlaceBuilding(Game.world, pl.typeId, pl.worldX, pl.worldY, pl.rotation));
    pl.valid = placeOk && canAfford(pl.cost);
  }
  function rotatePlacement() {
    const pl = Game.placement;
    if (!pl || !pl.active) return;
    pl.rotation = (toNum(pl.rotation, 0) + Math.PI / 2) % TAU;
    pl.rot = pl.rotation;
    updatePlacement();
    updatePrompts();
    sfx('playClick');
  }
  function confirmPlacement() {
    const pl = Game.placement, W = DVW.World;
    if (!pl || !pl.active || !Game.player || !W) return false;
    if (!canAfford(pl.cost)) {
      showToast('Not enough resources for ' + (pl.name || pl.typeId) + '.', 'warn');
      resetPlacement(); updatePrompts(); return false;
    }
    if (!W.canPlaceBuilding(Game.world, pl.typeId, pl.worldX, pl.worldY, pl.rotation)) {
      showToast("Can't place that there.", 'warn'); sfx('playHit'); return false;
    }
    const b = W.addBuilding(Game.world, pl.typeId, pl.worldX, pl.worldY, pl.rotation);
    if (!b) { showToast("Can't place that there.", 'warn'); sfx('playHit'); return false; }
    normalizeBuilding(b, getBuildingDef(pl.typeId));
    pay(pl.cost);
    Game.buildings = Game.world.buildings;
    burst(b.x, b.y, '#ffd27a', 10);
    floatText(b.x, b.y - 26, (pl.name || pl.typeId) + ' built', '#ffe08a');
    showToast((pl.name || pl.typeId) + ' placed.', 'good');
    sfx('playBuild');
    resetPlacement();
    updateHud(true); updatePrompts(); saveGame();
    return true;
  }
  function resetPlacement() {
    Game.placement = freshPlacement();
    pointer.active = false;
  }
  function cancelPlacement(silent) {
    const was = !!(Game.placement && Game.placement.active);
    resetPlacement();
    updatePrompts();
    if (was && !silent) { showToast('Placement cancelled.', 'info'); sfx('playClick'); }
  }

  /* ------------------------------------------------------------------ */
  /* Mitts                                                               */
  /* ------------------------------------------------------------------ */
  function mittsFrozen() { const m = Game.mitts; return !!(m && m.frozen); }
  function updateMittsUi() {
    const m = Game.mitts;
    if (!m) return;
    const frozen = !!m.frozen;
    (ui.taskButtons || []).forEach((btn) => {
      const task = btn.getAttribute('data-task');
      const on = !frozen && task === (m.task || 'idle');
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.disabled = frozen;
    });
    if (ui.mittsStatus) {
      let status;
      if (frozen) {
        const pct = Math.round(clamp(toNum(m.thawProgress, 0) / Math.max(1, toNum(m.thawRequired, 100)), 0, 1) * 100);
        status = 'Mitts is frozen solid (' + pct + '% thawed). Warm them by the campfire or press SPACE nearby.';
      } else {
        const task = m.task || 'idle';
        let carrying = '';
        if (toNum(m.carryAmount, 0) > 0) carrying = ' Carrying ' + Math.round(toNum(m.carryAmount, 0)) + ' ' + (m.carryType || 'wood') + '.';
        if (m.state === 'RETURNING') status = 'Mitts is hauling supplies back to camp.' + carrying;
        else if (m.state === 'ATTACKING' || m.state === 'CHASE') status = 'Mitts is defending the camp!';
        else status = 'Mitts is ' + (TASK_LABELS[task] || 'resting by the fire') + '.' + carrying;
      }
      if (ui.mittsStatus.textContent !== status) ui.mittsStatus.textContent = status;
    }
  }
  function openMittsModal() {
    if (Game.mode !== 'playing' || !Game.mitts) return;
    if (Game.fishing && Game.fishing.active) return;
    if (mittsFrozen()) { showToast('Mitts is frozen! Warm them by the campfire or press SPACE nearby.', 'warn'); return; }
    resetShake();
    setVisible(ui.buildModal, false);
    clearKeys(); resetJoystickUi();
    updateMittsUi();
    setVisible(ui.mittsModal, true);
    sfx('playClick');
    updatePrompts();
  }
  function setMittsTask(task) {
    const m = Game.mitts;
    if (!m || !TASK_LABELS[task]) return;
    if (mittsFrozen()) { showToast('Mitts is frozen — thaw them first.', 'warn'); return; }
    m.task = task;
    m._activeTask = task;
    m._patrolPoint = null;
    m._patrolPause = 0;
    if (task === 'idle') { m.state = 'IDLE'; m.targetId = null; }
    sfx('playClick');
    setVisible(ui.mittsModal, false);
    clearKeys();
    updateMittsUi();
    showToast('Mitts is now ' + TASK_LABELS[task] + '.', 'good');
    updateHud(true); updatePrompts(); saveGame();
  }
  function warmMitts() {
    const m = Game.mitts, E = DVW.Entities;
    if (!m) return;
    if (!m.frozen) { openMittsModal(); return; }
    const req = Math.max(1, toNum(m.thawRequired, TUNE.mittsThawRequired));
    m.thawProgress = Math.min(req, toNum(m.thawProgress, 0) + TUNE.mittsThawStep);
    burst(m.x, m.y, '#bfe9ff', 8);
    floatText(m.x, m.y - 30, 'Warming Mitts...', '#9fe8ff');
    if (E && typeof E.updateMitts === 'function') E.updateMitts(Game, 0);
    if (m.frozen) {
      const pct = Math.round(clamp(toNum(m.thawProgress, 0) / req, 0, 1) * 100);
      floatText(m.x, m.y - 48, pct + '% thawed', '#d9f4ff');
      sfx('playClick');
    }
    m.thawMax = req; m.thaw = toNum(m.thawProgress, 0);
    updateMittsUi(); updateHud(true); updatePrompts();
  }
  function updateMittsSystem(dt) {
    const m = Game.mitts, cf = Game.campfire, E = DVW.Entities;
    if (!m) return;
    m.thawRequired = Math.max(1, toNum(m.thawRequired, TUNE.mittsThawRequired));
    if (m.frozen) {
      if (cf && !cf.dead && !cf.destroyed && toNum(cf.fuel, 0) > 0 && toNum(cf.level, 1) >= 2) {
        const reach = toNum(cf.warmthRadius, 150) + 24;
        if (Math.hypot(m.x - cf.x, m.y - cf.y) <= reach) {
          m.thawProgress = Math.min(m.thawRequired, toNum(m.thawProgress, 0) + TUNE.mittsFireThawRate * dt);
        }
      }
      m.thawMax = m.thawRequired; m.thaw = toNum(m.thawProgress, 0);
    }
    if (E && typeof E.updateMitts === 'function') E.updateMitts(Game, dt);
    m.thawMax = m.thawRequired; m.thaw = toNum(m.thawProgress, 0);
  }

  /* ------------------------------------------------------------------ */
  /* Campfire / cooking / eating                                         */
  /* ------------------------------------------------------------------ */
  function campfireNextLevel(cf) {
    const levels = cfg().CAMPFIRE_LEVELS || {};
    return cf ? levels[Math.floor(toNum(cf.level, 1)) + 1] || null : null;
  }
  function cookingSpitBonus(spit) {
    const def = getBuildingDef((spit && (spit.typeId || spit.type)) || 'cooking_spit') || {};
    const own = toNum(spit && spit.cookBonus, NaN);
    if (isFinite(own) && own > 0) return Math.floor(own);
    const b = toNum(def.cookBonus, 1);
    return b > 0 ? Math.floor(b) : 1;
  }
  function findNearbyBuilding(typeId, reach) {
    const p = Game.player;
    if (!p || !Game.world) return null;
    const list = Game.world.buildings || Game.buildings || [];
    const base = toNum(reach, 72);
    let best = null, bestDist = Infinity;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!b || b.alive === false || b.destroyed || b.dead) continue;
      if ((b.typeId || b.type) !== typeId) continue;
      const def = getBuildingDef(typeId) || {};
      const rad = Math.max(toNum(b.radius, 0), toNum(def.radius, 0), 24);
      const d = Math.hypot(p.x - b.x, p.y - b.y);
      if (d > base + rad) continue;
      if (d < bestDist) { bestDist = d; best = b; }
    }
    return best;
  }
  function eat() {
    if (Game.mode !== 'playing' || !Game.player) return false;
    const p = Game.player, inv = ensureInventoryShape(p);
    if ((inv.cooked || 0) < 1) { showToast('No cooked meat! Cook raw meat at the campfire or cooking spit first.', 'warn'); return false; }
    inv.cooked = Math.max(0, (inv.cooked || 0) - 1);
    Game.stats.mealsEaten = (Game.stats.mealsEaten || 0) + 1;
    p.hunger = Math.min(toNum(p.maxHunger, 100), toNum(p.hunger, 0) + TUNE.eatHunger);
    p.hp = Math.min(toNum(p.maxHp, 100), toNum(p.hp, 0) + TUNE.eatHp);
    p.warmth = Math.min(toNum(p.maxWarmth, 100), toNum(p.warmth, 0) + TUNE.eatWarmth);
    sfx('playEat');
    floatText(p.x, p.y - 40, '+' + TUNE.eatHunger + ' Hunger · +' + TUNE.eatHp + ' HP · +' + TUNE.eatWarmth + ' Warmth', '#b6f09c');
    showToast('Ate cooked meat (+' + TUNE.eatHunger + ' hunger, +' + TUNE.eatHp + ' HP, +' + TUNE.eatWarmth + ' warmth).', 'good');
    updateHud(true); updatePrompts(); saveGame();
    return true;
  }
  function cookMeatAt(target, useSpit) {
    const p = Game.player, M = DVW.Minigames;
    if (!p || !M || typeof M.cookFood !== 'function') return false;
    const inv = ensureInventoryShape(p);
    if ((inv.meat || 0) < 1) { showToast('Need raw meat to cook.', 'warn'); return false; }
    const bonus = useSpit ? cookingSpitBonus(target) : 0;
    if (!M.cookFood(Game, bonus)) return false;
    if (target) floatText(target.x, target.y - 36, useSpit ? 'Cooking on the spit...' : 'Cooking...', '#ffd08a');
    showToast(useSpit ? ('Cooked meat on the Cooking Spit (+' + (1 + bonus) + ' cooked).') : 'Cooked 1 meat over the campfire.', 'good');
    updateHud(true); updatePrompts(); saveGame();
    return true;
  }
  function upgradeCampfire(next) {
    const cf = Game.campfire, p = Game.player;
    if (!cf || !next || cf.dead || cf.destroyed || !p) return false;
    if (!canAfford(next.upgradeCost)) { showToast('Campfire Lv.' + next.level + ' needs ' + costText(next.upgradeCost) + '.', 'warn'); return false; }
    pay(next.upgradeCost);
    cf.level = next.level;
    cf.maxFuel = Math.max(1, toNum(next.maxFuel, cf.maxFuel));
    cf.warmthRadius = toNum(next.warmthRadius, cf.warmthRadius);
    cf.lightRadius = toNum(next.lightRadius, cf.lightRadius);
    cf.fuel = Math.min(cf.maxFuel, toNum(cf.fuel, 0) + 40);
    cf.out = false; cf.alive = true; cf.lit = true; cf.extinguished = false;
    cf.maxHp = toNum(cf.maxHp, TUNE.campfireHp) + 30;
    cf.hp = Math.min(cf.maxHp, toNum(cf.hp, 0) + 40);
    sfx('playUpgrade');
    floatText(cf.x, cf.y - 42, 'Campfire Lv.' + cf.level, '#ffcf6b');
    burst(cf.x, cf.y, '#ffcf6b', 16);
    showToast('Campfire upgraded to level ' + cf.level + '!', 'good');
    updateHud(true); updatePrompts(); saveGame();
    return true;
  }
  function stokeCampfire() {
    const cf = Game.campfire, inv = inventory();
    if (!cf || cf.dead || cf.destroyed) { showToast('The campfire is destroyed — rebuild it first.', 'warn'); return false; }
    const maxFuel = Math.max(1, toNum(cf.maxFuel, 100));
    const fuel = clamp(toNum(cf.fuel, 0), 0, maxFuel);
    if (fuel >= maxFuel - 0.001) { showToast('The campfire is already roaring.', 'info'); return false; }
    if ((inv.wood || 0) < 1) { showToast('Need 1 wood to stoke the campfire.', 'warn'); return false; }
    inv.wood = Math.max(0, (inv.wood || 0) - 1);
    const wasOut = fuel <= 0 || cf.out;
    cf.fuel = Math.min(maxFuel, fuel + TUNE.fireStoke);
    cf.out = false; cf.lit = true; cf.extinguished = false;
    if (!cf.dead) cf.alive = true;
    sfx('playBuild');
    floatText(cf.x, cf.y - 38, wasOut ? 'Fire relit!' : '+' + TUNE.fireStoke + ' Fuel', '#ffcf6b');
    burst(cf.x, cf.y, '#ff9d3c', 10);
    showToast(wasOut ? 'Relit the campfire with 1 wood.' : 'Stoked the campfire (+' + TUNE.fireStoke + ' fuel).', 'good');
    updateHud(true); updatePrompts(); saveGame();
    return true;
  }
  function stokeBrazier(b) {
    const inv = inventory(), def = getBuildingDef((b && (b.typeId || b.type)) || 'brazier') || {};
    if (!b) return false;
    const maxFuel = Math.max(1, toNum(b.maxFuel, toNum(def.maxFuel, 90)));
    const fuel = clamp(toNum(b.fuel, maxFuel), 0, maxFuel);
    if (fuel >= maxFuel - 0.5) { showToast('The brazier is already burning bright.', 'info'); return false; }
    if ((inv.wood || 0) < 1) { showToast('Need 1 wood to stoke the brazier.', 'warn'); return false; }
    inv.wood = Math.max(0, (inv.wood || 0) - 1);
    b.fuel = Math.min(maxFuel, fuel + TUNE.brazierStoke);
    sfx('playBuild');
    floatText(b.x, b.y - 38, '+' + TUNE.brazierStoke + ' Fuel', '#ffcf6b');
    burst(b.x, b.y, '#ff9d3c', 10);
    showToast('Stoked the brazier (+' + TUNE.brazierStoke + ' fuel).', 'good');
    updateHud(true); updatePrompts(); saveGame();
    return true;
  }
  function rebuildCampfire(cf) {
    if (!cf) return false;
    const cost = TUNE.campfireRebuild;
    if (!canAfford(cost)) { showToast('Rebuilding the campfire needs ' + costText(cost) + '.', 'warn'); return false; }
    pay(cost);
    cf.dead = false; cf.destroyed = false; cf.alive = true;
    cf.maxHp = Math.max(1, toNum(cf.maxHp, TUNE.campfireHp));
    cf.hp = cf.maxHp;
    cf.fuel = Math.max(toNum(cf.fuel, 0), 60);
    cf.maxFuel = Math.max(toNum(cf.maxFuel, 100), cf.fuel);
    cf.out = false; cf.lit = true; cf.extinguished = false;
    Game._fireDestroyedNotified = false; Game._fireOutNotified = false;
    sfx('playBuild');
    floatText(cf.x, cf.y - 40, 'Campfire rebuilt!', '#ffcf6b');
    burst(cf.x, cf.y, '#ffcf6b', 16);
    showToast('Campfire rebuilt!', 'good');
    updateHud(true); updatePrompts(); saveGame();
    return true;
  }
  function syncCampfireAfterDamage() {
    const cf = Game.campfire;
    if (!cf) return;
    syncCampfireFields(cf);
  }

  /* ------------------------------------------------------------------ */
  /* Context interaction                                                 */
  /* ------------------------------------------------------------------ */
  function resolveCampInteraction() {
    const p = Game.player;
    if (!p) return null;
    const inv = ensureInventoryShape(p);
    const reach = toNum((cfg().PLAYER || {}).interactRange, 72);
    const cf = Game.campfire, mitts = Game.mitts;
    const hole = Game.pond && Game.pond.hole;
    const cfDead = !!(cf && (cf.dead || cf.destroyed || cf.alive === false));
    const cfNear = !!(cf && near(p, cf, reach + toNum(cf.radius, 26)));

    if (cfNear && cfDead) {
      return { kind: 'rebuild_fire', target: cf, prompt: 'SPACE — Rebuild campfire (' + costText(TUNE.campfireRebuild) + ')', touchLabel: 'Rebuild', touchIconId: 'i-wrench' };
    }
    if (mitts && near(p, mitts, reach + toNum(mitts.radius, 15))) {
      if (mitts.frozen) {
        const pct = Math.round(clamp(toNum(mitts.thawProgress, 0) / Math.max(1, toNum(mitts.thawRequired, 100)), 0, 1) * 100);
        return { kind: 'thaw_mitts', target: mitts, prompt: 'SPACE — Thaw Mitts (' + pct + '% thawed)', touchLabel: 'Thaw', touchIconId: 'i-flame' };
      }
      return { kind: 'mitts_modal', target: mitts, prompt: 'SPACE — Mitts commands', touchLabel: 'Mitts', touchIconId: 'i-paw' };
    }
    if (hole && near(p, hole, reach + toNum(hole.r, 20) + 34)) {
      const bait = Math.floor(toNum(inv.bait, 0));
      return {
        kind: 'fish', target: hole,
        prompt: bait > 0 ? ('SPACE — Ice fishing (' + bait + ' bait)') : 'SPACE — Ice fishing (need bait)',
        touchLabel: 'Fish', touchIconId: 'i-bait'
      };
    }

    const hasMeat = (Number(inv.meat) || 0) >= 1;
    const spit = findNearbyBuilding('cooking_spit', reach + 24);
    const cfCookable = !!(cfNear && cf && !cfDead);
    if (hasMeat && (cfCookable || spit)) {
      let useSpit = false;
      if (spit && cfCookable) useSpit = Math.hypot(p.x - spit.x, p.y - spit.y) < Math.hypot(p.x - cf.x, p.y - cf.y);
      else if (spit) useSpit = true;
      if (useSpit) {
        return { kind: 'cook', target: spit, useSpit: true, prompt: 'SPACE — Cook meat on the Cooking Spit (' + Math.floor(Number(inv.meat) || 0) + ' raw, +' + cookingSpitBonus(spit) + ' bonus)', touchLabel: 'Cook', touchIconId: 'i-food-cooked' };
      }
      return { kind: 'cook', target: cf, useSpit: false, prompt: 'SPACE — Cook raw meat on the campfire (' + Math.floor(Number(inv.meat) || 0) + ' raw)', touchLabel: 'Cook', touchIconId: 'i-food-cooked' };
    }

    if (cfCookable) {
      const maxFuel = Math.max(1, toNum(cf.maxFuel, 100));
      const fuel = clamp(toNum(cf.fuel, 0), 0, maxFuel);
      const wood = Math.floor(toNum(inv.wood, 0));
      const next = campfireNextLevel(cf);
      if (next && canAfford(next.upgradeCost)) {
        return { kind: 'upgrade_campfire', target: cf, next, prompt: 'SPACE — Upgrade campfire to Lv.' + next.level + ' (' + costText(next.upgradeCost) + ')', touchLabel: 'Upgrade', touchIconId: 'i-flame' };
      }
      if (fuel < maxFuel * 0.95) {
        const prompt = wood >= 1
          ? ('SPACE — Stoke campfire (1 wood, ' + Math.round(fuel) + '/' + Math.round(maxFuel) + ')')
          : ('Campfire at ' + Math.round((fuel / maxFuel) * 100) + '% — need 1 wood to stoke');
        return { kind: 'stoke_campfire', target: cf, prompt, touchLabel: 'Stoke', touchIconId: 'i-flame' };
      }
      const brazierNear = findNearbyBuilding('brazier', reach + 24);
      if (brazierNear) {
        const bdef = getBuildingDef('brazier') || {};
        const bMax = Math.max(1, toNum(brazierNear.maxFuel, toNum(bdef.maxFuel, 90)));
        const bFuel = clamp(toNum(brazierNear.fuel, bMax), 0, bMax);
        if (bFuel < bMax - 0.5) {
          return {
            kind: 'stoke_brazier', target: brazierNear,
            prompt: wood >= 1 ? ('SPACE — Stoke brazier (1 wood, ' + Math.round(bFuel) + '/' + Math.round(bMax) + ')') : 'Brazier is low — need 1 wood to stoke',
            touchLabel: 'Stoke', touchIconId: 'i-flame'
          };
        }
      }
      return { kind: 'campfire_noop', target: cf, prompt: 'Campfire Lv.' + toNum(cf.level, 1) + ' is roaring (' + Math.round(fuel) + '/' + Math.round(maxFuel) + ')', touchLabel: 'Campfire', touchIconId: 'i-flame' };
    }

    const brazier = findNearbyBuilding('brazier', reach + 24);
    if (brazier) {
      const bdef = getBuildingDef('brazier') || {};
      const bMax = Math.max(1, toNum(brazier.maxFuel, toNum(bdef.maxFuel, 90)));
      const bFuel = clamp(toNum(brazier.fuel, bMax), 0, bMax);
      if (bFuel < bMax - 0.5) {
        const wood = Math.floor(toNum(inv.wood, 0));
        return {
          kind: 'stoke_brazier', target: brazier,
          prompt: wood >= 1 ? ('SPACE — Stoke brazier (1 wood, ' + Math.round(bFuel) + '/' + Math.round(bMax) + ')') : 'Brazier is low — need 1 wood to stoke',
          touchLabel: 'Stoke', touchIconId: 'i-flame'
        };
      }
    }
    return null;
  }
  function performCampInteraction(info) {
    if (!info) { showToast('Nothing to interact with here.', 'info'); return; }
    switch (info.kind) {
      case 'rebuild_fire': rebuildCampfire(info.target); break;
      case 'thaw_mitts': warmMitts(); break;
      case 'mitts_modal': openMittsModal(); break;
      case 'fish': {
        const M = DVW.Minigames;
        if (M && typeof M.startFishing === 'function') { M.startFishing(Game); ensureInventoryShape(Game.player); }
        updateHud(true); updatePrompts();
        break;
      }
      case 'cook': cookMeatAt(info.target, !!info.useSpit); break;
      case 'upgrade_campfire': upgradeCampfire(info.next); break;
      case 'stoke_campfire': stokeCampfire(); break;
      case 'stoke_brazier': stokeBrazier(info.target); break;
      case 'campfire_noop': showToast('The campfire is already roaring.', 'info'); break;
      default: break;
    }
  }
  function fishingAction() {
    const f = Game.fishing, M = DVW.Minigames;
    if (!f || !f.active || !M || typeof M.handleFishingAction !== 'function') return;
    M.handleFishingAction(Game);
    ensureInventoryShape(Game.player);
    updateHud(true); updatePrompts(); saveGame();
  }
  function cancelFishing(silent) {
    const M = DVW.Minigames, was = !!(Game.fishing && Game.fishing.active);
    if (M && typeof M.cancelFishing === 'function') { try { M.cancelFishing(Game); } catch (e) { /* ignore */ } }
    else if (Game.fishing) { Game.fishing.active = false; Game.fishing.phase = 'idle'; }
    if (was && !silent) showToast('Fishing cancelled.', 'info');
    updatePrompts();
  }
  function interact() {
    if (Game.mode !== 'playing') return;
    if (Game.fishing && Game.fishing.active) { fishingAction(); return; }
    if (Game.placement && Game.placement.active) { confirmPlacement(); return; }
    performCampInteraction(resolveCampInteraction());
  }

  /* ------------------------------------------------------------------ */
  /* Day / Night / Blood Moon director                                   */
  /* ------------------------------------------------------------------ */
  function durations() {
    const C = cfg();
    const day = Math.max(5, toNum(C.DAY_DURATION, 90));
    const night = Math.max(5, toNum(C.NIGHT_DURATION, 60));
    return { day, night, total: day + night };
  }
  function bloodMoonInterval() { return Math.max(1, Math.floor(toNum(cfg().BLOOD_MOON_INTERVAL, 3))); }
  function computeNightAlpha() {
    if (!Game.isNight) return 0;
    const d = durations();
    const into = clamp(Game.timeInCycle - d.day, 0, d.night);
    const fade = Math.min(10, d.night * 0.25);
    const edge = Math.min(into, d.night - into);
    const k = fade > 0 ? clamp(edge / fade, 0, 1) : 1;
    return 0.78 * k;
  }
  function syncNightFlags() {
    const bm = !!(Game.isNight && (Game.day % bloodMoonInterval() === 0));
    Game.isBloodMoon = bm;
    Game.bloodMoon = bm;
    if (document.body) {
      document.body.classList.toggle('blood-moon-active', bm);
      document.body.classList.toggle('night', !!Game.isNight);
      document.body.classList.toggle('day', !Game.isNight);
    }
    if (ui.phaseDisplay) ui.phaseDisplay.classList.toggle('blood-moon-active', bm);
    Game.nightAlpha = computeNightAlpha();
  }
  function advanceDay() {
    const before = Game.enemies.length;
    Game.day += 1;
    Game.stats.daysSurvived = Math.max(toNum(Game.stats.daysSurvived, 1), Game.day);
    Game.isNight = false; Game.isBloodMoon = false; Game.bloodMoon = false;
    Game.enemies = Game.enemies.filter((e) => e && !e.hostile && !e.dead);
    if (before !== Game.enemies.length) showToast('Dawn breaks on Day ' + Game.day + ' — the beasts retreat.', 'good');
    else showToast('Day ' + Game.day + ' dawns.', 'good');
    sfx('playUpgrade');
    Game.spawnTimer = 9 + Math.random() * 4;
    Game.preyTimer = 3;
    Game.waveTimer = 14;
    syncNightFlags();
    updateHud(true); updatePrompts();
    saveGame();
  }
  function updateDayNight(dt) {
    const d = durations();
    const wasNight = Game.isNight;
    Game.timeInCycle += dt;
    let wrapped = false;
    if (Game.timeInCycle >= d.total) { Game.timeInCycle -= d.total; wrapped = true; }
    if (Game.timeInCycle < 0) Game.timeInCycle = 0;
    if (!wasNight && !wrapped && Game.timeInCycle >= d.day) {
      Game.isNight = true;
      beginNight();
    } else if (wasNight && wrapped) {
      Game.isNight = false;
      advanceDay();
    }
    syncNightFlags();
    Game.dayTime = (0.25 + Game.timeInCycle / d.total) % 1;
  }
  function beginNight() {
    Game.isNight = true;
    Game.isBloodMoon = !!(Game.day % bloodMoonInterval() === 0);
    Game.bloodMoon = Game.isBloodMoon;
    Game.nightHandled = Game.day;
    Game.waveCount = 0;
    Game.spawnTimer = 8 + Math.random() * 3;
    Game.waveTimer = 14;
    syncNightFlags();
    if (Game.isBloodMoon) {
      showToast('Blood Moon rises! Waves of wolves, bears and the Blood Alpha hunt tonight.', 'danger');
      sfx('playWolfHowl');
      spawnEnemyNear('blood_alpha', 360, 540);
      for (let i = 0; i < 3; i++) spawnEnemyNear('wolf', 340, 600);
      spawnEnemyNear('bear', 400, 640);
      if (Game.day >= 9) spawnEnemyNear('bear', 400, 640);
    } else {
      showToast('Night falls. Wolves and bears prowl in from the forest edges...', 'warn');
      sfx('playWolfHowl');
      const wolves = clamp(2 + Math.floor((Game.day - 1) / 2), 2, 5);
      for (let i = 0; i < wolves; i++) spawnEnemyAtEdge('wolf');
      if (Game.day >= 3) spawnEnemyAtEdge('bear');
    }
    updateHud(true);
  }

  /* ------------------------------------------------------------------ */
  /* Enemy spawning                                                      */
  /* ------------------------------------------------------------------ */
  function countHostiles() {
    let n = 0;
    for (let i = 0; i < Game.enemies.length; i++) { const e = Game.enemies[i]; if (e && !e.dead && e.hostile) n++; }
    return n;
  }
  function countAliveTrees() {
    const list = (Game.world && Game.world.trees) || Game.trees || [];
    let n = 0;
    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      if (t && t.alive !== false && !t.dead && !(typeof t.hp === 'number' && t.hp <= 0)) n++;
    }
    return n;
  }
  function enemyRadiusFor(type) {
    const def = (cfg().ENEMIES || {})[type] || {};
    const d = toNum(def.radius, type === 'bear' ? 24 : type === 'blood_alpha' ? 27 : type === 'deer' ? 16 : type === 'rabbit' ? 10 : 15);
    return Math.max(8, d);
  }
  function isSpawnClear(x, y, r) {
    const w = Game.world, W = DVW.World;
    if (!w || !isFinite(x) || !isFinite(y)) return false;
    const margin = 30 + r;
    if (x < margin || y < margin || x > w.width - margin || y > w.height - margin) return false;
    if (W && typeof W.isPointInPond === 'function' && W.isPointInPond(w, x, y, r + 12)) return false;
    const trees = w.trees || [];
    for (let i = 0; i < trees.length; i++) {
      const t = trees[i];
      if (!t || t.alive === false || t.dead) continue;
      if (Math.hypot(t.x - x, t.y - y) < toNum(t.radius, 22) + r + 8) return false;
    }
    const rocks = w.rocks || [];
    for (let i = 0; i < rocks.length; i++) {
      const k = rocks[i];
      if (!k || k.alive === false || k.dead) continue;
      if (Math.hypot(k.x - x, k.y - y) < toNum(k.radius, 24) + r + 8) return false;
    }
    const buildings = w.buildings || [];
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (!b || b.alive === false || b.destroyed || b.dead) continue;
      const br = Math.hypot(toNum(b.hw, toNum(b.width, 48) / 2), toNum(b.hh, toNum(b.height, 48) / 2));
      if (Math.hypot(b.x - x, b.y - y) < br + r + 10) return false;
    }
    const cf = w.campfire;
    if (cf && Math.hypot(cf.x - x, cf.y - y) < toNum(cf.radius, 26) + r + 14) return false;
    return true;
  }
  function spawnEnemy(type, x, y) {
    const E = DVW.Entities, w = Game.world;
    if (!E || typeof E.spawnEnemy !== 'function' || !w) return null;
    if (Game.enemies.length >= TUNE.maxEnemies) return null;
    let e = null;
    try { e = E.spawnEnemy(type, x, y); } catch (err) { e = null; }
    if (!e) return null;
    if (e.hostile && Game.day > 3) {
      const scale = 1 + Math.min(0.5, Math.floor((Game.day - 1) / 3) * 0.08);
      e.maxHp = Math.round(e.maxHp * scale);
      e.hp = e.maxHp;
    }
    Game.enemies.push(e);
    return e;
  }
  function findSpawnPoint(r, minDist, maxDist) {
    const w = Game.world, p = Game.player;
    if (!w) return null;
    const lo = toNum(minDist, 280), hi = Math.max(lo + 60, toNum(maxDist, lo + 240));
    for (let attempt = 0; attempt < 40; attempt++) {
      const a = Math.random() * TAU;
      const d = rand(lo, hi);
      const x = p ? p.x + Math.cos(a) * d : rand(80, w.width - 80);
      const y = p ? p.y + Math.sin(a) * d : rand(80, w.height - 80);
      if (!isSpawnClear(x, y, r)) continue;
      if (p && Math.hypot(x - p.x, y - p.y) < lo - 20) continue;
      return { x, y };
    }
    return null;
  }
  function spawnEnemyNear(type, minDist, maxDist) {
    const pt = findSpawnPoint(enemyRadiusFor(type), minDist, maxDist);
    if (pt) return spawnEnemy(type, pt.x, pt.y);
    return spawnEnemyAtEdge(type);
  }
  function spawnEnemyAtEdge(type) {
    const w = Game.world;
    if (!w) return null;
    const r = enemyRadiusFor(type);
    const margin = 36 + r;
    for (let attempt = 0; attempt < 34; attempt++) {
      const side = Math.floor(Math.random() * 4);
      const inset = rand(0, 90);
      let x, y;
      if (side === 0) { x = rand(margin, w.width - margin); y = margin + inset; }
      else if (side === 1) { x = w.width - margin - inset; y = rand(margin, w.height - margin); }
      else if (side === 2) { x = rand(margin, w.width - margin); y = w.height - margin - inset; }
      else { x = margin + inset; y = rand(margin, w.height - margin); }
      if (!isSpawnClear(x, y, r)) continue;
      return spawnEnemy(type, x, y);
    }
    const fallback = findSpawnPoint(r, 500, 950);
    return fallback ? spawnEnemy(type, fallback.x, fallback.y) : null;
  }
  function spawnPreyNear(minDist, maxDist, forceType) {
    const type = forceType || (Math.random() < 0.64 ? 'rabbit' : 'deer');
    const pt = findSpawnPoint(enemyRadiusFor(type), minDist, maxDist);
    if (!pt) return null;
    return spawnEnemy(type, pt.x, pt.y);
  }
  function aliveCount(list, predicate) {
    let n = 0;
    for (let i = 0; i < list.length; i++) { const e = list[i]; if (e && !e.dead && e.alive !== false && (!predicate || predicate(e))) n++; }
    return n;
  }
  function updateSpawning(dt) {
    if (!Game.world || !Game.player) return;
    const total = aliveCount(Game.enemies);
    if (Game.isNight) {
      const hostiles = countHostiles();
      Game.spawnTimer -= dt;
      if (Game.isBloodMoon) {
        Game.waveTimer -= dt;
        if (Game.waveTimer <= 0) {
          Game.waveTimer = 14;
          if (hostiles < TUNE.maxHostilesBlood && total < TUNE.maxEnemies) {
            Game.waveCount = (Game.waveCount || 0) + 1;
            for (let i = 0; i < 2; i++) spawnEnemyNear('wolf', 340, 600);
            if (Game.waveCount % 2 === 0 && hostiles + 2 < TUNE.maxHostilesBlood) spawnEnemyNear('bear', 380, 640);
            showToast('Another wave emerges under the Blood Moon!', 'danger');
            sfx('playWolfHowl');
          }
        }
        if (Game.spawnTimer <= 0) {
          Game.spawnTimer = 9;
          if (countHostiles() < TUNE.maxHostilesBlood && aliveCount(Game.enemies) < TUNE.maxEnemies) spawnEnemyAtEdge(Math.random() < 0.25 ? 'bear' : 'wolf');
        }
      } else if (Game.spawnTimer <= 0) {
        Game.spawnTimer = 11 + Math.random() * 4;
        if (hostiles < TUNE.maxHostiles && total < TUNE.maxEnemies) {
          spawnEnemyAtEdge((Game.day >= 4 && Math.random() < 0.24) ? 'bear' : 'wolf');
        }
      }
    } else {
      Game.preyTimer -= dt;
      if (Game.preyTimer <= 0) {
        Game.preyTimer = 8 + Math.random() * 4;
        const prey = aliveCount(Game.enemies, (e) => !e.hostile);
        if (prey < TUNE.maxPrey && total < TUNE.maxEnemies) {
          spawnPreyNear(220, 620);
          if (prey < 3) spawnPreyNear(240, 560);
        }
      }
      Game.spawnTimer -= dt;
      if (Game.spawnTimer <= 0) {
        Game.spawnTimer = 14 + Math.random() * 10;
        const hostiles = countHostiles();
        const chance = Game.day <= 1 ? 0.1 : 0.16;
        if (hostiles < 2 && total < TUNE.maxEnemies && Math.random() < chance) {
          if (spawnEnemyNear('wolf', 440, 700)) showToast('A lone wolf prowls the woods...', 'warn');
        }
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Player movement / survival                                          */
  /* ------------------------------------------------------------------ */
  function updatePlayer(dt) {
    const p = Game.player, W = DVW.World;
    if (!p || !Game.world) return;
    let mx = 0, my = 0;
    if (keys.a || keys.arrowleft) mx -= 1;
    if (keys.d || keys.arrowright) mx += 1;
    if (keys.w || keys.arrowup) my -= 1;
    if (keys.s || keys.arrowdown) my += 1;
    if (joy.active) { mx += joy.x; my += joy.y; }
    let len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; len = 1; }
    const moving = len > 0.08;
    let speed = toNum(p.speed, 210);
    if (toNum(p.warmth, 100) <= 0) speed *= 0.72;
    if (toNum(p.hunger, 100) <= 0) speed *= 0.8;
    p.vx = moving ? mx * speed : 0;
    p.vy = moving ? my * speed : 0;
    if (moving) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.facingAngle = Math.atan2(my, mx);
      p.facing = Math.cos(p.facingAngle) < 0 ? -1 : 1;
      p.flip = p.facing;
      p.walkPhase = toNum(p.walkPhase, 0) + dt * 10;
    }
    p.moving = moving;
    if (W && typeof W.resolveCollision === 'function') W.resolveCollision(Game.world, p, true);
  }
  function updateCampfireFuel(dt) {
    const cf = Game.campfire;
    if (!cf) return;
    if (cf.dead || cf.destroyed || cf.alive === false) { syncCampfireFields(cf); return; }
    const wasOut = !!cf.out || toNum(cf.fuel, 0) <= 0;
    if (toNum(cf.fuel, 0) > 0) cf.fuel = Math.max(0, toNum(cf.fuel, 0) - TUNE.fireDrain * dt);
    if (toNum(cf.fuel, 0) <= 0) { cf.fuel = 0; cf.out = true; }
    else cf.out = false;
    syncCampfireFields(cf);
    if (!wasOut && cf.out) {
      Game._fireOutNotified = true;
      showToast('The campfire has gone out! Add wood to relight it (SPACE nearby).', 'warn');
      updateHud(true);
    }
  }
  function updateSurvival(dt) {
    const p = Game.player, W = DVW.World;
    if (!p) return;
    updateCampfireFuel(dt);

    const maxW = Math.max(1, toNum(p.maxWarmth, 100));
    const maxH = Math.max(1, toNum(p.maxHunger, 100));
    const maxHp = Math.max(1, toNum(p.maxHp, 100));
    const warmRate = (W && typeof W.getWarmthAt === 'function' && Game.world) ? toNum(W.getWarmthAt(Game.world, p.x, p.y), 0) : 0;
    p.byFire = warmRate > 0;
    if (warmRate > 0) {
      p.warmth = Math.min(maxW, toNum(p.warmth, 0) + warmRate * TUNE.warmGain * dt);
    } else {
      let drain = TUNE.coldDrain;
      if (Game.isNight) drain *= TUNE.nightCold;
      if (Game.isBloodMoon) drain *= TUNE.bloodMoonCold;
      drain *= 1 - clamp(toNum(p.warmthDrainReduction, 0), 0, 0.8);
      p.warmth = Math.max(0, toNum(p.warmth, 0) - drain * dt);
    }

    let hungerRate = TUNE.hungerDrain;
    if (Game.isNight) hungerRate *= TUNE.nightHunger;
    if (p.byFire) hungerRate *= 0.9;
    p.hunger = Math.max(0, toNum(p.hunger, 0) - hungerRate * dt);

    let dmg = 0;
    if (toNum(p.warmth, 0) <= 0) dmg += TUNE.freezeDps;
    if (toNum(p.hunger, 0) <= 0) dmg += TUNE.starveDps;
    if (dmg > 0) {
      p.hp = Math.max(0, toNum(p.hp, 0) - dmg * dt);
    } else if (toNum(p.warmth, 0) >= TUNE.regenWarmth && toNum(p.hunger, 0) >= TUNE.regenHunger && toNum(p.hp, 0) < maxHp) {
      p.hp = Math.min(maxHp, toNum(p.hp, 0) + TUNE.hpRegen * dt);
    }
    p.warmth = clamp(toNum(p.warmth, 0), 0, maxW);
    p.hunger = clamp(toNum(p.hunger, 0), 0, maxH);
    p.hp = clamp(toNum(p.hp, 0), 0, maxHp);

    Game.warnTimer = toNum(Game.warnTimer, 0) - dt;
    if (Game.warnTimer <= 0) {
      if (toNum(p.hp, 0) <= 25) { showToast('You are badly hurt! Eat cooked meat (E) and warm up.', 'danger'); Game.warnTimer = 12; }
      else if (toNum(p.warmth, 0) <= 18) { showToast('You are freezing! Warm up by the campfire or brazier.', 'warn'); Game.warnTimer = 12; }
      else if (toNum(p.hunger, 0) <= 18) { showToast('You are starving! Cook and eat food (E).', 'warn'); Game.warnTimer = 12; }
      else Game.warnTimer = 3;
    }
    if (toNum(p.hp, 0) <= 0) endGame();
  }

  /* ------------------------------------------------------------------ */
  /* Main update                                                         */
  /* ------------------------------------------------------------------ */
  function syncPlayerRenderFields() {
    const p = Game.player;
    if (!p) return;
    if (!Number.isFinite(p.facingAngle)) p.facingAngle = -Math.PI / 2;
    p.facing = Math.cos(p.facingAngle) < 0 ? -1 : 1;
    p.flip = p.facing;
    p.attackTimer = Math.max(0, toNum(p.swingTimer, 0));
    p.attackDuration = toNum(p.swingDuration, 0.24);
    const m = Game.mitts;
    if (m) { m.thawMax = toNum(m.thawRequired, 100); m.thaw = toNum(m.thawProgress, 0); }
  }
  function resetRespawnedNodes() {
    const lists = [Game.world && Game.world.trees, Game.world && Game.world.rocks];
    for (let l = 0; l < lists.length; l++) {
      const list = lists[l];
      if (!Array.isArray(list)) continue;
      for (let i = 0; i < list.length; i++) {
        const n = list[i];
        if (!n || n.alive === false) continue;
        if (n.dead) n.dead = false;
        if (n.chopped) n.chopped = false;
        if (n.mined) n.mined = false;
        if (n.felled) n.felled = false;
        if (n.depleted) n.depleted = false;
      }
    }
  }
  function update(dt) {
    if (Game.mode !== 'playing') return;
    if (isOpen(ui.buildModal) || isOpen(ui.mittsModal)) return;
    updateShake(dt);
    const W = DVW.World, E = DVW.Entities, M = DVW.Minigames, p = Game.player;
    if (!p || !Game.world || !E) return;
    if (!p.inventory) ensureInventoryShape(p);

    updateDayNight(dt);
    if (Game.mode !== 'playing') return;

    updatePlayer(dt);
    if (W && typeof W.updateResources === 'function') W.updateResources(Game.world, dt);
    resetRespawnedNodes();

    const treesBefore = countAliveTrees();
    if (typeof E.updatePlayerAutoAction === 'function') E.updatePlayerAutoAction(Game, dt);
    updateMittsSystem(dt);
    if (typeof E.updateEnemies === 'function') E.updateEnemies(Game, dt);
    if (Game.mode !== 'playing') return;
    syncCampfireAfterDamage();
    if (toNum(p.hp, 0) <= 0) { endGame(); return; }
    if (typeof E.updateTowersAndProjectiles === 'function') E.updateTowersAndProjectiles(Game, dt);
    if (Game.mode !== 'playing') return;

    const treesAfter = countAliveTrees();
    if (treesAfter < treesBefore) Game.stats.treesChopped = (Game.stats.treesChopped || 0) + (treesBefore - treesAfter);

    /* Remove dead enemies after all hooks processed them. */
    if (Array.isArray(Game.enemies)) {
      let w = 0;
      for (let i = 0; i < Game.enemies.length; i++) {
        const e = Game.enemies[i];
        if (e && !e.dead && e.alive !== false && !(typeof e.hp === 'number' && e.hp <= 0)) Game.enemies[w++] = e;
      }
      Game.enemies.length = w;
    }

    if (typeof E.updateParticlesAndTexts === 'function') E.updateParticlesAndTexts(Game, dt);
    if (Game.fishing && Game.fishing.active && M && typeof M.updateFishing === 'function') M.updateFishing(Game, dt);

    updateSurvival(dt);
    if (Game.mode !== 'playing') return;

    updateSpawning(dt);
    Game.nightAlpha = computeNightAlpha();
    updatePlacement();
    syncPlayerRenderFields();
    updatePrompts();
    updateHud();

    Game.saveTimer = toNum(Game.saveTimer, 0) + dt;
    if (Game.saveTimer >= TUNE.autosave) { Game.saveTimer = 0; saveGame(); }
  }

  /* ------------------------------------------------------------------ */
  /* HUD / prompts                                                       */
  /* ------------------------------------------------------------------ */
  function phaseInfo() {
    if (Game.isBloodMoon) return { text: 'Blood Moon', dataPhase: 'night' };
    if (Game.isNight) return { text: 'Night', dataPhase: 'night' };
    const d = durations();
    const f = clamp(Game.timeInCycle / d.day, 0, 1);
    if (f < 0.22) return { text: 'Morning', dataPhase: 'morning' };
    if (f < 0.5) return { text: 'Afternoon', dataPhase: 'afternoon' };
    if (f < 0.8) return { text: 'Evening', dataPhase: 'evening' };
    return { text: 'Dusk', dataPhase: 'dusk' };
  }
  function objectiveText() {
    const m = Game.mitts, inv = inventory(), cf = Game.campfire, st = Game.stats || {}, p = Game.player;
    if (Game.isBloodMoon) return 'Blood Moon! Survive the waves and protect the campfire until dawn.';
    if (cf && (cf.dead || cf.destroyed || cf.alive === false)) return 'The campfire was destroyed! Rebuild it with ' + costText(TUNE.campfireRebuild) + ' (SPACE nearby).';
    if (m && m.frozen) {
      if (cf && !cf.out && toNum(cf.level, 1) >= 2) return 'Mitts is thawing by the hot campfire — or press SPACE next to Mitts to help.';
      return 'Mitts is frozen! Warm them with SPACE nearby, or upgrade the campfire to Lv.2.';
    }
    if (cf && (cf.out || toNum(cf.fuel, 0) <= 0)) return 'The campfire is out — relight it with 1 wood (SPACE at the fire).';
    if (Game.isNight) return 'Night has fallen. Keep the fire stoked and stay close to the warmth until dawn.';
    if (p && toNum(p.warmth, 100) < 35) return 'You are getting cold — warm up beside the campfire, brazier or cabin.';
    if ((inv.cooked || 0) > 0 && p && toNum(p.hunger, 100) < 55) return 'You have cooked meat — press E to eat and restore hunger and health.';
    if ((inv.meat || 0) > 0 && (inv.cooked || 0) === 0) return 'Cook the raw meat at the campfire or cooking spit (SPACE nearby), then press E to eat.';
    if ((Game.day || 1) === 1 && (st.treesChopped || 0) === 0 && (inv.wood || 0) < 6) return 'Chop pine trees for wood and mine boulders for stone — walk up to them and face them.';
    if ((Game.day || 1) === 1 && (Game.buildings || []).length === 0 && (inv.wood || 0) >= 4) return 'Open the Build menu (B) and place a Fence, Gate or Watchtower before nightfall.';
    if ((Game.day || 1) === 1 && cf && toNum(cf.level, 1) === 1 && (inv.wood || 0) >= 6 && (inv.stone || 0) >= 3) return 'Upgrade the campfire with SPACE (6 wood, 3 stone) to boost warmth and thaw Mitts faster.';
    if ((Game.day || 1) === 1) return 'Prepare for night: gather supplies, upgrade the campfire and keep it stoked.';
    if ((inv.cooked || 0) === 0 && (inv.meat || 0) === 0 && p && toNum(p.hunger, 100) < 65) return 'Hunt rabbits or deer, or fish at the pond, to keep your hunger up.';
    return 'Keep the campfire alive, strengthen your camp and outlast the winter.';
  }
  function updateVitalRow(barEl, ratio) {
    if (!barEl) return;
    const track = barEl.closest ? barEl.closest('.bar-track') : null;
    if (track) track.setAttribute('aria-valuenow', String(Math.round(clamp(ratio, 0, 1) * 100)));
    const row = barEl.closest ? barEl.closest('.vital') : null;
    if (row) {
      row.classList.toggle('low', ratio < 0.3 && ratio > 0.12);
      row.classList.toggle('critical', ratio <= 0.12);
    }
  }
  function updateCampfireHud() {
    if (!ui.campfireCard) return;
    const cf = Game.campfire;
    const dead = !!(cf && (cf.dead || cf.destroyed || cf.alive === false));
    const lit = !!(cf && !dead && !cf.out && toNum(cf.fuel, 0) > 0);
    const level = cf ? Math.max(1, Math.floor(toNum(cf.level, 1))) : 0;
    const maxFuel = cf ? Math.max(1, toNum(cf.maxFuel, 100)) : 100;
    const fuel = cf ? clamp(toNum(cf.fuel, 0), 0, maxFuel) : 0;
    const ratio = clamp(fuel / maxFuel, 0, 1);
    ui.campfireCard.classList.toggle('is-out', !lit);
    ui.campfireCard.classList.toggle('is-lit', lit);
    ui.campfireCard.classList.toggle('is-low', lit && ratio < 0.25);
    ui.campfireCard.classList.remove('is-unlit', 'is-cold', 'is-warning', 'is-low-fuel');
    if (ui.campfireFuel) ui.campfireFuel.style.width = (ratio * 100).toFixed(1) + '%';
    const meter = ui.campfireCard.querySelector('.campfire-meter');
    if (meter) meter.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    setText(ui.campfireLevel, cf ? (dead ? 'Destroyed' : lit ? 'Lv ' + level : 'Out') : 'Unlit');
    let sub = 'No campfire';
    if (cf) {
      if (dead) sub = 'Destroyed — rebuild with 8 wood, 5 stone';
      else if (!lit) sub = 'Out of fuel — add wood (SPACE nearby)';
      else if (ratio < 0.25) sub = 'Low fuel — ' + Math.round(fuel) + ' / ' + Math.round(maxFuel);
      else sub = Math.round(fuel) + ' / ' + Math.round(maxFuel) + ' fuel';
    }
    setText(ui.campfireFuelText, sub);
  }
  function updateHud(force) {
    const p = Game.player;
    if (!p) return;
    const inv = ensureInventoryShape(p) || {};
    const maxHp = Math.max(1, toNum(p.maxHp, 100));
    const maxW = Math.max(1, toNum(p.maxWarmth, 100));
    const maxH = Math.max(1, toNum(p.maxHunger, 100));
    const hpK = clamp(toNum(p.hp, 0) / maxHp, 0, 1);
    const wK = clamp(toNum(p.warmth, 0) / maxW, 0, 1);
    const hK = clamp(toNum(p.hunger, 0) / maxH, 0, 1);
    const phase = phaseInfo();
    const cf = Game.campfire;
    const counts = RES_KEYS.map((k) => Math.max(0, Math.floor(toNum(inv[k], 0))));
    const key = [
      Game.mode, Math.round(toNum(p.hp, 0)), Math.round(toNum(p.warmth, 0)), Math.round(toNum(p.hunger, 0)),
      counts.join(','), Game.day, phase.text, Game.isNight ? 1 : 0, Game.isBloodMoon ? 1 : 0, Math.round(Game.nightAlpha * 50),
      cf ? [Math.round(toNum(cf.fuel, 0)), Math.round(toNum(cf.maxFuel, 100)), toNum(cf.level, 1), cf.out ? 1 : 0, cf.dead || cf.destroyed ? 1 : 0].join(':') : 'nocf',
      Game.mitts ? (Game.mitts.frozen ? 1 : 0) + ':' + (Game.mitts.task || 'idle') + ':' + Math.round(toNum(Game.mitts.carryAmount, 0)) + ':' + (Game.mitts.state || '') + ':' + Math.round(toNum(Game.mitts.thawProgress, 0)) : '',
      objectiveText()
    ].join('|');
    if (!force && key === hudKey) return;
    hudKey = key;

    setBar(ui.barHp, hpK); setText(ui.valHp, String(Math.round(Math.max(0, toNum(p.hp, 0)))));
    setBar(ui.barWarmth, wK); setText(ui.valWarmth, String(Math.round(Math.max(0, toNum(p.warmth, 0)))));
    setBar(ui.barHunger, hK); setText(ui.valHunger, String(Math.round(Math.max(0, toNum(p.hunger, 0)))));
    updateVitalRow(ui.barHp, hpK);
    updateVitalRow(ui.barWarmth, wK);
    updateVitalRow(ui.barHunger, hK);

    RES_KEYS.forEach((k, i) => setText(ui.res[k], String(counts[i])));
    setText(ui.dayDisplay, 'Day ' + Game.day);
    setText(ui.phaseDisplay, phase.text);
    if (ui.phaseDisplay) ui.phaseDisplay.setAttribute('data-phase', phase.dataPhase);
    if (ui.dayIconUse) ui.dayIconUse.setAttribute('href', '#i-sun');
    setText(ui.objectiveText, objectiveText());
    updateCampfireHud();
    if (isOpen(ui.mittsModal)) updateMittsUi();
  }
  function updatePrompts() {
    if (!ui.interactPrompt) return;
    const pl = Game.placement, f = Game.fishing, p = Game.player;
    const placing = !!(pl && pl.active);
    let hint = '';
    if (Game.mode === 'playing' && placing) {
      hint = (pl.name || pl.typeId || 'Blueprint') + ' — ' + (pl.valid ? 'click / SPACE to place' : 'blocked here') + ' • R rotate • ESC cancel';
    }
    setPrompt(ui.placementHint, hint);
    if (ui.placementHint) ui.placementHint.classList.toggle('invalid', placing && !pl.valid);

    let prompt = '', touchLabel = 'Use', touchIconId = 'i-hand', fishLabel = 'Cast Line';
    if (Game.mode === 'playing' && p) {
      if (f && f.active) {
        const ph = String(f.phase || '');
        if (ph === 'bite') { fishLabel = 'Hook!'; touchLabel = 'Hook'; touchIconId = 'i-bait'; prompt = 'SPACE — Bite! Hook the fish now!'; }
        else if (ph === 'reeling') { fishLabel = 'Reel In!'; touchLabel = 'Reel'; touchIconId = 'i-bait'; prompt = 'SPACE — Reel! Stop the cursor in the green zone!'; }
        else { fishLabel = 'Waiting...'; touchLabel = 'Fish'; touchIconId = 'i-bait'; prompt = ''; }
      } else if (placing) {
        touchLabel = 'Place'; touchIconId = 'i-wrench';
      } else {
        const info = resolveCampInteraction();
        if (info) { prompt = info.prompt; touchLabel = info.touchLabel || 'Use'; touchIconId = info.touchIconId || 'i-hand'; }
      }
      if (prompt && Game.touchMode) prompt = prompt.replace(/^SPACE — /, 'Tap Use — ');
    }
    setPrompt(ui.interactPrompt, prompt);
    setText(ui.fishingBtnLabel, fishLabel);
    setText(ui.touchInteractLabel, touchLabel);
    if (ui.touchInteractUse) {
      const target = '#' + (touchIconId || 'i-hand');
      if (ui.touchInteractUse.getAttribute('href') !== target) ui.touchInteractUse.setAttribute('href', target);
    }
    if (ui.btnTouchInteract) ui.btnTouchInteract.setAttribute('aria-label', touchLabel);
  }

  /* ------------------------------------------------------------------ */
  /* Save / load / menu                                                  */
  /* ------------------------------------------------------------------ */
  function readSave() {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
      if (!d.player || typeof d.player !== 'object') return null;
      return d;
    } catch (e) { return null; }
  }
  function hasSave() { return !!readSave(); }
  function updateContinueButton() {
    if (!ui.btnContinueGame) return;
    const has = hasSave();
    ui.btnContinueGame.disabled = !has;
    ui.btnContinueGame.classList.toggle('disabled', !has);
    ui.btnContinueGame.setAttribute('aria-disabled', String(!has));
  }
  function clearSave() {
    try { window.localStorage.removeItem(SAVE_KEY); } catch (e) { /* storage is optional */ }
    updateContinueButton();
  }
  function saveGame() {
    if (Game.mode !== 'playing' && Game.mode !== 'paused') return false;
    const p = Game.player, cf = Game.campfire, m = Game.mitts, w = Game.world;
    if (!p || !w) return false;
    const st = Game.stats || (Game.stats = {});
    st.daysSurvived = Math.max(1, Math.floor(toNum(st.daysSurvived, 1)), Math.floor(toNum(Game.day, 1)));
    const trees = w.trees || Game.trees || [];
    const rocks = w.rocks || Game.rocks || [];
    const buildings = w.buildings || Game.buildings || [];
    const inv = ensureInventoryShape(p) || {};
    const invOut = {};
    RES_KEYS.forEach((k) => { invOut[k] = Math.max(0, Math.floor(toNum(inv[k], 0))); });
    const data = {
      v: 1,
      savedAt: Date.now(),
      seed: w.seed != null ? w.seed : null,
      day: Game.day,
      timeInCycle: Game.timeInCycle,
      nightHandled: Math.max(0, Math.floor(toNum(Game.nightHandled, 0))),
      stats: {
        daysSurvived: Math.max(1, Math.floor(toNum(st.daysSurvived, 1))),
        enemiesSlain: Math.max(0, Math.floor(toNum(st.enemiesSlain, 0))),
        treesChopped: Math.max(0, Math.floor(toNum(st.treesChopped, 0))),
        fishCaught: Math.max(0, Math.floor(toNum(st.fishCaught, 0))),
        mealsEaten: Math.max(0, Math.floor(toNum(st.mealsEaten, 0)))
      },
      depletedTreeIds: trees.filter((t) => t && t.alive === false && t.id != null).map((t) => String(t.id)),
      depletedRockIds: rocks.filter((r) => r && r.alive === false && r.id != null).map((r) => String(r.id)),
      player: {
        x: p.x, y: p.y, hp: p.hp, warmth: p.warmth, hunger: p.hunger, facingAngle: p.facingAngle,
        upgrades: Array.isArray(p.upgrades) ? p.upgrades.slice() : [],
        inventory: invOut
      },
      campfire: cf ? {
        fuel: cf.fuel, maxFuel: cf.maxFuel, level: cf.level, warmthRadius: cf.warmthRadius, lightRadius: cf.lightRadius,
        hp: cf.hp, maxHp: cf.maxHp, out: !!cf.out, dead: !!(cf.dead || cf.destroyed)
      } : null,
      mitts: m ? {
        x: m.x, y: m.y, task: m.task || 'idle', frozen: !!m.frozen, thawProgress: toNum(m.thawProgress, 0),
        thawRequired: Math.max(1, toNum(m.thawRequired, TUNE.mittsThawRequired)), hp: m.hp,
        carryType: m.carryType || null, carryAmount: toNum(m.carryAmount, 0)
      } : null,
      buildings: buildings.filter((b) => b && b.alive !== false && !b.destroyed && !b.dead).map((b) => ({
        typeId: b.typeId || b.type, x: b.x, y: b.y,
        rotation: toNum(b.rotation, toNum(b.rot, 0)),
        hp: toNum(b.hp, toNum(b.maxHp, 100)),
        fuel: (typeof b.fuel === 'number' && isFinite(b.fuel)) ? b.fuel : undefined
      }))
    };
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      updateContinueButton();
      return true;
    } catch (e) { return false; }
  }
  function showMenu(kind) {
    if (!ui.menuOverlay) return;
    resetShake();
    const paused = kind === 'paused', over = kind === 'gameover', title = !paused && !over;
    setVisible(ui.menuOverlay, true);
    if (over) {
      const st = Game.stats || {};
      const days = Math.max(1, Math.floor(toNum(st.daysSurvived, 1)), Math.floor(toNum(Game.day, 1)));
      const enemies = Math.max(0, Math.floor(toNum(st.enemiesSlain, 0)));
      const trees = Math.max(0, Math.floor(toNum(st.treesChopped, 0)));
      const fish = Math.max(0, Math.floor(toNum(st.fishCaught, 0)));
      setText(ui.gameoverStats, 'Days Survived: ' + days + ' · Enemies Slain: ' + enemies + ' · Trees Chopped: ' + trees + ' · Fish Caught: ' + fish);
    } else if (paused) {
      setText(ui.gameoverStats, 'Paused — Day ' + Game.day + ' · ' + phaseInfo().text);
    } else {
      setText(ui.gameoverStats, '');
    }
    if (ui.btnStartGame) {
      setVisible(ui.btnStartGame, true);
      ui.btnStartGame.disabled = false;
      setButtonLabel(ui.btnStartGame, paused ? 'Resume' : title ? 'Start Game' : 'Play Again');
    }
    if (ui.btnContinueGame) {
      setVisible(ui.btnContinueGame, title);
      updateContinueButton();
    }
    if (ui.btnRestartGame) {
      setVisible(ui.btnRestartGame, true);
      ui.btnRestartGame.disabled = false;
      setButtonLabel(ui.btnRestartGame, over ? 'Try Again' : 'Restart');
    }
  }
  function hideMenu() { setVisible(ui.menuOverlay, false); }
  function syncBodyMode() { if (document.body) document.body.dataset.mode = Game.mode; }
  function pauseGame() {
    if (Game.mode !== 'playing') return;
    resetShake();
    setVisible(ui.buildModal, false);
    setVisible(ui.mittsModal, false);
    if (Game.fishing && Game.fishing.active) cancelFishing(true);
    resetPlacement();
    clearKeys(); resetJoystickUi();
    Game.mode = 'paused';
    syncBodyMode();
    updateHud(true); updatePrompts();
    showMenu('paused');
    sfx('playClick');
    saveGame();
  }
  function resumeGame() {
    if (Game.mode !== 'paused') return;
    Game.mode = 'playing';
    syncBodyMode();
    hideMenu();
    clearKeys(); resetJoystickUi();
    sfx('playClick');
    updateHud(true); updatePrompts();
  }
  function togglePause() {
    if (Game.mode === 'playing') pauseGame();
    else if (Game.mode === 'paused') resumeGame();
  }
  function endGame() {
    if (Game.mode === 'gameover') return;
    resetShake();
    Game.mode = 'gameover';
    resetPlacement();
    cancelFishing(true);
    setVisible(ui.buildModal, false);
    setVisible(ui.mittsModal, false);
    clearKeys(); resetJoystickUi();
    const st = Game.stats || (Game.stats = { daysSurvived: 1, enemiesSlain: 0, treesChopped: 0, fishCaught: 0 });
    st.daysSurvived = Math.max(1, Math.floor(toNum(st.daysSurvived, 1)), Math.floor(toNum(Game.day, 1)));
    Game.isBloodMoon = false; Game.bloodMoon = false; Game.nightAlpha = 0;
    if (document.body) document.body.classList.remove('blood-moon-active');
    clearSave();
    syncBodyMode();
    updateHud(true); updatePrompts();
    showMenu('gameover');
    sfx('playDeath');
    showToast('You succumbed to the winter...', 'danger');
  }

  /* ------------------------------------------------------------------ */
  /* Run setup / new game / load                                         */
  /* ------------------------------------------------------------------ */
  function ensureRenderer() {
    const R = DVW.Renderer;
    if (!R || !ui.canvas) return;
    if (!renderer && typeof R.create === 'function') {
      try { renderer = R.create(ui.canvas); } catch (e) { renderer = null; }
    }
    if (renderer && typeof R.resize === 'function') {
      try { R.resize(renderer, window.innerWidth || 1280, window.innerHeight || 720); } catch (e) { /* ignore */ }
    }
  }
  function setupRun(data) {
    resetShake();
    const W = DVW.World, E = DVW.Entities, M = DVW.Minigames;
    registerDefs();
    const seed = data && data.seed != null ? data.seed : ((Date.now() ^ 0x9e3779b9) >>> 0);
    const world = W.create(seed) || {};
    if (!Array.isArray(world.trees)) world.trees = [];
    if (!Array.isArray(world.rocks)) world.rocks = [];
    if (!Array.isArray(world.buildings)) world.buildings = [];
    if (!Array.isArray(world.snowDrifts)) world.snowDrifts = [];
    if (world.pond) {
      const pond = world.pond;
      const h = pond.hole && typeof pond.hole === 'object' ? pond.hole : {};
      pond.hole = {
        x: toNum(h.x, toNum(pond.holeX, toNum(pond.x, 0) + toNum(pond.rx, 145) * 0.3)),
        y: toNum(h.y, toNum(pond.holeY, toNum(pond.y, 0) + toNum(pond.ry, 95) * 0.22)),
        r: toNum(h.r, toNum(pond.holeRadius, 20))
      };
    }
    Game.world = world;
    Game.trees = world.trees;
    Game.rocks = world.rocks;
    Game.buildings = world.buildings;
    Game.campfire = world.campfire || null;
    Game.pond = world.pond || null;
    Game.snowDrifts = world.snowDrifts || [];

    /* Restore depleted nodes from save */
    if (data && Array.isArray(data.depletedTreeIds)) {
      const deadT = new Set(data.depletedTreeIds.map(String));
      world.trees.forEach((t, i) => {
        if (!t) return;
        const id = t.id != null ? String(t.id) : 'tree-' + (i + 1);
        if (!deadT.has(id)) return;
        t.alive = false; t.dead = true; t.hp = 0; t.respawnTimer = 0;
      });
    }
    if (data && Array.isArray(data.depletedRockIds)) {
      const deadR = new Set(data.depletedRockIds.map(String));
      world.rocks.forEach((r, i) => {
        if (!r) return;
        const id = r.id != null ? String(r.id) : 'rock-' + (i + 1);
        if (!deadR.has(id)) return;
        r.alive = false; r.dead = true; r.hp = 0; r.respawnTimer = 0;
      });
    }

    /* Campfire */
    const cf = Game.campfire;
    if (cf) {
      initCampfire(cf);
      if (data && data.campfire && typeof data.campfire === 'object') {
        const sc = data.campfire;
        ['fuel', 'maxFuel', 'level', 'warmthRadius', 'lightRadius', 'hp', 'maxHp'].forEach((k) => {
          if (typeof sc[k] === 'number' && isFinite(sc[k])) cf[k] = sc[k];
        });
        cf.level = Math.max(1, Math.floor(toNum(cf.level, 1)));
        const ldef = (cfg().CAMPFIRE_LEVELS || {})[cf.level] || {};
        if (ldef.maxFuel) cf.maxFuel = Math.max(cf.maxFuel, ldef.maxFuel);
        cf.fuel = clamp(toNum(cf.fuel, 0), 0, Math.max(1, cf.maxFuel));
        cf.maxHp = Math.max(1, toNum(cf.maxHp, TUNE.campfireHp));
        if (sc.dead) { cf.dead = true; cf.destroyed = true; cf.alive = false; cf.hp = 0; cf.fuel = 0; }
        else { cf.dead = false; cf.destroyed = false; cf.alive = true; cf.hp = clamp(toNum(cf.hp, cf.maxHp), 1, cf.maxHp); }
      }
      syncCampfireFields(cf);
    }

    /* Buildings */
    if (data && Array.isArray(data.buildings)) {
      data.buildings.forEach((sb) => {
        if (!sb || !sb.typeId) return;
        const rot = toNum(sb.rotation, 0);
        const b = W.addBuilding(world, sb.typeId, toNum(sb.x, 0), toNum(sb.y, 0), rot, { force: true });
        if (!b) return;
        normalizeBuilding(b, getBuildingDef(sb.typeId));
        if (typeof sb.hp === 'number' && isFinite(sb.hp)) b.hp = clamp(sb.hp, 1, Math.max(1, toNum(b.maxHp, 100)));
        if (typeof sb.fuel === 'number' && isFinite(sb.fuel)) {
          const def = getBuildingDef(sb.typeId) || {};
          b.maxFuel = Math.max(1, toNum(b.maxFuel, toNum(def.maxFuel, sb.fuel)));
          b.fuel = clamp(sb.fuel, 0, b.maxFuel);
        }
        b.alive = true; b.dead = false; b.destroyed = false;
      });
      Game.buildings = world.buildings;
    }

    /* Player */
    const P = cfg().PLAYER || {};
    const p = E.createPlayer();
    p.maxHp = Math.max(1, toNum(P.maxHp, toNum(p.maxHp, 100)));
    p.hp = p.maxHp;
    p.maxWarmth = Math.max(1, toNum(P.maxWarmth, toNum(p.maxWarmth, 100)));
    p.warmth = p.maxWarmth;
    p.maxHunger = Math.max(1, toNum(P.maxHunger, toNum(p.maxHunger, 100)));
    p.hunger = p.maxHunger;
    p.speed = toNum(P.speed, toNum(p.speed, 210));
    p.attackRange = toNum(P.attackRange, 72);
    p.attackDamage = toNum(p.attackDamage, 14);
    p.gatherSpeed = 1;
    p.warmthDrainReduction = 0;
    p.swingTimer = 0; p.actionCooldown = 0; p.hurtTimer = 0;
    p.baseSwingDuration = toNum(p.swingDuration, 0.24);
    p.swingDuration = p.baseSwingDuration;
    p.upgrades = [];
    if (!p.inventory || typeof p.inventory !== 'object') p.inventory = {};
    RES_KEYS.forEach((k) => { if (!(k in p.inventory)) p.inventory[k] = 0; });
    ensureInventoryShape(p);
    p.facingAngle = -Math.PI / 2; p.facing = 1; p.flip = 1; p.moving = false; p.vx = 0; p.vy = 0;
    if (cf) { p.x = cf.x; p.y = cf.y + 78; }
    if (data && data.player && typeof data.player === 'object') {
      const sp = data.player;
      if (Array.isArray(sp.upgrades)) p.upgrades = sp.upgrades.filter((id) => typeof id === 'string' && upgradeDef(id));
      p.upgrades.forEach((id) => { const u = upgradeDef(id); if (u) applyUpgradeBonuses(p, u.bonuses || {}, false); });
      if (sp.inventory && typeof sp.inventory === 'object') {
        RES_KEYS.forEach((k) => { const n = Number(sp.inventory[k]); if (isFinite(n)) p.inventory[k] = Math.max(0, Math.floor(n)); });
      }
      if (Number.isFinite(+sp.x) && Number.isFinite(+sp.y)) { p.x = +sp.x; p.y = +sp.y; }
      if (Number.isFinite(+sp.facingAngle)) p.facingAngle = +sp.facingAngle;
      if (Number.isFinite(+sp.hp)) p.hp = clamp(+sp.hp, 1, p.maxHp);
      if (Number.isFinite(+sp.warmth)) p.warmth = clamp(+sp.warmth, 0, p.maxWarmth);
      if (Number.isFinite(+sp.hunger)) p.hunger = clamp(+sp.hunger, 0, p.maxHunger);
    }
    p.x = clamp(toNum(p.x, world.width / 2), 20, Math.max(20, world.width - 20));
    p.y = clamp(toNum(p.y, world.height / 2), 20, Math.max(20, world.height - 20));
    if (W && typeof W.resolveCollision === 'function') W.resolveCollision(world, p, true);
    Game.player = p;

    /* Mitts */
    const m = E.createMitts();
    m.task = 'idle';
    m.frozen = true; m.thawProgress = 0; m.thawRequired = TUNE.mittsThawRequired; m.thawMax = m.thawRequired; m.thaw = 0;
    m.carryType = null; m.carryAmount = 0; m.hp = toNum(m.hp, toNum(m.maxHp, 120));
    m.state = 'IDLE'; m.targetId = null; m.actionTimer = 0; m.walkPhase = 0; m.facingAngle = 0;
    m.x = cf ? cf.x - 72 : world.width / 2 - 72;
    m.y = cf ? cf.y + 50 : world.height / 2 + 50;
    if (data && data.mitts && typeof data.mitts === 'object') {
      const sm = data.mitts;
      if (Number.isFinite(+sm.x) && Number.isFinite(+sm.y)) { m.x = +sm.x; m.y = +sm.y; }
      if (TASK_LABELS[sm.task]) m.task = sm.task;
      m.thawRequired = Math.max(1, toNum(sm.thawRequired, TUNE.mittsThawRequired));
      m.frozen = sm.frozen !== false;
      m.thawProgress = m.frozen ? clamp(toNum(sm.thawProgress, 0), 0, m.thawRequired) : m.thawRequired;
      if (Number.isFinite(+sm.hp)) m.hp = Math.max(1, +sm.hp);
      m.carryType = sm.carryType || null;
      m.carryAmount = Math.max(0, toNum(sm.carryAmount, 0));
    }
    m.x = clamp(toNum(m.x, world.width / 2), 20, Math.max(20, world.width - 20));
    m.y = clamp(toNum(m.y, world.height / 2), 20, Math.max(20, world.height - 20));
    m.thawMax = m.thawRequired; m.thaw = toNum(m.thawProgress, 0);
    m._activeTask = m.task;
    Game.mitts = m;

    /* Fishing */
    Game.fishing = initialFishing();
    if (M && typeof M.cancelFishing === 'function') { try { M.cancelFishing(Game); } catch (e) { /* ignore */ } }

    /* Runtime state */
    Game.enemies = [];
    Game.projectiles = [];
    Game.particles = [];
    Game.floatingTexts = [];
    resetPlacement();
    Game.activeBuildTab = 'buildings';
    const d = durations();
    if (data) {
      Game.day = Math.max(1, Math.floor(toNum(data.day, 1)));
      Game.timeInCycle = clamp(toNum(data.timeInCycle, 0), 0, d.total - 0.001);
      if (Game.timeInCycle >= d.day && data.isNight === false) Game.timeInCycle = d.day - 0.01;
      Game.nightHandled = Math.max(0, Math.floor(toNum(data.nightHandled, 0)));
    } else {
      Game.day = 1; Game.timeInCycle = 0; Game.nightHandled = 0;
    }
    Game.isNight = Game.timeInCycle >= d.day;
    Game.isBloodMoon = !!(Game.isNight && Game.day % bloodMoonInterval() === 0);
    Game.bloodMoon = Game.isBloodMoon;
    Game.dayTime = (0.25 + Game.timeInCycle / d.total) % 1;
    Game.nightAlpha = computeNightAlpha();
    const ss = data && data.stats && typeof data.stats === 'object' ? data.stats : {};
    const intStat = (k, fb) => Math.max(0, Math.floor(toNum(ss[k], fb)));
    Game.stats = {
      daysSurvived: Math.max(Game.day, intStat('daysSurvived', 1)),
      enemiesSlain: intStat('enemiesSlain', 0),
      treesChopped: intStat('treesChopped', 0),
      fishCaught: intStat('fishCaught', 0),
      mealsEaten: intStat('mealsEaten', 0)
    };
    Game.spawnTimer = 9 + Math.random() * 4;
    Game.waveTimer = 14;
    Game.preyTimer = 4;
    Game.warnTimer = 6;
    Game.waveCount = 0;
    Game.saveTimer = 0;
    Game._fireOutNotified = !!(cf && (cf.out || toNum(cf.fuel, 0) <= 0));
    Game._fireDestroyedNotified = !!(cf && (cf.dead || cf.destroyed));
    hudKey = '';
    ensureInventoryShape(p);
    syncPlayerRenderFields();
    syncNightFlags();
  }
  function spawnAmbientPrey(rabbits, deer) {
    for (let i = 0; i < (rabbits || 0); i++) spawnPreyNear(240, 560, 'rabbit');
    for (let i = 0; i < (deer || 0); i++) spawnPreyNear(260, 600, 'deer');
  }
  function startGame(saveData) {
    const data = saveData && typeof saveData === 'object' && !Array.isArray(saveData) ? saveData : null;
    if (!DVW.World || !DVW.Entities) { showToast('Game modules failed to load.', 'danger'); return false; }
    resetShake();
    if (DVW.Audio && typeof DVW.Audio.init === 'function') { try { DVW.Audio.init(); } catch (e) { /* ignore */ } }
    cancelFishing(true);
    setVisible(ui.buildModal, false);
    setVisible(ui.mittsModal, false);
    hideMenu();
    clearKeys(); resetJoystickUi();
    if (!data) clearSave();
    setupRun(data);
    ensureRenderer();
    Game.mode = 'playing';
    syncBodyMode();
    spawnAmbientPrey(4, 2);
    if (Game.isNight && Game.nightHandled !== Game.day) beginNight();
    updateHud(true); updatePrompts();
    if (!data) { saveGame(); showToast('A cold winter begins... Keep the campfire alive and survive.', 'info'); }
    else { updateContinueButton(); showToast('Welcome back to the winter camp.', 'good'); }
    return true;
  }
  function loadGame() {
    const data = readSave();
    if (!data) { showToast('No saved game found.', 'warn'); updateContinueButton(); return false; }
    return startGame(data);
  }
  function startNewGame() { return startGame(null); }

  /* ------------------------------------------------------------------ */
  /* Input: keyboard / mouse / touch                                     */
  /* ------------------------------------------------------------------ */
  function onEscape() {
    if (isOpen(ui.buildModal)) { setVisible(ui.buildModal, false); clearKeys(); updatePrompts(); return; }
    if (isOpen(ui.mittsModal)) { setVisible(ui.mittsModal, false); clearKeys(); updatePrompts(); return; }
    if (Game.mode === 'paused') { resumeGame(); return; }
    if (Game.mode !== 'playing') return;
    if (Game.placement && Game.placement.active) { cancelPlacement(); return; }
    if (Game.fishing && Game.fishing.active) { cancelFishing(false); return; }
    pauseGame();
  }
  function isTypingTarget(t) {
    if (!t) return false;
    const tag = String(t.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable === true;
  }
  const MOVE_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
  function onKeyDown(e) {
    const t = e.target || {};
    if (isTypingTarget(t)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = String(e.key || '').toLowerCase();
    if (!k) return;
    if (k === 'escape') { e.preventDefault(); onEscape(); return; }
    if (k === 'm' && !e.repeat) { toggleMute(); return; }
    const buildOpen = isOpen(ui.buildModal), mittsOpen = isOpen(ui.mittsModal);
    if (buildOpen || mittsOpen) {
      const isBtn = String(t.tagName || '').toLowerCase() === 'button' && t.closest && t.closest('#build-modal,#mitts-modal');
      if (isBtn && (k === ' ' || k === 'spacebar' || k === 'enter')) return; /* native button activation */
      if (k === 'b' && !e.repeat) {
        e.preventDefault();
        if (buildOpen) toggleBuildModal(false);
        else { setVisible(ui.mittsModal, false); toggleBuildModal(true); }
        return;
      }
      if (k === ' ' || k === 'spacebar' || k === 'enter' || k.indexOf('arrow') === 0) e.preventDefault();
      return;
    }
    if (Game.mode !== 'playing') return;
    if (k === ' ' || k === 'spacebar' || k === 'enter') {
      e.preventDefault();
      if (!e.repeat) interact();
      return;
    }
    if (k === 'b') {
      e.preventDefault();
      if (e.repeat) return;
      if (Game.placement && Game.placement.active) cancelPlacement(true);
      toggleBuildModal();
      return;
    }
    if (k === 'r') {
      if (e.repeat) return;
      if (Game.placement && Game.placement.active) { e.preventDefault(); rotatePlacement(); }
      return;
    }
    if (k === 'e') {
      if (!e.repeat) { e.preventDefault(); eat(); }
      return;
    }
    if (MOVE_KEYS.includes(k)) { e.preventDefault(); keys[k] = true; }
  }
  function onKeyUp(e) {
    const k = String(e.key || '').toLowerCase();
    if (k && k in keys) keys[k] = false;
  }
  function onBlur() { clearKeys(); resetJoystickUi(); }
  function onResize() {
    const R = DVW.Renderer;
    if (renderer && R && typeof R.resize === 'function') {
      try { R.resize(renderer, window.innerWidth || 1280, window.innerHeight || 720); } catch (e) { /* ignore */ }
    }
  }
  function canvasScreenPos(ev) {
    const c = ui.canvas;
    const rect = c.getBoundingClientRect();
    const rw = (renderer && renderer.width) || rect.width || 1;
    const rh = (renderer && renderer.height) || rect.height || 1;
    const sx = rect.width > 0 ? rw / rect.width : 1;
    const sy = rect.height > 0 ? rh / rect.height : 1;
    return { x: (ev.clientX - rect.left) * sx, y: (ev.clientY - rect.top) * sy };
  }
  function bindCanvas() {
    const c = ui.canvas;
    if (!c) return;
    c.addEventListener('pointermove', (ev) => {
      const pos = canvasScreenPos(ev);
      pointer.x = pos.x; pointer.y = pos.y;
      if (Game.mode === 'playing' && Game.placement && Game.placement.active && ev.pointerType !== 'touch') {
        pointer.active = true;
        updatePlacement();
        updatePrompts();
      }
    });
    c.addEventListener('pointerdown', (ev) => {
      if (Game.mode !== 'playing' || !Game.placement || !Game.placement.active) return;
      const pos = canvasScreenPos(ev);
      pointer.x = pos.x; pointer.y = pos.y;
      if (ev.button === 2) {
        ev.preventDefault();
        cancelPlacement();
        return;
      }
      if (ev.pointerType === 'touch' || ev.pointerType === 'pen') {
        /* Touch players position the blueprint in front of themselves and confirm with the Use button. */
        pointer.active = false;
        updatePlacement();
        updatePrompts();
        return;
      }
      if (ev.button !== 0) return;
      ev.preventDefault();
      pointer.active = true;
      updatePlacement();
      confirmPlacement();
    });
    c.addEventListener('contextmenu', (ev) => {
      ev.preventDefault();
      if (Game.mode === 'playing' && Game.placement && Game.placement.active) cancelPlacement();
    });
  }
  function syncMuteButton() {
    if (!ui.btnMute) return;
    const muted = !!(DVW.Audio && typeof DVW.Audio.isMuted === 'function' && DVW.Audio.isMuted());
    ui.btnMute.setAttribute('aria-pressed', muted ? 'true' : 'false');
    ui.btnMute.classList.toggle('is-muted', muted);
    ui.btnMute.classList.toggle('muted', muted);
    ui.btnMute.title = muted ? 'Unmute audio' : 'Mute audio';
    ui.btnMute.setAttribute('aria-label', muted ? 'Unmute audio' : 'Mute audio');
  }
  function toggleMute() {
    if (!DVW.Audio || typeof DVW.Audio.toggleMute !== 'function') return;
    let muted = false;
    try { muted = DVW.Audio.toggleMute(); } catch (e) { return; }
    syncMuteButton();
    showToast(muted ? 'Audio muted.' : 'Audio unmuted.', 'info');
  }

  /* ---- Touch controls ---- */
  function resetJoystickUi() {
    joy.x = 0; joy.y = 0; joy.active = false; joy.id = null;
    if (ui.joystickKnob) ui.joystickKnob.style.transform = 'translate(0px, 0px)';
    if (ui.joystickZone) ui.joystickZone.classList.remove('active');
  }
  function setTouchMode(on, silent) {
    Game.touchMode = !!on;
    if (document.body) document.body.classList.toggle('touch-device', Game.touchMode);
    if (ui.touchControls) {
      ui.touchControls.classList.toggle('hidden', !Game.touchMode);
      ui.touchControls.setAttribute('aria-hidden', Game.touchMode ? 'false' : 'true');
    }
    if (!Game.touchMode) resetJoystickUi();
    if (!silent) { sfx('playClick'); showToast(Game.touchMode ? 'Touch controls enabled.' : 'Touch controls hidden.', 'info'); }
    updatePrompts();
  }
  function detectTouchMode() {
    try {
      if (typeof window.matchMedia === 'function') {
        if (window.matchMedia('(pointer: coarse)').matches) return true;
        if ((navigator.maxTouchPoints || 0) > 0 && window.matchMedia('(any-pointer: coarse)').matches) return true;
      }
    } catch (e) { /* ignore */ }
    return false;
  }
  function enableTouchFromEvent() {
    if (!Game.touchMode) setTouchMode(true, true);
  }
  function bindJoystick() {
    const zone = ui.joystickZone, knob = ui.joystickKnob;
    if (!zone) return;
    let pointerId = null, cx = 0, cy = 0, maxR = 44;
    const updateFrom = (clientX, clientY) => {
      let dx = clientX - cx, dy = clientY - cy;
      const len = Math.hypot(dx, dy) || 1;
      const cl = Math.min(len, maxR);
      dx = (dx / len) * cl; dy = (dy / len) * cl;
      const nx = dx / maxR, ny = dy / maxR, dead = 0.14;
      joy.x = Math.abs(nx) < dead ? 0 : nx;
      joy.y = Math.abs(ny) < dead ? 0 : ny;
      joy.active = true;
      if (knob) knob.style.transform = 'translate(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px)';
    };
    const end = (ev) => {
      if (pointerId === null) return;
      if (ev && ev.pointerId !== undefined && ev.pointerId !== pointerId) return;
      const pid = pointerId;
      pointerId = null;
      resetJoystickUi();
      if (zone.releasePointerCapture) { try { zone.releasePointerCapture(pid); } catch (e) { /* ignore */ } }
    };
    zone.addEventListener('pointerdown', (ev) => {
      if (Game.mode !== 'playing') return;
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      ev.preventDefault();
      enableTouchFromEvent();
      const r = zone.getBoundingClientRect();
      cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      maxR = Math.max(26, (r.width || 112) / 2 - 14);
      pointerId = ev.pointerId;
      joy.id = pointerId;
      zone.classList.add('active');
      try { zone.setPointerCapture(pointerId); } catch (e) { /* ignore */ }
      updateFrom(ev.clientX, ev.clientY);
    });
    zone.addEventListener('pointermove', (ev) => {
      if (pointerId === null || ev.pointerId !== pointerId) return;
      ev.preventDefault();
      updateFrom(ev.clientX, ev.clientY);
    });
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
    zone.addEventListener('lostpointercapture', () => { pointerId = null; resetJoystickUi(); });
  }
  function bindTouchAutoEnable() {
    window.addEventListener('touchstart', enableTouchFromEvent, { passive: true, capture: true });
    window.addEventListener('pointerdown', (ev) => { if (ev.pointerType === 'touch') enableTouchFromEvent(); }, true);
  }

  /* ---- UI bindings ---- */
  function bindUi() {
    const on = (el, ev, fn) => { if (el) el.addEventListener(ev, fn); };
    on(ui.btnStartGame, 'click', () => {
      if (Game.mode === 'paused') { resumeGame(); return; }
      startNewGame();
    });
    on(ui.btnContinueGame, 'click', () => { if (!ui.btnContinueGame.disabled) loadGame(); });
    on(ui.btnRestartGame, 'click', () => { startNewGame(); });
    on(ui.btnMute, 'click', toggleMute);
    on(ui.btnBuildMenu, 'click', () => toggleBuildModal());
    on(ui.btnPause, 'click', togglePause);
    on(ui.btnCloseBuild, 'click', () => { setVisible(ui.buildModal, false); clearKeys(); updatePrompts(); });
    on(ui.btnCloseMitts, 'click', () => { setVisible(ui.mittsModal, false); clearKeys(); updatePrompts(); });
    Object.keys(ui.tabButtons).forEach((tab) => on(ui.tabButtons[tab], 'click', () => setBuildTab(tab)));
    on(ui.buildGrid, 'click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('.build-item') : null;
      if (!btn || btn.disabled) return;
      const id = btn.getAttribute('data-build-id');
      const tab = btn.getAttribute('data-tab') || Game.activeBuildTab;
      if (!id) return;
      if (tab === 'upgrades') {
        const item = upgradeDef(id);
        if (item) buyUpgrade(item);
        return;
      }
      const item = catalog(tab).find((x) => String(x.id) === String(id));
      if (item) selectBlueprint(tab, item);
    });
    (ui.taskButtons || []).forEach((btn) => on(btn, 'click', () => setMittsTask(btn.getAttribute('data-task'))));
    on(ui.btnFishAction, 'click', fishingAction);
    on(ui.btnTouchBuild, 'click', () => toggleBuildModal());
    on(ui.btnTouchEat, 'click', () => eat());
    on(ui.btnTouchRotate, 'click', () => { if (Game.mode === 'playing') { rotatePlacement(); updateHud(true); updatePrompts(); } });
    on(ui.btnTouchInteract, 'click', () => interact());
    on(ui.buildModal, 'click', (e) => { if (e.target === ui.buildModal) { setVisible(ui.buildModal, false); clearKeys(); updatePrompts(); } });
    on(ui.mittsModal, 'click', (e) => { if (e.target === ui.mittsModal) { setVisible(ui.mittsModal, false); clearKeys(); updatePrompts(); } });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);
    window.addEventListener('pagehide', () => { if (Game.mode === 'playing' || Game.mode === 'paused') saveGame(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && (Game.mode === 'playing' || Game.mode === 'paused')) saveGame(); });
  }

  /* ------------------------------------------------------------------ */
  /* Entity hooks used by DVW.Entities                                    */
  /* ------------------------------------------------------------------ */
  Game.onEnemyKilled = function (enemy) {
    if (enemy && enemy.hostile === true) Game.stats.enemiesSlain = (Game.stats.enemiesSlain || 0) + 1;
    updateHud();
  };
  Game.onPlayerDeath = function () { endGame(); };
  Game.onPlayerHurt = function () { /* Entities handles feedback; HUD refreshes next frame */ };
  Game.onMittsThawed = function (mitts) {
    if (mitts) { mitts.thawProgress = toNum(mitts.thawRequired, TUNE.mittsThawRequired); mitts.thawMax = mitts.thawRequired; mitts.thaw = mitts.thawProgress; }
    showToast('Mitts is thawed! Press SPACE nearby to give orders.', 'good');
    updateMittsUi(); updateHud(true); updatePrompts();
  };
  Game.onMittsDeposit = function (mitts, type, amount) {
    const label = RES_LABELS[type] || String(type || 'supplies');
    showToast((mitts && mitts.name ? mitts.name : 'Mitts') + ' delivered ' + amount + ' ' + label + '.', 'good');
    updateHud(true);
  };
  Game.onStructureDestroyed = function (structure, kind) {
    if (kind === 'campfire' || structure === Game.campfire) return;
    const def = structure ? getBuildingDef(structure.typeId || structure.type) : null;
    showToast((def && def.name ? def.name : 'A structure') + ' was destroyed!', 'danger');
    updateHud(true);
  };
  Game.onCampfireDestroyed = function (fire) {
    Game._fireDestroyedNotified = true;
    if (fire) { fire.dead = true; fire.destroyed = true; fire.alive = false; fire.hp = 0; fire.fuel = 0; fire.out = true; fire.lit = false; fire.extinguished = true; }
    showToast('The campfire was destroyed! Rebuild it with ' + costText(TUNE.campfireRebuild) + ' (SPACE nearby).', 'danger');
    updateHud(true); updatePrompts();
  };

  /* ------------------------------------------------------------------ */
  /* Main loop / init                                                    */
  /* ------------------------------------------------------------------ */
  function frame(ts) {
    window.requestAnimationFrame(frame);
    const dt = lastTs ? clamp((ts - lastTs) / 1000, 0, 0.05) : 0;
    lastTs = ts;
    if (Game.mode === 'playing') {
      try { update(dt); } catch (err) {
        if (!frame.updateErrLogged) { frame.updateErrLogged = true; if (window.console) console.error('DVW.Game update error:', err); }
      }
    }
    syncPlayerRenderFields();
    const R = DVW.Renderer;
    if (renderer && R && typeof R.render === 'function') {
      try { R.render(renderer, Game, Game.mode === 'paused' ? 0 : dt); } catch (err) {
        if (!frame.renderErrLogged) { frame.renderErrLogged = true; if (window.console) console.error('DVW.Renderer error:', err); }
      }
    }
    /* Keep the fishing button label / prompts in sync when minigame phases change outside update(). */
    if (Game.mode === 'playing' && Game.fishing && Game.fishing.active) updatePrompts();
  }
  function init() {
    if (Game._inited) return;
    Game._inited = true;
    cacheUi();
    registerDefs();
    bindUi();
    bindCanvas();
    bindJoystick();
    bindTouchAutoEnable();
    ensureRenderer();
    setVisible(ui.buildModal, false);
    setVisible(ui.mittsModal, false);
    setTouchMode(detectTouchMode(), true);
    syncMuteButton();
    if (DVW.Audio && typeof DVW.Audio.init === 'function') { try { DVW.Audio.init(); } catch (e) { /* ignore */ } }

    /* Build a live camp so the title screen has a world behind it. */
    cancelFishing(true);
    setupRun(null);
    spawnAmbientPrey(3, 1);
    Game.mode = 'menu';
    syncBodyMode();
    showMenu('title');
    updateHud(true);
    updatePrompts();
    window.requestAnimationFrame(frame);
  }

  /* Public API */
  Game.init = init;
  Game.start = function () { return startGame(null); };
  Game.startGame = startGame;
  Game.newGame = startNewGame;
  Game.startNewGame = startNewGame;
  Game.restartGame = startNewGame;
  Game.continueGame = loadGame;
  Game.loadGame = loadGame;
  Game.save = saveGame;
  Game.saveGame = saveGame;
  Game.readSave = readSave;
  Game.clearSave = clearSave;
  Game.interact = interact;
  Game.eat = eat;
  Game.eatFood = eat;
  Game.addShake = addShake;
  Game.resetShake = resetShake;
  Game.togglePause = togglePause;
  Game.pause = pauseGame;
  Game.resume = resumeGame;
  Game.toggleBuildModal = toggleBuildModal;
  Game.setBuildTab = setBuildTab;
  Game.openMittsModal = openMittsModal;
  Game.setMittsTask = setMittsTask;
  Game.toggleMute = toggleMute;
  Game.cancelPlacement = cancelPlacement;
  Game.rotatePlacement = rotatePlacement;
  Game.confirmPlacement = confirmPlacement;
  Game.placeAt = function (x, y) {
    if (!Game.placement || !Game.placement.active) return false;
    if (Number.isFinite(Number(x))) Game.placement.worldX = Number(x);
    if (Number.isFinite(Number(y))) Game.placement.worldY = Number(y);
    Game.placement.kind = Game.placement.typeId; Game.placement.rot = Game.placement.rotation;
    Game.placement.x = Game.placement.worldX; Game.placement.y = Game.placement.worldY;
    pointer.active = false;
    return confirmPlacement();
  };
  Game.updateHud = updateHud;
  Game.updateHUD = updateHud;
  Game.showToast = showToast;
  Game.refreshBuildGrid = renderBuildGrid;
  Game.refreshPrompts = updatePrompts;
  Game.SAVE_KEY = SAVE_KEY;
  DVW.Game = Game;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
