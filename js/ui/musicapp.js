// Application Musique du téléphone : lecteur (pochette, artiste, titre, lecture/pause, suivant, volume,
// liste des morceaux), choix de la station, sortie audio (téléphone, voiture, TV, radio, enceintes),
// import de ses propres fichiers, et liens officiels vers les vrais artistes.
import { G } from '../core/G.js';
import { STATIONS, REAL_LINKS, coverFor } from '../systems/music.js';

const REAL_ARTISTS = ['Fally Ipupa', 'Koffi Olomidé', 'Ferre Gola', 'Dadju', 'Gims', 'Ninho', 'SDM', 'Himra', 'Burna Boy', 'Wizkid', 'Davido', 'Rema', 'Aya Nakamura', 'The Weeknd', 'Drake', 'Travis Scott'];
const mmss = (t) => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function renderMusic(phone, tab = phone.mtab || 'player') {
  phone.mtab = tab;
  const M = G.music, S = M.S, st = M.station(), tr = M.cur, on = S.on && tr;
  const tabs = [['player', 'Lecteur'], ['stations', 'Stations'], ['real', 'Vrais artistes'], ['mine', 'Ma musique']];
  let body = '';
  if (tab === 'player') {
    const list = M.list();
    body = `<div class="mp-now">
        <img class="mp-cover" alt="Pochette" src="${tr ? (tr.user ? coverFor({ ...tr, station: 'mine' }) : coverFor(tr)) : coverFor({ id: 'idle', station: S.station, title: st.name, artist: 'Touche lecture' })}">
        <div class="mp-meta"><small>${esc(st.name)} · ${esc(M.outName())}</small><b>${tr ? esc(tr.title) : 'Rien en lecture'}</b><span>${tr ? esc(tr.artist) : esc(st.tag)}</span>
          <em>${tr ? (tr.user ? 'Ton fichier personnel' : esc(tr.credit)) : ''}</em>
          <div class="mp-prog"><i data-prog style="width:0%"></i></div><small data-time>0:00 / 0:00</small></div></div>
      <div class="mp-ctl">
        <button class="btn sm ghost" data-m="prevst" aria-label="Station précédente">◀ St.</button>
        <button class="btn sm ghost" data-m="prev" aria-label="Morceau précédent">⏮</button>
        <button class="btn sm primary" data-m="toggle" aria-label="Lecture / pause">${on && !M.paused ? '❚❚ Pause' : '▶ Lecture'}</button>
        <button class="btn sm ghost" data-m="next" aria-label="Morceau suivant">⏭</button>
        <button class="btn sm ghost" data-m="nextst" aria-label="Station suivante">St. ▶</button>
      </div>
      <div class="mp-vol"><button class="btn sm ghost" data-m="mute">${S.mute ? 'Son coupé' : 'Muet'}</button><button class="btn sm ghost" data-m="vdown">−</button>
        <input type="range" min="0" max="100" value="${Math.round(S.vol * 100)}" data-vol aria-label="Volume"><button class="btn sm ghost" data-m="vup">+</button>
        ${on ? '<button class="btn sm ghost" data-m="stop">Arrêter</button>' : ''}</div>
      <p class="muted small">Écouter sur :</p>
      <div class="mp-chips">${M.outputs().map((o) => `<button class="chip ${S.out === o ? 'on' : ''}" data-out="${o}">${esc(M.outName(o))}</button>`).join('')}</div>
      <p class="muted small">Morceaux de ${esc(st.name)}</p>
      <div class="mp-list">${list.map((t, i) => `<button class="mp-row ${on && S.idx === i ? 'on' : ''}" data-tr="${i}"><span>${i + 1}</span><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></button>`).join('') || '<p class="muted small">Aucun morceau.</p>'}</div>`;
  } else if (tab === 'stations') {
    body = `<div class="mp-st">${STATIONS.map((s) => `<button class="mp-sta ${S.station === s.id && S.on ? 'on' : ''}" data-st="${s.id}" style="--a:${s.color[0]};--b:${s.color[1]}"><b>${esc(s.name)}</b><small>${esc(s.tag)}</small></button>`).join('')}</div>
      <p class="muted small">Toutes les stations jouent des créations musicales originales du jeu, générées en direct. Pour les vrais artistes, ouvre l'onglet « Vrais artistes » (plateformes officielles) ou importe tes propres fichiers dans « Ma musique ».</p>`;
  } else if (tab === 'real') {
    body = `<p class="muted small">Le jeu n'a pas de licence pour diffuser ces chansons. Ces boutons ouvrent les pages officielles des artistes sur les services de streaming autorisés (un compte peut être demandé). La musique du jeu se met en pause.</p>
      <div class="mp-real">${REAL_ARTISTS.map((a) => `<div class="mp-art"><b>${esc(a)}</b><span>${REAL_LINKS(a).map(([n, u]) => `<a class="chip" href="${u}" target="_blank" rel="noopener" data-ext>${n}</a>`).join('')}</span></div>`).join('')}</div>`;
  } else {
    const L = M.userTracks;
    body = `<p class="muted small">Importe des fichiers audio que tu possèdes (MP3, M4A, OGG, WAV…). Ils restent sur ton téléphone (stockage du jeu) et sont jouables dans la station « Ma musique », dans la voiture, sur la TV et les enceintes. Astuce : nomme le fichier « Artiste - Titre.mp3 ».</p>
      <label class="btn sm primary mp-imp">Importer des fichiers<input type="file" accept="audio/*,.mp3,.m4a,.ogg,.wav,.aac,.flac,.opus" multiple data-imp hidden></label>
      <div class="mp-list">${L.map((t, i) => `<div class="mp-row ${S.station === 'mine' && S.idx === i && S.on ? 'on' : ''}"><span>${i + 1}</span><b>${esc(t.title)}</b><small>${esc(t.artist)}</small><button class="btn sm" data-mine="${i}">▶</button><button class="btn sm ghost" data-del="${t.fid}">Supprimer</button></div>`).join('') || '<p class="muted small">Aucun fichier importé pour l\'instant.</p>'}</div>`;
  }
  const b = phone.frame('Musique', `<div class="mp-tabs">${tabs.map(([k, n]) => `<button class="chip ${k === tab ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('')}</div>${body}`);
  const re = () => renderMusic(phone, phone.mtab);
  b.querySelectorAll('[data-tab]').forEach((x) => x.addEventListener('click', () => { G.audio?.click(); renderMusic(phone, x.dataset.tab); }));
  const act = { toggle: () => M.toggle(), next: () => M.next(1), prev: () => M.next(-1), nextst: () => M.nextStation(1), prevst: () => M.nextStation(-1), mute: () => M.mute(), vup: () => M.setVol(S.vol + 0.1), vdown: () => M.setVol(S.vol - 0.1), stop: () => M.stop() };
  b.querySelectorAll('[data-m]').forEach((x) => x.addEventListener('click', () => { act[x.dataset.m]?.(); re(); }));
  b.querySelector('[data-vol]')?.addEventListener('input', (e) => { S.vol = e.target.value / 100; S.mute = false; G.ui.updateCarRadio?.(); });
  b.querySelectorAll('[data-out]').forEach((x) => x.addEventListener('click', () => { M.setOut(x.dataset.out); if (x.dataset.out === 'car') S.carId = G.vehicles.driving?.id; re(); }));
  b.querySelectorAll('[data-tr]').forEach((x) => x.addEventListener('click', () => { M.play(S.station, +x.dataset.tr); re(); }));
  b.querySelectorAll('[data-st]').forEach((x) => x.addEventListener('click', () => { if (M.play(x.dataset.st, null)) renderMusic(phone, 'player'); }));
  b.querySelectorAll('[data-ext]').forEach((x) => x.addEventListener('click', () => { if (S.on && !M.paused) M.toggle(); }));
  b.querySelector('[data-imp]')?.addEventListener('change', async (e) => { await M.importFiles([...e.target.files]); re(); });
  b.querySelectorAll('[data-mine]').forEach((x) => x.addEventListener('click', () => { M.play('mine', +x.dataset.mine); re(); }));
  b.querySelectorAll('[data-del]').forEach((x) => x.addEventListener('click', async () => { await M.removeUser(x.dataset.del); re(); }));
  musicTick(phone);
}

export function musicTick(phone) {
  const M = G.music, p = phone.scr.querySelector('[data-prog]'), t = phone.scr.querySelector('[data-time]');
  if (!p || !t) return;
  const e = M.elapsed, d = M.duration;
  p.style.width = (d ? Math.min(100, (e / d) * 100) : 0) + '%';
  t.textContent = `${mmss(e)} / ${mmss(d)}`;
}
