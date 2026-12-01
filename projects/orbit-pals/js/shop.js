// Магазин стилів планет: тема застосовується до планет у рівнях, у меню й домашньої планети
// (кольорові домашні планети на рівнях із домами лишаються в кольорах видів — це ігрова підказка).
window.SSShop = (function () {
  'use strict';

  const SP = window.SSSpace;
  const ST = window.SSStore;
  const A = window.SSAudio;
  const UI = window.SSUI;
  const $ = (id) => document.getElementById(id);
  const tr = (k) => UI.tr(k);
  const NAME = (id) => 'theme' + id.charAt(0).toUpperCase() + id.slice(1);

  let running = false;
  let canvases = [];

  function render() {
    const grid = $('shopGrid');
    grid.innerHTML = '';
    canvases = [];
    SP.THEME_IDS.forEach((id) => {
      const owned = ST.ownsTheme(id);
      const active = ST.data.theme === id;
      const price = ST.THEME_PRICES[id];
      const card = document.createElement('div');
      card.className = 'theme-card' + (active ? ' active' : '');
      const cv = document.createElement('canvas');
      card.appendChild(cv);
      const name = document.createElement('div');
      name.className = 'theme-name';
      name.textContent = tr(NAME(id));
      card.appendChild(name);
      const btn = document.createElement('button');
      if (active) {
        btn.className = 'theme-btn active';
        btn.textContent = '✓ ' + tr('selected');
        btn.disabled = true;
      } else if (owned) {
        btn.className = 'theme-btn';
        btn.textContent = tr('select');
      } else {
        btn.className = 'theme-btn buy' + (ST.data.coins < price ? ' short' : '');
        btn.innerHTML = UI.COIN_SVG + price;
      }
      btn.addEventListener('click', () => {
        A.unlock();
        if (owned) {
          ST.setTheme(id);
          A.pick();
        } else if (ST.buyTheme(id)) {
          A.cheer();
        } else {
          UI.toast(tr(window.SSPlatform.adsAvailable() ? 'needCoins' : 'needCoinsNoAd').replace('{n}', price - ST.data.coins));
          A.error();
          return;
        }
        render();
      });
      card.appendChild(btn);
      grid.appendChild(card);
      canvases.push({ cv, id });
    });
    sizeCanvases();
  }

  function sizeCanvases() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // ширина — від уже розкладеної картки (полотно на 100% її ширини), а не навпаки
    for (const c of canvases) {
      c.cv.style.width = '100%';
      const w = Math.max(40, c.cv.clientWidth);
      const h = Math.round(w * 0.62);
      c.w = w;
      c.h = h;
      c.cv.width = Math.round(w * dpr);
      c.cv.height = Math.round(h * dpr);
      c.cv.style.height = h + 'px';
      c.dpr = dpr;
    }
  }

  // Прев'ю: дві планети теми — велика й маленька, з живим декором
  function draw(t) {
    for (const c of canvases) {
      const ctx = c.cv.getContext('2d');
      ctx.setTransform(c.dpr, 0, 0, c.dpr, 0, 0);
      ctx.clearRect(0, 0, c.w, c.h);
      const R = c.h * 0.36;
      SP.drawPlanet(ctx, c.w * 0.42, c.h * 0.54, R, SP.themeStyle(c.id, 0), t, { spin: 1 });
      SP.drawPlanet(ctx, c.w * 0.8, c.h * 0.3, R * 0.42, SP.themeStyle(c.id, 2), t, { spin: 3 });
    }
  }

  function loop(ms) {
    if (!running) return;
    requestAnimationFrame(loop);
    draw(ms / 1000);
  }

  function open() {
    $('shopOverlay').classList.remove('hidden');
    render();
    if (!running) {
      running = true;
      requestAnimationFrame(loop);
    }
  }

  function close() {
    $('shopOverlay').classList.add('hidden');
    running = false;
  }

  $('btnShopClose').addEventListener('click', close);
  $('shopOverlay').addEventListener('click', (e) => { if (e.target === $('shopOverlay')) close(); });
  window.addEventListener('resize', () => { if (running) sizeCanvases(); });

  return { open, close, isOpen: () => running };
})();
