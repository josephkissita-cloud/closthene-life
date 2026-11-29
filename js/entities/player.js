// Joueur (Closthène) : déplacement, course, saut, collisions + caméra à la troisième personne.
import * as THREE from 'three';
import { G, clamp, lerp, angleLerp } from '../core/G.js';
import { Character, makeSack, makeBasin } from './character.js';
import { resolveCircle, rayBoxes } from '../world/world.js';

export class Player {
  constructor(scene) {
    this.char = new Character(G.state.appearance);
    this.group = this.char.group; scene.add(this.group);
    this.pos = new THREE.Vector3(G.state.player.x, 0, G.state.player.z);
    this.heading = G.state.player.h || 0;
    this.vel = new THREE.Vector3(); this.vy = 0; this.onGround = true;
    this.speed = 0; this.running = false; this.inside = false;
    this.pose = 'idle'; this.poseTimer = 0; this.carrying = null; this.stepAcc = 0;
    this.sleeping = !!G.state.flags.asleep;
    this.knock = 0;
    this.sack = makeSack(); this.basin = makeBasin();
  }
  rebuild() { this.char.setAppearance(G.state.appearance); this.setCarry(this.carrying); }
  setCarry(kind) {
    this.carrying = kind;
    this.char.carry.clear();
    if (kind === 'sack') this.char.carry.add(this.sack);
    if (kind === 'basin') this.char.carry.add(this.basin);
  }
  setPose(p, t = 0.2) { this.pose = p; this.poseTimer = t; }
  teleport(x, z, h) { this.pos.set(x, 0, z); if (h !== undefined) this.heading = h; this.vy = 0; }

  update(dt, input, camYaw) {
    if (this.poseTimer > 0) { this.poseTimer -= dt; if (this.poseTimer <= 0 && this.pose !== 'sleep') this.pose = 'idle'; }
    const veh = G.vehicles?.driving;
    if (veh) { // sur la moto
      this.pos.copy(veh.pos); this.heading = veh.heading;
      this.group.position.set(veh.pos.x, 0.05, veh.pos.z);
      this.group.position.addScaledVector(new THREE.Vector3(Math.sin(veh.heading), 0, Math.cos(veh.heading)), -0.15);
      this.group.rotation.set(0, veh.heading, veh.lean || 0);
      this.char.animate(dt, 0, false, 'ride');
      this.inside = false; this._roof();
      return;
    }
    this.group.rotation.set(0, this.heading, 0);
    if (this.sleeping) {
      const b = G.world.spots.bed; this.pos.set(b.x, 0, b.z); this.heading = Math.PI; this.speed = 0; this.running = false;
      this.group.position.set(b.x, 0, b.z); this.group.rotation.set(0, Math.PI, 0);
      this.char.animate(dt, 0, false, 'sleep'); this.inside = true; this._roof(); return;
    }
    const canMove = G.mode === 'play' && !this.sleeping && this.knock <= 0;
    let mx = 0, mz = 0;
    if (canMove) {
      const f = { x: -Math.sin(camYaw), z: -Math.cos(camYaw) }, r = { x: Math.cos(camYaw), z: -Math.sin(camYaw) };
      mx = f.x * input.move.y + r.x * input.move.x; mz = f.z * input.move.y + r.z * input.move.x;
    }
    const mag = Math.min(1, Math.hypot(mx, mz));
    const n = G.state.needs;
    const tired = n.energie < 4;
    this.running = canMove && input.run && mag > 0.3 && !this.carrying && !tired;
    let maxS = this.carrying ? 1.9 : this.running ? 5.6 : 2.5;
    if (n.sante < 25) maxS *= 0.75;
    const tvx = mag > 0.01 ? (mx / (Math.hypot(mx, mz) || 1)) * maxS * mag : 0;
    const tvz = mag > 0.01 ? (mz / (Math.hypot(mx, mz) || 1)) * maxS * mag : 0;
    const acc = this.onGround ? 12 : 3;
    this.vel.x = lerp(this.vel.x, tvx, clamp(acc * dt, 0, 1));
    this.vel.z = lerp(this.vel.z, tvz, clamp(acc * dt, 0, 1));
    if (this.knock > 0) { this.knock -= dt; this.vel.multiplyScalar(0.9); }
    // saut
    if (canMove && input.consume('jump') && this.onGround && !this.carrying) { this.vy = 4.8; this.onGround = false; G.audio?.jump(); G.state.needs.energie = Math.max(0, G.state.needs.energie - 0.3); }
    this.vy -= 13 * dt; this.pos.y += this.vy * dt;
    if (this.pos.y <= 0) { if (!this.onGround && this.vy < -3) G.audio?.land(); this.pos.y = 0; this.vy = 0; this.onGround = true; }
    const ox = this.pos.x, oz = this.pos.z;
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    resolveCircle(G.world, this.pos, 0.3, this.pos.y);
    const moved = Math.hypot(this.pos.x - ox, this.pos.z - oz);
    this.speed = moved / Math.max(dt, 1e-4);
    G.state.stats.distance += moved;
    if (mag > 0.05 && canMove) this.heading = angleLerp(this.heading, Math.atan2(mx, mz), clamp(dt * 12, 0, 1));
    // pas
    if (this.onGround && this.speed > 0.5) { this.stepAcc += moved; if (this.stepAcc > (this.running ? 1.1 : 0.75)) { this.stepAcc = 0; G.audio?.step(this.running); } }
    // animation
    let pose = this.pose;
    if (this.sleeping) pose = 'sleep';
    else if (this.carrying && pose === 'idle') pose = 'carry';
    this.group.position.set(this.pos.x, this.pos.y + (pose === 'sleep' ? 0 : 0), this.pos.z);
    this.char.animate(dt, this.speed, !this.onGround, this.speed > 0.2 && this.carrying ? 'carry' : pose);
    // intérieur de la maison familiale
    const H = G.world.house;
    this.inside = this.pos.x > H.x0 && this.pos.x < H.x1 && this.pos.z > H.z0 && this.pos.z < H.z1;
    this._roof();
  }
  _roof() { const r = G.world.house.roof; const want = !this.inside; if (r.visible !== want) r.visible = want; }
}

export class CameraRig {
  constructor(camera) {
    this.cam = camera; this.yaw = Math.PI * 0.75; this.pitch = 0.42; this.dist = 5.6;
    this.idle = 0; this.cur = new THREE.Vector3(); this.target = new THREE.Vector3();
    this.first = true;
  }
  update(dt, input, player) {
    const sens = 0.0052;
    const inv = G.settings?.invertY ? -1 : 1;
    if (input.camDX || input.camDY) { this.yaw -= input.camDX * sens; this.pitch = clamp(this.pitch + input.camDY * sens * 0.8 * inv, 0.05, 1.25); this.idle = 0; }
    else this.idle += dt;
    if (input.zoom) this.dist = clamp(this.dist + input.zoom * 0.6, 2.4, 10);
    const veh = G.vehicles?.driving;
    // suivi automatique derrière le joueur après un moment sans toucher la caméra
    if (veh && this.idle > 0.8 && Math.abs(veh.speed) > 1) this.yaw = angleLerp(this.yaw, veh.heading + Math.PI, clamp(dt * 2.2, 0, 1));
    else if (!veh && this.idle > 2 && player.speed > 1.5 && G.mode === 'play') this.yaw = angleLerp(this.yaw, player.heading + Math.PI, clamp(dt * 0.7, 0, 1));
    let dist = veh ? Math.max(this.dist, 6.5) : this.dist, pitch = this.pitch;
    if (player.inside) { dist = Math.min(dist, 6.2); pitch = Math.max(pitch, 1.18); }
    if (player.sleeping) { dist = 4.2; pitch = 1.0; }
    this.target.set(player.pos.x, player.pos.y + (veh ? 1.6 : 1.45), player.pos.z);
    const dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(this.yaw) * Math.cos(pitch));
    const hit = rayBoxes(G.world, this.target, dir, dist, player.inside);
    const d = Math.max(1.2, Math.min(dist, hit - 0.25));
    const want = this.target.clone().addScaledVector(dir, d);
    if (want.y < 0.4) want.y = 0.4;
    if (this.first) { this.cur.copy(want); this.first = false; }
    this.cur.lerp(want, clamp(dt * 10, 0, 1));
    this.cam.position.copy(this.cur);
    this.cam.lookAt(this.target);
  }
}
