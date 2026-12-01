// Kalem çizim sistemi: fare/dokunmatik → z=0 düzleminde çizgi → fiziksel 3B şerit.
// Q = kalem, E = silgi (dokunduğun çizgiyi siler, mürekkebi iade eder), R = süpürge (hepsini temizler).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PENS } from './cosmetics.js';

const pl = window.planck;
const Vec2 = pl.Vec2;

export const INK = {
  max: 100,
  perMeter: 5,       // 100 mürekkep = 20 m çizgi
  step: 0.28,        // nokta aralığı (m)
  thick: 0.22,       // çizgi kalınlığı (dikey)
  depth: 1.3,        // çizgi genişliği (z, yol genişliği)
  clearance: 0.62,   // bisiklete bu kadar yakın çizilemez (içine gömülmesin)
  eraseR: 0.55,
};

// Yüz renkleri köşe rengi olarak gömülür → birleşik çizgi tek malzeme, tek çizim çağrısı
function colored(geo, faceColor) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const n = g.getAttribute('position').count;
  const col = new Float32Array(n * 3), c = new THREE.Color();
  for (const grp of (g.groups.length ? g.groups : [{ start: 0, count: n, materialIndex: 0 }])) {
    c.set(faceColor(grp.materialIndex));
    for (let i = grp.start; i < grp.start + grp.count; i++) col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.clearGroups();
  return g;
}
// Kalem başına ortak geometri + malzeme (renkler köşe renginde). Kutu yüz sırası: +x, -x, +y(üst), -y, +z(ön), -z
// Silindir grupları: 0 = yan yüzey, 1/2 = kapaklar (kapaklar ±z'ye döner → ön/arka)
const penCache = new Map();
const makeBox = (top, front, edge) => colored(new THREE.BoxGeometry(1, 1, 1), (i) => i === 2 ? top : i === 4 ? front : edge);
const makeJoint = (top, front) => colored(new THREE.CylinderGeometry(0.5, 0.5, 1, 12).rotateX(Math.PI / 2), (i) => i === 0 ? top : front);
const penParts = (pen) => ({ box: makeBox(pen.top, pen.front, pen.edge), joint: makeJoint(pen.top, pen.front) });
function penSet(pen) {
  let p = penCache.get(pen.id);
  if (!p) {
    const mat = pen.glow ? new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#1fd8ff', emissiveIntensity: 0.55 })
      : pen.id === 'jelly' ? new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.88, emissive: '#ff4fa8', emissiveIntensity: 0.15 })
        : new THREE.MeshLambertMaterial({ vertexColors: true });
    p = { mat, ...(pen.rainbow ? penParts({ top: '#ffffff', front: '#ffffff', edge: '#ffffff' }) : penParts(pen)) };
    p.shared = new Set([p.box, p.joint]);
    penCache.set(pen.id, p);
  }
  return p;
}
const hueColor = (h, l) => '#' + new THREE.Color().setHSL(((h % 1) + 1) % 1, 0.95, l).getHexString();

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-6;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2));
  return Math.hypot(ax + dx * t - px, ay + dy * t - py);
}

export class Drawing {
  constructor(world, scene, hooks = {}) {
    this.world = world; this.scene = scene; this.hooks = hooks;
    this.group = new THREE.Group(); scene.add(this.group);
    this.strokes = [];
    this.active = null;
    this.ink = INK.max; this.inkMax = INK.max;
    this.blocked = false;
    this.obstacles = () => [];   // [{x,y,r}] — bisiklet parçaları
    this.pen = PENS[0];
  }
  setPen(pen) { this.endStroke(); this.pen = pen || PENS[0]; }

  get inkFrac() { return this.ink / this.inkMax; }
  refill() { this.ink = this.inkMax; this.hooks.onInk?.(); }

  // ---------- kalem ----------
  begin(p) {
    this.endStroke();
    this.last = { x: p.x, y: p.y };
    this.blocked = this._tooClose(p.x, p.y, p.x, p.y);
    if (this.ink <= 0.01) { this.hooks.onEmpty?.(); return; }
  }

  move(p) {
    if (!this.last) return;
    let dx = p.x - this.last.x, dy = p.y - this.last.y;
    let d = Math.hypot(dx, dy);
    // hızlı fare hareketinde de düzgün çizgi: aradaki mesafeyi adım adım doldur
    while (d >= INK.step) {
      const k = INK.step / d;
      const nx = this.last.x + dx * k, ny = this.last.y + dy * k;
      if (!this._addPoint(nx, ny)) return;
      dx = p.x - this.last.x; dy = p.y - this.last.y; d = Math.hypot(dx, dy);
    }
  }

  end() { this.endStroke(); this.last = null; }

  _tooClose(ax, ay, bx, by) {
    for (const o of this.obstacles()) if (segDist(o.x, o.y, ax, ay, bx, by) < o.r + INK.clearance * 0.5) return true;
    return false;
  }

  _addPoint(x, y) {
    const a = this.last;
    if (this._tooClose(a.x, a.y, x, y)) {
      // bisikletin içinden geçen parça atlanır, çizgi orada kopar
      this.endStroke(); this.blocked = true; this.last = { x, y };
      return true;
    }
    if (this.blocked) { this.blocked = false; this.last = { x, y }; return true; }
    const len = Math.hypot(x - a.x, y - a.y);
    const cost = len * INK.perMeter;
    if (this.ink < cost) {
      if (this.ink > 0.01) this.hooks.onEmpty?.();
      this.ink = 0; this.hooks.onInk?.();
      this.endStroke(); this.last = null;
      return false;
    }
    this.ink -= cost; this.hooks.onInk?.();
    if (!this.active) this._startStroke(a.x, a.y);
    this._segment(this.active, a.x, a.y, x, y);
    this.active.cost += cost;
    this.last = { x, y };
    this.hooks.onDraw?.(x, y, len);
    return true;
  }

  _startStroke(x, y) {
    const body = this.world.createBody({ type: 'static' });
    const s = { body, pts: [{ x, y }], cost: 0, len: 0, group: new THREE.Group(), mesh: null, pen: this.pen, set: penSet(this.pen) };
    this.group.add(s.group);
    this._joint(s, x, y);
    this.strokes.push(s);
    this.active = s;
  }

  _joint(s, x, y) {
    s.body.createFixture(pl.Circle(Vec2(x, y), INK.thick / 2), { friction: s.pen.friction, restitution: s.pen.restitution, userData: { type: 'ink' } });
    const j = new THREE.Mesh(this._geo(s, 'joint'), s.set.mat);
    j.scale.set(INK.thick, INK.thick, INK.depth); j.position.set(x, y, 0);
    s.group.add(j);
  }

  _segment(s, ax, ay, bx, by) {
    const len = Math.hypot(bx - ax, by - ay), ang = Math.atan2(by - ay, bx - ax);
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    s.body.createFixture(pl.Box(len / 2, INK.thick / 2, Vec2(mx, my), ang), { friction: s.pen.friction, restitution: s.pen.restitution, userData: { type: 'ink' } });
    s.len += len;
    const m = new THREE.Mesh(this._geo(s, 'box'), s.set.mat);
    m.scale.set(len, INK.thick, INK.depth); m.position.set(mx, my, 0); m.rotation.z = ang;
    m.castShadow = true;
    s.group.add(m);
    this._joint(s, bx, by);
    s.pts.push({ x: bx, y: by });
  }

  // Gökkuşağı kalemde her parça çizgi boyunca kayan tonda kendi geometrisini alır; diğerleri ortak geometriyi kullanır
  _geo(s, kind) {
    if (!s.pen.rainbow) return s.set[kind];
    const h = s.len * 0.045;
    return kind === 'box' ? makeBox(hueColor(h, 0.62), hueColor(h, 0.5), hueColor(h, 0.4)) : makeJoint(hueColor(h, 0.62), hueColor(h, 0.5));
  }

  // Çizgi bitince tüm parçalar tek geometriye birleştirilir → tek çizim çağrısı
  endStroke() {
    const s = this.active;
    this.active = null;
    if (!s) return;
    if (s.pts.length < 2) { this._remove(s, false); return; }
    const geos = [];
    for (const m of s.group.children) {
      m.updateMatrix();
      geos.push(m.geometry.clone().applyMatrix4(m.matrix));
      if (!s.set.shared.has(m.geometry)) m.geometry.dispose();
    }
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    s.group.clear();
    if (merged) {
      const mesh = new THREE.Mesh(merged, s.set.mat);
      mesh.castShadow = true; mesh.receiveShadow = true;
      s.group.add(mesh); s.mesh = mesh;
    }
  }

  // ---------- silgi / süpürge ----------
  eraseAt(p) {
    let hit = false;
    for (let i = this.strokes.length - 1; i >= 0; i--) {
      const s = this.strokes[i];
      if (s === this.active) continue;
      for (let k = 1; k < s.pts.length; k++) {
        const a = s.pts[k - 1], b = s.pts[k];
        if (segDist(p.x, p.y, a.x, a.y, b.x, b.y) < INK.eraseR) { this._remove(s, true); hit = true; break; }
      }
    }
    return hit;
  }

  clearAll() {
    this.endStroke();
    const had = this.strokes.length > 0;
    for (const s of [...this.strokes]) this._remove(s, true);
    this.ink = this.inkMax; this.hooks.onInk?.();
    return had;
  }

  _remove(s, refund) {
    const i = this.strokes.indexOf(s);
    if (i >= 0) this.strokes.splice(i, 1);
    this.world.destroyBody(s.body);
    s.group.traverse(o => { if (o.isMesh && !s.set.shared.has(o.geometry)) o.geometry.dispose(); });
    this.group.remove(s.group);
    if (refund) { this.ink = Math.min(this.inkMax, this.ink + s.cost); this.hooks.onInk?.(); this.hooks.onErase?.(s); }
  }

  reset() {
    this.active = null; this.last = null;
    for (const s of [...this.strokes]) this._remove(s, false);
    this.ink = this.inkMax; this.hooks.onInk?.();
  }
}
