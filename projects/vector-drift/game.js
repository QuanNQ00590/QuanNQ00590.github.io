// ============================================================
// Arrow Slide - Puzzle Game
// ============================================================

const sdk = new UniversalSDK();
sdk.loadingStart();

// ---- Audio (Procedural WebAudio Synth) ----
let _actx = null;
function _beep(freq, dur, type, vol) {
    if (!soundOn) return;
    try {
        if (!_actx) _actx = new (window.AudioContext || window.webkitAudioContext)();
        if (_actx.state === 'suspended') _actx.resume();
        const o = _actx.createOscillator(), g = _actx.createGain();
        o.type = type || 'sine'; o.frequency.value = freq;
        g.gain.setValueAtTime(vol || 0.08, _actx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, _actx.currentTime + dur);
        o.connect(g); g.connect(_actx.destination);
        o.start(); o.stop(_actx.currentTime + dur);
    } catch (e) {}
}
const levelUpSound = { play: () => { _beep(523, 0.1, 'triangle', 0.1); setTimeout(() => _beep(659, 0.12, 'triangle', 0.1), 80); setTimeout(() => _beep(784, 0.2, 'triangle', 0.12), 160); } };
const whooshSound = { play: () => _beep(420, 0.12, 'sine', 0.07) };
const whooshHitSound = { play: () => _beep(180, 0.15, 'sawtooth', 0.08) };
const failSound = { play: () => { _beep(220, 0.14, 'sawtooth', 0.09); setTimeout(() => _beep(150, 0.22, 'sawtooth', 0.09), 120); } };
const clickSound = { play: () => _beep(680, 0.05, 'sine', 0.06) };
const musicSound = { loop: true, play: () => {}, pause: () => {} };
let soundOn = true;
function playSound(s) { if (!soundOn) return; try { if (s && s.play) s.play(); } catch (e) {} }
function startMusic() {}
function stopMusic() {}
function toggleSound() {
    soundOn = !soundOn;
    document.getElementById('sound-on-icon').style.display  = soundOn ? '' : 'none';
    document.getElementById('sound-off-icon').style.display = soundOn ? 'none' : '';
    try { sdk.data.setItem('arrowSlideSound', soundOn ? '1' : '0'); } catch (e) {}
}
window.toggleSound = toggleSound;

// Ad wrappers — pause music while the ad is shown, resume on close
function interstitialWithMusic(cb) {
    stopMusic();
    sdk.requestInterstitial((r) => { startMusic(); if (cb) cb(r); });
}
function rewardedWithMusic(cb) {
    stopMusic();
    sdk.requestRewarded((r) => { startMusic(); if (cb) cb(r); });
}

// ---- Constants ----
const ARROW_COLORS_BY_THEME = {
    color: [
        '#38bdf8', '#2dd4bf', '#fb7185', '#a78bfa',
        '#fbbf24', '#f472b6', '#22d3ee', '#fb923c',
        '#818cf8', '#34d399', '#e879f9', '#facc15'
    ],
    black: ['#e2e8f0']
};
let currentTheme = 'color';
let ARROW_COLORS = ARROW_COLORS_BY_THEME[currentTheme];

function setTheme(theme) {
    if (!ARROW_COLORS_BY_THEME[theme]) return;
    currentTheme = theme;
    ARROW_COLORS = ARROW_COLORS_BY_THEME[theme];
    try { sdk.data.setItem('arrowSlideTheme', theme); } catch(e) {}
    // Recolor existing arrows live so the start screen / current level updates
    let colorIdx = 0;
    for (const a of arrows) {
        a.color = ARROW_COLORS[colorIdx % ARROW_COLORS.length];
        colorIdx++;
    }
}

const DIR = {
    UP:    { dx: 0, dy: -1, name: 'up' },
    DOWN:  { dx: 0, dy: 1,  name: 'down' },
    LEFT:  { dx: -1, dy: 0, name: 'left' },
    RIGHT: { dx: 1, dy: 0,  name: 'right' }
};
const DIRS = [DIR.UP, DIR.DOWN, DIR.LEFT, DIR.RIGHT];

// ---- State ----
let canvas, ctx;
let currentLevel = 1;
let lives = 3;
let arrows = [];
let grid = [];
let gridCols = 6;
let gridRows = 8;
let cellSize = 50;
let gridOffsetX = 0;
let gridOffsetY = 0;
let selectedArrow = null;
let animatingArrows = [];
let impactParticles = [];
let clickWaves = [];
let hintsRemaining = 3;
let erasersRemaining = 2;
let eraserMode = false;

function loadPowerups() {
    try {
        const h = sdk.data.getItem('arrowSlideHints');
        const e = sdk.data.getItem('arrowSlideErasers');
        const s = sdk.data.getItem('arrowSlideSound');
        if (h !== null && h !== undefined) hintsRemaining = parseInt(h) || 0;
        if (e !== null && e !== undefined) erasersRemaining = parseInt(e) || 0;
        if (s === '0') {
            soundOn = false;
            const onIcon = document.getElementById('sound-on-icon');
            const offIcon = document.getElementById('sound-off-icon');
            if (onIcon) onIcon.style.display = 'none';
            if (offIcon) offIcon.style.display = '';
        }
    } catch(err) {}
}

function savePowerups() {
    try {
        sdk.data.setItem('arrowSlideHints', String(hintsRemaining));
        sdk.data.setItem('arrowSlideErasers', String(erasersRemaining));
    } catch(err) {}
}
let gameState = 'start'; // start, playing, complete, gameover
let entranceProgress = 0;
let entranceStartTime = 0;
let solveOrder = [];

// ---- Seeded RNG ----
function createRNG(seed) {
    let s = seed;
    return function() {
        s = (s * 1664525 + 1013904223) & 0xFFFFFFFF;
        return (s >>> 0) / 0xFFFFFFFF;
    };
}

// ---- Init ----
window.addEventListener('load', async () => {
    canvas = document.getElementById('game-canvas');
    ctx = canvas.getContext('2d');

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    canvas.addEventListener('click', onCanvasClick);
    canvas.addEventListener('touchstart', onCanvasTouchStart, { passive: false });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopMusic(); else startMusic();
    });

    // Theme picker hookup
    document.querySelectorAll('.theme-option').forEach(el => {
        el.addEventListener('click', () => {
            playSound(clickSound);
            document.querySelectorAll('.theme-option').forEach(o => o.classList.remove('selected'));
            el.classList.add('selected');
            setTheme(el.dataset.theme);
        });
    });

    renderHearts();
    showStartScreen();
    requestAnimationFrame(gameLoop);

    sdk.ready().then(() => {
        sdk.loadingStop();
        sdk.requestBanner({ position: 'bottom' });
        // Restore saved theme if any
        try {
            const saved = sdk.data.getItem('arrowSlideTheme');
            if (saved && ARROW_COLORS_BY_THEME[saved]) {
                setTheme(saved);
                document.querySelectorAll('.theme-option').forEach(o => {
                    o.classList.toggle('selected', o.dataset.theme === saved);
                });
            }
        } catch(e) {}
        // Load persistent powerup counts
        loadPowerups();
        updateHintUI();
        updateEraserUI();
        // Restore saved level
        try {
            const savedLevel = sdk.data.getItem('arrows_level');
            const lvl = parseInt(savedLevel);
            if (lvl && lvl > 0) currentLevel = lvl;
        } catch(e) {}
    });
});

function resizeCanvas() {
    const container = document.getElementById('game-container');
    const topBar = document.getElementById('top-bar');
    const maxW = container.clientWidth;
    const availH = container.clientHeight - topBar.offsetHeight - 20;

    canvas.width = maxW * window.devicePixelRatio;
    canvas.height = availH * window.devicePixelRatio;
    canvas.style.width = maxW + 'px';
    canvas.style.height = availH + 'px';
    ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);

    recalcGrid();
}

function recalcGrid() {
    const w = canvas.width / window.devicePixelRatio;
    const h = canvas.height / window.devicePixelRatio;
    const pad = 20;
    cellSize = Math.floor(Math.min((w - pad * 2) / gridCols, (h - pad * 2) / gridRows));
    gridOffsetX = Math.floor((w - gridCols * cellSize) / 2);
    gridOffsetY = Math.floor((h - gridRows * cellSize) / 2);
}

// ---- Hearts UI ----
function renderHearts(breakingIndex = -1) {
    const container = document.getElementById('lives-container');
    container.innerHTML = '';
    for (let i = 0; i < 3; i++) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.classList.add('heart');
        if (i === breakingIndex) {
            svg.classList.add('breaking');
        } else if (i >= lives) {
            svg.classList.add('lost');
        }
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z');
        path.setAttribute('fill', '#ff4757');
        svg.appendChild(path);
        container.appendChild(svg);
    }
}

function triggerScreenShake() {
    const container = document.getElementById('game-container');
    if (!container) return;
    container.classList.remove('shake');
    // Force reflow so the animation restarts
    void container.offsetWidth;
    container.classList.add('shake');
    setTimeout(() => container.classList.remove('shake'), 550);
}

// ---- Screens ----
function showStartScreen() {
    if (gameState === 'playing') sdk.gameplayStop();
    gameState = 'start';
    document.getElementById('start-screen').classList.remove('hidden');
    document.getElementById('level-complete-screen').classList.add('hidden');
    document.getElementById('game-over-screen').classList.add('hidden');
    sdk.requestBanner({ position: 'bottom' });
}

function goHome() {
    playSound(clickSound);
    showStartScreen();
}
window.goHome = goHome;

function startGame() {
    playSound(clickSound);
    startMusic();
    document.getElementById('start-screen').classList.add('hidden');
    sdk.removeBanner('bottom');
    loadLevel(currentLevel);
}

function loadLevel(lvl) {
    currentLevel = lvl;
    lives = 3;
    renderHearts();
    document.getElementById('level-text').textContent = 'Level ' + lvl;
    document.getElementById('level-complete-screen').classList.add('hidden');
    document.getElementById('game-over-screen').classList.add('hidden');

    generateLevel(lvl);
    gameState = 'playing';
    entranceStartTime = performance.now();
    entranceProgress = 0;
    selectedArrow = null;
    animatingArrows = [];
    shakingArrow = null;
    eraserMode = false;
    dotFadeStart = 0;
    updateHintUI();
    updateEraserUI();
    clearHintExitLine();

    sdk.removeBanner('bottom');
    sdk.gameplayStart();
}

let dotFadeStart = 0;
function showLevelComplete() {
    gameState = 'complete';
    sdk.gameplayStop();
    sdk.data.setItem('arrows_level', String(currentLevel + 1));
    spawnConfetti();
    playSound(levelUpSound);
    dotFadeStart = performance.now();
    setTimeout(() => {
        document.getElementById('level-complete-screen').classList.remove('hidden');
        sdk.requestBanner({ position: 'bottom' });
    }, 600);
}

function nextLevel() {
    playSound(clickSound);
    document.getElementById('level-complete-screen').classList.add('hidden');
    sdk.removeBanner('bottom');
    interstitialWithMusic(() => loadLevel(currentLevel + 1));
}

function showGameOver() {
    gameState = 'gameover';
    sdk.gameplayStop();
    playSound(failSound);
    document.getElementById('game-over-screen').classList.remove('hidden');
    sdk.requestBanner({ position: 'bottom' });
}

function retryLevel() {
    playSound(clickSound);
    document.getElementById('game-over-screen').classList.add('hidden');
    sdk.removeBanner('bottom');
    loadLevel(currentLevel);
}

function requestRevive() {
    playSound(clickSound);
    rewardedWithMusic((result) => {
        if (result && result.success) {
            lives = 3;
            renderHearts();
            document.getElementById('game-over-screen').classList.add('hidden');
            sdk.removeBanner('bottom');
            gameState = 'playing';
            sdk.gameplayStart();
        }
    });
}

// ---- Level Generation ----
function generateLevel(lvl) {
    for (let attempt = 0; attempt < 20; attempt++) {
        generateLevelOnce(lvl, attempt);
        if (isLevelSolvable()) return;
    }
}

function generateLevelOnce(lvl, attemptSalt) {
    // Determine grid size based on level — small grid for tutorial levels
    if (lvl === 1) {
        gridCols = 2; gridRows = 3;
    } else if (lvl === 2) {
        gridCols = 3; gridRows = 4;
    } else if (lvl === 3) {
        gridCols = 4; gridRows = 5;
    } else if (lvl <= 8) {
        gridCols = 7; gridRows = 8;
    } else if (lvl <= 16) {
        gridCols = 8; gridRows = 9;
    } else {
        gridCols = 9; gridRows = 10;
    }

    // Cap arrow count for early levels (max 2-5 arrows for levels 1-3)
    let maxArrowCount;
    if (lvl === 1) maxArrowCount = 2;
    else if (lvl === 2) maxArrowCount = 3;
    else if (lvl === 3) maxArrowCount = 5;
    else maxArrowCount = Infinity;

    // Long, bendy arrows that fill the grid like a maze
    let maxLen;
    if (lvl === 1) maxLen = 4;
    else if (lvl <= 3) maxLen = 7;
    else if (lvl <= 8) maxLen = 10;
    else if (lvl <= 15) maxLen = 13;
    else maxLen = 16;

    let allowBends;
    if (lvl === 1) allowBends = 0;
    else if (lvl <= 3) allowBends = 2;
    else if (lvl <= 8) allowBends = 4;
    else if (lvl <= 15) allowBends = 5;
    else allowBends = 6;

    // Short legs allowed for tight maze look
    const minLegLen = lvl <= 1 ? 2 : 1;

    recalcGrid();

    const rng = createRNG(lvl * 7919 + 12345 + attemptSalt * 104729);

    grid = [];
    for (let y = 0; y < gridRows; y++) {
        grid[y] = [];
        for (let x = 0; x < gridCols; x++) {
            grid[y][x] = -1;
        }
    }

    arrows = [];
    solveOrder = [];
    let colorIdx = 0;

    const totalCells = gridCols * gridRows;
    const targetFill = Math.floor(totalCells * 0.92);
    let filledCells = 0;
    let consecFails = 0;
    const maxConsecFails = 60;

    // Keep packing arrows until we hit the target fill or run out of room
    const palette = ARROW_COLORS_BY_THEME.color; // always store the rainbow as the "real" color
    while (filledCells < targetFill && consecFails < maxConsecFails && arrows.length < maxArrowCount) {
        const arrow = tryPlaceArrow(rng, arrows.length, maxLen, allowBends, minLegLen);
        if (arrow) {
            arrow.originalColor = palette[colorIdx % palette.length];
            arrow.color = ARROW_COLORS[colorIdx % ARROW_COLORS.length];
            colorIdx++;
            arrows.push(arrow);
            solveOrder.push(arrows.length - 1);
            for (const cell of arrow.cells) {
                grid[cell.y][cell.x] = arrows.length - 1;
            }
            filledCells += arrow.cells.length;
            consecFails = 0;
        } else {
            consecFails++;
        }
    }

    // Fill remaining holes — still try to keep them bendy when allowed
    consecFails = 0;
    while (consecFails < 30 && arrows.length < maxArrowCount) {
        const arrow = tryPlaceArrow(rng, arrows.length, Math.max(4, maxLen - 1), allowBends, minLegLen);
        if (arrow) {
            arrow.originalColor = palette[colorIdx % palette.length];
            arrow.color = ARROW_COLORS[colorIdx % ARROW_COLORS.length];
            colorIdx++;
            arrows.push(arrow);
            solveOrder.push(arrows.length - 1);
            for (const cell of arrow.cells) {
                grid[cell.y][cell.x] = arrows.length - 1;
            }
            consecFails = 0;
        } else {
            consecFails++;
        }
    }
}

function tryPlaceArrow(rng, id, maxLen, allowBends, minLegLen = 2) {
    // Try multiple times to place an arrow
    for (let attempt = 0; attempt < 200; attempt++) {
        const dir = DIRS[Math.floor(rng() * 4)];
        // Bias toward longer arrows so most can bend
        const minBendLen = 2 * minLegLen;
        const startLen = allowBends > 0 ? Math.max(minBendLen, 3) : 2;
        const len = startLen + Math.floor(rng() * (maxLen - startLen + 1));
        // Force at least 1 bend when bending is allowed and arrow is long enough
        let bends = 0;
        if (allowBends > 0 && len >= minBendLen) {
            bends = 1 + Math.floor(rng() * allowBends);
        }

        // Pick starting edge position (where arrowhead would exit)
        let headX, headY;
        if (dir === DIR.RIGHT) { headX = gridCols - 1; headY = Math.floor(rng() * gridRows); }
        else if (dir === DIR.LEFT) { headX = 0; headY = Math.floor(rng() * gridRows); }
        else if (dir === DIR.DOWN) { headX = Math.floor(rng() * gridCols); headY = gridRows - 1; }
        else { headX = Math.floor(rng() * gridCols); headY = 0; }

        // Build path from head backwards (opposite of direction)
        const oppDx = -dir.dx;
        const oppDy = -dir.dy;
        const cells = [{ x: headX, y: headY }];

        let cx = headX;
        let cy = headY;
        let curDx = oppDx;
        let curDy = oppDy;
        let bentsUsed = 0;
        let stepsSinceBend = 0; // cells placed in current straight run
        let valid = true;

        for (let s = 1; s < len; s++) {
            // Bend rules: previous leg already has enough cells, AND
            // there are at least minLegLen cells left to place in the new leg.
            // First leg (head) must always have ≥2 cells regardless of minLegLen.
            const cellsLeft = len - s;
            const isFirstBend = bentsUsed === 0;
            const requiredPrevCells = isFirstBend ? 2 : minLegLen;
            const canBend =
                bends > bentsUsed &&
                stepsSinceBend >= requiredPrevCells - 1 &&
                cellsLeft >= minLegLen;

            if (canBend && rng() < 0.85) {
                let newDirs;
                if (curDx !== 0) {
                    newDirs = [{ dx: 0, dy: 1 }, { dx: 0, dy: -1 }];
                } else {
                    newDirs = [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }];
                }
                const nd = newDirs[Math.floor(rng() * 2)];
                curDx = nd.dx;
                curDy = nd.dy;
                bentsUsed++;
                stepsSinceBend = 0;
            }

            cx += curDx;
            cy += curDy;
            stepsSinceBend++;

            // Reject if this new cell is adjacent to any earlier cell of
            // the SAME arrow (other than the previous one). This prevents
            // U-turns where the body touches itself in parallel.
            for (let k = 0; k < cells.length - 1; k++) {
                const ec = cells[k];
                const dx = Math.abs(ec.x - cx);
                const dy = Math.abs(ec.y - cy);
                if (dx + dy <= 1) {
                    valid = false;
                    break;
                }
            }
            if (!valid) break;

            if (cx < 0 || cx >= gridCols || cy < 0 || cy >= gridRows) {
                valid = false;
                break;
            }
            cells.push({ x: cx, y: cy });
        }

        if (!valid) continue;

        // Now slide the whole shape inward by a random depth
        const maxDepth = getMaxSlideDepth(cells, dir, -1);
        if (maxDepth <= 0) {
            // Can still place at edge
            if (checkCellsFree(cells, -1)) {
                return { cells, dir, id, color: '', animOffset: 0, removing: false };
            }
            continue;
        }

        const depth = 1 + Math.floor(rng() * maxDepth);
        const shifted = cells.map(c => ({
            x: c.x - dir.dx * depth,
            y: c.y - dir.dy * depth
        }));

        // Validate shifted cells
        let shiftValid = true;
        for (const c of shifted) {
            if (c.x < 0 || c.x >= gridCols || c.y < 0 || c.y >= gridRows) {
                shiftValid = false;
                break;
            }
        }
        if (!shiftValid) continue;

        if (checkCellsFree(shifted, -1)) {
            return { cells: shifted, dir, id, color: '', animOffset: 0, removing: false };
        }
    }
    return null;
}

function getMaxSlideDepth(cells, dir, ignoreId) {
    // How far can these cells slide opposite to dir before hitting edge or occupied cell
    const oppDx = -dir.dx;
    const oppDy = -dir.dy;
    let maxD = 999;

    for (const c of cells) {
        let d = 0;
        let tx = c.x + oppDx;
        let ty = c.y + oppDy;
        while (tx >= 0 && tx < gridCols && ty >= 0 && ty < gridRows) {
            if (grid[ty][tx] !== -1 && grid[ty][tx] !== ignoreId) break;
            d++;
            tx += oppDx;
            ty += oppDy;
        }
        maxD = Math.min(maxD, d);
    }
    return maxD;
}

function checkCellsFree(cells, ignoreId) {
    for (const c of cells) {
        if (c.x < 0 || c.x >= gridCols || c.y < 0 || c.y >= gridRows) return false;
        if (grid[c.y][c.x] !== -1 && grid[c.y][c.x] !== ignoreId) return false;
    }
    return true;
}

// ---- Can Move Check ----
// Snake-style: only the cells in front of the head need to be free.
// The body follows the existing snake path, never visiting new cells.
function canArrowSlideOut(arrow) {
    const dir = arrow.dir;
    const idx = arrows.indexOf(arrow);
    const head = arrow.cells[0];

    let x = head.x + dir.dx;
    let y = head.y + dir.dy;
    while (x >= 0 && x < gridCols && y >= 0 && y < gridRows) {
        if (grid[y][x] !== -1 && grid[y][x] !== idx) return false;
        x += dir.dx;
        y += dir.dy;
    }
    return true;
}

// Simulate solving the entire board greedily. Returns true if every arrow
// can be removed, false if any deadlock (mutually-blocked arrows) remains.
function isLevelSolvable() {
    const gridSnapshot = grid.map(row => row.slice());
    const remaining = new Set(arrows.map((_, i) => i));

    while (remaining.size > 0) {
        let removedAny = false;
        for (const i of Array.from(remaining)) {
            const arrow = arrows[i];
            const dir = arrow.dir;
            const head = arrow.cells[0];
            let x = head.x + dir.dx, y = head.y + dir.dy;
            let blocked = false;
            while (x >= 0 && x < gridCols && y >= 0 && y < gridRows) {
                if (grid[y][x] !== -1 && grid[y][x] !== i) { blocked = true; break; }
                x += dir.dx; y += dir.dy;
            }
            if (!blocked) {
                for (const c of arrow.cells) grid[c.y][c.x] = -1;
                remaining.delete(i);
                removedAny = true;
            }
        }
        if (!removedAny) { grid = gridSnapshot; return false; }
    }
    grid = gridSnapshot;
    return true;
}

// ---- Input ----
function onCanvasTouchStart(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    handleClick(touch.clientX - rect.left, touch.clientY - rect.top);
}

function onCanvasClick(e) {
    const rect = canvas.getBoundingClientRect();
    handleClick(e.clientX - rect.left, e.clientY - rect.top);
}

// How far the head can advance in its direction before hitting something (in pixels)
function getSlideDistance(arrow) {
    const dir = arrow.dir;
    const idx = arrows.indexOf(arrow);
    const head = arrow.cells[0];
    let d = 0;
    let x = head.x + dir.dx;
    let y = head.y + dir.dy;
    while (x >= 0 && x < gridCols && y >= 0 && y < gridRows) {
        if (grid[y][x] !== -1 && grid[y][x] !== idx) break;
        d++;
        x += dir.dx;
        y += dir.dy;
    }
    return d * cellSize;
}

// Compute the polyline of the arrow body as it slithers forward by
// `slideDistPx` along its own snake path.
//
// The arrow is treated as ONE continuous shape that follows the cells it
// occupies, NOT a series of independently-moving segment points connected
// by straight lines. The returned points trace the entire body from tail
// to head, including every intermediate bend cell, so the rendered line
// follows the L/Z/U shape exactly even mid-slide.
//
// Returned array: [tailPoint, ...intermediateBendPoints..., headPoint]
// pts[0] is the tail, pts[pts.length - 1] is the head.
function getSnakePoints(arrow, slideDistPx) {
    const cells = arrow.cells;
    const dir = arrow.dir;
    const slideCells = slideDistPx / cellSize;

    // Build the full waypoint path the arrow can travel along.
    // Layout: [back-extension] → tail → ... → head → [forward-extension]
    const backExtend = 2;
    const forwardExtend = Math.max(2, Math.ceil(Math.abs(slideCells)) + cells.length + 2);

    const waypoints = [];

    // Backward extension from the tail (opposite of arrow.dir)
    const tail = cells[cells.length - 1];
    for (let k = backExtend; k >= 1; k--) {
        waypoints.push({ x: tail.x - dir.dx * k, y: tail.y - dir.dy * k });
    }
    // Tail to head (cells in reverse so the path is continuous)
    for (let i = cells.length - 1; i >= 0; i--) {
        waypoints.push({ x: cells[i].x, y: cells[i].y });
    }
    // Forward extension off the head in the launch direction
    let lastX = cells[0].x;
    let lastY = cells[0].y;
    for (let k = 0; k < forwardExtend; k++) {
        lastX += dir.dx;
        lastY += dir.dy;
        waypoints.push({ x: lastX, y: lastY });
    }

    const maxIdx = waypoints.length - 1;
    // Tail and head arc-length positions along the waypoint path
    const tailBaseIdx = backExtend;
    const headBaseIdx = backExtend + cells.length - 1;
    let tailArc = tailBaseIdx + slideCells;
    let headArc = headBaseIdx + slideCells;
    if (tailArc < 0) tailArc = 0;
    if (headArc > maxIdx) headArc = maxIdx;

    // Helper to interpolate a point on the waypoint path at arc-length `t`
    function pointAt(t) {
        const lo = Math.floor(t);
        const frac = t - lo;
        const a = waypoints[lo];
        const b = waypoints[Math.min(lo + 1, maxIdx)];
        return {
            x: gridOffsetX + (a.x + (b.x - a.x) * frac) * cellSize + cellSize / 2,
            y: gridOffsetY + (a.y + (b.y - a.y) * frac) * cellSize + cellSize / 2
        };
    }

    // Build the polyline: start at tail, walk through every integer waypoint
    // strictly between tail and head, end at head. This guarantees every
    // bend cell is visited so the rendered fat line traces the L/Z/U exactly.
    const pts = [];
    pts.push(pointAt(tailArc));

    const firstIntermediate = Math.floor(tailArc) + 1;
    const lastIntermediate = Math.ceil(headArc) - 1;
    for (let k = firstIntermediate; k <= lastIntermediate; k++) {
        pts.push(pointAt(k));
    }

    // Avoid duplicating the head point if it sits exactly on the last intermediate
    const lastPushed = pts[pts.length - 1];
    const headPt = pointAt(headArc);
    if (Math.abs(lastPushed.x - headPt.x) > 0.01 || Math.abs(lastPushed.y - headPt.y) > 0.01) {
        pts.push(headPt);
    }

    return pts;
}

function handleClick(px, py) {
    if (gameState !== 'playing') return;

    // Clear any active hint as soon as the user clicks
    let hadHint = false;
    for (const a of arrows) {
        if (a.hintPulseStart) { a.hintPulseStart = null; hadHint = true; }
    }
    if (hadHint) { clearHintExitLine(); canvas.classList.remove('hint-active'); }

    // Click wave on every tap, regardless of what was hit
    const col = Math.floor((px - gridOffsetX) / cellSize);
    const row = Math.floor((py - gridOffsetY) / cellSize);
    let waveColor = '#4263eb';
    if (col >= 0 && col < gridCols && row >= 0 && row < gridRows) {
        const idx = grid[row][col];
        if (idx !== -1 && arrows[idx]) waveColor = arrows[idx].color || waveColor;
    }
    spawnClickWave(px, py, waveColor);

    if (animatingArrows.length > 0 || arrows.some(a => a.bumpStart)) return;
    if (col < 0 || col >= gridCols || row < 0 || row >= gridRows) return;

    const idx = grid[row][col];
    if (idx === -1) return;

    const arrow = arrows[idx];
    if (!arrow || arrow.removing) return;

    // Clear any active hint as soon as the player makes a move
    for (const a of arrows) a.hintPulseStart = null;
    clearHintExitLine();

    // Eraser mode — consume one charge and remove the tapped arrow
    if (eraserMode && erasersRemaining > 0) {
        erasersRemaining--;
        eraserMode = false;
        savePowerups();
        updateEraserUI();
        eraseArrow(arrow);
        // Check win after erase
        const remaining = arrows.filter(a => !a.removing);
        if (remaining.length === 0) {
            setTimeout(() => showLevelComplete(), 300);
        }
        return;
    }

    if (canArrowSlideOut(arrow)) {
        for (const c of arrow.cells) grid[c.y][c.x] = -1;
        arrow.removing = true;
        arrow.animStart = performance.now();
        arrow.animDuration = 400;
        animatingArrows.push(arrow);
        playSound(whooshSound);
    } else {
        // Bump toward blocker then shake back
        arrow.bumpStart = performance.now();
        arrow.bumpDuration = 650;
        playSound(whooshHitSound);
        // Add ~0.7 of a cell so the arrowhead actually pushes into the
        // blocker on impact, instead of stopping one dot short.
        arrow.bumpDist = getSlideDistance(arrow) + cellSize * 0.7;
        if (arrow.bumpDist < cellSize * 0.7) arrow.bumpDist = cellSize * 0.7;

        // Identify the blocking arrow and flash it red too
        const blockerIdx = findBlockerArrowIndex(arrow);
        if (blockerIdx >= 0) {
            const blocker = arrows[blockerIdx];
            blocker.hitFlashStart = performance.now();
            blocker.hitFlashDuration = 650;
        }

        lives--;
        // The newly-lost heart is at index `lives` (0-based, so a heart 'breaks' there)
        // Delay heart break, screen shake, and particles to match the impact moment
        // (40% of the 650ms bump animation = ~260ms)
        const IMPACT_DELAY = 260;
        setTimeout(() => {
            renderHearts(lives);
            triggerScreenShake();
            // Spawn red particles along BOTH arrows: bumping one (at bumped pos)
            // and the blocker (at its resting position).
            spawnImpactParticlesAlongBody(arrow, arrow.bumpDist);
            if (blockerIdx >= 0) {
                spawnImpactParticlesAlongBody(arrows[blockerIdx], 0);
            }
        }, IMPACT_DELAY);
        if (lives <= 0) setTimeout(showGameOver, 700);
    }
}

// Draw a dashed exit line from the arrow's head all the way to the SCREEN edge.
// Uses an SVG overlay that covers the full viewport so the line isn't clipped by the canvas.
function drawHintExitLine(arrow, time, intensity) {
    const overlay = document.getElementById('hint-overlay');
    if (!overlay) return;

    const W = window.innerWidth;
    const H = window.innerHeight;
    // Make sure the SVG's internal coordinate system matches viewport pixels
    overlay.setAttribute('width', W);
    overlay.setAttribute('height', H);
    overlay.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const dir = arrow.dir;
    const head = arrow.cells[0];

    // Get the canvas's actual on-screen position (accounts for CSS scale, transforms, scroll)
    const canvasRect = canvas.getBoundingClientRect();
    // Canvas internal CSS pixel size vs displayed size — they should match but be safe
    const cssW = canvas.width / window.devicePixelRatio;
    const cssH = canvas.height / window.devicePixelRatio;
    const scaleX = canvasRect.width / cssW;
    const scaleY = canvasRect.height / cssH;

    // Start from the grid edge in the slide direction, aligned with the head's row/column
    const headCenterX = gridOffsetX + (head.x + 0.5) * cellSize;
    const headCenterY = gridOffsetY + (head.y + 0.5) * cellSize;
    let startCanvasX, startCanvasY;
    if (dir.dx > 0) {
        startCanvasX = gridOffsetX + gridCols * cellSize;
        startCanvasY = headCenterY;
    } else if (dir.dx < 0) {
        startCanvasX = gridOffsetX;
        startCanvasY = headCenterY;
    } else if (dir.dy > 0) {
        startCanvasX = headCenterX;
        startCanvasY = gridOffsetY + gridRows * cellSize;
    } else {
        startCanvasX = headCenterX;
        startCanvasY = gridOffsetY;
    }
    // Convert to viewport coordinates
    const startPxX = canvasRect.left + startCanvasX * scaleX;
    const startPxY = canvasRect.top + startCanvasY * scaleY;

    // End point: extend to the actual screen edge in the slide direction
    let endPxX = startPxX, endPxY = startPxY;
    if (dir.dx > 0)      endPxX = W;
    else if (dir.dx < 0) endPxX = 0;
    else if (dir.dy > 0) endPxY = H;
    else                 endPxY = 0;

    // Find or create the line element
    let line = overlay.querySelector('line[data-arrow="hint"]');
    if (!line) {
        line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('data-arrow', 'hint');
        line.style.strokeDasharray = '14 14';
        line.style.animation = 'hintDashFlow 0.6s linear infinite';
        overlay.appendChild(line);
    }
    line.setAttribute('x1', startPxX);
    line.setAttribute('y1', startPxY);
    line.setAttribute('x2', endPxX);
    line.setAttribute('y2', endPxY);
    line.setAttribute('stroke-width', Math.max(4, cellSize * 0.08 * scaleX));
    line.style.opacity = (0.85 * intensity).toFixed(3);
}

function clearHintExitLine() {
    const overlay = document.getElementById('hint-overlay');
    if (!overlay) return;
    const line = overlay.querySelector('line[data-arrow="hint"]');
    if (line) line.remove();
}

// ---- Hint System ----
function showHint() {
    playSound(clickSound);
    if (gameState !== 'playing') return;
    if (animatingArrows.length > 0) return;
    if (hintsRemaining <= 0) {
        // Out of hints — offer rewarded ad to refill
        rewardedWithMusic((result) => {
            if (result && result.success) {
                hintsRemaining += 1;
                savePowerups();
                updateHintUI();
            }
        });
        return;
    }

    // Find any arrow that can currently slide out
    const candidates = arrows.filter(a => !a.removing && canArrowSlideOut(a));
    if (candidates.length === 0) return;

    // Prefer the one with the shortest slide path (most "obvious" win)
    candidates.sort((a, b) => getSlideDistance(a) - getSlideDistance(b));
    const target = candidates[0];

    target.hintPulseStart = performance.now();
    target.hintPulseDuration = 1400;
    canvas.classList.add('hint-active');

    hintsRemaining--;
    savePowerups();
    updateHintUI();
}

const AD_BADGE_HTML = '<svg width="11" height="9" viewBox="0 0 24 18" fill="currentColor"><rect x="1" y="1" width="22" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><polygon points="9,5 9,13 16,9" fill="currentColor"/></svg><span class="ad-get">GET</span>';

function updateHintUI() {
    const countEl = document.getElementById('hint-count');
    const btn = document.getElementById('hint-btn');
    if (countEl) {
        if (hintsRemaining > 0) {
            countEl.textContent = hintsRemaining;
            countEl.classList.remove('refill');
        } else {
            countEl.innerHTML = AD_BADGE_HTML;
            countEl.classList.add('refill');
        }
    }
    if (btn) btn.classList.remove('disabled');
}

// ---- Eraser System ----
function toggleEraser() {
    playSound(clickSound);
    if (gameState !== 'playing') return;
    if (erasersRemaining <= 0 && !eraserMode) {
        // Out of erasers — offer rewarded ad to refill
        rewardedWithMusic((result) => {
            if (result && result.success) {
                erasersRemaining += 1;
                savePowerups();
                updateEraserUI();
            }
        });
        return;
    }
    eraserMode = !eraserMode;
    updateEraserUI();
}

function updateEraserUI() {
    const countEl = document.getElementById('eraser-count');
    const btn = document.getElementById('eraser-btn');
    if (countEl) {
        if (erasersRemaining > 0) {
            countEl.textContent = erasersRemaining;
            countEl.classList.remove('refill');
        } else {
            countEl.innerHTML = AD_BADGE_HTML;
            countEl.classList.add('refill');
        }
    }
    if (btn) {
        btn.classList.remove('disabled');
        btn.classList.toggle('active', eraserMode);
    }
    if (canvas) canvas.classList.toggle('eraser-mode', eraserMode);
}

function eraseArrow(arrow) {
    if (!arrow || arrow.removing) return;
    // Free its grid cells immediately
    for (const c of arrow.cells) grid[c.y][c.x] = -1;
    arrow.removing = true;
    arrow.eraseFadeStart = performance.now();
    arrow.eraseFadeDuration = 450;
    // Reuse the slide-out animation slot but mark it as erased
    arrow.animStart = performance.now();
    arrow.animDuration = 450;
    arrow.animOffset = 0;
    arrow.erased = true;
    animatingArrows.push(arrow);

    // Spawn red-pink particles along the body for an erase effect
    const points = getSnakePoints(arrow, 0);
    for (const pt of points) {
        for (let i = 0; i < 5; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = cellSize * 0.4 + Math.random() * cellSize * 0.3;
            impactParticles.push({
                startX: pt.x,
                startY: pt.y,
                tx: Math.cos(angle) * dist,
                ty: Math.sin(angle) * dist,
                size: 1 + Math.random() * 1.5,
                color: '#ec4899',
                t: 0,
                duration: 0.5 + Math.random() * 0.3
            });
        }
    }
}

// Walk forward from the head in arrow.dir until we hit an occupied cell
// from a DIFFERENT arrow. Returns the blocker's arrow index or -1.
function findBlockerArrowIndex(arrow) {
    const dir = arrow.dir;
    const idx = arrows.indexOf(arrow);
    const head = arrow.cells[0];
    let x = head.x + dir.dx;
    let y = head.y + dir.dy;
    while (x >= 0 && x < gridCols && y >= 0 && y < gridRows) {
        const cell = grid[y][x];
        if (cell !== -1 && cell !== idx) return cell;
        x += dir.dx;
        y += dir.dy;
    }
    return -1;
}

// ---- Confetti ----
let confettiParticles = [];
function spawnConfetti() {
    confettiParticles = [];
    const colors = ['#ff6b6b', '#ec4899', '#6c5ce7', '#00b894', '#fdcb6e', '#0984e3', '#e17055', '#00cec9'];
    const W = canvas.width / window.devicePixelRatio;
    const H = canvas.height / window.devicePixelRatio;

    // Top: classic falling confetti
    for (let i = 0; i < 60; i++) {
        confettiParticles.push({
            x: Math.random() * W,
            y: -20 - Math.random() * 200,
            w: 8 + Math.random() * 6,
            h: 6 + Math.random() * 4,
            color: colors[Math.floor(Math.random() * colors.length)],
            vx: (Math.random() - 0.5) * 4,
            vy: 2 + Math.random() * 4,
            rot: Math.random() * Math.PI * 2,
            rotV: (Math.random() - 0.5) * 0.2,
            life: 1
        });
    }

    // Left side blast: shoot rightward and upward in a fan
    for (let i = 0; i < 50; i++) {
        confettiParticles.push({
            x: -20,
            y: H * 0.4 + Math.random() * H * 0.4,
            w: 8 + Math.random() * 6,
            h: 6 + Math.random() * 4,
            color: colors[Math.floor(Math.random() * colors.length)],
            vx: 6 + Math.random() * 8,
            vy: -8 - Math.random() * 6,
            rot: Math.random() * Math.PI * 2,
            rotV: (Math.random() - 0.5) * 0.3,
            life: 1
        });
    }

    // Right side blast: shoot leftward and upward in a fan
    for (let i = 0; i < 50; i++) {
        confettiParticles.push({
            x: W + 20,
            y: H * 0.4 + Math.random() * H * 0.4,
            w: 8 + Math.random() * 6,
            h: 6 + Math.random() * 4,
            color: colors[Math.floor(Math.random() * colors.length)],
            vx: -6 - Math.random() * 8,
            vy: -8 - Math.random() * 6,
            rot: Math.random() * Math.PI * 2,
            rotV: (Math.random() - 0.5) * 0.3,
            life: 1
        });
    }
}

function updateConfetti(dt) {
    const H = canvas.height / window.devicePixelRatio;
    for (let i = confettiParticles.length - 1; i >= 0; i--) {
        const p = confettiParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.1;
        p.rot += p.rotV;
        p.life -= dt * 0.5;
        if (p.life <= 0 || p.y > H + 50) {
            confettiParticles.splice(i, 1);
        }
    }
}

function drawConfetti() {
    // Confetti is drawn directly on the main canvas.
    for (const p of confettiParticles) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.min(1, p.life * 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.globalAlpha = 1;
        ctx.restore();
    }
}

// Draw a small eraser tool icon at the given pixel position
function drawEraserTool(x, y, time) {
    const w = cellSize * 0.55;
    const h = cellSize * 0.32;
    // Wiggle as if the player is rubbing it
    const wiggle = Math.sin(time / 30) * 0.18;
    const tilt = -0.35 + wiggle;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    roundRect(ctx, -w / 2 + 1, -h / 2 + 2, w, h, 3, true, false);

    // Pink bottom (eraser body)
    ctx.fillStyle = '#ec4899';
    roundRect(ctx, -w / 2, -h / 2, w, h, 3, true, false);

    // Beige top (eraser holder)
    ctx.fillStyle = '#fde68a';
    roundRect(ctx, -w / 2, -h / 2, w * 0.45, h, 3, true, false);

    // Metal band
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-w / 2 + w * 0.43, -h / 2, w * 0.04, h);

    // Outline
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1.2;
    roundRect(ctx, -w / 2, -h / 2, w, h, 3, false, true);

    ctx.restore();
}

// ---- Click wave (ripple from tap location) ----
function spawnClickWave(x, y, color) {
    clickWaves.push({
        x: x,
        y: y,
        color: color || '#4263eb',
        t: 0,
        duration: 0.55
    });
}

function updateClickWaves(dt) {
    for (let i = clickWaves.length - 1; i >= 0; i--) {
        const w = clickWaves[i];
        w.t += dt / w.duration;
        if (w.t >= 1) clickWaves.splice(i, 1);
    }
}

function drawClickWaves() {
    for (const w of clickWaves) {
        const t = Math.min(1, w.t);
        // Smooth ease-in-out curve for both growth and fade
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        // Fade with ease-out so it lingers smoothly toward the end
        const fadeFactor = Math.pow(1 - t, 2);
        ctx.save();
        ctx.fillStyle = w.color;
        // Outer halo — bigger, fainter
        const outerRadius = cellSize * 0.05 + eased * cellSize * 0.14;
        ctx.globalAlpha = fadeFactor * 0.18;
        ctx.beginPath();
        ctx.arc(w.x, w.y, outerRadius, 0, Math.PI * 2);
        ctx.fill();
        // Inner core — smaller, stronger
        const innerRadius = cellSize * 0.03 + eased * cellSize * 0.07;
        ctx.globalAlpha = fadeFactor * 0.45;
        ctx.beginPath();
        ctx.arc(w.x, w.y, innerRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// ---- Slide trail particles (drop from body during exit slide) ----
function spawnTrailParticles(arrow, slideDistPx, color) {
    const points = getSnakePoints(arrow, slideDistPx);
    // Drop ~2 particles per body point per frame
    for (const pt of points) {
        for (let i = 0; i < 2; i++) {
            const angle = Math.random() * Math.PI * 2;
            const tinyDist = (1 + Math.random() * 3);
            impactParticles.push({
                startX: pt.x + (Math.random() - 0.5) * cellSize * 0.15,
                startY: pt.y + (Math.random() - 0.5) * cellSize * 0.15,
                tx: Math.cos(angle) * tinyDist,
                ty: Math.sin(angle) * tinyDist,
                size: 1 + Math.random() * 1.4,
                color: color,
                t: 0,
                duration: 0.35 + Math.random() * 0.25
            });
        }
    }
}

// ---- Impact particles (red burst from arrow body on bump hit) ----
// Block Blast-style: even angular spread, fixed-distance travel, ease-out fade.
function spawnImpactParticlesAlongBody(arrow, slideDistPx) {
    const points = getSnakePoints(arrow, slideDistPx || 0);
    const reds = ['#ff1a1a', '#cc0000', '#ff3333', '#aa0000', '#ff4444'];
    const perPoint = 5;
    const baseDistance = cellSize * 0.5;

    for (const pt of points) {
        for (let i = 0; i < perPoint; i++) {
            // Even angular distribution with mild jitter
            const angle = (Math.PI * 2 * i) / perPoint + (Math.random() - 0.5) * 0.6;
            const dist = baseDistance + Math.random() * baseDistance;
            impactParticles.push({
                startX: pt.x,
                startY: pt.y,
                tx: Math.cos(angle) * dist,
                ty: Math.sin(angle) * dist,
                size: 1 + Math.random() * 1.2,
                color: reds[Math.floor(Math.random() * reds.length)],
                t: 0,
                duration: 0.5 + Math.random() * 0.3
            });
        }
    }
}

function updateImpactParticles(dt) {
    for (let i = impactParticles.length - 1; i >= 0; i--) {
        const p = impactParticles[i];
        p.t += dt / p.duration;
        if (p.t >= 1) impactParticles.splice(i, 1);
    }
}

// Ease-out cubic for the satisfying deceleration arc
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

function drawImpactParticles() {
    for (const p of impactParticles) {
        const t = Math.min(1, p.t);
        const eased = easeOutCubic(t);
        const x = p.startX + p.tx * eased;
        const y = p.startY + p.ty * eased;
        // Three-stage scale: born → peak → fade
        let scale;
        if (t < 0.25) scale = t / 0.25;          // grow
        else scale = 1 - (t - 0.25) / 0.75;      // shrink
        // Opacity: full for first 30%, then fade
        const opacity = t < 0.3 ? 1 : 1 - (t - 0.3) / 0.7;

        ctx.save();
        ctx.globalAlpha = Math.max(0, opacity);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0, p.size * scale), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// ---- Game Loop ----
let lastTime = 0;
function gameLoop(time) {
    const dt = Math.min((time - (lastTime || time)) / 1000, 0.05);
    lastTime = time;

    if (gameState === 'playing' || gameState === 'complete') {
        update(time, dt);
        draw(time);
    }

    updateImpactParticles(dt);
    if (impactParticles.length > 0) {
        drawImpactParticles();
    }

    updateClickWaves(dt);
    if (clickWaves.length > 0) {
        drawClickWaves();
    }

    updateConfetti(dt);
    if (confettiParticles.length > 0) {
        drawConfetti();
    }

    requestAnimationFrame(gameLoop);
}

function update(time, dt) {
    // Entrance animation
    if (entranceProgress < 1) {
        entranceProgress = Math.min(1, (time - entranceStartTime) / 800);
    }

    // Slide out animations
    for (let i = animatingArrows.length - 1; i >= 0; i--) {
        const arrow = animatingArrows[i];
        const elapsed = time - arrow.animStart;
        const t = Math.min(1, elapsed / arrow.animDuration);
        if (arrow.erased) {
            // Erased arrows don't slide — they shrink + fade in place
            arrow.eraseT = t;
        } else {
            // Tail must walk the snake length AND exit the grid
            const exitDist = cellSize * (arrow.cells.length + Math.max(gridCols, gridRows) + 2);
            // Ease in (accelerate)
            arrow.animOffset = t * t * exitDist;
        }
        if (t >= 1) {
            animatingArrows.splice(i, 1);
            // Check win
            const remaining = arrows.filter(a => !a.removing);
            if (remaining.length === 0) {
                showLevelComplete();
            }
        }
    }

    // Clear finished bumps and hit flashes
    for (const arrow of arrows) {
        if (arrow.bumpStart && time - arrow.bumpStart >= arrow.bumpDuration) {
            arrow.bumpStart = null;
        }
        if (arrow.hitFlashStart && time - arrow.hitFlashStart >= arrow.hitFlashDuration) {
            arrow.hitFlashStart = null;
        }
    }
}

// ---- Drawing ----
function draw(time) {
    const w = canvas.width / window.devicePixelRatio;
    const h = canvas.height / window.devicePixelRatio;

    ctx.clearRect(0, 0, w, h);

    // Build a set of cells covered by any active hint exit path so we can skip them
    const hintPathCells = new Set();
    for (const a of arrows) {
        if (!a.hintPulseStart) continue;
        const head = a.cells[0];
        let hx = head.x + a.dir.dx;
        let hy = head.y + a.dir.dy;
        while (hx >= 0 && hx < gridCols && hy >= 0 && hy < gridRows) {
            hintPathCells.add(hx + ',' + hy);
            hx += a.dir.dx;
            hy += a.dir.dy;
        }
    }

    // Circular dot fade-out triggered when level completes
    const fadeDuration = 900;
    const gridCenterX = gridOffsetX + (gridCols * cellSize) / 2;
    const gridCenterY = gridOffsetY + (gridRows * cellSize) / 2;
    const maxDist = Math.hypot(gridCols * cellSize / 2, gridRows * cellSize / 2);
    let waveRadius = Infinity;
    let dotFadeActive = false;
    if (dotFadeStart > 0) {
        const ft = (time - dotFadeStart) / fadeDuration;
        if (ft < 1.5) {
            dotFadeActive = true;
            waveRadius = ft * (maxDist + cellSize * 0.5);
        }
    }

    // Draw dots on empty cells
    ctx.fillStyle = '#d0d0d8';
    for (let y = 0; y < gridRows; y++) {
        for (let x = 0; x < gridCols; x++) {
            if (grid[y][x] !== -1) continue;
            if (hintPathCells.has(x + ',' + y)) continue;
            const cx = gridOffsetX + x * cellSize + cellSize / 2;
            const cy = gridOffsetY + y * cellSize + cellSize / 2;
            // Per-dot opacity from circular wave (after level complete)
            let dotAlpha = 1;
            if (dotFadeActive) {
                const dist = Math.hypot(cx - gridCenterX, cy - gridCenterY);
                const edge = waveRadius - dist;
                const fadeBand = cellSize * 0.4;
                if (edge >= fadeBand) dotAlpha = 0;
                else if (edge > 0) dotAlpha = 1 - edge / fadeBand;
            }
            if (dotAlpha <= 0) continue;
            ctx.globalAlpha = dotAlpha;
            ctx.beginPath();
            ctx.arc(cx, cy, cellSize * 0.07, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.globalAlpha = 1;

    // Draw arrows
    for (let i = 0; i < arrows.length; i++) {
        const arrow = arrows[i];
        const exitDist = cellSize * (arrow.cells.length + Math.max(gridCols, gridRows) + 2);
        if (arrow.removing && arrow.animOffset >= exitDist) continue;

        // Entrance stagger — arrow grows out from the head toward the tail
        let alpha = 1;
        let scale = 1;
        let growProgress = 1;
        if (entranceProgress < 1) {
            const stagger = i * 0.08;
            const t = Math.max(0, Math.min(1, (entranceProgress - stagger) / (1 - stagger * 0.5)));
            // Ease-out cubic for smooth deceleration as it extends
            growProgress = 1 - Math.pow(1 - t, 3);
            // No fade — fully visible the moment the head appears
            alpha = t > 0 ? 1 : 0;
        }

        ctx.save();
        ctx.globalAlpha = alpha;

        // Slide distance along the snake's own path
        let slideDistPx = 0;
        if (arrow.removing) {
            slideDistPx = arrow.animOffset;
        }

        // Bump animation (failed move) — slither forward then back
        let bumpFlashAlpha = 0;
        if (arrow.bumpStart) {
            const t = Math.min(1, (time - arrow.bumpStart) / arrow.bumpDuration);
            // Compute bump offset FIRST so the flash draws at the bumped position
            let bumpOff = 0;
            if (t < 0.4) {
                const t2 = t / 0.4;
                bumpOff = (1 - Math.pow(1 - t2, 2)) * arrow.bumpDist;
            } else if (t < 0.7) {
                const t2 = (t - 0.4) / 0.3;
                bumpOff = (1 - t2 * t2) * arrow.bumpDist;
            } else {
                const t2 = (t - 0.7) / 0.3;
                bumpOff = Math.sin(t2 * Math.PI * 5) * cellSize * 0.06 * (1 - t2);
            }
            slideDistPx += bumpOff;
            // Red flash window — strong and held briefly, then fades
            if (t >= 0.38 && t < 0.7) {
                const localT = (t - 0.38) / 0.32;
                const flash = localT < 0.4 ? 1 : 1 - (localT - 0.4) / 0.6;
                bumpFlashAlpha = Math.max(0, flash);
            }
        }

        // Slide-out trail: spawn fading particles along the body each frame
        if (arrow.removing && !arrow.erased) {
            const trailColor = (currentTheme === 'black' && arrow.originalColor) ? arrow.originalColor : arrow.color;
            spawnTrailParticles(arrow, slideDistPx, trailColor);
        }

        // Erased arrows: progressively wipe out from the head end back to the tail
        if (arrow.erased) {
            const et = Math.min(1, arrow.eraseT || 0);
            // growProgress goes from 1 down to 0 — body shortens from the head end
            const eraseGrow = 1 - et;
            const tailAlpha = eraseGrow < 0.15 ? eraseGrow / 0.15 : 1;
            ctx.globalAlpha = alpha * tailAlpha;
            drawArrow(arrow, 0, scale, eraseGrow, true);
            ctx.globalAlpha = alpha;

            // Compute position of the disappearing edge along the body path
            const fullPoints = getSnakePoints(arrow, 0);
            let edgePt = null;
            if (fullPoints.length > 0) {
                const totalSegs = fullPoints.length - 1;
                const arc = totalSegs * eraseGrow;
                const lo = Math.floor(arc);
                const frac = arc - lo;
                if (lo >= fullPoints.length - 1) {
                    edgePt = fullPoints[fullPoints.length - 1];
                } else {
                    const a = fullPoints[lo];
                    const b = fullPoints[lo + 1];
                    edgePt = { x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac };
                }
            }

            // Draw the eraser tool at the disappearing edge with a wiggle
            if (edgePt && et < 1) {
                drawEraserTool(edgePt.x, edgePt.y, time);
            }

            // Spawn small "eraser dust" particles at the disappearing edge each frame
            if (edgePt && et < 1 && arrow._lastEraseT !== et) {
                arrow._lastEraseT = et;
                for (let i = 0; i < 4; i++) {
                    const a = Math.random() * Math.PI * 2;
                    const d = 2 + Math.random() * cellSize * 0.25;
                    impactParticles.push({
                        startX: edgePt.x + (Math.random() - 0.5) * cellSize * 0.2,
                        startY: edgePt.y + (Math.random() - 0.5) * cellSize * 0.2,
                        tx: Math.cos(a) * d,
                        ty: Math.sin(a) * d,
                        size: 1 + Math.random() * 1.4,
                        color: '#d1d5db',
                        t: 0,
                        duration: 0.35 + Math.random() * 0.2
                    });
                }
            }

            ctx.restore();
            continue;
        }

        // In black theme, reveal the original color while sliding out as a satisfying flourish
        if (currentTheme === 'black' && arrow.removing && arrow.originalColor) {
            drawArrow({ ...arrow, color: arrow.originalColor }, slideDistPx, scale, growProgress);
        } else {
            drawArrow(arrow, slideDistPx, scale, growProgress);
        }

        // Hint pulse — dashed exit path, loops until the user clicks
        if (arrow.hintPulseStart) {
            const elapsed = time - arrow.hintPulseStart;
            const pulseT = (elapsed / arrow.hintPulseDuration * 2) % 1;
            const intensity = Math.sin(pulseT * Math.PI);
            drawHintExitLine(arrow, time, intensity);
        }

        // Red flash overlay drawn ON TOP of the arrow at its current bumped position
        if (bumpFlashAlpha > 0) {
            ctx.globalAlpha = bumpFlashAlpha;
            drawArrow({ ...arrow, color: '#ff1a1a' }, slideDistPx, scale, growProgress);
            ctx.globalAlpha = alpha;
        }

        // Hit-flash for the BLOCKER arrow (mirrors the bump flash window)
        if (arrow.hitFlashStart) {
            const t = Math.min(1, (time - arrow.hitFlashStart) / arrow.hitFlashDuration);
            if (t >= 0.38 && t < 0.7) {
                const localT = (t - 0.38) / 0.32;
                const flash = localT < 0.4 ? 1 : 1 - (localT - 0.4) / 0.6;
                ctx.globalAlpha = Math.max(0, flash);
                drawArrow({ ...arrow, color: '#ff1a1a' }, slideDistPx, scale);
                ctx.globalAlpha = alpha;
            }
            if (t >= 1) arrow.hitFlashStart = null;
        }

        ctx.globalAlpha = 1;
        ctx.restore();
    }
}

function drawArrow(arrow, slideDistPx, scale, growProgress, hideHead) {
    const cells = arrow.cells;
    if (cells.length === 0) return;

    const lineW = cellSize * 0.15;
    const color = arrow.color;
    if (typeof growProgress !== 'number') growProgress = 1;

    // Snake-style path positions for each segment
    const allPoints = getSnakePoints(arrow, slideDistPx || 0);

    // Growth: at growProgress=0, only the tail is visible.
    // At growProgress=1, the full body from tail to head is visible.
    // The points array goes [tail ... head], so growth extends from index 0
    // toward the last index (the head).
    let points;
    if (growProgress >= 1) {
        points = allPoints;
    } else if (growProgress <= 0) {
        points = [allPoints[0]];
    } else {
        const totalSegments = allPoints.length - 1;
        const visibleSegments = totalSegments * growProgress;
        const fullSegs = Math.floor(visibleSegments);
        const frac = visibleSegments - fullSegs;
        // Take the first (fullSegs + 1) points (the tail end), plus a partial extension toward the head
        points = allPoints.slice(0, fullSegs + 1);
        if (frac > 0 && fullSegs + 1 < allPoints.length) {
            const a = allPoints[fullSegs];
            const b = allPoints[fullSegs + 1];
            points.push({
                x: a.x + (b.x - a.x) * frac,
                y: a.y + (b.y - a.y) * frac
            });
        }
    }

    // Draw thick connected path
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = lineW;
    ctx.strokeStyle = color;

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();

    // Draw circles at each cell center (fills gaps at joints)
    ctx.fillStyle = color;
    for (const p of points) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, lineW / 2, 0, Math.PI * 2);
        ctx.fill();
    }

    // Arrowhead — stroked chevron, same width as body, fully rounded
    if (hideHead) return;
    const head = points[points.length - 1];
    const dir = arrow.dir;
    const aSize = lineW * 1.25;
    const tipX = head.x + dir.dx * (lineW / 2 + aSize);
    const tipY = head.y + dir.dy * (lineW / 2 + aSize);
    const wing = lineW * 0.9;

    let p1, p2, p3;
    if (dir.dx !== 0) {
        p1 = { x: tipX, y: tipY };
        p2 = { x: head.x, y: head.y - wing };
        p3 = { x: head.x, y: head.y + wing };
    } else {
        p1 = { x: tipX, y: tipY };
        p2 = { x: head.x - wing, y: head.y };
        p3 = { x: head.x + wing, y: head.y };
    }
    const r = lineW * 0.1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo((p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
    ctx.arcTo(p1.x, p1.y, p3.x, p3.y, r);
    ctx.arcTo(p3.x, p3.y, p2.x, p2.y, r);
    ctx.arcTo(p2.x, p2.y, p1.x, p1.y, r);
    ctx.closePath();
    ctx.fill();

}

function roundRect(ctx, x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
}

function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
