// Bisiklet Marketi vitrini: ayrı bir 3B sahne — renkli podyum üzerinde yavaşça dönen, pedal çeviren bisiklet.
// Oyun sahnesi market açıkken çizilmez; aynı renderer bu sahneyi çizer.
import * as THREE from 'three';
import { makeBikeVisual } from './bikes.js';
import { GROUND } from './models.js';
import { FX } from './backdrop.js';

export class Showroom {
  constructor() {
    const s = this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
    // arka plan: dikey renk geçişli kubbe + ışık huzmeleri
    const bg = new THREE.Mesh(new THREE.SphereGeometry(80, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform float t; varying vec3 vP;
        void main(){
          vec3 d = normalize(vP);
          // doğrusal renk uzayında: ekranda altta sıcak turuncu, üstte doygun mavi görünür
          vec3 c = mix(vec3(1.0, 0.42, 0.12), vec3(0.04, 0.28, 1.0), smoothstep(-0.1, 0.55, d.y));
          float a = atan(d.x, -d.z);
          float rays = pow(abs(sin(a * 9.0 + t * 0.2)), 18.0) * smoothstep(-0.1, 0.5, d.y) * 0.25;
          c += vec3(1.0, 0.95, 0.8) * rays;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    this.bgMat = bg.material; s.add(bg);
    s.add(new THREE.HemisphereLight('#ffffff', '#ffd9a8', 1.6));
    const key = new THREE.DirectionalLight('#ffffff', 2.2);
    key.position.set(-3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 20 });
    s.add(key);
    // podyum: katlı, renkli şeritli
    const pod = new THREE.Group(); s.add(pod);
    const layers = [['#ffffff', 2.5, 0.28], ['#ff4fa8', 2.35, 0.1], ['#ffd21a', 2.2, 0.12], ['#27c8ff', 2.05, 0.1]];
    let y = -0.2;
    for (const [c, r, h] of layers) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48), new THREE.MeshLambertMaterial({ color: c }));
      m.position.y = y - h / 2; m.receiveShadow = true; pod.add(m); y -= h;
    }
    const top = new THREE.Mesh(new THREE.CircleGeometry(2.45, 48), new THREE.MeshLambertMaterial({ color: '#f4f7fb' }));
    top.rotation.x = -Math.PI / 2; top.position.y = -0.195; top.receiveShadow = true; pod.add(top);
    // etrafta süzülen renkli küpler
    this.cubes = [];
    const cols = ['#ff4fa8', '#ffd21a', '#27c8ff', '#3fd84a', '#9c5cff', '#ff9a1f'];
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), new THREE.MeshLambertMaterial({ color: cols[i % cols.length] }));
      m.userData = { a: i / 14 * Math.PI * 2, r: 3.6 + (i % 3) * 0.8, y: 0.4 + (i % 4) * 0.7, sp: 0.2 + (i % 5) * 0.05 };
      s.add(m); this.cubes.push(m);
    }
    this.turn = new THREE.Group(); s.add(this.turn);
    this.vis = null; this.t = 0; this.crank = 0; this.spin = 0;
    this.fx = new FX(s, 300);
    this.ribbon = new THREE.Group(); s.add(this.ribbon);
    this.trail = null; this.emitT = 0;
  }

  // Kalem önizlemesi: podyumun önünde dalgalı örnek çizgi
  _ribbon(pen) {
    for (const m of this.ribbon.children) { m.geometry.dispose(); m.material.dispose(); }
    this.ribbon.clear();
    if (!pen) return;
    const n = 22;
    for (let i = 0; i < n; i++) {
      const x0 = -2.3 + i * 0.22, x1 = x0 + 0.22, y = (x) => -0.1 + Math.sin(x * 1.6) * 0.18;
      const col = pen.rainbow ? new THREE.Color().setHSL(i / n, 0.95, 0.55) : new THREE.Color(pen.front);
      const mat = new THREE.MeshLambertMaterial({ color: col, emissive: pen.glow ? '#1fd8ff' : '#000000', emissiveIntensity: pen.glow ? 0.6 : 0, transparent: pen.id === 'jelly', opacity: pen.id === 'jelly' ? 0.85 : 1 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.16, 0.9), mat);
      m.position.set((x0 + x1) / 2, (y(x0) + y(x1)) / 2 - 0.05, 2.1); m.rotation.z = Math.atan2(y(x1) - y(x0), 0.22);
      this.ribbon.add(m);
    }
  }

  // extras: { pen, trail } — kalem sekmesinde örnek çizgi, iz sekmesinde parçacıklar gösterilir
  show(def, outfit = null, extras = {}) {
    if (this.vis) { this.vis.dispose(this.turn); }
    this._ribbon(extras.pen || null);
    this.trail = extras.trail && extras.trail.colors ? extras.trail : null;
    this.fx.clear();
    const v = this.vis = makeBikeVisual(def, outfit);
    const lift = -GROUND - 0.2;                     // tekerlekler podyumun üstüne otursun
    v.chassis.position.set(0, lift, 0);
    const wy = lift + GROUND + def.phys.R;
    v.rear.position.set(def.phys.rearX, wy, 0); v.front.position.set(def.phys.frontX, wy, 0);
    v.setFront(def.phys.frontX, GROUND + def.phys.R);
    this.turn.add(v.chassis, v.rear, v.front);
    this.spin = 1;                                   // yeni bisiklette küçük bir dönüş animasyonu
  }

  // portrait: dar/dokunmatik ekranda panel altta → bisiklet üst yarıda
  render(renderer, dt, w, h, portrait) {
    this.t += dt; this.crank += dt * 5;
    this.bgMat.uniforms.t.value = this.t;
    this.spin = Math.max(0, this.spin - dt * 1.6);
    this.turn.rotation.y = -0.35 + Math.sin(this.t * 0.45) * 0.45 + this.spin * this.spin * Math.PI * 2;
    if (this.vis) {
      this.vis.setCrank(this.crank);
      this.vis.rear.rotation.z = this.vis.front.rotation.z = -this.crank * 1.6;
      this.vis.rider.userData.update(this.crank, 0, null, this.t, dt);
    }
    if (this.trail && this.vis) {
      this.emitT -= dt;
      while (this.emitT < 0) {
        this.emitT += 0.03;
        const tr = this.trail, p = new THREE.Vector3();
        this.vis.rear.getWorldPosition(p);
        this.fx.emit(p.x + (Math.random() - 0.5) * 0.3, p.y - 0.2, p.z, (Math.random() - 0.5) * 1.5 - Math.cos(this.turn.rotation.y) * 1.5, tr.rise * (0.5 + Math.random()), Math.sin(this.turn.rotation.y) * 1.5,
          { life: 0.9, size: tr.size * 1.2, color: tr.colors[(Math.random() * tr.colors.length) | 0], grav: tr.kind === 1 ? 3 : -0.5, kind: tr.kind });
      }
    }
    this.fx.update(dt);
    for (const c of this.cubes) {
      const u = c.userData, a = u.a + this.t * u.sp;
      // küpler hep bisikletin arkasında süzülür (önünü kapatmaz)
      c.position.set(Math.cos(a) * u.r, u.y + Math.sin(this.t * 1.5 + u.a) * 0.2, Math.sin(a) * u.r * 0.35 - 3.2);
      c.rotation.set(this.t * 0.7 + u.a, this.t * 0.5, 0);
    }
    const cam = this.camera;
    cam.aspect = w / h;
    // dar/dikey ekranda yatay görüş daralır → kamerayı geri çek ki bisiklet taşmasın
    const aspect = w / h;
    const zoomOut = portrait && aspect >= 1 ? 1.3 : 1;   // yatay telefonda panel alt yarıyı kaplar → bisiklet küçülür
    cam.position.set(0, 1.9, (portrait ? 10.5 : 8.6) * zoomOut * Math.max(1, (portrait ? 0.95 : 1.2) / aspect));
    cam.lookAt(0, 0.95, 0);
    // bisikleti panelin boş kalan tarafına kaydır
    if (portrait) cam.setViewOffset(w, h, 0, h * (aspect < 1 ? 0.2 : 0.2), w, h);
    else cam.setViewOffset(w, h, w * 0.22, 0, w, h);
    cam.updateProjectionMatrix();
    renderer.render(this.scene, cam);
  }
}
