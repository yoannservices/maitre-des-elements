/* Clavier AZERTY (event.code), souris, manette. */
const MAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'jump', ShiftLeft: 'run', ShiftRight: 'run', Digit1: 'F', Digit2: 'E', Digit3: 'T', Digit4: 'V', Digit5: 'O', Digit6: 'G', KeyQ: 'dodgeL', KeyE: 'dodgeR', KeyX: 'dodge', KeyF: 'use', KeyM: 'map', KeyR: 'shrine', KeyB: 'book', KeyC: 'wheel', Enter: 'use2' };
// manette : A sauter, B esquive, X terre… : croix et boutons
const PAD = { 0: 'jump', 1: 'dodge', 2: 'use', 3: 'map', 4: 'F', 5: 'E', 6: 'aim', 7: 'fire', 8: 'book', 10: 'run', 11: 'lock', 12: 'T', 13: 'V', 14: 'O', 15: 'G' };
export class Input {
  constructor(cv) {
    this.cv = cv; this.down = {}; this.hit = {}; this.dx = this.dy = 0; this.active = false; this.ax = this.ay = 0; this.pd = {}; this.mute = 0; this.onPause = () => {}; this.onKey = () => false;
    addEventListener('keydown', (e) => { if (e.repeat) { if (this.active && MAP[e.code]) e.preventDefault(); return; } if (this.onKey(e)) { e.preventDefault(); return; } if (!this.active) return; if (e.code === 'Escape' || e.code === 'Tab') { e.preventDefault(); this.onPause(); return; } const k = MAP[e.code]; if (!k || e.ctrlKey || e.metaKey) return; e.preventDefault(); this.press(k); });
    addEventListener('keyup', (e) => { const k = MAP[e.code]; if (k) this.down[k] = false; }); addEventListener('blur', () => { this.down = {}; });
    addEventListener('mousemove', (e) => { const x = e.movementX || 0, y = e.movementY || 0; if (this.active && (this.locked || this.free) && performance.now() > this.mute && Math.abs(x) + Math.abs(y) < 400) { this.dx += x; this.dy += y; } });
    const B = ['fire', 'lock', 'aim']; cv.addEventListener('mousedown', (e) => { if (!this.active) return; e.preventDefault(); if (!this.locked) { this.lock(); if (!this.free) return; } this.press(B[e.button]); }); addEventListener('mouseup', (e) => { if (B[e.button]) this.down[B[e.button]] = false; }); addEventListener('contextmenu', (e) => { if (this.active) e.preventDefault(); });
    let had = false; document.addEventListener('pointerlockchange', () => { const on = this.locked; if (on) this.free = false; if (had && !on && this.active) this.onPause(); had = on; this.mute = performance.now() + 120; });
  }
  press(k) { if (!k) return; if (!this.down[k]) this.hit[k] = true; this.down[k] = true; }
  get locked() { return document.pointerLockElement === this.cv; }
  lock() { if (this.locked) return; try { const p = this.cv.requestPointerLock(); p?.catch?.(() => { this.free = true; }); } catch { this.free = true; /* capture refusée : la souris marche sans */ } }
  start() { this.active = true; this.flush(); this.lock(); }
  stop() { this.active = false; this.flush(); if (this.locked) document.exitPointerLock(); }
  flush() { this.down = {}; this.hit = {}; this.dx = this.dy = 0; }
  poll(dt) {
    const d = this.down; this.ax = (d.right ? 1 : 0) - (d.left ? 1 : 0); this.ay = (d.up ? 1 : 0) - (d.down ? 1 : 0); const g = [...(navigator.getGamepads?.() || [])].find((p) => p && p.connected); if (!g) return;
    const z = (v) => (Math.abs(v) < 0.16 ? 0 : v); if (z(g.axes[0]) || z(g.axes[1])) { this.ax = z(g.axes[0]); this.ay = -z(g.axes[1]); } this.dx += z(g.axes[2]) * 900 * dt; this.dy += z(g.axes[3]) * 620 * dt;
    for (const i in PAD) { const on = g.buttons[i]?.pressed, k = PAD[i]; if (on && !this.pd[i]) this.press(k); else if (!on && this.pd[i]) this.down[k] = false; this.pd[i] = on; } const st = g.buttons[9]?.pressed; if (st && !this.pd.s) this.onPause(); this.pd.s = st;
  }
  end() { this.hit = {}; this.dx = this.dy = 0; }
}
