// Crazy Chess — Main orchestrator. Wires everything together.

(function (global) {
  "use strict";

  const CC = global.CrazyChess;
  const engine = CC.engine;
  const sfx = CC.sfx;
  const ui = CC.ui;
  const $ = ui.$;
  const gdAds = CC.gdAds;

  // ---------- State ----------
  let state = engine.createInitialState("computer");
  let canvasInstance = null;
  let aiTimer = null;
  let crazyBannerTimer = null;
  let killOverlayLock = false;
  let lastScore = null;
  let resultSaved = false;
  let canRevive = false;
  let winnerPlayed = false;
  let winStreak = 0;           // consecutive wins (computer mode)
  let lastAchievementCtx = {};  // context for achievement checks
  let gamePausedByAd = false;  // track if game was paused by an ad

  // ---------- Init ----------
  function init() {
    CC.initTheme();
    CC.initDifficulty();
    CC.initSoundPrefs();
    CC.initMusicPrefs();

    // Initialize GameDistribution SDK
    gdAds.init();

    // Register pause/resume handlers for SDK coordination
    gdAds.setGamePauseHandler(onAdPause);
    gdAds.setGameResumeHandler(onAdResume);

    // initialize user name from localStorage
    ui.initUserName();

    ui.buildRulesBody();
    ui.renderDifficulty();
    ui.renderMute();
    ui.renderMusic();
    ui.renderTheme();
    ui.setMode("computer");
    ui.renderTutorial();
    ui.renderMenuStats();
    ui.renderWelcomeMsg();
    ui.showScreen("menu");

    // if no user name saved yet → show name modal on first launch
    if (!ui.hasUserName()) {
      setTimeout(function () { ui.openUserNameModal(); }, 300);
    }

    // canvas
    const canvas = $("board");
    canvasInstance = new CC.GameCanvas(canvas, {
      onAnimationComplete: onAnimationComplete,
      onKillAnimationStart: onKillAnimationStart,
      onKillAnimationEnd: onKillAnimationEnd,
    });
    canvasInstance.start();
    canvasInstance.setState(state);

    wireEvents();
    wireStoreSubscriptions();

    // warm audio context on first user gesture (browsers require it)
    const warmAudio = function () {
      if (CC.isMusicEnabled() && !CC.isMuted()) CC.startMusic();
      document.removeEventListener("pointerdown", warmAudio);
      document.removeEventListener("keydown", warmAudio);
    };
    document.addEventListener("pointerdown", warmAudio);
    document.addEventListener("keydown", warmAudio);
  }

  // ---------- Ad pause/resume callbacks ----------
  function onAdPause() {
    gamePausedByAd = true;
    // Stop AI timer so it doesn't fire during the ad
    if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
    // Disable board interaction
    if (canvasInstance) canvasInstance.setInteractive(false);
  }

  function onAdResume() {
    if (!gamePausedByAd) return;
    gamePausedByAd = false;
    // Restore board interaction and re-check AI turn
    syncCanvasAndHUD();
  }

  // ---------- Store subscriptions ----------
  function wireStoreSubscriptions() {
    CC.subscribeTheme(function () {
      ui.renderTheme();
      if (canvasInstance && state) canvasInstance.setState(state);
      ui.renderHUD(state);
    });
    CC.subscribeDifficulty(function () { ui.renderDifficulty(); });
    CC.subscribeMuted(function () { ui.renderMute(); });
    CC.subscribeMusic(function () { ui.renderMusic(); });
  }

  // ---------- Event wiring ----------
  function wireEvents() {
    // menu buttons
    $("btnPlay").onclick = onPlayClick;
    $("btnRules").onclick = function () { sfx.click(); $("rulesModal").hidden = false; };
    $("btnLeaderboard").onclick = function () { sfx.click(); openLeaderboard("computer"); };
    $("btnAchievements").onclick = function () { sfx.click(); ui.openAchievements(lastAchievementCtx); };
    $("btnSettingsMenu").onclick = function (e) { e.stopPropagation(); sfx.click(); ui.openSettings(); };

    // mode cards
    document.querySelectorAll(".mode-card").forEach(function (card) {
      card.onclick = function () { sfx.click(); ui.setMode(card.dataset.mode); };
    });
    // difficulty cards
    document.querySelectorAll(".diff-card").forEach(function (card) {
      card.onclick = function () { CC.setDifficulty(card.dataset.difficulty); sfx.click(); };
    });

    // theme toggle (day/night)
    $("themeToggle").onclick = function () {
      sfx.click();
      const name = CC.getThemeName();
      CC.setTheme(name === "light" ? "dark" : "light");
    };

    // game HUD buttons
    $("btnSettings").onclick = function (e) { e.stopPropagation(); sfx.click(); ui.openSettings(); };
    $("btnMuteGame").onclick = function () { CC.setMuted(!CC.isMuted()); if (!CC.isMuted()) sfx.click(); };
    $("btnResign").onclick = onResign;
    $("btnPlayAgain").onclick = onPlayAgain;
    $("btnGoMenu").onclick = goMenu;
    $("btnViewLeaderboardGO").onclick = function () { sfx.click(); openLeaderboard(ui.getMode() === "2player" ? "2player" : "computer"); };

    // rewarded ad revive
    $("btnReviveAd").onclick = reviveViaAd;

    // settings modal — theme/sound/music only (NO game mode or difficulty here)
    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.onclick = function () { CC.setTheme(btn.dataset.setTheme); sfx.click(); };
    });
    $("settingsMute").onclick = function () { CC.setMuted(!CC.isMuted()); if (!CC.isMuted()) sfx.click(); };
    $("settingsMusic").onclick = function () {
      sfx.click();
      CC.setMusicEnabled(!CC.isMusicEnabled());
    };
    $("settingsLeaderboard").onclick = function () { sfx.click(); ui.closeSettings(); openLeaderboard(ui.getMode() === "2player" ? "2player" : "computer"); };
    $("settingsHowToPlay").onclick = function () { sfx.click(); ui.closeSettings(); $("rulesModal").hidden = false; };

    // user name modal
    $("btnUserNameConfirm").onclick = function () { sfx.click(); ui.confirmUserName(); };
    $("userNameInput").addEventListener("keydown", function (e) { if (e.key === "Enter") { sfx.click(); ui.confirmUserName(); } });

    // settings edit name
    $("settingsEditName").onclick = function () { sfx.click(); ui.closeSettings(); ui.openUserNameModal(); };

    // 2-player name modal
    $("btnStart2P").onclick = function () { sfx.click(); ui.confirmNames(); };
    $("btnCancel2P").onclick = function () { sfx.click(); ui.closeNameModal(); };
    // enter key submits names
    ["p1Name", "p2Name"].forEach(function (id) {
      $(id).addEventListener("keydown", function (e) { if (e.key === "Enter") { sfx.click(); ui.confirmNames(); } });
    });

    // leaderboard tabs
    document.querySelectorAll(".lb-tab").forEach(function (tab) {
      tab.onclick = function () {
        sfx.click();
        document.querySelectorAll(".lb-tab").forEach(function (t) { t.classList.remove("active"); });
        tab.classList.add("active");
        ui.renderLeaderboard(tab.dataset.lbFilter);
      };
    });

    // modal close buttons + backdrop + escape
    document.querySelectorAll("[data-close]").forEach(function (btn) {
      btn.onclick = function () { const m = btn.closest(".modal"); if (m) m.hidden = true; };
    });
    document.querySelectorAll(".modal").forEach(function (modal) {
      modal.addEventListener("click", function (e) { if (e.target === modal) modal.hidden = true; });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal:not([hidden])").forEach(function (m) { m.hidden = true; });
      }
    });

    // tutorial nav
    $("btnTutorialNext").onclick = function () { sfx.click(); const r = ui.tutorialNext(); if (r === "done") startGame(); };
    $("btnTutorialBack").onclick = function () { sfx.click(); ui.tutorialBack(); };
    $("btnSkipTutorial").onclick = function () { sfx.click(); ui.showScreen("menu"); };

    // canvas click + hover
    const canvas = $("board");
    canvas.addEventListener("click", onCanvasClick);
    canvas.addEventListener("mousemove", function (e) { canvasInstance.setPointer(e.clientX, e.clientY); });
    canvas.addEventListener("mouseleave", function () { canvasInstance.clearPointer(); });

    window.addEventListener("resize", function () { if (canvasInstance) canvasInstance.resize(); });
  }

  // ---------- Play button: handles 2P name flow + pre-roll ----------
  function onPlayClick() {
    sfx.click();
    const mode = ui.getMode();
    if (mode === "2player") {
      ui.openNameModal(function () {
        // Show pre-roll ad opportunity on game start
        gdAds.showPreroll();
        startGame();
      });
    } else {
      // Show pre-roll ad opportunity on game start
      gdAds.showPreroll();
      startGame();
    }
  }

  // ---------- Play Again — mid-roll opportunity ----------
  function onPlayAgain() {
    sfx.click();
    // Show mid-roll ad between game sessions
    gdAds.showMidroll();
    startGame();
  }

  function openLeaderboard(filter) {
    document.querySelectorAll(".lb-tab").forEach(function (t) { t.classList.toggle("active", t.dataset.lbFilter === filter); });
    ui.renderLeaderboard(filter);
    $("leaderboardModal").hidden = false;
  }

  // ---------- Canvas click ----------
  function onCanvasClick(e) {
    // Block input while ad is active
    if (gdAds.isAdActive()) return;
    if (!canvasInstance.interactive) return;
    const cell = canvasInstance.cellFromPoint(e.clientX, e.clientY);
    if (!cell) return;
    handleCellClick(cell.row, cell.col);
  }

  function handleCellClick(row, col) {
    if (state.phase !== "selecting") return;
    if (state.winner) return;
    const twoPlayer = state.gameMode === "2player";
    const humanSide = twoPlayer ? state.currentPlayer : "white";
    if (state.currentPlayer !== humanSide) return;

    if (state.selectedId) {
      const move = state.validMoves.find(function (m) { return m.to.row === row && m.to.col === col; });
      if (move) {
        const piece = engine.getPiece(state, state.selectedId);
        if (move.kind === "attack" || move.kind === "ranged") { sfx.hit(piece ? piece.type : null); CC.vibrate(15); }
        else { sfx.move(piece ? piece.type : null); }
        state = engine.applyMove(state, move);
        syncCanvasAndHUD();
        return;
      }
    }
    const target = state.board[row][col];
    if (target && target.side === state.currentPlayer) {
      sfx.select();
      state = engine.selectPiece(state, target.id);
    } else {
      if (state.selectedId) sfx.click();
      state = engine.deselect(state);
    }
    syncCanvasAndHUD();
  }

  function syncCanvasAndHUD() {
    canvasInstance.setState(state);
    const twoPlayer = state.gameMode === "2player";
    const humanSide = twoPlayer ? state.currentPlayer : "white";
    const interactive = state.currentPlayer === humanSide && state.phase === "selecting" && !killOverlayLock && !state.winner && !gdAds.isAdActive();
    canvasInstance.setInteractive(interactive);
    ui.renderHUD(state);
    ui.renderTurnHint(state, killOverlayLock);
    checkAITurn();
  }

  // ---------- Animation callbacks ----------
  function onAnimationComplete() {
    state = engine.finalizeMove(state);
    // power-up sound
    if (state.log.length > 0 && state.log[state.log.length - 1] && state.log[state.log.length - 1].kind === "powerup") {
      sfx.powerup();
      CC.vibrate(10);
    }
    // crazy event banner
    if (state.phase === "crazyEvent") {
      const lastEvent = state.log.slice().reverse().find(function (l) { return l.kind === "event"; });
      if (lastEvent) {
        sfx.crazy();
        CC.vibrate(20);
        ui.showCrazyBanner(lastEvent.text.replace("🌀 CRAZY EVENT: ", ""));
        if (crazyBannerTimer) clearTimeout(crazyBannerTimer);
        crazyBannerTimer = setTimeout(function () {
          state = Object.assign({}, state, { phase: "selecting" });
          syncCanvasAndHUD();
        }, 1800);
      }
    }
    syncCanvasAndHUD();
    if (state.winner && !winnerPlayed) handleGameOver();
  }

  function onKillAnimationStart(info) {
    if (killOverlayLock) return;
    killOverlayLock = true;
    sfx.kill();
    CC.vibrate(25);
    ui.showKillOverlay(info);
    syncCanvasAndHUD();
  }

  function onKillAnimationEnd() {
    killOverlayLock = false;
    syncCanvasAndHUD();
  }

  // ---------- AI turn (computer mode only) ----------
  function scheduleAI() {
    if (state.winner) return;
    if (state.gameMode !== "computer") return;
    if (state.phase !== "aiThinking") return;
    if (state.currentPlayer !== "black") return;
    // Don't schedule AI while ad is active
    if (gdAds.isAdActive()) return;
    const diff = CC.getDifficulty();
    const delay = diff === "expert" ? 1300 : diff === "hard" ? 1100 : 900;
    if (aiTimer) clearTimeout(aiTimer);
    aiTimer = setTimeout(function () {
      if (state.winner || state.currentPlayer !== "black") return;
      // Re-check ad state before executing AI move
      if (gdAds.isAdActive()) return;
      const choice = engine.chooseAIMove(state, diff);
      if (!choice) return;
      const afterSelect = engine.selectPiece(state, choice.pieceId);
      const piece = engine.getPiece(afterSelect, choice.pieceId);
      if (choice.move.kind === "attack" || choice.move.kind === "ranged") { sfx.hit(piece ? piece.type : null); CC.vibrate(15); }
      else { sfx.move(piece ? piece.type : null); }
      state = engine.applyMove(afterSelect, choice.move);
      syncCanvasAndHUD();
    }, delay);
  }

  function checkAITurn() {
    if (state.gameMode === "computer" && state.phase === "aiThinking" && state.currentPlayer === "black" && !state.winner) {
      scheduleAI();
    }
  }

  // ---------- Start / menu ----------
  function startGame() {
    sfx.click();
    const mode = ui.getMode();
    state = engine.createInitialState({
      gameMode: mode,
      p1Name: ui.getP1Name(),
      p2Name: ui.getP2Name(),
    });
    lastScore = null;
    resultSaved = false;
    winnerPlayed = false;
    canRevive = false;
    killOverlayLock = false;
    gamePausedByAd = false;
    gdAds.resetReviveState();
    ui.hideGameOver();
    ui.showScreen("game");
    if (CC.isMusicEnabled() && !CC.isMuted()) CC.startMusic();
    syncCanvasAndHUD();
  }

  function goMenu() {
    sfx.click();
    if (aiTimer) clearTimeout(aiTimer);
    // Show mid-roll ad when returning to menu
    gdAds.showMidroll();
    ui.showScreen("menu");
  }

  // ---------- Resign (CRITICAL FIX) ----------
  // The resigning player = the one whose turn it currently is (in 2P) or the
  // human player (in computer mode). Winner = opponent.
  function onResign() {
    sfx.click();
    if (state.winner) return;
    // Don't allow resign while ad is active
    if (gdAds.isAdActive()) return;
    if (aiTimer) clearTimeout(aiTimer);
    const twoPlayer = state.gameMode === "2player";
    // resigningPlayer: in 2P, whoever's turn it is; in computer mode, always white (human)
    const resigningPlayer = twoPlayer ? state.currentPlayer : "white";
    const winner = resigningPlayer === "white" ? "black" : "white";
    state = Object.assign({}, state, { winner: winner, resignedBy: resigningPlayer, phase: "selecting" });
    handleGameOver();
  }

  // ---------- Game over ----------
  function handleGameOver() {
    winnerPlayed = true;
    const won = state.winner === "white";
    if (won) { sfx.win(); CC.vibrate(30); }
    else { sfx.lose(); CC.vibrate(40); }

    // compute score based on the WINNER's stats
    const turns = state.turnCount;
    const winnerPiecesLeft = state.pieces.filter(function (p) { return p.side === state.winner; }).length;
    const score = engine.computeScore(state.winner, turns, winnerPiecesLeft, CC.getDifficulty(), state.gameMode);
    lastScore = { score: score, won: won, turns: turns, piecesLeft: winnerPiecesLeft };

    // track achievement context
    if (won) {
      winStreak++;
      const blackBoss = state.pieces.find(function (p) { return p.type === "boss" && p.side === "black"; });
      lastAchievementCtx = {
        currentStreak: winStreak,
        lastWinTurns: turns,
        lastWinPiecesLeft: winnerPiecesLeft,
        lastWinBossHpFull: blackBoss ? (blackBoss.hp === blackBoss.maxHp) : false,
        lastExpertWin: state.gameMode === "computer" && CC.getDifficulty() === "expert",
      };
    } else {
      winStreak = 0;
    }

    // AUTO-SAVE result (once per game session; revive dedupes via sessionId)
    autoSaveResult(won);

    // update menu stats
    ui.renderMenuStats();

    // revive available only on a real loss in computer mode (not resign)
    canRevive = !won && state.gameMode === "computer" && !state.resignedBy;
    ui.showGameOver(state, lastScore, canRevive, reviveViaAd);
  }

  function autoSaveResult(won) {
    if (resultSaved) return;
    resultSaved = true;
    const twoPlayer = state.gameMode === "2player";
    const winnerName = twoPlayer
      ? (state.winner === "white" ? state.p1Name : state.p2Name)
      : (won ? ui.getUserName() : "Computer");
    const loserName = twoPlayer
      ? (state.winner === "white" ? state.p2Name : state.p1Name)
      : (won ? "Computer" : ui.getUserName());
    const data = {
      sessionId: state.sessionId,
      mode: state.gameMode,
      winner: state.winner,
      result: won ? "win" : "loss",
      winnerName: winnerName,
      loserName: loserName,
      turns: state.turnCount,
      piecesLeft: lastScore ? lastScore.piecesLeft : 0,
      resigned: !!state.resignedBy,
      score: lastScore ? lastScore.score : 0,
    };
    if (twoPlayer) {
      data.p1Name = state.p1Name;
      data.p2Name = state.p2Name;
      data.playerName = winnerName; // the winner's name
    } else {
      data.difficulty = CC.getDifficulty();
      // use the saved user name (not "You") so scores are tracked per user
      data.playerName = won ? ui.getUserName() : "Computer";
    }
    CC.leaderboard.addEntry(data);
  }

  // ---------- Rewarded ad: revive (HP to 100%) ----------
  function reviveViaAd() {
    sfx.click();
    // Prevent double-click
    if (gdAds.isAdActive()) return;

    gdAds.showRewardedRevive({
      onReward: function () {
        // SUCCESSFUL verified reward → revive. Restore white boss HP to 100%.
        const pieces = state.pieces.map(function (p) {
          if (p.type === "boss" && p.side === "white") return Object.assign({}, p, { hp: p.maxHp });
          return p;
        });
        // ensure white boss exists again (in case it was removed)
        let board = state.board.map(function (r) { return r.map(function (c) { return c; }); });
        if (!pieces.find(function (p) { return p.type === "boss" && p.side === "white"; })) {
          const newBoss = { id: "boss-revived-" + Date.now(), type: "boss", side: "white", row: 7, col: 4, hp: 100, maxHp: 100, attackCount: 0, hasUsedSpecial: false, statusEffects: [] };
          pieces.push(newBoss);
          board[7][4] = newBoss;
        } else {
          const wb = pieces.find(function (p) { return p.type === "boss" && p.side === "white"; });
          board[wb.row][wb.col] = wb;
        }
        // keep the original sessionId so the revived result overwrites the previous loss record
        state = Object.assign({}, state, {
          pieces: pieces, board: board, winner: null, resignedBy: null,
          phase: "selecting", currentPlayer: "white"
        });
        winnerPlayed = false;
        resultSaved = false;       // allow the new result to be saved
        canRevive = false;
        lastScore = null;
        ui.hideGameOver();
        ui.toast("💖 Boss revived to full HP! Fight on!");
        CC.vibrate(25);
        syncCanvasAndHUD();
      },
      onError: function (err) {
        ui.toast("Ad unavailable. Try again later.");
      },
    });
  }

  // ---------- Boot ----------
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
