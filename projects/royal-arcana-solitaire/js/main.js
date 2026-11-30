// 게임 부트스트랩 - 초기화 및 타이머 루프

// 카드 이미지 프리로드 - 첫 게임 시 버벅임 방지
var PRELOADED_IMAGES = [];
function preload_card_images()
{
    var suits = ["spade", "heart", "diamond", "clover"];
    var ranks = ["a","2","3","4","5","6","7","8","9","10","j","q","k"];
    var s, r;
    for (s = 0; s < suits.length; s++)
    {
        for (r = 0; r < ranks.length; r++)
        {
            var im = new Image();
            im.src = "image/card/" + suits[s] + "_" + ranks[r] + ".png";
            PRELOADED_IMAGES.push(im);
        }
    }
    var back = new Image();
    back.src = "image/card/card_back.png";
    PRELOADED_IMAGES.push(back);
}

// 페이지 로드 시 초기화
function on_window_load()
{
    // 카드 이미지 프리로드
    preload_card_images();

    // AZE: 화면 비율 fit (zoom 기반)
    if (typeof fit_screen === "function") { fit_screen(); }

    attach_input_handlers();
    show_main_menu();

    if (typeof mainmenu_init === "function") { mainmenu_init(); }

    setInterval(tick_timer, 500);
}

// 0.5초마다 타이머 갱신
function tick_timer()
{
    if (!game_state.running) { return; }
    if (game_state.paused) { return; }
    game_state.elapsed_ms = Date.now() - game_state.start_time;
    render_timer();
}

// DOM 로드 대기
if (document.readyState === "loading")
{
    document.addEventListener("DOMContentLoaded", on_window_load, false);
}
else
{
    on_window_load();
}
