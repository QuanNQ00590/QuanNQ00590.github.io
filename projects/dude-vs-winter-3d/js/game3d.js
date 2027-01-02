/* Winter Survival 3D — Frostwilds. Complete playable storybook survival game. Classic IIFE, expects global THREE. */
(function () {
  'use strict';
  var THREE = window.THREE, doc = document; if (!THREE) { console.error('game3d.js needs global THREE (r128)'); return; } var $ = function (id) { return doc.getElementById(id); }; var TAU = Math.PI * 2, rand = function (a, b) { return a + Math.random() * (b - a); }; var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; }, lerp = function (a, b, t) { return a + (b - a) * t; }; var dist2 = function (ax, az, bx, bz) { var dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; }, deg = function (d) { return d * Math.PI / 180; }; function rng(seed) { return function () { seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var sr = rng(20260127), _mats = {}, OLD_THREE = (parseInt(THREE.REVISION, 10) || 128) < 152;
  function lin(m) { if (OLD_THREE && m) { if (m.color) m.color.convertSRGBToLinear(); if (m.emissive) m.emissive.convertSRGBToLinear(); } return m; } // r128 has no automatic sRGB color management; linearize so it matches newer Three.js
  function mat(c, o) { var k = c + JSON.stringify(o || {}); if (!_mats[k]) _mats[k] = lin(new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.86, metalness: 0.02 }, o || {}))); return _mats[k]; } function basic(c, o) { return lin(new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {}))); } function linColor(c) { return OLD_THREE ? c.convertSRGBToLinear() : c; } function mk(geo, m) { var x = new THREE.Mesh(geo, m instanceof THREE.Material ? m : mat(m)); x.castShadow = true; x.receiveShadow = true; return x; } function box(w, h, d, m) { return mk(new THREE.BoxGeometry(w, h, d), m); } function cyl(rt, rb, h, m, s) { return mk(new THREE.CylinderGeometry(rt, rb, h, s || 8), m); }
  function sph(r, m, ws, hs) { return mk(new THREE.SphereGeometry(r, ws || 10, hs || 8), m); } function cone(r, h, m, s) { return mk(new THREE.ConeGeometry(r, h, s || 8), m); } function at(o, x, y, z) { o.position.set(x, y, z); return o; }

  /* ---------------------------------------------------------------- Renderer, scene, lights, camera */
  var canvas = $('gameCanvas') || doc.querySelector('canvas'); if (!canvas) { canvas = doc.createElement('canvas'); canvas.id = 'gameCanvas'; doc.body.appendChild(canvas); } var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); var PR_CAP = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ? 1.5 : 2; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, PR_CAP)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; var BASE_EXPOSURE = 1.0; if (THREE.SRGBColorSpace && 'outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace; else if (renderer.outputEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
  if ('useLegacyLights' in renderer) renderer.useLegacyLights = false; // physically-based light units (three r155+); intensities below are tuned for this mode
  var scene = new THREE.Scene(); scene.background = new THREE.Color(0x8fb8dd); scene.fog = new THREE.Fog(0x8fb8dd, 58, 330); var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 1200); var hemi = new THREE.HemisphereLight(0xd6e7ff, 0x5a6982, 0.62); scene.add(hemi); var sun = new THREE.DirectionalLight(0xfff0d8, 1.35); sun.castShadow = true; sun.shadow.mapSize.set(window.innerWidth < 800 ? 1024 : 2048, window.innerWidth < 800 ? 1024 : 2048); sun.shadow.camera.left = -44; sun.shadow.camera.right = 44; sun.shadow.camera.top = 44; sun.shadow.camera.bottom = -44; sun.shadow.camera.near = 1; sun.shadow.camera.far = 190; sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; scene.add(sun); scene.add(sun.target);
  // Clash-of-Clans style rim: a subtle cool rim light from behind-left plus a faint warm bounce so chunky silhouettes pop.
  var rim = new THREE.DirectionalLight(0xbfd8ff, 0.42); rim.castShadow = false; rim.position.set(-14, 11, 18); scene.add(rim); scene.add(rim.target);
  var rimWarm = new THREE.DirectionalLight(0xffbf88, 0.2); rimWarm.castShadow = false; rimWarm.position.set(13, 5, -12); scene.add(rimWarm); scene.add(rimWarm.target);
  function glowTex(rgb) { var c = doc.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(' + rgb + ',0.95)'); gr.addColorStop(0.35, 'rgba(' + rgb + ',0.5)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); } var fireGlowTex = glowTex('255,140,50'); function glowSprite(tex, size, op) { var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op == null ? 0.8 : op })); s.scale.set(size, size, 1); return s; }
  // Soft dark contact-shadow discs that ground characters, creatures and buildings against the snow.
  var contactTex = (function () { var c = doc.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 1, 32, 32, 32); gr.addColorStop(0, 'rgba(8,15,28,0.66)'); gr.addColorStop(0.5, 'rgba(8,15,28,0.4)'); gr.addColorStop(0.82, 'rgba(8,15,28,0.12)'); gr.addColorStop(1, 'rgba(8,15,28,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  var contactGeo = new THREE.PlaneGeometry(1, 1); contactGeo.rotateX(-Math.PI / 2);
  var contactMat = lin(new THREE.MeshBasicMaterial({ map: contactTex, color: 0x0a1424, transparent: true, opacity: 0.9, depthWrite: false }));
  function contactShadow(radius, y) { var m = new THREE.Mesh(contactGeo, contactMat); m.scale.set(radius * 2, 1, radius * 2); m.position.y = y == null ? 0.085 : y; m.renderOrder = 1; m.castShadow = false; m.receiveShadow = false; return m; }

  /* ---------------------------------------------------------------- World: terrain, zones, pond, clearing, campfire */
  var WORLD_R = 760, ZONE_PINES = 148, ZONE_RUINS = 304, ZONE_BONEFIELDS = 470, ZONE_GLACIER = 620, POND = { x: 12.5, z: 9.5, r: 6.2 }; // 1,520 m across: five wild rings from camp to the Aurora Glacier
  var ZONES = [
    { id: 1, name: 'Camp Clearing', cold: 1, maxR: ZONE_PINES },
    { id: 2, name: 'Frozen Pines', cold: 1.55, maxR: ZONE_RUINS },
    { id: 3, name: 'Frostpeak Ruins', cold: 2.2, maxR: ZONE_BONEFIELDS },
    { id: 4, name: 'Bonefields', cold: 2.6, maxR: ZONE_GLACIER },
    { id: 5, name: 'Aurora Glacier', cold: 3.0, maxR: WORLD_R }
  ];
  var ZONE_ICONS = { 1: 'zone_camp', 2: 'zone_pines', 3: 'zone_ruins', 4: 'zone_bones', 5: 'zone_aurora' };
  function zoneAt(x, z) { var r = Math.sqrt(x * x + z * z); return r < ZONE_PINES ? ZONES[0] : r < ZONE_RUINS ? ZONES[1] : r < ZONE_BONEFIELDS ? ZONES[2] : r < ZONE_GLACIER ? ZONES[3] : ZONES[4]; }
  function updateZoneBadge() {
    var z = zoneAt(player.x, player.z), el = $('zone-badge'); if (!el) return;
    setText('zone-text', T(z.name) + ' · ' + z.cold + 'x');
    var zi = $('zone-icon'); if (zi) { var zsrc = 'assets/ui/' + (ZONE_ICONS[z.id] || 'zone_camp') + '.svg'; if (zi.getAttribute('src') !== zsrc) zi.setAttribute('src', zsrc); }
    var cls = 'zone-badge zone-' + z.id; if (el.className !== cls) el.className = cls;
    el.title = lang === 'vi' ? ('Vùng ' + z.id + ' — ' + T(z.name) + ' (lạnh ' + z.cold + 'x)') : ('Zone ' + z.id + ' — ' + z.name + ' (cold ' + z.cold + 'x)');
  }
  /* ---------------- Huge Frostwilds: shared analytic terrain height field (visuals, actors, props & colliders all use it) ---------------- */
  var BRAN_SPOT = { x: -205, z: 80 }, LYRA_SPOT = { x: 167, z: -205 }, SHRINE_SPOT = { x: 323, z: -142 };
  var FESTIVALS = [{ x: 111, z: 97 }, { x: -260, z: -115 }, { x: -170, z: 300 }]; // 3 holiday groves across the Frostwilds
  /* ---- World expansion landmarks: hot springs, abandoned expedition camps, Direwolf Den, Bone Graveyard & Aurora Spire ---- */
  var SPRING_SPOTS = [{ x: -250, z: -300, name: 'Steam Hollow' }, { x: 360, z: 200, name: 'Ember Spring' }, { x: -330, z: 430, name: 'Bonefields Oasis' }, { x: -80, z: 540, name: 'Mammoth Baths' }, { x: 320, z: 560, name: 'Aurora Hot Spring' }];
  var CAMP_SPOTS = [
    { x: -190, z: -340, name: 'Abandoned Expedition', loot: { bone: 4, cooked: 2, wood: 8 } },
    { x: 60, z: 500, name: 'Sunken Camp', loot: { bone: 5, iron: 3, bait: 2 } },
    { x: 360, z: -360, name: 'Frozen Outpost', loot: { crystal: 3, fur: 2, cooked: 2 } },
    { x: -560, z: -260, name: "Trapper's Rest", loot: { bone: 6, antler: 2, iron: 2 } },
    { x: 620, z: 240, name: 'Glacier Camp', loot: { crystal: 4, fang: 1, cooked: 3 } }
  ];
  var BONE_GRAVE = { x: -520, z: 290, name: 'Bone Graveyard' }, AURORA_SPIRE = { x: 540, z: -420, name: 'Aurora Spire' }, WOLF_DEN = { x: 300, z: 300, name: 'Direwolf Den' };
  var POIS = [];
  (function initPois() {
    POIS.push({ id: 'shrine', type: 'shrine', name: 'Ancient Sun Shrine', x: SHRINE_SPOT.x, z: SHRINE_SPOT.z, clearR: 13.5, discR: 24, color: '#ffd84a', icon: 'ui_crown', reward: { bone: 2, crystal: 1 }, major: true });
    FESTIVALS.forEach(function (f, i) { POIS.push({ id: 'grove' + (i + 1), type: 'grove', name: ['Yuletide Grove', 'Lantern Grove', 'Midwinter Grove'][i], x: f.x, z: f.z, clearR: 14.5, discR: 24, color: '#ffc46a', icon: 'build_cabin', reward: { cooked: 1, fur: 1, bait: 2 } }); });
    SPRING_SPOTS.forEach(function (p, i) { POIS.push({ id: 'spring' + (i + 1), type: 'spring', name: p.name, x: p.x, z: p.z, clearR: 13, discR: 17, color: '#8ef2ff', icon: 'wx_aurora', reward: { cooked: 1, crystal: 1 }, major: i === 4 }); });
    CAMP_SPOTS.forEach(function (p, i) { POIS.push({ id: 'camp' + (i + 1), type: 'camp', name: p.name, x: p.x, z: p.z, clearR: 18, discR: 21, color: '#ffe055', icon: 'build_cabin', reward: { wood: 4, bone: 2 }, loot: p.loot }); });
    POIS.push({ id: 'den', type: 'den', name: 'Direwolf Den', x: WOLF_DEN.x, z: WOLF_DEN.z, clearR: 17, discR: 22, color: '#ff6a5a', icon: 'build_wolf_cloak', reward: { fang: 1, fur: 2, bone: 3 }, guards: ['direwolf', 'direwolf', 'direwolf'] });
    POIS.push({ id: 'bonegrave', type: 'bonegrave', name: 'Bone Graveyard', x: BONE_GRAVE.x, z: BONE_GRAVE.z, clearR: 30, discR: 30, color: '#f0e6cf', icon: 'res_bone', reward: { bone: 6, fang: 1, antler: 2 }, guards: ['cavebear', 'cavebear', 'direwolf', 'direwolf'], major: true });
    POIS.push({ id: 'spire', type: 'spire', name: 'Aurora Spire', x: AURORA_SPIRE.x, z: AURORA_SPIRE.z, clearR: 24, discR: 30, color: '#b58cff', icon: 'zone_aurora', reward: { crystal: 3, antler: 1 }, guards: ['golem', 'golem'], major: true });
  })();
  function poiById(id) { for (var i = 0; i < POIS.length; i++) if (POIS[i].id === id) return POIS[i]; return null; }
  // Hand-placed camp dressing footprints (nearPOI keeps trees, rocks, hills & snow decor out of them).
  var CAMP_DECOR = [
    { x: 0, z: 0, r: 9.5 }, // campfire & spawn clearing
    { x: 21.5, z: 16.8, r: 3.4 }, { x: 17.6, z: 18.6, r: 2.0 }, { x: -10.2, z: 8.4, r: 2.8 },
    { x: 19.6, z: 14.2, r: 1.6 }, { x: 23.8, z: 18.4, r: 2.2 }, { x: 19.2, z: 18.4, r: 1.2 }
  ];
  var FLATS = [
    { x: POND.x, z: POND.z, r0: 8.6, r1: 15 },
    { x: BRAN_SPOT.x, z: BRAN_SPOT.z, r0: 6, r1: 16 }, { x: LYRA_SPOT.x, z: LYRA_SPOT.z, r0: 6, r1: 16 },
    { x: SHRINE_SPOT.x, z: SHRINE_SPOT.z, r0: 12, r1: 26 }
  ];
  FESTIVALS.forEach(function (f, i) { FLATS.push({ x: f.x, z: f.z, r0: 15 + (i % 2), r1: 27 + (i % 2) }); });
  SPRING_SPOTS.forEach(function (p) { FLATS.push({ x: p.x, z: p.z, r0: 6.5, r1: 12 }); });
  CAMP_SPOTS.forEach(function (p) { FLATS.push({ x: p.x, z: p.z, r0: 9, r1: 17 }); });
  FLATS.push({ x: BONE_GRAVE.x, z: BONE_GRAVE.z, r0: 17, r1: 30 }, { x: AURORA_SPIRE.x, z: AURORA_SPIRE.z, r0: 11, r1: 24 }, { x: WOLF_DEN.x, z: WOLF_DEN.z, r0: 8, r1: 17 });
  function smooth01(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function terrainH(x, z) {
    var r = Math.sqrt(x * x + z * z);
    var h = Math.sin(x * 0.024 + 1.7 * Math.sin(z * 0.019)) * Math.cos(z * 0.028 + 0.6 * Math.sin(x * 0.015)) * 2.9;
    h += Math.sin(x * 0.061 - 0.5) * Math.cos(z * 0.053 + 1.2) * 0.85 + Math.sin(x * 0.013 + z * 0.017 + 1.1) * 1.35;
    var z3 = smooth01((r - (ZONE_RUINS - 30)) / 48);
    h += z3 * (1.8 + Math.sin(x * 0.052 + z * 0.031) * 1.7 + Math.sin(z * 0.094 - x * 0.043 + 0.7) * 0.95);
    var z4 = smooth01((r - (ZONE_BONEFIELDS - 26)) / 54);
    if (z4 > 0) h += z4 * (2.3 + Math.sin(x * 0.041 + z * 0.027 + 0.4) * 2.0 + Math.sin(z * 0.073 - x * 0.031 + 1.3) * 1.15);
    var z5 = smooth01((r - (ZONE_GLACIER - 22)) / 56);
    if (z5 > 0) h += z5 * (2.7 + Math.sin(x * 0.037 - z * 0.029 + 2.2) * 2.1 + Math.sin(x * 0.066 + z * 0.058) * 1.25);
    h *= smooth01((r - 8) / 15);
    for (var i = 0; i < FLATS.length; i++) { var f = FLATS[i], dx = x - f.x, dz = z - f.z, d = Math.sqrt(dx * dx + dz * dz); if (d < f.r1) h *= smooth01((d - f.r0) / (f.r1 - f.r0)); }
    var rimK = (r - (WORLD_R + 4)) / 76; if (rimK > 0) { rimK = rimK > 1 ? 1 : rimK; h += Math.pow(rimK, 1.85) * 48 * (0.8 + 0.2 * Math.sin(Math.atan2(z, x) * 6 + r * 0.045)); }
    return h;
  }
  function terrainRing(r, color, opacity) {
    var segs = 360, pos = new Float32Array(segs * 4 * 3), idx = [], w = 0.2;
    for (var i = 0; i < segs; i++) {
      var a0 = i / segs * TAU, a1 = (i + 1) / segs * TAU, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      var p = [[c0 * (r - w), s0 * (r - w)], [c0 * (r + w), s0 * (r + w)], [c1 * (r - w), s1 * (r - w)], [c1 * (r + w), s1 * (r + w)]];
      for (var k = 0; k < 4; k++) { var o = (i * 4 + k) * 3; pos[o] = p[k][0]; pos[o + 1] = terrainH(p[k][0], p[k][1]) + 0.18; pos[o + 2] = p[k][1]; }
      var b = i * 4; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
    var mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    scene.add(mesh); return mesh;
  }
  var snowM = mat(0xeef5ff, { roughness: 0.92 }), trunkM = mat(0x52341d);
  var gGeo = new THREE.PlaneGeometry(1920, 1920, 320, 320); gGeo.rotateX(-Math.PI / 2); var gPos = gGeo.attributes.position, gCol = [], cSnow = linColor(new THREE.Color(0xc4d9f0)), cHi = linColor(new THREE.Color(0xedf4fe)), cLow = linColor(new THREE.Color(0x8db1dd)), cZone2 = linColor(new THREE.Color(0x8cb2e6)), cZone3 = linColor(new THREE.Color(0xaeaff0)), cZone4 = linColor(new THREE.Color(0x9fe0d4)), cZone5 = linColor(new THREE.Color(0xc6bcff)), cPeak = linColor(new THREE.Color(0xffffff)), tmpC = new THREE.Color();
  for (var gi = 0; gi < gPos.count; gi++) {
    var gx = gPos.getX(gi), gz = gPos.getZ(gi), gr = Math.sqrt(gx * gx + gz * gz), gh = terrainH(gx, gz);
    gPos.setY(gi, gh);
    var gn = Math.sin(gx * 0.05 + Math.cos(gz * 0.04) * 2.1) * Math.cos(gz * 0.045 + gx * 0.02) + Math.sin(gx * 0.11 - gz * 0.07) * 0.6;
    var gt = clamp(0.5 + gn * 0.3 + (gr > 60 ? 0.12 : 0), 0, 1);
    tmpC.copy(cLow).lerp(cSnow, clamp(gt * 1.5, 0, 1)).lerp(cHi, clamp((gt - 0.55) * 1.6, 0, 1));
    var z2k = clamp((gr - (ZONE_PINES - 12)) / 24, 0, 1) * (1 - clamp((gr - (ZONE_RUINS - 12)) / 24, 0, 1)), z3k = clamp((gr - (ZONE_RUINS - 12)) / 24, 0, 1);
    if (z2k > 0) tmpC.lerp(cZone2, z2k * 0.45);
    if (z3k > 0) tmpC.lerp(cZone3, z3k * 0.55);
    var z4k = clamp((gr - (ZONE_BONEFIELDS - 14)) / 28, 0, 1) * (1 - clamp((gr - (ZONE_GLACIER - 14)) / 28, 0, 1)), z5k = clamp((gr - (ZONE_GLACIER - 14)) / 28, 0, 1);
    if (z4k > 0) tmpC.lerp(cZone4, z4k * 0.5);
    if (z5k > 0) tmpC.lerp(cZone5, z5k * 0.55);
    var rimC = clamp((gr - (WORLD_R + 2)) / 30, 0, 1); if (rimC > 0) tmpC.lerp(cPeak, rimC * 0.85);
    gCol.push(tmpC.r, tmpC.g, tmpC.b);
  }
  gGeo.setAttribute('color', new THREE.Float32BufferAttribute(gCol, 3)); gGeo.computeVertexNormals(); var ground = new THREE.Mesh(gGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0 })); ground.receiveShadow = true; scene.add(ground);
  var farSnow = new THREE.Mesh(new THREE.PlaneGeometry(5600, 5600), mat(0xc6dcf5, { roughness: 0.96 })); farSnow.rotation.x = -Math.PI / 2; farSnow.position.y = -0.85; farSnow.receiveShadow = true; scene.add(farSnow);
  terrainRing(ZONE_PINES, 0x8fc8ff, 0.3); // glowing ring borders between each Frostwilds zone
  terrainRing(ZONE_RUINS, 0xb7a2ff, 0.28);
  terrainRing(ZONE_BONEFIELDS, 0xffd08a, 0.26);
  terrainRing(ZONE_GLACIER, 0xb58cff, 0.3);
  for (var di = 0; di < 170; di++) { // gentle organic snow ripples across the Frostwilds (kept low so they never swallow actors)
    var da = sr() * TAU, dr = 16 + sr() * (WORLD_R - 18), dx = Math.cos(da) * dr, dz = Math.sin(da) * dr, dd = Math.sqrt(dx * dx + dz * dz);
    if (dd < 15 || nearPOI(dx, dz, 0)) continue;
    var dh = terrainH(dx, dz); if (dh > 13) continue;
    var drift = sph(1, 0xcbdcec, 12, 7); drift.castShadow = false; var dy = 0.08 + sr() * 0.15; drift.scale.set(1.2 + sr() * 2.2, dy, 0.9 + sr() * 1.5); at(drift, dx, dh - dy * 0.2, dz); drift.rotation.y = sr() * TAU; scene.add(drift);
  }
  var pond = new THREE.Group(); pond.position.set(POND.x, 0, POND.z); scene.add(pond); function slab(geo, m, y, receive) { var x = new THREE.Mesh(geo, m); x.rotation.x = -Math.PI / 2; x.position.y = y; x.receiveShadow = receive !== false; return x; } pond.add(slab(new THREE.CircleGeometry(POND.r, 44), mat(0x64b0d6, { roughness: 0.16, metalness: 0.2, emissive: 0x12455e, emissiveIntensity: 0.55 }), 0.0)); pond.add(slab(new THREE.RingGeometry(POND.r - 0.12, POND.r + 0.6, 44), mat(0xcbdbe9, { roughness: 0.95 }), 0.03)); pond.add(slab(new THREE.CircleGeometry(1.0, 24), mat(0x04121f, { roughness: 0.12, metalness: 0.3, emissive: 0x0a2c40, emissiveIntensity: 0.7 }), 0.04)); pond.add(slab(new THREE.RingGeometry(1.0, 1.24, 24), mat(0xcfe5f2, { roughness: 0.6 }), 0.05));
  var ripple = slab(new THREE.RingGeometry(0.35, 0.48, 22), new THREE.MeshBasicMaterial({ color: 0x7fe3ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }), 0.06, false); pond.add(ripple); for (var ci = 0; ci < 5; ci++) { var crack = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 1.1 + sr()), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32 })); at(crack, Math.cos(ci * 1.7) * 2.9, 0.025, Math.sin(ci * 1.7) * 2.8); crack.rotation.y = ci * 1.13; pond.add(crack); } var snowPile = sph(0.9, snowM, 10, 7); snowPile.scale.set(1.4, 0.35, 1); at(snowPile, -4.6, 0.02, -3.4); pond.add(snowPile);
  var bucket = cyl(0.22, 0.18, 0.38, mat(0x7a5230), 8); at(bucket, 1.65, 0.2, 1.3); pond.add(bucket); // ice-fishing stool & bucket
  var stool = cyl(0.32, 0.32, 0.1, mat(0x6a4324), 8); at(stool, -1.9, 0.42, 1.7); pond.add(stool); pond.add(at(cyl(0.07, 0.07, 0.4, mat(0x5b3d27), 6), -1.9, 0.2, 1.7));
  // Frost Land style organic feathered melted-snow ground decal (warm ochre earth blending smoothly into crisp snow)
  var meltTex = (function () {
    var c = doc.createElement('canvas'); c.width = c.height = 512; var g = c.getContext('2d'), cx = 256, cy = 256;
    g.clearRect(0, 0, 512, 512);
    g.save(); g.beginPath();
    for (var i = 0; i <= 96; i++) {
      var a = i / 96 * TAU;
      var rad = 205 + Math.sin(a * 3 + 0.4) * 16 + Math.cos(a * 5 - 1.1) * 11 + Math.sin(a * 7 + 2.2) * 6;
      var px = cx + Math.cos(a) * rad, py = cy + Math.sin(a) * rad;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.filter = 'blur(18px)';
    var gr = g.createRadialGradient(cx, cy, 18, cx, cy, 232);
    gr.addColorStop(0, 'rgba(222,148,74,0.98)');
    gr.addColorStop(0.55, 'rgba(214,152,88,0.95)');
    gr.addColorStop(0.82, 'rgba(210,164,112,0.72)');
    gr.addColorStop(1, 'rgba(210,175,136,0)');
    g.fillStyle = gr; g.fill();
    g.restore();
    var tx = new THREE.CanvasTexture(c); if (THREE.SRGBColorSpace) tx.colorSpace = THREE.SRGBColorSpace; return tx;
  })();
  var clearing = new THREE.Group(); clearing.position.y = 0.05; scene.add(clearing);
  var clearDisc = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 2.35), new THREE.MeshStandardMaterial({ map: meltTex, transparent: true, roughness: 0.96, metalness: 0, depthWrite: false }));
  clearDisc.rotation.x = -Math.PI / 2; clearDisc.receiveShadow = true; clearing.add(clearDisc);
  var clearRing = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.0, 56), new THREE.MeshBasicMaterial({ color: 0xffb35c, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }));
  clearRing.visible = false;
  clearRing.rotation.x = -Math.PI / 2; clearRing.position.y = 0.012; clearing.add(clearRing);
  var fireGroup = new THREE.Group(); scene.add(fireGroup); var fireBase = new THREE.Group(); fireGroup.add(fireBase); for (var si = 0; si < 10; si++) { var stone = mk(new THREE.DodecahedronGeometry(0.3, 0), mat(si % 2 ? 0x64748b : 0x7a8798, { flatShading: true, roughness: 0.95 })); var sa = si / 10 * TAU; at(stone, Math.cos(sa) * 1.15, 0.16, Math.sin(sa) * 1.15); stone.scale.set(1 + sr() * 0.3, 0.8 + sr() * 0.25, 1 + sr() * 0.3); stone.rotation.set(sr() * 3, sr() * 3, sr() * 3); fireBase.add(stone); }
  fireBase.add(slab(new THREE.CircleGeometry(0.86, 20), mat(0x2b2320, { roughness: 1 }), 0.055)); for (var li = 0; li < 4; li++) { var log = cyl(0.11, 0.13, 1.35, 0x5a3a22, 7); log.rotation.z = Math.PI / 2 - 0.25; log.rotation.y = li / 4 * TAU + 0.4; at(log, Math.cos(li * 1.57 + 0.4) * 0.22, 0.22 + (li % 2) * 0.13, Math.sin(li * 1.57 + 0.4) * 0.22); fireBase.add(log); } var flames = new THREE.Group(); flames.position.y = 0.34; fireGroup.add(flames); var flameMeshes = [];
  [[0.58, 1.6, 0, 0, 0xff531a], [0.4, 1.22, 0.18, 0.08, 0xff9a26], [0.26, 0.86, -0.13, -0.06, 0xffe27a]].forEach(function (f) { var fm = new THREE.Mesh(new THREE.ConeGeometry(f[0], f[1], 7), basic(f[4], { transparent: true, opacity: 0.93, depthWrite: false })); at(fm, f[2], f[1] / 2, f[3]); flames.add(fm); flameMeshes.push(fm); }); var fireGlow = glowSprite(fireGlowTex, 7.5, 0.5); fireGlow.position.y = 0.95; fireGroup.add(fireGlow); var fireLight = new THREE.PointLight(0xff8a3c, 2.6, 22, 1.7); fireLight.position.set(0, 1.6, 0); fireGroup.add(fireLight);

  /* ---------------------------------------------------------------- Trees, snow boulders & poly-art nature kit registries */
  var trees = [], rocks = [], solidProps = [], envMat = null, envReady = false;
  var PINE_KEYS = ['pine_1', 'pine_2', 'pine_3', 'pine_4', 'pine_5', 'pine_6', 'pine_7', 'pine_8'];
  var SNOWTREE_KEYS = ['snowtree_1', 'snowtree_2', 'snowtree_3'];
  var DEADTREE_KEYS = ['deadtree_1', 'deadtree_2'];
  var YULE_KEYS = ['yule_1', 'yule_2', 'yule_3', 'yule_4', 'yule_5', 'yule_6'];
  var ROCK_KEYS = ['rock_1', 'rock_2', 'rock_3', 'rock_4', 'rock_5', 'rock_6', 'rock_7', 'rock_8', 'rock_9', 'rock_10', 'rock_11', 'rock_12', 'rock_s1', 'rock_s2', 'rock_s3', 'rock_s4', 'rock_s5', 'rock_s6'];
  var PEAK_KEYS = ['peak_1', 'peak_2', 'peak_3', 'peak_4', 'peak_5', 'peak_6', 'peak_7', 'peak_8'];
  var CRATER_KEYS = ['crater_1', 'crater_2', 'crater_3', 'crater_4', 'crater_5'];
  var ICICLE_KEYS = ['icicle_1', 'icicle_2', 'icicle_3', 'icicle_4', 'icicle_5', 'icicle_6'];
  var ICE_KEYS = ['ice_1', 'ice_2', 'ice_3'];
  var SLAB_KEYS = ['slab_1', 'slab_2', 'slab_3', 'slab_4'];
  var GIFT_KEYS = ['gift_1', 'gift_2', 'gift_3', 'gift_4', 'gift_5', 'gift_6'];
  // world-space footprint [width, height, depth] of each extracted prop at scale 1 (for collision, bars & placement)
  var ENV_SIZE = {
    rock_1: [16.4, 3.8, 10.8], rock_2: [15.1, 4.8, 13.0], rock_3: [13.9, 4.2, 11.2], rock_4: [12.5, 4.4, 10.2], rock_5: [10.5, 4.3, 9.2], rock_6: [10.4, 2.9, 8.6],
    rock_7: [10.0, 2.0, 5.1], rock_8: [10.0, 3.1, 8.8], rock_9: [10.0, 3.1, 8.8], rock_10: [9.9, 2.8, 5.7], rock_11: [9.8, 3.5, 6.0], rock_12: [9.3, 4.4, 7.0],
    rock_s1: [9.1, 3.0, 8.4], rock_s2: [8.9, 3.2, 9.0], rock_s3: [8.8, 4.0, 7.5], rock_s4: [8.4, 3.3, 7.8], rock_s5: [6.3, 3.0, 6.3], rock_s6: [6.5, 1.2, 6.4],
    crater_1: [17.7, 5.1, 16.8], crater_2: [16.0, 4.8, 15.8], crater_3: [12.7, 4.3, 12.7], crater_4: [14.0, 6.1, 13.1], crater_5: [8.5, 4.0, 9.0],
    pine_1: [4.2, 3.7, 3.6], pine_2: [2.8, 2.9, 2.6], pine_3: [2.7, 3.7, 2.6], pine_4: [2.4, 4.1, 2.3], pine_5: [2.35, 4.2, 2.3], pine_6: [2.33, 4.2, 2.25], pine_7: [2.04, 3.6, 2.0], pine_8: [2.03, 3.6, 2.3],
    snowtree_1: [3.3, 4.0, 3.6], snowtree_2: [2.7, 3.7, 2.6], snowtree_3: [2.6, 3.7, 2.9], deadtree_1: [2.0, 3.6, 2.25], deadtree_2: [1.8, 3.2, 2.4],
    yule_1: [1.7, 2.9, 1.85], yule_2: [2.0, 3.3, 1.66], yule_3: [1.7, 3.2, 1.85], yule_4: [1.7, 2.9, 1.85], yule_5: [1.7, 2.9, 1.86], yule_6: [1.7, 3.4, 1.86],
    igloo: [4.0, 2.6, 4.55], sled: [4.0, 2.5, 4.5], sleigh_1: [2.76, 1.25, 1.0], sleigh_2: [0.91, 1.21, 0.61],
    icicle_1: [2.6, 0.58, 0.59], icicle_2: [2.52, 0.55, 0.69], icicle_3: [2.52, 0.49, 0.64], icicle_4: [2.61, 0.7, 0.73], icicle_5: [2.49, 0.53, 0.6], icicle_6: [2.44, 0.82, 0.7],
    ice_1: [2.27, 1.6, 1.44], ice_2: [1.8, 1.28, 1.22], ice_3: [1.35, 1.2, 1.52], spike_1: [7.23, 6.06, 4.4], spike_2: [6.1, 4.17, 4.79],
    slab_1: [6.8, 2.59, 7.05], slab_2: [7.39, 1.7, 6.98], slab_3: [6.79, 1.6, 6.89], slab_4: [5.5, 1.6, 4.55],
    snowman_1: [2.72, 1.66, 1.23], snowman_2: [0.91, 0.96, 0.61], santa_1: [0.94, 0.93, 0.57], santa_2: [0.8, 0.89, 0.54], candycane: [0.44, 0.47, 0.44]
  };
  // True ground-level radial footprint (scale 1) of snow decor, measured from the GLB vertices, for accurate collision.
  var DECOR_R = { slab_1: 3.85, slab_2: 4.0, slab_3: 3.8, slab_4: 2.85, spike_1: 3.85, spike_2: 3.25, ice_1: 1.18, ice_2: 0.96, ice_3: 0.9, icicle_1: 1.32 };
  function makeTree() {
    var g = new THREE.Group(), tr = cyl(0.22, 0.36, 1.35, trunkM, 7); tr.position.y = 0.67; g.add(tr); var R = [1.62, 1.26, 0.9], H = [1.75, 1.55, 1.35], Y = [2.15, 2.95, 3.72], GC = [0x1c453e, 0x224f46, 0x2a6053]; for (var i = 0; i < 3; i++) { var c = cone(R[i], H[i], GC[i], 9); at(c, 0, Y[i], 0); c.rotation.y = i * 0.4; g.add(c); var s = cone(R[i] * 0.74, H[i] * 0.42, snowM, 9); at(s, 0, Y[i] + H[i] * 0.3, 0); s.rotation.y = i * 0.4 + 0.2; g.add(s); } return g;
  }
  function makeRock(s, variant) {
    var g = new THREE.Group(), geo = new THREE.DodecahedronGeometry(1, 0), m = mat([0x5b6b82, 0x4f5f76, 0x64758c, 0x44546a][variant % 4], { flatShading: true, roughness: 0.92, metalness: 0.04 }); var r1 = mk(geo, m); r1.scale.set(s, s * (0.75 + sr() * 0.45), s * (0.85 + sr() * 0.3)); r1.position.y = s * 0.55; r1.rotation.set(sr() * 0.5, sr() * TAU, sr() * 0.4); g.add(r1); var r2 = mk(geo, m); r2.scale.setScalar(s * 0.45); at(r2, s * 0.8, s * 0.25, s * 0.25); r2.rotation.set(sr() * 3, sr() * 3, sr() * 3); g.add(r2); var cap = sph(1, snowM, 9, 6); cap.scale.set(s * 0.82, s * 0.3, s * 0.78); cap.position.y = r1.position.y + r1.scale.y * 0.62; cap.rotation.y = r1.rotation.y; g.add(cap); return g;
  }
  function nearPOI(x, z, pad) {
    pad = pad || 0;
    if (dist2(x, z, POND.x, POND.z) < Math.pow(POND.r + 2.4 + pad, 2)) return true;
    if (dist2(x, z, BRAN_SPOT.x, BRAN_SPOT.z) < Math.pow(5.5 + pad, 2) || dist2(x, z, LYRA_SPOT.x, LYRA_SPOT.z) < Math.pow(5.5 + pad, 2)) return true;
    if (dist2(x, z, SHRINE_SPOT.x, SHRINE_SPOT.z) < Math.pow(13.5 + pad, 2)) return true;
    for (var i = 0; i < FESTIVALS.length; i++) if (dist2(x, z, FESTIVALS[i].x, FESTIVALS[i].z) < Math.pow(14.5 + pad, 2)) return true;
    for (var j = 0; j < CAMP_DECOR.length; j++) if (dist2(x, z, CAMP_DECOR[j].x, CAMP_DECOR[j].z) < Math.pow(CAMP_DECOR[j].r + pad, 2)) return true;
    for (var pi = 0; pi < POIS.length; pi++) { var po = POIS[pi]; if (po.type === 'shrine' || po.type === 'grove') continue; if (dist2(x, z, po.x, po.z) < Math.pow(po.clearR + pad, 2)) return true; }
    return false;
  }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function pickTreeKey(r) {
    var t = Math.random();
    if (r > ZONE_GLACIER) { if (t < 0.52) return pick(DEADTREE_KEYS); if (t < 0.82) return pick(SNOWTREE_KEYS); return pick(PINE_KEYS); }
    if (r > ZONE_BONEFIELDS) { if (t < 0.42) return pick(DEADTREE_KEYS); if (t < 0.68) return pick(SNOWTREE_KEYS); if (t < 0.94) return pick(PINE_KEYS); return pick(YULE_KEYS); }
    if (t < 0.05 && r > 36) return pick(YULE_KEYS);
    if (t < 0.2) return pick(SNOWTREE_KEYS);
    if (t < 0.32) return pick(DEADTREE_KEYS);
    return pick(PINE_KEYS);
  }
  function treeColRadius(key, baseS) { return (key.indexOf('snowtree') === 0 ? 0.86 : 0.66) * baseS; }
  function addTreeRecord(x, z, key, baseS, yule) {
    var g = makeTree(), y = terrainH(x, z), big = key.indexOf('yule') === 0 || key.indexOf('snowtree') === 0;
    at(g, x, y, z); g.rotation.y = sr() * TAU; g.scale.setScalar(baseS); scene.add(g);
    var t = { group: g, x: x, z: z, y: y, baseS: baseS, key: key, yule: !!yule, colR: treeColRadius(key, baseS), hp: 3, maxHp: 3, alive: true, regrow: 0, shake: 0, grow: 1, barTimer: 0, glb: null, topH: (big ? 4.4 : 4.0) * baseS };
    trees.push(t); return t;
  }
  function addRockRecord(x, z, key, baseS) {
    var g = makeRock(baseS * 2.2, rocks.length), y = terrainH(x, z);
    at(g, x, y, z); g.rotation.y = sr() * TAU; g.scale.setScalar(baseS); scene.add(g);
    var sz = ENV_SIZE[key] || [8, 3, 8], r = { group: g, x: x, z: z, y: y, baseS: baseS, key: key, colR: Math.max(0.8, Math.max(sz[0], sz[2]) * 0.44 * baseS), barH: sz[1] * baseS, hp: 4, maxHp: 4, alive: true, regrow: 0, shake: 0, grow: 1, barTimer: 0, glb: null };
    rocks.push(r); return r;
  }
  (function placeNature() {
    var i, tries, a, r, x, z, ok, j, rr, k, total = 0;
    function canPlaceTree(tx, tz, gap2) {
      if (Math.sqrt(tx * tx + tz * tz) < 10.5) return false;
      if (nearPOI(tx, tz, 0.5)) return false;
      for (j = 0; j < trees.length; j++) if (dist2(tx, tz, trees[j].x, trees[j].z) < gap2) return false;
      return true;
    }
    function plantTree(tx, tz) {
      var r2 = Math.sqrt(tx * tx + tz * tz), key = pickTreeKey(r2), sc = key.indexOf('yule') === 0 ? 1.15 + sr() * 0.5 : key.indexOf('deadtree') === 0 ? 0.9 + sr() * 0.4 : 0.98 + sr() * 0.55;
      addTreeRecord(tx, tz, key, sc, false); total++;
    }
    // hand-placed pine copses framing the starting camp (kept clear of the pond, crystal & igloo)
    [[-25, 14, 6.5, 7], [-15, -24, 5.5, 7], [26, -16, 6.5, 6], [9, 33, 6, 6], [-31, -8, 7, 6]].forEach(function (g) { for (var k2 = 0; k2 < g[3]; k2++) { for (var tr = 0; tr < 14; tr++) { var ga = sr() * TAU, gr = 1 + sr() * g[2], gx = g[0] + Math.cos(ga) * gr, gz = g[1] + Math.sin(ga) * gr; if (canPlaceTree(gx, gz, 20)) { plantTree(gx, gz); break; } } } });
    for (var c = 0; c < 104; c++) { // forest groves: clustered pines with open snowfields between them
      for (tries = 0; tries < 60; tries++) { a = sr() * TAU; r = 24 + Math.sqrt(sr()) * (WORLD_R - 34); x = Math.cos(a) * r; z = Math.sin(a) * r; if (!nearPOI(x, z, 3.5) && Math.sqrt(x * x + z * z) > 24) break; }
      var groveN = 7 + Math.floor(sr() * 7), groveR = 11 + sr() * 9;
      for (k = 0; k < groveN; k++) {
        for (tries = 0; tries < 14; tries++) { var ga = sr() * TAU, gr = Math.sqrt(sr()) * groveR, gx = x + Math.cos(ga) * gr, gz = z + Math.sin(ga) * gr; if (canPlaceTree(gx, gz, 22)) { plantTree(gx, gz); break; } }
      }
    }
    for (i = 0; i < 460 && total < 1040; i++) { // lone pines scattered across the open Frostwilds
      for (tries = 0; tries < 60; tries++) { a = sr() * TAU; r = 12 + Math.sqrt(sr()) * (WORLD_R - 15); x = Math.cos(a) * r; z = Math.sin(a) * r; if (canPlaceTree(x, z, 30)) { plantTree(x, z); break; } }
    }
    // festival yule groves: extra golden-lit ornament trees around each holiday camp
    for (i = 0; i < FESTIVALS.length; i++) {
      for (j = 0; j < 9; j++) { var fa = j / 9 * TAU + sr() * 0.3, fr = (j % 2 ? 9.5 : 12.2) + sr() * 1.2, fx = FESTIVALS[i].x + Math.cos(fa) * fr, fz = FESTIVALS[i].z + Math.sin(fa) * fr; addTreeRecord(fx, fz, YULE_KEYS[(i * 3 + j) % YULE_KEYS.length], 1.35 + sr() * 0.45, true); }
    }
    for (i = 0; i < 300; i++) { // snow-covered boulders scattered everywhere
      for (tries = 0; tries < 120; tries++) {
        a = sr() * TAU; r = 9 + Math.sqrt(sr()) * (WORLD_R - 11); x = Math.cos(a) * r; z = Math.sin(a) * r; ok = !nearPOI(x, z, 0.5) && r > 8.5 && dist2(x, z, 0, 0) > 30;
        for (j = 0; ok && j < rocks.length; j++) if (dist2(x, z, rocks[j].x, rocks[j].z) < 46) ok = false;
        for (j = 0; ok && j < trees.length; j++) if (trees[j].alive && dist2(x, z, trees[j].x, trees[j].z) < 12) ok = false;
        if (ok) break;
      }
      if (!ok) continue;
      var rkey = ROCK_KEYS[Math.floor(sr() * ROCK_KEYS.length)], rsc = rkey.indexOf('rock_s') === 0 ? 0.24 + sr() * 0.16 : 0.15 + sr() * 0.11;
      addRockRecord(x, z, rkey, rsc);
    }
  })();

  /* ---------------------------------------------------------------- Characters & creature models */
  function makeDude() {
    var root = new THREE.Group(), rig = new THREE.Group(); root.add(rig); var fur = mat(0xe0cfb6, { roughness: 1 }), coat = mat(0x6f3f1e), coatD = mat(0x552f16), skin = mat(0xedb88e), boot = mat(0x392a1b), red = mat(0xb52f28), redD = mat(0x83221e), scarfM = mat(0xdcc59c), steel = mat(0xa2b0be, { metalness: 0.65, roughness: 0.35 }), woodM = mat(0x6a4426); [-1, 1].forEach(function (s) { rig.add(at(cyl(0.16, 0.17, 0.52, 0x2c3b52, 8), s * 0.2, 0.36, 0)); rig.add(at(box(0.28, 0.2, 0.42, boot), s * 0.2, 0.1, 0.07)); }); rig.add(at(cyl(0.42, 0.56, 0.95, coat, 10), 0, 1.02, 0)); var hem = sph(1, fur, 12, 7); hem.scale.set(0.56, 0.13, 0.56); rig.add(at(hem, 0, 0.55, 0)); var belt = mk(new THREE.TorusGeometry(0.49, 0.055, 6, 14), coatD); belt.rotation.x = Math.PI / 2; rig.add(at(belt, 0, 0.8, 0));
    var collar = mk(new THREE.TorusGeometry(0.34, 0.115, 7, 14), fur); collar.rotation.x = Math.PI / 2; rig.add(at(collar, 0, 1.46, 0)); function arm(side) { var a = new THREE.Group(); a.position.set(side * 0.5, 1.32, 0); rig.add(a); a.add(at(cyl(0.135, 0.15, 0.52, coat, 8), 0, -0.26, 0)); a.add(at(cyl(0.165, 0.165, 0.14, fur, 8), 0, -0.5, 0)); a.add(at(sph(0.14, skin, 8, 6), 0, -0.62, 0)); return a; } var armL = arm(-1), armR = arm(1); armL.rotation.z = -0.2; armR.rotation.z = 0.2; var axe = new THREE.Group(); axe.position.set(0, -0.62, 0.08); armR.add(axe); axe.add(at(cyl(0.045, 0.055, 1.35, woodM, 7), 0, 0.42, 0)); axe.add(at(box(0.1, 0.34, 0.5, steel), 0, 0.95, 0.16)); axe.add(at(box(0.115, 0.38, 0.1, mat(0xe8eef5, { metalness: 0.8, roughness: 0.25 })), 0, 0.95, 0.4));
    axe.add(at(cyl(0.07, 0.07, 0.22, mat(0x9b3a2e), 7), 0, 0.08, 0)); var headG = new THREE.Group(); headG.position.y = 1.82; rig.add(headG); headG.add(sph(0.4, skin, 14, 10)); [-1, 1].forEach(function (s) { headG.add(at(sph(0.055, 0x1e232c, 8, 6), s * 0.15, 0.04, 0.35)); var ch = sph(0.07, mat(0xe9967f), 7, 5); ch.scale.set(1, 0.7, 0.4); headG.add(at(ch, s * 0.25, -0.08, 0.3)); var eye = headG.children[headG.children.length - 2]; eye.castShadow = false; }); var nose = sph(0.055, mat(0xdd9a7a), 7, 5); nose.castShadow = false; headG.add(at(nose, 0, -0.03, 0.4)); headG.add(at(cyl(0.33, 0.43, 0.34, red, 12), 0, 0.3, 0)); var hatTop = sph(0.33, red, 12, 8); hatTop.scale.set(1, 0.55, 1); headG.add(at(hatTop, 0, 0.46, 0));
    var brim = mk(new THREE.TorusGeometry(0.4, 0.085, 7, 16), redD); brim.rotation.x = Math.PI / 2; headG.add(at(brim, 0, 0.17, 0)); headG.add(at(sph(0.125, fur, 9, 7), 0, 0.65, 0)); var scarf = mk(new THREE.TorusGeometry(0.33, 0.095, 7, 14), scarfM); scarf.rotation.x = Math.PI / 2; rig.add(at(scarf, 0, 1.5, 0)); var tail = box(0.2, 0.5, 0.09, scarfM); tail.rotation.z = 0.14; rig.add(at(tail, 0.24, 1.24, 0.38)); var tailTip = box(0.21, 0.1, 0.1, red); tailTip.rotation.z = 0.14; rig.add(at(tailTip, 0.28, 1.03, 0.39)); return { root: root, rig: rig, armL: armL, armR: armR, axe: axe };
  }
  function makeMitts() {
    var g = new THREE.Group(), rig = new THREE.Group(); g.add(rig); var teal = mat(0x1f9a94), tealD = mat(0x146b6a), red = mat(0xd93a3a), fur = mat(0xf3ead8); rig.add(at(cone(0.62, 1.25, teal, 10), 0, 0.66, 0)); var hem = mk(new THREE.TorusGeometry(0.5, 0.07, 6, 14), fur); hem.rotation.x = Math.PI / 2; rig.add(at(hem, 0, 0.12, 0)); var hood = sph(0.4, teal, 12, 9); hood.scale.set(1, 0.95, 1); rig.add(at(hood, 0, 1.17, 0)); var face = sph(0.3, 0xf1c09a, 12, 8); face.scale.set(0.95, 0.9, 0.72); rig.add(at(face, 0, 1.14, 0.2)); var hrim = mk(new THREE.TorusGeometry(0.27, 0.075, 6, 14), tealD); rig.add(at(hrim, 0, 1.15, 0.33));
    [-1, 1].forEach(function (s) { var eye = sph(0.048, 0x24303a, 7, 5); eye.castShadow = false; rig.add(at(eye, s * 0.105, 1.17, 0.41)); rig.add(at(sph(0.19, red, 9, 7), s * 0.55, 0.72, 0.12)); var a = cyl(0.09, 0.1, 0.36, teal, 7); a.rotation.z = s * 1.0; rig.add(at(a, s * 0.38, 0.9, 0.08)); var f = sph(0.13, 0x24303a, 7, 5); f.scale.set(1, 0.55, 1.4); rig.add(at(f, s * 0.2, 0.07, 0.16)); }); rig.add(at(cone(0.08, 0.2, red, 5), 0, 1.52, 0.02)); return { root: g, rig: rig };
  }
  function makeRabbit() {
    var g = new THREE.Group(), rig = new THREE.Group(); g.add(rig); var white = mat(0xf4f7fb, { roughness: 1 }), pink = mat(0xf0a5b5); var body = sph(0.34, white, 10, 8); body.scale.set(0.95, 0.9, 1.3); rig.add(at(body, 0, 0.36, 0)); rig.add(at(sph(0.24, white, 10, 8), 0, 0.6, 0.3));
    [-1, 1].forEach(function (s) { var ear = sph(1, white, 7, 6); ear.scale.set(0.075, 0.3, 0.055); ear.rotation.z = s * 0.16; rig.add(at(ear, s * 0.1, 0.93, 0.24)); var ein = sph(1, pink, 6, 5); ein.scale.set(0.04, 0.2, 0.03); ein.rotation.z = s * 0.16; ein.castShadow = false; rig.add(at(ein, s * 0.1, 0.9, 0.275)); var eye = sph(0.038, 0x20262f, 6, 5); eye.castShadow = false; rig.add(at(eye, s * 0.115, 0.64, 0.5)); var foot = sph(1, white, 7, 5); foot.scale.set(0.11, 0.07, 0.22); rig.add(at(foot, s * 0.17, 0.07, 0.12)); }); var nose = sph(0.04, pink, 6, 5); nose.castShadow = false; rig.add(at(nose, 0, 0.56, 0.535)); rig.add(at(sph(0.12, white, 7, 5), 0, 0.42, -0.42)); return { root: g, rig: rig };
  }
  function makeCanine(o) {
    o = o || {}; var g = new THREE.Group(), rig = new THREE.Group(); g.add(rig); var s = o.scale || 1, c1 = o.color || 0x7c8796, c2 = o.belly || 0xb9c2cc, dark = mat(0x2a303b), eyeM = lin(new THREE.MeshStandardMaterial({ color: o.eye || 0xffb52e, emissive: o.eye || 0xffb52e, emissiveIntensity: 2.4, roughness: 0.3 })); var body = sph(0.48, c1); body.scale.set(0.95, 0.88, 1.75); rig.add(at(body, 0, 0.95, 0)); var chest = sph(0.36, c2); chest.scale.set(0.85, 0.9, 0.9); rig.add(at(chest, 0, 0.9, 0.55)); rig.add(at(sph(0.35, c1, 12, 9), 0, 1.2, 0.85)); rig.add(at(box(0.24, 0.2, 0.36, c2), 0, 1.1, 1.2)); var nose = sph(0.075, dark, 7, 5); nose.castShadow = false; rig.add(at(nose, 0, 1.15, 1.39));
    [-1, 1].forEach(function (d) { var ear = cone(0.13, 0.32, c1, 5); ear.rotation.z = -d * 0.15; rig.add(at(ear, d * 0.2, 1.55, 0.78)); var eye = sph(0.065, eyeM, 7, 5); eye.castShadow = false; rig.add(at(eye, d * 0.15, 1.27, 1.12)); }); for (var i = 0; i < 4; i++) { var lx = i % 2 ? 0.25 : -0.25, lz = i < 2 ? 0.52 : -0.5; rig.add(at(cyl(0.1, 0.085, 0.72, c1, 7), lx, 0.38, lz)); var paw = sph(0.13, c2, 7, 5); paw.scale.set(1, 0.6, 1.3); rig.add(at(paw, lx, 0.07, lz + 0.06)); } var tail = cyl(0.09, 0.14, 0.85, c1, 6); tail.rotation.x = -0.75; rig.add(at(tail, 0, 1.12, -1.02));
    if (o.spikes) {
      for (i = 0; i < 7; i++) { var sp = cone(0.13, 0.55 - (i > 3 ? 0.08 : 0), mat(o.spike, { roughness: 0.7 }), 5); sp.rotation.x = -0.5; rig.add(at(sp, (i % 2 ? 1 : -1) * 0.12, 1.5 + (i % 3) * 0.04, 0.55 - i * 0.22)); } var sm = new THREE.MeshBasicMaterial({ color: 0xff2233 }); [-1, 1].forEach(function (d) { var st = box(0.05, 0.06, 0.9, sm); st.rotation.y = d * 0.05; rig.add(at(st, d * 0.43, 1.05, 0)); }); var aura = new THREE.PointLight(0xff2438, 1.8, 8, 1.8); at(aura, 0, 1.5, 0.3); g.add(aura); var ag = glowSprite(glowTex('255,40,60'), 4.4, 0.42); at(ag, 0, 1.1, 0); g.add(ag); g.userData.aura = aura;
    }
    rig.scale.setScalar(s); return { root: g, rig: rig };
  }
  function makeBear() {
    var g = new THREE.Group(), rig = new THREE.Group(); g.add(rig); var c1 = 0x6a4830, c2 = 0x9a7554, dark = mat(0x2a201a); var body = sph(0.82, c1, 12, 9); body.scale.set(1.0, 0.95, 1.25); rig.add(at(body, 0, 1.2, 0)); rig.add(at(sph(0.55, c1, 10, 8), 0, 1.78, -0.25)); var belly = sph(0.6, c2, 10, 8); belly.scale.set(0.85, 0.9, 0.75); rig.add(at(belly, 0, 1.1, 0.5)); rig.add(at(sph(0.5, c1, 12, 9), 0, 1.9, 0.82)); var snout = sph(0.28, c2, 9, 7); snout.scale.set(1, 0.8, 1.15); rig.add(at(snout, 0, 1.78, 1.24)); var nose = sph(0.1, dark, 7, 5); nose.castShadow = false; rig.add(at(nose, 0, 1.84, 1.52)); [-1, 1].forEach(function (d) { rig.add(at(sph(0.16, c1, 8, 6), d * 0.36, 2.3, 0.75)); var eye = sph(0.055, dark, 6, 5); eye.castShadow = false; rig.add(at(eye, d * 0.2, 2.0, 1.25)); });
    for (var i = 0; i < 4; i++) { var lx = i % 2 ? 0.42 : -0.42, lz = i < 2 ? 0.55 : -0.55; rig.add(at(cyl(0.22, 0.2, 0.85, c1, 8), lx, 0.42, lz)); var paw = sph(0.25, c2, 8, 6); paw.scale.set(1, 0.6, 1.3); rig.add(at(paw, lx, 0.1, lz + 0.1)); } rig.add(at(sph(0.16, c1, 7, 5), 0, 1.05, -0.98)); return { root: g, rig: rig };
  }

  /* ---------------------------------------------------------------- GLB models: registry, loader, cloning, animation & upgrades */
  var BOB_PATH = 'assets/', BOB_FLASH = new THREE.Color(0xff5a3a), BOB_BOX = new THREE.Box3();
  var ANIMS_FULL = { idle: 'idle', walk: 'walk', run: 'run', attack: 'attack', howl: 'howl', growl: 'growl', fear: 'fear', eat: 'eat' };
  var ANIMS_PRED = { idle: 'idle', walk: 'walk', run: 'run', attack: 'attack' };
  // Characters & camp structures keep using the original Frost Land GLBs (assets/models/)
  var BOB_MODELS = {
    campfire: { scale: 1.04 },
    cabin: { scale: 1.14 },
    watchtower: { scale: 1.0 },
    brazier: { scale: 1.0 },
    fence: { scale: 1.1 },
    dude: { scale: 1.1, anims: { idle: 'idle', walk: 'walk', attack: 'attack' }, oneShot: ['attack'] },
    mitts: { scale: 1.04, anims: { idle: 'idle', walk: 'walk' } },
    bran: { scale: 1.08, anims: { idle: 'idle', walk: 'walk' } },
    lyra: { scale: 1.05, anims: { idle: 'idle', walk: 'walk' } },
    frost_golem: { scale: 1.3, anims: { idle: 'idle', walk: 'walk', run: 'walk' } },
    frost_monarch: { scale: 1.4, anims: { idle: 'idle', walk: 'walk', attack: 'attack' }, oneShot: ['attack'] },
    stone_wall: { scale: 0.95 },
    flame_tower: { scale: 1.0 },
    forge: { scale: 1.0 },
    sun_beacon: { scale: 0.88 }
  };
  // Poly Art snow-biome kit (assets/nature/): mountains, hills, rocks, snowy trees, icicles & holiday props
  var NATURE_ENV = ['peak_1', 'peak_2', 'peak_3', 'peak_4', 'peak_5', 'peak_6', 'peak_7', 'peak_8', 'crater_1', 'crater_2', 'crater_3', 'crater_4', 'crater_5',
    'rock_1', 'rock_2', 'rock_3', 'rock_4', 'rock_5', 'rock_6', 'rock_7', 'rock_8', 'rock_9', 'rock_10', 'rock_11', 'rock_12', 'rock_s1', 'rock_s2', 'rock_s3', 'rock_s4', 'rock_s5', 'rock_s6',
    'pine_1', 'pine_2', 'pine_3', 'pine_4', 'pine_5', 'pine_6', 'pine_7', 'pine_8', 'snowtree_1', 'snowtree_2', 'snowtree_3', 'deadtree_1', 'deadtree_2',
    'yule_1', 'yule_2', 'yule_3', 'yule_4', 'yule_5', 'yule_6', 'icicle_1', 'icicle_2', 'icicle_3', 'icicle_4', 'icicle_5', 'icicle_6', 'ice_1', 'ice_2', 'ice_3', 'spike_1', 'spike_2',
    'slab_1', 'slab_2', 'slab_3', 'slab_4', 'igloo', 'sled', 'sleigh_1', 'sleigh_2', 'snowman_1', 'snowman_2', 'santa_1', 'santa_2', 'gift_1', 'gift_2', 'gift_3', 'gift_4', 'gift_5', 'gift_6', 'candycane'];
  NATURE_ENV.forEach(function (k) { BOB_MODELS[k] = { nature: true, env: true, scale: 1 }; });
  // Poly Art animal packs (assets/nature/): skinned, animated wildlife
  var NATURE_ANIMALS = {
    wolf: { scale: 1.5, anims: ANIMS_FULL }, wolf_white: { scale: 1.5, anims: ANIMS_FULL }, wolf_black: { scale: 1.62, anims: ANIMS_FULL },
    bear: { scale: 1.65, anims: ANIMS_PRED }, bear_dark: { scale: 1.65, anims: ANIMS_PRED }, bear_hero: { scale: 1.5, anims: ANIMS_PRED },
    boar: { scale: 1.0, anims: ANIMS_FULL }, boar_red: { scale: 1.0, anims: ANIMS_FULL },
    deer_stag: { scale: 1.12, anims: ANIMS_FULL }, deer_stag_alt: { scale: 1.12, anims: ANIMS_FULL }, deer_frost: { scale: 1.25, anims: ANIMS_FULL }, deer_doe: { scale: 1.22, anims: ANIMS_FULL }, deer_calf: { scale: 1.22, anims: ANIMS_FULL },
    fox: { scale: 1.25, anims: ANIMS_FULL }, fox_arctic: { scale: 1.25, anims: ANIMS_FULL }, fox_ember: { scale: 1.25, anims: ANIMS_FULL },
    rabbit: { scale: 1.55, anims: ANIMS_FULL }, rabbit_arctic: { scale: 1.6, anims: ANIMS_FULL }, rabbit_brown: { scale: 1.6, anims: ANIMS_FULL }
  };
  Object.keys(NATURE_ANIMALS).forEach(function (k) { BOB_MODELS[k] = Object.assign({ nature: true, animal: true }, NATURE_ANIMALS[k]); });
  Object.keys(BOB_MODELS).forEach(function (k) { BOB_MODELS[k].url = BOB_PATH + (BOB_MODELS[k].nature ? 'nature/' : 'models/') + k + '.glb'; });
  var bobTemplates = {}, bobLoadPromise = null, envMat = null;

  function getEnvMat() { // one shared flat-shaded vertex-colour material for every Poly Art snow prop
    if (!envMat) envMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.84, metalness: 0.02 });
    return envMat;
  }
  function bobSkipReason() {
    if (!THREE.GLTFLoader) return 'THREE.GLTFLoader is missing';
    if (window.location && window.location.protocol === 'file:') return 'file: protocol';
    return '';
  }
  function loadBobModels() {
    if (bobLoadPromise) return bobLoadPromise;
    var skip = bobSkipReason();
    if (skip) { console.info('GLB models skipped (' + skip + ') — keeping procedural models for instant startup.'); bobLoadPromise = Promise.resolve(false); return bobLoadPromise; }
    var loader = new THREE.GLTFLoader(), keys = Object.keys(BOB_MODELS), pending = [];
    keys.forEach(function (key) {
      pending.push(new Promise(function (resolve) {
        loader.load(BOB_MODELS[key].url, function (gltf) {
          if (!gltf || !gltf.scene) { resolve(false); return; }
          var def = BOB_MODELS[key];
          if (def.env) gltf.scene.traverse(function (o) { if (o.isMesh) { o.material = getEnvMat(); o.castShadow = true; o.receiveShadow = true; } });
          if (def.animal) gltf.scene.traverse(function (o) { if (o.isMesh) o.frustumCulled = false; });
          bobTemplates[key] = { scene: gltf.scene, animations: gltf.animations || [] };
          try { if (def.env) upgradeEnvPiece(key); else upgradeBobCategory(key); } catch (err) { console.warn('GLB upgrade failed for ' + key, err); }
          resolve(true);
        }, undefined, function (err) { console.warn('GLB unavailable (' + key + '), keeping procedural fallback.', err); resolve(false); });
      }));
    });
    bobLoadPromise = Promise.all(pending).then(function (res) { try { setupNatureWorld(); } catch (err) { console.warn('Nature world setup failed', err); } console.info('GLB models ready: ' + res.filter(Boolean).length + '/' + res.length); return res; });
    return bobLoadPromise;
  }

  // Snow, cloth and fur should look soft, not glossy: drop baked gloss maps and clamp roughness for non-metal materials.
  function softenBobMaterial(m) {
    if (!m || m.isMeshBasicMaterial) return m;
    var hasMetalMap = !!m.metalnessMap, metal = m.metalness != null ? m.metalness : 0;
    if (!hasMetalMap && metal >= 0.5) return m; // real metal (axe steel etc.) may stay crisp
    if (m.roughnessMap) { m.roughnessMap = null; m.needsUpdate = true; }
    if (m.roughness != null) m.roughness = Math.max(m.roughness, 0.78);
    if (m.clearcoat != null && m.clearcoat > 0) {
      m.clearcoat = Math.min(m.clearcoat, 0.12); m.clearcoatRoughness = Math.max(m.clearcoatRoughness || 0, 0.7);
      if (m.clearcoatMap) { m.clearcoatMap = null; m.needsUpdate = true; }
      if (m.clearcoatRoughnessMap) { m.clearcoatRoughnessMap = null; m.needsUpdate = true; }
    }
    if (m.sheen != null && m.sheen > 0) m.sheen = Math.min(m.sheen, 0.35);
    return m;
  }

  // rabbit.glb is a static mesh, so give it a lightweight procedural hop/idle clip on its pivot ("bob").
  function rabbitSynthClips() {
    var hop = new THREE.AnimationClip('hop', 0.48, [
      new THREE.VectorKeyframeTrack('bob.position', [0, 0.12, 0.22, 0.34, 0.48], [0, 0, 0, 0, 0.36, 0, 0, 0.12, 0, 0, 0.3, 0, 0, 0, 0]),
      new THREE.NumberKeyframeTrack('bob.rotation[x]', [0, 0.12, 0.22, 0.34, 0.48], [0, -0.32, 0.06, -0.24, 0])
    ]);
    var idle = new THREE.AnimationClip('idle', 2.4, [
      new THREE.VectorKeyframeTrack('bob.position', [0, 1.2, 2.4], [0, 0, 0, 0, 0.025, 0, 0, 0, 0]),
      new THREE.NumberKeyframeTrack('bob.rotation[x]', [0, 1.2, 2.4], [0, 0.035, 0])
    ]);
    return [idle, hop];
  }

  /* cloneBobModel(key, opts) -> { root, holder, visual, pivot, mixer, actions, clips, playClip(name, speed), flashMats, materials } or null.
     Uses SkeletonUtils.clone for skinned meshes, clones materials per entity, normalizes the bottom to y=0 and wires an AnimationMixer. */
  function cloneBobModel(key, opts) {
    opts = opts || {};
    var src = bobTemplates[key]; if (!src) return null;
    var def = BOB_MODELS[key] || {}, anims = def.anims || {};
    var skinned = false; src.scene.traverse(function (o) { if (o.isSkinnedMesh) skinned = true; });
    var visual = (skinned && THREE.SkeletonUtils && THREE.SkeletonUtils.clone) ? THREE.SkeletonUtils.clone(src.scene) : src.scene.clone(true);
    var holder = new THREE.Group(), pivot = new THREE.Group(), matMap = new Map(), flashMats = [], materials = [];
    holder.name = 'bob-' + key; holder.userData.bobKey = key;
    pivot.name = 'bob'; holder.add(pivot); pivot.add(visual);

    function cloneMat(m) {
      if (!m) return m;
      if (matMap.has(m)) return matMap.get(m);
      var c = softenBobMaterial(m.clone());
      if (def.animal) { c.color.multiplyScalar(1.28); if (c.emissive) { c.emissive.setRGB(0.05, 0.05, 0.055); c.emissiveIntensity = 1; } } // lift the dark Poly Art palette so fur reads under snow light
      flashMats.push({ mat: c, emissive: c.emissive ? c.emissive.clone() : null, ei: c.emissiveIntensity != null ? c.emissiveIntensity : 1, color: !c.emissive && c.color ? c.color.clone() : null });
      materials.push(c); matMap.set(m, c);
      return c;
    }
    visual.traverse(function (o) {
      if (!o.isMesh) return;
      if (o.isSkinnedMesh) o.frustumCulled = false;
      if (opts.castShadow !== false) o.castShadow = true;
      if (opts.receiveShadow !== false) o.receiveShadow = true;
      if (Array.isArray(o.material)) o.material = o.material.map(cloneMat); else if (o.material) o.material = cloneMat(o.material);
    });

    if (opts.normalize !== false && !def.animal) { // normalize the model's bottom to y=0 in holder space (before holder scale); animals are already origin-normalised
      holder.updateMatrixWorld(true);
      BOB_BOX.setFromObject(visual);
      if (isFinite(BOB_BOX.min.y)) visual.position.y -= BOB_BOX.min.y;
    }
    var scale = opts.scale != null ? opts.scale : (def.scale != null ? def.scale : 1);
    holder.scale.setScalar(scale);
    holder.position.set(opts.x || 0, opts.y || 0, opts.z || 0);
    if (opts.rotationY) holder.rotation.y = opts.rotationY;

    var clips = src.animations.slice();
    if (key === 'rabbit' && !clips.some(function (c) { return c.name === 'hop' || c.name === 'walk'; })) clips = clips.concat(rabbitSynthClips());

    var model = { key: key, root: holder, holder: holder, visual: visual, pivot: pivot, mixer: null, actions: {}, anims: anims, clips: clips, flashMats: flashMats, materials: materials, playClip: null, current: null, currentName: '', _flash: 0 };
    if (clips.length) {
      var mixer = new THREE.AnimationMixer(holder), oneShot = def.oneShot || [];
      clips.forEach(function (clip) {
        if (!clip || !clip.name || model.actions[clip.name]) return;
        var act = mixer.clipAction(clip);
        if (oneShot.indexOf(clip.name) >= 0) { act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; } else act.setLoop(THREE.LoopRepeat, Infinity);
        model.actions[clip.name] = act;
      });
      model.mixer = mixer;
      model.playClip = function (name, speed, fade) {
        var clipName = anims[name] || name, next = model.actions[clipName];
        if (!next) { next = model.actions[name]; if (next) clipName = name; else return null; }
        speed = speed == null ? 1 : speed; fade = fade == null ? 0.16 : fade;
        if (model.current === next && model.currentName === clipName && next.isRunning()) { next.setEffectiveTimeScale(speed); return next; } // already active (even while fading in)
        var prev = model.current;
        if (prev && prev !== next) { if (fade > 0) prev.fadeOut(fade); else prev.stop(); }
        next.reset(); next.enabled = true; next.setEffectiveTimeScale(speed); next.setEffectiveWeight(1);
        if (fade > 0) next.fadeIn(fade);
        next.play();
        model.current = next; model.currentName = clipName;
        return next;
      };
      if (model.actions.idle) model.playClip('idle', 1, 0);
      else { var firstClip = Object.keys(model.actions)[0]; if (firstClip) model.playClip(firstClip, 1, 0); }
    }
    return model;
  }

  // Hit flash on cloned entity materials only, so it never leaks between enemies. Restores exact base values at 0.
  function setBobFlash(model, amount) {
    if (!model || !model.flashMats || !model.flashMats.length) return;
    var k = clamp(amount, 0, 1);
    if (k <= 0.001 && model._flash <= 0.001) return;
    for (var i = 0; i < model.flashMats.length; i++) {
      var f = model.flashMats[i];
      if (f.emissive) { f.mat.emissive.copy(f.emissive); if (k > 0.001) f.mat.emissive.lerp(BOB_FLASH, k); f.mat.emissiveIntensity = f.ei + (k > 0.001 ? k * 1.9 : 0); }
      else if (f.color) { f.mat.color.copy(f.color); if (k > 0.001) f.mat.color.lerp(BOB_FLASH, k * 0.62); }
    }
    model._flash = k;
  }

  function disposeOldGeoms(obj) { obj.traverse(function (o) { if (o.isMesh && o.geometry) o.geometry.dispose(); }); } // materials are shared/cached, so only free geometries
  function releaseRig(rig, parent) { if (rig && rig.parent === parent) { parent.remove(rig); disposeOldGeoms(rig); } }
  function bobReplaceChildren(group, holder, keep) {
    for (var i = group.children.length - 1; i >= 0; i--) { var c = group.children[i]; if (keep && keep.indexOf(c) >= 0) continue; group.remove(c); disposeOldGeoms(c); }
    group.add(holder);
  }
  function cloneEnvVisual(key) { // cheap static clone sharing geometry + the single vertex-colour material
    var src = bobTemplates[key]; if (!src) return null;
    var g = new THREE.Group(), vis = src.scene.clone(true), em = getEnvMat();
    vis.traverse(function (o) { if (o.isMesh) { o.material = em; o.castShadow = true; o.receiveShadow = true; } });
    g.add(vis); g.userData.envKey = key; return g;
  }
  function upgradeTrees() {
    for (var i = 0; i < trees.length; i++) {
      var t = trees[i]; if (t.glb || !bobTemplates[t.key]) continue;
      var vis = cloneEnvVisual(t.key); if (!vis) continue;
      for (var c = t.group.children.length - 1; c >= 0; c--) { var ch = t.group.children[c]; t.group.remove(ch); disposeOldGeoms(ch); }
      t.group.add(vis); t.glb = vis;
      t.topH = (ENV_SIZE[t.key] ? ENV_SIZE[t.key][1] : 4.2) * t.baseS;
    }
  }
  function upgradeRocks() {
    for (var i = 0; i < rocks.length; i++) {
      var r = rocks[i]; if (r.glb || !bobTemplates[r.key]) continue;
      var vis = cloneEnvVisual(r.key); if (!vis) continue;
      for (var c = r.group.children.length - 1; c >= 0; c--) { var ch = r.group.children[c]; r.group.remove(ch); disposeOldGeoms(ch); }
      r.group.add(vis); r.glb = vis;
      var sz = ENV_SIZE[r.key]; if (sz) { r.barH = sz[1] * r.baseS; r.colR = Math.max(0.8, Math.max(sz[0], sz[2]) * 0.44 * r.baseS); }
    }
  }
  function upgradeNodes() { // mining nodes: hide the procedural rock base, keep the glowing crystals, add a poly-art snow boulder
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i]; if (n.glb) continue;
      var vis = cloneEnvVisual(n.rockKey); if (!vis) continue;
      if (n.group.userData.base) n.group.userData.base.visible = false;
      vis.scale.setScalar(0.34); vis.position.y = -0.08; // compact snow-boulder base that matches the node collider
      n.group.add(vis); n.glb = vis;
    }
  }
  function upgradeEnvPiece(key) { // called as each Poly Art nature GLB arrives
    if (/^rock/.test(key)) { upgradeRocks(); upgradeNodes(); }
    else if (/^(pine_|snowtree_|deadtree_|yule_)/.test(key)) upgradeTrees();
    else if (/^(igloo|sled|sleigh_|santa_|snowman_|gift_|candycane)/.test(key)) spawnFestivalProps();
  }

  /* ---------------------------------------------------------------- Poly Art nature world dressing (mountains, hills, icicles, festival groves) */
  function addInstanced(key, list, shadow) {
    var src = bobTemplates[key]; if (!src || !list.length) return null;
    src.scene.updateMatrixWorld(true);
    var meshes = []; src.scene.traverse(function (o) { if (o.isMesh) meshes.push(o); });
    if (!meshes.length) return null;
    var grp = new THREE.Group(), em = getEnvMat(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    meshes.forEach(function (m) {
      var inst = new THREE.InstancedMesh(m.geometry, em, list.length);
      for (var i = 0; i < list.length; i++) { var t = list[i]; pos.set(t.x, t.y || 0, t.z); q.setFromAxisAngle(Y, t.ry || 0); var s = t.s || 1; scl.set(s, t.sy || s, s); m4.compose(pos, q, scl); m4.multiply(m.matrixWorld); inst.setMatrixAt(i, m4); }
      inst.instanceMatrix.needsUpdate = true; inst.castShadow = shadow !== false; inst.receiveShadow = true; inst.frustumCulled = false; grp.add(inst);
    });
    scene.add(grp); return grp;
  }
  function addStaticProp(key, x, z, ry, s, opts) {
    opts = opts || {};
    var vis = cloneEnvVisual(key); if (!vis) return null;
    var y = opts.y != null ? opts.y : terrainH(x, z) - (opts.sink || 0);
    vis.position.set(x, y, z); vis.rotation.y = ry || 0; vis.scale.setScalar(s || 1);
    vis.traverse(function (o) { if (o.isMesh) o.castShadow = opts.shadow !== false; });
    scene.add(vis); return vis;
  }
  function buildMountainRing() {
    // towering Poly Art mountain wall ringing the 920 m Frostwilds: near foothills + 3 staggered peak rows (instanced per variant)
    var SIMPLE_PEAKS = ['peak_2', 'peak_4', 'peak_8', 'peak_1']; // low-poly silhouettes for the fogged far ranges
    var rows = [{ n: 100, r0: 7, r1: 30, s0: 1.8, s1: 3.3, sink: 1.4, sy: 0.25, keys: PEAK_KEYS }, { n: 120, r0: 22, r1: 74, s0: 3.5, s1: 6.0, sink: 6, sy: 0.4, keys: PEAK_KEYS }, { n: 128, r0: 68, r1: 138, s0: 5.6, s1: 9.0, sink: 12, sy: 0.5, keys: SIMPLE_PEAKS }, { n: 92, r0: 125, r1: 195, s0: 8.5, s1: 13, sink: 16, sy: 0.55, keys: SIMPLE_PEAKS }];
    rows.forEach(function (row, ri) {
      var lists = {};
      for (var i = 0; i < row.n; i++) {
        var a = i / row.n * TAU + sr() * 0.08, r = WORLD_R + row.r0 + sr() * (row.r1 - row.r0), key = row.keys[(i + ri * 3) % row.keys.length], s = row.s0 + sr() * (row.s1 - row.s0), sy = s * (0.86 + sr() * row.sy);
        var x = Math.cos(a) * r, z = Math.sin(a) * r, y = terrainH(x, z) - row.sink - s * 0.25;
        (lists[key] = lists[key] || []).push({ x: x, z: z, y: y, ry: sr() * TAU, s: s, sy: sy });
      }
      Object.keys(lists).forEach(function (k) { addInstanced(k, lists[k], ri === 0); });
    });
  }
  function buildSnowHills() {
    // big Poly Art caldera hills / glacier mounds as snow landmarks & obstacles.
    // Colliders use the real ground footprint (≈0.56 × width) so nothing can ever walk into a hill or its snow skirt.
    var placed = 0, tries = 0, lists = {}, groups = [];
    while (placed < 118 && tries < 9000) {
      tries++;
      var a = sr() * TAU, r = 40 + Math.sqrt(sr()) * (WORLD_R - 50), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.sqrt(dist2(x, z, 0, 0)) < 30) continue;
      var key = CRATER_KEYS[placed % CRATER_KEYS.length], sz = ENV_SIZE[key], s = 0.6 + sr() * 0.5, rad = Math.max(sz[0], sz[2]) * 0.56 * s;
      if (nearPOI(x, z, 3.5 + rad)) continue; // keep clearings, camps, festivals & the shrine free of hills
      var ok = true, i, j;
      for (i = 0; i < groups.length && ok; i++) { var gd = Math.hypot(x - groups[i][0], z - groups[i][1]); if (gd < rad + groups[i][2] + 5) ok = false; }
      if (!ok) continue;
      for (j = 0; j < trees.length && ok; j++) if (trees[j].alive && dist2(x, z, trees[j].x, trees[j].z) < Math.pow(rad + 2.0, 2)) ok = false;
      for (j = 0; j < rocks.length && ok; j++) if (rocks[j].alive && dist2(x, z, rocks[j].x, rocks[j].z) < Math.pow(rad + 1.8, 2)) ok = false;
      for (j = 0; j < nodes.length && ok; j++) if (dist2(x, z, nodes[j].x, nodes[j].z) < Math.pow(rad + 2.4, 2)) ok = false;
      if (!ok) continue;
      var y = terrainH(x, z); for (var q = 0; q < 8; q++) { var qa = q / 8 * TAU; y = Math.min(y, terrainH(x + Math.cos(qa) * rad * 0.72, z + Math.sin(qa) * rad * 0.72)); }
      (lists[key] = lists[key] || []).push({ x: x, z: z, y: y - 0.3, ry: sr() * TAU, s: s, sy: s * (0.76 + sr() * 0.24) });
      solidProps.push({ x: x, z: z, r: rad * 0.94, kind: 'hill' }); groups.push([x, z, rad]); placed++;
      // permanently carve any tree / rock that would end up inside the hill footprint (also stays gone after Restart)
      for (j = 0; j < trees.length; j++) if (trees[j].alive && dist2(x, z, trees[j].x, trees[j].z) < Math.pow(rad + 1.5, 2)) { trees[j].alive = false; trees[j].blocked = true; trees[j].group.visible = false; trees[j].regrow = 9999; }
      for (j = 0; j < rocks.length; j++) if (rocks[j].alive && dist2(x, z, rocks[j].x, rocks[j].z) < Math.pow(rad + 1.1, 2)) { rocks[j].alive = false; rocks[j].blocked = true; rocks[j].group.visible = false; rocks[j].regrow = 9999; }
    }
    Object.keys(lists).forEach(function (k) { addInstanced(k, lists[k], true); });
  }
  // True when a snow-decor piece of footprint radius `rad` fits at (x,z) without touching POIs, trees, rocks, nodes or other solids.
  function decorClear(x, z, rad, pad) {
    pad = pad || 0;
    if (nearPOI(x, z, rad + pad)) return false;
    var i, dx, dz, m;
    for (i = 0; i < trees.length; i++) { if (!trees[i].alive) continue; dx = x - trees[i].x; dz = z - trees[i].z; m = rad + (trees[i].colR || 0.9) + 1.0 + pad; if (dx * dx + dz * dz < m * m) return false; }
    for (i = 0; i < rocks.length; i++) { if (!rocks[i].alive) continue; dx = x - rocks[i].x; dz = z - rocks[i].z; m = rad + (rocks[i].colR || 1.6) + 0.9 + pad; if (dx * dx + dz * dz < m * m) return false; }
    for (i = 0; i < nodes.length; i++) { dx = x - nodes[i].x; dz = z - nodes[i].z; m = rad + 2.4 + pad; if (dx * dx + dz * dz < m * m) return false; }
    for (i = 0; i < solidProps.length; i++) { var sp = solidProps[i]; dx = x - sp.x; dz = z - sp.z; m = rad + sp.r + 0.6 + pad; if (dx * dx + dz * dz < m * m) return false; }
    return true;
  }
  function buildSnowDecor() {
    var ic = {}, ice = {}, slab = {}, spike = {}, j, k, a, r, x, z, sz, s, rad, hVis, tries;
    // 1) Low, wide snow mounds: readable soft drifts (0.35–0.6 m tall) that block movement with a real collider, never burying anyone.
    for (j = 0; j < 116; j++) {
      k = SLAB_KEYS[j % SLAB_KEYS.length]; sz = ENV_SIZE[k];
      for (tries = 0; tries < 50; tries++) {
        a = sr() * TAU; r = 52 + Math.sqrt(sr()) * (WORLD_R - 60); x = Math.cos(a) * r; z = Math.sin(a) * r;
        s = 0.6 + sr() * 0.42; rad = DECOR_R[k] * s; hVis = 0.6 + sr() * 0.42;
        if (!decorClear(x, z, rad, 0.8)) continue;
        var y0 = terrainH(x, z); for (var q = 0; q < 6; q++) { var qa = q / 6 * TAU; y0 = Math.min(y0, terrainH(x + Math.cos(qa) * rad * 0.72, z + Math.sin(qa) * rad * 0.72)); }
        (slab[k] = slab[k] || []).push({ x: x, z: z, y: y0 - hVis * 0.44, ry: sr() * TAU, s: s, sy: hVis / sz[1] });
        solidProps.push({ x: x, z: z, r: rad * 0.90, kind: 'mound' }); break;
      }
    }
    // 2) Ice crystal clusters: solid glints in the Frozen Pines & Frostpeak Ruins.
    for (j = 0; j < 190; j++) {
      k = ICE_KEYS[j % ICE_KEYS.length]; sz = ENV_SIZE[k];
      for (tries = 0; tries < 40; tries++) {
        a = sr() * TAU; r = 158 + Math.sqrt(sr()) * (WORLD_R - 162); x = Math.cos(a) * r; z = Math.sin(a) * r;
        s = 0.6 + sr() * 0.85; rad = DECOR_R[k] * s;
        if (!decorClear(x, z, rad, 0.5)) continue;
        (ice[k] = ice[k] || []).push({ x: x, z: z, y: terrainH(x, z) - 0.12, ry: sr() * TAU, s: s });
        solidProps.push({ x: x, z: z, r: rad * 0.95, kind: 'ice' }); break;
      }
    }
    // 3) Towering glacier spikes: landmark hazards deep in Frostpeak Ruins, with colliders that cover the whole base.
    for (j = 0; j < 88; j++) {
      k = j % 2 ? 'spike_2' : 'spike_1'; sz = ENV_SIZE[k];
      for (tries = 0; tries < 50; tries++) {
        a = sr() * TAU; r = 252 + Math.sqrt(sr()) * (WORLD_R - 258); x = Math.cos(a) * r; z = Math.sin(a) * r;
        s = 0.4 + sr() * 0.46; rad = DECOR_R[k] * s;
        if (!decorClear(x, z, rad, 1.2)) continue;
        (spike[k] = spike[k] || []).push({ x: x, z: z, y: terrainH(x, z) - 0.45 - s * 0.3, ry: sr() * TAU, s: s, sy: s * (0.8 + sr() * 0.32) });
        solidProps.push({ x: x, z: z, r: rad * 0.92, kind: 'spike' }); break;
      }
    }
    // 4) Flat ground icicles: tiny frost accents with no collider, kept away from trunks and boulders.
    for (j = 0; j < 300; j++) {
      k = ICICLE_KEYS[j % ICICLE_KEYS.length]; sz = ENV_SIZE[k];
      for (tries = 0; tries < 20; tries++) {
        a = sr() * TAU; r = 16 + Math.sqrt(sr()) * (WORLD_R - 17); x = Math.cos(a) * r; z = Math.sin(a) * r;
        s = 0.7 + sr() * 0.7;
        if (!decorClear(x, z, DECOR_R[k] * s, 0.2)) continue;
        (ic[k] = ic[k] || []).push({ x: x, z: z, y: terrainH(x, z) - 0.06, ry: sr() * TAU, s: s, sy: 0.5 + sr() * 0.35 }); break;
      }
    }
    Object.keys(ic).forEach(function (k2) { addInstanced(k2, ic[k2], true); });
    Object.keys(slab).forEach(function (k2) { addInstanced(k2, slab[k2], true); });
    Object.keys(ice).forEach(function (k2) { addInstanced(k2, ice[k2], true); });
    Object.keys(spike).forEach(function (k2) { addInstanced(k2, spike[k2], true); });
  }
  var natureWorldBuilt = false, festivalBuilt = false, campDressBuilt = false;
  function spawnFestivalProps() { // holiday groves (igloo, santa, snowmen, sleighs, gifts & candy canes)
    if (festivalBuilt || !bobTemplates.igloo || !bobTemplates.sleigh_1 || !bobTemplates.santa_1 || !bobTemplates.candycane || !bobTemplates.gift_1) return;
    festivalBuilt = true;
    for (var f = 0; f < FESTIVALS.length; f++) {
      var fx = FESTIVALS[f].x, fz = FESTIVALS[f].z, fy = terrainH(fx, fz);
      addStaticProp('igloo', fx, fz, f * 1.3 + 0.4, 1.25, { y: fy - 0.14 }); solidProps.push({ x: fx, z: fz, r: 2.9, kind: 'igloo' });
      addStaticProp('santa_1', fx + 3.6, fz + 1.2, -0.7, 1.5); addStaticProp('santa_2', fx - 3.2, fz + 2.1, 0.9, 1.5);
      addStaticProp('snowman_1', fx + 1.6, fz + 4.6, 0.15, 1.15); solidProps.push({ x: fx + 1.6, z: fz + 4.6, r: 1.25, kind: 'snowman' });
      addStaticProp('snowman_2', fx - 4.6, fz - 1.6, 0.8, 1.7); solidProps.push({ x: fx - 4.6, z: fz - 1.6, r: 1.1, kind: 'snowman' });
      addStaticProp('sleigh_1', fx + 5.4, fz - 2.4, 1.9, 1.35); addStaticProp('sleigh_2', fx - 2.0, fz - 4.6, -0.6, 2.2);
      addStaticProp('sled', fx - 5.8, fz + 4.4, 0.6, 0.72); solidProps.push({ x: fx - 5.8, z: fz + 4.4, r: 1.5, kind: 'sled' });
      solidProps.push({ x: fx + 5.4, z: fz - 2.4, r: 1.5, kind: 'sleigh' }); solidProps.push({ x: fx - 2.0, z: fz - 4.6, r: 1.1, kind: 'sleigh' });
      for (var g = 0; g < 10; g++) { var ga = g * 2.4 + f, gr = 4.4 + (g % 3) * 1.5; addStaticProp(GIFT_KEYS[(g + f) % GIFT_KEYS.length], fx + Math.cos(ga) * gr, fz + Math.sin(ga) * gr * 0.85, ga, 1.15 + (g % 3) * 0.3); }
      for (var c = 0; c < 6; c++) { var ca = c / 6 * TAU + 0.4, cr = 8.2 + (c % 2) * 1.3; addStaticProp('candycane', fx + Math.cos(ca) * cr, fz + Math.sin(ca) * cr, c * 0.8, 1.7); }
      var fl = new THREE.PointLight(0xffc46a, 1.5, 24, 1.8); fl.position.set(fx, fy + 2.6, fz); scene.add(fl);
    }
  }
  function spawnCampDressing() { // cozy details around the starting camp
    if (campDressBuilt || !bobTemplates.igloo) return;
    campDressBuilt = true;
    addStaticProp('igloo', 21.5, 16.8, -0.7, 0.95); solidProps.push({ x: 21.5, z: 16.8, r: 2.3, kind: 'igloo' });
    addStaticProp('snowman_1', 17.6, 18.6, 2.6, 1.05); solidProps.push({ x: 17.6, z: 18.6, r: 1.2, kind: 'snowman' });
    addStaticProp('sled', -10.2, 8.4, 0.5, 0.62); solidProps.push({ x: -10.2, z: 8.4, r: 1.35, kind: 'sled' });
    addStaticProp('gift_1', 19.6, 14.2, 0.6, 1.25); addStaticProp('sleigh_1', 23.8, 18.4, 2.1, 1.1); solidProps.push({ x: 23.8, z: 18.4, r: 1.25, kind: 'sleigh' }); addStaticProp('candycane', 19.2, 18.4, 0.2, 1.6);
  }
  function setupNatureWorld() {
    if (natureWorldBuilt || !bobTemplates.rock_1) return; // wait for the nature kit
    natureWorldBuilt = true; envReady = true;
    upgradeTrees(); upgradeRocks(); upgradeNodes(); spawnFestivalProps(); spawnCampDressing();
    buildMountainRing(); buildSnowHills(); buildSnowDecor(); buildLandmarks();
    for (var i = 0; i < entities.length; i++) attachEnemyBob(entities[i]);
  }

  /* ================================================================ WORLD EXPANSION: landmarks, bone weapons, world map, journal */
  var poiSpots = [], springFx = [], landmarkGroups = [], landmarksBuilt = false, spireFx = null;
  var boneM = mat(0xece2cc, { roughness: 0.82 }), boneD = mat(0xc4b496, { roughness: 0.9 }), darkRockM = mat(0x3b465a, { flatShading: true, roughness: 0.92 });

  /* ----- Bonecraft weapon view models held by Dude ----- */
  var weaponMeshes = {}, weaponGlbMount = null, weaponArmMount = null, weaponBuilt = false, tmpW = new THREE.Vector3(), _weaponSrc = {};
  function makeWeaponMesh(id) {
    var g = new THREE.Group(), bM = mat(0xefe6d2, { roughness: 0.85 }), bD = mat(0xc9b999, { roughness: 0.9 }), woodM = mat(0x6e4826), darkM = mat(0x3a2a1e), ironM = mat(0x9fb0c2, { metalness: 0.6, roughness: 0.35 }), glowM = basic(0x8ef2ff), amberM = basic(0xffb347);
    if (id === 'club') {
      g.add(at(cyl(0.045, 0.06, 0.95, woodM, 7), 0, 0.42, 0));
      for (var i = 0; i < 3; i++) g.add(at(cyl(0.075, 0.075, 0.07, darkM, 7), 0, 0.2 + i * 0.14, 0));
      var head = sph(0.2, bM, 9, 7); head.scale.set(1.05, 1.5, 1.05); g.add(at(head, 0, 1.12, 0));
      [[0.16, 1.22, 0, 0, 0, -1.0], [-0.15, 1.08, 0.05, 0, 0, 1.0], [0, 1.28, -0.15, -1.0, 0, 0]].forEach(function (t) { var sp = cone(0.055, 0.24, bM, 5); sp.position.set(t[0], t[1], t[2]); sp.rotation.set(t[3], 0, t[5]); g.add(sp); });
    } else if (id === 'spear') {
      g.add(at(cyl(0.032, 0.036, 1.85, woodM, 7), 0, 0.6, 0));
      g.add(at(cyl(0.05, 0.05, 0.2, darkM, 7), 0, 1.42, 0));
      g.add(at(cone(0.1, 0.62, bM, 6), 0, 1.86, 0));
      var barb = cone(0.055, 0.3, bM, 5); barb.position.set(0.12, 1.62, 0); barb.rotation.z = -0.7; g.add(barb);
      var barb2 = cone(0.055, 0.3, bM, 5); barb2.position.set(-0.12, 1.62, 0); barb2.rotation.z = 0.7; g.add(barb2);
      g.add(at(box(0.03, 0.22, 0.12, mat(0x7fe9f0)), 0.07, 1.18, 0));
    } else if (id === 'bow') {
      var bow = mk(new THREE.TorusGeometry(0.62, 0.035, 5, 18, Math.PI * 1.25), bM); bow.rotation.z = Math.PI * 0.875; g.add(at(bow, 0.1, 0.9, 0));
      g.add(at(cyl(0.05, 0.055, 0.3, darkM, 6), 0.44, 0.9, 0));
      g.add(at(cyl(0.012, 0.012, 1.08, basic(0xe8f6ff), 4), 0.08, 0.9, 0));
      var arr = cyl(0.02, 0.02, 0.95, mat(0xd9b277), 5); arr.rotation.z = Math.PI / 2; g.add(at(arr, 0.42, 0.9, 0.04));
      var atip = cone(0.055, 0.2, bM, 5); atip.rotation.z = -Math.PI / 2; g.add(at(atip, 0.96, 0.9, 0.04));
    } else if (id === 'scythe') {
      g.add(at(cyl(0.038, 0.045, 1.9, woodM, 7), 0, 0.62, 0));
      g.add(at(cyl(0.06, 0.06, 0.22, ironM, 7), 0, 1.5, 0));
      var blade = mk(new THREE.TorusGeometry(0.58, 0.085, 5, 14, Math.PI * 0.95), bM); blade.scale.set(1, 0.62, 1.1); blade.position.set(0.56, 1.48, 0); blade.rotation.set(0, 0, 1.25); g.add(blade);
      var tine = cone(0.06, 0.42, bM, 5); tine.position.set(0.36, 2.05, 0); tine.rotation.z = -0.2; g.add(tine);
      var tine2 = cone(0.05, 0.34, bM, 5); tine2.position.set(0.74, 1.95, 0); tine2.rotation.z = -0.55; g.add(tine2);
      var crown = sph(0.12, bM, 7, 5); crown.scale.set(1.3, 0.8, 1); g.add(at(crown, 0, 1.62, 0));
    } else if (id === 'blade') {
      g.add(at(cyl(0.042, 0.048, 0.42, woodM, 7), 0, 0.2, 0));
      g.add(at(box(0.34, 0.07, 0.11, ironM), 0, 0.44, 0));
      var bl = cone(0.15, 1.05, bM, 6); bl.scale.set(1, 1, 0.35); g.add(at(bl, 0, 0.98, 0));
      [[0.11, 0.66, 0.4], [-0.11, 0.8, 0.35], [0.1, 0.94, 0.3]].forEach(function (t) { var fg = cone(0.035, 0.16, bM, 4); fg.position.set(t[0], t[1], 0); fg.rotation.z = t[0] > 0 ? -1.0 : 1.0; fg.scale.z = 0.5; g.add(fg); });
      var rune = sph(0.05, glowM, 6, 5); rune.castShadow = false; g.add(at(rune, 0, 0.78, 0.07));
      g.add(at(sph(0.09, bD, 7, 5), 0, 0.0, 0));
    } else if (id === 'maul') {
      g.add(at(cyl(0.055, 0.065, 1.55, woodM, 7), 0, 0.5, 0));
      for (var b = 0; b < 2; b++) g.add(at(cyl(0.085, 0.085, 0.1, ironM, 8), 0, 1.12 + b * 0.2, 0));
      var skull = sph(0.34, bM, 10, 8); skull.scale.set(1.1, 1.0, 1.5); g.add(at(skull, 0, 1.52, 0.12));
      g.add(at(box(0.26, 0.2, 0.34, bD), 0, 1.4, 0.56));
      [-1, 1].forEach(function (sd) { var eye = sph(0.06, amberM, 6, 5); eye.castShadow = false; g.add(at(eye, sd * 0.17, 1.6, 0.42)); var fang = cone(0.07, 0.38, bM, 5); fang.position.set(sd * 0.24, 1.68, 0.44); fang.rotation.x = 0.9; g.add(fang); var horn = cone(0.08, 0.4, bM, 5); horn.position.set(sd * 0.38, 1.72, 0); horn.rotation.z = -sd * 1.0; g.add(horn); });
      g.add(at(sph(0.1, ironM, 7, 5), 0, 0.02, 0));
    }
    g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  function initWeaponModels() {
    if (weaponBuilt || typeof dude === 'undefined') return; weaponBuilt = true;
    weaponGlbMount = new THREE.Group(); weaponGlbMount.rotation.z = 0.3; dude.root.add(weaponGlbMount);
    weaponArmMount = new THREE.Group(); weaponArmMount.position.set(0, -0.58, 0.14); if (dude.armR) dude.armR.add(weaponArmMount);
    Object.keys(WEAPONS).forEach(function (k) {
      _weaponSrc[k] = makeWeaponMesh(WEAPONS[k].id);
      var a = _weaponSrc[k].clone(true); a.visible = false; weaponArmMount.add(a);
      var b = _weaponSrc[k].clone(true); b.visible = false; b.scale.setScalar(0.95); b.position.y = -0.22; weaponGlbMount.add(b);
      weaponMeshes[k] = { arm: a, glb: b };
    });
  }
  function refreshWeaponUI() {
    if (!weaponBuilt) return;
    var k = state.weapon, wd = (k && WEAPONS[k]) ? WEAPONS[k] : null;
    Object.keys(weaponMeshes).forEach(function (key) { weaponMeshes[key].arm.visible = !!wd && key === k; weaponMeshes[key].glb.visible = !!wd && key === k; });
    if (dude.axe) dude.axe.visible = !wd;
    if (dude.glb && dude.glb.root) dude.glb.root.traverse(function (o) { if (o.isMesh && (o.name === 'axe_handle' || o.name === 'axe_blade')) o.visible = !wd; });
    var wname = wd ? wd.name : (state.frostAxe ? 'Frost Axe' : state.ironAxe ? 'Iron Axe' : 'Wood Axe');
    var iconKeys = { club: 'bone_club', spear: 'bone_spear', bow: 'bone_bow', scythe: 'antler_scythe', blade: 'fang_blade', maul: 'bear_maul' };
    var wi = wd ? ('build_' + iconKeys[wd.id]) : (state.frostAxe ? 'build_frost_axe' : 'build_iron_axe');
    setText('weapon-name', T(wname));
    var wic = $('weapon-icon'); if (wic) { var src = 'assets/ui/' + wi + '.svg'; if (wic.getAttribute('src') !== src) wic.setAttribute('src', src); }
  }

  /* ----- Landmark builders (called once, when the Poly Art nature kit is ready) ----- */
  function makeBonePileProps() {
    var g = new THREE.Group();
    for (var i = 0; i < 6; i++) { var a = i * 1.05 + 0.3, rr = 0.25 + (i % 3) * 0.28, bn = i === 0 ? cyl(0.14, 0.17, 1.7, boneM, 7) : cyl(0.07, 0.09, 0.6 + (i % 2) * 0.45, boneM, 6); bn.position.set(Math.cos(a) * rr, 0.16 + (i === 0 ? 0.3 : 0) + (i % 2) * 0.08, Math.sin(a) * rr); bn.rotation.set(0.9 + i * 0.5, a * 1.7, 0.4 + i * 0.3); bn.castShadow = true; g.add(bn); }
    var sk = sph(0.3, boneM, 9, 7); sk.scale.set(1, 0.86, 1.15); sk.position.set(0.18, 0.3, -0.2); sk.castShadow = true; g.add(sk);
    [-0.1, 0.1].forEach(function (x) { var e = sph(0.06, basic(0x0a1018), 6, 5); e.castShadow = false; g.add(at(e, 0.18 + x, 0.32, 0.06)); });
    var glow = glowSprite(glowTex('255,235,190'), 2.4, 0.36); glow.position.y = 0.55; g.add(glow);
    return g;
  }
  function buildSprings() {
    SPRING_SPOTS.forEach(function (sp, i) {
      var g = new THREE.Group(); g.position.set(sp.x, terrainH(sp.x, sp.z), sp.z); scene.add(g);
      var waterM = lin(new THREE.MeshStandardMaterial({ color: 0x2fa8b8, roughness: 0.12, metalness: 0.2, emissive: 0x1a7f8f, emissiveIntensity: 0.85 }));
      var water = new THREE.Mesh(new THREE.CircleGeometry(5.2, 36), waterM); water.rotation.x = -Math.PI / 2; water.position.y = 0.05; water.receiveShadow = true; g.add(water);
      var coreM = lin(new THREE.MeshStandardMaterial({ color: 0x8ff5e6, roughness: 0.1, metalness: 0.1, emissive: 0x3fd6c8, emissiveIntensity: 1.15 }));
      var core = new THREE.Mesh(new THREE.CircleGeometry(2.6, 28), coreM); core.rotation.x = -Math.PI / 2; core.position.y = 0.065; g.add(core);
      for (var st0 = 0; st0 < 16; st0++) { var a = st0 / 16 * TAU + i * 0.4, rr = 5.6 + (st0 % 3) * 0.26, st = mk(new THREE.DodecahedronGeometry(0.62 + (st0 % 4) * 0.14, 0), st0 % 3 === 0 ? snowM : mat(st0 % 2 ? 0x64748b : 0x7a8798, { flatShading: true, roughness: 0.95 })); st.position.set(Math.cos(a) * rr, 0.2 + (st0 % 3) * 0.05, Math.sin(a) * rr); st.rotation.set(st0 * 0.7, st0 * 1.3, st0 * 0.4); st.castShadow = true; g.add(st); if (st0 % 3 === 0) { var cap = sph(0.5, snowM, 8, 5); cap.scale.set(1.1, 0.35, 1.1); g.add(at(cap, Math.cos(a) * rr, 0.62, Math.sin(a) * rr)); } }
      var glow = glowSprite(glowTex('120,240,230'), 11, 0.32); glow.position.y = 0.8; g.add(glow);
      var light = new THREE.PointLight(0x66e6dd, 1.25, 14, 1.8); light.position.y = 1.4; g.add(light);
      springFx.push({ x: sp.x, z: sp.z, r: 4.2, t: rand(0, 1), g: g, glow: glow, water: water, core: core });
    });
  }
  function buildCamps() {
    CAMP_SPOTS.forEach(function (cp, i) {
      var g = new THREE.Group(); g.position.set(cp.x, terrainH(cp.x, cp.z), cp.z); scene.add(g);
      for (var st0 = 0; st0 < 8; st0++) { var a = st0 / 8 * TAU; var st = mk(new THREE.DodecahedronGeometry(0.24, 0), mat(st0 % 2 ? 0x5d6b7d : 0x707d8f, { flatShading: true })); st.position.set(Math.cos(a) * 0.86, 0.14, Math.sin(a) * 0.86); g.add(st); }
      g.add(at(cyl(0.1, 0.12, 1.1, mat(0x3a2618), 6), 0.1, 0.2, 0)); g.add(at(cyl(0.08, 0.1, 1.0, mat(0x30201a), 6), -0.15, 0.22, 0.12));
      var tentM = mat([0x7a4a3a, 0x3f5d6b, 0x555a7a, 0x6b5a3a, 0x4c3f6b][i % 5], { roughness: 0.95 }), tent = cone(2.3, 3.1, tentM, 7); tent.position.set(4.6, 1.55, -2.6); tent.castShadow = true; g.add(tent);
      g.add(at(cyl(0.07, 0.07, 1.2, mat(0x5b3820), 5), 4.6, 3.4, -2.6));
      var flag = box(0.9, 0.5, 0.04, mat(0xb54a3a, { roughness: 0.9 })); flag.position.set(5.05, 3.55, -2.6); g.add(flag);
      var crate1 = box(0.9, 0.8, 0.9, mat(0x8a5a33, { flatShading: true })); g.add(at(crate1, -2.4, 0.4, 2.1)); g.add(at(box(1.0, 0.12, 1.0, mat(0x5b3820)), -2.4, 0.78, 2.1));
      var crate2 = box(0.64, 0.6, 0.64, mat(0x9b6a3f, { flatShading: true })); crate2.rotation.y = 0.5; g.add(at(crate2, -2.9, 0.3, 1.1));
      g.add(at(cyl(0.38, 0.42, 0.86, mat(0x6b4426), 9), -1.45, 0.43, 2.6));
      // interactive expedition cache
      var chest = new THREE.Group(); g.add(chest);
      chest.add(at(box(1.15, 0.56, 0.82, mat(0x7a4a22, { flatShading: true })), 0, 0.28, 0));
      chest.add(at(box(1.2, 0.14, 0.86, mat(0xffc65c, { metalness: 0.6, roughness: 0.35 })), 0, 0.3, 0));
      var lid = new THREE.Group(); lid.position.set(0, 0.5, -0.42); chest.add(lid);
      lid.add(at(box(1.15, 0.22, 0.82, mat(0x8a5a2c, { flatShading: true })), 0, 0.42, 0));
      lid.add(at(box(1.2, 0.08, 0.86, mat(0xffc65c, { metalness: 0.6, roughness: 0.35 })), 0, 0.5, 0));
      var cGlow = glowSprite(glowTex('255,205,110'), 2.6, 0.42); cGlow.position.y = 0.7; chest.add(cGlow);
      var cLight = new THREE.PointLight(0xffc86a, 1.0, 8, 1.8); cLight.position.y = 1.1; chest.add(cLight);
      // static camp props from the Poly Art nature kit
      addStaticProp('sled', cp.x + 2.5, cp.z + 3.4, 0.7, 0.62);
      addStaticProp('sleigh_1', cp.x - 4.2, cp.z - 3.0, 1.4 + i, 1.2);
      addStaticProp('snowman_2', cp.x + 5.6, cp.z + 2.2, 0.4, 1.6);
      solidProps.push({ x: cp.x + 2.5, z: cp.z + 3.4, r: 1.4, kind: 'sled' }, { x: cp.x - 4.2, z: cp.z - 3.0, r: 1.4, kind: 'sleigh' }, { x: cp.x + 5.6, z: cp.z + 2.2, r: 1.0, kind: 'snowman' }, { x: cp.x + 4.6, z: cp.z - 2.6, r: 2.0, kind: 'tent' }, { x: cp.x, z: cp.z, r: 0.8, kind: 'cache' });
      poiSpots.push({ id: 'campcache' + i, poiId: 'camp' + (i + 1), kind: 'cache', x: cp.x, z: cp.z, r: 3.1, used: false, loot: cp.loot, ref: { lid: lid, glow: cGlow, light: cLight } });
    });
  }
  function buildDen(p) {
    var g = new THREE.Group(); g.position.set(p.x, terrainH(p.x, p.z), p.z); scene.add(g);
    [[0, 0, -3.2, 2.6, 2.4, 2.2], [-2.6, 0, -2.2, 2.0, 1.9, 1.8], [2.6, 0, -2.2, 2.0, 1.9, 1.8], [-1.3, 0, -3.8, 1.7, 1.7, 1.6], [1.4, 0, -3.8, 1.7, 1.7, 1.6], [0, 2.9, -3.0, 2.2, 1.3, 1.8]].forEach(function (b) {
      var r = mk(new THREE.DodecahedronGeometry(1, 0), darkRockM); r.position.set(b[0], b[1] + b[4] * 0.55, b[2]); r.scale.set(b[3], b[4], b[5]); r.rotation.set(b[0] * 0.3, b[0] * 0.7 + 0.4, b[2] * 0.12); r.castShadow = true; r.receiveShadow = true; g.add(r);
    });
    var cap = sph(2.6, snowM, 10, 6); cap.scale.set(1.25, 0.3, 0.95); cap.position.set(0, 5.15, -2.9); g.add(cap);
    var mouth = mk(new THREE.CircleGeometry(1.45, 18), basic(0x05090f)); mouth.position.set(0, 1.15, -1.1); g.add(mouth);
    [-0.42, 0.42].forEach(function (x) { var e = sph(0.11, basic(0xff5a3a), 7, 5); e.castShadow = false; g.add(at(e, x, 1.55, -1.0)); });
    for (var i = 0; i < 9; i++) { var a = i * 2.1, rr = 3.2 + (i % 3) * 1.1, bn = cyl(0.09, 0.12, 0.9 + (i % 2) * 0.5, boneM, 6); bn.position.set(Math.cos(a) * rr, 0.16, 1.4 + Math.sin(a) * rr * 0.7); bn.rotation.set(0.3 * (i % 2), a, Math.PI / 2 + (i % 3) * 0.2); g.add(bn); }
    var skull = sph(0.36, boneM, 9, 7); skull.scale.set(1, 0.9, 1.1); g.add(at(skull, 2.4, 0.34, 2.6));
    solidProps.push({ x: p.x, z: p.z - 3.0, r: 2.8, kind: 'den' }, { x: p.x - 2.6, z: p.z - 2.2, r: 1.9, kind: 'den' }, { x: p.x + 2.6, z: p.z - 2.2, r: 1.9, kind: 'den' });
    var pileX = p.x + 1.2, pileZ = p.z + 3.2, props = makeBonePileProps(); props.position.set(pileX, terrainH(pileX, pileZ), pileZ); props.scale.setScalar(1.15); scene.add(props);
    poiSpots.push({ id: 'denbones', poiId: p.id, kind: 'bonepile', x: pileX, z: pileZ, r: 3.0, used: false, loot: { bone: 5, fang: 2, fur: 1 }, title: 'Direwolf trophy pile', labelTxt: '[SPACE] Gather the direwolf trophy pile', ref: props });
  }
  function buildBoneGraveyard(p) {
    var g = new THREE.Group(); g.position.set(p.x, terrainH(p.x, p.z), p.z); scene.add(g);
    var zs = [-12, -6.5, -1, 4.5], Rs = [5.2, 5.9, 5.5, 6.3];
    zs.forEach(function (z, i) {
      var R = Rs[i], arc = mk(new THREE.TorusGeometry(R, 0.46, 6, 16, Math.PI), boneM); arc.position.set(0, 0.1, z); arc.scale.set(1, 1.15, 0.95); arc.rotation.y = (i % 2 ? 0.12 : -0.1); arc.castShadow = true; arc.receiveShadow = true; g.add(arc);
      [-R, R].forEach(function (x) { var kn = sph(0.55, boneD, 8, 6); kn.position.set(x * 0.96, 0.45, z); g.add(kn); solidProps.push({ x: p.x + x * 0.96, z: p.z + z, r: 0.85, kind: 'rib' }); });
      var arc2 = mk(new THREE.TorusGeometry(R * 0.72, 0.26, 5, 12, Math.PI), boneD); arc2.position.set(0, 0.1, z + 1.6); arc2.scale.set(1, 1.05, 0.9); arc2.rotation.y = (i % 2 ? -0.08 : 0.08); g.add(arc2);
    });
    for (var v = -14; v <= 6; v += 1.6) { var vt = mk(new THREE.CylinderGeometry(0.34, 0.4, 0.62, 7), Math.round(v) % 3 === 0 ? boneD : boneM); vt.rotation.x = Math.PI / 2; vt.position.set(Math.sin(v * 0.3) * 0.25, 0.34, v); vt.castShadow = true; g.add(vt); var fin = cone(0.16, 0.75, boneM, 5); fin.position.set(0, 0.85, v); g.add(fin); }
    var skullG = new THREE.Group(); skullG.position.set(0, 0, 12.5); g.add(skullG);
    var skull = mk(new THREE.DodecahedronGeometry(1, 0), boneM); skull.scale.set(3.0, 2.3, 3.3); skull.position.y = 2.1; skull.rotation.y = 0.35; skull.castShadow = true; skullG.add(skull);
    var snout = mk(new THREE.DodecahedronGeometry(1, 0), boneD); snout.scale.set(1.7, 1.25, 1.8); snout.position.set(0, 1.2, 3.3); snout.castShadow = true; skullG.add(snout);
    [-1.25, 1.25].forEach(function (x) { var eye = sph(0.62, basic(0x0a1018), 9, 7); eye.castShadow = false; eye.position.set(x, 2.75, 2.45); skullG.add(eye); });
    [-1, 1].forEach(function (sd) { var tusk = mk(new THREE.TorusGeometry(2.1, 0.3, 6, 14, Math.PI * 0.72), boneM); tusk.position.set(sd * 2.5, 1.0, 3.2); tusk.rotation.set(0.25, sd * 0.55, sd > 0 ? -0.5 : Math.PI + 0.5); tusk.castShadow = true; skullG.add(tusk); });
    solidProps.push({ x: p.x, z: p.z + 12.5, r: 3.6, kind: 'skull' });
    var sGlow = glowSprite(glowTex('190,230,255'), 10, 0.28); sGlow.position.set(0, 6.5, -3); g.add(sGlow);
    var light = new THREE.PointLight(0x9fd6ff, 1.1, 24, 1.8); light.position.set(0, 7, -3); g.add(light);
    for (var q = 0; q < 12; q++) { var qa = q * 1.9 + 0.5, qr = 4.5 + (q % 4) * 1.9, qx = Math.cos(qa) * qr, qz = -6 + Math.sin(qa) * qr * 0.9; if (Math.abs(qx) < 2.2) continue; var frag = mk(new THREE.TorusGeometry(0.9 + (q % 3) * 0.25, 0.11, 4, 8, Math.PI * 0.8), q % 2 ? boneD : boneM); frag.position.set(qx, 0.15, qz); frag.rotation.set(Math.PI / 2 + 0.2, qa, 0); g.add(frag); }
    var piles = [{ x: 4.2, z: 3.2, loot: { bone: 6, fang: 1 }, label: '[SPACE] Gather mammoth bones' }, { x: -4.6, z: 6.0, loot: { bone: 5, antler: 1 }, label: '[SPACE] Gather fossilized antlers' }, { x: 2.6, z: -8.4, loot: { bone: 6, antler: 1 }, label: '[SPACE] Gather mammoth bones' }, { x: -3.4, z: -14.2, loot: { bone: 7, fang: 1 }, label: '[SPACE] Gather mammoth bones' }];
    piles.forEach(function (pl, i) { var props = makeBonePileProps(); props.position.set(p.x + pl.x, terrainH(p.x + pl.x, p.z + pl.z), p.z + pl.z); props.scale.setScalar(1.25); scene.add(props); poiSpots.push({ id: 'bonegravelpile' + i, poiId: p.id, kind: 'bonepile', x: p.x + pl.x, z: p.z + pl.z, r: 3.2, used: false, loot: pl.loot, title: 'Mammoth bone pile', labelTxt: pl.label, ref: props }); });
  }
  function buildAuroraSpire(p) {
    var g = new THREE.Group(); g.position.set(p.x, terrainH(p.x, p.z), p.z); scene.add(g);
    var stoneM = mat(0x5d6a86, { flatShading: true, roughness: 0.9 }), stoneD = mat(0x414c66, { flatShading: true, roughness: 0.92 });
    var iceM0 = lin(new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x4f8cff, emissiveIntensity: 1.05, roughness: 0.16, metalness: 0.2, flatShading: true }));
    var vioM0 = lin(new THREE.MeshStandardMaterial({ color: 0xd3c2ff, emissive: 0x7f5cff, emissiveIntensity: 1.1, roughness: 0.16, metalness: 0.2, flatShading: true }));
    g.add(at(cyl(5.4, 5.9, 0.26, stoneD, 18), 0, 0.13, 0)); g.add(at(cyl(4.1, 4.5, 0.24, stoneM, 16), 0, 0.37, 0));
    var ringG = mk(new THREE.TorusGeometry(3.6, 0.1, 6, 28), basic(0x9fd8ff)); ringG.rotation.x = Math.PI / 2; g.add(at(ringG, 0, 0.55, 0));
    var c0 = mk(new THREE.ConeGeometry(1.25, 14, 6), iceM0); c0.position.y = 7.4; c0.castShadow = true; g.add(c0);
    var c0b = mk(new THREE.ConeGeometry(1.65, 5.5, 6), vioM0); c0b.position.y = 3.1; g.add(c0b);
    [[1.9, 0.2, 5.6, 0.72, 0.25, 0.2], [-1.8, 0.6, 6.4, 0.8, -0.28, 0.1], [0.5, -2.0, 4.8, 0.62, 0.12, -0.25], [-0.6, 2.0, 5.9, 0.7, 0.08, 0.26], [2.7, -1.4, 3.6, 0.58, 0.34, -0.3], [-2.6, -1.2, 4.0, 0.6, -0.34, -0.24], [0.2, 3.0, 3.2, 0.5, 0, 0.42]].forEach(function (c, i) {
      var cr = mk(new THREE.ConeGeometry(c[3], c[2], 6), i % 2 ? vioM0 : iceM0); cr.position.set(c[0], c[2] * 0.45 + 0.42, c[1]); cr.rotation.set(c[5], 0, -c[4]); cr.castShadow = true; g.add(cr);
    });
    var ring1 = mk(new THREE.TorusGeometry(3.1, 0.13, 6, 34), basic(0xa8f2ff)); ring1.rotation.x = Math.PI / 2; ring1.position.y = 8.5; g.add(ring1);
    [iceM0, vioM0, iceM0, vioM0].forEach(function (mm, i) { var sh = mk(new THREE.OctahedronGeometry(0.3, 0), mm); sh.position.set(Math.cos(i * Math.PI / 2) * 3.1, Math.sin(i * Math.PI / 2) * 3.1, 0); ring1.add(sh); });
    var ring2 = mk(new THREE.TorusGeometry(4.4, 0.11, 6, 36), basic(0xc8a8ff)); ring2.rotation.x = Math.PI / 2 + 0.16; ring2.position.y = 12; g.add(ring2);
    [0, 1, 2].forEach(function (i) { var sh = mk(new THREE.OctahedronGeometry(0.34, 0), i % 2 ? vioM0 : iceM0); sh.position.set(Math.cos(i * 2.09) * 4.4, Math.sin(i * 2.09) * 4.4, 0); ring2.add(sh); });
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.4, 86, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0x9f8cff, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); beam.position.y = 46; g.add(beam);
    var glow = glowSprite(glowTex('150,170,255'), 20, 0.5); glow.position.y = 6.5; g.add(glow);
    var light = new THREE.PointLight(0x8f8cff, 2.4, 30, 1.7); light.position.y = 6.8; g.add(light);
    solidProps.push({ x: p.x, z: p.z, r: 2.3, kind: 'spire' });
    spireFx = { ring1: ring1, ring2: ring2, beam: beam, glow: glow };
    poiSpots.push({ id: 'spirespot', poiId: p.id, kind: 'spire', x: p.x, z: p.z, r: 7.0, used: false });
  }
  function buildLandmarks() {
    if (landmarksBuilt) return; landmarksBuilt = true;
    buildSprings(); buildCamps(); buildDen(poiById('den')); buildBoneGraveyard(poiById('bonegrave')); buildAuroraSpire(poiById('spire'));
  }
  function updateSprings(dt) {
    for (var i = 0; i < springFx.length; i++) {
      var sp = springFx[i]; if (dist2(player.x, player.z, sp.x, sp.z) > 70 * 70) continue;
      sp.t -= dt; if (sp.glow) sp.glow.material.opacity = 0.28 + 0.08 * Math.sin(state.t * 2.2 + i * 1.7);
      if (sp.t <= 0) { sp.t = 0.22 + Math.random() * 0.2; var a = Math.random() * TAU, rr = Math.random() * sp.r, px = sp.x + Math.cos(a) * rr, pz = sp.z + Math.sin(a) * rr; spawnPuff(px, terrainH(sp.x, sp.z) + 0.25, pz, 0xdff8ff, 0.5, 1.6, 1.25, 1.5, 0.34, Math.sin(a) * 0.3, Math.cos(a) * 0.3); }
    }
    if (spireFx) { spireFx.ring1.rotation.z += dt * 0.55; spireFx.ring2.rotation.z -= dt * 0.38; spireFx.ring1.position.y = 8.5 + Math.sin(state.t * 1.3) * 0.35; spireFx.ring2.position.y = 12 + Math.sin(state.t * 1.1 + 1) * 0.4; if (spireFx.beam) spireFx.beam.material.opacity = 0.16 + 0.06 * Math.sin(state.t * 2); if (spireFx.glow) spireFx.glow.material.opacity = 0.42 + 0.1 * Math.sin(state.t * 2.4); }
  }
  function markSpotUsed(id) { for (var i = 0; i < poiSpots.length; i++) { var sp = poiSpots[i]; if (sp.id !== id) continue; sp.used = true; if (sp.kind === 'cache' && sp.ref) { sp.ref.lid.rotation.x = -1.9; sp.ref.glow.visible = false; if (sp.ref.light) sp.ref.light.intensity = 0.2; } else if (sp.kind === 'bonepile' && sp.ref) sp.ref.visible = false; } }
  function resetPoiSpots() {
    for (var i = 0; i < poiSpots.length; i++) { var sp = poiSpots[i]; sp.used = false; if (sp.kind === 'cache' && sp.ref) { sp.ref.lid.rotation.x = 0; sp.ref.glow.visible = true; if (sp.ref.light) sp.ref.light.intensity = 1.0; } else if (sp.kind === 'bonepile' && sp.ref) sp.ref.visible = true; }
  }
  function poiSpotUsable(sp) { if (sp.kind === 'cache' || sp.kind === 'bonepile') return !sp.used; if (sp.kind === 'spire') return true; return false; }
  function poiSpotLabel(sp) {
    if (sp.kind === 'cache') return '[SPACE] Open expedition cache';
    if (sp.kind === 'bonepile') return sp.labelTxt || '[SPACE] Gather the bones';
    if (sp.kind === 'spire') return state.auroraBlessing ? 'Aurora Spire — attuned · the aurora sings' : '[SPACE] Attune the Aurora Spire';
    return '';
  }
  function grantLoot(loot) { if (!loot) return; for (var k in loot) { if (k === 'shards') { state.shards = Math.min(3, (state.shards || 0) + loot[k]); continue; } state[k] = (state[k] || 0) + loot[k]; if (profile && profile.stats && typeof profile.stats[k] === 'number') profile.stats[k] += loot[k]; } }
  function usePoiSpot(sp) {
    if (sp.kind === 'cache') {
      if (sp.used) return; sp.used = true; var loot = sp.loot || {}; if (sp.ref) { sp.ref.lid.rotation.x = -1.9; sp.ref.glow.visible = false; if (sp.ref.light) sp.ref.light.intensity = 0.2; }
      grantLoot(loot); state.ctr.caches = (state.ctr.caches || 0) + 1; sfx.shard(); toast('Expedition cache opened: +' + costText(loot), 'success'); updateHUD(); renderBuild(); saveGame(); return;
    }
    if (sp.kind === 'bonepile') {
      if (sp.used) return; sp.used = true; if (sp.ref) sp.ref.visible = false;
      var loot2 = sp.loot || { bone: 4 }; grantLoot(loot2); sfx.shard(); toast((sp.title || 'Bone pile') + ': +' + costText(loot2), 'success'); updateHUD(); renderBuild(); saveGame(); return;
    }
    if (sp.kind === 'spire') {
      if (!state.auroraBlessing) {
        state.auroraBlessing = true; state.warmth = Math.min(maxWarmth(), state.warmth + 30); grantLoot({ crystal: 3, fang: 1 });
        ensureProfileMap().revealed = true;
        sfx.shard(); sfx.victory(); showBanner('Aurora Spire', "Aurora's Blessing", '+15 max warmth · every landmark charted on the World Map', 'quest');
        toast('Aurora Spire attuned! +15 max warmth, all landmarks charted.', 'success');
        checkAchievements(); updateHUD(); renderBuild(); saveGame(); saveProfile();
      } else toast('The Aurora Spire already hums with your blessing.', '');
    }
  }

  /* ----- Profile map, fog of war, landmark discovery & world map rendering ----- */
  var MAP_GRID = 64, MAP_HALF = 770, MAP_CELL = 2 * MAP_HALF / MAP_GRID, _fogBuf = null, exploreT = 0, exploreSaveT = 0, exploreDirty = false;
  function ensureProfileMap() {
    if (!profile) loadProfile();
    if (!profile.map || typeof profile.map !== 'object') profile.map = { cells: '', pois: {}, revealed: false };
    if (!profile.map.pois || typeof profile.map.pois !== 'object') profile.map.pois = {};
    if (typeof profile.map.cells !== 'string') profile.map.cells = '';
    return profile.map;
  }
  function fogBytes() {
    if (_fogBuf) return _fogBuf;
    _fogBuf = new Uint8Array(MAP_GRID * MAP_GRID);
    try {
      var raw = (profile && profile.map && typeof profile.map.cells === 'string') ? profile.map.cells : '';
      if (raw) { var bin = atob(raw), lim = Math.min(bin.length, _fogBuf.length); for (var i = 0; i < lim; i++) _fogBuf[i] = bin.charCodeAt(i) ? 1 : 0; }
    } catch (e) { }
    return _fogBuf;
  }
  function fogSave() {
    try { var b = fogBytes(), str = ''; for (var i = 0; i < b.length; i += 512) str += String.fromCharCode.apply(null, b.subarray(i, i + 512)); ensureProfileMap().cells = btoa(str); } catch (e) { }
  }
  function loadPois() { return ensureProfileMap().pois; }
  function poiKnown(p) { var pm = ensureProfileMap(); return !!(pm.pois[p.id] || pm.revealed); }
  function discoveredCount() { var pm = ensureProfileMap(), c = 0; for (var i = 0; i < POIS.length; i++) if (pm.pois[POIS[i].id]) c++; return c; }
  function revealAt(x, z, radius) {
    var b = fogBytes(), changed = 0, c0x = Math.max(0, Math.floor((x - radius + MAP_HALF) / MAP_CELL)), c1x = Math.min(MAP_GRID - 1, Math.floor((x + radius + MAP_HALF) / MAP_CELL)), c0z = Math.max(0, Math.floor((z - radius + MAP_HALF) / MAP_CELL)), c1z = Math.min(MAP_GRID - 1, Math.floor((z + radius + MAP_HALF) / MAP_CELL)), rad2 = Math.pow(radius + MAP_CELL * 0.3, 2), lim2 = Math.pow(WORLD_R + 24, 2);
    for (var gz = c0z; gz <= c1z; gz++) for (var gx = c0x; gx <= c1x; gx++) { var idx = gz * MAP_GRID + gx; if (b[idx]) continue; var cx = -MAP_HALF + (gx + 0.5) * MAP_CELL, cz = -MAP_HALF + (gz + 0.5) * MAP_CELL; if (cx * cx + cz * cz > lim2) continue; if ((cx - x) * (cx - x) + (cz - z) * (cz - z) <= rad2) { b[idx] = 1; changed++; } }
    return changed;
  }
  function exploredPct() {
    var b = fogBytes(), seen = 0, total = 0, lim2 = Math.pow(WORLD_R + 24, 2);
    for (var gz = 0; gz < MAP_GRID; gz++) for (var gx = 0; gx < MAP_GRID; gx++) { var cx = -MAP_HALF + (gx + 0.5) * MAP_CELL, cz = -MAP_HALF + (gz + 0.5) * MAP_CELL; if (cx * cx + cz * cz > lim2) continue; total++; if (b[gz * MAP_GRID + gx]) seen++; }
    return total && seen ? Math.max(1, Math.round(seen / total * 100)) : 0;
  }
  function ensurePoiGuards(p) {
    if (!p.guards || state.guards[p.id]) return; state.guards[p.id] = 1; var n = p.guards.length, spawned = 0;
    for (var i = 0; i < n; i++) { var a = i / n * TAU + Math.abs(p.x + p.z) * 0.013, rr = Math.min(12, (p.clearR || 14) * 0.55) + (i % 2) * 1.8, gx = p.x + Math.cos(a) * rr, gz = p.z + Math.sin(a) * rr, ge = spawnEntity(p.guards[i], gx, gz); ge.ambient = true; ge.alert = 2.5; if (ge.kind === 'golem') ge.zone = 3; spawned++; }
    if (spawned && state.started && !state.over) { toast('Guardians of ' + T(p.name) + ' awaken!', 'warn'); sfx.howl(0.5); }
  }
  function discoverPoi(p) {
    var pm = ensureProfileMap(); if (pm.pois[p.id]) return false;
    pm.pois[p.id] = Date.now(); state.ctr.disc = (state.ctr.disc || 0) + 1;
    if (p.reward) grantLoot(p.reward);
    showBanner('Landmark discovered', T(p.name), p.reward ? 'Reward: +' + costText(p.reward) : 'A new place on the World Map', 'quest');
    toast('Discovered: ' + T(p.name) + (p.reward ? ' · +' + costText(p.reward) : ''), 'success'); sfx.shard();
    saveProfile(); ensurePoiGuards(p); if (mapOpen()) renderWorldMap();
    return true;
  }
  function updateExploration(dt) {
    exploreT -= dt; if (exploreT > 0) return; exploreT = 0.3;
    if (!profile) return; var ch = revealAt(player.x, player.z, 58); if (ch) { exploreDirty = true; exploreSaveT = 3.5; }
    for (var i = 0; i < POIS.length; i++) { var p = POIS[i]; if (!p.discR) continue; if (dist2(player.x, player.z, p.x, p.z) < p.discR * p.discR) { if (!profile.map.pois[p.id]) discoverPoi(p); else ensurePoiGuards(p); } }
    if (exploreDirty) { exploreSaveT -= 0.3; if (exploreSaveT <= 0) { exploreDirty = false; exploreSaveT = 4; fogSave(); saveProfile(); } }
  }
  var MAP_MODAL = null, MAP_CANVAS = null;
  function mapOpen() { var m = MAP_MODAL || (MAP_MODAL = $('map-modal')); return !!(m && !m.classList.contains('hidden')); }
  function closeMap() { var m = MAP_MODAL || $('map-modal'); if (m) m.classList.add('hidden'); }
  function openMap() {
    if (!state.started || state.over) return; if (!profile) loadProfile(); ensureProfileMap();
    MAP_MODAL = MAP_MODAL || $('map-modal'); if (!MAP_MODAL) return;
    renderWorldMap(); MAP_MODAL.classList.remove('hidden'); keys = {}; joyEnd();
  }
  function dirLabel(dx, dz) { var ang = Math.atan2(dx, -dz), names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']; return names[Math.round(((ang + TAU) % TAU) / (TAU / 8)) % 8]; }
  function renderWorldMap() {
    var cv = MAP_CANVAS || (MAP_CANVAS = $('world-map-canvas')); if (!cv) return; var c = cv.getContext('2d'), W = cv.width, H = cv.height, cx = W / 2, cy = H / 2, R = W / 2 - 26, sc = R / (WORLD_R + 10);
    function mx(x) { return cx + x * sc; } function my(z) { return cy + z * sc; }
    c.clearRect(0, 0, W, H);
    var bgG = c.createRadialGradient(cx, cy, 20, cx, cy, W * 0.7); bgG.addColorStop(0, '#0d2138'); bgG.addColorStop(1, '#050c16'); c.fillStyle = bgG; c.fillRect(0, 0, W, H);
    var zc = ['#1d4b43', '#17405f', '#2e2c60', '#3d3a30', '#2c2360'];
    for (var zi = 4; zi >= 0; zi--) { c.beginPath(); c.arc(cx, cy, Math.min(ZONES[zi].maxR, WORLD_R + 10) * sc, 0, TAU); c.fillStyle = zc[zi]; c.fill(); }
    [ZONE_PINES, ZONE_RUINS, ZONE_BONEFIELDS, ZONE_GLACIER, WORLD_R].forEach(function (r, i) { c.beginPath(); c.arc(cx, cy, r * sc, 0, TAU); c.strokeStyle = ['rgba(143,200,255,.55)', 'rgba(183,162,255,.6)', 'rgba(255,208,138,.6)', 'rgba(181,140,255,.7)', 'rgba(220,235,255,.65)'][i]; c.lineWidth = i === 4 ? 4 : 2.2; c.stroke(); });
    for (var s = 0; s < 170; s++) { var a = (s * 2.399) % TAU, rr = Math.sqrt((s + 0.5) / 170) * WORLD_R * sc; c.fillStyle = 'rgba(255,255,255,' + (0.04 + (s % 3) * 0.025) + ')'; c.beginPath(); c.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 2 + (s % 3) * 1.5, 0, TAU); c.fill(); }
    c.beginPath(); c.arc(mx(0), my(0), 9, 0, TAU); c.fillStyle = '#ff9d3b'; c.fill(); c.strokeStyle = '#fff3d6'; c.lineWidth = 2.5; c.stroke();
    c.font = '800 12px system-ui, sans-serif'; c.fillStyle = '#ffe2b3'; c.fillText(T('Camp'), 0 + mx(0), my(0) + 24);
    var pm = ensureProfileMap();
    POIS.forEach(function (p, pi) {
      if (!poiKnown(p)) return; var x = mx(p.x), y = my(p.z), disc = !!pm.pois[p.id], col = p.color || '#ffffff';
      c.save(); if (!disc) c.globalAlpha = 0.6;
      c.beginPath(); c.arc(x, y, p.major ? 10 : 7.5, 0, TAU); c.fillStyle = 'rgba(6,12,22,.85)'; c.fill(); c.strokeStyle = col; c.lineWidth = 2.6; c.stroke();
      c.beginPath(); c.arc(x, y, p.major ? 4.2 : 3, 0, TAU); c.fillStyle = col; c.fill();
      if (p.type === 'spring') { c.strokeStyle = 'rgba(140,240,255,.5)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, 14, 0, TAU); c.stroke(); }
      var ly = p.major ? 27 : (pi % 2 ? -14 : 21), lbl = T(p.name);
      c.font = (p.major ? '800 12px' : '700 10.5px') + ' system-ui, sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 3.2; c.strokeStyle = 'rgba(4,10,18,.92)'; c.strokeText(lbl, x, y + ly);
      c.fillStyle = disc ? '#f4fbff' : '#9fb9cf'; c.fillText(lbl, x, y + ly);
      c.restore();
    });
    var b = fogBytes();
    for (var gz = 0; gz < MAP_GRID; gz++) for (var gx = 0; gx < MAP_GRID; gx++) {
      var wx = -MAP_HALF + (gx + 0.5) * MAP_CELL, wz = -MAP_HALF + (gz + 0.5) * MAP_CELL; if (wx * wx + wz * wz > (WORLD_R + 30) * (WORLD_R + 30)) continue;
      if (b[gz * MAP_GRID + gx]) continue; c.fillStyle = 'rgba(4,9,17,.86)'; c.fillRect(mx(-MAP_HALF + gx * MAP_CELL) - 0.5, my(-MAP_HALF + gz * MAP_CELL) - 0.5, MAP_CELL * sc + 1, MAP_CELL * sc + 1);
    }
    c.save(); c.beginPath(); c.rect(0, 0, W, H); c.arc(cx, cy, (WORLD_R + 30) * sc, 0, TAU, true); c.fillStyle = 'rgba(3,7,14,.92)'; c.fill('evenodd'); c.restore();
    // zone borders & names stay legible above the fog of war so the shape of the world is always clear
    [ZONE_PINES, ZONE_RUINS, ZONE_BONEFIELDS, ZONE_GLACIER].forEach(function (r, i) { c.beginPath(); c.arc(cx, cy, r * sc, 0, TAU); c.strokeStyle = ['rgba(143,200,255,.38)', 'rgba(183,162,255,.42)', 'rgba(255,208,138,.42)', 'rgba(181,140,255,.48)'][i]; c.lineWidth = 1.8; c.stroke(); });
    c.textAlign = 'center'; c.font = '800 13px system-ui, sans-serif'; c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = 'rgba(3,8,16,.85)';
    ZONES.forEach(function (z) { var lo = z.id === 1 ? 0 : ZONES[z.id - 2].maxR, mid = (lo + z.maxR) / 2, zn = T(z.name).toUpperCase(); c.save(); c.translate(mx(0), my(-mid)); c.strokeText(zn, 0, 0); c.fillStyle = 'rgba(225,240,255,.62)'; c.fillText(zn, 0, 0); c.restore(); });
    c.save(); c.translate(mx(player.x), my(player.z)); c.rotate(player.yaw); c.fillStyle = '#ffffff'; c.strokeStyle = '#08131f'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 12); c.lineTo(8, -8); c.lineTo(0, -3.5); c.lineTo(-8, -8); c.closePath(); c.fill(); c.stroke(); c.restore();
    c.fillStyle = 'rgba(230,244,255,.85)'; c.font = '900 17px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('N', cx, 24); c.beginPath(); c.moveTo(cx, 32); c.lineTo(cx - 6, 44); c.lineTo(cx + 6, 44); c.closePath(); c.fillStyle = 'rgba(230,244,255,.6)'; c.fill();
    var pct = exploredPct();
    setText('map-pct', pct + '%'); setText('map-poi-count', discoveredCount() + ' / ' + POIS.length); setText('map-dist', Math.round(Math.hypot(player.x, player.z)) + ' m');
    var list = $('map-list');
    if (list) {
      var rows = '', hidden = 0;
      POIS.forEach(function (p) {
        var disc = !!pm.pois[p.id]; if (!disc) { hidden++; return; }
        var dx = p.x - player.x, dz = p.z - player.z, dist = Math.round(Math.hypot(dx, dz));
        rows += '<div class="map-poi-row"><img src="assets/ui/' + (p.icon || 'ui_map') + '.svg" alt=""><span>' + escHtml(T(p.name)) + '</span><em>' + dist + ' m · ' + dirLabel(dx, dz) + '</em></div>';
      });
      if (hidden > 0) rows += '<div class="map-poi-row unknown"><img src="assets/ui/ui_compass.svg" alt=""><span>' + hidden + ' ' + T('undiscovered landmarks') + '</span><em>' + T('Explore to reveal') + '</em></div>';
      list.innerHTML = rows;
    }
    var sub = $('map-sub'); if (sub) sub.textContent = lang === 'vi' ? ('Frostwilds · đã khám phá ' + pct + '% · ' + discoveredCount() + '/' + POIS.length + ' địa danh') : ('Frostwilds · ' + pct + '% explored · ' + discoveredCount() + '/' + POIS.length + ' landmarks');
  }

  /* ----- Survival Journal (chained quests with rewards) ----- */
  function ownedWeaponCount() { var c = 0; for (var k in state.weapons) if (state.weapons[k]) c++; return c; }
  var QUESTS = [
    { id: 'first_hunt', title: 'First Hunt', desc: 'Hunt 3 wild animals.', reward: { wood: 6, stone: 4 }, prog: function () { return [Math.min(3, state.ctr.hunt || 0), 3]; } },
    { id: 'bonecraft', title: 'Bonecraft', desc: 'Craft a Bone Club at the workshop (B).', reward: { bone: 3, fur: 2 }, prog: function () { return [ownGear('bone_club') ? 1 : 0, 1]; } },
    { id: 'totem', title: 'Spirit Ward', desc: 'Build a Bone Totem to keep predators at bay.', reward: { antler: 1, stone: 8 }, prog: function () { return [Math.min(1, countBuildings('bone_totem')), 1]; } },
    { id: 'disc', title: 'Trailblazer', desc: 'Discover 3 landmarks in the Frostwilds.', reward: { iron: 3, cooked: 1 }, prog: function () { return [Math.min(3, state.ctr.disc || 0), 3]; } },
    { id: 'huntkit', title: "Hunter's Kit", desc: 'Craft a Bone Spear or a Bone Bow.', reward: { fur: 2, bone: 3 }, prog: function () { return [(ownGear('bone_spear') || ownGear('bone_bow')) ? 1 : 0, 1]; } },
    { id: 'camp', title: 'A Real Camp', desc: 'Have 4 buildings standing at once.', reward: { stone: 10, iron: 2 }, prog: function () { return [Math.min(4, buildings.length), 4]; } },
    { id: 'spring', title: 'Rest & Recover', desc: 'Soak in a geothermal hot spring.', reward: { cooked: 1, wood: 8 }, prog: function () { return [state.ctr.spring ? 1 : 0, 1]; } },
    { id: 'trio', title: 'Thaw the Trio', desc: 'Thaw Mitts, Bran and Lyra from the ice.', reward: { iron: 5, crystal: 2 }, prog: function () { return [(state.thawed ? 1 : 0) + (state.branThawed ? 1 : 0) + (state.lyraThawed ? 1 : 0), 3]; } },
    { id: 'golems', title: 'Deep Freeze', desc: 'Defeat 2 Frost Golems in the outer ruins.', reward: { crystal: 3, bone: 4 }, prog: function () { return [Math.min(2, state.ctr.golem || 0), 2]; } },
    { id: 'apex', title: 'Apex Predator', desc: 'Defeat a Dire Wolf, an Ironhide Boar and a Cave Bear.', reward: { fang: 2, iron: 4 }, prog: function () { var e = state.ctr.elites || {}; return [(e.direwolf ? 1 : 0) + (e.ironboar ? 1 : 0) + (e.cavebear ? 1 : 0), 3]; } },
    { id: 'artisan', title: 'Bone Artisan', desc: 'Craft the Antler War Scythe or the Wolf-Fang Blade.', reward: { antler: 2, fang: 1 }, prog: function () { return [(ownGear('antler_scythe') || ownGear('fang_blade')) ? 1 : 0, 1]; } },
    { id: 'star_metal', title: 'Star Metal', desc: 'Forge Sun Shard #3 at a Forge.', reward: { crystal: 3, iron: 4 }, prog: function () { return [state.forgeShard ? 1 : 0, 1]; } },
    { id: 'bonegrave', title: 'Into the Bonefields', desc: 'Discover the Bone Graveyard beyond 470 m.', reward: { bone: 6, fur: 2 }, prog: function () { return [loadPois().bonegrave ? 1 : 0, 1]; } },
    { id: 'aurora', title: 'Call of the Aurora', desc: 'Find and attune the Aurora Spire beyond 620 m.', reward: { crystal: 4, fang: 2 }, prog: function () { return [state.auroraBlessing ? 1 : 0, 1]; } },
    { id: 'maul', title: 'Crown of Bone', desc: 'Craft the Bear Bone Maul.', reward: { crystal: 2, cooked: 2 }, prog: function () { return [ownGear('bear_maul') ? 1 : 0, 1]; } },
    { id: 'beacon', title: 'Sun Beacon', desc: 'Raise the Sun Beacon with 3 Sun Shards.', reward: { cooked: 2, crystal: 2 }, prog: function () { return [Math.min(1, countBuildings('sun_beacon')), 1]; } },
    { id: 'winter', title: 'Break the Endless Winter', desc: 'Defeat the Frost Monarch in the Final Siege.', reward: {}, prog: function () { return [state.victory ? 1 : 0, 1]; } }
  ];
  function giveReward(r) { if (!r) return; for (var k in r) { if (k === 'shards') state.shards = Math.min(3, (state.shards || 0) + r[k]); else state[k] = (state[k] || 0) + r[k]; } }
  function updateQuestUI() {
    if (!state.started || state.over) return;
    for (var guard = 0; guard < 4; guard++) {
      var qi = state.questIdx || 0; if (qi >= QUESTS.length) break;
      var q = QUESTS[qi], pr = q.prog(); if (pr[0] < pr[1]) break;
      state.questIdx = qi + 1;
      if (q.reward && Object.keys(q.reward).length) { giveReward(q.reward); var rt = costText(q.reward); toast('Journal · ' + q.title + ' complete! +' + rt, 'success'); spawnFloatText(player.x, (terrainH(player.x, player.z) || 0) + 2.9, player.z, 'Journal +' + rt, 'dmg-shard'); sfx.shard(); }
      else toast('Journal · ' + q.title + ' complete!', 'success');
      var qb = $('qt-quest'); if (qb) { qb.classList.remove('flash'); void qb.offsetWidth; qb.classList.add('flash'); }
      saveGame();
    }
    var si = Math.min(state.questIdx || 0, QUESTS.length - 1), sq = QUESTS[si], spr = sq.prog(), cur = Math.min(spr[0], spr[1]), need = spr[1];
    setText('qt-quest-count', T('Quest') + ' ' + (si + 1) + '/' + QUESTS.length);
    setText('qt-quest-title', T(sq.title)); setText('qt-quest-prog', cur + ' / ' + need);
    setBar('qt-quest-bar', need ? cur / need * 100 : 100);
    setText('qt-quest-reward', sq.reward && Object.keys(sq.reward).length ? T('Reward') + ': ' + costText(sq.reward) : T('Final battle'));
    var qb2 = $('qt-quest'); if (qb2) qb2.title = T(sq.desc);
  }

  function upgradeCampfire() {
    if (!bobTemplates.campfire || fireGroup.userData.bobModel) return;
    var glb = cloneBobModel('campfire'); if (!glb) return;
    fireBase.visible = false; // keep dynamic flames, glow sprite and the camp PointLight
    glb.root.position.y = 0.01; fireGroup.add(glb.root); fireGroup.userData.bobModel = glb.root;
    // Align stylized chimney flames & warm glow with the tall Frost Land furnace chimney stack
    flames.position.y = 4.08;
    fireGlow.position.y = 4.45;
    fireLight.position.set(0, 2.8, 0);
  }
  function attachBuildingBob(b, mesh) {
    var key = b.type; if (!bobTemplates[key] || mesh.userData.bobModel) return;
    var glb = cloneBobModel(key); if (!glb) return;
    if (mesh.userData.base) mesh.userData.base.visible = false;
    mesh.add(glb.root); mesh.userData.bobModel = glb.root; b.glb = glb;
    // Keep the procedural effect anchors (flames, glow sprites, warm lights) aligned with the GLB silhouette.
    if (key === 'brazier' && mesh.userData.flames) mesh.userData.flames.position.y = 1.42;
    else if (key === 'cabin' && mesh.userData.glow) { mesh.userData.glow.position.set(0.8, 1.95, 2.55); if (mesh.userData.light) mesh.userData.light.position.set(0.4, 2.7, 2.75); }
    else if (key === 'watchtower') { if (mesh.userData.lamp) mesh.userData.lamp.position.set(0, 4.3, 1.2); if (mesh.userData.light) mesh.userData.light.position.set(0, 4.45, 1.3); }
    else if (key === 'flame_tower') { var fu = mesh.userData; if (fu.flames) fu.flames.position.y = 5.15; if (fu.glow) fu.glow.position.y = 5.55; if (fu.light) fu.light.position.y = 5.75; fu.muzzleY = 5.45; }
    else if (key === 'forge') { var fo = mesh.userData; if (fo.glow) fo.glow.position.set(0, 1.55, 1.35); if (fo.light) fo.light.position.set(0, 2.2, 1.6); }
    else if (key === 'sun_beacon') { var su = mesh.userData; if (su.orb) { su.orbY = 5.25; su.orb.position.y = 5.25; } if (su.glow) su.glow.position.y = 5.2; if (su.light) su.light.position.y = 5.5; }
  }
  function upgradeBuildings(key) {
    if (!bobTemplates[key]) return;
    for (var i = 0; i < buildings.length; i++) if (buildings[i].type === key) attachBuildingBob(buildings[i], buildings[i].mesh);
  }
  function upgradeDude() {
    if (dude.glb || !bobTemplates.dude) { upgradeDude2(); return; }
    var glb = cloneBobModel('dude'); if (!glb) return;
    releaseRig(dude.rig, dude.root);
    glb.root.position.y = 0; dude.root.add(glb.root); dude.rig = glb.root; dude.glb = glb;
    glb.root.traverse(function (o) { if (!dude.handBone && o.isBone && o.name === 'hand_r') dude.handBone = o; });
    initWeaponModels(); refreshWeaponUI();
    upgradeDude2();
  }
  function upgradeMitts() {
    if (!bobTemplates.mitts) return;
    if (!mitts.glb) {
      var glb = cloneBobModel('mitts');
      if (glb) { releaseRig(mitts.rig, mitts.root); mitts.root.add(glb.root); mitts.rig = glb.root; mitts.glb = glb; }
    }
    if (!miniMitts.glb) { // frozen Mitts inside the crystal
      var mg = cloneBobModel('mitts');
      if (mg) { releaseRig(miniMitts.rig, miniMitts.root); miniMitts.root.add(mg.root); miniMitts.rig = mg.root; miniMitts.glb = mg; }
    }
  }
  function upgradeCompanion(comp, mini, key) {
    if (!bobTemplates[key]) return;
    if (comp && !comp.glb) { var glb = cloneBobModel(key); if (glb) { releaseRig(comp.rig, comp.root); comp.root.add(glb.root); comp.rig = glb.root; comp.glb = glb; } }
    if (mini && !mini.glb) { var mg = cloneBobModel(key); if (mg) { releaseRig(mini.rig, mini.root); mini.root.add(mg.root); mini.rig = mg.root; mini.glb = mg; } }
  }
  function upgradeShrine() {
    if (!bobTemplates.sun_beacon || shrine.mesh.userData.bobModel) return; var glb = cloneBobModel('sun_beacon'); if (!glb) return;
    var ud = shrine.mesh.userData; ud.base.visible = false; glb.root.position.y = 0.02; shrine.mesh.add(glb.root); shrine.mesh.userData.bobModel = glb.root;
    shrine.orbY = 5.25; ud.orb.position.y = shrine.orbY; ud.glow.position.y = 5.2; ud.light.position.y = 5.45;
  }
  function upgradeRuins() {
    if (!bobTemplates.stone_wall) return;
    for (var i = 0; i < ruins.length; i++) {
      var r = ruins[i]; if (r.glb) continue; var glb = cloneBobModel('stone_wall'); if (!glb) continue;
      bobReplaceChildren(r.group, glb.root, r.keep); r.glb = glb; r.group.userData.bobModel = glb.root;
    }
  }
  function attachEnemyBob(e) {
    var key = e.modelKey || e.kind; if (e.model.glb || !bobTemplates[key]) return false;
    var glb = cloneBobModel(key, { scale: e.modelScale || (BOB_MODELS[key] && BOB_MODELS[key].scale) || 1 }); if (!glb) return false;
    releaseRig(e.model.rig, e.model.root); // alpha keeps its aura light & glow sprite (attached to root, not the rig)
    e.model.root.add(glb.root); e.model.root.position.y = terrainH(e.x, e.z);
    e.model.rig = glb.root; e.model.glb = glb; e.anim = 0;
    glb.playClip('idle', 1, 0); setBobFlash(glb, e.flash || 0);
    return true;
  }
  function upgradeEnemies(key) {
    if (!bobTemplates[key]) return;
    for (var i = 0; i < entities.length; i++) if ((entities[i].modelKey || entities[i].kind) === key) attachEnemyBob(entities[i]);
  }
  function upgradeBobCategory(key) {
    switch (key) {
      case 'campfire': upgradeCampfire(); break;
      case 'cabin': case 'watchtower': case 'brazier': case 'fence': case 'flame_tower': case 'forge': upgradeBuildings(key); break;
      case 'dude': upgradeDude(); break;
      case 'mitts': upgradeMitts(); break;
      case 'frost_golem': case 'frost_monarch': upgradeEnemies(key); break;
      case 'bran': upgradeCompanion(bran, miniBran, 'bran'); break;
      case 'lyra': upgradeCompanion(lyra, miniLyra, 'lyra'); break;
      case 'sun_beacon': upgradeShrine(); upgradeBuildings('sun_beacon'); break; // Ancient Shrine + player-built Sun Beacons
      case 'stone_wall': upgradeRuins(); upgradeBuildings('stone_wall'); break; // Frostpeak ruins + player-built Stone Walls
      default: if (BOB_MODELS[key] && BOB_MODELS[key].animal) upgradeEnemies(key);
    }
  }
  function updateBobMixers(dt) {
    var i, m;
    if (dude.glb && dude.glb.mixer) dude.glb.mixer.update(dt);
    if (mitts.glb && mitts.glb.mixer) mitts.glb.mixer.update(dt);
    if (miniMitts.glb && miniMitts.glb.mixer) miniMitts.glb.mixer.update(dt);
    if (bran.glb && bran.glb.mixer) bran.glb.mixer.update(dt);
    if (miniBran.glb && miniBran.glb.mixer) miniBran.glb.mixer.update(dt);
    if (lyra.glb && lyra.glb.mixer) lyra.glb.mixer.update(dt);
    if (miniLyra.glb && miniLyra.glb.mixer) miniLyra.glb.mixer.update(dt);
    var px = player.x, pz = player.z;
    for (i = 0; i < entities.length; i++) { var e = entities[i]; m = e.model.glb; if (m && m.mixer) { var dx = e.x - px, dz = e.z - pz; if (dx * dx + dz * dz < 180 * 180) m.mixer.update(dt); } } // skip animating far-away wildlife
  }

  /* ---------------------------------------------------------------- Game state & DOM helpers */
  var state = { started: false, over: false, paused: false, t: 0, clock: 8, tod: 8, day: 1, isNight: false, wasNight: false, bloodMoon: false, bloodClass: false, blizzard: false, aurora: false, weather: 'clear', hp: 100, warmth: 100, hunger: 100, wood: 0, stone: 0, meat: 0, cooked: 0, bait: 1, goldfish: 0, iron: 0, crystal: 0, shards: 0, ironAxe: false, furCoat: false, frostAxe: false, frostArmor: false, forgeShard: false, shardAlpha: false, fireLevel: 1, fuel: 62, fireLit: true, thawed: false, branThawed: false, lyraThawed: false, iframe: 0, target: null, targetKind: '', victory: false, endless: false, siege: false, siegeStarted: false, diff: 'standard', goldfishCharm: false, reviveUsed: false, duskDay: 0, mode: 'full', siegeDay: 30, weatherShift: 0, dailyDate: '', fur: 0, wolfCloak: false, bearCloak: false, coop: false, tutStep: 0, tutMove: 0, tutWood: 0, tutStoke: 0, bone: 0, antler: 0, fang: 0, weapon: '', weapons: {}, questIdx: 0, ctr: { hunt: 0, golem: 0, elites: {}, disc: 0, caches: 0, spring: 0, alpha: 0 }, guards: {}, auroraBlessing: false, springNear: false }; var FIRE_MAX = [0, 100, 160, 230, 320, 420], FIRE_WARM = [0, 6.2, 8.2, 10.2, 12.5, 15], FIRE_DRAIN = [0, 0.5, 0.62, 0.74, 0.9, 0.82], FIRE_NAMES = ['', 'Ember', 'Campfire', 'Bonfire', 'Beacon', 'Sunfire'], UP_COST = [null, { wood: 6, stone: 3 }, { wood: 12, stone: 8 }, { wood: 18, stone: 14 }, { wood: 24, stone: 18 }, null]; var DAY_LEN = 95, NIGHT_LEN = 65, CYCLE = DAY_LEN + NIGHT_LEN; var clearRadius = function () { return 5.8 + (state.fireLevel - 1) * 1.32; }, maxWarmth = function () { return (state.furCoat ? 125 : 100) + (state.goldfishCharm ? 20 : 0) + (state.auroraBlessing ? 15 : 0); };
  function setText(id, v) { var e = $(id); if (e && e.textContent !== String(v)) e.textContent = v; } function setBar(id, v) { var e = $(id); if (e) e.style.width = clamp(v, 0, 100) + '%'; } function toast(msg, type) { var c = $('toast-container'); if (!c) return; var d = doc.createElement('div'); d.className = 'toast ' + (type || ''); d.textContent = trDyn(msg); c.appendChild(d); while (c.children.length > 4) c.removeChild(c.firstChild); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 3000); } function canAfford(c) { c = c || {}; return state.wood >= (c.wood || 0) && state.stone >= (c.stone || 0) && state.iron >= (c.iron || 0) && state.crystal >= (c.crystal || 0) && state.shards >= (c.shards || 0) && state.goldfish >= (c.goldfish || 0) && state.fur >= (c.fur || 0) && state.bone >= (c.bone || 0) && state.antler >= (c.antler || 0) && state.fang >= (c.fang || 0); } function pay(c) { c = c || {}; state.wood -= (c.wood || 0); state.stone -= (c.stone || 0); state.iron -= (c.iron || 0); state.crystal -= (c.crystal || 0); state.goldfish = Math.max(0, state.goldfish - (c.goldfish || 0)); state.fur = Math.max(0, state.fur - (c.fur || 0)); state.bone = Math.max(0, state.bone - (c.bone || 0)); state.antler = Math.max(0, state.antler - (c.antler || 0)); state.fang = Math.max(0, state.fang - (c.fang || 0)); state.shards = Math.max(0, state.shards - (c.shards || 0)); }
  function costText(c) { var a = []; if (c.wood) a.push(c.wood + ' ' + T('wood')); if (c.stone) a.push(c.stone + ' ' + T('stone')); if (c.iron) a.push(c.iron + ' ' + T('iron')); if (c.crystal) a.push(c.crystal + ' ' + T('crystal')); if (c.shards) a.push(c.shards + ' ' + T('Sun Shards')); if (c.goldfish) a.push(c.goldfish + ' ' + T('goldfish')); if (c.fur) a.push(c.fur + ' ' + T('fur')); if (c.bone) a.push(c.bone + ' ' + T('bone')); if (c.antler) a.push(c.antler + ' ' + T('antler')); if (c.fang) a.push(c.fang + ' ' + T('fang')); return a.join(', '); }
  var WEAPON_KEYS_TOTAL = 6;
  function ownGear(k) { return k === 'iron_axe' ? state.ironAxe : k === 'fur_coat' ? state.furCoat : k === 'frost_axe' ? state.frostAxe : k === 'frost_armor' ? state.frostArmor : k === 'flamethrower' ? state.flamethrower : k === 'forge_shard' ? state.forgeShard : k === 'goldfish_charm' ? state.goldfishCharm : k === 'wolf_cloak' ? state.wolfCloak : k === 'bear_cloak' ? state.bearCloak : !!(state.weapons && state.weapons[k]); }
  function hasForge() { for (var i = 0; i < buildings.length; i++) if (buildings[i].type === 'forge') return true; return false; }
  function countBuildings(type) { var n = 0; for (var i = 0; i < buildings.length; i++) if (buildings[i].type === type) n++; return n; }
  function weaponDef() { return (state.weapon && WEAPONS[state.weapon]) ? WEAPONS[state.weapon] : null; }
  function combatDmg() { var wd = weaponDef(); if (wd) return wd.dmg; return state.frostAxe ? 34 : state.ironAxe ? 22 : 12; }

  /* ---------------------------------------------------------------- Difficulty modes, profile (trophies / records / bestiary) & graphics quality */
  var DIFFS = {
    cozy: { id: 'cozy', name: 'Cozy', cold: 0.75, dmg: 0.75, hp: 0.85, hunger: 0.85 },
    standard: { id: 'standard', name: 'Standard', cold: 1, dmg: 1, hp: 1, hunger: 1 },
    frostbound: { id: 'frostbound', name: 'Frostbound', cold: 1.25, dmg: 1.25, hp: 1.2, hunger: 1.1 }
  };
  function diff() { return DIFFS[state.diff] || DIFFS.standard; }
  var PROFILE_KEY = 'dvw_3d_profile_v1', profile = null;
  function defaultProfile() { return { v: 1, name: 'Survivor', tutorialDone: false, ach: {}, kills: {}, records: { runs: 0, wins: 0, deaths: 0, bestWinDay: 0, fastestWinClock: 0, endlessBestDay: 0, expWins: 0, daily: {}, runsLog: [] }, stats: { goldfish: 0, trades: 0, fur: 0, coopRuns: 0, bone: 0, antler: 0, fang: 0 }, map: { cells: '', pois: {}, revealed: false }, skin: 'classic', skins: { classic: true } }; }
  function loadProfile() {
    profile = defaultProfile();
    try {
      var raw = window.localStorage ? window.localStorage.getItem(PROFILE_KEY) : null; if (!raw) return;
      var d = JSON.parse(raw); if (!d || typeof d !== 'object') return;
      if (d.ach && typeof d.ach === 'object') profile.ach = d.ach;
      if (d.kills && typeof d.kills === 'object') profile.kills = d.kills;
      if (d.records && typeof d.records === 'object') for (var k in profile.records) if (typeof d.records[k] === 'number' && isFinite(d.records[k])) profile.records[k] = d.records[k];
      if (d.records && d.records.daily && typeof d.records.daily === 'object') { profile.records.daily = {}; for (var dk in d.records.daily) { var dv = d.records.daily[dk]; if (dv && typeof dv.day === 'number' && typeof dv.clock === 'number' && /^\d{4}-\d{2}-\d{2}$/.test(dk)) profile.records.daily[dk] = { day: dv.day, clock: dv.clock }; } }
      if (typeof d.name === 'string' && d.name.trim()) profile.name = d.name.trim().slice(0, 16);
      if (d.tutorialDone) profile.tutorialDone = true;
      if (d.records && Array.isArray(d.records.runsLog)) { profile.records.runsLog = d.records.runsLog.filter(function (r) { return r && typeof r.d === 'number' && typeof r.c === 'number'; }).slice(0, 20); }
      if (d.stats && typeof d.stats === 'object') for (var k2 in profile.stats) if (typeof d.stats[k2] === 'number' && isFinite(d.stats[k2])) profile.stats[k2] = d.stats[k2];
      if (d.skins && typeof d.skins === 'object') { for (var sk in d.skins) if (d.skins[sk]) profile.skins[sk] = true; }
      profile.skins.classic = true;
      if (typeof d.skin === 'string' && profile.skins[d.skin]) profile.skin = d.skin;
      if (d.map && typeof d.map === 'object') { profile.map.revealed = !!d.map.revealed; if (typeof d.map.cells === 'string') profile.map.cells = d.map.cells.slice(0, 16000); if (d.map.pois && typeof d.map.pois === 'object') for (var pk in d.map.pois) if (d.map.pois[pk]) profile.map.pois[pk] = d.map.pois[pk]; }
      _fogBuf = null;
    } catch (e) { }
  }
  function saveProfile() { try { if (profile && window.localStorage) window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch (e) { } }
  var ACHIEVEMENTS = [
    { id: 'first_flame', name: 'First Flame', desc: 'Thaw Mitts from the glowing ice near camp.', icon: 'stat_warmth' },
    { id: 'not_alone', name: 'Not Alone', desc: 'Thaw all three friends: Mitts, Bran and Lyra.', icon: 'ui_crown' },
    { id: 'first_camp', name: 'Homesteader', desc: 'Have 6 buildings standing at once.', icon: 'build_cabin' },
    { id: 'master_builder', name: 'Master Builder', desc: 'Have 10 buildings standing at once.', icon: 'build_watchtower' },
    { id: 'firekeeper', name: 'Firekeeper', desc: 'Upgrade the campfire to Lv 5 (Sunfire).', icon: 'stat_campfire' },
    { id: 'first_blood', name: 'First Blood', desc: 'Defeat the Blood Alpha on a Blood Moon night.', icon: 'ui_skull' },
    { id: 'golem_slayer', name: 'Golem Breaker', desc: 'Defeat a Frost Golem in Frostpeak Ruins.', icon: 'build_frost_armor' },
    { id: 'shard_collector', name: 'Shard Collector', desc: 'Hold all 3 Sun Shards at once.', icon: 'res_shard' },
    { id: 'forged', name: 'Forged in Frost', desc: 'Craft the Forge Sun Shard at your Forge.', icon: 'build_forge_shard' },
    { id: 'angler', name: 'Golden Angler', desc: 'Catch 3 goldfish across your journeys.', icon: 'res_goldfish' },
    { id: 'fair_trade', name: 'Fair Trade', desc: 'Trade with the Wandering Trader.', icon: 'res_iron' },
    { id: 'tier3', name: 'Frostbound Arsenal', desc: 'Own the Frost Axe, Frost Armor and Flamethrower.', icon: 'build_frost_axe' },
    { id: 'winter_breaker', name: 'Winter Is Broken', desc: 'Defeat the Frost Monarch.', icon: 'wx_victory' },
    { id: 'speedrunner', name: 'Early Thaw', desc: 'Defeat the Frost Monarch on or before Day 10.', icon: 'ui_restart' },
    { id: 'cozy_win', name: 'Fireside Story', desc: 'Break the endless winter on Cozy difficulty.', icon: 'ui_book' },
    { id: 'frostbound_win', name: 'Frostbound Legend', desc: 'Break the endless winter on Frostbound difficulty.', icon: 'build_frost_armor' },
    { id: 'endless_legend', name: 'Evergreen', desc: 'Reach Day 40 in Endless mode.', icon: 'ui_snowflake' },
    { id: 'expedition_leader', name: 'Expedition Leader', desc: 'Break the endless winter in a 10-day Expedition.', icon: 'ui_restart' },
    { id: 'daily_dare', name: 'Daily Dare', desc: 'Win a Daily Sprint.', icon: 'wx_day' },
    { id: 'stylish', name: 'Camp Fashionista', desc: 'Equip a wardrobe cape & banner bought with goldfish.', icon: 'ui_wardrobe' },
    { id: 'pelter', name: 'Pelt Hunter', desc: 'Collect 12 fur across your journeys.', icon: 'res_fur' },
    { id: 'fur_couture', name: 'Fur Couture', desc: 'Craft both the Wolf Fur Cloak and the Bear Fur Mantle.', icon: 'build_bear_cloak' },
    { id: 'coop_pals', name: 'Better Together', desc: 'Start a journey in local 2P co-op.', icon: 'act_use' },
    { id: 'bone_carver', name: 'Bone Carver', desc: 'Craft your first bonecraft weapon.', icon: 'build_bone_club' },
    { id: 'bonewright', name: 'Bonewright', desc: 'Own all six bonecraft weapons in one journey.', icon: 'build_bear_maul' },
    { id: 'totem_ward', name: 'Spirit Warden', desc: 'Raise a Bone Totem at your camp.', icon: 'build_bone_totem' },
    { id: 'elite_hunter', name: 'Apex Hunter', desc: 'Defeat a Dire Wolf, Ironhide Boar, Frost Stag, Cave Bear and Ember Fox.', icon: 'ui_skull' },
    { id: 'pathfinder', name: 'Pathfinder', desc: 'Discover 10 landmarks across the Frostwilds.', icon: 'ui_map' },
    { id: 'cartographer', name: 'Cartographer', desc: 'Explore 50% of the Frostwilds.', icon: 'ui_compass' },
    { id: 'spring_rest', name: 'Thermal Therapy', desc: 'Soak in a geothermal hot spring.', icon: 'zone_aurora' }
  ];
  var BESTIARY = [
    { kind: 'rabbit', name: 'Snow Rabbit', icon: 'ui_snowflake', desc: 'Frisky snowshoe hare. Yields 1 raw meat and often bait.' },
    { kind: 'fox', name: 'Red Fox', icon: 'act_sprint', desc: 'Skittish scavenger. Drops bait and sometimes a goldfish.' },
    { kind: 'deer', name: 'Deer', icon: 'res_meat', desc: 'Gentle grazer of the clearings. A fine source of 3 raw meat.' },
    { kind: 'boar', name: 'Wild Boar', icon: 'act_strike', desc: 'Territorial tusker. Charges anyone who steps too close — 3 meat.' },
    { kind: 'wolf', name: 'Frost Wolf', icon: 'zone_pines', desc: 'Night hunter that packs up as the days grow colder.' },
    { kind: 'bear', name: 'Snow Bear', icon: 'build_fur_coat', desc: 'Heavy bruiser — slow, but its paws hit like an avalanche.' },
    { kind: 'golem', name: 'Frost Golem', icon: 'zone_ruins', desc: 'Ice-clad brute patrolling Frostpeak Ruins from Day 13. Telegraphed slam.' },
    { kind: 'alpha', name: 'Blood Alpha', icon: 'wx_blood', desc: 'Frenzied pack leader of the Blood Moon. Drops Sun Shard #1.' },
    { kind: 'monarch', name: 'Frost Monarch', icon: 'ui_crown', desc: 'The ice king behind the endless winter. Three phases — mind the frost nova.' },
    { kind: 'direwolf', name: 'Dire Wolf', icon: 'build_wolf_cloak', desc: 'Elite black wolf of the outer rings. Leads the night packs; yields 2 fur, 3 bone and 1 fang.' },
    { kind: 'ironboar', name: 'Ironhide Boar', icon: 'res_iron', desc: 'Armoured boar of the Bonefields. Charges trespassers; drops 4 bone, 2 iron and a chance of fang.' },
    { kind: 'froststag', name: 'Frost Stag', icon: 'res_antler', desc: 'Rare pale stag of the outer rings. The finest source of antlers — yields 2 with 5 raw meat.' },
    { kind: 'cavebear', name: 'Cave Bear', icon: 'build_bear_maul', desc: 'Towering bear of the Bonefields and Glacier. Slow, brutal slams — yields 6 bone, 2 fang and 4 fur.' },
    { kind: 'emberfox', name: 'Ember Fox', icon: 'res_fang', desc: 'Rare ember-coated fox. Quick and skittish; drops fur, bone, a fang and often a goldfish.' }
  ];
  function achCount() { var c = 0; if (profile) for (var k in profile.ach) if (profile.ach[k]) c++; return c; }
  function unlockAch(id) {
    if (!profile || profile.ach[id]) return false;
    profile.ach[id] = Date.now(); saveProfile();
    var a = null; for (var i = 0; i < ACHIEVEMENTS.length; i++) if (ACHIEVEMENTS[i].id === id) a = ACHIEVEMENTS[i];
    if (a && ((state.started && !state.over) || state.victory)) { toast((lang === 'vi' ? 'Mở khoá thành tựu: ' : 'Trophy unlocked: ') + T(a.name), 'ach'); sfx.shard(); }
    if (albumOpen()) renderAlbum();
    return true;
  }
  function checkAchievements() {
    if (!profile) return;
    if (state.thawed) unlockAch('first_flame');
    if (state.thawed && state.branThawed && state.lyraThawed) unlockAch('not_alone');
    if (buildings.length >= 6) unlockAch('first_camp');
    if (buildings.length >= 10) unlockAch('master_builder');
    if (state.fireLit && state.fireLevel >= 5) unlockAch('firekeeper');
    if (state.shards >= 3) unlockAch('shard_collector');
    if (state.frostAxe && state.frostArmor && state.flamethrower) unlockAch('tier3');
    if (state.forgeShard) unlockAch('forged');
    if (profile.kills.alpha) unlockAch('first_blood');
    if (profile.kills.golem) unlockAch('golem_slayer');
    if (profile.stats.goldfish >= 3) unlockAch('angler');
    if (profile.stats.trades >= 1) unlockAch('fair_trade');
    if (profile.skin && profile.skin !== 'classic' && profile.skins && profile.skins[profile.skin]) unlockAch('stylish');
    if (state.victory) { unlockAch('winter_breaker'); if (state.day <= 10) unlockAch('speedrunner'); if (state.diff === 'cozy') unlockAch('cozy_win'); if (state.diff === 'frostbound') unlockAch('frostbound_win'); if (state.mode === 'expedition' && !state.endless) unlockAch('expedition_leader'); if (state.mode === 'daily' && !state.endless) unlockAch('daily_dare'); }
    if (state.endless && state.day >= 40) unlockAch('endless_legend');
    if (state.wolfCloak && state.bearCloak) unlockAch('fur_couture');
    if (profile.stats.fur >= 12) unlockAch('pelter');
    if (profile.stats.coopRuns >= 1) unlockAch('coop_pals');
    if (ownedWeaponCount() >= 1) unlockAch('bone_carver');
    if (ownedWeaponCount() >= WEAPON_KEYS_TOTAL) unlockAch('bonewright');
    if (buildings.length && countBuildings('bone_totem') >= 1) unlockAch('totem_ward');
    if (profile.kills.direwolf && profile.kills.ironboar && profile.kills.froststag && profile.kills.cavebear && profile.kills.emberfox) unlockAch('elite_hunter');
    if (discoveredCount() >= 10) unlockAch('pathfinder');
    if (exploredPct() >= 50) unlockAch('cartographer');
    if (state.ctr && state.ctr.spring) unlockAch('spring_rest');
    if (state.endless && state.day > profile.records.endlessBestDay) { profile.records.endlessBestDay = state.day; saveProfile(); }
  }
  var QUALITY_KEY = 'dvw_3d_quality_v1', QUALITY_SET = {
    high: { pr: 2, prCoarse: 1.5, shadow: 2048, shadowSmall: 1024, snow: 420, far: 1200, fog: 1 },
    medium: { pr: 1.25, prCoarse: 1.15, shadow: 1024, shadowSmall: 1024, snow: 300, far: 1020, fog: 0.92 },
    low: { pr: 1, prCoarse: 0.85, shadow: 512, shadowSmall: 512, snow: 170, far: 820, fog: 0.8 }
  };
  var quality = 'high', snowActive = 420;
  function qFog() { return (QUALITY_SET[quality] || QUALITY_SET.high).fog; }
  function qualityPR() { var q = QUALITY_SET[quality] || QUALITY_SET.high; var coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); return Math.min(window.devicePixelRatio || 1, coarse ? q.prCoarse : q.pr); }
  function applyQuality(q, persist) {
    if (!QUALITY_SET[q]) q = 'high'; quality = q;
    var set = QUALITY_SET[q], coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    try { renderer.setPixelRatio(qualityPR()); } catch (e) { }
    var sh = (window.innerWidth < 800 || coarse) ? set.shadowSmall : set.shadow;
    if (sun && sun.shadow) { sun.shadow.mapSize.set(sh, sh); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    if (typeof snowGeo !== 'undefined' && snowGeo) snowGeo.setDrawRange(0, Math.min(SNOW_N, set.snow));
    snowActive = Math.min(SNOW_N, set.snow);
    if (camera) { camera.far = set.far; camera.updateProjectionMatrix(); }
    if (persist !== false) { try { if (window.localStorage) window.localStorage.setItem(QUALITY_KEY, q); } catch (e) { } }
    var seg = $('quality-seg'); if (seg) for (var i = 0; i < seg.children.length; i++) { var b = seg.children[i]; b.setAttribute('aria-checked', b.getAttribute('data-q') === q ? 'true' : 'false'); }
    if (typeof onResize === 'function') onResize();
  }
  function initQuality() { var q = null; try { q = window.localStorage ? window.localStorage.getItem(QUALITY_KEY) : null; } catch (e) { } if (!QUALITY_SET[q]) q = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ? 'medium' : 'high'; applyQuality(q, false); }

  /* ---------------------------------------------------------------- Procedural Web Audio SFX */
  var actx = null, master = null, muted = false, noiseBuf = null;
  function audioResume() {
    if (!actx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { actx = new AC(); master = actx.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(actx.destination); var len = actx.sampleRate * 0.7; noiseBuf = actx.createBuffer(1, len, actx.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; } catch (e) { actx = null; return; } } if (actx.state === 'suspended') actx.resume();
  }
  function tone(freq, dur, type, vol, slideTo, delay) { if (!actx || muted) return; var t0 = actx.currentTime + (delay || 0), o = actx.createOscillator(), g = actx.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0); if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.03); }
  function noise(dur, vol, freq, delay, q) { if (!actx || muted) return; var t0 = actx.currentTime + (delay || 0), s = actx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; var f = actx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = q || 0.9; var g = actx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); s.connect(f); f.connect(g); g.connect(master); s.start(t0, Math.random() * 0.4); s.stop(t0 + dur + 0.03); }
  var sfx = {
    chop: function (p) { p = p || 1; noise(0.09, 0.28 * p, 520, 0, 1.4); tone(150, 0.1, 'triangle', 0.32 * p, 70); },
    mine: function (p) { p = p || 1; tone(1300, 0.16, 'triangle', 0.2 * p, 900); noise(0.08, 0.16 * p, 2600, 0, 3); tone(190, 0.09, 'square', 0.12 * p, 110); },
    hit: function (p) { p = p || 1; noise(0.13, 0.25 * p, 300, 0, 0.8); tone(120, 0.14, 'sawtooth', 0.18 * p, 55); },
    build: function () { [440, 554, 659, 880].forEach(function (f, i) { tone(f, 0.16, 'triangle', 0.18, 0, i * 0.07); }); noise(0.12, 0.14, 700, 0.05, 1); },
    cook: function () { noise(0.45, 0.15, 3200, 0, 0.7); noise(0.25, 0.1, 1400, 0.15, 1.1); },
    eat: function (p) { p = p || 1; noise(0.08, 0.24 * p, 900, 0, 1); noise(0.08, 0.2 * p, 600, 0.12, 1); tone(260, 0.08, 'sine', 0.1 * p, 180, 0.02); },
    howl: function (p) {
      if (!actx || muted) { return; } p = p || 1; var t0 = actx.currentTime, o = actx.createOscillator(), g = actx.createGain(), lfo = actx.createOscillator(), lg = actx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(310, t0); o.frequency.exponentialRampToValueAtTime(480, t0 + 0.35); o.frequency.exponentialRampToValueAtTime(360, t0 + 1.1); o.frequency.exponentialRampToValueAtTime(230, t0 + 1.5); lfo.frequency.value = 6.5; lg.gain.value = 10 * p; lfo.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.22 * p, t0 + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.55); o.connect(g); g.connect(master); o.start(t0); lfo.start(t0); o.stop(t0 + 1.6); lfo.stop(t0 + 1.6);
    },
    arrow: function (p) { noise(0.16, 0.18 * (p || 1), 1800, 0, 2.2); tone(900, 0.2, 'sine', 0.08, 1700); },
    fire: function () { noise(0.5, 0.2, 450, 0, 0.6); noise(0.35, 0.1, 2400, 0.1, 1); tone(180, 0.25, 'sine', 0.08, 320); },
    fish: function () { tone(520, 0.1, 'sine', 0.18, 760); tone(760, 0.12, 'sine', 0.16, 1040, 0.09); noise(0.25, 0.14, 1500, 0, 0.8); },
    deny: function () { tone(180, 0.12, 'square', 0.1, 120); },
    fireball: function () { noise(0.34, 0.2, 700, 0, 0.7); tone(240, 0.3, 'sawtooth', 0.09, 90); noise(0.2, 0.1, 2300, 0.04, 1.1); },
    shard: function () { [660, 880, 1320, 1760].forEach(function (f, i) { tone(f, 0.28, 'sine', 0.16, 0, i * 0.09); }); },
    victory: function () { [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { tone(f, 0.5, 'triangle', 0.16, 0, i * 0.14); noise(0.18, 0.07, 2400, i * 0.14, 1); }); },
    golem: function () { noise(0.4, 0.26, 160, 0, 0.6); tone(70, 0.45, 'sawtooth', 0.18, 42); }
  };
  function toggleMute() {
    muted = !muted; if (master) master.gain.value = muted ? 0 : 0.55;
    ['btn-mute', 'btn-title-sound'].forEach(function (id) { var b = $(id); if (!b) return; b.setAttribute('aria-pressed', muted ? 'true' : 'false'); b.classList.toggle('muted', muted); });
    toast(muted ? 'Sound muted' : 'Sound on');
  }

  /* ---------------------------------------------------------------- Build system & 3D buildings */
  var ITEMS = {
    fence: { name: 'Fence', icon: '🌲', cost: { wood: 4 }, desc: 'Sturdy snow-capped barricade (90 HP). Slows nearby predators to 58% speed, blocks them and soaks their attacks.' },
    watchtower: { name: 'Watchtower', icon: '🗼', cost: { wood: 10, stone: 6 }, desc: 'Automatically fires glowing arrows (14 + 2×day dmg, 13.5 m) at nearby hostiles.' },
    brazier: { name: 'Brazier', icon: '🔥', cost: { wood: 6, stone: 4 }, desc: 'Warm firelight (5.5 m warmth aura). Burns for 100 s per 42 fuel — stoke it with wood.' },
    cabin: { name: 'Cabin', icon: '🏠', cost: { wood: 18, stone: 10 }, desc: 'Cozy log cabin: restores warmth and health nearby.' },
    stone_wall: { name: 'Stone Wall', icon: '🧱', cost: { stone: 8, iron: 2 }, desc: 'Reinforced barricade (270 HP). Blocks & slows predators and reflects 8 thorns damage whenever you are struck beside it.' },
    flame_tower: { name: 'Flame Tower', icon: '🔥', cost: { stone: 10, iron: 4, crystal: 2 }, desc: 'Fires glowing fireballs (42 dmg, 17m range). Radiates warmth within 6.5m.' },
    forge: { name: 'Forge', icon: '⚒️', cost: { wood: 14, stone: 12, iron: 6 }, max: 1, desc: 'Max 1. Radiates warmth within 5.5m. Unlocks tier-3 gear and forging Sun Shard #3.' },
    sun_beacon: { name: 'Sun Beacon', icon: '🌞', cost: { iron: 8, crystal: 6, shards: 3 }, max: 1, desc: 'Max 1. Needs 3 Sun Shards. Press SPACE at it to trigger the Final Siege on demand.' },
    iron_axe: { name: 'Iron Axe', icon: '🪓', cost: { wood: 8, stone: 6 }, desc: 'Faster chopping, mining and much harder hits.', up: true },
    fur_coat: { name: 'Fur Coat', icon: '🧥', cost: { wood: 6, stone: 4 }, desc: '+25 max warmth and 38% slower chill.', up: true },
    frost_axe: { name: 'Frost Axe', icon: '❄️', cost: { iron: 6, crystal: 3 }, desc: 'Tier-3 axe: 34 combat damage and much faster node mining. Requires a Forge.', up: true, req: 'forge' },
    frost_armor: { name: 'Frost Armor', icon: '🛡️', cost: { iron: 8, crystal: 4 }, desc: 'Tier-3 armor: 65% cold reduction and 40% damage reduction. Requires a Forge.', up: true, req: 'forge' },
    flamethrower: { name: 'Flamethrower', icon: '🔥', cost: { iron: 8, crystal: 4 }, desc: 'Sprays a blazing AoE fire cone at enemies and warms Dude in combat. Requires a Forge.', up: true, req: 'forge' },
    forge_shard: { name: 'Forge Sun Shard', icon: '☀️', cost: { iron: 10, crystal: 6 }, desc: 'One-time craft at a Forge: awards Sun Shard #3. Requires a Forge.', up: true, req: 'forge', shard: true },
    goldfish_charm: { name: 'Goldfish Charm', icon: '🐟', cost: { goldfish: 4 }, desc: 'Lucky talisman: +20 max warmth, +10% move speed and a 50% chance to recover bait when fishing. One per survivor.', up: true, req: 'charm' },
    wolf_cloak: { name: 'Wolf Fur Cloak', icon: '🐺', cost: { fur: 6, wood: 8 }, desc: 'Grey wolf-pelt cloak: 50% slower chill and 8% faster movement. Strongest cold gear applies.', up: true },
    bear_cloak: { name: 'Bear Fur Mantle', icon: '🐻', cost: { fur: 12, iron: 4 }, desc: 'Heavy bear-pelt mantle: 58% slower chill and 15% less damage from every hit. Strongest cold gear applies.', up: true },
    bone_totem: { name: 'Bone Totem', icon: '🦴', cost: { bone: 8, wood: 6, antler: 1 }, desc: 'Spirit ward (180 HP): hostile predators within 15 m are slowed 30% and take +15% damage.' },
    bone_club: { name: 'Bone Club', icon: '🦴', cost: { bone: 4, wood: 2 }, desc: 'Bonecraft weapon: 18 dmg with fast swings — a sturdy first step up from the trusty axe.', up: true, weapon: true },
    bone_spear: { name: 'Bone Spear', icon: '🦴', cost: { bone: 6, antler: 1, wood: 3 }, desc: 'Bonecraft weapon: 30 dmg and long reach — also strikes a second foe beside your target for 50%.', up: true, weapon: true },
    bone_bow: { name: 'Bone Bow', icon: '🏹', cost: { bone: 6, fur: 2, wood: 4 }, desc: 'Bonecraft weapon: automatically looses bone arrows at foes within 13 m (22 dmg) — and hunts game from range.', up: true, weapon: true },
    antler_scythe: { name: 'Antler War Scythe', icon: '🦌', cost: { bone: 8, antler: 3, iron: 2 }, desc: 'Bonecraft weapon: 34 dmg sweeping cleave that carves up to 3 nearby foes (70% damage to each).', up: true, weapon: true },
    fang_blade: { name: 'Wolf-Fang Blade', icon: '🐺', cost: { bone: 6, fang: 3, iron: 3 }, desc: 'Bonecraft weapon: 30 dmg with lightning 0.30 s strikes and 14% lifesteal to keep you standing.', up: true, weapon: true },
    bear_maul: { name: 'Bear Bone Maul', icon: '🐻', cost: { bone: 12, fang: 2, iron: 5, crystal: 1 }, desc: 'Bonecraft weapon: 52 dmg crushing blow with 50% splash, a 1 s stun and heavy knockback. Requires a Forge.', up: true, weapon: true, req: 'forge' }
  };
  var WEAPONS = {
    bone_club: { id: 'club', item: 'bone_club', name: 'Bone Club', dmg: 18, cd: 0.46, reach: 0.2 },
    bone_spear: { id: 'spear', item: 'bone_spear', name: 'Bone Spear', dmg: 30, cd: 0.38, reach: 1.25, second: true },
    bone_bow: { id: 'bow', item: 'bone_bow', name: 'Bone Bow', dmg: 22, cd: 0.62, ranged: true, range: 13 },
    antler_scythe: { id: 'scythe', item: 'antler_scythe', name: 'Antler War Scythe', dmg: 34, cd: 0.48, reach: 0.55, cleave: 3 },
    fang_blade: { id: 'blade', item: 'fang_blade', name: 'Wolf-Fang Blade', dmg: 30, cd: 0.30, reach: 0.1, lifesteal: 0.14 },
    bear_maul: { id: 'maul', item: 'bear_maul', name: 'Bear Bone Maul', dmg: 52, cd: 0.66, reach: 0.15, splash: 2.6, stun: 1.0, knock: 1.5 }
  };
  var buildings = [], arrows = [], buildModal = $('build-modal');
  function makeFence() {
    var g = new THREE.Group(), base = new THREE.Group(), wd = mat(0x8b5e3c), wdD = mat(0x6c4629); g.add(base); [-1.15, 0, 1.15].forEach(function (x) { base.add(at(box(0.2, 1.35, 0.2, wd), x, 0.68, 0)); base.add(at(cone(0.17, 0.25, snowM, 6), x, 1.47, 0)); }); [0.45, 0.95].forEach(function (y) { base.add(at(box(2.7, 0.17, 0.11, wdD), 0, y, 0.08)); base.add(at(box(2.72, 0.07, 0.15, snowM), 0, y + 0.1, 0.08)); }); g.userData = { base: base }; return g;
  }
  function makeWatchtower() {
    var g = new THREE.Group(), base = new THREE.Group(), wd = mat(0x80552f), wdD = mat(0x5f3d22), st = mat(0x6c7a8c, { flatShading: true }), roof = mat(0x8f2f2a); g.add(base); base.add(at(cyl(1.0, 1.25, 0.55, st, 7), 0, 0.27, 0)); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (p) { var leg = cyl(0.13, 0.17, 3.2, wd, 6); leg.rotation.z = -p[0] * 0.08; leg.rotation.x = p[1] * 0.08; base.add(at(leg, p[0] * 0.72, 1.95, p[1] * 0.72)); }); [1, -1].forEach(function (sz) { [0.55, -0.55].forEach(function (tilt) { var br = box(1.7, 0.12, 0.12, wdD); br.rotation.z = tilt; base.add(at(br, 0, 1.4, sz * 0.78)); }); }); base.add(at(box(2.5, 0.22, 2.5, wd), 0, 3.55, 0)); [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (p) { base.add(at(box(p[0] ? 0.12 : 2.4, 0.11, p[0] ? 2.4 : 0.12, wdD), p[0] * 1.2, 4.2, p[1] * 1.2)); });
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (p) { base.add(at(cyl(0.07, 0.07, 1.3, wd, 6), p[0] * 0.95, 4.25, p[1] * 0.95)); }); var roofG = new THREE.Group(); roofG.position.y = 4.95; base.add(roofG); [-1, 1].forEach(function (s) { var sl = box(2.6, 0.14, 1.75, roof); sl.position.set(0, 0.33, s * 0.62); sl.rotation.x = s * 0.72; roofG.add(sl); var sn = box(2.62, 0.1, 1.3, snowM); sn.position.set(0, 0.45, s * 0.66); sn.rotation.x = s * 0.72; roofG.add(sn); }); [-0.28, 0.28].forEach(function (x) { var rail = cyl(0.05, 0.05, 3.2, wdD, 6); rail.rotation.x = 0.18; base.add(at(rail, x, 1.7, 1.15)); }); for (var i = 0; i < 6; i++) base.add(at(box(0.62, 0.06, 0.06, wd), 0, 0.5 + i * 0.5, 1.24 - i * 0.09));
    base.add(at(cyl(0.04, 0.04, 1.6, wdD, 6), 0, 5.95, -0.6)); base.add(at(box(0.75, 0.45, 0.05, mat(0x2aa39a, { emissive: 0x0e4c4a, emissiveIntensity: 0.5 })), 0.4, 6.4, -0.62)); var lamp = sph(0.16, basic(0xffc860), 8, 6); lamp.castShadow = false; g.add(at(lamp, 0, 4.15, 1.05)); var lp = new THREE.PointLight(0xffb24a, 0.9, 6, 1.8); g.add(at(lp, 0, 4.3, 1.1)); g.userData = { base: base, lamp: lamp, light: lp }; return g;
  }
  function makeBrazier() {
    var g = new THREE.Group(), base = new THREE.Group(), st = mat(0x5d6b7d, { flatShading: true, roughness: 0.9 }), dark = mat(0x3b3f4a, { metalness: 0.4, roughness: 0.6 }); g.add(base); for (var i = 0; i < 3; i++) { var a = i / 3 * TAU, leg = cyl(0.07, 0.09, 1.1, dark, 6); leg.rotation.z = Math.cos(a) * 0.3; leg.rotation.x = -Math.sin(a) * 0.3; base.add(at(leg, Math.cos(a) * 0.38, 0.5, Math.sin(a) * 0.38)); } base.add(at(cyl(0.72, 0.38, 0.42, st, 9), 0, 1.08, 0)); var rim = mk(new THREE.TorusGeometry(0.72, 0.07, 6, 12), dark); rim.rotation.x = Math.PI / 2; base.add(at(rim, 0, 1.28, 0)); var coals = sph(0.5, 0x2a2120, 9, 6); coals.scale.set(1.25, 0.3, 1.25); base.add(at(coals, 0, 1.28, 0)); var fl = new THREE.Group(); fl.position.y = 1.32; g.add(fl); var fm = [];
    [[0.34, 1.0, 0xff5a1f], [0.24, 0.78, 0xffa02e], [0.15, 0.55, 0xffe27a]].forEach(function (f, j) { var c = new THREE.Mesh(new THREE.ConeGeometry(f[0], f[1], 7), basic(f[2], { transparent: true, opacity: 0.94, depthWrite: false })); at(c, (j - 1) * 0.12, f[1] / 2, 0); fl.add(c); fm.push(c); }); var glow = glowSprite(fireGlowTex, 5.5, 0.45); glow.position.y = 0.6; g.add(glow); var light = new THREE.PointLight(0xff9340, 2.2, 13, 1.8); light.position.y = 1.9; g.add(light); g.userData = { flames: fl, flameMeshes: fm, light: light, glow: glow, base: base }; return g;
  }
  function makeCabin() {
    var g = new THREE.Group(), base = new THREE.Group(), logM = mat(0x8a5a33), logD = mat(0x6a4324), roofM = mat(0x7c3a30), stoneM = mat(0x6c7a8c, { flatShading: true }), winM = basic(0xffcf70); g.add(base); base.add(at(box(4.6, 0.5, 3.8, stoneM), 0, 0.25, 0)); for (var i = 0; i < 6; i++) { var y = 0.72 + i * 0.46; [-1, 1].forEach(function (s) { var l = cyl(0.23, 0.23, 4.5, logM, 8); l.rotation.z = Math.PI / 2; base.add(at(l, 0, y, s * 1.75)); var l2 = cyl(0.23, 0.23, 3.6, logD, 8); l2.rotation.x = Math.PI / 2; base.add(at(l2, s * 2.18, y + 0.23, 0)); }); } [3.2, 2.15, 1.1].forEach(function (w, j) { base.add(at(box(w, 0.42, 3.5, j % 2 ? logD : logM), 0, 3.45 + j * 0.4, 0)); }); var roofG = new THREE.Group(); roofG.position.y = 4.35; base.add(roofG);
    [-1, 1].forEach(function (s) { var sl = box(5.6, 0.24, 2.9, roofM); sl.position.set(0, 0.58, s * 1.32); sl.rotation.x = s * 0.72; roofG.add(sl); var sn = box(5.65, 0.18, 2.2, snowM); sn.position.set(0, 0.82, s * 1.42); sn.rotation.x = s * 0.72; roofG.add(sn); }); var ridge = cyl(0.16, 0.16, 5.7, snowM, 8); ridge.rotation.z = Math.PI / 2; roofG.add(at(ridge, 0, 1.75, 0)); base.add(at(box(0.62, 1.7, 0.62, stoneM), 1.45, 5.25, -0.9)); base.add(at(box(0.78, 0.2, 0.78, snowM), 1.45, 6.15, -0.9)); base.add(at(box(0.95, 1.75, 0.14, mat(0x4f3018)), -0.75, 1.5, 1.99)); base.add(at(sph(0.07, mat(0xd9b25a, { metalness: 0.6, roughness: 0.3 }), 6, 5), -0.42, 1.5, 2.08));
    [[0.65, 1.85, 1.3], [1.52, 1.85, 0.7]].forEach(function (w) { base.add(at(box(w[2] + 0.22, 1.1, 0.12, logD), w[0], w[1], 1.99)); var gl = box(w[2], 0.86, 0.06, winM); gl.castShadow = false; base.add(at(gl, w[0], w[1], 2.06)); base.add(at(box(0.07, 0.9, 0.08, logD), w[0], w[1], 2.1)); base.add(at(box(w[2], 0.07, 0.08, logD), w[0], w[1], 2.1)); }); var light = new THREE.PointLight(0xffb45a, 2.0, 11, 1.8); g.add(at(light, 0.5, 2.6, 2.6)); var wg = glowSprite(fireGlowTex, 3.2, 0.32); g.add(at(wg, 0.8, 1.85, 2.2)); base.add(at(box(1.4, 0.2, 0.7, stoneM), -0.75, 0.12, 2.45)); g.userData = { light: light, glow: wg, base: base }; return g;
  }
  function makeStoneWall() {
    var g = new THREE.Group(), base = new THREE.Group(), st = mat(0x76849b, { flatShading: true, roughness: 0.92 }), stD = mat(0x58667c, { flatShading: true, roughness: 0.94 }), ironM = mat(0x3d4654, { metalness: 0.5, roughness: 0.5 }); g.add(base);
    base.add(at(box(2.6, 0.3, 0.84, stD), 0, 0.15, 0));
    for (var r = 0; r < 3; r++) {
      var y = 0.51 + r * 0.42;
      if (r % 2 === 0) [-0.8, 0, 0.8].forEach(function (x) { base.add(at(box(0.78, 0.4, 0.66, st), x, y, 0)); });
      else [-0.6, 0.6].forEach(function (x) { base.add(at(box(1.18, 0.4, 0.66, stD), x, y, 0)); });
    }
    [-0.8, 0, 0.8].forEach(function (x) { base.add(at(box(0.5, 0.3, 0.6, st), x, 1.76, 0)); base.add(at(box(0.52, 0.09, 0.62, snowM), x, 1.95, 0)); });
    [-1.16, 1.16].forEach(function (x) { base.add(at(box(0.16, 1.75, 0.72, ironM), x, 1.16, 0)); base.add(at(sph(0.1, ironM, 6, 5), x, 2.02, 0)); });
    base.add(at(box(0.2, 0.12, 0.7, ironM), 0, 1.2, 0));
    g.userData = { base: base }; return g;
  }
  function makeFlameTower() {
    var g = new THREE.Group(), base = new THREE.Group(), st = mat(0x6c7a8c, { flatShading: true, roughness: 0.92 }), stD = mat(0x4d5a6e, { flatShading: true, roughness: 0.94 }), ironM = mat(0x3a4350, { metalness: 0.55, roughness: 0.45 }); g.add(base);
    base.add(at(cyl(1.35, 1.6, 0.5, stD, 10), 0, 0.25, 0)); base.add(at(cyl(0.95, 1.2, 0.45, st, 10), 0, 0.72, 0));
    base.add(at(cyl(0.58, 0.8, 2.3, st, 9), 0, 2.05, 0)); base.add(at(cyl(0.74, 0.74, 0.26, ironM, 10), 0, 1.35, 0)); base.add(at(cyl(0.7, 0.7, 0.22, ironM, 10), 0, 2.75, 0));
    base.add(at(cyl(1.1, 0.62, 0.52, ironM, 10), 0, 4.55, 0)); base.add(at(cyl(0.94, 0.7, 0.2, stD, 10), 0, 4.86, 0));
    for (var i = 0; i < 4; i++) { var a = i / 4 * TAU + 0.78; base.add(at(cone(0.18, 0.7, st, 5), Math.cos(a) * 0.86, 5.1, Math.sin(a) * 0.86)); }
    var fl = new THREE.Group(); fl.position.y = 4.86; g.add(fl); var fm = [];
    [[0.62, 1.75, 0xff5a1f], [0.44, 1.32, 0xffa02e], [0.28, 0.92, 0xffe27a]].forEach(function (f, j) { var c = new THREE.Mesh(new THREE.ConeGeometry(f[0], f[1], 7), basic(f[2], { transparent: true, opacity: 0.94, depthWrite: false })); at(c, (j - 1) * 0.16, f[1] / 2, 0); fl.add(c); fm.push(c); });
    var glow = glowSprite(fireGlowTex, 8.5, 0.5); glow.position.y = 5.5; g.add(glow);
    var light = new THREE.PointLight(0xff8c3a, 2.6, 15, 1.8); light.position.y = 5.6; g.add(light);
    g.userData = { base: base, flames: fl, flameMeshes: fm, light: light, glow: glow, muzzleY: 5.4 }; return g;
  }
  function makeForge() {
    var g = new THREE.Group(), base = new THREE.Group(), st = mat(0x6a7280, { flatShading: true, roughness: 0.93 }), stD = mat(0x4a5260, { flatShading: true, roughness: 0.95 }), ironM = mat(0x2f3540, { metalness: 0.55, roughness: 0.45 }), coalM = basic(0xff7a2a), hotM = basic(0xffc24a); g.add(base);
    base.add(at(box(3.4, 0.4, 2.5, stD), 0, 0.2, 0)); base.add(at(box(2.7, 1.5, 1.9, st), 0, 1.1, -0.2));
    base.add(at(box(1.5, 1.05, 0.2, stD), 0, 1.0, 0.82)); var mouth = box(1.05, 0.68, 0.08, coalM); mouth.castShadow = false; base.add(at(mouth, 0, 0.92, 0.94)); var embers = box(0.8, 0.26, 0.08, hotM); embers.castShadow = false; base.add(at(embers, 0, 0.72, 0.99));
    base.add(at(box(2.0, 0.35, 1.3, stD), 0, 1.95, 0.2)); base.add(at(box(1.1, 1.1, 1.0, stD), 0.45, 2.6, -0.5)); base.add(at(box(1.25, 0.22, 1.15, st), 0.45, 3.22, -0.5)); base.add(at(box(1.3, 0.1, 1.18, snowM), 0.45, 3.38, -0.5));
    base.add(at(box(0.6, 0.34, 0.36, ironM), -1.45, 0.62, 0.55)); base.add(at(box(0.34, 0.4, 0.3, ironM), -1.45, 0.3, 0.55)); base.add(at(box(0.9, 0.14, 0.42, ironM), -1.45, 0.84, 0.55));
    var glow = glowSprite(fireGlowTex, 5.2, 0.42); at(glow, 0, 1.05, 1.1); g.add(glow); var light = new THREE.PointLight(0xff8a34, 2.3, 14, 1.8); at(light, 0, 1.7, 1.5); g.add(light);
    g.userData = { base: base, light: light, glow: glow, muzzle: mouth }; return g;
  }
  function makeBeacon() {
    var g = new THREE.Group(), base = new THREE.Group(), fx = new THREE.Group(), st = mat(0x8492ab, { flatShading: true, roughness: 0.9 }), stD = mat(0x5c6a82, { flatShading: true, roughness: 0.93 }), gold = mat(0xffc85a, { emissive: 0xff9a2e, emissiveIntensity: 1.6, metalness: 0.55, roughness: 0.3 }); g.add(base); g.add(fx);
    base.add(at(cyl(2.2, 2.5, 0.34, stD, 14), 0, 0.17, 0)); base.add(at(cyl(1.7, 2.05, 0.3, st, 14), 0, 0.49, 0));
    base.add(at(box(1.9, 0.18, 0.8, stD), 0, 0.09, 2.75)); base.add(at(box(1.35, 0.34, 0.6, st), 0, 0.18, 2.45));
    base.add(at(cyl(0.8, 1.05, 0.6, st, 10), 0, 0.94, 0)); base.add(at(cyl(0.5, 0.62, 2.2, st, 8), 0, 2.3, 0));
    var ring = mk(new THREE.TorusGeometry(0.62, 0.08, 6, 14), gold); ring.rotation.x = Math.PI / 2; base.add(at(ring, 0, 2.1, 0)); var ring2 = mk(new THREE.TorusGeometry(0.7, 0.07, 6, 14), gold); ring2.rotation.x = Math.PI / 2; base.add(at(ring2, 0, 3.35, 0));
    base.add(at(cyl(1.05, 0.55, 0.5, gold, 10), 0, 3.65, 0));
    for (var i = 0; i < 4; i++) { var a = i / 4 * TAU + Math.PI / 4, px = Math.cos(a) * 2.0, pz = Math.sin(a) * 2.0; base.add(at(cyl(0.2, 0.28, 1.9, st, 7), px, 0.95, pz)); base.add(at(sph(0.24, gold, 8, 6), px, 2.05, pz)); }
    var orb = new THREE.Group(); orb.position.y = 4.45; fx.add(orb); orb.add(mk(new THREE.OctahedronGeometry(0.52, 0), gold));
    var halo = mk(new THREE.TorusGeometry(0.9, 0.06, 6, 22), gold); halo.rotation.x = Math.PI / 2; orb.add(halo);
    for (var j = 0; j < 8; j++) { var ra = j / 8 * TAU; orb.add(at(sph(0.09, gold, 6, 5), Math.cos(ra) * 1.1, 0, Math.sin(ra) * 1.1)); }
    var glow = glowSprite(glowTex('255,200,100'), 9.5, 0.55); glow.position.y = 4.45; fx.add(glow);
    var light = new THREE.PointLight(0xffc060, 2.4, 20, 1.8); light.position.y = 4.7; fx.add(light); g.add(contactShadow(2.45));
    g.userData = { base: base, fx: fx, orb: orb, glow: glow, light: light, orbY: 4.45 }; return g;
  }
  function makeBoneTotem() {
    var g = new THREE.Group(), base = new THREE.Group(); g.add(base);
    var wood = mat(0x6b4426), woodD = mat(0x4a2e18), bone = mat(0xece2cc, { roughness: 0.85 }), boneD = mat(0xc2b193, { roughness: 0.9 }), rune = lin(new THREE.MeshStandardMaterial({ color: 0x9ff3ff, emissive: 0x39cfe8, emissiveIntensity: 1.5, roughness: 0.25 })), furM = mat(0x9a6b40);
    base.add(at(cyl(0.95, 1.1, 0.3, boneD, 10), 0, 0.15, 0));
    base.add(at(cyl(0.2, 0.26, 3.4, wood, 8), 0, 1.95, 0));
    base.add(at(cyl(0.26, 0.22, 0.24, woodD, 8), 0, 3.62, 0));
    base.add(at(box(1.9, 0.14, 0.14, woodD), 0, 3.05, 0));
    [-0.78, -0.38, 0.38, 0.78].forEach(function (x, i) { base.add(at(cyl(0.025, 0.025, 0.5 + (i % 2) * 0.25, woodD, 5), x, 2.78 - (i % 2) * 0.1, 0)); var bn = sph(0.11, bone, 7, 5); bn.scale.set(0.7, 1.6, 0.7); base.add(at(bn, x, 2.45 - (i % 2) * 0.12, 0)); });
    var skull = sph(0.42, bone, 10, 8); skull.scale.set(1, 0.95, 0.9); base.add(at(skull, 0, 4.08, 0.05));
    base.add(at(box(0.34, 0.22, 0.3, boneD), 0, 3.82, 0.24));
    [-1, 1].forEach(function (s) { var horn = cone(0.13, 0.72, bone, 6); horn.position.set(s * 0.5, 4.44, 0); horn.rotation.z = -s * 0.75; base.add(horn); var eye = sph(0.085, rune, 7, 5); eye.castShadow = false; base.add(at(eye, s * 0.17, 4.12, 0.38)); });
    [1.3, 2.0].forEach(function (y) { var r = mk(new THREE.OctahedronGeometry(0.15, 0), rune); r.scale.set(1, 1.5, 0.5); base.add(at(r, 0, y, 0.25)); });
    var pelt = cone(0.28, 0.7, furM, 6); pelt.rotation.x = Math.PI; base.add(at(pelt, 0, 2.62, 0.24));
    var glow = glowSprite(glowTex('120,235,255'), 4.6, 0.4); glow.position.y = 4.0; g.add(glow);
    var light = new THREE.PointLight(0x5fe0f2, 1.6, 11, 1.8); light.position.y = 4.1; g.add(light);
    g.userData = { base: base, glow: glow, light: light }; return g;
  }
  function addBuilding(type, x, z) {
    var mesh, def = { type: type, x: x, z: z, hp: 100, maxHp: 100, radius: 1.3, rot: player.yaw, cd: 0.5, fuel: 0, spin: rand(0, TAU) }; if (type === 'fence') { mesh = makeFence(); def.hp = def.maxHp = 90; def.radius = 1.0; }
    else if (type === 'watchtower') { mesh = makeWatchtower(); def.hp = def.maxHp = 180; def.radius = 1.5; def.range = 13.5; def.rot = 0; }
    else if (type === 'brazier') { mesh = makeBrazier(); def.hp = def.maxHp = 90; def.radius = 0.95; def.fuel = 60; def.light = mesh.userData.light; def.rot = rand(0, TAU); }
    else if (type === 'stone_wall') { mesh = makeStoneWall(); def.hp = def.maxHp = 270; def.radius = 1.15; def.thorns = 8; }
    else if (type === 'flame_tower') { mesh = makeFlameTower(); def.hp = def.maxHp = 240; def.radius = 1.5; def.range = 17; def.dmg = 42; def.rot = 0; def.muzzleY = 5.4; def.light = mesh.userData.light; }
    else if (type === 'forge') { mesh = makeForge(); def.hp = def.maxHp = 420; def.radius = 2.6; def.light = mesh.userData.light; }
    else if (type === 'sun_beacon') { mesh = makeBeacon(); def.hp = def.maxHp = 500; def.radius = 2.3; def.light = mesh.userData.light; }
    else if (type === 'bone_totem') { mesh = makeBoneTotem(); def.hp = def.maxHp = 180; def.radius = 1.05; def.light = mesh.userData.light; }
    else { mesh = makeCabin(); def.hp = def.maxHp = 320; def.radius = 2.9; }
    mesh.add(contactShadow(def.radius * ((type === 'fence' || type === 'stone_wall') ? 1.4 : 1.12))); def.y = terrainH(x, z); mesh.position.set(x, def.y - 0.06, z); mesh.rotation.y = def.rot; scene.add(mesh); def.mesh = mesh; def.ud = mesh.userData; def.baseRot = def.rot; attachBuildingBob(def, mesh); buildings.push(def); return def;
  }
  function spotFree(x, z, type) {
    if (Math.sqrt(x * x + z * z) > WORLD_R - 4) return false; if (Math.sqrt(dist2(x, z, POND.x, POND.z)) < POND.r + 1.4) return false; if (Math.sqrt(x * x + z * z) < 2.8) return false; var i, gap = type === 'cabin' ? 6.6 : type === 'forge' ? 7.4 : type === 'sun_beacon' ? 7.8 : type === 'flame_tower' ? 6.4 : 5.4; for (i = 0; i < buildings.length; i++) if (dist2(x, z, buildings[i].x, buildings[i].z) < gap * gap * 0.55) return false; for (i = 0; i < trees.length; i++) if (trees[i].alive && dist2(x, z, trees[i].x, trees[i].z) < 4.2) return false; for (i = 0; i < rocks.length; i++) if (rocks[i].alive && dist2(x, z, rocks[i].x, rocks[i].z) < 3.4) return false;
    for (i = 0; i < solidProps.length; i++) { var sp = solidProps[i]; if (dist2(x, z, sp.x, sp.z) < Math.pow(sp.r + 1.8, 2)) return false; }
    for (i = 0; i < nodes.length; i++) if (dist2(x, z, nodes[i].x, nodes[i].z) < 4.2 * 4.2) return false;
    if (dist2(x, z, SHRINE_SPOT.x, SHRINE_SPOT.z) < 10.5 * 10.5) return false;
    if (dist2(x, z, BRAN_SPOT.x, BRAN_SPOT.z) < 4.2 * 4.2 || dist2(x, z, LYRA_SPOT.x, LYRA_SPOT.z) < 4.2 * 4.2) return false;
    if (!state.thawed && dist2(x, z, crystal.position.x, crystal.position.z) < 3.2 * 3.2) return false;
    return true;
  }
  function findSpot(type) {
    var d0 = (type === 'cabin' || type === 'forge' || type === 'sun_beacon') ? 5.6 : type === 'flame_tower' ? 4.2 : 3.5, offs = [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2.2, -2.2, Math.PI]; for (var ring = 0; ring < 4; ring++) for (var j = 0; j < offs.length; j++) { var a = player.yaw + offs[j], x = player.x + Math.sin(a) * (d0 + ring * 1.7), z = player.z + Math.cos(a) * (d0 + ring * 1.7); if (spotFree(x, z, type)) return { x: x, z: z }; } return null;
  }
  var BUILD_KEYS = { fence: '1', watchtower: '2', brazier: '3', cabin: '4', iron_axe: '5', fur_coat: '6', frost_axe: '7', frost_armor: '8', forge_shard: '9' };
  var BUILD_ICON = { fence: 'build_fence', watchtower: 'build_watchtower', brazier: 'build_brazier', cabin: 'build_cabin', stone_wall: 'build_stone_wall', flame_tower: 'build_flame_tower', forge: 'build_forge', sun_beacon: 'build_sun_beacon', iron_axe: 'build_iron_axe', fur_coat: 'build_fur_coat', frost_axe: 'build_frost_axe', frost_armor: 'build_frost_armor', flamethrower: 'build_flamethrower', forge_shard: 'build_forge_shard', goldfish_charm: 'build_goldfish_charm', wolf_cloak: 'build_wolf_cloak', bear_cloak: 'build_bear_cloak', bone_totem: 'build_bone_totem', bone_club: 'build_bone_club', bone_spear: 'build_bone_spear', bone_bow: 'build_bone_bow', antler_scythe: 'build_antler_scythe', fang_blade: 'build_fang_blade', bear_maul: 'build_bear_maul' };
  function renderBuild() {
    var g = $('build-grid');
    if (g) {
      g.innerHTML = '';
      var sections = [{ title: 'Structures', sub: 'Placed in front of Dude', keys: ['fence', 'watchtower', 'brazier', 'cabin', 'stone_wall', 'flame_tower', 'forge', 'sun_beacon', 'bone_totem'] }, { title: 'Gear & Upgrades', sub: 'Crafted on the spot', keys: ['iron_axe', 'fur_coat', 'frost_axe', 'frost_armor', 'flamethrower', 'forge_shard', 'goldfish_charm', 'wolf_cloak', 'bear_cloak'] }, { title: 'Bonecraft Weapons', sub: 'Carved from the hunt · tap an owned weapon to equip', keys: ['bone_club', 'bone_spear', 'bone_bow', 'antler_scythe', 'fang_blade', 'bear_maul'] }];
      sections.forEach(function (sec) {
        var head = doc.createElement('div'); head.className = 'build-sec'; head.innerHTML = '<span>' + T(sec.title) + '</span><small>' + T(sec.sub) + '</small>'; g.appendChild(head);
        sec.keys.forEach(function (k) {
          var it = ITEMS[k]; if (!it) return;
          var owned = !!it.up && ownGear(k), builtMax = !!(it.max && countBuildings(k) >= it.max), locked = !!(it.req === 'forge' && !hasForge()), afford = canAfford(it.cost), equipped = !!(it.weapon && owned && state.weapon === k), dis = (owned && !it.weapon) || builtMax || locked || (!owned && !afford);
          var em = equipped ? T('Equipped · tap for Axe') : owned ? (it.weapon ? T('Equip') : (k === 'forge_shard' ? T('Forged') : T('Owned'))) : builtMax ? T('Built · max 1') : (locked ? T('Requires Forge') : costText(it.cost));
          var b = doc.createElement('button'); b.type = 'button'; b.dataset.item = k;
          b.className = 'build-item' + (equipped ? ' owned equipped' : (owned || builtMax ? ' owned' : '')) + (locked ? ' locked' : '') + (!owned && !builtMax && !locked && !afford ? ' lack' : '');
          b.disabled = dis;
          b.innerHTML = '<span class="bi-top"><span class="bi-ico"><img src="assets/ui/' + (BUILD_ICON[k] || 'act_build') + '.svg" alt="" loading="lazy"></span><span class="bi-name">' + T(it.name) + '</span></span><span class="bi-desc">' + T(it.desc) + '</span><span class="bi-foot"><em class="bi-cost">' + em + '</em>' + (BUILD_KEYS[k] ? '<span class="bi-key">' + BUILD_KEYS[k] + '</span>' : '') + '</span>';
          b.addEventListener('click', function () { if (it.weapon) { tryBuild(k); } else { closeBuild(); tryBuild(k); } }); // weapons keep the workshop open for quick swapping
          g.appendChild(b);
        });
      });
    }
    setText('build-res-wood', state.wood); setText('build-res-stone', state.stone); setText('build-res-iron', state.iron); setText('build-res-crystal', state.crystal); setText('build-res-shards', state.shards + '/3'); setText('build-res-goldfish', state.goldfish); setText('build-res-fur', state.fur); setText('build-res-bone', state.bone); setText('build-res-antler', state.antler); setText('build-res-fang', state.fang);
  }
  function openBuild() {
    if (state.over) return; if (buildModal) { renderBuild(); buildModal.classList.remove('hidden'); keys = {}; joyEnd(); }
  }
  function closeBuild() { if (buildModal) buildModal.classList.add('hidden'); } function toggleBuild() { if (!buildModal) return; if (buildModal.classList.contains('hidden')) openBuild(); else closeBuild(); }
  function tryBuild(k) {
    var it = ITEMS[k]; if (!it || state.over || state.paused || !state.started) return;
    if (it.req === 'forge' && !hasForge()) { toast(it.name + ' requires a built Forge.', 'warn'); sfx.deny(); return; }
    if (it.up) {
      if (it.weapon && ownGear(k)) { state.weapon = state.weapon === k ? '' : k; sfx.build(); toast(state.weapon ? 'Equipped: ' + it.name : 'Switched to the trusty axe', ''); refreshWeaponUI(); renderBuild(); updateHUD(); saveGame(); return; }
      if (ownGear(k)) { toast(k === 'forge_shard' ? 'Sun Shard #3 has already been forged.' : it.name + ' is already owned.', 'warn'); return; }
      if (!canAfford(it.cost)) { toast('Need ' + costText(it.cost), 'error'); sfx.deny(); return; }
      pay(it.cost);
      if (k === 'iron_axe') state.ironAxe = true;
      else if (k === 'fur_coat') { state.furCoat = true; state.warmth = Math.min(maxWarmth(), state.warmth + 25); }
      else if (k === 'frost_axe') state.frostAxe = true;
      else if (k === 'frost_armor') state.frostArmor = true;
      else if (k === 'flamethrower') state.flamethrower = true;
      else if (k === 'goldfish_charm') { state.goldfishCharm = true; state.warmth = Math.min(maxWarmth(), state.warmth + 20); }
      else if (k === 'wolf_cloak') state.wolfCloak = true;
      else if (k === 'bear_cloak') state.bearCloak = true;
      else if (it.weapon) { state.weapons[k] = true; state.weapon = k; refreshWeaponUI(); checkAchievements(); }
      else if (k === 'forge_shard') { state.forgeShard = true; state.shards = Math.min(3, state.shards + 1); spawnFloatText(player.x, 2.7, player.z, '+Sun Shard', 'dmg-shard'); }
      sfx.build();
      if (it.weapon) toast(it.name + ' crafted & equipped!', 'success');
      else if (k === 'forge_shard') { sfx.shard(); toast('Sun Shard #3 forged at the Forge! (' + state.shards + '/3)', 'success'); }
      else toast(it.name + ' unlocked!', 'success');
      renderBuild(); updateHUD(); saveGame(); return;
    }
    if (it.max && countBuildings(k) >= it.max) { toast('Only one ' + it.name + ' can be built.', 'warn'); return; }
    if (buildings.length >= 30) { toast('Camp is full!', 'warn'); return; }
    if (!canAfford(it.cost)) { toast('Need ' + costText(it.cost), 'error'); sfx.deny(); return; }
    var s = findSpot(k); if (!s) { toast('No room nearby — move to open snow.', 'warn'); sfx.deny(); return; }
    pay(it.cost); addBuilding(k, s.x, s.z); sfx.build(); toast(it.name + ' built!', 'success'); renderBuild(); updateHUD(); saveGame();
  }

  /* ---------------------------------------------------------------- Player, Mitts, campfire crystal, wildlife */
  var player = { x: 0, z: 5.2, yaw: Math.PI, anim: 0, swing: 0, chopCd: 0, zone: 1, zoneCd: 0 }, dude = makeDude(); dude.root.add(contactShadow(0.68)); scene.add(dude.root); var mitts = makeMitts(); mitts.root.visible = false; mitts.root.add(contactShadow(0.72)); scene.add(mitts.root); mitts.x = 0; mitts.z = 0; mitts.state = 'idle'; mitts.carry = 0; mitts.target = null; mitts.face = 0; mitts.anim = 0; mitts.swing = 0; mitts.idleT = 0; mitts.glb = null; var crystal = new THREE.Group(); crystal.position.set(-4.3, 0, 3.6); scene.add(crystal); var iceMat = lin(new THREE.MeshStandardMaterial({ color: 0x7fe0ff, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0.2, emissive: 0x2bb7e8, emissiveIntensity: 0.8, depthWrite: false }));
  var iceMat2 = lin(new THREE.MeshStandardMaterial({ color: 0xc4f2ff, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, emissive: 0x7fe3ff, emissiveIntensity: 0.65, depthWrite: false })); var crys1 = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 0), iceMat); crys1.scale.set(0.85, 1.45, 0.85); crys1.position.y = 1.35; crystal.add(crys1); var crys2 = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.9, 5), iceMat2); crys2.position.set(0.55, 1.0, 0.35); crys2.rotation.z = -0.35; crystal.add(crys2); var crys3 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.5, 5), iceMat2); crys3.position.set(-0.5, 0.8, -0.3); crys3.rotation.z = 0.4; crystal.add(crys3); var crysBase = sph(1, snowM, 10, 6); crysBase.scale.set(1.15, 0.25, 1.05); crysBase.position.y = 0.1; crystal.add(crysBase);
  var miniMitts = makeMitts(); miniMitts.root.scale.setScalar(0.62); miniMitts.root.position.y = 0.12; crystal.add(miniMitts.root); var crysGlow = glowSprite(glowTex('110,220,255'), 4.6, 0.5); crysGlow.position.y = 1.3; crystal.add(crysGlow); var crysLight = new THREE.PointLight(0x63d8ff, 1.6, 9, 1.8); crysLight.position.y = 1.4; crystal.add(crysLight);

  /* ---------------------------------------------------------------- Part 1 expansion: Frozen Pines / Frostpeak Ruins, mining nodes, frozen Bran & Lyra, Ancient Sun Shrine */
  // BRAN_SPOT / LYRA_SPOT / SHRINE_SPOT / FESTIVALS live in the terrain helpers at the top of the world section.
  var iceCages = [], nodes = [], ruins = [];

  function makeBran(noShadow) {
    var g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
    var coat = mat(0x7a4a2a), furM = mat(0xc9b08a), skin = mat(0xe8b58d), steel = mat(0x8e9db0, { metalness: 0.6, roughness: 0.4 }), beardM = mat(0xd0602e), boot = mat(0x33261b), woodM = mat(0x6a4426);
    [-1, 1].forEach(function (s) { rig.add(at(cyl(0.15, 0.16, 0.42, 0x3a4a5e, 8), s * 0.19, 0.33, 0)); rig.add(at(box(0.26, 0.18, 0.36, boot), s * 0.19, 0.1, 0.06)); });
    var torso = sph(0.55, coat, 10, 8); torso.scale.set(1, 1.05, 0.9); rig.add(at(torso, 0, 0.88, 0));
    var belt = mk(new THREE.TorusGeometry(0.47, 0.055, 6, 14), mat(0x3f2a18)); belt.rotation.x = Math.PI / 2; rig.add(at(belt, 0, 0.68, 0));
    [-1, 1].forEach(function (s) {
      var a = new THREE.Group(); a.position.set(s * 0.52, 1.08, 0); rig.add(a); a.add(at(cyl(0.125, 0.14, 0.5, coat, 8), 0, -0.25, 0)); a.add(at(sph(0.13, skin, 8, 6), 0, -0.56, 0));
      if (s === 1) { var pick = new THREE.Group(); pick.position.set(0, -0.56, 0.05); a.add(pick); pick.add(at(cyl(0.04, 0.05, 1.15, woodM, 6), 0, 0.35, 0)); pick.add(at(box(0.16, 0.16, 0.95, steel), 0, 0.92, 0.1)); var pcone = cone(0.11, 0.3, steel, 5); pcone.rotation.x = Math.PI / 2; pick.add(at(pcone, 0, 0.92, 0.72)); }
    });
    var headG = new THREE.Group(); headG.position.y = 1.5; rig.add(headG); headG.add(sph(0.33, skin, 12, 9));
    var beard = sph(0.3, beardM, 10, 8); beard.scale.set(1, 1.15, 0.72); headG.add(at(beard, 0, -0.22, 0.2));
    [-1, 1].forEach(function (s) { var eye = sph(0.045, 0x1e232c, 6, 5); eye.castShadow = false; headG.add(at(eye, s * 0.12, 0.03, 0.3)); });
    var nose = sph(0.06, mat(0xd99a7a), 6, 5); nose.castShadow = false; headG.add(at(nose, 0, -0.07, 0.38));
    var helmet = sph(0.37, steel, 12, 8); helmet.scale.set(1, 0.72, 1); headG.add(at(helmet, 0, 0.18, 0));
    var brim = mk(new THREE.TorusGeometry(0.36, 0.06, 6, 14), mat(0x77869a, { metalness: 0.55, roughness: 0.45 })); brim.rotation.x = Math.PI / 2; headG.add(at(brim, 0, 0.14, 0));
    var lamp = sph(0.09, basic(0xffe38a), 8, 6); lamp.castShadow = false; headG.add(at(lamp, 0, 0.5, 0.3));
    var hem = mk(new THREE.TorusGeometry(0.5, 0.06, 6, 14), furM); hem.rotation.x = Math.PI / 2; rig.add(at(hem, 0, 0.5, 0));
    if (!noShadow) g.add(contactShadow(0.66));
    return { root: g, rig: rig, glb: null };
  }
  function makeLyra(noShadow) {
    var g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
    var cloak = mat(0x2f5d50), cloakD = mat(0x223f3a), furM = mat(0xe6dcc6), skin = mat(0xf0c19c), boot = mat(0x3a2b1e), red = mat(0xb8433a), woodM = mat(0x7a5230);
    [-1, 1].forEach(function (s) { rig.add(at(cyl(0.1, 0.11, 0.5, cloakD, 7), s * 0.14, 0.38, 0)); rig.add(at(box(0.2, 0.15, 0.34, boot), s * 0.14, 0.09, 0.06)); });
    rig.add(at(cone(0.52, 1.35, cloak, 10), 0, 0.92, 0));
    var hem = mk(new THREE.TorusGeometry(0.5, 0.065, 6, 14), furM); hem.rotation.x = Math.PI / 2; rig.add(at(hem, 0, 0.27, 0));
    [-1, 1].forEach(function (s) { var arm = cyl(0.085, 0.095, 0.42, cloak, 7); arm.rotation.z = s * 0.85; rig.add(at(arm, s * 0.42, 1.02, 0.02)); rig.add(at(sph(0.105, furM, 7, 5), s * 0.6, 0.86, 0.05)); });
    var hood = sph(0.33, cloak, 12, 9); hood.scale.set(1, 0.98, 1); rig.add(at(hood, 0, 1.5, 0));
    var face = sph(0.25, skin, 11, 8); face.scale.set(0.95, 0.9, 0.72); rig.add(at(face, 0, 1.47, 0.18));
    var hrim = mk(new THREE.TorusGeometry(0.23, 0.065, 6, 14), furM); rig.add(at(hrim, 0, 1.48, 0.3));
    [-1, 1].forEach(function (s) { var eye = sph(0.04, 0x22303a, 6, 5); eye.castShadow = false; rig.add(at(eye, s * 0.09, 1.5, 0.37)); });
    rig.add(at(cone(0.07, 0.2, red, 5), 0, 1.86, -0.02));
    rig.add(at(cone(0.12, 0.3, furM, 6), 0, 1.26, 0.3));
    var bow = mk(new THREE.TorusGeometry(0.42, 0.035, 6, 16, Math.PI * 1.3), woodM); bow.rotation.z = Math.PI * 0.85; rig.add(at(bow, -0.44, 1.0, 0.26));
    var quiver = cyl(0.1, 0.11, 0.55, mat(0x6a4426), 7); quiver.rotation.z = 0.45; rig.add(at(quiver, 0.24, 1.12, -0.28));
    rig.add(at(cone(0.09, 0.2, red, 5), 0.37, 1.42, -0.28));
    if (!noShadow) g.add(contactShadow(0.66));
    return { root: g, rig: rig, glb: null };
  }

  function makeIronNode() {
    var g = new THREE.Group(), base = new THREE.Group(), oreM = mat(0xb8743c, { flatShading: true, roughness: 0.45, metalness: 0.55 }), oreM2 = mat(0x8d9bb0, { flatShading: true, roughness: 0.4, metalness: 0.6 });
    g.add(base); var rockM = mat(0x4c5668, { flatShading: true, roughness: 0.9, metalness: 0.08 });
    [[0, 0.62, 0, 0.95, 1.0], [0.62, 0.42, 0.3, 0.52, 0.9], [-0.55, 0.38, -0.25, 0.5, 0.85], [0.15, 0.36, -0.62, 0.45, 0.9]].forEach(function (c, i) { var r = mk(new THREE.DodecahedronGeometry(1, 0), rockM); r.position.set(c[0], c[1], c[2]); r.scale.set(c[3], c[3] * c[4], c[3] * 0.95); r.rotation.set(i * 0.7, i * 1.3, i * 0.4); base.add(r); });
    var cap = sph(1, snowM, 9, 6); cap.scale.set(0.55, 0.16, 0.5); at(cap, -0.15, 1.3, -0.22); base.add(cap);
    [[-0.25, 1.3, 0.45, 0.26, oreM], [0.4, 1.16, 0.5, 0.22, oreM2], [0.05, 1.66, 0.05, 0.24, oreM], [-0.55, 1.02, 0.42, 0.2, oreM2], [0.68, 0.9, 0.4, 0.19, oreM], [-0.1, 0.98, 0.8, 0.2, oreM2]].forEach(function (c, i) { var o = mk(i % 2 ? new THREE.OctahedronGeometry(c[3], 0) : new THREE.DodecahedronGeometry(c[3], 0), c[4]); o.position.set(c[0], c[1], c[2]); o.rotation.set(i, i * 2.1, i * 0.6); g.add(o); });
    var sh = contactShadow(1.1); g.userData.shadow = sh; g.userData.base = base; g.add(sh); return g;
  }
  function makeCrystalNode() {
    var g = new THREE.Group(), base = new THREE.Group(), rockM = mat(0x55627a, { flatShading: true, roughness: 0.92 });
    var cm = lin(new THREE.MeshStandardMaterial({ color: 0x7fe0ff, transparent: true, opacity: 0.84, roughness: 0.12, metalness: 0.25, emissive: 0x2bb7e8, emissiveIntensity: 1.1, depthWrite: false })), cm2 = lin(new THREE.MeshStandardMaterial({ color: 0xcdf5ff, transparent: true, opacity: 0.72, roughness: 0.1, metalness: 0.2, emissive: 0x7fe3ff, emissiveIntensity: 0.9, depthWrite: false }));
    var b0 = mk(new THREE.DodecahedronGeometry(1, 0), rockM); b0.scale.set(0.95, 0.42, 0.9); b0.position.y = 0.26; base.add(b0);
    var cap = sph(1, snowM, 8, 5); cap.scale.set(0.42, 0.14, 0.4); at(cap, 0.1, 0.66, 0.38); base.add(cap);
    [[0, 1.55, 0, 0.42, 2.1, 0, 0, cm], [0.44, 1.1, 0.25, 0.3, 1.5, 0, -0.4, cm2], [-0.42, 1.05, -0.22, 0.28, 1.45, 0, 0.42, cm2], [0.2, 0.95, -0.44, 0.24, 1.25, 0.36, 0, cm], [-0.24, 0.92, 0.44, 0.23, 1.15, -0.42, 0, cm2]].forEach(function (c) { var cr = new THREE.Mesh(new THREE.ConeGeometry(c[3], c[4], 5), c[7]); cr.position.set(c[0], c[1], c[2]); cr.rotation.set(c[5], 0, c[6]); cr.castShadow = false; g.add(cr); });
    var glow = glowSprite(glowTex('120,225,255'), 4.2, 0.42); glow.position.y = 1.6; g.add(glow);
    var sh = contactShadow(1.15); g.userData.shadow = sh; g.userData.glow = glow; g.userData.base = base; g.userData.keep = [sh, glow]; g.add(base); g.add(sh); return g;
  }

  function makeIceCage(x, z) {
    var g = new THREE.Group(); g.position.set(x, terrainH(x, z), z); scene.add(g);
    var core = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 0), iceMat); core.scale.set(0.85, 1.45, 0.85); core.position.y = 1.35; g.add(core);
    var sh2 = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.9, 5), iceMat2); sh2.position.set(0.55, 1.0, 0.35); sh2.rotation.z = -0.35; g.add(sh2);
    var sh3 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.5, 5), iceMat2); sh3.position.set(-0.5, 0.8, -0.3); sh3.rotation.z = 0.4; g.add(sh3);
    var base = sph(1, snowM, 10, 6); base.scale.set(1.15, 0.25, 1.05); base.position.y = 0.1; g.add(base);
    var glow = glowSprite(glowTex('110,220,255'), 4.8, 0.5); glow.position.y = 1.35; g.add(glow);
    var light = new THREE.PointLight(0x63d8ff, 1.5, 9, 1.8); light.position.y = 1.4; g.add(light);
    g.add(contactShadow(1.12));
    var cage = { group: g, core: core, glow: glow, light: light, x: x, z: z }; iceCages.push(cage); return cage;
  }

  var bran = makeBran(); bran.root.visible = false; scene.add(bran.root);
  bran.x = BRAN_SPOT.x; bran.z = BRAN_SPOT.z; bran.face = 0; bran.state = 'mine'; bran.target = null; bran.swingT = 0; bran.anim = 0;
  var lyra = makeLyra(); lyra.root.visible = false; scene.add(lyra.root);
  lyra.x = LYRA_SPOT.x; lyra.z = LYRA_SPOT.z; lyra.face = 0; lyra.shootCd = 1.2; lyra.shooting = 0; lyra.anim = 0;
  var branCrystal = makeIceCage(BRAN_SPOT.x, BRAN_SPOT.z), lyraCrystal = makeIceCage(LYRA_SPOT.x, LYRA_SPOT.z);
  var miniBran = makeBran(true); miniBran.root.scale.setScalar(0.62); miniBran.root.position.y = 0.12; branCrystal.group.add(miniBran.root);
  var miniLyra = makeLyra(true); miniLyra.root.scale.setScalar(0.62); miniLyra.root.position.y = 0.12; lyraCrystal.group.add(miniLyra.root);

  function makeShrine() {
    var g = new THREE.Group(), base = new THREE.Group(), fx = new THREE.Group(), st = mat(0x8492ab, { flatShading: true, roughness: 0.9 }), stD = mat(0x5c6a82, { flatShading: true, roughness: 0.93 }), gold = mat(0xffc85a, { emissive: 0xff9a2e, emissiveIntensity: 1.5, metalness: 0.55, roughness: 0.3 });
    g.add(base); g.add(fx);
    base.add(at(cyl(2.7, 3.05, 0.34, stD, 14), 0, 0.17, 0));
    base.add(at(cyl(2.05, 2.5, 0.3, st, 14), 0, 0.49, 0));
    base.add(at(box(2.4, 0.18, 0.9, stD), 0, 0.09, 3.25)); base.add(at(box(1.7, 0.36, 0.65, st), 0, 0.18, 2.85));
    base.add(at(cyl(0.95, 1.2, 0.55, st, 10), 0, 0.92, -0.15)); base.add(at(box(1.5, 0.2, 1.5, stD), 0, 1.26, -0.15));
    base.add(at(cyl(0.16, 0.3, 1.5, st, 6), 0, 2.1, -0.15));
    var colRing = mk(new THREE.TorusGeometry(0.26, 0.05, 6, 12), gold); colRing.rotation.x = Math.PI / 2; base.add(at(colRing, 0, 2.6, -0.15));
    [[-1.95, -0.9, 3.1], [1.95, -0.9, 3.1], [-2.15, 0.75, 2.3], [2.15, 0.75, 2.3]].forEach(function (p, i) {
      base.add(at(cyl(0.28, 0.36, p[2], st, 7), p[0], 0.64 + p[2] / 2, p[1])); base.add(at(box(0.86, 0.22, 0.86, stD), p[0], 0.64 + p[2] + 0.1, p[1]));
      if (i < 2) base.add(at(sph(0.42, snowM, 8, 5), p[0], 0.64 + p[2] + 0.26, p[1]));
      var band = mk(new THREE.TorusGeometry(0.31, 0.05, 6, 12), gold); band.rotation.x = Math.PI / 2; base.add(at(band, p[0], 0.64 + p[2] * 0.62, p[1]));
    });
    base.add(at(box(4.7, 0.32, 0.5, stD), 0, 3.68, -0.9)); var lintel = mk(new THREE.TorusGeometry(0.42, 0.06, 6, 14), gold); lintel.rotation.x = Math.PI / 2; base.add(at(lintel, 0, 3.68, 0.3));
    var orb = new THREE.Group(); orb.position.y = 3.25; fx.add(orb);
    orb.add(mk(new THREE.OctahedronGeometry(0.46, 0), gold));
    var halo = mk(new THREE.TorusGeometry(0.8, 0.055, 6, 22), gold); halo.rotation.x = Math.PI / 2; orb.add(halo);
    for (var i = 0; i < 8; i++) { var ra = i / 8 * TAU; orb.add(at(sph(0.085, gold, 6, 5), Math.cos(ra) * 0.98, 0, Math.sin(ra) * 0.98)); }
    var glow = glowSprite(glowTex('255,196,96'), 8.5, 0.55); glow.position.y = 3.25; fx.add(glow);
    var light = new THREE.PointLight(0xffbf5a, 2.2, 18, 1.8); light.position.y = 3.4; fx.add(light);
    g.add(contactShadow(3.15));
    g.userData = { base: base, fx: fx, orb: orb, glow: glow, light: light, orbY: 3.25 };
    return g;
  }
  function makeRuinWall(w, h) {
    var g = new THREE.Group(), base = new THREE.Group(), st = mat(0x6f7d94, { flatShading: true, roughness: 0.92 }), stD = mat(0x566479, { flatShading: true, roughness: 0.94 }); g.add(base);
    for (var i = 0; i < 5; i++) { var bw = w / 5, hh = h * (i === 4 ? 0.5 : 0.8 + sr() * 0.22); base.add(at(box(bw * 0.96, hh, 0.55, i % 2 ? st : stD), -w / 2 + bw * (i + 0.5), hh / 2, 0)); if (i === 0 || i === 2) base.add(at(box(bw * 0.9, 0.1, 0.5, snowM), -w / 2 + bw * (i + 0.5), hh + 0.05, 0)); }
    var chunk = mk(new THREE.DodecahedronGeometry(0.24, 0), stD); at(chunk, w * 0.44, 0.14, 0.55); chunk.rotation.set(0.4, 0.8, 0.2); base.add(chunk);
    var sh = contactShadow(1.35); g.userData = { base: base, shadow: sh }; g.add(sh); return g;
  }

  var shrine = { x: SHRINE_SPOT.x, z: SHRINE_SPOT.z, claimed: false, orbY: 3.25 };
  shrine.mesh = makeShrine(); shrine.mesh.position.set(shrine.x, terrainH(shrine.x, shrine.z), shrine.z); shrine.mesh.rotation.y = Math.atan2(-shrine.x, -shrine.z); scene.add(shrine.mesh);
  (function placeRuins() {
    var gap = Math.atan2(-shrine.z, -shrine.x); // leave the overgrown entrance facing camp
    for (var i = 0; i < 6; i++) { var a = gap + 0.72 + i * (TAU - 1.44) / 5, R = 8.6, x = shrine.x + Math.cos(a) * R, z = shrine.z + Math.sin(a) * R; var g = makeRuinWall(2.4, 1.65 + (i % 3) * 0.08); g.position.set(x, terrainH(x, z), z); g.rotation.y = a - Math.PI / 2; scene.add(g); ruins.push({ group: g, x: x, z: z, rot: g.rotation.y, glb: null, keep: [g.userData.shadow] }); }
  })();

  (function placeNodes() {
    var i, tries, a, rad, x, z, ok, j, kind, g, bs, rotY, rk, y;
    var IRON_COUNT = 86, CRYSTAL_COUNT = 86, TOTAL = IRON_COUNT + CRYSTAL_COUNT;
    for (i = 0; i < TOTAL; i++) {
      kind = i < IRON_COUNT ? 'iron' : 'crystal'; ok = false;
      for (tries = 0; tries < 500; tries++) {
        a = sr() * TAU; if (kind === 'iron') rad = sr() < 0.55 ? 160 + sr() * 138 : 312 + sr() * 150; else rad = 318 + sr() * (WORLD_R - 330); // Iron Veins: Frozen Pines + Frostpeak Ruins; Frost Crystals: Ruins, Bonefields + Aurora Glacier
        x = Math.cos(a) * rad; z = Math.sin(a) * rad; ok = true;
        if (nearPOI(x, z, 0.5)) ok = false;
        if (ok && (dist2(x, z, BRAN_SPOT.x, BRAN_SPOT.z) < 5.5 * 5.5 || dist2(x, z, LYRA_SPOT.x, LYRA_SPOT.z) < 5.5 * 5.5)) ok = false;
        for (j = 0; ok && j < trees.length; j++) if (trees[j].alive && dist2(x, z, trees[j].x, trees[j].z) < 3.4 * 3.4) ok = false;
        for (j = 0; ok && j < rocks.length; j++) if (rocks[j].alive && dist2(x, z, rocks[j].x, rocks[j].z) < 3.4 * 3.4) ok = false;
        for (j = 0; ok && j < ruins.length; j++) if (dist2(x, z, ruins[j].x, ruins[j].z) < 3.0 * 3.0) ok = false;
        for (j = 0; ok && j < nodes.length; j++) if (dist2(x, z, nodes[j].x, nodes[j].z) < 12.0 * 12.0) ok = false;
        if (ok) break;
      }
      if (!ok) continue;
      g = kind === 'iron' ? makeIronNode() : makeCrystalNode(); bs = 0.92 + sr() * 0.16; rotY = sr() * TAU; y = terrainH(x, z); at(g, x, y, z); g.rotation.y = rotY; g.scale.setScalar(bs); scene.add(g);
      rk = kind === 'iron' ? (sr() < 0.5 ? 'rock_s5' : 'rock_s6') : (sr() < 0.5 ? 'rock_s3' : 'rock_s2');
      nodes.push({ kind: kind, group: g, x: x, z: z, y: y, baseS: bs, baseRot: rotY, rockKey: rk, barH: kind === 'iron' ? 2.45 : 2.95, hp: kind === 'iron' ? 5 : 4, maxHp: kind === 'iron' ? 5 : 4, alive: true, regrow: 0, shake: 0, grow: 1, barTimer: 0, glb: null, keep: g.userData.keep, shadow: g.userData.shadow });
    }
  })();

  function makeGolem() { // procedural fallback for frost_golem.glb — chunky ice-rock brute (~2.2m before 1.3x scale)
    var g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
    var rock = mat(0x5b6f8c, { flatShading: true, roughness: 0.88 }), rockD = mat(0x3e4c63, { flatShading: true, roughness: 0.9 });
    var iceM = lin(new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x2bb7e8, emissiveIntensity: 1.15, roughness: 0.15, metalness: 0.15, flatShading: true }));
    var eyeM = lin(new THREE.MeshStandardMaterial({ color: 0xaef3ff, emissive: 0x5fe0ff, emissiveIntensity: 2.6, roughness: 0.3 }));
    [-1, 1].forEach(function (s) { rig.add(at(box(0.4, 0.56, 0.46, rockD), s * 0.36, 0.28, 0)); rig.add(at(box(0.5, 0.18, 0.62, rock), s * 0.38, 0.09, 0.08)); });
    var torso = mk(new THREE.DodecahedronGeometry(0.76, 0), rock); torso.scale.set(1.05, 1.0, 0.84); rig.add(at(torso, 0, 1.08, 0));
    rig.add(at(mk(new THREE.OctahedronGeometry(0.18, 0), eyeM), 0, 1.16, 0.56));
    [-1, 1].forEach(function (s) {
      var sh = mk(new THREE.DodecahedronGeometry(0.4, 0), rock); sh.scale.set(1, 0.85, 1); rig.add(at(sh, s * 0.82, 1.5, 0));
      rig.add(at(cyl(0.24, 0.29, 0.74, rockD, 7), s * 0.92, 1.02, 0.04));
      var fist = mk(new THREE.DodecahedronGeometry(0.34, 0), rock); fist.scale.set(1, 0.9, 1); rig.add(at(fist, s * 0.95, 0.48, 0.14));
      var cr = cone(0.14, 0.56, iceM, 5); cr.position.set(s * 0.86, 1.86, -0.04); cr.rotation.z = -s * 0.35; rig.add(cr);
    });
    var head = mk(new THREE.DodecahedronGeometry(0.36, 0), rock); head.scale.set(1, 0.88, 0.92); rig.add(at(head, 0, 1.9, 0.06));
    [-1, 1].forEach(function (s) { var eye = sph(0.07, eyeM, 7, 5); eye.castShadow = false; rig.add(at(eye, s * 0.14, 1.95, 0.37)); });
    rig.add(at(cone(0.17, 0.46, iceM, 5), 0, 2.34, -0.02));
    return { root: g, rig: rig, glb: null };
  }
  function makeMonarch() { // procedural fallback for frost_monarch.glb — towering ice king with crown, cape and frost core
    var g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
    var armor = mat(0x6f86b8, { metalness: 0.45, roughness: 0.4, flatShading: true }), armorD = mat(0x3c4c78, { metalness: 0.4, roughness: 0.5, flatShading: true }), capeM = mat(0x243a6b, { roughness: 0.9 });
    var iceM = lin(new THREE.MeshStandardMaterial({ color: 0xa9efff, emissive: 0x38c8ff, emissiveIntensity: 1.25, roughness: 0.12, metalness: 0.2, flatShading: true }));
    var eyeM = lin(new THREE.MeshStandardMaterial({ color: 0xd6fbff, emissive: 0x6fe8ff, emissiveIntensity: 3.0, roughness: 0.3 }));
    [-1, 1].forEach(function (s) { rig.add(at(cyl(0.2, 0.26, 0.86, armorD, 7), s * 0.3, 0.43, 0)); rig.add(at(box(0.4, 0.2, 0.58, armor), s * 0.3, 0.1, 0.1)); });
    var cape = box(1.3, 2.1, 0.1, capeM); cape.position.set(0, 1.42, -0.48); cape.rotation.x = 0.12; rig.add(cape);
    rig.add(at(cyl(0.54, 0.44, 1.12, armor, 8), 0, 1.38, 0));
    rig.add(at(mk(new THREE.OctahedronGeometry(0.17, 0), eyeM), 0, 1.48, 0.5));
    [-1, 1].forEach(function (s) {
      var pa = mk(new THREE.DodecahedronGeometry(0.36, 0), armor); pa.scale.set(1.1, 0.8, 1); rig.add(at(pa, s * 0.72, 1.9, 0));
      var arm = cyl(0.15, 0.17, 0.82, armorD, 7); arm.rotation.z = s * 0.18; rig.add(at(arm, s * 0.86, 1.38, 0.04));
      rig.add(at(mk(new THREE.DodecahedronGeometry(0.26, 0), armor), s * 0.93, 0.9, 0.14));
      var spike = cone(0.12, 0.52, iceM, 5); spike.position.set(s * 0.84, 2.24, 0); spike.rotation.z = -s * 0.3; rig.add(spike);
    });
    var head = sph(0.36, armor, 12, 9); head.scale.set(0.95, 1.05, 0.92); rig.add(at(head, 0, 2.36, 0.05));
    [-1, 1].forEach(function (s) { var eye = sph(0.062, eyeM, 7, 5); eye.castShadow = false; rig.add(at(eye, s * 0.14, 2.42, 0.36)); });
    var beard = cone(0.26, 0.62, iceM, 6); beard.rotation.x = Math.PI; rig.add(at(beard, 0, 2.0, 0.26));
    for (var i = 0; i < 5; i++) { var ca = (i - 2) * 0.26, cr = cone(0.095, 0.46 + (i === 2 ? 0.24 : 0), iceM, 5); cr.position.set(Math.sin(ca) * 0.36, 2.74 + (i === 2 ? 0.14 : 0), 0.05); cr.rotation.z = -ca * 0.6; rig.add(cr); }
    var aura = new THREE.PointLight(0x5fd8ff, 2.0, 12, 1.7); at(aura, 0, 2.0, 0.4); g.add(aura); g.userData.aura = aura;
    var ag = glowSprite(glowTex('110,220,255'), 6.5, 0.42); at(ag, 0, 1.7, 0); g.add(ag);
    return { root: g, rig: rig, glb: null };
  }

  var entities = [], spawnT = 1.5, warnT = 5, bmSpawned = 0, arrowsFired = 0;
  /* Wildlife & predator catalogue (Poly Art animal packs: wolves, bears, boars, deer, foxes, rabbits — rooted at y = terrain height). */
  var KIND_INFO = {
    rabbit: { family: 'rabbit', hostile: false, wild: true, skittish: true, hp: 12, speed: 4.6, radius: 0.5, dmg: 0, meat: 1, baitCh: 0.62, models: ['rabbit', 'rabbit', 'rabbit_arctic', 'rabbit_brown'], label: 'Snow Rabbit', barY: 1.25, floatY: 0.85, hitY: 0.55, wander: 2.3, fleeAt: 8.5, fleeSpd: 5.9, habitat: [18, WORLD_R - 12], ambient: 16 },
    fox: { family: 'fox', hostile: false, wild: true, skittish: true, hp: 26, speed: 5.2, radius: 0.62, dmg: 0, meat: 1, baitCh: 0.5, gold: 0.14, models: ['fox', 'fox', 'fox_arctic', 'fox_ember'], label: 'Red Fox', barY: 1.45, floatY: 1.0, hitY: 0.7, wander: 2.4, fleeAt: 10.5, fleeSpd: 7.4, habitat: [64, WORLD_R - 12], ambient: 8 },
    deer: { family: 'deer', hostile: false, wild: true, skittish: true, hp: 54, speed: 5.4, radius: 0.95, dmg: 0, meat: 3, baitCh: 0.3, models: ['deer_stag', 'deer_stag_alt', 'deer_doe', 'deer_doe', 'deer_calf', 'deer_frost'], label: 'Deer', barY: 2.75, floatY: 2.0, hitY: 1.7, wander: 2.1, fleeAt: 13.5, fleeSpd: 7.8, habitat: [76, WORLD_R - 12], ambient: 12 },
    boar: { family: 'boar', hostile: false, wild: true, hp: 88, speed: 4.8, radius: 1.05, dmg: 12, meat: 3, models: ['boar', 'boar', 'boar_red'], label: 'Wild Boar', barY: 1.95, floatY: 1.35, hitY: 1.1, territorial: 7.5, habitat: [84, ZONE_GLACIER - 10], ambient: 5 },
    wolf: { family: 'wolf', hostile: true, hp: 42, dayHp: 4, speed: 4.55, daySpeed: 0.12, radius: 0.95, dmg: 7, dayDmg: 1, dmgCap: 5, meat: 1, models: ['wolf', 'wolf', 'wolf_white', 'wolf_black'], label: 'Frost Wolf', barY: 2.15, floatY: 1.55, hitY: 0.95 },
    bear: { family: 'bear', hostile: true, hp: 108, dayHp: 10, speed: 3.15, radius: 1.35, dmg: 15, dayDmg: 1, dmgCap: 6, meat: 3, models: ['bear', 'bear', 'bear_dark'], label: 'Snow Bear', barY: 3.2, floatY: 2.4, hitY: 1.8, habitat: [140, ZONE_GLACIER + 20], ambient: 2 },
    golem: { family: 'golem', hostile: true, hp: 220, dayHp: 12, speed: 2.5, radius: 1.55, dmg: 22, meat: 4, label: 'Frost Golem', model: 'frost_golem', barY: 3.85, floatY: 2.95, hitY: 1.8 },
    monarch: { family: 'monarch', hostile: true, hp: 950, speed: 3.5, radius: 2.1, dmg: 32, meat: 6, gold: 2, boss: true, final: true, label: 'Frost Monarch', model: 'frost_monarch', barY: 5.55, floatY: 4.6, hitY: 2.8 },
    alpha: { family: 'alpha', hostile: true, hp: 320, dayHp: 14, speed: 4.3, radius: 1.7, dmg: 20, dayDmg: 1, dmgCap: 8, meat: 4, gold: 1, boss: true, label: 'Blood Alpha', barY: 3.95, floatY: 2.95, model: 'wolf_black', modelScale: 2.15, hitY: 2.2 },
    /* ----- elite & rare beasts of the outer Frostwilds (existing Poly Art models, new behaviours & drops) ----- */
    direwolf: { family: 'wolf', hostile: true, elite: true, hp: 125, dayHp: 8, speed: 4.85, daySpeed: 0.08, radius: 1.15, dmg: 13, dayDmg: 0.8, dmgCap: 6, meat: 2, fur: 2, bone: 3, fang: 1, models: ['wolf_black', 'wolf_black', 'wolf'], label: 'Dire Wolf', barY: 2.65, floatY: 1.9, hitY: 1.15, habitat: [ZONE_PINES + 34, WORLD_R - 14], ambient: 3 },
    ironboar: { family: 'boar', hostile: false, wild: true, elite: true, hp: 185, dayHp: 10, speed: 4.7, radius: 1.25, dmg: 19, dayDmg: 0.8, dmgCap: 6, meat: 4, fur: 1, bone: 4, fang: 0.5, iron: 2, models: ['boar_red', 'boar_red'], label: 'Ironhide Boar', barY: 2.45, floatY: 1.7, hitY: 1.25, territorial: 8.5, habitat: [ZONE_BONEFIELDS - 40, WORLD_R - 14], ambient: 3 },
    froststag: { family: 'deer', hostile: false, wild: true, elite: true, skittish: true, hp: 135, dayHp: 4, speed: 6.3, radius: 1.05, dmg: 0, meat: 5, fur: 2, bone: 3, antler: 2, models: ['deer_frost', 'deer_stag_alt'], label: 'Frost Stag', barY: 3.0, floatY: 2.15, hitY: 1.85, wander: 2.3, fleeAt: 16, fleeSpd: 8.6, habitat: [ZONE_RUINS + 10, WORLD_R - 14], ambient: 4 },
    cavebear: { family: 'bear', hostile: true, elite: true, hp: 290, dayHp: 14, speed: 3.4, radius: 1.5, dmg: 26, dayDmg: 1, dmgCap: 8, meat: 4, fur: 4, bone: 6, fang: 2, models: ['bear_hero', 'bear_hero', 'bear_dark'], label: 'Cave Bear', barY: 3.6, floatY: 2.7, hitY: 2.05, habitat: [ZONE_BONEFIELDS, WORLD_R - 14], ambient: 2 },
    emberfox: { family: 'fox', hostile: false, wild: true, elite: true, skittish: true, hp: 46, speed: 5.8, radius: 0.7, dmg: 0, meat: 1, baitCh: 0.5, gold: 0.35, fur: 1, bone: 1, fang: 0.35, models: ['fox_ember'], label: 'Ember Fox', barY: 1.55, floatY: 1.05, hitY: 0.75, wander: 2.5, fleeAt: 11, fleeSpd: 7.9, habitat: [ZONE_RUINS + 26, WORLD_R - 14], ambient: 4 }
  };
  var WILD_KINDS = ['rabbit', 'fox', 'deer', 'boar', 'emberfox', 'froststag', 'ironboar'];
  var MONARCH_PHASES = {
    1: { speed: 3.5, atk: 1.45, novaEvery: 7.0, novaR: 4.2, novaDmg: 18 },
    2: { speed: 3.95, atk: 1.26, novaEvery: 6.0, novaR: 5.0, novaDmg: 22 },
    3: { speed: 4.35, atk: 1.08, novaEvery: 4.8, novaR: 5.6, novaDmg: 26 }
  };
  function pickModel(list) { return list[Math.floor(Math.random() * list.length)]; }
  function blockedSpot(x, z, pad) { // camp, pond, POIs & big props never receive spawns
    pad = pad || 0;
    if (x * x + z * z < (20 + pad) * (20 + pad)) return true;
    if (dist2(x, z, POND.x, POND.z) < Math.pow(POND.r + 2.4 + pad, 2)) return true;
    if (nearPOI(x, z, pad)) return true;
    for (var i = 0; i < solidProps.length; i++) { var s = solidProps[i]; if (dist2(x, z, s.x, s.z) < Math.pow(s.r + 1.2 + pad, 2)) return true; }
    return false;
  }
  function randomSpawn() { // night predators materialise in a ring around the player
    for (var k = 0; k < 40; k++) { var a = rand(0, TAU), r = rand(22, 33), x = player.x + Math.cos(a) * r, z = player.z + Math.sin(a) * r, rr = Math.sqrt(x * x + z * z); if (rr > WORLD_R - 3) continue; if (blockedSpot(x, z, 0)) continue; if (dist2(x, z, player.x, player.z) < 190) continue; return { x: x, z: z }; }
    return { x: clamp(player.x - 22, -(WORLD_R - 6), WORLD_R - 6), z: clamp(player.z + 18, -(WORLD_R - 6), WORLD_R - 6) };
  }
  function ambientSpawn(hab, minP, maxP) { // habitat ring anywhere on the huge map, out of sight of the player
    for (var k = 0; k < 70; k++) { var a = rand(0, TAU), r = rand(hab[0], hab[1]), x = Math.cos(a) * r, z = Math.sin(a) * r, d2 = dist2(x, z, player.x, player.z); if (d2 < minP * minP || d2 > maxP * maxP) continue; if (blockedSpot(x, z, 1.2)) continue; var ok = true; for (var j = 0; j < entities.length; j++) if (!entities[j].dead && dist2(x, z, entities[j].x, entities[j].z) < 5 * 5) { ok = false; break; } if (ok) return { x: x, z: z }; }
    return null;
  }
  function randomSpawnZone3(minR, maxR) { // roaming Frost Golems in a chosen outer ring (Frostpeak Ruins, Bonefields, Aurora Glacier)
    var lo = minR == null ? ZONE_RUINS + 5 : minR, hi = maxR == null ? WORLD_R - 4 : maxR;
    for (var k = 0; k < 90; k++) { var a = rand(0, TAU), r = rand(lo, hi), x = Math.cos(a) * r, z = Math.sin(a) * r; if (blockedSpot(x, z, 1)) continue; if (dist2(x, z, player.x, player.z) < 65 * 65) continue; return { x: x, z: z }; }
    var fa = rand(0, TAU), fr = (lo + hi) * 0.5; return { x: Math.cos(fa) * fr, z: Math.sin(fa) * fr };
  }
  function findBossSpawn() {
    for (var k = 0; k < 60; k++) { var a = rand(0, TAU), r = rand(15, 20.5), x = player.x + Math.cos(a) * r, z = player.z + Math.sin(a) * r, rr = Math.hypot(x, z); if (rr > WORLD_R - 5) continue; if (blockedSpot(x, z, 0)) continue; if (dist2(x, z, player.x, player.z) < 180) continue; return { x: x, z: z }; }
    return { x: clamp(player.x - 14, -(WORLD_R - 8), WORLD_R - 8), z: clamp(player.z + 10, -(WORLD_R - 8), WORLD_R - 8) };
  }
  function countKind(k) { var n = 0; for (var i = 0; i < entities.length; i++) if (!entities[i].dead && entities[i].kind === k) n++; return n; }
  function spawnEntity(kind, x, z, opts) {
    opts = opts || {};
    var info = KIND_INFO[kind] || KIND_INFO.wolf, fam = info.family || 'wolf', dstep = Math.max(0, state.day - 1), model;
    if (fam === 'rabbit') model = makeRabbit();
    else if (fam === 'fox') model = makeCanine({ color: kind === 'emberfox' ? 0xff7a2e : 0xd9722e, belly: 0xf2e6d0, eye: kind === 'emberfox' ? 0xffd24a : 0x1c1c1c, scale: kind === 'emberfox' ? 0.72 : 0.68 });
    else if (fam === 'deer') model = makeCanine({ color: kind === 'froststag' ? 0xbfe8f5 : 0x9a6a48, belly: 0xe8d6bc, eye: kind === 'froststag' ? 0x6fe8ff : 0x1c1c1c, scale: kind === 'froststag' ? 1.45 : 1.15 });
    else if (fam === 'golem') model = makeGolem();
    else if (fam === 'monarch') model = makeMonarch();
    else if (fam === 'bear' || fam === 'boar') model = makeBear();
    else model = makeCanine({});
    var hp0 = (info.hp || 40) + (info.dayHp || 0) * dstep, dmg0 = (info.dmg || 0) + (info.dayDmg || 0) * Math.min(dstep, info.dmgCap || 99), spd0 = (info.speed || 3.5) + (info.daySpeed || 0) * Math.min(dstep, 6);
    var def = { kind: kind, family: fam, hostile: !!info.hostile, hp: hp0, speed: spd0, radius: info.radius || 0.9, dmg: dmg0, meat: info.meat || 0, baitCh: info.baitCh || 0, gold: Math.random() < (info.gold || 0) ? 1 : 0, ambient: (!!info.wild) || (!!info.territorial && !info.hostile), elite: !!info.elite, boss: !!info.boss };
    var dmul = diff(); def.hp = Math.round(def.hp * dmul.hp); def.dmg = Math.round((def.dmg || 0) * dmul.dmg * 10) / 10;
    if (kind === 'monarch') { def.novaCd = 5; def.novaT = 0; def.novaR = 0; def.novaX = 0; def.novaZ = 0; def.phase = 1; }
    if (x == null) { var p = randomSpawn(); x = p.x; z = p.z; }
    def.x = x; def.z = z; def.yaw = rand(0, TAU); def.wt = rand(1, 3); var wa = rand(0, TAU); def.wx = Math.cos(wa); def.wz = Math.sin(wa); def.anim = rand(0, TAU); def.flash = 0; def.atkCd = rand(0.2, 1.1); def.lunge = 0; def.alert = 0; def.dead = false; def.barTimer = 0; def.angry = 0; def.calmT = 0; def.howlT = 0; def.atkAnimT = 0; def.stun = 0;
    def.maxHp = def.hp; def.ambient = !!def.ambient;
    def.modelKey = opts.modelKey || info.model || (info.models ? pickModel(info.models) : kind);
    def.modelScale = opts.modelScale || info.modelScale || (BOB_MODELS[def.modelKey] && BOB_MODELS[def.modelKey].scale) || 1;
    def.model = model; model.root.add(contactShadow(def.radius * (kind === 'alpha' ? 1.25 : kind === 'monarch' ? 1.2 : kind === 'golem' ? 1.3 : 1.5)));
    model.root.position.set(x, terrainH(x, z), z); model.root.rotation.y = def.yaw; attachEnemyBob(def); scene.add(model.root); entities.push(def); return def;
  }
  function populateWildlife() { // spread initial ambient animals over the huge 1,520 m Frostwilds when a run starts
    var n, p, seed = [['deer', 10], ['fox', 6], ['boar', 5], ['rabbit', 12], ['bear', 2], ['froststag', 4], ['emberfox', 3], ['ironboar', 3], ['cavebear', 2], ['direwolf', 3]];
    for (var s = 0; s < seed.length; s++) for (n = 0; n < seed[s][1]; n++) { var info = KIND_INFO[seed[s][0]], hab = info.habitat || [24, WORLD_R - 20]; p = ambientSpawn(hab, 20, 300); if (p) { var se = spawnEntity(seed[s][0], p.x, p.z); se.ambient = true; } }
    // a couple of small herds near the opening camp so the world feels alive from the first minute
    for (n = 0; n < 2; n++) { p = ambientSpawn([60, 150], 30, 100); if (p) { for (var h = 0; h < 3; h++) { var px = p.x + rand(-5, 5), pz = p.z + rand(-5, 5); if (!blockedSpot(px, pz, 0.5)) spawnEntity(n === 0 ? 'deer' : 'rabbit', px, pz); } } }
  }
  function countNonAmbient(k) { var n = 0; for (var i = 0; i < entities.length; i++) if (!entities[i].dead && entities[i].kind === k && !entities[i].ambient) n++; return n; }
  function manageSpawns(dt) {
    spawnT -= dt; if (spawnT > 0) return; spawnT = 2.4;
    var night = state.isNight, bm = state.bloodMoon, day = state.day, i, e, n3 = 0, nWave = 0, nAll = 0, p, info, sp;
    for (i = entities.length - 1; i >= 0; i--) { // cull far-away ambient wildlife so the population stays bounded
      e = entities[i]; if (e.dead) continue;
      var dd = Math.sqrt(dist2(e.x, e.z, player.x, player.z));
      if (e.ambient && !e.wave && !e.boss) { if (e.kind === 'golem') { if (dd > 220 && e.zone === 3) e.dead = true; } else if (dd > 170) e.dead = true; }
    }
    for (i = 0; i < entities.length; i++) { e = entities[i]; if (e.dead) continue; if (e.kind === 'golem') { if (e.zone === 3) n3++; if (e.wave) nWave++; } if (e.hostile) nAll++; }
    // ambient wildlife across the whole 1,520 m Frostwilds (always spawned out of sight, then culled when left far behind)
    for (i = 0; i < WILD_KINDS.length; i++) {
      var k = WILD_KINDS[i]; info = KIND_INFO[k]; if (countKind(k) >= info.ambient) continue;
      if (info.elite) { var pr0 = Math.hypot(player.x, player.z); if (pr0 < info.habitat[0] - 150) continue; } // outer-ring elites wake when you travel out
      p = ambientSpawn(info.habitat, 34, 128); if (p) { sp = spawnEntity(k, p.x, p.z); sp.ambient = true; }
    }
    if (countKind('bear') < (night ? 3 : KIND_INFO.bear.ambient)) {
      var bp = ambientSpawn(KIND_INFO.bear.habitat, night ? 30 : 50, 135);
      if (bp) { var ab = spawnEntity('bear', bp.x, bp.z); ab.ambient = !(night && dist2(bp.x, bp.z, player.x, player.z) < 52 * 52); }
    }
    // ambient outer-ring elites: direwolves (Pines+) and cave bears (Bonefields+)
    ['direwolf', 'cavebear'].forEach(function (ek) {
      var ei = KIND_INFO[ek]; if (countKind(ek) >= ei.ambient) return;
      var pr = Math.hypot(player.x, player.z); if (pr < ei.habitat[0] - 140) return;
      var ep = ambientSpawn(ei.habitat, 36, 128); if (ep) { var ee = spawnEntity(ek, ep.x, ep.z); ee.ambient = true; }
    });
    // night packs: frost wolves (more on a Blood Moon) + direwolves + snow bears closing in on the camp
    var wantW = night ? (bm ? 4 : Math.min(2 + Math.floor(day / 2), 4)) : 0;
    if (countKind('wolf') < wantW) { var wf = spawnEntity('wolf'); if (Math.random() < 0.35) wf.howlT = 2.2; }
    if (night && day >= 6) { var wantDW = day >= 13 ? 2 : 1; if (countNonAmbient('direwolf') < wantDW) { var dwf = spawnEntity('direwolf'); if (Math.random() < 0.5) dwf.howlT = 2.0; } }
    if (night && countKind('bear') < 2) { var nb = spawnEntity('bear'); nb.ambient = false; var nd = Math.sqrt(dist2(nb.x, nb.z, player.x, player.z)); if (nd > 46) { nb.dead = true; } }
    if (night && day >= 11 && countNonAmbient('cavebear') < 1) { var cb = spawnEntity('cavebear'); cb.ambient = false; }
    if (bm && !bmSpawned) { bmSpawned = 1; if (countKind('alpha') < 1) { var al = spawnEntity('alpha'); al.howlT = 2.4; } }
    if (day >= 13) { // Frost Golems roam Frostpeak Ruins (Zone 3) & the outer rings, and join night waves from Day 13 onward
      var wantZ3 = 2 + (day >= 19 ? 1 : 0) + (day >= 25 ? 1 : 0);
      if (n3 < wantZ3) { var zp = n3 < 2 ? randomSpawnZone3(ZONE_RUINS + 5, ZONE_BONEFIELDS - 8) : randomSpawnZone3(ZONE_BONEFIELDS + 8, WORLD_R - 8); var ge = spawnEntity('golem', zp.x, zp.z); ge.zone = 3; ge.ambient = true; }
      var wantNightG = night ? Math.min(1 + Math.floor((day - 13) / 6), 3) : 0;
      if (nWave < wantNightG) { var we = spawnEntity('golem'); we.wave = true; we.ambient = false; }
    }
    if (state.siege && !state.victory && countKind('monarch') > 0) { // Final Siege adds
      if (countKind('wolf') < wantW + 2) spawnEntity('wolf');
      if (countKind('bear') < 3) { var sb2 = spawnEntity('bear'); sb2.ambient = false; }
      if (nAll < 8) { var sg = spawnEntity('golem'); sg.wave = true; sg.ambient = false; }
    }
  }
  function forwardDot(tx, tz) { var dx = tx - player.x, dz = tz - player.z, d = Math.hypot(dx, dz) || 1; return (Math.sin(player.yaw) * dx + Math.cos(player.yaw) * dz) / d; }
  function moveEnt(e, ax, az, sp, dt, turn) {
    var slowF = 1;
    for (var fi = 0; fi < buildings.length; fi++) { var fbb = buildings[fi]; if (fbb.type !== 'fence' && fbb.type !== 'stone_wall') continue; if (dist2(e.x, e.z, fbb.x, fbb.z) < 2.9 * 2.9) { slowF = 0.58; break; } }
    if (e.hostile && !e.boss) { for (var ti = 0; ti < buildings.length; ti++) { var tb = buildings[ti]; if (tb.type === 'bone_totem' && dist2(e.x, e.z, tb.x, tb.z) < 15 * 15) { slowF = Math.min(slowF, 0.7); break; } } } // Bone Totem wards predators within 15 m
    var m = Math.hypot(ax, az) || 1, nx = e.x + ax / m * sp * slowF * dt, nz = e.z + az / m * sp * slowF * dt, nr = Math.sqrt(nx * nx + nz * nz), nlim = WORLD_R - 0.8; if (nr > nlim) { nx *= nlim / nr; nz *= nlim / nr; }
    for (var i = 0; i < solidProps.length; i++) { var s = solidProps[i], dx = nx - s.x, dz = nz - s.z, d2 = dx * dx + dz * dz, rr = s.r + 0.45; if (d2 < rr * rr && d2 > 1e-4) { var d = Math.sqrt(d2), push = (rr - d) / d; nx += dx * push; nz += dz * push; } }
    for (var bi2 = 0; bi2 < buildings.length; bi2++) { var bb2 = buildings[bi2], bx2 = nx - bb2.x, bz2 = nz - bb2.z, bd2 = bx2 * bx2 + bz2 * bz2, br2 = bb2.radius * 0.82 + (e.radius || 0.6) * 0.78; if (bd2 < br2 * br2 && bd2 > 1e-4) { var bd = Math.sqrt(bd2), pushB = (br2 - bd) / bd; nx += bx2 * pushB; nz += bz2 * pushB; } }
    e.model.vx = nx - e.x; e.model.vz = nz - e.z; e.x = nx; e.z = nz; if (Math.abs(e.model.vx) + Math.abs(e.model.vz) > 1e-5) { var ty = Math.atan2(e.model.vx, e.model.vz), dy = ty - e.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU; e.yaw += dy * Math.min(1, turn * dt * 10); }
    e.model.root.position.set(e.x, terrainH(e.x, e.z), e.z); e.model.root.rotation.y = e.yaw;
  }
  function animateBeast(e, dt, moving) {
    var lmax = e.lungeMax || 0.28;
    e.atkAnimT = Math.max(0, (e.atkAnimT || 0) - dt); e.howlT = Math.max(0, (e.howlT || 0) - dt);
    if (e.model.glb) { // skinned Poly Art model: idle / walk / run / attack / howl / growl clips
      var glb = e.model.glb, fast = false;
      if (moving) { var sp = Math.hypot(e.model.vx || 0, e.model.vz || 0) / Math.max(dt, 1e-4); fast = sp > (e.speed || 3) * 0.55; }
      if (e.howlT > 0 && glb.actions.howl) glb.playClip('howl', 1.15, 0.12);
      else if (e.atkAnimT > 0 && glb.actions.attack) glb.playClip('attack', e.kind === 'monarch' ? 1.9 : 2.3, 0.08);
      else if (!moving) glb.playClip(e.angry && glb.actions.growl ? 'growl' : 'idle', 1);
      else glb.playClip(fast ? 'run' : 'walk', e.kind === 'rabbit' ? (fast ? 2.1 : 1.5) : e.kind === 'fox' ? (fast ? 1.7 : 1.25) : e.kind === 'deer' ? (fast ? 1.5 : 1.1) : e.kind === 'boar' ? (fast ? 1.45 : 1.1) : (e.kind === 'bear' || e.kind === 'cavebear') ? (fast ? 1.35 : 1.0) : (fast ? 1.5 : 1.15), 0.14);
      if (e.lunge > 0) { e.lunge = Math.max(0, e.lunge - dt); glb.root.position.z = Math.sin((1 - e.lunge / lmax) * Math.PI) * (e.boss ? 0.55 : 0.28); } else glb.root.position.z = 0;
      if (e.boss && e.model.root.userData.aura) e.model.root.userData.aura.intensity = 1.7 + Math.sin(state.t * 6) * 0.5;
      return;
    }
    e.anim += dt * (moving ? (e.kind === 'bear' ? 7 : e.kind === 'golem' ? 5 : e.kind === 'monarch' ? 6 : 11) : 2.2); var rig = e.model.rig, base = (e.kind === 'alpha' || e.kind === 'monarch') ? 1.7 : 1; rig.position.y = moving ? Math.abs(Math.sin(e.anim)) * (e.kind === 'bear' || e.kind === 'golem' ? 0.07 : e.kind === 'monarch' ? 0.06 : 0.12) * base : 0; rig.rotation.x = moving ? Math.sin(e.anim) * 0.03 : Math.sin(e.anim * 0.7) * 0.012; if (e.lunge > 0) { e.lunge = Math.max(0, e.lunge - dt); rig.position.z = Math.sin((1 - e.lunge / lmax) * Math.PI) * 0.5 * base; if (e.kind === 'monarch') rig.rotation.x = -Math.sin((1 - e.lunge / lmax) * Math.PI) * 0.5; } else rig.position.z = 0; if (e.boss && e.model.root.userData.aura) e.model.root.userData.aura.intensity = 1.7 + Math.sin(state.t * 6) * 0.5;
  }
  function nearBoneTotem(x, z) { for (var i = 0; i < buildings.length; i++) { var b = buildings[i]; if (b.type === 'bone_totem' && dist2(x, z, b.x, b.z) < 15 * 15) return true; } return false; }
  function gainRes(k, n) { if (!n) return; state[k] = (state[k] || 0) + n; if (profile) profile.stats[k] = (profile.stats[k] || 0) + n; }
  function hitEnemy(e, dmg, source) {
    if (e.dead) return;
    if (source !== 'thorns' && nearBoneTotem(e.x, e.z)) dmg *= 1.15; // Bone Totem: +15% damage taken by anything hostile near it
    e.hp -= dmg; e.flash = 1; e.alert = 4; if (e.hostile) e.barTimer = BAR_TIME; var lethal = e.hp <= 0, cls = source === 'arrow' || source === 'bow' ? 'dmg-arrow' : source === 'fireball' ? 'dmg-fire' : source === 'thorns' ? 'dmg-thorns' : (state.ironAxe || state.frostAxe || state.weapon || lethal) ? 'dmg-crit' : 'dmg-player'; spawnFloatText(e.x, enemyFloatY(e), e.z, '-' + Math.round(dmg), cls); var dx = e.x - player.x, dz = e.z - player.z, dd = Math.hypot(dx, dz) || 1, kb = (e.kind === 'monarch' ? 0.12 : e.ambient ? 0.55 : 0.4) * Math.min(1, dmg / 12); e.x += dx / dd * kb; e.z += dz / dd * kb; var kn = Math.sqrt(e.x * e.x + e.z * e.z), klim = WORLD_R - 0.8; if (kn > klim) { e.x *= klim / kn; e.z *= klim / kn; } e.model.root.position.set(e.x, terrainH(e.x, e.z), e.z); sfx.hit(e.boss ? 1 : (e.kind === 'rabbit' || e.kind === 'fox' || e.kind === 'emberfox') ? 0.5 : 0.8);
    var info = KIND_INFO[e.kind];
    if (info && info.territorial && e.hp > 0 && !e.angry) { e.angry = 1; e.hostile = true; e.calmT = 16; e.atkAnimT = 0.4; if (state.started && !state.over) toast(e.kind === 'ironboar' ? 'The Ironhide Boar is enraged!' : 'The boar is enraged!', 'warn'); }
    if (e.hp <= 0) {
      e.dead = true; state.meat += e.meat || 1; spawnLootDrop(e.x, e.z, 'meat', Math.min(3, e.meat || 1)); if (profile) { profile.kills[e.kind] = (profile.kills[e.kind] || 0) + 1; if (e.gold) profile.stats.goldfish += e.gold; saveProfile(); } var lbl = enemyLabel(e), msg = lbl + ' down: +' + (e.meat || 1) + ' raw meat';
      if (e.kind === 'rabbit') spawnFloatText(e.x, enemyFloatY(e) + 0.45, e.z, '+1 Meat', 'dmg-meat');
      if ((e.kind === 'rabbit' || e.kind === 'fox' || e.kind === 'deer' || e.kind === 'emberfox' || e.kind === 'froststag') && Math.random() < (e.baitCh || 0)) { state.bait += 1; msg += ' +1 bait'; }
      if (e.gold) { state.goldfish += e.gold; msg += ' +' + e.gold + ' goldfish'; }
      var furDrop = e.kind === 'wolf' ? 1 : (e.kind === 'bear' || e.kind === 'cavebear') ? (e.kind === 'cavebear' ? 4 : 2) : e.kind === 'fox' ? (Math.random() < 0.6 ? 1 : 0) : e.kind === 'alpha' ? 4 : e.kind === 'monarch' ? 6 : (e.kind === 'direwolf' || e.kind === 'froststag') ? 2 : (e.kind === 'boar' || e.kind === 'deer' || e.kind === 'ironboar' || e.kind === 'emberfox') ? 1 : 0;
      if (furDrop > 0) { gainRes('fur', furDrop); spawnLootDrop(e.x, e.z, 'fur', Math.min(3, furDrop)); msg += ' +' + furDrop + ' fur'; }
      var boneDrop = (e.kind === 'rabbit' || e.kind === 'fox' || e.kind === 'emberfox') ? 1 : e.kind === 'deer' ? 2 : (e.kind === 'boar' || e.kind === 'wolf') ? 2 : e.kind === 'bear' ? 4 : e.kind === 'alpha' ? 5 : e.kind === 'monarch' ? 8 : (e.kind === 'direwolf' || e.kind === 'froststag') ? 3 : e.kind === 'ironboar' ? 4 : e.kind === 'cavebear' ? 6 : 0;
      if (boneDrop > 0) { gainRes('bone', boneDrop); spawnLootDrop(e.x, e.z, 'bone', Math.min(3, boneDrop)); msg += ' +' + boneDrop + ' bone'; }
      var antlerDrop = e.kind === 'froststag' ? 2 : (e.kind === 'deer' && Math.random() < 0.55 ? 1 : 0);
      if (antlerDrop > 0) { gainRes('antler', antlerDrop); spawnLootDrop(e.x, e.z, 'antler', Math.min(2, antlerDrop)); msg += ' +' + antlerDrop + ' antler'; }
      var fangDrop = (e.kind === 'alpha' ? 2 : (e.kind === 'cavebear' ? 2 : (e.kind === 'bear' || e.kind === 'direwolf') ? 1 : 0)) + ((e.kind === 'wolf' || e.kind === 'emberfox' || e.kind === 'ironboar') && Math.random() < (e.kind === 'wolf' ? 0.3 : 0.5) ? 1 : 0) + (e.kind === 'monarch' ? 3 : 0);
      if (fangDrop > 0) { gainRes('fang', fangDrop); spawnLootDrop(e.x, e.z, 'fang', Math.min(2, fangDrop)); msg += ' +' + fangDrop + ' fang'; }
      if (e.kind === 'ironboar') { state.iron += 2; spawnLootDrop(e.x, e.z, 'iron', 1); msg += ' +2 iron'; }
      if (info && info.wild) { state.ctr.hunt = (state.ctr.hunt || 0) + 1; if (info.elite) state.ctr.elites[e.kind] = 1; }
      if (e.kind === 'golem') state.ctr.golem = (state.ctr.golem || 0) + 1;
      if (e.kind === 'alpha') state.ctr.alpha = (state.ctr.alpha || 0) + 1;
      toast(msg, 'success'); sfx.eat(0.45); if (e.boss) sfx.howl(0.5);
      if (e.kind === 'alpha' && !state.shardAlpha) { // first Blood Alpha kill awards Sun Shard #1
        state.shardAlpha = true; state.shards = Math.min(3, state.shards + 1);
        spawnFloatText(e.x, enemyFloatY(e) + 0.8, e.z, '+Sun Shard', 'dmg-shard');
        sfx.shard(); toast('Sun Shard #1 claimed from the Blood Alpha! (' + state.shards + '/3)', 'success'); updateHUD(); renderBuild(); saveGame();
      }
      if (e.kind === 'monarch') triggerVictory();
    }
  }
  function damagePlayer(dmg, dx, dz, src, victim) {
    if (state.over || state.iframe > 0) return; if (state.frostArmor) dmg *= 0.6; if (state.bearCloak) dmg *= 0.85;
    var v = (victim === p2 && state.coop) ? p2 : player, vx = v.x, vz = v.z;
    state.iframe = 0.45; state.hp -= dmg; spawnFloatText(vx, (terrainH(vx, vz) || 0) + 2.85, vz, '-' + Math.round(dmg), 'dmg-hurt'); shake = Math.min(0.85, shake + 0.45); sfx.hit(0.9);
    v.x += dx * 0.7; v.z += dz * 0.7; var pr = Math.sqrt(v.x * v.x + v.z * v.z), plim = WORLD_R - 1; if (pr > plim) { v.x *= plim / pr; v.z *= plim / pr; }
    if (v === p2) collideP2(); else collidePlayer();
    if (src && src.hostile && !src.dead) { for (var wi = 0; wi < buildings.length; wi++) { var wb = buildings[wi]; if (wb.thorns && Math.hypot(vx - wb.x, vz - wb.z) <= 3.0) { hitEnemy(src, wb.thorns, 'thorns'); break; } } }
    if (state.hp <= 0) { state.hp = 0; gameOver(); }
  }
  function atkCdFor(e) { return e.kind === 'monarch' ? (e.phase >= 3 ? 1.08 : e.phase === 2 ? 1.26 : 1.45) : e.kind === 'bear' ? 1.6 : e.kind === 'cavebear' ? 1.5 : e.kind === 'golem' ? 2.05 : e.kind === 'alpha' ? 1.05 : (e.kind === 'boar' || e.kind === 'ironboar') ? 1.25 : e.kind === 'direwolf' ? 1.0 : 1.12; }
  function updateEntities(dt) {
    for (var i = entities.length - 1; i >= 0; i--) {
      var e = entities[i]; if (e.dead) { if (e.novaRing) { scene.remove(e.novaRing); if (e.novaRing.geometry) e.novaRing.geometry.dispose(); if (e.novaRing.material) e.novaRing.material.dispose(); e.novaRing = null; } scene.remove(e.model.root); entities.splice(i, 1); continue; }
      var g = e.model.root, fl = Math.max(0, e.flash - dt * 4.5); e.flash = fl; g.scale.setScalar(1 + fl * 0.14); if (e.model.glb) setBobFlash(e.model.glb, fl);
      var dx = player.x - e.x, dz = player.z - e.z, d = Math.hypot(dx, dz) || 1;
      e.alert = Math.max(0, (e.alert || 0) - dt);
      if (e.stun > 0) { e.stun = Math.max(0, e.stun - dt); e.model.vx = 0; e.model.vz = 0; animateBeast(e, dt, false); continue; }
      var info = KIND_INFO[e.kind] || {}, alive = state.started && !state.over;
      if (e.kind === 'rabbit') { // hops around; bolts when approached
        e.model.vx = 0; e.model.vz = 0; var sp = info.speed, ax = 0, az = 0, mode = 0;
        if (alive && d < info.fleeAt) { ax = -dx / d; az = -dz / d; sp = info.fleeSpd; mode = 1; }
        else { e.wt -= dt; if (e.wt <= 0) { e.wt = rand(1.6, 4.6); var wa = rand(0, TAU); e.wx = Math.cos(wa); e.wz = Math.sin(wa); } ax = e.wx; az = e.wz; if (alive && d < info.fleeAt - 4) { ax = 0; az = 0; } if (e.x * e.wx + e.z * e.wz > (WORLD_R - 16)) { e.wx = -e.wx; e.wz = -e.wz; ax = e.wx; az = e.wz; } }
        var mvR = false; if (ax || az) { moveEnt(e, ax, az, sp, dt, 0.9); mvR = true; }
        if (e.model.glb) { if (mode === 1) e.model.glb.playClip('run', 2.15, 0.1); else if (mvR) e.model.glb.playClip('walk', 1.2, 0.18); else e.model.glb.playClip('idle', 1, 0.2); }
        else { e.anim += dt * (mvR ? 11 : 3); g.position.y = terrainH(e.x, e.z) + (mvR ? Math.abs(Math.sin(e.anim)) * 0.16 : 0); e.model.rig.rotation.z = mvR ? Math.sin(e.anim) * 0.06 : 0; }
        continue;
      }
      if (info.skittish && e.kind !== 'rabbit') { // skittish grazers (fox, deer, Ember Fox, Frost Stag): roam slowly, bolt when the hunter gets close
        e.model.vx = 0; e.model.vz = 0; var sp2 = info.wander || 2.2, axF = 0, azF = 0, fleeing = false;
        if (alive && d < info.fleeAt) { axF = -dx / d; azF = -dz / d; sp2 = info.fleeSpd; fleeing = true; }
        else { e.wt -= dt; if (e.wt <= 0) { e.wt = rand(2.6, 6.5); var wf = rand(0, TAU); e.wx = Math.cos(wf); e.wz = Math.sin(wf); } axF = e.wx; azF = e.wz; if (alive && d < info.fleeAt - 3.5) { axF = 0; azF = 0; } if (e.x * e.wx + e.z * e.wz > (WORLD_R - 16)) { e.wx = -e.x / Math.max(1, Math.hypot(e.x, e.z)); e.wz = -e.z / Math.max(1, Math.hypot(e.x, e.z)); axF = e.wx; azF = e.wz; } }
        var mvS = false; if (axF || azF) { moveEnt(e, axF, azF, sp2, dt, fleeing ? 1.1 : 0.5); mvS = true; }
        animateBeast(e, dt, mvS);
        continue;
      }
      if (info.territorial && !e.angry) { // boars graze until the player enters their territory or attacks them
        if (alive && d < (info.territorial || 7.5)) { e.angry = 1; e.hostile = true; e.calmT = 13; e.atkAnimT = 0.4; if (state.started && !state.over) toast(e.kind === 'ironboar' ? 'An Ironhide Boar charges!' : 'A wild boar charges!', 'warn'); }
        else { e.wt -= dt; if (e.wt <= 0) { e.wt = rand(2.5, 5.5); var wb = rand(0, TAU); e.wx = Math.cos(wb); e.wz = Math.sin(wb); } if (e.x * e.wx + e.z * e.wz > (WORLD_R - 16)) { e.wx = -e.x / Math.max(1, Math.hypot(e.x, e.z)); e.wz = -e.z / Math.max(1, Math.hypot(e.x, e.z)); } moveEnt(e, e.wx, e.wz, 1.9, dt, 0.45); animateBeast(e, dt, true); continue; }
      }
      if (info.territorial && e.angry) { // calms down when left alone
        e.calmT -= dt; if (e.calmT <= 0 || d > 34) { e.angry = 0; e.hostile = false; e.alert = 0; e.calmT = 0; continue; } else if (d < 20) e.calmT = Math.max(e.calmT, 5);
      }
      // --- predators (frost wolves, snow bears, boars, blood alpha, frost golems & the Frost Monarch)
      var hunting = false;
      if (alive) {
        if (e.boss) hunting = true;
        else if (e.kind === 'wolf' || e.kind === 'direwolf') hunting = state.isNight || d < (e.kind === 'direwolf' ? 12.5 : 15) || e.alert > 0;
        else if (e.kind === 'bear' || e.kind === 'cavebear') hunting = d < (e.kind === 'cavebear' ? 14.5 : 13.5) || state.bloodMoon || e.alert > 0 || (!e.ambient && state.isNight);
        else if (e.kind === 'golem') hunting = d < 13 || e.wave === true || e.alert > 0;
        else if (info.territorial) hunting = !!e.angry;
      }
      var heroTgt = player; if (state.coop && p2 && p2.active && dist2(e.x, e.z, p2.x, p2.z) < dist2(e.x, e.z, player.x, player.z)) heroTgt = p2;
      var tx = heroTgt.x, tz = heroTgt.z, tb = null, kindP = true;
      if (!hunting) {
        if (state.over || !state.started) { animateBeast(e, dt, false); continue; }
        // stay in their home biome; golems patrol the Frostpeak Ruins ring
        e.wt -= dt; if (e.wt <= 0) { e.wt = rand(2.5, 6); var qa = rand(0, TAU); if (e.zone === 3) qa = Math.atan2(e.z, e.x) + rand(-0.5, 0.5); e.wx = Math.cos(qa); e.wz = Math.sin(qa); }
        var rr0 = Math.hypot(e.x, e.z), rrN = Math.hypot(e.x + e.wx * 2, e.z + e.wz * 2);
        if (e.zone === 3 && rrN < ZONE_RUINS + 4) { e.wx = e.x / rr0; e.wz = e.z / rr0; }
        if (rrN > WORLD_R - 8) { e.wx = -e.x / rr0; e.wz = -e.z / rr0; }
        moveEnt(e, e.wx, e.wz, e.speed * 0.34, dt, 0.45); animateBeast(e, dt, Math.hypot(e.model.vx || 0, e.model.vz || 0) > 0.001);
        continue;
      }
      var ax2 = tx - e.x, az2 = tz - e.z, ad = Math.hypot(ax2, az2) || 1, reach = e.radius + 0.85;
      var isHeavy = e.kind === 'golem' || e.kind === 'monarch' || e.kind === 'cavebear';
      if (e.kind === 'monarch') {
        var MPS = MONARCH_PHASES, mph = MPS[e.phase || 1] || MPS[1];
        var frac = e.hp / e.maxHp, np = frac <= 0.32 ? 3 : frac <= 0.65 ? 2 : 1;
        if (np > (e.phase || 1)) {
          e.phase = np; mph = MPS[np]; e.novaCd = Math.min(e.novaCd == null ? 1.6 : e.novaCd, 1.6);
          sfx.howl(0.75); tone(92, 0.7, 'sawtooth', 0.14, 58); shake = Math.min(0.85, shake + 0.35);
          if (np === 2) { toast('The Frost Monarch enters Glacial Wrath — watch for the blue frost nova!', 'warn'); showBanner('Frost Monarch', 'Glacial Wrath', 'Faster strikes and a freezing nova — step out of the blue ring!', 'boss'); }
          else { toast('The Frost Monarch is ENRAGED — the endless winter fights back!', 'error'); showBanner('Frost Monarch', 'Endless Winter Enraged', 'Frost novas come fast — strike between them and keep moving!', 'boss'); }
        }
        e.speed = mph.speed * (state.diff === 'frostbound' ? 1.05 : 1);
        if (e.novaT > 0) {
          e.novaT -= dt; var nrg0 = e.novaRing;
          if (nrg0) { var prg = 1 - Math.max(0, e.novaT) / e.novaMax; nrg0.material.opacity = 0.26 + 0.52 * prg; nrg0.scale.setScalar(e.novaR * (0.35 + 0.65 * prg)); }
          e.model.vx = 0; e.model.vz = 0;
          if (e.novaT <= 0) {
            if (nrg0) nrg0.visible = false;
            var pdx = player.x - e.novaX, pdz = player.z - e.novaZ, pdd = Math.hypot(pdx, pdz) || 1;
            var hitP1 = pdd <= e.novaR + 0.3, hitP2 = state.coop && p2.active && Math.hypot(p2.x - e.novaX, p2.z - e.novaZ) <= e.novaR + 0.3; if (hitP1 || hitP2) damagePlayer(e.novaDmg, pdx / pdd, pdz / pdd, null, hitP1 ? player : p2);
            for (var bj = buildings.length - 1; bj >= 0; bj--) { var nb2 = buildings[bj]; if (Math.hypot(nb2.x - e.novaX, nb2.z - e.novaZ) <= e.novaR + nb2.radius * 0.5) { nb2.hp -= 18; if (nb2.hp <= 0) destroyBuilding(nb2); } }
            for (var kp = 0; kp < 18; kp++) { var ka = kp / 18 * TAU; spawnPuff(e.novaX + Math.cos(ka) * e.novaR * 0.82, (terrainH(e.novaX, e.novaZ) || 0) + 0.5, e.novaZ + Math.sin(ka) * e.novaR * 0.82, kp % 2 ? 0xb8f6ff : 0xffffff, 0.9, 0.2, 1.8, 0.6, 0.9, Math.cos(ka) * 2.2, Math.sin(ka) * 2.2); }
            sfx.hit(1.1); shake = Math.min(0.85, shake + 0.25);
          }
          animateBeast(e, dt, false); continue;
        }
        if (ad < 17) {
          e.novaCd = (e.novaCd == null ? mph.novaEvery : e.novaCd) - dt;
          if (e.novaCd <= 0) {
            e.novaCd = mph.novaEvery; e.novaT = 1.05; e.novaMax = 1.05; e.novaR = mph.novaR; e.novaDmg = mph.novaDmg * diff().dmg; e.novaX = e.x; e.novaZ = e.z;
            if (!e.novaRing) { var nrg1 = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 44), new THREE.MeshBasicMaterial({ color: 0x7fe9f0, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })); nrg1.rotation.x = -Math.PI / 2; nrg1.renderOrder = 2; nrg1.visible = false; scene.add(nrg1); e.novaRing = nrg1; }
            e.novaRing.position.set(e.novaX, (terrainH(e.novaX, e.novaZ) || 0) + 0.11, e.novaZ); e.novaRing.scale.setScalar(e.novaR * 0.35); e.novaRing.material.opacity = 0.28; e.novaRing.visible = true;
            tone(150, 0.4, 'sine', 0.12, 82);
            animateBeast(e, dt, false); continue;
          }
        }
      }
      var atkB = null;
      if (ad > reach + 0.9) {
        for (var bi2 = 0; bi2 < buildings.length; bi2++) { var bb2 = buildings[bi2]; if (Math.hypot(e.x - bb2.x, e.z - bb2.z) <= bb2.radius + e.radius + 0.72) { atkB = bb2; break; } }
      }
      if (atkB) {
        if (e.teleRing) e.teleRing.visible = false;
        e.yaw = Math.atan2(atkB.x - e.x, atkB.z - e.z); g.rotation.y = e.yaw; e.model.vx = 0; e.model.vz = 0; e.atkCd -= dt;
        if (e.atkCd <= 0) {
          e.atkCd = atkCdFor(e);
          e.atkAnimT = 0.5; var bdmg = e.dmg * 0.8; atkB.hp -= bdmg; spawnFloatText(atkB.x, (atkB.y || 0) + 2.1, atkB.z, '-' + Math.round(bdmg), 'dmg-hurt'); sfx.hit(0.5);
          for (var bp = 0; bp < 4; bp++) spawnPuff(atkB.x + rand(-0.5, 0.5), (atkB.y || 0) + 1.1, atkB.z + rand(-0.5, 0.5), 0xdfe9f5, 0.5, 0.1, 1.4, 0.45, 0.8, rand(-1, 1), rand(-1, 1));
          if (atkB.hp <= 0) destroyBuilding(atkB);
        }
        animateBeast(e, dt, false); continue;
      }
      if (ad > reach) {
        if (e.teleRing) e.teleRing.visible = false;
        moveEnt(e, ax2 / ad, az2 / ad, e.speed, dt, 0.5);
      } else {
        e.yaw = Math.atan2(ax2, az2); g.rotation.y = e.yaw; e.model.vx = 0; e.model.vz = 0; e.atkCd -= dt;
        if (isHeavy) {
          if (!e.teleRing) {
            var tr = new THREE.Mesh(new THREE.RingGeometry(0.35, 1.0, 28), new THREE.MeshBasicMaterial({ color: 0xff2b3a, transparent: true, opacity: 0.48, side: THREE.DoubleSide, depthWrite: false }));
            tr.rotation.x = -Math.PI / 2; tr.position.y = 0.095; tr.visible = false; g.add(tr); e.teleRing = tr;
          }
          if (e.atkCd > 0 && e.atkCd < 0.78) { var tk = 1 - e.atkCd / 0.78, rad = e.radius + 1.55; e.teleRing.visible = true; e.teleRing.scale.setScalar(rad * (0.45 + 0.55 * tk)); e.teleRing.material.opacity = 0.25 + 0.55 * tk; } else e.teleRing.visible = false;
        }
        if (e.atkCd <= 0) {
          if (e.teleRing) e.teleRing.visible = false;
          e.atkCd = atkCdFor(e);
          e.lungeMax = e.kind === 'monarch' ? 0.62 : 0.3; e.lunge = e.lungeMax; e.atkAnimT = 0.5;
          if (kindP) { if (!isHeavy || Math.hypot(heroTgt.x - e.x, heroTgt.z - e.z) <= reach + 0.9) damagePlayer(e.dmg, ax2 / ad, az2 / ad, e, heroTgt); }
        }
      }
      animateBeast(e, dt, Math.hypot(e.model.vx || 0, e.model.vz || 0) > 0.001);
    }
  }

  function destroyBuilding(b) { var idx = buildings.indexOf(b); if (idx < 0) return; scene.remove(b.mesh); buildings.splice(idx, 1); toast((ITEMS[b.type] ? ITEMS[b.type].name : 'Building') + ' was destroyed!', 'error'); sfx.hit(1); renderBuild(); updateHUD(); saveGame(); } function removeHostilesAtDawn() { var alpha = false; for (var i = 0; i < entities.length; i++) { var e = entities[i]; if ((e.kind === 'wolf' || e.kind === 'direwolf') && !e.ambient) e.dead = true; else if (e.kind === 'alpha') { e.dead = true; alpha = true; } else if ((e.kind === 'bear' || e.kind === 'cavebear' || e.kind === 'golem') && !e.ambient) e.dead = true; else if ((e.kind === 'boar' || e.kind === 'ironboar') && e.angry) { e.angry = 0; e.hostile = false; e.calmT = 0; } } if (alpha) toast('The Blood Alpha retreats into the pines...', 'warn'); }
  function weatherFor(day, night) { // 6-day cycle: Day 3/9/15/21/27 Blood Moon, Day 6/12/18/24/30 Blizzard, Night 5/11/17/23 Aurora
    if (state.victory) return 'clear';
    var d = (day + (state.weatherShift || 0)) % 6;
    if (d === 0) return 'blizzard';
    if (night && d === 3) return 'blood';
    if (night && d === 5) return 'aurora';
    return 'clear';
  }
  function onNewDay() {
    saveGame(); // auto-save on every new day
    if (!state.started || state.over) return;
    if (state.day === 13) toast('Day 13 — Frost Golems now roam Frostpeak Ruins and join the night waves!', 'warn');
    else if (state.day >= state.siegeDay && !state.victory && !state.siegeStarted) toast('Day ' + state.siegeDay + ' — the Final Siege arrives tonight! Build a Sun Beacon or prepare for the Frost Monarch.', 'warn');
    if (state.day >= 2 && state.day % 2 === 0) spawnSupplyDrop();
    updateTraderVisibility();
  }
  function updateClock(dt) {
    var prevDay = state.day;
    state.clock += dt; state.day = 1 + Math.floor(state.clock / CYCLE);
    var tod = state.clock % CYCLE, night = tod >= DAY_LEN, prevW = state.weather;
    state.tod = tod; state.isNight = night;
    if (state.day !== prevDay) onNewDay();
    var w = weatherFor(state.day, night);
    if (w !== prevW) {
      state.weather = w; state.blizzard = w === 'blizzard'; state.aurora = w === 'aurora';
      if (state.started && !state.over) {
        if (w === 'blizzard') toast('BLIZZARD on Day ' + state.day + '! Faster snow and 1.45x cold drain.', 'warn');
        else if (w === 'aurora') toast('Aurora Night! Emerald-teal skies ease the cold (0.65x drain).', 'success');
        else if (prevW === 'blizzard' && w === 'clear' && !night) toast('The blizzard passes — clear skies return.', 'success');
      }
    }
    state.bloodMoon = w === 'blood';
    if (night !== state.wasNight) {
      state.wasNight = night;
      if (night) {
        if (w === 'blood') { bmSpawned = 0; spawnT = 0.6; toast('BLOOD MOON! Day ' + state.day + ' night — the Blood Alpha hunts!', 'error'); sfx.howl(0.9); showBanner('Blood Moon · Night ' + state.day, 'The Blood Alpha Hunts', 'Stay in the firelight — the pack is frenzied.', 'boss'); }
        else if (w === 'aurora') { sfx.howl(0.3); showBanner('Aurora Night', 'Emerald Skies', 'The cold eases tonight (0.65× chill) — stay warm.', 'quest'); }
        else { toast('Night falls... wolves are prowling.', 'warn'); sfx.howl(0.42); showBanner('Night ' + state.day, 'Night Falls', 'Wolves prowl the Frostwilds after dark.', 'boss'); }
        if (state.day >= state.siegeDay && !state.victory && !state.siegeStarted) startFinalSiege('night');
      } else { removeHostilesAtDawn(); toast('Dawn breaks on Day ' + state.day + '.', 'success'); showBanner('Day ' + state.day, 'Dawn Breaks', 'A fresh day in the Frostwilds — restock and rebuild.', 'quest'); }
    }
    if (state.started && !state.over && !night && state.tod > DAY_LEN - 16 && state.duskDay !== state.day) { state.duskDay = state.day; toast('Dusk is falling — head for a lit fire before night!', 'warn'); }
  }
  function startFinalSiege(source, silent) {
    if (state.victory || state.siegeStarted) return null;
    state.siegeStarted = true; state.siege = true;
    var p = findBossSpawn(), boss = spawnEntity('monarch', p.x, p.z);
    if (!silent) {
      toast(source === 'beacon' ? 'The Sun Beacon flares — FINAL SIEGE! The Frost Monarch awakens!' : 'FINAL SIEGE! The Frost Monarch descends on Night ' + state.siegeDay + '!', 'error');
      showBanner('Final Siege', 'The Frost Monarch Awakens', 'Defend the camp and break the endless winter!', 'boss');
      sfx.howl(0.95); tone(110, 0.9, 'sawtooth', 0.16, 55); noise(0.9, 0.22, 320, 0, 0.7); shake = Math.min(0.85, shake + 0.5);
    }
    saveGame();
    return boss;
  }
  function clearHostiles() { for (var i = 0; i < entities.length; i++) if (entities[i].hostile) entities[i].dead = true; }
  function triggerVictory() {
    if (state.victory) return;
    state.victory = true; state.endless = false; state.siege = false; state.siegeStarted = true; state.bloodMoon = false; state.blizzard = false; state.aurora = false; state.weather = 'clear';
    state.over = true; state.started = false; state.paused = false; state.hp = Math.max(1, state.hp);
    if (profile) { var rec = profile.records; rec.wins = (rec.wins || 0) + 1; var newBest = !rec.bestWinDay || state.day < rec.bestWinDay; if (newBest) rec.bestWinDay = state.day; if (!rec.fastestWinClock || state.clock < rec.fastestWinClock) rec.fastestWinClock = Math.round(state.clock); if (state.mode === 'expedition') rec.expWins = (rec.expWins || 0) + 1; rec.runsLog = Array.isArray(rec.runsLog) ? rec.runsLog : []; rec.runsLog.unshift({ d: state.day, c: Math.round(state.clock), diff: state.diff, mode: state.mode, date: todayKey() }); if (rec.runsLog.length > 20) rec.runsLog.length = 20; if (state.mode === 'daily' && state.dailyDate) { if (!rec.daily || typeof rec.daily !== 'object') rec.daily = {}; var dcur = rec.daily[state.dailyDate]; if (!dcur || state.clock < dcur.clock) { rec.daily[state.dailyDate] = { day: state.day, clock: Math.round(state.clock) }; newBest = true; } else newBest = false; var dks = Object.keys(rec.daily).sort(); while (dks.length > 21) delete rec.daily[dks.shift()]; } saveProfile(); if (newBest) toast('New record — earliest victory: Day ' + state.day + '!', 'success'); }
    try { var lbPostUrl = leaderboardUrl(); if (lbPostUrl) fetch(lbPostUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ game: 'winter-survival-3d', name: (profile && profile.name) || 'Survivor', day: state.day, clock: Math.round(state.clock), difficulty: state.diff, mode: state.mode, date: state.dailyDate || null }) }).catch(function () { }); } catch (e) { }
    doc.body.classList.remove('blood-moon-active'); state.bloodClass = false; snow.visible = false; // snow stops immediately
    clearHostiles(); closeBuild(); clearWorldFx(); checkAchievements(); showVictory(); sfx.victory(); saveGame(true);
  }
  function updateMitts(dt) {
    if (!state.thawed || !state.started || state.over) return; var moved = false, sp = 4.4;
    if (mitts.state === 'seek') {
      if (!mitts.target || !mitts.target.alive) mitts.target = nearestTree(mitts.x, mitts.z); if (!mitts.target) mitts.state = mitts.carry > 0 ? 'haul' : 'idle';
      else {
        var t = mitts.target, d = Math.sqrt(dist2(mitts.x, mitts.z, t.x, t.z)); if (d > 1.7) { stepMitts(t.x, t.z, sp, dt); moved = true; }
        else {
          mitts.face = Math.atan2(t.x - mitts.x, t.z - mitts.z); mitts.swing += dt; if (mitts.swing > 0.72) { mitts.swing = 0; t.hp -= 1; t.shake = 0.32; mitts.carry += 1; sfx.chop(0.32); if (!mitts.glb) mitts.rig.rotation.x = 0.25; if (t.hp <= 0) { t.alive = false; t.regrow = rand(45, 75); t.group.visible = false; mitts.target = null; } if (mitts.carry >= 4) { mitts.state = 'haul'; mitts.target = null; } }
        }
      }
    } else if (mitts.state === 'haul') {
      var dh = Math.sqrt(dist2(mitts.x, mitts.z, 2.5, 2.4)); if (dh > 1.0) { stepMitts(2.5, 2.4, sp * 1.1, dt); moved = true; }
      else { state.wood += mitts.carry; toast('Mitts delivered ' + mitts.carry + ' wood to camp!', 'success'); mitts.carry = 0; mitts.state = 'seek'; mitts.target = null; }
    } else {
      mitts.idleT -= dt; if (mitts.idleT <= 0) { mitts.idleT = rand(2, 4); mitts.ix = rand(-3, 3); mitts.iz = rand(-3, 3); } if (Math.sqrt(dist2(mitts.x, mitts.z, mitts.ix, mitts.iz)) > 0.6) { stepMitts(mitts.ix, mitts.iz, 2.5, dt); moved = true; } if (!mitts.target || !mitts.target.alive) { mitts.target = nearestTree(mitts.x, mitts.z); if (mitts.target) mitts.state = 'seek'; }
    }
    if (mitts.glb) {
      mitts.root.position.set(mitts.x, terrainH(mitts.x, mitts.z), mitts.z); mitts.root.rotation.y = mitts.face;
      mitts.glb.playClip(moved ? 'walk' : 'idle', moved ? 1.75 : 1);
    } else {
      mitts.anim += dt * (moved ? 9 : 2.5); mitts.rig.rotation.x = lerp(mitts.rig.rotation.x, 0, 1 - Math.exp(-dt * 10)); mitts.root.position.set(mitts.x, terrainH(mitts.x, mitts.z) + (moved ? Math.abs(Math.sin(mitts.anim)) * 0.12 : 0), mitts.z); mitts.root.rotation.y = mitts.face; mitts.rig.rotation.z = moved ? Math.sin(mitts.anim) * 0.08 : Math.sin(state.t * 2.2) * 0.02;
    }
  }
  function nearestTree(x, z) {
    var best = null, bd = 1e9; for (var i = 0; i < trees.length; i++) { var t = trees[i]; if (!t.alive) continue; var d = dist2(x, z, t.x, t.z); if (d < bd && Math.sqrt(dist2(t.x, t.z, 0, 0)) > 10.6) { bd = d; best = t; } } return best;
  }
  function stepMitts(tx, tz, sp, dt) {
    var dx = tx - mitts.x, dz = tz - mitts.z, d = Math.hypot(dx, dz) || 1, nx = mitts.x + dx / d * sp * dt, nz = mitts.z + dz / d * sp * dt; var cd = Math.hypot(nx, nz); if (cd < 2.6 && Math.hypot(tx, tz) > 2.6) { nx = nx / cd * 2.6; nz = nz / cd * 2.6; } var mr = Math.sqrt(nx * nx + nz * nz), mlim = WORLD_R - 1.4; if (mr > mlim) { nx *= mlim / mr; nz *= mlim / mr; } mitts.face = Math.atan2(dx, dz); mitts.x = nx; mitts.z = nz;
  }

  /* ---------------------------------------------------------------- Expansion companions (Bran the miner, Lyra the ranger), mining nodes & Sun Shrine */
  function hitNode(n, dmg, gain, actor) {
    if (!n || !n.alive) return; n.hp -= dmg; n.shake = 0.3; n.barTimer = BAR_TIME; sfx.mine(actor === 'bran' ? 0.62 : 0.9);
    var isIron = n.kind === 'iron', total = gain, bonus = 0;
    if (n.hp <= 0) { n.hp = 0; n.alive = false; n.regrow = isIron ? rand(75, 110) : rand(90, 130); n.group.visible = false; n.grow = 0; bonus = isIron ? 2 : 1; total += bonus; }
    if (isIron) state.iron += total; else state.crystal += total;
    spawnFloatText(n.x, nodeFloatY(n), n.z, '+' + total + (isIron ? ' Iron' : ' Crystal'), isIron ? 'dmg-iron' : 'dmg-crystal');
    if (bonus) toast((actor === 'bran' ? 'Bran mined out ' : '') + (isIron ? 'an Iron Vein: +' + bonus + ' bonus iron' : 'a Frost Crystal: +' + bonus + ' bonus crystal'), 'success');
  }
  function nearestNode(x, z, maxD) { var best = null, bd = maxD ? maxD * maxD : 1e12; for (var i = 0; i < nodes.length; i++) { var n = nodes[i]; if (!n.alive) continue; var d = dist2(x, z, n.x, n.z); if (d < bd) { bd = d; best = n; } } return best; }
  function stepCompanion(c, tx, tz, sp, dt) { var dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz) || 1, nx = c.x + dx / d * sp * dt, nz = c.z + dz / d * sp * dt, r = Math.sqrt(nx * nx + nz * nz), lim = WORLD_R - 1.4; if (r > lim) { nx *= lim / r; nz *= lim / r; } c.face = Math.atan2(dx, dz); c.x = nx; c.z = nz; }
  function thawCompanion(c, spot) { c.x = spot.x; c.z = spot.z; c.face = 0; c.root.visible = true; c.root.position.set(c.x, terrainH(c.x, c.z), c.z); c.root.rotation.y = 0; }
  function updateBran(dt) {
    if (!state.branThawed || !state.started || state.over) return; var moved = false, sp = 4.2, mining = false;
    if (!bran.target || !bran.target.alive) bran.target = nearestNode(bran.x, bran.z, 70);
    if (bran.target) {
      var t = bran.target, d = Math.sqrt(dist2(bran.x, bran.z, t.x, t.z));
      if (d > 2.0) { stepCompanion(bran, t.x, t.z, sp, dt); moved = true; bran.swingT = Math.max(0, bran.swingT - dt); }
      else { bran.face = Math.atan2(t.x - bran.x, t.z - bran.z); mining = true; bran.swingT += dt; if (bran.swingT >= 0.95) { bran.swingT = 0; hitNode(t, 1, (state.ironAxe || state.frostAxe) ? 2 : 1, 'bran'); if (!t.alive) bran.target = null; } }
    } else {
      var dp = Math.sqrt(dist2(bran.x, bran.z, player.x, player.z)); if (dp > 4.8) { stepCompanion(bran, player.x, player.z, sp, dt); moved = true; } else bran.face = Math.atan2(player.x - bran.x, player.z - bran.z);
    }
    bran.root.position.set(bran.x, terrainH(bran.x, bran.z), bran.z); bran.root.rotation.y = bran.face;
    if (bran.glb) bran.glb.playClip(moved ? 'walk' : 'idle', moved ? 1.7 : 1);
    else { bran.anim += dt * (moved ? 9 : 2.4); bran.rig.position.y = moved ? Math.abs(Math.sin(bran.anim)) * 0.09 : Math.sin(state.t * 2.1) * 0.015; bran.rig.rotation.x = lerp(bran.rig.rotation.x, mining ? -0.08 + Math.sin(state.t * 10) * 0.24 : 0, 1 - Math.exp(-dt * 12)); bran.rig.rotation.z = moved ? Math.sin(bran.anim) * 0.05 : 0; }
  }
  function lyraShoot(e) {
    var g = new THREE.Group(), shaft = cyl(0.035, 0.035, 0.95, mat(0x7a5230), 5); shaft.rotation.x = Math.PI / 2; g.add(shaft); var tip = cone(0.085, 0.24, basic(0xbfe9ff), 6); tip.rotation.x = Math.PI / 2; tip.position.z = 0.58; tip.castShadow = false; g.add(tip); g.add(glowSprite(glowTex('150,220,255'), 1.4, 0.6));
    g.position.set(lyra.x + Math.sin(lyra.face) * 0.5, terrainH(lyra.x, lyra.z) + 1.55, lyra.z + Math.cos(lyra.face) * 0.5); scene.add(g);
    arrows.push({ g: g, target: e, life: 2.2, dmg: 15 + state.day * 1.6, speed: 23 }); sfx.arrow(0.5); lyra.shooting = 0.25;
  }
  function updateLyra(dt) {
    if (!state.lyraThawed || !state.started || state.over) return; var moved = false, sp = 5.2, e = null, bd = 15 * 15;
    for (var i = 0; i < entities.length; i++) { var o = entities[i]; if (o.dead || !o.hostile) continue; var d2 = dist2(lyra.x, lyra.z, o.x, o.z); if (d2 < bd) { bd = d2; e = o; } }
    lyra.shootCd = Math.max(0, lyra.shootCd - dt); lyra.shooting = Math.max(0, lyra.shooting - dt);
    if (e) {
      lyra.face = Math.atan2(e.x - lyra.x, e.z - lyra.z);
      if (lyra.shootCd <= 0) { lyra.shootCd = 1.45; lyraShoot(e); }
      if (Math.sqrt(dist2(lyra.x, lyra.z, player.x, player.z)) > 16) { stepCompanion(lyra, player.x, player.z, sp, dt); moved = true; }
    } else {
      var dp = Math.sqrt(dist2(lyra.x, lyra.z, player.x, player.z));
      if (dp > 4.4) { stepCompanion(lyra, player.x, player.z, sp, dt); moved = true; } else lyra.face = Math.atan2(player.x - lyra.x, player.z - lyra.z);
    }
    lyra.root.position.set(lyra.x, terrainH(lyra.x, lyra.z), lyra.z); lyra.root.rotation.y = lyra.face;
    if (lyra.glb) lyra.glb.playClip(moved ? 'walk' : 'idle', moved ? 1.75 : 1);
    else { lyra.anim += dt * (moved ? 9.5 : 2.4); lyra.rig.position.y = moved ? Math.abs(Math.sin(lyra.anim)) * 0.1 : Math.sin(state.t * 2.2) * 0.02; lyra.rig.rotation.z = moved ? Math.sin(lyra.anim) * 0.05 : 0; lyra.rig.rotation.x = lerp(lyra.rig.rotation.x, lyra.shooting > 0 ? -0.18 : 0, 1 - Math.exp(-dt * 12)); }
  }
  function applyShrineClaimed() {
    shrine.claimed = true; var ud = shrine.mesh.userData; ud.orb.visible = false; ud.glow.visible = false; ud.light.intensity = 0.85; ud.light.color.setHex(0xa9d6ff); ud.light.distance = 10;
  }
  function claimShrine() {
    if (shrine.claimed) return; applyShrineClaimed(); state.shards = Math.min(3, state.shards + 1);
    spawnFloatText(shrine.x, shrine.orbY + 0.6, shrine.z, '+Sun Shard', 'dmg-shard');
    sfx.build(); tone(660, 0.25, 'sine', 0.18, 990); tone(990, 0.35, 'sine', 0.15, 1320, 0.12); tone(1320, 0.5, 'triangle', 0.1, 1760, 0.24);
    toast('Sun Shard #2 claimed at the Ancient Sun Shrine! (' + state.shards + '/3)', 'success'); renderBuild(); updateHUD(); saveGame();
  }
  function resetShrine() {
    shrine.claimed = false; var ud = shrine.mesh.userData; ud.orb.visible = true; ud.orb.position.y = shrine.orbY; ud.orb.rotation.y = 0; ud.glow.visible = true; ud.glow.material.opacity = 0.55; ud.light.color.setHex(0xffbf5a); ud.light.distance = 18; ud.light.intensity = 2.2;
  }

  /* ---------------------------------------------------------------- Auto-gather, combat, interactions, survival */
  function findAutoTarget() {
    state.target = null; state.targetKind = ''; if (!state.started || state.over) return null;
    var i, o, d, best = null, kind = '', bd = 1e9, wd = weaponDef(), wr = wd ? (wd.reach || 0) : 0;
    if (wd && wd.ranged) { // Bone Bow: auto-aim at the nearest hostile (or game animal) within bow range
      for (i = 0; i < entities.length; i++) { o = entities[i]; if (o.dead || !o.hostile) continue; d = Math.sqrt(dist2(player.x, player.z, o.x, o.z)); if (d < wd.range + o.radius && forwardDot(o.x, o.z) > -0.25 && d < bd) { bd = d; best = o; kind = 'enemy'; } }
      if (!best) for (i = 0; i < entities.length; i++) { o = entities[i]; if (o.dead || o.hostile || !KIND_INFO[o.kind]) continue; d = Math.sqrt(dist2(player.x, player.z, o.x, o.z)); if (d < wd.range + o.radius && forwardDot(o.x, o.z) > 0.1 && d < bd) { bd = d; best = o; kind = 'wild'; } }
    } else {
      for (i = 0; i < entities.length; i++) { o = entities[i]; if (o.dead || !o.hostile) continue; d = Math.sqrt(dist2(player.x, player.z, o.x, o.z)); if (d < 2.2 + o.radius * 0.9 + wr && forwardDot(o.x, o.z) > 0.2 && d < bd) { bd = d; best = o; kind = 'enemy'; } }
      if (!best) for (i = 0; i < entities.length; i++) { o = entities[i]; if (o.dead || o.hostile || !KIND_INFO[o.kind]) continue; d = Math.sqrt(dist2(player.x, player.z, o.x, o.z)); if (d < 2.2 + o.radius + wr * 0.7 && forwardDot(o.x, o.z) > 0.3 && d < bd) { bd = d; best = o; kind = 'wild'; } }
    }
    if (!best) {
      var res = null, td = 1e9, resKind = '';
      for (i = 0; i < trees.length; i++) { o = trees[i]; if (!o.alive) continue; d = Math.sqrt(dist2(player.x, player.z, o.x, o.z)); if (d < 2.95 && forwardDot(o.x, o.z) > 0.2 && d < td) { td = d; res = o; resKind = 'tree'; } }
      for (i = 0; i < rocks.length; i++) { o = rocks[i]; if (!o.alive) continue; d = Math.sqrt(dist2(player.x, player.z, o.x, o.z)); if (d < 2.85 && forwardDot(o.x, o.z) > 0.2 && d < td) { td = d; res = o; resKind = 'rock'; } }
      for (i = 0; i < nodes.length; i++) { o = nodes[i]; if (!o.alive) continue; d = Math.sqrt(dist2(player.x, player.z, o.x, o.z)); if (d < 3.25 && forwardDot(o.x, o.z) > 0.2 && d < td) { td = d; res = o; resKind = o.kind; } }
      if (res) { best = res; kind = resKind; }
    }
    state.target = best; state.targetKind = kind; return best;
  }
  function shootBoneArrow(t, wd) {
    var g = new THREE.Group(), shaft = cyl(0.03, 0.03, 1.0, mat(0xd9b277), 5); shaft.rotation.x = Math.PI / 2; g.add(shaft);
    var tip = cone(0.075, 0.24, mat(0xf3ead6, { roughness: 0.8 }), 6); tip.rotation.x = Math.PI / 2; tip.position.z = 0.62; tip.castShadow = false; g.add(tip);
    var fl = cone(0.07, 0.2, mat(0x7fe9f0, { roughness: 0.8 }), 5); fl.rotation.x = -Math.PI / 2; fl.position.z = -0.42; g.add(fl);
    g.add(glowSprite(glowTex('180,245,255'), 1.2, 0.55));
    g.position.set(player.x + Math.sin(player.yaw) * 0.55, (terrainH(player.x, player.z) || 0) + 1.45, player.z + Math.cos(player.yaw) * 0.55); scene.add(g);
    arrows.push({ g: g, target: t, life: 1.8, dmg: wd.dmg, speed: 34 }); sfx.arrow(0.6);
    spawnPuff(player.x + Math.sin(player.yaw) * 0.7, (player.y || 0) + 1.4, player.z + Math.cos(player.yaw) * 0.7, 0xd8f6ff, 0.25, 0.05, 0.6, 0.25, 0.7, 0, 0);
  }
  function weaponStrike(t, wd) {
    var fx = Math.sin(player.yaw), fz = Math.cos(player.yaw), i, o, dx, dz, d, list = [], tx0 = t.x, tz0 = t.z; // splash/secondary aim at the impact point before knockback
    hitEnemy(t, wd.dmg, 'player');
    if (wd.lifesteal && state.started && !state.over && state.hp > 0) { var heal = Math.min(100 - state.hp, Math.max(1, Math.round(wd.dmg * wd.lifesteal))); if (heal > 0) { state.hp = Math.min(100, state.hp + heal); spawnFloatText(player.x, (terrainH(player.x, player.z) || 0) + 2.75, player.z, '+' + heal, 'dmg-heal'); } }
    if (wd.stun || wd.knock) {
      if (wd.stun) t.stun = Math.max(t.stun || 0, wd.stun);
      if (wd.knock) { var kdx = t.x - player.x, kdz = t.z - player.z, kd = Math.hypot(kdx, kdz) || 1; t.x += kdx / kd * wd.knock; t.z += kdz / kd * wd.knock; var kn = Math.hypot(t.x, t.z), klim = WORLD_R - 1; if (kn > klim) { t.x *= klim / kn; t.z *= klim / kn; } t.model.root.position.set(t.x, terrainH(t.x, t.z), t.z); }
    }
    if (wd.cleave || wd.splash || wd.second) {
      for (i = 0; i < entities.length && list.length < 5; i++) {
        o = entities[i]; if (o.dead || o === t || !(o.hostile || o.kind === 'boar' || o.kind === 'ironboar')) continue;
        dx = o.x - player.x; dz = o.z - player.z; d = Math.hypot(dx, dz) || 1; var ok = false;
        if (wd.cleave) ok = d <= 3.25 + o.radius * 0.5 && (dx * fx + dz * fz) / d > 0.05;
        else if (wd.splash) ok = dist2(o.x, o.z, tx0, tz0) <= wd.splash * wd.splash;
        else if (wd.second) ok = dist2(o.x, o.z, tx0, tz0) <= 2.8 * 2.8;
        if (ok) list.push(o);
      }
      for (i = 0; i < list.length; i++) { o = list[i]; hitEnemy(o, Math.round(wd.dmg * (wd.cleave ? 0.7 : 0.5)), 'player'); if (wd.stun && !o.dead) o.stun = Math.max(o.stun || 0, wd.stun * 0.7); }
    }
    if (wd.id === 'maul') { sfx.hit(1.25); shake = Math.min(0.85, shake + 0.12); for (var pi = 0; pi < 6; pi++) spawnPuff(t.x + rand(-0.8, 0.8), (terrainH(t.x, t.z) || 0) + 0.4, t.z + rand(-0.8, 0.8), 0xe9f2ff, 0.7, 0.15, 1.4, 0.4, 0.8, rand(-1.5, 1.5), rand(-1.5, 1.5)); }
    else if (wd.id === 'scythe') sfx.chop(0.85);
    else if (wd.id === 'blade') sfx.hit(0.72);
    else if (wd.id === 'spear') sfx.chop(0.65);
  }
  function autoAction() {
    if (player.swing > 0 || player.chopCd > 0 || !state.started || state.over) return;
    var t = state.target, kind = state.targetKind; if (!t) return; var wd = weaponDef();
    if (kind === 'enemy' || kind === 'wild') {
      if (t.dead) return;
      if (wd && wd.ranged) { player.swing = 0.3; player.chopCd = wd.cd; shootBoneArrow(t, wd); return; }
      if (wd) { player.swing = 0.34; player.chopCd = wd.cd; weaponStrike(t, wd); return; }
      player.swing = 0.34; player.chopCd = kind === 'enemy' ? (state.frostAxe ? 0.3 : state.ironAxe ? 0.36 : 0.48) : 0.5; hitEnemy(t, combatDmg(), 'player'); return;
    }
    if (kind === 'tree' && t.alive) {
      player.swing = 0.34; player.chopCd = state.frostAxe ? 0.3 : state.ironAxe ? 0.36 : 0.52; t.hp -= 1; t.shake = 0.35; t.barTimer = BAR_TIME; sfx.chop();
      spawnLootDrop(t.x, t.z, 'wood', 1);
      if (t.hp <= 0) { t.alive = false; t.falling = 0.001; t.fallDir = Math.atan2(t.x - player.x, t.z - player.z); t.regrow = rand(42, 75); var w = ((state.ironAxe || state.frostAxe) ? 3 : 2) + (t.yule ? 2 : 0); state.wood += w; spawnLootDrop(t.x, t.z, 'wood', w); spawnFloatText(t.x, treeFloatY(t), t.z, '+' + w + ' Wood', 'dmg-wood'); toast(t.yule ? 'Festive Yule tree felled: +' + w + ' wood!' : '+' + w + ' wood', 'success'); sfx.chop(1.2); }
    } else if (kind === 'rock' && t.alive) {
      player.swing = 0.34; player.chopCd = state.frostAxe ? 0.32 : state.ironAxe ? 0.4 : 0.58; t.hp -= 1; t.shake = 0.3; t.barTimer = BAR_TIME; sfx.mine(); var sg = 1;
      if (t.hp <= 0) { t.alive = false; t.regrow = rand(70, 110); t.group.visible = false; sg += 1; toast('Boulder shattered: +1 bonus stone', 'success'); }
      state.stone += sg; spawnLootDrop(t.x, t.z, 'stone', sg); spawnFloatText(t.x, rockFloatY(t), t.z, '+' + sg + ' Stone', 'dmg-stone');
    } else if ((kind === 'iron' || kind === 'crystal') && t.alive) {
      player.swing = 0.34; player.chopCd = state.frostAxe ? 0.24 : state.ironAxe ? 0.38 : 0.56; // Frost Axe mines nodes much faster
      spawnLootDrop(t.x, t.z, kind, 1);
      hitNode(t, 1, (state.ironAxe || state.frostAxe) ? 2 : 1, 'player');
    }
  }
  function campfireAction() {
    var lvl = state.fireLevel, max = FIRE_MAX[lvl]; if (!state.fireLit) return { kind: 'relight', label: state.wood >= 1 ? '[SPACE] Relight campfire (1 wood)' : 'Campfire is out — need 1 wood to relight' }; if (state.fuel <= 12 && state.wood >= 1) return { kind: 'stoke', label: '[SPACE] Stoke campfire (1 wood)' }; if (state.meat > 0) return { kind: 'cook', label: '[SPACE] Cook raw meat (' + state.meat + ' in pack)' }; if (lvl < 5 && canAfford(UP_COST[lvl]) && state.fuel / max >= 0.45) return { kind: 'upgrade', label: '[SPACE] Upgrade campfire to Lv ' + (lvl + 1) + ' (' + costText(UP_COST[lvl]) + ')' }; if (state.wood >= 1) return { kind: 'stoke', label: '[SPACE] Stoke campfire (+25 fuel, 1 wood)' };
    if (lvl < 5 && canAfford(UP_COST[lvl])) return { kind: 'upgrade', label: '[SPACE] Upgrade campfire to Lv ' + (lvl + 1) + ' (' + costText(UP_COST[lvl]) + ')' }; return { kind: 'none', label: 'Campfire Lv ' + lvl + ' (' + (FIRE_NAMES[lvl] || '') + ') — fuel ' + Math.round(state.fuel) + '/' + max };
  }
  function getInteract() {
    var best = null, bd = 1e9, d, i, b;
    if (!state.thawed) { d = Math.sqrt(dist2(player.x, player.z, crystal.position.x, crystal.position.z)); if (d < 3.1) { bd = d; best = { type: 'thaw', npc: 'mitts', label: state.fireLit ? '[SPACE] Thaw Mitts from the ice' : '[SPACE] Thaw Mitts (light the campfire first)' }; } }
    if (!state.branThawed) { d = Math.sqrt(dist2(player.x, player.z, BRAN_SPOT.x, BRAN_SPOT.z)); if (d < 3.2 && d < bd) { bd = d; best = { type: 'thaw', npc: 'bran', label: state.fireLit ? '[SPACE] Thaw Bran from the ice' : '[SPACE] Thaw Bran (light the campfire first)' }; } }
    if (!state.lyraThawed) { d = Math.sqrt(dist2(player.x, player.z, LYRA_SPOT.x, LYRA_SPOT.z)); if (d < 3.2 && d < bd) { bd = d; best = { type: 'thaw', npc: 'lyra', label: state.fireLit ? '[SPACE] Thaw Lyra from the ice' : '[SPACE] Thaw Lyra (light the campfire first)' }; } }
    d = Math.sqrt(dist2(player.x, player.z, 0, 0)); if (d < 4.0 && d < bd) { bd = d; var ca = campfireAction(); best = { type: 'campfire', label: ca.label, kind: ca.kind }; }
    for (i = 0; i < buildings.length; i++) { b = buildings[i]; if (b.type !== 'brazier') continue; d = Math.sqrt(dist2(player.x, player.z, b.x, b.z)); if (d < 2.8 && d < bd) { bd = d; var lbl = b.fuel <= 0 ? (state.wood >= 1 ? '[SPACE] Relight brazier (1 wood)' : 'Brazier is cold — need 1 wood') : (state.wood >= 1 && b.fuel < 99 ? '[SPACE] Stoke brazier (+30 fuel, 1 wood)' : 'Brazier burning · ' + Math.round(b.fuel) + '% fuel'); best = { type: 'brazier', b: b, label: lbl }; } }
    d = Math.sqrt(dist2(player.x, player.z, POND.x, POND.z)); if (d < 2.6 && d < bd) { bd = d; best = { type: 'pond', label: state.bait >= 1 ? '[SPACE] Ice fish at the hole (uses 1 bait)' : 'Fishing hole — no bait (hunt snow rabbits)' }; }
    d = Math.sqrt(dist2(player.x, player.z, shrine.x, shrine.z));
    if (!shrine.claimed) { if (d < 4.3 && d < bd) { bd = d; best = { type: 'shrine', label: '[SPACE] Claim Sun Shard #2 at the Ancient Sun Shrine' }; } }
    else if (d < 4.3 && !best) best = { type: 'shrine-done', label: 'Ancient Sun Shrine — Sun Shard claimed (' + state.shards + '/3)' };
    for (i = 0; i < buildings.length; i++) {
      b = buildings[i];
      if (b.type === 'fence' || b.type === 'watchtower') {
        d = Math.sqrt(dist2(player.x, player.z, b.x, b.z));
        if (d < b.radius + 2.2 && d < bd) {
          var uc = b.type === 'fence' ? { stone: 4, iron: 2 } : { stone: 6, iron: 3, crystal: 2 };
          if (canAfford(uc)) { bd = d; best = { type: 'upgrade-bldg', b: b, to: b.type === 'fence' ? 'stone_wall' : 'flame_tower', cost: uc, label: '[SPACE] Upgrade ' + ITEMS[b.type].name + ' -> ' + ITEMS[b.type === 'fence' ? 'stone_wall' : 'flame_tower'].name + ' (' + costText(uc) + ')' }; }
        }
      }
      if (b.type !== 'sun_beacon') continue; d = Math.sqrt(dist2(player.x, player.z, b.x, b.z)); if (d < b.radius + 2.4 && d < bd) { bd = d; var bl = state.victory ? 'Sun Beacon — the winter is broken' : state.siegeStarted ? 'Sun Beacon — the Final Siege is underway!' : '[SPACE] Activate Sun Beacon — summon the Frost Monarch (Final Siege)'; best = { type: 'beacon', b: b, label: bl }; }
    }
    if (supplyDrop.active) { d = Math.sqrt(dist2(player.x, player.z, supplyDrop.x, supplyDrop.z)); if (d < 3.2 && d < bd) { bd = d; best = { type: 'supply', label: '[SPACE] Open Golden Supply Drop!' }; } }
    if (trader.active) { d = Math.sqrt(dist2(player.x, player.z, trader.x, trader.z)); if (d < 3.2 && d < bd) { bd = d; var canTr = state.cooked >= 2 || state.meat >= 3; best = { type: 'trader', label: canTr ? '[SPACE] Trade ' + (state.cooked >= 2 ? '2 cooked meat' : '3 raw meat') + ' -> +3 Iron, +2 Crystal' : 'Wandering Trader — bring 2 cooked or 3 raw meat to trade' }; } }
    for (i = 0; i < poiSpots.length; i++) { var psp = poiSpots[i]; if (!poiSpotUsable(psp)) continue; d = Math.sqrt(dist2(player.x, player.z, psp.x, psp.z)); if (d < psp.r && d < bd) { bd = d; best = { type: 'poi', spot: psp, label: poiSpotLabel(psp) }; } }
    return best;
  }
  function doInteract() {
    if (!state.started || state.over || state.paused) return; var it = getInteract(); if (!it) return;
    if (it.type === 'thaw') {
      var who = it.npc || 'mitts', nm = who === 'bran' ? 'Bran' : who === 'lyra' ? 'Lyra' : 'Mitts';
      if (!state.fireLit) { toast('Light the campfire first to thaw ' + nm + '.', 'warn'); sfx.deny(); return; }
      if (who === 'mitts') { state.thawed = true; crystal.visible = false; mitts.root.visible = true; mitts.x = crystal.position.x; mitts.z = crystal.position.z; mitts.root.position.set(mitts.x, terrainH(mitts.x, mitts.z), mitts.z); mitts.state = 'seek'; mitts.target = null; mitts.idleT = 2; sfx.fire(); toast('Mitts is thawed! They will chop trees and haul wood back to camp.', 'success'); }
      else if (who === 'bran') { state.branThawed = true; branCrystal.group.visible = false; thawCompanion(bran, BRAN_SPOT); bran.state = 'mine'; bran.target = null; bran.swingT = 0; sfx.fire(); toast('Bran the miner is thawed! He will mine Iron Veins and Frost Crystals for you.', 'success'); }
      else { state.lyraThawed = true; lyraCrystal.group.visible = false; thawCompanion(lyra, LYRA_SPOT); lyra.shootCd = 0.8; lyra.shooting = 0; sfx.fire(); toast('Lyra the ranger is thawed! She will follow you and loose arrows at hostiles.', 'success'); }
      saveGame(); // auto-save on companion unlock
    } else if (it.type === 'campfire') {
      var k = it.kind; if (k === 'stoke' || k === 'relight' || k === 'upgrade') state.tutStoke = 1; if (k === 'relight') { if (state.wood < 1) { toast('Need 1 wood to relight the campfire.', 'error'); sfx.deny(); return; } state.wood -= 1; state.fireLit = true; state.fuel = Math.max(state.fuel, 30); sfx.fire(); toast('Campfire relit!', 'success'); }
      else if (k === 'stoke') { if (state.wood < 1) { toast('Need 1 wood to stoke the fire.', 'error'); sfx.deny(); return; } state.wood -= 1; state.fuel = Math.min(FIRE_MAX[state.fireLevel], state.fuel + 25); sfx.fire(); toast('Campfire stoked (+25 fuel)', 'success'); }
      else if (k === 'cook') { state.meat -= 1; state.cooked += 1; sfx.cook(); toast('Cooked 1 meat. Press E to eat.', 'success'); }
      else if (k === 'upgrade') { pay(UP_COST[state.fireLevel]); state.fireLevel += 1; state.fuel = Math.min(FIRE_MAX[state.fireLevel], state.fuel + 45); state.fireLit = true; sfx.build(); toast('Campfire upgraded to Level ' + state.fireLevel + ' (' + (FIRE_NAMES[state.fireLevel] || '') + ')! Warmth radius ' + FIRE_WARM[state.fireLevel] + 'm.', 'success'); renderBuild(); updateHUD(); saveGame(); }
      else toast('Gather wood and stone to stoke or upgrade the fire.', 'warn');
    } else if (it.type === 'brazier') {
      var b = it.b; if (state.wood >= 1 && b.fuel < 99) { var relit = b.fuel <= 0; state.wood -= 1; b.fuel = Math.min(100, b.fuel + 30); sfx.fire(); toast(relit ? 'Brazier relit (+30 fuel)' : 'Brazier stoked (+30 fuel)', 'success'); }
      else if (b.fuel >= 99) toast('Brazier is already roaring.', 'warn'); else { toast('Need 1 wood to stoke the brazier.', 'error'); sfx.deny(); }
    } else if (it.type === 'pond') {
      if (state.bait < 1) { toast('No bait! Hunt snow rabbits for bait.', 'warn'); sfx.deny(); return; } state.bait -= 1; var r = Math.random(); rippleAnim = 0.001; sfx.fish(); var fmsg, ftype = 'success';
      if (r < 0.42) { state.meat += 1; fmsg = 'Caught a trout! +1 raw meat'; }
      else if (r < 0.62) { state.meat += 2; fmsg = 'Caught a salmon! +2 raw meat'; }
      else if (r < 0.72) { state.goldfish += 1; if (profile) { profile.stats.goldfish += 1; saveProfile(); } fmsg = 'A golden fish! +1 goldfish'; }
      else if (r < 0.88) { state.meat += 1; state.bait += 1; fmsg = 'Caught a trout and some bait! +1 meat, +1 bait'; }
      else { state.bait += 1; fmsg = 'An old boot... at least there is bait inside. +1 bait'; ftype = 'warn'; }
      if (state.goldfishCharm && Math.random() < 0.5) { state.bait += 1; fmsg += ' · Goldfish Charm recovers bait'; }
      toast(fmsg, ftype);
    } else if (it.type === 'shrine') { claimShrine(); }
    else if (it.type === 'beacon') {
      if (state.victory) toast('The winter is already broken — the Sun Beacon shines on.', 'success');
      else if (state.siegeStarted) toast('The Final Siege is already underway — defeat the Frost Monarch!', 'warn');
      else startFinalSiege('beacon');
    } else if (it.type === 'upgrade-bldg') {
      if (!canAfford(it.cost)) { toast('Need ' + costText(it.cost) + ' to upgrade.', 'error'); sfx.deny(); return; }
      pay(it.cost);
      var oldB = it.b, ox = oldB.x, oz = oldB.z, orot = oldB.rot || 0, oi = buildings.indexOf(oldB);
      if (oi >= 0) { scene.remove(oldB.mesh); buildings.splice(oi, 1); }
      var nb = addBuilding(it.to, ox, oz); nb.rot = orot; nb.mesh.rotation.y = orot;
      for (var pi = 0; pi < 8; pi++) spawnPuff(ox + (Math.random() - 0.5) * 1.2, 1.2 + Math.random(), oz + (Math.random() - 0.5) * 1.2, 0xffd84a, 0.75, 0.15, 2.2, 0.55, 0.9, 0, 0);
      sfx.build(); toast('Upgraded to ' + ITEMS[it.to].name + '!', 'success'); renderBuild(); updateHUD(); saveGame();
    } else if (it.type === 'supply') {
      claimSupplyDrop();
    } else if (it.type === 'trader') {
      if (state.cooked >= 2) { state.cooked -= 2; }
      else if (state.meat >= 3) { state.meat -= 3; }
      else { toast('Bring 2 cooked meat or 3 raw meat to trade.', 'warn'); sfx.deny(); return; }
      if (profile) { profile.stats.trades += 1; saveProfile(); }
      state.iron += 3; state.crystal += 2;
      spawnLootDrop(trader.x, trader.z, 'iron', 2); spawnLootDrop(trader.x, trader.z, 'crystal', 2);
      spawnFloatText(trader.x, 2.5, trader.z, '+3 Iron +2 Crystal', 'dmg-shard');
      sfx.shard(); toast('Traded with the Wandering Trader: +3 Iron, +2 Crystal!', 'success'); updateHUD(); renderBuild(); saveGame();
    } else if (it.type === 'poi') { usePoiSpot(it.spot); }
  }
  function eat() {
    if (!state.started || state.over || state.paused) return; if (state.cooked < 1) { toast(state.meat > 0 ? 'Cook raw meat at the campfire first (SPACE).' : 'No cooked meat — hunt, fish, then cook.', 'warn'); sfx.deny(); return; } state.cooked -= 1; state.hunger = Math.min(100, state.hunger + 34); state.hp = Math.min(100, state.hp + 10); state.warmth = Math.min(maxWarmth(), state.warmth + 6); sfx.eat(1.1); toast('Ate cooked meat (+34 hunger)', 'success');
  }
  function updatePlayer(dt) {
    state.iframe = Math.max(0, state.iframe - dt); var arrowsP1 = !state.coop; var ix = (keys.d || (arrowsP1 && keys.arrowright) ? 1 : 0) - (keys.a || (arrowsP1 && keys.arrowleft) ? 1 : 0) + joy.x; var iz = (keys.w || (arrowsP1 && keys.arrowup) ? 1 : 0) - (keys.s || (arrowsP1 && keys.arrowdown) ? 1 : 0) - joy.y; var mag = Math.hypot(ix, iz); if (mag > 1) { ix /= mag; iz /= mag; mag = 1; } var az = CAMS[camI].az, gx = ix * Math.cos(az) - iz * Math.sin(az), gz = -ix * Math.sin(az) - iz * Math.cos(az), moving = mag > 0.12;
    if (moving) {
      var sprint = !!(keys.shift || keys.shiftleft || keys.shiftright || sprintToggle); var spd = 6.4 * (sprint ? 1.55 : 1) * (state.frostArmor ? 1.06 : 1) * (state.goldfishCharm ? 1.1 : 1) * (state.wolfCloak ? 1.08 : 1);
      player.x += gx * spd * dt; player.z += gz * spd * dt; if (state.tutStep === 1) { state.tutMove = (state.tutMove || 0) + spd * dt; } var ty = Math.atan2(gx, gz), dy = ty - player.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU; player.yaw += dy * Math.min(1, dt * 15);
    }
    collidePlayer(); player.zoneCd = Math.max(0, player.zoneCd - dt); var zn = zoneAt(player.x, player.z); if (zn.id !== player.zone) { var zUp = zn.id > player.zone; player.zone = zn.id; updateZoneBadge(); if (state.started && !state.over && player.zoneCd <= 0) { player.zoneCd = 2.5; toast((zUp ? 'Entering ' : 'Back to ') + T(zn.name) + ' — cold ' + zn.cold + 'x', zn.id >= 4 ? 'warn' : ''); } } player.anim += dt * (moving ? 9.5 : 3);
    var swinging = player.swing > 0; if (swinging) player.swing = Math.max(0, player.swing - dt);
    if (dude.glb) { // Bob skinned Dude: idle / walk / attack clips driven by gameplay state
      var dclip = swinging ? 'attack' : (moving ? 'walk' : 'idle');
      dude.glb.playClip(dclip, dclip === 'attack' ? 2.5 : dclip === 'walk' ? 1.8 : 1);
    } else {
      var rig = dude.rig; rig.position.y = moving ? Math.abs(Math.sin(player.anim)) * 0.1 : Math.sin(state.t * 2) * 0.025; rig.rotation.z = moving ? Math.sin(player.anim) * 0.04 : 0; var walkA = moving ? Math.sin(player.anim) * 0.62 : 0, ease = 1 - Math.exp(-dt * 14); dude.armL.rotation.x = lerp(dude.armL.rotation.x, walkA, ease);
      if (player.swing > 0) {
        var p = 1 - player.swing / 0.34; dude.armR.rotation.x = p < 0.28 ? lerp(-0.15, -0.85, p / 0.28) : lerp(-0.85, 1.95, Math.pow((p - 0.28) / 0.72, 0.65));
      } else dude.armR.rotation.x = lerp(dude.armR.rotation.x, -0.15 - walkA * 0.55, ease);
    }
    player.y = terrainH(player.x, player.z); dude.root.position.set(player.x, player.y, player.z); dude.root.rotation.y = player.yaw; player.chopCd = Math.max(0, player.chopCd - dt);
    if (weaponBuilt) {
      var wd0 = weaponDef(), sw0 = player.swing > 0 ? (1 - player.swing / 0.34) : 0;
      if (weaponGlbMount) { if (wd0) { weaponGlbMount.position.set(-0.56, 0.72, 0.22); weaponGlbMount.rotation.set(-0.1 + Math.sin(sw0 * Math.PI) * 1.9, 0, 0.3); } }
      if (weaponArmMount) weaponArmMount.rotation.set(-0.2 + Math.sin(sw0 * Math.PI) * 1.5, 0, 0);
    }
    findAutoTarget(); autoAction();
  }
  function collidePlayer() {
    var pr = 0.55; function push(ox, oz, orad) { var dx = player.x - ox, dz = player.z - oz, d = Math.hypot(dx, dz), m = orad + pr; if (d < m) { if (d < 0.001) { dx = 1; dz = 0; d = 1; } player.x = ox + dx / d * m; player.z = oz + dz / d * m; } } push(0, 0, 1.7); if (!state.thawed) push(crystal.position.x, crystal.position.z, 0.9); var i, o; for (i = 0; i < buildings.length; i++) { o = buildings[i]; push(o.x, o.z, o.type === 'fence' ? 0.75 : o.type === 'stone_wall' ? 0.85 : o.radius * 0.82); } for (i = 0; i < trees.length; i++) { o = trees[i]; if (o.alive) push(o.x, o.z, o.colR || (0.6 * o.group.scale.x + 0.12)); } for (i = 0; i < rocks.length; i++) { o = rocks[i]; if (o.alive) push(o.x, o.z, o.colR || (0.7 * o.group.scale.x)); }
    for (i = 0; i < solidProps.length; i++) { o = solidProps[i]; push(o.x, o.z, o.r); }
    for (i = 0; i < nodes.length; i++) { o = nodes[i]; if (o.alive) push(o.x, o.z, 1.4); }
    if (!state.branThawed) push(BRAN_SPOT.x, BRAN_SPOT.z, 0.95);
    if (!state.lyraThawed) push(LYRA_SPOT.x, LYRA_SPOT.z, 0.95);
    push(shrine.x, shrine.z, 2.2);
    var rr = Math.sqrt(player.x * player.x + player.z * player.z), rlim = WORLD_R - 1.0; if (rr > rlim) { player.x *= rlim / rr; player.z *= rlim / rr; }
  }
  function updateSurvival(dt) {
    var mx = maxWarmth(), nearFire = false, nearCabin = false, i, b, d; if (state.fireLit) { state.fuel -= dt * FIRE_DRAIN[state.fireLevel]; if (state.fuel <= 0) { state.fuel = 0; state.fireLit = false; toast('The campfire has gone out! Press SPACE near it to relight it.', 'error'); sfx.howl(0.3); } } if (state.fireLit && Math.sqrt(dist2(player.x, player.z, 0, 0)) < FIRE_WARM[state.fireLevel]) nearFire = true; for (i = 0; i < buildings.length; i++) { b = buildings[i]; d = Math.sqrt(dist2(player.x, player.z, b.x, b.z)); if (b.type === 'brazier' && b.fuel > 0 && d < 5.5) nearFire = true; if (b.type === 'cabin' && d < 7.6) { nearCabin = true; nearFire = true; } if (b.type === 'flame_tower' && d < 6.5) nearFire = true; if (b.type === 'forge' && d < 5.5) nearFire = true; } if (state.coop && p2.active) { if (state.fireLit && Math.sqrt(dist2(p2.x, p2.z, 0, 0)) < FIRE_WARM[state.fireLevel]) nearFire = true; for (i = 0; i < buildings.length; i++) { b = buildings[i]; d = Math.sqrt(dist2(p2.x, p2.z, b.x, b.z)); if (b.type === 'brazier' && b.fuel > 0 && d < 5.5) nearFire = true; if (b.type === 'cabin' && d < 7.6) { nearCabin = true; nearFire = true; } if (b.type === 'flame_tower' && d < 6.5) nearFire = true; if (b.type === 'forge' && d < 5.5) nearFire = true; } } // warm auras: brazier 5.5m, cabin 7.6m, Flame Tower 6.5m, Forge 5.5m
    var inSpring = false; if (springFx.length) { for (i = 0; i < springFx.length; i++) { var sfx0 = springFx[i]; if (dist2(player.x, player.z, sfx0.x, sfx0.z) < 6.6 * 6.6) { inSpring = true; break; } } } // geothermal hot springs warm Dude like a campfire
    if (inSpring) { nearFire = true; state.ctr.spring = 1; if (!state.springNear) { state.springNear = true; if (state.started && !state.over) { toast('Geothermal warmth seeps in — the hot spring restores your warmth.', 'success'); sfx.fire(); checkAchievements(); } } } else state.springNear = false;
    var drain = state.isNight ? (state.bloodMoon ? 1.7 : 1.15) : 0.66; if (state.blizzard) drain *= 1.45; // Blizzard days: 1.45x cold drain (tuned for the huge 920 m map so long expeditions stay fair)
    if (state.aurora) drain *= 0.65; // Aurora Night: 0.65x cold drain
    drain *= zoneAt(player.x, player.z).cold; drain *= diff().cold; var coldMul = 1; if (state.furCoat) coldMul = Math.min(coldMul, 0.62); if (state.wolfCloak) coldMul = Math.min(coldMul, 0.5); if (state.bearCloak) coldMul = Math.min(coldMul, 0.42); if (state.frostArmor) coldMul = Math.min(coldMul, 0.35); drain *= coldMul; // Zone 1 Camp Clearing 1x, Zone 2 Frozen Pines 1.55x, Zone 3 Frostpeak Ruins 2.2x; Frost Armor 65% cold reduction, Fur Coat 38%
    state.warmth = nearFire ? Math.min(mx, state.warmth + dt * (state.isNight ? 9 : 7)) : Math.max(0, state.warmth - dt * drain); state.hunger = Math.max(0, state.hunger - dt * 0.62 * diff().hunger); var dmg = (state.warmth <= 0 ? 2.6 : 0) + (state.hunger <= 0 ? 1.3 : 0); if (dmg > 0) { state.hp -= dt * dmg; if (state.hp <= 0) { state.hp = 0; gameOver(); return; } }
    else if (state.hunger > 35 && state.warmth > 20) state.hp = Math.min(100, state.hp + dt * (nearCabin ? 2.3 : 1.1));
    warnT -= dt; if (warnT <= 0) { warnT = 6; if (state.warmth > 0 && state.warmth < 25) toast(state.blizzard ? 'Freezing! Blizzard winds cut through — find warmth fast.' : 'Freezing! Warm up by a lit fire.', 'warn'); else if (state.hunger < 20 && state.hunger > 0) toast('Starving! Eat cooked meat (E).', 'warn'); else if (state.hp < 30) toast('Health low! Eat, warm up and fight back.', 'warn'); }
  }

  /* ---------------------------------------------------------------- Buildings, arrows, nature & fire animation */
  function fireArrow(b, target) {
    var g = new THREE.Group(), shaft = cyl(0.035, 0.035, 0.95, mat(0x7a5230), 5); shaft.rotation.x = Math.PI / 2; g.add(shaft); var tip = cone(0.09, 0.26, basic(0xffe27a), 6); tip.rotation.x = Math.PI / 2; tip.position.z = 0.58; tip.castShadow = false; g.add(tip); var gl = glowSprite(fireGlowTex, 1.6, 0.7); g.add(gl); g.position.set(b.x, (b.y || 0) + 4.55, b.z); scene.add(g); arrows.push({ g: g, target: target, life: 2.2, dmg: 14 + state.day * 2 }); if (state.t - arrowsFired > 0.3) { arrowsFired = state.t; sfx.arrow(0.6); }
  }
  function fireFireball(b, target) { // Flame Tower projectile: glowing fireball, 42 dmg, 17m range
    var g = new THREE.Group(), core = sph(0.36, basic(0xffd35a), 10, 8); core.castShadow = false; g.add(core);
    g.add(glowSprite(glowTex('255,150,50'), 3.2, 0.95)); g.add(glowSprite(fireGlowTex, 2.0, 0.7));
    g.add(new THREE.PointLight(0xff8a3a, 1.5, 9, 1.8));
    g.position.set(b.x, (b.y || 0) + (b.muzzleY || 5.4), b.z); scene.add(g);
    arrows.push({ g: g, target: target, life: 2.2, dmg: b.dmg || 42, speed: 21, fire: true });
    if (state.t - arrowsFired > 0.25) { arrowsFired = state.t; sfx.fireball(); }
  }
  function updateBuildings(dt) {
    for (var i = buildings.length - 1; i >= 0; i--) {
      var b = buildings[i], j;
      if (b.type === 'brazier') {
        b.fuel = Math.max(0, b.fuel - dt * 0.42); var on = b.fuel > 0, fl = 0.85 + Math.sin(state.t * 11 + b.spin) * 0.13 + Math.sin(state.t * 23 + b.spin * 2) * 0.06; b.ud.flames.visible = on; b.ud.glow.visible = on; if (b.light) b.light.intensity = on ? 1.9 * fl * (0.55 + 0.45 * Math.min(1, b.fuel / 28)) : 0; b.ud.glow.material.opacity = on ? 0.36 * fl : 0; for (j = 0; j < b.ud.flameMeshes.length; j++) { var f = b.ud.flameMeshes[j]; f.scale.y = on ? 0.8 + 0.3 * Math.sin(state.t * 13 + j * 2 + b.spin) : 0.01; f.scale.x = 1 + 0.12 * Math.cos(state.t * 17 + j); f.rotation.y += dt * (2 + j); }
      } else if (b.type === 'cabin') { if (b.ud.light) b.ud.light.intensity = 1.85 * (0.9 + Math.sin(state.t * 7 + b.spin) * 0.08); }
      else if (b.type === 'watchtower') {
        b.cd -= dt; if (b.cd <= 0) {
          var best = null, bd = b.range * b.range; for (j = 0; j < entities.length; j++) { var e = entities[j]; if (e.dead || !e.hostile) continue; var d2 = dist2(b.x, b.z, e.x, e.z); if (d2 < bd) { bd = d2; best = e; } } if (best) { b.cd = 1.25; fireArrow(b, best); } else b.cd = 0.25;
        }
      }
      else if (b.type === 'flame_tower') { // 17m fireballs + warm point light & 6.5m warmth aura (handled in updateSurvival)
        var ft = 0.86 + Math.sin(state.t * 12 + b.spin) * 0.12 + Math.sin(state.t * 25 + b.spin * 2) * 0.05;
        if (b.light) b.light.intensity = 2.5 * ft;
        if (b.ud.glow) b.ud.glow.material.opacity = 0.42 * ft;
        if (b.ud.flameMeshes) for (j = 0; j < b.ud.flameMeshes.length; j++) { var ff = b.ud.flameMeshes[j]; ff.scale.y = 0.82 + 0.3 * Math.sin(state.t * 14 + j * 2 + b.spin); ff.scale.x = 1 + 0.12 * Math.cos(state.t * 18 + j); ff.rotation.y += dt * (2 + j); }
        b.cd -= dt;
        if (b.cd <= 0) {
          var fbest = null, fbd = b.range * b.range;
          for (j = 0; j < entities.length; j++) { var fe = entities[j]; if (fe.dead || !fe.hostile) continue; var fd2 = dist2(b.x, b.z, fe.x, fe.z); if (fd2 < fbd) { fbd = fd2; fbest = fe; } }
          if (fbest) { b.cd = 1.7; fireFireball(b, fbest); } else b.cd = 0.3;
        }
      }
      else if (b.type === 'forge') {
        if (b.light) b.light.intensity = 2.2 * (0.88 + Math.sin(state.t * 6.5 + b.spin) * 0.1);
        if (b.ud.glow) b.ud.glow.material.opacity = 0.36 + 0.08 * Math.sin(state.t * 5 + b.spin);
      }
      else if (b.type === 'bone_totem') {
        if (b.light) b.light.intensity = 1.5 + Math.sin(state.t * 4 + b.spin) * 0.35;
        if (b.ud.glow) b.ud.glow.material.opacity = 0.32 + 0.1 * Math.sin(state.t * 4 + b.spin);
      }
      else if (b.type === 'sun_beacon') {
        var bu = b.ud, orbY = bu.orbY || 4.45;
        if (bu.orb) { bu.orb.position.y = orbY + Math.sin(state.t * 1.6 + b.spin) * 0.12; bu.orb.rotation.y += dt * (state.siegeStarted && !state.victory ? 2.8 : 0.9); }
        if (bu.glow) bu.glow.material.opacity = 0.5 + 0.14 * Math.sin(state.t * 3 + b.spin);
        if (b.light) b.light.intensity = (state.victory ? 3.1 : 2.3) + 0.4 * Math.sin(state.t * 5 + b.spin);
      }
    }
  }
  function updateArrows(dt) {
    for (var i = arrows.length - 1; i >= 0; i--) {
      var a = arrows[i], e = a.target; a.life -= dt; if (a.life <= 0 || !e || e.dead) { scene.remove(a.g); arrows.splice(i, 1); continue; }
      if (a.fire) { a.g.rotation.y += dt * 9; if (a.g.children[0]) a.g.children[0].scale.setScalar(1 + Math.sin(state.t * 30 + i) * 0.16); }
      var ty = (KIND_INFO[e.kind] && KIND_INFO[e.kind].hitY) || 0.9; ty += terrainH(e.x, e.z); var dx = e.x - a.g.position.x, dy = ty - a.g.position.y, dz = e.z - a.g.position.z, spd = a.speed || 19, d = Math.hypot(dx, dy, dz) || 1; if (d < 0.8 || d < spd * dt) { hitEnemy(e, a.dmg, a.fire ? 'fireball' : 'arrow'); scene.remove(a.g); arrows.splice(i, 1); continue; } a.g.position.x += dx / d * spd * dt; a.g.position.y += dy / d * spd * dt; a.g.position.z += dz / d * spd * dt; a.g.lookAt(e.x, ty, e.z);
    }
  }
  function updateNature(dt) {
    var i, t;
    for (i = 0; i < trees.length; i++) {
      t = trees[i];
      if (t.alive) {
        if (t.grow < 1) { t.grow = Math.min(1, t.grow + dt / 2.2); t.group.scale.setScalar(t.baseS * (0.15 + 0.85 * (1 - Math.pow(1 - t.grow, 3)))); } if (t.shake > 0) { t.shake = Math.max(0, t.shake - dt); t.group.rotation.z = Math.sin(state.t * 46 + i) * 0.075 * (t.shake / 0.35); t.group.rotation.x = Math.cos(state.t * 39 + i) * 0.04 * (t.shake / 0.35); }
      } else if (t.falling > 0) {
        t.falling += dt / 0.62;
        var fk = Math.min(1, t.falling), tilt = fk * fk * 1.46, fd = t.fallDir || 0;
        t.group.rotation.x = Math.cos(fd) * tilt; t.group.rotation.z = -Math.sin(fd) * tilt;
        if (fk > 0.7) t.group.scale.setScalar(t.baseS * Math.max(0.05, 1 - (fk - 0.7) / 0.3));
        if (fk >= 1) { t.falling = 0; t.group.visible = false; t.group.rotation.x = 0; t.group.rotation.z = 0; }
      } else { t.regrow -= dt; if (t.regrow <= 0) { t.alive = true; t.hp = 3; t.barTimer = 0; t.grow = 0; t.shake = 0; t.falling = 0; t.group.rotation.x = 0; t.group.rotation.z = 0; t.group.scale.setScalar(t.baseS * 0.15); t.group.visible = true; } }
    }
    for (i = 0; i < rocks.length; i++) {
      t = rocks[i];
      if (t.alive) {
        if (t.grow < 1) { t.grow = Math.min(1, t.grow + dt / 2.5); t.group.scale.setScalar(t.baseS * (0.2 + 0.8 * (1 - Math.pow(1 - t.grow, 3)))); } if (t.shake > 0) { t.shake = Math.max(0, t.shake - dt); t.group.rotation.z = Math.sin(state.t * 52 + i) * 0.06 * (t.shake / 0.3); }
      } else { t.regrow -= dt; if (t.regrow <= 0) { t.alive = true; t.hp = 4; t.barTimer = 0; t.grow = 0; t.shake = 0; t.group.rotation.z = 0; t.group.scale.setScalar(t.baseS * 0.2); t.group.visible = true; } }
    }
    for (i = 0; i < nodes.length; i++) { // Iron Veins & Frost Crystals: shake, regrow and respawn
      t = nodes[i];
      if (t.alive) {
        if (t.grow < 1) { t.grow = Math.min(1, t.grow + dt / 2.4); t.group.scale.setScalar(t.baseS * (0.2 + 0.8 * (1 - Math.pow(1 - t.grow, 3)))); }
        if (t.shake > 0) { t.shake = Math.max(0, t.shake - dt); t.group.rotation.z = Math.sin(state.t * 50 + i) * 0.055 * (t.shake / 0.3); t.group.rotation.x = Math.cos(state.t * 43 + i) * 0.03 * (t.shake / 0.3); if (t.shake <= 0) { t.group.rotation.x = 0; t.group.rotation.z = 0; } }
      } else { t.regrow -= dt; if (t.regrow <= 0) { t.alive = true; t.hp = t.maxHp; t.barTimer = 0; t.grow = 0; t.shake = 0; t.group.rotation.x = 0; t.group.rotation.z = 0; t.group.scale.setScalar(t.baseS * 0.2); t.group.visible = true; } }
    }
  }
  // Frost Land style Layered Stylized Cartoon Fire & Billowing Chimney Smoke Puff VFX
  var puffTex = (function () {
    var c = doc.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d');
    var gr = g.createRadialGradient(32, 32, 4, 32, 32, 30);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.55, 'rgba(255,255,255,0.88)');
    gr.addColorStop(0.85, 'rgba(255,255,255,0.35)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  var vfxPuffs = [], vfxEmitT = 0;
  function spawnPuff(x, y, z, col, size0, size1, vy, life, opacity, driftX, driftZ) {
    if (vfxPuffs.length > 72) return;
    var sm = new THREE.SpriteMaterial({ map: puffTex, color: col, transparent: true, opacity: opacity, depthWrite: false });
    var sp = new THREE.Sprite(sm);
    sp.position.set(x, y, z); sp.scale.setScalar(size0);
    scene.add(sp);
    vfxPuffs.push({ sp: sp, age: 0, life: life, s0: size0, s1: size1, vy: vy, op: opacity, dx: driftX || 0, dz: driftZ || 0 });
  }
  function updateVfxPuffs(dt) {
    if (!state.paused && state.fireLit) {
      vfxEmitT -= dt;
      if (vfxEmitT <= 0) {
        vfxEmitT = 0.095;
        var hasTower = !!fireGroup.userData.bobModel;
        var fy = hasTower ? 4.35 : 0.95;
        var lvlS = 0.9 + state.fireLevel * 0.14;
        // Layered cartoon flame puffs (bright yellow core + fiery orange tongue)
        spawnPuff((Math.random() - 0.5) * 0.24, fy, (Math.random() - 0.5) * 0.24, 0xffe44d, 0.72 * lvlS, 0.18, 2.2, 0.42, 0.92, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4);
        spawnPuff((Math.random() - 0.5) * 0.34, fy + 0.2, (Math.random() - 0.5) * 0.34, 0xff6b1a, 0.88 * lvlS, 0.22, 2.6, 0.52, 0.82, (Math.random() - 0.5) * 0.55, (Math.random() - 0.5) * 0.55);
        // Billowing cartoon charcoal-gray smoke cloud rising from the Furnace chimney
        if (Math.random() < 0.72) {
          spawnPuff((Math.random() - 0.5) * 0.35, fy + 0.85, (Math.random() - 0.5) * 0.35, 0x525d6b, 0.82 * lvlS, 2.65 * lvlS, 2.15, 2.3, 0.44, 0.45 + (Math.random() - 0.5) * 0.45, -0.25 + (Math.random() - 0.5) * 0.35);
        }
        // Subtle fire puffs on lit Braziers & Flame Towers
        for (var bi = 0; bi < buildings.length; bi++) {
          var b = buildings[bi];
          if ((b.type === 'brazier' && b.fuel > 0) || b.type === 'flame_tower') {
            if (Math.random() < 0.38) {
              var by = (b.y || 0) + (b.type === 'flame_tower' ? 5.35 : 1.55);
              spawnPuff(b.x + (Math.random() - 0.5) * 0.25, by, b.z + (Math.random() - 0.5) * 0.25, 0xff8c24, 0.65, 0.16, 1.8, 0.45, 0.82, 0, 0);
            }
          }
        }
      }
    }
    for (var i = vfxPuffs.length - 1; i >= 0; i--) {
      var p = vfxPuffs[i];
      p.age += dt;
      var k = p.age / p.life;
      if (k >= 1) {
        scene.remove(p.sp); p.sp.material.dispose();
        vfxPuffs.splice(i, 1); continue;
      }
      p.sp.position.x += p.dx * dt;
      p.sp.position.y += p.vy * dt;
      p.sp.position.z += p.dz * dt;
      p.sp.scale.setScalar(lerp(p.s0, p.s1, k));
      p.sp.material.opacity = p.op * (1 - k * k);
    }
  }
  var rippleAnim = 0;
  function updateFire(dt) {
    updateVfxPuffs(dt);
    var lit = state.fireLit, lvl = state.fireLevel, fl = 0.82 + Math.sin(state.t * 13) * 0.1 + Math.sin(state.t * 29 + 1.3) * 0.06 + Math.sin(state.t * 7.1) * 0.04, cr = clearRadius(), cs = lerp(clearing.scale.x, cr, 1 - Math.exp(-dt * 2.4)); clearing.scale.set(cs, 1, cs); clearRing.material.opacity = lit ? 0.2 + 0.08 * fl : 0.04; flames.visible = lit; fireGlow.visible = lit; for (var i = 0; i < flameMeshes.length; i++) { var f = flameMeshes[i]; if (!lit) continue; f.scale.set(1 + 0.12 * Math.sin(state.t * 17 + i), (0.85 + 0.25 * Math.sin(state.t * (10 + i * 3.1) + i * 2) + 0.1 * Math.sin(state.t * 27 + i)) * (1 + 0.08 * (lvl - 1)), 1 + 0.12 * Math.cos(state.t * 15 + i)); f.rotation.y += dt * 2.5 * (i % 2 ? 1 : -1); }
    fireLight.distance = 15 + lvl * 3.6; fireLight.intensity = lit ? (2.0 + lvl * 0.42) * fl : 0; fireGlow.scale.setScalar((3.4 + lvl * 0.55) * (0.92 + 0.08 * fl)); fireGlow.material.opacity = lit ? (state.isNight ? 0.42 : 0.14) * fl : 0; if (!state.thawed) { crystal.rotation.y += dt * 0.45; crys1.position.y = 1.35 + Math.sin(state.t * 1.8) * 0.08; crysGlow.material.opacity = (state.isNight ? 0.42 : 0.16) + 0.06 * Math.sin(state.t * 3.2); crysLight.intensity = 1.4 + 0.4 * Math.sin(state.t * 4); }
    for (var ci = 0; ci < iceCages.length; ci++) { var cg = iceCages[ci]; if (!cg.group.visible) continue; cg.group.rotation.y += dt * 0.4; cg.core.position.y = 1.35 + Math.sin(state.t * 1.8 + ci * 1.7) * 0.08; cg.glow.material.opacity = 0.42 + 0.14 * Math.sin(state.t * 3.2 + ci); cg.light.intensity = 1.3 + 0.35 * Math.sin(state.t * 4 + ci); }
    var sxf = shrine.mesh.userData; if (!shrine.claimed) { sxf.orb.rotation.y += dt * 0.9; sxf.orb.position.y = shrine.orbY + Math.sin(state.t * 1.6) * 0.12; sxf.glow.material.opacity = 0.5 + 0.12 * Math.sin(state.t * 2.7); sxf.light.intensity = 2.1 + 0.35 * Math.sin(state.t * 5.3); }
    if (rippleAnim > 0) { rippleAnim += dt * 0.8; ripple.scale.setScalar(0.7 + rippleAnim * 2.6); ripple.material.opacity = Math.max(0, 0.6 * (1 - rippleAnim)); if (rippleAnim > 1) rippleAnim = 0; } else { var ph = (state.t * 0.5) % 1; ripple.scale.setScalar(0.7 + ph * 2.0); ripple.material.opacity = 0.42 * (1 - ph); }
  }

  /* ---------------------------------------------------------------- Camera, snow particles, sky & HUD */
  var CAMS = [{ n: 'Classic', d: 21, az: deg(45), el: deg(36) }, { n: 'Close', d: 15.5, az: deg(36), el: deg(32) }, { n: 'Wide', d: 31, az: deg(53), el: deg(42) }, { n: 'Vista', d: 34, az: deg(48), el: deg(22) }, { n: 'West Orbit', d: 28, az: deg(-40), el: deg(24) }, { n: 'North Orbit', d: 24, az: deg(135), el: deg(30) }]; var camI = 0, camPos = new THREE.Vector3(), camLook = new THREE.Vector3(player.x, 1.1, player.z), camSnap = true, shake = 0; function cycleCamera() { camI = (camI + 1) % CAMS.length; toast('Camera: ' + CAMS[camI].n + ' (' + (camI + 1) + '/' + CAMS.length + ')'); }
  function updateCamera(dt) {
    var m = CAMS[camI], k = 1 - Math.exp(-dt * 6); camLook.x = lerp(camLook.x, player.x, k); camLook.y = lerp(camLook.y, (player.y || 0) + 1.15, k); camLook.z = lerp(camLook.z, player.z, k);
    var ce = Math.cos(m.el) * m.d, dx = camLook.x + Math.sin(m.az) * ce, dy = camLook.y + Math.sin(m.el) * m.d, dz = camLook.z + Math.cos(m.az) * ce;
    if (camSnap) { camPos.set(dx, dy, dz); camSnap = false; } else { var kc = 1 - Math.exp(-dt * 4.2); camPos.x = lerp(camPos.x, dx, kc); camPos.y = lerp(camPos.y, dy, kc); camPos.z = lerp(camPos.z, dz, kc); }
    shake = Math.max(0, shake - dt * 3.5);
    var cy = Math.max(camPos.y, terrainH(camPos.x, camPos.z) + 1.9); // never sink the camera under the snow dunes
    camera.position.set(camPos.x + (shake ? Math.sin(state.t * 70) * shake * 0.25 : 0), cy + (shake ? Math.cos(state.t * 63) * shake * 0.2 : 0), camPos.z); camera.lookAt(camLook);
  }
  /* ---------------------------------------------------------------- World-space FX: target-only health bars & floating numbers */
  var BAR_TIME = 3.2, FLOAT_LIFE = 0.8, FX_V = new THREE.Vector3(), FX_S = { x: 0, y: 0 };
  var fxLayer = doc.createElement('div'); fxLayer.id = 'world-fx-layer'; fxLayer.setAttribute('aria-hidden', 'true'); fxLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:8;overflow:hidden'; doc.body.appendChild(fxLayer);
  var fxStyle = doc.createElement('style'); fxStyle.id = 'world-fx-style';
  fxStyle.textContent = '#world-fx-layer{position:fixed;inset:0;pointer-events:none;z-index:8;overflow:hidden}'
    + '.wfx-hpbar{position:absolute;left:0;top:0;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:stretch;gap:2px;min-width:62px;padding:4px 7px 5px;border-radius:9px;background:rgba(8,13,23,.86);border:1px solid rgba(155,195,240,.35);box-shadow:0 3px 10px rgba(0,0,0,.45);color:#eef6ff;font:600 10px/1.15 system-ui,-apple-system,sans-serif;white-space:nowrap;pointer-events:none;box-sizing:border-box;will-change:left,top}'
    + '.wfx-hp-top{display:flex;align-items:baseline;justify-content:space-between;gap:7px}'
    + '.wfx-hp-label{font-weight:700;letter-spacing:.25px}'
    + '.wfx-hp-text{font-weight:600;font-size:9px;color:#cfe0f2;font-variant-numeric:tabular-nums}'
    + '.wfx-hp-track{width:100%;min-width:52px;height:5px;border-radius:99px;background:rgba(255,255,255,.16);overflow:hidden}'
    + '.wfx-hp-fill{height:100%;width:100%;border-radius:99px;background:#ff8a5c}'
    + '.wfx-hp-fill.enemy,.wfx-hpbar.enemy .wfx-hp-fill{background:linear-gradient(90deg,#ff5f45,#ffb14d)}'
    + '.wfx-hp-fill.boss,.wfx-hpbar.boss .wfx-hp-fill{background:linear-gradient(90deg,#b3122f,#ff4d6d)}'
    + '.wfx-hp-fill.tree,.wfx-hpbar.tree .wfx-hp-fill{background:linear-gradient(90deg,#278a55,#7be495)}'
    + '.wfx-hp-fill.rock,.wfx-hpbar.rock .wfx-hp-fill{background:linear-gradient(90deg,#6f7f96,#c6d2e0)}'
    + '.wfx-hp-fill.rabbit,.wfx-hpbar.rabbit .wfx-hp-fill{background:linear-gradient(90deg,#c9b48c,#fff1d2)}'
    + '.wfx-dmg{position:absolute;left:0;top:0;transform:translate(-50%,-50%);font:800 15px/1 system-ui,-apple-system,sans-serif;color:#fff;letter-spacing:.2px;white-space:nowrap;pointer-events:none;text-shadow:0 2px 0 rgba(0,0,0,.7),0 0 8px rgba(0,0,0,.6);will-change:left,top,opacity}'
    + '.wfx-dmg.dmg-player{color:#ffffff}'
    + '.wfx-dmg.dmg-crit{color:#ffd84a;font-size:18px}'
    + '.wfx-dmg.dmg-arrow{color:#9fe8ff}'
    + '.wfx-dmg.dmg-wood{color:#e8b878}'
    + '.wfx-dmg.dmg-stone{color:#d3dde8}'
    + '.wfx-dmg.dmg-hurt{color:#ff5b5b}'
    + '.wfx-dmg.dmg-meat{color:#ff9aa8}'
    + '.wfx-dmg.dmg-iron{color:#f2b27c}'
    + '.wfx-dmg.dmg-crystal{color:#8fe9ff}'
    + '.wfx-dmg.dmg-shard{color:#ffe06a;font-size:17px}'
    + '.wfx-dmg.dmg-fire{color:#ffb347;font-size:17px}'
    + '.wfx-dmg.dmg-thorns{color:#c9b8ff}'
    + '.wfx-hp-fill.iron,.wfx-hpbar.iron .wfx-hp-fill{background:linear-gradient(90deg,#8a5a3a,#f0a868)}'
    + '.wfx-hp-fill.crystal,.wfx-hpbar.crystal .wfx-hp-fill{background:linear-gradient(90deg,#2b9fd4,#9feaff)}';
  (doc.head || doc.documentElement).appendChild(fxStyle);
  var barPool = [], floatPool = [], floatTexts = [];
  function acquireBar(i) {
    while (barPool.length <= i) {
      var root = doc.createElement('div'); root.className = 'wfx-hpbar'; root.style.display = 'none';
      var top = doc.createElement('div'); top.className = 'wfx-hp-top';
      var label = doc.createElement('span'); label.className = 'wfx-hp-label';
      var hp = doc.createElement('span'); hp.className = 'wfx-hp-text';
      var track = doc.createElement('div'); track.className = 'wfx-hp-track';
      var fill = doc.createElement('div'); fill.className = 'wfx-hp-fill';
      top.appendChild(label); top.appendChild(hp); track.appendChild(fill); root.appendChild(top); root.appendChild(track);
      barPool.push({ root: root, label: label, hp: hp, fill: fill, shown: false, labelText: '', hpText: '', cls: '', rootCls: '', pct: -1 });
    }
    return barPool[i];
  }
  function acquireFloatEl() { var el = floatPool.pop() || doc.createElement('div'); fxLayer.appendChild(el); return el; }
  function releaseFloatEl(el) { el.style.display = 'none'; el.style.opacity = '0'; if (el.parentNode) el.parentNode.removeChild(el); if (floatPool.length < 48) floatPool.push(el); }
  function spawnFloatText(x, y, z, text, cls) {
    var el = acquireFloatEl(); el.className = 'wfx-dmg ' + (cls || 'dmg-player'); el.textContent = text; el.style.display = 'block'; el.style.opacity = '1';
    floatTexts.push({ el: el, x: x, y: y, z: z, age: 0, drift: rand(-0.4, 0.4), rise: 1.35 });
    if (floatTexts.length > 48) { var old = floatTexts.shift(); releaseFloatEl(old.el); }
  }
  function isBuildOpen() { return !!(buildModal && !buildModal.classList.contains('hidden')); }
  function enemyBarY(e) { var i = KIND_INFO[e.kind] || {}; return (terrainH(e.x, e.z) || 0) + (e.kind === 'alpha' ? 3.95 : i.barY || 2.45); }
  function enemyFloatY(e) { var i = KIND_INFO[e.kind] || {}; return (terrainH(e.x, e.z) || 0) + (e.kind === 'alpha' ? 2.95 : i.floatY || 1.75); }
  function enemyLabel(e) { var i = KIND_INFO[e.kind] || {}; return e.kind === 'alpha' ? (e.boss ? 'Blood Alpha' : 'Wolf') : (i.label || e.kind || 'Enemy'); }
  function treeBarY(t) { var k = t.baseS ? ((t.group && t.group.scale.x) || t.baseS) / t.baseS : 1; return (t.topH || 4.2) * k + 0.45; }
  function treeFloatY(t) { var k = t.baseS ? ((t.group && t.group.scale.x) || t.baseS) / t.baseS : 1; return (t.topH || 4.2) * 0.76 * k; }
  function rockBarY(t) { var k = t.baseS ? (t.group.scale.x / t.baseS) : 1; return ((t.barH || 1.4) + 0.4) * k; }
  function rockFloatY(t) { var k = t.baseS ? (t.group.scale.x / t.baseS) : 1; return (t.barH || 1.4) * 0.85 * k; }
  function nodeBarY(n) { var k = n.baseS ? (n.group.scale.x / n.baseS) : 1; return (n.barH || 2.2) * k + 0.35; }
  function nodeFloatY(n) { var k = n.baseS ? (n.group.scale.x / n.baseS) : 1; return (n.barH || 2.2) * 0.74 * k; }
  function decayBarTimers(dt) {
    var i;
    for (i = 0; i < entities.length; i++) if (entities[i].barTimer > 0) entities[i].barTimer = Math.max(0, entities[i].barTimer - dt);
    for (i = 0; i < trees.length; i++) if (trees[i].barTimer > 0) trees[i].barTimer = Math.max(0, trees[i].barTimer - dt);
    for (i = 0; i < rocks.length; i++) if (rocks[i].barTimer > 0) rocks[i].barTimer = Math.max(0, rocks[i].barTimer - dt);
    for (i = 0; i < nodes.length; i++) if (nodes[i].barTimer > 0) nodes[i].barTimer = Math.max(0, nodes[i].barTimer - dt);
  }
  function clearWorldFx() {
    var i;
    for (i = 0; i < barPool.length; i++) if (barPool[i].shown) hideBar(barPool[i]);
    for (i = 0; i < floatTexts.length; i++) releaseFloatEl(floatTexts[i].el); floatTexts.length = 0;
    for (i = 0; i < entities.length; i++) entities[i].barTimer = 0;
    for (i = 0; i < trees.length; i++) trees[i].barTimer = 0;
    for (i = 0; i < rocks.length; i++) rocks[i].barTimer = 0;
    for (i = 0; i < nodes.length; i++) nodes[i].barTimer = 0;
    state.target = null; state.targetKind = '';
  }
  function projectFx(x, y, z, w, h) {
    FX_V.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); if (FX_V.z > -0.05) return false;
    FX_V.set(x, y, z).project(camera); if (FX_V.z > 1 || FX_V.z < -1) return false;
    FX_S.x = (FX_V.x * 0.5 + 0.5) * w; FX_S.y = (-FX_V.y * 0.5 + 0.5) * h;
    return FX_S.x > -100 && FX_S.x < w + 100 && FX_S.y > -100 && FX_S.y < h + 100;
  }
  function drawBar(i, cls, label, hp, maxHp) {
    var b = acquireBar(i), pct = clamp(maxHp > 0 ? hp / maxHp : 0, 0, 1) * 100, rootCls = 'wfx-hpbar ' + cls, txt = Math.max(0, Math.ceil(hp)) + '/' + Math.max(1, Math.ceil(maxHp));
    if (b.rootCls !== rootCls) { b.root.className = rootCls; b.rootCls = rootCls; }
    if (!b.shown) { if (!b.root.parentNode) fxLayer.appendChild(b.root); b.root.style.display = 'block'; b.shown = true; }
    b.root.style.left = FX_S.x.toFixed(1) + 'px'; b.root.style.top = FX_S.y.toFixed(1) + 'px';
    if (b.labelText !== label) { b.label.textContent = label; b.labelText = label; }
    if (b.hpText !== txt) { b.hp.textContent = txt; b.hpText = txt; }
    if (b.cls !== cls) { b.fill.className = 'wfx-hp-fill ' + cls; b.cls = cls; }
    if (Math.abs(b.pct - pct) > 0.05) { b.fill.style.width = pct.toFixed(1) + '%'; b.pct = pct; }
  }
  function hideBar(b) { b.root.style.display = 'none'; if (b.root.parentNode) b.root.parentNode.removeChild(b.root); b.shown = false; }
  function hideAllBars() { for (var i = 0; i < barPool.length; i++) if (barPool[i].shown) hideBar(barPool[i]); }
  function updateWorldFx(dt) {
    if (!state.started || state.over) { clearWorldFx(); return; }
    var w = window.innerWidth || 1280, h = window.innerHeight || 720, i, fxDt = state.paused ? 0 : dt;
    for (i = floatTexts.length - 1; i >= 0; i--) {
      var f = floatTexts[i]; f.age += fxDt; var p = clamp(f.age / FLOAT_LIFE, 0, 1);
      if (p >= 1) { releaseFloatEl(f.el); floatTexts.splice(i, 1); continue; }
      var fy = f.y + p * f.rise + Math.sin(p * Math.PI) * 0.14;
      if (!projectFx(f.x + f.drift * p, fy, f.z, w, h)) { if (f.el.style.display !== 'none') f.el.style.display = 'none'; continue; }
      if (f.el.style.display !== 'block') f.el.style.display = 'block';
      f.el.style.left = FX_S.x.toFixed(1) + 'px'; f.el.style.top = FX_S.y.toFixed(1) + 'px'; f.el.style.opacity = (1 - p * p).toFixed(3);
    }
    if (state.paused || isBuildOpen()) { hideAllBars(); return; }
    var bi = 0, tg = state.target, kind = state.targetKind;
    if (tg && kind) {
      if ((kind === 'enemy' || kind === 'wild') && !tg.dead) { if (projectFx(tg.x, enemyBarY(tg), tg.z, w, h)) drawBar(bi++, tg.boss ? 'boss' : tg.kind === 'rabbit' || tg.kind === 'fox' ? 'rabbit' : 'enemy', enemyLabel(tg), tg.hp, tg.maxHp); }
      else if (kind === 'tree' && tg.alive) { if (projectFx(tg.x, treeBarY(tg), tg.z, w, h)) drawBar(bi++, 'tree', 'Tree', tg.hp, tg.maxHp || 3); }
      else if (kind === 'rock' && tg.alive) { if (projectFx(tg.x, rockBarY(tg), tg.z, w, h)) drawBar(bi++, 'rock', 'Rock', tg.hp, tg.maxHp || 4); }
      else if ((kind === 'iron' || kind === 'crystal') && tg.alive) { if (projectFx(tg.x, nodeBarY(tg), tg.z, w, h)) drawBar(bi++, kind, kind === 'iron' ? 'Iron Vein' : 'Frost Crystal', tg.hp, tg.maxHp); }
    }
    for (i = 0; i < entities.length; i++) {
      var e = entities[i]; if (e.dead || e === tg || (e.ambient && !e.hostile) || !(e.barTimer > 0)) continue;
      if (projectFx(e.x, enemyBarY(e), e.z, w, h)) drawBar(bi++, e.boss ? 'boss' : 'enemy', enemyLabel(e), e.hp, e.maxHp);
    }
    for (i = 0; i < trees.length; i++) {
      var tr = trees[i]; if (!tr.alive || tr === tg || !(tr.barTimer > 0)) continue;
      if (projectFx(tr.x, treeBarY(tr), tr.z, w, h)) drawBar(bi++, 'tree', 'Tree', tr.hp, tr.maxHp || 3);
    }
    for (i = 0; i < rocks.length; i++) {
      var rk = rocks[i]; if (!rk.alive || rk === tg || !(rk.barTimer > 0)) continue;
      if (projectFx(rk.x, rockBarY(rk), rk.z, w, h)) drawBar(bi++, 'rock', 'Rock', rk.hp, rk.maxHp || 4);
    }
    for (i = 0; i < nodes.length; i++) {
      var nd = nodes[i]; if (!nd.alive || nd === tg || !(nd.barTimer > 0)) continue;
      if (projectFx(nd.x, nodeBarY(nd), nd.z, w, h)) drawBar(bi++, nd.kind, nd.kind === 'iron' ? 'Iron Vein' : 'Frost Crystal', nd.hp, nd.maxHp);
    }
    for (i = bi; i < barPool.length; i++) if (barPool[i].shown) hideBar(barPool[i]);
  }
  var SNOW_N = 420, snowPos = new Float32Array(SNOW_N * 3), snowVel = new Float32Array(SNOW_N); for (var ni = 0; ni < SNOW_N; ni++) { snowPos[ni * 3] = rand(-28, 28); snowPos[ni * 3 + 1] = rand(0, 24); snowPos[ni * 3 + 2] = rand(-28, 28); snowVel[ni] = rand(1.4, 3.4); } var snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3)); var flakeTex = (function () { var c = doc.createElement('canvas'); c.width = c.height = 32; var g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  var snowMat = new THREE.PointsMaterial({ size: 0.17, map: flakeTex, transparent: true, opacity: 0.9, depthWrite: false, sizeAttenuation: true, alphaTest: 0.02 }); var snow = new THREE.Points(snowGeo, snowMat); snow.frustumCulled = false; scene.add(snow);
  function updateSnow(dt) {
    var stopped = state.victory; snow.visible = !stopped; if (stopped) return; // Victory stops the snow
    var bliz = state.blizzard && !state.victory, fall = bliz ? 2.5 : 1, wind = bliz ? (Math.sin(state.t * 1.7) * 1.2 + 3.2) : 0.22, sway = bliz ? 1.1 : 0.35;
    snowMat.size = bliz ? 0.23 : 0.17; snowMat.opacity = bliz ? 0.96 : (state.isNight ? 0.62 : 0.9);
    snow.position.set(player.x, (player.y || 0) - 2.5, player.z); for (var i = 0; i < snowActive; i++) { var j = i * 3; snowPos[j + 1] -= snowVel[i] * fall * dt; snowPos[j] += (Math.sin(state.t * 0.7 + i) * sway + wind) * dt; snowPos[j + 2] += Math.cos(state.t * 0.6 + i * 1.7) * (bliz ? 0.9 : 0.2) * dt; if (snowPos[j + 1] < -2.2) { snowPos[j + 1] = rand(20, 26); snowPos[j] = rand(-28, 28); snowPos[j + 2] = rand(-28, 28); } if (snowPos[j] > 29) snowPos[j] -= 58; if (snowPos[j] < -29) snowPos[j] += 58; if (snowPos[j + 2] > 29) snowPos[j + 2] -= 58; if (snowPos[j + 2] < -29) snowPos[j + 2] += 58; } snowGeo.attributes.position.needsUpdate = true;
  }
  var ENV = { skyDay: new THREE.Color(0xaad4f5), skyDusk: new THREE.Color(0xee9c68), skyNight: new THREE.Color(0x0c1930), skyBlood: new THREE.Color(0x3a0c16), skyAurora: new THREE.Color(0x062e2c), skyAuroraGlow: new THREE.Color(0x22c8a8), skyBlizzard: new THREE.Color(0x9fb4cc), zoneBone: new THREE.Color(0x2a8f88), zoneSpire: new THREE.Color(0x6a52d8), skyVictory: new THREE.Color(0xffb862), skyVictoryGlow: new THREE.Color(0xfff0bc), sunDay: new THREE.Color(0xfff8eb), sunNight: new THREE.Color(0xa4bcff), sunBlood: new THREE.Color(0xff6a6a), sunAurora: new THREE.Color(0x8affd8), sunBlizzard: new THREE.Color(0xd0deee), sunVictory: new THREE.Color(0xffd680), hSkyDay: linColor(new THREE.Color(0xf0f7ff)), hSkyNight: linColor(new THREE.Color(0x324672)), hSkyBlood: linColor(new THREE.Color(0x6c2838)), hSkyAurora: linColor(new THREE.Color(0x42deb8)), hSkyBlizzard: linColor(new THREE.Color(0xb4c8de)), hGndDay: linColor(new THREE.Color(0x86a8d6)), hGndNight: linColor(new THREE.Color(0x1a243c)), hGndAurora: linColor(new THREE.Color(0x10544e)), hGndVictory: linColor(new THREE.Color(0x9a724a)), hGndBlizzard: linColor(new THREE.Color(0x3a4d66)) }; ['sunDay', 'sunNight', 'sunBlood', 'sunAurora', 'sunBlizzard', 'sunVictory'].forEach(function (k) { linColor(ENV[k]); });
  function updateSky() {
    var tod = state.tod, night = state.isNight, k = clamp(tod / DAY_LEN, 0, 1), bg = scene.background, dayF = night ? 0 : clamp(Math.min(k / 0.09, (1 - k) / 0.11), 0, 1);
    var bloodK = state.bloodMoon ? 1 : 0, auroraOn = state.aurora && !state.victory, blizOn = state.blizzard && !state.victory, exposure = BASE_EXPOSURE;
    if (state.victory) { // Victory: golden sunrise over the valley
      var vp = 0.5 + 0.5 * Math.sin(state.t * 0.22);
      bg.copy(ENV.skyDay).lerp(ENV.skyVictory, 0.78).lerp(ENV.skyVictoryGlow, 0.16 + vp * 0.1);
      scene.fog.color.copy(bg); scene.fog.near = 70; scene.fog.far = 390 * qFog();
      sun.color.copy(ENV.sunVictory); sun.intensity = 1.35; sun.position.set(player.x - 46, 36, player.z - 42);
      hemi.color.copy(ENV.hSkyDay).lerp(ENV.skyVictoryGlow, 0.5); hemi.groundColor.copy(ENV.hGndVictory); hemi.intensity = 0.66;
      rim.color.setHex(0xffd6a0); rim.intensity = 0.5; rimWarm.color.setHex(0xffb060); rimWarm.intensity = 0.34; exposure = BASE_EXPOSURE * 1.08;
    } else if (night) {
      if (auroraOn) { // Aurora Night: emerald-teal sky glow
        var ap = 0.5 + 0.5 * Math.sin(state.t * 0.9);
        bg.copy(ENV.skyAurora).lerp(ENV.skyAuroraGlow, 0.4 + ap * 0.28);
        scene.fog.color.copy(bg); scene.fog.near = 44; scene.fog.far = 215 * qFog();
        sun.color.copy(ENV.sunAurora); sun.intensity = 0.62; sun.position.set(player.x - 38, 50, player.z - 22);
        hemi.color.copy(ENV.hSkyAurora); hemi.groundColor.copy(ENV.hGndAurora); hemi.intensity = 0.56;
        rim.color.setHex(0x5affd6); rim.intensity = 0.62; rimWarm.color.setHex(0x4fd6c4); rimWarm.intensity = 0.18; exposure = BASE_EXPOSURE * 1.1;
      } else {
        bg.copy(ENV.skyNight).lerp(ENV.skyBlood, bloodK * 0.9); if (blizOn) bg.lerp(ENV.skyBlizzard, 0.42);
        scene.fog.color.copy(bg); scene.fog.near = blizOn ? 26 : 38; scene.fog.far = (blizOn ? 105 : (bloodK ? 170 : 200)) * qFog();
        sun.color.copy(ENV.sunNight).lerp(ENV.sunBlood, bloodK); if (blizOn) sun.color.lerp(ENV.sunBlizzard, 0.5);
        sun.intensity = blizOn ? 0.36 : (bloodK ? 0.62 : 0.42); sun.position.set(player.x - 38, 50, player.z - 22);
        hemi.color.copy(ENV.hSkyNight).lerp(ENV.hSkyBlood, bloodK); if (blizOn) hemi.color.lerp(ENV.hSkyBlizzard, 0.5);
        hemi.groundColor.copy(ENV.hGndNight); hemi.intensity = blizOn ? 0.42 : (bloodK ? 0.42 : 0.36);
        rim.color.setHex(0xbfd8ff); rim.intensity = 0.34; rimWarm.color.setHex(0xffbf88); rimWarm.intensity = 0.1; exposure = BASE_EXPOSURE * 1.1;
      }
    } else {
      bg.copy(ENV.skyNight).lerp(ENV.skyDay, dayF);
      var dusk = clamp(1 - Math.min(k, 1 - k) / 0.16, 0, 1); if (dusk > 0) bg.lerp(ENV.skyDusk, dusk * 0.55 * Math.max(dayF, 0.35));
      if (blizOn) bg.lerp(ENV.skyBlizzard, 0.62); // Blizzard: overcast grey-blue sky, closer fog
      scene.fog.color.copy(bg); scene.fog.near = blizOn ? 26 : 62; scene.fog.far = (blizOn ? 128 : 340) * qFog();
      sun.color.copy(ENV.sunDay); if (blizOn) sun.color.lerp(ENV.sunBlizzard, 0.55); sun.intensity = (0.45 + 1.0 * dayF) * (blizOn ? 0.6 : 1);
      var ang = k * Math.PI; sun.position.set(player.x + Math.cos(ang) * 42, Math.max(20, 16 + Math.sin(ang) * 48), player.z + 24);
      hemi.color.copy(ENV.hSkyNight).lerp(ENV.hSkyDay, dayF); if (blizOn) hemi.color.lerp(ENV.hSkyBlizzard, 0.55);
      hemi.groundColor.copy(ENV.hGndNight).lerp(ENV.hGndDay, dayF); if (blizOn) hemi.groundColor.lerp(ENV.hGndBlizzard, 0.5); hemi.intensity = 0.34 + 0.34 * dayF;
      rim.color.setHex(blizOn ? 0xcbd8e6 : 0xbfd8ff); rim.intensity = blizOn ? 0.26 : 0.42; rimWarm.color.setHex(0xffbf88); rimWarm.intensity = blizOn ? 0.06 : 0.2; exposure = BASE_EXPOSURE;
    }
    if (!state.victory) { var zb = zoneAt(player.x, player.z).id; if (zb === 4) { bg.lerp(ENV.zoneBone, 0.16); scene.fog.color.copy(bg); } else if (zb === 5) { bg.lerp(ENV.zoneSpire, 0.2); scene.fog.color.copy(bg); } } // outer zones: teal Bonefields haze & violet Aurora Glacier light
    renderer.toneMappingExposure = exposure;
    var py0 = player.y || 0;
    sun.target.position.set(player.x, py0, player.z); sun.target.updateMatrixWorld();
    rim.position.set(player.x - 14, py0 + 11, player.z + 18); rim.target.position.set(player.x, py0 + 1.2, player.z); rim.target.updateMatrixWorld();
    rimWarm.position.set(player.x + 13, py0 + 5, player.z - 12); rimWarm.target.position.set(player.x, py0 + 1, player.z); rimWarm.target.updateMatrixWorld();
    if (state.bloodClass !== state.bloodMoon) { state.bloodClass = state.bloodMoon; doc.body.classList.toggle('blood-moon-active', !!state.bloodMoon); }
  }
  function updateHUD() {
    setBar('bar-hp', state.hp); setText('val-hp', Math.ceil(state.hp) + ' / 100');
    setBar('bar-warmth', state.warmth / maxWarmth() * 100); setText('val-warmth', Math.ceil(state.warmth) + ' / ' + Math.round(maxWarmth()));
    setBar('bar-hunger', state.hunger); setText('val-hunger', Math.ceil(state.hunger) + ' / 100');
    var sw = $('stat-warmth'), sh = $('stat-hunger'); if (sw) sw.classList.toggle('low', state.warmth <= 25); if (sh) sh.classList.toggle('low', state.hunger <= 20);
    setText('campfire-status', trDyn(state.fireLit ? 'Lv ' + state.fireLevel + ' · ' + Math.round(state.fuel / FIRE_MAX[state.fireLevel] * 100) + '% fuel' : 'Out — relight it!'));
    setText('res-wood', state.wood); setText('res-stone', state.stone); setText('res-meat', state.meat); setText('res-cooked', state.cooked); setText('res-bait', state.bait); setText('res-goldfish', state.goldfish); setText('res-fur', state.fur); setText('res-bone', state.bone); setText('res-antler', state.antler); setText('res-fang', state.fang); setText('res-iron', state.iron); setText('res-crystal', state.crystal); setText('res-shards', state.shards + '/3');
    setText('lvlBadge', 'Lv ' + state.fireLevel);
    setText('charTitle', T(state.victory ? 'Winterbreaker' : state.siege ? 'Monarch Slayer' : state.furCoat ? 'Tundra Ranger' : 'Frostwilds Survivor'));
    setText('eat-count', state.cooked); var eatBtn = $('btn-touch-eat'); if (eatBtn) eatBtn.classList.toggle('empty', state.cooked < 1);
    updateZoneBadge();
    var zn = zoneAt(player.x, player.z), distCamp = Math.round(Math.sqrt(player.x * player.x + player.z * player.z));
    setText('miniRegion', T(zn.name)); setText('miniLevel-text', distCamp + ' m');
    setText('day-display', 'Day ' + state.day + (state.endless ? ' · Endless' : (state.mode === 'expedition' ? ' / ' + state.siegeDay : ''))); var tod = state.tod, w = state.weather;
    var phase = state.victory ? 'Golden Sunrise' : w === 'blood' ? 'Blood Moon' : w === 'aurora' ? 'Aurora Night' : w === 'blizzard' ? (state.isNight ? 'Blizzard Night' : 'Blizzard') : state.isNight ? 'Night' : tod < DAY_LEN * 0.32 ? 'Morning' : tod < DAY_LEN * 0.72 ? 'Afternoon' : 'Dusk'; setText('phase-display', T(phase));
    var tkey = state.victory ? 'wx_victory' : w === 'blood' ? 'wx_blood' : w === 'aurora' ? 'wx_aurora' : w === 'blizzard' ? 'wx_blizzard' : state.isNight ? 'wx_night' : tod < DAY_LEN * 0.72 ? 'wx_day' : 'wx_dusk';
    var ti = $('time-icon'); if (ti && ti.getAttribute('data-k') !== tkey) { ti.setAttribute('data-k', tkey); ti.setAttribute('src', 'assets/ui/' + tkey + '.svg'); }
    setText('camp-dist-text', distCamp + ' m');
    // quest tracker progress rows
    var comps = (state.thawed ? 1 : 0) + (state.branThawed ? 1 : 0) + (state.lyraThawed ? 1 : 0);
    setText('qt-day', (state.endless ? 'ENDLESS · ' : (state.mode === 'daily' ? 'DAILY · ' : '')) + 'DAY ' + state.day); setText('qt-shards', state.shards + ' / 3'); setText('qt-comps', comps + ' / 3');
    setText('qt-fire', trDyn(state.fireLit ? 'Lv ' + state.fireLevel + ' · ' + Math.round(state.fuel / FIRE_MAX[state.fireLevel] * 100) + '%' : 'OUT'));
    var oS = $('qt-obj-shards'), oC = $('qt-obj-comps'), oF = $('qt-obj-fire');
    if (oS) oS.classList.toggle('done', state.shards >= 3); if (oC) oC.classList.toggle('done', comps >= 3); if (oF) oF.classList.toggle('done', state.fireLevel >= 5 && state.fireLit);
    var title, obj; if (state.victory) { title = state.endless ? 'Endless Frostwilds' : 'Winter Is Broken'; obj = state.endless ? 'Endless mode — winter is broken. Build, explore and survive as long as you like.' : 'Victory! The Frost Monarch is defeated and the winter is broken.'; }
    else if (!state.fireLit) { title = 'Relight the Campfire'; obj = 'The campfire is out! Gather wood and relight it with SPACE.'; }
    else if (!state.thawed) { title = 'Thaw Mitts From the Ice'; obj = 'Thaw Mitts from the glowing ice crystal near camp with SPACE.'; }
    else if (state.fuel < FIRE_MAX[state.fireLevel] * 0.3) { title = 'Feed the Campfire'; obj = 'Campfire fuel is low — gather wood and stoke it with SPACE.'; }
    else if (state.meat > 0 && state.hunger < 60) { title = 'Cook a Warm Meal'; obj = 'Cook raw meat at the campfire (SPACE), then eat it (E).'; }
    else if (state.siege) { title = 'The Final Siege'; obj = 'FINAL SIEGE — defeat the Frost Monarch! Sun Shards: ' + state.shards + '/3.'; }
    else if (state.isNight) { title = w === 'blood' ? 'Survive the Blood Moon' : w === 'aurora' ? 'Aurora Night' : 'Survive the Night'; obj = w === 'blood' ? 'Survive the Blood Moon! Watchtowers, walls and brazier light help.' : w === 'aurora' ? 'Aurora Night: emerald-teal skies ease the cold (0.65x drain). Stay warm and survive.' : 'Night is here. Stay warm, defend camp and outlast the cold.'; }
    else if (state.day >= state.siegeDay) { title = 'Prepare for the Final Siege'; obj = 'Day ' + state.siegeDay + ' — the Final Siege arrives tonight! Build a Sun Beacon with 3 Sun Shards (B), then press SPACE at it to face the Frost Monarch.'; }
    else if (buildings.length < 1) { title = 'Build Your First Camp'; obj = 'Gather wood and stone, then build defenses (B or hotkeys 1-4). Hold SHIFT to sprint across the Frostwilds.'; }
    else if (!shrine.claimed) { title = 'Explore the Frostwilds'; obj = 'Gather 3 Sun Shards: #1 from the Blood Alpha (Blood Moon), #2 at the Sun Shrine (353 m NE), #3 forged at a Forge. Mine Iron in the Frozen Pines (148 m+) and thaw Bran & Lyra.'; }
    else if (state.shards >= 3 && countBuildings('sun_beacon') < 1) { title = 'Raise the Sun Beacon'; obj = 'You hold 3 Sun Shards! Build the Sun Beacon (B), then press SPACE at it to summon the Frost Monarch.'; }
    else if (hasForge() && !state.forgeShard) { title = 'Forge a Sun Shard'; obj = 'Your Forge is lit: craft tier-3 gear or forge Sun Shard #3 (B).'; }
    else if (w === 'blizzard') { title = 'Brave the Blizzard'; obj = 'Blizzard today: faster snow and 1.45x cold drain. Stay near fire and brave the storm.'; }
    else { title = 'Break the Endless Winter'; obj = 'Keep the fire alive, gather Frost Crystals in Frostpeak Ruins (304m+), and prepare for the Final Siege on Night ' + state.siegeDay + ' (Q changes camera).'; }
    setText('qt-title', trDyn(title)); setText('objective-text', trDyn(obj));
    // Boss bar: shows for the nearby Blood Alpha or the Frost Monarch during the Final Siege
    var boss = null, bb = $('bossBar');
    if (bb) {
      for (var bi = 0; bi < entities.length; bi++) { var be = entities[bi]; if (be.dead || !be.boss) continue; var bd = Math.hypot(be.x - player.x, be.z - player.z); if (be.kind === 'monarch' || (state.bloodMoon && bd < 70)) { boss = be; if (be.kind === 'monarch') break; } }
      if (boss && state.started && !state.over) {
        var bdef = KIND_INFO[boss.kind] || {};
        bb.classList.remove('hidden'); setText('bossName', T(bdef.label || (boss.kind === 'monarch' ? 'Frost Monarch' : 'Blood Alpha')));
        setText('bossPhase', trDyn(boss.kind === 'monarch' ? (boss.phase >= 3 ? 'Final Siege · Enraged' : boss.phase === 2 ? 'Final Siege · Glacial Wrath' : 'Final Siege') : 'Blood Moon')); setBar('bossFill', boss.hp / boss.maxHp * 100);
      } else bb.classList.add('hidden');
    }
    updateQuestUI(); refreshWeaponUI(); checkAchievements(); tutorialTick();
    var gchip = doc.querySelector('.rchip[data-res="goldfish"]'); if (gchip) gchip.classList.toggle('hidden', !(state.goldfish > 0));
    var fchip = doc.querySelector('.rchip[data-res="fur"]'); if (fchip) fchip.classList.toggle('hidden', !(state.fur > 0));
    var achip = doc.querySelector('.rchip[data-res="antler"]'); if (achip) achip.classList.toggle('hidden', !(state.antler > 0));
    var gchip2 = doc.querySelector('.rchip[data-res="fang"]'); if (gchip2) gchip2.classList.toggle('hidden', !(state.fang > 0));
  }

  /* ---------------------------------------------------------------- Input: floating joystick, action cluster, sheets & title flow */
  var keys = {}, sprintToggle = false, COARSE = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches), joy = { x: 0, y: 0, active: false, id: null, ox: 0, oy: 0, R: 52 };
  var joyZone = $('joyZone'), joyBase = $('joyBase'), joyKnob = $('joyKnob'), pauseModal = $('pause-modal'), helpModal = $('help-modal'), menuOverlay = $('menu-overlay'), albumModal = $('album-modal'), wardrobeModal = $('wardrobe-modal');
  function autoPortrait() { try { var coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); if (coarse && window.innerWidth <= 900 && window.innerHeight > window.innerWidth) doc.body.classList.add('allow-portrait'); } catch (e) { } }
  function sheetOpen() { return !!((buildModal && !buildModal.classList.contains('hidden')) || (pauseModal && !pauseModal.classList.contains('hidden')) || (helpModal && !helpModal.classList.contains('hidden')) || (albumModal && !albumModal.classList.contains('hidden')) || (wardrobeModal && !wardrobeModal.classList.contains('hidden')) || mapOpen()); }
  function syncSprintBtn() { var b = $('btn-touch-sprint'); if (b) { b.classList.toggle('active', !!sprintToggle); b.setAttribute('aria-pressed', sprintToggle ? 'true' : 'false'); } }
  function resetJoyBase() { if (!joyBase) return; joyBase.classList.remove('active'); joyBase.style.left = ''; joyBase.style.top = ''; if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)'; }
  function joyStart(ev) {
    if (joy.active || !state.started || state.over || state.paused || sheetOpen()) return;
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    if (ev.target && ev.target.closest && ev.target.closest('.act-btn, button, #quickCol, #questTracker')) return;
    var w = window.innerWidth, h = window.innerHeight, half = (joyBase ? (joyBase.offsetWidth || 122) : 122) / 2;
    var cx = clamp(ev.clientX, half + 6, Math.max(half + 6, w - half - 6)), cy = clamp(ev.clientY, half + 6, Math.max(half + 6, h - half - 6));
    joy.active = true; joy.id = ev.pointerId; joy.ox = cx; joy.oy = cy; joy.R = Math.max(30, half * 0.72); joy.x = 0; joy.y = 0;
    if (joyBase) { joyBase.style.left = cx + 'px'; joyBase.style.top = cy + 'px'; joyBase.classList.add('active'); }
    if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
    try { joyZone.setPointerCapture(ev.pointerId); } catch (e) { }
    ev.preventDefault();
  }
  function joyMove(ev) {
    if (!joy.active || ev.pointerId !== joy.id) return;
    var dx = ev.clientX - joy.ox, dy = ev.clientY - joy.oy, len = Math.hypot(dx, dy), nx = len > 0.001 ? dx / len : 0, ny = len > 0.001 ? dy / len : 0, cl = Math.min(len, joy.R), mag = len < 4 ? 0 : cl / joy.R;
    joy.x = nx * mag; joy.y = ny * mag;
    if (joyKnob) joyKnob.style.transform = 'translate(' + (nx * cl).toFixed(1) + 'px, ' + (ny * cl).toFixed(1) + 'px)';
    ev.preventDefault();
  }
  function joyEnd(ev) {
    if (ev && joy.active && ev.pointerId !== joy.id) return;
    joy.active = false; joy.id = null; joy.x = 0; joy.y = 0; resetJoyBase();
  }
  if (joyZone) joyZone.addEventListener('pointerdown', joyStart, { passive: false });
  window.addEventListener('pointermove', joyMove, { passive: false });
  window.addEventListener('pointerup', joyEnd);
  window.addEventListener('pointercancel', joyEnd);
  window.addEventListener('lostpointercapture', joyEnd);
  var ctrlRoot = $('controls'); if (ctrlRoot) ctrlRoot.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });

  function bindClick(id, fn) { var b = $(id); if (b) b.addEventListener('click', function (ev) { ev.preventDefault(); audioResume(); fn(ev); if (b.blur) b.blur(); }); }
  function openHelp() { if (helpModal) { helpModal.classList.remove('hidden'); keys = {}; joyEnd(); } }
  function closeHelp() { if (helpModal) helpModal.classList.add('hidden'); }

  /* ---------------------------------------------------------------- Options: difficulty picker, Records & Bestiary album, Second Wind revive */

  /* ---------------------------------------------------------------- Localisation: English (source) + Tiếng Việt (dictionary + runtime rules) */
  var LANG_KEY = 'dvw_3d_lang_v1', lang = 'en';
  var VI = {"A cozy survival game · 920 m Frostwilds":"Trò chơi sinh tồn ấm áp · Frostwilds 920 m","Keep the campfire alive, thaw Mitts, hunt deer, boar and fox across the huge 920 m snowbound Frostwilds, build your camp and outlast the cold — and the Blood Moon.":"Giữ lửa trại luôn cháy, đánh thức Mitts, săn hươu, lợn rừng và cáo khắp vùng Frostwilds tuyết phủ 920 m, xây dựng trại và trụ vững trước cái lạnh — cùng Trăng Máu.","Cozy":"Thư giãn","Gentler cold & softer foes":"Lạnh nhẹ hơn, quái yếu hơn","Standard":"Tiêu chuẩn","The intended Frostwilds":"Trải nghiệm Frostwilds gốc","Frostbound":"Khắc nghiệt","Bitter cold, tougher predators":"Lạnh buốt, thú săn mồi khó nhằn","Full Winter":"Mùa đông đầy đủ","30-day campaign":"Chiến dịch 30 ngày","Expedition":"Viễn chinh","Final Siege on Night 10":"Công thành đêm 10","Daily Sprint":"Chạy nước rút","Today's twist · race the clock":"Thử thách mỗi ngày","Local Co-op":"Co-op 2 người","Second survivor on this keyboard · arrow keys move, auto-fight":"Người sống sót thứ 2 chung bàn phím · mũi tên để đi, tự đánh","Continue Journey":"Tiếp tục hành trình","Begin Journey":"Bắt đầu hành trình","New Journey":"Hành trình mới","Play Again":"Chơi lại","Continue Endless":"Tiếp tục vô tận","Copy Result":"Sao chép kết quả","Explore 920 m of Frostwilds · Thaw Mitts, Bran & Lyra · Build a camp that survives the night · Outlast the Blood Moon and break the endless winter. Pick a difficulty and a journey — Full Winter, Expedition (10 days) or Daily Sprint — or flip on Local Co-op for a second survivor. First time? A short guide walks you through the first steps · Trophies, leaderboard & bestiary in Records · Capes & banners in the Wardrobe.":"Khám phá 920 m Frostwilds · Đánh thức Mitts, Bran & Lyra · Xây trại trụ qua đêm · Vượt Trăng Máu, phá mùa đông vô tận. Chọn độ khó & hành trình, hoặc bật Co-op 2 người. Lần đầu? Theo hướng dẫn ngắn · Kỷ lục & bảng xếp hạng ở nút vương miện · Áo choàng & cờ trại ở Tủ đồ.","Sound (M)":"Âm thanh (M)","How to Play":"Hướng dẫn chơi","Records & Bestiary":"Kỷ lục & Sổ sinh vật","Wardrobe":"Tủ đồ","Warmth":"Ấm áp","Hunger":"Đói bụng","Campfire":"Lửa trại","Survival Quest":"Nhiệm vụ sinh tồn","Sun Shards":"Mảnh Thái Dương","Companions thawed":"Bạn đồng hành","MOVE":"DI CHUYỂN","Build":"Xây","View":"Góc nhìn","Sound":"Âm thanh","Pause":"Tạm dừng","Strike":"Đánh","Use":"Dùng","Wood":"Gỗ","Stone":"Đá","Raw meat":"Thịt sống","Cooked meat":"Thịt chín","Iron":"Sắt","Frost crystal":"Pha lê băng","Bait":"Mồi","Goldfish":"Cá vàng","Fur":"Lông thú","Crystal":"Pha lê","Camp Clearing":"Bãi Trại","Frozen Pines":"Rừng Thông Băng","Frostpeak Ruins":"Phế Tích Núi Băng","Morning":"Buổi sáng","Afternoon":"Buổi chiều","Dusk":"Chạng vạng","Night":"Ban đêm","Blood Moon":"Trăng Máu","Aurora Night":"Đêm Cực Quang","Blizzard":"Bão tuyết","Blizzard Night":"Đêm bão tuyết","Golden Sunrise":"Bình minh vàng","Frostwilds Survivor":"Người Sống Sót Frostwilds","Tundra Ranger":"Kiểm Lâm Tundra","Monarch Slayer":"Sát Thủ Quân Vương","Winterbreaker":"Phá Băng Mùa Đông","Build & Upgrade":"Xây dựng & Nâng cấp","Camp workshop · place in front of Dude":"Xưởng trại · đặt ngay trước mặt Dude","Structures":"Công trình","Placed in front of Dude":"Đặt ngay trước mặt Dude","Gear & Upgrades":"Trang bị & Nâng cấp","Crafted on the spot":"Chế tạo ngay tại chỗ","Owned":"Đã có","Forged":"Đã rèn","Built · max 1":"Đã xây · tối đa 1","Requires Forge":"Cần Lò rèn","Locked":"Chưa mở","Unlocked":"Đã mở","Pick a blueprint to build it right in front of Dude, or craft gear on the spot. Quick keys: 1 Fence · 2 Watchtower · 3 Brazier · 4 Cabin · 5–9 gear & forge shard. B or ESC closes this workshop.":"Chọn bản vẽ để xây ngay trước mặt Dude, hoặc chế tạo trang bị tại chỗ. Phím nhanh: 1 Hàng rào · 2 Tháp canh · 3 Chậu than · 4 Nhà gỗ · 5–9 trang bị & mảnh rèn. B hoặc ESC để đóng xưởng.","Fence":"Hàng rào","Watchtower":"Tháp canh","Brazier":"Chậu than","Cabin":"Nhà gỗ","Stone Wall":"Tường đá","Flame Tower":"Tháp lửa","Forge":"Lò rèn","Sun Beacon":"Hải đăng Mặt Trời","Iron Axe":"Rìu sắt","Fur Coat":"Áo lông","Frost Axe":"Rìu băng","Frost Armor":"Giáp băng","Flamethrower":"Súng phun lửa","Forge Sun Shard":"Mảnh Thái Dương rèn","Goldfish Charm":"Bùa Cá Vàng","Wolf Fur Cloak":"Áo choàng lông sói","Bear Fur Mantle":"Áo khoác lông gấu","Sturdy snow-capped barricade (90 HP). Slows nearby predators to 58% speed, blocks them and soaks their attacks.":"Rào gỗ phủ tuyết chắc chắn (90 HP). Làm chậm thú săn gần đó còn 58% tốc độ, chặn đường và hứng đòn thay bạn.","Automatically fires glowing arrows (14 + 2×day dmg, 13.5 m) at nearby hostiles.":"Tự động bắn tên phát sáng (sát thương 14 + 2×ngày, tầm 13.5 m) vào kẻ địch gần đó.","Warm firelight (5.5 m warmth aura). Burns for 100 s per 42 fuel — stoke it with wood.":"Ánh lửa ấm (hào quang sưởi 5.5 m). Cháy 100 giây mỗi 42 nhiên liệu — thêm củi bằng gỗ.","Cozy log cabin: restores warmth and health nearby.":"Nhà gỗ ấm cúng: hồi ấm và máu cho bạn ở gần.","Reinforced barricade (270 HP). Blocks & slows predators and reflects 8 thorns damage whenever you are struck beside it.":"Rào chắn gia cố (270 HP). Chặn & làm chậm thú săn, phản 8 sát thương gai mỗi khi bạn bị đánh bên cạnh.","Fires glowing fireballs (42 dmg, 17m range). Radiates warmth within 6.5m.":"Bắn cầu lửa phát sáng (42 sát thương, tầm 17 m). Toả hơi ấm trong bán kính 6.5 m.","Max 1. Radiates warmth within 5.5m. Unlocks tier-3 gear and forging Sun Shard #3.":"Tối đa 1. Toả hơi ấm trong bán kính 5.5 m. Mở khoá trang bị bậc 3 và rèn Mảnh Thái Dương #3.","Max 1. Needs 3 Sun Shards. Press SPACE at it to trigger the Final Siege on demand.":"Tối đa 1. Cần 3 Mảnh Thái Dương. Nhấn SPACE tại đây để chủ động gọi Công thành Cuối.","Faster chopping, mining and much harder hits.":"Chặt, đào nhanh hơn và đánh đau hơn nhiều.","+25 max warmth and 38% slower chill.":"+25 giới hạn ấm và chậm lạnh 38%.","Tier-3 axe: 34 combat damage and much faster node mining. Requires a Forge.":"Rìu bậc 3: 34 sát thương và đào mỏ nhanh hơn nhiều. Cần Lò rèn.","Tier-3 armor: 65% cold reduction and 40% damage reduction. Requires a Forge.":"Giáp bậc 3: giảm 65% lạnh và giảm 40% sát thương nhận vào. Cần Lò rèn.","Sprays a blazing AoE fire cone at enemies and warms Dude in combat. Requires a Forge.":"Phun nón lửa diện rộng vào kẻ địch và sưởi ấm Dude khi chiến đấu. Cần Lò rèn.","One-time craft at a Forge: awards Sun Shard #3. Requires a Forge.":"Rèn một lần tại Lò rèn: nhận Mảnh Thái Dương #3. Cần Lò rèn.","Lucky talisman: +20 max warmth, +10% move speed and a 50% chance to recover bait when fishing. One per survivor.":"Bùa may mắn: +20 giới hạn ấm, +10% tốc độ di chuyển và 50% cơ hội giữ lại mồi khi câu. Mỗi người chỉ một cái.","Grey wolf-pelt cloak: 50% slower chill and 8% faster movement. Strongest cold gear applies.":"Áo choàng lông sói xám: chậm lạnh 50% và nhanh hơn 8%. Trang bị chống lạnh mạnh nhất sẽ có hiệu lực.","Heavy bear-pelt mantle: 58% slower chill and 15% less damage from every hit. Strongest cold gear applies.":"Áo khoác lông gấu nặng: chậm lạnh 58% và giảm 15% mọi sát thương nhận vào. Trang bị chống lạnh mạnh nhất sẽ có hiệu lực.","wood":"gỗ","stone":"đá","iron":"sắt","crystal":"pha lê","goldfish":"cá vàng","fur":"lông thú","Take a breath by the fire":"Nghỉ một chút bên lửa","Paused":"Tạm dừng","The Frostwilds waits for you.":"Frostwilds vẫn đang chờ bạn.","Resume Journey":"Tiếp tục hành trình","Back to the campfire (ESC)":"Quay lại lửa trại (ESC)","Controls, camping & survival tips":"Điều khiển, cắm trại & mẹo sinh tồn","Trophies, best runs and creature log":"Thành tựu, kỷ lục và sổ loài","Spend goldfish on capes & camp banners":"Dùng cá vàng đổi áo choàng & cờ trại","Restart Journey":"Chơi lại từ đầu","Begin a fresh run from Day 1":"Bắt đầu hành trình mới từ Ngày 1","Graphics":"Đồ hoạ","High":"Cao","Medium":"Trung bình","Low":"Thấp","Co-op":"Co-op","Off":"Tắt","2P On":"Bật 2P","Language":"Ngôn ngữ","Rotate your device":"Xoay lại thiết bị","Winter Survival 3D plays best in landscape so the joystick, action buttons and minimap have room to breathe.":"Winter Survival 3D chơi mượt nhất ở màn hình ngang để joystick, nút hành động và bản đồ có đủ chỗ.","Play in portrait anyway":"Vẫn chơi ở màn hình dọc","Move around":"Di chuyển","Move with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or drag the left joystick — cover 5 metres.":"Di chuyển bằng <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> hoặc kéo joystick bên trái — đi 5 mét.","Gather 4 wood":"Kiếm 4 gỗ","Walk up to a pine tree: Dude chops and gathers automatically. One tree gives 5 wood.":"Đi tới gần cây thông: Dude sẽ tự chặt và nhặt. Mỗi cây cho 5 gỗ.","Keep the fire alive":"Giữ lửa luôn cháy","Return to the campfire and press <kbd>SPACE</kbd> (or tap the glowing button) to stoke it with wood.":"Quay lại lửa trại và nhấn <kbd>SPACE</kbd> (hoặc chạm nút phát sáng) để thêm củi.","Thaw Mitts":"Đánh thức Mitts","Walk to the glowing ice crystal by the fire and press <kbd>SPACE</kbd> to thaw Mitts — he will gather wood for you.":"Đi tới tảng băng phát sáng cạnh lửa và nhấn <kbd>SPACE</kbd> để đánh thức Mitts — cậu ấy sẽ gùi gỗ cho bạn.","Skip guide":"Bỏ qua hướng dẫn","First Flame":"Ngọn Lửa Đầu Tiên","Thaw Mitts from the glowing ice near camp.":"Đánh thức Mitts khỏi tảng băng phát sáng gần trại.","Not Alone":"Không Đơn Độc","Thaw all three friends: Mitts, Bran and Lyra.":"Đánh thức cả ba người bạn: Mitts, Bran và Lyra.","Homesteader":"Người Dựng Trại","Have 6 buildings standing at once.":"Có 6 công trình cùng lúc.","Master Builder":"Bậc Thầy Xây Dựng","Have 10 buildings standing at once.":"Có 10 công trình cùng lúc.","Firekeeper":"Người Giữ Lửa","Upgrade the campfire to Lv 5 (Sunfire).":"Nâng cấp lửa trại lên Cấp 5 (Lửa Mặt Trời).","First Blood":"Máu Đầu Tiên","Defeat the Blood Alpha on a Blood Moon night.":"Hạ Blood Alpha trong đêm Trăng Máu.","Golem Breaker":"Kẻ Phá Golem","Defeat a Frost Golem in Frostpeak Ruins.":"Hạ một Golem Băng ở Phế Tích Núi Băng.","Shard Collector":"Nhà Sưu Tầm Mảnh","Hold all 3 Sun Shards at once.":"Giữ đủ 3 Mảnh Thái Dương cùng lúc.","Forged in Frost":"Rèn Trong Băng Giá","Craft the Forge Sun Shard at your Forge.":"Rèn Mảnh Thái Dương tại Lò rèn của bạn.","Golden Angler":"Câu Cá Vàng","Catch 3 goldfish across your journeys.":"Câu được 3 cá vàng qua các hành trình.","Fair Trade":"Đổi Chác Sòng Phẳng","Trade with the Wandering Trader.":"Đổi hàng với Thương nhân lang thang.","Frostbound Arsenal":"Kho Vũ Khí Băng Giá","Own the Frost Axe, Frost Armor and Flamethrower.":"Sở hữu Rìu băng, Giáp băng và Súng phun lửa.","Winter Is Broken":"Mùa Đông Đã Bị Phá Vỡ","Defeat the Frost Monarch.":"Hạ Quân Vương Băng.","Early Thaw":"Tan Băng Sớm","Defeat the Frost Monarch on or before Day 10.":"Hạ Quân Vương Băng vào hoặc trước Ngày 10.","Fireside Story":"Chuyện Bên Lửa","Break the endless winter on Cozy difficulty.":"Phá vỡ mùa đông vô tận ở độ khó Thư giãn.","Frostbound Legend":"Huyền Thoại Khắc Nghiệt","Break the endless winter on Frostbound difficulty.":"Phá vỡ mùa đông vô tận ở độ khó Khắc nghiệt.","Evergreen":"Cây Thường Xanh","Reach Day 40 in Endless mode.":"Đạt Ngày 40 ở chế độ Vô tận.","Expedition Leader":"Thủ Lĩnh Viễn Chinh","Break the endless winter in a 10-day Expedition.":"Phá vỡ mùa đông vô tận trong Viễn chinh 10 ngày.","Daily Dare":"Thử Thách Mỗi Ngày","Win a Daily Sprint.":"Thắng một ván Chạy nước rút mỗi ngày.","Camp Fashionista":"Tín Đồ Thời Trang","Equip a wardrobe cape & banner bought with goldfish.":"Mặc áo choàng & cờ trại mua bằng cá vàng trong Tủ đồ.","Pelt Hunter":"Thợ Săn Lông Thú","Collect 12 fur across your journeys.":"Thu thập 12 lông thú qua các hành trình.","Fur Couture":"Thời Trang Lông Thú","Craft both the Wolf Fur Cloak and the Bear Fur Mantle.":"Chế tạo cả Áo choàng lông sói và Áo khoác lông gấu.","Better Together":"Có Bạn Càng Vui","Start a journey in local 2P co-op.":"Bắt đầu hành trình ở chế độ Co-op 2 người cùng máy.","Snow Rabbit":"Thỏ Tuyết","Frisky snowshoe hare. Yields 1 raw meat and often bait.":"Thỏ tuyết nhanh nhẹn. Cho 1 thịt sống và thường có mồi.","Red Fox":"Cáo Đỏ","Skittish scavenger. Drops bait and sometimes a goldfish.":"Kẻ kiếm ăn nhút nhát. Rơi mồi và đôi khi có cá vàng.","Deer":"Hươu","Gentle grazer of the clearings. A fine source of 3 raw meat.":"Loài ăn cỏ hiền lành ở bãi trống. Nguồn 3 thịt sống tuyệt vời.","Wild Boar":"Lợn Rừng","Territorial tusker. Charges anyone who steps too close — 3 meat.":"Kẻ giữ lãnh thổ. Lao vào ai dám bước tới gần — 3 thịt.","Frost Wolf":"Sói Băng","Night hunter that packs up as the days grow colder.":"Thợ săn đêm, tụ bầy đông hơn khi ngày càng lạnh.","Snow Bear":"Gấu Tuyết","Heavy bruiser — slow, but its paws hit like an avalanche.":"Gã to xác — chậm nhưng cú đấm mạnh như tuyết lở.","Frost Golem":"Golem Băng","Ice-clad brute patrolling Frostpeak Ruins from Day 13. Telegraphed slam.":"Gã khổng lồ bọc băng canh Phế Tích Núi Băng từ Ngày 13. Đòn đập có báo trước.","Blood Alpha":"Blood Alpha","Frenzied pack leader of the Blood Moon. Drops Sun Shard #1.":"Đầu đàn điên cuồng của Trăng Máu. Rơi Mảnh Thái Dương #1.","Frost Monarch":"Quân Vương Băng","The ice king behind the endless winter. Three phases — mind the frost nova.":"Vua băng đứng sau mùa đông vô tận. Ba giai đoạn — cẩn thận vòng băng giá.","Camp Records":"Kỷ lục trại","lifetime · saved on this device":"trọn đời · lưu trên thiết bị này","Journeys won":"Hành trình thắng","Earliest victory":"Chiến thắng sớm nhất","Fastest victory":"Chiến thắng nhanh nhất","Best endless day":"Ngày vô tận tốt nhất","Journeys started":"Hành trình đã bắt đầu","Times frozen":"Số lần gục ngã","Goldfish caught":"Cá vàng đã câu","Trader deals":"Lần đổi chác","Expedition wins":"Thắng Viễn chinh","Today's Daily best":"Kỷ lục hôm nay","Trophies":"Thành tựu","Bestiary":"Sổ sinh vật","Undiscovered — not yet defeated in the Frostwilds.":"Chưa khám phá — chưa từng hạ gục ở Frostwilds.","Unknown":"Chưa rõ","Leaderboard":"Bảng xếp hạng","local bests":"kỷ lục máy này","online":"trực tuyến","loading…":"đang tải…","Refresh":"Làm mới","Name":"Tên","Rename":"Đổi tên","No runs yet — win a journey or break the winter to post a score!":"Chưa có lượt nào — hãy thắng một hành trình hoặc phá vỡ mùa đông để ghi điểm!","Online leaderboard is not configured — showing your local bests. Run server/server.js to host the shared leaderboard.":"Chưa cấu hình bảng xếp hạng trực tuyến — đang hiện kỷ lục máy này. Chạy server/server.js để mở bảng xếp hạng chung.","Online leaderboard: top survivors by days outlasted. Local bests are kept on this device.":"Bảng xếp hạng trực tuyến: người trụ lâu nhất theo số ngày. Kỷ lục máy này vẫn được lưu trên thiết bị.","Equipped":"Đang mặc","Owned · tap to equip":"Đã có · chạm để mặc","Earn goldfish by ice-fishing at the pond, from foxes, or by defeating bosses. Your cape, camp banner and equipped style are saved on this device and shown in every journey.":"Kiếm cá vàng bằng cách câu cá ở hồ băng, săn cáo hoặc hạ boss. Áo choàng, cờ trại và phong cách đã chọn được lưu trên thiết bị này và hiện trong mọi hành trình.","Classic Crimson":"Đỏ Cổ Điển","The original red cape and crimson camp banner.":"Áo choàng đỏ và cờ trại đỏ truyền thống.","Pine Scout":"Hướng Đạo Thông Xanh","Forest-green cape with cream trim and a pine banner.":"Áo choàng xanh lá với viền kem và cờ trại thông xanh.","Royal Frost":"Hoàng Gia Băng Giá","Ice-blue cape, silver trim and a frosty banner.":"Áo choàng xanh băng, viền bạc và cờ trại băng giá.","Ember Gold":"Vàng Than Hồng","Sunset-gold cape woven from campfire embers.":"Áo choàng vàng hoàng hôn dệt từ than lửa trại.","Aurora Wanderer":"Lãng Khách Cực Quang","Aurora-teal cape with violet trim for sky-watchers.":"Áo choàng xanh cực quang, viền tím cho người ngắm trời.","Royal violet cape and a crowned banner for winter-breakers.":"Áo choàng tím hoàng gia và cờ trại vương miện cho kẻ phá mùa đông.","Relight the Campfire":"Thắp lại lửa trại","Thaw Mitts From the Ice":"Đánh thức Mitts khỏi băng","Feed the Campfire":"Thêm củi cho lửa trại","Cook a Warm Meal":"Nấu bữa ăn ấm","The Final Siege":"Công thành Cuối","Survive the Blood Moon":"Sống sót qua Trăng Máu","Survive the Night":"Sống sót qua màn đêm","Prepare for the Final Siege":"Chuẩn bị cho Công thành Cuối","Build Your First Camp":"Dựng trại đầu tiên","Explore the Frostwilds":"Khám phá Frostwilds","Raise the Sun Beacon":"Dựng Hải đăng Mặt Trời","Forge a Sun Shard":"Rèn Mảnh Thái Dương","Brave the Blizzard":"Vượt qua bão tuyết","Break the Endless Winter":"Phá vỡ mùa đông vô tận","Endless Frostwilds":"Frostwilds Vô Tận","Night Falls":"Màn Đêm Buông Xuống","Dawn Breaks":"Bình Minh Ló Rạng","The Frost Monarch Awakens":"Quân Vương Băng Thức Giấc","The Blood Alpha Hunts":"Blood Alpha Đi Săn","Emerald Skies":"Bầu Trời Lục Bảo","Glacial Wrath":"Cơn Thịnh Nộ Băng Giá","Endless Winter Enraged":"Mùa Đông Vô Tận Nổi Giận","Second Wind":"Hơi Thở Thứ Hai","The Spark Returns":"Tia Lửa Trở Lại","2P Co-op":"Co-op 2 người","Second Survivor":"Người Sống Sót Thứ Hai","Second Survivor Joined":"Người Sống Sót Thứ Hai Đã Tham Gia","Short Winter":"Mùa Đông Ngắn","Winter Survival":"Winter Survival","Wolves prowl the Frostwilds after dark.":"Sói rình rập Frostwilds sau khi trời tối.","A fresh day in the Frostwilds — restock and rebuild.":"Ngày mới ở Frostwilds — tiếp tế và xây dựng lại.","Stay in the firelight — the pack is frenzied.":"Hãy ở gần ánh lửa — bầy sói đang điên cuồng.","The cold eases tonight (0.65× chill) — stay warm.":"Đêm nay trời bớt lạnh (0.65×) — giữ ấm nhé.","Defend the camp and break the endless winter!":"Bảo vệ trại và phá vỡ mùa đông vô tận!","Faster strikes and a freezing nova — step out of the blue ring!":"Đòn nhanh hơn và vòng băng giá — hãy bước ra khỏi vòng xanh!","Frost novas come fast — strike between them and keep moving!":"Vòng băng giá dồn dập — đánh xen kẽ và liên tục di chuyển!","The frost recoils — one more chance to break the winter.":"Băng giá lùi bước — thêm một cơ hội phá vỡ mùa đông.","Arrow keys move player 2 · shared fire, pantry and gear.":"Phím mũi tên điều khiển người 2 · dùng chung lửa, kho và trang bị.","The Final Siege arrives on Night 10 — prepare fast!":"Công thành Cuối đến vào Đêm 10 — chuẩn bị gấp!","Explore the 920 m Frostwilds and keep the campfire alive.":"Khám phá Frostwilds 920 m và giữ lửa trại luôn cháy.","Victory!":"Chiến thắng!","The Cold Won":"Cái Lạnh Đã Thắng","The Long Night":"Đêm Dài","The Frost Monarch is defeated":"Quân Vương Băng đã bị hạ","Dude froze in the snow":"Dude đã chết cóng trong tuyết","The endless winter breaks and a golden sunrise floods the valley. Dude, Mitts, Bran and Lyra have outlasted Day 30!":"Mùa đông vô tận tan vỡ, bình minh vàng tràn khắp thung lũng. Dude, Mitts, Bran và Lyra đã trụ vững qua Ngày 30!"};
  var VI_RULES_SRC = [["^Thaw (Mitts|Bran|Lyra) from the ice$","Đánh thức $1 khỏi băng"],["^Thaw (Mitts|Bran|Lyra) \\(light the campfire first\\)$","Đánh thức $1 (nhóm lửa trước đã)"],["^Stoke campfire \\(1 wood\\)$","Thêm củi cho lửa trại (1 gỗ)"],["^Relight campfire \\(1 wood\\)$","Thắp lại lửa trại (1 gỗ)"],["^Campfire is out — need 1 wood to relight$","Lửa trại đã tắt — cần 1 gỗ để thắp lại"],["^Cook raw meat \\((\\d+) in pack\\)$","Nấu thịt sống ($1 trong túi)"],["^Upgrade campfire to Lv (\\d+) \\((.+)\\)$","Nâng cấp lửa trại lên Cấp $1 ($2)"],["^Campfire Lv (\\d+) \\((.+)\\) — fuel (\\d+)\\/(\\d+)$","Lửa trại Cấp $1 ($2) — nhiên liệu $3/$4"],["^Relight brazier \\(1 wood\\)$","Thắp lại chậu than (1 gỗ)"],["^Brazier is cold — need 1 wood$","Chậu than đã nguội — cần 1 gỗ"],["^Stoke brazier \\(\\+30 fuel, 1 wood\\)$","Thêm than (+30 nhiên liệu, 1 gỗ)"],["^Brazier burning · (\\d+)% fuel$","Chậu than đang cháy · $1% nhiên liệu"],["^Ice fish at the hole \\(uses 1 bait\\)$","Câu cá ở hố băng (tốn 1 mồi)"],["^Fishing hole — no bait \\(hunt snow rabbits\\)$","Hố câu — hết mồi (săn thỏ tuyết nhé)"],["^Claim Sun Shard #2 at the Ancient Sun Shrine$","Nhận Mảnh Thái Dương #2 tại Đền Thái Dương Cổ"],["^Ancient Sun Shrine — Sun Shard claimed \\((\\d+)\\/3\\)$","Đền Thái Dương Cổ — đã nhận Mảnh Thái Dương ($1/3)"],["^Upgrade (.+) -> (.+) \\((.+)\\)$","Nâng cấp $1 → $2 ($3)"],["^Sun Beacon — the winter is broken$","Hải đăng Mặt Trời — mùa đông đã bị phá vỡ"],["^Sun Beacon — the Final Siege is underway!$","Hải đăng Mặt Trời — trận Công thành Cuối đang diễn ra!"],["^Activate Sun Beacon — summon the Frost Monarch \\(Final Siege\\)$","Kích hoạt Hải đăng Mặt Trời — triệu hồi Quân Vương Băng (Công thành Cuối)"],["^Open Golden Supply Drop!$","Mở Hòm Tiếp tế Vàng!"],["^Trade (2 cooked meat|3 raw meat) -> \\+3 Iron, \\+2 Crystal$","Đổi $1 → +3 Sắt, +2 Pha lê"],["^Wandering Trader — bring 2 cooked or 3 raw meat to trade$","Thương nhân lang thang — mang 2 thịt chín hoặc 3 thịt sống để đổi"],["^Need (.+)$","Cần $1"],["^(.+) requires a built Forge\\.$","$1 cần có Lò rèn."],["^(.+) is already owned\\.$","$1 đã sở hữu rồi."],["^(.+) is already equipped\\.$","$1 đang được mặc rồi."],["^(.+) unlocked!$","Đã mở khoá $1!"],["^(.+) built!$","Đã xây $1!"],["^(.+) unlocked & equipped!$","Đã mở khoá & mặc $1!"],["^Equipped: (.+)$","Đang mặc: $1"],["^Only one (.+) can be built\\.$","Chỉ xây được một $1."],["^Camp is full!$","Trại đã đầy công trình!"],["^No room nearby — move to open snow\\.$","Không đủ chỗ — hãy ra bãi tuyết trống."],["^(.+) was destroyed!$","$1 đã bị phá huỷ!"],["^Campfire relit!$","Đã thắp lại lửa trại!"],["^Campfire stoked \\(\\+25 fuel\\)$","Đã thêm củi (+25 nhiên liệu)"],["^Cooked 1 meat\\. Press E to eat\\.$","Đã nấu 1 thịt. Nhấn E để ăn."],["^The campfire has gone out! Press SPACE near it to relight it\\.$","Lửa trại đã tắt! Đến gần và nhấn SPACE để thắp lại."],["^Mitts is thawed! They will chop trees and haul wood back to camp\\.$","Mitts đã được đánh thức! Cậu ấy sẽ chặt cây và gùi gỗ về trại."],["^Bran the miner is thawed! He will mine Iron Veins and Frost Crystals for you\\.$","Bran thợ mỏ đã được đánh thức! Anh ấy sẽ đào mạch Sắt và Pha lê Băng cho bạn."],["^Lyra the ranger is thawed! She will follow you and loose arrows at hostiles\\.$","Lyra kiểm lâm đã được đánh thức! Cô ấy sẽ theo bạn và bắn cung vào kẻ địch."],["^Mitts delivered (\\d+) wood to camp!$","Mitts đã giao $1 gỗ về trại!"],["^Boulder shattered: \\+1 bonus stone$","Đá tảng vỡ vụn: +1 đá thưởng"],["^Festive Yule tree felled: \\+(\\d+) wood!$","Đốn cây Giáng sinh: +$1 gỗ!"],["^\\+(\\d+) wood$","+$1 gỗ"],["^\\+(\\d+) stone$","+$1 đá"],["^(.+) down: \\+(\\d+) raw meat(.*)$","$1 gục ngã: +$2 thịt sống$3"],[" \\+1 bait"," +1 mồi"],[" \\+1 goldfish"," +1 cá vàng"],[" \\+(\\d+) fur"," +$1 lông thú"],["^Caught a trout! \\+1 raw meat$","Câu được cá hồi suối! +1 thịt sống"],["^Caught a salmon! \\+2 raw meat$","Câu được cá hồi! +2 thịt sống"],["^A golden fish! \\+1 goldfish$","Cá vàng! +1 cá vàng"],["^Caught a trout and some bait! \\+1 meat, \\+1 bait$","Câu được cá suối và ít mồi! +1 thịt, +1 mồi"],["^An old boot\\.\\.\\. at least there is bait inside\\. \\+1 bait$","Chiếc ủng cũ... may vẫn còn mồi bên trong. +1 mồi"],[" · Goldfish Charm recovers bait"," · Bùa Cá Vàng giữ lại mồi"],["^The Wandering Trader arrived near camp! Trade meat for Iron & Crystal\\.$","Thương nhân lang thang đã đến gần trại! Đổi thịt lấy Sắt & Pha lê."],["^Traded with the Wandering Trader: \\+3 Iron, \\+2 Crystal!$","Đã đổi với Thương nhân: +3 Sắt, +2 Pha lê!"],["^A Golden Supply Drop landed in the Frostwilds! Check the radar minimap\\.$","Hòm Tiếp tế Vàng vừa rơi xuống Frostwilds! Xem bản đồ radar."],["^Supply Drop opened: \\+8 Wood, \\+6 Stone, \\+3 Iron, \\+2 Crystal, \\+2 Cooked Meat!$","Đã mở Hòm Tiếp tế: +8 Gỗ, +6 Đá, +3 Sắt, +2 Pha lê, +2 Thịt chín!"],["^Night falls\\.\\.\\. wolves are prowling\\.$","Màn đêm buông xuống... sói đang rình rập."],["^Dawn breaks on Day (\\d+)\\.$","Bình minh ló rạng — Ngày $1."],["^Dusk is falling — head for a lit fire before night!$","Trời sắp tối — hãy về bên đống lửa trước khi màn đêm buông xuống!"],["^The boar is enraged!$","Lợn rừng nổi giận!"],["^A wild boar charges!$","Lợn rừng hoang lao tới!"],["^Ate cooked meat \\(\\+34 hunger\\)$","Đã ăn thịt chín (+34 no)"],["^No cooked meat — hunt, fish, then cook\\.$","Không có thịt chín — hãy săn, câu rồi nấu."],["^Cook raw meat at the campfire first \\(SPACE\\)\\.$","Hãy nấu thịt sống ở lửa trại trước (SPACE)."],["^No bait! Hunt snow rabbits for bait\\.$","Hết mồi! Săn thỏ tuyết để kiếm mồi."],["^Keep the campfire alive\\. Survive the winter!$","Giữ lửa trại luôn cháy. Sống sót qua mùa đông!"],["^New record — earliest victory: Day (\\d+)!$","Kỷ lục mới — chiến thắng sớm nhất: Ngày $1!"],["^Result copied — challenge your friends!$","Đã sao chép kết quả — thách bạn bè đi!"],["^Second Wind! The fire in your chest flares back to life\\.$","Hơi Thở Thứ Hai! Ngọn lửa trong lồng ngực bùng cháy trở lại."],["^Dude has fallen to the winter\\.\\.\\.$","Dude đã gục ngã trước mùa đông..."],["^Welcome back! Day (\\d+) restored\\.$","Chào mừng trở lại! Đã khôi phục Ngày $1."],["^Golden sunrise restored — Day (\\d+)\\.$","Bình minh vàng trở lại — Ngày $1."],["^Difficulty: (.+) — applies to your next journey$","Độ khó: $1 — áp dụng cho hành trình kế tiếp"],["^Journey: Full Winter · 30 days$","Hành trình: Mùa đông đầy đủ · 30 ngày"],["^Journey: Expedition · Final Siege on Night 10$","Hành trình: Viễn chinh · Công thành cuối vào Đêm 10"],["^Journey: Daily Sprint · Standard rules · (.+)$","Hành trình: Chạy nước rút mỗi ngày · Luật Tiêu chuẩn · $1"],["^Local co-op on — player 2 joins with the arrow keys when the journey begins\\.$","Đã bật Co-op 2 người — người 2 sẽ tham gia bằng phím mũi tên khi bắt đầu."],["^Local co-op off — solo journey\\.$","Đã tắt Co-op 2 người — hành trình một mình."],["^Second Survivor joined! P2 moves with the arrow keys and auto-fights\\.$","Người Sống Sót Thứ Hai đã tham gia! P2 di chuyển bằng phím mũi tên và tự chiến đấu."],["^Player 2 left the camp\\.$","Người chơi 2 đã rời trại."],["^Guide skipped — the How to Play book in Pause has every tip\\.$","Đã bỏ qua hướng dẫn — sách Hướng dẫn chơi trong Pause có đủ mọi mẹo."],["^Guide complete — the Frostwilds are yours to explore!$","Hoàn thành hướng dẫn — Frostwilds giờ là của bạn!"],["^Need (\\d+) goldfish — catch them at the fishing hole or from foxes\\.$","Cần $1 cá vàng — câu ở hố băng hoặc săn cáo."],["^STEP (\\d+) OF (\\d+)$","BƯỚC $1 / $2"],["^Trophy unlocked: (.+)$","Mở khoá thành tựu: $1"],["^Night (\\d+)$","Đêm $1"],["^Day (\\d+)$","Ngày $1"],["^Blood Moon · Night (\\d+)$","Trăng Máu · Đêm $1"],["^Final Siege$","Công thành Cuối"],["^Expedition · 10 Days$","Viễn chinh · 10 ngày"],["^Daily Sprint · (\\d{4}-\\d{2}-\\d{2})$","Chạy nước rút · $1"],["^Weather Shift \\+(\\d+)$","Dịch thời tiết +$1"],["^Blood Moon falls on Night (\\d+) — Standard rules, race the clock!$","Trăng Máu rơi vào Đêm $1 — luật Tiêu chuẩn, đua thời gian!"],["^OWL$","OWL"],["^Lv (\\d+) · (\\d+)% fuel$","Cấp $1 · $2% nhiên liệu"],["^Out — relight it!$","Tắt — thắp lại ngay!"],["^Lv (\\d+) · (\\d+)%$","Cấp $1 · $2%"],["^OUT$","TẮT"],["^Lv (\\d+)$","Cấp $1"],["^Campfire Lv (\\d+)$","Lửa trại Cấp $1"],["^Best today: Day (\\d+) · (.+)$","Hôm nay tốt nhất: Ngày $1 · $2"],["^Standard rules · race the clock$","Luật Tiêu chuẩn · đua thời gian"],["^Zone (\\d+) — (.+) \\(cold (.+)\\)$","Vùng $1 — $2 (lạnh $3)"],["^Camp Clearing · 1x$","Bãi Trại · 1x"],["^Frozen Pines · 1.55x$","Rừng Thông Băng · 1.55x"],["^Frostpeak Ruins · 2.2x$","Phế Tích Núi Băng · 2.2x"],["^The campfire is out! Gather wood and relight it with SPACE\\.$","Lửa trại đã tắt! Hãy kiếm gỗ và thắp lại bằng SPACE."],["^Thaw Mitts from the glowing ice crystal near camp with SPACE\\.$","Đánh thức Mitts khỏi tảng băng phát sáng gần trại bằng SPACE."],["^Campfire fuel is low — gather wood and stoke it with SPACE\\.$","Nhiên liệu lửa trại sắp hết — kiếm gỗ và thêm củi bằng SPACE."],["^Cook raw meat at the campfire \\(SPACE\\), then eat it \\(E\\)\\.$","Nấu thịt sống ở lửa trại (SPACE), rồi ăn (E)."],["^FINAL SIEGE — defeat the Frost Monarch! Sun Shards: (\\d+)\\/3\\.$","CÔNG THÀNH CUỐI — hạ Quân Vương Băng! Mảnh Thái Dương: $1/3."],["^Day (\\d+) — the Final Siege arrives tonight! Build a Sun Beacon with 3 Sun Shards \\(B\\), then press SPACE at it to face the Frost Monarch\\.$","Ngày $1 — Công thành Cuối đến tối nay! Xây Hải đăng Mặt Trời bằng 3 Mảnh Thái Dương (B), rồi nhấn SPACE để đối đầu Quân Vương Băng."],["^Gather wood and stone, then build defenses \\(B or hotkeys 1-4\\)\\. Hold SHIFT to sprint across the Frostwilds\\.$","Kiếm gỗ và đá, rồi xây công trình phòng thủ (B hoặc phím 1-4). Giữ SHIFT để chạy nhanh khắp Frostwilds."],["^Gather 3 Sun Shards: #1 from the Blood Alpha \\(Blood Moon\\), #2 at the Sun Shrine \\(353 m NE\\), #3 forged at a Forge\\. Mine Iron in the Frozen Pines \\(148 m\\+\\) and thaw Bran & Lyra\\.$","Thu thập 3 Mảnh Thái Dương: #1 từ Blood Alpha (Trăng Máu), #2 tại Đền Thái Dương (353 m ĐB), #3 rèn ở Lò rèn. Đào Sắt ở Rừng Thông Băng (148 m+) và đánh thức Bran & Lyra."],["^You hold 3 Sun Shards! Build the Sun Beacon \\(B\\), then press SPACE at it to summon the Frost Monarch\\.$","Bạn đã có 3 Mảnh Thái Dương! Xây Hải đăng Mặt Trời (B), rồi nhấn SPACE để triệu hồi Quân Vương Băng."],["^Your Forge is lit: craft tier-3 gear or forge Sun Shard #3 \\(B\\)\\.$","Lò rèn đã cháy: chế tạo trang bị bậc 3 hoặc rèn Mảnh Thái Dương #3 (B)."],["^Blizzard today: faster snow and 1\\.45x cold drain\\. Stay near fire and brave the storm\\.$","Hôm nay có bão tuyết: tuyết rơi nhanh hơn và lạnh tăng 1.45×. Ở gần lửa và vượt qua bão."],["^Keep the fire alive, gather Frost Crystals in Frostpeak Ruins \\(304m\\+\\), and prepare for the Final Siege on Night (\\d+) \\(Q changes camera\\)\\.$","Giữ lửa cháy, đào Pha lê Băng ở Phế Tích Núi Băng (304 m+), và chuẩn bị cho Công thành Cuối vào Đêm $1 (Q đổi góc nhìn)."],["^Victory! The Frost Monarch is defeated and the winter is broken\\.$","Chiến thắng! Quân Vương Băng đã bị hạ và mùa đông tan biến."],["^Endless mode — winter is broken\\. Build, explore and survive as long as you like\\.$","Chế độ vô tận — mùa đông đã tan. Cứ xây, khám phá và sống sót bao lâu tùy thích."],["^Night is here\\. Stay warm, defend camp and outlast the cold\\.$","Đêm xuống. Giữ ấm, bảo vệ trại và trụ vững trước cái lạnh."],["^Survive the Blood Moon! Watchtowers, walls and brazier light help\\.$","Sống sót qua Trăng Máu! Tháp canh, tường đá và chậu than sẽ giúp ích."],["^Aurora Night: emerald-teal skies ease the cold \\(0\\.65x drain\\)\\. Stay warm and survive\\.$","Đêm Cực Quang: bầu trời xanh lục làm dịu cái lạnh (lạnh 0.65×). Giữ ấm và sống sót."],["^Lv (\\d+) · (\\d+)%$","Cấp $1 · $2%"],["^Final Siege · Glacial Wrath$","Công thành Cuối · Thịnh Nộ Băng Giá"],["^Final Siege · Enraged$","Công thành Cuối · Nổi Giận"],["^Day (\\d+)\\/(\\d+) · Expedition · (.+) · Fire Lv (\\d+)$","Ngày $1/$2 · Viễn chinh · $3 · Lửa Cấp $4"],["^Day (\\d+) · Daily Sprint · (.+) · Fire Lv (\\d+)$","Ngày $1 · Chạy nước rút · $2 · Lửa Cấp $3"],["^Day (\\d+) · (.+) · Fire Lv (\\d+)$","Ngày $1 · $2 · Lửa Cấp $3"],["^The endless winter breaks and a golden sunrise floods the valley\\. Dude, Mitts, Bran and Lyra have outlasted Day (\\d+)!$","Mùa đông vô tận tan vỡ, bình minh vàng tràn khắp thung lũng. Dude, Mitts, Bran và Lyra đã trụ vững qua Ngày $1!"],["^The campfire could not hold back the Frostwilds\\. Gather wood faster, thaw Mitts early and keep a warm fire between expeditions — winter is patient, but so are you\\.$","Đống lửa không thể cản nổi Frostwilds. Hãy kiếm gỗ nhanh hơn, đánh thức Mitts sớm và giữ lửa ấm giữa các chuyến đi — mùa đông kiên nhẫn, nhưng bạn cũng vậy."],["^Victory!$","Chiến thắng!"],["^The Cold Won$","Cái Lạnh Đã Thắng"],["^The Long Night$","Đêm Dài"],["^Golden Sunrise$","Bình minh vàng"],["^Dude froze in the snow$","Dude đã chết cóng trong tuyết"],["^The Frost Monarch is defeated$","Quân Vương Băng đã bị hạ"]];
  (function () {
    var X = {
      "A cozy survival game · 1,520 m Frostwilds": "Trò chơi sinh tồn ấm áp · Frostwilds 1.520 m",
      "Keep the campfire alive, thaw Mitts, hunt deer, boar and fox across the huge 1,520 m snowbound Frostwilds, forge bone weapons, build your camp and outlast the cold — and the Blood Moon.": "Giữ lửa trại luôn cháy, đánh thức Mitts, săn hươu, lợn rừng và cáo khắp vùng Frostwilds tuyết phủ 1.520 m, rèn vũ khí xương, xây dựng trại và trụ vững trước cái lạnh — cùng Trăng Máu.",
      "Explore the 1,520 m Frostwilds and keep the campfire alive.": "Khám phá Frostwilds 1.520 m và giữ lửa trại luôn cháy.",
      "WASD move · SHIFT sprint · SPACE interact · E eat · B build · Q camera · M map · N mute · ESC pause": "WASD di chuyển · SHIFT chạy nhanh · SPACE tương tác · E ăn · B xây · Q góc nhìn · M bản đồ · N tắt tiếng · ESC tạm dừng",
      "Sound (N)": "Âm thanh (N)", "Sound muted": "Đã tắt tiếng", "Sound on": "Đã bật tiếng",
      "Bonefields": "Cánh Đồng Xương", "Aurora Glacier": "Sông Băng Cực Quang",
      "Bone": "Xương", "Antler": "Gạc hươu", "Fang": "Nanh thú", "bone": "xương", "antler": "gạc hươu", "fang": "nanh thú",
      "Wood Axe": "Rìu gỗ", "Equipped weapon": "Vũ khí đang dùng", "Map": "Bản đồ", "World map & landmarks (M)": "Bản đồ thế giới & địa danh (M)", "Mute or unmute audio (N)": "Bật/tắt âm thanh (N)",
      "Equip": "Trang bị", "Equipped": "Đang trang bị", "Equipped · tap for Axe": "Đang dùng · chạm để dùng Rìu",
      "Journal": "Nhật ký", "Quest": "Nhiệm vụ", "Reward": "Thưởng", "Final battle": "Trận cuối",
      "World Map": "Bản đồ Thế giới", "Explored": "Đã khám phá", "Landmarks": "Địa danh", "From camp": "Cách trại", "Discovered landmarks": "Địa danh đã phát hiện", "Camp": "Trại",
      "undiscovered landmarks": "địa danh chưa khám phá", "Explore to reveal": "Khám phá để lộ diện", "Landmark discovered": "Phát hiện địa danh",
      "World explored": "Thế giới đã khám phá", "Landmarks found": "Địa danh đã tìm", "Bones gathered": "Xương đã thu",
      "Hot spring": "Suối nước nóng", "Expedition camp": "Trại thám hiểm", "Festival grove": "Rừng lễ hội",
      "Ancient Sun Shrine": "Đền Thái Dương Cổ", "Yuletide Grove": "Rừng Giáng Sinh", "Lantern Grove": "Rừng Đèn Lồng", "Midwinter Grove": "Rừng Giữa Đông",
      "Steam Hollow": "Hốc Hơi Nước", "Ember Spring": "Suối Than Hồng", "Bonefields Oasis": "Ốc Đảo Cánh Đồng Xương", "Mammoth Baths": "Suối Voi Ma Mút", "Aurora Hot Spring": "Suối Nước Nóng Cực Quang",
      "Abandoned Expedition": "Đoàn Thám Hiểm Bỏ Hoang", "Sunken Camp": "Trại Chìm", "Frozen Outpost": "Tiền Đồn Băng Giá", "Trapper's Rest": "Trạm Nghỉ Thợ Bẫy", "Glacier Camp": "Trại Sông Băng",
      "Bone Graveyard": "Nghĩa Địa Xương", "Aurora Spire": "Tháp Cực Quang", "Direwolf Den": "Hang Sói Đầu Đàn",
      "Bone Totem": "Tổ Vật Xương", "Spirit ward (180 HP): hostile predators within 15 m are slowed 30% and take +15% damage.": "Bùa hộ mệnh (180 HP): thú săn mồi trong 15 m bị làm chậm 30% và chịu thêm +15% sát thương.",
      "Bone Club": "Gậy Xương", "Bonecraft weapon: 18 dmg with fast swings — a sturdy first step up from the trusty axe.": "Vũ khí xương: 18 sát thương, đánh nhanh — bước khởi đầu vững chắc sau chiếc rìu gỗ.",
      "Bone Spear": "Giáo Xương", "Bonecraft weapon: 30 dmg and long reach — also strikes a second foe beside your target for 50%.": "Vũ khí xương: 30 sát thương, tầm xa — đánh thêm kẻ địch thứ hai cạnh mục tiêu 50% sát thương.",
      "Bone Bow": "Cung Xương", "Bonecraft weapon: automatically looses bone arrows at foes within 13 m (22 dmg) — and hunts game from range.": "Vũ khí xương: tự bắn tên xương vào kẻ địch trong 13 m (22 sát thương) — săn thú từ xa.",
      "Antler War Scythe": "Lưỡi Hái Gạc Hươu", "Bonecraft weapon: 34 dmg sweeping cleave that carves up to 3 nearby foes (70% damage to each).": "Vũ khí xương: 34 sát thương, quét diện rộng tới 3 kẻ địch gần đó (mỗi kẻ 70% sát thương).",
      "Wolf-Fang Blade": "Kiếm Nanh Sói", "Bonecraft weapon: 30 dmg with lightning 0.30 s strikes and 14% lifesteal to keep you standing.": "Vũ khí xương: 30 sát thương, chém cực nhanh 0.30 giây và hút 14% máu để trụ vững.",
      "Bear Bone Maul": "Búa Xương Gấu", "Bonecraft weapon: 52 dmg crushing blow with 50% splash, a 1 s stun and heavy knockback. Requires a Forge.": "Vũ khí xương: 52 sát thương, nổ lan 50%, choáng 1 giây và đẩy lùi mạnh. Cần Lò rèn.",
      "Bonecraft Weapons": "Vũ khí Xương thú", "Carved from the hunt · tap an owned weapon to equip": "Chế từ chiến lợi phẩm · chạm vũ khí đã có để trang bị",
      "Dire Wolf": "Sói Đầu Đàn", "Elite black wolf of the outer rings. Leads the night packs; yields 2 fur, 3 bone and 1 fang.": "Sói đen tinh nhuệ ở vòng ngoài. Dẫn đầu bầy sói đêm; cho 2 lông, 3 xương và 1 nanh.",
      "Ironhide Boar": "Lợn Rừng Da Sắt", "Armoured boar of the Bonefields. Charges trespassers; drops 4 bone, 2 iron and a chance of fang.": "Lợn rừng bọc giáp ở Cánh Đồng Xương. Húc kẻ xâm nhập; rơi 4 xương, 2 sắt và có thể rơi nanh.",
      "Frost Stag": "Hươu Băng", "Rare pale stag of the outer rings. The finest source of antlers — yields 2 with 5 raw meat.": "Hươu trắng quý hiếm ở vòng ngoài. Nguồn gạc tốt nhất — cho 2 gạc và 5 thịt sống.",
      "Cave Bear": "Gấu Hang", "Towering bear of the Bonefields and Glacier. Slow, brutal slams — yields 6 bone, 2 fang and 4 fur.": "Gấu khổng lồ ở Cánh Đồng Xương và Sông Băng. Chậm nhưng đập rất đau — cho 6 xương, 2 nanh và 4 lông.",
      "Ember Fox": "Cáo Than Hồng", "Rare ember-coated fox. Quick and skittish; drops fur, bone, a fang and often a goldfish.": "Cáo lửa quý hiếm, nhanh và nhút nhát; rơi lông, xương, nanh và thường có cá vàng.",
      "Bone Carver": "Thợ Chạm Xương", "Craft your first bonecraft weapon.": "Chế tạo vũ khí xương đầu tiên.",
      "Bonewright": "Bậc Thầy Xương", "Own all six bonecraft weapons in one journey.": "Sở hữu cả sáu vũ khí xương trong một hành trình.",
      "Spirit Warden": "Người Giữ Linh Hồn", "Raise a Bone Totem at your camp.": "Dựng một Tổ Vật Xương tại trại.",
      "Apex Hunter": "Thợ Săn Đỉnh Cao", "Defeat a Dire Wolf, Ironhide Boar, Frost Stag, Cave Bear and Ember Fox.": "Hạ Sói Đầu Đàn, Lợn Rừng Da Sắt, Hươu Băng, Gấu Hang và Cáo Than Hồng.",
      "Pathfinder": "Người Mở Đường", "Discover 10 landmarks across the Frostwilds.": "Phát hiện 10 địa danh khắp Frostwilds.",
      "Cartographer": "Nhà Bản Đồ", "Explore 50% of the Frostwilds.": "Khám phá 50% Frostwilds.",
      "Thermal Therapy": "Tắm Khoáng Nóng", "Soak in a geothermal hot spring.": "Ngâm mình trong suối nước nóng địa nhiệt.",
      "First Hunt": "Chuyến Săn Đầu Tiên", "Hunt 3 wild animals.": "Săn 3 thú hoang.",
      "Bonecraft": "Nghề Xương", "Craft a Bone Club at the workshop (B).": "Chế Gậy Xương trong xưởng (B).",
      "Spirit Ward": "Bùa Hộ Mệnh", "Build a Bone Totem to keep predators at bay.": "Xây Tổ Vật Xương để xua thú săn.",
      "Trailblazer": "Người Mở Lối", "Discover 3 landmarks in the Frostwilds.": "Phát hiện 3 địa danh ở Frostwilds.",
      "Hunter's Kit": "Đồ Nghề Thợ Săn", "Craft a Bone Spear or a Bone Bow.": "Chế Giáo Xương hoặc Cung Xương.",
      "A Real Camp": "Trại Đàng Hoàng", "Have 4 buildings standing at once.": "Có 4 công trình cùng lúc.",
      "Rest & Recover": "Nghỉ Ngơi Hồi Sức", "Soak in a geothermal hot spring.": "Ngâm suối nước nóng địa nhiệt.",
      "Thaw the Trio": "Đánh Thức Bộ Ba", "Thaw Mitts, Bran and Lyra from the ice.": "Đánh thức Mitts, Bran và Lyra khỏi băng.",
      "Deep Freeze": "Đóng Băng Sâu", "Defeat 2 Frost Golems in the outer ruins.": "Hạ 2 Golem Băng ở phế tích vòng ngoài.",
      "Apex Predator": "Kẻ Săn Đầu Bảng", "Defeat a Dire Wolf, an Ironhide Boar and a Cave Bear.": "Hạ Sói Đầu Đàn, Lợn Rừng Da Sắt và Gấu Hang.",
      "Bone Artisan": "Nghệ Nhân Xương", "Craft the Antler War Scythe or the Wolf-Fang Blade.": "Chế Lưỡi Hái Gạc Hươu hoặc Kiếm Nanh Sói.",
      "Star Metal": "Kim Loại Sao", "Forge Sun Shard #3 at a Forge.": "Rèn Mảnh Thái Dương #3 tại Lò rèn.",
      "Into the Bonefields": "Tiến Vào Cánh Đồng Xương", "Discover the Bone Graveyard beyond 470 m.": "Phát hiện Nghĩa Địa Xương ngoài 470 m.",
      "Call of the Aurora": "Tiếng Gọi Cực Quang", "Find and attune the Aurora Spire beyond 620 m.": "Tìm và kết nối Tháp Cực Quang ngoài 620 m.",
      "Crown of Bone": "Vương Miện Xương", "Craft the Bear Bone Maul.": "Chế Búa Xương Gấu.",
      "Sun Beacon": "Hải Đăng Mặt Trời", "Raise the Sun Beacon with 3 Sun Shards.": "Dựng Hải Đăng Mặt Trời bằng 3 Mảnh Thái Dương.",
      "Break the Endless Winter": "Phá Vỡ Mùa Đông Vô Tận", "Defeat the Frost Monarch in the Final Siege.": "Hạ Quân Vương Băng trong Công Thành Cuối.",
      "A new place on the World Map": "Một nơi chốn mới trên Bản đồ Thế giới",
      "Mammoth bone pile": "Đống xương voi ma mút", "Direwolf trophy pile": "Chiến lợi phẩm sói đầu đàn",
      "No save yet — begin a new journey!": "Chưa có bản lưu — hãy bắt đầu hành trình mới!"
    };
    for (var k in X) VI[k] = X[k];
    var R = [
      ["^Open expedition cache$", "Mở hòm tiếp tế của đoàn thám hiểm"],
      ["^Gather mammoth bones$", "Thu thập xương voi ma mút"],
      ["^Gather fossilized antlers$", "Thu thập gạc hóa thạch"],
      ["^Gather the direwolf trophy pile$", "Thu thập chiến lợi phẩm sói đầu đàn"],
      ["^Attune the Aurora Spire$", "Kết nối Tháp Cực Quang"],
      ["^Aurora Spire — attuned · the aurora sings$", "Tháp Cực Quang — đã kết nối · cực quang ngân vang"],
      ["^Guardians of (.+) awaken!$", "Vệ binh của $1 thức tỉnh!"],
      ["^Discovered: (.+)$", "Đã phát hiện: $1"],
      ["^Reward: \\+(.+)$", "Thưởng: +$1"],
      ["^Expedition cache opened: \\+(.+)$", "Đã mở hòm tiếp tế: +$1"],
      ["^Mammoth bone pile: \\+(.+)$", "Đống xương voi ma mút: +$1"],
      ["^Direwolf trophy pile: \\+(.+)$", "Chiến lợi phẩm sói đầu đàn: +$1"],
      ["^Aurora Spire attuned! \\+15 max warmth, all landmarks charted\\.$", "Đã kết nối Tháp Cực Quang! +15 ấm tối đa, mọi địa danh đã hiện trên bản đồ."],
      ["^The Aurora Spire already hums with your blessing\\.$", "Tháp Cực Quang đã được ban phước rồi."],
      ["^The Ironhide Boar is enraged!$", "Lợn Rừng Da Sắt nổi giận!"],
      ["^An Ironhide Boar charges!$", "Lợn Rừng Da Sắt lao tới!"],
      ["^Geothermal warmth seeps in — the hot spring restores your warmth\\.$", "Hơi ấm địa nhiệt lan toả — suối nước nóng hồi lại độ ấm."],
      ["^Journal · (.+) complete! \\+(.+)$", "Nhật ký · $1 hoàn thành! +$2"],
      ["^Journal · (.+) complete!$", "Nhật ký · $1 hoàn thành!"],
      ["^(.+) crafted & equipped!$", "Đã chế tạo & trang bị $1!"],
      ["^Switched to the trusty axe$", "Đã chuyển lại Rìu gỗ"],
      ["^Bonefields · ([\\d.]+x)$", "Cánh Đồng Xương · $1"],
      ["^Aurora Glacier · ([\\d.]+x)$", "Sông Băng Cực Quang · $1"],
      [" \\+(\\d+) bone", " +$1 xương"],
      [" \\+(\\d+) antler", " +$1 gạc"],
      [" \\+(\\d+) fang", " +$1 nanh"],
      [" \\+2 iron", " +2 sắt"],
      ["^Zone (\\d+) — (.+) \\(cold ([\\d.]+x)\\)$", "Vùng $1 — $2 (lạnh $3)"]
    ];
    for (var i = 0; i < R.length; i++) VI_RULES_SRC.push(R[i]);
  })();
  (function () { var X = { 'Close world map': 'Đóng bản đồ thế giới', 'World Map': 'Bản đồ Thế giới', 'Sun Shrine': 'Đền Thái Dương' }; for (var k in X) VI[k] = X[k];
    VI_RULES_SRC.push(['^Entering (.+) — cold ([\\d.]+x)$', 'Đang vào $1 — lạnh $2'], ['^Back to (.+) — cold ([\\d.]+x)$', 'Quay lại $1 — lạnh $2'], ['^Day 13 — Frost Golems now roam Frostpeak Ruins and join the night waves!$', 'Ngày 13 — Golem Băng xuất hiện ở Phế Tích Núi Băng và tham gia các đợt tấn công ban đêm!']); })();
  var _viRe = null;
  function buildViRe() { if (!_viRe) { _viRe = []; for (var i = 0; i < VI_RULES_SRC.length; i++) _viRe.push([new RegExp(VI_RULES_SRC[i][0]), VI_RULES_SRC[i][1]]); } return _viRe; }
  function T(en) { return (lang === 'vi' && VI[en]) ? VI[en] : en; }
  function trDyn(en) {
    if (lang !== 'vi' || !en) return en; var v = VI[en]; if (v) return v;
    var re = buildViRe(); for (var i = 0; i < re.length; i++) { if (re[i][0].test(en)) return en.replace(re[i][0], re[i][1]); }
    return en;
  }
  function trFinal(en) { return lang === 'vi' ? trDyn(en) : en; }
  var _i18nNodes = null, _i18nAttrs = null;
  var I18N_SKIP_IDS = { 'campfire-status': 1, 'val-hp': 1, 'val-warmth': 1, 'val-hunger': 1, 'day-display': 1, 'phase-display': 1, 'zone-text': 1, 'zone-badge': 1, 'camp-dist-text': 1, 'miniRegion': 1, 'miniLevel-text': 1, 'qt-day': 1, 'qt-title': 1, 'objective-text': 1, 'qt-shards': 1, 'qt-comps': 1, 'qt-fire': 1, 'lvlBadge': 1, 'charTitle': 1, 'eat-count': 1, 'res-wood': 1, 'res-stone': 1, 'res-meat': 1, 'res-cooked': 1, 'res-iron': 1, 'res-crystal': 1, 'res-shards': 1, 'res-bait': 1, 'res-goldfish': 1, 'res-fur': 1, 'bossName': 1, 'bossPhase': 1, 'promptKey': 1, 'promptText': 1, 'act-label': 1, 'tut-step': 1, 'tut-title': 1, 'tut-text': 1, 'tut-dots': 1, 'build-res-wood': 1, 'build-res-stone': 1, 'build-res-iron': 1, 'build-res-crystal': 1, 'build-res-shards': 1, 'build-res-goldfish': 1, 'build-res-fur': 1, 'album-sub': 1, 'wardrobe-sub': 1, 'daily-info': 1, 'btn-start-label': 1, 'gameover-stats': 1, 'menu-title': 1, 'menu-title-sub': 1, 'menu-subtitle': 1, 'coop-toggle': 1, 'time-icon': 1, 'zone-icon': 1, 'tut-skip': 0 };
  function i18nRoots() { return doc.querySelectorAll('#menu-overlay, #hud, #tutorial, #pause-modal, #build-modal, #wardrobe-modal, #rotateOverlay, #map-modal'); }
  function collectI18n() {
    if (_i18nNodes) return; _i18nNodes = []; _i18nAttrs = [];
    var roots = i18nRoots();
    for (var r = 0; r < roots.length; r++) {
      var w = doc.createTreeWalker(roots[r], NodeFilter.SHOW_TEXT, null, false), node;
      while ((node = w.nextNode())) {
        var pe = node.parentElement; if (!pe) continue;
        if (I18N_SKIP_IDS[pe.id]) continue;
        if (pe.closest('#toast-container, #banner, #tut-text, #tut-dots, #album-body, #wardrobe-body, #build-grid, script, style, kbd, .menu-kicker, .title-foot, .map-note')) continue;
        var raw = node.nodeValue, trim = raw.trim(); if (!trim || !VI[trim]) continue;
        _i18nNodes.push({ node: node, en: raw, vi: (raw.indexOf(trim) > 0 ? ' ' : '') + VI[trim] + (raw.endsWith(' ') ? ' ' : '') });
      }
      var els = roots[r].querySelectorAll('[title], [aria-label], [placeholder]');
      for (var e = 0; e < els.length; e++) {
        var el = els[e]; if (I18N_SKIP_IDS[el.id]) continue; if (el.closest('#album-body, #toast-container, #tut-text, #tut-dots, #build-grid, .toast, .map-note')) continue;
        (function (el2) { ['title', 'aria-label', 'placeholder'].forEach(function (a) { var v = el2.getAttribute(a); if (v && VI[v]) _i18nAttrs.push({ el: el2, attr: a, en: v, vi: VI[v] }); }); })(el);
      }
    }
  }
  var TITLE_FOOT_EN = 'Explore 1,520 m of Frostwilds across five wild zones · Thaw Mitts, Bran &amp; Lyra · Hunt beasts for bone, antler &amp; fang and forge six <b>bonecraft weapons</b> · Chart landmarks on the <b>World Map</b> · Outlast the Blood Moon and break the endless winter. Pick a difficulty and a journey — <b>Full Winter</b>, <b>Expedition</b> (10 days) or <b>Daily Sprint</b>. <b>First time?</b> A short guide and the <b>Journal</b> lead the way · Trophies, leaderboard &amp; bestiary in <b>Records</b> · Capes &amp; banners in the <b>Wardrobe</b>.';
  var TITLE_FOOT_VI = 'Khám phá 1.520 m Frostwilds qua năm vùng hoang dã · Đánh thức Mitts, Bran &amp; Lyra · Săn thú lấy xương, gạc &amp; nanh và rèn sáu <b>vũ khí xương</b> · Đánh dấu địa danh trên <b>Bản đồ Thế giới</b> · Vượt Trăng Máu và phá vỡ mùa đông vô tận. Chọn độ khó &amp; hành trình — <b>Mùa đông đầy đủ</b>, <b>Viễn chinh</b> (10 ngày) hay <b>Chạy nước rút</b>. <b>Lần đầu?</b> Hướng dẫn ngắn và <b>Nhật ký</b> sẽ dẫn đường · Thành tựu, bảng xếp hạng &amp; sổ sinh vật ở <b>Kỷ lục</b> · Áo choàng &amp; cờ trại ở <b>Tủ đồ</b>.';
  function applyStaticI18n() {
    collectI18n(); var vi = lang === 'vi';
    var tf = doc.querySelector('.title-foot'); if (tf) tf.innerHTML = vi ? TITLE_FOOT_VI : TITLE_FOOT_EN;
    for (var i = 0; i < _i18nNodes.length; i++) { var it = _i18nNodes[i]; it.node.nodeValue = vi ? it.vi : it.en; }
    for (var j = 0; j < _i18nAttrs.length; j++) { var a = _i18nAttrs[j]; a.el.setAttribute(a.attr, vi ? a.vi : a.en); }
  }
  function wardrobeOpen() { return !!(wardrobeModal && !wardrobeModal.classList.contains('hidden')); }
  function updatePauseSub() {
    if (!state.paused) return;
    var pzName = T(zoneAt(player.x, player.z).name), mTxt = (state.mode === 'expedition' ? T('Expedition') + ' · ' : state.mode === 'daily' ? T('Daily Sprint') + ' · ' : '') + T(diff().name) + ' · ' + (lang === 'vi' ? 'Ngày ' : 'Day ') + state.day + ' · ' + pzName + (state.coop ? ' · 2P Co-op' : '') + ' · ' + T('Campfire') + ' ' + (lang === 'vi' ? 'Cấp ' : 'Lv ') + state.fireLevel + (state.fireLit ? ' (' + Math.round(state.fuel / FIRE_MAX[state.fireLevel] * 100) + (lang === 'vi' ? '% nhiên liệu)' : '% fuel)') : (lang === 'vi' ? ' (đã tắt)' : ' (out)'));
    setText('pause-sub', mTxt);
  }
  var MAP_NOTE_EN = 'Landmarks stay hidden until you walk within sight of them. Clearing a site\'s guardians reveals bonus loot. Press <b>M</b> or <b>ESC</b> to close.';
  var MAP_NOTE_VI = 'Địa danh sẽ ẩn cho tới khi bạn đi tới đủ gần. Hạ vệ binh canh giữ một địa điểm để nhận thêm chiến lợi phẩm. Nhấn <b>M</b> hoặc <b>ESC</b> để đóng.';
  function applyLang() {
    doc.documentElement.lang = lang;
    var mnEl = doc.querySelector('.map-note'); if (mnEl) mnEl.innerHTML = lang === 'vi' ? MAP_NOTE_VI : MAP_NOTE_EN;
    var seg = $('lang-seg'); if (seg) for (var i = 0; i < seg.children.length; i++) seg.children[i].setAttribute('aria-checked', seg.children[i].getAttribute('data-lang') === lang ? 'true' : 'false');
    applyStaticI18n(); refreshModePicker(); refreshDiffPicker(); refreshCoopUI(); refreshHintsText();
    updateHUD(); renderBuild();
    if (albumOpen()) renderAlbum();
    if (wardrobeOpen()) renderWardrobe();
    if (mapOpen()) renderWorldMap();
    if (state.tutStep >= 1 && state.tutStep <= 4) updateTutorial();
    if (!state.started) refreshContinueButton();
    updatePauseSub();
    try { var pit = (state.started && !state.over) ? getInteract() : null; refreshPromptUI(pit ? pit.label : ''); } catch (e) { }
    if (!state.started && menuOverlay) menuOverlay.scrollTop = 0;
  }
  function setLang(l) {
    lang = (l === 'vi') ? 'vi' : 'en';
    try { if (window.localStorage) window.localStorage.setItem(LANG_KEY, lang); } catch (e) { }
    applyLang();
  }
  var DIFF_KEY = 'dvw_3d_diff_v1', selectedDiff = 'standard';
  function refreshDiffPicker() { var btns = doc.querySelectorAll('.diff-btn'); for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-checked', btns[i].getAttribute('data-diff') === selectedDiff ? 'true' : 'false'); }
  function selectDiff(id) { if (!DIFFS[id]) return; selectedDiff = id; try { if (window.localStorage) window.localStorage.setItem(DIFF_KEY, id); } catch (e) { } refreshDiffPicker(); }

  /* ---------------------------------------------------------------- Journey modes & wardrobe (cosmetic capes + camp banner, bought with goldfish) */
  var MODE_KEY = 'dvw_3d_mode_v1', selectedMode = 'full';
  function todayKey(d) { d = d || new Date(); var m = d.getMonth() + 1, dd = d.getDate(); return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd; }
  function todayDoy(d) { d = d || new Date(); var st = new Date(d.getFullYear(), 0, 0); return Math.floor((d - st) / 86400000); }
  function refreshModePicker() {
    var btns = doc.querySelectorAll('#mode-seg button'); for (var i = 0; i < btns.length; i++) btns[i].setAttribute('aria-checked', btns[i].getAttribute('data-mode') === selectedMode ? 'true' : 'false');
    var dp = $('diff-picker'); if (dp) dp.classList.toggle('disabled', selectedMode === 'daily');
    var di = $('daily-info'); if (di) { var dcur = (profile && profile.records && profile.records.daily) ? profile.records.daily[todayKey()] : null; di.textContent = dcur ? trDyn('Best today: Day ' + dcur.day + ' · ' + fmtClock(dcur.clock)) : T(selectedMode === 'daily' ? 'Standard rules · race the clock' : "Today's twist · race the clock"); }
  }
  function selectMode(m) { if (m !== 'full' && m !== 'expedition' && m !== 'daily') return; selectedMode = m; try { if (window.localStorage) window.localStorage.setItem(MODE_KEY, m); } catch (e) { } refreshModePicker(); }
  var SKINS = [
    { id: 'classic', name: 'Classic Crimson', price: 0, c1: 0xef5a4c, c2: 0xffe08a, c1s: '#ef5a4c', c2s: '#ffe08a', desc: 'The original red cape and crimson camp banner.' },
    { id: 'pine', name: 'Pine Scout', price: 4, c1: 0x49b07e, c2: 0xd9f7e6, c1s: '#49b07e', c2s: '#d9f7e6', desc: 'Forest-green cape with cream trim and a pine banner.' },
    { id: 'frost', name: 'Royal Frost', price: 6, c1: 0x63dff2, c2: 0xffffff, c1s: '#63dff2', c2s: '#ffffff', desc: 'Ice-blue cape, silver trim and a frosty banner.' },
    { id: 'ember', name: 'Ember Gold', price: 8, c1: 0xffc65c, c2: 0xc46824, c1s: '#ffc65c', c2s: '#c46824', desc: 'Sunset-gold cape woven from campfire embers.' },
    { id: 'aurora', name: 'Aurora Wanderer', price: 10, c1: 0x7fe9c4, c2: 0xb58cff, c1s: '#7fe9c4', c2s: '#b58cff', desc: 'Aurora-teal cape with violet trim for sky-watchers.' },
    { id: 'monarch', name: 'Frost Monarch', price: 12, c1: 0x7f6bff, c2: 0xbfe9ff, c1s: '#7f6bff', c2s: '#bfe9ff', desc: 'Royal violet cape and a crowned banner for winter-breakers.' }
  ];
  var skinState = { cape: null, capeMat: null, flag: null, flagMat: null, trim: null, trimMat: null, flagGeo: null, flagBase: null, t: 0 };
  function skinDef(id) { for (var i = 0; i < SKINS.length; i++) if (SKINS[i].id === id) return SKINS[i]; return SKINS[0]; }
  function ensureSkinProfile() { if (!profile) loadProfile(); if (!profile.skins || typeof profile.skins !== 'object') profile.skins = { classic: true }; profile.skins.classic = true; if (typeof profile.skin !== 'string' || !profile.skins[profile.skin]) profile.skin = 'classic'; }
  function setSkinColor(mat, hex) { if (!mat) return; mat.color.setHex(hex); if (OLD_THREE && mat.color.convertSRGBToLinear) mat.color.convertSRGBToLinear(); }
  function initSkinObjects() {
    if (skinState.flag) return;
    initCoop2();
    var capeMat = new THREE.MeshStandardMaterial({ color: 0xef5a4c, roughness: 0.88, metalness: 0.02, side: THREE.DoubleSide }); lin(capeMat);
    var cape = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.86, 3, 3), capeMat); cape.position.set(0, 1.22, -0.36); cape.rotation.x = -0.2; cape.castShadow = true; dude.root.add(cape);
    var bx = 4.3, bz = 3.3, by = terrainH(bx, bz);
    var grp = new THREE.Group(); grp.position.set(bx, by, bz); grp.rotation.y = -0.42;
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 3.5, 7), mat(0x8a6a48)); pole.position.y = 1.75; pole.castShadow = true; grp.add(pole);
    var finial = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), basic(0xffd166)); finial.position.y = 3.58; grp.add(finial);
    var base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.2, 8), mat(0x6d7f95, { flatShading: true })); base.position.y = 0.1; grp.add(base);
    var flagMat = new THREE.MeshStandardMaterial({ color: 0xef5a4c, roughness: 0.85, metalness: 0.02, side: THREE.DoubleSide }); lin(flagMat);
    var flagGeo = new THREE.PlaneGeometry(1.32, 0.72, 8, 2); flagGeo.translate(0.66, 0, 0);
    var flag = new THREE.Mesh(flagGeo, flagMat); flag.position.set(0.06, 2.98, 0); flag.castShadow = true; grp.add(flag);
    var trimGeo = new THREE.PlaneGeometry(1.32, 0.11, 8, 1); trimGeo.translate(0.66, 0, 0.014);
    var trim = new THREE.Mesh(trimGeo, new THREE.MeshStandardMaterial({ color: 0xffe08a, roughness: 0.8, side: THREE.DoubleSide })); lin(trim.material); trim.position.set(0.06, 2.69, 0); grp.add(trim);
    grp.add(contactShadow(0.55));
    scene.add(grp);
    skinState = { cape: cape, capeMat: capeMat, flag: flag, flagMat: flagMat, trim: trim, trimMat: trim.material, flagGeo: flagGeo, flagBase: flagGeo.attributes.position.array.slice(), t: 0 };
    ensureSkinProfile(); applySkin(profile.skin);
  }
  function applySkin(id) {
    var def = skinDef(id); if (!skinState.capeMat) return;
    setSkinColor(skinState.capeMat, def.c1); setSkinColor(skinState.flagMat, def.c1); if (skinState.trimMat) setSkinColor(skinState.trimMat, def.c2); if (p2CapeMat) setSkinColor(p2CapeMat, def.c1);
  }
  function updateSkin(dt) {
    if (!skinState.flag) return;
    skinState.t += dt; var t = skinState.t, pos = skinState.flagGeo.attributes.position, base = skinState.flagBase;
    for (var i = 0; i < pos.count; i++) { var x = base[i * 3], y = base[i * 3 + 1], k = Math.max(0, x) / 1.32; pos.setZ(i, Math.sin(x * 4.2 - t * 5.2 + y * 0.8) * 0.15 * k + Math.sin(t * 1.7 + y * 2.2) * 0.03 * k); pos.setY(i, y - k * 0.07 * (1 + Math.sin(t * 2.1 + x * 1.6) * 0.3)); }
    pos.needsUpdate = true; skinState.flagGeo.computeVertexNormals();
    var moving = state.started && !state.over && !state.paused && (Math.abs(joy.x) + Math.abs(joy.y) > 0.12 || keys.w || keys.a || keys.s || keys.d || keys.arrowup || keys.arrowdown || keys.arrowleft || keys.arrowright);
    skinState.cape.rotation.x = lerp(skinState.cape.rotation.x, moving ? -0.62 : -0.2, Math.min(1, dt * 6));
    skinState.cape.rotation.z = Math.sin(t * 1.9) * 0.05 + (moving ? Math.sin(state.t * 9.5) * 0.045 : 0);
  }
  function renderWardrobe() {
    var body = $('wardrobe-body'); if (!body) return; ensureSkinProfile();
    var h = '<div class="skin-grid">';
    for (var i = 0; i < SKINS.length; i++) {
      var sk = SKINS[i], owned = !!profile.skins[sk.id], eq = profile.skin === sk.id, afford = state.goldfish >= sk.price;
      var em = eq ? T('Equipped') : owned ? T('Owned · tap to equip') : (sk.price + ' ' + T('goldfish'));
      h += '<button type="button" class="skin-card' + (eq ? ' equipped' : '') + (owned ? ' owned' : '') + (!owned && !afford ? ' lack' : '') + '" data-skin="' + sk.id + '"><span class="skin-swatch" style="--c1:' + sk.c1s + ';--c2:' + sk.c2s + '"></span><b>' + T(sk.name) + '</b><small>' + T(sk.desc) + '</small><em>' + em + '</em></button>';
    }
    h += '</div><p class="wardrobe-note">' + T('Earn goldfish by ice-fishing at the pond, from foxes, or by defeating bosses. Your cape, camp banner and equipped style are saved on this device and shown in every journey.') + '</p>';
    body.innerHTML = h;
    var sub = $('wardrobe-sub'); if (sub) sub.textContent = T('Goldfish') + ': ' + state.goldfish + ' · ' + T(skinDef(profile.skin).name);
  }

  function openWardrobe() { if (!profile) loadProfile(); ensureSkinProfile(); renderWardrobe(); if (wardrobeModal) { wardrobeModal.classList.remove('hidden'); keys = {}; joyEnd(); } }
  function closeWardrobe() { if (wardrobeModal) wardrobeModal.classList.add('hidden'); }
  function buyOrEquipSkin(id) {
    var def = skinDef(id); ensureSkinProfile();
    if (!profile.skins[id]) {
      if (state.goldfish < def.price) { toast(trDyn('Need ' + def.price + ' goldfish — catch them at the fishing hole or from foxes.'), 'warn'); sfx.deny(); return; }
      state.goldfish -= def.price; profile.skins[id] = true; profile.skin = id; sfx.build(); sfx.shard(); toast(lang === 'vi' ? 'Đã mở khoá & mặc ' + T(def.name) + '!' : def.name + ' unlocked & equipped!', 'success'); checkAchievements(); updateHUD(); saveGame();
    } else if (profile.skin === id) { toast(lang === 'vi' ? T(def.name) + ' đang được mặc rồi.' : def.name + ' is already equipped.', ''); return; }
    else { profile.skin = id; sfx.build(); toast(lang === 'vi' ? 'Đang mặc: ' + T(def.name) : 'Equipped: ' + def.name, 'success'); }
    applySkin(profile.skin); saveProfile(); renderWardrobe(); checkAchievements();
  }
  function shareResult() {
    var txt = 'I broke the endless winter in Winter Survival 3D — Frostwilds! Victory on Day ' + state.day + ' (' + fmtClock(state.clock) + ' play time) · ' + (state.mode === 'expedition' ? 'Expedition' : state.mode === 'daily' ? 'Daily Sprint' : 'Full Winter') + ' · ' + diff().name + ' · ' + achCount() + '/' + ACHIEVEMENTS.length + ' trophies. Play free in your browser: ' + location.href.split('?')[0];
    var done = function () { toast('Result copied — challenge your friends!', 'success'); sfx.shard(); };
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(done, function () { window.prompt('Copy your result:', txt); }); return; } } catch (e) { }
    window.prompt('Copy your result:', txt);
  }
  function albumOpen() { return !!(albumModal && !albumModal.classList.contains('hidden')); }
  function fmtClock(sec) { sec = Math.max(0, Math.round(sec || 0)); var m = Math.floor(sec / 60), ss = sec % 60; return m + ':' + (ss < 10 ? '0' : '') + ss; }
  VI['Fur collected'] = 'Lông thú đã thu';
  VI['WASD move · SHIFT sprint · SPACE interact · E eat · B build · Q camera · M mute · ESC pause'] = 'WASD di chuyển · SHIFT chạy nhanh · SPACE tương tác · E ăn · B xây · Q góc nhìn · M tắt tiếng · ESC tạm dừng';
  VI['P1: WASD move · SHIFT sprint · SPACE interact · E eat · B build | P2: ARROW KEYS move + auto-fight | Q camera · ESC pause'] = 'P1: WASD di chuyển · SHIFT chạy nhanh · SPACE tương tác · E ăn · B xây | P2: PHÍM MŨI TÊN di chuyển + tự đánh | Q góc nhìn · ESC tạm dừng'; VI['species defeated'] = 'loài đã hạ'; VI['Defeated ×'] = 'Đã hạ ×'; VI['unlocked'] = 'đã mở'; VI['Top'] = 'Hạng'; VI['Local'] = 'Máy này';
  function escHtml(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function renderAlbum() {
    var body = $('album-body'); if (!body) return; var i;
    var rec = (profile && profile.records) || {}, stats = (profile && profile.stats) || {}, kills = (profile && profile.kills) || {}, ach = (profile && profile.ach) || {};
    var won = achCount(), drec = (rec.daily && rec.daily[todayKey()]) || null, vDay = (lang === 'vi' ? 'Ngày ' : 'Day ');
    var dailyTxt = drec ? vDay + drec.day + ' · ' + fmtClock(drec.clock) : '—';
    var winTxt = rec.bestWinDay ? vDay + rec.bestWinDay : '—', fastTxt = rec.fastestWinClock ? fmtClock(rec.fastestWinClock) : '—';
    var h = '<div class="album-sec"><div class="album-h">' + T('Camp Records') + '<span>' + T('lifetime · saved on this device') + '</span></div><div class="rec-grid">' +
      '<div class="rec-card"><b>' + (rec.wins || 0) + '</b><small>' + T('Journeys won') + '</small></div>' +
      '<div class="rec-card"><b>' + winTxt + '</b><small>' + T('Earliest victory') + '</small></div>' +
      '<div class="rec-card"><b>' + fastTxt + '</b><small>' + T('Fastest victory') + '</small></div>' +
      '<div class="rec-card"><b>' + (rec.endlessBestDay ? vDay + rec.endlessBestDay : '—') + '</b><small>' + T('Best endless day') + '</small></div>' +
      '<div class="rec-card"><b>' + (rec.runs || 0) + '</b><small>' + T('Journeys started') + '</small></div>' +
      '<div class="rec-card"><b>' + (rec.deaths || 0) + '</b><small>' + T('Times frozen') + '</small></div>' +
      '<div class="rec-card"><b>' + (stats.goldfish || 0) + '</b><small>' + T('Goldfish caught') + '</small></div>' +
      '<div class="rec-card"><b>' + (stats.fur || 0) + '</b><small>' + T('Fur collected') + '</small></div>' +
      '<div class="rec-card"><b>' + (stats.bone || 0) + '</b><small>' + T('Bones gathered') + '</small></div>' +
      '<div class="rec-card"><b>' + exploredPct() + '%</b><small>' + T('World explored') + '</small></div>' +
      '<div class="rec-card"><b>' + discoveredCount() + ' / ' + POIS.length + '</b><small>' + T('Landmarks found') + '</small></div>' +
      '<div class="rec-card"><b>' + (stats.trades || 0) + '</b><small>' + T('Trader deals') + '</small></div>' +
      '<div class="rec-card"><b>' + (rec.expWins || 0) + '</b><small>' + T('Expedition wins') + '</small></div>' +
      '<div class="rec-card"><b>' + dailyTxt + '</b><small>' + T("Today's Daily best") + '</small></div>' +
      '</div></div>';
    /* leaderboard */
    var lbUrl = leaderboardUrl(), lbName = (profile && profile.name) || 'Survivor';
    var lbStatus = lbUrl ? (LB_TOP ? T('online') + ' · top ' + LB_TOP.length : (LB_LOADING ? T('loading…') : (LB_ERR ? 'offline' : T('online')))) : T('local bests');
    h += '<div class="album-sec"><div class="album-h">' + T('Leaderboard') + '<span>' + lbStatus + '</span><span class="lb-tools"><button class="lb-btn" id="lb-rename" type="button">' + T('Name') + ': ' + escHtml(lbName) + '</button>' + (lbUrl ? '<button class="lb-btn" id="lb-refresh" type="button">' + T('Refresh') + '</button>' : '') + '</span></div><div class="lb-list">';
    var rows = '';
    if (lbUrl && LB_TOP && LB_TOP.length) {
      for (i = 0; i < Math.min(LB_TOP.length, 10); i++) {
        var e2 = LB_TOP[i]; var eDiff = DIFFS[e2.difficulty] ? DIFFS[e2.difficulty].name : 'Standard';
        rows += '<div class="lb-row' + (e2.name === lbName ? ' me' : '') + '"><span class="lb-rank">' + (i + 1) + '</span><span class="lb-name">' + escHtml(e2.name || 'Survivor') + '</span><span class="lb-meta">' + T(lbModeLabel(e2.mode)) + ' · ' + T(eDiff) + '</span><span class="lb-day">' + vDay + e2.day + '</span></div>';
      }
    } else {
      var loc = localTopRuns(5);
      for (i = 0; i < loc.length; i++) {
        var r2 = loc[i]; var rDiff = DIFFS[r2.diff] ? DIFFS[r2.diff].name : 'Standard';
        rows += '<div class="lb-row' + (i === 0 ? ' me' : '') + '"><span class="lb-rank">' + (i + 1) + '</span><span class="lb-name">' + escHtml(lbName) + '</span><span class="lb-meta">' + T(lbModeLabel(r2.mode)) + ' · ' + T(rDiff) + ' · ' + fmtClock(r2.c) + '</span><span class="lb-day">' + vDay + r2.d + '</span></div>';
      }
    }
    h += rows || ('<div class="lb-note">' + T('No runs yet — win a journey or break the winter to post a score!') + '</div>');
    h += '</div><p class="lb-note">' + T(lbUrl ? 'Online leaderboard: top survivors by days outlasted. Local bests are kept on this device.' : 'Online leaderboard is not configured — showing your local bests. Run server/server.js to host the shared leaderboard.') + '</p></div>';
    /* trophies */
    h += '<div class="album-sec"><div class="album-h">' + T('Trophies') + '<span>' + won + ' / ' + ACHIEVEMENTS.length + ' ' + T('unlocked') + '</span></div><div class="ach-grid">';
    for (i = 0; i < ACHIEVEMENTS.length; i++) { var a = ACHIEVEMENTS[i], on = !!ach[a.id]; h += '<div class="ach-card ' + (on ? 'unlocked' : 'locked') + '"><img src="assets/ui/' + a.icon + '.svg" alt="" loading="lazy"><div><b>' + T(a.name) + '</b><small>' + T(a.desc) + '</small><em>' + (on ? T('Unlocked') : T('Locked')) + '</em></div></div>'; }
    h += '</div></div>';
    /* bestiary */
    var seen = 0; for (i = 0; i < BESTIARY.length; i++) if ((kills[BESTIARY[i].kind] || 0) > 0) seen++;
    h += '<div class="album-sec"><div class="album-h">' + T('Bestiary') + '<span>' + seen + ' / ' + BESTIARY.length + ' ' + T('species defeated') + '</span></div><div class="beast-grid">';
    for (i = 0; i < BESTIARY.length; i++) { var b = BESTIARY[i], kc = kills[b.kind] || 0; h += '<div class="beast-card ' + (kc ? '' : 'locked') + '"><img src="assets/ui/' + b.icon + '.svg" alt="" loading="lazy"><div><b>' + T(b.name) + '</b><small>' + (kc ? T(b.desc) : T('Undiscovered — not yet defeated in the Frostwilds.')) + '</small><em>' + (kc ? T('Defeated ×') + kc : T('Unknown')) + '</em></div></div>'; }
    h += '</div></div>';
    body.innerHTML = h;
    var sub = $('album-sub'); if (sub) sub.textContent = (lang === 'vi' ? 'Trophy Cabin · ' + won + '/' + ACHIEVEMENTS.length + ' thành tựu · ' + seen + '/' + BESTIARY.length + ' loài' : 'Trophy Cabin · ' + won + '/' + ACHIEVEMENTS.length + ' trophies · ' + seen + '/' + BESTIARY.length + ' species');
    var rn = $('lb-rename'); if (rn) rn.addEventListener('click', function () { var v = window.prompt(T('Name') + ':', (profile && profile.name) || 'Survivor'); if (v && v.trim()) { profile.name = v.trim().slice(0, 16); saveProfile(); renderAlbum(); } });
    var rf = $('lb-refresh'); if (rf) rf.addEventListener('click', function () { LB_TOP = null; LB_ERR = ''; renderAlbum(); fetchLeaderboard(); });
  }

  function openAlbum() { if (!profile) loadProfile(); renderAlbum(); if (albumModal) { albumModal.classList.remove('hidden'); keys = {}; joyEnd(); } if (leaderboardUrl()) fetchLeaderboard(); }
  function closeAlbum() { if (albumModal) albumModal.classList.add('hidden'); }
  function tryRevive() {
    if (!state.over || state.victory || state.reviveUsed) return;
    audioResume();
    if (typeof window.dvwShowRewardedAd === 'function') { try { window.dvwShowRewardedAd('second_wind', doRevive); return; } catch (e) { } }
    doRevive();
  }
  function doRevive() {
    if (!state.over || state.victory || state.reviveUsed) return;
    state.reviveUsed = true; state.over = false; state.started = true; state.paused = false;
    state.hp = 70; state.warmth = Math.max(state.warmth || 0, 70); state.hunger = Math.max(state.hunger || 0, 55); state.iframe = 2.6;
    for (var i = 0; i < entities.length; i++) { var e = entities[i]; if (!e.dead && e.hostile && Math.hypot(e.x - player.x, e.z - player.z) < 26) e.dead = true; }
    if (menuOverlay) { menuOverlay.classList.add('hidden'); menuOverlay.classList.remove('is-death', 'is-victory'); }
    if (pauseModal) pauseModal.classList.add('hidden');
    doc.body.classList.remove('paused'); doc.body.classList.add('playing');
    keys = {}; joyEnd(); clearWorldFx(); promptTxt = ''; refreshPromptUI(''); saveT = SAVE_INTERVAL;
    var rv = $('revive-row'); if (rv) rv.classList.add('hidden');
    sfx.fire(); sfx.shard(); toast('Second Wind! The fire in your chest flares back to life.', 'success'); showBanner('Second Wind', 'The Spark Returns', 'The frost recoils — one more chance to break the winter.', 'quest');
    saveGame(true); updateHUD();
  }

  /* ---------------------------------------------------------------- Local 2P co-op ("Second Survivor"), guided tutorial & leaderboard helpers */
  var COOP_KEY = 'dvw_3d_coop_v1', selectedCoop = false;
  var p2 = { x: 2.4, z: 6.0, yaw: Math.PI, anim: 0, swing: 0, cd: 0, active: false, glb: null };
  var dude2 = makeDude(); dude2.root.visible = false; dude2.root.add(contactShadow(0.68)); scene.add(dude2.root);
  var p2Cape = null, p2CapeMat = null;
  function initCoop2() {
    if (p2Cape) return;
    p2CapeMat = new THREE.MeshStandardMaterial({ color: 0xef5a4c, roughness: 0.88, metalness: 0.02, side: THREE.DoubleSide }); lin(p2CapeMat);
    p2Cape = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.86, 3, 3), p2CapeMat); p2Cape.position.set(0, 1.22, -0.36); p2Cape.rotation.x = -0.2; p2Cape.castShadow = true; dude2.root.add(p2Cape);
    if (typeof profile !== 'undefined' && profile) { applySkin(profile.skin); }
  }
  function upgradeDude2() {
    initCoop2();
    if (p2.glb || !bobTemplates.dude) return;
    var glb = cloneBobModel('dude'); if (!glb) return;
    releaseRig(dude2.rig, dude2.root); glb.root.position.y = 0; dude2.root.add(glb.root); dude2.rig = glb.root; p2.glb = glb;
  }
  function syncCoop2() {
    var on = !!state.coop; p2.active = on; dude2.root.visible = on;
    if (on) { dude2.root.position.set(p2.x, terrainH(p2.x, p2.z), p2.z); dude2.root.rotation.y = p2.yaw; }
  }
  function placeCoop2() {
    initCoop2();
    var px = player.x + 1.9, pz = player.z + 0.7, r = Math.hypot(px, pz), lim = WORLD_R - 1.4;
    if (r > lim) { px *= lim / r; pz *= lim / r; }
    if (px * px + pz * pz < 2.8 * 2.8) { px = player.x - 1.9; pz = player.z + 0.7; }
    p2.x = px; p2.z = pz; p2.yaw = player.yaw; p2.anim = 0; p2.swing = 0; p2.cd = 0;
    syncCoop2();
  }
  function collideP2() {
    var pr = 0.55;
    function push(ox, oz, orad) { var dx = p2.x - ox, dz = p2.z - oz, d = Math.hypot(dx, dz), m = orad + pr; if (d < m) { if (d < 0.001) { dx = 1; dz = 0; d = 1; } p2.x = ox + dx / d * m; p2.z = oz + dz / d * m; } }
    push(0, 0, 1.7); var i, o;
    for (i = 0; i < buildings.length; i++) { o = buildings[i]; push(o.x, o.z, o.type === 'fence' ? 0.75 : o.type === 'stone_wall' ? 0.85 : o.radius * 0.82); }
    for (i = 0; i < trees.length; i++) { o = trees[i]; if (o.alive) push(o.x, o.z, o.colR || 0.62); }
    for (i = 0; i < rocks.length; i++) { o = rocks[i]; if (o.alive) push(o.x, o.z, o.colR || 0.7); }
    for (i = 0; i < solidProps.length; i++) { o = solidProps[i]; push(o.x, o.z, o.r); }
    for (i = 0; i < nodes.length; i++) { o = nodes[i]; if (o.alive) push(o.x, o.z, 1.4); }
    push(shrine.x, shrine.z, 2.2);
    var rr = Math.sqrt(p2.x * p2.x + p2.z * p2.z), rlim = WORLD_R - 1.0; if (rr > rlim) { p2.x *= rlim / rr; p2.z *= rlim / rr; }
  }
  function updateCoop2(dt) {
    if (!state.started || state.over || !state.coop) return;
    var ix = (keys.arrowright ? 1 : 0) - (keys.arrowleft ? 1 : 0), iz = (keys.arrowup ? 1 : 0) - (keys.arrowdown ? 1 : 0); var mag = Math.hypot(ix, iz); if (mag > 1) { ix /= mag; iz /= mag; mag = 1; }
    var az = CAMS[camI].az, gx = ix * Math.cos(az) - iz * Math.sin(az), gz = -ix * Math.sin(az) - iz * Math.cos(az), moving = mag > 0.12;
    if (moving) {
      var spd = 6.4; p2.x += gx * spd * dt; p2.z += gz * spd * dt; var ty = Math.atan2(gx, gz), dy = ty - p2.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU; p2.yaw += dy * Math.min(1, dt * 15);
    }
    collideP2();
    p2.cd = Math.max(0, p2.cd - dt); p2.swing = Math.max(0, p2.swing - dt);
    var best = null, bd = 1e9;
    for (var i = 0; i < entities.length; i++) { var e = entities[i]; if (e.dead || !e.hostile) continue; var d2 = dist2(p2.x, p2.z, e.x, e.z); if (d2 < bd && Math.sqrt(d2) < 2.9 + e.radius * 0.85) { bd = d2; best = e; } }
    if (best) {
      var dx = best.x - p2.x, dz = best.z - p2.z, dd = Math.hypot(dx, dz) || 1; p2.yaw = Math.atan2(dx, dz);
      if (p2.cd <= 0) { p2.cd = 0.44; p2.swing = 0.34; var dmg = Math.max(8, Math.round(combatDmg() * 0.8)); hitEnemy(best, dmg, 'player'); }
    }
    p2.anim += dt * (moving ? 9.5 : 3);
    if (p2.glb) { p2.glb.playClip(p2.swing > 0 ? 'attack' : moving ? 'walk' : 'idle', p2.swing > 0 ? 2.5 : moving ? 1.8 : 1); }
    else {
      var rig2 = dude2.rig; rig2.position.y = moving ? Math.abs(Math.sin(p2.anim)) * 0.1 : Math.sin(state.t * 2.1 + 1.2) * 0.025; rig2.rotation.z = moving ? Math.sin(p2.anim) * 0.04 : 0;
      var wa = moving ? Math.sin(p2.anim) * 0.62 : 0, ease2 = 1 - Math.exp(-dt * 14); dude2.armL.rotation.x = lerp(dude2.armL.rotation.x, wa, ease2);
      if (p2.swing > 0) { var sw = 1 - p2.swing / 0.34; dude2.armR.rotation.x = sw < 0.28 ? lerp(-0.15, -0.85, sw / 0.28) : lerp(-0.85, 1.95, Math.pow((sw - 0.28) / 0.72, 0.65)); }
      else dude2.armR.rotation.x = lerp(dude2.armR.rotation.x, -0.15 - wa * 0.55, ease2);
    }
    if (p2Cape) { p2Cape.rotation.x = lerp(p2Cape.rotation.x, moving ? -0.62 : -0.2, Math.min(1, dt * 6)); p2Cape.rotation.z = Math.sin(state.t * 1.9 + 1.4) * 0.05 + (moving ? Math.sin(state.t * 9.5 + 1.1) * 0.045 : 0); }
    dude2.root.position.set(p2.x, terrainH(p2.x, p2.z), p2.z); dude2.root.rotation.y = p2.yaw;
  }
  function refreshCoopUI() {
    var on = state.started && !state.over ? !!state.coop : !!selectedCoop;
    var b = $('coop-toggle'); if (b) b.setAttribute('aria-pressed', selectedCoop ? 'true' : 'false');
    var seg = $('coop-seg'); if (seg) for (var i = 0; i < seg.children.length; i++) seg.children[i].setAttribute('aria-checked', seg.children[i].getAttribute('data-coop') === (on ? 'on' : 'off') ? 'true' : 'false');
  }
  function selectCoop(on) {
    selectedCoop = !!on; try { if (window.localStorage) window.localStorage.setItem(COOP_KEY, selectedCoop ? '1' : '0'); } catch (e) { }
    refreshCoopUI(); if (!state.started) toast(selectedCoop ? 'Local co-op on — player 2 joins with the arrow keys when the journey begins.' : 'Local co-op off — solo journey.', '');
  }
  function setCoopLive(on) {
    on = !!on; if (state.coop === on) { refreshCoopUI(); return; }
    state.coop = on; selectedCoop = on; try { if (window.localStorage) window.localStorage.setItem(COOP_KEY, on ? '1' : '0'); } catch (e) { }
    if (on) {
      placeCoop2(); if (profile) { profile.stats.coopRuns = (profile.stats.coopRuns || 0) + 1; saveProfile(); }
      toast('Second Survivor joined! P2 moves with the arrow keys and auto-fights.', 'success'); showBanner('2P Co-op', 'Second Survivor Joined', 'Arrow keys move player 2 · shared fire, pantry and gear.', 'quest');
    } else { syncCoop2(); toast('Player 2 left the camp.', ''); }
    refreshCoopUI(); refreshHintsText(); checkAchievements(); saveGame(true);
  }
  function refreshHintsText() {
    var el = $('desktopHints'); if (!el) return;
    var en = state.coop ? 'P1: WASD move · SHIFT sprint · SPACE interact · E eat · B build | P2: ARROW KEYS move + auto-fight | Q camera · ESC pause' : 'WASD move · SHIFT sprint · SPACE interact · E eat · B build · Q camera · M map · N mute · ESC pause';
    el.textContent = (typeof trFinal === 'function' ? trFinal(en) : en);
  }
  /* ----- guided tutorial ----- */
  function tutSteps() {
    return [
      { t: T('Move around'), d: T('Move with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or drag the left joystick — cover 5 metres.') },
      { t: T('Gather 4 wood'), d: T('Walk up to a pine tree: Dude chops and gathers automatically. One tree gives 5 wood.') },
      { t: T('Keep the fire alive'), d: T('Return to the campfire and press <kbd>SPACE</kbd> (or tap the glowing button) to stoke it with wood.') },
      { t: T('Thaw Mitts'), d: T('Walk to the glowing ice crystal by the fire and press <kbd>SPACE</kbd> to thaw Mitts — he will gather wood for you.') }
    ];
  }
  function hideTutorial() { var el = $('tutorial'); if (el) el.classList.add('hidden'); }
  function updateTutorial() {
    var el = $('tutorial'); if (!el) return; var st = state.tutStep;
    if (!(st >= 1 && st <= 4)) { el.classList.add('hidden'); return; }
    var steps = tutSteps(), cur = steps[st - 1];
    setText('tut-step', trDyn('STEP ' + st + ' OF ' + steps.length)); setText('tut-title', cur.t);
    var tx = $('tut-text'); if (tx) tx.innerHTML = cur.d;
    var dots = $('tut-dots'); if (dots) { var h = ''; for (var i = 0; i < steps.length; i++) h += '<i class="' + (i + 1 < st ? 'done' : i + 1 === st ? 'now' : '') + '"></i>'; dots.innerHTML = h; }
    el.classList.remove('hidden'); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }
  function finishTutorial(skipped) {
    state.tutStep = 0; hideTutorial(); if (profile) { profile.tutorialDone = true; saveProfile(); }
    if (skipped) toast('Guide skipped — the How to Play book in Pause has every tip.', ''); else { toast('Guide complete — the Frostwilds are yours to explore!', 'success'); sfx.shard(); }
  }
  function advanceTutorial() {
    if (!(state.tutStep >= 1 && state.tutStep <= 4)) return; state.tutStep++;
    if (state.tutStep > 4) finishTutorial(false); else { sfx.build(); updateTutorial(); }
  }
  function startTutorialIfNeeded() {
    if (profile && !profile.tutorialDone) { state.tutStep = 1; state.tutMove = 0; state.tutWood = 0; state.tutStoke = 0; updateTutorial(); } else { state.tutStep = 0; hideTutorial(); }
  }
  function tutorialTick() {
    if (!state.started || state.over) return; var st = state.tutStep;
    if (st === 1 && state.tutMove >= 5) advanceTutorial();
    else if (st === 2 && state.wood >= 4) advanceTutorial();
    else if (st === 3 && state.tutStoke) advanceTutorial();
    else if (st === 4 && state.thawed) advanceTutorial();
  }
  /* ----- leaderboard (local runs log + optional online server) ----- */
  var LB_TOP = null, LB_LOADING = false, LB_ERR = '';
  function leaderboardUrl() { var m = doc.querySelector('meta[name="dvw-leaderboard"]'); return (typeof window.DVW_LEADERBOARD_URL === 'string' && window.DVW_LEADERBOARD_URL) || (m && m.content) || ''; }
  function localTopRuns(n) {
    var log = (profile && profile.records && Array.isArray(profile.records.runsLog)) ? profile.records.runsLog.slice() : [];
    log.sort(function (a, b) { return (b.d - a.d) || (a.c - b.c); });
    return log.slice(0, n || 5);
  }
  function lbModeLabel(m) { return m === 'expedition' ? 'Expedition' : m === 'daily' ? 'Daily' : 'Full Winter'; }
  function fetchLeaderboard() {
    var url = leaderboardUrl(); if (!url || LB_LOADING) { renderAlbum(); return; }
    LB_LOADING = true; LB_ERR = '';
    fetch(url).then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)); }).then(function (j) { LB_TOP = Array.isArray(j && j.top) ? j.top : []; LB_LOADING = false; if (albumOpen()) renderAlbum(); }).catch(function () { LB_ERR = 'offline'; LB_LOADING = false; if (albumOpen()) renderAlbum(); });
  }
  function initOptions() {
    try { var ds = window.localStorage ? window.localStorage.getItem(DIFF_KEY) : null; if (DIFFS[ds]) selectedDiff = ds; } catch (e) { }
    try { selectedCoop = window.localStorage ? window.localStorage.getItem(COOP_KEY) === '1' : false; } catch (e) { }
    refreshDiffPicker();
    var dbtns = doc.querySelectorAll('.diff-btn'); for (var i = 0; i < dbtns.length; i++) (function (b) { b.addEventListener('click', function () { selectDiff(b.getAttribute('data-diff')); if (!state.started) toast('Difficulty: ' + DIFFS[selectedDiff].name + ' — applies to your next journey', ''); }); })(dbtns[i]);
    var qseg = $('quality-seg'); if (qseg) for (var j = 0; j < qseg.children.length; j++) (function (b) { b.addEventListener('click', function () { applyQuality(b.getAttribute('data-q'), true); }); })(qseg.children[j]);
    try { var ms = window.localStorage ? window.localStorage.getItem(MODE_KEY) : null; if (ms === 'full' || ms === 'expedition' || ms === 'daily') selectedMode = ms; } catch (e) { }
    var mbtns = doc.querySelectorAll('#mode-seg button'); for (var mi = 0; mi < mbtns.length; mi++) (function (b) { b.addEventListener('click', function () { selectMode(b.getAttribute('data-mode')); if (!state.started) toast(selectedMode === 'full' ? 'Journey: Full Winter · 30 days' : selectedMode === 'expedition' ? 'Journey: Expedition · Final Siege on Night 10' : 'Journey: Daily Sprint · Standard rules · ' + todayKey(), ''); }); })(mbtns[mi]);
    refreshModePicker();
    var wb = $('wardrobe-body'); if (wb) wb.addEventListener('click', function (ev) { var card = ev.target && ev.target.closest ? ev.target.closest('.skin-card') : null; if (card) buyOrEquipSkin(card.getAttribute('data-skin')); });
    var ct = $('coop-toggle'); if (ct) ct.addEventListener('click', function () { selectCoop(!selectedCoop); });
    var cseg = $('coop-seg'); if (cseg) for (var ci = 0; ci < cseg.children.length; ci++) (function (b) { b.addEventListener('click', function () { var on = b.getAttribute('data-coop') === 'on'; if (state.started && !state.over) setCoopLive(on); else { selectCoop(on); refreshCoopUI(); } }); })(cseg.children[ci]);
    var lseg = $('lang-seg'); if (lseg) for (var li = 0; li < lseg.children.length; li++) (function (b) { b.addEventListener('click', function () { if (typeof setLang === 'function') setLang(b.getAttribute('data-lang')); }); })(lseg.children[li]);
    var ts = $('tut-skip'); if (ts) ts.addEventListener('click', function () { if (state.tutStep >= 1 && state.tutStep <= 4) finishTutorial(true); });
    refreshCoopUI(); refreshHintsText(); autoPortrait();
    try { var savedL = window.localStorage ? window.localStorage.getItem(LANG_KEY) : null; lang = (savedL === 'vi' || savedL === 'en') ? savedL : (((navigator.language || '').toLowerCase().indexOf('vi') === 0) ? 'vi' : 'en'); } catch (e) { }
    applyLang();
  }
  function closeAllSheets() { closeBuild(); closeHelp(); closeAlbum(); closeWardrobe(); closeMap(); if (pauseModal) pauseModal.classList.add('hidden'); doc.body.classList.remove('paused'); }
  var bannerTO = null;
  function showBanner(kicker, title, sub, cls) {
    var el = $('banner'); if (!el) return;
    setText('bannerKicker', trDyn(kicker || '')); setText('bannerTitle', trDyn(title || '')); setText('bannerSub', trDyn(sub || ''));
    el.className = ''; void el.offsetWidth; el.className = 'show ' + (cls || 'quest');
    doc.body.classList.add('banner-on'); if (bannerTO) clearTimeout(bannerTO);
    bannerTO = setTimeout(function () { doc.body.classList.remove('banner-on'); bannerTO = null; }, 3450);
  }
  function refreshPromptUI(raw) {
    var pe = $('nearestPrompt'), pk = $('promptKey'), pt = $('promptText'), ab = $('btn-touch-interact'), al = $('act-label');
    var m = /^\[SPACE\]\s*(.*)$/i.exec(raw || ''), use = !!m, txt = trDyn(use ? m[1] : (raw || ''));
    if (pe) { if (!txt) { pe.classList.add('hidden'); if (pt) pt.textContent = ''; } else { pe.classList.remove('hidden'); pe.classList.toggle('no-key', !use); if (pt && pt.textContent !== txt) pt.textContent = txt; if (pk) pk.textContent = COARSE ? 'TAP' : 'SPACE'; } }
    if (ab) ab.classList.toggle('ctx-use', use); if (al) al.textContent = use ? T('Use') : T('Strike');
  }
  function manualStrike() {
    if (!state.started || state.over || state.paused || sheetOpen()) return;
    if (state.target && state.targetKind) { if (player.swing <= 0) { player.chopCd = 0; autoAction(); } return; }
    if (player.swing <= 0) { player.swing = 0.34; sfx.chop(0.5); }
  }
  function primaryAction() {
    if (!state.started || state.over || state.paused || sheetOpen()) return;
    var it = getInteract(); if (it) { doInteract(); return; }
    manualStrike();
  }

  bindClick('btn-camera-angle', cycleCamera); bindClick('btn-mute', toggleMute); bindClick('btn-build-menu', toggleBuild); bindClick('btn-close-build', closeBuild);
  bindClick('btn-touch-interact', primaryAction); bindClick('btn-touch-eat', eat); bindClick('btn-touch-build', toggleBuild); bindClick('btn-touch-sprint', function () { sprintToggle = !sprintToggle; syncSprintBtn(); });
  bindClick('btn-pause', togglePause); bindClick('btn-resume-game', togglePause);
  bindClick('btn-pause-restart', function () { closeAllSheets(); startGame(true); });
  bindClick('btn-pause-help', openHelp); bindClick('btn-close-help', closeHelp); bindClick('btn-help-done', closeHelp); bindClick('btn-title-help', openHelp); bindClick('btn-title-sound', toggleMute);
  bindClick('btn-title-album', openAlbum); bindClick('btn-pause-album', openAlbum); bindClick('btn-close-album', closeAlbum); bindClick('btn-revive', tryRevive);
  bindClick('btn-title-wardrobe', openWardrobe); bindClick('btn-pause-wardrobe', openWardrobe); bindClick('btn-close-wardrobe', closeWardrobe); bindClick('btn-share-result', shareResult);
  bindClick('btn-open-map', openMap); bindClick('btn-close-map', closeMap);
  (function () { var mp = $('minimapPanel'); if (!mp) return; mp.addEventListener('click', function () { if (state.started && !state.over && !state.paused && !sheetOpen()) openMap(); }); mp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); if (state.started && !state.over && !state.paused && !sheetOpen()) openMap(); } }); })();
  (function () { var mm = $('map-modal'); if (mm) mm.addEventListener('pointerdown', function (ev) { if (ev.target === mm) closeMap(); }); })();
  bindClick('btn-start-game', function () { startGame(true); }); bindClick('btn-continue-game', function () { startGame(false); }); bindClick('btn-restart-game', function () { startGame(true); }); bindClick('btn-endless-game', continueEndless);
  bindClick('nearestPrompt', function () { if (state.started && !state.over && !state.paused && !sheetOpen()) doInteract(); });
  bindClick('btnPlayPortrait', function () { doc.body.classList.add('allow-portrait'); onResize(); setTimeout(onResize, 90); });
  if (buildModal) buildModal.addEventListener('pointerdown', function (ev) { if (ev.target === buildModal) closeBuild(); });
  if (helpModal) helpModal.addEventListener('pointerdown', function (ev) { if (ev.target === helpModal) closeHelp(); });
  if (albumModal) albumModal.addEventListener('pointerdown', function (ev) { if (ev.target === albumModal) closeAlbum(); });
  if (wardrobeModal) wardrobeModal.addEventListener('pointerdown', function (ev) { if (ev.target === wardrobeModal) closeWardrobe(); });

  doc.addEventListener('keydown', function (ev) {
    var k = ev.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) ev.preventDefault(); audioResume();
    if (ev.repeat) return;
    if (k === 'escape') {
      if (helpModal && !helpModal.classList.contains('hidden')) { closeHelp(); return; }
      if (albumModal && !albumModal.classList.contains('hidden')) { closeAlbum(); return; }
      if (wardrobeModal && !wardrobeModal.classList.contains('hidden')) { closeWardrobe(); return; }
      if (mapOpen()) { closeMap(); return; }
      if (buildModal && !buildModal.classList.contains('hidden')) { closeBuild(); return; }
      if (state.started && !state.over) togglePause();
      return;
    }
    if (k === 'b') { if (buildModal && !buildModal.classList.contains('hidden')) closeBuild(); else if (state.started && !state.over && !state.paused && !sheetOpen()) toggleBuild(); return; }
    if (k === 'm') { if (mapOpen()) closeMap(); else if (state.started && !state.over && !state.paused && !sheetOpen()) openMap(); return; }
    if (k === 'n') { toggleMute(); return; }
    if (!state.started || state.over || state.paused || sheetOpen()) return;
    keys[k] = true;
    if (k === ' ') { doInteract(); return; }
    if (k === 'e') { eat(); return; }
    if (k === 'q') { cycleCamera(); return; }
    if (k >= '1' && k <= '9') { var hk = ['fence', 'watchtower', 'brazier', 'cabin', 'iron_axe', 'fur_coat', 'frost_axe', 'frost_armor', 'forge_shard'][+k - 1]; if (hk) { tryBuild(hk); return; } }
  });
  doc.addEventListener('keyup', function (ev) { keys[ev.key.toLowerCase()] = false; });
  window.addEventListener('blur', function () { keys = {}; joyEnd(); });
  window.addEventListener('pointerdown', audioResume); window.addEventListener('touchstart', audioResume, { passive: true });
  doc.addEventListener('gesturestart', function (ev) { ev.preventDefault(); });

  /* ---------------------------------------------------------------- Menu / pause / reset / game over / main loop */
  function togglePause() {
    if (!state.started || state.over) return;
    state.paused = !state.paused; keys = {}; joyEnd();
    var pb = $('btn-pause'); if (pb) { pb.classList.toggle('paused', state.paused); pb.setAttribute('aria-pressed', state.paused ? 'true' : 'false'); pb.title = state.paused ? 'Resume (Esc)' : 'Pause (Esc)'; }
    var pm = pauseModal || $('pause-modal'); if (pm) pm.classList.toggle('hidden', !state.paused);
    doc.body.classList.toggle('paused', state.paused);
    if (state.paused) updatePauseSub();
  }
  /* ---------------------------------------------------------------- Auto-save & Continue (localStorage dvw_3d_save_v2) */
  var SAVE_KEY = 'dvw_3d_save_v2', SAVE_INTERVAL = 25, saveT = SAVE_INTERVAL;
  function storageGet() { try { return window.localStorage ? window.localStorage.getItem(SAVE_KEY) : null; } catch (e) { return null; } }
  function readSave() { try { var raw = storageGet(); if (!raw) return null; var d = JSON.parse(raw); if (!d || typeof d !== 'object' || d.v !== 2) return null; return d; } catch (e) { return null; } }
  function hasSave() { return !!readSave(); }
  function clearSave() { try { if (window.localStorage) window.localStorage.removeItem(SAVE_KEY); } catch (e) { } }
  function refreshContinueButton() {
    var cb = $('btn-continue-game'), sv = readSave(), has = !!sv;
    if (cb) {
      cb.classList.toggle('hidden', !has); cb.style.display = has ? '' : 'none';
      if (has) { var sday = 1 + Math.floor(numOr(sv.clock, 8, 0, 1e7) / CYCLE); setText('continue-info', trDyn((sv.mode === 'expedition' ? 'Day ' + Math.min(10, sday) + '/10' : 'Day ' + sday) + ' · ' + (sv.mode === 'daily' ? 'Daily Sprint · ' : sv.mode === 'expedition' ? 'Expedition · ' : '') + T(DIFFS[sv.diff] ? DIFFS[sv.diff].name : 'Standard') + ' · Fire Lv ' + Math.round(numOr(sv.fireLevel, 1, 1, 5)))); }
    }
    var sb = $('btn-start-game'), lbl = $('btn-start-label');
    if (sb && lbl) { sb.classList.remove('hidden'); sb.style.display = ''; lbl.textContent = T(state.over ? 'Play Again' : (has ? 'New Journey' : 'Begin Journey')); }
  }
  function numOr(v, def, lo, hi) { v = +v; if (!isFinite(v)) return def; if (lo != null && v < lo) v = lo; if (hi != null && v > hi) v = hi; return v; }
  function saveGame(force) {
    if (!force && (!state.started || state.over)) return false;
    try {
      if (!window.localStorage) return false;
      var bs = [], i, b;
      for (i = 0; i < buildings.length; i++) { b = buildings[i]; bs.push({ t: b.type, x: +b.x.toFixed(2), z: +b.z.toFixed(2), r: +(b.rot || 0).toFixed(3), f: b.fuel ? +b.fuel.toFixed(1) : 0, hp: Math.max(1, Math.round(b.hp)) }); }
      var data = { v: 2, savedAt: Date.now(), clock: +state.clock.toFixed(2), hp: +state.hp.toFixed(1), warmth: +state.warmth.toFixed(1), hunger: +state.hunger.toFixed(1), wood: state.wood, stone: state.stone, meat: state.meat, cooked: state.cooked, bait: state.bait, goldfish: state.goldfish, fur: state.fur, iron: state.iron, crystal: state.crystal, shards: state.shards, ironAxe: !!state.ironAxe, furCoat: !!state.furCoat, frostAxe: !!state.frostAxe, frostArmor: !!state.frostArmor, flamethrower: !!state.flamethrower, forgeShard: !!state.forgeShard, shardAlpha: !!state.shardAlpha, diff: state.diff, goldfishCharm: !!state.goldfishCharm, reviveUsed: !!state.reviveUsed, wolfCloak: !!state.wolfCloak, bearCloak: !!state.bearCloak, coop: !!state.coop, mode: state.mode, siegeDay: state.siegeDay, weatherShift: state.weatherShift, dailyDate: state.dailyDate, fireLevel: state.fireLevel, fuel: +state.fuel.toFixed(1), fireLit: !!state.fireLit, thawed: !!state.thawed, branThawed: !!state.branThawed, lyraThawed: !!state.lyraThawed, shrineClaimed: !!shrine.claimed, victory: !!state.victory, endless: !!state.endless, siege: !!state.siege, bone: state.bone, antler: state.antler, fang: state.fang, weapons: state.weapons, weapon: state.weapon, questIdx: state.questIdx, ctr: state.ctr, guards: state.guards, auroraBlessing: !!state.auroraBlessing, poiUsed: poiSpots.filter(function (sp) { return sp.used; }).map(function (sp) { return sp.id; }), px: +player.x.toFixed(2), pz: +player.z.toFixed(2), pyaw: +player.yaw.toFixed(3), buildings: bs };
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      return true;
    } catch (e) { return false; }
  }
  function loadGame() {
    var d = readSave(); if (!d) return false;
    resetGame(); // clean slate: fresh world, buildings cleared, companions frozen, wildlife reset
    state.clock = numOr(d.clock, 8, 0, 1e7); state.day = 1 + Math.floor(state.clock / CYCLE); state.tod = state.clock % CYCLE;
    state.hp = numOr(d.hp, 100, 1, 100); state.warmth = numOr(d.warmth, 100, 0, 150); state.hunger = numOr(d.hunger, 100, 0, 100);
    state.wood = Math.round(numOr(d.wood, 0, 0, 99999)); state.stone = Math.round(numOr(d.stone, 0, 0, 99999)); state.meat = Math.round(numOr(d.meat, 0, 0, 9999)); state.cooked = Math.round(numOr(d.cooked, 0, 0, 9999)); state.bait = Math.round(numOr(d.bait, 1, 0, 9999)); state.goldfish = Math.round(numOr(d.goldfish, 0, 0, 9999)); state.fur = Math.round(numOr(d.fur, 0, 0, 9999)); state.bone = Math.round(numOr(d.bone, 0, 0, 99999)); state.antler = Math.round(numOr(d.antler, 0, 0, 9999)); state.fang = Math.round(numOr(d.fang, 0, 0, 9999));
    state.weapons = {}; if (d.weapons && typeof d.weapons === 'object') for (var wk in WEAPONS) if (d.weapons[wk]) state.weapons[wk] = true; state.weapon = (typeof d.weapon === 'string' && WEAPONS[d.weapon] && state.weapons[d.weapon]) ? d.weapon : ''; state.questIdx = Math.round(numOr(d.questIdx, 0, 0, QUESTS.length)); state.ctr = { hunt: 0, golem: 0, elites: {}, disc: 0, caches: 0, spring: 0, alpha: 0 }; if (d.ctr && typeof d.ctr === 'object') { state.ctr.hunt = Math.round(numOr(d.ctr.hunt, 0, 0, 1e6)); state.ctr.golem = Math.round(numOr(d.ctr.golem, 0, 0, 1e5)); state.ctr.disc = Math.round(numOr(d.ctr.disc, 0, 0, 1e4)); state.ctr.caches = Math.round(numOr(d.ctr.caches, 0, 0, 1e4)); state.ctr.spring = d.ctr.spring ? 1 : 0; state.ctr.alpha = Math.round(numOr(d.ctr.alpha, 0, 0, 1e5)); if (d.ctr.elites && typeof d.ctr.elites === 'object') for (var ek in d.ctr.elites) if (d.ctr.elites[ek]) state.ctr.elites[ek] = 1; } state.guards = {}; if (d.guards && typeof d.guards === 'object') for (var gk in d.guards) if (d.guards[gk]) state.guards[gk] = 1; state.auroraBlessing = !!d.auroraBlessing;
    state.iron = Math.round(numOr(d.iron, 0, 0, 99999)); state.crystal = Math.round(numOr(d.crystal, 0, 0, 99999)); state.shards = Math.round(numOr(d.shards, 0, 0, 3));
    state.ironAxe = !!d.ironAxe; state.furCoat = !!d.furCoat; state.frostAxe = !!d.frostAxe; state.frostArmor = !!d.frostArmor; state.flamethrower = !!d.flamethrower; state.forgeShard = !!d.forgeShard; state.shardAlpha = !!d.shardAlpha; state.wolfCloak = !!d.wolfCloak; state.bearCloak = !!d.bearCloak; state.goldfishCharm = !!d.goldfishCharm; state.reviveUsed = !!d.reviveUsed; state.mode = (d.mode === 'expedition' || d.mode === 'daily') ? d.mode : 'full'; state.siegeDay = state.mode === 'expedition' ? 10 : 30; state.weatherShift = Math.round(numOr(d.weatherShift, 0, 0, 5)); state.dailyDate = typeof d.dailyDate === 'string' ? d.dailyDate.slice(0, 10) : ''; state.diff = state.mode === 'daily' ? 'standard' : (DIFFS[d.diff] ? d.diff : 'standard'); state.coop = !!d.coop; state.duskDay = 0; state.warmth = Math.min(state.warmth, maxWarmth());
    state.fireLevel = Math.round(numOr(d.fireLevel, 1, 1, 5)); state.fuel = numOr(d.fuel, 62, 0, FIRE_MAX[state.fireLevel]); state.fireLit = d.fireLit !== false;
    state.thawed = !!d.thawed; state.branThawed = !!d.branThawed; state.lyraThawed = !!d.lyraThawed;
    if (state.thawed) { crystal.visible = false; mitts.root.visible = true; mitts.x = crystal.position.x; mitts.z = crystal.position.z; mitts.root.position.set(mitts.x, terrainH(mitts.x, mitts.z), mitts.z); mitts.face = 0; mitts.state = 'seek'; mitts.target = null; mitts.idleT = 2; }
    if (state.branThawed) { branCrystal.group.visible = false; thawCompanion(bran, BRAN_SPOT); bran.state = 'mine'; bran.target = null; bran.swingT = 0; }
    if (state.lyraThawed) { lyraCrystal.group.visible = false; thawCompanion(lyra, LYRA_SPOT); lyra.shootCd = 0.8; lyra.shooting = 0; }
    if (d.shrineClaimed) applyShrineClaimed();
    if (Array.isArray(d.buildings)) { for (var i = 0; i < d.buildings.length && buildings.length < 30; i++) { var s = d.buildings[i]; if (!s || !ITEMS[s.t] || ITEMS[s.t].up) continue; var bx = numOr(s.x, null, -(WORLD_R - 2), WORLD_R - 2), bz = numOr(s.z, null, -(WORLD_R - 2), WORLD_R - 2); if (bx == null || bz == null) continue; if (ITEMS[s.t].max && countBuildings(s.t) >= ITEMS[s.t].max) continue; var nb = addBuilding(s.t, bx, bz); nb.rot = numOr(s.r, nb.rot, -100, 100); nb.mesh.rotation.y = nb.rot; if (nb.fuel !== undefined) nb.fuel = numOr(s.f, nb.fuel, 0, 100); nb.hp = numOr(s.hp, nb.maxHp, 1, nb.maxHp); } }
    player.x = numOr(d.px, 0, -(WORLD_R - 1.2), WORLD_R - 1.2); player.z = numOr(d.pz, 5.2, -(WORLD_R - 1.2), WORLD_R - 1.2); player.yaw = numOr(d.pyaw, Math.PI, -100, 100);
    var pr = Math.hypot(player.x, player.z), plim = WORLD_R - 1.2; if (pr > plim) { player.x *= plim / pr; player.z *= plim / pr; }
    player.zone = zoneAt(player.x, player.z).id; player.zoneCd = 0; player.y = terrainH(player.x, player.z); dude.root.position.set(player.x, player.y, player.z); dude.root.rotation.y = player.yaw; initCoop2(); placeCoop2(); refreshCoopUI(); refreshHintsText(); if (Array.isArray(d.poiUsed)) for (var pu = 0; pu < d.poiUsed.length; pu++) markSpotUsed(d.poiUsed[pu]); refreshWeaponUI();
    state.victory = !!d.victory; state.endless = !!state.victory && !!d.endless; state.siege = false; state.siegeStarted = state.victory; state.bloodMoon = false; state.bloodClass = false; state.weather = ''; state.blizzard = false; state.aurora = false;
    var isN = state.tod >= DAY_LEN; state.isNight = isN; state.wasNight = isN; // set before updateClock(0) so no night-transition toasts fire
    updateClock(0); state.wasNight = state.isNight;
    if (!state.victory && (d.siege || (state.day >= state.siegeDay && state.isNight))) startFinalSiege('restore', true); // re-arm an interrupted Final Siege
    bmSpawned = 0; spawnT = 1.5; warnT = 5; clearing.scale.set(clearRadius(), 1, clearRadius()); camI = 0; camSnap = true; camLook.set(player.x, 1.1, player.z); shake = 0; joy.x = 0; joy.y = 0;
    updateHUD(); renderBuild();
    return true;
  }
  function resetGame() {
    state.started = false; state.over = false; state.paused = false; state.clock = 8; state.tod = 8; state.isNight = false; state.wasNight = false; state.bloodMoon = false; state.bloodClass = false; state.blizzard = false; state.aurora = false; state.weather = 'clear'; doc.body.classList.remove('blood-moon-active'); state.day = 1; state.hp = 100; state.warmth = 100; state.hunger = 100; state.wood = 0; state.stone = 0; state.meat = 0; state.cooked = 0; state.bait = 1; state.goldfish = 0; state.fur = 0; state.bone = 0; state.antler = 0; state.fang = 0; state.weapon = ''; state.weapons = {}; state.questIdx = 0; state.ctr = { hunt: 0, golem: 0, elites: {}, disc: 0, caches: 0, spring: 0, alpha: 0 }; state.guards = {}; state.auroraBlessing = false; state.springNear = false; state.wolfCloak = false; state.bearCloak = false; state.coop = (typeof selectedCoop === 'boolean') ? selectedCoop : false; state.tutStep = 0; state.tutMove = 0; state.tutWood = 0; state.tutStoke = 0; state.iron = 0; state.crystal = 0; state.shards = 0; state.ironAxe = false; state.furCoat = false; state.frostAxe = false; state.frostArmor = false; state.flamethrower = false; state.forgeShard = false; state.shardAlpha = false; state.goldfishCharm = false; state.reviveUsed = false; state.duskDay = 0; state.mode = (typeof selectedMode === 'string' && (selectedMode === 'expedition' || selectedMode === 'daily')) ? selectedMode : 'full'; state.siegeDay = state.mode === 'expedition' ? 10 : 30; state.weatherShift = state.mode === 'daily' ? (todayDoy() % 6) : 0; state.dailyDate = state.mode === 'daily' ? todayKey() : ''; state.diff = state.mode === 'daily' ? 'standard' : ((typeof selectedDiff === 'string' && DIFFS[selectedDiff]) ? selectedDiff : 'standard'); state.fireLevel = 1; state.fuel = 62; state.fireLit = true; state.thawed = false; state.branThawed = false; state.lyraThawed = false; state.iframe = 0; state.target = null; state.targetKind = ''; state.victory = false; state.endless = false; state.siege = false; state.siegeStarted = false; snow.visible = true; saveT = SAVE_INTERVAL; while (entities.length) { var e0 = entities.pop(); if (e0.novaRing) scene.remove(e0.novaRing); scene.remove(e0.model.root); } while (buildings.length) scene.remove(buildings.pop().mesh); while (arrows.length) scene.remove(arrows.pop().g); while (lootDrops.length) scene.remove(lootDrops.pop().m); supplyDrop.active = false; supplyDrop.group.visible = false; trader.active = false; trader.group.visible = false;
    trees.forEach(function (t) { if (t.blocked) { t.alive = false; t.group.visible = false; return; } t.alive = true; t.hp = 3; t.barTimer = 0; t.regrow = 0; t.shake = 0; t.grow = 1; t.falling = 0; t.group.visible = true; t.group.scale.setScalar(t.baseS); t.group.rotation.x = 0; t.group.rotation.z = 0; }); rocks.forEach(function (r) { if (r.blocked) { r.alive = false; r.group.visible = false; return; } r.alive = true; r.hp = 4; r.barTimer = 0; r.regrow = 0; r.shake = 0; r.grow = 1; r.group.visible = true; r.group.scale.setScalar(r.baseS); r.group.rotation.x = 0; r.group.rotation.z = 0; }); crystal.visible = true; crystal.rotation.y = 0; mitts.root.visible = false; mitts.state = 'idle'; mitts.carry = 0; mitts.x = 0; mitts.z = 0; mitts.target = null; mitts.face = 0; mitts.swing = 0; player.x = 0; player.z = 5.2; player.y = terrainH(0, 5.2); player.yaw = Math.PI; player.swing = 0; player.chopCd = 0; player.anim = 0; player.zone = 1; player.zoneCd = 0; dude.root.position.set(player.x, player.y, player.z); dude.root.rotation.y = player.yaw;
    nodes.forEach(function (n) { n.alive = true; n.hp = n.maxHp; n.barTimer = 0; n.regrow = 0; n.shake = 0; n.grow = 1; n.group.visible = true; n.group.scale.setScalar(n.baseS); n.group.rotation.x = 0; n.group.rotation.z = 0; n.group.rotation.y = n.baseRot; });
    resetShrine(); resetPoiSpots(); refreshWeaponUI();
    branCrystal.group.visible = true; branCrystal.group.rotation.y = 0; branCrystal.core.position.y = 1.35; lyraCrystal.group.visible = true; lyraCrystal.group.rotation.y = 0; lyraCrystal.core.position.y = 1.35;
    bran.root.visible = false; bran.x = BRAN_SPOT.x; bran.z = BRAN_SPOT.z; bran.face = 0; bran.target = null; bran.swingT = 0; bran.anim = 0;
    lyra.root.visible = false; lyra.x = LYRA_SPOT.x; lyra.z = LYRA_SPOT.z; lyra.face = 0; lyra.shootCd = 1.2; lyra.shooting = 0; lyra.anim = 0;
    bmSpawned = 0; spawnT = 1.5; warnT = 5; rippleAnim = 0; clearing.scale.set(clearRadius(), 1, clearRadius()); camI = 0; camSnap = true; camLook.set(player.x, 1.1, player.z); shake = 0; joy.x = 0; joy.y = 0;
    for (var i = 0; i < 5; i++) spawnEntity('rabbit'); spawnEntity('bear'); populateWildlife();
    sprintToggle = false; syncSprintBtn(); joyEnd(); closeAllSheets();
    doc.body.classList.remove('playing', 'paused');
    var pb = $('btn-pause'); if (pb) { pb.classList.remove('paused'); pb.setAttribute('aria-pressed', 'false'); pb.title = 'Pause (Esc)'; }
    if (menuOverlay) menuOverlay.classList.remove('hidden', 'is-death', 'is-victory');
    setText('menu-title', 'Winter Survival'); setText('menu-title-sub', 'Frostwilds 3D');
    var mk2 = doc.querySelector('.menu-kicker'); if (mk2) mk2.textContent = T('A cozy survival game · 1,520 m Frostwilds');
    setText('menu-subtitle', T('Keep the campfire alive, thaw Mitts, hunt deer, boar and fox across the huge 1,520 m snowbound Frostwilds, forge bone weapons, build your camp and outlast the cold — and the Blood Moon.'));
    var gs = $('gameover-stats'); if (gs) gs.innerHTML = '';
    var eb = $('btn-endless-game'); if (eb) { eb.classList.add('hidden'); eb.style.display = 'none'; }
    var rb = $('btn-restart-game'); if (rb) { rb.classList.add('hidden'); rb.style.display = 'none'; }
    var rv0 = $('revive-row'); if (rv0) rv0.classList.add('hidden');
    refreshDiffPicker(); refreshModePicker(); initCoop2(); placeCoop2(); refreshCoopUI(); refreshHintsText();
    if (menuOverlay) menuOverlay.scrollTop = 0;
    var shbR = $('btn-share-result'); if (shbR) { shbR.classList.add('hidden'); shbR.style.display = 'none'; }
    refreshContinueButton(); refreshPromptUI(''); promptTxt = '';
    doc.body.classList.remove('banner-on'); var bnEl = $('banner'); if (bnEl) bnEl.className = '';
    clearWorldFx(); updateHUD(); renderBuild();
  }
  function clearBanner() { if (bannerTO) { clearTimeout(bannerTO); bannerTO = null; } doc.body.classList.remove('banner-on'); var el = $('banner'); if (el) el.className = ''; }
    function startGame(reset) {
    audioResume(); closeAllSheets();
    if (reset) { resetGame(); clearSave(); if (profile) { profile.records.runs = (profile.records.runs || 0) + 1; saveProfile(); } } else if (!loadGame()) resetGame(); // Continue restores the dvw_3d_save_v2 snapshot cleanly
    state.started = true; state.over = false; state.paused = false; sprintToggle = false; syncSprintBtn(); keys = {}; joyEnd(); refreshPromptUI(''); promptTxt = '';
    clearWorldFx(); if (menuOverlay) { menuOverlay.classList.add('hidden'); menuOverlay.classList.remove('is-death', 'is-victory'); }
    doc.body.classList.add('playing'); doc.body.classList.remove('paused');
    var pb = $('btn-pause'); if (pb) { pb.classList.remove('paused'); pb.setAttribute('aria-pressed', 'false'); pb.title = 'Pause (Esc)'; }
    if (doc.activeElement && doc.activeElement.blur) doc.activeElement.blur(); saveT = SAVE_INTERVAL;
    if (reset) { toast('Keep the campfire alive. Survive the winter!', 'success'); saveGame(true); if (state.mode === 'expedition') showBanner('Expedition · 10 Days', 'Short Winter', 'The Final Siege arrives on Night 10 — prepare fast!', 'quest'); else if (state.mode === 'daily') { var fb = ((3 - state.weatherShift) % 6 + 6) % 6 || 6; showBanner('Daily Sprint · ' + state.dailyDate, 'Weather Shift +' + state.weatherShift, 'Blood Moon falls on Night ' + fb + ' — Standard rules, race the clock!', 'quest'); } else showBanner('Day 1 · Camp Clearing', 'Winter Survival', 'Explore the 1,520 m Frostwilds and keep the campfire alive.', 'quest'); }
    if (reset) { if (state.coop) { showBanner('2P Co-op', 'Second Survivor', 'Arrow keys move player 2 · shared fire, pantry and gear.', 'quest'); if (profile) { profile.stats.coopRuns = (profile.stats.coopRuns || 0) + 1; saveProfile(); } } startTutorialIfNeeded(); }
    else { toast(state.victory ? 'Golden sunrise restored — Day ' + state.day + '.' : 'Welcome back! Day ' + state.day + ' restored.', 'success'); showBanner('Day ' + state.day, 'Welcome Back, Survivor', state.victory ? 'The golden sunrise still holds over the Frostwilds.' : 'Your campfire is still burning — pick up where you left off.', 'quest'); }
    updateHUD(); renderBuild();
  }
  function gameOver() {
    if (state.over) return;
    state.over = true; state.started = false; state.paused = false; state.hp = 0; closeAllSheets(); clearBanner(); clearWorldFx(); keys = {}; joyEnd(); refreshPromptUI('');
    doc.body.classList.remove('playing', 'paused');
    if (menuOverlay) { menuOverlay.classList.remove('hidden', 'is-victory'); menuOverlay.classList.add('is-death'); }
    setText('menu-title', T('The Cold Won')); setText('menu-title-sub', T('The Long Night'));
    var k = doc.querySelector('.menu-kicker'); if (k) k.textContent = T('Dude froze in the snow');
    setText('menu-subtitle', trDyn('The campfire could not hold back the Frostwilds. Gather wood faster, thaw Mitts early and keep a warm fire between expeditions — winter is patient, but so are you.'));
    var st = $('gameover-stats'); if (st) st.innerHTML = '<span>Survived to <strong>Day ' + state.day + '</strong></span><span>Campfire <strong>Lv ' + state.fireLevel + '</strong></span><span><strong>' + buildings.length + '</strong> buildings standing</span>';
    var eb = $('btn-endless-game'); if (eb) { eb.classList.add('hidden'); eb.style.display = 'none'; }
    var rb = $('btn-restart-game'); if (rb) { rb.classList.add('hidden'); rb.style.display = 'none'; }
    refreshContinueButton(); // shows Continue whenever a save exists, and labels the primary button "Play Again"
    if (profile) { profile.records.deaths = (profile.records.deaths || 0) + 1; saveProfile(); }
    var rv = $('revive-row'); if (rv) rv.classList.toggle('hidden', !!state.reviveUsed);
    var shb0 = $('btn-share-result'); if (shb0) { shb0.classList.add('hidden'); shb0.style.display = 'none'; }
    toast('Dude has fallen to the winter...', 'error'); sfx.howl(0.85);
  }
  function showVictory() {
    closeAllSheets(); clearBanner(); keys = {}; joyEnd(); refreshPromptUI('');
    doc.body.classList.remove('playing', 'paused');
    if (!menuOverlay) return; menuOverlay.classList.remove('hidden', 'is-death'); menuOverlay.classList.add('is-victory');
    setText('menu-title', T('Victory!')); setText('menu-title-sub', T('Golden Sunrise'));
    var k = doc.querySelector('.menu-kicker'); if (k) k.textContent = T('The Frost Monarch is defeated');
    setText('menu-subtitle', trDyn('The endless winter breaks and a golden sunrise floods the valley. Dude, Mitts, Bran and Lyra have outlasted Day ' + state.siegeDay + '!'));
    var st = $('gameover-stats');
    if (st) {
      var comps = (state.thawed ? 1 : 0) + (state.branThawed ? 1 : 0) + (state.lyraThawed ? 1 : 0), gear = [state.frostAxe ? 'Frost Axe' : state.ironAxe ? 'Iron Axe' : null, state.frostArmor ? 'Frost Armor' : state.furCoat ? 'Fur Coat' : null].filter(Boolean).join(' + ') || 'Basic gear';
      st.innerHTML = '<span>Victory on <strong>Day ' + state.day + '</strong></span><span>Campfire <strong>Lv ' + state.fireLevel + '</strong></span><span><strong>' + state.shards + '/3</strong> Sun Shards</span><span><strong>' + buildings.length + '</strong> buildings standing</span><span><strong>' + comps + '/3</strong> companions</span><span>' + gear + '</span><span><strong>' + achCount() + '/' + ACHIEVEMENTS.length + '</strong> trophies</span><span><strong>' + T(state.mode === 'expedition' ? 'Expedition' : state.mode === 'daily' ? 'Daily Sprint' : 'Full Winter') + '</strong> · ' + T(diff().name) + '</span>';
    }
    var cont = $('btn-continue-game'); if (cont) { cont.classList.add('hidden'); cont.style.display = 'none'; }
    var sb = $('btn-start-game'); if (sb) { sb.classList.add('hidden'); sb.style.display = 'none'; }
    var eb = $('btn-endless-game'); if (eb) { eb.classList.remove('hidden'); eb.style.display = ''; }
    var rb = $('btn-restart-game'); if (rb) { rb.classList.remove('hidden'); rb.style.display = ''; }
    var rv2 = $('revive-row'); if (rv2) rv2.classList.add('hidden');
    var shb = $('btn-share-result'); if (shb) { shb.classList.remove('hidden'); shb.style.display = ''; }
    if (doc.activeElement && doc.activeElement.blur) doc.activeElement.blur();
  }
  function continueEndless() {
    audioResume(); if (!state.victory) return;
    state.endless = true; state.started = true; state.over = false; state.paused = false; state.hp = Math.max(1, state.hp);
    if (menuOverlay) { menuOverlay.classList.add('hidden'); menuOverlay.classList.remove('is-death', 'is-victory'); }
    doc.body.classList.add('playing'); doc.body.classList.remove('paused');
    clearWorldFx(); keys = {}; joyEnd(); refreshPromptUI(''); updateHUD(); renderBuild(); saveT = SAVE_INTERVAL;
    showBanner('Endless Mode', 'Winter Is Broken', 'Keep building, exploring and surviving past Day 30.', 'quest');
    toast('Continue Endless — winter is broken, keep playing past Day 30!', 'success');
    saveGame(true);
  }
  function onResize() { if (joy.active) joyEnd(); var w = window.innerWidth, h = window.innerHeight; if (typeof autoPortrait === 'function') autoPortrait(); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); renderer.setPixelRatio(qualityPR()); renderer.setSize(w, h); }
  window.addEventListener('resize', onResize); window.addEventListener('orientationchange', function () { setTimeout(onResize, 120); });

  // 3D Loot Magnet, Flamethrower, Supply Drops, Wandering Trader & Circular Radar Minimap
  var lootDrops = [], lootGeo = new THREE.DodecahedronGeometry(0.22, 0);
  var LOOT_COLS = { wood: 0x9b5a28, stone: 0x7c8ca0, iron: 0x78b0e8, crystal: 0x3ef0ff, meat: 0xe85a50, fur: 0xd9a066 };
  function spawnLootDrop(x, z, type, count) {
    var n = Math.min(4, Math.max(1, count || 1));
    for (var i = 0; i < n && lootDrops.length < 40; i++) {
      var m = new THREE.Mesh(lootGeo, mat(LOOT_COLS[type] || 0xffd84a, { flatShading: true, emissive: type === 'crystal' ? 0x1a7a99 : 0x000000, emissiveIntensity: type === 'crystal' ? 0.55 : 0 }));
      var a = Math.random() * TAU, sp = 1.6 + Math.random() * 1.8;
      m.position.set(x, terrainH(x, z) + 0.75, z); m.scale.setScalar(0.8 + Math.random() * 0.35);
      scene.add(m);
      lootDrops.push({ m: m, vx: Math.cos(a) * sp, vy: 4.2 + Math.random() * 1.8, vz: Math.sin(a) * sp, age: 0, gy: terrainH(x, z) });
    }
  }
  function updateLootDrops(dt) {
    for (var i = lootDrops.length - 1; i >= 0; i--) {
      var d = lootDrops[i]; d.age += dt;
      d.m.rotation.y += dt * 5; d.m.rotation.x += dt * 3;
      if (d.age < 0.34) {
        d.vy -= 15 * dt;
        d.m.position.x += d.vx * dt; d.m.position.y = Math.max((d.gy || 0) + 0.2, d.m.position.y + d.vy * dt); d.m.position.z += d.vz * dt;
      } else {
        var tx = player.x, ty = (player.y || 0) + 1.15, tz = player.z;
        var dx = tx - d.m.position.x, dy = ty - d.m.position.y, dz = tz - d.m.position.z, dist = Math.hypot(dx, dy, dz);
        var step = (10 + d.age * 14) * dt;
        if (dist <= step + 0.35 || d.age > 2.2) {
          scene.remove(d.m); lootDrops.splice(i, 1); continue;
        }
        d.m.position.x += dx / dist * step; d.m.position.y += dy / dist * step; d.m.position.z += dz / dist * step;
      }
    }
  }

  var flameCd = 0;
  function updateFlamethrower(dt) {
    if (!state.flamethrower || !state.started || state.over || state.paused) return;
    flameCd -= dt; if (flameCd > 0) return;
    var targets = [], fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
    for (var i = 0; i < entities.length; i++) {
      var e = entities[i]; if (e.dead || !e.hostile) continue;
      var dx = e.x - player.x, dz = e.z - player.z, dist = Math.hypot(dx, dz);
      if (dist <= 7.5) {
        var dot = (dx * fx + dz * fz) / (dist || 1);
        if (dot > 0.32 || dist < 3.6) targets.push(e);
      }
    }
    if (!targets.length) return;
    flameCd = 0.22;
    state.warmth = Math.min(maxWarmth(), state.warmth + 0.9);
    for (var p = 0; p < 3; p++) {
      var ang = player.yaw + (Math.random() - 0.5) * 0.45, spd = 8.5 + Math.random() * 4;
      spawnPuff(player.x + fx * 0.9, (player.y || 0) + 1.25, player.z + fz * 0.9, p === 0 ? 0xffe44d : 0xff621a, 0.45, 1.35, 0.4, 0.38, 0.9, Math.sin(ang) * spd, Math.cos(ang) * spd);
    }
    for (var j = 0; j < targets.length; j++) hitEnemy(targets[j], 15, 'fireball');
  }

  // Golden Supply Drop (every even day in Zone 2/3)
  var supplyDrop = { active: false, x: 0, z: 0, group: new THREE.Group() };
  (function initSupplyDrop() {
    var g = supplyDrop.group; g.visible = false;
    var crate = box(1.25, 1.05, 1.25, mat(0xd89028, { flatShading: true })); crate.position.y = 0.55; g.add(crate);
    var band = box(1.32, 0.22, 1.32, mat(0xffd84a, { metalness: 0.7, roughness: 0.3 })); band.position.y = 0.55; g.add(band);
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.65, 18, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    beam.position.y = 9.2; g.add(beam);
    g.add(contactShadow(1.1));
    scene.add(g);
  })();
  function spawnSupplyDrop() {
    supplyDrop.x = null; supplyDrop.z = null;
    for (var k = 0; k < 48; k++) { var a = Math.random() * TAU, r = ZONE_PINES + 10 + Math.random() * (WORLD_R - ZONE_PINES - 34), sx = Math.cos(a) * r, sz = Math.sin(a) * r; if (blockedSpot(sx, sz, 2)) continue; supplyDrop.x = sx; supplyDrop.z = sz; break; }
    if (supplyDrop.x == null) { supplyDrop.x = 210; supplyDrop.z = 130; }
    supplyDrop.active = true; supplyDrop.group.position.set(supplyDrop.x, terrainH(supplyDrop.x, supplyDrop.z), supplyDrop.z); supplyDrop.group.visible = true;
    toast('A Golden Supply Drop landed in the Frostwilds! Check the radar minimap.', 'success'); sfx.shard();
  }
  function claimSupplyDrop() {
    if (!supplyDrop.active) return;
    supplyDrop.active = false; supplyDrop.group.visible = false;
    state.wood += 8; state.stone += 6; state.iron += 3; state.crystal += 2; state.cooked += 2;
    spawnLootDrop(supplyDrop.x, supplyDrop.z, 'wood', 2); spawnLootDrop(supplyDrop.x, supplyDrop.z, 'iron', 2); spawnLootDrop(supplyDrop.x, supplyDrop.z, 'crystal', 2);
    spawnFloatText(supplyDrop.x, terrainH(supplyDrop.x, supplyDrop.z) + 2.5, supplyDrop.z, '+Supply Crate!', 'dmg-shard');
    sfx.shard(); toast('Supply Drop opened: +8 Wood, +6 Stone, +3 Iron, +2 Crystal, +2 Cooked Meat!', 'success');
    updateHUD(); renderBuild(); saveGame();
  }

  // Wandering Trader (visits near camp on even days during daytime)
  var trader = { active: false, x: -7.4, z: 4.8, group: new THREE.Group() };
  (function initTrader() {
    var g = trader.group; g.visible = false; g.position.set(trader.x, terrainH(trader.x, trader.z), trader.z); g.rotation.y = 0.7;
    var coat = cone(0.46, 1.25, mat(0x6b2fa0, { flatShading: true }), 8); coat.position.y = 0.65; g.add(coat);
    var head = sph(0.28, mat(0xf6c9a2, { flatShading: true }), 8, 6); head.position.y = 1.48; g.add(head);
    var hat = cone(0.36, 0.45, mat(0xe8a832, { flatShading: true }), 8); hat.position.y = 1.82; g.add(hat);
    var pack = box(0.52, 0.62, 0.36, mat(0x7c4a22, { flatShading: true })); pack.position.set(0, 0.95, -0.36); g.add(pack);
    var lant = sph(0.14, basic(0xffe066), 8, 6); lant.position.set(0.48, 1.15, 0.25); g.add(lant);
    var tl = new THREE.PointLight(0xffcb5c, 1.3, 8, 2); tl.position.set(0.48, 1.25, 0.25); g.add(tl);
    g.add(contactShadow(0.75));
    scene.add(g);
  })();
  function updateTraderVisibility() {
    var show = state.started && !state.over && !state.isNight && state.day >= 2 && state.day % 2 === 0;
    if (show && !trader.active) toast('The Wandering Trader arrived near camp! Trade meat for Iron & Crystal.', 'success');
    trader.active = show; trader.group.visible = show;
  }

  // Circular Radar Minimap — player-centred, 118 m range, with edge-clamped pips for distant landmarks
  var mmCanvas = $('minimap-canvas'), mmCtx = mmCanvas ? mmCanvas.getContext('2d') : null, MM_RANGE = 118;
  function updateMinimap() {
    if (!mmCtx) return;
    var w = mmCanvas.width, h = mmCanvas.height, cx = w / 2, cy = h / 2, R = w / 2 - 3, sc = R / MM_RANGE, px = player.x, pz = player.z;
    function mx(wx) { return cx + (wx - px) * sc; } function my(wz) { return cy + (wz - pz) * sc; }
    mmCtx.clearRect(0, 0, w, h);
    mmCtx.save();
    mmCtx.beginPath(); mmCtx.arc(cx, cy, R, 0, TAU); mmCtx.clip();
    var zc = zoneAt(px, pz);
    mmCtx.fillStyle = state.isNight ? 'rgba(8,18,34,0.94)' : (zc.id === 5 ? 'rgba(36,24,74,0.92)' : zc.id === 4 ? 'rgba(26,50,48,0.92)' : zc.id === 3 ? 'rgba(28,24,56,0.9)' : zc.id === 2 ? 'rgba(14,36,62,0.9)' : 'rgba(20,44,64,0.88)');
    mmCtx.fillRect(0, 0, w, h);
    mmCtx.strokeStyle = 'rgba(160,210,255,0.14)'; mmCtx.lineWidth = 1;
    for (var rg = 1; rg <= 3; rg++) { mmCtx.beginPath(); mmCtx.arc(cx, cy, R * rg / 3, 0, TAU); mmCtx.stroke(); }
    // zone borders (circles centred on the camp, clipped by the radar circle)
    mmCtx.lineWidth = 1.6; mmCtx.strokeStyle = 'rgba(143,200,255,0.5)'; mmCtx.beginPath(); mmCtx.arc(mx(0), my(0), ZONE_PINES * sc, 0, TAU); mmCtx.stroke();
    mmCtx.strokeStyle = 'rgba(183,162,255,0.5)'; mmCtx.beginPath(); mmCtx.arc(mx(0), my(0), ZONE_RUINS * sc, 0, TAU); mmCtx.stroke();
    mmCtx.strokeStyle = 'rgba(255,208,138,0.45)'; mmCtx.beginPath(); mmCtx.arc(mx(0), my(0), ZONE_BONEFIELDS * sc, 0, TAU); mmCtx.stroke();
    mmCtx.strokeStyle = 'rgba(181,140,255,0.5)'; mmCtx.beginPath(); mmCtx.arc(mx(0), my(0), ZONE_GLACIER * sc, 0, TAU); mmCtx.stroke();
    if (Math.hypot(px, pz) > WORLD_R - MM_RANGE + 4) { mmCtx.strokeStyle = 'rgba(255,255,255,0.4)'; mmCtx.lineWidth = 2.4; mmCtx.beginPath(); mmCtx.arc(mx(0), my(0), WORLD_R * sc, 0, TAU); mmCtx.stroke(); }
    // festival groves glow softly gold
    for (var fi = 0; fi < FESTIVALS.length; fi++) { mmCtx.fillStyle = 'rgba(255,196,106,0.18)'; mmCtx.beginPath(); mmCtx.arc(mx(FESTIVALS[fi].x), my(FESTIVALS[fi].z), 13 * sc, 0, TAU); mmCtx.fill(); }
    // pond
    mmCtx.fillStyle = 'rgba(100,195,240,0.62)'; mmCtx.beginPath(); mmCtx.arc(mx(POND.x), my(POND.z), Math.max(3, POND.r * sc), 0, TAU); mmCtx.fill();
    // snow hills, igloos & big props
    mmCtx.fillStyle = 'rgba(210,228,248,0.15)';
    for (var si = 0; si < solidProps.length; si++) { var sp = solidProps[si], sx = mx(sp.x), sy = my(sp.z); if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) continue; mmCtx.beginPath(); mmCtx.arc(sx, sy, Math.max(2, sp.r * sc), 0, TAU); mmCtx.fill(); }
    function pip(wx, wz, col, sz, diamond) {
      var dx = (wx - px) * sc, dz = (wz - pz) * sc, d = Math.hypot(dx, dz), lim = R - 5;
      if (d > lim) { dx *= lim / d; dz *= lim / d; }
      var x = cx + dx, y = cy + dz; mmCtx.fillStyle = col;
      if (diamond) { mmCtx.beginPath(); mmCtx.moveTo(x, y - sz); mmCtx.lineTo(x + sz, y); mmCtx.lineTo(x, y + sz); mmCtx.lineTo(x - sz, y); mmCtx.closePath(); mmCtx.fill(); }
      else { mmCtx.beginPath(); mmCtx.arc(x, y, sz, 0, TAU); mmCtx.fill(); }
    }
    var pulse = 0.65 + 0.35 * Math.sin(state.t * 5);
    pip(0, 0, state.fireLit ? '#ff9d3b' : '#77859a', 3.8, false);
    for (var i = 0; i < buildings.length; i++) { var b = buildings[i]; mmCtx.fillStyle = b.type === 'sun_beacon' ? '#ffe055' : b.type === 'forge' ? '#ff7040' : b.type === 'flame_tower' ? '#ff8e30' : '#b8d4f0'; var bx = mx(b.x), byy = my(b.z); if (bx > -6 && bx < w + 6 && byy > -6 && byy < h + 6) mmCtx.fillRect(bx - 1.8, byy - 1.8, 3.6, 3.6); }
    // companions & landmarks (clamped to the bezel when out of radar range)
    if (!state.thawed) pip(crystal.position.x, crystal.position.z, 'rgba(90,235,255,' + pulse + ')', 4.2, true); else pip(mitts.x, mitts.z, '#5ef2a8', 2.8, false);
    if (!state.branThawed) pip(BRAN_SPOT.x, BRAN_SPOT.z, 'rgba(90,235,255,' + pulse + ')', 4.2, true); else pip(bran.x, bran.z, '#5ef2a8', 2.8, false);
    if (!state.lyraThawed) pip(LYRA_SPOT.x, LYRA_SPOT.z, 'rgba(90,235,255,' + pulse + ')', 4.2, true); else pip(lyra.x, lyra.z, '#5ef2a8', 2.8, false);
    if (!shrine.claimed) pip(shrine.x, shrine.z, 'rgba(255,216,74,' + pulse + ')', 4.8, true);
    for (var ppi = 0; ppi < POIS.length; ppi++) { var ppo = POIS[ppi]; if (ppo.type === 'shrine' || !poiKnown(ppo)) continue; pip(ppo.x, ppo.z, ppo.color || '#ffffff', ppo.major ? 4.2 : 2.9, !!ppo.major); }
    if (supplyDrop.active) pip(supplyDrop.x, supplyDrop.z, '#ffe45e', 4.4, true);
    if (trader.active) pip(trader.x, trader.z, '#d088ff', 3.2, false);
    // wildlife dots & hostile blips
    for (var ei = 0; ei < entities.length; ei++) {
      var e = entities[ei]; if (e.dead) continue; var ex = mx(e.x), ey = my(e.z); if (ex < -6 || ex > w + 6 || ey < -6 || ey > h + 6) continue;
      if (e.hostile) { mmCtx.fillStyle = e.boss ? '#ff2a4a' : '#ff5a52'; mmCtx.beginPath(); mmCtx.arc(ex, ey, e.boss ? 4.2 : 2.5, 0, TAU); mmCtx.fill(); }
      else if (e.kind === 'deer' || e.kind === 'boar') { mmCtx.fillStyle = 'rgba(180,240,200,0.8)'; mmCtx.beginPath(); mmCtx.arc(ex, ey, 2, 0, TAU); mmCtx.fill(); }
    }
    // player arrow at the centre
    mmCtx.save(); mmCtx.translate(cx, cy); mmCtx.rotate(Math.atan2(Math.sin(player.yaw), Math.cos(player.yaw)));
    mmCtx.fillStyle = '#ffffff'; mmCtx.beginPath(); mmCtx.moveTo(0, 6); mmCtx.lineTo(-4, -4); mmCtx.lineTo(4, -4); mmCtx.closePath(); mmCtx.fill();
    mmCtx.restore();
    mmCtx.restore();
    mmCtx.strokeStyle = 'rgba(160,210,255,0.35)'; mmCtx.lineWidth = 1; mmCtx.beginPath(); mmCtx.arc(cx, cy, R, 0, TAU); mmCtx.stroke();
    mmCtx.fillStyle = '#cfe6ff'; mmCtx.font = 'bold 10px system-ui, sans-serif'; mmCtx.textAlign = 'center'; mmCtx.textBaseline = 'middle'; mmCtx.fillText('N', cx, 8);
  }

  var lastT = 0, hudT = 0, promptTxt = '';
  function stepGame(dt) {
    state.t += dt;
    var frozen = state.paused || sheetOpen();
    if (state.started && !state.over && !frozen) { decayBarTimers(dt); updateClock(dt); updatePlayer(dt); updateCoop2(dt); updateFlamethrower(dt); updateMitts(dt); updateBran(dt); updateLyra(dt); updateSurvival(dt); manageSpawns(dt); saveT -= dt; if (saveT <= 0) { saveT = SAVE_INTERVAL; saveGame(); } }
    updateSky(); updateFire(dt); updateSnow(dt); updateSkin(dt);
    if (!frozen) { updateEntities(dt); updateBuildings(dt); updateArrows(dt); updateNature(dt); updateLootDrops(dt); updateBobMixers(dt); updateSprings(dt); if (supplyDrop.active) supplyDrop.group.rotation.y += dt * 0.9; }
    if (state.started && !state.over && !frozen) updateExploration(dt);
    var prompt = (state.started && !state.over && !frozen) ? (getInteract() || { label: '' }).label : '';
    if (prompt !== promptTxt) { promptTxt = prompt; refreshPromptUI(prompt); }
    hudT -= dt; if (hudT <= 0) { hudT = 0.1; updateHUD(); updateTraderVisibility(); updateMinimap(); }
    updateCamera(dt); camera.updateMatrixWorld(); updateWorldFx(dt); renderer.render(scene, camera);
  }
  function frame(now) {
    requestAnimationFrame(frame); var dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000 || 0.016)); lastT = now; stepGame(dt);
  }
  // Small debug/QA hook (used by automated smoke tests; harmless in production)
  window.__dvwDebug = {
    snap: function (type, q) { renderer.render(scene, camera); return renderer.domElement.toDataURL(type || 'image/jpeg', q || 0.86); },
    state: state, player: player, entities: entities, trees: trees, rocks: rocks, nodes: nodes, solidProps: solidProps, buildings: buildings, camera: camera, scene: scene, THREE: THREE, renderer: renderer, sun: sun, hemi: hemi, envMat: envMat, terrainH: terrainH, CAMP_DECOR: CAMP_DECOR, getInteract: getInteract,
    setPlayer: function (x, z) { player.x = x; player.z = z; player.y = terrainH(x, z); dude.root.position.set(x, player.y, z); camSnap = true; camLook.set(x, player.y + 1.1, z); },
    setCam: function (i) { camI = ((i % CAMS.length) + CAMS.length) % CAMS.length; camSnap = true; },
    setTime: function (clock) { state.clock = clock; state.tod = clock % CYCLE; state.isNight = state.tod >= DAY_LEN; state.wasNight = state.isNight; state.day = 1 + Math.floor(clock / CYCLE); },
    tick: function (n, dt) { for (var i = 0; i < (n || 1); i++) stepGame(dt || 0.033); },
    openMap: function () { openMap(); }, closeMap: closeMap, renderMap: renderWorldMap, mapState: function () { return { open: mapOpen(), pct: exploredPct(), discovered: discoveredCount(), reveal: !!ensureProfileMap().revealed, pois: POIS.length, cells: (profile && profile.map && profile.map.cells || '').length }; }, exploreAll: function () { var b = fogBytes(); for (var i = 0; i < b.length; i++) b[i] = 1; fogSave(); }, exploreAt: function (x, z, r) { return revealAt(x, z, r || 46); }, poiList: function () { return POIS; }, spots: function () { return poiSpots; }, useSpot: function (id) { for (var i = 0; i < poiSpots.length; i++) if (poiSpots[i].id === id) { usePoiSpot(poiSpots[i]); return true; } return false; }, quests: function () { return QUESTS.map(function (q, i) { return { i: i, id: q.id, title: q.title }; }); }, weaponList: function () { return WEAPONS; }, equip: function (k) { state.weapon = (k && WEAPONS[k]) ? k : ''; refreshWeaponUI(); updateHUD(); }, world: function () { return { R: WORLD_R, pines: ZONE_PINES, ruins: ZONE_RUINS, bone: ZONE_BONEFIELDS, glacier: ZONE_GLACIER, pois: POIS.length }; }, refreshWeaponUI: refreshWeaponUI, markSpotUsed: markSpotUsed,
    start: function () { startGame(true); }, profileData: function () { return profile; }, checkAchievements: checkAchievements, build: function (k) { tryBuild(k); }, addBuilding: function (t, x, z) { return addBuilding(t, x, z); }, skinState: function () { return skinState; }, coop2: function () { return { x: p2.x, z: p2.z, yaw: p2.yaw, active: p2.active, visible: dude2.root.visible, swing: p2.swing, glb: !!p2.glb, cape: !!p2Cape }; }, lbState: function () { return { top: LB_TOP, loading: LB_LOADING, err: LB_ERR, url: leaderboardUrl() }; }, fetchLB: function () { fetchLeaderboard(); }, pickDiff: function (d) { selectDiff(d); }, pickMode: function (m) { selectMode(m); }, selectCoop: function (on) { selectCoop(on); }, todayKey: todayKey, todayDoy: todayDoy, hitEnemy: hitEnemy, damagePlayer: damagePlayer, gameOver: gameOver, showVictory: showVictory, triggerVictory: triggerVictory, refreshPromptUI: refreshPromptUI,
    give: function (n) { state.wood += n; state.stone += n; state.iron += n; state.crystal += n; },
    spawn: function (kind, x, z) { return spawnEntity(kind, x == null ? player.x + 6 : x, z == null ? player.z : z); },
    info: function () { return { trees: trees.length, rocks: rocks.length, nodes: nodes.length, entities: entities.length, solids: solidProps.length, envReady: envReady, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, x: +player.x.toFixed(1), z: +player.z.toFixed(1), y: +player.y.toFixed(2), zone: zoneAt(player.x, player.z).name, weather: state.weather }; }
  };
  loadProfile(); initQuality(); initOptions(); initSkinObjects(); initWeaponModels();
  onResize(); resetGame(); if ($('menu-overlay')) state.started = false; else startGame(false); loadBobModels(); requestAnimationFrame(frame);
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) { window.addEventListener('load', function () { try { navigator.serviceWorker.register('sw.js').catch(function () { }); } catch (e) { } }); }
})();
