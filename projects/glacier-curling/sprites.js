// Custom Nordic Aurora Vector Sprites & Palette
var SPRITES = {
    stone_red:  "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%0A%20%20%20%20%3Cdefs%3E%3CradialGradient%20id%3D%22g1%22%20cx%3D%2240%25%22%20cy%3D%2235%25%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23fda4af%22%2F%3E%3Cstop%20offset%3D%2255%25%22%20stop-color%3D%22%23e11d48%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%234c0519%22%2F%3E%3C%2FradialGradient%3E%3C%2Fdefs%3E%0A%20%20%20%20%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2256%22%20fill%3D%22%231e293b%22%20stroke%3D%22%23fbbf24%22%20stroke-width%3D%225%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2244%22%20fill%3D%22url(%23g1)%22%2F%3E%0A%20%20%20%20%3Cpolygon%20points%3D%2264%2C34%2084%2C64%2064%2C94%2044%2C64%22%20fill%3D%22%23fff1f2%22%20fill-opacity%3D%220.35%22%2F%3E%0A%20%20%20%20%3Crect%20x%3D%2244%22%20y%3D%2254%22%20width%3D%2240%22%20height%3D%2220%22%20rx%3D%2210%22%20fill%3D%22%23fbbf24%22%20stroke%3D%22%2378350f%22%20stroke-width%3D%223%22%2F%3E%0A%20%20%3C%2Fsvg%3E",
    stone_blue: "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%0A%20%20%20%20%3Cdefs%3E%3CradialGradient%20id%3D%22g2%22%20cx%3D%2240%25%22%20cy%3D%2235%25%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23a5f3fc%22%2F%3E%3Cstop%20offset%3D%2255%25%22%20stop-color%3D%22%230284c7%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23082f49%22%2F%3E%3C%2FradialGradient%3E%3C%2Fdefs%3E%0A%20%20%20%20%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2256%22%20fill%3D%22%230f172a%22%20stroke%3D%22%2338bdf8%22%20stroke-width%3D%225%22%2F%3E%0A%20%20%20%20%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2244%22%20fill%3D%22url(%23g2)%22%2F%3E%0A%20%20%20%20%3Cpolygon%20points%3D%2264%2C32%2090%2C64%2064%2C96%2038%2C64%22%20fill%3D%22%23ecfeff%22%20fill-opacity%3D%220.35%22%2F%3E%0A%20%20%20%20%3Crect%20x%3D%2244%22%20y%3D%2254%22%20width%3D%2240%22%20height%3D%2220%22%20rx%3D%2210%22%20fill%3D%22%2338bdf8%22%20stroke%3D%22%230c4a6e%22%20stroke-width%3D%223%22%2F%3E%0A%20%20%3C%2Fsvg%3E",
    broom:      "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%0A%20%20%20%20%3Cline%20x1%3D%2222%22%20y1%3D%22106%22%20x2%3D%2288%22%20y2%3D%2240%22%20stroke%3D%22%23e2e8f0%22%20stroke-width%3D%2210%22%20stroke-linecap%3D%22round%22%2F%3E%0A%20%20%20%20%3Cline%20x1%3D%2222%22%20y1%3D%22106%22%20x2%3D%2288%22%20y2%3D%2240%22%20stroke%3D%22%2338bdf8%22%20stroke-width%3D%224%22%20stroke-linecap%3D%22round%22%2F%3E%0A%20%20%20%20%3Crect%20x%3D%2274%22%20y%3D%2218%22%20width%3D%2240%22%20height%3D%2222%22%20rx%3D%226%22%20transform%3D%22rotate(45%2094%2029)%22%20fill%3D%22%230f172a%22%20stroke%3D%22%23fbbf24%22%20stroke-width%3D%224%22%2F%3E%0A%20%20%20%20%3Cpath%20d%3D%22M88%2018%20L112%2042%22%20stroke%3D%22%2338bdf8%22%20stroke-width%3D%225%22%20stroke-linecap%3D%22round%22%2F%3E%0A%20%20%3C%2Fsvg%3E"
};
var SPRITE_IMAGES = {};
function load_sprites() {
    for (var key in SPRITES) {
        if (SPRITES.hasOwnProperty(key)) {
            var img = new Image();
            img.src = SPRITES[key];
            SPRITE_IMAGES[key] = img;
        }
    }
}
load_sprites();

var COLORS = {
    bg:            "#050d1a",
    ice:           "#e8f7ff",
    ice_dark:      "#b2d8eb",
    ice_line:      "#7fb7d4",
    rink_margin:      "#0c2238",
    rink_margin_edge: "#04101d",
    hog_line:      "#f43f5e",
    tee_line:      "#475569",

    house_outer:   "#0284c7",
    house_white:   "#f8fafc",
    house_red:     "#e11d48",
    button:        "#fbbf24",

    stone_red:     "#e11d48",
    stone_blue:    "#06b6d4",
    stone_outline: "#0f172a",
    stone_handle:  "#e2e8f0",

    text:          "#f8fafc",
    text_dim:      "#cbd5e1",
    text_mute:     "#64748b",
    panel_bg:      "rgba(6, 15, 30, 0.72)",
    sweep_glow:    "#38bdf8",

    ui_accent:        "#38bdf8",
    ui_accent_dim:    "rgba(56, 189, 248, 0.45)",
    panel_glass:      "rgba(8, 20, 38, 0.84)",
    panel_glass_top:  "rgba(30, 58, 95, 0.6)",
    panel_border:     "rgba(56, 189, 248, 0.35)",
    panel_hi:         "rgba(255, 255, 255, 0.14)",
    shadow_soft:      "rgba(0, 0, 0, 0.55)",

    ice_top:          "#f0faff",
    ice_mid:          "#d8effa",
    ice_bot:          "#b6dbee",
    ice_line_soft:    "rgba(56, 189, 248, 0.25)",
    ice_edge:         "rgba(14, 116, 144, 0.65)",

    bg_top:           "#0d243b",
    bg_bot:           "#030914",

    broom_grip:        "#0f172a",
    broom_handle:      "#1e293b",
    broom_handle_hi:   "rgba(56, 189, 248, 0.45)",
    broom_pad:         "#0c4a6e",
    broom_pad_hot:     "#06b6d4",
    broom_pad_outline: "#020617"
};