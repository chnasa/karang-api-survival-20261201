// Karang Api — the camera: exponential follow (never per-frame lerp),
// a deadzone so small moves don't jiggle the view, look-ahead into the
// direction of travel, clamping to the island, and a zoom punch that
// decays back to 1.
export class Camera {
  constructor(viewW, viewH) {
    this.viewW = viewW;
    this.viewH = viewH;
    this.x = 0; // view centre, world pixels
    this.y = 0;
    this.zoom = 1;
    this.baseZoom = 1; // the zoom the punch always decays back to
    this.rate = 6;
    this.deadzone = 32;
    this.lookAhead = 0.8;
    this.motionScale = 1; // accessibility: 0 kills look-ahead and zoom punch
    this.bounds = null; // { w, h } world pixels
  }
  setBounds(w, h) {
    this.bounds = { w, h };
    this.clamp();
  }
  snap(x, y) {
    this.x = x;
    this.y = y;
    this.clamp();
  }
  clamp() {
    if (!this.bounds) return;
    const hw = this.viewW / 2 / this.zoom;
    const hh = this.viewH / 2 / this.zoom;
    this.x = Math.max(hw, Math.min(this.bounds.w - hw, this.x));
    this.y = Math.max(hh, Math.min(this.bounds.h - hh, this.y));
  }
  punch(amount) {
    this.zoom = Math.min(this.baseZoom + 0.15, this.zoom + amount * this.motionScale);
  }
  update(dt, target) {
    // target: { x, y, vx, vy } in world pixels.
    const wantX = target.x + target.vx * this.lookAhead * this.motionScale;
    const wantY = target.y + target.vy * this.lookAhead * this.motionScale;
    const dx = wantX - this.x;
    const dy = wantY - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > this.deadzone) {
      const k = 1 - Math.exp(-this.rate * dt);
      this.x += dx * k;
      this.y += dy * k;
    }
    // Zoom punch decays back to the base zoom with a ~200 ms time constant.
    this.zoom += (this.baseZoom - this.zoom) * (1 - Math.exp(-5 * dt));
    this.clamp();
  }
}
