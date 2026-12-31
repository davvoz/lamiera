import { TRENCH } from '../../config/balance';
import type { PitConfig } from '../../config/types';
import { type Point } from '../core/math';
import type { World } from '../World';
import { Behavior, type Prompt, type Status } from './Behavior';

const BESIDE = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
/** Below this level what is left does not count as water: gasoline can take its place. */
const PUDDLE = 0.05;

/** A trench: it slows whoever crosses it, it fills with water or, instead, with gasoline to set on fire. Joined trenches act as one. */
export class PitBehavior extends Behavior<PitConfig> {
  /** Levels from 0 to 1: one of the two is always empty. */
  water = 0;
  fuel = 0;
  burning = false;
  /** Seconds spent beside the flames. */
  private heat = 0;
  private cooldown = 0;

  /** The structure is "active", and gives light, only while it burns. */
  override get sustains(): boolean { return this.burning; }
  /** Ready to be set on fire. */
  get primed(): boolean { return this.fuel > 0 && !this.burning; }
  /** Share of the speed left to whoever crosses it. */
  get drag(): number { return this.config.slow + (this.config.soaked - this.config.slow) * this.water; }

  override tick(world: World, dt: number): void {
    const joined = this.neighbours(world);
    this.weather(world, dt);
    // Only half of the neighbours: the others see to it themselves.
    joined.filter(({ owner: { rect } }) => rect.x > this.owner.rect.x || rect.y > this.owner.rect.y).forEach((next) => this.even(next, dt));
    if (this.burning) this.burn(world, dt);
    else if (this.primed) this.catchFire(world, joined, dt);
    // A floor on top is a bridge: whoever walks there is safe.
    if (world.pitAt(this.owner.rect.x, this.owner.rect.y) === this) this.hinder(world, dt);
  }

  private weather(world: World, dt: number): void {
    const raining = world.weather.state === 'rain' && !world.roofed(this.owner);
    if (this.fuel > 0) return;
    this.water = Math.min(1, Math.max(0, this.water + dt * (raining ? TRENCH.rain : -TRENCH.dry)));
  }

  private even(next: PitBehavior, dt: number): void {
    if (this.fuel > 0 || next.fuel > 0) return;
    const moved = (this.water - next.water) * Math.min(0.5, dt * TRENCH.flow);
    this.water -= moved;
    next.water += moved;
  }

  private burn(world: World, dt: number): void {
    const soaked = world.weather.state === 'rain' && !world.roofed(this.owner);
    this.fuel -= (dt / this.config.fire.seconds) * (soaked ? TRENCH.rainBurn : 1);
    if (this.fuel > 0) return;
    Object.assign(this, { fuel: 0, burning: false, heat: 0 });
  }

  private catchFire(world: World, joined: readonly PitBehavior[], dt: number): void {
    if (joined.some((next) => next.burning)) {
      this.heat += dt;
      if (this.heat >= this.config.fire.spread) this.burning = true;
      return;
    }
    const torch = world.zombiesNear(this.owner, 1).some((z) => z.burn > 0 && this.holds(z)) || world.combat.projectiles.some((p) => p.burn > 0 && this.holds(p));
    if (torch) this.ignite(world);
  }

  ignite(world: World): void {
    if (!this.primed) return;
    this.burning = true;
    world.events.emit('ignited', { x: this.owner.x, y: this.owner.y });
  }

  /** Slows, burns or puts out whoever is inside. */
  private hinder(world: World, dt: number): void {
    const { fire } = this.config;
    this.cooldown -= dt;
    const victims = world.zombiesNear(this.owner, 1).filter((z) => this.holds(z));
    victims.forEach((z) => {
      z.slow = Math.min(z.slow, this.drag);
      if (this.water > 0.4) z.burn = 0;
    });
    if (!this.burning || this.cooldown > 0) return;
    this.cooldown = fire.interval;
    victims.forEach((z) => world.combat.hurtZombie(z, { damage: fire.damage, angle: z.facing + Math.PI, knockback: 0, burn: 1, shock: 0, by: this.owner.defId }));
    if (this.holds(world.player)) world.combat.hurtPlayer(world, fire.player, 'fire');
  }

  private holds({ x, y }: Point): boolean { return Math.floor(x) === this.owner.rect.x && Math.floor(y) === this.owner.rect.y; }

  private neighbours(world: World): PitBehavior[] {
    const { x, y } = this.owner.rect;
    return BESIDE.map(([dx, dy]) => world.body.get(x + dx, y + dy)?.find(PitBehavior)).filter((pit) => pit !== undefined);
  }

  /** This trench and all those joined to it. */
  private network(world: World): PitBehavior[] {
    const found = new Set<PitBehavior>([this]);
    found.forEach((pit) => pit.neighbours(world).forEach((next) => found.add(next)));
    return [...found];
  }

  override prompts(world: World): Prompt[] {
    if (this.burning) return [];
    const { bag } = world.player;
    const soak: Prompt = { id: 'soak', enabled: bag.count('fuel') > 0 && this.fuel < 0.98, run: () => this.soak(world) };
    if (this.fuel > 0) return [{ id: 'ignite', enabled: true, run: () => this.ignite(world) }, soak];
    const flood: Prompt = { id: 'flood', enabled: bag.count('dirtywater') > 0 && this.water < 0.98, run: () => this.flood(world) };
    return this.water > PUDDLE ? [flood] : [flood, soak];
  }

  private flood(world: World): void {
    // Where there is gasoline water does not go.
    const pits = this.network(world).filter((pit) => pit.fuel === 0);
    const room = pits.reduce((sum, pit) => sum + 1 - pit.water, 0);
    const jugs = world.player.bag.take('dirtywater', Math.min(TRENCH.jugs, Math.ceil(room / TRENCH.jug)));
    const share = Math.min(1, (jugs * TRENCH.jug) / room);
    pits.forEach((pit) => { pit.water += (1 - pit.water) * share; });
    world.events.emit('poured', { x: this.owner.x, y: this.owner.y });
  }

  private soak(world: World): void {
    const pits = this.network(world).filter((pit) => pit.water <= PUDDLE && !pit.burning);
    const room = pits.reduce((sum, pit) => sum + 1 - pit.fuel, 0);
    const cans = world.player.bag.take('fuel', Math.min(Math.ceil(pits.length / TRENCH.tilesPerCan), Math.ceil(room / TRENCH.can)));
    const share = Math.min(1, (cans * TRENCH.can) / room);
    pits.forEach((pit) => { pit.water = 0; pit.fuel += (1 - pit.fuel) * share; });
    world.events.emit('poured', { x: this.owner.x, y: this.owner.y });
  }

  override status(): Status | null {
    if (this.burning) return { id: 'burning', params: { n: Math.ceil(this.fuel * this.config.fire.seconds) } };
    if (this.fuel > 0) return { id: 'primed', params: { n: Math.round(this.fuel * 100) } };
    return this.water > 0.01 ? { id: 'flooded', params: { n: Math.round(this.water * 100) } } : null;
  }
  override save(): unknown { return [this.water, this.fuel, this.burning]; }
  override load(data: unknown): void { [this.water, this.fuel, this.burning] = data as [number, number, boolean]; }
}
