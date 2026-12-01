import { Snake, CONFIG, radiusForLength } from "./World.js";
import { Economy, ECONOMY } from "./Economy.js";
import { FoodPool, FOOD, FOOD_VALUE, FOOD_APPEARANCE, pelletContact } from "./FoodPool.js";
import { Random } from "./Random.js";
import { BotNamePool, botNameKey } from "./BotNames.js";
import { BotSkinPool } from "./BotSkins.js";
import { FoodMagnet } from "./FoodMagnet.js";
import { BonusSystem, createActorBonuses, clearActorBonuses } from "./BonusSystem.js";
import { BodyIndex } from "../collision/BodyIndex.js";
import { pointSegmentDistance2, segmentDistance2 } from "../collision/CapsuleGrid.js";
import { buildHabitatLayout, applyHabitatPlacement } from "./HabitatLayout.js";
export const DEATH = { none: 0, wall: 1, body: 2, head: 3 };
export const HABITAT = { minBots: 9, initialBots: 19, maxBots: 29, leaderMin: 60, leaderMax: 100 };
export const BIG_START_UNITS = [20, 30, 50, 70];
export const BOT_SPAWN = { grid: 6, playerClearance: 720, bodyClearance: 70, forward: 160, viewMargin: 160, retryTicks: 60 };
export const BOT_BOOST = { minRest: 150, restRange: 150, minBurst: 72, burstRange: 36, chance: .78, corridor: 220, maxConcurrent: 5 };
export const BOT_SCAVENGE = { radius: 1100, patchRadius: 300, minDistance: 30, maxPerDeath: 4, maxConcurrent: 6, duration: 540, thinkPeriod: 3, corridor: 160, minBurst: 42, burstRange: 24, retry: 6 };
export class Participant {
    snake = new Snake();
    economy = new Economy();
    command = { angle: 0, steering: true, boost: false };
    bonuses = createActorBonuses();
    slot;
    identity = 0;
    generation = 0;
    name = '';
    skinId = 0;
    kills = 0;
    deathReason = 0;
    deadCommitted = false;
    respawnAt = 0;
    previousX = 0;
    previousY = 0;
    previousHeadS = 0;
    previousLength = 0;
    collisionTargetLength = 0;
    collisionActive = true;
    target = -1;
    targetVersion = 0;
    targetUntil = 0;
    turnPreference = 1;
    aiPeriod = 6;
    farTicks = 0;
    nextBoostAt = 0;
    boostUntil = 0;
    boostHeading = 0;
    scavengeUntil = 0;
    scavengeX = 0;
    scavengeY = 0;
    disperseUntil = 0;
    disperseHeading = 0;
    constructor(slot) { this.slot = slot; }
    capture() { const s = this.snake; this.previousX = s.x; this.previousY = s.y; this.previousHeadS = s.path.headS; this.previousLength = s.length; this.collisionTargetLength = s.targetLength; this.collisionActive = s.alive; }
}
export class Arena {
    actors;
    snakes;
    food;
    bodies;
    rules;
    bonuses = new BonusSystem();
    bonusFoodCredit = 0;
    bonusFoodPoints = 0;
    ticks = 0;
    runId = 0;
    seed = 0;
    deaths = 0;
    pickups = 0;
    spawnFailures = 0;
    foodSpawned = 0;
    lootCredit = 0;
    boostCredit = 0;
    foodEatenCredit = 0;
    profile = false;
    timings = new Float64Array(5);
    deathCounts = new Uint32Array(4);
    random = new Random(1);
    spawnRandom = new Random(2);
    cosmetic = new Random(3);
    nextIdentity = 1;
    behaviorRandom = new Random(4);
    skinPool;
    namePool;
    winning;
    winningTime;
    pendingDeath;
    pendingKiller;
    sample = new Float64Array(1024);
    collector;
    thinker;
    bestFood = -1;
    bestFoodScore = Infinity;
    spawnPlayerPath = new Float64Array(1024);
    normalFoodTarget;
    magnet;
    pendingBoost;
    boostDrops;
    deathDrops = new Int32Array(512);
    playerReviveEnabled = false;
    revived = false;
    pendingPlayerLoot = false;
    /** Local-test override, enabled only by the app's explicit test-build controls. */
    playerDeathEnabled = true;
    live = false;
    targetBots = 0;
    respawnCursor = 1;
    mode = 'arena';
    survivorPhase = 'waiting';
    winnerIdentity = null;
    survivorTotal = 20;
    view = { left: -Infinity, right: Infinity, top: -Infinity, bottom: Infinity };
    constructor(rules, seed = 1, names = [], botCount = 20, foodPrimary = 2048, maxProxies = 32768, normalFoodTarget = 1200) {
        this.normalFoodTarget = normalFoodTarget;
        this.targetBots = botCount;
        this.rules = rules;
        this.namePool = new BotNamePool(names, seed);
        this.skinPool = new BotSkinPool(seed);
        this.actors = Array.from({ length: botCount + 1 }, (_, i) => new Participant(i));
        this.snakes = this.actors.map(a => a.snake);
        this.food = new FoodPool(foodPrimary, CONFIG.arenaHalf);
        this.magnet = new FoodMagnet(this.food);
        this.pendingBoost = new Uint8Array(this.actors.length);
        this.boostDrops = new Float64Array(this.actors.length * 2);
        this.winning = new Int32Array(this.food.capacity);
        this.winningTime = new Float64Array(this.food.capacity);
        this.pendingDeath = new Uint8Array(this.actors.length);
        this.pendingKiller = new Float64Array(this.actors.length);
        this.bodies = new BodyIndex(this.actors, maxProxies);
        this.reset(seed);
    }
    get player() { return this.actors[0]; }
    /** Locale changes replace labels only; unchanged pools still repair player-name conflicts. */
    setNamePool(names) {
        const changed = this.namePool.set(names), occupied = new Set([botNameKey(this.player.name)]);
        for (const a of this.actors) {
            if (!a.slot)
                continue;
            if (changed || occupied.has(botNameKey(a.name)))
                a.name = this.namePool.next(occupied, a.identity);
            occupied.add(botNameKey(a.name));
        }
        return changed;
    }
    nextBotName(a) {
        const occupied = new Set([botNameKey(this.player.name)]);
        for (const other of this.actors)
            if (other !== a && other.slot && other.snake.alive)
                occupied.add(botNameKey(other.name));
        return this.namePool.next(occupied, a.identity);
    }
    get livingBots() { let count = 0; for (let i = 1; i < this.actors.length; i++)
        if (this.actors[i].snake.alive)
            count++; return count; }
    prepareHabitat(targetBots = HABITAT.initialBots) {
        if (this.actors.length !== HABITAT.maxBots + 1)
            throw new RangeError('Habitat requires thirty participant slots');
        const leader = HABITAT.leaderMin + this.spawnRandom.int(HABITAT.leaderMax - HABITAT.leaderMin + 1);
        const units = [leader, ...Array.from({ length: 3 }, () => Math.round(leader * (.5 + this.spawnRandom.next() * .1))), ...Array.from({ length: 15 }, (_, i) => i < 12 ? 5 : 8 + this.spawnRandom.int(7))];
        const layout = buildHabitatLayout(units, { seed: this.seed });
        this.live = true;
        this.targetBots = Number.isFinite(targetBots) ? Math.max(HABITAT.minBots, Math.min(HABITAT.maxBots, Math.floor(targetBots))) : HABITAT.initialBots;
        const initialBots = Math.min(HABITAT.initialBots, this.targetBots);
        this.respawnCursor = initialBots + 1;
        for (const placement of [layout.player, ...layout.bots]) {
            const a = this.actors[placement.slot];
            a.economy.reset();
            a.economy.units = placement.units;
            a.economy.score = (placement.units - 5) * ECONOMY.unitScore;
            applyHabitatPlacement(a.snake, placement);
            a.snake.skin = a.skinId;
            a.command.angle = a.snake.heading;
            a.command.boost = false;
            a.aiPeriod = 6;
            a.farTicks = 0;
            a.capture();
        }
        // Respect a slower device immediately; extra newcomers still join gradually through step().
        for (const a of this.actors)
            if (a.slot === 0 || a.slot > initialBots) {
                a.snake.alive = false;
                a.snake.boosting = false;
                a.collisionActive = false;
                a.deadCommitted = a.slot !== 0;
                a.respawnAt = 0;
            }
        const assigned = [];
        for (let i = 1; i <= initialBots; i++) {
            const a = this.actors[i];
            a.skinId = this.skinPool.next(new Set([this.player.skinId, ...assigned]), { livingBotSkins: assigned, targetBots: initialBots, playerSkin: this.player.skinId });
            a.snake.skin = a.skinId;
            assigned.push(a.skinId);
        }
        this.bodies.build();
        this.bonuses.reset(this.seed, true);
        this.bonuses.prepare(this.actors, this.bodies, this.ticks);
    }
    prepareSurvivor(total = 20) { if (total !== 10 && total !== 20)
        throw new RangeError('Survivor requires 10 or 20 participants'); this.prepareHabitat(total - 1); this.mode = 'survivor'; this.survivorTotal = total; this.survivorPhase = 'waiting'; this.winnerIdentity = null; }
    get remaining() { return this.livingBots + Number(this.player.snake.alive); }
    setTargetBots(count) { if (this.mode === 'survivor' || !Number.isFinite(count))
        return; this.targetBots = Math.max(0, Math.min(this.actors.length - 1, Math.floor(count))); }
    /** Local test control: add one tail unit to the player without changing bots or score. */
    addPlayerTestUnit() {
        const a = this.player;
        if (!a.snake.alive)
            return false;
        a.economy.units++;
        a.snake.targetLength = a.economy.length;
        return true;
    }
    setView(left, top, right, bottom) { this.view.left = left; this.view.top = top; this.view.right = right; this.view.bottom = bottom; }
    updateAI(a) {
        const { x, y } = a.snake, v = this.view, near = x >= v.left - 250 && x <= v.right + 250 && y >= v.top - 250 && y <= v.bottom + 250;
        const far = x < v.left - 350 || x > v.right + 350 || y < v.top - 350 || y > v.bottom + 350;
        const before = a.aiPeriod;
        if (near) {
            a.farTicks = 0;
            a.aiPeriod = 6;
        }
        else if (far && ++a.farTicks >= 30)
            a.aiPeriod = 12;
        const period = this.ticks < Math.max(a.scavengeUntil, a.disperseUntil) ? BOT_SCAVENGE.thinkPeriod : a.aiPeriod;
        if (before !== a.aiPeriod || this.ticks % period === a.slot % period)
            this.think(a);
    }
    /** Plans a small head and clear forward corridor; the tail grows along future travel. */
    prepareEntry(x = this.player.snake.x, y = this.player.snake.y, units = this.player.economy.units) {
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isSafeInteger(units) || units < ECONOMY.startUnits)
            return null;
        this.bodies.build();
        const radius = radiusForLength(units * ECONOMY.unitLength), edge = CONFIG.arenaHalf - radius - 24;
        x = Math.max(-edge, Math.min(edge, x));
        y = Math.max(-edge, Math.min(edge, y));
        for (let ring = 0; ring <= 14; ring++)
            for (let n = 0; n < (ring ? 16 : 1); n++) {
                const angle = n * Math.PI / 8, px = x + Math.cos(angle) * ring * 64, py = y + Math.sin(angle) * ring * 64;
                for (let k = 0; k < 8; k++) {
                    const heading = -Math.PI / 2 + k * Math.PI / 4, fx = px + Math.cos(heading) * 100, fy = py + Math.sin(heading) * 100;
                    if (Math.abs(px) > edge || Math.abs(py) > edge || Math.abs(fx) > edge || Math.abs(fy) > edge)
                        continue;
                    if (this.bodies.contact(px, py, fx, fy, radius + 22, this.player.identity, false))
                        continue;
                    return { runId: this.runId, identity: this.player.identity, generation: this.player.generation, x: px, y: py, heading };
                }
            }
        return null;
    }
    get canLiveRevive() { return this.mode === 'arena' && this.live && !this.revived && !this.player.snake.alive && this.player.deadCommitted; }
    enterPlayer(units = ECONOMY.startUnits, plan = this.prepareEntry(undefined, undefined, units), revive = false) {
        if (this.mode === 'survivor' && (revive || units !== ECONOMY.startUnits || this.survivorPhase !== 'waiting'))
            return false;
        const a = this.player, s = a.snake;
        if (!plan || !Number.isSafeInteger(units) || units < 5 || (!revive && units !== 5 && !BIG_START_UNITS.some(n => n === units)) || revive && (units !== a.economy.units || !this.canLiveRevive) || plan.runId !== this.runId || plan.identity !== a.identity || plan.generation !== a.generation)
            return false;
        if (![plan.x, plan.y, plan.heading].every(Number.isFinite))
            return false;
        this.bodies.build();
        const fx = plan.x + Math.cos(plan.heading) * 100, fy = plan.y + Math.sin(plan.heading) * 100;
        const radius = radiusForLength(units * ECONOMY.unitLength), edge = CONFIG.arenaHalf - radius - 24;
        if ([plan.x, plan.y, fx, fy].some(n => Math.abs(n) > edge))
            return false;
        if (this.bodies.contact(plan.x, plan.y, fx, fy, radius + 22, a.identity, false))
            return false;
        const ticks = s.ticks;
        if (!revive) {
            this.finishPlayerDeath();
            this.runId++;
            this.revived = false;
            this.spawn(a, plan.x, plan.y, plan.heading);
            a.economy.units = units;
            a.economy.score = (units - 5) * ECONOMY.unitScore;
        }
        else {
            this.revived = true;
            a.generation = (a.generation + 1) >>> 0 || 1;
            a.deadCommitted = false;
            a.deathReason = DEATH.none;
        }
        s.emerge(plan.x, plan.y, plan.heading, a.economy.length);
        s.skin = a.skinId;
        if (revive)
            s.ticks = ticks;
        a.command.angle = s.heading;
        a.command.steering = false;
        a.command.boost = false;
        a.capture();
        this.pendingPlayerLoot = false;
        this.bodies.build();
        if (this.mode === 'survivor')
            this.survivorPhase = 'running';
        return true;
    }
    reset(seed, bigStart = false) {
        this.bonuses.reset(seed);
        this.bonusFoodCredit = 0;
        this.bonusFoodPoints = 0;
        this.mode = 'arena';
        this.survivorPhase = 'waiting';
        this.winnerIdentity = null;
        this.runId++;
        this.seed = seed >>> 0;
        this.random.state = this.seed || 1;
        this.spawnRandom.state = (this.seed ^ 0xa511e9b3) >>> 0 || 2;
        this.cosmetic.state = (this.seed ^ 0x63d83595) >>> 0 || 3;
        this.behaviorRandom.state = (this.seed ^ 0xb7456e91) >>> 0 || 4;
        this.ticks = 0;
        this.deaths = 0;
        this.pickups = 0;
        this.spawnFailures = 0;
        this.foodSpawned = 0;
        this.lootCredit = 0;
        this.boostCredit = 0;
        this.foodEatenCredit = 0;
        this.deathCounts.fill(0);
        this.food.clear();
        this.revived = false;
        this.pendingPlayerLoot = false;
        for (let i = 0; i < this.normalFoodTarget; i++)
            this.spawnFood();
        for (const a of this.actors)
            a.snake.alive = false;
        for (const a of this.actors) {
            let x = 0, y = 0, heading = 0;
            if (a.slot) {
                const at = a.slot - 1, row = Math.floor(at / 5);
                x = (at % 5 - 2) * 370 + (this.spawnRandom.next() - .5) * 30;
                y = (row - 1.5) * 470 + (this.spawnRandom.next() - .5) * 30;
                heading = row % 2 ? Math.PI : 0;
            }
            this.spawn(a, x, y, heading, bigStart && a.slot === 0);
        }
        this.bodies.build();
    }
    spawn(a, x, y, heading, bigStart = false) {
        clearActorBonuses(a.bonuses);
        a.identity = this.nextIdentity++;
        a.generation = (a.generation + 1) >>> 0 || 1;
        a.economy.reset(bigStart);
        a.kills = 0;
        a.deathReason = 0;
        a.deadCommitted = false;
        a.target = -1;
        a.targetVersion = 0;
        a.targetUntil = 0;
        a.turnPreference = this.spawnRandom.next() < .5 ? -1 : 1;
        a.name = a.slot ? this.nextBotName(a) : a.name || 'Snake';
        // Reset prepares reserved slots even when a zero target disables later respawns.
        if (a.slot) {
            const livingBotSkins = this.actors.filter(other => other !== a && other.slot && other.snake.alive).map(other => other.skinId);
            a.skinId = this.skinPool.next(new Set([this.player.skinId, ...livingBotSkins]), { livingBotSkins, targetBots: this.targetBots || Math.max(1, this.actors.length - 1), playerSkin: this.player.skinId });
        }
        a.boostUntil = 0;
        a.boostHeading = heading;
        a.nextBoostAt = this.ticks + 60 + this.behaviorRandom.int(240);
        a.scavengeUntil = 0;
        a.disperseUntil = 0;
        a.snake.reset(x, y, heading, a.economy.length);
        a.snake.skin = a.skinId;
        a.command.angle = heading;
        a.command.steering = true;
        a.command.boost = false;
        a.capture();
    }
    spawnFood() { const edge = CONFIG.arenaHalf - 28; this.food.add((this.random.next() * 2 - 1) * edge, (this.random.next() * 2 - 1) * edge, FOOD_VALUE.normal, FOOD_VALUE.normal, FOOD.normal, this.cosmetic.int(8), 6); this.foodSpawned++; }
    lootClaimed(id, except) { return this.actors.some(b => b !== except && b.snake.alive && this.ticks < b.scavengeUntil && b.target === id && b.targetVersion === this.food.version[id]); }
    considerFood = (id) => {
        const a = this.thinker, s = a.snake, rushing = this.ticks < a.scavengeUntil, dx = this.food.x[id] - s.x, dy = this.food.y[id] - s.y, d = Math.hypot(dx, dy);
        if (d > (rushing ? BOT_SCAVENGE.radius : 360))
            return;
        if (rushing && (this.food.kind[id] !== FOOD.death || Math.hypot(this.food.x[id] - a.scavengeX, this.food.y[id] - a.scavengeY) > BOT_SCAVENGE.patchRadius || this.lootClaimed(id, a)))
            return;
        const facing = d ? (dx * Math.cos(s.heading) + dy * Math.sin(s.heading)) / d : 1;
        // Sweep forward along a corpse rather than U-turning for every pellet behind the head.
        const score = d * (1.15 - .15 * facing) / Math.min(2, 1 + Math.log2(this.food.credit[id]) / 8) + (rushing ? (1 - facing) * 70 : 0);
        if (score < this.bestFoodScore) {
            this.bestFoodScore = score;
            this.bestFood = id;
        }
    };
    think(a) {
        const s = a.snake, pool = this.food;
        if (a.scavengeUntil && this.ticks >= a.scavengeUntil)
            this.finishScavenge(a);
        if (a.target < 0 || !pool.active[a.target] || pool.version[a.target] !== a.targetVersion || this.ticks >= a.targetUntil) {
            const r = this.ticks < a.scavengeUntil ? BOT_SCAVENGE.radius : 360;
            this.thinker = a;
            this.bestFood = -1;
            this.bestFoodScore = Infinity;
            pool.query(s.x - r, s.y - r, s.x + r, s.y + r, this.considerFood);
            if (this.bestFood < 0 && this.ticks < a.scavengeUntil) {
                this.finishScavenge(a);
                pool.query(s.x - 360, s.y - 360, s.x + 360, s.y + 360, this.considerFood);
            }
            a.target = this.bestFood;
            if (a.target >= 0) {
                a.targetVersion = pool.version[a.target];
                a.targetUntil = this.ticks + 30;
                // Follow contiguous loot beyond the first landing patch without another death event.
                if (this.ticks < a.scavengeUntil) {
                    a.scavengeX = pool.x[a.target];
                    a.scavengeY = pool.y[a.target];
                }
            }
        }
        // A casual burst holds a clear heading instead of U-turning after every tiny snack.
        const cruising = this.ticks < a.boostUntil && this.ticks >= a.scavengeUntil;
        // With no food in sight, cruise on instead of sending every departing scavenger to (0, 0).
        const idleGoal = Math.max(Math.abs(s.x), Math.abs(s.y)) < CONFIG.arenaHalf - 300 ? s.heading : Math.atan2(-s.y, -s.x);
        const goal = this.ticks < a.disperseUntil ? a.disperseHeading : cruising ? a.boostHeading : a.target >= 0 ? Math.atan2(pool.y[a.target] - s.y, pool.x[a.target] - s.x) : idleGoal;
        const maneuvering = this.ticks < Math.max(a.scavengeUntil, a.disperseUntil);
        let bestAngle = s.heading, best = -Infinity;
        for (let k = 0; k < (maneuvering ? 10 : 9); k++) {
            const angle = k === 9 ? goal : s.heading + (k - 4) * Math.PI / (maneuvering ? 8 : 4), c = Math.cos(angle), d = Math.sin(angle), x = s.x + c * 125, y = s.y + d * 125;
            const margin = CONFIG.arenaHalf - Math.max(Math.abs(x), Math.abs(y));
            let score = Math.cos(angle - goal) * 45 - (k === 9 ? 1 : Math.abs(k - 4) * 1.5) + a.turnPreference * (k - 4) * .04;
            if (margin < 70)
                score -= (70 - margin) * 35;
            if (this.bodies.contact(s.x, s.y, x, y, s.radius + 6, a.identity, false))
                score -= 900;
            if (this.bodies.contact(s.x, s.y, s.x + c * 52, s.y + d * 52, s.radius + 6, a.identity, false))
                score -= 1700;
            // If the safety margin already touches a body, every ray starts blocked.
            // Prefer endpoints that escape it, instead of treating all directions as equally unsafe.
            if (this.bodies.contact(s.x + c * 45, s.y + d * 45, s.x + c * 45, s.y + d * 45, s.radius + 8, a.identity, false))
                score -= 1200;
            for (const b of this.actors) {
                if (b === a || !b.snake.alive)
                    continue;
                const bs = b.snake, distance = pointSegmentDistance2(bs.x, bs.y, s.x, s.y, x, y), clearance = (s.radius + bs.radius + 12) ** 2;
                if (distance < clearance)
                    score -= (clearance - distance) * .3;
                if (maneuvering && (bs.x - s.x) ** 2 + (bs.y - s.y) ** 2 < 320 ** 2) {
                    const otherTravel = (bs.boosting ? CONFIG.boostSpeed : CONFIG.normalSpeed) * .4, travel = (this.ticks < a.scavengeUntil ? CONFIG.boostSpeed : CONFIG.normalSpeed) * .4, dx = s.x - bs.x, dy = s.y - bs.y;
                    const separation = pointSegmentDistance2(0, 0, dx, dy, dx + c * travel - Math.cos(bs.heading) * otherTravel, dy + d * travel - Math.sin(bs.heading) * otherTravel);
                    if (separation < clearance)
                        score -= 180 + (clearance - separation) * .3;
                }
            }
            if (score > best) {
                best = score;
                bestAngle = angle;
            }
        }
        a.command.angle = bestAngle;
        a.command.steering = true;
        this.planBoost(a, best, bestAngle);
    }
    planBoost(a, best, angle) {
        const s = a.snake, rushing = this.ticks < a.scavengeUntil;
        if (this.ticks < a.disperseUntil) {
            a.command.boost = false;
            a.boostUntil = 0;
            return;
        }
        if (this.ticks < a.nextBoostAt && this.ticks >= a.boostUntil) {
            a.command.boost = false;
            return;
        }
        const corridor = rushing ? BOT_SCAVENGE.corridor : BOT_BOOST.corridor;
        const x = s.x + Math.cos(angle) * corridor, y = s.y + Math.sin(angle) * corridor;
        const forwardX = s.x + Math.cos(s.heading) * corridor, forwardY = s.y + Math.sin(s.heading) * corridor;
        // Food proximity is not a brake: collect at boost speed while the lane stays safe.
        let safe = a.economy.canBoost && best > 0 && Math.cos(angle - s.heading) > .9 && CONFIG.arenaHalf - Math.max(Math.abs(x), Math.abs(y), Math.abs(forwardX), Math.abs(forwardY)) > 80 && !this.bodies.contact(s.x, s.y, x, y, s.radius + 12, a.identity, false) && !this.bodies.contact(s.x, s.y, forwardX, forwardY, s.radius + 12, a.identity, false);
        if (safe)
            for (const b of this.actors) {
                if (b === a || !b.snake.alive)
                    continue;
                const bs = b.snake, travel = (bs.boosting ? CONFIG.boostSpeed : CONFIG.normalSpeed) * .45;
                if ((bs.x - s.x) ** 2 + (bs.y - s.y) ** 2 > (135 + travel + s.radius + bs.radius + 26) ** 2)
                    continue;
                const dx = s.x - bs.x, dy = s.y - bs.y;
                const separation = rushing ? pointSegmentDistance2(0, 0, dx, dy, dx + Math.cos(s.heading) * 135 - Math.cos(bs.heading) * travel, dy + Math.sin(s.heading) * 135 - Math.sin(bs.heading) * travel) : segmentDistance2(s.x, s.y, s.x + Math.cos(s.heading) * 135, s.y + Math.sin(s.heading) * 135, bs.x, bs.y, bs.x + Math.cos(bs.heading) * travel, bs.y + Math.sin(bs.heading) * travel);
                if (separation < (s.radius + bs.radius + (rushing ? 18 : 26)) ** 2) {
                    safe = false;
                    break;
                }
            }
        if (this.ticks < a.boostUntil) {
            if (!safe) {
                a.boostUntil = this.ticks;
                a.nextBoostAt = rushing ? this.ticks + BOT_SCAVENGE.retry : Math.max(a.nextBoostAt, this.ticks + 60);
            }
            a.command.boost = safe;
            return;
        }
        let active = 0;
        for (const b of this.actors)
            if (b !== a && b.slot && b.snake.alive && b.command.boost)
                active++;
        // Retry an obstructed opening soon, but never keep boosting into a turn or another head.
        if (!safe || active >= BOT_BOOST.maxConcurrent) {
            a.command.boost = false;
            a.nextBoostAt = this.ticks + (rushing ? BOT_SCAVENGE.retry : 24 + this.behaviorRandom.int(24));
            return;
        }
        const burst = rushing ? BOT_SCAVENGE.minBurst + this.behaviorRandom.int(BOT_SCAVENGE.burstRange) : BOT_BOOST.minBurst + this.behaviorRandom.int(BOT_BOOST.burstRange);
        a.nextBoostAt = this.ticks + burst + (rushing ? BOT_SCAVENGE.retry + this.behaviorRandom.int(6) : BOT_BOOST.minRest + this.behaviorRandom.int(BOT_BOOST.restRange));
        a.command.boost = rushing || this.behaviorRandom.next() < BOT_BOOST.chance;
        if (a.command.boost) {
            a.boostUntil = this.ticks + burst;
            a.boostHeading = angle;
        }
    }
    claim = (id) => {
        const a = this.collector, s = a.snake, time = pelletContact(a.previousX - this.food.previousX[id], a.previousY - this.food.previousY[id], s.x - this.food.x[id], s.y - this.food.y[id], 0, 0, s.radius + this.food.radius[id]);
        if (!Number.isFinite(time))
            return;
        const previous = this.winning[id];
        if (previous < 0 || time < this.winningTime[id] - 1e-9 || (Math.abs(time - this.winningTime[id]) <= 1e-9 && a.identity < this.actors[previous].identity)) {
            this.winning[id] = a.slot;
            this.winningTime[id] = time;
        }
    };
    mark(a, reason, killer = 0) { if (!this.pendingDeath[a.slot] || reason < this.pendingDeath[a.slot]) {
        this.pendingDeath[a.slot] = reason;
        this.pendingKiller[a.slot] = killer;
    }
    else if (reason === this.pendingDeath[a.slot] && killer && (!this.pendingKiller[a.slot] || killer < this.pendingKiller[a.slot]))
        this.pendingKiller[a.slot] = killer; }
    die(a) {
        if (a.deadCommitted)
            return;
        clearActorBonuses(a.bonuses);
        a.deadCommitted = true;
        a.snake.alive = false;
        a.snake.boosting = false;
        a.snake.lastTravel = 0;
        a.collisionActive = false;
        a.command.boost = false;
        a.scavengeUntil = 0;
        a.deathReason = this.pendingDeath[a.slot];
        a.target = -1;
        a.respawnAt = this.ticks + 120 + this.spawnRandom.int(120);
        this.deaths++;
        this.deathCounts[a.deathReason]++;
        const killer = this.pendingKiller[a.slot];
        if (killer)
            for (const b of this.actors)
                if (b.identity === killer)
                    b.kills++;
        // Do not mix reversible player loot with FoodPool's irreversible merged pellets.
        if (!this.live && a === this.player && this.playerReviveEnabled && !this.revived)
            this.pendingPlayerLoot = true;
        else
            this.dropDeathLoot(a);
    }
    dropDeathLoot(a) {
        const count = a.economy.units + 1;
        if (count * 2 > this.sample.length) {
            let size = this.sample.length;
            while (size < count * 2)
                size *= 2;
            this.sample = new Float64Array(size);
        }
        if (count > this.deathDrops.length)
            this.deathDrops = new Int32Array(2 ** Math.ceil(Math.log2(count)));
        a.snake.path.sample(this.sample, count, a.snake.length / (count - 1));
        const edge = CONFIG.arenaHalf - 10;
        for (let i = 0; i < count; i++) {
            const id = this.food.add(Math.max(-edge, Math.min(edge, this.sample[i * 2])), Math.max(-edge, Math.min(edge, this.sample[i * 2 + 1])), FOOD_VALUE.death, ECONOMY.deathCredit, FOOD.death, 8 + a.skinId, 9);
            this.food.visualScale[id] = FOOD_APPEARANCE.deathScale;
            this.deathDrops[i] = id;
            this.lootCredit += ECONOMY.deathCredit;
        }
        this.attractScavengers(count);
    }
    attractScavengers(count) {
        const available = BOT_SCAVENGE.maxConcurrent - this.actors.filter(b => b.slot && b.snake.alive && this.ticks < b.scavengeUntil).length;
        const pool = this.food, step = Math.max(1, Math.ceil(count / 32));
        for (let n = 0; n < Math.min(BOT_SCAVENGE.maxPerDeath, available); n++) {
            let chosen, target = -1, best = BOT_SCAVENGE.radius ** 2;
            for (const b of this.actors) {
                if (!b.slot || !b.snake.alive || this.pendingDeath[b.slot] || this.ticks < b.scavengeUntil || this.ticks < b.disperseUntil)
                    continue;
                for (let i = 0; i < count; i += step) {
                    const id = this.deathDrops[i], x = pool.x[id], y = pool.y[id], d = (x - b.snake.x) ** 2 + (y - b.snake.y) ** 2;
                    if (d < BOT_SCAVENGE.minDistance ** 2 || d >= best || this.lootClaimed(id, b))
                        continue;
                    // Separate landing points prevent a short corpse attracting a head-on pile-up.
                    if (this.actors.some(other => other !== b && other.snake.alive && this.ticks < other.scavengeUntil && Math.hypot(other.scavengeX - x, other.scavengeY - y) < 72))
                        continue;
                    chosen = b;
                    target = id;
                    best = d;
                }
            }
            if (!chosen)
                break;
            chosen.scavengeX = pool.x[target];
            chosen.scavengeY = pool.y[target];
            chosen.scavengeUntil = this.ticks + BOT_SCAVENGE.duration;
            chosen.target = target;
            chosen.targetVersion = pool.version[target];
            chosen.targetUntil = this.ticks + 60;
            chosen.boostUntil = 0;
            chosen.command.boost = false;
            chosen.nextBoostAt = this.ticks + 2 + n * 3 + this.behaviorRandom.int(3);
        }
    }
    get revivePending() { return this.pendingPlayerLoot && !this.revived && !this.player.snake.alive; }
    finishScavenge(a) {
        // Peel away from nearby heads briefly once the patch is empty; do not all orbit its center.
        let x = Math.cos(a.snake.heading) * .001, y = Math.sin(a.snake.heading) * .001;
        for (const b of this.actors) {
            if (b === a || !b.snake.alive)
                continue;
            const dx = a.snake.x - b.snake.x, dy = a.snake.y - b.snake.y, d = dx * dx + dy * dy;
            if (d > 0 && d < 320 * 320) {
                x += dx / d;
                y += dy / d;
            }
        }
        a.scavengeUntil = 0;
        a.disperseUntil = this.ticks + 90;
        a.disperseHeading = Math.atan2(y, x);
        a.boostUntil = 0;
        a.command.boost = false;
    }
    finishPlayerDeath() { if (!this.pendingPlayerLoot)
        return; this.pendingPlayerLoot = false; this.dropDeathLoot(this.player); }
    reviveShape() { const s = this.player.snake, xy = new Float64Array((s.path.count + 2) * 2), count = s.path.polyline(xy, s.length); return { xy, count }; }
    clearRevivePosition(xy, count, dx, dy) {
        if (!Number.isFinite(dx) || !Number.isFinite(dy))
            return false;
        const a = this.player, s = a.snake, radius = Math.max(s.radius, radiusForLength(s.targetLength)), edge = CONFIG.arenaHalf - radius - 8;
        for (let i = 0; i < count; i++)
            if (Math.abs(xy[i * 2] + dx) > edge || Math.abs(xy[i * 2 + 1] + dy) > edge)
                return false;
        for (let i = 1; i < count; i++)
            if (this.bodies.contact(xy[(i - 1) * 2] + dx, xy[(i - 1) * 2 + 1] + dy, xy[i * 2] + dx, xy[i * 2 + 1] + dy, radius + 8, a.identity, false))
                return false;
        const x = s.x + dx, y = s.y + dy, fx = x + Math.cos(s.heading) * 80, fy = y + Math.sin(s.heading) * 80;
        return Math.abs(fx) <= edge && Math.abs(fy) <= edge && !this.bodies.contact(x, y, fx, fy, radius + 8, a.identity, false);
    }
    /** Call after the death tick, including its bot respawns, has fully committed. */
    prepareRevive() {
        if (!this.revivePending)
            return null;
        this.bodies.build();
        const { xy, count } = this.reviveShape();
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (let i = 0; i < count; i++) {
            minX = Math.min(minX, xy[i * 2]);
            maxX = Math.max(maxX, xy[i * 2]);
            minY = Math.min(minY, xy[i * 2 + 1]);
            maxY = Math.max(maxY, xy[i * 2 + 1]);
        }
        const edge = CONFIG.arenaHalf - Math.max(this.player.snake.radius, radiusForLength(this.player.snake.targetLength)) - 8, loX = -edge - minX, hiX = edge - maxX, loY = -edge - minY, hiY = edge - maxY;
        if (loX > hiX || loY > hiY)
            return null;
        const candidates = [[Math.max(loX, Math.min(hiX, 0)), Math.max(loY, Math.min(hiY, 0))]];
        // Prefer a nearby continuation, then inspect a bounded arena-wide lattice.
        for (let radius = 48; radius <= 288; radius += 48)
            for (let i = 0; i < 16; i++) {
                const angle = i * Math.PI / 8;
                candidates.push([Math.cos(angle) * radius, Math.sin(angle) * radius]);
            }
        for (let y = 0; y <= 16; y++)
            for (let x = 0; x <= 16; x++)
                candidates.push([loX + (hiX - loX) * x / 16, loY + (hiY - loY) * y / 16]);
        for (const [dx, dy] of candidates)
            if (dx >= loX && dx <= hiX && dy >= loY && dy <= hiY && this.clearRevivePosition(xy, count, dx, dy))
                return { runId: this.runId, identity: this.player.identity, generation: this.player.generation, tick: this.ticks, dx, dy };
        return null;
    }
    revivePlayer(plan) {
        const a = this.player, s = a.snake;
        if (!this.revivePending || plan.runId !== this.runId || plan.identity !== a.identity || plan.generation !== a.generation || plan.tick !== this.ticks)
            return false;
        this.bodies.build();
        const { xy, count } = this.reviveShape();
        if (!this.clearRevivePosition(xy, count, plan.dx, plan.dy))
            return false;
        s.path.translate(plan.dx, plan.dy);
        s.x += plan.dx;
        s.y += plan.dy;
        s.previousHeading = s.heading;
        s.lastTravel = 0;
        s.alive = true;
        s.boosting = false;
        a.generation = (a.generation + 1) >>> 0 || 1;
        a.deadCommitted = false;
        a.deathReason = DEATH.none;
        a.command.angle = s.heading;
        a.command.boost = false;
        a.command.steering = false;
        a.capture();
        this.pendingPlayerLoot = false;
        this.revived = true;
        this.bodies.build();
        return true;
    }
    respawn(a) {
        const edge = CONFIG.arenaHalf - 80, length = ECONOMY.startUnits * ECONOMY.unitLength + 40, p = this.player.snake, v = this.view;
        const visible = Number.isFinite(v.left + v.right + v.top + v.bottom) && v.left < v.right && v.top < v.bottom;
        const need = (p.path.count + 2) * 2;
        if (need > this.spawnPlayerPath.length) {
            let size = this.spawnPlayerPath.length;
            while (size < need)
                size *= 2;
            this.spawnPlayerPath = new Float64Array(size);
        }
        const xy = this.spawnPlayerPath;
        xy[0] = p.x;
        xy[1] = p.y;
        const count = p.alive ? p.path.polyline(xy, p.length) : 1, minDistance2 = BOT_SPAWN.playerClearance ** 2;
        let bestDistance2 = -1, bestX = 0, bestY = 0, bestAngle = 0;
        // Inspect the whole arena, not the first clear random point. Include the full
        // stored tail and a second of forward travel in every clearance check.
        for (let row = 0; row < BOT_SPAWN.grid; row++)
            for (let col = 0; col < BOT_SPAWN.grid; col++) {
                const x = -edge + (col + this.spawnRandom.next()) * 2 * edge / BOT_SPAWN.grid, y = -edge + (row + this.spawnRandom.next()) * 2 * edge / BOT_SPAWN.grid, angle = this.spawnRandom.next() * Math.PI * 2;
                const c = Math.cos(angle), s = Math.sin(angle), tx = x - c * length, ty = y - s * length, fx = x + c * BOT_SPAWN.forward, fy = y + s * BOT_SPAWN.forward;
                if (Math.abs(tx) > edge || Math.abs(ty) > edge || Math.abs(fx) > edge || Math.abs(fy) > edge)
                    continue;
                // Even a distant head can materialize on a wide tablet view. Keep its tail
                // and approach corridor beyond the visible rectangle, including a margin.
                if (visible && Math.max(tx, fx) >= v.left - BOT_SPAWN.viewMargin && Math.min(tx, fx) <= v.right + BOT_SPAWN.viewMargin && Math.max(ty, fy) >= v.top - BOT_SPAWN.viewMargin && Math.min(ty, fy) <= v.bottom + BOT_SPAWN.viewMargin)
                    continue;
                let distance2 = pointSegmentDistance2(p.x, p.y, tx, ty, fx, fy);
                if (distance2 < minDistance2 || distance2 <= bestDistance2)
                    continue;
                for (let n = 1; n < count; n++) {
                    distance2 = Math.min(distance2, segmentDistance2(tx, ty, fx, fy, xy[(n - 1) * 2], xy[(n - 1) * 2 + 1], xy[n * 2], xy[n * 2 + 1]));
                    if (distance2 < minDistance2 || distance2 <= bestDistance2)
                        break;
                }
                if (distance2 < minDistance2 || distance2 <= bestDistance2 || this.bodies.contact(tx, ty, fx, fy, BOT_SPAWN.bodyClearance, a.identity, false))
                    continue;
                bestDistance2 = distance2;
                bestX = x;
                bestY = y;
                bestAngle = angle;
            }
        if (bestDistance2 >= 0) {
            this.spawn(a, bestX, bestY, bestAngle);
            this.bodies.build();
            return;
        }
        // A temporarily crowded arena may refill late; never weaken safety to meet quota.
        a.respawnAt = this.ticks + BOT_SPAWN.retryTicks;
        this.spawnFailures++;
    }
    step(playerCommand) {
        if (this.mode === 'survivor' && this.survivorPhase !== 'running')
            return;
        let mark = this.profile ? performance.now() : 0;
        this.ticks++;
        this.food.beginTick();
        this.pendingBoost.fill(0);
        this.pendingDeath.fill(0);
        this.pendingKiller.fill(0);
        this.winning.fill(-1);
        this.bonuses.advanceTimers(this.actors);
        for (const a of this.actors) {
            const s = a.snake;
            a.collisionActive = s.alive;
            if (!s.alive)
                continue;
            if (a.slot === 0) {
                a.command.angle = playerCommand.angle;
                a.command.steering = playerCommand.steering;
                a.command.boost = playerCommand.boost;
            }
            else if (this.live)
                this.updateAI(a);
            else {
                const period = this.ticks < Math.max(a.scavengeUntil, a.disperseUntil) ? BOT_SCAVENGE.thinkPeriod : 6;
                if (this.ticks % period === a.slot % period)
                    this.think(a);
            }
        }
        if (this.profile) {
            const now = performance.now();
            this.timings[0] = now - mark;
            mark = now;
        }
        for (const a of this.actors) {
            const s = a.snake;
            if (!s.alive)
                continue;
            const boosting = a.command.boost && a.economy.canBoost;
            if (a.economy.boost(boosting)) {
                s.path.sample(this.sample, 1, 0, s.length);
                this.pendingBoost[a.slot] = 1;
                this.boostDrops[a.slot * 2] = this.sample[0];
                this.boostDrops[a.slot * 2 + 1] = this.sample[1];
                s.targetLength = a.economy.length;
                s.length = Math.min(s.length, s.targetLength);
            }
            a.capture();
            a.command.boost = boosting;
            s.step(a.command, a.slot !== 0 || this.playerDeathEnabled);
            if (!s.alive)
                this.mark(a, DEATH.wall);
        }
        if (this.profile) {
            const now = performance.now();
            this.timings[1] = now - mark;
            mark = now;
        }
        this.bodies.build();
        if (this.profile) {
            const now = performance.now();
            this.timings[2] = now - mark;
            mark = now;
        }
        for (const a of this.actors) {
            if (!a.collisionActive || !a.slot && !this.playerDeathEnabled)
                continue;
            const s = a.snake, killer = this.bodies.contact(a.previousX, a.previousY, s.x, s.y, s.radius, a.identity, true, this.playerDeathEnabled ? 0 : this.player.identity);
            if (killer)
                this.mark(a, DEATH.body, killer);
        }
        if (this.rules.headHead === 'both')
            for (let i = 0; i < this.actors.length; i++)
                for (let j = i + 1; j < this.actors.length; j++) {
                    const a = this.actors[i], b = this.actors[j];
                    if (!a.collisionActive || !b.collisionActive || !this.playerDeathEnabled && (!a.slot || !b.slot))
                        continue;
                    if (pointSegmentDistance2(0, 0, a.previousX - b.previousX, a.previousY - b.previousY, a.snake.x - b.snake.x, a.snake.y - b.snake.y) <= (a.snake.radius + b.snake.radius) ** 2) {
                        this.mark(a, DEATH.head, b.identity);
                        this.mark(b, DEATH.head, a.identity);
                    }
                }
        if (this.profile) {
            const now = performance.now();
            this.timings[3] = now - mark;
            mark = now;
        }
        this.bonuses.collect(this.actors, this.pendingDeath, this.ticks);
        this.magnet.step(this.actors, this.pendingDeath);
        for (const a of this.actors) {
            if (!a.collisionActive || this.pendingDeath[a.slot])
                continue;
            this.collector = a;
            const s = a.snake, r = s.radius + 10 + this.magnet.maxStep;
            this.food.query(Math.min(a.previousX, s.x) - r, Math.min(a.previousY, s.y) - r, Math.max(a.previousX, s.x) + r, Math.max(a.previousY, s.y) + r, this.claim);
        }
        for (let i = 0; i < this.food.count;) {
            const id = this.food.ids[i], slot = this.winning[id];
            if (slot < 0) {
                i++;
                continue;
            }
            const a = this.actors[slot], points = this.food.points[id], credit = this.food.credit[id], multiplier = a.bonuses.doubleTicks > 0 ? 2 : 1;
            a.economy.eat(points * multiplier, credit * multiplier, this.food.quantity[id]);
            if (multiplier === 2) {
                this.bonusFoodCredit += credit;
                this.bonusFoodPoints += points;
            }
            a.snake.targetLength = a.economy.length;
            this.pickups += this.food.quantity[id];
            this.foodEatenCredit += credit;
            this.food.remove(id);
        }
        this.food.compact();
        // Fresh drops enter after collection so a full pool cannot add their value to an older sweep.
        for (const a of this.actors)
            if (this.pendingBoost[a.slot]) {
                const id = this.food.add(this.boostDrops[a.slot * 2], this.boostDrops[a.slot * 2 + 1], this.rules.boostPoints ?? FOOD_VALUE.boost, this.rules.boostCredit, FOOD.boost, 8 + a.skinId, 10);
                this.food.visualScale[id] = FOOD_APPEARANCE.boostScale;
                this.boostCredit += this.rules.boostCredit;
            }
        // New death loot must not merge into an already claimed pellet before that claim commits.
        for (const a of this.actors)
            if (this.pendingDeath[a.slot])
                this.die(a);
        for (let i = 0; i < 4 && this.food.normalPoints < this.normalFoodTarget; i++)
            this.spawnFood();
        if (this.mode === 'survivor') {
            if (this.remaining <= 1) {
                this.survivorPhase = 'finished';
                this.winnerIdentity = this.actors.find(a => a.snake.alive)?.identity ?? null;
            }
        }
        else if (this.live) {
            if (this.livingBots < this.targetBots)
                for (let n = 1; n < this.actors.length; n++) {
                    const slot = this.respawnCursor;
                    this.respawnCursor = slot % (this.actors.length - 1) + 1;
                    const a = this.actors[slot];
                    if (!a.snake.alive && this.ticks >= a.respawnAt) {
                        this.respawn(a);
                        break;
                    }
                }
        }
        else
            for (let i = 1; i < this.actors.length; i++) {
                const a = this.actors[i];
                if (!a.snake.alive && this.ticks >= a.respawnAt)
                    this.respawn(a);
            }
        this.bonuses.replenish(this.actors, this.bodies, this.ticks);
        if (this.profile)
            this.timings[4] = performance.now() - mark;
    }
}
