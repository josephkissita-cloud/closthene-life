// Entrées : clavier, souris, tactile (joystick virtuel + boutons + caméra au doigt).
import { G, clamp } from './G.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = {};
    this.move = { x: 0, y: 0 };      // x: droite, y: avant
    this.joy = { x: 0, y: 0, active: false, id: null, cx: 0, cy: 0 };
    this.btn = { run: false, jump: false, act: false, veh: false };
    this.pressed = new Set();        // actions déclenchées ce frame
    this.camDX = 0; this.camDY = 0; this.zoom = 0;
    this.camPointers = new Map();
    this.isTouch = ('ontouchstart' in window) || matchMedia('(pointer:coarse)').matches;
    this._bindKeyboard();
    this._bindMouse();
    this._bindTouch();
  }
  trigger(a) { this.pressed.add(a); }
  consume(a) { if (this.pressed.has(a)) { this.pressed.delete(a); return true; } return false; }
  endFrame() { this.pressed.clear(); this.camDX = 0; this.camDY = 0; this.zoom = 0; }

  get run() { return this.keys.ShiftLeft || this.keys.ShiftRight || this.btn.run || !!this.joy.full; }
  get actHeld() { return this.keys.KeyE || this.btn.act; }

  update() {
    let x = 0, y = 0;
    if (this.keys.KeyW || this.keys.ArrowUp || this.keys.KeyZ) y += 1;
    if (this.keys.KeyS || this.keys.ArrowDown) y -= 1;
    if (this.keys.KeyA || this.keys.ArrowLeft || this.keys.KeyQ) x -= 1;
    if (this.keys.KeyD || this.keys.ArrowRight) x += 1;
    if (this.joy.active) { x = this.joy.x; y = this.joy.y; }
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    this.move.x = x; this.move.y = y;
  }

  _bindKeyboard() {
    addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT')) return;
      if (!this.keys[e.code]) {
        const map = { KeyE: 'act', Space: 'jump', KeyF: 'veh', KeyP: 'phone', KeyM: 'map', KeyI: 'inventory', Escape: 'escape', KeyH: 'horn', KeyL: 'lights', KeyG: 'indL', KeyJ: 'indR', KeyK: 'hazard', KeyV: 'camview', KeyC: 'recenter', Digit1: 'c1', Digit2: 'c2', Digit3: 'c3', Digit4: 'c4', Enter: 'act', KeyR: 'radio', KeyN: 'radioNext', Equal: 'volUp', NumpadAdd: 'volUp', Minus: 'volDown', NumpadSubtract: 'volDown' };
        if (map[e.code]) this.trigger(map[e.code]);
      }
      this.keys[e.code] = true;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    addEventListener('blur', () => { this.keys = {}; this.btn = { run: false, jump: false, act: false, veh: false }; this.joy.active = false; this.joy.x = 0; this.joy.y = 0; });
  }

  _bindMouse() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') { this.camPointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { c.setPointerCapture(e.pointerId); } catch (err) {} }
    });
    c.addEventListener('wheel', (e) => { this.zoom += Math.sign(e.deltaY); }, { passive: true });
  }

  _bindTouch() {
    const c = this.canvas;
    // Caméra : n'importe quel doigt posé sur le canvas
    c.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') this.camPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      // double-tap sur l'écran = replacer la caméra derrière Closthène
      const now = performance.now();
      if (e.pointerType !== 'mouse' && now - (this._lastTap || 0) < 300 && Math.hypot(e.clientX - this._tapX, e.clientY - this._tapY) < 40) { this.trigger('recenter'); this._lastTap = 0; }
      else { this._lastTap = now; this._tapX = e.clientX; this._tapY = e.clientY; }
    });
    c.addEventListener('dblclick', () => this.trigger('recenter'));
    addEventListener('pointermove', (e) => {
      const p = this.camPointers.get(e.pointerId);
      // pincer à deux doigts = zoom
      if (p && e.pointerType !== 'mouse' && this.camPointers.size >= 2) {
        const ids = [...this.camPointers.keys()].slice(0, 2);
        const a = this.camPointers.get(ids[0]), b = this.camPointers.get(ids[1]);
        const before = Math.hypot(a.x - b.x, a.y - b.y);
        p.x = e.clientX; p.y = e.clientY;
        const after = Math.hypot(a.x - b.x, a.y - b.y);
        if (before > 10) this.zoom += (before - after) * 0.02;
        return;
      }
      if (p) {
        const s = (G.settings?.camSens ?? 1) * (e.pointerType === 'mouse' ? 1 : 1.6);
        this.camDX += (e.clientX - p.x) * s; this.camDY += (e.clientY - p.y) * s;
        p.x = e.clientX; p.y = e.clientY;
      }
    });
    const end = (e) => { this.camPointers.delete(e.pointerId); };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);

    // Joystick flottant
    const zone = document.getElementById('joy-zone');
    const base = document.getElementById('joy-base');
    const knob = document.getElementById('joy-knob');
    const R = 52;
    const setKnob = (dx, dy) => { knob.style.transform = `translate(${dx}px,${dy}px)`; };
    zone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.joy.active = true; this.joy.id = e.pointerId;
      const zr = zone.getBoundingClientRect();
      const bw = base.offsetWidth;
      base.style.left = (e.clientX - zr.left - bw / 2) + 'px';
      base.style.top = (e.clientY - zr.top - bw / 2) + 'px';
      base.style.bottom = 'auto';
      this.joy.cx = e.clientX; this.joy.cy = e.clientY;
      try { zone.setPointerCapture(e.pointerId); } catch (err) {}
      setKnob(0, 0);
    });
    zone.addEventListener('pointermove', (e) => {
      if (!this.joy.active || e.pointerId !== this.joy.id) return;
      let dx = e.clientX - this.joy.cx, dy = e.clientY - this.joy.cy;
      const l = Math.hypot(dx, dy);
      if (l > R) { dx = dx / l * R; dy = dy / l * R; }
      setKnob(dx, dy);
      const dead = 0.12;
      let jx = dx / R, jy = -dy / R;
      if (Math.hypot(jx, jy) < dead) { jx = 0; jy = 0; }
      this.joy.x = clamp(jx, -1, 1); this.joy.y = clamp(jy, -1, 1);
      // Joystick poussé au maximum = course automatique
      this.joy.full = l >= R * 0.96;
    });
    const jend = (e) => {
      if (e.pointerId !== this.joy.id) return;
      this.joy.active = false; this.joy.x = 0; this.joy.y = 0; this.joy.full = false; setKnob(0, 0);
      base.style.left = ''; base.style.top = ''; base.style.bottom = '';
    };
    zone.addEventListener('pointerup', jend); zone.addEventListener('pointercancel', jend);

    // Boutons d'action
    document.querySelectorAll('.tbtn').forEach((b) => {
      const k = b.dataset.key;
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        try { b.setPointerCapture(e.pointerId); } catch (err) {}
        b.classList.add('pressed');
        if (k === 'run') { this.btn.run = !this.btn.run; b.classList.toggle('ready', this.btn.run); }
        else { this.btn[k] = true; this.trigger(k); }
        G.audio?.click(0.4);
      });
      const up = () => { b.classList.remove('pressed'); if (k !== 'run') this.btn[k] = false; };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    });
  }
}
