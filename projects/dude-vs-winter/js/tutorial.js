/*
 * Dude vs Winter — onboarding tutorial
 * Guided first-camp steps shown on a parchment objective card, with a world-space
 * marker (pulsing ring + bouncing arrow, drawn by renderer.js) and a screen-edge
 * pointer when the target is off screen. State lives in Game.tutorial and is
 * persisted by game.js as `tutorial: { done, step }`.
 */
(function () {
  'use strict';
  window.DVW = window.DVW || {};

  function el(id) { return document.getElementById(id); }

  const nearest = (list, x, y) => {
    let best = null, bd = Infinity;
    for (let i = 0; i < list.length; i++) {
      const n = list[i];
      if (!n || !n.alive || n.dead || (typeof n.hp === 'number' && n.hp <= 0)) continue;
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bd) { bd = d; best = n; }
    }
    return best ? { x: best.x, y: best.y } : null;
  };

  const STEPS = [
    {
      id: 'move', title: 'Find your feet',
      text: 'Move around with WASD or the arrow keys — on touch, drag the joystick.',
      enter: (g, T) => { T.move = 0; T._lastX = g.player.x; T._lastY = g.player.y; },
      check: (g, T) => T.move >= 110,
      marker: null
    },
    {
      id: 'wood', title: 'Chop some wood',
      text: 'Walk up to a pine tree — Dude swings automatically when facing it. Wood keeps the campfire burning.',
      check: (g, T) => g.stats.treesChopped > T.s.trees || (g.player.inventory.wood || 0) > T.s.wood,
      marker: (g) => nearest(g.trees, g.player.x, g.player.y)
    },
    {
      id: 'stone', title: 'Mine some stone',
      text: 'Break a boulder to collect stone — you need it for upgrades, tools and buildings.',
      check: (g, T) => (g.player.inventory.stone || 0) > T.s.stone,
      marker: (g) => nearest(g.rocks, g.player.x, g.player.y)
    },
    {
      id: 'fire', title: 'Upgrade the campfire',
      text: 'Stand at the campfire and press SPACE (or tap Interact) to upgrade it to Lv.2. A hotter fire thaws Mitts.',
      check: (g) => !!(g.campfire && g.campfire.level >= 2),
      marker: (g) => (g.campfire ? { x: g.campfire.x, y: g.campfire.y } : null)
    },
    {
      id: 'mitts', title: 'Wake Mitts and give an order',
      text: 'Mitts thaws beside the upgraded fire. Then press R (or SPACE next to Mitts) and choose a task.',
      check: (g) => !!(g.mitts && !g.mitts.frozen && g.mitts.task && g.mitts.task !== 'idle'),
      marker: (g) => (g.mitts ? { x: g.mitts.x, y: g.mitts.y } : null)
    },
    {
      id: 'meal', title: 'Cook and eat',
      text: 'Cook the raw meat over the campfire with SPACE, then press E to eat it.',
      enter: (g) => {
        const inv = g.player.inventory, cf = g.campfire;
        if ((inv.meat || 0) < 1 && (inv.cooked || 0) < 1) {
          inv.cooked = 1;
          if (typeof g.showToast === 'function') g.showToast('Mitts saved you a cooked meal.');
        }
        if (cf && (cf.fuel <= 20 || cf.out) && (inv.wood || 0) < 1) {
          inv.wood = 2;
          if (typeof g.showToast === 'function') g.showToast('A little firewood was left by the camp: +2 wood.');
        }
        if (typeof g.updateHud === 'function') g.updateHud();
      },
      check: (g, T) => (g.stats.mealsEaten || 0) > T.s.meals,
      marker: (g) => (g.campfire ? { x: g.campfire.x, y: g.campfire.y } : null)
    },
    {
      id: 'build', title: 'Build something',
      text: 'Open the build menu (B or the Build button) and place a blueprint — a Fence (4 wood) is a good start.',
      enter: (g) => {
        const inv = g.player.inventory; let given = false;
        if ((inv.wood || 0) < 6) { inv.wood = 6; given = true; }
        if ((inv.stone || 0) < 4) { inv.stone = 4; given = true; }
        if (given && typeof g.showToast === 'function') g.showToast('Supplies delivered: 6 wood, 4 stone.');
        if (typeof g.updateHud === 'function') g.updateHud();
      },
      check: (g, T) => g.buildings.length > T.s.buildings,
      marker: null
    },
    {
      id: 'fish', title: 'Try ice fishing',
      text: 'The frozen pond lies east of camp. Walk to the dark ice hole and press SPACE to fish (needs 1 bait).',
      enter: (g) => {
        const inv = g.player.inventory;
        if ((inv.bait || 0) < 1) {
          inv.bait = 1;
          if (typeof g.showToast === 'function') g.showToast('A bait worm wriggles free: +1 bait.');
        }
        if (typeof g.updateHud === 'function') g.updateHud();
      },
      check: (g, T) => !!(g.fishing && g.fishing.active) || (g.stats.fishCaught || 0) > T.s.fish,
      marker: (g) => (g.pond && g.pond.hole ? { x: g.pond.hole.x, y: g.pond.hole.y } : null)
    },
    {
      id: 'dawn', title: 'Survive until dawn',
      text: 'Keep the fire lit, stay warm and fend off the night. Surviving until Day 2 finishes the tutorial.',
      check: (g, T) => (g.day || 1) > T.s.day,
      marker: null
    }
  ];

  let ui = null;

  function ensureUi() {
    if (ui) return ui;
    ui = {
      card: el('tutorial-card'), step: el('tutorial-step'), title: el('tutorial-title'),
      text: el('tutorial-text'), dots: el('tutorial-dots'), skip: el('btn-skip-tutorial')
    };
    if (ui.skip && !ui.skip._bound) {
      ui.skip._bound = true;
      ui.skip.addEventListener('click', () => { if (window.DVW.Game) skip(window.DVW.Game); });
    }
    return ui;
  }

  function showCard(visible) {
    const u = ensureUi();
    if (!u.card) return;
    u.card.classList.toggle('hidden', !visible);
    u.card.hidden = !visible;
  }

  function placeCard() {
    const u = ensureUi();
    if (!u.card || u.card.classList.contains('hidden')) return;
    const narrow = (window.innerWidth || 0) <= 960;
    const anchor = el(narrow ? 'hud-time' : 'hud-stats');
    let top = narrow ? 224 : 186, left = narrow ? 8 : 14;
    if (anchor && anchor.getBoundingClientRect) {
      const r = anchor.getBoundingClientRect();
      if (r && isFinite(r.bottom)) { top = Math.round(r.bottom + 10); left = Math.round(narrow ? Math.max(8, r.left) : 14); }
    }
    u.card.style.top = top + 'px';
    u.card.style.left = left + 'px';
  }

  function renderCard(g, T) {
    const u = ensureUi();
    if (!u.card) return;
    if (!T.active || T.done || !STEPS[T.stepIndex]) { showCard(false); return; }
    const step = STEPS[T.stepIndex];
    showCard(true);
    if (u.step) u.step.textContent = 'Step ' + (T.stepIndex + 1) + ' of ' + STEPS.length;
    if (u.title) u.title.textContent = step.title;
    if (u.text) u.text.textContent = step.text;
    if (u.dots) {
      let h = '';
      for (let i = 0; i < STEPS.length; i++) h += '<span class="' + (i < T.stepIndex ? 'done' : i === T.stepIndex ? 'cur' : '') + '"></span>';
      u.dots.innerHTML = h;
    }
    placeCard();
  }

  function snapshot(g) {
    const inv = g.player.inventory;
    return {
      wood: inv.wood || 0, stone: inv.stone || 0,
      trees: g.stats.treesChopped || 0, meals: g.stats.mealsEaten || 0,
      buildings: g.buildings.length, fish: g.stats.fishCaught || 0, day: g.day || 1
    };
  }

  function finish(g, T) {
    T.active = false; T.done = true; T.marker = null;
    showCard(false);
    if (typeof g.showToast === 'function') g.showToast('Tutorial complete — winter is yours to survive!');
    const A = window.DVW && window.DVW.Audio;
    if (A && typeof A.playUpgrade === 'function') { try { A.playUpgrade(); } catch (e) {} }
    if (typeof g.save === 'function') g.save();
  }

  function advance(g, T) {
    T.stepIndex++;
    T._entered = false;
    T.move = 0;
    if (T.stepIndex >= STEPS.length) { finish(g, T); return; }
    const next = STEPS[T.stepIndex];
    if (typeof g.showToast === 'function' && next) g.showToast('Next: ' + next.title + '.');
    const A = window.DVW && window.DVW.Audio;
    if (A && typeof A.playClick === 'function') { try { A.playClick(); } catch (e) {} }
    renderCard(g, T);
  }

  /* Creates the tutorial state for a game start.
   * - data = null            -> brand new game, tutorial starts at step 1
   * - data.tutorial present  -> resume step / honour done flag
   * - data without tutorial  -> old save from before the tutorial existed: treat as done */
  function createState(data) {
    const saved = data && data.tutorial && typeof data.tutorial === 'object' ? data.tutorial : null;
    const done = saved ? !!saved.done : !!data;
    const resumable = saved && !done && saved.step > 0;
    const step = resumable ? Math.max(0, Math.min(STEPS.length - 1, Math.floor(Number(saved.step) || 0))) : 0;
    return {
      active: !done, done: done, stepIndex: done ? STEPS.length : step,
      s: {}, move: 0, marker: null, _entered: false, _lastX: null, _lastY: null, _layoutT: 0
    };
  }

  function update(g, dt) {
    const T = g && g.tutorial;
    if (!T || T.done || !T.active) return;
    if (g.mode !== 'playing') return;
    const u = ensureUi();
    if (!u.card) return;
    const step = STEPS[T.stepIndex];
    if (!step) { finish(g, T); return; }
    if (!T._entered) {
      T._entered = true;
      T.s = snapshot(g);
      if (typeof step.enter === 'function') step.enter(g, T);
      renderCard(g, T);
    }
    const p = g.player;
    if (T._lastX == null) { T._lastX = p.x; T._lastY = p.y; }
    const dx = p.x - T._lastX, dy = p.y - T._lastY;
    T._lastX = p.x; T._lastY = p.y;
    const d = Math.hypot(dx, dy);
    if (d > 0.001 && d < 40) T.move += d;
    T.marker = typeof step.marker === 'function' ? step.marker(g) : null;
    if (step.check(g, T)) { advance(g, T); return; }
    T._layoutT -= dt;
    if (T._layoutT <= 0) { T._layoutT = 0.4; placeCard(); }
  }

  function skip(g) {
    const T = g && g.tutorial;
    if (!T || T.done) return;
    T.active = false; T.done = true; T.marker = null;
    showCard(false);
    if (typeof g.showToast === 'function') g.showToast('Tutorial skipped — explore freely!');
    if (typeof g.save === 'function') g.save();
  }

  function hide() { showCard(false); }

  window.DVW.Tutorial = {
    STEPS: STEPS,
    count: STEPS.length,
    createState: createState,
    update: update,
    skip: skip,
    hide: hide,
    place: placeCard,
    savedState: function (T) { return { done: !!(T && T.done), step: T && !T.done ? T.stepIndex : 0 }; }
  };
})();
