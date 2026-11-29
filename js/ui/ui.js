// HUD + fenêtres : argent, heure, météo, besoins, mission, mini-carte, notifications, bulles,
// boutiques, inventaire, armoire, statistiques.
import * as THREE from 'three';
import { G, fmt, fmtTime, DAYS, clamp } from '../core/G.js';
import { autosave } from '../core/state.js';
import { ITEMS, SHOPS, CLOTHES, HAIRCUTS } from '../systems/economy.js';
import { HAIR_COLORS, BEARDS } from '../entities/character.js';
import { coverFor } from '../systems/music.js';

const $ = (id) => document.getElementById(id);
const WEATHER = { clair: 'Soleil', nuageux: 'Nuageux', pluie: 'Pluie' };

export class UI {
  constructor() {
    G.ui = this;
    // autoradio de la voiture : chaque bouton agit réellement sur G.music
    this.carRadio = $('car-radio');
    this.carRadio.querySelectorAll('[data-cr]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation(); G.audio?.click(); const M = G.music, S = M.S, k = b.dataset.cr;
      const live = S.on && S.out === 'car';
      if (k === 'power') M.carRadio();
      else if (!live && k !== 'list') M.carRadio(true);
      else if (k === 'prevst') M.nextStation(-1); else if (k === 'nextst') M.nextStation(1);
      else if (k === 'toggle') M.toggle(); else if (k === 'next') M.next(1);
      else if (k === 'vdown') M.setVol(S.vol - 0.1); else if (k === 'vup') M.setVol(S.vol + 0.1);
      else if (k === 'mute') M.mute();
      if (k === 'list') G.phone.open('music');
      this.updateCarRadio();
    }));
    this.moneyEl = $('hud-money'); this.dayEl = $('hud-day'); this.timeEl = $('hud-time'); this.weatherEl = $('hud-weather');
    this.needEls = {}; document.querySelectorAll('.need').forEach((e) => (this.needEls[e.dataset.need] = e));
    this.mm = $('minimap'); this.mctx = this.mm.getContext('2d');
    this.toastsEl = $('toasts'); this.bubblesEl = $('bubbles'); this.bubbles = new Map();
    this.modalEl = $('modal'); this.modalTitle = $('modal-title'); this.modalBody = $('modal-body');
    this.vehHud = $('vehicle-hud'); this.debugEl = $('debug');
    this.tmpV = new THREE.Vector3();
    this.mmT = 0; this.shownMoney = null;
    document.querySelector('[data-act="close-modal"]').addEventListener('click', () => this.closeModal());
    this.modalEl.addEventListener('pointerdown', (e) => { if (e.target === this.modalEl) this.closeModal(); });
    // boutons du HUD
    document.querySelectorAll('#hud [data-act]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation(); G.audio?.click();
      const a = b.dataset.act;
      if (G.mode !== 'play' && a !== 'pause') return;
      const menu = $('hud-menu');
      if (a !== 'menu') menu.classList.add('hidden');
      if (a === 'phone') G.phone.open(); if (a === 'map') G.map.open(); if (a === 'inventory') this.openInventory(); if (a === 'pause') G.menus.pause();
      if (a === 'menu') menu.classList.toggle('hidden');
      if (a === 'camview') G.cam.cycleView();
      if (a === 'needs') { this.needsOpen = !this.needsOpen; }
      if (a === 'mission') { $('hud-mission').classList.toggle('open'); }
    }));
    this.mm.addEventListener('click', (e) => { e.stopPropagation(); if (G.mode === 'play') G.map.open(); });
    this.mm.style.pointerEvents = 'auto';
  }

  // ---------------------------------------------------------------- notifications
  toast(msg, type = '') {
    const t = document.createElement('div'); t.className = 'toast ' + type; t.textContent = msg;
    this.toastsEl.prepend(t);
    while (this.toastsEl.children.length > 2) this.toastsEl.lastChild.remove();
    setTimeout(() => { t.style.opacity = '0'; setTimeout(() => t.remove(), 400); }, 4200);
    this.lastToast = msg;
  }
  sms(from, text) {
    const s = G.state; s.messages.unshift({ from, text, day: s.day, time: +(s.time % 24).toFixed(2), unread: true });
    if (s.messages.length > 40) s.messages.length = 40;
    G.audio?.phone(); this.toast(`Message de ${from} : ${text}`, ''); try { G.social?.inbox(from, text); } catch (e) { console.warn(e); }
  }
  bumpMoney() { const m = this.moneyEl.parentElement; m.classList.remove('bump'); void m.offsetWidth; m.classList.add('bump'); }
  flashSave() { this.savedAt = performance.now(); }
  fade(cb, ms = 600) {
    const f = $('fade'); f.classList.add('on'); const prev = G.mode; G.mode = 'fade';
    setTimeout(() => { try { cb && cb(); } finally { setTimeout(() => { f.classList.remove('on'); if (G.mode === 'fade') G.mode = prev === 'fade' ? 'play' : prev; }, 250); } }, ms);
  }
  chapter(small, title, sub = '') {
    const c = $('chapter-card'); $('cc-small').textContent = small; $('cc-title').textContent = title;
    let p = c.querySelector('p'); if (!p) { p = document.createElement('p'); c.appendChild(p); } p.textContent = sub;
    c.classList.remove('hidden'); G.audio?.success();
    clearTimeout(this._ccT); this._ccT = setTimeout(() => c.classList.add('hidden'), 3600);
  }
  updateCarRadio() {
    const el = this.carRadio; if (!el || !G.music) return;
    const m = G.vehicles?.driving, show = !!(m && m.kind === 'car' && G.started);
    el.classList.toggle('hidden', !show); if (!show) return;
    const M = G.music, S = M.S, live = S.on && S.out === 'car' && M.cur;
    el.classList.toggle('on', !!live);
    $('cr-st').textContent = live ? M.station().name : 'Radio éteinte';
    $('cr-tr').textContent = live ? (M.paused ? 'En pause — ' : '') + M.cur.title + ' · ' + M.cur.artist : 'Touche ⏻ ou R pour allumer';
    const img = $('cr-cover'); const src = live ? coverFor(M.cur.user ? { ...M.cur, station: 'mine' } : M.cur) : ''; if (img.dataset.src !== src) { img.dataset.src = src; img.src = src || 'data:image/gif;base64,R0lGODlhAQABAAAAACw='; }
    $('cr-vol').textContent = S.mute ? '0' : Math.round(S.vol * 100);
    $('cr-play').textContent = live && !M.paused ? '❚❚' : '▶';
    $('cr-mute').classList.toggle('on', !!S.mute);
  }
  nowPlaying(tr, st) {
    const el = $('now-playing'); if (!el || !tr) return;
    el.querySelector('img').src = coverFor(tr.user ? { ...tr, station: 'mine' } : tr);
    el.querySelector('small').textContent = st.name + ' · ' + G.music.outName();
    el.querySelector('b').textContent = tr.title; el.querySelector('em').textContent = tr.artist;
    el.classList.remove('hidden'); clearTimeout(this._npT); this._npT = setTimeout(() => el.classList.add('hidden'), 4000);
  }
  bubble(npc, text, dur = 3) {
    if (text && npc?.pos && G.player && !npc.fixed && G.music && npc.pos.distanceTo?.(G.player.pos) < 9 && !this.bubbles.get(npc)) G.music.babble(0.35 * (1 - npc.pos.distanceTo(G.player.pos) / 9), 3 + Math.min(5, Math.floor(text.length / 12)));
    let b = this.bubbles.get(npc);
    if (!text) { if (b) { b.el.remove(); this.bubbles.delete(npc); } return; }
    if (!b) { const el = document.createElement('div'); el.className = 'bubble'; this.bubblesEl.appendChild(el); b = { el }; this.bubbles.set(npc, b); }
    b.el.textContent = text; b.t = dur;
  }
  bubbleAt(x, y, z, text, dur = 2.5) { this.bubble({ pos: new THREE.Vector3(x, 0, z), fixed: y, char: null }, text, dur); }

  // ---------------------------------------------------------------- modales
  modal(title, html, onMount) {
    this.modalTitle.textContent = title; this.modalBody.innerHTML = html;
    this.modalEl.classList.remove('hidden');
    if (G.mode === 'play' || G.mode === 'dialogue') { G.dialogue?.close(); G.mode = 'ui'; }
    this.modalOpen = true;
    onMount && onMount(this.modalBody);
  }
  closeModal() {
    if (!this.modalOpen) return;
    this.modalOpen = false; this.modalEl.classList.add('hidden');
    if (G.mode === 'ui' && !G.phone?.isOpen && !G.map?.isOpen) G.mode = 'play';
    this.onModalClose && (this.onModalClose(), (this.onModalClose = null));
  }
  rerender(fn) { const st = this.modalBody.scrollTop; fn(); this.modalBody.scrollTop = st; }

  openShop(kind) {
    if (kind === 'friperie') return this.openFriperie();
    if (kind === 'coiffeur') return this.openCoiffeur();
    const sh = SHOPS[kind];
    const row = (id, price, label) => `<div class="item"><div class="grow"><b>${label || ITEMS[id].name}</b><small>${ITEMS[id].desc} · tu en as ${G.state.inventory[id] || 0}</small></div><span class="price">${fmt(price)}</span>
      ${ITEMS[id].use ? `<button class="btn sm green" data-buy="${id}" data-p="${price}" data-use="1">Acheter + consommer</button>` : ''}<button class="btn sm" data-buy="${id}" data-p="${price}">Acheter</button></div>`;
    const html = `<p class="muted">Ton argent : <b>${fmt(G.state.money)} FCFA</b></p><div class="list">${sh.items.map(([id, p]) => row(id, p)).join('')}${(sh.wholesale || []).map(([id, p, l]) => row(id, p, l)).join('')}</div>`;
    this.modal(sh.title, html, (body) => body.querySelectorAll('[data-buy]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.buy;
      if (G.economy.buy(id, +b.dataset.p, ITEMS[id].name + ' — ' + sh.title) && b.dataset.use) G.economy.useItem(id);
      G.missions.event('item');
      this.rerender(() => this.openShop(kind));
    })));
  }
  openFriperie() {
    const html = `<p class="muted">Ton argent : <b>${fmt(G.state.money)} FCFA</b> · Les beaux habits augmentent ton charisme.</p><div class="list">${CLOTHES.map((c, i) => {
      const own = G.economy.ownsClothes(c);
      return `<div class="item"><span class="swatch" style="background:${c.color || '#444'}"></span><div class="grow"><b>${c.name}</b><small>${c.charisme ? 'Charisme +' + c.charisme : 'Style'}${own ? ' · possédé' : ''}</small></div><span class="price">${own ? '—' : fmt(c.price)}</span><button class="btn sm ${own ? 'ghost' : ''}" data-c="${i}">${own ? 'Porter / retirer' : 'Acheter'}</button></div>`;
    }).join('')}</div>`;
    this.modal('Friperie « La Sape »', html, (body) => body.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => { G.economy.buyClothes(CLOTHES[+b.dataset.c]); this.rerender(() => this.openFriperie()); })));
  }
  openCoiffeur() {
    const a = G.state.appearance;
    const html = `<p class="muted">Ton argent : <b>${fmt(G.state.money)} FCFA</b> · Coiffure actuelle : <b>${a.hair}</b></p>
      <div class="list">${HAIRCUTS.map(([id, name, p]) => `<div class="item"><div class="grow"><b>${name}</b><small>${a.hair === id ? 'Coiffure actuelle' : ''}</small></div><span class="price">${fmt(p)}</span><button class="btn sm" data-h="${id}" data-p="${p}" ${a.hair === id ? 'disabled' : ''}>Choisir</button></div>`).join('')}
      ${BEARDS.map((b) => `<div class="item"><div class="grow"><b>Barbe : ${b}</b></div><span class="price">200</span><button class="btn sm" data-b="${b}" ${a.beard === b ? 'disabled' : ''}>Choisir</button></div>`).join('')}</div>
      <div class="opt-group"><label>Couleur (teinture, 1 000 FCFA)</label><div class="opt-row">${HAIR_COLORS.map((c, i) => `<button class="swatch ${a.hairColor === i ? 'on' : ''}" style="background:${c}" data-hc="${i}" aria-label="couleur ${i}"></button>`).join('')}</div></div>`;
    this.modal('Salon de coiffure de Ya Serge', html, (body) => {
      body.querySelectorAll('[data-h]').forEach((b) => b.addEventListener('click', () => { if (G.economy.spend(+b.dataset.p, 'Coupe de cheveux')) { a.hair = b.dataset.h; G.player.rebuild(); G.state.stats.charisme = Math.min(100, G.state.stats.charisme + 1); this.toast('Nouvelle coupe ! Charisme +1', 'good'); autosave(); } this.rerender(() => this.openCoiffeur()); }));
      body.querySelectorAll('[data-b]').forEach((b) => b.addEventListener('click', () => { if (G.economy.spend(200, 'Taille de barbe')) { a.beard = b.dataset.b; G.player.rebuild(); } this.rerender(() => this.openCoiffeur()); }));
      body.querySelectorAll('[data-hc]').forEach((b) => b.addEventListener('click', () => { if (+b.dataset.hc !== a.hairColor && G.economy.spend(1000, 'Teinture')) { a.hairColor = +b.dataset.hc; G.player.rebuild(); } this.rerender(() => this.openCoiffeur()); }));
    });
  }
  openWardrobe() {
    const w = G.state.wardrobe, a = G.state.appearance;
    const pants = w.pants || ['#2b2f3a'], shoes = w.shoes || ['#e8e2d6'];
    const sw = (list, cur, key) => list.map((c) => `<button class="swatch ${cur === c ? 'on' : ''}" style="background:${c}" data-k="${key}" data-v="${c}" aria-label="${key}"></button>`).join('');
    const html = `<div class="opt-group"><label>Hauts</label><div class="opt-row">${sw(w.tops.map((t) => t.color), a.topColor, 'topColor')}</div></div>
      <div class="opt-group"><label>Pantalons</label><div class="opt-row">${sw(pants, a.pants, 'pants')}</div></div>
      <div class="opt-group"><label>Chaussures</label><div class="opt-row">${sw(shoes, a.shoes, 'shoes')}</div></div>
      <div class="opt-group"><label>Casquettes</label><div class="opt-row"><button class="chip ${!a.hat ? 'on' : ''}" data-k="hat" data-v="">Aucune</button>${sw(w.hats, a.hat, 'hat')}</div></div>
      <div class="opt-group"><label>Accessoires</label><div class="opt-row">${w.glasses ? `<button class="chip ${a.glasses ? 'on' : ''}" data-t="glasses">Lunettes</button>` : ''}${w.watch ? `<button class="chip ${a.watch ? 'on' : ''}" data-t="watch">Montre</button>` : ''}${!w.glasses && !w.watch ? '<span class="muted small">Achète des accessoires à la friperie.</span>' : ''}</div></div>
      <p class="muted small">Achète de nouveaux vêtements à la Friperie « La Sape ».</p>`;
    this.modal('Armoire', html, (body) => {
      body.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => { a[b.dataset.k] = b.dataset.v || null; G.player.rebuild(); this.rerender(() => this.openWardrobe()); }));
      body.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => { a[b.dataset.t] = !a[b.dataset.t]; G.player.rebuild(); this.rerender(() => this.openWardrobe()); }));
    });
    this.onModalClose = () => autosave('tenue');
  }
  openInventory() {
    const inv = G.state.inventory, ids = Object.keys(inv).filter((k) => inv[k] > 0);
    const html = `<div class="bank-card"><small>Argent liquide</small><b>${fmt(G.state.money)} FCFA</b></div>
      <div class="list">${ids.length ? ids.map((id) => `<div class="item"><div class="grow"><b>${ITEMS[id]?.name || id} × ${inv[id]}</b><small>${ITEMS[id]?.desc || ''}</small></div>${ITEMS[id]?.use ? `<button class="btn sm green" data-u="${id}">Utiliser</button>` : ''}</div>`).join('') : '<p class="muted">Ton sac est vide. Achète à manger et à boire à la boutique de Ya Mado.</p>'}</div>
      <div class="row-end"><button class="btn sm" data-w="1">Mes vêtements</button><button class="btn sm" data-s="1">Statistiques</button></div>`;
    this.modal('Inventaire', html, (body) => {
      body.querySelectorAll('[data-u]').forEach((b) => b.addEventListener('click', () => { G.economy.useItem(b.dataset.u); this.rerender(() => this.openInventory()); }));
      body.querySelector('[data-w]').addEventListener('click', () => this.openWardrobe());
      body.querySelector('[data-s]').addEventListener('click', () => this.openStats());
    });
  }
  statsHTML() {
    const s = G.state, st = s.stats, n = s.needs;
    const bar = (l, v) => `<div class="stat"><small>${l}</small><b>${Math.round(v)}</b><div class="pbar"><i style="width:${clamp(v, 0, 100)}%"></i></div></div>`;
    return `<div class="stat-grid">
      <div class="stat"><small>Jour</small><b>${s.day} · ${DAYS[(s.day - 1) % 7]}</b></div>
      <div class="stat"><small>Argent</small><b>${fmt(s.money)} FCFA</b></div>
      <div class="stat"><small>Total gagné</small><b>${fmt(st.earned)} FCFA</b></div>
      <div class="stat"><small>Total dépensé</small><b>${fmt(st.spent)} FCFA</b></div>
      ${bar('Éducation', st.education)}${bar('Force', st.force)}${bar('Charisme', st.charisme)}
      <div class="stat"><small>Réputation</small><b>${Math.round(st.reputation)}</b></div>
      <div class="stat"><small>Petits boulots</small><b>${st.jobsDone}</b></div>
      <div class="stat"><small>Crédit vendu</small><b>${st.creditSold}</b></div>
      <div class="stat"><small>Distance</small><b>${(st.distance / 1000).toFixed(2)} km</b></div>
      ${bar('Santé', n.sante)}
    </div>`;
  }
  openStats() { this.modal('Profil & statistiques — Closthène', this.statsHTML()); }

  // ---------------------------------------------------------------- mise à jour du HUD
  update(dt) {
    const s = G.state;
    if (this.shownMoney !== s.money) { this.shownMoney = s.money; this.moneyEl.textContent = fmt(s.money); }
    this.dayEl.textContent = `J${s.day} ${DAYS[(s.day - 1) % 7].slice(0, 3)}.`;
    this.timeEl.textContent = fmtTime(s.time);
    this.weatherEl.textContent = (this.savedAt && performance.now() - this.savedAt < 1500) ? 'Sauvegardé' : WEATHER[s.weather];
    let warn = false;
    for (const [k, e] of Object.entries(this.needEls)) {
      const v = s.needs[k]; const i = e._i || (e._i = e.querySelector('i'));
      i.style.width = v + '%'; e.classList.toggle('low', v < 20); e.classList.toggle('mid', v >= 20 && v < 35);
      if (v < 35) warn = true;
    }
    // les besoins ne s'affichent que lorsqu'ils deviennent bas (ou si le joueur touche l'heure)
    const ne = $('needs'); ne.classList.toggle('warn', warn); ne.classList.toggle('open', !!this.needsOpen);
    const ub = $('phone-badge'), un = (G.social?.unread() || 0) + s.messages.filter((m) => m.unread).length;
    if (this._un !== un) { this._un = un; ub.textContent = un > 9 ? '9+' : un; ub.classList.toggle('hidden', !un); }
    // mission
    const h = G.missions.hud();
    $('hud-mission-chapter').textContent = h.chapter; $('hud-mission-title').textContent = h.title; $('hud-mission-step').textContent = h.step;
    const pe = $('hud-mission-prog');
    if (h.prog) { pe.classList.remove('hidden'); pe.firstElementChild.style.width = (h.prog[0] / h.prog[1] * 100) + '%'; pe.title = `${h.prog[0]}/${h.prog[1]}`; }
    else pe.classList.add('hidden');
    const t = G.missions.currentTarget, jt = G.jobs.target();
    $('hud-mission-dist').textContent = h.prog ? `${fmt(h.prog[0])} / ${fmt(h.prog[1])}` + (t ? ` · ${t.label} ${Math.round(G.missions.dist)} m` : '') : (t ? `${t.label} · ${Math.round(G.missions.dist)} m` : '');
    // véhicule
    const V = G.vehicles, D = V.driving;
    this.vehHud.classList.toggle('hidden', !D);
    $('hud-mission').classList.toggle('empty', !h.step || h.step === '—');
    if (D) {
      const st = V.st(D), blink = (V.blink % 0.8) < 0.4;
      $('veh-speed').textContent = Math.round(Math.abs(D.speed) * 3.6); $('veh-fuel').style.width = st.fuel + '%'; $('veh-cond').style.width = st.cond + '%';
      $('veh-fuel').style.background = st.fuel < 15 ? 'var(--danger)' : ''; $('veh-cond').style.background = st.cond < 30 ? 'var(--danger)' : '';
      $('veh-gear').textContent = D.speed < -0.2 ? 'R' : D.speed > 0.2 ? 'D' : 'N';
      $('ind-l').classList.toggle('on', (D.ind === -1 || D.ind === 2) && blink); $('ind-r').classList.toggle('on', (D.ind === 1 || D.ind === 2) && blink);
      $('ind-lights').classList.toggle('on', !!D.lights); $('ind-lights').style.display = D.kind === 'car' ? '' : 'none';
    }
    // bulles
    const cam = G.three.camera, W = innerWidth, H = innerHeight;
    for (const [npc, b] of this.bubbles) {
      b.t -= dt; if (b.t <= 0) { b.el.remove(); this.bubbles.delete(npc); continue; }
      this.tmpV.set(npc.pos.x, npc.fixed ?? (npc.char ? 2.15 * (npc.def?.app?.scale || 1) : 2.2), npc.pos.z).project(cam);
      const vis = this.tmpV.z < 1 && Math.abs(this.tmpV.x) < 1.1 && Math.abs(this.tmpV.y) < 1.1 && (npc.visible !== false) && Math.hypot(npc.pos.x - G.player.pos.x, npc.pos.z - G.player.pos.z) < 30;
      b.el.style.display = vis ? '' : 'none';
      if (vis) b.el.style.transform = `translate(${(this.tmpV.x * 0.5 + 0.5) * W}px, ${(-this.tmpV.y * 0.5 + 0.5) * H}px) translate(-50%, -100%)`;
    }
    this.mmT -= dt; if (this.mmT <= 0) { this.mmT = 0.08; this.drawMinimap(t, jt); }
    if (G.settings.showFps) { this.debugEl.classList.remove('hidden'); this.debugEl.textContent = `${Math.round(G.fps || 0)} FPS · ${G.three.renderer.info.render.calls} draw · x${G.player.pos.x.toFixed(1)} z${G.player.pos.z.toFixed(1)}`; }
    else this.debugEl.classList.add('hidden');
  }
  drawMinimap(target, jobT) {
    const c = this.mctx, S = this.mm.width, P = G.player.pos, yaw = G.cam.yaw, sc = 1.15;
    c.save(); c.clearRect(0, 0, S, S);
    c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 1, 0, Math.PI * 2); c.clip();
    c.fillStyle = '#5d7a3c'; c.fillRect(0, 0, S, S);
    c.translate(S / 2, S / 2); c.rotate(yaw); c.scale(sc, sc); c.translate(-P.x, -P.z);
    const R = 75;
    for (const r of G.world.mapRects) {
      if (r.x1 < P.x - R || r.x0 > P.x + R || r.z1 < P.z - R || r.z0 > P.z + R) continue;
      c.fillStyle = r.color; c.fillRect(r.x0, r.z0, r.x1 - r.x0, r.z1 - r.z0);
    }
    // pièces, moto, PNJ nommés
    c.fillStyle = '#f2c14e'; for (const k of G.state.coins) { c.beginPath(); c.arc(k.x, k.z, 0.9, 0, 7); c.fill(); }
    for (const v of G.vehicles.drivables) if (G.vehicles.owned(v) && G.vehicles.driving !== v && !v.gone) { c.fillStyle = '#4aa3ff'; c.fillRect(v.pos.x - 1.5, v.pos.z - 1.5, 3, 3); }
    for (const b of G.city?.buses || []) { c.fillStyle = '#f2c14e'; c.fillRect(b.x - 2.5, b.z - 1.2, 5, 2.4); }
    const gps = G.state.gps;
    c.restore();
    const dot = (x, z, col, r = 4, ring) => {
      // position écran avec bord pour les cibles hors champ
      let dx = (x - P.x) * sc, dz = (z - P.z) * sc; const cs = Math.cos(yaw), sn = Math.sin(yaw);
      let u = dx * cs - dz * sn, v = dx * sn + dz * cs; const l = Math.hypot(u, v), max = S / 2 - 8;
      if (l > max) { u = u / l * max; v = v / l * max; }
      c.beginPath(); c.arc(S / 2 + u, S / 2 + v, r, 0, 7); c.fillStyle = col; c.fill(); if (ring) { c.lineWidth = 2; c.strokeStyle = '#1a1208'; c.stroke(); }
    };
    if (gps) dot(gps.x, gps.z, '#4aa3ff', 5, true);
    if (jobT) dot(jobT.x, jobT.z, '#2fb36b', 5, true);
    if (target) dot(target.x, target.z, '#f2c14e', 6, true);
    // joueur
    c.save(); c.translate(S / 2, S / 2); c.rotate(yaw - G.player.heading);
    c.beginPath(); c.moveTo(0, 7); c.lineTo(5, -5); c.lineTo(0, -2); c.lineTo(-5, -5); c.closePath();
    c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#1a1208'; c.lineWidth = 1.5; c.stroke(); c.restore();
    // nord
    const nx = Math.sin(yaw) * (S / 2 - 10), ny = -Math.cos(yaw) * (S / 2 - 10);
    c.fillStyle = '#fff'; c.font = 'bold 11px Satoshi, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', S / 2 + nx, S / 2 + ny);
  }
}
