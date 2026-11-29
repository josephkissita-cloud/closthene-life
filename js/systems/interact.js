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
      { k: 'tv', r: 1.8, label: 'Télévision : chaîne musicale ou émission', fn: () => G.music.device('tv') },
      { k: 'speakers', r: 1.3, label: 'Enceintes Bluetooth : connecter le téléphone', fn: () => G.music.device('speaker') },
      { k: 'radioMaman', r: 1.3, label: 'Poste radio de Maman', fn: () => G.music.device('radio') },
      { k: 'boutique', r: 2.0, label: 'Boutique « Chez Ya Mado »', fn: () => U().openShop('boutique') },
      { k: 'friperie', r: 2.0, label: 'Friperie « La Sape »', fn: () => U().openShop('friperie') },
      { k: 'coiffeur', r: 2.0, label: 'Salon de coiffure', fn: () => U().openShop('coiffeur') },
      { k: 'nganda', r: 2.0, label: 'Comptoir du nganda', fn: () => U().openShop('nganda') },
      { k: 'pharmacie', r: 2.0, label: 'Pharmacie du Peuple', fn: () => U().openShop('pharmacie') },
      { k: 'beignets', r: 1.8, label: 'Acheter des beignets', fn: () => U().openShop('beignets') },
      { k: 'pump', r: 2.4, label: 'Pompe : faire le plein de la moto', fn: () => G.jobs.fuelMenu() },
      { k: 'pump2', r: 2.4, label: 'Pompe : faire le plein de la moto', fn: () => G.jobs.fuelMenu() },
      { k: 'garage', r: 2.2, label: 'Garage : réparer la moto', fn: () => G.jobs.repairMenu() },
      { k: 'classroom', r: 1.6, label: 'S\'asseoir à ta place et suivre le cours', fn: () => G.school.attend() },
      { k: 'concession', r: 2.6, label: 'Auto Occasion Mfilou : voir les voitures', fn: () => G.vehicles.dealer() },
      { k: 'hopital', r: 2.0, label: 'Accueil du centre de santé (1 500 FCFA)', fn: () => L.heal() },
      { k: 'eglise', r: 2.4, label: 'Prier un moment', fn: () => L.pray() },
    ].filter((o) => S[o.k] || console.warn('spot manquant', o.k)).map((o) => ({ ...o, x: S[o.k].x, z: S[o.k].z }));
  }

  gather() {
    const P = G.player, out = [];
    if (P.sleeping) return [{ x: P.pos.x, z: P.pos.z, r: 99, label: 'Se lever', fn: () => G.life.wake() }];
    if (G.vehicles.driving) return out;
    if (G.city?.riding) { G.city.candidates(out); return out; }
    if (P.seat) out.push({ x: P.pos.x, z: P.pos.z, r: 99, pri: 5, label: 'Se lever', fn: () => { const st = P.seat; P.seat = null; st.end?.(); } });
    for (const o of this.statics) out.push(o);
    G.city?.candidates(out);
    const SO = G.social;
    if (SO) {
      const d = G.world.spots.dPlayer;
      if (d && SO.mealSlot() && SO.familyAtTable().length) out.push({ x: d.x, z: d.z, r: 1.8, pri: -0.6, label: 'Passer à table avec la famille', fn: () => SO.familyMeal() });
      const f = G.world.spots.fete;
      if (f && SO.partyOn()) out.push({ x: f.x, z: f.z, r: 6, pri: 1, label: 'Danser à la fête du quartier', fn: () => SO.dance() });
    }
    G.jobs.candidates(out);
    // chèvre
    const gt = G.missions.goat; if (gt && !gt.following) out.push({ x: gt.mesh.position.x, z: gt.mesh.position.z, r: 1.8, label: 'Attraper Bijou la chèvre', fn: () => G.missions.catchGoat() });
    // pièces : ramassage par proximité
    for (const c of G.state.coins) if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 1.0) G.life.pickCoin(c);
    // PNJ
    const n = G.npcs.nearest(P.pos, 2.3, (n) => !n.def.moto || true);
    if (n) out.push({ x: n.pos.x, z: n.pos.z, r: 2.3, pri: -0.4, label: `Parler à ${n.name}`, fn: () => G.dialogue.start(n) });
    const v = G.vehicles.vehicleAt(P.pos);
    if (v) { const ok = G.vehicles.owned(v); out.push({ x: v.pos.x, z: v.pos.z, r: 4, pri: 0.3, label: ok ? `${v.label} : ${v.kind === 'car' ? 'prendre le volant' : 'monter'} (F / MONTER)` : `${v.label}${v.price ? ' — ' + v.price.toLocaleString('fr-FR') + ' FCFA' : ''}`, fn: () => this.vehicle() }); }
    return out;
  }

  vehicle() {
    const V = G.vehicles;
    if (V.driving) { V.exit(); return; }
    if (G.player.sleeping) return;
    if (G.city?.riding) { G.city.alight(); return; }
    const bus = G.city?.canBoard(G.player.pos);
    if (V.vehicleAt(G.player.pos)) V.enter();
    else if (bus) G.city.board(bus);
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
      this.promptEl.classList.add('hidden');
    } else this.promptEl.classList.add('hidden');
    document.getElementById('tb-act').classList.toggle('ready', !!best);
    const C = G.city, nv = G.vehicles.driving ? '' : C?.riding ? (C.riding.state === 'dwell' ? 'DESCENDRE' : '') : (G.vehicles.vehicleAt(P.pos) || C?.canBoard(P.pos)) ? 'MONTER' : '';
    if (this._vehLbl !== nv) { this._vehLbl = nv; const tb = document.getElementById('tb-veh'); if (nv) tb.textContent = nv; tb.classList.toggle('ready', !!nv); }
    if (best?.hold) { if (input.actHeld) best.fn(dt); input.consume('act'); return; }
    if (input.consume('act')) {
      if (best) { best.fn(); G.audio?.click(0.5); }
      else if (!G.vehicles.driving) G.ui.toast('Rien à faire ici. Approche-toi d\'une personne ou d\'un objet.', '');
    }
  }
}
