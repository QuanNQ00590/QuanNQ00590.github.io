/** Shared responsive layout — menu & game share identical board position */
const Layout = (function () {
  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function measureMenuPanel() {
    if (typeof document === "undefined") return 0;
    var screen = document.getElementById("screen-menu");
    var panel = document.querySelector(".menu-panel");
    if (!screen || !panel || !screen.classList.contains("active")) return 0;
    var h = panel.getBoundingClientRect().height;
    return h > 40 ? Math.ceil(h) : 0;
  }

  function computeMenu(w, h, panelHOverride) {
    var padX = clamp(w * 0.04, 12, 32);
    var safeTop = clamp(h * 0.02, 8, 28);
    var inIframe = typeof window !== "undefined" && window.self !== window.top;
    var debugClear = inIframe ? 72 : 0;
    var safeBot = clamp(h * 0.015, 12, 28) + debugClear;
    var availW = w - padX * 2;
    var availH = h - safeTop - safeBot;
    var landscape = w > h;
    var gap = clamp(h * 0.018, 12, 32);

    var panelH = panelHOverride || measureMenuPanel();
    if (!panelH) panelH = landscape ? clamp(h * 0.22, 240, 340) : clamp(h * 0.16, 260, 380);

    var compactMenu = availH < 520 || (landscape && h < 820) || panelH + gap + 120 > availH;
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("menu-compact", compactMenu);
      document.documentElement.classList.toggle("in-iframe", inIframe);
    }

    var boardCap = Math.min(availW * 0.92, landscape ? 360 : 400);
    if (compactMenu) boardCap = Math.min(boardCap, landscape ? 180 : 220);

    var minBoard = compactMenu ? 88 : 120;
    var maxBoard = Math.max(minBoard, availH - gap - panelH);
    var boardPx = clamp(maxBoard, minBoard, boardCap);

    var stackH = boardPx + gap + panelH;
    if (stackH > availH) {
      boardPx = Math.max(minBoard, availH - gap - panelH);
      stackH = boardPx + gap + panelH;
    }

    var stackTop = safeTop + Math.max(0, (availH - stackH) * 0.5);
    if (stackTop + stackH > h - safeBot) stackTop = Math.max(safeTop, h - safeBot - stackH);

    return {
      boardPx: boardPx,
      boardX: (w - boardPx) / 2,
      boardY: stackTop,
      panelTop: stackTop + boardPx + gap,
      panelH: panelH,
      trayY: stackTop + boardPx + gap,
      compactMenu: compactMenu
    };
  }

  function compute(w, h, mode) {
    mode = mode || "menu";

    var padX = clamp(w * 0.04, 12, 32);
    var safeTop = clamp(h * 0.01, 4, 14);
    var safeBot = clamp(h * 0.012, 8, 16) + 44;
    var hudH = clamp(h * 0.072, 48, 62);
    var gap = clamp(h * 0.014, 10, 18);
    var trayZone = clamp(h * 0.155, 96, 132);
    var boardTrayGap = clamp(h * 0.028, 18, 36);
    var availW = w - padX * 2;
    var boardPx, boardY, boardX, trayY, panelTop, menuPanelHOut;

    if (mode === "menu") {
      var menu = computeMenu(w, h, null);
      applyCSS({
        boardY: menu.boardY,
        boardW: menu.boardPx,
        panelTop: menu.panelTop,
        menuPanelH: menu.panelH,
        trayY: menu.trayY,
        hudH: clamp(h * 0.072, 48, 62)
      });

      var measured = measureMenuPanel();
      if (measured && Math.abs(measured - menu.panelH) > 10) {
        menu = computeMenu(w, h, measured);
      }

      boardPx = menu.boardPx;
      boardX = menu.boardX;
      boardY = menu.boardY;
      trayY = menu.trayY;
      panelTop = menu.panelTop;
      menuPanelHOut = menu.panelH;
    } else {
      menuPanelHOut = 0;
      var topUsed = safeTop + hudH + 4;
      var bottomBlock = trayZone + boardTrayGap + clamp(h * 0.19, 155, 230);
      var availH = h - topUsed - safeBot - bottomBlock;
      boardPx = Math.min(availW, availH, 440);
      if (w >= 768) boardPx = Math.min(boardPx, 380);
      if (h >= 780 && w >= 400) boardPx = Math.min(boardPx, 370);
      if (h < 640) boardPx = Math.min(boardPx, availW, h * 0.44);
      if (h < 500 && w > h) boardPx = Math.min(boardPx, h * 0.4, w * 0.36);
      boardPx = Math.max(boardPx, Math.min(200, availW, availH));

      var blockH = boardPx + bottomBlock;
      var freeY = h - topUsed - safeBot - blockH;
      boardY = topUsed + Math.max(0, freeY * 0.42);
      boardX = (w - boardPx) / 2;
      trayY = h - safeBot - trayZone;
      var maxBoardBottom = trayY - boardTrayGap;
      if (boardY + boardPx > maxBoardBottom) {
        boardY = Math.max(topUsed + 6, maxBoardBottom - boardPx);
      }
      panelTop = trayY + trayZone + gap;
    }

    var cellSize = boardPx / GRID_SIZE;
    var slotW = w / 3;
    var trayCell = Math.min(cellSize * 0.78, slotW * 0.3, trayZone / 2.9);
    var layout = {
      mode: mode,
      cellSize: cellSize,
      boardX: boardX,
      boardY: boardY,
      boardW: boardPx,
      boardH: boardPx,
      trayY: trayY,
      slotW: slotW,
      trayCell: Math.max(trayCell, 20),
      trayH: trayZone,
      panelTop: panelTop,
      hudH: hudH,
      menuPanelH: menuPanelHOut
    };

    applyCSS(layout);
    return layout;
  }

  function applyCSS(l) {
    var root = document.documentElement;
    root.style.setProperty("--board-top", l.boardY + "px");
    root.style.setProperty("--board-size", l.boardW + "px");
    root.style.setProperty("--panel-top", l.panelTop + "px");
    if (l.menuPanelH) root.style.setProperty("--menu-panel-h", l.menuPanelH + "px");
    root.style.setProperty("--tray-top", l.trayY + "px");
    root.style.setProperty("--hud-height", l.hudH + "px");
  }

  function menuDemoRect(layout) {
    var demoSize = Math.min(layout.boardW * 0.84, layout.boardH * 0.84);
    var cs = demoSize / 6;
    return {
      cs: cs,
      gx: layout.boardX + (layout.boardW - demoSize) / 2,
      gy: layout.boardY + (layout.boardH - demoSize) / 2,
      gw: demoSize
    };
  }

  return { compute: compute, menuDemoRect: menuDemoRect };
})();
