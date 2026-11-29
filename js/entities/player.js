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
  sitAt(x, z, h, t = 9999, o = {}) { this.seat = { x, z, h, t, pose: o.pose || 'sit', lock: !!o.lock, end: o.end }; this.carrying && this.setCarry(null); }
  teleport(x, z, h) { this.pos.set(x, 0, z); if (h !== undefined) this.heading = h; this.vy = 0; }

  update(dt, input, camYaw) {
    if (this.poseTimer > 0) { this.poseTimer -= dt; if (this.poseTimer <= 0 && this.pose !== 'sleep') this.pose = 'idle'; }
    const veh = G.vehicles?.driving;
    if (veh) {
      this.pos.copy(veh.pos); this.heading = veh.heading; this.seat = null;
      const f = new THREE.Vector3(Math.sin(veh.heading), 0, Math.cos(veh.heading));
      if (veh.kind === 'car') { // au volant, côté gauche
        const l = new THREE.Vector3(Math.cos(veh.heading), 0, -Math.sin(veh.heading));
        this.group.position.set(veh.pos.x, 0.2, veh.pos.z).addScaledVector(l, 0.4).addScaledVector(f, -0.05);
        this.group.rotation.set(0, veh.heading, 0);
        this.char.animate(dt, 0, false, 'sit');
        this.group.visible = G.settings.camView !== 'cockpit';
      } else { // sur la moto
        this.group.position.set(veh.pos.x, 0.05, veh.pos.z).addScaledVector(f, -0.15);
        this.group.rotation.set(0, veh.heading, veh.lean || 0);
        this.char.animate(dt, 0, false, 'ride');
        this.group.visible = G.settings.camView !== 'cockpit';
      }
      this.inside = false; this.interior = null; this._roof();
      return;
    }
    this.group.visible = true;
    this.group.rotation.set(0, this.heading, 0);
    if (this.sleeping) {
      const b = G.world.spots.bed; this.pos.set(b.x, 0, b.z); this.heading = Math.PI; this.speed = 0; this.running = false;
      this.group.position.set(b.x, 0, b.z); this.group.rotation.set(0, Math.PI, 0);
      this.char.animate(dt, 0, false, 'sleep'); this.inside = true; this.interior = G.world.house; this._roof(); return;
    }
    const canMove = G.mode === 'play' && !this.sleeping && this.knock <= 0;
    let mx = 0, mz = 0;
    if (canMove) {
      const f = { x: -Math.sin(camYaw), z: -Math.cos(camYaw) }, r = { x: Math.cos(camYaw), z: -Math.sin(camYaw) };
      mx = f.x * input.move.y + r.x * input.move.x; mz = f.z * input.move.y + r.z * input.move.x;
    }
    const mag = Math.min(1, Math.hypot(mx, mz));
    // assis (repas, classe, bus) ou en train de danser : on reste sur place jusqu'à la fin ou si le joueur bouge
    if (this.seat) {
      const st = this.seat; st.t -= dt;
      if (st.t <= 0 || (mag > 0.4 && !st.lock && G.mode === 'play')) { this.seat = null; st.end?.(); }
      else {
        this.pos.set(st.x, 0, st.z); this.heading = st.h ?? this.heading; this.speed = 0; this.running = false; this.vel.set(0, 0, 0);
        this.group.position.set(st.x, st.y || 0, st.z); this.group.rotation.set(0, this.heading, 0);
        this.char.animate(dt, 0, false, st.pose || 'sit');
        this.interior = null; for (const H of G.world.interiors) if (st.x > H.x0 && st.x < H.x1 && st.z > H.z0 && st.z < H.z1) this.interior = H;
        this.inside = !!this.interior; this._roof(); return;
      }
    }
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
    if (this.pos.y <= 0) { if (!this.onGround && this.vy < -3) { G.audio?.land(); G.cam?.shake(0.08, 0.18); } this.pos.y = 0; this.vy = 0; this.onGround = true; }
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
    this.interior = null;
    for (const H of G.world.interiors) if (this.pos.x > H.x0 && this.pos.x < H.x1 && this.pos.z > H.z0 && this.pos.z < H.z1) { this.interior = H; break; }
    this.inside = !!this.interior;
    this._roof();
  }
  _roof() {
    for (const H of G.world.interiors) { const want = !(this.interior === H || (H === G.world.house && this.sleeping)); if (H.roof && H.roof.visible !== want) H.roof.visible = want; }
  }
}

// Caméra à la troisième personne : épaule, lissage, recentrage, collisions multi-rayons,
// FOV dynamique, secousses, 3 vues (proche / normale / large).
export const CAM_VIEWS = {
  proche:  { name: 'Proche',  dist: 3.0, h: 1.55, shoulder: 0.55, pitch: 0.18 },
  normale: { name: 'Normale', dist: 4.6, h: 1.5,  shoulder: 0.38, pitch: 0.28 },
  large:   { name: 'Large',   dist: 7.2, h: 1.45, shoulder: 0.0,  pitch: 0.42 },
};
const VIEW_ORDER = ['proche', 'normale', 'large'];
const _v = new THREE.Vector3(), _r = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);

export class CameraRig {
  constructor(camera) {
    this.cam = camera;
    this.yaw = Math.PI * 0.75; this.pitch = 0.28;   // valeurs affichées (lissées)
    this.tYaw = this.yaw; this.tPitch = this.pitch; // valeurs visées
    this.zoomMul = 1; this.curD = 4.6;
    this.idle = 0; this.cur = new THREE.Vector3(); this.target = new THREE.Vector3();
    this.pivot = new THREE.Vector3(); this.look = new THREE.Vector3();
    this.first = true; this.shakeT = 0; this.shakeA = 0; this.baseFov = camera.fov;
    this.recenterT = 0;
  }
  get view() { return CAM_VIEWS[G.settings?.camView] || CAM_VIEWS.normale; }
  cycleView() {
    const k = G.settings.camView || 'normale', order = G.vehicles?.driving ? [...VIEW_ORDER, 'cockpit'] : VIEW_ORDER;
    G.settings.camView = order[(order.indexOf(k) + 1) % order.length];
    this.zoomMul = 1; this.cockYaw = 0; this.cockPitch = 0; this.first = true;
    G.ui?.toast(`Caméra : vue ${G.settings.camView === 'cockpit' ? (G.vehicles.driving.kind === 'car' ? 'cockpit (intérieur)' : 'à la première personne') : this.view.name.toLowerCase()}`);
  }
  // vue intérieure : tête du conducteur, regard vers l'avant (on peut tourner la tête au doigt / à la souris)
  _cockpit(dt, input, veh) {
    this.cockYaw = this.cockYaw || 0; this.cockPitch = this.cockPitch || 0;
    if (input.camDX || input.camDY) { this.cockYaw = clamp(this.cockYaw - input.camDX * 0.005, -2.2, 2.2); this.cockPitch = clamp(this.cockPitch - input.camDY * 0.004, -0.5, 0.4); this.idle = 0; }
    else { this.idle += dt; if (this.idle > 1.5) { this.cockYaw = lerp(this.cockYaw, 0, clamp(dt * 3, 0, 1)); this.cockPitch = lerp(this.cockPitch, 0, clamp(dt * 3, 0, 1)); } }
    const h = veh.heading, f = { x: Math.sin(h), z: Math.cos(h) }, l = { x: Math.cos(h), z: -Math.sin(h) };
    const car = veh.kind === 'car';
    const px = veh.pos.x + (car ? l.x * 0.4 + f.x * -0.1 : f.x * 0.05), pz = veh.pos.z + (car ? l.z * 0.4 + f.z * -0.1 : f.z * 0.05), py = car ? 1.38 + (veh.pitch || 0) : 1.62;
    this.cam.position.set(px, py, pz);
    const a = h + this.cockYaw, cp = Math.cos(this.cockPitch);
    this.look.set(px + Math.sin(a) * 10 * cp, py - 0.35 + Math.sin(this.cockPitch) * 10, pz + Math.cos(a) * 10 * cp);
    this.cam.lookAt(this.look);
    if (car && veh.roll) this.cam.rotateZ(-veh.roll * 0.6); else if (!car && veh.lean) this.cam.rotateZ(veh.lean * 0.7);
    this.yaw = this.tYaw = h + Math.PI; this.cur.copy(this.cam.position); this.pivot.set(veh.pos.x, 1.75, veh.pos.z);
    const fov = 70 + clamp(Math.abs(veh.speed) * 0.5, 0, 10);
    if (Math.abs(this.cam.fov - fov) > 0.05) { this.cam.fov = lerp(this.cam.fov, fov, clamp(dt * 4, 0, 1)); this.cam.updateProjectionMatrix(); }
  }
  recenter() { this.recenterT = 0.45; }
  shake(a = 0.3, t = 0.35) { if (G.settings?.camShake === false) return; this.shakeA = Math.max(this.shakeA, a); this.shakeT = Math.max(this.shakeT, t); }
  snapBehind(h) { this.tYaw = this.yaw = h + Math.PI; this.tPitch = this.pitch = this.view.pitch; this.first = true; }

  update(dt, input, player) {
    const V = this.view;
    const sens = 0.0052;
    const inv = G.settings?.invertY ? -1 : 1;
    const veh = G.vehicles?.driving;
    if (veh && G.settings.camView === 'cockpit') { this._cockpit(dt, input, veh); return; }
    if (input.camDX || input.camDY) {
      this.tYaw -= input.camDX * sens;
      this.tPitch = clamp(this.tPitch + input.camDY * sens * 0.8 * inv, -0.3, 1.25);
      this.idle = 0; this.recenterT = 0;
    } else this.idle += dt;
    if (input.zoom) this.zoomMul = clamp(this.zoomMul * (1 + input.zoom * 0.12), 0.55, 2.0);

    // recentrage demandé (double-tap / touche C)
    if (this.recenterT > 0) {
      this.recenterT -= dt;
      const h = (veh ? veh.heading : player.heading) + Math.PI;
      this.tYaw = angleLerp(this.tYaw, h, clamp(dt * 9, 0, 1));
      this.tPitch = lerp(this.tPitch, V.pitch, clamp(dt * 9, 0, 1));
    }
    // suivi automatique derrière le joueur quand on ne touche pas la caméra
    if (veh && this.idle > 0.8 && Math.abs(veh.speed) > 1) {
      const k = clamp(dt * (1.2 + Math.abs(veh.speed) * 0.12), 0, 1);
      this.tYaw = angleLerp(this.tYaw, veh.heading + (veh.speed < 0 ? 0 : Math.PI), k);
      this.tPitch = lerp(this.tPitch, Math.max(V.pitch, 0.22), k * 0.5);
    } else if (!veh && this.idle > 1.2 && player.speed > 1.2 && G.mode === 'play') {
      // ne recentre que si le joueur avance dans le sens de la caméra (pas en reculant vers elle)
      const fwdDot = Math.cos(player.heading + Math.PI - this.tYaw);
      if (fwdDot > -0.3) this.tYaw = angleLerp(this.tYaw, player.heading + Math.PI, clamp(dt * (0.5 + player.speed * 0.12), 0, 1));
    }
    if (!this.tYaw && this.tYaw !== 0) this.tYaw = 0;

    // lissage des angles (inertie douce, sans retard gênant)
    if (this.first) { this.yaw = this.tYaw; this.pitch = this.tPitch; }
    this.yaw = angleLerp(this.yaw, this.tYaw, clamp(dt * 16, 0, 1));
    this.pitch = lerp(this.pitch, this.tPitch, clamp(dt * 16, 0, 1));

    // distance et hauteur selon le contexte
    let dist = V.dist * this.zoomMul, pitch = this.pitch, shoulder = V.shoulder, h = V.h;
    if (veh) { const big = veh.kind === 'car' ? 1.6 : 0; dist = Math.max(dist * 1.15, 5.6 + big) + Math.min(2, Math.abs(veh.speed) * 0.1); h = 1.75 + big * 0.3; shoulder = 0; }
    else if (player.running && player.speed > 4) dist += 0.5;
    if (player.inside) { dist = clamp(dist, 3.6, 5.2); pitch = Math.max(pitch, 1.1); shoulder = 0; }
    if (player.sleeping) { dist = 4.2; pitch = 1.0; shoulder = 0; }
    // dans le bus (toit masqué) : vue plongeante pour toujours voir Closthène et ses amis
    if (G.city?.riding) { dist = Math.max(dist, 6.5); pitch = Math.max(pitch, 0.8); shoulder = 0; }

    // pivot lissé : suit vite à l'horizontale, plus doucement à la verticale (sauts)
    const px = player.pos.x, pz = player.pos.z, py = player.pos.y + h;
    if (this.first) this.pivot.set(px, py, pz);
    const kh = clamp(dt * (veh ? 14 : 18), 0, 1), kv = clamp(dt * 7, 0, 1);
    this.pivot.x += (px - this.pivot.x) * kh; this.pivot.z += (pz - this.pivot.z) * kh;
    this.pivot.y += (py - this.pivot.y) * kv;

    // décalage d'épaule (à droite de l'écran)
    _r.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).multiplyScalar(shoulder);
    this.target.copy(this.pivot).add(_r);

    // regard légèrement devant le joueur quand il bouge
    const spd = veh ? veh.speed : player.speed;
    const hd = veh ? veh.heading : player.heading;
    const ahead = clamp(spd * (veh ? 0.12 : 0.08), -1, veh ? 2.2 : 0.6);
    this.look.copy(this.target);
    this.look.x += Math.sin(hd) * ahead; this.look.z += Math.cos(hd) * ahead;

    // collisions : 5 rayons (centre + coins du plan proche) -> on garde le plus court
    const dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(this.yaw) * Math.cos(pitch));
    const side = _v.crossVectors(dir, _up).normalize();
    const upv = new THREE.Vector3().crossVectors(side, dir).normalize();
    let hit = rayBoxes(G.world, this.target, dir, dist, player.inside ? (player.interior || true) : false);
    const o = new THREE.Vector3();
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      o.copy(this.target).addScaledVector(side, a * 0.22).addScaledVector(upv, b * 0.14);
      hit = Math.min(hit, rayBoxes(G.world, o, dir, dist, player.inside ? (player.interior || true) : false));
    }
    const want = Math.max(1.0, Math.min(dist, hit - 0.3));
    // rentre immédiatement si un mur gêne, ressort doucement
    if (this.first || want < this.curD) this.curD = want; else this.curD = lerp(this.curD, want, clamp(dt * 3, 0, 1));
    const pos = _v.copy(this.target).addScaledVector(dir, this.curD);
    if (pos.y < 0.35) pos.y = 0.35;
    if (this.first) { this.cur.copy(pos); this.first = false; }
    this.cur.lerp(pos, clamp(dt * 22, 0, 1));
    this.cam.position.copy(this.cur);

    // secousses (choc, atterrissage)
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const a = this.shakeA * clamp(this.shakeT / 0.35, 0, 1);
      this.cam.position.x += (Math.random() - 0.5) * a; this.cam.position.y += (Math.random() - 0.5) * a; this.cam.position.z += (Math.random() - 0.5) * a;
      if (this.shakeT <= 0) this.shakeA = 0;
    }
    this.cam.lookAt(this.look);

    // champ de vision dynamique (course, vitesse de la moto)
    let fov = this.baseFov;
    if (veh) fov += clamp(Math.abs(veh.speed) * 0.8, 0, 13);
    else if (player.running && player.speed > 4) fov += 5;
    if (Math.abs(this.cam.fov - fov) > 0.05) { this.cam.fov = lerp(this.cam.fov, fov, clamp(dt * 4, 0, 1)); this.cam.updateProjectionMatrix(); }
  }
}
