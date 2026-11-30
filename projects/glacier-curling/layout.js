// 캔버스 화면 맞춤 — layout.js (ES5)
// 1920x1080 비율을 유지하며 화면에 맞춰 캔버스 크기를 px 로 직접 설정한다
// transform: scale() 금지 — GD 광고 오버레이가 깨지므로 style.width/height 사용

var LAYOUT_BASE_W = 1920;
var LAYOUT_BASE_H = 1080;

// 현재 창 크기에 맞춰 캔버스 표시 크기를 계산해 적용한다
function fit_canvas()
{
    var cv = document.getElementById("game_canvas");
    if (!cv)
    {
        return;
    }
    var scale = Math.min(window.innerWidth / LAYOUT_BASE_W, window.innerHeight / LAYOUT_BASE_H);
    cv.style.width  = Math.floor(LAYOUT_BASE_W * scale) + "px";
    cv.style.height = Math.floor(LAYOUT_BASE_H * scale) + "px";
}

fit_canvas();
window.addEventListener("resize", fit_canvas);
window.addEventListener("orientationchange", fit_canvas);
