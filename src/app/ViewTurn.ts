import { type Action, VIEW_TURN } from '../config/controls';
import type { CameraRig } from '../view/core/CameraRig';
import type { Input } from './Input';

const KEYS: readonly (readonly [Action, number])[] = [['turnLeft', -1], ['turnRight', 1]];

/** Turns the view: a tap makes one step, a held key or button turns continuously, the pressed wheel follows the mouse. */
export class ViewTurn {
  private held = 0;
  /** Side of the on-screen button held down: in the last frame, and in the one before. */
  private button = 0;
  private lastButton = 0;

  /** To be repeated at every frame while the button is down. */
  press(side: number): void { this.button = side; }

  update(input: Input, rig: CameraRig, dt: number): void {
    KEYS.forEach(([action, side]) => { if (input.wasPressed(action)) { rig.turn(side); this.held = 0; } });
    if (this.button !== 0 && this.button !== this.lastButton) { rig.turn(this.button); this.held = 0; }
    const side = this.button || KEYS.reduce((sum, [action, sign]) => sum + (input.isHeld(action) ? sign : 0), 0);
    this.lastButton = this.button;
    this.button = 0;
    this.held = side === 0 ? 0 : this.held + dt;
    if (this.held > VIEW_TURN.holdDelay) rig.spin(side * VIEW_TURN.holdSpeed * dt);
    if (input.mouse.dragX !== 0) rig.spin(-input.mouse.dragX * VIEW_TURN.perPixel);
  }
}
