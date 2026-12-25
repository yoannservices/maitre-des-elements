/* Maître des éléments : assemble les systèmes, tient la partie et la boucle. */
import * as THREE from 'three';
import { Terrain, height, waterLevel, paintCell, matter } from './world/terrain.js'; import './world/paint.js'; import { Sky } from './world/sky.js'; import { Solids } from './world/solids.js'; import { Flora } from './world/flora.js'; import { Places } from './world/places.js';
import { Grid } from './logic/grid.js'; import { Caster, ELS, EL, TIER } from './logic/spells.js'; import { lavaD, SHRINES, PYLONS } from './logic/world.js'; import { clamp, hypot2 } from './logic/util.js'; import { MAIN, RUNES } from './logic/story.js'; import { readSave, writeSave, wipe, readOpt, writeOpt } from './logic/save.js';
import { FX } from './fx/fx.js'; import { Cast } from './fx/cast.js'; import { Player } from './actors/player.js'; import { Mobs } from './actors/mobs.js'; import { Fauna } from './actors/npcs.js'; import { Audio2 } from './audio.js'; import { Input } from './input.js'; import { UI } from './ui/ui.js'; import { Tale } from './game/tale.js'; import { Q, level } from '../../../assets/quality.js';
const $ = (s) => document.querySelector(s), R = Math.random, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cv = $('#gl'), LD = window.GameLoader;
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.15, 900);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });
const G = { scene, cam, renderer, opt: readOpt(), time: 0, busy: false, playing: false, god: false, level: 1, stats: { dmg: 0, kills: 0, moves: 0, time: 0 }, elMul: {}, runes: {}, seen: new Set(), xp: {}, killed: {}, foeT: 0, useT: 0, last: 'val', baseMana: 100, steam: [], timers: [] };
const veil = $('#veil'), RL = Object.keys(RUNES), OE = MAIN.findIndex((s) => s.ch === 7 && s.t === 'go');
// ---------- règles ----------
G.mastery = (els) => { const L = [...els]; return Math.round(L.reduce((s, e) => s + Math.min(10, 1 + Math.floor(Math.sqrt((G.xp[e] || 0) / 5))), 0) / L.length); };
G.runeMul = () => 0.7 * 0.94 ** (G.runes.armure || 0);
G.recalc = (m = G.baseMana) => { G.baseMana = m; const r = G.runes, B = G.tale?.boost || {}; G.caster.max = m + 10 * (r.mana || 0); G.caster.mana = Math.min(G.caster.mana, G.caster.max); G.player.max = 200 + 20 * (r.vie || 0); for (const e of ELS) G.elMul[e] = (1 + 0.1 * (r[e] || 0)) * (1 + 0.05 * (r.force || 0)) * (B[e] || 1); };
G.addRune = (k) => { G.runes[k] = (G.runes[k] || 0) + 1; G.recalc(); G.player.heal(20); G.ui.toast(`${RUNES[k].name} : ${RUNES[k].txt}`, 6); G.audio.play('good'); };
G.learn = (s) => { if (s.give) { const e = s.give; G.ui.banner('Nouvel élément', EL[e].name); G.ui.toast(`${EL[e].name} : touche ${EL[e].key}. Clic gauche : attaque, clic droit : défense, Maj + ${EL[e].key} : dragon.`, 9); } else if (s.boost) G.ui.banner('La source répond', `${EL[s.boost].name} renforcé${/[EVF]/.test(s.boost) && s.boost === 'E' ? 'e' : ''}`); if (s.fuse) G.later(s.give ? 5 : 0.5, () => G.ui.toast(`Tu peux maintenant fusionner ${s.fuse} éléments.`, 7)); G.audio.play('good'); };
G.gainMana = (v, p) => { const c = G.caster; if (c.mana >= c.max) return; c.gain(v); if (p) for (let i = 0; i < Math.min(10, v / 2); i++) { const d = G.player.eye.clone().sub(p); G.fx.one('E', p.x, p.y, p.z, 0.6, d.x * 1.6 + (R() - 0.5) * 3, d.y * 1.6 + 2, d.z * 1.6 + (R() - 0.5) * 3); } };
G.onKill = (m) => { G.killed[m.key] = (G.killed[m.key] || 0) + 1; }; G.onTreeDown = (t) => { G.fx.dust({ x: t.x + Math.sin(t.dir) * 5, y: t.y, z: t.z + Math.cos(t.dir) * 5 }, 14, 1.6); G.audio.play('tree', clamp(1 - hypot2(t.x - G.player.pos.x, t.z - G.player.pos.z) / 70, 0.05, 0.7)); };
G.burnTree = (t, bolt) => { if (t.st === 3) return; if (bolt && R() < 0.35) { G.flora.damage(t, 3, R() - 0.5, R() - 0.5); return; } if (G.sky.rain < 0.7) G.flora.damage(t, 1); };
G.later = (t, f) => G.timers.push({ t, f, film: !!G.cine }); // film : lancé pendant une cinématique, compte en temps réel
G.addSteam = (x, z, r, t) => { if (G.steam.length > 40) G.steam.shift(); G.steam.push({ x, z, r, t }); }; G.inSteam = (x, z) => G.steam.some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < s.r * s.r);
G.naturalBolt = () => { const P = G.player.pos, L = PYLONS.filter((q) => hypot2(q[0] - P.x, q[1] - P.z) < 110); let x, z; if (L.length && R() < 0.6) [x, z] = L[(R() * L.length) | 0]; else { const a = R() * 6.28, d = 14 + R() * 70; x = P.x + Math.cos(a) * d; z = P.z + Math.sin(a) * d; } if (G.playing && !G.busy) G.cast.strike(x, z, 14, 'ciel'); };
/* rayon : relief, obstacles puis créatures. out reçoit le point ; renvoie la créature touchée */
const rp = V();
G.ray = (o, d, max, s0, out, rad = 0.35, skip = 'moi') => {
  let D = max; for (let s = s0; s < max; s += s < 25 ? 0.45 : 1.1) { rp.copy(o).addScaledVector(d, s); if (rp.y < Math.max(height(rp.x, rp.z), waterLevel(rp.x, rp.z)) || G.solids.at(rp.x, rp.y, rp.z)) { D = s; for (let k = 0; k < 4; k++) { const q = D - (s < 25 ? 0.45 : 1.1) / 2 ** (k + 1); rp.copy(o).addScaledVector(d, q); if (rp.y < Math.max(height(rp.x, rp.z), waterLevel(rp.x, rp.z)) || G.solids.at(rp.x, rp.y, rp.z)) D = q; } break; } }
  let b = null; const h = d.x * d.x + d.z * d.z, T = (m, r, H) => { const dx = m.pos.x - o.x, dz = m.pos.z - o.z, t = h > 1e-4 ? clamp((dx * d.x + dz * d.z) / h, s0, max) : clamp((m.pos.y + H / 2 - o.y) * Math.sign(d.y), s0, max); if (t - r > D) return; const x = o.x + d.x * t - m.pos.x, z = o.z + d.z * t - m.pos.z, y = o.y + d.y * t; if (x * x + z * z < (r + rad) ** 2 && y > m.pos.y - rad && y < m.pos.y + H + rad) { D = Math.max(s0, t - r * 0.7); b = m; } };
  for (const m of G.mobs.list) if (m !== skip && !m.dead && !m.hidden && !(skip !== 'moi' && skip?.boss)) T(m, m.r, m.h); if (skip !== 'moi' && !G.player.dead) T(G.player, G.player.r, G.player.h); out.copy(o).addScaledVector(d, D); return b;
};
// ---------- partie ----------
const fade = (f, k) => { veil.classList.toggle('k', !!k); veil.classList.add('on'); setTimeout(() => { f(); setTimeout(() => veil.classList.remove('on'), 160); }, 480); };
const near = () => { const p = G.player.pos; for (let i = 0; i < 30 && !G.terrain.update(p.x, p.z, 0, 30); i++); G.snap = true; };
G.saveOpt = () => writeOpt(G.opt); G.hasSave = () => { const s = readSave(); if (s) s.ch = MAIN[s.tale.i]?.ch || 0; return s; };
G.save = () => { if (!G.playing || G.player.dead) return; const p = G.player; G.saved = writeSave({ pos: [p.last.x, p.last.y, p.last.z], cy: p.cy, hp: p.hp, mana: G.caster.mana + (G.cine ? TIER[G.cine.n].mana : 0), t: G.sky.t, wx: G.sky.wx, tale: G.tale.toSave(), runes: G.runes, seen: [...G.seen], xp: G.xp, killed: G.killed, stats: G.stats, last: G.last, shr: G.places.shr.filter((s) => s.on).map((s) => s.id), ch: G.places.ch.filter((s) => s.open).map((s) => s.id), pz: G.places.pz.filter((s) => s.done).map((s) => s.id) }); };
const start = (s) => {
  G.caster.release(); G.caster.els = [];
  if (G.live) return; G.live = true; const p = G.player; if (s) { Object.assign(G, { runes: s.runes || {}, seen: new Set(s.seen), xp: s.xp || {}, killed: s.killed || {}, stats: { ...G.stats, ...s.stats }, last: s.last || 'val' }); for (const q of G.places.shr) q.on = s.shr.includes(q.id); for (const q of G.places.ch) if (s.ch.includes(q.id)) q.set(); for (const q of G.places.pz) if (s.pz.includes(q.id)) G.places.solve(q, true); G.sky.t = s.t; G.sky.set(s.wx || 'clair', 80); }
  G.tale.load(s?.tale); p.hp = s ? Math.max(25, Math.min(p.max, s.hp)) : p.max; G.caster.mana = s ? s.mana : G.caster.max; if (s) { p.cy = s.cy; p.tp(s.pos[0], s.pos[2]); } else { p.tp(97, 527); p.cy = p.yaw = -0.72; G.places.shr[0].on = true; }
};
G.begin = (keep) => {
  const s = keep ? readSave() : null; if (!keep && (G.live || readSave())) { wipe(); G.playing = false; try { sessionStorage.setItem('me.new', '1'); } catch { /* sans stockage de session */ } location.reload(); return; }
  G.input.start(); fade(() => { start(s); G.playing = true; near(); G.ui.open(''); if (!keep) G.later(1, () => { G.ui.banner('Chapitre 1', 'La fuite'); G.ui.toast(MAIN[0].tip || 'Suis le repère rouge et appuie sur F pour parler.', 9); }); G.save(); });
};
G.resume = () => { G.ui.fromPause = false; G.ui.open(''); G.input.start(); }; G.pause = () => { if (!G.playing || G.ui.name) return; G.input.stop(); G.save(); G.ui.open('pause'); };
G.toTitle = () => { G.save(); fade(() => { G.cast.clear(); G.playing = false; G.input.stop(); G.ui.open('title'); G.titleT = 0; }); };
G.onDeath = () => { G.caster.release(); G.player.lockT = null; setTimeout(() => G.respawn(), 1500); };
G.respawn = () => fade(() => { const p = G.player, s = SHRINES.find((q) => q.id === G.last) || SHRINES[0]; G.mobs.clear(); G.cast.clear(); G.steam = []; p.dead = false; p.st = {}; p.shield = null; p.rig.act = null; p.hp = p.max; p.tp(s.x + 3.6, s.z + 1.2); p.last.copy(p.pos); G.caster.mana = Math.max(G.caster.mana, G.caster.max * 0.5); G.tale.reset(); near(); G.save(); }, G.player.dead);
G.rest = (s) => { const n = !s.on; s.on = true; G.last = s.id; G.player.hp = G.player.max; G.caster.mana = G.caster.max; G.player.st = {}; G.audio.play('bell'); G.fx.burst(V(s.x, s.y + 1.9, s.z), 'V', 24, 5); if (n) G.ui.banner('Sanctuaire éveillé', s.name); else G.ui.toast('Vie et mana rendus. Partie sauvegardée.'); G.save(); };
/* sanctuaires où voyager : éveillés, ou le plus proche d'un objectif */
G.canGo = () => { const L = G.places.shr.filter((s) => s.on); for (const m of G.tale.marks()) { const s = G.places.shr.reduce((a, b) => (Math.hypot(a.x - m.x, a.z - m.z) < Math.hypot(b.x - m.x, b.z - m.z) ? a : b)); if (!L.includes(s)) L.push(s); } return L; };
G.travel = (id) => { if (G.mobs.boss && !G.mobs.boss.sleep || G.mobs.near(30)) { G.ui.toast('Impossible pendant un combat.'); return; } const s = SHRINES.find((q) => q.id === id); fade(() => { G.player.tp(s.x + 3.6, s.z + 1.2); G.last = id; G.places.shr.find((q) => q.id === id).on = true; near(); }); };
G.openChest = (o, i) => { G.gainMana(40); G.addRune(RL[(i * 7) % RL.length]); G.save(); }; G.solved = (o) => { G.ui.banner('Énigme résolue', null, 2.4); G.addRune(RL[(o.n * 3 + 1) % RL.length]); G.gainMana(60); G.fx.burst(V(o.x, o.y + 1.6, o.z - 6), 'F', 24, 6); G.save(); };
G.ending = () => G.later(2, () => { G.input.stop(); G.ui.open('end', { fin: G.tale.flags.fin, time: G.stats.time, seen: G.seen.size, kills: G.stats.kills, quests: Object.values(G.tale.q).filter((q) => q === 'fini').length }); });
window.__menuOpen = () => !!G.ui?.name; window.__pauseOpen = () => G.ui?.name === 'pause';
// ---------- mise en place ----------
G.solids = new Solids(); G.sky = new Sky(scene, G); G.terrain = new Terrain(scene); G.audio = new Audio2(G.opt); G.input = new Input(cv); G.fx = new FX(scene, G); G.cast = new Cast(G); G.player = new Player(G); G.flora = new Flora(scene, G.solids, G); G.mobs = new Mobs(G); G.places = new Places(G); G.fauna = new Fauna(G);
G.grid = new Grid({ matter: (i, j) => matter(i * 2 + 1, j * 2 + 1), water: (i, j) => waterLevel(i * 2 + 1, j * 2 + 1), height: (i, j) => height(i * 2 + 1, j * 2 + 1), occupied: (i, j) => { const p = G.player.pos; return Math.abs(p.x - i * 2 - 1) < 2 && Math.abs(p.z - j * 2 - 1) < 2 || G.mobs.list.some((m) => Math.abs(m.pos.x - i * 2 - 1) < 2 && Math.abs(m.pos.z - j * 2 - 1) < 2); }, get rain() { return G.sky.rain; }, get wind() { return G.sky.wind; } });
G.grid.changed = (c, off) => { paintCell(c, off); G.flora.gDirty = true; }; G.grid.on = (t, x, z, p) => { const q = G.player.pos; if (Math.abs(x - q.x) > 95 || Math.abs(z - q.z) > 95) return; G.fx.react(t, x, z, p); if (t === 'vapeur') G.addSteam(x, z, 2.6, 4); };
const find = (sp) => { if (sp.n > 3 && sp.n < 6 || G.seen.has(sp.id)) return; G.seen.add(sp.id); if (sp.n > 1) G.ui.toast('Nouveau sort : ' + sp.name, 4); };
G.caster = new Caster({
  cast: (sp, o) => { for (const e of sp.els === 'FETVOG' || sp.els.length > 1 ? [...sp.els] : [sp.els]) G.xp[e] = (G.xp[e] || 0) + sp.n; G.player.rig.play(sp.mode === 'def' ? 'def' : sp.n > 2 ? 'big' : 'cast'); G.cast.go(sp, { ...o, done: () => { find(sp); G.tale.onCast(sp); } }); },
  hold: (sp, dt) => { G.xp[sp.els] = (G.xp[sp.els] || 0) + dt; G.cast.hold(sp, dt); }, holdStart: (sp) => { find(sp); G.player.rig.play('hold'); }, holdEnd: () => { G.player.rig.act = null; }, fail: (w) => { G.audio.play('empty'); if (w === 'mana') G.ui.flashMana(); else if (w === 'vide') G.ui.toast('Choisis d’abord un élément : touches 1 à 6, ou garde C et vise à la souris.', 3); else if (w === 'max') G.ui.toast(`${G.caster.maxFuse} éléments au plus pour l’instant. Rappuie sur une touche pour en enlever un.`, 4); }, move: (el) => G.player.move(el), land: () => G.player.undragon(),
});
G.ui = new UI(G); G.input.onPause = () => G.pause();
G.input.onKey = (e) => { const u = G.ui, k = e.code; if (u.name) { if (k === 'Escape' || k === 'Tab' && u.name === 'pause' || k === 'KeyM' && u.name === 'map' || k === 'KeyB' && u.name === 'book') { if (u.name !== 'choice' && u.name !== 'title' && u.name !== 'end') u.back(); return true; } return false; } if (u.lines) { if (['KeyF', 'Enter', 'Space'].includes(k)) { u.next(); return true; } if (k === 'KeyX') { u.endSay(); return true; } } return false; };
document.addEventListener('visibilitychange', () => { if (document.hidden) G.pause(); G.audio.c?.[document.hidden ? 'suspend' : 'resume'](); }); addEventListener('pagehide', () => G.save());
const qual = () => { const n = level().name, h = n === 'Haut', b = n === 'Bas'; Object.assign(G.flora, { near: h ? 70 : b ? 28 : 42, far: h ? 340 : b ? 210 : 290, gR: h ? 30 : b ? 0 : 22, gMax: h ? 1800 : b ? 0 : 900, gDirty: true }); G.terrain.rad = h ? 3 : 2; G.fxq = h ? 1 : b ? 0.45 : 0.75; G.fx.q = G.fxq; }; addEventListener('gamesettings', qual);
// ---------- jeu, une image ----------
/* roue des éléments : C gardé, la souris vise, le clic ajoute ou enlève, relâcher valide l'élément visé */
const wheel = (I, c) => {
  let w = G.wheel; if (!I.down.wheel) { if (w) { if (w.hi && !w.els.includes(w.hi) && w.els.length < c.maxFuse) w.els.push(w.hi); if (w.els.length) { c.choose(w.els); G.audio.pick(c.els); } G.wheel = null; } return; }
  if (!w) { c.release(); w = G.wheel = { x: 0, y: 0, els: [], hi: null }; G.audio.play('ui'); } w.x += I.dx; w.y += I.dy; I.dx = I.dy = 0; const r = hypot2(w.x, w.y); if (r > 90) { w.x *= 90 / r; w.y *= 90 / r; }
  const e = r < 30 ? null : ELS[(Math.round(Math.atan2(w.x, -w.y) / (Math.PI / 3)) + 6) % 6]; w.hi = e && c.known.has(e) ? e : null;
  if (I.hit.fire && w.hi) { const i = w.els.indexOf(w.hi); if (i >= 0) { w.els.splice(i, 1); w.x = w.y = 0; w.hi = null; } else if (w.els.length < c.maxFuse) w.els.push(w.hi); G.audio.pick(w.els); }
};
const act = (dt) => {
  const I = G.input, c = G.caster, p = G.player, h = I.hit, ok = !p.dead && !G.busy && !G.cine; I.poll(dt);
  if (ok && c.fly) { if (h[c.fly.el] || h.jump) c.land(); G.prompt = G.useOn = G.wheel = null; c.update(dt); } // en vol : cracher (player.js) ou redevenir humain
  else if (ok) {
    wheel(I, c); if (h.map || h.book) { I.stop(); G.ui.fromPause = false; G.ui.open(h.map ? 'map' : 'book'); return; } if (h.shrine) { if (G.mobs.near(30) || G.mobs.boss && !G.mobs.boss.sleep) G.ui.toast('Impossible pendant un combat.'); else G.respawn(); }
    if (!(p.st.stun > 0 || p.st.frozen > 0)) { for (const e of ELS) if (h[e]) { const done = I.down.run ? c.move(e) : c.press(e); if (done && (I.down.run || c.els.includes(e))) { G.fx.burst(p.tipW || p.eye, e, 8, 3, 0.6); if (!I.down.run) G.audio.pick(c.els); } else if (done) G.audio.play('ui'); else if (!c.known.has(e) || I.down.run) G.audio.play('empty'); } if (!G.wheel) { if (h.fire) c.trigger(); if (h.aim) c.defense(); } }
    if (h.lock) { if (p.lockT) p.lockT = null; else { let b = null, bd = 1e9; for (const m of G.mobs.list) { if (m.dead || m.hidden) continue; const d = m.pos.distanceTo(p.pos), a = Math.abs(Math.atan2(Math.sin(Math.atan2(m.pos.x - p.pos.x, m.pos.z - p.pos.z) - p.cy), Math.cos(Math.atan2(m.pos.x - p.pos.x, m.pos.z - p.pos.z) - p.cy))); if (d < 42 && a < 1.2 && d + a * 14 < bd) { bd = d + a * 14; b = m; } } p.lockT = b; } }
    G.prompt = G.places.prompt(p.pos); if (G.prompt && (h.use || h.use2)) { if (!G.prompt.hold) { const f = G.prompt; G.prompt = null; f.fn(); } else G.useOn = G.prompt; } if (G.useOn && G.useOn === G.prompt && I.down.use) { G.useT += dt; if (G.useT > G.useOn.hold) { const f = G.useOn; G.useOn = null; G.useT = 0; f.fn(); } } else { G.useOn = null; G.useT = 0; }
    c.update(dt, !!I.down.fire && !G.wheel);
  } else { G.wheel = null; c.release(); G.prompt = null; }
};
const amb = (dt) => {
  const p = G.player.pos, fx = G.fx, F = G.grid.fire; if (F.size) { const k = Math.min(0.5, 24 * fx.q / F.size); for (const c of F) { const x = c.i * 2 + 1, z = c.j * 2 + 1; if (R() > k || Math.abs(x - p.x) > 80 || Math.abs(z - p.z) > 80) continue; const X = x + (R() - 0.5) * 2, Z = z + (R() - 0.5) * 2; fx.one(R() < 0.12 ? 'ash' : 'F', X, height(X, Z) + 0.2, Z, 1); } if (R() < dt * 6) { const L = [...F], c = L[(R() * L.length) | 0]; for (const t of G.flora.around(c.i * 2 + 1, c.j * 2 + 1, 2)) if (t.st === 0) G.burnTree(t); } }
  for (const t of G.flora.hurt.values()) if (t.st === 1 && Math.abs(t.x - p.x) < 80 && Math.abs(t.z - p.z) < 80 && R() < 0.7 * fx.q) { fx.one('F', t.x + (R() - 0.5) * 2.4, t.y + 1 + R() * 6, t.z + (R() - 0.5) * 2.4, 1.5); if (R() < dt * 0.5) G.grid.disc(t.x + (R() - 0.5) * 5, t.z + (R() - 0.5) * 5, 1, 'F'); }
  for (let i = G.steam.length - 1; i >= 0; i--) { const s = G.steam[i]; if ((s.t -= dt) < 0) { G.steam.splice(i, 1); continue; } if (R() < 0.35 * fx.q) fx.area(s.x, null, s.z, s.r, 'steam', 1, 1.5, 0.7); }
  const o = hypot2(p.x, p.z); if (G.playing && G.tale.i < OE && o < 118) { const k = (118 - o) * 6; G.player.vel.x += p.x / (o || 1) * (12 + k) * dt * 4; G.player.vel.z += p.z / (o || 1) * (12 + k) * dt * 4; if (o < 104) { p.x *= 104 / o; p.z *= 104 / o; } if (!(G.oT > 0)) { G.oT = 12; G.ui.toast('Le vent de l’Œil te repousse. Pas encore.'); } } G.oT = (G.oT || 0) - dt;
  if (G.playing && G.tale.i < OE && o < 330) for (let i = 0; i < 3 * fx.q; i++) { const a = Math.atan2(p.z, p.x) + (R() - 0.5) * 1.3; fx.one(R() < 0.5 ? 'leaf' : 'V', Math.cos(a) * 112, height(Math.cos(a) * 112, Math.sin(a) * 112) + R() * 22, Math.sin(a) * 112, 2.2, -Math.sin(a) * 26, 1, Math.cos(a) * 26); }
};
/* cinématique de fusion : le joueur regarde, le monde tourne à 4 % de sa vitesse */
const film = (dt) => {
  const p = G.player, D = G.cine, s = dt * 0.04, I = G.input; G.time += dt; G.stats.time += dt; I.poll(dt); I.dx = I.dy = 0; for (let i = G.timers.length - 1; i >= 0; i--) { const t = G.timers[i]; if ((t.t -= t.film ? dt : s) <= 0) { G.timers.splice(i, 1); t.f(); } }
  p.pose(dt, D.yaw, G.cast.fusion.fly); G.grid.update(s); G.mobs.update(s); G.cast.update(s, dt); G.places.update(s); G.fauna.update(s); p.camera(dt, I, cam); G.cast.fusion.update(dt); G.cast.fusion.camera(dt, cam); I.end();
};
G.sim = (dt) => {
  const p = G.player; if (G.cine) { film(dt); return; } G.time += dt; G.stats.time += dt; G.foeT = Math.max(0, G.foeT - dt); G.caster.mana = Math.min(G.caster.max, G.caster.mana + dt * 0.7); act(dt); if (G.ui.name) return;
  for (let i = G.timers.length - 1; i >= 0; i--) { const t = G.timers[i]; if ((t.t -= dt) <= 0) { G.timers.splice(i, 1); t.f(); } }
  p.update(dt, G.input); G.grid.update(dt); G.mobs.update(G.busy ? dt * 0.05 : dt); G.cast.update(dt); G.places.update(dt); G.tale.update(dt); G.fauna.update(dt); amb(dt); if (p.st.regen) p.heal(0); p.camera(dt, G.input, cam); G.cast.fusion.update(dt); G.cast.fusion.camera(dt, cam); G.input.end();
  if ((G.sv = (G.sv || 0) + dt) > 25 && !G.mobs.near() && p.ground) { G.sv = 0; G.save(); G.grid.clearFar(p.pos.x, p.pos.z, 220); } for (const o of G.places.pz) if (!o.near && hypot2(o.x - p.pos.x, o.z - p.pos.z) < 26) o.near = true;
};
const title = (dt) => { G.titleT = (G.titleT || 0) + dt; const a = 2.5 + Math.sin(G.titleT * 0.03) * 0.35, x = 150 + Math.cos(a) * 20, z = 470; cam.position.set(x, height(x, z) + 13, z); cam.lookAt(x - 60 * Math.sin(a), height(x, z) + 8, z + 60); G.player.pos.set(108, height(108, 512), 512); G.player.rig.root.visible = G.player.staff.visible = false; };
let last = performance.now(), slow = 0;
G.frame = (dt) => {
  renderer.info.reset(); const run = G.playing && !G.ui.name; if (run) G.fx.begin(); else if (!G.playing) { G.fx.begin(); title(dt); G.places.update(dt); }
  if (run) G.sim(G.wheel ? dt * 0.2 : dt); const p = G.player.pos, d2 = run || !G.playing ? dt : 0; cam.updateMatrixWorld(); G.terrain.update(p.x, p.z, d2, 1); G.terrain.relax(d2, (x, z) => hypot2(x - p.x, z - p.z) < 3); G.sky.update(d2, p, cam); G.flora.update(cam, cam.position.x, cam.position.z, d2); G.fx.end(d2, innerHeight); G.audio.update(G); G.ui.update(dt, cam); renderer.render(scene, cam);
};
const loop = (t) => { requestAnimationFrame(loop); const e = (t - last) / 1000; if (e < 1 / 75) return; last = t; if (G.halt) return; slow += ((e > 1 / 45 ? 1 : -1) * e); slow = clamp(slow, -3, 3); if (slow > 2.5) { G.fx.q = Math.max(0.3, G.fx.q - 0.1); slow = 0; } else if (slow < -2.9 && G.fx.q < G.fxq) { G.fx.q = Math.min(G.fxq, G.fx.q + 0.05); slow = 0; } G.frame(Math.min(0.05, Math.max(0.001, e))); };
LD?.stage?.('Peinture de l’île…'); await Promise.all([G.player.init(), G.flora.init(), G.places.build()]); G.tale = G.story = new Tale(G); G.recalc(); qual(); G.player.tp(108, 512); near(); G.ui.open('title');
let fresh = false; try { fresh = sessionStorage.getItem('me.new'); sessionStorage.removeItem('me.new'); } catch { /* sans stockage */ } if (fresh) { G.ui.open(''); G.begin(false); }
{ // une image avec tous les effets cachés : la carte graphique les prépare ici, pas au premier sort lancé
  const back = []; scene.traverse((o) => { if (!o.visible || o.count === 0) { back.push([o, o.visible, o.count]); o.visible = true; if (o.count === 0) o.count = 1; } });
  renderer.render(scene, cam); for (const [o, v, n] of back) { o.visible = v; if (n !== undefined) o.count = n; }
}
requestAnimationFrame(loop); LD?.ready();
