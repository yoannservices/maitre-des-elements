/* Tests sans navigateur : node test/logic.mjs */
import assert from 'node:assert/strict';
import { ELS, resolve, ALL_SPELLS, DUO, TRIO, Caster, TIER, FOE, MOVES, DRAGON, BREATH, canon, spellDamage, GRAND } from '../src/logic/spells.js';
import { Grid, MAX_FIRE, MAX_CELLS, FLOOD_MAX } from '../src/logic/grid.js';
import { MONSTERS, BOSSES, PAIR, makeStats, hit, tickStates, affinity, bestVs } from '../src/logic/combat.js';
import { readFileSync, readdirSync } from 'node:fs';
import { PUZZLES, CHESTS, CAMPS, SHRINES, SOURCES, baseHeight, waterLevel, frozen } from '../src/logic/world.js';
import { MAIN } from '../src/logic/story.js';
import { rng } from '../src/logic/util.js';
import { readOpt, writeOpt } from '../src/logic/save.js';
let n = 0; const T = (name, f) => { f(); n++; console.log('ok', name); };

T('63 mélanges donnent un sort, avec un nom et une forme', () => {
  const seen = new Set(); let c = 0;
  for (let m = 1; m < 64; m++) { const e = ELS.filter((_, i) => m & (1 << i)), s = resolve(e); assert(s && s.name && s.form && s.r > 0, e.join('')); assert.equal(s.n, e.length); seen.add(s.name); c++; }
  assert.equal(c, 63); assert.equal(seen.size, 63, 'un nom propre à chaque fusion'); assert.equal(Object.keys(GRAND).length, 21); assert.equal(DUO.length, 15); assert.equal(TRIO.length, 20); assert.equal(ALL_SPELLS.length, 54);
  assert.equal(new Set(ALL_SPELLS.map((s) => s.id)).size, 54); assert.equal(Object.keys(MOVES).length, 6);
});
T('l’ordre ne compte pas à 2 et 3, il compte à 4', () => {
  for (const s of [...DUO, ...TRIO]) assert.equal(resolve([...s.els].reverse()).id, s.id);
  assert.notEqual(resolve(['F', 'E', 'T', 'V']).sub, resolve(['V', 'T', 'E', 'F']).sub); assert.equal(resolve(['F', 'E', 'T', 'V']).name, resolve(['V', 'T', 'E', 'F']).name); assert(Math.abs(resolve(['F', 'T', 'V', 'O', 'G']).r - resolve(['F', 'T', 'V']).r * 1.96) < 1e-6);
  assert.equal(resolve(['F', 'T', 'V', 'O', 'G']).name, 'Ragnarök'); assert.equal(resolve(['F', 'T', 'V', 'O', 'G']).sub, 'Éruption + Foudre + Glace');
});
const mk = () => { const log = [], c = new Caster({ cast: (s, o) => log.push([s.id, o.charge]), fail: (w) => log.push('!' + w), hold: (s) => log.push('h' + s.id) }); c.known = new Set(ELS); return [c, log]; };
T('sélection : une touche allume, la même éteint, le choix reste après le tir', () => {
  const [c, log] = mk(); c.press('F'); c.press('V'); for (let i = 0; i < 400; i++) c.update(0.05); assert.equal(log.length, 0, 'pas de limite de temps'); c.press('F'); assert.deepEqual(c.els, ['V']); c.press('F');
  c.trigger(); assert.equal(log.length, 0, 'la fusion part au relâchement'); c.update(0.05); assert.deepEqual(log, [['FV', 0]]); assert.equal(c.mana, 80); assert.deepEqual(c.els, ['V', 'F']);
  c.press('V'); c.press('F'); c.trigger(); c.defense(); assert.deepEqual(log.slice(1), ['!vide', '!vide']);
});
T('attaque, défense, sort continu, charge, manque de mana, limite de fusion', () => {
  let [c, log] = mk(); c.press('F'); c.trigger(); assert.deepEqual(log, [['F1', 0]]); assert.equal(c.mana, 100); c.trigger(); assert.equal(log.length, 1, 'recharge'); c.press('G'); c.defense(); assert.equal(log[1][0], 'G3', 'défense possible juste après un tir');
  [c, log] = mk(); c.press('E'); c.trigger(); for (let i = 0; i < 12; i++) c.update(0.05, true); assert.equal(log[0][0], 'E1'); assert.equal(log[1], 'hE2'); c.update(0.05, false); assert.equal(c.holding, null);
  [c, log] = mk(); c.press('F'); c.press('E'); c.trigger(); for (let i = 0; i < 60; i++) c.update(0.05, true); assert.deepEqual(log, [['FE', 1]]);
  [c, log] = mk(); c.mana = 10; c.press('T'); c.press('V'); c.trigger(); c.update(0.05); assert.deepEqual(log, ['!mana', ['T1', 0]]); assert.equal(c.mana, 10);
  [c, log] = mk(); c.known = new Set(['F']); assert.equal(c.press('E'), false); [c, log] = mk(); c.maxFuse = 2; c.press('F'); c.press('E'); assert.equal(c.press('T'), false); assert.deepEqual(log, ['!max']);
  assert(spellDamage(resolve(['F', 'E']), 1) > spellDamage(resolve(['F', 'E'])) * 1.9); assert.equal(TIER[6].mana, 150);
});
const world = (m) => ({ matter: typeof m === 'function' ? m : () => m, height: () => 0, wind: [1, 0], rain: 0 });
T('matrice état × élément', () => {
  const pre = { sec: ['herbe'], mouille: ['herbe', 'E'], feu: ['herbe', 'F'], eau: ['eau'], gele: ['eau', 'G'], boue: ['herbe', 'E', 'T'], lave: ['lave'], metal: ['metal'], brule: ['herbe', 'F', '-'] };
  const want = { // F E T V O G : état attendu après l'élément
    sec: ['feu', 'mouille', 'nu', 'sec', 'feu', 'gele'], mouille: [null, 'mouille', 'boue', 'mouille', 'mouille', 'gele'], feu: ['feu', 'mouille', 'brule', 'feu', 'feu', 'mouille'], eau: ['eau', 'eau', 'gue', 'eau', 'eau', 'gele'],
    gele: ['eau', 'gele', 'eau', 'gele', 'gele', 'gele'], boue: ['nu', 'boue', 'sec', 'sec', 'boue', 'nu'], lave: ['lave', 'nu', 'nu', 'lave', 'lave', 'nu'], metal: ['metal', 'metal', 'nu', 'metal', 'metal', 'metal'], brule: ['brule', 'mouille', 'sec', 'brule', 'brule', 'gele'] };
  for (const s in pre) ELS.forEach((e, i) => { const g = new Grid(world(pre[s][0]), rng(3)); for (const q of pre[s].slice(1)) if (q === '-') { g.cell(0, 0).burn = 0; g.step(0.25); } else g.apply(0, 0, q); assert.equal(g.state(0, 0), s, 'préparation ' + s); g.apply(0, 0, e); if (want[s][i]) assert.equal(g.state(0, 0), want[s][i], s + ' + ' + e); });
});
T('le feu s’arrête toujours, dans les limites', () => {
  const g = new Grid(world('herbe'), rng(5)); g.disc(0, 0, 8, 'F'); let mx = 0, t = 0; for (; t < 4000 && g.fire.size; t++) { g.step(0.25); mx = Math.max(mx, g.fire.size); assert(g.map.size <= MAX_CELLS); } assert.equal(g.fire.size, 0); assert(mx <= MAX_FIRE && mx > 30); console.log('   max', mx, 'cases en feu, durée', t / 4, 's'); for (let i = 0; i < 500; i++) g.step(0.25); assert.equal(g.map.size, 0, 'tout est réparé');
});
T('foudre dans l’eau : 60 cases au plus ; pont gardé si occupé', () => {
  let g = new Grid(world('eau')); g.apply(0, 0, 'O'); assert.equal([...g.map.values()].filter((c) => c.chg).length, FLOOD_MAX);
  let occ = true; g = new Grid({ ...world('eau'), occupied: () => occ }); g.apply(0, 0, 'G'); for (let i = 0; i < 600; i++) g.step(0.25); assert.equal(g.state(0, 0), 'gele'); occ = false; g.step(0.25); assert.equal(g.map.size, 0);
});
T('monstres : 14 + 8, faiblesses, réactions, lassitude', () => {
  assert.equal(Object.keys(MONSTERS).length, 14); assert.equal(Object.keys(BOSSES).length, 8);
  let a = makeStats(MONSTERS.loup), b = makeStats(MONSTERS.loup); hit(a, 'E', 5); assert.equal(hit(a, 'O', 10).react, 'electrocute'); assert(hit(b, 'O', 10).dmg < 11);
  b = makeStats({ ...MONSTERS.golem, res: {}, weak: {}, armor: 1, hp: 1e4 }); const d0 = hit(b, 'V', 10).dmg; for (let i = 0; i < 12; i++) hit(b, 'V', 10); assert(Math.abs(hit(b, 'V', 10).dmg - d0 / 2) < 0.01);
  a = makeStats(MONSTERS.follet); a.hp = 5; hit(a, 'O', 10); assert(a.hp > 5); a = makeStats(MONSTERS.crabe); assert(hit(a, 'F', 12).dmg < 4); assert(hit(a, 'FG', 30, { breakArmor: 1 }).dmg > 40); tickStates(a, 0.1);
});
T('puissance : chaque palier frappe plus fort, une triple écrase une double', () => {
  const d = (e) => { const s = resolve([...e]); return spellDamage(s) * FOE[s.n]; }; assert(d('F') < d('FO') && d('FO') * 4 < d('FTV') && d('FTV') < d('FTVO') && d('FTVO') < d('FETVOG')); assert(TIER[3].mana > TIER[2].mana * 3 && TIER[3].mana < TIER[4].mana);
});
T('boss : paire faible lançable au moment du combat, résistances', () => {
  const known = new Set(['F']); let mana = 100;
  for (const s of MAIN) { if (s.t === 'boss' && !BOSSES[s.key].shift) assert(Object.keys(BOSSES[s.key].weak).some((q) => q.length === 2 && [...q].every((e) => known.has(e))), s.key + ' : ' + [...known].join('')); if (s.give) known.add(s.give); mana += s.mana || 0; if (s.fuse === 3) assert(mana > TIER[3].mana); }
  const D = (key, els, el) => { const m = makeStats(BOSSES[key]); m.el = el; m.armor = 1; return hit(m, els, 10); };
  assert.equal(D('murene', 'TV').dmg, 26); assert(Math.abs(D('murene', 'ETV').dmg - 10 * Math.sqrt(2.6)) < 0.01, 'une triple qui contient la paire : bonus adouci'); assert(D('murene', 'E').dmg < 2); assert(D('murene', 'EV').aff < 0.6);
  assert(D('belier', 'O').heal); assert(!D('salamandre', 'FEG').heal); for (const e of ELS) { assert.equal(D('sansforme', PAIR[e], e).aff, 3.6); assert(D('sansforme', e, e).aff < 0.3); assert.deepEqual(affinity({ def: BOSSES.sansforme, el: e }).res, [e]); }
});
T('roue : choix appliqué, meilleur élément proposé contre un boss', () => {
  const c = new Caster(); c.known = new Set(['F', 'E']); c.maxFuse = 2; c.choose(['F', 'V', 'E']); assert.deepEqual(c.els, ['F', 'E']);
  const all = new Set(ELS), b = (key, k, el) => bestVs({ def: BOSSES[key], el }, k); assert.equal(b('titan', new Set(['F', 'E'])), 'FE'); assert.equal(b('titan', all), 'EV'); assert.equal(b('reine', new Set(['T'])), 'T'); for (const e of ELS) assert.equal(b('sansforme', all, e), PAIR[e]);
  const m = (el, L) => { const q = makeStats(BOSSES.sansforme); q.el = el; return hit(q, L, 10).aff; }; assert.equal(m('F', 'E'), 2.5); assert.equal(m('F', 'EO'), 2.5); assert(m('F', 'ETO') > 1.5);
});
T('monde : lieux au sec, camps, coffres et énigmes placés', () => {
  assert.equal(PUZZLES.length, 18); assert.equal(CHESTS.length, 24); assert.equal(CAMPS.length, 56); assert.equal(SHRINES.length, 9); assert.equal(SOURCES.length, 6);
  const at = (o) => o.id + ' ' + Math.round(o.x) + ',' + Math.round(o.z), dryAt = (o) => baseHeight(o.x, o.z) > waterLevel(o.x, o.z) + 0.3 || frozen(o.x, o.z);
  for (const o of [...PUZZLES, ...CHESTS, ...CAMPS, ...SHRINES]) assert(dryAt(o), 'dans l’eau : ' + at(o));
  for (const o of PUZZLES) { let a = 1e9, b = -1e9; for (let i = 0; i < 16; i++) { const y = baseHeight(o.x + Math.cos(i * 0.393) * 9, o.z + Math.sin(i * 0.393) * 9); a = Math.min(a, y); b = Math.max(b, y); } assert(b - a < 3.5, 'énigme en pente : ' + at(o)); }
  for (const c of CAMPS) { for (const m of c.list) assert(MONSTERS[m], 'monstre inconnu ' + m); for (const p of PUZZLES) assert(Math.hypot(p.x - c.x, p.z - c.z) > 30, 'camp sur une énigme : ' + at(c)); }
  for (const s of SOURCES) assert(BOSSES[s.boss], s.boss);
});
T('dragon : recharge commune aux six, retour à temps ou avant', () => {
  const L = [], c = new Caster({ move: (e) => L.push(e), land: () => L.push('sol') }); c.known = new Set(['F', 'E']); assert(!c.move('V')); assert(c.move('F')); assert(!c.move('E')); c.land(); c.land(); assert(!c.move('E')); for (let i = 0; i < 10; i++) c.update(DRAGON.cd / 9); assert(c.move('E')); for (let i = 0; i < 10; i++) c.update(DRAGON.dur / 9); assert.equal(c.fly, null); assert.deepEqual(L, ['F', 'sol', 'E', 'sol']); assert.equal(Object.keys(BREATH).join(''), 'FETVOG');
});
T('options : l’ancienne case Musique devient un volume', () => {
  const m = {}; globalThis.localStorage = { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; assert.equal(readOpt().mus, 0.8); writeOpt({ music: false }); assert.equal(readOpt().mus, 0); writeOpt({ ...readOpt(), mus: 0.5 }); assert.equal(readOpt().mus, 0.5);
});
T('sons : chaque fichier attendu existe et figure dans les crédits', () => {
  const src = readFileSync(new URL('../src/audio.js', import.meta.url), 'utf8'), rec = new Function('return ' + src.match(/const REC = (\{.*?\});/)[1])(), loop = new Function('return ' + src.match(/LOOP = (\[.*?\])/)[1])(), F = [...Object.entries(rec).flatMap(([n, k]) => Array.from({ length: k }, (_, i) => n + (i + 1))), ...loop.map((n) => 'b_' + n)].map((n) => n + '.ogg').sort(), dir = new URL('../sons/', import.meta.url);
  assert.deepEqual(readdirSync(dir).filter((f) => f.endsWith('.ogg')).sort(), F); const cr = readFileSync(new URL('CREDITS.md', dir), 'utf8'); for (const f of F) assert(cr.includes('`' + f.replace(/\d*\.ogg$/, '') + '`'), 'sans crédit : ' + f);
});
T('chaque forme de sort est dessinée par le jeu', () => {
  const src = readFileSync(new URL('../src/fx/cast.js', import.meta.url), 'utf8');
  for (const s of [...ALL_SPELLS, resolve(ELS)]) assert(src.includes('f_' + s.form + '(') || src.includes(`form === '${s.form}'`), s.name + ' : ' + s.form);
});
console.log(n, 'tests passés');
