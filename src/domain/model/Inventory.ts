import { ITEMS } from '../../config/items';
import type { Cost } from '../../config/types';

export class Inventory {
  private readonly counts = new Map<string, number>();
  constructor(readonly capacity: number, initial: Cost = {}) { Object.entries(initial).forEach(([id, qty]) => this.add(id, qty)); }

  count(id: string): number { return this.counts.get(id) ?? 0; }
  entries(): [string, number][] { return [...this.counts.entries()]; }
  get weight(): number { return this.entries().reduce((sum, [id, qty]) => sum + ITEMS[id].weight * qty, 0); }
  add(id: string, qty: number): void { if (qty > 0) this.counts.set(id, this.count(id) + qty); }

  /** Toglie fino a `qty` e restituisce quanto ha tolto davvero. */
  take(id: string, qty: number): number {
    const taken = Math.min(qty, this.count(id));
    const left = this.count(id) - taken;
    if (left > 0) this.counts.set(id, left);
    else this.counts.delete(id);
    return taken;
  }

  moveTo(other: Inventory, id: string, qty: number): number {
    const unit = ITEMS[id].weight;
    const room = Math.max(0, Math.floor((other.capacity - other.weight) / unit + 1e-6));
    const moved = this.take(id, Math.min(qty, room));
    other.add(id, moved);
    return moved;
  }
  toJSON(): Record<string, number> { return Object.fromEntries(this.counts); }
}

/** Più inventari visti come una sola scorta: zaino e casse vicine. */
export class Stock {
  constructor(private readonly sources: readonly Inventory[]) {}
  count(id: string): number { return this.sources.reduce((sum, source) => sum + source.count(id), 0); }
  affords(cost: Cost): boolean { return Object.entries(cost).every(([id, qty]) => this.count(id) >= qty); }
  spend(cost: Cost): boolean {
    if (!this.affords(cost)) return false;
    for (const [id, qty] of Object.entries(cost)) {
      let left = qty;
      for (const source of this.sources) left -= source.take(id, left);
    }
    return true;
  }
}
