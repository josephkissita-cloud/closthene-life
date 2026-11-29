// Audio procédural (Web Audio) : musique rumba, ambiance de quartier, pluie, moteur, effets.
import { G } from './G.js';

export class Audio {
  constructor() { this.ctx = null; this.ready = false; this.musicOn = false; }

  init() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(c.destination);
    this.music = c.createGain(); this.music.connect(this.master);
    this.sfx = c.createGain(); this.sfx.connect(this.master);
    this.amb = c.createGain(); this.amb.connect(this.master);
    this.applyVolumes();
    // Bruit blanc réutilisable
    const len = c.sampleRate * 2;
    this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // Pluie (bruit filtré en boucle)
    this.rain = this._loopNoise(1800, 0.6); this.rainGain = this.rain.g; this.rainGain.gain.value = 0;
    // Brouhaha urbain lointain
    this.city = this._loopNoise(380, 0.4); this.city.g.gain.value = 0.05;
    // Moteur
    this.engOsc = c.createOscillator(); this.engOsc.type = 'sawtooth'; this.engOsc.frequency.value = 40;
    this.engF = c.createBiquadFilter(); this.engF.type = 'lowpass'; this.engF.frequency.value = 500;
    this.engG = c.createGain(); this.engG.gain.value = 0;
    this.engOsc.connect(this.engF).connect(this.engG).connect(this.sfx); this.engOsc.start();
    this.ready = true;
    this._nextBird = 0;
  }

  applyVolumes() {
    if (!this.ctx) return;
    const s = G.settings || { musicVol: 0.5, sfxVol: 0.8 };
    this.music.gain.value = s.musicVol * 0.35;
    this.sfx.gain.value = s.sfxVol;
    this.amb.gain.value = s.sfxVol * 0.8;
  }

  _loopNoise(freq, q) {
    const c = this.ctx;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain();
    src.connect(f).connect(g).connect(this.amb); src.start();
    return { src, f, g };
  }

  tone(freq, dur = 0.1, type = 'sine', vol = 0.2, when = 0, dest = null, slide = 0) {
    if (!this.ready) return;
    const c = this.ctx, t = c.currentTime + when;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest || this.sfx); o.start(t); o.stop(t + dur + 0.02);
  }
  noise(dur = 0.1, freq = 1000, vol = 0.2, when = 0, dest = null) {
    if (!this.ready) return;
    const c = this.ctx, t = c.currentTime + when;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(dest || this.sfx); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }

  click(v = 1) { this.tone(880, 0.05, 'triangle', 0.12 * v); }
  step(run) { this.noise(0.06, run ? 500 : 380, run ? 0.12 : 0.07); }
  jump() { this.tone(260, 0.18, 'triangle', 0.12, 0, null, 180); }
  land() { this.noise(0.1, 220, 0.2); }
  cash() { this.tone(1318, 0.12, 'square', 0.08); this.tone(1760, 0.3, 'square', 0.08, 0.08); this.noise(0.08, 4000, 0.08); }
  bad() { this.tone(220, 0.25, 'sawtooth', 0.08, 0, null, -80); }
  success() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.12, i * 0.11)); }
  pickup() { this.tone(988, 0.08, 'sine', 0.15); this.tone(1480, 0.15, 'sine', 0.12, 0.06); }
  honk() { this.tone(392, 0.35, 'square', 0.06); this.tone(466, 0.35, 'square', 0.05); }
  whistle() { this.tone(2600, 0.5, 'sine', 0.1, 0, null, 300); }
  scrub() { this.noise(0.12, 2500, 0.06); }
  thud() { this.tone(90, 0.25, 'sine', 0.3, 0, null, -40); this.noise(0.15, 300, 0.25); }
  phone() { this.tone(1200, 0.07, 'sine', 0.1); this.tone(1600, 0.07, 'sine', 0.1, 0.09); }

  setEngine(on, speed = 0) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this.engG.gain.setTargetAtTime(on ? 0.07 : 0, t, 0.1);
    this.engOsc.frequency.setTargetAtTime(38 + Math.abs(speed) * 6, t, 0.08);
    this.engF.frequency.setTargetAtTime(380 + Math.abs(speed) * 50, t, 0.1);
  }

  // Ambiance : oiseaux le jour, grillons la nuit, pluie
  updateAmbience(dt, hour, raining) {
    if (!this.ready) return;
    const t = this.ctx.currentTime;
    this.rainGain.gain.setTargetAtTime(raining ? 0.35 : 0, t, 0.8);
    this._nextBird -= dt;
    if (this._nextBird <= 0) {
      const night = hour < 5.5 || hour > 19;
      if (night) {
        for (let i = 0; i < 3; i++) this.tone(4200 + Math.random() * 300, 0.04, 'sine', 0.025, i * 0.07, this.amb);
        this._nextBird = 0.6 + Math.random() * 0.8;
      } else if (!raining) {
        const f = 2200 + Math.random() * 1600;
        this.tone(f, 0.09, 'sine', 0.035, 0, this.amb, 600);
        this.tone(f * 1.2, 0.07, 'sine', 0.03, 0.12, this.amb, -400);
        this._nextBird = 2 + Math.random() * 5;
      } else this._nextBird = 2;
    }
  }

  // Musique : boucle inspirée de la rumba / du sebene congolais
  startMusic() {
    if (!this.ready || this.musicOn) return;
    this.musicOn = true;
    const bpm = 118, beat = 60 / bpm, step = beat / 4;
    const chords = [[60, 64, 67], [65, 69, 72], [67, 71, 74], [65, 69, 72]]; // I IV V IV
    const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
    let n = 0, next = this.ctx.currentTime + 0.1;
    const pattern = [0, 2, 1, 2, 0, 2, 1, 2, 0, 1, 2, 1, 0, 2, 1, 2];
    this._musicTimer = setInterval(() => {
      if (!this.musicOn) return;
      while (next < this.ctx.currentTime + 0.25) {
        const bar = Math.floor(n / 16) % 4, s = n % 16, ch = chords[bar];
        const when = next - this.ctx.currentTime;
        // guitare solo (arpège aigu)
        const note = ch[pattern[s]] + 12 + (s % 8 === 7 ? 2 : 0);
        this.tone(midi(note), step * 1.6, 'triangle', 0.09, when, this.music);
        // guitare rythmique
        if (s % 4 === 2) ch.forEach((m) => this.tone(midi(m), step * 1.2, 'sawtooth', 0.012, when, this.music));
        // basse
        if (s === 0 || s === 6 || s === 10) this.tone(midi(ch[0] - 24 + (s === 6 ? 7 : 0)), step * 2.5, 'sine', 0.22, when, this.music);
        // percussions : shaker + caisse
        this.noise(0.03, 7000, s % 2 ? 0.02 : 0.035, when, this.music);
        if (s === 4 || s === 12) this.noise(0.09, 1800, 0.07, when, this.music);
        n++; next += step;
      }
    }, 60);
  }
  stopMusic() { this.musicOn = false; clearInterval(this._musicTimer); }
}
