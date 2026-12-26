import type { PlanterConfig, ProducerConfig } from '../../config/types';
import type { World } from '../World';
import { Behavior, type Prompt, type Status } from './Behavior';

export class ProducerBehavior extends Behavior<ProducerConfig> {
  stored = 0;
  private progress = 0;
  private pendingInput = 0;
  override tick(world: World, dt: number): void {
    const { when, seconds, cap, input } = this.config;
    const raining = world.weather.state === 'rain' && !world.roofed(this.owner);
    if (!this.owner.active || this.stored >= cap || (when === 'rain' && !raining)) return;
    if (input && this.pendingInput === 0) return;
    this.progress += dt / seconds;
    if (this.progress < 1) return;
    this.progress = 0;
    this.stored += 1;
    if (input) this.pendingInput -= 1;
  }
  override prompts(world: World): Prompt[] {
    const { input, out } = this.config;
    const collect: Prompt = { id: 'collect', enabled: this.stored > 0, run: () => { world.give(out, this.stored, this.owner); this.stored = 0; } };
    if (!input) return [collect];
    return [collect, { id: 'pour', enabled: world.player.bag.count(input) > 0, run: () => { this.pendingInput += world.player.bag.take(input, 8); } }];
  }
  override status(): Status | null { return { id: 'stored', params: { n: this.stored, max: this.config.cap } }; }
  override save(): unknown { return [this.stored, this.progress, this.pendingInput]; }
  override load(data: unknown): void { [this.stored, this.progress, this.pendingInput] = data as [number, number, number]; }
}

/** Garden bed: seeds, water (from the bucket or the sky), time. */
export class PlanterBehavior extends Behavior<PlanterConfig> {
  /** -1: empty; 1: ripe. */
  growth = 0;
  water = 0.35;
  override tick(world: World, dt: number): void {
    if (world.weather.state === 'rain' && !world.roofed(this.owner)) this.water = Math.min(1, this.water + dt * 0.03);
    if (this.growth < 0 || this.growth >= 1 || this.water <= 0) return;
    this.growth = Math.min(1, this.growth + dt / this.config.seconds);
    this.water = Math.max(0, this.water - dt / 150);
  }
  override prompts(world: World): Prompt[] {
    const { bag } = world.player;
    if (this.growth >= 1) return [{ id: 'harvest', enabled: true, run: () => this.harvest(world) }];
    if (this.growth < 0) return [{ id: 'sow', enabled: bag.count('seeds') > 0, run: () => { if (bag.take('seeds', 1) > 0) this.growth = 0; } }];
    return [{ id: 'water', enabled: this.water < 0.7 && bag.count(this.config.water) > 0, run: () => { if (bag.take(this.config.water, 1) > 0) this.water = 1; } }];
  }
  private harvest(world: World): void {
    world.give(this.config.out, this.config.qty, this.owner);
    world.give('seeds', world.rng.int(1, 2), this.owner);
    this.growth = -1;
  }
  override status(): Status | null {
    if (this.growth < 0) return { id: 'fallow', params: {} };
    return { id: this.water > 0 ? 'growing' : 'dry', params: { n: Math.round(this.growth * 100) } };
  }
  override save(): unknown { return [this.growth, this.water]; }
  override load(data: unknown): void { [this.growth, this.water] = data as [number, number]; }
}
