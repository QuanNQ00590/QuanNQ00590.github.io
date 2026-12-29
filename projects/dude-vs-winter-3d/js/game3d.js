/* Dude vs Winter 3D — complete playable storybook survival game. Classic IIFE, expects global THREE (r128). */
(function () {
  'use strict';
  var THREE = window.THREE, doc = document; if (!THREE) { console.error('game3d.js needs global THREE (r128)'); return; } var $ = function (id) { return doc.getElementById(id); }; var TAU = Math.PI * 2, rand = function (a, b) { return a + Math.random() * (b - a); }; var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; }, lerp = function (a, b, t) { return a + (b - a) * t; }; var dist2 = function (ax, az, bx, bz) { var dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; }, deg = function (d) { return d * Math.PI / 180; }; function rng(seed) { return function () { seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var sr = rng(20260127), _mats = {}, OLD_THREE = (parseInt(THREE.REVISION, 10) || 128) < 152;
  function lin(m) { if (OLD_THREE && m) { if (m.color) m.color.convertSRGBToLinear(); if (m.emissive) m.emissive.convertSRGBToLinear(); } return m; } // r128 has no automatic sRGB color management; linearize so it matches newer Three.js
  function mat(c, o) { var k = c + JSON.stringify(o || {}); if (!_mats[k]) _mats[k] = lin(new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.86, metalness: 0.02 }, o || {}))); return _mats[k]; } function basic(c, o) { return lin(new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {}))); } function linColor(c) { return OLD_THREE ? c.convertSRGBToLinear() : c; } function mk(geo, m) { var x = new THREE.Mesh(geo, m instanceof THREE.Material ? m : mat(m)); x.castShadow = true; x.receiveShadow = true; return x; } function box(w, h, d, m) { return mk(new THREE.BoxGeometry(w, h, d), m); } function cyl(rt, rb, h, m, s) { return mk(new THREE.CylinderGeometry(rt, rb, h, s || 8), m); }
  function sph(r, m, ws, hs) { return mk(new THREE.SphereGeometry(r, ws || 10, hs || 8), m); } function cone(r, h, m, s) { return mk(new THREE.ConeGeometry(r, h, s || 8), m); } function at(o, x, y, z) { o.position.set(x, y, z); return o; }

  /* ---------------------------------------------------------------- Renderer, scene, lights, camera */
  var canvas = $('gameCanvas') || doc.querySelector('canvas'); if (!canvas) { canvas = doc.createElement('canvas'); canvas.id = 'gameCanvas'; doc.body.appendChild(canvas); } var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08; var BASE_EXPOSURE = 1.08; if (THREE.SRGBColorSpace && 'outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace; else if (renderer.outputEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
  if ('useLegacyLights' in renderer) renderer.useLegacyLights = true; // keep r128-style light intensities if a newer Three.js is loaded
  var scene = new THREE.Scene(); scene.background = new THREE.Color(0x8fb8dd); scene.fog = new THREE.Fog(0x8fb8dd, 38, 118); var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 230); var hemi = new THREE.HemisphereLight(0xd6e7ff, 0x5a6982, 0.52); scene.add(hemi); var sun = new THREE.DirectionalLight(0xfff0d8, 1.05); sun.castShadow = true; sun.shadow.mapSize.set(window.innerWidth < 800 ? 1024 : 2048, window.innerWidth < 800 ? 1024 : 2048); sun.shadow.camera.left = -28; sun.shadow.camera.right = 28; sun.shadow.camera.top = 28; sun.shadow.camera.bottom = -28; sun.shadow.camera.near = 1; sun.shadow.camera.far = 110; sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; scene.add(sun); scene.add(sun.target);
  // Clash-of-Clans style rim: a subtle cool rim light from behind-left plus a faint warm bounce so chunky silhouettes pop.
  var rim = new THREE.DirectionalLight(0xbfd8ff, 0.44); rim.castShadow = false; rim.position.set(-14, 11, 18); scene.add(rim); scene.add(rim.target);
  var rimWarm = new THREE.DirectionalLight(0xffbf88, 0.17); rimWarm.castShadow = false; rimWarm.position.set(13, 5, -12); scene.add(rimWarm); scene.add(rimWarm.target);
  function glowTex(rgb) { var c = doc.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(' + rgb + ',0.95)'); gr.addColorStop(0.35, 'rgba(' + rgb + ',0.5)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); } var fireGlowTex = glowTex('255,140,50'); function glowSprite(tex, size, op) { var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op == null ? 0.8 : op })); s.scale.set(size, size, 1); return s; }
  // Soft dark contact-shadow discs that ground characters, creatures and buildings against the snow.
  var contactTex = (function () { var c = doc.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 1, 32, 32, 32); gr.addColorStop(0, 'rgba(8,15,28,0.66)'); gr.addColorStop(0.5, 'rgba(8,15,28,0.4)'); gr.addColorStop(0.82, 'rgba(8,15,28,0.12)'); gr.addColorStop(1, 'rgba(8,15,28,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  var contactGeo = new THREE.PlaneGeometry(1, 1); contactGeo.rotateX(-Math.PI / 2);
  var contactMat = lin(new THREE.MeshBasicMaterial({ map: contactTex, color: 0x0a1424, transparent: true, opacity: 0.9, depthWrite: false }));
  function contactShadow(radius, y) { var m = new THREE.Mesh(contactGeo, contactMat); m.scale.set(radius * 2, 1, radius * 2); m.position.y = y == null ? 0.085 : y; m.renderOrder = 1; m.castShadow = false; m.receiveShadow = false; return m; }

  /* ---------------------------------------------------------------- World: terrain, zones, pond, clearing, campfire */
  var WORLD_R = 58, ZONE_PINES = 22, ZONE_RUINS = 40, POND = { x: 12.5, z: 9.5, r: 6.2 };
  var ZONES = [
    { id: 1, name: 'Camp Clearing', icon: '🏕️', cold: 1, maxR: ZONE_PINES },
    { id: 2, name: 'Frozen Pines', icon: '🌲', cold: 1.55, maxR: ZONE_RUINS },
    { id: 3, name: 'Frostpeak Ruins', icon: '🏔️', cold: 2.2, maxR: WORLD_R }
  ];
  function zoneAt(x, z) { var r = Math.sqrt(x * x + z * z); return r < ZONE_PINES ? ZONES[0] : r < ZONE_RUINS ? ZONES[1] : ZONES[2]; }
  function updateZoneBadge() { var z = zoneAt(player.x, player.z), el = $('zone-badge'); if (!el) return; var txt = z.icon + ' ' + z.name + ' · ' + z.cold + 'x'; if (el.textContent !== txt) el.textContent = txt; var cls = 'zone-badge zone-' + z.id; if (el.className !== cls) el.className = cls; el.title = 'Zone ' + z.id + ' — ' + z.name + ' (cold ' + z.cold + 'x)'; }
  var snowM = mat(0xeef5ff, { roughness: 0.92 }), trunkM = mat(0x52341d); var gGeo = new THREE.PlaneGeometry(156, 156, 156, 156); gGeo.rotateX(-Math.PI / 2); var gPos = gGeo.attributes.position, gCol = [], cSnow = linColor(new THREE.Color(0xdbe9fa)), cHi = linColor(new THREE.Color(0xf6faff)), cLow = linColor(new THREE.Color(0xb8d1ef)), cZone2 = linColor(new THREE.Color(0xa9c7ee)), cZone3 = linColor(new THREE.Color(0xc0c2f2)), cPeak = linColor(new THREE.Color(0xffffff)), tmpC = new THREE.Color();
  for (var gi = 0; gi < gPos.count; gi++) {
    var gx = gPos.getX(gi), gz = gPos.getZ(gi), gr = Math.sqrt(gx * gx + gz * gz), gdp = Math.sqrt(dist2(gx, gz, POND.x, POND.z));
    var gn = Math.sin(gx * 0.42 + Math.cos(gz * 0.3) * 2.1) * Math.cos(gz * 0.37 + gx * 0.11) + Math.sin(gx * 0.17 - gz * 0.23) * 0.8;
    // Playable 0-58m snowfield stays nearly flat (so characters, buildings and contact shadows sit cleanly); a snowy mountain rim rises beyond WORLD_R to frame the valley.
    var rimK = clamp((gr - (WORLD_R + 2)) / 13, 0, 1);
    var gh = Math.pow(rimK, 1.7) * (7.2 + gn * 1.5) + gn * 0.035 * clamp((gr - 10) / 9, 0.15, 1) * (1 - rimK);
    if (gr < 10.2) gh = lerp(gh, -0.03, clamp((10.2 - gr) / 3, 0, 1));
    if (gdp < 8.2) gh = lerp(gh, -0.09, clamp((8.2 - gdp) / 2.5, 0, 1));
    gPos.setY(gi, gh);
    var gt = clamp(0.5 + gn * 0.28 + (gr > 26 ? 0.2 : 0), 0, 1);
    tmpC.copy(cLow).lerp(cSnow, clamp(gt * 1.5, 0, 1)).lerp(cHi, clamp((gt - 0.55) * 1.6, 0, 1));
    var z2k = clamp((gr - 19) / 6, 0, 1) * (1 - clamp((gr - 37) / 6, 0, 1)), z3k = clamp((gr - 37) / 6, 0, 1);
    if (z2k > 0) tmpC.lerp(cZone2, z2k * 0.5);
    if (z3k > 0) tmpC.lerp(cZone3, z3k * 0.62);
    if (rimK > 0) tmpC.lerp(cPeak, clamp(rimK * 1.25, 0, 1));
    gCol.push(tmpC.r, tmpC.g, tmpC.b);
  }
  gGeo.setAttribute('color', new THREE.Float32BufferAttribute(gCol, 3)); gGeo.computeVertexNormals(); var ground = new THREE.Mesh(gGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0 })); ground.receiveShadow = true; scene.add(ground); var farSnow = new THREE.Mesh(new THREE.PlaneGeometry(560, 560), mat(0xcce0f5, { roughness: 0.96 })); farSnow.rotation.x = -Math.PI / 2; farSnow.position.y = -0.3; farSnow.receiveShadow = true; scene.add(farSnow);
  [{ r: ZONE_PINES, c: 0x8fc8ff }, { r: ZONE_RUINS, c: 0xb7a2ff }].forEach(function (zr) { var ring = new THREE.Mesh(new THREE.RingGeometry(zr.r - 0.1, zr.r + 0.1, 128), new THREE.MeshBasicMaterial({ color: zr.c, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.075; scene.add(ring); });
  for (var di = 0; di < 46; di++) { // organic snowdrifts across all three zones
    var da = sr() * TAU, dr = 9 + sr() * 49, dx = Math.cos(da) * dr, dz = Math.sin(da) * dr; if (Math.sqrt(dist2(dx, dz, POND.x, POND.z)) < POND.r + 2.4) continue; if (dist2(dx, dz, 44, -18) < 64 || dist2(dx, dz, -26, 10) < 9 || dist2(dx, dz, 28, 18) < 9) continue; var drift = sph(1, 0xc2d3e4, 12, 8); drift.castShadow = false; drift.scale.set(1.3 + sr() * 2.6, 0.22 + sr() * 0.32, 1.0 + sr() * 2.0); at(drift, dx, 0.0, dz); drift.rotation.y = sr() * TAU; scene.add(drift);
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

  /* ---------------------------------------------------------------- Trees (54) & boulders (26) */
  var trees = [], rocks = [];
  function makeTree() {
    var g = new THREE.Group(), tr = cyl(0.22, 0.36, 1.35, trunkM, 7); tr.position.y = 0.67; g.add(tr); var R = [1.62, 1.26, 0.9], H = [1.75, 1.55, 1.35], Y = [2.15, 2.95, 3.72], GC = [0x1c453e, 0x224f46, 0x2a6053]; for (var i = 0; i < 3; i++) { var c = cone(R[i], H[i], GC[i], 9); at(c, 0, Y[i], 0); c.rotation.y = i * 0.4; g.add(c); var s = cone(R[i] * 0.74, H[i] * 0.42, snowM, 9); at(s, 0, Y[i] + H[i] * 0.3, 0); s.rotation.y = i * 0.4 + 0.2; g.add(s); } return g;
  }
  function makeRock(s, variant) {
    var g = new THREE.Group(), geo = new THREE.DodecahedronGeometry(1, 0), m = mat([0x5b6b82, 0x4f5f76, 0x64758c, 0x44546a][variant % 4], { flatShading: true, roughness: 0.92, metalness: 0.04 }); var r1 = mk(geo, m); r1.scale.set(s, s * (0.75 + sr() * 0.45), s * (0.85 + sr() * 0.3)); r1.position.y = s * 0.55; r1.rotation.set(sr() * 0.5, sr() * TAU, sr() * 0.4); g.add(r1); var r2 = mk(geo, m); r2.scale.setScalar(s * 0.45); at(r2, s * 0.8, s * 0.25, s * 0.25); r2.rotation.set(sr() * 3, sr() * 3, sr() * 3); g.add(r2); var cap = sph(1, snowM, 9, 6); cap.scale.set(s * 0.82, s * 0.3, s * 0.78); cap.position.y = r1.position.y + r1.scale.y * 0.62; cap.rotation.y = r1.rotation.y; g.add(cap); return g;
  }
  (function placeNature() {
    var tries, x, z, a, r, i, ok, j;
    for (i = 0; i < 54; i++) { // dense Frozen Pines belt out to the Zone 2 rim (~39m)
      for (tries = 0; tries < 300; tries++) { a = sr() * TAU; r = 11.4 + sr() * 27.4; x = Math.cos(a) * r; z = Math.sin(a) * r; ok = Math.sqrt(dist2(x, z, POND.x, POND.z)) > POND.r + 2.2; for (j = 0; ok && j < trees.length; j++) if (dist2(x, z, trees[j].x, trees[j].z) < 8.5) ok = false; if (ok) break; } var g = makeTree(), baseS = 0.82 + sr() * 0.42; at(g, x, 0, z); g.rotation.y = sr() * TAU; g.scale.setScalar(baseS); scene.add(g); trees.push({ group: g, x: x, z: z, baseS: baseS, hp: 3, maxHp: 3, alive: true, regrow: 0, shake: 0, grow: 1, barTimer: 0 });
    }
    for (i = 0; i < 26; i++) {
      for (tries = 0; tries < 300; tries++) { a = sr() * TAU; r = 8 + sr() * 30.4; x = Math.cos(a) * r; z = Math.sin(a) * r; ok = Math.sqrt(dist2(x, z, POND.x, POND.z)) > POND.r + 1.6 && r > 7; for (j = 0; ok && j < trees.length; j++) if (dist2(x, z, trees[j].x, trees[j].z) < 5.5) ok = false; for (j = 0; ok && j < rocks.length; j++) if (dist2(x, z, rocks[j].x, rocks[j].z) < 7) ok = false; if (ok) break; } var rsz = 0.75 + sr() * 0.6, rg = makeRock(rsz, i), rs = 0.75 + sr() * 0.3; at(rg, x, 0, z); rg.rotation.y = sr() * TAU; rg.scale.setScalar(rs); scene.add(rg); rocks.push({ group: rg, x: x, z: z, baseS: rs, barH: rsz * 1.55 * rs, hp: 4, maxHp: 4, alive: true, regrow: 0, shake: 0, grow: 1, barTimer: 0 });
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

  /* ---------------------------------------------------------------- Bob GLB models: registry, loader, cloning, animation & upgrades */
  var BOB_PATH = 'assets/models/', BOB_FLASH = new THREE.Color(0xff5a3a), BOB_BOX = new THREE.Box3();
  var BOB_MODELS = {
    pine_tree: { scale: 0.78 },
    boulder: { scale: 0.9 },
    campfire: { scale: 1.04 },
    cabin: { scale: 1.14 },
    watchtower: { scale: 1.0 },
    brazier: { scale: 1.0 },
    fence: { scale: 1.1 },
    dude: { scale: 1.1, anims: { idle: 'idle', walk: 'walk', attack: 'attack' }, oneShot: ['attack'] },
    mitts: { scale: 1.04, anims: { idle: 'idle', walk: 'walk' } },
    wolf: { scale: 1.32, anims: { idle: 'idle', walk: 'walk', run: 'run' } },
    bear: { scale: 1.5, anims: { idle: 'idle', walk: 'walk', run: 'walk' } },
    blood_alpha: { scale: 1.5, anims: { idle: 'idle', walk: 'walk', run: 'run' } },
    rabbit: { scale: 1.22, anims: { idle: 'idle', walk: 'hop', run: 'hop' } },
    // Part 1 expansion models (23 total)
    bran: { scale: 1.08, anims: { idle: 'idle', walk: 'walk' } },
    lyra: { scale: 1.05, anims: { idle: 'idle', walk: 'walk' } },
    frost_golem: { scale: 1.3, anims: { idle: 'idle', walk: 'walk', run: 'walk' } },
    frost_monarch: { scale: 1.4, anims: { idle: 'idle', walk: 'walk', attack: 'attack' }, oneShot: ['attack'] },
    iron_vein: { scale: 0.95 },
    frost_crystal: { scale: 0.92 },
    stone_wall: { scale: 0.95 },
    flame_tower: { scale: 1.0 },
    forge: { scale: 1.0 },
    sun_beacon: { scale: 0.88 },
    // Frost Land environmental storytelling props (27 total)
    workbench: { scale: 1.05 },
    log_pile: { scale: 1.05 },
    berry_tree: { scale: 0.95 },
    cliff_rock: { scale: 1.15 }
  };
  Object.keys(BOB_MODELS).forEach(function (k) { BOB_MODELS[k].url = BOB_PATH + k + '.glb'; });
  var BOB_ENEMY_KEY = { rabbit: 'rabbit', wolf: 'wolf', bear: 'bear', alpha: 'blood_alpha', golem: 'frost_golem', monarch: 'frost_monarch' };
  var bobTemplates = {}, bobLoadPromise = null;

  function bobSkipReason() {
    if (!THREE.GLTFLoader) return 'THREE.GLTFLoader is missing';
    if (window.location && window.location.protocol === 'file:') return 'file: protocol';
    return '';
  }
  function loadBobModels() {
    if (bobLoadPromise) return bobLoadPromise;
    var skip = bobSkipReason();
    if (skip) { console.info('Bob GLB models skipped (' + skip + ') — keeping procedural models for instant startup.'); bobLoadPromise = Promise.resolve(false); return bobLoadPromise; }
    var loader = new THREE.GLTFLoader(), keys = Object.keys(BOB_MODELS), pending = [];
    keys.forEach(function (key) {
      pending.push(new Promise(function (resolve) {
        loader.load(BOB_MODELS[key].url, function (gltf) {
          if (!gltf || !gltf.scene) { resolve(false); return; }
          bobTemplates[key] = { scene: gltf.scene, animations: gltf.animations || [] };
          try { upgradeBobCategory(key); } catch (err) { console.warn('Bob model upgrade failed for ' + key, err); }
          resolve(true);
        }, undefined, function (err) { console.warn('Bob GLB unavailable (' + key + '), keeping procedural fallback.', err); resolve(false); });
      }));
    });
    bobLoadPromise = Promise.all(pending).then(function (res) { spawnFrostLandProps(); console.info('Bob GLB models ready: ' + res.filter(Boolean).length + '/' + res.length); return res; });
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

    if (opts.normalize !== false) { // normalize the model's bottom to y=0 in holder space (before holder scale)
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
  function upgradeTrees() {
    if (!bobTemplates.pine_tree) return;
    for (var i = 0; i < trees.length; i++) {
      var t = trees[i]; if (t.glb) continue;
      var glb = cloneBobModel('pine_tree'); if (!glb) continue;
      bobReplaceChildren(t.group, glb.root); t.glb = glb; t.group.userData.bobModel = glb.root;
    }
  }
  function upgradeRocks() {
    if (!bobTemplates.boulder) return;
    for (var i = 0; i < rocks.length; i++) {
      var r = rocks[i]; if (r.glb) continue;
      var glb = cloneBobModel('boulder'); if (!glb) continue;
      bobReplaceChildren(r.group, glb.root); r.glb = glb; r.group.userData.bobModel = glb.root;
    }
  }
  var frostPropsSpawned = false;
  function spawnFrostLandProps() {
    if (frostPropsSpawned) return;
    frostPropsSpawned = true;
    // Camp workbench (with red toolbox) and stacked firewood rack near central furnace
    if (bobTemplates.workbench) {
      var wb = cloneBobModel('workbench');
      if (wb) { wb.root.position.set(-5.8, 0, -3.2); wb.root.rotation.y = 0.42; wb.root.add(contactShadow(1.35)); scene.add(wb.root); }
    }
    if (bobTemplates.log_pile) {
      var lp = cloneBobModel('log_pile');
      if (lp) { lp.root.position.set(5.4, 0, -3.0); lp.root.rotation.y = -0.35; lp.root.add(contactShadow(1.35)); scene.add(lp.root); }
    }
    // Snow-crowned winter berry trees around Zone 1 & Zone 2
    if (bobTemplates.berry_tree) {
      var bSpots = [[-9.5, -6.5], [10.8, -5.2], [-14.2, 8.5], [13.5, 11.4], [-18.5, -13.0], [18.0, -14.5], [-24.5, -4.0]];
      for (var bi = 0; bi < bSpots.length; bi++) {
        var bt = cloneBobModel('berry_tree');
        if (!bt) continue;
        bt.root.position.set(bSpots[bi][0], 0, bSpots[bi][1]);
        bt.root.rotation.y = bi * 1.15;
        bt.root.scale.multiplyScalar(0.88 + (bi % 3) * 0.14);
        bt.root.add(contactShadow(1.45));
        scene.add(bt.root);
      }
    }
    // Stepped flat-faceted arctic cliff outcrops framing the valley perimeter
    if (bobTemplates.cliff_rock) {
      for (var ci = 0; ci < 16; ci++) {
        var ca = ci / 16 * TAU + 0.18, cr = WORLD_R - 1.5;
        var cl = cloneBobModel('cliff_rock');
        if (!cl) continue;
        cl.root.position.set(Math.cos(ca) * cr, 0, Math.sin(ca) * cr);
        cl.root.rotation.y = -ca + Math.PI * 0.5 + ((ci % 3) - 1) * 0.35;
        cl.root.scale.multiplyScalar(1.0 + (ci % 3) * 0.25);
        scene.add(cl.root);
      }
    }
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
    if (dude.glb || !bobTemplates.dude) return;
    var glb = cloneBobModel('dude'); if (!glb) return;
    releaseRig(dude.rig, dude.root);
    glb.root.position.y = 0; dude.root.add(glb.root); dude.rig = glb.root; dude.glb = glb;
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
  function upgradeNodes(kind) {
    var key = kind === 'iron' ? 'iron_vein' : 'frost_crystal'; if (!bobTemplates[key]) return;
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i]; if (n.kind !== kind || n.glb) continue;
      var glb = cloneBobModel(key); if (!glb) continue;
      bobReplaceChildren(n.group, glb.root, n.keep); n.glb = glb; n.group.userData.bobModel = glb.root;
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
    var key = BOB_ENEMY_KEY[e.kind]; if (!key || !bobTemplates[key] || e.model.glb) return false;
    var glb = cloneBobModel(key); if (!glb) return false;
    releaseRig(e.model.rig, e.model.root); // alpha keeps its aura light & glow sprite (attached to root, not the rig)
    e.model.root.add(glb.root); e.model.root.position.y = 0;
    e.model.rig = glb.root; e.model.glb = glb; e.anim = 0;
    glb.playClip('idle', 1, 0); setBobFlash(glb, e.flash || 0);
    return true;
  }
  function upgradeEnemies(key) {
    if (!bobTemplates[key]) return;
    for (var i = 0; i < entities.length; i++) if (BOB_ENEMY_KEY[entities[i].kind] === key) attachEnemyBob(entities[i]);
  }
  function upgradeBobCategory(key) {
    switch (key) {
      case 'pine_tree': upgradeTrees(); break;
      case 'boulder': upgradeRocks(); break;
      case 'campfire': upgradeCampfire(); break;
      case 'cabin': case 'watchtower': case 'brazier': case 'fence': case 'flame_tower': case 'forge': upgradeBuildings(key); break;
      case 'dude': upgradeDude(); break;
      case 'mitts': upgradeMitts(); break;
      case 'wolf': case 'bear': case 'blood_alpha': case 'rabbit': case 'frost_golem': case 'frost_monarch': upgradeEnemies(key); break;
      case 'iron_vein': upgradeNodes('iron'); break;
      case 'frost_crystal': upgradeNodes('crystal'); break;
      case 'bran': upgradeCompanion(bran, miniBran, 'bran'); break;
      case 'lyra': upgradeCompanion(lyra, miniLyra, 'lyra'); break;
      case 'sun_beacon': upgradeShrine(); upgradeBuildings('sun_beacon'); break; // Ancient Shrine + player-built Sun Beacons
      case 'stone_wall': upgradeRuins(); upgradeBuildings('stone_wall'); break; // Frostpeak ruins + player-built Stone Walls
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
    for (i = 0; i < entities.length; i++) { m = entities[i].model.glb; if (m && m.mixer) m.mixer.update(dt); }
  }

  /* ---------------------------------------------------------------- Game state & DOM helpers */
  var state = { started: false, over: false, paused: false, t: 0, clock: 8, tod: 8, day: 1, isNight: false, wasNight: false, bloodMoon: false, bloodClass: false, blizzard: false, aurora: false, weather: 'clear', hp: 100, warmth: 100, hunger: 100, wood: 0, stone: 0, meat: 0, cooked: 0, bait: 1, goldfish: 0, iron: 0, crystal: 0, shards: 0, ironAxe: false, furCoat: false, frostAxe: false, frostArmor: false, forgeShard: false, shardAlpha: false, fireLevel: 1, fuel: 62, fireLit: true, thawed: false, branThawed: false, lyraThawed: false, iframe: 0, target: null, targetKind: '', victory: false, endless: false, siege: false, siegeStarted: false }; var FIRE_MAX = [0, 100, 160, 230, 320, 420], FIRE_WARM = [0, 6.2, 8.2, 10.2, 12.5, 15], FIRE_DRAIN = [0, 0.5, 0.62, 0.74, 0.9, 0.82], FIRE_NAMES = ['', 'Ember', 'Campfire', 'Bonfire', 'Beacon', 'Sunfire'], UP_COST = [null, { wood: 6, stone: 3 }, { wood: 12, stone: 8 }, { wood: 18, stone: 14 }, { wood: 24, stone: 18 }, null]; var DAY_LEN = 95, NIGHT_LEN = 65, CYCLE = DAY_LEN + NIGHT_LEN; var clearRadius = function () { return 5.8 + (state.fireLevel - 1) * 1.32; }, maxWarmth = function () { return state.furCoat ? 125 : 100; };
  function setText(id, v) { var e = $(id); if (e && e.textContent !== String(v)) e.textContent = v; } function setBar(id, v) { var e = $(id); if (e) e.style.width = clamp(v, 0, 100) + '%'; } function toast(msg, type) { var c = $('toast-container'); if (!c) return; var d = doc.createElement('div'); d.className = 'toast ' + (type || ''); d.textContent = msg; c.appendChild(d); while (c.children.length > 4) c.removeChild(c.firstChild); setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 3000); } function canAfford(c) { c = c || {}; return state.wood >= (c.wood || 0) && state.stone >= (c.stone || 0) && state.iron >= (c.iron || 0) && state.crystal >= (c.crystal || 0) && state.shards >= (c.shards || 0); } function pay(c) { c = c || {}; state.wood -= (c.wood || 0); state.stone -= (c.stone || 0); state.iron -= (c.iron || 0); state.crystal -= (c.crystal || 0); state.shards = Math.max(0, state.shards - (c.shards || 0)); }
  function costText(c) { var a = []; if (c.wood) a.push(c.wood + ' wood'); if (c.stone) a.push(c.stone + ' stone'); if (c.iron) a.push(c.iron + ' iron'); if (c.crystal) a.push(c.crystal + ' crystal'); if (c.shards) a.push(c.shards + ' Sun Shards'); return a.join(', '); }
  function ownGear(k) { return k === 'iron_axe' ? state.ironAxe : k === 'fur_coat' ? state.furCoat : k === 'frost_axe' ? state.frostAxe : k === 'frost_armor' ? state.frostArmor : k === 'flamethrower' ? state.flamethrower : k === 'forge_shard' ? state.forgeShard : false; }
  function hasForge() { for (var i = 0; i < buildings.length; i++) if (buildings[i].type === 'forge') return true; return false; }
  function countBuildings(type) { var n = 0; for (var i = 0; i < buildings.length; i++) if (buildings[i].type === type) n++; return n; }
  function combatDmg() { return state.frostAxe ? 34 : state.ironAxe ? 22 : 12; }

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
    muted = !muted; if (master) master.gain.value = muted ? 0 : 0.55; var b = $('btn-mute'); if (b) { b.setAttribute('aria-pressed', muted ? 'true' : 'false'); b.classList.toggle('muted', muted); var sp = b.querySelector('[data-icon]') || b.querySelector('span'); if (sp) sp.textContent = muted ? '🔇' : '🔊'; } toast(muted ? 'Sound muted' : 'Sound on');
  }

  /* ---------------------------------------------------------------- Build system & 3D buildings */
  var ITEMS = {
    fence: { name: 'Fence', icon: '🌲', cost: { wood: 4 }, desc: 'Snow-capped wooden barricade that slows predators.' },
    watchtower: { name: 'Watchtower', icon: '🗼', cost: { wood: 10, stone: 6 }, desc: 'Automatically fires glowing arrows at nearby hostiles.' },
    brazier: { name: 'Brazier', icon: '🔥', cost: { wood: 6, stone: 4 }, desc: 'Warm flickering firelight. Stoke it with wood.' },
    cabin: { name: 'Cabin', icon: '🏠', cost: { wood: 18, stone: 10 }, desc: 'Cozy log cabin: restores warmth and health nearby.' },
    stone_wall: { name: 'Stone Wall', icon: '🧱', cost: { stone: 8, iron: 2 }, desc: '3x Fence HP (270). Reflects 8 thorns damage to melee attackers.' },
    flame_tower: { name: 'Flame Tower', icon: '🔥', cost: { stone: 10, iron: 4, crystal: 2 }, desc: 'Fires glowing fireballs (42 dmg, 17m range). Radiates warmth within 6.5m.' },
    forge: { name: 'Forge', icon: '⚒️', cost: { wood: 14, stone: 12, iron: 6 }, max: 1, desc: 'Max 1. Radiates warmth within 5.5m. Unlocks tier-3 gear and forging Sun Shard #3.' },
    sun_beacon: { name: 'Sun Beacon', icon: '🌞', cost: { iron: 8, crystal: 6, shards: 3 }, max: 1, desc: 'Max 1. Needs 3 Sun Shards. Press SPACE at it to trigger the Final Siege on demand.' },
    iron_axe: { name: 'Iron Axe', icon: '🪓', cost: { wood: 8, stone: 6 }, desc: 'Faster chopping, mining and much harder hits.', up: true },
    fur_coat: { name: 'Fur Coat', icon: '🧥', cost: { wood: 6, stone: 4 }, desc: '+25 max warmth and 38% slower chill.', up: true },
    frost_axe: { name: 'Frost Axe', icon: '❄️', cost: { iron: 6, crystal: 3 }, desc: 'Tier-3 axe: 34 combat damage and much faster node mining. Requires a Forge.', up: true, req: 'forge' },
    frost_armor: { name: 'Frost Armor', icon: '🛡️', cost: { iron: 8, crystal: 4 }, desc: 'Tier-3 armor: 65% cold reduction and 40% damage reduction. Requires a Forge.', up: true, req: 'forge' },
    flamethrower: { name: 'Flamethrower', icon: '🔥', cost: { iron: 8, crystal: 4 }, desc: 'Sprays a blazing AoE fire cone at enemies and warms Dude in combat. Requires a Forge.', up: true, req: 'forge' },
    forge_shard: { name: 'Forge Sun Shard', icon: '☀️', cost: { iron: 10, crystal: 6 }, desc: 'One-time craft at a Forge: awards Sun Shard #3. Requires a Forge.', up: true, req: 'forge', shard: true }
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
  function addBuilding(type, x, z) {
    var mesh, def = { type: type, x: x, z: z, hp: 100, maxHp: 100, radius: 1.3, rot: player.yaw, cd: 0.5, fuel: 0, spin: rand(0, TAU) }; if (type === 'fence') { mesh = makeFence(); def.hp = def.maxHp = 90; def.radius = 1.0; }
    else if (type === 'watchtower') { mesh = makeWatchtower(); def.hp = def.maxHp = 180; def.radius = 1.5; def.range = 13.5; def.rot = 0; }
    else if (type === 'brazier') { mesh = makeBrazier(); def.hp = def.maxHp = 90; def.radius = 0.95; def.fuel = 60; def.light = mesh.userData.light; def.rot = rand(0, TAU); }
    else if (type === 'stone_wall') { mesh = makeStoneWall(); def.hp = def.maxHp = 270; def.radius = 1.15; def.thorns = 8; }
    else if (type === 'flame_tower') { mesh = makeFlameTower(); def.hp = def.maxHp = 240; def.radius = 1.5; def.range = 17; def.dmg = 42; def.rot = 0; def.muzzleY = 5.4; def.light = mesh.userData.light; }
    else if (type === 'forge') { mesh = makeForge(); def.hp = def.maxHp = 420; def.radius = 2.6; def.light = mesh.userData.light; }
    else if (type === 'sun_beacon') { mesh = makeBeacon(); def.hp = def.maxHp = 500; def.radius = 2.3; def.light = mesh.userData.light; }
    else { mesh = makeCabin(); def.hp = def.maxHp = 320; def.radius = 2.9; }
    mesh.add(contactShadow(def.radius * ((type === 'fence' || type === 'stone_wall') ? 1.4 : 1.12))); mesh.position.set(x, 0, z); mesh.rotation.y = def.rot; scene.add(mesh); def.mesh = mesh; def.ud = mesh.userData; def.baseRot = def.rot; attachBuildingBob(def, mesh); buildings.push(def); return def;
  }
  function spotFree(x, z, type) {
    if (Math.sqrt(x * x + z * z) > WORLD_R - 4) return false; if (Math.sqrt(dist2(x, z, POND.x, POND.z)) < POND.r + 1.4) return false; if (Math.sqrt(x * x + z * z) < 2.8) return false; var i, gap = type === 'cabin' ? 6.6 : type === 'forge' ? 7.4 : type === 'sun_beacon' ? 7.8 : type === 'flame_tower' ? 6.4 : 5.4; for (i = 0; i < buildings.length; i++) if (dist2(x, z, buildings[i].x, buildings[i].z) < gap * gap * 0.55) return false; for (i = 0; i < trees.length; i++) if (trees[i].alive && dist2(x, z, trees[i].x, trees[i].z) < 4.2) return false; for (i = 0; i < rocks.length; i++) if (rocks[i].alive && dist2(x, z, rocks[i].x, rocks[i].z) < 3.4) return false;
    for (i = 0; i < nodes.length; i++) if (dist2(x, z, nodes[i].x, nodes[i].z) < 4.2 * 4.2) return false;
    if (dist2(x, z, SHRINE_SPOT.x, SHRINE_SPOT.z) < 10.5 * 10.5) return false;
    if (dist2(x, z, BRAN_SPOT.x, BRAN_SPOT.z) < 4.2 * 4.2 || dist2(x, z, LYRA_SPOT.x, LYRA_SPOT.z) < 4.2 * 4.2) return false;
    if (!state.thawed && dist2(x, z, crystal.position.x, crystal.position.z) < 3.2 * 3.2) return false;
    return true;
  }
  function findSpot(type) {
    var d0 = (type === 'cabin' || type === 'forge' || type === 'sun_beacon') ? 5.6 : type === 'flame_tower' ? 4.2 : 3.5, offs = [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2.2, -2.2, Math.PI]; for (var ring = 0; ring < 4; ring++) for (var j = 0; j < offs.length; j++) { var a = player.yaw + offs[j], x = player.x + Math.sin(a) * (d0 + ring * 1.7), z = player.z + Math.cos(a) * (d0 + ring * 1.7); if (spotFree(x, z, type)) return { x: x, z: z }; } return null;
  }
  function renderBuild() {
    var g = $('build-grid'); if (g) { g.innerHTML = ''; Object.keys(ITEMS).forEach(function (k) { var it = ITEMS[k], owned = !!it.up && ownGear(k), builtMax = !!(it.max && countBuildings(k) >= it.max), locked = !!(it.req === 'forge' && !hasForge()), afford = canAfford(it.cost), dis = owned || builtMax || locked || !afford; var em = owned ? (k === 'forge_shard' ? 'Forged' : 'Owned') : builtMax ? 'Built' : (locked ? '🔒 Requires Forge' : costText(it.cost)); var b = doc.createElement('button'); b.type = 'button'; b.className = 'build-item' + (owned || builtMax ? ' owned' : ''); b.disabled = dis; b.innerHTML = '<strong>' + it.icon + ' ' + it.name + '</strong><small>' + it.desc + '</small><em>' + em + '</em>'; b.addEventListener('click', function () { closeBuild(); tryBuild(k); }); g.appendChild(b); }); } setText('build-res-wood', state.wood); setText('build-res-stone', state.stone); setText('build-res-iron', state.iron); setText('build-res-crystal', state.crystal); setText('build-res-shards', state.shards + '/3'); setText('build-res-goldfish', state.goldfish);
  }
  function openBuild() { if (state.over) return; if (buildModal) { renderBuild(); buildModal.classList.remove('hidden'); } } function closeBuild() { if (buildModal) buildModal.classList.add('hidden'); } function toggleBuild() { if (!buildModal) return; if (buildModal.classList.contains('hidden')) openBuild(); else closeBuild(); }
  function tryBuild(k) {
    var it = ITEMS[k]; if (!it || state.over || state.paused || !state.started) return;
    if (it.req === 'forge' && !hasForge()) { toast(it.name + ' requires a built Forge.', 'warn'); sfx.deny(); return; }
    if (it.up) {
      if (ownGear(k)) { toast(k === 'forge_shard' ? 'Sun Shard #3 has already been forged.' : it.name + ' is already owned.', 'warn'); return; }
      if (!canAfford(it.cost)) { toast('Need ' + costText(it.cost), 'error'); sfx.deny(); return; }
      pay(it.cost);
      if (k === 'iron_axe') state.ironAxe = true;
      else if (k === 'fur_coat') { state.furCoat = true; state.warmth = Math.min(maxWarmth(), state.warmth + 25); }
      else if (k === 'frost_axe') state.frostAxe = true;
      else if (k === 'frost_armor') state.frostArmor = true;
      else if (k === 'flamethrower') state.flamethrower = true;
      else if (k === 'forge_shard') { state.forgeShard = true; state.shards = Math.min(3, state.shards + 1); spawnFloatText(player.x, 2.7, player.z, '+Sun Shard', 'dmg-shard'); }
      sfx.build();
      if (k === 'forge_shard') { sfx.shard(); toast('Sun Shard #3 forged at the Forge! (' + state.shards + '/3)', 'success'); }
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
  var BRAN_SPOT = { x: -26, z: 10 }, LYRA_SPOT = { x: 28, z: 18 }, SHRINE_SPOT = { x: 44, z: -18 };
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
    var g = new THREE.Group(), rockM = mat(0x4c5668, { flatShading: true, roughness: 0.9, metalness: 0.08 }), oreM = mat(0xb8743c, { flatShading: true, roughness: 0.45, metalness: 0.55 }), oreM2 = mat(0x8d9bb0, { flatShading: true, roughness: 0.4, metalness: 0.6 });
    [[0, 0.62, 0, 0.95, 1.0], [0.62, 0.42, 0.3, 0.52, 0.9], [-0.55, 0.38, -0.25, 0.5, 0.85], [0.15, 0.36, -0.62, 0.45, 0.9]].forEach(function (c, i) { var r = mk(new THREE.DodecahedronGeometry(1, 0), rockM); r.position.set(c[0], c[1], c[2]); r.scale.set(c[3], c[3] * c[4], c[3] * 0.95); r.rotation.set(i * 0.7, i * 1.3, i * 0.4); g.add(r); });
    [[-0.25, 1.0, 0.45, 0.26, oreM], [0.4, 0.86, 0.5, 0.22, oreM2], [0.05, 1.32, 0.05, 0.24, oreM], [-0.55, 0.72, 0.42, 0.2, oreM2], [0.68, 0.6, 0.4, 0.19, oreM], [-0.1, 0.68, 0.8, 0.2, oreM2]].forEach(function (c, i) { var o = mk(i % 2 ? new THREE.OctahedronGeometry(c[3], 0) : new THREE.DodecahedronGeometry(c[3], 0), c[4]); o.position.set(c[0], c[1], c[2]); o.rotation.set(i, i * 2.1, i * 0.6); g.add(o); });
    var cap = sph(1, snowM, 9, 6); cap.scale.set(0.55, 0.16, 0.5); at(cap, -0.15, 1.3, -0.22); g.add(cap);
    var sh = contactShadow(1.1); g.userData.shadow = sh; g.userData.keep = [sh]; g.add(sh); return g;
  }
  function makeCrystalNode() {
    var g = new THREE.Group(), rockM = mat(0x55627a, { flatShading: true, roughness: 0.92 });
    var cm = lin(new THREE.MeshStandardMaterial({ color: 0x7fe0ff, transparent: true, opacity: 0.84, roughness: 0.12, metalness: 0.25, emissive: 0x2bb7e8, emissiveIntensity: 1.1, depthWrite: false })), cm2 = lin(new THREE.MeshStandardMaterial({ color: 0xcdf5ff, transparent: true, opacity: 0.72, roughness: 0.1, metalness: 0.2, emissive: 0x7fe3ff, emissiveIntensity: 0.9, depthWrite: false }));
    var base = mk(new THREE.DodecahedronGeometry(1, 0), rockM); base.scale.set(0.95, 0.42, 0.9); base.position.y = 0.26; g.add(base);
    [[0, 1.35, 0, 0.42, 2.1, 0, 0, cm], [0.44, 0.92, 0.25, 0.3, 1.5, 0, -0.4, cm2], [-0.42, 0.88, -0.22, 0.28, 1.45, 0, 0.42, cm2], [0.2, 0.8, -0.44, 0.24, 1.25, 0.36, 0, cm], [-0.24, 0.78, 0.44, 0.23, 1.15, -0.42, 0, cm2]].forEach(function (c) { var cr = new THREE.Mesh(new THREE.ConeGeometry(c[3], c[4], 5), c[7]); cr.position.set(c[0], c[1], c[2]); cr.rotation.set(c[5], 0, c[6]); cr.castShadow = false; g.add(cr); });
    var glow = glowSprite(glowTex('120,225,255'), 4.2, 0.42); glow.position.y = 1.5; g.add(glow);
    var cap = sph(1, snowM, 8, 5); cap.scale.set(0.42, 0.14, 0.4); at(cap, 0.1, 0.66, 0.38); g.add(cap);
    var sh = contactShadow(1.15); g.userData.shadow = sh; g.userData.glow = glow; g.userData.keep = [sh, glow]; g.add(sh); return g;
  }

  function makeIceCage(x, z) {
    var g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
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
  shrine.mesh = makeShrine(); shrine.mesh.position.set(shrine.x, 0, shrine.z); shrine.mesh.rotation.y = Math.atan2(-shrine.x, -shrine.z); scene.add(shrine.mesh);
  (function placeRuins() {
    var gap = Math.atan2(-shrine.z, -shrine.x); // leave the overgrown entrance facing camp
    for (var i = 0; i < 6; i++) { var a = gap + 0.72 + i * (TAU - 1.44) / 5, R = 8.6, x = shrine.x + Math.cos(a) * R, z = shrine.z + Math.sin(a) * R; var g = makeRuinWall(2.4, 1.65 + (i % 3) * 0.08); g.position.set(x, 0, z); g.rotation.y = a - Math.PI / 2; scene.add(g); ruins.push({ group: g, x: x, z: z, rot: g.rotation.y, glb: null, keep: [g.userData.shadow] }); }
  })();

  (function placeNodes() {
    var i, tries, a, rad, x, z, ok, j, kind, g, bs, rotY;
    for (i = 0; i < 24; i++) {
      kind = i < 14 ? 'iron' : 'crystal';
      for (tries = 0; tries < 400; tries++) {
        a = sr() * TAU; rad = kind === 'iron' ? 24.5 + sr() * 13.5 : 42 + sr() * 14; // 14 Iron Veins in Zone 2 (22-40m), 10 Frost Crystals in Zone 3 (40-58m)
        x = Math.cos(a) * rad; z = Math.sin(a) * rad; ok = true;
        if (Math.sqrt(dist2(x, z, POND.x, POND.z)) < POND.r + 2.6) ok = false;
        if (ok && dist2(x, z, shrine.x, shrine.z) < 11.5 * 11.5) ok = false;
        if (ok && (dist2(x, z, BRAN_SPOT.x, BRAN_SPOT.z) < 4.2 * 4.2 || dist2(x, z, LYRA_SPOT.x, LYRA_SPOT.z) < 4.2 * 4.2)) ok = false;
        for (j = 0; ok && j < trees.length; j++) if (trees[j].alive && dist2(x, z, trees[j].x, trees[j].z) < 3.4 * 3.4) ok = false;
        for (j = 0; ok && j < rocks.length; j++) if (rocks[j].alive && dist2(x, z, rocks[j].x, rocks[j].z) < 3.4 * 3.4) ok = false;
        for (j = 0; ok && j < ruins.length; j++) if (dist2(x, z, ruins[j].x, ruins[j].z) < 3.0 * 3.0) ok = false;
        for (j = 0; ok && j < nodes.length; j++) if (dist2(x, z, nodes[j].x, nodes[j].z) < 6.0 * 6.0) ok = false;
        if (ok) break;
      }
      g = kind === 'iron' ? makeIronNode() : makeCrystalNode(); bs = 0.92 + sr() * 0.16; rotY = sr() * TAU; at(g, x, 0, z); g.rotation.y = rotY; g.scale.setScalar(bs); scene.add(g);
      nodes.push({ kind: kind, group: g, x: x, z: z, baseS: bs, baseRot: rotY, barH: kind === 'iron' ? 2.15 : 2.7, hp: kind === 'iron' ? 5 : 4, maxHp: kind === 'iron' ? 5 : 4, alive: true, regrow: 0, shake: 0, grow: 1, barTimer: 0, glb: null, keep: g.userData.keep, shadow: g.userData.shadow });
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
  function randomSpawn() {
    for (var k = 0; k < 40; k++) { var a = rand(0, TAU), r = rand(21, 31), x = player.x + Math.cos(a) * r, z = player.z + Math.sin(a) * r; if (Math.sqrt(x * x + z * z) > WORLD_R - 3) continue; if (Math.sqrt(dist2(x, z, POND.x, POND.z)) < POND.r + 2.2) continue; if (Math.sqrt(dist2(x, z, shrine.x, shrine.z)) < 7) continue; if (dist2(x, z, player.x, player.z) < 190) continue; return { x: x, z: z }; } return { x: -24, z: -24 };
  }
  function spawnEntity(kind, x, z) {
    if (x == null) { var p = randomSpawn(); x = p.x; z = p.z; } var model, def; if (kind === 'rabbit') { model = makeRabbit(); def = { kind: kind, hostile: false, hp: 12, speed: 4.5, radius: 0.5, dmg: 0, meat: 1, baitCh: 0.6 }; }
    else if (kind === 'wolf') { model = makeCanine({}); def = { kind: kind, hostile: true, hp: 40 + state.day * 4, speed: 4.55 + Math.min(state.day, 6) * 0.12, radius: 0.95, dmg: 7 + Math.min(state.day - 1, 5), meat: 1 }; }
    else if (kind === 'bear') { model = makeBear(); def = { kind: kind, hostile: true, hp: 108 + state.day * 10, speed: 3.05, radius: 1.35, dmg: 15 + Math.min(state.day - 1, 6), meat: 3 }; }
    else if (kind === 'golem') { model = makeGolem(); def = { kind: kind, hostile: true, hp: 220 + state.day * 12, speed: 2.3, radius: 1.55, dmg: 22, meat: 4 }; }
    else if (kind === 'monarch') { model = makeMonarch(); def = { kind: kind, hostile: true, boss: true, final: true, hp: 950, speed: 3.45, radius: 2.1, dmg: 32, meat: 6, gold: 2 }; }
    else { model = makeCanine({ color: 0x2a1d24, belly: 0x5a222b, eye: 0xff2a2a, scale: 1.7, spikes: true, spike: 0x3a0d14 }); def = { kind: 'alpha', hostile: true, boss: true, hp: 320 + state.day * 14, speed: 4.25, radius: 1.7, dmg: 20 + Math.min(state.day, 8), meat: 4, gold: 1 }; }
    def.model = model; def.x = x; def.z = z; def.yaw = rand(0, TAU); def.wt = rand(1, 3); def.wx = Math.cos(rand(0, TAU)); def.wz = Math.sin(rand(0, TAU)); def.anim = rand(0, TAU); def.flash = 0; def.atkCd = 0; def.lunge = 0; def.alert = 0; def.dead = false; def.barTimer = 0; def.maxHp = def.hp; model.root.add(contactShadow(def.radius * (kind === 'alpha' ? 1.25 : kind === 'monarch' ? 1.2 : kind === 'golem' ? 1.3 : 1.5))); model.root.position.set(x, 0, z); model.root.rotation.y = def.yaw; attachEnemyBob(def); scene.add(model.root); entities.push(def); return def;
  }
  function randomSpawnZone3() { // Frostpeak Ruins ring (r >= 42) for roaming Frost Golems
    for (var k = 0; k < 60; k++) { var a = rand(0, TAU), r = rand(ZONE_RUINS + 2.6, WORLD_R - 3), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.sqrt(dist2(x, z, POND.x, POND.z)) < POND.r + 2.2) continue; if (Math.sqrt(dist2(x, z, shrine.x, shrine.z)) < 9.5) continue; if (dist2(x, z, player.x, player.z) < 150) continue; return { x: x, z: z }; } return { x: -43, z: 22 };
  }
  function findBossSpawn() {
    for (var k = 0; k < 60; k++) { var a = rand(0, TAU), r = rand(15, 19.5), x = player.x + Math.cos(a) * r, z = player.z + Math.sin(a) * r, rr = Math.hypot(x, z); if (rr > WORLD_R - 5) continue; if (Math.sqrt(dist2(x, z, POND.x, POND.z)) < POND.r + 3) continue; if (Math.sqrt(dist2(x, z, shrine.x, shrine.z)) < 9) continue; if (dist2(x, z, player.x, player.z) < 180) continue; return { x: x, z: z }; }
    return { x: clamp(player.x - 14, -(WORLD_R - 8), WORLD_R - 8), z: clamp(player.z + 10, -(WORLD_R - 8), WORLD_R - 8) };
  }
  function countKind(k) { var n = 0; for (var i = 0; i < entities.length; i++) if (!entities[i].dead && entities[i].kind === k) n++; return n; }
  function manageSpawns(dt) {
    spawnT -= dt; if (spawnT > 0) return; spawnT = 2.3;
    var night = state.isNight, bm = state.bloodMoon, day = state.day, i, e, n3 = 0, nWave = 0, nAll = 0;
    for (i = 0; i < entities.length; i++) { e = entities[i]; if (e.dead || e.kind !== 'golem') continue; nAll++; if (e.zone === 3) n3++; if (e.wave) nWave++; }
    if (countKind('rabbit') < 5) spawnEntity('rabbit');
    var wantW = night ? (bm ? 4 : Math.min(2 + Math.floor(day / 2), 4)) : 0; if (countKind('wolf') < wantW) spawnEntity('wolf');
    if (countKind('bear') < (night ? 2 : 1)) spawnEntity('bear');
    if (bm && !bmSpawned) { bmSpawned = 1; if (countKind('alpha') < 1) spawnEntity('alpha'); }
    if (day >= 13) { // Frost Golems: roam Zone 3 and join night waves from Day 13 onward
      var wantZ3 = 2 + (day >= 19 ? 1 : 0) + (day >= 25 ? 1 : 0);
      if (n3 < wantZ3) { var zp = randomSpawnZone3(), ge = spawnEntity('golem', zp.x, zp.z); ge.zone = 3; }
      var wantNightG = night ? Math.min(1 + Math.floor((day - 13) / 6), 3) : 0;
      if (nWave < wantNightG) { var we = spawnEntity('golem'); we.wave = true; }
    }
    if (state.siege && !state.victory && countKind('monarch') > 0) { // Final Siege adds
      if (countKind('wolf') < wantW + 2) spawnEntity('wolf');
      if (countKind('bear') < 3) spawnEntity('bear');
      if (nAll < 6) { var sg = spawnEntity('golem'); sg.wave = true; }
    }
  }
  function forwardDot(tx, tz) { var dx = tx - player.x, dz = tz - player.z, d = Math.hypot(dx, dz) || 1; return (Math.sin(player.yaw) * dx + Math.cos(player.yaw) * dz) / d; }
  function moveEnt(e, ax, az, sp, dt, turn) {
    var m = Math.hypot(ax, az) || 1, nx = e.x + ax / m * sp * dt, nz = e.z + az / m * sp * dt, nr = Math.sqrt(nx * nx + nz * nz), nlim = WORLD_R - 0.8; if (nr > nlim) { nx *= nlim / nr; nz *= nlim / nr; } e.model.vx = nx - e.x; e.model.vz = nz - e.z; e.x = nx; e.z = nz; if (Math.abs(e.model.vx) + Math.abs(e.model.vz) > 1e-5) { var ty = Math.atan2(e.model.vx, e.model.vz), dy = ty - e.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU; e.yaw += dy * Math.min(1, turn * dt * 10); } e.model.root.position.set(e.x, 0, e.z); e.model.root.rotation.y = e.yaw;
  }
  function animateBeast(e, dt, moving) {
    var lmax = e.lungeMax || 0.28;
    if (e.model.glb) { // Bob skinned model: skeletal idle / walk / run clips + short lunge shift (Frost Monarch also plays its attack clip)
      var glb = e.model.glb, fast = false;
      if (moving) { var sp = Math.hypot(e.model.vx || 0, e.model.vz || 0) / Math.max(dt, 1e-4); fast = sp > (e.speed || 3) * 0.55; }
      if (e.kind === 'monarch' && e.lunge > 0 && glb.actions.attack) glb.playClip('attack', 1.9, 0.06);
      else glb.playClip(moving ? (fast ? 'run' : 'walk') : 'idle', moving ? (fast ? (e.kind === 'bear' ? 1.65 : e.kind === 'golem' ? 1.25 : 1.55) : 1.15) : 1);
      if (e.lunge > 0) { e.lunge = Math.max(0, e.lunge - dt); glb.root.position.z = Math.sin((1 - e.lunge / lmax) * Math.PI) * (e.boss ? 0.55 : 0.28); } else glb.root.position.z = 0;
      if (e.boss && e.model.root.userData.aura) e.model.root.userData.aura.intensity = 1.7 + Math.sin(state.t * 6) * 0.5;
      return;
    }
    e.anim += dt * (moving ? (e.kind === 'bear' ? 7 : e.kind === 'golem' ? 5 : e.kind === 'monarch' ? 6 : 11) : 2.2); var rig = e.model.rig, base = (e.kind === 'alpha' || e.kind === 'monarch') ? 1.7 : 1; rig.position.y = moving ? Math.abs(Math.sin(e.anim)) * (e.kind === 'bear' || e.kind === 'golem' ? 0.07 : e.kind === 'monarch' ? 0.06 : 0.12) * base : 0; rig.rotation.x = moving ? Math.sin(e.anim) * 0.03 : Math.sin(e.anim * 0.7) * 0.012; if (e.lunge > 0) { e.lunge = Math.max(0, e.lunge - dt); rig.position.z = Math.sin((1 - e.lunge / lmax) * Math.PI) * 0.5 * base; if (e.kind === 'monarch') rig.rotation.x = -Math.sin((1 - e.lunge / lmax) * Math.PI) * 0.5; } else rig.position.z = 0; if (e.boss && e.model.root.userData.aura) e.model.root.userData.aura.intensity = 1.7 + Math.sin(state.t * 6) * 0.5;
  }
  function hitEnemy(e, dmg, source) {
    if (e.dead) return; e.hp -= dmg; e.flash = 1; e.alert = 3; if (e.hostile) e.barTimer = BAR_TIME; var lethal = e.hp <= 0, cls = source === 'arrow' ? 'dmg-arrow' : source === 'fireball' ? 'dmg-fire' : source === 'thorns' ? 'dmg-thorns' : (state.ironAxe || state.frostAxe || lethal) ? 'dmg-crit' : 'dmg-player'; spawnFloatText(e.x, enemyFloatY(e), e.z, '-' + Math.round(dmg), cls); var dx = e.x - player.x, dz = e.z - player.z, dd = Math.hypot(dx, dz) || 1, kb = (e.kind === 'monarch' ? 0.12 : 0.4) * Math.min(1, dmg / 12); e.x += dx / dd * kb; e.z += dz / dd * kb; var kn = Math.sqrt(e.x * e.x + e.z * e.z), klim = WORLD_R - 0.8; if (kn > klim) { e.x *= klim / kn; e.z *= klim / kn; } e.model.root.position.set(e.x, 0, e.z); sfx.hit(e.boss ? 1 : e.kind === 'rabbit' ? 0.5 : 0.8);
    if (e.hp <= 0) {
      e.dead = true; state.meat += e.meat || 1; spawnLootDrop(e.x, e.z, 'meat', Math.min(3, e.meat || 1)); var msg = e.kind === 'rabbit' ? 'Rabbit down: +1 raw meat' : e.kind === 'wolf' ? 'Wolf defeated: +1 raw meat' : e.kind === 'bear' ? 'Bear defeated: +3 raw meat' : e.kind === 'golem' ? 'Frost Golem shattered! +4 raw meat' : e.kind === 'monarch' ? 'Frost Monarch defeated! +6 raw meat, +2 goldfish' : 'Blood Alpha slain! +4 meat, +1 goldfish'; if (e.kind === 'rabbit') spawnFloatText(e.x, enemyFloatY(e) + 0.45, e.z, '+1 Meat', 'dmg-meat'); if (e.kind === 'rabbit' && Math.random() < e.baitCh) { state.bait += 1; msg += ' +1 bait'; } if (e.gold) state.goldfish += e.gold; toast(msg, 'success'); sfx.eat(0.45); if (e.boss) sfx.howl(0.5);
      if (e.kind === 'alpha' && !state.shardAlpha) { // first Blood Alpha kill awards Sun Shard #1
        state.shardAlpha = true; state.shards = Math.min(3, state.shards + 1);
        spawnFloatText(e.x, enemyFloatY(e) + 0.8, e.z, '+Sun Shard', 'dmg-shard');
        sfx.shard(); toast('Sun Shard #1 claimed from the Blood Alpha! (' + state.shards + '/3)', 'success'); updateHUD(); renderBuild(); saveGame();
      }
      if (e.kind === 'monarch') triggerVictory();
    }
  }
  function damagePlayer(dmg, dx, dz) {
    if (state.over || state.iframe > 0) return; if (state.frostArmor) dmg *= 0.6; // Frost Armor: 40% damage reduction
    state.iframe = 0.45; state.hp -= dmg; spawnFloatText(player.x, 2.85, player.z, '-' + Math.round(dmg), 'dmg-hurt'); shake = Math.min(0.85, shake + 0.45); sfx.hit(0.9); player.x += dx * 0.7; player.z += dz * 0.7; var pr = Math.sqrt(player.x * player.x + player.z * player.z), plim = WORLD_R - 1; if (pr > plim) { player.x *= plim / pr; player.z *= plim / pr; } if (state.hp <= 0) { state.hp = 0; gameOver(); }
  }
  function updateEntities(dt) {
    for (var i = entities.length - 1; i >= 0; i--) {
      var e = entities[i]; if (e.dead) { scene.remove(e.model.root); entities.splice(i, 1); continue; } var g = e.model.root, fl = Math.max(0, e.flash - dt * 4.5); e.flash = fl; g.scale.setScalar(1 + fl * 0.14); if (e.model.glb) setBobFlash(e.model.glb, fl); var dx = player.x - e.x, dz = player.z - e.z, d = Math.hypot(dx, dz) || 1, mv = false;
      if (e.kind === 'rabbit') {
        e.model.vx = 0; e.model.vz = 0; var sp = e.speed, ax = 0, az = 0; if (state.started && !state.over && d < 8.5) { ax = -dx / d; az = -dz / d; sp = 5.6; }
        else { e.wt -= dt; if (e.wt <= 0) { e.wt = rand(1.5, 4.5); var wa = rand(0, TAU); e.wx = Math.cos(wa); e.wz = Math.sin(wa); } ax = e.wx; az = e.wz; if (state.started && d < 4.5) { ax = 0; az = 0; } }
        if (ax || az) { moveEnt(e, ax, az, sp, dt, 0.9); mv = true; }
        if (e.model.glb) { e.model.glb.playClip(mv ? 'hop' : 'idle', mv ? (sp > 5 ? 2.0 : 1.6) : 0.8); g.position.y = 0; }
        else { e.anim += dt * (mv ? 11 : 3); g.position.y = mv ? Math.abs(Math.sin(e.anim)) * 0.18 : 0; e.model.rig.rotation.z = mv ? Math.sin(e.anim) * 0.06 : 0; }
      } else {
        var tx = player.x, tz = player.z, tb = null, kindP = true; var hunting = state.started && !state.over && (e.boss || state.bloodMoon || d < (e.kind === 'bear' ? 11 : e.kind === 'golem' ? 11.5 : 13));
        if (!hunting) {
          var bd = 1e9; for (var j = 0; j < buildings.length; j++) { var b = buildings[j], db = Math.sqrt(dist2(e.x, e.z, b.x, b.z)); if (db < bd && db < 24) { bd = db; tb = b; } } if (tb) { tx = tb.x; tz = tb.z; kindP = false; }
          else if (state.over || !state.started) { animateBeast(e, dt, false); continue; }
          else { e.wt -= dt; if (e.wt <= 0) { e.wt = rand(2, 5); var qa = rand(0, TAU); if (e.zone === 3 && Math.hypot(e.x, e.z) < ZONE_RUINS + 3) qa = Math.atan2(e.z, e.x) + rand(-0.5, 0.5); e.wx = Math.cos(qa); e.wz = Math.sin(qa); } moveEnt(e, e.wx, e.wz, e.speed * 0.32, dt, 0.45); animateBeast(e, dt, Math.hypot(e.model.vx, e.model.vz) > 0.001); continue; }
        }
        var ax2 = tx - e.x, az2 = tz - e.z, ad = Math.hypot(ax2, az2) || 1, reach = kindP ? e.radius + 0.85 : e.radius * 0.6 + tb.radius + 0.4;
        var isHeavy = e.kind === 'golem' || e.kind === 'monarch';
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
            if (e.atkCd > 0 && e.atkCd < 0.78) {
              var tk = 1 - e.atkCd / 0.78, rad = e.radius + 1.55;
              e.teleRing.visible = true; e.teleRing.scale.setScalar(rad * (0.45 + 0.55 * tk));
              e.teleRing.material.opacity = 0.25 + 0.55 * tk;
            } else e.teleRing.visible = false;
          }
          if (e.atkCd <= 0) {
            if (e.teleRing) e.teleRing.visible = false;
            e.atkCd = e.kind === 'bear' ? 1.55 : e.kind === 'golem' ? 2.05 : e.kind === 'monarch' ? 1.45 : e.kind === 'alpha' ? 1.05 : 1.15;
            e.lungeMax = e.kind === 'monarch' ? 0.62 : 0.28; e.lunge = e.lungeMax;
            if (kindP) {
              if (!isHeavy || Math.hypot(player.x - e.x, player.z - e.z) <= reach + 0.9) damagePlayer(e.dmg, ax2 / ad, az2 / ad);
            } else { tb.hp -= e.dmg; sfx.hit(0.3); if (tb.thorns > 0) hitEnemy(e, tb.thorns, 'thorns'); if (tb.hp <= 0) destroyBuilding(tb); }
          }
        }
        animateBeast(e, dt, Math.hypot(e.model.vx || 0, e.model.vz || 0) > 0.001);
      }
    }
  }
  function destroyBuilding(b) { var idx = buildings.indexOf(b); if (idx < 0) return; scene.remove(b.mesh); buildings.splice(idx, 1); toast((ITEMS[b.type] ? ITEMS[b.type].name : 'Building') + ' was destroyed!', 'error'); sfx.hit(1); renderBuild(); updateHUD(); saveGame(); } function removeHostilesAtDawn() { var alpha = false; for (var i = 0; i < entities.length; i++) { var e = entities[i]; if (e.kind === 'wolf') e.dead = true; else if (e.kind === 'alpha') { e.dead = true; alpha = true; } } if (alpha) toast('The Blood Alpha retreats into the pines...', 'warn'); }
  function weatherFor(day, night) { // 6-day cycle: Day 3/9/15/21/27 Blood Moon, Day 6/12/18/24/30 Blizzard, Night 5/11/17/23 Aurora
    if (state.victory) return 'clear';
    var d = day % 6;
    if (d === 0) return 'blizzard';
    if (night && d === 3) return 'blood';
    if (night && d === 5) return 'aurora';
    return 'clear';
  }
  function onNewDay() {
    saveGame(); // auto-save on every new day
    if (!state.started || state.over) return;
    if (state.day === 13) toast('Day 13 — Frost Golems now roam Frostpeak Ruins and join the night waves!', 'warn');
    else if (state.day === 30 && !state.victory && !state.siegeStarted) toast('Day 30 — the Final Siege arrives tonight! Build a Sun Beacon or prepare for the Frost Monarch.', 'warn');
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
        if (w === 'blood') { bmSpawned = 0; spawnT = 0.6; toast('BLOOD MOON! Day ' + state.day + ' night — the Blood Alpha hunts!', 'error'); sfx.howl(0.9); }
        else if (w === 'aurora') sfx.howl(0.3);
        else { toast('Night falls... wolves are prowling.', 'warn'); sfx.howl(0.42); }
        if (state.day === 30 && !state.victory && !state.siegeStarted) startFinalSiege('night');
      } else { removeHostilesAtDawn(); toast('Dawn breaks on Day ' + state.day + '.', 'success'); }
    }
  }
  function startFinalSiege(source, silent) {
    if (state.victory || state.siegeStarted) return null;
    state.siegeStarted = true; state.siege = true;
    var p = findBossSpawn(), boss = spawnEntity('monarch', p.x, p.z);
    if (!silent) {
      toast(source === 'beacon' ? 'The Sun Beacon flares — FINAL SIEGE! The Frost Monarch awakens!' : 'FINAL SIEGE! The Frost Monarch descends on Night 30!', 'error');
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
    doc.body.classList.remove('blood-moon-active'); state.bloodClass = false; snow.visible = false; // snow stops immediately
    clearHostiles(); closeBuild(); clearWorldFx(); showVictory(); sfx.victory(); saveGame(true);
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
      mitts.root.position.set(mitts.x, 0, mitts.z); mitts.root.rotation.y = mitts.face;
      mitts.glb.playClip(moved ? 'walk' : 'idle', moved ? 1.75 : 1);
    } else {
      mitts.anim += dt * (moved ? 9 : 2.5); mitts.rig.rotation.x = lerp(mitts.rig.rotation.x, 0, 1 - Math.exp(-dt * 10)); mitts.root.position.set(mitts.x, moved ? Math.abs(Math.sin(mitts.anim)) * 0.12 : 0, mitts.z); mitts.root.rotation.y = mitts.face; mitts.rig.rotation.z = moved ? Math.sin(mitts.anim) * 0.08 : Math.sin(state.t * 2.2) * 0.02;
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
  function thawCompanion(c, spot) { c.x = spot.x; c.z = spot.z; c.face = 0; c.root.visible = true; c.root.position.set(c.x, 0, c.z); c.root.rotation.y = 0; }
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
    bran.root.position.set(bran.x, 0, bran.z); bran.root.rotation.y = bran.face;
    if (bran.glb) bran.glb.playClip(moved ? 'walk' : 'idle', moved ? 1.7 : 1);
    else { bran.anim += dt * (moved ? 9 : 2.4); bran.rig.position.y = moved ? Math.abs(Math.sin(bran.anim)) * 0.09 : Math.sin(state.t * 2.1) * 0.015; bran.rig.rotation.x = lerp(bran.rig.rotation.x, mining ? -0.08 + Math.sin(state.t * 10) * 0.24 : 0, 1 - Math.exp(-dt * 12)); bran.rig.rotation.z = moved ? Math.sin(bran.anim) * 0.05 : 0; }
  }
  function lyraShoot(e) {
    var g = new THREE.Group(), shaft = cyl(0.035, 0.035, 0.95, mat(0x7a5230), 5); shaft.rotation.x = Math.PI / 2; g.add(shaft); var tip = cone(0.085, 0.24, basic(0xbfe9ff), 6); tip.rotation.x = Math.PI / 2; tip.position.z = 0.58; tip.castShadow = false; g.add(tip); g.add(glowSprite(glowTex('150,220,255'), 1.4, 0.6));
    g.position.set(lyra.x + Math.sin(lyra.face) * 0.5, 1.55, lyra.z + Math.cos(lyra.face) * 0.5); scene.add(g);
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
    lyra.root.position.set(lyra.x, 0, lyra.z); lyra.root.rotation.y = lyra.face;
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
    var i, o, d, best = null, kind = '', bd = 1e9;
    for (i = 0; i < entities.length; i++) { o = entities[i]; if (o.dead || !o.hostile) continue; d = Math.sqrt(dist2(player.x, player.z, o.x, o.z)); if (d < 2.2 + o.radius * 0.9 && forwardDot(o.x, o.z) > 0.2 && d < bd) { bd = d; best = o; kind = 'enemy'; } }
    if (!best) for (i = 0; i < entities.length; i++) { o = entities[i]; if (o.dead || o.hostile) continue; d = Math.sqrt(dist2(player.x, player.z, o.x, o.z)); if (d < 2.2 + o.radius && forwardDot(o.x, o.z) > 0.3 && d < bd) { bd = d; best = o; kind = 'rabbit'; } }
    if (!best) {
      var res = null, td = 1e9, resKind = '';
      for (i = 0; i < trees.length; i++) { o = trees[i]; if (!o.alive) continue; d = Math.sqrt(dist2(player.x, player.z, o.x, o.z)); if (d < 2.95 && forwardDot(o.x, o.z) > 0.2 && d < td) { td = d; res = o; resKind = 'tree'; } }
      for (i = 0; i < rocks.length; i++) { o = rocks[i]; if (!o.alive) continue; d = Math.sqrt(dist2(player.x, player.z, o.x, o.z)); if (d < 2.85 && forwardDot(o.x, o.z) > 0.2 && d < td) { td = d; res = o; resKind = 'rock'; } }
      for (i = 0; i < nodes.length; i++) { o = nodes[i]; if (!o.alive) continue; d = Math.sqrt(dist2(player.x, player.z, o.x, o.z)); if (d < 3.25 && forwardDot(o.x, o.z) > 0.2 && d < td) { td = d; res = o; resKind = o.kind; } }
      if (res) { best = res; kind = resKind; }
    }
    state.target = best; state.targetKind = kind; return best;
  }
  function autoAction() {
    if (player.swing > 0 || player.chopCd > 0 || !state.started || state.over) return;
    var t = state.target, kind = state.targetKind; if (!t) return; var dmg = combatDmg();
    if (kind === 'enemy' || kind === 'rabbit') { if (t.dead) return; player.swing = 0.34; player.chopCd = kind === 'enemy' ? (state.frostAxe ? 0.3 : state.ironAxe ? 0.36 : 0.48) : 0.5; hitEnemy(t, dmg, 'player'); return; }
    if (kind === 'tree' && t.alive) {
      player.swing = 0.34; player.chopCd = state.frostAxe ? 0.3 : state.ironAxe ? 0.36 : 0.52; t.hp -= 1; t.shake = 0.35; t.barTimer = BAR_TIME; sfx.chop();
      spawnLootDrop(t.x, t.z, 'wood', 1);
      if (t.hp <= 0) { t.alive = false; t.falling = 0.001; t.fallDir = Math.atan2(t.x - player.x, t.z - player.z); t.regrow = rand(42, 75); var w = (state.ironAxe || state.frostAxe) ? 3 : 2; state.wood += w; spawnLootDrop(t.x, t.z, 'wood', w); spawnFloatText(t.x, treeFloatY(t), t.z, '+' + w + ' Wood', 'dmg-wood'); toast('+' + w + ' wood', 'success'); sfx.chop(1.2); }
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
    return best;
  }
  function doInteract() {
    if (!state.started || state.over || state.paused) return; var it = getInteract(); if (!it) return;
    if (it.type === 'thaw') {
      var who = it.npc || 'mitts', nm = who === 'bran' ? 'Bran' : who === 'lyra' ? 'Lyra' : 'Mitts';
      if (!state.fireLit) { toast('Light the campfire first to thaw ' + nm + '.', 'warn'); sfx.deny(); return; }
      if (who === 'mitts') { state.thawed = true; crystal.visible = false; mitts.root.visible = true; mitts.x = crystal.position.x; mitts.z = crystal.position.z; mitts.root.position.set(mitts.x, 0, mitts.z); mitts.state = 'seek'; mitts.target = null; mitts.idleT = 2; sfx.fire(); toast('Mitts is thawed! They will chop trees and haul wood back to camp.', 'success'); }
      else if (who === 'bran') { state.branThawed = true; branCrystal.group.visible = false; thawCompanion(bran, BRAN_SPOT); bran.state = 'mine'; bran.target = null; bran.swingT = 0; sfx.fire(); toast('Bran the miner is thawed! He will mine Iron Veins and Frost Crystals for you.', 'success'); }
      else { state.lyraThawed = true; lyraCrystal.group.visible = false; thawCompanion(lyra, LYRA_SPOT); lyra.shootCd = 0.8; lyra.shooting = 0; sfx.fire(); toast('Lyra the ranger is thawed! She will follow you and loose arrows at hostiles.', 'success'); }
      saveGame(); // auto-save on companion unlock
    } else if (it.type === 'campfire') {
      var k = it.kind; if (k === 'relight') { if (state.wood < 1) { toast('Need 1 wood to relight the campfire.', 'error'); sfx.deny(); return; } state.wood -= 1; state.fireLit = true; state.fuel = Math.max(state.fuel, 30); sfx.fire(); toast('Campfire relit!', 'success'); }
      else if (k === 'stoke') { if (state.wood < 1) { toast('Need 1 wood to stoke the fire.', 'error'); sfx.deny(); return; } state.wood -= 1; state.fuel = Math.min(FIRE_MAX[state.fireLevel], state.fuel + 25); sfx.fire(); toast('Campfire stoked (+25 fuel)', 'success'); }
      else if (k === 'cook') { state.meat -= 1; state.cooked += 1; sfx.cook(); toast('Cooked 1 meat. Press E to eat.', 'success'); }
      else if (k === 'upgrade') { pay(UP_COST[state.fireLevel]); state.fireLevel += 1; state.fuel = Math.min(FIRE_MAX[state.fireLevel], state.fuel + 45); state.fireLit = true; sfx.build(); toast('Campfire upgraded to Level ' + state.fireLevel + ' (' + (FIRE_NAMES[state.fireLevel] || '') + ')! Warmth radius ' + FIRE_WARM[state.fireLevel] + 'm.', 'success'); renderBuild(); updateHUD(); saveGame(); }
      else toast('Gather wood and stone to stoke or upgrade the fire.', 'warn');
    } else if (it.type === 'brazier') {
      var b = it.b; if (state.wood >= 1 && b.fuel < 99) { var relit = b.fuel <= 0; state.wood -= 1; b.fuel = Math.min(100, b.fuel + 30); sfx.fire(); toast(relit ? 'Brazier relit (+30 fuel)' : 'Brazier stoked (+30 fuel)', 'success'); }
      else if (b.fuel >= 99) toast('Brazier is already roaring.', 'warn'); else { toast('Need 1 wood to stoke the brazier.', 'error'); sfx.deny(); }
    } else if (it.type === 'pond') {
      if (state.bait < 1) { toast('No bait! Hunt snow rabbits for bait.', 'warn'); sfx.deny(); return; } state.bait -= 1; var r = Math.random(); rippleAnim = 0.001; sfx.fish(); if (r < 0.42) { state.meat += 1; toast('Caught a trout! +1 raw meat', 'success'); }
      else if (r < 0.62) { state.meat += 2; toast('Caught a salmon! +2 raw meat', 'success'); }
      else if (r < 0.72) { state.goldfish += 1; toast('A golden fish! +1 goldfish', 'success'); }
      else if (r < 0.88) { state.meat += 1; state.bait += 1; toast('Caught a trout and some bait! +1 meat, +1 bait', 'success'); }
      else { state.bait += 1; toast('An old boot... at least there is bait inside. +1 bait', 'warn'); }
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
      state.iron += 3; state.crystal += 2;
      spawnLootDrop(trader.x, trader.z, 'iron', 2); spawnLootDrop(trader.x, trader.z, 'crystal', 2);
      spawnFloatText(trader.x, 2.5, trader.z, '+3 Iron +2 Crystal', 'dmg-shard');
      sfx.shard(); toast('Traded with the Wandering Trader: +3 Iron, +2 Crystal!', 'success'); updateHUD(); renderBuild(); saveGame();
    }
  }
  function eat() {
    if (!state.started || state.over || state.paused) return; if (state.cooked < 1) { toast(state.meat > 0 ? 'Cook raw meat at the campfire first (SPACE).' : 'No cooked meat — hunt, fish, then cook.', 'warn'); sfx.deny(); return; } state.cooked -= 1; state.hunger = Math.min(100, state.hunger + 34); state.hp = Math.min(100, state.hp + 10); state.warmth = Math.min(maxWarmth(), state.warmth + 6); sfx.eat(1.1); toast('Ate cooked meat (+34 hunger)', 'success');
  }
  function updatePlayer(dt) {
    state.iframe = Math.max(0, state.iframe - dt); var ix = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + joy.x; var iz = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - joy.y; var mag = Math.hypot(ix, iz); if (mag > 1) { ix /= mag; iz /= mag; mag = 1; } var az = CAMS[camI].az, gx = ix * Math.cos(az) - iz * Math.sin(az), gz = -ix * Math.sin(az) - iz * Math.cos(az), moving = mag > 0.12;
    if (moving) {
      player.x += gx * 6.4 * dt; player.z += gz * 6.4 * dt; var ty = Math.atan2(gx, gz), dy = ty - player.yaw; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU; player.yaw += dy * Math.min(1, dt * 15);
    }
    collidePlayer(); player.zoneCd = Math.max(0, player.zoneCd - dt); var zn = zoneAt(player.x, player.z); if (zn.id !== player.zone) { var zUp = zn.id > player.zone; player.zone = zn.id; updateZoneBadge(); if (state.started && !state.over && player.zoneCd <= 0) { player.zoneCd = 2.5; toast((zUp ? 'Entering ' : 'Back to ') + zn.name + ' — cold ' + zn.cold + 'x', zn.id === 3 ? 'warn' : ''); } } player.anim += dt * (moving ? 9.5 : 3);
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
    dude.root.position.set(player.x, 0, player.z); dude.root.rotation.y = player.yaw; player.chopCd = Math.max(0, player.chopCd - dt); findAutoTarget(); autoAction();
  }
  function collidePlayer() {
    var pr = 0.55; function push(ox, oz, orad) { var dx = player.x - ox, dz = player.z - oz, d = Math.hypot(dx, dz), m = orad + pr; if (d < m) { if (d < 0.001) { dx = 1; dz = 0; d = 1; } player.x = ox + dx / d * m; player.z = oz + dz / d * m; } } push(0, 0, 1.7); if (!state.thawed) push(crystal.position.x, crystal.position.z, 0.9); var i, o; for (i = 0; i < buildings.length; i++) { o = buildings[i]; push(o.x, o.z, o.type === 'fence' ? 0.75 : o.type === 'stone_wall' ? 0.85 : o.radius * 0.82); } for (i = 0; i < trees.length; i++) { o = trees[i]; if (o.alive) push(o.x, o.z, 0.6 * o.group.scale.x + 0.12); } for (i = 0; i < rocks.length; i++) { o = rocks[i]; if (o.alive) push(o.x, o.z, 0.7 * o.group.scale.x); }
    for (i = 0; i < nodes.length; i++) { o = nodes[i]; if (o.alive) push(o.x, o.z, 0.95); }
    if (!state.branThawed) push(BRAN_SPOT.x, BRAN_SPOT.z, 0.95);
    if (!state.lyraThawed) push(LYRA_SPOT.x, LYRA_SPOT.z, 0.95);
    push(shrine.x, shrine.z, 2.2);
    var rr = Math.sqrt(player.x * player.x + player.z * player.z), rlim = WORLD_R - 1.0; if (rr > rlim) { player.x *= rlim / rr; player.z *= rlim / rr; }
  }
  function updateSurvival(dt) {
    var mx = maxWarmth(), nearFire = false, nearCabin = false, i, b, d; if (state.fireLit) { state.fuel -= dt * FIRE_DRAIN[state.fireLevel]; if (state.fuel <= 0) { state.fuel = 0; state.fireLit = false; toast('The campfire has gone out! Press SPACE near it to relight it.', 'error'); sfx.howl(0.3); } } if (state.fireLit && Math.sqrt(dist2(player.x, player.z, 0, 0)) < FIRE_WARM[state.fireLevel]) nearFire = true; for (i = 0; i < buildings.length; i++) { b = buildings[i]; d = Math.sqrt(dist2(player.x, player.z, b.x, b.z)); if (b.type === 'brazier' && b.fuel > 0 && d < 5.5) nearFire = true; if (b.type === 'cabin' && d < 7.6) { nearCabin = true; nearFire = true; } if (b.type === 'flame_tower' && d < 6.5) nearFire = true; if (b.type === 'forge' && d < 5.5) nearFire = true; } // warm auras: brazier 5.5m, cabin 7.6m, Flame Tower 6.5m, Forge 5.5m
    var drain = state.isNight ? (state.bloodMoon ? 2.2 : 1.45) : 0.8; if (state.blizzard) drain *= 1.45; // Blizzard days: 1.45x cold drain
    if (state.aurora) drain *= 0.65; // Aurora Night: 0.65x cold drain
    drain *= zoneAt(player.x, player.z).cold; if (state.frostArmor) drain *= 0.35; else if (state.furCoat) drain *= 0.62; // Zone 1 Camp Clearing 1x, Zone 2 Frozen Pines 1.55x, Zone 3 Frostpeak Ruins 2.2x; Frost Armor 65% cold reduction, Fur Coat 38%
    state.warmth = nearFire ? Math.min(mx, state.warmth + dt * (state.isNight ? 9 : 7)) : Math.max(0, state.warmth - dt * drain); state.hunger = Math.max(0, state.hunger - dt * 0.62); var dmg = (state.warmth <= 0 ? 2.6 : 0) + (state.hunger <= 0 ? 1.3 : 0); if (dmg > 0) { state.hp -= dt * dmg; if (state.hp <= 0) { state.hp = 0; gameOver(); return; } }
    else if (state.hunger > 35 && state.warmth > 20) state.hp = Math.min(100, state.hp + dt * (nearCabin ? 2.3 : 1.1));
    warnT -= dt; if (warnT <= 0) { warnT = 6; if (state.warmth > 0 && state.warmth < 25) toast(state.blizzard ? 'Freezing! Blizzard winds cut through — find warmth fast.' : 'Freezing! Warm up by a lit fire.', 'warn'); else if (state.hunger < 20 && state.hunger > 0) toast('Starving! Eat cooked meat (E).', 'warn'); else if (state.hp < 30) toast('Health low! Eat, warm up and fight back.', 'warn'); }
  }

  /* ---------------------------------------------------------------- Buildings, arrows, nature & fire animation */
  function fireArrow(b, target) {
    var g = new THREE.Group(), shaft = cyl(0.035, 0.035, 0.95, mat(0x7a5230), 5); shaft.rotation.x = Math.PI / 2; g.add(shaft); var tip = cone(0.09, 0.26, basic(0xffe27a), 6); tip.rotation.x = Math.PI / 2; tip.position.z = 0.58; tip.castShadow = false; g.add(tip); var gl = glowSprite(fireGlowTex, 1.6, 0.7); g.add(gl); g.position.set(b.x, 4.55, b.z); scene.add(g); arrows.push({ g: g, target: target, life: 2.2, dmg: 14 + state.day * 2 }); if (state.t - arrowsFired > 0.3) { arrowsFired = state.t; sfx.arrow(0.6); }
  }
  function fireFireball(b, target) { // Flame Tower projectile: glowing fireball, 42 dmg, 17m range
    var g = new THREE.Group(), core = sph(0.36, basic(0xffd35a), 10, 8); core.castShadow = false; g.add(core);
    g.add(glowSprite(glowTex('255,150,50'), 3.2, 0.95)); g.add(glowSprite(fireGlowTex, 2.0, 0.7));
    g.add(new THREE.PointLight(0xff8a3a, 1.5, 9, 1.8));
    g.position.set(b.x, b.muzzleY || 5.4, b.z); scene.add(g);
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
      var ty = e.kind === 'alpha' ? 1.9 : e.kind === 'monarch' ? 2.8 : e.kind === 'bear' ? 1.4 : e.kind === 'golem' ? 1.7 : 0.9, dx = e.x - a.g.position.x, dy = ty - a.g.position.y, dz = e.z - a.g.position.z, spd = a.speed || 19, d = Math.hypot(dx, dy, dz) || 1; if (d < 0.8 || d < spd * dt) { hitEnemy(e, a.dmg, a.fire ? 'fireball' : 'arrow'); scene.remove(a.g); arrows.splice(i, 1); continue; } a.g.position.x += dx / d * spd * dt; a.g.position.y += dy / d * spd * dt; a.g.position.z += dz / d * spd * dt; a.g.lookAt(e.x, ty, e.z);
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
              var by = b.type === 'flame_tower' ? 5.35 : 1.55;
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
  var CAMS = [{ n: 'Classic', d: 21, az: deg(45), el: deg(36) }, { n: 'Close', d: 15.5, az: deg(36), el: deg(32) }, { n: 'Wide', d: 28, az: deg(53), el: deg(42) }, { n: 'West Orbit', d: 21, az: deg(-40), el: deg(35) }, { n: 'North Orbit', d: 23, az: deg(135), el: deg(39) }]; var camI = 0, camPos = new THREE.Vector3(), camLook = new THREE.Vector3(player.x, 1.1, player.z), camSnap = true, shake = 0; function cycleCamera() { camI = (camI + 1) % CAMS.length; toast('Camera: ' + CAMS[camI].n + ' (' + (camI + 1) + '/' + CAMS.length + ')'); }
  function updateCamera(dt) {
    var m = CAMS[camI], k = 1 - Math.exp(-dt * 6); camLook.x = lerp(camLook.x, player.x, k); camLook.y = lerp(camLook.y, 1.1, k); camLook.z = lerp(camLook.z, player.z, k); var ce = Math.cos(m.el) * m.d, dx = camLook.x + Math.sin(m.az) * ce, dy = Math.sin(m.el) * m.d, dz = camLook.z + Math.cos(m.az) * ce; if (camSnap) { camPos.set(dx, dy, dz); camSnap = false; } else { camPos.x = lerp(camPos.x, dx, 1 - Math.exp(-dt * 4.2)); camPos.y = lerp(camPos.y, dy, 1 - Math.exp(-dt * 4.2)); camPos.z = lerp(camPos.z, dz, 1 - Math.exp(-dt * 4.2)); } shake = Math.max(0, shake - dt * 3.5); camera.position.set(camPos.x + (shake ? Math.sin(state.t * 70) * shake * 0.25 : 0), camPos.y + (shake ? Math.cos(state.t * 63) * shake * 0.2 : 0), camPos.z); camera.lookAt(camLook);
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
  function enemyBarY(e) { return (e.model.root.position.y || 0) + (e.kind === 'monarch' ? 5.55 : e.boss ? 4.05 : e.kind === 'bear' ? 3.2 : e.kind === 'golem' ? 3.85 : e.kind === 'rabbit' ? 1.6 : 2.45); }
  function enemyFloatY(e) { return (e.model.root.position.y || 0) + (e.kind === 'monarch' ? 4.6 : e.boss ? 3.0 : e.kind === 'bear' ? 2.4 : e.kind === 'golem' ? 2.95 : e.kind === 'rabbit' ? 1.05 : 1.75); }
  function enemyLabel(e) { return e.kind === 'monarch' ? 'Frost Monarch' : e.boss ? 'Blood Alpha' : e.kind === 'bear' ? 'Bear' : e.kind === 'wolf' ? 'Wolf' : e.kind === 'golem' ? 'Frost Golem' : e.kind === 'rabbit' ? 'Rabbit' : (e.kind || 'Enemy'); }
  function treeBarY(t) { var sc = (t.group && t.group.scale.x) || t.baseS || 1; return 4.75 * sc + 0.45; }
  function treeFloatY(t) { var sc = (t.group && t.group.scale.x) || t.baseS || 1; return 3.75 * sc; }
  function rockBarY(t) { var k = t.baseS ? (t.group.scale.x / t.baseS) : 1; return ((t.barH || 1.4) + 0.38) * k; }
  function rockFloatY(t) { var k = t.baseS ? (t.group.scale.x / t.baseS) : 1; return (t.barH || 1.4) * 0.82 * k; }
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
      if ((kind === 'enemy' || kind === 'rabbit') && !tg.dead) { if (projectFx(tg.x, enemyBarY(tg), tg.z, w, h)) drawBar(bi++, kind === 'rabbit' ? 'rabbit' : (tg.boss ? 'boss' : 'enemy'), enemyLabel(tg), tg.hp, tg.maxHp); }
      else if (kind === 'tree' && tg.alive) { if (projectFx(tg.x, treeBarY(tg), tg.z, w, h)) drawBar(bi++, 'tree', 'Tree', tg.hp, tg.maxHp || 3); }
      else if (kind === 'rock' && tg.alive) { if (projectFx(tg.x, rockBarY(tg), tg.z, w, h)) drawBar(bi++, 'rock', 'Rock', tg.hp, tg.maxHp || 4); }
      else if ((kind === 'iron' || kind === 'crystal') && tg.alive) { if (projectFx(tg.x, nodeBarY(tg), tg.z, w, h)) drawBar(bi++, kind, kind === 'iron' ? 'Iron Vein' : 'Frost Crystal', tg.hp, tg.maxHp); }
    }
    for (i = 0; i < entities.length; i++) {
      var e = entities[i]; if (e.dead || e === tg || e.kind === 'rabbit' || !(e.barTimer > 0)) continue;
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
  var SNOW_N = 300, snowPos = new Float32Array(SNOW_N * 3), snowVel = new Float32Array(SNOW_N); for (var ni = 0; ni < SNOW_N; ni++) { snowPos[ni * 3] = rand(-24, 24); snowPos[ni * 3 + 1] = rand(0, 22); snowPos[ni * 3 + 2] = rand(-24, 24); snowVel[ni] = rand(1.4, 3.4); } var snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3)); var flakeTex = (function () { var c = doc.createElement('canvas'); c.width = c.height = 32; var g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  var snowMat = new THREE.PointsMaterial({ size: 0.17, map: flakeTex, transparent: true, opacity: 0.9, depthWrite: false, sizeAttenuation: true, alphaTest: 0.02 }); var snow = new THREE.Points(snowGeo, snowMat); snow.frustumCulled = false; scene.add(snow);
  function updateSnow(dt) {
    var stopped = state.victory; snow.visible = !stopped; if (stopped) return; // Victory stops the snow
    var bliz = state.blizzard && !state.victory, fall = bliz ? 2.5 : 1, wind = bliz ? (Math.sin(state.t * 1.7) * 1.2 + 3.2) : 0.22, sway = bliz ? 1.1 : 0.35;
    snowMat.size = bliz ? 0.23 : 0.17; snowMat.opacity = bliz ? 0.96 : (state.isNight ? 0.62 : 0.9);
    snow.position.set(player.x, 0, player.z); for (var i = 0; i < SNOW_N; i++) { var j = i * 3; snowPos[j + 1] -= snowVel[i] * fall * dt; snowPos[j] += (Math.sin(state.t * 0.7 + i) * sway + wind) * dt; snowPos[j + 2] += Math.cos(state.t * 0.6 + i * 1.7) * (bliz ? 0.9 : 0.2) * dt; if (snowPos[j + 1] < -0.2) { snowPos[j + 1] = rand(18, 24); snowPos[j] = rand(-24, 24); snowPos[j + 2] = rand(-24, 24); } if (snowPos[j] > 25) snowPos[j] -= 50; if (snowPos[j] < -25) snowPos[j] += 50; if (snowPos[j + 2] > 25) snowPos[j + 2] -= 50; if (snowPos[j + 2] < -25) snowPos[j + 2] += 50; } snowGeo.attributes.position.needsUpdate = true;
  }
  var ENV = { skyDay: new THREE.Color(0xaad4f5), skyDusk: new THREE.Color(0xee9c68), skyNight: new THREE.Color(0x0c1930), skyBlood: new THREE.Color(0x3a0c16), skyAurora: new THREE.Color(0x062e2c), skyAuroraGlow: new THREE.Color(0x22c8a8), skyBlizzard: new THREE.Color(0x9fb4cc), skyVictory: new THREE.Color(0xffb862), skyVictoryGlow: new THREE.Color(0xfff0bc), sunDay: new THREE.Color(0xfff8eb), sunNight: new THREE.Color(0xa4bcff), sunBlood: new THREE.Color(0xff6a6a), sunAurora: new THREE.Color(0x8affd8), sunBlizzard: new THREE.Color(0xd0deee), sunVictory: new THREE.Color(0xffd680), hSkyDay: linColor(new THREE.Color(0xf0f7ff)), hSkyNight: linColor(new THREE.Color(0x324672)), hSkyBlood: linColor(new THREE.Color(0x6c2838)), hSkyAurora: linColor(new THREE.Color(0x42deb8)), hSkyBlizzard: linColor(new THREE.Color(0xb4c8de)), hGndDay: linColor(new THREE.Color(0x86a8d6)), hGndNight: linColor(new THREE.Color(0x1a243c)), hGndAurora: linColor(new THREE.Color(0x10544e)), hGndVictory: linColor(new THREE.Color(0x9a724a)), hGndBlizzard: linColor(new THREE.Color(0x3a4d66)) }; ['sunDay', 'sunNight', 'sunBlood', 'sunAurora', 'sunBlizzard', 'sunVictory'].forEach(function (k) { linColor(ENV[k]); });
  function updateSky() {
    var tod = state.tod, night = state.isNight, k = clamp(tod / DAY_LEN, 0, 1), bg = scene.background, dayF = night ? 0 : clamp(Math.min(k / 0.09, (1 - k) / 0.11), 0, 1);
    var bloodK = state.bloodMoon ? 1 : 0, auroraOn = state.aurora && !state.victory, blizOn = state.blizzard && !state.victory, exposure = BASE_EXPOSURE;
    if (state.victory) { // Victory: golden sunrise over the valley
      var vp = 0.5 + 0.5 * Math.sin(state.t * 0.22);
      bg.copy(ENV.skyDay).lerp(ENV.skyVictory, 0.78).lerp(ENV.skyVictoryGlow, 0.16 + vp * 0.1);
      scene.fog.color.copy(bg); scene.fog.near = 50; scene.fog.far = 160;
      sun.color.copy(ENV.sunVictory); sun.intensity = 1.35; sun.position.set(player.x - 18, 12, player.z - 17);
      hemi.color.copy(ENV.hSkyDay).lerp(ENV.skyVictoryGlow, 0.5); hemi.groundColor.copy(ENV.hGndVictory); hemi.intensity = 0.66;
      rim.color.setHex(0xffd6a0); rim.intensity = 0.5; rimWarm.color.setHex(0xffb060); rimWarm.intensity = 0.34; exposure = BASE_EXPOSURE * 1.08;
    } else if (night) {
      if (auroraOn) { // Aurora Night: emerald-teal sky glow
        var ap = 0.5 + 0.5 * Math.sin(state.t * 0.9);
        bg.copy(ENV.skyAurora).lerp(ENV.skyAuroraGlow, 0.4 + ap * 0.28);
        scene.fog.color.copy(bg); scene.fog.near = 28; scene.fog.far = 92;
        sun.color.copy(ENV.sunAurora); sun.intensity = 0.62; sun.position.set(player.x - 15, 25, player.z - 9);
        hemi.color.copy(ENV.hSkyAurora); hemi.groundColor.copy(ENV.hGndAurora); hemi.intensity = 0.56;
        rim.color.setHex(0x5affd6); rim.intensity = 0.62; rimWarm.color.setHex(0x4fd6c4); rimWarm.intensity = 0.18; exposure = BASE_EXPOSURE * 1.1;
      } else {
        bg.copy(ENV.skyNight).lerp(ENV.skyBlood, bloodK * 0.9); if (blizOn) bg.lerp(ENV.skyBlizzard, 0.42);
        scene.fog.color.copy(bg); scene.fog.near = blizOn ? 17 : 24; scene.fog.far = blizOn ? 58 : (bloodK ? 62 : 78);
        sun.color.copy(ENV.sunNight).lerp(ENV.sunBlood, bloodK); if (blizOn) sun.color.lerp(ENV.sunBlizzard, 0.5);
        sun.intensity = blizOn ? 0.36 : (bloodK ? 0.62 : 0.42); sun.position.set(player.x - 15, 25, player.z - 9);
        hemi.color.copy(ENV.hSkyNight).lerp(ENV.hSkyBlood, bloodK); if (blizOn) hemi.color.lerp(ENV.hSkyBlizzard, 0.5);
        hemi.groundColor.copy(ENV.hGndNight); hemi.intensity = blizOn ? 0.42 : (bloodK ? 0.42 : 0.36);
        rim.color.setHex(0xbfd8ff); rim.intensity = 0.34; rimWarm.color.setHex(0xffbf88); rimWarm.intensity = 0.1; exposure = BASE_EXPOSURE * 1.1;
      }
    } else {
      bg.copy(ENV.skyNight).lerp(ENV.skyDay, dayF);
      var dusk = clamp(1 - Math.min(k, 1 - k) / 0.16, 0, 1); if (dusk > 0) bg.lerp(ENV.skyDusk, dusk * 0.55 * Math.max(dayF, 0.35));
      if (blizOn) bg.lerp(ENV.skyBlizzard, 0.62); // Blizzard: overcast grey-blue sky, closer fog
      scene.fog.color.copy(bg); scene.fog.near = blizOn ? 18 : 58; scene.fog.far = blizOn ? 72 : 165;
      sun.color.copy(ENV.sunDay); if (blizOn) sun.color.lerp(ENV.sunBlizzard, 0.55); sun.intensity = (0.35 + 0.92 * dayF) * (blizOn ? 0.65 : 1);
      var ang = k * Math.PI; sun.position.set(player.x + Math.cos(ang) * 22, Math.max(9, 7 + Math.sin(ang) * 30), player.z + 13);
      hemi.color.copy(ENV.hSkyNight).lerp(ENV.hSkyDay, dayF); if (blizOn) hemi.color.lerp(ENV.hSkyBlizzard, 0.55);
      hemi.groundColor.copy(ENV.hGndNight).lerp(ENV.hGndDay, dayF); if (blizOn) hemi.groundColor.lerp(ENV.hGndBlizzard, 0.5); hemi.intensity = 0.36 + 0.42 * dayF;
      rim.color.setHex(blizOn ? 0xcbd8e6 : 0xbfd8ff); rim.intensity = blizOn ? 0.26 : 0.44; rimWarm.color.setHex(0xffbf88); rimWarm.intensity = blizOn ? 0.06 : 0.17; exposure = BASE_EXPOSURE;
    }
    renderer.toneMappingExposure = exposure;
    sun.target.position.set(player.x, 0, player.z); sun.target.updateMatrixWorld();
    rim.position.set(player.x - 14, 11, player.z + 18); rim.target.position.set(player.x, 1.2, player.z); rim.target.updateMatrixWorld();
    rimWarm.position.set(player.x + 13, 5, player.z - 12); rimWarm.target.position.set(player.x, 1, player.z); rimWarm.target.updateMatrixWorld();
    if (state.bloodClass !== state.bloodMoon) { state.bloodClass = state.bloodMoon; doc.body.classList.toggle('blood-moon-active', !!state.bloodMoon); }
  }
  function updateHUD() {
    setText('val-hp', Math.ceil(state.hp)); setBar('bar-hp', state.hp); setText('val-warmth', Math.ceil(state.warmth)); setBar('bar-warmth', state.warmth / maxWarmth() * 100); setText('val-hunger', Math.ceil(state.hunger)); setBar('bar-hunger', state.hunger); setText('campfire-status', state.fireLit ? 'Lv ' + state.fireLevel + ' · ' + Math.round(state.fuel / FIRE_MAX[state.fireLevel] * 100) + '% fuel' : 'Out — relight it!'); setText('res-wood', state.wood); setText('res-stone', state.stone); setText('res-meat', state.meat); setText('res-cooked', state.cooked); setText('res-bait', state.bait); setText('res-goldfish', state.goldfish); setText('res-iron', state.iron); setText('res-crystal', state.crystal); setText('res-shards', state.shards + '/3'); updateZoneBadge();
    setText('day-display', 'Day ' + state.day + (state.endless ? ' · Endless' : '')); var tod = state.tod, w = state.weather;
    var phase = state.victory ? 'Golden Sunrise' : w === 'blood' ? 'Blood Moon' : w === 'aurora' ? 'Aurora Night' : w === 'blizzard' ? (state.isNight ? 'Blizzard Night' : 'Blizzard') : state.isNight ? 'Night' : tod < DAY_LEN * 0.32 ? 'Morning' : tod < DAY_LEN * 0.72 ? 'Afternoon' : 'Dusk'; setText('phase-display', phase);
    var ticon = state.victory ? '🌅' : w === 'blood' ? '🌕' : w === 'aurora' ? '🌌' : w === 'blizzard' ? '❄️' : state.isNight ? '🌙' : tod < DAY_LEN * 0.32 ? '🌅' : tod < DAY_LEN * 0.72 ? '☀️' : '🌇'; setText('time-icon', ticon);
    var obj; if (!state.fireLit) obj = 'The campfire is out! Gather wood and relight it with SPACE.';
    else if (!state.thawed) obj = 'Thaw Mitts from the glowing ice crystal near camp with SPACE.';
    else if (state.fuel < FIRE_MAX[state.fireLevel] * 0.3) obj = 'Campfire fuel is low — gather wood and stoke it with SPACE.';
    else if (state.meat > 0 && state.hunger < 60) obj = 'Cook raw meat at the campfire (SPACE), then eat it (E).';
    else if (state.siege) obj = 'FINAL SIEGE — defeat the Frost Monarch! Sun Shards: ' + state.shards + '/3.';
    else if (state.victory) obj = state.endless ? 'Endless mode — winter is broken. Build, explore and survive as long as you like.' : 'Victory! The Frost Monarch is defeated and the winter is broken.';
    else if (state.isNight) obj = w === 'blood' ? 'Survive the Blood Moon! Watchtowers, walls and brazier light help.' : w === 'aurora' ? 'Aurora Night: emerald-teal skies ease the cold (0.65x drain). Stay warm and survive.' : 'Night is here. Stay warm, defend camp and outlast the cold.';
    else if (state.day >= 30) obj = 'Day 30 — the Final Siege arrives tonight! Build a Sun Beacon with 3 Sun Shards (B), then press SPACE at it to face the Frost Monarch.';
    else if (buildings.length < 1) obj = 'Gather wood and stone, then build defenses (B or hotkeys 1-4).';
    else if (!shrine.claimed) obj = 'Head past 22m: mine Iron & Crystal nodes, thaw Bran and Lyra, and claim Sun Shard #2 at the Ancient Sun Shrine.';
    else if (state.shards >= 3 && countBuildings('sun_beacon') < 1) obj = 'You hold 3 Sun Shards! Build the Sun Beacon (B), then press SPACE at it to summon the Frost Monarch.';
    else if (hasForge() && !state.forgeShard) obj = 'Your Forge is lit: craft tier-3 gear or forge Sun Shard #3 (B).';
    else if (w === 'blizzard') obj = 'Blizzard today: faster snow and 1.45x cold drain. Stay near fire and brave the storm.';
    else obj = 'Keep the fire alive, mine iron & crystal, and prepare for the Final Siege on Night 30 (Q changes camera).';
    setText('objective-text', obj);
  }

  /* ---------------------------------------------------------------- Input, touch joystick, menus */
  var keys = {}, joy = { x: 0, y: 0, active: false, id: null }, zone = $('joystick-zone'), knob = $('joystick-knob'), jbase = null; function joyStart(ev) { if (!zone) return; joy.active = true; joy.id = ev.pointerId; var r = zone.getBoundingClientRect(); jbase = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: Math.max(28, r.width * 0.34) }; zone.classList.add('active'); joyMove(ev); try { zone.setPointerCapture(ev.pointerId); } catch (e) { } ev.preventDefault(); }
  function joyMove(ev) { if (!joy.active || ev.pointerId !== joy.id) return; var dx = ev.clientX - jbase.x, dy = ev.clientY - jbase.y, m = Math.hypot(dx, dy) || 1, cl = Math.min(1, m / jbase.r); joy.x = dx / m * cl; joy.y = dy / m * cl; if (knob) knob.style.transform = 'translate(calc(-50% + ' + (dx / m * cl * jbase.r) + 'px), calc(-50% + ' + (dy / m * cl * jbase.r) + 'px))'; ev.preventDefault(); } function joyEnd(ev) { if (ev && joy.id != null && ev.pointerId !== joy.id) return; joy.active = false; joy.id = null; joy.x = 0; joy.y = 0; if (zone) zone.classList.remove('active'); if (knob) knob.style.transform = 'translate(-50%, -50%)'; }
  if (zone) { zone.addEventListener('pointerdown', joyStart); zone.addEventListener('pointermove', joyMove); zone.addEventListener('pointerup', joyEnd); zone.addEventListener('pointercancel', joyEnd); zone.addEventListener('lostpointercapture', joyEnd); } function bindClick(id, fn) { var b = $(id); if (b) b.addEventListener('click', function (ev) { ev.preventDefault(); audioResume(); fn(ev); if (b.blur) b.blur(); }); } var camBtn = $('btn-camera-angle');
  if (!camBtn) { camBtn = doc.createElement('button'); camBtn.id = 'btn-camera-angle'; camBtn.type = 'button'; camBtn.className = 'btn btn-icon hud-btn'; camBtn.title = 'Cycle camera angle & zoom (Q)'; camBtn.setAttribute('aria-label', 'Cycle camera angle'); camBtn.textContent = '🎥'; var act = doc.querySelector('.hud-actions'); if (act) act.insertBefore(camBtn, act.firstChild); else { camBtn.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:40;width:44px;height:44px;border-radius:50%'; doc.body.appendChild(camBtn); } } bindClick('btn-camera-angle', cycleCamera); bindClick('btn-mute', toggleMute); bindClick('btn-build-menu', toggleBuild); bindClick('btn-close-build', closeBuild);
  bindClick('btn-touch-interact', doInteract); bindClick('btn-touch-eat', eat); bindClick('btn-touch-build', toggleBuild); bindClick('btn-touch-rotate', cycleCamera); bindClick('btn-touch-toggle', function () { var tc = $('touch-controls'); if (!tc) return; var show = tc.classList.contains('hidden'); tc.classList.toggle('hidden', !show); doc.body.classList.toggle('touch-mode-active', show); }); bindClick('btn-pause', togglePause); bindClick('btn-start-game', function () { startGame(true); }); bindClick('btn-continue-game', function () { startGame(false); }); bindClick('btn-restart-game', function () { startGame(true); }); bindClick('btn-endless-game', continueEndless);
  doc.addEventListener('keydown', function (ev) {
    var k = ev.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) ev.preventDefault(); audioResume(); if (ev.repeat) return; keys[k] = true; if (k === 'm') { toggleMute(); return; } if (k === 'b') { toggleBuild(); return; } if (k === 'escape') { if (buildModal && !buildModal.classList.contains('hidden')) closeBuild(); else togglePause(); return; } if (k === ' ') { doInteract(); return; } if (k === 'e') { eat(); return; } if (k === 'q') { cycleCamera(); return; } if (k >= '1' && k <= '9') { var hk = ['fence', 'watchtower', 'brazier', 'cabin', 'iron_axe', 'fur_coat', 'frost_axe', 'frost_armor', 'forge_shard'][+k - 1]; if (hk) { tryBuild(hk); return; } }
  });
  doc.addEventListener('keyup', function (ev) { keys[ev.key.toLowerCase()] = false; }); window.addEventListener('blur', function () { keys = {}; joyEnd(); }); window.addEventListener('pointerdown', audioResume); window.addEventListener('touchstart', audioResume, { passive: true });

  /* ---------------------------------------------------------------- Menu / pause / reset / game over / main loop */
  function togglePause() {
    if (!state.started || state.over) return; state.paused = !state.paused; keys = {}; joyEnd(); var pb = $('btn-pause'); if (pb) { pb.textContent = state.paused ? '▶️' : '⏸️'; pb.setAttribute('aria-pressed', state.paused ? 'true' : 'false'); pb.title = state.paused ? 'Resume (Esc)' : 'Pause (Esc)'; } toast(state.paused ? 'Paused — press ESC or ▶️ to resume' : 'Resumed');
  }
  /* ---------------------------------------------------------------- Auto-save & Continue (localStorage dvw_3d_save_v2) */
  var SAVE_KEY = 'dvw_3d_save_v2', SAVE_INTERVAL = 25, saveT = SAVE_INTERVAL;
  function storageGet() { try { return window.localStorage ? window.localStorage.getItem(SAVE_KEY) : null; } catch (e) { return null; } }
  function readSave() { try { var raw = storageGet(); if (!raw) return null; var d = JSON.parse(raw); if (!d || typeof d !== 'object' || d.v !== 2) return null; return d; } catch (e) { return null; } }
  function hasSave() { return !!readSave(); }
  function clearSave() { try { if (window.localStorage) window.localStorage.removeItem(SAVE_KEY); } catch (e) { } }
  function refreshContinueButton() { var cb = $('btn-continue-game'); if (!cb) return; if (hasSave()) { cb.classList.remove('hidden'); cb.style.display = ''; } else { cb.classList.add('hidden'); cb.style.display = 'none'; } }
  function numOr(v, def, lo, hi) { v = +v; if (!isFinite(v)) return def; if (lo != null && v < lo) v = lo; if (hi != null && v > hi) v = hi; return v; }
  function saveGame(force) {
    if (!force && (!state.started || state.over)) return false;
    try {
      if (!window.localStorage) return false;
      var bs = [], i, b;
      for (i = 0; i < buildings.length; i++) { b = buildings[i]; bs.push({ t: b.type, x: +b.x.toFixed(2), z: +b.z.toFixed(2), r: +(b.rot || 0).toFixed(3), f: b.fuel ? +b.fuel.toFixed(1) : 0, hp: Math.max(1, Math.round(b.hp)) }); }
      var data = { v: 2, savedAt: Date.now(), clock: +state.clock.toFixed(2), hp: +state.hp.toFixed(1), warmth: +state.warmth.toFixed(1), hunger: +state.hunger.toFixed(1), wood: state.wood, stone: state.stone, meat: state.meat, cooked: state.cooked, bait: state.bait, goldfish: state.goldfish, iron: state.iron, crystal: state.crystal, shards: state.shards, ironAxe: !!state.ironAxe, furCoat: !!state.furCoat, frostAxe: !!state.frostAxe, frostArmor: !!state.frostArmor, flamethrower: !!state.flamethrower, forgeShard: !!state.forgeShard, shardAlpha: !!state.shardAlpha, fireLevel: state.fireLevel, fuel: +state.fuel.toFixed(1), fireLit: !!state.fireLit, thawed: !!state.thawed, branThawed: !!state.branThawed, lyraThawed: !!state.lyraThawed, shrineClaimed: !!shrine.claimed, victory: !!state.victory, endless: !!state.endless, siege: !!state.siege, px: +player.x.toFixed(2), pz: +player.z.toFixed(2), pyaw: +player.yaw.toFixed(3), buildings: bs };
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      return true;
    } catch (e) { return false; }
  }
  function loadGame() {
    var d = readSave(); if (!d) return false;
    resetGame(); // clean slate: fresh world, buildings cleared, companions frozen, wildlife reset
    state.clock = numOr(d.clock, 8, 0, 1e7); state.day = 1 + Math.floor(state.clock / CYCLE); state.tod = state.clock % CYCLE;
    state.hp = numOr(d.hp, 100, 1, 100); state.warmth = numOr(d.warmth, 100, 0, maxWarmth()); state.hunger = numOr(d.hunger, 100, 0, 100);
    state.wood = Math.round(numOr(d.wood, 0, 0, 99999)); state.stone = Math.round(numOr(d.stone, 0, 0, 99999)); state.meat = Math.round(numOr(d.meat, 0, 0, 9999)); state.cooked = Math.round(numOr(d.cooked, 0, 0, 9999)); state.bait = Math.round(numOr(d.bait, 1, 0, 9999)); state.goldfish = Math.round(numOr(d.goldfish, 0, 0, 9999));
    state.iron = Math.round(numOr(d.iron, 0, 0, 99999)); state.crystal = Math.round(numOr(d.crystal, 0, 0, 99999)); state.shards = Math.round(numOr(d.shards, 0, 0, 3));
    state.ironAxe = !!d.ironAxe; state.furCoat = !!d.furCoat; state.frostAxe = !!d.frostAxe; state.frostArmor = !!d.frostArmor; state.flamethrower = !!d.flamethrower; state.forgeShard = !!d.forgeShard; state.shardAlpha = !!d.shardAlpha;
    state.fireLevel = Math.round(numOr(d.fireLevel, 1, 1, 5)); state.fuel = numOr(d.fuel, 62, 0, FIRE_MAX[state.fireLevel]); state.fireLit = d.fireLit !== false;
    state.thawed = !!d.thawed; state.branThawed = !!d.branThawed; state.lyraThawed = !!d.lyraThawed;
    if (state.thawed) { crystal.visible = false; mitts.root.visible = true; mitts.x = crystal.position.x; mitts.z = crystal.position.z; mitts.root.position.set(mitts.x, 0, mitts.z); mitts.face = 0; mitts.state = 'seek'; mitts.target = null; mitts.idleT = 2; }
    if (state.branThawed) { branCrystal.group.visible = false; thawCompanion(bran, BRAN_SPOT); bran.state = 'mine'; bran.target = null; bran.swingT = 0; }
    if (state.lyraThawed) { lyraCrystal.group.visible = false; thawCompanion(lyra, LYRA_SPOT); lyra.shootCd = 0.8; lyra.shooting = 0; }
    if (d.shrineClaimed) applyShrineClaimed();
    if (Array.isArray(d.buildings)) { for (var i = 0; i < d.buildings.length && buildings.length < 30; i++) { var s = d.buildings[i]; if (!s || !ITEMS[s.t] || ITEMS[s.t].up) continue; var bx = numOr(s.x, null, -(WORLD_R - 2), WORLD_R - 2), bz = numOr(s.z, null, -(WORLD_R - 2), WORLD_R - 2); if (bx == null || bz == null) continue; if (ITEMS[s.t].max && countBuildings(s.t) >= ITEMS[s.t].max) continue; var nb = addBuilding(s.t, bx, bz); nb.rot = numOr(s.r, nb.rot, -100, 100); nb.mesh.rotation.y = nb.rot; if (nb.fuel !== undefined) nb.fuel = numOr(s.f, nb.fuel, 0, 100); nb.hp = numOr(s.hp, nb.maxHp, 1, nb.maxHp); } }
    player.x = numOr(d.px, 0, -(WORLD_R - 1.2), WORLD_R - 1.2); player.z = numOr(d.pz, 5.2, -(WORLD_R - 1.2), WORLD_R - 1.2); player.yaw = numOr(d.pyaw, Math.PI, -100, 100);
    var pr = Math.hypot(player.x, player.z), plim = WORLD_R - 1.2; if (pr > plim) { player.x *= plim / pr; player.z *= plim / pr; }
    player.zone = zoneAt(player.x, player.z).id; player.zoneCd = 0; dude.root.position.set(player.x, 0, player.z); dude.root.rotation.y = player.yaw;
    state.victory = !!d.victory; state.endless = !!state.victory && !!d.endless; state.siege = false; state.siegeStarted = state.victory; state.bloodMoon = false; state.bloodClass = false; state.weather = ''; state.blizzard = false; state.aurora = false;
    var isN = state.tod >= DAY_LEN; state.isNight = isN; state.wasNight = isN; // set before updateClock(0) so no night-transition toasts fire
    updateClock(0); state.wasNight = state.isNight;
    if (!state.victory && (d.siege || (state.day === 30 && state.isNight))) startFinalSiege('restore', true); // re-arm an interrupted Final Siege
    bmSpawned = 0; spawnT = 1.5; warnT = 5; clearing.scale.set(clearRadius(), 1, clearRadius()); camI = 0; camSnap = true; camLook.set(player.x, 1.1, player.z); shake = 0; joy.x = 0; joy.y = 0;
    updateHUD(); renderBuild();
    return true;
  }
  function resetGame() {
    state.started = false; state.over = false; state.paused = false; state.clock = 8; state.tod = 8; state.isNight = false; state.wasNight = false; state.bloodMoon = false; state.bloodClass = false; state.blizzard = false; state.aurora = false; state.weather = 'clear'; doc.body.classList.remove('blood-moon-active'); state.day = 1; state.hp = 100; state.warmth = 100; state.hunger = 100; state.wood = 0; state.stone = 0; state.meat = 0; state.cooked = 0; state.bait = 1; state.goldfish = 0; state.iron = 0; state.crystal = 0; state.shards = 0; state.ironAxe = false; state.furCoat = false; state.frostAxe = false; state.frostArmor = false; state.flamethrower = false; state.forgeShard = false; state.shardAlpha = false; state.fireLevel = 1; state.fuel = 62; state.fireLit = true; state.thawed = false; state.branThawed = false; state.lyraThawed = false; state.iframe = 0; state.target = null; state.targetKind = ''; state.victory = false; state.endless = false; state.siege = false; state.siegeStarted = false; snow.visible = true; saveT = SAVE_INTERVAL; while (entities.length) scene.remove(entities.pop().model.root); while (buildings.length) scene.remove(buildings.pop().mesh); while (arrows.length) scene.remove(arrows.pop().g); while (lootDrops.length) scene.remove(lootDrops.pop().m); supplyDrop.active = false; supplyDrop.group.visible = false; trader.active = false; trader.group.visible = false;
    trees.forEach(function (t) { t.alive = true; t.hp = 3; t.barTimer = 0; t.regrow = 0; t.shake = 0; t.grow = 1; t.group.visible = true; t.group.scale.setScalar(t.baseS); t.group.rotation.x = 0; t.group.rotation.z = 0; }); rocks.forEach(function (r) { r.alive = true; r.hp = 4; r.barTimer = 0; r.regrow = 0; r.shake = 0; r.grow = 1; r.group.visible = true; r.group.scale.setScalar(r.baseS); r.group.rotation.z = 0; }); crystal.visible = true; crystal.rotation.y = 0; mitts.root.visible = false; mitts.state = 'idle'; mitts.carry = 0; mitts.x = 0; mitts.z = 0; mitts.target = null; mitts.face = 0; mitts.swing = 0; player.x = 0; player.z = 5.2; player.yaw = Math.PI; player.swing = 0; player.chopCd = 0; player.anim = 0; player.zone = 1; player.zoneCd = 0; dude.root.position.set(player.x, 0, player.z); dude.root.rotation.y = player.yaw;
    nodes.forEach(function (n) { n.alive = true; n.hp = n.maxHp; n.barTimer = 0; n.regrow = 0; n.shake = 0; n.grow = 1; n.group.visible = true; n.group.scale.setScalar(n.baseS); n.group.rotation.x = 0; n.group.rotation.z = 0; n.group.rotation.y = n.baseRot; });
    resetShrine();
    branCrystal.group.visible = true; branCrystal.group.rotation.y = 0; branCrystal.core.position.y = 1.35; lyraCrystal.group.visible = true; lyraCrystal.group.rotation.y = 0; lyraCrystal.core.position.y = 1.35;
    bran.root.visible = false; bran.x = BRAN_SPOT.x; bran.z = BRAN_SPOT.z; bran.face = 0; bran.target = null; bran.swingT = 0; bran.anim = 0;
    lyra.root.visible = false; lyra.x = LYRA_SPOT.x; lyra.z = LYRA_SPOT.z; lyra.face = 0; lyra.shootCd = 1.2; lyra.shooting = 0; lyra.anim = 0;
    bmSpawned = 0; spawnT = 1.5; warnT = 5; rippleAnim = 0; clearing.scale.set(clearRadius(), 1, clearRadius()); camI = 0; camSnap = true; camLook.set(player.x, 1.1, player.z); shake = 0; joy.x = 0; joy.y = 0; for (var i = 0; i < 5; i++) spawnEntity('rabbit'); spawnEntity('bear'); var sb = $('btn-start-game'); if (sb) { sb.textContent = 'Start Game'; sb.classList.remove('hidden'); sb.style.display = ''; } var eb = $('btn-endless-game'); if (eb) { eb.classList.add('hidden'); eb.style.display = 'none'; } var rb = $('btn-restart-game'); if (rb) { rb.classList.remove('hidden'); rb.style.display = ''; } refreshContinueButton(); var pb = $('btn-pause'); if (pb) { pb.textContent = '⏸️'; pb.setAttribute('aria-pressed', 'false'); } var mt = $('menu-title'); if (mt) mt.textContent = 'Dude vs Winter'; var mk2 = doc.querySelector('.menu-kicker'); if (mk2) mk2.textContent = 'A cozy survival game'; var msub = $('menu-subtitle'); if (msub) msub.textContent = 'Keep the campfire alive, thaw Mitts, build your camp and outlast the cold — and the Blood Moon.'; var gs = $('gameover-stats'); if (gs) gs.innerHTML = '';
    closeBuild(); clearWorldFx(); updateHUD(); renderBuild();
  }
  function startGame(reset) {
    audioResume();
    if (reset) { resetGame(); clearSave(); } else if (!loadGame()) resetGame(); // Continue restores the dvw_3d_save_v2 snapshot cleanly
    state.started = true; state.over = false; state.paused = false; clearWorldFx(); var m = $('menu-overlay'); if (m) m.classList.add('hidden'); if (doc.activeElement && doc.activeElement.blur) doc.activeElement.blur(); saveT = SAVE_INTERVAL;
    if (reset) { toast('Keep the campfire alive. Survive the winter!', 'success'); saveGame(true); }
    else toast(state.victory ? 'Golden sunrise restored — Day ' + state.day + '.' : 'Welcome back! Day ' + state.day + ' restored.', 'success');
    updateHUD(); renderBuild();
  }
  function gameOver() {
    if (state.over) return; state.over = true; state.started = false; state.paused = false; state.hp = 0; closeBuild(); clearWorldFx(); var m = $('menu-overlay'); if (m) { m.classList.remove('hidden'); var t = $('menu-title'); if (t) t.textContent = 'The Cold Won'; var k = doc.querySelector('.menu-kicker'); if (k) k.textContent = 'Dude froze in the snow'; var sub = $('menu-subtitle'); if (sub) sub.textContent = 'Keep the campfire alive, thaw Mitts, build your camp and outlast the cold — and the Blood Moon.'; var st = $('gameover-stats'); if (st) st.innerHTML = '<span>Survived to <strong>Day ' + state.day + '</strong></span><span>Campfire Lv ' + state.fireLevel + '</span><span>' + buildings.length + ' buildings standing</span>'; }
    var sb = $('btn-start-game'); if (sb) { sb.textContent = 'Play Again'; sb.classList.remove('hidden'); sb.style.display = ''; } var eb = $('btn-endless-game'); if (eb) { eb.classList.add('hidden'); eb.style.display = 'none'; } var rb = $('btn-restart-game'); if (rb) { rb.classList.remove('hidden'); rb.style.display = ''; }
    refreshContinueButton(); // show Continue whenever a save exists
    toast('Dude has fallen to the winter...', 'error'); sfx.howl(0.85);
  }
  function showVictory() {
    var m = $('menu-overlay'); if (!m) return; m.classList.remove('hidden');
    var t = $('menu-title'); if (t) t.textContent = 'Victory!';
    var k = doc.querySelector('.menu-kicker'); if (k) k.textContent = 'The Frost Monarch is defeated';
    var sub = $('menu-subtitle'); if (sub) sub.textContent = 'The endless winter breaks and a golden sunrise floods the valley. Dude, Mitts, Bran and Lyra have outlasted Day 30!';
    var st = $('gameover-stats');
    if (st) {
      var comps = 1 + (state.branThawed ? 1 : 0) + (state.lyraThawed ? 1 : 0), gear = [state.frostAxe ? 'Frost Axe' : state.ironAxe ? 'Iron Axe' : null, state.frostArmor ? 'Frost Armor' : state.furCoat ? 'Fur Coat' : null].filter(Boolean).join(' + ') || 'Basic gear';
      st.innerHTML = '<span>Victory on <strong>Day ' + state.day + '</strong></span><span>Campfire <strong>Lv ' + state.fireLevel + '</strong></span><span><strong>' + state.shards + '/3</strong> Sun Shards</span><span><strong>' + buildings.length + '</strong> buildings standing</span><span><strong>' + comps + '/3</strong> companions</span><span>' + gear + '</span>';
    }
    var cont = $('btn-continue-game'); if (cont) { cont.classList.add('hidden'); cont.style.display = 'none'; }
    var sb = $('btn-start-game'); if (sb) { sb.classList.add('hidden'); sb.style.display = 'none'; }
    var eb = $('btn-endless-game'); if (eb) { eb.classList.remove('hidden'); eb.style.display = ''; }
    var rb = $('btn-restart-game'); if (rb) { rb.classList.remove('hidden'); rb.style.display = ''; }
    if (doc.activeElement && doc.activeElement.blur) doc.activeElement.blur();
  }
  function continueEndless() {
    audioResume(); if (!state.victory) return;
    state.endless = true; state.started = true; state.over = false; state.paused = false;
    var m = $('menu-overlay'); if (m) m.classList.add('hidden');
    clearWorldFx(); updateHUD(); saveT = SAVE_INTERVAL;
    toast('Continue Endless — winter is broken, keep playing past Day 30!', 'success');
    saveGame(true);
  }
  function onResize() { var w = window.innerWidth, h = window.innerHeight; camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h); } window.addEventListener('resize', onResize); if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) { var tc0 = $('touch-controls'); if (tc0) { tc0.classList.remove('hidden'); doc.body.classList.add('touch-mode-active'); } }

  // 3D Loot Magnet, Flamethrower, Supply Drops, Wandering Trader & Circular Radar Minimap
  var lootDrops = [], lootGeo = new THREE.DodecahedronGeometry(0.22, 0);
  var LOOT_COLS = { wood: 0x9b5a28, stone: 0x7c8ca0, iron: 0x78b0e8, crystal: 0x3ef0ff, meat: 0xe85a50 };
  function spawnLootDrop(x, z, type, count) {
    var n = Math.min(4, Math.max(1, count || 1));
    for (var i = 0; i < n && lootDrops.length < 40; i++) {
      var m = new THREE.Mesh(lootGeo, mat(LOOT_COLS[type] || 0xffd84a, { flatShading: true, emissive: type === 'crystal' ? 0x1a7a99 : 0x000000, emissiveIntensity: type === 'crystal' ? 0.55 : 0 }));
      var a = Math.random() * TAU, sp = 1.6 + Math.random() * 1.8;
      m.position.set(x, 0.75, z); m.scale.setScalar(0.8 + Math.random() * 0.35);
      scene.add(m);
      lootDrops.push({ m: m, vx: Math.cos(a) * sp, vy: 4.2 + Math.random() * 1.8, vz: Math.sin(a) * sp, age: 0 });
    }
  }
  function updateLootDrops(dt) {
    for (var i = lootDrops.length - 1; i >= 0; i--) {
      var d = lootDrops[i]; d.age += dt;
      d.m.rotation.y += dt * 5; d.m.rotation.x += dt * 3;
      if (d.age < 0.34) {
        d.vy -= 15 * dt;
        d.m.position.x += d.vx * dt; d.m.position.y = Math.max(0.2, d.m.position.y + d.vy * dt); d.m.position.z += d.vz * dt;
      } else {
        var tx = player.x, ty = 1.15, tz = player.z;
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
      spawnPuff(player.x + fx * 0.9, 1.25, player.z + fz * 0.9, p === 0 ? 0xffe44d : 0xff621a, 0.45, 1.35, 0.4, 0.38, 0.9, Math.sin(ang) * spd, Math.cos(ang) * spd);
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
    var a = Math.random() * TAU, r = 24 + Math.random() * 20;
    supplyDrop.x = Math.cos(a) * r; supplyDrop.z = Math.sin(a) * r;
    supplyDrop.active = true; supplyDrop.group.position.set(supplyDrop.x, 0, supplyDrop.z); supplyDrop.group.visible = true;
    toast('A Golden Supply Drop landed in the snow! Check the radar minimap.', 'success'); sfx.shard();
  }
  function claimSupplyDrop() {
    if (!supplyDrop.active) return;
    supplyDrop.active = false; supplyDrop.group.visible = false;
    state.wood += 8; state.stone += 6; state.iron += 3; state.crystal += 2; state.cooked += 2;
    spawnLootDrop(supplyDrop.x, supplyDrop.z, 'wood', 2); spawnLootDrop(supplyDrop.x, supplyDrop.z, 'iron', 2); spawnLootDrop(supplyDrop.x, supplyDrop.z, 'crystal', 2);
    spawnFloatText(supplyDrop.x, 2.5, supplyDrop.z, '+Supply Crate!', 'dmg-shard');
    sfx.shard(); toast('Supply Drop opened: +8 Wood, +6 Stone, +3 Iron, +2 Crystal, +2 Cooked Meat!', 'success');
    updateHUD(); renderBuild(); saveGame();
  }

  // Wandering Trader (visits near camp on even days during daytime)
  var trader = { active: false, x: -7.4, z: 4.8, group: new THREE.Group() };
  (function initTrader() {
    var g = trader.group; g.visible = false; g.position.set(trader.x, 0, trader.z); g.rotation.y = 0.7;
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

  // Circular Radar Minimap (draws 3 zones, camp, companions, shrine, supply drops, trader, enemies & player)
  var mmCanvas = $('minimap-canvas'), mmCtx = mmCanvas ? mmCanvas.getContext('2d') : null;
  function updateMinimap() {
    if (!mmCtx) return;
    var w = mmCanvas.width, h = mmCanvas.height, cx = w / 2, cy = h / 2, R = w / 2 - 4, sc = R / WORLD_R;
    mmCtx.clearRect(0, 0, w, h);
    mmCtx.save();
    mmCtx.beginPath(); mmCtx.arc(cx, cy, R, 0, TAU); mmCtx.clip();
    mmCtx.fillStyle = state.isNight ? 'rgba(8,18,34,0.92)' : 'rgba(18,36,60,0.86)';
    mmCtx.fillRect(0, 0, w, h);
    // 3 Zone rings
    mmCtx.strokeStyle = 'rgba(160,210,255,0.22)'; mmCtx.lineWidth = 1;
    mmCtx.beginPath(); mmCtx.arc(cx, cy, ZONE_PINES * sc, 0, TAU); mmCtx.stroke();
    mmCtx.strokeStyle = 'rgba(190,165,255,0.25)';
    mmCtx.beginPath(); mmCtx.arc(cx, cy, ZONE_RUINS * sc, 0, TAU); mmCtx.stroke();
    // Pond
    mmCtx.fillStyle = 'rgba(100,195,240,0.65)';
    mmCtx.beginPath(); mmCtx.arc(cx + POND.x * sc, cy + POND.z * sc, Math.max(3, POND.r * sc), 0, TAU); mmCtx.fill();
    // Campfire center
    mmCtx.fillStyle = state.fireLit ? '#ff9d3b' : '#77859a';
    mmCtx.beginPath(); mmCtx.arc(cx, cy, 4, 0, TAU); mmCtx.fill();
    // Buildings
    for (var i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      mmCtx.fillStyle = b.type === 'sun_beacon' ? '#ffe055' : b.type === 'forge' ? '#ff7040' : b.type === 'flame_tower' ? '#ff8e30' : '#b8d4f0';
      mmCtx.fillRect(cx + b.x * sc - 1.8, cy + b.z * sc - 1.8, 3.6, 3.6);
    }
    // Frozen/Thawed Companions
    var pulse = 0.65 + 0.35 * Math.sin(state.t * 5);
    function drawDiamond(wx, wz, col, sz) { var px = cx + wx * sc, py = cy + wz * sc; mmCtx.fillStyle = col; mmCtx.beginPath(); mmCtx.moveTo(px, py - sz); mmCtx.lineTo(px + sz, py); mmCtx.lineTo(px, py + sz); mmCtx.lineTo(px - sz, py); mmCtx.closePath(); mmCtx.fill(); }
    if (!state.thawed) drawDiamond(crystal.position.x, crystal.position.z, 'rgba(90,235,255,' + pulse + ')', 4);
    else { mmCtx.fillStyle = '#5ef2a8'; mmCtx.beginPath(); mmCtx.arc(cx + mitts.x * sc, cy + mitts.z * sc, 2.8, 0, TAU); mmCtx.fill(); }
    if (!state.branThawed) drawDiamond(BRAN_SPOT.x, BRAN_SPOT.z, 'rgba(90,235,255,' + pulse + ')', 4);
    else { mmCtx.fillStyle = '#5ef2a8'; mmCtx.beginPath(); mmCtx.arc(cx + bran.x * sc, cy + bran.z * sc, 2.8, 0, TAU); mmCtx.fill(); }
    if (!state.lyraThawed) drawDiamond(LYRA_SPOT.x, LYRA_SPOT.z, 'rgba(90,235,255,' + pulse + ')', 4);
    else { mmCtx.fillStyle = '#5ef2a8'; mmCtx.beginPath(); mmCtx.arc(cx + lyra.x * sc, cy + lyra.z * sc, 2.8, 0, TAU); mmCtx.fill(); }
    // Ancient Shrine & Supply Drop & Trader
    if (!shrine.claimed) drawDiamond(shrine.x, shrine.z, 'rgba(255,216,74,' + pulse + ')', 4.8);
    if (supplyDrop.active) drawDiamond(supplyDrop.x, supplyDrop.z, '#ffe45e', 4.5);
    if (trader.active) { mmCtx.fillStyle = '#d088ff'; mmCtx.beginPath(); mmCtx.arc(cx + trader.x * sc, cy + trader.z * sc, 3.2, 0, TAU); mmCtx.fill(); }
    // Hostile Enemies
    for (var ei = 0; ei < entities.length; ei++) {
      var e = entities[ei]; if (e.dead || !e.hostile) continue;
      mmCtx.fillStyle = e.boss ? '#ff2a4a' : '#ff5a52';
      mmCtx.beginPath(); mmCtx.arc(cx + e.x * sc, cy + e.z * sc, e.boss ? 4.5 : 2.6, 0, TAU); mmCtx.fill();
    }
    // Player directional triangle
    var px = cx + player.x * sc, py = cy + player.z * sc;
    mmCtx.save(); mmCtx.translate(px, py); mmCtx.rotate(Math.atan2(Math.sin(player.yaw), Math.cos(player.yaw)));
    mmCtx.fillStyle = '#ffffff'; mmCtx.beginPath(); mmCtx.moveTo(0, 5); mmCtx.lineTo(-3.4, -3.5); mmCtx.lineTo(3.4, -3.5); mmCtx.closePath(); mmCtx.fill();
    mmCtx.restore();
    mmCtx.restore();
  }

  var lastT = 0, hudT = 0, promptTxt = '';
  function frame(now) {
    requestAnimationFrame(frame); var dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000 || 0.016)); lastT = now; state.t += dt; if (state.started && !state.over && !state.paused) { decayBarTimers(dt); updateClock(dt); updatePlayer(dt); updateFlamethrower(dt); updateMitts(dt); updateBran(dt); updateLyra(dt); updateSurvival(dt); manageSpawns(dt); saveT -= dt; if (saveT <= 0) { saveT = SAVE_INTERVAL; saveGame(); } } updateSky(); updateFire(dt); updateSnow(dt); if (!state.paused) { updateEntities(dt); updateBuildings(dt); updateArrows(dt); updateNature(dt); updateLootDrops(dt); updateBobMixers(dt); if (supplyDrop.active) supplyDrop.group.rotation.y += dt * 0.9; } var prompt = (state.started && !state.over && !state.paused) ? (getInteract() || { label: '' }).label : ''; if (prompt !== promptTxt) { promptTxt = prompt; var pe = $('interact-prompt'); if (pe) pe.textContent = prompt; } hudT -= dt; if (hudT <= 0) { hudT = 0.1; updateHUD(); updateTraderVisibility(); updateMinimap(); } updateCamera(dt); camera.updateMatrixWorld(); updateWorldFx(dt); renderer.render(scene, camera);
  }
  onResize(); resetGame(); if ($('menu-overlay')) state.started = false; else startGame(false); loadBobModels(); requestAnimationFrame(frame);
})();
