/* Plan de l'île d'Arven (sans Three.js) : relief, zones, matières, lieux. x vers l'est, z vers le sud, unités en mètres.
   Un seul niveau d'eau (y = 0) pour la mer, la rivière et les lagunes ; quelques lacs en hauteur (LAKES). */
import { clamp, lerp, sstep, fbm, ridged, noise2, rng, hash2, hypot2 } from './util.js';

export const R = 1000;             // demi-côté de l'île
export const CELL = 2;             // côté d'une case de réaction, et pas du maillage proche
export const SEA = 0;

const ang = (deg, r) => [Math.cos(deg * Math.PI / 180) * r, Math.sin(deg * Math.PI / 180) * r];
const Z = (id, name, deg, r, rad, el, col) => { const [x, z] = r ? ang(deg, r) : [0, 0]; return { id, name, x, z, rad, el, col }; };
export const ZONES = [
  Z('oeil', 'Œil du Monde', 0, 0, 150, null, '#8d86a3'),
  Z('val', 'Val des Sources', 90, 560, 260, null, '#9dbb72'),
  Z('foret', 'Forêt Ancienne', 135, 610, 270, null, '#5f8a55'),
  Z('canyons', "Canyons d'Ocre", 180, 600, 270, 'T', '#c98f5a'),
  Z('falaises', 'Falaises du Souffle', 225, 620, 270, 'V', '#a9b58e'),
  Z('glacier', 'Glacier Bleu', 270, 610, 280, 'G', '#dfeaf1'),
  Z('plaine', 'Plaine des Orages', 315, 610, 270, 'O', '#b5ab6e'),
  Z('volcan', 'Volcan Noir', 0, 620, 280, 'F', '#5b4f4c'),
  Z('lagunes', 'Lagunes', 45, 620, 280, 'E', '#a8c8b0'),
];
export const zone = Object.fromEntries(ZONES.map((z) => [z.id, z]));

// poids des zones : zone la plus proche, fondue sur les bords
const W = new Float64Array(ZONES.length);
export function weights(x, z) {
  let s = 0; const dx = 40 * noise2(x * 0.008, z * 0.008, 31), dz = 40 * noise2(x * 0.008, z * 0.008, 32);
  for (let i = 0; i < ZONES.length; i++) { const q = ZONES[i], d = hypot2(x + dx - q.x, z + dz - q.z) / q.rad; const w = Math.exp(-d * d * 4.2); W[i] = w; s += w; }
  for (let i = 0; i < ZONES.length; i++) W[i] /= s || 1;
  return W;
}
export function zoneAt(x, z) { const w = weights(x, z); let b = 0; for (let i = 1; i < w.length; i++) if (w[i] > w[b]) b = i; return ZONES[b]; }

// rivière : sort de l'Œil, traverse le Val et rejoint la mer au sud
export const riverX = (z) => 46 * Math.sin(z * 0.011 + 0.6) + 14 * Math.sin(z * 0.031);
const riverD = (x, z) => (z < 170 ? 1e3 : Math.abs(x - riverX(z)) * 0.94);

export const LAKES = [
  { id: 'glacier', x: zone.glacier.x + 40, z: zone.glacier.z + 60, r: 78, y: 46 },
  { id: 'etang', x: zone.foret.x + 60, z: zone.foret.z - 60, r: 34, y: 13 },
  { id: 'cratere', x: -40, z: 0, r: 0, y: 0 },
].filter((l) => l.r);

// zones aplanies (villages, arènes) : { x, z, r, y }
const V = zone;
export const FLATS = [
  { x: 92, z: 532, r: 62, y: 7.4, id: 'village' },          // haut du village
  { x: 42, z: 586, r: 25, y: 3.3, id: 'bas' },              // bas du village, inondé à la fin
  { x: 165, z: 440, r: 24, y: 15, id: 'hauteur' },
  { x: V.foret.x - 60, z: V.foret.z + 60, r: 30, y: 17 },   // arène du Cerf
  { x: V.canyons.x - 70, z: V.canyons.z + 10, r: 38, y: 18 },
  { x: V.canyons.x + 135, z: V.canyons.z + 40, r: 32, y: 22, id: 'carriere' },
  { x: V.falaises.x - 60, z: V.falaises.z - 70, r: 34, y: 92 },
  { x: V.falaises.x + 95, z: V.falaises.z + 95, r: 30, y: 59, id: 'hameau' },
  { x: V.glacier.x - 110, z: V.glacier.z + 125, r: 24, y: 40, id: 'refuge' },
  { x: V.plaine.x + 60, z: V.plaine.z - 70, r: 42, y: 13 },
  { x: V.plaine.x - 95, z: V.plaine.z + 80, r: 30, y: 12, id: 'ferme' },
  { x: V.volcan.x - 150, z: V.volcan.z + 90, r: 26, y: 24, id: 'odile' },
  { x: V.volcan.x + 20, z: V.volcan.z - 10, r: 40, y: 84 },
  { x: V.lagunes.x - 95, z: V.lagunes.z - 60, r: 34, y: 1.7, id: 'pilotis' },
  { x: V.lagunes.x + 60, z: V.lagunes.z + 70, r: 36, y: 0.9 },
  { x: 0, z: 0, r: 62, y: 10, id: 'oeil' },
];

export const HAM = { x: V.falaises.x + 95, z: V.falaises.z + 95 }, GORGE = 43;
const terr = (h, s, k) => { const q = h / s, f = Math.floor(q); return (f + sstep(0.5 - k, 0.5 + k, q - f)) * s; };
const HZ = {
  oeil: (x, z, d) => 10 + 34 * sstep(66, 112, d) * (1 - sstep(125, 190, d)) + 3 * fbm(x * 0.03, z * 0.03, 2, 1),
  val: (x, z) => 7 + 6 * fbm(x * 0.007, z * 0.007, 3, 2),
  foret: (x, z) => 17 + 11 * fbm(x * 0.008, z * 0.008, 3, 3),
  canyons: (x, z) => {
    const g = ridged(x * 0.0066, z * 0.0066, 2, 4), h = 12 + 40 * (1 - sstep(0.6, 0.86, g)) + 9 * fbm(x * 0.02, z * 0.02, 2, 5);
    return lerp(h, terr(h, 13, 0.16), 0.85);
  },
  falaises: (x, z, d) => {
    const n = fbm(x * 0.0085, z * 0.0085, 3, 6), h = 34 + 62 * sstep(-0.12, 0.42, n + 0.35 * (1 - d / 260));
    return lerp(h, terr(h, 30, 0.13), 0.9) + 2 * fbm(x * 0.03, z * 0.03, 2, 7);
  },
  glacier: (x, z, d) => 40 + 88 * ridged(x * 0.0058, z * 0.0058, 3, 8) * sstep(50, 210, hypot2(x - LAKES[0].x, z - LAKES[0].z)) + 4 * fbm(x * 0.02, z * 0.02, 2, 9),
  plaine: (x, z) => 13 + 5 * fbm(x * 0.006, z * 0.006, 2, 10),
  volcan: (x, z, d) => {
    const c = 22 + 118 * Math.exp(-((d / 118) ** 2)) * (1 + 0.12 * ridged(x * 0.02, z * 0.02, 2, 11));
    return d < 70 ? lerp(84, c, sstep(44, 68, d)) : c + 3 * fbm(x * 0.03, z * 0.03, 2, 12);
  },
  lagunes: (x, z) => -1.2 + 5.6 * fbm(x * 0.013, z * 0.013, 3, 13) + 1.6 * fbm(x * 0.05, z * 0.05, 2, 14),
};

export function baseHeight(x, z) {
  const w = weights(x, z); let h = 0;
  const loc = [...w];                       // copie : HZ n'appelle pas weights, mais la carte peut
  for (let i = 0; i < ZONES.length; i++) if (loc[i] > 0.004) { const q = ZONES[i]; h += loc[i] * HZ[q.id](x, z, hypot2(x - q.x, z - q.z)); }
  for (const f of FLATS) { const d = hypot2(x - f.x, z - f.z); if (d < f.r + 26) h = lerp(f.y, h, sstep(f.r, f.r + 26, d)); }
  // ravin en anneau autour du hameau des Falaises : on n'y entre que par trois ponts
  const gd = Math.abs(hypot2(x - HAM.x, z - HAM.z) - GORGE); if (gd < 9) h = lerp(h - 24, h, sstep(4.5, 9, gd));
  // lacs : cuvette sous le niveau de l'eau, berge douce
  for (const l of LAKES) { const d = hypot2(x - l.x, z - l.z); if (d < l.r + 30) h = d < l.r ? lerp(l.y - 5, l.y - 0.4, sstep(l.r * 0.55, l.r, d)) : lerp(l.y + 0.5, h, sstep(l.r, l.r + 30, d)); }
  // rivière
  const rd = riverD(x, z); if (rd < 34) h = lerp(-2.4, Math.max(h, 1.1), sstep(6.5, 15, rd)) * (1 - sstep(15, 34, rd)) + h * sstep(15, 34, rd);
  // lave du volcan : deux ravines qui descendent vers l'ouest et le sud
  const lv = lavaD(x, z); if (lv < 9) h -= 1.6 * (1 - sstep(3.5, 9, lv));
  // mer autour de l'île
  const e = hypot2(x, z) + 46 * fbm(x * 0.006, z * 0.006, 3, 20); h = lerp(h, -14, sstep(870, 985, e));
  return h;
}

// distance au lit de lave le plus proche
const LV = V.volcan;
export function lavaD(x, z) {
  const dx = x - LV.x, dz = z - LV.z, d = hypot2(dx, dz); if (d < 60 || d > 215) return 1e3;
  const a = Math.atan2(dz, dx), w = 0.16 * Math.sin(d * 0.045); let b = 9;
  for (const a0 of [Math.PI * 0.86, Math.PI * 0.4, -Math.PI * 0.55]) { let q = Math.abs(a - a0 - w); if (q > Math.PI) q = 2 * Math.PI - q; b = Math.min(b, q); }
  return b * d;
}
export const frozen = (x, z) => hypot2(x - LAKES[0].x, z - LAKES[0].z) < LAKES[0].r + 4;   // le lac du Glacier est gelé d'origine
export const lakeAt = (x, z) => { for (const l of LAKES) if (hypot2(x - l.x, z - l.z) < l.r + 4) return l; return null; };
export const flood = { on: false, x: 30, z: 596, r: 150, y: 4.7 };   // fin de l'histoire : bas du village inondé
export function waterLevel(x, z) {
  const l = lakeAt(x, z); if (l) return l.y;
  if (flood.on) { const d = hypot2(x - flood.x, z - flood.z) / flood.r; if (d < 1) return flood.y * (1 - sstep(0.62, 1, d)); }
  return SEA;
}

export function slopeAt(x, z, e = 1.5) { return hypot2(baseHeight(x + e, z) - baseHeight(x - e, z), baseHeight(x, z + e) - baseHeight(x, z - e)) / (2 * e); }

// matière d'origine d'une case
export function matter(x, z, h = baseHeight(x, z)) {
  if (lavaD(x, z) < 4) return 'lave';
  if (h < waterLevel(x, z) - 0.15) return frozen(x, z) ? 'glace' : 'eau';
  for (const p of PYLONS) if (Math.abs(p[0] - x) < 2.1 && Math.abs(p[1] - z) < 2.1) return 'metal';
  const id = zoneAt(x, z).id, s = slopeAt(x, z);
  if (id === 'glacier') return s > 1.1 ? 'roche' : 'neige';
  if (h < 1.0) return 'sable';
  if (s > 0.95) return 'roche';
  if (id === 'canyons') return noise2(x * 0.03, z * 0.03, 40) > 0.35 ? 'herbe' : 'sable';
  if (id === 'volcan' || id === 'oeil') return 'roche';
  return 'herbe';
}

// pylônes de métal de la plaine
export const PYLONS = (() => { const r = rng(77), o = []; for (let i = 0; i < 16; i++) { const a = r() * 6.283, d = 50 + r() * 150; o.push([Math.round((V.plaine.x + Math.cos(a) * d) / 2) * 2, Math.round((V.plaine.z + Math.sin(a) * d) / 2) * 2]); } return o; })();

const P = (z, dx, dz) => [V[z].x + dx, V[z].z + dz];
// lieux nommés de l'histoire
export const PLACES = {
  village: [92, 532], place: [88, 540], moulin: [riverX(600) + 22, 600], bergerie: [150, 520], stele: [riverX(520) + 17, 520], hauteur: [165, 440],
  cerf: P('foret', -60, 60), lisiere: P('foret', 130, 20), etang: P('foret', 60, -14),
  carriere: P('canyons', 135, 40), galerie1: P('canyons', 90, 75), galerie2: P('canyons', 60, -40), titan: P('canyons', -70, 10),
  hameau: P('falaises', 95, 95), pont1: P('falaises', 60, 40), pont2: P('falaises', 10, 20), pont3: P('falaises', -30, -20), reine: P('falaises', -60, -70),
  pilotis: P('lagunes', -95, -60), registres: P('lagunes', -40, -85), murene: P('lagunes', 60, 70),
  refuge: P('glacier', -110, 125), balise1: P('glacier', -90, 60), balise2: P('glacier', -60, 0), grotte: P('glacier', 60, -60), mammouth: P('glacier', 40, 60),
  ferme: P('plaine', -95, 80), belier: P('plaine', 60, -70), pyl1: P('plaine', -40, 40), pyl2: P('plaine', 0, 90), pyl3: P('plaine', 20, 0),
  odile: P('volcan', -150, 90), salamandre: P('volcan', 20, -10), coulee: P('volcan', -100, 60),
  oeil: [0, 0], vanne: [0, 0], vpont: [riverX(490), 490],
};
// trois ponts du hameau : angles où le bord extérieur est le plus proche de la hauteur du plateau
export const BRIDGES = (() => {
  const c = []; for (let k = 0; k < 72; k++) { const a = k * Math.PI / 36, x = HAM.x + Math.cos(a) * 55, z = HAM.z + Math.sin(a) * 55; c.push([Math.abs(baseHeight(x, z) - 59) + slopeAt(x, z) * 3, a]); }
  c.sort((p, q) => p[0] - q[0]); const o = []; for (const [, a] of c) if (o.length < 3 && o.every((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) > 0.7)) o.push(a);
  return o.map((a, i) => { const e = (r) => { const x = HAM.x + Math.cos(a) * r, z = HAM.z + Math.sin(a) * r; return [x, baseHeight(x, z), z]; }; const A = e(33), B = e(54); PLACES['pont' + (i + 1)] = [B[0], B[2]]; return { a: A, b: B, yaw: a }; });
})();
// sources et arènes de boss
export const SOURCES = [
  { id: 'canyons', el: 'T', at: PLACES.titan, boss: 'titan' }, { id: 'falaises', el: 'V', at: PLACES.reine, boss: 'reine' },
  { id: 'lagunes', el: 'E', at: PLACES.murene, boss: 'murene' }, { id: 'glacier', el: 'G', at: PLACES.mammouth, boss: 'mammouth' },
  { id: 'plaine', el: 'O', at: PLACES.belier, boss: 'belier' }, { id: 'volcan', el: 'F', at: PLACES.salamandre, boss: 'salamandre' },
];

// endroit sec et praticable le plus proche (recherche en spirale)
export function dry(x, z, maxS = 0.55, minH = 0.6) {
  if (frozen(x, z)) return [x, z];
  for (let k = 0; k < 900; k++) {
    const a = k * 2.399, r = 1.6 * Math.sqrt(k), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, h = baseHeight(px, pz);
    if (h > waterLevel(px, pz) + minH && slopeAt(px, pz) < maxS && lavaD(px, pz) > 7) return [px, pz];
  }
  return [x, z];
}
const snap = (p) => dry(p[0], p[1]);

export const SHRINES = [
  ['val', 'Sanctuaire du Val', [105, 531]], ['foret', 'Sanctuaire des Racines', P('foret', 90, 50)], ['canyons', "Sanctuaire d'Ocre", P('canyons', 150, 10)], ['falaises', 'Sanctuaire du Vent', P('falaises', 112, 74)],
  ['glacier', 'Sanctuaire des Neiges', P('glacier', -92, 135)], ['plaine', 'Sanctuaire des Orages', P('plaine', -72, 92)], ['volcan', 'Sanctuaire de Cendre', P('volcan', -132, 108)], ['lagunes', 'Sanctuaire des Marées', P('lagunes', -118, -48)],
  ['oeil', "Sanctuaire de l'Œil", [118, 88]],
].map(([id, name, p]) => { const [x, z] = snap(p); return { id, name, x, z }; });

// 18 énigmes : trois par type, réparties sur l'île
const PZ = ['brasero', 'conduit', 'moulin', 'glacon', 'bassin', 'dalle'];
const level = (x, z) => { let a = 1e9, b = -1e9; for (let i = 0; i < 8; i++) { const y = baseHeight(x + Math.cos(i * 0.785) * 9, z + Math.sin(i * 0.785) * 9); a = Math.min(a, y); b = Math.max(b, y); } return b - a; };   // dénivelé dans un rayon de 9 m
export const PUZZLES = (() => {
  const r = rng(2026), o = []; const zs = ['val', 'foret', 'canyons', 'falaises', 'glacier', 'plaine', 'volcan', 'lagunes'];
  for (let i = 0; i < 18; i++) {
    const t = PZ[i % 6], q = V[zs[(i * 3 + (i / 6 | 0)) % 8]]; let p = [q.x, q.z];
    for (let k = 0; k < 400; k++) { const a = r() * 6.283, d = 60 + r() * 150; p = [q.x + Math.cos(a) * d, q.z + Math.sin(a) * d]; const h = baseHeight(...p); if (h > waterLevel(...p) + 1.4 && level(p[0], p[1]) < 2.6 && lavaD(...p) > 20 && FLATS.every((f) => hypot2(f.x - p[0], f.z - p[1]) > f.r + 14) && o.every((e) => hypot2(e.x - p[0], e.z - p[1]) > 60)) break; }
    o.push({ id: 'e' + i, type: t, zone: q.id, x: Math.round(p[0] / 2) * 2, z: Math.round(p[1] / 2) * 2 });
  }
  return o;
})();

// camps de monstres : [zone, types]
const CT = { val: ['gelee', 'gelee', 'loup'], foret: ['loup', 'souche', 'araignee'], canyons: ['golem', 'scorpion', 'scorpion'], falaises: ['harpie', 'harpie', 'loup'], glacier: ['ours', 'spectre', 'spectre'], plaine: ['follet', 'follet', 'scorpion'], volcan: ['diablotin', 'diablotin', 'geant'], lagunes: ['crabe', 'crabe', 'ondine'] };
export const CAMPS = (() => {
  const r = rng(91), o = [];
  for (const id in CT) for (let n = 0; n < 7; n++) {
    const q = V[id]; let p = [q.x, q.z];
    for (let k = 0; k < 400; k++) { const a = r() * 6.283, d = 40 + r() * 190; p = [q.x + Math.cos(a) * d, q.z + Math.sin(a) * d]; if (hypot2(...p) > 200 && hypot2(...p) < 850 && baseHeight(...p) > waterLevel(...p) + 0.5 && slopeAt(p[0], p[1], 4) < 0.45 && lavaD(...p) > 14 && FLATS.every((f) => hypot2(f.x - p[0], f.z - p[1]) > f.r + 34) && o.every((e) => hypot2(e.x - p[0], e.z - p[1]) > 48) && PUZZLES.every((e) => hypot2(e.x - p[0], e.z - p[1]) > 36)) break; }
    const T = CT[id], small = { gelee: 4, loup: 4, diablotin: 5, scorpion: 3, crabe: 3, harpie: 3, follet: 3 };
    const main = T[n % T.length], list = Array(small[main] || 1).fill(main); if (n > 3) list.push(T[(n + 1) % T.length]);
    o.push({ id: id + n, zone: id, x: p[0], z: p[1], list });
  }
  return o;
})();
export const CHESTS = (() => { const r = rng(404), o = []; for (let i = 0; i < 24; i++) { const q = ZONES[1 + i % 8]; let p; for (let k = 0; k < 300; k++) { const a = r() * 6.283, d = 40 + r() * 200; p = [q.x + Math.cos(a) * d, q.z + Math.sin(a) * d]; if (hypot2(...p) < 850 && baseHeight(...p) > waterLevel(...p) + 0.5 && slopeAt(...p) < 0.4 && lavaD(...p) > 12) break; } o.push({ id: 'c' + i, x: p[0], z: p[1] }); } return o; })();

// arbres d'une tuile de 32 m : liste stable [x, z, espèce, taille, angle]
export const TREE_TILE = 32;
const near = (x, z, L, r) => L.some((p) => Math.abs(p[0] - x) < r && Math.abs(p[1] - z) < r);
const clear = [...Object.values(PLACES), ...SHRINES.map((s) => [s.x, s.z]), ...PUZZLES.map((s) => [s.x, s.z])];
export function treesOf(ti, tj) {
  const o = [], x0 = ti * TREE_TILE, z0 = tj * TREE_TILE, n = 5, st = TREE_TILE / n;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = hash2(ti * n + i, tj * n + j, 7), x = x0 + (i + 0.15 + 0.7 * hash2(ti * n + i, tj * n + j, 8)) * st, z = z0 + (j + 0.15 + 0.7 * hash2(ti * n + i, tj * n + j, 9)) * st;
    const id = zoneAt(x, z).id, dens = DENS[id] * (0.6 + 0.8 * (0.5 + 0.5 * fbm(x * 0.012, z * 0.012, 2, 50))); if (k > dens) continue;
    const h = baseHeight(x, z); if (h < waterLevel(x, z) + 0.9 || slopeAt(x, z) > 0.75 || lavaD(x, z) < 12) continue;
    if (FLATS.some((f) => hypot2(f.x - x, f.z - z) < f.r + 3) || near(x, z, clear, 13) || riverD(x, z) < 11) continue;
    const sp = SPEC[id], s = sp[(hash2(ti * n + i, tj * n + j, 10) * sp.length) | 0];
    o.push([x, z, s, 0.8 + 0.6 * hash2(ti * n + i, tj * n + j, 11), 6.283 * hash2(ti * n + i, tj * n + j, 12)]);
  }
  return o;
}
const DENS = { oeil: 0.05, val: 0.14, foret: 0.62, canyons: 0.13, falaises: 0.16, glacier: 0.2, plaine: 0.05, volcan: 0.12, lagunes: 0.24 };
const SPEC = { oeil: ['mort'], val: ['feuillu', 'feuillu', 'bouleau', 'buisson'], foret: ['pin', 'feuillu', 'pin', 'bouleau', 'buisson'], canyons: ['cactus', 'buisson', 'rocher'], falaises: ['pin', 'bouleau', 'rocher'], glacier: ['sapin', 'sapin', 'rocher'], plaine: ['feuillu', 'buisson', 'rocher'], volcan: ['mort', 'rocher'], lagunes: ['palmier', 'palmier', 'buisson'] };
export { clamp };
