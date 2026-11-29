// Véhicules : modèles procéduraux, circulation IA sur l'avenue, moto conduisible par le joueur.
import * as THREE from 'three';
import { Batcher, boxGeo } from '../world/batcher.js';
import { G, clamp, lerp, rand, pick } from '../core/G.js';
import { resolveCircle } from '../world/world.js';
import { Character } from './character.js';

const VM = {
  paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.4 }),
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
  glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.8 }),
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

export class Vehicles {
  constructor(scene) {
    this.scene = scene; this.list = []; this.driving = null; this.honkT = 0;
    const types = ['taxi', 'taxi', 'taxi', 'car', 'car', 'bus', 'truck', 'taxi', 'car', 'moto', 'moto', 'taxi', 'car', 'moto'];
    const colors = [0xc0c0c0, 0x2a2a2a, 0xa02020, 0x204080, 0xf0f0f0, 0x806040];
    types.forEach((t, i) => {
      const lane = i % 2 ? 1 : -1;
      const mesh = t === 'moto' ? buildMoto(pick([0xc02020, 0x2050a0, 0x222222])) : buildCar(t, pick(colors));
      scene.add(mesh);
      let rider = null;
      if (t === 'moto') { rider = new Character({ skin: 3 + (i % 3), topColor: pick(['#d04a2a', '#2a7ad0', '#f2c14e', '#3aa060']), pants: '#2b2f3a', hat: '#1a1a1a' }); mesh.add(rider.group); rider.group.position.set(0, 0.05, -0.15); rider.animate(0, 0, false, 'ride'); }
      const v = { mesh, type: t, lane, x: -140 + (i / types.length) * 280 + rand(-5, 5), z: lane * 2.4, speed: 0, cruise: t === 'bus' || t === 'truck' ? rand(7, 9) : t === 'moto' ? rand(10, 13) : rand(9, 12), L: mesh.userData.L, W: mesh.userData.W, blocked: 0, rider };
      mesh.rotation.y = lane > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.list.push(v);
    });
    // Moto de Junior (conduisible)
    const ms = G.state.vehicles.moto;
    this.moto = { mesh: buildMoto(0x2050a0), pos: new THREE.Vector3(ms.x, 0, ms.z), heading: ms.h, speed: 0, lean: 0, L: 1.8 };
    scene.add(this.moto.mesh);
    this._placeMoto();
  }
  _placeMoto() { const m = this.moto; m.mesh.position.copy(m.pos); m.mesh.rotation.set(0, m.heading, m.lean); }
  writeState() { const ms = G.state.vehicles.moto, m = this.moto; ms.x = +m.pos.x.toFixed(2); ms.z = +m.pos.z.toFixed(2); ms.h = +m.heading.toFixed(3); }
  readState() { const ms = G.state.vehicles.moto; this.moto.pos.set(ms.x, 0, ms.z); this.moto.heading = ms.h; this.moto.speed = 0; this.driving = null; this._placeMoto(); }

  nearMoto(p) { return Math.hypot(p.x - this.moto.pos.x, p.z - this.moto.pos.z) < 2.3; }
  enter() {
    const ms = G.state.vehicles.moto;
    if (!ms.borrowed && !ms.owned) { G.ui.toast("Cette moto appartient à Junior. Demande-lui d'abord.", 'bad'); return false; }
    this.driving = this.moto; G.state.player.inVehicle = 'moto';
    G.audio?.tone(120, 0.5, 'sawtooth', 0.1, 0, null, 60);
    G.player.setCarry(G.player.carrying);
    G.missions?.event('moto:enter');
    return true;
  }
  exit() {
    const m = this.moto; if (!this.driving) return;
    if (Math.abs(m.speed) > 3) { G.ui.toast('Ralentis avant de descendre.', 'bad'); return; }
    this.driving = null; G.state.player.inVehicle = null; m.speed = 0; m.lean = 0; this._placeMoto();
    const r = { x: Math.cos(m.heading), z: -Math.sin(m.heading) };
    const p = G.player; p.pos.set(m.pos.x - r.x * 1.0, 0, m.pos.z - r.z * 1.0);
    resolveCircle(G.world, p.pos, 0.3, 0);
    p.heading = m.heading;
    G.audio?.setEngine(false);
  }

  update(dt, input) {
    const P = G.player, pp = P.pos;
    // ---------- moto du joueur ----------
    const m = this.moto, ms = G.state.vehicles.moto;
    if (this.driving) {
      const thr = G.mode === 'play' ? input.move.y : 0, st = G.mode === 'play' ? input.move.x : 0;
      const maxS = 15 * (ms.cond < 30 ? 0.6 : 1);
      if (thr > 0.05 && ms.fuel > 0) m.speed += thr * 7 * dt;
      else if (thr < -0.05) m.speed += (m.speed > 0.5 ? -12 : -4) * -thr * dt;
      else m.speed *= 1 - 0.8 * dt;
      if (ms.fuel <= 0 && m.speed > 0) { m.speed *= 1 - 1.5 * dt; if (!this._noFuelMsg) { G.ui.toast("Plus d'essence ! Va à la Station Massina.", 'bad'); this._noFuelMsg = true; } }
      else this._noFuelMsg = false;
      m.speed = clamp(m.speed, -3, maxS);
      const turn = st * 1.9 * clamp(Math.abs(m.speed) / 3, 0, 1) * Math.sign(m.speed || 1);
      m.heading -= turn * dt;
      m.lean = lerp(m.lean, -st * 0.28 * clamp(Math.abs(m.speed) / 8, 0, 1), clamp(dt * 6, 0, 1));
      const ox = m.pos.x, oz = m.pos.z;
      m.pos.x += Math.sin(m.heading) * m.speed * dt; m.pos.z += Math.cos(m.heading) * m.speed * dt;
      if (resolveCircle(G.world, m.pos, 0.6, 0.3) && Math.abs(m.speed) > 4) {
        ms.cond = Math.max(0, ms.cond - Math.abs(m.speed) * 0.7); G.audio?.thud(); G.cam?.shake(clamp(Math.abs(m.speed) * 0.04, 0.12, 0.5), 0.4);
        G.ui.toast(`Choc ! État de la moto : ${Math.round(ms.cond)}%`, 'bad'); m.speed *= -0.25;
        G.state.needs.sante = Math.max(0, G.state.needs.sante - 3);
      }
      const d = Math.hypot(m.pos.x - ox, m.pos.z - oz);
      ms.fuel = Math.max(0, ms.fuel - d * 0.012);
      G.state.stats.distance += d;
      if (input.consume('horn')) G.audio?.honk();
      G.audio?.setEngine(true, m.speed);
      this._placeMoto();
    }
    // ---------- circulation IA ----------
    this.honkT -= dt;
    const obstacles = [];
    for (const v of this.list) obstacles.push({ x: v.x, z: v.z, lane: v.lane, self: v, half: v.L / 2 });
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
      check(pp.x, pp.z, 0.5, true);
      for (const n of walkers) if (n.visible && Math.abs(n.pos.z) < 5) check(n.pos.x, n.pos.z, 0.3, false);
      const target = near < 3 ? 0 : near < 14 ? v.cruise * clamp((near - 3) / 11, 0, 1) : v.cruise;
      v.speed = lerp(v.speed, target, clamp(dt * (target < v.speed ? 4 : 1.2), 0, 1));
      if (byPlayer && v.speed < 1 && !this.driving) { v.blocked += dt; if (v.blocked > 1.6 && this.honkT <= 0 && Math.hypot(v.x - pp.x, v.z - pp.z) < 25) { G.audio?.honk(); this.honkT = 2.5; v.blocked = 0; G.ui?.bubbleAt(v.x, 2.4, v.z, pick(['Pousse-toi !', 'Eh, la route !', 'Tu veux mourir ou quoi ?'])); } }
      else v.blocked = 0;
      v.x += dirx * v.speed * dt;
      if (v.x > 158) v.x = -158; if (v.x < -158) v.x = 158;
      v.mesh.position.set(v.x, 0, v.z);
      // collision avec le joueur à pied ou sur la moto
      const px = this.driving ? m.pos.x : pp.x, pz = this.driving ? m.pos.z : pp.z;
      if (Math.abs(px - v.x) < v.L / 2 + 0.4 && Math.abs(pz - v.z) < v.W / 2 + 0.4) {
        const rel = v.speed + (this.driving ? Math.abs(m.speed) : 0);
        const sz = Math.sign(pz - v.z) || 1, push = v.W / 2 + 0.45;
        if (this.driving) { m.pos.z = v.z + sz * (push + 0.3); if (rel > 3) { ms.cond = Math.max(0, ms.cond - 12); m.speed *= 0.3; } this._placeMoto(); }
        else { pp.z = v.z + sz * push; }
        if (rel > 3 && !P._hitCd) {
          P._hitCd = true; setTimeout(() => (P._hitCd = false), 1500);
          G.state.needs.sante = Math.max(0, G.state.needs.sante - (this.driving ? 10 : 18));
          G.audio?.thud(); P.knock = 0.6; G.cam?.shake(0.35, 0.4); G.ui.toast('Aïe ! Tu as été heurté par un véhicule. Fais attention en traversant.', 'bad');
          G.ui?.bubbleAt(v.x, 2.4, v.z, 'Regarde où tu marches !');
        }
      }
    }
  }
}
