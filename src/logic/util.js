/* Outils purs (sans Three.js) : nombres, hasard à graine, bruit. */
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const dampA = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
export const hypot2 = (x, z) => Math.sqrt(x * x + z * z);
export const rng = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const hash2 = (i, j, s = 0) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s + 1, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// bruit de valeur lissé, résultat dans [-1, 1]
export function noise2(x, y, s = 0) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash2(i, j, s), hash2(i + 1, j, s), u), lerp(hash2(i, j + 1, s), hash2(i + 1, j + 1, s), u), v) * 2 - 1;
}
export function fbm(x, y, o = 4, s = 0) { let a = 1, f = 1, t = 0, n = 0; for (let i = 0; i < o; i++) { t += a * noise2(x * f, y * f, s + i); n += a; a *= 0.5; f *= 2.03; } return t / n; }
export function ridged(x, y, o = 3, s = 0) { let a = 1, f = 1, t = 0, n = 0; for (let i = 0; i < o; i++) { const v = 1 - Math.abs(noise2(x * f, y * f, s + i)); t += a * v * v; n += a; a *= 0.5; f *= 2.07; } return t / n; }
