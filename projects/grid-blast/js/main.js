const GridBlast = (function () {

  let gameCanvas, bgCanvas;

  let rafId = null;

  let screen = "menu";



  const screens = {

    splash: document.getElementById("screen-splash"),

    menu: document.getElementById("screen-menu"),

    game: document.getElementById("screen-game"),

    pause: document.getElementById("screen-pause"),

    over: document.getElementById("screen-over")

  };



  function showScreen(name) {

    screen = name;

    Object.keys(screens).forEach(function (k) {

      screens[k].classList.toggle("active", k === name);

    });

    gameCanvas.style.pointerEvents = name === "game" ? "auto" : "none";

    if (name === "menu") {

      Game.setViewMode("menu");

      Layout.compute(window.innerWidth, window.innerHeight, "menu");

      requestAnimationFrame(function () {

        Layout.compute(window.innerWidth, window.innerHeight, "menu");

      });

    } else if (name === "game") {

      Layout.compute(window.innerWidth, window.innerHeight, "play");

    } else if (name === "splash") {

      Game.setViewMode("menu");

    } else if (name === "over") {

      updateOverRewards();

    } else if (name === "pause") {

      updatePauseRewards();

    }

    syncOverlayLayout();

    Game.resize(window.innerWidth, window.innerHeight, Math.min(window.devicePixelRatio || 1, 2));

    if (name === "over" || name === "pause") {
      requestAnimationFrame(syncOverlayLayout);
    }

  }



  function syncOverlayLayout() {

    var h = window.innerHeight;

    var inIframe = window.self !== window.top;

    var debugClear = inIframe ? 72 : 0;

    var availH = h - debugClear - 20;

    document.documentElement.classList.toggle("overlay-compact", availH < 700);

    document.documentElement.classList.toggle("overlay-tight", availH < 580);

    ["screen-over", "screen-pause"].forEach(function (id) {

      var scr = document.getElementById(id);

      if (!scr) return;

      var panel = scr.querySelector(".panel-glass");

      if (!panel) return;

      panel.style.transform = "";

      if (!scr.classList.contains("active")) return;

      var ph = panel.offsetHeight;

      var maxH = availH - 12;

      if (ph > maxH && maxH > 240) {

        panel.style.transform = "scale(" + Math.max(0.75, maxH / ph) + ")";

      }

    });

  }



  function resize() {

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    [gameCanvas, bgCanvas].forEach(function (c) {

      c.width = Math.floor(window.innerWidth * dpr);

      c.height = Math.floor(window.innerHeight * dpr);

      c.style.width = window.innerWidth + "px";

      c.style.height = window.innerHeight + "px";

    });

    Game.resize(window.innerWidth, window.innerHeight, dpr);

  }



  let lastTick = 0;

  function loop(now) {

    var dt = lastTick ? now - lastTick : 16;

    lastTick = now;

    Game.tick(dt);

    rafId = requestAnimationFrame(loop);

  }



  function updateMenuBest() {

    const best = Game.loadHighScore();

    const el = document.getElementById("menu-best");

    if (el) el.textContent = best;

  }



  function updateSoundIcon() {

    const on = document.getElementById("icon-sound-on");

    const off = document.getElementById("icon-sound-off");

    const enabled = GameAudio.isEnabled();

    if (on) on.classList.toggle("hidden", !enabled);

    if (off) off.classList.toggle("hidden", enabled);

  }



  function setBtnVisible(id, visible) {

    var el = document.getElementById(id);

    if (!el) return;

    el.classList.toggle("hidden-use", !visible);

    el.disabled = !visible;

  }



  function updateOverRewards() {

    setBtnVisible("btn-reward-continue", Game.canRewardContinue());

    setBtnVisible("btn-reward-bonus", Game.canRewardBonus());

    var hint = document.getElementById("continue-hint");

    if (hint) {

      if (Game.canRewardContinue()) {

        hint.textContent = "Watch a short ad — keep your score & board";

        hint.classList.remove("hidden");

      } else if (Game.canRewardBonus()) {

        hint.textContent = "Or grab bonus points with a rewarded ad";

        hint.classList.remove("hidden");

      } else {

        hint.classList.add("hidden");

      }

    }

  }



  function updatePauseRewards() {

    setBtnVisible("btn-reward-tray", Game.canRewardTrayRefresh());

    var hint = document.getElementById("reward-tray-hint");

    if (hint) hint.classList.toggle("hidden", !Game.canRewardTrayRefresh());

  }



  function startGame() {

    GameAudio.ensureCtx();

    showScreen("game");

    Game.start(gameCanvas, bgCanvas, onGameOver);

    resize();

  }



  function onGameOver(finalScore, isNewBest) {

    GameAudio.gameOver();

    document.getElementById("final-score").textContent = finalScore;

    document.getElementById("new-best").classList.toggle("hidden", !isNewBest);

    showScreen("over");

  }



  function goToMenu() {

    Game.stop();

    MenuScene.reset();

    updateMenuBest();

    showScreen("menu");

  }



  function goToMenuFromSplash() {

    showScreen("menu");

  }



  function playWithAd(startFn) {

    var wasRunning = Game.isRunning();

    if (wasRunning) Game.setPaused(true);

    GDWrapper.showInterstitial(function () {

      if (wasRunning) Game.setPaused(false);

      startFn();

    });

  }



  function watchReward(onReward) {

    GameAudio.tap();

    var wasRunning = Game.isRunning();

    Game.setPaused(true);

    GDWrapper.showRewarded(function () {

      if (wasRunning) Game.setPaused(false);

      GameAudio.reward();

      if (onReward) onReward(true);

    }, function () {

      if (wasRunning) Game.setPaused(false);

    });

  }



  function init() {

    if (window.self !== window.top) {
      document.documentElement.classList.add("in-iframe");
    }

    function syncViewport() {
      Layout.compute(window.innerWidth, window.innerHeight, screen === "game" ? "play" : "menu");
      syncOverlayLayout();
    }

    gameCanvas = document.getElementById("game-canvas");

    bgCanvas = document.getElementById("bg-canvas");

    Game.setupCanvases(gameCanvas, bgCanvas);

    Game.setViewMode("menu");



    GameAudio.init();

    updateMenuBest();

    updateSoundIcon();



    Game.bindInput(gameCanvas);



    document.getElementById("btn-splash").addEventListener("click", function () {

      GameAudio.tap();

      playWithAd(goToMenuFromSplash);

    });



    document.getElementById("btn-play").addEventListener("click", function () {

      GameAudio.tap();

      playWithAd(startGame);

    });



    document.getElementById("btn-retry").addEventListener("click", function () {

      GameAudio.tap();

      playWithAd(startGame);

    });



    document.getElementById("btn-reward-continue").addEventListener("click", function () {

      watchReward(function () {

        if (Game.continueAfterReward()) {

          showScreen("game");

          resize();

        }

      });

    });



    document.getElementById("btn-reward-bonus").addEventListener("click", function () {

      watchReward(function () {

        if (Game.applyBonusReward()) {

          document.getElementById("final-score").textContent = Game.getFrozenScore();

          document.getElementById("new-best").classList.toggle(

            "hidden",

            Game.getFrozenScore() < Game.loadHighScore()

          );

          updateOverRewards();

        }

      });

    });



    document.getElementById("btn-reward-tray").addEventListener("click", function () {

      watchReward(function () {

        Game.refreshTrayAfterReward();

        updatePauseRewards();

      });

    });



    document.getElementById("btn-pause").addEventListener("click", function () {

      GameAudio.tap();

      Game.setPaused(true);

      showScreen("pause");

    });



    document.getElementById("btn-resume").addEventListener("click", function () {

      GameAudio.tap();

      Game.setPaused(false);

      showScreen("game");

    });



    document.getElementById("btn-quit").addEventListener("click", function () {

      GameAudio.tap();

      goToMenu();

    });



    document.getElementById("btn-menu").addEventListener("click", function () {

      GameAudio.tap();

      goToMenu();

    });



    document.getElementById("btn-sound").addEventListener("click", function (e) {

      e.stopPropagation();

      var next = !GameAudio.isEnabled();

      GameAudio.setEnabled(next);

      updateSoundIcon();

      GameAudio.muteToggle(next);

    });



    window.addEventListener("resize", function () {
      resize();
      syncViewport();
    });

    showScreen("splash");

    Layout.compute(window.innerWidth, window.innerHeight, "menu");

    resize();

    rafId = requestAnimationFrame(loop);



    GDWrapper.init();

  }



  function onSDKEvent(event) {

    GDWrapper.onEvent(event);

    if (event && event.name === "SDK_GAME_PAUSE") {

      Game.setPaused(true);

      GameAudio.setAdMuted(true);

    }

    if (event && event.name === "SDK_GAME_START") {

      GameAudio.setAdMuted(false);

      if (screen === "game") Game.setPaused(false);

    }

  }



  if (document.readyState === "loading") {

    document.addEventListener("DOMContentLoaded", init);

  } else {

    init();

  }



  return { onSDKEvent };

})();



window.GridBlast = GridBlast;

