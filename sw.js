// Service worker CLOSTHENE LIFE — généré par tools/build-sw.py (ne pas modifier à la main).
// Met tout le jeu en cache au premier lancement : il fonctionne ensuite hors ligne.
const VERSION = 'closthene-c3663b8e79';
const FILES = [
"./",
".nojekyll",
"css/style.css",
"fonts/ClashDisplay-600.woff2",
"fonts/ClashDisplay-700.woff2",
"fonts/Satoshi-400.woff2",
"fonts/Satoshi-500.woff2",
"fonts/Satoshi-700.woff2",
"fonts/Satoshi-900.woff2",
"fonts/fonts.css",
"icons/android-fg.png",
"icons/apple-touch-icon.png",
"icons/icon-192.png",
"icons/icon-512.png",
"icons/keyart.jpg",
"icons/maskable-192.png",
"icons/maskable-512.png",
"index.html",
"js/core/G.js",
"js/core/audio.js",
"js/core/input.js",
"js/core/platform.js",
"js/core/state.js",
"js/entities/character.js",
"js/entities/npcs.js",
"js/entities/player.js",
"js/entities/vehicles.js",
"js/main.js",
"js/native/device.js",
"js/native/device.preview.js",
"js/systems/city.js",
"js/systems/dialogues.js",
"js/systems/economy.js",
"js/systems/interact.js",
"js/systems/jobs.js",
"js/systems/life.js",
"js/systems/missions.js",
"js/systems/music.js",
"js/systems/school.js",
"js/systems/social.js",
"js/ui/map.js",
"js/ui/menus.js",
"js/ui/musicapp.js",
"js/ui/phone.js",
"js/ui/ui.js",
"js/world/batcher.js",
"js/world/citybuild.js",
"js/world/sky.js",
"js/world/textures.js",
"js/world/world.js",
"lib/BufferGeometryUtils.js",
"lib/Sky.js",
"lib/three.module.js",
"manifest.json"
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('closthene-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // liens externes (Spotify, Deezer…) : réseau normal
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const cp = r.clone(); caches.open(VERSION).then((c) => c.put('./index.html', cp)); return r; }).catch(() => caches.match('./index.html', { ignoreSearch: true })));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((r) => {
    if (r.ok && r.type === 'basic') { const cp = r.clone(); caches.open(VERSION).then((c) => c.put(req, cp)); }
    return r;
  })));
});
