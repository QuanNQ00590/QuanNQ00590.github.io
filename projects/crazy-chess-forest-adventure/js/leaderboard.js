// Crazy Chess — Score storage (localStorage). Two categories: Computer & 2 Player.
// Results auto-save. No duplicate records for the same game session.

(function (global) {
  "use strict";

  const STORAGE_KEY = "crezy-chess-scores-v2";
  const MAX_ENTRIES = 50;

  function loadAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function saveAll(entries) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); } catch (e) {}
  }

  // Add a result. Uses a sessionId to dedupe — if a result with the same
  // sessionId already exists, it's replaced (so a revived game's loss record
  // is overwritten if the player later wins).
  function addEntry(data) {
    const entries = loadAll();
    const sessionId = data.sessionId;
    const entry = {
      id: sessionId || ("score-" + Date.now() + "-" + Math.floor(Math.random() * 1000)),
      sessionId: sessionId,
      mode: data.mode,
      playerName: data.playerName || "Anonymous",
      winnerName: data.winnerName || data.playerName || "Anonymous",
      loserName: data.loserName || null,
      p1Name: data.p1Name || null,
      p2Name: data.p2Name || null,
      winner: data.winner,
      result: data.result || (data.winner === "white" ? "win" : "loss"),
      turns: Math.max(1, Math.min(999, Number(data.turns) || 1)),
      difficulty: data.difficulty || null,
      piecesLeft: Math.max(0, Math.min(32, Number(data.piecesLeft) || 0)),
      score: Number(data.score) || 0,
      resigned: !!data.resigned,
      createdAt: new Date().toISOString(),
    };

    // dedupe by sessionId: if same session already has a record, replace it
    // (handles revive: loss is temporary, final result replaces it)
    if (sessionId) {
      const idx = entries.findIndex(function (e) { return e.sessionId === sessionId; });
      if (idx !== -1) {
        // keep original createdAt for stability
        entry.createdAt = entries[idx].createdAt;
        entries[idx] = entry;
      } else {
        entries.push(entry);
      }
    } else {
      entries.push(entry);
    }

    entries.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return new Date(a.createdAt) - new Date(b.createdAt);
    });
    saveAll(entries.slice(0, MAX_ENTRIES));
    return entry;
  }

  function getTop(filter, limit) {
    limit = limit || 20;
    let entries = loadAll();
    if (filter && filter !== "all") {
      entries = entries.filter(function (e) { return e.mode === filter; });
    }
    entries.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return new Date(a.createdAt) - new Date(b.createdAt);
    });
    return entries.slice(0, limit);
  }

  // ---------- Total score + stats ----------
  function getStats(mode) {
    const entries = loadAll();
    const filtered = mode ? entries.filter(function (e) { return e.mode === mode; }) : entries;
    let totalScore = 0, wins = 0, losses = 0, totalGames = filtered.length;
    filtered.forEach(function (e) {
      totalScore += e.score || 0;
      if (e.result === "win") wins++; else losses++;
    });
    return { totalScore: totalScore, wins: wins, losses: losses, totalGames: totalGames };
  }

  // ---------- Achievements ----------
  const ACHIEVEMENTS = [
    { id: "first_win",   name: "First Victory",   emoji: "🥇", desc: "Win your first game", check: function (s) { return s.wins >= 1; } },
    { id: "five_wins",   name: "Getting Warm",   emoji: "🔥", desc: "Win 5 games", check: function (s) { return s.wins >= 5; } },
    { id: "ten_wins",    name: "Chess Master",    emoji: "👑", desc: "Win 10 games", check: function (s) { return s.wins >= 10; } },
    { id: "streak_3",    name: "Hat Trick",       emoji: "🎩", desc: "Win 3 in a row", check: function (s, ctx) { return ctx.currentStreak >= 3; } },
    { id: "boss_slayer", name: "Boss Slayer",     emoji: "⚔️", desc: "Win a game with enemy Boss at full HP (no damage taken)", check: function (s, ctx) { return ctx.lastWinBossHpFull; } },
    { id: "speed_run",   name: "Blitzkrieg",      emoji: "⚡", desc: "Win in under 10 turns", check: function (s, ctx) { return ctx.lastWinTurns < 10; } },
    { id: "expert_win",  name: "Expert Crusher",  emoji: "💀", desc: "Beat Expert AI", check: function (s, ctx) { return ctx.lastExpertWin; } },
    { id: " survivor",   name: "Survivor",        emoji: "🛡️", desc: "Win with all pieces alive", check: function (s, ctx) { return ctx.lastWinPiecesLeft >= 16; } },
    { id: "played_10",   name: "Veteran",         emoji: "🎖️", desc: "Play 10 games", check: function (s) { return s.totalGames >= 10; } },
    { id: "played_25",   name: "Dedicated",       emoji: "🏆", desc: "Play 25 games", check: function (s) { return s.totalGames >= 25; } },
  ];

  function getAchievements(ctx) {
    const s = getStats();
    ctx = ctx || {};
    return ACHIEVEMENTS.map(function (a) {
      return { id: a.id, name: a.name, emoji: a.emoji, desc: a.desc, unlocked: a.check(s, ctx) };
    });
  }

  function clearAll() { saveAll([]); }

  global.CrazyChess.leaderboard = {
    addEntry: addEntry,
    getTop: getTop,
    getStats: getStats,
    getAchievements: getAchievements,
    clearAll: clearAll,
  };
})(window);
