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
  screamed = false;
  /** Who wounded it last: `player` or the type of defense. */
  hurtBy = 'player';
  constructor(readonly id: number, readonly kind: string, public x: number, public y: number, readonly horde: boolean, readonly look: number) {
    this.def = ZOMBIES[kind];
    this.hp = this.def.hp;
    this.facing = look * Math.PI * 2;
    this.stride = look * 10;
    if (horde) this.mode = 'chase';
  }
  get alive(): boolean { return this.hp > 0; }
}
