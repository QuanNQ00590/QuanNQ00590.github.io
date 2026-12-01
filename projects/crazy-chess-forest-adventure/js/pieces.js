// Crazy Chess — Piece definitions, power-ups, constants.
// Exposed on window.CrazyChess namespace.

(function (global) {
  "use strict";

  const BOARD_SIZE = 8;
  const CRAZY_EVENT_INTERVAL = 5;

  // ---------- Piece definitions ----------
  const PIECE_DEFS = {
    grunt: { type: "grunt", name: "Grunt", emoji: "🪖", hp: 30, damage: 15, range: 1, lore: "Foot soldier who got tired of only moving forward.", ability: "Moves 1 square in ANY direction — even backwards!" },
    tank: { type: "tank", name: "Tank", emoji: "🛡️", hp: 80, damage: 20, range: 4, lore: "Heavy armor, slow mind, big punch.", ability: "Moves straight up to 4 squares. Takes 50% less damage (shielded)." },
    jumper: { type: "jumper", name: "Jumper", emoji: "🐎", hp: 40, damage: 25, range: 3, lore: "A caffeinated horse with a grudge.", ability: "Moves in L, T, or + shapes — jumps over anything!" },
    sniper: { type: "sniper", name: "Sniper", emoji: "🏹", hp: 50, damage: 30, range: 4, lore: "Shoots first, asks later. From far away.", ability: "Moves diagonally up to 4 squares. Can attack from range WITHOUT moving!" },
    berserker: { type: "berserker", name: "Berserker", emoji: "⚔️", hp: 60, damage: 25, range: 3, rageThreshold: 3, lore: "Every 3rd strike is a bloodbath.", ability: "Moves any direction up to 3 squares. Every 3rd attack deals DOUBLE damage!" },
    boss: { type: "boss", name: "Boss", emoji: "👑", hp: 100, damage: 40, range: 1, enrageHpPct: 0.3, lore: "The kingpin. Protect him or lose everything.", ability: "Moves 1 square any direction. Below 30% HP → ENRAGES, can move 2 squares!" },
  };

  // ---------- Power-up definitions ----------
  const POWERUP_DEFS = {
    heal: { name: "Heart", emoji: "❤️", description: "Heals the piece that picks it up to full HP.", color: "#ef4444" },
    lightning: { name: "Lightning", emoji: "⚡", description: "Next attack deals 2x damage.", color: "#facc15" },
    shield: { name: "Shield", emoji: "🛡️", description: "Piece becomes invincible for 1 turn.", color: "#22d3ee" },
    bomb: { name: "Bomb", emoji: "💣", description: "Destroys ALL adjacent enemy pieces instantly!", color: "#f97316" },
  };

  // ---------- Initial board setup (row 0 = black back rank, row 7 = white back rank) ----------
  const INITIAL_SETUP = [
    ["tank", "jumper", "sniper", "boss", "berserker", "sniper", "jumper", "tank"],
    ["grunt", "grunt", "grunt", "grunt", "grunt", "grunt", "grunt", "grunt"],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    [null, null, null, null, null, null, null, null],
    ["grunt", "grunt", "grunt", "grunt", "grunt", "grunt", "grunt", "grunt"],
    ["tank", "jumper", "sniper", "berserker", "boss", "sniper", "jumper", "tank"],
  ];

  // ---------- Difficulty info ----------
  const DIFFICULTY_INFO = {
    easy: { label: "Easy", emoji: "🌱", desc: "AI plays mostly random moves", mult: 1 },
    medium: { label: "Medium", emoji: "⚔️", desc: "Greedy tactical AI", mult: 1.5 },
    hard: { label: "Hard", emoji: "🔥", desc: "AI thinks 1 move ahead", mult: 2 },
    expert: { label: "Expert", emoji: "💀", desc: "AI thinks 2 moves ahead — ruthless!", mult: 3 },
  };

  global.CrazyChess = global.CrazyChess || {};
  Object.assign(global.CrazyChess, {
    BOARD_SIZE,
    CRAZY_EVENT_INTERVAL,
    PIECE_DEFS,
    POWERUP_DEFS,
    INITIAL_SETUP,
    DIFFICULTY_INFO,
  });
})(window);
