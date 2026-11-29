// Vie quotidienne : temps qui passe, besoins (faim, soif, énergie, hygiène, santé), météo,
// sommeil, repas de Maman, pièces trouvées par terre, événements aléatoires.
import * as THREE from 'three';
import { G, clamp, rand, randi, pick, fmt, DAYS } from '../core/G.js';
import { autosave } from '../core/state.js';

const DECAY = { faim: 4.0, soif: 5.6, energie: 3.0, hygiene: 2.4 };
export const MINUTES_PER_SECOND = 1; // 1 seconde réelle = 1 minute de jeu

export class Life {
  constructor(scene) {
    this.scene = scene; this.warned = {}; this.eventT = rand(60, 140); this.coinMeshes = [];
    this.coinGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.02, 14);
    this.coinMat = new THREE.MeshStandardMaterial({ color: 0xe8c45a, metalness: 0.9, roughness: 0.25, emissive: 0x4a3a10, emissiveIntensity: 0.6 });
    this.syncCoins();
  }
  get hour() { return G.state.time % 24; }
  dayName() { return DAYS[(G.state.day - 1) % 7]; }
  isWeekend() { return ((G.state.day - 1) % 7) >= 5; }

  applyHours(h, mult = {}) {
    const n = G.state.needs;
    for (const k of Object.keys(DECAY)) n[k] = clamp(n[k] - DECAY[k] * h * (mult[k] ?? 1), 0, 100);
    if (n.faim <= 0 || n.soif <= 0) n.sante = clamp(n.sante - 7 * h, 0, 100);
    else if (n.energie <= 0) n.sante = clamp(n.sante - 3 * h, 0, 100);
    else if (n.faim > 45 && n.soif > 45 && n.energie > 30) n.sante = clamp(n.sante + 1.5 * h, 0, 100);
    if (n.hygiene < 10) n.sante = clamp(n.sante - 0.8 * h, 0, 100);
  }
  advanceTime(hours) {
    const s = G.state; s.time += hours;
    while (s.time >= 24) { s.time -= 24; s.day++; this.newDay(); }
    this.weatherTick(hours);
  }
  newDay() {
    G.state.meals = {}; this.syncCoins(true);
    G.ui?.toast(`Jour ${G.state.day} — ${this.dayName()}`, 'good');
    G.missions?.event('day');
  }

  update(dt) {
    const s = G.state, P = G.player;
    const hours = (dt * MINUTES_PER_SECOND) / 60;
    this.advanceTime(hours);
    // besoins
    const run = P.running ? 1 : 0, drive = G.vehicles.driving ? 1 : 0;
    this.applyHours(hours, { energie: 1 + run * 7 - drive * 0.4, soif: 1 + run * 2.5, hygiene: 1 + run * 3, faim: 1 + run * 0.8 });
    if (P.inside || G.state.weather !== 'pluie') {} else s.needs.hygiene = clamp(s.needs.hygiene + hours * 1.5, 0, 100);
    // alertes
    const n = s.needs;
    const warn = (k, msg) => { if (n[k] < 18 && !this.warned[k]) { this.warned[k] = true; G.ui.toast(msg, 'bad'); G.audio?.bad(); } if (n[k] > 35) this.warned[k] = false; };
    warn('faim', 'Tu as faim. Mange quelque chose (cuisine de Maman, beignets, pain…).');
    warn('soif', 'Tu as soif. Bois de l\'eau (fût à la maison ou sachet d\'eau).');
    warn('energie', 'Tu es épuisé. Va dormir dans ton lit.');
    warn('hygiene', 'Tu sens mauvais… Va te laver à la douche de la cour.');
    if (n.sante <= 0 && !this.fainting) this.faint();
    // repas
    const h = this.hour;
    for (const [slot, a, b] of [['midi', 12, 14], ['soir', 19, 21]]) {
      if (h >= a && h < b && !s.meals[slot + 'Msg']) { s.meals[slot + 'Msg'] = true; G.ui.sms('Maman', slot === 'midi' ? 'Le foufou et le saka-saka sont prêts. Viens manger à la cuisine.' : 'Le repas du soir est prêt mon fils. Poisson salé et chikwangue.'); }
    }
    // pièces qui brillent
    for (const c of this.coinMeshes) {
      c.rotation.y += dt * 3; c.position.y = 0.25 + Math.sin(G.elapsed * 3 + c.position.x) * 0.06;
    }
    // événements aléatoires
    this.eventT -= dt;
    if (this.eventT <= 0 && G.mode === 'play') { this.eventT = rand(110, 220); this.randomEvent(); }
  }

  weatherTick(hours) {
    const s = G.state; s.weatherTimer -= hours;
    if (s.weatherTimer <= 0) {
      const prev = s.weather, r = Math.random();
      s.weather = r < 0.55 ? 'clair' : r < 0.8 ? 'nuageux' : 'pluie';
      s.weatherTimer = s.weather === 'pluie' ? rand(0.8, 2.2) : rand(2.5, 6);
      if (s.weather === 'pluie' && prev !== 'pluie') { G.ui?.toast('La pluie arrive sur Massina. Les passants courent se mettre à l\'abri.', ''); }
    }
  }

  // ---------- actions ----------
  sleep() {
    const P = G.player, s = G.state, h = this.hour;
    let dur;
    if (h >= 19 || h < 5) dur = ((24 + 6.0 - h) % 24) || 8; else dur = 3;
    if (s.needs.energie > 85 && dur < 4) { G.ui.toast('Tu n\'es pas fatigué.', ''); return; }
    G.ui.fade(() => {
      this.advanceTime(dur);
      this.applyHours(dur, { faim: 0.4, soif: 0.4, energie: 0, hygiene: 0.5 });
      s.needs.energie = clamp(s.needs.energie + dur * 13, 0, 100);
      s.needs.sante = clamp(s.needs.sante + dur * 2, 0, 100);
      P.sleeping = true; s.flags.asleep = true; G.player.setCarry(null);
      G.ui.toast(dur > 4 ? `Tu as dormi ${Math.round(dur)} h. Bonjour, ${this.dayName()} !` : 'Petite sieste de 3 h.', 'good');
      autosave('sommeil');
    });
  }
  wake() { const P = G.player; P.sleeping = false; G.state.flags.asleep = false; P.teleport(23.3, 25.8, -Math.PI / 2); G.missions?.event('wake'); }
  eatMeal() {
    const s = G.state, h = this.hour;
    const slot = h >= 6 && h < 9 ? 'matin' : h >= 12 && h < 15 ? 'midi' : h >= 19 && h < 22 ? 'soir' : null;
    if (!slot) return { ok: false, msg: 'Le repas n\'est pas prêt. Maman cuisine le matin (6h-9h), à midi (12h-15h) et le soir (19h-22h).' };
    if (s.meals[slot]) return { ok: false, msg: 'Tu as déjà mangé ce repas. Il faut en laisser pour les autres !' };
    s.meals[slot] = true;
    s.needs.faim = clamp(s.needs.faim + 45, 0, 100); s.needs.soif = clamp(s.needs.soif + 10, 0, 100);
    G.audio?.pickup();
    const plat = { matin: 'du thé et du pain', midi: 'du foufou avec du saka-saka', soir: 'du poisson salé avec de la chikwangue' }[slot];
    return { ok: true, msg: `Tu manges ${plat}. Faim +45.` };
  }
  drinkJar() { const n = G.state.needs; n.soif = clamp(n.soif + 35, 0, 100); G.audio?.pickup(); G.ui.toast('Tu bois de l\'eau du fût. Soif +35.', 'good'); }
  shower() {
    const n = G.state.needs, soap = G.economy.has('savon');
    G.ui.fade(() => {
      this.advanceTime(0.25);
      n.hygiene = soap ? 100 : clamp(n.hygiene + 60, 0, 100);
      if (soap) G.economy.addItem('savon', -1);
      G.ui.toast(soap ? 'Douche avec savon : tu es tout propre ! Hygiène 100.' : 'Douche à l\'eau du seau. Hygiène +60. (Un savon ferait mieux.)', 'good');
      G.missions?.event('shower');
    });
  }
  study() {
    const s = G.state;
    if (s.needs.energie < 15) { G.ui.toast('Trop fatigué pour étudier.', 'bad'); return; }
    G.ui.fade(() => {
      this.advanceTime(1); this.applyHours(1);
      s.needs.energie = clamp(s.needs.energie - 6, 0, 100);
      s.stats.education = Math.min(100, s.stats.education + 2);
      G.ui.toast('Tu révises pendant 1 h. Éducation +2.', 'good');
      G.missions?.event('study');
    });
  }
  watchTV() {
    G.ui.fade(() => { this.advanceTime(1); this.applyHours(1, { energie: 0.3 }); G.state.needs.energie = clamp(G.state.needs.energie + 3, 0, 100);
      G.ui.toast(pick(['Télé Congo : le journal parle des travaux sur la RN1.', 'Un match des Diables Rouges ! Le quartier crie à chaque action.', 'Un clip de rumba passe. Malachie danse dans le salon.']), ''); });
  }
  pray() {
    const s = G.state; if (s.flags['priere' + s.day]) { G.ui.toast('Tu as déjà prié aujourd\'hui.', ''); return; }
    s.flags['priere' + s.day] = true;
    G.ui.fade(() => { this.advanceTime(0.5); s.stats.charisme = Math.min(100, s.stats.charisme + 1); s.stats.reputation += 1; G.ui.toast('Tu pries un moment. Tu te sens apaisé. Charisme +1, Réputation +1.', 'good'); });
  }
  heal() {
    const s = G.state, cost = 1500;
    if (s.needs.sante > 90) { G.ui.toast('Tu es en bonne santé.', ''); return; }
    if (!G.economy.spend(cost, 'Consultation au centre de santé')) return;
    G.ui.fade(() => { this.advanceTime(1); s.needs.sante = 100; G.ui.toast('L\'infirmière te soigne. Santé 100.', 'good'); });
  }
  faint() {
    this.fainting = true;
    const s = G.state;
    G.ui.toast('Tu t\'évanouis…', 'bad');
    if (G.vehicles.driving) { G.vehicles.driving.speed = 0; G.vehicles.exit(); }
    if (G.city?.riding) { G.city.riding.state = 'dwell'; G.city.riding.dwell = Math.max(G.city.riding.dwell, 1); G.city.alight(); }
    G.ui.fade(() => {
      const fee = Math.min(s.money, 2000);
      if (fee > 0) G.economy.spend(fee, 'Soins d\'urgence', true);
      this.advanceTime(5);
      s.needs.sante = 55; s.needs.faim = Math.max(s.needs.faim, 40); s.needs.soif = Math.max(s.needs.soif, 45); s.needs.energie = Math.max(s.needs.energie, 50);
      const sp = G.world.spots.hopital; G.player.teleport(sp.x, sp.z, 0); G.player.setCarry(null);
      G.jobs?.cancel('Tu as perdu connaissance.');
      G.ui.toast(`Tu te réveilles au Centre de santé. ${fee ? `Frais : ${fmt(fee)} FCFA.` : 'L\'infirmière t\'a soigné gratuitement.'}`, 'bad');
      this.fainting = false; autosave('malaise');
    }, 1400);
  }

  // ---------- pièces au sol ----------
  syncCoins(regen = false) {
    const s = G.state;
    if (regen || (s.coinsDay !== s.day)) {
      s.coinsDay = s.day; s.coins = [];
      const roads = G.world.roads.filter((r) => r.kind === 'dirt');
      for (let i = 0; i < 5; i++) {
        const r = pick(roads); s.coins.push({ x: +rand(r.x0 + 0.8, r.x1 - 0.8).toFixed(1), z: +rand(r.z0 + 0.8, r.z1 - 0.8).toFixed(1), v: pick([25, 50, 50, 100, 100, 200]) });
      }
    }
    for (const m of this.coinMeshes) this.scene.remove(m);
    this.coinMeshes = s.coins.map((c) => { const m = new THREE.Mesh(this.coinGeo, this.coinMat); m.rotation.x = Math.PI / 2; m.position.set(c.x, 0.25, c.z); m.userData = c; this.scene.add(m); return m; });
  }
  pickCoin(c) {
    const s = G.state; s.coins = s.coins.filter((k) => k !== c);
    G.economy.earn(c.v, 'Pièce trouvée par terre'); this.syncCoins();
  }

  // ---------- événements aléatoires ----------
  randomEvent() {
    const P = G.player;
    const r = Math.random();
    if (r < 0.55) {
      const cand = G.npcs.list.filter((n) => n.kind === 'walker' && n.visible && n.distP < 35 && n.distP > 4 && !n.event);
      if (!cand.length) return;
      const n = pick(cand); n.event = 'direction';
      G.ui.bubble(n, 'Excusez-moi ! Vous pouvez m\'aider ?', 4);
      G.ui.toast(`${n.name} cherche son chemin. Va lui parler.`, '');
      setTimeout(() => { if (n.event === 'direction') n.event = null; }, 90000);
    } else if (r < 0.8) {
      G.ui.sms(pick(['Ya Junior', 'Malachie', 'Tonton Mbemba']), pick([
        'Il paraît qu\'il y a des pièces qui traînent dans les rues ce matin. Ouvre l\'œil !',
        'Tonton Mbemba a une voiture à laver. Ça paie 300 FCFA.',
        'Le marché a besoin de porteurs aujourd\'hui. Va voir Maman Bilongo.',
        'Mama Ngudi cherche quelqu\'un pour livrer ses beignets.',
      ]));
    } else {
      // coupure de courant (délestage) la nuit
      if (this.hour > 18 || this.hour < 6) { G.ui.toast('Délestage ! Le courant est coupé dans le quartier pour un moment.', ''); G.world.windowLit.userData.cut = 1; setTimeout(() => { G.world.windowLit.userData.cut = 0; G.ui.toast('Le courant est revenu. Tout le quartier crie « Eeeeh ! »', 'good'); }, 40000); }
    }
  }
}
