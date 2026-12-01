// Bisiklet fiziği (planck.js — Box2D): şasi + iki tekerlek + sert yaylı WheelJoint.
// Moto-Kabus motor fiziğinden uyarlandı: daha düşük hız, zıplama (obby için şart), çocuk dostu denge yardımı.
// Tekerlek çapı, hız, tork, zıplama, lastik tutuşu ve süspansiyon bisiklet modeline göre değişir (bikes.js).
import * as THREE from 'three';
import { GROUND } from './models.js';
import { makeBikeVisual, BIKES } from './bikes.js';

const pl = window.planck;
const Vec2 = pl.Vec2;

export const TUNE = {
  maxW: 30,          // arka teker açısal hız sınırı (rad/s) → ~10.8 m/s
  torque: 5.2,
  brake: 9,
  reverseW: 9,
  jumpV: 8.6,        // zıplama dikey hızı (m/s)
  coyote: 0.12,      // yerden ayrıldıktan sonra hâlâ zıplanabilen süre
  airAcc: 16,        // havada dönüş ivmesi (rad/s²)
  airMax: 5.5,
  groundTorque: 3.2,
  assist: 6,         // havada kendini toparlama gücü
  airPush: 9,        // havada yatay hızlanma (m/s²)
  airSpeed: 7,       // havada bu hıza kadar itilir
};

export class Bike {
  // vis: yeniden doğuşta aynı 3B model tekrar kullanılır (GPU'da yeni geometri üretilmez)
  constructor(world, scene, x, y, hooks = {}, vis = null, def = BIKES[0], outfit = null) {
    this.world = world; this.scene = scene; this.hooks = hooks;
    this.def = def;
    this.tune = { ...TUNE, ...def.phys };
    if (vis && (vis.def.id !== def.id || vis.outfit !== outfit)) { vis.dispose(scene); vis = null; }
    this.crashed = false; this.finished = false; this.grace = 0.4;
    this.lean = 0; this.leanVis = 0; this.crank = 0;
    this.air = 0; this.grounded = true; this.sinceGround = 0; this.jumpHeld = true;
    this.upsideT = 0;
    this._build(x, y);
    this.vis = vis || makeBikeVisual(def, outfit);
    if (vis) {
      this.scene.remove(vis.rider);
      vis.chassis.add(vis.rider);
      vis.rider.position.set(0, 0, 0); vis.rider.rotation.set(0, 0, 0);
    }
    scene.add(this.vis.chassis, this.vis.rear, this.vis.front);
    this.prev = this._state(); this.cur = this._state();
    this.flyer = null;
  }

  _build(x, y) {
    const w = this.world;
    const ud = (part) => ({ type: 'bike', part, bike: this });
    const c = this.chassis = w.createBody({ type: 'dynamic', position: Vec2(x, y), angularDamping: 0.6, bullet: true });
    c.createFixture(pl.Box(0.5, 0.16, Vec2(0, 0.02)), { density: 2.0, friction: 0.3, filterGroupIndex: -1, userData: ud('chassis') });
    c.createFixture(pl.Circle(Vec2(0.05, 1.3), 0.2), { density: 0.5, isSensor: true, filterGroupIndex: -1, userData: ud('head') });
    const P = this.def.phys, wy = GROUND + P.R;
    const mk = (px) => {
      const b = w.createBody({ type: 'dynamic', position: Vec2(x + px, y + wy), angularDamping: 0.05, bullet: true });
      b.createFixture(pl.Circle(P.R), { density: 1.0, friction: P.grip, restitution: 0.0, filterGroupIndex: -1, userData: ud('wheel') });
      return b;
    };
    this.rw = mk(P.rearX); this.fw = mk(P.frontX);
    const jd = { enableMotor: true, motorSpeed: 0, maxMotorTorque: 0.2, frequencyHz: P.hz, dampingRatio: 0.85 };
    this.rj = w.createJoint(pl.WheelJoint(jd, c, this.rw, this.rw.getPosition(), Vec2(0, 1)));
    const fa = Vec2(-0.15, 1); fa.normalize();
    this.fj = w.createJoint(pl.WheelJoint({ ...jd, enableMotor: false }, c, this.fw, this.fw.getPosition(), fa));
  }

  _state() {
    const c = this.chassis.getPosition(), r = this.rw.getPosition(), f = this.fw.getPosition();
    return { cx: c.x, cy: c.y, ca: this.chassis.getAngle(), rx: r.x, ry: r.y, ra: this.rw.getAngle(), fx: f.x, fy: f.y, fa: this.fw.getAngle() };
  }
  get pos() { return this.chassis.getPosition(); }
  get vel() { return this.chassis.getLinearVelocity(); }
  bodies() { return [this.chassis, this.rw, this.fw]; }

  touching(b) {
    for (let ce = b.getContactList(); ce; ce = ce.next) {
      const ct = ce.contact;
      if (!ct.isTouching()) continue;
      const other = ct.getFixtureA().getBody() === b ? ct.getFixtureB() : ct.getFixtureA();
      if (other.isSensor()) continue;
      return true;
    }
    return false;
  }

  control(inp, dt) {
    const rj = this.rj, fj = this.fj;
    if (this.crashed || this.finished) {
      rj.enableMotor(true); rj.setMotorSpeed(0); rj.setMaxMotorTorque(this.finished ? 8 : 0.1);
      fj.enableMotor(this.finished); fj.setMotorSpeed(0); fj.setMaxMotorTorque(8);
      return;
    }
    const rw = this.rw.getAngularVelocity();
    if (inp.right) {
      rj.enableMotor(true); rj.setMotorSpeed(-this.tune.maxW); rj.setMaxMotorTorque(this.tune.torque);
      fj.enableMotor(false);
    } else if (inp.left) {
      if (rw < -2.5) { // ileri giderken sol = fren
        rj.enableMotor(true); rj.setMotorSpeed(0); rj.setMaxMotorTorque(this.tune.brake);
        fj.enableMotor(true); fj.setMotorSpeed(0); fj.setMaxMotorTorque(this.tune.brake * 0.5);
      } else {
        rj.enableMotor(true); rj.setMotorSpeed(this.tune.reverseW); rj.setMaxMotorTorque(this.tune.torque * 0.7);
        fj.enableMotor(false);
      }
    } else {
      // pedal bırakılınca hafif fren: çocuklar çizim yaparken bisiklet boşluğa kaymasın
      rj.enableMotor(true); rj.setMotorSpeed(0); rj.setMaxMotorTorque(this.grounded ? 1.6 : 0.05);
      fj.enableMotor(false);
    }

    const c = this.chassis;
    // Zıplama: kenar tetiklemeli + "coyote time"
    const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if (inp.jump && !this.jumpHeld && this.sinceGround < this.tune.coyote) {
      const up = this.tune.jumpV;
      for (const b of this.bodies()) {
        const v = b.getLinearVelocity();
        // duvara dayanmışken bile basamağa çıkabilsin: pedal yönünde en az 3.5 m/s itiş
        const vx = dir > 0 ? Math.max(v.x, 3.5) : dir < 0 ? Math.min(v.x, -3.5) : v.x;
        b.setLinearVelocity(Vec2(vx, Math.max(v.y, 0) + up));
      }
      this.sinceGround = 99;
      this.hooks.onJump?.();
    }
    this.jumpHeld = !!inp.jump;

    const lean = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    this.lean = lean;
    const a = c.getAngle();
    if (!this.grounded) {
      // Havada pedal tuşları takla attırmaz (motor oyunundan farkı): bisiklet kendini düz konuma toparlar.
      // İsteğe bağlı hafif eğme: S / ↓ burnu kaldırır.
      let w = c.getAngularVelocity();
      if (inp.tiltBack) w += this.tune.airAcc * 0.5 * dt;
      const d = Math.atan2(Math.sin(-a), Math.cos(-a));
      if (!inp.tiltBack) w += (d * this.tune.assist - w * 2.2) * dt * 3;
      if (!Number.isFinite(w)) w = 0;
      c.setAngularVelocity(Math.max(-this.tune.airMax, Math.min(this.tune.airMax, w)));
      // platform oyunu hissi: havada pedal yönüne hafif hızlanma (hız sınırına kadar)
      if (dir) {
        for (const b of this.bodies()) {
          const v = b.getLinearVelocity();
          if (v.x * dir < this.tune.airSpeed) b.setLinearVelocity(Vec2(v.x + dir * this.tune.airPush * dt, v.y));
        }
      }
    } else if (Math.abs(a) > 0.75) {
      // yerde devrilmek üzereyse (öne ya da arkaya) güçlü doğrultma + dönüş sönümü
      const over = Math.abs(a) - 0.75;
      c.applyTorque(-Math.sign(a) * over * 60, true);
      const w = c.getAngularVelocity();
      if (Math.sign(w) === Math.sign(a)) c.setAngularVelocity(w * (1 - Math.min(1, dt * 12)));
    }
  }

  pre() { this.prev = this.cur; }

  post(dt) {
    if (this.grace > 0) this.grace -= dt;
    this.cur = this._state();
    const g = this.touching(this.rw) || this.touching(this.fw);
    this.grounded = g;
    if (g) {
      if (this.air > 0.35 && !this.crashed) this.hooks.onLand?.(Math.min(1, this.air / 1.2));   // iniş sesi
      this.sinceGround = 0; this.air = 0;
    } else { this.sinceGround += dt; this.air += dt; }
    // pedal krankı arka tekerle birlikte döner (vites oranı)
    this.crank -= (this.cur.ra - this.prev.ra) * 0.55;
    // ters dönüp kafa üstü kalırsa kaza
    const a = this.chassis.getAngle();
    const upside = Math.cos(a) < -0.2;
    this.upsideT = upside && (g || this.headTouching()) ? this.upsideT + dt : 0;
    if (this.upsideT > 0.25) this.crash('flip');
  }

  headTouching() {
    for (let ce = this.chassis.getContactList(); ce; ce = ce.next) {
      const ct = ce.contact;
      if (!ct.isTouching()) continue;
      const fa = ct.getFixtureA(), fb = ct.getFixtureB();
      const mine = fa.getBody() === this.chassis ? fa : fb, other = mine === fa ? fb : fa;
      if (mine.getUserData()?.part === 'head' && !other.isSensor() && !other.getUserData()?.nohead) return true;
    }
    return false;
  }

  crash(reason) {
    if (this.crashed || this.finished || this.grace > 0) return false;
    this.crashed = true;
    // Sürücü görsel olarak fırlar (fizik gövdesi gerekmez; ölüm modalı hemen gelir)
    const r = this.vis.rider;
    const wp = new THREE.Vector3(); r.getWorldPosition(wp);
    const v = this.vel;
    this.vis.chassis.remove(r);
    r.position.copy(wp); r.rotation.set(0, 0, this.chassis.getAngle());
    this.scene.add(r);
    this.flyer = { vx: v.x * 0.5 - 1.5, vy: 7, w: 7 * (Math.random() < 0.5 ? -1 : 1) };
    this.hooks.onCrash?.(reason);
    return true;
  }

  render(alpha, t, dt, aim) {
    const p = this.prev, c = this.cur, L = (a, b) => a + (b - a) * alpha;
    const v = this.vis;
    const cx = L(p.cx, c.cx), cy = L(p.cy, c.cy), ca = L(p.ca, c.ca);
    v.chassis.position.set(cx, cy, 0); v.chassis.rotation.z = ca;
    const rx = L(p.rx, c.rx), ry = L(p.ry, c.ry), fx = L(p.fx, c.fx), fy = L(p.fy, c.fy);
    v.rear.position.set(rx, ry, 0); v.rear.rotation.z = L(p.ra, c.ra);
    v.front.position.set(fx, fy, 0); v.front.rotation.z = L(p.fa, c.fa);
    const cs = Math.cos(-ca), sn = Math.sin(-ca);
    v.setFront((fx - cx) * cs - (fy - cy) * sn, (fx - cx) * sn + (fy - cy) * cs);
    v.setCrank(this.crank);
    const target = this.crashed ? 0 : (this.grounded ? this.lean * 0.5 : 0);
    this.leanVis += (target - this.leanVis) * Math.min(1, dt * 8);
    if (this.flyer) {
      const f = this.flyer;
      f.vy -= 18 * dt;
      v.rider.position.x += f.vx * dt; v.rider.position.y += f.vy * dt; v.rider.rotation.z += f.w * dt;
      v.rider.userData.update(this.crank, 0, null, t, dt);
    } else {
      // nişan yönünü şasi yereline çevir
      let la = null;
      if (aim) {
        const dx = aim.x - cx, dy = aim.y - (cy + 1.0);
        la = { x: dx * cs - dy * sn, y: dx * sn + dy * cs };
      }
      v.rider.userData.update(this.crank, this.leanVis, la, t, dt);
    }
  }

  destroy() {
    for (const b of this.bodies()) this.world.destroyBody(b);
    this.scene.remove(this.vis.chassis, this.vis.rear, this.vis.front, this.vis.rider);
  }
}
