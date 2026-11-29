// Accès aux fonctions de l'appareil (version application : PWA installée / APK Android).
// Stockage persistant, base de fichiers audio, plein écran.
// Pour l'aperçu web intégré, tools/build-preview.py remplace ce fichier par device.preview.js (mémoire uniquement).
export const PERSISTENT = true;
export function kvGet(k) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
export function kvSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

const DB = 'closthene-music';
function idb() { return new Promise((res, rej) => { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore('tracks', { keyPath: 'id' }); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
export async function idbAll() { try { const d = await idb(); return await new Promise((res) => { const r = d.transaction('tracks').objectStore('tracks').getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => res([]); }); } catch (e) { return []; } }
export async function idbPut(o) { const d = await idb(); return new Promise((res, rej) => { const tx = d.transaction('tracks', 'readwrite'); tx.objectStore('tracks').put(o); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); }
export async function idbDel(id) { try { const d = await idb(); return new Promise((res) => { const tx = d.transaction('tracks', 'readwrite'); tx.objectStore('tracks').delete(id); tx.oncomplete = res; tx.onerror = res; }); } catch (e) { /* rien */ } }

export async function enterFullscreen() {
  const el = document.documentElement;
  if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
}
export function leaveFullscreen() { try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { /* rien */ } }
