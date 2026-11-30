// Web Audio API 기반 절차적 효과음 엔진
// 외부 오디오 파일 없이 톤/노이즈/스윕을 합성하여 카드 게임 사운드 제공

var sound_enabled = true;
var audio_ctx = null;

// localStorage 에서 사운드 설정 복원
function load_sound_pref()
{
    try
    {
        var v = window.localStorage.getItem("solitaire_sound");
        if (v === "0") { sound_enabled = false; }
        else { sound_enabled = true; }
    }
    catch (e) { sound_enabled = true; }
}

// 사운드 설정 저장
function save_sound_pref()
{
    try
    {
        window.localStorage.setItem(
            "solitaire_sound", sound_enabled ? "1" : "0");
    }
    catch (e) { /* 무시 */ }
}

// 사운드 on/off 토글 - 현재 상태 반환
function toggle_sound()
{
    sound_enabled = !sound_enabled;
    save_sound_pref();
    if (sound_enabled)
    {
        ensure_audio_ctx();
        sfx_menu_click();
    }
    return sound_enabled;
}

// 브라우저의 AutoPlay 정책 회피 - 사용자 상호작용 후 생성
function ensure_audio_ctx()
{
    if (!audio_ctx)
    {
        try
        {
            var AC = window.AudioContext || window.webkitAudioContext;
            if (AC) { audio_ctx = new AC(); }
        }
        catch (e) { audio_ctx = null; }
    }
    if (audio_ctx && audio_ctx.state === "suspended")
    {
        try { audio_ctx.resume(); } catch (e) { /* 무시 */ }
    }
    return audio_ctx;
}

// 단일 톤 재생 (기본 사인, ADSR 간단 엔벨로프)
function play_tone(freq, dur, type, vol)
{
    if (!sound_enabled) { return; }
    var ctx = ensure_audio_ctx();
    if (!ctx) { return; }
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.05);
}

// 주파수 스윕 (f1 → f2)
function play_sweep(f1, f2, dur, type, vol)
{
    if (!sound_enabled) { return; }
    var ctx = ensure_audio_ctx();
    if (!ctx) { return; }
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(f1, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(f2, 20), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.05);
}

// 노이즈 버스트 - 카드 사락 느낌
function play_noise(dur, vol, lowpass_freq)
{
    play_noise_filtered(dur, vol, "lowpass", lowpass_freq || 2000);
}

// 필터 타입을 선택 가능한 노이즈 재생 (lowpass/highpass/bandpass)
function play_noise_filtered(dur, vol, filter_type, freq)
{
    if (!sound_enabled) { return; }
    var ctx = ensure_audio_ctx();
    if (!ctx) { return; }
    var now = ctx.currentTime;
    var n = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buffer = ctx.createBuffer(1, n, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < n; i++)
    {
        data[i] = Math.random() * 2 - 1;
    }
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = filter_type;
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + dur + 0.05);
}

// ===== 게임 효과음 정의 =====

// 카드 놓기 - 부드러운 탁음 (노이즈 + 저음 톤 혼합)
function sfx_place()
{
    play_noise(0.07, 0.18, 1400);
    play_tone(200, 0.06, "sine", 0.12);
}

// 카드 뒤집기 - 종이 젖혀지는 가벼운 "fwip" 소리
// 고역 통과 노이즈로 종이 결 느낌 + 아주 짧은 고음 tick (엣지 snap)
function sfx_flip()
{
    if (!sound_enabled) { return; }
    play_noise_filtered(0.045, 0.09, "highpass", 2400);
    play_tone(3200, 0.018, "sine", 0.05);
}

// 스톡 드로우 - 셔플 노이즈
function sfx_draw()
{
    play_noise(0.12, 0.16, 3800);
    play_tone(320, 0.04, "triangle", 0.08);
}

// 파운데이션 착지 - 메이저 삼화음 (C-E-G) 상승
function sfx_foundation()
{
    if (!sound_enabled) { return; }
    play_tone(523.25, 0.25, "triangle", 0.18);
    setTimeout(function() { play_tone(659.25, 0.25, "triangle", 0.17); }, 55);
    setTimeout(function() { play_tone(783.99, 0.35, "triangle", 0.2);  }, 115);
}

// 무효 이동 - 낮은 버저
function sfx_invalid()
{
    if (!sound_enabled) { return; }
    play_tone(180, 0.12, "sawtooth", 0.1);
    setTimeout(function() { play_tone(140, 0.14, "sawtooth", 0.1); }, 70);
}

// 선택 시작 - 짧은 밝은 tick
function sfx_select()
{
    play_tone(760, 0.05, "triangle", 0.1);
}

// Undo - 두 톤으로 역방향 느낌
function sfx_undo()
{
    if (!sound_enabled) { return; }
    play_tone(520, 0.06, "triangle", 0.11);
    setTimeout(function() { play_tone(820, 0.09, "triangle", 0.11); }, 40);
}

// 힌트 - 반짝이 하이 벨
function sfx_hint()
{
    if (!sound_enabled) { return; }
    play_tone(1046.5, 0.1, "triangle", 0.14);
    setTimeout(function() { play_tone(1567.98, 0.18, "triangle", 0.14); }, 75);
}

// 승리 - 상승 아르페지오 + 마무리 화음
function sfx_win()
{
    if (!sound_enabled) { return; }
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    for (var i = 0; i < notes.length; i++)
    {
        (function(f, delay)
        {
            setTimeout(function()
            {
                play_tone(f, 0.28, "triangle", 0.18);
            }, delay);
        })(notes[i], i * 85);
    }
    setTimeout(function()
    {
        play_tone(1046.5, 0.9, "triangle", 0.16);
        play_tone(1318.5, 0.9, "triangle", 0.14);
        play_tone(1567.98, 0.9, "triangle", 0.18);
    }, 570);
}

// 메뉴 버튼 클릭
function sfx_menu_click()
{
    play_tone(680, 0.06, "triangle", 0.13);
}

// 일시정지 열림
function sfx_pause_open()
{
    if (!sound_enabled) { return; }
    play_tone(440, 0.08, "triangle", 0.12);
    setTimeout(function() { play_tone(330, 0.1, "triangle", 0.1); }, 50);
}

// 초기화 - 페이지 로드 시 호출
load_sound_pref();
