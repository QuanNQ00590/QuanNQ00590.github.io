/**
 * Universal Game SDK Adapter v2
 *
 * Self-contained, plug-and-play SDK adapter for 7 game platforms.
 * Auto-detects the hosting platform by domain, dynamically loads the
 * correct SDK, and exposes a unified PlayFurious-compatible API.
 *
 * Usage:
 *   1. Copy this file into your game's Source folder
 *   2. Add ONE script tag:  <script src="universal-sdk.js"></script>
 *   3. Use: const sdk = new UniversalSDK();
 *   4. That's it — works on every platform automatically
 *
 * Override platform: ?platform=crazygames (query param)
 *
 * For GameDistribution / GameMonetize: set gameId before this script:
 *   <script> window.SDK_CONFIG = { gameId: 'YOUR-GAME-ID' }; </script>
 */

(function () {
    'use strict';

    // ── Helpers ──────────────────────────────────────────────────────────

    function loadScript(url) {
        return new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = url;
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
        });
    }

    const localData = {
        getItem(k) { try { return Promise.resolve(localStorage.getItem(k)); } catch (e) { return Promise.resolve(null); } },
        setItem(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
        removeItem(k) { try { localStorage.removeItem(k); } catch (e) {} },
        clear() {}
    };

    function getConfig() { return window.SDK_CONFIG || {}; }

    // ── Platform Detection ──────────────────────────────────────────────

    function detectPlatform() {
        const params = new URLSearchParams(window.location.search);
        const forced = (params.get('platform') || '').toLowerCase();
        if (forced) return forced;

        const host = window.location.hostname.toLowerCase();

        if (host.includes('crazygames.')) return 'crazygames';
        if (host.includes('gamedistribution.')) return 'gamedistribution';
        if (host.includes('gamemonetize.')) return 'gamemonetize';
        if (host.includes('gamepix.')) return 'gamepix';
        if (host.includes('jogos.')) return 'jogos';
        if (host.includes('playgama.')) return 'playgama';
        if (host.includes('playfurious.')) return 'playfurious';

        // Playgama bridge supports 20+ platforms — check for its config file
        // For explicit Playgama deployment, use ?platform=playgama

        // Local dev / unknown host
        return 'fallback';
    }

    // ── Driver: PlayFurious ─────────────────────────────────────────────

    function initPlayFurious() {
        return loadScript("data:text/javascript,void(0)").then(() => {
            const pf = new window.PlayFurious();
            return {
                ready: () => pf.ready(),
                loadingStart: () => pf.loadingStart(),
                loadingStop: () => pf.loadingStop(),
                gameplayStart: () => pf.gameplayStart(),
                gameplayStop: () => pf.gameplayStop(),
                requestInterstitial: (cb) => pf.requestInterstitial(cb),
                requestRewarded: (cb) => pf.requestRewarded(cb),
                requestBanner: (opts) => pf.requestBanner(opts),
                removeBanner: (pos) => pf.removeBanner(pos),
                data: {
                    getItem: (k) => pf.data.getItem(k),
                    setItem: (k, v) => pf.data.setItem(k, v),
                    removeItem: (k) => pf.data.removeItem(k),
                    clear: () => pf.data.clear()
                }
            };
        });
    }

    // ── Driver: CrazyGames ──────────────────────────────────────────────

    function initCrazyGames() {
        return loadScript("data:text/javascript,void(0)").then(() => {
            const cg = window.CrazyGames.SDK;
            // CrazyGames throws on any cg.game/cg.banner/cg.data access until
            // cg.init() resolves, so we await it BEFORE exposing the driver.
            return cg.init().then(() => {
                function requestAd(type, cb) {
                    cg.ad.requestAd(type, {
                        adStarted: () => {},
                        adFinished: () => { if (cb) cb({ success: true, shown: true, rewardEarned: type === 'rewarded' }); },
                        adError: () => { if (cb) cb({ success: false, shown: false, rewardEarned: false }); }
                    });
                }

                function makeBannerEl(pos) {
                    const id = 'sdk-banner-' + pos;
                    let el = document.getElementById(id);
                    if (!el) {
                        el = document.createElement('div');
                        el.id = id;
                        el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);z-index:9999;' +
                            (pos === 'top' ? 'top:0' : 'bottom:0');
                        document.body.appendChild(el);
                    }
                    return id;
                }

                return {
                    ready: () => Promise.resolve(),
                    loadingStart: () => cg.game.loadingStart(),
                    loadingStop: () => cg.game.loadingStop(),
                    gameplayStart: () => cg.game.gameplayStart(),
                    gameplayStop: () => cg.game.gameplayStop(),
                    requestInterstitial: (cb) => requestAd('midgame', cb),
                    requestRewarded: (cb) => requestAd('rewarded', cb),
                    requestBanner: (opts) => {
                        const pos = (opts && opts.position) || 'bottom';
                        cg.banner.requestBanner({ id: makeBannerEl(pos), width: 728, height: 90 });
                    },
                    removeBanner: (pos) => {
                        const id = 'sdk-banner-' + (pos || 'bottom');
                        try { cg.banner.clearBanner(id); } catch (e) {}
                        const el = document.getElementById(id);
                        if (el) el.remove();
                    },
                    data: {
                        getItem: (k) => cg.data.getItem(k),
                        setItem: (k, v) => cg.data.setItem(k, v),
                        removeItem: (k) => cg.data.removeItem(k),
                        clear: () => cg.data.clear()
                    }
                };
            });
        });
    }

    // ── Driver: GameDistribution ────────────────────────────────────────

    function initGameDistribution() {
        return new Promise((resolve) => {
            let readyResolve;
            const readyPromise = new Promise(r => { readyResolve = r; });
            let adCallback = null;

            window.GD_OPTIONS = {
                gameId: getConfig().gameId || '0',
                onEvent: function (event) {
                    if (event.name === 'SDK_READY') readyResolve();
                    if (event.name === 'SDK_GAME_START' || event.name === 'CONTENT_RESUME_REQUESTED') {
                        if (adCallback) { adCallback({ success: true, shown: true, rewardEarned: true }); adCallback = null; }
                    }
                    if (event.name === 'SDK_ERROR') {
                        if (adCallback) { adCallback({ success: false, shown: false, rewardEarned: false }); adCallback = null; }
                    }
                }
            };

            function showAd(cb) {
                adCallback = cb;
                if (window.gdsdk && window.gdsdk.showAd) {
                    window.gdsdk.showAd().catch(() => {
                        if (adCallback) { adCallback({ success: false, shown: false, rewardEarned: false }); adCallback = null; }
                    });
                } else if (cb) cb({ success: false, shown: false, rewardEarned: false });
            }

            loadScript("data:text/javascript,void(0)").then(() => {
                resolve({
                    ready: () => readyPromise,
                    loadingStart: () => {},
                    loadingStop: () => {},
                    gameplayStart: () => {},
                    gameplayStop: () => {},
                    requestInterstitial: (cb) => showAd(cb),
                    requestRewarded: (cb) => showAd(cb),
                    requestBanner: () => {},
                    removeBanner: () => {},
                    data: localData
                });
            });
        });
    }

    // ── Driver: GameMonetize ────────────────────────────────────────────

    function initGameMonetize() {
        return new Promise((resolve) => {
            let readyResolve;
            const readyPromise = new Promise(r => { readyResolve = r; });
            let adCallback = null;

            window.SDK_OPTIONS = {
                gameId: getConfig().gameId || '0',
                onEvent: function (event) {
                    if (event.name === 'SDK_READY') readyResolve();
                    if (event.name === 'SDK_GAME_START') {
                        if (adCallback) { adCallback({ success: true, shown: true, rewardEarned: true }); adCallback = null; }
                    }
                    if (event.name === 'SDK_ERROR') {
                        if (adCallback) { adCallback({ success: false, shown: false, rewardEarned: false }); adCallback = null; }
                    }
                }
            };

            function showAd(cb) {
                adCallback = cb;
                if (window.sdk && window.sdk.showBanner) {
                    try { window.sdk.showBanner(); } catch (e) {
                        if (cb) cb({ success: false, shown: false, rewardEarned: false });
                    }
                } else if (cb) cb({ success: false, shown: false, rewardEarned: false });
            }

            loadScript("data:text/javascript,void(0)").then(() => {
                resolve({
                    ready: () => readyPromise,
                    loadingStart: () => {},
                    loadingStop: () => {},
                    gameplayStart: () => {},
                    gameplayStop: () => {},
                    requestInterstitial: (cb) => showAd(cb),
                    requestRewarded: (cb) => showAd(cb),
                    requestBanner: () => {},
                    removeBanner: () => {},
                    data: localData
                });
            });
        });
    }

    // ── Driver: GamePix ─────────────────────────────────────────────────

    function initGamePix() {
        return loadScript("data:text/javascript,void(0)").then(() => {
            const gp = window.GamePix;
            return {
                ready: () => { gp.loaded(); return Promise.resolve(); },
                loadingStart: () => {},
                loadingStop: () => {},
                gameplayStart: () => {},
                gameplayStop: () => {},
                requestInterstitial: (cb) => {
                    gp.interstitialAd().then(res => {
                        if (cb) cb({ success: !!res.success, shown: !!res.success, rewardEarned: false });
                    }).catch(() => { if (cb) cb({ success: false, shown: false, rewardEarned: false }); });
                },
                requestRewarded: (cb) => {
                    gp.rewardAd().then(res => {
                        if (cb) cb({ success: !!res.success, shown: !!res.success, rewardEarned: !!res.success });
                    }).catch(() => { if (cb) cb({ success: false, shown: false, rewardEarned: false }); });
                },
                requestBanner: () => {},
                removeBanner: () => {},
                data: {
                    getItem: (k) => { try { return Promise.resolve(gp.localStorage.getItem(k)); } catch (e) { return localData.getItem(k); } },
                    setItem: (k, v) => { try { gp.localStorage.setItem(k, v); } catch (e) { localData.setItem(k, v); } },
                    removeItem: (k) => { try { gp.localStorage.removeItem(k); } catch (e) { localData.removeItem(k); } },
                    clear: () => {}
                }
            };
        });
    }

    // ── Driver: Jogos ───────────────────────────────────────────────────

    function initJogos() {
        return loadScript("data:text/javascript,void(0)").then(() => {
            const jg = window.JOGOS_SDK;

            function requestAd(type, cb) {
                jg.ad.requestAd(type, {
                    onstarted: () => {},
                    onfinished: () => { if (cb) cb({ success: true, shown: true, rewardEarned: type === 'rewarded' }); },
                    onerror: () => { if (cb) cb({ success: false, shown: false, rewardEarned: false }); }
                });
            }

            function makeBannerEl(pos) {
                const id = 'sdk-banner-' + pos;
                let el = document.getElementById(id);
                if (!el) {
                    el = document.createElement('div');
                    el.id = id;
                    el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);z-index:9999;' +
                        (pos === 'top' ? 'top:0' : 'bottom:0');
                    document.body.appendChild(el);
                }
                return id;
            }

            return {
                ready: () => jg.init(),
                loadingStart: () => jg.game.loadingStart(),
                loadingStop: () => jg.game.loadingEnd(),
                gameplayStart: () => jg.game.continuePlay(),
                gameplayStop: () => jg.game.pause(),
                requestInterstitial: (cb) => requestAd('midgame', cb),
                requestRewarded: (cb) => requestAd('rewarded', cb),
                requestBanner: (opts) => {
                    const pos = (opts && opts.position) || 'bottom';
                    jg.banner.requestBanner(makeBannerEl(pos));
                },
                removeBanner: (pos) => {
                    const id = 'sdk-banner-' + (pos || 'bottom');
                    try { jg.banner.clearBanner(id); } catch (e) {}
                    const el = document.getElementById(id);
                    if (el) el.remove();
                },
                data: {
                    getItem: (k) => jg.data ? jg.data.getItem(k) : localData.getItem(k),
                    setItem: (k, v) => jg.data ? jg.data.setItem(k, v) : localData.setItem(k, v),
                    removeItem: (k) => jg.data ? jg.data.removeItem(k) : localData.removeItem(k),
                    clear: () => {}
                }
            };
        });
    }

    // ── Driver: Playgama ────────────────────────────────────────────────

    function initPlaygama() {
        return loadScript("data:text/javascript,void(0)").then(() => {
            const bg = window.playgamaBridge || window.PlaygamaBridge;

            return {
                ready: () => bg.initialize(),
                loadingStart: () => {},
                loadingStop: () => { try { bg.platform.sendMessage('game_ready'); } catch (e) {} },
                gameplayStart: () => { try { bg.platform.sendMessage('level_started'); } catch (e) {} },
                gameplayStop: () => { try { bg.platform.sendMessage('level_paused'); } catch (e) {} },
                requestInterstitial: (cb) => {
                    const handler = (state) => {
                        if (state === 'closed' || state === 'failed') {
                            if (cb) cb({ success: state === 'closed', shown: state === 'closed', rewardEarned: false });
                        }
                    };
                    bg.advertisement.on(bg.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, handler);
                    bg.advertisement.showInterstitial();
                },
                requestRewarded: (cb) => {
                    const handler = (state) => {
                        if (state === 'rewarded' || state === 'closed' || state === 'failed') {
                            const rewarded = state === 'rewarded';
                            if (cb) cb({ success: rewarded, shown: true, rewardEarned: rewarded });
                        }
                    };
                    bg.advertisement.on(bg.EVENT_NAME.REWARDED_STATE_CHANGED, handler);
                    bg.advertisement.showRewarded();
                },
                requestBanner: (opts) => {
                    const pos = (opts && opts.position) || 'bottom';
                    try { bg.advertisement.showBanner(pos); } catch (e) {}
                },
                removeBanner: () => { try { bg.advertisement.hideBanner(); } catch (e) {} },
                data: {
                    getItem: (k) => bg.storage.get(k),
                    setItem: (k, v) => bg.storage.set(k, v),
                    removeItem: (k) => bg.storage.delete(k),
                    clear: () => {}
                }
            };
        });
    }

    // ── Driver: Fallback (local dev) ────────────────────────────────────

    function initFallback() {
        return Promise.resolve({
            ready: () => Promise.resolve(),
            loadingStart: () => {},
            loadingStop: () => {},
            gameplayStart: () => {},
            gameplayStop: () => {},
            requestInterstitial: (cb) => { if (cb) cb({ success: false, shown: false, rewardEarned: false }); },
            requestRewarded: (cb) => { if (cb) setTimeout(() => cb({ success: true, shown: true, rewardEarned: true }), 300); },
            requestBanner: () => {},
            removeBanner: () => {},
            data: localData
        });
    }

    // ── Factory ─────────────────────────────────────────────────────────

    const inits = {
        playfurious: initPlayFurious,
        crazygames: initCrazyGames,
        gamedistribution: initGameDistribution,
        gamemonetize: initGameMonetize,
        gamepix: initGamePix,
        jogos: initJogos,
        playgama: initPlaygama,
        fallback: initFallback
    };

    // ── UniversalSDK constructor ────────────────────────────────────────
    // Synchronously returns an object with the right shape.
    // Methods are no-ops until the async init completes, then they swap in.

    function UniversalSDK() {
        const platform = detectPlatform();
        const self = this;

        // Stub methods that queue or no-op until driver is ready
        self.platform = platform;
        self._ready = false;
        self._driver = null;
        self._readyQueue = [];

        // Create placeholder methods matching the API
        const methods = ['loadingStart', 'loadingStop', 'gameplayStart', 'gameplayStop',
                         'requestInterstitial', 'requestRewarded', 'requestBanner', 'removeBanner'];

        methods.forEach(m => {
            self[m] = function () {
                const args = arguments;
                if (self._driver) return self._driver[m].apply(null, args);
                // Queue call for after init
                self._readyQueue.push(() => self._driver[m].apply(null, args));
            };
        });

        self.data = {
            getItem: (k) => self._driver ? self._driver.data.getItem(k) : localData.getItem(k),
            setItem: (k, v) => self._driver ? self._driver.data.setItem(k, v) : localData.setItem(k, v),
            removeItem: (k) => self._driver ? self._driver.data.removeItem(k) : localData.removeItem(k),
            clear: () => self._driver ? self._driver.data.clear() : localData.clear()
        };

        // Start async init
        const initFn = inits[platform] || inits.fallback;
        self._initPromise = initFn().then(driver => {
            self._driver = driver;
            self._ready = true;
            // Flush queued calls
            self._readyQueue.forEach(fn => { try { fn(); } catch (e) {} });
            self._readyQueue = [];
            return driver;
        }).catch(err => {
            console.warn('[UniversalSDK] Failed to init ' + platform + ', falling back:', err);
            return initFallback().then(driver => {
                self._driver = driver;
                self._ready = true;
                self.platform = 'fallback';
                return driver;
            });
        });

        // ready() waits for both script load AND platform init
        self.ready = function () {
            return self._initPromise.then(driver => driver.ready());
        };
    }

    // Expose globally
    window.UniversalSDK = UniversalSDK;

    // Drop-in replacement: existing `new PlayFurious()` calls work unchanged
    if (typeof window.PlayFurious === 'undefined') {
        window.PlayFurious = UniversalSDK;
    }

})();
