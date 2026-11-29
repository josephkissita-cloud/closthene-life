// Interactions contextuelles : trouve l'action la plus proche (objet, PNJ, boulot…)
// et l'exécute avec E / bouton AGIR. Gère aussi MONTER/DESCENDRE de la moto.
import { G } from '../core/G.js';

export class Interact {
  constructor() {
    G.interact = this;
    this.promptEl = document.getElementById('prompt'); this.textEl = document.getElementById('prompt-text');
    this.kbd = this.promptEl.querySelector('kbd');
    this.cur = null; this.holdT = 0;
    const S = G.world.spots, L = G.life, U = () => G.ui;
    this.statics = [
      { k: 'bed', r: 1.8, label: 'Dormir', fn: () => L.sleep() },
      { k: 'wardrobe', r: 1.6, label: 'Armoire : changer de tenue', fn: () => U().openWardrobe() },
      { k: 'waterJar', r: 1.5, label: 'Boire de l\'eau au fût', fn: () => L.drinkJar() },
      { k: 'kitchen', r: 1.7, label: 'Manger le repas de Maman', fn: () => { const r = L.eatMeal(); G.ui.toast(r.msg, r.ok ? 'good' : 'bad'); if (r.ok) G.missions.event('eat'); } },
      { k: 'shower', r: 1.6, label: 'Se laver à la douche', fn: () => L.shower() },
      { k: 'studyDesk', r: 1.5, label: 'Étudier (1 h)', fn: () => L.study() },
      { k: 'tv', r: 1.8, label: 'Regarder la télé (1 h)', fn: () => L.watchTV() },
      { k: 'boutique', r: 2.0, label: 'Boutique « Chez Ya Mado »', fn: () => U().openShop('boutique') },
      { k: 'friperie', r: 2.0, label: 'Friperie « La Sape »', fn: () => U().openShop('friperie') },
      { k: 'coiffeur', r: 2.0, label: 'Salon de coiffure', fn: () => U().openShop('coiffeur') },
      { k: 'nganda', r: 2.0, label: 'Comptoir du nganda', fn: () => U().openShop('nganda') },
      { k: 'pharmacie', r: 2.0, label: 'Pharmacie du Peuple', fn: () => U().openShop('pharmacie') },
      { k: 'beignets', r: 1.8, label: 'Acheter des beignets', fn: () => U().openShop('beignets') },
      { k: 'pump', r: 2.4, label: 'Pompe : faire le plein de la moto', fn: () => G.jobs.fuelMenu() },
      { k: 'pump2', r: 2.4, label: 'Pompe : faire le plein de la moto', fn: () => G.jobs.fuelMenu() },
      { k: 'garage', r: 2.2, label: 'Garage : réparer la moto', fn: () => G.jobs.repairMenu() },
      { k: 'classroom', r: 2.6, label: 'Assister au cours (2 h)', fn: () => G.jobs.attendClass() },
      { k: 'hopital', r: 2.0, label: 'Accueil du centre de santé (1 500 FCFA)', fn: () => L.heal() },
      { k: 'eglise', r: 2.4, label: 'Prier un moment', fn: () => L.pray() },
    ].map((o) => ({ ...o, x: S[o.k].x, z: S[o.k].z }));
  }

  gather() {
    const P = G.player, out = [];
    if (P.sleeping) return [{ x: P.pos.x, z: P.pos.z, r: 99, label: 'Se lever', fn: () => G.life.wake() }];
    if (G.vehicles.driving) return out;
    for (const o of this.statics) out.push(o);
    G.jobs.candidates(out);
    // chèvre
    const gt = G.missions.goat; if (gt && !gt.following) out.push({ x: gt.mesh.position.x, z: gt.mesh.position.z, r: 1.8, label: 'Attraper Bijou la chèvre', fn: () => G.missions.catchGoat() });
    // pièces : ramassage par proximité
    for (const c of G.state.coins) if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 1.0) G.life.pickCoin(c);
    // PNJ
    const n = G.npcs.nearest(P.pos, 2.3, (n) => !n.def.moto || true);
    if (n) out.push({ x: n.pos.x, z: n.pos.z, r: 2.3, pri: -0.4, label: `Parler à ${n.name}`, fn: () => G.dialogue.start(n) });
    if (G.vehicles.nearMoto(P.pos)) out.push({ x: G.vehicles.moto.pos.x, z: G.vehicles.moto.pos.z, r: 2.3, pri: 0.3, label: 'Moto de Junior : appuie sur MONTER (F)', fn: () => this.vehicle() });
    return out;
  }

  vehicle() {
    const V = G.vehicles;
    if (V.driving) { V.exit(); return; }
    if (G.player.sleeping) return;
    if (V.nearMoto(G.player.pos)) V.enter();
    else G.ui.toast('Aucun véhicule à proximité.', 'bad');
  }

  update(dt, input) {
    const P = G.player;
    if (G.mode !== 'play') { this.promptEl.classList.add('hidden'); return; }
    if (input.consume('veh')) this.vehicle();
    const list = this.gather();
    let best = null, bd = 1e9;
    for (const o of list) {
      const d = Math.hypot(o.x - P.pos.x, o.z - P.pos.z);
      if (d > o.r) continue;
      // les objets de la maison ne sont accessibles que de l'intérieur (et inversement)
      const v = d + (o.pri || 0);
      if (v < bd) { bd = v; best = o; }
    }
    this.cur = best;
    if (best) {
      this.promptEl.classList.remove('hidden');
      this.textEl.textContent = best.label;
      this.kbd.textContent = input.isTouch ? 'AGIR' : 'E';
    } else if (G.vehicles.driving) {
      this.promptEl.classList.remove('hidden'); this.kbd.textContent = input.isTouch ? 'MONTER' : 'F'; this.textEl.textContent = 'Descendre de la moto';
    } else this.promptEl.classList.add('hidden');
    document.getElementById('tb-act').classList.toggle('ready', !!best);
    document.getElementById('tb-veh').textContent = G.vehicles.driving ? 'DESCENDRE' : 'MONTER';
    document.getElementById('tb-veh').classList.toggle('ready', G.vehicles.driving || G.vehicles.nearMoto(P.pos));
    if (best?.hold) { if (input.actHeld) best.fn(dt); input.consume('act'); return; }
    if (input.consume('act')) {
      if (best) { best.fn(); G.audio?.click(0.5); }
      else if (!G.vehicles.driving) G.ui.toast('Rien à faire ici. Approche-toi d\'une personne ou d\'un objet.', '');
    }
  }
}
