// Ciel dynamique : soleil, coucher de soleil, cycle jour/nuit, étoiles, pluie, brouillard.
import * as THREE from 'three';
import { Sky } from 'three/addons/Sky.js';
import { G, clamp, lerp } from '../core/G.js';

export class SkySystem {
  constructor(scene, renderer) {
    this.scene = scene;
    this.sky = new Sky(); this.sky.scale.setScalar(4500); scene.add(this.sky);
    const u = this.sky.material.uniforms;
    u.turbidity.value = 6; u.rayleigh.value = 1.6; u.mieCoefficient.value = 0.006; u.mieDirectionalG.value = 0.82;
    this.sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03;
    const sc = this.sun.shadow.camera; sc.left = -38; sc.right = 38; sc.top = 38; sc.bottom = -38; sc.near = 1; sc.far = 220;
    scene.add(this.sun); scene.add(this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xcfe3ff, 0x7a4a2a, 0.9); scene.add(this.hemi);
    this.fog = new THREE.Fog(0xcfd8e0, 70, 260); scene.fog = this.fog;
    this.sunDir = new THREE.Vector3();
    // étoiles
    const sp = []; for (let i = 0; i < 1400; i++) {
      const th = Math.random() * Math.PI * 2, ph = Math.acos(Math.random() * 0.95);
      sp.push(Math.sin(ph) * Math.cos(th) * 900, Math.cos(ph) * 900, Math.sin(ph) * Math.sin(th) * 900);
    }
    this.stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)),
      new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    scene.add(this.stars);
    // lune
    this.moon = new THREE.Mesh(new THREE.SphereGeometry(14, 16, 12), new THREE.MeshBasicMaterial({ color: 0xf4f1e6, fog: false, transparent: true }));
    scene.add(this.moon);
    // pluie
    const N = 1800, rp = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) { const x = (Math.random() - .5) * 60, y = Math.random() * 30, z = (Math.random() - .5) * 60; rp.set([x, y, z, x + 0.05, y - 0.7, z], i * 6); }
    this.rainGeo = new THREE.BufferGeometry(); this.rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    this.rain = new THREE.LineSegments(this.rainGeo, new THREE.LineBasicMaterial({ color: 0xaabbd0, transparent: true, opacity: 0, depthWrite: false }));
    this.rain.frustumCulled = false; scene.add(this.rain);
    this.rainAmt = 0; this.cloud = 0;
    this.flagT = 0;
  }

  setShadowQuality(q) {
    const s = G.QUALITY?.[q]?.shadow || (q === 'high' ? 2048 : 1024);
    this.sun.castShadow = q !== 'low';
    this.sun.shadow.mapSize.set(s, s);
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
  }

  update(dt, hour, weather, focus) {
    // Position du soleil : lever ≈ 6h, coucher ≈ 18h15 (Brazzaville, proche de l'équateur)
    const t = (hour - 6.1) / 12.2; // 0 → 1 sur la journée
    const elev = Math.sin(t * Math.PI) * 72; // degrés
    const azim = lerp(95, 265, clamp(t, 0, 1));
    const phi = THREE.MathUtils.degToRad(90 - elev), theta = THREE.MathUtils.degToRad(azim);
    this.sunDir.setFromSphericalCoords(1, phi, theta);
    const raining = weather === 'pluie';
    this.rainAmt = lerp(this.rainAmt, raining ? 1 : 0, dt * 0.5);
    this.cloud = lerp(this.cloud, weather === 'pluie' ? 1 : weather === 'nuageux' ? 0.5 : 0, dt * 0.4);
    const u = this.sky.material.uniforms;
    u.sunPosition.value.copy(this.sunDir);
    u.turbidity.value = 6 + this.cloud * 12; u.rayleigh.value = 1.6 + this.cloud * 1.5 + (elev < 12 ? 1.2 : 0);
    const day = clamp((elev + 6) / 18, 0, 1);            // 0 nuit → 1 jour
    const golden = clamp(1 - Math.abs(elev - 6) / 14, 0, 1) * (elev > -4 ? 1 : 0);
    this.day = day; this.golden = golden;
    // Soleil / lune comme lumière directionnelle
    const sunCol = new THREE.Color().setHSL(0.09 - golden * 0.04, 0.6 + golden * 0.3, 0.92 - golden * 0.25);
    if (elev > -2) {
      this.sun.color.copy(sunCol);
      this.sun.intensity = (0.25 + day * 2.6) * (1 - this.cloud * 0.6);
      this.sun.position.copy(focus).addScaledVector(this.sunDir, 120);
    } else {
      const md = new THREE.Vector3(-this.sunDir.x, Math.max(0.4, -this.sunDir.y), -this.sunDir.z).normalize();
      this.sun.color.setHex(0x9fb4e8); this.sun.intensity = 0.35 * (1 - this.cloud * 0.7);
      this.sun.position.copy(focus).addScaledVector(md, 120);
    }
    this.sun.target.position.copy(focus);
    this.hemi.intensity = 0.25 + day * 0.75;
    this.hemi.color.setHSL(0.58, 0.4, 0.35 + day * 0.45);
    this.hemi.groundColor.setHSL(0.06, 0.45, 0.12 + day * 0.18);
    // brouillard couleur horizon
    const fogDay = new THREE.Color(0xd6dfe6).lerp(new THREE.Color(0xe7b48a), golden * 0.7).lerp(new THREE.Color(0x8e959c), this.cloud * 0.8);
    const fogNight = new THREE.Color(0x0d1320);
    this.fog.color.copy(fogNight).lerp(fogDay, day);
    this.fog.near = lerp(70, 25, this.rainAmt); this.fog.far = lerp(G.QUALITY?.[G.settings?.quality]?.fog || 260, 120, this.rainAmt);
    if (this.scene.background !== null) this.scene.background = null;
    // étoiles & lune
    this.stars.material.opacity = clamp(1 - day * 1.6, 0, 1) * (1 - this.cloud);
    this.stars.position.copy(focus);
    this.moon.position.copy(focus).add(new THREE.Vector3(-this.sunDir.x, Math.abs(this.sunDir.y) * 0.8 + 0.2, -this.sunDir.z).normalize().multiplyScalar(800));
    this.moon.material.opacity = clamp(1 - day * 2, 0, 1) * (1 - this.cloud * 0.8);
    // exposition
    G.three.renderer.toneMappingExposure = 0.42 + day * 0.18 + (1 - day) * 0.08;
    // pluie autour de la caméra
    this.rain.material.opacity = this.rainAmt * 0.55;
    this.rain.visible = this.rainAmt > 0.02;
    if (this.rain.visible) {
      const p = this.rainGeo.attributes.position.array, cam = G.three.camera.position;
      for (let i = 0; i < p.length; i += 6) {
        p[i + 1] -= dt * 22; p[i + 4] -= dt * 22;
        if (p[i + 1] < 0) { const x = cam.x + (Math.random() - .5) * 60, z = cam.z + (Math.random() - .5) * 60, y = 25 + Math.random() * 8;
          p[i] = x; p[i + 1] = y; p[i + 2] = z; p[i + 3] = x + 0.05; p[i + 4] = y - 0.7; p[i + 5] = z; }
      }
      this.rainGeo.attributes.position.needsUpdate = true;
    }
    // lumières de nuit (fenêtres, lampadaires, ampoules)
    const W = G.world;
    const night = clamp(1 - day * 1.5, 0, 1) * (W && W.windowLit.userData.cut ? 0.08 : 1);
    if (W) {
      W.windowLit.emissiveIntensity = night * 1.4;
      for (const m of W.lampMats) m.emissiveIntensity = night * 3;
      if (W.towerMats) for (const m of W.towerMats) m.emissiveIntensity = night * 1.15;
      for (const l of W.interiorLights) l.intensity = night * 10 + (l === W.house.light && G.player?.inside ? 28 : 0);
      if (G.player?.inside) this.hemi.intensity += 0.55;
      // drapeau qui flotte
      const flag = W.dynamic.flag;
      if (flag) { this.flagT += dt * (2.2 + this.rainAmt * 2); const pos = flag.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + 0.9; pos.setZ(i, Math.sin(x * 3 - this.flagT) * 0.12 * x); }
        pos.needsUpdate = true; }
    }
  }
}
