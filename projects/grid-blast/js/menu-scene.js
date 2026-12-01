/** Animated 3D demo board for the menu screen */
const MenuScene = (function () {
  const SIZE = 6;
  let grid, t, flash, step;

  function emptyMenuGrid() {
    return Array.from({ length: SIZE }, function () {
      return Array(SIZE).fill(null);
    });
  }

  function canPlaceMenu(shape, row, col) {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        var gr = row + r, gc = col + c;
        if (gr < 0 || gr >= SIZE || gc < 0 || gc >= SIZE) return false;
        if (grid[gr][gc]) return false;
      }
    }
    return true;
  }

  function placeMenu(shape, color, row, col) {
    for (var r = 0; r < shape.length; r++) {
      for (var c = 0; c < shape[r].length; c++) {
        if (shape[r][c]) grid[row + r][col + c] = { color: color };
      }
    }
  }

  function findClearsMenu() {
    var rows = [], cols = [];
    for (var r = 0; r < SIZE; r++) {
      if (grid[r].every(function (c) { return c; })) rows.push(r);
    }
    for (var c = 0; c < SIZE; c++) {
      var full = true;
      for (var r = 0; r < SIZE; r++) if (!grid[r][c]) full = false;
      if (full) cols.push(c);
    }
    return { rows: rows, cols: cols };
  }

  function applyClearsMenu(rows, cols) {
    rows.forEach(function (r) { for (var c = 0; c < SIZE; c++) grid[r][c] = null; });
    cols.forEach(function (c) { for (var r = 0; r < SIZE; r++) grid[r][c] = null; });
  }

  function reset() {
    grid = emptyMenuGrid();
    t = 0;
    flash = 0;
    step = 0;
  }

  function tick() {
    t++;
    if (flash > 0) flash--;
    if (t % 70 !== 0) return;
    var demos = [
      { shape: [[1, 1], [1, 1]], row: 2, col: 2 },
      { shape: [[1, 1, 1]], row: 3, col: 1 },
      { shape: [[1, 1, 0], [0, 1, 1]], row: 1, col: 1 },
      { shape: [[0, 1, 0], [1, 1, 1]], row: 3, col: 2 }
    ];
    var d = demos[step % demos.length];
    var color = BLOCK_COLORS[step % BLOCK_COLORS.length];
    if (canPlaceMenu(d.shape, d.row, d.col)) {
      placeMenu(d.shape, color, d.row, d.col);
      var found = findClearsMenu();
      if (found.rows.length + found.cols.length > 0) {
        applyClearsMenu(found.rows, found.cols);
        flash = 22;
      }
    } else {
      grid = emptyMenuGrid();
    }
    step++;
  }

  function draw(ctx, w, h, time, layout) {
    tick();
    layout = layout || Layout.compute(w, h, "menu");
    var demo = Layout.menuDemoRect(layout);
    var gx = demo.gx, gy = demo.gy, cs = demo.cs, gw = demo.gw;
    var bob = Math.sin(time * 0.002) * 4;
    var cx = gx + gw / 2;
    var cy = gy + gw / 2 + bob;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.transform(1, 0.04, -0.07, 0.9, 0, 0);
    ctx.translate(-cx, -cy);

    Render.drawBoardFrame(ctx, layout.boardX - 12, layout.boardY - 12, layout.boardW + 24, layout.boardH + 24, flash / 22, time);
    for (var r = 0; r < SIZE; r++) {
      for (var c = 0; c < SIZE; c++) {
        Render.drawCell(ctx, gx + c * cs, gy + r * cs + bob * 0.15, cs);
        if (grid[r][c]) {
          Render.drawTile(ctx, gx + c * cs, gy + r * cs + bob * 0.15, cs, grid[r][c].color, {
            glow: flash > 0 ? 0.95 : 0.3,
            time: time,
            lift: 2.5
          });
        }
      }
    }
    ctx.restore();

    Render.drawSpotlight(ctx, w * 0.5, layout.boardY + layout.boardH * 0.45, layout.boardW * 0.9, time);
  }

  reset();
  return { draw, reset };
})();
