/* Mise en scène des sorts : cercles magiques posés sur le relief, ondes, colonnes, dômes, hélices et signes.
   Un seul jeu de formes pour toutes les fusions, coloré par leurs éléments ; plus il y a d'éléments, plus c'est grand. Aucun effet sur les dégâts. */
import * as THREE from 'three';
import { NOISE, CIRCLE, SIGNS } from './tex.js';
import { uni, height, waterLevel } from '../world/terrain.js';
import { clamp, sstep } from '../logic/util.js';
import { ELS } from '../logic/spells.js';
const R = Math.random, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), top = (x, z) => Math.max(height(x, z), waterLevel(x, z)), OUT = (k) => 1 - (1 - k) ** 3;
// couleurs lumineuses, plus vives que celles de l'interface
export const GLOW = { F: '#ff5a14', E: '#2f9dff', T: '#ffab45', V: '#7dffc9', O: '#a66bff', G: '#9af0ff' };
const COL = Object.fromEntries(ELS.map((e) => [e, new THREE.Color(GLOW[e])]));
const PAR = `uniform vec3 cs[6]; uniform float n, k, q, time; uniform sampler2D nz;
  vec3 tint(float a) { a = fract(a) * n; int i = int(a), j = int(mod(float(i) + 1., n)); return mix(cs[i], cs[j], smoothstep(.3, .7, fract(a))); }
  void show(vec3 c, float a) { gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * a, a * .5); }\n`;
const SH = {
  // q < 0 : onde de choc ; sinon cercle magique, q = force des fissures
  decal: ['varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', `uniform float f; uniform sampler2D ci; varying vec2 p;
    void main(){ float d = length(p), a = atan(p.y, p.x) / 6.2832 + .5; if (d > 1.) discard; vec3 c = tint(a + time * .06);
      if (q < 0.) { float w = texture2D(nz, vec2(a * 5., d * 1.2 - time * .4)).r, e = f * (.9 + .14 * w); float b = smoothstep(e - .42, e, d) * (1. - smoothstep(e, e + .035, d)); show(mix(c, vec3(1.), smoothstep(e - .05, e, d) * .55), b * b * b * (.25 + .9 * w) * k * .85); return; }
      float s = sin(time * .5), o = cos(time * .5); mat2 m = mat2(o, s, -s, o); vec2 u1 = m * p * .5 + .5, u2 = p * m * .5 + .5; float r1 = texture2D(ci, u1).r + texture2D(ci, u1, 4.).r * .5, r2 = texture2D(ci, u2).g + texture2D(ci, u2, 4.).g * .5; float l = (r1 + r2) * smoothstep(0., .06, f * 1.06 - fract(a + time * .1));
      float cr = q * (1. - smoothstep(0., .16, texture2D(nz, p * 1.4).g)) * (1. - d) * smoothstep(d - .1, d, f), g = .2 * (1. - d) * f + .35 * exp(-pow((d - fract(time * .7)) * 14., 2.)) * (1. - d);
      show(mix(c, vec3(1.), clamp(l * l * .4 + cr * .3, 0., .6)), clamp(l * .95 + cr * 1.4 + g, 0., 1.) * k); }`],
  beam: ['varying vec2 u; varying vec3 vn, ve; void main(){ u = uv; vn = normalMatrix * normal; vec4 v = modelViewMatrix * vec4(position, 1.); ve = -v.xyz; gl_Position = projectionMatrix * v; }', `varying vec2 u; varying vec3 vn, ve;
    void main(){ float c = abs(dot(normalize(vn), normalize(vec3(ve.x, 0., ve.z)))); float s = texture2D(nz, vec2(u.x * 3. + u.y * .8, u.y * q - time * 1.8)).r, s2 = texture2D(nz, vec2(u.x * 2. - u.y, u.y * q * .5 - time * 1.1)).g; float a = smoothstep(.1, .9, c) * (.4 + .9 * s) * smoothstep(1., .35, u.y) * k; show(mix(tint(u.x + u.y * 2. - time * .4), vec3(1.), clamp(pow(c, 5.) * .5 + (1. - smoothstep(0., .2, s2)) * .35, 0., .8)), clamp(a, 0., 1.)); }`],
  dome: ['varying vec3 o, vn, ve; void main(){ o = position; vn = normalMatrix * normal; vec4 v = modelViewMatrix * vec4(position, 1.); ve = -v.xyz; gl_Position = projectionMatrix * v; }', `varying vec3 o, vn, ve;
    void main(){ float r = pow(1. - abs(dot(normalize(vn), normalize(ve))), 2.2), a = atan(o.z, o.x) / 6.2832 + .5; float w = 1. - smoothstep(0., .22, texture2D(nz, vec2(a * 4., o.y * .9 + time * .25)).g); show(mix(tint(a + o.y * .3 + time * .2), vec3(1.), r * .5), clamp(r * .9 + w * .38 * (.35 + r), 0., 1.) * k); }`],
  // six brins ; ceux au-delà de n restent repliés. rr : rayon bas, haut ; tw : tours, largeur
  helix: ['attribute vec3 h; uniform vec2 rr, tw; uniform float n, time, H; varying vec3 v; void main(){ v = h; float on = step(h.z + .5, n), a = h.x * tw.x * 6.2832 + h.z / n * 6.2832 - time * 5., r = mix(rr.x, rr.y, h.x * h.x); vec3 p = vec3(cos(a) * r, h.x * H + h.y * tw.y * (.3 + h.x), sin(a) * r) * on; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', `varying vec3 v;
    void main(){ float e = 1. - abs(v.y), w = texture2D(nz, vec2(v.x * 5. - time * 1.4, v.y * .3 + v.z * .37)).r, a = smoothstep(0., .8, e * (.5 + w)) * smoothstep(q, q - .12, v.x) * smoothstep(0., .06, v.x) * smoothstep(1., .7, v.x) * k; show(mix(cs[int(v.z + .5)], vec3(1.), pow(e, 3.) * .85), clamp(a * 1.3, 0., 1.)); }`],
};
const GRID = 20;
export class Show {
  constructor(G) {
    this.G = G; this.L = []; this.P = {}; const S = G.scene, mk = (k, n, geo, ex = {}) => { this.P[k] = []; for (let i = 0; i < n; i++) { const u = { cs: { value: ELS.map(() => new THREE.Color()) }, n: { value: 1 }, k: { value: 0 }, q: { value: 0 }, f: { value: 1 }, H: { value: 1 }, rr: { value: new THREE.Vector2(1, 1) }, tw: { value: new THREE.Vector2(2, 0.5) }, time: uni.time, nz: { value: NOISE }, ci: { value: CIRCLE } };
      const m = new THREE.Mesh(k === 'decal' ? geo.clone() : geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: SH[k][0], fragmentShader: PAR + SH[k][1], transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, ...ex })); m.visible = false; m.frustumCulled = false; m.userData.noLod = true; m.renderOrder = k === 'decal' ? 4 : 7; m.u = u; S.add(m); this.P[k].push(m); } };
    mk('decal', 12, new THREE.PlaneGeometry(2, 2, GRID, GRID).rotateX(-Math.PI / 2), { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); const cy = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0); mk('beam', 8, cy, { side: THREE.FrontSide }); mk('dome', 4, new THREE.SphereGeometry(1, 32, 18));
    const h = [], ix = [], n = 72; for (let s = 0; s < 6; s++) for (let i = 0; i <= n; i++) { h.push(i / n, -1, s, i / n, 1, s); if (i < n) { const a = (s * (n + 1) + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(h, 3)); hg.setAttribute('h', new THREE.Float32BufferAttribute(h, 3)); hg.setIndex(ix); mk('helix', 6, hg);
    this.P.sign = []; for (let i = 0; i < 18; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: SIGNS.F, transparent: true, depthWrite: false, fog: false })); m.visible = false; m.userData.noLod = true; m.renderOrder = 9; S.add(m); this.P.sign.push(m); }
  }
  /* prend une forme libre ; f(m, k, t) à chaque image, k de 0 à 1. Rien si tout est pris. */
  add(kind, els, dur, f) { const m = this.P[kind].find((o) => !o.busy); if (!m) return null; m.busy = true; m.visible = true; if (m.u) { els.forEach((e, i) => m.u.cs.value[i].copy(COL[e])); m.u.n.value = els.length; } const a = { m, t: 0, dur, f }; f(m, 0, 0); this.L.push(a); return a; }
  /* pose la grille sur le relief */
  lay(m, p, r) { const a = m.geometry.attributes.position; m.position.set(p.x, 0, p.z); m.scale.set(r, 1, r); for (let i = 0; i < a.count; i++) a.setY(i, top(p.x + a.getX(i) * r, p.z + a.getZ(i) * r) + 0.12 + r * 0.006); a.needsUpdate = true; }
  circle(p, r, els, dur, crack = 0) { const a = this.add('decal', els, dur, (m, k, t) => { m.u.f.value = OUT(Math.min(1, t / Math.min(0.55, dur * 0.4))); m.u.k.value = Math.min(1, (dur - t) / Math.min(0.6, dur * 0.4)); m.u.q.value = crack; }); if (a) this.lay(a.m, p, r); return a; }
  shock(p, r, els, dur = 0.7) { const a = this.add('decal', els, dur, (m, k) => { m.u.f.value = 0.08 + 0.88 * OUT(k); m.u.k.value = (1 - k) ** 0.8; m.u.q.value = -1; }); if (a) this.lay(a.m, p, r); return a; }
  beam(p, r, H, els, dur) { const x = p.x, z = p.z, y = p.y ?? top(x, z); return this.add('beam', els, dur, (m, k) => { const w = r * (k < 0.15 ? OUT(k / 0.15) : 1 - 0.75 * ((k - 0.15) / 0.85) ** 1.6); m.position.set(x, y - 1, z); m.scale.set(w, H * OUT(Math.min(1, k * 6)), w); m.u.k.value = Math.min(1, (1 - k) * 2.2); m.u.q.value = H * 0.035; }); }
  dome(p, r, els, dur = 0.7) { const c = V(p.x, p.y ?? top(p.x, p.z), p.z); return this.add('dome', els, dur, (m, k) => { m.position.copy(c); m.scale.setScalar(0.3 + r * OUT(k)); m.u.k.value = (1 - k) ** 1.3; }); }
  /* p : point ou fonction qui le donne (hélice qui suit quelque chose) */
  helix(p, els, dur, r0, r1, H, turns = 2, w = 0.5) { const at = typeof p === 'function' ? p : ((c) => () => c)(V(p.x, p.y, p.z)); return this.add('helix', els, dur, (m, k, t) => { m.position.copy(at()); const g = m.u; g.rr.value.set(r0, r1); g.tw.value.set(turns, w); g.H.value = H; g.q.value = 1.15 * OUT(Math.min(1, t / Math.min(0.7, dur * 0.6))); g.k.value = Math.min(1, (dur - t) / Math.min(0.5, dur * 0.4)); }); }
  signs(p, els, r, H, size, dur) { const c = V(p.x, p.y, p.z); els.forEach((e, i) => { const a = this.add('sign', els, dur, (m, k, t) => { const q = i / els.length * 6.2832 + t * (1.2 + k * 3), d = r * (0.25 + 0.75 * OUT(Math.min(1, k * 3))) * (k > 0.75 ? 1 - (k - 0.75) * 3 : 1); m.position.set(c.x + Math.cos(q) * d, c.y + H * (0.35 + 0.65 * sstep(0, 0.8, k)), c.z + Math.sin(q) * d); m.scale.setScalar(size * Math.min(1, k * 8)); m.material.opacity = Math.min(1, (1 - k) * 4); }); if (a) { a.m.material.map = SIGNS[e]; a.m.material.color.copy(COL[e]).lerp(new THREE.Color('#fff'), 0.25); } }); }
  sky(v, dur) { this.dk = { v, t: 0, dur }; }
  flash(v) { if (!this.G.opt.calm) this.G.sky.flash = Math.max(this.G.sky.flash || 0, v); }
  // ---------- mises en scène ----------
  /* boule d'un seul élément qui touche */
  hit(p, el, r) { this.shock(p, r * 2.3, [el], 0.55); this.dome(p, r * 1.15, [el], 0.4); }
  /* déplacement élémentaire, salto */
  step(el, p) { this.circle(p, 2.1, [el], 0.75); this.shock(p, 3.4, [el], 0.5); this.helix(p, [el, el], 0.6, 0.5, 1.5, 2.8, 1.3, 0.22); }
  /* départ d'une fusion, autour du joueur */
  launch(els) { const P = this.G.player, n = els.length, big = n > 2; this.G.audio.launch(els); this.circle(P.pos, big ? 4 : 2.6, els, big ? 1.1 : 0.7); this.helix(() => P.pos, els, big ? 1 : 0.65, 0.7, big ? 2.4 : 1.4, big ? 5.5 : 3.4, 1.8, big ? 0.36 : 0.24); if (big) this.shock(P.pos, 7, els, 0.6); }
  /* une fusion s'ouvre en p */
  fuse(p, els, r) {
    const G = this.G, fx = G.fx, n = els.length, g = V(p.x, top(p.x, p.z), p.z), near = clamp(1 - g.distanceTo(G.player.pos) / 90, 0.15, 1); G.audio.fuse(els, near);
    if (n === 2) { const Q = clamp(r * 1.2, 5, 9); this.circle(g, Q, els, 1.5); this.shock(g, Q * 1.5, els, 0.8); this.dome(p, Q * 0.62, els, 0.55); this.helix(g, els, 1.15, 0.8, 2.8, 10, 2, 0.5); for (const e of els) fx.burst(V(g.x, g.y + 1, g.z), e, 14, 9, 0.9); fx.light(p, els[0], 130, 0.5); G.player.shake = Math.max(G.player.shake, 0.4 * near); return; }
    const Q = clamp(r * 1.35, 10, 15) * (n > 3 ? 1.35 : 1), T = 2.9; this.sky(0.6, 1.8); this.flash(0.7); G.player.shake = Math.max(G.player.shake, 0.85 * near); this.circle(g, Q, els, T, 1); this.dome(p, Q * 0.95, els, 0.8); this.beam(g, 1.9, 75, els, 1.5); this.helix(g, els, 2.1, 1.6, 7, 27, 2.6, 1.1); this.signs(g, els, Q * 0.62, 7, 3, 2.5); fx.light(p, els[0], 260, 0.9);
    els.forEach((e, i) => G.later(0.02 + i * 0.17, () => { this.shock(g, Q * (1.15 + i * 0.3), [e], 0.85); fx.burst(V(g.x, g.y + 1.2, g.z), e, 24, 13, 1.3); for (let j = 0; j < 10 * fx.q; j++) { const a = R() * 6.28, d = R() * 2; fx.one(e, g.x + Math.cos(a) * d, g.y + 1, g.z + Math.sin(a) * d, 0.95, Math.cos(a) * 3, 13 + R() * 13, Math.sin(a) * 3); } }));
    // pierres arrachées qui montent en tournant, puis retombent
    const S = Array.from({ length: 12 }, () => [R() * 6.28, Q * (0.25 + R() * 0.6), 0.22 + R() * 0.4, 3 + R() * 6, R() * 0.35]), q = new THREE.Quaternion(), E = new THREE.Euler(); G.cast.run((dt, a) => { const t = a.t; for (const s of S) { const u = clamp((t - s[4]) / 1.9, 0, 1), h = Math.sin(u * Math.PI) * s[3]; if (u <= 0 || u >= 1) continue; const w = s[0] + t * 1.7; fx.draw('rock', g.x + Math.cos(w) * s[1], g.y + h, g.z + Math.sin(w) * s[1], s[2] * Math.min(1, (1 - u) * 5), q.setFromEuler(E.set(t * 3 + s[0], t * 2, 0)), '#d8c4a8'); } return t < 2.3; });
  }
  // ---------- les six éléments : charge, naissance, tornade, final ----------
  sixCharge(p) { const g = V(p.x, top(p.x, p.z), p.z); this.circle(g, 36, ELS, 5.4, 1.2); this.circle(this.G.player.pos, 6, ELS, 4.2); ELS.forEach((e, i) => this.G.later(0.15 + i * 0.5, () => { const a = i / 6 * 6.2832, q = V(g.x + Math.cos(a) * 25, 0, g.z + Math.sin(a) * 25); q.y = top(q.x, q.z); this.beam(q, 2.6, 95, [e], 4.6 - i * 0.5); this.shock(q, 12, [e], 0.9); this.signs(V(q.x, q.y + 5, q.z), [e], 0.1, 9, 8, 4.4 - i * 0.5); this.G.audio.big(e, 0.8); this.G.fx.burst(V(q.x, q.y + 1, q.z), e, 24, 12, 1.6); this.G.player.shake = Math.max(this.G.player.shake, 0.4); })); this.helix(g, ELS, 4.4, 25, 3, 48, 1.4, 1.6); }
  sixBirth(p, dur) {
    const G = this.G, c = () => p; this.flash(1); G.player.shake = 1; this.dome(p, 46, ELS, 1.4); this.beam(V(p.x, p.y, p.z), 9, 150, ELS, 2.4); ELS.forEach((e, i) => G.later(i * 0.12, () => this.shock(p, 30 + i * 7, [e], 1.3))); this.helix(c, ELS, dur, 11, 52, 64, 1.5, 3);
    // cercle dans le ciel, au-dessus de la tornade
    const a = this.add('decal', ELS, dur, (m, k, t) => { m.position.set(p.x, p.y + 34 + 28 * OUT(Math.min(1, t / 3)), p.z); m.u.f.value = OUT(Math.min(1, t / 2)); m.u.k.value = Math.min(1, dur - t); m.u.q.value = 0.8; }); if (a) { a.m.scale.set(84, 1, 84); const y = a.m.geometry.attributes.position; for (let i = 0; i < y.count; i++) y.setY(i, 0); y.needsUpdate = true; } G.audio.fuse(ELS, 1);
  }
  sixTurn(p, e) { this.shock(p, 48, [e], 1.4); this.signs(V(p.x, p.y + 8, p.z), [e, e, e], 26, 24, 13, 1.9); this.G.audio.big(e, 0.9); }
  sixEnd(p) { const G = this.G; this.flash(1.2); G.player.shake = 1.2; this.circle(p, 60, ELS, 4.6, 1.2); this.dome(p, 110, ELS, 2.4); this.beam(V(p.x, p.y, p.z), 16, 220, ELS, 3.6); this.helix(p, ELS, 3.4, 8, 60, 110, 2, 5); this.signs(V(p.x, p.y + 8, p.z), ELS, 44, 34, 16, 3.8); ELS.forEach((e, i) => G.later(i * 0.22, () => { this.shock(p, 50 + i * 12, [e], 1.8); G.fx.burst(V(p.x, p.y + 4, p.z), e, 40, 26, 2.4); })); G.audio.fuse(ELS, 1); G.audio.play('final'); }
  /* fusion en charge : les éléments choisis tournent autour du joueur et se resserrent */
  charge(dt) {
    const G = this.G, c = G.caster, P = G.player; if (!(c.armed && c.els.length > 1)) { this.ct = 0; return; } this.ct = (this.ct || 0) + dt; const n = c.els.length, k = c.charge, d = 1.9 - 1.1 * k, w = G.time * (4 + 9 * k); c.els.forEach((e, i) => { const a = w + i / n * 6.2832, x = P.pos.x + Math.cos(a) * d, y = P.pos.y + 1.1 + Math.sin(a * 0.5 + i) * 0.4 + k * 0.5, z = P.pos.z + Math.sin(a) * d; G.fx.draw(e === 'T' ? 'rock' : e === 'F' ? 'lava' : 'orb', x, y, z, 0.13 + 0.12 * k, null, e === 'T' ? '#c99a5e' : e === 'F' ? null : GLOW[e]); G.fx.one(e, x, y, z, 0.45); }); if (this.ct > 0.25 && !(this.cc > G.time)) { this.cc = G.time + 0.85; this.circle(P.pos, 2.2 + n * 0.5 + k, c.els, 1); }
  }
  update(dt) {
    for (let i = this.L.length - 1; i >= 0; i--) { const a = this.L[i]; a.t += dt; if (a.t >= a.dur) { a.m.busy = a.m.visible = false; this.L.splice(i, 1); } else a.f(a.m, a.t / a.dur, a.t); }
    const D = this.dk; if (D && !this.G.cast.origin) { D.t += dt; this.G.sky.dark = D.v * Math.sin(Math.min(1, D.t / D.dur) * Math.PI); if (D.t >= D.dur) { this.dk = null; this.G.sky.dark = 0; } } this.charge(dt);
  }
  clear() { for (const a of this.L) a.m.busy = a.m.visible = false; this.L = []; this.dk = null; }
}
