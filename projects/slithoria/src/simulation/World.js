import { DistancePath } from "../tail/DistancePath.js";
import { ECONOMY } from "./Economy.js";
export const FIXED_DT = 1 / 60;
export const CONFIG = { normalSpeed: 160, boostSpeed: 300, turnRate: Math.PI * 8 / 3, radius: 14, arenaHalf: 1980, bodySpacing: 26 };
export const THICKNESS = { maxScale: 1.65, fullUnits: 100, radiusPerSecond: 6 };
/** Logical tail units set girth; adding width never grants extra length or speed. */
export function radiusForLength(length) {
    const units = Math.max(ECONOMY.startUnits, length / ECONOMY.unitLength);
    const progress = Math.min(1, (Math.sqrt(units) - Math.sqrt(ECONOMY.startUnits)) / (Math.sqrt(THICKNESS.fullUnits) - Math.sqrt(ECONOMY.startUnits)));
    return CONFIG.radius * (1 + (THICKNESS.maxScale - 1) * progress);
}
export function angleDelta(a, b) { return Math.atan2(Math.sin(b - a), Math.cos(b - a)); }
export class Snake {
    skin = -1;
    path = new DistancePath();
    x = 0;
    y = 0;
    heading = 0;
    previousHeading = 0;
    lastTravel = 0;
    length = 220;
    targetLength = 220;
    radius = CONFIG.radius;
    previousRadius = CONFIG.radius;
    boosting = false;
    alive = true;
    ticks = 0;
    constructor(x = 0, y = 0, heading = 0, length = 220) { this.reset(x, y, heading, length); }
    emerge(x, y, heading, targetLength) {
        this.reset(x, y, heading, 0);
        this.path.reset(x, y, heading, 0);
        this.targetLength = targetLength;
        this.resetThickness();
    }
    resetThickness() { this.radius = this.previousRadius = radiusForLength(this.targetLength); }
    reset(x = 0, y = 0, heading = 0, length = 220) {
        this.x = x;
        this.y = y;
        this.heading = heading;
        this.previousHeading = heading;
        this.length = length;
        this.targetLength = length;
        this.lastTravel = 0;
        this.boosting = false;
        this.alive = true;
        this.ticks = 0;
        this.resetThickness();
        if (length <= 750)
            this.path.reset(x, y, heading, length + 40);
        else {
            // Seed a physical arc in the arena; long tails do not spawn through the wall.
            const radius = 400, end = heading - Math.PI / 2, span = (length + 40) / radius, begin = end - span;
            const cx = x - Math.cos(end) * radius, cy = y - Math.sin(end) * radius;
            this.path.reset(cx + Math.cos(begin) * radius, cy + Math.sin(begin) * radius, begin + Math.PI / 2, 0);
            const steps = Math.ceil((length + 40) / 3);
            for (let n = 1; n <= steps; n++) {
                const a = begin + span * n / steps;
                this.path.advance(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
            }
        }
    }
    step(command, wallDeath = true) {
        if (!this.alive)
            return;
        this.previousHeading = this.heading;
        const turn = command.steering ? Math.max(-CONFIG.turnRate * FIXED_DT, Math.min(CONFIG.turnRate * FIXED_DT, angleDelta(this.heading, command.angle))) : 0;
        const heading = this.heading + turn;
        const speed = command.boost ? CONFIG.boostSpeed : CONFIG.normalSpeed;
        const change = radiusForLength(this.targetLength) - this.radius, limit = THICKNESS.radiusPerSecond * FIXED_DT;
        const radius = this.radius + Math.max(-limit, Math.min(limit, change));
        let x = this.x + Math.cos(heading) * speed * FIXED_DT, y = this.y + Math.sin(heading) * speed * FIXED_DT;
        // The local collision test keeps the head inside the arena while allowing turns.
        if (!wallDeath) {
            const edge = CONFIG.arenaHalf - radius;
            x = Math.max(-edge, Math.min(edge, x));
            y = Math.max(-edge, Math.min(edge, y));
        }
        const distance = this.path.advance(x, y); // Capacity failure leaves authoritative position untouched.
        this.previousRadius = this.radius;
        this.radius = radius;
        this.x = x;
        this.y = y;
        this.heading = heading;
        this.lastTravel = distance;
        this.boosting = command.boost;
        this.length = Math.min(this.targetLength, this.length + distance); // Tail never grows backwards into other actors.
        this.path.retain(this.length + 40);
        this.ticks++;
        if (wallDeath && (Math.abs(x) > CONFIG.arenaHalf - this.radius || Math.abs(y) > CONFIG.arenaHalf - this.radius))
            this.alive = false;
    }
}
export class FixedClock {
    accumulator = 0;
    droppedSeconds = 0;
    steps = 0;
    advance(elapsed, tick) {
        const bounded = Math.max(0, Math.min(elapsed, FIXED_DT * 8));
        this.droppedSeconds += Math.max(0, elapsed - bounded);
        this.accumulator += bounded;
        while (this.accumulator + 1e-12 >= FIXED_DT) {
            this.accumulator -= FIXED_DT;
            this.steps++;
            tick();
        }
        return Math.max(0, this.accumulator / FIXED_DT);
    }
    reset() { this.accumulator = 0; }
}
