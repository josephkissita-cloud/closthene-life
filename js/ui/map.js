// Carte du monde : vue de Massina, lieux, position du joueur, mission ; toucher = point GPS.
import { G } from '../core/G.js';

const TYPE_COL = { home: '#f2c14e', shop: '#d9622b', job: '#2fb36b', market: '#e07a9a', station: '#4aa3ff', school: '#8a6ad0', health: '#ff5a5a', church: '#f4f4f4', field: '#7ac04a', npc: '#c8b078', city: '#b0b8ff', bus: '#1fd06a', airport: '#7fd4ff' };

export class WorldMap {
  constructor() {
    G.map = this; this.el = document.getElementById('bigmap'); this.cv = document.getElementById('mapcanvas'); this.ctx = this.cv.getContext('2d'); this.isOpen = false;
    this.legend = document.getElementById('map-legend');
    document.querySelector('[data-act="close-map"]').addEventListener('click', () => this.close());
    this.cv.addEventListener('click', (e) => {
      const r = this.cv.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width * this.cv.width, py = (e.clientY - r.top) / r.height * this.cv.height;
      const w = this.toWorld(px, py);
      // le lieu le plus proche si on touche à côté
      let best = null, bd = 9; for (const p of Object.values(G.world.places)) { const d = Math.hypot(p.x - w.x, p.z - w.z); if (d < bd) { bd = d; best = p; } }
      G.state.gps = best ? { x: best.x, z: best.z, label: best.name } : { x: w.x, z: w.z, label: 'Point GPS' };
      G.audio?.click(); G.ui.toast('GPS : ' + G.state.gps.label, 'good'); this.draw();
    });
  }
  get B() { return G.world.bounds; }
  toCanvas(x, z) { const B = this.B, W = this.cv.width, H = this.cv.height; return [(x - B.minX) / (B.maxX - B.minX) * W, (z - B.minZ) / (B.maxZ - B.minZ) * H]; }
  toWorld(px, py) { const B = this.B, W = this.cv.width, H = this.cv.height; return { x: B.minX + px / W * (B.maxX - B.minX), z: B.minZ + py / H * (B.maxZ - B.minZ) }; }
  open() {
    if (G.mode !== 'play') return;
    { const B = this.B, w = 1800, h = Math.round(w * (B.maxZ - B.minZ) / (B.maxX - B.minX)); if (this.cv.width !== w) { this.cv.width = w; this.cv.height = h; } }
    this.isOpen = true; G.mode = 'ui'; this.el.classList.remove('hidden'); this.draw();
    this.legend.innerHTML = Object.values(G.world.places).map((p) => `<button class="chip" data-k="${p.key}" style="border-color:${TYPE_COL[p.type] || '#fff'}">${p.name}</button>`).join('') + '<button class="chip" data-k="__clear">Effacer le GPS</button>';
    this.legend.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.k; if (k === '__clear') { G.state.gps = null; } else { const p = G.world.places[k]; G.state.gps = { x: p.x, z: p.z, label: p.name }; G.ui.toast('GPS : ' + p.name, 'good'); }
      G.audio?.click(); this.draw();
    }));
  }
  close() { if (!this.isOpen) return; this.isOpen = false; this.el.classList.add('hidden'); if (G.mode === 'ui' && !G.ui.modalOpen && !G.phone.isOpen) G.mode = 'play'; }
  draw() {
    const c = this.ctx, W = this.cv.width, H = this.cv.height, B = this.B;
    const sx = W / (B.maxX - B.minX), sz = H / (B.maxZ - B.minZ);
    c.fillStyle = '#5d7a3c'; c.fillRect(0, 0, W, H);
    for (const r of G.world.mapRects) { const [x, y] = this.toCanvas(r.x0, r.z0); c.fillStyle = r.color; c.fillRect(x, y, (r.x1 - r.x0) * sx, (r.z1 - r.z0) * sz); }
    c.font = '700 22px Satoshi, sans-serif'; c.textAlign = 'center';
    let si = 0;
    for (const p of Object.values(G.world.places)) {
      const [x, y] = this.toCanvas(p.x, p.z);
      const small = p.type === 'shop' || (p.type === 'job' && Math.abs(p.z) < 12); const ly = y - 13;
      c.beginPath(); c.arc(x, y, 7, 0, 7); c.fillStyle = TYPE_COL[p.type] || '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#1a1208'; c.stroke();
      if (!small) { c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(p.name, x, ly); c.fillStyle = '#fff'; c.fillText(p.name, x, ly); }
    }
    const mark = (pt, col, r) => { if (!pt) return; const [x, y] = this.toCanvas(pt.x, pt.z); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); c.lineWidth = 3; c.strokeStyle = '#1a1208'; c.stroke(); };
    mark(G.state.gps, '#4aa3ff', 10);
    mark(G.missions.currentTarget, '#f2c14e', 11);
    mark(G.jobs.target(), '#2fb36b', 9);
    // joueur
    const P = G.player, [px, py] = this.toCanvas(P.pos.x, P.pos.z);
    c.save(); c.translate(px, py); c.rotate(-P.heading); c.beginPath(); c.moveTo(0, 13); c.lineTo(9, -9); c.lineTo(0, -4); c.lineTo(-9, -9); c.closePath();
    c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#d9622b'; c.lineWidth = 3; c.stroke(); c.restore();
    c.textAlign = 'left'; c.font = '700 20px Satoshi, sans-serif'; c.fillStyle = '#fff';
    c.fillText('Toi (flèche blanche) · Mission (or) · Travail (vert) · GPS (bleu)', 14, H - 14);
  }
}
