/* Naissance des 15 fusions à deux. Clé : éléments dans l'ordre F E T V O G. Mode d'emploi en tête de pairs.js, formes dans formes.js. */
import { R, TAU, V, io, part, ecran, haut, ruban, colonne, tourne, chute, couronne, pointes, pousse, arrache, pile, cage, vagues, converge, lunes, flocon } from './formes.js';
export const DUO = {
  // geyser : le cœur bout sous pression, s'enfonce, puis le sol crache une colonne blanche
  FE: { ronde: 'ressort', cam: { az: 1.3, az2: 0.7, el2: 0.1 },
    aura(D, q) { D.core.warp = 0.05 + 0.1 * q; D.core.sy = 1 + 0.16 * Math.sin(D.t * 22) * q; D.core.sx = 1 - 0.12 * Math.sin(D.t * 22) * q; if (R() < 0.7) { const p = D.sph(D.R); D.fx.one('steam', p.x, p.y, p.z, 0.7, 0, 6, 0); } },
    fin(D, k) { const j = chute(D, k, 0.25, 0.5, 0.6); D.core.s *= 1 - 0.6 * j; const u = part(k, 0.55, 1); if (u > 0) { const g = D.g; D.once('jet', () => { D.show.shock(g, 9, D.els, 0.7); D.shake(0.7); }); D.fx.funnel(g.x, g.y - 0.5, g.z, 15 * io(u), 0.8, 2.2, '#f4fbff', '#8fc4e6', u, 5); for (let i = 0; i < 7; i++) D.fx.one(i % 2 ? 'steam' : 'E', g.x + (R() - 0.5) * 1.5, g.y + 1, g.z + (R() - 0.5) * 1.5, 1.3, (R() - 0.5) * 5, 16 + R() * 10, (R() - 0.5) * 5); } } },
  // coulée de lave : la croûte se fend, la planète s'ouvre et saigne à flots
  FT: { ronde: 'duel', cam: { az: 0.9, az2: 1.3, el: 0.25, el2: 0.1 },
    aura(D, q) { D.core.crack = 0.3 + 0.7 * q; couronne(D, 'obsi', 9, 1.65 - 0.25 * q, 0.2, { sp: 0.8, wob: 0.3, tour: 1 }); },
    fin(D, k) { D.core.crack = 1; D.core.hot = 0.4 * k; D.core.sy = 1 - 0.3 * k; D.p.y -= 0.6 * k * haut(D); const h = D.p.y - D.g.y; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, l = 1 + 5 * k; ruban(D, 'F', 0.34, (u) => { const s = (1 - u) * Math.min(1, k * 1.6 - (i % 3) * 0.12); return s <= 0 ? D.p.clone() : D.onG(a, l * s, Math.max(0.2, h * (1 - s * 1.8) ** 3)); }, 1, 24); } for (let i = 0; i < 6 * k; i++) { const p = D.onG(R() * TAU, R() * 5 * k); D.fx.draw('lava', p.x, p.y, p.z, 0.25 + R() * 0.3); } D.core.s *= 1 - 0.75 * k ** 3; } },
  // sables mouvants : deux rubans de terre et d'eau tournent en entonnoir et avalent le cœur
  ET: { ronde: 'comete', cam: { az: 0.6, az2: 0.2, el: 0.3, el2: 0.75 },
    aura(D, q) { D.core.warp = 0.08; for (const [i, e] of ['E', 'T'].entries()) ruban(D, e, 0.28, (u) => D.at(D.t * 5 + i * Math.PI - u * 5, D.R * (1.35 + 0.5 * u), D.R * (0.9 - 1.8 * u))); },
    fin(D, k) { const h = haut(D); D.p.y -= (h + 0.4) * io(k); D.core.sy = 1 - 0.65 * k; D.core.sx = 1 + 0.7 * k; D.core.twist = 6 * k; for (let i = 0; i < 4; i++) ruban(D, i % 2 ? 'E' : 'T', 0.4, (u) => D.onG(D.t * 4 + i * TAU / 4 - u * 4, 0.6 + 6.5 * u * io(k), 0.25 + 0.5 * u)); tourne(D, 'mud', 4, 2.6 * k + 0.5, -0.2, 0.4, 6, 0.8); } },
  // tornade de feu : le yin-yang s'étire en colonne et creuse un entonnoir de flammes jusqu'au sol
  FV: { ronde: 'valse', cam: { az: 1.2, az2: 0.5 },
    aura(D, q) { for (let i = 0; i < 2; i++) ruban(D, i ? 'V' : 'F', 0.22, (u) => D.at(D.t * 9 + i * Math.PI - u * 4, D.R * (1.3 + 0.35 * u), D.R * (u - 0.5) * 2.2 * q)); },
    fin(D, k) { const h = haut(D); D.core.sx = 1 - 0.55 * k; D.core.sy = 1 + 1.3 * k; D.core.twist = 7 * k; D.core.s *= 1 - 0.5 * k ** 3; D.p.y += 0.8 * k; colonne(D, k, '#ffb066', '#d63c17', 0.7, 2.6); tourne(D, 'F', Math.ceil(4 * k), 1 + k, -h * k, 0, 11, 0.7, 2); for (let i = 0; i < 2; i++) ruban(D, 'F', 0.35, (u) => D.at(D.t * 12 + i * Math.PI - u * 9, D.R * (1.7 * k + 0.4) * (1 - 0.6 * u), 0.6 - h * io(k) * u), k); } },
  // trombe d'eau : un double serpent d'eau et de vent remonte du sol et aspire le cœur dans la colonne
  EV: { ronde: 'helice', cam: { az: 1.0, az2: 0.25, el2: 0.05 },
    aura(D, q) { D.core.warp = 0.08; for (let i = 0; i < 3; i++) { const p = D.sph(D.R * 1.5); D.fx.one('E', p.x, p.y, p.z, 0.4, 0, 3, 0); } lunes(D, ['E', 'V', 'E'], 1.7, 0.17, 4, 0.9, 1); },
    fin(D, k) { const h = haut(D), j = io(k); D.core.sx = 1 - 0.4 * k; D.core.sy = 1 + 0.8 * k; D.core.s *= 1 - 0.7 * k ** 2; D.p.y += 1.5 * j; D.fx.funnel(D.g.x, D.g.y - 0.5, D.g.z, (h + 5) * j + 0.5, 1.3, 0.6 + 2.6 * j, '#c8eeff', '#1f6fc4', 1, 4); vagues(D, k, 9, 3.2, 1.6 * k); for (let i = 0; i < 4; i++) ruban(D, i % 2 ? 'V' : 'E', 0.26, (u) => D.at(D.t * 9 + i * TAU / 4 - u * 7, D.R * (1.5 - 0.7 * u), 1.5 - (h + 1) * u), j); } },
  // tempête de sable : le cœur s'effrite en dunes tournantes, puis souffle un mur de sable à l'horizontale
  TV: { ronde: 'satellites', cam: { az: 1.45, az2: 0.9, dist: 1.1 },
    aura(D, q) { D.core.crack = 0.3 * q; pile(D, 4, 1.7, 0.45, 0.5, V(0.25, 1, 0.1), { w: 0.16, spin: 1.6 }); tourne(D, 'sand', 3, 1.8, -1, 1, 8, 0.5); },
    fin(D, k) { D.core.s *= 1 - k * k; D.core.twist = 5 * k; for (let i = 0; i < 9; i++) ruban(D, i % 3 ? 'T' : 'V', 0.3, (u) => { const a = i / 9 * TAU + D.t * 5 - u * 1.8, r = D.R * (1 + 5 * io(k)) * (1 - 0.35 * u); return D.at(a, r, -haut(D) * 0.5 * k + Math.sin(i * 2 + u * 3) * D.R * 0.8); }, 0.85, 24); for (let i = 0; i < 6; i++) { const a = R() * TAU, r = D.R * (1 + 4 * k), p = D.at(a, r, -haut(D) * R() * k); D.fx.one('sand', p.x, p.y, p.z, 1.6, -Math.sin(a) * 12, 1, Math.cos(a) * 12); } } },
  // lance de plasma : le cœur s'aplatit, traverse une rampe d'anneaux et devient un trait
  FO: { ronde: 'duel', cam: { az: 1.35, az2: 0.7, dist: 0.9 },
    aura(D, q) { for (let i = 0; i < 3; i++) D.E.hoop(D.p, D.R * (2.3 - 0.75 * q) * (1 + 0.15 * i), D.els, 0.7 * q, D.c.dir, { w: 0.05, spin: 1 + i }); },
    fin(D, k) { D.core.sx = 1 + 1.4 * k * k; D.core.sy = 1 - 0.86 * k * k; D.core.hot = k; const d = D.c.dir; for (let i = 0; i < 5; i++) D.E.hoop(V().copy(D.p).addScaledVector(d, i * 1.5 * k), D.R * (2.6 - 0.4 * i) * (1.2 - k), D.els, k, d, { spin: 1 + i * 0.4 }); ruban(D, 'O', 0.3 * k, (u) => V().copy(D.p).addScaledVector(d, D.R * 4 * k * (1 - 2 * u)), 1, 12); D.every('a', 0.04, () => D.fx.arc(D.sph(D.R * 2.4), D.p.clone(), 'O', 0.05, 0.1)); } },
  // marée électrique : deux murs d'eau se referment sur le cœur chargé, la vague éclate en éclairs
  EO: { ronde: 'huit', cam: { az: 1.5, az2: 0.8, el2: 0.16 },
    aura(D, q) { cage(D, 'c', 4, 1.35 + 0.15 * q, 0.03); vagues(D, 0.35 * q, 10, 5.5, 2.4, '#4d8ff0'); },
    fin(D, k) { const h = haut(D); D.p.y -= h * 0.72 * io(k); D.core.sy = 1 - 0.45 * k; D.core.sx = 1 + 0.5 * k; D.core.s *= 1 - 0.8 * k ** 4; vagues(D, 0.35 + 0.65 * k, 12, 5.5 - 3 * io(k), 2.4 + 2 * k, '#4d8ff0'); D.every('v', 0.05, () => { const a = R() * TAU; D.fx.arc(D.onG(a, 5.5 - 3 * k, 2.5), D.p.clone(), 'O', 0.05, 0.14); }); for (let i = 0; i < 4; i++) { const p = D.onG(R() * TAU, 5 - 3 * k, 1.5); D.fx.one('E', p.x, p.y, p.z, 1, 0, 6, 0); } } },
  // aimant : la limaille se dresse en oursin, claque sur le cœur, et tout est aspiré
  TO: { ronde: 'ressort', cam: { az: 0.7, az2: 1.25, el: 0.15 },
    aura(D, q) { pointes(D, 'crys', 26, 0.75, 0.05, q * (0.75 + 0.25 * Math.sin(D.t * 14)), '#7d808c'); arrache(D, 0.7 * q, 16, 6, '#6d7078'); },
    fin(D, k) { for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, w = 1 + Math.floor(i / 2) * 0.75; ruban(D, i % 2 ? 'O' : 'T', 0.09, (u) => { const a = u * Math.PI; return ecran(D, s * Math.sin(a) * w * 1.4 * (1 + k), Math.cos(a) * w * 1.5); }, (1 - k * 0.5), 20); } pointes(D, 'crys', 26, 0.75 * (1 - k) + 0.05, 0.05, 1, '#7d808c'); arrache(D, 0.7 + 0.8 * k, 30, 9, '#6d7078'); D.core.s *= 1 - 0.55 * k * k; D.every('m', 0.05, () => D.fx.arc(D.onG(R() * TAU, 5), D.p.clone(), 'O', 0.04, 0.12)); } },
  // orage : le cœur monte se cacher dans un nuage noir qui grossit et gronde
  VO: { ronde: 'atome', cam: { az: 1.1, az2: 0.5, el: -0.05, el2: -0.12, dist: 1.15 },
    aura(D, q) { for (let i = 0; i < 3; i++) { const a = R() * TAU, p = D.at(a, D.R * (1.2 + R() * 1.2 * q), D.R * 1.5); D.fx.one('ash', p.x, p.y, p.z, 1.3); } cage(D, 'c', 3, 1.4, 0.035); },
    fin(D, k) { D.p.y += 3.2 * io(k); D.core.sy = 1 - 0.55 * k; D.core.sx = 1 + 1.2 * k; D.core.k = 1 - 0.8 * k * k; for (let i = 0; i < 7; i++) { const a = R() * TAU, p = D.at(a, D.R * 3.2 * Math.sqrt(R()) * (0.4 + k), D.R * (0.4 + 0.5 * R())); D.fx.one('ash', p.x, p.y, p.z, 2); } for (let i = 0; i < 3; i++) ruban(D, 'V', 0.4, (u) => D.at(D.t * 4 + i * TAU / 3 - u * 3, D.R * (1.4 + 2 * k + 0.6 * u), D.R * 0.5), 0.6); D.every('b', 0.09, () => { D.fx.arc(D.at(R() * TAU, D.R * 2.4 * R()), D.onG(R() * TAU, 5 * R()), 'O', 0.09, 0.16, 1.4); D.flash(0.07); }); } },
  // choc thermique : givre et braise se disputent le cœur, qui se fendille puis vole en éclats
  FG: { ronde: 'duel', cam: { az: 1.55, az2: 1.0, dist: 0.85 },
    aura(D, q) { D.core.frost = 0.75 * (0.5 + 0.5 * Math.sin(D.t * 6)); D.core.hot = 0.3 * (0.5 - 0.5 * Math.sin(D.t * 6)); D.core.crack = 0.2 + 0.5 * q; converge(D, q, 8, 4, 0.1); },
    fin(D, k) { D.core.frost = 1 - k; D.core.crack = 1; const g = part(k, 0.55, 1); D.core.s *= g ? 1 + 0.6 * g : 1 - 0.35 * part(k, 0, 0.55); D.core.hot = g; D.core.star = 0.7 * g; D.core.lobes = 12; for (let i = 0; i < 18; i++) { const y = 1 - 2 * (i + 0.5) / 18, a = i * 2.4, s = Math.sqrt(1 - y * y), r = D.R * (1 + 3.4 * g), p = V(D.p.x + Math.cos(a) * s * r, D.p.y + y * r, D.p.z + Math.sin(a) * s * r); D.fx.draw(i % 2 ? 'crys' : 'lava', p.x, p.y, p.z, D.R * 0.17 * part(k, 0, 0.3)); } if (g > 0) { D.E.hoop(D.p, D.R * (1 + 4 * g), ['F'], 1 - g, D.back); D.E.hoop(D.p, D.R * (0.6 + 3 * g), ['G'], 1 - g, D.back); } } },
  // banquise : le cœur gèle, se pose sans bruit et une fleur de plaques de glace s'étend au sol
  EG: { ronde: 'chute', cam: { az: 0.8, az2: 0.3, el: 0.2, el2: 0.6 },
    aura(D, q) { D.core.frost = q; couronne(D, 'slab', 8, 1.6, [0.24, 0.05, 0.24], { sp: 0.7, wob: 0.25 }); },
    fin(D, k) { D.core.frost = 1; const j = io(k); D.p.y -= haut(D) * 0.9 * j; D.core.sy = 1 - 0.5 * j; D.core.s *= 1 - 0.6 * k ** 3; for (let i = 0; i < 30; i++) { const r = 0.8 + (i % 5) * 1.35, v = part(k, 0.15 + (i % 5) * 0.13, 0.4 + (i % 5) * 0.13); if (!v) continue; const p = D.onG(i * 2.4, r, -0.1); D.fx.draw('slab', p.x, p.y + 0.6 * Math.sin(v * Math.PI), p.z, [0.75 * v, 0.22, 0.75 * v]); } for (let i = 0; i < 3; i++) { const p = D.onG(R() * TAU, 6 * j); D.fx.one('snow', p.x, p.y + 0.4, p.z, 0.8, 0, 1.5, 0); } } },
  // pics de permafrost : une couronne de roches et de glaces se serre, puis plonge et ressort en pics
  TG: { ronde: 'etoile', cam: { az: 0.5, az2: 1.1, el: 0.05, el2: 0.14 },
    aura(D, q) { D.core.frost = 0.5 * q; pointes(D, 'ice', 16, 0.95, 0.2, q); },
    fin(D, k) { pointes(D, 'ice', 16, 0.95, 0.2, 1); D.core.frost = 0.6; const j = chute(D, k, 0.4, 1.4, 1); if (j > 0.75) { D.once('pic', () => { D.shake(0.8); D.show.shock(D.g, 9, D.els, 0.7); }); } pousse(D, 'ice', 9, 2.2, 3.6, 0.9, part(k, 0.7, 1), null, 0.25); pousse(D, 'col', 7, 3.6, 2.4, 0.5, part(k, 0.75, 1), '#8a7a6c', -0.35, 0.3); } },
  // blizzard : une étoile de neige géante s'ouvre derrière le cœur, puis se disperse en rafales
  VG: { ronde: 'satellites', cam: { az: 0.35, az2: 0.1, el: 0.1, dist: 1.1 },
    aura(D, q) { flocon(D, 2.7, io(q)); },
    fin(D, k) { D.core.star = 0.5 * k; D.core.lobes = 6; D.core.s *= 1 - 0.8 * k * k; D.core.frost = 0.6; for (let i = 0; i < 8; i++) ruban(D, i % 2 ? 'V' : 'G', 0.26, (u) => D.at(D.t * 6 + i / 8 * TAU - u * 2.6, D.R * (1 + 4.5 * io(k)) * (1 - 0.3 * u), -haut(D) * 0.6 * k + Math.sin(i * 3) * D.R), 0.8, 24); for (let i = 0; i < 6; i++) { const a = R() * TAU, p = D.at(a, D.R * (1 + 4 * k), -haut(D) * R() * k); D.fx.one('snow', p.x, p.y, p.z, 1, -Math.sin(a) * 12, 0, Math.cos(a) * 12); } } },
  // givre conducteur : des prismes en orbite se renvoient la foudre, la toile se tend puis part en chaîne
  OG: { ronde: 'etoile', cam: { az: 0.9, az2: 0.4, el: 0.35, el2: 0.4 },
    aura(D, q) { couronne(D, 'crys', 6, 2.1, [0.16, 0.42, 0.16], { sp: 0.9, wob: 0.2 }); D.every('p', 0.06, () => { const i = Math.floor(R() * 6), P = (n) => { const a = D.t * 0.9 + n / 6 * TAU; return D.at(a, 2.1 * D.R, Math.sin(a) * 0.2 * D.R); }; D.fx.arc(P(i), P(i + (R() < 0.5 ? 1 : 2)), 'O', 0.045, 0.12, 0.6); D.fx.arc(P(i), D.sph(D.R * 0.9), 'G', 0.03, 0.12, 0.6); }); },
    fin(D, k) { D.core.frost = k; D.core.hot = 0.5 * k; D.core.s *= 1 - 0.8 * k ** 3; const r = 2.1 + 3.4 * io(k); couronne(D, 'crys', 6, r, [0.2, 0.55, 0.2], { sp: 0.9, y: -1.4 * k }); D.every('l', 0.04, () => { const i = Math.floor(R() * 6), P = (n) => D.at(D.t * 0.9 + n / 6 * TAU, r * D.R, -1.4 * k * D.R); D.fx.arc(P(i), P(i + 1), 'O', 0.07, 0.12); D.fx.arc(P(i), P(i + 3), 'G', 0.05, 0.12); }); for (let i = 0; i < 6; i++) D.E.flare(D.at(D.t * 0.9 + i / 6 * TAU, r * D.R, -1.4 * k * D.R), D.R * 0.8, i % 2 ? 'O' : 'G', 0.6 * k, { rays: 0.6 }); } },
};
