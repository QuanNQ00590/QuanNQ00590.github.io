// 게임 전역 상수 및 스프라이트 경로 정의

// 카드 치수
var CARD_WIDTH = 140;
var CARD_HEIGHT = 196;

// 타블로 카드 세로 간격 (앞면 / 뒷면)
var TABLEAU_FACEUP_OFFSET = 42;
var TABLEAU_FACEDOWN_OFFSET = 18;

// 문양과 랭크 목록
var SUITS = ["spade", "heart", "diamond", "clover"];
var RANKS = [1,2,3,4,5,6,7,8,9,10,11,12,13];

// 랭크 → 파일명 토큰 매핑
var RANK_TO_TOKEN =
{
    1: "a", 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7",
    8: "8", 9: "9", 10: "10", 11: "j", 12: "q", 13: "k"
};

// 랭크 → 표시 문자
var RANK_TO_LABEL =
{
    1: "A", 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7",
    8: "8", 9: "9", 10: "10", 11: "J", 12: "Q", 13: "K"
};

// 빨강 문양 판정
var RED_SUITS = { heart: true, diamond: true };

// 카드 이미지 경로 생성 함수

var __ARCANA_SVG_CACHE = {};
function __arcana_suit_svg(suit, col) {
    if (suit === "spade") return '<path d="M50 18 C32 36 22 48 22 60 C22 71 31 78 41 78 C45 78 48 76 50 74 C52 76 55 78 59 78 C69 78 78 71 78 60 C78 48 68 36 50 18 Z M46 73 L41 86 L59 86 L54 73 Z" fill="'+col+'"/>';
    if (suit === "heart") return '<path d="M50 84 C50 84 18 62 18 39 C18 26 28 18 39 18 C45 18 48 22 50 26 C52 22 55 18 61 18 C72 18 82 26 82 39 C82 62 50 84 50 84 Z" fill="'+col+'"/>';
    if (suit === "diamond") return '<path d="M50 14 L80 50 L50 86 L20 50 Z" fill="'+col+'" stroke="#fbbf24" stroke-width="2.5"/>';
    return '<circle cx="50" cy="32" r="16" fill="'+col+'"/><circle cx="34" cy="54" r="16" fill="'+col+'"/><circle cx="66" cy="54" r="16" fill="'+col+'"/><path d="M46 58 L41 84 L59 84 L54 58 Z" fill="'+col+'"/>';
}
function card_image_path(card) {
    if (!card || !card.face_up) {
        if (__ARCANA_SVG_CACHE.back) return __ARCANA_SVG_CACHE.back;
        var backSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 196">' +
            '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e1b4b"/><stop offset="100%" stop-color="#090d1f"/></linearGradient></defs>' +
            '<rect width="140" height="196" rx="12" fill="url(#bg)" stroke="#fbbf24" stroke-width="4"/>' +
            '<rect x="10" y="10" width="120" height="176" rx="8" fill="none" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="5 3"/>' +
            '<polygon points="70,36 106,98 70,160 34,98" fill="none" stroke="#fbbf24" stroke-width="2.2"/>' +
            '<circle cx="70" cy="98" r="24" fill="#17153b" stroke="#38bdf8" stroke-width="2"/>' +
            '<polygon points="70,76 76,92 92,98 76,104 70,120 64,104 48,98 64,92" fill="#fbbf24"/>' +
            '<circle cx="24" cy="24" r="4" fill="#fbbf24"/><circle cx="116" cy="24" r="4" fill="#fbbf24"/>' +
            '<circle cx="24" cy="172" r="4" fill="#fbbf24"/><circle cx="116" cy="172" r="4" fill="#fbbf24"/>' +
            '</svg>';
        __ARCANA_SVG_CACHE.back = 'data:image/svg+xml;utf8,' + encodeURIComponent(backSvg);
        return __ARCANA_SVG_CACHE.back;
    }
    var key = card.suit + '_' + card.rank;
    if (__ARCANA_SVG_CACHE[key]) return __ARCANA_SVG_CACHE[key];
    var isRed = (card.suit === "heart" || card.suit === "diamond");
    var col = isRed ? "#e11d48" : "#0f172a";
    var accent = isRed ? "#fb7185" : "#38bdf8";
    var lbl = RANK_TO_LABEL[card.rank] || String(card.rank);
    var isRoyal = (card.rank === 1 || card.rank >= 11);
    var pip = __arcana_suit_svg(card.suit, col);
    var centerDecor = isRoyal
        ? '<rect x="28" y="48" width="84" height="100" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="2"/><g transform="translate(30,58) scale(0.8)">' + pip + '</g>' + (card.rank >= 11 ? '<polygon points="52,44 60,30 70,40 80,30 88,44" fill="#f59e0b" stroke="#92400e" stroke-width="1.5"/>' : '')
        : '<g transform="translate(32,60) scale(0.76)">' + pip + '</g>';
    var faceSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 196">' +
        '<rect width="140" height="196" rx="12" fill="#fcfaf2" stroke="#cbd5e1" stroke-width="3"/>' +
        '<rect x="6" y="6" width="128" height="184" rx="9" fill="none" stroke="'+accent+'" stroke-opacity="0.35" stroke-width="1.5"/>' +
        '<text x="16" y="34" font-family="Georgia,serif" font-size="26" font-weight="900" fill="'+col+'">'+lbl+'</text>' +
        '<g transform="translate(13,38) scale(0.24)">'+pip+'</g>' +
        '<g transform="rotate(180 70 98)">' +
        '<text x="16" y="34" font-family="Georgia,serif" font-size="26" font-weight="900" fill="'+col+'">'+lbl+'</text>' +
        '<g transform="translate(13,38) scale(0.24)">'+pip+'</g></g>' +
        centerDecor +
        '</svg>';
    __ARCANA_SVG_CACHE[key] = 'data:image/svg+xml;utf8,' + encodeURIComponent(faceSvg);
    return __ARCANA_SVG_CACHE[key];
}

// 카드 색상 반환 (red / black)
function card_color(card)
{
    if (RED_SUITS[card.suit]) { return "red"; }
    return "black";
}

// 키 코드 상수 - webOS / 일반 키보드 공통
var KEY =
{
    LEFT: 37,
    UP: 38,
    RIGHT: 39,
    DOWN: 40,
    ENTER: 13,
    SPACE: 32,
    ESC: 27,
    BACK: 461,         // webOS 리모컨 BACK
    BACKSPACE: 8,
    RED: 403,
    GREEN: 404,
    YELLOW: 405,
    BLUE: 406,
    R: 82,
    U: 85,
    H: 72,
    N: 78
};

// 기본 힌트 횟수 - 모드 무관 3 회
// 추가 힌트는 보상형 광고를 통해 제공 (input.js handle_hint)
var MAX_HINTS = 3;

// 모드에 따른 힌트 수 (현재는 모두 동일)
function hints_for_mode(mode)
{
    return MAX_HINTS;
}

// 점수 설정
var SCORE_WASTE_TO_TABLEAU = 5;
var SCORE_WASTE_TO_FOUND = 10;
var SCORE_TABLEAU_TO_FOUND = 10;
var SCORE_FLIP_CARD = 5;
var SCORE_FOUND_TO_TABLEAU = -15;
