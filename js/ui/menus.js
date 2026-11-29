// Menus : principal, création du personnage, paramètres, commandes, pause, chargement.
import { G } from '../core/G.js';
import { DEFAULT_APPEARANCE, hasSessionSave, sessionSave, fromCode, validate, toCode, downloadSave, autosave } from '../core/state.js';
import { SKINS, HAIR_COLORS, HAIRS, BEARDS } from '../entities/character.js';

const $ = (id) => document.getElementById(id);
const TOPS = ['#2f6fb3', '#c23b2a', '#f2c14e', '#1e8a4a', '#f4f4f4', '#1a1a1a', '#8a3ad0', '#e07a9a'];
const PANTS = ['#2b2f3a', '#2a3a6a', '#4a3a2a', '#6a6a5a', '#1a1a1a'];
const SHOES = ['#e8e2d6', '#1a1a1a', '#c02a2a', '#4a2a14', '#2a7ad0'];
const HAIR_LABEL = { court: 'Court', afro: 'Afro', dreadlocks: 'Dreadlocks', tresses: 'Tresses', crete: 'Crête', rase: 'Rasé' };

export class Menus {
  constructor() {
    G.menus = this;
    this.menuEl = $('menu'); this.creatorEl = $('creator');
    document.querySelectorAll('#menu [data-act]').forEach((b) => b.addEventListener('click', () => { G.audio?.init(); G.audio?.click(); this.menuAction(b.dataset.act); }));
    document.querySelector('[data-act="creator-back"]').addEventListener('click', () => { G.audio?.click(); this.showMenu(); });
    document.querySelector('[data-act="creator-start"]').addEventListener('click', () => { G.audio?.click(); this.creatorEl.classList.add('hidden'); G.game.newGame(this.app); });
  }
  showMenu() {
    G.mode = 'menu'; G.game.setView('orbit');
    this.creatorEl.classList.add('hidden'); this.menuEl.classList.remove('hidden');
    $('hud').classList.add('hidden'); $('touch').classList.add('hidden');
    const can = hasSessionSave() || !!G.state;
    $('btn-continue').disabled = !can;
  }
  menuAction(a) {
    if (a === 'new') this.creator();
    if (a === 'continue') { const st = G.state && G.started ? null : sessionSave(); if (G.started && G.state) G.game.resume(); else if (st) G.game.load(st); }
    if (a === 'load') this.loadDialog();
    if (a === 'settings') this.settings();
    if (a === 'controls') this.controls();
  }

  // ---------------------------------------------------------------- création
  creator() {
    this.menuEl.classList.add('hidden'); this.creatorEl.classList.remove('hidden'); G.mode = 'creator';
    this.app = { ...DEFAULT_APPEARANCE };
    G.game.setView('creator', this.app);
    this.renderCreator();
  }
  renderCreator() {
    const a = this.app, box = $('creator-options');
    const sw = (key, list, isIdx) => list.map((c, i) => `<button class="swatch ${(isIdx ? a[key] === i : a[key] === c) ? 'on' : ''}" style="background:${c}" data-k="${key}" data-v="${isIdx ? i : c}" data-n="${isIdx ? 1 : 0}" aria-label="${key} ${i + 1}"></button>`).join('');
    const ch = (key, list, lab) => list.map((v) => `<button class="chip ${a[key] === v ? 'on' : ''}" data-k="${key}" data-v="${v}">${lab ? lab[v] : v}</button>`).join('');
    box.innerHTML = `
      <div class="opt-group"><label>Teint</label><div class="opt-row">${sw('skin', SKINS, true)}</div></div>
      <div class="opt-group"><label>Coiffure</label><div class="opt-row">${ch('hair', HAIRS, HAIR_LABEL)}</div></div>
      <div class="opt-group"><label>Couleur des cheveux</label><div class="opt-row">${sw('hairColor', HAIR_COLORS, true)}</div></div>
      <div class="opt-group"><label>Barbe</label><div class="opt-row">${ch('beard', BEARDS)}</div></div>
      <div class="opt-group"><label>T-shirt</label><div class="opt-row">${sw('topColor', TOPS)}</div></div>
      <div class="opt-group"><label>Pantalon</label><div class="opt-row">${sw('pants', PANTS)}</div></div>
      <div class="opt-group"><label>Chaussures</label><div class="opt-row">${sw('shoes', SHOES)}</div></div>`;
    box.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => {
      G.audio?.click(0.5); a[b.dataset.k] = b.dataset.n === '1' ? +b.dataset.v : b.dataset.v;
      G.game.setView('creator', a); this.renderCreator();
    }));
  }

  // ---------------------------------------------------------------- paramètres
  settings() {
    const s = G.settings;
    const html = `
      <div class="settings-row"><label>Qualité graphique</label><div class="opt-row">${['low', 'medium', 'high', 'ultra'].map((q) => `<button class="chip ${s.quality === q ? 'on' : ''}" data-q="${q}">${G.QUALITY[q].name}</button>`).join('')}</div></div>
      <p class="muted small">${{ low: 'Bas : sans ombres, définition 1x, distance réduite — pour les téléphones modestes.', medium: 'Moyen : ombres 1024, définition 1,5x.', high: 'Élevé : ombres 2048, reflets du ciel, définition 2x, anticrénelage.', ultra: 'Ultra : ombres 4096, reflets, définition maximale, foule visible plus loin — téléphones puissants.' }[s.quality]} Résolution actuelle : ${(G.three.renderer.getPixelRatio()).toFixed(2)}x · ${Math.round(G.fps || 0)} FPS.</p>
      <div class="settings-row"><label>Résolution adaptative</label><button class="chip ${s.adaptiveRes ? 'on' : ''}" data-b="adaptiveRes">${s.adaptiveRes ? 'Oui (baisse si le jeu ralentit)' : 'Non'}</button></div>
      <div class="settings-row"><label>Musique (radio, bande originale)</label><input type="range" min="0" max="1" step="0.05" value="${s.musicVol}" data-r="musicVol"></div>
      <div class="settings-row"><label>Effets sonores</label><input type="range" min="0" max="1" step="0.05" value="${s.sfxVol}" data-r="sfxVol"></div>
      <div class="settings-row"><label>Sensibilité caméra</label><input type="range" min="0.3" max="2.5" step="0.1" value="${s.camSens}" data-r="camSens"></div>
      <div class="settings-row"><label>Vue caméra</label><div class="opt-row">${['proche', 'normale', 'large'].map((q) => `<button class="chip ${s.camView === q ? 'on' : ''}" data-cv="${q}">${{ proche: 'Proche (épaule)', normale: 'Normale', large: 'Large' }[q]}</button>`).join('')}</div></div>
      <div class="settings-row"><label>Secousses de caméra</label><button class="chip ${s.camShake ? 'on' : ''}" data-b="camShake">${s.camShake ? 'Oui' : 'Non'}</button></div>
      <div class="settings-row"><label>Commandes tactiles</label><div class="opt-row">${['auto', 'on', 'off'].map((q) => `<button class="chip ${s.touch === q ? 'on' : ''}" data-t="${q}">${{ auto: 'Auto', on: 'Toujours', off: 'Jamais' }[q]}</button>`).join('')}</div></div>
      <div class="settings-row"><label>Inverser l'axe vertical</label><button class="chip ${s.invertY ? 'on' : ''}" data-b="invertY">${s.invertY ? 'Oui' : 'Non'}</button></div>
      <div class="settings-row"><label>Afficher les FPS</label><button class="chip ${s.showFps ? 'on' : ''}" data-b="showFps">${s.showFps ? 'Oui' : 'Non'}</button></div>
      <div class="settings-row"><label>Bande originale du menu</label><button class="chip ${s.music ? 'on' : ''}" data-b="music">${s.music ? 'Activée' : 'Coupée'}</button></div>`;
    G.ui.modal('Paramètres', html, (body) => {
      body.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => { s.quality = b.dataset.q; G.game.applySettings(true); G.ui.rerender(() => this.settings()); }));
      body.querySelectorAll('[data-cv]').forEach((b) => b.addEventListener('click', () => { s.camView = b.dataset.cv; if (G.cam) G.cam.zoomMul = 1; G.game.applySettings(); G.ui.rerender(() => this.settings()); }));
      body.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => { s.touch = b.dataset.t; G.game.applySettings(); G.ui.rerender(() => this.settings()); }));
      body.querySelectorAll('[data-b]').forEach((b) => b.addEventListener('click', () => { s[b.dataset.b] = !s[b.dataset.b]; G.game.applySettings(); G.ui.rerender(() => this.settings()); }));
      body.querySelectorAll('[data-r]').forEach((r) => r.addEventListener('input', () => { s[r.dataset.r] = +r.value; G.game.applySettings(); }));
    });
  }
  controls() {
    G.ui.modal('Commandes', `
      <h4>Téléphone Android (tactile)</h4>
      <div class="list">
        <div class="item"><div class="grow"><b>Joystick (moitié gauche)</b><small>Pose le pouce n'importe où à gauche pour marcher. Pousse à fond pour courir. En moto : avant = accélérer, arrière = freiner.</small></div></div>
        <div class="item"><div class="grow"><b>Glisser à droite</b><small>Tourner la caméra autour de Closthène.</small></div></div>
        <div class="item"><div class="grow"><b>Pincer à deux doigts · double-tap · bouton VUE</b><small>Zoom · replacer la caméra derrière · changer de vue (proche, normale, large)</small></div></div>
        <div class="item"><div class="grow"><b>AGIR</b><small>Parler, manger, dormir, acheter, travailler (maintenir pour laver une voiture).</small></div></div>
        <div class="item"><div class="grow"><b>COURIR · SAUTER · MONTER/DESCENDRE</b><small>Courir (bascule), sauter, monter sur la moto ou en descendre.</small></div></div>
      </div>
      <h4>Clavier / souris</h4>
      <div class="list">
        <div class="item"><div class="grow"><b>ZQSD / WASD / flèches</b><small>Se déplacer · Maj : courir · Espace : sauter</small></div></div>
        <div class="item"><div class="grow"><b>E ou Entrée</b><small>Agir / parler · 1-4 : choix de dialogue</small></div></div>
        <div class="item"><div class="grow"><b>F</b><small>Monter / descendre de la moto · H : klaxon</small></div></div>
        <div class="item"><div class="grow"><b>R · N · + / −</b><small>Radio de la voiture (ou appli Musique à pied) · station suivante · volume</small></div></div>
        <div class="item"><div class="grow"><b>Souris (clic + glisser) · molette</b><small>Caméra · zoom</small></div></div>
        <div class="item"><div class="grow"><b>V · C · double-clic</b><small>Changer de vue · replacer la caméra derrière Closthène</small></div></div>
        <div class="item"><div class="grow"><b>P · M · I · Échap</b><small>Téléphone · Carte · Inventaire · Pause</small></div></div>
      </div>`);
  }
  loadDialog() {
    G.ui.modal('Charger une sauvegarde', `
      <p class="muted">Colle ton code de sauvegarde (commence par CL1-) ou choisis un fichier .json téléchargé depuis le jeu.</p>
      <textarea class="code" placeholder="CL1-…"></textarea>
      <div class="row-end"><label class="btn sm ghost">Fichier .json<input type="file" accept=".json,application/json" hidden></label><button class="btn sm primary" data-l="1">Charger</button></div>`, (body) => {
      const go = (st) => { if (!st) { G.ui.toast('Sauvegarde invalide.', 'bad'); return; } G.ui.closeModal(); G.game.load(st); };
      body.querySelector('[data-l]').addEventListener('click', () => go(fromCode(body.querySelector('textarea').value)));
      body.querySelector('input[type=file]').addEventListener('change', (e) => {
        const f = e.target.files[0]; if (!f) return; const rd = new FileReader();
        rd.onload = () => { let o = null; try { o = validate(JSON.parse(rd.result)); } catch (err) {} go(o); }; rd.readAsText(f);
      });
    });
  }
  pause() {
    if (G.mode !== 'play' && G.mode !== 'ui') return;
    G.phone.close(); G.map.close(); G.ui.closeModal();
    autosave('pause');
    G.ui.modal('Pause', `
      <div class="menu-buttons">
        <button class="btn primary" data-p="resume">Reprendre</button>
        <button class="btn" data-p="save">Sauvegarde (code / fichier)</button>
        <button class="btn" data-p="settings">Paramètres</button>
        <button class="btn" data-p="controls">Commandes</button>
        <button class="btn" data-p="stats">Statistiques</button>
        <button class="btn ghost" data-p="menu">Menu principal</button>
        <button class="btn ghost" data-p="quit">Sauvegarder et quitter</button>
      </div>`, (body) => body.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => {
      G.audio?.click(); const p = b.dataset.p;
      if (p === 'resume') G.ui.closeModal();
      if (p === 'save') { G.ui.closeModal(); G.phone.open('save'); }
      if (p === 'settings') this.settings();
      if (p === 'controls') this.controls();
      if (p === 'stats') G.ui.openStats();
      if (p === 'menu') { G.ui.closeModal(); this.showMenu(); }
      if (p === 'quit') { autosave('quitter'); G.ui.closeModal(); this.showMenu(); G.platform?.quit(); }
    })));
    G.paused = true; G.ui.onModalClose = () => { G.paused = false; };
  }
}
