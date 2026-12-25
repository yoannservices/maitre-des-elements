/* Cinématique de fusion : le monde se fige, Elian tire ses éléments un par un, ils se rejoignent, deviennent un yin-yang
   (ou une spirale à autant de bras que d'éléments), puis le sort apparaît. Plus il y a d'éléments, plus c'est long et grand.
   Tempo commun ici ; ce qui est propre à chaque fusion est dans rites/ (mode d’emploi en tête de pairs.js). Aucun effet sur les dégâts. */
import * as THREE from 'three';
import { EL, ELS, canon } from '../logic/spells.js';
import { clamp, damp, lerp, sstep } from '../logic/util.js';
import { height, waterLevel } from '../world/terrain.js';
import { Energy, TAIL } from './energy.js';
import { GLOW } from './show.js';
import { PAIRS } from './rites/pairs.js';
import { DUO } from './rites/duo.js';
import { TRIO } from './rites/trio.js';
import { GRAND } from './rites/grand.js';
import { SIX } from './rites/six.js';
const R = Math.random, TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), top = (x, z) => Math.max(height(x, z), waterLevel(x, z)), $ = (s) => document.querySelector(s);
const io = (k) => k * k * (3 - 2 * k), outBack = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
export const RITES = { ...DUO, ...TRIO, ...GRAND, FETVOG: SIX };
/* tempo par nombre d'éléments, en secondes. lead : avant le 1er tir, gap : entre deux tirs, fly : vol, mix : rapprochement, core : cœur qui tourne, fin : naissance du sort. r : rayon du cœur, h : hauteur au-dessus de la cible */
export const TEMPO = [null, null,
  { lead: 0.3, gap: 0.5, fly: 0.55, mix: 0.6, core: 0.9, fin: 0.7, r: 1.15, h: 3.4, w: 0.17, dist: 5 },
  { lead: 0.35, gap: 0.46, fly: 0.6, mix: 0.9, core: 1.25, fin: 1, r: 1.6, h: 5, w: 0.2, dist: 7.2 },
  { lead: 0.35, gap: 0.42, fly: 0.62, mix: 1.1, core: 1.5, fin: 1.25, r: 2, h: 6.4, w: 0.24, dist: 9.2 },
  { lead: 0.35, gap: 0.4, fly: 0.64, mix: 1.25, core: 1.8, fin: 1.45, r: 2.4, h: 7.6, w: 0.27, dist: 11.2 },
  { lead: 1.7, gap: 0.66, fly: 0.8, mix: 2, core: 2.7, fin: 1.9, r: 5, h: 17, w: 0.5, dist: 24 }];
/* vol de chaque élément, k de 0 à 1 : écart à la ligne droite [côté, haut], en mètres. L : distance, s : côté */
const PATH = {
  F: (k, L, s) => [Math.sin(k * 21) * 0.22, Math.sin(k * Math.PI) * L * 0.08 + Math.cos(k * 17) * 0.2],
  E: (k, L, s) => [Math.sin(k * TAU) * Math.min(3.2, L * 0.2) * s, Math.sin(k * Math.PI) * L * 0.07],
  T: (k, L) => [0, Math.sin(k * Math.PI) * Math.min(7, L * 0.34)],
  V: (k, L, s) => [Math.cos(k * 26) * 1.1 * s, Math.sin(k * 26) * 1.1 + Math.sin(k * Math.PI) * 0.8],
  O: (k, L, s) => { const j = Math.floor(k * 7); return [(j % 2 ? 1 : -1) * s * Math.min(1.9, L * 0.12) * (0.6 + 0.4 * Math.sin(j * 5)), Math.cos(j * 9) * Math.min(1.2, L * 0.08)]; },
  G: (k, L, s) => [Math.sin(k * Math.PI) * Math.min(2.6, L * 0.16) * s, 0.2],
};
/* rapprochement : [angle, rayon, profondeur, hauteur] de la boule i dans le plan de l'écran, k de 0 à 1, a : angle commun */
export const RONDES = {
  valse: (k, a) => [a, 1 - io(k)],
  duel: (k, a) => [a * 0.35, Math.abs(Math.cos(k * Math.PI * 2.5)) * (1 - k * 0.35) + 0.12 * (1 - k)],
  comete: (k, a, i) => (i ? [a * 1.6, (1 - io(k)) * (1 + 0.25 * i)] : [a, (1 - Math.min(1, k * 2.4))]),
  huit: (k, a) => { const q = 1 - io(k), x = Math.sin(a), y = Math.sin(a * 2) * 0.55; return [Math.atan2(y, x), Math.hypot(x, y) * q * 1.25]; },
  helice: (k, a, i, n) => [a, 0.62 * (1 - k ** 4), 0, Math.cos(k * Math.PI) * (i % 2 ? 1 : -1) * 1.1 * (1 - k)],
  atome: (k, a, i, n) => [a * 1.3, 1 - k ** 3, Math.sin(a * 1.3 + i * 2.1) * 1.2 * (1 - k)],
  ressort: (k, a) => [a, (0.55 + 0.45 * Math.cos(k * TAU * 2)) * (1 - k ** 5) + 0.35 * Math.sin(k * Math.PI)],
  chute: (k, a) => [a, (1 - Math.min(1, k * 1.5)) * 0.9 + 0.1 * (1 - k), 0, k < 0.65 ? io(k / 0.65) * 2.1 : 2.1 * (1 - ((k - 0.65) / 0.35) ** 2)],
  etoile: (k, a, i, n) => { const s = k * 5, j = Math.floor(s), f = io(Math.min(1, (s - j) * 1.8)), st = Math.max(1, Math.floor(n / 2)) + (n === 2 ? 0.5 : 0), a0 = (i + j * st) / n * TAU, a1 = (i + (j + 1) * st) / n * TAU, q = 1 - k ** 3, x = lerp(Math.cos(a0), Math.cos(a1), f) * q, y = lerp(Math.sin(a0), Math.sin(a1), f) * q; return [Math.atan2(y, x), Math.hypot(x, y)]; },
  satellites: (k, a, i) => { const q = 1 - io(k), x = Math.cos(a) * (1 + 0.4 * (i % 2)), y = Math.sin(a) * (i % 2 ? 0.45 : 1); return [Math.atan2(y, x), Math.hypot(x, y) * q]; },
};
export class Fusion {
  constructor(G) { this.G = G; this.E = new Energy(G.scene); this.on = null; this.out = null; this.fly = 0; this.tmp = [V(), V(), V(), V()]; this.pos = V(); this.look = V(); this.ct = new THREE.Vector2(); this.cpos = V(); this.clook = V(); }
  /* c : sort préparé par Cast.go ; order : éléments dans l'ordre choisi ; open : fait apparaître le vrai sort */
  play(c, order, open) {
    const G = this.G, P = G.player, n = order.length, T = TEMPO[n], six = n === 6, form = c.sp.form, p = V(); clearTimeout(this.to); this.clear(); G.cast.show.dk = null;
    if (six) { p.copy(c.from).addScaledVector(c.flat, 26); p.y = top(p.x, p.z) + T.h; } else if (c.landed) { p.copy(c.tgt); p.y = Math.max(p.y + T.h, c.aim.y + T.r + 1.2); } else if (form === 'beam') { p.copy(c.from).addScaledVector(c.dir, 2.6 + T.r); p.y = Math.max(p.y, top(p.x, p.z) + T.r * 2.6); } else { p.copy(c.from).addScaledVector(c.flat, 3.6 + T.r); p.y = Math.max(top(p.x, p.z) + T.h * 0.85, c.from.y); }
    const g = V(p.x, top(p.x, p.z), p.z), f = V(p.x - P.pos.x, 0, p.z - P.pos.z); if (f.lengthSq() < 0.5) f.copy(c.flat); f.normalize(); const sd = V(f.z, 0, -f.x), rite = RITES[canon(order)];
    const D = this.on = { G, fx: G.fx, show: G.cast.show, E: this.E, c, open, els: order, n, T, rite, p: p.clone(), p0: p, g, R: T.r, f, sd, side: 1, t: 0, dt: 0, a: R() * TAU, w: 1.6, phase: 'tir', core: {}, dim: 0, lines: 0, fl: 0, zoom: 0, done: new Set(), clock: {}, balls: order.map((e, i) => ({ e, i, pts: [], p: V(), s: 0, on: 0 })), tip: V(), yaw: Math.atan2(f.x, f.z),
      once: (k, fn) => { if (!D.done.has(k)) { D.done.add(k); fn(); } }, every: (k, s, fn) => { if ((D.clock[k] = (D.clock[k] ?? 0) - D.dt) <= 0) { D.clock[k] = s; fn(); } },
      at: (a, r, y = 0) => V(D.p.x + Math.cos(a) * r, D.p.y + y, D.p.z + Math.sin(a) * r), sph: (r) => { const a = R() * TAU, z = R() * 2 - 1, q = Math.sqrt(1 - z * z); return V(D.p.x + Math.cos(a) * q * r, D.p.y + z * r, D.p.z + Math.sin(a) * q * r); }, onG: (a, r, y = 0.2) => { const x = g.x + Math.cos(a) * r, z = g.z + Math.sin(a) * r; return V(x, top(x, z) + y, z); },
      shake: (v) => { P.shake = Math.max(P.shake, v); }, flash: (v) => { D.fl = Math.max(D.fl, v * (G.opt.calm ? 0.2 : 1)); }, cam: G.cam, right: V(1, 0, 0), up: V(0, 1, 0), back: V(0, 0, 1) };
    D.t1 = T.lead; D.t2 = T.lead + (n - 1) * T.gap + T.fly; D.t3 = D.t2 + T.mix; D.t4 = D.t3 + T.core; D.end = D.t4 + T.fin;
    // côté le plus dégagé pour la caméra
    const bad = (s) => { let b = 0; for (const [q, k, y] of [[P.pos, 2.4, 1.4], [p, T.dist * 0.8, 0]]) for (let i = 1; i <= 6; i++) { const x = q.x + sd.x * s * k * i / 6 - f.x * i * 0.3, z = q.z + sd.z * s * k * i / 6 - f.z * i * 0.3, Y = q.y + y; if (G.solids.at(x, Y, z, 0.4) || height(x, z) > Y) b += 2; b += G.flora.around(x, z, 2.5).length; } return b; }; D.side = bad(1) <= bad(-1) ? 1 : -1;
    // hauteur libre au-dessus de la tête pour s'envoler
    D.sky = 0; if (six) for (D.sky = 0.5; D.sky < 5.5 && !G.solids.at(P.pos.x, P.pos.y + 2 + D.sky, P.pos.z, 0.4); D.sky += 0.5);
    G.cine = D; document.body.classList.add('cine'); const el = $('#cine'); el.className = ''; el.innerHTML = `<span>${order.map((e) => `<i style="--c:${GLOW[e]}">${EL[e].name}</i>`).join('<u>+</u>')}</span><b style="--g:${order.map((e) => GLOW[e]).join(',')}">${c.sp.name}</b>`;
    if (six) { G.audio.play('origin', 1); D.show.circle(P.pos, 7, order, D.t2 + 1); } else { G.audio.launch(order); D.show.circle(P.pos, 2.4 + 0.5 * n, order, D.t2); D.show.shock(P.pos, 4 + n, order, 0.7); } P.rig.play('rite'); this.front(true); return D;
  }
  /* position de la main qui tire la boule i : droite, gauche, droite… */
  hand(i, o) { const P = this.G.player, B = P.rig.b; return (i % 2 ? B.hL : B.hR).o.getWorldPosition(o); }
  // ---------- déroulé ----------
  update(dt) {
    const E = this.E, G = this.G; E.begin(); const D = this.on; if (this.out) this.tail(dt); if (!D) { if (!this.out) return; } else { D.dt = dt; D.t += dt; this.run(D, dt); }
    const S = this.on || this.out; if (S) { const v = this.tmp[3].copy(S.p).project(G.cam); this.ct.set(clamp(v.x, -1, 1), clamp(v.y, -1, 1)); E.veil(S.dim, S.lines, S.fl, S.els[0], this.ct, innerWidth / innerHeight); S.fl = Math.max(0, S.fl - dt * 5); }
  }
  run(D, dt) {
    const { G, E, T, n, t, balls } = D, P = G.player, six = n === 6, tmp = this.tmp; D.right.set(1, 0, 0).applyQuaternion(G.cam.quaternion); D.up.set(0, 1, 0).applyQuaternion(G.cam.quaternion); D.back.set(0, 0, 1).applyQuaternion(G.cam.quaternion);
    D.dim = damp(D.dim, 0.48 + 0.05 * n, 4, dt); D.lines = damp(D.lines, 0, 5, dt); G.sky.dark = Math.max(G.sky.dark || 0, Math.min(1, t * 1.4) * (0.3 + n * 0.115)); D.p.copy(D.p0);
    if (six) { this.fly = damp(this.fly, t > 0.35 ? D.sky + Math.sin(t * 1.7) * 0.25 : 0, 2.2, dt); if (D.rite?.sol) D.rite.sol(D, dt); }
    const mixing = t >= D.t2, k3 = clamp((t - D.t2) / T.mix, 0, 1); D.w = damp(D.w, mixing ? 5 + 9 * k3 : 1.8, 6, dt); D.a += D.w * dt;
    // tirs, attente en ronde, rapprochement
    if (t < D.t3) for (const b of balls) {
      const t0 = T.lead + b.i * T.gap, k = (t - t0) / T.fly, a = D.a + b.i / n * TAU, ro = D.R * (n === 2 ? 1.75 : 1.9); if (t < t0 - Math.min(0.42, T.gap)) continue;
      D.once('prep' + b.i, () => { G.audio.el(b.e, 0.45, 1.5); P.rig.play(b.i % 2 ? 'tirG' : 'tirD'); });
      const h = this.hand(b.i, tmp[0]), sz = T.w * (six ? 1.5 : 1.75), r0 = six ? 0.34 : 0.3;
      if (k < 0) { b.pts.length = 0; b.s = clamp(1 + (t - t0) / Math.min(0.42, T.gap), 0, 1); b.p.copy(h); for (let i = 0; i < 2; i++) { const q = V(R() - 0.5, R() - 0.5, R() - 0.5).normalize().multiplyScalar(1.1); G.fx.one(b.e === 'F' ? 'ember' : b.e, h.x + q.x, h.y + q.y, h.z + q.z, 0.2, -q.x * 3.4, -q.y * 3.4, -q.z * 3.4); } b.from = h.clone(); }
      else {
        D.once('tir' + b.i, () => this.shot1(D, b)); const [ang, rad, z = 0, y = 0] = mixing ? (RONDES[D.rite?.ronde] || RONDES.valse)(k3, a, b.i, n) : [a, 1]; const s = tmp[1].copy(D.p).addScaledVector(D.right, Math.cos(ang) * rad * ro).addScaledVector(D.up, Math.sin(ang) * rad * ro + y * D.R).addScaledVector(D.back, z * ro);
        if (k < 1) { // vol, calculé en 4 pas pour une traînée lisse
          const old = tmp[2].copy(b.p), L = b.from.distanceTo(D.p); for (let j = 1; j <= 4; j++) { const K = clamp(k - (1 - j / 4) * dt / T.fly, 0, 1), q = b.e === 'G' ? 1 - (1 - K) ** 2 : b.e === 'O' ? Math.floor(K * 7) / 7 * 0.6 + K * 0.4 : K ** 1.25, o = PATH[b.e](K, L, b.i % 2 ? -1 : 1), m = (1 - K ** 3) * Math.min(1, K * 5); b.p.copy(b.from).lerp(s, q).addScaledVector(D.sd, o[0] * m); b.p.y += o[1] * m; if (j < 4) { b.pts.unshift(b.p.clone()); if (b.pts.length > TAIL) b.pts.pop(); } }
          if (b.e === 'O' && old.distanceTo(b.p) > 0.7) G.fx.arc(old.clone(), b.p.clone(), 'O', 0.05, 0.2); }
        else { D.once('pose' + b.i, () => this.landed(D, b)); b.p.lerp(s, 1 - Math.exp(-dt * (mixing ? 40 : 16))); }
        b.s = 1 + 0.35 * Math.max(0, 1 - Math.abs(k) * 3);
      }
      const r = b.s * lerp(r0, sz * (six ? 3.1 : 2.3), clamp(k, 0, 1)) * (1 + 0.5 * k3); b.pts.unshift(b.p.clone()); if (b.pts.length > TAIL) b.pts.pop(); if (k > 0) E.trail(b.pts, r * (b.e === 'O' ? 0.4 : 0.95), b.e, G.cam, n > 2 ? 1 - 0.6 * k3 : 1);
      E.core(b.p, r, [b.e], { rot: t * 3 + b.i, warp: b.e === 'F' ? 0.2 : b.e === 'E' ? 0.09 : 0.04, star: b.e === 'G' ? 0.22 : 0, lobes: 6, aur: 1.1 }); E.flare(b.p, r * 4.6, b.e, n > 3 ? 0.42 - 0.24 * k3 : 0.42, { seed: b.i * 0.3, rays: 0.8, streak: k > 0 && k < 1 ? 0.5 : 0.15 }); if (k > 0 && k < 1.15) { G.fx.one(b.e === 'F' ? 'ember' : b.e, b.p.x, b.p.y, b.p.z, r * 0.8); if (R() < 0.4) G.fx.one(b.e, b.p.x, b.p.y, b.p.z, r); }
      if (b.e === 'T') for (let j = 0; j < 4; j++) { const q = t * 4 + j * 1.57; G.fx.draw('rock', b.p.x + Math.cos(q) * r * 1.6, b.p.y + Math.sin(q * 1.3) * r * 0.5, b.p.z + Math.sin(q) * r * 1.6, r * 0.24, null, '#b98d5c'); }
      if (b.e === 'O' && R() < 0.35) { const q = V(R() - 0.5, R() - 0.5, R() - 0.5).normalize().multiplyScalar(r * 3).add(b.p); G.fx.arc(b.p.clone(), q, 'O', 0.02, 0.09); }
    }
    if (mixing) { D.once('mix', () => { P.rig.play('rite'); D.lines = 0.5; G.audio.rise(D.els, T.mix + T.core * 0.5); }); if (t < D.t3) { E.swarm(D.p, D.els, k3, { ga: k3 * 0.7, rad: D.R * 2.4, spd: 2.2, tilt: [0.5, 0.3], size: 0.05 + 0.012 * n, q: 0.35 + n * 0.1 }); E.flare(D.p, D.R * (1 + 2.5 * k3), D.els[0], k3 * k3 * 0.4, { rays: 1 }); } }
    // cœur : naît d'un coup, tourne, réagit, puis se transforme en sort
    if (t >= D.t3) {
      D.once('coeur', () => this.birth(D)); const kc = clamp((t - D.t3) / T.core, 0, 1), kf = clamp((t - D.t4) / T.fin, 0, 1), q = Math.min(1, (t - D.t3) / 0.34); D.rot = (D.rot || 0) + dt * (2.4 + 5.5 * kc * kc + kf * 10);
      const C = D.core = { s: 0.35 + 0.65 * outBack(q), rot: D.rot, aur: 1.15, hot: Math.max(0, 0.7 - q * 1.2), k: 1, ...(typeof D.rite?.core === 'object' ? D.rite.core : null) }; D.sw = { ga: 0.7 + 0.3 * q, rad: D.R * 2.5, spd: 2 + 2.5 * kc, tw: 3, flatY: 0.16, tilt: [0.45, 0.25], size: 0.05 + 0.012 * n, q: 0.35 + n * 0.1, k: 1 }; D.halo = 0.55;
      const N = n === 2 ? 1 : n; for (let i = 0; i < N; i++) { const a = D.els[i], b = D.els[(i + 1) % n]; PAIRS[canon([a, b])]?.(D, kc * (1 - kf), i, N); } D.rite?.aura?.(D, kc);
      if (t < D.t4) { D.phase = 'coeur'; D.once('nom', () => { $('#cine').className = 'on'; }); } else { D.phase = 'fin'; D.once('fin', () => { G.audio.rise(D.els, T.fin, 1); P.rig.play('ouvre'); }); if (D.rite?.fin) D.rite.fin(D, kf); else C.s *= 1 - kf ** 3; }
      E.swarm(D.p, D.els, D.sw.k, D.sw); E.flare(D.p, D.R * 4.2 * (0.85 + 0.15 * Math.sin(t * 9)), D.els[Math.floor(t * 5) % n], D.halo, { rays: 1, streak: 0.35, seed: 0.2 }); E.core(D.p, D.R * Math.max(0.01, C.s), D.els, C); G.fx.light(D.p, D.els[Math.floor(t * 6) % n], 120 + 60 * n, 0.2);
    }
    if (t >= D.end) this.release(D);
  }
  /* une boule part de la main */
  shot1(D, b) { const { G } = D, six = D.n === 6; G.audio.shot(b.e, b.i, D.n); D.shake(six ? 0.5 : 0.22 + 0.03 * D.n); D.lines = Math.max(D.lines, 0.35); G.fx.burst(b.from, b.e === 'F' ? 'ember' : b.e, 14 + 3 * D.n, 6, 0.32); G.fx.ring(b.from, six ? 3 : 1.4, 0.3, EL[b.e].rgb, 0); D.show.shock(G.player.pos, six ? 9 : 3.4, [b.e], 0.5); G.fx.light(b.from, b.e, 90, 0.3); }
  /* elle se met en place au-dessus de la cible */
  landed(D, b) { const { G } = D; G.audio.pick([b.e]); D.show.dome(b.p, D.R * 0.9, [b.e], 0.4); D.show.shock(D.g, D.R * (3 + b.i * 0.6), [b.e], 0.6); G.fx.burst(b.p, b.e, 10, 5, 0.4 * D.R); if (D.n === 6) { D.shake(0.35); D.flash(0.12); } }
  /* le cœur apparaît */
  birth(D) { const { G, n } = D; D.flash(0.35 + 0.09 * n); D.shake(0.3 + 0.1 * n); D.lines = 0.9; G.audio.core(D.els); D.show.dome(D.p, D.R * 1.9, D.els, 0.45); D.show.circle(D.g, D.R * (2.6 + 0.5 * n), D.els, D.T.core + D.T.fin + 0.6, n > 2 ? 0.8 : 0); D.show.shock(D.g, D.R * (4 + n), D.els, 0.9); for (const e of D.els) G.fx.burst(D.p, e, 14, 5 + 2 * n, 1); }
  /* le vrai sort s'ouvre, le jeu reprend, la caméra revient */
  release(D) {
    const G = this.G, P = G.player; this.on = null; G.cine = null; this.front(false); this.out = { ...D, t: 0, d: 0.55 + 0.1 * D.n, dim0: D.dim }; D.flash(0.3 + 0.05 * D.n); this.out.fl = D.fl; D.lines = 0.8; this.out.lines = 0.8;
    if (this.fly > 0.05) { P.pos.y += this.fly; P.vel.set(0, 0, 0); P.ground = false; P.fallY = P.pos.y; P.cs && (P.cs.y = P.pos.y); this.fly = 0; } else P.vel.set(0, 0, 0); P.rig.act = null; D.open(); if (D.n < 6) D.show.dk = { v: Math.min(1, G.sky.dark), t: 0.6, dur: 1.2 }; document.body.classList.remove('cine'); $('#cine').className = 'on end'; clearTimeout(this.to); this.to = setTimeout(() => { $('#cine').className = ''; }, 1300 + 200 * D.n);
  }
  tail(dt) { const o = this.out; o.t += dt; const k = Math.min(1, o.t / o.d); o.dim = o.dim0 * (1 - k); o.lines = damp(o.lines, 0, 6, dt); if (k < 0.6) { this.E.flare(o.p, o.R * (4 + 10 * k), o.els[0], (1 - k / 0.6) * 0.8, { rays: 1.4, streak: 1 }); } this.E.swarm(o.p, o.els, 1, { ga: 1, ex: 1 - (1 - k) ** 2, rad: o.R * 2.6, spd: 2, size: 0.05 + 0.012 * o.n, q: 0.35 + o.n * 0.1 }); if (k >= 1) this.out = null; }
  /* Elian et les formes (rochers, lames…) se dessinent après le voile sombre pendant la scène, donc restent bien éclairés */
  front(on) { const L = Object.values(this.G.fx.k).map((k) => k.M); this.G.player.rig.root.traverse((m) => { if (m.isMesh) L.push(m); }); for (const m of L) m.userData.fr ??= [[].concat(m.material).map((M) => M.transparent), m.renderOrder]; for (const m of L) { [].concat(m.material).forEach((M, i) => { M.transparent = on || m.userData.fr[0][i]; }); m.renderOrder = on ? 3 : m.userData.fr[1]; } }
  clear() { for (const t of this.G.timers) if (t.film) t.f = () => {}; if (this.on) this.front(false); if (this.on || this.fly) { document.body.classList.remove('cine'); $('#cine').className = ''; this.G.sky.dark = 0; } this.on = this.out = null; this.G.cine = null; this.fly = 0; this.E.begin(); }
  // ---------- caméra ----------
  /* appelée après la caméra normale : mélange le plan de cinéma avec elle */
  camera(dt, cam) {
    const D = this.on || this.out; if (!D) { if (cam.fov !== 62) { cam.fov = 62; cam.updateProjectionMatrix(); } return; } const { T, n, f, sd, side } = D, G = this.G, P = G.player, live = !!this.on, t = live ? D.t : D.end, six = n === 6; const pos = this.pos, look = this.look, c = D.rite?.cam || {}; let fov;
    const kt = sstep(D.t2 - T.fly * 0.75, D.t2 + T.mix * 0.35, t), kc = clamp((t - D.t2) / (D.end - D.t2), 0, 1), A = this.tmp[0].set(P.pos.x, P.pos.y + this.fly + 1.25, P.pos.z);
    // plan 1 : Elian de trois quarts face, puis la caméra passe derrière lui en suivant les boules
    const q = clamp(t / D.t2, 0, 1), an = lerp(0.95, six ? -2.6 : 2.5, io(q)) * (six ? -1 : 1), di = six ? lerp(4.4, 8.6, q) : 2.7 + 1.1 * q; const p1 = this.tmp[1].copy(A).addScaledVector(f, Math.cos(an) * di).addScaledVector(sd, Math.sin(Math.abs(an)) * di * side); p1.y += six ? lerp(-1, 0.6, q) : lerp(-0.35, 0.75, q); const l1 = this.tmp[2].copy(A).lerp(D.p, six ? 0.4 * sstep(T.lead, D.t2, t) : 0.1 + 0.38 * q * q);
    // plan 2 : le cœur, vu de côté puis de dos, en reculant quand le sort naît
    const az = lerp(c.az ?? 1.15, c.az2 ?? 0.45, io(kc)), ds = T.dist * (c.dist ?? 1) * (1 - 0.16 * Math.sin(kc * Math.PI) + 0.35 * kc ** 3), el = lerp(c.el ?? 0.06, c.el2 ?? 0.24, io(kc)); pos.copy(D.p0).addScaledVector(f, -Math.cos(az) * Math.cos(el) * ds).addScaledVector(sd, Math.sin(az) * Math.cos(el) * ds * side); pos.y += Math.sin(el) * ds; look.copy(D.p0).lerp(D.g, 0.5 * kc ** 3); look.y += (c.y || 0) * D.R * kt;
    pos.lerp(p1, 1 - kt); look.lerp(l1, 1 - kt); fov = lerp(six ? 60 : 52, 56 + 6 * kc, kt) - D.zoom; this.free(look, pos);
    if (D.ct0) { const s = 1 - Math.exp(-dt * 14); this.cpos.lerp(pos, s); this.clook.lerp(look, s); } else { D.ct0 = 1; if (live) { this.cpos.copy(pos); this.clook.copy(look); } }
    const w = live ? io(Math.min(1, D.t / 0.38)) : 1 - io(Math.min(1, D.t / D.d)), k = P.shake * P.shake * (G.opt.calm ? 0.15 : 1) * 0.6; const d = V(0, 0, -1).applyQuaternion(cam.quaternion).multiplyScalar(Math.max(6, this.clook.distanceTo(this.cpos))).add(cam.position); cam.position.lerp(this.cpos, w); cam.position.x += (R() - 0.5) * k; cam.position.y += (R() - 0.5) * k; cam.lookAt(d.lerp(this.clook, w)); cam.fov = lerp(62, fov, w); cam.updateProjectionMatrix();
  }
  /* garde la caméra hors du relief et des murs */
  free(a, p) { const G = this.G, d = V().copy(p).sub(a), L = d.length(); d.divideScalar(L || 1); for (let s = 1.2; s < L; s += 0.5) { const x = a.x + d.x * s, y = a.y + d.y * s, z = a.z + d.z * s; if (G.solids.at(x, y, z, 0.25)) { p.copy(a).addScaledVector(d, Math.max(1.4, s - 0.6)); break; } } p.y = Math.max(p.y, top(p.x, p.z) + 0.5); }
}
export { ELS };
