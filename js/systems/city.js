// Transports de la ville : bus urbains (arrêts réels dans le jeu, ticket 150 FCFA),
// bus scolaire de 6h30 pour aller au GEG Mfilou avec les amis, avion à l'aéroport.
import * as THREE from 'three';
import { G, clamp, lerp, rand, pick, fmt } from '../core/G.js';
import { resolveCircle } from '../world/world.js';
import { buildPlane } from '../world/citybuild.js';
import { autosave } from '../core/state.js';

const FARE = 150;
const DOOR = { x: -1.35, z: 3.2 }; // porte avant (côté trottoir)
const STOPS = {
  1: [{ x: -22, name: 'Massina', k: 'massina' }, { x: 178, name: 'GEG Mfilou', k: 'geg' }, { x: 226, name: 'Centre-ville', k: 'ville' }, { x: 352, name: 'Aéroport Maya-Maya', k: 'aero' }],
  [-1]: [{ x: 352, name: 'Aéroport Maya-Maya', k: 'aero' }, { x: 226, name: 'Centre-ville', k: 'ville' }, { x: 178, name: 'GEG Mfilou', k: 'geg' }, { x: -16, name: 'Massina', k: 'massina' }],
};
const SCHOOL_RIDERS = ['emmanuel', 'mk', 'aldi', 'berca', 'prince', 'sita', 'padou', 'germe', 'lia', 'ave'];

function buildBus() {
  const g = new THREE.Group();
  const m = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.2, ...o });
  const add = (geo, mat, x, y, z, parent = g) => { const me = new THREE.Mesh(geo, mat); me.position.set(x, y, z); me.castShadow = true; parent.add(me); return me; };
  const W = 2.4, L = 10;
  const white = m(0xf2f2f2), green = m(0x1f9a4a), yellow = m(0xf2c14e), dark = m(0x1a1a1a, { roughness: 0.9 }), glass = m(0x223040, { roughness: 0.1, metalness: 0.7, transparent: true, opacity: 0.35 });
  add(new THREE.BoxGeometry(W, 0.9, L), white, 0, 0.95, 0);         // caisse basse
  add(new THREE.BoxGeometry(W + 0.02, 0.25, L + 0.02), green, 0, 0.7, 0);
  add(new THREE.BoxGeometry(W + 0.03, 0.1, L + 0.03), yellow, 0, 1.36, 0);
  add(new THREE.BoxGeometry(W - 0.1, 0.06, L - 0.1), m(0x5a5a5a), 0, 1.42, 0); // plancher
  // montants des fenêtres (ouvertes) pour voir les passagers
  for (let z = -L / 2 + 0.1; z <= L / 2 - 0.1; z += 1.2) for (const s of [-1, 1]) { if (s < 0 && Math.abs(z - DOOR.z) < 0.7) continue; add(new THREE.BoxGeometry(0.08, 1.0, 0.1), white, s * (W / 2 - 0.04), 1.9, z); }
  add(new THREE.BoxGeometry(W - 0.1, 0.9, 0.06), glass, 0, 1.85, L / 2 - 0.03);  // pare-brise
  add(new THREE.BoxGeometry(W - 0.1, 0.9, 0.06), white, 0, 1.85, -L / 2 + 0.03);
  const roof = new THREE.Group(); g.add(roof);
  add(new THREE.BoxGeometry(W + 0.05, 0.16, L + 0.05), white, 0, 2.45, 0, roof);
  add(new THREE.BoxGeometry(W + 0.06, 0.06, L + 0.06), green, 0, 2.36, 0, roof);
  // panneau de destination
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 40; const c = cv.getContext('2d');
  c.fillStyle = '#111'; c.fillRect(0, 0, 256, 40); c.fillStyle = '#f2a020'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.fillText('MASSINA ⇄ AÉROPORT', 128, 29);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.3), new THREE.MeshBasicMaterial({ map: tx })); sg.position.set(0, 2.2, L / 2 + 0.05); g.add(sg);
  // sièges
  const seats = [];
  for (let r = 0; r < 7; r++) for (const s of [-1, 1]) {
    const z = 2.2 - r * 0.95, x = s * 0.62; if (s < 0 && r === 0) continue;
    add(new THREE.BoxGeometry(0.5, 0.08, 0.45), m(0x2a4a8a), x, 1.85 - 0.48 + 0.08, z);
    add(new THREE.BoxGeometry(0.5, 0.5, 0.06), m(0x2a4a8a), x, 1.85 - 0.48 + 0.33, z - 0.24);
    seats.push({ x, z, y: 0.95 });
  }
  // chauffeur
  add(new THREE.BoxGeometry(0.5, 0.5, 0.5), m(0x333333), 0.62, 1.7, L / 2 - 1.3);
  // roues
  const wg = new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14); wg.rotateZ(Math.PI / 2);
  const wheels = [];
  for (const z of [L / 2 - 1.6, -L / 2 + 1.8]) for (const s of [-1, 1]) wheels.push(add(wg, dark, s * (W / 2 - 0.1), 0.5, z));
  // phares
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.35, 0.18, 0.04), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0c0, emissiveIntensity: 0.6 }), s * 0.85, 0.95, L / 2 + 0.02);
  g.userData = { L, W, seats, roof, wheels };
  return g;
}

export class City {
  constructor(scene) {
    G.city = this; this.scene = scene; this.buses = [];
    const mk = (lane, x, id) => {
      const mesh = buildBus(); scene.add(mesh);
      const b = { id, mesh, lane, x, z: lane * 2.4, h: lane > 0 ? Math.PI / 2 : -Math.PI / 2, speed: 0, cruise: 10, state: 'drive', dwell: 0, turn: 0, stopIdx: 0, pass: [], L: mesh.userData.L, school: false };
      // prochain arrêt
      b.stopIdx = STOPS[lane].findIndex((s) => (s.x - x) * lane > 2); if (b.stopIdx < 0) b.stopIdx = STOPS[lane].length;
      this.buses.push(b); this._place(b);
      // conducteur
      return b;
    };
    mk(1, -120, 'A'); mk(-1, 300, 'B');
    this.riding = null; this.seatIdx = 0;
    // driver characters (simple)
    // avion
    this.plane = buildPlane(); this.plane.visible = false; scene.add(this.plane); this.planeT = rand(40, 90); this.planeS = null;
  }
  get S() { const s = G.state; s.city ??= {}; return s.city; }
  _place(b) {
    b.mesh.position.set(b.x, 0, b.z); b.mesh.rotation.y = b.h;
    const roof = b.mesh.userData.roof; roof.visible = this.riding !== b;
  }
  world(b, lx, lz, ly = 0) { const c = Math.cos(b.h), s = Math.sin(b.h); return { x: b.x + lx * c + lz * s, z: b.z - lx * s + lz * c, y: ly }; }
  door(b) { return this.world(b, DOOR.x, DOOR.z); }
  stopOf(b) { return b.state === 'dwell' ? STOPS[b.lane][b.stopIdx] : null; }
  // l'arrêt place la porte au niveau de l'abri
  _stopCenterX(b, st) { return st.x - DOOR.z * b.lane; }

  // ---------- bus scolaire de 6h30 ----------
  _schoolRun() {
    const s = G.state, h = s.time % 24, wd = (s.day - 1) % 7 < 5, key = 'bus' + s.day;
    const P = G.player.pos, A = this.buses[0];
    if (!wd) return;
    if (h >= 6.2 && h < 6.45 && this.S.lastRun !== s.day && this.riding !== A) {
      this.S.lastRun = s.day;
      A.lane = 1; A.h = Math.PI / 2; A.z = 2.4; A.stopIdx = 0; A.x = this._stopCenterX(A, STOPS[1][0]); A.state = 'dwell'; A.speed = 0;
      A.dwell = 999; A.school = true; A.pass = [];
      this._place(A);
      const near = Math.hypot(P.x + 22, P.z - 7.6) < 90;
      if (near) {
        for (const id of SCHOOL_RIDERS) { const n = G.npcs.byId[id]; if (n && !n.outing) n.busWait = true; }
        this._waitMsg = false;
        G.ui.sms?.('Emmanuel', 'Le bus du GEG passe à 6h30 à l\'arrêt Massina (sur l\'avenue). On t\'attend jusqu\'à 6h45 !');
      }
    }
    if (A.school && A.state === 'dwell' && A.stopIdx === 0) {
      const dP = Math.hypot(P.x + 22, P.z - 7.6), playerNear = dP < 30 && this.riding !== A, playerAround = dP < 120 && this.riding !== A;
      // les amis montent à 6h30
      if (h >= 6.5) {
        for (const id of SCHOOL_RIDERS) { const n = G.npcs.byId[id]; if (n && n.busWait && !n.onBus) this._board(A, n); }
        // le bus attend Closthène jusqu'à 6h45 s'il est dans le quartier
        if (h >= 6.75 || !playerAround) A.dwell = 0;
        else if (playerNear && !this._waitMsg) { this._waitMsg = true; G.ui.bubble(G.npcs.byId.emmanuel, 'Closthène, monte ! Le bus part !', 3); }
      }
    }
  }
  _board(b, n) {
    const seats = b.mesh.userData.seats, used = new Set(b.pass.map((p) => p.seat));
    let k = 0; while (used.has(k) || k === this.seatIdx && this.riding === b) k++;
    if (k >= seats.length) return;
    b.pass.push({ n, seat: k }); n.onBus = true; n.busWait = false; n.follow = null; n.goto = null; n.hidden = false; n.fixedY = seats[k].y; n.pose = 'sit';
  }
  _alight(b, p) {
    const n = p.n; const d = this.door(b); const out = b.lane > 0 ? 1 : -1;
    n.onBus = false; n.fixedY = undefined; n.place(d.x + rand(-1, 1), d.z + out * 2.2, 0, 'idle'); n.curKey = null;
    b.pass = b.pass.filter((q) => q !== p);
  }
  // ---------- montée / descente du joueur ----------
  canBoard(p) {
    for (const b of this.buses) { if (b.state !== 'dwell' || this.riding) continue; const d = this.door(b); if (Math.hypot(p.x - d.x, p.z - d.z) < 4.2) return b; }
    return null;
  }
  board(b) {
    const s = G.state;
    const friends = b.pass.some((p) => p.n.id === 'emmanuel') || !!G.npcs.byId.emmanuel?.busWait;
    if (b.school && friends && !s.flags.busPaid) { s.flags.busPaid = true; G.ui.toast('Emmanuel t\'a payé le ticket cette fois-ci. « La prochaine fois, c\'est toi ! »', 'good'); G.social?.addRel('emmanuel', 1); }
    else if (!G.economy.spend(FARE, 'Ticket de bus')) { G.ui.toast(`Il faut ${FARE} FCFA pour prendre le bus.`, 'bad'); return; }
    const seats = b.mesh.userData.seats, used = new Set(b.pass.map((p) => p.seat));
    let k = 1; while (used.has(k)) k++; this.seatIdx = Math.min(k, seats.length - 1);
    this.riding = b; G.social?.stopAll();
    G.player.sitAt(b.x, b.z, b.h, 9999, { lock: true });
    G.audio?.tone(300, 0.15, 'triangle', 0.15);
    G.ui.toast('Tu es dans le bus. Appuie sur AGIR à un arrêt pour descendre.', 'good');
    G.missions.event('bus');
    this._place(b);
  }
  alight() {
    const b = this.riding; if (!b) return;
    if (b.state !== 'dwell') { G.ui.toast('Attends le prochain arrêt pour descendre.', 'bad'); return; }
    this.riding = null; const P = G.player; P.seat = null;
    const d = this.door(b); const out = b.lane > 0 ? 1 : -1;
    P.teleport(d.x, d.z + out * 2.0, b.lane > 0 ? 0 : Math.PI);
    resolveCircle(G.world, P.pos, 0.3, 0);
    const st = this.stopOf(b);
    G.ui.toast(`Arrêt « ${st.name} ».`, 'good');
    G.missions.event('bus:' + st.k);
    if (st.k === 'geg' && b.school && G.social && !G.social.mdone('ecole')) {
      G.social.complete('ecole'); G.state.stats.education = Math.min(100, G.state.stats.education + 1);
      for (const id of SCHOOL_RIDERS) G.social.addRel(id, 1);
    }
    this._place(b); autosave('bus');
  }
  candidates(out) {
    const P = G.player;
    if (this.riding) {
      const b = this.riding, st = this.stopOf(b);
      out.push({ x: P.pos.x, z: P.pos.z, r: 99, pri: -9, label: st ? `Descendre ici (${st.name})` : 'Dans le bus… (descente au prochain arrêt)', fn: () => this.alight() });
      return;
    }
    const b = this.canBoard(P.pos);
    if (b) { const d = this.door(b); out.push({ x: d.x, z: d.z, r: 4.2, pri: -3, label: `Monter dans le bus (${FARE} FCFA)${b.school ? ' — bus de 6h30 pour le GEG' : ''}`, fn: () => this.board(b) }); }
  }

  update(dt) {
    this._schoolRun();
    const V = G.vehicles?.list || [];
    for (const b of this.buses) {
      const ud = b.mesh.userData;
      if (b.state === 'turn') {
        b.turn += dt * 0.55; const f = clamp(b.turn, 0, 1) * Math.PI;
        if (b.lane > 0) { b.x = 470 + 2.4 * Math.sin(f); b.z = 2.4 * Math.cos(f); b.h = Math.PI / 2 - f; }
        else { b.x = -150 - 2.4 * Math.sin(f); b.z = -2.4 * Math.cos(f); b.h = -Math.PI / 2 - f; }
        if (b.turn >= 1) { b.lane = -b.lane; b.z = b.lane * 2.4; b.h = b.lane > 0 ? Math.PI / 2 : -Math.PI / 2; b.state = 'drive'; b.stopIdx = 0; b.turn = 0; }
      } else if (b.state === 'dwell') {
        b.speed = 0; b.dwell -= dt;
        if (b.dwell <= 0) { b.state = 'drive'; b.stopIdx++; if (b.school && b.stopIdx > 1) b.school = false; G.audio && this.riding === b && G.audio.tone(200, 0.3, 'sawtooth', 0.06); }
      } else {
        const stops = STOPS[b.lane], st = stops[b.stopIdx];
        let target = b.cruise;
        if (st) {
          const cx = this._stopCenterX(b, st), dist = (cx - b.x) * b.lane;
          if (dist < 20) target = Math.max(1.5, b.cruise * clamp(dist / 20, 0, 1));
          if (dist <= 0.3) {
            b.x = cx; b.state = 'dwell'; b.dwell = b.school && st.k === 'geg' ? 14 : 10;
            // descente des passagers
            for (const p of [...b.pass]) if (st.k === 'geg' || Math.random() < 0.3) this._alight(b, p);
            if (this.riding === b) G.ui.toast(`Arrêt « ${st.name} » : AGIR pour descendre.`, '');
          }
        }
        // circulation devant
        for (const v of V) if (v.lane === b.lane) { const dx = (v.x - b.x) * b.lane - b.L / 2 - v.L / 2; if (dx > 0 && dx < 12) target = Math.min(target, Math.max(0, (dx - 3) * 1.2)); }
        b.speed = lerp(b.speed, target, clamp(dt * (target < b.speed ? 3 : 0.8), 0, 1));
        b.x += b.lane * b.speed * dt;
        if (b.lane > 0 && b.x >= 470) { b.state = 'turn'; b.turn = 0; }
        if (b.lane < 0 && b.x <= -150) { b.state = 'turn'; b.turn = 0; }
      }
      for (const w of ud.wheels) w.rotation.x += b.speed * dt * 2;
      this._place(b);
      // passagers
      for (const p of b.pass) { const sp = ud.seats[p.seat], w = this.world(b, sp.x, sp.z); p.n.pos.set(w.x, 0, w.z); p.n.heading = b.h; }
    }
    // le joueur assis dans le bus
    if (this.riding) {
      const b = this.riding, sp = b.mesh.userData.seats[this.seatIdx], w = this.world(b, sp.x, sp.z), P = G.player;
      if (P.seat) { P.seat.x = w.x; P.seat.z = w.z; P.seat.h = b.h; P.seat.y = sp.y; }
      else P.sitAt(w.x, w.z, b.h, 9999, { lock: true });
    }
    // avion : décollage depuis Maya-Maya de temps en temps
    const A = G.world.airport;
    if (A) {
      if (!this.planeS) { this.planeT -= dt; if (this.planeT <= 0) { this.planeS = { t: 0 }; this.plane.visible = true; } }
      else {
        const s = this.planeS; s.t += dt;
        const run = A.runX1 - A.runX0, v = Math.min(70, 4 + s.t * 5);
        s.x = (s.x ?? A.runX0) + v * dt * 0.6;
        const lift = Math.max(0, s.x - (A.runX0 + run * 0.6));
        const y = 1.6 + lift * lift * 0.004 + Math.max(0, lift - 60) * 0.25;
        this.plane.position.set(Math.min(s.x, 2000), y, A.runZ); this.plane.rotation.set(0, Math.PI / 2, 0); this.plane.rotation.x = -Math.min(0.22, lift * 0.004);
        if (s.x > 1400) { this.planeS = null; this.plane.visible = false; this.planeT = rand(150, 260); }
      }
    }
  }
}
