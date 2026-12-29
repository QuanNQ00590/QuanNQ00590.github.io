/* =========================================================================
 * STREAMER STUDIO TYCOON — art.js
 * Cel-shaded mobile-game chibi avatars + original UI icon helpers
 * (easy to swap with custom PNG portraits later).
 * ========================================================================= */
(function (root) {
  'use strict';
  let uid = 0;

  const UI_DIR = 'assets/orig/ui/';
  const STATION_ICON_FILE = {
    z1s1: 'icon_tea.png',
    z1s2: 'icon_whiskey.png',
    z1s3: 'icon_choco.png',
    z1s4: 'icon_candles.png',
    z1s5: 'GUI_gift_cocktail.png',
    z1s6: 'icon_cigar.png',
    z1s7: 'GUI_gift_cake.png',
    z1s8: 'icon_VIP.png',
    z2s1: 'icon_masks.png',
    z2s2: 'icon_umbrella.png',
    z2s3: 'icon_cards.png',
    z2s4: 'icon_football.png',
    z2s5: 'icon_poker.png',
    z2s6: 'icon_whiskey.png',
    z3s1: 'icon_keys.png',
    z3s2: 'icon_masks.png',
    z3s3: 'icon_dice.png',
    z3s4: 'icon_candles.png',
    z3s5: 'icon_VIP.png',
    z3s6: 'icon_cards.png',
  };
  // Gift order in D.GIFTS: Trà sữa, Bánh ngọt, Bó hoa, Tai nghe, Tay cầm, Vương miện.
  // Use a matching PNG when one exists; otherwise fall back to the gift's own crisp emoji.
  const GIFT_ICON_FILES = [
    'icon_tea.png',
    'GUI_gift_cake.png',
    'GUI_gift_flowers.png',
    null,
    null,
    null,
  ];

  function stationIconUrl(sid) {
    const f = STATION_ICON_FILE[sid];
    return f ? UI_DIR + f : '';
  }
  function stationIconHTML(st, cls) {
    const url = stationIconUrl(st.id);
    if (!url) return st.icon;
    return `<img class="ui-ico ${cls || ''}" src="${url}" alt="${st.name}" loading="lazy" onerror="this.replaceWith(document.createTextNode('${st.icon}'))">`;
  }
  function giftIconHTML(idx, fallback) {
    const f = GIFT_ICON_FILES[idx % GIFT_ICON_FILES.length];
    if (!f) return `<span class="gift-emoji" aria-hidden="true">${fallback || '🎁'}</span>`;
    return `<img class="gift-img" src="${UI_DIR + f}" alt="" loading="lazy" onerror="this.replaceWith(document.createTextNode('${fallback || '🎁'}'))">`;
  }
  function coinIconHTML(cls) {
    return `<img class="ui-ico ${cls || ''}" src="${UI_DIR}icon_coin.png" alt="" onerror="this.replaceWith(document.createTextNode('💰'))">`;
  }
  function starIconHTML(cls) {
    return `<img class="ui-ico ${cls || ''}" src="${UI_DIR}OrangeStar.png" alt="" onerror="this.replaceWith(document.createTextNode('⭐'))">`;
  }

  // styles: 0 bob · 1 long · 2 twin tails · 3 bun · 4 short · 5 spiky
  function avatar(s, opts) {
    opts = opts || {};
    const a = s.art;
    const id = 'g' + (++uid);
    const idH = 'h' + uid;
    const idS = 's' + uid;
    const bangs = [
      'M34,55 C34,33 46,24 60,24 C74,24 86,33 86,55 C81,44 74,40 66,43 C62,38 56,38 52,43 C45,40 39,44 34,55 Z',
      'M34,57 C33,33 47,23 60,23 C75,23 87,34 86,56 C80,43 71,37 60,40 C51,42 42,46 34,57 Z',
      'M33,56 C33,33 46,23 60,23 C74,23 87,33 87,56 C82,42 73,37 64,41 L60,34 L56,41 C47,37 38,42 33,56 Z',
    ][s.art.style % 3];

    // back hair
    let back = '';
    const st = a.style;
    if (st === 1) {
      back = `<path d="M27,56 C27,27 42,17 60,17 C78,17 93,27 93,56 L95,101 C95,106 90,109 84,109 L36,109 C30,109 25,106 25,101 Z" fill="url(#${idH})" stroke="rgba(22,12,48,.35)" stroke-width="2"/>`;
    } else if (st === 0) {
      back = `<path d="M28,56 C28,27 42,18 60,18 C78,18 92,27 92,56 L92,76 C92,84 86,88 78,88 L42,88 C34,88 28,84 28,76 Z" fill="url(#${idH})" stroke="rgba(22,12,48,.35)" stroke-width="2"/>`;
    } else if (st === 2) {
      back = `<ellipse cx="25" cy="75" rx="14" ry="17" fill="url(#${idH})" stroke="rgba(22,12,48,.32)" stroke-width="2"/>
        <ellipse cx="95" cy="75" rx="14" ry="17" fill="url(#${idH})" stroke="rgba(22,12,48,.32)" stroke-width="2"/>
        <circle cx="31" cy="61" r="4.2" fill="${a.accent}" stroke="#fff" stroke-width="1.3"/>
        <circle cx="89" cy="61" r="4.2" fill="${a.accent}" stroke="#fff" stroke-width="1.3"/>
        <path d="M30,56 C30,27 43,18 60,18 C77,18 90,27 90,56 L90,69 C90,75 85,79 78,79 L42,79 C35,79 30,75 30,69 Z" fill="url(#${idH})" stroke="rgba(22,12,48,.32)" stroke-width="2"/>`;
    } else if (st === 3) {
      back = `<circle cx="60" cy="15" r="14" fill="url(#${idH})" stroke="rgba(22,12,48,.32)" stroke-width="2"/>
        <path d="M49,19 Q60,24 71,19" fill="none" stroke="${a.accent}" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M30,56 C30,27 43,18 60,18 C77,18 90,27 90,56 L90,69 C90,75 85,79 78,79 L42,79 C35,79 30,75 30,69 Z" fill="url(#${idH})" stroke="rgba(22,12,48,.32)" stroke-width="2"/>`;
    } else if (st === 4) {
      back = `<path d="M31,54 C31,27 44,18 60,18 C76,18 89,27 89,54 L89,63 C89,69 84,72 78,72 L42,72 C36,72 31,69 31,63 Z" fill="url(#${idH})" stroke="rgba(22,12,48,.32)" stroke-width="2"/>`;
    } else {
      back = `<polygon points="36,33 41,10 54,23" fill="${a.hair}" stroke="rgba(22,12,48,.32)" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="52,25 61,5 70,25" fill="${a.hair}" stroke="rgba(22,12,48,.32)" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="66,23 80,10 84,33" fill="${a.hair}" stroke="rgba(22,12,48,.32)" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M31,54 C31,27 44,18 60,18 C76,18 89,27 89,54 L89,65 C89,71 84,74 78,74 L42,74 C36,74 31,71 31,65 Z" fill="url(#${idH})" stroke="rgba(22,12,48,.32)" stroke-width="2"/>`;
    }

    let accBack = '', accFront = '';
    switch (a.acc) {
      case 'headphones':
        accFront = `<path d="M25,57 C25,22 95,22 95,57" fill="none" stroke="${a.accent}" stroke-width="6.5" stroke-linecap="round"/>
          <path d="M27,54 C27,25 93,25 93,54" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="2" stroke-linecap="round"/>
          <rect x="19" y="50" width="13" height="22" rx="6" fill="${a.accent}" stroke="#1c1138" stroke-width="2"/>
          <rect x="88" y="50" width="13" height="22" rx="6" fill="${a.accent}" stroke="#1c1138" stroke-width="2"/>
          <rect x="23" y="55" width="4.5" height="11" rx="2.2" fill="rgba(255,255,255,.65)"/>
          <rect x="92.5" y="55" width="4.5" height="11" rx="2.2" fill="rgba(255,255,255,.65)"/>`;
        break;
      case 'glasses':
        accFront = `<g fill="rgba(255,255,255,.24)" stroke="#24193d" stroke-width="2.4">
          <rect x="40.5" y="54" width="17" height="12.5" rx="5"/><rect x="62.5" y="54" width="17" height="12.5" rx="5"/>
          </g><path d="M57.5,59.5 L62.5,59.5" stroke="#24193d" stroke-width="2.4"/>
          <path d="M40.5,58 L34,55.5 M79.5,58 L86,55.5" stroke="#24193d" stroke-width="2.2"/>
          <path d="M43,57 L47,57 M65,57 L69,57" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".7"/>`;
        break;
      case 'cap':
        accBack = `<path d="M32,45 C32,24 47,16 62,16 C78,16 88,27 88,45 Z" fill="${a.accent}" stroke="#1c1138" stroke-width="2"/>
          <path d="M32,42 L88,42 L88,48 L32,48 Z" fill="rgba(0,0,0,.22)"/>
          <path d="M86,44 C99,43 107,47 109,53 C99,52 91,51 85,51 Z" fill="${a.accent}" stroke="#1c1138" stroke-width="1.8" stroke-linejoin="round"/>
          <circle cx="60" cy="17" r="3.4" fill="rgba(255,255,255,.75)"/>`;
        break;
      case 'halo':
        accBack = `<ellipse cx="60" cy="11.5" rx="16.5" ry="4.8" fill="none" stroke="#fde047" stroke-width="4.4"/>
          <ellipse cx="60" cy="11.5" rx="16.5" ry="4.8" fill="none" stroke="#fff" stroke-width="1.5" opacity=".75"/>`;
        break;
      case 'crown':
        accBack = `<polygon points="42,27 45,10 53,19 60,6 67,19 75,10 78,27" fill="#fbbf24" stroke="#92400e" stroke-width="2.2" stroke-linejoin="round"/>
          <circle cx="60" cy="17.5" r="2.6" fill="#fff7ed"/><circle cx="48" cy="21" r="1.8" fill="#fef3c7"/><circle cx="72" cy="21" r="1.8" fill="#fef3c7"/>`;
        break;
      case 'ribbon':
        accBack = `<g transform="translate(84,25) rotate(18)">
          <path d="M0,0 L-14,-8.5 L-14,8.5 Z" fill="${a.accent}" stroke="#1c1138" stroke-width="1.5" stroke-linejoin="round"/>
          <path d="M0,0 L14,-8.5 L14,8.5 Z" fill="${a.accent}" stroke="#1c1138" stroke-width="1.5" stroke-linejoin="round"/>
          <circle cx="0" cy="0" r="4.5" fill="${a.accent}" stroke="#fff" stroke-width="1.8"/></g>`;
        break;
      case 'cat':
        accBack = `<path d="M33,38 L29,14 L51,26 Z" fill="${a.hair}" stroke="rgba(22,12,48,.35)" stroke-width="2" stroke-linejoin="round"/>
          <path d="M87,38 L91,14 L69,26 Z" fill="${a.hair}" stroke="rgba(22,12,48,.35)" stroke-width="2" stroke-linejoin="round"/>
          <path d="M36,33 L33.5,21 L45,27.5 Z" fill="#ff9ec4"/><path d="M84,33 L86.5,21 L75,27.5 Z" fill="#ff9ec4"/>`;
        break;
      default: break;
    }

    const eyeY = 60.5;
    return `<svg viewBox="0 0 120 120" class="avatar-svg${opts.cls ? ' ' + opts.cls : ''}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${a.bg1}"/><stop offset="1" stop-color="${a.bg2}"/>
        </linearGradient>
        <linearGradient id="${idH}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${a.hair}"/><stop offset="1" stop-color="${a.hair}" stop-opacity=".86"/>
        </linearGradient>
        <linearGradient id="${idS}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${a.skin}"/><stop offset="1" stop-color="${a.skin}" stop-opacity=".92"/>
        </linearGradient>
      </defs>
      <rect width="120" height="120" rx="24" fill="url(#${id})"/>
      <ellipse cx="60" cy="24" rx="52" ry="30" fill="#fff" opacity=".16"/>
      <circle cx="99" cy="20" r="28" fill="#fff" opacity=".14"/>
      <circle cx="16" cy="104" r="32" fill="#000" opacity=".08"/>
      <path d="M101,88 L103,83 L105,88 L110,90 L105,92 L103,97 L101,92 L96,90 Z" fill="#fff" opacity=".48"/>
      <circle cx="17" cy="28" r="2.8" fill="#fff" opacity=".45"/>
      ${accBack}
      ${back}
      <path d="M15,120 C15,97 38,87 60,87 C82,87 105,97 105,120 Z" fill="${a.outfit}" stroke="rgba(22,12,48,.32)" stroke-width="2"/>
      <path d="M47,89 L60,102 L73,89" fill="none" stroke="${a.accent}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="52" y="76" width="16" height="16" rx="6" fill="url(#${idS})"/>
      <path d="M52,82 Q60,87 68,82 L68,78 L52,78 Z" fill="rgba(120,45,60,.16)"/>
      <ellipse cx="60" cy="56.5" rx="25.5" ry="26" fill="url(#${idS})" stroke="rgba(90,42,56,.22)" stroke-width="1.6"/>
      <path d="${bangs}" fill="rgba(60,20,70,.12)" transform="translate(0,3.2)"/>
      <path d="${bangs}" fill="url(#${idH})" stroke="rgba(22,12,48,.28)" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M42,36 Q60,29 78,36" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".35"/>
      <g>
        <ellipse cx="49" cy="${eyeY}" rx="4.4" ry="5.5" fill="#23193b"/>
        <ellipse cx="49" cy="${eyeY + 1.4}" rx="3.1" ry="3.2" fill="${a.accent}" opacity=".55"/>
        <circle cx="50.6" cy="${eyeY - 1.9}" r="1.8" fill="#fff"/>
        <circle cx="47.4" cy="${eyeY + 1.8}" r=".9" fill="#fff" opacity=".85"/>
        <path d="M43.8,${eyeY - 3.6} Q49,${eyeY - 6.8} 54,${eyeY - 4.2}" fill="none" stroke="#23193b" stroke-width="1.9" stroke-linecap="round"/>
      </g>
      <g>
        <ellipse cx="71" cy="${eyeY}" rx="4.4" ry="5.5" fill="#23193b"/>
        <ellipse cx="71" cy="${eyeY + 1.4}" rx="3.1" ry="3.2" fill="${a.accent}" opacity=".55"/>
        <circle cx="72.6" cy="${eyeY - 1.9}" r="1.8" fill="#fff"/>
        <circle cx="69.4" cy="${eyeY + 1.8}" r=".9" fill="#fff" opacity=".85"/>
        <path d="M66,${eyeY - 4.2} Q71,${eyeY - 6.8} 76.2,${eyeY - 3.6}" fill="none" stroke="#23193b" stroke-width="1.9" stroke-linecap="round"/>
      </g>
      <ellipse cx="41.5" cy="68" rx="4.8" ry="2.6" fill="#ff6b98" opacity=".44"/>
      <ellipse cx="78.5" cy="68" rx="4.8" ry="2.6" fill="#ff6b98" opacity=".44"/>
      <path d="M55,69 Q60,73.8 65,69" fill="none" stroke="#8a3d52" stroke-width="2.3" stroke-linecap="round"/>
      ${accFront}
    </svg>`;
  }

  root.Art = { avatar, stationIconUrl, stationIconHTML, giftIconHTML, coinIconHTML, starIconHTML, UI_DIR };
})(typeof window !== 'undefined' ? window : globalThis);
