// Crazy Chess — Game engine (pure functions on a state object).
// Ported from the TypeScript engine. Exposed on window.CrazyChess.engine.

(function (global) {
  "use strict";

  const CC = global.CrazyChess;
  const BOARD_SIZE = CC.BOARD_SIZE;
  const CRAZY_EVENT_INTERVAL = CC.CRAZY_EVENT_INTERVAL;
  const PIECE_DEFS = CC.PIECE_DEFS;
  const INITIAL_SETUP = CC.INITIAL_SETUP;

  let idCounter = 0;
  const nextId = function (prefix) { return prefix + "-" + (idCounter++); };

  const inBounds = function (r, c) { return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE; };

  function createInitialState(opts) {
    if (typeof opts === "string") opts = { gameMode: opts }; // backwards compat
    opts = opts || {};
    idCounter = 0;
    const board = [];
    const pieces = [];
    for (let r = 0; r < BOARD_SIZE; r++) board.push(new Array(BOARD_SIZE).fill(null));
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const type = INITIAL_SETUP[r][c];
        if (!type) continue;
        const side = r <= 1 ? "black" : "white";
        const def = PIECE_DEFS[type];
        const piece = {
          id: nextId(type), type: type, side: side, row: r, col: c,
          hp: def.hp, maxHp: def.hp, attackCount: 0, hasUsedSpecial: false, statusEffects: [],
        };
        board[r][c] = piece;
        pieces.push(piece);
      }
    }
    return {
      board: board, pieces: pieces,
      currentPlayer: "white", turnCount: 1,
      selectedId: null, validMoves: [],
      powerUps: [], crazyCounter: CRAZY_EVENT_INTERVAL,
      // "computer" → AI controls black; "2player" → both sides are human.
      gameMode: opts.gameMode || "computer",
      p1Name: opts.p1Name || "Player 1",
      p2Name: opts.p2Name || "Player 2",
      sessionId: opts.sessionId || ("session-" + Date.now() + "-" + Math.floor(Math.random() * 10000)),
      resignedBy: null,
      phase: "selecting", winner: null,
      log: [{ turn: 1, side: "white", text: "Battle begins! Make your move, commander.", kind: "info" }],
      pendingAnimation: null, lastKill: null,
    };
  }

  function getPiece(state, id) {
    if (!id) return null;
    return state.pieces.find(function (p) { return p.id === id; }) || null;
  }

  function pieceAt(state, r, c) {
    if (!inBounds(r, c)) return null;
    return state.board[r][c];
  }

  function clonePiece(p) {
    return Object.assign({}, p, { statusEffects: p.statusEffects.map(function (e) { return Object.assign({}, e); }) });
  }

  // ---------- Movement generation ----------
  function generateMoves(state, piece) {
    if (piece.statusEffects.some(function (e) { return e.type === "frozen"; })) return [];
    const moves = [];
    const row = piece.row, col = piece.col, type = piece.type, side = piece.side;

    if (type === "grunt") {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = row + dr, nc = col + dc;
          if (!inBounds(nr, nc)) continue;
          const t = pieceAt(state, nr, nc);
          if (!t) moves.push({ kind: "move", to: { row: nr, col: nc } });
          else if (t.side !== side) moves.push({ kind: "attack", to: { row: nr, col: nc }, targetId: t.id });
        }
      }
    } else if (type === "tank") {
      const dirs = [[0,1],[0,-1],[1,0],[-1,0]];
      dirs.forEach(function (d) {
        for (let step = 1; step <= 4; step++) {
          const nr = row + d[0]*step, nc = col + d[1]*step;
          if (!inBounds(nr, nc)) break;
          const t = pieceAt(state, nr, nc);
          if (!t) moves.push({ kind: "move", to: { row: nr, col: nc } });
          else { if (t.side !== side) moves.push({ kind: "attack", to: { row: nr, col: nc }, targetId: t.id }); break; }
        }
      });
    } else if (type === "sniper") {
      const dirs = [[1,1],[1,-1],[-1,1],[-1,-1]];
      dirs.forEach(function (d) {
        for (let step = 1; step <= 4; step++) {
          const nr = row + d[0]*step, nc = col + d[1]*step;
          if (!inBounds(nr, nc)) break;
          const t = pieceAt(state, nr, nc);
          if (!t) moves.push({ kind: "move", to: { row: nr, col: nc } });
          else { if (t.side !== side) moves.push({ kind: "attack", to: { row: nr, col: nc }, targetId: t.id }); break; }
        }
      });
      // ranged attacks (distance > 1, same diagonal, not already an adjacent attack)
      dirs.forEach(function (d) {
        for (let step = 1; step <= 4; step++) {
          const nr = row + d[0]*step, nc = col + d[1]*step;
          if (!inBounds(nr, nc)) break;
          const t = pieceAt(state, nr, nc);
          if (t) {
            if (t.side !== side) {
              const exists = moves.some(function (m) { return m.to.row === nr && m.to.col === nc && m.kind === "attack"; });
              if (!exists && step > 1) moves.push({ kind: "ranged", to: { row: nr, col: nc }, targetId: t.id });
            }
            break;
          }
        }
      });
    } else if (type === "jumper") {
      const offsets = [
        [-2,-1],[-2,1],[2,-1],[2,1],[-1,-2],[-1,2],[1,-2],[1,2],
        [-1,0],[1,0],[0,-1],[0,1],[-2,0],[2,0],[0,-2],[0,2],
        [-2,-2],[-2,2],[2,-2],[2,2],
      ];
      offsets.forEach(function (o) {
        const nr = row + o[0], nc = col + o[1];
        if (!inBounds(nr, nc)) return;
        const t = pieceAt(state, nr, nc);
        if (!t) moves.push({ kind: "move", to: { row: nr, col: nc } });
        else if (t.side !== side) moves.push({ kind: "attack", to: { row: nr, col: nc }, targetId: t.id });
      });
    } else if (type === "berserker") {
      const dirs = [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
      dirs.forEach(function (d) {
        for (let step = 1; step <= 3; step++) {
          const nr = row + d[0]*step, nc = col + d[1]*step;
          if (!inBounds(nr, nc)) break;
          const t = pieceAt(state, nr, nc);
          if (!t) moves.push({ kind: "move", to: { row: nr, col: nc } });
          else { if (t.side !== side) moves.push({ kind: "attack", to: { row: nr, col: nc }, targetId: t.id }); break; }
        }
      });
    } else if (type === "boss") {
      const def = PIECE_DEFS.boss;
      const enraged = piece.hp / piece.maxHp <= (def.enrageHpPct || 0.3);
      const maxRange = enraged ? 2 : 1;
      for (let dr = -maxRange; dr <= maxRange; dr++) {
        for (let dc = -maxRange; dc <= maxRange; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = row + dr, nc = col + dc;
          if (!inBounds(nr, nc)) continue;
          if (maxRange === 2 && (Math.abs(dr) === 2 || Math.abs(dc) === 2)) {
            const midR = row + Math.sign(dr), midC = col + Math.sign(dc);
            if (inBounds(midR, midC) && pieceAt(state, midR, midC)) continue;
          }
          const t = pieceAt(state, nr, nc);
          if (!t) moves.push({ kind: "move", to: { row: nr, col: nc } });
          else if (t.side !== side) moves.push({ kind: "attack", to: { row: nr, col: nc }, targetId: t.id });
        }
      }
    }
    return moves;
  }

  // ---------- Combat ----------
  function computeDamage(attacker, baseOverride) {
    let dmg = baseOverride != null ? baseOverride : PIECE_DEFS[attacker.type].damage;
    if (attacker.type === "berserker") {
      const threshold = PIECE_DEFS.berserker.rageThreshold || 3;
      if ((attacker.attackCount + 1) % threshold === 0) dmg *= 2;
    }
    if (attacker.statusEffects.some(function (e) { return e.type === "rage"; })) dmg *= 2;
    return Math.round(dmg);
  }

  function effectiveDamageTaken(victim, rawDmg) {
    let dmg = rawDmg;
    if (victim.type === "tank") dmg = Math.round(dmg * 0.5);
    if (victim.statusEffects.some(function (e) { return e.type === "shield"; })) dmg = 0;
    return dmg;
  }

  // ---------- Apply move (returns new state with animation descriptor) ----------
  function applyMove(state, move) {
    const piece = getPiece(state, state.selectedId);
    if (!piece) return state;
    const animId = nextId("anim");

    if (move.kind === "move") {
      const pu = state.powerUps.find(function (p) { return p.row === move.to.row && p.col === move.to.col; });
      return Object.assign({}, state, {
        phase: "animating",
        pendingAnimation: { id: animId, type: "move", pieceId: piece.id, from: { row: piece.row, col: piece.col }, to: move.to, powerUp: pu ? pu.type : undefined },
      });
    }

    const target = getPiece(state, move.targetId || null);
    if (!target) return state;
    const baseDmg = computeDamage(piece);
    const dmg = effectiveDamageTaken(target, baseDmg);
    const willKill = target.hp - dmg <= 0;
    return Object.assign({}, state, {
      phase: "animating",
      pendingAnimation: {
        id: animId, type: move.kind === "ranged" ? "ranged" : "attack",
        pieceId: piece.id, from: { row: piece.row, col: piece.col },
        to: move.kind === "ranged" ? { row: piece.row, col: piece.col } : move.to,
        targetId: target.id, damage: dmg, willKill: willKill,
      },
    });
  }

  // ---------- Finalize move ----------
  function finalizeMove(state) {
    const anim = state.pendingAnimation;
    if (!anim) return state;
    const newPieces = state.pieces.map(clonePiece);
    const newBoard = state.board.map(function (row) { return row.map(function (c) { return c; }); });
    let log = state.log.slice();
    let newPowerUps = state.powerUps;
    const pieceIdx = newPieces.findIndex(function (p) { return p.id === anim.pieceId; });
    if (pieceIdx === -1) return state;
    const piece = newPieces[pieceIdx];
    let lastKill = state.lastKill;

    if (anim.type === "move") {
      newBoard[piece.row][piece.col] = null;
      piece.row = anim.to.row;
      piece.col = anim.to.col;
      newBoard[piece.row][piece.col] = piece;
      const puIdx = newPowerUps.findIndex(function (p) { return p.row === piece.row && p.col === piece.col; });
      if (puIdx !== -1) {
        const pu = newPowerUps[puIdx];
        if (pu.type === "bomb") {
          // detonate adjacent enemies
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              if (dr === 0 && dc === 0) continue;
              const nr = piece.row + dr, nc = piece.col + dc;
              if (!inBounds(nr, nc)) continue;
              const t = newBoard[nr][nc];
              if (t && t.side !== piece.side) {
                newBoard[nr][nc] = null;
                const idx = newPieces.findIndex(function (p) { return p.id === t.id; });
                if (idx !== -1) {
                  lastKill = { attacker: clonePiece(piece), victim: Object.assign({}, t, { hp: 0 }), damage: t.hp, wasRanged: false };
                  log.push({ turn: state.turnCount, side: piece.side, text: "💥 " + PIECE_DEFS[t.type].name + " blown up by BOMB!", kind: "kill" });
                  newPieces.splice(idx, 1);
                }
              }
            }
          }
        } else {
          applyPowerUp(piece, pu.type);
        }
        newPowerUps = newPowerUps.filter(function (p) { return p.id !== pu.id; });
        log.push({ turn: state.turnCount, side: piece.side, text: PIECE_DEFS[piece.type].name + " grabbed " + pu.type.toUpperCase() + " power-up!", kind: "powerup" });
      }
      log.push({ turn: state.turnCount, side: piece.side, text: PIECE_DEFS[piece.type].name + " moved to (" + (piece.row + 1) + "," + (piece.col + 1) + ")", kind: "move" });
    } else if (anim.type === "attack" || anim.type === "ranged") {
      const targetIdx = newPieces.findIndex(function (p) { return p.id === anim.targetId; });
      if (targetIdx !== -1) {
        const target = newPieces[targetIdx];
        const dmg = anim.damage || 0;
        target.hp = Math.max(0, target.hp - dmg);
        piece.attackCount += 1;
        const rageStrike = piece.type === "berserker" && (piece.attackCount % (PIECE_DEFS.berserker.rageThreshold || 3) === 0);
        log.push({
          turn: state.turnCount, side: piece.side,
          text: PIECE_DEFS[piece.type].name + " hit " + PIECE_DEFS[target.type].name + " for " + dmg + "!" + (rageStrike ? " RAGE STRIKE!" : ""),
          kind: "attack",
        });
        if (target.hp <= 0) {
          newBoard[target.row][target.col] = null;
          newPieces.splice(targetIdx, 1);
          lastKill = { attacker: clonePiece(piece), victim: Object.assign({}, target, { hp: 0 }), damage: dmg, wasRanged: anim.type === "ranged" };
          log.push({ turn: state.turnCount, side: piece.side, text: "💀 " + PIECE_DEFS[target.type].name + " DESTROYED by " + PIECE_DEFS[piece.type].name + "!", kind: "kill" });
          if (anim.type === "attack") {
            newBoard[piece.row][piece.col] = null;
            piece.row = anim.to.row;
            piece.col = anim.to.col;
            newBoard[piece.row][piece.col] = piece;
          }
        }
      }
    }

    // tick status effects
    newPieces.forEach(function (p) {
      p.statusEffects = p.statusEffects.map(function (e) { return Object.assign({}, e, { turnsLeft: e.turnsLeft - 1 }); }).filter(function (e) { return e.turnsLeft > 0; });
    });

    // win check
    const whiteBoss = newPieces.find(function (p) { return p.type === "boss" && p.side === "white"; });
    const blackBoss = newPieces.find(function (p) { return p.type === "boss" && p.side === "black"; });
    let winner = null;
    if (!whiteBoss) winner = "black";
    else if (!blackBoss) winner = "white";

    const nextPlayer = winner ? state.currentPlayer : (state.currentPlayer === "white" ? "black" : "white");
    const nextTurn = nextPlayer === "white" ? state.turnCount + 1 : state.turnCount;

    // crazy event counter
    let crazyCounter = state.crazyCounter - 1;
    let pieces = newPieces;
    let powerUps = newPowerUps;
    let board = newBoard;
    // In 2-player mode (no AI), black's turn is also "selecting" (human).
    // The orchestrator decides via `gameMode` ("computer" vs "2player"); the
    // engine defaults to "computer" behaviour (black → aiThinking) but defers
    // to the gameMode set on the state when present.
    const gameMode = state.gameMode || "computer";
    let phase;
    if (winner) phase = "selecting";
    else if (nextPlayer === "white") phase = "selecting";
    else if (gameMode === "2player") phase = "selecting";
    else phase = "aiThinking";
    let triggeredDescription = null;

    if (!winner && nextPlayer === "white" && crazyCounter <= 0) {
      crazyCounter = CRAZY_EVENT_INTERVAL;
      const result = triggerCrazyEvent({ board: board, pieces: pieces, powerUps: powerUps });
      pieces = result.pieces;
      powerUps = result.powerUps;
      board = result.board;
      triggeredDescription = result.event.description;
      phase = "crazyEvent";
      log.push({ turn: nextTurn, side: "white", text: "🌀 CRAZY EVENT: " + triggeredDescription, kind: "event" });
    }

    return Object.assign({}, state, {
      board: board, pieces: pieces, powerUps: powerUps,
      currentPlayer: winner ? state.currentPlayer : nextPlayer,
      turnCount: nextTurn, selectedId: null, validMoves: [],
      crazyCounter: crazyCounter, phase: winner ? "selecting" : phase,
      winner: winner, log: log.slice(-40), pendingAnimation: null, lastKill: lastKill,
    });
  }

  function applyPowerUp(piece, type) {
    if (type === "heal") piece.hp = piece.maxHp;
    else if (type === "lightning") piece.statusEffects.push({ type: "rage", turnsLeft: 1 });
    else if (type === "shield") piece.statusEffects.push({ type: "shield", turnsLeft: 1 });
  }

  function spawnRandomPowerUp(board, powerUps) {
    const types = ["heal", "lightning", "shield", "bomb"];
    for (let attempt = 0; attempt < 30; attempt++) {
      const r = Math.floor(Math.random() * BOARD_SIZE);
      const c = Math.floor(Math.random() * BOARD_SIZE);
      if (!board[r][c] && !powerUps.some(function (p) { return p.row === r && p.col === c; })) {
        powerUps.push({ id: nextId("pu"), type: types[Math.floor(Math.random() * types.length)], row: r, col: c });
        return;
      }
    }
  }

  function triggerCrazyEvent(state) {
    const events = ["earthquake", "powerRain", "swap", "frenzy"];
    const eventType = events[Math.floor(Math.random() * events.length)];
    const board = state.board.map(function (r) { return r.map(function (c) { return c ? clonePiece(c) : null; }); });
    let pieces = state.pieces.map(clonePiece);
    let powerUps = state.powerUps.slice();

    if (eventType === "earthquake") {
      pieces.forEach(function (p) {
        if (Math.random() < 0.3) {
          const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
          const d = dirs[Math.floor(Math.random() * dirs.length)];
          const nr = p.row + d[0], nc = p.col + d[1];
          if (inBounds(nr, nc) && !board[nr][nc]) {
            board[p.row][p.col] = null;
            p.row = nr; p.col = nc;
            board[nr][nc] = p;
          }
        }
      });
      return { pieces: pieces, powerUps: powerUps, board: board, event: { type: "earthquake", description: "EARTHQUAKE! Pieces slide around unpredictably!" } };
    }
    if (eventType === "powerRain") {
      for (let i = 0; i < 3; i++) spawnRandomPowerUp(board, powerUps);
      return { pieces: pieces, powerUps: powerUps, board: board, event: { type: "powerRain", description: "POWER RAIN! 3 power-ups dropped on the battlefield!" } };
    }
    if (eventType === "swap") {
      const white = pieces.filter(function (p) { return p.side === "white" && p.type !== "boss"; });
      const black = pieces.filter(function (p) { return p.side === "black" && p.type !== "boss"; });
      if (white.length && black.length) {
        const w = white[Math.floor(Math.random() * white.length)];
        const b = black[Math.floor(Math.random() * black.length)];
        board[w.row][w.col] = null;
        board[b.row][b.col] = null;
        const wr = w.row, wc = w.col;
        w.row = b.row; w.col = b.col;
        b.row = wr; b.col = wc;
        board[w.row][w.col] = w;
        board[b.row][b.col] = b;
      }
      return { pieces: pieces, powerUps: powerUps, board: board, event: { type: "swap", description: "BODY SWAP! Two pieces switched places!" } };
    }
    pieces.forEach(function (p) { p.statusEffects.push({ type: "rage", turnsLeft: 1 }); });
    return { pieces: pieces, powerUps: powerUps, board: board, event: { type: "frenzy", description: "FRENZY! All pieces deal double damage next strike!" } };
  }

  // ---------- AI ----------
  function chooseAIMove(state, difficulty) {
    difficulty = difficulty || "medium";
    const aiPieces = state.pieces.filter(function (p) { return p.side === state.currentPlayer; });
    const enemyBoss = state.pieces.find(function (p) { return p.type === "boss" && p.side !== state.currentPlayer; });
    const candidates = [];
    aiPieces.forEach(function (p) {
      const moves = generateMoves(state, p);
      moves.forEach(function (m) { candidates.push({ pieceId: p.id, move: m, score: scoreMove(state, p, m, enemyBoss) }); });
    });
    if (candidates.length === 0) return null;

    if (difficulty === "easy") {
      if (Math.random() < 0.65) {
        const r = candidates[Math.floor(Math.random() * candidates.length)];
        return { pieceId: r.pieceId, move: r.move };
      }
    }

    candidates.sort(function (a, b) { return b.score - a.score; });
    if (difficulty === "hard") {
      const top = candidates.slice(0, Math.min(6, candidates.length));
      let chosen = top[0];
      let bestNet = -Infinity;
      for (let i = 0; i < top.length; i++) {
        const danger = evaluateDanger(state, top[i].pieceId, top[i].move);
        const net = top[i].score - danger;
        if (net > bestNet) { bestNet = net; chosen = top[i]; }
      }
      return { pieceId: chosen.pieceId, move: chosen.move };
    }
    if (difficulty === "expert") {
      // 2-ply minimax: for each top candidate, simulate our move then pick the
      // opponent's best reply, and choose the move that maximizes our net gain.
      const top = candidates.slice(0, Math.min(8, candidates.length));
      let chosen = top[0];
      let bestNet = -Infinity;
      for (let i = 0; i < top.length; i++) {
        const net = top[i].score - simulateOpponentReply(state, top[i]);
        if (net > bestNet) { bestNet = net; chosen = top[i]; }
      }
      return { pieceId: chosen.pieceId, move: chosen.move };
    }
    return { pieceId: candidates[0].pieceId, move: candidates[0].move };
  }

  // Simulate the opponent's best reply after our move; returns the score the
  // opponent would gain (which we want to minimize).
  function simulateOpponentReply(state, candidate) {
    const piece = getPiece(state, candidate.pieceId);
    if (!piece) return 0;
    const enemyBoss = state.pieces.find(function (p) { return p.type === "boss" && p.side !== piece.side; });
    // build hypothetical state after our move
    const ourBoard = state.board.map(function (r) { return r.map(function (c) { return c; }); });
    const ourPieces = state.pieces.map(clonePiece);
    const ourPieceIdx = ourPieces.findIndex(function (p) { return p.id === piece.id; });
    if (ourPieceIdx === -1) return 0;
    const mp = ourPieces[ourPieceIdx];
    if (candidate.move.kind === "move") {
      ourBoard[mp.row][mp.col] = null;
      mp.row = candidate.move.to.row; mp.col = candidate.move.to.col;
      ourBoard[mp.row][mp.col] = mp;
    } else if (candidate.move.kind === "attack") {
      const tIdx = ourPieces.findIndex(function (p) { return p.id === candidate.move.targetId; });
      if (tIdx !== -1) {
        const t = ourPieces[tIdx];
        const dmg = effectiveDamageTaken(t, computeDamage(mp));
        t.hp = Math.max(0, t.hp - dmg);
        if (t.hp <= 0) {
          ourBoard[t.row][t.col] = null;
          ourPieces.splice(tIdx, 1);
          ourBoard[mp.row][mp.col] = null;
          mp.row = candidate.move.to.row; mp.col = candidate.move.to.col;
          ourBoard[mp.row][mp.col] = mp;
        }
      }
    } else if (candidate.move.kind === "ranged") {
      const tIdx = ourPieces.findIndex(function (p) { return p.id === candidate.move.targetId; });
      if (tIdx !== -1) {
        const t = ourPieces[tIdx];
        const dmg = effectiveDamageTaken(t, computeDamage(mp));
        t.hp = Math.max(0, t.hp - dmg);
        if (t.hp <= 0) { ourBoard[t.row][t.col] = null; ourPieces.splice(tIdx, 1); }
      }
    }
    const hypoState = Object.assign({}, state, { board: ourBoard, pieces: ourPieces });
    // now opponent's best reply
    const oppPieces = ourPieces.filter(function (p) { return p.side !== piece.side; });
    let bestOpp = 0;
    for (let i = 0; i < oppPieces.length; i++) {
      const moves = generateMoves(hypoState, oppPieces[i]);
      for (let j = 0; j < moves.length; j++) {
        const s = scoreMove(hypoState, oppPieces[i], moves[j], enemyBoss);
        if (s > bestOpp) bestOpp = s;
      }
    }
    return bestOpp;
  }

  function scoreMove(state, p, m, enemyBoss) {
    let score = 0;
    if (m.kind === "attack" || m.kind === "ranged") {
      const target = getPiece(state, m.targetId || null);
      if (target) {
        const dmg = effectiveDamageTaken(target, computeDamage(p));
        score += dmg * 2;
        if (target.hp - dmg <= 0) {
          score += 60;
          if (target.type === "boss") score += 5000;
        }
        score += PIECE_DEFS[target.type].hp * 0.2;
      }
    } else if (m.kind === "move") {
      if (enemyBoss) {
        const dist = Math.abs(m.to.row - enemyBoss.row) + Math.abs(m.to.col - enemyBoss.col);
        score += Math.max(0, 15 - dist);
      }
      const pu = state.powerUps.find(function (pp) { return pp.row === m.to.row && pp.col === m.to.col; });
      if (pu) score += 25;
    }
    score += Math.random() * 3;
    return score;
  }

  function evaluateDanger(state, pieceId, move) {
    const piece = getPiece(state, pieceId);
    if (!piece) return 0;
    const newR = move.kind === "ranged" ? piece.row : move.to.row;
    const newC = move.kind === "ranged" ? piece.col : move.to.col;
    const myValue = PIECE_DEFS[piece.type].hp;
    let danger = 0;
    const enemies = state.pieces.filter(function (e) { return e.side !== piece.side; });
    const fakeState = {
      board: state.board.map(function (r) { return r.map(function (c) { return (c && c.id === piece.id) ? null : c; }); }),
      pieces: state.pieces.filter(function (pp) { return pp.id !== piece.id; }).concat([Object.assign({}, piece, { row: newR, col: newC })]),
    };
    fakeState.board[newR][newC] = Object.assign({}, piece, { row: newR, col: newC });
    enemies.forEach(function (e) {
      const enemyMoves = generateMoves(fakeState, e);
      const hitsUs = enemyMoves.some(function (em) { return (em.kind === "attack" || em.kind === "ranged") && em.to.row === newR && em.to.col === newC; });
      if (hitsUs) {
        const dmg = effectiveDamageTaken(piece, computeDamage(e));
        danger += Math.min(myValue, dmg);
      }
    });
    return danger;
  }

  // ---------- Selection helpers ----------
  function selectPiece(state, id) {
    const piece = getPiece(state, id);
    if (!piece || piece.side !== state.currentPlayer) {
      return Object.assign({}, state, { selectedId: null, validMoves: [] });
    }
    const moves = generateMoves(state, piece);
    return Object.assign({}, state, { selectedId: id, validMoves: moves });
  }

  function deselect(state) {
    return Object.assign({}, state, { selectedId: null, validMoves: [] });
  }

  // ---------- Score computation ----------
  // Losses (including resign) = 0 points. Wins = real score based on difficulty + speed + survival.
  // 2-player games also earn scores for the winner (no difficulty multiplier, base 500).
  function computeScore(winner, turns, piecesLeft, difficulty, gameMode) {
    const won = winner === "white";
    if (!won) return 0; // losses get 0 points
    if (gameMode === "2player") {
      // 2-player: winner gets 500 + speed bonus + survival bonus (no difficulty mult)
      const speedBonus = Math.max(0, 400 - turns * 10);
      const survivalBonus = piecesLeft * 20;
      return Math.round(500 + speedBonus + survivalBonus);
    }
    const mult = CC.DIFFICULTY_INFO[difficulty] ? CC.DIFFICULTY_INFO[difficulty].mult : 1;
    const base = 1000;
    const speedBonus = Math.max(0, 500 - turns * 12);
    const survivalBonus = piecesLeft * 30;
    return Math.round((base + speedBonus + survivalBonus) * mult);
  }

  global.CrazyChess.engine = {
    createInitialState: createInitialState,
    getPiece: getPiece,
    generateMoves: generateMoves,
    computeDamage: computeDamage,
    effectiveDamageTaken: effectiveDamageTaken,
    applyMove: applyMove,
    finalizeMove: finalizeMove,
    chooseAIMove: chooseAIMove,
    selectPiece: selectPiece,
    deselect: deselect,
    computeScore: computeScore,
    spawnRandomPowerUp: spawnRandomPowerUp,
  };
})(window);
