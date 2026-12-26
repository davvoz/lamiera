import { WEATHER } from '../../config/balance';
import type { TrapConfig, TurretConfig } from '../../config/types';
import { angleDelta, dist, distToRect, turnTowards } from '../core/math';
import type { Zombie } from '../model/Zombie';
import type { World } from '../World';
import { Behavior, type Prompt, type Status } from './Behavior';

export class TrapBehavior extends Behavior<TrapConfig> {
  private cooldown = 0;
  /** Instant of the last trigger, read by the animation. */
  pulse = 0;
  override tick(world: World, dt: number): void {
    this.cooldown -= dt;
    this.pulse = Math.max(0, this.pulse - dt * 4);
    if (!this.owner.active) return;
    const victims = world.zombiesNear(this.owner, 1.2).filter((z) => distToRect(z, this.owner.rect) < z.def.radius * 0.7);
    victims.forEach((z) => { z.slow = Math.min(z.slow, this.config.slow); });
    if (victims.length > 0 && this.cooldown <= 0) this.trigger(world, victims);
  }
  private trigger(world: World, victims: Zombie[]): void {
    const { interval, damage, wear, shock = 0, blast } = this.config;
    this.cooldown = interval;
    this.pulse = 1;
    if (blast) world.combat.explode(this.owner, { radius: blast, zombies: damage, player: 35, structures: 0 }, { by: this.owner.defId });
    else victims.forEach((z) => world.combat.hurtZombie(z, { damage, angle: z.facing + Math.PI, knockback: 0, shock, burn: 0, by: this.owner.defId }));
    world.damageStructure(this.owner, wear);
  }
}

export class TurretBehavior extends Behavior<TurretConfig> {
  angle = 0;
  ammo = 0;
  private cooldown = 0;
  recoil = 0;
  override tick(world: World, dt: number): void {
    this.cooldown -= dt;
    this.recoil = Math.max(0, this.recoil - dt * 6);
    if (!this.owner.active || this.ammo <= 0) return;
    const target = this.acquire(world);
    if (!target) { this.angle += dt * 0.35; return; }
    const aim = Math.atan2(target.y - this.owner.y, target.x - this.owner.x);
    this.angle = turnTowards(this.angle, aim, dt * 6);
    if (this.cooldown <= 0 && Math.abs(angleDelta(this.angle, aim)) < 0.12) this.fire(world);
  }
  private acquire(world: World): Zombie | null {
    let best: Zombie | null = null;
    let nearest = this.config.range * (world.weather.state === 'fog' ? WEATHER.fogSight : 1);
    for (const z of world.zombies) {
      const d = dist(z, this.owner);
      if (d < nearest) { nearest = d; best = z; }
    }
    return best;
  }
  private fire(world: World): void {
    const { interval, damage, noise, ammo } = this.config;
    this.cooldown = interval;
    this.ammo -= 1;
    this.recoil = 1;
    world.noise.emit(this.owner, noise);
    world.combat.launch({ x: this.owner.x, y: this.owner.y, angle: this.angle, damage, velocity: 26, spread: 0.05, knockback: ammo === 'bolt' ? 2.5 : 0.5, burn: 0, shock: 0, high: true, by: this.owner.defId });
    world.events.emit('shot', { x: this.owner.x, y: this.owner.y, angle: this.angle, turret: true, core: ammo === 'bolt' ? 'crossbow' : 'nailer' });
  }
  override prompts(world: World): Prompt[] {
    const { ammo, magazine } = this.config;
    const room = magazine - this.ammo;
    return [{ id: 'load', enabled: room > 0 && world.player.bag.count(ammo) > 0, run: () => { this.ammo += world.player.bag.take(ammo, room); } }];
  }
  override status(): Status | null { return { id: 'ammo', params: { n: this.ammo, max: this.config.magazine } }; }
  override save(): unknown { return this.ammo; }
  override load(data: unknown): void { this.ammo = Number(data); }
}
