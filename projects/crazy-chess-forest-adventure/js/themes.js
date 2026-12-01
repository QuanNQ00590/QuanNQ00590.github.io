// Crazy Chess — Theme store (dark/light/neon) with localStorage persistence.

(function (global) {
  "use strict";

  const STORAGE_KEY = "crazy-chess-theme";

  const THEMES = {
    // Crazy Dark — default, warm gold vs crimson on deep slate
    dark: {
      name: "dark", label: "Crazy Dark",
      white: "#fbbf24", whiteGlow: "#fde68a",
      black: "#ef4444", blackGlow: "#fca5a5",
      boardLight: "#3a3a4a", boardDark: "#252533",
      boardBorder: "#5d4037",
      selected: "#34d399", validMove: "#34d399", validAttack: "#f43f5e",
      powerUpGlow: "#a78bfa",
      dust: ["#d6b27d", "#a8a29e", "#92856b", "#c8b08a"],
      bodyClass: "theme-dark",
    },
    // Daylight — softer, warm, readable (NOT pure white)
    light: {
      name: "light", label: "Daylight",
      white: "#b45309", whiteGlow: "#fbbf24",
      black: "#b91c1c", blackGlow: "#f87171",
      boardLight: "#e8d5a8", boardDark: "#c9a96e",
      boardBorder: "#7c5a3e",
      selected: "#059669", validMove: "#10b981", validAttack: "#dc2626",
      powerUpGlow: "#7c3aed",
      dust: ["#c9a96e", "#b8956a", "#a8845f", "#d4b67a"],
      bodyClass: "theme-light",
    },
    // Neon Cyber — improved contrast, board visible (lighter than before)
    neon: {
      name: "neon", label: "Neon Cyber",
      white: "#22d3ee", whiteGlow: "#cffafe",
      black: "#f472b6", blackGlow: "#fce7f3",
      boardLight: "#1e2940", boardDark: "#131b30",
      boardBorder: "#22d3ee",
      selected: "#a3e635", validMove: "#4ade80", validAttack: "#fb7185",
      powerUpGlow: "#c084fc",
      dust: ["#67e8f9", "#c084fc", "#f0abfc", "#5eead4"],
      bodyClass: "theme-neon",
    },
  };

  let currentName = "dark";
  const listeners = new Set();

  function applyBodyClass(name) {
    document.body.classList.remove("theme-dark", "theme-light", "theme-neon");
    document.body.classList.add(THEMES[name].bodyClass);
  }

  function getTheme() { return THEMES[currentName]; }
  function getThemeName() { return currentName; }

  function setTheme(name) {
    if (!THEMES[name] || name === currentName) return;
    currentName = name;
    try { localStorage.setItem(STORAGE_KEY, name); } catch (e) {}
    applyBodyClass(name);
    listeners.forEach(function (fn) { fn(); });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return function () { listeners.delete(fn); };
  }

  function initTheme() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored && THEMES[stored]) currentName = stored;
    } catch (e) {}
    applyBodyClass(currentName);
    listeners.forEach(function (fn) { fn(); });
  }

  global.CrazyChess = global.CrazyChess || {};
  Object.assign(global.CrazyChess, {
    THEMES: THEMES,
    getTheme: getTheme,
    getThemeName: getThemeName,
    setTheme: setTheme,
    subscribeTheme: subscribe,
    initTheme: initTheme,
  });
})(window);
