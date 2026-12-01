import { BufferedEffects } from "./BufferedEffects.js";
const sounds = { pickup: { file: 'pickup', volume: .3 }, grow: { file: 'grow', volume: .18 }, boost: { file: 'boost', volume: .3 }, result: { file: 'result', volume: .5 }, unlock: { file: 'unlock', volume: .56 }, click: { file: 'click', volume: .5 } };
/** User mute and temporary system suspension have separate ownership. */
export class AudioBus {
    muted = false;
    suspended = false;
    unlocked = false;
    effects;
    music;
    hiss;
    voices;
    musicWanted = false;
    boosting = false;
    lastPickup = -Infinity;
    prepared = new Set();
    preparing = new Map();
    boostPlaying = false;
    disposed = false;
    constructor(make = () => new Audio(), effects = typeof AudioContext === 'function' ? new BufferedEffects() : null) {
        this.effects = effects;
        this.music = make();
        this.music.src = './assets/audio/music.webm';
        this.music.loop = true;
        this.music.preload = 'none';
        this.music.volume = .1;
        this.hiss = effects ? null : make();
        if (this.hiss) {
            this.hiss.src = './assets/audio/boost.webm';
            this.hiss.preload = 'none';
            this.hiss.volume = .3;
        }
        this.voices = effects ? [] : Array.from({ length: 8 }, make);
        for (const voice of this.voices) {
            voice.preload = 'none';
            voice.src = './assets/audio/silence.wav';
        }
    }
    play(voice) { try {
        void voice.play().catch(() => { });
    }
    catch { /* Missing codec/audio permission must not stop the game. */ } }
    restore(voice, pending) { clearTimeout(pending.timer); this.preparing.delete(voice); voice.pause(); voice.src = pending.src; voice.loop = pending.loop; }
    cancelPreparation() { for (const [voice, pending] of this.preparing)
        this.restore(voice, pending); }
    prepare(voice) {
        if (this.preparing.has(voice) || this.prepared.has(voice) && !voice.error)
            return;
        this.prepared.delete(voice);
        const pending = { src: voice.src, loop: voice.loop, timer: 0 };
        const finish = (ok) => {
            if (this.disposed || this.preparing.get(voice) !== pending)
                return;
            this.restore(voice, pending);
            if (ok)
                this.prepared.add(voice);
            this.sync();
        };
        pending.timer = setTimeout(() => finish(false), 15000);
        this.preparing.set(voice, pending);
        // A silent source avoids relying on programmatic volume support on phones.
        voice.src = './assets/audio/silence.wav';
        voice.loop = false;
        try {
            void voice.play().then(() => finish(true), () => finish(false));
        }
        catch {
            finish(false);
        }
    }
    syncBoost() {
        if (this.effects) {
            this.effects.setBoost(this.boosting && this.unlocked && !this.muted && !this.suspended);
            return;
        }
        const hiss = this.hiss;
        if (this.boosting && this.unlocked && !this.muted && !this.suspended && this.prepared.has(hiss)) {
            if (!this.boostPlaying) {
                this.boostPlaying = true;
                hiss.currentTime = 0;
                this.play(hiss);
            }
        }
        else {
            this.boostPlaying = false;
            if (!this.preparing.has(hiss) && !hiss.paused)
                hiss.pause();
        }
    }
    sync() {
        if (this.disposed)
            return;
        if (this.unlocked && !this.muted && !this.suspended && this.musicWanted && this.prepared.has(this.music)) {
            if (this.music.paused)
                this.play(this.music);
        }
        else if (!this.preparing.has(this.music) && !this.music.paused)
            this.music.pause();
        if (this.muted || this.suspended) {
            this.boosting = false;
            for (const voice of this.voices)
                if (!this.preparing.has(voice) && !voice.paused)
                    voice.pause();
        }
        this.effects?.setActive(this.unlocked && !this.muted && !this.suspended);
        this.syncBoost();
    }
    /** Prepares buffered effects without granting playback or touching media elements. */
    warmup() { if (!this.disposed)
        this.effects?.warmup(); }
    /** Call synchronously from a real user gesture: permission can be per element. */
    unlock() { if (this.disposed)
        return; this.unlocked = true; this.effects?.unlock(); for (const voice of [this.music, ...(this.hiss ? [this.hiss] : []), ...this.voices])
        this.prepare(voice); this.sync(); }
    setMuted(muted) { if (muted && !this.muted)
        this.cancelPreparation(); this.muted = muted; this.sync(); }
    setSuspended(suspended) { if (suspended && !this.suspended)
        this.cancelPreparation(); this.suspended = suspended; this.sync(); }
    setMusic(wanted) { this.musicWanted = wanted; this.sync(); }
    setBoost(boosting) {
        if (this.disposed || this.boosting === boosting)
            return;
        this.boosting = boosting;
        this.syncBoost();
    }
    sound(sound, now = performance.now()) {
        if (this.disposed || !this.unlocked || this.muted || this.suspended)
            return;
        if (sound === 'pickup') {
            if (now - this.lastPickup < 55)
                return;
            this.lastPickup = now;
        }
        const entry = sounds[sound];
        if (this.effects) {
            this.effects.sound(sound, entry.volume);
            return;
        }
        const file = `/${entry.file}.webm`, available = (v) => this.prepared.has(v) && (v.paused || v.ended);
        // Reuse a decoded source when possible; assigning src again starts another media load.
        const voice = this.voices.find(v => available(v) && v.src.endsWith(file)) ?? this.voices.find(available);
        if (!voice)
            return;
        if (voice.error || !voice.src.endsWith(file))
            voice.src = `./assets/audio${file}`;
        voice.volume = entry.volume;
        voice.currentTime = 0;
        this.play(voice);
    }
    destroy() { if (this.disposed)
        return; this.disposed = true; this.cancelPreparation(); this.prepared.clear(); this.effects?.destroy(); for (const voice of [this.music, ...(this.hiss ? [this.hiss] : []), ...this.voices]) {
        voice.pause();
        voice.src = '';
    } }
}
