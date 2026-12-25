import { ORDER_CLICK } from '../config/controls';
import type { Point } from '../domain/core/math';
import type { World } from '../domain/World';
import type { GameView } from '../view/GameView';
import type { Input } from './Input';

/** `free`: il mouse sta sul mondo e il gioco risponde. `building`: si cammina soltanto, le cose si maneggiano dal loro menu. */
export interface PointerState { free: boolean; building: boolean }

/** Il clic destro, come nei giochi di strategia: vai lì, attacca quello, usa questo. Due clic: di corsa. */
export class PointerOrders {
  /** Il pulsante è ancora giù dopo un clic a terra: la meta segue il cursore. */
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

  /** Ordina qualcosa con ciò che si vede sotto il cursore. Falso se lì non c'è niente da fare. */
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
