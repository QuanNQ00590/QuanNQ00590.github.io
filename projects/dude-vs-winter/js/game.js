/* DudeWinter — main loop, survival, day/night, build & Mitts UI (integrates config/audio/world/entities/minigames/renderer) */
(function () {
  'use strict';

  const DVW = (window.DVW = window.DVW || {});
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const cfg = () => DVW.CONFIG || {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const near = (a, b, r) => !!a && !!b && Math.hypot(a.x - b.x, a.y - b.y) <= r;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isOpen = (el) => !!el && !el.classList.contains('hidden');

  const SAVE_KEY = 'dvw_save_v3';
  const DAY_START = 0.25, NIGHT_START = 0.75, DAY_SECONDS = 90, NIGHT_SECONDS = 60;
  const TUNE = { fireDrain: 0.42, coldDrain: 1.5, nightCold: 1.6, bloodCold: 1.35, hungerDrain: 0.42, nightHunger: 1.2, freezeDps: 4, starveDps: 5, hpRegen: 2.5, fireGain: 2.2, maxEnemies: 26, thawRate: 10, thawTouch: 34 };
  const RES_KEYS = ['wood', 'stone', 'meat', 'cooked', 'bait', 'goldfish'];
  const START_INVENTORY = { wood: 8, stone: 4, meat: 1, cooked: 1, bait: 3, goldfish: 0 };
  const TABS = ['buildings', 'upgrades', 'decor'];
  const MITTS_TASKS = { wood: 'gathering wood', stone: 'gathering stone', defend: 'defending camp', idle: 'resting by the fire' };
  const ui = {}, keys = Object.create(null), joy = { x: 0, y: 0, active: false }, pointer = { x: 0, y: 0, active: false };
  let renderer = null;

  const Game = {
    mode: 'menu', world: null, player: null, mitts: null,
    trees: [], rocks: [], buildings: [], campfire: null, pond: null, snowDrifts: [],
    enemies: [], projectiles: [], particles: [], floatingTexts: [], stats: { fishCaught: 0, enemiesSlain: 0 },
    fishing: null, placement: null, day: 1, dayTime: 0.32, phase: 'day', isNight: false, isBloodMoon: false, bloodMoon: false,
    activeBuildTab: 'buildings', nightHandled: 0, spawnTimer: 9, preyTimer: 3, warnTimer: 5, saveTimer: 0
  };

  /* ---------- audio, toast, fx ---------- */
  function sfx(name, arg) { const A = DVW.Audio; if (!A || typeof A[name] !== 'function') return; try { A[name](arg); } catch (e) { /* audio is optional */ } }
  function showToast(msg) {
    const box = ui.toastContainer; if (!box) return;
    const el = document.createElement('div'); el.className = 'toast'; el.textContent = String(msg); box.appendChild(el);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(() => el.remove(), 3200);
  }
  Game.showToast = showToast;
  const floatText = (x, y, text, color) => { if (DVW.Entities) DVW.Entities.spawnFloatingText(Game.floatingTexts, x, y, text, color); };
  const burst = (x, y, color, n) => { if (DVW.Entities) DVW.Entities.spawnParticles(Game.particles, x, y, color, n || 8, 110, 0.5); };

  /* ---------- DOM cache & UI helpers ---------- */
  function cacheUi() {
    ui.canvas = $('gameCanvas');
    ui.barHp = $('bar-hp'); ui.valHp = $('val-hp'); ui.barWarmth = $('bar-warmth'); ui.valWarmth = $('val-warmth'); ui.barHunger = $('bar-hunger'); ui.valHunger = $('val-hunger');
    ui.campfireStatus = $('campfire-status'); ui.campfireLevel = $('campfire-level'); ui.campfireFuel = $('campfire-fuel'); ui.campfireFuelText = $('campfire-fuel-text');
    ui.dayDisplay = $('day-display'); ui.phaseDisplay = $('phase-display'); ui.objectiveText = $('objective-text');
    ui.res = { wood: $('res-wood'), stone: $('res-stone'), meat: $('res-meat'), cooked: $('res-cooked'), bait: $('res-bait'), goldfish: $('res-goldfish') };
    ui.btnMute = $('btn-mute'); ui.btnBuildMenu = $('btn-build-menu'); ui.btnPause = $('btn-pause'); ui.interactPrompt = $('interact-prompt'); ui.placementHint = $('placement-hint');
    ui.fishingOverlay = $('fishing-overlay'); ui.btnFishAction = $('btn-fish-action'); ui.buildModal = $('build-modal');
    ui.tabBuildings = $('tab-buildings'); ui.tabUpgrades = $('tab-upgrades'); ui.tabDecor = $('tab-decor'); ui.buildGrid = $('build-grid'); ui.btnCloseBuild = $('btn-close-build');
    ui.mittsModal = $('mitts-modal'); ui.mittsStatus = $('mitts-status'); ui.taskButtons = $$('[data-task]', ui.mittsModal); ui.btnCloseMitts = $('btn-close-mitts');
    ui.menuOverlay = $('menu-overlay'); ui.menuTitle = $('menu-title') || $('game-title'); ui.gameoverStats = $('gameover-stats');
    ui.btnStartGame = $('btn-start-game'); ui.btnContinueGame = $('btn-continue-game'); ui.btnRestartGame = $('btn-restart-game');
    ui.touchControls = $('touch-controls'); ui.joystickZone = $('joystick-zone'); ui.joystickKnob = $('joystick-knob');
    ui.btnTouchInteract = $('btn-touch-interact'); ui.btnTouchBuild = $('btn-touch-build'); ui.btnTouchEat = $('btn-touch-eat'); ui.btnTouchRotate = $('btn-touch-rotate');
    ui.toastContainer = $('toast-container');
    if (ui.btnMute) { ui.muteOn = ui.btnMute.querySelector('.icon-sound'); ui.muteOff = ui.btnMute.querySelector('.icon-muted'); }
  }
  const setVisible = (el, on) => { if (!el) return; on = !!on; el.classList.toggle('hidden', !on); el.hidden = !on; el.setAttribute('aria-hidden', on ? 'false' : 'true'); };
  const setText = (el, txt) => { if (el && el.textContent !== txt) el.textContent = txt; };
  const setBar = (el, k) => { if (el) el.style.width = (clamp(k, 0, 1) * 100).toFixed(1) + '%'; };
  const setPrompt = (el, txt) => { if (!el || el._text === txt) return; el._text = txt; el.textContent = txt; el.classList.toggle('hidden', !txt); };
  function setBtnLabel(btn, text) { if (!btn) return; const s = btn.querySelector('span'); if (s) { if (s.textContent !== text) s.textContent = text; } else if (btn.textContent !== text) btn.textContent = text; }
  const setFishLabel = (text) => setBtnLabel(ui.btnFishAction, text);
  function syncMuteButton(muted) {
    const b = ui.btnMute; if (!b) return;
    const m = muted != null ? muted : !!(DVW.Audio && DVW.Audio.isMuted && DVW.Audio.isMuted());
    b.setAttribute('aria-pressed', m ? 'true' : 'false'); b.setAttribute('aria-label', m ? 'Unmute audio' : 'Mute audio'); b.title = m ? 'Unmute audio (M)' : 'Mute audio (M)';
    if (ui.muteOn) ui.muteOn.style.display = m ? 'none' : ''; if (ui.muteOff) ui.muteOff.style.display = m ? '' : 'none';
    if (!ui.muteOn && !ui.muteOff && !b.querySelector('span')) b.textContent = m ? '🔇' : '🔊';
  }
  function toggleMute() {
    if (!DVW.Audio || typeof DVW.Audio.toggleMute !== 'function') return;
    const muted = DVW.Audio.toggleMute(); syncMuteButton(muted); showToast(muted ? 'Audio muted.' : 'Audio unmuted.');
  }

  /* ---------- catalog & inventory economy ---------- */
  function registerDefs() { const C = cfg(); if (C.DECORATIONS) C.BUILDING_DEFS = Object.assign({}, C.DECORATIONS, C.BUILDING_DEFS || {}); }
  function catalog(tab) {
    const C = cfg(); if (tab === 'upgrades') return Array.isArray(C.UPGRADES) ? C.UPGRADES : [];
    const src = tab === 'decor' ? C.DECORATIONS : C.BUILDINGS;
    return src ? Object.keys(src).map((k) => Object.assign({ id: k }, src[k] || {}, { id: (src[k] && src[k].id) || k })) : [];
  }
  const upgradeName = (id) => { const u = catalog('upgrades').find((x) => x.id === id); return u ? u.name : id; };
  const costText = (cost) => { const p = Object.keys(cost || {}).filter((k) => (Number(cost[k]) || 0) > 0).map((k) => cost[k] + ' ' + k); return p.length ? p.join(', ') : 'Free'; };
  function canAfford(cost) { const inv = (Game.player && Game.player.inventory) || {}; return !cost || Object.keys(cost).every((k) => (Number(inv[k]) || 0) >= (Number(cost[k]) || 0)); }
  function pay(cost) { const inv = Game.player.inventory; Object.keys(cost || {}).forEach((k) => { const n = Number(cost[k]) || 0; if (n > 0) inv[k] = Math.max(0, (Number(inv[k]) || 0) - n); }); }
  function nextFireLevel() { const cf = Game.campfire, levels = cfg().CAMPFIRE_LEVELS || {}; return cf ? levels[(cf.level || 1) + 1] || null : null; }

  /* ---------- build / upgrade modal & placement ---------- */
  function renderBuildGrid() {
    const grid = ui.buildGrid, tab = Game.activeBuildTab, p = Game.player; if (!grid || !p) return;
    const items = catalog(tab); grid.innerHTML = '';
    items.forEach((item, i) => {
      const owned = tab === 'upgrades' && p.upgrades.includes(item.id), locked = tab === 'upgrades' && !!item.requires && !p.upgrades.includes(item.requires);
      const afford = canAfford(item.cost), btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'build-item'; btn.dataset.tab = tab; btn.dataset.index = String(i); btn.disabled = owned || locked;
      if (owned || locked || !afford) btn.classList.add('disabled');
      const note = owned ? 'Owned' : locked ? 'Requires ' + upgradeName(item.requires) : 'Cost: ' + costText(item.cost) + (afford ? '' : ' — not enough');
      btn.innerHTML = '<span class="build-name">' + esc(item.name || item.id) + '</span><small class="build-desc">' + esc(item.description || '') + '</small><em class="build-cost">' + esc(note) + '</em>';
      btn.addEventListener('click', () => selectBlueprint(tab, i)); grid.appendChild(btn);
    });
    [[ui.tabBuildings, 'buildings'], [ui.tabUpgrades, 'upgrades'], [ui.tabDecor, 'decor']].forEach(([el, id]) => {
      if (!el) return; const on = id === tab;
      el.classList.toggle('active', on); el.classList.toggle('is-active', on); el.setAttribute('aria-selected', String(on));
      el.style.borderColor = on ? '#ffb347' : ''; el.style.boxShadow = on ? '0 0 14px rgba(255,157,46,.25)' : '';
    });
  }
  function setBuildTab(tab) { if (!TABS.includes(tab)) return; Game.activeBuildTab = tab; renderBuildGrid(); sfx('playClick'); }
  function toggleBuildModal(force) {
    if ((Game.mode !== 'playing' && force !== false) || (Game.fishing && Game.fishing.active)) return;
    const open = force !== undefined ? !!force : !isOpen(ui.buildModal);
    if (open) { setVisible(ui.mittsModal, false); renderBuildGrid(); setVisible(ui.buildModal, true); sfx('playClick'); } else setVisible(ui.buildModal, false);
  }
  function selectBlueprint(tab, idx) {
    const item = catalog(tab)[idx], p = Game.player; if (!item || !p) return;
    if (tab === 'upgrades') { buyUpgrade(item); return; }
    if (!canAfford(item.cost)) { showToast('Not enough resources for ' + (item.name || item.id) + ' (' + costText(item.cost) + ').'); return; }
    Game.placement = { active: true, typeId: item.id, kind: item.id, tab, name: item.name || item.id, cost: Object.assign({}, item.cost || {}), rot: 0, x: p.x, y: p.y, valid: false, width: item.w, height: item.h, range: item.range };
    pointer.active = false; setVisible(ui.buildModal, false); updatePlacement();
    showToast('Placing ' + Game.placement.name + ' — click or SPACE to place, R rotates, ESC cancels.'); sfx('playClick');
  }
  function buyUpgrade(item) {
    const p = Game.player;
    if (p.upgrades.includes(item.id)) { showToast('Already owned.'); return; }
    if (item.requires && !p.upgrades.includes(item.requires)) { showToast('Requires ' + upgradeName(item.requires) + ' first.'); return; }
    if (!canAfford(item.cost)) { showToast('Not enough resources for ' + item.name + ' (' + costText(item.cost) + ').'); return; }
    pay(item.cost); p.upgrades.push(item.id);
    const b = item.bonuses || {};
    if (b.attackDamage) p.attackDamage = (p.attackDamage || 0) + b.attackDamage;
    if (b.gatherSpeed) p.gatherSpeed = (p.gatherSpeed || 1) + b.gatherSpeed;
    if (b.maxWarmth) { p.maxWarmth = (p.maxWarmth || 100) + b.maxWarmth; p.warmth = Math.min(p.maxWarmth, p.warmth + b.maxWarmth); }
    if (b.warmthDrainReduction) p.warmthDrainReduction = clamp((p.warmthDrainReduction || 0) + b.warmthDrainReduction, 0, 0.8);
    if (b.speed) p.speed = (p.speed || 190) + b.speed;
    sfx('playUpgrade'); floatText(p.x, p.y - 44, item.name + ' acquired', '#ffe08a'); showToast(item.name + ' acquired!'); toggleBuildModal(false); updateHud(); saveGame();
  }
  function applyBuildingDef(b, def) {
    if (!b) return b;
    def = def || {};
    ['range', 'damage', 'fireRate', 'projectileSpeed', 'cookBonus'].forEach((k) => { if (typeof def[k] === 'number' && b[k] === undefined) b[k] = def[k]; });
    b.kind = b.typeId || b.type || b.kind; b.rot = typeof b.rotation === 'number' ? b.rotation : (b.rot || 0);
    return b;
  }
  function updatePlacement() {
    const pl = Game.placement, p = Game.player; if (!pl || !pl.active || !p) return;
    const cam = (renderer && renderer.camera) || { x: 0, y: 0 };
    if (pointer.active) { pl.x = pointer.x + (cam.x || 0); pl.y = pointer.y + (cam.y || 0); }
    else { pl.x = p.x + Math.cos(p.facingAngle) * 84; pl.y = p.y + Math.sin(p.facingAngle) * 84; }
    pl.valid = DVW.World.canPlaceBuilding(Game.world, pl.typeId, pl.x, pl.y, pl.rot);
  }
  function rotatePlacement() { const pl = Game.placement; if (!pl || !pl.active) return; pl.rot = (pl.rot + Math.PI / 2) % (Math.PI * 2); sfx('playClick'); }
  function confirmPlacement() {
    const pl = Game.placement; if (!pl || !pl.active) return;
    if (!canAfford(pl.cost)) { showToast('Not enough resources.'); Game.placement = null; return; }
    if (!DVW.World.canPlaceBuilding(Game.world, pl.typeId, pl.x, pl.y, pl.rot)) { showToast("Can't place that there."); return; }
    const b = DVW.World.addBuilding(Game.world, pl.typeId, pl.x, pl.y, pl.rot);
    if (!b) { showToast("Can't place that there."); return; }
    pay(pl.cost); applyBuildingDef(b, DVW.World.getBuildingDef(pl.typeId)); Game.buildings = Game.world.buildings;
    burst(b.x, b.y, '#ffd27a', 10); floatText(b.x, b.y - 20, (pl.name || pl.typeId) + ' built', '#ffe08a'); showToast((pl.name || pl.typeId) + ' placed.'); sfx('playBuild');
    Game.placement = null; updateHud(); saveGame();
  }

  /* ---------- Mitts companion ---------- */
  function updateMittsUi() {
    const m = Game.mitts; if (!m) return;
    ui.taskButtons.forEach((btn) => {
      const on = btn.getAttribute('data-task') === m.task;
      btn.classList.toggle('active', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.style.borderColor = on ? '#ffb347' : ''; btn.style.boxShadow = on ? '0 0 0 1px rgba(255,179,71,.45), 0 0 18px rgba(255,157,46,.25)' : '';
      btn.disabled = !!m.frozen;
    });
    if (!ui.mittsStatus || !isOpen(ui.mittsModal)) return;
    if (m.frozen) { const pct = Math.round(clamp((m.thawProgress || 0) / (m.thawRequired || 100), 0, 1) * 100); ui.mittsStatus.textContent = 'Mitts is frozen solid (' + pct + '% thawed). Warm them at the campfire or press SPACE nearby.'; }
    else ui.mittsStatus.textContent = 'Mitts is ' + (MITTS_TASKS[m.task] || m.task) + '.';
  }
  function openMittsModal() {
    if (!Game.mitts || (Game.fishing && Game.fishing.active)) return;
    setVisible(ui.buildModal, false); setVisible(ui.mittsModal, true); updateMittsUi(); sfx('playClick');
  }
  function setMittsTask(task) {
    const m = Game.mitts; if (!m || m.frozen || !MITTS_TASKS[task] || m.task === task) return;
    m.task = task; sfx('playClick'); updateMittsUi(); showToast('Mitts is now ' + MITTS_TASKS[task] + '.'); saveGame();
  }
  function warmMitts() {
    const m = Game.mitts; if (!m || !m.frozen) return;
    m.thawProgress = Math.min(m.thawRequired || 100, (m.thawProgress || 0) + TUNE.thawTouch); m.thaw = m.thawProgress;
    burst(m.x, m.y, '#bfe9ff', 8); floatText(m.x, m.y - 34, 'Warming Mitts...', '#9fe8ff');
  }
  function updateMittsThaw(dt) {
    const m = Game.mitts, cf = Game.campfire; if (!m) return;
    if (m.frozen && cf && !cf.out && cf.fuel > 0 && near(m, cf, (cf.warmthRadius || 150) + 10)) m.thawProgress = Math.min(m.thawRequired || 100, (m.thawProgress || 0) + TUNE.thawRate * dt);
    m.thaw = m.thawProgress || 0; m.thawMax = m.thawRequired || 100;
  }
  Game.onMittsThawed = function (m) { showToast('Mitts is thawed! Press R or SPACE near Mitts to give orders.'); if (m) { m.thaw = m.thawProgress; m.thawMax = m.thawRequired; } updateMittsUi(); };
  Game.damageCampfire = function (amount) { const cf = Game.campfire; if (!cf) return false; cf.fuel = Math.max(0, (cf.fuel || 0) - Math.max(1, Math.round(amount * 0.5))); if (cf.fuel <= 0) { cf.out = true; return true; } return false; };
  Game.onCampfireDestroyed = function () { const cf = Game.campfire; if (cf) { cf.out = true; cf.fuel = 0; cf.alive = false; } showToast('The campfire was destroyed! Relight it with wood (SPACE at the fire).'); };

  /* ---------- campfire, eating, fishing, interacting ---------- */
  function stokeFire() {
    const cf = Game.campfire, inv = Game.player.inventory; if (!cf) return;
    if (cf.fuel >= cf.maxFuel) { showToast('The fire is already roaring.'); return; }
    if ((inv.wood || 0) < 1) { showToast('Need 1 wood to stoke the fire.'); return; }
    inv.wood -= 1; cf.fuel = Math.min(cf.maxFuel, cf.fuel + 30); cf.out = false; cf.alive = true;
    sfx('playBuild'); floatText(cf.x, cf.y - 34, '+Fuel', '#ffcf6b'); burst(cf.x, cf.y, '#ff9d3c', 10); showToast('Stoked the campfire (+30 fuel).'); updateHud(); saveGame();
  }
  const spitBonus = () => (Game.buildings || []).some((b) => b && b.alive !== false && b.typeId === 'cooking_spit' && near(Game.player, b, 220)) ? 1 : 0;
  function useCampfire() {
    const cf = Game.campfire, inv = Game.player.inventory, M = DVW.Minigames; if (!cf) return;
    if (cf.out || cf.fuel <= 0) {
      if ((inv.wood || 0) < 1) { showToast('The fire is out — it needs 1 wood to relight.'); return; }
      inv.wood -= 1; cf.fuel = Math.min(cf.maxFuel, (cf.fuel || 0) + 30); cf.out = false; cf.alive = true; cf.dead = false; cf.destroyed = false; cf.extinguished = false; cf.lit = true;
      if (typeof cf.hp === 'number' && typeof cf.maxHp === 'number') cf.hp = cf.maxHp;
      sfx('playBuild'); floatText(cf.x, cf.y - 34, 'Fire relit!', '#ffcf6b'); burst(cf.x, cf.y, '#ff9d3c', 10); showToast('Relit the campfire with 1 wood.');
    } else if ((inv.wood || 0) >= 1 && cf.fuel < cf.maxFuel * 0.35) { stokeFire(); return; }
    else if ((inv.meat || 0) >= 1) {
      const bonus = spitBonus(); if (!M || !M.cookFood(Game, bonus)) return;
      floatText(cf.x, cf.y - 38, bonus ? 'Spit bonus!' : 'Cooking...', '#ffd08a'); showToast(bonus ? 'Cooked 2 meat over the fire (spit bonus)!' : 'Cooked 1 meat over the fire.');
    } else {
      const next = nextFireLevel();
      if (next && canAfford(next.upgradeCost)) {
        pay(next.upgradeCost); cf.level = next.level; cf.maxFuel = next.maxFuel; cf.warmthRadius = next.warmthRadius;
        if (typeof next.lightRadius === 'number') cf.lightRadius = next.lightRadius;
        cf.fuel = Math.min(cf.maxFuel, cf.fuel + 40); sfx('playUpgrade'); floatText(cf.x, cf.y - 40, 'Campfire Lv.' + cf.level, '#ffcf6b'); burst(cf.x, cf.y, '#ffcf6b', 16);
        showToast('Campfire upgraded to level ' + cf.level + '!');
      } else if ((inv.wood || 0) >= 1 && cf.fuel < cf.maxFuel) { stokeFire(); return; }
      else { showToast(next ? 'Campfire Lv.' + next.level + ' needs ' + costText(next.upgradeCost) + '.' : 'The campfire is already roaring.'); return; }
    }
    updateHud(); saveGame();
  }
  function eat() {
    if (Game.mode !== 'playing') return;
    const p = Game.player, inv = p.inventory;
    if ((inv.cooked || 0) < 1) { showToast('No cooked meat! Cook raw meat at the campfire (SPACE nearby).'); return; }
    inv.cooked -= 1; p.hunger = Math.min(p.maxHunger || 100, p.hunger + 40); p.hp = Math.min(p.maxHp || 100, p.hp + 12); p.warmth = Math.min(p.maxWarmth || 100, p.warmth + 6);
    sfx('playEat'); floatText(p.x, p.y - 38, '+Food', '#b6f09c'); showToast('Ate cooked meat.'); updateHud(); saveGame();
  }
  function fishingAction() {
    if ((Game.mode !== 'playing' && Game.mode !== 'paused') || !Game.fishing || !Game.fishing.active) return;
    DVW.Minigames.handleFishingAction(Game); updateHud();
  }
  function interact() {
    if (Game.mode !== 'playing') return;
    const M = DVW.Minigames, p = Game.player;
    if (Game.fishing && Game.fishing.active) { fishingAction(); return; }
    if (Game.placement && Game.placement.active) { confirmPlacement(); return; }
    const reach = (cfg().PLAYER || {}).interactRange || 72, m = Game.mitts, cf = Game.campfire, hole = Game.pond && Game.pond.hole;
    if (m && near(p, m, reach + (m.radius || 15))) { if (m.frozen) warmMitts(); else openMittsModal(); return; }
    if (hole && near(p, hole, reach + 44 + (hole.r || 0))) { if (M && M.startFishing) M.startFishing(Game); return; }
    if (cf && near(p, cf, reach + 20)) { useCampfire(); return; }
    showToast('Nothing to interact with here.');
  }

  /* ---------- movement, clock, spawning, survival ---------- */
  function updatePlayer(dt) {
    const p = Game.player; let mx = 0, my = 0;
    if (keys.a || keys.arrowleft) mx -= 1; if (keys.d || keys.arrowright) mx += 1;
    if (keys.w || keys.arrowup) my -= 1; if (keys.s || keys.arrowdown) my += 1;
    if (joy.active) { mx += joy.x; my += joy.y; }
    const len = Math.hypot(mx, my); if (len > 1) { mx /= len; my /= len; }
    const moving = len > 0.05, speed = (p.speed || 210) * (p.warmth <= 0 ? 0.75 : 1);
    p.vx = mx * speed; p.vy = my * speed; p.x += p.vx * dt; p.y += p.vy * dt;
    if (moving) { p.facingAngle = Math.atan2(my, mx); p.facing = p.facingAngle; p.dirX = Math.cos(p.facingAngle); p.dirY = Math.sin(p.facingAngle); p.walkPhase = (p.walkPhase || 0) + dt * 10; }
    p.moving = moving; p.flip = Math.cos(p.facingAngle || 0) < 0;
    DVW.World.resolveCollision(Game.world, p, true);
    p.attackTimer = p.swingTimer || 0; p.attackDuration = p.swingDuration || 0.24;
  }
  function setBloodMoonClass(on) { document.body.classList.toggle('blood-moon-active', !!on); document.documentElement.classList.toggle('blood-moon-active', !!on); }
  /* Confetti burst at dawn when the player outlasted a Blood Moon night. */
  function spawnCelebrationConfetti() {
    const p = Game.player; if (!p || !Array.isArray(Game.particles)) return;
    const colors = ['#ff5d5d', '#ffb347', '#ffe066', '#6ee7a8', '#5ec8ff', '#c084fc', '#ff8fd0'];
    for (let i = 0; i < 28; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3, speed = 150 + Math.random() * 190, life = 1.1 + Math.random() * 0.7;
      Game.particles.push({
        x: p.x + (Math.random() - 0.5) * 28, y: p.y - 20 + (Math.random() - 0.5) * 12,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life, maxLife: life, color: colors[i % colors.length], size: 2.5 + Math.random() * 2.5,
        alpha: 1, gravity: 320, drag: 0.985, type: 'confetti'
      });
    }
  }
  function updateClock(dt) {
    const prev = Game.dayTime, wasNight = Game.isNight, wasBloodMoon = Game.isBloodMoon || Game.bloodMoon, inNight = prev >= NIGHT_START || prev < DAY_START;
    let t = prev + dt / (2 * (inNight ? NIGHT_SECONDS : DAY_SECONDS)); if (t >= 1) t -= 1;
    if (prev < DAY_START && t >= DAY_START) { Game.day += 1; showToast('Day ' + Game.day + ' dawns.'); saveGame(); }
    Game.dayTime = t;
    const night = t >= NIGHT_START || t < DAY_START, interval = Math.max(1, cfg().BLOOD_MOON_INTERVAL || 3), blood = night && Game.day % interval === 0;
    Game.isNight = night; Game.isBloodMoon = blood; Game.bloodMoon = blood; setBloodMoonClass(blood);
    if (wasNight && !night) { showToast('Dawn breaks. The beasts retreat.'); Game.enemies = Game.enemies.filter((e) => !(e && e.hostile)); if (wasBloodMoon) spawnCelebrationConfetti(); }
    if (night && Game.nightHandled !== Game.day) startNightWave();
  }
  function spawnEnemy(type) {
    const w = Game.world, p = Game.player, E = DVW.Entities;
    if (!w || !p || !E || !E.spawnEnemy || Game.enemies.length >= TUNE.maxEnemies) return null;
    const ang = Math.random() * Math.PI * 2, r = 300 + Math.random() * 180;
    const e = E.spawnEnemy(type, clamp(p.x + Math.cos(ang) * r, 30, w.width - 30), clamp(p.y + Math.sin(ang) * r, 30, w.height - 30));
    if (e) Game.enemies.push(e); return e;
  }
  function startNightWave() {
    if (Game.nightHandled === Game.day) return; Game.nightHandled = Game.day;
    const bm = Game.isBloodMoon, n = clamp(2 + Math.floor(Game.day / 2), 2, 6);
    if (bm) { showToast('Blood Moon rises — the Blood Alpha hunts tonight!'); spawnEnemy('blood_alpha'); spawnEnemy('wolf'); spawnEnemy('wolf'); }
    else showToast('Night falls. Wolves stir in the dark...');
    for (let i = 0; i < n; i++) spawnEnemy(i === n - 1 && Game.day >= 3 && !bm ? 'bear' : 'wolf');
    sfx('playWolfHowl'); Game.spawnTimer = 9;
  }
  function updateSpawning(dt) {
    const alive = Game.enemies.filter((e) => e && !e.dead);
    if (!Game.isNight) {
      Game.preyTimer -= dt; if (Game.preyTimer > 0) return; Game.preyTimer = 9;
      if (alive.filter((e) => !e.hostile).length < 6) spawnEnemy(Math.random() < 0.3 ? 'deer' : 'rabbit');
      return;
    }
    if (alive.length >= 10) return; Game.spawnTimer -= dt; if (Game.spawnTimer > 0) return; Game.spawnTimer = 12;
    if (alive.filter((e) => e.hostile).length < 6) spawnEnemy(Math.random() < 0.22 ? 'bear' : 'wolf');
  }
  function updateSurvival(dt) {
    const p = Game.player, cf = Game.campfire;
    if (cf) {
      if (cf.fuel > 0 && !cf.out) { cf.fuel = Math.max(0, cf.fuel - TUNE.fireDrain * dt); if (cf.fuel <= 0) { cf.fuel = 0; cf.out = true; showToast('The campfire has gone out! Add wood to relight it.'); } }
      if (cf.dead || cf.destroyed || (typeof cf.hp === 'number' && cf.hp <= 0)) { cf.fuel = 0; cf.out = true; cf.alive = false; }
    }
    const warmRate = DVW.World.getWarmthAt(Game.world, p.x, p.y); p.byFire = warmRate > 0;
    if (warmRate > 0) p.warmth = Math.min(p.maxWarmth, p.warmth + warmRate * TUNE.fireGain * dt);
    else { let drain = TUNE.coldDrain; if (Game.isNight) drain *= TUNE.nightCold; if (Game.isBloodMoon) drain *= TUNE.bloodCold; p.warmth = Math.max(0, p.warmth - drain * (1 - clamp(p.warmthDrainReduction || 0, 0, 0.8)) * dt); }
    p.hunger = Math.max(0, p.hunger - TUNE.hungerDrain * (p.byFire ? 0.85 : 1) * (Game.isNight ? TUNE.nightHunger : 1) * dt);
    let dmg = 0; if (p.warmth <= 0) dmg += TUNE.freezeDps; if (p.hunger <= 0) dmg += TUNE.starveDps;
    if (dmg > 0) p.hp = Math.max(0, p.hp - dmg * dt); else if (p.warmth > 35 && p.hunger > 30) p.hp = Math.min(p.maxHp, p.hp + TUNE.hpRegen * dt);
    p.hp = clamp(p.hp, 0, p.maxHp); if (p.hp <= 0) { endGame(); return; }
    Game.warnTimer -= dt;
    if (Game.warnTimer <= 0) {
      if (p.warmth <= 15) { showToast('You are freezing! Warm up by the campfire.'); Game.warnTimer = 14; }
      else if (p.hunger <= 15) { showToast('You are starving! Cook and eat food (E).'); Game.warnTimer = 14; }
      else if (cf && cf.out) { showToast('The campfire is out! Relight it with wood (SPACE at the fire).'); Game.warnTimer = 18; }
    }
  }

  /* ---------- main update, game over, pause ---------- */
  function update(dt) {
    if (Game.mode !== 'playing') return;
    const W = DVW.World, E = DVW.Entities, M = DVW.Minigames, p = Game.player;
    updateClock(dt); updatePlayer(dt); W.updateResources(Game.world, dt);
    [Game.trees, Game.rocks].forEach((list) => { for (let i = 0; i < list.length; i++) { const n = list[i]; if (n && n.alive && n.dead) { n.dead = false; n.felled = false; n.depleted = false; n.stump = false; } } });
    E.updatePlayerAutoAction(Game, dt);
    updateMittsThaw(dt); E.updateMitts(Game, dt);
    const m = Game.mitts; if (m) { m.thaw = m.thawProgress || 0; m.thawMax = m.thawRequired || 100; }
    E.updateEnemies(Game, dt);
    for (let i = 0; i < Game.enemies.length; i++) { const e = Game.enemies[i]; if (e && typeof e.facingAngle !== 'number' && typeof e.facing === 'number') e.facingAngle = e.facing; }
    if (p.hp <= 0) { endGame(); return; }
    E.updateTowersAndProjectiles(Game, dt); E.updateParticlesAndTexts(Game, dt);
    if (Game.fishing && Game.fishing.active) M.updateFishing(Game, dt);
    updateSurvival(dt); if (Game.mode !== 'playing') return;
    updateSpawning(dt); updatePlacement(); updatePrompts(); updateHud();
    Game.saveTimer += dt; if (Game.saveTimer >= 12) { Game.saveTimer = 0; saveGame(); }
  }
  function endGame() {
    if (Game.mode === 'gameover') return;
    Game.mode = 'gameover'; Game.placement = null;
    if (DVW.Minigames && Game.fishing) { try { DVW.Minigames.cancelFishing(Game); } catch (e) {} }
    setVisible(ui.buildModal, false); setVisible(ui.mittsModal, false); clearSave(); setBloodMoonClass(false);
    updateHud(); updatePrompts(); showMenu('gameover'); showToast('You succumbed to the winter...');
  }
  function togglePause() {
    if (Game.mode === 'playing') {
      Game.mode = 'paused'; setVisible(ui.buildModal, false); setVisible(ui.mittsModal, false);
      for (const k in keys) keys[k] = false;
      showMenu('paused'); sfx('playClick'); saveGame();
    } else if (Game.mode === 'paused') { Game.mode = 'playing'; hideMenu(); sfx('playClick'); }
  }

  /* ---------- HUD & prompts ---------- */
  function phaseName() {
    if (Game.isBloodMoon || Game.bloodMoon) return 'Blood Moon';
    const t = Game.dayTime;
    if (t < DAY_START || t >= NIGHT_START) return 'Night';
    if (t < 0.38) return 'Morning';
    return t < 0.62 ? 'Day' : t < 0.70 ? 'Evening' : 'Dusk';
  }
  function phaseKey() {
    if (Game.isBloodMoon || Game.bloodMoon) return 'blood-moon';
    const t = Game.dayTime; if (t < DAY_START || t >= NIGHT_START) return 'night';
    return t < 0.38 ? 'dawn' : t < 0.62 ? 'day' : 'dusk';
  }
  function renderPhase() {
    if (Game.isBloodMoon || Game.bloodMoon) return 'bloodMoon';
    const t = Game.dayTime; if (t < DAY_START || t >= NIGHT_START) return 'night';
    return t < 0.64 ? 'day' : 'dusk';
  }
  function objectiveText() {
    const m = Game.mitts, inv = (Game.player && Game.player.inventory) || {}, cf = Game.campfire;
    if (m && m.frozen) return 'Mitts is frozen! Warm them by the campfire or press SPACE nearby.';
    if (cf && (cf.out || cf.fuel <= 0)) return 'The campfire is out — relight it with wood (SPACE at the fire).';
    if (Game.isBloodMoon) return 'Blood Moon! Survive the night and protect the campfire.';
    if (Game.isNight) return 'Night has fallen. Keep the fire fed and stay warm until dawn.';
    if ((inv.meat || 0) > 0 && (inv.cooked || 0) === 0) return 'Cook raw meat at the campfire, then press E to eat.';
    if ((inv.wood || 0) < 4) return 'Gather wood from pine trees and stone from rocks to build.';
    return 'Prepare for night: build, gather supplies, and keep the campfire stoked.';
  }
  function updateHud() {
    const p = Game.player, cf = Game.campfire; if (!p) return;
    const inv = p.inventory || {}, lit = !!cf && !cf.out && cf.fuel > 0 && !cf.dead && !cf.destroyed;
    setBar(ui.barHp, p.hp / (p.maxHp || 100)); setText(ui.valHp, String(Math.round(Math.max(0, p.hp))));
    setBar(ui.barWarmth, p.warmth / (p.maxWarmth || 100)); setText(ui.valWarmth, String(Math.round(p.warmth)));
    setBar(ui.barHunger, p.hunger / (p.maxHunger || 100)); setText(ui.valHunger, String(Math.round(p.hunger)));
    RES_KEYS.forEach((k) => setText(ui.res[k], String(Math.max(0, Math.floor(Number(inv[k]) || 0)))));
    if (cf) {
      if (ui.campfireLevel || ui.campfireFuel || ui.campfireFuelText) {
        setText(ui.campfireLevel, lit ? 'Lv ' + (cf.level || 1) : 'Out');
        if (ui.campfireFuel) ui.campfireFuel.style.width = (clamp(cf.fuel / Math.max(1, cf.maxFuel), 0, 1) * 100).toFixed(0) + '%';
        setText(ui.campfireFuelText, lit ? Math.round(cf.fuel) + ' / ' + Math.round(cf.maxFuel) + ' fuel' : 'Needs wood — press SPACE at the fire');
      } else setText(ui.campfireStatus, lit ? 'Lv ' + (cf.level || 1) + ' · ' + Math.round(cf.fuel) + '/' + Math.round(cf.maxFuel) : 'Out — needs wood');
      ui.campfireStatus.classList.toggle('lit', lit); ui.campfireStatus.classList.toggle('is-out', !lit);
    } else setText(ui.campfireStatus, 'Not built');
    Game.phase = renderPhase(); setText(ui.dayDisplay, 'Day ' + Game.day); setText(ui.phaseDisplay, phaseName());
    if (ui.phaseDisplay) ui.phaseDisplay.setAttribute('data-phase', phaseKey());
    setText(ui.objectiveText, objectiveText()); if (isOpen(ui.mittsModal)) updateMittsUi();
  }
  function updatePrompts() {
    const pl = Game.placement, p = Game.player, f = Game.fishing;
    setPrompt(ui.placementHint, pl && pl.active ? pl.name + ' — ' + (pl.valid ? 'click / SPACE to place' : 'blocked here') + ' · R rotate · ESC cancel' : '');
    let prompt = '', fishLabel = 'Reel In!';
    if (ui.fishingOverlay) { ui.fishingOverlay.classList.toggle('bite', !!(f && f.active && f.phase === 'bite')); ui.fishingOverlay.classList.toggle('hot', !!(f && f.active && f.phase === 'reeling')); }
    if (Game.mode === 'playing' && p) {
      if (f && f.active) {
        if (f.phase === 'bite') { prompt = 'Bite! Press SPACE or tap the button to hook!'; fishLabel = 'Hook!'; }
        else if (f.phase === 'reeling') { prompt = 'Press SPACE or tap the button inside the green zone!'; fishLabel = 'Reel In!'; }
        else { prompt = 'Waiting for a bite...'; fishLabel = 'Wait...'; }
      } else if (!pl || !pl.active) {
        const reach = (cfg().PLAYER || {}).interactRange || 72, m = Game.mitts, cf = Game.campfire, hole = Game.pond && Game.pond.hole, inv = p.inventory || {};
        if (m && near(p, m, reach + (m.radius || 15))) prompt = m.frozen ? 'SPACE — Warm Mitts up' : 'SPACE — Mitts commands';
        else if (hole && near(p, hole, reach + 44 + (hole.r || 0))) prompt = (inv.bait || 0) > 0 ? 'SPACE — Ice fishing (' + inv.bait + ' bait)' : 'Ice fishing — need bait (chop trees or catch an old boot)';
        else if (cf && near(p, cf, reach + 20)) {
          const next = nextFireLevel(), lit = !cf.out && cf.fuel > 0;
          if (!lit) prompt = (inv.wood || 0) >= 1 ? 'SPACE — Relight campfire (1 wood)' : 'Campfire is out — need 1 wood';
          else if ((inv.wood || 0) >= 1 && cf.fuel < cf.maxFuel * 0.35) prompt = 'SPACE — Stoke campfire (1 wood)';
          else if ((inv.meat || 0) >= 1) prompt = 'SPACE — Cook meat (' + inv.meat + ' raw' + (spitBonus() ? ', spit bonus!' : '') + ')';
          else if (next && canAfford(next.upgradeCost)) prompt = 'SPACE — Upgrade campfire to Lv.' + next.level + ' (' + costText(next.upgradeCost) + ')';
          else if ((inv.wood || 0) >= 1 && cf.fuel < cf.maxFuel) prompt = 'SPACE — Stoke campfire (1 wood)';
          else prompt = next ? 'Campfire Lv.' + next.level + ' needs ' + costText(next.upgradeCost) : 'Campfire is roaring';
        }
      }
    }
    setPrompt(ui.interactPrompt, prompt); setFishLabel(fishLabel);
  }

  /* ---------- menu, save, load ---------- */
  function showMenu(kind) {
    if (!ui.menuOverlay) return;
    const paused = kind === 'paused', over = kind === 'gameover';
    setVisible(ui.menuOverlay, true); ui.menuOverlay.classList.toggle('paused', paused); ui.menuOverlay.classList.toggle('gameover', over);
    if (ui.menuTitle && !ui.menuTitle.children.length) setText(ui.menuTitle, paused ? 'Paused' : over ? 'The Cold Won' : 'Dude vs Winter');
    if (ui.gameoverStats) {
      if (over) {
        const p = Game.player, s = Game.stats || {};
        ui.gameoverStats.innerHTML = '<h4>You survived ' + Game.day + ' day' + (Game.day === 1 ? '' : 's') + '</h4>' +
          '<div class="stat-row"><span>Fell during</span><strong>' + esc(phaseName()) + '</strong></div>' +
          '<div class="stat-row"><span>Fish caught</span><strong>' + (Number(s.fishCaught) || 0) + '</strong></div>' +
          '<div class="stat-row"><span>Upgrades owned</span><strong>' + ((p && p.upgrades && p.upgrades.length) || 0) + '</strong></div>' +
          '<div class="stat-row"><span>Structures built</span><strong>' + ((Game.buildings && Game.buildings.length) || 0) + '</strong></div>';
      } else if (paused) ui.gameoverStats.innerHTML = '<div class="stat-row"><span>Paused on</span><strong>Day ' + Game.day + ' — ' + esc(phaseName()) + '</strong></div>';
      else ui.gameoverStats.innerHTML = '';
    }
    if (ui.btnStartGame) { setVisible(ui.btnStartGame, true); setBtnLabel(ui.btnStartGame, paused ? 'Resume' : 'Start Game'); }
    if (ui.btnContinueGame) { setVisible(ui.btnContinueGame, !paused && !over); ui.btnContinueGame.disabled = !readSave(); }
    if (ui.btnRestartGame) { setVisible(ui.btnRestartGame, paused || over); setBtnLabel(ui.btnRestartGame, over ? 'Try Again' : 'Restart'); }
  }
  function hideMenu() { setVisible(ui.menuOverlay, false); }
  function readSave() {
    try { const raw = localStorage.getItem(SAVE_KEY); if (!raw) return null; const d = JSON.parse(raw); return d && typeof d === 'object' && d.v === 3 ? d : null; } catch (e) { return null; }
  }
  function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* optional */ } }
  function saveGame() {
    if (Game.mode !== 'playing' && Game.mode !== 'paused') return;
    const p = Game.player, cf = Game.campfire, m = Game.mitts; if (!p || !Game.world) return;
    const data = {
      v: 3, seed: Game.world.seed, day: Game.day, dayTime: Game.dayTime, stats: Game.stats,
      player: { x: p.x, y: p.y, hp: p.hp, maxHp: p.maxHp, warmth: p.warmth, hunger: p.hunger, maxWarmth: p.maxWarmth, maxHunger: p.maxHunger, attackDamage: p.attackDamage, gatherSpeed: p.gatherSpeed, warmthDrainReduction: p.warmthDrainReduction, speed: p.speed, upgrades: p.upgrades, inventory: p.inventory },
      campfire: cf ? { fuel: cf.fuel, maxFuel: cf.maxFuel, level: cf.level, warmthRadius: cf.warmthRadius, lightRadius: cf.lightRadius, hp: cf.hp, maxHp: cf.maxHp } : null,
      mitts: m ? { x: m.x, y: m.y, frozen: !!m.frozen, thawProgress: m.thawProgress, task: m.task } : null,
      buildings: (Game.buildings || []).filter((b) => b && b.alive !== false).map((b) => ({ typeId: b.typeId || b.type, x: b.x, y: b.y, rotation: b.rotation, hp: b.hp, fuel: b.fuel }))
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); if (ui.btnContinueGame) ui.btnContinueGame.disabled = false; } catch (e) { /* optional */ }
  }
  function continueGame() {
    const data = readSave();
    if (!data) { showToast('No saved game found.'); if (ui.btnContinueGame) ui.btnContinueGame.disabled = true; return; }
    startGame(data);
  }

  /* ---------- start / new game ---------- */
  function startGame(save) {
    const data = save && typeof save === 'object' ? save : null;
    const W = DVW.World, E = DVW.Entities, M = DVW.Minigames, R = DVW.Renderer;
    registerDefs();
    if (DVW.Audio && DVW.Audio.init) { try { DVW.Audio.init(); } catch (e) {} }
    if (Game.fishing && M && M.cancelFishing) { try { M.cancelFishing(Game); } catch (e) {} }

    /* World */
    const seed = data && data.seed != null ? data.seed : ((Date.now() ^ 0x9e3779b9) >>> 0);
    const world = W.create(seed) || {};
    Game.world = world;
    Game.trees = world.trees || []; Game.rocks = world.rocks || []; Game.buildings = world.buildings || [];
    Game.campfire = world.campfire || null; Game.pond = world.pond || null;
    if (Game.pond) Game.pond.hole = { x: Game.pond.holeX, y: Game.pond.holeY, r: Game.pond.holeRadius };
    Game.snowDrifts = world.snowDrifts || [];
    const cf = Game.campfire;
    if (cf) {
      if (data && data.campfire) ['fuel', 'maxFuel', 'level', 'warmthRadius', 'lightRadius', 'hp', 'maxHp'].forEach((k) => { if (typeof data.campfire[k] === 'number') cf[k] = data.campfire[k]; });
      if (typeof cf.fuel !== 'number') cf.fuel = 85;
      if (typeof cf.maxFuel !== 'number') cf.maxFuel = 100;
      if (typeof cf.level !== 'number') cf.level = 1;
      cf.out = cf.fuel <= 0; cf.dead = false; cf.destroyed = false; cf.alive = true;
    }
    if (data && Array.isArray(data.buildings)) {
      data.buildings.forEach((sb) => {
        if (!sb || !sb.typeId) return;
        const b = W.addBuilding(world, sb.typeId, sb.x, sb.y, sb.rotation || 0, { force: true }); if (!b) return;
        if (typeof sb.hp === 'number') b.hp = clamp(sb.hp, 1, b.maxHp);
        if (typeof sb.fuel === 'number' && typeof b.fuel === 'number') b.fuel = clamp(sb.fuel, 0, b.maxFuel);
        applyBuildingDef(b, W.getBuildingDef(sb.typeId));
      });
      Game.buildings = world.buildings;
    }

    /* Player */
    const player = E.createPlayer(), P = cfg().PLAYER || {}, PI = Object.assign({}, START_INVENTORY, player.inventory || {});
    if (typeof player.maxWarmth !== 'number') player.maxWarmth = P.maxWarmth || 100;
    if (typeof player.maxHunger !== 'number') player.maxHunger = P.maxHunger || 100;
    if (typeof player.warmth !== 'number') player.warmth = player.maxWarmth;
    if (typeof player.hunger !== 'number') player.hunger = player.maxHunger;
    if (typeof player.warmthDrainReduction !== 'number') player.warmthDrainReduction = 0;
    if (typeof player.gatherSpeed !== 'number') player.gatherSpeed = 1;
    if (!Array.isArray(player.upgrades)) player.upgrades = [];
    player.inventory = PI;
    if (cf) { player.x = cf.x - 40; player.y = cf.y + 78; }
    if (data && data.player) {
      ['x', 'y', 'hp', 'maxHp', 'warmth', 'hunger', 'maxWarmth', 'maxHunger', 'attackDamage', 'gatherSpeed', 'warmthDrainReduction', 'speed'].forEach((k) => {
        if (typeof data.player[k] === 'number' && isFinite(data.player[k])) player[k] = data.player[k];
      });
      if (Array.isArray(data.player.upgrades)) player.upgrades = data.player.upgrades.slice();
      RES_KEYS.forEach((k) => { if (data.player.inventory && typeof data.player.inventory[k] === 'number') PI[k] = Math.max(0, Math.floor(data.player.inventory[k])); });
    }
    RES_KEYS.forEach((k) => { PI[k] = Math.max(0, Number(PI[k]) || 0); });
    player.hp = clamp(player.hp, 1, player.maxHp); player.warmth = clamp(player.warmth, 0, player.maxWarmth); player.hunger = clamp(player.hunger, 0, player.maxHunger);
    player.facingAngle = -Math.PI / 2; player.facing = player.facingAngle; player.flip = false; player.dirX = 0; player.dirY = -1; player.vx = 0; player.vy = 0;
    player.walkPhase = 0; player.swingTimer = 0; player.actionCooldown = 0; player.attackTimer = 0; player.attackDuration = player.swingDuration || 0.24;
    Game.player = player; Game.resources = player.inventory; Game.inventory = player.inventory;

    /* Mitts */
    const mitts = E.createMitts();
    let mittsTask = 'idle', mittsFrozen = true;
    if (data && data.mitts) {
      if (typeof data.mitts.x === 'number') mitts.x = data.mitts.x;
      if (typeof data.mitts.y === 'number') mitts.y = data.mitts.y;
      if (typeof data.mitts.frozen === 'boolean') mittsFrozen = data.mitts.frozen;
      if (typeof data.mitts.thawProgress === 'number') mitts.thawProgress = data.mitts.thawProgress;
      if (typeof data.mitts.task === 'string' && MITTS_TASKS[data.mitts.task]) mittsTask = data.mitts.task;
    }
    mitts.task = mittsTask; if (typeof mitts.thawRequired !== 'number') mitts.thawRequired = 100;
    mitts.frozen = mittsFrozen; mitts.thawProgress = mittsFrozen ? clamp(Number(mitts.thawProgress) || 0, 0, Math.max(0, mitts.thawRequired - 1)) : mitts.thawRequired;
    mitts.thaw = mitts.thawProgress; mitts.thawMax = mitts.thawRequired;
    Game.mitts = mitts;

    /* Fishing */
    Game.fishing = M && M.createFishingState ? M.createFishingState() : { active: false, phase: 'idle' };
    if (M && M.cancelFishing) { try { M.cancelFishing(Game); } catch (e) {} }

    /* Runtime state */
    Game.enemies = []; Game.projectiles = []; Game.particles = []; Game.floatingTexts = [];
    Game.stats = { fishCaught: 0, enemiesSlain: 0 }; if (data && data.stats) Object.assign(Game.stats, data.stats);
    Game.placement = null; Game.day = data ? Math.max(1, Math.floor(data.day || 1)) : 1;
    Game.dayTime = data && typeof data.dayTime === 'number' ? ((data.dayTime % 1) + 1) % 1 : 0.32;
    Game.nightHandled = 0; Game.spawnTimer = 9; Game.preyTimer = 3; Game.warnTimer = 5; Game.saveTimer = 0; Game.activeBuildTab = 'buildings';
    for (const k in keys) keys[k] = false;
    joy.x = 0; joy.y = 0; joy.active = false; pointer.active = false;
    if (ui.joystickKnob) ui.joystickKnob.style.transform = 'translate(0px, 0px)';
    if (ui.joystickZone) ui.joystickZone.classList.remove('active');

    /* Renderer */
    if (R && R.create && ui.canvas) { renderer = R.create(ui.canvas); if (R.resize) R.resize(renderer, window.innerWidth, window.innerHeight); }

    /* Clock flags for the first frame */
    const t0 = Game.dayTime, interval = Math.max(1, cfg().BLOOD_MOON_INTERVAL || 3);
    Game.isNight = t0 >= NIGHT_START || t0 < DAY_START;
    Game.isBloodMoon = Game.isNight && Game.day % interval === 0; Game.bloodMoon = Game.isBloodMoon; Game.phase = renderPhase();
    setBloodMoonClass(Game.isBloodMoon);
    setVisible(ui.buildModal, false); setVisible(ui.mittsModal, false); hideMenu(); Game.mode = 'playing';
    for (let i = 0; i < 4; i++) spawnEnemy('rabbit');
    for (let i = 0; i < 2; i++) spawnEnemy('deer');
    updateHud(); updatePrompts();
    showToast(data ? 'Welcome back to the winter camp.' : 'A cold winter begins... keep warm and survive.');
    if (!data) saveGame();
  }

  /* ---------- input ---------- */
  function onEscape() {
    if (Game.mode === 'paused') { togglePause(); return; }
    if (Game.mode !== 'playing') return;
    if (Game.placement) { Game.placement = null; showToast('Placement cancelled.'); return; }
    if (Game.fishing && Game.fishing.active) { DVW.Minigames.cancelFishing(Game); showToast('Fishing cancelled.'); return; }
    if (isOpen(ui.buildModal)) { setVisible(ui.buildModal, false); return; }
    if (isOpen(ui.mittsModal)) { setVisible(ui.mittsModal, false); return; }
    togglePause();
  }
  function onKeyDown(e) {
    const tag = String((e.target && e.target.tagName) || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = String(e.key || '').toLowerCase(); if (!k) return;
    const onButton = tag === 'button';
    if (Game.mode === 'playing' && !onButton && (k === ' ' || k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright')) e.preventDefault();
    keys[k] = true; if (e.repeat) return;
    if (k === 'escape') { onEscape(); return; }
    if (k === 'm') { toggleMute(); return; }
    if (Game.mode !== 'playing') return;
    if (onButton && (k === 'enter' || k === ' ')) return;
    if (k === ' ' || k === 'enter' || k === 'spacebar') { interact(); return; }
    if (k === 'b') { toggleBuildModal(); return; }
    if (k === 'e') { eat(); return; }
    if (k === 'r') { if (Game.placement) rotatePlacement(); else if (Game.mitts && !Game.mitts.frozen) openMittsModal(); else showToast('Mitts is frozen — warm them up by the campfire or press SPACE nearby.'); }
  }
  function onKeyUp(e) { keys[String(e.key || '').toLowerCase()] = false; }
  function onBlur() {
    for (const k in keys) keys[k] = false;
    joy.x = 0; joy.y = 0; joy.active = false;
    if (ui.joystickKnob) ui.joystickKnob.style.transform = 'translate(0px, 0px)';
    if (ui.joystickZone) ui.joystickZone.classList.remove('active');
  }
  function onResize() { if (renderer && DVW.Renderer && DVW.Renderer.resize) DVW.Renderer.resize(renderer, window.innerWidth, window.innerHeight); }
  function bindUi() {
    const on = (el, ev, fn) => { if (el) el.addEventListener(ev, fn); };
    on(ui.btnStartGame, 'click', () => { if (Game.mode === 'paused') togglePause(); else startGame(null); });
    on(ui.btnContinueGame, 'click', continueGame); on(ui.btnRestartGame, 'click', () => startGame(null));
    on(ui.btnMute, 'click', toggleMute); on(ui.btnBuildMenu, 'click', () => toggleBuildModal()); on(ui.btnPause, 'click', togglePause);
    on(ui.btnCloseBuild, 'click', () => toggleBuildModal(false)); on(ui.btnCloseMitts, 'click', () => setVisible(ui.mittsModal, false));
    on(ui.tabBuildings, 'click', () => setBuildTab('buildings')); on(ui.tabUpgrades, 'click', () => setBuildTab('upgrades')); on(ui.tabDecor, 'click', () => setBuildTab('decor'));
    on(ui.btnFishAction, 'click', fishingAction);
    ui.taskButtons.forEach((btn) => on(btn, 'click', () => setMittsTask(btn.getAttribute('data-task'))));
    on(ui.buildModal, 'click', (e) => { if (e.target === ui.buildModal) setVisible(ui.buildModal, false); });
    on(ui.mittsModal, 'click', (e) => { if (e.target === ui.mittsModal) setVisible(ui.mittsModal, false); });
    on(ui.btnTouchInteract, 'click', interact); on(ui.btnTouchBuild, 'click', () => toggleBuildModal()); on(ui.btnTouchEat, 'click', eat); on(ui.btnTouchRotate, 'click', rotatePlacement);
    window.addEventListener('keydown', onKeyDown); window.addEventListener('keyup', onKeyUp); window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize); window.addEventListener('pagehide', saveGame);
    document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });
  }
  function bindCanvas() {
    const c = ui.canvas; if (!c) return;
    const track = (ev) => { const r = c.getBoundingClientRect(); pointer.x = ev.clientX - r.left; pointer.y = ev.clientY - r.top; };
    c.addEventListener('pointermove', (ev) => { track(ev); pointer.active = true; });
    c.addEventListener('pointerdown', (ev) => { track(ev); pointer.active = true; if (Game.mode === 'playing' && Game.placement && Game.placement.active) { updatePlacement(); confirmPlacement(); } });
    c.addEventListener('pointerleave', () => { pointer.active = false; });
    c.addEventListener('contextmenu', (ev) => ev.preventDefault());
  }
  function bindJoystick() {
    const zone = ui.joystickZone, knob = ui.joystickKnob; if (!zone) return;
    let id = null, cx = 0, cy = 0, R = 44;
    const move = (ev) => {
      if (ev.pointerId !== id) return;
      let dx = ev.clientX - cx, dy = ev.clientY - cy; const len = Math.hypot(dx, dy) || 1, cl = Math.min(len, R);
      dx = (dx / len) * cl; dy = (dy / len) * cl; const nx = dx / R, ny = dy / R, dead = 0.15;
      joy.x = Math.abs(nx) < dead ? 0 : nx; joy.y = Math.abs(ny) < dead ? 0 : ny; joy.active = true;
      if (knob) knob.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
    };
    const end = (ev) => {
      if (id !== null && ev.pointerId !== id) return;
      id = null; joy.x = 0; joy.y = 0; joy.active = false; zone.classList.remove('active');
      if (knob) knob.style.transform = 'translate(0px, 0px)';
    };
    zone.addEventListener('pointerdown', (ev) => {
      ev.preventDefault(); const r = zone.getBoundingClientRect();
      cx = r.left + r.width / 2; cy = r.top + r.height / 2; R = Math.max(28, r.width / 2); id = ev.pointerId;
      zone.classList.add('active'); try { zone.setPointerCapture(id); } catch (e) {} move(ev);
    });
    zone.addEventListener('pointermove', move); zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  }

  /* ---------- loop & init ---------- */
  let lastTs = 0;
  function frame(ts) {
    const dt = lastTs ? clamp((ts - lastTs) / 1000, 0, 0.05) : 0; lastTs = ts;
    if (Game.mode === 'playing') update(dt);
    const R = DVW.Renderer;
    if (renderer && R && R.render) {
      try { R.render(renderer, Game, Game.mode === 'paused' ? 0 : dt); }
      catch (err) { if (!frame.errLogged) { frame.errLogged = true; console.error('DVW.Renderer error:', err); } }
    }
    requestAnimationFrame(frame);
  }
  function init() {
    cacheUi(); registerDefs(); bindUi(); bindCanvas(); bindJoystick(); syncMuteButton();
    Game.mode = 'menu'; showMenu('title');
    const R = DVW.Renderer;
    if (R && R.create && ui.canvas) { renderer = R.create(ui.canvas); if (R.resize) R.resize(renderer, window.innerWidth, window.innerHeight); }
    requestAnimationFrame(frame);
  }

  Game.init = init; Game.start = () => startGame(null); Game.startGame = startGame; Game.continue = continueGame;
  Game.save = saveGame; Game.interact = interact; Game.eat = eat; Game.togglePause = togglePause;
  Game.updateHud = updateHud; Game.updateHUD = updateHud;
  DVW.Game = Game;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
