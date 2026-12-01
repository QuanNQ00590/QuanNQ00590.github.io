// Crazy Chess — UI controller. DOM overlays, HUD, modals, rules visuals.

(function (global) {
  "use strict";

  const CC = global.CrazyChess;
  const PIECE_DEFS = CC.PIECE_DEFS;
  const POWERUP_DEFS = CC.POWERUP_DEFS;
  const DIFFICULTY_INFO = CC.DIFFICULTY_INFO;
  const THEMES = CC.THEMES;
  const engine = CC.engine;
  const leaderboard = CC.leaderboard;
  const sfx = CC.sfx;

  // ---------- DOM helpers ----------
  const $ = function (id) { return document.getElementById(id); };
  const el = function (tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };

  // ---------- Screen switching ----------
  function showScreen(name) {
    ["menu", "tutorial", "game"].forEach(function (s) {
      const node = $("screen-" + s);
      if (node) node.classList.toggle("active", s === name);
    });
  }

  // ---------- Toast ----------
  let toastTimer = null;
  function toast(msg) {
    const t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2200);
  }

  // ---------- Compact event notification ----------
  let eventToastTimer = null;
  function showEventToast(text) {
    const t = $("eventToast");
    if (!t) return;
    t.textContent = text;
    t.hidden = false;
    t.classList.remove("event-toast-out");
    // force reflow so animation restarts
    void t.offsetWidth;
    t.classList.add("event-toast-in");
    if (eventToastTimer) clearTimeout(eventToastTimer);
    eventToastTimer = setTimeout(function () {
      t.classList.remove("event-toast-in");
      t.classList.add("event-toast-out");
      setTimeout(function () { t.hidden = true; }, 250);
    }, 1600);
  }

  // ---------- Difficulty UI ----------
  function renderDifficulty() {
    const current = CC.getDifficulty();
    document.querySelectorAll(".diff-card").forEach(function (card) {
      card.classList.toggle("active", card.dataset.difficulty === current);
    });
    const desc = $("difficultyDesc");
    if (desc) desc.textContent = DIFFICULTY_INFO[current].desc;
    const badge = $("diffBadge");
    if (badge) {
      const info = DIFFICULTY_INFO[current];
      badge.textContent = info.emoji + " " + current + " AI";
    }
    document.querySelectorAll("[data-set-difficulty]").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.setDifficulty === current);
      let check = btn.querySelector(".check");
      if (btn.dataset.setDifficulty === current) {
        if (!check) { check = el("span", "check"); check.style.marginLeft = "auto"; btn.appendChild(check); check.textContent = "✓"; }
      } else if (check) { check.remove(); }
    });
  }

  // ---------- Mode UI (2 player / computer) ----------
  let currentMode = "computer";
  let pending2PStart = null; // callback when names submitted
  let p1Name = "Player 1";
  let p2Name = "Player 2";
  function getMode() { return currentMode; }
  function getP1Name() { return p1Name; }
  function getP2Name() { return p2Name; }
  function setMode(mode) {
    if (mode !== "2player" && mode !== "computer") return;
    currentMode = mode;
    document.querySelectorAll(".mode-card").forEach(function (card) {
      card.classList.toggle("active", card.dataset.mode === mode);
    });
    document.querySelectorAll("[data-set-mode]").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.setMode === mode);
      let check = btn.querySelector(".check");
      if (btn.dataset.setMode === mode) {
        if (!check) { check = el("span", "check"); check.style.marginLeft = "auto"; btn.appendChild(check); check.textContent = "✓"; }
      } else if (check) { check.remove(); }
    });
    const wrap = $("difficultyWrap");
    if (wrap) wrap.classList.toggle("hidden-mode", mode !== "computer");
    const modeBadge = $("modeBadge");
    if (modeBadge) modeBadge.textContent = mode === "2player" ? "👥 2 Player" : "🤖 vs Computer";
    const diffBadge = $("diffBadge");
    if (diffBadge) diffBadge.hidden = mode !== "computer";
    // update boss labels
    const bw = $("bossWhiteLabel");
    const bb = $("bossBlackLabel");
    if (bw) bw.textContent = mode === "2player" ? "Player 1" : getUserName();
    if (bb) bb.textContent = mode === "2player" ? "Player 2" : "Enemy Boss";
  }

  // ---------- Name modal (2 player) ----------
  function openNameModal(onStart) {
    pending2PStart = onStart;
    const m = $("nameModal");
    if (!m) { if (onStart) onStart(); return; }
    // prefill P1 with the saved user name, P2 empty
    try {
      const saved1 = localStorage.getItem("crezy-chess-p1");
      const saved2 = localStorage.getItem("crezy-chess-p2");
      $("p1Name").value = saved1 || userName || "";
      $("p2Name").value = saved2 || "";
    } catch (e) {}
    $("nameError").hidden = true;
    m.hidden = false;
    setTimeout(function () {
      // focus P2 if P1 is already filled (from saved user name)
      const p1val = ($("p1Name").value || "").trim();
      if (p1val) $("p2Name").focus();
      else $("p1Name").focus();
    }, 50);
  }
  function closeNameModal() {
    const m = $("nameModal");
    if (m) m.hidden = true;
    pending2PStart = null;
  }
  function confirmNames() {
    const raw1 = ($("p1Name").value || "").trim();
    const raw2 = ($("p2Name").value || "").trim();
    const n1 = raw1.slice(0, 16) || "Player 1";
    const n2 = raw2.slice(0, 16) || "Player 2";
    if (!raw1 || !raw2) {
      const err = $("nameError");
      err.textContent = "⚠️ Please enter both player names.";
      err.hidden = false;
      return false;
    }
    if (n1.toLowerCase() === n2.toLowerCase()) {
      const err = $("nameError");
      err.textContent = "⚠️ Names must be different.";
      err.hidden = false;
      return false;
    }
    p1Name = n1; p2Name = n2;
    try { localStorage.setItem("crezy-chess-p1", n1); localStorage.setItem("crezy-chess-p2", n2); } catch (e) {}
    const cb = pending2PStart;
    closeNameModal();   // nulls pending2PStart
    if (cb) cb();
    return true;
  }

  // ---------- Music + Mute UI ----------
  function renderMusic() {
    const enabled = CC.isMusicEnabled();
    const sm = $("settingsMusic");
    if (sm) {
      const icon = enabled ? "🎵" : "🔇";
      sm.textContent = icon + " Music: " + (enabled ? "On" : "Off");
    }
  }
  function renderMute() {
    const muted = CC.isMuted();
    document.querySelectorAll("#btnMuteGame").forEach(function (b) {
      if (b) b.textContent = muted ? "🔇" : "🔊";
    });
    const sm = $("settingsMute");
    if (sm) {
      const icon = muted ? "🔇" : "🔊";
      sm.textContent = icon + " Sound: " + (muted ? "Off" : "On");
    }
  }

  // ---------- Theme UI ----------
  function renderTheme() {
    const name = CC.getThemeName();
    const theme = CC.getTheme();
    const toggle = $("themeToggle");
    if (toggle) toggle.textContent = name === "light" ? "🌙" : "☀️";
    document.querySelectorAll("[data-set-theme]").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.setTheme === name);
    });
  }

  // ---------- HUD ----------
  function renderHUD(state) {
    if (!state) return;
    const twoPlayer = state.gameMode === "2player";
    const isPlayerTurn = state.currentPlayer === "white";
    const turnBadge = $("turnBadge");
    if (turnBadge) turnBadge.textContent = "Turn " + state.turnCount;
    const turnLabel = $("turnLabel");
    if (turnLabel) {
      if (state.winner) {
        // game over — show "Game Over"
        const winnerName = winnerDisplayName(state);
        turnLabel.textContent = "🏁 " + winnerName + " wins!";
      } else if (state.phase === "animating") turnLabel.textContent = "⚡ Action!";
      else if (state.phase === "crazyEvent") turnLabel.textContent = "🌀 Crazy Event!";
      else if (twoPlayer) {
        const name = state.currentPlayer === "white" ? state.p1Name : state.p2Name;
        turnLabel.textContent = (state.currentPlayer === "white" ? "🔵 " : "🔴 ") + name + "'s turn";
      } else {
        turnLabel.textContent =
          state.phase === "aiThinking" ? "🤖 AI thinking…"
          : isPlayerTurn ? ("🟡 " + getUserName() + "'s turn") : "🤖 AI turn";
      }
    }
    const cc = $("crazyCounter");
    if (cc) cc.textContent = "🌀 " + state.crazyCounter;

    // boss HP
    const whiteBoss = state.pieces.find(function (p) { return p.type === "boss" && p.side === "white"; });
    const blackBoss = state.pieces.find(function (p) { return p.type === "boss" && p.side === "black"; });
    const whiteActive = isPlayerTurn && !state.winner;
    const blackActive = !isPlayerTurn && !state.winner;
    renderBossCard("bossWhite", whiteBoss, whiteActive, "white");
    renderBossCard("bossBlack", blackBoss, blackActive, "black");

    // piece counters — use player names, not hardcoded "You"
    const whiteLabel = twoPlayer ? (state.p1Name || "Player 1") : getUserName();
    const blackLabel = twoPlayer ? (state.p2Name || "Player 2") : "Computer";
    renderPieceCounter("counterWhite", state.pieces.filter(function (p) { return p.side === "white"; }), "white", whiteLabel);
    renderPieceCounter("counterBlack", state.pieces.filter(function (p) { return p.side === "black"; }), "black", blackLabel);

    renderLog(state.log);
  }

  function winnerDisplayName(state) {
    const twoPlayer = state.gameMode === "2player";
    if (twoPlayer) return state.winner === "white" ? (state.p1Name || "Player 1") : (state.p2Name || "Player 2");
    return state.winner === "white" ? getUserName() : "Computer";
  }

  function renderBossCard(containerId, boss, active, side) {
    const container = $(containerId);
    if (!container) return;
    container.classList.toggle("active", !!active);
    const hp = boss ? boss.hp : 0;
    const maxHp = boss ? boss.maxHp : 100;
    const pct = Math.max(0, (hp / maxHp) * 100);
    const lowHp = pct <= 30;
    const nameEl = container.querySelector(".boss-name");
    if (nameEl) {
      const hpSpan = nameEl.querySelector(".boss-hp");
      if (hpSpan) hpSpan.textContent = hp + "/" + maxHp;
    }
    const fill = container.querySelector(".hp-fill");
    if (fill) {
      fill.style.width = pct + "%";
      const theme = CC.getTheme();
      const baseColor = side === "white" ? theme.white : theme.black;
      const glowColor = side === "white" ? theme.whiteGlow : theme.blackGlow;
      fill.style.background = lowHp ? "linear-gradient(90deg,#dc2626,#f97316)" : "linear-gradient(90deg," + baseColor + "," + glowColor + ")";
    }
    let enrageEl = container.querySelector(".boss-enraged");
    if (lowHp && hp > 0) {
      if (!enrageEl) { enrageEl = el("div", "boss-enraged"); enrageEl.textContent = "⚠️ Enraged!"; container.appendChild(enrageEl); }
    } else if (enrageEl) { enrageEl.remove(); }
  }

  function renderPieceCounter(containerId, pieces, side, label) {
    const container = $(containerId);
    if (!container) return;
    const counts = {};
    pieces.forEach(function (p) { counts[p.type] = (counts[p.type] || 0) + 1; });
    const order = ["boss", "berserker", "tank", "sniper", "jumper", "grunt"];
    const theme = CC.getTheme();
    const color = side === "white" ? theme.white : theme.black;
    let html = '<div class="counter-title">' + escapeHtml(label) + '</div><div class="counter-grid">';
    order.forEach(function (t) {
      const def = PIECE_DEFS[t];
      const n = counts[t] || 0;
      const bg = n > 0 ? ("background:" + color + "22;opacity:1;") : "background:transparent;opacity:0.3;";
      html += '<div class="counter-chip" style="' + bg + '" title="' + def.name + '"><span>' + def.emoji + '</span><span class="count">' + n + '</span></div>';
    });
    html += '</div>';
    container.innerHTML = html;
  }

  function renderLog(log) {
    const list = $("battleLog");
    if (!list) return;
    const recent = log.slice(-20).reverse();
    list.innerHTML = recent.map(function (entry) {
      let color = "var(--text-muted)";
      if (entry.kind === "kill") color = "var(--danger)";
      else if (entry.kind === "attack") color = "#fb923c";
      else if (entry.kind === "event") color = "var(--purple)";
      else if (entry.kind === "powerup") color = "var(--success)";
      else if (entry.side === "white") color = "var(--accent-2)";
      return '<div class="log-entry" style="color:' + color + '"><span class="log-turn">T' + entry.turn + '</span> · ' + escapeHtml(entry.text) + '</div>';
    }).join("");
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ---------- Turn hint (dynamic, no hardcoded colors) ----------
  function renderTurnHint(state, killActive) {
    const hint = $("turnHint");
    if (!hint) return;
    if (state.winner) { hint.hidden = true; return; }
    const twoPlayer = state.gameMode === "2player";
    const humanSide = twoPlayer ? state.currentPlayer : "white";
    const isHumanTurn = state.currentPlayer === humanSide && state.phase === "selecting";
    if (killActive || !isHumanTurn) { hint.hidden = true; return; }
    hint.hidden = false;
    const name = twoPlayer ? (state.currentPlayer === "white" ? (state.p1Name || "Player 1") : (state.p2Name || "Player 2")) : "Your";
    if (state.selectedId) {
      hint.textContent = "Green = move · Red ring = attack · click again to deselect";
      hint.style.borderColor = "var(--success)"; hint.style.color = "#ffffff";
    } else {
      hint.textContent = "Click " + name + (twoPlayer ? "'s piece to begin" : " pieces to begin");
      hint.style.borderColor = "var(--gold)"; hint.style.color = "var(--gold-bright)";
    }
  }

  // ---------- Crazy banner (MINIMAL — compact toast only, no big center overlay) ----------
  let crazyTimer = null;
  function showCrazyBanner(description) {
    // Shorten the description for the compact toast
    let short = description;
    if (description.indexOf("EARTHQUAKE") !== -1) short = "💥 Earthquake!";
    else if (description.indexOf("POWER RAIN") !== -1) short = "🎁 Power Rain!";
    else if (description.indexOf("BODY SWAP") !== -1) short = "🔄 Body Swap!";
    else if (description.indexOf("FRENZY") !== -1) short = "⚡ Frenzy!";
    showEventToast(short);
    // keep the old banner element hidden (no big overlay)
    const banner = $("crazyBanner");
    if (banner) banner.hidden = true;
  }

  // ---------- Kill overlay ----------
  let killTimerA = null, killTimerB = null, killTimerC = null;
  function showKillOverlay(kill) {
    const overlay = $("killOverlay");
    if (!overlay || !kill) return;
    const attackerDef = PIECE_DEFS[kill.attacker.type];
    const victimDef = PIECE_DEFS[kill.victim.type];
    $("killAttackerEmoji").textContent = attackerDef.emoji;
    $("killAttackerName").textContent = attackerDef.name;
    $("killVictimEmoji").textContent = victimDef.emoji;
    $("killVictimName").textContent = victimDef.name;
    $("killDamage").textContent = "-" + kill.damage + " HP";
    $("killBanner").textContent = kill.wasRanged ? "Long-Range K.O.!" : "K.O.!";
    const ko = $("killKoText");
    const attacker = overlay.querySelector(".kill-attacker");
    const victim = overlay.querySelector(".kill-victim");
    const flash = overlay.querySelector(".kill-flash");
    const ring = overlay.querySelector(".kill-ring");
    const ring2 = overlay.querySelector(".kill-ring-2");

    attacker.className = "kill-piece kill-attacker";
    victim.className = "kill-piece kill-victim";
    flash.className = "kill-flash";
    ko.className = "kill-ko";
    ring.className = "kill-ring";
    ring2.className = "kill-ring kill-ring-2";
    buildKillParticles();

    overlay.hidden = false;
    if (killTimerA) clearTimeout(killTimerA);
    if (killTimerB) clearTimeout(killTimerB);
    if (killTimerC) clearTimeout(killTimerC);
    killTimerA = setTimeout(function () {
      attacker.classList.add("clash");
      victim.classList.add("clash");
      flash.classList.add("clash");
      ring.classList.add("run");
      ring2.classList.add("run");
      ko.classList.add("show");
    }, 250);
    killTimerB = setTimeout(function () {
      attacker.classList.remove("clash"); attacker.classList.add("outro");
      victim.classList.remove("clash"); victim.classList.add("outro");
      flash.classList.remove("clash");
    }, 2000);
    killTimerC = setTimeout(function () { overlay.hidden = true; }, 2500);
  }

  function buildKillParticles() {
    const container = $("killDust");
    if (!container) return;
    container.innerHTML = "";
    const theme = CC.getTheme();
    for (let i = 0; i < 30; i++) {
      const angle = (i / 30) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 70 + Math.random() * 220;
      const size = 8 + Math.random() * 18;
      const p = el("span", "dust-particle");
      p.style.width = size + "px"; p.style.height = size + "px";
      p.style.background = theme.dust[i % theme.dust.length];
      p.style.left = Math.cos(angle) * dist + "px";
      p.style.top = Math.sin(angle) * dist + "px";
      p.style.animation = "dust-fly " + (0.8 + Math.random() * 0.6) + "s ease-out " + (Math.random() * 0.15) + "s forwards";
      container.appendChild(p);
    }
    for (let i = 0; i < 20; i++) {
      const p = el("span", "spark-particle");
      p.style.width = "4px"; p.style.height = "4px";
      p.style.background = Math.random() > 0.5 ? "#fbbf24" : "#f97316";
      p.style.left = (50 + (Math.random() - 0.5) * 30) + "%";
      p.style.top = (50 + (Math.random() - 0.5) * 30) + "%";
      p.style.setProperty("--dx", ((Math.random() - 0.5) * 60) + "vw");
      p.style.setProperty("--dy", ((Math.random() - 0.5) * 60) + "vh");
      p.style.animation = "spark-fly 0.6s ease-out " + (Math.random() * 0.2) + "s forwards";
      container.appendChild(p);
    }
  }

  // ---------- Game over screen ----------
  function showGameOver(state, lastScore, canRevive, onRevive) {
    const go = $("gameOver");
    if (!go) return;
    const won = state.winner === "white";
    const twoPlayer = state.gameMode === "2player";
    const resigned = !!state.resignedBy;
    go.classList.toggle("won", won);
    go.classList.toggle("lost", !won);
    const card = $("gameOverCard");
    card.classList.toggle("lost", !won);
    $("gameOverIcon").textContent = won ? "🏆" : "💀";
    const title = $("gameOverTitle");
    title.textContent = won ? "Victory!" : (resigned ? "Resigned!" : "Defeated");

    const winnerName = winnerDisplayName(state);
    const userN = getUserName();
    const loserName = state.winner === "white"
      ? (twoPlayer ? (state.p2Name || "Player 2") : "Computer")
      : (twoPlayer ? (state.p1Name || "Player 1") : userN);
    if (resigned) {
      $("gameOverMsg").textContent = loserName + " resigned. " + winnerName + " wins!";
    } else if (twoPlayer) {
      $("gameOverMsg").textContent = winnerName + " crushed the enemy Boss!";
    } else {
      $("gameOverMsg").textContent = won
        ? userN + " crushed the enemy Boss. The crown is yours!"
        : "Your Boss has fallen. The AI reigns supreme... for now.";
    }

    const stats = $("gameOverStats");
    if (lastScore && !twoPlayer) {
      stats.innerHTML =
        '<div><div class="go-stat-value score">' + lastScore.score.toLocaleString() + '</div><div class="go-stat-label">Score</div></div>' +
        '<div><div class="go-stat-value">' + lastScore.turns + '</div><div class="go-stat-label">Turns</div></div>' +
        '<div><div class="go-stat-value">' + lastScore.piecesLeft + '</div><div class="go-stat-label">Pieces Left</div></div>';
      stats.hidden = false;
    } else {
      stats.hidden = true;
    }

    // revive button: only computer mode losses (not resign)
    const reviveBtn = $("btnReviveAd");
    const lbBtn = $("btnViewLeaderboardGO");
    if (twoPlayer || resigned) {
      reviveBtn.hidden = true;
    } else {
      reviveBtn.hidden = !canRevive;
      reviveBtn.onclick = onRevive;
    }
    lbBtn.hidden = false;
    go.hidden = false;
  }

  function hideGameOver() {
    const go = $("gameOver");
    if (go) go.hidden = true;
  }

  // ---------- Mini-board renderer for rules ----------
  // Renders an 8x8 (or custom size) grid showing a piece + highlighted moves.
  function miniBoard(pieceType, pieceRow, pieceCol, highlights, opts) {
    opts = opts || {};
    const size = opts.size || 8;
    let html = '<div class="mini-board">';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const isLight = (r + c) % 2 === 0;
        let content = "";
        let cls = "mini-cell " + (isLight ? "mc-light" : "mc-dark");
        if (r === pieceRow && c === pieceCol) {
          content = PIECE_DEFS[pieceType].emoji;
          cls += " mc-piece";
        } else {
          const hl = highlights.find(function (h) { return h.row === r && h.col === c; });
          if (hl) {
            cls += " mc-" + hl.type; // 'move' | 'attack' | 'ranged'
            if (hl.type === "attack" || hl.type === "ranged") content = "✕";
          }
        }
        html += '<div class="' + cls + '">' + content + '</div>';
      }
    }
    html += '</div>';
    return html;
  }

  // Build highlights for a piece based on ACTUAL engine movement rules.
  function buildHighlights(pieceType) {
    // create a temporary state with just that piece on an empty board at center (3,3) or (4,4)
    const BOARD = CC.BOARD_SIZE;
    const center = Math.floor(BOARD / 2) - 1; // 3
    const piece = { id: "demo-" + pieceType, type: pieceType, side: "white", row: center, col: center, hp: 100, maxHp: 100, attackCount: 0, hasUsedSpecial: false, statusEffects: [] };
    const board = [];
    for (let r = 0; r < BOARD; r++) board.push(new Array(BOARD).fill(null));
    board[center][center] = piece;
    const demoState = { board: board, pieces: [piece], currentPlayer: "white", gameMode: "computer" };
    const moves = engine.generateMoves(demoState, piece);
    // map to highlights
    return moves.map(function (m) {
      return { row: m.to.row, col: m.to.col, type: m.kind === "ranged" ? "ranged" : (m.kind === "attack" ? "attack" : "move") };
    });
  }

  // ---------- Rules / How to Play modal (with visual movement demos) ----------
  function buildRulesBody() {
    const body = $("rulesBody");
    if (!body) return;
    let html = "";

    html += '<div class="modal-section"><h3>🎯 Goal</h3><p>Destroy the enemy <b>Boss</b> (👑). The Boss has 100 HP. When it hits 0, you win! Normal chess checkmate rules do NOT apply — this is all-out war.</p></div>';

    html += '<div class="modal-section"><h3>🟢 How to Move</h3><p>Click your piece, then click a highlighted square. <b>Green dots</b> = move there. <b>Red rings</b> = attack an enemy. Click the same piece again to deselect.</p></div>';

    html += '<div class="modal-section"><h3>⚔️ Pieces &amp; Movement</h3>';
    html += '<p class="rules-hint">Each piece moves differently. Here are visual demonstrations — <span class="mc-dot mc-move-inline"></span> move · <span class="mc-dot mc-attack-inline"></span> attack · <span class="mc-dot mc-ranged-inline"></span> ranged attack.</p>';
    const pieceOrder = ["grunt", "tank", "jumper", "sniper", "berserker", "boss"];
    pieceOrder.forEach(function (t) {
      const def = PIECE_DEFS[t];
      const hl = buildHighlights(t);
      const center = Math.floor(CC.BOARD_SIZE / 2) - 1;
      html += '<div class="piece-demo">';
      html += '<div class="piece-demo-info"><div class="piece-demo-emoji">' + def.emoji + '</div><div><div class="piece-demo-name">' + def.name + '</div><div class="piece-demo-tags"><span class="tag">' + def.hp + ' HP</span><span class="tag">' + def.damage + ' DMG</span></div></div></div>';
      html += '<div class="piece-demo-board">' + miniBoard(t, center, center, hl) + '</div>';
      html += '<div class="piece-demo-text"><b>Ability:</b> ' + def.ability + '</div>';
      html += '</div>';
    });
    html += '</div>';

    html += '<div class="modal-section"><h3>🎁 Power-ups</h3><div class="powerup-grid">';
    Object.entries(POWERUP_DEFS).forEach(function (pair) {
      const v = pair[1];
      html += '<div class="powerup-item"><span class="pu-emoji">' + v.emoji + '</span><div><div class="pu-name">' + v.name + '</div><div class="pu-desc">' + v.description + '</div></div></div>';
    });
    html += '</div></div>';

    html += '<div class="modal-section"><h3>🌀 Crazy Events</h3><p>Every <b>5 turns</b>, a random crazy event shakes up the battlefield:</p><ul><li><b>Earthquake</b> — pieces slide around unpredictably.</li><li><b>Power Rain</b> — 3 power-ups drop onto the board.</li><li><b>Body Swap</b> — two pieces switch sides of the board.</li><li><b>Frenzy</b> — every piece deals double damage on its next strike.</li></ul></div>';

    html += '<div class="modal-section"><h3>💀 K.O. Mechanics</h3><p>When a piece\'s HP reaches 0, it is destroyed — and a short <b>dust-flying fight scene</b> plays. The winning piece becomes highlighted and pulses with victory.</p></div>';

    html += '<div class="modal-section"><h3>👥 Game Modes</h3><ul><li><b>2 Player</b> — two players take turns on the same device. Enter both names to start. Results auto-save to the Score Board.</li><li><b>vs Computer</b> — play against the AI. Choose your difficulty. Results auto-save. If you lose, you can watch a rewarded ad to revive your Boss to full HP and keep fighting.</li></ul></div>';

    html += '<div class="modal-section"><h3>🤖 Difficulty (Computer mode)</h3><ul><li><b>Easy 🌱</b> — AI plays mostly random moves. Great for learning. (×1 score)</li><li><b>Medium ⚔️</b> — greedy tactical AI (default). (×1.5 score)</li><li><b>Hard 🔥</b> — AI looks one move ahead. (×2 score)</li><li><b>Expert 💀</b> — AI thinks 2 moves ahead — ruthless! (×3 score)</li></ul></div>';

    html += '<div class="modal-section"><h3>🏆 Winning &amp; Losing</h3><p>You <b>win</b> when the enemy Boss is destroyed. You <b>lose</b> when your Boss is destroyed — or if you <b>resign</b> (🏳️ button). In Computer mode, a loss can be undone once by watching a rewarded ad, reviving your Boss to 100% HP.</p></div>';

    body.innerHTML = html;
  }

  // ---------- Leaderboard modal (2 categories) ----------
  function renderLeaderboard(filter) {
    const body = $("leaderboardBody");
    if (!body) return;
    const entries = leaderboard.getTop(filter, 20);
    if (entries.length === 0) {
      body.innerHTML = '<div class="lb-empty">No scores yet. Play a game to get on the board!</div>';
      return;
    }
    let html = '<div class="lb-list">';
    entries.forEach(function (e, i) {
      const rankClass = i === 0 ? "r1" : i < 3 ? "r" + (i + 1) : "rN";
      const itemClass = i === 0 ? "lb-item lb-top1" : i < 3 ? "lb-item lb-top3" : "lb-item";
      const date = new Date(e.createdAt).toLocaleDateString();
      const win = e.result === "win";
      let winnerName;
      let matchup;
      if (e.mode === "2player") {
        // show "Winner: X" clearly
        winnerName = win ? (e.winnerName || e.p1Name || "P1") : (e.winnerName || e.p2Name || "P2");
        matchup = '<span class="lb-winner">' + escapeHtml(winnerName) + '</span> <span class="lb-vs">beat</span> <span class="lb-loser">' + escapeHtml(e.loserName || (e.winner === "white" ? e.p2Name : e.p1Name) || "P2") + '</span>';
      } else {
        winnerName = e.winnerName || (win ? "You" : "Computer");
        matchup = '<span class="lb-winner">' + escapeHtml(winnerName) + '</span>';
      }
      let diffBadge = "";
      if (e.mode === "computer" && e.difficulty) {
        diffBadge = '<span class="lb-diff ' + e.difficulty + '">' + e.difficulty + '</span>';
      }
      html += '<div class="' + itemClass + '">';
      html += '<div class="lb-rank ' + rankClass + '">' + (i + 1) + '</div>';
      html += '<div class="lb-info"><div class="lb-name-row">' + matchup + (win ? '<span title="Won">🏆</span>' : '<span title="Lost">💀</span>') + diffBadge + '</div><div class="lb-meta">' + (e.resigned ? 'Resigned · ' : '') + 'Turn ' + e.turns + ' · ' + e.piecesLeft + ' pieces · ' + date + '</div></div>';
      html += '<div class="lb-score"><div class="lb-score-value">' + e.score.toLocaleString() + '</div><div class="lb-score-label">score</div></div>';
      html += '</div>';
    });
    html += '</div>';
    body.innerHTML = html;
  }

  // ---------- Tutorial (How to Play steps) ----------
  const TUTORIAL_STEPS = [
    { title: "Welcome to Crazy Chess 🔥", body: '<div class="tip">💡 <b>Quick tip:</b> Click your piece to see its valid moves. Green dots = move, red rings = attack.</div>' },
    { title: "Grunt 🪖 — moves ANY direction", body: '<p>The Grunt moves <b>1 square in ANY direction</b> — forward, sideways, diagonal, even backward!</p>' + miniBoard("grunt", 3, 3, buildHighlights("grunt")) + '<p>HP 30 · Damage 15 — fragile but flexible.</p>' },
    { title: "Tank 🛡️ — straight lines + shield", body: '<p>The Tank moves <b>straight up to 4 squares</b> and takes <b>50% less damage</b>.</p>' + miniBoard("tank", 3, 3, buildHighlights("tank")) + '<p>HP 80 · Damage 20 — shielded.</p>' },
    { title: "Jumper 🐎 — L, T, + shapes!", body: '<p>The Jumper does <b>L, T, AND +</b> shapes, plus diagonal hops. Jumps over <b>anything</b>.</p>' + miniBoard("jumper", 3, 3, buildHighlights("jumper")) + '<p>HP 40 · Damage 25 — high mobility.</p>' },
    { title: "Sniper 🏹 — shoot from range!", body: '<div class="tip">💡 Red rings far away are <b>ranged shots</b> — the Sniper stays put and fires.</div>' + miniBoard("sniper", 3, 3, buildHighlights("sniper")) + '<p>HP 50 · Damage 30 — deadliest hitter.</p>' },
    { title: "Berserker ⚔️ — rage meter", body: '<p>Moves any direction up to 3 squares. Every <b>3rd attack</b> = <b>RAGE STRIKE</b> (double damage!).</p>' + miniBoard("berserker", 3, 3, buildHighlights("berserker")) + '<p>HP 60 · Damage 25 (×2 on rage).</p>' },
    { title: "Boss 👑 — your king", body: '<p>Moves 1 square any direction. Below 30% HP → <b>ENRAGES</b> (can move 2 squares!).</p>' + miniBoard("boss", 3, 3, buildHighlights("boss")) + '<div class="tip">⚠️ <b>Lose your Boss = lose the game.</b></div>' },
    { title: "Power-ups 🎁 & Crazy Events 🌀", body: '<p>Grab glowing tiles for power-ups. Every <b>5 turns</b>, a <b>Crazy Event</b> triggers — earthquake, power rain, body swap, or frenzy. Always expect chaos!</p>' },
    { title: "K.O. 💥 & Winning 🏆", body: '<div class="tip">🎯 <b>Goal:</b> Reduce the enemy Boss HP to 0 to win. When a piece is destroyed, a short dust-flying fight scene plays.</div>' },
    { title: "Ready, Commander? 🚀", body: '<ul><li>Click your piece → see valid moves</li><li>Green dot = move, Red ring = attack</li><li>Grab power-ups, survive crazy events</li><li>Destroy the enemy 👑 Boss to win!</li></ul><div class="tip">📺 <b>Pro tip:</b> In Computer mode, if you lose you can watch a rewarded ad to revive your Boss to full HP!</div>' },
  ];

  let tutorialStep = 0;
  function renderTutorial() {
    const step = TUTORIAL_STEPS[tutorialStep];
    $("tutorialTitle").textContent = step.title;
    $("tutorialBody").innerHTML = step.body;
    $("tutorialStepLabel").textContent = "How to Play · Step " + (tutorialStep + 1) + "/" + TUTORIAL_STEPS.length;
    $("tutorialProgress").style.width = (((tutorialStep + 1) / TUTORIAL_STEPS.length) * 100) + "%";
    $("btnTutorialBack").disabled = tutorialStep === 0;
    const nextBtn = $("btnTutorialNext");
    nextBtn.textContent = tutorialStep === TUTORIAL_STEPS.length - 1 ? "Play Now →" : "Next →";
    const dots = $("tutorialDots");
    dots.innerHTML = "";
    TUTORIAL_STEPS.forEach(function (_, i) {
      const b = document.createElement("button");
      if (i === tutorialStep) b.classList.add("active");
      else if (i < tutorialStep) b.classList.add("visited");
      b.onclick = function () { tutorialStep = i; renderTutorial(); };
      dots.appendChild(b);
    });
    const pieces = $("tutorialPieces");
    pieces.innerHTML = "";
    ["grunt", "tank", "jumper", "sniper", "berserker", "boss"].forEach(function (t) {
      const def = PIECE_DEFS[t];
      const card = el("div", "tp-card");
      card.innerHTML = '<span class="tp-emoji">' + def.emoji + '</span><span class="tp-name">' + def.name + '</span>';
      pieces.appendChild(card);
    });
  }

  function tutorialNext() {
    if (tutorialStep < TUTORIAL_STEPS.length - 1) { tutorialStep++; renderTutorial(); return null; }
    return "done";
  }
  function tutorialBack() { if (tutorialStep > 0) { tutorialStep--; renderTutorial(); } }
  function tutorialReset() { tutorialStep = 0; renderTutorial(); }

  // ---------- User name management ----------
  const USER_NAME_STORAGE = "crazy-chess-username";
  let userName = "";

  function getUserName() { return userName || "Player"; }
  function setUserName(name) { userName = name; try { localStorage.setItem(USER_NAME_STORAGE, name); } catch (e) {} }

  function initUserName() {
    try {
      const saved = localStorage.getItem(USER_NAME_STORAGE);
      if (saved && saved.trim()) userName = saved.trim();
    } catch (e) {}
  }

  function hasUserName() { return !!userName; }

  function openUserNameModal() {
    const m = $("userNameModal");
    if (!m) return;
    const input = $("userNameInput");
    if (input && userName) input.value = userName;
    $("userNameError").hidden = true;
    m.hidden = false;
    setTimeout(function () { if (input) input.focus(); }, 50);
  }

  function closeUserNameModal() { const m = $("userNameModal"); if (m) m.hidden = true; }

  function confirmUserName() {
    const raw = ($("userNameInput").value || "").trim();
    if (!raw) {
      const err = $("userNameError");
      err.textContent = "⚠️ Please enter your name.";
      err.hidden = false;
      return false;
    }
    const name = raw.slice(0, 16);
    setUserName(name);
    closeUserNameModal();
    renderWelcomeMsg();
    renderMenuStats();
    return true;
  }

  function renderWelcomeMsg() {
    const el = $("welcomeMsg");
    if (!el) return;
    if (userName) {
      el.textContent = "👋 Welcome, " + userName + "!";
      el.hidden = false;
    } else {
      el.hidden = true;
    }
  }

  // ---------- Menu stats bar ----------
  function renderMenuStats() {
    const bar = $("menuStats");
    if (!bar) return;
    const stats = leaderboard.getStats();
    bar.innerHTML =
      '<div class="menu-stat-item"><div class="menu-stat-value">' + stats.totalScore.toLocaleString() + '</div><div class="menu-stat-label">Total Score</div></div>' +
      '<div class="menu-stat-item"><div class="menu-stat-value">' + stats.wins + '</div><div class="menu-stat-label">Wins</div></div>' +
      '<div class="menu-stat-item"><div class="menu-stat-value">' + stats.totalGames + '</div><div class="menu-stat-label">Games</div></div>';
  }

  // ---------- Achievements modal ----------
  function renderAchievements(ctx) {
    const body = $("achievementsBody");
    if (!body) return;
    const list = leaderboard.getAchievements(ctx);
    const unlocked = list.filter(function (a) { return a.unlocked; }).length;
    let html = '<div class="ach-summary">Unlocked: <b>' + unlocked + '</b> / ' + list.length + '</div>';
    html += '<div class="ach-grid">';
    list.forEach(function (a) {
      html += '<div class="ach-card ' + (a.unlocked ? "unlocked" : "locked") + '">';
      html += '<span class="ach-emoji">' + a.emoji + '</span>';
      html += '<div class="ach-name">' + a.name + '</div>';
      html += '<div class="ach-desc">' + a.desc + '</div>';
      html += '<div class="ach-status">' + (a.unlocked ? "✓ Unlocked" : "Locked") + '</div>';
      html += '</div>';
    });
    html += '</div>';
    body.innerHTML = html;
  }

  function openAchievements(ctx) {
    renderAchievements(ctx);
    $("achievementsModal").hidden = false;
  }

  // ---------- Settings modal ----------
  function openSettings() { const m = $("settingsModal"); if (m) m.hidden = false; }
  function closeSettings() { const m = $("settingsModal"); if (m) m.hidden = true; }
  function toggleSettings(show) {
    const m = $("settingsModal");
    if (!m) return;
    if (show === undefined) m.hidden = !m.hidden;
    else m.hidden = !show;
  }
  function renderModeInSettings() { /* no-op: settings no longer has mode/difficulty */ }

  // export
  global.CrazyChess.ui = {
    showScreen: showScreen,
    toast: toast,
    showEventToast: showEventToast,
    renderDifficulty: renderDifficulty,
    renderMute: renderMute,
    renderMusic: renderMusic,
    renderTheme: renderTheme,
    renderMenuStats: renderMenuStats,
    renderAchievements: renderAchievements,
    openAchievements: openAchievements,
    getUserName: getUserName,
    setUserName: setUserName,
    initUserName: initUserName,
    hasUserName: hasUserName,
    openUserNameModal: openUserNameModal,
    closeUserNameModal: closeUserNameModal,
    confirmUserName: confirmUserName,
    renderWelcomeMsg: renderWelcomeMsg,
    getMode: getMode,
    setMode: setMode,
    getP1Name: getP1Name,
    getP2Name: getP2Name,
    openNameModal: openNameModal,
    closeNameModal: closeNameModal,
    confirmNames: confirmNames,
    renderHUD: renderHUD,
    renderTurnHint: renderTurnHint,
    showCrazyBanner: showCrazyBanner,
    showKillOverlay: showKillOverlay,
    showGameOver: showGameOver,
    hideGameOver: hideGameOver,
    buildRulesBody: buildRulesBody,
    renderLeaderboard: renderLeaderboard,
    renderTutorial: renderTutorial,
    tutorialNext: tutorialNext,
    tutorialBack: tutorialBack,
    tutorialReset: tutorialReset,
    openSettings: openSettings,
    closeSettings: closeSettings,
    toggleSettings: toggleSettings,
    renderModeInSettings: renderModeInSettings,
    $: $,
  };
})(window);
