// Extension est de la carte : avenue jusqu'au Centre-ville (immeubles, Tour Nabemba,
// Lycée de la Liberté) puis l'Aéroport international Maya-Maya. Arrêts de bus.
import * as THREE from 'three';

// --- textures de façade (fenêtres jour + fenêtres allumées la nuit) ---
function facade(kind) {
  const S = 256, cols = 4, rows = 4, cw = S / cols, rh = S / rows;
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return [c, c.getContext('2d')]; };
  const [c, g] = mk(), [e, ge] = mk();
  g.fillStyle = kind === 'glass' ? '#8fa6b8' : '#ffffff'; g.fillRect(0, 0, S, S);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, S, S);
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const x = k * cw, y = r * rh;
    if (kind === 'glass') {
      g.fillStyle = '#2c4660'; g.fillRect(x + 2, y + 6, cw - 4, rh - 12);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 2, y + 6, (cw - 4) * 0.35, rh - 12);
      g.fillStyle = '#6a8296'; g.fillRect(x, y, cw, 6);
    } else {
      g.fillStyle = '#d8d0c4'; g.fillRect(x, y + rh - 8, cw, 8);
      g.fillStyle = '#28323c'; g.fillRect(x + 12, y + 14, cw - 24, rh - 30);
      g.fillStyle = '#7a7268'; g.fillRect(x + 10, y + rh - 18, cw - 20, 4);
    }
    if (Math.random() < 0.42) { ge.fillStyle = ['#ffcc7a', '#fff0c8', '#ffd890', '#cfe6ff'][(Math.random() * 4) | 0]; if (kind === 'glass') ge.fillRect(x + 4, y + 8, cw - 8, rh - 16); else ge.fillRect(x + 12, y + 14, cw - 24, rh - 30); }
  }
  const t = new THREE.CanvasTexture(c), te = new THREE.CanvasTexture(e);
  for (const x of [t, te]) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; }
  t.colorSpace = THREE.SRGBColorSpace; te.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, emissiveMap: te, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: kind === 'glass' ? 0.25 : 0.85, metalness: kind === 'glass' ? 0.35 : 0 });
}
// boîte dont les UV suivent les étages : 1 tuile = 4 m de large, 3,5 m de haut (la texture a 4x4 tuiles)
function towerGeo(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [0, 0], [0, 0], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / 16, uv.getY(k) * dims[f][1] / 14 + (f === 2 || f === 3 ? 0.99 : 0)); }
  return g;
}

export function buildCity(H) {
  const { W, B, M, box, cyl, col, plane, road, sign, mapRect, place, reserve, palm, mango, wallLine, simpleHouse, roadMats, root } = H;
  const towerA = facade('punch'), towerB = facade('glass');
  W.towerMats = [towerA, towerB];
  const tower = (cx, cz, w, d, h, mat, color, o = {}) => {
    B.add(towerGeo(w, h, d), mat, cx, h / 2, cz, 0, 0, 0, color);
    col(cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2, h);
    // socle et corniche
    box(cx, 0.4, cz, w + 0.3, 0.8, d + 0.3, M.paint, 0x5a5650);
    box(cx, h + 0.3, cz, w + 0.4, 0.6, d + 0.4, M.paint, o.cap ?? 0xd8d2c8);
    if (o.tank !== false && h < 45) box(cx + w / 4, h + 1.4, cz - d / 4, 2.2, 1.6, 2.2, M.metal, 0x8a8a8a);
    mapRect(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, o.map || '#8c8a9a');
    return h;
  };
  const busStop = (x, z, south, label) => {
    const s = south ? -1 : 1;
    box(x, 2.5, z + s * 1.0, 4.2, 0.08, 1.8, M.tin, 0x2f6a4a);
    for (const dx of [-1.9, 1.9]) box(x + dx, 1.25, z + s * 1.7, 0.08, 2.5, 0.08, M.metal, 0x444444);
    box(x, 1.25, z + s * 1.85, 4.0, 2.2, 0.05, M.metal, 0x9ab0c0);
    box(x, 0.48, z + s * 1.5, 3.4, 0.08, 0.45, M.wood, 0x6a4a30);
    cyl(x + 2.6, 1.3, z, 0.05, 0.05, 2.6, 6, M.metal, 0x555555);
    sign('BUS', label, x + 2.6, 2.75, z + (south ? -0.04 : 0.04), 1.3, 0.55, south ? Math.PI : 0, '#1f9a4a', '#ffffff');
  };

  // ---------------- avenue prolongée (déjà goudronnée jusqu'à 490 par world.js) ----------------
  // lampadaires et palmiers dans le centre
  for (let x = 140; x <= 470; x += 26) {
    for (const z of [-6.2, 6.2]) {
      const s = z > 0 ? -1 : 1;
      box(x, 3.5, z, 0.15, 7, 0.15, M.metal, 0x5a5a5a, { collide: true });
      box(x, 6.95, z + s * 0.8, 0.1, 0.1, 1.6, M.metal, 0x5a5a5a);
      box(x, 6.85, z + s * 1.5, 0.45, 0.12, 0.3, M.lamp, 0xffffff);
      W.lamps.push({ x, z: z + s * 1.5 });
    }
  }
  // terre-plein central fleuri au centre-ville
  for (let x = 244; x < 306; x += 14) { if (Math.abs(x - 235) < 9) continue; box(x, 0.12, 0, 9, 0.24, 0.9, M.paint, 0xd8d0c0); box(x, 0.3, 0, 8.4, 0.2, 0.6, M.leaf, 0x3a7a32); }
  // trottoirs en béton
  plane(240, 6.5, 310, 10, roadMats.concrete, 0.025, 6, true); plane(216, -10, 310, -6.5, roadMats.concrete, 0.025, 6, true);
  sign('CENTRE-VILLE', 'Brazzaville', 241, 4.2, 9.2, 5, 1.0, Math.PI / 2, '#1f3f7a', '#ffffff');
  box(241, 1.8, 9.2, 0.2, 3.6, 0.2, M.metal, 0x444444);

  // rue transversale (Avenue de l'Amitié) x=235
  road(231, -64, 239, -5, 'asphalt'); road(231, 5, 239, 66, 'asphalt');

  // ---------------- MFILOU : quartier résidentiel (x 132 → 228) ----------------
  let sd = 4242; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
  for (let x = 134; x + 12 <= 228; x += 15) for (let z = 13; z + 10 <= 62; z += 13) {
    if (x > 192 && z < 34) continue; // concession auto
    if (rnd() < 0.12) { mango(x + 6, z + 5, 1 + rnd() * 0.3, rnd); continue; }
    simpleHouse(x + 6, z + 5, 8 + rnd() * 2.5, 6 + rnd() * 2, z < 20 ? 'n' : 'w', rnd, rnd() < 0.3 ? { h: 5.8, roof: 'flat' } : {});
  }
  for (const x of [139, 222]) for (let z = -58; z <= -18; z += 13) simpleHouse(x, z, 8 + rnd() * 1.5, 6 + rnd() * 1.5, x < 180 ? 'e' : 'w', rnd);
  sign('MFILOU', '7e arrondissement · Brazzaville', 132, 4.2, 9.2, 5, 1.0, Math.PI / 2, '#1f6a3a', '#ffffff');
  box(132, 1.8, 9.2, 0.2, 3.6, 0.2, M.metal, 0x444444);
  place('mfilou', 'Mfilou', 165, 30, 'city');
  mapRect(132, 10, 228, 64, '#6b5a4a', 'L');

  // Concession automobile (véhicules réellement achetables)
  plane(194, 10, 228, 32, roadMats.concrete, 0.03, 6, true);
  box(222, 2.0, 27, 10, 4, 7, M.plaster, 0xf4f4f4, { collide: true }); box(222, 4.15, 27, 10.4, 0.3, 7.4, M.paint, 0xc0302a);
  sign('AUTO OCCASION MFILOU', 'Voitures · Motos · Crédit possible', 210, 4.2, 10.4, 9, 1.2, Math.PI, '#c0302a', '#ffffff');
  box(205.5, 2.0, 10.4, 0.2, 4, 0.2, M.metal, 0x444444); box(214.5, 2.0, 10.4, 0.2, 4, 0.2, M.metal, 0x444444);
  W.spots.concession = { x: 222, z: 22.4 };
  W.spots.vendeurAuto = { x: 222, z: 23.4, h: Math.PI, pose: 'idle' };
  W.spots.lotCars = [{ x: 199, z: 16, h: Math.PI }, { x: 204.5, z: 16, h: Math.PI }, { x: 210, z: 16, h: Math.PI }, { x: 199, z: 25, h: Math.PI }, { x: 204.5, z: 25, h: Math.PI }];
  place('concession', 'Auto Occasion Mfilou', 212, 18, 'shop');
  mapRect(194, 10, 228, 32, '#8a8a8a', 'L');

  // ---------------- GEG MFILOU (l'école de Closthène) x[146,214] z[-64,-12] ----------------
  reserve(144, -66, 216, -10);
  const wc = 0xf0e8d0;
  wallLine(146, -12, 214, -12, 2.4, 0.25, M.block, wc, [[176, 184]], { lintel: false });
  wallLine(146, -64, 214, -64, 2.4, 0.25, M.block, wc);
  wallLine(146, -64, 146, -12, 2.4, 0.25, M.block, wc);
  wallLine(214, -64, 214, -12, 2.4, 0.25, M.block, wc);
  plane(147, -63, 213, -13, roadMats.dirt, 0.022, 8, true);
  box(175.6, 1.7, -11.8, 0.22, 3.4, 0.22, M.metal, 0x444444); box(184.4, 1.7, -11.8, 0.22, 3.4, 0.22, M.metal, 0x444444);
  sign('GEG MFILOU', 'Établissement scolaire · Mfilou', 180, 3.4, -11.8, 8, 1.1, 0, '#1f3f7a', '#ffffff');
  // direction + bâtiment de classes (non visitable) + salle de Terminale (visitable)
  simpleHouse(158, -24, 14, 8, 'e', rnd, { h: 3.4, wall: 0xf2e2b0, roof: 'flat' });
  sign('DIRECTION', '', 165.06, 2.7, -24, 2.6, 0.5, Math.PI / 2, '#1f3f7a', '#ffffff');
  simpleHouse(166, -56, 36, 9, 's', rnd, { h: 3.8, wall: 0xf2e2b0, roof: 'pitch' });
  // drapeau
  cyl(180, 4, -22, 0.06, 0.06, 8, 6, M.metal, 0xcccccc);
  // bancs de la cour
  for (const [bx, bz] of [[168, -32], [168, -38], [208, -24], [200, -24]]) { box(bx, 0.45, bz, 3, 0.08, 0.5, M.wood, 0x7a5a3a); box(bx - 1.3, 0.22, bz, 0.1, 0.44, 0.4, M.wood, 0x5a3a22); box(bx + 1.3, 0.22, bz, 0.1, 0.44, 0.4, M.wood, 0x5a3a22); }
  mango(152, -16, 1.1); mango(208, -16, 1.0); mango(150, -40, 1.0);
  // salle de classe x[186,210] z[-52,-36], porte au nord x[197,198.6]
  const CW = 0xf2e8c8, ch = 3.4;
  wallLine(186, -36, 210, -36, ch, 0.2, M.plaster, CW, [[197, 198.6]], { wins: [[188, 191], [192.5, 195.5], [201, 204], [205.5, 208.5]] });
  wallLine(186, -52, 210, -52, ch, 0.2, M.plaster, CW, [], { wins: [[188, 191], [205.5, 208.5]] });
  wallLine(186, -52, 186, -36, ch, 0.2, M.plaster, CW, [], { wins: [[-49.5, -46.5], [-42.5, -39.5]] });
  wallLine(210, -52, 210, -36, ch, 0.2, M.plaster, CW, [], { wins: [[-49.5, -46.5], [-42.5, -39.5]] });
  plane(186.1, -51.9, 209.9, -36.1, roadMats.concrete, 0.04, 3, true);
  box(198, 0.08, -35.2, 2.4, 0.16, 1.4, M.paint, 0x9a8f80);
  const clsRoof = new THREE.Group(); root.add(clsRoof);
  { const rm = new THREE.Mesh(new THREE.BoxGeometry(25.2, 0.25, 17.2), new THREE.MeshStandardMaterial({ color: 0x9a6a4a, roughness: 0.7, metalness: 0.2 })); rm.position.set(198, ch + 0.15, -44); rm.castShadow = true; clsRoof.add(rm);
    const rm2 = new THREE.Mesh(new THREE.BoxGeometry(25.4, 0.12, 17.4), new THREE.MeshStandardMaterial({ color: 0xf2e8c8 })); rm2.position.set(198, ch - 0.02, -44); clsRoof.add(rm2); }
  sign('TERMINALE', 'Salle 4', 198, 2.75, -35.85, 2.2, 0.5, 0, '#1f3f7a', '#ffffff');
  // tableau noir, bureau du professeur, pupitres
  box(198, 1.7, -51.85, 8, 1.4, 0.06, M.paint, 0x1f3a2a); box(198, 0.95, -51.8, 8.2, 0.08, 0.15, M.wood, 0x6a4a30);
  W.classBoard = { x: 198, y: 1.7, z: -51.8 };
  box(198, 0.4, -49.6, 2.2, 0.8, 0.9, M.wood, 0x6a4a30, { collide: true });
  W.spots.teacher = { x: 196.2, z: -50.6, h: 0, pose: 'idle' };
  W.seats = [];
  const colsX = [189.6, 193.8, 202.2, 206.4], rowsZ = [-47.0, -44.4, -41.8, -39.2];
  for (const zr of rowsZ) for (const xc of colsX) {
    box(xc, 0.74, zr, 1.7, 0.06, 0.55, M.wood, 0x8a6a4a, { collide: true });
    box(xc, 0.37, zr - 0.25, 1.6, 0.7, 0.04, M.wood, 0x6a4a30);
    box(xc, 0.45, zr + 0.62, 1.7, 0.06, 0.34, M.wood, 0x6a4a30);
    for (const s of [-1, 1]) { box(xc + s * 0.78, 0.22, zr + 0.62, 0.06, 0.44, 0.3, M.wood, 0x5a3a22); W.seats.push({ x: xc + s * 0.42, z: zr + 0.6, h: Math.PI, pose: 'sit' }); }
  }
  // place de Closthène : 2e rangée, côté couloir
  W.spots.classroom = { x: W.seats[5].x, z: W.seats[5].z };
  W.seats[5].player = true;
  W.seats.forEach((st, i) => { W.spots['seat' + i] = st; });
  W.interiors = W.interiors || [];
  W.interiors.push({ x0: 186, x1: 210, z0: -52, z1: -36, roof: clsRoof, name: 'classe' });
  W.spots.directeur = { x: 166.6, z: -22, h: Math.PI / 2, pose: 'idle' };
  W.spots.cityGate = { x: 180, z: -14 };
  [[167.2, -32], [168.8, -32], [207.2, -24], [208.8, -24], [199.2, -24], [200.8, -24], [167.2, -38], [168.8, -38]].forEach(([x, z], i) => { W.spots['cour' + i] = { x, z, h: 0, pose: 'sit' }; });
  place('geg', 'GEG Mfilou', 180, -30, 'school');
  mapRect(146, -64, 214, -12, '#4a6a9a', 'L'); mapRect(186, -52, 210, -36, '#f2e8c8', 'L');

  // ---------------- CENTRE-VILLE : immeubles (x 240 → 305) ----------------
  const facCol = [0xf0e8dc, 0xe2d6c2, 0xcfd8e0, 0xf2e0c8, 0xe8e8e8, 0xd8c8b0];
  let k = 0; const fc = () => facCol[(k++) % facCol.length];
  // Tour Nabemba (repère, ~70 m)
  tower(262, 34, 16, 16, 70, towerB, 0xe8f0ff, { tank: false, cap: 0x9aa4b0, map: '#6a6a9a' });
  box(262, 72.5, 34, 6, 4, 6, M.paint, 0x9aa4b0); cyl(262, 78, 34, 0.25, 0.25, 8, 6, M.metal, 0xcc2222);
  box(262, 82.2, 34, 0.5, 0.5, 0.5, M.lamp, 0xff4040);
  sign('TOUR NABEMBA', 'Centre des affaires', 262, 4, 25.85, 6, 1.0, Math.PI, '#20304a', '#f2c14e');
  plane(246, 10, 280, 25, roadMats.concrete, 0.03, 6, true);
  palm(250, 14, 1.1); palm(274, 14, 1.1); palm(250, 22, 1.0); palm(274, 22, 1.0);
  cyl(262, 0.4, 17.5, 2.4, 2.6, 0.8, 18, M.paint, 0xd8d0c0, { collide: true }); cyl(262, 0.85, 17.5, 2.1, 2.1, 0.12, 18, M.metal, 0x3a8ac0);
  tower(292, 20, 14, 12, 31.5, towerA, fc()); tower(292, 46, 14, 14, 21, towerB, 0xffffff);
  tower(246, 50, 10, 12, 38.5, towerB, 0xdde8ff);
  tower(252, -22, 16, 14, 24.5, towerA, fc()); tower(278, -24, 16, 16, 42, towerB, 0xe0ecff);
  tower(252, -48, 14, 14, 17.5, towerA, fc()); tower(280, -50, 14, 12, 31.5, towerA, fc()); tower(302, -24, 8, 14, 14, towerA, fc());
  sign('HÔTEL', '★★★', 278, 3.4, -15.9, 4, 0.9, 0, '#5a1a2a', '#f2c14e');
  sign('BANQUE', 'Agence Centre-ville', 252, 3.4, -14.9, 5, 0.9, 0, '#1a4a2a', '#ffffff');
  sign('SUPERMARCHÉ', 'Ouvert 7j/7', 292, 3.2, 13.9, 5, 0.9, Math.PI, '#c0302a', '#ffffff');
  mapRect(240, 9, 305, 60, '#5d5a66', 'L'); mapRect(240, -60, 310, -9, '#5d5a66', 'L');
  place('centreVille', 'Centre-ville', 262, 4, 'city');

  // ---------------- ARRÊTS DE BUS ----------------
  busStop(-22, 7.4, false, 'Massina'); reserve(-27, 6.5, -17, 11.5);
  busStop(178, 7.4, false, 'GEG Mfilou'); busStop(178, -7.4, true, 'GEG Mfilou');
  busStop(226, 7.4, false, 'Centre-ville'); busStop(226, -7.4, true, 'Centre-ville');
  busStop(352, 7.4, false, 'Aéroport'); busStop(352, -7.4, true, 'Aéroport');
  W.spots.busMassina = { x: -22, z: 7.6 }; W.spots.busMfilou = { x: 178, z: 7.6 }; W.spots.busMfilouS = { x: 178, z: -7.6 }; W.spots.busVille = { x: 226, z: 7.6 }; W.spots.busVilleS = { x: 226, z: -7.6 };
  W.spots.busAero = { x: 352, z: 7.6 }; W.spots.busAeroS = { x: 352, z: -7.6 }; W.spots.busMassinaS = { x: -16, z: -7.6 };
  // amis qui attendent le bus de 6h30
  for (let i = 0; i < 14; i++) W.spots['arretAmi' + i] = { x: -28.5 + (i >> 1) * 1.5 + (i % 2) * 0.4, z: 7.7 + (i % 2) * 0.9, h: i % 2 ? Math.PI : 0, pose: i % 3 ? 'chat' : 'idle' };
  place('arretMassina', 'Arrêt de bus Massina', -22, 8, 'bus');
  place('arretMfilou', 'Arrêt GEG Mfilou', 178, 8, 'bus');
  place('arretVille', 'Arrêt Centre-ville', 226, 8, 'bus');
  place('arretAero', 'Arrêt Aéroport', 352, 8, 'bus');

  // ---------------- AÉROPORT INTERNATIONAL MAYA-MAYA ----------------
  reserve(312, -88, 482, -9);
  // aérogare x[338,402] z[-30,-14]
  tower(370, -23, 64, 16, 10.5, towerB, 0xeaf2ff, { tank: false, cap: 0xf0f0f0, map: '#9aa8c0' });
  // auvent
  box(370, 5.0, -11.6, 64, 0.3, 5, M.paint, 0xf4f4f4);
  for (let x = 342; x <= 398; x += 8) box(x, 2.5, -9.6, 0.25, 5, 0.25, M.metal, 0xb0b0b0, { collide: true });
  sign('AÉROPORT INTERNATIONAL MAYA-MAYA', 'Brazzaville · Départs · Arrivées', 370, 8.4, -14.9, 16, 2.0, 0, '#0f3a6a', '#ffffff');
  // guichet des billets
  box(360, 0.55, -13.4, 4, 1.1, 0.8, M.wood, 0x5a3a22, { collide: true }); box(360, 1.12, -13.4, 4.1, 0.06, 0.9, M.paint, 0xf2f2f2);
  sign('BILLETS', 'Vols nationaux · internationaux', 360, 2.5, -13.95, 3.4, 0.8, 0, '#d9622b', '#ffffff');
  sign('DÉPARTS', 'Pointe-Noire 09:30 · Oyo 12:00 · Paris 23:45', 380, 2.6, -13.95, 6, 1.0, 0, '#111111', '#f2c14e');
  W.spots.airportDesk = { x: 360, z: -12.1 };
  W.spots.agentAero = { x: 360, z: -14.3, h: 0, pose: 'idle' };
  W.spots.aeroArrivee = { x: 384, z: -11.5 };
  // clôture
  wallLine(314, -10, 338, -10, 2.2, 0.15, M.metal, 0x9a9a9a); wallLine(402, -10, 480, -10, 2.2, 0.15, M.metal, 0x9a9a9a);
  wallLine(314, -86, 314, -10, 2.2, 0.15, M.metal, 0x9a9a9a);
  // tour de contrôle
  cyl(420, 13, -24, 2.2, 2.8, 26, 12, M.plaster, 0xf0f0f0, { collide: true });
  cyl(420, 27.5, -24, 4.2, 3.4, 3.2, 12, M.winDark, 0x2a4058); cyl(420, 29.4, -24, 4.4, 4.4, 0.4, 12, M.paint, 0xf0f0f0);
  box(420, 30.6, -24, 0.3, 2, 0.3, M.metal, 0xcccccc); box(420, 31.7, -24, 0.4, 0.4, 0.4, M.lamp, 0xff4040);
  // tarmac + piste + taxiway
  plane(330, -56, 470, -32, roadMats.concrete, 0.022, 10, true);
  plane(318, -82, 478, -62, roadMats.asphalt, 0.024, 12, true);
  plane(332, -62, 340, -56, roadMats.asphalt, 0.024, 6, false);
  for (let x = 326; x < 474; x += 12) box(x, 0.04, -72, 6, 0.02, 0.4, M.paint, 0xffffff);
  for (const z of [-80.8, -63.2]) box(398, 0.04, z, 158, 0.02, 0.25, M.paint, 0xffffff);
  for (let i = 0; i < 6; i++) { box(321, 0.04, -79 + i * 1.3, 3, 0.02, 0.6, M.paint, 0xffffff); box(475, 0.04, -79 + i * 1.3, 3, 0.02, 0.6, M.paint, 0xffffff); }
  W.airport = { apron: { x: 372, z: -44 }, runZ: -72, runX0: 326, runX1: 474 };
  mapRect(318, -82, 478, -62, '#3a3a3a', 'r'); mapRect(330, -56, 470, -32, '#aaa49a', 'L'); mapRect(338, -30, 402, -14, '#9aa8c0', 'L');
  place('aeroport', 'Aéroport Maya-Maya', 370, -12, 'airport');
  // parking + hôtel au nord
  plane(338, 10, 402, 34, roadMats.asphalt, 0.022, 8, true);
  for (let x = 342; x < 400; x += 4) box(x, 0.04, 22, 0.12, 0.02, 4.5, M.paint, 0xffffff);
  tower(440, 30, 22, 16, 28, towerA, 0xf2e6d0); sign('HÔTEL MAYA', '★★★★', 440, 3.6, 21.9, 5, 0.9, Math.PI, '#1a1a3a', '#f2c14e');
  tower(305, 32, 12, 12, 14, towerA, fc());
  mapRect(338, 10, 402, 34, '#4a4846', 'L');
  // fin de la route : barrière de travaux
  for (let z = -4; z <= 4; z += 2) { box(479, 0.5, z, 0.4, 1.0, 1.6, M.paint, z % 4 === 0 ? 0xd02020 : 0xf4f4f4, { collide: true }); }
  sign('ROUTE DE KINTÉLÉ', 'Fermée : travaux', 476, 2.4, 6.8, 3.6, 0.9, -Math.PI / 2, '#d9622b', '#ffffff');

  // ceinture verte autour de l'extension
  for (let x = 132; x < 490; x += 9) { mango(x + Math.random() * 3, 66 + Math.random() * 6, 1.4 + Math.random() * 0.6); mango(x + Math.random() * 3, -94 - Math.random() * 6, 1.4 + Math.random() * 0.6); }
  for (let z = -90; z < 70; z += 9) mango(488 + Math.random() * 4, z, 1.5 + Math.random() * 0.5);
}

// avion procédural (sert à l'ambiance et aux voyages)
export function buildPlane() {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.4, metalness: 0.2 });
  const green = new THREE.MeshStandardMaterial({ color: 0x1f9a4a, roughness: 0.5 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a2430, roughness: 0.2, metalness: 0.6 });
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(1.9, 1.9, 26, 16), white, 0, 3.2, 0, Math.PI / 2);
  add(new THREE.SphereGeometry(1.9, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), white, 0, 3.2, 13, Math.PI / 2);
  add(new THREE.ConeGeometry(1.9, 5, 16), white, 0, 3.6, -15.5, -Math.PI / 2);
  add(new THREE.BoxGeometry(0.1, 0.5, 24), green, 1.88, 3.0, 0); add(new THREE.BoxGeometry(0.1, 0.5, 24), green, -1.88, 3.0, 0);
  add(new THREE.BoxGeometry(0.1, 0.25, 24), yellow, 1.9, 2.62, 0); add(new THREE.BoxGeometry(0.1, 0.25, 24), yellow, -1.9, 2.62, 0);
  add(new THREE.BoxGeometry(3.2, 0.6, 0.1), dark, 0, 4.1, 14.4, -0.4);
  add(new THREE.BoxGeometry(30, 0.35, 4.2), white, 0, 2.6, 1);
  add(new THREE.BoxGeometry(10, 0.25, 2.4), white, 0, 3.8, -15.5);
  add(new THREE.BoxGeometry(0.3, 5, 3.4), green, 0, 6.2, -15.8, -0.3);
  for (const x of [-6.5, 6.5]) add(new THREE.CylinderGeometry(0.85, 0.85, 3.2, 12), white, x, 1.7, 2.5, Math.PI / 2);
  for (const [x, z] of [[0, 10], [-2.4, 0], [2.4, 0]]) add(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 10), dark, x, 0.45, z, 0, 0, Math.PI / 2);
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.06, 0.4, 0.5), dark, s * 1.88, 3.7, -9 + i * 1.7);
  return g;
}
