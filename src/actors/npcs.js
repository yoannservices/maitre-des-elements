/* Habitants et animaux. Un habitant n'est chargé et animé que près du joueur. */
import * as THREE from 'three';
import { actor, Clips, Person } from './rig.js'; import { NPCS, spot } from '../logic/story.js';
import { height, waterLevel, solidWater } from '../world/terrain.js'; import { clamp, damp, dampA, hypot2 } from '../logic/util.js'; import { zoneAt } from '../logic/world.js';
const R = Math.random, crown = (o) => /King_Head_4/.test(o.name);
export class Npc {
  constructor(G, id) { const d = NPCS[id]; this.G = G; this.id = id; this.d = d; this.name = d.name; this.hide = !!d.hide; this.x = this.z = 0; this.y = 0; this.yaw = 0; this.sp = 0; this.p = null; this.goto(d.at); this.it = { x: 0, z: 0, y: 0, r: 2.8, label: 'Parler à ' + d.name, off: () => this.hide || this.moving, get pri() { return G.tale?.runs.some((r) => !r.over && r.s.who === id && (r.s.t === 'talk' || r.s.t === 'choice')); }, fn: () => G.tale.talk(this) }; G.places.inter.push(this.it); }
  goto(at) { const k = JSON.stringify(at); if (k === this.k) return; this.k = k; const [x, z] = spot(at); this.x = x; this.z = z; this.y = this.gy(x, z); this.yaw = (this.x * 7) % 6; }
  gy(x, z) { return Math.max(height(x, z), this.G.solids.floor(x, z, this.y || 99, 3), waterLevel(x, z) - (solidWater(this.G.grid.peek(Math.floor(x / 2), Math.floor(z / 2)), x, z) ? 0 : 0.9)); }
  walk(x, z, v, dt) { const dx = x - this.x, dz = z - this.z, d = hypot2(dx, dz); if (d < 0.6) { this.sp = 0; return true; } this.x += dx / d * v * dt; this.z += dz / d * v * dt; const y = Math.max(height(this.x, this.z), this.G.solids.floor(this.x, this.z, this.y, 1.2), waterLevel(this.x, this.z) - (solidWater(this.G.grid.peek(Math.floor(this.x / 2), Math.floor(this.z / 2)), this.x, this.z) ? 0 : 0.9)); this.y = damp(this.y, y, 12, dt); this.yaw = dampA(this.yaw, Math.atan2(dx, dz), 7, dt); this.sp = v; return false; }
  update(dt) {
    const P = this.G.player.pos, d = hypot2(P.x - this.x, P.z - this.z), it = this.it; it.x = this.x; it.z = this.z; it.y = this.y; if (this.hide || d > 85) { if (this.p) this.p.root.visible = false; return; }
    if (!this.p) { if (!this.load) this.load = Person.make(this.d.m, { h: 1.74, tint: this.d.tint, drop: this.id === 'aldric' ? crown : undefined }).then((p) => { this.p = p; this.G.scene.add(p.root); }); return; }
    const r = this.p.root; r.visible = true; if (!this.sp && d < 9) this.yaw = dampA(this.yaw, Math.atan2(P.x - this.x, P.z - this.z), 4, dt); r.position.set(this.x, this.y, this.z); r.rotation.y = this.yaw; this.ac = (this.ac || 0) + dt; if (d > 40 && this.ac < 0.1) return; this.p.update(this.ac, this.sp > 5 ? 'run' : this.sp ? 'walk' : this.talk ? 'talk' : 'idle', this.sp); this.ac = 0; if (!this.moving) this.sp = 0;
  }
}
const FA = { val: ['deer', 'fox', 'alpaca'], foret: ['deer', 'fox', 'deer'], falaises: ['fox', 'deer'], plaine: ['alpaca', 'deer'], glacier: ['fox'], canyons: ['armadillo'], lagunes: ['armadillo'] }, LEN = { deer: 1.7, fox: 1.1, alpaca: 1.6, armadillo: 0.9 };
export class Fauna {
  constructor(G) { this.G = G; this.L = []; this.t = 4; this.n = 0; }
  async add(k, x, z) { this.n++; const a = await actor(k, { len: LEN[k] }); const c = a.clips.length ? new Clips(a) : null; this.G.scene.add(a.root); this.L.push({ a, c, x, z, y: height(x, z), yaw: R() * 6, wx: x, wz: z, sp: 0, t: 0, idle: c?.find('idle'), walk: c?.find('walk'), run: c?.find('gallop', 'run', 'walk') }); }
  update(dt) {
    const G = this.G, P = G.player.pos; if ((this.t -= dt) < 0) { this.t = 3; const F = FA[zoneAt(P.x, P.z).id]; if (F && this.n < 4) { const a = R() * 6.28, d = 45 + R() * 25, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d; if (height(x, z) > waterLevel(x, z) + 0.5) this.add(F[(R() * F.length) | 0], x, z); } }
    for (let i = this.L.length - 1; i >= 0; i--) { const m = this.L[i], dx = m.x - P.x, dz = m.z - P.z, d = hypot2(dx, dz); if (d > 105) { G.scene.remove(m.a.root); this.L.splice(i, 1); this.n--; continue; } m.t -= dt; let flee = d < 8 || (G.caster.cd > 0.2 && d < 26); if (!flee && G.grid.fire.size) for (const f of G.grid.fire) { if (hypot2(f.i * 2 - m.x, f.j * 2 - m.z) < 9) { flee = true; break; } }
      if (flee && m.t < 3) { m.wx = m.x + dx / (d || 1) * 28 + (R() - 0.5) * 12; m.wz = m.z + dz / (d || 1) * 28 + (R() - 0.5) * 12; m.go = 9; m.t = 4; } else if (m.t < 0) { m.t = 4 + R() * 7; m.go = R() < 0.6 ? 1.3 : 0; m.wx = m.x + (R() - 0.5) * 24; m.wz = m.z + (R() - 0.5) * 24; } const ex = m.wx - m.x, ez = m.wz - m.z, e = hypot2(ex, ez); if (e < 1) m.go = 0; m.sp = damp(m.sp, m.go || 0, 5, dt); if (m.sp > 0.2) { const x = m.x + ex / e * m.sp * dt, z = m.z + ez / e * m.sp * dt; if (height(x, z) > waterLevel(x, z) + 0.2 && Math.abs(height(x, z) - m.y) < 1) { m.x = x; m.z = z; } else m.t = 0; m.yaw = dampA(m.yaw, Math.atan2(ex, ez), 6, dt); }
      m.y = damp(m.y, height(m.x, m.z), 14, dt); m.a.root.position.set(m.x, m.y, m.z); m.a.root.rotation.y = m.yaw; if (m.c) { m.c.play(m.sp > 4 ? m.run : m.sp > 0.3 ? m.walk : m.idle, { speed: m.sp > 4 ? 1.2 : 1 }); m.c.mx.update(dt); } }
  }
}
export { THREE, clamp };
