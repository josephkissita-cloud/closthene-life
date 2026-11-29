// Dialogues : fenêtre de conversation avec choix (clic, toucher ou touches 1-4).
import { G, pick, rand, fmt } from '../core/G.js';

const GREET = {
  maman: ['Mwana na ngai ! Tu as mangé ?', 'Closthène, n\'oublie pas de te laver, eh.', 'Le travail paie, mon fils. Courage.'],
  papa: ['À ton âge, je vendais déjà du poisson au Grand Marché.', 'L\'argent ne tombe pas du ciel, mon fils.', 'Respecte les anciens, et le quartier te respectera.'],
  grace: ['Grand frère ! Tu m\'achètes des bonbons ?', 'J\'ai eu 15 sur 20 en maths !', 'Laisse-moi, je révise.'],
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
    if (GREET[npc.id]) text = (first ? `Mbote ! Toi c'est Closthène, le fils de Maman Albertine, non ? Moi c'est ${npc.name}. ` : '') + pick(GREET[npc.id]);
    else if (npc.kind === 'kid') text = pick(['Grand ! Tu joues avec nous ?', 'Tu as 25 francs pour des bonbons ?', 'Je serai le prochain Mbappé !']);
    else if (npc.kind === 'vendor') text = pick(['Viens voir, mon fils. Tout est frais aujourd\'hui.', 'Le prix du manioc a encore monté…']);
    else text = pick(['Mbote ! Ça va ?', 'Boni ? Tu es d\'ici ?', 'Bonjour jeune homme.', 'On dit quoi, ndeko ?']);
    const choices = [];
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
    return { name: npc.name + (npc.role ? ' · ' + npc.role : ''), text, choices };
  }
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
