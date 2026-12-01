// 3B modeller: Obby karakteri (Roblox noob renkleri), bisiklet, dev kalem ve bölüm objeleri.
// Tüm modeller xy düzleminde yandan görünüş için kurulur; +x = ileri, +z = kameraya doğru.
import * as THREE from 'three';
import { C } from './palette.js';
import { makeTextures } from './textures.js';

const mats = new Map();
export function lam(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  let m = mats.get(key);
  if (!m) { m = new THREE.MeshLambertMaterial({ color, ...extra }); m.userData.shared = true; mats.set(key, m); }
  return m;
}
export const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);

export function shadowed(o, cast = true, receive = false) {
  o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = receive; } });
  return o;
}

// Birim uzunlukta çubuk (y ekseni boyunca) → a..b arasına yerleştirilir
const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 10);
unitCyl.userData.shared = true;
const unitBox = new THREE.BoxGeometry(1, 1, 1);
unitBox.userData.shared = true;
export function place(m, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const L = Math.hypot(dx, dy, dz) || 1e-4;
  m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  m.quaternion.setFromUnitVectors(_up, _d.set(dx / L, dy / L, dz / L));
  m.scale.y = L;
  return L;
}
const _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
export function rod(a, b, r, mat) {
  const m = new THREE.Mesh(unitCyl, mat);
  m.scale.set(r, 1, r); place(m, a, b);
  return m;
}
function limb(w, d, mat) {
  const m = new THREE.Mesh(unitBox, mat);
  m.scale.set(w, 1, d);
  return m;
}

// ================= Dev kalem =================
// Silgi y=0'da, uç y=len'de. Altıgen gövde + ahşap koni + grafit uç + metal bilezik + pembe silgi.
export function makePencil(len = 1.3, r = 0.075) {
  const g = new THREE.Group();
  const eras = len * 0.1, fer = len * 0.08, cone = len * 0.2, body = len - eras - fer - cone;
  const add = (geo, color, y) => { const m = new THREE.Mesh(geo, lam(color)); m.position.y = y; g.add(m); return m; };
  add(new THREE.CylinderGeometry(r * 0.96, r * 0.96, eras, 12), C.pencilEraser, eras / 2);
  add(new THREE.CylinderGeometry(r * 1.04, r * 1.04, fer, 12), C.pencilFerrule, eras + fer / 2);
  const b = add(new THREE.CylinderGeometry(r, r, body, 6), C.pencilBody, eras + fer + body / 2);
  // gövdede açık sarı şerit (altıgen yüzlerden birini vurgular)
  const st = new THREE.Mesh(new THREE.BoxGeometry(r * 0.5, body * 0.98, 0.01), lam(C.pencilStripe));
  st.position.set(0, 0, r * 0.87); b.add(st);
  add(new THREE.CylinderGeometry(r * 0.28, r, cone, 6), C.pencilWood, eras + fer + body + cone / 2);
  add(new THREE.CylinderGeometry(0.001, r * 0.28, cone * 0.32, 6), C.pencilLead, len - cone * 0.16 + 0.002);
  g.userData.len = len;
  return g;
}

// ================= Bisiklet ölçüleri (şasi yereli) =================
export const BB = V(-0.02, -0.33);   // pedal merkezi (tüm bisikletlerde ortak → sürücü bacakları her modele oturur)
export const CRANK = 0.17;
export const GROUND = -0.76;         // tekerleklerin alt noktası (şasi yereli); tekerlek merkezi y = GROUND + R

// 2 kemikli IK (2B): kalça→ayak, diz yönü 'sign' ile
export function ik2(a, t, l1, l2, sign, out) {
  let dx = t.x - a.x, dy = t.y - a.y;
  let d = Math.hypot(dx, dy);
  const maxD = (l1 + l2) * 0.999;
  if (d > maxD) { dx *= maxD / d; dy *= maxD / d; d = maxD; }
  const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const ang = Math.atan2(dy, dx) + sign * Math.acos(Math.max(-1, Math.min(1, cosA)));
  out.set(a.x + Math.cos(ang) * l1, a.y + Math.sin(ang) * l1, a.z);
  return out;
}

// ================= Obby karakteri (sürücü) =================
// pose: { hip:[x,y], sh:[x,y], grip:[x,y] } — bisiklete göre oturuş (şehir, BMX, yarış, chopper…)
// outfit: cosmetics.js'teki kostüm (renkler + aksesuar)
export function makeRider(pose = { hip: [-0.25, 0.5], sh: [0.02, 1.06], grip: [0.36, 0.56] }, outfit = null) {
  const T = makeTextures();
  const g = new THREE.Group();
  const o = outfit || { skin: C.noobSkin, shirt: C.noobShirt, collar: '#0a5590', pants: C.noobPants, shoe: '#23232b', hair: '#6b4428' };
  const skin = lam(o.skin), shirt = lam(o.shirt), pants = lam(o.pants), shoe = lam(o.shoe);

  const torso = new THREE.Group(); g.add(torso);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.62, 0.5), shirt);
  chest.position.y = 0.31; torso.add(chest);
  // tişört yakası ve kol ağzı detayları (koyu mavi)
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.05, 0.3), lam(o.collar));
  collar.position.y = 0.6; torso.add(collar);

  // Baş: Roblox klasik silindir kafa + kameraya dönük yüz
  const head = new THREE.Group(); torso.add(head);
  head.position.y = 0.84;
  const HR = 0.2;
  const skull = new THREE.Mesh(new THREE.CylinderGeometry(HR, HR, 0.36, 24), skin);
  head.add(skull);
  const top = new THREE.Mesh(new THREE.SphereGeometry(HR, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), skin);
  top.scale.y = 0.35; top.position.y = 0.18; head.add(top);
  const bot = top.clone(); bot.rotation.x = Math.PI; bot.position.y = -0.18; head.add(bot);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.12, 10), skin);
  neck.position.y = -0.26; head.add(neck);
  // yüz: silindirin kameraya bakan yay parçasına sarılmış saydam doku (düz plaka havada kalmaz)
  const faceTh = 0.62;
  const face = new THREE.Mesh(new THREE.CylinderGeometry(HR + 0.004, HR + 0.004, 0.34, 20, 1, true, faceTh - 0.85, 1.7),
    new THREE.MeshLambertMaterial({ map: T.face, transparent: true, depthWrite: false }));
  face.renderOrder = 2; head.add(face);
  // saç (kahverengi küt kesim — referans karakteri anımsatır)
  const hair = new THREE.Mesh(new THREE.CylinderGeometry(HR + 0.02, HR + 0.02, 0.1, 24, 1, false, Math.PI * 0.25, Math.PI * 1.9), lam(o.hair));
  hair.position.y = 0.16; head.add(hair);
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(HR + 0.02, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2), lam(o.hair));
  hairTop.scale.y = 0.45; hairTop.position.y = 0.2; head.add(hairTop);
  addOutfitAccessories(o, head, torso, HR);

  const parts = {};
  const mk = (key, w, d, mat) => { const m = limb(w, d, mat); g.add(m); parts[key] = m; return m; };
  // bacaklar: yeşil pantolon, siyah ayakkabı
  for (const s of ['n', 'f']) {
    mk('thigh' + s, 0.2, 0.2, pants); mk('shin' + s, 0.19, 0.19, pants);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.2), shoe); g.add(sh); parts['shoe' + s] = sh;
    // kollar: sarı ten, üst kolda mavi tişört kolu
    mk('uarm' + s, 0.17, 0.17, shirt); mk('farm' + s, 0.16, 0.16, skin);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), skin); g.add(hand); parts['hand' + s] = hand;
  }
  const pencil = makePencil(1.35, 0.08);
  g.add(pencil);

  const hip = V(pose.hip[0], pose.hip[1]), sh = V(0, 0), knee = V(), elbow = V(), foot = V(), hand = V(), tmp = V();
  const aimDir = new THREE.Vector2(1, 0.6).normalize();
  let aimK = 0;

  // pedal: krank açısı; lean: gövde öne/arkaya; aim: {x,y} yerel yön veya null; t: zaman
  g.userData.update = (crank, lean, aim, t, dt) => {
    const lk = Math.max(-1, Math.min(1, lean));
    sh.set(pose.sh[0] + lk * 0.1, pose.sh[1] - Math.abs(lk) * 0.04 + Math.sin(t * 9) * 0.008 * (crank ? 1 : 0));
    const tAngle = Math.atan2(sh.y - hip.y, sh.x - hip.x);
    torso.position.set(hip.x, hip.y, 0);
    torso.rotation.z = tAngle - Math.PI / 2;
    head.rotation.z = -torso.rotation.z * 0.6;
    // bacaklar → pedallar (karşılıklı faz)
    for (const [s, ph, z] of [['n', 0, 0.12], ['f', Math.PI, -0.12]]) {
      const a = crank + ph;
      foot.set(BB.x + Math.cos(a) * CRANK, BB.y + Math.sin(a) * CRANK + 0.06, z);
      const hz = V(hip.x, hip.y, z);
      ik2(hz, foot, 0.52, 0.52, 1, knee); knee.z = z;
      place(parts['thigh' + s], hz, knee); place(parts['shin' + s], knee, tmp.set(foot.x, foot.y, z));
      parts['shoe' + s].position.set(foot.x + 0.05, foot.y - 0.03, z);
    }
    // kollar: uzak kol gidonda; yakın kol kalemi tutar, çizerken hedefe uzanır
    const shW = V(hip.x + (sh.x - hip.x) * 0.93, hip.y + (sh.y - hip.y) * 0.93);
    aimK += ((aim ? 1 : 0) - aimK) * Math.min(1, dt * 10);
    if (aim) aimDir.set(aim.x, aim.y).normalize();
    for (const [s, z] of [['n', 0.3], ['f', -0.3]]) {
      const sz = V(shW.x, shW.y, z);
      const grip = V(pose.grip[0], pose.grip[1], z * 0.7);
      if (s === 'n' && aimK > 0.01) {
        const reach = V(shW.x + aimDir.x * 0.6, shW.y + aimDir.y * 0.6, z);
        hand.lerpVectors(grip, reach, aimK);
      } else hand.copy(grip);
      ik2(sz, hand, 0.34, 0.34, -1, elbow); elbow.z = z;
      place(parts['uarm' + s], sz, elbow); place(parts['farm' + s], elbow, hand);
      parts['hand' + s].position.copy(hand);
      if (s === 'n') {
        // kalem: rahatken öne-yukarı mızrak gibi tutulur (yüzü kapatmaz), çizerken hedefe bakar
        const rest = Math.PI / 2 - 0.62 + Math.sin(t * 2) * 0.03;
        const aimA = Math.atan2(aimDir.y, aimDir.x);
        let d = aimA - rest; d = Math.atan2(Math.sin(d), Math.cos(d));
        const ang = rest + d * aimK;
        pencil.rotation.set(0, 0, ang - Math.PI / 2);
        const grab = 0.3; // kalem silgi tarafına yakın yerinden tutulur
        pencil.position.set(hand.x - Math.cos(ang) * grab, hand.y - Math.sin(ang) * grab, z + 0.06);
      }
    }
  };
  g.userData.parts = { torso, head, pencil };
  return shadowed(g);
}

// ================= Bölüm objeleri =================
// Roblox SpawnLocation tarzı kontrol noktası: zemin plakası + logo + ışık sütunu + yükselen halka.
// Etkinleşince yeşile döner. Malzemeler her kontrol noktası için ayrı (renkleri tek tek değişir).
export function makeCheckpoint(active = false) {
  const T = makeTextures();
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 2.1), lam('#e9eef5'));
  base.position.y = 0.04; base.receiveShadow = true; g.add(base);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.05, 2.2), lam('#9aa7ba'));
  rim.position.y = 0.02; g.add(rim);
  const logoMat = new THREE.MeshBasicMaterial({ map: T.spawn, transparent: true, color: '#9aa6b5', depthWrite: false });
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), logoMat);
  logo.rotation.x = -Math.PI / 2; logo.position.y = 0.085; g.add(logo);
  // ön yüzde renkli şerit: yandan bakınca da durumu görünsün
  const stripeMat = new THREE.MeshBasicMaterial({ color: '#cfd8e3' });
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.02), stripeMat);
  stripe.position.set(0, 0.045, 1.06); g.add(stripe);
  const beamMat = new THREE.MeshBasicMaterial({ map: T.beam, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: '#ffffff', opacity: 0.55 });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 5, 28, 1, true), beamMat);
  beam.position.y = 2.55; g.add(beam);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.05, 6, 36), ringMat);
  ring.rotation.x = Math.PI / 2; g.add(ring);
  g.userData.setActive = (on) => {
    beamMat.color.set(on ? '#6dff8a' : '#ffffff'); beamMat.opacity = on ? 0.6 : 0.4;
    ringMat.color.set(on ? C.checkpoint : '#ffffff');
    logoMat.color.set(on ? '#2fd552' : '#9aa6b5');
    stripeMat.color.set(on ? C.checkpoint : '#cfd8e3');
  };
  g.userData.animate = (t) => {
    const k = (t * 0.55) % 1;
    ring.position.y = 0.2 + k * 4.2; ring.scale.setScalar(1 - k * 0.25); ringMat.opacity = 1 - k;
  };
  g.userData.setActive(active);
  return g;
}

export function makeStar() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.2 : 0.46, a = Math.PI / 2 + i * Math.PI / 5;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 });
  geo.center();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#ffd21a', emissive: '#ff9d00', emissiveIntensity: 0.35 }));
  return shadowed(m);
}

export function makeSpring() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 1.6), lam('#2f3a4a')); base.position.y = 0.125; g.add(base);
  const coil = new THREE.Group(); g.add(coil);
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 20), lam('#e9edf2'));
    t.rotation.x = Math.PI / 2; t.position.y = 0.34 + i * 0.13; coil.add(t);
  }
  const pad = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 1.7), lam(C.part.lime)); pad.position.y = 0.72; g.add(pad);
  const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.02, 20), lam('#fff36a')); dot.position.y = 0.82; g.add(dot);
  g.userData.bounce = (k) => { pad.position.y = 0.72 + k * 0.35; dot.position.y = 0.82 + k * 0.35; coil.scale.y = 1 + k * 1.6; };
  return shadowed(g);
}

export function makeTrophy() {
  const pts = [[0, 0], [0.5, 0], [0.5, 0.12], [0.18, 0.2], [0.12, 0.55], [0.2, 0.65], [0.55, 0.85], [0.62, 1.35], [0.56, 1.38], [0.48, 0.92], [0, 0.78]].map(([x, y]) => new THREE.Vector2(x, y));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), new THREE.MeshLambertMaterial({ color: '#ffc21a', emissive: '#ff8a00', emissiveIntensity: 0.3, side: THREE.DoubleSide }));
  const g = new THREE.Group(); g.add(m);
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 16, Math.PI), m.material);
    h.position.set(s * 0.62, 1.08, 0); h.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(h);
  }
  return shadowed(g);
}

// Başlangıçta sırayla yanıp sönen neon ok başları (>>>)
export function makeChevrons(color = C.chevron) {
  const s = new THREE.Shape();
  s.moveTo(-0.45, 0.62); s.lineTo(-0.05, 0.62); s.lineTo(0.5, 0); s.lineTo(-0.05, -0.62); s.lineTo(-0.45, -0.62); s.lineTo(0.1, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  const g = new THREE.Group(), mats = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.3 });
    const c = new THREE.Mesh(geo, m); c.position.x = i * 0.75; c.castShadow = true;
    g.add(c); mats.push(m);
  }
  g.userData.animate = (t) => mats.forEach((m, i) => {
    const k = ((t * 1.6 - i * 0.28) % 1 + 1) % 1;
    m.emissiveIntensity = 0.25 + Math.max(0, 1 - k * 3) * 0.9;
  });
  return g;
}

// Sıcak hava balonu. pattern: 0 = dilimli, 1 = yatay kuşaklı, 2 = damalı. Balon gövdesi merkezi y=0, sepet altta.
export function makeBalloon(c1, c2, pattern = 0, { basket = true } = {}) {
  let geo = new THREE.SphereGeometry(1, 16, 12);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), k = y < 0 ? 1 + y * 0.5 : 1;
    p.setXYZ(i, p.getX(i) * k, y * 1.15, p.getZ(i) * k);
  }
  geo = geo.toNonIndexed(); geo.computeVertexNormals();
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), a = new THREE.Color(c1), b = new THREE.Color(c2);
  for (let f = 0; f < pos.count; f += 3) {
    const cx = pos.getX(f) + pos.getX(f + 1) + pos.getX(f + 2), cy = (pos.getY(f) + pos.getY(f + 1) + pos.getY(f + 2)) / 3, cz = pos.getZ(f) + pos.getZ(f + 1) + pos.getZ(f + 2);
    const gore = Math.floor((Math.atan2(cz, cx) + Math.PI) / (Math.PI * 2) * 8);
    const band = Math.floor((cy + 1.15) / 2.3 * 5);
    const k = pattern === 0 ? gore % 2 : pattern === 1 ? band % 2 : (gore + band) % 2;
    const c = k ? a : b;
    for (let v = 0; v < 3; v++) col.set([c.r, c.g, c.b], (f + v) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  if (basket) {
    const brown = lam('#9a6a3a');
    const bk = new THREE.Mesh(unitBox, brown); bk.scale.set(0.36, 0.28, 0.36); bk.position.y = -1.62; g.add(bk);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const r = new THREE.Mesh(unitBox, brown); r.scale.set(0.025, 0.5, 0.025);
      r.position.set(dx * 0.2, -1.25, dz * 0.2); r.rotation.set(-dz * 0.25, 0, dx * 0.25); g.add(r);
    }
  }
  return g;
}

// ---------------- Kostüm aksesuarları ----------------
function addOutfitAccessories(o, head, torso, HR) {
  const add = (parent, geo, color, x, y, z, extra = {}) => {
    const m = new THREE.Mesh(geo, extra.mat || lam(color));
    m.position.set(x, y, z); if (extra.rot) m.rotation.set(...extra.rot); if (extra.scale) m.scale.set(...extra.scale);
    parent.add(m); return m;
  };
  switch (o.acc) {
    case 'headband':
      add(head, new THREE.CylinderGeometry(HR + 0.03, HR + 0.03, 0.07, 24, 1, true), o.collar, 0, 0.08, 0, { mat: lam(o.collar, { side: THREE.DoubleSide }) });
      add(head, new THREE.BoxGeometry(0.2, 0.05, 0.05), o.collar, -0.28, 0.02, -0.05, { rot: [0, 0, -0.5] });
      add(head, new THREE.BoxGeometry(0.18, 0.05, 0.05), o.collar, -0.28, -0.04, 0.05, { rot: [0, 0, -0.9] });
      break;
    case 'cowboyHat':
      add(head, new THREE.CylinderGeometry(0.42, 0.42, 0.04, 24), '#8b5a2b', 0, 0.24, 0);
      add(head, new THREE.CylinderGeometry(0.2, 0.23, 0.26, 20), '#8b5a2b', 0, 0.38, 0);
      add(head, new THREE.CylinderGeometry(0.235, 0.235, 0.05, 20), '#ff3b3b', 0, 0.3, 0);
      add(torso, new THREE.BoxGeometry(0.28, 0.5, 0.52), o.vest, 0, 0.32, 0, { scale: [1, 1, 0.99] });
      break;
    case 'bandana':
      add(head, new THREE.SphereGeometry(HR + 0.04, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#ff3b3b', 0, 0.12, 0, { scale: [1, 0.65, 1] });
      add(head, new THREE.BoxGeometry(0.12, 0.12, 0.12), '#ff3b3b', -0.24, 0.1, 0, { rot: [0, 0, 0.6] });
      for (const y of [0.18, 0.36]) add(torso, new THREE.BoxGeometry(0.27, 0.07, 0.51), o.stripes, 0, y, 0);
      break;
    case 'crown': {
      const gold = new THREE.MeshLambertMaterial({ color: '#ffc21a', emissive: '#ff9a00', emissiveIntensity: 0.25 });
      add(head, new THREE.CylinderGeometry(HR, HR + 0.02, 0.1, 16, 1, true), '', 0, 0.3, 0, { mat: gold });
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(head, new THREE.ConeGeometry(0.045, 0.12, 6), '', Math.cos(a) * HR, 0.41, Math.sin(a) * HR, { mat: gold }); }
      break;
    }
    case 'helmet':
      add(head, new THREE.SphereGeometry(0.36, 20, 14), '', 0, 0.02, 0, { mat: new THREE.MeshLambertMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.3, depthWrite: false }) });
      add(head, new THREE.TorusGeometry(0.28, 0.05, 8, 20), '#dfe5ec', 0, -0.26, 0, { rot: [Math.PI / 2, 0, 0] });
      add(torso, new THREE.BoxGeometry(0.2, 0.26, 0.3), '#dfe5ec', -0.2, 0.36, 0);   // sırt çantası (oksijen)
      break;
    case 'emblem':
      add(torso, new THREE.OctahedronGeometry(0.1), o.collar, 0.14, 0.4, 0, { scale: [0.3, 1, 1.3] });
      break;
    case 'antenna':
      add(head, new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), '#3d4452', 0, 0.36, 0);
      add(head, new THREE.SphereGeometry(0.05, 10, 8), '', 0, 0.52, 0, { mat: new THREE.MeshBasicMaterial({ color: '#ff3040' }) });
      for (const z of [-0.22, 0.22]) add(head, new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12), '#27f3ff', 0, 0.02, z, { rot: [Math.PI / 2, 0, 0] });
      break;
  }
  if (o.cape) {
    const cape = add(torso, new THREE.BoxGeometry(0.03, 0.72, 0.46), o.cape, -0.18, 0.28, 0, { rot: [0, 0, -0.18] });
    cape.userData.cape = true;
  }
}

// Ödül sandığı: ahşap gövde, altın kuşaklar, menteşeli kapak, parlayan kilit taşı ve üstünde dönen altın.
// userData.setOpen(k): 0 kapalı → 1 açık. userData.animate(t, counting)
export function makeChest() {
  const g = new THREE.Group();
  const wood = lam('#a0612b'), woodDark = lam('#7a4520'), gold = new THREE.MeshLambertMaterial({ color: '#ffc21a', emissive: '#ff9a00', emissiveIntensity: 0.25 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.72, 0.9), wood); body.position.y = 0.36; g.add(body);
  for (const x of [-0.45, 0.45]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.74, 0.92), gold); b.position.set(x, 0.37, 0); g.add(b); }
  const rimB = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.08, 0.94), woodDark); rimB.position.y = 0.04; g.add(rimB);
  // kapak: arka kenardaki menteşeden döner
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.72, -0.45); g.add(lidPivot);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.3, 16, 1, false, 0, Math.PI), wood);
  // yarım silindir: ekseni x boyunca, kubbesi yukarıda (yerel x → dünya y olduğu için yükseklik scale.x ile basılır)
  lid.rotation.z = Math.PI / 2; lid.scale.set(0.55, 1, 1); lid.position.set(0, 0, 0.45); lidPivot.add(lid);
  for (const x of [-0.45, 0.45]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.14, 16, 1, false, 0, Math.PI), gold);
    band.rotation.z = Math.PI / 2; band.scale.set(0.57, 1, 1); band.position.set(x, 0, 0.45); lidPivot.add(band);
  }
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.08), gold); lock.position.set(0, 0.62, 0.47); g.add(lock);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), new THREE.MeshBasicMaterial({ color: '#27f3ff' })); gem.position.set(0, 0.62, 0.53); g.add(gem);
  // içerideki altın yığını (kapak açılınca görünür)
  const pile = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), gold); pile.scale.set(1.15, 0.45, 0.75); pile.position.y = 0.66; pile.visible = false; g.add(pile);
  // üstte dönen altın para: "burada ödül var"
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 24), gold); coin.rotation.x = Math.PI / 2; coin.position.y = 1.75; g.add(coin);
  const glowM = new THREE.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide });
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 2.4, 20, 1, true), glowM); glow.position.y = 1.2; g.add(glow);
  let open = 0;
  g.userData.setOpen = (k) => { open = k; lidPivot.rotation.x = -k * 1.9; pile.visible = k > 0.05; coin.visible = k < 0.05; glow.visible = k < 0.05; };
  g.userData.animate = (t, counting) => {
    coin.rotation.z = t * 3; coin.position.y = 1.75 + Math.sin(t * 3) * 0.08;
    glowM.opacity = counting ? 0.35 + Math.sin(t * 16) * 0.2 : 0.22 + Math.sin(t * 3) * 0.08;
    if (!open) { gem.rotation.y = t * 2; lidPivot.rotation.x = counting ? -Math.abs(Math.sin(t * 18)) * 0.08 : 0; }
  };
  return shadowed(g);
}

// Sahneden kaldırılan bir nesnenin kendine ait GPU kaynaklarını bırakır; ortak (shared) geometri/malzeme/dokulara dokunmaz.
export function disposeObject(root) {
  root.traverse(o => {
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      if (m.userData.shared) continue;
      for (const k of ['map', 'alphaMap', 'emissiveMap']) if (m[k] && !m[k].userData.shared) m[k].dispose();
      m.dispose();
    }
  });
}
