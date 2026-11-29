// Population de Massina : PNJ nommés (famille, voisins, commerçants…), passants, élèves, enfants, groupes.
import * as THREE from 'three';
import { G, clamp, lerp, angleLerp, rand, randi, pick } from '../core/G.js';
import { Character } from './character.js';
import { buildMoto } from './vehicles.js';
import { resolveCircle } from '../world/world.js';

export const ROSTER = [
  { id: 'maman', name: 'Maman Albertine', role: 'Ta mère', spot: 'maman', app: { skin: 3, dress: true, topColor: '#d0582a', hair: 'tresses', hat: '#e0a020' } },
  { id: 'papa', name: 'Papa Jean-Pierre', role: 'Ton père', spot: 'papa', app: { skin: 4, hair: 'rase', beard: 'courte', hairColor: 5, topColor: '#e8e2d6', pants: '#4a3a2a', shoes: '#3a2a1a' } },
  { id: 'grace', name: 'Grâce', role: 'Ta petite sœur', spot: 'grace', app: { skin: 3, dress: true, topColor: '#3a7ad0', hair: 'tresses', scale: 0.8 } },
  { id: 'junior', name: 'Ya Junior', role: 'Ton grand frère', spot: 'junior', app: { skin: 4, hair: 'crete', topColor: '#1a1a1a', pants: '#2a3a5a', shoes: '#f2f2f2' } },
  { id: 'ngudi', name: 'Mama Ngudi', role: 'Vendeuse de beignets', spot: 'ngudi', app: { skin: 4, dress: true, topColor: '#e05a2a', hair: 'tresses', hat: '#2a7ad0' } },
  { id: 'mado', name: 'Ya Mado', role: 'Boutique « Chez Ya Mado »', spot: 'boutiqueVendor', app: { skin: 2, dress: true, topColor: '#2a8a5a', hair: 'tresses' } },
  { id: 'tonton', name: 'Tonton Mbemba', role: 'Mécanicien', spot: 'tonton', app: { skin: 5, hair: 'rase', beard: 'bouc', topColor: '#34507a', pants: '#34507a', shoes: '#2a1a10' } },
  { id: 'chancelvie', name: 'Ya Chancelvie', role: 'Friperie « La Sape »', spot: 'friperieVendor', app: { skin: 3, topColor: '#8a2ad0', pants: '#f2f2f2', hair: 'court', hat: '#c03030', glasses: true } },
  { id: 'serge', name: 'Ya Serge', role: 'Coiffeur', spot: 'coiffeurVendor', app: { skin: 4, topColor: '#f2f2f2', hair: 'rase', beard: 'courte' } },
  { id: 'fiston', name: 'Ya Fiston', role: 'Patron du nganda', spot: 'ngandaVendor', app: { skin: 3, topColor: '#e0b020', hair: 'court', pants: '#222' } },
  { id: 'ibara', name: 'Mme Ibara', role: 'Pharmacienne', spot: 'pharmacieVendor', app: { skin: 2, dress: true, topColor: '#f4f4f4', hair: 'court', glasses: true } },
  { id: 'bilongo', name: 'Maman Bilongo', role: 'Cheffe du marché', spot: 'bilongo', app: { skin: 4, dress: true, topColor: '#c0303a', hat: '#f0c030' } },
  { id: 'bertin', name: 'Bertin', role: 'Pompiste', spot: 'pompiste', app: { skin: 4, topColor: '#1e8a4a', pants: '#1e8a4a', hat: '#1e8a4a' } },
  { id: 'nkounkou', name: 'M. Nkounkou', role: 'Directeur du lycée', spot: 'directeur', app: { skin: 5, topColor: '#f0f0f0', pants: '#2a2a3a', hair: 'court', hairColor: 5, glasses: true, shoes: '#111' } },
  { id: 'itoua', name: 'Mme Itoua', role: 'Professeure', spot: 'teacher', app: { skin: 3, dress: true, topColor: '#5a3a8a', hair: 'court' } },
  { id: 'ngoma', name: 'Infirmière Ngoma', role: 'Centre de santé', spot: 'infirmiere', app: { skin: 3, dress: true, topColor: '#f8f8f8', hat: '#f8f8f8' } },
  { id: 'loubaki', name: 'Pasteur Loubaki', role: 'Pasteur', spot: 'pasteur', app: { skin: 5, topColor: '#1a1a1a', pants: '#1a1a1a', hair: 'rase', glasses: true } },
  { id: 'nsona', name: 'Grand-mère Nsona', role: 'Voisine', spot: 'nsona', app: { skin: 4, dress: true, topColor: '#6a3a8a', hat: '#f0f0f0', scale: 0.92 } },
  { id: 'malonga', name: 'Papa Malonga', role: 'Voisin éleveur', spot: 'malonga', app: { skin: 5, topColor: '#7a5a3a', hair: 'rase', hairColor: 5, beard: 'courte' } },
  { id: 'mavoungou', name: 'Sergent Mavoungou', role: 'Police', spot: 'police', app: { skin: 4, topColor: '#2f4a7a', pants: '#2f4a7a', hat: '#1a2a4a', shoes: '#111' } },
  { id: 'wewa1', name: 'Wewa Prince', role: 'Moto-taxi', spot: 'wewa1', app: { skin: 4, topColor: '#f2c14e', hat: '#c02020' }, moto: true },
  { id: 'wewa2', name: 'Wewa Destin', role: 'Moto-taxi', spot: 'wewa2', app: { skin: 5, topColor: '#2a7ad0' }, moto: true },
];

// Emploi du temps simple : [heureDébut, heureFin, spot, pose]
const SCHEDULES = {
  maman: [[5, 21.5, 'maman', 'cook'], [21.5, 29, 'mamanNuit', 'sleep']],
  papa: [[6, 20.5, 'papa', 'sit'], [20.5, 30, 'papaNuit', 'sleep']],
  grace: [[5, 7, 'grace', 'study'], [7, 12.5, 'graceEcole', 'idle'], [12.5, 21, 'grace', 'study'], [21, 31, 'graceNuit', 'sleep']],
  junior: [[6, 19.5, 'junior', 'idle'], [19.5, 24, 'juniorNganda', 'dance'], [0, 6, 'junior', 'idle']],
};

const SHIRTS = ['#d04a2a', '#2a7ad0', '#f2c14e', '#3aa060', '#f2f2f2', '#8a3ad0', '#1a1a1a', '#e07a9a', '#40c0c0', '#c08040'];
const PANTS = ['#2b2f3a', '#2a3a5a', '#4a3a2a', '#1a1a1a', '#6a6a5a', '#f0e8d8'];
const FIRST = ['Christ', 'Merveille', 'Exaucé', 'Divine', 'Bienvenu', 'Prisca', 'Rodrigue', 'Gloire', 'Arnaud', 'Ornella', 'Fortuné', 'Sandrine', 'Dieudonné', 'Patience', 'Hervé', 'Nadège', 'Japhet', 'Ruth', 'Brel', 'Chancel'];
const BARKS = ['Mbote !', 'Boni ?', 'Il fait chaud aujourd\'hui…', 'Le courant est revenu ?', 'On dit quoi ?', 'Ça va un peu.', 'Les affaires ne marchent pas.', 'Bonne journée, ndeko.', 'Tu as vu le match hier ?'];
const RAIN_BARKS = ['Mvula ! Il pleut !', 'Ah, la pluie !', 'Cours, ça va mouiller !'];
const BUMP_BARKS = ['Eh ! Doucement !', 'Tu cours après quoi ?', 'Fais attention, ndeko !', 'Aïe ! Regarde devant toi !'];

export class NPC {
  constructor(def) {
    this.def = def; this.id = def.id; this.name = def.name; this.role = def.role || 'Habitant de Massina';
    this.char = new Character(def.app || {});
    this.group = this.char.group;
    this.pos = new THREE.Vector3(); this.heading = 0; this.pose = 'idle'; this.speed = 0;
    this.kind = def.kind || 'named'; this.visible = true; this.talking = false;
    this.barkT = rand(4, 14); this.bumpCd = 0; this.react = 0;
    this.path = null; this.from = -1; this.to = -1; this.off = rand(-0.8, 0.8);
    this.walkSpeed = rand(1.0, 1.45); this.event = null; this.creditCd = 0; this.fallen = 0;
    this.hidden = false; this.knocked = 0;
  }
  place(x, z, h, pose) { this.pos.set(x, 0, z); this.heading = h ?? this.heading; this.pose = pose || 'idle'; this.group.position.copy(this.pos); this.group.rotation.y = this.heading; }
}

export class NPCManager {
  constructor(scene) {
    this.scene = scene; this.list = []; this.byId = {}; this.t = 0;
    const W = G.world, S = W.spots;
    // spots supplémentaires de l'emploi du temps
    S.mamanNuit = { x: 23.6, z: 33.0, h: 0 }; S.papaNuit = { x: 24.4, z: 33.0, h: 0 };
    S.graceEcole = { x: 84, z: -22, h: Math.PI }; S.graceNuit = { x: 13.0, z: 26.5, h: 0 };
    S.juniorNganda = { x: 40.5, z: 6.4, h: 0 };
    for (const def of ROSTER) {
      const n = new NPC(def); const sp = S[def.spot];
      n.place(sp.x, sp.z, sp.h ?? 0, sp.pose || 'idle');
      n.home = def.spot;
      if (def.moto) { const mt = buildMoto(pick([0xc02020, 0x202020, 0x2050a0])); mt.position.set(sp.x, 0, sp.z); mt.rotation.y = sp.h; scene.add(mt); n.pose = 'ride'; n.place(sp.x, sp.z, sp.h, 'ride'); n.group.position.y = 0.05; n.fixedY = 0.05; }
      this.add(n);
    }
    // vendeuses du marché
    W.marketStalls.forEach((st, i) => {
      if (i % 2) return;
      const n = new NPC({ id: 'vend' + i, name: pick(['Maman Ngouabi', 'Maman Okemba', 'Ya Clarisse', 'Maman Mampouya', 'Ya Bijou', 'Maman Kimbembe']), role: 'Vendeuse au marché', app: { skin: randi(2, 5), dress: true, topColor: pick(SHIRTS), hat: pick(SHIRTS) } });
      n.kind = 'vendor'; n.place(st.x, st.z - 2.6, 0, i % 4 ? 'sit' : 'idle'); this.add(n);
    });
    // clients du nganda
    [[35.7, 7.8, Math.PI / 2], [41.5, 7.8, -Math.PI / 2], [45.7, 7.8, -Math.PI / 2]].forEach(([x, z, h], i) => {
      const n = new NPC({ id: 'client' + i, name: pick(FIRST), role: 'Client du nganda', app: { skin: randi(2, 5), topColor: pick(SHIRTS), pants: pick(PANTS), hair: pick(['court', 'rase', 'afro']) } });
      n.kind = 'patron'; n.place(x, z, h, 'sit'); this.add(n);
    });
    // groupes qui discutent
    [[-28.5, 6.6, -26.9, 6.6], [62.2, 20, 62.2, 21.6], [-1.6, 45, -1.6, 46.6]].forEach(([ax, az, bx, bz], i) => {
      const a = this.makeAnon('chatA' + i), b = this.makeAnon('chatB' + i);
      a.kind = b.kind = 'chat'; a.partner = b; b.partner = a;
      a.place(ax, az, Math.atan2(bx - ax, bz - az), 'chat'); b.place(bx, bz, Math.atan2(ax - bx, az - bz), 'talk');
      this.add(a); this.add(b);
    });
    // passants qui se promènent
    for (let i = 0; i < 18; i++) {
      const n = this.makeAnon('walker' + i); n.kind = 'walker';
      const k = randi(0, W.nav.nodes.length - 1), nd = W.nav.nodes[k];
      n.from = k; n.to = pick(W.nav.adj[k]); n.place(nd.x + n.off, nd.z + n.off, 0, 'idle');
      // départ réparti le long de l'arête
      const t = Math.random(), b = W.nav.nodes[n.to]; n.pos.x = nd.x + (b.x - nd.x) * t + n.off; n.pos.z = nd.z + (b.z - nd.z) * t + n.off;
      this.add(n);
    }
    // élèves en uniforme (kaki)
    for (let i = 0; i < 6; i++) {
      const n = new NPC({ id: 'eleve' + i, name: pick(FIRST), role: 'Élève du lycée', app: { skin: randi(2, 5), topColor: '#c8b078', pants: i % 2 ? '#2a3a6a' : '#c8b078', dress: i % 2 === 0, hair: pick(['court', 'rase', 'tresses']), scale: 0.92 } });
      n.kind = 'walker'; n.student = true;
      const k = randi(0, W.nav.nodes.length - 1), nd = W.nav.nodes[k]; n.from = k; n.to = pick(W.nav.adj[k]); n.place(nd.x, nd.z, 0);
      this.add(n);
    }
    // enfants qui jouent au foot
    const f = S.field;
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.5 }));
    this.ball.castShadow = true; this.ball.position.set(f.x, 0.12, f.z); scene.add(this.ball);
    this.ballV = new THREE.Vector3();
    for (let i = 0; i < 6; i++) {
      const n = new NPC({ id: 'kid' + i, name: pick(['Petit Bryan', 'Mavie', 'Kévin', 'Dorcas', 'Bob', 'Fabrice']), role: 'Enfant du quartier', app: { skin: randi(2, 5), topColor: i < 3 ? '#d02a2a' : '#f2f2f2', pants: '#2a2a2a', scale: 0.68, hair: pick(['rase', 'court']) } });
      n.kind = 'kid'; n.walkSpeed = rand(2.5, 3.6); n.place(f.x + rand(-10, 10), f.z + rand(-6, 6), 0); this.add(n);
    }
  }
  makeAnon(id) {
    const fem = Math.random() < 0.45;
    return new NPC({ id, name: pick(FIRST), role: 'Habitant de Massina', app: { skin: randi(1, 5), topColor: pick(SHIRTS), pants: pick(PANTS), dress: fem && Math.random() < 0.6, hair: fem ? pick(['tresses', 'afro', 'court']) : pick(['court', 'rase', 'afro', 'dreadlocks', 'crete']), beard: !fem && Math.random() < 0.3 ? 'courte' : 'aucune', hat: Math.random() < 0.15 ? pick(SHIRTS) : null } });
  }
  add(n) { this.list.push(n); this.byId[n.id] = n; this.scene.add(n.group); }

  update(dt) {
    const P = G.player, cam = G.three.camera.position, hour = G.state.time % 24;
    const raining = G.state.weather === 'pluie';
    const night = hour >= 22 || hour < 5;
    this.t += dt;
    const W = G.world;
    let shadowBudget = 6;
    for (const n of this.list) {
      const dCam = Math.hypot(n.pos.x - cam.x, n.pos.z - cam.z);
      const dP = Math.hypot(n.pos.x - P.pos.x, n.pos.z - P.pos.z);
      n.distP = dP;
      // la nuit, une partie des passants rentre chez eux
      const hide = (n.kind === 'walker' && night && (n.id.charCodeAt(n.id.length - 1) % 3 !== 0)) || (n.kind === 'kid' && (hour < 7 || hour > 18.5)) || (n.student && (hour < 6.5 || hour > 18));
      if (hide !== n.hidden) { if (!hide || dP > 30) n.hidden = hide; }
      const vis = !n.hidden && dCam < (G.settings.quality === 'low' ? 45 : 65);
      n.visible = vis; n.group.visible = vis;
      if (n.knocked > 0) { n.knocked -= dt; if (vis) n.char.animate(dt, 0, false, 'fallen'); continue; }
      // emploi du temps
      const sch = SCHEDULES[n.id];
      if (sch && !n.talking) {
        const h = hour < 5 ? hour + 24 : hour;
        const e = sch.find(([a, b]) => h >= a && h < b) || sch[0];
        if (e[2] !== n.home && (dP > 25 || P.sleeping)) { const sp = W.spots[e[2]]; n.home = e[2]; n.place(sp.x, sp.z, sp.h ?? 0, e[3]); }
        else if (e[2] === n.home) n.pose = n.talking ? n.pose : e[3];
      }
      // logique par type
      if (n.kind === 'walker' && !n.talking && !n.event) this._walk(n, dt, raining);
      else if (n.kind === 'kid') this._kid(n, dt);
      else n.speed = 0;
      // se tourner vers le joueur s'il est proche (PNJ immobiles debout)
      if (!n.talking && n.kind !== 'walker' && n.kind !== 'kid' && dP < 3.2 && !['sit', 'cook', 'sleep', 'ride', 'study'].includes(n.pose)) {
        n.heading = angleLerp(n.heading, Math.atan2(P.pos.x - n.pos.x, P.pos.z - n.pos.z), clamp(dt * 4, 0, 1));
      }
      if (n.talking) n.heading = angleLerp(n.heading, Math.atan2(P.pos.x - n.pos.x, P.pos.z - n.pos.z), clamp(dt * 6, 0, 1));
      // bousculade
      n.bumpCd -= dt; n.creditCd -= dt;
      if (dP < 0.75 && !G.vehicles.driving && vis && n.kind !== 'named') {
        const dx = n.pos.x - P.pos.x, dz = n.pos.z - P.pos.z, l = Math.hypot(dx, dz) || 1;
        n.pos.x += (dx / l) * (0.75 - dP); n.pos.z += (dz / l) * (0.75 - dP);
        if (P.running && n.bumpCd <= 0) { n.bumpCd = 4; G.ui.bubble(n, pick(BUMP_BARKS), 2.2); G.state.stats.reputation = Math.max(-100, G.state.stats.reputation - 0.5); }
      }
      // percuté par la moto du joueur
      const mv = G.vehicles.driving;
      if (mv && Math.abs(mv.speed) > 4 && vis && n.knocked <= 0 && dP < 1.0 && !['sit', 'ride'].includes(n.pose)) this._hitByPlayer(n, mv);
      // bavardages
      n.barkT -= dt;
      if (n.barkT <= 0 && vis && dP < 14 && !n.talking && G.mode === 'play') {
        n.barkT = rand(10, 22);
        const line = this._bark(n, raining, hour);
        if (line) G.ui.bubble(n, line, 3);
      }
      if (vis) {
        n.group.position.set(n.pos.x, n.fixedY || 0, n.pos.z); n.group.rotation.y = n.heading;
        const pose = n.talking && !['sit', 'ride', 'cook', 'sleep'].includes(n.pose) ? 'talk' : (raining && n.kind === 'walker' ? 'idle' : n.pose);
        n.char.animate(dt, n.speed, false, pose);
        const sh = dCam < 22 && shadowBudget-- > 0; if (n._sh !== sh) { n.char.setShadows(sh); n._sh = sh; }
      }
    }
    // ballon
    if (this.ball) {
      this.ballV.multiplyScalar(1 - 1.2 * dt);
      this.ball.position.addScaledVector(this.ballV, dt);
      const f = W.spots.field; this.ball.position.x = clamp(this.ball.position.x, f.x - 22, f.x + 22); this.ball.position.z = clamp(this.ball.position.z, f.z - 17, f.z + 17);
      this.ball.rotation.x += this.ballV.z * dt * 3; this.ball.rotation.z -= this.ballV.x * dt * 3;
      // le joueur peut taper dans le ballon
      const bp = this.ball.position, dpb = Math.hypot(bp.x - P.pos.x, bp.z - P.pos.z);
      if (dpb < 0.55 && P.speed > 0.5) { this.ballV.set(Math.sin(P.heading) * (P.running ? 11 : 6), 0, Math.cos(P.heading) * (P.running ? 11 : 6)); G.audio?.tone(180, 0.08, 'sine', 0.2); }
    }
  }
  _bark(n, raining, hour) {
    if (raining && n.kind === 'walker') return pick(RAIN_BARKS);
    if (n.id === 'ngudi') return pick(['Beignets chauds ! 25 francs !', 'Mikate ya sika ! Beignets !', 'Closthène, viens m\'aider mon fils !']);
    if (n.id === 'mado') return pick(['Pain frais, eau fraîche !', 'Crédit Airtel, MTN, j\'ai tout !']);
    if (n.id === 'mavoungou') { G.audio?.whistle(); return pick(['Circulez !', 'Doucement là-bas !']); }
    if (n.id.startsWith('wewa')) return pick(['Wewa ! On va où ?', 'Centre-ville 1 000 !', 'Moto, moto !']);
    if (n.id === 'fiston' && hour > 17) return pick(['Ce soir il y a la rumba !', 'Ngoma ezali kobeta !']);
    if (n.kind === 'vendor') return pick(['Tomates, piment, saka-saka !', 'Viens voir ma marchandise !', 'Poisson salé, poisson fumé !', 'Chikwangue fraîche !']);
    if (n.kind === 'kid') return pick(['Passe ! Passe !', 'Buuut !', 'Hors-jeu !']);
    if (n.kind === 'chat') return pick(['Non mais tu exagères !', 'Ha ha ha !', 'C\'est comme ça à Brazza.', 'Le prix du sucre a encore monté.', 'Ils ont dit que la route sera goudronnée…', 'Tu as entendu le nouveau son de Fally ?']);
    if (n.kind === 'patron') return pick(['Encore une tournée !', 'Ya Fiston, monte le son !', 'Ça c\'est la vraie rumba !']);
    if (n.kind === 'walker') return Math.random() < 0.6 ? pick(BARKS) : null;
    return null;
  }
  _walk(n, dt, raining) {
    const W = G.world, N = W.nav.nodes;
    const b = N[n.to]; if (!b) return;
    const tx = b.x + n.off, tz = b.z + n.off;
    const dx = tx - n.pos.x, dz = tz - n.pos.z, d = Math.hypot(dx, dz);
    const sp = n.walkSpeed * (raining ? 2.0 : 1);
    if (d < 0.6) { const prev = n.from; n.from = n.to; const opts = W.nav.adj[n.to].filter((k) => k !== prev); n.to = opts.length ? pick(opts) : prev; n.off = rand(-0.9, 0.9); return; }
    n.pos.x += (dx / d) * sp * dt; n.pos.z += (dz / d) * sp * dt;
    n.heading = angleLerp(n.heading, Math.atan2(dx, dz), clamp(dt * 6, 0, 1));
    n.speed = sp;
  }
  _kid(n, dt) {
    const b = this.ball.position, dx = b.x - n.pos.x, dz = b.z - n.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.5) { const f = G.world.spots.field; const a = Math.atan2(f.x + rand(-15, 15) - b.x, f.z + rand(-10, 10) - b.z); this.ballV.set(Math.sin(a) * rand(5, 10), 0, Math.cos(a) * rand(5, 10)); G.audio && n.distP < 25 && G.audio.tone(170, 0.06, 'sine', 0.15); }
    const chase = d > 0.4 && (d < 14 || n.id.endsWith('0') || n.id.endsWith('3'));
    const sp = chase ? n.walkSpeed : 0;
    if (chase) { n.pos.x += (dx / d) * sp * dt; n.pos.z += (dz / d) * sp * dt; n.heading = angleLerp(n.heading, Math.atan2(dx, dz), clamp(dt * 8, 0, 1)); }
    n.speed = sp;
  }
  _hitByPlayer(n, mv) {
    n.knocked = 3; G.audio?.thud(); G.cam?.shake(0.25, 0.3); mv.speed *= 0.4;
    G.state.stats.reputation = Math.max(-100, G.state.stats.reputation - 5);
    G.ui.bubble(n, 'Aïe ! Il m\'a renversé !', 3);
    const police = this.byId.mavoungou;
    if (police && Math.hypot(police.pos.x - n.pos.x, police.pos.z - n.pos.z) < 40) {
      G.audio?.whistle();
      const fine = Math.min(G.state.money, 2000);
      G.ui.bubble(police, fine > 0 ? 'Eh toi ! Amende pour conduite dangereuse !' : 'Eh toi ! Dernier avertissement !', 3.5);
      if (fine > 0) { G.economy.spend(fine, 'Amende — conduite dangereuse', true); G.ui.toast(`Le Sergent Mavoungou t'a mis une amende de ${fine} FCFA.`, 'bad'); }
      else G.ui.toast('Le Sergent Mavoungou t\'a averti : tu n\'as pas de quoi payer l\'amende.', 'bad');
    } else G.ui.toast('Tu as renversé un passant ! Ta réputation baisse.', 'bad');
  }
  nearest(p, r = 2.2, filter = () => true) {
    let best = null, bd = r;
    for (const n of this.list) { if (!n.visible || n.knocked > 0 || !filter(n)) continue; const d = Math.hypot(n.pos.x - p.x, n.pos.z - p.z); if (d < bd) { bd = d; best = n; } }
    return best;
  }
}
