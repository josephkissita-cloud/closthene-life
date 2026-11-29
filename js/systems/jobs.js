// Petits boulots de Massina : livraison de beignets, lavage de voiture, porteur au marché,
// revente de crédit, cours au lycée, essence et réparation de la moto.
import { G, fmt, pick, rand, clamp } from '../core/G.js';
import { autosave } from '../core/state.js';

const absH = () => G.state.day * 24 + (G.state.time % 24);

const CLIENTS = [
  ['nsona', 'Grand-mère Nsona'], ['malonga', 'Papa Malonga'], ['police', 'Sergent Mavoungou'], ['garage', 'Garage de Tonton'],
  ['coiffeurVendor', 'Salon de Ya Serge'], ['ngandaVendor', 'Nganda Le Bon Coin'], ['market', 'Maman Bilongo au marché'], ['pump', 'Bertin le pompiste'], ['friperieVendor', 'Ya Chancelvie'],
];
const SACK_DEST = [{ x: -22, z: -6.6, label: 'Taxi d\'une cliente (avenue)' }, { x: -16, z: 7.4, label: 'Boutique de Ya Mado' }, { x: 2.5, z: -6.6, label: 'Arrêt de bus (avenue)' }];

export class Jobs {
  constructor() {
    G.jobs = this; this.active = null;
    this.hud = document.getElementById('job-hud');
    this.titleEl = document.getElementById('job-title'); this.infoEl = document.getElementById('job-info'); this.progEl = document.querySelector('#job-prog i');
  }
  cd(id) { return Math.max(0, (G.state.jobs.cooldowns[id] || 0) - absH()); }
  setCd(id, h) { G.state.jobs.cooldowns[id] = absH() + h; }
  busyMsg() { return { t: 'Travail (déjà occupé)', fn: () => G.ui.toast('Termine d\'abord ton travail en cours : ' + this.active.title, 'bad') }; }

  choices(npc) {
    const out = [];
    const offer = (id, label, start) => {
      if (this.active) { if (this.active.id === id && this.active.giver === npc.id) out.push({ t: 'Abandonner le travail', fn: () => this.cancel('Travail abandonné.') }); else out.push(this.busyMsg()); return; }
      const c = this.cd(id);
      if (c > 0) out.push({ t: label, fn: () => G.dialogue.show({ name: npc.name, text: `Pas de travail pour l'instant. Reviens dans ${Math.ceil(c)} h.`, choices: [{ t: 'D\'accord', fn: null }] }) });
      else out.push({ t: label, fn: start });
    };
    if (npc.id === 'ngudi') offer('beignets', 'Travail : livrer des beignets (100 FCFA / livraison)', () => this.startBeignets());
    if (npc.id === 'tonton') offer('wash', 'Travail : laver la voiture d\'un client (300 FCFA)', () => this.startWash());
    if (npc.id === 'bilongo') offer('sack', 'Travail : porter des sacs de manioc (250 FCFA)', () => this.startSack());
    return out;
  }

  // ---------- livraison de beignets ----------
  startBeignets() {
    const list = CLIENTS.slice().sort(() => Math.random() - 0.5).slice(0, 3).map(([k, name]) => { const s = G.world.spots[k]; return { x: s.x, z: s.z, label: name }; });
    this.active = { id: 'beignets', giver: 'ngudi', title: 'Livraison de beignets', list, done: 0, t: 0, limit: 300, pay: 0 };
    G.player.setCarry('basin');
    G.dialogue.show({ name: 'Mama Ngudi', text: `Tiens la bassine. Livre ces beignets à : ${list.map((l) => l.label).join(', ')}. 100 FCFA par livraison, et 50 de bonus si tu fais vite !`, choices: [{ t: 'J\'y vais !', fn: null }] });
  }
  // ---------- lavage ----------
  startWash() {
    this.active = { id: 'wash', giver: 'tonton', title: 'Lavage de voiture', prog: 0 };
    G.dialogue.show({ name: 'Tonton Mbemba', text: 'La voiture blanche, là, devant le garage. Prends le seau et frotte bien (maintiens AGIR). Je veux qu\'elle brille !', choices: [{ t: 'Au travail !', fn: null }] });
  }
  // ---------- porteur ----------
  startSack() {
    this.active = { id: 'sack', giver: 'bilongo', title: 'Porteur au marché', trips: 0, carrying: false, dest: null };
    G.dialogue.show({ name: 'Maman Bilongo', text: 'Deux sacs de manioc à porter pour mes clientes. Prends un sac à mon étal et porte-le sur la tête jusqu\'à la destination. 250 FCFA les deux voyages.', choices: [{ t: 'C\'est parti', fn: null }] });
  }

  target() {
    const a = this.active; if (!a) return null;
    if (a.id === 'beignets') return a.list[a.done];
    if (a.id === 'wash') return { ...G.world.spots.washCar, label: 'Voiture à laver' };
    if (a.id === 'sack') return a.carrying ? a.dest : { ...G.world.spots.market, label: 'Étal de Maman Bilongo (sac)' };
  }

  candidates(out) {
    const a = this.active; if (!a) return;
    const t = this.target();
    if (a.id === 'beignets') out.push({ x: t.x, z: t.z, r: 2.6, pri: -1.5, label: `Livrer les beignets à ${t.label}`, fn: () => this.deliver() });
    if (a.id === 'wash') out.push({ x: t.x, z: t.z, r: 3.0, pri: -1.5, label: 'Maintenir pour laver la voiture', hold: true, fn: (dt) => this.scrub(dt) });
    if (a.id === 'sack') out.push(a.carrying ? { x: t.x, z: t.z, r: 2.6, pri: -1.5, label: 'Déposer le sac', fn: () => this.dropSack() } : { x: t.x, z: t.z, r: 2.6, pri: -1.5, label: 'Prendre un sac de manioc', fn: () => this.pickSack() });
  }
  deliver() {
    const a = this.active; a.done++; a.pay += 100; G.audio?.pickup();
    G.ui.toast(`Livraison ${a.done}/3 effectuée.`, 'good');
    if (a.done >= 3) {
      const fast = a.t < a.limit;
      this.finish('beignets', a.pay + (fast ? 50 : 0), fast ? 'Livraison de beignets (+ bonus rapidité)' : 'Livraison de beignets', 3);
      G.state.needs.energie = Math.max(0, G.state.needs.energie - 5);
    }
  }
  scrub(dt) {
    const a = this.active; a.prog += dt / 8;
    G.player.setPose('scrub', 0.25);
    if (Math.random() < dt * 3) G.audio?.scrub();
    if (a.prog >= 1) { const n = G.state.needs; n.hygiene = Math.max(0, n.hygiene - 10); n.energie = Math.max(0, n.energie - 6); this.finish('wash', 300, 'Lavage de voiture chez Tonton', 2); G.world.washCarMesh && (G.world.washCarMesh.userData.clean = 1); }
  }
  pickSack() { const a = this.active; a.carrying = true; a.dest = pick(SACK_DEST); G.player.setCarry('sack'); G.audio?.pickup(); G.ui.toast('Sac sur la tête ! Destination : ' + a.dest.label, ''); }
  dropSack() {
    const a = this.active; a.carrying = false; a.trips++; G.player.setCarry(null); G.audio?.thud();
    G.state.needs.energie = Math.max(0, G.state.needs.energie - 5); G.state.stats.force = Math.min(100, G.state.stats.force + 1);
    if (a.trips >= 2) this.finish('sack', 250, 'Porteur au marché de Massina', 2);
    else G.ui.toast('Voyage 1/2 terminé. Retourne chercher le deuxième sac.', 'good');
  }
  finish(id, pay, label, cdH) {
    this.active = null; G.player.setCarry(null); this.setCd(id, cdH);
    G.state.stats.jobsDone++;
    G.economy.earn(pay, label);
    G.audio?.success();
  }
  cancel(reason) { if (!this.active) return; this.active = null; G.player.setCarry(null); if (reason) G.ui.toast(reason, 'bad'); }

  // ---------- revente de crédit ----------
  sellCredit(npc) {
    const s = G.state, chance = 0.48 + s.stats.charisme / 250 + (s.needs.hygiene < 25 ? -0.25 : 0) + (s.stats.reputation > 10 ? 0.08 : 0);
    npc.creditCd = 90;
    if (Math.random() < chance) {
      G.economy.addItem('credit', -1); s.stats.creditSold++;
      G.economy.earn(500, 'Vente de crédit à un passant');
      G.missions.event('credit');
      G.dialogue.show({ name: npc.name, text: pick(['Ah ça tombe bien, je n\'avais plus d\'unités ! Tiens.', 'D\'accord, donne une carte de 500.', 'Merci, je dois appeler ma mère au village.']), choices: [{ t: 'Merci, bonne journée', fn: null }] });
    } else {
      G.dialogue.show({ name: npc.name, text: pick(['Non merci, j\'ai déjà du crédit.', 'Je n\'ai pas d\'argent sur moi.', s.needs.hygiene < 25 ? 'Euh… va d\'abord te laver, toi.' : 'Pas aujourd\'hui.']), choices: [{ t: 'Tant pis', fn: null }] });
    }
  }
  // ---------- cours au lycée ----------
  attendClass() {
    const s = G.state, h = s.time % 24, wd = ((s.day - 1) % 7) < 5;
    if (!s.flags.enrolled) { G.ui.toast('Tu n\'es pas inscrit. Va voir le Directeur Nkounkou (5 000 FCFA).', 'bad'); return; }
    if (!wd || h < 7 || h >= 16) { G.ui.toast('Pas de cours maintenant. Les cours ont lieu du lundi au vendredi, de 7h à 16h.', 'bad'); return; }
    if (s.flags['cours' + s.day]) { G.ui.toast('Tu as déjà assisté au cours aujourd\'hui.', ''); return; }
    G.ui.fade(() => {
      s.flags['cours' + s.day] = true; G.life.advanceTime(2); G.life.applyHours(2);
      s.stats.education = Math.min(100, s.stats.education + 5); s.needs.energie = Math.max(0, s.needs.energie - 8);
      G.ui.toast('Cours de Mme Itoua : philosophie et mathématiques. Éducation +5.', 'good');
      G.missions.event('class');
    });
  }
  // ---------- essence ----------
  fuelMenu() {
    const ms = G.state.vehicles.moto, mt = G.vehicles.moto, st = G.world.places.station;
    if (!ms.borrowed && !ms.owned) { G.ui.toast('Tu n\'as pas de véhicule.', 'bad'); return; }
    if (Math.hypot(mt.pos.x - st.x, mt.pos.z - st.z) > 14) { G.ui.toast('Amène d\'abord la moto à la Station Massina.', 'bad'); return; }
    const PER = 0.08; // litres par % de réservoir (réservoir de 8 L)
    const full = Math.ceil((100 - ms.fuel) * PER * 650);
    G.ui.modal('Station Massina — 650 FCFA / L', `
      <p class="muted">Réservoir : <b>${Math.round(ms.fuel)} %</b> (8 L)</p>
      <div class="list">
        <div class="item"><div class="grow"><b>1 litre</b><small>+12 % de réservoir</small></div><span class="price">650</span><button class="btn sm" data-f="1">Acheter</button></div>
        <div class="item"><div class="grow"><b>Faire le plein</b><small>${((100 - ms.fuel) * PER).toFixed(1)} L</small></div><span class="price">${fmt(full)}</span><button class="btn sm primary" data-f="full">Acheter</button></div>
      </div>`, (body) => {
      body.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => {
        if (b.dataset.f === '1') { if (ms.fuel >= 99) return; if (G.economy.spend(650, 'Essence (1 L)')) ms.fuel = Math.min(100, ms.fuel + 12.5); }
        else if (full > 0 && G.economy.spend(full, 'Plein d\'essence')) ms.fuel = 100;
        G.audio?.pickup(); G.ui.closeModal(); this.fuelMenu();
      }));
    });
  }
  // ---------- réparation ----------
  repairMenu() {
    const ms = G.state.vehicles.moto, mt = G.vehicles.moto, gp = G.world.spots.garage;
    if (!ms.borrowed && !ms.owned) { G.ui.toast('Tu n\'as pas encore de moto à réparer.', 'bad'); return; }
    if (Math.hypot(mt.pos.x - gp.x, mt.pos.z - gp.z) > 14) { G.ui.toast('Amène la moto devant le garage de Tonton.', 'bad'); return; }
    const cost = Math.ceil((100 - ms.cond) * 30);
    if (cost <= 0) { G.ui.toast('La moto est en parfait état.', 'good'); return; }
    G.dialogue.show({ name: 'Tonton Mbemba', text: `La moto est à ${Math.round(ms.cond)} %. Pour tout remettre à neuf : ${fmt(cost)} FCFA.`, choices: [{ t: `Payer ${fmt(cost)} FCFA`, fn: () => { if (G.economy.spend(cost, 'Réparation de la moto')) { ms.cond = 100; G.audio?.success(); G.ui.toast('Moto réparée : 100 %.', 'good'); } } }, { t: 'Non merci', fn: null }] });
  }

  update(dt) {
    const a = this.active;
    this.hud.classList.toggle('hidden', !a);
    if (!a) return;
    this.titleEl.textContent = a.title;
    if (a.id === 'beignets') {
      a.t += dt; const left = Math.max(0, a.limit - a.t);
      this.infoEl.textContent = `Livraisons ${a.done}/3 · ${left > 0 ? `bonus encore ${Math.ceil(left)} s` : 'bonus perdu'} → ${a.list[a.done].label}`;
      this.progEl.style.width = (a.done / 3 * 100) + '%';
      if (G.player.carrying !== 'basin' && !G.vehicles.driving) G.player.setCarry('basin');
    } else if (a.id === 'wash') {
      this.infoEl.textContent = 'Maintiens AGIR près de la voiture'; this.progEl.style.width = (a.prog * 100) + '%';
    } else if (a.id === 'sack') {
      this.infoEl.textContent = `Voyages ${a.trips}/2 · ${a.carrying ? '→ ' + a.dest.label : 'Prends un sac à l\'étal'}`; this.progEl.style.width = (a.trips / 2 * 100) + '%';
      if (a.carrying && G.vehicles.driving) { a.carrying = false; G.player.setCarry(null); G.ui.toast('Le sac est tombé ! Retourne en chercher un.', 'bad'); }
    }
  }
}
