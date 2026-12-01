// Bisiklet Marketi modelleri: her bisiklet kendi 3B tasarımı (kadro, tekerlek, çatal, gidon, sele, aksesuar),
// kendi sürüş duruşu ve kendi fiziği (tekerlek çapı, hız, tork, zıplama, lastik tutuşu, süspansiyon) ile gelir.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { lam, V, rod, place, shadowed, makePencil, makeRider, BB, CRANK, GROUND, disposeObject } from './models.js';

// stats: markette gösterilen 1–5 çubuklar. phys: fizik (R: tekerlek yarıçapı m, maxW: arka teker açısal hız sınırı rad/s → hız = maxW·R)
export const BIKES = [
  {
    id: 'classic', name: 'Klasik Şehir', price: 0, style: 'classic',
    desc: 'Kırmızı kadro, beyaz çamurluk ve ön sepet. Her işe yarar!',
    stats: { speed: 2, accel: 2, jump: 2, grip: 2 },
    phys: { R: 0.36, rearX: -0.56, frontX: 0.60, maxW: 30, torque: 5.2, jumpV: 8.6, grip: 1.4, hz: 7.5 },
    pose: { hip: [-0.25, 0.5], sh: [0.02, 1.06], grip: [0.36, 0.56] },
    colors: { frame: '#ff3b5c', frame2: '#ffffff', accent: '#ff9a1f', tire: '#26262e', rim: '#e9edf2' },
  },
  {
    id: 'bmx', name: 'Şimşek BMX', price: 500, style: 'bmx',
    desc: 'Küçük mag jantlar, kalın lastikler, ayak pimleri. En yükseğe o zıplar!',
    stats: { speed: 2, accel: 4, jump: 5, grip: 3 },
    phys: { R: 0.30, rearX: -0.52, frontX: 0.55, maxW: 34, torque: 6.2, jumpV: 9.8, grip: 1.6, hz: 8.5 },
    pose: { hip: [-0.24, 0.42], sh: [0.08, 0.98], grip: [0.36, 0.64] },
    colors: { frame: '#2f6bff', frame2: '#ffe01a', accent: '#ffe01a', tire: '#1d1d24', rim: '#ffe01a' },
  },
  {
    id: 'mtb', name: 'Dağ Kaplanı', price: 1200, style: 'mtb',
    desc: 'Amortisörlü çatal, arka şok, dişli lastikler ve disk fren. Yol tutuşu süper.',
    stats: { speed: 3, accel: 3, jump: 3, grip: 5 },
    phys: { R: 0.37, rearX: -0.58, frontX: 0.62, maxW: 30.5, torque: 6.0, jumpV: 8.9, grip: 2.2, hz: 5.5 },
    pose: { hip: [-0.26, 0.52], sh: [0.06, 1.03], grip: [0.40, 0.56] },
    colors: { frame: '#39d353', frame2: '#1e2228', accent: '#ff7a1a', tire: '#22252b', rim: '#2a2e36' },
  },
  {
    id: 'road', name: 'Rüzgar Yarışçısı', price: 2200, style: 'road',
    desc: 'İnce lastikler, derin jantlar ve koç boynuzu gidon. Düzlükte uçar!',
    stats: { speed: 5, accel: 3, jump: 2, grip: 2 },
    phys: { R: 0.39, rearX: -0.57, frontX: 0.63, maxW: 32.5, torque: 5.6, jumpV: 8.5, grip: 1.3, hz: 9 },
    pose: { hip: [-0.28, 0.55], sh: [0.14, 0.96], grip: [0.50, 0.47] },
    colors: { frame: '#1b1e24', frame2: '#d8ff1a', accent: '#d8ff1a', tire: '#1b1b20', rim: '#d8ff1a' },
  },
  {
    id: 'cruiser', name: 'Pembe Chopper', price: 3500, style: 'cruiser',
    desc: 'Uzun çatal, muz sele, yüksek gidon, beyaz yanaklı lastikler ve püsküller!',
    stats: { speed: 3, accel: 3, jump: 3, grip: 3 },
    phys: { R: 0.38, rearX: -0.62, frontX: 0.74, maxW: 30, torque: 6.2, jumpV: 9.0, grip: 1.6, hz: 6.5 },
    pose: { hip: [-0.36, 0.46], sh: [-0.2, 1.02], grip: [0.24, 0.86] },
    colors: { frame: '#ff5fae', frame2: '#dfe6ee', accent: '#8a5cff', tire: '#1f1f25', rim: '#dfe6ee' },
  },
  {
    id: 'fat', name: 'Kar Canavarı', price: 5000, style: 'fat',
    desc: 'Dev şişman lastikler buzda bile kaymaz. Arka bagaj ve çamurluklar dahil.',
    stats: { speed: 3, accel: 4, jump: 3, grip: 5 },
    phys: { R: 0.38, rearX: -0.58, frontX: 0.62, maxW: 31, torque: 7.0, jumpV: 9.1, grip: 3.0, hz: 6 },
    pose: { hip: [-0.25, 0.52], sh: [0.04, 1.06], grip: [0.38, 0.58] },
    colors: { frame: '#eaf6ff', frame2: '#27c8ff', accent: '#ff4f7b', tire: '#2a2d33', rim: '#27c8ff' },
  },
  {
    id: 'neon', name: 'Neon Elektrik', price: 7500, style: 'neon',
    desc: 'Parlayan jantlar, batarya ve far. Geleceğin bisikleti: hızlı ve güçlü!',
    stats: { speed: 5, accel: 5, jump: 4, grip: 3 },
    phys: { R: 0.37, rearX: -0.58, frontX: 0.62, maxW: 34, torque: 7.4, jumpV: 9.4, grip: 1.8, hz: 8 },
    pose: { hip: [-0.26, 0.52], sh: [0.1, 1.0], grip: [0.44, 0.53] },
    colors: { frame: '#2a2d3a', frame2: '#ff3df2', accent: '#27f3ff', tire: '#15151a', rim: '#27f3ff' },
  },
  {
    id: 'pencil', name: 'Altın Kalem', price: 10000, style: 'pencil',
    desc: 'Kadrosu dev kalemlerden! Silgi sele, silgi lastikler. En iyisi bu.',
    stats: { speed: 5, accel: 5, jump: 5, grip: 5 },
    phys: { R: 0.37, rearX: -0.58, frontX: 0.62, maxW: 35, torque: 7.8, jumpV: 9.8, grip: 2.4, hz: 8 },
    pose: { hip: [-0.25, 0.52], sh: [0.06, 1.05], grip: [0.40, 0.56] },
    colors: { frame: '#ffb62e', frame2: '#b4c0cc', accent: '#ff7085', tire: '#ff7085', rim: '#c9d2dc' },
  },
];
export const bikeById = (id) => BIKES.find(b => b.id === id) || BIKES[0];

const up = new THREE.Vector3(0, 1, 0);

// ---------------- Tekerlek ----------------
function makeWheel(o) {
  const g = new THREE.Group();
  const R = o.R, tw = o.tireW;
  g.add(new THREE.Mesh(new THREE.TorusGeometry(R - tw, tw, 10, 36), lam(o.tire)));
  if (o.knobby) {
    // dişli lastik: çevrede küçük bloklar tek geometride
    const geos = [];
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2, k = new THREE.BoxGeometry(tw * 0.7, tw * 0.55, tw * 1.7);
      k.rotateZ(a); k.translate(Math.cos(a) * (R - tw * 0.15), Math.sin(a) * (R - tw * 0.15), 0);
      geos.push(k);
    }
    g.add(new THREE.Mesh(mergeGeometries(geos), lam(o.tire)));
  }
  if (o.whitewall) for (const z of [-tw * 0.75, tw * 0.75]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(R - tw, tw * 0.35, 6, 36), lam('#f4f4f4'));
    w.position.z = z; w.scale.set(0.93, 0.93, 0.3); g.add(w);
  }
  const rimR = R - tw * 2 - 0.01;
  const rimMat = o.glow ? new THREE.MeshBasicMaterial({ color: o.rim }) : lam(o.rim);
  g.add(new THREE.Mesh(new THREE.TorusGeometry(rimR, o.deep ? 0.035 : 0.018, 6, 36), rimMat));
  if (o.deep) { const d = new THREE.Mesh(new THREE.TorusGeometry(rimR - 0.04, 0.03, 4, 36), lam('#15161a')); g.add(d); }
  if (o.glow) {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(rimR, 0.06, 6, 36), new THREE.MeshBasicMaterial({ color: o.rim, transparent: true, opacity: 0.25, depthWrite: false }));
    g.add(halo);
  }
  if (o.spokes === 'mag') {
    const m = lam(o.rim);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2, s = new THREE.Mesh(new THREE.BoxGeometry(rimR, 0.05, 0.035), m);
      s.position.set(Math.cos(a) * rimR / 2, Math.sin(a) * rimR / 2, 0); s.rotation.z = a; g.add(s);
    }
  } else {
    const n = o.spokes || 16, m = lam(o.spokeColor || '#d7dde5');
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      g.add(rod(V(0, 0, i % 2 ? 0.03 : -0.03), V(Math.cos(a) * rimR, Math.sin(a) * rimR), o.spokeR || 0.006, m));
    }
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 10), lam('#9aa3ad'));
  hub.rotation.x = Math.PI / 2; g.add(hub);
  const cap = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), lam(o.cap));
  cap.position.z = 0.062; g.add(cap);
  if (o.disc) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.008, 20), lam('#c3cad3')); d.rotation.x = Math.PI / 2; d.position.z = -0.075; g.add(d); }
  if (o.pegs) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 10), lam('#c9d0d8')); p.rotation.x = Math.PI / 2; g.add(p); }
  return shadowed(g);
}

// Kalemden boru: a → b doğrultusunda dev kalem (silgi a'da, uç b'de)
function pencilRod(a, b, r) {
  const L = a.distanceTo(b);
  const p = makePencil(L, r);
  p.position.copy(a);
  p.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
  return p;
}

// Eğri boru (chopper kadrosu): kontrol noktalarından örneklenmiş çubuklar
function curveRods(g, pts, r, mat, seg = 8) {
  const c = new THREE.CatmullRomCurve3(pts);
  const s = c.getPoints(seg);
  for (let i = 1; i < s.length; i++) g.add(rod(s[i - 1], s[i], r, mat));
}

export function makeBikeVisual(def, outfit = null) {
  const P = def.phys, col = def.colors, st = def.style;
  const chassis = new THREE.Group();
  const frameM = st === 'neon' ? lam(col.frame) : lam(col.frame), frame2M = lam(col.frame2), accentM = lam(col.accent);
  const metal = lam('#c3cad3'), dark = lam('#2b2b33');
  const rear = V(P.rearX, GROUND + P.R), front = V(P.frontX, GROUND + P.R);
  const bb = V(BB.x, BB.y);
  const hip = V(def.pose.hip[0], def.pose.hip[1]), grip = V(def.pose.grip[0], def.pose.grip[1]);
  const seatTop = V(hip.x + 0.01, hip.y - 0.12);
  // gidon borusu (head tube): gidon tutuşunun altında, ön tekere doğru eğimli
  const headTop = V(grip.x + 0.02, grip.y - (st === 'cruiser' ? 0.46 : st === 'road' ? 0.1 : 0.22));
  const toFront = front.clone().sub(headTop).normalize();
  const headBot = headTop.clone().addScaledVector(toFront, st === 'cruiser' ? 0.18 : 0.24);
  const add = (...o) => chassis.add(...o);
  let forks = [], forkR = 0.022, forkM = frame2M;

  // ---------- kadro ----------
  if (st === 'classic' || st === 'fat') {
    const R = st === 'fat' ? 0.045 : 0.034;
    const seatBase = V(seatTop.x + 0.03, seatTop.y - 0.14);
    add(rod(bb, seatBase, R, frameM), rod(seatBase, headTop, R, frameM), rod(bb, headBot, R * 1.15, frameM), rod(headBot, headTop, R * 1.3, frame2M));
    for (const z of [-0.08, 0.08]) { add(rod(V(bb.x, bb.y, z * 0.4), V(rear.x, rear.y, z), 0.022, frameM)); add(rod(V(seatBase.x, seatBase.y, z * 0.3), V(rear.x, rear.y, z), 0.02, frameM)); }
    add(rod(seatBase, seatTop, 0.022, metal));
    forkR = st === 'fat' ? 0.03 : 0.022;
  } else if (st === 'bmx') {
    const R = 0.045, seatBase = V(seatTop.x + 0.04, seatTop.y - 0.08);
    const topA = V(seatBase.x + 0.02, seatBase.y + 0.02);
    add(rod(bb, seatBase, R, frameM), rod(topA, headTop, R, frameM), rod(bb, headBot, R, frameM), rod(headBot, headTop, 0.05, frame2M));
    add(rod(V(bb.x + 0.12, bb.y + 0.06), V(bb.x + 0.26, bb.y + 0.32), 0.028, frameM));   // takviye
    for (const z of [-0.08, 0.08]) { add(rod(V(bb.x, bb.y, z * 0.4), V(rear.x, rear.y, z), 0.026, frameM)); add(rod(V(seatBase.x, seatBase.y, z * 0.3), V(rear.x, rear.y, z), 0.024, frameM)); }
    add(rod(seatBase, seatTop, 0.024, metal));
    forkR = 0.03;
  } else if (st === 'mtb') {
    const R = 0.042, seatBase = V(seatTop.x + 0.05, seatTop.y - 0.2);
    add(rod(bb, seatBase, R, frameM), rod(seatBase, headTop, R, frameM), rod(bb, headBot, R * 1.2, frameM), rod(headBot, headTop, 0.05, frame2M));
    // arka amortisör (turuncu yay + gövde)
    const sA = V(seatBase.x + 0.02, seatBase.y + 0.04), sB = V(seatBase.x + 0.3, seatBase.y + 0.2);
    add(rod(sA, sB, 0.03, dark));
    for (let i = 0; i < 5; i++) { const t = 0.2 + i * 0.14, p = sA.clone().lerp(sB, t); const c = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.009, 4, 12), accentM); c.position.copy(p); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), sB.clone().sub(sA).normalize()); add(c); }
    for (const z of [-0.08, 0.08]) { add(rod(V(bb.x, bb.y, z * 0.4), V(rear.x, rear.y, z), 0.026, frame2M)); add(rod(V(seatBase.x, seatBase.y, z * 0.3), V(rear.x, rear.y, z), 0.024, frame2M)); }
    add(rod(seatBase, seatTop, 0.024, dark));
    // amortisörlü çatal: üst borular sabit ve kalın
    for (const z of [-0.07, 0.07]) add(rod(V(headBot.x, headBot.y, z), V(headBot.x + toFront.x * 0.22, headBot.y + toFront.y * 0.22, z), 0.035, dark));
    forkR = 0.024; forkM = lam('#c3cad3');
  } else if (st === 'road') {
    const seatBase = V(seatTop.x + 0.05, seatTop.y - 0.28);
    const aero = (a, b, r) => { const m = rod(a, b, r, frameM); m.scale.x = r * 0.6; m.scale.z = r * 1.4; return m; };
    add(aero(bb, seatBase, 0.04), aero(seatBase, headTop, 0.034), aero(bb, headBot, 0.05), rod(headBot, headTop, 0.045, frameM));
    add(rod(V(bb.x + 0.1, bb.y + 0.12), V(headBot.x - 0.18, headBot.y - 0.1), 0.012, accentM));   // neon şerit
    for (const z of [-0.07, 0.07]) { add(rod(V(bb.x, bb.y, z * 0.4), V(rear.x, rear.y, z), 0.018, frameM)); add(rod(V(seatBase.x, seatBase.y, z * 0.3), V(rear.x, rear.y, z), 0.016, frameM)); }
    add(rod(seatBase, seatTop, 0.02, frameM));
    forkR = 0.02; forkM = frameM;
  } else if (st === 'cruiser') {
    const R = 0.035;
    for (const dz of [-0.04, 0.04]) {
      curveRods(chassis, [V(headTop.x, headTop.y, dz), V(0.1, 0.12, dz), V(-0.18, -0.02, dz), V(rear.x + 0.1, rear.y + 0.1, dz)], R, frameM);
      curveRods(chassis, [V(headBot.x, headBot.y, dz), V(0.2, -0.2, dz), V(bb.x, bb.y, dz)], R, frameM, 5);
    }
    add(rod(bb, V(seatTop.x + 0.05, seatTop.y - 0.1), R, frameM));
    for (const z of [-0.08, 0.08]) add(rod(V(bb.x, bb.y, z * 0.4), V(rear.x, rear.y, z), 0.022, frame2M));
    add(rod(headBot, headTop, 0.045, frame2M));
    forkR = 0.026; forkM = frame2M;
  } else if (st === 'neon') {
    // tek parça gelecekçi kiriş kadro + parlayan şeritler
    const beam = (a, b, w, h) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, h, w), frameM); const L = a.distanceTo(b); m.scale.x = L; m.position.copy(a).lerp(b, 0.5); m.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); return m; };
    const node = V(seatTop.x + 0.06, seatTop.y - 0.16);
    add(beam(V(rear.x, rear.y), node, 0.07, 0.07), beam(node, headTop, 0.07, 0.09), beam(bb, headBot, 0.08, 0.1), beam(bb, node, 0.06, 0.06));
    const glowM = new THREE.MeshBasicMaterial({ color: col.frame2 });
    const strip = beam(V(node.x + 0.05, node.y + 0.02), V(headTop.x - 0.05, headTop.y + 0.02), 0.075, 0.018); strip.material = glowM; add(strip);
    const bat = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.12), lam('#3b3f4d'));
    bat.position.copy(bb).lerp(headBot, 0.5); bat.position.y += 0.06; bat.rotation.z = Math.atan2(headBot.y - bb.y, headBot.x - bb.x); add(bat);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.125), new THREE.MeshBasicMaterial({ color: '#39ff6a' }));
    led.position.copy(bat.position); led.position.y += 0.05; led.rotation.z = bat.rotation.z; add(led);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.08, 12), new THREE.MeshBasicMaterial({ color: '#fffbe0' }));
    lamp.rotation.z = -Math.PI / 2; lamp.position.set(headTop.x + 0.07, headTop.y - 0.02, 0); add(lamp);
    add(rod(node, seatTop, 0.022, lam('#15161a')));
    add(rod(headBot, headTop, 0.045, frameM));
    forkR = 0.026; forkM = frameM;
  } else if (st === 'pencil') {
    const seatBase = V(seatTop.x + 0.03, seatTop.y - 0.14);
    add(pencilRod(bb, seatBase, 0.045), pencilRod(seatBase, headTop, 0.042), pencilRod(bb, headBot, 0.05));
    for (const z of [-0.08, 0.08]) { add(pencilRod(V(bb.x, bb.y, z * 0.4), V(rear.x, rear.y, z), 0.026)); add(pencilRod(V(seatBase.x, seatBase.y, z * 0.3), V(rear.x, rear.y, z), 0.024)); }
    add(rod(headBot, headTop, 0.05, lam('#c9d2dc')));
    add(rod(seatBase, seatTop, 0.024, lam('#c9d2dc')));
    forkR = 0.026; forkM = lam('#f5c99b');
  }

  // ---------- sele ----------
  if (st === 'cruiser') {
    const banana = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.46, 4, 10), lam('#ffffff'));
    banana.rotation.z = Math.PI / 2 - 0.08; banana.scale.z = 1.6; banana.position.set(seatTop.x - 0.12, seatTop.y + 0.05, 0); add(banana);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.18), accentM); stripe.position.set(seatTop.x - 0.12, seatTop.y + 0.1, 0); add(stripe);
    curveRods(chassis, [V(seatTop.x - 0.38, seatTop.y + 0.02), V(seatTop.x - 0.5, seatTop.y + 0.4), V(seatTop.x - 0.42, seatTop.y + 0.72), V(seatTop.x - 0.3, seatTop.y + 0.74)], 0.018, lam('#dfe6ee'), 8); // sissy bar
    add(rod(V(seatTop.x - 0.4, seatTop.y), V(rear.x, rear.y), 0.016, lam('#dfe6ee')));
  } else if (st === 'pencil') {
    const er = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.17), lam('#ff7085')); er.position.set(seatTop.x - 0.02, seatTop.y + 0.04, 0); add(er);
  } else {
    const w = st === 'road' ? 0.28 : st === 'bmx' ? 0.24 : 0.3;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, st === 'road' ? 0.12 : 0.17), st === 'fat' ? lam('#27c8ff') : dark);
    seat.position.set(seatTop.x - 0.02, seatTop.y + 0.03, 0); seat.rotation.z = 0.06; add(seat);
  }

  // ---------- gidon ----------
  const stem = V(grip.x, grip.y - 0.02);
  const barM = st === 'road' ? lam('#15161a') : st === 'pencil' ? null : metal;
  if (st === 'pencil') {
    add(rod(headTop, stem, 0.028, lam('#c9d2dc')));
    add(pencilRod(V(stem.x, stem.y, -0.34), V(stem.x, stem.y, 0.34), 0.035));
  } else if (st === 'road') {
    add(rod(headTop, V(stem.x - 0.02, stem.y + 0.04), 0.024, barM));
    add(rod(V(stem.x - 0.02, stem.y + 0.04, -0.2), V(stem.x - 0.02, stem.y + 0.04, 0.2), 0.02, barM));
    for (const z of [-0.2, 0.2]) {   // koç boynuzu
      const d = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 6, 16, Math.PI * 1.1), barM);
      d.position.set(stem.x + 0.04, stem.y - 0.05, z); d.rotation.z = -Math.PI / 2; add(d);
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.04), lam(col.accent)); hood.position.set(stem.x + 0.12, stem.y + 0.03, z); add(hood);
    }
  } else if (st === 'cruiser') {
    // yüksek (ape hanger) gidon + püsküller
    for (const z of [-1, 1]) {
      curveRods(chassis, [V(headTop.x, headTop.y, 0), V(headTop.x + 0.02, headTop.y + 0.2, z * 0.12), V(stem.x - 0.04, stem.y + 0.06, z * 0.28), V(stem.x, stem.y, z * 0.32)], 0.02, metal, 6);
      for (let k = 0; k < 4; k++) add(rod(V(stem.x, stem.y, z * 0.34), V(stem.x - 0.06 + k * 0.03, stem.y - 0.2, z * (0.34 + (k - 1.5) * 0.02)), 0.006, lam(['#ff4f7b', '#ffd21a', '#27c8ff', '#8a5cff'][k])));
    }
  } else {
    const riser = st === 'bmx' ? 0.12 : 0;
    add(rod(headTop, stem, 0.026, st === 'neon' ? lam('#15161a') : metal));
    const half = st === 'mtb' ? 0.36 : st === 'fat' ? 0.32 : 0.27;
    add(rod(V(stem.x, stem.y, -half), V(stem.x, stem.y, half), 0.022, st === 'neon' ? lam('#15161a') : metal));
    if (st === 'bmx') { add(rod(V(stem.x, stem.y - riser, -0.1), V(stem.x, stem.y, -0.26), 0.02, metal), rod(V(stem.x, stem.y - riser, 0.1), V(stem.x, stem.y, 0.26), 0.02, metal), rod(V(stem.x, stem.y - 0.05, -0.2), V(stem.x, stem.y - 0.05, 0.2), 0.016, metal)); }
    if (st === 'mtb') for (const z of [-0.36, 0.36]) add(rod(V(stem.x, stem.y, z), V(stem.x + 0.08, stem.y + 0.05, z), 0.02, dark));
  }
  if (st !== 'road' && st !== 'pencil') for (const z of [-0.26, 0.26]) {
    const g2 = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.1, 8), st === 'neon' ? new THREE.MeshBasicMaterial({ color: col.accent }) : accentM);
    g2.rotation.x = Math.PI / 2; g2.position.set(stem.x, stem.y, z * (st === 'cruiser' ? 1.25 : 1)); add(g2);
  }
  if (st === 'pencil') for (const z of [-0.36, 0.36]) {
    const e = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 10), lam('#ff7085')); e.rotation.x = Math.PI / 2; e.position.set(stem.x, stem.y, z); add(e);
  }

  // ---------- çamurluk / sepet / bagaj / zil ----------
  const fender = (c, r, m, arc = 0.55, rot = 0.22) => { const f = new THREE.Mesh(new THREE.TorusGeometry(r, 0.024, 6, 18, Math.PI * arc), m); f.position.set(c.x, c.y, 0); f.rotation.z = Math.PI * rot; f.scale.z = st === 'fat' ? 3 : 1.6; return f; };
  if (st === 'classic') {
    add(fender(rear, P.R + 0.04, frame2M));
    // ön sepet
    const basketM = lam('#c98b4a');
    const bx = headTop.x + 0.2, by = headTop.y + 0.02;
    for (const [dx, dz] of [[-0.1, -0.14], [0.1, -0.14], [-0.1, 0.14], [0.1, 0.14]]) add(rod(V(bx + dx, by - 0.08, dz), V(bx + dx * 1.2, by + 0.1, dz * 1.1), 0.012, basketM));
    const floor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.3), basketM); floor.position.set(bx, by - 0.09, 0); add(floor);
    for (const yy of [0, 0.07]) { const band = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.018, 0.34), basketM); band.position.set(bx, by + yy, 0); band.scale.set(1, 1, 1); add(band); }
    add(rod(V(bx - 0.1, by - 0.08), headBot, 0.012, metal));
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam('#ffd21a')); bell.position.set(stem.x - 0.02, stem.y + 0.02, 0.16); add(bell);
  } else if (st === 'cruiser') {
    add(fender(rear, P.R + 0.05, lam('#dfe6ee'), 0.6, 0.18));
  } else if (st === 'fat') {
    add(fender(rear, P.R + 0.05, frame2M, 0.55, 0.2));
    const rack = [V(seatTop.x - 0.05, seatTop.y - 0.12), V(rear.x - 0.1, rear.y + P.R + 0.12)];
    for (const z of [-0.12, 0.12]) { add(rod(V(rack[0].x, rack[0].y, z), V(rack[1].x, rack[1].y, z), 0.014, frame2M)); add(rod(V(rack[1].x, rack[1].y, z), V(rear.x, rear.y, z), 0.014, frame2M)); }
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.24), accentM); box.position.set(rack[1].x + 0.08, rack[1].y + 0.09, 0); add(box);
  } else if (st === 'mtb') {
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 10), accentM);
    bottle.position.copy(bb).lerp(headBot, 0.45); bottle.position.y += 0.07; bottle.rotation.z = Math.atan2(headBot.y - bb.y, headBot.x - bb.x) - Math.PI / 2; add(bottle);
  }

  // ---------- çatal (ön tekere süspansiyonla uzanır) ----------
  const forkFrom = st === 'mtb' ? headBot.clone().addScaledVector(toFront, 0.2) : headBot;
  const spread = st === 'fat' ? 0.13 : 0.07;
  forks = [rod(forkFrom, V(front.x, front.y, spread), forkR, forkM), rod(forkFrom, V(front.x, front.y, -spread), forkR, forkM)];
  add(...forks);

  // ---------- aynakol + krank + pedallar + zincir ----------
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(st === 'road' ? 0.15 : 0.12, st === 'road' ? 0.15 : 0.12, 0.02, 22), st === 'pencil' ? lam('#ffd35a') : metal);
  ring.rotation.x = Math.PI / 2; ring.position.set(bb.x, bb.y, 0.07); add(ring);
  const crankG = [], pedals = [];
  const crankM = st === 'neon' ? lam('#15161a') : st === 'bmx' ? accentM : metal;
  for (const z of [0.11, -0.11]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), crankM); c.scale.set(0.035, 1, 0.03); add(c); crankG.push(c);
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.1), st === 'bmx' ? accentM : dark); add(p); pedals.push(p);
  }
  const chain = new THREE.Mesh(new THREE.BoxGeometry(bb.distanceTo(rear), 0.012, 0.012), dark);
  chain.position.set((bb.x + rear.x) / 2, (bb.y + rear.y) / 2 + 0.09, 0.07); chain.rotation.z = Math.atan2(rear.y - bb.y, rear.x - bb.x); add(chain);

  const rider = makeRider(def.pose, outfit);
  add(rider);
  shadowed(chassis);

  const wheelOpts = {
    classic: { tireW: 0.05, spokes: 16, cap: '#ff9a1f' },
    bmx: { tireW: 0.07, spokes: 'mag', cap: '#ff3b5c', pegs: true },
    mtb: { tireW: 0.062, spokes: 24, knobby: true, disc: true, cap: '#ff7a1a', spokeColor: '#8b929c' },
    road: { tireW: 0.026, spokes: 12, deep: true, cap: '#d8ff1a', spokeColor: '#30333a' },
    cruiser: { tireW: 0.068, spokes: 20, whitewall: true, cap: '#8a5cff' },
    fat: { tireW: 0.1, spokes: 20, knobby: true, cap: '#ff4f7b', spokeColor: '#27c8ff' },
    neon: { tireW: 0.045, spokes: 6, glow: true, cap: '#ff3df2', spokeColor: '#27f3ff', spokeR: 0.012 },
    pencil: { tireW: 0.055, spokes: 12, cap: '#3a3a44', spokeColor: '#ffb62e', spokeR: 0.012 },
  }[st];
  const wo = { R: P.R, tire: col.tire, rim: col.rim, ...wheelOpts };
  const rearW = makeWheel(wo), frontW = makeWheel(wo);
  const tmpA = V(), tmpB = V();
  return {
    def, outfit, chassis, rear: rearW, front: frontW, rider,
    setFront(lx, ly) {
      for (const [i, f] of forks.entries()) place(f, forkFrom, tmpA.set(lx, ly, i ? -spread : spread));
    },
    setCrank(a) {
      for (let i = 0; i < 2; i++) {
        const ph = a + (i ? Math.PI : 0), z = i ? -0.11 : 0.11;
        const px = BB.x + Math.cos(ph) * CRANK, py = BB.y + Math.sin(ph) * CRANK;
        place(crankG[i], tmpA.set(BB.x, BB.y, z), tmpB.set(px, py, z));
        pedals[i].position.set(px, py + 0.03, z);
      }
    },
    // ortak birim geometri ve önbellekli malzemeler korunur, bu bisiklete ait olanlar GPU'dan silinir
    dispose(scene) { scene?.remove(chassis, rearW, frontW, rider); for (const r of [chassis, rearW, frontW, rider]) disposeObject(r); },
  };
}
