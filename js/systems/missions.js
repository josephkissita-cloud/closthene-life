// Missions : histoire principale (Chapitre 1) + missions secondaires, balise 3D, événements.
import * as THREE from 'three';
import { G, fmt, clamp, angleLerp } from '../core/G.js';
import { autosave } from '../core/state.js';
import { resolveCircle } from '../world/world.js';

const FAMILY = ['maman', 'papa', 'clorene', 'grace', 'junior'];
const NEIGHBORS = ['ngudi', 'mado', 'tonton', 'nsona', 'malonga', 'chancelvie', 'serge', 'fiston', 'bilongo', 'ibara', 'bertin', 'mavoungou', 'loubaki', 'ngoma', 'nkounkou', 'itoua', 'wewa1', 'wewa2'];

const spot = (k, label) => () => { const s = G.world.spots[k]; return s && { x: s.x, z: s.z, label }; };
const npcT = (id, label) => () => { const n = G.npcs.byId[id]; return n && { x: n.pos.x, z: n.pos.z, label }; };

// ---------------------------------------------------------------- missions principales
export const MAIN = {
  ch1_m1: {
    chapter: 'Chapitre 1 — Ma vie à Massina', title: 'Réveil à Massina', reward: 'Réputation +5',
    steps: [
      { text: 'Réveille-toi : appuie sur AGIR (E) dans ton lit.', target: spot('bed', 'Ton lit'), ev: (e) => e === 'wake' },
      { text: 'Va dire bonjour à Maman, à la cuisine dans la cour arrière.', target: npcT('maman', 'Maman'),
        talk: { maman: () => ({ text: 'Mbote mwana na ngai ! Tu as bien dormi ? Le soleil est déjà haut, eh. Va saluer ton père, il est assis dans la cour, il veut te parler.', choices: [{ t: 'Mbote Maman. Oui, j\'ai bien dormi.', fn: () => G.missions.next() }] }) } },
      { text: 'Salue Papa, assis dans la cour.', target: npcT('papa', 'Papa'),
        talk: { papa: () => ({ text: 'Assieds-toi, Closthène. Tu as 19 ans maintenant. Ici on t\'aime, mais la vie à Brazzaville est dure : il faut que tu apprennes à te débrouiller. Regarde ton téléphone : combien as-tu sur ton compte ?', choices: [{ t: 'D\'accord Papa, je regarde.', fn: () => G.missions.next() }] }) } },
      { text: 'Ouvre ton téléphone (bouton en haut à droite ou P) puis l\'application Banque.', target: null, ev: (e) => e === 'phone:bank',
        done: () => G.ui.toast('0 FCFA. Rien. Il est temps de changer ça.', 'bad') },
      { text: 'Sors dans le quartier et rencontre 3 voisins.', start: (d) => { d.met = []; },
        target: () => { const d = G.state.missions.data; const P = G.player.pos; let best = null, bd = 1e9;
          for (const id of NEIGHBORS.slice(0, 7)) { if (d.met?.includes(id)) continue; const n = G.npcs.byId[id]; const dd = Math.hypot(n.pos.x - P.x, n.pos.z - P.z); if (dd < bd) { bd = dd; best = n; } }
          return best && { x: best.pos.x, z: best.pos.z, label: best.name }; },
        progress: (d) => [d.met?.length || 0, 3],
        ev: (e, p, d) => { if (e.startsWith('talk:')) { const id = e.slice(5); if (NEIGHBORS.includes(id) && !d.met.includes(id)) { d.met.push(id); G.ui.toast(`Voisin rencontré : ${G.npcs.byId[id].name} (${d.met.length}/3)`, 'good'); } } return d.met.length >= 3; } },
      { text: 'Gagne tes premiers 1 000 FCFA. Les voisins proposent des petits boulots (beignets, lavage, marché…).', start: (d) => { d.earn0 = G.state.stats.earned; },
        target: npcT('ngudi', 'Mama Ngudi (petit boulot)'),
        progress: (d) => [clamp(G.state.stats.earned - d.earn0, 0, 1000), 1000],
        ev: (e, p, d) => G.state.stats.earned - d.earn0 >= 1000 },
      { text: 'Tu as gagné 1 000 FCFA ! Retourne l\'annoncer à Maman.', target: npcT('maman', 'Maman'),
        talk: { maman: () => ({ text: 'Eeeh ! Mon fils a gagné son premier argent à la sueur de son front ! Matondo na Nzambe. Je suis fière de toi. Écoute : le Directeur Nkounkou est passé. Il veut te voir au GEG Mfilou pour ta réinscription en Terminale.', choices: [{ t: 'Merci Maman. J\'irai le voir.', fn: () => G.missions.next() }] }) } },
    ],
    complete: () => { G.state.stats.reputation += 5; },
    nextMain: 'ch1_m2',
  },
  ch1_m2: {
    chapter: 'Chapitre 1 — Ma vie à Massina', title: 'Retour sur les bancs', reward: 'Éducation +10, Réputation +5',
    steps: [
      { text: 'Va voir le Directeur Nkounkou au Lycée de Massina (à l\'est).', target: npcT('nkounkou', 'Directeur Nkounkou'),
        talk: { nkounkou: () => ({ text: 'Ah, Closthène ! Ta mère m\'a parlé de toi. Pour te réinscrire en Terminale, ce sont 5 000 FCFA de frais. Ici, pas d\'argent, pas d\'inscription. Reviens quand tu les auras.', choices: [{ t: 'Je vais les trouver, Monsieur le Directeur.', fn: () => G.missions.next() }] }) } },
      { text: 'Réunis 5 000 FCFA et paie l\'inscription au Directeur.', target: npcT('nkounkou', 'Directeur Nkounkou'),
        progress: () => [Math.min(G.state.money, 5000), 5000],
        talk: { nkounkou: () => G.state.money >= 5000
          ? { text: 'Tu as les 5 000 FCFA ? Très bien, c\'est sérieux ça.', choices: [{ t: 'Payer 5 000 FCFA', fn: () => { if (G.economy.spend(5000, 'Inscription au GEG Mfilou')) { G.state.flags.enrolled = true; G.ui.toast('Inscription payée. Te voilà élève en Terminale !', 'good'); G.missions.next(); } } }, { t: 'Plus tard', fn: null }] }
          : { text: `Il te manque encore ${fmt(5000 - G.state.money)} FCFA, mon garçon. Travaille dur.`, choices: [{ t: 'D\'accord.', fn: null }] } } },
      { text: 'Assiste à un cours au GEG Mfilou (lundi au vendredi, 7h – 12h30) : assieds-toi à ta place dans la salle de Terminale.', target: spot('classroom', 'Salle de classe'), ev: (e) => e === 'class' },
    ],
    complete: () => { G.state.stats.education = Math.min(100, G.state.stats.education + 10); G.state.stats.reputation += 5; },
    nextMain: 'ch1_m3',
  },
  ch1_m3: {
    chapter: 'Chapitre 1 — Ma vie à Massina', title: 'Le business du crédit', reward: '1 000 FCFA, Charisme +5',
    steps: [
      { text: 'Ya Mado a une proposition de business. Va la voir à sa boutique.', target: npcT('mado', 'Ya Mado'),
        talk: { mado: () => ({ text: 'Tu veux devenir un vrai businessman ? Je te vends mes cartes de crédit à 400 FCFA, prix de gros. Toi tu les revends 500 aux passants. 100 francs de bénéfice par carte, c\'est comme ça qu\'on commence !', choices: [{ t: 'Ça marche, Ya Mado.', fn: () => G.missions.next() }] }) } },
      { text: 'Achète au moins 3 cartes de crédit (prix de gros) chez Ya Mado.', target: npcT('mado', 'Ya Mado'),
        progress: () => [Math.min(G.state.inventory.credit || 0, 3), 3], ev: () => (G.state.inventory.credit || 0) >= 3 },
      { text: 'Revends 10 cartes de crédit aux passants (parle-leur).', start: (d) => { d.sold0 = G.state.stats.creditSold; },
        target: null, progress: (d) => [G.state.stats.creditSold - d.sold0, 10], ev: (e, p, d) => G.state.stats.creditSold - d.sold0 >= 10 },
    ],
    complete: () => { G.economy.earn(1000, 'Bonus de Ya Mado : bon vendeur'); G.state.stats.charisme = Math.min(100, G.state.stats.charisme + 5); },
    nextMain: null,
  },
};

// ---------------------------------------------------------------- missions secondaires
export const SIDE = {
  nsona: { npc: 'nsona', title: 'Le pain de Grand-mère', desc: 'Achète un pain chez Ya Mado et apporte-le à Grand-mère Nsona.', reward: '400 FCFA, Réputation +3',
    offer: 'Mon enfant, mes jambes me font mal aujourd\'hui. Tu peux m\'acheter un pain chez Ya Mado ? Je te récompenserai.',
    target: () => (G.economy.has('pain') ? npcT('nsona', 'Grand-mère Nsona')() : spot('boutique', 'Boutique de Ya Mado (pain)')()) },
  malonga: { npc: 'malonga', title: 'La chèvre de Papa Malonga', desc: 'Retrouve Bijou, la chèvre de Papa Malonga, près du terrain de foot, et ramène-la.', reward: '500 FCFA, Force +2',
    offer: 'Ma chèvre Bijou s\'est encore enfuie ! On l\'a vue près du terrain de foot, à l\'ouest. Ramène-la-moi, je te donne 500 FCFA.',
    target: () => { const gt = G.missions.goat; if (!gt) return null; return gt.following ? npcT('malonga', 'Papa Malonga')() : { x: gt.mesh.position.x, z: gt.mesh.position.z, label: 'Bijou la chèvre' }; } },
  junior: { npc: 'junior', title: 'La moto de Junior', desc: 'Récupère le bidon d\'essence de Junior chez Tonton Mbemba, au garage.', reward: 'Junior te prête sa moto',
    offer: 'Ma moto, c\'est ma vie, ndeko. Mais rends-moi un service : Tonton Mbemba garde mon bidon d\'essence au garage. Ramène-le-moi et je te prête la moto.',
    target: () => (G.economy.has('bidon') ? npcT('junior', 'Junior')() : npcT('tonton', 'Tonton Mbemba (bidon)')()) },
};

export class Missions {
  constructor(scene) {
    G.missions = this; this.scene = scene;
    // balise 3D
    const g = new THREE.Group();
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 40, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xf2c14e, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    col.position.y = 20; g.add(col);
    const dia = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), new THREE.MeshBasicMaterial({ color: 0xf2c14e, fog: false }));
    dia.position.y = 3.2; g.add(dia); this.dia = dia; this.col = col;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 28), new THREE.MeshBasicMaterial({ color: 0xf2c14e, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring); this.ring = ring;
    g.renderOrder = 5; scene.add(g); this.beacon = g;
    this.goat = null; this.syncGoat();
  }
  get S() { return G.state.missions; }
  get main() { return this.S.main ? MAIN[this.S.main] : null; }
  get step() { const m = this.main; return m ? m.steps[this.S.step] : null; }

  next() {
    const S = this.S, m = this.main; if (!m) return;
    const st = this.step; st?.done?.();
    S.step++;
    G.audio?.success();
    if (S.step >= m.steps.length) return this.completeMain();
    this.step.start?.(S.data);
    G.ui.toast('Nouvel objectif : ' + this.step.text, 'good');
    autosave('mission');
    this.event('check');
  }
  completeMain() {
    const S = this.S, m = this.main, id = S.main;
    m.complete?.(); S.done.push(id);
    G.ui.chapter('Mission accomplie', m.title, m.reward);
    S.main = m.nextMain; S.step = 0; S.data = {};
    if (S.main) { setTimeout(() => { G.ui.toast('Nouvelle mission : ' + MAIN[S.main].title, 'good'); this.step.start?.(S.data); this.event('check'); }, 3800); }
    else { G.state.flags.ch1done = true; setTimeout(() => G.ui.chapter('Fin du Chapitre 1', 'Ma vie à Massina', 'Continue à vivre librement à Massina. Chapitre 2 : bientôt.'), 4200); G.ui.sms('Junior', 'Bravo ndeko, tout le quartier parle de toi maintenant !'); }
    autosave('mission terminée');
  }
  event(name, payload) {
    const st = this.step;
    if (st?.ev && st.ev(name, payload, this.S.data)) this.next();
  }
  // Dialogue scripté prioritaire (histoire)
  talk(npc) {
    const st = this.step;
    const f = st?.talk?.[npc.id];
    return f ? f() : null;
  }
  // Choix supplémentaires proposés par un PNJ (missions secondaires)
  choices(npc) {
    const side = this.S.side, out = [];
    for (const [k, q] of Object.entries(SIDE)) {
      const st = side[k];
      if (q.npc === npc.id && !st) out.push({ t: `Mission : ${q.title}`, fn: () => G.dialogue.show({ name: npc.name, text: q.offer, choices: [{ t: 'J\'accepte', fn: () => this.startSide(k) }, { t: 'Pas maintenant', fn: null }] }) });
    }
    if (side.nsona === 'active' && npc.id === 'nsona' && G.economy.has('pain')) out.unshift({ t: 'Donner le pain', fn: () => { G.economy.addItem('pain', -1); this.doneSide('nsona'); G.economy.earn(400, 'Récompense de Grand-mère Nsona'); G.state.stats.reputation += 3; G.dialogue.show({ name: npc.name, text: 'Nzambe apambola yo, mon enfant ! Que Dieu te bénisse. Tiens, prends ça pour toi.', choices: [{ t: 'Matondo, Mama.', fn: null }] }); } });
    if (side.junior === 'active' && npc.id === 'tonton' && !G.economy.has('bidon')) out.unshift({ t: 'Récupérer le bidon de Junior', fn: () => { G.economy.addItem('bidon', 1); G.audio?.pickup(); G.dialogue.show({ name: npc.name, text: 'Ah, c\'est Junior qui t\'envoie ? Tiens, son bidon. Et dis-lui qu\'il me doit toujours la réparation de son frein !', choices: [{ t: 'Je lui dirai.', fn: null }] }); } });
    if (side.junior === 'active' && npc.id === 'junior' && G.economy.has('bidon')) out.unshift({ t: 'Donner le bidon', fn: () => { G.economy.addItem('bidon', -1); const ms = G.state.vehicles.moto; ms.borrowed = true; ms.fuel = Math.min(100, ms.fuel + 40); this.doneSide('junior'); G.dialogue.show({ name: npc.name, text: 'Merci ndeko ! Tiens, voilà les clés. Tu peux prendre ma moto quand tu veux, mais fais le plein et ne la casse pas ! Elle est garée devant la maison.', choices: [{ t: 'Merci Junior !', fn: () => G.ui.toast('Approche-toi de la moto et appuie sur MONTER (F) pour conduire.', 'good') }] }); } });
    if (side.malonga === 'active' && npc.id === 'malonga') out.push({ t: 'Où est ta chèvre ?', fn: () => G.dialogue.show({ name: npc.name, text: 'Elle broute près du terrain de foot, vers l\'église. Approche-toi doucement et attrape-la.', choices: [{ t: 'J\'y vais.', fn: null }] }) });
    return out;
  }
  startSide(k) {
    this.S.side[k] = 'active'; G.audio?.success();
    G.ui.toast('Mission secondaire acceptée : ' + SIDE[k].title, 'good');
    if (k === 'malonga') { this.S.goat = { x: -78, z: 101, following: false }; this.syncGoat(); }
    if (!this.main) this.S.track = k;
    autosave('mission');
  }
  doneSide(k) {
    this.S.side[k] = 'done'; G.audio?.success();
    G.ui.chapter('Mission secondaire accomplie', SIDE[k].title, SIDE[k].reward);
    autosave('mission');
  }
  activeSides() { return Object.keys(SIDE).filter((k) => this.S.side[k] === 'active'); }

  target() {
    const st = this.step;
    if (st?.target) return st.target();
    for (const k of this.activeSides()) { const t = SIDE[k].target(); if (t) return t; }
    return null;
  }
  hud() {
    const m = this.main, st = this.step;
    if (m) { const pr = st.progress?.(this.S.data); return { chapter: m.chapter, title: m.title, step: st.text, prog: pr }; }
    const sides = this.activeSides();
    if (sides.length) { const q = SIDE[sides[0]]; return { chapter: 'Mission secondaire', title: q.title, step: q.desc }; }
    return { chapter: 'Mode libre', title: 'Vivre à Massina', step: 'Travaille, économise, découvre le quartier. Parle aux voisins pour trouver des missions.' };
  }

  // ---------- chèvre ----------
  syncGoat() {
    const gs = this.S.goat;
    if (this.goat && (!gs || this.S.side.malonga !== 'active')) { this.scene.remove(this.goat.mesh); this.goat = null; }
    if (!gs || this.S.side.malonga !== 'active' || this.goat) return;
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xe8e0d0, roughness: 0.9 }), dark = new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.9 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.38, 0.8), mat); body.position.y = 0.55; g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.32), mat); head.position.set(0, 0.82, 0.5); g.add(head);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 6), dark); h.position.set(s * 0.08, 1.02, 0.45); h.rotation.x = -0.5; g.add(h); }
    const legs = [];
    for (const [x, z] of [[-0.14, 0.3], [0.14, 0.3], [-0.14, -0.3], [0.14, -0.3]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.08), dark); l.position.set(x, 0.19, z); g.add(l); legs.push(l); }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.position.set(gs.x, 0, gs.z); this.scene.add(g);
    this.goat = { mesh: g, legs, get following() { return gs.following; }, t: 0, wander: 0, h: 0 };
  }
  catchGoat() { this.S.goat.following = true; G.audio?.tone(520, 0.2, 'triangle', 0.2, 0, null, 380); G.ui.toast('Tu as attrapé Bijou ! Ramène-la chez Papa Malonga.', 'good'); }

  update(dt) {
    // balise
    const t = this.target(), P = G.player.pos;
    this.currentTarget = t;
    if (t) {
      const d = Math.hypot(t.x - P.x, t.z - P.z);
      this.beacon.visible = d > 2.2;
      this.beacon.position.set(t.x, 0, t.z);
      this.dia.position.y = 2.9 + Math.sin(G.elapsed * 2.5) * 0.18; this.dia.rotation.y += dt * 2;
      this.col.visible = d > 12; this.col.material.opacity = clamp((d - 12) / 30, 0, 0.22);
      this.ring.scale.setScalar(1 + Math.sin(G.elapsed * 3) * 0.08);
      this.dist = d;
    } else { this.beacon.visible = false; this.dist = null; }
    // chèvre
    const gt = this.goat;
    if (gt) {
      const gs = this.S.goat, m = gt.mesh;
      let tx = null, tz = null, sp = 0;
      if (gs.following) {
        const d = Math.hypot(P.x - m.position.x, P.z - m.position.z);
        if (d > 1.8) { tx = P.x; tz = P.z; sp = Math.min(6, 1.5 + d * 0.9); }
        if (d > 40) { m.position.set(P.x - 1.5, 0, P.z - 1.5); }
        const mal = G.npcs.byId.malonga, dm = Math.hypot(mal.pos.x - m.position.x, mal.pos.z - m.position.z);
        if (dm < 5) {
          this.doneSide('malonga'); G.economy.earn(500, 'Récompense de Papa Malonga'); G.state.stats.force = Math.min(100, G.state.stats.force + 2);
          G.ui.bubble(mal, 'Bijou ! Ma chérie ! Merci beaucoup, mon fils !', 4);
          this.S.goat = { x: mal.pos.x + 2, z: mal.pos.z + 2.5, following: false, home: true };
          this.scene.remove(m); this.goat = null; return;
        }
      } else {
        gt.wander -= dt;
        if (gt.wander <= 0) { gt.wander = 2 + Math.random() * 3; gt.h = Math.random() * Math.PI * 2; gt.moving = Math.random() < 0.5; }
        if (gt.moving) { tx = m.position.x + Math.sin(gt.h); tz = m.position.z + Math.cos(gt.h); sp = 0.7; }
        // la chèvre s'éloigne si on court vers elle
        const d = Math.hypot(P.x - m.position.x, P.z - m.position.z);
        if (d < 4 && G.player.running) { tx = m.position.x + (m.position.x - P.x); tz = m.position.z + (m.position.z - P.z); sp = 4.5; if (!gt.warn) { gt.warn = 1; G.ui.toast('Bijou s\'enfuit ! Approche-toi en marchant doucement.', ''); } }
      }
      if (tx !== null) {
        const dx = tx - m.position.x, dz = tz - m.position.z, l = Math.hypot(dx, dz) || 1;
        m.position.x += (dx / l) * sp * dt; m.position.z += (dz / l) * sp * dt;
        resolveCircle(G.world, m.position, 0.35, 0);
        m.rotation.y = angleLerp(m.rotation.y, Math.atan2(dx, dz), clamp(dt * 6, 0, 1));
        gt.t += dt * sp * 4;
        gt.legs.forEach((lg, i) => { lg.rotation.x = Math.sin(gt.t + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.5; });
      }
      gs.x = +m.position.x.toFixed(2); gs.z = +m.position.z.toFixed(2);
    }
  }
}
