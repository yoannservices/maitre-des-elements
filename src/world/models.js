/* Chargement des .glb du dossier models/ : matières converties en lavis (Lambert), géométries fusionnées pour les décors. */
import * as THREE from 'three';
import { loadGLB } from '../../../../assets/glb.js';
const cache = new Map();
export const load = (n) => { if (!cache.has(n)) cache.set(n, loadGLB(new URL('../../models/' + n + '.glb', import.meta.url).href)); return cache.get(n); };
const mats = new Map();
export function lambert(m, o = {}) {
  const k = m.uuid + JSON.stringify(o); if (mats.has(k)) return mats.get(k);
  const l = new THREE.MeshLambertMaterial({ color: m.color, map: m.map || null, vertexColors: m.vertexColors, side: m.side, transparent: false, flatShading: false, ...o }); if (l.map) { l.map.colorSpace = THREE.SRGBColorSpace; } mats.set(k, l); return l;
}
/* décor fixe : une seule géométrie à couleurs de sommets, posée au sol, centrée, haute de h (ou large de w) */
const geos = new Map();
export async function flat(n, { h, w, tint, sink = 0 } = {}) {
  const key = n + '|' + h + '|' + w + '|' + tint; if (geos.has(key)) return geos.get(key);
  const pr = (async () => {
    const root = await load(n), P = [], C = [], I = []; root.updateMatrixWorld(true); const v = new THREE.Vector3(), c = new THREE.Color(), tc = tint !== undefined ? new THREE.Color(tint) : null;
    root.traverse((o) => {
      if (!o.isMesh) return; const g = o.geometry, p = g.attributes.position, uv = g.attributes.uv, m = o.material, img = m.map && m.map.image; let px = null, iw = 0, ih = 0;
      if (img && uv) { const cv = document.createElement('canvas'); iw = cv.width = img.width; ih = cv.height = img.height; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); px = x.getImageData(0, 0, iw, ih).data; }
      const b = P.length / 3; for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z);
        if (px) { const X = Math.min(iw - 1, Math.max(0, Math.floor(uv.getX(i) * iw))), Y = Math.min(ih - 1, Math.max(0, Math.floor(uv.getY(i) * ih))), k = (Y * iw + X) * 4; c.setRGB(px[k] / 255, px[k + 1] / 255, px[k + 2] / 255, THREE.SRGBColorSpace); c.multiply(m.color); } else c.copy(m.color);
        if (tc) c.lerp(tc, 0.55); C.push(c.r, c.g, c.b);
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) I.push(b + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(b + i);
    });
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingBox();
    const b = g.boundingBox, s = h ? h / (b.max.y - b.min.y) : w ? w / Math.max(b.max.x - b.min.x, b.max.z - b.min.z) : 1; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale(s, s, s); if (sink) g.translate(0, -sink, 0);
    g = g.toNonIndexed(); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
  })(); geos.set(key, pr); return pr;
}
export const vmat = new THREE.MeshLambertMaterial({ vertexColors: true }); export const vmat2 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
/* fusion simple de géométries à couleurs : [[geo, matrice, couleur?]] */
export function fuse(list) {
  let n = 0; for (const [g] of list) n += (g.index ? g.index.count : g.attributes.position.count); const P = new Float32Array(n * 3), Q = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0; const v = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color();
  for (const [g, m, col] of list) { const p = g.attributes.position, q = g.attributes.normal, k = g.attributes.color, L = g.index ? g.index.count : p.count; nm.getNormalMatrix(m); if (col !== undefined) c.set(col); for (let i = 0; i < L; i++, o++) { const j = g.index ? g.index.getX(i) : i; v.fromBufferAttribute(p, j).applyMatrix4(m).toArray(P, o * 3); v.fromBufferAttribute(q, j).applyMatrix3(nm).normalize().toArray(Q, o * 3); if (k && col === undefined) { C[o * 3] = k.getX(j); C[o * 3 + 1] = k.getY(j); C[o * 3 + 2] = k.getZ(j); } else { C[o * 3] = c.r; C[o * 3 + 1] = c.g; C[o * 3 + 2] = c.b; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeBoundingSphere(); return g;
}
const M4 = new THREE.Matrix4(), QQ = new THREE.Quaternion(), EE = new THREE.Euler(), SS = new THREE.Vector3(), PP = new THREE.Vector3();
export const mtx = (x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(PP.set(x, y, z), QQ.setFromEuler(EE.set(rx, ry, rz, 'YXZ')), typeof s === 'number' ? SS.set(s, s, s) : SS.set(...s)); export { M4 };
