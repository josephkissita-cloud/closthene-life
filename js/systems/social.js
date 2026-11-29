// Vie sociale : niveaux d'amitié, promenades, appels, discussions (groupe « Les amis de Massina »),
// sorties organisées, photos, repas en famille, fête du quartier, missions sociales.
import * as THREE from 'three';
import { G, clamp, rand, pick, fmt, fmtTime, DAYS } from '../core/G.js';
import { autosave } from '../core/state.js';
import { FRIENDS, FAMILY } from '../entities/npcs.js';

export const LEVELS = [[0, 'Connaissance'], [5, 'Copain'], [15, 'Ami'], [30, 'Ami proche'], [50, 'Frère / Sœur de cœur']];
export const levelOf = (v = 0) => { let i = 0; for (let k = 0; k < LEVELS.length; k++) if (v >= LEVELS[k][0]) i = k; return { i, name: LEVELS[i][1], next: LEVELS[i + 1]?.[0] ?? null }; };
export const CONTACTS = ['maman', 'papa', 'clorene', 'grace', ...FRIENDS, 'tonton', 'mado'];
const FAMILY_NAMES = { maman: 'Maman', papa: 'Papa', clorene: 'Clorene', grace: 'Malachie' };

// lieux de sortie possibles (tous existent dans le monde)
export const OUTINGS = [
  { k: 'terrain', name: 'Terrain de foot de Massina', spot: 'field', act: 'jouer au foot' },
  { k: 'marche', name: 'Marché de Massina', place: 'marche', act: 'faire un tour au marché' },
  { k: 'nganda', name: 'Nganda Le Bon Coin', place: 'nganda', act: 'boire un jus au nganda' },
  { k: 'nabemba', name: 'Tour Nabemba (Centre-ville)', place: 'nabemba', act: 'voir les immeubles du centre-ville' },
];

// réponses dans les discussions
const REPLY = {
  salut: { emmanuel: ['Mbote ndeko ! Ça va ?', 'Mon frère ! Je suis là.'], mk: ['Yo Closthène !', 'Salut, ça dit quoi ?'], prince: ['Salut l\'élégant !', 'Mbote. Toujours propre ?'], aldi: ['Salut grand !', 'Eh Closthène !'], junior: ['Boni ndeko ?', 'Je suis au quartier, viens.'], sita: ['Salut, tranquille.', 'Ça va, et toi ?'], padou: ['Ha ha, salut ! Tu connais la dernière ?', 'Mbote !'], germe: ['Salut ! Je suis vers l\'avenue.', 'Mbote, viens marcher !'], lia: ['Coucou Closthène !', 'Salut !'], ave: ['Salut, tu as révisé ?', 'Bonjour Closthène.'], berca: ['Mbote Closthène !', 'Salut, ça va ?'], orcia: ['Coucou !', 'Salut Closthène !'], maman: ['Oui mon fils ? Tout va bien ?', 'Mwana na ngai, tu as mangé ?'], papa: ['Oui Closthène.', 'Je t\'écoute, mon fils.'], clorene: ['Quoi encore ? Ha ha, je rigole. Ça va ?', 'Salut petit frère.'], grace: ['Grand frère !! Tu m\'achètes des bonbons ?', 'Coucou !'] },
  ou: ['Je suis au quartier.', 'Vers chez moi.', 'Je suis dehors, pas loin.'],
  ecole: ['Oui, on se voit à 6h30 à l\'arrêt de Massina !', 'Demain cours à 7h, ne sois pas en retard.', 'Tu as fait l\'exercice de Mme Itoua ?'],
};

export class Social {
  constructor(scene) {
    G.social = this; this.scene = scene;
    this.pend = []; // réponses en attente (secondes réelles)
    this.walkDist = 0; this.photos = [];
    this.partyGroup = null;
  }
  get S() {
    const s = G.state; if (!s.social) s.social = {};
    const S = s.social;
    S.threads ??= {}; S.calls ??= []; S.memories ??= []; S.missions ??= {}; S.daily ??= {}; S.walking ??= [];
    return S;
  }
  rel(id) { return G.state.rel[id] || 0; }
  addRel(id, d, why = '') {
    const r = G.state.rel, before = levelOf(r[id] || 0).i;
    r[id] = clamp((r[id] || 0) + d, -20, 100);
    const after = levelOf(r[id]);
    const n = G.npcs.byId[id];
    if (after.i > before && n) { G.ui.toast(`${n.name} : vous êtes maintenant « ${after.name} ».`, 'good'); G.audio?.success(); this.memory(`${n.name} est devenu(e) « ${after.name} »`); }
  }
  once(key) { const D = this.S.daily; const k = G.state.day + ':' + key; if (D[k]) return false; D[k] = 1; return true; }
  memory(text) { const S = this.S; S.memories.unshift({ day: G.state.day, time: +(G.state.time % 24).toFixed(2), text }); if (S.memories.length > 40) S.memories.length = 40; }
  name(id) { return G.npcs.byId[id]?.name || id; }

  // ---------------- missions sociales ----------------
  get MISSIONS() {
    return [
      { k: 'petitdej', title: 'Petit-déjeuner en famille', desc: 'Assieds-toi à la table du salon quand la famille prend le petit-déjeuner (6h00 – 6h25 en semaine, 7h30 – 8h le week-end).', reward: 'Faim +40, liens familiaux +2' },
      { k: 'papa', title: 'Discuter avec Papa Clotaire', desc: 'Parle de ton avenir avec ton père (option « Parler de l\'avenir »).', reward: 'Charisme +2' },
      { k: 'courses', title: 'Aider Maman Hélène pour les courses', desc: 'Demande à Maman la liste de courses, achète-la au marché auprès de Maman Bilongo, puis rapporte le panier à la cuisine.', reward: '500 FCFA, Maman +4' },
      { k: 'soeurs', title: 'Du temps avec Clorene et Malachie', desc: 'Aide Clorene et aide Malachie (options dans la discussion) le même jour.', reward: 'Clorene +3, Malachie +3' },
      { k: 'emk', title: 'Retrouver Emmanuel et MK', desc: 'Parle à Emmanuel puis à MK (devant le portail de la maison l\'après-midi).', reward: 'Amitié +2' },
      { k: 'pa', title: 'Rencontrer Prince et Aldie', desc: 'Ils traînent au terrain de foot l\'après-midi. Parle aux deux.', reward: 'Amitié +2' },
      { k: 'jsp', title: 'Sortir avec Junior, Sita et Padou', desc: 'Propose à Junior, Sita et Padou de se promener avec toi (« Viens, on se promène »), puis marchez ensemble 150 m.', reward: 'Amitié +3 chacun' },
      { k: 'gla', title: 'Rencontrer Germe, Lia et Avé', desc: 'Ils se promènent ensemble dans Massina. Parle aux trois.', reward: 'Amitié +2' },
      { k: 'bo', title: 'Rencontrer Berca et Orcia', desc: 'Elles sont assises devant chez Berca (rue nord). Parle aux deux.', reward: 'Amitié +2' },
      { k: 'sortie', title: 'Organiser une sortie', desc: 'Dans le téléphone : Messages › « Les amis de Massina » › Proposer une sortie. Puis rejoins tes amis au lieu choisi.', reward: 'Amitié +3 pour chaque participant' },
      { k: 'ecole', title: 'L\'école avec les amis', desc: 'En semaine, sois à l\'arrêt de bus de Massina (avenue, devant la rue de la maison) avant 6h30, monte dans le bus avec tes amis et descends à l\'arrêt GEG Mfilou.', reward: 'Amitié +1 pour chaque ami du bus, Éducation +1' },
      { k: 'fete', title: 'La fête du quartier', desc: 'Le samedi de 18h à 22h30, rue nord (au bout de la rue de la maison) : va danser avec tout le quartier.', reward: 'Amitié +2 pour tout le monde, Charisme +3' },
    ];
  }
  mdone(k) { return this.S.missions[k] === 'done'; }
  complete(k) {
    const S = this.S; if (S.missions[k] === 'done') return;
    S.missions[k] = 'done'; const m = this.MISSIONS.find((x) => x.k === k);
    G.ui.chapter('Mission accomplie', m.title, m.reward); G.audio?.success(); this.memory('Mission : ' + m.title); autosave('mission sociale');
  }
  // rencontre de plusieurs personnes le même jour
  met(id) {
    const S = this.S; const k = 'met' + G.state.day; S.daily[k] = S.daily[k] || []; if (!S.daily[k].includes(id)) S.daily[k].push(id);
    const has = (...ids) => ids.every((x) => S.daily[k].includes(x));
    if (!this.mdone('emk') && has('emmanuel', 'mk')) { this.complete('emk'); this.addRel('emmanuel', 2); this.addRel('mk', 2); }
    if (!this.mdone('pa') && has('prince', 'aldi')) { this.complete('pa'); this.addRel('prince', 2); this.addRel('aldi', 2); }
    if (!this.mdone('gla') && has('germe', 'lia', 'ave')) { this.complete('gla'); ['germe', 'lia', 'ave'].forEach((x) => this.addRel(x, 2)); }
    if (!this.mdone('bo') && has('berca', 'orcia')) { this.complete('bo'); this.addRel('berca', 2); this.addRel('orcia', 2); }
  }

  // ---------------- promenade (les amis suivent Closthène) ----------------
  walking() { return this.S.walking.map((id) => G.npcs.byId[id]).filter(Boolean); }
  startWalk(n) {
    const S = this.S; if (S.walking.includes(n.id)) return;
    if (S.walking.length >= 6) { G.ui.toast('Vous êtes déjà nombreux. Sépare-toi de quelqu\'un d\'abord.', 'bad'); return; }
    S.walking.push(n.id); n.outing = 'walk'; n.goto = null;
    n.follow = { i: S.walking.length - 1, until: () => !S.walking.includes(n.id), done: () => {} };
    G.ui.bubble(n, pick(['On y va !', 'Je te suis, ndeko.', 'Allez, on bouge.']), 2.5);
    this.memory(`Promenade avec ${n.name}`);
  }
  stopWalk(n, silent) {
    const S = this.S; S.walking = S.walking.filter((x) => x !== n.id);
    n.follow = null; n.outing = null; n.curKey = null; // l'emploi du temps reprend (il rentre à pied)
    if (!silent) G.ui.bubble(n, pick(['À plus tard !', 'On se voit demain.', 'Ciao ndeko !']), 2.5);
    this.walking().forEach((m, i) => { if (m.follow) m.follow.i = i; });
  }
  stopAll() { for (const n of this.walking()) this.stopWalk(n, true); }

  // fait venir quelqu'un jusqu'au joueur (après un appel)
  bringToPlayer(n, then) {
    const P = G.player, NP = G.npcs;
    n.outing = 'join'; n.follow = null;
    if (n.hidden || n.distP > 70) {
      const N = G.world.nav.nodes; let best = -1, bd = 1e9;
      for (let k = 0; k < N.length; k++) { const nd = N[k]; if (nd.priv) continue; const dp = Math.hypot(nd.x - P.pos.x, nd.z - P.pos.z); if (dp < 25) continue; if (dp < bd) { bd = dp; best = k; } }
      n.hidden = false; n.place(N[best].x, N[best].z, 0, 'idle');
    }
    NP.walkTo(n, { x: P.pos.x + rand(-1, 1), z: P.pos.z + rand(-1, 1) }, { speed: 2.2, pose: 'idle', done: () => { n.outing = null; then ? then(n) : this.startWalk(n); } });
  }

  // ---------------- disponibilité / téléphone ----------------
  status(id) {
    const n = G.npcs.byId[id]; if (!n) return { ok: false, why: 'introuvable' };
    const h = G.state.time % 24, wd = ((G.state.day - 1) % 7) < 5;
    if (h >= 23 || h < 5.5 || n.pose === 'sleep') return { ok: false, why: 'dort' };
    if (wd && h >= 6.5 && h < 12.75 && (FRIENDS.includes(id) || id === 'grace')) return { ok: false, why: 'cours', busy: true };
    if (n.mode === 'dance') return { ok: true, why: 'fete' };
    return { ok: true, why: n.hidden ? 'ailleurs' : 'quartier' };
  }
  call(id, onUpdate) {
    const S = this.S, st = this.status(id), n = G.npcs.byId[id];
    const log = { id, day: G.state.day, time: +(G.state.time % 24).toFixed(2), out: true, ok: st.ok };
    S.calls.unshift(log); if (S.calls.length > 30) S.calls.length = 30;
    G.audio?.phone();
    if (!st.ok) {
      if (st.why === 'cours') this.reply(id, 'Je suis en cours, je te rappelle à la pause !', 4);
      return { ok: false, text: st.why === 'dort' ? `${n.name} ne répond pas (il est tard, tout le monde dort).` : `${n.name} a rejeté l'appel (en cours au GEG Mfilou).` };
    }
    return { ok: true, text: pick(REPLY.salut[id] || ['Allô ?']), n };
  }
  // messages (fils de discussion)
  thread(key) { const T = this.S.threads; T[key] ??= []; return T[key]; }
  push(key, from, text, unread = true) {
    const th = this.thread(key); th.push({ from, text, day: G.state.day, time: +(G.state.time % 24).toFixed(2), unread: unread && from !== 'moi' });
    if (th.length > 60) th.splice(0, th.length - 60);
  }
  reply(id, text, delay = rand(4, 10), key = id) { this.pend.push({ t: delay, key, from: id, text }); }
  send(key, text, intent) {
    this.push(key, 'moi', text, false); G.audio?.click();
    if (key === 'groupe') {
      const avail = FRIENDS.filter((id) => this.status(id).ok);
      const who = avail.sort(() => Math.random() - 0.5).slice(0, 2);
      for (const id of who) this.reply(id, pick(intent === 'ecole' ? REPLY.ecole : REPLY.salut[id] || ['Ha ha']), rand(3, 9), 'groupe');
      if (!who.length) this.pend.push({ t: 6, key: 'groupe', from: 'emmanuel', text: 'Les gars dorment ou sont en cours. On se parle plus tard.' });
      return;
    }
    const st = this.status(key);
    if (!st.ok) { if (st.why === 'cours') this.reply(key, 'Je suis en cours, je réponds à la pause.', rand(60, 120)); return; }
    let r;
    if (intent === 'ou') r = st.why === 'quartier' ? pick(REPLY.ou) : 'Je ne suis pas au quartier pour le moment.';
    else if (intent === 'ecole') r = pick(REPLY.ecole);
    else r = pick(REPLY.salut[key] || ['Ok !']);
    this.reply(key, r);
    if (this.once('sms' + key)) this.addRel(key, 1);
  }
  // messages reçus depuis le reste du jeu (G.ui.sms)
  inbox(from, text) {
    const map = { Maman: 'maman', Papa: 'papa', Clorene: 'clorene', Malachie: 'grace' };
    let key = map[from]; if (!key) { const n = G.npcs.list.find((x) => x.name === from || x.name.startsWith(from)); key = n?.id || from; }
    this.push(key, key, text, true);
  }
  unread() { let u = 0; for (const th of Object.values(this.S.threads)) for (const m of th) if (m.unread) u++; return u; }

  // ---------------- sortie organisée ----------------
  propose(o, delayH) {
    const S = this.S, s = G.state;
    if (S.outing && S.outing.status !== 'done') { G.ui.toast('Une sortie est déjà prévue.', 'bad'); return false; }
    const at = s.day * 24 + (s.time % 24) + delayH, h = at % 24;
    const W = G.world, p = o.spot ? W.spots[o.spot] : W.places[o.place];
    this.push('groupe', 'moi', `Les gars, on se retrouve ${delayH ? 'dans 1 h' : 'maintenant'} : ${o.name} pour ${o.act} ?`, false);
    const yes = [], no = [];
    for (const id of FRIENDS) {
      const st = this.status(id), r = this.rel(id);
      const willing = st.ok && h >= 7 && h < 21.5 && (r >= 5 || Math.random() < 0.5) && Math.random() < 0.85;
      (willing ? yes : no).push(id);
    }
    const picked = yes.slice(0, 5);
    let t = 3;
    for (const id of picked) { this.reply(id, pick(['Je viens !', 'Ok, j\'arrive.', 'Partant !', 'On y va, ndeko.']), t, 'groupe'); t += rand(1.5, 4); }
    for (const id of no.slice(0, 2)) { this.reply(id, this.status(id).why === 'cours' ? 'Je suis en cours…' : pick(['Pas aujourd\'hui, désolé.', 'Je ne peux pas, je dois aider à la maison.']), t, 'groupe'); t += rand(2, 4); }
    if (!picked.length) { this.pend.push({ t: t + 1, key: 'groupe', from: 'emmanuel', text: 'Personne n\'est libre à cette heure-là. Essaie plus tard (entre 7h et 21h, hors heures de cours).' }); return true; }
    S.outing = { k: o.k, name: o.name, x: p.x, z: p.z, at, ids: picked, status: 'planned' };
    G.ui.toast(`Sortie prévue à ${fmtTime(h)} : ${o.name}. Rejoins tes amis là-bas.`, 'good');
    G.state.gps = { x: p.x, z: p.z, label: 'Sortie : ' + o.name };
    return true;
  }
  _outingTick() {
    const S = this.S, o = S.outing; if (!o || o.status === 'done') return;
    const s = G.state, now = s.day * 24 + (s.time % 24), P = G.player.pos;
    if (o.status === 'planned' && now >= o.at) {
      o.status = 'gathering';
      for (const id of o.ids) {
        const n = G.npcs.byId[id]; if (!n || S.walking.includes(id)) continue;
        n.outing = 'sortie'; n.follow = null; n.curKey = null;
        if (n.hidden || n.distP > 80) { n.hidden = false; n.place(o.x + rand(-2, 2), o.z + rand(-2, 2), 0, 'chat'); }
        else G.npcs.walkTo(n, { x: o.x + rand(-2, 2), z: o.z + rand(-2, 2) }, { pose: 'chat', speed: 1.8 });
      }
      this.push('groupe', 'emmanuel', `On est en route vers ${o.name} !`);
    }
    if (o.status === 'gathering') {
      if (Math.hypot(P.x - o.x, P.z - o.z) < 9) {
        o.status = 'active'; o.until = now + 0.75;
        for (const id of o.ids) { const n = G.npcs.byId[id]; if (n && !S.walking.includes(id)) { n.outing = null; this.startWalk(n); this.addRel(id, 3); } }
        this.memory(`Sortie « ${o.name} » avec ${o.ids.map((x) => this.name(x)).join(', ')}`);
        G.ui.toast('Tes amis sont là ! Promène-toi avec eux (ils te suivent).', 'good');
        if (!this.mdone('sortie')) this.complete('sortie');
        if (G.state.gps?.label?.startsWith('Sortie')) G.state.gps = null;
      } else if (now > o.at + 1.5) {
        o.status = 'done';
        for (const id of o.ids) { const n = G.npcs.byId[id]; if (n) { n.outing = null; n.curKey = null; } this.addRel(id, -1); }
        this.push('groupe', 'padou', 'Tu nous as posé un lapin, Closthène ! On est rentrés.');
        if (G.state.gps?.label?.startsWith('Sortie')) G.state.gps = null;
      }
    }
    if (o.status === 'active' && now > o.until) {
      o.status = 'done';
      for (const id of o.ids) { const n = G.npcs.byId[id]; if (n && S.walking.includes(id)) this.stopWalk(n, true); }
      this.push('groupe', 'emmanuel', 'C\'était cool aujourd\'hui ! On remet ça.');
    }
  }

  // ---------------- photos ----------------
  photo() {
    const T = G.three, P = G.player;
    try {
      T.renderer.render(T.scene, T.camera);
      const url = T.renderer.domElement.toDataURL('image/jpeg', 0.62);
      const cam = T.camera, v = new THREE.Vector3();
      const who = G.npcs.list.filter((n) => n.visible && !n.hidden && n.kind === 'named' && Math.hypot(n.pos.x - P.pos.x, n.pos.z - P.pos.z) < 14 && (v.set(n.pos.x, 1.2, n.pos.z).project(cam), Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1));
      const names = who.map((n) => n.name);
      const cap = names.length ? 'Avec ' + names.slice(0, 5).join(', ') : 'Massina, ' + DAYS[(G.state.day - 1) % 7].toLowerCase();
      this.photos.unshift({ url, cap, day: G.state.day, time: G.state.time % 24 });
      if (this.photos.length > 12) this.photos.length = 12;
      for (const n of who) if ((FRIENDS.includes(n.id) || FAMILY.includes(n.id)) && this.once('photo' + n.id)) this.addRel(n.id, 1);
      if (names.length) this.memory('Photo : ' + cap);
      G.audio?.tone(1800, 0.05, 'square', 0.1); G.ui.toast('Photo enregistrée dans la galerie' + (names.length ? ' : ' + cap : '.'), 'good');
      return true;
    } catch (e) { G.ui.toast('Impossible de prendre la photo sur cet appareil.', 'bad'); return false; }
  }

  // ---------------- repas en famille ----------------
  mealSlot() {
    const h = G.state.time % 24, wd = ((G.state.day - 1) % 7) < 5;
    if (wd ? h >= 6 && h < 6.4 : h >= 7.5 && h < 8) return 'matin';
    if (!wd && h >= 13 && h < 13.75) return 'midi';
    if (h >= 19.5 && h < 20.25) return 'soir';
    return null;
  }
  familyAtTable() { return FAMILY.map((id) => G.npcs.byId[id]).filter((n) => n && !n.hidden && !n.goto && n.home?.startsWith('d') && n.pose === 'sit'); }
  familyMeal() {
    const slot = this.mealSlot(), P = G.player, S = G.world.spots.dPlayer, s = G.state;
    if (!slot) return;
    const fam = this.familyAtTable();
    P.sitAt(S.x, S.z, S.h, 14, { end: () => G.ui.toast('Fin du repas. Merci Maman !', 'good') });
    if (!this.once('meal' + slot)) { G.ui.toast('Tu as déjà mangé à ce repas. Tu restes un peu avec la famille.', ''); return; }
    const n = s.needs; n.faim = clamp(n.faim + 40, 0, 100); n.soif = clamp(n.soif + 12, 0, 100);
    s.meals[slot === 'matin' ? 'matin' : slot] = true; if (slot === 'soir') s.meals.soir = true; if (slot === 'midi') s.meals.midi = true;
    for (const m of fam) this.addRel(m.id, 1);
    const day = G.state.day;
    const lines = slot === 'matin'
      ? [['maman', 'Mangez bien, la journée est longue. Il y a du thé et du pain.'], ['papa', 'Closthène, sois sérieux à l\'école aujourd\'hui.'], ['grace', 'Grand frère, tu me donnes ta part de pain ?'], ['clorene', 'Malachie, laisse-le manger !']]
      : (day % 3 === 0
        ? [['grace', 'C\'est Closthène qui a fini l\'eau du fût !'], ['clorene', 'Non, c\'est toi Malachie, je t\'ai vue !'], ['papa', 'Ça suffit, les enfants. À table, on ne se dispute pas.'], ['maman', 'Mangez. Demain, chacun ira chercher de l\'eau.']]
        : [['papa', 'Ce poisson est très bon, Hélène.'], ['maman', 'Merci Clotaire. Closthène, raconte-nous ta journée.'], ['clorene', 'Il a encore traîné avec Emmanuel, je parie !'], ['grace', 'Ha ha ha !']]);
    let t = 0.6;
    for (const [id, line] of lines) { const m = G.npcs.byId[id]; if (m && fam.includes(m)) { G.npcs.pending.push({ t, n: m, line }); t += 3.2; } }
    G.ui.toast(`Repas en famille (${fam.length + 1} à table). Faim +40, Soif +12.`, 'good'); G.audio?.pickup();
    G.missions.event('eat');
    if (slot === 'matin' && !this.mdone('petitdej')) { this.complete('petitdej'); for (const m of fam) this.addRel(m.id, 1); }
    if (this.once('memmeal')) this.memory(slot === 'matin' ? 'Petit-déjeuner en famille' : 'Repas en famille');
  }

  // ---------------- fête du quartier (samedi 18h – 22h30) ----------------
  partyOn() { const wd = (G.state.day - 1) % 7, h = G.state.time % 24; return wd === 5 && h >= 18 && h < 22.5; }
  _buildParty() {
    const g = new THREE.Group(), c = G.world.spots.fete;
    const cols = [0xff4a4a, 0xf2c14e, 0x4ad04a, 0x4a8aff, 0xff7ad0];
    this.bulbs = [];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: cols[i % cols.length] }));
      m.position.set(c.x + Math.cos(a) * 4.2, 2.9 + Math.sin(i) * 0.1, c.z + Math.sin(a) * 4.2); g.add(m); this.bulbs.push(m);
    }
    for (const [x, z] of [[-3.4, 0], [3.4, 0]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 6), new THREE.MeshStandardMaterial({ color: 0x555555 })); p.position.set(c.x + x, 1.5, c.z + z); g.add(p);
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.0, 0.5), new THREE.MeshStandardMaterial({ color: 0x111111 })); sp.position.set(c.x + x * 0.8, 0.5, c.z + 3.2); g.add(sp);
    }
    const l = new THREE.PointLight(0xffa060, 0, 18, 1.6); l.position.set(c.x, 3.2, c.z); g.add(l); this.partyLight = l;
    this.scene.add(g); this.partyGroup = g;
  }
  dance() {
    const P = G.player, c = G.world.spots.fete;
    P.sitAt(P.pos.x, P.pos.z, Math.atan2(c.x - P.pos.x, c.z - P.pos.z), 10, { pose: 'dance' });
    G.ui.toast('Tu danses avec le quartier ! (bouge pour arrêter)', 'good');
    if (this.once('fete')) {
      const near = G.npcs.list.filter((n) => n.mode === 'dance' && Math.hypot(n.pos.x - c.x, n.pos.z - c.z) < 8);
      for (const n of near) if (n.kind === 'named') this.addRel(n.id, 2);
      G.state.stats.charisme = Math.min(100, G.state.stats.charisme + 3);
      this.memory('Fête du quartier : danse avec ' + near.length + ' personnes');
      if (!this.mdone('fete')) this.complete('fete');
    }
  }

  // ---------------- courses pour Maman ----------------
  startCourses() { const S = this.S; S.courses = { step: 'acheter' }; G.economy.earn(2000, 'Argent des courses de Maman'); G.ui.toast('Maman t\'a donné 2 000 FCFA : achète les courses auprès de Maman Bilongo au marché.', 'good'); G.state.gps = { x: G.npcs.byId.bilongo.pos.x, z: G.npcs.byId.bilongo.pos.z, label: 'Courses : Maman Bilongo' }; }
  buyCourses() {
    const S = this.S; if (!G.economy.spend(1500, 'Courses de Maman (manioc, poisson, légumes)')) return;
    S.courses.step = 'rapporter'; G.player.setCarry('basin'); G.audio?.pickup();
    G.ui.toast('Panier acheté (1 500 FCFA). Rapporte-le à Maman à la cuisine. Tu gardes la monnaie : 500 FCFA.', 'good');
    G.state.gps = { x: G.world.spots.kitchen.x, z: G.world.spots.kitchen.z, label: 'Cuisine de Maman' };
  }
  giveCourses() {
    const S = this.S; S.courses = null; G.player.setCarry(null); G.state.gps = null;
    this.addRel('maman', 4); this.memory('Courses au marché pour Maman Hélène');
    if (!this.mdone('courses')) this.complete('courses');
  }

  update(dt) {
    const S = this.S;
    // réponses en attente
    for (let i = this.pend.length - 1; i >= 0; i--) {
      const q = this.pend[i]; q.t -= dt;
      if (q.t <= 0) { this.pend.splice(i, 1); this.push(q.key, q.from, q.text); if (!G.phone?.isOpen || G.phone.app !== 'thread') { G.audio?.phone(); G.ui.toast(`${q.key === 'groupe' ? 'Les amis de Massina · ' : ''}${this.name(q.from)} : ${q.text}`, ''); } else G.phone.refresh?.(); }
    }
    // promenade : distance parcourue ensemble
    const P = G.player, walk = this.walking();
    if (walk.length) {
      const d = this.lastP ? Math.hypot(P.pos.x - this.lastP.x, P.pos.z - this.lastP.z) : 0;
      if (d < 5) this.walkDist += d;
      if (this.walkDist > 100) { this.walkDist = 0; for (const n of walk) if (this.once('walk' + n.id + Math.floor(G.state.time))) this.addRel(n.id, 1); }
      const ids = walk.map((n) => n.id);
      if (!this.mdone('jsp') && ['junior', 'sita', 'padou'].every((x) => ids.includes(x))) { S.jspDist = (S.jspDist || 0) + d; if (S.jspDist > 150) { this.complete('jsp'); ['junior', 'sita', 'padou'].forEach((x) => this.addRel(x, 3)); } }
      // la nuit, les amis rentrent
      const h = G.state.time % 24; if (h >= 22.5 || h < 5) for (const n of walk) { this.stopWalk(n, false); }
    }
    this.lastP = { x: P.pos.x, z: P.pos.z };
    this._outingTick();
    // messages automatiques du groupe
    const h = G.state.time % 24, wd = ((G.state.day - 1) % 7) < 5;
    if (wd && h >= 6.1 && h < 6.2 && this.once('g610')) this.push('groupe', 'emmanuel', 'Les gars, on est à l\'arrêt de Massina. Le bus part à 6h30 !');
    if (wd && h >= 6.33 && h < 6.45 && this.once('g620') && Math.hypot(P.pos.x + 22, P.pos.z - 7.6) > 25 && G.state.flags.enrolled) { G.ui.sms('Emmanuel', 'Closthène, tu es où ? Le bus part dans 10 minutes !'); }
    if (h >= 13 && h < 13.1 && this.once('g13')) this.push('groupe', pick(FRIENDS), pick(['Qui vient au terrain cet après-midi ?', 'Mme Itoua a donné trop d\'exercices…', 'Ce soir match à la télé !']));
    if ((G.state.day - 1) % 7 === 5 && h >= 10 && h < 10.1 && this.once('gfete')) this.push('groupe', 'berca', 'N\'oubliez pas : fête du quartier ce soir à 18h, rue nord !');
    // anniversaire de Malachie (jour 6)
    if (G.state.day === 6 && h >= 7 && this.once('anniv')) G.ui.sms('Maman', 'Aujourd\'hui c\'est l\'anniversaire de Malachie ! Offre-lui un petit cadeau (jus, beignets…).');
    // fête
    const on = this.partyOn();
    if (on && !this.partyGroup) this._buildParty();
    if (this.partyGroup) {
      this.partyGroup.visible = on;
      if (on) {
        const night = h >= 18.5;
        this.partyLight.intensity = night ? 18 + Math.sin(G.elapsed * 6) * 6 : 0;
        this.bulbs.forEach((b, i) => { b.visible = night ? Math.sin(G.elapsed * 4 + i) > -0.4 : true; });
        const c = G.world.spots.fete, dp = Math.hypot(P.pos.x - c.x, P.pos.z - c.z);
        if (dp < 30 && G.audio?.ready) { this.beatT = (this.beatT || 0) - dt; if (this.beatT <= 0) { this.beatT = 0.42; const v = clamp(1 - dp / 30, 0, 1) * 0.16; G.audio.tone(70, 0.12, 'sine', v); if ((this.beatN = (this.beatN || 0) + 1) % 2) G.audio.tone(pick([523, 587, 659, 784]), 0.18, 'triangle', v * 0.5); } }
      }
    }
  }
}
