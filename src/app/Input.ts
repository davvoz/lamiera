import { type Action, KEYS } from '../config/controls';

/** Raw keyboard and mouse, translated into actions. Instant events last one frame. */
export class Input {
  /** `pressX/pressY`: where the click started, which may precede the position read in the frame. `dragX`: pixels travelled with the wheel held down. */
  readonly mouse = { x: 0, y: 0, pressX: 0, pressY: 0, down: false, clicked: false, released: false, right: false, rightDown: false, middleDown: false, wheel: 0, dragX: 0 };
  private readonly held = new Set<Action>();
  private readonly pressed = new Set<Action>();
  anyGesture: () => void = () => undefined;

  constructor(target: Window) {
    target.addEventListener('keydown', (e) => this.onKey(e));
    target.addEventListener('keyup', (e) => { const action = KEYS[e.code]; if (action) this.held.delete(action); });
    target.addEventListener('mousemove', (e) => {
      if (this.mouse.middleDown) this.mouse.dragX += e.clientX - this.mouse.x;
      Object.assign(this.mouse, { x: e.clientX, y: e.clientY });
    });
    target.addEventListener('mousedown', (e) => {
      this.anyGesture();
      if (e.button === 0) Object.assign(this.mouse, { down: true, clicked: true, pressX: e.clientX, pressY: e.clientY });
      // Without this the browser starts autoscrolling.
      if (e.button === 1) { this.mouse.middleDown = true; e.preventDefault(); }
      if (e.button === 2) Object.assign(this.mouse, { right: true, rightDown: true });
    });
    target.addEventListener('mouseup', (e) => {
      if (e.button === 0) Object.assign(this.mouse, { down: false, released: true });
      if (e.button === 1) this.mouse.middleDown = false;
      if (e.button === 2) this.mouse.rightDown = false;
    });
    target.addEventListener('wheel', (e) => { this.mouse.wheel += e.deltaY; e.preventDefault(); }, { passive: false });
    target.addEventListener('contextmenu', (e) => e.preventDefault());
    target.addEventListener('blur', () => { this.held.clear(); Object.assign(this.mouse, { down: false, rightDown: false, middleDown: false }); });
  }

  private onKey(e: KeyboardEvent): void {
    this.anyGesture();
    const action = KEYS[e.code];
    if (!action || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (!e.repeat) this.pressed.add(action);
    this.held.add(action);
  }

  isHeld(action: Action): boolean { return this.held.has(action); }
  wasPressed(action: Action): boolean { return this.pressed.has(action); }
  endFrame(): void {
    this.pressed.clear();
    Object.assign(this.mouse, { clicked: false, released: false, right: false, wheel: 0, dragX: 0 });
  }
}
