/* Textures dessinées par code : bruit répété, planche de particules, cercle magique, signes ; et matière animée des formes. */
import * as THREE from 'three';
import { uni } from '../world/terrain.js';
import { hash2, lerp } from '../logic/util.js';
import { ELS } from '../logic/spells.js';
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
/* 256 × 256, se répète sans couture. R : nuages, G : distance aux fissures, B : grain fin */
const N = 256, pn = (x, y, per, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), h = (p, q) => hash2(p % per, q % per, s); return lerp(lerp(h(i, j), h(i + 1, j), a), lerp(h(i, j + 1), h(i + 1, j + 1), a), b); };
export const NOISE = (() => {
  const d = new Uint8Array(N * N * 4), C = 9; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / N, y = j / N; let n = 0, a = 0.5; for (let o = 0, p = 6; o < 4; o++, p *= 2, a /= 2) n += a * pn(x * p, y * p, p, o); const X = x * C, Y = y * C, I = Math.floor(X), J = Math.floor(Y); let f1 = 9, f2 = 9;
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const a1 = (I + p + C) % C, b1 = (J + q + C) % C, e = Math.hypot(I + p + 0.15 + 0.7 * hash2(a1, b1, 7) - X, J + q + 0.15 + 0.7 * hash2(a1, b1, 8) - Y); if (e < f1) { f2 = f1; f1 = e; } else if (e < f2) f2 = e; }
    const k = (j * N + i) * 4; d[k] = Math.min(255, Math.max(0, (n / 0.94 - 0.5) * 1.6 + 0.5) * 255); d[k + 1] = Math.min(255, (f2 - f1) * 330); d[k + 2] = pn(x * 48, y * 48, 48, 5) * 255; d[k + 3] = 255;
  }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
})();
/* planche 4 × 4 de particules. Gris moyen = couleur du sort, plus clair = reflet, plus sombre = ombre */
export const SPR = { puff: 0, flame: 1, drop: 2, chunk: 3, wind: 4, spark: 5, flake: 6, leaf: 7, ember: 8 };
export const ATLAS = (() => {
  const [c, g] = cv(512), S = 128, L = (v, a = 1) => `rgba(${v},${v},${v},${a})`, rad = (x, y, r, a, b) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  const cell = (n, f) => { g.save(); g.translate((n % 4) * S + S / 2, (n >> 2) * S + S / 2); g.lineCap = g.lineJoin = 'round'; f(); g.restore(); }, disc = (x, y, r, s) => { g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  cell(0, () => { for (let i = 0; i < 9; i++) { const a = i * 2.4, d = i ? 24 : 0, r = i ? 25 + (i % 3) * 5 : 38; disc(Math.cos(a) * d, Math.sin(a) * d, r, rad(Math.cos(a) * d - 6, Math.sin(a) * d - 9, r * 1.1, L(170, 0.85), L(105, 0))); } });
  cell(1, () => { const f = (k, s) => { g.fillStyle = s; g.beginPath(); g.moveTo(4 * k, -58 * k); g.bezierCurveTo(10 * k, -26 * k, 40 * k, -8 * k, 33 * k, 26 * k); g.bezierCurveTo(28 * k, 52 * k, -26 * k, 54 * k, -34 * k, 24 * k); g.bezierCurveTo(-38 * k, 4 * k, -20 * k, -4 * k, -18 * k, -28 * k); g.bezierCurveTo(-6 * k, -18 * k, 2 * k, -30 * k, 4 * k, -58 * k); g.fill(); }; g.scale(0.82, 1.04); f(1, L(100, 0.6)); g.translate(0, 10); f(0.74, L(135, 0.9)); g.translate(0, 9); f(0.42, L(205)); });
  cell(2, () => { disc(0, 6, 40, rad(-8, -6, 46, L(150, 0.75), L(95, 0.95))); g.strokeStyle = L(225, 0.95); g.lineWidth = 5; g.beginPath(); g.arc(0, 6, 38, 2.4, 5.3); g.stroke(); disc(-14, -9, 9, L(255)); disc(36, -38, 9, L(190, 0.9)); disc(-42, -34, 6, L(210, 0.9)); disc(46, 38, 5, L(200, 0.9)); });
  cell(3, () => { const P = [[-30, -26], [4, -42], [34, -18], [30, 20], [-4, 38], [-36, 16]]; g.fillStyle = L(118); g.beginPath(); P.forEach((p) => g.lineTo(...p)); g.fill(); g.fillStyle = L(175); g.beginPath(); g.moveTo(...P[0]); g.lineTo(...P[1]); g.lineTo(2, -4); g.lineTo(...P[5]); g.fill(); g.fillStyle = L(75); g.beginPath(); g.moveTo(...P[3]); g.lineTo(...P[4]); g.lineTo(2, -4); g.fill(); disc(46, -40, 7, L(130)); disc(-46, 42, 6, L(120)); });
  cell(4, () => { g.strokeStyle = L(205, 0.95); for (const [r, a, w] of [[50, 0.2, 8], [36, 2.2, 9], [22, 4.4, 8]]) for (let i = 0; i < 12; i++) { g.lineWidth = w * Math.sin((i + 0.5) / 12 * 3.14) + 0.5; g.beginPath(); g.arc(0, 0, r - i * 0.5, a + i * 0.24, a + i * 0.24 + 0.27); g.stroke(); } });
  cell(5, () => { disc(0, 0, 40, rad(0, 0, 40, L(190, 0.65), L(130, 0))); g.fillStyle = L(255); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * 0.785, r = i % 2 ? 8 : i % 4 ? 38 : 58; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
  cell(6, () => { g.strokeStyle = L(230); g.lineWidth = 7; for (let i = 0; i < 6; i++) { g.rotate(1.0472); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -52); g.moveTo(-15, -46); g.lineTo(0, -31); g.lineTo(15, -46); g.stroke(); } disc(0, 0, 10, L(255)); });
  cell(7, () => { g.fillStyle = L(128); g.beginPath(); g.moveTo(0, -54); g.quadraticCurveTo(38, -6, 0, 54); g.quadraticCurveTo(-38, -6, 0, -54); g.fill(); g.strokeStyle = L(200); g.lineWidth = 4; g.beginPath(); g.moveTo(0, -44); g.lineTo(0, 58); g.stroke(); });
  cell(8, () => disc(0, 0, 56, rad(0, 0, 56, L(255), L(128, 0))));
  return tex(c);
})();
/* signe d'un élément, trait lumineux */
const SGN = { F: 'M12 2.5 21 21H3Z', E: 'M12 2c5 7.600 7 10.600 7 14a7 7 0 0 1-14 0c0-3.400 2-6.400 7-14Z', T: 'M4 5 20 4l1 16H3Z', V: 'M12.500 13c0-2.200 3.500-2 3.500 .4 0 4.600-7.500 4.600-7.500-.6 0-7 11-6.600 11 .8 0 8.600-15 8.400-15-1.600C4.500 7 8 3.600 13.500 3.400', O: 'M14.500 1.500 5 13.800h5.800L8.800 22.500 19 9.600h-5.900Z', G: 'M12 2v20M3.400 7l17.200 10M20.600 7 3.400 17M9.500 3.600 12 6l2.500-2.400M9.500 20.400 12 18l2.500 2.400' };
const glyph = (g, e, x, y, s, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s / 24, s / 24); g.translate(-12, -12); g.stroke(new Path2D(SGN[e])); g.restore(); };
export const SIGNS = Object.fromEntries(ELS.map((e) => { const [c, g] = cv(128); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 16; g.lineWidth = 2; glyph(g, e, 64, 64, 84); glyph(g, e, 64, 64, 84); return [e, tex(c, true)]; }));
/* cercle magique. R : couronne extérieure, G : figure intérieure (elles tournent en sens contraire) */
export const CIRCLE = (() => {
  const [c, g] = cv(1024); g.translate(512, 512); g.globalCompositeOperation = 'lighter'; g.lineJoin = g.lineCap = 'round'; const O = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }, pol = (n, r, a, st = 1) => { g.beginPath(); for (let i = 0; i <= n; i++) { const q = a + i * st * 6.2832 / n; g.lineTo(Math.cos(q) * r, Math.sin(q) * r); } g.stroke(); };
  g.strokeStyle = '#f00'; O(496, 7); O(478, 2); O(392, 5); for (let i = 0; i < 72; i++) { const a = i * 0.08727, r = i % 6 ? 466 : 452; g.lineWidth = i % 6 ? 2 : 5; g.beginPath(); g.moveTo(Math.cos(a) * 478, Math.sin(a) * 478); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); }
  g.lineWidth = 1.8; for (let i = 0; i < 24; i++) { const a = (i + 0.5) * 0.2618; glyph(g, ELS[i % 6], Math.cos(a) * 424, Math.sin(a) * 424, 44, a + 1.571); }
  g.strokeStyle = '#0f0'; O(372, 3); O(262, 3); O(120, 5); g.lineWidth = 5; pol(3, 368, -1.571); pol(3, 368, 1.571); g.lineWidth = 2; pol(6, 262, 0); pol(12, 372, 0, 5); for (let i = 0; i < 6; i++) { const a = i * 1.0472 - 1.571; g.save(); g.translate(Math.cos(a) * 316, Math.sin(a) * 316); O(30, 3); g.restore(); } g.lineWidth = 2.5; for (let i = 0; i < 6; i++) { const a = i * 1.0472 - 1.571; g.beginPath(); g.moveTo(Math.cos(a) * 120, Math.sin(a) * 120); g.lineTo(Math.cos(a) * 262, Math.sin(a) * 262); g.stroke(); }
  return tex(c);
})();
/* ---------- matière des formes instanciées ---------- */
const HEAD = 'varying vec3 xQ, xO, xN, xE; varying vec2 xU;\n';
const BODY = {
  rock: 'diffuseColor.rgb *= mix(.42, 1., smoothstep(.02, .2, t.g)) * (.62 + .66 * t.r) * (.92 + .16 * t.b); diffuseColor.rgb *= .93 + .13 * sin(xQ.y * 8. + t.r * 7.);',
  ice: 'diffuseColor.rgb = mix(vec3(1.), diffuseColor.rgb * (.62 + .7 * t.r), .3 + .7 * smoothstep(0., .13, t.g)); xG = vec3(.3, .58, .7) * rim + vec3(.12, .25, .3) * smoothstep(.62, .8, t.r) + vec3(.9, 1., 1.) * L(.12, t);',
  crys: 'float gl = .5 + .5 * sin(time * 4. + t.r * 12.); diffuseColor.rgb = mix(vec3(1.), diffuseColor.rgb * (.7 + .6 * t.r), smoothstep(0., .12, t.g)); xG = vec3(.62, .45, 1.) * (rim * .9 + .35 * gl * (1. - smoothstep(0., .2, t.g))) + vec3(1., .95, 1.) * L(.12, t);',
  // verre volcanique : noir profond, ciel qui s'y reflète, ondes de cassure, veines encore chaudes
  obsi: 'float on = sin(length(xQ - vec3(.35, .5, -.2)) * 9. + t.r * 16.) * t.g; vec3 r = reflect(-normalize(xE), normalize(normalize(xN) + on * .13 * vec3(t.r, .5, t.b))); diffuseColor.rgb *= .25 + .45 * t.r; xG = vec3(.4, .5, .68) * smoothstep(.25, .8, r.y + (t.r - .5) * .35) * .6 + vec3(1., .96, .92) * L(.2, t) * 1.3 + vec3(1.3, .42, .08) * (1. - smoothstep(.02, .11, t.g)) * (.8 + .5 * sin(time * 5. + t.r * 9.)) + vec3(.4, .26, .62) * rim * .45;',
  lava: 'float c = smoothstep(.04, .42, t.g + .1 * sin(time * 3. + t.r * 10.)); diffuseColor.rgb = mix(mix(vec3(1., .9, .42), diffuseColor.rgb, smoothstep(0., .5, c)), diffuseColor.rgb * vec3(.3, .1, .09), smoothstep(.55, 1., c) * (.55 + .4 * t.r));',
  orb: 'float s = t.r * .6 + T(xQ * .8 - vec3(time * .5, time * .3, 0.)).r * .6; diffuseColor.rgb = mix(diffuseColor.rgb * (.5 + .9 * s), vec3(1.), smoothstep(.62, .86, s) * .85) + diffuseColor.rgb * rim * .7;',
  wave: 'vec4 w = texture2D(nz, vec2(xU.x * 1.4, xU.y * .8 - time * .7)), w2 = texture2D(nz, vec2(xU.x * 2.3 + .4, xU.y * 1.1 - time * 1.1)); float f = max(smoothstep(.6, .92, xU.y + (w.r - .5) * .55), (1. - smoothstep(0., .22, w2.g)) * .5 * smoothstep(.1, .5, xU.y)); diffuseColor.rgb = mix(diffuseColor.rgb * (.62 + .66 * w.r), min(vec3(1.), diffuseColor.rgb * 1.7 + .3), f);',
};
const KIND = { rock: 'rock', col: 'rock', ice: 'ice', slab: 'ice', crys: 'crys', obsi: 'obsi', lame: 'obsi', lava: 'lava', orb: 'orb', wave: 'wave' };
export function dressMat(mat, name) {
  const k = KIND[name]; if (!k) return; const moving = k === 'orb' || k === 'lava' ? ' + vec3(0., time * .12, time * .08)' : '';
  mat.customProgramCacheKey = () => 'matiere-' + k; mat.onBeforeCompile = (s) => {
    s.uniforms.nz = { value: NOISE }; s.uniforms.time = uni.time;
    s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      mat4 xM = instanceMatrix; vec3 xS = vec3(length(xM[0].xyz), length(xM[1].xyz), length(xM[2].xyz)); xQ = position * xS; xO = normal; xU = uv; xN = normalMatrix * mat3(xM) * (normal / max(xS * xS, 1e-4)); xE = -(modelViewMatrix * xM * vec4(position, 1.)).xyz;`);
    s.fragmentShader = HEAD + `uniform sampler2D nz; uniform float time; vec3 xG = vec3(0.);
      vec4 T(vec3 q) { vec3 a = abs(xO); return a.y > max(a.x, a.z) * 1.2 ? texture2D(nz, q.xz * .42) : mix(texture2D(nz, q.zy * .42), texture2D(nz, q.xy * .42), smoothstep(.4, .6, a.z / (a.x + a.z + 1e-4))); }
      float L(float b, vec4 t) { return pow(max(0., dot(reflect(-normalize(xE), normalize(normalize(xN) + (t.rgb - .5) * b)), normalize(vec3(.35, .8, .5)))), 30.); } /* reflet du soleil */\n` + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\n { vec4 t = T(xQ${moving}); float rim = pow(1. - abs(dot(normalize(xN), normalize(xE))), 2.2); ${BODY[k]} }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += xG;');
  };
}
