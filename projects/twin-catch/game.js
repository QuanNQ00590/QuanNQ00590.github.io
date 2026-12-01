// game-02-twin-catch : Twin Catch
// -----------------------------------------------------------------------------
// 규칙 한 문장: "한 손가락으로 좌우 반전(거울)된 두 패들을 동시에 움직여 양쪽 오브를 받아라."
//
// 후크: 입력 하나로 두 패들이 화면 중앙을 기준으로 거울처럼 반대로 움직인다.
//       왼쪽/오른쪽 오브를 동시에 받으려면 한 위치로 둘을 타협해야 함(분할 집중).
//
// UI 텍스트는 GD(글로벌) 기준으로 영어. 주석은 한국어(CLAUDE.md 규칙).
// 그래픽은 전부 절차적 생성(외부 에셋 0): 발광 오브/패들, 그라데이션 배경 등.
// -----------------------------------------------------------------------------

import GDAds from './shared/gd-sdk-wrapper.js';
import {
  getHighScore, saveHighScore, randInt, clamp, loadJSON, saveJSON,
  isSfxMuted, setSfxMuted, isMusicMuted, setMusicMuted,
} from './shared/utils.js';

// 매직넘버는 여기 모아둔다 (CLAUDE.md 코드 스타일 규칙)
const CONFIG = {
  WIDTH: 540,
  HEIGHT: 960,
  GAME_KEY: 'twin-catch', // localStorage 점수 키
  // ⚠️ GD gameId 는 index.html 의 GD_OPTIONS 에만 존재한다(공식 스니펫). 여기서 중복 관리하지 않는다.
  // ⚠️ 자체 광고 쿨다운(구 AD_MIN_INTERVAL)은 제거했다.
  //    GD 위키: "we regulate the ad-interval through the SDK, so users will only see an ad when
  //    the set time-frame has passed." → 우리가 또 막으면 심사 중 미드롤이 한 번도 안 뜰 수 있다.

  LIVES: 3,
  PAD: 44, // 조준 입력 좌우 여백
  CATCHER_W: 104,
  CATCHER_H: 24,
  CATCHER_Y: 884, // 패들 중심 y
  ORB_RADIUS: 24, // 캐치 판정 반지름(시각 크기와 별개)
  KEY_SPEED: 1400, // 키보드 조작 속도(px/s) — 마우스의 즉시 이동과 격차 줄이려 빠르게

  // 난이도 = '진행도(dprog)' 기반. 캐치할수록 +1씩 천천히 쌓이고, 미스(콤보 깨짐)하면 ×MISS_FACTOR로 완화.
  // dprog의 평형점 ≈ '평균 연속 성공 수'라서, 캐주얼은 계속 쉽고(긴 플레이타임) 고수만 서서히 어려워짐.
  DIFF_FULL: 300, // 이 진행도에서 최고 난이도(정말 긴 연속 성공이 있어야 도달). ↑면 더 천천히
  MISS_FACTOR: 0.5, // 미스 시 진행도 절반(리셋 아님). ↓(예 0.33)이면 미스 패널티 큼
  DIFF_STEPS: 12, // 난이도 계단 수. 홀수 계단=낙하속도, 짝수 계단=생성속도 (번갈아 상승)
  DIFF_TAU: 0.5, // 난이도가 목표로 수렴하는 시간상수(초)
  // 난이도 0(쉬움) → 1(아주 어려움)에 대응하는 실제 범위
  MIN_FALL_SPEED: 320, // 난이도 0(쉬움)이지만 너무 느리지 않게
  MAX_FALL_SPEED: 780,
  MAX_SPAWN_DELAY: 980, // 난이도 0: 생성 느림(단 너무 휑하지 않게)
  MIN_SPAWN_DELAY: 480, // 난이도 1: 생성 빠름
  DOUBLE_SPAWN_FROM: 4, // 이 점수부터 더블(미러 동시) 등장
  MIN_DOUBLE_CHANCE: 0.12,
  MAX_DOUBLE_CHANCE: 0.7,
  // 레벨(점수 마일스톤, 진행 표시용): 임계점수 = LEVEL_BASE*L*(L+1) → 50,150,300,500,...
  LEVEL_BASE: 25,

  // 콤보 점수 배수
  COMBO_STEP: 5, // 콤보 5마다 배수 +1
  MAX_MULT: 5, // 최대 배수

  // 특수 오브(파워업)
  SPECIAL_FROM: 6, // 이 점수부터 등장
  SPECIAL_CHANCE: 0.16, // 단일 스폰이 특수로 대체될 확률
  GOLD_BONUS: 8, // 황금 오브 보너스 점수
  GOLD_ORB: 0xffd166, // 황금 오브 색
  SHIELD_ORB: 0x5b9bff, // 실드 오브 색
  LIFE_ORB: 0xff7aa8, // 추가목숨 오브 색

  // 색상 팔레트 (귀여운 마스코트 테마)
  BG_TOP: 0x35306a, // 상단 부드러운 보라
  BG_BOT: 0x20193c, // 하단 깊은 보라
  AXIS: 0xb3a7ff, // 거울 축(라벤더)
  CATCHER_L: 0x66e0d6, // 왼쪽(민트) — 캐릭터/패들 색
  CATCHER_R: 0xff8fcf, // 오른쪽(핑크)
  ORB_L: 0x9af0e8, // 왼쪽 글로우/스파클(밝은 민트)
  ORB_R: 0xffb3dd, // 오른쪽 글로우/스파클(밝은 핑크)
  EYE: 0xffffff, // 눈 흰자
  PUPIL: 0x241d44, // 눈동자
  PANEL: 0x221b3f,
  TEXT: '#eef1ff',
  SUB: '#8b93c4',
  GOLD: '#ffd166',

  SFX_VOLUME: 0.55, // 효과음 마스터 볼륨(0~1). 리미터가 있어 키워도 안 찢어짐
};

// 자동화 QA(05_qa)에서만 내부 상태를 노출한다. 제출 빌드(?qa=1 없음)에서는 전역이 하나도 안 생긴다.
const QA_HOOKS = /(?:^|[?&])qa=1(?:&|$)/.test(location.search);

const W = CONFIG.WIDTH;
const H = CONFIG.HEIGHT;
const CENTER = W / 2;
const ADD = Phaser.BlendModes.ADD;

function mapRange(v, inMin, inMax, outMin, outMax) {
  return outMin + ((v - inMin) / (inMax - inMin)) * (outMax - outMin);
}

// 색을 일정량 밝게 (호버 효과용). 0xRRGGBB 입력/반환.
function lighten(color, amt) {
  const r = Math.min(255, ((color >> 16) & 255) + amt);
  const g = Math.min(255, ((color >> 8) & 255) + amt);
  const b = Math.min(255, (color & 255) + amt);
  return (r << 16) | (g << 8) | b;
}

// -----------------------------------------------------------------------------
// 효과음(SFX) — 절차적 Web Audio 합성. 오디오 파일 없음(초경량, 라이선스 무관).
//  - iOS Safari는 첫 사용자 제스처에서만 AudioContext가 unlock됨 → 모듈 하단에서
//    네이티브 pointerdown/touchend 리스너로 resume(Phaser 입력 콜백은 제스처로 안 쳐줌).
//  - 음소거: 유저 토글(_userMuted, localStorage) + 광고 중(_adMuted) 둘 다 게이트.
//  - 튜닝: 각 효과음은 주파수/파형/길이/볼륨 숫자만 바꾸면 됨(파일 교체 불필요).
// -----------------------------------------------------------------------------
const SFX = {
  ctx: null,
  master: null,
  _userMuted: false,
  _adMuted: false,
  _unlocked: false,

  _ensureCtx() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = CONFIG.SFX_VOLUME;
      // 리미터: 여러 효과음이 겹쳐도 클리핑(찢어짐) 없이 볼륨을 키울 수 있게
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 6;
      comp.ratio.value = 12;
      comp.attack.value = 0.003;
      comp.release.value = 0.12;
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
    } catch (e) {
      this.ctx = null;
    }
    return this.ctx;
  },

  // 사용자 제스처에서 호출 → 컨텍스트 생성/재개(iOS unlock). 멱등.
  unlock() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    // iOS 등: resume()만으론 '첫 탭'에 소리가 안 나는 기기가 있음.
    // 사용자 제스처 안에서 무음 버퍼를 1회 재생해야 컨텍스트가 확실히 'running'이 됨.
    if (!this._unlocked) {
      try {
        const src = ctx.createBufferSource();
        src.buffer = ctx.createBuffer(1, 1, 22050);
        src.connect(ctx.destination);
        src.start(0);
        this._unlocked = true;
      } catch (e) {}
    }
  },

  setUserMuted(m) { this._userMuted = !!m; },
  setAdMuted(m) { this._adMuted = !!m; },
  _enabled() { return this.ctx && !this._userMuted && !this._adMuted; },

  // 단음 합성: { freq, type, dur, vol, sweepTo, attack, delay }
  _tone(opts) {
    if (!this._enabled()) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + (opts.delay || 0);
    const dur = opts.dur || 0.12;
    const vol = opts.vol == null ? 0.3 : opts.vol;
    const atk = opts.attack || 0.005;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(opts.freq, t0);
    if (opts.sweepTo) osc.frequency.exponentialRampToValueAtTime(opts.sweepTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + atk); // 어택
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); // 감쇠
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  },
  _seq(notes) { notes.forEach((n) => this._tone(n)); },

  // --- 개별 효과음 (숫자만 바꿔 튜닝) -----------------------------------------
  start() {
    this._seq([
      { freq: 440, type: 'triangle', dur: 0.1, vol: 0.26 },
      { freq: 660, type: 'triangle', dur: 0.14, vol: 0.28, delay: 0.08 },
    ]);
  },
  // 캐치: 콤보가 오를수록 피치 상승(상한)
  catchOrb(combo) {
    const step = Math.min(combo, 18);
    const base = 540 + step * 22;
    this._tone({ freq: base, type: 'triangle', dur: 0.1, vol: 0.24, sweepTo: base * 1.18 });
  },
  gold() {
    this._seq([
      { freq: 784, type: 'triangle', dur: 0.09, vol: 0.24 },
      { freq: 1047, type: 'triangle', dur: 0.09, vol: 0.24, delay: 0.07 },
      { freq: 1319, type: 'triangle', dur: 0.13, vol: 0.26, delay: 0.14 },
    ]);
  },
  shield() {
    this._tone({ freq: 320, type: 'sine', dur: 0.22, vol: 0.28, sweepTo: 640 });
    this._tone({ freq: 880, type: 'triangle', dur: 0.14, vol: 0.14, delay: 0.06 });
  },
  life() {
    this._seq([
      { freq: 523, type: 'sine', dur: 0.12, vol: 0.28 },
      { freq: 784, type: 'sine', dur: 0.16, vol: 0.28, delay: 0.1 },
    ]);
  },
  miss() {
    this._tone({ freq: 240, type: 'square', dur: 0.18, vol: 0.2, sweepTo: 110 });
  },
  blocked() {
    this._tone({ freq: 900, type: 'triangle', dur: 0.1, vol: 0.2 });
    this._tone({ freq: 500, type: 'sine', dur: 0.14, vol: 0.18, delay: 0.04 });
  },
  countdown(isGo) {
    if (isGo) this._tone({ freq: 990, type: 'triangle', dur: 0.22, vol: 0.3, sweepTo: 1320 });
    else this._tone({ freq: 620, type: 'triangle', dur: 0.14, vol: 0.26 });
  },
  gameOver() {
    this._seq([
      { freq: 440, type: 'triangle', dur: 0.18, vol: 0.26 },
      { freq: 330, type: 'triangle', dur: 0.2, vol: 0.26, delay: 0.16 },
      { freq: 247, type: 'triangle', dur: 0.34, vol: 0.28, delay: 0.34 },
    ]);
  },
  newBest() {
    this._seq([
      { freq: 523, type: 'triangle', dur: 0.11, vol: 0.28 },
      { freq: 659, type: 'triangle', dur: 0.11, vol: 0.28, delay: 0.1 },
      { freq: 784, type: 'triangle', dur: 0.11, vol: 0.28, delay: 0.2 },
      { freq: 1047, type: 'triangle', dur: 0.28, vol: 0.3, delay: 0.3 },
    ]);
  },
  button() {
    this._tone({ freq: 600, type: 'sine', dur: 0.06, vol: 0.18 });
  },
  levelUp() {
    this._seq([
      { freq: 660, type: 'triangle', dur: 0.1, vol: 0.26 },
      { freq: 990, type: 'triangle', dur: 0.1, vol: 0.26, delay: 0.09 },
      { freq: 1320, type: 'triangle', dur: 0.18, vol: 0.28, delay: 0.18 },
    ]);
  },
};

// -----------------------------------------------------------------------------
// 배경음악(BGM) — Web Audio API 로 실시간 합성하는 8.6초 루프 (외부 파일/CDN/저작권 음원 0)
//   GD Guidelines 1.2: "Your game must include sound elements such as background music (BGM),
//   sound effects (SFX)" — 필수 항목이다.
//   구현은 lookahead 스케줄러(25ms 틱마다 100ms 앞을 미리 예약)라서 setTimeout 지터에 흔들리지 않는다.
//   구성: 베이스 + 아르페지오 플럭 + 멜로디 + 코드 패드 + 하이햇. A 단조 4마디 진행(Am-F-C-G).
//   SFX 와 AudioContext 를 공유하되 게인 체인은 분리 → 음악/효과음 토글이 서로 독립적이다.
// -----------------------------------------------------------------------------
const NOTE = {
  F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63,
  F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25,
  G5: 783.99, A5: 880.0,
};

const MUSIC = {
  ctx: null,
  out: null, // 음악 전용 게인 (SFX 와 분리)
  _started: false,
  _mute: false,
  _adMute: false,
  _timer: null,
  _nextTime: 0,
  _step: 0,
  _vol: 0.3,

  STEP_DUR: 60 / 112 / 4, // 112 BPM 의 16분음표 = 0.1339초. 64스텝 = 약 8.57초 루프
  LOOKAHEAD: 0.1, // 미리 예약할 구간(초)
  TICK: 25, // 스케줄러 틱(ms)

  // 4마디 코드 진행: Am - F - C - G
  CHORDS: [
    [NOTE.A3, NOTE.C4, NOTE.E4],
    [NOTE.F3, NOTE.A3, NOTE.C4],
    [NOTE.C4, NOTE.E4, NOTE.G4],
    [NOTE.G3, NOTE.B3, NOTE.D4],
  ],
  BASS: [NOTE.A3 / 2, NOTE.F3 / 2, NOTE.C4 / 2, NOTE.G3 / 2], // 한 옥타브 아래

  // 멜로디 64스텝(마디당 16). 0 = 쉼표. A 단5음계 중심.
  MELODY: [
    NOTE.A4, 0, 0, NOTE.C5, 0, 0, NOTE.E5, 0, NOTE.D5, 0, 0, 0, NOTE.C5, 0, 0, 0,
    NOTE.A4, 0, 0, 0, NOTE.F4, 0, NOTE.A4, 0, NOTE.C5, 0, 0, 0, 0, 0, 0, 0,
    NOTE.E5, 0, 0, NOTE.G5, 0, 0, NOTE.E5, 0, NOTE.D5, 0, NOTE.C5, 0, 0, 0, 0, 0,
    NOTE.D5, 0, 0, 0, NOTE.B4, 0, NOTE.D5, 0, NOTE.G4, 0, 0, 0, 0, 0, 0, 0,
  ],

  // 첫 사용자 제스처에서 호출. 멱등.
  start() {
    if (this._started) return;
    const ctx = SFX._ensureCtx();
    if (!ctx) return;
    this.ctx = ctx;
    this._started = true;

    // 음악 전용 체인: out -> lowpass(부드럽게) -> compressor -> destination
    const out = ctx.createGain();
    out.gain.value = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5200;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 8;
    comp.attack.value = 0.004;
    comp.release.value = 0.15;
    out.connect(lp);
    lp.connect(comp);
    comp.connect(ctx.destination);
    this.out = out;

    this._nextTime = ctx.currentTime + 0.08;
    this._step = 0;
    this._timer = setInterval(() => this._scheduler(), this.TICK);
    this._apply();
  },

  _scheduler() {
    const ctx = this.ctx;
    if (!ctx) return;
    // 탭 전환 등으로 컨텍스트가 멈췄다 돌아오면 시간축을 다시 붙인다(밀린 음표 폭발 방지)
    if (this._nextTime < ctx.currentTime - 0.5) this._nextTime = ctx.currentTime + 0.05;
    while (this._nextTime < ctx.currentTime + this.LOOKAHEAD) {
      if (this._audible()) this._scheduleStep(this._step, this._nextTime);
      this._nextTime += this.STEP_DUR;
      this._step = (this._step + 1) % 64;
    }
  },

  _audible() {
    return !this._mute && !this._adMute;
  },

  // 한 스텝(16분음표)에 울릴 것들을 예약
  _scheduleStep(step, at) {
    const bar = Math.floor(step / 16);
    const b = step % 16;
    const chord = this.CHORDS[bar];

    // 코드 패드: 마디 시작에서 부드럽게 들어와 마디 내내 유지
    if (b === 0) {
      chord.forEach((f, i) => this._pad(f, at, this.STEP_DUR * 16, 0.05 - i * 0.008));
    }
    // 베이스: 마디 1박 + 3박 반 뒤 (살짝 튀는 그루브)
    if (b === 0 || b === 6 || b === 8 || b === 14) {
      this._pluck(this.BASS[bar], at, 0.26, 0.2, 'triangle');
    }
    // 아르페지오: 홀수 16분마다 코드 구성음을 위로 훑는다
    if (b % 2 === 1) {
      const f = chord[((b - 1) / 2) % chord.length] * 2;
      this._pluck(f, at, 0.13, 0.055, 'square');
    }
    // 멜로디
    const m = this.MELODY[step];
    if (m) this._pluck(m, at, 0.34, 0.115, 'triangle');
    // 하이햇: 뒷박
    if (b % 4 === 2) this._hat(at, 0.035);
  },

  _pluck(freq, at, dur, vol, type) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(g);
    g.connect(this.out);
    osc.start(at);
    osc.stop(at + dur + 0.02);
  },

  _pad(freq, at, dur, vol) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, at);
    osc.detune.setValueAtTime(-4, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.25);
    g.gain.setValueAtTime(vol, at + dur - 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(g);
    g.connect(this.out);
    osc.start(at);
    osc.stop(at + dur + 0.02);
  },

  _hat(at, vol) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * 0.03);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7000;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(hp);
    hp.connect(g);
    g.connect(this.out);
    src.start(at);
  },

  setMute(m) { this._mute = !!m; this._apply(); },
  setAdMuted(m) { this._adMute = !!m; this._apply(); },

  _apply() {
    if (!this.out || !this.ctx) return;
    const t = this.ctx.currentTime;
    const target = this._audible() ? this._vol : 0;
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setValueAtTime(this.out.gain.value, t);
    // 광고 음소거는 즉시(GD 필수), 사용자 토글은 살짝 부드럽게
    this.out.gain.setTargetAtTime(target, t, this._adMute ? 0.01 : 0.12);
  },
};

// -----------------------------------------------------------------------------
// 다국어(i18n) — Poki 권장: 문자열을 한 곳에 모으고 브라우저 언어 자동 감지 + 토글.
// 게임 이름(TWIN CATCH)과 숫자/기호(+1, ★, ❤)는 번역하지 않는다.
// -----------------------------------------------------------------------------
const LANGS = ['en', 'fr', 'it', 'de', 'es', 'pt', 'tr', 'ko', 'ja', 'zh', 'ru'];
const LANG_NAMES = {
  en: 'English', fr: 'Français', it: 'Italiano', de: 'Deutsch', es: 'Español',
  pt: 'Português', tr: 'Türkçe', ko: '한국어', ja: '日本語', zh: '中文', ru: 'Русский',
};
const STRINGS = {
  en: { tapToStart: 'TAP TO START', speedUp: 'SPEED UP!', hint: 'One control — both move mirrored!', combo: 'COMBO', gameOver: 'GAME OVER', score: 'Score', best: 'Best', newBest: 'NEW BEST!', watchAd: 'WATCH AD', retry: 'RETRY', loadingAd: 'Loading ad…', paused: 'PAUSED', resume: 'RESUME', miss: 'MISS', blocked: 'BLOCKED!', shield: 'SHIELD!', quit: 'QUIT', quitConfirm: 'Quit to menu?', yes: 'YES', no: 'NO', play: 'PLAY', tapToContinue: 'TAP TO CONTINUE', gamePaused: 'The game is paused', rotate: 'Rotate your device', rotateSub: 'Twin Catch is played in portrait', music: 'Music', sound: 'Sound' },
  fr: { tapToStart: 'TOUCHEZ POUR JOUER', speedUp: 'PLUS VITE !', hint: 'Une commande — les deux bougent en miroir !', combo: 'COMBO', gameOver: 'PARTIE TERMINÉE', score: 'Score', best: 'Record', newBest: 'NOUVEAU RECORD !', watchAd: 'VOIR PUB', retry: 'REJOUER', loadingAd: 'Chargement de la pub…', paused: 'PAUSE', resume: 'REPRENDRE', miss: 'RATÉ', blocked: 'BLOQUÉ !', shield: 'BOUCLIER !', quit: 'QUITTER', quitConfirm: 'Quitter vers le menu ?', yes: 'OUI', no: 'NON', play: 'JOUER', tapToContinue: 'TOUCHEZ POUR CONTINUER', gamePaused: 'Le jeu est en pause', rotate: 'Tournez votre appareil', rotateSub: 'Twin Catch se joue en mode portrait', music: 'Musique', sound: 'Son' },
  it: { tapToStart: 'TOCCA PER GIOCARE', speedUp: 'PIÙ VELOCE!', hint: 'Un comando — si muovono a specchio!', combo: 'COMBO', gameOver: 'GAME OVER', score: 'Punteggio', best: 'Record', newBest: 'NUOVO RECORD!', watchAd: 'GUARDA AD', retry: 'RIPROVA', loadingAd: 'Caricamento annuncio…', paused: 'IN PAUSA', resume: 'RIPRENDI', miss: 'MANCATO', blocked: 'BLOCCATO!', shield: 'SCUDO!', quit: 'ESCI', quitConfirm: 'Uscire al menu?', yes: 'SÌ', no: 'NO', play: 'GIOCA', tapToContinue: 'TOCCA PER CONTINUARE', gamePaused: 'Il gioco è in pausa', rotate: 'Ruota il dispositivo', rotateSub: 'Twin Catch si gioca in verticale', music: 'Musica', sound: 'Audio' },
  de: { tapToStart: 'TIPPEN ZUM STARTEN', speedUp: 'SCHNELLER!', hint: 'Eine Steuerung — beide bewegen sich gespiegelt!', combo: 'COMBO', gameOver: 'GAME OVER', score: 'Punkte', best: 'Rekord', newBest: 'NEUER REKORD!', watchAd: 'WERBUNG', retry: 'NOCHMAL', loadingAd: 'Werbung wird geladen…', paused: 'PAUSE', resume: 'FORTSETZEN', miss: 'VERFEHLT', blocked: 'BLOCKIERT!', shield: 'SCHILD!', quit: 'BEENDEN', quitConfirm: 'Zum Menü zurück?', yes: 'JA', no: 'NEIN', play: 'SPIELEN', tapToContinue: 'TIPPEN ZUM FORTFAHREN', gamePaused: 'Das Spiel ist pausiert', rotate: 'Gerät drehen', rotateSub: 'Twin Catch wird im Hochformat gespielt', music: 'Musik', sound: 'Ton' },
  es: { tapToStart: 'TOCA PARA JUGAR', speedUp: '¡MÁS RÁPIDO!', hint: 'Un control — ¡ambos se mueven en espejo!', combo: 'COMBO', gameOver: 'FIN DEL JUEGO', score: 'Puntos', best: 'Récord', newBest: '¡NUEVO RÉCORD!', watchAd: 'VER ANUNCIO', retry: 'REINTENTAR', loadingAd: 'Cargando anuncio…', paused: 'PAUSA', resume: 'CONTINUAR', miss: 'FALLO', blocked: '¡BLOQUEADO!', shield: '¡ESCUDO!', quit: 'SALIR', quitConfirm: '¿Salir al menú?', yes: 'SÍ', no: 'NO', play: 'JUGAR', tapToContinue: 'TOCA PARA CONTINUAR', gamePaused: 'El juego está en pausa', rotate: 'Gira tu dispositivo', rotateSub: 'Twin Catch se juega en vertical', music: 'Música', sound: 'Sonido' },
  pt: { tapToStart: 'TOQUE PARA JOGAR', speedUp: 'MAIS RÁPIDO!', hint: 'Um controle — os dois se movem espelhados!', combo: 'COMBO', gameOver: 'FIM DE JOGO', score: 'Pontos', best: 'Recorde', newBest: 'NOVO RECORDE!', watchAd: 'VER ANÚNCIO', retry: 'JOGAR DE NOVO', loadingAd: 'Carregando anúncio…', paused: 'PAUSADO', resume: 'CONTINUAR', miss: 'ERROU', blocked: 'BLOQUEADO!', shield: 'ESCUDO!', quit: 'SAIR', quitConfirm: 'Sair para o menu?', yes: 'SIM', no: 'NÃO', play: 'JOGAR', tapToContinue: 'TOQUE PARA CONTINUAR', gamePaused: 'O jogo está pausado', rotate: 'Gire o dispositivo', rotateSub: 'Twin Catch é jogado na vertical', music: 'Música', sound: 'Som' },
  tr: { tapToStart: 'BAŞLAMAK İÇİN DOKUN', speedUp: 'DAHA HIZLI!', hint: 'Tek kontrol — ikisi de ayna gibi hareket eder!', combo: 'KOMBO', gameOver: 'OYUN BİTTİ', score: 'Skor', best: 'Rekor', newBest: 'YENİ REKOR!', watchAd: 'REKLAM İZLE', retry: 'TEKRAR DENE', loadingAd: 'Reklam yükleniyor…', paused: 'DURAKLATILDI', resume: 'DEVAM ET', miss: 'ISKA', blocked: 'ENGELLENDİ!', shield: 'KALKAN!', quit: 'ÇIKIŞ', quitConfirm: 'Menüye çıkılsın mı?', yes: 'EVET', no: 'HAYIR', play: 'OYNA', tapToContinue: 'DEVAM İÇİN DOKUN', gamePaused: 'Oyun duraklatıldı', rotate: 'Cihazını çevir', rotateSub: 'Twin Catch dikey modda oynanır', music: 'Müzik', sound: 'Ses' },
  ko: { tapToStart: '탭하여 시작', speedUp: '스피드 업!', hint: '한 번의 조작 — 둘이 거울처럼 움직여요!', combo: '콤보', gameOver: '게임 오버', score: '점수', best: '최고', newBest: '신기록!', watchAd: '광고 보기', retry: '다시하기', loadingAd: '광고 불러오는 중…', paused: '일시정지', resume: '계속하기', miss: '놓침', blocked: '막음!', shield: '실드!', quit: '메인으로', quitConfirm: '메인 화면으로 나갈까요?', yes: '예', no: '아니요', play: '시작', tapToContinue: '탭하여 계속', gamePaused: '게임이 일시정지되었습니다', rotate: '기기를 세로로 돌려주세요', rotateSub: 'Twin Catch 는 세로 화면 게임입니다', music: '음악', sound: '효과음' },
  ja: { tapToStart: 'タップでスタート', speedUp: 'スピードアップ！', hint: 'ひとつの操作で左右がミラー移動！', combo: 'コンボ', gameOver: 'ゲームオーバー', score: 'スコア', best: 'ベスト', newBest: 'ベスト更新！', watchAd: '広告を見る', retry: 'もう一度', loadingAd: '広告を読み込み中…', paused: '一時停止', resume: '再開', miss: 'ミス', blocked: 'ガード！', shield: 'シールド！', quit: 'やめる', quitConfirm: 'メニューに戻る？', yes: 'はい', no: 'いいえ', play: 'スタート', tapToContinue: 'タップで再開', gamePaused: 'ゲームは一時停止中です', rotate: '端末を縦にしてください', rotateSub: 'Twin Catch は縦画面のゲームです', music: '音楽', sound: '効果音' },
  zh: { tapToStart: '点击开始', speedUp: '加速！', hint: '一个操作 — 两边镜像移动！', combo: '连击', gameOver: '游戏结束', score: '得分', best: '最高', newBest: '新纪录！', watchAd: '观看广告', retry: '重玩', loadingAd: '广告加载中…', paused: '已暂停', resume: '继续', miss: '失误', blocked: '已格挡！', shield: '护盾！', quit: '退出', quitConfirm: '返回主菜单？', yes: '是', no: '否', play: '开始', tapToContinue: '点击继续', gamePaused: '游戏已暂停', rotate: '请旋转设备', rotateSub: 'Twin Catch 为竖屏游戏', music: '音乐', sound: '音效' },
  ru: { tapToStart: 'НАЖМИ, ЧТОБЫ НАЧАТЬ', speedUp: 'БЫСТРЕЕ!', hint: 'Одно управление — обе двигаются зеркально!', combo: 'КОМБО', gameOver: 'ИГРА ОКОНЧЕНА', score: 'Очки', best: 'Рекорд', newBest: 'НОВЫЙ РЕКОРД!', watchAd: 'РЕКЛАМА', retry: 'ЗАНОВО', loadingAd: 'Загрузка рекламы…', paused: 'ПАУЗА', resume: 'ПРОДОЛЖИТЬ', miss: 'МИМО', blocked: 'ЗАБЛОКИРОВАНО!', shield: 'ЩИТ!', quit: 'ВЫХОД', quitConfirm: 'Выйти в меню?', yes: 'ДА', no: 'НЕТ', play: 'ИГРАТЬ', tapToContinue: 'НАЖМИ, ЧТОБЫ ПРОДОЛЖИТЬ', gamePaused: 'Игра на паузе', rotate: 'Поверните устройство', rotateSub: 'Twin Catch — игра в портретном режиме', music: 'Музыка', sound: 'Звук' },
};

let currentLang = 'en';

// 번역 조회(없으면 영어 폴백, 그래도 없으면 키 그대로)
function t(key) {
  return (STRINGS[currentLang] && STRINGS[currentLang][key]) || STRINGS.en[key] || key;
}

// 저장된 선택 > 브라우저 언어 > 영어
function detectLang() {
  const saved = loadJSON('twin-catch-lang', null);
  if (saved && STRINGS[saved]) return saved;
  const nav = (navigator.language || 'en').toLowerCase().split('-')[0];
  return STRINGS[nav] ? nav : 'en';
}

// -----------------------------------------------------------------------------
// DOM 오버레이 + 광고 진행 헬퍼
//   "Tap to continue" 를 Phaser 가 아니라 DOM 으로 만드는 이유:
//   광고 중에는 씬이 scene.pause() 상태라 Phaser 입력이 죽는다. Phaser 로 만들면
//   광고 후 영영 빠져나오지 못하는 잠금 사고가 난다. DOM 은 씬 상태와 무관하게 동작한다.
// -----------------------------------------------------------------------------
const $el = (id) => document.getElementById(id);

function setVeil(id, on) {
  const e = $el(id);
  if (e) e.classList.toggle('show', !!on);
}

let _adWasShown = false; // 이번 호출에서 SDK_GAME_PAUSE 를 실제로 받았는가
let _inPlayAd = false; // playAd() 가 흐름을 쥐고 있는가
let _continueResolve = null;

// 광고 종료 후 '사용자 입력이 있어야' 풀리는 일시정지 화면 (GD Guidelines 필수)
//
// ⚠️ 이미 대기 중인 Promise 가 있으면 반드시 먼저 풀어준다.
//    GD SDK 는 광고 완료/취소/에러 등 여러 경로에서 SDK_GAME_START 를 중복 발화할 수 있다.
//    그때 resolver 를 그냥 덮어쓰면 앞선 await 가 영영 끝나지 않아 busy/_prerolling 이 true 로
//    굳고 게임이 영구 잠긴다(새로고침 외 복구 불가).
function waitForContinue() {
  if (_continueResolve) {
    const prev = _continueResolve;
    _continueResolve = null;
    prev();
  }
  setVeil('continue-veil', true);
  return new Promise((resolve) => {
    _continueResolve = resolve;
  });
}

// 어떤 경로로도 60초 넘게 매달려 있지 않게 하는 최종 안전망
function withTimeout(promise, ms, label) {
  let tid;
  return Promise.race([
    promise,
    new Promise((r) => {
      tid = setTimeout(() => {
        console.warn('[TwinCatch] ' + label + ' 타임아웃 — 강제로 진행합니다.');
        r(false);
      }, ms);
    }),
  ]).finally(() => clearTimeout(tid));
}

(function bindContinueVeil() {
  const el = $el('continue-veil');
  if (!el) return;
  const go = (ev) => {
    if (!el.classList.contains('show')) return;
    ev.preventDefault();
    setVeil('continue-veil', false);
    const r = _continueResolve;
    _continueResolve = null;
    if (r) r();
  };
  el.addEventListener('pointerup', go);
  el.addEventListener('touchend', go, { passive: false });
  // 키보드 전용 플레이어 대응. div 는 포커스를 못 받으므로 반드시 document 레벨에서 듣는다
  // (el 에만 걸면 절대 발화하지 않아 광고 후 영구 정지가 된다). GD: keyboard-friendly.
  document.addEventListener('keydown', (ev) => {
    if (ev.key === ' ' || ev.key === 'Enter' || ev.key === 'Escape') go(ev);
  });
})();

function _scene() {
  return game && game.scene ? game.scene.getScene('game') : null;
}

// 광고가 뜨기 직전: 게임 정지 + 완전 음소거 (GD 필수 — 광고 뒤로 게임 소리가 새면 안 됨)
let _stuckAdTimer = null;

function adPause() {
  _adWasShown = true;
  // 실제 광고가 화면을 덮는다는 전제로 로딩 화면을 내린다.
  setVeil('ad-veil', false);
  SFX.setAdMuted(true);
  MUSIC.setAdMuted(true);
  // Phaser 사운드는 현재 하나도 쓰지 않지만, 나중에 오디오 파일을 붙였을 때
  // 광고 뒤로 소리가 새는 것은 GD 필수 위반이라 방어적으로 같이 끈다.
  if (game && game.sound) game.sound.mute = true;
  const sc = _scene();
  if (sc && sc.scene.isActive()) sc.scene.pause();
  // 광고가 실제로는 안 뜨고 SDK 가 조용히 멈춘 경우 — 사용자가 정지 화면만 응시하지 않도록
  // 8초 뒤 로딩 화면을 다시 띄운다.
  clearTimeout(_stuckAdTimer);
  _stuckAdTimer = setTimeout(() => {
    if (_adWasShown && !_continueResolve) setVeil('ad-veil', true);
  }, 8000);
}

// 사용자가 "Tap to continue" 를 누른 뒤에만 호출된다
function adResume() {
  clearTimeout(_stuckAdTimer);
  setVeil('ad-veil', false);
  SFX.setAdMuted(false);
  MUSIC.setAdMuted(false);
  if (game && game.sound) game.sound.mute = false;
  const sc = _scene();
  if (sc && sc.scene.isPaused()) sc.scene.resume();
}

// 광고 1건의 전 과정. 항상 resolve 하고, 어떤 실패에서도 게임을 잠그지 않는다.
async function playAd(kind) {
  setVeil('ad-veil', true);
  _adWasShown = false;
  _inPlayAd = true; // ← 대기 화면까지 끝난 뒤에 내린다. finally 에서 내리면 그 틈에 도착한
  //                    중복 SDK 이벤트가 onResume 안전장치를 타고 두 번째 대기 화면을 걸어
  //                    첫 번째 resolver 를 고아로 만든다(영구 잠김).
  let result = false;
  try {
    result = kind === 'rewarded' ? await GDAds.showRewarded() : await GDAds.showInterstitial();
  } catch (e) {
    result = false;
  } finally {
    setVeil('ad-veil', false);
  }
  try {
    if (_adWasShown) await waitForContinue(); // 광고가 실제로 떴을 때만 대기 화면
  } finally {
    _adWasShown = false;
    _inPlayAd = false;
    setVeil('continue-veil', false);
    _continueResolve = null;
    adResume();
  }
  return result;
}

class GameScene extends Phaser.Scene {
  constructor() {
    super('game');
  }

  // 아트 에셋 로드(있으면 사용, 없으면 절차적 폴백). 누락 파일은 무시.
  preload() {
    this.load.on('loaderror', () => {});
    const P = 'assets/sprites/';
    this.load.image('bg', P + 'bg.jpg');
    this.load.image('char-left', P + 'char-left.png');
    this.load.image('char-right', P + 'char-right.png');
    this.load.image('catcher-left', P + 'catcher-left.png');
    this.load.image('catcher-right', P + 'catcher-right.png');
    this.load.image('title-mascot', P + 'title-mascot.png');
    // BGM 은 Web Audio 로 실시간 합성한다(MUSIC 참조). 오디오 파일을 로드하지 않는다.
    // (예전엔 없는 assets/sounds/bgm.mp3 를 로드해 콘솔 404 가 2건씩 찍혔다.)
  }

  create() {
    currentLang = detectLang(); // 브라우저 언어/저장된 선택 감지
    this.gameState = 'ready'; // 'ready' | 'playing' | 'loading' | 'gameover'
    this.score = 0;
    this.level = 1;
    this.dprog = 0; // 난이도 진행도(캐치 +1, 미스 ×MISS_FACTOR)
    this.fallI = 0; // 낙하속도 강도(0~1)
    this.spawnI = 0; // 생성속도 강도(0~1)
    this.lives = CONFIG.LIVES;
    this.combo = 0;
    this.usedRevive = false;
    this.busy = false;
    this._startGateUntil = 0; // 메뉴 복귀/광고 직후, 남은 탭으로 게임이 바로 시작되는 것 방지
    this.orbs = [];
    this.spawnAccum = 0;
    this.aimX = CENTER;
    this._dragPX = CENTER; // 터치 상대 드래그용 앵커

    // 패들 이동 범위 (각 반쪽 안)
    this.leftMin = CONFIG.CATCHER_W / 2 + 8;
    this.leftMax = CENTER - CONFIG.CATCHER_W / 2 - 8;
    this.rightMin = CENTER + CONFIG.CATCHER_W / 2 + 8;
    this.rightMax = W - CONFIG.CATCHER_W / 2 - 8;

    // 캐치 판정 밴드(패들 주변 y 구간)
    this.catchTop = CONFIG.CATCHER_Y - 36;
    this.catchBottom = CONFIG.CATCHER_Y + 20;

    this.high = getHighScore(CONFIG.GAME_KEY);

    this._makeTextures();
    this._buildBackground();
    this._buildParticles();
    this._buildCatchers();
    this._buildHUD();
    this._buildTitle();
    this._buildGameOver();
    this._buildPause();
    this._buildSoundToggles();
    // 사운드: 저장된 음악/효과음 토글 상태를 각각 반영 (두 토글은 독립)
    SFX.setUserMuted(isSfxMuted());
    MUSIC.setMute(isMusicMuted());

    // 입력: 포인터(터치/마우스) + 키보드
    this.input.on('pointerdown', (p) => this.onPointerDown(p));
    this.input.on('pointermove', (p) => this.onPointerMove(p));
    // GD 위키: "This showAd() call should be behind a touchUp/mouseUp event in order to work
    // correctly on mobile and adhere by the ad rules." → 게임 시작(=프리롤)은 pointerup 에서.
    this.input.on('pointerup', (p) => this.onPointerUp(p));
    // 키보드로도 시작할 수 있어야 한다(GD: keyboard-friendly)
    this.input.keyboard.on('keydown-SPACE', () => this._tryStartFromKey());
    this.input.keyboard.on('keydown-ENTER', () => this._tryStartFromKey());
    this.input.keyboard.on('keydown-ESC', () => this._togglePauseFromKey());
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keyA = this.input.keyboard.addKey('A');
    this.keyD = this.input.keyboard.addKey('D');

    // 탭 이탈(다른 탭/창 전환) 시 자동 일시정지
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.gameState === 'playing') this.pauseGame();
    });

    this.applyAim();
    this.updateHUD();
    this._applyLang(); // DOM 오버레이(광고/재개/회전 안내) 문구도 현재 언어로 맞춘다

    // 자동화 QA 전용 진단 핸들. ?qa=1 없이는 전역을 만들지 않는다(제출 빌드에는 노출 0).
    if (QA_HOOKS) window.__scene = this;
  }

  // --- 텍스처(절차적 생성) ---------------------------------------------------

  _makeTextures() {
    // 둥근 막대(패들/버튼/패널)
    const roundRect = (key, w, h, r) => {
      if (this.textures.exists(key)) return;
      const g = this.make.graphics({ add: false });
      g.fillStyle(0xffffff, 1);
      g.fillRoundedRect(0, 0, w, h, r);
      g.generateTexture(key, w, h);
      g.destroy();
    };
    roundRect('paddle', CONFIG.CATCHER_W, CONFIG.CATCHER_H, CONFIG.CATCHER_H / 2);
    roundRect('btn', 400, 88, 44); // 버튼 텍스처(네이티브 크기=히트영역). 넉넉한 탭 타깃
    roundRect('panel', 460, 470, 34);

    // 부드러운 발광 원(글로우용)
    this._radial('glow', 128, [
      [0, 'rgba(255,255,255,1)'],
      [0.5, 'rgba(255,255,255,0.42)'],
      [1, 'rgba(255,255,255,0)'],
    ]);

    // 하트(목숨 아이콘): 흰색으로 생성 후 표시 때 틴트(원 2개 + 아래 삼각형)
    if (!this.textures.exists('heart')) {
      const hg = this.make.graphics({ add: false });
      hg.fillStyle(0xffffff, 1);
      hg.fillCircle(11, 12, 10);
      hg.fillCircle(29, 12, 10);
      hg.fillTriangle(2, 16, 38, 16, 20, 36);
      hg.generateTexture('heart', 40, 40);
      hg.destroy();
    }

    // 사운드 토글 아이콘 — 이모지 대신 직접 그린다.
    // 이모지는 플랫폼/폰트에 따라 네모(tofu)로 깨지거나 색이 뭉개진다. GD 는 전 세계 퍼블리셔에
    // 배포되므로 폰트에 의존하지 않는 도형이 안전하다.
    if (!this.textures.exists('ico-music')) {
      const g = this.make.graphics({ add: false });
      g.fillStyle(0xffffff, 1);
      g.fillEllipse(9, 25, 13, 10); // 음표 머리
      g.fillRect(14, 5, 3.5, 20); // 기둥
      g.fillRect(14, 5, 13, 3.5); // 깃발
      g.fillRect(23.5, 5, 3.5, 8);
      g.generateTexture('ico-music', 30, 32);
      g.destroy();
    }
    if (!this.textures.exists('ico-sound')) {
      const g = this.make.graphics({ add: false });
      g.fillStyle(0xffffff, 1);
      g.fillRect(2, 11, 7, 10); // 스피커 몸통
      g.fillTriangle(9, 16, 17, 4, 17, 28); // 콘
      // 음파 2개 (호 대신 가는 사각형 조합 — 어떤 렌더러에서도 동일하게 보인다)
      g.fillStyle(0xffffff, 0.95);
      g.fillRect(20, 12, 3, 8);
      g.fillRect(25, 8, 3, 16);
      g.generateTexture('ico-sound', 30, 32);
      g.destroy();
    }

    // 실드(방패 모양 다각형): 흰색 생성 후 표시 때 틴트
    if (!this.textures.exists('shield')) {
      const sg = this.make.graphics({ add: false });
      sg.fillStyle(0xffffff, 1);
      sg.fillPoints(
        [
          { x: 6, y: 7 },
          { x: 30, y: 7 },
          { x: 30, y: 21 },
          { x: 18, y: 34 },
          { x: 6, y: 21 },
        ],
        true
      );
      sg.generateTexture('shield', 36, 40);
      sg.destroy();
    }
  }

  _radial(key, size, stops) {
    if (this.textures.exists(key)) return;
    const tex = this.textures.createCanvas(key, size, size);
    const ctx = tex.getContext();
    const r = size / 2;
    const grd = ctx.createRadialGradient(r, r, 0, r, r, r);
    stops.forEach((s) => grd.addColorStop(s[0], s[1]));
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();
  }

  // --- 빌드 헬퍼 -------------------------------------------------------------

  _buildBackground() {
    // 배경: AI 아트가 있으면 사용, 없으면 절차적 그라데이션 + 보케로 폴백
    if (this.textures.exists('bg')) {
      this.add.image(CENTER, H / 2, 'bg').setDisplaySize(W, H).setDepth(0);
    } else {
      const bg = this.add.graphics().setDepth(0);
      bg.fillGradientStyle(CONFIG.BG_TOP, CONFIG.BG_TOP, CONFIG.BG_BOT, CONFIG.BG_BOT, 1);
      bg.fillRect(0, 0, W, H);
      this.add.rectangle(W * 0.25, H / 2, W / 2, H, CONFIG.CATCHER_L, 0.06).setDepth(0);
      this.add.rectangle(W * 0.75, H / 2, W / 2, H, CONFIG.CATCHER_R, 0.06).setDepth(0);
      const bokeTints = [0xffffff, CONFIG.CATCHER_L, CONFIG.CATCHER_R];
      for (let i = 0; i < 10; i++) {
        const bx = randInt(20, W - 20);
        const by = randInt(40, H - 40);
        const sz = randInt(50, 130);
        const b = this.add
          .image(bx, by, 'glow')
          .setTint(bokeTints[i % 3])
          .setBlendMode(ADD)
          .setAlpha(0.05)
          .setDepth(0);
        b.setDisplaySize(sz, sz);
        this.tweens.add({
          targets: b,
          y: by - randInt(24, 60),
          alpha: 0.11,
          duration: randInt(2200, 4200),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.InOut',
        });
      }
    }

    // 거울 축(발광 라인 + 가는 중심선)
    const axis = this.add
      .image(CENTER, H / 2, 'glow')
      .setBlendMode(ADD)
      .setTint(CONFIG.AXIS)
      .setAlpha(0.35)
      .setDepth(1);
    axis.setDisplaySize(70, H);
    this.tweens.add({
      targets: axis,
      alpha: 0.14,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    this.add.rectangle(CENTER, H / 2, 2, H, 0xffffff, 0.12).setDepth(1);
  }

  _buildParticles() {
    const cfg = {
      speed: { min: 90, max: 300 },
      scale: { start: 0.5, end: 0 },
      lifespan: 440,
      emitting: false,
      blendMode: 'ADD',
    };
    this.emitterL = this.add
      .particles(0, 0, 'glow', Object.assign({ tint: CONFIG.ORB_L }, cfg))
      .setDepth(12);
    this.emitterR = this.add
      .particles(0, 0, 'glow', Object.assign({ tint: CONFIG.ORB_R }, cfg))
      .setDepth(12);
  }

  _makeCatcher(x, color, key) {
    const glow = this.add.image(0, 0, 'glow').setTint(color).setBlendMode(ADD).setAlpha(0.5);
    glow.setDisplaySize(CONFIG.CATCHER_W * 1.5, CONFIG.CATCHER_H * 3.4);
    let bar;
    if (key && this.textures.exists(key)) {
      // 아트 패들(420x280 비율). 폭을 캐처폭에 맞춰 표시
      const w = CONFIG.CATCHER_W * 1.3;
      bar = this.add.image(0, 0, key).setDisplaySize(w, (w * 280) / 420);
    } else {
      bar = this.add.image(0, 0, 'paddle').setTint(color);
    }
    // 실드 활성 시 캐처를 감싸는 보호막(거품). 평소엔 숨김, 활성 시 은은히 펄스.
    const bubble = this.add
      .ellipse(0, -2, CONFIG.CATCHER_W * 1.35, CONFIG.CATCHER_H * 3.4, 0x9cc8ff, 0.12)
      .setStrokeStyle(3, 0xdff0ff, 0.9)
      .setVisible(false);
    this.tweens.add({
      targets: bubble,
      scale: { from: 0.94, to: 1.06 },
      alpha: { from: 0.8, to: 1 },
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    const c = this.add.container(x, CONFIG.CATCHER_Y, [glow, bar, bubble]).setDepth(4);
    c.bar = bar;
    c.bubble = bubble;
    return c;
  }

  _buildCatchers() {
    this.leftCatcher = this._makeCatcher(this.leftMin, CONFIG.CATCHER_L, 'catcher-left');
    this.rightCatcher = this._makeCatcher(this.rightMax, CONFIG.CATCHER_R, 'catcher-right');
  }

  _buildHUD() {
    // 점수(중앙 상단, 큼) — 아트 배경 위에서도 잘 보이게 외곽선 + 그림자
    this.scoreText = this.add
      .text(CENTER, 16, '0', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '66px',
        color: CONFIG.TEXT,
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0)
      .setDepth(20);
    this.scoreText.setStroke('#241d44', 8);
    this.scoreText.setShadow(0, 3, 'rgba(0,0,0,0.5)', 6, false, true);

    // 콤보(점수 아래)
    this.comboText = this.add
      .text(CENTER, 96, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '26px',
        color: CONFIG.GOLD,
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0)
      .setDepth(20);
    this.comboText.setStroke('#241d44', 5);

    // 라이프(좌상단): 어두운 알약 배경 + 또렷한 하트(흰 외곽 + 빨강)
    this.add.graphics().setDepth(19).fillStyle(0x161229, 0.42).fillRoundedRect(14, 20, 128, 44, 22);
    this.lifeIcons = [];
    for (let i = 0; i < CONFIG.LIVES; i++) {
      const x = 42 + i * 36;
      const rim = this.add.image(0, 0, 'heart').setTint(0xffffff).setDisplaySize(32, 29).setAlpha(0.9);
      const fill = this.add.image(0, 0, 'heart').setTint(0xff4d6d).setDisplaySize(25, 23);
      const ic = this.add.container(x, 43, [rim, fill]).setDepth(20);
      this.lifeIcons.push(ic);
    }

    // BEST(우상단): 어두운 알약 배지 + 금색 ★ 점수
    this.add.graphics().setDepth(19).fillStyle(0x161229, 0.42).fillRoundedRect(W - 150, 20, 136, 44, 22);
    this.bestText = this.add
      .text(W - 26, 42, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '25px',
        color: CONFIG.GOLD,
        fontStyle: 'bold',
      })
      .setOrigin(1, 0.5)
      .setDepth(20);

    // 실드 표시(활성 시만): 우측 열, 일시정지 버튼 아래.
    // ⚠️ 예전 위치(168, 43)는 점수 텍스트가 중앙정렬 확장형이라 4자리부터 겹쳤다
    //    (1234 에서 16px, 12345 에서 39px 겹침). 점수는 중앙, 실드는 우측으로 분리한다.
    this.shieldIcon = this.add
      .container(W - 34, 156, [
        this.add.image(0, 0, 'glow').setTint(CONFIG.SHIELD_ORB).setBlendMode(ADD).setAlpha(0.7).setDisplaySize(44, 44),
        this.add.image(0, 0, 'shield').setTint(0xdff0ff).setDisplaySize(26, 29),
      ])
      .setDepth(20)
      .setVisible(false);
  }

  _buildTitle() {
    this.titleText = this.add
      .text(CENTER, H * 0.39, 'TWIN CATCH', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '62px',
        color: CONFIG.TEXT,
        fontStyle: 'bold',
        letterSpacing: 4,
      })
      .setOrigin(0.5)
      .setDepth(25);
    // Play 버튼 — 항상 보이는 명시적 버튼. GD 권장: 프리롤은 로딩/스플래시 화면의
    // Start/Play/Continue 버튼에 건다. 화면 아무 곳이나 탭해도 시작되는 기존 동작은 유지.
    this.playBtn = this._makeButton(CENTER, H * 0.62, CONFIG.CATCHER_L, t('play'), '#06212b', () =>
      this._startFromReady()
    );
    this.startText = this.add
      .text(CENTER, H * 0.695, t('tapToStart'), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '24px',
        color: CONFIG.SUB,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(25);
    this.startText.setStroke('#241d44', 4);
    this.tweens.add({
      targets: this.startText,
      alpha: 0.3,
      scale: 1.06,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    this.titleGroup = [this.titleText, this.startText];

    // 타이틀 마스코트(있으면) — 제목 위에
    if (this.textures.exists('title-mascot')) {
      this.titleMascot = this.add.image(CENTER, H * 0.27, 'title-mascot').setDepth(25);
      this.titleMascot.setDisplaySize(280, (280 * 374) / 560); // 비율 유지(약 280x187)
      this.titleGroup.push(this.titleMascot);
    }

    // 미러 조작 데모(온보딩): 손가락이 움직이면 두 점이 거울처럼 반대로
    const demoY = H * 0.8;
    this.hintText = this.add
      .text(CENTER, demoY - 72, t('hint'), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '22px',
        color: CONFIG.SUB,
        align: 'center',
        // 독일어/러시아어 문구가 540px 캔버스를 넘어 좌우로 잘렸다(GD: "avoid any cuts")
        wordWrap: { width: 470 },
      })
      .setOrigin(0.5)
      .setDepth(25);
    this.hintText.setStroke('#241d44', 4);
    const track = this.add.rectangle(CENTER, demoY, 280, 4, 0xffffff, 0.16).setDepth(25);
    const divider = this.add.rectangle(CENTER, demoY, 4, 26, CONFIG.AXIS, 0.55).setDepth(25);
    const leftDot = this.add.circle(0, demoY, 13, CONFIG.CATCHER_L).setStrokeStyle(2, 0xffffff, 0.8).setDepth(25);
    const rightDot = this.add.circle(0, demoY, 13, CONFIG.CATCHER_R).setStrokeStyle(2, 0xffffff, 0.8).setDepth(25);
    const demoState = { v: 0 };
    this.tweens.add({
      targets: demoState,
      v: 1,
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
      onUpdate: () => {
        const lx = mapRange(demoState.v, 0, 1, CENTER - 120, CENTER - 26);
        leftDot.x = lx;
        rightDot.x = 2 * CENTER - lx; // 거울
      },
    });
    this.titleGroup.push(this.hintText, track, divider, leftDot, rightDot);

    // 언어 토글(타이틀 하단): 탭하면 다음 언어로 순환
    this.langBtn = this.add
      .text(CENTER, H * 0.92, '🌐 ' + LANG_NAMES[currentLang], {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '23px',
        color: CONFIG.TEXT,
        fontStyle: 'bold',
        backgroundColor: 'rgba(22,18,41,0.85)',
        padding: { x: 16, y: 8 },
      })
      .setOrigin(0.5)
      .setDepth(25)
      .setInteractive({ useHandCursor: true });
    this.langBtn.on('pointerdown', () => this.cycleLang());
    this.titleGroup.push(this.langBtn);
  }

  // 버튼 = 인터랙티브 배경 이미지 + 라벨.
  // 컨테이너+수동 히트영역 대신, 이미지의 기본 히트영역(텍스처 프레임 전체)을 쓴다.
  // -> Scale.FIT에서도 좌표 매핑이 안정적이라 클릭 판정이 정확하다.
  _makeButton(x, y, tint, label, labelColor, onClick) {
    const bg = this.add.image(x, y, 'btn').setTint(tint).setDepth(32);
    const txt = this.add
      .text(x, y, label, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '27px',
        color: labelColor,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(33);
    bg.label = txt;
    bg.baseTint = tint;
    const hoverTint = lighten(tint, 45);
    bg.setInteractive({ useHandCursor: true }); // 히트영역 = 텍스처 프레임 전체(400x88)

    // 호버: 살짝 확대 + 밝아짐 (이미지 입력이라 스케일을 키워도 히트영역이 같이 커질 뿐 안전)
    // killTweensOf로 이전 스케일 트윈을 정리해 누적/충돌 방지.
    bg.on('pointerover', () => {
      bg.setTint(hoverTint);
      this.tweens.killTweensOf([bg, txt]);
      this.tweens.add({ targets: [bg, txt], scale: 1.06, duration: 120, ease: 'Quad.Out' });
    });
    bg.on('pointerout', () => {
      bg.setTint(bg.baseTint);
      this.tweens.killTweensOf([bg, txt]);
      this.tweens.add({ targets: [bg, txt], scale: 1, duration: 120, ease: 'Quad.Out' });
    });
    // 누름 피드백은 pointerdown, 실제 동작은 pointerup.
    // GD 위키: 광고 호출은 touchUp/mouseUp 뒤에 있어야 모바일에서 정상 동작하고 광고 규정에 맞는다.
    bg.on('pointerdown', () => {
      this.tweens.killTweensOf([bg, txt]);
      this.tweens.add({ targets: [bg, txt], scale: 0.95, duration: 70, yoyo: true, ease: 'Quad.Out' });
    });
    bg.on('pointerup', () => {
      SFX.button();
      onClick();
    });
    return bg;
  }

  _buildGameOver() {
    this.overlay = this.add.rectangle(CENTER, H / 2, W, H, 0x05060f, 0.72).setDepth(30);
    this.panel = this.add.image(CENTER, H * 0.46, 'panel').setTint(CONFIG.PANEL).setAlpha(0.98).setDepth(31);
    this.goTitle = this.add
      .text(CENTER, H * 0.31, t('gameOver'), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '46px',
        color: CONFIG.TEXT,
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 430 }, // 패널(460px) 안에 확실히 들어오게 — 프랑스어 등 긴 로케일
      })
      .setOrigin(0.5)
      .setDepth(32);
    this.goScore = this.add
      .text(CENTER, H * 0.4, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '34px',
        color: CONFIG.TEXT,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(32);
    this.goBest = this.add
      .text(CENTER, H * 0.45, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '24px',
        color: CONFIG.SUB,
      })
      .setOrigin(0.5)
      .setDepth(32);

    // 신기록 배지(신기록일 때만 표시)
    this.goNewBest = this.add
      .text(CENTER, H * 0.355, t('newBest'), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '30px',
        color: CONFIG.GOLD,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(33)
      .setVisible(false);
    this.goNewBest.setStroke('#241d44', 6);

    this.reviveBtn = this._makeButton(
      CENTER,
      H * 0.53,
      CONFIG.CATCHER_L,
      t('watchAd') + '   +1 ❤',
      '#06212b',
      () => this.onRevive()
    );
    this.retryBtn = this._makeButton(
      CENTER,
      H * 0.64,
      0x2e2f4d,
      t('retry'),
      CONFIG.TEXT,
      () => this.onRetry()
    );

    this.goItems = [this.overlay, this.panel, this.goTitle, this.goScore, this.goBest];
    this.hideGameOver();
  }

  // --- 입력 ------------------------------------------------------------------

  // 타이틀 화면에서 '화면 아무 곳이나' 탭해 시작. 실제 트리거는 pointerup(위 GD 규칙).
  onPointerUp(pointer) {
    if (this.gameState !== 'ready') return;
    if (performance.now() < this._startGateUntil) return; // 메뉴 복귀 직후의 잔여 탭 무시
    // 자체 히트영역이 있는 UI 위의 탭은 그 버튼이 처리한다
    const overUI = [this.langBtn, this.playBtn, this.musicBtnZone, this.sfxBtnZone].some(
      (o) => o && o.visible && Phaser.Geom.Rectangle.Contains(o.getBounds(), pointer.x, pointer.y)
    );
    if (overUI) return;
    this._startFromReady();
  }

  // 키보드만으로 전체 흐름(시작 → 플레이 → 일시정지 → 게임오버 → 재시작)이 되어야 한다.
  // GD Guidelines 3: "keyboard and/or mouse-friendly"
  _tryStartFromKey() {
    if (performance.now() < this._startGateUntil) return;
    if (this.gameState === 'ready') return this._startFromReady();
    if (this.gameState === 'gameover' && !this.busy) return this.onRetry(); // RETRY
    if (this.gameState === 'paused') return this.resumeGame();
  }

  // ESC = 일시정지 / 일시정지 해제
  _togglePauseFromKey() {
    if (this.gameState === 'playing') this.pauseGame();
    else if (this.gameState === 'paused') this.resumeGame();
  }

  onPointerDown(pointer) {
    if (this.gameState === 'playing') {
      // 터치: 누른 지점을 앵커로만 잡고 위치는 안 바꿈 → 손 떼고 다시 눌러도 순간이동 X(상대 드래그)
      // 마우스: 기존처럼 절대 위치 추종
      if (pointer.wasTouch) this._dragPX = pointer.x;
      else this.aimX = clamp(pointer.x, CONFIG.PAD, W - CONFIG.PAD);
    }
    // gameover/loading/paused 상태의 탭은 버튼 객체가 처리
  }

  onPointerMove(pointer) {
    if (this.gameState !== 'playing') return;
    if (pointer.wasTouch) {
      // 상대 드래그: 손가락 이동량(델타)만큼만 이동. 매 프레임 앵커 갱신 → 데드존 없음.
      if (!pointer.isDown) return;
      const dx = pointer.x - this._dragPX;
      this.aimX = clamp(this.aimX + dx, CONFIG.PAD, W - CONFIG.PAD);
      this._dragPX = pointer.x;
    } else {
      this.aimX = clamp(pointer.x, CONFIG.PAD, W - CONFIG.PAD);
    }
  }

  // 조준값 -> 두 패들 위치(거울 반전)
  applyAim() {
    const t = (this.aimX - CONFIG.PAD) / (W - 2 * CONFIG.PAD); // 0..1
    this.leftCatcher.x = mapRange(t, 0, 1, this.leftMin, this.leftMax);
    // 오른쪽은 반대로: t=0 -> 바깥(rightMax), t=1 -> 중앙(rightMin)
    this.rightCatcher.x = mapRange(t, 0, 1, this.rightMax, this.rightMin);
  }

  // --- 게임 흐름 -------------------------------------------------------------

  // 타이틀 화면 표시/숨김. Play 버튼은 숨길 때 입력까지 꺼야 한다(투명 버튼 헛클릭 방지).
  _showTitle(on) {
    this.titleGroup.forEach((o) => o.setVisible(on));
    if (this.playBtn) this._setBtn(this.playBtn, on);
  }

  // ★ 프리롤 (GD 거절 사유 ③)
  //   - Play 버튼 / 화면 탭의 pointerup 에서 호출된다.
  //   - SDK 가 아직 준비 중이면 최대 SDK_READY_TIMEOUT 만큼 기다린다. 예전엔 준비 전이면
  //     광고 호출 자체를 건너뛰어서 심사자가 프리롤을 한 번도 못 봤다(= 거절 사유).
  //   - 이 showAd() 가 세션의 첫 인터스티셜이므로 SDK 가 자동으로 preroll 로 집계한다.
  //   - 광고가 없거나 실패해도 게임은 반드시 시작된다.
  async _startFromReady() {
    if (this._prerolling) return;
    this._prerolling = true;
    setVeil('ad-veil', true);
    try {
      await GDAds.waitReady(); // 준비될 때까지 기다리되, '결과'로 광고를 막지는 않는다.
      // ⚠️ waitReady() 의 false 로 게이트하면, SDK_READY 가 타임아웃보다 늦게 온 세션에서는
      //    그 세션 내내 프리롤이 0회가 된다(= 이번 거절 사유 ③ 과 똑같은 상태).
      //    실제로 부를 수 있는지는 gdsdk 실물 존재로 판단한다.
      if (window.gdsdk && typeof window.gdsdk.showAd === 'function') {
        await withTimeout(playAd('interstitial'), 60000, '프리롤');
      }
    } catch (e) {
      // 광고 실패는 치명적이지 않다
    } finally {
      setVeil('ad-veil', false);
      this._prerolling = false;
    }
    this._startGateUntil = performance.now() + 350; // 광고 닫는 탭이 그대로 조작으로 새지 않게
    this.startGame();
  }

  startGame() {
    SFX.start();
    this.clearOrbs();
    this.gameState = 'playing';
    GDAds.gameplayStart(); // 플랫폼 라이프사이클(CrazyGames). GD 빌드에선 no-op.
    this.score = 0;
    this.level = 1;
    this.dprog = 0;
    this.fallI = 0;
    this.spawnI = 0;
    this.lives = CONFIG.LIVES;
    this.combo = 0;
    this._prevMult = 1;
    this.shield = false;
    this.usedRevive = false;
    this.spawnAccum = 0;
    this.prevBest = this.high; // 이번 판 시작 시점의 최고 기록(신기록 판정용)
    this._beatBest = false;
    this._showTitle(false);
    this.hideGameOver();
    this._showPauseBtn(true);
    this.updateHUD();
  }

  // 난이도는 점수가 아니라 진행도(dprog)에서 나온다. 낙하속도/생성속도가 계단을 번갈아 오름.
  fallSpeed() {
    return CONFIG.MIN_FALL_SPEED + this.fallI * (CONFIG.MAX_FALL_SPEED - CONFIG.MIN_FALL_SPEED);
  }

  spawnDelay() {
    return CONFIG.MAX_SPAWN_DELAY - this.spawnI * (CONFIG.MAX_SPAWN_DELAY - CONFIG.MIN_SPAWN_DELAY);
  }

  // 캐릭터 오브: AI 아트가 있으면 스프라이트, 없으면 절차적 캐릭터로 폴백.
  // 어느 쪽이든 컨테이너 반환(스폰 시 스케일 팝 트윈을 컨테이너에 적용).
  _makeOrb(x, side) {
    const R = CONFIG.ORB_RADIUS;
    const glowColor = side === 'L' ? CONFIG.ORB_L : CONFIG.ORB_R;
    const key = side === 'L' ? 'char-left' : 'char-right';

    if (this.textures.exists(key)) {
      const glowS = this.add.image(0, 0, 'glow').setTint(glowColor).setBlendMode(ADD).setAlpha(0.4);
      glowS.setDisplaySize(R * 3.2, R * 3.2);
      const ch = this.add.image(0, 0, key).setDisplaySize(R * 2.6, R * 2.6);
      return this.add.container(x, -40, [glowS, ch]).setDepth(5);
    }

    // 폴백: 절차적 캐릭터(또렷한 몸통=판정영역 + 눈)
    const bodyColor = side === 'L' ? CONFIG.CATCHER_L : CONFIG.CATCHER_R;
    const glow = this.add.image(0, 0, 'glow').setTint(glowColor).setBlendMode(ADD).setAlpha(0.5);
    glow.setDisplaySize(R * 3.6, R * 3.6);
    // 몸통: 선명한 원 + 흰 테두리 -> 경계(=판정 영역)가 또렷
    const body = this.add.circle(0, 0, R, bodyColor).setStrokeStyle(3, 0xffffff, 0.9);
    const hi = this.add.circle(-R * 0.34, -R * 0.36, R * 0.26, 0xffffff, 0.5);
    // 눈(흰자 + 눈동자) -> 캐릭터 느낌
    const ex = R * 0.36;
    const ey = -R * 0.04;
    const er = R * 0.26;
    const eL = this.add.circle(-ex, ey, er, CONFIG.EYE);
    const eR = this.add.circle(ex, ey, er, CONFIG.EYE);
    const pL = this.add.circle(-ex, ey + 2, R * 0.12, CONFIG.PUPIL);
    const pR = this.add.circle(ex, ey + 2, R * 0.12, CONFIG.PUPIL);
    return this.add.container(x, -40, [glow, body, hi, eL, eR, pL, pR]).setDepth(5);
  }

  // side 미지정 시 랜덤. forceX로 위치 강제(대칭 더블). type: 'normal'|'gold'|'shield'|'life'
  spawnOrb(side, forceX, type) {
    type = type || 'normal';
    side = side || (Math.random() < 0.5 ? 'L' : 'R');
    const R = CONFIG.ORB_RADIUS;
    const x =
      typeof forceX === 'number'
        ? forceX
        : side === 'L'
        ? randInt(R + 14, CENTER - R - 14)
        : randInt(CENTER + R + 14, W - R - 14);

    const go = type === 'normal' ? this._makeOrb(x, side) : this._makeSpecialOrb(x, type);
    go.setScale(0.25);
    this.tweens.add({ targets: go, scale: 1, duration: 180, ease: 'Back.Out' });
    this.orbs.push({ go, x, y: -40, side, type, speed: this.fallSpeed(), resolved: false });
  }

  // 특수 오브 종류 가중 랜덤: 황금 55% / 실드 32% / 추가목숨 13%(희귀)
  _pickSpecial() {
    const r = Math.random();
    if (r < 0.55) return 'gold';
    if (r < 0.87) return 'shield';
    return 'life';
  }

  // 특수 오브(파워업): 황금=보너스 / 실드=미스 1회 방어 / 추가목숨=목숨+1.
  // 모두 단일 스폰이라 항상 캐치 가능.
  _makeSpecialOrb(x, type) {
    const R = CONFIG.ORB_RADIUS;
    // 추가목숨(life): 원으로 감싸지 않고 또렷한 하트(흰 외곽 + 빨강)로 — '하트'임이 명확히 보이게.
    if (type === 'life') {
      const glow = this.add.image(0, 0, 'glow').setTint(CONFIG.LIFE_ORB).setBlendMode(ADD).setAlpha(0.65);
      glow.setDisplaySize(R * 3.8, R * 3.8);
      const rim = this.add.image(0, 0, 'heart').setTint(0xffffff).setDisplaySize(R * 2.35, R * 2.15);
      const fill = this.add.image(0, 0, 'heart').setTint(0xff4d6d).setDisplaySize(R * 1.78, R * 1.62);
      this.tweens.add({ targets: glow, alpha: 0.32, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      return this.add.container(x, -40, [glow, rim, fill]).setDepth(5);
    }
    let color, icon;
    if (type === 'gold') {
      color = CONFIG.GOLD_ORB;
      icon = this.add.star(0, 0, 5, R * 0.42, R * 0.92, 0xffffff);
    } else {
      // shield
      color = CONFIG.SHIELD_ORB;
      icon = this.add.image(0, 0, 'shield').setTint(0xffffff).setDisplaySize(R * 1.5, R * 1.65);
    }
    const glow = this.add.image(0, 0, 'glow').setTint(color).setBlendMode(ADD).setAlpha(0.6);
    glow.setDisplaySize(R * 3.8, R * 3.8);
    const body = this.add.circle(0, 0, R, color).setStrokeStyle(3, 0xffffff, 0.95);
    // 주의 끌기: 글로우 알파 펄스(컨테이너 스케일 트윈과 충돌 안 함)
    this.tweens.add({ targets: glow, alpha: 0.3, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    return this.add.container(x, -40, [glow, body, icon]).setDepth(5);
  }

  comboMult() {
    return Math.min(CONFIG.MAX_MULT, 1 + Math.floor(this.combo / CONFIG.COMBO_STEP));
  }

  // 현재 점수에 해당하는 레벨(1부터). 임계점수 = LEVEL_BASE*L*(L+1)로 간격이 점점 커짐.
  levelForScore(s) {
    return 1 + Math.floor((-1 + Math.sqrt(1 + (4 * s) / CONFIG.LEVEL_BASE)) / 2);
  }

  // 더블(미러 동시) 스폰 확률 — 난이도(낙하/생성 강도의 평균)에 비례.
  doubleChance() {
    const avg = (this.fallI + this.spawnI) / 2;
    return CONFIG.MIN_DOUBLE_CHANCE + avg * (CONFIG.MAX_DOUBLE_CHANCE - CONFIG.MIN_DOUBLE_CHANCE);
  }

  // 진행도(dprog) → 낙하속도/생성속도 목표(0~1). 계단을 번갈아 배정해 두 축이 교대로 오름.
  // 홀수 계단(1,3,5..)=낙하속도, 짝수 계단(2,4,6..)=생성속도.
  diffTargets() {
    const p = clamp(this.dprog / CONFIG.DIFF_FULL, 0, 1);
    const n = Math.floor(p * CONFIG.DIFF_STEPS); // 완료된 계단 수
    const half = CONFIG.DIFF_STEPS / 2;
    return {
      fall: clamp(Math.ceil(n / 2) / half, 0, 1),
      spawn: clamp(Math.floor(n / 2) / half, 0, 1),
    };
  }

  // 레벨업 연출: 플래시 + 사운드 + 배너
  _levelUp() {
    this.cameras.main.flash(200, 150, 120, 255);
    SFX.levelUp();
    this._showLevelBanner(this.level);
  }

  _showLevelBanner(n) {
    const lv = this.add
      .text(CENTER, H * 0.34, 'LV. ' + n, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '64px',
        color: CONFIG.GOLD,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(26);
    lv.setStroke('#241d44', 8);
    const up = this.add
      .text(CENTER, H * 0.34 + 52, t('speedUp'), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '30px',
        color: CONFIG.TEXT,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(26);
    up.setStroke('#241d44', 6);
    const grp = [lv, up];
    grp.forEach((o) => o.setScale(0.5).setAlpha(0));
    this.tweens.add({ targets: grp, scale: 1, alpha: 1, duration: 240, ease: 'Back.Out' });
    this.tweens.add({
      targets: grp,
      alpha: 0,
      y: '-=34',
      delay: 720,
      duration: 360,
      ease: 'Quad.In',
      onComplete: () => grp.forEach((o) => o.destroy()),
    });
  }

  update(time, delta) {
    if (this.gameState !== 'playing') return;
    const dt = delta / 1000;

    // 레벨업 체크(점수 마일스톤)
    const lv = this.levelForScore(this.score);
    if (lv > this.level) {
      this.level = lv;
      this._levelUp();
    }

    // 난이도: 진행도(dprog) 목표로 부드럽게 수렴 — 낙하속도/생성속도가 계단을 번갈아 오름
    const dtg = this.diffTargets();
    const k = 1 - Math.exp(-dt / CONFIG.DIFF_TAU);
    this.fallI += (dtg.fall - this.fallI) * k;
    this.spawnI += (dtg.spawn - this.spawnI) * k;

    // 키보드 조작
    if (this.cursors.left.isDown || this.keyA.isDown) this.aimX -= CONFIG.KEY_SPEED * dt;
    if (this.cursors.right.isDown || this.keyD.isDown) this.aimX += CONFIG.KEY_SPEED * dt;
    this.aimX = clamp(this.aimX, CONFIG.PAD, W - CONFIG.PAD);
    this.applyAim();

    // 스폰
    this.spawnAccum += delta;
    if (this.spawnAccum >= this.spawnDelay()) {
      this.spawnAccum = 0;
      if (this.score >= CONFIG.DOUBLE_SPAWN_FROM && Math.random() < this.doubleChance()) {
        // 대칭 더블: 왼쪽 랜덤 x, 오른쪽은 거울 위치(W-x) -> 한 위치로 둘 다 받을 수 있어 공정
        const R = CONFIG.ORB_RADIUS;
        const xL = randInt(R + 14, CENTER - R - 14);
        this.spawnOrb('L', xL);
        this.spawnOrb('R', W - xL);
      } else if (this.score >= CONFIG.SPECIAL_FROM && Math.random() < CONFIG.SPECIAL_CHANCE) {
        // 특수 오브(단일이라 항상 캐치 가능). 종류는 가중 랜덤.
        this.spawnOrb(undefined, undefined, this._pickSpecial());
      } else {
        this.spawnOrb();
      }
    }

    // 오브 낙하/판정
    // 주의: onMiss가 게임오버를 유발하면 clearOrbs()로 this.orbs가 비워진다.
    //       따라서 핸들러 호출 전에 먼저 오브를 제거하고, 게임오버 시 루프를 즉시 종료한다.
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      if (!o) continue; // 방어: 인덱스가 비었으면 건너뜀
      o.y += o.speed * dt;
      o.go.y = o.y;

      if (!o.resolved) {
        const c = o.side === 'L' ? this.leftCatcher : this.rightCatcher;
        if (o.y >= this.catchTop && o.y <= this.catchBottom) {
          if (Math.abs(o.x - c.x) <= CONFIG.CATCHER_W / 2 + CONFIG.ORB_RADIUS * 0.6) {
            this.removeOrb(i);
            this.onCatch(o, c);
            continue;
          }
        } else if (o.y > this.catchBottom) {
          this.removeOrb(i);
          this.onMiss(o); // 게임오버 시 clearOrbs() 호출됨
          if (this.gameState !== 'playing') break; // orbs가 비워졌으니 루프 종료
          continue;
        }
      }
      if (o.y > H + 60) this.removeOrb(i);
    }
  }

  onCatch(o, catcher) {
    this.combo += 1;
    this.dprog += 1; // 난이도 진행도 누적(천천히 상승)
    const mult = this.comboMult();
    let gained;
    if (o.type === 'gold') {
      gained = CONFIG.GOLD_BONUS; // 황금: 큰 보너스(콤보 배수와 별개)
      this.floatText(o.x, o.y, '+' + gained, '#ffd166');
    } else if (o.type === 'shield') {
      gained = mult;
      this.shield = true; // 다음 미스 1회 방어
      this.cameras.main.flash(140, 110, 170, 255);
      this.floatText(o.x, o.y - 18, t('shield'), '#bfe0ff');
      this.floatText(o.x, o.y, '+' + gained, '#bfe0ff');
    } else if (o.type === 'life') {
      if (this.lives < CONFIG.LIVES) {
        this.lives += 1; // 잃은 목숨 회복(최대 시작 목숨까지)
        gained = mult;
        this.floatText(o.x, o.y - 18, '+1 ❤', '#ff9ac4');
      } else {
        gained = CONFIG.GOLD_BONUS; // 이미 풀피면 점수로 전환
        this.floatText(o.x, o.y - 18, 'MAX ❤', '#ff9ac4');
      }
      this.floatText(o.x, o.y, '+' + gained, '#ff9ac4');
    } else {
      gained = mult; // 일반: 콤보 배수만큼 획득
      this.floatText(o.x, o.y, '+' + gained, o.side === 'L' ? '#9af0e8' : '#ffb3dd');
    }
    this.score += gained;
    if (this.score > this.high) this.high = this.score;
    // 인게임 신기록 돌파 연출(이전 기록이 있을 때 1회)
    if (!this._beatBest && this.prevBest > 0 && this.score > this.prevBest) {
      this._beatBest = true;
      this._celebrateNewBest();
    }

    const emitter = o.side === 'L' ? this.emitterL : this.emitterR;
    emitter.explode(16, o.x, o.y);
    this.tweens.add({ targets: catcher, scaleY: 1.5, duration: 90, yoyo: true, ease: 'Quad.Out' });
    this.updateHUD();

    // 배수 상승 시 콤보 텍스트 팝
    if (mult > this._prevMult) {
      this._prevMult = mult;
      this.tweens.add({ targets: this.comboText, scale: { from: 1.5, to: 1 }, duration: 320, ease: 'Back.Out' });
    }

    // 효과음(종류별)
    if (o.type === 'gold') SFX.gold();
    else if (o.type === 'shield') SFX.shield();
    else if (o.type === 'life') SFX.life();
    else SFX.catchOrb(this.combo);
  }

  onMiss(o) {
    const fy = Math.min(o.y, H - 50);

    // 아이템(실드/추가목숨) 놓침: 페널티 없음 — "못 먹었을 뿐"
    if (o.type === 'shield' || o.type === 'life') {
      return;
    }

    // 일반/황금 놓침: 실드 있으면 방어(목숨·콤보 보존, 실드만 소모)
    if (this.shield) {
      this.shield = false;
      this.cameras.main.flash(150, 110, 170, 255);
      this.floatText(o.x, fy, t('blocked'), '#bfe0ff');
      SFX.blocked();
      this.updateHUD();
      return;
    }

    // 일반/황금 놓침: 목숨 차감 + 콤보 리셋 + 난이도 진행도 절반(완화)
    this.lives -= 1;
    this.combo = 0;
    this.dprog *= CONFIG.MISS_FACTOR;
    this._prevMult = 1;
    this.cameras.main.shake(140, 0.009);
    this.cameras.main.flash(140, 255, 130, 190); // 부드러운 핑크 플래시
    this.floatText(o.x, fy, t('miss'), '#ff5d8f');
    this.updateHUD();
    if (this.lives <= 0) {
      this.gameOver();
    } else {
      SFX.miss();
    }
  }

  gameOver() {
    this.gameState = 'gameover';
    GDAds.gameplayStop(); // 플랫폼 라이프사이클(CrazyGames). GD 빌드에선 no-op.
    const isNewBest = this.score > this.prevBest;
    this.high = saveHighScore(CONFIG.GAME_KEY, this.score);
    this.clearOrbs();
    this._showPauseBtn(false);
    this.showGameOver();
    this.updateHUD();
    if (isNewBest) SFX.newBest();
    else SFX.gameOver();
  }

  // ★ 미드롤 — RETRY (GD 거절 사유 ④)
  //   "Mid-roll: an ad shown in between game sessions. Ideally placed on all non-gameplay
  //    buttons... Best practice: placing the mid-rolls on each button in the Game Over/Win
  //    screen (Replay, Next, Menu)."
  //   자체 쿨다운은 없앴다. 빈도는 SDK 가 서버 설정으로 강제한다("we regulate the ad-interval
  //   through the SDK"). 우리가 또 막으면 심사 중 미드롤이 한 번도 안 뜰 수 있다.
  async onRetry() {
    if (this.busy || this.gameState !== 'gameover') return;
    this.busy = true;
    this.gameState = 'loading';
    this.goTitle.setText(t('loadingAd'));
    this._setBtn(this.retryBtn, false);
    this._setBtn(this.reviveBtn, false);
    await withTimeout(playAd('interstitial'), 60000, '미드롤(RETRY)');
    this.goTitle.setText(t('gameOver'));
    this.busy = false;
    this._startGateUntil = performance.now() + 350;
    this.startGame();
  }

  // 광고 보고 이어하기: 보상형 광고로 1회 부활
  async onRevive() {
    if (this.busy || this.usedRevive || this.gameState !== 'gameover') return;
    this.busy = true;
    this.gameState = 'loading';
    this.goTitle.setText(t('loadingAd'));
    this._setBtn(this.retryBtn, false);
    this._setBtn(this.reviveBtn, false);

    // 보상은 SDK_REWARDED_WATCH_COMPLETE 를 받았을 때만 true 다(끝까지 시청).
    const rewarded = await withTimeout(playAd('rewarded'), 60000, '보상형');
    this.busy = false;
    this.goTitle.setText(t('gameOver'));

    if (rewarded) {
      this.usedRevive = true;
      this.lives = 1;
      this.combo = 0;
      this.clearOrbs();
      this.spawnAccum = 0;
      this.hideGameOver();
      this.cameras.main.flash(160, 128, 255, 219);
      this.updateHUD(); // 상단 하트 다시 채워짐(+1 시각화)
      this._reviveCountdown(); // 3·2·1·GO 후, 점수 유지된 빠른 상태로 재개
    } else {
      this.gameState = 'gameover';
      this.showGameOver();
    }
  }

  // 부활 보상 연출: "+1 ❤" 배너 + 3·2·1·GO 카운트다운 -> 끝나면 재개.
  // 카운트다운 동안은 'countdown' 상태라 update()가 멈춰 오브가 안 떨어짐.
  _reviveCountdown() {
    this.gameState = 'countdown';

    // "+1 ❤" 보상 배너 (광고 본 이득을 강조)
    const plus = this.add
      .text(0, 0, '+1', { fontFamily: 'system-ui, sans-serif', fontSize: '54px', color: CONFIG.GOLD, fontStyle: 'bold' })
      .setOrigin(1, 0.5);
    plus.setStroke('#241d44', 7);
    const heart = this.add.image(36, 2, 'heart').setTint(0xff4d6d).setDisplaySize(48, 44);
    const banner = this.add.container(CENTER, H * 0.36, [plus, heart]).setDepth(35);
    banner.setScale(0.4);
    this.tweens.add({ targets: banner, scale: 1, duration: 320, ease: 'Back.Out' });

    // 카운트다운 숫자
    const num = this.add
      .text(CENTER, H * 0.52, '', { fontFamily: 'system-ui, sans-serif', fontSize: '120px', color: CONFIG.TEXT, fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(35);
    num.setStroke('#241d44', 12);
    num.setShadow(0, 4, 'rgba(0,0,0,0.5)', 8, false, true);

    const steps = ['3', '2', '1', 'GO!'];
    let idx = 0;
    const step = () => {
      if (idx >= steps.length) {
        banner.destroy();
        num.destroy();
        this.spawnAccum = 0;
        this._showPauseBtn(true);
        this.gameState = 'playing'; // 점수 그대로 -> 빠른 상태로 이어서 재개
        GDAds.gameplayStart(); // 이어하기 재개 = 게임플레이 재개(CrazyGames). GD 빌드에선 no-op.
        return;
      }
      const last = idx === steps.length - 1;
      num.setText(steps[idx]);
      num.setColor(last ? '#9af0e8' : CONFIG.TEXT);
      SFX.countdown(last);
      num.setScale(1.9).setAlpha(1);
      this.tweens.add({ targets: num, scale: 1, duration: 300, ease: 'Back.Out' });
      idx += 1;
      this.time.delayedCall(last ? 520 : 680, step);
    };
    step();
  }

  // --- UI/유틸 ---------------------------------------------------------------

  _setBtn(btn, on) {
    btn.setVisible(on);
    btn.label.setVisible(on);
    if (btn.input) btn.input.enabled = on; // 숨김 상태에선 입력도 비활성(헛클릭 방지)
    if (on) {
      btn.setScale(1);
      btn.label.setScale(1);
      btn.setTint(btn.baseTint); // 호버 중 숨겨졌을 수 있으니 기본 틴트로 복원
    }
  }

  showGameOver() {
    this.goItems.forEach((o) => o.setVisible(true));
    this.goScore.setText(t('score') + ' ' + this.score);
    this.goBest.setText(t('best') + ' ' + this.high);
    this._setBtn(this.retryBtn, true);
    this._setBtn(this.reviveBtn, !this.usedRevive); // 부활은 1회만
    // 신기록 배지
    const newBest = this.score > this.prevBest;
    this.goNewBest.setVisible(newBest);
    if (newBest) {
      this.goNewBest.setScale(0.4);
      this.tweens.add({ targets: this.goNewBest, scale: 1, duration: 320, ease: 'Back.Out' });
    }
    // 패널 등장 연출
    this.panel.setScale(0.85);
    this.tweens.add({ targets: this.panel, scale: 1, duration: 240, ease: 'Back.Out' });
  }

  hideGameOver() {
    this.goItems.forEach((o) => o.setVisible(false));
    this.goNewBest.setVisible(false);
    this._setBtn(this.retryBtn, false);
    this._setBtn(this.reviveBtn, false);
  }

  // --- 일시정지 / 연출 -------------------------------------------------------

  _buildPause() {
    // 인게임 일시정지 버튼(우상단). Zone으로 히트(Scale.FIT에 안정적)
    const bg = this.add.circle(0, 0, 22, 0x161229, 0.5).setStrokeStyle(2, 0xffffff, 0.35);
    const bar1 = this.add.rectangle(-6, 0, 6, 20, 0xffffff, 0.92);
    const bar2 = this.add.rectangle(6, 0, 6, 20, 0xffffff, 0.92);
    this.pauseBtn = this.add.container(W - 34, 98, [bg, bar1, bar2]).setDepth(21);
    this.pauseZone = this.add.zone(W - 34, 98, 56, 56).setDepth(21).setInteractive({ useHandCursor: true });
    this.pauseZone.on('pointerdown', () => this.pauseGame());
    this._showPauseBtn(false);

    // 일시정지 화면(어두운 오버레이는 게임오버와 공유) + 타이틀 + RESUME
    this.pauseTitle = this.add
      .text(CENTER, H * 0.4, t('paused'), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '56px',
        color: CONFIG.TEXT,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(32)
      .setVisible(false);
    this.pauseTitle.setStroke('#241d44', 8);
    this.resumeBtn = this._makeButton(CENTER, H * 0.52, CONFIG.CATCHER_L, t('resume'), '#06212b', () => this.resumeGame());
    this._setBtn(this.resumeBtn, false);
    // 메인으로 나가기 (확인창 거쳐서)
    this.quitBtn = this._makeButton(CENTER, H * 0.63, 0x2e2f4d, t('quit'), CONFIG.TEXT, () => this._showQuitConfirm());
    this._setBtn(this.quitBtn, false);

    // 나가기 확인창: "정말 나갈까요?" + YES/NO (실수 방지)
    this.confirmText = this.add
      .text(CENTER, H * 0.38, '', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '34px',
        color: CONFIG.TEXT,
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 460 },
      })
      .setOrigin(0.5)
      .setDepth(32)
      .setVisible(false);
    this.confirmText.setStroke('#241d44', 7);
    this.confirmYesBtn = this._makeButton(CENTER, H * 0.5, 0x2e2f4d, t('yes'), CONFIG.TEXT, () => this._quitToMenu());
    this.confirmNoBtn = this._makeButton(CENTER, H * 0.61, CONFIG.CATCHER_L, t('no'), '#06212b', () => this._hideQuitConfirm());
    this._setBtn(this.confirmYesBtn, false);
    this._setBtn(this.confirmNoBtn, false);
  }

  _showPauseBtn(on) {
    this.pauseBtn.setVisible(on);
    this.pauseZone.setVisible(on);
    if (this.pauseZone.input) this.pauseZone.input.enabled = on;
  }

  // 사운드 토글 2개(좌상단). GD Guidelines 1.2: "a toggle button for both sound and
  // background music" → 음악(♪)과 효과음(🔊)을 **따로** 끈다.
  // depth 34 = 게임오버 오버레이(30)·패널(31)보다 위 → 메인/인게임/게임오버 어디서든 접근 가능.
  // 위치: y=98 (라이프 알약 y 20~64 와 겹치지 않음), 일시정지 버튼(우상단 y=98)과 대칭.
  _buildSoundToggles() {
    const mk = (x, texKey, initialOff, onTap) => {
      const bg = this.add.circle(0, 0, 22, 0x161229, 0.72).setStrokeStyle(2, 0xffffff, 0.4);
      const icon = this.add.image(0, 0, texKey).setDisplaySize(22, 23.5);
      // '꺼짐' 표시용 사선 — 이모지 변형 렌더링에 의존하지 않는 확실한 시각 신호
      const slash = this.add
        .rectangle(0, 0, 40, 3.5, 0xff5d8f)
        .setAngle(-45)
        .setVisible(initialOff);
      const label = this.add
        .text(0, 30, '', {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '12px',
          color: CONFIG.TEXT,
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      label.setStroke('#161229', 4);
      const c = this.add.container(x, 98, [bg, icon, slash, label]).setDepth(34);
      c.setAlpha(initialOff ? 0.62 : 1);
      const zone = this.add.zone(x, 104, 62, 74).setDepth(34).setInteractive({ useHandCursor: true });
      zone.on('pointerup', onTap); // GD 규칙: 동작은 mouseUp/touchUp 에서
      return { c, icon, slash, label, zone };
    };

    this.musicUI = mk(34, 'ico-music', isMusicMuted(), () => this.toggleMusic());
    this.sfxUI = mk(96, 'ico-sound', isSfxMuted(), () => this.toggleSfx());
    this.musicUI.label.setText(t('music'));
    this.sfxUI.label.setText(t('sound'));
    this.musicBtnZone = this.musicUI.zone;
    this.sfxBtnZone = this.sfxUI.zone;
  }

  _paintToggle(ui, off) {
    ui.slash.setVisible(off);
    ui.c.setAlpha(off ? 0.62 : 1);
  }

  toggleMusic() {
    const off = !isMusicMuted();
    setMusicMuted(off);
    SFX.unlock(); // 첫 상호작용일 수 있으니 AudioContext 를 먼저 연다
    MUSIC.start(); // 아직 안 켜졌으면 여기서 시작
    MUSIC.setMute(off);
    this._paintToggle(this.musicUI, off);
    SFX.button();
  }

  toggleSfx() {
    const off = !isSfxMuted();
    setSfxMuted(off);
    SFX.unlock();
    SFX.setUserMuted(off);
    this._paintToggle(this.sfxUI, off);
    SFX.button(); // 켤 때만 들린다(끌 땐 게이트로 자동 무음)
  }

  // 현재 언어를 정적 텍스트/버튼 라벨에 다시 적용(언어 전환 시)
  _applyLang() {
    this.startText.setText(t('tapToStart'));
    if (this.playBtn) this.playBtn.label.setText(t('play'));
    // DOM 오버레이(광고 로딩 / Tap to continue / 회전 안내)도 같은 언어로
    const setTxt = (id, v) => {
      const e = $el(id);
      if (e) e.textContent = v;
    };
    setTxt('ad-veil-title', t('loadingAd'));
    setTxt('continue-veil-title', t('tapToContinue'));
    setTxt('continue-veil-sub', t('gamePaused'));
    setTxt('rotate-veil-title', t('rotate'));
    setTxt('rotate-veil-sub', t('rotateSub'));
    if (this.musicUI) this.musicUI.label.setText(t('music'));
    if (this.sfxUI) this.sfxUI.label.setText(t('sound'));
    this.hintText.setText(t('hint'));
    this.langBtn.setText('🌐 ' + LANG_NAMES[currentLang]);
    this.reviveBtn.label.setText(t('watchAd') + '   +1 ❤');
    this.retryBtn.label.setText(t('retry'));
    this.resumeBtn.label.setText(t('resume'));
    this.quitBtn.label.setText(t('quit'));
    this.confirmYesBtn.label.setText(t('yes'));
    this.confirmNoBtn.label.setText(t('no'));
    this.confirmText.setText(t('quitConfirm'));
    this.pauseTitle.setText(t('paused'));
    this.goTitle.setText(t('gameOver'));
    this.goNewBest.setText(t('newBest'));
    this.updateHUD();
  }

  // 언어 순환(타이틀 토글)
  cycleLang() {
    SFX.unlock();
    SFX.button();
    currentLang = LANGS[(LANGS.indexOf(currentLang) + 1) % LANGS.length];
    saveJSON('twin-catch-lang', currentLang);
    this._applyLang();
  }

  // 일시정지 메뉴 보이기(타이틀+RESUME+QUIT), 확인창 숨김
  _showPauseMenu() {
    this.pauseTitle.setVisible(true);
    this._setBtn(this.resumeBtn, true);
    this._setBtn(this.quitBtn, true);
    this.confirmText.setVisible(false);
    this._setBtn(this.confirmYesBtn, false);
    this._setBtn(this.confirmNoBtn, false);
  }

  // 일시정지 관련 UI 전부 숨김
  _hideAllPauseUI() {
    this.pauseTitle.setVisible(false);
    this._setBtn(this.resumeBtn, false);
    this._setBtn(this.quitBtn, false);
    this.confirmText.setVisible(false);
    this._setBtn(this.confirmYesBtn, false);
    this._setBtn(this.confirmNoBtn, false);
  }

  pauseGame() {
    if (this.gameState !== 'playing') return;
    SFX.button();
    this.gameState = 'paused';
    GDAds.gameplayStop(); // 플랫폼 라이프사이클(CrazyGames). GD 빌드에선 no-op.
    this._showPauseBtn(false);
    this.overlay.setVisible(true);
    this._showPauseMenu();
  }

  resumeGame() {
    if (this.gameState !== 'paused') return;
    this.overlay.setVisible(false);
    this._hideAllPauseUI();
    this._showPauseBtn(true);
    this.gameState = 'playing';
    GDAds.gameplayStart(); // 일시정지 해제 = 게임플레이 재개(CrazyGames). GD 빌드에선 no-op.
  }

  // QUIT 탭 -> 확인창(메뉴 숨기고 질문 + YES/NO)
  _showQuitConfirm() {
    this.pauseTitle.setVisible(false);
    this._setBtn(this.resumeBtn, false);
    this._setBtn(this.quitBtn, false);
    this.confirmText.setText(t('quitConfirm')).setVisible(true);
    this._setBtn(this.confirmYesBtn, true);
    this._setBtn(this.confirmNoBtn, true);
  }

  // NO -> 일시정지 메뉴로 복귀
  _hideQuitConfirm() {
    this._showPauseMenu();
  }

  // YES -> 메인(타이틀) 화면으로
  async _quitToMenu() {
    if (this.busy) return;
    this.busy = true;
    // ★ 미드롤 — MENU 버튼 (GD: 비게임플레이 버튼마다 배치). 쿨다운 없음 — SDK 가 조절한다.
    await withTimeout(playAd('interstitial'), 60000, '미드롤(MENU)');
    this.busy = false;
    GDAds.gameplayStop(); // 메뉴 복귀 = 게임플레이 정지(CrazyGames). GD 빌드에선 no-op.
    this._hideAllPauseUI();
    this.overlay.setVisible(false);
    this._showPauseBtn(false);
    this.clearOrbs();
    this._startGateUntil = performance.now() + 400; // 이 탭으로 곧장 새 게임이 시작되지 않게
    this.gameState = 'ready';
    this.score = 0;
    this.lives = CONFIG.LIVES;
    this.combo = 0;
    this._prevMult = 1;
    this.shield = false;
    this.hideGameOver();
    this._showTitle(true);
    this.updateHUD();
  }

  // 인게임 신기록 돌파 연출
  _celebrateNewBest() {
    const label = this.add
      .text(CENTER, H * 0.32, t('newBest'), {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '52px',
        color: CONFIG.GOLD,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(22);
    label.setStroke('#241d44', 8);
    label.setShadow(0, 3, 'rgba(0,0,0,0.5)', 6, false, true);
    label.setScale(0.3);
    this.tweens.add({ targets: label, scale: 1, duration: 320, ease: 'Back.Out' });
    this.tweens.add({
      targets: label,
      alpha: 0,
      y: H * 0.26,
      delay: 750,
      duration: 600,
      ease: 'Quad.In',
      onComplete: () => label.destroy(),
    });
    this.tweens.add({ targets: this.bestText, scale: { from: 1.4, to: 1 }, duration: 320, ease: 'Back.Out' });
  }

  updateHUD() {
    this.scoreText.setText(String(this.score));
    this.bestText.setText('★ ' + this.high);
    const mult = this.comboMult();
    this.comboText.setText(this.combo >= 3 ? t('combo') + ' ' + this.combo + (mult > 1 ? '  ×' + mult : '') : '');
    this.lifeIcons.forEach((ic, i) => ic.setAlpha(i < this.lives ? 1 : 0.22));
    if (this.shieldIcon) this.shieldIcon.setVisible(this.shield);
    // 컨트롤(캐처) 보호막도 함께 표시
    if (this.leftCatcher && this.leftCatcher.bubble) this.leftCatcher.bubble.setVisible(this.shield);
    if (this.rightCatcher && this.rightCatcher.bubble) this.rightCatcher.bubble.setVisible(this.shield);
  }

  floatText(x, y, msg, color) {
    const t = this.add
      .text(x, y, msg, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '30px',
        color: color,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(15);
    this.tweens.add({
      targets: t,
      y: y - 64,
      alpha: 0,
      duration: 620,
      ease: 'Cubic.Out',
      onComplete: () => t.destroy(),
    });
  }

  removeOrb(i) {
    const o = this.orbs[i];
    if (!o) return; // 방어: 이미 제거됐으면 무시
    this.tweens.killTweensOf(o.go);
    if (o.go.list) this.tweens.killTweensOf(o.go.list); // 자식(특수 오브 글로우 펄스 등) 트윈 정리
    o.go.destroy();
    this.orbs.splice(i, 1);
  }

  clearOrbs() {
    this.orbs.forEach((o) => {
      this.tweens.killTweensOf(o.go);
      if (o.go.list) this.tweens.killTweensOf(o.go.list);
      o.go.destroy();
    });
    this.orbs = [];
  }
}

// -----------------------------------------------------------------------------
// Phaser 게임 설정 + 부팅
// -----------------------------------------------------------------------------
const phaserConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#0d0d1a',
  scale: {
    mode: Phaser.Scale.FIT, // 종횡비 유지하며 화면에 맞춤(레터박스)
    // ⚠️ 중앙 정렬은 CSS(#game-container 의 flex)에만 맡긴다.
    //    Phaser autoCenter 와 CSS 를 동시에 쓰면 margin + flex 여백이 겹쳐 한쪽으로 쏠린다.
    autoCenter: Phaser.Scale.NO_CENTER,
    expandParent: false, // Phaser 가 부모 스타일을 건드리지 않게(우리가 CSS 로 제어)
    autoRound: true, // 서브픽셀 캔버스 크기 방지(가장자리 1px 잘림/블러 방지)
    width: W,
    height: H,
  },
  scene: [GameScene],
};

const game = new Phaser.Game(phaserConfig);

// -----------------------------------------------------------------------------
// ★ 리사이즈/레터박스 재계산 (GD 거절 사유 ①)
//
// 문제: Phaser Scale.FIT 은 리사이즈 이벤트와 같은 틱에 부모 크기를 읽는다. 브라우저가 아직
//       재레이아웃을 끝내지 않아 '직전 프레임'의 부모 크기로 캔버스를 스케일하고, 정렬만 새
//       뷰포트 기준으로 한다. 결과적으로 캔버스 크기가 한 리사이즈 늦고(2초를 기다려도 자가
//       보정되지 않음), 세로로 긴 캔버스가 납작한 뷰포트에 남으면 음수 y 로 잘려나갔다.
//       (측정 근거: AUDIT.md §5.2)
//
// 해결: Phaser 의 부모 측정에 의존하지 않는다. 레이아웃이 확정된 뒤(rAF 2회) 우리가 직접
//       측정한 값을 setParentSize() 로 밀어넣고 refresh() 한다.
//       resize / orientationchange / visualViewport / ResizeObserver 네 경로 모두에서 호출한다.
// -----------------------------------------------------------------------------
const containerEl = document.getElementById('game-container');

// 회전 안내를 띄울 '진짜 모바일' 판정.
// ⚠️ navigator.maxTouchPoints > 0 로 판정하면 터치스크린 노트북·크롬북·2-in-1·태블릿이
//    전부 걸려서, 16:9 데스크톱에서 부팅하자마자 안내가 덮여 게임을 시작조차 못 한다.
//    주 포인터가 coarse(손가락)이고 짧은 변이 작은 화면일 때만 모바일로 본다.
function isPhoneLike() {
  const coarse =
    typeof window.matchMedia === 'function' ? window.matchMedia('(pointer: coarse)').matches : false;
  return coarse;
}

function setRotateVeil(on) {
  const sc = _scene();
  // 안내 화면이 전체를 덮는 동안 게임이 계속 돌면 조작도 못 한 채 죽는다 → 먼저 일시정지.
  if (on && sc && sc.gameState === 'playing') sc.pauseGame();
  setVeil('rotate-veil', on);
}

function relayout() {
  if (!game || !game.scale || !containerEl) return;
  const w = containerEl.clientWidth;
  const h = containerEl.clientHeight;
  if (!w || !h) return;
  game.scale.setParentSize(w, h);
  game.scale.refresh();
  // 세로 전용 게임 — '폰처럼 생긴' 기기가 심하게 가로일 때만 회전 안내 (GD Guidelines 3)
  setRotateVeil(isPhoneLike() && w > h && w / h >= 1.4 && Math.min(w, h) < 500);
}

let _relayoutQueued = false;
function scheduleRelayout() {
  if (_relayoutQueued) return;
  _relayoutQueued = true;
  // rAF 2회 = 브라우저가 새 뷰포트로 레이아웃을 확정한 뒤에 측정한다
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      _relayoutQueued = false;
      relayout();
    })
  );
}

window.addEventListener('resize', scheduleRelayout);
window.addEventListener('orientationchange', () => {
  scheduleRelayout();
  setTimeout(scheduleRelayout, 250); // iOS: 회전 직후 크기가 늦게 확정됨
  setTimeout(scheduleRelayout, 600);
});
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', scheduleRelayout);
  window.visualViewport.addEventListener('scroll', scheduleRelayout);
}
if (typeof ResizeObserver !== 'undefined' && containerEl) {
  new ResizeObserver(scheduleRelayout).observe(containerEl);
}
window.addEventListener('load', scheduleRelayout);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) scheduleRelayout();
});
// 폰트/이미지 로드로 레이아웃이 늦게 바뀌는 경우 대비
scheduleRelayout();
setTimeout(scheduleRelayout, 300);
setTimeout(scheduleRelayout, 1200);

// -----------------------------------------------------------------------------
// GD 광고 래퍼 초기화
//   SDK <script> 는 index.html <head> 가 이미 로드했다(1회). 여기서는 이벤트만 이어받는다.
//   SDK_GAME_PAUSE  -> 게임 정지 + 완전 음소거 (GD 필수)
//   SDK_GAME_START  -> 자동 재개 금지. "Tap to continue" 를 거쳐 사용자 입력으로만 재개 (GD 필수)
// -----------------------------------------------------------------------------
GDAds.init({
  onPause: () => adPause(),
  onResume: () => {
    // 정상 흐름에서는 playAd() 가 대기 화면까지 책임진다.
    if (_inPlayAd) return;
    // 우리가 부르지 않은 광고(SDK 자체 동작)로 정지됐던 경우의 안전장치
    if (_adWasShown) {
      _adWasShown = false;
      waitForContinue().then(adResume);
    } else {
      adResume();
    }
  },
  onGdpr: () => {
    // 이 게임은 트래킹·서드파티 서비스·개인화 광고 로직을 전혀 쓰지 않는다.
    // (localStorage 에 최고점수/언어/사운드 설정만 저장하며 외부로 전송하지 않는다.)
  },
});

// -----------------------------------------------------------------------------
// 오디오 언락 — 브라우저 autoplay 정책상 첫 사용자 제스처에서만 AudioContext 가 열린다.
// Phaser 입력 콜백은 iOS 가 '제스처'로 안 쳐주므로 네이티브 리스너를 쓴다.
// -----------------------------------------------------------------------------
const _unlockAudio = () => {
  SFX.unlock();
  MUSIC.start();
};
['pointerdown', 'pointerup', 'touchend', 'mousedown', 'keydown'].forEach((ev) =>
  window.addEventListener(ev, _unlockAudio)
);

// 자동화 QA 전용 진단 핸들(?qa=1 일 때만). 제출 빌드에서는 전역이 하나도 생기지 않는다.
if (QA_HOOKS) {
  window.__game = game;
  window.__SFX = SFX;
  window.__MUSIC = MUSIC;
  window.__GDAds = GDAds;
}

// 탭이 백그라운드로 가면 오디오 컨텍스트를 쉬게 하고, 돌아오면 재개(모바일 배터리/버벅임 방지)
document.addEventListener('visibilitychange', () => {
  const ctx = SFX.ctx;
  if (!ctx) return;
  if (document.hidden) {
    if (ctx.state === 'running') ctx.suspend().catch(() => {});
  } else if (ctx.state === 'suspended' && !_continueResolve) {
    ctx.resume().catch(() => {});
  }
});
