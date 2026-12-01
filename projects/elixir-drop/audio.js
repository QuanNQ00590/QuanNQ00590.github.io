// BGM / SFX 파일 경로 — bgm 폴더에 파일을 넣으면 자동으로 사용됨
var AUDIO_FILES =
{
    bgm:      "bgm/main.mp3",
    drop:     "bgm/drop.wav",
    merge:    "bgm/merge.wav",
    gameover: "bgm/gameover.wav"
};

// 볼륨 설정 (0.0 ~ 1.0)
var BGM_VOLUME = 0.5;
var SFX_VOLUME = 0.6;

// SFX 풀 크기 — 같은 효과음을 빠르게 연속 재생할 때 인스턴스를 라운드로빈으로 돌려쓴다
var SFX_POOL_SIZE = 3;

// 사용자 설정 (메뉴에서 토글)
var bgm_on = true;
var sfx_on = true;

// 내부 상태
var bgm_audio      = null;
var audio_unlocked = false;
var sfx_pool        = {};   // { name: [Audio, Audio, Audio] }
var sfx_pool_index  = {};   // 라운드로빈 인덱스

// 오디오 시스템을 초기화한다 — BGM 객체 생성 + SFX 풀 사전 로딩 + 자동 재생 차단 해제 준비
function setup_audio()
{
    bgm_audio = new Audio(AUDIO_FILES.bgm);
    bgm_audio.loop = true;
    bgm_audio.volume = BGM_VOLUME;
    bgm_audio.preload = "auto";

    // SFX 풀 사전 생성 — 매 머지/드롭마다 새 Audio() 를 만들지 않아 GC 압력과 디코딩 지연을 줄임
    setup_sfx_pool("drop");
    setup_sfx_pool("merge");
    setup_sfx_pool("gameover");

    // 브라우저/TV 의 자동 재생 정책 우회 — 첫 사용자 입력 후 재생을 시도한다
    function unlock_audio()
    {
        if (audio_unlocked) { return; }
        audio_unlocked = true;
        if (bgm_on) { safe_play(bgm_audio); }
        document.removeEventListener("keydown",    unlock_audio);
        document.removeEventListener("click",      unlock_audio);
        document.removeEventListener("touchstart", unlock_audio);
    }
    document.addEventListener("keydown",    unlock_audio);
    document.addEventListener("click",      unlock_audio);
    document.addEventListener("touchstart", unlock_audio);
}

// 특정 SFX 의 Audio 인스턴스를 SFX_POOL_SIZE 개 미리 만든다
function setup_sfx_pool(name)
{
    var path = AUDIO_FILES[name];
    if (!path) { return; }
    var pool = [];
    var i;
    for (i = 0; i < SFX_POOL_SIZE; i++)
    {
        var a = new Audio(path);
        a.volume = SFX_VOLUME;
        a.preload = "auto";
        pool.push(a);
    }
    sfx_pool[name] = pool;
    sfx_pool_index[name] = 0;
}

// 현재 씬과 bgm_on 상태에 맞춰 BGM 을 재생/정지한다 — PAUSE 에서도 계속 재생
// 광고 재생 중에는 BGM 절대 재생 금지 (SDK 이벤트보다 게임 측 콜백이 먼저 실행될 때를 방어)
function refresh_bgm(scene)
{
    if (!bgm_audio || !audio_unlocked) { return; }
    if (typeof GDSDK !== "undefined" && GDSDK.adPlaying)
    {
        try { bgm_audio.pause(); } catch (e) {}
        return;
    }
    var should_play = bgm_on && (scene === SCENE_PLAY || scene === SCENE_TITLE || scene === SCENE_PAUSE);
    if (should_play) { safe_play(bgm_audio); }
    else             { bgm_audio.pause(); }
}

// 효과음을 1회 재생 — 풀에서 다음 인스턴스를 가져와 currentTime 만 리셋해 즉시 재생
// 광고 재생 중에는 SFX 절대 재생 금지 (sfx_on 백업/복구 경로와 별개 안전망)
function play_sfx(name)
{
    if (!sfx_on) { return; }
    if (typeof GDSDK !== "undefined" && GDSDK.adPlaying) { return; }
    var pool = sfx_pool[name];
    if (!pool) { return; }
    var idx = sfx_pool_index[name];
    var a = pool[idx];
    sfx_pool_index[name] = (idx + 1) % pool.length;
    try { a.currentTime = 0; } catch (e) {}
    safe_play(a);
}

// play() 가 Promise 인 환경에서도 ES5 호환으로 안전하게 호출한다
function safe_play(audio)
{
    try
    {
        var p = audio.play();
        if (p && typeof p["catch"] === "function")
        {
            p["catch"](function() {});
        }
    }
    catch (e) {}
}

// TV / 브라우저에서 앱 종료를 시도한다 — 가능한 모든 방법을 차례로 시도
function try_exit_app()
{
    try
    {
        if (typeof tizen !== "undefined" && tizen.application)
        {
            tizen.application.getCurrentApplication().exit();
            return;
        }
    }
    catch (e) {}
    try
    {
        if (typeof webOS !== "undefined" && webOS.platformBack)
        {
            webOS.platformBack();
            return;
        }
    }
    catch (e) {}
    try { window.close(); } catch (e) {}
}
