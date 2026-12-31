import { ZOMBIES } from '../../config/zombies';
import type { ZombieDef } from '../../config/types';
import type { Point } from '../core/math';
import type { Structure } from './Structure';

export type ZombieMode = 'wander' | 'investigate' | 'chase';

export class Zombie {
  readonly def: ZombieDef;
  hp: number;
  facing: number;
  mode: ZombieMode = 'wander';
  target: Point | null = null;
  vx = 0;
  vy = 0;
  pushX = 0;
  pushY = 0;
  /** Step cycle, used by the animation. */
  stride: number;
  attack = 0;
  /** The structure it is trying to bring down. */
  prey: Structure | null = null;
  cooldown = 0;
  stagger = 0;
  shock = 0;
  burn = 0;
  slow = 1;
  think = 0;
  lost = 0;
  /** Seconds of chase without getting anywhere, measured from the last place it moved away from. */
  stall = 0;
  private rest: Point;
  screamed = false;
  /** On the player's trail from any distance, like a horde, but on its own. */
  hunting = false;
  /** Who wounded it last: `player` or the type of defense. */
  hurtBy = 'player';
  constructor(readonly id: number, readonly kind: string, public x: number, public y: number, readonly horde: boolean, readonly look: number) {
    this.def = ZOMBIES[kind];
    this.hp = this.def.hp;
    this.facing = look * Math.PI * 2;
    this.stride = look * 10;
    if (horde) this.mode = 'chase';
    this.rest = { x, y };
  }
  /** Moving on, striking or being knocked about all count as not being stuck. */
  trackProgress(dt: number): void {
    const busy = this.mode !== 'chase' || this.attack > 0 || this.stagger > 0 || this.shock > 0;
    if (!busy && Math.hypot(this.x - this.rest.x, this.y - this.rest.y) < 0.6) { this.stall += dt; return; }
    this.stall = 0;
    this.rest = { x: this.x, y: this.y };
  }
  relocate({ x, y }: Point): void {
    Object.assign(this, { x, y, stall: 0 });
    this.rest = { x, y };
  }
  get alive(): boolean { return this.hp > 0; }
}
