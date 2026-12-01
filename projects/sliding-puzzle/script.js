/**
 * Premium Sliding Puzzle Logic v2.5 (Web Audio API Edition)
 * Features: Full Game Flow, Procedural Audio System
 */

class SoundManager {
  constructor() {
    this.ctx = null;
    this.slideBuffer = null; // Buffer for external sound
    this.isMuted = true;
    this.currentProfile = "default"; // Default is now the custom sound
  }

  setProfile(profileName) {
    // Add 'default' to allowed list
    if (
      [
        "default",
        "crystal",
        "obsidian",
        "holo",
        "matte",
        "neon",
        "wood",
        "pop",
        "click",
        "drop",
        "nebula",
        "warp",
        "retro",
      ].includes(profileName)
    ) {
      this.currentProfile = profileName;
    }
  }

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioContext();
      this.loadCustomSounds(); // Fetch external file
    } else if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    // Silent Warm-up Buffer
    if (this.ctx) {
      const buffer = this.ctx.createBuffer(1, 1, 22050);
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(this.ctx.destination);
      source.start(0);
    }
  }

  async loadCustomSounds() {
    try {
      const response = await fetch("sound/slide.mp3");
      const arrayBuffer = await response.arrayBuffer();
      this.slideBuffer = await this.ctx.decodeAudioData(arrayBuffer);
    } catch (e) {
      console.warn("Could not load custom slide sound:", e);
    }
  }

  toggleMute(shouldMute) {
    this.isMuted = shouldMute;
    if (!shouldMute && this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    } else if (!shouldMute && !this.ctx) {
      this.init();
    }
  }

  // --- Procedural Sounds ---

  playSlide() {
    if (this.isMuted || !this.ctx) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    const now = this.ctx.currentTime;

    // PROFILE: DEFAULT (Use Custom File)
    if (this.currentProfile === "default" && this.slideBuffer) {
      const source = this.ctx.createBufferSource();
      source.buffer = this.slideBuffer;
      source.connect(this.ctx.destination);
      source.start(0);
      return;
    }

    if (this.currentProfile === "crystal") {
      // "Wood Block" (Organic Percussion)
      // Short, dry, resonant.
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      // Initial knock (Sine + Triangle blend)
      osc.type = "triangle";
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.05); // Pitch drop = "thud"

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.5, now + 0.005); // Snap attack
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08); // Very short decay

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);

      // Resonance (Hollow body)
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(300, now); // Body resonance
      gain2.gain.setValueAtTime(0.2, now);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc2.connect(gain2);
      gain2.connect(this.ctx.destination);
      osc2.start(now);
      osc2.stop(now + 0.1);
    } else if (this.currentProfile === "obsidian") {
      // "Obsidian" - Deep, Warm, Polished Stone
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(300, now); // Lower fundamental
      osc.frequency.exponentialRampToValueAtTime(50, now + 0.1);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.5, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15); // Longer body

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);

      // Thocky filtered noise
      const bufferSize = this.ctx.sampleRate * 0.1;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = "lowpass";
      noiseFilter.frequency.setValueAtTime(500, now); // Muffled
      const noiseGain = this.ctx.createGain();

      noiseGain.gain.setValueAtTime(0.2, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.ctx.destination);
      noise.start(now);
    } else if (this.currentProfile === "holo") {
      // "Holo" - Sharpened for clarity
      // Main tone
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.linearRampToValueAtTime(1800, now + 0.05); // Tighter sweep

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.25, now + 0.005); // Fater attack
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08); // Clean decay

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);

      // High frequency crisp tick (Louder)
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = "square";
      osc2.frequency.setValueAtTime(4000, now);

      gain2.gain.setValueAtTime(0.04, now); // Boosted click
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

      osc2.connect(gain2);
      gain2.connect(this.ctx.destination);
      osc2.start(now);
      osc2.stop(now + 0.03);
    } else if (this.currentProfile === "matte") {
      // "Matte" - Clean, Dry, Soft-Touch
      // Filtered white noise burst
      const bufferSize = this.ctx.sampleRate * 0.05; // Very short
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(800, now); // Warm cut

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04); // Fast decay

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(now);
    } else if (this.currentProfile === "neon") {
      // "Neon" - Snappy, Electric
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "square";
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.linearRampToValueAtTime(800, now + 0.05);

      // High pass to make it "thin" and "clicky"
      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(1000, now);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.06);
    } else if (this.currentProfile === "wood") {
      // "Wood" - Natural, Neutral Tok
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(50, now + 0.05);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.4, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);

      // Tiny burst of filtered noise for texture
      const bufferSize = this.ctx.sampleRate * 0.02;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1200, now);

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.1, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(this.ctx.destination);
      noise.start(now);
    } else if (this.currentProfile === "pop") {
      // "Premium Pop" - "UI Bubble"
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(1200, now + 0.08); // Fast, clean sweep

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.5, now + 0.01); // Instant punch
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);

      // Subtle low-end thump
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(150, now);
      osc2.frequency.linearRampToValueAtTime(100, now + 0.05);

      gain2.gain.setValueAtTime(0.2, now);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc2.connect(gain2);
      gain2.connect(this.ctx.destination);
      osc2.start(now);
      osc2.stop(now + 0.06);
    } else if (this.currentProfile === "click") {
      // "Click" - Crisp Mechanical Tick
      // High-pass filtered noise burst
      const bufferSize = this.ctx.sampleRate * 0.01; // Shortest
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(2000, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.5, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.01);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(now);
    } else if (this.currentProfile === "drop") {
      // "Drop" - Water Droplet
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(1200, now + 0.1); // Sweeps up

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.5, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (this.currentProfile === "nebula") {
      // "Nebula" -> REBRANDED TO "GLASS"
      // High-pitched crystal "Tink"
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(2000, now); // Very high pitch
      osc.frequency.exponentialRampToValueAtTime(3000, now + 0.05); // Slight pitch up (ping)

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.4, now + 0.005); // Sharp attack
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1); // Fast decay (like glass)

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);

      // Secondary "Shimmer" (Harmonic)
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(4000, now);

      gain2.gain.setValueAtTime(0.1, now);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc2.connect(gain2);
      gain2.connect(this.ctx.destination);
      osc2.start(now);
      osc2.stop(now + 0.1);
    } else if (this.currentProfile === "warp") {
      // "Warp" - Sci-Fi Slide
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.linearRampToValueAtTime(600, now + 0.05);
      osc.frequency.linearRampToValueAtTime(100, now + 0.1);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.3, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (this.currentProfile === "retro") {
      // "Retro" - 8-bit Coin/Jump
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "square"; // Classic 8-bit wave
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.linearRampToValueAtTime(880, now + 0.05); // Rapid pitch up

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.01);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.1); // Quick cutoff

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    }
  }

  playWin() {
    if (this.isMuted || !this.ctx) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    const now = this.ctx.currentTime;

    // Cosmic Chord (C Major 7th + 9th)
    // C4, E4, G4, B4, D5, C5
    const notes = [261.63, 329.63, 392.0, 493.88, 587.33, 523.25];

    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const time = now + i * 0.08; // Slight stagger

      osc.type = "triangle"; // Richer sound
      osc.frequency.setValueAtTime(freq, time);

      // Shimmer effect
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(0.1, time + 0.1); // Attack
      gain.gain.exponentialRampToValueAtTime(0.001, time + 3.0); // Long decay

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(time);
      osc.stop(time + 3.5);
    });
  }

  playLose() {
    if (this.isMuted || !this.ctx) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    const now = this.ctx.currentTime;

    // "Dissonant Swell" - Smoother Fail
    // Cluster: C3 (130.81) + F#3 (185.00) (Tritone)
    const freqs = [130.81, 185.0];

    freqs.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = i === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(f, now);
      // Slight pitch drift down
      osc.frequency.linearRampToValueAtTime(f * 0.9, now + 1.5);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.2); // Slow attack
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.0); // Long release

      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.linearRampToValueAtTime(200, now + 2.0); // Filter closes

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 2.1);
    });
  }

  playReset() {
    if (this.isMuted || !this.ctx) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    const now = this.ctx.currentTime;

    // "Rewind" Effect: Pitch Sweep Up
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine"; // Smooth sweep
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(1000, now + 0.3); // Rise like a tape rewind

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.05);
    gain.gain.linearRampToValueAtTime(0, now + 0.3);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.35);

    // "Click" Snap at end
    const clickOsc = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    clickOsc.type = "triangle";
    clickOsc.frequency.setValueAtTime(1500, now + 0.28);

    clickGain.gain.setValueAtTime(0, now + 0.28);
    clickGain.gain.linearRampToValueAtTime(0.15, now + 0.285);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    clickOsc.connect(clickGain);
    clickGain.connect(this.ctx.destination);
    clickOsc.start(now + 0.28);
    clickOsc.stop(now + 0.35);
  }
}

class SlidingPuzzle {
  constructor() {
    // Content Containers
    this.screens = {
      loading: document.getElementById("screen-loading"),
      home: document.getElementById("screen-home"),
      game: document.getElementById("screen-game"),
      gameover: document.getElementById("screen-gameover"),
    };

    // Game Elements
    this.board = document.getElementById("game-board");
    this.timeDisplay = document.getElementById("time-display");
    this.movesDisplay = document.getElementById("moves-display");

    // Menu Elements
    this.sideMenu = document.getElementById("side-menu");
    this.btnVolume = document.getElementById("btn-volume");
    this.iconVolOn = document.getElementById("icon-vol-on");
    this.iconVolOff = document.getElementById("icon-vol-off");
    this.loadingBar = document.getElementById("loading-progress");

    // Audio
    this.soundManager = new SoundManager();

    // State
    this.state = [];
    this.level = 1;
    this.maxLevel = 3;
    this.size = 3;
    this.moves = 0;
    this.time = 0;
    this.timerInterval = null;
    this.isPlaying = false;
    this.isMuted = true; // Start muted until user interaction

    this.loadProgress();
    this.bindEvents();

    // Check for URL params
    const params = new URLSearchParams(window.location.search);
    this.sharedCode = params.get("p");

    // Start Logic
    this.runLoadingSequence();
  }

  bindEvents() {
    // Keyboard Controls
    window.addEventListener("keydown", (e) => this.handleKeyInput(e));

    // Swipe Controls (Mobile)
    this.board.addEventListener("touchstart", (e) => this.touchStart(e), {
      passive: false,
    });
    this.board.addEventListener("touchend", (e) => this.touchEnd(e), {
      passive: false,
    });

    // Init Audio Context on first interaction
    const enableAudio = () => {
      if (!this.soundManager.ctx) {
        this.soundManager.init();
        this.soundManager.toggleMute(this.isMuted);
      }
      // Remove all listeners once activated
      document.body.removeEventListener("click", enableAudio);
      document.body.removeEventListener("touchstart", enableAudio);
      document.body.removeEventListener("keydown", enableAudio);
    };

    document.body.addEventListener("click", enableAudio, { once: true });
    document.body.addEventListener("touchstart", enableAudio, { once: true });
    document.body.addEventListener("keydown", enableAudio, { once: true });

    // Home Screen
    document.getElementById("btn-home-play").addEventListener("click", () => {
      // Always unmute on "Play" start
      if (this.isMuted) {
        this.isMuted = false;
        this.soundManager.toggleMute(false);
        this.updateVolumeIcon();
      }

      this.startGameFlow();
    });

    // Game Over & Next Level
    document.getElementById("btn-play-again").addEventListener("click", () => {
      // If Solved (Win), handle progression
      if (this.isSolved()) {
        if (!this.isCheating) {
          // Only progress if NOT cheating
          if (this.level < this.maxLevel) {
            this.level++;
            this.saveProgress(); // Save New Level
          } else {
            this.level = 1; // Restart loop
            this.saveProgress();
          }
        }
        // If cheating, we stay on same level (Restart)
      }
      this.showScreen("game");
      this.screens.gameover.classList.add("hidden");
      this.initGame();
    });

    // Game Controls - Bottom
    // Note: 'btn-reset' replaced by 'btn-reset-icon' in header
    // 'btn-pause' replaced by 'btn-pause-text' in bottom

    document
      .getElementById("btn-pause-text")
      .addEventListener("click", () => this.togglePause());

    document.getElementById("btn-solve").addEventListener("click", () => {
      this.soundManager.playSlide();
      document.getElementById("screen-watch-solve").classList.remove("hidden");
    });

    // Watch & Solve Popup Listeners
    document
      .getElementById("btn-watch-confirm")
      .addEventListener("click", () => {
        document.getElementById("screen-watch-solve").classList.add("hidden");
        if (typeof showAdRewarded === "function") {
          showAdRewarded();
        } else {
          this.solveGame();
        }
      });

    document
      .getElementById("btn-watch-cancel")
      .addEventListener("click", () => {
        document.getElementById("screen-watch-solve").classList.add("hidden");
      });

    // Header / Menu
    document.getElementById("btn-reset-icon").addEventListener("click", () => {
      this.soundManager.playReset();
      this.initGame();
    });

    document
      .getElementById("btn-menu")
      .addEventListener("click", () => this.toggleMenu(true));
    document
      .getElementById("btn-close-menu")
      .addEventListener("click", () => this.toggleMenu(false));
    document
      .getElementById("menu-backdrop")
      .addEventListener("click", () => this.toggleMenu(false));

    document.getElementById("menu-resume").addEventListener("click", () => {
      this.toggleMenu(false);
      if (!this.isPlaying) this.togglePause();
    });

    // Sound Settings Popup
    const soundSettingsBtn = document.getElementById("menu-sound-settings");
    if (soundSettingsBtn) {
      soundSettingsBtn.addEventListener("click", () => {
        this.toggleMenu(false); // Close menu first
        this.renderSoundProfiles(); // Populate list

        // Sync Master Mute Toggle State
        const masterToggle = document.getElementById("setting-master-mute");
        if (masterToggle) masterToggle.checked = !this.isMuted;

        this.updateSettingsDisabledState(); // Apply visual disabled state

        document
          .getElementById("screen-sound-settings")
          .classList.remove("hidden");
      });
    }

    document
      .getElementById("btn-close-settings")
      .addEventListener("click", () => {
        document
          .getElementById("screen-sound-settings")
          .classList.add("hidden");
      });

    // Master Sound Toggle (Popup)
    const toggleMaster = document.getElementById("setting-master-mute");
    if (toggleMaster) {
      toggleMaster.addEventListener("change", (e) => {
        // If checked, we want sound ON (mute = false)
        // If unchecked, we want sound OFF (mute = true)
        // toggleAudio() ignores the arg usually, but let's ensure sync
        if (e.target.checked === this.isMuted) {
          this.toggleAudio();
        }
      });
    }

    document
      .getElementById("menu-home")
      .addEventListener("click", () => this.goHome());

    const menuHelp = document.getElementById("menu-how-to-play");
    if (menuHelp) {
      menuHelp.addEventListener("click", () => {
        document.getElementById("side-menu").classList.add("hidden"); // Close menu
        document
          .getElementById("screen-how-to-play")
          .classList.remove("hidden"); // Open help
      });
    }

    this.btnVolume.addEventListener("click", () => this.toggleAudio());

    // Home Screen Buttons
    const btnHomeSound = document.getElementById("btn-home-sound");
    if (btnHomeSound) {
      btnHomeSound.addEventListener("click", () => {
        this.renderSoundProfiles();
        // Sync Master Mute Toggle State
        const masterToggle = document.getElementById("setting-master-mute");
        if (masterToggle) masterToggle.checked = !this.isMuted;
        this.updateSettingsDisabledState();
        document
          .getElementById("screen-sound-settings")
          .classList.remove("hidden");
      });
    }

    const btnHomeHelp = document.getElementById("btn-home-help");
    if (btnHomeHelp) {
      btnHomeHelp.addEventListener("click", () => {
        document
          .getElementById("screen-how-to-play")
          .classList.remove("hidden");
      });
    }

    const btnCloseHelp = document.getElementById("btn-close-help");
    if (btnCloseHelp) {
      btnCloseHelp.addEventListener("click", (e) => {
        e.stopPropagation(); // Prevent event bubbling
        document.getElementById("screen-how-to-play").classList.add("hidden");
      });
    }

    // How to Play overlay - close on background click
    const howToPlayOverlay = document.getElementById("screen-how-to-play");
    if (howToPlayOverlay) {
      howToPlayOverlay.addEventListener("click", (e) => {
        // Only close if clicking the overlay itself, not the content
        if (e.target === howToPlayOverlay) {
          howToPlayOverlay.classList.add("hidden");
        }
      });
    }

    // Return to Home from Game Over
    document
      .getElementById("btn-gameover-home")
      .addEventListener("click", () => {
        this.screens.gameover.classList.add("hidden");
        this.goHome();
      });
  }

  showScreen(screenName) {
    // Hide all screens first (except overlays)
    ["loading", "home", "game"].forEach((s) => {
      this.screens[s].classList.add("hidden");
    });
    // Show target
    const target = this.screens[screenName];
    target.classList.remove("hidden");

    // Trigger Animations
    if (screenName === "home") {
      target.querySelector(".logo-text").classList.add("anim-float");
      target.querySelector(".home-menu").classList.add("anim-slide-up");
    } else if (screenName === "game") {
      target.querySelector(".game-header").classList.add("anim-slide-down");
      target.querySelector(".stats-dashboard").classList.add("anim-slide-down");
      target.querySelector(".game-board").classList.add("anim-pop-in");
    }
  }

  runLoadingSequence() {
    this.showScreen("loading");
    let width = 0;
    const interval = setInterval(() => {
      width += Math.random() * 5;
      if (width >= 100) {
        width = 100;
        clearInterval(interval);
        this.loadingBar.style.width = "100%";

        // Finish loading
        setTimeout(() => {
          // Show Ad on Load Complete
          if (typeof showAd === "function") showAd();

          if (this.sharedCode) {
            this.startGameFlow(true);
          } else {
            this.showScreen("home");
          }
        }, 500);
      } else {
        this.loadingBar.style.width = width + "%";
      }
    }, 50);
  }

  goHome() {
    this.isPlaying = false;
    this.stopTimer();
    this.toggleMenu(false);
    this.screens.gameover.classList.add("hidden");
    this.showScreen("home");
  }

  startGameFlow(isShared = false) {
    this.showScreen("game");
    if (isShared && this.sharedCode) {
      this.decodeAndInit(this.sharedCode);
    } else {
      this.initGame();
    }
  }

  decodeAndInit(code) {
    if (code && code.length === 16) {
      const customState = [];
      for (let i = 0; i < code.length; i++) {
        const charCode = code.charCodeAt(i);
        let val = charCode - 64;
        if (code[i] === "P") val = 0;
        customState.push(val);
      }
      this.initGame(customState);
    } else {
      this.initGame();
    }
  }

  initGame(customState = null) {
    this.stopTimer();
    this.moves = 0;
    this.time = 0;
    this.isCheating = false; // Reset cheat flag
    this.updateStats();
    this.screens.gameover.classList.add("hidden");

    // Determine Size
    if (!customState) {
      this.size = this.level === 1 ? 3 : this.level === 2 ? 4 : 5;
    }

    // Update CSS Grid
    if (this.board) {
      this.board.style.gridTemplateColumns = `repeat(${this.size}, 1fr)`;
      this.board.style.gridTemplateRows = `repeat(${this.size}, 1fr)`;
      // Adjust Font for 5x5
      this.board.style.fontSize = this.size >= 5 ? "0.8rem" : "";
    }

    // Update Level Display
    const lvlDisplay = document.getElementById("level-display");
    if (lvlDisplay) lvlDisplay.textContent = this.level;

    // Reset Pause Button & Board State
    const btnPauseText = document.getElementById("btn-pause-text");
    if (btnPauseText) {
      btnPauseText.textContent = "PAUSE";
      btnPauseText.classList.remove("paused");
    }
    // Reset Solve Button
    const btnSolve = document.getElementById("btn-solve");
    if (btnSolve) {
      btnSolve.textContent = "SOLVE";
      btnSolve.classList.remove("btn-solving");
    }
    if (this.board) {
      this.board.style.opacity = "1";
      this.board.style.pointerEvents = "auto";
    }

    if (customState) {
      this.state = customState;
    } else {
      const totalTiles = this.size * this.size;
      // Generate solvable shuffled state
      do {
        this.state = Array.from({ length: totalTiles }, (_, i) =>
          i === totalTiles - 1 ? 0 : i + 1,
        );
        this.shuffleArray(this.state);
      } while (!this.isSolvable(this.state) || this.isSolved());
    }

    this.isPlaying = true;
    this.startTimer();
    this.render();
  }

  shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }

  isSolvable(state) {
    let inversions = 0;
    for (let i = 0; i < state.length - 1; i++) {
      for (let j = i + 1; j < state.length; j++) {
        if (state[i] && state[j] && state[i] > state[j]) {
          inversions++;
        }
      }
    }

    if (this.size % 2 !== 0) {
      // Odd Grid (3x3, 5x5): Inversions must be Even
      return inversions % 2 === 0;
    } else {
      // Even Grid (4x4):
      const zeroIndex = state.indexOf(0);
      const row = Math.floor(zeroIndex / this.size); // 0-indexed from top
      const zeroRowFromBottom = this.size - row; // 1-indexed from bottom

      if (zeroRowFromBottom % 2 === 0) {
        // Even row from bottom
        return inversions % 2 !== 0; // Inversions Odd
      } else {
        // Odd row from bottom
        return inversions % 2 === 0; // Inversions Even
      }
    }
  }

  isSolved() {
    // Check 1 to N-1
    const maxVal = this.state.length - 1;
    for (let i = 0; i < maxVal; i++) {
      if (this.state[i] !== i + 1) return false;
    }
    return true;
  }

  render() {
    this.board.innerHTML = "";
    this.state.forEach((val, index) => {
      const tile = document.createElement("div");
      tile.className = val === 0 ? "tile empty" : "tile";
      if (val !== 0) {
        // Curated Gemstone Palette (Best Premium Colors)
        // 1-15: Ruby, Ember, Gold, Lime, Emerald, Teal, Cyan, Sky, Sapphire, Indigo, Violet, Magenta, Pink, Rose, Crimson
        const hues = [
          0, 350, 25, 45, 90, 150, 170, 190, 210, 230, 250, 275, 295, 315, 330,
          345,
        ];
        const hue = hues[val % hues.length];
        tile.style.setProperty("--tile-hue", hue);

        tile.textContent = val;

        // Click (Instant)
        tile.addEventListener("click", (e) => {
          this.handleTileClick(index);
        });
      }
      this.board.appendChild(tile);
    });
  }

  handleTileClick(index, force = false) {
    if ((!this.isPlaying || this.isPaused || this.isCheating) && !force) return;

    const zeroIndex = this.state.indexOf(0);
    if (this.canMove(index, zeroIndex)) {
      // Valid move: Swap
      [this.state[index], this.state[zeroIndex]] = [
        this.state[zeroIndex],
        this.state[index],
      ];
      this.moves++;
      this.movesDisplay.textContent = this.moves;
      this.render();
      this.soundManager.playSlide(); // SFX

      if (this.isSolved() && !this.isCheating) {
        this.handleWin();
      }
    }
  }

  canMove(index, zeroIndex) {
    const row = Math.floor(index / this.size);
    const col = index % this.size;
    const zeroRow = Math.floor(zeroIndex / this.size);
    const zeroCol = zeroIndex % this.size;

    return Math.abs(row - zeroRow) + Math.abs(col - zeroCol) === 1;
  }

  startTimer() {
    this.stopTimer(); // Clear existing to prevent multiple intervals
    this.timerInterval = setInterval(() => {
      this.time++;
      this.timeDisplay.textContent = this.time + "s";
    }, 1000);
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  updateStats() {
    this.timeDisplay.textContent = this.time + "s";
    this.movesDisplay.textContent = this.moves;
  }

  handleWin() {
    if (!this.isPlaying) return; // Prevent double trigger
    this.isPlaying = false;
    this.stopTimer();
    this.soundManager.playWin(); // SFX
    document.getElementById("final-time").textContent = this.time + "s";
    document.getElementById("final-moves").textContent = this.moves;

    // Update Game Over text based on Level
    const title = document.querySelector("#screen-gameover h2");
    const btn = document.getElementById("btn-play-again");

    if (this.isCheating) {
      if (title) title.textContent = "PUZZLE SOLVED";
      if (btn) btn.textContent = "REPLAY LEVEL";
    } else if (this.level < this.maxLevel) {
      if (title) title.textContent = "LEVEL COMPLETE!";
      if (btn) btn.textContent = "NEXT LEVEL";
    } else {
      if (title) title.textContent = "MASTERMIND STATUS REACHED!";
      if (btn) btn.textContent = "PLAY AGAIN";
    }

    // Immediate Sync: Play Sound + Show Screen + Explosion at same time
    this.screens.gameover.classList.remove("hidden");
    this.spawnConfetti();

    // Show Ad on completion (only if not auto-solved/cheated)
    if (!this.isCheating) {
      if (typeof showAd === "function") showAd();
    }
  }

  spawnConfetti() {
    // Create 100 particles for the blast
    for (let i = 0; i < 100; i++) {
      const confetti = document.createElement("div");
      confetti.classList.add("confetti");

      // Start at the center of the screen
      confetti.style.left = "50%";
      confetti.style.top = "50%";

      // Random color from our theme
      const colors = [
        "#FF0055",
        "#00DDFF",
        "#FFDD00",
        "#00FF55",
        "#AA00FF",
        "#FFFFFF",
      ];
      confetti.style.backgroundColor =
        colors[Math.floor(Math.random() * colors.length)];

      // Physics for Blast (Direction & Distance)
      // Random angle (0-360 deg)
      const angle = Math.random() * Math.PI * 2;
      // Random velocity/distance
      const velocity = Math.random() * 400 + 100; // 100px to 500px spread

      // Calculate destination (CSS Variables)
      const tx = Math.cos(angle) * velocity + "px";
      const ty = Math.sin(angle) * velocity + "px";

      confetti.style.setProperty("--tx", tx);
      confetti.style.setProperty("--ty", ty);

      // Random size variation
      const size = Math.random() * 8 + 6 + "px";
      confetti.style.width = size;
      confetti.style.height = size;

      // Random Gravity/Fall speed for variety
      confetti.style.animationDuration = Math.random() * 1 + 2.5 + "s"; // 2.5s to 3.5s

      document.body.appendChild(confetti);

      // Auto-remove
      setTimeout(() => confetti.remove(), 3500);
    }
  }

  async solveGame() {
    this.isCheating = true;
    this.stopTimer();
    this.soundManager.playReset();

    // UI Feedback
    const solveBtn = document.getElementById("btn-solve");
    if (solveBtn) {
      solveBtn.textContent = "AUTO SOLVING...";
      solveBtn.classList.add("btn-solving"); // Pulse animation
    }

    if (this.board) this.board.style.pointerEvents = "none";

    // Method 1: Try Real Solver (Proper Slides)
    // Works best for 3x3 and 4x4. 5x5 might fallback.
    const path = this.solveBeamSearch();

    if (path) {
      // Play the calculated valid moves
      for (const tileIndex of path) {
        // Highlight
        const tileEl = this.board.children[tileIndex];
        if (tileEl) tileEl.classList.add("highlight");

        // Move
        this.handleTileClick(tileIndex, true);

        // Pacing (Slower for readability)
        await new Promise((r) => setTimeout(r, 400));
        if (tileEl) tileEl.classList.remove("highlight");
      }
    } else {
      // Method 2: Fallback to Visual Sort (Teleport) for specific complex cases
      // (Re-using the previous logic as fallback)
      const totalTiles = this.size * this.size;
      for (let i = 0; i < totalTiles - 1; i++) {
        const targetVal = i + 1;
        const currentIdx = this.state.indexOf(targetVal);
        if (currentIdx !== i) {
          const tileEl = this.board.children[currentIdx];
          if (tileEl) tileEl.classList.add("highlight");
          await new Promise((r) => setTimeout(r, 400));

          [this.state[i], this.state[currentIdx]] = [
            this.state[currentIdx],
            this.state[i],
          ];
          this.render();
          this.soundManager.playSlide();
          await new Promise((r) => setTimeout(r, 400));
        }
      }
      this.state = Array.from({ length: totalTiles }, (_, i) =>
        i === totalTiles - 1 ? 0 : i + 1,
      );
      this.render();
    }

    await new Promise((r) => setTimeout(r, 1000));
    this.handleWin();
  }

  // --- AI SOLVER HELPERS ---

  solveBeamSearch() {
    // Goal State
    const goalStr = Array.from({ length: this.size * this.size }, (_, i) =>
      i === this.size * this.size - 1 ? 0 : i + 1,
    ).join(",");

    // Initial Node
    const startNode = {
      state: [...this.state],
      path: [], // Array of tile indices to click
      score: this.getManhattan(this.state),
      zeroIdx: this.state.indexOf(0),
    };

    // Beam Search Queue (Fixed width to prevent crash)
    let beam = [startNode];
    const beamWidth = 200; // Search width
    const maxSteps = 3000; // Search depth limit
    const visited = new Set();

    for (let i = 0; i < maxSteps; i++) {
      let nextBeam = [];

      // Expand Beam
      for (let node of beam) {
        const stateStr = node.state.join(",");
        if (stateStr === goalStr) return node.path;
        if (visited.has(stateStr)) continue;
        visited.add(stateStr);

        // Get valid moves (Neighbors of Zero)
        const neighbors = this.getNeighbors(node.zeroIdx);

        for (let tileIdx of neighbors) {
          // Create Next State
          const nextState = [...node.state];
          // Swap Zero and Tile
          [nextState[node.zeroIdx], nextState[tileIdx]] = [
            nextState[tileIdx],
            nextState[node.zeroIdx],
          ];

          // Add to candidates
          nextBeam.push({
            state: nextState,
            path: [...node.path, tileIdx], // Record the tile clicked
            score: this.getManhattan(nextState),
            zeroIdx: tileIdx,
          });
        }
      }

      // Sort and Prune (Keep best scores)
      nextBeam.sort((a, b) => a.score - b.score);
      if (nextBeam.length === 0) break; // Dead end
      beam = nextBeam.slice(0, beamWidth);

      // Optimization: If current best score is 0, we found it (caught by check above)
      if (beam[0].score === 0) return beam[0].path;
    }

    return null; // Search failed / timed out
  }

  getManhattan(state) {
    let dist = 0;
    for (let i = 0; i < state.length; i++) {
      const val = state[i];
      if (val === 0) continue; // Don't count blank tile
      const currentR = Math.floor(i / this.size);
      const currentC = i % this.size;
      const targetR = Math.floor((val - 1) / this.size);
      const targetC = (val - 1) % this.size;
      dist += Math.abs(currentR - targetR) + Math.abs(currentC - targetC);
    }
    return dist;
  }

  getNeighbors(zeroIdx) {
    const moves = [];
    const r = Math.floor(zeroIdx / this.size);
    const c = zeroIdx % this.size;

    // Check Up, Down, Left, Right
    // Neighbor is the tile index we swap with
    if (r > 0) moves.push(zeroIdx - this.size); // Up neighbor
    if (r < this.size - 1) moves.push(zeroIdx + this.size); // Down neighbor
    if (c > 0) moves.push(zeroIdx - 1); // Left neighbor
    if (c < this.size - 1) moves.push(zeroIdx + 1); // Right neighbor
    return moves;
  }

  // --- KEYBOARD & SAVE SYSTEM ---

  toggleMenu(show) {
    this.soundManager.playSlide();
    if (show) {
      this.sideMenu.classList.remove("hidden");
      if (this.isPlaying) this.togglePause();
    } else {
      this.sideMenu.classList.add("hidden");
    }
  }

  handleKeyInput(e) {
    if (!this.isPlaying || this.isPaused || this.isCheating) return;

    const zeroIndex = this.state.indexOf(0);
    const zRow = Math.floor(zeroIndex / this.size);
    const zCol = zeroIndex % this.size;

    let targetIndex = -1;

    // Logic: Move the TILE (Inverse of Moving Blank)
    // ArrowUp -> Move Tile UP (Blank moves DOWN)
    if (e.key === "ArrowUp" && zRow < this.size - 1)
      targetIndex = zeroIndex + this.size;

    // ArrowDown -> Move Tile DOWN (Blank moves UP)
    if (e.key === "ArrowDown" && zRow > 0) targetIndex = zeroIndex - this.size;

    // ArrowLeft -> Move Tile LEFT (Blank moves RIGHT)
    if (e.key === "ArrowLeft" && zCol < this.size - 1)
      targetIndex = zeroIndex + 1;

    // ArrowRight -> Move Tile RIGHT (Blank moves LEFT)
    if (e.key === "ArrowRight" && zCol > 0) targetIndex = zeroIndex - 1;

    if (targetIndex !== -1) {
      e.preventDefault(); // Prevent scrolling
      this.handleTileClick(targetIndex);
    }
  }

  touchStart(e) {
    if (!this.isPlaying || this.isPaused) return;
    this.touchStartX = e.changedTouches[0].screenX;
    this.touchStartY = e.changedTouches[0].screenY;
  }

  touchEnd(e) {
    if (!this.isPlaying || this.isPaused) return;
    const endX = e.changedTouches[0].screenX;
    const endY = e.changedTouches[0].screenY;

    const diffX = endX - this.touchStartX;
    const diffY = endY - this.touchStartY;

    if (Math.abs(diffX) < 30 && Math.abs(diffY) < 30) return; // Tap, not swipe (handled by click)

    // Determine Direction
    let key = "";
    if (Math.abs(diffX) > Math.abs(diffY)) {
      // Horizontal
      key = diffX > 0 ? "ArrowRight" : "ArrowLeft";
    } else {
      // Vertical
      key = diffY > 0 ? "ArrowDown" : "ArrowUp";
    }

    // Reuse Keyboard Logic
    this.handleKeyInput({ key: key, preventDefault: () => {} });

    // Prevent default only if swiping to avoid scroll interference
    if (e.cancelable) e.preventDefault();
  }

  saveProgress() {
    try {
      const data = {
        level: this.level,
      };
      localStorage.setItem("sliding_puzzle_save", JSON.stringify(data));
    } catch (e) {
      console.error("Save failed", e);
    }
  }

  loadProgress() {
    try {
      const saved = localStorage.getItem("sliding_puzzle_save");
      if (saved) {
        const data = JSON.parse(saved);
        if (data.level)
          this.level = Math.min(Math.max(data.level, 1), this.maxLevel);
        // Update UI display immediately
        const lvlDisplay = document.getElementById("level-display");
        if (lvlDisplay) lvlDisplay.textContent = this.level;
      }
    } catch (e) {
      // No save found, use defaults
    }
  }

  cycleSoundProfile() {
    const profiles = [
      "wood",
      "retro",
      "nebula",
      "warp",
      "click",
      "drop",
      "pop",
      "crystal",
      "obsidian",
      "holo",
      "matte",
      "neon",
    ];
    const current = this.soundManager.currentProfile;
    let nextIndex = (profiles.indexOf(current) + 1) % profiles.length;
    const nextProfile = profiles[nextIndex];

    this.soundManager.setProfile(nextProfile);

    // Update Button Text
    const btn = document.getElementById("menu-sound-profile");
    if (btn) btn.textContent = `SOUND: ${nextProfile.toUpperCase()}`;

    this.soundManager.playSlide(); // Preview the new sound
  }

  toggleAudio() {
    this.isMuted = !this.isMuted;
    this.soundManager.toggleMute(this.isMuted);
    this.updateVolumeIcon();

    // Sync Popup Toggle if it exists
    const masterToggle = document.getElementById("setting-master-mute");
    if (masterToggle) masterToggle.checked = !this.isMuted;

    // Update Settings Container State
    this.updateSettingsDisabledState();

    if (!this.isMuted) {
      this.soundManager.playSlide();
    }
  }

  updateSettingsDisabledState() {
    // If Muted (Master Sound OFF), disable the controls
    const container = document.getElementById("sound-controls-container");
    if (container) {
      if (this.isMuted) {
        container.classList.add("settings-disabled");
      } else {
        container.classList.remove("settings-disabled");
      }
    }
  }

  updateVolumeIcon() {
    if (this.isMuted) {
      this.iconVolOn.classList.add("hidden");
      this.iconVolOff.classList.remove("hidden");
    } else {
      this.iconVolOn.classList.remove("hidden");
      this.iconVolOff.classList.add("hidden");
    }
  }
  togglePause() {
    if (this.isSolved()) return; // Can't pause if game is over

    this.isPlaying = !this.isPlaying;

    const btnPauseText = document.getElementById("btn-pause-text");
    const board = this.board;

    if (this.isPlaying) {
      // RESUME
      this.startTimer();
      if (btnPauseText) {
        btnPauseText.textContent = "PAUSE";
        btnPauseText.classList.remove("paused"); // Yellow
      }
      board.style.opacity = "1";
      board.style.pointerEvents = "auto";
    } else {
      // PAUSE
      this.stopTimer();
      if (btnPauseText) {
        btnPauseText.textContent = "RESUME";
        btnPauseText.classList.add("paused"); // Green
      }
      board.style.opacity = "0.3"; // Dim the board
      board.style.pointerEvents = "none"; // Disable clicks
    }
  }

  renderSoundProfiles() {
    const container = document.getElementById("profiles-list");
    container.innerHTML = ""; // Clear existing

    const profiles = [
      "default",
      "crystal",
      "wood",
      "obsidian",
      "holo",
      "matte",
      "neon",
      "retro",
      "nebula",
      "warp",
      "click",
      "drop",
      "pop",
    ];

    profiles.forEach((profile) => {
      const btn = document.createElement("button");
      btn.className = "profile-btn";
      // We can rename "default" to "Original" or "Custom" for display if desired
      btn.textContent = profile === "default" ? "Original" : profile;

      if (this.soundManager.currentProfile === profile) {
        btn.classList.add("active");
      }

      btn.addEventListener("click", () => {
        // Set Profile
        this.soundManager.setProfile(profile);

        // UI Update
        document
          .querySelectorAll(".profile-btn")
          .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");

        // Preview
        this.soundManager.playSlide();
      });

      container.appendChild(btn);
    });
  }
}

// Start Game
window.addEventListener("DOMContentLoaded", () => {
  window.game = new SlidingPuzzle();
});
