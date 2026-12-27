import { TOW, WORLD } from '../../config/balance';
import { ITEMS } from '../../config/items';
import { StorageBehavior } from '../behaviors/utility';
import { dist, distToRect, type Point } from '../core/math';
import type { Inventory } from '../model/Inventory';
import type { Structure } from '../model/Structure';
import type { World } from '../World';
import { moveCircle } from './movement';

/** The cart behind the player. While it is in tow it leaves the grid: it blocks nobody and follows wherever they go. */
export class Towing {
  cart: Structure | null = null;
  readonly at: Point = { x: 0, y: 0 };
  heading = 0;
  /** Tiles covered: it turns the wheels. */
  rolled = 0;

  constructor(private readonly world: World) {}

  get load(): Inventory | null { return this.cart?.find(StorageBehavior)?.inventory ?? null; }

  /** Share of the player's speed left: the fuller, the slower. */
  get pace(): number {
    const { load } = this;
    if (!load) return 1;
    const [empty, full] = TOW.pace;
    return empty + (full - empty) * Math.min(1, load.weight / load.capacity);
  }

  hitch(cart: Structure): boolean {
    const { world } = this;
    if (this.cart || !world.structures.has(cart.id)) return false;
    world.detach(cart);
    this.follow(cart, cart, Math.atan2(world.player.y - cart.y, world.player.x - cart.x));
    world.events.emit('hitched', { structure: cart });
    return true;
  }

  /** Used when hitching and when loading a game. */
  follow(cart: Structure, { x, y }: Point, heading: number): void {
    this.cart = cart;
    this.heading = heading;
    Object.assign(this.at, { x, y });
  }

  /** Leaves it on the nearest free tile; false if there is none. */
  release(): boolean {
    const { cart, world } = this;
    const spot = cart && this.freeTile();
    if (!cart || !spot) return false;
    this.cart = null;
    world.attach(cart, spot.x, spot.y, ((Math.round(-this.heading / (Math.PI / 2)) % 4) + 4) % 4);
    world.events.emit('unhitched', { structure: cart });
    return true;
  }

  /** How much of what is gathered goes on the cart. */
  stow(id: string, qty: number): number {
    const { load } = this;
    if (!load || !ITEMS[id].bulk) return 0;
    const room = Math.max(0, Math.floor((load.capacity - load.weight) / ITEMS[id].weight + 1e-6));
    const stowed = Math.min(qty, room);
    load.add(id, stowed);
    return stowed;
  }

  update(): void {
    if (!this.cart) return;
    const { at, world, world: { player } } = this;
    const gap = dist(player, at);
    const slack = gap > TOW.behind ? gap - TOW.behind : Math.min(0, gap - TOW.near);
    if (gap < 1e-3 || slack === 0) return;
    const [ux, uy] = [(player.x - at.x) / gap, (player.y - at.y) / gap];
    const goal = { x: at.x + ux * slack, y: at.y + uy * slack };
    this.heading = Math.atan2(uy, ux);
    this.rolled += slack;
    moveCircle(at, ux * slack, uy * slack, TOW.radius, (x, y) => world.blocksPlayer(x, y));
    // Caught on a corner: better through it than left behind.
    if (dist(player, at) > TOW.snap) Object.assign(at, goal);
  }

  private freeTile(): Point | null {
    const { at } = this;
    const [cx, cy] = [Math.floor(at.x), Math.floor(at.y)];
    const tiles: Point[] = [];
    for (let y = cy - TOW.reach; y <= cy + TOW.reach; y++) {
      for (let x = cx - TOW.reach; x <= cx + TOW.reach; x++) if (this.fits(x, y)) tiles.push({ x, y });
    }
    const away = ({ x, y }: Point): number => Math.hypot(x + 0.5 - at.x, y + 0.5 - at.y);
    return tiles.toSorted((a, b) => away(a) - away(b))[0] ?? null;
  }

  private fits(x: number, y: number): boolean {
    const { world } = this;
    const inside = (v: number): boolean => v >= WORLD.border && v < WORLD.size - WORLD.border;
    return inside(x) && inside(y) && !world.nodeGrid.get(x, y) && !world.body.get(x, y) && distToRect(world.player, { x, y, w: 1, h: 1 }) > TOW.radius;
  }
}
