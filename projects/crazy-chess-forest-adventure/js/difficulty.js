// Crazy Chess — Difficulty store (easy/medium/hard/expert) with localStorage persistence.

(function (global) {
  "use strict";

  const STORAGE_KEY = "crazy-chess-difficulty";
  const VALID = ["easy", "medium", "hard", "expert"];

  let current = "medium";
  const listeners = new Set();

  function get() { return current; }

  function set(d) {
    if (!VALID.includes(d) || d === current) return;
    current = d;
    try { localStorage.setItem(STORAGE_KEY, d); } catch (e) {}
    listeners.forEach(function (fn) { fn(); });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return function () { listeners.delete(fn); };
  }

  function init() {
    try {
      const d = localStorage.getItem(STORAGE_KEY);
      if (d && VALID.includes(d)) {
        current = d;
        listeners.forEach(function (fn) { fn(); });
      }
    } catch (e) {}
  }

  global.CrazyChess = global.CrazyChess || {};
  Object.assign(global.CrazyChess, {
    getDifficulty: get,
    setDifficulty: set,
    subscribeDifficulty: subscribe,
    initDifficulty: init,
    VALID_DIFFICULTIES: VALID,
  });
})(window);
