/* Elian : déplacements, vol en dragon, vie, caméra à la troisième personne. */
import * as THREE from 'three';
import { Person } from './rig.js';
import { height, normal, waterLevel, solidWater } from '../world/terrain.js';
import { lavaD, zoneAt } from '../logic/world.js';
import { clamp, damp, dampA, angDiff, hypot2, lerp } from '../logic/util.js';
import { EL, DRAGON, BREATH, spellDamage } from '../logic/spells.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), n3 = V(), t3 = V(), MID = V(0, 0.95, 0), qF = new THREE.Quaternion(), FLIP = 0.58;
export class Player {
  constructor(G) { this.G = G; this.pos = V(96, 20, 520); this.vel = V(); this.yaw = 2.6; this.cy = 2.6; this.cp = 0.18; this.hp = 200; this.max = 200; this.r = 0.38; this.h = 1.75; this.ground = true; this.mv = null; this.mt = 0; this.inv = 0; this.shield = null; this.st = {}; this.dead = false; this.cam = V(); this.cd = 5.2; this.shake = 0; this.lockT = null; this.fallY = 0; this.last = V(96, 20, 520); this.aim = V(); this.aimDir = V(0, 0, 1); }
  async init() {
    this.rig = await Person.make('m_adventurer', { h: 1.78, drop: (o) => /backpack/i.test(o.name + (o.parent?.name || '')) }); this.G.scene.add(this.rig.root);
    const st = new THREE.Group(), wood = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.02, 1.7, 6), new THREE.MeshLambertMaterial({ color: '#6b4a2e' })), tip = this.tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.085), new THREE.MeshLambertMaterial({ color: '#cfe3df', emissive: '#7fb0a8', emissiveIntensity: 0.5 })); wood.position.y = 0.15; tip.position.y = 1.06; for (let i = 0; i < 3; i++) { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.26, 4), wood.material); g.position.set(Math.cos(i * 2.09) * 0.07, 1.02, Math.sin(i * 2.09) * 0.07); g.rotation.set(Math.sin(i * 2.09) * 0.35, 0, -Math.cos(i * 2.09) * -0.35); st.add(g); } st.add(wood, tip); st.traverse((o) => { o.castShadow = true; o.userData.noLod = true; }); this.staff = st; this.G.scene.add(st);
  }
  get eye() { return t3.set(this.pos.x, this.pos.y + 1.35, this.pos.z); }
  floor(x = this.pos.x, z = this.pos.z, y = this.pos.y) {
    let h = height(x, z), s = this.G.solids.floor(x, z, y); const w = waterLevel(x, z), g = this.G.grid.peek(Math.floor(x / 2), Math.floor(z / 2)); this.onIce = false;
    const wa = h < w && solidWater(g, x, z); if (wa) h = w + 0.06; if (g ? g.s === 'gele' && (g.b !== 'gele' || wa) : wa) this.onIce = h > s; return Math.max(h, s);
  }
  /* bruit des pas selon le sol */
  sol(wet) { const p = this.pos, z = zoneAt(p.x, p.z).id; return wet ? 'eau' : p.y > height(p.x, p.z) + 0.15 && !this.onIce ? 'dalle' : z === 'glacier' || this.onIce || this.G.sky.snow > 0.5 ? 'neige' : z === 'canyons' || z === 'volcan' || z === 'oeil' ? 'dalle' : 'herbe'; }
  hurt(d, from, kind) {
    if (this.dead || this.inv > 0 || this.G.god || this.G.cine) return 0; const S = this.shield; if (S && S.absorb > 0) { const a = Math.min(S.absorb, d); S.absorb -= a; d -= a; this.G.fx.ring(this.eye, 1.6, 0.25, S.rgb); if (S.absorb <= 0) this.G.cast.dropShield(); if (d <= 0) return 0; }
    d *= this.G.runeMul?.('armure') ?? 1; this.hp -= d; this.hurtT = 0.4; this.rig.play('hit'); this.G.audio.play('hurt'); this.G.ui.hurt(d); this.shake = Math.max(this.shake, Math.min(0.5, d / 40)); if (from) { n3.set(this.pos.x - from.x, 0, this.pos.z - from.z).normalize(); this.vel.addScaledVector(n3, Math.min(9, d * 0.5)); }
    if (this.hp <= 0) this.die(kind); return d;
  }
  die() { if (this.dead) return; this.G.caster.land(); this.hp = 0; this.dead = true; this.mv = null; this.rig.act = null; this.rig.play('dead'); this.G.onDeath(); }
  heal(v) { this.hp = Math.min(this.max, this.hp + v); }
  tp(x, z, y) { this.G.caster?.land(); this.yaw = this.cy; this.pos.set(x, y ?? this.floor(x, z, 999) + 0.1, z); if (y === undefined) this.pos.y = Math.max(height(x, z), waterLevel(x, z) - 1) + 0.1; this.vel.set(0, 0, 0); this.mv = null; this.fallY = this.pos.y; this.G.snap = true; }
  /* devient le dragon de l'élément : vol libre vers le regard, jusqu'à undragon() (appelé par Caster.land) */
  move(el) {
    const G = this.G; this.mv = 'dragon'; this.flip = this.lockT = null; this.ground = false; this.vel.y = Math.max(this.vel.y, 7); this.inv = Math.max(this.inv, 0.4); this.touched = new Map(); this.tk = 0; G.stats.moves = (G.stats.moves || 0) + 1;
    G.dragon.start(el, this.pos, this.yaw = this.cy); G.audio.play('dragon'); G.audio.big(el, 0.6); G.cast.show.step(el, this.pos); G.fx.burst(this.eye, el, 30, 8); G.fx.light(this.eye, el, 70, 0.4);
  }
  undragon() {
    if (this.mv !== 'dragon') return; const G = this.G, el = G.dragon.el; this.mv = null; this.mt = 0; this.soft = true; this.fallY = this.pos.y; this.vel.multiplyScalar(0.45); this.vel.y = clamp(this.vel.y, 0, 5); G.dragon.stop(); G.fx.burst(this.eye, el, 34, 7); G.fx.ring(this.eye, 3, 0.35, EL[el].rgb); G.audio.play('flip'); G.audio.el(el, 0.7);
  }
  /* une image de vol */
  soar(dt, I) {
    const G = this.G, c = G.caster, p = this.pos, v = this.vel, el = c.fly.el, cp = this.cp - 0.2, k = I.ay < -0.3 ? 0.45 : 1, s = DRAGON.v * (el === 'V' ? 1.25 : 1) * k, r = 0.8; n3.set(Math.sin(this.cy) * Math.cos(cp), -Math.sin(cp), Math.cos(this.cy) * Math.cos(cp)).multiplyScalar(s);
    v.x = damp(v.x, n3.x + Math.cos(this.cy) * -I.ax * 9, 3.6, dt); v.z = damp(v.z, n3.z + Math.sin(this.cy) * I.ax * 9, 3.6, dt); v.y = damp(v.y, n3.y, 3.6, dt); const top = (x, z) => Math.max(height(x, z), waterLevel(x, z));
    const N = Math.max(1, Math.ceil(v.length() * dt / 0.4)); for (let i = 0; i < N; i++) { const ox = p.x, oz = p.z; p.x += v.x * dt / N; p.z += v.z * dt / N; G.solids.push(p, r, p.y, this.h, 0.1); const h = top(p.x, p.z) + 1.1; if (h - p.y > 1.4) { p.x = ox; p.z = oz; v.x *= 0.6; v.z *= 0.6; v.y = Math.max(v.y, 13); /* paroi : il la remonte */ } else if (p.y < h) { p.y = h; v.y = Math.max(v.y, 1); } const y = p.y + v.y * dt / N; if (G.solids.at(p.x, y + (v.y > 0 ? this.h : 0), p.z, r - 0.02)) v.y = 0; else p.y = y; }
    const o = hypot2(p.x, p.z); if (o > 1120) { p.x *= 1120 / o; p.z *= 1120 / o; } const alt = p.y - top(p.x, p.z) - DRAGON.haut; if (alt > 0) { v.y = Math.min(v.y, -alt); p.y -= alt * Math.min(1, dt * 3); } this.ground = false; this.swim = false;
    const far = Math.atan2(v.x, v.z), turn = angDiff(this.yaw, far); this.yaw = dampA(this.yaw, far, 12, dt); this.rig.root.position.copy(p); this.rig.root.visible = this.staff.visible = false; const fire = I.down.fire; G.dragon.update(dt, p, v, turn, fire); this.tipW = (this.tipW || V()).copy(G.dragon.mouth);
    for (const [m, t] of this.touched) if (t < G.time) this.touched.delete(m); const m = G.mastery(el);
    if ((this.tk -= dt) < 0) { this.tk = 0.1; for (const q of G.cast.area(p.x, p.y + 0.6, p.z, 2.3, el, spellDamage({ n: 1, k: DRAGON.touch }, 0, m), 'moi', { safe: 1, mute: 1, push: 9, lift: 5, skip: new Set(this.touched.keys()) })) { this.touched.set(q, G.time + 0.7); G.fx.burst(q.mid, el, 14, 6); G.audio.el(el, 0.6); this.shake = Math.max(this.shake, 0.3); } if (p.y < top(p.x, p.z) + 2.6) G.cast.cells(p.x, p.z, 1.4, el, 1, 0.2); }
    if (fire) { G.xp[el] = (G.xp[el] || 0) + dt; G.cast.hold(BREATH[el], dt); }
  }
  update(dt, I) {
    const G = this.G, c = G.caster, p = this.pos, v = this.vel; this.inv = Math.max(0, this.inv - dt); this.hurtT = Math.max(0, (this.hurtT || 0) - dt); for (const k in this.st) this.st[k] = Math.max(0, this.st[k] - dt);
    if (this.mv === 'dragon') { if (G.busy) G.caster.land(); else { this.soar(dt, I); return; } }
    const fx = Math.sin(this.cy), fz = Math.cos(this.cy), w = V(fx * I.ay - fz * I.ax, 0, fz * I.ay + fx * I.ax); if (w.lengthSq() > 1) w.normalize(); if (this.dead || G.busy) w.set(0, 0, 0);
    const stun = this.st.stun > 0 || this.st.frozen > 0, run = I.down.run, wl = waterLevel(p.x, p.z), gh = height(p.x, p.z); let mode = 'idle'; if (stun) w.set(0, 0, 0);
    const cell = G.grid.peek(Math.floor(p.x / 2), Math.floor(p.z / 2)), low = p.y < gh + 0.5; if (!run || w.lengthSq() < 0.01 || this.swim || stun || c.holding || G.mobs.near(45)) this.rt = 0; else this.rt = Math.min(1, (this.rt || 0) + dt / 1.5); /* course lancée, hors combat */ let sp = run ? 9.2 + 8.8 * this.rt : 5; if (cell && low && cell.s === 'boue') sp *= 0.45; if (this.st.root > 0) sp *= 0.3; if (this.st.slow > 0) sp *= 0.6; if (c.holding) sp = Math.min(sp, 4);
    const fl = this.floor(), wet = fl < wl - 0.05; void fl; this.swim = wet && p.y < wl - 1.0 ;
    if (!this.dead && !G.busy && !stun) {
      const sd = (I.hit.dodgeR ? 1 : 0) - (I.hit.dodgeL ? 1 : 0); if ((I.hit.dodge || sd) && this.mt <= 0 && !(this.dc > 0)) { const d = sd ? V(-fz * sd, 0, fx * sd) : w.lengthSq() > 0.01 ? w : V(-fx, 0, -fz); v.x = d.x * 15; v.z = d.z * 15; this.inv = 0.38; this.dc = 0.75; this.mv = 'dodge'; this.mt = 0.24; G.audio.play('dodge'); G.fx.dust(p, 6); }
      /* deux fois Espace avec une direction : salto dans cette direction, une fois par saut */
      if (I.hit.jump) { const two = G.time - (this.jt ?? -9) < 0.35; this.jt = G.time; if (two && w.lengthSq() > 0.01 && !this.ground && !this.swim && !this.flipped && this.mt <= 0 && !(this.dc > 0) && !(this.st.root > 0)) { const d = w.clone().normalize(); v.set(d.x * 12.5, 5.6, d.z * 12.5); this.inv = 0.5; this.dc = 0.75; this.mv = 'dodge'; this.mt = FLIP; this.flip = { ax: V(d.z, 0, -d.x), t: 0 }; this.flipped = true; G.audio.play('flip'); G.cast.show.step(c.els.at(-1) || 'V', p); } }
      if (I.hit.jump && (this.ground || this.swim)) { v.y = this.swim ? 7 : 8.2; this.ground = false; this.mv = null; G.audio.play('jump'); }
    } this.dc = Math.max(0, (this.dc || 0) - dt);
    this.mt -= dt; if (this.mt <= 0 && this.mv) this.mv = null; let grav = 21;
    if (this.mv === 'dodge') grav = 21;
    else { const a = this.ground ? (this.onIce ? 1.6 : 13) : this.swim ? 3 : 3.2; const s = this.swim ? 3.6  : sp; v.x = damp(v.x, w.x * s, a, dt); v.z = damp(v.z, w.z * s, a, dt); }
    if (this.swim) { v.y = damp(v.y, (wl - 1.12 - p.y) * 5, 6, dt); grav = 0; mode = 'swim'; this.st.wet = 4; } v.y -= grav * dt; v.y = Math.max(v.y, -45);
    const s0 = normal(p.x, p.z, n3), slope = Math.sqrt(1 - s0.y * s0.y) / s0.y; // pente trop raide : on glisse
    if (this.ground && low && slope > 1.45 && !G.solids.near(p.x, p.z).some((s) => G.solids.inside(s, p.x, p.z) && Math.abs(s.y1 - p.y) < 0.6)) { v.x += s0.x * 34 * dt; v.z += s0.z * 34 * dt; }
    const N = Math.max(1, Math.ceil(hypot2(v.x, v.z) * dt / 0.35)); for (let i = 0; i < N; i++) { const ox = p.x, oz = p.z; p.x += v.x * dt / N; p.z += v.z * dt / N; G.solids.push(p, this.r, p.y, this.h); const h1 = height(p.x, p.z), h0 = height(ox, oz); if (h1 - Math.max(p.y, h0) > 0.55 && (h1 - h0) / (hypot2(p.x - ox, p.z - oz) + 1e-3) > 2.1) { p.x = ox; p.z = oz; v.x *= 0.5; v.z *= 0.5; break; } if (hypot2(p.x, p.z) > 1120) { const k = 1120 / hypot2(p.x, p.z); p.x *= k; p.z *= k; } }
    p.y += v.y * dt; const f = this.floor(); if (this.ground && !this.swim && v.y <= 0 && p.y > f && p.y - f < 0.5) p.y = f;
    if (p.y <= f + 0.01) { if (!this.ground) { const d = -v.y; if (d > 23 && !wet && !this.soft) this.hurt((d - 23) * 4.5, null, 'chute'); if (d > 9) { G.fx.dust(p, 8); G.audio.play('land'); } } p.y = f; if (v.y < 0) v.y = 0; this.ground = true; this.flipped = this.soft = false; this.fallY = p.y; } else if (p.y > f + 0.12) this.ground = false; if (this.swim) this.ground = this.soft = false;
    if (this.ground && !wet && lavaD(p.x, p.z) > 6 && !cell) this.last.copy(p);
    // le sol agit : feu, lave, charge
    if (low || this.swim) { const base = lavaD(p.x, p.z) < 4 && (!cell || cell.s === 'lave'), s = cell ? cell.s : base ? 'lave' : ''; if (s === 'lave' || base) { this.lt = (this.lt || 0) - dt; if (this.lt <= 0) { this.lt = 0.5; this.hurt(12, null, 'lave'); if (this.ground && !this.dead) v.y = 7; } } else if (s === 'feu') { this.lt = (this.lt || 0) - dt; if (this.lt <= 0) { this.lt = 0.5; this.hurt(3.5, null, 'feu'); } } if (cell && cell.chg > 0 && !(this.zap > 0)) { this.zap = 1.2; this.hurt(8 * cell.chg, null, 'foudre'); this.st.stun = 0.35; } } this.zap = Math.max(0, (this.zap || 0) - dt);
    if (this.dead) mode = 'idle'; else if (mode === 'idle') { const q = hypot2(v.x, v.z); mode = !this.ground ? 'air' : q > 6 ? 'run' : q > 0.6 ? 'walk' : 'idle'; if (q > 0.6 && this.ground) { this.foot = (this.foot || 0) + q * dt; if (this.foot > 2.1) { this.foot = 0; G.audio.play('step', wet ? 0.5 : 0.25, { sol: this.sol(wet) }); if (q > 6) G.fx.dust(p, 2, 0.7); if (this.rt > 0.6) G.fx.one('V', p.x, p.y + 0.6, p.z, 1.3); } } }
    const q = hypot2(v.x, v.z), casting = c.holding || this.rig.act === 'cast' || this.rig.act === 'big'; if (this.flip) this.yaw = dampA(this.yaw, this.cy, 22, dt); else if (casting || this.lockT) this.yaw = dampA(this.yaw, Math.atan2(this.aimDir.x, this.aimDir.z), 16, dt); else if (q > 0.6) this.yaw = dampA(this.yaw, Math.atan2(v.x, v.z), 11, dt);
    const r = this.rig; r.root.position.copy(p); r.root.rotation.set(0, this.yaw, 0); const F = this.flip;
    if (F) { F.t += dt; const k = Math.min(1, F.t / FLIP); if (k >= 1 || this.dead || this.ground) this.flip = null; else { qF.setFromAxisAngle(F.ax, Math.PI * 2 * k * k * (3 - 2 * k)); r.root.quaternion.premultiply(qF); r.root.position.add(MID).sub(n3.copy(MID).applyQuaternion(qF)); if (k < 0.72) mode = 'flip'; } }
    r.update(dt, mode, q); r.root.visible = !(this.inv > 0.3 && this.mv !== 'dodge') || Math.floor(G.time * 20) % 2 === 0; if (this.cd < 1.1) r.root.visible = false; r.root.updateMatrixWorld(true);
    this.stick(dt, mode);
  }
  /* cinématique de fusion : Elian reste sur place, tourné vers la cible, et peut s'élever de fly mètres */
  pose(dt, yaw, fly) { const r = this.rig; this.flip = null; this.yaw = dampA(this.yaw, yaw, 12, dt); r.root.position.copy(this.pos); r.root.position.y += fly; r.root.rotation.set(0, this.yaw, 0); r.update(dt, fly > 0.05 || !this.ground ? 'vol' : 'idle', 0); r.root.visible = true; r.root.updateMatrixWorld(true); this.stick(dt, 'idle'); }
  stick(dt, mode) {
    const r = this.rig, s = this.staff; r.hand(s.position); s.visible = r.root.visible; s.quaternion.setFromAxisAngle(V(0, 1, 0), this.yaw); const hold = ['cast', 'hold', 'big', 'tirD', 'tirG', 'ouvre'].includes(r.act); this.sr = damp(this.sr || 0, hold ? 1.15 : mode === 'run' ? 0.7 : 0.08, 12, dt); s.rotateX(this.sr); if (this.flip) s.quaternion.premultiply(qF); this.tip.getWorldPosition(this.tipW = this.tipW || V());
  }
  /* caméra et visée */
  camera(dt, I, cam) {
    const G = this.G, o = G.opt, L = this.lockT; if (!G.busy) { this.cy -= I.dx * 0.0023 * o.sens; this.cp = clamp(this.cp + I.dy * 0.0021 * o.sens * (o.inv ? -1 : 1), -1.15, 1.25); }
    if (L) { if (L.dead || L.pos.distanceTo(this.pos) > 48) this.lockT = null; else { const dx = L.pos.x - this.pos.x, dz = L.pos.z - this.pos.z; this.cy = dampA(this.cy, Math.atan2(dx, dz), 9, dt); this.cp = damp(this.cp, clamp(-Math.atan2(L.pos.y + L.h * 0.5 - this.pos.y - 1.8, hypot2(dx, dz)) + 0.1, -0.7, 0.8), 7, dt); } }
    const cp = Math.cos(this.cp), d = this.aimDir.set(Math.sin(this.cy) * cp, -Math.sin(this.cp), Math.cos(this.cy) * cp); const zoom = this.mv === 'dragon' ? 11 : G.camDist || 5.2, rx = -Math.cos(this.cy) * 0.55, rz = Math.sin(this.cy) * 0.55; if (G.snap) { this.cs = this.pos.clone(); G.snap = false; } this.cs = this.cs || this.pos.clone(); this.cs.x = damp(this.cs.x, this.pos.x, 26, dt); this.cs.z = damp(this.cs.z, this.pos.z, 26, dt); this.cs.y = damp(this.cs.y, this.pos.y, 13, dt);
    const ey = this.cs.y + (this.mv === 'dragon' ? 3.4 : 1.72), side = G.solids.at(this.cs.x + rx, ey, this.cs.z + rz, 0.25) ? 0 : 1, ex = this.cs.x + rx * side, ez = this.cs.z + rz * side; let dist = zoom; for (let s = 0.4; s <= zoom; s += 0.35) { const x = ex - d.x * s, y = ey - d.y * s, z = ez - d.z * s; if (y < height(x, z) + 0.28 || y < waterLevel(x, z) + 0.15 && this.pos.y > waterLevel(x, z) - 1.3 || G.solids.at(x, y, z, 0.15)) { dist = Math.max(0.5, s - 0.4); break; } } this.cd = dist < this.cd ? damp(this.cd, dist, 30, dt) : damp(this.cd, dist, 5, dt);
    cam.position.set(ex - d.x * this.cd, ey - d.y * this.cd, ez - d.z * this.cd); this.shake = Math.max(0, this.shake - dt * 1.4); const k = this.shake * this.shake * (o.calm ? 0.15 : 1); if (k > 0) { cam.position.x += (Math.random() - 0.5) * k; cam.position.y += (Math.random() - 0.5) * k; } cam.lookAt(ex + d.x * 10, ey + d.y * 10, ez + d.z * 10);
    if (L && !L.dead) this.aim.set(L.pos.x, L.pos.y + L.h * 0.5, L.pos.z); else G.ray(cam.position, d, 90, this.cd + 0.6, this.aim); this.aimDir.copy(this.aim).sub(this.eye).normalize(); if (this.aim.distanceTo(this.eye) < 1.5) this.aimDir.copy(d);
  }
}
