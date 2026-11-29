// Textures procédurales (canvas) : latérite, asphalte, crépi, tôle ondulée, herbe, bois.
import * as THREE from 'three';

function cv(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function speckle(g, w, h, n, colors, rmin = 0.5, rmax = 2) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[(Math.random() * colors.length) | 0];
    g.globalAlpha = 0.25 + Math.random() * 0.5;
    const r = rmin + Math.random() * (rmax - rmin);
    g.beginPath(); g.arc(Math.random() * w, Math.random() * h, r, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}
function blotch(g, w, h, n, color, rmin, rmax, a = 0.12) {
  for (let i = 0; i < n; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = rmin + Math.random() * (rmax - rmin);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.globalAlpha = 1;
}
function tex(c, rx = 1, ry = 1, aniso = 4) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}

export function makeTextures(quality = 'medium') {
  const S = quality === 'low' ? 256 : 512;
  const T = {};
  // Sol de latérite (terre rouge)
  { const [c, g] = cv(S); g.fillStyle = '#9c4a26'; g.fillRect(0, 0, S, S);
    blotch(g, S, S, 40, '#c2663a', 20, 90, 0.25); blotch(g, S, S, 30, '#6e3018', 20, 80, 0.2); blotch(g, S, S, 14, '#7d7a3a', 30, 90, 0.18);
    speckle(g, S, S, 3000, ['#b85d31', '#5e2812', '#d68a5a', '#3f1c0c'], 0.5, 1.8); T.ground = tex(c, 60, 60); }
  // Route en terre (plus claire, traces)
  { const [c, g] = cv(S); g.fillStyle = '#b4613a'; g.fillRect(0, 0, S, S);
    blotch(g, S, S, 30, '#d08050', 20, 80, 0.3); blotch(g, S, S, 20, '#7a3519', 20, 60, 0.2);
    g.strokeStyle = 'rgba(80,35,15,.25)'; g.lineWidth = S * 0.05;
    for (const x of [0.3, 0.7]) { g.beginPath(); g.moveTo(S * x, 0); g.lineTo(S * x + 6, S); g.stroke(); }
    speckle(g, S, S, 2500, ['#c97a4c', '#6a2c12', '#e6a77a'], 0.5, 2.2); T.dirt = tex(c, 1, 1); }
  // Asphalte
  { const [c, g] = cv(S); g.fillStyle = '#3b3a39'; g.fillRect(0, 0, S, S);
    speckle(g, S, S, 6000, ['#555', '#2a2a2a', '#6b6966', '#1f1f1f'], 0.4, 1.4);
    blotch(g, S, S, 12, '#222', 30, 90, 0.25); blotch(g, S, S, 8, '#8a5a3a', 40, 120, 0.12);
    // bandes (le long de l'axe X)
    g.fillStyle = '#e8e2cf'; g.globalAlpha = 0.85;
    for (let x = 0; x < S; x += S / 2) g.fillRect(x, S / 2 - S * 0.012, S / 4, S * 0.024);
    g.fillStyle = '#d8d0bb'; g.globalAlpha = 0.55; g.fillRect(0, S * 0.05, S, S * 0.014); g.fillRect(0, S * 0.936, S, S * 0.014);
    g.globalAlpha = 1; T.asphalt = tex(c, 1, 1); }
  // Crépi (murs, blanc → coloré par vertex color)
  { const [c, g] = cv(S / 2); const s = S / 2; g.fillStyle = '#efe9e1'; g.fillRect(0, 0, s, s);
    speckle(g, s, s, 2500, ['#d9d1c5', '#fffaf2', '#c8bfb2'], 0.4, 1.2);
    blotch(g, s, s, 10, '#a89a88', 10, 40, 0.18);
    // salissures de latérite au pied du mur
    const gr = g.createLinearGradient(0, s * 0.72, 0, s); gr.addColorStop(0, 'rgba(150,70,35,0)'); gr.addColorStop(1, 'rgba(150,70,35,.55)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    T.plaster = tex(c); T.plaster.wrapT = THREE.ClampToEdgeWrapping; }
  // Parpaing nu (murs de parcelle)
  { const [c, g] = cv(256); g.fillStyle = '#9f978b'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#7a7266'; g.lineWidth = 3;
    for (let y = 0; y <= 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
      for (let x = (y / 32) % 2 ? 0 : 32; x < 256; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } }
    speckle(g, 256, 256, 1500, ['#b3ab9f', '#857d71'], 0.4, 1.2);
    const gr = g.createLinearGradient(0, 160, 0, 256); gr.addColorStop(0, 'rgba(150,70,35,0)'); gr.addColorStop(1, 'rgba(150,70,35,.6)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    T.block = tex(c); }
  // Tôle ondulée rouillée
  { const [c, g] = cv(256); g.fillStyle = '#b8b2a8'; g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 8) { const gr = g.createLinearGradient(x, 0, x + 8, 0);
      gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(.5, 'rgba(0,0,0,.25)'); gr.addColorStop(1, 'rgba(255,255,255,.35)');
      g.fillStyle = gr; g.fillRect(x, 0, 8, 256); }
    blotch(g, 256, 256, 30, '#8a3e18', 10, 60, 0.45); blotch(g, 256, 256, 15, '#5a2a10', 8, 30, 0.4);
    T.tin = tex(c); }
  // Herbe
  { const [c, g] = cv(256); g.fillStyle = '#5e7a2c'; g.fillRect(0, 0, 256, 256);
    blotch(g, 256, 256, 30, '#7d9a3a', 10, 50, 0.4); blotch(g, 256, 256, 20, '#8a6a30', 10, 40, 0.3);
    g.strokeStyle = 'rgba(40,60,15,.5)'; g.lineWidth = 1;
    for (let i = 0; i < 1200; i++) { const x = Math.random() * 256, y = Math.random() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 3 - 1.5, y - 4 - Math.random() * 4); g.stroke(); }
    T.grass = tex(c, 1, 1); }
  // Bois
  { const [c, g] = cv(128); g.fillStyle = '#7a5332'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(40,22,10,.4)';
    for (let y = 0; y < 128; y += 3) { g.lineWidth = Math.random() * 1.5; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(40, y + 2, 80, y - 2, 128, y + 1); g.stroke(); }
    T.wood = tex(c); }
  // Carrelage / ciment intérieur
  { const [c, g] = cv(256); g.fillStyle = '#b9ab98'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(70,55,40,.35)'; g.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
    speckle(g, 256, 256, 1500, ['#a3947f', '#cfc2b0'], 0.4, 1.2);
    T.tiles = tex(c); }
  // Pagne (tissu wax) pour parasols, rideaux
  { const [c, g] = cv(128); g.fillStyle = '#f0f0f0'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 32) for (let x = 0; x < 128; x += 32) {
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(x + 16, y + 16, 11, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(x + 16, y + 16, 5, 0, 7); g.fill(); }
    T.wax = tex(c, 2, 2); }
  return T;
}

// Panneau avec texte (enseignes de boutiques)
export function signTexture(text, sub = '', bg = '#1f4f8a', fg = '#ffffff', w = 512, h = 128) {
  const [c, g] = cv(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = sub ? 46 : 56;
  g.font = `700 ${size}px "Clash Display", "Satoshi", sans-serif`;
  while (g.measureText(text).width > w - 40 && size > 18) { size -= 2; g.font = `700 ${size}px "Clash Display", "Satoshi", sans-serif`; }
  g.fillText(text, w / 2, sub ? h * 0.4 : h / 2);
  if (sub) { g.font = `500 24px "Satoshi", sans-serif`; g.globalAlpha = 0.85; g.fillText(sub, w / 2, h * 0.76); g.globalAlpha = 1; }
  // patine
  g.globalAlpha = 0.18; for (let i = 0; i < 40; i++) { g.fillStyle = Math.random() > .5 ? '#000' : '#7a3a18'; g.fillRect(Math.random() * w, Math.random() * h, Math.random() * 30, Math.random() * 6); }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
