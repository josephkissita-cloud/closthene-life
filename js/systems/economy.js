// Économie en FCFA : argent, transactions, objets, boutiques, garde-robe.
import { G, fmt, clamp } from '../core/G.js';
import { autosave } from '../core/state.js';

export const ITEMS = {
  pain: { name: 'Pain (baguette)', desc: 'Faim +22', use: { faim: 22 } },
  eau: { name: 'Sachet d\'eau pure', desc: 'Soif +28', use: { soif: 28 } },
  beignets: { name: 'Beignets (x4)', desc: 'Faim +14, Énergie +3', use: { faim: 14, energie: 3 } },
  sardines: { name: 'Boîte de sardines', desc: 'Faim +30', use: { faim: 30 } },
  jus: { name: 'Jus de gingembre', desc: 'Soif +25, Énergie +6', use: { soif: 25, energie: 6 } },
  brochettes: { name: 'Brochettes de bœuf', desc: 'Faim +35', use: { faim: 35, sante: 2 } },
  savon: { name: 'Savon', desc: 'Permet une douche parfaite (Hygiène 100)', use: null },
  medicament: { name: 'Paracétamol', desc: 'Santé +35', use: { sante: 35 } },
  credit: { name: 'Carte de crédit téléphonique', desc: 'Stock à revendre 500 FCFA aux passants', use: null },
  bidon: { name: 'Bidon d\'essence (5 L)', desc: 'Pour la moto de Junior', use: null },
  pain_gm: { name: 'Pain pour Grand-mère Nsona', desc: 'À livrer', use: null },
};

export const SHOPS = {
  boutique: { title: 'Alimentation chez Ya Mado', items: [['pain', 150], ['eau', 50], ['sardines', 400], ['savon', 250], ['jus', 300]], wholesale: [['credit', 400, 'Stock de crédit (prix de gros)']] },
  beignets: { title: 'Beignets de Mama Ngudi', items: [['beignets', 100]] },
  nganda: { title: 'Nganda Le Bon Coin', items: [['jus', 250], ['eau', 75], ['brochettes', 500]] },
  pharmacie: { title: 'Pharmacie du Peuple', items: [['medicament', 1000]] },
};

export const CLOTHES = [
  { id: 'ts_jaune', kind: 'top', name: 'T-shirt jaune', color: '#f2c14e', price: 1500 },
  { id: 'ts_vert', kind: 'top', name: 'T-shirt vert Congo', color: '#1e8a4a', price: 1500 },
  { id: 'ts_blanc', kind: 'top', name: 'T-shirt blanc', color: '#f4f4f4', price: 1200 },
  { id: 'ts_noir', kind: 'top', name: 'T-shirt noir', color: '#1a1a1a', price: 1500 },
  { id: 'chemise_sape', kind: 'top', name: 'Chemise de sapeur (rose)', color: '#e07a9a', price: 5000, charisme: 6 },
  { id: 'chemise_violet', kind: 'top', name: 'Chemise violette', color: '#6a3ad0', price: 4500, charisme: 5 },
  { id: 'jean', kind: 'pants', name: 'Jean bleu', color: '#2a3a6a', price: 2500 },
  { id: 'pantalon_blanc', kind: 'pants', name: 'Pantalon blanc', color: '#f0ece2', price: 3500, charisme: 3 },
  { id: 'baskets_rouges', kind: 'shoes', name: 'Baskets rouges', color: '#c02a2a', price: 3000 },
  { id: 'mocassins', kind: 'shoes', name: 'Mocassins en cuir', color: '#4a2a14', price: 6000, charisme: 4 },
  { id: 'casquette', kind: 'hat', name: 'Casquette rouge', color: '#c02a2a', price: 1000 },
  { id: 'casquette_noire', kind: 'hat', name: 'Casquette noire', color: '#1a1a1a', price: 1000 },
  { id: 'lunettes', kind: 'glasses', name: 'Lunettes de soleil', price: 2000, charisme: 2 },
  { id: 'montre', kind: 'watch', name: 'Montre dorée', price: 4000, charisme: 3 },
];
export const HAIRCUTS = [['court', 'Coupe courte', 500], ['rase', 'Crâne rasé', 300], ['afro', 'Afro', 800], ['crete', 'Crête', 700], ['dreadlocks', 'Dreadlocks', 2500], ['tresses', 'Tresses', 2000]];

export class Economy {
  constructor() { G.economy = this; }
  get money() { return G.state.money; }
  log(amount, label) {
    const s = G.state;
    s.transactions.unshift({ a: Math.round(amount), l: label, d: s.day, t: +(s.time % 24).toFixed(2) });
    if (s.transactions.length > 60) s.transactions.length = 60;
  }
  earn(amount, label) {
    amount = Math.round(amount); if (amount <= 0) return;
    G.state.money += amount; G.state.stats.earned += amount;
    this.log(amount, label);
    G.ui.toast(`+${fmt(amount)} FCFA — ${label}`, 'money'); G.ui.bumpMoney(); G.audio?.cash();
    G.missions?.event('money');
    autosave('gain');
  }
  spend(amount, label, force = false) {
    amount = Math.round(amount);
    if (amount <= 0) return true;
    if (G.state.money < amount && !force) { G.ui.toast(`Pas assez d'argent : il te faut ${fmt(amount)} FCFA.`, 'bad'); G.audio?.bad(); return false; }
    amount = Math.min(amount, G.state.money);
    G.state.money -= amount; G.state.stats.spent += amount; this.log(-amount, label); G.ui.bumpMoney();
    return true;
  }
  addItem(id, n = 1) { const inv = G.state.inventory; inv[id] = (inv[id] || 0) + n; if (inv[id] <= 0) delete inv[id]; G.missions?.event('item'); }
  has(id, n = 1) { return (G.state.inventory[id] || 0) >= n; }
  buy(id, price, label) {
    if (!this.spend(price, label || ITEMS[id].name)) return false;
    this.addItem(id, 1); G.audio?.pickup();
    G.ui.toast(`Acheté : ${ITEMS[id].name}`, 'good');
    return true;
  }
  useItem(id) {
    const it = ITEMS[id]; if (!it || !it.use || !this.has(id)) return false;
    const n = G.state.needs;
    for (const [k, v] of Object.entries(it.use)) n[k] = clamp(n[k] + v, 0, 100);
    this.addItem(id, -1); G.audio?.pickup();
    G.ui.toast(`${it.name} consommé. ${it.desc}`, 'good');
    return true;
  }
  ownsClothes(c) {
    const w = G.state.wardrobe;
    if (c.kind === 'top') return w.tops.some((t) => t.color === c.color);
    if (c.kind === 'pants') return (w.pants || []).includes(c.color);
    if (c.kind === 'shoes') return (w.shoes || []).includes(c.color);
    if (c.kind === 'hat') return w.hats.includes(c.color);
    if (c.kind === 'glasses') return w.glasses; if (c.kind === 'watch') return w.watch;
  }
  buyClothes(c) {
    if (this.ownsClothes(c)) { this.wear(c); return; }
    if (!this.spend(c.price, c.name)) return;
    const w = G.state.wardrobe;
    if (c.kind === 'top') w.tops.push({ top: 'tshirt', color: c.color });
    if (c.kind === 'pants') (w.pants = w.pants || ['#2b2f3a']).push(c.color);
    if (c.kind === 'shoes') (w.shoes = w.shoes || ['#e8e2d6']).push(c.color);
    if (c.kind === 'hat') w.hats.push(c.color);
    if (c.kind === 'glasses') w.glasses = true; if (c.kind === 'watch') w.watch = true;
    if (c.charisme) G.state.stats.charisme = Math.min(100, G.state.stats.charisme + c.charisme);
    G.audio?.pickup(); G.ui.toast(`Nouveau : ${c.name}${c.charisme ? ` (Charisme +${c.charisme})` : ''}`, 'good');
    this.wear(c);
    G.missions?.event('clothes');
  }
  wear(c) {
    const a = G.state.appearance;
    if (c.kind === 'top') a.topColor = c.color; if (c.kind === 'pants') a.pants = c.color; if (c.kind === 'shoes') a.shoes = c.color;
    if (c.kind === 'hat') a.hat = a.hat === c.color ? null : c.color;
    if (c.kind === 'glasses') a.glasses = !a.glasses; if (c.kind === 'watch') a.watch = !a.watch;
    G.player.rebuild(); autosave('tenue');
  }
}
