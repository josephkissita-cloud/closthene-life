// Véhicules : modèles procéduraux, circulation IA sur l'avenue, moto et voitures conduisibles
// (direction, accélérateur, frein / marche arrière, frein à main, klaxon, phares, clignotants, dégâts, essence).
import * as THREE from 'three';
import { Batcher, boxGeo } from '../world/batcher.js';
import { G, clamp, lerp, rand, pick, fmt } from '../core/G.js';
import { resolveCircle } from '../world/world.js';
import { Character } from './character.js';

const VM = {
  paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.4 }),
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
  glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.8 }),
  glassD: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.28, depthWrite: false }),
  light: new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xfff0c0, emissiveIntensity: 0.2 }),
};
const wheel = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12); wheel.rotateZ(Math.PI / 2);
const wheelS = new THREE.CylinderGeometry(0.3, 0.3, 0.1, 12); wheelS.rotateZ(Math.PI / 2);

export function buildCar(type = 'car', color = 0xc0c0c0) {
  const g = new THREE.Group(), B = new Batcher();
  let L = 4.2, W = 1.8, H = 1.45;
  if (type === 'taxi') { color = 0x1f9a4a; }
  if (type === 'bus') { L = 7.2; W = 2.2; H = 2.6; }
  if (type === 'truck') { L = 6.5; W = 2.3; H = 2.9; }
  const add = (geo, m, x, y, z, c, rx = 0) => B.add(geo, m, x, y, z, rx, 0, 0, c);
  if (type === 'car' || type === 'taxi') {
    add(boxGeo(W, 0.62, L, 0), VM.paint, 0, 0.66, 0, color);
    add(boxGeo(W - 0.12, 0.56, 2.1, 0), VM.paint, 0, 1.24, -0.25, type === 'taxi' ? 0xf4f4f4 : color);
    add(boxGeo(W - 0.08, 0.44, 0.06, 0), VM.glass, 0, 1.24, 0.82, 0x1a2430, -0.35);
    add(boxGeo(W - 0.08, 0.44, 0.06, 0), VM.glass, 0, 1.24, -1.32, 0x1a2430, 0.35);
    add(boxGeo(W - 0.06, 0.4, 1.9, 0), VM.glass, 0, 1.26, -0.25, 0x1a2430);
    if (type === 'taxi') add(boxGeo(0.5, 0.16, 0.25, 0), VM.matte, 0, 1.6, -0.25, 0xf2c14e);
  } else if (type === 'bus') {
    add(boxGeo(W, 2.1, L, 0), VM.paint, 0, 1.4, 0, 0xf2f2f2);
    add(boxGeo(W + 0.02, 0.35, L + 0.02, 0), VM.paint, 0, 0.9, 0, 0x1f9a4a);
    add(boxGeo(W + 0.03, 0.7, L - 1.2, 0), VM.glass, 0, 1.85, -0.4, 0x1a2430);
    add(boxGeo(W - 0.1, 0.9, 0.06, 0), VM.glass, 0, 1.8, L / 2, 0x1a2430);
  } else if (type === 'truck') {
    add(boxGeo(W, 1.9, 1.9, 0), VM.paint, 0, 1.45, L / 2 - 0.95, color);
    add(boxGeo(W - 0.1, 0.7, 0.06, 0), VM.glass, 0, 1.9, L / 2, 0x1a2430);
    add(boxGeo(W, 2.2, L - 2.2, 0), VM.matte, 0, 1.65, -1.05, 0xb8a888);
  }
  // phares / feux
  add(boxGeo(0.3, 0.14, 0.04, 0), VM.light, -W / 2 + 0.3, 0.75, L / 2 + 0.01, 0xffffff);
  add(boxGeo(0.3, 0.14, 0.04, 0), VM.light, W / 2 - 0.3, 0.75, L / 2 + 0.01, 0xffffff);
  add(boxGeo(0.3, 0.12, 0.04, 0), VM.matte, -W / 2 + 0.3, 0.75, -L / 2 - 0.01, 0xc02020);
  add(boxGeo(0.3, 0.12, 0.04, 0), VM.matte, W / 2 - 0.3, 0.75, -L / 2 - 0.01, 0xc02020);
  const wz = L / 2 - 0.85;
  for (const [x, z] of [[-W / 2 + 0.1, wz], [W / 2 - 0.1, wz], [-W / 2 + 0.1, -wz], [W / 2 - 0.1, -wz]]) add(wheel, VM.matte, x, 0.34, z, 0x151515);
  B.build(g, { cast: true, receive: false });
  g.userData = { L, W, type };
  return g;
}
export function buildMoto(color = 0xc02020) {
  const g = new THREE.Group(), B = new Batcher();
  const add = (geo, m, x, y, z, c, rx = 0) => B.add(geo, m, x, y, z, rx, 0, 0, c);
  add(wheelS, VM.matte, 0, 0.3, 0.68, 0x151515); add(wheelS, VM.matte, 0, 0.3, -0.62, 0x151515);
  add(boxGeo(0.28, 0.32, 0.9, 0), VM.paint, 0, 0.62, 0.05, color);
  add(boxGeo(0.3, 0.12, 0.7, 0), VM.matte, 0, 0.84, -0.25, 0x1a1a1a);
  add(boxGeo(0.06, 0.6, 0.06, 0), VM.matte, 0, 0.75, 0.62, 0x777777, -0.35);
  add(boxGeo(0.7, 0.04, 0.04, 0), VM.matte, 0, 1.05, 0.5, 0x222222);
  add(boxGeo(0.18, 0.14, 0.1, 0), VM.light, 0, 0.92, 0.72, 0xffffff);
  add(boxGeo(0.12, 0.12, 0.5, 0), VM.matte, 0.16, 0.38, -0.3, 0x9a9a9a);
  B.build(g, { cast: true, receive: false });
  g.userData = { L: 1.8, W: 0.7, type: 'moto' };
  return g;
}

// ---------------------------------------------------------------- véhicules conduisibles
// Modèles de voitures (fictifs, génériques) proposés au parking d'occasion de Mfilou.
export const CAR_MODELS = {
  citadine: { name: 'Citadine d\'occasion', L: 3.8, W: 1.7, H: 1.4, price: 650000, maxS: 21, acc: 4.6, wb: 2.4, tank: 40 },
  berline: { name: 'Berline d\'occasion', L: 4.4, W: 1.8, H: 1.45, price: 1200000, maxS: 25, acc: 5.2, wb: 2.7, tank: 50 },
  taxi: { name: 'Taxi vert et blanc (occasion)', L: 4.2, W: 1.75, H: 1.45, price: 1800000, maxS: 23, acc: 5.0, wb: 2.6, tank: 45 },
  pickup: { name: 'Pick-up d\'occasion', L: 5.0, W: 1.9, H: 1.75, price: 2500000, maxS: 21, acc: 4.2, wb: 3.0, tank: 70 },
  suv: { name: '4x4 d\'occasion', L: 4.6, W: 1.9, H: 1.8, price: 3800000, maxS: 24, acc: 5.0, wb: 2.8, tank: 70 },
};
const LOT = [['citadine', 0xb8b8b8], ['berline', 0x2a3a5a], ['taxi', 0x1f9a4a], ['pickup', 0xe8e8e8], ['suv', 0x4a1e1e]];
const wheelC = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14); wheelC.rotateZ(Math.PI / 2);
const hubC = new THREE.CylinderGeometry(0.2, 0.2, 0.28, 8); hubC.rotateZ(Math.PI / 2);

// Voiture conduisible : carrosserie fusionnée + roues, volant, feux et clignotants animés.
export function buildDrivableCar(model, color) {
  const M = CAR_MODELS[model], g = new THREE.Group(), body = new THREE.Group(), B = new Batcher();
  g.add(body);
  const { L, W, H } = M;
  const add = (geo, m, x, y, z, c, rx = 0) => B.add(geo, m, x, y, z, rx, 0, 0, c);
  const roofC = model === 'taxi' ? 0xf4f4f4 : color;
  add(boxGeo(W, 0.6, L, 0), VM.paint, 0, 0.68, 0, color);
  if (model === 'pickup') {
    add(boxGeo(W - 0.1, 0.62, 1.7, 0), VM.paint, 0, 1.28, 0.55, roofC);
    add(boxGeo(W - 0.06, 0.46, 0.06, 0), VM.glassD, 0, 1.3, 1.42, 0x1a2430, -0.3);
    add(boxGeo(W, 0.45, 0.08, 0), VM.paint, 0, 1.2, -L / 2 + 0.04, color);
    for (const s of [-1, 1]) add(boxGeo(0.08, 0.45, 2.0, 0), VM.paint, s * (W / 2 - 0.04), 1.2, -1.2, color);
  } else {
    const cab = model === 'suv' ? 2.5 : L * 0.5, h2 = model === 'suv' ? 0.82 : 0.7;
    add(boxGeo(W - 0.12, h2, cab, 0), VM.paint, 0, 0.98 + h2 / 2, -0.2, roofC);
    add(boxGeo(W - 0.08, h2 - 0.12, 0.06, 0), VM.glassD, 0, 0.98 + h2 / 2, cab / 2 - 0.18, 0x1a2430, -0.35);
    add(boxGeo(W - 0.08, h2 - 0.12, 0.06, 0), VM.glassD, 0, 0.98 + h2 / 2, -cab / 2 - 0.22, 0x1a2430, 0.35);
    for (const s of [-1, 1]) add(boxGeo(0.04, h2 - 0.16, cab - 0.4, 0), VM.glassD, s * (W / 2 - 0.05), 0.98 + h2 / 2, -0.2, 0x1a2430);
    if (model === 'taxi') add(boxGeo(0.55, 0.16, 0.26, 0), VM.matte, 0, 1.76, -0.2, 0xf2c14e);
  }
  // pare-chocs, intérieur (tableau de bord, sièges)
  add(boxGeo(W + 0.04, 0.18, 0.12, 0), VM.matte, 0, 0.46, L / 2 + 0.02, 0x222222);
  add(boxGeo(W + 0.04, 0.18, 0.12, 0), VM.matte, 0, 0.46, -L / 2 - 0.02, 0x222222);
  add(boxGeo(W - 0.2, 0.22, 0.4, 0), VM.matte, 0, 1.08, 0.85, 0x1c1c1c);
  for (const s of [-1, 1]) add(boxGeo(0.55, 0.5, 0.12, 0), VM.matte, s * 0.42, 1.2, -0.25, 0x3a3226);
  B.build(body, { cast: true, receive: false });
  // feux (matériaux propres à cette voiture pour pouvoir les allumer)
  const head = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0c0, emissiveIntensity: 0.1 });
  const tail = new THREE.MeshStandardMaterial({ color: 0x801010, emissive: 0xff2020, emissiveIntensity: 0.1 });
  const indL = new THREE.MeshStandardMaterial({ color: 0x8a5a10, emissive: 0xff9a20, emissiveIntensity: 0 });
  const indR = indL.clone();
  const mk = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); body.add(m); return m; };
  const lg = new THREE.BoxGeometry(0.32, 0.14, 0.04), ig = new THREE.BoxGeometry(0.12, 0.1, 0.05);
  for (const s of [-1, 1]) { mk(lg, head, s * (W / 2 - 0.3), 0.78, L / 2 + 0.01); mk(lg, tail, s * (W / 2 - 0.3), 0.78, -L / 2 - 0.01); }
  // clignotants : gauche = +x (volant à gauche), droite = −x
  mk(ig, indL, W / 2 - 0.06, 0.78, L / 2 + 0.02); mk(ig, indL, W / 2 - 0.06, 0.78, -L / 2 - 0.02);
  mk(ig, indR, -W / 2 + 0.06, 0.78, L / 2 + 0.02); mk(ig, indR, -W / 2 + 0.06, 0.78, -L / 2 - 0.02);
  // volant (côté gauche, comme au Congo)
  const sw = new THREE.Group(); sw.position.set(0.4, 1.18, 0.62); sw.rotation.x = -1.1; body.add(sw);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 6, 16), VM.matte); sw.add(ring);
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.02), VM.matte); sw.add(spoke);
  // roues
  const wz = M.wb / 2, wheels = [], steerers = [];
  const wm = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 }), hm = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 0.4, metalness: 0.6 });
  for (const [x, z, front] of [[W / 2 - 0.12, wz, 1], [-W / 2 + 0.12, wz, 1], [W / 2 - 0.12, -wz, 0], [-W / 2 + 0.12, -wz, 0]]) {
    const pivot = new THREE.Group(); pivot.position.set(x, 0.36, z); g.add(pivot);
    const w = new THREE.Mesh(wheelC, wm); w.castShadow = true; pivot.add(w); w.add(new THREE.Mesh(hubC, hm));
    wheels.push(w); if (front) steerers.push(pivot);
  }
  g.userData = { L, W, type: model, body, wheels, steerers, sw, head, tail, indL, indR };
  return g;
}

export class Vehicles {
  constructor(scene) {
    this.scene = scene; this.list = []; this.driving = null; this.honkT = 0; this.drivables = [];
    const types = ['taxi', 'taxi', 'taxi', 'car', 'car', 'bus', 'truck', 'taxi', 'car', 'moto', 'moto', 'taxi', 'car', 'moto', 'taxi', 'car', 'car', 'taxi', 'truck', 'car', 'moto', 'taxi'];
    const colors = [0xc0c0c0, 0x2a2a2a, 0xa02020, 0x204080, 0xf0f0f0, 0x806040];
    types.forEach((t, i) => {
      const lane = i % 2 ? 1 : -1;
      const mesh = t === 'moto' ? buildMoto(pick([0xc02020, 0x2050a0, 0x222222])) : buildCar(t, pick(colors));
      scene.add(mesh);
      let rider = null;
      if (t === 'moto') { rider = new Character({ skin: 3 + (i % 3), topColor: pick(['#d04a2a', '#2a7ad0', '#f2c14e', '#3aa060']), pants: '#2b2f3a', hat: '#1a1a1a' }); mesh.add(rider.group); rider.group.position.set(0, 0.05, -0.15); rider.animate(0, 0, false, 'ride'); }
      const v = { mesh, type: t, lane, x: -140 + (i / types.length) * 610 + rand(-5, 5), z: lane * 2.4, speed: 0, cruise: t === 'bus' || t === 'truck' ? rand(7, 9) : t === 'moto' ? rand(10, 13) : rand(9, 12), L: mesh.userData.L, W: mesh.userData.W, blocked: 0, rider };
      mesh.rotation.y = lane > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.list.push(v);
    });
    // Moto de Junior (conduisible)
    const ms = G.state.vehicles.moto;
    this.moto = { id: 'moto', kind: 'moto', label: 'Moto de Junior', mesh: buildMoto(0x2050a0), pos: new THREE.Vector3(ms.x, 0, ms.z), heading: ms.h, speed: 0, lean: 0, steer: 0, L: 1.8, W: 0.7, maxS: 15, acc: 7, wb: 1.3, eat: 0.012 };
    scene.add(this.moto.mesh);
    this.drivables.push(this.moto);
    // voiture de Papa + voitures du parking d'occasion
    this.papaCar = this._mkCar('papa', 'berline', 0x8a8f96, 'Voiture de Papa');
    const lot = G.world.spots.lotCars || [];
    this.lotCars = LOT.map(([model, color], i) => { const c = this._mkCar('lot' + i, model, color, CAR_MODELS[model].name); c.slot = lot[i]; c.price = CAR_MODELS[model].price; return c; });
    this.ownCars = [];
    // phare unique (sur le véhicule conduit)
    this.beam = new THREE.SpotLight(0xfff2d0, 0, 38, 0.55, 0.5, 1.2); this.beam.castShadow = false; this.beamT = new THREE.Object3D();
    this.blink = 0;
    this.readState(true);
  }
  _mkCar(id, model, color, label) {
    const mesh = buildDrivableCar(model, color); this.scene.add(mesh);
    const M = CAR_MODELS[model];
    const c = { id, kind: 'car', model, color, label, mesh, pos: new THREE.Vector3(), heading: 0, speed: 0, steer: 0, roll: 0, pitch: 0, L: M.L, W: M.W, maxS: M.maxS, acc: M.acc, wb: M.wb, eat: 0.25 / M.tank, lights: false, ind: 0 };
    this.drivables.push(c); return c;
  }
  // état persistant de chaque véhicule (essence / état / position)
  st(v) {
    const V = G.state.vehicles;
    if (v.kind === 'moto') return V.moto;
    if (v.id === 'papa') return (V.papa ??= { x: 4.3, z: 23.5, h: Math.PI, fuel: 60, cond: 85, lent: false });
    if (v.own) return v.own;
    V.lot ??= {}; return (V.lot[v.id] ??= { fuel: 25, cond: 80 });
  }
  owned(v) {
    const s = this.st(v);
    if (v.kind === 'moto') return s.borrowed || s.owned;
    if (v.id === 'papa') return s.lent;
    if (v.own) return true;
    return !!G.state.vehicles.testDrive && G.state.vehicles.testDrive === v.id;
  }
  _place(v) {
    v.mesh.position.set(v.pos.x, 0, v.pos.z);
    if (v.kind === 'moto') v.mesh.rotation.set(0, v.heading, v.lean || 0);
    else { v.mesh.rotation.set(0, v.heading, 0); const b = v.mesh.userData.body; b.rotation.set(v.pitch || 0, 0, v.roll || 0); }
  }
  _placeMoto() { this._place(this.moto); }
  writeState() {
    const ms = G.state.vehicles.moto, m = this.moto; ms.x = +m.pos.x.toFixed(2); ms.z = +m.pos.z.toFixed(2); ms.h = +m.heading.toFixed(3);
    const V = G.state.vehicles, p = this.st(this.papaCar); p.x = +this.papaCar.pos.x.toFixed(2); p.z = +this.papaCar.pos.z.toFixed(2); p.h = +this.papaCar.heading.toFixed(3);
    for (const c of this.ownCars) { c.own.x = +c.pos.x.toFixed(2); c.own.z = +c.pos.z.toFixed(2); c.own.h = +c.heading.toFixed(3); }
  }
  readState(first) {
    const V = G.state.vehicles, ms = V.moto;
    this.moto.pos.set(ms.x, 0, ms.z); this.moto.heading = ms.h; this.moto.speed = 0; this.driving = null; this._place(this.moto);
    const p = this.st(this.papaCar); this.papaCar.pos.set(p.x, 0, p.z); this.papaCar.heading = p.h; this._place(this.papaCar);
    V.sold ??= []; V.cars ??= []; V.testDrive = null;
    for (const c of this.lotCars) { const sold = V.sold.includes(c.id); c.mesh.visible = !sold; c.gone = sold; if (c.slot) { c.pos.set(c.slot.x, 0, c.slot.z); c.heading = c.slot.h; } this._place(c); }
    // voitures achetées
    for (const c of this.ownCars) { this.scene.remove(c.mesh); this.drivables = this.drivables.filter((d) => d !== c); }
    this.ownCars = V.cars.map((o) => { const c = this._mkCar(o.id, o.model, o.color, CAR_MODELS[o.model].name + ' (à toi)'); c.own = o; c.pos.set(o.x, 0, o.z); c.heading = o.h; this._place(c); return c; });
    this.drivables.forEach((d) => { d.speed = 0; d.lights = false; d.ind = 0; });
  }
  vehicleAt(p, r = 2.6) {
    let best = null, bd = r;
    for (const v of this.drivables) { if (v.gone || !v.mesh.visible) continue; const d = Math.hypot(p.x - v.pos.x, p.z - v.pos.z) - (v.kind === 'car' ? 1.2 : 0); if (d < bd) { bd = d; best = v; } }
    return best;
  }
  nearMoto(p) { return !!this.vehicleAt(p); }
  enter(v = this.vehicleAt(G.player.pos)) {
    if (!v) return false;
    const s = this.st(v);
    if (!this.owned(v)) {
      if (v.kind === 'moto') G.ui.toast('Cette moto appartient à Junior. Demande-lui d\'abord.', 'bad');
      else if (v.id === 'papa') G.ui.toast('C\'est la voiture de Papa Clotaire. Demande-lui la permission (option « Emprunter la voiture »).', 'bad');
      else G.ui.toast(`${v.label} — ${fmt(v.price)} FCFA. Parle à M. Okombi (bureau du parking) pour l'acheter ou faire un essai.`, 'bad');
      return false;
    }
    this.driving = v; G.state.player.inVehicle = v.id; v.speed = 0; v.steer = 0;
    G.audio?.tone(120, 0.5, 'sawtooth', 0.1, 0, null, 60);
    G.player.setCarry(null); G.player.seat = null; G.social?.stopAll?.();
    if (v.kind === 'car') { v.mesh.add(this.beam); v.mesh.add(this.beamT); this.beam.position.set(0, 0.9, v.L / 2); this.beamT.position.set(0, 0, v.L / 2 + 12); this.beam.target = this.beamT; const h = G.state.time % 24; v.lights = h > 18.5 || h < 6.2; }
    G.missions?.event(v.kind === 'moto' ? 'moto:enter' : 'car:enter');
    document.body.classList.add('driving');
    G.music?.onEnterCar(v);
    G.ui.toast(v.kind === 'car' ? 'Au volant. ◀ ▶ pour tourner, ACCÉL. / FREIN, VUE pour la vue cockpit.' : 'Sur la moto. ◀ ▶ pour tourner, ACCÉL. / FREIN.', '');
    return true;
  }
  exit() {
    const m = this.driving; if (!m) return;
    if (Math.abs(m.speed) > 3) { G.ui.toast('Ralentis avant de descendre.', 'bad'); return; }
    this.driving = null; G.state.player.inVehicle = null; m.speed = 0; m.lean = 0; m.roll = 0; m.pitch = 0; m.ind = 0; this._place(m);
    if (m.kind === 'car') { m.mesh.remove(this.beam); m.mesh.remove(this.beamT); this.beam.intensity = 0; this._lamps(m, false, false); }
    const side = m.kind === 'car' ? m.W / 2 + 0.6 : 1.0;
    const r = { x: Math.cos(m.heading), z: -Math.sin(m.heading) }; // gauche du véhicule (+x local)
    const p = G.player; p.pos.set(m.pos.x + r.x * side, 0, m.pos.z + r.z * side);
    resolveCircle(G.world, p.pos, 0.3, 0);
    p.heading = m.heading; p.group.visible = true;
    G.audio?.setEngine(false);
    G.music?.onExitCar(m);
    if (G.settings.camView === 'cockpit') G.settings.camView = 'normale';
    document.body.classList.remove('driving');
    if (G.state.vehicles.testDrive === m.id) { G.state.vehicles.testDrive = null; m.returnT = 1; G.ui.toast('Fin de l\'essai : M. Okombi ramène la voiture au parking.', ''); }
    this.writeState();
  }
  // ---------- parking d'occasion de Mfilou ----------
  dealer() {
    const V = G.state.vehicles, list = this.lotCars.filter((c) => !c.gone);
    const rows = list.map((c) => { const st = this.st(c); return `<div class="item"><div class="grow"><b>${c.label}</b><small>Essence ${Math.round(st.fuel)} % · État ${Math.round(st.cond)} % · ${Math.round(c.maxS * 3.6)} km/h max</small></div><span class="price">${fmt(c.price)}</span><button class="btn sm" data-try="${c.id}">Essai</button><button class="btn sm primary" data-buy="${c.id}">Acheter</button></div>`; }).join('');
    G.ui.modal('Auto Occasion Mfilou — M. Okombi', `<p class="muted small">Parking fictif du jeu. Tu as ${fmt(G.state.money)} FCFA. L'essai est gratuit : la voiture est récupérée par le vendeur quand tu en descends.</p><div class="list">${rows || '<p class="muted">Plus aucune voiture en stock.</p>'}</div>`, (body) => {
      body.querySelectorAll('[data-try]').forEach((b) => b.addEventListener('click', () => { const c = this.lotCars.find((x) => x.id === b.dataset.try); V.testDrive = c.id; this._tdWarn = false; G.ui.closeModal(); G.ui.toast(`Essai de la ${c.label} : approche-toi et appuie sur MONTER (F).`, 'good'); G.state.gps = { x: c.pos.x, z: c.pos.z, label: 'Voiture d\'essai' }; }));
      body.querySelectorAll('[data-buy]').forEach((b) => b.addEventListener('click', () => {
        const c = this.lotCars.find((x) => x.id === b.dataset.buy);
        if (!G.economy.spend(c.price, 'Achat : ' + c.label)) { G.ui.toast(`Il te manque ${fmt(c.price - G.state.money)} FCFA.`, 'bad'); return; }
        const st = this.st(c); V.sold.push(c.id); c.gone = true; c.mesh.visible = false;
        const o = { id: 'car' + Date.now().toString(36), model: c.model, color: c.color, x: c.pos.x, z: c.pos.z, h: c.heading, fuel: Math.max(30, st.fuel), cond: st.cond };
        V.cars.push(o); const nc = this._mkCar(o.id, o.model, o.color, CAR_MODELS[o.model].name + ' (à toi)'); nc.own = o; nc.pos.set(o.x, 0, o.z); nc.heading = o.h; this._place(nc); this.ownCars.push(nc);
        G.audio?.success(); G.ui.closeModal(); G.ui.chapter('Nouvelle voiture', c.label, 'Elle t\'attend au parking de Mfilou'); G.missions?.event('car:buy');
        G.social?.memory('Achat de ma première voiture : ' + c.label);
      }));
    });
  }
  // véhicule possédé le plus proche d'un point (station, garage)
  ownedNear(x, z, r = 14) {
    let best = null, bd = r;
    for (const v of this.drivables) { if (v.gone || !this.owned(v)) continue; const d = Math.hypot(v.pos.x - x, v.pos.z - z); if (d < bd) { bd = d; best = v; } }
    return best;
  }
  tank(v) { return v.kind === 'moto' ? 8 : CAR_MODELS[v.model].tank; }
  _lamps(v, braking, blinkOn) {
    const u = v.mesh.userData; if (!u.head) return;
    u.head.emissiveIntensity = v.lights ? 2.2 : 0.1;
    u.tail.emissiveIntensity = braking ? 2.5 : v.lights ? 0.9 : 0.1;
    u.indL.emissiveIntensity = (v.ind === -1 || v.ind === 2) && blinkOn ? 3 : 0;
    u.indR.emissiveIntensity = (v.ind === 1 || v.ind === 2) && blinkOn ? 3 : 0;
  }
  // commandes de conduite : clavier + boutons tactiles (◀ ▶ ACCÉL. FREIN FREIN À MAIN)
  _controls(input) {
    const k = input.keys, b = input.btn, play = G.mode === 'play';
    if (!play) return { thr: 0, brk: 0, st: 0, hb: false };
    let thr = (k.KeyW || k.KeyZ || k.ArrowUp || b.gas) ? 1 : 0, brk = (k.KeyS || k.ArrowDown || b.brake) ? 1 : 0;
    let st = ((k.KeyD || k.ArrowRight || b.right) ? 1 : 0) - ((k.KeyA || k.KeyQ || k.ArrowLeft || b.left) ? 1 : 0);
    if (input.joy.active) { st = input.joy.x; if (input.joy.y > 0.2) thr = input.joy.y; if (input.joy.y < -0.2) brk = -input.joy.y; }
    return { thr, brk, st, hb: !!(k.Space || b.hbrake) };
  }

  _drive(dt, input) {
    const m = this.driving, s = this.st(m), car = m.kind === 'car';
    const c = this._controls(input);
    if (input.consume('lights') && car) { m.lights = !m.lights; G.ui.toast(m.lights ? 'Phares allumés' : 'Phares éteints'); }
    if (input.consume('indL')) m.ind = m.ind === -1 ? 0 : -1;
    if (input.consume('indR')) m.ind = m.ind === 1 ? 0 : 1;
    if (input.consume('hazard')) m.ind = m.ind === 2 ? 0 : 2;
    if (input.consume('radio')) { if (car) G.music.carRadio(); else G.phone.show('music'); }
    if (input.consume('radioNext')) { if (car && G.state.music?.out === 'car' && G.state.music.on) G.music.nextStation(1); else if (car) G.music.carRadio(true); }
    if (input.consume('volUp')) G.music.setVol((G.state.music?.vol ?? 0.8) + 0.1);
    if (input.consume('volDown')) G.music.setVol((G.state.music?.vol ?? 0.8) - 0.1);
    if (input.consume('horn')) { G.audio?.honk(); this._hornNpcs(m); }
    const broken = s.cond <= 0, maxS = m.maxS * (s.cond < 30 ? 0.6 : 1) * (broken ? 0 : 1);
    const v0 = m.speed;
    if (c.thr > 0.05 && s.fuel > 0 && !broken) {
      if (m.speed < -0.3) m.speed += 10 * c.thr * dt; // freine la marche arrière
      else m.speed += c.thr * m.acc * (1 - clamp(m.speed / Math.max(1, maxS), 0, 1) * 0.6) * dt;
    } else if (c.brk > 0.05) {
      if (m.speed > 0.4) m.speed -= 13 * c.brk * dt;                       // frein
      else if (s.fuel > 0 && !broken) m.speed -= 3.5 * c.brk * dt;           // marche arrière
      else m.speed *= 1 - 2 * dt;
    } else m.speed *= 1 - (car ? 0.35 : 0.8) * dt;
    if (c.hb) m.speed *= 1 - 2.2 * dt;
    if (s.fuel <= 0 && m.speed > 0) { m.speed *= 1 - 1.5 * dt; if (!this._noFuelMsg) { G.ui.toast('Plus d\'essence ! Pousse jusqu\'à la Station Massina ou achète un bidon.', 'bad'); this._noFuelMsg = true; } }
    else this._noFuelMsg = false;
    if (broken && !this._brokeMsg) { G.ui.toast('Le moteur ne démarre plus : véhicule en panne (0 %). Fais-le réparer au garage.', 'bad'); this._brokeMsg = true; }
    m.speed = clamp(m.speed, car ? -5 : -3, maxS || 0.01);
    if (Math.abs(m.speed) < 0.05 && c.thr === 0) m.speed = 0;
    // direction (modèle bicyclette)
    const sp = Math.abs(m.speed), steerMax = Math.min(0.6, Math.atan((car ? 1.5 : 2.1) * m.wb / Math.max(sp, 0.5)));
    m.steer = lerp(m.steer || 0, c.st * steerMax, clamp(dt * (c.st ? 4 : 6), 0, 1));
    let yaw = (m.speed / m.wb) * Math.tan(m.steer);
    if (c.hb && sp > 3) yaw *= 1.6;
    m.heading -= yaw * dt;
    if (car) {
      const acc = (m.speed - v0) / Math.max(dt, 1e-3);
      m.roll = lerp(m.roll, clamp(yaw * sp * 0.012, -0.07, 0.07), clamp(dt * 5, 0, 1));
      m.pitch = lerp(m.pitch, clamp(-acc * 0.006, -0.05, 0.05), clamp(dt * 5, 0, 1));
      const u = m.mesh.userData; for (const p of u.steerers) p.rotation.y = -m.steer; u.sw.rotation.z = m.steer * 2.2;
      for (const w of u.wheels) w.rotation.x += (m.speed / 0.36) * dt;
      this.blink += dt; this._lamps(m, c.brk > 0.05 && m.speed > 0.3 || c.hb, (this.blink % 0.8) < 0.4);
      if (m.ind && ((this.blink % 0.8) < 0.4) !== this._lastBlink) { this._lastBlink = !this._lastBlink; G.audio?.tone(this._lastBlink ? 1200 : 900, 0.03, 'square', 0.04); }
      this.beam.intensity = m.lights ? 28 : 0;
    } else m.lean = lerp(m.lean, -c.st * 0.28 * clamp(sp / 8, 0, 1), clamp(dt * 6, 0, 1));
    // déplacement + collisions avec les bâtiments (3 cercles le long de la voiture)
    const ox = m.pos.x, oz = m.pos.z;
    m.pos.x += Math.sin(m.heading) * m.speed * dt; m.pos.z += Math.cos(m.heading) * m.speed * dt;
    const hit = this._collideWorld(m);
    m.hitCd = Math.max(0, (m.hitCd || 0) - dt);
    if (hit && sp > 3.5 && m.hitCd <= 0) {
      m.hitCd = 0.8;
      const dmg = Math.min(25, sp * (car ? 0.6 : 0.5));
      s.cond = Math.max(0, s.cond - dmg); G.audio?.thud(); G.cam?.shake(clamp(sp * 0.04, 0.12, 0.5), 0.4);
      G.ui.toast(`Choc ! État du véhicule : ${Math.round(s.cond)} %`, 'bad'); m.speed *= -0.25;
      G.state.needs.sante = Math.max(0, G.state.needs.sante - (car ? 1 : 3));
    } else if (hit) m.speed *= 0.6;
    // autres véhicules garés
    for (const o of this.drivables) {
      if (o === m || o.gone || !o.mesh.visible) continue;
      const dx = m.pos.x - o.pos.x, dz = m.pos.z - o.pos.z, d = Math.hypot(dx, dz), minD = (m.W + o.W) / 2 + 0.4;
      if (d < minD + (o.L + m.L) * 0.25 && d > 1e-3) {
        // test simple sur cercles alignés
        if (this._circlesTouch(m, o)) { const push = 0.12; m.pos.x += dx / d * push; m.pos.z += dz / d * push; if (sp > 3 && m.hitCd <= 0) { m.hitCd = 0.8; s.cond = Math.max(0, s.cond - Math.min(15, sp * 0.4)); G.audio?.thud(); } m.speed *= 0.3; }
      }
    }
    const d = Math.hypot(m.pos.x - ox, m.pos.z - oz);
    s.fuel = Math.max(0, s.fuel - d * m.eat);
    G.state.stats.distance += d;
    G.audio?.setEngine(s.fuel > 0 && !broken, m.speed);
    this._pedestrians(m);
    this._place(m);
    if (G.state.vehicles.testDrive === m.id) { const sp0 = m.slot; if (sp0 && Math.hypot(m.pos.x - sp0.x, m.pos.z - sp0.z) > 450 && !this._tdWarn) { this._tdWarn = true; G.ui.toast('M. Okombi t\'appelle : « Ne va pas trop loin avec ma voiture ! »', 'bad'); } }
  }
  _circles(v) {
    if (v.kind !== 'car') return [{ x: v.pos.x, z: v.pos.z, r: 0.6 }];
    const fx = Math.sin(v.heading), fz = Math.cos(v.heading), r = v.W / 2, off = v.L / 2 - r;
    return [-off, 0, off].map((o) => ({ x: v.pos.x + fx * o, z: v.pos.z + fz * o, r }));
  }
  _circlesTouch(a, b) { for (const p of this._circles(a)) for (const q of this._circles(b)) if (Math.hypot(p.x - q.x, p.z - q.z) < p.r + q.r) return true; return false; }
  _collideWorld(m) {
    let hit = false; const t = new THREE.Vector3();
    for (let it = 0; it < 2; it++) for (const c of this._circles(m)) {
      t.set(c.x, 0, c.z);
      if (resolveCircle(G.world, t, c.r, 0.3)) { hit = true; m.pos.x += t.x - c.x; m.pos.z += t.z - c.z; }
    }
    return hit;
  }
  _pedestrians(m) {
    if (Math.abs(m.speed) < 1.5) return;
    const fx = Math.sin(m.heading), fz = Math.cos(m.heading);
    for (const n of G.npcs?.list || []) {
      if (!n.visible || n.onBus || n.kind === 'vendor' || n.kind === 'patron') continue;
      const dx = n.pos.x - m.pos.x, dz = n.pos.z - m.pos.z, ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
      if (ahead > -m.L / 2 && ahead < m.L / 2 + 1.2 && side < m.W / 2 + 0.5) {
        // le piéton saute sur le côté
        const sg = (dx * fz - dz * fx) >= 0 ? 1 : -1; n.pos.x += fz * sg * 1.2; n.pos.z -= fx * sg * 1.2;
        if (!n._yell || G.elapsed - n._yell > 3) { n._yell = G.elapsed; G.ui.bubble(n, pick(['Eh ! Doucement !', 'Tu veux me tuer ?!', 'Regarde la route !']), 2); G.state.stats.reputation = Math.max(-50, G.state.stats.reputation - 1); }
        if (Math.abs(m.speed) > 6) { m.speed *= 0.5; G.audio?.thud(); }
      }
    }
  }
  _hornNpcs(m) {
    for (const n of G.npcs?.list || []) if (n.visible && Math.hypot(n.pos.x - m.pos.x, n.pos.z - m.pos.z) < 9 && Math.random() < 0.3) G.ui.bubble(n, pick(['Ça va, ça va !', 'Pas besoin de klaxonner !', 'Bonjour à toi aussi !']), 2);
  }

  update(dt, input) {
    const P = G.player, pp = P.pos;
    if (this.driving) this._drive(dt, input);
    const m = this.driving;
    // voitures d'essai rendues au parking quand le joueur s'éloigne
    for (const c of this.lotCars) if (c.returnT && Math.hypot(pp.x - c.pos.x, pp.z - c.pos.z) > 35 && this.driving !== c) { c.returnT = 0; c.pos.set(c.slot.x, 0, c.slot.z); c.heading = c.slot.h; this._place(c); }
    // ---------- circulation IA ----------
    this.honkT -= dt;
    const obstacles = [];
    for (const v of this.list) obstacles.push({ x: v.x, z: v.z, lane: v.lane, self: v, half: v.L / 2 });
    for (const b of G.city?.buses || []) if (b.state !== 'turn') obstacles.push({ x: b.x, z: b.z, lane: b.lane, self: b, half: b.L / 2 });
    const riding = !!G.city?.riding;
    const walkers = G.npcs?.list || [];
    for (const v of this.list) {
      const dirx = v.lane;  // +1 vers l'est, -1 vers l'ouest
      let near = 999, byPlayer = false;
      for (const o of obstacles) {
        if (o.self === v || o.lane !== v.lane) continue;
        const dx = (o.x - v.x) * dirx; if (dx > 0 && dx < near) near = dx - o.half - v.L / 2;
      }
      const check = (x, z, rad, isPlayer) => {
        if (Math.abs(z - v.z) > v.W / 2 + rad + 0.6) return;
        const dx = (x - v.x) * dirx - v.L / 2; if (dx > -0.5 && dx < near) { near = dx; byPlayer = byPlayer || isPlayer; }
      };
      if (!riding) check(pp.x, pp.z, m && m.kind === 'car' ? 1.0 : 0.5, true);
      for (const n of walkers) if (n.visible && Math.abs(n.pos.z) < 5) check(n.pos.x, n.pos.z, 0.3, false);
      const target = near < 3 ? 0 : near < 14 ? v.cruise * clamp((near - 3) / 11, 0, 1) : v.cruise;
      v.speed = lerp(v.speed, target, clamp(dt * (target < v.speed ? 4 : 1.2), 0, 1));
      if (byPlayer && v.speed < 1) { v.blocked += dt; if (v.blocked > 1.6 && this.honkT <= 0 && Math.hypot(v.x - pp.x, v.z - pp.z) < 25) { G.audio?.honk(); this.honkT = 2.5; v.blocked = 0; G.ui?.bubbleAt(v.x, 2.4, v.z, pick(m ? ['Avance !', 'Eh, tu dors au volant ?', 'Dégage la route !'] : ['Pousse-toi !', 'Eh, la route !', 'Tu veux mourir ou quoi ?'])); } }
      else v.blocked = 0;
      v.x += dirx * v.speed * dt;
      if (v.x > 486) v.x = -158; if (v.x < -158) v.x = 486;
      v.mesh.position.set(v.x, 0, v.z);
      // collision avec le joueur à pied ou au volant
      if (riding) continue;
      const half = m ? (m.kind === 'car' ? m.W / 2 + 0.3 : 0.4) : 0.4;
      const px = m ? m.pos.x : pp.x, pz = m ? m.pos.z : pp.z;
      if (Math.abs(px - v.x) < v.L / 2 + half && Math.abs(pz - v.z) < v.W / 2 + half) {
        const rel = v.speed + (m ? Math.abs(m.speed) : 0);
        const sz = Math.sign(pz - v.z) || 1, push = v.W / 2 + half + 0.05;
        if (m) { const s = this.st(m); m.pos.z = v.z + sz * (push + 0.2); if (rel > 3) { s.cond = Math.max(0, s.cond - (m.kind === 'car' ? 8 : 12)); m.speed *= 0.3; } this._place(m); }
        else { pp.z = v.z + sz * push; }
        if (rel > 3 && !P._hitCd) {
          P._hitCd = true; setTimeout(() => (P._hitCd = false), 1500);
          G.state.needs.sante = Math.max(0, G.state.needs.sante - (m ? (m.kind === 'car' ? 3 : 10) : 18));
          G.audio?.thud(); if (!m) P.knock = 0.6; G.cam?.shake(0.35, 0.4);
          G.ui.toast(m ? 'Accident avec un autre véhicule ! Respecte ta voie (à droite).' : 'Aïe ! Tu as été heurté par un véhicule. Fais attention en traversant.', 'bad');
          G.ui?.bubbleAt(v.x, 2.4, v.z, m ? 'Tu ne sais pas conduire ?!' : 'Regarde où tu marches !');
        }
      }
    }
    // bus urbains : obstacles pour le véhicule conduit
    if (m) for (const b of G.city?.buses || []) {
      const c = Math.cos(b.h), sn = Math.sin(b.h), dx = m.pos.x - b.x, dz = m.pos.z - b.z;
      const lx = dx * c - dz * sn, lz = dx * sn + dz * c, hw = 1.2 + (m.kind === 'car' ? m.W / 2 : 0.4), hl = b.L / 2 + (m.kind === 'car' ? 1 : 0.4);
      if (Math.abs(lx) < hw && Math.abs(lz) < hl) {
        const ox = hw - Math.abs(lx), oz = hl - Math.abs(lz);
        let nlx = lx, nlz = lz; if (ox < oz) nlx = Math.sign(lx || 1) * hw; else nlz = Math.sign(lz || 1) * hl;
        m.pos.x = b.x + nlx * c + nlz * sn; m.pos.z = b.z - nlx * sn + nlz * c; if (Math.abs(m.speed) > 3) { G.audio?.thud(); this.st(m).cond = Math.max(0, this.st(m).cond - 6); } m.speed *= 0.3; this._place(m);
      }
    }
  }
}
