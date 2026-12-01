import { Arena, HABITAT, BIG_START_UNITS } from "./simulation/Arena.js";
import { botNamesForLocale } from "./simulation/BotNames.js";
import { PopulationPolicy } from "./simulation/PopulationPolicy.js";
import { Tutorial } from "./simulation/Tutorial.js";
import { FixedClock, CONFIG } from "./simulation/World.js";
import { Renderer } from "./render/Renderer.js";
import { InputController } from "./input/InputController.js";
import { isGameEvent } from "./input/EventOwnership.js";
import { loadSprites } from "./art/Sprites.js";
import { loadCatalog } from "./progression/Catalog.js";
import { Progress, cleanName } from "./progression/Progress.js";
import { readLegacySave } from "./progression/LegacySave.js";
import { AudioBus } from "./audio/AudioBus.js";
import { createPlatform } from "./platform/createPlatform.js";
import { PlatformSession } from "./platform/PlatformSession.js";
import { bindPlatformPreferences } from "./platform/bindPreferences.js";
import { platformLocale } from "./platform/locale.js";
import { TARGET, TEST_REWARDS } from "./platform/config.js";
import { CanvasUI } from "./ui/CanvasUI.js";
import { GLOverlay } from "./ui/GLOverlay.js";
import { UIPointer } from "./ui/UIPointer.js";
import { CanvasViewport } from "./ui/CanvasViewport.js";
import { uiCopy } from "./ui/copy.js";
const seed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const testRewards = TARGET === 'local' && TEST_REWARDS;
/** Owns game state; visible presentation is exclusively the WebGL canvas. */
export class GameApp {
    ui = new CanvasUI();
    audio = new AudioBus();
    clock = new FixedClock();
    population = new PopulationPolicy();
    input;
    pointer;
    canvas;
    nameInput;
    renderer;
    overlay;
    world;
    progress;
    platform;
    screen = 'loading';
    mode = 'arena';
    locale = 'tr';
    preview = 0;
    goal = -1;
    offer = BIG_START_UNITS[seed() % 4];
    busy = false;
    skinBusy = false;
    notice = '';
    error = '';
    editing = false;
    nameDraft = '';
    fps = 'FPS —';
    tutorial = null;
    testDeathEnabled = testRewards ? false : null;
    catalog = [];
    sprites = [];
    backStack = [];
    savedWorld = null;
    countdown = 0;
    tutorialReturning = false;
    ready = false;
    lost = false;
    restoring = false;
    graphicsVersion = 0;
    previous = 0;
    raf = 0;
    frames = 0;
    fpsAt = 0;
    saveAt = 0;
    goalAt = 0;
    toastUntil = 0;
    toast = '';
    foreground = true;
    runToken = '';
    session = Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16)).join('-');
    restarts = 0;
    points = new Float64Array(2);
    quads = [];
    samples = [];
    skinVersion = 0;
    initialized = false;
    booting = true;
    abort = new AbortController();
    unbind = () => { };
    pokiInteracted = false;
    pokiHasPlayed = false;
    pokiTutorialControlled = false;
    pokiInteractionPending = false;
    pokiTutorialPending = null;
    pokiInteractionTimer;
    viewport;
    constructor(canvas, nameInput) {
        this.canvas = canvas;
        this.nameInput = nameInput;
        this.pointer = new UIPointer(canvas, this.ui, id => { void this.action(id); }, () => this.gesture(), () => this.screen !== 'play' || this.countdown > 0 || this.busy || !this.ready || !!this.platform?.blocked, (type, touches) => this.input.routeTouch(type, touches), TARGET === 'poki');
        this.input = new InputController(canvas);
        const o = { signal: this.abort.signal };
        this.viewport = new CanvasViewport(canvas, TARGET === 'yandex', () => { this.input.reset(); this.pointer.reset(); this.ui.invalidate(); this.clock.reset(); this.previous = 0; });
        nameInput.addEventListener('input', () => { this.nameDraft = nameInput.value; this.ui.invalidate(); }, o);
        nameInput.addEventListener('keydown', e => { if (e.code === 'Enter' && !e.isComposing) {
            e.preventDefault();
            this.finishName();
        } }, o);
        nameInput.addEventListener('blur', () => this.finishName(), o);
        window.addEventListener('keydown', this.key, o);
        if (TARGET === 'poki')
            for (const type of ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'keydown'])
                window.addEventListener(type, this.pokiInteraction, o);
        window.addEventListener('resize', () => { this.input.reset(); this.pointer.reset(); this.ui.invalidate(); this.clock.reset(); this.previous = 0; }, o);
        // A visible iframe can lose focus without visibilitychange (ads, tab picker, another window).
        window.addEventListener('blur', () => { this.foreground = false; this.interrupt(); }, o);
        window.addEventListener('focus', () => { this.foreground = true; this.sync(); }, o);
        document.addEventListener('visibilitychange', () => { if (document.hidden)
            this.interrupt();
        else
            this.sync(); }, o);
        window.addEventListener('pagehide', () => { this.foreground = false; this.interrupt(); this.save(); }, o);
        window.addEventListener('pageshow', () => { this.foreground = !document.hidden; this.sync(); }, o);
        for (const type of ['selectstart', 'dragstart'])
            canvas.addEventListener(type, e => e.preventDefault(), o);
        canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.ready = false; this.graphicsVersion++; this.interrupt(); cancelAnimationFrame(this.raf); this.overlay?.destroy(); this.renderer?.destroy(); this.ui.invalidate(); }, o);
        canvas.addEventListener('webglcontextrestored', () => { this.lost = false; if (!this.booting)
            void this.restoreGraphics(); }, o);
        window.visualViewport?.addEventListener('resize', () => { this.canvas.style.height = this.editing ? window.visualViewport.height + 'px' : '100dvh'; this.ui.invalidate(); }, o);
    }
    copy() { return uiCopy(this.locale); }
    gesture() { this.audio.unlock(); }
    playable() { return this.ready && this.screen === 'play' && !this.countdown && !document.hidden && this.foreground && !this.busy && !this.platform?.blocked; }
    syncPlatform(playable) {
        const sdkPlaying = playable && (TARGET !== 'poki' || this.pokiInteracted && (!this.tutorial || this.pokiTutorialControlled));
        if (TARGET === 'poki' && sdkPlaying)
            this.pokiHasPlayed = true;
        this.platform?.setPlayable(sdkPlaying);
    }
    pokiInteraction = (event) => {
        if (!event.isTrusted || !this.ready || this.busy || this.platform?.blocked || event.target === this.nameInput)
            return;
        const activation = event.type === 'touchstart' || event.type === 'pointerdown' && event.button === 0 || event.type === 'keydown' && ['Tab', 'Enter', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code);
        if (!activation && !this.pokiInteracted && !this.pokiInteractionPending)
            return;
        let controlled = false;
        if (this.tutorial && !this.pokiTutorialControlled && this.playable() && isGameEvent(event)) {
            const head = this.renderer.headScreen(this.world.player.snake);
            controlled = this.input.snapshot(head.x, head.y).steering;
        }
        if (activation && !this.pokiInteracted)
            this.pokiInteractionPending = true;
        if (controlled)
            this.pokiTutorialPending = this.tutorial;
        if (!this.pokiInteractionPending && !this.pokiTutorialPending || this.pokiInteractionTimer !== undefined)
            return;
        // A later task, not a microtask: every window bubble listener must see the real event first.
        this.pokiInteractionTimer = setTimeout(() => {
            this.pokiInteractionTimer = undefined;
            if (this.abort.signal.aborted)
                return;
            if (this.pokiInteractionPending)
                this.pokiInteracted = true;
            if (this.pokiTutorialPending && this.pokiTutorialPending === this.tutorial)
                this.pokiTutorialControlled = true;
            this.pokiInteractionPending = false;
            this.pokiTutorialPending = null;
            this.syncPlatform(this.playable());
        }, 0);
    };
    sync() {
        const playable = this.playable();
        this.input.setActive(playable);
        if (!playable)
            this.pointer.reset();
        this.syncPlatform(playable);
        this.audio.setMusic(playable);
        this.audio.setSuspended(!playable);
        if (!playable)
            this.audio.setBoost(false);
        this.population.invalidateSamples();
        this.clock.reset();
        this.previous = 0;
        this.ui.invalidate();
    }
    setScreen(screen) { this.screen = screen; this.ui.focus = ''; this.sync(); if (screen !== 'play')
        this.save(); }
    interrupt() { if (this.screen === 'play')
        this.setScreen('pause');
    else
        this.sync(); this.save(); }
    save() { this.progress?.flush(); }
    open(screen) { if (this.screen === 'play')
        this.setScreen('pause'); this.backStack.push(this.screen); this.setScreen(screen); if (screen === 'skins') {
        this.preview = this.progress.data.prefs.skin;
        void this.loadPreviews().catch(() => { this.notice = this.copy().loadFailed; });
    } }
    back() { this.finishName(); this.setScreen(this.backStack.pop() ?? 'home'); }
    finishName() { if (!this.editing)
        return; this.editing = false; this.canvas.style.height = '100dvh'; const name = cleanName(this.nameInput.value, this.progress.data.prefs.name); this.nameDraft = name; this.progress.preferences({ name }); this.world.player.name = name; this.world.setNamePool(botNamesForLocale(this.locale)); if (this.savedWorld) {
        this.savedWorld.player.name = name;
        this.savedWorld.setNamePool(botNamesForLocale(this.locale));
    } this.nameInput.blur(); this.ui.invalidate(); this.save(); }
    async boot() {
        try {
            this.renderer = new Renderer(this.canvas);
            this.overlay = new GLOverlay(this.renderer.gl);
            this.raf = requestAnimationFrame(this.frame);
            const platformPending = createPlatform();
            const [sprites, catalog] = await Promise.all([loadSprites(), loadCatalog()]);
            this.sprites = sprites;
            this.catalog = catalog;
            let storage = null;
            try {
                storage = localStorage;
            }
            catch { /* Storage restrictions do not prevent play. */ }
            this.progress = new Progress(storage, catalog);
            if (this.progress.needsLegacyImport) {
                let factory;
                try {
                    factory = indexedDB;
                }
                catch { }
                this.progress.importLegacy(await readLegacySave(factory));
            }
            this.progress.platformDefaults({ locale: platformLocale(undefined, navigator.languages?.find(l => /^(tr|en|ru|de|es|fr|pt|ja)(-|$)/i.test(l)) ?? navigator.language) });
            this.locale = this.progress.data.prefs.locale;
            document.documentElement.lang = this.locale;
            this.world = new Arena({ headHead: 'both', boostCredit: 3, boostPoints: 3 }, seed(), botNamesForLocale(this.locale), HABITAT.maxBots);
            this.world.playerDeathEnabled = this.testDeathEnabled ?? true;
            this.world.prepareHabitat();
            this.applyPreferences();
            const adapter = await platformPending;
            this.platform = new PlatformSession(adapter, () => this.sync(), () => this.interrupt());
            this.viewport.attach(adapter);
            this.unbind = bindPlatformPreferences(adapter, this.progress, () => { this.applyPreferences(); this.ui.invalidate(); this.save(); });
            await Promise.all([this.renderer.load(sprites, this.world.actors.filter(a => a.snake.alive || a.slot === 0).map(a => a.skinId)), this.ui.load(sprites), document.fonts.load('16px Alata'), document.fonts.load('700 24px Fredoka')]);
            await Promise.all([this.renderer.loadSkin(this.progress.data.prefs.skin), this.loadPreviews(), this.ui.loadSkin(37)]);
            await this.renderer.loadSkinsGradually(sprites.filter(s => s.kind === 'head').map(s => s.id));
            this.ready = true;
            this.finishBoot();
        }
        catch (error) {
            console.error(error);
            this.error = this.copy().loadFailed;
            this.screen = 'error';
            this.ui.invalidate();
            if (!this.renderer)
                this.drawFallback();
        }
        finally {
            this.booting = false;
            if (!this.lost && this.renderer?.gl.isContextLost() === false && this.graphicsVersion > 0)
                void this.restoreGraphics();
        }
    }
    finishBoot() { if (this.initialized)
        return; this.initialized = true; this.audio.warmup(); this.platform?.ready(); this.chooseGoal(performance.now()); if (this.progress.data.prefs.tutorialDone)
        this.setScreen('home');
    else
        this.startTutorial(); this.registerTools(); }
    applyPreferences() { if (!this.progress)
        return; const p = this.progress.data.prefs; this.locale = p.locale; document.documentElement.lang = p.locale; this.audio.setMuted(p.muted); this.preview = p.skin; this.nameDraft = p.name; if (this.world) {
        this.world.player.skinId = this.world.player.snake.skin = p.skin;
        this.world.player.name = p.name;
        this.world.setNamePool(botNamesForLocale(p.locale));
    } if (this.savedWorld) {
        this.savedWorld.player.name = p.name;
        this.savedWorld.setNamePool(botNamesForLocale(p.locale));
    } }
    async loadPreviews() { const id = this.preview; await Promise.all([...[id, (id + 39) % 40, (id + 1) % 40, this.progress.data.prefs.skin].map(n => this.ui.loadSkin(n)), ...(this.screen === 'skins' ? [this.ui.loadCollectionHeads()] : [])]); }
    async equip() {
        if (this.skinBusy || !this.progress.data.unlocked.includes(this.preview))
            return;
        const id = this.preview, version = ++this.skinVersion, renderer = this.renderer;
        this.skinBusy = true;
        this.ui.invalidate();
        try {
            await renderer.loadSkin(id);
            if (version !== this.skinVersion || renderer !== this.renderer || !this.ready)
                return;
            this.progress.preferences({ skin: id });
            this.world.player.skinId = this.world.player.snake.skin = id;
            if (this.savedWorld)
                this.savedWorld.player.skinId = this.savedWorld.player.snake.skin = id;
            this.progress.acknowledge(id);
            this.save();
        }
        catch {
            this.notice = this.copy().loadFailed;
        }
        finally {
            if (version === this.skinVersion) {
                this.skinBusy = false;
                this.ui.invalidate();
            }
        }
    }
    begin(mode, units = 5) {
        if (!this.ready)
            return false;
        this.platform?.invalidate();
        if (this.tutorial)
            this.finishTutorial();
        this.save();
        this.world.reset(seed());
        if (mode === 'survivor')
            this.world.prepareSurvivor(20);
        else
            this.world.prepareHabitat(this.population.targetBots);
        if (!this.world.enterPlayer(units)) {
            this.notice = this.copy().rewardUnavailable;
            return false;
        }
        this.mode = mode === 'survivor' ? 'survivor' : 'arena';
        this.applyPreferences();
        this.runToken = `${this.session}:${this.world.runId}`;
        this.progress.begin(this.runToken);
        this.observe();
        this.restarts++;
        this.samples = [];
        this.backStack = [];
        this.notice = '';
        this.input.reset();
        this.pointer.reset();
        this.setScreen('play');
        this.canvas.focus();
        return true;
    }
    async reward(kind) {
        if (!this.ready || this.busy || this.platform?.blocked || this.tutorial || (!testRewards && !this.platform?.canRequestAd))
            return;
        if (kind === 'big' && this.screen !== 'modes' || kind === 'revive' && (this.screen !== 'result' || !this.world.canLiveRevive || !this.progress.canResume(this.runToken)))
            return;
        const world = this.world, run = world.runId, token = this.runToken, units = this.offer, plan = kind === 'revive' ? world.prepareEntry() : undefined;
        if (kind === 'revive' && !plan) {
            this.notice = this.copy().rewardUnavailable;
            this.ui.invalidate();
            return;
        }
        this.busy = true;
        this.notice = '';
        this.sync();
        try {
            const grant = () => {
                if (world !== this.world || run !== world.runId || token !== this.runToken)
                    throw Error('Stale reward');
                if (kind === 'big') {
                    if (!this.begin('big', units))
                        throw Error('Entry unavailable');
                    this.offer = BIG_START_UNITS[seed() % 4];
                }
                else {
                    if (!this.progress.canResume(token) || !world.enterPlayer(world.player.economy.units, plan, true))
                        throw Error('Revive unavailable');
                    this.progress.resume(token);
                    this.input.reset();
                    this.setScreen('play');
                    this.canvas.focus();
                    this.save();
                }
            };
            if (testRewards)
                grant();
            else {
                const result = await this.platform.requestAd('rewarded', grant);
                if (!result.rewarded)
                    this.notice = result.status === 'error' ? this.copy().rewardFailed : this.copy().rewardNotEarned;
            }
            if (document.hidden || !this.foreground || !this.ready)
                this.interrupt();
        }
        catch {
            this.notice = this.copy().rewardFailed;
        }
        finally {
            this.busy = false;
            this.sync();
        }
    }
    async startMatch(mode) {
        // User's mode/replay click is the ad gesture. Never interrupt live movement with a mid-roll.
        if (!(TARGET === 'gd' || TARGET === 'poki' && this.pokiHasPlayed) || !this.platform?.canRequestAd) {
            this.begin(mode);
            return;
        }
        this.busy = true;
        this.sync();
        try {
            const result = await this.platform.requestAd('fullscreen');
            if (result.status === 'timeout' || result.status === 'cancelled') {
                this.notice = this.copy().rewardUnavailable;
                return;
            }
            this.begin(mode);
            if (document.hidden || !this.foreground)
                this.interrupt();
        }
        finally {
            this.busy = false;
            this.sync();
        }
    }
    async resumeMatch() {
        this.foreground = true;
        this.canvas.focus();
        if (TARGET !== 'poki' || !this.pokiHasPlayed || !this.platform?.canRequestAd) {
            this.setScreen('play');
            return;
        }
        this.busy = true;
        this.sync();
        try {
            const result = await this.platform.requestAd('fullscreen');
            if (result.status === 'timeout' || result.status === 'cancelled') {
                this.notice = this.copy().rewardUnavailable;
                return;
            }
            this.setScreen('play');
            if (document.hidden || !this.foreground || !this.ready)
                this.interrupt();
        }
        finally {
            this.busy = false;
            this.sync();
        }
    }
    startTutorial() {
        if (!this.ready || this.tutorial)
            return;
        this.pokiTutorialControlled = false;
        this.pokiTutorialPending = null;
        this.savedWorld = this.world;
        this.tutorial = new Tutorial();
        this.world = this.tutorial.world;
        this.applyPreferences();
        this.countdown = 3000;
        this.tutorialReturning = false;
        this.backStack = [];
        this.setScreen('play');
    }
    finishTutorial() {
        if (!this.tutorial)
            return;
        this.progress.preferences({ tutorialDone: true });
        this.world = this.savedWorld;
        this.savedWorld = null;
        this.tutorial = null;
        this.countdown = 0;
        this.tutorialReturning = false;
        this.applyPreferences();
        this.backStack = [];
        this.setScreen('home');
        this.save();
    }
    async action(id) {
        if (id === 'reload') {
            location.reload();
            return;
        }
        // A paused countdown must still allow its menu controls, including Resume.
        if (!this.ready || this.busy || this.platform?.blocked || this.screen === 'play' && this.countdown > 0 && id !== 'tutorial-exit')
            return;
        this.audio.sound('click');
        if (id === 'play')
            this.open('modes');
        else if (id === 'mode-arena')
            await this.startMatch('arena');
        else if (id === 'mode-survivor')
            await this.startMatch('survivor');
        else if (id === 'mode-big')
            await this.reward('big');
        else if (id === 'restart')
            await this.startMatch(this.mode);
        else if (id === 'revive')
            await this.reward('revive');
        else if (id === 'pause')
            this.interrupt();
        else if (id === 'resume')
            await this.resumeMatch();
        else if (id === 'back')
            this.back();
        else if (id === 'home') {
            if (this.tutorial)
                this.finishTutorial();
            this.backStack = [];
            this.setScreen('home');
        }
        else if (id === 'skins' || id === 'settings' || id === 'languages')
            this.open(id);
        else if (id === 'goal') {
            this.open('skins');
            this.preview = this.goal;
            await this.loadPreviews();
        }
        else if (id.startsWith('skin-preview-') || id === 'skin-page-prev' || id === 'skin-page-next') {
            if (this.screen !== 'skins' || this.skinBusy)
                return;
            const count = this.ui.skinPageSize, pages = Math.ceil(this.catalog.length / count), next = id.startsWith('skin-preview-') ? Number(id.slice(13)) : ((Math.floor(this.preview / count) + (id === 'skin-page-next' ? 1 : pages - 1)) % pages) * count;
            if (!Number.isInteger(next) || next < 0 || next >= this.catalog.length)
                return;
            this.preview = next;
            this.notice = '';
            this.ui.invalidate();
            try {
                await this.loadPreviews();
            }
            catch {
                this.notice = this.copy().loadFailed;
            }
        }
        else if (id === 'skin-next' || id === 'skin-prev') {
            if (this.skinBusy)
                return;
            this.preview = (this.preview + (id === 'skin-next' ? 1 : 39)) % 40;
            this.notice = '';
            this.ui.invalidate();
            try {
                await this.loadPreviews();
            }
            catch {
                this.notice = this.copy().loadFailed;
            }
        }
        else if (id === 'equip')
            await this.equip();
        else if (id === 'name') {
            this.editing = true;
            this.nameInput.value = this.progress.data.prefs.name;
            this.nameDraft = this.nameInput.value;
            this.ui.invalidate();
            this.canvas.style.height = (window.visualViewport?.height ?? innerHeight) + 'px';
            this.nameInput.focus({ preventScroll: true });
            this.nameInput.select();
        }
        else if (id === 'name-done')
            this.finishName();
        else if (id === 'test-death' && testRewards && this.testDeathEnabled !== null && !this.tutorial) {
            this.testDeathEnabled = !this.testDeathEnabled;
            this.world.playerDeathEnabled = this.testDeathEnabled;
            if (this.savedWorld)
                this.savedWorld.playerDeathEnabled = this.testDeathEnabled;
        }
        else if (id === 'test-grow' && TARGET === 'local' && this.screen === 'play' && !this.tutorial)
            this.world.addPlayerTestUnit();
        else if (id === 'sound') {
            this.progress.preferences({ muted: !this.progress.data.prefs.muted });
            this.audio.setMuted(this.progress.data.prefs.muted);
            this.ui.invalidate();
            this.save();
        }
        else if (id.startsWith('lang-')) {
            const locale = id.slice(5);
            if (!['tr', 'en', 'ru', 'de', 'es', 'fr', 'pt', 'ja'].includes(locale))
                return;
            this.progress.preferences({ locale });
            this.applyPreferences();
            this.save();
            this.back();
        }
        else if (id === 'help')
            this.startTutorial();
        else if (id === 'tutorial-exit')
            this.finishTutorial();
        this.ui.invalidate();
    }
    key = (e) => {
        if (this.platform?.adTimedOut) {
            if (e.code === 'Tab') {
                e.preventDefault();
                this.ui.focus = 'reload';
                this.ui.invalidate();
            }
            else if (e.code === 'Enter' && this.ui.focus === 'reload') {
                e.preventDefault();
                void this.action('reload');
            }
            return;
        }
        if (e.target === this.nameInput || !this.ready || this.busy || this.platform?.blocked)
            return;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'Enter', 'Escape'].includes(e.code))
            this.gesture();
        if (e.code === 'Escape') {
            e.preventDefault();
            if (this.screen === 'play')
                this.setScreen('pause');
            else if (this.screen === 'pause')
                void this.resumeMatch();
            else
                this.back();
        }
        else if (this.screen === 'skins' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
            e.preventDefault();
            void this.action(e.code === 'ArrowLeft' ? 'skin-prev' : 'skin-next');
        }
        else if (e.code === 'Tab') {
            e.preventDefault();
            const hits = this.ui.hits.filter(h => h.enabled && !h.hold && h.id !== 'swipe-skins'), index = hits.findIndex(h => h.id === this.ui.focus);
            this.ui.focus = hits[(index + (e.shiftKey ? -1 : 1) + hits.length) % hits.length]?.id ?? '';
            this.ui.invalidate();
        }
        else if (e.code === 'Enter' && this.ui.hits.some(h => h.enabled && h.id === this.ui.focus)) {
            e.preventDefault();
            this.audio.unlock();
            void this.action(this.ui.focus);
        }
    };
    observe() { const p = this.world.player; const fresh = this.progress.observe(this.runToken, { ticks: p.snake.ticks, pickups: p.economy.pickups, collectedPoints: p.economy.collectedPoints, kills: p.kills, score: p.economy.score, dead: !p.snake.alive }); if (fresh.length) {
        this.toast = this.copy().newSkin;
        this.toastUntil = performance.now() + 3500;
        this.audio.sound('unlock');
        this.save();
    } }
    tick = () => {
        const p = this.renderer.headScreen(this.world.player.snake), command = this.input.snapshot(p.x, p.y);
        command.boost ||= this.pointer.boost && this.input.active;
        const before = this.world.player.economy.pickups, units = this.world.player.economy.units, bonusPickups = this.world.player.bonuses.pickups;
        if (this.tutorial) {
            const old = this.tutorial.phase;
            this.tutorial.step(command);
            if (old !== 3 && this.tutorial.phase === 3) {
                this.countdown = 1500;
                this.tutorialReturning = true;
                this.sync();
            }
        }
        else
            this.world.step(command);
        const actor = this.world.player;
        if (actor.bonuses.pickups > bonusPickups) {
            this.audio.sound('unlock');
            this.ui.invalidate();
        }
        if (actor.economy.pickups > before)
            this.audio.sound('pickup');
        if (actor.economy.units > units)
            this.audio.sound('grow');
        this.audio.setBoost(actor.snake.boosting && this.screen === 'play');
        if (!this.tutorial && this.screen === 'play') {
            this.observe();
            if (!actor.snake.alive || this.world.mode === 'survivor' && this.world.survivorPhase === 'finished') {
                if (actor.snake.alive)
                    this.progress.complete(this.runToken);
                this.setScreen('result');
                this.audio.setSuspended(false);
                this.audio.sound('result');
                this.save();
            }
        }
    };
    chooseGoal(now) {
        if (!this.progress || now - this.goalAt < 8000 && this.goal >= 0 && !this.progress.data.unlocked.includes(this.goal))
            return;
        const candidates = this.catalog.filter(s => s.mission && !this.progress.data.unlocked.includes(s.id)).sort((a, b) => this.progress.progress(b.mission.key) / b.mission.target - this.progress.progress(a.mission.key) / a.mission.target || a.id - b.id).slice(0, 3);
        this.goal = candidates[(candidates.findIndex(s => s.id === this.goal) + 1) % candidates.length]?.id ?? -1;
        this.goalAt = now;
        if (this.goal >= 0)
            void this.ui.loadSkin(this.goal).catch(() => { });
    }
    model(now) { return { adDisclosure: TARGET === 'yandex', adTimedOut: !!this.platform?.adTimedOut, screen: this.screen, locale: this.locale, world: this.world, progress: this.progress, catalog: this.catalog, preview: this.preview, goal: this.goal, mode: this.mode, offer: this.offer, fps: TARGET === 'local' ? this.fps : '', busy: this.busy, notice: this.notice, canBig: !this.busy && (testRewards || !!this.platform?.canRequestAd), canRevive: !!this.world?.canLiveRevive && !!this.progress?.canResume(this.runToken) && (testRewards || !!this.platform?.canRequestAd), testRewards, testTail: TARGET === 'local', testDeathEnabled: this.tutorial ? null : this.testDeathEnabled, tutorial: this.tutorial?.phase ?? null, countdown: this.countdown ? (this.tutorialReturning ? this.copy().ready : String(Math.ceil(this.countdown / 1000))) : '', editing: this.editing, nameDraft: this.nameDraft, skinBusy: this.skinBusy, error: this.error, toast: now < this.toastUntil ? this.toast : '', newSkinNotice: now < this.toastUntil }; }
    labelQuads(alpha) {
        this.quads.length = 0;
        const r = this.renderer;
        this.ui.updateLabelAtlas(this.world.actors.map(a => a.name));
        const quad = (x, y, w, h, u, v, uw, vh) => this.quads.push(x, y, w, h, u / 512, v / 512, uw / 512, vh / 512);
        for (const bonus of this.world.bonuses.pickups) {
            if (!bonus.active)
                continue;
            const x = r.width / 2 + (bonus.x - r.cameraX) * r.zoom, y = r.height / 2 + (bonus.y - r.cameraY) * r.zoom, size = (74 + Math.sin((this.world.ticks + alpha) * .06 + bonus.id) * 3) * r.zoom;
            if (x + size / 2 < 0 || x - size / 2 > r.width || y + size / 2 < 0 || y - size / 2 > r.height)
                continue;
            quad(x - size / 2, y - size / 2, size, size, bonus.kind === 'magnet' ? 256 : 352, 280, 80, 80);
        }
        this.world.actors.forEach((a, i) => { if (!a.snake.alive)
            return; const label = this.ui.labelLayoutFor(i); if (!label)
            return; a.snake.path.sample(this.points, 1, 0, a.snake.lastTravel * (1 - alpha)); const x = r.width / 2 + (this.points[0] - r.cameraX) * r.zoom, y = r.height / 2 + (this.points[1] - r.cameraY - 31 * (a.snake.previousRadius + (a.snake.radius - a.snake.previousRadius) * alpha) / CONFIG.radius) * r.zoom; if (x < -label.w / 2 || x > r.width + label.w / 2 || y < 0 || y > r.height)
            return; quad(x - label.w / 2, y - label.h, label.w, label.h, label.x, label.y, label.w, label.h); });
        if (this.screen === 'play' && this.input.touchActive) {
            const i = this.input, dx = i.touchX - i.originX, dy = i.touchY - i.originY, k = Math.min(35, Math.hypot(dx, dy)) / Math.max(1, Math.hypot(dx, dy));
            quad(i.originX - 52, i.originY - 52, 104, 104, 12, 288, 104, 104);
            quad(i.originX + dx * k - 18, i.originY + dy * k - 18, 36, 36, 146, 322, 36, 36);
        }
        if (this.tutorial && this.tutorial.target >= 0 && this.world.food.active[this.tutorial.target]) {
            const id = this.tutorial.target, x = r.width / 2 + (this.world.food.x[id] - r.cameraX) * r.zoom, y = r.height / 2 + (this.world.food.y[id] - r.cameraY) * r.zoom;
            quad(x - 25, y - 25, 50, 50, 12, 288, 104, 104);
        }
        return this.quads;
    }
    frame = (now) => {
        if (this.lost)
            return;
        const dt = this.previous ? Math.max(0, (now - this.previous) / 1000) : 0;
        this.previous = now;
        const running = this.ready && ['play', 'result'].includes(this.screen) && !this.busy && !document.hidden && this.foreground && !this.platform?.blocked;
        try {
            const r = this.renderer;
            r.resize();
            const decision = this.population.observeFrame(now, running && !this.tutorial && this.world.mode === 'arena');
            if (decision)
                this.world.setTargetBots(decision.targetBots);
            if (this.world?.live)
                this.world.setView(r.cameraX - r.width / r.zoom / 2, r.cameraY - r.height / r.zoom / 2, r.cameraX + r.width / r.zoom / 2, r.cameraY + r.height / r.zoom / 2);
            let simDt = dt;
            if (running && this.countdown) {
                this.countdown = Math.max(0, this.countdown - dt * 1000);
                simDt = 0;
                if (!this.countdown) {
                    if (this.tutorialReturning)
                        this.finishTutorial();
                    else
                        this.sync();
                }
            }
            const alpha = running && !this.countdown ? this.clock.advance(simDt, this.tick) : 1;
            if (running && dt) {
                this.samples.push(dt * 1000);
                if (this.samples.length > 600)
                    this.samples.shift();
            }
            if (++this.frames && now - this.fpsAt >= 500) {
                this.fps = running ? `FPS ${Math.round(this.frames * 1000 / (now - this.fpsAt))}` : 'FPS —';
                this.frames = 0;
                this.fpsAt = now;
            }
            this.drawFrame(now, alpha);
            if (now - this.saveAt > 5000) {
                this.save();
                this.saveAt = now;
            }
        }
        catch (error) {
            console.error(error);
            this.error = this.copy().graphicsFailed;
            this.screen = 'error';
            this.ready = false;
            this.sync();
        }
        this.raf = requestAnimationFrame(this.frame);
    };
    drawFrame(now, alpha) {
        const r = this.renderer;
        const scene = this.ready && ['play', 'result', 'pause'].includes(this.screen);
        let quads = [];
        if (scene) {
            const stable = this.world.mode === 'survivor' && this.world.survivorPhase === 'finished' ? 1 : alpha;
            r.render(this.world.snakes, stable, true, this.world.food);
            quads = this.labelQuads(stable);
        }
        else {
            r.gl.clearColor(.06, .18, .27, 1);
            r.gl.clear(r.gl.COLOR_BUFFER_BIT);
        }
        this.chooseGoal(now);
        this.ui.paint(this.model(now), now, r.width, r.height);
        this.overlay.draw(this.ui.bitmap, this.ui.revision, r.width, r.height, this.ui.labels, this.ui.labelRevision, quads, this.ui.menuLayer(now));
    }
    drawFallback() { const c = this.canvas.getContext('2d'); if (!c)
        return; this.canvas.width = this.canvas.clientWidth; this.canvas.height = this.canvas.clientHeight; this.ui.paint(this.model(0), 0, this.canvas.width, this.canvas.height); this.ui.drawMenuFallback(c); c.drawImage(this.ui.bitmap, 0, 0, this.canvas.width, this.canvas.height); }
    async restoreGraphics() {
        if (this.restoring || this.lost || !this.progress || this.booting)
            return;
        this.restoring = true;
        const version = ++this.graphicsVersion;
        this.overlay.destroy();
        this.renderer.destroy();
        let next, nextUI;
        try {
            next = new Renderer(this.canvas);
            nextUI = new GLOverlay(next.gl);
            const skins = new Set([this.progress.data.prefs.skin]);
            this.world.actors.filter(a => a.snake.alive || a.slot === 0).forEach(a => skins.add(a.skinId));
            await Promise.all([next.load(this.sprites, [...skins]), this.ui.load(this.sprites)]);
            await Promise.all([this.loadPreviews(), this.ui.loadSkin(37)]);
            await next.loadSkinsGradually(this.sprites.filter(s => s.kind === 'head').map(s => s.id));
            if (this.lost || version !== this.graphicsVersion) {
                nextUI.destroy();
                next.destroy();
                return;
            }
            this.renderer = next;
            this.overlay = nextUI;
            this.ready = true;
            this.error = '';
            if (!this.initialized)
                this.finishBoot();
            this.skinBusy = false;
            this.skinVersion++;
            this.sync();
            this.ui.invalidate();
            cancelAnimationFrame(this.raf);
            this.raf = requestAnimationFrame(this.frame);
        }
        catch (error) {
            console.error(error);
            this.ready = false;
            this.error = this.copy().graphicsFailed;
            this.screen = 'error';
            // UI-only rendering does not need loaded game textures, so recovery failure stays reviewable.
            if (next && nextUI && !this.lost && version === this.graphicsVersion) {
                this.renderer = next;
                this.overlay = nextUI;
                this.ui.invalidate();
                cancelAnimationFrame(this.raf);
                this.raf = requestAnimationFrame(this.frame);
            }
            else {
                nextUI?.destroy();
                next?.destroy();
            }
        }
        finally {
            this.restoring = false;
            if (!this.lost && version !== this.graphicsVersion)
                void this.restoreGraphics();
        }
    }
    read() { const times = [...this.samples].sort((a, b) => a - b), at = (p) => times[Math.min(times.length - 1, Math.floor(times.length * p))] ?? 0; return { candidate: 'Canvas UI', screen: this.screen, state: this.screen === 'play' ? 'running' : this.screen === 'result' ? 'dead' : this.screen === 'pause' ? 'paused' : this.ready ? 'ready' : 'loading', mode: this.world?.mode, trainingPhase: this.tutorial?.phase ?? null, runId: this.world?.runId, seed: this.world?.seed, ticks: this.world?.ticks, foodCount: this.world?.food.count, restarts: this.restarts, remaining: this.world?.remaining, survivorPhase: this.world?.survivorPhase, winner: this.world?.winnerIdentity, offer: this.offer, testRewards, testDeathEnabled: this.testDeathEnabled, locale: this.locale, storage: this.progress?.storageState, muted: this.audio.muted, canRevive: this.model(performance.now()).canRevive, targetBots: this.world?.targetBots, livingBots: this.world?.livingBots, population: this.population.snapshot(), render: { viewport: [this.renderer?.width, this.renderer?.height], frameP50: at(.5), frameP95: at(.95), frameP99: at(.99), samples: times.length, instances: this.renderer?.instances ?? 0, drawCalls: (this.renderer?.drawCalls ?? 0) + 2 }, ui: { revision: this.ui.revision, hits: this.ui.hits, overflow: this.ui.textOverflow }, actors: this.world?.actors.map(a => ({ identity: a.identity, name: a.name, alive: a.snake.alive, units: a.economy.units, score: a.economy.score, x: a.snake.x, y: a.snake.y, kills: a.kills, deathReason: a.deathReason })) }; }
    registerTools() {
        if (TARGET !== 'local')
            return; // Local QA controls must not bypass portal ad/lifecycle rules.
        const context = document.modelContext;
        if (!context?.registerTool)
            return;
        for (const [name, description, execute] of [['read_arena_state', 'Read Slithoria state and canvas UI bounds.', () => this.read()], ['start_arena', 'Start a new normal arena, five tails and zero score.', () => { this.begin('arena'); return this.read(); }], ['pause_arena', 'Pause Slithoria.', () => { this.interrupt(); return this.read(); }]]) {
            try {
                void Promise.resolve(context.registerTool({ name, description, inputSchema: { type: 'object', properties: {}, additionalProperties: false }, annotations: { readOnlyHint: name === 'read_arena_state' }, execute: data => { if (!data || typeof data !== 'object' || Object.keys(data).length)
                        throw Error('Expected empty object'); return execute(); } }, { signal: this.abort.signal })).catch(console.warn);
            }
            catch (error) {
                console.warn(error);
            }
        }
    }
    destroy() { cancelAnimationFrame(this.raf); clearTimeout(this.pokiInteractionTimer); this.save(); this.abort.abort(); this.unbind(); this.viewport.destroy(); this.pointer.destroy(); this.input.destroy(); this.audio.destroy(); this.platform?.destroy(); this.overlay?.destroy(); this.renderer?.destroy(); this.ui.destroy(); }
}
