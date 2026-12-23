/* Grille de réactions (§8 du plan), sans Three.js. Cases de 2 m, gardées seulement quand elles diffèrent de l'origine.
   États : sec, nu, mouille, feu, eau, gele, boue, lave, metal, brule, gue. env : { matter(i,j), water(i,j), height(i,j), occupied(i,j), rain, wind:[x,z] } */
import { hash2 } from './util.js';
export const MAX_FIRE = 400, MAX_CELLS = 1500, REPAIR = 120, FLOOD_MAX = 60, GEN_MAX = 26;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const BASE = { herbe: 'sec', bois: 'sec', roche: 'nu', sable: 'nu', eau: 'eau', neige: 'gele', glace: 'gele', lave: 'lave', metal: 'metal' };
const K = (i, j) => (i + 2048) * 4096 + (j + 2048);

export class Grid {
  constructor(env, rnd = Math.random) { this.env = env; this.rnd = rnd; this.map = new Map(); this.fire = new Set(); this.on = () => {}; this.changed = () => {}; this.tick = 0; this.acc = 0; }
  base(i, j) { const m = this.env.matter(i, j); return { m, s: BASE[m] || 'nu' }; }
  peek(i, j) { return this.map.get(K(i, j)); }
  state(i, j) { const c = this.map.get(K(i, j)); return c ? c.s : this.base(i, j).s; }
  cell(i, j) {
    const k = K(i, j); let c = this.map.get(k); if (c) return c;
    const b = this.base(i, j); c = { k, i, j, m: b.m, b: b.s, s: b.s, hum: b.s === 'eau' ? 1 : 0, heat: 0, veg: b.m === 'herbe' || b.m === 'bois' ? 1 : 0, chg: 0, solid: b.s === 'gele' ? 1 : 0, t: 0, gen: 0, flag: '' };
    this.map.set(k, c); if (this.map.size > MAX_CELLS) this.evict(); return c;
  }
  evict() { for (const c of this.map.values()) { if (this.env.occupied && this.env.occupied(c.i, c.j)) continue; this.drop(c); break; } }
  drop(c) { this.map.delete(c.k); this.fire.delete(c); c.s = c.b; c.dead = true; this.changed(c, true); }
  set(c, s, o) {
    if (s === 'feu') { if (this.fire.size >= MAX_FIRE && !this.fire.has(c)) { const f = this.fire.values().next().value; this.set(f, 'brule'); } this.fire.add(c); c.burn = 5 + 5 * this.rnd(); c.heat = 1; } else this.fire.delete(c);
    c.s = s; c.t = 0; if (o) Object.assign(c, o); if (s !== 'feu' && s !== 'lave') c.heat = o && o.heat || 0;
    this.map.delete(c.k); this.map.set(c.k, c);   // remise en fin : les plus anciennes partent d'abord
    this.changed(c, false);
  }
  ignite(i, j, gen = 0) { const c = this.cell(i, j); if (c.s === 'sec' && c.veg > 0.2) { c.gen = gen; this.set(c, 'feu'); return true; } if (!this.map.size) return false; return false; }
  ev(type, c, p = 1) { this.on(type, c.i * 2 + 1, c.j * 2 + 1, p, c); }
  /* un élément touche une case ; renvoie le nom de la réaction (null si rien) */
  apply(i, j, el, p = 1) {
    const c = this.cell(i, j), s = c.s, back = c.b === 'gele' || c.b === 'metal' || c.b === 'lave' ? c.b : c.b === 'eau' ? 'eau' : c.b; const say = (r, e = r, q = p) => { this.ev(e, c, q); return r; };
    const melt = () => (c.b === 'eau' || c.m === 'glace' ? 'eau' : 'mouille'), wet = { hum: 1 };
    switch (el) {
      case 'F':
        if (s === 'sec') { c.gen = 0; this.set(c, 'feu'); return say('enflamme', 'feu'); }
        if (s === 'mouille') { c.hum -= 0.6 * p; if (c.hum <= 0.05) this.set(c, c.veg > 0 ? 'sec' : 'nu', { hum: 0 }); return say('seche', 'vapeur'); }
        if (s === 'feu') { c.burn += 3; for (const [a, b] of N4) if (this.rnd() < 0.5 * p) this.ignite(i + a, j + b, c.gen + 1); return say('grandit', 'feu'); }
        if (s === 'eau') return say('vapeur');
        if (s === 'gele') { c.solid = 0; this.set(c, melt(), wet); return say('fond', 'vapeur', 0.6); }
        if (s === 'boue') { this.set(c, 'nu', { hum: 0, flag: 'durci' }); return say('durcit', 'vapeur', 0.4); }
        if (s === 'lave') { for (const [a, b] of N4) if (this.rnd() < 0.35 * p) { const n = this.cell(i + a, j + b); if (n.s === 'nu' || n.s === 'brule' || n.s === 'sec') this.set(n, 'lave', { heat: 1 }); } return say('lave+', 'braises'); }
        if (s === 'metal') { c.heat = 1; c.t = 0; this.changed(c); return say('rougi', 'braises'); }
        if (s === 'nu' || s === 'gue') { c.heat = Math.min(1, c.heat + 0.5 * p); c.t = 0; this.changed(c); return null; }
        return null;
      case 'E':
        if (s === 'sec' || s === 'nu') { this.set(c, 'mouille', { hum: 0.7 }); return say('mouille', 'eclabousse'); }
        if (s === 'mouille') { c.hum = 1; c.t = 0; c.flag = 'flaque'; this.changed(c); return say('flaque', 'eclabousse'); }
        if (s === 'feu') { this.set(c, 'mouille', { hum: 0.6, veg: 0.3 }); return say('eteint', 'vapeur'); }
        if (s === 'eau') return say('vague', 'eclabousse');
        if (s === 'gele') { c.solid = Math.min(3, c.solid + 1); c.t = 0; return say('epaissi', 'givre', 0.5); }
        if (s === 'boue') { c.hum = 2; c.t = 0; return say('profonde', 'eclabousse'); }
        if (s === 'lave') { this.set(c, 'nu', { flag: 'roche', heat: 0 }); return say('fige', 'vapeur', 1.5); }
        if (s === 'metal') { c.hum = 1; c.t = 0; return say('conduit', 'eclabousse'); }
        if (s === 'brule') { this.set(c, 'mouille', { hum: 0.6, flag: 'fertile', t: 40 }); return say('fertile', 'eclabousse'); }
        return null;
      case 'T':
        if (s === 'sec') { this.set(c, 'nu', { veg: 0, flag: 'enseveli' }); return say('enseveli', 'poussiere'); }
        if (s === 'mouille') { this.set(c, 'boue', { hum: 1 }); return say('boue', 'boue'); }
        if (s === 'feu') { this.set(c, 'brule', { veg: 0 }); return say('etouffe', 'poussiere'); }
        if (s === 'eau') { this.set(c, 'gue', { solid: 1, hum: 0 }); return say('gue', 'eclabousse'); }
        if (s === 'gele') { c.solid--; if (c.solid > 0) { c.t = 0; return say('fissure', 'bris', 0.5); } this.set(c, melt(), wet); return say('brise', 'bris'); }
        if (s === 'boue') { this.set(c, back === 'eau' ? 'gue' : back === 'gele' ? 'nu' : back, { hum: 0 }); return say('comble', 'poussiere'); }
        if (s === 'lave') { this.set(c, 'nu', { flag: 'roche' }); return say('recouvre', 'poussiere'); }
        if (s === 'metal') { this.set(c, 'nu', { flag: 'enseveli' }); return say('enseveli', 'poussiere'); }
        if (s === 'brule') { this.set(c, back === 'eau' ? 'nu' : back, { veg: c.m === 'herbe' ? 1 : 0 }); return say('remis', 'poussiere'); }
        return null;
      case 'V': {
        const [wx, wz] = this.gust || this.env.wind || [1, 0], di = Math.round(wx), dj = Math.round(wz);
        if (s === 'sec') return say('plie', 'feuilles');
        if (s === 'mouille') { c.hum -= 0.25 * p; if (c.hum <= 0.05) this.set(c, c.veg > 0 ? 'sec' : 'nu', { hum: 0 }); else this.changed(c); return say('seche', 'feuilles', 0.4); }
        if (s === 'feu') { c.burn += 1; for (let q = 1; q < 3; q++) this.ignite(i + di * q, j + dj * q, c.gen + 1); return say('propage', 'braises'); }
        if (s === 'eau') return say('vagues', 'eclabousse', 0.6);
        if (s === 'gele') return say('glisse', 'givre', 0.4);
        if (s === 'boue') { this.set(c, back === 'eau' ? 'eau' : back === 'gele' ? 'gele' : back, { hum: 0, flag: 'croute' }); return say('croute', 'poussiere'); }
        if (s === 'lave') { this.ignite(i + di, j + dj); this.ignite(i + di * 2, j + dj * 2); return say('braises'); }
        if (s === 'brule') return say('cendres');
        return null;
      }
      case 'O':
        if (s === 'sec') { c.gen = 0; this.set(c, 'feu'); return say('enflamme', 'feu'); }
        if (s === 'mouille' || s === 'eau' || s === 'metal') { this.flood(i, j, p); return say('electrifie', 'arc'); }
        if (s === 'feu') { for (const [a, b] of N4) this.ignite(i + a, j + b, c.gen + 1); return say('etincelles'); }
        if (s === 'gele') return say('rebond', 'arc');
        if (s === 'boue') { c.chg = 1; this.flood(i, j, p, 'boue'); return say('paralyse', 'arc'); }
        if (s === 'lave') return say('plasma');
        return null;
      case 'G':
        if (s === 'sec' || s === 'nu' || s === 'gue') { this.set(c, 'gele', { solid: 1 }); return say('givre'); }
        if (s === 'mouille') { this.set(c, 'gele', { solid: 1, flag: 'verglas' }); return say('verglas', 'givre'); }
        if (s === 'feu') { this.set(c, 'mouille', { hum: 0.5, veg: 0.3 }); return say('eteint', 'vapeur'); }
        if (s === 'eau') { this.set(c, 'gele', { solid: 1, flag: 'glace' }); return say('gele', 'givre'); }
        if (s === 'gele') { c.solid = Math.min(3, c.solid + 1); c.t = 0; return say('solide', 'givre', 0.5); }
        if (s === 'boue') { this.set(c, 'nu', { hum: 0, flag: 'durci' }); return say('durcit', 'givre'); }
        if (s === 'lave') { this.set(c, 'nu', { flag: 'obsidienne' }); return say('obsidienne', 'vapeur', 1.5); }
        if (s === 'metal') { c.flag = 'cassant'; c.t = 0; return say('cassant', 'givre'); }
        if (s === 'brule') { this.set(c, 'gele', { solid: 1 }); return say('givre'); }
        return null;
    }
    return null;
  }
  /* charge électrique le long de l'eau, du mouillé et du métal */
  flood(i, j, p = 1, only) {
    const seen = new Set([K(i, j)]), q = [[i, j]], out = [];
    while (q.length && out.length < FLOOD_MAX) {
      const [a, b] = q.shift(), c = this.cell(a, b); c.chg = 1; c.ct = 1.6; c.t = Math.min(c.t, REPAIR - 4); this.changed(c); out.push(c);
      for (const [x, y] of N4) { const k = K(a + x, b + y); if (seen.has(k)) continue; seen.add(k); const s = this.state(a + x, b + y); if (only ? s === only : s === 'eau' || s === 'mouille' || s === 'metal' || s === 'boue') q.push([a + x, b + y]); }
    }
    this.on('charge', i * 2 + 1, j * 2 + 1, p, out); return out;
  }
  /* applique un ou plusieurs éléments à un disque */
  disc(x, z, r, els, p = 1, chance = 1) {
    const n = Math.ceil(r / 2), ci = Math.floor(x / 2), cj = Math.floor(z / 2), got = {}; let q = 0;
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      if ((i * 2) ** 2 + (j * 2) ** 2 > r * r + 1 || (chance < 1 && this.rnd() > chance)) continue;
      for (const e of els) { if (e === 'O' && q++ > 3) continue; const g = this.apply(ci + i, cj + j, e, p); if (g) got[g] = (got[g] || 0) + 1; }
    }
    return got;
  }
  /* dépose un état (lave, boue) sans passer par la matrice */
  put(i, j, s) { const c = this.cell(i, j); if (s === 'lave' && c.s === 'eau') { this.set(c, 'gue', { solid: 1 }); this.ev('vapeur', c); return; } if (s === 'boue' && c.s === 'eau') return; this.set(c, s, { heat: s === 'lave' ? 1 : 0, hum: s === 'boue' ? 1 : 0 }); }
  update(dt) {
    this.acc += dt; while (this.acc >= 0.25) { this.acc -= 0.25; this.step(0.25); }
  }
  step(dt) {
    this.tick++; const rain = this.env.rain || 0, wind = this.env.wind || [0, 0];
    for (const c of [...this.fire]) {
      c.burn -= dt * (1 + rain * 2.5);
      if (c.burn <= 0) { this.set(c, rain > 0.5 && this.rnd() < 0.5 ? 'mouille' : 'brule', { veg: 0, hum: rain > 0.5 ? 0.5 : 0 }); continue; }
      if (c.gen > GEN_MAX || rain > 0.6) continue;
      for (const [a, b] of N4) {
        const n = this.peek(c.i + a, c.j + b), s = n ? n.s : this.base(c.i + a, c.j + b).s; if (s !== 'sec') continue;
        const up = this.env.height ? this.env.height(c.i + a, c.j + b) - this.env.height(c.i, c.j) : 0;
        const pr = 0.024 * (1 + 1.6 * (a * wind[0] + b * wind[1])) * (1 + Math.max(-0.5, Math.min(1, up * 0.5)));
        if (this.rnd() < pr) this.ignite(c.i + a, c.j + b, c.gen + 1);
      }
    }
    for (const c of this.map.values()) {
      if (c.chg > 0) { c.ct = (c.ct || 1) - dt; if (c.ct <= 0) { c.chg = 0; this.changed(c); } }
      if (c.s === 'feu') continue; c.t += dt * (c.flag === 'fertile' ? 2 : 1);
      if (c.s === 'lave' && c.b !== 'lave' && c.t > 14) { this.set(c, 'nu', { flag: 'roche', t: 14 }); continue; }
      if (c.s === 'mouille' && c.b !== 'eau' && !rain && c.t > 45) { this.drop(c); continue; }
      if (c.s === c.b && !c.chg && !c.heat && c.t > 2) { this.drop(c); continue; }
      if (c.t > REPAIR - 20 && c.t - dt <= REPAIR - 20) this.changed(c);
      if (c.t > REPAIR && !(this.env.occupied && this.env.occupied(c.i, c.j))) this.drop(c);
    }
    if (rain > 0.3 && this.fire.size) for (const c of [...this.fire]) if (this.rnd() < rain * 0.12) this.apply(c.i, c.j, 'E');
  }
  clearFar(x, z, d) { for (const c of [...this.map.values()]) if (Math.abs(c.i * 2 - x) > d || Math.abs(c.j * 2 - z) > d) this.drop(c); }
}
export { hash2 };
