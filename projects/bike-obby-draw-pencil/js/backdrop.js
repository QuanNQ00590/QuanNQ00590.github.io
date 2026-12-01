// Arka plan — "Gökyüzü Obby Parkı" (Roblox havası):
//  • gök kubbesi (güneş + ışınlar + gökkuşağı) ve altta parıldayan okyanus
//  • voksel yüzen adalar: çimen, toprak, taş katmanları; ağaç, çam, çiçek, ev, sarmaşık, şelale
//  • uzakta "Tower of Hell" tarzı renkli obby kuleleri, arkada dönen neon çubuklu mini obby parkurları
//  • yuvarlak köşeli bulutlar, sıcak hava balonları, kuş sürüleri, pistin altında Roblox truss destekleri
// Tüm statik kutular TEK bir InstancedMesh'te → binlerce voksel tek çizim çağrısı.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { C } from './palette.js';
import { rng, makeTextures } from './textures.js';
import { makeBalloon, disposeObject } from './models.js';
import { t } from './i18n.js';

const unitBox = new THREE.BoxGeometry(1, 1, 1);
unitBox.userData.shared = true;
const RAINBOW = [C.part.pink, C.part.orange, C.part.yellow, C.part.lime, C.part.teal, C.part.cyan, C.part.blue, C.part.purple];
const pick = (rand, arr) => arr[(rand() * arr.length) | 0];
const jit = (rand, hex, k = 0.04) => new THREE.Color(hex).offsetHSL(0, (rand() - 0.5) * k * 0.5, (rand() - 0.5) * k);

// ---------------- Toplu kutu çizici ----------------
class BoxBatch {
  constructor() { this.d = []; this._c = new THREE.Color(); }
  add(x, y, z, sx, sy, sz, color, rz = 0, ry = 0) {
    const c = this._c.set(color);
    this.d.push(x, y, z, sx, sy, sz, rz, ry, c.r, c.g, c.b);
  }
  // Uzun bölümlerde on binlerce kutu olur: x'e göre 160 m'lik parçalara bölünür, her parça kendi sınır küresiyle
  // kamera dışındayken hiç çizilmez.
  build(material, chunk = 160) {
    const n = this.d.length / 11, d = this.d;
    const buckets = new Map();
    for (let i = 0; i < n; i++) {
      const k = Math.floor(d[i * 11] / chunk);
      (buckets.get(k) || buckets.set(k, []).get(k)).push(i);
    }
    const group = new THREE.Group();
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color();
    for (const idx of buckets.values()) {
      const im = new THREE.InstancedMesh(unitBox, material, idx.length);
      idx.forEach((i, j) => {
        const o = i * 11;
        q.setFromEuler(e.set(0, d[o + 7], d[o + 6]));
        im.setMatrixAt(j, m.compose(p.set(d[o], d[o + 1], d[o + 2]), q, s.set(d[o + 3], d[o + 4], d[o + 5])));
        im.setColorAt(j, c.setRGB(d[o + 8], d[o + 9], d[o + 10]));
      });
      im.computeBoundingSphere();
      im.receiveShadow = true;
      group.add(im);
    }
    this.d = [];
    return group;
  }
}

// Köşe renkli geometrileri x'e göre parçalayıp birleştir (peri bacaları, buz sütunları, iglolar…)
function mergeChunks(group, geos, material, chunk = 160) {
  const buckets = new Map();
  for (const g of geos) {
    g.computeBoundingBox();
    const k = Math.floor((g.boundingBox.min.x + g.boundingBox.max.x) / 2 / chunk);
    (buckets.get(k) || buckets.set(k, []).get(k)).push(g);
  }
  for (const list of buckets.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(list), material);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  for (const g of geos) g.dispose();
}

// ---------------- Voksel yapılar ----------------
function tree(B, rand, x, ty, z, s) {
  const th = (2 + (rand() * 2 | 0)) * s;
  B.add(x, ty + th / 2, z, s * 0.5, th, s * 0.5, jit(rand, C.trunk));
  if (rand() < 0.62) {
    // yuvarlak taç: 3×2×3 blok, köşeler seyrek + tepe bloğu
    const cy = ty + th + s * 0.4;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let h = 0; h < 2; h++) {
      if (Math.abs(a) + Math.abs(b) === 2 && (h === 1 || rand() < 0.5)) continue;
      B.add(x + a * s, cy + h * s, z + b * s, s, s, s, jit(rand, pick(rand, C.leaves), 0.06));
    }
    B.add(x, cy + 2 * s, z, s, s, s, jit(rand, pick(rand, C.leaves), 0.06));
    if (rand() < 0.3) B.add(x + s * 0.9, cy + s * 0.6, z + s * 1.02, s * 0.3, s * 0.3, s * 0.1, '#ff3b5c'); // elma
  } else {
    // çam: küçülen katlar
    let w = 3.2;
    for (let h = 0; h < 4; h++) { B.add(x, ty + th + h * s * 0.85, z, s * w, s * 0.85, s * w, jit(rand, pick(rand, C.pine), 0.05)); w -= 0.75; }
  }
}

function house(B, rand, x, ty, z, cell) {
  const w = cell * 2.3, h = cell * 1.5, d = cell * 1.9;
  const wall = pick(rand, C.house), roof = pick(rand, C.roof);
  B.add(x, ty + h / 2, z, w, h, d, wall);
  const a = 0.58, half = w / 2 + cell * 0.2, len = half / Math.cos(a) + cell * 0.1, th = cell * 0.22;
  const ry = ty + h + Math.tan(a) * half / 2;
  B.add(x - half / 2, ry, z, len, th, d * 1.14, roof, a);
  B.add(x + half / 2, ry, z, len, th, d * 1.14, roof, -a);
  B.add(x, ty + h + Math.tan(a) * half * 0.3, z, w * 0.55, Math.tan(a) * half * 0.6, d * 0.98, wall);  // üçgen alın
  B.add(x - w * 0.22, ty + cell * 0.45, z + d / 2 + 0.03, cell * 0.5, cell * 0.9, 0.06, '#8b5a2b');     // kapı
  B.add(x + w * 0.22, ty + h * 0.58, z + d / 2 + 0.03, cell * 0.55, cell * 0.5, 0.06, '#7fd6ff');       // pencere
  B.add(x + w * 0.3, ty + h + Math.tan(a) * half * 0.8, z - d * 0.2, cell * 0.3, cell * 0.9, cell * 0.3, '#c8553d'); // baca
}

// Yüzen voksel ada. y = en üst çimen katmanının merkezi.
function island(B, rand, o, falls) {
  const { x, y, z, cell, R, Rz, depth, trees = 0.08, flowers = 0.1, houses = 0, waterfall = 0, fallLen = 40 } = o;
  const cols = new Map();
  const K = (i, k) => (i + 500) * 1000 + (k + 500);
  for (let i = -R; i <= R; i++) for (let k = -Rz; k <= Rz; k++) {
    const nx = i / (R + 0.5), nz = k / (Rz + 0.5), rr = nx * nx + nz * nz;
    if (rr > 0.78 + rand() * 0.3) continue;
    const r = Math.sqrt(rr);
    const d = 1 + Math.max(1, Math.round((1 - r) * depth * (0.7 + rand() * 0.6)));
    cols.set(K(i, k), { i, k, d, r, hill: r < 0.5 && rand() < 0.2 ? 1 : 0 });
  }
  const tops = [];
  for (const c of cols.values()) {
    const px = x + c.i * cell, pz = z + c.k * cell;
    const nb = [cols.get(K(c.i + 1, c.k)), cols.get(K(c.i - 1, c.k)), cols.get(K(c.i, c.k + 1)), cols.get(K(c.i, c.k - 1))];
    for (let j = 0; j < c.d; j++) {
      // yalnızca görünen vokseller (iç kısımlar atlanır)
      if (j !== 0 && j !== c.d - 1 && nb.every(n => n && n.d > j)) continue;
      const col = j === 0 ? pick(rand, C.grass) : j <= 1 ? C.dirt : j <= 3 ? C.dirt2 : C.stone;
      const shrink = j === c.d - 1 && j > 1 ? 0.86 : 1;
      B.add(px, y - j * cell, pz, cell * shrink, cell, cell * shrink, jit(rand, col, 0.06));
    }
    if (c.hill) B.add(px, y + cell, pz, cell, cell, cell, jit(rand, pick(rand, C.grass), 0.06));
    // kenarlardan sarkan sarmaşıklar
    if (c.r > 0.65 && c.d <= 3 && rand() < 0.18) {
      const vl = cell * (1 + rand() * 2.5);
      B.add(px + (rand() - 0.5) * cell * 0.5, y - cell * (c.d - 0.5) - vl / 2, pz + (rand() - 0.5) * cell * 0.5, cell * 0.14, vl, cell * 0.14, jit(rand, C.leaves[2], 0.05));
    }
    tops.push({ px, pz, ty: y + cell * (0.5 + c.hill), c, used: false });
  }
  // şelale: kameraya bakan ön kenardan
  if (falls && rand() < waterfall) {
    let best = null;
    for (const t of tops) if (!t.c.hill && Math.abs(t.c.i) <= 1 && (!best || t.c.k > best.c.k)) best = t;
    if (best) {
      best.used = true;
      B.add(best.px, best.ty + 0.02, best.pz, cell * 0.7, cell * 0.06, cell * 1.01, C.water);
      falls.push({ x: best.px, y: best.ty + 0.03, z: best.pz + cell / 2 + 0.04, w: cell * 0.72, len: fallLen });
    }
  }
  // evler: merkeze yakın düz yerlere
  const housesAt = [];
  for (const t of tops) {
    if (housesAt.length >= houses) break;
    if (t.used || t.c.hill || t.c.r > 0.4 || rand() > 0.35) continue;
    if (housesAt.some(h => Math.hypot(h.px - t.px, h.pz - t.pz) < cell * 3)) continue;
    house(B, rand, t.px, t.ty, t.pz, cell); housesAt.push(t);
  }
  for (const t of tops) {
    if (t.used || housesAt.some(h => Math.hypot(h.px - t.px, h.pz - t.pz) < cell * 2)) continue;
    const v = rand();
    if (t.c.r < 0.8 && v < trees) tree(B, rand, t.px, t.ty, t.pz, cell * 0.5);
    else if (v < trees + flowers) {
      for (let f = 0; f < 1 + (rand() * 3 | 0); f++) {
        const fx = t.px + (rand() - 0.5) * cell * 0.7, fz = t.pz + (rand() - 0.5) * cell * 0.7;
        B.add(fx, t.ty + cell * 0.1, fz, cell * 0.05, cell * 0.2, cell * 0.05, '#2fa83a');
        B.add(fx, t.ty + cell * 0.22, fz, cell * 0.16, cell * 0.14, cell * 0.16, pick(rand, C.flowers));
      }
    } else if (v < trees + flowers + 0.05) B.add(t.px, t.ty + cell * 0.3, t.pz, cell * 0.8, cell * 0.6, cell * 0.8, jit(rand, pick(rand, C.leaves), 0.06));
  }
}

// Roblox truss: 4 dikme + ön yüzde basamaklar ve çaprazlar
function truss(B, x, yTop, z, len, w = 0.8) {
  const rod = 0.09;
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.add(x + dx * w / 2, yTop - len / 2, z + dz * w / 2, rod, len, rod, C.truss);
  const n = Math.floor(len / w);
  for (let i = 1; i < n; i++) B.add(x, yTop - i * w, z + w / 2, w, rod * 0.8, rod * 0.8, C.trussDark);
  for (let i = 0; i < n; i++) B.add(x, yTop - (i + 0.5) * w, z + w / 2, rod * 0.7, w * 1.35, rod * 0.7, C.trussDark, (i % 2 ? 1 : -1) * Math.PI / 4);
}

// "Tower of Hell" tarzı renkli obby kulesi
function tower(B, rand, x, z, baseY, floors, W, spinners) {
  let y = baseY;
  const off = (rand() * RAINBOW.length) | 0;
  for (let f = 0; f < floors; f++) {
    const h = W * (0.42 + rand() * 0.2), col = RAINBOW[(f + off) % RAINBOW.length];
    B.add(x, y, z, W, W * 0.07, W, col);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.add(x + dx * W * 0.44, y + h / 2, z + dz * W * 0.44, W * 0.07, h, W * 0.07, '#f4f7fb');
    // kat içinde obby engelleri
    for (let k = 0; k < 3; k++) {
      const s = W * (0.1 + rand() * 0.1);
      B.add(x + (rand() - 0.5) * W * 0.6, y + W * 0.08 + s * (0.5 + rand() * 2), z + (rand() - 0.5) * W * 0.6, s, s * 0.5, s, RAINBOW[(f + k + 3) % RAINBOW.length]);
    }
    if (rand() < 0.45) spinners.push({ x, y: y + h * 0.35, z, len: W * 0.85, th: W * 0.05 });
    y += h;
  }
  // tepede altın bitiş platformu
  B.add(x, y, z, W * 1.05, W * 0.1, W * 1.05, '#ffd21a');
  B.add(x, y + W * 0.25, z, W * 0.08, W * 0.4, W * 0.08, '#ffffff');
  B.add(x + W * 0.12, y + W * 0.38, z, W * 0.22, W * 0.12, W * 0.02, C.checkpoint);
  return y;
}

// Arkadaki mini obby parkuru: yükselip alçalan renkli bloklar + dönen neon çubuk
function miniObby(B, rand, x, y, z, spinners) {
  let px = x, py = y;
  const n = 5 + (rand() * 4 | 0), off = (rand() * RAINBOW.length) | 0;
  const pts = [];
  B.add(px - 3, py, z, 4, 0.7, 4, '#eef3f8');                            // başlangıç plakası
  B.add(px - 3, py + 0.4, z, 2.6, 0.1, 2.6, C.checkpoint);
  for (let i = 0; i < n; i++) {
    const s = 1.6 + rand() * 1.4;
    px += s + 1.6 + rand() * 2.2; py += (rand() - 0.35) * 2.2;
    const zz = z + (rand() - 0.5) * 3;
    B.add(px, py, zz, s * 1.4, 0.6, s * 1.4, RAINBOW[(i + off) % RAINBOW.length]);
    pts.push({ px, py, zz, s });
  }
  const mid = pts[(pts.length / 2) | 0];
  B.add(mid.px, mid.py + 1.1, mid.zz, 0.3, 1.6, 0.3, '#9aa7ba');
  spinners.push({ x: mid.px, y: mid.py + 1.95, z: mid.zz, len: mid.s * 2.4, th: 0.35 });
  return px;
}

// Tema ayarları: gök renkleri, güneş yönü, sis, yarım küre ışığının zemin rengi
export const THEMES = {
  sky: { skyTop: C.skyTop, skyMid: C.skyMid, horizon: C.horizon, sun: C.sun, sunAz: -30, sunEl: 7, rainbow: 0.28, fogNear: 130, fogFar: 560, hemiGround: '#cfe8d4', cloudGlow: '#a9c7e8' },
  ice: { skyTop: '#2a78ff', skyMid: '#7cc4ff', horizon: '#e6f5ff', sun: '#fff8dc', sunAz: -24, sunEl: 11, rainbow: 0, fogNear: 120, fogFar: 560, hemiGround: '#dcecff', cloudGlow: '#cfe2ff' },
  cappadocia: { skyTop: '#3b8cff', skyMid: '#8cc6ff', horizon: '#ffdcb6', sun: '#ffc36e', sunAz: 36, sunEl: 5, rainbow: 0, fogNear: 120, fogFar: 600, hemiGround: '#f2d4b4', cloudGlow: '#ffc9b8' },
};

function hash3(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }

// Peri bacası profili (yarıçap, yükseklik oranı). kind: 0 = bazalt şapkalı, 1 = sivri koni, 2 = kubbeli kalın kaya
const CHIMNEY = [
  [[1.25, 0], [1.0, 0.08], [0.8, 0.3], [0.56, 0.58], [0.38, 0.78], [0.3, 0.86], [0.72, 0.88], [0.78, 0.92], [0.5, 0.97], [0.02, 1]],
  [[1.3, 0], [1.0, 0.15], [0.72, 0.45], [0.42, 0.75], [0.18, 0.93], [0.02, 1]],
  [[1.3, 0], [1.15, 0.2], [1.02, 0.55], [0.86, 0.8], [0.56, 0.95], [0.02, 1]],
];
const profR = (kind, t) => {
  const pr = CHIMNEY[kind];
  for (let i = 1; i < pr.length; i++) if (t <= pr[i][1]) { const [r0, y0] = pr[i - 1], [r1, y1] = pr[i]; return r0 + (r1 - r0) * (t - y0) / (y1 - y0); }
  return 0;
};

// Tüf kaya (peri bacası / destek sütunu) geometrisi: katman renkli, pürüzlü, düz gölgeli
function tuffRock(geos, profile, x, baseY, z, H, R, capFrom = 2, seed = 0) {
  const geo = new THREE.LatheGeometry(profile.map(([r, t]) => new THREE.Vector2(r * R, t * H)), 10);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
    const h = hash3(Math.round(px * 20) + seed, Math.round(py * 20), Math.round(pz * 20));
    const top = py > H * 0.985;
    const k = top ? 1 : 1 + (h - 0.5) * 0.22;
    pos.setXYZ(i, px * k, py + (top ? 0 : (h - 0.5) * H * 0.012), pz * k);
    if (py / H >= capFrom) c.set(h < 0.5 ? C.tuffCap : '#7d5a47');
    else { const n = C.tuff.length; c.set(C.tuff[((Math.floor(py / 2.6 + seed * 0.37 + h * 0.6) % n) + n) % n]); }
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.deleteAttribute('uv');
  geo.computeVertexNormals();
  geo.translate(x, baseY, z);
  geos.push(geo);
}

function fairyChimney(geos, B, rand, x, baseY, z, H, R, kind, caves = 0.5) {
  tuffRock(geos, CHIMNEY[kind], x, baseY, z, H, R, kind === 0 ? 0.865 : 2, (x * 13 + z * 7) | 0);
  // mağara ev pencereleri ve kapısı (kameraya bakan yüzde)
  if (H > 9 && rand() < caves) {
    const n = 2 + (rand() * 4 | 0);
    for (let i = 0; i < n; i++) {
      const t = 0.18 + rand() * (kind === 1 ? 0.35 : 0.45), az = (rand() - 0.5) * 1.3;
      const r = profR(kind, t) * R * 0.97;
      B.add(x + Math.sin(az) * r, baseY + t * H, z + Math.cos(az) * r, R * 0.2, R * 0.3, 0.4, C.cave, 0, az);
    }
    const r0 = profR(kind, 0.04) * R * 0.95;
    B.add(x, baseY + R * 0.3, z + r0, R * 0.3, R * 0.6, 0.4, '#8b5a2b');
  }
}

// Erciyes ve uzak düz tepeli yaylalar: sis dışı, önceden puslu renklerle boyanır
function farMountains(group, x0, x1) {
  const cone = (x, z, R, H, seed) => {
    let g = new THREE.ConeGeometry(R, H, 16, 6);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), h = hash3(Math.round(p.getX(i)) + seed, Math.round(y), Math.round(p.getZ(i)));
      if (y < H / 2 - 1) p.setXYZ(i, p.getX(i) * (1 + (h - 0.5) * 0.25), y + (h - 0.5) * H * 0.04, p.getZ(i) * (1 + (h - 0.5) * 0.25));
    }
    g = g.toNonIndexed(); g.computeVertexNormals();
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let f = 0; f < pos.count; f += 3) {
      const cy = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3 / H + 0.5;
      c.set(cy > 0.7 ? C.snow : cy > 0.6 && (f / 3) % 2 ? C.snow : C.erciyes);
      for (let v = 0; v < 3; v++) col.set([c.r, c.g, c.b], (f + v) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
    m.position.set(x, -60 + H / 2, z); m.renderOrder = -8; m.frustumCulled = false;
    group.add(m);
  };
  const mid = (x0 + x1) / 2;
  cone(mid + 60, -880, 380, 300, 1);
  cone(mid - 260, -860, 200, 150, 2);
  // yaylalar
  for (const [z, col, base] of [[-640, C.mesa[0], -30], [-560, C.mesa[1], -40]]) {
    const s = new THREE.Shape();
    let x = x0 - 700; s.moveTo(x, -200); s.lineTo(x, base);
    let k = z;
    while (x < x1 + 700) {
      const w = 60 + hash3(x, k, 3) * 120, h = base + 25 + hash3(x, k, 9) * 55;
      s.lineTo(x + 18, h); s.lineTo(x + w, h); s.lineTo(x + w + 18, base + hash3(x, k, 5) * 10);
      x += w + 18 + hash3(x, k, 7) * 40; s.lineTo(x, base);
    }
    s.lineTo(x, -200);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: col, fog: false }));
    m.position.z = z; m.renderOrder = -8; m.frustumCulled = false;
    group.add(m);
  }
}

// Işıklı dev reklam panosu: "CAPPADOCIA"
function billboardTexture(texts) {
  const cv = document.createElement('canvas'); cv.width = 1536; cv.height = 432;
  const W = cv.width, H = cv.height;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const draw = () => {
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#3d7dff'); g.addColorStop(0.45, '#ff9ec8'); g.addColorStop(0.75, '#ffc36b'); g.addColorStop(1, '#ffe2a6');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const sg = ctx.createRadialGradient(1260, 330, 10, 1260, 330, 230);
    sg.addColorStop(0, 'rgba(255,250,210,1)'); sg.addColorStop(0.25, 'rgba(255,220,120,0.9)'); sg.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    // peri bacası siluetleri
    const chim = (x, w, h, col) => {
      ctx.fillStyle = col; ctx.beginPath();
      ctx.moveTo(x - w, H); ctx.quadraticCurveTo(x - w * 0.35, H - h * 0.5, x - w * 0.18, H - h); ctx.lineTo(x + w * 0.18, H - h);
      ctx.quadraticCurveTo(x + w * 0.35, H - h * 0.5, x + w, H); ctx.fill();
      ctx.fillStyle = '#7a4d3a'; ctx.beginPath(); ctx.ellipse(x, H - h, w * 0.42, w * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    };
    [[80, 70, 170], [210, 55, 120], [1400, 80, 190], [1500, 50, 110], [330, 40, 90], [1180, 45, 100]].forEach(([x, w, h], i) => chim(x, w, h, i % 2 ? '#f0b98e' : '#e9a276'));
    // balonlar
    const balloon = (x, y, r, c1, c2) => {
      for (let k = 0; k < 6; k++) {
        ctx.fillStyle = k % 2 ? c1 : c2; ctx.beginPath();
        ctx.ellipse(x, y, r * (1 - k / 6), r * 1.1, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - r * 0.5, y + r * 0.9); ctx.lineTo(x - r * 0.15, y + r * 1.5); ctx.moveTo(x + r * 0.5, y + r * 0.9); ctx.lineTo(x + r * 0.15, y + r * 1.5); ctx.stroke();
      ctx.fillStyle = '#8a5a2b'; ctx.fillRect(x - r * 0.18, y + r * 1.5, r * 0.36, r * 0.28);
    };
    balloon(120, 110, 46, '#ff4f7b', '#ffd21a'); balloon(1420, 90, 52, '#16bdb5', '#ffffff'); balloon(1290, 170, 30, '#9c5cff', '#ff9a1f'); balloon(250, 60, 26, '#2e60d8', '#ffffff');
    // yazı (dile göre: TR/EN "CAPPADOCIA · TÜRKİYE", RU "КАППАДОКИЯ · ТУРЦИЯ")
    const big = t('bb.capp'), small = t('bb.country');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.font = '700 190px "Fredoka", "Arial Black", Impact, sans-serif';
    ctx.lineWidth = 34; ctx.strokeStyle = '#3b1b5a'; ctx.strokeText(big, W / 2, 196);
    ctx.fillStyle = '#ff8a1f'; ctx.fillText(big, W / 2, 206);
    ctx.fillStyle = '#ffffff'; ctx.fillText(big, W / 2, 194);
    ctx.font = '700 64px "Fredoka", "Arial Black", Impact, sans-serif';
    ctx.lineWidth = 16; ctx.strokeText(small, W / 2, 352);
    ctx.fillStyle = '#ffe14a'; ctx.fillText(small, W / 2, 352);
  };
  draw();
  // yazı tipi (Kiril dahil) yüklenince yeniden çiz; dil değişince Backdrop.redrawTexts aynı işlevi çağırır
  const refresh = () => document.fonts?.load('700 190px "Fredoka"', t('bb.capp') + t('bb.country')).then(() => { draw(); tex.needsUpdate = true; }).catch(() => {});
  refresh();
  texts?.push(refresh);
  return tex;
}

function billboard(group, B, x, y, z, groundY, bulbs, texts) {
  const W = 34, H = W * 432 / 1536;
  const g = new THREE.Group(); g.position.set(x, y, z); group.add(g);
  const gray = new THREE.MeshLambertMaterial({ color: '#e8ecf2' });
  const face = new THREE.MeshBasicMaterial({ map: billboardTexture(texts) });
  const panel = new THREE.Mesh(unitBox, [gray, gray, gray, gray, face, gray]);
  panel.scale.set(W, H, 0.5); g.add(panel);
  const frameM = new THREE.MeshLambertMaterial({ color: C.part.sunset });
  for (const [px, py, sx, sy] of [[0, H / 2 + 0.35, W + 1.4, 0.7], [0, -H / 2 - 0.35, W + 1.4, 0.7], [-W / 2 - 0.35, 0, 0.7, H], [W / 2 + 0.35, 0, 0.7, H]]) {
    const f = new THREE.Mesh(unitBox, frameM); f.scale.set(sx, sy, 0.8); f.position.set(px, py, 0.05); g.add(f);
  }
  // çerçeve üstünde sırayla yanan ampuller
  const bulbGeo = new THREE.SphereGeometry(0.22, 8, 6);
  const on = new THREE.MeshBasicMaterial({ color: '#fff6b0' }), off = new THREE.MeshBasicMaterial({ color: '#ff9a1f' });
  const n = 26;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    for (const yy of [H / 2 + 0.35, -H / 2 - 0.35]) {
      const b = new THREE.Mesh(bulbGeo, on); b.position.set(-W / 2 + t * W, yy, 0.5); g.add(b);
      bulbs.push({ m: b, i, on, off });
    }
  }
  // bakım platformu + iki truss ayak (zeminden)
  const walk = new THREE.Mesh(unitBox, new THREE.MeshLambertMaterial({ color: '#9aa7ba' }));
  walk.scale.set(W * 0.9, 0.25, 1.6); walk.position.set(0, -H / 2 - 1.1, 0.8); g.add(walk);
  const legTop = y - H / 2 - 0.7, len = legTop - groundY + 2;
  for (const dx of [-W * 0.3, W * 0.3]) truss(B, x + dx, legTop, z - 0.4, len, 1.3);
}

// ================= Buz Dağı yardımcıları =================
function snowPine(B, rand, x, gy, z, s) {
  B.add(x, gy + s * 0.6, z, s * 0.4, s * 1.2, s * 0.4, C.trunk);
  let w = 3.4;
  for (let i = 0; i < 4; i++) {
    const y = gy + s * (1.2 + i * 0.95);
    B.add(x, y, z, s * w, s * 0.9, s * w, jit(rand, pick(rand, C.pineSnow), 0.05));
    B.add(x, y + s * 0.5, z, s * w * 0.82, s * 0.16, s * w * 0.82, '#ffffff');   // dallarda kar
    w -= 0.78;
  }
  B.add(x, gy + s * 5.1, z, s * 0.5, s * 0.5, s * 0.5, '#ffffff');
}
function snowman(B, x, gy, z, s) {
  B.add(x, gy + s * 0.55, z, s * 1.1, s * 1.1, s * 1.1, '#ffffff');
  B.add(x, gy + s * 1.45, z, s * 0.8, s * 0.8, s * 0.8, '#f7fbff');
  B.add(x, gy + s * 2.15, z, s * 0.6, s * 0.6, s * 0.6, '#ffffff');
  B.add(x, gy + s * 2.55, z, s * 0.7, s * 0.08, s * 0.7, '#22252c');
  B.add(x, gy + s * 2.8, z, s * 0.44, s * 0.45, s * 0.44, '#22252c');
  B.add(x + s * 0.4, gy + s * 2.15, z, s * 0.35, s * 0.1, s * 0.1, '#ff8a1f');       // havuç burun
  B.add(x, gy + s * 1.8, z + s * 0.36, s * 0.7, s * 0.14, s * 0.1, '#ff4f7b');       // atkı
  for (const dz of [-0.14, 0.14]) B.add(x + s * 0.25, gy + s * 2.28, z + dz * s, s * 0.08, s * 0.08, s * 0.08, '#22252c');
}
function penguin(B, x, gy, z, s, rot) {
  B.add(x, gy + s * 0.55, z, s * 0.6, s * 1.0, s * 0.5, '#1e2230', 0, rot);
  B.add(x + Math.sin(rot) * s * 0.02, gy + s * 0.5, z + Math.cos(rot) * s * 0.22, s * 0.42, s * 0.75, s * 0.1, '#ffffff', 0, rot);
  B.add(x, gy + s * 1.2, z, s * 0.5, s * 0.42, s * 0.44, '#1e2230', 0, rot);
  B.add(x + Math.sin(rot) * s * 0.28, gy + s * 1.15, z + Math.cos(rot) * s * 0.28, s * 0.16, s * 0.1, s * 0.16, '#ffb02e', 0, rot);
  B.add(x, gy + s * 0.04, z + s * 0.1, s * 0.45, s * 0.08, s * 0.3, '#ffb02e', 0, rot);
}
function cabin(B, rand, x, gy, z, s) {
  const w = s * 3, h = s * 2.2, d = s * 2.6, a = 0.62, half = w / 2 + s * 0.3, len = half / Math.cos(a) + s * 0.1;
  B.add(x, gy + h / 2, z, w, h, d, pick(rand, C.cabin));
  B.add(x, gy + h * 0.2, z, w + 0.05, h * 0.12, d + 0.05, '#8b5a2b');
  const ry = gy + h + Math.tan(a) * half / 2;
  B.add(x - half / 2, ry, z, len, s * 0.3, d * 1.2, '#ffffff', a);
  B.add(x + half / 2, ry, z, len, s * 0.3, d * 1.2, '#ffffff', -a);
  B.add(x, gy + h + Math.tan(a) * half * 0.3, z, w * 0.55, Math.tan(a) * half * 0.6, d * 0.98, '#8b5a2b');
  B.add(x - w * 0.22, gy + s * 0.65, z + d / 2 + 0.03, s * 0.7, s * 1.3, 0.06, '#5a3a22');
  B.add(x + w * 0.22, gy + h * 0.58, z + d / 2 + 0.03, s * 0.8, s * 0.7, 0.06, '#ffe27a');
  B.add(x + w * 0.3, gy + h + Math.tan(a) * half * 0.8, z - d * 0.2, s * 0.4, s * 1.2, s * 0.4, '#7d8aa3');
}
// kar kubbesi (iglo) ve buz kristali: köşe renkli geometri
function igloo(geos, x, gy, z, r) {
  const g = new THREE.SphereGeometry(r, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed();
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let f = 0; f < pos.count; f += 3) {
    const cy = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3 / r;
    const row = Math.floor(cy * 5), ang = Math.floor((Math.atan2(pos.getZ(f), pos.getX(f)) + Math.PI) * 3);
    c.set((row + ang) % 2 ? '#ffffff' : '#e4f1fb');
    for (let v = 0; v < 3; v++) col.set([c.r, c.g, c.b], (f + v) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.computeVertexNormals();
  g.translate(x, gy, z); geos.push(g);
  const door = new THREE.CylinderGeometry(r * 0.35, r * 0.35, r * 0.7, 10, 1, false, 0, Math.PI).toNonIndexed();
  door.rotateZ(Math.PI / 2); door.rotateY(Math.PI / 2);
  const dc = new Float32Array(door.attributes.position.count * 3); for (let i = 0; i < dc.length; i += 3) dc.set([0.18, 0.22, 0.3], i);
  door.setAttribute('color', new THREE.BufferAttribute(dc, 3)); door.deleteAttribute('uv'); door.computeVertexNormals();
  door.translate(x, gy, z + r * 0.85); geos.push(door);
}
function crystal(geos, x, gy, z, h, r, tone) {
  let g = new THREE.CylinderGeometry(0.02, r, h, 6, 1).toNonIndexed();
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { c.set(pos.getY(i) > h * 0.3 ? '#e8fbff' : tone); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.computeVertexNormals();
  g.rotateZ((hash3(x, z, 3) - 0.5) * 0.5);
  g.translate(x, gy + h / 2 - 0.5, z); geos.push(g);
}
function iceColumn(geos, x, gy, z, H) {
  const g = new THREE.CylinderGeometry(0.95, 1.25, H, 6, Math.max(1, Math.round(H / 4))).toNonIndexed();
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let f = 0; f < pos.count; f += 3) {
    const k = hash3(Math.round(pos.getX(f) * 3) + x, Math.round(pos.getY(f)), 2);
    c.set(k < 0.33 ? C.iceTone[0] : k < 0.66 ? C.iceTone[1] : C.iceTone[2]);
    for (let v = 0; v < 3; v++) col.set([c.r, c.g, c.b], (f + v) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.computeVertexNormals();
  g.translate(x, gy + H / 2, z); geos.push(g);
}
function snowPeaks(group, x0, x1) {
  const peak = (x, z, R, H, seed, baseY) => {
    let g = new THREE.ConeGeometry(R, H, 9, 5);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), h = hash3(Math.round(p.getX(i)) + seed, Math.round(y), Math.round(p.getZ(i)));
      if (y < H / 2 - 1) p.setXYZ(i, p.getX(i) * (1 + (h - 0.5) * 0.35), y + (h - 0.5) * H * 0.05, p.getZ(i) * (1 + (h - 0.5) * 0.35));
    }
    g = g.toNonIndexed(); g.computeVertexNormals();
    const pos = g.attributes.position, nor = g.attributes.normal, col = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let f = 0; f < pos.count; f += 3) {
      const cy = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3 / H + 0.5, steep = Math.abs(nor.getY(f)) < 0.45;
      c.set(cy > 0.45 && !(steep && cy < 0.8) ? '#f8fbff' : steep ? '#9aa9c4' : '#dbe7f6');
      c.lerp(new THREE.Color(C.horizon), Math.min(0.55, -z / 1600));
      for (let v = 0; v < 3; v++) col.set([c.r, c.g, c.b], (f + v) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, flatShading: true }));
    m.position.set(x, baseY + H / 2, z); m.renderOrder = -8; m.frustumCulled = false;
    group.add(m);
  };
  const span = x1 - x0 + 1400;
  for (let i = 0; i < 9; i++) peak(x0 - 700 + span * (i + 0.5) / 9 + (hash3(i, 1, 1) - 0.5) * 120, -760 - hash3(i, 2, 2) * 180, 170 + hash3(i, 3, 3) * 120, 220 + hash3(i, 4, 4) * 160, i, -90);
  for (let i = 0; i < 12; i++) peak(x0 - 600 + span * (i + 0.5) / 12, -520 - hash3(i, 5, 5) * 60, 90 + hash3(i, 6, 6) * 60, 110 + hash3(i, 7, 7) * 80, i + 40, -60);
}

export class Backdrop {
  // density: 1 = tam detay, düşük kalitede ~0.45 (daha seyrek ada/baca/ağaç, daha az bulut ve balon)
  constructor(scene, level, { theme = 'sky', seed = 21, density = 1, snow = 900 } = {}) {
    this.scene = scene;
    this.density = density; this.snowCount = snow;
    const D = density, few = (n) => Math.max(2, Math.round(n * (0.4 + 0.6 * D)));
    this._D = D; this._few = few;
    this.theme = theme;
    const th = THEMES[theme] || THEMES.sky;
    this.hemiGround = th.hemiGround;
    scene.background.set(th.horizon); scene.fog.color.set(th.horizon); scene.fog.near = th.fogNear; scene.fog.far = th.fogFar;
    const rand = rng(seed);
    this.T = makeTextures();
    this.group = new THREE.Group(); scene.add(this.group);
    this.x0 = -140; this.x1 = level.maxX + 160;
    const plats = level.platforms;
    this.trackY = (x) => {
      let best = 0, bd = Infinity;
      for (const p of plats) { const d = x < p.x0 ? p.x0 - x : x > p.x1 ? x - p.x1 : 0; if (d < bd) { bd = d; best = p.top; } }
      return best;
    };
    this.falls = []; this.spinDefs = []; this.cloudDefs = []; this.balloons = []; this.flocks = []; this.bulbs = []; this.chairs = []; this.texts = [];
    this._makeSky(th);
    const B = new BoxBatch();
    if (theme === 'cappadocia') this._buildCappadocia(B, rand, plats);
    else if (theme === 'ice') this._buildIce(B, rand, plats);
    else this._buildSky(B, rand, plats);
    this.boxes = B.build(new THREE.MeshLambertMaterial({ color: '#ffffff' }));
    this.group.add(this.boxes);
    this._makeFalls();
    this._makeSpinners(rand);
    this._makeClouds(th);
    this._makeFlocks(rand, theme === 'cappadocia' ? '#c9ced8' : '#ffffff', theme === 'cappadocia' ? 5 : 3);
    if (theme === 'ice') this._makeSnow();
  }

  // ---------- Gök kubbesi ----------
  _makeSky(th) {
    const dirFrom = (azDeg, elDeg) => { const a = azDeg * Math.PI / 180, e = elDeg * Math.PI / 180; return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        top: { value: new THREE.Color(th.skyTop) }, mid: { value: new THREE.Color(th.skyMid) }, horizon: { value: new THREE.Color(th.horizon) },
        sunCol: { value: new THREE.Color(th.sun) }, sunDir: { value: dirFrom(th.sunAz, th.sunEl) }, rbDir: { value: dirFrom(24, -19) }, rbAmt: { value: th.rainbow }, t: { value: 0 },
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position = p.xyww; }',
      fragmentShader: `uniform vec3 top, mid, horizon, sunCol, sunDir, rbDir; uniform float rbAmt, t; varying vec3 vDir;
        vec3 hue(float h){ return clamp(abs(mod(h*6.0+vec3(0.0,4.0,2.0),6.0)-3.0)-1.0, 0.0, 1.0); }
        void main(){
          vec3 d = normalize(vDir);
          float e = d.y;
          vec3 c = mix(horizon, mid, smoothstep(-0.01, 0.22, e));
          c = mix(c, top, smoothstep(0.22, 0.8, e));
          float s = max(dot(d, sunDir), 0.0);
          c += sunCol * (pow(s, 6.0) * 0.35 + pow(s, 60.0) * 0.55);
          vec3 sx = normalize(cross(sunDir, vec3(0.0, 1.0, 0.0))); vec3 sy = cross(sx, sunDir);
          float ang = atan(dot(d, sy), dot(d, sx));
          float rays = pow(abs(sin(ang * 8.0 + t * 0.12)), 10.0) * smoothstep(0.86, 0.985, s) * (1.0 - smoothstep(0.992, 0.998, s));
          c += sunCol * rays * 0.35;
          c = mix(c, vec3(1.0, 0.99, 0.92), smoothstep(0.9972, 0.9982, s));
          float ra = acos(clamp(dot(d, rbDir), -1.0, 1.0));
          float band = (ra - 0.44) / 0.06;
          if (band > 0.0 && band < 1.0) c = mix(c, hue(0.8 * (1.0 - band)), sin(band * 3.14159) * rbAmt * smoothstep(0.0, 0.1, e));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), this.skyMat);
    this.dome.renderOrder = -10; this.dome.frustumCulled = false;
    this.group.add(this.dome);
  }

  // ================= Tema 1: Gökyüzü Obby Parkı =================
  _buildSky(B, rand, plats) {
    const { x0, x1, trackY } = this, falls = this.falls;
    this.oceanMat = new THREE.ShaderMaterial({
      uniforms: { shallow: { value: new THREE.Color(C.ocean) }, deep: { value: new THREE.Color(C.oceanDeep) }, horizon: { value: new THREE.Color(C.horizon) }, t: { value: 0 } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform vec3 shallow, deep, horizon; uniform float t; varying vec3 vW;
        void main(){
          float d = length(vW.xz - cameraPosition.xz);
          vec3 c = mix(shallow, deep, smoothstep(150.0, 800.0, d));
          float wv = sin(vW.x * 0.05 + t * 0.6) * sin(vW.z * 0.07 - t * 0.4);
          c *= 0.95 + wv * 0.05;
          float sp = pow(max(0.0, sin(vW.x * 0.19 + t * 1.3) * sin(vW.z * 0.31 - t * 1.1) * sin((vW.x + vW.z) * 0.09 + t)), 8.0);
          c += vec3(0.85) * sp * (1.0 - smoothstep(250.0, 800.0, d));
          c = mix(c, horizon, smoothstep(420.0, 1150.0, d));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
      fog: false,
    });
    this.ocean = new THREE.Mesh(new THREE.PlaneGeometry(2600, 1400).rotateX(-Math.PI / 2), this.oceanMat);
    this.ocean.renderOrder = -9; this.ocean.frustumCulled = false;
    this.group.add(this.ocean);

    // uzak dev adalar
    for (let x = x0 - 80; x < x1 + 120; x += (80 + rand() * 60) / this._D) {
      island(B, rand, { x, y: 10 + rand() * 50, z: -200 - rand() * 90, cell: 4.5, R: 5 + (rand() * 4 | 0), Rz: 3 + (rand() * 2 | 0), depth: 7, trees: 0.12, flowers: 0.05, houses: rand() < 0.5 ? 2 : 0, waterfall: 0.7, fallLen: 90 }, falls);
    }
    // uzak obby kuleleri
    for (let x = x0 + 40 + rand() * 60; x < x1 + 100; x += (150 + rand() * 90) / this._D) {
      const z = -300 - rand() * 60, baseY = -20 + rand() * 20, W = 16 + rand() * 6;
      island(B, rand, { x, y: baseY - W * 0.1 - 4.5 * 0.5, z, cell: 4.5, R: 5, Rz: 4, depth: 6, trees: 0.05, flowers: 0 }, null);
      tower(B, rand, x, z, baseY, 5 + (rand() * 5 | 0), W, this.spinDefs);
    }
    // orta katman adalar — pist yüksekliğinin hemen çevresinden kaçın: ya belirgin yukarıda ya belirgin aşağıda
    for (let x = x0; x < x1; x += (26 + rand() * 26) / this._D) {
      const ty = trackY(x), up = rand() < 0.6;
      island(B, rand, { x: x + rand() * 8, y: ty + (up ? 9 + rand() * 16 : -12 - rand() * 12), z: -34 - rand() * 50, cell: 1.8 + rand() * 0.6, R: 4 + (rand() * 4 | 0), Rz: 3 + (rand() * 2 | 0), depth: 7, trees: 0.1, flowers: 0.12, houses: rand() < 0.4 ? 1 : 0, waterfall: 0.45, fallLen: 45 }, falls);
    }
    // arkadaki mini obby parkurları
    if (this._D > 0.6) for (let x = x0 + 20; x < x1; x += 55 + rand() * 45) miniObby(B, rand, x, trackY(x) + 6 + rand() * 12, -22 - rand() * 14, this.spinDefs);
    // pistin altında küçük adacıklar (pist hizasında görünüp "gidilebilir" sanılmasın diye belirgin aşağıda)
    for (let x = x0 + 30; x < x1; x += (24 + rand() * 18) / this._D) {
      island(B, rand, { x, y: trackY(x) - 14 - rand() * 5, z: -9 - rand() * 8, cell: 1.1, R: 3 + (rand() * 3 | 0), Rz: 2 + (rand() * 2 | 0), depth: 5, trees: 0.14, flowers: 0.18, waterfall: 0.35, fallLen: 25 }, falls);
    }
    // pist altı truss destekleri
    for (const p of plats) {
      const w = p.x1 - p.x0, n = Math.max(1, Math.round(w / 10));
      for (let i = 0; i < n; i++) truss(B, p.x0 + w * (i + 0.5) / n, p.bottom - 0.02, 0, 34);
    }
    // bulutlar (kamera çevresinde döner): yüksek, orta ve pistin altında — y kameraya göre
    for (let i = 0; i < this._few(22); i++) this._cloud(rand, rand(), 40 + rand() * 50, -160 - rand() * 120, 14 + rand() * 12);
    for (let i = 0; i < this._few(20); i++) this._cloud(rand, rand(), 10 + rand() * 22, -40 - rand() * 60, 5 + rand() * 4);
    for (let i = 0; i < this._few(26); i++) this._cloud(rand, rand(), -19 - rand() * 9, -6 - rand() * 26, 5 + rand() * 5);
    const pairs = [[C.part.pink, C.part.yellow], [C.part.cyan, '#ffffff'], [C.part.orange, C.part.purple], [C.part.lime, C.part.blue], ['#ff3b3b', '#ffffff']];
    for (let i = 0; i < this._few(10); i++) {
      const [a, b] = pick(rand, pairs);
      this._balloon(makeBalloon(a, b, 0), rand(), 8 + rand() * 20, -20 - rand() * 60, 2.4 + rand() * 1.6, rand, true);
    }
  }

  // ================= Tema 2: Kapadokya =================
  _buildCappadocia(B, rand, plats) {
    const { x0, x1, trackY } = this;
    const rocks = [];
    // --- vadi zemini: hafif dalgalı tüf düzlüğü, bağlar; arkada yükselen vadi duvarı
    const groundH = (x, z) => {
      let h = -24 + Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.035) * 2.2 + Math.sin(x * 0.057 + z * 0.043) * 1.1;
      const back = Math.max(0, -z - 190);
      return h + Math.min(70, back * 0.4) * (0.7 + 0.3 * Math.sin(x * 0.013));
    };
    this.groundH = groundH;
    const GW = x1 - x0 + 700, GD = 600;
    const gg = new THREE.PlaneGeometry(GW, GD, Math.round(GW / 7), 86).rotateX(-Math.PI / 2);
    gg.translate((x0 + x1) / 2, 0, -GD / 2 + 50);
    {
      const pos = gg.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i), h = groundH(x, z);
        pos.setY(i, h);
        const n = Math.sin(x * 0.045) * Math.sin(z * 0.06 + x * 0.01) + Math.sin(x * 0.11 + z * 0.09) * 0.4;
        if (z > -185 && n > 0.55) c.set(C.vine[(Math.floor(x / 5) + Math.floor(z / 5)) & 1 ? 0 : 1]);
        else if (z > -185 && n < -0.9) c.set('#d9b27f');
        else c.set(C.tuff[Math.floor((h + 40) / 3.2) % C.tuff.length]);
        c.offsetHSL(0, 0, (hash3(x, z, 1) - 0.5) * 0.03);
        col.set([c.r, c.g, c.b], i * 3);
      }
      gg.setAttribute('color', new THREE.BufferAttribute(col, 3));
      gg.deleteAttribute('uv');
      gg.computeVertexNormals();
    }
    const ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    ground.receiveShadow = true;
    this.group.add(ground);
    farMountains(this.group, x0, x1);

    // --- peri bacaları
    const cluster = (x, z, big) => {
      const n = 1 + (rand() * 4 | 0);
      for (let i = 0; i < n; i++) {
        const cx = x + (rand() - 0.5) * (big ? 30 : 12), cz = z + (rand() - 0.5) * (big ? 24 : 8);
        const H = (big ? 26 : 16) + rand() * (big ? 24 : 16), R = H * (0.16 + rand() * 0.08);
        const kind = rand() < 0.55 ? 0 : rand() < 0.6 ? 1 : 2;
        fairyChimney(rocks, B, rand, cx, groundH(cx, cz) - 1, cz, H, R, kind);
      }
    };
    for (let x = x0 - 40; x < x1 + 60; x += (22 + rand() * 20) / this._D) cluster(x, -230 - rand() * 80, true);
    for (let x = x0; x < x1; x += (22 + rand() * 18) / this._D) cluster(x, -75 - rand() * 100, rand() < 0.3);
    // pistin arkasında: tepeleri pist hizasına gelmesin (ya belirgin aşağıda ya çok yukarıda)
    for (let x = x0 + 10; x < x1; x += (30 + rand() * 24) / this._D) {
      const z = -30 - rand() * 25, gy = groundH(x, z), ty = trackY(x);
      const tall = rand() < 0.2;
      const H = tall ? ty + 14 + rand() * 10 - gy : Math.max(8, ty - 6 - rand() * 8 - gy);
      fairyChimney(rocks, B, rand, x, gy - 1, z, H, H * (0.15 + rand() * 0.06), rand() < 0.6 ? 0 : 1, 0.7);
    }
    // Uçhisar kalesi: pencerelerle dolu dev kubbeli kaya + Türk bayrağı
    {
      const ux = x0 + (x1 - x0) * 0.55, uz = -250, gy = groundH(ux, uz), H = 70, R = 22;
      tuffRock(rocks, CHIMNEY[2], ux, gy - 2, uz, H, R, 2, 99);
      for (let i = 0; i < 38; i++) {
        const t = 0.1 + rand() * 0.72, az = (rand() - 0.5) * 1.6, r = profR(2, t) * R * 0.98;
        B.add(ux + Math.sin(az) * r, gy - 2 + t * H, uz + Math.cos(az) * r, 1.4, 2, 0.6, C.cave, 0, az);
      }
      const top = gy - 2 + H;
      B.add(ux, top + 6, uz, 0.35, 12, 0.35, '#e8ecf2');
      this.flag = makeTurkishFlag(); this.flag.position.set(ux + 0.2, top + 10.5, uz); this.group.add(this.flag);
    }
    // --- pistin altındaki tüf sütunlar
    for (const p of plats) {
      const w = p.x1 - p.x0, n = Math.max(1, Math.round(w / 11));
      for (let i = 0; i < n; i++) {
        const x = p.x0 + w * (i + 0.5) / n, gy = groundH(x, 0) - 1, H = p.bottom - gy;
        if (H > 1) tuffRock(rocks, [[1.35, 0], [1.0, 0.12], [0.85, 0.5], [0.95, 0.9], [1.15, 1]], x, gy, -0.2, H, 1.0, 2, i * 31 + (x | 0));
      }
    }
    mergeChunks(this.group, rocks, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));

    // --- vadi süsleri: kavaklar, kayısı ağaçları, küçük taş evler
    for (let x = x0; x < x1; x += (6 + rand() * 10) / this._D) {
      const z = -35 - rand() * 150, gy = groundH(x, z) + 0.2, v = rand();
      if (v < 0.45) {
        const h = 7 + rand() * 6;
        B.add(x, gy + 0.8, z, 0.5, 1.6, 0.5, C.trunk);
        B.add(x, gy + 1.6 + h / 2, z, 1.6, h, 1.6, jit(rand, pick(rand, C.poplar), 0.05));
        B.add(x, gy + 1.6 + h + 0.6, z, 0.9, 1.2, 0.9, jit(rand, pick(rand, C.poplar), 0.05));
      } else if (v < 0.75) tree(B, rand, x, gy, z, 0.9);
      else if (v < 0.85) {
        const w = 3 + rand() * 3, h = 2.5 + rand() * 2;
        B.add(x, gy + h / 2, z, w, h, 3, pick(rand, C.tuff));
        B.add(x, gy + h + 0.15, z, w + 0.4, 0.3, 3.4, '#d9a37a');
        B.add(x - w * 0.2, gy + 0.9, z + 1.52, 0.9, 1.8, 0.1, '#8b5a2b');
        B.add(x + w * 0.25, gy + h * 0.6, z + 1.52, 0.7, 0.7, 0.1, '#5fb7e8');
      }
    }

    // --- dev CAPPADOCIA reklam panoları
    for (let bx = 34; bx < this.x1 - 200; bx += 620) {
      const z = -38, y = trackY(bx) + 10;
      billboard(this.group, B, bx, y, z, groundH(bx, z), this.bulbs, this.texts);
    }

    // --- sabah pusu gibi ince, pembe bulutlar
    for (let i = 0; i < this._few(20); i++) this._cloud(rand, rand(), 70 + rand() * 60, -250 - rand() * 150, 12 + rand() * 10, 0.45);

    // --- balonlar: kalabalık, farklı derinliklerde, bazıları vadinin içinden yükselir
    const pairs = [['#ff4f7b', '#ffd21a'], ['#16bdb5', '#ffffff'], ['#ff9a1f', '#9c5cff'], ['#2e60d8', '#ffd21a'], ['#e8403c', '#ffffff'], ['#3fd84a', '#ff4fa8'], ['#ffb02e', '#ec6f45'], ['#6fdcff', '#2e60d8']];
    for (let i = 0; i < this._few(64); i++) {
      const z = -26 - Math.pow(rand(), 0.8) * 380, far = -z / 400, near = z > -60;
      const [a, b] = pick(rand, pairs);
      const y = near ? 9 + rand() * 25 : -24 + Math.min(70, Math.max(0, -z - 190) * 0.4) + 20 + rand() * (60 + far * 90);
      this._balloon(makeBalloon(a, b, (rand() * 3) | 0), rand(), y, z, 2.6 + far * 7 + rand() * 1.5, rand, near);
    }
  }


  // ================= Tema 3: Buz Dağı =================
  _buildIce(B, rand, plats) {
    const { x0, x1, trackY } = this;
    const geos = [];
    const groundH = (x, z) => {
      const h = -24 + Math.sin(x * 0.019 + 0.7) * Math.cos(z * 0.03) * 2.6 + Math.sin(x * 0.051 + z * 0.047) * 1.2;
      // vadi duvarı alçak ve uzakta: arkadaki karlı zirveler ve gökyüzü görünsün
      const back = Math.max(0, -z - 250);
      return h + Math.min(38, back * 0.28) * (0.6 + 0.4 * Math.sin(x * 0.011 + 2));
    };
    const lake = (x, z) => z > -165 && Math.sin(x * 0.017 + 1) * Math.sin(z * 0.05 + x * 0.004) > 0.62;
    // --- karlı vadi + donmuş göller
    const GW = x1 - x0 + 700, GD = 600;
    const gg = new THREE.PlaneGeometry(GW, GD, Math.round(GW / 7), 86).rotateX(-Math.PI / 2);
    gg.translate((x0 + x1) / 2, 0, -GD / 2 + 50);
    {
      const pos = gg.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i);
        let h = groundH(x, z);
        const rocky = Math.sin(x * 0.07 + z * 0.02) * Math.sin(z * 0.09) > 0.35;
        if (lake(x, z)) { h = Math.min(h, -24.6); c.set(C.iceTone[(Math.floor(x / 9) + Math.floor(z / 9)) & 1 ? 0 : 1]); }
        else if ((h > -21 && hash3(x, z, 4) < 0.5) || (rocky && hash3(x, z, 7) < 0.6)) c.set(C.rockBlue[(hash3(z, x, 5) * 3) | 0]);
        else if (Math.sin(x * 0.03 - z * 0.05) > 0.4) c.set('#cfe0f2');                    // gölgeli kar
        else c.set(C.snowTone[(hash3(x, z, 6) * C.snowTone.length) | 0]);
        pos.setY(i, h);
        col.set([c.r, c.g, c.b], i * 3);
      }
      gg.setAttribute('color', new THREE.BufferAttribute(col, 3));
      gg.deleteAttribute('uv'); gg.computeVertexNormals();
    }
    const ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    ground.receiveShadow = true;
    this.group.add(ground);
    snowPeaks(this.group, x0, x1);

    // --- orman, kulübeler, kardan adamlar, iglolar, penguenler, buz kristalleri
    for (let x = x0; x < x1; x += (5 + rand() * 8) / this._D) {
      const z = -30 - Math.pow(rand(), 0.7) * 200;
      if (lake(x, z)) continue;
      const gy = groundH(x, z), v = rand();
      if (v < 0.5) snowPine(B, rand, x, gy, z, 1.2 + rand() * (z < -120 ? 2.4 : 1.2));
      else if (v < 0.58) cabin(B, rand, x, gy, z, 1 + rand() * 0.4);
      else if (v < 0.64) snowman(B, x, gy, z, 1.1 + rand() * 0.4);
      else if (v < 0.7) igloo(geos, x, gy - 0.2, z, 2.4 + rand() * 1.2);
      else if (v < 0.78) { for (let k = 0; k < 3 + (rand() * 4 | 0); k++) penguin(B, x + (rand() - 0.5) * 6, gy, z + (rand() - 0.5) * 4, 1 + rand() * 0.3, (rand() - 0.5) * 1.6); }
      else if (v < 0.9) { for (let k = 0; k < 3; k++) crystal(geos, x + (rand() - 0.5) * 4, gy, z + (rand() - 0.5) * 3, 4 + rand() * 9, 0.8 + rand() * 1.2, pick(rand, C.iceTone)); }
    }
    // --- pistin arkasında dev buz kristali kümeleri (pist hizasının belirgin altında ya da çok üstünde)
    for (let x = x0 + 20; x < x1; x += (34 + rand() * 30) / this._D) {
      const z = -26 - rand() * 20, gy = groundH(x, z), ty = trackY(x);
      const top = rand() < 0.3 ? ty + 12 + rand() * 8 : ty - 7 - rand() * 6;
      for (let k = 0; k < 4; k++) crystal(geos, x + (rand() - 0.5) * 7, gy, z + (rand() - 0.5) * 5, Math.max(5, (top - gy) * (0.55 + rand() * 0.45)), 1.4 + rand() * 1.4, pick(rand, C.iceTone));
    }
    // --- telesiyej: direkler (sabit) + koltuklar (kamera çevresinde hareket eder)
    const liftZ = -70, liftH = 20;
    this.liftY = (x) => groundH(x, liftZ) + liftH;
    for (let x = x0; x < x1; x += 55) {
      const gy = groundH(x, liftZ);
      B.add(x, gy + liftH / 2, liftZ, 0.9, liftH, 0.9, '#8f9bb3');
      B.add(x, gy + liftH + 0.4, liftZ, 0.5, 0.5, 4.2, '#5f6b82');
      B.add(x, gy + liftH + 0.9, liftZ, 1.2, 0.3, 1.2, '#ff4a5a');
    }
    {
      const cable = new THREE.Mesh(unitBox, new THREE.MeshLambertMaterial({ color: '#3d4452' }));
      cable.scale.set(1, 0.07, 0.07); this.cable = cable; this.group.add(cable);
      const seatM = new THREE.MeshLambertMaterial({ color: '#ff4a5a' }), barM = new THREE.MeshLambertMaterial({ color: '#5f6b82' });
      for (let i = 0; i < 14; i++) {
        const g = new THREE.Group();
        const bar = new THREE.Mesh(unitBox, barM); bar.scale.set(0.08, 2.2, 0.08); bar.position.y = -1.1; g.add(bar);
        const seat = new THREE.Mesh(unitBox, seatM); seat.scale.set(1.1, 0.14, 1.6); seat.position.y = -2.2; g.add(seat);
        const back = new THREE.Mesh(unitBox, seatM); back.scale.set(0.14, 0.8, 1.6); back.position.set(-0.5, -1.8, 0); g.add(back);
        g.userData = { off: i / 14, sp: 2.2 };
        this.group.add(g); this.chairs.push(g);
      }
    }
    // --- pist altı buz sütunları
    for (const p of plats) {
      const w = p.x1 - p.x0, n = Math.max(1, Math.round(w / 12));
      for (let i = 0; i < n; i++) {
        const x = p.x0 + w * (i + 0.5) / n, gy = groundH(x, 0) - 1, H = p.bottom - gy;
        if (H > 1) iceColumn(geos, x, gy, -0.2, H);
      }
    }
    mergeChunks(this.group, geos, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    // --- ince yüksek bulutlar
    for (let i = 0; i < this._few(18); i++) this._cloud(rand, rand(), 60 + rand() * 60, -220 - rand() * 150, 12 + rand() * 10, 0.5);
    for (let i = 0; i < this._few(14); i++) this._cloud(rand, rand(), -18 - rand() * 6, -10 - rand() * 30, 5 + rand() * 4, 0.7);
  }

  // Kar yağışı: kameranın çevresindeki kutuda düşen, dönen noktalar
  _makeSnow() {
    const N = this.snowCount, pos = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) { pos.set([(Math.random() - 0.5) * 90, (Math.random() - 0.5) * 50, -40 + Math.random() * 48], i * 3); seed[i] = Math.random() * 6.28; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.PointsMaterial({ color: '#ffffff', size: 0.28, map: this.T.glow, transparent: true, depthWrite: false, opacity: 0.9 });
    this.snow = new THREE.Points(g, mat); this.snow.frustumCulled = false; this.snowSeed = seed;
    this.group.add(this.snow);
  }

  _cloud(rand, x, y, z, size, flat = 1) {
    const parts = [{ dx: 0, dy: 0, dz: 0, sx: size * (1.7 + rand() * 0.7), sy: size * 0.5 * flat, sz: size * 0.9 }];
    const n = 2 + (rand() * 3 | 0);
    for (let i = 0; i < n; i++) {
      const s = size * (0.45 + rand() * 0.45);
      parts.push({ dx: (rand() - 0.5) * parts[0].sx * 0.65, dy: (size * 0.28 + s * 0.2) * flat, dz: (rand() - 0.5) * size * 0.3, sx: s * 1.15, sy: s * 0.8 * flat, sz: s * 0.9 });
    }
    this.cloudDefs.push({ x, y, z, sp: 0.4 + rand() * 0.8, parts });
  }

  // x: 0..1 pencere içindeki başlangıç oranı; rel: y kameraya göre mi
  _balloon(bl, x, y, z, scale, rand, rel = false) {
    bl.scale.setScalar(scale);
    bl.userData = { bx: x, by: y, z, ph: rand() * 6, sp: 0.25 + rand() * 0.5, rel };
    this.group.add(bl); this.balloons.push(bl);
  }

  _makeFalls() {
    if (!this.falls.length) return;
    const geos = this.falls.map(f => {
      const g = new THREE.PlaneGeometry(f.w, f.len, 1, 10);
      const pos = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(pos.count * 4);
      for (let i = 0; i < pos.count; i++) {
        const k = (f.len / 2 - pos.getY(i)) / f.len;         // 0 üst → 1 alt
        uv.setXY(i, uv.getX(i), uv.getY(i) * f.len / 12);
        col.set([1, 1, 1, Math.min(1, (1 - k) * 1.6)], i * 4);
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 4));
      g.translate(f.x, f.y - f.len / 2, f.z);
      return g;
    });
    this.waterTex = this.T.water.clone(); this.waterTex.needsUpdate = true;
    this.waterTex.wrapS = this.waterTex.wrapT = THREE.RepeatWrapping;
    const water = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshBasicMaterial({ map: this.waterTex, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    water.frustumCulled = false;
    this.group.add(water);
  }

  _makeSpinners(rand) {
    const neonMat = new THREE.MeshLambertMaterial({ color: C.neon, emissive: C.neon, emissiveIntensity: 0.8 });
    this.spinners = this.spinDefs.map(s => {
      const m = new THREE.Mesh(unitBox, neonMat);
      m.scale.set(s.len, s.th, s.th); m.position.set(s.x, s.y, s.z);
      m.userData.sp = (0.6 + rand()) * (rand() < 0.5 ? -1 : 1);
      this.group.add(m);
      return m;
    });
  }

  _makeClouds(th) {
    const defs = this.cloudDefs;
    this._m = new THREE.Matrix4(); this._p = new THREE.Vector3(); this._s = new THREE.Vector3(); this._q = new THREE.Quaternion();
    if (!defs.length) return;
    const partCount = defs.reduce((n, c) => n + c.parts.length, 0);
    const cloudMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: th.cloudGlow, emissiveIntensity: 0.45 });
    this.cloudMesh = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 3, 0.3), cloudMat, partCount);
    this.cloudMesh.frustumCulled = false;
    let i = 0; const c = new THREE.Color();
    for (const cl of defs) for (let k = 0; k < cl.parts.length; k++) this.cloudMesh.setColorAt(i++, c.set(k ? '#ffffff' : '#eef6ff'));
    this.group.add(this.cloudMesh);
  }

  _makeFlocks(rand, color, count) {
    for (let f = 0; f < count; f++) {
      const g = new THREE.Group(), birds = [];
      for (let i = 0; i < 5; i++) {
        const b = makeBird(color);
        b.position.set(-i * 1.4 + (rand() - 0.5), Math.abs(i - 2) * 0.7 + (rand() - 0.5) * 0.4, (rand() - 0.5) * 2);
        b.userData.ph = rand() * 6;
        g.add(b); birds.push(b);
      }
      g.userData = { birds, x: (rand() - 0.5) * 120, y: 8 + rand() * 12, z: -12 - rand() * 25, sp: 4 + rand() * 3 };
      this.group.add(g); this.flocks.push(g);
    }
  }

  update(cam, t, dt) {
    const cp = cam.position;
    this.dome.position.copy(cp);
    this.skyMat.uniforms.t.value = t;
    if (this.ocean) { this.ocean.position.set(cp.x, -120, cp.z - 600); this.oceanMat.uniforms.t.value = t; }
    if (this.waterTex) this.waterTex.offset.y = t * 0.9;
    for (const s of this.spinners) s.rotation.y = t * s.userData.sp;
    for (const b of this.bulbs) b.m.material = ((Math.floor(t * 6) + b.i) % 3) ? b.on : b.off;
    if (this.flag) this.flag.userData.wave(t);

    // bulutlar ve balonlar yavaşça sağa süzülür, parkur boyunca sarar
    // Bulut ve balonlar sabit sayıda: kameranın görüş genişliğinde (derinliğe göre) döner, yavaşça sağa süzülür.
    // Bölüm ne kadar uzun olursa olsun nesne sayısı sabit kalır.
    const win = (frac, z, drift) => { const half = (cp.z - z) * 0.78 + 30, W = half * 2; return cp.x - half + (((frac * W + drift) % W) + W) % W; };
    this.camY ??= cp.y;
    this.camY += (cp.y - this.camY) * Math.min(1, dt * 0.8);
    const cy = this.camY;
    if (this.cloudMesh) {
      const m = this._m, p = this._p, s = this._s, q = this._q;
      let i = 0;
      for (const c of this.cloudDefs) {
        const cx = win(c.x, c.z, t * c.sp), yy = c.y + (c.z > -100 ? cy * 0.9 : cy * 0.3);
        for (const pt of c.parts) this.cloudMesh.setMatrixAt(i++, m.compose(p.set(cx + pt.dx, yy + pt.dy, c.z + pt.dz), q, s.set(pt.sx, pt.sy, pt.sz)));
      }
      this.cloudMesh.instanceMatrix.needsUpdate = true;
    }
    for (const b of this.balloons) {
      const u = b.userData;
      b.position.set(win(u.bx, u.z, t * u.sp), u.by + (u.rel ? cy * 0.85 : 0) + Math.sin(t * 0.5 + u.ph) * 1.5, u.z);
      b.rotation.y = Math.sin(t * 0.3 + u.ph) * 0.3;
    }
    if (this.chairs.length) {
      const L = 260, a = cp.x - 130;
      for (const c of this.chairs) {
        const x = a + (((c.userData.off * L + t * c.userData.sp - (cp.x % L)) % L) + L) % L;
        c.position.set(x, this.liftY(x) - 0.2 + Math.sin(x * 0.057) * 0.6, -70);
      }
      this.cable.position.set(cp.x, this.liftY(cp.x) + 0.1, -70); this.cable.scale.x = 400;
    }
    if (this.snow) {
      const p = this.snow.geometry.attributes.position, sd = this.snowSeed;
      if (!this.snowInit) { this.snowInit = true; for (let i = 0; i < p.count; i++) p.setXY(i, p.getX(i) + cp.x, p.getY(i) + cp.y); }
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i) + Math.sin(t * 1.3 + sd[i]) * dt * 0.8, y = p.getY(i) - dt * (1.6 + sd[i] * 0.15);
        if (y < cp.y - 28) y += 55;
        if (x < cp.x - 45) x += 90; else if (x > cp.x + 45) x -= 90;
        if (y > cp.y + 28) y -= 55;
        p.setXY(i, x, y);
      }
      p.needsUpdate = true;
    }
    for (const f of this.flocks) {
      const u = f.userData;
      u.x += u.sp * dt;
      if (u.x > cp.x + 70) { u.x = cp.x - 70; u.y = 6 + Math.random() * 14; }
      if (u.x < cp.x - 90) u.x = cp.x - 70;
      f.position.set(u.x, cp.y + u.y + Math.sin(t * 0.8 + u.z) * 1.2, u.z);
      for (const b of u.birds) b.userData.flap(t * 9 + b.userData.ph);
    }
  }

  // dil değişince tuvale çizilen yazıları (pano vb.) yeni dille yeniden çiz
  redrawTexts() { for (const f of this.texts) f(); }

  dispose() {
    this.scene.remove(this.group);
    disposeObject(this.group);
    this.waterTex?.dispose();
    this.texts.length = 0;
  }
}

// Dalgalanan Türk bayrağı
function makeTurkishFlag() {
  const cv = document.createElement('canvas'); cv.width = 300; cv.height = 200;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#e30a17'; ctx.fillRect(0, 0, 300, 200);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(106, 100, 50, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e30a17'; ctx.beginPath(); ctx.arc(119, 100, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 10 : 25, a = -Math.PI / 2 + i * Math.PI / 5 + Math.PI / 2;
    const px = 180 + Math.cos(a) * r, py = 100 + Math.sin(a) * r;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.fill();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(7.5, 5, 12, 1); geo.translate(3.75, 0, 0);
  const base = geo.attributes.position.array.slice();
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  m.userData.wave = (t) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = base[i * 3]; p.setZ(i, Math.sin(x * 0.9 - t * 4) * x * 0.12); }
    p.needsUpdate = true;
  };
  return m;
}

function makeBird(color = '#ffffff') {
  const g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color, emissive: '#9fb3c8', emissiveIntensity: 0.3 });
  const body = new THREE.Mesh(unitBox, mat); body.scale.set(0.34, 0.12, 0.12); g.add(body);
  const wings = [-1, 1].map(sd => {
    const pivot = new THREE.Group(); g.add(pivot);
    const w = new THREE.Mesh(unitBox, mat); w.scale.set(0.2, 0.03, 0.55); w.position.z = sd * 0.3; pivot.add(w);
    return { pivot, sd };
  });
  g.userData.flap = (a) => { for (const w of wings) w.pivot.rotation.x = w.sd * Math.sin(a) * 0.7; };
  return g;
}

// ================= Parçacıklar (konfeti, toz, kıvılcım) =================
export class FX {
  constructor(scene, max = 1200) {
    this.max = max; this.n = 0;
    this.p = new Float32Array(max * 3); this.c = new Float32Array(max * 4); this.s = new Float32Array(max);
    this.v = new Float32Array(max * 3); this.life = new Float32Array(max); this.age = new Float32Array(max);
    this.grav = new Float32Array(max); this.kind = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.c, 4).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.s, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('kind', new THREE.BufferAttribute(this.kind, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo = g;
    const T = makeTextures();
    this.mat = new THREE.ShaderMaterial({
      uniforms: { glow: { value: T.glow }, scale: { value: 700 } },
      vertexShader: 'attribute float size; attribute vec4 color; attribute float kind; uniform float scale; varying vec4 vC; varying float vK; void main(){ vC = color; vK = kind; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix*mv; }',
      // kind: 0 ışık, 1 konfeti, 2 yıldız, 3 kalp, 4 kar tanesi
      fragmentShader: `uniform sampler2D glow; varying vec4 vC; varying float vK;
        void main(){
          vec2 p = gl_PointCoord - 0.5; p.y = -p.y;
          float a;
          if (vK < 0.5) a = texture2D(glow, gl_PointCoord).a;
          else if (vK < 1.5) a = step(abs(p.x), 0.36) * step(abs(p.y), 0.22);
          else if (vK < 2.5) { float th = atan(p.y, p.x) - 1.5708; float k = 0.2 + 0.26 * pow(abs(cos(th * 2.5)), 4.0); a = step(length(p), k); }
          else if (vK < 3.5) { vec2 q = p * 2.6; q.y += 0.15; float d = dot(q, q) - 1.0; a = step(d * d * d - q.x * q.x * q.y * q.y * q.y, 0.0); }
          else { vec2 q = abs(p); float l = min(min(q.x, q.y), abs(q.x - q.y) * 0.7071); a = step(l, 0.045) * step(length(p), 0.46); }
          if (a < 0.01) discard;
          gl_FragColor = vec4(vC.rgb, vC.a * a);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false,
    });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 5;
    scene.add(this.points);
    this._c = new THREE.Color();
  }
  emit(x, y, z, vx, vy, vz, { life = 0.8, size = 0.4, color = '#ffffff', alpha = 1, grav = 0, kind = 0 } = {}) {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3);
    const c = this._c.set(color);
    this.c.set([c.r, c.g, c.b, alpha], i * 4);
    this.s[i] = size; this.life[i] = life; this.age[i] = 0; this.grav[i] = grav; this.kind[i] = kind;
  }
  burst(x, y, n, speed, opts) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
      this.emit(x, y, (Math.random() - 0.5) * 1.5, Math.cos(a) * s, Math.sin(a) * s, (Math.random() - 0.5) * s * 0.5, opts);
    }
  }
  confetti(x, y, n = 120) {
    const cols = ['#ff3b5c', '#ffd21a', '#4cc9ff', '#6cf542', '#b45cff', '#ff8a1f', '#ffffff'];
    for (let k = 0; k < n; k++) {
      const a = Math.PI / 2 + (Math.random() - 0.5) * 1.8, s = 8 + Math.random() * 10;
      this.emit(x + (Math.random() - 0.5) * 2, y, (Math.random() - 0.5) * 3, Math.cos(a) * s, Math.sin(a) * s, (Math.random() - 0.5) * 4,
        { life: 2.2 + Math.random(), size: 0.35 + Math.random() * 0.2, color: cols[k % cols.length], grav: 14, kind: 1 });
    }
  }
  update(dt) {
    let i = 0;
    while (i < this.n) {
      this.age[i] += dt;
      if (this.age[i] >= this.life[i]) {
        const j = --this.n;
        if (i !== j) {
          this.p.copyWithin(i * 3, j * 3, j * 3 + 3); this.v.copyWithin(i * 3, j * 3, j * 3 + 3); this.c.copyWithin(i * 4, j * 4, j * 4 + 4);
          this.s[i] = this.s[j]; this.life[i] = this.life[j]; this.age[i] = this.age[j]; this.grav[i] = this.grav[j]; this.kind[i] = this.kind[j];
        }
        continue;
      }
      this.v[i * 3 + 1] -= this.grav[i] * dt;
      const drag = this.kind[i] > 0.5 ? 1 - 1.6 * dt : 1 - 2.2 * dt;
      this.v[i * 3] *= drag; this.v[i * 3 + 2] *= drag;
      this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      const k = this.age[i] / this.life[i];
      this.c[i * 4 + 3] = k > 0.7 ? (1 - k) / 0.3 : 1;
      i++;
    }
    this.geo.setDrawRange(0, this.n);
    for (const a of ['position', 'color', 'size', 'kind']) this.geo.attributes[a].needsUpdate = true;
  }
  clear() { this.n = 0; }
}
