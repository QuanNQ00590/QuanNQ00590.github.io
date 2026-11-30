/* ============================================================
   CUBES 2048 - 3D Arena (2048 + Snake.io + Agar.io)
   Three.js tabanli tek dosyalik oyun mantigi
   ============================================================ */

(function () {
  'use strict';

  // ---------------- Sabitler ----------------
  var ARENA_HALF = 150;            // arena yarim genisligi
  var LOOSE_CUBE_TARGET = 450;     // yerdeki kup sayisi
  var HAZARD_COUNT = 6;            // bolme isareti sayisi
  var BOOSTER_COUNT = 1;           // x2 carpani sayisi (nadir)
  var BOOSTER_RESPAWN = 15;        // x2 kullanilinca yeniden cikma gecikmesi (sn)
  var SPECIAL_SPACING = 45;        // jokerler arasi min mesafe (esit dagilim icin)
  var HOLE_COUNT = 8;              // sahadaki delik sayisi
  var SPEED_PAD_COUNT = 3;         // hiz pedi sayisi
  var MAGNET_PAD_COUNT = 2;        // miknatis pedi sayisi
  var SPEED_PAD_TIME = 5;          // hiz pedi etki suresi (sn)
  var SPEED_PAD_FACTOR = 2;        // hiz pedi tek basina carpani (2x)
  var SPEED_PAD_BOOST_FACTOR = 3;  // hiz pedi + space birlikte carpani (3x)
  var MAGNET_TIME = 8;             // miknatis etki suresi (sn)
  var MAGNET_RANGE = 14;           // miknatis cekim yaricapi
  var MAGNET_PULL = 20;            // kuplerin cekilme hizi (birim/sn)
  var BOT_COUNT = 18;
  var BASE_SPEED = 9;
  var BOOST_SPEED = 15.5;
  var TURN_RATE = 4.2;             // rad/s (botlar)
  var PLAYER_TURN_RATE = 9;        // rad/s (oyuncu daha seri doner)
  var BOOST_MAX_ENERGY = 3;        // saniye cinsinden kesintisiz boost suresi
  var BOOST_REGEN = 1.1;           // boost yapilmazken saniyede dolan enerji

  var BOT_NAMES = ['Blaze', 'Nova', 'BallKing', 'Comet', 'Turbo', 'Atlas',
    'Pixel', 'Shadow', 'Falcon', 'Viper', 'Storm', 'Smokey', 'Flash', 'Vega'];

  var CUBE_COLORS = {
    2: '#06b6d4', 4: '#3b82f6', 8: '#8b5cf6', 16: '#ec4899',
    32: '#f43f5e', 64: '#f97316', 128: '#facc15', 256: '#4ade80',
    512: '#2dd4bf', 1024: '#38bdf8', 2048: '#e879f9', 4096: '#fde047'
  };
  var DARK_TEXT = { 128: true, 256: true };

  // ---------------- Three.js kurulum ----------------
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x09061a);
  scene.fog = new THREE.Fog(0x09061a, 90, 190);

  // dar FOV (tele) perspektif bozulmasini azaltir; nokta araliklari esit gorunur
  var camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.1, 500);
  // Preserve the rendered frame so portal QA tools and automated captures can inspect WebGL reliably.
  var renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.appendChild(renderer.domElement);
  renderer.domElement.addEventListener('contextmenu', function (e) {
    e.preventDefault();
  });

  var ambient = new THREE.AmbientLight(0xffffff, 0.55);
  scene.add(ambient);
  var sun = new THREE.DirectionalLight(0xffffff, 0.85);
  sun.position.set(30, 60, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -60;
  sun.shadow.camera.right = 60;
  sun.shadow.camera.top = 60;
  sun.shadow.camera.bottom = -60;
  sun.shadow.camera.far = 200;
  scene.add(sun);
  scene.add(sun.target);

  // ---------------- Zemin (noktali doku) ----------------
  function makeFloorTexture() {
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#0b0822';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(34,211,238,0.28)'; ctx.lineWidth = 3; ctx.strokeRect(0, 0, 128, 128); ctx.fillStyle = 'rgba(244,63,94,0.45)'; ctx.beginPath(); ctx.arc(64, 64, 4, 0, Math.PI * 2); ctx.fill();
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(ARENA_HALF / 3, ARENA_HALF / 3);
    return tex;
  }

  var floor = new THREE.Mesh(
    new THREE.PlaneGeometry(ARENA_HALF * 2, ARENA_HALF * 2),
    new THREE.MeshLambertMaterial({ map: makeFloorTexture() })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Arena siniri: zeminde tek cizgi + yari saydam duvar
  var border = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-ARENA_HALF, 0.05, -ARENA_HALF),
      new THREE.Vector3(ARENA_HALF, 0.05, -ARENA_HALF),
      new THREE.Vector3(ARENA_HALF, 0.05, ARENA_HALF),
      new THREE.Vector3(-ARENA_HALF, 0.05, ARENA_HALF)
    ]),
    new THREE.LineBasicMaterial({ color: 0x22d3ee })
  );
  scene.add(border);

  var wallMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee, transparent: true, opacity: 0.18,
    side: THREE.DoubleSide, depthWrite: false
  });
  var wallGeo = new THREE.PlaneGeometry(ARENA_HALF * 2, 3);
  [
    { x: 0, z: -ARENA_HALF, ry: 0 },
    { x: 0, z: ARENA_HALF, ry: 0 },
    { x: -ARENA_HALF, z: 0, ry: Math.PI / 2 },
    { x: ARENA_HALF, z: 0, ry: Math.PI / 2 }
  ].forEach(function (w) {
    var wall = new THREE.Mesh(wallGeo, wallMat);
    wall.position.set(w.x, 1.5, w.z);
    wall.rotation.y = w.ry;
    scene.add(wall);
  });

  // ---------------- Doku / materyal onbellekleri ----------------
  var matCache = {};

  // tanimli renk yoksa palet dongusuyle devam et (renkler tekrar edebilir)
  var COLOR_CYCLE = ['#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#facc15', '#4ade80', '#2dd4bf', '#e879f9'];

  function colorFor(v) {
    if (CUBE_COLORS[v]) return CUBE_COLORS[v];
    return COLOR_CYCLE[Math.round(Math.log2(v)) % COLOR_CYCLE.length];
  }

  // 1024 ve uzeri kisaltilir: 2048 -> 2K, 1048576 -> 1M
  function shortNum(v) {
    if (v >= 1048576) return (v / 1048576) + 'M';
    if (v >= 1024) return (v / 1024) + 'K';
    return String(v);
  }

  function numberMaterial(v) {
    if (matCache[v]) return matCache[v];
    var c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    var ctx = c.getContext('2d');
    var col = colorFor(v);
    ctx.fillStyle = col;
    ctx.fillRect(0, 0, 1024, 512);

    var text = shortNum(v);
    var fontSize = text.length <= 2 ? 190 : (text.length === 3 ? 150 : 118);
    ctx.font = '900 ' + fontSize + 'px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 16;
    if (DARK_TEXT[v]) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.fillStyle = '#6b6154';
    } else {
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.fillStyle = '#ffffff';
    }
    // kure cevresine 4 kez yaz (her acidan gorunsun)
    for (var i = 0; i < 4; i++) {
      var x = 128 + i * 256;
      ctx.strokeText(text, x, 262);
      ctx.fillText(text, x, 262);
    }

    var tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    var mat = new THREE.MeshLambertMaterial({ map: tex });
    matCache[v] = mat;
    return mat;
  }

  function makeLabelSprite(text, isPlayer) {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    var ctx = c.getContext('2d');
    ctx.font = '700 56px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.fillStyle = isPlayer ? '#ffd75e' : '#ffffff';
    ctx.strokeText(text, 256, 64);
    ctx.fillText(text, 256, 64);
    var tex = new THREE.CanvasTexture(c);
    var mat = new THREE.SpriteMaterial({ map: tex, depthTest: false });
    var sp = new THREE.Sprite(mat);
    sp.scale.set(8, 2, 1);
    return sp;
  }

  var cubeGeo = new THREE.SphereGeometry(0.5, 28, 20);
  var rollAxis = new THREE.Vector3();

  // bilardo topu gibi yuvarlanma: hareket miktarina gore dunya ekseninde dondur
  function rollMesh(mesh, dx, dz, radius) {
    var dist = Math.hypot(dx, dz);
    if (dist < 0.0001 || dist > 5) return; // ilk yerlesim / isinlanma atlansin
    rollAxis.set(dz, 0, -dx).normalize();
    mesh.rotateOnWorldAxis(rollAxis, dist / radius);
  }

  function sizeFor(v) {
    return 0.85 + Math.log2(v) * 0.16;
  }

  // ---------------- Yardimcilar ----------------
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randPos(margin) {
    var m = ARENA_HALF - (margin || 5);
    return new THREE.Vector3(rand(-m, m), 0, rand(-m, m));
  }
  // tum ozel nesnelerin (jokerlerin) konumlari — esit dagilim icin kacinilacak noktalar
  function specialPoints() {
    var pts = [], i;
    for (i = 0; i < hazards.length; i++) pts.push(hazards[i].group.position);
    for (i = 0; i < boosters.length; i++) if (boosters[i].group.visible) pts.push(boosters[i].group.position);
    for (i = 0; i < speedPads.length; i++) pts.push(speedPads[i].group.position);
    for (i = 0; i < magnetPads.length; i++) pts.push(magnetPads[i].group.position);
    for (i = 0; i < holes.length; i++) pts.push(holes[i]);
    return pts;
  }
  // mevcut jokerlerden en az SPECIAL_SPACING uzakta bir konum bul (kumelenmeyi onler)
  function spreadPos() {
    var pts = specialPoints();
    var p, ok, tries = 0;
    do {
      p = randPos(10);
      ok = true;
      for (var i = 0; i < pts.length; i++) {
        var dx = p.x - pts[i].x, dz = p.z - pts[i].z;
        if (dx * dx + dz * dz < SPECIAL_SPACING * SPECIAL_SPACING) { ok = false; break; }
      }
    } while (!ok && ++tries < 40);
    return p;
  }
  function angleLerp(a, b, t) {
    var d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }
  // hedefe sabit hizla doner; yaklasinca yavaslamaz
  function angleTurn(a, b, maxStep) {
    var d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    if (Math.abs(d) <= maxStep) return b;
    return a + (d > 0 ? maxStep : -maxStep);
  }

  // ---------------- Iz (trail) ----------------
  function Trail(x, z) {
    this.pts = [{ x: x, z: z }];
    this.maxLen = 60;
  }
  Trail.prototype.push = function (x, z) {
    var head = this.pts[0];
    var dx = x - head.x, dz = z - head.z;
    if (dx * dx + dz * dz < 0.0004) return;
    this.pts.unshift({ x: x, z: z });
    // toplam uzunlugu sinirla
    var total = 0;
    for (var i = 1; i < this.pts.length; i++) {
      var p = this.pts[i - 1], q = this.pts[i];
      total += Math.hypot(p.x - q.x, p.z - q.z);
      if (total > this.maxLen) {
        this.pts.length = i + 1;
        break;
      }
    }
  };
  // bastan d mesafedeki nokta ve yon
  Trail.prototype.sample = function (d, out) {
    var pts = this.pts;
    var acc = 0;
    for (var i = 1; i < pts.length; i++) {
      var p = pts[i - 1], q = pts[i];
      var seg = Math.hypot(p.x - q.x, p.z - q.z);
      if (acc + seg >= d && seg > 0) {
        var t = (d - acc) / seg;
        out.x = p.x + (q.x - p.x) * t;
        out.z = p.z + (q.z - p.z) * t;
        out.yaw = Math.atan2(p.x - q.x, p.z - q.z);
        return out;
      }
      acc += seg;
    }
    var last = pts[pts.length - 1];
    out.x = last.x;
    out.z = last.z;
    out.yaw = 0;
    return out;
  };

  // ---------------- Yerdeki kupler ----------------
  var looseCubes = [];

  function spawnLooseCube(value, pos) {
    var r = Math.random();
    var v = value || (r < 0.55 ? 2 : r < 0.75 ? 4 : r < 0.87 ? 8 : r < 0.94 ? 16 : r < 0.98 ? 32 : 64);
    var s = sizeFor(v);
    var mesh = new THREE.Mesh(cubeGeo, numberMaterial(v));
    mesh.scale.set(s, s, s);
    var p = pos || randPos(6);
    mesh.position.set(p.x, s / 2, p.z);
    mesh.rotation.y = rand(0, Math.PI * 2);
    mesh.castShadow = true;
    scene.add(mesh);
    looseCubes.push({ mesh: mesh, value: v, size: s });
  }

  function removeLooseCube(idx) {
    scene.remove(looseCubes[idx].mesh);
    looseCubes.splice(idx, 1);
  }

  function scatterValue(v, center) {
    // kure gercek degeriyle yere dusur (bolme yok)
    var p = new THREE.Vector3(
      Math.min(ARENA_HALF - 3, Math.max(-ARENA_HALF + 3, center.x + rand(-4, 4))),
      0,
      Math.min(ARENA_HALF - 3, Math.max(-ARENA_HALF + 3, center.z + rand(-4, 4)))
    );
    spawnLooseCube(v, p);
  }

  // ---------------- Bolme isareti (tehlike) ----------------
  var hazards = [];

  function makeHazardTexture() {
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#d63031';
    ctx.beginPath();
    ctx.arc(64, 64, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 90px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('\u00F7', 64, 70);
    return new THREE.CanvasTexture(c);
  }
  var hazardTex = makeHazardTexture();

  function spawnHazard() {
    var group = new THREE.Group();
    var disk = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.6, 0.3, 24),
      new THREE.MeshLambertMaterial({ color: 0xd63031 })
    );
    disk.position.y = 0.15;
    disk.castShadow = true;
    group.add(disk);
    var top = new THREE.Mesh(
      new THREE.PlaneGeometry(3, 3),
      new THREE.MeshBasicMaterial({ map: hazardTex, transparent: true })
    );
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.32;
    group.add(top);
    var p = spreadPos();
    group.position.set(p.x, 0, p.z);
    scene.add(group);
    hazards.push({ group: group, radius: 1.7 });
  }

  function relocateHazard(h) {
    var p = spreadPos();
    h.group.position.set(p.x, 0, p.z);
  }

  // ---------------- x2 carpani (odul) ----------------
  var boosters = [];

  function makeBoosterTexture() {
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#00b894';
    ctx.beginPath();
    ctx.arc(64, 64, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 64px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('×2', 64, 68);
    return new THREE.CanvasTexture(c);
  }
  var boosterTex = makeBoosterTexture();

  function spawnBooster() {
    var group = new THREE.Group();
    var disk = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.6, 0.3, 24),
      new THREE.MeshLambertMaterial({ color: 0x00b894 })
    );
    disk.position.y = 0.15;
    disk.castShadow = true;
    group.add(disk);
    var top = new THREE.Mesh(
      new THREE.PlaneGeometry(3, 3),
      new THREE.MeshBasicMaterial({ map: boosterTex, transparent: true })
    );
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.32;
    group.add(top);
    var p = spreadPos();
    group.position.set(p.x, 0, p.z);
    scene.add(group);
    boosters.push({ group: group, radius: 1.7, respawn: 0 });
  }

  // ---------------- Hiz ve miknatis pedleri ----------------
  var speedPads = [];
  var magnetPads = [];

  function makePadTexture(bg, symbol) {
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var ctx = c.getContext('2d');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(64, 64, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '900 64px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbol, 64, 68);
    return new THREE.CanvasTexture(c);
  }

  function spawnPad(list, diskColor, tex) {
    var group = new THREE.Group();
    var disk = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.6, 0.3, 24),
      new THREE.MeshLambertMaterial({ color: diskColor })
    );
    disk.position.y = 0.15;
    disk.castShadow = true;
    group.add(disk);
    var top = new THREE.Mesh(
      new THREE.PlaneGeometry(3, 3),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.32;
    group.add(top);
    var p = spreadPos();
    group.position.set(p.x, 0, p.z);
    scene.add(group);
    list.push({ group: group, radius: 1.7 });
  }

  var speedTex = makePadTexture('#e17055', '⚡');
  var magnetTex = makePadTexture('#0984e3', '🧲');

  function relocatePad(pad) {
    var p = spreadPos();
    pad.group.position.set(p.x, 0, p.z);
  }

  // ---------------- Hizlanma cizgileri ----------------
  // hizlanan yilanin arkasinda kisa omurlu beyaz cizgiler
  var speedStreaks = [];
  var streakGeo = new THREE.BoxGeometry(0.07, 0.05, 2.4);
  var STREAK_LIFE = 0.3;

  function spawnStreak(sn) {
    if (speedStreaks.length > 120) return;
    var mat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false
    });
    var m = new THREE.Mesh(streakGeo, mat);
    var sinA = Math.sin(sn.angle), cosA = Math.cos(sn.angle);
    var back = sn.headSize() * 0.6 + rand(0.4, 1.6);
    var side = rand(-1, 1) * (sn.headSize() * 0.7 + 0.3);
    m.position.set(
      sn.x - sinA * back + cosA * side,
      rand(0.15, Math.max(0.4, sn.headSize() * 0.7)),
      sn.z - cosA * back - sinA * side
    );
    m.rotation.y = sn.angle;
    m.userData.life = STREAK_LIFE;
    scene.add(m);
    speedStreaks.push(m);
  }

  function updateStreaks(dt) {
    for (var i = speedStreaks.length - 1; i >= 0; i--) {
      var m = speedStreaks[i];
      m.userData.life -= dt;
      if (m.userData.life <= 0) {
        scene.remove(m);
        m.material.dispose();
        speedStreaks.splice(i, 1);
      } else {
        m.material.opacity = (m.userData.life / STREAK_LIFE) * 0.55;
      }
    }
  }

  // ---------------- Delikler ----------------
  // Uzerindeki sayi ve altindaki degerde toplari yutar
  var holes = [];

  function makeHoleTexture(v) {
    var c = document.createElement('canvas');
    c.width = c.height = 256;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(128, 128, 20, 128, 128, 124);
    g.addColorStop(0, '#03050c');
    g.addColorStop(0.75, '#0a1226');
    g.addColorStop(1, '#1c2b52');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(128, 128, 124, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '900 96px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(v), 128, 134);
    return new THREE.CanvasTexture(c);
  }

  function spawnHole() {
    var v = [16, 32, 64][Math.floor(Math.random() * 3)];
    var radius = sizeFor(v) * 1.2;
    // merkezden (oyuncu dogusundan) ve diger deliklerden uzak dur
    var p, ok, tries = 0;
    do {
      p = randPos(15);
      ok = Math.hypot(p.x, p.z) > 20;
      for (var i = 0; ok && i < holes.length; i++) {
        if (Math.hypot(p.x - holes[i].x, p.z - holes[i].z) < 16) ok = false;
      }
    } while (!ok && ++tries < 40);
    var mesh = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 32),
      new THREE.MeshBasicMaterial({ map: makeHoleTexture(v), transparent: true })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(p.x, 0.07, p.z);
    scene.add(mesh);
    holes.push({ mesh: mesh, x: p.x, z: p.z, value: v, radius: radius });
  }

  // ---------------- Yilan (oyuncu / bot) ----------------
  var snakes = [];

  function Snake(name, isPlayer, startValue) {
    this.name = name;
    this.isPlayer = isPlayer;
    this.values = [startValue || 2];
    var p = isPlayer ? new THREE.Vector3(0, 0, 0) : randPos(20);
    this.x = p.x;
    this.z = p.z;
    this.angle = rand(0, Math.PI * 2);
    this.desiredAngle = this.angle;
    this.boosting = false;
    this.boostActive = false;
    this.boostTime = 0;
    this.energy = BOOST_MAX_ENERGY;
    this.exhausted = false;
    this.trail = new Trail(this.x, this.z);
    this.dead = false;
    this.hazardCooldown = 0;
    this.speedPadTime = 0;
    this.magnetTime = 0;
    this.chaseTime = 0;    // ne kadardir av kovaliyor
    this.chaseRest = 0;    // kovalamaya ara verme suresi
    this.isChasing = false;
    this.turnBoost = 1;   // avin dibinde donus kabiliyeti carpani (bot)
    this.aiTimer = 0;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.meshes = [];
    this.merging = null; // aktif birlesme animasyonu {a, t}
    this.pop = null;     // birlesme sonrasi buyume efekti {idx, t}
    this.label = makeLabelSprite(name, isPlayer);
    scene.add(this.label);
    this.rebuild();
  }

  Snake.prototype.total = function () {
    var t = 0;
    for (var i = 0; i < this.values.length; i++) t += this.values[i];
    return t;
  };

  Snake.prototype.headValue = function () { return this.values[0]; };
  Snake.prototype.headSize = function () { return sizeFor(this.values[0]); };

  Snake.prototype.rebuild = function () {
    // meshleri yeniden yaratma; mevcutlari guncelle (pozisyon/donus korunur -> titreme olmaz)
    var n = this.values.length;
    while (this.meshes.length > n) {
      this.group.remove(this.meshes.pop());
    }
    var d = 0, prevHalf = 0;
    var out = { x: 0, z: 0, yaw: 0 };
    for (var i = 0; i < n; i++) {
      var v = this.values[i];
      var s = sizeFor(v);
      if (i === 0) d = 0; else d += prevHalf + s / 2 + 0.12;
      prevHalf = s / 2;
      if (i < this.meshes.length) {
        // mevcut mesh: sadece doku ve boyutu tazele
        var m = this.meshes[i];
        var mat = numberMaterial(v);
        if (m.material !== mat) m.material = mat;
        m.scale.set(s, s, s);
      } else {
        // yeni mesh: dogrudan iz uzerindeki yerinde dogsun (orijinde parlamasin)
        var nm = new THREE.Mesh(cubeGeo, numberMaterial(v));
        nm.scale.set(s, s, s);
        nm.castShadow = true;
        nm.rotation.set(rand(0, Math.PI), rand(0, Math.PI), 0);
        this.trail.sample(d, out);
        nm.position.set(out.x, s / 2, out.z);
        this.group.add(nm);
        this.meshes.push(nm);
      }
    }
    // iz uzunlugu guncelle
    var len = 6;
    for (var k = 0; k < n; k++) len += sizeFor(this.values[k]) + 0.15;
    this.trail.maxLen = len + 8;
    // dizilim degisti, animasyonlari iptal et (indisler kaydi)
    this.merging = null;
    this.pop = null;
  };

  // buyukten kucuge siralamayi koruyarak ekle, eklendigi indisi dondur
  Snake.prototype.insertSorted = function (v) {
    var idx = this.values.length;
    for (var i = 0; i < this.values.length; i++) {
      if (this.values[i] < v) { idx = i; break; }
    }
    this.values.splice(idx, 0, v);
    return idx;
  };

  Snake.prototype.addValue = function (v) {
    this.insertSorted(v);
    // birlesmeler aninda degil, update() icinde animasyonla sirayla yapilir
    this.rebuild();
    if (this.isPlayer && window.GameAudio) window.GameAudio.play('collect');
  };

  Snake.prototype.doubleAll = function () {
    for (var i = 0; i < this.values.length; i++) this.values[i] *= 2;
    this.rebuild();
  };

  Snake.prototype.halve = function () {
    var next = [];
    for (var i = 0; i < this.values.length; i++) {
      var h = this.values[i] / 2;
      if (h >= 2) next.push(h);
    }
    if (next.length === 0) {
      this.die();
      return;
    }
    this.values = next;
    this.rebuild();
  };

  Snake.prototype.die = function (eater) {
    if (this.dead) return;
    this.dead = true;
    if (eater && !eater.dead) {
      // olduren yilan kureleri dogrudan yer, yere sacilmaz
      for (var i = 0; i < this.values.length; i++) {
        eater.addValue(this.values[i]);
      }
    } else {
      // kupleri etrafa sac
      var out = { x: 0, z: 0, yaw: 0 };
      var d = 0;
      for (var j = 0; j < this.values.length; j++) {
        var s = sizeFor(this.values[j]);
        d += (j === 0 ? 0 : s + 0.15);
        this.trail.sample(d, out);
        scatterValue(this.values[j], new THREE.Vector3(out.x, 0, out.z));
      }
    }
    scene.remove(this.group);
    scene.remove(this.label);
    var idx = snakes.indexOf(this);
    if (idx >= 0) snakes.splice(idx, 1);
    if (this.isPlayer) {
      onPlayerDeath();
    } else {
      setTimeout(function () {
        if (running) spawnBot();
      }, 3000);
    }
  };

  Snake.prototype.speed = function () {
    var boostFactor = 1;
    if (this.boostActive) {
      // boost kademeli devreye girer
      boostFactor = 1 + Math.min(1, this.boostTime / 0.6) * (BOOST_SPEED / BASE_SPEED - 1);
    }
    // buyudukce cok hafif yavaslama
    var slow = 1 - Math.min(0.18, Math.log2(this.headValue()) * 0.012);
    // hiz pedi: tek basina 2x; space ile birlikte 3x'e tirmanir
    var factor = boostFactor;
    if (this.speedPadTime > 0) {
      if (this.boostActive) {
        var ramp = Math.min(1, this.boostTime / 0.6);
        factor = SPEED_PAD_FACTOR + ramp * (SPEED_PAD_BOOST_FACTOR - SPEED_PAD_FACTOR);
      } else {
        factor = SPEED_PAD_FACTOR;
      }
    }
    return BASE_SPEED * factor * slow;
  };

  Snake.prototype.update = function (dt) {
    // donus
    if (this.isPlayer) {
      // oyuncu: sabit hizli donus — hedefe hep ayni hizla doner
      this.angle = angleTurn(this.angle, this.desiredAngle, PLAYER_TURN_RATE * dt);
    } else {
      this.angle = angleLerp(this.angle, this.desiredAngle, Math.min(1, TURN_RATE * (this.turnBoost || 1) * dt));
    }

    // boost enerjisi: sinirli sure hizli git, kure dokulmez
    if (this.exhausted && this.energy > BOOST_MAX_ENERGY * 0.35) {
      this.exhausted = false; // biraz dolmadan tekrar boost yok
    }
    this.boostActive = this.boosting && !this.exhausted && this.energy > 0;
    if (this.boostActive) {
      this.boostTime += dt;
      this.energy -= dt;
      if (this.energy <= 0) {
        this.energy = 0;
        this.exhausted = true;
      }
    } else {
      this.boostTime = 0;
      this.energy = Math.min(BOOST_MAX_ENERGY, this.energy + BOOST_REGEN * dt);
    }

    var sp = this.speed();
    this.x += Math.sin(this.angle) * sp * dt;
    this.z += Math.cos(this.angle) * sp * dt;

    // arena siniri
    var hs = this.headSize() / 2;
    var lim = ARENA_HALF - hs;
    if (this.x > lim) this.x = lim;
    if (this.x < -lim) this.x = -lim;
    if (this.z > lim) this.z = lim;
    if (this.z < -lim) this.z = -lim;

    this.trail.push(this.x, this.z);
    if (this.hazardCooldown > 0) this.hazardCooldown -= dt;
    if (this.speedPadTime > 0) this.speedPadTime -= dt;
    if (this.magnetTime > 0) this.magnetTime -= dt;
    // kovalama sayaclari her karede isler (AI seyrek calisir)
    if (this.chaseRest > 0) this.chaseRest -= dt;
    if (this.isChasing) this.chaseTime += dt;
    else if (this.chaseTime > 0) this.chaseTime = Math.max(0, this.chaseTime - dt);

    // meshleri iz uzerine yerlestir
    var d = 0;
    var out = { x: 0, z: 0, yaw: 0 };
    var prevHalf = 0;
    for (var i = 0; i < this.meshes.length; i++) {
      var s = sizeFor(this.values[i]);
      if (i === 0) {
        d = 0;
      } else {
        d += prevHalf + s / 2 + 0.12;
      }
      this.trail.sample(d, out);
      var m = this.meshes[i];
      // hedefe yumusak yaklas: yeni kure eklenince olusan ani kaymalari giderir
      var k2 = Math.min(1, 14 * dt);
      var mdx = (out.x - m.position.x) * k2;
      var mdz = (out.z - m.position.z) * k2;
      m.position.x += mdx;
      m.position.z += mdz;
      m.position.y = s / 2;
      rollMesh(m, mdx, mdz, s / 2);
      prevHalf = s / 2;
    }

    this.updateMergeAnim(dt);

    // isim etiketi
    this.label.position.set(this.x, this.headSize() + 2.2, this.z);
  };

  // ---- birlesme animasyonu: arkadaki kure ondekinin icine emilir, sonra pop ----
  Snake.prototype.updateMergeAnim = function (dt) {
    // yeni birlesme var mi? (kuyruktan basa dogru, tek tek sirayla)
    if (!this.merging) {
      for (var i = this.values.length - 1; i >= 1; i--) {
        if (this.values[i] === this.values[i - 1]) {
          this.merging = { a: i - 1, t: 0 };
          break;
        }
      }
    }

    if (this.merging) {
      this.merging.t += dt / 0.32;
      var a = this.merging.a, b = a + 1;
      if (this.merging.t >= 1) {
        // animasyon bitti: ikiliyi cikar, yeni degeri dogru sirali konuma koy
        var nv = this.values[a] * 2;
        this.values.splice(a, 2);
        var ni = this.insertSorted(nv);
        this.rebuild(); // merging'i de sifirlar
        this.pop = { idx: ni, t: 0 };
      } else if (b < this.meshes.length) {
        var e = this.merging.t;
        e = e * e * (3 - 2 * e); // smoothstep
        var ma = this.meshes[a], mb = this.meshes[b];
        // arkadaki kure one dogru kayar ve kuculur
        mb.position.lerp(ma.position, e);
        var sb = sizeFor(this.values[b]) * (1 - 0.85 * e);
        mb.scale.set(sb, sb, sb);
        // ondeki kure hafifce siser
        var sa = sizeFor(this.values[a]) * (1 + 0.12 * e);
        ma.scale.set(sa, sa, sa);
      }
    }

    // pop efekti: yeni olusan kure buyuyup yerine oturur
    if (this.pop) {
      this.pop.t += dt / 0.3;
      var idx = this.pop.idx;
      if (idx < this.meshes.length) {
        var base = sizeFor(this.values[idx]);
        var t2 = Math.min(this.pop.t, 1);
        var k = 1 + 0.45 * Math.sin(Math.PI * t2) * (1 - t2 * 0.4);
        this.meshes[idx].scale.set(base * k, base * k, base * k);
      }
      if (this.pop.t >= 1) {
        if (idx < this.meshes.length) {
          var bs = sizeFor(this.values[idx]);
          this.meshes[idx].scale.set(bs, bs, bs);
        }
        this.pop = null;
      }
    }
  };

  // segmentin dunya konumunu al
  Snake.prototype.segmentPos = function (i) {
    return this.meshes[i].position;
  };

  // ---------------- Oyuncu / botlar ----------------
  var player = null;
  var running = false;
  var platformPaused = false;
  var usedNames = [];

  function pickBotName() {
    var avail = BOT_NAMES.filter(function (n) { return usedNames.indexOf(n) < 0; });
    var n = avail.length ? avail[Math.floor(Math.random() * avail.length)] : 'Bot' + Math.floor(rand(10, 99));
    usedNames.push(n);
    return n;
  }

  function spawnBot() {
    // oyuncu buyudukce yeni botlar lider degerin birkac kademe altindan baslar
    var start = Math.random() < 0.5 ? 2 : (Math.random() < 0.7 ? 4 : 8);
    if (player && !player.dead) {
      var k = Math.round(Math.log2(Math.max(2, player.headValue()))) - 2;
      if (k > 1) {
        var base = Math.pow(2, Math.min(k, 8)); // en fazla 256
        start = base * (Math.random() < 0.5 ? 1 : 2);
      }
    }
    var s = new Snake(pickBotName(), false, start);
    snakes.push(s);
  }

  // ---------------- Bot yapay zekasi ----------------
  function updateAI(bot, dt) {
    bot.aiTimer -= dt;
    if (bot.aiTimer > 0) return;
    bot.aiTimer = rand(0.12, 0.25);

    var bx = bot.x, bz = bot.z;
    var myHead = bot.headValue();
    var fleeX = 0, fleeZ = 0, threat = false;
    bot.turnBoost = 1;
    bot.isChasing = false;

    // tehditler: daha buyuk kafali yilanlar
    for (var i = 0; i < snakes.length; i++) {
      var o = snakes[i];
      if (o === bot) continue;
      if (o.headValue() > myHead) {
        var dx = bx - o.x, dz = bz - o.z;
        var dist = Math.hypot(dx, dz);
        if (dist < 22) {
          threat = true;
          fleeX += dx / (dist + 0.01);
          fleeZ += dz / (dist + 0.01);
        }
      }
    }

    if (threat) {
      // duvara dogru kacma
      if (Math.abs(bx) > ARENA_HALF - 20) fleeX -= Math.sign(bx) * 0.8;
      if (Math.abs(bz) > ARENA_HALF - 20) fleeZ -= Math.sign(bz) * 0.8;
      bot.desiredAngle = Math.atan2(fleeX, fleeZ);
      bot.boosting = Math.random() < 0.8;
      return;
    }

    // av: kucuk yilan segmentleri (surekli kovalamaz; molada av aramaz)
    var bestD = 26, tx = null, tz = null, chase = false;
    if (bot.chaseRest <= 0) {
      for (var j = 0; j < snakes.length; j++) {
        var s = snakes[j];
        if (s === bot) continue;
        for (var k = 0; k < s.values.length; k++) {
          if (s.values[k] < myHead) {
            var sp = s.segmentPos(k);
            var d2 = Math.hypot(bx - sp.x, bz - sp.z);
            if (d2 < bestD) { bestD = d2; tx = sp.x; tz = sp.z; chase = true; }
          }
        }
      }
    }

    // yerdeki kupler
    for (var m = 0; m < looseCubes.length; m++) {
      var lc = looseCubes[m];
      if (lc.value > myHead) continue;
      var d3 = Math.hypot(bx - lc.mesh.position.x, bz - lc.mesh.position.z);
      var weight = chase ? d3 * 1.4 : d3; // av varsa kupler daha az cazip
      if (weight < bestD) { bestD = weight; tx = lc.mesh.position.x; tz = lc.mesh.position.z; chase = false; }
    }

    // x2 pedi buyume firsati: yakinsa oncelikli hedef
    for (var bb = 0; bb < boosters.length; bb++) {
      var bpp = boosters[bb].group.position;
      var db = Math.hypot(bx - bpp.x, bz - bpp.z);
      var wb = db * 0.5;
      if (wb < bestD) { bestD = wb; tx = bpp.x; tz = bpp.z; chase = false; }
    }

    // kovalama butcesi: ~25 sn kovalayinca vazgecer, 6-12 sn kendi isine bakar
    if (chase && bot.chaseTime > 25) {
      bot.chaseTime = 0;
      bot.chaseRest = rand(6, 12);
      tx = null; tz = null; chase = false;
    }
    bot.isChasing = chase;

    // avin dibinde donus kabiliyeti artar: hiz dusmeden donus cemberi kuculur,
    // bot normal hizda (uzaktan boost'la) gelip kafayi derinden vurabilir
    if (chase && bestD < 8) {
      bot.turnBoost = 3;
    }

    // tehlikelerden sakin
    for (var h = 0; h < hazards.length; h++) {
      var hp = hazards[h].group.position;
      var dh = Math.hypot(bx - hp.x, bz - hp.z);
      if (dh < 6) {
        bot.desiredAngle = Math.atan2(bx - hp.x, bz - hp.z);
        bot.boosting = false;
        return;
      }
    }

    // deliklerden sakin
    for (var ho3 = 0; ho3 < holes.length; ho3++) {
      var hq = holes[ho3];
      var dq = Math.hypot(bx - hq.x, bz - hq.z);
      if (dq < hq.radius + 4) {
        bot.desiredAngle = Math.atan2(bx - hq.x, bz - hq.z);
        bot.boosting = false;
        return;
      }
    }

    if (tx !== null) {
      bot.desiredAngle = Math.atan2(tx - bx, tz - bz);
      bot.boosting = chase && bestD > 8;
    } else {
      if (Math.random() < 0.3) bot.desiredAngle += rand(-0.8, 0.8);
      bot.boosting = false;
    }

    // merkeze don (duvarda sikismayi onle) — av kovalarken devreye girmez,
    // yoksa duvar dibi/kose guvenli bolge olur
    if (!chase && (Math.abs(bx) > ARENA_HALF - 8 || Math.abs(bz) > ARENA_HALF - 8)) {
      bot.desiredAngle = Math.atan2(-bx, -bz);
    }
  }

  // ---------------- Carpismalar ----------------
  function handleCollisions() {
    // yilan kafasi -> yerdeki kupler
    for (var i = 0; i < snakes.length; i++) {
      var s = snakes[i];
      var hs = s.headSize() / 2;
      var headP = s.segmentPos(0); // gorunen kafa pozisyonu; deger ancak temas edince yenir
      for (var j = looseCubes.length - 1; j >= 0; j--) {
        var lc = looseCubes[j];
        var dx = headP.x - lc.mesh.position.x;
        var dz = headP.z - lc.mesh.position.z;
        var r = hs + lc.size / 2;
        if (dx * dx + dz * dz < r * r) {
          if (lc.value <= s.headValue()) {
            s.addValue(lc.value);
            removeLooseCube(j);
          }
        }
      }
    }

    // yilan kafasi -> tehlike
    for (var a = 0; a < snakes.length; a++) {
      var sn = snakes[a];
      if (sn.hazardCooldown > 0) continue;
      for (var b = 0; b < hazards.length; b++) {
        var hp = hazards[b].group.position;
        var dhx = sn.x - hp.x, dhz = sn.z - hp.z;
        var rr = sn.headSize() / 2 + hazards[b].radius;
        if (dhx * dhx + dhz * dhz < rr * rr) {
          sn.halve();
          sn.hazardCooldown = 2;
          relocateHazard(hazards[b]);
          if (sn.isPlayer) flashScreen();
          break;
        }
      }
    }

    // delikler: uzerinden gecen kucuk toplari ve yerdeki kupleri yutar
    for (var hI = 0; hI < holes.length; hI++) {
      var ho = holes[hI];
      var hr2 = ho.radius * ho.radius;
      for (var sI = snakes.length - 1; sI >= 0; sI--) {
        var sk = snakes[sI];
        if (sk.dead) continue;
        var swallowed = false;
        for (var vI = sk.values.length - 1; vI >= 0; vI--) {
          if (sk.values[vI] > ho.value) continue;
          var sp2 = sk.segmentPos(vI);
          var dxh = sp2.x - ho.x, dzh = sp2.z - ho.z;
          if (dxh * dxh + dzh * dzh < hr2) {
            sk.values.splice(vI, 1);
            swallowed = true;
          }
        }
        if (swallowed) {
          if (sk.isPlayer) {
            flashScreen();
          }
          if (sk.values.length === 0) sk.die();
          else sk.rebuild();
        }
      }
      for (var lI = looseCubes.length - 1; lI >= 0; lI--) {
        var lc2 = looseCubes[lI];
        if (lc2.value > ho.value) continue;
        var dxl = lc2.mesh.position.x - ho.x, dzl = lc2.mesh.position.z - ho.z;
        if (dxl * dxl + dzl * dzl < hr2) removeLooseCube(lI);
      }
    }

    // yilan kafasi -> x2 carpani
    for (var c2 = 0; c2 < snakes.length; c2++) {
      var sx = snakes[c2];
      if (sx.hazardCooldown > 0) continue;
      for (var d2 = 0; d2 < boosters.length; d2++) {
        if (boosters[d2].respawn > 0) continue; // beklemede (gizli)
        var bp = boosters[d2].group.position;
        var dbx = sx.x - bp.x, dbz = sx.z - bp.z;
        var br = sx.headSize() / 2 + boosters[d2].radius;
        if (dbx * dbx + dbz * dbz < br * br) {
          sx.doubleAll();
          sx.hazardCooldown = 2;
          // aninda donme; bir sure gizle, sonra sahaya esit dagilarak geri gelir
          boosters[d2].respawn = BOOSTER_RESPAWN;
          boosters[d2].group.visible = false;
          break;
        }
      }
    }

    // hiz ve miknatis pedleri (herkese acik)
    for (var pS = 0; pS < snakes.length; pS++) {
      var ps = snakes[pS];
      if (ps.dead) continue;
      var phs = ps.headSize() / 2;
      for (var pI = 0; pI < speedPads.length; pI++) {
        var pp = speedPads[pI].group.position;
        var pdx = ps.x - pp.x, pdz = ps.z - pp.z;
        var pr = phs + speedPads[pI].radius;
        if (pdx * pdx + pdz * pdz < pr * pr) {
          ps.speedPadTime = SPEED_PAD_TIME;
          relocatePad(speedPads[pI]);
        }
      }
      for (var mI = 0; mI < magnetPads.length; mI++) {
        var mp = magnetPads[mI].group.position;
        var mdx = ps.x - mp.x, mdz = ps.z - mp.z;
        var mr = phs + magnetPads[mI].radius;
        if (mdx * mdx + mdz * mdz < mr * mr) {
          ps.magnetTime = MAGNET_TIME;
          relocatePad(magnetPads[mI]);
        }
      }
    }

    // yilan kafasi -> diger yilanlar
    for (var p = 0; p < snakes.length; p++) {
      var me = snakes[p];
      if (me.dead) continue;
      var mh = me.headValue();
      var mhs = me.headSize() / 2;
      for (var q = 0; q < snakes.length; q++) {
        var other = snakes[q];
        if (other === me || other.dead) continue;
        // kuyruktan basa tara: once kuyruk isirilir, karede tek temas islenir
        for (var k = other.values.length - 1; k >= 0; k--) {
          var seg = other.segmentPos(k);
          var sv = other.values[k];
          var ss = sizeFor(sv) / 2;
          var ddx = me.x - seg.x, ddz = me.z - seg.z;
          var rad = mhs + ss;
          if (ddx * ddx + ddz * ddz < rad * rad) {
            if (k === 0) {
              // kafa: siyirip gecmek olduremez, belirgin temas gerekir
              var deep = rad * 0.7;
              if (ddx * ddx + ddz * ddz < deep * deep) {
                if (mh > sv) {
                  other.die(me); // rakibi dogrudan ye
                } else if (mh < sv) {
                  me.die(other);
                }
              }
            } else if (sv < mh) {
              // kuyruk kupunu ye
              other.values.splice(k, 1);
              other.rebuild();
              me.addValue(sv);
            }
            break; // bu yilanla bu karede baska temas isleme
          }
        }
        if (me.dead) break;
      }
    }
  }

  // ---------------- Girdi ----------------
  var keys = {};
  var mouseX = 0, mouseY = 0, useMouse = false;
  var boostInput = false;

  window.addEventListener('keydown', function (e) {
    keys[e.code] = true;
    if (e.code === 'Space') {
      boostInput = true;
      e.preventDefault();
    }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].indexOf(e.code) >= 0) {
      useMouse = false;
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', function (e) {
    keys[e.code] = false;
    if (e.code === 'Space') boostInput = false;
  });
  window.addEventListener('mousemove', function (e) {
    mouseX = e.clientX;
    mouseY = e.clientY;
    useMouse = true;
  });
  window.addEventListener('mousedown', function (e) {
    if (e.button === 0 && running) boostInput = true;
  });
  window.addEventListener('mouseup', function (e) {
    if (e.button === 0) boostInput = false;
  });

  // dokunmatik: bagil (joystick) kontrol.
  // Parmagin ilk degdigi nokta capa olur; oradan kaydirdigin yon = yilanin yonu.
  // Yonlendirme parmagi kimligiyle (identifier) takip edilir; boyle boost parmagi
  // ayni anda basili olsa bile karismaz.
  var touchSteer = false;
  var steerId = null;                     // yonlendirme parmaginin identifier'i
  var touchAnchorX = 0, touchAnchorY = 0; // parmagin ilk degdigi nokta
  var touchDX = 0, touchDY = 0;           // capadan mevcut parmaga vektor

  function findTouch(list, id) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].identifier === id) return list[i];
    }
    return null;
  }
  function isControlEl(x, y) {
    var el = document.elementFromPoint(x, y);
    return el && el.closest && el.closest('#boost-btn, .overlay');
  }

  window.addEventListener('touchstart', function (e) {
    if (steerId !== null) return; // zaten bir yonlendirme parmagi var
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (isControlEl(t.clientX, t.clientY)) continue; // boost/overlay dokunusu degil
      steerId = t.identifier;
      touchSteer = true;
      touchAnchorX = t.clientX;
      touchAnchorY = t.clientY;
      touchDX = 0;
      touchDY = 0;
      useMouse = false; // dokunma kendi kolunu kullanir, fare kolu devrede olmasin
      document.body.classList.add('touch');
      break;
    }
  }, { passive: true });

  window.addEventListener('touchmove', function (e) {
    if (steerId === null) return;
    var t = findTouch(e.touches, steerId); // sadece yonlendirme parmagini izle
    if (!t) return;
    touchDX = t.clientX - touchAnchorX;
    touchDY = t.clientY - touchAnchorY;
    // capayi parmakla birlikte kaydir: uzaklastikca sabit kalsin, ani donuslerde
    // parmagin cok uzaga gitmesini onler (joystick "yapisik" his verir)
    var mag = Math.hypot(touchDX, touchDY);
    var maxR = 60; // capa yaricapi (px)
    if (mag > maxR) {
      touchAnchorX = t.clientX - touchDX / mag * maxR;
      touchAnchorY = t.clientY - touchDY / mag * maxR;
    }
  }, { passive: true });

  function endSteer(e) {
    if (steerId === null) return;
    // yonlendirme parmagi kalktiysa yonlendirmeyi birak (heading korunur)
    if (findTouch(e.changedTouches, steerId)) {
      touchSteer = false;
      steerId = null;
      touchDX = 0;
      touchDY = 0;
    }
  }
  window.addEventListener('touchend', endSteer, { passive: true });
  window.addEventListener('touchcancel', endSteer, { passive: true });

  var boostBtn = document.getElementById('boost-btn');
  boostBtn.addEventListener('touchstart', function (e) { boostInput = true; e.preventDefault(); });
  boostBtn.addEventListener('touchend', function (e) { boostInput = false; e.preventDefault(); });

  function updatePlayerInput() {
    if (!player) return;
    var ix = 0, iz = 0;
    if (keys['ArrowUp'] || keys['KeyW']) iz -= 1;
    if (keys['ArrowDown'] || keys['KeyS']) iz += 1;
    if (keys['ArrowLeft'] || keys['KeyA']) ix -= 1;
    if (keys['ArrowRight'] || keys['KeyD']) ix += 1;

    if (ix !== 0 || iz !== 0) {
      player.desiredAngle = Math.atan2(ix, iz);
    } else if (touchSteer) {
      // dokunmatik: capadan parmaga olan bagil yon
      if (touchDX * touchDX + touchDY * touchDY > 100) {
        player.desiredAngle = Math.atan2(touchDX, touchDY);
      }
    } else if (useMouse) {
      // fare: ekran ortasina gore yon
      var cx = window.innerWidth / 2;
      var cy = window.innerHeight / 2;
      var vx = mouseX - cx;
      var vy = mouseY - cy;
      if (vx * vx + vy * vy > 400) {
        player.desiredAngle = Math.atan2(vx, vy);
      }
    }
    player.boosting = boostInput;
  }

  // ---------------- Kamera ----------------
  // Kamera hedefe gore sabit yonde durur (yalniz takip eder, donmez);
  // boylece arena kenarlari ekrana gore hep ayni acida kalir.
  // Dike yakin acidan bakar: zemin noktalari ekranda esit aralikli gorunur.
  var CAM_OFF_Y = 1.0;             // yukseklik carpani
  var CAM_OFF_Z = 0.7;             // geriye kacis carpani (~55 derece egim, daha yatay bakis)
  var camTarget = new THREE.Vector3();
  var camDist = 16;

  function updateCamera(dt) {
    if (!player) return;
    // sabit mesafe: yilan buyuse de kamera uzaklasmaz
    var dist = 38;
    camDist += (dist - camDist) * Math.min(1, 4 * dt);
    camTarget.lerp(new THREE.Vector3(player.x, 0, player.z), Math.min(1, 5 * dt));
    camera.position.set(camTarget.x, camDist * CAM_OFF_Y, camTarget.z + camDist * CAM_OFF_Z);
    camera.lookAt(camTarget);
    // golge kamerasi oyuncuyu izlesin
    sun.position.set(player.x + 30, 60, player.z + 20);
    sun.target.position.set(player.x, 0, player.z);
  }

  // ---------------- UI ----------------
  var scoreValue = document.getElementById('score-value');
  var lbList = document.getElementById('lb-list');
  var boostFill = document.getElementById('boost-fill');
  var uiTimer = 0;

  function updateBoostBar() {
    if (!player) return;
    boostFill.style.width = (player.energy / BOOST_MAX_ENERGY * 100) + '%';
    boostFill.className = player.exhausted ? 'exhausted' : '';
  }

  var mobileQuery = window.matchMedia('(max-width: 768px)');

  function lbRow(rank, s) {
    return '<li' + (s.isPlayer ? ' class="me"' : '') + '><span>' + rank + '. ' +
      s.name + '</span><span>' + s.total() + '</span></li>';
  }

  function updateUI(dt) {
    uiTimer -= dt;
    if (uiTimer > 0) return;
    uiTimer = 0.25;
    if (player) scoreValue.textContent = player.total();

    var sorted = snakes.slice().sort(function (a, b) { return b.total() - a.total(); });
    var html = '';
    if (mobileQuery.matches) {
      // mobil: ilk 3 + (ilk 3'te degilsem kendi sıramla ben)
      var top = Math.min(3, sorted.length);
      for (var i = 0; i < top; i++) html += lbRow(i + 1, sorted[i]);
      if (player) {
        var pr = sorted.indexOf(player);
        if (pr >= top) {
          html += '<li class="lb-sep">⋯</li>';
          html += lbRow(pr + 1, player);
        }
      }
    } else {
      // masaustu: ilk 10
      for (var j = 0; j < Math.min(10, sorted.length); j++) html += lbRow(j + 1, sorted[j]);
    }
    lbList.innerHTML = html;
  }

  function flashScreen() {
    document.body.style.transition = 'none';
    document.body.style.boxShadow = 'inset 0 0 120px rgba(255,0,0,0.8)';
    setTimeout(function () {
      document.body.style.transition = 'box-shadow 0.5s';
      document.body.style.boxShadow = 'none';
    }, 80);
  }

  // ---------------- Oyun akisi ----------------
  var startScreen = document.getElementById('start-screen');
  var gameoverScreen = document.getElementById('gameover-screen');
  var bestValueEver = 2;
  var RECORD_KEY = 'ball2048.bestScore';
  var bestScoreRecord = loadBestScore();

  function uiText(key, fallback) {
    if (window.GameDistribution && typeof window.GameDistribution.getText === 'function') {
      return window.GameDistribution.getText(key, fallback);
    }
    return fallback;
  }

  function loadBestScore() {
    try {
      return Math.max(0, parseInt(localStorage.getItem(RECORD_KEY), 10) || 0);
    } catch (e) {
      return 0;
    }
  }

  function saveBestScore(score) {
    if (score <= bestScoreRecord) return;
    bestScoreRecord = score;
    try { localStorage.setItem(RECORD_KEY, String(score)); } catch (e) {}
  }

  function clearWorld() {
    while (looseCubes.length) removeLooseCube(0);
    while (snakes.length) {
      var s = snakes.pop();
      scene.remove(s.group);
      scene.remove(s.label);
    }
    for (var i = 0; i < hazards.length; i++) scene.remove(hazards[i].group);
    hazards.length = 0;
    for (var b = 0; b < boosters.length; b++) scene.remove(boosters[b].group);
    boosters.length = 0;
    for (var d = 0; d < holes.length; d++) scene.remove(holes[d].mesh);
    holes.length = 0;
    for (var e = 0; e < speedPads.length; e++) scene.remove(speedPads[e].group);
    speedPads.length = 0;
    for (var f = 0; f < magnetPads.length; f++) scene.remove(magnetPads[f].group);
    magnetPads.length = 0;
    for (var g = 0; g < speedStreaks.length; g++) {
      scene.remove(speedStreaks[g]);
      speedStreaks[g].material.dispose();
    }
    speedStreaks.length = 0;
    usedNames.length = 0;
  }

  function startGame() {
    clearWorld();
    var defaultName = uiText('you', 'You');
    var name = (document.getElementById('name-input').value || defaultName).trim() || defaultName;
    player = new Snake(name, true, 2);
    snakes.push(player);
    for (var i = 0; i < BOT_COUNT; i++) spawnBot();
    for (var j = 0; j < LOOSE_CUBE_TARGET; j++) spawnLooseCube();
    // once delikler (kendi mantigi), sonra jokerler spreadPos ile onlardan da kacinsin
    for (var n = 0; n < HOLE_COUNT; n++) spawnHole();
    for (var k = 0; k < HAZARD_COUNT; k++) spawnHazard();
    for (var m = 0; m < BOOSTER_COUNT; m++) spawnBooster();
    for (var sp = 0; sp < SPEED_PAD_COUNT; sp++) spawnPad(speedPads, 0xe17055, speedTex);
    for (var mg = 0; mg < MAGNET_PAD_COUNT; mg++) spawnPad(magnetPads, 0x0984e3, magnetTex);
    bestValueEver = 2;
    lastPlayerTotal = 2;
    running = true;
    startScreen.classList.add('hidden');
    gameoverScreen.classList.add('hidden');
    camTarget.set(player.x, 0, player.z);
    camDist = 38;
    camera.position.set(camTarget.x, camDist * CAM_OFF_Y, camTarget.z + camDist * CAM_OFF_Z);
    if (window.GameAudio) {
      window.GameAudio.setGameplayActive(true);
      window.GameAudio.setGamePaused(platformPaused);
    }
    // geri jesti tuzagi icin gecmise koruma kaydi ekle (iOS kenar-geri)
    try { history.pushState(null, '', location.href); } catch (e) {}
  }

  function onPlayerDeath() {
    // dunya donmasin: botlar arka planda oynamaya devam eder,
    // sadece oyun sonu ekrani gosterilir
    saveBestScore(lastPlayerTotal);
    document.getElementById('final-score').textContent = uiText('score', 'Score') + ': ' + lastPlayerTotal;
    document.getElementById('final-best').textContent = uiText('biggestBall', 'Biggest ball') + ': ' + bestValueEver;
    document.getElementById('final-record').textContent = uiText('record', 'Record') + ': ' + bestScoreRecord;
    if (window.GameAudio) {
      window.GameAudio.setGameplayActive(false);
    }
    player = null;
    setTimeout(function () {
      gameoverScreen.classList.remove('hidden');
    }, 600);
  }

  function requestAdAndStart() {
    if (window.GameDistribution) window.GameDistribution.showInterstitial();
    startGame();
  }

  document.getElementById('play-btn').addEventListener('click', requestAdAndStart);
  document.getElementById('restart-btn').addEventListener('click', requestAdAndStart);
  document.getElementById('name-input').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') document.getElementById('play-btn').click();
    e.stopPropagation();
  });

  // iOS kenar-geri jesti oyunu kazara kapatmasin: oyun sirasinda "geri"yi yut
  window.addEventListener('popstate', function () {
    if (running) {
      try { history.pushState(null, '', location.href); } catch (e) {}
    }
  });

  // ---------------- Ana dongu ----------------
  var clock = new THREE.Clock();
  var respawnCubeTimer = 0;
  var lastPlayerTotal = 0;

  var adPaused = false;
  var visibilityPaused = document.hidden;

  function syncPlatformPaused() {
    platformPaused = adPaused || visibilityPaused;
    boostInput = false;
    if (window.GameAudio) window.GameAudio.setGamePaused(platformPaused);
    if (!platformPaused) clock.getDelta();
  }

  window.addEventListener('gamedistribution-game-pause', function () {
    adPaused = true;
    syncPlatformPaused();
  });
  window.addEventListener('gamedistribution-game-resume', function () {
    adPaused = false;
    syncPlatformPaused();
  });
  document.addEventListener('visibilitychange', function () {
    visibilityPaused = document.hidden;
    syncPlatformPaused();
  });

  function animate() {
    requestAnimationFrame(animate);
    var dt = Math.min(clock.getDelta(), 0.05);

    if (running && !platformPaused) {
      updatePlayerInput();

      for (var i = snakes.length - 1; i >= 0; i--) {
        var s = snakes[i];
        if (!s.isPlayer) updateAI(s, dt);
        s.update(dt);
        // hizlananlarin arkasina cizgi efekti
        if ((s.boostActive || s.speedPadTime > 0) && Math.random() < 0.85) spawnStreak(s);
      }

      // miknatis: etkisi olan yilan, yiyebilecegi kupleri kendine ceker
      for (var mS = 0; mS < snakes.length; mS++) {
        var msn = snakes[mS];
        if (msn.dead || msn.magnetTime <= 0) continue;
        var mh2 = msn.headValue();
        for (var mg = 0; mg < looseCubes.length; mg++) {
          var mlc = looseCubes[mg];
          if (mlc.value > mh2) continue;
          var mgx = msn.x - mlc.mesh.position.x;
          var mgz = msn.z - mlc.mesh.position.z;
          var mgd = Math.hypot(mgx, mgz);
          if (mgd > 0.001 && mgd < MAGNET_RANGE) {
            var step = Math.min(MAGNET_PULL * dt, mgd);
            mlc.mesh.position.x += (mgx / mgd) * step;
            mlc.mesh.position.z += (mgz / mgd) * step;
          }
        }
      }

      handleCollisions();

      if (player) {
        lastPlayerTotal = player.total();
        if (player.headValue() > bestValueEver) bestValueEver = player.headValue();
      }

      // kup sayisini koru
      respawnCubeTimer -= dt;
      if (respawnCubeTimer <= 0) {
        respawnCubeTimer = 0.4;
        for (var rs = 0; rs < 3 && looseCubes.length < LOOSE_CUBE_TARGET; rs++) spawnLooseCube();
        // fazla birikirse en eskiyi sil
        if (looseCubes.length > LOOSE_CUBE_TARGET * 2) removeLooseCube(0);
      }

      // yerdeki kupleri hafifce dondur
      var t = clock.elapsedTime;
      for (var c = 0; c < looseCubes.length; c++) {
        looseCubes[c].mesh.rotation.y += dt * 0.5;
      }
      for (var h = 0; h < hazards.length; h++) {
        hazards[h].group.rotation.y += dt * 1.2;
        hazards[h].group.position.y = Math.sin(t * 2 + h) * 0.1;
      }

      // x2 yeniden cikma: bekleme dolunca sahaya esit dagilarak geri gelir
      for (var bR = 0; bR < boosters.length; bR++) {
        var bo = boosters[bR];
        if (bo.respawn > 0) {
          bo.respawn -= dt;
          if (bo.respawn <= 0) {
            var np = spreadPos();
            bo.group.position.set(np.x, 0, np.z);
            bo.group.visible = true;
          }
        }
      }

      updateUI(dt);
      updateBoostBar();
      updateCamera(dt);
    }

    if (!platformPaused) updateStreaks(dt);
    renderer.render(scene, camera);
  }

  function renderGameToText() {
    var mode = 'menu';
    if (platformPaused) mode = 'paused';
    else if (!gameoverScreen.classList.contains('hidden')) mode = 'gameover';
    else if (running && !player) mode = 'gameover';
    else if (running && player) mode = 'playing';

    var sorted = snakes.slice().sort(function (a, b) { return b.total() - a.total(); });
    return JSON.stringify({
      coordinateSystem: 'Arena center is (0,0); +x is right and +z is down.',
      mode: mode,
      language: window.GameDistribution ? window.GameDistribution.getLanguage() : 'en',
      gameDistribution: window.GameDistribution ? window.GameDistribution.getState() : null,
      audio: window.GameAudio ? window.GameAudio.getState() : null,
      botCount: snakes.filter(function (s) { return !s.isPlayer; }).length,
      player: player ? {
        x: Math.round(player.x * 10) / 10,
        z: Math.round(player.z * 10) / 10,
        angle: Math.round(player.angle * 100) / 100,
        value: player.headValue(),
        total: player.total(),
        energy: Math.round(player.energy * 100) / 100,
        boosting: player.boostActive,
        speedPadTime: Math.round(player.speedPadTime * 10) / 10,
        magnetTime: Math.round(player.magnetTime * 10) / 10
      } : null,
      leaderboard: sorted.slice(0, 10).map(function (s) {
        return { name: s.name, total: s.total(), isPlayer: s.isPlayer };
      }),
      looseBalls: looseCubes.length,
      hazards: hazards.length,
      holes: holes.length,
      record: bestScoreRecord
    });
  }

  window.render_game_to_text = renderGameToText;

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  animate();
})();
