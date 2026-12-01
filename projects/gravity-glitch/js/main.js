'use strict';
(function () {
  const GG = window.GG;
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d', { alpha: false });
  let W = 1, H = 1, dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  }
  window.addEventListener('resize', resize); resize();

  // ---------- input ----------
  const inRun = () => !GG.ui.modalOpen && !GG.ui.cur && GG.save.d;
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); if (inRun()) GG.game.tap(); });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    const k = e.code, flip = k === 'Space' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'KeyW' || k === 'KeyS';
    if (flip || k === 'Enter' || k === 'ArrowLeft' || k === 'ArrowRight') e.preventDefault();
    if (e.repeat || !GG.save.d) return;
    GG.audio.unlock();
    if (k === 'Escape' || k === 'KeyP') {
      if (GG.ui.modalOpen && GG.game.state === 'paused') GG.ui.act('resume');
      else if (inRun()) GG.ui.act('pause');
      return;
    }
    if (GG.ui.modalOpen) { if (k === 'Space' || k === 'Enter') { const p = document.querySelector('#modal [data-primary]'); if (p) p.click(); } return; }
    if (GG.ui.cur) { if ((k === 'Space' || k === 'Enter') && GG.ui.cur === 'sMenu') GG.ui.act('play'); return; }
    if (flip || k === 'Enter') GG.game.tap();
  });
  document.addEventListener('visibilitychange', () => { GG.audio.setHidden(document.hidden); if (document.hidden) GG.ui.autoPause(); });
  window.addEventListener('blur', () => GG.ui.autoPause());

  // ---------- loop ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    GG.game.update(dt); GG.game.draw(ctx, W, H, dpr); GG.ui.tick();
    requestAnimationFrame(frame);
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  (async function boot() {
    GG.ui.init(); GG.ui.loading(0.15);
    await GG.sdk.init();
    GG.sdk.loadingStart();
    GG.save.load(); GG.ui.tab = GG.save.d.tab || 'easy'; GG.audio.apply();
    GG.ui.loading(0.55);
    GG.art.init();
    GG.game.startAttract(GG.ui.tab);
    GG.ui.loading(0.85);
    requestAnimationFrame(frame);
    await wait(300); GG.ui.loading(1);
    GG.sdk.loadingStop();
    await wait(250);
    // New players land straight in the interactive tutorial; returning players see the menu.
    // Portals that require a PLAY click before the first ad (GameDistribution) always open on the menu.
    if (!GG.sdk.opensInMenu && !GG.save.d.tutorialDone && !GG.save.lvl('easy', 0).done) GG.ui.startLevel('easy', 0);
    else GG.ui.menu();
  })();
})();
