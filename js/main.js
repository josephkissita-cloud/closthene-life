// CLOSTHÈNE LIFE — My Real Life · Point d'entrée : moteur, chargement, boucle de jeu.
import * as THREE from 'three';
import { G } from './core/G.js';
import { Input } from './core/input.js';
import { Audio } from './core/audio.js';
import { newGameState, autosave, snapshot, loadSettings, storeSettings } from './core/state.js';
import { makeTextures } from './world/textures.js';
import { buildWorld } from './world/world.js';
import { SkySystem } from './world/sky.js';
import { Player, CameraRig } from './entities/player.js';
import { Vehicles } from './entities/vehicles.js';
import { NPCManager } from './entities/npcs.js';
import { Economy } from './systems/economy.js';
import { Life } from './systems/life.js';
import { Missions } from './systems/missions.js';
import { Dialogue } from './systems/dialogues.js';
import { Jobs } from './systems/jobs.js';
import { Interact } from './systems/interact.js';
import { Social } from './systems/social.js';
import { School } from './systems/school.js';
import { City } from './systems/city.js';
import { Music } from './systems/music.js';
import { Platform } from './core/platform.js';
import { UI } from './ui/ui.js';
import { Phone } from './ui/phone.js';
import { WorldMap } from './ui/map.js';
import { Menus } from './ui/menus.js';

const $ = (id) => document.getElementById(id);
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
const isTouch = ('ontouchstart' in window) || matchMedia('(pointer:coarse)').matches;

// qualité par défaut : Moyen sur les téléphones récents (8 cœurs), Bas sinon ; Élevé sur ordinateur
const defQ = isTouch ? ((navigator.hardwareConcurrency || 4) >= 8 ? 'medium' : 'low') : 'high';
G.settings = loadSettings({ quality: defQ, musicVol: 0.55, sfxVol: 0.8, camSens: 1, showFps: false, invertY: false, touch: 'auto', music: true, camView: 'normale', camShake: true, adaptiveRes: true });
if (!['low', 'medium', 'high', 'ultra'].includes(G.settings.quality)) G.settings.quality = defQ;
export const QUALITY = {
  low:    { name: 'Bas', pr: 1, shadow: 0, far: 420, fog: 170, npc: 45, aniso: 1, env: false },
  medium: { name: 'Moyen', pr: 1.5, shadow: 1024, far: 1200, fog: 260, npc: 65, aniso: 4, env: false },
  high:   { name: 'Élevé', pr: 2, shadow: 2048, far: 1200, fog: 320, npc: 80, aniso: 8, env: true },
  ultra:  { name: 'Ultra', pr: 2.5, shadow: 4096, far: 1500, fog: 400, npc: 95, aniso: 16, env: true },
};
G.QUALITY = QUALITY;
G.started = false;

const BOOT_T0 = performance.now();
async function loadStep(p, txt) { $('load-fill').style.width = p + '%'; $('load-text').textContent = txt; await frame(); }

async function boot() {
  const canvas = $('game');
  await loadStep(5, 'Démarrage du moteur 3D…');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: G.settings.quality === 'high' || G.settings.quality === 'ultra' || (!isTouch && G.settings.quality !== 'low'), powerPreference: 'high-performance' });
  } catch (e) {
    $('load-text').textContent = 'WebGL n\'est pas disponible sur cet appareil. Active l\'accélération matérielle du navigateur.'; return;
  }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 1200);
  G.three = { renderer, scene, camera };
  G.state = newGameState({});
  G.audio = new Audio();
  G.input = new Input(canvas);

  await loadStep(15, 'Peinture des murs de Massina…');
  const T = makeTextures(G.settings.quality === 'low' ? 'low' : 'medium'); G.textures = T;
  await loadStep(30, 'Construction des maisons, des rues et du marché…');
  G.world = buildWorld(scene, T, G.settings.quality);
  await loadStep(55, 'Lever du soleil sur Brazzaville…');
  G.sky = new SkySystem(scene, renderer);
  await loadStep(65, 'Réveil des habitants…');
  new Economy();
  G.player = new Player(scene);
  G.cam = new CameraRig(camera);
  G.vehicles = new Vehicles(scene);
  G.npcs = new NPCManager(scene);
  await loadStep(80, 'Préparation des missions…');
  G.ui = new UI();
  G.life = new Life(scene);
  new Missions(scene); new Social(scene); new School(); new City(scene); new Music(); new Dialogue(); new Jobs(); new Interact(); new Phone(); new WorldMap(); new Menus();
  G.game = Game;
  Game.applySettings(true);
  await loadStep(92, 'Compilation des shaders…');
  renderer.compile(scene, camera);
  addEventListener('resize', onResize); onResize();
  // audio au premier geste
  const unlock = () => { G.audio.init(); if (G.settings.music && !G.audio.musicOn) G.audio.startMusic(); };
  addEventListener('pointerdown', unlock, { once: false }); addEventListener('keydown', unlock);
  await loadStep(100, 'Bienvenue à Massina');
  // splash cinématique : au moins 2,4 s, puis fondu
  const wait = 2400 - (performance.now() - BOOT_T0); if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  $('loading').classList.add('fadeout'); setTimeout(() => $('loading').classList.add('hidden'), 600);
  G.menus.showMenu();
  last = performance.now();
  requestAnimationFrame(loop);
}

// résolution adaptative : baisse la définition si le téléphone peine, la remonte s'il est à l'aise
let resT = 0;
function adaptRes() {
  if (!G.settings.adaptiveRes || !G.started || G.mode !== 'play' || document.hidden) { resT = 0; return; }
  resT++; if (resT < 4) return; resT = 0;
  const f = G.fps || 60, old = G.resScale ?? 1;
  if (f < 40 && old > 0.6) G.resScale = +(old - 0.1).toFixed(2);
  else if (f > 56 && old < 1) G.resScale = +Math.min(1, old + 0.05).toFixed(2);
  if (G.resScale !== old) { G.three.renderer.setPixelRatio(Math.max(0.5, (G.basePR || 1) * G.resScale)); onResize(); }
}
// reflets (niveaux Élevé et Ultra) : carte d'environnement du ciel, mise à jour selon l'heure
let pmrem = null, envRT = null, envScene = null, envHour = -9;
function setEnvironment(on) {
  const { renderer, scene } = G.three;
  if (!on) { scene.environment = null; return; }
  if (!pmrem) {
    pmrem = new THREE.PMREMGenerator(renderer);
    envScene = new THREE.Scene();
    const geo = new THREE.SphereGeometry(10, 24, 12);
    envScene.userData.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 bot; uniform vec3 hor; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(hor, top, pow(h, 0.6)) : mix(hor, bot, pow(-h, 0.5)); gl_FragColor = vec4(c, 1.0); }' });
    envScene.add(new THREE.Mesh(geo, envScene.userData.mat));
  }
  envHour = -9; updateEnvironment(true);
}
function updateEnvironment(force = false) {
  const Q = QUALITY[G.settings.quality]; if (!Q?.env || !pmrem) return;
  const h = (G.state?.time ?? 17) % 24; if (!force && Math.abs(h - envHour) < 0.5) return; envHour = h;
  const day = Math.max(0, Math.min(1, Math.sin(((h - 6) / 12.3) * Math.PI) * 1.4)), dusk = Math.max(0, 1 - Math.abs(h - 18.2) / 1.2) + Math.max(0, 1 - Math.abs(h - 6.2) / 1.0);
  const u = envScene.userData.mat.uniforms;
  u.top.value.setRGB(0.05 + 0.3 * day, 0.07 + 0.45 * day, 0.14 + 0.7 * day);
  u.hor.value.setRGB(0.1 + 0.7 * day + 0.5 * dusk, 0.1 + 0.6 * day + 0.2 * dusk, 0.12 + 0.55 * day);
  u.bot.value.setRGB(0.08 + 0.25 * day, 0.06 + 0.18 * day, 0.04 + 0.1 * day);
  envRT?.dispose(); envRT = pmrem.fromScene(envScene, 0.02);
  G.three.scene.environment = envRT.texture; G.three.scene.environmentIntensity = 0.45;
}
G.updateEnvironment = updateEnvironment;

function onResize() {
  const { renderer, camera } = G.three;
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}

// ---------------------------------------------------------------- partie
export const Game = {
  view: 'orbit',
  applySettings(quality = false) {
    const s = G.settings, r = G.three.renderer;
    if (quality) {
      const Q = QUALITY[s.quality] || QUALITY.medium;
      G.basePR = Math.min(devicePixelRatio || 1, Q.pr); G.resScale = 1; r.setPixelRatio(G.basePR); onResize();
      G.sky.setShadowQuality(s.quality);
      G.three.camera.far = Q.far; G.three.camera.updateProjectionMatrix();
      // filtrage anisotrope des textures du monde (sol, murs) : plus net de loin
      const an = Math.min(Q.aniso, r.capabilities.getMaxAnisotropy());
      for (const t of Object.values(G.textures || {})) if (t && t.isTexture) { t.anisotropy = an; t.needsUpdate = true; }
      setEnvironment(Q.env);
    }
    storeSettings(s);
    G.audio.applyVolumes();
    if (s.music) G.audio.startMusic(); else G.audio.stopMusic();
    this.applyTouch();
  },
  applyTouch() {
    const s = G.settings, show = (s.touch === 'on' || (s.touch === 'auto' && isTouch)) && G.started && ['play', 'dialogue', 'ui', 'fade'].includes(G.mode);
    $('touch').classList.toggle('hidden', !show);
    G.input.isTouch = s.touch === 'on' || (s.touch === 'auto' && isTouch);
    document.body.classList.toggle('touch', G.input.isTouch);
  },
  setView(v, app) {
    this.view = v;
    if (v === 'creator') {
      const P = G.player; P.sleeping = false; P.char.setAppearance(app); P.setCarry(null);
      P.teleport(4.6, 29.4, -Math.PI / 2 - 0.35); P.group.position.copy(P.pos); P.group.rotation.set(0, P.heading, 0);
    }
  },
  start(state) {
    G.state = state; G.started = true;
    const P = G.player;
    P.char.setAppearance(state.appearance); P.setCarry(null);
    P.teleport(state.player.x, state.player.z, state.player.h);
    P.sleeping = !!state.flags.asleep; P.knock = 0; P.vel.set(0, 0, 0);
    G.vehicles.readState();
    document.body.classList.remove('driving');
    if (state.player.inVehicle) { const v = G.vehicles.drivables.find((d) => d.id === state.player.inVehicle); if (v && G.vehicles.owned(v)) { v.pos.set(state.player.x, 0, state.player.z); G.vehicles.enter(v); } else state.player.inVehicle = null; }
    G.jobs.active = null; if (G.city) { G.city.riding = null; for (const b of G.city.buses) b.pass = b.pass.filter((p) => (p.n.onBus = false)); } P.seat = null; G.social?.stopAll?.(); G.missions.syncGoat(); G.life.syncCoins(); G.dialogue.close();
    G.cam.snapBehind(P.heading);
    $('menu').classList.add('hidden'); $('creator').classList.add('hidden'); $('hud').classList.remove('hidden');
    G.mode = 'play'; G.paused = false; this.view = 'play';
    this.applyTouch();
    G.audio.init(); if (G.settings.music) G.audio.startMusic();
    G.platform?.enterGame();
    autosave('début');
  },
  newGame(app) {
    this.start(newGameState(app));
    G.ui.chapter('Chapitre 1', 'Ma vie à Massina', 'Brazzaville · 0 FCFA · Une famille · Un quartier');
    setTimeout(() => { if (G.player.sleeping) G.ui.toast('Maman t\'appelle. Appuie sur AGIR (E) pour te lever.', ''); }, 3500);
  },
  load(st) { G.ui.closeModal(); this.start(st); G.ui.toast(`Partie chargée — Jour ${st.day}, ${st.money} FCFA.`, 'good'); },
  resume() { $('menu').classList.add('hidden'); $('hud').classList.remove('hidden'); G.mode = 'play'; G.paused = false; this.view = 'play'; G.cam.first = true; this.applyTouch(); },
};

// ---------------------------------------------------------------- boucle
let last = 0, saveT = 0, fpsAcc = 0, fpsN = 0;
function update(dt) {
  G.elapsed += dt;
  const I = G.input;
  I.update();
  const playing = G.started && this_playing();
  if (playing) {
    // raccourcis globaux
    if (I.consume('escape')) { if (G.phone.isOpen) G.phone.close(); else if (G.map.isOpen) G.map.close(); else if (G.ui.modalOpen) G.ui.closeModal(); else if (G.dialogue.open) G.dialogue.close(); else G.menus.pause(); }
    if (G.mode === 'play') {
      if (I.consume('phone')) G.phone.open(); else if (I.consume('map')) G.map.open(); else if (I.consume('inventory')) G.ui.openInventory();
    }
    if (G.mode === 'play' || G.mode === 'dialogue') {
      if (I.consume('camview')) G.cam.cycleView();
      if (I.consume('recenter')) G.cam.recenter();
    }
    G.dialogue.update(I);
    if (!G.paused) {
      if (G.mode === 'play' || G.mode === 'dialogue') G.life.update(dt);
      G.interact.update(dt, I);
      G.player.update(dt, I, G.cam.yaw);
      G.vehicles.update(dt, I);
      G.npcs.update(dt);
      G.city.update(dt);
      G.music.update(dt);
      G.social.update(dt);
      G.school.update?.(dt);
      G.missions.update(dt);
      G.jobs.update(dt);
    }
    G.cam.update(dt, G.mode === 'play' || G.mode === 'dialogue' ? I : { camDX: 0, camDY: 0, zoom: 0 }, G.player);
    G.ui.update(dt);
    saveT += dt; if (saveT > 45) { saveT = 0; autosave('auto'); }
    G.audio.updateAmbience(dt, G.state.time % 24, G.state.weather === 'pluie');
  } else {
    // menu : la ville vit en arrière-plan
    G.state.time = 17.4 + Math.sin(G.elapsed * 0.02) * 0.3;
    G.vehicles.update(dt, { move: { x: 0, y: 0 }, consume: () => false });
    G.npcs.update(dt);
    G.city.update(dt);
    G.music.update(dt);
    const cam = G.three.camera;
    if (Game.view === 'creator') {
      const P = G.player; P.char.animate(dt, 0, false, 'idle');
      const a = P.heading; cam.position.set(P.pos.x + Math.sin(a) * 3.0, 1.55, P.pos.z + Math.cos(a) * 3.0); cam.lookAt(P.pos.x, 1.05, P.pos.z);
    } else {
      const t = G.elapsed * 0.05; cam.position.set(12 + Math.sin(t) * 38, 17, 22 + Math.cos(t) * 38); cam.lookAt(10, 2, 18);
    }
  }
  G.sky.update(dt, G.state.time % 24, G.state.weather, G.player.pos);
  updateEnvironment();
  I.endFrame();
}
function this_playing() { return ['play', 'dialogue', 'ui', 'fade'].includes(G.mode); }

function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  fpsAcc += dt; fpsN++; if (fpsAcc > 0.5) { G.fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; adaptRes(); }
  try { update(dt); } catch (e) { console.error(e); }
  G.three.renderer.render(G.three.scene, G.three.camera);
  requestAnimationFrame(loop);
}

// ---------------------------------------------------------------- hooks de test
window.advanceTime = (ms) => { const n = Math.max(1, Math.round(ms / (1000 / 60))); for (let i = 0; i < n; i++) update(1 / 60); G.three.renderer.render(G.three.scene, G.three.camera); };
window.render_game_to_text = () => {
  const s = G.state, P = G.player;
  if (!s || !P) return JSON.stringify({ mode: G.mode });
  return JSON.stringify({
    note: 'Coordonnées : x = est, z = sud (−z en haut de la carte), mètres',
    mode: G.mode, started: G.started, paused: G.paused,
    player: { x: +P.pos.x.toFixed(1), z: +P.pos.z.toFixed(1), heading: +P.heading.toFixed(2), sleeping: P.sleeping, inside: P.inside, running: P.running, carrying: P.carrying },
    driving: !!G.vehicles.driving, bus: G.city.riding ? { x: +G.city.riding.x.toFixed(1), state: G.city.riding.state } : null, seated: !!P.seat, moto: { x: +G.vehicles.moto.pos.x.toFixed(1), z: +G.vehicles.moto.pos.z.toFixed(1), ...s.vehicles.moto }, veh: G.vehicles.driving ? { ...G.vehicles.st(G.vehicles.driving), id: G.vehicles.driving.id, x: +G.vehicles.driving.pos.x.toFixed(1), z: +G.vehicles.driving.pos.z.toFixed(1), h: +G.vehicles.driving.heading.toFixed(2), kmh: Math.round(G.vehicles.driving.speed * 3.6) } : null,
    money: s.money, day: s.day, time: +(s.time % 24).toFixed(2), weather: s.weather,
    needs: Object.fromEntries(Object.entries(s.needs).map(([k, v]) => [k, Math.round(v)])),
    mission: G.missions.hud(), target: G.missions.currentTarget, job: G.jobs.active && { id: G.jobs.active.id, target: G.jobs.target() },
    prompt: G.interact.cur?.label || null, dialogue: G.dialogue.open ? { name: G.dialogue.nameEl.textContent, text: G.dialogue.textEl.textContent, choices: G.dialogue.choices.map((c) => c.t) } : null,
    inventory: s.inventory, side: s.missions.side, lastToast: G.ui.lastToast,
    music: G.music ? { on: !!s.music?.on, station: s.music?.station, out: s.music?.out, vol: s.music?.vol, track: G.music.cur ? G.music.cur.title + ' — ' + G.music.cur.artist : null, paused: G.music.paused } : null,
    gfx: { quality: G.settings.quality, pr: +G.three.renderer.getPixelRatio().toFixed(2), resScale: G.resScale, fps: Math.round(G.fps || 0) },
  });
};
window.__G = G;
// sauvegarde automatique quand on quitte ou met l'application en arrière-plan
const saveNow = () => { if (G.started && G.state) autosave('pause'); };
addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => { if (document.hidden) { saveNow(); if (G.started && G.mode === 'play') G.menus?.pause?.(); } });
new Platform();

boot();
