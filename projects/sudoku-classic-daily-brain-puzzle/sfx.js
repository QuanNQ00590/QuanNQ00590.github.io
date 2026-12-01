// ============================================================
// SFX — WebAudio 기반 부드러운 효과음 모듈 (외부 의존성 없음)
// 북미/유럽 가족층 취향에 맞춘 연하고 따뜻한 톤
// 설정은 localStorage 에 저장되어 다음 실행에도 유지된다
// ES5 only | snake_case | Allman braces
// ============================================================

var SFX = {};

SFX.enabled   = true;
SFX.ctx       = null;
SFX.master    = null;
SFX.STORE_KEY = 'sudoku_sound_on';

// 초기화 — localStorage 에서 이전 설정을 복원한다
SFX.init = function()
{
    try
    {
        var saved = localStorage.getItem(SFX.STORE_KEY);
        if (saved === '0' || saved === 'off') { SFX.enabled = false; }
    }
    catch (e) { /* localStorage 접근 실패는 무시 */ }
};

// AudioContext 는 첫 사용자 상호작용 시점에 lazy 초기화
SFX.ensure_ctx = function()
{
    if (SFX.ctx) { return SFX.ctx; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { return null; }

    try
    {
        SFX.ctx = new AC();
        SFX.master = SFX.ctx.createGain();
        SFX.master.gain.value = 0.65;    // 전체 볼륨 상한
        SFX.master.connect(SFX.ctx.destination);
    }
    catch (e) { SFX.ctx = null; }
    return SFX.ctx;
};

// 단일 톤 재생 — 부드러운 에너지 램프(ADSR 간소화)
SFX.play_tone = function(freq, duration, type, volume)
{
    if (!SFX.enabled) return;
    var ctx = SFX.ensure_ctx();
    if (!ctx) return;

    var osc  = ctx.createOscillator();
    var gain = ctx.createGain();
    var t    = ctx.currentTime;
    var v    = volume || 0.1;

    osc.type            = type || 'sine';
    osc.frequency.value = freq;

    // attack → decay 부드럽게
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(v,      t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(gain);
    gain.connect(SFX.master);

    osc.start(t);
    osc.stop(t + duration + 0.02);
};

// 여러 톤을 시간차로 재생 — 멜로디용
SFX.play_sequence = function(notes)
{
    var i;
    for (i = 0; i < notes.length; i++)
    {
        (function(n)
        {
            setTimeout(function()
            {
                SFX.play_tone(n.freq, n.dur, n.type, n.vol);
            }, n.delay);
        })(notes[i]);
    }
};

// ─── 효과음 프리셋 (따뜻하고 조용한 톤 위주) ──────────────

// 셀/포커스 이동 — 거의 안 들릴 만큼 작은 클릭
SFX.move = function()
{
    SFX.play_tone(520, 0.04, 'sine', 0.03);
};

// 메뉴 포커스 이동 (리모컨)
SFX.focus = function()
{
    SFX.play_tone(660, 0.035, 'sine', 0.03);
};

// 버튼 확정 (Enter)
SFX.confirm = function()
{
    SFX.play_sequence(
    [
        { freq: 587, dur: 0.08, type: 'sine', vol: 0.08, delay: 0   },
        { freq: 784, dur: 0.12, type: 'sine', vol: 0.08, delay: 50  }
    ]);
};

// 숫자 정답 입력 (상승 3음 chime)
SFX.correct = function()
{
    SFX.play_sequence(
    [
        { freq: 523, dur: 0.10, type: 'sine',     vol: 0.09, delay: 0   },
        { freq: 659, dur: 0.10, type: 'sine',     vol: 0.09, delay: 70  },
        { freq: 784, dur: 0.18, type: 'triangle', vol: 0.09, delay: 140 }
    ]);
};

// 숫자 오답 (부드러운 하강 2음)
SFX.wrong = function()
{
    SFX.play_sequence(
    [
        { freq: 392, dur: 0.12, type: 'sine', vol: 0.08, delay: 0  },
        { freq: 277, dur: 0.22, type: 'sine', vol: 0.08, delay: 90 }
    ]);
};

// 노트 토글 — 짧고 맑은 한 음
SFX.note = function()
{
    SFX.play_tone(784, 0.07, 'triangle', 0.06);
};

// 지우기 — 낮고 짧은 톤
SFX.erase = function()
{
    SFX.play_tone(294, 0.09, 'sine', 0.06);
};

// 힌트 — 반짝이는 상승 arpeggio
SFX.hint = function()
{
    SFX.play_sequence(
    [
        { freq: 880,  dur: 0.08, type: 'triangle', vol: 0.07, delay: 0   },
        { freq: 1047, dur: 0.08, type: 'triangle', vol: 0.07, delay: 50  },
        { freq: 1319, dur: 0.10, type: 'sine',     vol: 0.08, delay: 100 },
        { freq: 1568, dur: 0.16, type: 'sine',     vol: 0.08, delay: 160 }
    ]);
};

// 승리 — 따뜻한 메이저 코드 아르페지오
SFX.win = function()
{
    SFX.play_sequence(
    [
        { freq: 523,  dur: 0.25, type: 'triangle', vol: 0.10, delay: 0   },
        { freq: 659,  dur: 0.25, type: 'triangle', vol: 0.10, delay: 130 },
        { freq: 784,  dur: 0.25, type: 'triangle', vol: 0.10, delay: 260 },
        { freq: 1047, dur: 0.45, type: 'triangle', vol: 0.11, delay: 400 }
    ]);
};

// 패배 — 부드럽게 내려앉는 음
SFX.lose = function()
{
    SFX.play_sequence(
    [
        { freq: 440, dur: 0.18, type: 'sine', vol: 0.08, delay: 0   },
        { freq: 349, dur: 0.22, type: 'sine', vol: 0.08, delay: 130 },
        { freq: 262, dur: 0.40, type: 'sine', vol: 0.08, delay: 280 }
    ]);
};

// Pause 열림 — 잔잔한 2음
SFX.pause_open = function()
{
    SFX.play_sequence(
    [
        { freq: 494, dur: 0.10, type: 'sine', vol: 0.07, delay: 0  },
        { freq: 392, dur: 0.14, type: 'sine', vol: 0.07, delay: 60 }
    ]);
};

// Pause 닫힘 / Resume
SFX.resume = function()
{
    SFX.play_sequence(
    [
        { freq: 392, dur: 0.08, type: 'sine', vol: 0.07, delay: 0  },
        { freq: 523, dur: 0.12, type: 'sine', vol: 0.07, delay: 50 }
    ]);
};

// 팝업 열림 (picker, exit 등)
SFX.popup = function()
{
    SFX.play_tone(698, 0.08, 'sine', 0.06);
};

// 토글 ON (사운드 켬 확인용)
SFX.toggle_on = function()
{
    SFX.play_sequence(
    [
        { freq: 523, dur: 0.08, type: 'sine', vol: 0.08, delay: 0  },
        { freq: 784, dur: 0.12, type: 'sine', vol: 0.08, delay: 50 }
    ]);
};

// ─── 사용자 설정 ────────────────────────────────────────────

// 사운드 on/off 상태를 설정하고 저장한다
SFX.set_enabled = function(on)
{
    SFX.enabled = !!on;
    try { localStorage.setItem(SFX.STORE_KEY, SFX.enabled ? '1' : '0'); }
    catch (e) { /* 저장 실패는 무시 */ }
};

// 현재 상태를 토글하고 갱신된 값을 반환한다
SFX.toggle = function()
{
    SFX.set_enabled(!SFX.enabled);
    if (SFX.enabled) { SFX.toggle_on(); }   // 켰을 때는 확인 톤 재생
    return SFX.enabled;
};

// 페이지 로드 시 즉시 설정 복원
// 광고 중 사운드 mute (master 게인을 0으로) — gdsdk_wrapper의 ad_pause에서 사용
SFX.mute = function()
{
    if (SFX.master) { SFX.master.gain.value = 0; }
};

// 광고 종료 시 사운드 unmute (mute 이전 볼륨으로 복원)
SFX.unmute = function()
{
    if (SFX.master) { SFX.master.gain.value = SFX.enabled ? 0.65 : 0; }
};

SFX.init();
