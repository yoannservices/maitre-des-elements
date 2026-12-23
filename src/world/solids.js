/* Obstacles : cylindres et boîtes orientées dans une grille de 8 m. On marche sur le dessus, on bute sur les côtés. */
const C = 8, K = (a, b) => (a + 512) * 1024 + b + 512;
export class Solids {
  constructor() { this.m = new Map(); this.set = new Set(); }
  span(s, f) { const r = s.r || Math.hypot(s.hw, s.hd), a0 = Math.floor((s.x - r) / C), a1 = Math.floor((s.x + r) / C), b0 = Math.floor((s.z - r) / C), b1 = Math.floor((s.z + r) / C); for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) f(K(a, b)); }
  add(s) { if (s.yaw !== undefined) { s.c = Math.cos(s.yaw); s.s = Math.sin(s.yaw); } this.set.add(s); this.span(s, (k) => { let l = this.m.get(k); if (!l) this.m.set(k, l = []); l.push(s); }); return s; }
  remove(s) { if (!this.set.delete(s)) return; this.span(s, (k) => { const l = this.m.get(k), i = l ? l.indexOf(s) : -1; if (i >= 0) l.splice(i, 1); }); }
  near(x, z) { return this.m.get(K(Math.floor(x / C), Math.floor(z / C))) || []; }
  inside(s, x, z, r = 0) { const dx = x - s.x, dz = z - s.z; if (s.r) return dx * dx + dz * dz < (s.r + r) ** 2; return Math.abs(dx * s.c - dz * s.s) < s.hw + r && Math.abs(dx * s.s + dz * s.c) < s.hd + r; }
  /* plus haut dessus sous y + marche */
  floor(x, z, y, step = 0.55) { let h = -1e9; for (const s of this.near(x, z)) if (s.y1 <= y + step && s.y1 > h && this.inside(s, x, z)) h = s.y1; return h; }
  /* pousse un disque hors des obstacles ; renvoie true si touché */
  push(p, r, y, h = 1.7, step = 0.55) {
    let hit = null;
    for (const s of this.near(p.x, p.z)) {
      if (s.ghost || y + step >= s.y1 || y + h < s.y0 || !this.inside(s, p.x, p.z, r)) continue; hit = s; const dx = p.x - s.x, dz = p.z - s.z;
      if (s.r) { const d = Math.hypot(dx, dz) || 0.01, k = (s.r + r) / d; p.x = s.x + dx * k; p.z = s.z + dz * k; }
      else { const u = dx * s.c - dz * s.s, v = dx * s.s + dz * s.c, pu = s.hw + r - Math.abs(u), pv = s.hd + r - Math.abs(v); const U = pu < pv ? u + pu * Math.sign(u || 1) : u, V = pu < pv ? v : v + pv * Math.sign(v || 1); p.x = s.x + U * s.c + V * s.s; p.z = s.z - U * s.s + V * s.c; }
    }
    return hit;
  }
  /* point dans un obstacle ? (tirs) */
  at(x, y, z, r = 0) { for (const s of this.near(x, z)) if (y > s.y0 && y < s.y1 && this.inside(s, x, z, r)) return s; return null; }
}
