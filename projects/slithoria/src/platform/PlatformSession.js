/** One lifecycle owner: platform/ad interruptions never erase the app's own pause. */
export class PlatformSession {
    platform;
    prepared = false;
    wanted = false;
    playing = false;
    disposed = false;
    blockers = new Set();
    unsubscribe;
    epoch = 0;
    nextId = 0;
    active = null;
    changed;
    interrupt;
    timeoutMs;
    timers = new Set();
    constructor(platform, changed = () => { }, interrupt = () => { }, timeoutMs = 120000) {
        this.platform = platform;
        this.changed = changed;
        this.interrupt = interrupt;
        this.timeoutMs = timeoutMs;
        this.unsubscribe = platform.onPause(paused => { if (this.disposed)
            return; this.block('platform', paused); if (!paused && !this.disposed)
            this.sync(true); });
    }
    get blocked() { return this.blockers.size > 0; }
    get adTimedOut() { return !!this.active?.done && !this.disposed; }
    get playable() { return this.prepared && this.wanted && !this.blocked && !this.disposed; }
    get adsAvailable() { return this.platform.adsAvailable && !this.disposed; }
    get canRequestAd() { return this.adsAvailable && !this.active && !this.blocked; }
    ready() { if (this.prepared || this.disposed)
        return; this.prepared = true; try {
        this.platform.ready();
    }
    catch { } this.sync(); }
    setPlayable(active) { this.wanted = active; this.sync(); }
    sync(force = false) { const next = this.playable; if (this.playing === next && !force)
        return; this.playing = next; try {
        this.platform.gameplay(next);
    }
    catch { } }
    schedule(callback) { const timer = setTimeout(() => { this.timers.delete(timer); callback(); }, this.timeoutMs); this.timers.add(timer); return timer; }
    clearTimer(timer) { clearTimeout(timer); this.timers.delete(timer); }
    block(reason, value) { if (this.disposed)
        return; const before = this.blocked; if (value)
        this.blockers.add(reason);
    else
        this.blockers.delete(reason); this.sync(); if (before !== this.blocked)
        this.changed(); }
    /** Invalidates a reward's destination without resuming underneath an open ad. */
    invalidate() { this.epoch++; }
    requestAd(kind, applyReward = () => { }) {
        if (!this.adsAvailable)
            return Promise.resolve({ status: 'unavailable', shown: false, rewarded: false });
        if (this.active || this.blocked)
            return Promise.resolve({ status: 'busy', shown: false, rewarded: false });
        return new Promise(resolve => {
            const id = ++this.nextId, reason = `ad:${id}`;
            const tx = { id, epoch: this.epoch, opened: false, earned: false, done: false, timer: 0, finish: () => { } };
            tx.finish = (status, shown = false) => {
                if (tx.done)
                    return;
                tx.done = true;
                this.clearTimer(tx.timer);
                // A timeout resolves the UI wait, but cannot cancel the SDK's request.
                // Keep its lease until close/error so a late open cannot overlap a new ad.
                if (this.active === tx && status !== 'timeout')
                    this.active = null;
                const rewarded = kind === 'rewarded' && tx.earned && tx.epoch === this.epoch && !this.disposed;
                if (status === 'timeout') {
                    this.wanted = false;
                    this.interrupt();
                }
                // Reward application runs while the simulation/input/audio are still suspended.
                let applied = rewarded;
                try {
                    if (rewarded)
                        applyReward();
                }
                catch {
                    status = 'error';
                    applied = false;
                    this.wanted = false;
                    this.interrupt();
                }
                finally {
                    if (this.active !== tx)
                        this.block(reason, false);
                    resolve({ status, shown, rewarded: applied });
                }
            };
            this.active = tx;
            this.block(reason, true);
            if (this.disposed || this.active !== tx || tx.done)
                return;
            tx.timer = this.schedule(() => tx.finish('timeout', tx.opened));
            const events = {
                // A watchdog cannot dismiss an SDK-owned overlay. Only its terminal event can.
                open: () => { if (this.disposed || this.active !== tx)
                    return; tx.opened = true; },
                reward: () => { if (!tx.done && tx.epoch === this.epoch)
                    tx.earned = true; },
                close: (shown) => { if (tx.done) {
                    if (this.active === tx)
                        this.active = null;
                    this.clearTimer(tx.timer);
                    this.block(reason, false);
                    return;
                } tx.finish('closed', shown); },
                error: () => { if (tx.done) {
                    if (this.active === tx)
                        this.active = null;
                    this.clearTimer(tx.timer);
                    this.block(reason, false);
                    return;
                } tx.finish('error', tx.opened); }
            };
            try {
                void Promise.resolve(this.platform.showAd(kind, events)).catch(events.error);
            }
            catch {
                events.error();
            }
        });
    }
    async submitScore(score) { if (this.disposed || !Number.isSafeInteger(score) || score < 0)
        return false; try {
        return await this.platform.submitScore(score);
    }
    catch {
        return false;
    } }
    destroy() { if (this.disposed)
        return; this.epoch++; this.disposed = true; this.wanted = false; this.sync(); this.active?.finish('cancelled'); this.active = null; for (const timer of this.timers)
        clearTimeout(timer); this.timers.clear(); this.unsubscribe(); this.blockers.clear(); this.platform.destroy(); }
}
