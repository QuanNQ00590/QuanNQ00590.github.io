import { Arena } from "./Arena.js";
import { CONFIG, angleDelta } from "./World.js";
import { ECONOMY } from "./Economy.js";
const BOOST_PRACTICE_TICKS = 180;
export const TUTORIAL_FOOD_DISTANCE = 135;
/** Explicit practice world; never writes normal match progression. */
export class Tutorial {
    world = new Arena({ headHead: 'both', boostCredit: 1 }, 771, [], 0, 32, 128, 0);
    phase = 0;
    distance = 0;
    turned = 0;
    target = -1;
    boostedTicks = 0;
    prepareBoostFuel() {
        // Practice needs enough tail for the remaining lesson, including a partial cost period.
        const economy = this.world.player.economy;
        economy.units = Math.max(economy.units, ECONOMY.startUnits + Math.ceil((BOOST_PRACTICE_TICKS - this.boostedTicks + economy.boostTicks) / ECONOMY.boostPeriodTicks));
        this.world.player.snake.targetLength = economy.length;
    }
    step(command) {
        const snake = this.world.player.snake, x = snake.x, y = snake.y, heading = snake.heading;
        this.world.step(command);
        const travel = Math.hypot(snake.x - x, snake.y - y), turn = Math.abs(angleDelta(heading, snake.heading));
        if (!snake.alive) {
            snake.reset(0, 0, 0, this.world.player.economy.length);
            this.world.player.deadCommitted = false;
            this.world.player.deathReason = 0;
            this.world.food.clear();
            this.target = -1;
            this.world.player.capture();
            if (this.phase === 2)
                this.prepareBoostFuel();
        }
        if (this.phase === 0) {
            this.distance += travel;
            if (command.steering)
                this.turned += turn;
            if (this.distance >= 45 && this.turned >= .5)
                this.phase = 1;
        }
        if (this.phase === 1) {
            if (this.world.player.economy.units > 5) {
                this.phase = 2;
                this.target = -1;
                this.prepareBoostFuel();
            }
            else if (this.target < 0 || !this.world.food.active[this.target] || Math.hypot(this.world.food.x[this.target] - snake.x, this.world.food.y[this.target] - snake.y) > 260) {
                const edge = CONFIG.arenaHalf - 32;
                const distance = TUTORIAL_FOOD_DISTANCE;
                const angle = Math.abs(snake.x + Math.cos(snake.heading) * distance) > edge || Math.abs(snake.y + Math.sin(snake.heading) * distance) > edge ? Math.atan2(-snake.y, -snake.x) : snake.heading;
                this.world.food.clear();
                this.target = this.world.food.add(snake.x + Math.cos(angle) * distance, snake.y + Math.sin(angle) * distance, 1, 1, 0, 2, 9);
            }
        }
        if (this.phase === 2 && command.boost && snake.boosting && snake.lastTravel > 3 && ++this.boostedTicks >= BOOST_PRACTICE_TICKS)
            this.phase = 3;
    }
}
