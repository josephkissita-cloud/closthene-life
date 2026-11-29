// État de la partie + système de sauvegarde.
// La sauvegarde est automatique (toutes les 45 s et à chaque événement clé) dans un emplacement
// de session, et peut être exportée/importée sous forme de code ou de fichier .json.
import { G } from './G.js';

export const SAVE_VERSION = 1;

export const DEFAULT_APPEARANCE = {
  skin: 2, hair: 'court', hairColor: 0, beard: 'aucune',
  top: 'tshirt', topColor: '#2f6fb3', pants: '#2b2f3a', shoes: '#e8e2d6',
  hat: null, glasses: false, watch: false,
};

export function newGameState(appearance) {
  return {
    v: SAVE_VERSION,
    created: Date.now(),
    appearance: { ...DEFAULT_APPEARANCE, ...appearance },
    player: { x: 24.3, z: 25.6, h: Math.PI, inVehicle: null },
    money: 0,
    day: 1,
    time: 6.05,
    weather: 'clair',
    weatherTimer: 3,
    needs: { faim: 62, soif: 55, energie: 88, hygiene: 45, sante: 100 },
    stats: { education: 10, force: 10, charisme: 10, reputation: 0, earned: 0, spent: 0, distance: 0, jobsDone: 0, creditSold: 0 },
    inventory: { },
    wardrobe: { tops: [{ top: 'tshirt', color: '#2f6fb3' }, { top: 'tshirt', color: '#c23b2a' }], hats: [], glasses: false, watch: false },
    transactions: [],
    messages: [{ from: 'Maman', text: 'Closthène, lève-toi mon fils, le soleil est déjà dehors.', day: 1, time: 6.0 }],
    flags: { asleep: true },
    rel: { },
    missions: { main: 'ch1_m1', step: 0, data: {}, done: [], side: {} },
    jobs: { cooldowns: {} },
    vehicles: { moto: { owned: false, borrowed: false, x: 9.5, z: 22.5, h: Math.PI / 2, fuel: 35, cond: 92 }, cars: [] },
    social: {}, school: {}, city: {}, music: {},
    meals: { },
    coins: [],
    coinsDay: 0,
    gps: null,
  };
}

let sessionSlot = null; // sauvegarde automatique de la session

export function snapshot() {
  const s = G.state;
  if (!s) return null;
  if (G.player) {
    s.player.x = +G.player.pos.x.toFixed(2); s.player.z = +G.player.pos.z.toFixed(2); s.player.h = +G.player.heading.toFixed(3);
  }
  G.vehicles?.writeState?.();
  return JSON.stringify(s);
}

export function autosave(reason = '') {
  const json = snapshot();
  if (!json) return;
  sessionSlot = { json, at: Date.now(), reason };
  // sauvegarde persistante (application installée, PWA, APK) : survit à la fermeture du jeu
  try { localStorage.setItem(LS_KEY, JSON.stringify(sessionSlot)); } catch (e) { /* stockage indisponible : la session reste en mémoire */ }
  G.ui?.flashSave?.();
}
const LS_KEY = 'closthene-life-save-v1';
function lsSlot() { try { const r = localStorage.getItem(LS_KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
export function hasSessionSave() { return !!(sessionSlot || lsSlot()); }
export function sessionSave() { const s = sessionSlot || lsSlot(); if (!s) return null; try { return validate(JSON.parse(s.json)); } catch (e) { return null; } }
export function saveInfo() { const s = sessionSlot || lsSlot(); return s ? { at: s.at, reason: s.reason } : null; }
export function loadSettings(def) { try { return { ...def, ...JSON.parse(localStorage.getItem('closthene-life-settings') || '{}') }; } catch (e) { return def; } }
export function storeSettings(s) { try { localStorage.setItem('closthene-life-settings', JSON.stringify(s)); } catch (e) {} }

export function toCode() {
  const json = snapshot() || (sessionSlot && sessionSlot.json);
  if (!json) return '';
  return 'CL1-' + btoa(unescape(encodeURIComponent(json)));
}
export function fromCode(code) {
  code = (code || '').trim();
  if (code.startsWith('CL1-')) code = code.slice(4);
  let obj;
  try { obj = JSON.parse(decodeURIComponent(escape(atob(code)))); }
  catch (e) { try { obj = JSON.parse(code); } catch (e2) { return null; } }
  return validate(obj);
}
export function validate(obj) {
  if (!obj || typeof obj !== 'object' || !obj.player || !obj.needs || typeof obj.money !== 'number') return null;
  const base = newGameState(obj.appearance || {});
  // fusion douce pour compatibilité ascendante
  for (const k of Object.keys(base)) if (obj[k] === undefined) obj[k] = base[k];
  for (const k of ['needs', 'stats', 'missions', 'jobs', 'vehicles', 'wardrobe', 'social', 'school', 'city', 'music']) obj[k] = { ...base[k], ...obj[k] };
  return obj;
}

export function downloadSave() {
  const json = snapshot();
  if (!json) return false;
  try {
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `closthene-life-jour${G.state.day}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    return true;
  } catch (e) { return false; }
}
