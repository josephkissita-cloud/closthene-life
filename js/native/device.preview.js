// Version aperçu web intégré : pas de stockage persistant ni de plein écran (interdits dans l'aperçu).
// La partie reste en mémoire pendant la session ; utiliser le code de sauvegarde pour la garder.
export const PERSISTENT = false;
const mem = new Map();
export function kvGet(k) { return mem.has(k) ? JSON.parse(mem.get(k)) : null; }
export function kvSet(k, v) { mem.set(k, JSON.stringify(v)); return true; }
export async function idbAll() { return []; }
export async function idbPut() { throw new Error('stockage indisponible dans l\'aperçu'); }
export async function idbDel() {}
export async function enterFullscreen() {}
export function leaveFullscreen() {}
