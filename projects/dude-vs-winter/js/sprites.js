/*
 * Dude vs Winter — sprite standees.
 * Exposes window.DVW.Sprites: get(key) and drawStandee(...).
 * Images are preloaded with new Image() so everything works offline on file://.
 */
(function () {
  'use strict';

  const DVW = window.DVW = window.DVW || {};

  const SOURCES = {
    dude: 'assets/sprites/dude.webp',
    mitts_frozen: 'assets/sprites/mitts_frozen.webp'
  };

  const images = {};
  Object.keys(SOURCES).forEach(function (key) {
    const img = new Image();
    images[key] = img;
    img.src = SOURCES[key];
  });

  /* Returns the preloaded Image for key only once it has decoded pixels. */
  function get(key) {
    const img = images[key];
    return img && img.naturalWidth > 0 ? img : null;
  }

  /*
   * Draws img as a standee anchored at its bottom-center (feet) at (x, y + bobY),
   * scaled proportionally to targetH. flipX mirrors it horizontally; tiltRad rotates
   * it around the feet. No-op when the image or canvas is not usable.
   */
  function drawStandee(ctx, img, x, y, targetH, flipX, bobY, tiltRad) {
    if (!ctx || !img || !(img.naturalWidth > 0) || !(img.naturalHeight > 0) || !(targetH > 0)) return false;

    const scale = targetH / img.naturalHeight;
    const w = img.naturalWidth * scale;
    const h = targetH;
    const bob = typeof bobY === 'number' && isFinite(bobY) ? bobY : 0;
    const tilt = typeof tiltRad === 'number' && isFinite(tiltRad) ? tiltRad : 0;

    ctx.save();
    ctx.translate(x, y + bob);
    if (flipX) ctx.scale(-1, 1);
    if (tilt) ctx.rotate(tilt);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
    return true;
  }

  DVW.Sprites = {
    get: get,
    drawStandee: drawStandee
  };
})();
