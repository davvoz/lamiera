import { type Action, VIEW_TURN } from '../config/controls';
import type { CameraRig } from '../view/core/CameraRig';
import type { Input } from './Input';

const KEYS: readonly (readonly [Action, number])[] = [['turnLeft', -1], ['turnRight', 1]];

/** Gira la visuale: un tocco fa uno scatto, il tasto tenuto un giro continuo, la rotella premuta segue il mouse. */
export class ViewTurn {
  private held = 0;

  update(input: Input, rig: CameraRig, dt: number): void {
    KEYS.forEach(([action, side]) => { if (input.wasPressed(action)) { rig.turn(side); this.held = 0; } });
    const side = KEYS.reduce((sum, [action, sign]) => sum + (input.isHeld(action) ? sign : 0), 0);
    this.held = side === 0 ? 0 : this.held + dt;
    if (this.held > VIEW_TURN.holdDelay) rig.spin(side * VIEW_TURN.holdSpeed * dt);
    if (input.mouse.dragX !== 0) rig.spin(-input.mouse.dragX * VIEW_TURN.perPixel);
  }
}
