/*
 * Dude vs Winter — global configuration.
 * Everything is attached to window.DVW.CONFIG.
 *
 * Conventions:
 * - Costs are { wood, stone, goldfish }; zeroes are explicit.
 * - Campfire upgradeCost is the price to REACH that level (level 1 is the starting fire).
 * - Upgrade bonuses are additive increments. Fractional bonuses are fractions of the
 *   base value: gatherSpeed 0.15 = +15% gather speed; warmthDrainReduction 0.15 = 15% slower warmth loss.
 * - Enemy and fishing drop chances/weights are in the 0..1 / relative-weight form; fishing weights sum to 100.
 */
(function () {
  'use strict';

  window.DVW = window.DVW || {};

  window.DVW.CONFIG = {
    /* ---------------------------------------------------------------- World */
    WORLD_WIDTH: 2400,
    WORLD_HEIGHT: 2400,
    CENTER_X: 1200,
    CENTER_Y: 1200,
    TILE_SIZE: 48,
    DAY_DURATION: 90,
    NIGHT_DURATION: 60,
    BLOOD_MOON_INTERVAL: 3,

    /* --------------------------------------------------------------- Player */
    PLAYER: {
      speed: 210,
      maxHp: 100,
      maxWarmth: 100,
      maxHunger: 100,
      interactRange: 72,
      gatherRange: 64,
      attackRange: 72
    },

    /* ------------------------------------------------------------- Campfire */
    CAMPFIRE_LEVELS: {
      1: {
        level: 1,
        maxFuel: 100,
        warmthRadius: 150,
        lightRadius: 220,
        upgradeCost: { wood: 0, stone: 0 }
      },
      2: {
        level: 2,
        maxFuel: 160,
        warmthRadius: 200,
        lightRadius: 290,
        upgradeCost: { wood: 6, stone: 3 }
      },
      3: {
        level: 3,
        maxFuel: 240,
        warmthRadius: 260,
        lightRadius: 360,
        upgradeCost: { wood: 12, stone: 8 }
      },
      4: {
        level: 4,
        maxFuel: 340,
        warmthRadius: 320,
        lightRadius: 440,
        upgradeCost: { wood: 20, stone: 14 }
      }
    },

    /* ------------------------------------------------------------ Buildings */
    BUILDINGS: {
      fence: {
        id: 'fence',
        name: 'Fence',
        description: 'Light wooden barricade. Cheap, rotatable and quick to place.',
        cost: { wood: 4, stone: 0, goldfish: 0 },
        hp: 90,
        w: 48,
        h: 22,
        rotatable: true,
        passableByPlayer: false
      },
      stone_wall: {
        id: 'stone_wall',
        name: 'Stone Wall',
        description: 'Sturdy stone wall that holds back predators far longer than a fence.',
        cost: { wood: 0, stone: 5, goldfish: 0 },
        hp: 220,
        w: 48,
        h: 26,
        rotatable: true,
        passableByPlayer: false
      },
      gate: {
        id: 'gate',
        name: 'Gate',
        description: 'Reinforced gate. Players can pass through it while it holds the line.',
        cost: { wood: 6, stone: 2, goldfish: 0 },
        hp: 120,
        w: 52,
        h: 24,
        rotatable: true,
        passableByPlayer: true
      },
      watchtower: {
        id: 'watchtower',
        name: 'Watchtower',
        description: 'Automated tower that shoots nearby enemies.',
        cost: { wood: 12, stone: 8, goldfish: 0 },
        hp: 200,
        radius: 26,
        range: 260,
        damage: 22,
        fireRate: 1.1,
        passableByPlayer: false
      },
      brazier: {
        id: 'brazier',
        name: 'Brazier',
        description: 'Small fire that provides light and warmth around the base.',
        cost: { wood: 6, stone: 4, goldfish: 0 },
        hp: 100,
        radius: 18,
        maxFuel: 90,
        fuelDrain: 0.25,
        warmthRadius: 150,
        lightRadius: 190,
        passableByPlayer: false
      },
      cooking_spit: {
        id: 'cooking_spit',
        name: 'Cooking Spit',
        description: 'Roasting spit — grants bonus cooked meat when cooking!',
        cost: { wood: 8, stone: 4, goldfish: 0 },
        hp: 100,
        radius: 20,
        cookBonus: 1,
        passableByPlayer: false
      },
      cabin: {
        id: 'cabin',
        name: 'Cabin',
        description: 'A warm cabin and a major upgrade for surviving the coldest nights.',
        cost: { wood: 22, stone: 14, goldfish: 0 },
        hp: 350,
        w: 88,
        h: 72,
        warmthRadius: 165,
        warmthRate: 0.9,
        lightRadius: 220,
        passableByPlayer: false
      }
    },

    /* ---------------------------------------------------------- Decorations */
    DECORATIONS: {
      snowman: {
        id: 'snowman',
        name: 'Snowman',
        description: 'A jolly snowman with twig arms and a stone-button smile.',
        cost: { wood: 2, stone: 0, goldfish: 0 },
        hp: 60,
        w: 34,
        h: 46,
        passableByPlayer: false
      },
      pine_banner: {
        id: 'pine_banner',
        name: 'Pine Banner',
        description: 'A tall banner dyed pine-green and marked with a frost emblem.',
        cost: { wood: 3, stone: 0, goldfish: 0 },
        hp: 70,
        w: 26,
        h: 48,
        passableByPlayer: false
      },
      golden_statue: {
        id: 'golden_statue',
        name: 'Golden Statue',
        description: 'A gleaming statue in the shape of a golden fish — a trophy for the finest angler.',
        cost: { wood: 0, stone: 0, goldfish: 1 },
        hp: 200,
        w: 36,
        h: 48,
        passableByPlayer: false
      }
    },

    /* ------------------------------------------------------------- Upgrades */
    UPGRADES: [
      {
        id: 'stone_axe',
        name: 'Stone Axe',
        description: 'A rough stone blade that speeds up gathering and hits harder.',
        cost: { wood: 6, stone: 4, goldfish: 0 },
        requires: null,
        bonuses: { attackDamage: 6, gatherSpeed: 0.15 }
      },
      {
        id: 'iron_axe',
        name: 'Iron Axe',
        description: 'A heavier, sharper axe for serious woodcutting and fighting.',
        cost: { wood: 12, stone: 10, goldfish: 0 },
        requires: 'stone_axe',
        bonuses: { attackDamage: 11, gatherSpeed: 0.3 }
      },
      {
        id: 'battle_axe',
        name: 'Battle Axe',
        description: 'A massive axe that makes short work of even the biggest predators.',
        cost: { wood: 20, stone: 18, goldfish: 0 },
        requires: 'iron_axe',
        bonuses: { attackDamage: 18, gatherSpeed: 0.45 }
      },
      {
        id: 'fur_coat',
        name: 'Fur Coat',
        description: 'Thick furs keep the cold at bay for longer.',
        cost: { wood: 8, stone: 2, goldfish: 0 },
        requires: null,
        bonuses: { maxWarmth: 30, warmthDrainReduction: 0.15 }
      },
      {
        id: 'boots',
        name: 'Winter Boots',
        description: 'Warm, grippy boots that let you move faster through the snow.',
        cost: { wood: 6, stone: 4, goldfish: 0 },
        requires: null,
        bonuses: { speed: 30 }
      }
    ],

    /* -------------------------------------------------------------- Enemies */
    ENEMIES: {
      rabbit: {
        id: 'rabbit',
        name: 'Rabbit',
        description: 'Skittish prey. Flees when approached.',
        hp: 16,
        damage: 0,
        speed: 125,
        radius: 10,
        aggroRange: 0,
        fleeRange: 180,
        attackRange: 0,
        attackCooldown: 0,
        behavior: 'flee',
        xp: 4,
        drops: [
          { resource: 'meat', min: 1, max: 1, chance: 1 },
          { resource: 'bait', min: 1, max: 1, chance: 0.35 }
        ]
      },
      deer: {
        id: 'deer',
        name: 'Deer',
        description: 'Fast and timid. Worth a good amount of meat.',
        hp: 45,
        damage: 0,
        speed: 138,
        radius: 16,
        aggroRange: 0,
        fleeRange: 230,
        attackRange: 0,
        attackCooldown: 0,
        behavior: 'flee',
        xp: 10,
        drops: [
          { resource: 'meat', min: 2, max: 3, chance: 1 },
          { resource: 'bait', min: 1, max: 1, chance: 0.5 }
        ]
      },
      wolf: {
        id: 'wolf',
        name: 'Wolf',
        description: 'A hungry pack hunter that pursues the player relentlessly.',
        hp: 55,
        damage: 9,
        speed: 128,
        radius: 15,
        aggroRange: 300,
        fleeRange: 0,
        attackRange: 40,
        attackCooldown: 0.95,
        behavior: 'hunt',
        xp: 18,
        drops: [
          { resource: 'meat', min: 1, max: 1, chance: 1 },
          { resource: 'bait', min: 1, max: 1, chance: 0.25 }
        ]
      },
      bear: {
        id: 'bear',
        name: 'Bear',
        description: 'A slow but devastating bruiser.',
        hp: 170,
        damage: 26,
        speed: 88,
        radius: 24,
        aggroRange: 240,
        fleeRange: 0,
        attackRange: 54,
        attackCooldown: 1.6,
        behavior: 'hunt',
        xp: 42,
        drops: [
          { resource: 'meat', min: 3, max: 4, chance: 1 }
        ]
      },
      blood_alpha: {
        id: 'blood_alpha',
        name: 'Blood Alpha',
        description: 'The crimson leader of the blood-moon hunt. Far stronger than a common wolf.',
        hp: 320,
        damage: 34,
        speed: 142,
        radius: 27,
        aggroRange: 480,
        fleeRange: 0,
        attackRange: 58,
        attackCooldown: 1.15,
        behavior: 'hunt',
        bloodMoonOnly: true,
        boss: true,
        xp: 100,
        drops: [
          { resource: 'meat', min: 4, max: 4, chance: 1 },
          { resource: 'goldfish', min: 1, max: 1, chance: 1 }
        ]
      }
    },

    /* --------------------------------------------------------- Fishing loot */
    /* Weighted table: weights sum to 100, so each weight is also its percent chance. */
    FISHING_LOOT: [
      {
        id: 'trout',
        name: 'Trout',
        description: 'A speckled freshwater trout. Tasty when cooked.',
        weight: 38,
        rarity: 'common',
        grants: { meat: 1 },
        hungerRestore: 12
      },
      {
        id: 'salmon',
        name: 'Salmon',
        description: 'A rich, oily salmon — a welcome meal in the cold.',
        weight: 27,
        rarity: 'uncommon',
        grants: { meat: 2 },
        hungerRestore: 20
      },
      {
        id: 'supply_crate',
        name: 'Supply Crate',
        description: 'A floating crate stuffed with salvage: wood and stone.',
        weight: 16,
        rarity: 'rare',
        grants: { wood: 5, stone: 4 }
      },
      {
        id: 'golden_fish',
        name: 'Golden Fish',
        description: 'A shimmering golden fish. Worth 1 goldfish toward the golden statue.',
        weight: 7,
        rarity: 'legendary',
        grants: { goldfish: 1 }
      },
      {
        id: 'old_boot',
        name: 'Old Boot',
        description: 'Somebody lost this years ago. It is not useful.',
        weight: 12,
        rarity: 'junk',
        grants: { bait: 1 }
      }
    ]
  };
})();
