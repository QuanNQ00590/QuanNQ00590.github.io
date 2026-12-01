(function () {
  "use strict";
  window.PTT = window.PTT || {};
  PTT.CONFIG = Object.freeze({
    WIDTH: 1280,
    HEIGHT: 720,
    ASPECT: 16 / 9,
    CELL_W: 32.5,
    CELL_H: 35.6,
    MIN_BLOCK_X: 435,
    MAX_BLOCK_RIGHT: 1070,
    TOTAL_LEVELS: 90,
    LEVELS_PER_PAGE: 30,
    SCORE_PER_CELL: 250,
    TIME_BONUS_PER_SECOND: 50,
    STARTING_HINTS: 2,
    REWARDED_HINT_AMOUNT: 1,
    TIMER_WARNING_SECONDS: 10,
    VALID_SNAP_MS: 150,
    INVALID_RETURN_MS: 280,
    SCREEN_FADE_MS: 260,
    HINT_DURATION_MS: 2400,
    CANDIDATE_MARGIN_CELLS: 1,
    SAVE_KEY: "pixelTetrixTrails_save_v1",
    TEST_ADS: false,
    TEST_AD_DURATION_MS: 1400,
    AD_TIMEOUT_MS: 12000,
    AUDIO: Object.freeze({ menuMusic: .34, gameplayMusic: .28, ui: .68, placement: .78, timer: .86, result: .9 }),
    TEXT: Object.freeze({
      gameplayLevel: Object.freeze({ x:215, y:54, size:32, color:"#ffffff", outline:"#001d3d", outlineWidth:2 }),
      gameplayScore: Object.freeze({ x:175.6, y:176, size:30, color:"#3d1c04" }),
      gameplayTime: Object.freeze({ x:1133.7, y:177, size:30, color:"#d2234f" }),
      hintAd: Object.freeze({ x:1169.5, y:254.8, size:12, color:"#ffffff" }),
      hintNumber: Object.freeze({ x:1175, y:254.8, size:12, color:"#ffffff" }),
      completeScore: Object.freeze({ x:700, y:356.1, size:36, color:"#ffffff", outline:"#40038c", outlineWidth:5.2 }),
      completeTime: Object.freeze({ x:723, y:434.1, size:20, color:"#5b08ac" }),
      overScore: Object.freeze({ x:684.5, y:370, size:32, color:"#ffffff", outline:"#40038c", outlineWidth:4.6 }),
      overTime: Object.freeze({ x:723, y:440.1, size:20, color:"#5b08ac" })
    }),
    PARTICLES: Object.freeze({
      ambientMenu: 86,
      ambientGameplay: 64,
      placementBurst: 22,
      completeBurst: 150,
      gameOverBurst: 44,
      poolSize: 360
    }),
    COLORS: Object.freeze([
      "#91df19", "#11cde0", "#9141db", "#ffc21c",
      "#1769e8", "#ff6b0b", "#f02a91", "#13bcb1"
    ])
  });
}());
