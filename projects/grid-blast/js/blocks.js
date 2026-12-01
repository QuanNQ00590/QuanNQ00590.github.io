const GRID_SIZE = 8;

const BLOCK_SHAPES = [
  [[1]],
  [[1, 1]],
  [[1], [1]],
  [[1, 1, 1]],
  [[1], [1], [1]],
  [[1, 1, 1, 1]],
  [[1], [1], [1], [1]],
  [[1, 1], [1, 1]],
  [[1, 1, 1], [0, 1, 0]],
  [[1, 1, 0], [0, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
  [[1, 0], [1, 0], [1, 1]],
  [[0, 1], [0, 1], [1, 1]],
  [[1, 1, 1], [1, 0, 0]],
  [[1, 1, 1], [0, 0, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
  [[0, 1, 0], [1, 1, 1], [0, 1, 0]],
  [[1, 0], [1, 1], [1, 0]],
  [[0, 1], [1, 1], [0, 1]]
];

const BLOCK_COLORS = [
  { fill: "#ff5c7a", light: "#ff9db0", dark: "#c62850", glow: "rgba(255,92,122,0.75)" },
  { fill: "#ff9f43", light: "#ffc880", dark: "#e65100", glow: "rgba(255,159,67,0.75)" },
  { fill: "#ffd32a", light: "#ffe566", dark: "#f9a825", glow: "rgba(255,211,42,0.75)" },
  { fill: "#2ed573", light: "#7bed9f", dark: "#1b8a4a", glow: "rgba(46,213,115,0.75)" },
  { fill: "#3498ff", light: "#82baff", dark: "#1565c0", glow: "rgba(52,152,255,0.75)" },
  { fill: "#a55eea", light: "#d4a5ff", dark: "#6a1b9a", glow: "rgba(165,94,234,0.75)" },
  { fill: "#ff6b9d", light: "#ffb3cc", dark: "#c2185b", glow: "rgba(255,107,157,0.75)" },
  { fill: "#18dcff", light: "#8af4ff", dark: "#0097a7", glow: "rgba(24,220,255,0.75)" }
];

function emptyGrid() {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
}

function rotateShapeCW(shape) {
  var rows = shape.length, cols = shape[0].length;
  var out = [];
  for (var c = 0; c < cols; c++) {
    var row = [];
    for (var r = rows - 1; r >= 0; r--) row.push(shape[r][c]);
    out.push(row);
  }
  return trimShape(out);
}

function trimShape(shape) {
  var top = 0, bottom = shape.length - 1;
  var left = 0, right = shape[0].length - 1;
  while (top <= bottom && shape[top].every(function (v) { return !v; })) top++;
  while (bottom >= top && shape[bottom].every(function (v) { return !v; })) bottom--;
  while (left <= right) {
    var empty = true;
    for (var r = top; r <= bottom; r++) if (shape[r][left]) { empty = false; break; }
    if (!empty) break;
    left++;
  }
  while (left <= right) {
    var empty = true;
    for (var r = top; r <= bottom; r++) if (shape[r][right]) { empty = false; break; }
    if (!empty) break;
    right--;
  }
  if (top > bottom || left > right) return [[1]];
  var out = [];
  for (var r = top; r <= bottom; r++) out.push(shape[r].slice(left, right + 1));
  return out;
}

function uniqueRotations(shape) {
  var rots = [], s = shape.map(function (r) { return r.slice(); });
  for (var i = 0; i < 4; i++) {
    var key = JSON.stringify(s);
    if (!rots.some(function (r) { return JSON.stringify(r) === key; })) {
      rots.push(s.map(function (r) { return r.slice(); }));
    }
    s = rotateShapeCW(s);
  }
  return rots;
}

function randomBlock() {
  const shape = BLOCK_SHAPES[Math.floor(Math.random() * BLOCK_SHAPES.length)];
  const color = BLOCK_COLORS[Math.floor(Math.random() * BLOCK_COLORS.length)];
  return { cells: shape.map(r => r.slice()), color, used: false, rotFlash: 0 };
}

function createBlockSet() {
  return [randomBlock(), randomBlock(), randomBlock()];
}

function shapeSize(shape) {
  return { rows: shape.length, cols: shape[0].length };
}

function canPlace(grid, shape, row, col) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const gr = row + r, gc = col + c;
      if (gr < 0 || gr >= GRID_SIZE || gc < 0 || gc >= GRID_SIZE) return false;
      if (grid[gr][gc]) return false;
    }
  }
  return true;
}

function placeBlock(grid, shape, color, row, col) {
  let placed = 0;
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      grid[row + r][col + c] = { color };
      placed++;
    }
  }
  return placed;
}

function findClears(grid) {
  const rows = [], cols = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    if (grid[r].every(cell => cell)) rows.push(r);
  }
  for (let c = 0; c < GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < GRID_SIZE; r++) if (!grid[r][c]) full = false;
    if (full) cols.push(c);
  }
  return { rows, cols };
}

function applyClears(grid, rows, cols) {
  rows.forEach(r => { for (let c = 0; c < GRID_SIZE; c++) grid[r][c] = null; });
  cols.forEach(c => { for (let r = 0; r < GRID_SIZE; r++) grid[r][c] = null; });
}

function hasAnyMove(grid, blocks) {
  for (const block of blocks) {
    if (block.used) continue;
    var rots = uniqueRotations(block.cells);
    for (var ri = 0; ri < rots.length; ri++) {
      var shape = rots[ri];
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (canPlace(grid, shape, r, c)) return true;
        }
      }
    }
  }
  return false;
}

function scorePlacement(cells, linesCleared, streak) {
  streak = streak || 0;
  var mult = linesCleared > 0 ? 1 + Math.max(0, streak - 1) * 0.5 : 1;
  let pts = cells * 10;
  if (linesCleared > 0) pts += Math.floor((linesCleared * 100 + (linesCleared - 1) * 50) * mult);
  return pts;
}

function streakLabel(streak) {
  if (streak < 2) return "";
  return "×" + (1 + (streak - 1) * 0.5).toFixed(1).replace(".0", "") + " STREAK";
}

var STAR_BONUS = 150;

function spawnStarCells(grid, count, exclude) {
  var used = {};
  (exclude || []).forEach(function (s) { used[s.r + "_" + s.c] = true; });
  var empty = [];
  for (var r = 0; r < GRID_SIZE; r++) {
    for (var c = 0; c < GRID_SIZE; c++) {
      if (!grid[r][c] && !used[r + "_" + c]) empty.push({ r: r, c: c });
    }
  }
  for (var i = empty.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = empty[i]; empty[i] = empty[j]; empty[j] = t;
  }
  return empty.slice(0, Math.min(count, empty.length));
}

function starsInClear(stars, rows, cols) {
  var n = 0;
  for (var i = 0; i < stars.length; i++) {
    var s = stars[i];
    if (rows.indexOf(s.r) >= 0 || cols.indexOf(s.c) >= 0) n++;
  }
  return n;
}

function swapBlocks(blocks, a, b) {
  if (a === b || a < 0 || b < 0 || a >= blocks.length || b >= blocks.length) return false;
  if (blocks[a].used || blocks[b].used) return false;
  var tmp = blocks[a];
  blocks[a] = blocks[b];
  blocks[b] = tmp;
  return true;
}
