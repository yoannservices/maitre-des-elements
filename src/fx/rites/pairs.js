/* Réactions entre deux éléments voisins autour du cœur. À trois éléments et plus, elles s'enchaînent dans l'ordre choisi.
   LISEZ-MOI, valable pour tous les fichiers de rites/ : une fonction reçoit D, l'état de la cinématique :
   D.p centre du cœur, D.g point au sol dessous, D.R rayon du cœur, D.els éléments dans l'ordre choisi, D.n leur nombre, D.t temps, D.dt durée de l'image.
   D.fx particules et formes (one, burst, draw, arc, line, funnel, bubble, ring), D.show cercles, ondes, dômes, hélices, signes, D.E cœurs, éclats, anneaux, traînées.
   D.at(a, r, y) point autour du cœur, D.sph(r) point au hasard sur une sphère, D.onG(a, r) point au sol. D.once(nom, f) une seule fois, D.every(nom, s, f) toutes les s secondes.
   D.core réglages du cœur pour cette image (s taille, sx, sy, warp, star, lobes, crack, frost, hole, twist, hot, aur), D.sw ceux de la poussière d'étoiles. */
const R = Math.random, TAU = Math.PI * 2;
/* point qui tourne sur l'anneau n°i, incliné */
const orb = (D, a, r, i = 0) => { const p = D.at(a, r); p.y += Math.sin(a + i * 2) * r * 0.45; return p; };
export const PAIRS = {
  FE: (D, q, i) => { for (let j = 0; j < 2; j++) { const p = D.sph(D.R * 1.05); D.fx.one('steam', p.x, p.y, p.z, 0.5 * D.R, (p.x - D.p.x) * 2, 2 + 3 * q, (p.z - D.p.z) * 2); } D.core.warp = Math.max(D.core.warp || 0, 0.05 + 0.08 * q); },
  FT: (D, q, i) => { D.every('ft' + i, 0.09, () => { const p = D.sph(D.R); D.fx.one('ember', p.x, p.y, p.z, 0.4, 0, -2, 0); }); for (let j = 0; j < 5; j++) { const p = orb(D, D.t * 2.2 + j * TAU / 5 + i, D.R * (1.7 - 0.3 * q), i); D.fx.draw('lava', p.x, p.y, p.z, D.R * (0.1 + 0.05 * (j % 3))); } D.core.crack = Math.max(D.core.crack || 0, q * 0.4); },
  FV: (D, q, i) => { for (let j = 0; j < 3; j++) { const a = D.t * 8 + j * TAU / 3 + i, p = D.at(a, D.R * 1.35, Math.sin(D.t * 3 + j * 2) * D.R); D.fx.one(j ? 'ember' : 'F', p.x, p.y, p.z, 0.32 * D.R, -Math.sin(a) * 6, 1, Math.cos(a) * 6); } },
  FO: (D, q, i) => { D.every('fo' + i, 0.05, () => D.fx.arc(D.sph(D.R), D.sph(D.R * (1.5 + q)), R() < 0.5 ? 'F' : 'O', 0.03 * D.R, 0.12)); D.core.hot = Math.max(D.core.hot || 0, 0.12 * q); },
  FG: (D, q, i) => { const p = D.sph(D.R * 1.1); D.fx.one(R() < 0.5 ? 'ember' : 'snow', p.x, p.y, p.z, 0.5, (p.x - D.p.x) * 3, (p.y - D.p.y) * 3, (p.z - D.p.z) * 3); D.core.crack = Math.max(D.core.crack || 0, 0.25 + 0.5 * q); },
  ET: (D, q, i) => { for (let j = 0; j < 2; j++) { const a = D.t * 5 + j * 3.14 + i, p = D.at(a, D.R * 1.25, -D.R * 0.3); D.fx.one('mud', p.x, p.y, p.z, 0.6 * D.R, -Math.sin(a) * 4, 2, Math.cos(a) * 4); } },
  EV: (D, q, i) => { for (let j = 0; j < 4; j++) { const a = D.t * 7 + j * TAU / 4 + i, p = orb(D, a, D.R * 1.5, i); D.fx.one('E', p.x, p.y, p.z, 0.5 * D.R, -Math.sin(a) * 6, 1.5, Math.cos(a) * 6); } },
  EO: (D, q, i) => { D.every('eo' + i, 0.07, () => { const a = R() * TAU; D.fx.arc(orb(D, a, D.R * 1.35, i), orb(D, a + 0.9, D.R * 1.35, i), 'O', 0.022 * D.R, 0.13); }); const p = orb(D, D.t * 6 + i, D.R * 1.35, i); D.fx.one('E', p.x, p.y, p.z, 0.5 * D.R); },
  EG: (D, q, i) => { D.core.frost = Math.max(D.core.frost || 0, 0.15 + 0.35 * q); const p = D.sph(D.R * 1.15); D.fx.one('G', p.x, p.y, p.z, 0.6, 0, -0.6, 0); },
  TV: (D, q, i) => { for (let j = 0; j < 3; j++) { const a = D.t * 5 + j * TAU / 3 + R() * 0.6, p = orb(D, a, D.R * (1.5 + 0.3 * R()), i); D.fx.one('sand', p.x, p.y, p.z, 0.4 * D.R, -Math.sin(a) * 7, 0, Math.cos(a) * 7); } },
  TO: (D, q, i) => { for (let j = 0; j < 7; j++) { const p = orb(D, D.t * (3 + (j % 3)) + j * 0.9 + i, D.R * (1.4 + 0.12 * j), j); D.fx.draw('rock', p.x, p.y, p.z, D.R * 0.11, null, '#6d7078'); } D.every('to' + i, 0.12, () => D.fx.arc(D.sph(D.R * 1.1), D.sph(D.R * 1.8), 'O', 0.02 * D.R, 0.1)); },
  TG: (D, q, i) => { for (let j = 0; j < 6; j++) { const p = orb(D, D.t * 1.8 + j * TAU / 6 + i, D.R * 1.55, i); D.fx.draw('crys', p.x, p.y, p.z, [D.R * 0.09, D.R * (0.2 + 0.2 * q), D.R * 0.09], null, '#bfe9ff'); } },
  VO: (D, q, i) => { const p = D.sph(D.R * 1.3); D.fx.one('ash', p.x, p.y, p.z, 0.5 * D.R); D.every('vo' + i, 0.11, () => D.fx.arc(D.sph(D.R * 1.5), D.sph(D.R * 0.8), 'O', 0.028 * D.R, 0.14)); },
  VG: (D, q, i) => { for (let j = 0; j < 1; j++) { const a = D.t * 6 + j * TAU / 3 + i, p = orb(D, a, D.R * 1.45, i); D.fx.one('snow', p.x, p.y, p.z, 0.4 * D.R, -Math.sin(a) * 7, 0.5, Math.cos(a) * 7); } },
  OG: (D, q, i) => { for (let j = 0; j < 4; j++) { const p = orb(D, -D.t * 2.4 + j * TAU / 4 + i, D.R * 1.5, i); D.fx.draw('crys', p.x, p.y, p.z, D.R * 0.13); if (R() < 0.06) D.fx.arc(p, D.sph(D.R * 0.9), 'O', 0.022 * D.R, 0.12); } },
};
