/*
 * Dude vs Winter — hand-inked storybook UI icons (inline SVG, no external assets).
 * Replaces the emoji placeholders in index.html / dynamic HUD labels.
 * Usage:
 *   DVW.UiIcons.hydrate(root)  -> fills every [data-icon] element with its SVG
 *   DVW.UiIcons.html(name)     -> SVG string for a single icon (or '')
 */
(function () {
  'use strict';

  window.DVW = window.DVW || {};

  const INK = '#3a2a1c';
  const STROKE = 'stroke="' + INK + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"';
  const wrap = (inner) => '<svg class="ui-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + inner + '</svg>';

  const ICONS = {
    heart: wrap(
      '<path d="M12 20.2C6.6 16.6 3.4 13.4 3.4 9.6 3.4 6.9 5.4 5 7.9 5c1.7 0 3.2.9 4.1 2.3C12.9 5.9 14.4 5 16.1 5c2.5 0 4.5 1.9 4.5 4.6 0 3.8-3.2 7-8.6 10.6Z" fill="#d9584a" ' + STROKE + '/>' +
      '<path d="M7.6 8.2c.5-1 1.4-1.6 2.4-1.6" fill="none" stroke="#f7c9b6" stroke-width="1.6" stroke-linecap="round"/>'
    ),
    flame: wrap(
      '<path d="M12 3.2c1.2 2.4 4.6 4.4 4.6 9.2 0 3.2-2 5.9-4.6 5.9s-4.6-2.7-4.6-5.9c0-1.6.6-2.8 1.4-3.7.4 1.3 1.2 1.9 1.9 2.2-.2-2.8.3-5.2 1.3-7.7Z" fill="#f08a2a" ' + STROKE + '/>' +
      '<path d="M12 18.6c-1.4 0-2.5-1.4-2.5-3.1 0-1.3.8-2 1.4-2.9.3.8.8 1.1 1.2 1.4.4-.8 1.2-1.4 1.9-1.9.3.9.5 1.7.5 2.6 0 2.2-1.1 3.9-2.5 3.9Z" fill="#ffd86b" stroke="none"/>'
    ),
    food: wrap(
      '<g transform="rotate(-35 12 12)">' +
      '<path d="M12.4 16.4 17.2 20" stroke="' + INK + '" stroke-width="4.4" stroke-linecap="round"/>' +
      '<path d="M12.4 16.4 17.2 20" stroke="#f7ead0" stroke-width="2.2" stroke-linecap="round"/>' +
      '<circle cx="18.2" cy="19.4" r="1.7" fill="#f7ead0" ' + STROKE + '/><circle cx="19.8" cy="17.8" r="1.7" fill="#f7ead0" ' + STROKE + '/>' +
      '<ellipse cx="9.6" cy="10" rx="6.2" ry="5.2" fill="#c9894a" ' + STROKE + '/>' +
      '<path d="M6.2 8.6c1-1.2 2.4-1.8 3.8-1.7" fill="none" stroke="#f3d9a4" stroke-width="1.5" stroke-linecap="round"/>' +
      '</g>'
    ),
    campfire: wrap(
      '<path d="M4.2 19.6 16.6 15M19.8 19.6 7.4 15" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M5.2 19 15.4 15.1M18.8 19 8.6 15.1" stroke="#a9713f" stroke-width="1.7" stroke-linecap="round"/>' +
      '<path d="M12 14.8c-2.2-.8-2.8-2.7-1.9-4.6.5.8 1.1 1.1 1.3.2.2-1.4 1.1-2.6 2.1-3.5.2 1.7.9 2.6 1.8 3.6 1 1 1.2 3.2-.4 4.2-.9.5-2 .5-2.9.1Z" fill="#ff9a3c" ' + STROKE + '/>' +
      '<path d="M12 14.2c-1-.5-1.3-1.4-.8-2.4.3.4.6.6.8.2.1-.6.5-1.1.9-1.5.1.8.5 1.3.8 1.8.5.6.4 1.6-.4 1.9-.4.2-.9.2-1.3 0Z" fill="#ffe07a" stroke="none"/>'
    ),
    wood: wrap(
      '<g transform="rotate(-24 12 12)">' +
      '<rect x="2.8" y="8" width="15.8" height="7.6" rx="3.4" fill="#a9713f" ' + STROKE + '/>' +
      '<path d="M6 10.2h7M6 12.6h5" stroke="#6d4526" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>' +
      '<ellipse cx="18.4" cy="11.8" rx="2.5" ry="3.8" fill="#e8c79c" ' + STROKE + '/>' +
      '<ellipse cx="18.4" cy="11.8" rx="1" ry="1.7" fill="none" stroke="#a9713f" stroke-width="1.2"/>' +
      '</g>'
    ),
    stone: wrap(
      '<path d="M4.2 16.6 6.6 8.8l5.4-3.2 5.6 2 2.6 5-1.8 5-6.9 2.2-5-.5Z" fill="#8e97a0" ' + STROKE + '/>' +
      '<path d="M6.6 8.8 11 11.2l3.5 5.6M11 11.2l6.6-3.6M14.5 16.8l2.9-4.4" fill="none" stroke="' + INK + '" stroke-width="1.3" stroke-linecap="round" opacity=".55"/>' +
      '<path d="M7.4 9.2 11.2 7l4.6 1.6" fill="none" stroke="#f7f1e3" stroke-width="1.6" stroke-linecap="round"/>'
    ),
    meat: wrap(
      '<path d="M4.8 9.8c2.4-3.6 7.4-4.2 10.6-1.4 2.7 2.4 3 6.5.7 9.2-2.2 2.6-6.3 2.8-9.1.7-2.7-1.8-4-5.4-2.2-8.5Z" fill="#c8553d" ' + STROKE + '/>' +
      '<path d="M7.6 9.4c2-1.4 4.6-1.4 6.6-.2" fill="none" stroke="#f1a898" stroke-width="1.6" stroke-linecap="round"/>' +
      '<circle cx="14.8" cy="13.6" r="2.4" fill="#f7ead0" ' + STROKE + '/><circle cx="14.8" cy="13.6" r=".8" fill="#c8553d"/>'
    ),
    cooked: wrap(
      '<path d="M4.6 13.6c-.4-4.2 3.2-7.6 7.6-7.6 4.4 0 7.4 2.8 7.4 6.4 0 3.4-2.8 6.2-6.8 6.2-2.2 0-4-.7-5.4-1.7-.9-.6-2.6-.8-2.8-3.3Z" fill="#b9773f" ' + STROKE + '/>' +
      '<path d="M8.4 9.6l7.4 5.4M11.4 7.8l6 4.4M7 12.2l6 4.4" fill="none" stroke="#6b3f22" stroke-width="1.5" stroke-linecap="round" opacity=".75"/>' +
      '<path d="M17 6.6c1-.9 2.2-1 3.2-.5-.4 1.1-1.2 1.9-2.4 2.1" fill="#8fa83a" ' + STROKE + '/>'
    ),
    bait: wrap(
      '<path d="M4.8 17.4c1.6-3.6 4.4-4.6 6.6-3.3 2 1.1 1.6 3.8-.4 3.8-1.6 0-2-1.7-.8-2.7 1.8-1.4 4.4-1.8 6.3-.4 1 .8 1.5 1.9 1.7 2.9" fill="none" stroke="' + INK + '" stroke-width="5.4" stroke-linecap="round"/>' +
      '<path d="M4.8 17.4c1.6-3.6 4.4-4.6 6.6-3.3 2 1.1 1.6 3.8-.4 3.8-1.6 0-2-1.7-.8-2.7 1.8-1.4 4.4-1.8 6.3-.4 1 .8 1.5 1.9 1.7 2.9" fill="none" stroke="#e58a9a" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M8.4 12.8c.8-.6 1.7-.8 2.6-.7" fill="none" stroke="#f9c9d0" stroke-width="1.2" stroke-linecap="round"/>'
    ),
    goldfish: wrap(
      '<path d="M4.6 12.2 2 8.8c1.8-.2 3.3.4 4.3 1.4ZM4.6 12.2 2 15.6c1.8.2 3.3-.4 4.3-1.4Z" fill="#e7b54a" ' + STROKE + '/>' +
      '<path d="M4.8 12.2c2-3 5.2-4.5 8.6-4.5 3.2 0 5.6 1.9 6.8 4.5-1.2 2.6-3.6 4.5-6.8 4.5-3.4 0-6.6-1.5-8.6-4.5Z" fill="#e7b54a" ' + STROKE + '/>' +
      '<path d="M10 9.4c.6 1.8.6 3.8 0 5.6M12.8 9c.5 2 .5 4.2 0 6.2" fill="none" stroke="#b9812a" stroke-width="1.2" stroke-linecap="round" opacity=".75"/>' +
      '<circle cx="15.8" cy="11" r="1.05" fill="' + INK + '"/>'
    ),
    hammer: wrap(
      '<g transform="rotate(-38 12 12)">' +
      '<rect x="10.2" y="10" width="3.4" height="11.4" rx="1.5" fill="#c89058" ' + STROKE + '/>' +
      '<rect x="5" y="4.6" width="14" height="6.6" rx="2.3" fill="#9aa7b5" ' + STROKE + '/>' +
      '<path d="M8.2 6.2v3.4" fill="none" stroke="#f1f6fa" stroke-width="1.4" stroke-linecap="round"/>' +
      '</g>'
    ),
    pause: wrap(
      '<rect x="6" y="5" width="4.4" height="14" rx="2" fill="#f4e4c3" ' + STROKE + '/>' +
      '<rect x="13.6" y="5" width="4.4" height="14" rx="2" fill="#f4e4c3" ' + STROKE + '/>'
    ),
    soundOn: wrap(
      '<path d="M3.6 9.4h3.2L11.6 5.6v12.8l-4.8-3.8H3.6Z" fill="#f4e4c3" ' + STROKE + '/>' +
      '<path d="M14.6 9c1.4 1.6 1.4 4.4 0 6M17.4 6.6c2.8 2.9 2.8 7.9 0 10.8" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>'
    ),
    soundOff: wrap(
      '<path d="M3.6 9.4h3.2L11.6 5.6v12.8l-4.8-3.8H3.6Z" fill="#f4e4c3" ' + STROKE + '/>' +
      '<path d="M15 9.4l5 5.2M20 9.4l-5 5.2" fill="none" stroke="#c8553d" stroke-width="2.4" stroke-linecap="round"/>'
    ),
    touch: wrap(
      '<rect x="6.6" y="2.6" width="10.8" height="18.8" rx="2.8" fill="#f4e4c3" ' + STROKE + '/>' +
      '<rect x="8.4" y="5.2" width="7.2" height="12.2" rx="1.2" fill="#7fb8c9" stroke="' + INK + '" stroke-width="1.3"/>' +
      '<path d="M10.2 6.8h3.6" fill="none" stroke="#dff4fb" stroke-width="1.1" stroke-linecap="round" opacity=".85"/>' +
      '<path d="M10.2 19.1h3.6" fill="none" stroke="' + INK + '" stroke-width="1.8" stroke-linecap="round"/>'
    ),
    rotate: wrap(
      '<path d="M19 12a7 7 0 1 1-2.1-5" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M19 12a7 7 0 1 1-2.1-5" fill="none" stroke="#59a39b" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M17.8 3.4 17.6 7.4h-4" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
    ),
    sun: wrap(
      '<circle cx="12" cy="12" r="4.4" fill="#f2c14a" ' + STROKE + '/>' +
      '<path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5l1.6 1.6M16.9 16.9l1.6 1.6M18.5 5.5l-1.6 1.6M7.1 16.9l-1.6 1.6" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>'
    ),
    moon: wrap(
      '<path d="M15.4 3.6A8.4 8.4 0 1 0 20.4 15 6.8 6.8 0 0 1 15.4 3.6Z" fill="#f4e4c3" ' + STROKE + '/>' +
      '<path d="M18.4 5.2l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5Z" fill="#f2c14a" stroke="' + INK + '" stroke-width="1.1" stroke-linejoin="round"/>'
    ),
    fishhook: wrap(
      '<path d="M5 4.2c6 1.2 9.4 4.2 9.4 8.6v3.4" fill="none" stroke="' + INK + '" stroke-width="3.6" stroke-linecap="round"/>' +
      '<path d="M5 4.2c6 1.2 9.4 4.2 9.4 8.6v3.4" fill="none" stroke="#c89058" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M14.4 16.2c0 2.2-1.6 3.6-3.4 3.6-1.5 0-2.7-.9-3-2.2" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>' +
      '<circle cx="12.6" cy="11" r="1.9" fill="#d9584a" ' + STROKE + '/>'
    ),
    paw: wrap(
      '<ellipse cx="12" cy="15.8" rx="4.6" ry="3.9" fill="#c89058" ' + STROKE + '/>' +
      '<circle cx="6.4" cy="11.4" r="2" fill="#c89058" ' + STROKE + '/><circle cx="9.8" cy="7.6" r="2" fill="#c89058" ' + STROKE + '/>' +
      '<circle cx="14.2" cy="7.6" r="2" fill="#c89058" ' + STROKE + '/><circle cx="17.6" cy="11.4" r="2" fill="#c89058" ' + STROKE + '/>'
    ),
    shield: wrap(
      '<path d="M12 3.4 19 6v5.3c0 4.1-2.8 7.2-7 9.3-4.2-2.1-7-5.2-7-9.3V6Z" fill="#2f7f7a" ' + STROKE + '/>' +
      '<path d="M9 12l2.2 2.2L15.2 10" fill="none" stroke="#f7ead0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
    ),
    sleep: wrap(
      '<path d="M4.4 9.2h4.4l-4.4 5.4h4.6M11.8 15.6h3.4L11.8 19.8h3.6M12.6 4.4h4.6l-4.6 5.8h4.8" fill="none" stroke="' + INK + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>'
    ),
    blueprint: wrap(
      '<rect x="3.6" y="5.4" width="11.4" height="13.6" rx="1.8" fill="#f4e4c3" ' + STROKE + '/>' +
      '<path d="M6.6 9h5.2M6.6 12h5.2M6.6 15h3.2" fill="none" stroke="' + INK + '" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>' +
      '<path d="M16.8 8.2 20.4 11.8l-6.4 6.4-2.8.8.8-2.8Z" fill="#f2c14a" ' + STROKE + '/>'
    ),
    pan: wrap(
      '<circle cx="10" cy="13.6" r="5.6" fill="#5f6b76" ' + STROKE + '/>' +
      '<circle cx="10" cy="13.6" r="3.1" fill="#3f4a54" stroke="' + INK + '" stroke-width="1.2"/>' +
      '<path d="M14.7 11.4 20.6 8.2" fill="none" stroke="' + INK + '" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M14.7 11.4 20.6 8.2" fill="none" stroke="#c89058" stroke-width="1.7" stroke-linecap="round"/>' +
      '<ellipse cx="10" cy="12.8" rx="1.7" ry="1.2" fill="#f2c14a"/>'
    ),
    up: wrap(
      '<path d="M12 4.2 19 11.4h-4.2v7.4H9.2v-7.4H5Z" fill="#3f9a8f" ' + STROKE + '/>' +
      '<path d="M12 7.8v6.4" fill="none" stroke="#f7ead0" stroke-width="1.8" stroke-linecap="round"/>'
    ),
    hand: wrap(
      '<path d="M8.6 20.2c-2.1-2.6-3.8-5.5-4-7.4-.1-1.3 1.6-1.7 2.2-.4l1 2V6.6c0-1.2 1.7-1.2 1.7 0V11h.5V5.2c0-1.2 1.7-1.2 1.7 0V11h.5V6c0-1.2 1.7-1.2 1.7 0v5.4h.5V8c0-1.2 1.7-1.2 1.7 0v7.2c0 2.2-1.4 4-3.2 4.8Z" fill="#f4c9a4" ' + STROKE + '/>'
    )
  };

  const cache = {};

  function html(name) {
    if (!name) return '';
    if (cache[name] === undefined) cache[name] = ICONS[name] || '';
    return cache[name];
  }

  function hydrate(root) {
    const scope = root && root.querySelectorAll ? root : document;
    const nodes = scope.querySelectorAll('[data-icon]');
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      const svg = html(el.getAttribute('data-icon'));
      if (svg) el.innerHTML = svg;
    }
  }

  window.DVW.UiIcons = { html: html, hydrate: hydrate, names: Object.keys(ICONS) };
})();
