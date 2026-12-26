import { ORDER_CLICK } from '../config/controls';
import type { Point } from '../domain/core/math';
import type { World } from '../domain/World';
import type { GameView } from '../view/GameView';
import type { Input } from './Input';

/** `free`: the mouse is over the world and the game responds. `building`: you can only walk, things are handled from their menu. */
export interface PointerState { free: boolean; building: boolean }

/** Right click, as in strategy games: go there, attack that, use this. Two clicks: at a run. */
export class PointerOrders {
  /** The button is still down after a click on the ground: the destination follows the cursor. */
  private leading = false;
  private run = false;
  private since = Infinity;
  private last: Point = { x: 0, y: 0 };

  constructor(private readonly view: GameView) {}

  update(world: World, { mouse }: Input, { free, building }: PointerState, dt: number): void {
    this.since += dt;
    if (mouse.right && free) this.press(world, mouse, building);
    else if (!mouse.rightDown) this.leading = false;
    else if (this.leading) world.orders.walk(this.view.rig.toGround(mouse.x, mouse.y), this.run);
  }

  /** Orders something with what is seen under the cursor. False if there is nothing to do there. */
  send(world: World, { x, y }: Point, run = false): boolean {
    const { picker } = this.view;
    const foe = picker.foe(world, x, y);
    if (foe) { world.orders.attack(foe, run); return true; }
    const thing = picker.thing(world, x, y);
    return thing !== null && world.orders.use(thing, run);
  }

  private press(world: World, { x, y }: Point, building: boolean): void {
    this.run = this.since < ORDER_CLICK.doubleSeconds && Math.hypot(x - this.last.x, y - this.last.y) < ORDER_CLICK.doublePixels;
    this.since = 0;
    this.last = { x, y };
    this.leading = building || !this.send(world, { x, y }, this.run);
    if (this.leading) world.orders.walk(this.view.rig.toGround(x, y), this.run);
  }
}
