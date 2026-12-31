import { DIGGING, FISTS, MELEE_ARC } from '../../config/balance';
import type { Blast, GearStats } from '../../config/types';
import { HUMAN_LOOT, ZOMBIE_AI } from '../../config/zombies';
import { angleDelta, dist, distToRect, type Point, type Rect, rectCenter } from '../core/math';
import type { Gear } from '../model/Gear';
import type { ResourceNode } from '../model/ResourceNode';
import type { Zombie } from '../model/Zombie';
import type { ImpactKind } from '../events';
import type { World } from '../World';

/** `by`: the type of defense that strikes; absent if it is the player. */
export interface Hit { damage: number; angle: number; knockback: number; burn: number; shock: number; by?: string }
export interface Shot { x: number; y: number; angle: number; damage: number; velocity: number; spread: number; knockback: number; burn: number; shock: number; high?: boolean; by?: string }
export interface Projectile extends Hit { x: number; y: number; vx: number; vy: number; life: number; high: boolean }

const TOOL_SURFACE: Record<string, ImpactKind> = { chop: 'wood', smash: 'stone', salvage: 'metal', dig: 'ground' };
const HIT_AT = 0.38;

export class Combat {
  projectiles: Projectile[] = [];
  constructor(private readonly world: World) {}

  update(world: World, dt: number): void {
    this.updateAttack(world, dt);
    this.projectiles.forEach((p) => this.fly(world, p, dt));
    this.projectiles = this.projectiles.filter((p) => p.life > 0);
  }

  private updateAttack(world: World, dt: number): void {
    const { player } = world;
    player.cooldown = Math.max(0, player.cooldown - dt);
    const speed = (player.gear?.stats ?? FISTS).speed;
    if (player.swing < 1 && player.gear?.blueprint !== 'ranged') {
      const before = player.swing;
      player.swing = Math.min(1, player.swing + dt * speed);
      if (before < HIT_AT && player.swing >= HIT_AT) this.strike(world);
    } else player.swing = Math.min(1, player.swing + dt * 6);
    if (!player.intent.attack || player.cooldown > 0 || !player.alive || player.task) return;
    if (player.gear?.blueprint === 'ranged') this.shoot(world, player.gear);
    else {
      player.swing = 0;
      player.cooldown = 1 / speed;
      world.events.emit('swing', { gear: player.gear });
    }
  }

  private strike(world: World): void {
    const { player } = world;
    const stats = player.gear?.stats ?? FISTS;
    const inArc = (p: Point, reach: number): boolean =>
      dist(p, player) < reach && (dist(p, player) < 0.5 || Math.abs(angleDelta(player.facing, Math.atan2(p.y - player.y, p.x - player.x))) < MELEE_ARC);
    const victims = world.zombiesNear(player, stats.reach + 1).filter((z) => inArc(z, stats.reach + z.def.radius + 0.25));
    world.noise.emit(player, stats.noise);
    if (victims.length > 0) {
      victims.toSorted((a, b) => dist(a, player) - dist(b, player)).slice(0, 3).forEach((z, i) => this.hurtZombie(z, {
        damage: stats.damage * player.tier.damage * (i === 0 ? 1 : 0.6),
        angle: Math.atan2(z.y - player.y, z.x - player.x), knockback: stats.knockback, burn: stats.burn, shock: stats.shock,
      }));
      this.wearDown(world);
      return;
    }
    const node = this.nodeInFront(world, stats);
    if (node) this.hitNode(world, node, stats[node.def.tool]);
  }

  private nodeInFront(world: World, stats: GearStats): ResourceNode | null {
    const { reach } = stats;
    const { player } = world;
    const front = { x: player.x + Math.cos(player.facing) * 0.7, y: player.y + Math.sin(player.facing) * 0.7 };
    const facing = (rect: Rect): boolean => distToRect(front, rect) < reach * 0.6 && distToRect(player, rect) < reach + 0.3
      && (distToRect(front, rect) < 0.25 || Math.abs(angleDelta(player.facing, Math.atan2(rectCenter(rect).y - player.y, rectCenter(rect).x - player.x))) < 1.3);
    const struck = world.nodesNear(player, 4).filter((n) => !n.def.pick && stats[n.def.tool] > 0 && facing(n.rect)).sort((a, b) => distToRect(front, a.rect) - distToRect(front, b.rect));
    return struck.find((n) => n === player.intent.focus) ?? struck[0] ?? null;
  }

  private hitNode(world: World, node: ResourceNode, power: number): void {
    const { player } = world;
    const at = { x: Math.min(Math.max(player.x, node.rect.x), node.rect.x + node.rect.w), y: Math.min(Math.max(player.y, node.rect.y), node.rect.y + node.rect.h) };
    node.harvest(power).forEach(([item, qty]) => world.give(item, qty, at));
    world.events.emit('nodeHit', { node, x: at.x, y: at.y, tool: node.def.tool });
    world.events.emit('impact', { x: at.x, y: at.y, angle: player.facing, kind: TOOL_SURFACE[node.def.tool] });
    if (node.def.tool === 'dig') player.change('energy', -DIGGING.energy);
    this.wearDown(world);
    if (node.hp > 0) return;
    world.removeNode(node);
    world.digging.open(node);
  }

  private wearDown(world: World): void {
    const { player } = world;
    const { gear } = player;
    if (!gear?.use()) return;
    player.drop(gear);
    world.events.emit('gearBroken', { gear });
  }

  private shoot(world: World, gear: Gear): void {
    const { player } = world;
    const { stats, ammo = '' } = gear;
    player.cooldown = 1 / stats.speed;
    if (player.bag.take(ammo, 1) === 0) { world.events.emit('dryFire', {}); return; }
    player.swing = 0;
    // The strike goes where you aim, even if the body is still finishing its turn.
    const angle = player.aimAngle;
    const muzzle = { x: player.x + Math.cos(angle) * 0.55, y: player.y + Math.sin(angle) * 0.55 };
    for (let i = 0; i < Math.round(stats.pellets); i++) {
      this.launch({ ...muzzle, angle, damage: stats.damage * player.tier.damage, velocity: stats.velocity, spread: stats.spread, knockback: stats.knockback, burn: stats.burn, shock: stats.shock });
    }
    world.noise.emit(player, stats.noise);
    world.events.emit('shot', { ...muzzle, angle, turret: false, core: gear.core });
    this.wearDown(world);
  }

  launch(shot: Shot): void {
    const angle = shot.angle + this.world.rng.range(-shot.spread, shot.spread);
    this.projectiles.push({ ...shot, angle, vx: Math.cos(angle) * shot.velocity, vy: Math.sin(angle) * shot.velocity, life: 1, high: shot.high ?? false });
  }

  private fly(world: World, p: Projectile, dt: number): void {
    const steps = Math.ceil((Math.hypot(p.vx, p.vy) * dt) / 0.25);
    for (let i = 0; i < steps && p.life > 0; i++) {
      p.x += (p.vx * dt) / steps;
      p.y += (p.vy * dt) / steps;
      this.collide(world, p);
    }
    p.life -= dt;
  }

  private collide(world: World, p: Projectile): void {
    const victim = world.zombiesNear(p, 1).find((z) => dist(z, p) < z.def.radius + 0.12);
    if (victim) {
      this.hurtZombie(victim, p);
      p.life = 0;
      return;
    }
    if (p.high || !world.stopsShots(Math.floor(p.x), Math.floor(p.y))) return;
    world.events.emit('impact', { x: p.x, y: p.y, angle: p.angle + Math.PI, kind: 'metal' });
    p.life = 0;
  }

  hurtZombie(z: Zombie, hit: Hit): void {
    const { world } = this;
    if (!z.alive) return;
    const armor = z.def.armor ?? 0;
    const damage = Math.max(hit.damage * ZOMBIE_AI.armorLeak, hit.damage - armor);
    z.hp -= damage;
    z.hurtBy = hit.by ?? 'player';
    z.pushX += (Math.cos(hit.angle) * hit.knockback) / z.def.mass;
    z.pushY += (Math.sin(hit.angle) * hit.knockback) / z.def.mass;
    if (hit.knockback > 0) z.stagger = ZOMBIE_AI.stagger / z.def.mass;
    z.shock = Math.max(z.shock, hit.shock / z.def.mass);
    z.burn = Math.max(z.burn, hit.burn > 0 ? 3 : 0);
    if (z.mode !== 'chase') { z.mode = 'chase'; z.lost = 0; }
    world.events.emit('zombieHit', { zombie: z, damage, angle: hit.angle });
    if (z.alive) return;
    this.slay(z, hit.angle);
    this.dropLoot(world, z);
  }

  /** A zombie finished off by the player, by their defenses or by fire. */
  slay(z: Zombie, angle: number): void {
    this.world.player.kills += 1;
    this.fall(z, angle, z.hurtBy);
  }

  /** It dies, and if it is a bloater it bursts. Those that burst by themselves do not count as kills. */
  fall(z: Zombie, angle: number, by: string | null = null): void {
    z.hp = Math.min(0, z.hp);
    this.world.events.emit('zombieDied', { zombie: z, angle, by });
    if (z.def.burst) this.explode(z, z.def.burst, { gore: true, by: by ?? z.kind });
  }

  private dropLoot(world: World, z: Zombie): void {
    if (dist(z, world.player) > 3 || !world.rng.chance(HUMAN_LOOT.chance)) return;
    const [item, qty] = world.rng.pick(HUMAN_LOOT.items);
    world.give(item, qty, z);
  }

  /** `gore`: a body bursts, without flames. */
  explode(at: Point, blast: Blast, { gore = false, by }: { gore?: boolean; by?: string } = {}): void {
    const { world } = this;
    const { radius } = blast;
    const fade = (d: number): number => 1 - d / (radius * 1.4);
    world.events.emit('explosion', { x: at.x, y: at.y, radius, gore });
    world.noise.emit(at, 34, 1.5);
    world.zombiesNear(at, radius).forEach((z) => {
      this.hurtZombie(z, { damage: blast.zombies * fade(dist(z, at)), angle: Math.atan2(z.y - at.y, z.x - at.x), knockback: 9, burn: gore ? 0 : 1, shock: 0, by });
    });
    if (blast.structures > 0) world.structuresNear(at, radius).forEach((s) => world.damageStructure(s, blast.structures * fade(distToRect(at, s.rect))));
    if (dist(world.player, at) < radius) this.hurtPlayer(world, blast.player, gore ? 'bloated' : 'blast');
  }

  /** `by`: see `playerDied`. */
  hurtPlayer(world: World, amount: number, by = 'wounds'): void {
    const { player } = world;
    if (!player.alive || player.dodge > 0) return;
    player.change('health', -amount);
    player.change('morale', -amount * 0.18);
    player.hurt = 1;
    world.cancelTask();
    world.events.emit('playerHurt', { amount });
    world.checkDeath(by);
  }
}
