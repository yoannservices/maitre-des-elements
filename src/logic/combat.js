/* Monstres, états et dégâts (sans Three.js). */
import { clamp } from './util.js';
// weak accepte aussi une paire ('TV') : elle compte dès que la fusion contient les deux éléments
// size : 1 petit, 2 moyen, 3 grand. weak / res : multiplicateurs par élément (heal = soigne). armor : dégâts divisés tant qu'elle tient
const M = (name, zone, model, o) => ({ name, zone, model, hp: 40, dmg: 8, speed: 5, size: 1, len: 1.6, reach: 1.9, sight: 26, cd: 1.6, weak: {}, res: {}, ...o });
export const MONSTERS = {
  gelee: M('Gelée des prés', 'val', 'slime', { hp: 26, dmg: 6, speed: 3.6, len: 1.1, hop: 1, weak: { F: 1.5, G: 1.5 }, res: { E: 0.4 }, wetGrow: 1, split: 1, tip: 'Mouillée, elle grossit.' }),
  loup: M('Loup de brume', 'val', 'wolf', { hp: 34, dmg: 8, speed: 8.5, len: 2, pack: 1, weak: { F: 1.4 }, fear: 'F', steamHide: 1, tip: 'Il disparaît dans la vapeur.' }),
  souche: M('Souche vivante', 'foret', 'souche', { hp: 90, dmg: 15, speed: 2.6, size: 2, len: 2.6, tall: 1, reach: 2.8, weak: { F: 1.7 }, res: { T: 0.6, E: 0.6 }, burnRun: 1, tip: 'En feu, elle court vers toi.' }),
  araignee: M('Araignée tisseuse', 'foret', 'spider', { hp: 60, dmg: 11, speed: 6, size: 2, len: 2.6, shoot: 'toile', range: 15, weak: { F: 1.5, V: 1.3 }, tip: 'Ses toiles conduisent la foudre.' }),
  crabe: M('Crabe-roc', 'lagunes', 'crab', { hp: 55, dmg: 11, speed: 3.6, size: 2, len: 1.9, armor: 4, weak: { FG: 2 }, res: { T: 0.7 }, tip: 'Le choc thermique ouvre sa carapace.' }),
  ondine: M('Ondine', 'lagunes', 'w_formal', { hp: 60, dmg: 9, speed: 4.4, size: 2, len: 1.8, tall: 1, person: 1, shoot: 'eau', range: 18, healer: 1, waterRegen: 1, weak: { O: 1.8 }, res: { E: 0 }, tint: 0x4aa3d8, tip: 'Elle se régénère dans l’eau.' }),
  golem: M('Golem de grès', 'canyons', 'golem', { hp: 120, dmg: 18, speed: 2.8, size: 3, len: 3.2, tall: 1, reach: 3.2, shoot: 'roche', range: 24, armor: 1.6, weak: { E: 1.6 }, res: { T: -0.4, F: 0.6, O: 0.6 }, soften: 1, tip: 'L’eau le ramollit, la terre le répare.' }),
  scorpion: M('Scorpion de fer', 'canyons', 'limule', { hp: 48, dmg: 11, speed: 5.4, size: 2, len: 2.2, burrow: 1, armor: 1.5, metal: 1, weak: { O: 1.6 }, res: { T: 0.6 }, tip: 'Le métal l’attire.' }),
  harpie: M('Harpie', 'falaises', 'eagle', { hp: 42, dmg: 10, speed: 9, size: 2, len: 2.6, fly: 7, weak: { G: 1.6, T: 1.5 }, res: { V: 0.3 }, windFast: 1, tip: 'Le vent la rend plus rapide.' }),
  follet: M('Feu follet d’orage', 'plaine', null, { hp: 32, dmg: 9, speed: 6, len: 0.8, fly: 1.4, blink: 1, shoot: 'arc', range: 14, weak: { T: 1.8 }, res: { O: -1 }, tip: 'La foudre le soigne.' }),
  ours: M('Ours de givre', 'glacier', 'yeti', { hp: 115, dmg: 18, speed: 6.4, size: 3, len: 2.9, tall: 1, reach: 2.9, charge: 1, armor: 1.8, iceArmor: 1, weak: { F: 1.7 }, res: { G: 0 }, tip: 'Le gel lui rend son armure.' }),
  spectre: M('Spectre de neige', 'glacier', 'w_witch', { hp: 50, dmg: 9, speed: 4.6, size: 2, len: 2, tall: 1, person: 1, fly: 0.5, shoot: 'glace', range: 20, weak: { F: 1.6, O: 1.4 }, res: { G: 0, T: 0.6 }, tint: 0xd6ecf5, tip: 'Il se cache dans le blizzard.' }),
  diablotin: M('Diablotin de braise', 'volcan', 'enemy', { hp: 28, dmg: 8, speed: 7.4, len: 1.3, tall: 1, boom: 1, weak: { E: 1.8, G: 1.3 }, res: { F: 0 }, tip: 'Il explose en mourant.' }),
  geant: M('Géant de lave', 'volcan', 'golem', { hp: 160, dmg: 22, speed: 2.4, size: 3, len: 3.8, tall: 1, reach: 3.6, lavaTrail: 1, armor: 1.6, hardens: 1, weak: { E: 1.5 }, res: { F: -0.5 }, lava: 1, tip: 'Figé par l’eau, il faut le briser à la terre.' }),
};
export const MANA_DROP = [0, 10, 20, 40];
export const BOSSES = {
  cerf: M('Le Grand Cerf', 'foret', 'stag', { hp: 600, dmg: 14, speed: 9, size: 3, len: 5.2, reach: 3.6, charge: 1, moves: ['charge', 'ruade', 'racines'], weak: { F: 1.5, FE: 2.2 }, res: { T: 0.4 } }),
  titan: M('Le Titan de Grès', 'canyons', 'golem', { hp: 900, dmg: 20, speed: 2.6, size: 3, len: 7, tall: 1, reach: 5.5, armor: 1.5, soften: 1, moves: ['rochers', 'secousse', 'piliers'], weak: { E: 1.6, FE: 2.2, EV: 2.5 }, res: { T: 0.2, F: 0.6 } }),
  reine: M('La Reine des Rapaces', 'falaises', 'eagle', { hp: 1100, dmg: 17, speed: 12, size: 3, len: 7, fly: 9, moves: ['pique', 'plumes', 'bourrasque'], weak: { T: 1.6, G: 1.5, FT: 3.6 }, res: { V: 0.2, E: 0.6 } }),
  murene: M('La Murène des Marées', 'lagunes', 'snake_angry', { hp: 1900, dmg: 20, speed: 8, size: 3, len: 9, tall: 1, reach: 6, waterRegen: 1, moves: ['vague', 'crachat', 'plongeon'], weak: { O: 1.6, G: 1.2, TV: 2.6 }, res: { E: 0.1, F: 0.4 } }),
  mammouth: M('Le Mammouth Fêlé', 'glacier', 'mammoth', { hp: 3000, dmg: 24, speed: 7, size: 3, len: 7.5, reach: 5, charge: 1, armor: 1.7, iceArmor: 1, moves: ['charge', 'secousse', 'stalactites'], weak: { F: 1.6, FT: 2.5 }, res: { G: 0.1, E: 0.5 } }),
  belier: M('Le Bélier-Tonnerre', 'plaine', 'bull', { hp: 2800, dmg: 24, speed: 11, size: 3, len: 6, reach: 4, charge: 1, moves: ['charge', 'foudre', 'arcs'], weak: { T: 1.6, ET: 2.5 }, res: { O: -0.3, V: 0.5 } }),
  salamandre: M('La Salamandre Mère', 'volcan', 'stegosaurus', { hp: 3400, dmg: 26, speed: 6, size: 3, len: 9, reach: 5, moves: ['souffle', 'lave', 'bombes'], weak: { E: 1.6, G: 1.3, EG: 4.5 }, res: { F: -0.3, T: 0.5 } }),
  sansforme: M('Le Sans-Forme', 'oeil', null, { hp: 3200, dmg: 20, speed: 5, size: 3, len: 8, fly: 3, reach: 5, shift: 1, moves: ['orbes', 'vague', 'foudre', 'stalactites', 'bombes', 'bourrasque'] }),
};
// élément opposé : ce qui blesse le mieux le Sans-Forme selon sa forme du moment
export const COUNTER = { F: 'E', E: 'O', T: 'V', V: 'T', O: 'T', G: 'F' };
// paire qui le blesse encore plus
export const PAIR = { F: 'EG', E: 'TV', T: 'EV', V: 'TO', O: 'ET', G: 'FT' };
/* ce qui blesse et ce qui n'atteint presque pas un monstre en ce moment : listes d'éléments ou de paires */
export function affinity(m) { const d = m.def; return d.shift ? { weak: [COUNTER[m.el], PAIR[m.el]], res: [m.el] } : { weak: Object.keys(d.weak), res: Object.keys(d.res).filter((e) => d.res[e] < 1) }; }
/* meilleur choix du moment avec les éléments connus : la paire la plus forte, sinon l'élément seul */
export function bestVs(m, known) { const d = m.def, ok = (q) => [...q].every((e) => known.has(e)); if (d.shift) return [PAIR[m.el], COUNTER[m.el]].find(ok) || ''; return Object.keys(d.weak).filter(ok).sort((a, b) => b.length - a.length || d.weak[b] - d.weak[a])[0] || ''; }

export function makeStats(def, level = 1) { return { def, hp: def.hp * (1 + 0.12 * (level - 1)), max: def.hp * (1 + 0.12 * (level - 1)), armor: def.armor || 1, st: {}, seen: {}, dead: false }; }
/* Dégâts d'un sort sur un monstre. Modifie ses états. Renvoie { dmg, react } ; react = réaction avec un état (donne du mana) */
export function hit(m, els, raw, o = {}) {
  const d = m.def, st = m.st, L = [...els]; let k = 0, react = null, heal = 0;
  for (const e of L) {
    let w = d.weak[e] ?? d.res[e] ?? 1; if (d.shift) w = m.el === e ? 0.2 : COUNTER[m.el] === e ? 2.5 : 1;
    if (w < 0) { heal += -w; w = 0; } const s = m.seen[e] || 0; k += w * (1 - 0.5 * clamp(s / 8, 0, 1));
  }
  k /= L.length; const pair = (w) => L.length > 2 ? Math.sqrt(w) : w; // une fusion à trois est déjà très forte (FOE)
  const best = (w) => { if (w > k) { k = w; heal = 0; } };
  if (d.shift) { if (L.includes(COUNTER[m.el])) best(pair(2.5)); /* un seul bon élément suffit, quoi qu'on y mêle */ if ([...PAIR[m.el]].every((e) => L.includes(e))) best(pair(3.6)); } else for (const q in d.weak) if (q.length > 1 && [...q].every((e) => L.includes(e))) best(pair(d.weak[q]));
  const aff = heal ? 0 : k; // avant les états : sert à annoncer point faible ou résistance
  for (const e of L) for (const q in m.seen) if (q !== e && !L.includes(q)) m.seen[q] = Math.max(0, m.seen[q] - 0.5);
  if (!o.tick) for (const e of L) m.seen[e] = Math.min(8, (m.seen[e] || 0) + 1);
  if (st.wet > 0 && L.includes('O')) { k *= 1.6; st.stun = Math.max(st.stun || 0, 1.2); react = 'electrocute'; }
  if (st.wet > 0 && L.includes('G') && !d.iceArmor) { st.frozen = Math.max(st.frozen || 0, 1.6); react = react || 'gele'; }
  if (st.frozen > 0 && (L.includes('T') || L.includes('F'))) { k *= 1.5; st.frozen = 0; react = react || 'brise'; }
  if (st.burn > 0 && L.includes('V')) { k *= 1.3; react = react || 'attise'; }
  if (st.burn > 0 && L.includes('E')) { st.burn = 0; react = react || 'vapeur'; }
  if (st.mud > 0 && L.includes('O')) { st.stun = Math.max(st.stun || 0, 0.8); react = react || 'paralyse'; }
  if (L.includes('E')) { st.wet = 8; if (d.soften) m.armor = 1; if (d.hardens) st.hard = 5; }
  if (L.includes('F')) { if (st.wet > 0) st.wet = Math.max(0, st.wet - 4); else if ((d.res.F ?? 1) > 0) st.burn = Math.max(st.burn || 0, 3); }
  if (L.includes('G')) { st.slow = Math.max(st.slow || 0, 3); if (d.iceArmor) m.armor = d.armor; else { st.chill = (st.chill || 0) + (o.tick ? 0.34 : 1); if (st.chill >= 3) { st.chill = 0; st.frozen = Math.max(st.frozen || 0, d.size > 2 ? 1 : 2.2); } } }
  if (st.hard > 0 && L.includes('T')) { k *= 2.4; st.hard = 0; react = react || 'brise'; }
  if (d.iceArmor && L.includes('F')) m.armor = Math.max(1, m.armor - 0.4);
  if (o.breakArmor) { m.armor = 1; st.broken = 8; }
  if (o.stun) st.stun = Math.max(st.stun || 0, o.stun * (d.size > 2 ? 0.4 : 1)); if (o.freeze && !d.iceArmor) st.frozen = Math.max(st.frozen || 0, o.freeze * (d.size > 2 ? 0.35 : 1));
  if (st.broken > 0) k *= 1.5; const small = L.length === 1 ? m.armor : Math.sqrt(m.armor);
  const dmg = (raw * k) / small; m.hp = Math.min(m.max, m.hp - dmg + (heal * raw) / L.length); if (m.hp <= 0) m.dead = true;
  return { dmg, react, heal: heal > 0, aff };
}
export function tickStates(m, dt) { let burn = 0; for (const k in m.st) if (k !== 'chill' && m.st[k] > 0) m.st[k] = Math.max(0, m.st[k] - dt); if (m.st.burn > 0) { burn = 4 * dt * (m.def.weak.F || 1); m.hp -= burn; if (m.hp <= 0) m.dead = true; } return burn; }
/* dégâts que le joueur s'inflige : part de TIER.self, plafonnée pour ne jamais tuer en un coup depuis la pleine vie */
export const selfDamage = (dmg, share) => Math.min(55, dmg * share);
