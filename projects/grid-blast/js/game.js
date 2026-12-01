const Game = (function () {
  const HS_KEY = "gb_highscore";

  let canvas, ctx, bgCanvas, bgCtx;
  let w = 0, h = 0, dpr = 1;
  let running = false;
  let paused = false;
  let viewMode = "menu"; // menu | play | frozen
  let time = 0;

  let grid, blocks, score, highScore;
  let layout = {};
  let drag = null;
  let clearFlash = 0;
  let clearLines = [];
  let comboText = null;
  let gameOverTimer = 0;
  let pendingGameOver = false;
  let comboStreak = 0;
  let rotAnim = [];
  let starCells = [];
  let bombCells = [];
  let aimX = 0, aimY = 0, aimTX = 0, aimTY = 0;
  let checkpoint = null;
  let continuesLeft = 2;
  let bonusClaimed = false;
  let trayRefreshUsed = false;
  let frozenScore = 0;
  let displayScore = 0;
  let frameDt = 16;
  let starTwinkleT = 0;
  let bgFlip = false;

  function cloneGrid(src) {
    return src.map(function (row) {
      return row.map(function (cell) { return cell ? { color: cell.color } : null; });
    });
  }

  function cloneBlocks(src) {
    return src.map(function (b) {
      return {
        cells: b.cells.map(function (r) { return r.slice(); }),
        color: b.color,
        used: b.used,
        rotFlash: b.rotFlash || 0
      };
    });
  }

  function captureCheckpoint() {
    checkpoint = {
      grid: cloneGrid(grid),
      blocks: cloneBlocks(blocks),
      score: score,
      comboStreak: comboStreak,
      starCells: starCells.map(function (s) { return { r: s.r, c: s.c }; }),
      bombCells: bombCells.map(function (b) { return { r: b.r, c: b.c }; })
    };
  }

  function openRescueHoles(g, count) {
    var filled = [];
    for (var r = 0; r < GRID_SIZE; r++) {
      for (var c = 0; c < GRID_SIZE; c++) {
        if (g[r][c]) filled.push({ r: r, c: c });
      }
    }
    for (var i = filled.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = filled[i]; filled[i] = filled[j]; filled[j] = t;
    }
    var n = Math.min(count, filled.length);
    for (var k = 0; k < n; k++) g[filled[k].r][filled[k].c] = null;
  }

  function loadHighScore() {
    try { return parseInt(localStorage.getItem(HS_KEY), 10) || 0; } catch (e) { return 0; }
  }

  function saveHighScore(v) {
    try { localStorage.setItem(HS_KEY, String(v)); } catch (e) {}
  }

  function computeLayout() {
    layout = Layout.compute(w, h, (viewMode === "play" || viewMode === "frozen") ? "play" : "menu");
  }

  function blockSlotOrigin(index) {
    const { slotW, trayY, trayCell } = layout;
    const block = blocks[index];
    if (!block) return { x: 0, y: 0 };
    const { rows, cols } = shapeSize(block.cells);
    const bw = cols * trayCell;
    const bh = rows * trayCell;
    return {
      x: index * slotW + (slotW - bw) / 2,
      y: trayY + (layout.trayH - bh) / 2
    };
  }

  function resetGame() {
    grid = emptyGrid();
    blocks = createBlockSet();
    score = 0;
    highScore = loadHighScore();
    drag = null;
    clearFlash = 0;
    clearLines = [];
    comboText = null;
    gameOverTimer = 0;
    comboStreak = 0;
    rotAnim = [];
    pendingGameOver = false;
    starCells = spawnStarCells(grid, 2);
    bombCells = spawnStarCells(grid, 1, starCells);
    checkpoint = null;
    continuesLeft = 2;
    bonusClaimed = false;
    trayRefreshUsed = false;
    frozenScore = 0;
    displayScore = 0;
    starTwinkleT = 0;
    FX.clear();
    updateHUD();
  }

  function easeScoreHUD(dt) {
    if (displayScore === score) return;
    var el = document.getElementById("hud-score");
    var diff = score - displayScore;
    var step = Math.max(1, Math.ceil(Math.abs(diff) * Math.min(1, dt * 0.011)));
    displayScore += diff > 0 ? Math.min(diff, step) : Math.max(diff, -step);
    if (el) el.textContent = displayScore;
  }

  function updateHUD() {
    const el = document.getElementById("hud-score");
    const best = document.getElementById("hud-best");
    const combo = document.getElementById("hud-combo");
    if (el) {
      if (score > displayScore) {
        el.classList.remove("bump");
        void el.offsetWidth;
        el.classList.add("bump");
      } else {
        displayScore = score;
        el.textContent = score;
      }
    }
    if (best) best.textContent = highScore;
    if (combo) {
      var label = streakLabel(comboStreak);
      combo.textContent = label;
      combo.classList.toggle("hidden", !label);
    }
  }

  function rotateBlock(index) {
    var block = blocks[index];
    if (!block || block.used) return;
    block.cells = rotateShapeCW(block.cells);
    block.rotFlash = 14;
    GameAudio.rotate();
    if (drag && drag.index === index) {
      var sz = shapeSize(block.cells);
      drag.grabX = Math.min(drag.grabX, sz.cols - 0.01);
      drag.grabY = Math.min(drag.grabY, sz.rows - 0.01);
      updateDrag(drag.x, drag.y);
    }
    checkGameOver();
  }

  function checkGameOver() {
    if (pendingGameOver || gameOverTimer > 0) return;
    if (!hasAnyMove(grid, blocks)) {
      if (!checkpoint) captureCheckpoint();
      gameOverTimer = 900;
      comboText = { text: "No moves left!", ttl: 900, life: 900, big: true };
    }
  }

  function canRewardContinue() {
    return !!checkpoint && continuesLeft > 0;
  }

  function canRewardBonus() {
    return !bonusClaimed;
  }

  function canRewardTrayRefresh() {
    return running && !trayRefreshUsed;
  }

  function applyBonusReward() {
    if (bonusClaimed) return false;
    bonusClaimed = true;
    score += 400;
    frozenScore = score;
    if (checkpoint) checkpoint.score = score;
    if (score > highScore) {
      highScore = score;
      saveHighScore(highScore);
    }
    updateHUD();
    return true;
  }

  function continueAfterReward() {
    if (!canRewardContinue()) return false;
    grid = cloneGrid(checkpoint.grid);
    score = checkpoint.score;
    comboStreak = checkpoint.comboStreak;
    starCells = checkpoint.starCells.map(function (s) { return { r: s.r, c: s.c }; });
    bombCells = (checkpoint.bombCells || []).map(function (b) { return { r: b.r, c: b.c }; });
    blocks = createBlockSet();
    openRescueHoles(grid, 6);
    continuesLeft--;
    gameOverTimer = 0;
    pendingGameOver = false;
    drag = null;
    clearFlash = 0;
    clearLines = [];
    running = true;
    paused = false;
    viewMode = "play";
    comboText = { text: "Second chance!", ttl: 900, life: 900, big: true };
    updateHUD();
    computeLayout();
    if (!hasAnyMove(grid, blocks)) openRescueHoles(grid, 4);
    return true;
  }

  function refreshTrayAfterReward() {
    if (!canRewardTrayRefresh()) return false;
    blocks = createBlockSet();
    trayRefreshUsed = true;
    comboText = { text: "Fresh pieces!", ttl: 700, life: 700 };
    checkGameOver();
    return true;
  }

  function getFrozenScore() { return frozenScore || score; }

  function markSpawn(shape, row, col) {
    for (var r = 0; r < shape.length; r++) {
      for (var c = 0; c < shape[r].length; c++) {
        if (shape[r][c] && grid[row + r][col + c]) grid[row + r][col + c].born = time;
      }
    }
  }

  function cellCenter(r, c) {
    return {
      x: layout.boardX + c * layout.cellSize + layout.cellSize / 2,
      y: layout.boardY + r * layout.cellSize + layout.cellSize / 2
    };
  }

  function spawnPlacementFX(shape, row, col, color, pts) {
    var cs = layout.cellSize;
    var minC = 99, maxC = -1, maxR = -1, minR = 99;
    for (var r = 0; r < shape.length; r++) {
      for (var c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
        if (r > maxR) maxR = r;
        if (r < minR) minR = r;
        var p = cellCenter(row + r, col + c);
        FX.impact(p.x, p.y + cs * 0.32, cs);
      }
    }
    FX.addShake(1.2);
    var top = cellCenter(row + minR, col + (minC + maxC) / 2);
    FX.scorePop(top.x, top.y - cs * 0.8, "+" + pts, color.light, Math.max(13, cs * 0.34));
  }

  function spawnClearFX(rows, cols, lines) {
    var cs = layout.cellSize;
    var floorY = layout.boardY + layout.boardH + cs * 0.35;
    var done = {};
    function burstAt(r, c) {
      var key = r + "_" + c;
      if (done[key] || !grid[r][c]) return;
      done[key] = true;
      var p = cellCenter(r, c);
      FX.burstTile(p.x, p.y, cs, grid[r][c].color, floorY);
    }
    rows.forEach(function (r) { for (var c = 0; c < GRID_SIZE; c++) burstAt(r, c); });
    cols.forEach(function (c) { for (var r = 0; r < GRID_SIZE; r++) burstAt(r, c); });
    for (var si = 0; si < starCells.length; si++) {
      var s = starCells[si];
      if (rows.indexOf(s.r) >= 0 || cols.indexOf(s.c) >= 0) {
        var sp = cellCenter(s.r, s.c);
        FX.sparkle(sp.x, sp.y, cs * 0.6);
        FX.ring(sp.x, sp.y, cs * 0.25, "#ffe08a");
        FX.scorePop(sp.x, sp.y - cs * 0.6, "★+" + STAR_BONUS, "#ffe08a", Math.max(13, cs * 0.32));
      }
    }
    FX.addShake(2 + lines * 2.5);
    if (lines >= 2) {
      var bc = {
        x: layout.boardX + layout.boardW / 2,
        y: layout.boardY + layout.boardH / 2
      };
      FX.ring(bc.x, bc.y, cs, "#fff1c9");
      FX.ring(bc.x, bc.y, cs * 0.4, "#ff9fd0");
    }
  }

  var BOMB_CELL_PTS = 20;

  /** Bombs caught in a cleared line blast a 3×3 area; returns bonus points */
  function detonateBombs(rows, cols) {
    var cs = layout.cellSize;
    var floorY = layout.boardY + layout.boardH + cs * 0.35;
    var pts = 0;
    for (var bi = 0; bi < bombCells.length; bi++) {
      var b = bombCells[bi];
      if (rows.indexOf(b.r) < 0 && cols.indexOf(b.c) < 0) continue;
      var bp = cellCenter(b.r, b.c);
      FX.ring(bp.x, bp.y, cs * 0.3, "#ff8f6a");
      FX.ring(bp.x, bp.y, cs * 0.7, "#ffd166");
      FX.sparkle(bp.x, bp.y, cs * 0.9, "#ffb46a");
      for (var dr = -1; dr <= 1; dr++) {
        for (var dc = -1; dc <= 1; dc++) {
          var rr = b.r + dr, cc = b.c + dc;
          if (rr < 0 || rr >= GRID_SIZE || cc < 0 || cc >= GRID_SIZE) continue;
          if (!grid[rr][cc]) continue;
          var p = cellCenter(rr, cc);
          FX.burstTile(p.x, p.y, cs, grid[rr][cc].color, floorY);
          grid[rr][cc] = null;
          pts += BOMB_CELL_PTS;
        }
      }
      FX.addShake(8);
    }
    return pts;
  }

  function hitTestBlock(px, py) {
    const { slotW, trayY, trayH } = layout;
    for (let i = 0; i < blocks.length; i++) {
      if (blocks[i].used) continue;
      const slotX = i * slotW;
      if (px < slotX || px > slotX + slotW || py < trayY - 8 || py > trayY + trayH) continue;
      const o = blockSlotOrigin(i);
      const { rows, cols } = shapeSize(blocks[i].cells);
      const bw = cols * layout.trayCell;
      const bh = rows * layout.trayCell;
      const pad = layout.trayCell * 0.5;
      if (px >= o.x - pad && px <= o.x + bw + pad && py >= o.y - pad && py <= o.y + bh + pad) {
        return {
          index: i,
          grabX: (px - o.x) / layout.trayCell,
          grabY: (py - o.y) / layout.trayCell
        };
      }
    }
    return null;
  }

  function hitTestTraySlot(px, py) {
    const { slotW, trayY, trayH } = layout;
    if (py < trayY - 6 || py > trayY + trayH + 6) return -1;
    var idx = Math.floor(px / slotW);
    if (idx < 0 || idx > 2) return -1;
    return idx;
  }

  function onPointerDown(px, py) {
    if (!running || viewMode !== "play" || paused || pendingGameOver || gameOverTimer > 0 || GDWrapper.isAdShowing()) return;
    const hit = hitTestBlock(px, py);
    if (!hit) return;
    drag = {
      index: hit.index,
      grabX: hit.grabX,
      grabY: hit.grabY,
      x: px, y: py,
      rx: px, ry: py, tilt: 0,
      startX: px, startY: py,
      startTime: Date.now(),
      moved: false,
      ghostR: -1, ghostC: -1, valid: false
    };
  }

  function updateDragSpring(dt) {
    if (!drag) return;
    var f = 1 - Math.pow(0.001, dt / 320);
    var nx = drag.rx + (drag.x - drag.rx) * f;
    var ny = drag.ry + (drag.y - drag.ry) * f;
    var vx = (nx - drag.rx) / Math.max(1, dt);
    drag.rx = nx;
    drag.ry = ny;
    var target = Math.max(-0.16, Math.min(0.16, vx * 0.22));
    drag.tilt += (target - drag.tilt) * Math.min(1, dt * 0.012);
  }

  function updateDrag(px, py) {
    if (!drag) return;
    drag.x = px;
    drag.y = py;
    const shape = blocks[drag.index].cells;
    const { boardX, boardY, cellSize } = layout;
    const lift = Math.min(90, cellSize * 1.8);
    const topLeftX = px - drag.grabX * cellSize;
    const topLeftY = py - drag.grabY * cellSize - lift;
    const col = Math.round((topLeftX - boardX) / cellSize);
    const row = Math.round((topLeftY - boardY) / cellSize);
    drag.ghostR = row;
    drag.ghostC = col;
    drag.previewX = boardX + col * cellSize;
    drag.previewY = boardY + row * cellSize;
    drag.valid = canPlace(grid, shape, row, col);
    drag.lift = lift;
  }

  function onPointerMove(px, py) {
    aimTX = Math.max(-1, Math.min(1, (px / Math.max(1, w)) * 2 - 1));
    aimTY = Math.max(-1, Math.min(1, (py / Math.max(1, h)) * 2 - 1));
    if (!drag) return;
    if (Math.hypot(px - drag.startX, py - drag.startY) > 12) drag.moved = true;
    updateDrag(px, py);
  }

  function onPointerUp() {
    if (!drag) return;
    if (!drag.moved && Date.now() - drag.startTime < 450) {
      rotateBlock(drag.index);
      drag = null;
      return;
    }
    const block = blocks[drag.index];
    if (drag.valid) {
      const placed = placeBlock(grid, block.cells, block.color, drag.ghostR, drag.ghostC);
      block.used = true;
      var placePts = scorePlacement(placed, 0, comboStreak);
      score += placePts;
      markSpawn(block.cells, drag.ghostR, drag.ghostC);
      spawnPlacementFX(block.cells, drag.ghostR, drag.ghostC, block.color, placePts);

      const found = findClears(grid);
      const lines = found.rows.length + found.cols.length;
      if (lines > 0) {
        comboStreak++;
        var starHits = starsInClear(starCells, found.rows, found.cols);
        const linePts = scorePlacement(0, lines, comboStreak);
        clearLines = { rows: found.rows.slice(), cols: found.cols.slice(), ttl: 400 };
        spawnClearFX(found.rows, found.cols, lines);
        applyClears(grid, found.rows, found.cols);
        score += linePts;
        if (starHits > 0) {
          score += starHits * STAR_BONUS;
          GameAudio.gem();
        }
        var bombPts = detonateBombs(found.rows, found.cols);
        score += bombPts;
        starCells = spawnStarCells(grid, 2);
        bombCells = spawnStarCells(grid, 1, starCells);
        clearFlash = 1;
        var streakTxt = streakLabel(comboStreak);
        var gemTxt = starHits > 0 ? " ★+" + (starHits * STAR_BONUS) : "";
        var boomTxt = bombPts > 0 ? " 💥+" + bombPts : "";
        comboText = lines > 1
          ? { text: lines + " lines! +" + linePts + gemTxt + boomTxt + (streakTxt ? " " + streakTxt : ""), ttl: 900, life: 900 }
          : { text: "Clear! +" + linePts + gemTxt + boomTxt + (streakTxt ? " " + streakTxt : ""), ttl: 700, life: 700 };
        if (bombPts > 0) GameAudio.boom();
        GameAudio.clear(lines, comboStreak);
      } else {
        comboStreak = 0;
      }

      GameAudio.place();
      if (blocks.every(function (b) { return b.used; })) blocks = createBlockSet();
      updateHUD();
      checkGameOver();
    } else if (drag.moved) {
      var dropSlot = hitTestTraySlot(drag.x, drag.y);
      if (dropSlot >= 0 && dropSlot !== drag.index && swapBlocks(blocks, drag.index, dropSlot)) {
        GameAudio.swap();
      }
    }
    drag = null;
  }

  function drawBoard() {
    const { boardX, boardY, cellSize, boardW, boardH } = layout;
    const cx = boardX + boardW / 2;
    const cy = boardY + boardH / 2;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.transform(1, 0.035 + aimY * 0.008, -0.04 - aimX * 0.014, 0.94, aimX * 5, aimY * 4);
    ctx.translate(-cx, -cy);

    Render.drawSpotlight(ctx, cx, boardY + boardH * 0.35, boardW * 0.65, time);
    Render.drawBoardFrame(ctx, boardX - 14, boardY - 14, boardW + 28, boardH + 28, clearFlash, time);
    if (clearFlash > 0) clearFlash = Math.max(0, clearFlash - frameDt * 0.0032);

    if (clearLines && clearLines.ttl > 0) {
      Render.drawClearHighlight(ctx, boardX, boardY, cellSize, clearLines, time);
      clearLines.ttl -= frameDt;
      if (clearLines.ttl <= 0) clearLines = null;
    }

    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        Render.drawCell(ctx, boardX + c * cellSize, boardY + r * cellSize, cellSize);
        if (!grid[r][c]) {
          for (var si = 0; si < starCells.length; si++) {
            if (starCells[si].r === r && starCells[si].c === c) {
              Render.drawStarGem(ctx, boardX + c * cellSize, boardY + r * cellSize, cellSize, time);
            }
          }
          for (var bi = 0; bi < bombCells.length; bi++) {
            if (bombCells[bi].r === r && bombCells[bi].c === c) {
              Render.drawBombGem(ctx, boardX + c * cellSize, boardY + r * cellSize, cellSize, time);
            }
          }
        }
        if (grid[r][c]) {
          var tileOpts = {
            glow: clearFlash > 0 ? 0.75 : 0.15,
            time: time,
            lift: 1.5
          };
          if (grid[r][c].born !== undefined) {
            var age = time - grid[r][c].born;
            if (age < 300) {
              var k = age / 300;
              tileOpts.scale = k < 0.55 ? 0.55 + 0.6 * (k / 0.55) : 1.15 - 0.15 * ((k - 0.55) / 0.45);
              tileOpts.lift = 1.5 + (1 - k) * (1 - k) * cellSize * 0.22;
            } else {
              delete grid[r][c].born;
            }
          }
          Render.drawTile(ctx, boardX + c * cellSize, boardY + r * cellSize, cellSize, grid[r][c].color, tileOpts);
        }
      }
    }

    // glossy-floor reflection of the bottom rows
    var axisY = boardY + boardH + Math.max(10, (boardW + 28) * 0.025) + 6;
    for (let rr = GRID_SIZE - 2; rr < GRID_SIZE; rr++) {
      var refA = rr === GRID_SIZE - 1 ? 0.16 : 0.06;
      for (let rc = 0; rc < GRID_SIZE; rc++) {
        if (grid[rr][rc]) {
          Render.drawTileReflection(ctx, boardX + rc * cellSize, boardY + rr * cellSize, cellSize, grid[rr][rc].color, refA, axisY);
        }
      }
    }

    FX.draw(ctx);

    if (drag && drag.valid) {
      const shape = blocks[drag.index].cells;
      Render.drawShape(ctx, drag.previewX, drag.previewY, cellSize, shape, blocks[drag.index].color, {
        alpha: 0.6, glow: 0.7, time: time, lift: 6
      });
    } else if (drag && drag.ghostR >= -2 && drag.ghostR < GRID_SIZE + 2) {
      const shape = blocks[drag.index].cells;
      Render.drawShape(ctx, drag.previewX, drag.previewY, cellSize, shape, blocks[drag.index].color, {
        alpha: 0.25, glow: 0, time: time, invalid: true
      });
    }
    ctx.restore();
  }

  function drawTray() {
    const { slotW, trayY, trayH, trayCell } = layout;
    for (let i = 0; i < 3; i++) {
      Render.drawTraySlot(ctx, i * slotW, trayY, slotW, trayH);
    }

    for (let i = 0; i < blocks.length; i++) {
      if (blocks[i].used) continue;
      if (drag && drag.index === i) continue;
      const o = blockSlotOrigin(i);
      var flash = blocks[i].rotFlash || 0;
      if (flash > 0) blocks[i].rotFlash = flash - 1;
      Render.drawShape(ctx, o.x, o.y, trayCell, blocks[i].cells, blocks[i].color, {
        glow: flash > 0 ? 0.55 : 0.28, time: time, lift: 1
      });
      Render.drawRotateHint(ctx, i * slotW + slotW / 2, trayY + trayH - 14, flash > 0);
    }

    Render.drawTrayHint(ctx, w * 0.5, trayY + 12);

    if (drag) {
      const block = blocks[drag.index];
      const { cellSize } = layout;
      const lift = drag.lift || 0;
      const rx = drag.rx !== undefined ? drag.rx : drag.x;
      const ry = drag.ry !== undefined ? drag.ry : drag.y;
      ctx.save();
      ctx.translate(rx, ry - lift);
      ctx.rotate(drag.tilt || 0);
      ctx.translate(-drag.grabX * cellSize, -drag.grabY * cellSize);
      Render.drawShape(ctx, 0, 0, cellSize, block.cells, block.color, {
        glow: drag.valid ? 0.65 : 0.25,
        alpha: 0.97,
        time: time
      });
      ctx.restore();
    }
  }

  function drawOverlay() {
    if (comboText && comboText.ttl > 0) {
      Render.drawFloatingText(ctx, w * 0.5, layout.boardY + layout.boardH * 0.42, comboText.text, comboText.ttl, comboText.big, comboText.life);
      comboText.ttl -= frameDt;
      if (comboText.ttl <= 0) comboText = null;
    }
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var off = FX.getOffset();
    ctx.save();
    ctx.translate(off.x, off.y);
    drawBoard();
    drawTray();
    ctx.restore();
    drawOverlay();
  }

  function drawMenu() {
    computeLayout();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    MenuScene.draw(ctx, w, h, time, layout);
  }

  function tick(dt) {
    frameDt = Math.max(1, Math.min(50, dt || 16));
    time += frameDt;
    bgFlip = !bgFlip;
    if (bgFlip) {
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      Render.drawBackground(bgCtx, w, h, time);
    }
    FX.update(frameDt);
    easeScoreHUD(frameDt);

    if (viewMode === "menu") {
      drawMenu();
      return;
    }

    if (viewMode === "frozen") {
      draw();
      return;
    }

    if (paused) {
      draw();
      return;
    }

    if (gameOverTimer > 0) {
      gameOverTimer -= frameDt;
      draw();
      if (gameOverTimer <= 0) pendingGameOver = true;
      return;
    }

    updateDragSpring(frameDt);
    aimX += (aimTX - aimX) * Math.min(1, frameDt * 0.003);
    aimY += (aimTY - aimY) * Math.min(1, frameDt * 0.003);

    starTwinkleT += frameDt;
    if (starTwinkleT > 800 && starCells.length && layout.cellSize) {
      starTwinkleT = 0;
      var tw = starCells[Math.floor(Math.random() * starCells.length)];
      var twp = cellCenter(tw.r, tw.c);
      FX.sparkle(twp.x, twp.y, layout.cellSize * 0.4);
    }

    draw();

    if (pendingGameOver) {
      pendingGameOver = false;
      running = false;
      viewMode = "frozen";
      drag = null;
      draw();
      var wasNewBest = false;
      if (score > highScore) {
        highScore = score;
        saveHighScore(highScore);
        wasNewBest = true;
      }
      frozenScore = score;
      if (onGameOver) onGameOver(frozenScore, wasNewBest);
    }
  }

  function paintBackground() {
    if (!bgCtx) return;
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Render.drawBackground(bgCtx, w, h, time);
  }

  function resize(cw, ch, ratio) {
    w = cw; h = ch; dpr = ratio || 1;
    computeLayout();
    paintBackground();
    if (viewMode === "menu") drawMenu();
    else draw();
  }

  function setViewMode(mode) {
    viewMode = mode;
    if (mode === "menu") running = false;
  }

  function setupCanvases(cvs, bgCvs) {
    canvas = cvs;
    ctx = cvs.getContext("2d");
    bgCanvas = bgCvs;
    bgCtx = bgCvs.getContext("2d");
  }

  function start(cvs, bgCvs, gameOverCb) {
    setupCanvases(cvs, bgCvs);
    onGameOver = gameOverCb;
    resetGame();
    running = true;
    paused = false;
    viewMode = "play";
    computeLayout();
  }

  function stop() {
    running = false;
    paused = false;
    viewMode = "menu";
    drag = null;
  }

  function setPaused(p) { paused = p; }

  function isRunning() { return running; }

  function getScore() { return score; }
  function getHighScore() { return highScore; }

  function bindInput(el) {
    function pos(e) {
      const rect = canvas.getBoundingClientRect();
      const src = e.touches ? e.touches[0] : e;
      return { x: src.clientX - rect.left, y: src.clientY - rect.top };
    }
    el.addEventListener("mousedown", function (e) { if (e.button === 2) return; const p = pos(e); onPointerDown(p.x, p.y); });
    el.addEventListener("contextmenu", function (e) {
      e.preventDefault();
      if (drag) rotateBlock(drag.index);
    });
    el.addEventListener("mousemove", function (e) { const p = pos(e); onPointerMove(p.x, p.y); });
    el.addEventListener("mouseup", function () { onPointerUp(); });
    el.addEventListener("mouseleave", function () { onPointerUp(); });
    el.addEventListener("touchstart", function (e) { e.preventDefault(); const p = pos(e); onPointerDown(p.x, p.y); }, { passive: false });
    el.addEventListener("touchmove", function (e) { e.preventDefault(); const p = pos(e); onPointerMove(p.x, p.y); }, { passive: false });
    el.addEventListener("touchend", function (e) { e.preventDefault(); onPointerUp(); }, { passive: false });
  }

  return {
    setupCanvases, start, stop, tick, resize, resetGame, setPaused, setViewMode,
    isRunning, getScore, getHighScore, bindInput, loadHighScore,
    canRewardContinue, canRewardBonus, canRewardTrayRefresh,
    continueAfterReward, applyBonusReward, refreshTrayAfterReward, getFrozenScore
  };
})();
