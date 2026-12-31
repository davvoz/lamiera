import { STRUCTURES } from '../../config/structures';
import type { StructureDef } from '../../config/types';
import { createBehavior } from '../behaviors/registry';
import type { Behavior } from '../behaviors/Behavior';
import type { Rect } from '../core/math';

export function footprint(def: StructureDef, x: number, y: number, rot: number): Rect {
  const [w, h] = def.size;
  return rot % 2 === 0 ? { x, y, w, h } : { x, y, w: h, h: w };
}

export class Structure {
  readonly def: StructureDef;
  private area: Rect;
  private quarter: number;
  private byHand = false;
  readonly behaviors: readonly Behavior[];
  hp: number;
  on = true;
  powered = false;
  constructor(readonly id: number, readonly defId: string, x: number, y: number, rot: number, readonly wild = false) {
    this.def = STRUCTURES[defId];
    this.quarter = rot;
    this.area = footprint(this.def, x, y, rot);
    this.hp = this.def.hp;
    this.behaviors = (this.def.behaviors ?? []).map((config) => createBehavior(this, config));
  }
  get rect(): Rect { return this.area; }
  /** Quarter turns, 0..3. */
  get rot(): number { return this.quarter; }
  /** A wall piece rotated by hand no longer follows its neighbours. */
  get turned(): boolean { return this.byHand; }
  /** For a structure already on the grid use `World.relocateStructure`: the grids must know about it too. */
  settle(x: number, y: number, rot: number, turned: boolean): void {
    this.quarter = rot;
    this.byHand = turned;
    this.area = footprint(this.def, x, y, rot);
  }
  get x(): number { return this.rect.x + this.rect.w / 2; }
  get y(): number { return this.rect.y + this.rect.h / 2; }
  /** Switched on, powered and with its fire alive, for whatever needs it. */
  get active(): boolean { return this.on && (this.def.watts === undefined || this.powered) && this.behaviors.every((b) => b.sustains); }
  get solid(): boolean { return this.def.solid && this.behaviors.every((b) => b.blocks); }
  has(type: abstract new (...args: never[]) => Behavior): boolean { return this.behaviors.some((behavior) => behavior instanceof type); }
  find<T extends Behavior>(type: abstract new (...args: never[]) => T): T | undefined {
    return this.behaviors.find((behavior): behavior is T => behavior instanceof type);
  }
}
