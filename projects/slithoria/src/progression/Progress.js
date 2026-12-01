import { copies } from "../localization.js";
export const SAVE_KEY = 'slithoria.save.v1';
const integer = (n) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : 0;
const ids = (value) => Array.isArray(value) ? [...new Set(value.filter((v) => Number.isInteger(v) && v >= 0 && v < 40))].sort((a, b) => a - b) : [];
const add = (a, b) => Math.min(Number.MAX_SAFE_INTEGER, a + b);
/** Cosmetic guest handle only; never consumes the simulation's seeded random streams. */
export function createGuestName(random = Math.random) { return `Snake${100 + Math.floor(random() * 900)}`; }
export function cleanName(name, fallback = 'Snake') { return Array.from(typeof name === 'string' ? name.replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim() : '').slice(0, 20).join('') || fallback; }
export function cleanSave(value, fallbackName = 'Snake') {
    const raw = value && typeof value === 'object' ? value : {}, p = raw.prefs ?? {}, s = raw.stats ?? {};
    const unlocked = ids([0, 1, 2, 3, 4, ...ids(raw.unlocked)]);
    return { version: 1, prefs: { name: cleanName(p.name, fallbackName), locale: typeof p.locale === 'string' && Object.hasOwn(copies, p.locale) ? p.locale : 'tr', muted: p.muted === true, skin: unlocked.includes(p.skin) ? p.skin : 0, tutorialDone: p.tutorialDone === true }, stats: { food: integer(s.food), kills: integer(s.kills), totalScore: integer(s.totalScore), bestScore: integer(s.bestScore), playTicks: integer(s.playTicks), matches: integer(s.matches) }, unlocked, fresh: ids(raw.fresh).filter(id => id > 4 && unlocked.includes(id)) };
}
export class Progress {
    data = cleanSave({ prefs: { name: createGuestName() } });
    storageState = 'ok';
    dirty = false;
    hasLocalePreference = false;
    hasNamePreference = false;
    storage;
    catalog;
    run = null;
    protectedSave = false;
    legacyImported = false;
    savedStats = { ...this.data.stats };
    savedUnlocked = new Set(this.data.unlocked);
    changedPrefs = new Set();
    acknowledged = new Set();
    defaultPrefs = new Set();
    constructor(storage, catalog) {
        this.storage = storage;
        this.catalog = catalog;
        if (!storage) {
            this.storageState = 'unavailable';
            return;
        }
        try {
            const stored = storage.getItem(SAVE_KEY);
            if (stored !== null) {
                let raw;
                try {
                    raw = JSON.parse(stored);
                }
                catch {
                    this.storageState = 'unreadable';
                    this.protectedSave = true;
                    return;
                }
                if (!raw || typeof raw !== 'object' || raw.version !== 1) {
                    this.storageState = raw?.version > 1 ? 'future' : 'unreadable';
                    this.protectedSave = true;
                    return;
                }
                const guestName = this.data.prefs.name;
                this.data = cleanSave(raw, guestName);
                this.legacyImported = raw.legacyMigration === 1;
                this.savedStats = { ...this.data.stats };
                this.savedUnlocked = new Set(this.data.unlocked);
                this.hasLocalePreference = typeof raw.prefs?.locale === 'string' && Object.hasOwn(copies, raw.prefs.locale) && raw.preferenceFlags?.locale !== false;
                this.hasNamePreference = !!cleanName(raw.prefs?.name, '') && raw.preferenceFlags?.name !== false;
                // Replace only a known, unchosen old placeholder. An explicit or ambiguous
                // historical "Pelin" may be the player's real choice and must survive.
                if (!cleanName(raw.prefs?.name, '') || (raw.prefs.name === 'Pelin' && raw.preferenceFlags?.name === false)) {
                    this.data.prefs.name = guestName;
                    this.defaultPrefs.add('name');
                    this.dirty = true;
                }
            }
            else {
                const csv = (key) => (storage.getItem(key) ?? '').split(',').filter(x => /^\d+$/.test(x.trim())).map(Number);
                const unlocked = ids([0, 1, 2, 3, 4, ...csv('UnlockedSkins')]);
                this.data = cleanSave({ ...this.data, unlocked, fresh: csv('NewSkinIds'), prefs: { ...this.data.prefs, skin: Number(storage.getItem('SelectedSkinID')) } });
                this.dirty = true;
            }
            this.unlock();
        }
        catch {
            this.storageState = 'unavailable';
            this.protectedSave = true;
        }
    }
    get needsLegacyImport() { return !this.legacyImported && !this.protectedSave; }
    importLegacy(read) {
        if (!this.needsLegacyImport || read.status !== 'ok' || this.run)
            return false;
        const v = read.values, s = this.data.stats;
        const count = (value) => { const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value) : NaN; return Number.isFinite(n) && n >= 0 ? Math.min(Number.MAX_SAFE_INTEGER, Math.floor(n)) : 0; };
        for (const [key, old] of [['food', 'TotalFoodCount'], ['kills', 'TotalKillCount'], ['totalScore', 'TotalPlayerScore'], ['bestScore', 'PlayerBestScore'], ['matches', 'TotalMatchCount']])
            s[key] = Math.max(s[key], count(v[old]));
        s.playTicks = Math.max(s.playTicks, Math.min(Number.MAX_SAFE_INTEGER, count(v.TotalPlayTime) * 60));
        if (!this.hasNamePreference && typeof v.PlayerName === 'string' && v.PlayerName.trim())
            this.preferences({ name: cleanName(v.PlayerName) });
        // Imported totals are a baseline, not new earnings to add again in another tab.
        this.savedStats = { ...s };
        this.legacyImported = true;
        this.dirty = true;
        this.unlock();
        return true;
    }
    begin(id) { if (!id || this.run?.id === id)
        return; this.run = { id, ticks: 0, pickups: 0, kills: 0, score: 0, dead: false, peak: 0, finished: false, matchCounted: false, revived: false }; }
    canResume(id) { const r = this.run; return !!r && r.id === id && r.finished && r.dead && !r.revived; }
    /** A live winner finishes a match without inventing a death or a revive opportunity. */
    complete(id) { const r = this.run; if (!r || r.id !== id || r.finished)
        return false; r.finished = true; r.dead = false; if (!r.matchCounted) {
        this.data.stats.matches = add(this.data.stats.matches, 1);
        r.matchCounted = true;
    } this.dirty = true; this.unlock(); return true; }
    resume(id) { if (!this.canResume(id))
        return false; const r = this.run; r.finished = false; r.dead = false; r.revived = true; return true; }
    observe(id, snapshot) {
        const run = this.run;
        if (!run || run.id !== id || run.finished)
            return [];
        const ticks = integer(snapshot.ticks), pickups = integer(snapshot.pickups), kills = integer(snapshot.kills), score = integer(snapshot.score), collectedPoints = integer(snapshot.collectedPoints ?? pickups);
        if (ticks < run.ticks || pickups < run.pickups || kills < run.kills || collectedPoints < (run.collectedPoints ?? run.pickups))
            return [];
        const stats = this.data.stats, foodDelta = pickups - run.pickups;
        stats.food = add(stats.food, foodDelta);
        stats.totalScore = add(stats.totalScore, collectedPoints - (run.collectedPoints ?? run.pickups));
        stats.kills = add(stats.kills, kills - run.kills);
        stats.playTicks = add(stats.playTicks, ticks - run.ticks);
        stats.bestScore = Math.max(stats.bestScore, score);
        run.ticks = ticks;
        run.pickups = pickups;
        run.collectedPoints = collectedPoints;
        run.kills = kills;
        run.score = score;
        run.peak = Math.max(run.peak, score);
        run.dead = snapshot.dead;
        if (snapshot.dead) {
            run.finished = true;
            if (!run.matchCounted) {
                stats.matches = add(stats.matches, 1);
                run.matchCounted = true;
            }
        }
        this.dirty = true;
        return this.unlock();
    }
    progress(key) { return this.progressIn(this.data, key); }
    progressIn(data, key) {
        const s = data.stats, r = this.run;
        switch (key) {
            case 'RunPlayerScore': return r?.score ?? 0;
            case 'RunKillCount': return r?.kills ?? 0;
            case 'RunFoodCount': return r?.pickups ?? 0;
            case 'TotalFoodCount': return s.food;
            case 'TotalKillCount': return s.kills;
            case 'TotalPlayerScore': return s.totalScore;
            case 'PlayerBestScore': return s.bestScore;
            case 'TotalPlayTime': return s.playTicks / 60;
            case 'TotalMatchCount': return s.matches;
        }
    }
    unlock(data = this.data) {
        const fresh = [];
        for (const skin of this.catalog)
            if (!data.unlocked.includes(skin.id) && (!skin.mission || this.progressIn(data, skin.mission.key) >= skin.mission.target)) {
                data.unlocked.push(skin.id);
                data.fresh.push(skin.id);
                fresh.push(skin.id);
                if (data === this.data)
                    this.dirty = true;
            }
        data.unlocked.sort((a, b) => a - b);
        return fresh;
    }
    preferences(patch) { this.data = cleanSave({ ...this.data, prefs: { ...this.data.prefs, ...patch } }, this.data.prefs.name); for (const key of Object.keys(patch))
        this.changedPrefs.add(key); if (patch.locale !== undefined) {
        this.hasLocalePreference = true;
        this.defaultPrefs.delete('locale');
    } if (patch.name !== undefined) {
        this.hasNamePreference = true;
        this.defaultPrefs.delete('name');
    } this.dirty = true; }
    /** SDK metadata is a fallback, never an explicit user edit in this or another tab. */
    platformDefaults(patch) {
        const accepted = {};
        if (patch.locale !== undefined && !this.hasLocalePreference) {
            accepted.locale = patch.locale;
            this.defaultPrefs.add('locale');
        }
        if (patch.name !== undefined && !this.hasNamePreference) {
            accepted.name = patch.name;
            this.defaultPrefs.add('name');
        }
        if (!Object.keys(accepted).length)
            return false;
        this.data = cleanSave({ ...this.data, prefs: { ...this.data.prefs, ...accepted } });
        this.dirty = true;
        return true;
    }
    acknowledge(id) { this.data.fresh = this.data.fresh.filter(n => n !== id); this.acknowledged.add(id); this.dirty = true; }
    flush() {
        if (!this.dirty)
            return this.storageState === 'ok';
        if (!this.storage || this.protectedSave)
            return false;
        try {
            const stored = this.storage.getItem(SAVE_KEY);
            let raw;
            if (stored !== null) {
                try {
                    raw = JSON.parse(stored);
                }
                catch {
                    this.storageState = 'unreadable';
                    this.protectedSave = true;
                    return false;
                }
                if (!raw || typeof raw !== 'object' || raw.version !== 1) {
                    this.storageState = raw?.version > 1 ? 'future' : 'unreadable';
                    this.protectedSave = true;
                    return false;
                }
            }
            const current = cleanSave(raw, this.data.prefs.name), merged = cleanSave(this.data);
            // Reconcile an old tab with the last completed write, adding only its own
            // progress since its successful flush. This is not an atomic cross-tab lock.
            for (const key of ['food', 'kills', 'totalScore', 'playTicks', 'matches'])
                merged.stats[key] = add(Math.max(current.stats[key], this.savedStats[key]), Math.max(0, this.data.stats[key] - this.savedStats[key]));
            merged.stats.bestScore = Math.max(current.stats.bestScore, this.data.stats.bestScore);
            merged.unlocked = ids([...current.unlocked, ...this.data.unlocked]);
            merged.fresh = ids([...current.fresh, ...this.data.fresh.filter(id => !this.savedUnlocked.has(id) && !current.unlocked.includes(id))]);
            this.unlock(merged);
            merged.fresh = merged.fresh.filter(id => !this.acknowledged.has(id));
            merged.prefs = stored === null ? { ...this.data.prefs } : { ...current.prefs };
            const flags = {
                locale: stored === null ? this.hasLocalePreference : typeof raw.prefs?.locale === 'string' && Object.hasOwn(copies, raw.prefs.locale) && raw.preferenceFlags?.locale !== false,
                name: stored === null ? this.hasNamePreference : !!cleanName(raw.prefs?.name, '') && raw.preferenceFlags?.name !== false
            };
            for (const key of this.defaultPrefs)
                if (!flags[key])
                    Object.assign(merged.prefs, { [key]: this.data.prefs[key] });
            for (const key of this.changedPrefs)
                Object.assign(merged.prefs, { [key]: this.data.prefs[key] });
            if (this.changedPrefs.has('locale'))
                flags.locale = this.hasLocalePreference;
            if (this.changedPrefs.has('name'))
                flags.name = this.hasNamePreference;
            this.storage.setItem(SAVE_KEY, JSON.stringify({ ...raw, ...merged, preferenceFlags: flags, legacyMigration: this.legacyImported || raw?.legacyMigration === 1 ? 1 : undefined }));
            // Keep active input/locale/skin state under this tab's explicit UI control.
            this.data = { ...merged, prefs: this.data.prefs };
            this.hasLocalePreference ||= flags.locale;
            this.hasNamePreference ||= flags.name;
            this.savedStats = { ...merged.stats };
            this.savedUnlocked = new Set(merged.unlocked);
            this.changedPrefs.clear();
            this.defaultPrefs.clear();
            this.acknowledged.clear();
            this.dirty = false;
            this.storageState = 'ok';
            return true;
        }
        catch {
            this.storageState = 'unavailable';
            return false;
        }
    }
}
