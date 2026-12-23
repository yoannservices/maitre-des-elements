/* Ciel peint, soleil et lune (cycle de 24 min), météo, pluie et neige. */
import * as THREE from 'three';
import { clamp, lerp, sstep, damp } from '../logic/util.js';
import { uni } from './terrain.js'; import { zoneAt } from '../logic/world.js';
export const DAY = 24 * 60;
const c = (s) => new THREE.Color(s), K = [ // heure, haut, horizon, soleil, intensité, ambiance
  [0, c('#1d2947'), c('#3f5173'), c('#8fa8de'), 0.75, 0.95], [5, c('#2f3d63'), c('#8a7f9a'), c('#a7a9d6'), 0.8, 1], [6.5, c('#7f9cc0'), c('#f2c9a4'), c('#ffcf9b'), 2, 1.3], [9, c('#7fb0cf'), c('#eee3cc'), c('#fff0d6'), 3, 1.75], [16, c('#79a9ca'), c('#f0e4cd'), c('#fff0d2'), 3, 1.75], [18.8, c('#6f7fae'), c('#f0a983'), c('#ffb277'), 2.1, 1.35], [20.5, c('#2f3a63'), c('#77698c'), c('#98a0d8'), 0.85, 1], [24, c('#1d2947'), c('#3f5173'), c('#8fa8de'), 0.75, 0.95]];
export const WX = { clair: { rain: 0, cloud: 0.25, wind: 0.5, name: 'Clair' }, nuages: { rain: 0, cloud: 0.7, wind: 0.8, name: 'Nuageux' }, pluie: { rain: 0.8, cloud: 1, wind: 1, name: 'Pluie' }, orage: { rain: 1, cloud: 1.25, wind: 1.8, name: 'Orage', bolt: 1 }, neige: { rain: 0, snow: 1, cloud: 0.9, wind: 1, name: 'Neige' }, canicule: { rain: 0, cloud: 0, wind: 0.3, name: 'Canicule', hot: 1 } };
const ODDS = { glacier: ['neige', 'neige', 'clair', 'nuages'], plaine: ['orage', 'orage', 'nuages', 'clair'], volcan: ['canicule', 'nuages', 'canicule'], canyons: ['clair', 'clair', 'canicule', 'nuages'], lagunes: ['pluie', 'clair', 'nuages', 'pluie'], def: ['clair', 'clair', 'nuages', 'pluie', 'clair', 'orage'] };
export class Sky {
  constructor(scene, G) {
    this.scene = scene; this.G = G; this.t = 8.6 / 24 * DAY; this.wx = 'clair'; this.wt = 150; this.rain = this.snow = 0; this.cloud = 0.3; this.wind = [0.6, 0.2]; this.wa = 0.3; this.gust = 0; this.dark = 0; this.boltT = 8;
    this.u = { top: { value: c('#79a9ca') }, hor: { value: c('#eee3cc') }, sun: { value: new THREE.Vector3(0, 1, 0) }, sc: { value: c('#fff') }, time: uni.time, cl: { value: 0.3 }, night: { value: 0 }, au: { value: 0 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: this.u, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform vec3 top, hor, sun, sc; uniform float time, cl, night, au;
      void main(){ vec3 n = normalize(d); float h = max(n.y, 0.); vec3 c = mix(hor, top, pow(smoothstep(0., .62, h), .8)); vec2 p = n.xz / (.25 + h) * 2.2 + time * .004; p += .45 * sin(p.yx * 1.9 + vec2(.7, 2.1)) + .2 * sin(p.yx * 4.7);
        float w = sin(p.x * 1.7 + sin(p.y * 1.3)) * sin(p.y * 2.1 + sin(p.x * .9) * 1.4) + .35 * sin(p.x * 4.3 + p.y * 2.) * sin(p.y * 5.1); float q = smoothstep(.8 - cl * 1.1, .84 - cl * 1.1, w) * smoothstep(.04, .2, h);   // nuages plats
        vec3 cc = mix(vec3(.96, .95, .92) * (dot(hor, vec3(.5)) * .8 + .15), hor * .62, clamp(cl - .5, 0., 1.)); c = mix(c, cc, q * .75); float s = dot(n, sun); c += sc * (smoothstep(.9965, .9985, s) * 1.1 + pow(max(s, 0.), 60.) * .22) * (1. - q * .7);
        vec2 g = n.xz / (.4 + h) * 40.; vec2 f = fract(g) - .5; float r = fract(sin(dot(floor(g), vec2(12.9, 78.2))) * 43758.5); c += vec3(.8, .85, 1.) * step(.93, r) * step(length(f), .12) * night * (1. - q) * smoothstep(.05, .3, h);
        c += au * vec3(.2, .75, .6) * step(.2, sin(n.x * 9. + sin(n.z * 5. + time * .3))) * smoothstep(.1, .5, h); gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
}` })); this.dome.renderOrder = -10; this.dome.frustumCulled = false; scene.add(this.dome);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(2048, 2048); const e = 62; Object.assign(s.camera, { left: -e, right: e, top: e, bottom: -e, near: 10, far: 330 }); s.bias = -0.0006; s.normalBias = 0.06; scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xcfe0ee, 0x8a7a63, 1.5); scene.add(this.hemi); scene.fog = new THREE.Fog(0xeee3cc, 90, 640);
    // pluie et neige : segments répétés autour de la caméra
    const N = 1500, P = new Float32Array(N * 6), E2 = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); P.set([x, y, z, x, y, z], i * 6); E2[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('e', new THREE.BufferAttribute(E2, 1));
    this.ru = { time: uni.time, cam: { value: new THREE.Vector3() }, k: { value: 0 }, sn: { value: 0 }, w: { value: new THREE.Vector2() } };
    this.drops = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.ru, vertexShader: `attribute float e; uniform float time, sn; uniform vec3 cam; uniform vec2 w; varying float a; void main(){ vec3 B = vec3(34., 22., 34.); vec3 v = mix(vec3(w.x * 5., -26., w.y * 5.), vec3(w.x * 3. + sin(time + position.x * 40.), -2.6, w.y * 3.), sn); vec3 p = mod(position * B + v * time - cam, B) - B * .5 + cam; p -= v * e * mix(.028, .035, sn); a = 1. - e * .7; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, fragmentShader: `uniform float k, sn; varying float a; void main(){ gl_FragColor = vec4(mix(vec3(.62,.74,.84), vec3(.97), sn), a * k * mix(.5, .95, sn));
#include <colorspace_fragment>
}` })); this.drops.frustumCulled = false; this.drops.userData.noLod = true; this.drops.renderOrder = 6; scene.add(this.drops);
    this.d = new THREE.Vector3(); this.a = c('#fff'); this.b = c('#fff');
  }
  get hour() { return (this.t / DAY * 24) % 24; } get night() { return 1 - sstep(5, 7, this.hour) + sstep(19, 21, this.hour); }
  /* force d'un élément selon la météo (§9) */
  power(el) { const r = this.rain, w = WX[this.wx]; if (el === 'F') return 1 - 0.3 * r + (w.hot ? 0.15 : 0); if (el === 'O' || el === 'E') return 1 + 0.3 * r; if (el === 'G') return 1 + 0.2 * this.snow; return 1; }
  set(w, t = 160) { this.wx = w; this.wt = t; }
  update(dt, p, cam) {
    this.t = (this.t + dt) % DAY; const h = this.hour; this.wt -= dt; if (this.wt < 0) { const L = ODDS[zoneAt(p.x, p.z).id] || ODDS.def; this.set(L[(Math.random() * L.length) | 0], 90 + Math.random() * 150); }
    const w = WX[this.wx]; this.rain = damp(this.rain, w.rain, 0.35, dt); this.snow = damp(this.snow, w.snow || 0, 0.35, dt); this.cloud = damp(this.cloud, w.cloud, 0.3, dt); this.wa += dt * 0.02; const wk = w.wind * (0.7 + 0.3 * Math.sin(this.wa * 9)); this.wind[0] = Math.cos(this.wa) * wk; this.wind[1] = Math.sin(this.wa) * wk;
    let i = 0; while (K[i + 1][0] < h) i++; const A = K[i], B = K[i + 1], f = (h - A[0]) / (B[0] - A[0]), dk = clamp((this.cloud - 0.5) * 0.55, 0, 0.45) + this.dark * 0.55;
    const gray = this.b.setRGB(0.42, 0.45, 0.5).multiplyScalar(lerp(1, 0.35, this.night)); this.u.top.value.lerpColors(A[1], B[1], f).lerp(gray, dk); this.u.hor.value.lerpColors(A[2], B[2], f).lerp(gray, dk * 0.9); this.u.sc.value.lerpColors(A[3], B[3], f);
    const an = (h - 6) / 12 * Math.PI, day = h > 5.6 && h < 19.4; if (day) this.d.set(Math.cos(an), Math.max(0.22, Math.sin(an)), 0.42); else { const m = ((h + 24 - 18) % 24) / 12 * Math.PI; this.d.set(Math.cos(m), Math.max(0.3, Math.sin(m)), -0.4); } this.d.normalize();
    const tw = clamp(Math.min(Math.abs(h - 5.6), Math.abs(h - 19.4)) / 0.5, 0, 1); this.u.sun.value.copy(this.d); this.u.night.value = this.night * (1 - this.cloud * 0.7); this.u.cl.value = this.cloud;
    this.sun.color.copy(this.u.sc.value); this.sun.intensity = lerp(A[4], B[4], f) * (1 - dk) * tw; this.hemi.intensity = lerp(A[5], B[5], f) * (1 - dk * 0.35) + (this.flash || 0) * 3; this.hemi.color.lerpColors(this.u.top.value, this.u.hor.value, 0.5).lerp(this.a.set('#ffffff'), 0.45); if (this.flash) this.flash = Math.max(0, this.flash - dt * 5);
    const s = 124 / 1024 * 4; this.sun.target.position.set(Math.round(p.x / s) * s, Math.round(p.y / s) * s, Math.round(p.z / s) * s); this.sun.position.copy(this.sun.target.position).addScaledVector(this.d, 160);
    const F = this.scene.fog; F.color.copy(this.u.hor.value); F.near = lerp(90, 40, clamp(this.rain + this.snow, 0, 1)); F.far = lerp(700, 330, clamp(this.rain * 0.8 + this.snow + this.dark, 0, 1)); this.scene.background = null;
    this.dome.position.copy(cam.position); this.ru.cam.value.copy(cam.position); this.ru.k.value = Math.max(this.rain, this.snow); this.ru.sn.value = this.snow > this.rain ? 1 : 0; this.ru.w.value.set(...this.wind); this.drops.visible = this.ru.k.value > 0.05; uni.rain.value = this.rain;
    if (w.bolt && (this.boltT -= dt) < 0) { this.boltT = 5 + Math.random() * 10; this.G.naturalBolt?.(); }
  }
}
