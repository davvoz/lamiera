import { PLAYER, VITALS } from '../../config/balance';
import { type Point, turnTowards } from '../core/math';
import type { Player } from '../model/Player';
import { moveCircle } from './movement';
import type { World } from '../World';

export class PlayerMotion {
  private step = 0;

  dodge(world: World): void {
    const { player } = world;
    if (!player.alive || player.dodgeCooldown > 0 || player.vitals.energy < PLAYER.dodge.energy) return;
    const { moveX, moveY } = player.intent;
    player.dodgeAngle = Math.hypot(moveX, moveY) > 0.1 ? Math.atan2(moveY, moveX) : player.facing;
    player.dodge = PLAYER.dodge.seconds;
    player.dodgeCooldown = PLAYER.dodge.cooldown;
    player.change('energy', -PLAYER.dodge.energy);
    world.cancelTask();
    // You do not dive with a cart in your hands.
    world.towing.release();
    world.events.emit('dodge', {});
  }

  update(world: World, dt: number): void {
    const { player } = world;
    const { intent } = player;
    player.guard = intent.attack ? PLAYER.turn.guardSeconds : Math.max(0, player.guard - dt);
    player.dodgeCooldown = Math.max(0, player.dodgeCooldown - dt);
    player.hurt = Math.max(0, player.hurt - dt * 2.5);
    const length = Math.hypot(intent.moveX, intent.moveY);
    if (length > 0.1) world.cancelTask();
    if (player.task || !player.alive) { player.vx = 0; player.vy = 0; return; }
    const sprinting = intent.sprint && !player.aiming && length > 0.1 && player.vitals.energy > 3;
    const speed = this.speed(world, sprinting);
    const goal = this.heading(player);
    const blend = 1 - Math.exp(-dt * 16);
    player.vx += (goal.x * speed - player.vx) * blend;
    player.vy += (goal.y * speed - player.vy) * blend;
    if (sprinting) player.change('energy', -VITALS.sprintEnergy * dt);
    this.advance(world, dt, sprinting);
    this.turn(player, goal, dt);
  }

  /** Desired direction, of length 1 or 0; during a dodge it is the starting one. */
  private heading(player: Player): Point {
    if (player.dodge > 0) return { x: Math.cos(player.dodgeAngle), y: Math.sin(player.dodgeAngle) };
    const { moveX, moveY } = player.intent;
    const length = Math.hypot(moveX, moveY);
    return length > 0.1 ? { x: moveX / length, y: moveY / length } : { x: 0, y: 0 };
  }

  /** Looks where it walks; turns towards the target only to strike. */
  private turn(player: Player, goal: Point, dt: number): void {
    if (player.dodge <= 0 && player.aiming) player.facing = turnTowards(player.facing, player.aimAngle, PLAYER.turn.aiming * dt);
    else if (goal.x !== 0 || goal.y !== 0) player.facing = turnTowards(player.facing, Math.atan2(goal.y, goal.x), PLAYER.turn.walking * dt);
  }

  private speed(world: World, sprinting: boolean): number {
    const { player } = world;
    if (player.dodge > 0) return PLAYER.dodge.speed;
    const slowed = world.slowsPlayer(Math.floor(player.x), Math.floor(player.y)) ? 0.5 : 1;
    return PLAYER.speed * slowed * world.towing.pace * (sprinting ? PLAYER.sprint : 1) * (player.overweight ? PLAYER.overweightFactor : 1);
  }

  private advance(world: World, dt: number, sprinting: boolean): void {
    const { player } = world;
    player.dodge = Math.max(0, player.dodge - dt);
    moveCircle(player, player.vx * dt, player.vy * dt, PLAYER.radius, (x, y) => world.blocksPlayer(x, y));
    this.step += Math.hypot(player.vx, player.vy) * dt;
    if (this.step < 1.5) return;
    this.step = 0;
    world.noise.emit(player, sprinting ? PLAYER.sprintNoise : PLAYER.footstepNoise);
    world.events.emit('footstep', { x: player.x, y: player.y });
  }
}
