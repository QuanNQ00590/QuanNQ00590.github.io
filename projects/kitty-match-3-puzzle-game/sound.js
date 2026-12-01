// PURRFECT MATCH - 사운드 모듈
// Web Audio API 기반 합성음, 외부 파일 의존 최소

var SOUND = {};

SOUND.ctx = null;
SOUND.master_vol = 0.4;
SOUND.muted = false;

// AudioContext 초기화 (첫 사용자 입력 시 호출 — 브라우저 정책 대응)
SOUND.init = function()
{
    if (SOUND.ctx)
    {
        // 일시정지된 컨텍스트 재개
        if (SOUND.ctx.state === "suspended")
        {
            SOUND.ctx.resume();
        }
        return;
    }
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx)
    {
        return;
    }
    SOUND.ctx = new Ctx();
};

// 단일 톤 발생 헬퍼 — freq~freq2 글라이드, 게인 엔벨로프로 클릭 제거
SOUND._tone = function(opts)
{
    if (SOUND.muted || !SOUND.ctx)
    {
        return;
    }
    var ctx = SOUND.ctx;
    var t0 = ctx.currentTime;
    var dur = opts.dur || 0.1;
    var t1 = t0 + dur;

    var osc = ctx.createOscillator();
    var gain = ctx.createGain();

    osc.type = opts.type || "sine";
    osc.frequency.setValueAtTime(opts.freq, t0);
    if (typeof opts.freq2 === "number")
    {
        osc.frequency.linearRampToValueAtTime(opts.freq2, t1);
    }

    var vol = (typeof opts.vol === "number" ? opts.vol : 0.3) * SOUND.master_vol;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.005);
    gain.gain.linearRampToValueAtTime(0, t1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t1 + 0.02);
};

// 한 노트를 지정 지연 후 재생 (스코프 캡처 헬퍼)
SOUND._delayed_tone = function(n)
{
    setTimeout(function()
    {
        SOUND._tone(n);
    }, n.delay || 0);
};

// 시간차 톤 시퀀스 재생
SOUND._sequence = function(notes)
{
    if (SOUND.muted || !SOUND.ctx)
    {
        return;
    }
    var i;
    for (i = 0; i < notes.length; i = i + 1)
    {
        SOUND._delayed_tone(notes[i]);
    }
};

// 보석 선택: 고음 단타 800Hz, 50ms
SOUND.select = function()
{
    SOUND._tone({ freq: 800, type: "sine", dur: 0.05, vol: 0.25 });
};

// 보석 이동: 주파수 하강 600→300Hz, 100ms
SOUND.swap = function()
{
    SOUND._tone({ freq: 600, freq2: 300, type: "triangle", dur: 0.1, vol: 0.3 });
};

// 매치 성공 (기본): 3매치용 — 밝은 상승음 400→600Hz, 150ms
SOUND.match = function()
{
    SOUND._tone({ freq: 400, freq2: 600, type: "sine", dur: 0.15, vol: 0.35 });
};

// 3매치 — 짧고 가벼운 띵
SOUND.match3 = function()
{
    SOUND._tone({ freq: 440, freq2: 660, type: "sine", dur: 0.12, vol: 0.32 });
};

// 4매치 — 두 음 상승, 더 화사함
SOUND.match4 = function()
{
    SOUND._sequence(
    [
        { freq: 520, freq2: 780,  type: "triangle", dur: 0.10, vol: 0.34, delay: 0 },
        { freq: 780, freq2: 1100, type: "sine",     dur: 0.13, vol: 0.32, delay: 70 }
    ]);
};

// 5매치 — 아르페지오 팡파레 (도-미-솔-도)
SOUND.match5 = function()
{
    SOUND._sequence(
    [
        { freq: 523,  type: "triangle", dur: 0.09, vol: 0.38, delay: 0 },
        { freq: 659,  type: "triangle", dur: 0.09, vol: 0.38, delay: 70 },
        { freq: 784,  type: "triangle", dur: 0.09, vol: 0.40, delay: 140 },
        { freq: 1047, type: "triangle", dur: 0.18, vol: 0.42, delay: 210 }
    ]);
};

// 번개(라인 폭탄 ⚡) — 날카로운 전기 자크
SOUND.lightning = function()
{
    SOUND._sequence(
    [
        { freq: 1800, freq2: 200, type: "sawtooth", dur: 0.18, vol: 0.42, delay: 0 },
        { freq: 1400, freq2: 100, type: "sawtooth", dur: 0.12, vol: 0.30, delay: 60 }
    ]);
};

// 크로스 폭탄(💥) — 묵직한 폭발 (베이스 + 하이 스윕)
SOUND.cross_bomb = function()
{
    SOUND._sequence(
    [
        { freq:  90,  freq2: 50,  type: "sine",     dur: 0.22, vol: 0.50, delay: 0 },
        { freq: 1200, freq2: 80,  type: "sawtooth", dur: 0.18, vol: 0.40, delay: 30 },
        { freq:  300, freq2: 60,  type: "square",   dur: 0.12, vol: 0.30, delay: 120 }
    ]);
};

// 발바닥 폭탄(🐾) — 통통 튀는 큰 팝 + 고양이 squeak
SOUND.paw_bomb = function()
{
    SOUND._sequence(
    [
        { freq: 800, freq2: 180, type: "square",   dur: 0.10, vol: 0.45, delay: 0 },
        { freq: 600, freq2: 950, type: "sine",     dur: 0.16, vol: 0.38, delay: 80 },
        { freq: 950, freq2: 500, type: "triangle", dur: 0.14, vol: 0.32, delay: 200 }
    ]);
};

// 레인보우(🌈) — 상승 무지개 아르페지오 6음
SOUND.rainbow_burst = function()
{
    SOUND._sequence(
    [
        { freq: 392,  type: "triangle", dur: 0.08, vol: 0.32, delay: 0 },
        { freq: 494,  type: "triangle", dur: 0.08, vol: 0.34, delay: 50 },
        { freq: 587,  type: "triangle", dur: 0.08, vol: 0.36, delay: 100 },
        { freq: 698,  type: "triangle", dur: 0.08, vol: 0.38, delay: 150 },
        { freq: 880,  type: "triangle", dur: 0.08, vol: 0.40, delay: 200 },
        { freq: 1175, type: "triangle", dur: 0.16, vol: 0.42, delay: 250 }
    ]);
};

// 콤보: n에 비례한 음높이 (최대 5)
SOUND.combo = function(n)
{
    var freq;
    if (n === 2) { freq = 500; }
    else if (n === 3) { freq = 600; }
    else if (n === 4) { freq = 700; }
    else { freq = 900; }
    SOUND._tone({ freq: freq, type: "square", dur: 0.2, vol: 0.3 });
};

// 장애물 피격: 저음 충격 200Hz, 80ms
SOUND.obstacle = function()
{
    SOUND._tone({ freq: 200, type: "sawtooth", dur: 0.08, vol: 0.4 });
};

// 메오우 오디오 캐시
SOUND._meow_audio = null;
SOUND._meow_failed = false;

// 고양이 이동: 외부 ogg 파일 시도, 실패 시 합성음 멜로디 3음
SOUND.cat_move = function()
{
    if (SOUND.muted)
    {
        return;
    }
    if (!SOUND._meow_failed && !SOUND._meow_audio)
    {
        try
        {
            SOUND._meow_audio = new Audio("sounds/Meow_0.ogg");
            SOUND._meow_audio.volume = SOUND.master_vol;
            SOUND._meow_audio.onerror = function()
            {
                SOUND._meow_failed = true;
            };
        }
        catch (e)
        {
            SOUND._meow_failed = true;
        }
    }
    if (!SOUND._meow_failed && SOUND._meow_audio && SOUND._meow_audio.readyState >= 2)
    {
        try
        {
            SOUND._meow_audio.currentTime = 0;
            var p = SOUND._meow_audio.play();
            if (p && p.then)
            {
                p["catch"](function(){ SOUND._cat_synth(); });
            }
            return;
        }
        catch (e)
        {
            // fall through
        }
    }
    SOUND._cat_synth();
};

// 메오우 대체 합성음 (중음 멜로디 3음)
SOUND._cat_synth = function()
{
    SOUND._sequence(
    [
        { freq: 500, freq2: 700, type: "sine", dur: 0.12, vol: 0.3, delay: 0 },
        { freq: 700, freq2: 600, type: "sine", dur: 0.10, vol: 0.3, delay: 110 },
        { freq: 600, freq2: 450, type: "sine", dur: 0.18, vol: 0.3, delay: 210 }
    ]);
};

// 구출 완료 팡파레: 도-미-솔-도 (C4 E4 G4 C5), 각 150ms
SOUND.rescue = function()
{
    SOUND._sequence(
    [
        { freq: 523, type: "triangle", dur: 0.15, vol: 0.4, delay: 0 },
        { freq: 659, type: "triangle", dur: 0.15, vol: 0.4, delay: 150 },
        { freq: 784, type: "triangle", dur: 0.15, vol: 0.4, delay: 300 },
        { freq: 1047, type: "triangle", dur: 0.30, vol: 0.45, delay: 450 }
    ]);
};

// 실패: 하강 2음 저음, 200ms+200ms
SOUND.fail = function()
{
    SOUND._sequence(
    [
        { freq: 300, freq2: 200, type: "sawtooth", dur: 0.2, vol: 0.4, delay: 0 },
        { freq: 200, freq2: 100, type: "sawtooth", dur: 0.2, vol: 0.4, delay: 200 }
    ]);
};

// 힌트: 부드러운 띵~ 중음, 200ms
SOUND.hint = function()
{
    SOUND._tone({ freq: 660, type: "sine", dur: 0.2, vol: 0.3 });
};
