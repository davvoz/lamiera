import { PLAYER } from '../../config/balance';
import { RECIPES } from '../../config/items';
import type { Cost, StationId } from '../../config/types';
import { StationBehavior, StorageBehavior } from '../behaviors/utility';
import { distToRect } from '../core/math';
import { assemblyCost, assemblyStations, type BlueprintId, Gear } from '../model/Gear';
import { type Inventory, Stock } from '../model/Inventory';
import type { Structure } from '../model/Structure';
import type { World } from '../World';

export interface Job { readonly id: string; readonly time: number; readonly cost: Cost; elapsed: number; readonly finish: () => void }
/** Where materials are kept: the bag, if `structure` is null, or a container. `distance`: how far it is, in tiles. */
export interface Source { readonly structure: Structure | null; readonly inventory: Inventory; readonly distance: number; readonly near: boolean }
export const MAX_GEARS = 6;

export class Crafting {
  readonly queue: Job[] = [];
  constructor(private readonly world: World) {}

  /** All the places with materials, in the order in which they are used: bag, cart in tow, containers. */
  sources(): Source[] {
    const { player, structures, towing } = this.world;
    const containers = [...structures.values()].flatMap((structure) => {
      const inventory = structure.find(StorageBehavior)?.inventory;
      if (!inventory) return [];
      const distance = distToRect(player, structure.rect);
      return [{ structure, inventory, distance, near: distance < PLAYER.storageRange }];
    });
    const cart = towing.load ? [{ structure: towing.cart, inventory: towing.load, distance: 0, near: true }] : [];
    return [{ structure: null, inventory: player.bag, distance: 0, near: true }, ...cart, ...containers];
  }

  /** What can be used from here. */
  stock(): Stock { return new Stock(this.sources().filter(({ near }) => near).map(({ inventory }) => inventory)); }

  /** The places from which paying this cost would really take something. */
  suppliers(cost: Cost): Source[] {
    const left = new Map(Object.entries(cost));
    return this.sources().filter(({ near }) => near).filter(({ inventory }) => {
      const taken = [...left].map(([id, qty]) => [id, Math.min(qty, inventory.count(id))] as const).filter(([, qty]) => qty > 0);
      taken.forEach(([id, qty]) => left.set(id, (left.get(id) ?? 0) - qty));
      return taken.length > 0;
    });
  }

  /** The nearest container out of reach with something that is missing here; null if there is none. */
  outOfReach(cost: Cost): { item: string; qty: number; source: Source } | null {
    const stock = this.stock();
    const far = this.sources().filter(({ near }) => !near).toSorted((a, b) => a.distance - b.distance);
    for (const [item, needed] of Object.entries(cost)) {
      const source = stock.count(item) < needed && far.find(({ inventory }) => inventory.count(item) > 0);
      if (source) return { item, qty: source.inventory.count(item), source };
    }
    return null;
  }

  stations(): Set<StationId> {
    const { player, structures } = this.world;
    const near = [...structures.values()].filter((s) => s.active && distToRect(player, s.rect) < PLAYER.craftRange);
    return new Set(near.flatMap((s) => s.behaviors.filter((b) => b instanceof StationBehavior).map((b) => b.config.id)));
  }

  canCraft(id: string): boolean {
    const { cost, station } = RECIPES[id];
    return this.queue.length < 8 && this.stock().affords(cost) && (!station || this.stations().has(station));
  }

  craft(id: string): boolean {
    const { cost, time, out, qty } = RECIPES[id];
    if (!this.canCraft(id) || !this.stock().spend(cost)) return false;
    this.queue.push({ id: out, time, cost, elapsed: 0, finish: () => {
      this.world.give(out, qty, this.world.player);
      this.world.events.emit('crafted', { id: out, qty });
    } });
    return true;
  }

  /** Free tool slots, counting those being made. */
  get gearRoom(): number { return MAX_GEARS - this.world.player.gears.length - this.queue.filter((j) => j.id === 'gear').length; }

  canAssemble(parts: readonly string[]): boolean {
    const stations = this.stations();
    return this.gearRoom > 0
      && this.stock().affords(assemblyCost(parts)) && assemblyStations(parts).every((s) => stations.has(s));
  }

  assemble(blueprint: BlueprintId, parts: readonly string[]): boolean {
    const cost = assemblyCost(parts);
    if (!this.canAssemble(parts) || !this.stock().spend(cost)) return false;
    this.queue.push({ id: 'gear', time: 2.5, cost, elapsed: 0, finish: () => {
      const gear = new Gear(blueprint, [...parts]);
      const { player, events } = this.world;
      player.receive(gear);
      events.emit('assembled', { id: gear.core, blueprint, gear });
    } });
    return true;
  }

  update(dt: number): void {
    const job = this.queue[0];
    if (!job) return;
    job.elapsed += dt * this.world.player.tier.craft;
    if (job.elapsed < job.time) return;
    this.queue.shift();
    job.finish();
  }
}
