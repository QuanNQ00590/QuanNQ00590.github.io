// 오디오 매니저 — BGM 은 HTMLAudioElement 로, SFX 는 Web Audio API 로 처리
// BGM 우선순위: audio/bgm/main.mp3 → main.ogg → main.wav → 절차적 폴백

// ===== 컨텍스트 / 게인 노드 =====
var audio_ctx = null;
var audio_master = null;
var audio_bgm_gain = null;
var audio_sfx_gain = null;

// ===== 설정 =====
var BGM_FILES =
[
    "audio/bgm/main.mp3",
    "audio/bgm/main.ogg",
    "audio/bgm/main.wav"
];
var BGM_VOLUME = 0.42;
var SFX_VOLUME = 0.45;

// ===== BGM 상태 =====
var bgm_audio_element = null;        // HTMLAudioElement (파일 BGM)
var bgm_media_source = null;          // MediaElementAudioSourceNode (gain 연결용)
var bgm_element_loaded = false;
var bgm_loading = false;
var bgm_failed = false;
var bgm_procedural_active = false;
var bgm_procedural_to = null;
var bgm_started_once = false;
var bgm_muted = false;

// ===== SFX 쓰로틀 =====
var last_sweep_sfx = 0;
var last_collide_sfx = 0;
var last_blip_sfx = 0;

// ===== 초기화 =====
function init_audio()
{
    try
    {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        audio_ctx = new Ctx();

        audio_master = audio_ctx.createGain();
        audio_master.gain.value = 1.0;
        audio_master.connect(audio_ctx.destination);

        audio_bgm_gain = audio_ctx.createGain();
        audio_bgm_gain.gain.value = BGM_VOLUME;
        audio_bgm_gain.connect(audio_master);

        audio_sfx_gain = audio_ctx.createGain();
        audio_sfx_gain.gain.value = SFX_VOLUME;
        audio_sfx_gain.connect(audio_master);
    }
    catch (e)
    {
        console.log("[audio] AudioContext init failed:", e);
        audio_ctx = null;
        return;
    }

    try_load_bgm_element(0);
}

// BGM 파일 로드 — HTMLAudioElement 로 시도
function try_load_bgm_element(idx)
{
    if (idx >= BGM_FILES.length)
    {
        bgm_failed = true;
        bgm_loading = false;
        console.log("[audio] All BGM files failed, will use procedural fallback");
        if (bgm_started_once && !bgm_procedural_active)
        {
            start_procedural_bgm();
        }
        return;
    }

    bgm_loading = true;
    var url = BGM_FILES[idx];
    console.log("[audio] Trying BGM file: " + url);

    var audio = new Audio();
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = BGM_VOLUME;

    var done = false;

    var on_loaded = function()
    {
        if (done)
        {
            return;
        }
        done = true;
        bgm_audio_element = audio;
        bgm_element_loaded = true;
        bgm_loading = false;
        console.log("[audio] BGM file ready: " + url);
        if (bgm_started_once && !bgm_procedural_active)
        {
            play_bgm_via_element();
        }
    };

    var on_error = function(e)
    {
        if (done)
        {
            return;
        }
        done = true;
        console.log("[audio] BGM file failed: " + url, e && e.message ? e.message : "");
        try_load_bgm_element(idx + 1);
    };

    audio.addEventListener("canplaythrough", on_loaded);
    audio.addEventListener("loadeddata", on_loaded);
    audio.addEventListener("error", on_error);

    try
    {
        audio.src = url;
        audio.load();
    }
    catch (e)
    {
        on_error(e);
    }
}

// 첫 사용자 입력 시 호출
function audio_unlock_and_start_bgm()
{
    if (!audio_ctx)
    {
        return;
    }
    if (bgm_started_once)
    {
        if (audio_ctx.state === "suspended")
        {
            try { audio_ctx.resume(); } catch (e) {}
        }
        return;
    }
    bgm_started_once = true;

    if (audio_ctx.state === "suspended")
    {
        try
        {
            var p = audio_ctx.resume();
            if (p && typeof p.then === "function")
            {
                p.then(start_bgm_now, start_bgm_now);
                return;
            }
        }
        catch (e)
        {
            // 무시하고 동기 경로
        }
    }
    start_bgm_now();
}

// 실제 BGM 시작 (resume 완료 후 호출됨)
function start_bgm_now()
{
    if (!audio_ctx)
    {
        return;
    }
    // 광고 재생 중에는 BGM 을 시작하지 않는다
    if (typeof GDSDK !== "undefined" && GDSDK.adPlaying)
    {
        return;
    }
    if (bgm_procedural_active)
    {
        return;
    }
    if (bgm_audio_element && !bgm_audio_element.paused)
    {
        return;
    }

    if (bgm_element_loaded && bgm_audio_element)
    {
        play_bgm_via_element();
    }
    else if (!bgm_loading)
    {
        start_procedural_bgm();
    }
    // 로딩 중이면 로드 콜백이 자동 시작
}

// HTMLAudioElement 로 BGM 재생
// file:// 환경에서는 createMediaElementSource 가 CORS 로 막혀 출력이 0 이 되므로
// element 를 Web Audio 에 연결하지 않고 element.volume 으로 직접 제어
function play_bgm_via_element()
{
    if (!bgm_audio_element)
    {
        return;
    }
    // 광고 재생 중에는 BGM 을 재생하지 않는다 (canplaythrough 재시도로 되살아나는 것 방지)
    if (typeof GDSDK !== "undefined" && GDSDK.adPlaying)
    {
        return;
    }

    bgm_audio_element.volume = bgm_muted ? 0 : BGM_VOLUME;

    var play_promise;
    try
    {
        play_promise = bgm_audio_element.play();
    }
    catch (e)
    {
        console.log("[audio] play() threw:", e);
        if (!bgm_procedural_active)
        {
            start_procedural_bgm();
        }
        return;
    }

    if (play_promise && play_promise.catch)
    {
        play_promise.catch(function(e)
        {
            console.log("[audio] play() rejected:", e);
            if (!bgm_procedural_active)
            {
                start_procedural_bgm();
            }
        });
        play_promise.then(function() { console.log("[audio] BGM playback started"); }, function() {});
    }
    else
    {
        console.log("[audio] BGM playback started (no promise)");
    }
}

// BGM 음소거 / 해제 — element + gain 양쪽 처리
function audio_set_bgm_mute(muted)
{
    bgm_muted = muted;
    // HTMLAudioElement 의 볼륨도 직접 (createMediaElementSource 실패 시 폴백 대비)
    if (bgm_audio_element)
    {
        bgm_audio_element.volume = muted ? 0 : BGM_VOLUME;
    }
    if (audio_bgm_gain && audio_ctx)
    {
        var t = audio_ctx.currentTime;
        audio_bgm_gain.gain.cancelScheduledValues(t);
        audio_bgm_gain.gain.linearRampToValueAtTime(muted ? 0 : BGM_VOLUME, t + 0.15);
    }
}

// SFX 음소거 / 해제
function audio_set_sfx_mute(muted)
{
    if (!audio_sfx_gain || !audio_ctx)
    {
        return;
    }
    var t = audio_ctx.currentTime;
    audio_sfx_gain.gain.cancelScheduledValues(t);
    audio_sfx_gain.gain.linearRampToValueAtTime(muted ? 0 : SFX_VOLUME, t + 0.15);
}

// ===== 절차적 BGM (파일 없을 때 폴백) =====

function start_procedural_bgm()
{
    if (!audio_ctx || bgm_procedural_active)
    {
        return;
    }
    // 광고 재생 중에는 절차적 BGM 을 시작하지 않는다
    if (typeof GDSDK !== "undefined" && GDSDK.adPlaying)
    {
        return;
    }
    console.log("[audio] Starting procedural BGM fallback");
    bgm_procedural_active = true;
    var t = audio_ctx.currentTime + 0.05;
    schedule_bgm_loop(t);
}

function schedule_bgm_loop(start_time)
{
    if (!bgm_procedural_active || !audio_ctx)
    {
        return;
    }

    var bpm = 64;
    var beat = 60 / bpm;

    var chords =
    [
        [130.81, 164.81, 196.00],
        [110.00, 130.81, 164.81],
        [87.31,  110.00, 130.81],
        [98.00,  123.47, 146.83]
    ];
    var chord_dur = 4 * beat;

    var melody =
    [
        [{f: 392.00, t: 0,   d: 1.5}, {f: 523.25, t: 1.5, d: 1.0}, {f: 587.33, t: 2.5, d: 1.5}],
        [{f: 523.25, t: 0,   d: 1.0}, {f: 440.00, t: 1.0, d: 1.0}, {f: 329.63, t: 2.0, d: 2.0}],
        [{f: 349.23, t: 0,   d: 1.5}, {f: 440.00, t: 1.5, d: 0.5}, {f: 523.25, t: 2.0, d: 2.0}],
        [{f: 587.33, t: 0,   d: 1.0}, {f: 493.88, t: 1.0, d: 0.5}, {f: 392.00, t: 1.5, d: 2.5}]
    ];

    for (var i = 0; i < chords.length; i++)
    {
        var chord_start = start_time + i * chord_dur;
        play_bgm_chord(chords[i], chord_start, chord_dur);

        var mline = melody[i];
        for (var j = 0; j < mline.length; j++)
        {
            var n = mline[j];
            play_bgm_melody_note(n.f, chord_start + n.t * beat, n.d * beat);
        }
    }

    var loop_dur = chords.length * chord_dur;
    bgm_procedural_to = setTimeout(function()
    {
        schedule_bgm_loop(start_time + loop_dur);
    }, Math.max(100, (loop_dur - 0.2) * 1000));
}

function play_bgm_chord(freqs, start, dur)
{
    for (var i = 0; i < freqs.length; i++)
    {
        bgm_pad_voice(freqs[i], start, dur);
    }
}

function bgm_pad_voice(freq, start, dur)
{
    if (!audio_ctx)
    {
        return;
    }
    var osc1 = audio_ctx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.value = freq;

    var osc2 = audio_ctx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.value = freq * 2.003;

    var g = audio_ctx.createGain();
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(0.07, start + 0.3);
    g.gain.linearRampToValueAtTime(0.07, start + dur - 0.4);
    g.gain.linearRampToValueAtTime(0, start + dur);

    var g2 = audio_ctx.createGain();
    g2.gain.value = 0.4;
    osc2.connect(g2);
    g2.connect(g);
    osc1.connect(g);
    g.connect(audio_bgm_gain);

    osc1.start(start);
    osc1.stop(start + dur + 0.1);
    osc2.start(start);
    osc2.stop(start + dur + 0.1);
}

function play_bgm_melody_note(freq, start, dur)
{
    if (!audio_ctx)
    {
        return;
    }
    var osc = audio_ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = freq;

    var g = audio_ctx.createGain();
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(0.05, start + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);

    osc.connect(g);
    g.connect(audio_bgm_gain);
    osc.start(start);
    osc.stop(start + dur + 0.1);
}

// ===== SFX =====

function sfx_play_throw()
{
    if (!audio_ctx)
    {
        return;
    }
    var t = audio_ctx.currentTime;
    var dur = 0.5;
    var bs = Math.floor(audio_ctx.sampleRate * dur);
    var buf = audio_ctx.createBuffer(1, bs, audio_ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < bs; i++)
    {
        data[i] = (Math.random() * 2 - 1) * 0.4;
    }
    var src = audio_ctx.createBufferSource();
    src.buffer = buf;

    var filter = audio_ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 700;
    filter.Q.value = 0.8;

    var g = audio_ctx.createGain();
    g.gain.setValueAtTime(0.55, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(audio_sfx_gain);
    src.start(t);
    src.stop(t + dur);
}

function sfx_play_collision()
{
    if (!audio_ctx)
    {
        return;
    }
    var now = performance.now();
    if (now - last_collide_sfx < 60)
    {
        return;
    }
    last_collide_sfx = now;

    var t = audio_ctx.currentTime;

    var osc = audio_ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(70, t + 0.15);

    var g = audio_ctx.createGain();
    g.gain.setValueAtTime(0.55, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    osc.connect(g);
    g.connect(audio_sfx_gain);
    osc.start(t);
    osc.stop(t + 0.22);

    var dur = 0.05;
    var bs = Math.floor(audio_ctx.sampleRate * dur);
    var buf2 = audio_ctx.createBuffer(1, bs, audio_ctx.sampleRate);
    var data2 = buf2.getChannelData(0);
    for (var i = 0; i < bs; i++)
    {
        data2[i] = (Math.random() * 2 - 1) * 0.5 * (1 - i / bs);
    }
    var src2 = audio_ctx.createBufferSource();
    src2.buffer = buf2;
    var ng = audio_ctx.createGain();
    ng.gain.value = 0.35;
    src2.connect(ng);
    ng.connect(audio_sfx_gain);
    src2.start(t);
}

function sfx_play_sweep()
{
    if (!audio_ctx)
    {
        return;
    }
    var now = performance.now();
    if (now - last_sweep_sfx < 100)
    {
        return;
    }
    last_sweep_sfx = now;

    var t = audio_ctx.currentTime;
    var dur = 0.14;
    var bs = Math.floor(audio_ctx.sampleRate * dur);
    var buf = audio_ctx.createBuffer(1, bs, audio_ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < bs; i++)
    {
        data[i] = (Math.random() * 2 - 1) * 0.45 * Math.sin(Math.PI * i / bs);
    }
    var src = audio_ctx.createBufferSource();
    src.buffer = buf;

    var filter = audio_ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 1800;

    var g = audio_ctx.createGain();
    g.gain.value = 0.4;

    src.connect(filter);
    filter.connect(g);
    g.connect(audio_sfx_gain);
    src.start(t);
}

function sfx_play_blip()
{
    if (!audio_ctx)
    {
        return;
    }
    var now = performance.now();
    if (now - last_blip_sfx < 50)
    {
        return;
    }
    last_blip_sfx = now;

    var t = audio_ctx.currentTime;
    var osc = audio_ctx.createOscillator();
    osc.type = "square";
    osc.frequency.value = 660;

    var g = audio_ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

    osc.connect(g);
    g.connect(audio_sfx_gain);
    osc.start(t);
    osc.stop(t + 0.1);
}

function sfx_play_confirm()
{
    if (!audio_ctx)
    {
        return;
    }
    var t = audio_ctx.currentTime;
    short_tone(440, t,       0.08, 0.25);
    short_tone(660, t + 0.07, 0.10, 0.25);
}

function sfx_play_back()
{
    if (!audio_ctx)
    {
        return;
    }
    var t = audio_ctx.currentTime;
    short_tone(440, t,       0.08, 0.22);
    short_tone(294, t + 0.07, 0.12, 0.22);
}

function sfx_play_score()
{
    if (!audio_ctx)
    {
        return;
    }
    var t = audio_ctx.currentTime;
    short_tone(523.25, t,       0.18, 0.25);
    short_tone(659.25, t + 0.12, 0.18, 0.25);
    short_tone(783.99, t + 0.24, 0.5,  0.28);
}

function short_tone(freq, t, dur, vol)
{
    if (!audio_ctx)
    {
        return;
    }
    var osc = audio_ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;

    var g = audio_ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(g);
    g.connect(audio_sfx_gain);
    osc.start(t);
    osc.stop(t + dur + 0.05);
}
