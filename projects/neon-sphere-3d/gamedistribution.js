/* GameDistribution SDK integration and browser-language localization. */
(function () {
  'use strict';

  var gameId = String(window.GD_GAME_ID || '').trim();
  var configured = Boolean(gameId) &&
    gameId.indexOf('REPLACE_') !== 0 &&
    gameId.indexOf('YOUR_') !== 0 &&
    gameId.indexOf('[') < 0;
  var sdkReady = false;
  var adPaused = false;
  var lastEvent = null;
  var language = 'en';
  var localPreview = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);

  var translations = {
    en: {
      pageTitle: 'Neon Sphere 2048 3D — 3D Arena',
      scoreLabel: 'Your Value',
      leaderboard: 'Leaderboard',
      boostHint: 'Hold <b>SPACE</b> or <b>Left Click</b> to boost',
      boostButton: 'BOOST',
      description: 'Collect balls, merge equal numbers and eat your rivals in a 3D arena!',
      namePlaceholder: 'Your name...',
      play: 'PLAY',
      howTo: 'How to Play Neon Sphere 2048 3D',
      helpMove: '🎮 Move with Arrow keys / WASD / Mouse',
      helpBoost: '⚡ Hold SPACE or Left Click to boost',
      helpHazard: '➗ Avoid the division sign — it halves your value!',
      helpDouble: '✖️ Step on the green ×2 pad to double all your balls!',
      helpHoles: '🕳 Stay away from holes! They swallow balls up to the number shown',
      helpPads: '⚡ Orange pad = temporary speed, 🧲 Blue pad = pulls balls to you!',
      gameOver: 'GAME OVER!',
      score: 'Score',
      biggestBall: 'Biggest ball',
      record: 'Record',
      playAgain: 'PLAY AGAIN',
      you: 'You'
    },
    ru: {
      pageTitle: 'Neon Sphere 2048 3D — 3D-арена',
      scoreLabel: 'Ваши очки',
      leaderboard: 'Лидеры',
      boostHint: 'Удерживайте <b>ПРОБЕЛ</b> или <b>левую кнопку</b> для ускорения',
      boostButton: 'УСКОРЕНИЕ',
      description: 'Собирайте шары, объединяйте одинаковые числа и поглощайте соперников на 3D-арене!',
      namePlaceholder: 'Ваше имя...',
      play: 'ИГРАТЬ',
      howTo: 'Как играть в Neon Sphere 2048 3D',
      helpMove: '🎮 Движение: стрелки / WASD / мышь',
      helpBoost: '⚡ Удерживайте ПРОБЕЛ или левую кнопку мыши',
      helpHazard: '➗ Избегайте знака деления — он уменьшает ваши очки вдвое!',
      helpDouble: '✖️ Зелёная платформа ×2 удваивает все ваши шары!',
      helpHoles: '🕳 Берегитесь лунок: они поглощают шары до указанного числа',
      helpPads: '⚡ Оранжевая платформа ускоряет, 🧲 синяя притягивает шары!',
      gameOver: 'ИГРА ОКОНЧЕНА!',
      score: 'Счёт',
      biggestBall: 'Самый большой шар',
      record: 'Рекорд',
      playAgain: 'ИГРАТЬ СНОВА',
      you: 'Вы'
    },
    tr: {
      pageTitle: 'Neon Sphere 2048 3D — 3D Arena',
      scoreLabel: 'Değerin',
      leaderboard: 'Liderlik',
      boostHint: 'Hızlanmak için <b>BOŞLUK</b> veya <b>sol tık</b> basılı tut',
      boostButton: 'HIZLAN',
      description: 'Topları topla, eşit sayıları birleştir ve 3D arenada rakiplerini ye!',
      namePlaceholder: 'Adın...',
      play: 'OYNA',
      howTo: 'Neon Sphere 2048 3D Nasıl Oynanır?',
      helpMove: '🎮 Ok tuşları / WASD / Fare ile hareket et',
      helpBoost: '⚡ Hızlanmak için BOŞLUK veya sol tık basılı tut',
      helpHazard: '➗ Bölme işaretinden kaç — değerini yarıya indirir!',
      helpDouble: '✖️ Yeşil ×2 pedi tüm toplarını iki katına çıkarır!',
      helpHoles: '🕳 Deliklerden uzak dur! Üzerindeki sayıya kadar topları yutarlar',
      helpPads: '⚡ Turuncu ped geçici hız verir, 🧲 mavi ped topları çeker!',
      gameOver: 'OYUN BİTTİ!',
      score: 'Skor',
      biggestBall: 'En büyük top',
      record: 'Rekor',
      playAgain: 'TEKRAR OYNA',
      you: 'Sen'
    }
  };

  function normalizedLanguage(code) {
    var shortCode = String(code || 'en').toLowerCase().split('-')[0];
    if (shortCode === 'ru' || shortCode === 'be' || shortCode === 'kk' || shortCode === 'uk' || shortCode === 'uz') return 'ru';
    if (shortCode === 'tr') return 'tr';
    return 'en';
  }

  function text(key, fallback) {
    var table = translations[language] || translations.en;
    return table[key] || translations.en[key] || fallback || key;
  }

  function emit(name, detail) {
    var event;
    if (typeof window.CustomEvent === 'function') {
      event = new CustomEvent(name, { detail: detail });
    } else {
      event = document.createEvent('CustomEvent');
      event.initCustomEvent(name, false, false, detail);
    }
    window.dispatchEvent(event);
  }

  function applyTranslations() {
    language = normalizedLanguage(navigator.language || 'en');
    document.documentElement.lang = language;
    document.title = text('pageTitle', document.title);

    var nodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = text(nodes[i].getAttribute('data-i18n'), nodes[i].textContent);
    }
    var htmlNodes = document.querySelectorAll('[data-i18n-html]');
    for (var j = 0; j < htmlNodes.length; j++) {
      htmlNodes[j].innerHTML = text(htmlNodes[j].getAttribute('data-i18n-html'), htmlNodes[j].innerHTML);
    }
    var placeholderNodes = document.querySelectorAll('[data-i18n-placeholder]');
    for (var k = 0; k < placeholderNodes.length; k++) {
      placeholderNodes[k].setAttribute(
        'placeholder',
        text(
          placeholderNodes[k].getAttribute('data-i18n-placeholder'),
          placeholderNodes[k].getAttribute('placeholder')
        )
      );
    }
  }

  function muteMedia(muted) {
    var media = document.querySelectorAll('audio, video');
    for (var i = 0; i < media.length; i++) {
      if (muted) {
        media[i]._gdMutedBeforeAd = media[i].muted;
        media[i].muted = true;
      } else {
        media[i].muted = Boolean(media[i]._gdMutedBeforeAd);
      }
    }
    if (window.GameAudio && typeof window.GameAudio.setAdMuted === 'function') {
      window.GameAudio.setAdMuted(muted);
    }
  }

  function setAdPaused(paused) {
    if (adPaused === paused) return;
    adPaused = paused;
    muteMedia(paused);
    emit(paused ? 'gamedistribution-game-pause' : 'gamedistribution-game-resume');
  }

  function handleSdkEvent(event) {
    if (!event || !event.name) return;
    lastEvent = event.name;

    switch (event.name) {
      case 'SDK_READY':
        sdkReady = true;
        emit('gamedistribution-sdk-ready');
        break;
      case 'SDK_GAME_PAUSE':
        setAdPaused(true);
        break;
      case 'SDK_GAME_START':
        setAdPaused(false);
        break;
      case 'SDK_ERROR':
        console.warn('GameDistribution SDK reported a critical error.', event);
        setAdPaused(false);
        break;
      case 'SDK_GDPR_TRACKING':
      case 'SDK_GDPR_TARGETING':
      case 'SDK_GDPR_THIRD_PARTY':
      case 'SDK_REWARDED_WATCH_COMPLETE':
        break;
    }
  }

  window.GD_OPTIONS = {
    gameId: gameId,
    advertisementSettings: {
      autoplay: false
    },
    onEvent: handleSdkEvent
  };

  window.GameDistribution = {
    getText: text,
    getLanguage: function () { return language; },
    showInterstitial: function () {
      if (!configured || !window.gdsdk || typeof window.gdsdk.showAd !== 'function') return false;
      try {
        var result = window.gdsdk.showAd();
        if (result && typeof result.catch === 'function') {
          result.catch(function (error) {
            console.warn('GameDistribution ad was unavailable.', error);
            setAdPaused(false);
          });
        }
        return true;
      } catch (error) {
        console.warn('GameDistribution ad request failed.', error);
        setAdPaused(false);
        return false;
      }
    },
    getState: function () {
      return {
        configured: configured,
        sdkReady: sdkReady,
        adPaused: adPaused,
        lastEvent: lastEvent,
        language: language,
        localPreview: localPreview
      };
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', applyTranslations);
  } else {
    applyTranslations();
  }

  if (!configured) {
    console.warn('Set window.GD_GAME_ID in index.html before uploading to GameDistribution.');
    return;
  }
  if (localPreview) return;

  (function (d, s, id) {
    var js;
    var firstScript = d.getElementsByTagName(s)[0];
    if (d.getElementById(id)) return;
    js = d.createElement(s);
    js.id = id;
    js.async = true;
    js.src = "data:text/javascript,void(0)";
    js.onerror = function () {
      console.warn('GameDistribution SDK could not be loaded.');
      setAdPaused(false);
    };
    firstScript.parentNode.insertBefore(js, firstScript);
  }(document, 'script', 'gamedistribution-jssdk'));
})();
