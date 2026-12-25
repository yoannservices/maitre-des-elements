/* Formes lumineuses des cinématiques de fusion : cœurs (boule d'un élément, yin-yang, triskèle… jusqu'à six bras),
   éclats, anneaux, traînées, essaim de poussière d'étoiles et voile plein écran. Tout est créé au chargement. */
import * as THREE from 'three';
import { NOISE } from './tex.js';
import { uni } from '../world/terrain.js';
import { ELS } from '../logic/spells.js';
import { GLOW } from './show.js';
const N = 6, COL = Object.fromEntries(ELS.map((e) => [e, new THREE.Color(GLOW[e])]));
const OUT = `void put(vec3 c, float a, float solid) { gl_FragColor = vec4(max(c, 0.), 1.);
#include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * solid); }\n`;
/* matière d'un élément au point q, sans lumière. e : rang dans ELS (feu, eau, terre, vent, foudre, glace) */
export const MATTER = `uniform sampler2D nz; uniform float time;
  vec3 matter(float e, vec2 q, float t) {
    if (e < .5) { float a = texture2D(nz, q * .34 + vec2(t * .05, -t * .42)).r, b = texture2D(nz, q * .8 + a * .35 + vec2(-t * .08, -t * .8)).r, h = a * .75 + b * .55; vec3 c = mix(vec3(.22, .012, 0.), vec3(1., .16, .01), smoothstep(.3, .56, h)); c = mix(c, vec3(1., .56, .07), smoothstep(.54, .74, h)); return mix(c, vec3(1., .95, .62), smoothstep(.74, .95, h)) * 1.25; }
    if (e < 1.5) { vec2 u = q * .5 + vec2(t * .06, t * .1); float d = texture2D(nz, u * .7).r, w = texture2D(nz, u + d * .22).g, v = texture2D(nz, u * 1.6 - vec2(t * .12, 0.) - d * .15).g; float l = pow(1. - w, 5.) + pow(1. - v, 6.) * .7; return mix(vec3(.004, .05, .24), vec3(.02, .36, .92), smoothstep(.25, .8, d)) + vec3(.4, .85, 1.) * l * .9; }
    if (e < 2.5) { vec2 u = q * .42; vec4 a = texture2D(nz, u), b = texture2D(nz, u * 2.7 + .3); float cr = 1. - smoothstep(.02, .17, a.g); vec3 c = mix(vec3(.1, .055, .03), vec3(.5, .33, .19), a.r * .75 + b.r * .4) * (.55 + .6 * smoothstep(.1, .4, b.g)); return mix(c, vec3(1., .5, .1) * (1.1 + .5 * sin(t * 3. + a.r * 14.)), cr); }
    if (e < 3.5) { float l = length(q), a = atan(q.y, q.x) / 6.2832; float s = texture2D(nz, vec2(a * 2. + l * .55 - t * .5, l * 1.1 + t * .1)).r, f = texture2D(nz, vec2(a * 3. + l * .8 - t * .9, l * 2.3)).r; float h = s * .7 + f * .5; return mix(vec3(.01, .2, .17), vec3(.36, .95, .74), smoothstep(.35, .7, h)) + vec3(.8, 1., .93) * smoothstep(.68, .9, h); }
    if (e < 4.5) { float g = floor(t * 14.), a = texture2D(nz, q * .3 + fract(sin(g) * 7.31)).r, b = texture2D(nz, q * .5 + a * .3 - fract(cos(g) * 5.17)).r; float l = pow(1. - abs(a * 2. - 1.), 9.) + pow(1. - abs(b * 2. - 1.), 13.); return mix(vec3(.06, .008, .2), vec3(.3, .08, .82), a * .9) + vec3(.82, .7, 1.) * l * 1.3; }
    vec2 u = q * .48; vec4 a = texture2D(nz, u + vec2(t * .01, 0.)), b = texture2D(nz, u * 1.9 + .37); float fa = floor(a.g * 4. + b.r * 2.) / 5.; return mix(vec3(.05, .34, .6), vec3(.62, .92, 1.), fa * .7 + a.r * .3) + vec3(.85, .97, 1.) * ((1. - smoothstep(0., .08, a.g)) * .8 + smoothstep(.86, .97, b.b * .8 + .25 * sin(t * 2. + a.r * 30.)) * .7); }\n`;
const HEAD = MATTER + OUT + 'uniform vec3 cs[6]; uniform float id[6]; uniform float n, k; vec3 colOf(float i) { return cs[int(mod(i + .01, n))]; } float idOf(float i) { return id[int(mod(i + .01, n))]; }\n';
export const CORE = 2.7; // demi-côté du carré, en rayons du cœur
const BILL = 'uniform vec2 sq; uniform float r, roll; varying vec2 p; void main(){ p = position.xy; float s = sin(roll), c = cos(roll); vec4 v = modelViewMatrix * vec4(0., 0., 0., 1.); vec2 q = position.xy * sq * r; float d = min(r * 1.2, -v.z * .4); v.xyz *= 1. - d / max(-v.z, .01); q *= 1. - d / max(length(v.xyz) + d, .01); v.xy += vec2(q.x * c - q.y * s, q.x * s + q.y * c); gl_Position = projectionMatrix * v; }';
const SH = {
  /* n = 1 : boule d'un élément ; n = 2 : yin-yang ; au-delà : autant de virgules que d'éléments.
     rot : tour ; warp : bouillonne ; star, lobes : pointes ; crack : se fend ; frost : gèle ; hole : trou noir ; twist : bras enroulés ; hot : chauffé à blanc ; aur : couronne */
  core: [BILL, `varying vec2 p; uniform float rot, warp, star, lobes, crack, frost, hole, twist, hot, aur;
    void main(){ vec2 q = p; vec4 wv = texture2D(nz, q * .3 + vec2(time * .17, -time * .23)); q += (wv.rg - vec2(.5, .35)) * warp; float r = length(q), a = atan(q.y, q.x); r /= 1. + star * (.5 + .5 * cos(a * lobes + rot * .5)) - star * .3; if (r > ${CORE.toFixed(1)}) discard;
      float ri = min(r, 1.), z = sqrt(1. - ri * ri), sc = n > 1.5 ? fract((a - rot - acos(ri) - twist * (1. - ri) + log(max(r, 1.)) * 1.7) / 6.2832) * n : .5, i = min(floor(sc), n - 1.), f = sc - i;
      float cr = cos(rot * .9), sr = sin(rot * .9); vec2 m = mat2(cr, sr, -sr, cr) * q / (.62 + .55 * z);
      if (r > 1.) { float o = r - 1., st = texture2D(nz, vec2(a / 6.2832 * 3. + log(r) * .8 - rot * .12, o * .5 - time * .55)).r; vec3 g = colOf(i); if (n > 1.5) g = mix(g, colOf(i + 1.), smoothstep(.75, 1., f) * .5); float e = exp(-o * 2.6) * (.3 + 1.25 * smoothstep(.35, .8, st)) + exp(-o * 9.) * .7; put(mix(g, vec3(1.), exp(-o * 7.) * .6 + hot * exp(-o * 2.) * .5), clamp(e * aur * k * smoothstep(${CORE.toFixed(1)}, 1.7, r), 0., 1.), .15); return; }
      vec3 c = matter(idOf(i), m + i * 3.7, time); vec3 gl = colOf(i);
      if (n > 1.5) { float dr = n < 2.5 ? .16 : .34 / n, rr = n < 2.5 ? .5 : .6, ho = 6.2832 / n; for (int j = 0; j < 6; j++) { if (float(j) >= n) break; float t = rot + twist * (1. - rr) + acos(rr) + (float(j) + .5) * ho + (n < 2.5 ? .5236 : .1); float d = length(q - vec2(cos(t), sin(t)) * rr); if (d < dr) { c = matter(idOf(float(j) + 1.), (q - vec2(cos(t), sin(t)) * rr) * 2.6 + float(j), time) * 1.15; gl = colOf(float(j) + 1.); } c += (gl * .7 + .5) * exp(-abs(d - dr) * 46.) * .8; }
        float e = min(f, 1. - f) / n * 6.2832 * max(r, .08); c += (mix(gl, vec3(1.), .75)) * (exp(-e * 34.) * 1.3 + exp(-e * 9.) * .28) * smoothstep(0., .12, r); }
      vec3 no = normalize(vec3(q, z)); float di = .5 + .75 * max(0., dot(no, normalize(vec3(-.45, .7, .55)))), sp = pow(max(0., dot(reflect(vec3(0., 0., -1.), no), normalize(vec3(-.45, .7, .55)))), 26.), ri2 = pow(1. - z, 2.4);
      c = c * di + gl * ri2 * 1.25 + sp * .8; vec4 t = texture2D(nz, m * .55 + .21);
      if (frost > 0.) { float on = smoothstep(1.12 - frost * 1.3, 1.25 - frost * 1.3, t.r * .6 + r * .4); c = mix(c, matter(5., m * 1.3, time) * (di + .15) + ri2 * .7, on * .9); }
      if (crack > 0.) { float on = smoothstep(1. - crack, 1.12 - crack, t.r * .55 + .4 * (1. - r) + .1); c += vec3(1., .93, .8) * (1. - smoothstep(0., .05 + .2 * crack, t.g)) * on * 3.2; }
      c = mix(c, mix(gl, vec3(1.), .8) * 1.5, clamp(hot, 0., 1.));
      if (hole > 0.) { float h = smoothstep(hole - .04, hole + .02, r); c = c * h + vec3(1., .8, .95) * exp(-abs(r - hole) * 22.) * 1.7; }
      put(c, k * (1. - smoothstep(.975, 1., r) * .35), 1.); }`],
  /* éclat : halo, rayons qui tournent, trait horizontal d'objectif */
  flare: [BILL, `varying vec2 p; uniform float rays, streak, seed; void main(){ float r = length(p); vec3 c = cs[0]; float a = atan(p.y, p.x) / 6.2832; float y = pow(texture2D(nz, vec2(a * 3. + seed, time * .11 + seed)).r * texture2D(nz, vec2(a * 5. - time * .05, seed + .4)).r * 2.4, 3.); float g = exp(-r * 5.) + .32 * exp(-r * 2.4), s = exp(-abs(p.y) * 46.) * exp(-abs(p.x) * 2.6) * streak; float e = (g + y * rays * exp(-r * 2.1) + s) * smoothstep(1., .55, max(abs(p.x), r * step(abs(p.y), 1.))); put(mix(c, vec3(1.), clamp(g * g * .8 + s * .6, 0., 1.)), clamp(e * k, 0., 1.), 0.); }`],
  /* anneau d'énergie orienté dans l'espace. f : rayon du front, w : largeur */
  hoop: ['varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', `varying vec2 p; uniform float f, w, spin; void main(){ float r = length(p), a = atan(p.y, p.x) / 6.2832 + .5; if (r > 1.) discard; float i = fract(a + time * spin) * n; vec3 c = mix(colOf(floor(i)), colOf(floor(i) + 1.), smoothstep(.35, .65, fract(i))); float t = texture2D(nz, vec2(a * 4. + time * spin * 2., r * 2. - time * .5)).r, d = (r - f) / w; float e = exp(-d * d * 7.) * (.35 + 1.1 * t) + exp(-abs(d) * 16.) * .9; put(mix(c, vec3(1.), exp(-abs(d) * 9.) * .75), clamp(e * k * smoothstep(1., .93, r), 0., 1.), .1); }`],
  trail: ['attribute vec2 h; varying vec2 u; void main(){ u = h; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', `varying vec2 u; uniform float sh, so; void main(){ float e = 1. - abs(u.y), t = texture2D(nz, vec2(u.x * 1.8 + time * 1.3, u.y * .22 + sh)).r; float a = smoothstep(0., .75, e * 1.25 - u.x * .55 + (t - .5) * .8) * mix(pow(1. - u.x, 1.1), smoothstep(0., .3, u.x) * smoothstep(1., .7, u.x), so) * mix(smoothstep(0., .07, u.x - u.y * u.y * .04), 1., so) * k; vec3 c = matter(idOf(0.), vec2(u.x * 5. + time * 3., u.y * 1.4), time); put(mix(c + colOf(0.) * .5, vec3(1.), pow(e, 5.) * (1. - u.x) * .85 * (1. - so)), clamp(a, 0., 1.), .3); }`],
  /* poussière d'étoiles : bras en spirale. ga : 0 dispersée, 1 rassemblée ; ex : explosion ; rad : rayon */
  swarm: ['attribute vec4 sd; uniform vec3 cs[6]; uniform float n, time, ga, ex, rad, tw, flatY, spd, px; varying vec3 vc; varying float va; void main(){ float arm = min(floor(sd.x * n), n - 1.), t = .08 + sd.y * sd.y * .92, g = smoothstep(sd.z * .45, .55 + sd.z * .45, ga), rho = rad * t * mix(3.4, 1., g); float an = (arm + (sd.z - .5) * (.75 - .35 * g)) / n * 6.2832 - t * tw - time * spd / (.3 + t); vec3 p = vec3(cos(an) * rho, (sd.w - .5) * rad * mix(2.6, flatY, g) * (1.15 - t * .7), sin(an) * rho); vec3 o = normalize(p + vec3(.001, (sd.w - .35) * rad, 0.)); p = mix(p, p * .3 + o * rad * (1.2 + 5.5 * sd.z), ex); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp((.35 + sd.z * .9) * px / -v.z, 1., 34.); vc = mix(cs[int(arm)], vec3(1.), .25 + .6 * step(.86, sd.w) + ex * .1); va = smoothstep(0., .25, ga) * (1. - ex * ex) * (.55 + .45 * sin(time * 11. + sd.w * 60.)); }', 'uniform float k; varying vec3 vc; varying float va;' + OUT + 'void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = exp(-d * d * 5.) * va * k; if (a < .01) discard; put(mix(vc, vec3(1.), exp(-d * d * 18.) * .8), a, 0.); }'],
  /* voile : assombrit le monde (dk), traits de vitesse (li) vers ct, éclair de couleur (fl) */
  veil: ['varying vec2 p; void main(){ p = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', `varying vec2 p; uniform float dk, li, fl, asp; uniform vec2 ct; void main(){ vec2 q = (p - ct) * vec2(asp, 1.); float r = length(q), a = atan(q.y, q.x) / 6.2832; float l = smoothstep(.6, .82, texture2D(nz, vec2(a * 26., floor(time * 16.) * .137)).r) * smoothstep(.6, 1.6, r) * li; float d = dk * (.72 + .28 * smoothstep(.2, 1.5, r)); vec3 c = mix(vec3(1.), cs[0], .45) * fl * .7 + l * .5; gl_FragColor = vec4(c, clamp(d + fl * .3, 0., 1.)); }`],
};
const UNI = { core: ['r', 'roll', 'rot', 'warp', 'star', 'lobes', 'crack', 'frost', 'hole', 'twist', 'hot', 'aur'], flare: ['r', 'roll', 'rays', 'streak', 'seed'], hoop: ['f', 'w', 'spin'], trail: ['sh', 'so'], swarm: ['ga', 'ex', 'rad', 'tw', 'flatY', 'spd', 'px'], veil: ['dk', 'li', 'fl', 'asp'] };
export const TAIL = 44; // points d'une traînée
export class Energy {
  /* k : nombre de formes de chaque sorte ; une petite réserve à part sert aux tirs et aux dragons (cast.js) */
  constructor(scene, k = { core: 16, flare: 14, hoop: 26, trail: 36, swarm: 2, veil: 2 }) {
    this.P = {}; const mk = (kind, count, geo, order, ex = {}) => { this.P[kind] = Array.from({ length: count }, () => {
      const u = { cs: { value: ELS.map(() => new THREE.Color()) }, id: { value: [0, 0, 0, 0, 0, 0] }, n: { value: 1 }, k: { value: 0 }, time: uni.time, nz: { value: NOISE }, sq: { value: new THREE.Vector2(1, 1) }, ct: { value: new THREE.Vector2() } }; for (const q of UNI[kind]) u[q] = { value: 0 };
      const m = new (kind === 'swarm' ? THREE.Points : THREE.Mesh)(kind === 'trail' ? geo.clone() : geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: SH[kind][0], fragmentShader: kind === 'swarm' ? SH[kind][1] : HEAD + SH[kind][1], transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, ...ex }));
      m.visible = false; m.frustumCulled = false; m.userData.noLod = true; m.renderOrder = order; m.u = u; scene.add(m); return m; }); };
    const quad = (s) => new THREE.PlaneGeometry(s * 2, s * 2); mk('core', k.core, quad(CORE), 10); mk('flare', k.flare, quad(1), 9); mk('hoop', k.hoop, quad(1), 9);
    const h = [], ix = []; for (let i = 0; i < TAIL; i++) { h.push(i / (TAIL - 1), -1, i / (TAIL - 1), 1); if (i < TAIL - 1) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(TAIL * 6), 3)); tg.setAttribute('h', new THREE.Float32BufferAttribute(h, 2)); tg.setIndex(ix); mk('trail', k.trail, tg, 9); this.i = {}; if (!k.swarm) { this.begin(); return; }
    const c = 3600, sd = new Float32Array(c * 4); for (let i = 0; i < sd.length; i++) sd[i] = Math.random(); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(c * 3), 3)); sg.setAttribute('sd', new THREE.Float32BufferAttribute(sd, 4)); mk('swarm', 2, sg, 9);
    mk('veil', 2, quad(1), 2, { depthTest: false }); this.P.veil[1].renderOrder = 20; this.begin();
  }
  /* tout se redessine à chaque image : begin() cache, les autres montrent */
  begin() { for (const k in this.P) { this.i[k] = 0; for (const m of this.P[k]) m.visible = false; } }
  take(kind, els, k) { const m = this.P[kind][this.i[kind]]; if (!m || k <= 0.003) return null; this.i[kind]++; m.visible = true; const u = m.u; u.n.value = els.length; u.k.value = k; for (let i = 0; i < els.length; i++) { u.cs.value[i].copy(COL[els[i]]); u.id.value[i] = ELS.indexOf(els[i]); } return m; }
  /* cœur ou boule. o : { k, rot, sx, sy, roll, warp, star, lobes, crack, frost, hole, twist, hot, aur } */
  core(p, r, els, o = {}) { const m = this.take('core', els, o.k ?? 1); if (!m) return null; const u = m.u; m.position.copy(p); u.r.value = r; u.sq.value.set(o.sx ?? 1, o.sy ?? 1); for (const q of UNI.core) if (q !== 'r') u[q].value = o[q] ?? (q === 'aur' ? 1 : q === 'lobes' ? 5 : 0); return m; }
  /* éclat de rayon r. rays : force des rayons ; streak : trait horizontal ; color remplace la couleur de l'élément */
  flare(p, r, el, k = 1, { rays = 0.6, streak = 0, seed = 0, roll = 0, color = null } = {}) { const m = this.take('flare', [el], k); if (!m) return; const u = m.u; m.position.copy(p); u.r.value = r; u.rays.value = rays; u.streak.value = streak; u.seed.value = seed; u.roll.value = roll; if (color) u.cs.value[0].set(color); }
  /* anneau de rayon r, perpendiculaire à la direction no (THREE.Vector3) */
  hoop(p, r, els, k = 1, no = null, { w = 0.12, spin = 0.2 } = {}) { const m = this.take('hoop', els, k); if (!m) return; m.position.copy(p); m.scale.setScalar(r / 0.8); if (no) m.quaternion.setFromUnitVectors(Z, D1.copy(no).normalize()); else m.quaternion.setFromAxisAngle(X, Math.PI / 2); m.u.f.value = 0.8; m.u.w.value = w; m.u.spin.value = spin; }
  /* traînée : pts du plus récent au plus ancien ; so : 1 = voile doux aux deux bouts */
  trail(pts, w, el, cam, k = 1, so = 0) {
    if (pts.length < 2) return; const m = this.take('trail', [el], k); if (!m) return; const a = m.geometry.attributes.position; m.u.sh.value = ELS.indexOf(el) * 0.17; m.u.so.value = so;
    for (let i = 0; i < TAIL; i++) { const j = Math.min(i, pts.length - 1), p = pts[j], q = pts[Math.min(j + 1, pts.length - 1)], o = pts[Math.max(0, j - 1)]; D1.copy(o).sub(q); D2.copy(cam.position).sub(p).cross(D1); const l = D2.length(); D2.multiplyScalar(l > 1e-5 ? w * (so ? 1 : 1 - 0.75 * i / TAIL) / l : 0); a.setXYZ(i * 2, p.x - D2.x, p.y - D2.y, p.z - D2.z); a.setXYZ(i * 2 + 1, p.x + D2.x, p.y + D2.y, p.z + D2.z); } a.needsUpdate = true;
  }
  /* o : { ga, ex, rad, tw, flatY, spd, size, tilt, q } */
  swarm(p, els, k, o) { const m = this.take('swarm', els, k); if (!m) return; const u = m.u; m.position.copy(p); m.rotation.set(o.tilt?.[0] || 0, 0, o.tilt?.[1] || 0); u.ga.value = o.ga ?? 1; u.ex.value = o.ex || 0; u.rad.value = o.rad; u.tw.value = o.tw ?? 3; u.flatY.value = o.flatY ?? 0.2; u.spd.value = o.spd ?? 1; u.px.value = (o.size ?? 0.16) * innerHeight; m.geometry.setDrawRange(0, Math.round(3600 * (o.q ?? 1))); }
  veil(dark, lines, flash, el, ct, asp) { for (const [i, d, l, f] of [[0, dark, 0, 0], [1, 0, lines, flash]]) { const m = this.P.veil[i]; if (d + l + f < 0.004) continue; m.visible = true; const u = m.u; u.dk.value = d; u.li.value = l; u.fl.value = f; u.asp.value = asp; u.ct.value.copy(ct); u.cs.value[0].copy(COL[el]); } }
}
const D1 = new THREE.Vector3(), D2 = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0);
export { N };
