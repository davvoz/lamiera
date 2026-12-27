import type { ActivityConfig, AuraConfig, BedConfig, DoorConfig, LightConfig, LureConfig, ReceiverConfig, StationConfig, StorageConfig, TowConfig } from '../../config/types';
import { dist } from '../core/math';
import { Gear, type SavedGear } from '../model/Gear';
import { Inventory } from '../model/Inventory';
import type { World } from '../World';
import { Behavior, type Prompt } from './Behavior';

interface SavedStorage { items: Record<string, number>; gears: SavedGear[] }

export class StorageBehavior extends Behavior<StorageConfig> {
  readonly inventory = new Inventory(this.config.capacity);
  readonly gears: Gear[] = [];
  override prompts(world: World): Prompt[] {
    return [{ id: 'open', enabled: true, run: () => world.events.emit('openStorage', { structure: this.owner }) }];
  }
  /** Stows one of the player's tools; false if there is no room. */
  stow(world: World, gear: Gear): boolean {
    if (this.gears.length >= this.config.gears || !world.player.drop(gear)) return false;
    this.gears.push(gear);
    return true;
  }
  /** Hands a tool back to the player; false if they already carry the maximum. */
  handBack(world: World, gear: Gear): boolean {
    const index = this.gears.indexOf(gear);
    if (index === -1 || world.crafting.gearRoom <= 0) return false;
    this.gears.splice(index, 1);
    world.player.receive(gear);
    return true;
  }
  override save(): SavedStorage { return { items: this.inventory.toJSON(), gears: this.gears.map((gear) => gear.toJSON()) }; }
  /** In games saved before tools could be stowed there were only the items, without a wrapper. */
  override load(data: unknown): void {
    const { items, gears } = 'items' in (data as object) ? data as SavedStorage : { items: data as Record<string, number>, gears: [] };
    Object.entries(items).forEach(([id, qty]) => this.inventory.add(id, qty));
    this.gears.push(...gears.map((gear) => Gear.from(gear)));
  }
}

export class TowBehavior extends Behavior<TowConfig> {
  override prompts(world: World): Prompt[] {
    return [{ id: 'tow', enabled: world.towing.cart === null, run: () => { world.towing.hitch(this.owner); } }];
  }
}

export class StationBehavior extends Behavior<StationConfig> {
  override prompts(world: World): Prompt[] {
    const cooking = this.config.id === 'campfire';
    return [{ id: cooking ? 'cook' : 'craft', enabled: this.owner.active, run: () => world.events.emit('openStation', { id: this.config.id, structure: this.owner }) }];
  }
}

export class DoorBehavior extends Behavior<DoorConfig> {
  open = false;
  private hold = 0;
  override get blocks(): boolean { return !this.open; }
  override tick(world: World, dt: number): void {
    this.hold = dist(world.player, this.owner) < 1.15 ? 0.35 : this.hold - dt;
    const open = this.hold > 0;
    if (open === this.open) return;
    this.open = open;
    world.events.emit('doorMoved', { structure: this.owner, open });
  }
}

export class LightBehavior extends Behavior<LightConfig> {}

export class AuraBehavior extends Behavior<AuraConfig> {
  override tick(world: World, dt: number): void {
    if (!this.owner.active) return;
    if (this.config.noise > 0) world.noise.sustain(this.owner, this.config.noise);
    const { player } = world;
    if (player.vitals.morale < this.config.cap && dist(player, this.owner) < this.config.radius) player.change('morale', this.config.morale * dt);
  }
}

export class LureBehavior extends Behavior<LureConfig> {
  override tick(world: World): void { if (this.owner.active) world.noise.sustain(this.owner, this.config.noise); }
}

export class ReceiverBehavior extends Behavior<ReceiverConfig> {
  override tick(world: World): void {
    if (this.owner.active && dist(world.player, this.owner) < this.config.radius) world.horde.learn(world);
  }
}

export class ActivityBehavior extends Behavior<ActivityConfig> {
  override prompts(world: World): Prompt[] {
    const needsNight = this.config.id === 'stars';
    const enabled = this.owner.active && !world.horde.active && (!needsNight || world.clock.isNight);
    return [{ id: `do.${this.config.id}`, enabled, problem: world.horde.active ? 'horde' : null, run: () => world.leisure.start(this) }];
  }
}

export class BedBehavior extends Behavior<BedConfig> {
  override prompts(world: World): Prompt[] {
    return [{ id: 'sleep', enabled: world.player.vitals.energy < 92 && !world.threatNear(), problem: world.horde.active ? 'horde' : null, run: () => world.leisure.sleep(this) }];
  }
}
