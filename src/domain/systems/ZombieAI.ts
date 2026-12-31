import { WEATHER, WORLD } from '../../config/balance';
import { ZOMBIE_AI } from '../../config/zombies';
import { dist, type Point, turnTowards } from '../core/math';
import type { Structure } from '../model/Structure';
import type { Zombie } from '../model/Zombie';
import type { World } from '../World';
import { FlowField } from './FlowField';
import { moveCircle } from './movement';
import { SabotageField } from './SabotageField';

const WINDUP = 0.45;

export class ZombieAI {
  private readonly field = new FlowField(WORLD.size);
  private readonly sabotage = new SabotageField();
  private refresh = 0;
  /** Starts as true: the first map computed is the one towards the player. */
  private sabotageTurn = true;
  private readonly buckets = new Map<number, Zombie[]>();

  update(world: World, dt: number): void {
    this.refresh -= dt;
    if (this.refresh <= 0 && world.zombies.some((z) => z.mode === 'chase')) this.findPaths(world);
    this.indexBuckets(world.zombies);
    world.zombies.forEach((z) => this.updateOne(world, z, dt));
    world.zombies = world.zombies.filter((z) => z.alive);
  }

  /** The two maps alternate: together they would weigh on the same frame. */
  private findPaths(world: World): void {
    this.refresh = ZOMBIE_AI.pathRefresh / 2;
    this.sabotageTurn = !this.sabotageTurn;
    if (this.sabotageTurn) this.sabotage.refresh(world);
    else this.field.compute(world, [world.player]);
  }

  /** Brings the paths to the player up to date, before asking `reaches`. */
  survey(world: World): void { this.field.compute(world, [world.player]); }
  /** Whether a zombie can get from here to the player, breaking structures if need be. */
  reaches(p: Point): boolean { return this.field.reaches(p); }

  /** Zombies within a radius, from the grid of the last step. */
  near(p: Point, radius: number): Zombie[] {
    const found: Zombie[] = [];
    for (let y = Math.floor(p.y - radius); y <= Math.floor(p.y + radius); y++) {
      for (let x = Math.floor(p.x - radius); x <= Math.floor(p.x + radius); x++) {
        this.buckets.get(y * WORLD.size + x)?.forEach((z) => { if (z.alive && dist(z, p) <= radius) found.push(z); });
      }
    }
    return found;
  }

  indexBuckets(zombies: readonly Zombie[]): void {
    this.buckets.clear();
    zombies.forEach((z) => {
      const key = Math.floor(z.y) * WORLD.size + Math.floor(z.x);
      const bucket = this.buckets.get(key);
      if (bucket) bucket.push(z);
      else this.buckets.set(key, [z]);
    });
  }

  private updateOne(world: World, z: Zombie, dt: number): void {
    // A trap or a blast may have already finished it off in this step.
    if (!z.alive) return;
    this.sufferEffects(world, z, dt);
    if (!z.alive) return;
    z.think -= dt;
    if (z.think <= 0) {
      z.think = 0.25 + z.look * 0.15;
      this.perceive(world, z);
    }
    if (z.attack > 0) this.continueAttack(world, z, dt);
    else if (z.stagger <= 0 && z.shock <= 0) this.act(world, z, dt);
    else { z.vx = 0; z.vy = 0; }
    this.move(world, z, dt);
    z.trackProgress(dt);
    z.slow = 1;
  }

  private sufferEffects(world: World, z: Zombie, dt: number): void {
    z.cooldown -= dt;
    z.stagger -= dt;
    z.shock -= dt;
    if (z.burn <= 0) return;
    z.burn -= dt;
    z.hp -= 9 * dt;
    if (z.hp <= 0) world.combat.slay(z, z.facing);
  }

  private perceive(world: World, z: Zombie): void {
    if (z.horde || z.hunting) return;
    const seen = world.player.alive && dist(z, world.player) < z.def.sight * (world.weather.state === 'fog' ? WEATHER.fogSight : 1);
    if (seen) { z.mode = 'chase'; z.lost = 0; return; }
    if (z.mode === 'chase') {
      z.lost += 0.3;
      if (z.lost < ZOMBIE_AI.loseSight) return;
      z.mode = 'wander';
      z.target = null;
    }
    const sound = world.noise.heardFrom(z);
    if (sound) { z.mode = 'investigate'; z.target = sound; }
  }

  private act(world: World, z: Zombie, dt: number): void {
    if (z.mode === 'chase') this.chase(world, z, dt);
    else this.roam(world, z, dt);
  }

  private chase(world: World, z: Zombie, dt: number): void {
    const { player } = world;
    const d = dist(z, player);
    if (z.def.scream && !z.screamed && d < 9) this.scream(world, z);
    const reach = z.def.radius + 0.75;
    if (player.alive && d < reach) {
      z.facing = turnTowards(z.facing, Math.atan2(player.y - z.y, player.x - z.x), dt * 9);
      if (z.cooldown <= 0) this.startAttack(world, z);
      z.vx = 0;
      z.vy = 0;
      return;
    }
    const target = this.sabotage.reach(z);
    if (target) { this.wreck(world, z, target, dt); return; }
    const tile = (this.sabotage.guides(z) ? this.sabotage.field : this.field).next(z);
    if (!tile) { this.steer(z, player, 1, dt); return; }
    const obstacle = world.obstacle(tile.x, tile.y);
    if (obstacle) this.breakThrough(world, z, obstacle, dt);
    else this.steer(z, { x: tile.x + 0.5, y: tile.y + 0.5 }, z.horde ? ZOMBIE_AI.hordeSpeed : 1, dt);
  }

  /** The saboteur stops in front of the machine and tears it apart. */
  private wreck(world: World, z: Zombie, target: Structure, dt: number): void {
    z.facing = turnTowards(z.facing, Math.atan2(target.y - z.y, target.x - z.x), dt * 9);
    z.vx = 0;
    z.vy = 0;
    if (z.cooldown <= 0) this.startAttack(world, z, target);
  }

  private breakThrough(world: World, z: Zombie, obstacle: Structure, dt: number): void {
    const near = { x: Math.min(Math.max(z.x, obstacle.rect.x), obstacle.rect.x + obstacle.rect.w), y: Math.min(Math.max(z.y, obstacle.rect.y), obstacle.rect.y + obstacle.rect.h) };
    this.steer(z, near, 1, dt);
    if (dist(z, near) < z.def.radius + 0.35 && z.cooldown <= 0) {
      z.vx = 0;
      z.vy = 0;
      this.startAttack(world, z, obstacle);
    }
  }

  private roam(world: World, z: Zombie, dt: number): void {
    if (z.target && dist(z, z.target) < 1) { z.target = null; z.mode = 'wander'; }
    if (!z.target) {
      if (!world.rng.chance(dt * 0.25)) { z.vx = 0; z.vy = 0; return; }
      const angle = world.rng.range(0, Math.PI * 2);
      z.target = { x: z.x + Math.cos(angle) * ZOMBIE_AI.wanderRadius, y: z.y + Math.sin(angle) * ZOMBIE_AI.wanderRadius };
    }
    this.steer(z, z.target, z.mode === 'investigate' ? 0.9 : 0.4, dt);
    const ahead = { x: Math.floor(z.x + Math.cos(z.facing) * 0.7), y: Math.floor(z.y + Math.sin(z.facing) * 0.7) };
    if (!world.blocksZombie(ahead.x, ahead.y)) return;
    const wall = world.obstacle(ahead.x, ahead.y);
    if (z.mode === 'investigate' && wall && !wall.wild) { if (z.cooldown <= 0) this.startAttack(world, z, wall); } else z.target = null;
  }

  private steer(z: Zombie, to: Point, factor: number, dt: number): void {
    z.facing = turnTowards(z.facing, Math.atan2(to.y - z.y, to.x - z.x), dt * 7);
    const speed = z.def.speed * factor * z.slow;
    z.vx = Math.cos(z.facing) * speed;
    z.vy = Math.sin(z.facing) * speed;
  }

  private startAttack(world: World, z: Zombie, prey: Structure | null = null): void {
    z.prey = prey;
    z.attack = 0.0001;
    z.cooldown = z.def.interval;
    world.events.emit('zombieAttack', { zombie: z });
  }

  private continueAttack(world: World, z: Zombie, dt: number): void {
    const before = z.attack;
    z.attack += dt / 0.7;
    z.vx = 0;
    z.vy = 0;
    if (before < WINDUP && z.attack >= WINDUP) this.land(world, z);
    if (z.attack >= 1) z.attack = 0;
  }

  private land(world: World, z: Zombie): void {
    if (z.def.burst) { world.combat.fall(z, z.facing); return; }
    if (dist(z, world.player) < z.def.radius + 0.95) { world.combat.hurtPlayer(world, z.def.damage, z.kind); return; }
    if (z.prey && world.structures.has(z.prey.id)) world.damageStructure(z.prey, z.def.structureDamage);
  }

  private scream(world: World, z: Zombie): void {
    z.screamed = true;
    world.noise.emit(z, z.def.scream ?? 0, 2);
    world.events.emit('zombieScream', { zombie: z });
  }

  /** Two at a gap would push each other away forever: after a while the one in front stops giving way. */
  private elbows(z: Zombie, other: Zombie): boolean {
    if (z.stall < ZOMBIE_AI.elbowRoom) return false;
    const ahead = this.field.costAt(other) - this.field.costAt(z);
    return ahead > 0 || (ahead === 0 && z.id < other.id);
  }

  private move(world: World, z: Zombie, dt: number): void {
    let sx = 0;
    let sy = 0;
    this.near(z, z.def.radius + 0.6).forEach((other) => {
      const d = dist(z, other);
      if (other === z || d < 1e-4 || this.elbows(z, other)) return;
      const overlap = z.def.radius + other.def.radius + 0.12 - d;
      if (overlap <= 0) return;
      const share = (other.def.mass / (z.def.mass + other.def.mass)) * overlap * ZOMBIE_AI.separation * 2;
      sx += ((z.x - other.x) / d) * share;
      sy += ((z.y - other.y) / d) * share;
    });
    moveCircle(z, (z.vx + sx + z.pushX) * dt, (z.vy + sy + z.pushY) * dt, z.def.radius * 0.9, (x, y) => world.blocksZombie(x, y));
    z.stride += Math.hypot(z.vx, z.vy) * dt;
    const damping = Math.exp(-dt * 7);
    z.pushX *= damping;
    z.pushY *= damping;
  }

}
