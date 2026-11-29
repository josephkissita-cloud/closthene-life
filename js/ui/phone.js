// Téléphone de Closthène : Banque, Missions, Carte, Messages, Profil, Garage, Boutique, Sauvegarde, Paramètres.
import { G, fmt, fmtTime, DAYS } from '../core/G.js';
import { MAIN, SIDE } from '../systems/missions.js';
import { ITEMS } from '../systems/economy.js';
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
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
};
const APPS = [['bank', 'Banque'], ['missions', 'Missions'], ['map', 'Carte'], ['sms', 'Messages'], ['profile', 'Profil'], ['garage', 'Garage'], ['shop', 'Boutique'], ['save', 'Sauvegarde'], ['settings', 'Réglages']];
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
    this.app = null; const s = G.state, unread = s.messages.filter((m) => m.unread).length;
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
    if (app === 'bank') {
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
      for (const id of M.done) cards.push(`<div class="mission-card done"><span class="tag green">Terminée</span><h4>${MAIN[id].title}</h4></div>`);
      cards.push(`<div class="mission-card"><span class="tag">Petits boulots</span><h4>Gagner de l'argent</h4><p>Mama Ngudi (beignets) · Tonton Mbemba (lavage) · Maman Bilongo (porteur au marché) · Ya Mado (revente de crédit) · Passants perdus (pourboires) · Pièces par terre.</p></div>`);
      this.frame('Missions', cards.join(''));
    } else if (app === 'map') { this.close(); G.map.open(); }
    else if (app === 'sms') {
      s.messages.forEach((m) => (m.unread = false));
      this.frame('Messages', s.messages.map((m) => `<div class="sms"><b>${m.from}</b> <small class="muted">J${m.day} ${fmtTime(m.time)}</small><br>${m.text}</div>`).join('') || '<p class="muted">Aucun message.</p>');
    } else if (app === 'profile') {
      this.frame('Profil — Closthène', `<p class="muted small">Étudiant de 19 ans, vit chez ses parents à Massina (Brazzaville).</p>${G.ui.statsHTML()}`);
    } else if (app === 'garage') {
      const ms = s.vehicles.moto, has = ms.borrowed || ms.owned, mt = G.vehicles.moto;
      const b = this.frame('Garage', has ? `<div class="item"><div class="grow"><b>Moto de Ya Junior (prêtée)</b><small>Essence ${Math.round(ms.fuel)} % · État ${Math.round(ms.cond)} % · à ${Math.round(Math.hypot(mt.pos.x - G.player.pos.x, mt.pos.z - G.player.pos.z))} m</small></div></div>
        <button class="btn sm" data-gps="1">Localiser la moto (GPS)</button><p class="muted small">Essence : Station Massina (650 FCFA/L). Réparations : Garage de Tonton Mbemba.</p>`
        : '<p class="muted">Tu n\'as aucun véhicule. Ya Junior pourrait te prêter sa moto si tu lui rends un service.</p>');
      b.querySelector('[data-gps]')?.addEventListener('click', () => { s.gps = { x: mt.pos.x, z: mt.pos.z, label: 'Moto' }; G.ui.toast('GPS : moto localisée sur la mini-carte.', 'good'); });
    } else if (app === 'shop') {
      const b = this.frame('Boutique — Livraison', `<p class="muted small">Un enfant du quartier t'apporte ta commande. Frais de livraison : 100 FCFA.</p>${DELIVERY.map(([id, p]) => `<div class="item"><div class="grow"><b>${ITEMS[id].name}</b><small>${ITEMS[id].desc}</small></div><span class="price">${fmt(p + 100)}</span><button class="btn sm" data-o="${id}" data-p="${p + 100}">Commander</button></div>`).join('')}`);
      b.querySelectorAll('[data-o]').forEach((x) => x.addEventListener('click', () => {
        const id = x.dataset.o;
        if (G.economy.spend(+x.dataset.p, 'Commande livrée : ' + ITEMS[id].name)) { G.ui.toast('Commande passée… le petit Bryan arrive dans 30 secondes.', 'good'); setTimeout(() => { G.economy.addItem(id, 1); G.ui.toast(`Livré : ${ITEMS[id].name} (dans ton inventaire)`, 'good'); G.audio?.pickup(); G.missions.event('item'); }, 30000); }
      }));
    } else if (app === 'save') {
      const b = this.frame('Sauvegarde', `<p class="muted small">La partie est sauvegardée automatiquement pendant la session (toutes les 45 s et après chaque action importante). Pour la garder d'une session à l'autre, copie ce code ou télécharge le fichier.</p>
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
}
