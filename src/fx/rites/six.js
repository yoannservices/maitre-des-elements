/* Les six éléments : la tornade originelle. Elian décolle dans une colonne de vent, six astres tournent autour de lui et partent un par un,
   chacun allume un pilier de lumière ; les six forment un astre qui s'effondre en trou noir, puis éclate en tornade. Mode d'emploi en tête de pairs.js. */
import * as THREE from 'three';
import { height, waterLevel } from '../../world/terrain.js';
import { clamp, sstep } from '../../logic/util.js';
const R = Math.random, TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), io = (k) => k * k * (3 - 2 * k), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), a1 = V(), b1 = V();
const top = (x, z) => Math.max(height(x, z), waterLevel(x, z));
/* pied du pilier de l'élément i, en cercle autour du point visé */
const foot = (D, i) => { const a = i / 6 * TAU + Math.atan2(D.f.z, D.f.x) + 0.52, x = D.g.x + Math.cos(a) * 14, z = D.g.z + Math.sin(a) * 14; return V(x, top(x, z), z); };
/* filet d'énergie en spirale de a vers le cœur ; k : avancée */
const feed = (D, a, e, k, s) => { const P = [], n = 26, h = D.p.clone(); for (let i = 0; i < n; i++) { const q = k - i / n * 0.62; if (q < 0) break; const w = Math.max(0, 1 - q) ** 1.4, an = q * 3.2 + s + D.t * 0.9; P.push(V(a.x + (h.x - a.x) * q + Math.cos(an) * w * q * 9, a.y + (h.y - a.y) * q ** 1.6, a.z + (h.z - a.z) * q + Math.sin(an) * w * q * 9)); } D.E.trail(P, 0.4 + 0.2 * Math.sin(D.t * 9 + s), e, D.cam, 0.65); };
export const SIX = {
  ronde: 'atome', cam: { az: 1.5, az2: 0.12, el: -0.2, el2: 0.3 },
  /* autour d'Elian, du début à la fin */
  sol(D, dt) {
    const { G, fx, E, show, t } = D, P = G.player, up = clamp((t - 0.35) / 1.4, 0, 1) * clamp((D.t3 - t) * 2, 0.4, 1), fly = G.cast.fusion.fly, c = a1.set(P.pos.x, P.pos.y + fly + 1, P.pos.z), g = V(P.pos.x, top(P.pos.x, P.pos.z), P.pos.z);
    D.once('envol', () => { show.shock(g, 13, ['V'], 0.9); show.helix(() => g, D.els, 2.1, 2.6, 0.9, 7, 1.6, 0.13); D.shake(0.6); G.audio.play('boom', 0.6); for (let i = 0; i < 30; i++) { const a = R() * TAU; fx.one('sand', g.x + Math.cos(a), g.y + 0.3, g.z + Math.sin(a), 1.2, Math.cos(a) * 11, 1.5, Math.sin(a) * 11); } });
    // pierres arrachées qui montent avec lui
    D.st ??= Array.from({ length: 26 }, () => [R() * TAU, 2.2 + R() * 4.2, 0.09 + R() * 0.26, R(), 0.4 + R() * 1.1]); for (const s of D.st) { const a = s[0] + t * s[4], h = up * (0.4 + s[3] * 5.6) + Math.sin(t * 1.6 + s[0]) * 0.25; fx.draw('rock', g.x + Math.cos(a) * s[1], g.y - 0.3 + h, g.z + Math.sin(a) * s[1], s[2] * Math.min(1, up * 3), q4.setFromEuler(eu.set(t + s[0], t * s[4], 0)), '#cbb79a'); }
    // colonne de vent, aura et anneaux qui tournent autour de lui
    if (R() < 0.8) { const a = t * 9 + R(), r = 1 + R(); fx.one('V', c.x + Math.cos(a) * r, g.y + R() * 1.5, c.z + Math.sin(a) * r, 0.35, -Math.sin(a) * 5, 7, Math.cos(a) * 5); } E.flare(b1.copy(c).addScaledVector(D.back, -0.6), 2.6 + 0.3 * Math.sin(t * 7), D.els[Math.min(5, Math.floor(Math.max(0, t - 1.7) / 0.66))], 0.3 * up, { rays: 1.2, streak: 0.3 });
    for (let i = 0; i < 2; i++) E.hoop(c, 1.7 + 0.35 * i, D.els, 0.4 * up, V(Math.sin(t * 1.3 + i * 2), 1.6, Math.cos(t * 1.1 + i * 2)), { w: 0.07, spin: 0.5 - i });
    // les astres qui n'ont pas encore été tirés
    for (const b of D.balls) { const left = D.T.lead + b.i * D.T.gap - 0.42 - t; if (left <= 0) continue; const a = t * 1.9 + b.i / 6 * TAU, k = up * Math.min(1, left * 4), r = 0.24 * k; const p = V(c.x + Math.cos(a) * 2.2 * k, c.y + 0.3 + Math.sin(a * 2) * 0.25, c.z + Math.sin(a) * 2.2 * k); if (r > 0.01) { E.core(p, r, [b.e], { rot: t * 3, warp: 0.1, aur: 1.2 }); if (R() < 0.3) fx.one(b.e === 'F' ? 'ember' : b.e, p.x, p.y, p.z, 0.18); } }
    // piliers de lumière : un par astre arrivé
    D.once('cercle', () => { show.circle(D.g, 30, D.els, D.end + 0.4, 1.1); }); for (const b of D.balls) { const t0 = D.T.lead + b.i * D.T.gap + D.T.fly; if (t < t0) continue; D.once('pilier' + b.i, () => { const q = foot(D, b.i); show.beam(q, 1.2, 95, [b.e], D.end - t0); show.shock(q, 11, [b.e], 0.9); fx.burst(V(q.x, q.y + 1, q.z), b.e, 20, 11, 1.4); G.audio.big(b.e, 0.55); }); if (t > D.t2 && t < D.t4 + 0.9) feed(D, foot(D, b.i), b.e, Math.min(1.6, (t - D.t2) * 0.75), b.i); }
    // ciel : éclairs lointains
    D.every('ciel', 0.32, () => { if (t < 1.5) return; const a = R() * TAU, r = 26 + R() * 20, x = D.g.x + Math.cos(a) * r, z = D.g.z + Math.sin(a) * r, y = top(x, z); fx.arc(V(x + R() * 8, y + 60, z), V(x, y, z), 'O', 0.16, 0.22, 2.2); if (R() < 0.4) D.flash(0.06); });
  },
  /* autour de l'astre */
  aura(D, q) {
    const { E, fx, t, R: r } = D, C = D.core; D.halo = 0.4 + 0.25 * q; C.hole = 0.42 * sstep(0.35, 1, q); C.twist = 3.4 * sstep(0.3, 1, q); C.aur = 1.3; C.s *= 1 + 0.1 * Math.sin(t * 6) * q; D.sw.rad = r * 2.6; D.sw.q = 1; D.sw.spd = 3 + 4 * q;
    for (let i = 0; i < 6; i++) { const a = t * (0.9 + i * 0.13) + i * 1.05; E.hoop(D.p, r * (1.35 + i * 0.24) * Math.min(1, q * 5 + 0.2), [D.els[i], D.els[(i + 1) % 6]], 0.75, V(Math.sin(a), Math.cos(a * 0.7 + i), Math.cos(a)), { w: 0.05, spin: 0.5 + 0.1 * i }); }
    D.every('arc6', 0.05, () => fx.arc(D.sph(r * 1.05), D.sph(r * (1.8 + 1.4 * q)), D.els[Math.floor(R() * 6)], 0.09, 0.14)); D.every('sol6', 0.16, () => { D.shake(0.25 + 0.35 * q); const a = R() * TAU, p = D.onG(a, 4 + R() * 16); fx.one('T', p.x, p.y, p.z, 1.6, 0, 9 + R() * 8, 0); });
    // le sol se soulève vers l'astre
    D.dq ??= Array.from({ length: 34 }, () => [R() * TAU, 5 + R() * 15, 0.25 + R() * 0.8, R()]); for (const s of D.dq) { const k = clamp(q * 1.5 - s[3] * 0.5, 0, 1), a = s[0] + t * 0.8 + k * 2, d = s[1] * (1 - 0.72 * k * k), p = D.onG(a, d); fx.draw('rock', p.x, p.y - 0.8 + (D.p.y - p.y + 1) * k * k * 0.9, p.z, s[2] * Math.min(1, k * 6 + 0.01), q4.setFromEuler(eu.set(t * 2 + s[0], t, 0)), '#bfa98c'); }
  },
  /* le trou noir avale tout, silence, puis l'explosion et la tornade */
  fin(D, k) {
    const { G, E, fx, show, t, R: r } = D, C = D.core, h = D.p.y - D.g.y, im = clamp(k / 0.42, 0, 1), ex = clamp((k - 0.5) / 0.5, 0, 1); C.hole = 0.42 + 0.5 * im; C.twist = 3.4 + 9 * im;
    if (k < 0.5) { C.s *= 1 - 0.93 * im ** 2.6; D.halo = 0.65 * (1 - im); D.sw.rad *= 1 - 0.85 * im ** 2; D.sw.spd = 9; D.zoom = 12 * im * im; D.dim = 0.62 + 0.25 * im; for (let i = 0; i < 6; i++) E.hoop(D.p, r * (2.8 - 2.5 * im) * (1 + 0.16 * i), D.els, 0.8 * (1 - 0.6 * im), V(Math.sin(i + t * 3), 1, Math.cos(i * 2 + t * 3)), { w: 0.05, spin: 2 }); E.flare(D.p, r * (1 + 5 * im * im), 'O', im * im, { rays: 0.4, streak: 2.4, color: '#ffffff' }); return; }
    D.once('boum', () => { G.audio.play('boom', 1); G.audio.core(D.els); D.flash(0.6); D.shake(1.3); D.lines = 1; show.beam(V(D.g.x, D.g.y, D.g.z), 3, 170, D.els, 1.1); show.dome(D.p, 30, D.els, 1.1); D.els.forEach((e, i) => { show.shock(D.g, 24 + i * 6, [e], 1 + i * 0.12); fx.burst(D.p, e, 26, 24, 2); }); show.signs(V(D.g.x, D.g.y + 6, D.g.z), D.els, 17, 15, 6, 2.6); });
    C.s = 0.12 + 0.75 * io(ex); C.sy = 1 + 2.2 * ex; C.sx = 1 - 0.45 * ex; C.hot = 1 - ex; C.hole = 0; C.k = 1 - ex; D.sw.ex = ex; D.sw.rad = r * 4; D.halo = 0.8 * (1 - ex); D.zoom = 12 * (1 - Math.min(1, ex * 5)) - 9 * io(ex);
    for (let i = 0; i < 6; i++) E.hoop(D.p, r * (1 + (7 + i * 1.6) * ex ** 0.6), [D.els[i], D.els[(i + 1) % 6]], (1 - ex) * 0.9, V(Math.sin(i * 1.05) * 0.9, 0.9, Math.cos(i * 1.05) * 0.9), { w: 0.05, spin: 1.5 });
    // la tornade descend du ciel et monte du sol en même temps
    const H = 58 * io(ex) + 2; fx.funnel(D.g.x, D.g.y - 1, D.g.z, H, 7 * ex + 0.5, 38 * io(ex) + 1, '#c9a6ff', '#4a2f96', ex, 2.4); fx.funnel(D.g.x, D.g.y - 1, D.g.z, H * 0.8, 4 * ex + 0.3, 22 * io(ex) + 1, '#ffb066', '#2f9dff', ex, 3.2); for (let i = 0; i < 10; i++) { const a = t * 6 + i * 0.63, y = R() * h * 1.4, d = 3 + y * 0.5, e = D.els[i % 6]; fx.one(e, D.g.x + Math.cos(a) * d, D.g.y + y, D.g.z + Math.sin(a) * d, 1.7, -Math.sin(a) * 18, 5, Math.cos(a) * 18); }
  },
};
