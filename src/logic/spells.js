/* Sorts, fusions, sélection et mana (sans Three.js).
   Un sort = une forme (codée dans fx/cast.js) + des éléments + des réglages. */
export const ELS = ['F', 'E', 'T', 'V', 'O', 'G'];
export const EL = {
  F: { name: 'Feu', key: '1', code: 'Digit1', col: '#e2572b', rgb: [1, 0.42, 0.14], sign: 'triangle' },
  E: { name: 'Eau', key: '2', code: 'Digit2', col: '#2f7fb8', rgb: [0.25, 0.58, 0.88], sign: 'goutte' },
  T: { name: 'Terre', key: '3', code: 'Digit3', col: '#8a6238', rgb: [0.56, 0.4, 0.24], sign: 'carre' },
  V: { name: 'Vent', key: '4', code: 'Digit4', col: '#6f9f8c', rgb: [0.78, 0.92, 0.85], sign: 'spirale' },
  O: { name: 'Foudre', key: '5', code: 'Digit5', col: '#8b5fc7', rgb: [0.74, 0.58, 1], sign: 'eclair' },
  G: { name: 'Glace', key: '6', code: 'Digit6', col: '#5fb3cf', rgb: [0.68, 0.92, 1], sign: 'flocon' },
};
export const HOLD_AFTER = 0.45;   // s de clic gardé avant le sort continu
export const CHARGE_MAX = 1.5;    // s de clic gardé pour doubler une fusion
// par nombre d'éléments : mana, recharge, puissance, part des dégâts subie par le lanceur
export const TIER = [null,
  { mana: 0, cd: 0.4, pow: 1, self: 0.2 }, { mana: 20, cd: 1.5, pow: 2.5, self: 0.3 }, { mana: 70, cd: 4, pow: 5, self: 0.4 },
  { mana: 80, cd: 12, pow: 9, self: 0.5 }, { mana: 80, cd: 12, pow: 9, self: 0.5 }, { mana: 150, cd: 180, pow: 20, self: 0.6 }];
export const BASE_DMG = 12;
// dégâts multipliés sur les monstres seulement, par nombre d'éléments : le lanceur, les énigmes et le décor gardent la puissance de TIER
export const FOE = [1, 1.7, 1.8, 5, 4.5, 4.5, 5];

const S = (id, els, name, form, p, combat, decor) => ({ id, els, name, form, combat, decor, r: 2, range: 30, dur: 0, k: 1, ...p });
// ---------- 18 sorts à un élément : bref (tap), maintenu (hold), défense (def) ----------
export const SOLO = {
  F: { tap: S('F1', 'F', 'Boule de feu', 'proj', { r: 2.6, speed: 34, range: 55, ball: 1 }, 'Explose, puis le sol brûle trois secondes.', 'Met le feu aux alentours : herbe, arbres, bois.'),
    hold: S('F2', 'F', 'Lance-flammes', 'cone', { range: 9, r: 1.6, k: 0.32 }, 'Brûle en continu tout ce qui est devant.', 'Enflamme, sèche et fait fondre.'),
    def: S('F3', 'F', 'Cercle de flammes', 'ring', { r: 4, dur: 4, k: 0.35 }, 'Un anneau de feu te protège.', 'Laisse l’herbe brûlée autour de toi.') },
  E: { tap: S('E1', 'E', 'Boule d’eau', 'proj', { r: 2.2, speed: 38, range: 50, k: 0.8, push: 7, ball: 1 }, 'Éclate en vague : mouille et repousse.', 'Inonde le sol, éteint les feux.'),
    hold: S('E2', 'E', 'Vague', 'cone', { range: 11, r: 2.4, k: 0.22, push: 12 }, 'Un flot continu qui repousse.', 'Noie les flammes, remplit les creux.'),
    def: S('E3', 'E', 'Bulle', 'shield', { r: 2, dur: 5, absorb: 45, heal: 14 }, 'Absorbe les coups et soigne un peu.', 'Mouille le sol en éclatant.') },
  T: { tap: S('T1', 'T', 'Boule de terre', 'proj', { r: 2.2, speed: 30, range: 45, k: 1.25, grav: 9, stun: 0.6, ball: 1 }, 'Des piliers sortent du sol et soulèvent la cible.', 'Les piliers bloquent, on peut grimper dessus.'),
    hold: S('T2', 'T', 'Secousse', 'pulse', { r: 7, k: 0.45, stun: 0.9 }, 'Le sol tremble autour de toi.', 'Brise la glace, soulève la terre.'),
    def: S('T3', 'T', 'Mur de pierre', 'wall', { r: 5, dur: 14 }, 'Arrête les coups et les tirs.', 'Un mur reste debout un moment.') },
  V: { tap: S('V1', 'V', 'Boule de vent', 'proj', { r: 2.2, speed: 48, range: 45, k: 0.85, push: 5, ball: 1 }, 'Ouvre un tourbillon qui aspire et soulève.', 'Pousse le feu et la fumée.'),
    hold: S('V2', 'V', 'Souffle', 'cone', { range: 13, r: 3, k: 0.16, push: 20 }, 'Repousse tout ce qui est devant.', 'Attise les feux dans le sens du vent.'),
    def: S('V3', 'V', 'Tourbillon', 'shield', { r: 2.6, dur: 4, deflect: 1, absorb: 25 }, 'Dévie les tirs et écarte les monstres.', 'Disperse la fumée et les cendres.') },
  O: { tap: S('O1', 'O', 'Boule de foudre', 'proj', { r: 1.8, speed: 62, range: 50, k: 1.1, ball: 1 }, 'Éclate en arcs sur quatre cibles proches.', 'Court dans l’eau et le métal.'),
    hold: S('O2', 'O', 'Arc', 'arc', { range: 20, r: 1.4, k: 0.34, jumps: 3 }, 'Saute sur trois cibles.', 'Électrifie les flaques.'),
    def: S('O3', 'O', 'Décharge', 'pulse', { r: 5.5, k: 0.9, stun: 1, once: 1 }, 'Repousse et paralyse autour de toi.', 'Électrifie le sol mouillé.') },
  G: { tap: S('G1', 'G', 'Boule de glace', 'proj', { r: 2.2, speed: 42, range: 50, k: 0.9, ball: 1 }, 'Éclate en pics : ralentit puis gèle.', 'Gèle l’eau et le sol mouillé.'),
    hold: S('G2', 'G', 'Rayon gelant', 'cone', { range: 14, r: 1.3, k: 0.24 }, 'Gèle en continu.', 'Trace un chemin de glace sur l’eau.'),
    def: S('G3', 'G', 'Bouclier de glace', 'shield', { r: 2, dur: 5, absorb: 40, reflect: 1 }, 'Renvoie les tirs.', 'Givre le sol en se brisant.') },
};
// ---------- 6 dragons : Maj + élément ----------
/* dur : s de vol ; cd : recharge commune aux six, comptée au retour ; v : m/s ; haut : plafond au-dessus du sol ; touch : part d'un tir normal infligée en traversant, au plus toutes les 0,7 s par cible */
export const DRAGON = { dur: 6, cd: 9, v: 25, haut: 45, touch: 1.2 };
export const MOVES = {
  F: { name: 'Dragon de feu', desc: 'Crache des flammes.' }, E: { name: 'Dragon des eaux', desc: 'Crache un torrent qui repousse.' },
  T: { name: 'Dragon de pierre', desc: 'Crache un éboulis.' }, V: { name: 'Dragon du vent', desc: 'Le plus rapide. Crache une rafale qui repousse.' },
  O: { name: 'Dragon de foudre', desc: 'Crache des éclairs qui paralysent.' }, G: { name: 'Dragon de glace', desc: 'Crache un souffle qui gèle.' },
};
/* souffle du dragon : même forme que les sorts maintenus */
export const BREATH = Object.fromEntries(ELS.map((e) => [e, S(e + '4', e, 'Souffle', 'cone', { n: 1, range: 17, r: 2.8, k: 0.42, push: e === 'E' || e === 'V' ? 10 : 0, stun: e === 'O' ? 0.3 : 0, freeze: e === 'G' ? 0.4 : 0 })]));
// ---------- 15 fusions de 2 ----------
export const DUO = [
  S('FE', 'FE', 'Geyser de vapeur', 'geyser', { r: 4, dur: 2.5, lift: 13 }, 'Projette en l’air et brûle.', 'Nuage de vapeur, sol mouillé.'),
  S('FT', 'FT', 'Coulée de lave', 'flow', { r: 2.6, dur: 9, speed: 3.2, leave: 'lave' }, 'Zone de gros dégâts durables.', 'La lave descend la pente, brûle, puis devient roche.'),
  S('FV', 'FV', 'Tornade de feu', 'tornado', { r: 4.5, dur: 7, speed: 5, pull: 9 }, 'Aspire et brûle.', 'Enflamme l’herbe sur son passage.'),
  S('FO', 'FO', 'Lance de plasma', 'beam', { r: 1.3, range: 60, dur: 0.6, pierce: 99, wall: 1 }, 'Perce toutes les cibles en ligne.', 'Traverse les murs, vitrifie le sol.'),
  S('FG', 'FG', 'Choc thermique', 'burst', { r: 5, breakArmor: 1 }, 'Brise l’armure : dégâts reçus x1,5.', 'Fait éclater les rochers et la glace.'),
  S('ET', 'ET', 'Sables mouvants', 'zone', { r: 5.5, dur: 9, root: 1, leave: 'boue', k: 0.8 }, 'Enlise et immobilise.', 'Le sol devient de la boue.'),
  S('EV', 'EV', 'Trombe d’eau', 'tornado', { r: 4.2, dur: 6, speed: 6, pull: 10, lift: 9 }, 'Soulève et noie.', 'Aspire l’eau, éteint tout sur son passage.'),
  S('EO', 'EO', 'Marée électrique', 'wave', { r: 5, range: 22, speed: 15, stun: 1.6 }, 'Paralyse tout ce qui est mouillé.', 'Électrifie toute l’étendue d’eau touchée.'),
  S('EG', 'EG', 'Banquise', 'icepath', { r: 3.4, range: 34, speed: 30, freeze: 2.2, k: 0.7 }, 'Gèle les pieds et fait glisser.', 'Pont de glace praticable sur l’eau.'),
  S('TV', 'TV', 'Tempête de sable', 'zone', { r: 8, dur: 7, blind: 1, speed: 2.5, air: 1 }, 'Aveugle, dégâts continus.', 'Éteint les petits feux, use les murs.'),
  S('TO', 'TO', 'Aimant', 'magnet', { r: 11, dur: 4, pull: 22 }, 'Rassemble les monstres, surtout en armure.', 'Arrache et lance les objets en métal.'),
  S('TG', 'TG', 'Pics de permafrost', 'spikes', { r: 2, range: 20, cnt: 9, freeze: 1 }, 'Rangée de pics qui embroche.', 'Sol gelé et pics sur lesquels grimper.'),
  S('VO', 'VO', 'Orage', 'storm', { r: 10, dur: 7, cnt: 12 }, 'Éclairs au hasard dans la zone.', 'Pluie, sol mouillé, arbres foudroyés.'),
  S('VG', 'VG', 'Blizzard', 'zone', { r: 9, dur: 7, freeze: 1.5, slow: 1, air: 1, speed: 1.5 }, 'Ralentit puis gèle.', 'Neige au sol, eau gelée, feux éteints.'),
  S('OG', 'OG', 'Givre conducteur', 'chain', { range: 34, r: 9, jumps: 7, freeze: 1 }, 'La foudre rebondit entre cibles gelées.', 'Pose des cristaux qui relaient les éclairs.'),
];
// ---------- 20 fusions de 3 ----------
export const TRIO = [
  S('FET', 'FET', 'Éclats d’obsidienne', 'rain', { r: 7, dur: 2.6, cnt: 26, shard: 'obsidienne', leaveWall: 1 }, 'Pluie de lames noires.', 'La lave figée laisse un mur d’obsidienne.'),
  S('FEV', 'FEV', 'Ouragan brûlant', 'tornado', { r: 9, dur: 8, speed: 3.5, pull: 8, steam: 1 }, 'Vent de vapeur qui brûle sans feu.', 'Cache toute la zone, fait fondre neige et glace.'),
  S('FEO', 'FEO', 'Orage de vapeur', 'storm', { r: 9, dur: 9, cnt: 18, speed: 3, steam: 1 }, 'Nuage chargé qui foudroie ce qu’il touche.', 'Le nuage dérive avec le vent.'),
  S('FEG', 'FEG', 'Explosion de phase', 'burst', { r: 9, crater: 2.4, drain: 1 }, 'Détonation énorme et immédiate.', 'Vide un petit lac, laisse un cratère.'),
  S('FTV', 'FTV', 'Éruption', 'volcano', { r: 9, dur: 7, cnt: 24, cone: 4 }, 'Crache des bombes de lave.', 'Un petit cône pousse et reste 2 minutes.'),
  S('FTO', 'FTO', 'Canon à métal', 'beam', { r: 1.8, range: 95, dur: 0.35, pierce: 99, wall: 1, slug: 1, push: 16 }, 'Tir perforant à longue portée.', 'Traverse arbres et murs.'),
  S('FTG', 'FTG', 'Fracture', 'fracture', { r: 3, range: 26, crater: 2.6, stun: 1.2 }, 'Le sol se fend, les cibles tombent.', 'Crevasse, moitié lave, moitié glace.'),
  S('FVO', 'FVO', 'Tornade de plasma', 'tornado', { r: 6, dur: 8, speed: 6, pull: 13, bolts: 1, fell: 1 }, 'Aspire, brûle et foudroie.', 'Arrache les arbres, vitrifie son chemin.'),
  S('FVG', 'FVG', 'Front de tempête', 'front', { r: 11, dur: 5 }, 'Deux vents opposés écrasent au milieu.', 'Moitié brûlée, moitié gelée, brume au centre.'),
  S('FOG', 'FOG', 'Implosion', 'burst', { r: 9, suck: 1.6, pull: 22, crater: 2 }, 'Aspire tout, puis explose.', 'Creuse un cratère, avale les objets.'),
  S('ETV', 'ETV', 'Coulée de boue', 'flow', { r: 5, dur: 9, speed: 6, leave: 'boue', push: 9, root: 1 }, 'Emporte tout vers le bas.', 'Suit la pente et remplit les creux.'),
  S('ETO', 'ETO', 'Marécage électrique', 'zone', { r: 8, dur: 9, root: 1, stun: 0.7, leave: 'boue', bolts: 1 }, 'Enlise et paralyse.', 'Boue conductrice, dangereuse aussi pour toi.'),
  S('ETG', 'ETG', 'Glacier en marche', 'wave', { r: 7, range: 34, speed: 6, ice: 1, push: 14, freeze: 1.5, trench: 1.2 }, 'Mur de glace qui avance et écrase.', 'Creuse une vallée, laisse des blocs.'),
  S('EVO', 'EVO', 'Supercellule', 'storm', { r: 12, dur: 10, cnt: 26, follow: 1, speed: 5 }, 'Orage géant qui suit la cible.', 'Inonde les creux puis les électrifie.'),
  S('EVG', 'EVG', 'Grêle', 'rain', { r: 10, dur: 5, cnt: 60, shard: 'grele', freeze: 0.8 }, 'Bombardement de grêlons.', 'Casse les branches et la glace fine.'),
  S('EOG', 'EOG', 'Prison de cristal', 'cage', { r: 3.2, dur: 6, range: 40 }, 'Enferme une grande cible 6 s.', 'Le cristal conduit : le frapper électrocute autour.'),
  S('TVO', 'TVO', 'Orage magnétique', 'zone', { r: 9, dur: 8, air: 1, bolts: 1, pull: 9, deflect: 1, blind: 1 }, 'Sable de fer tranchant et éclairs.', 'Dévie les tirs, attire le métal.'),
  S('TVG', 'TVG', 'Avalanche', 'wave', { r: 9, range: 40, speed: 13, snow: 1, push: 15, freeze: 1.2, slope: 1 }, 'Ensevelit.', 'Plus forte sur une pente, laisse de la neige.'),
  S('TOG', 'TOG', 'Cristaux Tesla', 'crystals', { r: 13, dur: 14, cnt: 3 }, 'Des cristaux qui tirent entre eux.', 'Chaque cristal posé agrandit le réseau.'),
  S('VOG', 'VOG', 'Aurore', 'aurora', { r: 13, dur: 8, freeze: 1 }, 'Rideau de lumière qui gèle et foudroie.', 'Éclaire la nuit, révèle les secrets cachés.'),
];
export const ORIGIN = S('ALL', 'FETVOG', 'Tornade originelle', 'origin', { r: 16, dur: 25, speed: 5, pull: 26 }, 'Une tornade des six éléments pendant 25 secondes.', 'Arrache arbres, rochers et monstres. Reste loin.');
const MODS = { F: 'laisse des flammes', E: 'mouille et repousse', T: 'fait trembler le sol', V: 'se déplace et aspire', O: 'fait tomber des éclairs', G: 'gèle ce qui survit' };

/* noms des 21 grandes fusions : le nom dépend des éléments, l'effet de départ de leur ordre */
export const GRAND = {
  FETV: 'Genèse', FETO: 'Enclume du Titan', FETG: 'Cœur du monde', FEVO: 'Colère du ciel', FEVG: 'Valse des saisons', FEOG: 'Nova blanche', FTVO: 'Forge des tempêtes', FTVG: 'Crépuscule des géants', FTOG: 'Pluie d’astres', FVOG: 'Phénix boréal',
  ETVO: 'Fureur des abysses', ETVG: 'Ère glaciaire', ETOG: 'Couronne de quartz', EVOG: 'Léviathan céleste', TVOG: 'Monolithe d’orage',
  FETVO: 'Fin des temps', FETVG: 'Berceau du monde', FETOG: 'Astre captif', FEVOG: 'Ciel effondré', FTVOG: 'Ragnarök', ETVOG: 'Hiver éternel',
};
export const canon = (els) => ELS.filter((e) => els.includes(e)).join('');
const TABLE = new Map([...DUO, ...TRIO].map((s) => [canon(s.els), s]));
/* sort obtenu avec les éléments appuyés dans l'ordre (sans doublon) */
export function resolve(order, mode = 'tap') {
  const els = [...new Set(order)].filter((e) => ELS.includes(e)); if (!els.length) return null;
  const n = els.length; if (n === 1) return { ...SOLO[els[0]][mode], n: 1, mode };
  if (n === 6) return { ...ORIGIN, n };
  if (n < 4) return { ...TABLE.get(canon(els)), n };
  const base = TABLE.get(canon(els.slice(0, 3))), extra = els.slice(3), g = 1.4 ** extra.length;
  return { ...base, id: 'C' + els.join(''), base: base.id, els: els.join(''), n, r: base.r * g, extra,
    name: GRAND[canon(els)], sub: base.name + ' + ' + extra.map((e) => EL[e].name).join(' + '), decor: extra.map((e) => EL[e].name + ' : ' + MODS[e]).join(' ; ') };
}
export const ALL_SPELLS = [...ELS.flatMap((e) => Object.values(SOLO[e])), ...DUO, ...TRIO, ORIGIN];
export const spellDamage = (sp, charge = 0, mastery = 1) => BASE_DMG * TIER[sp.n].pow * (sp.k || 1) * (1 + charge) * (1 + 0.06 * (mastery - 1));

/* Lanceur : press() allume ou éteint un élément, la sélection reste jusqu'à la prochaine touche.
   trigger() = clic gauche. Un élément : la boule part aussitôt, clic gardé = sort continu.
   Fusion : part au relâchement, clic gardé = charge. defense() = clic droit, dernier élément choisi.
   on.cast(spell, {charge}) ; on.hold(spell, dt) à chaque image d'un sort continu ; on.fail(raison) : mana, cd, vide, max */
export class Caster {
  constructor(on = {}) { this.on = on; this.els = []; this.t = 0; this.armed = false; this.mana = 100; this.max = 100; this.cd = this.cdDef = 0; this.cdN = [0, 0, 0, 0, 0, 0, 0]; this.fly = null; this.flyCd = 0; this.charge = 0; this.holding = null; this.known = new Set(['F']); this.maxFuse = 6; }
  gain(v) { this.mana = Math.min(this.max, this.mana + v); }
  release() { this.armed = false; this.charge = 0; if (this.holding) { this.holding = null; this.on.holdEnd && this.on.holdEnd(); } }
  press(el) {
    if (!this.known.has(el)) return false;
    const i = this.els.indexOf(el); if (i < 0 && this.els.length >= this.maxFuse) { this.on.fail && this.on.fail('max'); return false; }
    this.release(); if (i < 0) this.els.push(el); else this.els.splice(i, 1); return true;
  }
  /* choix fait à la roue : remplace la sélection */
  choose(els) { this.release(); this.els = els.filter((e) => this.known.has(e)).slice(0, this.maxFuse); }
  preview() { return this.els.length ? resolve(this.els) : null; }
  trigger() { if (this.fly) return; if (!this.els.length) { this.on.fail && this.on.fail('vide'); return; } this.armed = true; this.t = 0; this.charge = 0; if (this.els.length === 1) this.fire(); }
  /* held : le clic gauche est-il encore enfoncé ? */
  update(dt, held = false) {
    this.cd = Math.max(0, this.cd - dt); this.cdDef = Math.max(0, this.cdDef - dt); for (let i = 1; i < 7; i++) this.cdN[i] = Math.max(0, this.cdN[i] - dt);
    this.flyCd = Math.max(0, this.flyCd - dt); if (this.fly) { if ((this.fly.t -= dt) <= 0) this.land(); return; }
    if (this.holding) { if (held) this.on.hold && this.on.hold(resolve([this.holding], 'hold'), dt); else this.release(); return; }
    if (!this.armed) return;
    if (this.els.length === 1) { this.t += dt; if (!held) this.armed = false; else if (this.t > HOLD_AFTER) { this.holding = this.els[0]; this.on.holdStart && this.on.holdStart(resolve([this.holding], 'hold')); } return; }
    if (held && this.charge < 1) { this.charge = Math.min(1, this.charge + dt / CHARGE_MAX); return; }
    this.fire(); this.release();
  }
  fire() {
    const els = this.els, n = els.length, t = TIER[n]; let sp = resolve(els), charge = this.charge; if (!sp) return null;
    if (n > 1 && (this.mana < t.mana || this.cdN[n] > 0)) { this.on.fail && this.on.fail(this.mana < t.mana ? 'mana' : 'cd', sp); sp = resolve([els[0]]); charge = 0; }
    if (sp.n === 1 && this.cd > 0) return null;
    if (sp.n > 1) { this.mana -= TIER[sp.n].mana; this.cdN[sp.n] = TIER[sp.n].cd; }
    this.cd = TIER[1].cd; this.on.cast && this.on.cast(sp, { charge, order: [...els] }); return sp;
  }
  defense() { const el = this.els.at(-1); if (!el) { this.on.fail && this.on.fail('vide'); return false; } if (this.cdDef > 0) return false; this.release(); this.cdDef = 0.8; this.on.cast && this.on.cast(resolve([el], 'def'), { charge: 0 }); return true; }
  /* dragon : décolle ; land() rend la forme humaine et lance la recharge commune */
  move(el) { if (!this.known.has(el) || this.fly || this.flyCd > 0) return false; this.release(); this.fly = { el, t: DRAGON.dur }; this.on.move && this.on.move(el); return true; }
  land() { if (!this.fly) return; this.fly = null; this.flyCd = DRAGON.cd; this.on.land && this.on.land(); }
}
