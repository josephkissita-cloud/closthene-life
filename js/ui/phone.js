// Téléphone de Closthène : Appels, Messages (groupe « Les amis de Massina »), Photos, École, Missions,
// Souvenirs, Banque, Carte, Profil, Garage, Boutique, Sauvegarde, Réglages.
import { G, fmt, fmtTime, DAYS } from '../core/G.js';
import { CONTACTS, OUTINGS, levelOf } from '../systems/social.js';
import { FRIENDS, FAMILY } from '../entities/npcs.js';
import { MAIN, SIDE } from '../systems/missions.js';
import { ITEMS } from '../systems/economy.js';
import { renderMusic, musicTick } from './musicapp.js';
import { toCode, fromCode, downloadSave, autosave } from '../core/state.js';

const ICON = {
  bank: '<path d="M3 10l9-6 9 6"/><path d="M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>',
  missions: '<path d="M5 3v18"/><path d="M5 4h11l-2 4 2 4H5"/>',
  map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/>',
  sms: '<path d="M4 5h16v11H8l-4 4z"/>',
  profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  garage: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17l4-7h5l3 7M10 10l-2-3H5"/>',
  shop: '<path d="M4 8h16l-1.5 12h-13z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
  save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
  calls: '<path d="M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A18 18 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  photos: '<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M8 6l2-3h4l2 3"/>',
  school: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 3 9 3 12 0v-5"/>',
  memories: '<path d="M12 21s-7-4.5-9-9a5 5 0 0 1 9-4 5 5 0 0 1 9 4c-2 4.5-9 9-9 9z"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
};
const APPS = [['music', 'Musique'], ['calls', 'Appels'], ['sms', 'Messages'], ['photos', 'Photos'], ['school', 'École'], ['missions', 'Missions'], ['memories', 'Souvenirs'], ['bank', 'Banque'], ['map', 'GPS / Carte'], ['profile', 'Profil'], ['garage', 'Garage'], ['shop', 'Boutique'], ['save', 'Sauvegarde'], ['settings', 'Réglages']];
const nm = (id) => G.npcs.byId[id]?.name || id;
const avatar = (id) => { const n = G.npcs.byId[id], c = n?.def?.app?.topColor || n?.def?.app?.top || '#6a4a30'; return `<span class="av" style="background:${typeof c === 'string' ? c : '#6a4a30'}">${(nm(id)[0] || '?').toUpperCase()}</span>`; };
const DELIVERY = [['pain', 150], ['eau', 50], ['sardines', 400], ['savon', 250], ['jus', 300], ['medicament', 1000]];

export class Phone {
  constructor() {
    G.phone = this; this.el = document.getElementById('phone'); this.scr = document.getElementById('phone-screen'); this.isOpen = false;
    document.querySelector('[data-act="phone-home"]').addEventListener('click', () => { G.audio?.click(); this.app ? this.home() : this.close(); });
    this.el.addEventListener('pointerdown', (e) => { if (e.target === this.el) this.close(); });
  }
  open(app) {
    if (G.mode !== 'play' && !this.isOpen) return;
    G.dialogue?.close(); this.isOpen = true; G.mode = 'ui'; this.el.classList.remove('hidden'); G.audio?.phone();
    document.getElementById('ph-time').textContent = fmtTime(G.state.time);
    app ? this.show(app) : this.home();
  }
  close() { if (!this.isOpen) return; this.isOpen = false; this.el.classList.add('hidden'); if (G.mode === 'ui' && !G.ui.modalOpen) G.mode = 'play'; }
  home() {
    this.app = null; const s = G.state, unread = s.messages.filter((m) => m.unread).length + (G.social?.unread() || 0);
    this.scr.innerHTML = `<div class="ph-clock"><b>${fmtTime(s.time)}</b><small>${DAYS[(s.day - 1) % 7]} · Jour ${s.day} · Massina</small></div>
      <div class="apps">${APPS.map(([k, n]) => `<button class="app" data-app="${k}"><i><svg viewBox="0 0 24 24">${ICON[k]}</svg></i>${n}${k === 'sms' && unread ? ` (${unread})` : ''}</button>`).join('')}</div>`;
    this.scr.querySelectorAll('[data-app]').forEach((b) => b.addEventListener('click', () => { G.audio?.click(); this.show(b.dataset.app); }));
  }
  frame(title, html) {
    this.scr.innerHTML = `<div class="ph-title"><button class="ph-back" aria-label="Retour">‹</button><h4>${title}</h4></div><div class="ph-body">${html}</div>`;
    this.scr.querySelector('.ph-back').addEventListener('click', () => { G.audio?.click(); this.home(); });
    return this.scr.querySelector('.ph-body');
  }
  show(app) {
    this.app = app; const s = G.state;
    const SO = G.social;
    if (app === 'music') { renderMusic(this); return; }
    if (app === 'calls') {
      const rows = CONTACTS.filter((id) => G.npcs.byId[id]).map((id) => { const st = SO.status(id), lv = levelOf(s.rel[id] || 0); return `<div class="contact">${avatar(id)}<div class="grow"><b>${nm(id)}</b><small>${FAMILY.includes(id) ? 'Famille' : FRIENDS.includes(id) ? 'Ami' : 'Quartier'} · ${lv.name} · ${st.ok ? 'disponible' : st.why === 'cours' ? 'en cours' : st.why === 'dort' ? 'dort' : 'indisponible'}</small></div><button class="btn sm" data-call="${id}">Appeler</button></div>`; }).join('');
      const hist = SO.S.calls.slice(0, 8).map((c) => `<div class="tx"><span>${nm(c.id)}<br><small class="muted">J${c.day} ${fmtTime(c.time)}</small></span><b class="${c.ok ? 'p' : 'n'}">${c.ok ? 'Appel' : 'Manqué'}</b></div>`).join('');
      const b = this.frame('Appels', rows + (hist ? '<p class="muted small">Historique</p>' + hist : ''));
      b.querySelectorAll('[data-call]').forEach((x) => x.addEventListener('click', () => this.callScreen(x.dataset.call)));
    } else if (app === 'sms') {
      s.messages.forEach((m) => (m.unread = false));
      const T = SO.S.threads, keys = ['groupe', ...CONTACTS.filter((k) => T[k]?.length), ...Object.keys(T).filter((k) => k !== 'groupe' && !CONTACTS.includes(k) && T[k].length)];
      const rows = keys.map((k) => { const th = T[k] || [], last = th[th.length - 1], un = th.filter((m) => m.unread).length; return `<button class="contact" data-th="${k}" style="width:100%;text-align:left;color:inherit;border:0">${k === 'groupe' ? '<span class="av" style="background:#d9622b">AM</span>' : avatar(k)}<div class="grow"><b>${k === 'groupe' ? 'Les amis de Massina' : nm(k)}${un ? ` (${un})` : ''}</b><small>${last ? (last.from === 'moi' ? 'Moi : ' : '') + last.text.slice(0, 48) : 'Groupe de 12 amis · Envoie un message'}</small></div></button>`; }).join('');
      const others = CONTACTS.filter((k) => !T[k]?.length && G.npcs.byId[k]).map((k) => `<button class="btn sm" data-th="${k}">${nm(k)}</button>`).join(' ');
      const b = this.frame('Messages', rows + `<p class="muted small" style="margin-top:8px">Nouveau message à :</p><div class="quick">${others}</div><p style="margin-top:8px"><button class="btn sm ghost" data-notifs="1">Notifications du jeu</button></p>`);
      b.querySelector('[data-notifs]').addEventListener('click', () => this.show('notifs'));
      b.querySelectorAll('[data-th]').forEach((x) => x.addEventListener('click', () => this.thread(x.dataset.th)));
    } else if (app === 'photos') {
      const P = SO.photos;
      const b = this.frame('Photos', `<button class="btn sm primary" data-a="snap">Prendre une photo</button> <span class="muted small">Le téléphone se range 1 s, la photo prend ce que voit la caméra.</span>
        <div class="photos" style="margin-top:8px">${P.map((p) => `<figure><img src="${p.url}" alt="${p.cap}"><figcaption class="muted small">${p.cap} · J${p.day} ${fmtTime(p.time)}</figcaption></figure>`).join('') || '<p class="muted">Aucune photo pour le moment.</p>'}</div><p class="muted small">Les photos restent pendant la session (12 maximum).</p>`);
      b.querySelector('[data-a="snap"]').addEventListener('click', () => { this.close(); setTimeout(() => { SO.photo(); setTimeout(() => this.open('photos'), 900); }, 350); });
    } else if (app === 'school') {
      this.frame('École — GEG Mfilou', G.school.html());
    } else if (app === 'memories') {
      const M = SO.S.memories;
      this.frame('Souvenirs', M.length ? M.map((m) => `<div class="sms"><small class="muted">${DAYS[(m.day - 1) % 7]} · Jour ${m.day} · ${fmtTime(m.time)}</small><br>${m.text}</div>`).join('') : '<p class="muted">Tes moments importants (repas, sorties, fêtes, nouvelles amitiés) apparaîtront ici.</p>');
    } else if (app === 'bank') {
      this.frame('Banque — Mobile Money', `<div class="bank-card"><small>Solde de Closthène</small><b>${fmt(s.money)} FCFA</b><small>Gagné : ${fmt(s.stats.earned)} · Dépensé : ${fmt(s.stats.spent)}</small></div>
        <p class="muted small">Dernières opérations</p>${s.transactions.length ? s.transactions.slice(0, 25).map((t) => `<div class="tx"><span>${t.l}<br><small class="muted">J${t.d} ${fmtTime(t.t)}</small></span><b class="${t.a > 0 ? 'p' : 'n'}">${t.a > 0 ? '+' : ''}${fmt(t.a)}</b></div>`).join('') : '<p class="muted">Aucune opération. Ton compte est vide : il faut trouver du travail.</p>'}`);
      G.missions.event('phone:bank');
    } else if (app === 'missions') {
      const M = s.missions;
      const cards = [];
      if (M.main) { const m = MAIN[M.main]; cards.push(`<div class="mission-card active"><span class="tag gold">Principale</span><h4>${m.title}</h4><p>${m.steps[M.step].text}</p><p class="muted small">Récompense : ${m.reward}</p></div>`); }
      for (const [k, q] of Object.entries(SIDE)) {
        const st = M.side[k];
        cards.push(`<div class="mission-card ${st === 'done' ? 'done' : st ? 'active' : ''}"><span class="tag ${st === 'done' ? 'green' : ''}">${st === 'done' ? 'Terminée' : st ? 'En cours' : 'Disponible'}</span><h4>${q.title}</h4><p>${st ? q.desc : 'Parle à ' + G.npcs.byId[q.npc].name + ' pour commencer.'}</p><p class="muted small">Récompense : ${q.reward}</p></div>`);
      }
      cards.push('<p class="muted small" style="margin-top:6px">Missions sociales</p>');
      for (const m of SO.MISSIONS) { const done = SO.mdone(m.k); cards.push(`<div class="mission-card ${done ? 'done' : ''}"><span class="tag ${done ? 'green' : ''}">${done ? 'Terminée' : 'Disponible'}</span><h4>${m.title}</h4><p>${m.desc}</p><p class="muted small">Récompense : ${m.reward}</p></div>`); }
      for (const id of M.done) cards.push(`<div class="mission-card done"><span class="tag green">Terminée</span><h4>${MAIN[id].title}</h4></div>`);
      cards.push(`<div class="mission-card"><span class="tag">Petits boulots</span><h4>Gagner de l'argent</h4><p>Mama Ngudi (beignets) · Tonton Mbemba (lavage) · Maman Bilongo (porteur au marché) · Ya Mado (revente de crédit) · Passants perdus (pourboires) · Pièces par terre.</p></div>`);
      this.frame('Missions', cards.join(''));
    } else if (app === 'map') { this.close(); G.map.open(); }
    else if (app === 'notifs') {
      s.messages.forEach((m) => (m.unread = false));
      this.frame('Notifications', s.messages.map((m) => `<div class="sms"><b>${m.from}</b> <small class="muted">J${m.day} ${fmtTime(m.time)}</small><br>${m.text}</div>`).join('') || '<p class="muted">Aucun message.</p>');
    } else if (app === 'profile') {
      this.frame('Profil — Closthène', `<p class="muted small">Étudiant de 19 ans, vit chez ses parents à Massina (Brazzaville).</p>${G.ui.statsHTML()}`);
    } else if (app === 'garage') {
      const V = G.vehicles, P = G.player.pos, list = V.drivables.filter((v) => !v.gone && V.owned(v));
      const b = this.frame('Garage', list.length ? list.map((v, i) => { const st = V.st(v); return `<div class="item"><div class="grow"><b>${v.label}</b><small>Essence ${Math.round(st.fuel)} % · État ${Math.round(st.cond)} % · à ${Math.round(Math.hypot(v.pos.x - P.x, v.pos.z - P.z))} m</small></div><button class="btn sm" data-gps="${i}">GPS</button></div>`; }).join('') + '<p class="muted small">Essence : Station Massina (650 FCFA/L). Réparations : Garage de Tonton Mbemba. Voitures d\'occasion : Auto Occasion Mfilou.</p>'
        : '<p class="muted">Tu n\'as aucun véhicule. Junior peut te prêter sa moto si tu lui rends service, Papa peut te prêter sa voiture, et le parking d\'occasion de Mfilou vend des voitures.</p>');
      b.querySelectorAll('[data-gps]').forEach((x) => x.addEventListener('click', () => { const v = list[+x.dataset.gps]; s.gps = { x: v.pos.x, z: v.pos.z, label: v.label }; G.ui.toast('GPS : ' + v.label + ' sur la mini-carte.', 'good'); }));
    } else if (app === 'shop') {
      const b = this.frame('Boutique — Livraison', `<p class="muted small">Un enfant du quartier t'apporte ta commande. Frais de livraison : 100 FCFA.</p>${DELIVERY.map(([id, p]) => `<div class="item"><div class="grow"><b>${ITEMS[id].name}</b><small>${ITEMS[id].desc}</small></div><span class="price">${fmt(p + 100)}</span><button class="btn sm" data-o="${id}" data-p="${p + 100}">Commander</button></div>`).join('')}`);
      b.querySelectorAll('[data-o]').forEach((x) => x.addEventListener('click', () => {
        const id = x.dataset.o;
        if (G.economy.spend(+x.dataset.p, 'Commande livrée : ' + ITEMS[id].name)) { G.ui.toast('Commande passée… le petit Bryan arrive dans 30 secondes.', 'good'); setTimeout(() => { G.economy.addItem(id, 1); G.ui.toast(`Livré : ${ITEMS[id].name} (dans ton inventaire)`, 'good'); G.audio?.pickup(); G.missions.event('item'); }, 30000); }
      }));
    } else if (app === 'save') {
      const b = this.frame('Sauvegarde', `<p class="muted small">La partie est sauvegardée automatiquement sur ton téléphone (toutes les 45 s, après chaque action importante et quand tu quittes l'application). Bouton « Continuer » du menu pour reprendre. Tu peux aussi copier ce code ou télécharger le fichier pour la transférer sur un autre appareil.</p>
        <textarea class="code" readonly>${toCode()}</textarea>
        <div class="row-end"><button class="btn sm" data-a="copy">Copier le code</button><button class="btn sm primary" data-a="dl">Télécharger (.json)</button></div>
        <p class="muted small">Charger une sauvegarde : colle un code ici.</p><textarea class="code" placeholder="CL1-…" data-in="1"></textarea>
        <div class="row-end"><button class="btn sm" data-a="load">Charger ce code</button></div>`);
      b.querySelector('[data-a="copy"]').addEventListener('click', () => { const t = b.querySelector('textarea'); t.select(); try { navigator.clipboard?.writeText(t.value); } catch (e) {} try { document.execCommand('copy'); } catch (e) {} G.ui.toast('Code de sauvegarde copié.', 'good'); });
      b.querySelector('[data-a="dl"]').addEventListener('click', () => { G.ui.toast(downloadSave() ? 'Fichier de sauvegarde téléchargé.' : 'Téléchargement impossible : copie le code.', 'good'); });
      b.querySelector('[data-a="load"]').addEventListener('click', () => { const st = fromCode(b.querySelector('[data-in]').value); if (!st) { G.ui.toast('Code invalide.', 'bad'); return; } this.close(); G.game.load(st); });
      autosave('manuel');
    } else if (app === 'settings') { this.close(); G.menus.settings(); }
  }
  callScreen(id) {
    const SO = G.social, r = SO.call(id);
    const b = this.frame('Appel — ' + nm(id), `<div style="text-align:center;margin:10px 0">${avatar(id).replace('class="av"', 'class="av" style="width:64px;height:64px;font-size:26px;margin:0 auto 8px;display:flex"')}<p>${r.ok ? '« ' + r.text + ' »' : r.text}</p></div><div class="quick" style="justify-content:center">${r.ok ? `<button class="btn sm" data-c="news">Quoi de neuf ?</button>${FRIENDS.includes(id) ? '<button class="btn sm primary" data-c="join">Viens me rejoindre</button>' : ''}` : ''}<button class="btn sm ghost" data-c="end">Raccrocher</button></div><p class="muted small" data-out style="text-align:center"></p>`);
    b.querySelectorAll('[data-c]').forEach((x) => x.addEventListener('click', () => {
      const c = x.dataset.c, out = b.querySelector('[data-out]');
      if (c === 'end') { this.show('calls'); return; }
      if (c === 'news') { out.textContent = '« ' + ['Rien de spécial, je traîne au quartier.', 'J\'ai vu Piépié faire encore des bêtises.', 'On joue au foot plus tard, tu viens ?', 'Mme Itoua a donné beaucoup de devoirs…', 'Samedi soir, c\'est la fête du quartier !'][Math.floor(Math.random() * 5)] + ' »'; if (SO.once('call' + id)) SO.addRel(id, 1); }
      if (c === 'join') { const n = r.n; if (n.onBus || G.city?.riding) { out.textContent = 'Pas maintenant, on est dans le bus.'; return; } SO.bringToPlayer(n); this.close(); G.ui.toast(`${n.name} arrive à pied vers toi.`, 'good'); }
    }));
  }
  thread(key) {
    const SO = G.social; this.app = 'thread'; this.cur = key;
    const th = SO.thread(key); th.forEach((m) => (m.unread = false));
    const grp = key === 'groupe';
    const msgs = th.slice(-40).map((m) => `<div class="msg ${m.from === 'moi' ? 'me' : ''}">${m.from !== 'moi' && grp ? `<small>${nm(m.from)}</small>` : ''}${m.text}<small>J${m.day} ${fmtTime(m.time)}</small></div>`).join('') || '<p class="muted small">Aucun message.</p>';
    const quick = grp
      ? [['salut', 'Salut tout le monde !'], ['ecole', 'On prend le bus de 6h30 ensemble demain ?'], ['sortie', 'Proposer une sortie…']]
      : [['salut', 'Salut, ça va ?'], ['ou', 'Tu es où ?'], ['ecole', 'On se voit à l\'école ?'], ['call', 'Appeler']];
    const b = this.frame(grp ? 'Les amis de Massina' : nm(key), `<div class="thread">${msgs}</div><div class="quick">${quick.map(([k, t]) => `<button class="btn sm" data-q="${k}">${t}</button>`).join('')}</div><div data-sortie></div>`);
    const tb = b.querySelector('.thread'); tb.scrollTop = tb.scrollHeight;
    b.querySelectorAll('[data-q]').forEach((x) => x.addEventListener('click', () => {
      const q = x.dataset.q;
      if (q === 'call') { this.callScreen(key); return; }
      if (q === 'sortie') {
        const box = b.querySelector('[data-sortie]');
        box.innerHTML = `<p class="muted small">Où et quand ?</p>${OUTINGS.map((o, i) => `<div class="item"><div class="grow"><b>${o.name}</b><small>${o.act}</small></div><button class="btn sm" data-o="${i}" data-d="0">Maintenant</button><button class="btn sm" data-o="${i}" data-d="1">Dans 1 h</button></div>`).join('')}`;
        box.querySelectorAll('[data-o]').forEach((y) => y.addEventListener('click', () => { if (SO.propose(OUTINGS[+y.dataset.o], +y.dataset.d)) this.thread('groupe'); }));
        return;
      }
      SO.send(key, x.textContent, q); this.thread(key);
    }));
  }
  refresh() { if (!this.isOpen) return; if (this.app === 'thread') this.thread(this.cur); else if (this.app === 'music') { const sc = this.scr.querySelector('.ph-body')?.scrollTop || 0; renderMusic(this); const b = this.scr.querySelector('.ph-body'); if (b) b.scrollTop = sc; } }
  musicTick() { musicTick(this); }
}
