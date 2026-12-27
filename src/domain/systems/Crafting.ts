import { PLAYER } from '../../config/balance';
import { RECIPES } from '../../config/items';
import type { Cost, StationId } from '../../config/types';
import { StationBehavior, StorageBehavior } from '../behaviors/utility';
import { distToRect } from '../core/math';
import { assemblyCost, assemblyStations, type BlueprintId, Gear } from '../model/Gear';
import { Stock } from '../model/Inventory';
import type { World } from '../World';

export interface Job { readonly id: string; readonly time: number; readonly cost: Cost; elapsed: number; readonly finish: () => void }
export const MAX_GEARS = 6;

export class Crafting {
  readonly queue: Job[] = [];
  constructor(private readonly world: World) {}

  /** Bag, cart in tow and nearby crates. */
  stock(): Stock {
    const { player, structures, towing } = this.world;
    const crates = [...structures.values()].filter((s) => distToRect(player, s.rect) < PLAYER.storageRange).map((s) => s.find(StorageBehavior)?.inventory);
    return new Stock([player.bag, ...[towing.load, ...crates].filter((c) => c !== undefined && c !== null)]);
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
