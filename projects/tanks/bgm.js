// 8비트 유로댄스 BGM — Web Audio API 절차적 생성
// BPM 158 / Am-F-C-G 코드 진행 / 4마디 64스텝 루프

var bgm_ctx     = null;
var bgm_gain    = null;
var bgm_playing = false;
var bgm_sched_t = 0;
var bgm_loop_t  = null;   // setTimeout ID

// 배경음 on/off (game.js 에서 토글)
var is_bgm_on   = true;

var BGM_BPM      = 158;
var BGM_16TH     = 60 / BGM_BPM / 4;   // 16분음표 길이(초)
var BGM_AHEAD    = 0.18;                // 선행 스케줄 시간(초)
var BGM_POLL_MS  = 40;                  // 스케줄러 폴링 간격(ms)

// 음 이름 → 주파수 변환 (A4=440Hz 기준)
var BGM_SEMIS = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 };
function bgm_hz(name)
{
    if (!name) return 0;
    var n  = name.slice(0, -1);
    var oc = parseInt(name.slice(-1), 10);
    return 440 * Math.pow(2, ((oc - 4) * 12 + BGM_SEMIS[n] - 9) / 12);
}

// ── 노트 데이터 (null = 쉼표) ────────────────────────────────────────────

// 멜로디 (4마디 × 16스텝 = 64스텝)
var BGM_MEL =
[
    // Am (마디1) — 상승 후 하강
    "E5","D5", "C5",null, "B4","A4", "C5","E5",
    "A5",null, "G5","E5", "D5","C5", "E5",null,
    // F  (마디2) — 활기찬 도약
    "F5","A5", "G5","F5", "E5","D5", "C5","A4",
    "C5","F5", "E5","D5", "C5",null, "A4",null,
    // C  (마디3) — 빠른 상승
    "C5","D5", "E5","G5", "A5","G5", "E5","D5",
    "C5","E5", "G5",null, "A5","G5", "E5",null,
    // G  (마디4) — 클라이맥스 후 마무리
    "G5","F5", "E5","D5", "B4","D5", "G5",null,
    "F5","E5", "D5","B4", "G4",null, "D5",null
];

// 베이스라인 (루트 + 5도 펌핑)
var BGM_BASS =
[
    // Am
    "A2",null,"A3",null, "E3",null,"A2",null,
    "A2",null,"C3",null, "E3",null,"A2",null,
    // F
    "F2",null,"F3",null, "C3",null,"A2",null,
    "F2",null,"C3",null, "A2",null,"F2",null,
    // C
    "C3",null,"G2",null, "C3",null,"E3",null,
    "C3",null,"G2",null, "E3",null,"C3",null,
    // G
    "G2",null,"D3",null, "G2",null,"B2",null,
    "G2",null,"D3",null, "B2",null,"G2",null
];

// 코드 패드 (마디 시작 시 한 번 — 1마디 길이)
var BGM_CHORDS =
[
    ["A3","C4","E4"],   // Am
    ["F3","A3","C4"],   // F
    ["C3","E3","G3"],   // C
    ["G3","B3","D4"]    // G
];

// 드럼 패턴 (16스텝 × 반복)
var BGM_KICK = [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0];   // 4온더플로어
var BGM_SNARE= [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0];   // 2,4박
var BGM_HAT  = [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,1];   // 8분 + 마지막 꺾기

// ── 악기 합성 함수 ───────────────────────────────────────────────────────

// 킥 드럼
function bgm_kick(t)
{
    var o = bgm_ctx.createOscillator();
    var g = bgm_ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(35, t + 0.18);
    g.gain.setValueAtTime(1.1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g); g.connect(bgm_gain);
    o.start(t); o.stop(t + 0.25);
}

// 스네어
function bgm_snare(t)
{
    var len = Math.ceil(bgm_ctx.sampleRate * 0.13);
    var buf = bgm_ctx.createBuffer(1, len, bgm_ctx.sampleRate);
    var d   = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = bgm_ctx.createBufferSource();
    var hp  = bgm_ctx.createBiquadFilter();
    var g   = bgm_ctx.createGain();
    src.buffer          = buf;
    hp.type             = "highpass";
    hp.frequency.value  = 1600;
    g.gain.setValueAtTime(0.55, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    src.connect(hp); hp.connect(g); g.connect(bgm_gain);
    src.start(t);

    // 스네어 톤 (body)
    var ot = bgm_ctx.createOscillator();
    var gt = bgm_ctx.createGain();
    ot.type = "triangle";
    ot.frequency.setValueAtTime(220, t);
    ot.frequency.exponentialRampToValueAtTime(90, t + 0.07);
    gt.gain.setValueAtTime(0.28, t);
    gt.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    ot.connect(gt); gt.connect(bgm_gain);
    ot.start(t); ot.stop(t + 0.09);
}

// 하이햇
function bgm_hat(t, open)
{
    var dur = open ? 0.065 : 0.020;
    var len = Math.ceil(bgm_ctx.sampleRate * dur);
    var buf = bgm_ctx.createBuffer(1, len, bgm_ctx.sampleRate);
    var d   = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = bgm_ctx.createBufferSource();
    var hp  = bgm_ctx.createBiquadFilter();
    var g   = bgm_ctx.createGain();
    src.buffer          = buf;
    hp.type             = "highpass";
    hp.frequency.value  = 7500;
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(hp); hp.connect(g); g.connect(bgm_gain);
    src.start(t);
}

// 베이스 (사각파 — 두꺼운 8비트 베이스)
function bgm_bass(t, freq)
{
    var dur = BGM_16TH * 1.8;
    var o   = bgm_ctx.createOscillator();
    var g   = bgm_ctx.createGain();
    o.type  = "square";
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(bgm_gain);
    o.start(t); o.stop(t + dur + 0.01);
}

// 리드 멜로디 (미세 디튠 사각파 × 2 — 8비트 코러스)
function bgm_lead(t, freq)
{
    var dur = BGM_16TH * 0.82;
    var g   = bgm_ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.17, t + 0.006);
    g.gain.setValueAtTime(0.13, t + dur * 0.6);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    g.connect(bgm_gain);
    var o1 = bgm_ctx.createOscillator();
    var o2 = bgm_ctx.createOscillator();
    o1.type = "square"; o2.type = "square";
    o1.frequency.setValueAtTime(freq,         t);
    o2.frequency.setValueAtTime(freq * 1.006, t);
    o1.connect(g); o2.connect(g);
    o1.start(t); o1.stop(t + dur + 0.01);
    o2.start(t); o2.stop(t + dur + 0.01);
}

// 코드 패드 (톱니파 — 두꺼운 화음)
function bgm_chord(t, notes)
{
    var dur = BGM_16TH * 16;
    for (var n = 0; n < notes.length; n++)
    {
        var freq = bgm_hz(notes[n]);
        var o    = bgm_ctx.createOscillator();
        var g    = bgm_ctx.createGain();
        o.type   = "sawtooth";
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.038, t + 0.02);
        g.gain.setValueAtTime(0.030, t + dur * 0.7);
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(bgm_gain);
        o.start(t); o.stop(t + dur + 0.01);
    }
}

// ── 4마디 루프 스케줄링 ──────────────────────────────────────────────────

function bgm_schedule_loop(t0)
{
    for (var i = 0; i < 64; i++)
    {
        var t   = t0 + i * BGM_16TH;
        var bi  = i % 16;           // 마디 내 스텝 (0~15)
        var bar = Math.floor(i / 16); // 마디 번호 (0~3)

        // 드럼
        if (BGM_KICK [bi]) bgm_kick(t);
        if (BGM_SNARE[bi]) bgm_snare(t);
        if (BGM_HAT  [bi]) bgm_hat(t, bi % 2 === 1);

        // 코드 패드 (마디 첫 스텝)
        if (bi === 0) bgm_chord(t, BGM_CHORDS[bar]);

        // 베이스
        if (BGM_BASS[i]) bgm_bass(t, bgm_hz(BGM_BASS[i]));

        // 리드 멜로디
        if (BGM_MEL[i])  bgm_lead(t, bgm_hz(BGM_MEL[i]));
    }
    return t0 + 64 * BGM_16TH;
}

// 스케줄러 폴링 (setTimeout 기반 — setInterval보다 안정적)
function bgm_tick()
{
    if (!bgm_playing || !bgm_ctx) return;
    if (bgm_ctx.state !== "running") return;

    // 타임스탬프가 과거면 현재 시간으로 리셋
    if (bgm_sched_t < bgm_ctx.currentTime)
    {
        bgm_sched_t = bgm_ctx.currentTime + 0.05;
    }

    // 선행 구간 내 루프 예약
    while (bgm_sched_t < bgm_ctx.currentTime + BGM_AHEAD)
    {
        bgm_sched_t = bgm_schedule_loop(bgm_sched_t);
    }

    bgm_loop_t = setTimeout(bgm_tick, BGM_POLL_MS);
}

// BGM 시작 (game.js에서 bgm_start() 호출)
function bgm_start()
{
    // 배경음 OFF 상태면 시작하지 않음
    if (!is_bgm_on) return;
    // AudioContext 생성
    if (!bgm_ctx)
    {
        try
        {
            bgm_ctx  = new (window.AudioContext || window.webkitAudioContext)();
            bgm_gain = bgm_ctx.createGain();
            bgm_gain.gain.value = 0.28;
            bgm_gain.connect(bgm_ctx.destination);
        }
        catch (e) { return; }
    }

    if (bgm_playing) return;
    bgm_playing = true;
    bgm_sched_t = 0;

    // (수정) 이전 stop() 에서 미리 스케줄된 노트가 silenced 됐을 수 있음.
    // gain 을 다시 활성화하고 출력에 재연결한다 — 다음 스테이지 BGM 이 깨끗하게 시작.
    if (bgm_gain)
    {
        try { bgm_gain.disconnect(); } catch (e) {}
        bgm_gain.gain.cancelScheduledValues(bgm_ctx.currentTime);
        bgm_gain.gain.setValueAtTime(0.28, bgm_ctx.currentTime);
        bgm_gain.connect(bgm_ctx.destination);
    }

    function do_start()
    {
        bgm_sched_t = bgm_ctx.currentTime + 0.10;
        if (bgm_loop_t) { clearTimeout(bgm_loop_t); bgm_loop_t = null; }
        bgm_tick();
    }

    if (bgm_ctx.state === "running")
    {
        do_start();
    }
    else
    {
        bgm_ctx.resume().then(do_start);
    }
}

// BGM 정지
// (수정) 이전 구현은 setTimeout 만 끄고 이미 스케줄된 6초치 오실레이터는 그대로 재생 → 다음 스테이지에서 새 BGM 과 겹침.
// 마스터 gain 을 disconnect + 즉시 0 으로 만들어 모든 future-scheduled 노트를 silenced 시킴.
function bgm_stop()
{
    bgm_playing = false;
    if (bgm_loop_t) { clearTimeout(bgm_loop_t); bgm_loop_t = null; }
    if (bgm_gain && bgm_ctx)
    {
        // 짧은 페이드아웃(15ms) 후 음소거 — 갑작스런 클릭 노이즈 방지
        try
        {
            var t_now = bgm_ctx.currentTime;
            bgm_gain.gain.cancelScheduledValues(t_now);
            bgm_gain.gain.setValueAtTime(bgm_gain.gain.value, t_now);
            bgm_gain.gain.linearRampToValueAtTime(0.0001, t_now + 0.015);
        }
        catch (e) {}
        // 출력 차단 — 이미 future-scheduled 된 노트들이 destination 에 도달하지 못하게 함
        try { bgm_gain.disconnect(); } catch (e) {}
    }
}

// 사용자 키 입력 시 BGM AudioContext 재개 (정지 중이었던 경우)
document.addEventListener("keydown", function()
{
    if (bgm_ctx && bgm_ctx.state === "suspended" && bgm_playing)
    {
        bgm_ctx.resume().then(function()
        {
            bgm_sched_t = bgm_ctx.currentTime + 0.10;
            bgm_tick();
        });
    }
});
