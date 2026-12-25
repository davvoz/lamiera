import { NODES } from '../../config/nodes';
import type { NodeDef } from '../../config/types';
import type { Rect } from '../core/math';

export class ResourceNode {
  readonly def: NodeDef;
  readonly rect: Rect;
  hp: number;
  searched = false;
  /** Quota di materiale già consegnata, per oggetto. */
  readonly given: Record<string, number> = {};
  constructor(readonly id: number, readonly defId: string, x: number, y: number, readonly rot: number) {
    this.def = NODES[defId];
    const [w, h] = this.def.size;
    this.rect = rot % 2 === 0 ? { x, y, w, h } : { x, y, w: h, h: w };
    this.hp = this.def.hp;
  }
  get x(): number { return this.rect.x + this.rect.w / 2; }
  get y(): number { return this.rect.y + this.rect.h / 2; }
  get lootable(): boolean { return this.def.loot !== undefined && !this.searched; }

  /** Danneggia e restituisce i materiali che si staccano, in proporzione. */
  harvest(damage: number): [string, number][] {
    this.hp = Math.max(0, this.hp - damage);
    const share = 1 - this.hp / this.def.hp;
    return Object.entries(this.def.yields).map(([item, total]): [string, number] => {
      const due = Math.floor(total * share + 1e-6) - (this.given[item] ?? 0);
      this.given[item] = (this.given[item] ?? 0) + due;
      return [item, due];
    }).filter(([, qty]) => qty > 0);
  }
}
