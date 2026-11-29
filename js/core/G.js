// Registre global partagé entre les modules (évite les dépendances circulaires).
export const G = {
  three: null,       // { renderer, scene, camera }
  state: null,       // état sérialisable de la partie (sauvegarde)
  settings: null,    // paramètres utilisateur
  world: null,       // monde construit (colliders, lieux, interactables…)
  player: null,
  npcs: [],
  traffic: null,
  vehicles: null,
  ui: null,
  audio: null,
  missions: null,
  dialogue: null,
  jobs: null,
  input: null,
  sky: null,
  mode: 'loading',   // loading | menu | creator | play | dialogue | ui
  paused: false,
  elapsed: 0,
};

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist2 = (ax, az, bx, bz) => { const dx = ax - bx, dz = az - bz; return Math.sqrt(dx * dx + dz * dz); };
export const rand = (a, b) => a + Math.random() * (b - a);
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const fmt = (n) => Math.round(n).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ');
export const angleLerp = (a, b, t) => {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};
export const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
export const fmtTime = (h) => {
  const hh = Math.floor(h) % 24, mm = Math.floor((h % 1) * 60);
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
};
