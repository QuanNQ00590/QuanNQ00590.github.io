// 공통 유틸 모듈
// -----------------------------------------------------------------------------
// 여러 게임에서 공통으로 쓰는 작은 헬퍼들. 외부 의존성 없음.
//  - 점수(localStorage) 저장/조회
//  - 음소거 상태 저장
//  - 간단한 수학/입력 헬퍼
// -----------------------------------------------------------------------------

// localStorage 키 충돌을 막기 위한 공통 접두사
const STORAGE_PREFIX = 'webgames:';

// ---------------------------------------------------------------------------
// localStorage 안전 래퍼 (시크릿 모드 등에서 예외가 나도 게임이 안 죽게)
// ---------------------------------------------------------------------------
function safeGet(key) {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    return null;
  }
}

function safeSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    return false;
  }
}

// ---------------------------------------------------------------------------
// 점수 (게임별 최고 점수)
// ---------------------------------------------------------------------------

// 게임별 최고 점수 조회. 없으면 0.
export function getHighScore(gameKey) {
  const raw = safeGet(STORAGE_PREFIX + gameKey + ':highscore');
  return Number(raw) || 0;
}

// 최고 점수보다 높을 때만 저장. 항상 최신 최고 점수를 반환.
export function saveHighScore(gameKey, score) {
  const prev = getHighScore(gameKey);
  if (score > prev) {
    safeSet(STORAGE_PREFIX + gameKey + ':highscore', String(score));
    return score;
  }
  return prev;
}

// ---------------------------------------------------------------------------
// 사운드 음소거 상태 (게임 공통)
// ---------------------------------------------------------------------------

// [구] 단일 음소거 키 — SFX/BGM 을 함께 껐다. 하위호환(마이그레이션)용으로만 남긴다.
export function isMuted() {
  return safeGet(STORAGE_PREFIX + 'muted') === '1';
}

export function setMuted(muted) {
  safeSet(STORAGE_PREFIX + 'muted', muted ? '1' : '0');
  return muted;
}

// ---------------------------------------------------------------------------
// [신] 음악(BGM) / 효과음(SFX) 독립 토글
//   GD Guidelines 1.2: "We recommend designing a toggle button for both sound and
//   background music" → 두 개를 따로 둔다.
//   기존 사용자의 'webgames:muted' 값은 최초 1회 두 키로 이관한다.
// ---------------------------------------------------------------------------
const K_SFX = STORAGE_PREFIX + 'sfxMuted';
const K_MUSIC = STORAGE_PREFIX + 'musicMuted';

function readFlag(key) {
  const v = safeGet(key);
  if (v === '1') return true;
  if (v === '0') return false;
  // 아직 값이 없다 → 구 키에서 이관
  const legacy = safeGet(STORAGE_PREFIX + 'muted') === '1';
  safeSet(key, legacy ? '1' : '0');
  return legacy;
}

export function isSfxMuted() {
  return readFlag(K_SFX);
}

export function setSfxMuted(muted) {
  safeSet(K_SFX, muted ? '1' : '0');
  return muted;
}

export function isMusicMuted() {
  return readFlag(K_MUSIC);
}

export function setMusicMuted(muted) {
  safeSet(K_MUSIC, muted ? '1' : '0');
  return muted;
}

// ---------------------------------------------------------------------------
// 임의의 JSON 값 저장/조회 (세이브 데이터 등)
// ---------------------------------------------------------------------------

export function loadJSON(key, fallback = null) {
  const raw = safeGet(STORAGE_PREFIX + key);
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return fallback;
  }
}

export function saveJSON(key, value) {
  return safeSet(STORAGE_PREFIX + key, JSON.stringify(value));
}

// ---------------------------------------------------------------------------
// 수학 / 입력 헬퍼
// ---------------------------------------------------------------------------

// min~max 사이 정수 (양끝 포함)
export function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// 값을 min~max 범위로 제한
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

// 터치 디바이스 여부 (모바일/데스크탑 분기용)
export function isTouchDevice() {
  return (
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0)
  );
}
