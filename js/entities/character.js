// Personnage humanoïde articulé (procédural) + animations (marche, course, saut, assis, cuisiner, frotter, porter, conduire).
import * as THREE from 'three';

export const SKINS = ['#f1c9a5', '#c68e62', '#9a6440', '#6e4428', '#4a2c1a', '#33200f'];
export const HAIR_COLORS = ['#141010', '#3a2416', '#6a4426', '#b88a3a', '#8a2a1a', '#d8d0c8'];
export const HAIRS = ['court', 'afro', 'dreadlocks', 'tresses', 'crete', 'rase'];
export const BEARDS = ['aucune', 'courte', 'bouc'];

const matCache = new Map();
function mat(color, rough = 0.75, extra = {}) {
  const key = color + '|' + rough + JSON.stringify(extra);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra }));
  return matCache.get(key);
}
const GEO = {
  torso: new THREE.CylinderGeometry(0.2, 0.17, 0.56, 10),
  hips: new THREE.CylinderGeometry(0.17, 0.17, 0.18, 10),
  head: new THREE.SphereGeometry(0.128, 16, 12),
  neck: new THREE.CylinderGeometry(0.055, 0.06, 0.1, 8),
  upper: new THREE.CylinderGeometry(0.058, 0.05, 0.3, 8),
  lower: new THREE.CylinderGeometry(0.048, 0.04, 0.27, 8),
  hand: new THREE.SphereGeometry(0.048, 8, 6),
  thigh: new THREE.CylinderGeometry(0.08, 0.065, 0.44, 8),
  shin: new THREE.CylinderGeometry(0.062, 0.05, 0.43, 8),
  shoe: new THREE.BoxGeometry(0.11, 0.08, 0.24),
  eye: new THREE.SphereGeometry(0.018, 6, 5),
  sleeve: new THREE.CylinderGeometry(0.068, 0.062, 0.16, 8),
  dress: new THREE.CylinderGeometry(0.2, 0.32, 0.62, 12, 1, true),
};
GEO.upper.translate(0, -0.15, 0); GEO.lower.translate(0, -0.135, 0);
GEO.thigh.translate(0, -0.22, 0); GEO.shin.translate(0, -0.215, 0); GEO.sleeve.translate(0, -0.07, 0);
GEO.dress.translate(0, -0.3, 0);

function mesh(g, m, parent, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; }

export class Character {
  constructor(app = {}) {
    this.app = { skin: 2, hair: 'court', hairColor: 0, beard: 'aucune', topColor: '#2f6fb3', pants: '#2b2f3a', shoes: '#e8e2d6', hat: null, glasses: false, watch: false, dress: false, scale: 1, ...app };
    this.group = new THREE.Group();
    this.phase = Math.random() * 6; this.pose = 'idle'; this.t = Math.random() * 10;
    this.build();
  }
  build() {
    const a = this.app, g = this.group;
    while (g.children.length) g.remove(g.children[0]);
    const skin = mat(typeof a.skin === 'number' ? SKINS[a.skin] : a.skin, 0.6);
    const top = mat(a.topColor, 0.85), pants = mat(a.pants, 0.9), shoe = mat(a.shoes, 0.6);
    const hairM = mat(HAIR_COLORS[a.hairColor] || a.hairColor, 0.95);
    this.root = new THREE.Group(); g.add(this.root);
    this.root.scale.setScalar(a.scale || 1);
    // bassin
    this.hips = new THREE.Group(); this.hips.position.y = 0.92; this.root.add(this.hips);
    mesh(GEO.hips, pants, this.hips, 0, 0.02, 0);
    // torse
    this.chest = new THREE.Group(); this.chest.position.y = 0.08; this.hips.add(this.chest);
    const torso = mesh(GEO.torso, top, this.chest, 0, 0.28, 0); torso.scale.set(1, 1, 0.62);
    if (a.dress) { const d = mesh(GEO.dress, top, this.hips, 0, 0.1, 0); d.scale.set(1, 1, 0.75); }
    mesh(GEO.neck, skin, this.chest, 0, 0.6, 0);
    // tête
    this.head = new THREE.Group(); this.head.position.y = 0.66; this.chest.add(this.head);
    const hd = mesh(GEO.head, skin, this.head, 0, 0.12, 0); hd.scale.set(0.95, 1.12, 1.02);
    const eyeW = mat('#f4f0e8', 0.3), eyeB = mat('#120a06', 0.2);
    for (const s of [-1, 1]) { mesh(GEO.eye, eyeW, this.head, s * 0.045, 0.14, 0.112).scale.set(1.1, 0.8, 0.5); mesh(GEO.eye, eyeB, this.head, s * 0.045, 0.14, 0.121).scale.set(0.55, 0.55, 0.3); }
    const nose = mesh(GEO.eye, skin, this.head, 0, 0.1, 0.125); nose.scale.set(1.3, 1, 1);
    const mouth = mesh(new THREE.BoxGeometry(0.05, 0.008, 0.01), mat('#3a1a12'), this.head, 0, 0.055, 0.118);
    this._hair(hairM);
    if (a.beard !== 'aucune') {
      const bm = a.beard === 'courte' ? new THREE.SphereGeometry(0.115, 12, 8, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45) : new THREE.SphereGeometry(0.05, 8, 6);
      const b = mesh(bm, hairM, this.head, 0, a.beard === 'courte' ? 0.115 : 0.02, a.beard === 'courte' ? 0.012 : 0.1);
      if (a.beard === 'courte') b.scale.set(0.98, 1.12, 1.04);
    }
    if (a.glasses) {
      const gm = mat('#111111', 0.2, { metalness: 0.5 });
      for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.06, 0.035, 0.01), gm, this.head, s * 0.045, 0.145, 0.135);
      mesh(new THREE.BoxGeometry(0.2, 0.01, 0.01), gm, this.head, 0, 0.155, 0.135);
    }
    if (a.hat) {
      const hm = mat(a.hat, 0.8);
      const cap = mesh(new THREE.SphereGeometry(0.138, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), hm, this.head, 0, 0.17, 0);
      cap.scale.set(1, 0.9, 1.05);
      mesh(new THREE.BoxGeometry(0.2, 0.015, 0.12), hm, this.head, 0, 0.18, 0.16);
    }
    // bras
    this.arms = [];
    for (const s of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(s * 0.235, 0.52, 0); this.chest.add(sh);
      mesh(GEO.sleeve, top, sh);
      mesh(GEO.upper, skin, sh);
      const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
      mesh(GEO.lower, skin, el);
      mesh(GEO.hand, skin, el, 0, -0.28, 0);
      if (a.watch && s === -1) mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.03, 10), mat('#c9a24a', 0.3, { metalness: 0.8 }), el, 0, -0.22, 0);
      this.arms.push({ sh, el });
    }
    // jambes
    this.legs = [];
    for (const s of [-1, 1]) {
      const hp = new THREE.Group(); hp.position.set(s * 0.095, 0, 0); this.hips.add(hp);
      mesh(GEO.thigh, a.dress ? skin : pants, hp);
      const kn = new THREE.Group(); kn.position.y = -0.44; hp.add(kn);
      mesh(GEO.shin, a.dress ? skin : pants, kn);
      const ft = mesh(GEO.shoe, shoe, kn, 0, -0.44, 0.045);
      this.legs.push({ hp, kn, ft });
    }
    // objet porté (sac sur la tête / beignets)
    this.carry = new THREE.Group(); this.carry.position.set(0, 0.36, 0); this.head.add(this.carry);
  }
  _hair(m) {
    const h = this.app.hair, H = this.head;
    if (h === 'rase') return;
    if (h === 'court') { const c = mesh(new THREE.SphereGeometry(0.135, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), m, H, 0, 0.14, -0.005); c.scale.set(1, 1.05, 1.08); }
    if (h === 'afro') { const c = mesh(new THREE.SphereGeometry(0.19, 14, 10), m, H, 0, 0.21, -0.03); c.scale.set(1, 0.85, 1); }
    if (h === 'crete') { mesh(new THREE.SphereGeometry(0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), m, H, 0, 0.14, 0).scale.set(0.96, 0.6, 1.05); mesh(new THREE.BoxGeometry(0.05, 0.08, 0.24), m, H, 0, 0.27, -0.01); }
    if (h === 'dreadlocks' || h === 'tresses') {
      mesh(new THREE.SphereGeometry(0.137, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), m, H, 0, 0.14, -0.005).scale.set(1, 1.05, 1.08);
      const n = h === 'dreadlocks' ? 12 : 8, len = h === 'dreadlocks' ? 0.26 : 0.34;
      const g = new THREE.CylinderGeometry(0.018, 0.014, len, 5); g.translate(0, -len / 2, 0);
      for (let i = 0; i < n; i++) {
        const a = Math.PI * 0.15 + (i / (n - 1)) * Math.PI * 1.7;
        const d = mesh(g, m, H, Math.sin(a) * 0.12, 0.2, -Math.cos(a) * 0.12 - 0.01);
        d.rotation.set(Math.cos(a) * -0.25, 0, Math.sin(a) * 0.25);
      }
    }
  }
  setAppearance(app) { this.app = { ...this.app, ...app }; this.build(); }
  setShadows(on) { this.group.traverse((o) => { if (o.isMesh) o.castShadow = on; }); }

  // speed en m/s, air = en l'air, pose = idle|sit|cook|scrub|carry|ride|police|chat|fallen|dance|study|sleep
  animate(dt, speed = 0, air = false, pose = 'idle') {
    this.t += dt;
    const L = this.legs, A = this.arms;
    const r = (o, x = 0, y = 0, z = 0) => o.rotation.set(x, y, z);
    this.root.rotation.set(0, 0, 0); this.root.position.set(0, 0, 0);
    this.hips.position.y = 0.92; r(this.hips); r(this.chest); r(this.head);
    if (pose === 'sleep') {
      this.root.rotation.x = -Math.PI / 2; this.root.position.set(0, 0.6, 0.85);
      L.forEach((l) => { r(l.hp); r(l.kn); }); A.forEach((a, i) => { r(a.sh, 0, 0, i ? -0.1 : 0.1); r(a.el); });
      this.chest.scale.y = 1 + Math.sin(this.t * 1.5) * 0.015; return;
    }
    this.chest.scale.y = 1;
    if (pose === 'fallen') {
      this.root.rotation.x = -Math.PI / 2; this.root.position.set(0, 0.15, 0.9);
      L.forEach((l, i) => { r(l.hp, 0.2 * (i ? 1 : -1)); r(l.kn, 0.3); }); A.forEach((a, i) => { r(a.sh, 0, 0, i ? -1.2 : 1.2); r(a.el, -0.4); });
      return;
    }
    if (pose === 'sit' || pose === 'study') {
      this.hips.position.y = 0.5;
      L.forEach((l, i) => { r(l.hp, -1.5, 0, (i ? 1 : -1) * 0.06); r(l.kn, 1.5); });
      const b = Math.sin(this.t * 1.4) * 0.02;
      if (pose === 'study') { A.forEach((a, i) => { r(a.sh, -0.9, 0, (i ? -1 : 1) * 0.15); r(a.el, -0.9); }); r(this.head, 0.35); }
      else { A.forEach((a, i) => { r(a.sh, -0.45 + b, 0, (i ? -1 : 1) * 0.12); r(a.el, -0.6); }); r(this.head, b, Math.sin(this.t * 0.3) * 0.3); }
      return;
    }
    if (pose === 'ride') {
      this.hips.position.y = 0.78;
      L.forEach((l, i) => { r(l.hp, -1.1, 0, (i ? 1 : -1) * 0.25); r(l.kn, 1.3); });
      A.forEach((a, i) => { r(a.sh, -1.15, 0, (i ? -1 : 1) * 0.25); r(a.el, -0.25); });
      r(this.chest, 0.25); return;
    }
    if (air) {
      L.forEach((l, i) => { r(l.hp, -0.7 + i * 0.3); r(l.kn, 1.0); });
      A.forEach((a, i) => { r(a.sh, -2.4 + i * 0.2, 0, (i ? -1 : 1) * 0.3); r(a.el, -0.3); });
      return;
    }
    const moving = speed > 0.15;
    if (moving) {
      const run = speed > 3.6;
      this.phase += dt * speed * (run ? 2.0 : 2.7);
      const s = Math.sin(this.phase), c = Math.cos(this.phase);
      const amp = run ? 0.95 : 0.55;
      L.forEach((l, i) => { const sg = i ? -1 : 1; r(l.hp, s * amp * sg); r(l.kn, Math.max(0, -c * sg) * (run ? 1.5 : 0.9) + 0.05); });
      const carry = pose === 'carry';
      A.forEach((a, i) => {
        const sg = i ? 1 : -1;
        if (carry) { r(a.sh, -2.8, 0, sg * -0.25); r(a.el, -0.5); }
        else { r(a.sh, s * amp * sg * 0.9, 0, (i ? -1 : 1) * 0.08); r(a.el, -(run ? 1.3 : 0.35) - Math.max(0, s * sg) * 0.4); }
      });
      this.hips.position.y = 0.92 + Math.abs(c) * (run ? 0.06 : 0.03) - (run ? 0.04 : 0);
      r(this.chest, run ? 0.22 : 0.04, s * 0.08);
      return;
    }
    // poses immobiles
    const br = Math.sin(this.t * 1.6) * 0.025;
    L.forEach((l) => { r(l.hp); r(l.kn, 0.02); });
    if (pose === 'cook') {
      A.forEach((a, i) => { r(a.sh, -0.9 + (i ? Math.sin(this.t * 4) * 0.25 : 0), 0, (i ? -1 : 1) * 0.1); r(a.el, -0.9); });
      r(this.chest, 0.35); r(this.head, 0.25); this.hips.position.y = 0.88; L.forEach((l) => { r(l.hp, -0.3); r(l.kn, 0.5); });
    } else if (pose === 'scrub') {
      A.forEach((a, i) => { const k = Math.sin(this.t * 12 + i * 3); r(a.sh, -1.3 + k * 0.3, 0, (i ? -1 : 1) * (0.2 + k * 0.15)); r(a.el, -0.4); });
      r(this.chest, 0.45); this.hips.position.y = 0.86; L.forEach((l) => { r(l.hp, -0.35); r(l.kn, 0.55); });
    } else if (pose === 'carry') {
      A.forEach((a, i) => { r(a.sh, -2.8, 0, (i ? 1 : -1) * 0.25); r(a.el, -0.5); });
    } else if (pose === 'police') {
      const w = Math.sin(this.t * 2.2);
      r(A[1].sh, 0, 0, -1.4 - w * 0.2); r(A[1].el, 0, 0, -w * 0.4); r(A[0].sh, 0.1, 0, 0.1); r(A[0].el, -0.2);
    } else if (pose === 'chat') {
      const w = Math.sin(this.t * 3);
      r(A[0].sh, -0.5 + w * 0.3, 0, 0.2); r(A[0].el, -1.0 + w * 0.3); r(A[1].sh, br, 0, -0.1); r(A[1].el, -0.2);
      r(this.head, Math.sin(this.t * 1.3) * 0.08, Math.sin(this.t * 0.7) * 0.2);
    } else if (pose === 'dance') {
      const w = Math.sin(this.t * 6);
      this.hips.position.y = 0.9 + Math.abs(w) * 0.03; r(this.hips, 0, w * 0.25); r(this.chest, 0, -w * 0.2, w * 0.05);
      A.forEach((a, i) => { r(a.sh, -0.6 + w * 0.3 * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.5); r(a.el, -1.2); });
      L.forEach((l, i) => { r(l.hp, (i ? w : -w) * 0.15); r(l.kn, 0.2 + Math.abs(w) * 0.2); });
    } else if (pose === 'talk') {
      const w = Math.sin(this.t * 4);
      r(A[0].sh, -0.4 + w * 0.15, 0, 0.15); r(A[0].el, -0.9); r(A[1].sh, br, 0, -0.08); r(A[1].el, -0.15);
      r(this.head, Math.sin(this.t * 2) * 0.05);
    } else {
      A.forEach((a, i) => { r(a.sh, br, 0, (i ? -1 : 1) * 0.07); r(a.el, -0.12); });
      r(this.head, 0, Math.sin(this.t * 0.4) * 0.25);
      this.hips.position.y = 0.92 + br * 0.2;
    }
  }
}

// Petits objets réutilisables
export function makeSack() {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.32), new THREE.MeshStandardMaterial({ color: 0xc9a46a, roughness: 1 }));
  m.castShadow = true; return m;
}
export function makeBasin() {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0xc0c0c0, metalness: 0.6, roughness: 0.4 }));
  g.add(b);
  for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshStandardMaterial({ color: 0xc8802a })); s.position.set(Math.cos(i) * 0.12, 0.07, Math.sin(i) * 0.12); g.add(s); }
  return g;
}
