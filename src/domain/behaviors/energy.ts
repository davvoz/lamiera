import type { BatteryConfig, BurnerConfig, GeneratorConfig, PoleConfig } from '../../config/types';
import type { World } from '../World';
import { Behavior, type Prompt, type Status } from './Behavior';

const refuelPrompt = (world: World, item: string, full: boolean, add: () => void): Prompt => ({
  id: item === 'wood' ? 'addwood' : 'refuel',
  enabled: !full && world.player.bag.count(item) > 0,
  run: () => { if (world.player.bag.take(item, 1) > 0) add(); },
});

/** Fire that consumes wood and then goes out. */
export class BurnerBehavior extends Behavior<BurnerConfig> {
  left = this.config.start;
  override get sustains(): boolean { return this.left > 0; }
  override tick(world: World, dt: number): void {
    const soaked = world.weather.state === 'rain' && !world.roofed(this.owner);
    this.left = Math.max(0, this.left - dt * (soaked ? 2.5 : 1));
  }
  override prompts(world: World): Prompt[] {
    return [refuelPrompt(world, this.config.fuel, this.left > this.config.seconds * 4, () => { this.left += this.config.seconds; })];
  }
  override status(): Status | null { return { id: this.left > 0 ? 'burning' : 'out', params: { n: Math.ceil(this.left) } }; }
  override save(): unknown { return this.left; }
  override load(data: unknown): void { this.left = Number(data); }
}

export class GeneratorBehavior extends Behavior<GeneratorConfig> {
  left = 0;
  output(world: World): number {
    if (!this.owner.on) return 0;
    if (this.config.source === 'sun') return this.config.watts * world.clock.daylight * (world.weather.state === 'clear' ? 1 : 0.35);
    if (this.config.source === 'wind') return this.config.watts * world.weather.wind;
    return this.left > 0 ? this.config.watts : 0;
  }
  get running(): boolean { return this.owner.on && (this.config.fuel === undefined || this.left > 0); }
  override tick(world: World, dt: number): void {
    if (!this.running) return;
    if (this.config.fuel) this.left = Math.max(0, this.left - dt);
    if (this.config.noise > 0) world.noise.sustain(this.owner, this.config.noise);
  }
  override prompts(world: World): Prompt[] {
    const { fuel } = this.config;
    if (!fuel) return [];
    const toggle: Prompt = { id: this.owner.on ? 'turnoff' : 'turnon', enabled: true, run: () => world.toggle(this.owner) };
    return [refuelPrompt(world, fuel.item, this.left > fuel.seconds * 8, () => { this.left += fuel.seconds; }), toggle];
  }
  override status(): Status | null { return this.config.fuel ? { id: this.left > 0 ? 'fuel' : 'nofuel', params: { n: Math.ceil(this.left) } } : null; }
  override save(): unknown { return this.left; }
  override load(data: unknown): void { this.left = Number(data); }
}

export class BatteryBehavior extends Behavior<BatteryConfig> {
  charge = 0;
  override status(): Status | null { return { id: 'charge', params: { n: Math.round((this.charge / this.config.capacity) * 100) } }; }
  override save(): unknown { return this.charge; }
  override load(data: unknown): void { this.charge = Number(data); }
}

export class PoleBehavior extends Behavior<PoleConfig> {}
