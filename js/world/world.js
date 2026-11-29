// Construction du quartier de Massina (Brazzaville) — zone jouable de la Phase 1.
// Axes : X = est/ouest, Z = sud/nord (sur la carte, -Z est en haut). Unité = mètre.
import * as THREE from 'three';
import { Batcher, boxGeo } from './batcher.js';
import { signTexture } from './textures.js';
import { buildCity } from './citybuild.js';

const WALL_COLORS = [0xe8d3a8, 0xd9b98c, 0xf0e6d6, 0x9fc3d6, 0xe7b7a3, 0xc9d7b4, 0xf2d675, 0xd8a77a, 0xbfb6e0, 0xeeeeee];
const ROOF_COLORS = [0xb0aaa0, 0x9a6a4a, 0xa65a3a, 0x8c8780, 0x7b5a46, 0x5f7a8a, 0xa0302a];
const DOOR_COLORS = [0x2f5d8a, 0x3c6e3a, 0x8a2d2d, 0x333333, 0x6a4a8a, 0x1f6a6a];
const LEAF = [0x3d6b22, 0x4f7d2a, 0x2f5a1c, 0x5d8a2e, 0x46732a];

export function buildWorld(scene, T, quality = 'medium') {
  const root = new THREE.Group(); root.name = 'world'; scene.add(root);
  const W = {
    root, colliders: [], grid: new Map(), cell: 8,
    places: {}, spots: {}, mapRects: [], roads: [], mapLabels: [],
    nav: { nodes: [], edges: [] }, interiorLights: [], lampMats: [], windowLit: null,
    bounds: { minX: -128, maxX: 482, minZ: -88, maxZ: 122 },
    dynamic: {},
  };
  const B = new Batcher();
  const M = {
    plaster: new THREE.MeshStandardMaterial({ map: T.plaster, vertexColors: true, roughness: 0.95 }),
    block: new THREE.MeshStandardMaterial({ map: T.block, vertexColors: true, roughness: 0.95 }),
    tin: new THREE.MeshStandardMaterial({ map: T.tin, vertexColors: true, roughness: 0.55, metalness: 0.35, side: THREE.DoubleSide }),
    wood: new THREE.MeshStandardMaterial({ map: T.wood, vertexColors: true, roughness: 0.85 }),
    paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.6 }),
    leaf: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }),
    leaf2: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }),
    tiles: new THREE.MeshStandardMaterial({ map: T.tiles, vertexColors: true, roughness: 0.6 }),
    wax: new THREE.MeshStandardMaterial({ map: T.wax, vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }),
    winDark: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.5, color: 0x666666 }),
    winLit: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, emissive: 0xffb45a, emissiveIntensity: 0 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xfff2d0, emissive: 0xffd08a, emissiveIntensity: 0 }),
  };
  M.lamp.userData.noCast = true; M.winLit.userData.noCast = true; M.winDark.userData.noCast = true;
  W.windowLit = M.winLit; W.lampMats.push(M.lamp); W.M = M;

  // ---------- helpers ----------
  const col = (minX, maxX, minZ, maxZ, h = 3, tag = '') => {
    const c = { minX, maxX, minZ, maxZ, h, tag };
    W.colliders.push(c);
    const s = W.cell;
    for (let gx = Math.floor(minX / s); gx <= Math.floor(maxX / s); gx++)
      for (let gz = Math.floor(minZ / s); gz <= Math.floor(maxZ / s); gz++) {
        const k = gx + ',' + gz; if (!W.grid.has(k)) W.grid.set(k, []); W.grid.get(k).push(c);
      }
    return c;
  };
  const box = (x, y, z, w, h, d, mat, color = 0xffffff, o = {}) => {
    B.add(boxGeo(w, h, d, o.uv ?? (mat === M.plaster ? 0 : mat.map ? 0.5 : 0)), mat, x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, color);
    if (o.collide) col(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h / 2);
  };
  const cyl = (x, y, z, rt, rb, h, seg, mat, color, o = {}) => {
    B.add(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, color);
    if (o.collide) col(x - rb, x + rb, z - rb, z + rb, y + h / 2);
  };
  const mapRect = (x0, z0, x1, z1, color, kind = 'b') => W.mapRects.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), color, kind });
  const place = (key, name, x, z, type) => { W.places[key] = { key, name, x, z, type }; };

  // Mur aligné sur un axe, avec ouvertures (portes) et fenêtres
  const wallLine = (x0, z0, x1, z1, h, t, mat, color, gaps = [], o = {}) => {
    const alongX = z0 === z1;
    const a0 = alongX ? Math.min(x0, x1) : Math.min(z0, z1), a1 = alongX ? Math.max(x0, x1) : Math.max(z0, z1);
    const fixed = alongX ? z0 : x0;
    const doorH = o.doorH ?? 2.15;
    const items = [...gaps.map((g) => ({ a: g[0], b: g[1], win: false })), ...(o.wins || []).map((g) => ({ a: g[0], b: g[1], win: true }))].sort((p, q) => p.a - q.a);
    const seg = (a, b, y0, y1, collide) => {
      if (b - a < 0.01 || y1 - y0 < 0.01) return;
      const c = (a + b) / 2, L = b - a, hh = y1 - y0;
      if (alongX) box(c, y0 + hh / 2, fixed, L, hh, t, mat, color, { collide });
      else box(fixed, y0 + hh / 2, c, t, hh, L, mat, color, { collide });
    };
    let cur = a0;
    for (const it of items) {
      seg(cur, it.a, 0, h, o.collide !== false);
      if (it.win) {
        seg(it.a, it.b, 0, 1.0, o.collide !== false); seg(it.a, it.b, 2.0, h, false);
        // grille de fenêtre
        const c = (it.a + it.b) / 2, L = it.b - it.a;
        for (let i = 1; i < 5; i++) {
          const p = it.a + (L * i) / 5;
          if (alongX) box(p, 1.5, fixed, 0.04, 1.0, 0.05, M.metal, 0x2a2a2a); else box(fixed, 1.5, p, 0.05, 1.0, 0.04, M.metal, 0x2a2a2a);
        }
        if (alongX) box(c, 1.5, fixed, L, 1.0, 0.02, M.winDark, 0x223040); else box(fixed, 1.5, c, 0.02, 1.0, L, M.winDark, 0x223040);
      } else if (o.lintel !== false) seg(it.a, it.b, doorH, h, false);
      cur = it.b;
    }
    seg(cur, a1, 0, h, o.collide !== false);
  };

  // Toit à deux pentes (tôle) — retourne la liste de géométries si on veut un groupe séparé
  const roofPitched = (cx, cz, w, d, h, color, target = null) => {
    const along = w >= d; // faîtage selon X si plus large
    const half = (along ? d : w) / 2 + 0.45, len = (along ? w : d) + 0.9, a = 0.3;
    const L = half / Math.cos(a), rise = Math.tan(a) * half;
    const add = (geo, x, y, z, rx, ry, rz, c) => {
      if (target) { const m = new THREE.Mesh(geo, target.mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.receiveShadow = true; target.group.add(m); }
      else B.add(geo, M.tin, x, y, z, rx, ry, rz, c);
    };
    if (along) {
      add(boxGeo(len, 0.06, L, 0.5), cx, h + rise / 2, cz - half / 2, -a, 0, 0, color);
      add(boxGeo(len, 0.06, L, 0.5), cx, h + rise / 2, cz + half / 2, a, 0, 0, color);
    } else {
      add(boxGeo(L, 0.06, len, 0.5), cx - half / 2, h + rise / 2, cz, 0, 0, a, color);
      add(boxGeo(L, 0.06, len, 0.5), cx + half / 2, h + rise / 2, cz, 0, 0, -a, color);
    }
    // pignons
    const shape = new THREE.Shape(); const hw = half - 0.45;
    shape.moveTo(-hw, 0); shape.lineTo(hw, 0); shape.lineTo(0, Math.tan(a) * hw); shape.closePath();
    const gab = new THREE.ExtrudeGeometry(shape, { depth: 0.15, bevelEnabled: false });
    const gc = 0xd9c7a8;
    if (along) {
      B.add(gab, M.plaster, cx - w / 2 + 0.02, h, cz, 0, Math.PI / 2, 0, gc);
      B.add(gab, M.plaster, cx + w / 2 - 0.17, h, cz, 0, Math.PI / 2, 0, gc);
    } else {
      B.add(gab, M.plaster, cx, h, cz - d / 2 + 0.02, 0, 0, 0, gc);
      B.add(gab, M.plaster, cx, h, cz + d / 2 - 0.17, 0, 0, 0, gc);
    }
  };
  const roofFlatSlope = (cx, cz, w, d, h, color, dir = 1) => {
    B.add(boxGeo(w + 0.8, 0.06, d + 0.8, 0.5), M.tin, cx, h + 0.25, cz, 0.1 * dir, 0, 0, color);
  };

  // Maison simple non visitable (corps plein + portes/fenêtres en relief)
  const simpleHouse = (cx, cz, w, d, face, rnd, o = {}) => {
    const h = o.h ?? (2.8 + rnd() * 0.5);
    const wc = o.wall ?? WALL_COLORS[(rnd() * WALL_COLORS.length) | 0];
    box(cx, h / 2, cz, w, h, d, M.plaster, wc, { collide: true, uv: 0 });
    // soubassement
    box(cx, 0.25, cz, w + 0.06, 0.5, d + 0.06, M.paint, 0x7a4a30);
    const dc = DOOR_COLORS[(rnd() * DOOR_COLORS.length) | 0];
    const faces = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
    const addOn = (fx, fz, offset, ww, hh, y, mat, c, dz = 0.06) => {
      if (fz !== 0) box(cx + offset, y, cz + fz * (d / 2 + dz / 2), ww, hh, dz, mat, c);
      else box(cx + fx * (w / 2 + dz / 2), y, cz + offset, dz, hh, ww, mat, c);
    };
    for (const [k, [fx, fz]] of Object.entries(faces)) {
      const span = fz !== 0 ? w : d;
      const n = Math.max(1, Math.floor((span - 1) / 3));
      for (let i = 0; i < n; i++) {
        const off = -span / 2 + (span / n) * (i + 0.5);
        if (k === face && i === Math.floor(n / 2)) { addOn(fx, fz, off, 1.0, 2.1, 1.05, M.metal, dc, 0.08); continue; }
        const lit = rnd() < 0.35;
        addOn(fx, fz, off, 1.1, 1.0, 1.6, lit ? M.winLit : M.winDark, lit ? 0x8a6a40 : 0x26323e, 0.05);
        addOn(fx, fz, off, 1.25, 0.08, 1.06, M.paint, 0xd8d0c0, 0.1);
      }
    }
    if (o.roof === 'flat') { box(cx, h + 0.15, cz, w + 0.3, 0.3, d + 0.3, M.plaster, 0xcfc6b8); }
    else if (rnd() < 0.55) roofPitched(cx, cz, w, d, h, ROOF_COLORS[(rnd() * ROOF_COLORS.length) | 0]);
    else roofFlatSlope(cx, cz, w, d, h, ROOF_COLORS[(rnd() * ROOF_COLORS.length) | 0], rnd() < 0.5 ? 1 : -1);
    // citerne noire sur certains toits
    if (rnd() < 0.18) cyl(cx + w / 4, h + 1.0, cz, 0.55, 0.55, 1.1, 10, M.paint, 0x1d1d1f);
    mapRect(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, '#8a7a6a');
    return h;
  };

  // Arbres
  const mango = (x, z, s = 1, rnd = Math.random) => {
    cyl(x, 1.2 * s, z, 0.18 * s, 0.3 * s, 2.4 * s, 7, M.wood, 0x6b4a32, { collide: false });
    col(x - 0.35 * s, x + 0.35 * s, z - 0.35 * s, z + 0.35 * s, 2.5);
    const n = 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd(), r = 1.1 * s;
      B.add(new THREE.IcosahedronGeometry((1.4 + rnd() * 0.6) * s, 1), M.leaf, x + Math.cos(a) * r, (3.2 + rnd() * 0.8) * s, z + Math.sin(a) * r, rnd(), rnd(), 0, LEAF[(rnd() * LEAF.length) | 0]);
    }
    B.add(new THREE.IcosahedronGeometry(1.9 * s, 1), M.leaf, x, 4.3 * s, z, 0, rnd(), 0, LEAF[(rnd() * LEAF.length) | 0]);
    mapRect(x - 2.2 * s, z - 2.2 * s, x + 2.2 * s, z + 2.2 * s, '#3f6a2a', 't');
  };
  const palm = (x, z, s = 1, rnd = Math.random) => {
    const lean = (rnd() - 0.5) * 0.25, la = rnd() * Math.PI * 2;
    let px = x, pz = z, py = 0;
    for (let i = 0; i < 6; i++) {
      const hseg = 1.25 * s; const nx = px + Math.cos(la) * lean * hseg * i * 0.25, nz = pz + Math.sin(la) * lean * hseg * i * 0.25;
      cyl(nx, py + hseg / 2, nz, 0.17 * s, 0.21 * s, hseg, 7, M.wood, 0x8a7458);
      px = nx; pz = nz; py += hseg;
    }
    col(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 3);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      B.add(boxGeo(0.55 * s, 0.03, 3.0 * s, 0), M.leaf2, px + Math.cos(a) * 1.3 * s, py - 0.25, pz + Math.sin(a) * 1.3 * s, 0.5, -a + Math.PI / 2, 0, LEAF[i % LEAF.length]);
    }
    B.add(new THREE.SphereGeometry(0.35 * s, 6, 5), M.leaf, px, py, pz, 0, 0, 0, 0x5a4a20);
    mapRect(x - 1.6, z - 1.6, x + 1.6, z + 1.6, '#4a7a30', 't');
  };
  const banana = (x, z, rnd = Math.random) => {
    cyl(x, 0.8, z, 0.12, 0.16, 1.6, 6, M.leaf, 0x5f7a2a);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + rnd();
      B.add(boxGeo(0.6, 0.02, 2.0, 0), M.leaf2, x + Math.cos(a) * 0.8, 1.8, z + Math.sin(a) * 0.8, 0.7, -a + Math.PI / 2, 0, 0x6f9a32); }
  };
  const bush = (x, z, s = 1) => B.add(new THREE.IcosahedronGeometry(0.7 * s, 0), M.leaf, x, 0.45 * s, z, 0, Math.random() * 3, 0, LEAF[(Math.random() * LEAF.length) | 0]);
  const chair = (x, z, ry, c = 0xf2f2f2) => {
    box(x, 0.45, z, 0.46, 0.05, 0.46, M.paint, c, { ry });
    const dx = Math.sin(ry) * -0.22, dz = Math.cos(ry) * -0.22;
    box(x + dx, 0.75, z + dz, 0.46, 0.55, 0.05, M.paint, c, { ry });
    for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) box(x + a, 0.22, z + b, 0.04, 0.45, 0.04, M.paint, c);
  };
  const table = (x, z, w = 1.2, d = 0.8, c = 0x8a6a4a, h = 0.75) => {
    box(x, h, z, w, 0.06, d, M.wood, c, { collide: true });
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(x + a * (w / 2 - 0.06), h / 2, z + b * (d / 2 - 0.06), 0.06, h, 0.06, M.wood, c);
  };
  const parasol = (x, z, c) => {
    cyl(x, 1.2, z, 0.03, 0.03, 2.4, 5, M.metal, 0x888888);
    B.add(new THREE.ConeGeometry(1.6, 0.6, 8, 1, true), M.wax, x, 2.45, z, 0, 0, 0, c);
  };
  const drum = (x, z, c = 0x2a5aa0) => cyl(x, 0.45, z, 0.3, 0.3, 0.9, 10, M.metal, c, { collide: true });
  const tire = (x, z, y = 0.12, rx = Math.PI / 2) => B.add(new THREE.TorusGeometry(0.32, 0.11, 6, 12), M.paint, x, y, z, rx, 0, 0, 0x1b1b1b);
  const sign = (text, sub, x, y, z, w, h, ry, bg, fg) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: signTexture(text, sub, bg, fg), roughness: 0.6 }));
    m.position.set(x, y, z); m.rotation.y = ry; root.add(m);
    return m;
  };

  // Sol et routes
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1500, 900), new THREE.MeshStandardMaterial({ map: T.ground, roughness: 1 }));
  T.ground.repeat.set(150, 90); ground.position.set(170, 0, 17);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
  const roadMats = {
    asphalt: new THREE.MeshStandardMaterial({ map: T.asphalt, roughness: 0.85 }),
    dirt: new THREE.MeshStandardMaterial({ map: T.dirt, roughness: 1 }),
    grass: new THREE.MeshStandardMaterial({ map: T.grass, roughness: 1 }),
    concrete: new THREE.MeshStandardMaterial({ map: T.tiles, roughness: 0.9, color: 0xbbb2a6 }),
  };
  W.roadMats = roadMats;
  const plane = (x0, z0, x1, z1, mat, y, tile = 10, alongX = true) => {
    const w = x1 - x0, d = z1 - z0;
    const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 0; i < uv.count; i++) {
      const px = pos.getX(i) + w / 2, pz = pos.getZ(i) + d / 2;
      if (alongX) uv.setXY(i, px / tile, pz / d); else uv.setXY(i, px / w, pz / tile);
    }
    const m = new THREE.Mesh(g, mat); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; root.add(m); return m;
  };
  const road = (x0, z0, x1, z1, kind) => {
    const alongX = (x1 - x0) > (z1 - z0);
    if (kind === 'asphalt') plane(x0, z0, x1, z1, roadMats.asphalt, 0.03, 10, true);
    else plane(x0, z0, x1, z1, roadMats.dirt, 0.02 + Math.random() * 0.004, 10, alongX);
    W.roads.push({ x0, z0, x1, z1, kind });
    mapRect(x0, z0, x1, z1, kind === 'asphalt' ? '#4a4846' : '#c27a4c', 'r');
  };
  // Avenue principale (goudronnée)
  road(-160, -5, 490, 5, 'asphalt');
  // accotements sableux
  plane(-160, 5, 490, 6.5, roadMats.dirt, 0.015, 10, true); plane(-160, -6.5, 490, -5, roadMats.dirt, 0.015, 10, true);
  // Rues en terre
  road(-63, 5, -57, 115, 'dirt'); road(-3, 5, 3, 115, 'dirt'); road(57, 5, 63, 115, 'dirt');
  road(-63, 57, 63, 63, 'dirt'); road(-63, 109, 63, 115, 'dirt');
  road(-3, -78, 3, -5, 'dirt'); road(-63, -63, 103, -57, 'dirt'); road(-63, -63, -57, -5, 'dirt'); road(97, -63, 103, -5, 'dirt');
  // Caniveaux le long de l'avenue
  for (const z of [-5.3, 5.3]) box(165, 0.06, z, 650, 0.12, 0.6, M.paint, 0x5e5a52);

  // Zones réservées (pas de maisons générées)
  const reserved = [];
  const reserve = (x0, z0, x1, z1) => reserved.push({ x0, z0, x1, z1 });

  // =========================================================
  // MAISON FAMILIALE (visitable) — parcelle x[6,30] z[19,42]
  // =========================================================
  reserve(5, 18, 31, 43);
  const HW = 0xe3c07a;
  wallLine(6, 19, 30, 19, 1.9, 0.22, M.block, 0xffffff, [], { collide: true });
  wallLine(6, 42, 30, 42, 1.9, 0.22, M.block, 0xffffff);
  wallLine(30, 19, 30, 42, 1.9, 0.22, M.block, 0xffffff);
  wallLine(6, 19, 6, 42, 1.9, 0.22, M.block, 0xffffff, [[27.4, 31.0]], { lintel: false });
  // portail métallique ouvert
  box(6.8, 1.0, 26.8, 1.5, 1.9, 0.08, M.metal, 0x2f5d8a, { ry: 0.9 });
  box(6.8, 1.0, 31.6, 1.5, 1.9, 0.08, M.metal, 0x2f5d8a, { ry: -0.9 });
  // sol de la cour (terre battue claire) + dalle
  plane(6.1, 19.1, 29.9, 41.9, roadMats.dirt, 0.025, 6, true);
  // murs de la maison x[12,26] z[24,35] h=3
  const H = 3.0, t = 0.2;
  wallLine(12, 24, 26, 24, H, t, M.plaster, HW, [], { wins: [[15.6, 17.0], [22.6, 24.0]] });
  wallLine(12, 35, 26, 35, H, t, M.plaster, HW, [[14.0, 15.2]], { wins: [[18.5, 19.9], [22.6, 24.0]] });
  wallLine(26, 24, 26, 35, H, t, M.plaster, HW, [], { wins: [[26.4, 27.8], [31.5, 32.9]] });
  wallLine(12, 24, 12, 35, H, t, M.plaster, HW, [[28.8, 30.2]], { wins: [[25.4, 26.8], [32.2, 33.6]] });
  // cloisons intérieures
  wallLine(20, 24, 20, 35, H, 0.14, M.plaster, 0xa9c7d9, [[25.4, 26.6], [32.8, 34.0]]);
  wallLine(20, 29.5, 26, 29.5, H, 0.14, M.plaster, 0xa9c7d9);
  // marche + porte d'entrée
  box(11.4, 0.08, 29.5, 1.2, 0.16, 2.0, M.paint, 0x9a8f80);
  box(11.85, 1.08, 30.55, 0.06, 2.1, 0.7, M.metal, 0x2f5d8a, { ry: 0 });
  // sol intérieur
  plane(12.1, 24.1, 25.9, 34.9, M.tiles.clone(), 0.04, 3, true);
  // toit (groupe séparé pour pouvoir le masquer à l'intérieur)
  const famRoof = new THREE.Group(); root.add(famRoof);
  roofPitched(19, 29.5, 14, 11, H, 0x9a6a4a, { group: famRoof, mat: M.tin });
  W.house = { x0: 12, x1: 26, z0: 24, z1: 35, roof: famRoof, light: null, name: 'maison' };
  W.interiors = W.interiors || []; W.interiors.push(W.house);
  // mobilier — chambre de Closthène (NE) x[20,26] z[24,29.5]
  box(24.3, 0.25, 25.6, 1.0, 0.3, 2.0, M.wood, 0x6a4a30, { collide: true });          // cadre lit
  box(24.3, 0.48, 25.6, 0.95, 0.18, 1.95, M.wax, 0x6f8fc0);                          // matelas
  box(24.3, 0.62, 24.85, 0.7, 0.12, 0.35, M.paint, 0xf0f0f0);                         // oreiller
  box(21.0, 1.0, 24.45, 1.6, 2.0, 0.6, M.wood, 0x5a3a22, { collide: true });          // armoire
  box(21.0, 1.0, 24.77, 0.02, 1.9, 0.02, M.paint, 0x222222);
  box(25.6, 1.4, 27.6, 0.05, 0.9, 0.7, M.paint, 0x2a2a2a);                            // poster
  table(22.2, 28.6, 0.9, 0.55, 0x7a5a3a);                                              // petit bureau
  // salon x[12,20]
  table(16.2, 30.2, 1.6, 0.9, 0x7a5232);
  chair(15.2, 31.2, Math.PI, 0xd23c3c); chair(17.2, 31.2, Math.PI, 0xd23c3c); chair(16.2, 29.2, 0, 0xf2f2f2);
  chair(15.2, 29.2, 0, 0xf2f2f2); chair(17.2, 29.2, 0, 0xd23c3c);
  // matelas de Clorene (salon, côté sud)
  box(17.4, 0.12, 34.1, 1.9, 0.2, 0.9, M.wax, 0x9a5ac0);
  box(13.0, 0.4, 26.5, 0.9, 0.8, 2.4, M.wax, 0x8a3a2a, { collide: true });             // canapé
  box(13.0, 0.75, 26.5, 0.3, 0.7, 2.4, M.wax, 0x7a3222);
  box(18.9, 0.35, 25.0, 1.2, 0.7, 0.5, M.wood, 0x4a3020, { collide: true });          // meuble TV
  box(18.9, 1.0, 25.0, 0.9, 0.55, 0.08, M.paint, 0x111111);                           // TV
  W.tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.48), new THREE.MeshBasicMaterial({ color: 0x0a0a0a }));
  W.tvScreen.position.set(18.9, 1.0, 25.05); root.add(W.tvScreen);
  // enceintes Bluetooth de part et d'autre de la télé + poste radio de Maman (cuisine de la cour)
  for (const sx of [17.95, 19.85]) { box(sx, 0.45, 25.1, 0.32, 0.9, 0.3, M.paint, 0x161616, { collide: true }); box(sx, 0.62, 25.26, 0.2, 0.2, 0.02, M.metal, 0x3a3a3a); box(sx, 0.3, 25.26, 0.14, 0.14, 0.02, M.metal, 0x3a3a3a); }
  W.spots.speakers = { x: 17.6, z: 26.0 };
  box(15.45, 0.93, 39.75, 0.36, 0.2, 0.14, M.paint, 0x5a2a1a); box(15.45, 1.1, 39.75, 0.02, 0.18, 0.02, M.metal, 0x999999);
  W.spots.radioMaman = { x: 15.6, z: 39.0 };
  box(14.0, 0.45, 33.9, 0.6, 0.9, 0.6, M.paint, 0x2a5aa0, { collide: true });         // jarre d'eau (fût)
  // chambre parents x[20,26] z[29.5,35]
  box(24.0, 0.25, 33.0, 1.6, 0.3, 2.0, M.wood, 0x6a4a30, { collide: true });
  box(24.0, 0.48, 33.0, 1.55, 0.18, 1.95, M.wax, 0xc08a3a);
  box(21.0, 1.0, 34.5, 1.4, 2.0, 0.55, M.wood, 0x5a3a22, { collide: true });
  // lumière intérieure
  const hl = new THREE.PointLight(0xffc98a, 0, 14, 1.6); hl.position.set(18.5, 2.7, 29.5); root.add(hl);
  W.house.light = hl; W.interiorLights.push(hl);
  box(18.5, 2.85, 29.5, 0.15, 0.15, 0.15, M.lamp, 0xffffff);
  // cour : cuisine extérieure (abri en tôle) x[12,16] z[36.5,40]
  for (const [px, pz] of [[12.3, 36.8], [15.8, 36.8], [12.3, 40.2], [15.8, 40.2]]) box(px, 1.1, pz, 0.1, 2.2, 0.1, M.wood, 0x6a4a30);
  B.add(boxGeo(4.4, 0.05, 4.2, 0.5), M.tin, 14.05, 2.3, 38.5, 0.08, 0, 0, 0x8a6a50);
  cyl(13.6, 0.25, 38.4, 0.28, 0.2, 0.5, 8, M.metal, 0x3a3a3a, { collide: true });     // mbabula (brasero)
  cyl(13.6, 0.62, 38.4, 0.3, 0.26, 0.34, 10, M.metal, 0x9a9a9a);                     // marmite
  table(15.0, 39.5, 1.0, 0.6, 0x7a5a3a);
  for (let i = 0; i < 4; i++) cyl(14.6 + i * 0.25, 0.85, 39.5, 0.1, 0.08, 0.1, 8, M.paint, [0xe0e0e0, 0x2a7ad0, 0xd04a2a, 0xe0c040][i]);
  W.spots.maman = { x: 14.4, z: 37.6, h: -Math.PI / 2 - 0.5, pose: 'cook' };
  W.spots.kitchen = { x: 13.6, z: 37.5 };
  // chaise de Papa + manguier
  chair(9.2, 36.6, Math.PI / 2, 0xf2f2f2);
  W.spots.papa = { x: 9.2, z: 36.6, h: Math.PI / 2, pose: 'sit' };
  mango(8.6, 39.8, 1.1);
  table(10.4, 36.6, 0.6, 0.6, 0xf2f2f2, 0.55);
  // douche extérieure x[27,29.6] z[37,40.6]
  wallLine(27.0, 37.0, 29.7, 37.0, 1.9, 0.08, M.tin, 0x8a8a8a); wallLine(29.7, 37.0, 29.7, 40.6, 1.9, 0.08, M.tin, 0x8a8a8a);
  wallLine(27.0, 40.6, 29.7, 40.6, 1.9, 0.08, M.tin, 0x8a8a8a); wallLine(27.0, 38.6, 27.0, 40.6, 1.9, 0.08, M.tin, 0x8a8a8a);
  cyl(28.8, 0.2, 39.6, 0.25, 0.2, 0.4, 10, M.paint, 0x2f80d0);
  W.spots.shower = { x: 28.3, z: 38.2 };
  // corde à linge avec pagnes
  box(14, 1.1, 21.2, 0.08, 2.2, 0.08, M.wood, 0x6a4a30); box(24, 1.1, 21.2, 0.08, 2.2, 0.08, M.wood, 0x6a4a30);
  box(19, 2.1, 21.2, 10, 0.02, 0.02, M.paint, 0x222222);
  [0xd04a2a, 0x2a7ad0, 0xe0b030, 0x3aa060, 0xffffff].forEach((c, i) => box(15.2 + i * 1.8, 1.6, 21.2, 1.2, 1.0, 0.02, M.wax, c));
  // bidons, seaux
  drum(28.8, 20.4, 0x2a5aa0); drum(28.8, 21.2, 0xa02a2a);
  W.spots.junior = { x: 10.6, z: 21.6, h: Math.PI, pose: 'idle' };
  W.spots.grace = { x: 16.2, z: 29.2, h: 0, pose: 'study' };
  W.spots.bed = { x: 24.3, z: 25.6 };
  W.spots.wardrobe = { x: 21.0, z: 25.4 };
  W.spots.waterJar = { x: 14.0, z: 33.2 };
  W.spots.studyDesk = { x: 22.2, z: 28.0 };
  W.spots.tv = { x: 18.9, z: 26.2 };
  W.spots.parentsBed = { x: 24.0, z: 33.0 };
  W.spots.houseDoor = { x: 11.0, z: 29.5 };
  W.spots.motoHome = { x: 9.5, z: 22.5, h: Math.PI / 2 };
  place('maison', 'Maison familiale', 18, 30, 'home');
  mapRect(12, 24, 26, 35, '#e3c07a', 'L');

  // =========================================================
  // COMMERCES LE LONG DE L'AVENUE (côté nord, façade vers z=5)
  // =========================================================
  const shop = (key, name, sub, x0, x1, opts = {}) => {
    const zf = 10, zb = opts.zb ?? 16, h = opts.h ?? 3.6;
    reserve(x0 - 1, 6, x1 + 1, zb + 1);
    const cx = (x0 + x1) / 2, w = x1 - x0;
    box(cx, h / 2, (zf + zb) / 2, w, h, zb - zf, M.plaster, opts.wall ?? 0xf0e6d6, { collide: true, uv: 0 });
    box(cx, 0.25, (zf + zb) / 2, w + 0.06, 0.5, zb - zf + 0.06, M.paint, 0x7a4a30);
    // vitrine sombre (intérieur visible) + étagères colorées
    box(cx, 1.6, zf - 0.03, w - 1.2, 2.4, 0.05, M.winDark, 0x2a2220);
    for (let i = 0; i < Math.floor(w - 2); i++) for (let j = 0; j < 3; j++)
      box(x0 + 1.4 + i, 0.9 + j * 0.65, zf - 0.08, 0.7, 0.4, 0.08, M.paint, [0xe04a2a, 0x2a8ae0, 0xf0c030, 0x3ab060, 0xffffff][(i + j * 2) % 5]);
    // comptoir
    if (!opts.noCounter) box(cx, 0.5, 8.6, Math.min(w - 2, 6), 1.0, 0.6, M.wood, opts.counter ?? 0x6a4a2a, { collide: true });
    // auvent
    B.add(boxGeo(w + 0.6, 0.05, 3.4, 0.5), M.tin, cx, 2.85, 8.5, -0.1, 0, 0, opts.roof ?? 0x9a9a9a);
    box(x0 + 0.4, 1.4, 7.0, 0.1, 2.8, 0.1, M.wood, 0x5a3a22); box(x1 - 0.4, 1.4, 7.0, 0.1, 2.8, 0.1, M.wood, 0x5a3a22);
    roofFlatSlope(cx, (zf + zb) / 2, w, zb - zf, h, opts.roof ?? 0x9a9a9a, -1);
    sign(name, sub, cx, h - 0.35, zf - 0.08, Math.min(w - 0.6, 7), 1.0, Math.PI, opts.bg, opts.fg);
    mapRect(x0, zf, x1, zb, '#d9622b', 'L');
    place(key, name, cx, 7.4, 'shop');
    W.spots[key] = { x: cx, z: 7.4 };
    W.spots[key + 'Vendor'] = { x: cx + (opts.vx ?? 0), z: 9.35, h: Math.PI, pose: 'idle' };
  };
  shop('boutique', 'ALIMENTATION CHEZ YA MADO', 'Pain · Eau · Sardines · Crédit', -22, -10, { bg: '#b3261e', wall: 0xf2d675 });
  shop('friperie', 'LA SAPE — FRIPERIE', 'Habits · Chaussures · Accessoires', -46, -34, { bg: '#1f3f7a', wall: 0xbfb6e0 });
  shop('coiffeur', 'SALON BEL HOMME', 'Coiffure hommes', -55.5, -48, { bg: '#111111', wall: 0x9fc3d6 });
  shop('nganda', 'NGANDA LE BON COIN', 'Boissons · Brochettes', 34, 48, { bg: '#1e6b3a', wall: 0xe7b7a3, noCounter: true });
  shop('pharmacie', 'PHARMACIE DU PEUPLE', 'Médicaments', 66, 76, { bg: '#0f7a4a', wall: 0xf4f4f4 });
  // présentoir de vêtements devant la friperie
  for (let i = 0; i < 4; i++) { box(-44.5 + i * 3, 1.0, 6.6, 0.05, 2.0, 0.05, M.metal, 0x777777); box(-44.5 + i * 3 + 1.1, 1.0, 6.6, 0.05, 2.0, 0.05, M.metal, 0x777777);
    box(-44 + i * 3, 1.9, 6.6, 1.2, 0.04, 0.04, M.metal, 0x777777);
    for (let k = 0; k < 3; k++) box(-44.4 + i * 3 + k * 0.4, 1.45, 6.6, 0.34, 0.8, 0.06, M.wax, [0xd04a2a, 0xf0c030, 0x2a7ad0, 0xffffff, 0x3aa060, 0x8a3ad0][(i + k) % 6]); }
  // terrasse du nganda
  for (let i = 0; i < 3; i++) {
    const tx = 36.5 + i * 4.2;
    table(tx, 7.8, 0.9, 0.9, 0xf2f2f2, 0.72);
    chair(tx - 0.8, 7.8, Math.PI / 2, 0xd23c3c); chair(tx + 0.8, 7.8, -Math.PI / 2, 0xd23c3c);
  }
  box(47.2, 0.6, 9.2, 0.6, 1.2, 0.5, M.paint, 0x111111, { collide: true }); // enceinte
  box(35.2, 0.5, 9.4, 1.4, 1.0, 0.6, M.wood, 0x4a2e18, { collide: true });   // bar
  W.spots.ngandaVendor = { x: 35.2, z: 10.0, h: Math.PI, pose: 'idle' };
  W.spots.nganda = { x: 35.2, z: 8.4 };
  const ngLight = new THREE.PointLight(0xff7a3a, 0, 12, 1.8); ngLight.position.set(41, 2.6, 7.6); root.add(ngLight); W.interiorLights.push(ngLight);
  // guirlande lumineuse
  for (let i = 0; i < 12; i++) box(34.5 + i * 1.2, 2.62, 7.0, 0.12, 0.12, 0.12, M.lamp, [0xff5050, 0x50ff50, 0x5080ff, 0xffd050][i % 4]);

  // Stand de beignets de Mama Ngudi x[-8,-4] z[7,10]
  reserve(-9, 6, -3.5, 11);
  table(-6.2, 8.6, 1.6, 0.9, 0x7a5a3a, 0.8);
  cyl(-6.6, 0.95, 8.6, 0.38, 0.3, 0.2, 12, M.metal, 0xb8b8b8); // bassine
  for (let i = 0; i < 10; i++) B.add(new THREE.SphereGeometry(0.07, 6, 5), M.paint, -6.6 + Math.cos(i) * 0.2, 1.07, 8.6 + Math.sin(i) * 0.2, 0, 0, 0, 0xc8802a);
  cyl(-5.7, 0.95, 8.6, 0.2, 0.2, 0.2, 10, M.metal, 0x3a3a3a);
  parasol(-6.2, 8.6, 0xe05a2a);
  chair(-6.2, 9.6, Math.PI, 0x2a7ad0);
  W.spots.ngudi = { x: -6.2, z: 9.55, h: Math.PI, pose: 'sit' };
  W.spots.beignets = { x: -6.2, z: 7.5 };
  place('beignets', 'Beignets de Mama Ngudi', -6.2, 7.5, 'job');
  const stallLight = new THREE.PointLight(0xffb060, 0, 9, 1.8); stallLight.position.set(-6.2, 2.0, 8.2); root.add(stallLight); W.interiorLights.push(stallLight);
  mapRect(-8, 7.5, -4.4, 9.8, '#f2c14e', 'L');

  // Garage de Tonton Mbemba x[8,28] z[7,16]
  reserve(7.5, 6, 29, 17.5);
  box(18, 1.5, 15.2, 16, 3.0, 1.6, M.plaster, 0xcfc6b8, { collide: true });
  B.add(boxGeo(16.6, 0.05, 5.0, 0.5), M.tin, 18, 3.0, 12.6, -0.08, 0, 0, 0x8a8a8a);
  for (const px of [10.3, 18, 25.7]) box(px, 1.5, 10.4, 0.15, 3.0, 0.15, M.wood, 0x5a3a22);
  for (let i = 0; i < 5; i++) tire(10 + (i % 2) * 0.1, 13.6, 0.12 + i * 0.22);
  for (let i = 0; i < 3; i++) tire(26.5, 12.8 + i * 0.7, 0.32, 0);
  drum(25.5, 14.0, 0x2a2a2a); drum(26.3, 14.0, 0x1e6b3a);
  table(22.5, 13.8, 2.0, 0.7, 0x5a4a3a, 0.9);
  sign('GARAGE TONTON MBEMBA', 'Mécanique · Lavage · Vulcanisation', 18, 2.4, 14.38, 7, 1.0, Math.PI, '#e0b020', '#1a1206');
  W.spots.tonton = { x: 13.8, z: 11.6, h: Math.PI / 2 + 0.4, pose: 'idle' };
  W.spots.garage = { x: 14.6, z: 9.5 };
  W.spots.washCar = { x: 19.5, z: 9.6, h: Math.PI / 2 };
  place('garage', 'Garage Tonton Mbemba', 16, 8.5, 'job');
  mapRect(8, 7, 28, 16, '#d9622b', 'L');

  // =========================================================
  // CÔTÉ SUD DE L'AVENUE
  // =========================================================
  // Marché de Massina x[-45,-8] z[-50,-12]
  reserve(-56, -52, -6, -7);
  plane(-45, -50, -6, -9, roadMats.dirt, 0.022, 8, true);
  const stallColors = [0x2a7ad0, 0xd04a2a, 0x3aa060, 0xe0b030];
  const goods = [0xe0402a, 0xf0a020, 0x60a030, 0xe0d040, 0x8a3a20, 0xffffff];
  W.marketStalls = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const sx = -40 + i * 8.5, sz = -18 - j * 10;
    table(sx, sz, 4.0, 1.6, 0x6a4a30, 0.85);
    for (let k = 0; k < 8; k++) B.add(new THREE.SphereGeometry(0.12, 6, 5), M.paint, sx - 1.6 + k * 0.45, 0.98, sz + (k % 2 ? 0.3 : -0.3), 0, 0, 0, goods[(i + j + k) % goods.length]);
    for (const [a, b] of [[-2.2, -1.2], [2.2, -1.2], [-2.2, 1.2], [2.2, 1.2]]) box(sx + a, 1.25, sz + b, 0.08, 2.5, 0.08, M.wood, 0x5a3a22);
    B.add(boxGeo(5.0, 0.05, 3.2, 0.5), M.tin, sx, 2.55, sz, 0.12, 0, 0, ROOF_COLORS[(i + j) % ROOF_COLORS.length]);
    W.marketStalls.push({ x: sx, z: sz + 1.3 });
    if ((i + j) % 2 === 0) parasol(sx + 2.8, sz - 1.6, stallColors[(i + j) % 4]);
  }
  for (let i = 0; i < 6; i++) box(-12 - (i % 3) * 0.7, 0.3 + Math.floor(i / 3) * 0.55, -14.5, 0.6, 0.55, 0.45, M.wax, 0x8a6a40, { collide: i < 3 }); // sacs
  sign('MARCHÉ DE MASSINA', '', -26.5, 3.6, -8.2, 8, 1.1, 0, '#1e6b3a', '#ffffff');
  box(-31, 1.8, -8.2, 0.15, 3.6, 0.15, M.metal, 0x444444); box(-22, 1.8, -8.2, 0.15, 3.6, 0.15, M.metal, 0x444444);
  W.spots.bilongo = { x: -12.5, z: -16.2, h: 0, pose: 'idle' };
  W.spots.market = { x: -12.5, z: -14.6 };
  place('marche', 'Marché de Massina', -26, -30, 'market');
  mapRect(-45, -50, -8, -12, '#a8603a', 'L');

  // Station-service x[20,45] z[-28,-8]
  reserve(18, -30, 47, -6);
  plane(20, -28, 45, -7, roadMats.concrete, 0.025, 6, true);
  for (const [px, pz] of [[25, -12], [40, -12], [25, -20], [40, -20]]) box(px, 2.5, pz, 0.35, 5.0, 0.35, M.paint, 0xe8e8e8, { collide: true });
  box(32.5, 5.15, -16, 17, 0.5, 10, M.paint, 0xf4f4f4);
  box(32.5, 5.15, -11.0, 17.02, 0.52, 0.05, M.paint, 0x1e6b3a);
  for (const px of [29.5, 35.5]) { box(px, 0.9, -16, 0.8, 1.8, 0.55, M.paint, 0xd0d0d0, { collide: true }); box(px, 1.4, -15.72, 0.6, 0.4, 0.02, M.winLit, 0x30a050); }
  box(41.5, 1.6, -25, 6, 3.2, 5, M.plaster, 0xf4f4f4, { collide: true });
  sign('STATION MASSINA', 'Essence · Gasoil', 32.5, 5.15, -10.97, 8, 0.48, 0, '#1e6b3a', '#ffffff');
  box(23, 3, -8.5, 0.2, 6, 0.2, M.metal, 0x444444);
  sign('PRIX SUPER 650 FCFA/L', '', 23, 5.6, -8.38, 3.4, 0.8, 0, '#f2c14e', '#1a1206');
  W.spots.pompiste = { x: 32.5, z: -14.2, h: 0, pose: 'idle' };
  W.spots.pump = { x: 29.5, z: -14.4 };
  W.spots.pump2 = { x: 35.5, z: -14.4 };
  place('station', 'Station Massina', 32.5, -14, 'station');
  mapRect(20, -28, 45, -8, '#5a8a6a', 'L');

  // Lycée de Massina x[70,115] z[-56,-12]
  reserve(68, -57, 117, -7);
  wallLine(70, -12, 115, -12, 2.2, 0.25, M.block, 0xf0e8d0, [[88, 94]], { lintel: false });
  wallLine(70, -56, 115, -56, 2.2, 0.25, M.block, 0xf0e8d0);
  wallLine(70, -56, 70, -12, 2.2, 0.25, M.block, 0xf0e8d0);
  wallLine(115, -56, 115, -12, 2.2, 0.25, M.block, 0xf0e8d0);
  simpleHouse(92.5, -45, 37, 9, 's', Math.random, { h: 3.6, wall: 0xf2e2b0, roof: 'pitch' });
  simpleHouse(82, -30, 16, 7, 'e', Math.random, { h: 3.4, wall: 0xf2e2b0 });
  // poteau et drapeau du Congo
  cyl(100, 4, -24, 0.06, 0.06, 8, 6, M.metal, 0xcccccc);
  {
    const fc = document.createElement('canvas'); fc.width = 120; fc.height = 80; const g = fc.getContext('2d');
    g.fillStyle = '#009543'; g.beginPath(); g.moveTo(0, 0); g.lineTo(80, 0); g.lineTo(0, 80); g.fill();
    g.fillStyle = '#fbde4a'; g.beginPath(); g.moveTo(80, 0); g.lineTo(120, 0); g.lineTo(40, 80); g.lineTo(0, 80); g.fill();
    g.fillStyle = '#dc241f'; g.beginPath(); g.moveTo(120, 0); g.lineTo(120, 80); g.lineTo(40, 80); g.fill();
    const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace;
    const fg = new THREE.PlaneGeometry(1.8, 1.2, 8, 1);
    const flag = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: ft, side: THREE.DoubleSide, roughness: 0.8 }));
    flag.position.set(100.95, 7.3, -24); root.add(flag); W.dynamic.flag = flag;
  }
  sign('CEG DE MASSINA', 'Travail · Progrès · Unité', 91, 3.2, -11.8, 7, 1.1, 0, '#1f3f7a', '#ffffff');
  box(87.6, 1.6, -11.8, 0.2, 3.2, 0.2, M.metal, 0x444444); box(94.4, 1.6, -11.8, 0.2, 3.2, 0.2, M.metal, 0x444444);
  mango(76, -20, 1.2); mango(108, -20, 1.1); mango(108, -32, 1.0);
  place('lycee', 'CEG de Massina (collège de Malachie)', 92, -30, 'school');
  mapRect(70, -56, 115, -12, '#4a6a9a', 'L');

  // Centre de santé x[-105,-80] z[-40,-12]
  reserve(-108, -44, -78, -8);
  simpleHouse(-93, -28, 18, 10, 'n', Math.random, { h: 3.4, wall: 0xf8f8f8, roof: 'flat' });
  box(-93, 2.6, -22.96, 18.02, 0.4, 0.05, M.paint, 0x1e8a50);
  sign('CENTRE DE SANTÉ INTÉGRÉ', 'Massina · Soins 24h/24', -93, 3.9, -22.9, 8, 1.0, 0, '#ffffff', '#0f7a4a');
  W.spots.infirmiere = { x: -93, z: -20.8, h: 0, pose: 'idle' };
  W.spots.hopital = { x: -93, z: -19.2 };
  place('sante', 'Centre de santé', -93, -19, 'health');

  // Église x[-105,-80] z[14,40]
  reserve(-108, 8, -78, 44);
  box(-92.5, 3.5, 28, 14, 7, 20, M.plaster, 0xf4efe6, { collide: true, uv: 0 });
  roofPitched(-92.5, 28, 14, 20, 7, 0x8a3a2a);
  box(-92.5, 5.5, 17.6, 4, 11, 1.2, M.plaster, 0xf4efe6, { collide: true });
  box(-92.5, 12.2, 17.5, 0.25, 2.2, 0.25, M.paint, 0xffffff); box(-92.5, 12.6, 17.5, 1.3, 0.25, 0.25, M.paint, 0xffffff);
  box(-92.5, 1.3, 16.95, 2.2, 2.6, 0.1, M.wood, 0x5a3a22);
  sign('ÉGLISE ÉVANGÉLIQUE DE MASSINA', '', -92.5, 8.6, 16.95, 3.8, 0.9, Math.PI, '#ffffff', '#1f3f7a');
  W.spots.pasteur = { x: -92.5, z: 15.2, h: Math.PI, pose: 'idle' };
  W.spots.eglise = { x: -92.5, z: 14.0 };
  place('eglise', 'Église de Massina', -92.5, 14, 'church');
  mapRect(-99.5, 18, -85.5, 38, '#ece4d4', 'L');

  // Terrain de foot (terrain vague) x[-120,-70] z[66,112]
  reserve(-124, 64, -66, 120);
  plane(-118, 70, -72, 108, roadMats.grass, 0.02, 6, true);
  for (const gx of [-116.5, -73.5]) { box(gx, 1.1, 85.8, 0.1, 2.2, 0.1, M.paint, 0xffffff); box(gx, 1.1, 92.2, 0.1, 2.2, 0.1, M.paint, 0xffffff); box(gx, 2.2, 89, 0.1, 0.1, 6.5, M.paint, 0xffffff); }
  W.spots.field = { x: -95, z: 89 };
  place('foot', 'Terrain de foot', -95, 89, 'field');
  mapRect(-118, 70, -72, 108, '#5e8a3a', 'G');

  // Parcelles de Grand-mère Nsona et Papa Malonga (au sud de la rue z=60)
  const parcel = (x0, z0, x1, z1, gateSide, gateAt, rnd, houseOpts = {}) => {
    reserve(x0 - 0.5, z0 - 0.5, x1 + 0.5, z1 + 0.5);
    const gw = 2.4;
    const g = (side) => side === gateSide ? [[gateAt - gw / 2, gateAt + gw / 2]] : [];
    wallLine(x0, z0, x1, z0, 1.8, 0.2, M.block, 0xffffff, g('n'), { lintel: false });
    wallLine(x0, z1, x1, z1, 1.8, 0.2, M.block, 0xffffff, g('s'), { lintel: false });
    wallLine(x0, z0, x0, z1, 1.8, 0.2, M.block, 0xffffff, g('w'), { lintel: false });
    wallLine(x1, z0, x1, z1, 1.8, 0.2, M.block, 0xffffff, g('e'), { lintel: false });
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const hw = Math.min(10, x1 - x0 - 4), hd = Math.min(7, z1 - z0 - 5);
    simpleHouse(cx, cz + 0.8, hw, hd, gateSide, rnd, houseOpts);
    if (rnd() < 0.7) mango(x1 - 2.2, z0 + 2.2, 0.8 + rnd() * 0.3, rnd);
    else banana(x1 - 1.8, z0 + 1.8, rnd);
  };
  parcel(-28, 64.6, -12, 78, 'n', -20, Math.random, { wall: 0xe7b7a3 });
  chair(-17.6, 63.9, Math.PI, 0x2a7ad0);
  W.spots.nsona = { x: -17.6, z: 63.9, h: Math.PI, pose: 'sit' };
  place('nsona', 'Chez Grand-mère Nsona', -20, 63.5, 'npc');
  parcel(8, 64.6, 24, 78, 'n', 16, Math.random, { wall: 0x9fc3d6 });
  chair(19.6, 63.9, Math.PI, 0xf2f2f2);
  W.spots.malonga = { x: 19.6, z: 63.9, h: Math.PI, pose: 'sit' };
  place('malonga', 'Chez Papa Malonga', 16, 63.5, 'npc');
  // arrêt moto-taxi + policier
  W.spots.police = { x: 5.0, z: -7.4, h: -Math.PI / 4, pose: 'police' };
  W.spots.wewa1 = { x: -7.5, z: -7.8, h: Math.PI / 2 };
  W.spots.wewa2 = { x: -10.0, z: -7.8, h: Math.PI / 2 };
  box(-16, 1.2, -8.2, 3.5, 0.06, 1.4, M.tin, 0x777777);
  box(-17.6, 0.6, -8.6, 0.06, 1.2, 0.06, M.metal, 0x444444); box(-14.4, 0.6, -8.6, 0.06, 1.2, 0.06, M.metal, 0x444444);
  box(-16, 0.45, -8.6, 3.0, 0.06, 0.4, M.wood, 0x6a4a30);

  // Chez Berca (fille du quartier) et ses petites sœurs Orcia et Héla
  parcel(-46, 64.6, -32, 78, 'n', -39, Math.random, { wall: 0xf2d675 });
  chair(-35.6, 63.9, Math.PI, 0xd04a2a);
  chair(-34.3, 63.7, Math.PI - 0.5, 0x2a7ad0);
  W.spots.berca = { x: -35.6, z: 63.9, h: Math.PI + 0.3, pose: 'sit' };
  W.spots.orciaChaise = { x: -34.3, z: 63.7, h: Math.PI - 0.5, pose: 'sit' };
  W.spots.jeuSoeurs = { x: -40, z: 61.2 };
  place('berca', 'Chez Berca', -39, 63.5, 'npc');
  // Centre-ville, lycée de la ville, arrêts de bus, aéroport
  W.lamps = [];
  buildCity({ W, B, M, box, cyl, col, plane, road, sign, mapRect, place, reserve, palm, mango, wallLine, simpleHouse, roadMats, root });

  // =========================================================
  // PARCELLES RÉSIDENTIELLES GÉNÉRÉES
  // =========================================================
  let seed = 1337;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const overlaps = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;
  const roadRects = W.roads.map((r) => ({ x0: r.x0 - 1.5, z0: r.z0 - 1.5, x1: r.x1 + 1.5, z1: r.z1 + 1.5 }));
  roadRects.push({ x0: -160, z0: -7, x1: 160, z1: 7 });
  const nearestSide = (x0, z0, x1, z1) => {
    let best = 'n', bd = 1e9; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (const r of W.roads) {
      const rx = Math.max(r.x0, Math.min(cx, r.x1)), rz = Math.max(r.z0, Math.min(cz, r.z1));
      const dx = rx - cx, dz = rz - cz, d = Math.hypot(dx, dz);
      if (d < bd) { bd = d; best = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'e' : 'w') : (dz > 0 ? 's' : 'n'); }
    }
    return best;
  };
  const PW = 13, PD = 12, GAP = 2.2;
  const areas = [[-126, 7.5, 126, 120], [-126, -86, 126, -7.5]];
  for (const [ax0, az0, ax1, az1] of areas) {
    for (let x = ax0; x + PW <= ax1; x += PW + GAP) for (let z = az0; z + PD <= az1; z += PD + GAP) {
      const r = { x0: x, z0: z, x1: x + PW, z1: z + PD };
      if (reserved.some((q) => overlaps(r, q)) || roadRects.some((q) => overlaps(r, q))) continue;
      const v = rnd();
      if (v < 0.1) { // terrain vague
        for (let k = 0; k < 3; k++) bush(x + 2 + rnd() * (PW - 4), z + 2 + rnd() * (PD - 4), 0.8 + rnd());
        if (rnd() < 0.6) (rnd() < 0.5 ? palm : mango)(x + PW / 2, z + PD / 2, 0.9 + rnd() * 0.3, rnd);
        continue;
      }
      const side = nearestSide(r.x0, r.z0, r.x1, r.z1);
      const walled = v < 0.72;
      const cx = x + PW / 2, cz = z + PD / 2;
      if (walled) {
        const gat = side === 'n' || side === 's' ? cx + (rnd() - 0.5) * 4 : cz + (rnd() - 0.5) * 3;
        const g = (s) => s === side ? [[gat - 1.2, gat + 1.2]] : [];
        const wcol = rnd() < 0.5 ? 0xffffff : 0xe6d2b0;
        wallLine(x, z, x + PW, z, 1.8, 0.2, M.block, wcol, g('n'), { lintel: false });
        wallLine(x, z + PD, x + PW, z + PD, 1.8, 0.2, M.block, wcol, g('s'), { lintel: false });
        wallLine(x, z, x, z + PD, 1.8, 0.2, M.block, wcol, g('w'), { lintel: false });
        wallLine(x + PW, z, x + PW, z + PD, 1.8, 0.2, M.block, wcol, g('e'), { lintel: false });
      }
      const hw = 7 + rnd() * 2.5, hd = 5.5 + rnd() * 2;
      const two = rnd() < 0.12 && Math.abs(cz) < 40;
      simpleHouse(cx + (rnd() - 0.5), cz + (rnd() - 0.5), hw, hd, side, rnd, two ? { h: 5.8, roof: 'flat' } : {});
      // détails de cour
      const corner = [[x + 1.6, z + 1.6], [x + PW - 1.6, z + PD - 1.6], [x + PW - 1.6, z + 1.6], [x + 1.6, z + PD - 1.6]][(rnd() * 4) | 0];
      const k = rnd();
      if (k < 0.35) mango(corner[0], corner[1], 0.75 + rnd() * 0.35, rnd);
      else if (k < 0.55) palm(corner[0], corner[1], 0.8 + rnd() * 0.2, rnd);
      else if (k < 0.75) banana(corner[0], corner[1], rnd);
      else drum(corner[0], corner[1], [0x2a5aa0, 0xa02a2a, 0x1e6b3a][(rnd() * 3) | 0]);
    }
  }

  // =========================================================
  // MOBILIER URBAIN : poteaux électriques, lampadaires, arbres d'alignement
  // =========================================================
  const wirePts = [];
  for (let x = -120; x <= 120; x += 24) {
    const z = 6.9;
    box(x, 4.5, z, 0.22, 9, 0.22, M.wood, 0x5a4a3a, { collide: true });
    box(x, 8.6, z, 1.6, 0.12, 0.12, M.wood, 0x5a4a3a);
    if (x > -120) { wirePts.push(x - 24 + 0.7, 8.7, z, x + 0.7, 8.7, z, x - 24 - 0.7, 8.7, z, x - 0.7, 8.7, z); }
  }
  const wires = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wirePts, 3)), new THREE.LineBasicMaterial({ color: 0x111111 }));
  root.add(wires);
  for (let x = -110; x <= 110; x += 30) {
    const z = x % 60 === 0 ? -6.2 : 6.2, s = z > 0 ? -1 : 1;
    box(x, 3.5, z, 0.15, 7, 0.15, M.metal, 0x5a5a5a, { collide: true });
    box(x, 6.95, z + s * 0.8, 0.1, 0.1, 1.6, M.metal, 0x5a5a5a);
    box(x, 6.85, z + s * 1.5, 0.45, 0.12, 0.3, M.lamp, 0xffffff);
    W.lamps.push({ x, z: z + s * 1.5 });
  }
  // arbres d'alignement et quelques palmiers le long de l'avenue
  for (let x = -125; x <= 125; x += 17) {
    if (Math.abs(x - (-6)) < 6 || (x > 6 && x < 30) || (x > 30 && x < 50)) continue;
    if (rnd() < 0.5) (rnd() < 0.5 ? palm : mango)(x + rnd() * 3, -7.4, 0.9, rnd);
  }
  // ceinture de végétation + collines lointaines
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * Math.PI * 2, rx = 150 + rnd() * 25, rz = 125 + rnd() * 20;
    if (Math.cos(a) * rx > 118 && Math.abs(17 + Math.sin(a) * rz) < 118) continue;
    mango(Math.cos(a) * rx, 17 + Math.sin(a) * rz, 1.6 + rnd() * 0.8, rnd);
  }
  const hills = new THREE.MeshStandardMaterial({ color: 0x3e5a32, roughness: 1, flatShading: true });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.2, r = 300 + (i % 3) * 30;
    const hm = new THREE.Mesh(new THREE.ConeGeometry(70 + (i % 4) * 20, 28 + (i % 5) * 9, 7), hills);
    let hx = Math.cos(a) * r; const hz = Math.sin(a) * r;
    if (hx > 60) hx += 300; // repoussées au-delà de l'aéroport
    hm.position.set(hx, 8, hz); root.add(hm);
  }
  // limites invisibles du monde
  const bd = W.bounds;
  col(bd.minX - 5, bd.minX, bd.minZ - 5, bd.maxZ + 5, 4); col(bd.maxX, bd.maxX + 5, bd.minZ - 5, bd.maxZ + 5, 4);
  col(bd.minX - 5, bd.maxX + 5, bd.minZ - 5, bd.minZ, 4); col(bd.minX - 5, bd.maxX + 5, bd.maxZ, bd.maxZ + 5, 4);

  // =========================================================
  // RÉSEAU DE MARCHE DES PNJ (graphe)
  // =========================================================
  const N = W.nav.nodes, E = W.nav.edges;
  const node = (x, z) => { N.push({ x, z }); return N.length - 1; };
  const edge = (a, b) => { E.push([a, b]); };
  const xs = [-120, -60, 0, 60, 100, 120, 165, 235, 300, 360, 440];
  const north = xs.map((x) => node(x, 6.0)), south = xs.map((x) => node(x, -6.2));
  for (let i = 0; i < xs.length - 1; i++) { edge(north[i], north[i + 1]); edge(south[i], south[i + 1]); }
  edge(north[2], south[2]); edge(north[1], south[1]); edge(north[3], south[3]); edge(north[7], south[7]);
  const cN = node(235, 46), cS = node(235, -50);
  edge(north[7], cN); edge(south[7], cS);
  const gS = node(180, -6.2), gG = node(180, -14), gC = node(180, -30), gD = node(197.8, -33.6), gI = node(197.8, -37.6), gA = node(197.8, -48.6), gR = node(168, -27);
  edge(south[6], gS); edge(gS, south[7]); edge(gS, gG); edge(gG, gC); edge(gC, gD); edge(gD, gI); edge(gI, gA); edge(gC, gR);
  for (const k of [gC, gD, gI, gA, gR]) N[k].priv = true;
  const gN = node(180, 6.0); edge(north[6], gN); edge(gN, north[7]); edge(gN, gS); // traversée devant l'arrêt GEG Mfilou
  const n60 = [-60, 0, 60].map((x) => node(x, 60)), n112 = [-60, 0, 60].map((x) => node(x, 112));
  for (let i = 0; i < 3; i++) { edge(north[i + 1], n60[i]); edge(n60[i], n112[i]); }
  edge(n60[0], n60[1]); edge(n60[1], n60[2]); edge(n112[0], n112[1]); edge(n112[1], n112[2]);
  const s60 = [-60, 0, 60, 100].map((x) => node(x, -60));
  edge(south[1], s60[0]); edge(south[2], s60[1]); edge(south[4], s60[3]);
  edge(s60[0], s60[1]); edge(s60[1], s60[2]); edge(s60[2], s60[3]);
  const mk = node(-20, -12.5), mk2 = node(-26, -34), sch = node(91, -10), sch2 = node(91, -22);
  edge(south[2], mk); edge(mk, mk2); edge(south[3], sch); edge(sch, sch2); edge(south[4], sch);
  const fam = node(0, 29.5), fam2 = node(8.5, 29.5); edge(north[2], fam); edge(fam, n60[1]); edge(fam, fam2);
  // intérieur de la parcelle familiale (réservé aux habitants)
  const hDoor = node(10.6, 29.5), hSal = node(14.5, 29.5), hGap1 = node(20, 26), hGap2 = node(20, 33.4), hRoom = node(23, 26.5), hPar = node(23, 32.5);
  const hYard = node(9.6, 34.8), hBack = node(14.6, 36.2), hFront = node(9.6, 23.5);
  edge(fam2, hDoor); edge(hDoor, hSal); edge(hSal, hGap1); edge(hGap1, hRoom); edge(hSal, hGap2); edge(hGap2, hPar);
  edge(fam2, hYard); edge(hYard, hBack); edge(fam2, hFront);
  for (const k of [hDoor, hSal, hGap1, hGap2, hRoom, hPar, hYard, hBack, hFront]) N[k].priv = true;
  const fld = node(-66, 89); edge(n60[0], fld); edge(fld, n112[0]);
  W.nav.adj = N.map(() => []);
  for (const [a, b] of E) { W.nav.adj[a].push(b); W.nav.adj[b].push(a); }

  // construction finale
  B.build(root);
  return W;
}

// --- requêtes de collision ---
export function queryColliders(W, x, z, r = 1) {
  const s = W.cell, out = new Set();
  for (let gx = Math.floor((x - r) / s); gx <= Math.floor((x + r) / s); gx++)
    for (let gz = Math.floor((z - r) / s); gz <= Math.floor((z + r) / s); gz++) {
      const l = W.grid.get(gx + ',' + gz); if (l) for (const c of l) out.add(c);
    }
  return out;
}
// Résout la collision d'un cercle (rayon r) contre les boîtes statiques. Retourne true si contact.
export function resolveCircle(W, p, r, y = 0) {
  let hit = false;
  for (const c of queryColliders(W, p.x, p.z, r + 0.5)) {
    if (y > c.h) continue;
    const cx = Math.max(c.minX, Math.min(p.x, c.maxX)), cz = Math.max(c.minZ, Math.min(p.z, c.maxZ));
    let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
    if (d2 < r * r) {
      hit = true;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; }
      else { // centre à l'intérieur : sortir par l'axe le plus proche
        const l = p.x - c.minX, rr = c.maxX - p.x, tt = p.z - c.minZ, bb = c.maxZ - p.z, m = Math.min(l, rr, tt, bb);
        if (m === l) p.x = c.minX - r; else if (m === rr) p.x = c.maxX + r; else if (m === tt) p.z = c.minZ - r; else p.z = c.maxZ + r;
      }
    }
  }
  return hit;
}
// Lancer de rayon horizontal/vertical simplifié pour la caméra (slab test sur AABB 3D)
export function rayBoxes(W, o, d, maxT, ignoreHouse) {
  let best = maxT;
  const mx = o.x + d.x * maxT * 0.5, mz = o.z + d.z * maxT * 0.5;
  for (const c of queryColliders(W, mx, mz, maxT * 0.6 + 1)) {
    if (c.h < 1.2) continue;
    if (ignoreHouse) { const r = ignoreHouse === true ? W.house : ignoreHouse; if (c.minX >= r.x0 - 0.5 && c.maxX <= r.x1 + 0.5 && c.minZ >= r.z0 - 0.5 && c.maxZ <= r.z1 + 0.5) continue; }
    let t0 = 0, t1 = best;
    const ax = [[o.x, d.x, c.minX, c.maxX], [o.y, d.y, 0, c.h], [o.z, d.z, c.minZ, c.maxZ]];
    let ok = true;
    for (const [oo, dd, mn, mxv] of ax) {
      if (Math.abs(dd) < 1e-6) { if (oo < mn || oo > mxv) { ok = false; break; } continue; }
      let ta = (mn - oo) / dd, tb = (mxv - oo) / dd; if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) { ok = false; break; }
    }
    if (ok && t0 > 0.05 && t0 < best) best = t0;
  }
  return best;
}
