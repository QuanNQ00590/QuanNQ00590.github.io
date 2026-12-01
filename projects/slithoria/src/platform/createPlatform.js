import { GD_GAME_ID } from "./config.js";
import { loadGameDistribution } from "./loadGameDistribution.js";
let pending;
export function createPlatform() { return pending ??= loadGameDistribution(GD_GAME_ID); }
