// Keyboard (and click) input for both players. Keys are read as a held set plus a
// per-frame pressed set, so a tap and a hold are different things for the engine.
// P1: A/D move, W jump, S block/crouch, F jab, G kick, H special, S+G sweep, double-tap A/D dash.
// P2: arrows move/jump/block, comma jab, period kick, slash special, down+period sweep.
// Mouse: the menus expose clickable buttons; clicks are reported as menu actions.
export const P1_KEYS = {
  left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], down: ['KeyS'],
  jab: ['KeyF'], kick: ['KeyG'], special: ['KeyH'],
};
export const P2_KEYS = {
  left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], down: ['ArrowDown'],
  jab: ['Comma', 'Numpad1'], kick: ['Period', 'Numpad2'], special: ['Slash', 'Numpad3'],
};

export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.consumed = new Set();
    this.lastTap = { left: -999, right: -999 };
    this.tapTime = 0;
    this.click = null;
    this.onKey = (event) => {
      if (event.repeat) return;
      this.held.add(event.code);
      this.pressed.add(event.code);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    };
    this.onKeyUp = (event) => { this.held.delete(event.code); };
    this.onBlur = () => { this.held.clear(); this.pressed.clear(); };
    this.onMouse = (event) => { this.click = { x: event.clientX, y: event.clientY }; };
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('mousedown', this.onMouse);
  }

  anyHeld(codes) { return codes.some((c) => this.held.has(c)); }
  anyPressed(codes) {
    for (const c of codes) {
      if (this.pressed.has(c) && !this.consumed.has(c)) { this.consumed.add(c); return true; }
    }
    return false;
  }

  // A double-tap of a direction inside 0.28 s is a dash.
  dashDirection(codes, now) {
    for (const c of codes) {
      if (this.pressed.has(c) && !this.consumed.has(c)) {
        const key = c === codes[0] ? 'left' : 'right';
        const isDouble = now - this.lastTap[key] < 0.28;
        this.lastTap[key] = now;
        this.consumed.add(c);
        if (isDouble) return key === 'left' ? -1 : 1;
      }
    }
    return 0;
  }

  takeClick() { const c = this.click; this.click = null; return c; }

  endFrame() { this.pressed.clear(); this.consumed.clear(); }
}
