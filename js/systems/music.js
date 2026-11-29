// =====================================================================
// MUSIQUE ET RADIO — CLOSTHENE LIFE
// - 11 stations de radio. Les morceaux joués dans le jeu sont des
//   compositions ORIGINALES générées en temps réel (Web Audio) : aucune
//   chanson d'artiste n'est copiée ni diffusée sans licence.
// - « Ma musique » : le joueur importe ses propres fichiers audio
//   (stockés sur son téléphone, IndexedDB) et les écoute partout dans le jeu.
// - Les vrais artistes sont accessibles par des liens officiels
//   (Spotify, YouTube Music, Deezer) qui ouvrent leurs services.
// - Sorties : téléphone (écouteurs), radio de voiture, télé, poste radio de
//   Maman, enceintes Bluetooth du salon. Son spatialisé par la distance.
// - Ambiance de ville : nganda, marché, fête du samedi, taxis, circulation,
//   conversations des habitants.
// =====================================================================
import { G } from '../core/G.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
const hash = (str) => { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

// ---------------------------------------------------------------------
// Styles musicaux (paramètres du générateur)
// ---------------------------------------------------------------------
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10];
export const STYLES = {
  rumba:    { bpm: [108, 120], scale: MAJ, prog: [[0, 3, 4, 3], [0, 4, 3, 4], [0, 5, 3, 4]], lead: 'guitar', drums: 'rumba', bass: 'walk', pad: false, swing: 0 },
  ndombolo: { bpm: [128, 138], scale: MAJ, prog: [[0, 4, 3, 4], [0, 3, 4, 4]], lead: 'guitarFast', drums: 'sebene', bass: 'pump', pad: false, swing: 0 },
  afrobeat: { bpm: [100, 110], scale: MIN, prog: [[0, 5, 3, 4], [0, 3, 5, 4], [0, 6, 5, 4]], lead: 'pluck', drums: 'afro', bass: 'syncop', pad: true, swing: 0.08 },
  amapiano: { bpm: [110, 115], scale: MIN, prog: [[0, 5, 2, 4], [0, 3, 6, 4]], lead: 'piano7', drums: 'piano', bass: 'log', pad: true, swing: 0.1 },
  rapfr:    { bpm: [138, 146], scale: MIN, prog: [[0, 5, 6, 4], [0, 0, 5, 6]], lead: 'darkPiano', drums: 'trap', bass: '808', pad: true, swing: 0 },
  rapus:    { bpm: [140, 150], scale: MIN, prog: [[0, 6, 5, 6], [0, 3, 5, 4]], lead: 'bell', drums: 'trap', bass: '808', pad: true, swing: 0 },
  hiphop:   { bpm: [86, 94], scale: MIN, prog: [[0, 3, 5, 4], [0, 6, 3, 4]], lead: 'rhodes', drums: 'boombap', bass: 'round', pad: false, swing: 0.16 },
  rnb:      { bpm: [66, 76], scale: MAJ, prog: [[0, 5, 1, 4], [3, 4, 2, 5]], lead: 'rhodes', drums: 'rnb', bass: 'round', pad: true, swing: 0.12 },
  gospel:   { bpm: [76, 86], scale: MAJ, prog: [[0, 3, 0, 4], [0, 5, 3, 4], [3, 0, 4, 0]], lead: 'organ', drums: 'gospel', bass: 'walk', pad: true, swing: 0.1 },
  pop:      { bpm: [118, 126], scale: MAJ, prog: [[0, 4, 5, 3], [5, 3, 0, 4]], lead: 'synth', drums: 'four', bass: 'octave', pad: true, swing: 0 },
};

// ---------------------------------------------------------------------
// Stations. Artistes et titres internes = créations originales du jeu.
// `real` = vrais artistes demandés, ouverts via les services officiels.
// ---------------------------------------------------------------------
const OWN = 'Création originale CLOSTHENE LIFE';
export const STATIONS = [
  { id: 'massinafm', name: 'Massina FM', tag: 'Radio congolaise (fictive) · animateur, infos du quartier', color: ['#d9622b', '#3a1408'], dj: true,
    mix: ['rumba', 'ndombolo', 'afrobeat', 'gospel'], real: ['Fally Ipupa', 'Koffi Olomidé', 'Ferre Gola'],
    tracks: [['Bonjour Massina', 'Les Étoiles de Massina', 'rumba'], ['Sebene ya Mfilou', 'Orchestre Poto-Poto Sound', 'ndombolo'], ['Matin de Brazza', 'Les Étoiles de Massina', 'rumba'], ['Mbote na bino', 'Kinzonzi Band', 'ndombolo']] },
  { id: 'congo', name: 'Congo Hits', tag: 'Musique congolaise · ndombolo, sebene', color: ['#1f9a4a', '#f2c14e'],
    real: ['Fally Ipupa', 'Ferre Gola', 'Koffi Olomidé'],
    tracks: [['Mfilou Ambiance', 'Groupe Likembe', 'ndombolo'], ['Atalaku ya Massina', 'Ya Ngudi & Kinzonzi Band', 'ndombolo'], ['Danse Kotazo', 'Orchestre Poto-Poto Sound', 'ndombolo'], ['Fleuve Congo', 'Groupe Likembe', 'ndombolo']] },
  { id: 'rumba', name: 'Rumba Éternelle', tag: 'Rumba congolaise · guitares et douceur', color: ['#7a2a4a', '#f4d4a0'],
    real: ['Koffi Olomidé', 'Fally Ipupa', 'Ferre Gola'],
    tracks: [['Mwasi ya motema', 'Les Étoiles de Massina', 'rumba'], ['Lettre à Hélène', 'Orchestre Mama Nsona', 'rumba'], ['Pluie sur Brazzaville', 'Les Étoiles de Massina', 'rumba'], ['Bolingo ya kala', 'Orchestre Mama Nsona', 'rumba']] },
  { id: 'afro', name: 'Afrobeat 242', tag: 'Afrobeat · afropop', color: ['#f2a03a', '#4a1a6a'],
    real: ['Burna Boy', 'Wizkid', 'Davido', 'Rema'],
    tracks: [['Lagos to Brazza', 'Kaz Atlantic', 'afrobeat'], ['Sunshine Kongo', 'Mira Ndoki', 'afrobeat'], ['No Wahala', 'Kaz Atlantic', 'afrobeat'], ['Corniche Vibes', 'Mira Ndoki', 'afrobeat']] },
  { id: 'piano', name: 'Amapiano Club', tag: 'Amapiano · log drum', color: ['#2a6ad0', '#0a0a2a'],
    real: [],
    tracks: [['Log Drum Massina', 'DJ Moukondo', 'amapiano'], ['Piano ya Poto', 'DJ Moukondo & Lisa K', 'amapiano'], ['Midnight Mfilou', 'Lisa K', 'amapiano'], ['Tsala Groove', 'DJ Moukondo', 'amapiano']] },
  { id: 'rapfr', name: 'Rap Français', tag: 'Rap FR · trap, drill', color: ['#222222', '#e5484d'],
    real: ['Gims', 'Ninho', 'SDM', 'Himra', 'Dadju', 'Aya Nakamura'],
    tracks: [['Quartier Nord', 'MC Sita', 'rapfr'], ['De Massina à Paris', 'K-Lok', 'rapfr'], ['Zéro FCFA', 'MC Sita', 'rapfr'], ['Bus de 6h30', 'K-Lok', 'rapfr']] },
  { id: 'rapus', name: 'US Rap', tag: 'Rap américain · trap', color: ['#3a3a5a', '#9a7af0'],
    real: ['Drake', 'Travis Scott'],
    tracks: [['Big City Dreams', 'Lil Brazz', 'rapus'], ['Night Drive', 'Young Mpila', 'rapus'], ['Rise Up', 'Lil Brazz', 'rapus'], ['Runway 05', 'Young Mpila', 'rapus']] },
  { id: 'hiphop', name: 'Hip-Hop Classique', tag: 'Hip-hop · boom bap', color: ['#a05a2a', '#1a1a1a'],
    real: ['Drake', 'Gims', 'Ninho'],
    tracks: [['Old School Brazza', 'DJ Bacongo', 'hiphop'], ['Cahier de rimes', 'Prof Ngoma', 'hiphop'], ['Golden Era', 'DJ Bacongo', 'hiphop'], ['La Rue Parle', 'Prof Ngoma', 'hiphop']] },
  { id: 'rnb', name: 'R&B Love', tag: 'R&B · soul', color: ['#c04a8a', '#2a0a2a'],
    real: ['The Weeknd', 'Dadju', 'Aya Nakamura'],
    tracks: [['Toi et moi', 'Nadia Mbemba', 'rnb'], ['Late Night Call', 'Sam Okiémi', 'rnb'], ['Douce Brazzaville', 'Nadia Mbemba', 'rnb'], ['Slow Motion', 'Sam Okiémi', 'rnb']] },
  { id: 'gospel', name: 'Gospel Louange', tag: 'Gospel · chorale et orgue', color: ['#f2e0a0', '#6a4a1a'],
    real: [],
    tracks: [['Merci Seigneur', 'Chorale Sainte-Anne de Massina', 'gospel'], ['Nzambe Malamu', 'Chorale Sainte-Anne de Massina', 'gospel'], ['Lumière du matin', 'Frère Pasteur & Chorale', 'gospel'], ['Alléluia Brazza', 'Chorale Sainte-Anne de Massina', 'gospel']] },
  { id: 'inter', name: 'International', tag: 'Pop internationale · hits du monde', color: ['#4ad0c0', '#1a3a6a'],
    real: ['The Weeknd', 'Aya Nakamura', 'Gims', 'Burna Boy'],
    tracks: [['Paris Lights', 'Nova Lane', 'pop'], ['Global Summer', 'The Satellites', 'pop'], ['Neon Avenue', 'Nova Lane', 'pop'], ['Worldwide', 'The Satellites', 'pop']] },
  { id: 'mine', name: 'Ma musique', tag: 'Tes propres fichiers audio importés depuis ton téléphone', color: ['#f2c14e', '#d9622b'], user: true, real: [], tracks: [] },
];
const SID = Object.fromEntries(STATIONS.map((s) => [s.id, s]));
export const REAL_LINKS = (artist) => [
  ['Spotify', 'https://open.spotify.com/search/' + encodeURIComponent(artist)],
  ['YouTube Music', 'https://music.youtube.com/search?q=' + encodeURIComponent(artist)],
  ['Deezer', 'https://www.deezer.com/search/' + encodeURIComponent(artist)],
];

// ---------------------------------------------------------------------
// Pochettes générées (canvas) — une par morceau
// ---------------------------------------------------------------------
const coverCache = new Map();
export function coverFor(track) {
  const key = track.id; if (coverCache.has(key)) return coverCache.get(key);
  const st = SID[track.station] || STATIONS[0], r = rng(hash(key));
  const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 160, 160); g.addColorStop(0, st.color[0]); g.addColorStop(1, st.color[1]);
  x.fillStyle = g; x.fillRect(0, 0, 160, 160);
  x.globalAlpha = 0.35;
  for (let i = 0; i < 6; i++) { x.fillStyle = r() > 0.5 ? '#ffffff' : '#000000'; x.beginPath(); x.arc(r() * 160, r() * 160, 10 + r() * 50, 0, Math.PI * 2); x.fill(); }
  x.globalAlpha = 0.9; x.strokeStyle = '#ffffff'; x.lineWidth = 2;
  for (let i = 0; i < 3; i++) { x.beginPath(); const y = 40 + r() * 80; x.moveTo(0, y); for (let k = 0; k <= 160; k += 10) x.lineTo(k, y + Math.sin(k * 0.05 + i) * (6 + r() * 10)); x.stroke(); }
  x.globalAlpha = 1; x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, 118, 160, 42);
  x.fillStyle = '#fff'; x.font = 'bold 15px sans-serif'; x.fillText(track.title.slice(0, 18), 8, 137);
  x.font = '11px sans-serif'; x.fillText(track.artist.slice(0, 24), 8, 153);
  const url = c.toDataURL('image/jpeg', 0.8); coverCache.set(key, url); return url;
}

// ---------------------------------------------------------------------
// Séquenceur : joue un morceau original à partir d'un style et d'une graine
// ---------------------------------------------------------------------
class Seq {
  constructor(ctx, dest, track, opt = {}) {
    this.ctx = ctx; this.track = track; this.style = STYLES[track.style] || STYLES.rumba;
    this.out = ctx.createGain(); this.out.gain.value = 1; this.out.connect(dest);
    const r = rng(hash(track.id)); this.r = r;
    const S = this.style;
    this.bpm = Math.round(S.bpm[0] + r() * (S.bpm[1] - S.bpm[0]));
    this.root = 48 + Math.floor(r() * 7) - 2;
    this.prog = S.prog[Math.floor(r() * S.prog.length)];
    this.prog2 = S.prog[Math.floor(r() * S.prog.length)];
    // structure : intro, couplet, refrain, couplet, refrain, pont (sebene / drop), refrain, outro
    this.sections = opt.short ? [['A', 8], ['B', 8]] : [['I', 4], ['A', 8], ['B', 8], ['A', 8], ['B', 8], ['X', 4], ['B', 8], ['O', 4]];
    this.totalBars = this.sections.reduce((a, s) => a + s[1], 0);
    this.loop = !!opt.loop;
    // motifs mélodiques (degrés de la gamme, -1 = silence)
    const mk = (n, dens) => Array.from({ length: n }, () => (r() < dens ? Math.floor(r() * 8) : -1));
    this.motifA = mk(16, 0.45); this.motifB = mk(16, 0.6); this.motifX = mk(16, 0.75);
    this.step = 0; this.next = 0; this.playing = false; this.duration = this.totalBars * 4 * 60 / this.bpm;
  }
  start(offset = 0) { this.playing = true; this.next = this.ctx.currentTime + 0.08; this.t0 = this.next - offset; this.step = Math.floor(offset / (60 / this.bpm / 4)); }
  stop(fade = 0.4) { this.playing = false; const t = this.ctx.currentTime; try { this.out.gain.setTargetAtTime(0, t, fade / 3); setTimeout(() => this.out.disconnect(), fade * 1000 + 200); } catch (e) {} }
  get elapsed() { return this.playing ? clamp(this.ctx.currentTime - this.t0, 0, this.duration) : 0; }
  get done() { return !this.loop && this.step >= this.totalBars * 16; }
  section(bar) { let b = bar % this.totalBars; for (const s of this.sections) { if (b < s[1]) return s[0]; b -= s[1]; } return 'O'; }
  deg(d, oct = 0) { const sc = this.style.scale; const o = Math.floor(d / 7); return this.root + sc[((d % 7) + 7) % 7] + 12 * (o + oct); }
  chord(bar, sec) { const p = sec === 'B' ? this.prog2 : this.prog; const d = p[bar % 4]; return [d, d + 2, d + 4, d + 6]; }

  // ---- instruments ----
  v(f, t, dur, o = {}) {
    const c = this.ctx, osc = c.createOscillator(), g = c.createGain(); let node = osc;
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f * o.slide), t + (o.slideT || dur));
    if (o.det) osc.detune.value = o.det;
    if (o.lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; fl.Q.value = o.q || 0.7; osc.connect(fl); node = fl; }
    const a = o.a || 0.006, vol = o.vol || 0.1, rel = o.rel || dur;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a);
    if (o.sus) { g.gain.setTargetAtTime(vol * o.sus, t + a, dur * 0.3); g.gain.setTargetAtTime(0.0001, t + dur, rel * 0.25); }
    else g.gain.exponentialRampToValueAtTime(0.0001, t + a + rel);
    node.connect(g).connect(this.out); osc.start(t); osc.stop(t + dur + rel + 0.05);
  }
  n(t, dur, freq, vol, type = 'bandpass', q = 1) {
    const c = this.ctx, A = G.audio; if (!A.noiseBuf) return;
    const s = c.createBufferSource(); s.buffer = A.noiseBuf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  kick(t, v = 0.5) { this.v(150, t, 0.18, { vol: v, slide: 0.3, slideT: 0.12, rel: 0.2 }); }
  snare(t, v = 0.18) { this.n(t, 0.14, 1900, v, 'bandpass', 0.8); this.v(190, t, 0.08, { vol: v * 0.6, type: 'triangle', rel: 0.08 }); }
  clap(t, v = 0.16) { for (let i = 0; i < 3; i++) this.n(t + i * 0.012, 0.09, 1500, v, 'bandpass', 1.5); }
  hat(t, v = 0.05, open = false) { this.n(t, open ? 0.18 : 0.035, 8000, v, 'highpass', 0.7); }
  shaker(t, v = 0.03) { this.n(t, 0.04, 6500, v, 'bandpass', 1.2); }
  conga(t, f = 260, v = 0.14) { this.v(f, t, 0.12, { vol: v, slide: 0.8, type: 'sine', rel: 0.12 }); }

  // ---- un pas de séquence (double-croche) ----
  play(step, t, sb) {
    const S = this.style, bar = Math.floor(step / 16), s = step % 16, sec = this.section(bar), ch = this.chord(bar, sec);
    const intro = sec === 'I' || sec === 'O', brk = sec === 'X', chorus = sec === 'B';
    const sw = s % 2 ? S.swing * sb : 0; t += sw;
    // ----- batterie -----
    if (!intro) {
      switch (S.drums) {
        case 'rumba': if (s % 2 === 0) this.shaker(t, s % 4 ? 0.025 : 0.04); if (s === 4 || s === 12) this.snare(t, 0.08); if (s === 0 || s === 10) this.conga(t, 220, 0.12); if (s === 6 || s === 14) this.conga(t, 300, 0.09); break;
        case 'sebene': this.hat(t, s % 2 ? 0.03 : 0.05); if (s % 4 === 0) this.kick(t, 0.38); if (s % 4 === 2) this.snare(t, 0.14); if (brk && s % 2) this.snare(t, 0.06); break;
        case 'afro': if (s === 0 || s === 7 || s === 10) this.kick(t, 0.42); if (s === 4 || s === 12) this.clap(t, 0.13); if (s % 2 === 0) this.shaker(t, 0.03); if (s === 3 || s === 11 || s === 14) this.conga(t, 280, 0.1); break;
        case 'piano': if (s % 2 === 0) this.shaker(t, 0.035); if (s === 4 || s === 12) this.clap(t, 0.08); if (s === 0 && !brk) this.kick(t, 0.3); if (s % 4 === 2) this.hat(t, 0.04, true); break;
        case 'trap': if (s === 0 || (s === 10 && this.r() > 0.3) || s === 11 && chorus) this.kick(t, 0.45); if (s === 8) this.clap(t, 0.16); { const roll = chorus && s >= 12 && bar % 2; this.hat(t, 0.04); if (roll) this.hat(t + 60 / this.bpm / 8, 0.03); } break;
        case 'boombap': if (s === 0 || s === 10 || (s === 7 && bar % 2)) this.kick(t, 0.5); if (s === 4 || s === 12) this.snare(t, 0.2); if (s % 2 === 0) this.hat(t, 0.035); break;
        case 'rnb': if (s === 0 || s === 9) this.kick(t, 0.38); if (s === 8) this.snare(t, 0.12); if (s % 4 === 0) this.hat(t, 0.025); if (s === 14) this.shaker(t, 0.03); break;
        case 'gospel': if (s === 4 || s === 12) this.clap(t, 0.15); if (s === 0 || s === 8) this.kick(t, 0.3); if (s % 2 === 0) this.shaker(t, 0.02); break;
        case 'four': if (s % 4 === 0) this.kick(t, 0.42); if (s === 4 || s === 12) this.clap(t, 0.12); if (s % 4 === 2) this.hat(t, 0.05, true); break;
      }
    } else if (s % 4 === 0) this.shaker(t, 0.02);
    // ----- basse -----
    const b0 = this.deg(ch[0], -1), stepT = 60 / this.bpm / 4;
    if (!(sec === 'I' && bar % 4 < 2)) switch (S.bass) {
      case 'walk': if (s === 0 || s === 6 || s === 10) this.v(midi(s === 6 ? b0 + 7 : b0), t, stepT * 2.5, { vol: 0.2, type: 'sine', rel: stepT * 2 }); break;
      case 'pump': if (s % 4 === 0 || s % 4 === 3) this.v(midi(s % 8 === 3 ? b0 + 12 : b0), t, stepT * 1.2, { vol: 0.18, type: 'triangle', lp: 600, rel: stepT }); break;
      case 'syncop': if (s === 0 || s === 3 || s === 8 || s === 11 || s === 14) this.v(midi(b0 + (s === 11 ? 7 : 0)), t, stepT * 1.5, { vol: 0.2, type: 'sawtooth', lp: 380, rel: stepT * 1.2 }); break;
      case 'log': if (s === 3 || s === 6 || s === 11 || (s === 14 && bar % 2)) this.v(midi(b0 + (s === 11 ? 5 : 0)), t, 0.32, { vol: 0.32, type: 'sine', slide: 0.55, slideT: 0.25, rel: 0.3 }); break;
      case '808': if (s === 0 || (s === 10 && chorus) || s === 7) this.v(midi(b0 - 12 + (s === 7 ? 3 : 0)), t, stepT * 5, { vol: 0.36, type: 'sine', slide: s === 7 ? 0.9 : 1, rel: stepT * 4 }); break;
      case 'round': if (s === 0 || s === 8 || s === 11) this.v(midi(b0), t, stepT * 3, { vol: 0.22, type: 'sine', rel: stepT * 3 }); break;
      case 'octave': if (s % 2 === 0) this.v(midi(s % 4 ? b0 + 12 : b0), t, stepT, { vol: 0.14, type: 'sawtooth', lp: 500, rel: stepT }); break;
    }
    // ----- accords / nappe -----
    if (S.pad && s === 0) for (const d of ch.slice(0, 3)) this.v(midi(this.deg(d, 1)), t, stepT * 15, { vol: 0.022, type: 'sawtooth', lp: chorus ? 1500 : 900, a: 0.25, sus: 0.8, rel: 0.4, det: (this.r() - 0.5) * 14 });
    // ----- instrument principal -----
    const motif = brk ? this.motifX : chorus ? this.motifB : this.motifA, m = motif[s];
    const L = S.lead;
    if (L === 'guitar' || L === 'guitarFast') {
      // arpège de guitare (rumba / sebene)
      const pat = L === 'guitarFast' ? [0, 2, 1, 3, 2, 1, 0, 2] : [0, 2, 1, 2, 0, 1, 2, 1];
      const every = L === 'guitarFast' ? 1 : 2;
      if (s % every === 0 && !(sec === 'I' && s % 4)) this.v(midi(this.deg(ch[pat[s % 8] % 3], 2) + (brk && s % 8 === 7 ? 2 : 0)), t, stepT * 1.5, { vol: brk ? 0.075 : 0.06, type: 'triangle', rel: stepT * 1.4 });
      if (s % 4 === 2 && L === 'guitar') for (const d of ch.slice(0, 3)) this.v(midi(this.deg(d, 1)), t, stepT, { vol: 0.012, type: 'sawtooth', lp: 1800, rel: stepT });
      if (chorus && m >= 0) this.v(midi(this.deg(ch[0] + m, 2)), t, stepT * 2, { vol: 0.05, type: 'sine', rel: stepT * 2 }); // « chant » doux
    } else if (L === 'piano7') {
      if (s === 0 || s === 6 || s === 10 || (chorus && s === 13)) for (const d of ch) this.v(midi(this.deg(d, 1)), t, stepT * 2, { vol: 0.035, type: 'triangle', rel: stepT * 2.5 });
      if (m >= 0 && !intro) this.v(midi(this.deg(m, 2)), t, stepT, { vol: 0.03, type: 'sine', rel: stepT * 2 });
    } else if (L === 'rhodes') {
      if (s === 0 || s === 7 || s === 10) for (const d of ch) this.v(midi(this.deg(d, 1)), t, stepT * 3, { vol: 0.03, type: 'sine', rel: stepT * 4 });
      if (m >= 0 && !intro && s % 2 === 0) this.v(midi(this.deg(m, 2)), t, stepT * 2, { vol: 0.04, type: 'triangle', rel: stepT * 3 });
    } else if (L === 'organ') {
      if (s === 0 || s === 8) for (const d of ch.slice(0, 3)) for (const h of [1, 2, 3]) this.v(midi(this.deg(d, 1)) * h, t, stepT * 7, { vol: 0.016 / h, type: 'sine', a: 0.05, sus: 0.9, rel: 0.2 });
      if (m >= 0 && s % 2 === 0 && !intro) this.v(midi(this.deg(m, 2)), t, stepT * 3, { vol: 0.045, type: 'sine', a: 0.04, sus: 0.7, rel: stepT * 2 }); // chorale
    } else if (L === 'darkPiano' || L === 'bell') {
      if (m >= 0 && s % 2 === 0) this.v(midi(this.deg(m, L === 'bell' ? 3 : 2)), t, stepT * 3, { vol: L === 'bell' ? 0.03 : 0.045, type: L === 'bell' ? 'sine' : 'triangle', rel: stepT * 4 });
    } else if (L === 'pluck' || L === 'synth') {
      if (m >= 0 && !intro) this.v(midi(this.deg(m, 2)), t, stepT, { vol: 0.04, type: L === 'synth' ? 'square' : 'triangle', lp: 2400, rel: stepT * 1.5 });
      if (L === 'synth' && s % 4 === 2) for (const d of ch.slice(0, 3)) this.v(midi(this.deg(d, 1)), t, stepT, { vol: 0.015, type: 'sawtooth', lp: 1600, rel: stepT });
    }
  }
  tick() {
    if (!this.playing) return;
    const stepT = 60 / this.bpm / 4, c = this.ctx;
    if (this.next < c.currentTime - 0.5) this.next = c.currentTime + 0.05; // rattrapage (onglet en arrière-plan)
    while (this.next < c.currentTime + 0.2) {
      if (this.done) { this.playing = false; return; }
      this.play(this.loop ? this.step % (this.totalBars * 16) : this.step, this.next, stepT);
      this.step++; this.next += stepT;
    }
  }
}

// ---------------------------------------------------------------------
// Stockage des fichiers importés (IndexedDB)
// ---------------------------------------------------------------------
const DB = 'closthene-music';
function idb() { return new Promise((res, rej) => { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore('tracks', { keyPath: 'id' }); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
async function idbAll() { try { const d = await idb(); return await new Promise((res) => { const r = d.transaction('tracks').objectStore('tracks').getAll(); r.onsuccess = () => res(r.result || []); r.onerror = () => res([]); }); } catch (e) { return []; } }
async function idbPut(o) { const d = await idb(); return new Promise((res, rej) => { const tx = d.transaction('tracks', 'readwrite'); tx.objectStore('tracks').put(o); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); }
async function idbDel(id) { const d = await idb(); return new Promise((res) => { const tx = d.transaction('tracks', 'readwrite'); tx.objectStore('tracks').delete(id); tx.oncomplete = res; }); }

// ---------------------------------------------------------------------
// Système principal
// ---------------------------------------------------------------------
const OUT_NAMES = { phone: 'Téléphone (écouteurs)', car: 'Radio de la voiture', tv: 'Télévision du salon', radio: 'Poste radio de Maman', speaker: 'Enceintes Bluetooth du salon' };
export const DEVICES = { tv: { x: 18.9, z: 25.3, range: 24 }, radio: { x: 15.3, z: 39.4, range: 22 }, speaker: { x: 18.9, z: 25.6, range: 32 } };

export class Music {
  constructor() {
    G.music = this;
    this.seq = null; this.el = null; this.cur = null; this.paused = false; this.timer = null;
    this.amb = null; this.ambKey = null; this.score = null; this.userTracks = [];
    this.babbleT = 0; this.vendorT = 20; this.hornT = 8; this.djBusy = false;
    this.tracks = {};
    for (const st of STATIONS) this.tracks[st.id] = st.tracks.map(([title, artist, style], i) => ({ id: st.id + ':' + i, station: st.id, title, artist, style, credit: OWN }));
    // Massina FM : programmation mélangée de toutes les stations congolaises
    this.tracks.massinafm = [...this.tracks.massinafm, ...this.tracks.congo.slice(0, 2), ...this.tracks.rumba.slice(0, 2), ...this.tracks.gospel.slice(0, 1)];
    idbAll().then((list) => { this.userTracks = list.map((o) => ({ id: 'mine:' + o.id, fid: o.id, station: 'mine', title: o.title, artist: o.artist, user: true, blob: o.blob })); this.tracks.mine = this.userTracks; });
  }
  get S() { const s = G.state; if (!s.music) s.music = {}; const m = s.music; m.vol ??= 0.8; m.station ??= 'massinafm'; m.idx ??= 0; m.out ??= 'phone'; m.on ??= false; m.car ??= {}; return m; }
  station(id = this.S.station) { return SID[id] || STATIONS[0]; }
  list(id = this.S.station) { return this.tracks[id] || []; }
  ctx() { G.audio.init(); return G.audio.ctx; }

  // ---------- bus audio ----------
  _bus() {
    const c = this.ctx(); if (!c) return null;
    if (!this.bus) {
      this.bus = c.createGain(); this.bus.gain.value = 0;
      this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 20000;
      this.bus.connect(this.lp).connect(G.audio.music);
      this.ambBus = c.createGain(); this.ambBus.gain.value = 0;
      this.ambLp = c.createBiquadFilter(); this.ambLp.type = 'lowpass'; this.ambLp.frequency.value = 1400;
      this.ambBus.connect(this.ambLp).connect(G.audio.amb);
      // circulation : grondement filtré
      this.traffic = G.audio._loopNoise(160, 0.5); this.traffic.g.gain.value = 0;
      this.crowd = G.audio._loopNoise(900, 0.8); this.crowd.g.gain.value = 0;
      this.timer = setInterval(() => { this.seq?.tick(); this.amb?.tick(); this.score?.tick(); }, 50);
    }
    return this.bus;
  }

  // ---------- lecture ----------
  play(stationId = this.S.station, idx = null, out = null) {
    const S = this.S, list = this.list(stationId);
    if (!list.length) { G.ui.toast(stationId === 'mine' ? 'Aucun morceau importé. Ouvre Téléphone > Musique > Ma musique pour importer tes fichiers.' : 'Station vide.', 'bad'); return false; }
    if (!this._bus()) return false;
    if (out) S.out = out;
    const same = stationId === S.station && this.cur;
    S.station = stationId; S.idx = (idx == null ? (same ? S.idx : Math.floor(Math.random() * list.length)) : idx) % list.length;
    S.on = true; this.paused = false; this._stopSource();
    const tr = list[S.idx]; this.cur = tr;
    if (tr.user) {
      const el = new Audio(); el.src = URL.createObjectURL(tr.blob); el.crossOrigin = 'anonymous';
      this.elSrc = this.ctx().createMediaElementSource(el); this.elSrc.connect(this.bus); this.el = el;
      el.onended = () => this.next(); el.play().catch(() => G.ui.toast('Lecture bloquée par le navigateur : touche Lecture.', 'bad'));
    } else {
      this.seq = new Seq(this.ctx(), this.bus, tr); this.seq.start();
    }
    if (this.station(stationId).dj && this._audible() > 0.25) this._dj(tr);
    G.ui.nowPlaying?.(tr, this.station(stationId));
    this.refreshUI();
    return true;
  }
  _stopSource() { if (this.seq) { this.seq.stop(0.25); this.seq = null; } if (this.el) { this.el.pause(); URL.revokeObjectURL(this.el.src); this.elSrc?.disconnect(); this.el = null; this.elSrc = null; } }
  toggle() {
    const S = this.S;
    if (!S.on || !this.cur) return this.play();
    if (this.el) { if (this.el.paused) { this.el.play(); this.paused = false; } else { this.el.pause(); this.paused = true; } }
    else if (this.seq) { if (this.paused) { const off = this.pauseAt || 0; this.seq = new Seq(this.ctx(), this.bus, this.cur); this.seq.start(off); this.paused = false; } else { this.pauseAt = this.seq.elapsed; this.seq.stop(0.1); this.seq = null; this.paused = true; } }
    this.refreshUI();
  }
  next(d = 1) { const S = this.S, n = this.list().length; if (!n) return; this.play(S.station, (S.idx + d + n) % n); }
  nextStation(d = 1) { const ids = STATIONS.filter((s) => !s.user || this.userTracks.length).map((s) => s.id); const i = ids.indexOf(this.S.station); this.play(ids[(i + d + ids.length) % ids.length], null); }
  stop() { this.S.on = false; this.paused = false; this._stopSource(); this.cur = null; if (window.speechSynthesis) speechSynthesis.cancel(); this.refreshUI(); }
  setVol(v) { this.S.vol = clamp(v, 0, 1); this.S.mute = false; this.refreshUI(); }
  mute(on = null) { this.S.mute = on == null ? !this.S.mute : on; G.ui.toast(this.S.mute ? 'Son coupé' : 'Son rétabli', ''); this.refreshUI(); }
  setOut(o) { this.S.out = o; if (!this.S.on) this.play(); this.refreshUI(); }
  get elapsed() { return this.el ? this.el.currentTime : this.seq ? this.seq.elapsed : this.pauseAt || 0; }
  get duration() { return this.el ? (this.el.duration || 0) : this.seq ? this.seq.duration : 0; }

  // ---------- sorties disponibles ----------
  outputs() {
    const P = G.player.pos, V = G.vehicles, o = ['phone'];
    if (V.driving && V.driving.kind === 'car') o.push('car');
    for (const k of ['tv', 'radio', 'speaker']) { const d = DEVICES[k]; if (Math.hypot(P.x - d.x, P.z - d.z) < 14) o.push(k); }
    return o;
  }
  outName(o = this.S.out) { return OUT_NAMES[o] || o; }
  _audible() {
    const S = this.S; if (!S.on) return 0;
    const P = G.player.pos, V = G.vehicles;
    if (S.out === 'phone') return 1;
    if (S.out === 'car') return V.driving && V.driving.kind === 'car' && V.driving.id === S.carId ? 1 : 0;
    const d = DEVICES[S.out]; if (!d) return 0;
    const dist = Math.hypot(P.x - d.x, P.z - d.z);
    return clamp(1 - (dist - 3) / d.range, 0, 1);
  }

  // ---------- voiture ----------
  carRadio(on = null) {
    const V = G.vehicles, m = V.driving; if (!m || m.kind !== 'car') return;
    const S = this.S, want = on == null ? !(S.on && S.out === 'car') : on;
    if (want) { S.carId = m.id; const st = S.car[m.id] || S.station; this.play(st, null, 'car'); G.ui.toast(`Radio allumée : ${this.station().name}`, ''); }
    else { this.stop(); G.ui.toast('Radio éteinte', ''); }
  }
  onEnterCar(m) { const S = this.S; if (S.car[m.id + '_on'] && m.kind === 'car') { S.carId = m.id; this.play(S.car[m.id] || S.station, null, 'car'); } this.refreshUI(); }
  onExitCar(m) { const S = this.S; if (S.out === 'car') { S.car[m.id] = S.station; S.car[m.id + '_on'] = S.on; if (S.on) this.stop(); } this.refreshUI(); }

  // ---------- appareils de la maison ----------
  device(k) {
    const S = this.S, playing = S.on && S.out === k;
    const st = this.station(), names = { tv: 'Télévision', radio: 'Poste radio', speaker: 'Enceintes Bluetooth' };
    const stations = STATIONS.filter((s) => !s.user || k === 'speaker');
    G.ui.modal(names[k] + (playing ? ' — allumée' : ''), `
      <p class="muted">${k === 'speaker' ? 'Ton téléphone se connecte en Bluetooth aux enceintes du salon. Le son porte jusque dans la cour.' : k === 'tv' ? 'Chaîne musicale : clips de la station choisie. L\'écran s\'anime au rythme.' : 'Le vieux poste de Maman, posé dans la cuisine de la cour.'}</p>
      ${playing ? `<p><b>${this.cur?.title || ''}</b> · ${this.cur?.artist || ''} <span class="muted">(${st.name})</span></p>` : ''}
      <div class="st-grid">${stations.map((s) => `<button class="btn sm ${playing && s.id === S.station ? '' : 'ghost'}" data-st="${s.id}">${s.name}</button>`).join('')}</div>
      <p style="margin-top:10px">${playing ? `<button class="btn sm" data-dv="next">Morceau suivant</button> <button class="btn sm ghost" data-dv="off">Éteindre</button>` : ''}
      ${k === 'tv' ? ' <button class="btn sm ghost" data-dv="watch">Regarder une émission (1 h)</button>' : ''}</p>`, (b) => {
      b.querySelectorAll('[data-st]').forEach((x) => x.addEventListener('click', () => { this.play(x.dataset.st, null, k); G.ui.closeModal(); G.ui.toast(`${names[k]} : ${this.station().name}`, ''); }));
      b.querySelector('[data-dv=next]')?.addEventListener('click', () => { this.next(); G.ui.closeModal(); });
      b.querySelector('[data-dv=off]')?.addEventListener('click', () => { this.stop(); G.ui.closeModal(); });
      b.querySelector('[data-dv=watch]')?.addEventListener('click', () => { G.ui.closeModal(); G.life.watchTV(); });
    });
  }

  // ---------- Massina FM : l'animateur parle (synthèse vocale du navigateur) ----------
  _dj(tr) {
    const syn = window.speechSynthesis; if (!syn || this.djBusy) return;
    const s = G.state, h = Math.floor(s.time % 24), mn = Math.floor((s.time % 1) * 60);
    const meteo = { clair: 'le ciel est dégagé', nuageux: 'quelques nuages', pluie: 'attention, il pleut sur Brazzaville', orage: 'orage sur la ville, restez prudents' }[s.weather] || 'beau temps';
    const lines = [
      `Vous écoutez Massina FM, la radio du quartier. Il est ${h} heures ${mn ? mn : ''}. ${meteo}. Tout de suite, ${tr.title}, par ${tr.artist}.`,
      `Massina FM ! Bonjour à Mfilou, à Massina et à tout Brazzaville. On continue avec ${tr.artist} : ${tr.title}.`,
      `Petite info du quartier : le bus du GEG passe à six heures trente à l'arrêt de Massina. Allez, musique ! ${tr.title}.`,
      `Massina FM, la musique qui fait bouger le quartier. Voici ${tr.title}.`,
    ];
    const u = new SpeechSynthesisUtterance(lines[Math.floor(Math.random() * lines.length)]);
    u.lang = 'fr-FR'; u.rate = 1.06; u.pitch = 0.9;
    u.volume = clamp(this.S.vol * (G.settings.musicVol ?? 0.5) * 1.6 * this._audible(), 0, 1);
    const v = syn.getVoices().find((x) => x.lang?.startsWith('fr')); if (v) u.voice = v;
    this.djBusy = true; this.duck = 0.25; u.onend = u.onerror = () => { this.djBusy = false; this.duck = 1; };
    setTimeout(() => { this.djBusy = false; this.duck = 1; }, 12000);
    try { syn.cancel(); syn.speak(u); } catch (e) { this.djBusy = false; }
  }

  // ---------- musique du menu (bande originale) ----------
  setScore(on) {
    if (!this._bus()) return;
    if (on && !this.score) { const c = this.ctx(); this.scoreG = c.createGain(); this.scoreG.gain.value = 0.7; this.scoreG.connect(G.audio.music); this.score = new Seq(c, this.scoreG, { id: 'theme:closthene', station: 'rumba', title: 'Thème de Closthène', artist: 'CLOSTHENE LIFE', style: 'rumba' }, { loop: true }); this.score.start(); }
    if (!on && this.score) { this.score.stop(1); this.score = null; }
  }

  // ---------- ambiance de la ville ----------
  _emitters() {
    const s = G.state, h = s.time % 24, wd = (s.day - 1) % 7, out = [];
    if (h > 10 && h < 23.5) out.push({ key: 'nganda', x: 47.2, z: 9.2, style: 'ndombolo', range: 38, vol: 0.55 });
    if (h > 6.5 && h < 19) out.push({ key: 'marche', x: -12.5, z: -14.6, style: 'rumba', range: 34, vol: 0.4 });
    if (h > 7 && h < 21) out.push({ key: 'boutique', x: 30, z: -12, style: 'afrobeat', range: 22, vol: 0.35 });
    if (h > 7 && h < 21) out.push({ key: 'ville', x: 232, z: 14, style: 'pop', range: 30, vol: 0.35 });
    const f = G.world.spots.fete; if (f && G.social?.partyOn?.()) out.push({ key: 'fete', x: f.x, z: f.z, style: 'ndombolo', range: 70, vol: 0.9 });
    if (wd === 6 && h > 8 && h < 12) { const e = G.world.spots.eglise; if (e) out.push({ key: 'eglise', x: e.x, z: e.z, style: 'gospel', range: 40, vol: 0.5 }); }
    (G.vehicles?.list || []).forEach((v, i) => { if (v.type === 'taxi' && v.mesh.visible) out.push({ key: 'taxi' + i, x: v.x, z: v.z, style: i % 3 ? 'ndombolo' : 'afrobeat', range: 16, vol: 0.4, moving: true }); });
    return out;
  }
  _ambience(dt, P) {
    const A = G.audio, c = A.ctx, t = c.currentTime;
    // émetteur le plus proche
    let best = null, bg = 0;
    for (const e of this._emitters()) { const d = Math.hypot(P.x - e.x, P.z - e.z); const g = clamp(1 - d / e.range, 0, 1) * e.vol; if (g > bg) { bg = g; best = e; } }
    if (G.player.inside) bg *= 0.4;
    if (this._audible() > 0.3) bg *= 0.35;
    if (G.vehicles.driving?.kind === 'car') bg *= 0.5;
    const key = best && bg > 0.01 ? best.key : null;
    if (key !== this.ambKey && (this.ambBus.gain.value < 0.02 || !this.amb)) {
      this.amb?.stop(0.3); this.amb = null; this.ambKey = key;
      if (key) { this.amb = new Seq(c, this.ambBus, { id: 'amb:' + key, station: 'congo', title: '', artist: '', style: best.style }, { loop: true, short: true }); this.amb.start(Math.random() * 10); }
    }
    this.ambBus.gain.setTargetAtTime(key === this.ambKey ? bg * 0.9 : 0, t, 0.3);
    this.ambLp.frequency.setTargetAtTime(best?.moving ? 900 : 1400 + bg * 2000, t, 0.3);
    // circulation
    let tr = 0; for (const v of G.vehicles?.list || []) { const d = Math.hypot(P.x - v.x, P.z - v.z); if (d < 45) tr += clamp(1 - d / 45, 0, 1) * clamp(Math.abs(v.speed || 8) / 10, 0.3, 1.2); }
    this.traffic.g.gain.setTargetAtTime(clamp(tr * 0.06, 0, 0.22) * (G.player.inside ? 0.4 : 1), t, 0.4);
    this.hornT -= dt; if (this.hornT <= 0) { this.hornT = 6 + Math.random() * 14; if (tr > 1.2 && !G.player.inside) { const f = 330 + Math.random() * 140; A.tone(f, 0.25, 'square', 0.02, 0, A.amb); A.tone(f * 1.19, 0.25, 'square', 0.015, 0, A.amb); } }
    // foule : marché, arrêt de bus, fête
    let crowd = 0; for (const [x, z, r] of [[-12.5, -14.6, 28], [-22, 7.6, 12], [190, -30, 30], [35.2, 8.4, 14]]) crowd = Math.max(crowd, clamp(1 - Math.hypot(P.x - x, P.z - z) / r, 0, 1));
    const h = G.state.time % 24; if (h < 6 || h > 21.5) crowd *= 0.2;
    this.crowd.g.gain.setTargetAtTime(crowd * 0.05, t, 0.5);
    this.babbleT -= dt; if (crowd > 0.15 && this.babbleT <= 0) { this.babbleT = 0.25 + Math.random() * 0.6; this.babble(crowd * 0.6); }
    // vendeurs du marché (voix)
    this.vendorT -= dt;
    if (this.vendorT <= 0) { this.vendorT = 25 + Math.random() * 30; const dm = Math.hypot(P.x + 12.5, P.z + 14.6); if (dm < 18 && h > 7 && h < 18.5 && !this.djBusy && window.speechSynthesis && G.mode === 'play') { const u = new SpeechSynthesisUtterance(['Pain chaud ! Pain chaud !', 'Eau fraîche, cent francs !', 'Mangues, avocats, venez voir !', 'Poisson salé, bon prix maman !', 'Crédit Airtel, crédit MTN !'][Math.floor(Math.random() * 5)]); u.lang = 'fr-FR'; u.volume = clamp(0.5 * (1 - dm / 18) * (G.settings.sfxVol ?? 0.8), 0, 1); u.rate = 1.1; try { speechSynthesis.speak(u); } catch (e) {} } }
  }
  // murmure de conversation (syllabes de bruit formantique)
  babble(vol = 0.3, n = 4) {
    const A = G.audio; if (!A.ready) return; const c = A.ctx;
    for (let i = 0; i < n; i++) {
      const t = c.currentTime + i * (0.08 + Math.random() * 0.08), s = c.createBufferSource(); s.buffer = A.noiseBuf;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 350 + Math.random() * 1400; f.Q.value = 6;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05 * vol + 0.0002, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      s.connect(f).connect(g).connect(A.amb); s.start(t, Math.random()); s.stop(t + 0.15);
    }
  }

  // ---------- import de fichiers personnels ----------
  async importFiles(files) {
    let n = 0;
    for (const f of files) {
      if (!f.type.startsWith('audio/') && !/\.(mp3|m4a|aac|ogg|wav|flac|opus)$/i.test(f.name)) continue;
      const base = f.name.replace(/\.[^.]+$/, ''), parts = base.split(' - ');
      const o = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: (parts[1] || parts[0]).trim(), artist: parts[1] ? parts[0].trim() : 'Mon fichier', blob: f };
      try { await idbPut(o); this.userTracks.push({ id: 'mine:' + o.id, fid: o.id, station: 'mine', title: o.title, artist: o.artist, user: true, blob: f }); n++; } catch (e) { this.userTracks.push({ id: 'mine:' + o.id, fid: o.id, station: 'mine', title: o.title, artist: o.artist, user: true, blob: f }); n++; G.ui.toast('Stockage permanent indisponible ici : le morceau est gardé pour cette session.', ''); }
    }
    this.tracks.mine = this.userTracks;
    G.ui.toast(n ? `${n} morceau(x) ajouté(s) à « Ma musique ».` : 'Aucun fichier audio reconnu.', n ? 'good' : 'bad');
    this.refreshUI();
    return n;
  }
  async removeUser(fid) { await idbDel(fid); this.userTracks = this.userTracks.filter((t) => t.fid !== fid); this.tracks.mine = this.userTracks; if (this.cur?.fid === fid) this.stop(); this.refreshUI(); }

  refreshUI() { G.ui.updateCarRadio?.(); if (G.phone?.isOpen && G.phone.app === 'music') G.phone.refresh?.(); }

  // ---------- boucle ----------
  update(dt) {
    const A = G.audio; if (!A?.ready || !this.bus) { if (A?.ready) this._bus(); return; }
    const c = A.ctx, t = c.currentTime, P = G.player.pos, S = this.S;
    const play = G.mode !== 'menu' && G.started;
    // morceau fini → suivant
    if (S.on && this.seq && this.seq.done && !this.paused) this.next();
    // volume selon la sortie (voiture, salon, téléphone)
    const aud = this._audible() * (this.duck ?? 1);
    this.bus.gain.setTargetAtTime(play && S.on && !S.mute ? S.vol * aud * (S.out === 'car' ? 1.25 : 1) : 0, t, 0.15);
    const outside = S.out !== 'phone' && S.out !== 'car' && !G.player.inside && S.out !== 'radio';
    this.lp.frequency.setTargetAtTime(outside ? 1600 : S.out === 'radio' ? 3500 : 18000, t, 0.3);
    // la radio de la voiture se coupe si on n'est plus dedans
    if (S.on && S.out === 'car' && !(G.vehicles.driving?.kind === 'car')) this.stop();
    // TV : écran animé
    const tv = G.world.tvScreen; if (tv) { const on = S.on && S.out === 'tv'; if (on) { const k = (Math.sin(t * 3.1) + 1) / 2, j = (Math.sin(t * 1.7 + 2) + 1) / 2; tv.material.color.setRGB(0.2 + 0.6 * k, 0.15 + 0.5 * j, 0.5 + 0.4 * (1 - k)); } else if (this._tvOn) tv.material.color.setHex(0x0a0a0a); this._tvOn = on; }
    if (this.score) this.scoreG.gain.setTargetAtTime((S.on && play ? 0 : G.mode === 'menu' ? 0.8 : 0.3) * (1 - clamp(this.ambBus.gain.value * 2.5, 0, 1)), t, 0.4);
    if (play) this._ambience(dt, P); else { this.ambBus.gain.setTargetAtTime(0, t, 0.3); this.traffic.g.gain.setTargetAtTime(0, t, 0.3); this.crowd.g.gain.setTargetAtTime(0, t, 0.3); }
    this._uiT = (this._uiT || 0) + dt; if (this._uiT > 0.5) { this._uiT = 0; G.ui.updateCarRadio?.(); if (G.phone?.isOpen && G.phone.app === 'music') G.phone.musicTick?.(); }
  }
}
