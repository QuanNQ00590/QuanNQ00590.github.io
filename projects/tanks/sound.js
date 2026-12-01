// Web Audio API 기반 효과음
var audio_ctx         = null;
var last_explosion_ms = 0;

// 효과음 on/off (game.js 에서 토글)
var is_sfx_on = true;

// 첫 번째 키 입력 시 AudioContext 재개 (브라우저 자동재생 정책 대응)
document.addEventListener("keydown", function()
{
    if (audio_ctx && audio_ctx.state === "suspended") audio_ctx.resume();
});
document.addEventListener("click", function()
{
    if (audio_ctx && audio_ctx.state === "suspended") audio_ctx.resume();
});

// AudioContext 초기화 + suspended 상태면 재개 시도
function ensure_audio_ctx()
{
    if (!audio_ctx)
    {
        audio_ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audio_ctx.state === "suspended") audio_ctx.resume();
    return audio_ctx;
}

// 포탄 발사음 (노이즈 + 저음 충격파)
function make_shot_sound(ac, pitch, vol, duration)
{
    var buf_size = Math.floor(ac.sampleRate * duration);
    var buffer   = ac.createBuffer(1, buf_size, ac.sampleRate);
    var data     = buffer.getChannelData(0);
    var i;
    for (i = 0; i < buf_size; i++)
    {
        var t     = i / buf_size;
        var decay = Math.exp(-t * 18);
        data[i]   = (Math.random() * 2 - 1) * decay;
    }

    var source   = ac.createBufferSource();
    var filter   = ac.createBiquadFilter();
    var osc      = ac.createOscillator();
    var osc_gain = ac.createGain();
    var master   = ac.createGain();

    source.buffer          = buffer;
    filter.type            = "lowpass";
    filter.frequency.value = pitch;
    filter.Q.value         = 1.2;

    osc.type = "sine";
    osc.frequency.setValueAtTime(pitch * 0.18, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.06, ac.currentTime + duration);
    osc_gain.gain.setValueAtTime(vol * 0.5, ac.currentTime);
    osc_gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration * 0.6);

    master.gain.setValueAtTime(vol, ac.currentTime);
    master.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);

    source.connect(filter);
    filter.connect(master);
    osc.connect(osc_gain);
    osc_gain.connect(master);
    master.connect(ac.destination);

    source.start(ac.currentTime);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + duration);
}

// 플레이어 발사음
function play_fire_sound()
{
    if (!is_sfx_on) return;
    try { make_shot_sound(ensure_audio_ctx(), 900, 0.28, 0.13); }
    catch (e) {}
}

// 적 발사음
function play_enemy_fire_sound()
{
    if (!is_sfx_on) return;
    try { make_shot_sound(ensure_audio_ctx(), 500, 0.18, 0.11); }
    catch (e) {}
}

// 폭발음
function play_explosion_sound(size)
{
    if (!is_sfx_on) return;
    var now = Date.now();
    if (now - last_explosion_ms < 60) return;
    last_explosion_ms = now;

    var ac, i;
    try
    {
        ac = ensure_audio_ctx();

        if (size === "big")
        {
            var dur_big = 0.55;
            var buf_big = Math.floor(ac.sampleRate * dur_big);
            var buf     = ac.createBuffer(1, buf_big, ac.sampleRate);
            var data    = buf.getChannelData(0);
            for (i = 0; i < buf_big; i++)
            {
                var t   = i / buf_big;
                var env = t < 0.1 ? (t / 0.1) : Math.exp(-(t - 0.1) * 4.5);
                data[i] = (Math.random() * 2 - 1) * env;
            }
            var src1 = ac.createBufferSource();
            var lp   = ac.createBiquadFilter();
            var g1   = ac.createGain();
            src1.buffer        = buf;
            lp.type            = "lowpass";
            lp.frequency.value = 280;
            g1.gain.setValueAtTime(0.85, ac.currentTime);
            g1.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur_big);
            src1.connect(lp); lp.connect(g1); g1.connect(ac.destination);
            src1.start(ac.currentTime);

            var osc1 = ac.createOscillator();
            var og1  = ac.createGain();
            osc1.type = "sine";
            osc1.frequency.setValueAtTime(80, ac.currentTime);
            osc1.frequency.exponentialRampToValueAtTime(28, ac.currentTime + 0.25);
            og1.gain.setValueAtTime(0.7, ac.currentTime);
            og1.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.3);
            osc1.connect(og1); og1.connect(ac.destination);
            osc1.start(ac.currentTime); osc1.stop(ac.currentTime + 0.35);

            var osc2 = ac.createOscillator();
            var og2  = ac.createGain();
            osc2.type = "sawtooth";
            osc2.frequency.setValueAtTime(200, ac.currentTime);
            osc2.frequency.exponentialRampToValueAtTime(55, ac.currentTime + 0.18);
            og2.gain.setValueAtTime(0.3, ac.currentTime);
            og2.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.18);
            osc2.connect(og2); og2.connect(ac.destination);
            osc2.start(ac.currentTime); osc2.stop(ac.currentTime + 0.2);
        }
        else
        {
            var dur_sm  = 0.14;
            var buf_sm  = Math.floor(ac.sampleRate * dur_sm);
            var buf2    = ac.createBuffer(1, buf_sm, ac.sampleRate);
            var data2   = buf2.getChannelData(0);
            for (i = 0; i < buf_sm; i++)
            {
                var t2   = i / buf_sm;
                data2[i] = (Math.random() * 2 - 1) * Math.exp(-t2 * 14);
            }
            var src2 = ac.createBufferSource();
            var bp   = ac.createBiquadFilter();
            var g2   = ac.createGain();
            src2.buffer        = buf2;
            bp.type            = "bandpass";
            bp.frequency.value = 600;
            bp.Q.value         = 0.9;
            g2.gain.setValueAtTime(0.38, ac.currentTime);
            g2.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur_sm);
            src2.connect(bp); bp.connect(g2); g2.connect(ac.destination);
            src2.start(ac.currentTime);
        }
    }
    catch (e) {}
}
