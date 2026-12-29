/* DudeWinter — handcrafted inline SVG icons + stat badge formatting */
(function () {
  'use strict';

  window.DVW = window.DVW || {};

  var OPEN_TAG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="64" height="64" role="img" aria-hidden="true" data-icon="';

  var ICONS = {

    /* ── BUILDINGS ─────────────────────────────────────────── */

    fence: `
      <defs>
        <linearGradient id="dvw-fence-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#c48854"/><stop offset=".55" stop-color="#965d35"/><stop offset="1" stop-color="#6b4023"/>
        </linearGradient>
        <linearGradient id="dvw-fence-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfe7f8"/>
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="67" rx="34" ry="8.5" fill="#a9cfe8" opacity=".55"/>
      <path d="M4 64 Q12 60 22 62 Q32 58 43 62 Q55 58 67 61 Q74 59 77 64 Q73 71 55 72 L22 72 Q8 71 4 64Z" fill="#eaf5fd"/>
      <path d="M8 47 L73 42 L73 48 L8 53 Z" fill="#6b4124"/>
      <path d="M8 46 L73 41 L73 44 L8 49 Z" fill="#a1683b"/>
      <path d="M8 58 L73 53 L73 59 L8 64 Z" fill="#5d381f"/>
      <path d="M8 57 L73 52 L73 55 L8 60 Z" fill="#8f5a32"/>
      <g stroke="#3d2413" stroke-width=".7" opacity=".55">
        <path d="M14 48 L30 47 M42 45 L62 44 M20 59 L38 58 M50 56 L68 55"/>
      </g>
      <g>
        <path d="M9 32 L15 25 L21 32 L21 65 L9 65 Z" fill="url(#dvw-fence-wood)" stroke="#53311b" stroke-width="1"/>
        <path d="M12 36 Q11.5 47 12 59" stroke="#dfa871" stroke-width="1" opacity=".55" fill="none"/>
        <path d="M18 40 Q18.5 48 18 63" stroke="#5a371f" stroke-width=".8" opacity=".55" fill="none"/>
        <path d="M8 33 Q10 28 15 27 Q20 27 22 32 Q19 35 15 34 Q12 36 8 33Z" fill="url(#dvw-fence-snow)"/>
        <path d="M9 33 L10 38 L12 34 Z" fill="#e5f3fc"/>
      </g>
      <g>
        <path d="M24 28 L31 17 L38 28 L38 66 L24 66 Z" fill="url(#dvw-fence-wood)" stroke="#53311b" stroke-width="1"/>
        <path d="M27 31 Q26.5 45 27 60" stroke="#e2ad76" stroke-width="1.1" opacity=".55" fill="none"/>
        <path d="M35 36 Q35.5 48 35 63" stroke="#5a371f" stroke-width=".8" opacity=".55" fill="none"/>
        <path d="M35 44 Q33 46 35 49 M27 52 Q29 54 27 56" stroke="#6f4527" stroke-width=".7" opacity=".7" fill="none"/>
        <path d="M22 28 Q25 22 31 23 Q37 21 40 27 Q37 32 32 30 Q28 33 24 31 Q21 31 22 28Z" fill="url(#dvw-fence-snow)"/>
        <path d="M24 30 L23 35 L26 31 Z" fill="#e2f1fb"/>
        <circle cx="31" cy="31" r="1.2" fill="#f5d27a" stroke="#875b1c" stroke-width=".4"/>
      </g>
      <g>
        <path d="M45 30 L52 20 L59 30 L59 66 L45 66 Z" fill="url(#dvw-fence-wood)" stroke="#53311b" stroke-width="1"/>
        <path d="M48 33 Q47.5 46 48 61" stroke="#e2ad76" stroke-width="1" opacity=".5" fill="none"/>
        <path d="M56 38 Q56.5 49 56 63" stroke="#5a371f" stroke-width=".8" opacity=".55" fill="none"/>
        <path d="M43 30 Q46 24 52 25 Q58 23 61 29 Q58 34 53 32 Q49 35 45 33 Q42 33 43 30Z" fill="url(#dvw-fence-snow)"/>
        <path d="M57 32 L58 37 L60 32 Z" fill="#e2f1fb"/>
        <circle cx="52" cy="33.5" r="1.2" fill="#f5d27a" stroke="#875b1c" stroke-width=".4"/>
      </g>
      <g>
        <path d="M62 35 L67.5 28 L73 35 L73 64 L62 64 Z" fill="url(#dvw-fence-wood)" stroke="#53311b" stroke-width="1"/>
        <path d="M65 39 Q64.5 48 65 57" stroke="#dba46d" stroke-width=".9" opacity=".5" fill="none"/>
        <path d="M70 42 Q70.5 50 70 60" stroke="#5a371f" stroke-width=".75" opacity=".55" fill="none"/>
        <path d="M60 35 Q63 29 68 30 Q73 30 75 34 Q72 38 68.5 37 Q65 39 62 38 Q59 38 60 35Z" fill="url(#dvw-fence-snow)"/>
        <path d="M63 36 L64 40 L66 36 Z" fill="#e2f1fb"/>
        <circle cx="67.5" cy="37.5" r="1.1" fill="#f5d27a" stroke="#875b1c" stroke-width=".4"/>
      </g>
      <path d="M6 64 Q12 59 21 62 Q29 67 38 63 Q47 59 56 62 Q66 58 75 64 Q71 71 56 72 L22 72 Q10 71 6 64Z" fill="#f9fdff"/>
      <path d="M11 68 Q20 70 29 67 Q38 71 47 67 Q57 68 68 66" fill="none" stroke="#cfe7f8" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>
      <g fill="#ffffff" opacity=".85">
        <circle cx="8" cy="20" r=".9"/><circle cx="26" cy="12" r=".8"/><circle cx="43" cy="10" r="1"/><circle cx="67" cy="18" r=".8"/><circle cx="73" cy="26" r=".7"/>
      </g>
    `,

    stone_wall: `
      <defs>
        <linearGradient id="dvw-wall-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#859bb0"/><stop offset="1" stop-color="#51677d"/>
        </linearGradient>
        <linearGradient id="dvw-wall-side" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#4a6076"/><stop offset="1" stop-color="#2c3e52"/>
        </linearGradient>
        <linearGradient id="dvw-wall-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c9e3f6"/>
        </linearGradient>
      </defs>
      <ellipse cx="41" cy="68" rx="35" ry="8" fill="#a8cfe8" opacity=".55"/>
      <ellipse cx="42" cy="67" rx="34" ry="6.5" fill="#f8fcff"/>
      <path d="M62 43 L75 33 L75 57 L62 67 Z" fill="url(#dvw-wall-side)" stroke="#243547" stroke-width=".9"/>
      <path d="M64.5 46 L73.5 39.5 M64.5 52 L73.5 45.5 M64.5 58 L73.5 51.5 M64.5 64 L73.5 57.5" stroke="#203144" stroke-width="1" opacity=".7"/>
      <path d="M10 43 L23 32 L75 33 L62 43 Z" fill="#dfeef9" stroke="#a9c7dd" stroke-width=".7"/>
      <path d="M10 43 L62 43 L62 67 L10 67 Z" fill="#34475b"/>
      <rect x="11" y="44" width="16" height="6.5" rx="1.3" fill="#8297ab"/>
      <rect x="28" y="44" width="17" height="6.5" rx="1.3" fill="#70869b"/>
      <rect x="46" y="44" width="15" height="6.5" rx="1.3" fill="#8ea2b5"/>
      <rect x="11" y="51.5" width="9" height="6.5" rx="1.3" fill="#647a8f"/>
      <rect x="21" y="51.5" width="17" height="6.5" rx="1.3" fill="#8296aa"/>
      <rect x="39" y="51.5" width="12" height="6.5" rx="1.3" fill="#6b8196"/>
      <rect x="52" y="51.5" width="9" height="6.5" rx="1.3" fill="#7d92a6"/>
      <rect x="11" y="59" width="18" height="6.5" rx="1.3" fill="#72889c"/>
      <rect x="30" y="59" width="16" height="6.5" rx="1.3" fill="#5f758a"/>
      <rect x="47" y="59" width="14" height="6.5" rx="1.3" fill="#8498ac"/>
      <path d="M12 45 H26 M29 45 H44 M47 45 H60 M12 52.5 H19 M22 52.5 H37 M40 52.5 H50 M53 52.5 H60 M12 60 H28 M31 60 H45 M48 60 H60" stroke="#dce9f2" stroke-width=".7" opacity=".5" stroke-linecap="round"/>
      <path d="M33 55 l3 2 l-2 3 M49 62 l-3 -2 M15 60 l2 3 M58 47 l-2 3 M24 64 l2 2" fill="none" stroke="#31455a" stroke-width=".8" opacity=".75" stroke-linecap="round"/>
      <path d="M6 44 Q8 39 14 40 Q18 35 24 37 Q29 31 36 33 Q43 29 50 32 Q57 29 64 32 Q70 29 76 33 Q79 38 74 40 Q72 44 68 43 L68 47 Q65 50 63 45 L62 43 Q55 46 50 42 Q45 46 40 43 Q35 47 29 43 Q24 46 19 43 Q14 46 11 43 Q8 47 6 44Z" fill="url(#dvw-wall-snow)" stroke="#b9d8ee" stroke-width=".6"/>
      <path d="M24 35 Q30 32 36 34 M48 33 Q56 31 62 34 M68 33 Q72 32 75 35" fill="none" stroke="#c5e0f3" stroke-width="1.1" opacity=".8" stroke-linecap="round"/>
      <path d="M17 44 L16 50 L20 44 Z M34 43 L33 48 L36 43 Z M52 43 L51 50 L55 44 Z M60 43 L59 47 L62 43 Z" fill="#d6ecfa"/>
      <path d="M5 66 Q11 61 19 64 Q27 70 38 65 Q49 61 58 64 Q68 61 77 66 Q72 72 58 73 L20 73 Q9 72 5 66Z" fill="#f9fdff"/>
      <path d="M11 69 Q21 71 31 67 Q41 72 52 67 Q61 68 70 67" fill="none" stroke="#cfe7f8" stroke-width="1.5" stroke-linecap="round" opacity=".9"/>
      <g fill="#ffffff" opacity=".9">
        <path d="M72 24 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2Z"/>
        <circle cx="8" cy="29" r=".9"/><circle cx="45" cy="24" r=".8"/>
      </g>
    `,

    gate: `
      <defs>
        <linearGradient id="dvw-gate-post" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#a66d3f"/><stop offset="1" stop-color="#5c371d"/>
        </linearGradient>
        <linearGradient id="dvw-gate-door" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#b87846"/><stop offset=".55" stop-color="#8f5730"/><stop offset="1" stop-color="#6b4024"/>
        </linearGradient>
        <linearGradient id="dvw-gate-iron" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#62788d"/><stop offset=".5" stop-color="#33475b"/><stop offset="1" stop-color="#1c2a39"/>
        </linearGradient>
        <linearGradient id="dvw-gate-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cde6f7"/>
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="67" rx="36" ry="8.5" fill="#a8cfe8" opacity=".55"/>
      <ellipse cx="40" cy="66" rx="34" ry="7" fill="#f8fcff"/>
      <path d="M5 31 L11.5 22 L18 31 L18 66 L5 66 Z" fill="url(#dvw-gate-post)" stroke="#472913" stroke-width="1.1"/>
      <path d="M8.5 34 Q8 48 8.5 61" fill="none" stroke="#dba36d" stroke-width="1" opacity=".5"/>
      <path d="M62 31 L68.5 22 L75 31 L75 66 L62 66 Z" fill="url(#dvw-gate-post)" stroke="#472913" stroke-width="1.1"/>
      <path d="M65.5 34 Q65 48 65.5 61" fill="none" stroke="#dba36d" stroke-width="1" opacity=".5"/>
      <rect x="18" y="28" width="21" height="37" rx="1.5" fill="url(#dvw-gate-door)" stroke="#3e2412" stroke-width="1.1"/>
      <rect x="41" y="28" width="21" height="37" rx="1.5" fill="url(#dvw-gate-door)" stroke="#3e2412" stroke-width="1.1"/>
      <path d="M24.5 29 V64 M31 29 V64 M36.5 29 V64 M45.5 29 V64 M52 29 V64 M57.5 29 V64" stroke="#57331b" stroke-width="1" opacity=".85"/>
      <path d="M21 30 Q20.5 46 21 63 M27.5 30 V63 M47.5 30 V63 M54 30 V63" stroke="#dfa973" stroke-width=".6" opacity=".35" fill="none"/>
      <path d="M21.5 62 L35.5 37 M58.5 62 L44.5 37" stroke="#2d4053" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M22 61 L35 38 M58 61 L45 38" stroke="#7188a0" stroke-width=".6" opacity=".55" stroke-linecap="round"/>
      <path d="M40 28 V64" stroke="#27160c" stroke-width="2"/>
      <rect x="18.5" y="33" width="20" height="4.5" fill="url(#dvw-gate-iron)" stroke="#172330" stroke-width=".7"/>
      <rect x="41.5" y="33" width="20" height="4.5" fill="url(#dvw-gate-iron)" stroke="#172330" stroke-width=".7"/>
      <rect x="18.5" y="56" width="20" height="4.5" fill="url(#dvw-gate-iron)" stroke="#172330" stroke-width=".7"/>
      <rect x="41.5" y="56" width="20" height="4.5" fill="url(#dvw-gate-iron)" stroke="#172330" stroke-width=".7"/>
      <g fill="#cfdbe6">
        <circle cx="21.5" cy="35.2" r=".9"/><circle cx="25.5" cy="35.2" r=".9"/><circle cx="29.5" cy="35.2" r=".9"/><circle cx="33.5" cy="35.2" r=".9"/><circle cx="37" cy="35.2" r=".9"/>
        <circle cx="43" cy="35.2" r=".9"/><circle cx="47" cy="35.2" r=".9"/><circle cx="51" cy="35.2" r=".9"/><circle cx="55" cy="35.2" r=".9"/><circle cx="58.5" cy="35.2" r=".9"/>
        <circle cx="21.5" cy="58.2" r=".9"/><circle cx="25.5" cy="58.2" r=".9"/><circle cx="29.5" cy="58.2" r=".9"/><circle cx="33.5" cy="58.2" r=".9"/><circle cx="37" cy="58.2" r=".9"/>
        <circle cx="43" cy="58.2" r=".9"/><circle cx="47" cy="58.2" r=".9"/><circle cx="51" cy="58.2" r=".9"/><circle cx="55" cy="58.2" r=".9"/><circle cx="58.5" cy="58.2" r=".9"/>
      </g>
      <path d="M10 34.6 L30 34.6 L33.5 37.2 L30 39.8 L10 39.8 Z" fill="url(#dvw-gate-iron)" stroke="#172330" stroke-width=".9"/>
      <path d="M70 34.6 L50 34.6 L46.5 37.2 L50 39.8 L70 39.8 Z" fill="url(#dvw-gate-iron)" stroke="#172330" stroke-width=".9"/>
      <path d="M10 55.4 L30 55.4 L33.5 58 L30 60.6 L10 60.6 Z" fill="url(#dvw-gate-iron)" stroke="#172330" stroke-width=".9"/>
      <path d="M70 55.4 L50 55.4 L46.5 58 L50 60.6 L70 60.6 Z" fill="url(#dvw-gate-iron)" stroke="#172330" stroke-width=".9"/>
      <g fill="#a9bccd">
        <circle cx="13.5" cy="37.2" r="1"/><circle cx="21" cy="37.2" r="1"/><circle cx="28" cy="37.2" r="1"/><circle cx="16" cy="58" r="1"/><circle cx="23" cy="58" r="1"/>
        <circle cx="66.5" cy="37.2" r="1"/><circle cx="59" cy="37.2" r="1"/><circle cx="52" cy="37.2" r="1"/><circle cx="64" cy="58" r="1"/><circle cx="57" cy="58" r="1"/>
      </g>
      <path d="M35.5 44.5 L44.5 44.5 L45.5 51 L34.5 51 Z" fill="url(#dvw-gate-iron)" stroke="#16212d" stroke-width=".9"/>
      <circle cx="40" cy="47" r="1.6" fill="#f2c65c" stroke="#7e5718" stroke-width=".4"/>
      <path d="M40 47 L40 49.5" stroke="#f2c65c" stroke-width="1.2" stroke-linecap="round"/>
      <circle cx="35" cy="47.2" r="2.4" fill="none" stroke="#2b3d50" stroke-width="1.3"/>
      <circle cx="45" cy="47.2" r="2.4" fill="none" stroke="#2b3d50" stroke-width="1.3"/>
      <rect x="8" y="22.5" width="64" height="7" rx="2" fill="url(#dvw-gate-post)" stroke="#402511" stroke-width="1.1"/>
      <path d="M11 24.8 H69" stroke="#d8a16c" stroke-width=".9" opacity=".5" stroke-linecap="round"/>
      <rect x="4" y="62" width="15" height="7" rx="2" fill="#71869b" stroke="#3d5063" stroke-width=".9"/>
      <rect x="61" y="62" width="15" height="7" rx="2" fill="#71869b" stroke="#3d5063" stroke-width=".9"/>
      <path d="M5 25 Q8 19 14 20 Q19 17 25 20 Q31 15 39 18 Q47 15 54 19 Q61 16 67 20 Q73 18 75 24 Q72 28 66 26 Q59 30 52 26 Q45 29 38 26 Q31 30 24 26 Q18 29 12 26 Q8 28 5 25Z" fill="url(#dvw-gate-snow)"/>
      <path d="M12 26 L11 32 L15 26 Z M31 26 L30 32 L33 26.5 Z M49 26 L49 31 L52 26 Z M66 26 L66 31 L69 25.5 Z" fill="#d7edfb"/>
      <path d="M14 20.5 Q18 18.5 22 20.5 M36 18 Q40 16.8 44 18.5 M58 18 Q62 17.5 66 20" fill="none" stroke="#c5e0f3" stroke-width="1" opacity=".8" stroke-linecap="round"/>
      <path d="M4 64 Q10 59 19 62 Q27 68 37 64 Q46 59 55 62 Q66 58 76 64 Q72 71 57 72 L21 72 Q8 71 4 64Z" fill="#f9fdff"/>
      <path d="M11 68 Q20 70 29 67 Q38 71 47 67 Q57 68 68 66" fill="none" stroke="#cfe7f8" stroke-width="1.5" stroke-linecap="round" opacity=".9"/>
      <g fill="#ffffff" opacity=".9">
        <path d="M71 10 l1.1 2.8 2.8 1.1 -2.8 1.1 -1.1 2.8 -1.1 -2.8 -2.8 -1.1 2.8 -1.1Z"/>
        <circle cx="7" cy="15" r=".9"/><circle cx="28" cy="9" r=".8"/>
      </g>
    `,

    watchtower: `
      <defs>
        <linearGradient id="dvw-tower-wood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#c08552"/><stop offset=".55" stop-color="#925b34"/><stop offset="1" stop-color="#693f22"/>
        </linearGradient>
        <linearGradient id="dvw-tower-dark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#7c4b2a"/><stop offset="1" stop-color="#4a2b16"/>
        </linearGradient>
        <linearGradient id="dvw-tower-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cbe4f6"/>
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="67" rx="33" ry="8.5" fill="#a8cfe8" opacity=".55"/>
      <ellipse cx="40" cy="66" rx="31" ry="7" fill="#f8fcff"/>
      <path d="M31 38 L28 65 M50 38 L53 65" stroke="#452915" stroke-width="4.6" stroke-linecap="round"/>
      <path d="M30 49 L51 59 M51 49 L30 59" stroke="#452915" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>
      <path d="M22.5 39 L17 66 M57.5 39 L63 66" stroke="url(#dvw-tower-wood)" stroke-width="5.6" stroke-linecap="round"/>
      <path d="M21 41 L16.2 63 M59 41 L63.8 63" stroke="#dca570" stroke-width="1" stroke-linecap="round" opacity=".45"/>
      <path d="M20 61 L59 46 M21 47 L60 61" stroke="url(#dvw-tower-wood)" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="40" cy="54" r="2.1" fill="#4b2f1b" stroke="#e2b15c" stroke-width=".7"/>
      <path d="M20 46 L31 41.5 M60 46 L49 41.5" stroke="#704326" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M15 38 L15 27 M28 38 L28 27 M52 38 L52 27 M65 38 L65 27" stroke="url(#dvw-tower-wood)" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M12 28 L68 28" stroke="#8e5932" stroke-width="4" stroke-linecap="round"/>
      <path d="M12.5 27 L67.5 27" stroke="#d5a06c" stroke-width=".9" opacity=".5" stroke-linecap="round"/>
      <path d="M13 34 L67 34" stroke="#744628" stroke-width="2.6" stroke-linecap="round"/>
      <rect x="10" y="37" width="60" height="5.5" rx="2" fill="url(#dvw-tower-wood)" stroke="#462913" stroke-width="1"/>
      <path d="M13 38.6 H67" stroke="#dca671" stroke-width=".8" opacity=".5" stroke-linecap="round"/>
      <path d="M40 6 L76 27 L68 31 L40 17 L12 31 L4 27 Z" fill="#4a2b17" stroke="#2e1a0c" stroke-width="1" stroke-linejoin="round"/>
      <path d="M40 3 L74 23 Q70 27 65 24 Q60 28 55 24 Q50 28 45 24 Q40 28 35 24 Q30 28 25 24 Q20 28 15 24 Q10 27 6 23 Z" fill="url(#dvw-tower-snow)" stroke="#b7d7ee" stroke-width=".6"/>
      <path d="M40 5 Q31 11 22 20 M40 5 Q50 11 60 19" fill="none" stroke="#ffffff" stroke-width="1.3" opacity=".8" stroke-linecap="round"/>
      <path d="M12 30 L11 36 L15 29.5 Z M24 29 L23.5 34 L27 29 Z M56 29 L56.5 34 L59.5 28.5 Z M68 29.5 L68 35 L71 29 Z" fill="#d6ecfa"/>
      <path d="M31 29 Q48 35 31 41" fill="none" stroke="#f2c35a" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M31 29 L31 41" stroke="#f5ecd7" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M25 35 L56 35" stroke="#f5e4b5" stroke-width="2" stroke-linecap="round"/>
      <path d="M58 35 L51 31.3 L52.6 35 L51 38.7 Z" fill="#f4c14f" stroke="#8b5b17" stroke-width=".4" stroke-linejoin="round"/>
      <path d="M27 35 L21.5 32 L23.3 35 L21.5 38 Z" fill="#d94c40" stroke="#7c2822" stroke-width=".4" stroke-linejoin="round"/>
      <path d="M35 36.2 Q36.5 35 38 36.2" fill="none" stroke="#8c5d1d" stroke-width="1" stroke-linecap="round"/>
      <path d="M5 64 Q12 59 21 62 Q30 68 40 64 Q50 59 59 62 Q68 59 75 64 Q71 71 56 72 L22 72 Q9 71 5 64Z" fill="#f9fdff"/>
      <path d="M11 67.5 Q20 69.5 29 67 Q38 71 48 66.5 Q57 68 68 66" fill="none" stroke="#cfe7f8" stroke-width="1.5" stroke-linecap="round" opacity=".9"/>
      <g fill="#ffffff" opacity=".9">
        <circle cx="8" cy="13" r=".9"/><circle cx="72" cy="10" r=".8"/><circle cx="15" cy="13" r=".6"/>
        <path d="M68 45 l1 2.5 2.5 1 -2.5 1 -1 2.5 -1 -2.5 -2.5 -1 2.5 -1Z"/>
      </g>
    `,

    brazier: `
      <defs>
        <radialGradient id="dvw-brazier-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="#ffd36e" stop-opacity=".92"/><stop offset=".55" stop-color="#ff9a3d" stop-opacity=".36"/><stop offset="1" stop-color="#ff9a3d" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="dvw-brazier-iron" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#566d83"/><stop offset=".55" stop-color="#2f4053"/><stop offset="1" stop-color="#192532"/>
        </linearGradient>
        <linearGradient id="dvw-brazier-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cbe4f6"/>
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="68" rx="33" ry="8" fill="#a8cfe8" opacity=".55"/>
      <circle cx="40" cy="38" r="34" fill="url(#dvw-brazier-glow)"/>
      <ellipse cx="40" cy="66" rx="31" ry="6.5" fill="#f8fcff"/>
      <ellipse cx="40" cy="64" rx="24" ry="5" fill="#ffcf6e" opacity=".25"/>
      <path d="M27 54 L18 68 M53 54 L62 68 M35 57 L31 69 M45 57 L49 69" stroke="#263545" stroke-width="4" stroke-linecap="round"/>
      <path d="M27 54 L18 68 M53 54 L62 68" stroke="#5b7289" stroke-width="1.1" opacity=".6" stroke-linecap="round"/>
      <circle cx="14" cy="44" r="4.5" fill="none" stroke="#2b3b4d" stroke-width="2.2"/>
      <circle cx="66" cy="44" r="4.5" fill="none" stroke="#2b3b4d" stroke-width="2.2"/>
      <path d="M16 43 Q19 55 30 58 Q40 61 50 58 Q61 55 64 43 Q54 48 40 48 Q26 48 16 43Z" fill="url(#dvw-brazier-iron)" stroke="#15202b" stroke-width="1.2"/>
      <path d="M23 50 Q30 56 40 57" fill="none" stroke="#8199af" stroke-width="1.1" opacity=".55" stroke-linecap="round"/>
      <path d="M52 54 Q57 52 60 48" fill="none" stroke="#0f1822" stroke-width="1.3" opacity=".6" stroke-linecap="round"/>
      <ellipse cx="40" cy="43" rx="24" ry="8.5" fill="#394c60" stroke="#14202b" stroke-width="1.4"/>
      <ellipse cx="40" cy="42.5" rx="20" ry="6.5" fill="#2a1c18"/>
      <g fill="#ff8a3a"><circle cx="30" cy="43.5" r="2.2"/><circle cx="38" cy="45" r="2.5"/><circle cx="47" cy="43.5" r="2.2"/><circle cx="54" cy="42" r="1.6"/></g>
      <g fill="#ffd76e"><circle cx="33" cy="43" r="1.1"/><circle cx="42" cy="44" r="1.2"/><circle cx="50" cy="42.5" r="1"/></g>
      <path d="M21 42 Q18 33 28 30 Q26 21 35 25 Q37 10 45 19 Q49 7 55 21 Q64 19 59 31 Q67 36 59 42 Q51 46 40 45 Q29 46 21 42Z" fill="#f26b2e"/>
      <path d="M28 42 Q26 34 34 32 Q36 23 41 22 Q44 29 49 28 Q55 31 52 38 Q55 42 48 43 Q38 46 28 42Z" fill="#ffb43b"/>
      <path d="M34 42 Q34 35 40 32 Q43 35 45 39 Q46 43 40 44 Q36 44 34 42Z" fill="#fff0a6"/>
      <path d="M39 44 Q40 38 43 39 Q45 42 42 45Z" fill="#ffffff" opacity=".9"/>
      <g fill="#ffd36e">
        <circle cx="30" cy="17" r="1.3"/><circle cx="51" cy="10" r="1.1"/><circle cx="61" cy="21" r="1.2"/><circle cx="23" cy="24" r="1"/><circle cx="57" cy="13" r=".8"/>
      </g>
      <path d="M14 41 Q17 37 22 39 Q24 42 21 44 Q17 45 14 41Z" fill="url(#dvw-brazier-snow)"/>
      <path d="M58 42 Q61 38 67 40 Q70 42 67 45 Q63 46 58 42Z" fill="url(#dvw-brazier-snow)"/>
      <path d="M7 66 Q14 61 23 64 Q31 69 40 65 Q50 61 59 64 Q68 61 75 66 Q70 72 56 73 L22 73 Q10 72 7 66Z" fill="#f9fdff"/>
      <path d="M13 69 Q22 71 31 67.5 Q40 72 50 67.5 Q59 68 68 67" fill="none" stroke="#d6e9f7" stroke-width="1.5" stroke-linecap="round" opacity=".9"/>
    `,

    cooking_spit: `
      <defs>
        <radialGradient id="dvw-spit-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="#ffcf6a" stop-opacity=".85"/><stop offset=".6" stop-color="#ff9a3d" stop-opacity=".3"/><stop offset="1" stop-color="#ff9a3d" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="dvw-spit-wood" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#bd8250"/><stop offset=".55" stop-color="#8d5832"/><stop offset="1" stop-color="#5e381d"/>
        </linearGradient>
        <linearGradient id="dvw-spit-meat" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#e09554"/><stop offset=".45" stop-color="#b96530"/><stop offset="1" stop-color="#7c3b1b"/>
        </linearGradient>
        <linearGradient id="dvw-spit-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cbe4f6"/>
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="67" rx="34" ry="8.5" fill="#a8cfe8" opacity=".55"/>
      <circle cx="40" cy="49" r="32" fill="url(#dvw-spit-glow)"/>
      <ellipse cx="40" cy="66" rx="32" ry="6.5" fill="#f8fcff"/>
      <path d="M40 13 L54 65" stroke="#58351d" stroke-width="4.6" stroke-linecap="round"/>
      <path d="M40 10 L13 66 M40 10 L67 66" stroke="url(#dvw-spit-wood)" stroke-width="5.4" stroke-linecap="round"/>
      <path d="M38.2 12 L12.2 63 M41.8 12 L67.8 63" stroke="#dca570" stroke-width="1" stroke-linecap="round" opacity=".45"/>
      <path d="M36.3 14.2 L43.7 10.2 M36.6 17.2 L44 13.2 M37.2 20 L44.3 16.2" stroke="#efe0bd" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M5 65 Q12 60 21 63 Q30 68 40 64.5 Q50 60 59 63 Q68 60 75 65 Q71 72 56 73 L22 73 Q9 72 5 65Z" fill="#f9fdff"/>
      <path d="M23 61 L57 57" stroke="#6d4224" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M24 56 L56 63" stroke="#80502c" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M25 59.3 L55 55.4" stroke="#c28b58" stroke-width=".9" opacity=".5" stroke-linecap="round"/>
      <ellipse cx="23" cy="61" rx="2.6" ry="3.1" fill="#d29a63" stroke="#7a4a27" stroke-width=".7"/>
      <ellipse cx="24" cy="56" rx="2.6" ry="3.1" fill="#d29a63" stroke="#7a4a27" stroke-width=".7"/>
      <path d="M29 61 Q24 53 33 49 Q31 40 39 43 Q39 32 45 38 Q50 29 53 40 Q60 42 56 51 Q62 56 55 62 Q48 66 40 64 Q34 66 29 61Z" fill="#f26b2e"/>
      <path d="M34 61 Q32 53 38 51 Q40 43 44 43 Q47 48 50 47 Q55 51 51 57 Q53 61 47 62 Q39 64 34 61Z" fill="#ffb43b"/>
      <path d="M38 61 Q38 55 42 52 Q45 55 46 58 Q46 62 42 62.5 Q39 62.5 38 61Z" fill="#fff0a6"/>
      <g fill="#ffd36e"><circle cx="29" cy="35" r="1.1"/><circle cx="55" cy="33" r="1.2"/><circle cx="50" cy="20" r=".9"/><circle cx="34" cy="24" r=".8"/></g>
      <path d="M15 36 L65 36" stroke="#6a4124" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M17 34.8 L63 34.8" stroke="#d09a65" stroke-width=".8" opacity=".55" stroke-linecap="round"/>
      <path d="M51 33.5 L58 27.5" stroke="#f1e4c8" stroke-width="3" stroke-linecap="round"/>
      <circle cx="58.6" cy="26.4" r="2.2" fill="#f5ead3" stroke="#c9b590" stroke-width=".6"/>
      <circle cx="61" cy="27.7" r="2" fill="#f5ead3" stroke="#c9b590" stroke-width=".6"/>
      <ellipse cx="40" cy="37" rx="13.5" ry="10.5" fill="url(#dvw-spit-meat)" stroke="#5b2a14" stroke-width="1.1"/>
      <path d="M28 39 Q34 46 46 45.5 Q51 44.5 53 41 Q48 44 40 44 Q34 43.5 28 39Z" fill="#5f2a12" opacity=".45"/>
      <path d="M31 34 Q36 29 44 30" fill="none" stroke="#ffe0a3" stroke-width="1.6" opacity=".55" stroke-linecap="round"/>
      <path d="M35 28 Q32.8 37 35 46 M45 28 Q47.2 37 45 46" fill="none" stroke="#f1d2a0" stroke-width="1.1" opacity=".75"/>
      <g fill="#f7e3ba" opacity=".8"><circle cx="37" cy="33" r=".7"/><circle cx="43" cy="38" r=".6"/><circle cx="40" cy="42" r=".6"/></g>
      <g fill="#ff9d3e"><circle cx="39" cy="48" r="1.2"/><circle cx="43.5" cy="49" r=".9"/><circle cx="36" cy="48.5" r=".7"/></g>
      <g fill="none" stroke="#fff7e8" stroke-width="1.2" stroke-linecap="round" opacity=".55">
        <path d="M32 25 Q29.5 21 33 18"/><path d="M49 23 Q52 20 49.5 17"/>
      </g>
      <path d="M10 67 Q18 62 26 65 Q34 70 43 66 Q52 62 61 65 Q68 62 73 67 Q67 73 55 74 L23 74 Q13 73 10 67Z" fill="#fbfeff" opacity=".92"/>
    `,

    cabin: `
      <defs>
        <linearGradient id="dvw-cabin-log" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#c18555"/><stop offset=".6" stop-color="#9a6037"/><stop offset="1" stop-color="#7f4b29"/>
        </linearGradient>
        <linearGradient id="dvw-cabin-side" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#8f532c"/><stop offset="1" stop-color="#5d351b"/>
        </linearGradient>
        <linearGradient id="dvw-cabin-door" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#7e4826"/><stop offset="1" stop-color="#4a2914"/>
        </linearGradient>
        <linearGradient id="dvw-cabin-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset=".65" stop-color="#eaf6ff"/><stop offset="1" stop-color="#c6e1f5"/>
        </linearGradient>
        <radialGradient id="dvw-cabin-window" cx="45%" cy="40%" r="70%">
          <stop offset="0" stop-color="#fff8cc"/><stop offset=".5" stop-color="#ffd166"/><stop offset="1" stop-color="#ef8b34"/>
        </radialGradient>
        <linearGradient id="dvw-cabin-stone" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#94a7b9"/><stop offset="1" stop-color="#5c7085"/>
        </linearGradient>
        <clipPath id="dvw-cabin-frontclip"><path d="M11 64 L43 66 L43 42 L27 27 L11 42 Z"/></clipPath>
        <clipPath id="dvw-cabin-sideclip"><path d="M43 66 L66 58 L62 34 L43 42 Z"/></clipPath>
      </defs>
      <ellipse cx="41" cy="67" rx="36" ry="9.5" fill="#a8cfe8" opacity=".55"/>
      <ellipse cx="41" cy="66" rx="35" ry="8.5" fill="#f8fcff"/>

      <g clip-path="url(#dvw-cabin-frontclip)">
        <rect x="10" y="26" width="35" height="41" fill="url(#dvw-cabin-log)"/>
        <g fill="none" stroke="#6a3b1f" stroke-width="1.2" opacity=".85">
          <path d="M9 46 Q27 48 45 46"/><path d="M9 50 Q27 52 45 50"/><path d="M9 54 Q27 56 45 54"/>
          <path d="M9 58 Q27 60 45 58"/><path d="M9 62 Q27 64 45 62"/><path d="M9 65.5 Q27 67 45 65.5"/>
        </g>
        <g fill="none" stroke="#d39b6a" stroke-width=".7" opacity=".45">
          <path d="M9 47.3 Q27 49.3 45 47.3"/><path d="M9 51.3 Q27 53.3 45 51.3"/><path d="M9 55.3 Q27 57.3 45 55.3"/>
          <path d="M9 59.3 Q27 61.3 45 59.3"/><path d="M9 63.3 Q27 65.3 45 63.3"/>
        </g>
      </g>
      <path d="M11 64 L43 66 L43 42 L27 27 L11 42 Z" fill="none" stroke="#4d2b15" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M13 43 L13 65 M41 43 L41 65" stroke="#6d3d20" stroke-width="1.8" opacity=".85"/>

      <g clip-path="url(#dvw-cabin-sideclip)">
        <rect x="42" y="30" width="26" height="40" fill="url(#dvw-cabin-side)"/>
        <g fill="none" stroke="#4a2711" stroke-width="1.2" opacity=".85">
          <path d="M42 45 L67 36"/><path d="M42 49 L67 40"/><path d="M42 53 L67 44"/>
          <path d="M42 57 L67 48"/><path d="M42 61 L67 52"/><path d="M42 65 L67 56"/>
        </g>
        <g fill="none" stroke="#bb7d4b" stroke-width=".7" opacity=".4">
          <path d="M42 46.3 L67 37.3"/><path d="M42 50.3 L67 41.3"/><path d="M42 54.3 L67 45.3"/>
          <path d="M42 58.3 L67 49.3"/><path d="M42 62.3 L67 53.3"/>
        </g>
      </g>
      <path d="M43 66 L66 58 L62 34 L43 42 Z" fill="none" stroke="#442612" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M43 45 L43 66" stroke="#5e351b" stroke-width="2" opacity=".85"/>

      <ellipse cx="27" cy="38" rx="5.5" ry="5.5" fill="#ffcf6b" opacity=".22"/>
      <circle cx="27" cy="38" r="2.9" fill="url(#dvw-cabin-window)" stroke="#462712" stroke-width="1.3"/>
      <path d="M27 35.3 V40.7 M24.3 38 H29.7" stroke="#5a3318" stroke-width=".8"/>

      <ellipse cx="35" cy="55" rx="8" ry="7" fill="#ffcf6b" opacity=".22"/>
      <rect x="31" y="50.5" width="9" height="8" rx="1.3" fill="url(#dvw-cabin-window)" stroke="#462712" stroke-width="1.8"/>
      <path d="M35.5 51 V58 M31.8 54.5 H39.2" stroke="#5a3318" stroke-width="1.1"/>
      <path d="M29.3 59 Q35 57.4 41.2 59" fill="none" stroke="#f8fcff" stroke-width="1.9" stroke-linecap="round"/>

      <ellipse cx="53.5" cy="49.5" rx="10" ry="9" fill="#ffcf6b" opacity=".22"/>
      <path d="M47.5 57.5 L59 53.5 L57.4 44 L46.2 48 Z" fill="url(#dvw-cabin-window)" stroke="#472813" stroke-width="2" stroke-linejoin="round"/>
      <path d="M51.8 46 L53.25 55.5 M46.7 52.75 L58.2 48.75" stroke="#5b341a" stroke-width="1.4"/>
      <path d="M46.3 59.2 L60 54.8" fill="none" stroke="#f8fcff" stroke-width="2.2" stroke-linecap="round"/>

      <path d="M16 65 L16 55 Q16 49.8 21.5 48.8 Q27 49.8 27 55 L27 65 Z" fill="url(#dvw-cabin-door)" stroke="#3e2210" stroke-width="1.4"/>
      <path d="M21.5 50 V65" fill="none" stroke="#3a1f0d" stroke-width="1"/>
      <path d="M18.4 52 Q17 57 17.4 64" fill="none" stroke="#b57b4c" stroke-width=".8" opacity=".5"/>
      <circle cx="21.5" cy="56.5" r="4" fill="none" stroke="#2e7c54" stroke-width="2.2"/>
      <path d="M19 55 Q21 52.5 24 54.5" fill="none" stroke="#58b37e" stroke-width=".8" opacity=".8"/>
      <circle cx="19" cy="54.5" r=".9" fill="#da4a3f"/><circle cx="23.8" cy="56" r=".9" fill="#da4a3f"/><circle cx="22" cy="59.3" r=".8" fill="#da4a3f"/>
      <circle cx="25.1" cy="60" r=".9" fill="#f3c35b" stroke="#8a5a16" stroke-width=".3"/>
      <path d="M14.5 65 L28 66 L27 69 L13.5 68 Z" fill="#7f93a6" stroke="#4f6376" stroke-width=".7"/>

      <path d="M27 28 L50 20 L35 37 L8 45 Z" fill="#4a2a17" stroke="#2c180c" stroke-width="1"/>
      <path d="M27 28 L50 20 L68 35 L44 46 Z" fill="#54301a" stroke="#2c180c" stroke-width="1"/>
      <path d="M8 45 L35 37 M44 46 L68 35" fill="none" stroke="#2a160a" stroke-width="1.6"/>

      <path d="M27 25 Q37 19 48 16 Q52 16 53 20 L38 35 Q36 38 33 35 Q29 38 26 34 Q22 37 18 35 Q14 39 9 39 Q11 34 20 29 Q24 27 27 25 Z" fill="url(#dvw-cabin-snow)" stroke="#ffffff" stroke-width=".7"/>
      <path d="M27 25 Q38 18 50 15 Q54 15 57 18 L69 31 Q72 34 69 37 Q66 40 63 37 Q60 41 57 38 Q54 42 51 39 Q48 43 45 41 Q42 43 40 39 Q36 38 35 35 Q31 34 27 30 Z" fill="url(#dvw-cabin-snow)" stroke="#ffffff" stroke-width="7" stroke-opacity="0" stroke-linejoin="round"/>
      <path d="M27 25 Q38 18 50 15 Q54 15 57 18 L69 31 Q72 34 69 37 Q66 40 63 37 Q60 41 57 38 Q54 42 51 39 Q48 43 45 41 Q42 43 40 39 Q36 38 35 35 Q31 34 27 30 Z" fill="url(#dvw-cabin-snow)"/>
      <path d="M14 36 Q22 31 33 26 M48 23 Q58 28 65 33" fill="none" stroke="#cbe4f6" stroke-width="1.5" stroke-linecap="round" opacity=".85"/>
      <path d="M30 22 Q35 19 41 18 M45 18 Q49 17 52 19" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" opacity=".9"/>
      <path d="M10 40 L9 46 L12 40.5 Z M21 37.5 L20.3 43 L23 38 Z M46 41.5 L46 47 L48.5 41.5 Z M60 38 L61 43 L63 37.5 Z" fill="#d6ecfa"/>

      <path d="M53 10 Q58 7 55 4 Q52 1 60 2 M55 10 Q61 8 59 5" fill="none" stroke="#eaf5fd" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>
      <rect x="48.5" y="11" width="8" height="16" rx="1" fill="url(#dvw-cabin-stone)" stroke="#3d5064" stroke-width=".9"/>
      <path d="M49 16 H56 M49 21 H56 M52.5 12 V16 M52.5 16.5 V21" fill="none" stroke="#3c4f63" stroke-width=".8" opacity=".8"/>
      <path d="M47.5 11 Q50 8.5 53 9.2 Q56 8 57.5 11 Q55 13 52.5 12 Q50 13 47.5 11Z" fill="#fbfeff"/>
      <path d="M48 24.5 Q52.5 22.5 57 24.5 Q56 27 52.5 26 Q49 27 48 24.5Z" fill="#fbfeff" opacity=".9"/>

      <path d="M2 67 Q10 61 20 64 Q28 70 38 66 Q47 61 56 64 Q66 60 78 66 Q74 73 58 75 L20 75 Q8 74 2 67Z" fill="#f9fdff"/>
      <path d="M8 70 Q20 72 31 68.5 Q43 72 55 68 Q65 67 72 70" fill="none" stroke="#d3e8f6" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>
      <ellipse cx="53" cy="59.5" rx="8" ry="2.6" fill="#ffcf6b" opacity=".28"/>
      <g fill="#ffffff" opacity=".9">
        <circle cx="9" cy="15" r=".9"/><circle cx="70" cy="13" r="1"/><circle cx="75" cy="22" r=".7"/><circle cx="7" cy="25" r=".8"/>
      </g>
    `,

    /* ── UPGRADES ──────────────────────────────────────────── */

    stone_axe: `
      <defs>
        <linearGradient id="dvw-saxe-haft" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stop-color="#7b4b2a"/><stop offset=".5" stop-color="#b07647"/><stop offset="1" stop-color="#d59d64"/>
        </linearGradient>
        <linearGradient id="dvw-saxe-stone" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#d6e1eb"/><stop offset=".45" stop-color="#a4b5c5"/><stop offset="1" stop-color="#607387"/>
        </linearGradient>
        <linearGradient id="dvw-saxe-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cbe4f6"/>
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="67" rx="33" ry="8" fill="#a8cfe8" opacity=".55"/>
      <ellipse cx="40" cy="66" rx="30" ry="6.5" fill="#f8fcff"/>
      <path d="M17 66 L55 16" stroke="url(#dvw-saxe-haft)" stroke-width="7.5" stroke-linecap="round"/>
      <path d="M18.5 64 L53.5 18.5" stroke="#edc08e" stroke-width="1.2" stroke-linecap="round" opacity=".5"/>
      <path d="M21 60.5 L19.2 64 M24.8 55.5 L23 59 M28.5 50.5 L26.7 54" stroke="#5f3a20" stroke-width="1.1" stroke-linecap="round" opacity=".75"/>
      <path d="M39 18 Q46 11 56 13 Q64 15 68 22 Q72 28 68 36 Q64 45 55 48 Q49 49 45 44 Q42 39 37 36 Q35 33 36 29 Q37 23 39 18 Z" fill="url(#dvw-saxe-stone)" stroke="#405367" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M40 19 Q45 15 51 14 Q46 19 44 25 Q40 23 40 19 Z" fill="#8d9fb1" opacity=".85"/>
      <path d="M52 23 L47 27 L48.5 32 M58 38 L54 40.5" fill="none" stroke="#44586c" stroke-width=".9" stroke-linecap="round" opacity=".8"/>
      <path d="M35 33 Q38 34 41 32" fill="none" stroke="#64798e" stroke-width=".8" stroke-linecap="round" opacity=".8"/>
      <path d="M66 18 Q72 25 69 33 Q65 43 56 47" fill="none" stroke="#f3f9fd" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>
      <path d="M70 28 L65 30 L69 33 Z" fill="#8fa3b5" stroke="#405367" stroke-width=".7" stroke-linejoin="round"/>
      <path d="M60 35 Q58 40 53 43" fill="none" stroke="#53677b" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>
      <path d="M42 15 Q48 10 56 12 Q61 13 64 16 Q58 17 54 15.5 Q48 17.5 42 15 Z" fill="url(#dvw-saxe-snow)" opacity=".95"/>
      <path d="M55 14.5 Q52 19 53 21" fill="none" stroke="#f3f9fd" stroke-width="1.3" stroke-linecap="round" opacity=".8"/>
      <g fill="none" stroke="#6a4327" stroke-width="2.2" stroke-linecap="round">
        <path d="M39 24 L51 28"/><path d="M38 28.5 L50 32.5"/><path d="M39 33 L49 36.5"/>
      </g>
      <g fill="none" stroke="#b07749" stroke-width=".7" stroke-linecap="round" opacity=".8">
        <path d="M39.5 23.2 L51.5 27.2"/><path d="M38.5 27.7 L50.5 31.7"/>
      </g>
      <circle cx="38.5" cy="28.5" r="2" fill="#5e3a22" stroke="#392112" stroke-width=".6"/>
      <path d="M6 65 Q12 60 21 63 Q29 68 38 64 Q48 60 57 63 Q67 60 74 65 Q70 72 56 73 L21 73 Q9 72 6 65Z" fill="#f9fdff"/>
      <path d="M12 68.5 Q21 70.5 30 67 Q39 71 49 66.5 Q58 68 67 66.5" fill="none" stroke="#cfe7f8" stroke-width="1.5" stroke-linecap="round" opacity=".9"/>
      <g fill="#ffffff" opacity=".9">
        <circle cx="12" cy="20" r=".9"/><circle cx="23" cy="13" r=".8"/><circle cx="72" cy="46" r=".8"/>
        <path d="M68 8 l1.1 2.8 2.8 1.1 -2.8 1.1 -1.1 2.8 -1.1 -2.8 -2.8 -1.1 2.8 -1.1Z"/>
      </g>
    `,

    iron_axe: `
      <defs>
        <linearGradient id="dvw-iaxe-haft" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stop-color="#6d4325"/><stop offset=".5" stop-color="#996139"/><stop offset="1" stop-color="#bf8654"/>
        </linearGradient>
        <linearGradient id="dvw-iaxe-steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#f1f8fd"/><stop offset=".28" stop-color="#b9ccda"/><stop offset=".62" stop-color="#7b92a6"/><stop offset="1" stop-color="#42586e"/>
        </linearGradient>
        <linearGradient id="dvw-iaxe-dark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#556b80"/><stop offset="1" stop-color="#27394b"/>
        </linearGradient>
        <linearGradient id="dvw-iaxe-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cbe4f6"/>
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="67" rx="33" ry="8" fill="#a8cfe8" opacity=".55"/>
      <ellipse cx="40" cy="66" rx="30" ry="6.5" fill="#f8fcff"/>
      <path d="M18 68 L47 17" stroke="url(#dvw-iaxe-haft)" stroke-width="6.6" stroke-linecap="round"/>
      <path d="M19.2 65.5 L45.4 20.5" stroke="#e3b482" stroke-width="1" stroke-linecap="round" opacity=".5"/>
      <path d="M23 61 L38 34" stroke="#3d2a22" stroke-width="6.9" stroke-linecap="round"/>
      <g fill="none" stroke="#725547" stroke-width=".9" opacity=".85" stroke-linecap="round">
        <path d="M21.8 58.7 L27.4 61.5"/><path d="M24 54.5 L29.6 57.3"/><path d="M26.3 50.3 L31.9 53.1"/><path d="M28.6 46.1 L34.2 48.9"/><path d="M30.9 41.9 L36.5 44.7"/><path d="M33.1 37.8 L38.7 40.6"/>
      </g>
      <circle cx="18" cy="68" r="3.7" fill="url(#dvw-iaxe-dark)" stroke="#1f2d3c" stroke-width=".9"/>
      <circle cx="18" cy="68" r="1.3" fill="#8ea3b7" opacity=".7"/>
      <path d="M45 13 Q53 8 62 11 Q70 15 72 24 Q73 33 68 40 Q63 47 55 49 Q51 49 49 45 Q54 42 56 35 Q57 27 52 22 Q49 19 44 21 Z" fill="url(#dvw-iaxe-steel)" stroke="#2b3d50" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M53 21 Q61 25 60 35 Q59 42 52 45.5" fill="none" stroke="#40576d" stroke-width="1.3" opacity=".7" stroke-linecap="round"/>
      <path d="M55 13.5 Q64 15 68.5 22.5 Q72 29 68.5 36.5 Q64.5 44 57 47.5" fill="none" stroke="#edf7fd" stroke-width="1.5" opacity=".65" stroke-linecap="round"/>
      <path d="M56 10 Q66 12 71 21 Q74 29 70 37 Q66 45 57 48" fill="none" stroke="#f8fcff" stroke-width="2.2" stroke-linecap="round" opacity=".95"/>
      <path d="M56 25 Q63 30 60 39" fill="none" stroke="#c7d9e7" stroke-width=".9" opacity=".45" stroke-linecap="round"/>
      <path d="M50 11.5 Q56 8 62.5 10.8 Q58 12 54 13.2 Z" fill="url(#dvw-iaxe-snow)" opacity=".95"/>
      <path d="M37.5 17.5 L48 12.5 L52 19.5 L51 32.5 L43.5 36.5 L37 31 Z" fill="url(#dvw-iaxe-dark)" stroke="#1c2a38" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M39.5 19 L47 15.5" fill="none" stroke="#8fa5ba" stroke-width="1.1" stroke-linecap="round" opacity=".65"/>
      <circle cx="43.5" cy="20.5" r="1.4" fill="#aabfd1" stroke="#1d2b39" stroke-width=".4"/>
      <circle cx="46.5" cy="29.5" r="1.4" fill="#aabfd1" stroke="#1d2b39" stroke-width=".4"/>
      <circle cx="40.5" cy="32.2" r="1.2" fill="#aabfd1" stroke="#1d2b39" stroke-width=".4"/>
      <path d="M6 65 Q12 60 21 63 Q29 68 38 64 Q48 60 57 63 Q67 60 74 65 Q70 72 56 73 L21 73 Q9 72 6 65Z" fill="#f9fdff"/>
      <path d="M12 68.5 Q21 70.5 30 67 Q39 71 49 66.5 Q58 68 67 66.5" fill="none" stroke="#cfe7f8" stroke-width="1.5" stroke-linecap="round" opacity=".9"/>
      <g fill="#ffffff" opacity=".9">
        <path d="M68 5 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2Z"/>
        <circle cx="71" cy="42" r=".9"/><circle cx="12" cy="22" r=".8"/>
      </g>
    `,

    battle_axe: `
      <defs>
        <linearGradient id="dvw-baxe-shaft" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#99623a"/><stop offset=".5" stop-color="#754626"/><stop offset="1" stop-color="#4e2d17"/>
        </linearGradient>
        <linearGradient id="dvw-baxe-frost" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#f3fcff"/><stop offset=".3" stop-color="#b6e3fa"/><stop offset=".66" stop-color="#6ab1df"/><stop offset="1" stop-color="#3878ad"/>
        </linearGradient>
        <linearGradient id="dvw-baxe-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff0a8"/><stop offset=".45" stop-color="#f4c14f"/><stop offset="1" stop-color="#b87a1f"/>
        </linearGradient>
        <linearGradient id="dvw-baxe-socket" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#45637f"/><stop offset="1" stop-color="#1b3149"/>
        </linearGradient>
        <radialGradient id="dvw-baxe-gem" cx="35%" cy="30%" r="75%">
          <stop offset="0" stop-color="#ffffff"/><stop offset=".4" stop-color="#b6efff"/><stop offset="1" stop-color="#3d92c9"/>
        </radialGradient>
      </defs>
      <ellipse cx="40" cy="68" rx="33" ry="8" fill="#a8cfe8" opacity=".55"/>
      <ellipse cx="41" cy="30" rx="36" ry="23" fill="#93d8ff" opacity=".13"/>
      <ellipse cx="40" cy="67" rx="31" ry="6.5" fill="#f8fcff"/>
      <rect x="36.8" y="15" width="6.4" height="52" rx="3.1" fill="url(#dvw-baxe-shaft)" stroke="#3a2110" stroke-width="1"/>
      <path d="M38.5 20 V63" fill="none" stroke="#dca570" stroke-width="1" stroke-linecap="round" opacity=".45"/>
      <rect x="36.3" y="45" width="7.4" height="16.5" rx="2" fill="#3c2b25"/>
      <path d="M36.7 48 L43.3 51 M36.7 52 L43.3 55 M36.7 56 L43.3 59 M36.7 60 L43.3 62.5" fill="none" stroke="#705747" stroke-width="1" opacity=".9"/>
      <rect x="35.6" y="41.5" width="8.8" height="3.4" rx="1.3" fill="url(#dvw-baxe-gold)" stroke="#8a5a15" stroke-width=".6"/>
      <rect x="35.6" y="61" width="8.8" height="3.2" rx="1.3" fill="url(#dvw-baxe-gold)" stroke="#8a5a15" stroke-width=".6"/>
      <path d="M40 64 L45 69 L40 75 L35 69 Z" fill="url(#dvw-baxe-gold)" stroke="#8a5a15" stroke-width="1"/>
      <circle cx="40" cy="69.5" r="1.7" fill="url(#dvw-baxe-gem)" stroke="#3b7fab" stroke-width=".5"/>
      <path d="M40 2 L46 12 L40 17 L34 12 Z" fill="url(#dvw-baxe-gold)" stroke="#8a5a15" stroke-width="1" stroke-linejoin="round"/>
      <path d="M40 5.5 L43 11.5 L40 15 L37 11.5 Z" fill="url(#dvw-baxe-frost)" stroke="#eefaff" stroke-width=".5"/>
      <path d="M43.5 21 Q52 15 62 11 Q71 17 73.5 27 Q73.5 37 64 46 Q56 49 50 45 Q47 41 43.5 37 Z" fill="url(#dvw-baxe-frost)" stroke="#2f5d86" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M36.5 21 Q28 15 18 11 Q9 17 6.5 27 Q6.5 37 16 46 Q24 49 30 45 Q33 41 36.5 37 Z" fill="url(#dvw-baxe-frost)" stroke="#2f5d86" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M62 11 Q71 17 73.5 27 Q73.5 37 64 46 Q56 49 50 45" fill="none" stroke="url(#dvw-baxe-gold)" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M18 11 Q9 17 6.5 27 Q6.5 37 16 46 Q24 49 30 45" fill="none" stroke="url(#dvw-baxe-gold)" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M61 15 Q68 20 70 28 Q70 36 63 42" fill="none" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" opacity=".65"/>
      <path d="M19 15 Q12 20 10 28 Q10 36 17 42" fill="none" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" opacity=".65"/>
      <path d="M44 23 Q50 18 57 15.5 Q52 21 49.5 28 Z" fill="#2c6899" opacity=".35"/>
      <path d="M36 23 Q30 18 23 15.5 Q28 21 30.5 28 Z" fill="#2c6899" opacity=".35"/>
      <path d="M45 35 Q50 38 56 43 Q49 41 45 38 Z" fill="#2c6899" opacity=".28"/>
      <path d="M35 35 Q30 38 24 43 Q31 41 35 38 Z" fill="#2c6899" opacity=".28"/>
      <g fill="none" stroke="#f8e3a4" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" opacity=".95">
        <path d="M54 25 L58 31 L54 37 M58 31 L63 31"/><path d="M26 25 L22 31 L26 37 M22 31 L17 31"/>
      </g>
      <g fill="#ffffff" opacity=".88">
        <path d="M50 16 Q55 12 62 11 Q58 14 54 15.2 Z"/><path d="M30 16 Q25 12 18 11 Q22 14 26 15.2 Z"/>
      </g>
      <path d="M73 22 L76 19 L74.5 24 Z M7 22 L4 19 L5.5 24 Z" fill="#e7f8ff" opacity=".95"/>
      <path d="M33.5 22 Q40 17 46.5 22 L46.5 37 Q40 42 33.5 37 Z" fill="url(#dvw-baxe-socket)" stroke="#8a5a15" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M35 23.5 Q40 19.6 45 23.5" fill="none" stroke="#f4c14f" stroke-width=".9" opacity=".8" stroke-linecap="round"/>
      <circle cx="40" cy="29" r="5.1" fill="url(#dvw-baxe-gold)" stroke="#8a5a15" stroke-width=".7"/>
      <circle cx="40" cy="29" r="3.1" fill="url(#dvw-baxe-gem)" stroke="#3f7fab" stroke-width=".6"/>
      <circle cx="39" cy="28" r=".9" fill="#ffffff" opacity=".9"/>
      <circle cx="40" cy="22.7" r="1.1" fill="url(#dvw-baxe-gold)"/>
      <circle cx="40" cy="35.5" r="1.1" fill="url(#dvw-baxe-gold)"/>
      <g fill="#ffffff" opacity=".9">
        <path d="M12 15 l1.1 2.8 2.8 1.1 -2.8 1.1 -1.1 2.8 -1.1 -2.8 -2.8 -1.1 2.8 -1.1Z"/>
        <path d="M69 15 l.9 2.3 2.3 .9 -2.3 .9 -.9 2.3 -.9 -2.3 -2.3 -.9 2.3 -.9Z"/>
        <circle cx="11" cy="56" r=".9"/><circle cx="70" cy="56" r=".8"/>
      </g>
      <path d="M8 66 Q16 61 25 64 Q32 69 40 65 Q49 61 57 64 Q66 61 72 66 Q68 72 55 73 L24 73 Q12 72 8 66Z" fill="#fbfeff" opacity=".92"/>
    `,

    fur_coat: `
      <defs>
        <linearGradient id="dvw-coat-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#bd8050"/><stop offset=".5" stop-color="#955a32"/><stop offset="1" stop-color="#663b1e"/>
        </linearGradient>
        <linearGradient id="dvw-coat-sleeve" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#a86b3e"/><stop offset="1" stop-color="#6c4022"/>
        </linearGradient>
        <linearGradient id="dvw-coat-fur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#f5eee3"/><stop offset="1" stop-color="#d4e2ec"/>
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="72" rx="28" ry="6" fill="#a8cfe8" opacity=".5"/>
      <ellipse cx="40" cy="73" rx="25" ry="4.5" fill="#f8fcff"/>
      <path d="M25 25 Q15 28 10 41 L4.5 57 Q3 63 9 66 Q15 69 20 62 L28 41 Z" fill="url(#dvw-coat-sleeve)" stroke="#4f2d17" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M55 25 Q65 28 70 41 L75.5 57 Q77 63 71 66 Q65 69 60 62 L52 41 Z" fill="url(#dvw-coat-sleeve)" stroke="#4f2d17" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M13 39 Q17 42 21 41 M9 49 Q13 52 18 51 M67 39 Q63 42 59 41 M71 49 Q67 52 62 51" fill="none" stroke="#d09868" stroke-width=".9" stroke-linecap="round" opacity=".5"/>
      <path d="M27 23 Q34 19 40 21 Q46 19 53 23 Q59 26 60 33 L65 66 Q65 71 60 72 L20 72 Q15 71 15 66 L20 33 Q21 26 27 23 Z" fill="url(#dvw-coat-body)" stroke="#4c2b15" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M21.5 36 Q20.5 50 19.5 65 M58.5 36 Q59.5 50 60.5 65" fill="none" stroke="#5e371d" stroke-width="2.2" opacity=".35" stroke-linecap="round"/>
      <path d="M40 22 V68" fill="none" stroke="#59341b" stroke-width="1.8" opacity=".85"/>
      <path d="M38.4 25 V68" fill="none" stroke="#e1ad79" stroke-width=".7" stroke-dasharray="2 2.2" opacity=".65"/>
      <rect x="22.5" y="50" width="11.5" height="12.5" rx="2" fill="#7c4a28" stroke="#573018" stroke-width="1"/>
      <rect x="46" y="50" width="11.5" height="12.5" rx="2" fill="#7c4a28" stroke="#573018" stroke-width="1"/>
      <path d="M23.5 53 Q28.2 55.3 33 53 M47 53 Q51.7 55.3 56.5 53" fill="none" stroke="#f0e6d6" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>
      <path d="M27 57 H30 M50.5 57 H53.5" fill="none" stroke="#c58e5c" stroke-width=".8" opacity=".7" stroke-linecap="round"/>
      <g fill="none" stroke="#8fd1f0" stroke-width=".9" stroke-linecap="round" opacity=".7">
        <path d="M30 37 V43 M27.4 38.5 L32.6 41.5 M32.6 38.5 L27.4 41.5"/>
      </g>
      <g fill="#f1d7a4" stroke="#7a5129" stroke-width=".8">
        <circle cx="40" cy="34" r="2.1"/><circle cx="40" cy="44" r="2.1"/><circle cx="40" cy="54" r="2.1"/>
      </g>
      <g fill="#6d4522"><circle cx="39.6" cy="33.6" r=".5"/><circle cx="39.6" cy="43.6" r=".5"/><circle cx="39.6" cy="53.6" r=".5"/></g>
      <path d="M36 30 Q34.5 36 35.5 42 M44 30 Q45.5 36 44.5 42" fill="none" stroke="#f2e6d2" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="35.5" cy="44.2" r="2.6" fill="#f8f0e2" stroke="#b99c7b" stroke-width=".7"/>
      <circle cx="44.5" cy="44.2" r="2.6" fill="#f8f0e2" stroke="#b99c7b" stroke-width=".7"/>
      <rect x="1.5" y="55.5" width="19" height="9" rx="4.5" transform="rotate(16 11 60)" fill="url(#dvw-coat-fur)" stroke="#c9d9e4" stroke-width="1"/>
      <rect x="59.5" y="55.5" width="19" height="9" rx="4.5" transform="rotate(-16 69 60)" fill="url(#dvw-coat-fur)" stroke="#c9d9e4" stroke-width="1"/>
      <g fill="#fdfbf7" stroke="#d2e0ea" stroke-width=".6">
        <circle cx="5.5" cy="65.2" r="2.2"/><circle cx="9.8" cy="66.8" r="2.3"/><circle cx="14.5" cy="68" r="2.2"/><circle cx="19" cy="67.6" r="2.1"/>
        <circle cx="74.5" cy="65.2" r="2.2"/><circle cx="70.2" cy="66.8" r="2.3"/><circle cx="65.5" cy="68" r="2.2"/><circle cx="61" cy="67.6" r="2.1"/>
      </g>
      <path d="M17 65 Q28 69 40 68 Q52 69 63 65 L63 70 Q52 75 40 74 Q28 75 17 70 Z" fill="url(#dvw-coat-fur)" stroke="#c9d9e4" stroke-width="1"/>
      <g fill="#fdfbf7" stroke="#d2e0ea" stroke-width=".6">
        <circle cx="20" cy="71" r="2.4"/><circle cx="26.2" cy="72.5" r="2.5"/><circle cx="33" cy="73.2" r="2.4"/><circle cx="40" cy="73.5" r="2.4"/><circle cx="47" cy="73.2" r="2.4"/><circle cx="53.8" cy="72.5" r="2.5"/><circle cx="60" cy="71" r="2.4"/>
      </g>
      <path d="M21 68.5 Q30 70.5 40 70 Q50 70.5 59 68.5" fill="none" stroke="#dbe8f0" stroke-width=".8" stroke-linecap="round" opacity=".8"/>
      <ellipse cx="40" cy="19" rx="15.5" ry="14.5" fill="url(#dvw-coat-body)" stroke="#4c2c16" stroke-width="1.3"/>
      <path d="M29 11 Q33 6.5 40 6.5 Q47 6.5 51 11" fill="none" stroke="#d39a68" stroke-width="1" stroke-linecap="round" opacity=".45"/>
      <ellipse cx="40" cy="20.5" rx="9" ry="9.5" fill="#3e2515" stroke="#2b170b" stroke-width=".9"/>
      <ellipse cx="40" cy="20.5" rx="10.2" ry="10.3" fill="none" stroke="#f5eee3" stroke-width="5.2" stroke-linecap="round" stroke-dasharray="0.1 5.25"/>
      <ellipse cx="40" cy="20.5" rx="10.2" ry="10.3" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-dasharray="0.1 4.6" opacity=".85"/>
      <path d="M35.5 25 Q40 27.5 44.5 25" fill="none" stroke="#cbb9a2" stroke-width=".8" opacity=".5" stroke-linecap="round"/>
      <g fill="#ffffff" opacity=".9">
        <circle cx="8" cy="20" r=".9"/><circle cx="72" cy="22" r=".9"/><circle cx="71" cy="14" r=".6"/><circle cx="9" cy="31" r=".6"/>
      </g>
    `,

    boots: `
      <defs>
        <linearGradient id="dvw-boots-leather" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#b5794b"/><stop offset=".5" stop-color="#8a5430"/><stop offset="1" stop-color="#5d371d"/>
        </linearGradient>
        <linearGradient id="dvw-boots-fur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f5eee4"/><stop offset="1" stop-color="#d5e3ed"/>
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="67" rx="36" ry="8.5" fill="#a8cfe8" opacity=".55"/>
      <ellipse cx="40" cy="66" rx="34" ry="7" fill="#f8fcff"/>
      <ellipse cx="23" cy="70" rx="19" ry="4" fill="#9fc7e2" opacity=".45"/>
      <ellipse cx="57" cy="70" rx="19" ry="4" fill="#9fc7e2" opacity=".45"/>

      <g>
        <path d="M4 63 Q4 60 9 60 L36 61 Q39 61 39 64 L39 67 Q39 71 34 72 L12 72 Q5 72 4 66 Z" fill="#263544" stroke="#15202b" stroke-width="1"/>
        <path d="M19 25 Q19 19 25 19 L34 18 Q39 18 39 24 L39 48 Q39 53 36 56 L36 65 Q36 69 31 69 L12 69 Q5 69 5 62 Q5 55 13 53 L17 51 Q19 49 19 45 Z" fill="url(#dvw-boots-leather)" stroke="#412411" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M14 53 Q8 56 8 63 Q8 66 11 68" fill="none" stroke="#4d2c16" stroke-width="1.1" stroke-linecap="round" opacity=".85"/>
        <path d="M9.5 58 Q12.5 55 17 54.3" fill="none" stroke="#dda773" stroke-width="1" stroke-linecap="round" opacity=".55"/>
        <path d="M22 27 Q21 36 22 47" fill="none" stroke="#dba36e" stroke-width="1.1" stroke-linecap="round" opacity=".42"/>
        <path d="M33 49 Q35 52 34.5 56" fill="none" stroke="#4b2a14" stroke-width="1" stroke-linecap="round" opacity=".7"/>
        <path d="M13 69.8 V72 M19 69.8 V72 M25 69.8 V72 M31 69.8 V72.2" fill="none" stroke="#8ea4b8" stroke-width="1.3" stroke-linecap="round" opacity=".75"/>
        <path d="M25 25 Q29.5 22.5 34 25 L34 47 Q29.5 50 25 47 Z" fill="#8a5430" stroke="#5b351b" stroke-width=".8"/>
        <g fill="none" stroke="#f3e5ca" stroke-width="1.3" stroke-linecap="round">
          <path d="M25 29 L34 34 M34 29 L25 34 M25 34 L34 39 M34 34 L25 39 M25 39 L34 44 M34 39 L25 44"/>
        </g>
        <g fill="#f4c14f" stroke="#7b531d" stroke-width=".4">
          <circle cx="25" cy="29" r="1"/><circle cx="34" cy="29" r="1"/><circle cx="25" cy="34" r="1"/><circle cx="34" cy="34" r="1"/><circle cx="25" cy="39" r="1"/><circle cx="34" cy="39" r="1"/><circle cx="25" cy="44" r="1"/><circle cx="34" cy="44" r="1"/>
        </g>
        <rect x="16.5" y="14.5" width="26" height="11" rx="5.5" fill="url(#dvw-boots-fur)" stroke="#c9d9e4" stroke-width="1"/>
        <g fill="#fdfbf7" stroke="#d1dfe9" stroke-width=".6">
          <circle cx="19.5" cy="24.5" r="2.2"/><circle cx="25.5" cy="25.3" r="2.4"/><circle cx="31.5" cy="25.2" r="2.3"/><circle cx="37.5" cy="24.4" r="2.2"/>
          <circle cx="21.5" cy="16.2" r="1.9"/><circle cx="29" cy="15.6" r="1.9"/><circle cx="36.8" cy="16.4" r="1.8"/>
        </g>
        <path d="M18 15.5 Q25 12 34 14.8 Q30 17.5 24 17.6 Q20 18.4 18 15.5Z" fill="#ffffff" opacity=".92"/>
        <path d="M5 61.5 Q8 56.5 14 58 Q12.5 62 8.5 63.2 Q5.5 64 5 61.5Z" fill="#f9fdff" opacity=".95"/>
      </g>

      <g transform="translate(82 0) scale(-1 1)">
        <path d="M4 63 Q4 60 9 60 L36 61 Q39 61 39 64 L39 67 Q39 71 34 72 L12 72 Q5 72 4 66 Z" fill="#263544" stroke="#15202b" stroke-width="1"/>
        <path d="M19 25 Q19 19 25 19 L34 18 Q39 18 39 24 L39 48 Q39 53 36 56 L36 65 Q36 69 31 69 L12 69 Q5 69 5 62 Q5 55 13 53 L17 51 Q19 49 19 45 Z" fill="url(#dvw-boots-leather)" stroke="#412411" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M14 53 Q8 56 8 63 Q8 66 11 68" fill="none" stroke="#4d2c16" stroke-width="1.1" stroke-linecap="round" opacity=".85"/>
        <path d="M9.5 58 Q12.5 55 17 54.3" fill="none" stroke="#dda773" stroke-width="1" stroke-linecap="round" opacity=".55"/>
        <path d="M22 27 Q21 36 22 47" fill="none" stroke="#dba36e" stroke-width="1.1" stroke-linecap="round" opacity=".42"/>
        <path d="M33 49 Q35 52 34.5 56" fill="none" stroke="#4b2a14" stroke-width="1" stroke-linecap="round" opacity=".7"/>
        <path d="M13 69.8 V72 M19 69.8 V72 M25 69.8 V72 M31 69.8 V72.2" fill="none" stroke="#8ea4b8" stroke-width="1.3" stroke-linecap="round" opacity=".75"/>
        <path d="M25 25 Q29.5 22.5 34 25 L34 47 Q29.5 50 25 47 Z" fill="#8a5430" stroke="#5b351b" stroke-width=".8"/>
        <g fill="none" stroke="#f3e5ca" stroke-width="1.3" stroke-linecap="round">
          <path d="M25 29 L34 34 M34 29 L25 34 M25 34 L34 39 M34 34 L25 39 M25 39 L34 44 M34 39 L25 44"/>
        </g>
        <g fill="#f4c14f" stroke="#7b531d" stroke-width=".4">
          <circle cx="25" cy="29" r="1"/><circle cx="34" cy="29" r="1"/><circle cx="25" cy="34" r="1"/><circle cx="34" cy="34" r="1"/><circle cx="25" cy="39" r="1"/><circle cx="34" cy="39" r="1"/><circle cx="25" cy="44" r="1"/><circle cx="34" cy="44" r="1"/>
        </g>
        <rect x="16.5" y="14.5" width="26" height="11" rx="5.5" fill="url(#dvw-boots-fur)" stroke="#c9d9e4" stroke-width="1"/>
        <g fill="#fdfbf7" stroke="#d1dfe9" stroke-width=".6">
          <circle cx="19.5" cy="24.5" r="2.2"/><circle cx="25.5" cy="25.3" r="2.4"/><circle cx="31.5" cy="25.2" r="2.3"/><circle cx="37.5" cy="24.4" r="2.2"/>
          <circle cx="21.5" cy="16.2" r="1.9"/><circle cx="29" cy="15.6" r="1.9"/><circle cx="36.8" cy="16.4" r="1.8"/>
        </g>
        <path d="M18 15.5 Q25 12 34 14.8 Q30 17.5 24 17.6 Q20 18.4 18 15.5Z" fill="#ffffff" opacity=".92"/>
        <path d="M5 61.5 Q8 56.5 14 58 Q12.5 62 8.5 63.2 Q5.5 64 5 61.5Z" fill="#f9fdff" opacity=".95"/>
      </g>

      <path d="M4 66 Q11 61 20 64 Q29 69 40 65 Q51 61 60 64 Q69 61 76 66 Q72 72 57 73 L23 73 Q8 72 4 66Z" fill="#fbfeff" opacity=".93"/>
      <g fill="#ffffff" opacity=".9">
        <circle cx="13" cy="11" r=".9"/><circle cx="68" cy="10" r="1"/><circle cx="71" cy="28" r=".8"/><circle cx="8" cy="32" r=".8"/>
        <path d="M66 5 l1.1 2.8 2.8 1.1 -2.8 1.1 -1.1 2.8 -1.1 -2.8 -2.8 -1.1 2.8 -1.1Z"/>
      </g>
    `,

    /* ── DECORATIONS ───────────────────────────────────────── */

    snowman: `
      <defs>
        <radialGradient id="dvw-snowman-ball" cx="36%" cy="30%" r="78%">
          <stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#f1f9ff"/><stop offset="1" stop-color="#c3e0f4"/>
        </radialGradient>
        <linearGradient id="dvw-snowman-scarf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ef6557"/><stop offset=".55" stop-color="#d6453d"/><stop offset="1" stop-color="#a82f2c"/>
        </linearGradient>
        <linearGradient id="dvw-snowman-hat" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#3c5168"/><stop offset=".5" stop-color="#253545"/><stop offset="1" stop-color="#101923"/>
        </linearGradient>
        <linearGradient id="dvw-snowman-carrot" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#ffc45a"/><stop offset="1" stop-color="#f27f24"/>
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="68" rx="34" ry="8.5" fill="#a8cfe8" opacity=".55"/>
      <ellipse cx="40" cy="67" rx="33" ry="7" fill="#f8fcff"/>

      <g fill="none" stroke="#6b4327" stroke-linecap="round" stroke-linejoin="round">
        <path d="M27 39 L10 31 M18 35 L14 28 M14 33 L7 34" stroke-width="2.4"/>
        <path d="M53 39 L70 30 M62 34 L66 27 M66 32 L73 33" stroke-width="2.4"/>
      </g>
      <path d="M26 38 L10 30 M52 38 L70 29" fill="none" stroke="#f3faff" stroke-width=".8" stroke-linecap="round" opacity=".75"/>

      <circle cx="40" cy="56" r="20" fill="url(#dvw-snowman-ball)" stroke="#b3d5ed" stroke-width=".9"/>
      <ellipse cx="45" cy="63" rx="12" ry="8" fill="#b9d9f0" opacity=".3"/>
      <ellipse cx="33.5" cy="49" rx="7.5" ry="4" transform="rotate(-28 33.5 49)" fill="#ffffff" opacity=".8"/>

      <circle cx="40" cy="39" r="15" fill="url(#dvw-snowman-ball)" stroke="#b3d5ed" stroke-width=".9"/>
      <ellipse cx="43.5" cy="45" rx="9" ry="5.5" fill="#b9d9f0" opacity=".3"/>
      <ellipse cx="35" cy="34" rx="5" ry="2.6" transform="rotate(-26 35 34)" fill="#ffffff" opacity=".8"/>

      <circle cx="40" cy="22" r="11" fill="url(#dvw-snowman-ball)" stroke="#b3d5ed" stroke-width=".9"/>
      <ellipse cx="43" cy="27" rx="7" ry="3.5" fill="#b9d9f0" opacity=".25"/>

      <g fill="#263440">
        <circle cx="36.2" cy="19.6" r="1.7"/><circle cx="44" cy="19.2" r="1.7"/>
        <circle cx="40" cy="37" r="1.8"/><circle cx="40" cy="43" r="1.8"/><circle cx="40" cy="49.5" r="1.8"/>
        <circle cx="35.4" cy="25.6" r=".85"/><circle cx="37.4" cy="27.1" r=".85"/><circle cx="40" cy="27.8" r=".85"/><circle cx="42.6" cy="27.3" r=".85"/><circle cx="44.8" cy="26.2" r=".85"/>
      </g>
      <g fill="#ffffff">
        <circle cx="35.7" cy="19" r=".45"/><circle cx="43.5" cy="18.6" r=".45"/>
        <circle cx="39.5" cy="36.4" r=".45"/><circle cx="39.5" cy="42.4" r=".45"/><circle cx="39.5" cy="48.9" r=".45"/>
      </g>
      <ellipse cx="32.5" cy="24.2" rx="2.6" ry="1.5" fill="#f5a79e" opacity=".55"/>
      <ellipse cx="48" cy="22.7" rx="2" ry="1.3" fill="#f5a79e" opacity=".45"/>

      <path d="M45 21 Q52 20.8 59.5 25 Q52.5 26.2 44.6 24.6 Z" fill="url(#dvw-snowman-carrot)" stroke="#c45f16" stroke-width=".6" stroke-linejoin="round"/>
      <path d="M47 22.3 Q52 22.8 56.2 24.2" fill="none" stroke="#ffe2a6" stroke-width=".7" stroke-linecap="round" opacity=".75"/>

      <path d="M28 29.2 Q40 35 52 29.2 L52.5 33.4 Q40 39.6 27.5 33.4 Z" fill="url(#dvw-snowman-scarf)" stroke="#8e2622" stroke-width="1"/>
      <path d="M30 31.2 Q40 36.5 50 31.1" fill="none" stroke="#f5e3c2" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>
      <path d="M33 32.5 Q30 41 27 49 L32.2 51.2 Q35.5 42 37.3 34 Z" fill="url(#dvw-snowman-scarf)" stroke="#8e2622" stroke-width="1" stroke-linejoin="round"/>
      <path d="M29.8 42.2 L35.3 43.8 M28.2 46.5 L33.8 48.1" fill="none" stroke="#f5e3c2" stroke-width="1.2" stroke-linecap="round" opacity=".85"/>
      <g fill="none" stroke="#d6453d" stroke-width="1.4" stroke-linecap="round">
        <path d="M27.2 50 L26.2 54 M29.7 51 L29.2 55 M32.2 51.2 L32.2 55"/>
      </g>

      <g transform="rotate(-7 40 12)">
        <ellipse cx="40" cy="12.2" rx="13" ry="3.2" fill="#22303e" stroke="#101923" stroke-width=".8"/>
        <path d="M33.5 12 L34.5 2.5 Q34.5 1 36 1 L44 1 Q45.5 1 45.5 2.5 L46.5 12 Z" fill="url(#dvw-snowman-hat)" stroke="#101923" stroke-width="1"/>
        <path d="M33.8 8.3 L46.2 8.3 L46.5 12 L33.5 12 Z" fill="#d6453d"/>
        <rect x="35.6" y="8.6" width="3.2" height="2.8" rx=".5" fill="none" stroke="#f4c14f" stroke-width="1"/>
        <path d="M34 2.6 Q36 0 40 .5 Q44 0 46 2.6 Q43 3.6 40 3.1 Q37 3.8 34 2.6Z" fill="#fbfeff"/>
        <path d="M27 11.5 Q30 9 34 10.4 Q33 12.5 29 12.8 Z" fill="#fbfeff"/>
        <path d="M34.8 2 L34 6.5 L36.2 3.2 Z M45.2 2 L46 6 L44.2 2.8 Z" fill="#e2f2fc"/>
      </g>

      <path d="M6 67 Q14 62 23 65 Q31 70 40 66 Q49 62 58 65 Q67 61 75 67 Q70 73 56 74 L22 74 Q10 73 6 67Z" fill="#f9fdff"/>
      <path d="M12 70 Q21 72 30 68.5 Q39 72.5 49 68 Q58 69.5 68 68" fill="none" stroke="#cfe7f8" stroke-width="1.5" stroke-linecap="round" opacity=".9"/>
      <g fill="#ffffff" opacity=".92">
        <circle cx="9" cy="15" r=".9"/><circle cx="70" cy="14" r=".9"/><circle cx="74" cy="44" r=".8"/><circle cx="7" cy="50" r=".8"/>
        <path d="M69 49 l1.1 2.8 2.8 1.1 -2.8 1.1 -1.1 2.8 -1.1 -2.8 -2.8 -1.1 2.8 -1.1Z"/>
      </g>
    `,

    pine_banner: `
      <defs>
        <linearGradient id="dvw-banner-wood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#c08755"/><stop offset=".55" stop-color="#966039"/><stop offset="1" stop-color="#684022"/>
        </linearGradient>
        <linearGradient id="dvw-banner-flag" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#49c18c"/><stop offset=".45" stop-color="#22906c"/><stop offset="1" stop-color="#0e5e4c"/>
        </linearGradient>
        <linearGradient id="dvw-banner-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff0a8"/><stop offset=".5" stop-color="#f4c14f"/><stop offset="1" stop-color="#b87a1f"/>
        </linearGradient>
        <linearGradient id="dvw-banner-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cbe4f6"/>
        </linearGradient>
      </defs>
      <ellipse cx="38" cy="67" rx="35" ry="8.5" fill="#a8cfe8" opacity=".55"/>
      <ellipse cx="39" cy="66" rx="33" ry="7" fill="#f8fcff"/>

      <g fill="#2b8862" stroke="#195943" stroke-width=".6" stroke-linejoin="round">
        <path d="M19 46 L9.5 43 L15.5 50 Z"/><path d="M25 46 L34.5 43 L28.5 50 Z"/>
        <path d="M19 52 L8 50 L15.5 57 Z"/><path d="M25 52 L35.5 50 L28.5 57 Z"/>
        <path d="M19 58 L9.5 57 L16.5 63 Z"/><path d="M25 58 L34.5 57 L28 63 Z"/>
      </g>
      <path d="M17 48 L12 46 M28 48 L32 46 M16 54 L12 52.5 M30 54 L33 52.5" fill="none" stroke="#7ad6b4" stroke-width=".7" opacity=".55" stroke-linecap="round"/>
      <g fill="#d94a3f" stroke="#8e2822" stroke-width=".4">
        <circle cx="15.5" cy="54" r="1.4"/><circle cx="29" cy="55" r="1.4"/><circle cx="22" cy="58.5" r="1.3"/>
      </g>

      <rect x="18.5" y="13" width="6.5" height="54" rx="3.2" fill="url(#dvw-banner-wood)" stroke="#452912" stroke-width="1.1"/>
      <path d="M20.4 17 Q20 39 20.4 64" fill="none" stroke="#dea873" stroke-width="1" stroke-linecap="round" opacity=".5"/>
      <circle cx="21.8" cy="10.5" r="4.2" fill="url(#dvw-banner-gold)" stroke="#8a5a15" stroke-width="1"/>
      <path d="M21.8 3 L24.2 8 L21.8 10.3 L19.4 8 Z" fill="url(#dvw-banner-gold)" stroke="#8a5a15" stroke-width=".8" stroke-linejoin="round"/>
      <path d="M19.5 9.5 Q21 7.2 24 9 M19.3 12 Q21.8 10 24.5 12" fill="none" stroke="#8a5a15" stroke-width=".7" opacity=".8" stroke-linecap="round"/>
      <path d="M17.8 8.6 Q20 6.2 23 7 Q25 8 25.6 10.3 Q23 9.6 21.8 9.6 Q20 10 17.8 8.6Z" fill="#fbfeff"/>

      <path d="M24 19 Q38 15 52 18 Q64 20 75 18 Q70 24 65 28 Q72 33 75 40 Q62 35 50 39 Q37 43 24 43 Z" fill="url(#dvw-banner-flag)" stroke="url(#dvw-banner-gold)" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M26 28 Q38 24 52 26 Q60 27 67 25" fill="none" stroke="#0c5947" stroke-width="2.2" stroke-linecap="round" opacity=".35"/>
      <path d="M26 37 Q38 34 48 35 Q56 35 63 32" fill="none" stroke="#8ae5c3" stroke-width="1.4" stroke-linecap="round" opacity=".35"/>
      <path d="M35 19 Q33 30 35 42" fill="none" stroke="#0c5947" stroke-width="2" stroke-linecap="round" opacity=".28"/>
      <path d="M47 19 Q45 29 48 38" fill="none" stroke="#8ae5c3" stroke-width="1.3" stroke-linecap="round" opacity=".25"/>
      <g fill="none" stroke="#edfdff" stroke-linecap="round">
        <path d="M46 23 V38 M39.5 26.5 L52.5 34.5 M52.5 26.5 L39.5 34.5" stroke-width="1.5"/>
        <path d="M46 25.5 L43.8 23.4 M46 25.5 L48.2 23.4 M46 35.5 L43.8 37.6 M46 35.5 L48.2 37.6 M41 28.4 L40 25.8 M41 28.4 L38.5 28.8 M51 32.6 L53.5 32.2 M51 32.6 L52 35.2 M51 28.4 L52 25.8 M51 28.4 L53.5 28.8 M41 32.6 L40 35.2 M41 32.6 L38.5 32.2" stroke-width="1.1" opacity=".9"/>
      </g>
      <circle cx="46" cy="30.5" r="2.2" fill="url(#dvw-banner-gold)" stroke="#0c5e4a" stroke-width=".7"/>
      <circle cx="46" cy="30.5" r=".8" fill="#d8f8ff"/>
      <g fill="#ffffff">
        <circle cx="46" cy="23" r="1"/><circle cx="46" cy="38" r="1"/><circle cx="39.5" cy="26.5" r="1"/><circle cx="52.5" cy="34.5" r="1"/><circle cx="52.5" cy="26.5" r="1"/><circle cx="39.5" cy="34.5" r="1"/>
      </g>
      <path d="M26 18 Q34 15.2 42 17 Q48 16 54 18.2 Q45 20.2 37 20.2 Q30 20.2 26 18Z" fill="#fbfeff" opacity=".9"/>
      <circle cx="75.2" cy="18.2" r="1.8" fill="url(#dvw-banner-gold)" stroke="#8a5a15" stroke-width=".5"/>
      <circle cx="75.2" cy="40" r="1.8" fill="url(#dvw-banner-gold)" stroke="#8a5a15" stroke-width=".5"/>
      <circle cx="24.2" cy="20" r="1.3" fill="url(#dvw-banner-gold)" stroke="#8a5a15" stroke-width=".4"/>
      <circle cx="24.2" cy="42" r="1.3" fill="url(#dvw-banner-gold)" stroke="#8a5a15" stroke-width=".4"/>

      <path d="M5 66 Q13 61 22 64 Q30 69 40 65 Q50 61 59 64 Q68 61 76 66 Q72 73 57 74 L20 74 Q8 72 5 66Z" fill="#f9fdff"/>
      <path d="M11 69 Q21 71 30 67.5 Q39 71.5 49 67 Q58 68.5 69 67" fill="none" stroke="#cfe7f8" stroke-width="1.5" stroke-linecap="round" opacity=".9"/>
      <g fill="#ffffff" opacity=".9">
        <circle cx="8" cy="20" r=".9"/><circle cx="70" cy="10" r=".9"/><circle cx="72" cy="51" r=".8"/><circle cx="10" cy="37" r=".8"/>
        <path d="M64 4 l1 2.6 2.6 1 -2.6 1 -1 2.6 -1 -2.6 -2.6 -1 2.6 -1Z"/>
      </g>
    `,

    golden_statue: `
      <defs>
        <linearGradient id="dvw-statue-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#9db0c1"/><stop offset=".55" stop-color="#7b8fa3"/><stop offset="1" stop-color="#566b80"/>
        </linearGradient>
        <linearGradient id="dvw-statue-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#fff4b5"/><stop offset=".35" stop-color="#fbcf53"/><stop offset=".72" stop-color="#e3a123"/><stop offset="1" stop-color="#b67516"/>
        </linearGradient>
        <linearGradient id="dvw-statue-gold-dark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#e5a628"/><stop offset="1" stop-color="#9c6415"/>
        </linearGradient>
        <linearGradient id="dvw-statue-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c9e3f6"/>
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="69" rx="35" ry="8.5" fill="#a8cfe8" opacity=".55"/>
      <ellipse cx="40" cy="68" rx="34" ry="7.5" fill="#eef8ff"/>

      <path d="M59 65 L66 60 L66 67 L59 72 Z" fill="#3e5266" stroke="#27394b" stroke-width=".8" stroke-linejoin="round"/>
      <rect x="14" y="65" width="45" height="7.5" rx="1" fill="url(#dvw-statue-front)" stroke="#394d60" stroke-width=".9"/>
      <path d="M14 65 L21 60 L66 60 L59 65 Z" fill="#d6e8f6" stroke="#a6c3d9" stroke-width=".6" stroke-linejoin="round"/>
      <path d="M17 67.5 H56" fill="none" stroke="#c2d4e3" stroke-width=".7" opacity=".5"/>

      <path d="M51 49 L57 45 L57 59 L51 63 Z" fill="#495e73" stroke="#2e4256" stroke-width=".8" stroke-linejoin="round"/>
      <rect x="23" y="49" width="28" height="14" fill="url(#dvw-statue-front)" stroke="#394d60" stroke-width=".9"/>
      <path d="M23 49 L29 44.5 L57 45 L51 49 Z" fill="#c4d7e6" stroke="#96b3ca" stroke-width=".6" stroke-linejoin="round"/>
      <path d="M26 51 V61 M48 51 V61" fill="none" stroke="#4f657a" stroke-width=".8" opacity=".5"/>
      <rect x="29.5" y="53.3" width="15" height="6.2" rx="1.4" fill="url(#dvw-statue-gold)" stroke="#895915" stroke-width=".8"/>
      <path d="M32 56.4 Q35 54.1 38 56.4 Q35 58.7 32 56.4 Z M38 56.4 L41.5 54.6 L41.5 58.2 Z" fill="#7d4e10" opacity=".85"/>
      <circle cx="34.2" cy="56.1" r=".4" fill="#ffe9a3"/>
      <circle cx="31" cy="54.7" r=".55" fill="#fff2b8"/><circle cx="43" cy="54.7" r=".55" fill="#fff2b8"/>

      <path d="M57 44 L63 40 L63 44.8 L57 48.8 Z" fill="#50667b" stroke="#2e4256" stroke-width=".8" stroke-linejoin="round"/>
      <rect x="19" y="44" width="38" height="4.8" rx="1.2" fill="#93a8ba" stroke="#394d60" stroke-width=".9"/>
      <path d="M19 44 L25 40 L63 40 L57 44 Z" fill="#dcebf6" stroke="#a1bdd3" stroke-width=".6" stroke-linejoin="round"/>

      <path d="M55 25 Q62 16 71 12 Q69 22 62 28 Q69 33 70 41 Q61 36 54 32 Z" fill="url(#dvw-statue-gold)" stroke="#976114" stroke-width="1.1" stroke-linejoin="round"/>
      <path d="M57.5 28 Q63 22 68 17 M58 30 Q64 32 67 37" fill="none" stroke="#b57819" stroke-width=".7" opacity=".75" stroke-linecap="round"/>
      <path d="M58.5 25.5 Q63 19.5 67.5 16.5" fill="none" stroke="#fff4c4" stroke-width="1" stroke-linecap="round" opacity=".7"/>

      <path d="M34 17 Q38 8 46.5 12 Q43.2 14.2 42 19.5 Z" fill="#ffdc68" stroke="#9a6416" stroke-width=".8" stroke-linejoin="round"/>
      <path d="M20 31 Q22 21.5 33 17.8 Q45 14 55 23 Q58 27 56 32 Q48 25 39 27 Q31 29 26 36 Q21 36 20 31 Z" fill="url(#dvw-statue-gold)" stroke="#956013" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M30 32.5 Q39 27.5 49 28.5 Q53 29 55 31" fill="none" stroke="#a86a14" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>
      <path d="M29 22.3 Q37 16.3 47 19.1" fill="none" stroke="#fffbe6" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
      <g fill="none" stroke="#b77718" stroke-width=".8" stroke-linecap="round" opacity=".7">
        <path d="M35 22 Q37 24 35 26"/><path d="M40 21 Q42 23 40 25"/><path d="M45 22 Q47 24 45 26"/><path d="M37 26 Q39 28 37 30"/><path d="M42 25 Q44 27 42 29"/>
      </g>
      <path d="M33 28 Q36 36 44 34 Q40.2 31.2 39 27.2 Z" fill="#ffd35c" stroke="#9a6416" stroke-width=".8" stroke-linejoin="round"/>
      <path d="M30 23 Q28 27 30 31" fill="none" stroke="#b77718" stroke-width="1" stroke-linecap="round" opacity=".8"/>
      <circle cx="27.5" cy="25.5" r="2.2" fill="#4a2f12"/>
      <circle cx="27" cy="25" r=".8" fill="#ffffff"/>
      <circle cx="28.1" cy="26" r=".35" fill="#fff6cf" opacity=".8"/>
      <path d="M20.5 32 Q23 33.5 25.5 32.5" fill="none" stroke="#754611" stroke-width="1.1" stroke-linecap="round"/>

      <path d="M20 43 Q23 36 29 39 Q33 34 39 38 Q44 33 50 38 Q56 36 60 42 Q50 46 40 44 Q29 47 20 43 Z" fill="url(#dvw-statue-gold-dark)" stroke="#956013" stroke-width=".9" stroke-linejoin="round"/>
      <path d="M24 41 Q28 38 32 40 M38 39.5 Q42 37 46 39.5 M50 39.5 Q54 38 57 40.5" fill="none" stroke="#ffe38a" stroke-width="1" stroke-linecap="round" opacity=".8"/>
      <path d="M18 42 Q20 38.5 25 40 Q30 37 35 39 Q40 36 45 39 Q50 36.5 55 39 Q60 37.5 63 41 Q60 44 54 42.5 Q48 45 42 42.5 Q36 45 30 42.5 Q24 45 18 42 Z" fill="url(#dvw-statue-gold)" stroke="#956013" stroke-width=".8" stroke-linejoin="round"/>
      <path d="M18.5 43 Q20 39.5 25 40 Q30 37.5 35 39.3 Q40 36.5 45 39.3 Q50 37 55 39.3 Q60 37.8 62.5 41 Q55 39.5 50 41.5 Q45 39.5 40 42 Q35 40 30 42.5 Q25 40.5 18.5 43Z" fill="#fbfeff" opacity=".92"/>
      <g fill="#d7edfb"><path d="M23 48.8 L22.5 52 L25 48.8 Z"/><path d="M50 48.8 L50.5 51.5 L52.5 48.8 Z"/></g>

      <path d="M5 68 Q9 62 16 64 Q21 65 22 69 Q17 73 9 73 Q5 72 5 68 Z" fill="#f9fdff"/>
      <path d="M58 69 Q62 63 70 64 Q77 64 76 69 Q73 73 64 73 Q59 72 58 69 Z" fill="#f9fdff"/>
      <path d="M9 70 Q13 68 18 69.5 M62 70 Q67 67.5 72 69.5" fill="none" stroke="#cfe7f8" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>

      <g fill="#fff6c9" stroke="#e0aa35" stroke-width=".35">
        <path d="M13 17 L14.1 21 L18 22 L14.1 23 L13 27 L11.9 23 L8 22 L11.9 21 Z"/>
        <path d="M68 8 L68.8 11 L71.5 11.8 L68.8 12.6 L68 15.5 L67.2 12.6 L64.5 11.8 L67.2 11 Z"/>
        <path d="M73 46 L73.7 48.5 L76 49.2 L73.7 49.9 L73 52.5 L72.3 49.9 L70 49.2 L72.3 48.5 Z"/>
        <circle cx="16" cy="31" r="1.1"/><circle cx="62" cy="47" r=".9"/><circle cx="22" cy="13" r=".8"/>
      </g>
    `,

    /* ── EXTRAS ────────────────────────────────────────────── */

    campfire: `
      <defs>
        <radialGradient id="dvw-camp-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="#ffd36e" stop-opacity=".92"/><stop offset=".55" stop-color="#ff9a3d" stop-opacity=".34"/><stop offset="1" stop-color="#ff9a3d" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="dvw-camp-stone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#9fb1c2"/><stop offset=".55" stop-color="#7a8fa3"/><stop offset="1" stop-color="#4f6377"/>
        </linearGradient>
        <linearGradient id="dvw-camp-snow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cbe4f6"/>
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="61" rx="36" ry="9.5" fill="#a8cfe8" opacity=".55"/>
      <ellipse cx="40" cy="59.5" rx="34" ry="8" fill="#f8fcff"/>
      <circle cx="40" cy="43" r="35" fill="url(#dvw-camp-glow)"/>

      <g stroke="#3d5063" stroke-width=".9">
        <ellipse cx="17" cy="55.5" rx="6.6" ry="4.8" fill="url(#dvw-camp-stone)"/>
        <ellipse cx="27" cy="50.5" rx="7.3" ry="4.8" fill="url(#dvw-camp-stone)"/>
        <ellipse cx="40" cy="48.5" rx="8" ry="4.8" fill="url(#dvw-camp-stone)"/>
        <ellipse cx="53" cy="50.5" rx="7.3" ry="4.8" fill="url(#dvw-camp-stone)"/>
        <ellipse cx="63" cy="55.5" rx="6.6" ry="4.8" fill="url(#dvw-camp-stone)"/>
      </g>
      <g fill="#f9fdff" opacity=".92">
        <ellipse cx="17" cy="52.8" rx="4.4" ry="1.8"/><ellipse cx="27" cy="47.8" rx="5" ry="1.8"/><ellipse cx="40" cy="45.8" rx="5.6" ry="1.8"/><ellipse cx="53" cy="47.8" rx="5" ry="1.8"/><ellipse cx="63" cy="52.8" rx="4.4" ry="1.8"/>
      </g>

      <path d="M22 59.5 L57 54" stroke="#6d4324" stroke-width="7.2" stroke-linecap="round"/>
      <path d="M23 54 L57 60.5" stroke="#7f4f2b" stroke-width="7.2" stroke-linecap="round"/>
      <path d="M25 57.8 L54 52.8 M26 52.8 L54 58.6" fill="none" stroke="#c28b58" stroke-width=".9" stroke-linecap="round" opacity=".5"/>
      <ellipse cx="22" cy="59.5" rx="2.7" ry="3.4" fill="#d59c65" stroke="#774725" stroke-width=".7"/>
      <ellipse cx="23" cy="54" rx="2.7" ry="3.4" fill="#d59c65" stroke="#774725" stroke-width=".7"/>
      <ellipse cx="22.4" cy="59.4" rx="1.2" ry="1.7" fill="none" stroke="#9f6a3e" stroke-width=".6"/>
      <ellipse cx="23.4" cy="54" rx="1.2" ry="1.7" fill="none" stroke="#9f6a3e" stroke-width=".6"/>

      <path d="M27 58 Q22 49 31 46 Q28 38 36 40 Q37 27 44 34 Q48 24 52 35 Q60 34 56 45 Q64 49 57 57 Q50 62 40 60 Q33 62 27 58 Z" fill="#f26b2e"/>
      <path d="M33 58 Q31 50 37 48 Q38 41 42 40 Q45 46 49 44 Q55 48 51 54 Q54 58 47 59 Q39 61 33 58 Z" fill="#ffb43b"/>
      <path d="M38 58 Q37 52 41 49 Q44 52 46 55 Q47 59 42 60 Z" fill="#fff0a6"/>
      <path d="M41 59 Q41 54 43.5 54.5 Q45 57 43 60 Z" fill="#ffffff" opacity=".9"/>

      <path d="M73 27 L52 38" stroke="#7a4a2a" stroke-width="2" stroke-linecap="round"/>
      <g transform="rotate(-28 56.5 35.6)">
        <rect x="52.2" y="32.5" width="8.6" height="6.2" rx="2.4" fill="#fff8ea" stroke="#d4bf9c" stroke-width=".8"/>
        <path d="M53 37.2 Q56.5 39 60.2 37.2" fill="none" stroke="#df9f58" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>
      </g>
      <g transform="rotate(-28 50.2 38.9)">
        <rect x="46" y="35.8" width="8.4" height="6.1" rx="2.3" fill="#fff8ea" stroke="#d4bf9c" stroke-width=".8"/>
        <path d="M46.8 40.4 Q50.2 42.2 53.8 40.4" fill="none" stroke="#df9f58" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>
      </g>

      <g fill="#ffd36e">
        <circle cx="30" cy="22" r="1.3"/><circle cx="49" cy="17" r="1.1"/><circle cx="58" cy="22" r="1"/><circle cx="24" cy="31" r=".9"/><circle cx="44" cy="12" r=".8"/>
      </g>

      <g stroke="#3d5063" stroke-width=".9">
        <ellipse cx="18" cy="62.5" rx="7" ry="4.8" fill="url(#dvw-camp-stone)"/>
        <ellipse cx="29.5" cy="65.2" rx="7.5" ry="4.7" fill="url(#dvw-camp-stone)"/>
        <ellipse cx="40" cy="66" rx="7.8" ry="4.7" fill="url(#dvw-camp-stone)"/>
        <ellipse cx="50.5" cy="65.2" rx="7.5" ry="4.7" fill="url(#dvw-camp-stone)"/>
        <ellipse cx="62" cy="62.5" rx="7" ry="4.8" fill="url(#dvw-camp-stone)"/>
      </g>
      <g fill="url(#dvw-camp-snow)" opacity=".95">
        <path d="M12.5 61.8 Q16 57.5 23.5 59.2 Q22 62.5 18 62.5 Q15 64 12.5 61.8Z"/>
        <path d="M24 64.2 Q27 60.3 34 62 Q32.5 65 29 65.2 Q26.5 66.5 24 64.2Z"/>
        <path d="M34.5 65 Q38 61 43 62.5 Q42.5 65.5 39.5 65.8 Q37 67 34.5 65Z"/>
        <path d="M45.2 64.4 Q48 60.6 54.8 62 Q53.5 65 50 65.2 Q47.5 66.5 45.2 64.4Z"/>
        <path d="M56.8 62 Q60.5 58 66.8 59.5 Q65.5 62.7 62 62.7 Q59.2 64.2 56.8 62Z"/>
      </g>
      <path d="M7 65 Q12 61 18 63 M65 64 Q69 61 74 64" fill="none" stroke="#d3e8f6" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>
    `,

    mitts: `
      <defs>
        <linearGradient id="dvw-mitts-red" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ea6a5c"/><stop offset=".55" stop-color="#cc483e"/><stop offset="1" stop-color="#9d2e2a"/>
        </linearGradient>
        <linearGradient id="dvw-mitts-teal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#49b7a0"/><stop offset=".55" stop-color="#2c8d79"/><stop offset="1" stop-color="#1c6757"/>
        </linearGradient>
        <linearGradient id="dvw-mitts-fur" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#f7f0e5"/><stop offset="1" stop-color="#d6e3ec"/>
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="67" rx="35" ry="8.5" fill="#a8cfe8" opacity=".55"/>
      <ellipse cx="40" cy="66" rx="33" ry="7" fill="#f8fcff"/>

      <path d="M36 63 Q40 74 44 63" fill="none" stroke="#f3e7d4" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M36.5 64 Q40 73 43.5 64" fill="none" stroke="#d7c3a8" stroke-width=".9" stroke-linecap="round" stroke-dasharray="2 2.6"/>

      <!-- left red mitten -->
      <path d="M15 34 Q8 32 4.5 39 Q1.5 46 6.5 51 Q11 55 16 50 Z" fill="url(#dvw-mitts-red)" stroke="#7b2521" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M12 58 L12 35 Q12 14 24 14 Q36 14 36 35 L36 58 Z" fill="url(#dvw-mitts-red)" stroke="#7b2521" stroke-width="1.2" stroke-linejoin="round"/>
      <g fill="none" stroke-linecap="round">
        <path d="M17 22 Q16 38 17 56 M21 17 Q20 36 21 56 M27 17 Q28 36 27 56 M31 22 Q32 38 31 56" stroke="#f29286" stroke-width=".8" opacity=".4"/>
        <path d="M33.2 22 Q34.2 38 33.2 56" stroke="#76211e" stroke-width="1" opacity=".35"/>
        <path d="M13 25 Q24 30 35 25 M13 45 Q24 50 35 45" stroke="#f8ead6" stroke-width="1.5" opacity=".9"/>
        <path d="M24 29.8 V40.2 M18.6 32.4 L29.4 37.6 M29.4 32.4 L18.6 37.6" stroke="#fff7e8" stroke-width="1.4"/>
      </g>
      <g fill="#fff7e8">
        <circle cx="24" cy="29.8" r="1"/><circle cx="24" cy="40.2" r="1"/><circle cx="18.6" cy="32.4" r="1"/><circle cx="29.4" cy="37.6" r="1"/><circle cx="29.4" cy="32.4" r="1"/><circle cx="18.6" cy="37.6" r="1"/>
      </g>
      <circle cx="24" cy="35" r="1.5" fill="#f4c14f" stroke="#996716" stroke-width=".4"/>
      <path d="M8 38.5 Q11 36.5 14 37.5" fill="none" stroke="#f29286" stroke-width="1" stroke-linecap="round" opacity=".5"/>
      <rect x="10" y="51" width="28" height="16" rx="6" fill="url(#dvw-mitts-fur)" stroke="#c8d8e3" stroke-width="1"/>
      <g fill="#fefcf8" stroke="#d5e2eb" stroke-width=".6">
        <circle cx="14" cy="53" r="2.3"/><circle cx="20" cy="51.4" r="2.2"/><circle cx="27" cy="51.4" r="2.2"/><circle cx="33.5" cy="53" r="2.3"/>
        <circle cx="13" cy="64.2" r="2.2"/><circle cx="20" cy="66" r="2.3"/><circle cx="27" cy="66" r="2.3"/><circle cx="34" cy="64.2" r="2.2"/>
      </g>
      <g fill="none" stroke="#d7ccbc" stroke-width=".8" opacity=".8" stroke-linecap="round">
        <path d="M17 56 V63 M22 55.5 V64.5 M27 55.5 V64.5 M32 56 V63"/>
      </g>
      <path d="M21 14.5 Q24 12.2 27.5 14.2 Q25.5 16.5 22.6 16.4 Z" fill="#fbfeff" opacity=".9"/>

      <!-- right teal mitten -->
      <path d="M65 34 Q72 32 75.5 39 Q78.5 46 73.5 51 Q69 55 64 50 Z" fill="url(#dvw-mitts-teal)" stroke="#165548" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M44 58 L44 35 Q44 14 56 14 Q68 14 68 35 L68 58 Z" fill="url(#dvw-mitts-teal)" stroke="#165548" stroke-width="1.2" stroke-linejoin="round"/>
      <g fill="none" stroke-linecap="round">
        <path d="M49 22 Q48 38 49 56 M53 17 Q52 36 53 56 M59 17 Q60 36 59 56 M63 22 Q64 38 63 56" stroke="#8edccd" stroke-width=".8" opacity=".4"/>
        <path d="M65.2 22 Q66.2 38 65.2 56" stroke="#124d41" stroke-width="1" opacity=".38"/>
        <path d="M45 25 Q56 30 67 25 M45 45 Q56 50 67 45" stroke="#f8ead6" stroke-width="1.5" opacity=".9"/>
        <path d="M56 29.8 V40.2 M50.6 32.4 L61.4 37.6 M61.4 32.4 L50.6 37.6" stroke="#fff7e8" stroke-width="1.4"/>
      </g>
      <g fill="#fff7e8">
        <circle cx="56" cy="29.8" r="1"/><circle cx="56" cy="40.2" r="1"/><circle cx="50.6" cy="32.4" r="1"/><circle cx="61.4" cy="37.6" r="1"/><circle cx="61.4" cy="32.4" r="1"/><circle cx="50.6" cy="37.6" r="1"/>
      </g>
      <circle cx="56" cy="35" r="1.5" fill="#f4c14f" stroke="#8a5a15" stroke-width="0.4"/>
      <path d="M71 38 Q68.5 36.5 66 37.5" fill="none" stroke="#8edccd" stroke-width="1" stroke-linecap="round" opacity=".5"/>
      <rect x="42" y="51" width="28" height="16" rx="6" fill="url(#dvw-mitts-fur)" stroke="#c8d8e3" stroke-width="1"/>
      <g fill="#fefcf8" stroke="#d5e2eb" stroke-width=".6">
        <circle cx="46" cy="53" r="2.3"/><circle cx="52" cy="51.4" r="2.2"/><circle cx="59" cy="51.4" r="2.2"/><circle cx="66" cy="53" r="2.3"/>
        <circle cx="46" cy="64.2" r="2.2"/><circle cx="52.5" cy="66" r="2.3"/><circle cx="59.5" cy="66" r="2.3"/><circle cx="66" cy="64.2" r="2.2"/>
      </g>
      <g fill="none" stroke="#d7ccbc" stroke-width=".8" opacity=".8" stroke-linecap="round">
        <path d="M49 56 V63 M54 55.5 V64.5 M59 55.5 V64.5 M64 56 V63"/>
      </g>
      <path d="M53 14.5 Q56 12.2 59.5 14.2 Q57.5 16.5 54.6 16.4 Z" fill="#fbfeff" opacity=".9"/>

      <path d="M5 66 Q12 62 20 64.5 Q29 69 40 65.5 Q51 62 60 64.5 Q69 61 75 66 Q71 72 57 73 L23 73 Q9 72 5 66Z" fill="#fbfeff" opacity=".92"/>
      <g fill="#ffffff" opacity=".9">
        <circle cx="9" cy="19" r=".9"/><circle cx="70" cy="11" r=".9"/><circle cx="73" cy="28" r=".8"/><circle cx="8" cy="43" r=".8"/>
        <path d="M69 4 l1 2.6 2.6 1 -2.6 1 -1 2.6 -1 -2.6 -2.6 -1 2.6 -1Z"/>
      </g>
    `
  };

  var FALLBACK = `
    <ellipse cx="40" cy="66" rx="30" ry="7" fill="#cfe7f8" opacity=".7"/>
    <g fill="none" stroke="#8fc9ed" stroke-width="2.4" stroke-linecap="round">
      <path d="M40 16 V64 M19.2 28 L60.8 52 M60.8 28 L19.2 52"/>
    </g>
    <g fill="#ffffff">
      <circle cx="40" cy="16" r="3"/><circle cx="40" cy="64" r="3"/><circle cx="19.2" cy="28" r="3"/><circle cx="60.8" cy="52" r="3"/><circle cx="60.8" cy="28" r="3"/><circle cx="19.2" cy="52" r="3"/>
    </g>
  `;

  function getSvg(id) {
    var key = String(id == null ? '' : id).trim().toLowerCase();
    var body = ICONS[key] || FALLBACK;
    var safeKey = key.replace(/[^a-z0-9_-]/g, '');
    return OPEN_TAG + safeKey + '">' + body + '</svg>';
  }

  /* ── STAT BADGES ───────────────────────────────────────── */

  var STAT_META = {
    hp: { label: 'HP' }, health: { label: 'HP' }, maxhp: { label: 'HP' }, maxhealth: { label: 'HP' }, hitpoints: { label: 'HP' },
    range: { label: 'Range' }, attackrange: { label: 'Range' }, atkrange: { label: 'Range' },
    dmg: { label: 'DMG' }, damage: { label: 'DMG' }, attack: { label: 'DMG' }, atk: { label: 'DMG' }, attackdamage: { label: 'DMG' }, power: { label: 'DMG' },
    gather: { label: 'Gather', percent: true }, gatherspeed: { label: 'Gather', percent: true }, gatherbonus: { label: 'Gather', percent: true }, gatherrate: { label: 'Gather', percent: true }, harvest: { label: 'Gather', percent: true }, harvesting: { label: 'Gather', percent: true },
    warmth: { label: 'Warmth' }, heat: { label: 'Warmth' }, warm: { label: 'Warmth' },
    armor: { label: 'Armor' }, defence: { label: 'Armor' }, defense: { label: 'Armor' },
    speed: { label: 'Speed', percent: true }, movespeed: { label: 'Speed', percent: true }, attackspeed: { label: 'Speed', percent: true },
    firerate: { label: 'Fire Rate', percent: true },
    crit: { label: 'Crit', percent: true }, critchance: { label: 'Crit', percent: true }, critdmg: { label: 'Crit DMG', percent: true }, critdamage: { label: 'Crit DMG', percent: true },
    cooldown: { label: 'Cooldown', percent: true }, cd: { label: 'Cooldown', percent: true },
    capacity: { label: 'Capacity' }, storage: { label: 'Storage' },
    pop: { label: 'Pop' }, population: { label: 'Pop' },
    vision: { label: 'Vision' },
    heal: { label: 'Heal' }, healing: { label: 'Heal' }, regen: { label: 'Regen' }, regeneration: { label: 'Regen' },
    duration: { label: 'Duration' }, fuel: { label: 'Fuel' }, food: { label: 'Food' },
    yield: { label: 'Yield', percent: true }, xp: { label: 'XP', percent: true },
    luck: { label: 'Luck', percent: true }, dodge: { label: 'Dodge', percent: true },
    resist: { label: 'Resist', percent: true }, frostresist: { label: 'Frost Resist', percent: true }, coldresist: { label: 'Cold Resist', percent: true }, insulation: { label: 'Insulation', percent: true }
  };

  var KNOWN_TOP = Object.keys(STAT_META);

  var SKIP_META = {
    id: 1, key: 1, stat: 1, stats: 1, name: 1, label: 1, title: 1, text: 1, icon: 1, svg: 1, type: 1, tab: 1, category: 1, group: 1, kind: 1,
    rarity: 1, desc: 1, description: 1, tooltip: 1, cost: 1, price: 1, unlock: 1, unlocked: 1, requires: 1, requirement: 1, tier: 1, order: 1,
    sort: 1, color: 1, colors: 1, count: 1, qty: 1, quantity: 1, percent: 1, ispercent: 1, unit: 1, value: 1, amount: 1, effect: 1, effects: 1,
    bonus: 1, bonuses: 1, modifier: 1, modifiers: 1, badges: 1, statbadges: 1, mods: 1, boosts: 1, attributes: 1
  };

  var ITEM_TAB = {
    fence: 'buildings', stone_wall: 'buildings', gate: 'buildings', watchtower: 'buildings', brazier: 'buildings', cooking_spit: 'buildings', cabin: 'buildings',
    stone_axe: 'upgrades', iron_axe: 'upgrades', battle_axe: 'upgrades', fur_coat: 'upgrades', boots: 'upgrades',
    snowman: 'decorations', pine_banner: 'decorations', golden_statue: 'decorations',
    campfire: 'decorations', mitts: 'decorations'
  };

  var DEFAULT_BADGES = {
    fence: ['HP 120'],
    stone_wall: ['HP 450'],
    gate: ['HP 320'],
    watchtower: ['HP 200', 'Range 260', 'DMG 22'],
    brazier: ['Warmth 80'],
    cooking_spit: ['Warmth 60'],
    cabin: ['HP 400', 'Warmth 200'],
    stone_axe: ['+8 DMG', '+20% Gather'],
    iron_axe: ['+18 DMG', '+45% Gather'],
    battle_axe: ['+35 DMG', '+70% Gather'],
    fur_coat: ['Warmth 120'],
    boots: ['Warmth 60', '+10% Speed'],
    snowman: ['Warmth 35'],
    pine_banner: ['Warmth 40'],
    golden_statue: ['Warmth 200'],
    campfire: ['Warmth 200'],
    mitts: ['Warmth 50']
  };

  function normKey(k) {
    return String(k == null ? '' : k).toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function humanize(k) {
    return String(k == null ? '' : k)
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }

  function modeFor(tabString) {
    var s = String(tabString || '').toLowerCase();
    if (s.indexOf('upgrad') !== -1) return 'upgrade';
    if (s.indexOf('decor') !== -1) return 'decor';
    if (s.indexOf('build') !== -1) return 'building';
    return 'other';
  }

  function formatNumber(n) {
    var v = Math.round(n * 10) / 10;
    return String(v);
  }

  function makeBadge(rawKey, rawValue, mode, explicitLabel, explicitPercent) {
    var label = explicitLabel == null ? null : String(explicitLabel).trim();
    var value = rawValue;
    var pctFlag = explicitPercent === true || explicitPercent === 1 || explicitPercent === 'percent' || explicitPercent === '%';
    var extraLabel = null;

    if (value && typeof value === 'object' && !Array.isArray(value)) {
      extraLabel = value.label || value.name || value.title || value.display || null;
      if (value.percent === true || value.isPercent === true || value.unit === '%') pctFlag = true;
      if ('value' in value) value = value.value;
      else if ('amount' in value) value = value.amount;
      else if ('total' in value) value = value.total;
      else if ('bonus' in value) value = value.bonus;
      else if ('base' in value) value = value.base;
      else return null;
    }
    if (label == null && extraLabel != null) label = String(extraLabel).trim();
    if (value == null || typeof value === 'boolean' || typeof value === 'function' || typeof value === 'object') return null;

    var rawStr = String(value).trim();
    if (!rawStr) return null;
    var hasPctSign = rawStr.indexOf('%') !== -1;
    var match = rawStr.match(/-?\d+(?:\.\d+)?/);
    if (!match) return null;
    var n = parseFloat(match[0]);
    if (!isFinite(n)) return null;

    var keyNorm = normKey(rawKey);
    var labelNorm = normKey(label);
    var meta = STAT_META[keyNorm] || (labelNorm && STAT_META[labelNorm]) || null;
    var finalLabel = label || (meta && meta.label) || humanize(rawKey || label || '');
    if (!finalLabel) return null;

    var isPercent = pctFlag || hasPctSign || (meta && meta.percent === true) ||
      /(percent|pct|chance|rate|speed|bonus|mult)$/.test(keyNorm);

    if (isPercent && !hasPctSign && n !== 0 && Math.abs(n) <= 1) n = n * 100;

    var sign = mode === 'upgrade' && n > 0 ? '+' : '';
    var numText = sign + formatNumber(n);
    var text;
    if (isPercent) text = numText + '% ' + finalLabel;
    else if (mode === 'upgrade') text = numText + ' ' + finalLabel;
    else text = finalLabel + ' ' + numText;

    return { key: keyNorm || labelNorm || finalLabel.toLowerCase(), text: text };
  }

  function getStatBadges(item, tab) {
    var itemObj = (item && typeof item === 'object') ? item : {};
    var id = '';
    if (typeof item === 'string') id = normKey(item);
    else if (itemObj.id != null) id = normKey(itemObj.id);
    else if (itemObj.key != null) id = normKey(itemObj.key);
    else if (itemObj.itemId != null) id = normKey(itemObj.itemId);

    var tabSource = tab != null && tab !== '' ? tab : (itemObj.tab || itemObj.category || itemObj.group || itemObj.type || '');
    var mode = modeFor(tabSource);
    if (mode === 'other') mode = modeFor(ITEM_TAB[id] || '');

    var out = [];
    var seenKey = {};
    var seenText = {};

    function addText(text) {
      if (text == null) return;
      var s = String(text).trim();
      if (!s || seenText[s]) return;
      seenText[s] = 1;
      out.push(s);
    }

    function addResult(res) {
      if (!res) return;
      if (typeof res === 'string') { addText(res); return; }
      if (res.key && seenKey[res.key]) return;
      if (seenText[res.text]) return;
      if (res.key) seenKey[res.key] = 1;
      seenText[res.text] = 1;
      out.push(res.text);
    }

    function fromString(s) {
      if (!s) return;
      String(s).split(/[,;|·\n]+/).forEach(function (part) {
        var t = part.trim();
        if (t) addText(t);
      });
    }

    function addObjectEntry(entry) {
      if (!entry || typeof entry !== 'object') return;
      if (entry.text != null && entry.label == null && entry.value == null && entry.amount == null) { addText(entry.text); return; }
      var key = entry.key != null ? entry.key : (entry.stat != null ? entry.stat : (entry.id != null ? entry.id : (entry.code != null ? entry.code : (entry.label != null ? entry.label : (entry.name != null ? entry.name : entry.title)))));
      var val;
      if (entry.value !== undefined) val = entry.value;
      else if (entry.amount !== undefined) val = entry.amount;
      else if (entry.bonus !== undefined) val = entry.bonus;
      else if (entry.total !== undefined) val = entry.total;
      if (key == null || val === undefined) return;
      var lbl = entry.label != null ? entry.label : (entry.name != null ? entry.name : (entry.title != null ? entry.title : null));
      addResult(makeBadge(key, val, mode, lbl, entry.percent === true || entry.isPercent === true || entry.unit === '%'));
    }

    function addCollection(coll, forceAll) {
      if (coll == null) return;
      if (typeof coll === 'string') { fromString(coll); return; }
      if (Array.isArray(coll)) {
        coll.forEach(function (entry) {
          if (entry == null) return;
          if (typeof entry === 'string') { fromString(entry); return; }
          if (typeof entry === 'number') return;
          if (Array.isArray(entry)) {
            if (entry.length >= 2) addResult(makeBadge(entry[0], entry[1], mode, entry.length >= 3 ? entry[2] : null, false));
            return;
          }
          if (typeof entry === 'object') addObjectEntry(entry);
        });
        return;
      }
      if (typeof coll === 'object') {
        Object.keys(coll).forEach(function (k) {
          var nk = normKey(k);
          if (forceAll && SKIP_META[nk]) return;
          addResult(makeBadge(k, coll[k], mode, null, false));
        });
      }
    }

    function addTopLevel(obj) {
      if (!obj || typeof obj !== 'object') return;
      KNOWN_TOP.forEach(function (k) {
        if (obj[k] !== undefined) addResult(makeBadge(k, obj[k], mode, null, false));
      });
    }

    function collect(obj) {
      if (!obj || typeof obj !== 'object') return;
      addCollection(obj.badges, false);
      addCollection(obj.statBadges, false);
      addCollection(obj.stats, true);
      addCollection(obj.stat, true);
      addCollection(obj.effects, true);
      addCollection(obj.effect, true);
      addCollection(obj.bonuses, true);
      addCollection(obj.bonus, true);
      addCollection(obj.modifiers, true);
      addCollection(obj.modifier, true);
      addCollection(obj.boosts, true);
      addCollection(obj.boost, true);
      addCollection(obj.attributes, true);
      addCollection(obj.mods, true);
      addTopLevel(obj);
    }

    collect(itemObj);
    if (itemObj.def && typeof itemObj.def === 'object') collect(itemObj.def);
    if (itemObj.data && typeof itemObj.data === 'object') collect(itemObj.data);

    if (out.length === 0) {
      var defaults = DEFAULT_BADGES[id] || DEFAULT_BADGES[itemObj.id] || null;
      if (defaults) return defaults.slice();
    }
    return out;
  }

  window.DVW.Icons = {
    getSvg: getSvg,
    getStatBadges: getStatBadges
  };
})();
