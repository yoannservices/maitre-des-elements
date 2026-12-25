/* Sauvegarde automatique dans le navigateur. */
const K = 'maitre-elements.v1', O = 'maitre-elements.options';
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const readSave = () => { const s = get(K); return s && s.v === 1 && s.tale ? s : null; };
export const writeSave = (s) => put(K, { v: 1, ...s });
export const wipe = () => { try { localStorage.removeItem(K); } catch { /* stockage coupé */ } };
/* music : ancienne case à cocher, d'avant les volumes séparés */
export const readOpt = () => { const o = get(O) || {}; return { sens: 1, inv: false, calm: false, vol: 0.7, sfx: 0.8, env: 0.8, mus: o.music === false ? 0 : 0.8, ui: 0.8, ...o }; };
export const writeOpt = (o) => put(O, o);
