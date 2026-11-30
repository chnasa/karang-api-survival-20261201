// Karang Api — keyboard + mouse, kept as pure state so the game loop
// can be driven by real input or by a bot. `pressed` is an edge: it
// fires once per key-down until it is read.
const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export class Input {
  constructor() {
    this.keys = new Set();
    this.edges = new Set();
    this.lastClick = null;
    this.mouse = { x: 0, y: 0 };
  }
  down(code) {
    if (!this.keys.has(code)) this.edges.add(code);
    this.keys.add(code);
  }
  up(code) {
    this.keys.delete(code);
  }
  isDown(code) {
    return this.keys.has(code);
  }
  // True once per physical press; reading consumes it.
  pressed(code) {
    if (this.edges.has(code)) {
      this.edges.delete(code);
      return true;
    }
    return false;
  }
  // Drop every unread edge: stale presses from a previous screen (the
  // Enter that started the game, the R that retried it) must never fire
  // an action in the new screen.
  clearEdges() {
    this.edges.clear();
  }
  axis() {
    let x = 0;
    let y = 0;
    for (const code of this.keys) {
      const m = MOVE_KEYS[code];
      if (m) { x += m[0]; y += m[1]; }
    }
    const len = Math.hypot(x, y) || 1;
    return { x: x / len, y: y / len };
  }
  click(x, y) {
    this.lastClick = { x, y };
    this.mouse = { x, y };
  }
  move(x, y) {
    this.mouse = { x, y };
  }
  // Attach to a real page; safe to skip in tests and bots that drive
  // the class directly.
  attach(target) {
    if (!target || typeof target.addEventListener !== 'function') return;
    target.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      this.down(e.code);
    });
    target.addEventListener('keyup', (e) => this.up(e.code));
    target.addEventListener('blur', () => this.keys.clear());
  }
}
