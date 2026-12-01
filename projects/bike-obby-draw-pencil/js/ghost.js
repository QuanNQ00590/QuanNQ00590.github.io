// Hayalet bisiklet (zamana karşı): her etabın en iyi temiz sürüşü kaydedilir, sonraki denemede yarı saydam oynatılır.
// Kayıt: saniyede 12 örnek (x, y, açı) tamsayı olarak → etap başına ~15 KB. Oyun kaydından ayrı anahtarda saklanır.
import * as THREE from 'three';

const KEY = 'ciz-pedalla-ghost-v1';
const HZ = 12;

export const GhostStore = {
  _all: null,
  _load() {
    if (this._all) return this._all;
    try { this._all = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { this._all = {}; }
    return this._all;
  },
  get(id) { return this._load()[id] || null; },
  set(id, time, data) {
    const all = this._load();
    all[id] = { time: +time.toFixed(2), data };
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { delete all[id]; }
  },
  clear() { this._all = {}; try { localStorage.removeItem(KEY); } catch { /* yoksay */ } },
};

export class GhostRecorder {
  constructor() { this.data = null; this.acc = 0; }
  start() { this.data = []; this.acc = 1 / HZ; }
  push(dt, bike) {
    if (!this.data || this.data.length > 3 * HZ * 900) return;     // en fazla 15 dk
    this.acc += dt;
    while (this.acc >= 1 / HZ) {
      this.acc -= 1 / HZ;
      const p = bike.pos;
      this.data.push(Math.round(p.x * 50), Math.round(p.y * 50), Math.round(bike.chassis.getAngle() * 100));
    }
  }
  stop() { const d = this.data; this.data = null; return d; }
}

// Yarı saydam beyaz bisiklet + sürücü silueti
export class GhostPlayer {
  constructor(scene) {
    const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.38, depthWrite: false });
    const g = this.group = new THREE.Group();
    for (const x of [-0.56, 0.6]) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 20), mat); w.position.set(x, -0.4, 0); g.add(w);
    }
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.08), mat); frame.position.set(0.02, -0.1, 0); frame.rotation.z = 0.2; g.add(frame);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.62, 0.45), mat); body.position.set(-0.12, 0.82, 0); body.rotation.z = -0.3; g.add(body);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.38, 14), mat); head.position.set(0.08, 1.32, 0); g.add(head);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.7, 0.18), mat); leg.position.set(-0.1, 0.12, 0); leg.rotation.z = 0.4; g.add(leg);
    g.visible = false; g.renderOrder = 3;
    scene.add(g);
    this.scene = scene; this.data = null;
  }
  set(entry) { this.data = entry?.data || null; this.group.visible = false; }
  update(t) {
    const d = this.data, g = this.group;
    if (!d || t < 0) { g.visible = false; return; }
    const f = t * HZ, i = Math.floor(f), n = d.length / 3;
    if (i >= n - 1) { g.visible = false; return; }
    const k = f - i, a = i * 3, b = a + 3;
    g.visible = true;
    g.position.set((d[a] + (d[b] - d[a]) * k) / 50, (d[a + 1] + (d[b + 1] - d[a + 1]) * k) / 50, -0.35);
    g.rotation.z = (d[a + 2] + (d[b + 2] - d[a + 2]) * k) / 100;
  }
  dispose() { this.scene.remove(this.group); this.group.traverse(o => o.geometry?.dispose()); }
}
