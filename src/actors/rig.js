/* Personnages articulés : fusion d'un .glb à squelette en un seul maillage à couleurs de sommets, clips, et pose par code des humains. */
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { load } from '../world/models.js';
import { damp, clamp } from '../logic/util.js';
const cache = new Map(), v = new THREE.Vector3(), M = new THREE.Matrix4(), c = new THREE.Color();
/* fusionne toutes les pièces à squelette du modèle ; hide : noms de matières à retirer (couronne…) */
/* vêtements : teintes de lin, laine et cuir ; l'orange et le jaune vif des tenues de chantier deviennent du cuir */
const dress = (c) => { const M = Math.max(c.r, c.g, c.b), m = Math.min(c.r, c.g, c.b), s = M > 0 ? (M - m) / M : 0; if (s > 0.92 && c.r > 0.3 && c.g > 0.06) c.setRGB(0.17, 0.095, 0.045); else if (s < 0.12 && M > 0.55) c.setRGB(0.52, 0.45, 0.34); else if (s > 0.62 && c.r < 0.9 * M + 0.02 || s > 0.8 && c.r > 0.3 && c.g < 0.08) { const l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; c.setRGB(l + (c.r - l) * 0.5 + 0.02, l + (c.g - l) * 0.5 + 0.015, l + (c.b - l) * 0.45); } };
async function merged(n, drop) {
  const src = await load(n), root = clone(src); root.updateMatrixWorld(true); const sk = [], rest = []; root.traverse((o) => { if (o.isSkinnedMesh) sk.push(o); else if (o.isMesh) rest.push(o); });
  const mats = new Map(), px = (m) => { if (!m.map) return null; if (mats.has(m)) return mats.get(m); const i = m.map.image, cv = document.createElement('canvas'); cv.width = i.width; cv.height = i.height; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); const o = { w: i.width, h: i.height, d: x.getImageData(0, 0, i.width, i.height).data }; mats.set(m, o); return o; };
  const P = [], C = [], SI = [], SW = [], I = []; const bones = [], inv = [], bi = new Map();
  const bone = (b, m) => { if (bi.has(b)) return bi.get(b); bi.set(b, bones.length); bones.push(b); inv.push(m.clone()); return bones.length - 1; };
  const paint = (g, m, i, uv) => { const p = px(m); if (p && uv) { const X = clamp(Math.floor((uv.getX(i) % 1 + 1) % 1 * p.w), 0, p.w - 1), Y = clamp(Math.floor((uv.getY(i) % 1 + 1) % 1 * p.h), 0, p.h - 1), k = (Y * p.w + X) * 4; c.setRGB(p.d[k] / 255, p.d[k + 1] / 255, p.d[k + 2] / 255, THREE.SRGBColorSpace).multiply(m.color); } else c.copy(m.color); const vc = g.attributes.color; if (vc && !p) c.setRGB(vc.getX(i), vc.getY(i), vc.getZ(i)); if (/^[mw]_/.test(n)) dress(c); C.push(c.r, c.g, c.b); };
  for (const o of [...sk, ...rest]) {
    const g = o.geometry, p = g.attributes.position, uv = g.attributes.uv, base = P.length / 3; if (drop && drop(o)) continue; let par = null; if (!o.isSkinnedMesh) { for (par = o.parent; par && !par.isBone; par = par.parent); if (!par && sk.length) continue; }
    // passage au repère du premier maillage : tout est exprimé dans le repère du monde au repos
    const map = o.isSkinnedMesh ? o.skeleton.bones.map((b, i) => bone(b, M.copy(o.skeleton.boneInverses[i]))) : par ? [bone(par, M.copy(par.matrixWorld).invert())] : [0]; const bw = o.isSkinnedMesh ? o.bindMatrix : o.matrixWorld;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(bw); P.push(v.x, v.y, v.z); paint(g, o.material, i, uv); if (o.isSkinnedMesh) { const a = g.attributes.skinIndex, w = g.attributes.skinWeight; SI.push(map[a.getX(i)], map[a.getY(i)], map[a.getZ(i)], map[a.getW(i)]); SW.push(w.getX(i), w.getY(i), w.getZ(i), w.getW(i)); } else { SI.push(map[0], 0, 0, 0); SW.push(1, 0, 0, 0); } }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(base + i);
  }
  for (const o of [...sk, ...rest]) if (o.isSkinnedMesh || sk.length || true) o.parent && o.parent.remove(o);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const wrap = new THREE.Group(); wrap.add(root); let mesh;
  if (bones.length) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); mesh = new THREE.SkinnedMesh(g, null); wrap.add(mesh); mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4()); mesh.bindMode = 'detached'; mesh.bindMatrixInverse.identity(); } else { mesh = new THREE.Mesh(g, null); wrap.add(mesh); }
  wrap.updateMatrixWorld(true); const box = new THREE.Box3(); if (mesh.isSkinnedMesh) { mesh.skeleton.update(); for (let i = 0; i < P.length / 3; i += 3) { v.fromBufferAttribute(g.attributes.position, i); mesh.applyBoneTransform(i, v); box.expandByPoint(v); } } else box.setFromBufferAttribute(g.attributes.position);
  return { wrap, box, clips: src.animations || [] };
}
/* renvoie { root, body, mesh, mat, clips, size } : root posé au sol, hauteur h ou longueur len, avant vers +z */
export async function actor(n, { h, len, yaw = 0, tint, emissive, opacity, drop, side } = {}) {
  const k = n + (drop ? '!' : ''); if (!cache.has(k)) cache.set(k, merged(n, drop)); const t = await cache.get(k), s = new THREE.Vector3(); t.box.getSize(s); const f = h ? h / s.y : len / Math.max(s.z, s.x * 0.5);
  const w = clone(t.wrap), root = new THREE.Group(), body = new THREE.Group(); let mesh; w.traverse((o) => { if (o.isMesh) mesh = o; });
  // la peau suit les os dans le repère du monde : bindMatrixInverse garde le maillage « détaché »
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: side || THREE.FrontSide }); if (tint !== undefined) mat.color.set(tint); if (emissive) { mat.emissive.set(emissive); } if (opacity) { mat.transparent = true; mat.opacity = opacity; }
  mesh.material = mat; mesh.castShadow = !opacity; mesh.frustumCulled = false; mesh.userData.noLod = true; if (mesh.isSkinnedMesh) { mesh.bindMode = 'attached'; mesh.bindMatrix = new THREE.Matrix4(); mesh.updateMatrixWorld = function (force) { THREE.Mesh.prototype.updateMatrixWorld.call(this, force); this.bindMatrixInverse.copy(this.matrixWorld).invert(); }; }
  const m = new THREE.Vector3(); t.box.getCenter(m); w.scale.setScalar(f); w.position.set(-m.x * f, -t.box.min.y * f, -m.z * f); body.add(w); body.rotation.y = yaw; root.add(body); return { root, body, wrap: w, mesh, mat, clips: t.clips, size: s.multiplyScalar(f) };
}
/* lecture des clips par nom approché */
export class Clips {
  constructor(a) { this.mx = new THREE.AnimationMixer(a.wrap); this.c = {}; for (const k of a.clips) this.c[k.name.split('|').pop()] = this.mx.clipAction(k); this.n = Object.keys(this.c); this.cur = null; }
  find(...L) { for (const q of L) { const k = this.n.find((n) => n.toLowerCase() === q) || this.n.find((n) => n.toLowerCase().includes(q)); if (k) return this.c[k]; } return this.c[this.n[0]]; }
  play(a, o = {}) { if (!a || (this.cur === a && !o.once)) { if (a && o.speed) a.timeScale = o.speed; return; } a.reset(); a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = true; a.timeScale = o.speed || 1; a.play(); if (this.cur && this.cur !== a) a.crossFadeFrom(this.cur, 0.18); this.cur = a; }
}

const E = new THREE.Euler(), Q = new THREE.Quaternion(), BN = { hips: 'Hips', abd: 'Abdomen', torso: 'Torso', neck: 'Neck', head: 'Head', sL: 'ShoulderL', aL: 'UpperArmL', fL: 'LowerArmL', hL: 'HandL', sR: 'ShoulderR', aR: 'UpperArmR', fR: 'LowerArmR', hR: 'HandR', uL: 'UpperLegL', lL: 'LowerLegL', kL: 'FootL', uR: 'UpperLegR', lR: 'LowerLegR', kR: 'FootR' };
/* Humain posé par code : angles dans les axes du modèle (x : côté, y : haut, z : avant) */
export class Person {
  static async make(n, o = {}) { const a = await actor(n, { h: 1.75, ...o }); return new Person(a); }
  constructor(a) {
    Object.assign(this, a); this.b = {}; this.p = {}; this.t = Math.random() * 6; this.ph = 0; this.root.updateMatrixWorld(true); const by = {}; this.wrap.traverse((o) => { if (o.isBone) by[o.name.replace(/[._]/g, '')] = o; }); const wq = this.wrap.getWorldQuaternion(new THREE.Quaternion()).invert();
    const reg = (k, o) => { const P = wq.clone().multiply(o.parent.getWorldQuaternion(new THREE.Quaternion())); this.b[k] = { o, P, Pi: P.clone().invert(), L: o.quaternion.clone() }; this.p[k] = [0, 0, 0]; };
    for (const k in BN) if (by[BN[k]]) reg(k, by[BN[k]]); this.hip0 = this.b.hips.o.position.clone(); this.fing = []; for (const n in by) if (/(Index|Middle|Ring|Pinky)[234]/.test(n)) this.fing.push([by[n], by[n].quaternion.clone(), /L$/.test(n) ? 1 : -1]);
    this.T = {}; for (const k in this.p) this.T[k] = [0, 0, 0]; this.dy = 0; this.act = null; this.at = 0;
    for (const [o, q, s] of this.fing) { const pw = wq.clone().multiply(o.parent.getWorldQuaternion(new THREE.Quaternion())); o.quaternion.copy(pw.clone().invert()).multiply(Q.setFromEuler(E.set(0, 0, -0.75 * s))).multiply(pw).multiply(q); }
  }
  set(k, x, y = 0, z = 0) { const t = this.T[k]; if (t) { t[0] = x; t[1] = y; t[2] = z; } }
  hand(v3) { return this.b.hR.o.getWorldPosition(v3); }
  /* mode : idle walk run air swim sit talk ; act : cast hold def hit dead */
  update(dt, mode = 'idle', sp = 0) {
    this.t += dt; const t = this.t, s = Math.sin, S = (k, x, y, z) => this.set(k, x, y, z); let k = 12, dy = 0; const br = s(t * 1.7) * 0.025;
    const arm = (sd, out, fwd, elb, tw = 0) => { const L = sd > 0 ? 'L' : 'R'; S('a' + L, -fwd, tw * sd, -(1.42 - out) * sd); S('f' + L, -elb, 0, 0); };
    S('hips', 0); S('abd', br); S('torso', br); S('neck', 0); S('head', 0); S('hR', 0); S('hL', 0);
    if (mode === 'walk' || mode === 'run') {
      const r = mode === 'run', A = r ? 0.95 : 0.55; this.ph += dt * (r ? 3.1 + sp * 0.62 : 2.2 + sp * 0.95); const p = this.ph, a = s(p), b = Math.max(0, Math.cos(p)), d = Math.max(0, -Math.cos(p));
      S('uL', -a * A - (r ? 0.18 : 0)); S('lL', (r ? 1.5 : 0.8) * b * 0.95 + 0.12); S('kL', -0.1 + a * 0.2); S('uR', a * A - (r ? 0.18 : 0)); S('lR', (r ? 1.5 : 0.8) * d * 0.95 + 0.12); S('kR', -0.1 - a * 0.2);
      arm(1, 0.16, -a * A * 0.8, r ? 1.25 : 0.35); arm(-1, 0.16, a * A * 0.8, r ? 1.25 : 0.35); S('torso', r ? 0.2 : 0.05, a * 0.12, 0); S('hips', r ? 0.1 : 0.02, -a * 0.1, 0); S('neck', r ? -0.16 : 0); dy = -Math.abs(s(p)) * (r ? 0.06 : 0.03) + 0.02; k = 18;
    } else if (mode === 'air') { S('uL', -0.75); S('lL', 1.1); S('uR', 0.15); S('lR', 0.6); arm(1, 0.75, 0.3, 0.5); arm(-1, 0.75, -0.1, 0.5); S('torso', 0.1); }
    else if (mode === 'flip') { S('uL', -2.05, 0, 0.12); S('lL', 2.15); S('uR', -1.85, 0, -0.12); S('lR', 2.0); arm(1, 0.3, 1.25, 1.1); arm(-1, 0.3, 1.25, 1.1); S('torso', 0.45); S('neck', 0.35); k = 20; }
    else if (mode === 'vol') { S('hips', -0.08, 0, s(t * 1.3) * 0.04); S('uL', 0.12 + s(t * 1.6) * 0.06, 0, 0.1); S('lL', 0.5); S('uR', -0.5 + s(t * 1.4) * 0.06, 0, -0.06); S('lR', 0.95); S('kL', 0.5); S('kR', 0.45); arm(1, 1.0 + s(t * 1.5) * 0.08, 0.15, 0.25); arm(-1, 1.0 - s(t * 1.5) * 0.08, 0.15, 0.25); S('torso', -0.12); S('neck', -0.1); k = 6; }
    else if (mode === 'swim') { const a = s(t * 5); S('hips', 0.9); S('uL', a * 0.4); S('lL', 0.3); S('uR', -a * 0.4); S('lR', 0.3); arm(1, 1.0, 0.9 + a, 0.3); arm(-1, 1.0, 0.9 - a, 0.3); S('neck', -0.7); }
    else if (mode === 'sit') { S('uL', -1.5, 0, 0.1); S('lL', 1.4); S('uR', -1.5, 0, -0.1); S('lR', 1.4); arm(1, 0.15, 0.5, 0.9); arm(-1, 0.15, 0.5, 0.9); dy = -0.42; }
    else { S('uL', -0.04, 0, 0.05); S('lL', 0.08); S('uR', 0.03, 0, -0.05); S('lR', 0.06); arm(1, 0.12 + br, 0.05, 0.22); arm(-1, 0.12 + br, 0.05, 0.3); S('head', s(t * 0.6) * 0.04, s(t * 0.37) * 0.16); if (mode === 'talk') { arm(-1, 0.25, 0.65 + s(t * 2.6) * 0.25, 1.1 + s(t * 3.4) * 0.25); S('head', s(t * 3) * 0.05, s(t * 0.9) * 0.1); } dy = 0; k = 8; }
    if (this.act) { this.at += dt; const a = this.act, q = this.at; k = 24; if (a === 'cast') { const w = q < 0.1 ? 0 : 1; arm(-1, 0.25, w ? 1.55 : 2.3, w ? 0.1 : 1.3); S('torso', 0.08, w ? 0.3 : -0.35); if (q > 0.42) this.act = null; } else if (a === 'big') { const w = q < 0.35 ? 0 : 1; arm(-1, 0.4, w ? 1.4 : 2.7, 0.2); arm(1, 0.4, w ? 1.4 : 2.7, 0.2); S('torso', w ? 0.25 : -0.25); if (q > 0.85) this.act = null; } else if (a === 'hold') { arm(-1, 0.2, 1.5, 0.12); arm(1, 0.3, 1.1, 0.7); S('torso', 0.06, 0.2); } else if (a === 'tirD' || a === 'tirG') { /* fusion : un élément par main */ const d = a === 'tirD' ? -1 : 1, w = q < 0.4 ? 0 : 1; arm(d, w ? 0.25 : 0.7, w ? 1.6 : 0.5, w ? 0.05 : 1.7); arm(-d, 0.5, w ? 0.2 : 0.9, 0.8); S('torso', w ? 0.14 : -0.12, (w ? 0.5 : -0.5) * -d); if (q > 0.95) { this.act = 'rite'; this.at = 0; } } else if (a === 'rite') { arm(1, 0.62, 1.75 + s(t * 2.2) * 0.08, 0.35); arm(-1, 0.62, 1.75 - s(t * 2.2) * 0.08, 0.35); S('torso', -0.12); S('neck', -0.16); k = 9; } else if (a === 'ouvre') { const w = q < 0.4 ? 0 : 1; arm(1, w ? 0.9 : 0.25, w ? 1.5 : 1.3, w ? 0.05 : 1.5); arm(-1, w ? 0.9 : 0.25, w ? 1.5 : 1.3, w ? 0.05 : 1.5); S('torso', w ? 0.2 : -0.2); } else if (a === 'def') { arm(1, 0.3, 1.2, 1.2); arm(-1, 0.3, 1.2, 1.2); if (q > 0.6) this.act = null; } else if (a === 'hit') { S('torso', -0.35); S('neck', -0.25); if (q > 0.25) this.act = null; } else if (a === 'dead') { S('hips', -1.45); arm(1, 1.1, 0, 0.2); arm(-1, 0.9, 0, 0.3); dy = -0.78; k = 5; } }
    this.dy = damp(this.dy, dy, k, dt); for (const n in this.b) { const B = this.b[n], p = this.p[n], T = this.T[n]; for (let i = 0; i < 3; i++) p[i] = damp(p[i], T[i], k, dt); B.o.quaternion.copy(B.Pi).multiply(Q.setFromEuler(E.set(p[0], p[1], p[2], 'YXZ'))).multiply(B.P).multiply(B.L); }
    this.body.position.y = this.dy;
  }
  play(a) { if (this.act === 'dead' && a) return; this.act = a; this.at = 0; }
}
