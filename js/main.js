// CLOSTHÈNE LIFE — My Real Life · Point d'entrée : moteur, chargement, boucle de jeu.
import * as THREE from 'three';
import { G } from './core/G.js';
import { Input } from './core/input.js';
import { Audio } from './core/audio.js';
import { newGameState, autosave, snapshot } from './core/state.js';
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
import { UI } from './ui/ui.js';
import { Phone } from './ui/phone.js';
import { WorldMap } from './ui/map.js';
import { Menus } from './ui/menus.js';

const $ = (id) => document.getElementById(id);
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
const isTouch = ('ontouchstart' in window) || matchMedia('(pointer:coarse)').matches;

G.settings = { quality: isTouch ? 'low' : 'medium', musicVol: 0.45, sfxVol: 0.8, camSens: 1, showFps: false, invertY: false, touch: 'auto', music: true, camView: 'normale', camShake: true };
G.started = false;

async function loadStep(p, txt) { $('load-fill').style.width = p + '%'; $('load-text').textContent = txt; await frame(); }

async function boot() {
  const canvas = $('game');
  await loadStep(5, 'Démarrage du moteur 3D…');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: G.settings.quality !== 'low', powerPreference: 'high-performance' });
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
  const T = makeTextures(G.settings.quality);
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
  new Missions(scene); new Social(scene); new School(); new City(scene); new Dialogue(); new Jobs(); new Interact(); new Phone(); new WorldMap(); new Menus();
  G.game = Game;
  Game.applySettings(true);
  await loadStep(92, 'Compilation des shaders…');
  renderer.compile(scene, camera);
  addEventListener('resize', onResize); onResize();
  // audio au premier geste
  const unlock = () => { G.audio.init(); if (G.settings.music && G.started) G.audio.startMusic(); };
  addEventListener('pointerdown', unlock, { once: false }); addEventListener('keydown', unlock);
  await loadStep(100, 'Bienvenue à Massina');
  $('loading').classList.add('hidden');
  G.menus.showMenu();
  last = performance.now();
  requestAnimationFrame(loop);
}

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
      const pr = { low: 1, medium: Math.min(devicePixelRatio, 1.5), high: Math.min(devicePixelRatio, 2) }[s.quality];
      r.setPixelRatio(pr); onResize();
      G.sky.setShadowQuality(s.quality);
      G.three.camera.far = s.quality === 'low' ? 420 : 1200; G.three.camera.updateProjectionMatrix();
    }
    G.audio.applyVolumes();
    if (G.started) { if (s.music) G.audio.startMusic(); else G.audio.stopMusic(); }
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
    const cam = G.three.camera;
    if (Game.view === 'creator') {
      const P = G.player; P.char.animate(dt, 0, false, 'idle');
      const a = P.heading; cam.position.set(P.pos.x + Math.sin(a) * 3.0, 1.55, P.pos.z + Math.cos(a) * 3.0); cam.lookAt(P.pos.x, 1.05, P.pos.z);
    } else {
      const t = G.elapsed * 0.05; cam.position.set(12 + Math.sin(t) * 38, 17, 22 + Math.cos(t) * 38); cam.lookAt(10, 2, 18);
    }
  }
  G.sky.update(dt, G.state.time % 24, G.state.weather, G.player.pos);
  I.endFrame();
}
function this_playing() { return ['play', 'dialogue', 'ui', 'fade'].includes(G.mode); }

function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  fpsAcc += dt; fpsN++; if (fpsAcc > 0.5) { G.fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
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
  });
};
window.__G = G;

boot();
