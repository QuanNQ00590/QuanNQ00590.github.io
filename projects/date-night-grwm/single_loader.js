var _0x50a2ac = _0x41ac;
(function(_0x13b7a2, _0x2f0e3b) {
    var _0x38b000 = _0x41ac,
        _0x243e69 = _0x13b7a2();
    while (!![]) {
        try {
            var _0x3f3a2d = -parseInt(_0x38b000(0xbc)) / 0x1 + parseInt(_0x38b000(0xcc)) / 0x2 * (-parseInt(_0x38b000(0xd5)) / 0x3) + -parseInt(_0x38b000(0x127)) / 0x4 + -parseInt(_0x38b000(0x129)) / 0x5 + -parseInt(_0x38b000(0xdf)) / 0x6 + parseInt(_0x38b000(0xa5)) / 0x7 + parseInt(_0x38b000(0xd1)) / 0x8;
            if (_0x3f3a2d === _0x2f0e3b) break;
            else _0x243e69['push'](_0x243e69['shift']());
        } catch (_0x382d70) { _0x243e69['push'](_0x243e69['shift']()); }
    }
}(_0x3337, 0xccf9b), document[_0x50a2ac(0x14c)][_0x50a2ac(0xb1)] += _0x50a2ac(0x118), window['GD_OPTIONS'] = {
    'gameId': _0x50a2ac(0xf2),
    'onEvent': function(_0x23de1e) {
        var _0x2969ac = _0x50a2ac;
        switch (_0x23de1e[_0x2969ac(0x12d)]) {
            case 'SDK_GAME_START':
                adDone();
                break;
            case _0x2969ac(0xdb):
                typeof game != _0x2969ac(0x14b) && (game[_0x2969ac(0x13f)] = !![]);
                break;
            case _0x2969ac(0x111):
                break;
            case 'SDK_GDPR_TARGETING':
                break;
            case _0x2969ac(0x12e):
                rewardAdWatchComplete();
                break;
        }
    }
}, function(_0xcf339e, _0xfe24aa, _0x34a37f) {
    var _0x1d996d = _0x50a2ac,
        _0x436266, _0x3cc063 = _0xcf339e[_0x1d996d(0x12c)](_0xfe24aa)[0x0];
    if (_0xcf339e[_0x1d996d(0x13e)](_0x34a37f)) return;
    _0x436266 = _0xcf339e[_0x1d996d(0xc1)](_0xfe24aa), _0x436266['id'] = _0x34a37f, _0x436266['src'] = "data:text/javascript,void(0)", _0x3cc063[_0x1d996d(0xeb)][_0x1d996d(0xf0)](_0x436266, _0x3cc063);
}(document, _0x50a2ac(0xfc), _0x50a2ac(0xe0)));

function _0x41ac(_0x101db7, _0x5e2bc4) { var _0x3337a7 = _0x3337(); return _0x41ac = function(_0x41ac9b, _0x9d18c1) { _0x41ac9b = _0x41ac9b - 0xa2; var _0x5e100b = _0x3337a7[_0x41ac9b]; return _0x5e100b; }, _0x41ac(_0x101db7, _0x5e2bc4); }

function adDone() {
    var _0x22f43d = _0x50a2ac;
    !prerollDone && prerollAdDone();
    if (typeof game != 'undefined' && game != null) game[_0x22f43d(0x13f)] = ![];
    resumeGame();
}

function rewardAdWatchComplete() {
    var _0xfd7f4e = _0x50a2ac;
    window[_0xfd7f4e(0x139)](!![]);
}

function rewardAdWatchIncompleteComplete() { window['rewardClosed'](![]); }
is_api = {
    'DEBUGGING': !![],
    'googleAnalytics': !![],
    'log': function() {
        var _0x34e16d = _0x50a2ac,
            _0x37c2f4 = '';
        for (i = 0x0; i < arguments[_0x34e16d(0x141)]; i++) _0x37c2f4 += arguments[i] + '\x20';
        this['DEBUGGING'] && console[_0x34e16d(0xa8)](_0x37c2f4);
    },
    'phaserSource': _0x50a2ac(0x101),
    'coreSource': _0x50a2ac(0xf1),
    'secondCoreSource': _0x50a2ac(0xb0),
    'gd_api': null
}, is_preloader = {
    'assetsPath': _0x50a2ac(0x13d),
    'slowDown': 0x0,
    'addPreloader': function() {
        var _0xc5ac02 = _0x50a2ac;
        console['log'](_0xc5ac02(0x11a));
        if (typeof abTesting !== _0xc5ac02(0x14b) && abTesting) generateAB();
        contentDiv = document['getElementById']('content'), contentDiv[_0xc5ac02(0x13c)][_0xc5ac02(0xc7)] = 0x0;
        var _0x5cc8f9 = document['head']['appendChild'](document[_0xc5ac02(0xc1)](_0xc5ac02(0xc2)));
        _0x5cc8f9['type'] = _0xc5ac02(0x155), _0x5cc8f9[_0xc5ac02(0x10f)] = _0xc5ac02(0x119), _0x5cc8f9[_0xc5ac02(0x134)] = is_preloader[_0xc5ac02(0x154)] + _0xc5ac02(0x116), document['head'][_0xc5ac02(0x11e)](_0x5cc8f9), preloader = document['createElement'](_0xc5ac02(0x11b)), preloader['id'] = 'preloader', preloader['style'][_0xc5ac02(0x135)] = 0x64, preloader['style']['display'] = 'none', document[_0xc5ac02(0xee)][_0xc5ac02(0x11e)](preloader), preloader[_0xc5ac02(0xe6)] = _0xc5ac02(0x104), preloader[_0xc5ac02(0x11e)](this[_0xc5ac02(0x13b)]());
        var _0x2e53c7 = document['createElement'](_0xc5ac02(0x11b));
        preloader[_0xc5ac02(0x11e)](_0x2e53c7), preloaderContent = document[_0xc5ac02(0xc1)](_0xc5ac02(0x11b)), _0x2e53c7['appendChild'](preloaderContent), _0x2e53c7['id'] = _0xc5ac02(0x131), _0x2e53c7[_0xc5ac02(0x13c)][_0xc5ac02(0xa6)] = _0xc5ac02(0xa2), preloaderContent['id'] = _0xc5ac02(0xcb), playDiv = document[_0xc5ac02(0xc1)]('div'), playDiv['id'] = 'playContainer', preloaderContent[_0xc5ac02(0x11e)](playDiv), logoDiv = document[_0xc5ac02(0xc1)](_0xc5ac02(0x11b)), logoDiv['id'] = _0xc5ac02(0xa4), preloaderContent[_0xc5ac02(0xf0)](logoDiv, playDiv), playDiv[_0xc5ac02(0x11e)](this[_0xc5ac02(0xcf)]()), genericBG = this[_0xc5ac02(0xb8)]();
    },
    'preloaderBackground': function() {
        var _0x36d9e5 = _0x50a2ac,
            _0x5efd02 = window['innerWidth'] * window[_0x36d9e5(0xb6)] / 0x2710;
        nr_of_elements = Math[_0x36d9e5(0x103)](_0x5efd02), bg_elements = [];
        for (var _0x3de7c2 = 0x1; _0x3de7c2 <= 0x14; _0x3de7c2++) {
            ii = document[_0x36d9e5(0xc1)](_0x36d9e5(0x128)), _0x3de7c2 == 0x1 && (measureSpeed = Date[_0x36d9e5(0xd6)](), ii[_0x36d9e5(0xe3)] = function() {
                var _0x3e284b = _0x36d9e5;
                measureSpeed = Date[_0x3e284b(0xd6)]() - measureSpeed;
                if (measureSpeed > 0x1f4) loadingSpeed = 0.02;
            }), ii['src'] = is_preloader[_0x36d9e5(0x154)] + _0x36d9e5(0x122) + _0x3de7c2 + _0x36d9e5(0x125), ii[_0x36d9e5(0x13c)][_0x36d9e5(0xa6)] = _0x36d9e5(0xf9), bg_elements['push'](ii);
        }
        bg = document[_0x36d9e5(0xc1)](_0x36d9e5(0x11b)), bg['style']['cssText'] = _0x36d9e5(0xd4), console[_0x36d9e5(0xa8)](_0x36d9e5(0xc3), bg[_0x36d9e5(0x13c)][_0x36d9e5(0xa6)]);
        for (var _0x2d8f9f = 0x0; _0x2d8f9f < nr_of_elements; _0x2d8f9f++) { ind = Math[_0x36d9e5(0x103)](Math[_0x36d9e5(0x11c)]() * 0x14), el = document[_0x36d9e5(0xc1)](_0x36d9e5(0x128)), el[_0x36d9e5(0x108)] = bg_elements[ind]['src'], el[_0x36d9e5(0x13c)]['cssText'] = bg_elements[ind][_0x36d9e5(0x13c)][_0x36d9e5(0xa6)], el[_0x36d9e5(0x13c)][_0x36d9e5(0xc0)] = Math['random']() * 0x64 + '%', el['style']['top'] = Math[_0x36d9e5(0x11c)]() * 0x64 + '%', el['id'] = _0x36d9e5(0xea) + _0x2d8f9f, bg[_0x36d9e5(0x11e)](el); }
        return bg;
    },
    'backgroundDiv': function() {
        var _0xaef8b9 = _0x50a2ac;
        bg = document[_0xaef8b9(0xc1)]('div'), bg[_0xaef8b9(0x13c)][_0xaef8b9(0xa6)] = _0xaef8b9(0xe1);
        var _0x230d82 = window[_0xaef8b9(0x157)] * window[_0xaef8b9(0xb6)] / 0x2710;
        nr_of_elements = Math['floor'](_0x230d82), bg_elements = [];
        for (var _0x61e6d1 = 0x1; _0x61e6d1 <= 0x14; _0x61e6d1++) { ii = document[_0xaef8b9(0xc1)](_0xaef8b9(0x128)), ii[_0xaef8b9(0x108)] = is_preloader[_0xaef8b9(0x154)] + _0xaef8b9(0x122) + _0x61e6d1 + _0xaef8b9(0x125), ii[_0xaef8b9(0x13c)]['cssText'] = 'position:absolute', bg_elements['push'](ii); }
        for (var _0x274715 = 0x0; _0x274715 < nr_of_elements; _0x274715++) { ind = Math['floor'](Math[_0xaef8b9(0x11c)]() * 0x14), el = document['createElement'](_0xaef8b9(0x128)), el[_0xaef8b9(0x108)] = bg_elements[ind][_0xaef8b9(0x108)], el[_0xaef8b9(0x13c)][_0xaef8b9(0xa6)] = bg_elements[ind][_0xaef8b9(0x13c)][_0xaef8b9(0xa6)], el[_0xaef8b9(0x13c)]['left'] = Math[_0xaef8b9(0x11c)]() * 0x64 + '%', el[_0xaef8b9(0x13c)][_0xaef8b9(0x14f)] = Math[_0xaef8b9(0x11c)]() * 0x64 + '%', el['id'] = 'bg_element_' + _0x274715, bg[_0xaef8b9(0x11e)](el); }
        return bg;
    },
    'loadingBarDiv': function() { var _0x161b52 = _0x50a2ac; return loadingDivContainer = document[_0x161b52(0xc1)](_0x161b52(0x11b)), loadingDivFull = document[_0x161b52(0xc1)](_0x161b52(0x11b)), loadingProc = document['createElement'](_0x161b52(0x11b)), loadingProcText = document['createElement'](_0x161b52(0x11b)), loadingProcText[_0x161b52(0xb1)] = '5%', loadingProcText[_0x161b52(0x13c)][_0x161b52(0xa6)] = _0x161b52(0x105), loadingProc[_0x161b52(0x13c)][_0x161b52(0xa6)] = 'width:77px;height:50px;background-image:url(' + this[_0x161b52(0x154)] + '/loading_bubble.png);left:5%;position:relative;-webkit-transform:translate(-50%,0);animation-duration:0.5s;animation-name:proc_float;animation-iteration-count:infinite;animation-direction:alternate;text-align:center;', loadingDivFull[_0x161b52(0x13c)]['cssText'] = _0x161b52(0xce), loadingDivContainer['style'][_0x161b52(0xa6)] = _0x161b52(0xb4), loadingDivContainer[_0x161b52(0x11e)](loadingDivFull), loadingDivContainer['appendChild'](loadingProc), loadingProc[_0x161b52(0x11e)](loadingProcText), loadingDivContainer; },
    'showPreloader': function() {
        var _0x46c70b = _0x50a2ac;
        preloader[_0x46c70b(0x13c)][_0x46c70b(0xc7)] = _0x46c70b(0xda);
    },
    'showPlay': function(_0x1fc8ed) {
        var _0x795028 = _0x50a2ac,
            _0x4432d9 = _0x1fc8ed['optional'][_0x795028(0x10e)];
        for (var _0x13bf70 = 0x0; _0x13bf70 < _0x4432d9[_0x795028(0x141)]; _0x13bf70++) { var _0xcf1426 = _0x4432d9[_0x13bf70]; if (_0xcf1426[_0x795028(0xc5)] === 'preloader_button') { if (_0xcf1426[_0x795028(0x140)] === '0') return ![]; } }
        return !![];
    },
    'showLogo': function(_0x4de286) { return ![]; },
    'hidePreloader': function(_0x6c021b) {
        var _0x5bc877 = _0x50a2ac;
        console[_0x5bc877(0xa8)](_0x5bc877(0xec)), TTSLoaded = !![], hidehideAll = _0x6c021b;
        if (typeof Main != 'undefined' && typeof Main[_0x5bc877(0x14e)] != _0x5bc877(0x14b) && typeof Main['Main'][_0x5bc877(0x150)] != _0x5bc877(0x14b)) Main['Main'][_0x5bc877(0x150)]();
        if (typeof Core != _0x5bc877(0x14b) && typeof Core[_0x5bc877(0x14e)] != _0x5bc877(0x14b) && typeof Core[_0x5bc877(0x14e)]['startGame'] != 'undefined') Core[_0x5bc877(0x14e)][_0x5bc877(0xde)]();
        coreFound = typeof Core != 'undefined' && typeof Core[_0x5bc877(0x14e)] != 'undefined' && typeof Core[_0x5bc877(0x14e)][_0x5bc877(0xde)] != 'undefined' || typeof Quack != 'undefined';
        if (!coreFound) intervalHandler = setInterval(checkCoreFound, 0x64);
    },
    'hidehidePreloader': function() {
        var _0x20bbbd = _0x50a2ac;
        contentDiv['style'][_0x20bbbd(0x117)] = 0x1;
        !disableAll && typeof triggerZone != _0x20bbbd(0x14b) && (typeof abTesting !== _0x20bbbd(0x14b) && abTesting && (ga(_0x20bbbd(0xbd), 'dimension1', ab), ga(_0x20bbbd(0xb3), _0x20bbbd(0xae), ab)));
        play !== undefined && (hide = !![], this[_0x20bbbd(0x11f)]());
        if (loader !== undefined && loader[_0x20bbbd(0x13c)] !== undefined) loader['style']['display'] = 'none';
        hidehideAll && (preloader[_0x20bbbd(0xe6)] = _0x20bbbd(0x123), setInterval(function() {
            var _0x220f3e = _0x20bbbd;
            preloader[_0x220f3e(0x13c)][_0x220f3e(0xc7)] = _0x220f3e(0xf3);
        }, 0x1f4));
        if (!playViz) {
            if (typeof Main != _0x20bbbd(0x14b) && typeof Main[_0x20bbbd(0x14e)] != 'undefined' && typeof Main[_0x20bbbd(0x14e)]['startTTS'] != _0x20bbbd(0x14b)) Main[_0x20bbbd(0x14e)][_0x20bbbd(0x150)]();
            if (typeof Core != _0x20bbbd(0x14b) && typeof Core[_0x20bbbd(0x14e)] != _0x20bbbd(0x14b) && typeof Core[_0x20bbbd(0x14e)][_0x20bbbd(0xde)] != _0x20bbbd(0x14b)) Core['Main'][_0x20bbbd(0xde)]();
            preloader[_0x20bbbd(0xe6)] = _0x20bbbd(0x123), setInterval(function() {
                var _0x4cb7df = _0x20bbbd;
                preloader[_0x4cb7df(0x13c)]['display'] = 'none';
            }, 0x1f4);
        }
    },
    'hideLoading': function() {
        var _0x250790 = _0x50a2ac;
        loadingDivContainer[_0x250790(0x13c)]['display'] = _0x250790(0xf3), play[_0x250790(0x13c)]['display'] = _0x250790(0xda), pd['style']['display'] = _0x250790(0xda), play[_0x250790(0xe6)] = _0x250790(0x140), play[_0x250790(0x153)](_0x250790(0x10a), this[_0x250790(0xa3)]), play[_0x250790(0x153)](_0x250790(0x100), this[_0x250790(0xa3)]);
    },
    'playVisible': function() {
        var _0x12c1cd = _0x50a2ac;
        play[_0x12c1cd(0xbf)]('webkitAnimationEnd', this[_0x12c1cd(0xa3)]), play['removeEventListener'](_0x12c1cd(0x100), this[_0x12c1cd(0xa3)]), play['className'] = 'scaleOnHover';
    },
    'updateLoadingBar': function() {
        var _0x1576a0 = _0x50a2ac;
        currentLoading += loadingSpeed;
        if (TTSLoaded) loadingSpeed = 0x1;
        else {
            if (currentLoading > 0x46 && this[_0x1576a0(0xf6)] == 0x0) loadingSpeed = loadingSpeed / 0x2, this[_0x1576a0(0xf6)]++;
            else {
                if (currentLoading > 0x50 && this[_0x1576a0(0xf6)] == 0x1) loadingSpeed = loadingSpeed / 0x2, this[_0x1576a0(0xf6)]++;
                else {
                    if (currentLoading > 0x5a && this[_0x1576a0(0xf6)] == 0x2) loadingSpeed = loadingSpeed / 0x2, this[_0x1576a0(0xf6)]++;
                    else currentLoading > 0x61 && (loadingSpeed = 0x0);
                }
            }
        }
        if (!loadingDivFull) return;
        loadingDivFull[_0x1576a0(0x13c)]['width'] = currentLoading + '%', loadingProc[_0x1576a0(0x13c)][_0x1576a0(0xc0)] = currentLoading + '%', loadingProcText[_0x1576a0(0xb1)] = Math[_0x1576a0(0x103)](currentLoading) + '%', currentLoading >= 0x64 && (is_preloader[_0x1576a0(0x149)](), clearInterval(loadingInterval));
    }
}, hidePreloader = is_preloader[_0x50a2ac(0x144)];
var site = '',
    game_name = '',
    recievedJson = null,
    publisherFinal = null,
    flag, adblockOn = ![],
    customPublisher = null,
    params_from_url = location[_0x50a2ac(0x134)]['split']('?'),
    gameDim = { 'width': 0x320, 'height': 0x258 },
    siteToCompare = '',
    cmsIsDown = ![],
    topDomain = '',
    contentDiv, counterForSomething = getTimeNowInSeconds(),
    xmlRequest1 = new XMLHttpRequest(),
    preloader, spin, image, preloaderLink, play, loader, playViz, disableAll = ![],
    preloaderContent, heart, loadingDivContainer, loadingDivFull, currentLoading = 0x5,
    loadingInterval, loadingSpeed = 0.2,
    loadingProcText, loadingProc, TTSLoaded = ![],
    hidehideAll = ![],
    measureSpeed = 0x0,
    genericBG, ab = 'A';
document[_0x50a2ac(0x14c)][_0x50a2ac(0xb1)] += _0x50a2ac(0x118);

function generateAB() {
    var _0x2d7566 = _0x50a2ac,
        _0x3ca321 = Math[_0x2d7566(0x11c)]();
    ab = _0x3ca321 >= 0.5 ? 'A' : 'B';
}

function startScript() {
    var _0x47bd1c = _0x50a2ac;
    console[_0x47bd1c(0xa8)](_0x47bd1c(0xb2)), loadConfig(), is_preloader['addPreloader']();
    return;
    var _0x28afa6 = document[_0x47bd1c(0xc1)](_0x47bd1c(0xfc));
    _0x28afa6[_0x47bd1c(0xe9)] = _0x47bd1c(0x156), document['head'][_0x47bd1c(0x11e)](_0x28afa6), _0x28afa6[_0x47bd1c(0xe3)] = loadConfig, _0x28afa6[_0x47bd1c(0x108)] = is_api[_0x47bd1c(0x145)];
}

function loadConfig() {
    var _0x349762 = _0x50a2ac,
        _0x5d3a3b = new XMLHttpRequest();
    _0x5d3a3b['onreadystatechange'] = function() {
        var _0x2ff5ed = _0x41ac;
        _0x5d3a3b[_0x2ff5ed(0xd2)] == 0x4 && _0x5d3a3b[_0x2ff5ed(0xf5)] == 0xc8 && (recievedJson = JSON[_0x2ff5ed(0x147)](_0x5d3a3b[_0x2ff5ed(0x132)]), config = publisher = publisherFinal = recievedJson[_0x2ff5ed(0xd0)][0x0], gameCanRun(), window[_0x2ff5ed(0xc9)] = recievedJson, window[_0x2ff5ed(0xd8)] = publisher, document[_0x2ff5ed(0xed)] = recievedJson['title'], loadingInterval = setInterval(is_preloader['updateLoadingBar'], 0xa), linkAndPlay(recievedJson, publisher));
    }, _0x5d3a3b[_0x349762(0xd9)]('GET', 'config.json', !![]), _0x5d3a3b[_0x349762(0xad)](_0x349762(0x137), _0x349762(0xfa)), _0x5d3a3b[_0x349762(0xba)] = 0x1388, _0x5d3a3b[_0x349762(0xfe)](_0x349762(0xd3)), _0x5d3a3b[_0x349762(0x115)](null);
}
var coreFound = ![],
    intervalHandler = -0x1;

function prerollAdDone() {
    var _0x22b776 = _0x50a2ac;
    console[_0x22b776(0xa8)](_0x22b776(0xaf)), preloader['className'] = 'fadeout', prerollDone = !![];
    if (play) play[_0x22b776(0x109)] = function() {};
    setInterval(function() {
        var _0x4045e4 = _0x22b776;
        preloader[_0x4045e4(0x13c)][_0x4045e4(0xc7)] = _0x4045e4(0xf3);
    }, 0x1f4);
    if (typeof Main != _0x22b776(0x14b) && typeof Main[_0x22b776(0x14e)] != 'undefined' && typeof Main[_0x22b776(0x14e)]['startTTS'] != _0x22b776(0x14b)) Main['Main'][_0x22b776(0x150)]();
    if (typeof Core != _0x22b776(0x14b) && typeof Core[_0x22b776(0x14e)] != _0x22b776(0x14b) && typeof Core[_0x22b776(0x14e)]['startGame'] != _0x22b776(0x14b)) Core[_0x22b776(0x14e)][_0x22b776(0xde)]();
    coreFound = typeof Core != 'undefined' && typeof Core['Main'] != _0x22b776(0x14b) && typeof Core[_0x22b776(0x14e)][_0x22b776(0xde)] != _0x22b776(0x14b) || typeof Quack != _0x22b776(0x14b);
    if (!coreFound) intervalHandler = setInterval(checkCoreFound, 0x64);
}

function checkCoreFound() {
    var _0x56be29 = _0x50a2ac;
    if (coreFound) return;
    console[_0x56be29(0xa8)]('FOUND\x20-\x20BEFORE', coreFound), typeof Core != 'undefined' && typeof Core[_0x56be29(0x14e)] != 'undefined' && typeof Core[_0x56be29(0x14e)][_0x56be29(0xde)] != 'undefined' && (Core[_0x56be29(0x14e)][_0x56be29(0xde)](), clearInterval(intervalHandler), console[_0x56be29(0xa8)]('FOUND\x20-\x20IN', coreFound)), coreFound = typeof Core != _0x56be29(0x14b) && typeof Core[_0x56be29(0x14e)] != 'undefined' && typeof Core[_0x56be29(0x14e)]['startGame'] != _0x56be29(0x14b) || typeof Quack != _0x56be29(0x14b), console[_0x56be29(0xa8)](_0x56be29(0x13a), coreFound);
}

function linkAndPlay(_0x195005, _0x4b7fd0) {
    var _0x4d223c = _0x50a2ac;
    preloader[_0x4d223c(0x13c)][_0x4d223c(0xc7)] = _0x4d223c(0xda);
    var _0x2145a4 = document[_0x4d223c(0xc1)]('img');
    _0x2145a4[_0x4d223c(0x13c)][_0x4d223c(0xa6)] = _0x4d223c(0xf7), _0x2145a4[_0x4d223c(0x138)] = function() { return ![]; }, _0x2145a4[_0x4d223c(0xe3)] = function() {
        var _0x150708 = _0x4d223c;
        logoDiv[_0x150708(0x11e)](_0x2145a4), _0x2145a4['className'] = _0x150708(0x104);
    }, _0x2145a4['src'] = is_preloader[_0x4d223c(0x154)] + _0x4d223c(0x133), (playViz = is_preloader['showPlay'](_0x4b7fd0)) && (pd = document['createElement']('div'), playDiv[_0x4d223c(0x11e)](pd), play = document['createElement'](_0x4d223c(0x128)), pd[_0x4d223c(0x13c)][_0x4d223c(0xc7)] = _0x4d223c(0xf3), pd['id'] = 'playButtonDiv', play[_0x4d223c(0x138)] = function() { return ![]; }, play[_0x4d223c(0xe3)] = function() {
        var _0x56f72f = _0x4d223c;
        pd[_0x56f72f(0x11e)](play);
    }, play[_0x4d223c(0x108)] = is_preloader[_0x4d223c(0x154)] + _0x4d223c(0xdd), play['id'] = 'playImg', play[_0x4d223c(0x13c)][_0x4d223c(0xc7)] = _0x4d223c(0xf3), console['log']('Play\x20Button\x20Created!'), play[_0x4d223c(0x109)] = function() {
        var _0x4c21a6 = _0x4d223c;
        console['log'](_0x4c21a6(0x14d)), showAd();
    });
}

function preloadRewardAd() {
    var _0x14a1f2 = _0x50a2ac;
    gdsdk && typeof gdsdk !== _0x14a1f2(0x14b) && gdsdk['preloadAd'] !== _0x14a1f2(0x14b) && gdsdk[_0x14a1f2(0x121)](_0x14a1f2(0x12a))[_0x14a1f2(0xd7)](_0x855d08 => {})[_0x14a1f2(0x151)](_0x61e228 => {});
}
var gameStarted = ![],
    prerollDone = ![];

function gameCanRun() {
    var _0x4d180b = _0x50a2ac;
    preloadRewardAd(), resumeGame(), ctotalLoaded = 0x0, gameStarted = !![];
    var _0x49530e = document[_0x4d180b(0xc1)](_0x4d180b(0xfc));
    _0x49530e['type'] = _0x4d180b(0x156);
    var _0x246d06 = is_api['coreSource'] + _0x4d180b(0x110);
    if (window[_0x4d180b(0x136)] != undefined) _0x246d06 += _0x4d180b(0x114) + window['cacheBuster'];
    _0x49530e[_0x4d180b(0xc6)](_0x4d180b(0x108), _0x246d06), _0x49530e[_0x4d180b(0xe3)] = function() {
        var _0x5df00c = _0x4d180b;
        if (receivedJson[_0x5df00c(0x10d)] == _0x5df00c(0xdc)) {
            let _0x2b5ce0 = gameData[_0x5df00c(0x10d)] != '' ? gameData[_0x5df00c(0x10d)] : 'v1.1';
            for (mod in gameData[_0x5df00c(0x120)]) {
                data['modulesToLoad']++;
                var _0x43d06c = document[_0x5df00c(0xc1)](_0x5df00c(0xfc));
                _0x43d06c[_0x5df00c(0xe9)] = 'text/javascript', _0x43d06c[_0x5df00c(0xe3)] = moduleLoaded, _0x43d06c['setAttribute'](_0x5df00c(0x108), _0x5df00c(0xb9) + gameData[_0x5df00c(0x120)][mod] + _0x5df00c(0x12f)), document['head']['appendChild'](_0x43d06c);
            }
        } else {
            var _0x23b70a = document[_0x5df00c(0xc1)](_0x5df00c(0xfc));
            _0x23b70a[_0x5df00c(0xe9)] = 'text/javascript';
            var _0x372d52 = 'game';
            window[_0x5df00c(0x107)] != undefined && (_0x372d52 = window[_0x5df00c(0x107)], is_api['log'](window[_0x5df00c(0x107)])), _0x23b70a[_0x5df00c(0xc6)](_0x5df00c(0x108), _0x372d52 + _0x5df00c(0x12f)), _0x23b70a[_0x5df00c(0xe3)] = function() {
                setTimeout(function() {
                    var _0x33e2f5 = _0x41ac;
                    if (gameWidth != undefined) gameDim['width'] = gameWidth;
                    if (gameHeight != undefined) gameDim[_0x33e2f5(0x10c)] = gameHeight;
                    startGame({ 'gid': game_id, 'name': recievedJson[_0x33e2f5(0x12d)], 'portal': recievedJson[_0x33e2f5(0x12b)], 'title': recievedJson[_0x33e2f5(0xed)], 'rebrandName': recievedJson[_0x33e2f5(0xfb)], 'publisher': publisherFinal, 'ga': recievedJson['ga'], 'gameWidth': gameDim[_0x33e2f5(0xef)], 'gameHeight': gameDim[_0x33e2f5(0x10c)] });
                }, 0x1);
            }, document['head'][_0x5df00c(0x11e)](_0x23b70a);
        }
    }, document[_0x4d180b(0x14c)]['appendChild'](_0x49530e);
}

function _0x3337() {
    var _0x425dfd = ['.png', 'DynamicData', '154788lHibih', 'img', '831375ODfSsK', 'rewarded', 'portal', 'getElementsByTagName', 'name', 'SDK_REWARDED_WATCH_COMPLETE', '.js', 'Trigger\x20Zone', 'preloaderContainer', 'responseText', '/prinxy_logo.png', 'href', 'zIndex', 'cacheBuster', 'X-Requested-With', 'ondragstart', 'rewardClosed', 'FOUND\x20-\x20AFTER', 'preloaderBackground', 'style', 'assets/preloader', 'getElementById', 'paused', 'show', 'length', 'load\x20v1.1', 'Should\x20mute....\x20', 'hidePreloader', 'phaserSource', 'split', 'parse', 'whitelist', 'hidehidePreloader', 'pre1', 'undefined', 'head', 'Play\x20Button\x20Clicked!', 'Main', 'top', 'startTTS', 'catch', 'Show\x20AD', 'addEventListener', 'assetsPath', 'text/css', 'text/javascript', 'innerWidth', 'position:absolute;width:100%;height:100%', 'playVisible', 'logoDiv', '3649499hiPEUx', 'cssText', 'GameConfig', 'log', 'showAd', 'PORTRAIT', 'Point', 'toggleSound', 'setRequestHeader', 'dimension1', 'click', 'libs/phaser_haxe/', 'innerHTML', 'aaaa', 'newEvents.set', 'background-color:white;width:100%;height:30px;border-radius:16px;', 'push', 'innerHeight', 'timer\x20is\x20at\x20', 'backgroundDiv', './libs/modules/', 'timeout', 'uga-buga', '788101Acwusi', 'newUnits.set', 'MonetizationManager', 'removeEventListener', 'left', 'createElement', 'link', 'goood', 'all\x20modules\x20loaded', 'zone', 'setAttribute', 'display', 'ad\x20was\x20shown,\x20next\x20after\x20', 'receivedJson', 'indexOf', 'preloaderContent', '2876DHsglE', 'Game', 'background:linear-gradient(to\x20right,#4BC0F5,#6DE4FF);width:5%;height:100%;border-radius:16px;', 'loadingBarDiv', 'publishers', '25450520hiEswX', 'readyState', 'application/json', 'width:100%;height:100%;position:absolute;background:linear-gradient(rgb(248,\x20207,\x20249),rgb(247,\x20183,\x20249));', '2061CIBVdj', 'now', 'then', 'ISpublisher', 'open', 'block', 'SDK_GAME_PAUSE', 'v1.1', '/play.png', 'startGame', '5292684oDTamF', 'gamedistribution-jssdk', 'width:100%;height:100%;background:linear-gradient(rgb(248,\x20207,\x20249),rgb(247,\x20183,\x20249));position:absolute', 'contentDiv', 'onload', 'timer_ads_positions', 'tts', 'className', 'modulesToLoad', 'phaser_haxe', 'type', 'bg_element_', 'parentNode', 'hide\x20preloader', 'title', 'body', 'width', 'insertBefore', 'libs/', '8dd9c6bd9776449d82a3b145c5a50655', 'none', 'timer_between_ads', 'status', 'slowDown', 'width:100%', 'Show\x20Rewarded\x20AD', 'position:absolute', 'XMLHttpRequest', 'rebrandName', 'script', 'defaultOrinetation', 'overrideMimeType', './game.js?cb=', 'animationend', 'libs/Phaser.js', 'DeviceOrientation', 'floor', 'fadein', 'font-family:\x20allerDisplay;top:33%;font-size:20px;position:relative;color:rgb(147,\x2033,\x20186)', 'gh-123', 'game_build', 'src', 'onclick', 'webkitAnimationEnd', '\x20seconds\x20passed:\x20', 'height', 'core', 'outgoing', 'rel', 'core.js', 'SDK_GDPR_TRACKING', 'timer\x20added,\x20now\x20at\x20', 'pre2', '?cb=', 'send', '/spin.css', 'opacity', '<meta\x20name=\x22viewport\x22\x20content=\x22initial-scale=1\x22>', 'stylesheet', 'add\x20preloader', 'div', 'random', 'en-us', 'appendChild', 'hideLoading', 'modules', 'preloadAd', '/bgElements/', 'fadeout', 'Resume\x20GAME'];
    _0x3337 = function() { return _0x425dfd; };
    return _0x3337();
}
var hide = ![],
    timeToWait = 0x0,
    data = { 'modulesToLoad': 0x0, 'languageMapping': { 'Klingon': { 'flag': '', 'standards': [_0x50a2ac(0xbb), _0x50a2ac(0x106), 'nfi9'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'English': { 'flag': '', 'standards': [_0x50a2ac(0x11d), 'en-uk', 'en'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Russian': { 'flag': '', 'standards': ['ru'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'German': { 'flag': '', 'standards': ['de'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Finnish': { 'flag': '', 'standards': ['fi'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Swedish': { 'flag': '', 'standards': ['sv'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Brazilian\x20PT': { 'flag': '', 'standards': ['pt'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Bulgarian': { 'flag': '', 'standards': ['bg'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Greek': { 'flag': '', 'standards': ['el'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Lithuanian': { 'flag': '', 'standards': ['lt'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Croatian': { 'flag': '', 'standards': ['hr'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Latvian': { 'flag': '', 'standards': ['lv'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Italian': { 'flag': '', 'standards': ['it'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'French': { 'flag': '', 'standards': ['fr'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Hungarian': { 'flag': '', 'standards': ['hu'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Spanish': { 'flag': '', 'standards': ['es'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Czech': { 'flag': '', 'standards': ['cs'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Arabic': { 'flag': '', 'standards': ['ar'], 'rtl': 0x1, 'addSpaces': 0x0 }, 'Vietnamese': { 'flag': '', 'standards': ['vi'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Norwegian': { 'flag': '', 'standards': ['no'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Thai': { 'flag': '', 'standards': ['th'], 'rtl': 0x0, 'addSpaces': 0x1 }, 'Ukrainian': { 'flag': '', 'standards': ['uk'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Japanese': { 'flag': '', 'standards': ['ja'], 'rtl': 0x0, 'addSpaces': 0x1 }, 'Slovak': { 'flag': '', 'standards': ['sk'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Indonesian': { 'flag': '', 'standards': ['id'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Polish': { 'flag': '', 'standards': ['pl'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Danish': { 'flag': '', 'standards': ['da'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Hebrew': { 'flag': '', 'standards': ['he'], 'rtl': 0x1, 'addSpaces': 0x0 }, 'Romanian': { 'flag': '', 'standards': ['ro'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Chinese': { 'flag': '', 'standards': ['zh'], 'rtl': 0x0, 'addSpaces': 0x1 }, 'Dutch': { 'flag': '', 'standards': ['nl'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Turkish': { 'flag': '', 'standards': ['tk', 'tr'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Serbian': { 'flag': '', 'standards': ['sr'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Hindu': { 'flag': '', 'standards': ['hi'], 'rtl': 0x0, 'addSpaces': 0x0 }, 'Portuguese': { 'flag': '', 'standards': ['pt'], 'rtl': 0x0, 'addSpaces': 0x0 } } };

function gameFileLoaded() {
    setTimeout(function() {
        var _0x14d4c2 = _0x41ac;
        if (recievedJson[_0x14d4c2(0x10d)] == 'v1.1') {
            console[_0x14d4c2(0xa8)](_0x14d4c2(0x142));
            var _0x13e07a = new Quack[(_0x14d4c2(0xa7))](null);
            _0x13e07a['resolution'] = new Quack[(_0x14d4c2(0xab))](gameData[_0x14d4c2(0xef)], gameData['height']), _0x13e07a[_0x14d4c2(0xfd)] = Quack[_0x14d4c2(0x102)][_0x14d4c2(0xaa)], game = new Quack[(_0x14d4c2(0xcd))](gameData['gid'], _0x13e07a, domElements[_0x14d4c2(0xe2)]);
            var _0x2da421 = [];
            _0x2da421[_0x14d4c2(0xb5)](new Modules['Localization'](game, receivedJson)), _0x2da421[_0x14d4c2(0xb5)](new Modules[(_0x14d4c2(0x126))](game, receivedJson)), _0x2da421[_0x14d4c2(0xb5)](new Modules[(_0x14d4c2(0xbe))](game)), game['addModules'](_0x2da421);
        } else {
            if (gameWidth != undefined) gameDim['width'] = gameWidth;
            if (gameHeight != undefined) gameDim[_0x14d4c2(0x10c)] = gameHeight;
            startGame({ 'gid': game_id, 'name': recievedJson[_0x14d4c2(0x12d)], 'portal': recievedJson[_0x14d4c2(0x12b)], 'title': recievedJson[_0x14d4c2(0xed)], 'rebrandName': recievedJson[_0x14d4c2(0xfb)], 'publisher': publisherFinal, 'ga': recievedJson['ga'], 'gameWidth': gameDim['width'], 'gameHeight': gameDim[_0x14d4c2(0x10c)] });
        }
    }, 0x1);
}

function moduleLoaded() {
    var _0x36a228 = _0x50a2ac;
    data[_0x36a228(0xe7)]--;
    if (data['modulesToLoad'] == 0x0) {
        console[_0x36a228(0xa8)](_0x36a228(0xc4));
        var _0x57bd50 = document[_0x36a228(0xc1)](_0x36a228(0xfc));
        _0x57bd50[_0x36a228(0xe9)] = _0x36a228(0x156), _0x57bd50[_0x36a228(0xe3)] = gameFileLoaded, _0x57bd50[_0x36a228(0xc6)]('src', _0x36a228(0xff) + Math[_0x36a228(0x103)](Math[_0x36a228(0x11c)]() * 0x186a0)), document[_0x36a228(0x14c)][_0x36a228(0x11e)](_0x57bd50);
    }
}

function triggerZone(_0x34e596) {
    var _0x55045a = _0x50a2ac;
    if (_0x34e596 == _0x55045a(0x113) || _0x34e596 == _0x55045a(0xe5)) return;
    is_api[_0x55045a(0xa8)](_0x55045a(0x130), _0x34e596), trackAnalyticsNewUnit(_0x34e596);
    var _0xd03dc1 = getTimeNowInSeconds();
    _0x34e596 === _0x55045a(0x14a) && (recievedJson[_0x55045a(0x10d)] == _0x55045a(0xe8) || recievedJson['core'] == 'v0') && typeof hidePreloader != 'undefined' && hidePreloader();
    if (typeof adblockOn != _0x55045a(0x14b) && adblockOn == !![]) return;
    if (config[_0x55045a(0x148)] == 0x1) return;
    if (config[_0x55045a(0xe4)][_0x55045a(0xca)](_0x34e596) > -0x1) { if (timeToWait > _0xd03dc1 - counterForSomething) { is_api[_0x55045a(0xa8)](_0x55045a(0xb7) + timeToWait + _0x55045a(0x10b) + (_0xd03dc1 - counterForSomething)); return; } }
    ad_is_showing = !![], currentZone = _0x34e596, muteAd(![]);
    if (_0x34e596[_0x55045a(0x146)]('reward')[_0x55045a(0x141)] > 0x1) showRewardedAd();
    else showAd();
    counterForSomething = getTimeNowInSeconds(), timeToWait = 0x0, addTimeToWait(config[_0x55045a(0xf4)]), is_api[_0x55045a(0xa8)](_0x55045a(0xc8) + timeToWait);
}
IS_api = {
    'showAd': (_0x209ce1, _0x60ee61, _0x437786) => {
        var _0x15091a = _0x50a2ac;
        console[_0x15091a(0xa8)]('show\x20ad', _0x209ce1), triggerZone(_0x209ce1);
    },
    'initAds': () => {},
    'initIAP': () => {}
};

function showRewardedAd() {
    var _0xadd35e = _0x50a2ac;
    is_api[_0xadd35e(0xa8)](_0xadd35e(0xf8)), console[_0xadd35e(0xa8)](_0xadd35e(0xf8)), gdsdk && typeof gdsdk !== 'undefined' && gdsdk[_0xadd35e(0xa9)] !== _0xadd35e(0x14b) && gdsdk[_0xadd35e(0xa9)](_0xadd35e(0x12a))[_0xadd35e(0xd7)](_0x51655b => {})['catch'](_0x30079a => { rewardAdWatchIncompleteComplete(); });
}

function showAd() {
    var _0x572615 = _0x50a2ac;
    is_api[_0x572615(0xa8)]('Show\x20AD'), console[_0x572615(0xa8)](_0x572615(0x152)), typeof game != 'undefined' && (game[_0x572615(0x13f)] = !![]), muteAd(![]), gdsdk && typeof gdsdk !== _0x572615(0x14b) && gdsdk[_0x572615(0xa9)] !== _0x572615(0x14b) && gdsdk['showAd']();
}

function showGame() {
    var _0x114c55 = _0x50a2ac;
    muteAd(!![]);
    if (typeof game != _0x114c55(0x14b)) game['paused'] = ![];
    currentZone = '';
}

function resumeGame() {
    var _0x2cc9b7 = _0x50a2ac;
    console['log'](_0x2cc9b7(0x124)), is_api[_0x2cc9b7(0xa8)]('Resume\x20AD'), showGame();
}

function addTimeToWait(_0x1c3a7b) {
    var _0x2c2ab7 = _0x50a2ac;
    if (_0x1c3a7b != '') timeToWait += parseInt(_0x1c3a7b);
    is_api['log'](_0x2c2ab7(0x112) + timeToWait);
}
var wasMuted = ![];

function muteAd(_0x5e32c1) {
    var _0x544f11 = _0x50a2ac;
    console[_0x544f11(0xa8)](_0x544f11(0x143) + _0x5e32c1), typeof Main != _0x544f11(0x14b) && Main[_0x544f11(0xac)] && Main[_0x544f11(0xac)](_0x5e32c1), typeof Core != 'undefined' && Core['toggleSound'] && Core[_0x544f11(0xac)](_0x5e32c1), typeof muteAdjs != _0x544f11(0x14b) && muteAdjs(_0x5e32c1);
}

function trackAnalyticsNewUnit(_0x2f6f46) {}

function trackAnalyticsEvent(_0x3bfac8, _0x4ea1a7 = !![]) {}

function getTimeNowInSeconds() { var _0x258252 = _0x50a2ac; return Math[_0x258252(0x103)](Date['now']() / 0x3e8); }
window['onload'] = function() { startScript(); }, relatedData = { 'buttonTop': null, 'firstTimer': null }, relatedObject = { 'customShow': function() {} }, domElements = { 'logo': { 'hide': function() {} } };