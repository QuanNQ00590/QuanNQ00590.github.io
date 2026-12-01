/**
 * Total population is player + bots: minimum 10, initial 20, maximum 30.
 * Its lifetime follows the device session; restarting a match must not reset it.
 * Feed unrounded RAF timestamps from eligible normal gameplay only. Call
 * invalidateSamples() on pause/hidden/ad/recovery transitions even if RAF stops
 * completely between those transitions. No DOM, clock, RAF or imports are owned.
 */
export class PopulationPolicy {
    limits = Object.freeze({
        minBots: 9, initialBots: 19, maxBots: 29,
        windowMs: 3000, evaluateEveryMs: 1000,
        healthyFps: 58, healthyP95Ms: 22, growAfterMs: 12000,
        lowFps: 50, lowP95Ms: 32, shrinkAfterMs: 3000,
        changeCooldownMs: 6000,
    });
    samples = new Float64Array(1024);
    start = 0;
    count = 0;
    sumMs = 0;
    previousMs = null;
    activeMs = 0;
    lastEvaluationMs = 0;
    lastDecisionMs = null;
    healthyMs = 0;
    lowMs = 0;
    target = 19;
    metrics = null;
    constructor(initialBots = 19) { this.reset(initialBots); }
    get targetBots() { return this.target; }
    reset(initialBots = 19) {
        this.target = Number.isFinite(initialBots)
            ? Math.max(this.limits.minBots, Math.min(this.limits.maxBots, Math.floor(initialBots)))
            : this.limits.initialBots;
        this.activeMs = 0;
        this.lastDecisionMs = null;
        this.invalidateSamples();
    }
    /** Forget contaminated intervals/streaks but retain target and active cooldown. */
    invalidateSamples() {
        this.start = this.count = this.sumMs = 0;
        this.previousMs = null;
        this.healthyMs = this.lowMs = 0;
        this.lastEvaluationMs = this.activeMs;
        this.metrics = null;
    }
    observeFrame(nowMs, eligible) {
        if (!eligible || !Number.isFinite(nowMs)) {
            this.invalidateSamples();
            return null;
        }
        const previous = this.previousMs;
        this.previousMs = nowMs;
        if (previous === null)
            return null;
        const interval = nowMs - previous;
        if (!(interval > 0)) {
            this.invalidateSamples();
            return null;
        }
        this.activeMs += interval;
        if (this.count === this.samples.length) {
            this.sumMs -= this.samples[this.start];
            this.start = (this.start + 1) % this.samples.length;
            this.count--;
        }
        this.samples[(this.start + this.count) % this.samples.length] = interval;
        this.count++;
        this.sumMs += interval;
        // Keep the shortest complete interval suffix spanning at least the window.
        // A long visible stall remains real evidence; no dt clamp or FPS epsilon.
        while (this.count > 1 && this.sumMs - this.samples[this.start] >= this.limits.windowMs) {
            this.sumMs -= this.samples[this.start];
            this.start = (this.start + 1) % this.samples.length;
            this.count--;
        }
        if (this.sumMs < this.limits.windowMs
            || this.activeMs - this.lastEvaluationMs < this.limits.evaluateEveryMs)
            return null;
        // Do not convert one long frame into many consecutive bad/good evaluations.
        const evidenceMs = Math.min(this.limits.evaluateEveryMs, this.activeMs - this.lastEvaluationMs);
        this.lastEvaluationMs = this.activeMs;
        const ordered = new Array(this.count);
        for (let i = 0; i < this.count; i++)
            ordered[i] = this.samples[(this.start + i) % this.samples.length];
        ordered.sort((a, b) => a - b);
        const fps = this.count * 1000 / this.sumMs;
        const frameP95Ms = ordered[Math.min(this.count - 1, Math.floor(this.count * .95))];
        this.metrics = { fps, frameP95Ms, windowMs: this.sumMs, frames: this.count };
        const low = fps < this.limits.lowFps || frameP95Ms > this.limits.lowP95Ms;
        const healthy = fps >= this.limits.healthyFps && frameP95Ms <= this.limits.healthyP95Ms;
        if (low) {
            this.lowMs = Math.min(this.limits.shrinkAfterMs, this.lowMs + evidenceMs);
            this.healthyMs = 0;
        }
        else if (healthy) {
            this.healthyMs = Math.min(this.limits.growAfterMs, this.healthyMs + evidenceMs);
            this.lowMs = 0;
        }
        else {
            this.healthyMs = this.lowMs = 0;
        }
        if (this.lastDecisionMs !== null
            && this.activeMs - this.lastDecisionMs < this.limits.changeCooldownMs)
            return null;
        let delta;
        let reason;
        if (this.lowMs >= this.limits.shrinkAfterMs && this.target > this.limits.minBots) {
            delta = -1;
            reason = 'sustained-low-fps';
        }
        else if (this.healthyMs >= this.limits.growAfterMs && this.target < this.limits.maxBots) {
            delta = 1;
            reason = 'sustained-healthy-fps';
        }
        else
            return null;
        this.target += delta;
        this.lastDecisionMs = this.activeMs;
        this.healthyMs = this.lowMs = 0;
        return { targetBots: this.target, delta, reason, ...this.metrics, activeMs: this.activeMs };
    }
    snapshot() {
        return {
            targetBots: this.target, totalTarget: this.target + 1,
            activeMs: this.activeMs, retainedFrames: this.count, retainedMs: this.sumMs,
            healthyMs: this.healthyMs, lowMs: this.lowMs,
            cooldownRemainingMs: this.lastDecisionMs === null ? 0
                : Math.max(0, this.limits.changeCooldownMs - (this.activeMs - this.lastDecisionMs)),
            metrics: this.metrics ? { ...this.metrics } : null,
        };
    }
}
