/* Relief : hauteurs à la demande (pas de 2 m), déformations temporaires, dalles proches détaillées, île lointaine, eau, état des cases. */
import * as THREE from 'three';
import { baseHeight, weights, ZONES, slopeAt, waterLevel, LAKES, lavaD, flood, zoneAt, matter, frozen } from '../logic/world.js';
import { clamp, lerp, sstep, noise2, fbm, hypot2 } from '../logic/util.js';
const N = 1025, O = -1024, ST = 2;
const H = new Float32Array(N * N).fill(NaN), D = new Float32Array(N * N);
const at = (i, j) => { i = i < 0 ? 0 : i >= N ? N - 1 : i; j = j < 0 ? 0 : j >= N ? N - 1 : j; const k = j * N + i; let h = H[k]; if (h !== h) h = H[k] = baseHeight(O + i * ST, O + j * ST); return h + D[k]; };
export function height(x, z) {
  const fx = (x - O) / ST, fz = (z - O) / ST, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);          // même diagonale que le maillage
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
export const normal = (x, z, o = new THREE.Vector3()) => o.set(height(x - 1, z) - height(x + 1, z), 2, height(x, z - 1) - height(x, z + 1)).normalize();

const col = (s) => { const c = new THREE.Color(s); return [c.r, c.g, c.b]; };
const ZC = ZONES.map((z) => col(z.col)), SAND = col('#e6d3a3'), ROCK = { def: col('#93897f'), canyons: col('#b2683d'), volcan: col('#3f3638'), glacier: col('#9fb2c2'), falaises: col('#b9b2a3') }, SNOW = col('#b9cddb'), DEEP = col('#5b7a78'), LAVA = col('#ff7a24'), GRASS2 = col('#7e9c4e'), PATH = col('#d8c7a0');
const mix = (a, b, t, o) => { o[0] = lerp(a[0], b[0], t); o[1] = lerp(a[1], b[1], t); o[2] = lerp(a[2], b[2], t); return o; };
const cc = [0, 0, 0];
export function groundColor(x, z, h, sl) {
  const w = weights(x, z); cc[0] = cc[1] = cc[2] = 0; let b = 0;
  for (let i = 0; i < w.length; i++) { cc[0] += ZC[i][0] * w[i]; cc[1] += ZC[i][1] * w[i]; cc[2] += ZC[i][2] * w[i]; if (w[i] > w[b]) b = i; }
  const id = ZONES[b].id, n = fbm(x * 0.02, z * 0.02, 3, 60), n2 = noise2(x * 0.11, z * 0.11, 61);
  if (id === 'canyons' || id === 'volcan' || id === 'glacier' || id === 'oeil') { const k = 1 + 0.13 * n + 0.06 * n2; cc[0] *= k; cc[1] *= k; cc[2] *= k; if (id === 'canyons') { const s = 0.5 + 0.5 * Math.sin(h * 0.9 + n * 2); mix(cc, ROCK.canyons, 0.3 * s, cc); if (noise2(x * 0.03, z * 0.03, 40) > 0.35 && sl < 0.6) mix(cc, GRASS2, 0.45, cc); } } else mix(cc, GRASS2, clamp(0.3 + n * 0.7, 0, 0.75), cc), cc[1] *= 1 + 0.07 * n2, cc[0] *= 1 + 0.05 * n2;
  if (sl > 0.6) mix(cc, ROCK[id] || ROCK.def, sstep(0.6, 1.1, sl), cc);
  if (id === 'glacier' || h > 118) mix(cc, SNOW, (1 - sstep(0.7, 1.3, sl)) * 0.85, cc);
  const wl = waterLevel(x, z); if (h < wl + 1.6 && id !== 'glacier') mix(cc, SAND, 1 - sstep(wl + 0.7, wl + 1.6, h), cc); if (h < wl) mix(cc, DEEP, sstep(0, 4, wl - h), cc);
  if (lavaD(x, z) < 4.5) mix(cc, LAVA, 1 - sstep(3, 4.5, lavaD(x, z)), cc);
  return cc;
}

// état des cases : R brûlé, G mouillé (au-dessus de 0,6 : boue), B givre, A chaleur ou charge. Répété tous les 512 m.
const SN = 256, SD = new Uint8Array(SN * SN * 4); export const stateTex = new THREE.DataTexture(SD, SN, SN); stateTex.wrapS = stateTex.wrapT = THREE.RepeatWrapping; stateTex.magFilter = stateTex.minFilter = THREE.LinearFilter; stateTex.needsUpdate = true;
let dirtyS = false; const m256 = (v) => ((v % SN) + SN) % SN;
export function paintCell(c, off) {
  const k = (m256(c.j) * SN + m256(c.i)) * 4; let r = 0, g = 0, b = 0, a = 0;
  if (!off) { const f = c.t > 100 ? clamp((120 - c.t) / 20, 0, 1) : 1; const s = c.s;
    if (s === 'brule') r = 215 * f; else if (s === 'feu') { r = 160; a = 210; } else if (s === 'mouille') g = 110 * f; else if (s === 'boue') g = 255 * f; else if (s === 'gele' && c.b !== 'gele') b = 255 * f; else if (s === 'lave' && c.b !== 'lave') { a = 255; r = 200; } else if (s === 'nu' && c.flag) { r = (c.flag === 'roche' || c.flag === 'obsidienne' ? 190 : 70) * f; g = 30 * f; } else if (s === 'gue') r = 60; else if (s === 'eau' && c.m === 'glace') g = 255;
    if (c.b === 'lave' && s !== 'lave') r = 255; if (c.chg) { g = Math.max(g, 60); a = 90; } else if (c.heat > 0.3 && !a) a = 120; }
  SD[k] = r; SD[k + 1] = g; SD[k + 2] = b; SD[k + 3] = a; dirtyS = true;
}
export const uni = { st: { value: stateTex }, time: { value: 0 }, box: { value: new THREE.Vector4(1e6, 1e6, 0, 0) }, rain: { value: 0 }, rel: { value: 0 } };
const PARS = 'uniform sampler2D st; uniform float time, rain; uniform vec4 box; varying vec3 vW;\n';
const patch = (mat, body, extra = '') => { mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, uni); s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = (modelMatrix * vec4(position, 1.)).xyz;'); s.fragmentShader = PARS + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + body).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + extra); }; mat.customProgramCacheKey = () => body.length + extra; mat.userData.noLod = true; return mat; };
const near = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), `  vec4 s = texture2D(st, vW.xz / 512.); s.rgb = smoothstep(.14, .24, s.rgb) * s.rgb;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .065, .07), s.r * .9);
  float wet = min(s.g / .5, 1.) * .42 + rain * .22; diffuseColor.rgb *= 1. - wet; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .125, .07), smoothstep(.55, .9, s.g));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .9, .97), s.b * .92);`,
  'float ht = smoothstep(.55, .95, s.a); totalEmissiveRadiance += vec3(1.1, .4, .06) * ht; totalEmissiveRadiance += vec3(.5, .32, .95) * smoothstep(.2, .36, s.a) * (1. - smoothstep(.4, .55, s.a)) * smoothstep(.15, .35, s.g) * step(.35, fract(time * 7. + vW.x * .2));');
const farM = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), `if (vW.x > box.x && vW.x < box.z && vW.z > box.y && vW.z < box.w) discard;`);

const TILE = 64, SEG = 32;
export class Terrain {
  constructor(scene) {
    this.scene = scene; this.tiles = new Map(); this.free = []; this.defo = new Map(); this.rad = 2; this.dirty = new Set();
    this.g = new THREE.Group(); scene.add(this.g); this.buildFar(); this.buildWater();
  }
  buildFar() {
    const n = 128, s = 2048 / n, P = 4, q = n / P;
    for (let b = 0; b < P; b++) for (let a = 0; a < P; a++) {
      const g = new THREE.BufferGeometry(), p = [], c = [], id = [];
      for (let j = 0; j <= q; j++) for (let i = 0; i <= q; i++) { const x = O + (a * q + i) * s, z = O + (b * q + j) * s, h = baseHeight(x, z); p.push(x, h, z); c.push(...groundColor(x, z, h, slopeAt(x, z, 5))); }
      for (let j = 0; j < q; j++) for (let i = 0; i < q; i++) { const k = j * (q + 1) + i; id.push(k, k + q + 1, k + 1, k + 1, k + q + 1, k + q + 2); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals();
      const m = new THREE.Mesh(g, farM); m.matrixAutoUpdate = false; m.receiveShadow = false; this.g.add(m);
    }
  }
  buildWater() {
    const wm = (o, fr) => patch(new THREE.MeshLambertMaterial({ color: 0x4f97b8, transparent: true, opacity: 0.74, ...o }), `
      float wv = sin(vW.x * .6 + time * .7 + sin(vW.z * .35)) * sin(vW.z * .5 - time * .5); diffuseColor.rgb = mix(vec3(.12, .4, .56), vec3(.18, .48, .62), step(.6, wv));
      vec4 s = texture2D(st, vW.xz / 512.); float ic = ${fr ? '1. - smoothstep(.4, .6, s.g)' : 'smoothstep(.3, .6, s.b)'}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .6, .72), ic); diffuseColor.a = mix(diffuseColor.a, 1., ic);`,
      'totalEmissiveRadiance += vec3(.55, .4, 1.1) * smoothstep(.2, .36, s.a) * step(.4, fract(time * 7. + vW.x * .2));');
    const mat = this.waterM = wm({}); const sea = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200).rotateX(-Math.PI / 2), mat); sea.position.y = -0.02; sea.renderOrder = 1; this.g.add(sea); this.sea = sea;
    const ice = wm({ opacity: 0.96 }, true); for (const l of LAKES) { const m = new THREE.Mesh(new THREE.CircleGeometry(l.r + 9, 48).rotateX(-Math.PI / 2), l.id === 'glacier' ? ice : mat); m.position.set(l.x, l.y, l.z); m.renderOrder = 1; this.g.add(m); }
    const fg = new THREE.RingGeometry(0.1, flood.r, 48, 16).rotateX(-Math.PI / 2); { const q = fg.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, 1 - sstep(0.62, 1, Math.hypot(q.getX(i), q.getZ(i)) / flood.r)); } this.floodM = new THREE.Mesh(fg, mat); this.floodM.position.set(flood.x, 0, flood.z); this.floodM.visible = false; this.floodM.renderOrder = 1; this.g.add(this.floodM);
    for (const m of this.g.children) m.updateMatrix();
  }
  setFlood(y) { flood.on = y > 0.1; flood.y = y; this.floodM.visible = flood.on; this.floodM.scale.y = Math.max(0.01, y); this.floodM.updateMatrix(); }
  key(a, b) { return a * 1000 + b; }
  build(a, b, t) {
    const n = SEG + 1, x0 = a * TILE, z0 = b * TILE, first = !t.m;
    if (first) {
      const g = new THREE.BufferGeometry(), V = n * n + 4 * n; t.p = new Float32Array(V * 3); t.c = new Float32Array(V * 3); t.n = new Float32Array(V * 3); const id = [];
      for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) { const k = j * n + i; id.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); }
      const edge = [(i) => i, (i) => (n - 1) * n + i, (i) => i * n, (i) => i * n + n - 1]; t.e = edge;
      edge.forEach((f, e) => { const o = n * n + e * n; for (let i = 0; i < SEG; i++) { const A = f(i), B = f(i + 1), c = o + i, d = o + i + 1; if (e === 0 || e === 3) id.push(A, B, c, B, d, c); else id.push(A, c, B, B, c, d); } });
      g.setAttribute('position', new THREE.BufferAttribute(t.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(t.c, 3)); g.setAttribute('normal', new THREE.BufferAttribute(t.n, 3)); g.setIndex(id);
      t.m = new THREE.Mesh(g, near); t.m.receiveShadow = true; t.m.matrixAutoUpdate = false; t.m.userData.noLod = true; this.g.add(t.m);
    }
    const i0 = (x0 - O) / ST, j0 = (z0 - O) / ST; let lo = 1e9, hi = -1e9;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = (j * n + i) * 3, x = x0 + i * ST, z = z0 + j * ST, h = at(i0 + i, j0 + j), dx = at(i0 + i - 1, j0 + j) - at(i0 + i + 1, j0 + j), dz = at(i0 + i, j0 + j - 1) - at(i0 + i, j0 + j + 1), L = Math.sqrt(dx * dx + dz * dz + 16);
      t.p[k] = x; t.p[k + 1] = h; t.p[k + 2] = z; t.n[k] = dx / L; t.n[k + 1] = 4 / L; t.n[k + 2] = dz / L; if (h < lo) lo = h; if (h > hi) hi = h;
      if (!t.keepC) { const c = groundColor(x, z, h, Math.sqrt(dx * dx + dz * dz) / 4); t.c[k] = c[0]; t.c[k + 1] = c[1]; t.c[k + 2] = c[2]; }
    }
    t.e.forEach((f, e) => { for (let i = 0; i < n; i++) { const s = f(i) * 3, d = (n * n + e * n + i) * 3; t.p[d] = t.p[s]; t.p[d + 1] = t.p[s + 1] - 5; t.p[d + 2] = t.p[s + 2]; for (let q = 0; q < 3; q++) { t.c[d + q] = t.c[s + q]; t.n[d + q] = t.n[s + q]; } } });
    const g = t.m.geometry; g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; if (!t.keepC) g.attributes.color.needsUpdate = true;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x0 + TILE / 2, (lo + hi) / 2, z0 + TILE / 2), Math.hypot(TILE * 0.71, (hi - lo) / 2 + 5)); t.keepC = false; t.k = this.key(a, b); t.a = a; t.b = b;
  }
  /* bouge les dalles autour du joueur ; budget : nombre de dalles construites par image */
  update(x, z, dt, budget = 1) {
    uni.time.value += dt; if (dirtyS) { stateTex.needsUpdate = true; dirtyS = false; }
    const R = this.rad, ca = Math.floor(x / TILE), cb = Math.floor(z / TILE); let miss = 0;
    if (this.dirty.size) for (const k of this.dirty) { const t = this.tiles.get(k); this.dirty.delete(k); if (t) { t.keepC = true; this.build(t.a, t.b, t); if (--budget < -1) break; } }
    for (let r = 0; r <= R && budget > 0; r++) for (let b = cb - r; b <= cb + r; b++) for (let a = ca - r; a <= ca + r; a++) {
      const k = this.key(a, b); if (this.tiles.has(k)) continue; if (budget-- <= 0) { miss++; continue; }
      let t = null; for (const [q, v] of this.tiles) if (Math.abs(v.a - ca) > R + 1 || Math.abs(v.b - cb) > R + 1) { t = v; this.tiles.delete(q); break; }
      t = t || {}; this.build(a, b, t); this.tiles.set(k, t);
    }
    let full = true; for (let b = cb - R; b <= cb + R && full; b++) for (let a = ca - R; a <= ca + R; a++) if (!this.tiles.has(this.key(a, b))) { full = false; break; }
    if (full) { this.ca = ca; this.cb = cb; this.shown = R; }
    if (this.ca !== undefined) { const q = this.shown; uni.box.value.set((this.ca - q) * TILE, (this.cb - q) * TILE, (this.ca + q + 1) * TILE, (this.cb + q + 1) * TILE); for (const t of this.tiles.values()) t.m.visible = Math.abs(t.a - this.ca) <= q && Math.abs(t.b - this.cb) <= q; }
    return full;
  }
  /* déforme le sol : f(d/r) x amp sur un disque, réparé en 2 minutes. noFly : jamais dans les villages */
  deform(x, z, r, amp, f = (t) => 1 - t * t, hold = 95) {
    const i0 = Math.ceil((x - r - O) / ST), i1 = Math.floor((x + r - O) / ST), j0 = Math.ceil((z - r - O) / ST), j1 = Math.floor((z + r - O) / ST);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) continue; const X = O + i * ST, Z = O + j * ST, d = hypot2(X - x, Z - z) / r; if (d > 1 || this.locked?.(X, Z)) continue;
      const k = j * N + i, q = this.defo.get(k) || { v: 0, t: 0 }; q.v = clamp(q.v + amp * f(d), -6, 9); q.t = hold; this.defo.set(k, q); this.anim = 1;
    }
  }
  /* avance les déformations, 10 fois par seconde */
  relax(dt, busy) {
    if (!this.defo.size) return; this.ac = (this.ac || 0) + dt; if (this.ac < 0.1) return; const s = this.ac; this.ac = 0;
    for (const [k, q] of this.defo) {
      q.t -= s; const i = k % N, j = (k / N) | 0; if (q.t < 0 && busy && busy(O + i * ST, O + j * ST)) q.t = 3; const goal = q.t > 0 ? q.v : 0, sp = q.t > 0 ? 14 : 0.35, d = goal - D[k];
      if (Math.abs(d) < 0.01) { if (q.t <= 0) { D[k] = 0; this.defo.delete(k); this.touch(i, j); } continue; }
      D[k] += clamp(d, -sp * s, sp * s); this.touch(i, j);
    }
  }
  touch(i, j) { const x = O + i * ST, z = O + j * ST; for (const dx of [-3, 3]) for (const dz of [-3, 3]) this.dirty.add(this.key(Math.floor((x + dx) / TILE), Math.floor((z + dz) / TILE))); }
}
/* surface d'eau portante : glace ou gué */
export const solidWater = (g, x, z) => (g ? g.s === 'gele' || g.s === 'gue' : frozen(x, z));
export { waterLevel, zoneAt, matter };
