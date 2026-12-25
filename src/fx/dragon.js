/* Dragon de l'élément (Maj + élément) : corps en tube qui suit le chemin parcouru, tête à mâchoire mobile, ailes ou nageoires.
   Une seule forme et une seule matière (matter, energy.js) pour les six ; LOOK change la silhouette. Aucun effet sur le jeu. */
import * as THREE from 'three';
import { NOISE } from './tex.js';
import { uni } from '../world/terrain.js';
import { clamp, damp, lerp } from '../logic/util.js';
import { ELS } from '../logic/spells.js';
import { GLOW } from './show.js';
import { MATTER } from './energy.js';
const R = Math.random, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), TAU = Math.PI * 2;
/* r : grosseur, len : longueur (m), und : ondulation, uf : ondulations sur la longueur, zig : ondulation en zigzag, wing : envergure d'une aile, chord : largeur, scal : creux entre les doigts, rag : bord déchiqueté, crest : crête, fx : traînée, horn : cornes et crête */
const LOOK = {
  F: { r: 1, len: 9, und: 0.28, uf: 1.6, zig: 0, wing: 4.4, chord: 2.7, scal: 0.4, rag: 0.55, crest: 0.42, fx: 'F', horn: '#2a0f0c' },
  E: { r: 0.85, len: 13, und: 0.7, uf: 2.4, zig: 0, wing: 2.5, chord: 2.2, scal: 0.25, rag: 0.3, crest: 0.6, fx: 'E', horn: '#bfeeff' },
  T: { r: 1.4, len: 8, und: 0.15, uf: 1.2, zig: 0, wing: 3.7, chord: 2.9, scal: 0.3, rag: 0.12, crest: 0.75, fx: 'T', horn: '#3c2c20' },
  V: { r: 0.72, len: 10, und: 0.45, uf: 1.8, zig: 0, wing: 5.8, chord: 2.2, scal: 0.6, rag: 0.6, crest: 0.25, fx: 'V', horn: '#f4fff9' },
  O: { r: 0.75, len: 10, und: 0.45, uf: 3, zig: 1, wing: 4.8, chord: 1.9, scal: 0.75, rag: 0.35, crest: 0.6, fx: 'O', horn: '#e6d6ff' },
  G: { r: 0.95, len: 9, und: 0.25, uf: 1.6, zig: 0, wing: 4.4, chord: 2.5, scal: 0.55, rag: 0.08, crest: 0.95, fx: 'snow', horn: '#dff8ff' },
};
const N = 34, S = 10, U = 12, W = 5, PTS = 90, GAP = 0.2; // anneaux et côtés du corps, mailles d'une aile, points du chemin et leur écart
const thick = (u) => (u < 0.08 ? lerp(0.3, 0.27, u / 0.08) : u < 0.3 ? lerp(0.27, 0.52, Math.sin((u - 0.08) / 0.22 * Math.PI / 2)) : 0.52 * (1 - (u - 0.3) / 0.7) ** 0.85 + 0.015);
const VS = 'attribute vec3 d; varying vec3 vd, vw; void main(){ vd = d; vec4 w = modelMatrix * vec4(position, 1.); vw = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
/* d.xy : coordonnées de matière ; d.z : 0 corps, 1 corne ou griffe, 2 œil, 3 aile (d.x de 0 à 1 vers la pointe, d.y de 0 à 1 vers l'arrière) */
const FS = MATTER + `uniform float el, k, rag, day, hot; uniform vec3 glow, horn, sun; varying vec3 vd, vw;
  void main(){ vec3 no = normalize(cross(dFdx(vw), dFdy(vw))), vi = normalize(cameraPosition - vw); if (dot(no, vi) < 0.) no = -no; float rim = pow(1. - max(0., dot(no, vi)), 2.5), di = (.42 + .75 * max(0., dot(no, sun)) + .16 * no.y) * mix(.62, 1., day); vec3 c; float n = texture2D(nz, vd.xy * .23 + time * .03).r;
    if (n > k * 1.3 - .15) discard;
    if (vd.z > 2.5) { float t = texture2D(nz, vec2(vd.x * 1.7, vd.y * .5 - time * .5)).r, e = 1. - vd.y; if (vd.y > .55 && t * rag * 1.6 > e * 1.1 + .16 * (1. - rag)) discard;
      float b = abs(fract(vd.x * 4. + .02) - .5) * 2., bone = smoothstep(.86, .97, b) * (1. - vd.y * .55) + smoothstep(.12, .03, vd.y); c = matter(el, vec2(vd.x * 5., vd.y * 2.6 - time * .4), time) * (.5 + .5 * di) * (.7 + .5 * (1. - vd.y)); c = mix(c, glow * .55 + .12, clamp(bone, 0., 1.) * .8) + glow * smoothstep(.25, 0., e) * .7; }
    else if (vd.z > 1.5) c = mix(glow, vec3(1., .97, .8), .75) * 1.7;
    else if (vd.z > .5) c = horn * di * mix(.6, 1.25, vd.y) + glow * (rim * .4 + pow(1. - vd.y, 3.) * .25);
    else { vec2 q = vec2(vd.x * 7., vd.y * 2.6), s = vec2(q.x + step(1., mod(q.y, 2.)) * .5, q.y); vec2 f = vec2(fract(s.x) - .5, fract(s.y)); float sc = smoothstep(.56, .34, length(vec2(f.x, f.y * .75))), ventre = smoothstep(.16, .05, abs(fract(vd.x) - .75));
      c = matter(el, vec2(vd.x * 3.2, vd.y * .8), time) * (di + .12) * mix(.42, 1.12, sc); c = mix(c, glow * .45 * di + c * .5, ventre * .6) + glow * (1. - sc) * .16; }
    c += glow * rim * .85 + vec3(1.) * hot * .8; gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
  }`;
/* tête : museau vers +Z ; chaque morceau est un volume simple étiré */
const head = () => {
  const P = [], D = [], J = []; const put = (g, z, f, jaw = 0) => { g = g.index ? g.toNonIndexed() : g; const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const p = f(V(a.getX(i), a.getY(i), a.getZ(i))); P.push(p.x, p.y, p.z); D.push((Math.abs(p.x) + p.y) * 0.45, z === 1 ? clamp(a.getY(i) + 0.5, 0, 1) : p.z * 1.9, z); J.push(jaw); } };
  const box = (w, h, l, x, y, z, t = 1, th = t, o = 0, jaw = 0) => put(new THREE.BoxGeometry(1, 1, 1, 1, 1, 2), 0, (p) => { const k = p.z + 0.5; return V(p.x * w * lerp(1, t, k) + x, p.y * h * lerp(1, th, k) + y, p.z * l + z); }, jaw);
  const horn = (x, y, z, l, w, dir, bend = 0, jaw = 0) => { const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()); put(new THREE.ConeGeometry(w, 1, 5, 3), 1, (p) => { const h = p.y + 0.5; return V(p.x, h * l, p.z).applyQuaternion(q).add(V(x, y + bend * h * h, z)); }, jaw); };
  box(0.62, 0.5, 0.75, 0, 0.1, 0.1, 0.86, 0.9); box(0.52, 0.3, 0.95, 0, 0.12, 0.9, 0.5, 0.6); box(0.26, 0.12, 0.3, 0, 0.27, 1.22, 0.7, 0.5); box(0.46, 0.15, 1, 0, -0.14, 0.8, 0.45, 0.6, 0, 1);
  for (const s of [-1, 1]) { horn(s * 0.24, 0.3, -0.12, 1.15, 0.1, V(s * 0.35, 0.45, -1), 0.28); horn(s * 0.33, 0.08, -0.16, 0.62, 0.075, V(s * 0.9, 0.1, -1), 0.12); horn(s * 0.27, 0.32, 0.3, 0.3, 0.07, V(s * 0.3, 0.7, -0.8)); horn(s * 0.15, 0.28, 1.25, 0.16, 0.045, V(s * 0.2, 1, -0.4)); for (let i = 0; i < 3; i++) { horn(s * (0.2 - i * 0.035), 0.0, 0.75 + i * 0.22, -0.16, 0.035, UP); horn(s * (0.17 - i * 0.03), -0.09, 0.72 + i * 0.22, 0.13, 0.03, UP, 0, 1); } put(new THREE.OctahedronGeometry(0.085), 2, (p) => V(p.x * 0.6 + s * 0.29, p.y * 0.75 + 0.2, p.z * 1.4 + 0.42)); }
  return { p: new Float32Array(P), d: new Float32Array(D), j: J };
};
export class Dragon {
  constructor(G) {
    this.G = G; this.on = false; this.k = 0; this.el = 'F'; this.pts = []; this.mouth = V(); this.dir = V(0, 0, 1); this.roll = this.open = this.ph = this.t = 0;
    this.u = { nz: { value: NOISE }, time: uni.time, el: { value: 0 }, k: { value: 0 }, rag: { value: 0 }, day: { value: 1 }, hot: { value: 0 }, glow: { value: new THREE.Color() }, horn: { value: new THREE.Color() }, sun: { value: V(0, 1, 0) } }; const mat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide });
    const mesh = (n, d, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('d', new THREE.BufferAttribute(d, 3)); if (ix) g.setIndex(ix); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; m.castShadow = true; m.userData.noLod = true; G.scene.add(m); return m; };
    const bd = [], bi = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= S; j++) { bd.push(j / S, i * 0.42, 0); if (i < N && j < S) { const a = i * (S + 1) + j, b = a + S + 1; bi.push(a, b, a + 1, a + 1, b, b + 1); } } this.body = mesh((N + 1) * (S + 1), new Float32Array(bd), bi);
    const wd = [], wi = []; for (let s = 0; s < 2; s++) for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) { wd.push(i / U, j / W, 3); if (i < U && j < W) { const a = (s * (U + 1) + i) * (W + 1) + j, b = a + W + 1; wi.push(a, b, a + 1, a + 1, b, b + 1); } } this.wings = mesh(2 * (U + 1) * (W + 1), new Float32Array(wd), wi);
    this.H = head(); this.head = mesh(this.H.p.length / 3, this.H.d); this.crest = mesh(3 * (N - 4) * 2, new Float32Array(18 * (N - 4)).map((_, i) => (i % 3 === 2 ? 1 : i % 9 === 4 ? 1 : 0))); this.all = [this.body, this.wings, this.head, this.crest]; this.tips = [[], []];
  }
  start(el, p, yaw) {
    this.el = el; this.L = LOOK[el]; this.on = true; this.k = 0; this.t = 0; this.ph = 0; this.tips = [[], []]; this.dir.set(Math.sin(yaw), 0.3, Math.cos(yaw)).normalize(); this.u.el.value = ELS.indexOf(el); this.u.glow.value.set(GLOW[el]); if (el === 'T') this.u.glow.value.multiplyScalar(0.4); this.u.horn.value.set(this.L.horn); this.u.rag.value = this.L.rag; this.u.hot.value = 1;
    // chemin de départ : une spirale autour d'Elian, d'où le corps se déroule
    this.pts = []; for (let i = 0; i < PTS; i++) { const a = yaw - i * 0.16, r = Math.min(1.6, i * 0.06); this.pts.push(V(p.x - Math.sin(yaw) * Math.min(i, 6) * GAP * 0.4 - Math.sin(a) * r * 0.7, p.y + 1 - i * 0.012, p.z - Math.cos(yaw) * Math.min(i, 6) * GAP * 0.4 - Math.cos(a) * r * 0.7)); }
  }
  stop() { this.on = false; }
  /* point du chemin à la distance s (m) derrière la tête */
  at(s, o) { const i = clamp(s / GAP, 0, this.pts.length - 1.001), k = Math.floor(i); return o.copy(this.pts[k]).lerp(this.pts[k + 1], i - k); }
  /* p : pieds d'Elian, v : vitesse, turn : virage, fire : crache */
  update(dt, p, v, turn, fire) {
    const G = this.G, L = this.L, sky = G.sky, sp = v.length(), P0 = this.pts; this.t += dt; this.k = Math.min(1, this.k + dt * 2.6); this.u.k.value = this.k; this.u.hot.value = Math.max(0, this.u.hot.value - dt * 2.2); this.u.day.value = 1 - sky.night * 0.75; this.u.sun.value.copy(sky.d).normalize();
    A.set(p.x, p.y + 1, p.z); if (sp > 1) this.dir.lerp(B.copy(v).divideScalar(sp), 1 - Math.exp(-9 * dt)).normalize(); this.roll = damp(this.roll, clamp(turn * 1.6, -0.9, 0.9), 5, dt); this.open = damp(this.open, fire ? 1 : 0.12 + 0.1 * Math.sin(this.t * 3), 14, dt); const climb = clamp(v.y / 18, -0.6, 1); this.ph += dt * (7 + 6 * Math.max(0, climb) - 3 * Math.max(0, -climb));
    if (this.k > 0.5 && Math.sin(this.ph) > 0.9 && G.audio.gate('aile', 380)) G.audio.play('wing', 0.5);
    // chemin : la tête avance, le reste suit exactement où elle est passée
    while (A.distanceTo(P0[0]) > GAP) { const q = P0.pop(); q.copy(P0[0]).addScaledVector(C.copy(A).sub(P0[0]).normalize(), GAP); P0.unshift(q); }
    const len = L.len * (0.25 + 0.75 * this.k), b = this.body.geometry.attributes.position, cr = this.crest.geometry.attributes.position; let side = SD.crossVectors(UP, this.dir).normalize(), chestP = null; F0.copy(A);
    for (let i = 0; i <= N; i++) {
      const u = i / N, s = u * len; this.at(s, Q).add(C.copy(A).sub(P0[0]).multiplyScalar(1 - u)); this.at(s + 0.5, B); T.copy(Q).sub(B); if (T.lengthSq() < 1e-6) T.copy(this.dir); T.normalize(); X.crossVectors(UP, T); if (X.lengthSq() < 1e-4) X.copy(side); X.normalize(); Y.crossVectors(T, X); const w = u * L.uf * TAU - this.t * 6, sn = L.zig ? Math.asin(Math.sin(w)) * 0.64 : Math.sin(w), am = L.und * Math.min(1, u * 3) * (0.5 + 0.7 * u);
      Q.addScaledVector(X, sn * am).addScaledVector(Y, Math.cos(w * 0.7) * am * 0.4); const ro = this.roll * (1 - u), c = Math.cos(ro), si = Math.sin(ro); B.copy(X).multiplyScalar(c).addScaledVector(Y, si); Y.multiplyScalar(c).addScaledVector(X, -si); X.copy(B); const r = thick(u) * L.r * (0.3 + 0.7 * this.k);
      for (let j = 0; j <= S; j++) { const a = j / S * TAU, x = Math.cos(a) * r, y = Math.sin(a) * r * 1.08; b.setXYZ(i * (S + 1) + j, Q.x + X.x * x + Y.x * y, Q.y + X.y * x + Y.y * y, Q.z + X.z * x + Y.z * y); }
      if (i === 7) { CH.copy(Q); CX.copy(X); CY.copy(Y); CT.copy(T); chestP = r; } if (i === 0) { F0.copy(Q); }
      // crête : deux triangles par anneau, penchés vers l'arrière ; au bout, l'empennage
      if (i > 1 && i < N - 2) { const e = (i - 2) * 6, h = L.crest * this.k * (0.45 + 0.55 * Math.sin(u * 3)) * (i % 2 ? 1 : 0.6), l = len / N * 0.9; for (let q = 0; q < 2; q++) { const z = q ? 1 : -1; B.copy(Q).addScaledVector(Y, r * 0.8); cr.setXYZ(e + q * 3, B.x + X.x * 0.07 * z + T.x * l, B.y + X.y * 0.07 * z + T.y * l, B.z + X.z * 0.07 * z + T.z * l); C.copy(B).addScaledVector(Y, r * 0.2 + h).addScaledVector(T, -h * 0.9); cr.setXYZ(e + q * 3 + 1, C.x, C.y, C.z); cr.setXYZ(e + q * 3 + 2, B.x - T.x * l * 0.4, B.y - T.y * l * 0.4, B.z - T.z * l * 0.4); } }
    }
    b.needsUpdate = cr.needsUpdate = true;
    // tête : regarde dans le sens du vol, ou vers la cible quand elle crache
    Z.copy(this.dir).lerp(fire ? G.player.aimDir : this.dir, 0.75).normalize(); X.crossVectors(UP, Z).normalize(); Y.crossVectors(Z, X); const hs = 0.95 * Math.sqrt(L.r) * (0.35 + 0.65 * this.k), hp = this.head.geometry.attributes.position, H = this.H, co = Math.cos(this.open * 0.55), so = Math.sin(this.open * 0.55);
    for (let i = 0; i < hp.count; i++) { let x = H.p[i * 3], y = H.p[i * 3 + 1], z = H.p[i * 3 + 2]; if (H.j[i]) { const dy = y + 0.1, dz = z - 0.3; y = -0.1 + dy * co - dz * so; z = 0.3 + dz * co + dy * so; } x *= hs; y *= hs; z *= hs; hp.setXYZ(i, F0.x + X.x * x + Y.x * y + Z.x * z, F0.y + X.y * x + Y.y * y + Z.y * z, F0.z + X.z * x + Y.z * y + Z.z * z); } hp.needsUpdate = true; this.mouth.copy(F0).addScaledVector(Z, 1.35 * hs).addScaledVector(Y, -0.05);
    // ailes : la courbure court de l'épaule vers la pointe, en retard sur le battement
    const wp = this.wings.geometry.attributes.position, gl = clamp(-climb * 1.4, 0, 0.8), am = (0.62 - 0.4 * gl), du = L.wing * this.k / U; for (let s = 0; s < 2; s++) { const z = s ? 1 : -1; let x = chestP * 0.7, y = chestP * 0.45; for (let i = 0; i <= U; i++) { const u = i / U, an = 0.22 + am * Math.sin(this.ph - u * 1.5) + 0.25 * gl - u * u * 0.35; if (i) { x += Math.cos(an) * du; y += Math.sin(an) * du; } const lead = 0.55 + Math.sin(Math.min(1, u * 1.9) * Math.PI) * 0.7 - u * u * 1.7, sc = 1 - L.scal * (0.5 - 0.5 * Math.cos(u * 4 * TAU)) * (0.4 + 0.6 * u), ch = L.chord * this.k * Math.max(0.05, (1 - u) ** 0.55) * sc; for (let j = 0; j <= W; j++) { const w = j / W, f = lead - ch * w, yy = y - w * ch * 0.34 - Math.sin(w * Math.PI) * 0.12 + 0.18 * w * Math.sin(this.ph - u * 2 - w * 2); wp.setXYZ((s * (U + 1) + i) * (W + 1) + j, CH.x + CX.x * x * z + CY.x * yy + CT.x * f, CH.y + CX.y * x * z + CY.y * yy + CT.y * f, CH.z + CX.z * x * z + CY.z * yy + CT.z * f); } } const T1 = this.tips[s], e = (s * (U + 1) + U) * (W + 1); T1.unshift(V(wp.getX(e), wp.getY(e), wp.getZ(e))); if (T1.length > 11) T1.pop(); } wp.needsUpdate = true;
    for (const m of this.all) m.visible = true;
    // traînée, lumière et effets propres à l'élément
    const fx = G.fx, el = this.el, E = fx.E; if (E && this.k > 0.6) { for (const t of this.tips) E.trail(t, 0.045, el, G.cam, 0.4); } for (let i = 0; i < 3 * fx.q; i++) { const j = ((R() * (N + 1)) | 0) * (S + 1) + ((R() * S) | 0); fx.one(R() < 0.25 && el === 'F' ? 'ember' : L.fx, b.getX(j), b.getY(j), b.getZ(j), el === 'O' ? 0.5 : 0.75, -v.x * 0.05, 0, -v.z * 0.05); }
    if (el === 'O' && R() < 0.35) { const g = () => { const j = ((R() * N) | 0) * (S + 1) + ((R() * S) | 0); return V(b.getX(j), b.getY(j), b.getZ(j)); }; fx.arc(g(), g(), 'O', 0.03, 0.1); } if (el === 'T') for (let i = 0; i < 5; i++) { const a = this.t * 2.4 + i * 1.257; fx.draw('rock', CH.x + Math.cos(a) * 1.9, CH.y + Math.sin(a * 1.3 + i) * 0.7, CH.z + Math.sin(a) * 1.9, 0.13 + 0.05 * (i % 3), null, '#8a7a69'); }
  }
  /* à chaque image du jeu, avant update : caché tant que personne ne le redessine */
  begin() { for (const m of this.all) m.visible = false; }
}
const A = V(), B = V(), C = V(), Q = V(), T = V(), X = V(), Y = V(), Z = V(), SD = V(), F0 = V(), CH = V(), CX = V(), CY = V(), CT = V();
