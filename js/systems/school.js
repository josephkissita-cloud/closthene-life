// École : GEG Mfilou (Terminale). Emploi du temps, cours avec exercices (QCM), notes sur 20,
// devoir surveillé du vendredi, auditeur libre si non inscrit.
import { G, clamp, pick, fmtTime, DAYS } from '../core/G.js';
import { autosave } from '../core/state.js';

const SLOTS = [[7, 9], [9, 11], [11, 12.5]];
export const TIMETABLE = [
  ['Mathématiques', 'Français', 'Histoire-Géographie'],
  ['Philosophie', 'Physique-Chimie', 'Anglais'],
  ['Mathématiques', 'SVT', 'Français'],
  ['Philosophie', 'Mathématiques', 'Histoire-Géographie'],
  ['Physique-Chimie', 'Anglais', 'Devoir surveillé'],
];
const LESSON = {
  'Mathématiques': 'Aujourd\'hui : dérivées, équations et pourcentages. Prenez vos cahiers.',
  'Français': 'Aujourd\'hui : figures de style et grands auteurs, d\'Europe et du Congo.',
  'Histoire-Géographie': 'Aujourd\'hui : la République du Congo, son histoire et sa géographie.',
  'Philosophie': 'Aujourd\'hui : les grands philosophes et la question « Qui suis-je ? ».',
  'Physique-Chimie': 'Aujourd\'hui : unités, vitesse et changements d\'état.',
  'SVT': 'Aujourd\'hui : le corps humain, la photosynthèse et le paludisme.',
  'Anglais': 'Today: everyday English and irregular verbs.',
};
// questions factuelles : [question, bonne réponse, mauvaise, mauvaise]
const Q = {
  'Mathématiques': [['Quelle est la dérivée de x² ?', '2x', 'x', 'x³/3'], ['Solution de 2x + 6 = 0 ?', 'x = −3', 'x = 3', 'x = 6'], ['Combien fait √144 ?', '12', '14', '72'], ['Aire d\'un disque de rayon r ?', 'πr²', '2πr', 'πr'], ['Combien vaut ln(1) ?', '0', '1', 'e'], ['15 % de 2 000 FCFA ?', '300 FCFA', '150 FCFA', '1 500 FCFA'], ['Somme des angles d\'un triangle ?', '180°', '360°', '90°']],
  'Français': [['Qui a écrit « Les Misérables » ?', 'Victor Hugo', 'Molière', 'Émile Zola'], ['« Cette obscure clarté » est…', 'un oxymore', 'une comparaison', 'une litote'], ['Sony Labou Tansi est un écrivain…', 'congolais', 'sénégalais', 'camerounais'], ['Passé simple de « venir » (il) ?', 'il vint', 'il venait', 'il est venu'], ['Une comparaison utilise…', 'un outil comme « comme »', 'une répétition', 'une question']],
  'Histoire-Géographie': [['Capitale de la République du Congo ?', 'Brazzaville', 'Pointe-Noire', 'Dolisie'], ['Fleuve entre Brazzaville et Kinshasa ?', 'Le fleuve Congo', 'Le Niger', 'L\'Oubangui'], ['Date de l\'indépendance du Congo ?', '15 août 1960', '1er janvier 1960', '30 juin 1960'], ['Monnaie utilisée au Congo ?', 'Le franc CFA', 'Le dollar', 'Le naira'], ['Deuxième ville du pays ?', 'Pointe-Noire', 'Ouesso', 'Impfondo'], ['Brazzaville doit son nom à…', 'Pierre Savorgnan de Brazza', 'Charles de Gaulle', 'Henry Morton Stanley']],
  'Philosophie': [['« Je pense, donc je suis » est de…', 'Descartes', 'Platon', 'Kant'], ['« Connais-toi toi-même » est associé à…', 'Socrate', 'Sartre', 'Rousseau'], ['L\'allégorie de la caverne est de…', 'Platon', 'Aristote', 'Nietzsche']],
  'Physique-Chimie': [['Unité de la force ?', 'Le newton (N)', 'Le joule (J)', 'Le watt (W)'], ['Formule de la vitesse moyenne ?', 'v = d / t', 'v = d × t', 'v = t / d'], ['L\'eau bout à pression normale à…', '100 °C', '50 °C', '0 °C'], ['Unité de la tension électrique ?', 'Le volt (V)', 'L\'ampère (A)', 'L\'ohm (Ω)']],
  'SVT': [['Quel organe pompe le sang ?', 'Le cœur', 'Le foie', 'Les poumons'], ['La photosynthèse libère…', 'du dioxygène', 'du dioxyde de carbone', 'de l\'azote'], ['Le paludisme est transmis par…', 'le moustique anophèle', 'la mouche', 'l\'eau du robinet'], ['L\'ADN porte…', 'l\'information génétique', 'l\'oxygène du sang', 'les vitamines']],
  'Anglais': [['Past tense of « go » ?', 'went', 'goed', 'gone'], ['« Good morning » veut dire…', 'Bonjour (le matin)', 'Bonne nuit', 'Au revoir'], ['« I am a student » =', 'Je suis élève / étudiant', 'J\'ai un étudiant', 'Je suis professeur'], ['Plural of « child » ?', 'children', 'childs', 'childes']],
};

export class School {
  constructor() { G.school = this; }
  get S() { const s = G.state; s.school ??= {}; const S = s.school; S.notes ??= {}; S.done ??= {}; S.absences ??= 0; return S; }
  weekday() { return (G.state.day - 1) % 7; }
  slotNow() {
    const h = G.state.time % 24, wd = this.weekday();
    if (wd > 4 || h < 6.5 || h >= 12.5) return null;
    let i = SLOTS.findIndex(([a, b]) => h >= a && h < b); if (i < 0) i = 0;
    return { i, subject: TIMETABLE[wd][i], from: SLOTS[i][0], to: SLOTS[i][1] };
  }
  average() { const all = Object.values(this.S.notes).flat(); return all.length ? all.reduce((a, b) => a + b, 0) / all.length : null; }
  attend() {
    const s = G.state, sl = this.slotNow(), S = this.S, P = G.player, seat = G.world.spots.classroom;
    if (!sl) { G.ui.toast('Pas de cours maintenant. Cours du lundi au vendredi, 7h – 12h30 (emploi du temps dans le téléphone › École).', 'bad'); return; }
    const key = s.day + ':' + sl.i;
    if (S.done[key]) { G.ui.toast(`Tu as déjà suivi le cours de ${sl.subject}. Le prochain commence à ${fmtTime(sl.to)}.`, ''); return; }
    const teacher = G.npcs.byId.itoua;
    P.sitAt(seat.x, seat.z, Math.PI, 9999, { lock: true });
    const enrolled = !!s.flags.enrolled;
    const ds = sl.subject === 'Devoir surveillé';
    const subj = ds ? null : sl.subject;
    const pool = ds ? Object.entries(Q).flatMap(([k, arr]) => arr.map((q) => [k, q])) : Q[subj].map((q) => [subj, q]);
    const qs = pool.sort(() => Math.random() - 0.5).slice(0, ds ? 5 : 3);
    if (teacher && !teacher.hidden) G.ui.bubble(teacher, ds ? 'Rangez vos cahiers. Devoir surveillé !' : LESSON[subj], 5);
    let i = 0, good = 0;
    const late = (s.time % 24) - sl.from > 0.5;
    const render = (body) => {
      if (i >= qs.length) return finish();
      const [k, q] = qs[i]; const opts = [q[1], q[2], q[3]].sort(() => Math.random() - 0.5);
      body.innerHTML = `<p class="muted small">${ds ? 'Devoir surveillé' : sl.subject} · Mme Itoua · question ${i + 1}/${qs.length}${ds ? ' · ' + k : ''}</p>
        ${i === 0 && !ds ? `<p>${LESSON[subj]}</p>` : ''}<p><b>${q[0]}</b></p><div class="list">${opts.map((o, j) => `<button class="btn" data-o="${j}">${o}</button>`).join('')}</div>`;
      body.querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
        const ok = opts[+b.dataset.o] === q[1]; if (ok) good++;
        G.audio?.[ok ? 'pickup' : 'bad']();
        b.classList.add(ok ? 'primary' : 'ghost');
        if (!ok) G.ui.toast('Mauvaise réponse. La bonne : ' + q[1], 'bad');
        i++; setTimeout(() => render(body), ok ? 250 : 700);
      }));
    };
    const finish = () => {
      S.done[key] = true;
      const note = Math.round((good / qs.length) * 20 * 2) / 2 - (late ? 1 : 0);
      const label = ds ? 'Devoir surveillé' : subj;
      let msg;
      if (enrolled) { (S.notes[label] ??= []).push(clamp(note, 0, 20)); msg = `${label} : ${clamp(note, 0, 20)}/20${late ? ' (retard −1)' : ''}.`; }
      else msg = `${label} : ${good}/${qs.length} bonnes réponses. Tu es auditeur libre : pas de note tant que tu n'es pas inscrit (5 000 FCFA, M. Nkounkou).`;
      s.stats.education = Math.min(100, s.stats.education + (enrolled ? 2 + good : 2));
      G.ui.closeModal();
      G.ui.fade(() => {
        const h = s.time % 24; if (h < sl.to) { G.life.advanceTime(sl.to - h); G.life.applyHours(sl.to - h, { faim: 0.8 }); }
        P.seat = null; s.needs.energie = Math.max(0, s.needs.energie - 6);
        G.ui.toast(msg + ` Éducation +${enrolled ? 2 + good : 2}.`, 'good');
        for (const id of ['emmanuel', 'mk', 'ave']) if (G.social?.once('classe' + id)) G.social.addRel(id, 1);
        G.missions.event('class'); autosave('cours');
      });
    };
    G.ui.modal(`GEG Mfilou — ${ds ? 'Devoir surveillé' : sl.subject} (${fmtTime(sl.from)} – ${fmtTime(sl.to)})`, '', render);
    G.ui.onModalClose = () => { if (!S.done[key]) { P.seat = null; G.ui.toast('Tu as quitté le cours avant la fin.', 'bad'); } };
  }
  html() {
    const S = this.S, s = G.state, avg = this.average(), wd = this.weekday();
    const rows = TIMETABLE.map((r, d) => `<tr class="${d === wd ? 'today' : ''}"><td>${DAYS[d].slice(0, 3)}</td>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('');
    const notes = Object.entries(S.notes).map(([k, a]) => `<div class="tx"><span>${k}</span><b>${a.slice(-4).join(' · ')} /20</b></div>`).join('');
    return `<p class="muted small">GEG Mfilou · Terminale · ${s.flags.enrolled ? 'Inscrit' : 'Non inscrit (auditeur libre)'} · Bus à 6h30 à l'arrêt de Massina.</p>
      <table class="tt"><tr><th></th><th>7h–9h</th><th>9h–11h</th><th>11h–12h30</th></tr>${rows}</table>
      <p class="muted small">Moyenne générale : <b>${avg === null ? '—' : avg.toFixed(1) + ' /20'}</b></p>${notes || '<p class="muted small">Aucune note pour le moment.</p>'}`;
  }
}
