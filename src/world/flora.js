/* Arbres (près : modèle, loin : silhouette) et herbe, en instances choisies à chaque image selon le champ de vision. */
import * as THREE from 'three';
import { treesOf, TREE_TILE as TT, zoneAt, baseHeight, slopeAt } from '../logic/world.js';
import { height, groundColor, waterLevel } from './terrain.js';
import { hash2, hypot2 } from '../logic/util.js';
import { flat, vmat, vmat2, fuse, mtx } from './models.js';
// modèle, hauteur (m), rayon du tronc, silhouette
const SP = {
  pin: { m: 'pinetree_1', h: 11, r: 0.45, far: 'cone', c: '#3f6b48' }, feuillu: { m: 'commontree_3', h: 8.5, r: 0.45, far: 'boule', c: '#6c9650' }, bouleau: { m: 'birchtree_1', h: 9, r: 0.3, far: 'boule', c: '#8caa55' },
  sapin: { m: 'pinetree_snow_1', h: 11, r: 0.45, far: 'cone', c: '#b9ccd2' }, palmier: { m: 'palmtree_3', h: 9, r: 0.35, far: 'palme', c: '#5f9a5a' }, mort: { m: 'commontree_dead_3', h: 7.5, r: 0.35, far: 'sec', c: '#4a4040' },
  cactus: { m: 'cactus_4', h: 4.2, r: 0.5, far: 'fut', c: '#5f8a56' }, buisson: { m: 'bush_1', h: 1.5, r: 0, far: 'touffe', c: '#6f9a52' }, rocher: { m: 'rock_4', h: 2.4, r: 1.5, far: 'roc', c: '#8b8178' },
};
const cone = (r, h, y, n = 6) => [new THREE.ConeGeometry(r, h, n).toNonIndexed(), mtx(0, y, 0)], ball = (r, x, y, z) => [new THREE.IcosahedronGeometry(r, 0), mtx(x, y, z)], trunk = (h, r = 0.25) => [new THREE.CylinderGeometry(r * 0.7, r, h, 4, 1, true).toNonIndexed(), mtx(0, h / 2, 0), '#6b5240'];
const FAR = { cone: (h, c) => [trunk(h * 0.25), [...cone(h * 0.24, h * 0.5, h * 0.42), c], [...cone(h * 0.17, h * 0.42, h * 0.76), c]], boule: (h, c) => [trunk(h * 0.45), [...ball(h * 0.3, 0, h * 0.68, 0), c]], palme: (h, c) => [trunk(h * 0.85, 0.2), [...cone(h * 0.32, h * 0.16, h * 0.9, 5), c]], sec: (h, c) => [[...cone(0.35, h, h / 2, 4), c]], fut: (h, c) => [[...cone(0.5, h, h / 2, 5), c]], touffe: (h, c) => [[...ball(h * 0.7, 0, h * 0.4, 0), c]], roc: (h, c) => [[...ball(h * 0.75, 0, h * 0.35, 0), c]] };
const NEARN = 420, FARN = 2600, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), cW = new THREE.Color(1, 1, 1), cB = new THREE.Color(0.16, 0.13, 0.13), cG = new THREE.Color(0.75, 0.95, 1.15);

export class Flora {
  constructor(scene, solids, G) { this.scene = scene; this.sol = solids; this.G = G; this.tiles = new Map(); this.sp = {}; this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.near = 75; this.far = 330; this.hurt = new Map(); this.grass = new Map(); this.falling = []; }
  async init() {
    const mk = (g, n, sh, mat = vmat) => { const m = new THREE.InstancedMesh(g, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, cW); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.castShadow = sh; m.receiveShadow = sh; m.userData.noLod = true; this.scene.add(m); return m; };
    await Promise.all(Object.entries(SP).map(async ([k, s]) => { const g = await flat(s.m, { h: s.h }); this.sp[k] = { ...s, k, near: mk(g, NEARN, k !== 'buisson'), far: mk(fuse(FAR[s.far](s.h, s.c)), FARN, false) }; }));
    // touffe d'herbe : 5 brins, dégradé du pied vers la pointe
    const P = [], C = [], NN = []; for (let i = 0; i < 5; i++) { const a = i * 1.26, d = 0.2 * (i % 3) + 0.05, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.3 + 0.2 * ((i * 7) % 5) / 5, w = 0.026, lx = Math.cos(a * 2.3) * 0.16, lz = Math.sin(a * 2.3) * 0.16, tx = -Math.sin(a) * w, tz = Math.cos(a) * w; P.push(x - tx, -0.05, z - tz, x + tx, -0.05, z + tz, x + lx, h, z + lz); C.push(0.78, 0.8, 0.72, 0.78, 0.8, 0.72, 1.25, 1.25, 1.0); for (let q = 0; q < 3; q++) NN.push(0, 1, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); const gmat = vmat2.clone(); gmat.depthWrite = false; gmat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'normal = normalize( vNormal );'); }; /* sans profondeur : pas de contour d'encre autour de chaque brin */ this.gm = mk(g, 5200, false, gmat); this.gm.receiveShadow = true; this.gm.renderOrder = 0.5;
    const fl = (await flat('flowers', { h: 0.3 })).clone(); { const C = fl.attributes.color = fl.attributes.color.clone(); for (let i = 0; i < C.count; i++) if (C.getZ(i) > C.getX(i) * 1.3 && C.getZ(i) > 0.08) C.setXYZ(i, 1, 0.92, 0.78); } this.fm = mk(fl, 220, false);
  }
  tile(a, b) {
    const k = a * 1000 + b; let t = this.tiles.get(k); if (t) return t;
    const L = treesOf(a, b); t = { k, a, b, L: [], ok: 1, sph: null }; let lo = 1e9, hi = -1e9;
    for (let i = 0; i < L.length; i++) { const [x, z, sp, s, yaw] = L[i], y = baseHeight(x, z) - 0.15; lo = Math.min(lo, y); hi = Math.max(hi, y); const S = SP[sp], o = { id: k + '_' + i, x, y, z, sp, s, yaw, st: 0, t: 0, m: new Float32Array(16) }; q4.setFromAxisAngle(UP, yaw); m4.compose(v3.set(x, y, z), q4, s3.set(s, s, s)).toArray(o.m); o.sol = S.r ? { x, z, r: S.r * s, y0: y - 3, y1: y + S.h * s * (sp === 'rocher' ? 0.8 : 0.9), tree: o } : null; t.L.push(o); }
    t.sph = new THREE.Sphere(new THREE.Vector3((a + 0.5) * TT, L.length ? (lo + hi) / 2 + 5 : 0, (b + 0.5) * TT), Math.hypot(TT * 0.71, L.length ? (hi - lo) / 2 + 8 : 1)); this.tiles.set(k, t); return t;
  }
  /* arbres à moins de r d'un point */
  around(x, z, r) { const o = [], a0 = Math.floor((x - r) / TT), a1 = Math.floor((x + r) / TT), b0 = Math.floor((z - r) / TT), b1 = Math.floor((z + r) / TT); for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) for (const t of this.tile(a, b).L) if (hypot2(t.x - x, t.z - z) < r) o.push(t); return o; }
  /* st : 1 brûle, 2 brûlé, 3 abattu, 4 givré */
  damage(t, st, dx = 1, dz = 0) { if (t.st === 3 || (t.st === st)) return false; if (st === 1 && (t.sp === 'rocher' || t.sp === 'cactus' || t.st === 2)) return false; if (st === 3 && t.sp === 'rocher') return false; t.st = st; t.t = 0; this.hurt.set(t.id, t); if (st === 3) { t.fall = 0; t.dir = Math.atan2(dx, dz); if (t.sol) this.sol.remove(t.sol), t.inS = false; } return true; }
  updateHurt(dt) {
    for (const [id, t] of this.hurt) {
      t.t += dt; if (t.st === 1 && t.t > 9) { t.st = 2; t.t = 0; }
      if (t.st === 3) { if (t.fall < 1.45) { t.fall = Math.min(1.45, t.fall + dt * (0.5 + t.fall * 2.2)); if (t.fall >= 1.45) this.G.onTreeDown?.(t); } const g = t.t > 90 ? Math.min(1, (t.t - 90) / 25) : 0; q4.setFromAxisAngle(v3.set(Math.cos(t.dir), 0, -Math.sin(t.dir)), g ? 0 : t.fall).multiply(new THREE.Quaternion().setFromAxisAngle(UP, t.yaw)); const s = t.s * (g || (t.t > 80 ? Math.max(0.01, 1 - (t.t - 80) / 10) : 1)); m4.compose(v3.set(t.x, t.y, t.z), q4, s3.set(s, s, s)).toArray(t.m); }
      if (t.t > 118) { t.st = 0; this.hurt.delete(id); q4.setFromAxisAngle(UP, t.yaw); m4.compose(v3.set(t.x, t.y, t.z), q4, s3.set(t.s, t.s, t.s)).toArray(t.m); }
    }
  }
  update(cam, px, pz, dt) {
    this.updateHurt(dt); this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pm);
    for (const k in this.sp) { const s = this.sp[k]; s.n = 0; s.f = 0; }
    const R = this.far, a0 = Math.floor((px - R) / TT), a1 = Math.floor((px + R) / TT), b0 = Math.floor((pz - R) / TT), b1 = Math.floor((pz + R) / TT); let made = 0;
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) {
      const d = hypot2((a + 0.5) * TT - px, (b + 0.5) * TT - pz); if (d > R) continue; let t = this.tiles.get(a * 1000 + b); if (!t) { if (made++ > 5 && d > 90) continue; t = this.tile(a, b); }
      if (d < 60 !== !!t.sol) { t.sol = d < 60; for (const o of t.L) if (o.sol && o.st !== 3) { if (t.sol) this.sol.add(o.sol); else this.sol.remove(o.sol); } }
      if (d > 42 && !this.fr.intersectsSphere(t.sph)) continue;
      for (const o of t.L) {
        const S = this.sp[o.sp]; if (S.r && o.sp !== 'rocher' && d < 40 && hypot2(o.x - px, o.z - pz) < S.h * o.s * 0.3) continue; /* caméra dans le feuillage : l'arbre s'efface */ const dd = d < this.near + 24 ? hypot2(o.x - px, o.z - pz) : 1e3; let M, i;
        if (dd < this.near && S.n < NEARN) { M = S.near; i = S.n++; } else { if (o.sp === 'buisson' && d > 170) continue; if (S.f >= FARN) continue; M = S.far; i = S.f++; }
        M.instanceMatrix.array.set(o.m, i * 16); const c = o.st === 0 || o.st === 3 ? cW : o.st === 4 ? cG : cB, A = M.instanceColor.array; A[i * 3] = c.r; A[i * 3 + 1] = c.g; A[i * 3 + 2] = c.b;
      }
    }
    for (const k in this.sp) { const s = this.sp[k]; for (const [m, n] of [[s.near, s.n], [s.far, s.f]]) { m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n * 3); m.instanceColor.needsUpdate = true; } } }
    if (this.tiles.size > 900) for (const [k, t] of this.tiles) { if (hypot2(t.a * TT - px, t.b * TT - pz) > R + 200 && !t.L.some((o) => o.st)) { this.tiles.delete(k); if (this.tiles.size < 700) break; } }
    this.updateGrass(px, pz, dt);
  }
  updateGrass(px, pz, dt) {
    if (this.gR === undefined) this.gR = 34; const a = Math.floor(px / 4), b = Math.floor(pz / 4); this.gt = (this.gt || 0) - dt; if (this.ga === a && this.gb === b && !(this.gDirty && this.gt < 0)) return; this.ga = a; this.gb = b; this.gDirty = false; this.gt = 0.25;
    const R = Math.ceil(this.gR / 4), g = this.G.grid; let n = 0, f = 0; const A = this.gm.instanceMatrix.array, C = this.gm.instanceColor.array, max = Math.min(5200, this.gMax ?? 5200);
    for (let r = 0; r <= R && n < max; r++) for (let j = b - r; j <= b + r; j++) for (let i = a - r; i <= a + r; i++) {
      if (Math.max(Math.abs(i - a), Math.abs(j - b)) !== r) continue; const k = i * 4096 + j; let L = this.grass.get(k); if (!L) this.grass.set(k, L = this.tuft(i, j));
      for (const t of L) { if (n >= max) break; if (g) { const c = g.peek(Math.floor(t[0] / 2), Math.floor(t[1] / 2)); if (c && c.s !== 'sec' && c.s !== 'mouille') { if (c.s !== 'gele') continue; } }
        if (t[7]) { if (f < 220) { this.fm.instanceMatrix.array.set(t[2], f * 16); { const q = [[1, 0.95, 0.85], [1, 0.72, 0.2], [0.95, 0.42, 0.36], [0.72, 0.66, 1]][Math.abs(i * 7 + j * 3) % 4]; this.fm.instanceColor.array.set(q, f * 3); } f++; } continue; }
        A.set(t[2], n * 16); C[n * 3] = t[3]; C[n * 3 + 1] = t[4]; C[n * 3 + 2] = t[5]; n++; }
    }
    if (this.grass.size > 1600) this.grass.clear(); this.gm.count = n; this.fm.count = f; for (const m of [this.gm, this.fm]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }
  tuft(i, j) {
    const o = [], id = zoneAt(i * 4 + 2, j * 4 + 2).id, n = { val: 15, foret: 11, plaine: 16, falaises: 9, lagunes: 6, canyons: 2, oeil: 1, volcan: 0, glacier: 0 }[id];
    for (let k = 0; k < n; k++) { const x = (i + hash2(i, j, k * 3 + 1)) * 4, z = (j + hash2(i, j, k * 3 + 2)) * 4, h = baseHeight(x, z); if (h < waterLevel(x, z) + 1.3) continue; const sl = slopeAt(x, z); if (sl > 0.7) continue; const s = (id === 'plaine' ? 1.5 : 1) * (0.8 + hash2(i, j, k + 90) * 0.9), c = groundColor(x, z, h, sl), fl = hash2(i, j, k + 50) < 0.02; q4.setFromAxisAngle(UP, hash2(i, j, k + 70) * 6.28); m4.compose(v3.set(x, height(x, z), z), q4, s3.set(s, s, s)); o.push([x, z, Float32Array.from(m4.elements), c[0] * 1.1, c[1] * 1.12, c[2] * 0.95, 0, fl]); }
    return o;
  }
}
