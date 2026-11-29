// Dialogues : fenêtre de conversation avec choix (clic, toucher ou touches 1-4).
import { G, pick, rand, fmt } from '../core/G.js';
import { levelOf, LEVELS } from './social.js';
import { FRIENDS, FAMILY } from '../entities/npcs.js';

const GREET = {
  maman: ['Mwana na ngai ! Tu as mangé ?', 'Closthène, n\'oublie pas de te laver, eh.', 'Le travail paie, mon fils. Courage.', 'Tu as salué ton père ce matin ?'],
  clorene: ['Petit frère ! Tu as rangé ta chambre ?', 'L\'université, c\'est dur, mais je vais y arriver.', 'Si tu aides Maman, je t\'aide en philo.', 'Tu as encore pris mon chargeur ?'],
  emmanuel: ['Mon frère ! On dit quoi ?', 'Demain, 6h30 à l\'arrêt. Ne sois pas en retard !', 'Toi et moi, c\'est depuis l\'école primaire, ndeko.'],
  mk: ['Yo Closthène ! Emmanuel parle encore de toi.', 'Moi, je serai ingénieur. Toi, tu seras quoi ?', 'Tu as vu le match des Diables Rouges ?'],
  prince: ['Regarde-moi ça : chemise repassée, chaussures cirées. La sape !', 'Un homme élégant est un homme respecté.', 'Tu viens au terrain ? Je ne joue pas, je regarde.'],
  aldi: ['Salut grand ! Je suis petit, mais je dribble tout le monde.', 'On fait la course jusqu\'à l\'avenue ?', 'Ne m\'appelle pas « le petit » devant les filles !'],
  sita: ['Tranquille, ndeko. On a le temps.', 'Le devoir de maths, tu l\'as compris, toi ?', 'Doucement, la vie n\'est pas une course.'],
  padou: ['Tu connais la blague du wewa qui avait peur des motos ?', 'Massina na biso ! Ha ha !', 'Ce soir je mets l\'ambiance, tu vas voir.'],
  germe: ['Suis-moi, je connais tous les raccourcis du quartier.', 'Ici, tout le monde connaît Germe.', 'Lia et Avé ne me lâchent jamais, ha ha.'],
  lia: ['Coucou Closthène ! Germe nous fait encore marcher…', 'Tu viens à la fête samedi ?', 'J\'adore les beignets de Mama Ngudi.'],
  ave: ['Bonjour Closthène. Tu as révisé pour le devoir ?', 'Le bac approche, il faut s\'organiser.', 'Je peux te prêter mon cahier si tu veux.'],
  berca: ['Mbote Closthène ! Tu vas bien ?', 'Héla, ne t\'éloigne pas ! … Pardon, tu disais ?', 'Samedi, c\'est la fête du quartier, tu viens ?'],
  orcia: ['Salut Closthène ! Berca parle de toi, ha ha.', 'Tu as vu ma nouvelle tresse ?', 'On s\'ennuie un peu ici…'],
  hela: ['Tu joues avec moi ?', 'Je cours plus vite que toi !'],
  piepie: ['Ha ha ! Tu me cherches ?', 'Je n\'ai rien fait, je le jure !'],
  merveland: ['Tu veux jouer ? Je suis le meilleur de Massina.', 'Un jour, je jouerai pour les Diables Rouges.'],
  vendeurAuto: ['Bienvenue chez Auto Occasion Mfilou. Toutes nos voitures roulent.', 'Pour conduire, il faut d\'abord pouvoir payer, jeune homme.'],
  agentAero: ['Bienvenue à l\'aéroport. Les vols internationaux arriveront dans une prochaine mise à jour du jeu.', 'Les comptoirs d\'enregistrement sont fermés pour le moment.'],
  papa: ['À ton âge, je vendais déjà du poisson au Grand Marché.', 'L\'argent ne tombe pas du ciel, mon fils.', 'Respecte les anciens, et le quartier te respectera.'],
  grace: ['Grand frère ! Tu m\'achètes des bonbons ?', 'J\'ai eu 15 sur 20 en maths !', 'Laisse-moi, je révise.', 'Clorene m\'a encore grondée…'],
  junior: ['Boni ndeko ? On dit quoi ?', 'Un jour j\'aurai une grosse cylindrée, tu vas voir.', 'Ce soir je descends au nganda.'],
  ngudi: ['Mes beignets sont les meilleurs de Massina !', 'Mbote mwana. Tu cherches du travail ?'],
  mado: ['Bienvenue chez Ya Mado ! Tout est frais.', 'Pain, eau, sardines, crédit… j\'ai tout.'],
  tonton: ['Moteur, freins, pneus : Tonton Mbemba répare tout.', 'Tu veux te salir les mains ? J\'ai des voitures à laver.'],
  chancelvie: ['La Sape, c\'est un art de vivre, ndeko !', 'Avec une belle chemise, tout le monde te respecte.'],
  serge: ['Une petite coupe ? Je te fais beau gosse.', 'Assieds-toi, je finis le client.'],
  fiston: ['Bienvenue au nganda Le Bon Coin !', 'Ce soir, rumba jusqu\'au matin.'],
  ibara: ['Prenez soin de votre santé, jeune homme.', 'Buvez beaucoup d\'eau avec cette chaleur.'],
  bilongo: ['Le marché ne dort jamais.', 'Si tu as des bras solides, j\'ai du travail pour toi.'],
  bertin: ['Essence, 650 FCFA le litre.', 'Tu veux faire le plein ?'],
  nkounkou: ['L\'éducation, c\'est la clé de la réussite.', 'Un élève sérieux arrive à l\'heure.'],
  itoua: ['Aujourd\'hui : philosophie. « Connais-toi toi-même. »', 'Tu as fait tes devoirs ?'],
  ngoma: ['Tu ne te sens pas bien ? Je peux te soigner.', 'La consultation coûte 1 500 FCFA.'],
  loubaki: ['Que la paix soit avec toi, mon fils.', 'Le culte est dimanche matin. Viens avec ta famille.'],
  nsona: ['Mon petit-fils est parti à Pointe-Noire…', 'De mon temps, Massina c\'était la brousse.'],
  malonga: ['Mes chèvres sont ma fortune.', 'Mbote ! Tu as vu Bijou ?'],
  mavoungou: ['Circulez, jeune homme.', 'Pas de bêtises dans mon quartier.'],
  wewa1: ['Wewa ! Je t\'emmène où tu veux.', 'Le prix du carburant a encore augmenté.'],
  wewa2: ['La moto, c\'est le métier le plus rapide de Brazza.', 'Attention aux policiers au rond-point.'],
};
const CHAT = ['On dit que l\'eau va être coupée demain.', 'Les Diables Rouges jouent samedi !', 'Tu connais quelqu\'un qui loue une chambre pas chère ?', 'La vie est chère, mais on tient bon.', 'Fais attention aux voitures sur l\'avenue.', 'Il paraît qu\'on trouve des pièces par terre si on regarde bien.', 'Mama Ngudi cherche toujours des livreurs.'];
const SHOP_OF = { mado: 'boutique', ngudi: 'beignets', fiston: 'nganda', ibara: 'pharmacie', chancelvie: 'friperie', serge: 'coiffeur' };

export class Dialogue {
  constructor() {
    G.dialogue = this;
    this.el = document.getElementById('dialogue');
    this.nameEl = document.getElementById('dlg-name'); this.textEl = document.getElementById('dlg-text'); this.choicesEl = document.getElementById('dlg-choices');
    this.open = false; this.npc = null; this.choices = [];
  }
  start(npc) {
    if (this.open) return;
    this.npc = npc; npc.talking = true;
    G.audio?.click();
    const rel = G.state.rel;
    const first = !rel[npc.id];
    rel[npc.id] = (rel[npc.id] || 0) + (first ? 2 : 0);
    // l'histoire passe en priorité
    const scripted = G.missions.talk(npc);
    G.missions.event('talk:' + npc.id);
    if (scripted && this.npc) { this.show({ name: npc.name, ...scripted }); return; }
    if (!this.npc) return;
    this.show(this.generic(npc, first));
  }
  generic(npc, first) {
    let text;
    if (npc.event === 'direction') return this.directionNode(npc);
    const close = FAMILY.includes(npc.id) || FRIENDS.includes(npc.id);
    if (GREET[npc.id]) text = (first && !close ? `Mbote ! Toi c'est Closthène, le fils de Maman Hélène, non ? Moi c'est ${npc.name}. ` : '') + pick(GREET[npc.id]);
    else if (npc.kind === 'kid') text = pick(['Grand ! Tu joues avec nous ?', 'Tu as 25 francs pour des bonbons ?', 'Je serai le prochain Mbappé !']);
    else if (npc.kind === 'vendor') text = pick(['Viens voir, mon fils. Tout est frais aujourd\'hui.', 'Le prix du manioc a encore monté…']);
    else text = pick(['Mbote ! Ça va ?', 'Boni ? Tu es d\'ici ?', 'Bonjour jeune homme.', 'On dit quoi, ndeko ?']);
    const choices = [];
    choices.push(...this.socialChoices(npc));
    choices.push(...G.missions.choices(npc));
    choices.push(...(G.jobs?.choices(npc) || []));
    if (SHOP_OF[npc.id]) choices.push({ t: 'Voir la boutique', fn: () => { this.close(); G.ui.openShop(SHOP_OF[npc.id]); } });
    if (npc.id === 'mado') choices.push({ t: 'Acheter du crédit en gros (400 FCFA)', fn: () => { G.economy.buy('credit', 400, 'Carte de crédit (stock)'); this.reshow(npc); } });
    if (npc.id === 'ngoma') choices.push({ t: 'Me faire soigner (1 500 FCFA)', fn: () => { this.close(); G.life.heal(); } });
    if (npc.id === 'tonton') choices.push({ t: 'Réparer la moto', fn: () => { this.close(); G.jobs.repairMenu(); } });
    if (npc.id === 'bertin') choices.push({ t: 'Faire le plein de la moto', fn: () => { this.close(); G.jobs.fuelMenu(); } });
    if (npc.kind === 'walker' && (G.state.inventory.credit || 0) > 0 && npc.creditCd <= 0) choices.push({ t: `Proposer une carte de crédit (500 FCFA) — stock : ${G.state.inventory.credit}`, fn: () => G.jobs.sellCredit(npc) });
    choices.push({ t: 'Discuter', fn: () => { const r = G.state.rel; const key = 'chat' + npc.id + G.state.day; if (!G.state.flags[key]) { G.state.flags[key] = 1; r[npc.id] = (r[npc.id] || 0) + 1; } this.show({ name: npc.name, text: pick(CHAT), choices: [{ t: 'Au revoir', fn: null }] }); } });
    choices.push({ t: 'Au revoir', fn: null });
    let title = npc.name + (npc.role ? ' · ' + npc.role : '');
    if (close) { const lv = levelOf(G.state.rel[npc.id] || 0); title += ' · ' + lv.name; }
    return { name: title, text, choices: choices.length > 7 ? [...choices.slice(0, 6), choices[choices.length - 1]] : choices };
  }
  // options propres à la famille et aux amis
  socialChoices(npc) {
    const SO = G.social, out = [], id = npc.id, P = G.player, s = G.state;
    if (!SO) return out;
    if (FRIENDS.includes(id) || FAMILY.includes(id)) SO.met(id);
    const walking = SO.S.walking.includes(id);
    if (FRIENDS.includes(id)) {
      out.push(walking ? { t: 'On se sépare ici', fn: () => SO.stopWalk(npc) } : { t: 'Viens, on se promène', fn: () => { const st = SO.status(id); if (npc.pose === 'sit' && npc.home?.startsWith('seat')) { this.show({ name: npc.name, text: 'Pas pendant le cours ! Après, si tu veux.', choices: [{ t: 'D\'accord', fn: null }] }); return; } SO.startWalk(npc); } });
      const f = G.world.spots.field;
      if (Math.hypot(P.pos.x - f.x, P.pos.z - f.z) < 30) out.push({ t: 'Jouer au foot ensemble', fn: () => { npc.outing = 'foot'; npc.outT = 120; npc.follow = null; SO.S.walking = SO.S.walking.filter((x) => x !== id); G.ui.toast(`${npc.name} joue au foot avec toi. Tape dans le ballon !`, 'good'); if (SO.once('foot' + id)) SO.addRel(id, 2); } });
    }
    // offrir quelque chose de son inventaire
    const gifts = ['beignets', 'jus', 'pain', 'brochettes', 'eau'].filter((k) => G.economy.has(k));
    if ((FRIENDS.includes(id) || FAMILY.includes(id)) && gifts.length) out.push({ t: 'Offrir…', fn: () => this.show({ name: npc.name, text: 'Que veux-tu offrir ?', choices: [...gifts.slice(0, 3).map((k) => ({ t: `${{ beignets: 'Des beignets', jus: 'Un jus de gingembre', pain: 'Du pain', brochettes: 'Des brochettes', eau: 'Un sachet d\'eau' }[k]}`, fn: () => {
      G.economy.addItem(k, -1); const birthday = id === 'grace' && s.day === 6;
      const v = birthday ? 6 : (SO.once('gift' + id) ? 3 : 1); SO.addRel(id, v);
      if (birthday && SO.once('annivCadeau')) SO.memory('Cadeau d\'anniversaire pour Malachie');
      this.show({ name: npc.name, text: birthday ? 'Mon cadeau d\'anniversaire ! Merci grand frère, tu es le meilleur !' : pick(['Merci ndeko, c\'est gentil !', 'Ah, tu me connais bien !', 'Merci beaucoup !']), choices: [{ t: 'Avec plaisir', fn: null }] });
    } })), { t: 'Rien finalement', fn: null }] }) });
    // famille
    if (id === 'papa') out.push({ t: 'Parler de l\'avenir', fn: () => { const first = !SO.mdone('papa'); if (first) { SO.complete('papa'); s.stats.charisme = Math.min(100, s.stats.charisme + 2); } if (SO.once('avenir')) SO.addRel('papa', 2);
      this.show({ name: npc.name, text: pick(['Mon fils, le bac d\'abord. Avec un diplôme, les portes s\'ouvrent, ici ou à l\'étranger.', 'Ton oncle en France dit qu\'il peut t\'aider un jour. Mais il faudra le mériter : passeport, visa, billet… ce n\'est pas rien.', 'Économise un peu chaque jour. Un sou, plus un sou, finit par faire une fortune.']), choices: [{ t: 'Merci Papa, je retiens.', fn: null }] }); } });
    if (id === 'papa') {
      const pc = G.state.vehicles.papa || G.vehicles.st(G.vehicles.papaCar), car = G.vehicles.papaCar;
      if (!pc.lent) out.push({ t: 'Emprunter la voiture', fn: () => {
        const r = s.rel.papa || 0;
        if (r < 5 && !SO.mdone('papa')) { this.show({ name: npc.name, text: 'Ma voiture ? Mon fils, on en reparlera quand tu seras plus sérieux. Viens d\'abord me parler de ton avenir.', choices: [{ t: 'D\'accord Papa', fn: null }] }); return; }
        pc.lent = true; G.ui.toast('Papa t\'a donné les clés : la berline grise est garée devant le portail.', 'good');
        this.show({ name: npc.name, text: 'Tiens les clés. Roule doucement, reste à droite, et ramène-la avec de l\'essence. Si tu l\'abîmes, c\'est toi qui paies le garage.', choices: [{ t: 'Merci Papa, promis.', fn: null }] });
      } });
      else out.push({ t: 'Rendre les clés de la voiture', fn: () => {
        if (G.vehicles.driving === car) { G.ui.toast('Descends d\'abord de la voiture.', 'bad'); return; }
        if (Math.hypot(car.pos.x - 4.3, car.pos.z - 23.5) > 25) { this.show({ name: npc.name, text: 'Où est ma voiture ? Ramène-la d\'abord devant la maison.', choices: [{ t: 'J\'y vais', fn: null }] }); return; }
        pc.lent = false; SO.addRel('papa', pc.cond > 70 && pc.fuel > 30 ? 2 : 0);
        this.show({ name: npc.name, text: pc.cond > 70 ? 'Merci. Elle est en bon état, c\'est bien.' : 'Elle est abîmée… La prochaine fois, fais plus attention.', choices: [{ t: 'Oui Papa', fn: null }] });
      } });
    }
    if (id === 'vendeurAuto') out.unshift({ t: 'Voir les voitures d\'occasion', fn: () => { this.close(); G.vehicles.dealer(); } });
    if (id === 'maman') {
      const C = SO.S.courses;
      if (!C && s.time % 24 >= 7 && s.time % 24 < 18) out.push({ t: 'Je fais les courses pour toi', fn: () => { SO.startCourses(); this.show({ name: npc.name, text: 'Ah merci mon fils ! Tiens 2 000 FCFA : prends du manioc, du poisson salé et des légumes chez Maman Bilongo. Ramène la monnaie si tu veux, ou garde-la, tu l\'as méritée.', choices: [{ t: 'J\'y vais, Maman.', fn: null }] }); } });
      if (C?.step === 'rapporter' && P.carrying === 'basin') out.unshift({ t: 'Donner le panier de courses', fn: () => { SO.giveCourses(); G.economy.earn(500, 'Merci de Maman pour les courses'); this.show({ name: npc.name, text: 'Eeeh, mon fils travaille dur ! Merci. Ce soir, je te fais ton plat préféré.', choices: [{ t: 'Merci Maman !', fn: null }] }); } });
    }
    if (id === 'bilongo' && SO.S.courses?.step === 'acheter') out.unshift({ t: 'Acheter les courses de Maman (1 500 FCFA)', fn: () => SO.buyCourses() });
    if (id === 'clorene') out.push({ t: 'Aider Clorene', fn: () => { if (SO.once('aideClorene')) { SO.addRel('clorene', 2); s.needs.energie = Math.max(0, s.needs.energie - 4); SO.S.daily['sis' + s.day] = (SO.S.daily['sis' + s.day] || 0) | 1; this._sisters(); }
      this.show({ name: npc.name, text: pick(['Merci petit frère ! Tu peux laver les assiettes, je finis la sauce.', 'Tiens, épluche le manioc. Et après je t\'explique ton cours de philo.']), choices: [{ t: 'Pas de souci', fn: null }] }); } });
    if (id === 'grace') out.push({ t: 'Aider Malachie à faire ses devoirs', fn: () => { if (SO.once('aideMalachie')) { SO.addRel('grace', 2); s.stats.education = Math.min(100, s.stats.education + 1); SO.S.daily['sis' + s.day] = (SO.S.daily['sis' + s.day] || 0) | 2; this._sisters(); }
      this.show({ name: npc.name, text: pick(['Alors, 7 fois 8 ? … 56 ! Merci grand frère !', 'Tu expliques mieux que la maîtresse !']), choices: [{ t: 'Bravo Malachie', fn: null }] }); } });
    if (FAMILY.includes(id) && SO.mealSlot() && SO.familyAtTable().length) out.push({ t: 'Passer à table avec la famille', fn: () => SO.familyMeal() });
    return out;
  }
  _sisters() { const SO = G.social; if (!SO.mdone('soeurs') && SO.S.daily['sis' + G.state.day] === 3) { SO.complete('soeurs'); SO.addRel('clorene', 1); SO.addRel('grace', 1); } }
  reshow(npc) { this.show(this.generic(npc, false)); }
  directionNode(npc) {
    const keys = ['boutique', 'pharmacie', 'lycee', 'sante', 'eglise', 'marche', 'station', 'garage', 'nganda'];
    const goal = pick(keys), P = G.world.places;
    const good = P[goal];
    // la bonne direction
    const dir = (pl) => { const dx = pl.x - npc.pos.x, dz = pl.z - npc.pos.z; if (Math.abs(dx) > Math.abs(dz)) return dx > 0 ? 'à l\'est' : 'à l\'ouest'; return dz > 0 ? 'au nord' : 'au sud'; };
    const right = dir(good);
    const opts = ['au nord', 'au sud', 'à l\'est', 'à l\'ouest'];
    return {
      name: npc.name, text: `Excusez-moi, je ne suis pas d'ici. Je cherche « ${good.name} ». C'est par où ? (Regarde la carte si besoin.)`,
      choices: opts.map((o) => ({ t: `C'est ${o}`, fn: () => {
        npc.event = null;
        if (o === right) { const tip = pick([100, 150, 200]); G.economy.earn(tip, 'Pourboire d\'un passant'); G.state.stats.reputation += 1; this.show({ name: npc.name, text: 'Merci beaucoup ! Tiens, pour ta gentillesse.', choices: [{ t: 'De rien.', fn: null }] }); }
        else { G.state.stats.reputation = Math.max(-100, G.state.stats.reputation - 1); this.show({ name: npc.name, text: 'Ah bon ? … Je vais demander à quelqu\'un d\'autre.', choices: [{ t: 'Au revoir', fn: null }] }); }
      } })),
    };
  }
  show(node) {
    this.open = true; G.mode = 'dialogue'; this._reshown = true;
    this.el.classList.remove('hidden');
    this.nameEl.textContent = node.name || this.npc?.name || '';
    this.textEl.textContent = node.text;
    this.choices = node.choices && node.choices.length ? node.choices : [{ t: 'Continuer', fn: null }];
    this.choicesEl.innerHTML = '';
    this.choices.forEach((c, i) => {
      const b = document.createElement('button'); b.className = 'btn' + (i === 0 ? ' primary' : '');
      b.innerHTML = `<kbd>${i + 1}</kbd> ${c.t}`;
      b.addEventListener('click', (e) => { e.stopPropagation(); this.pick(i); });
      this.choicesEl.appendChild(b);
    });
    if (this.npc) G.ui.bubble(this.npc, null);
  }
  pick(i) {
    const c = this.choices[i]; if (!c) return;
    G.audio?.click(0.6);
    this._reshown = false;
    if (c.fn) c.fn();
    if (!this._reshown) this.close();
  }
  close() {
    if (!this.open) return;
    this.open = false; this.el.classList.add('hidden');
    if (this.npc) this.npc.talking = false;
    this.npc = null; if (G.mode === 'dialogue') G.mode = 'play';
    this._reshown = true;
  }
  update(input) {
    if (!this.open) return;
    for (let i = 1; i <= 4; i++) if (input.consume('c' + i)) { this.pick(i - 1); return; }
    if (input.consume('escape')) this.close();
    // touche E / AGIR = premier choix si un seul
    if (input.consume('act') && this.choices.length === 1) this.pick(0);
    if (this.npc && this.npc.distP > 6) this.close();
  }
}
