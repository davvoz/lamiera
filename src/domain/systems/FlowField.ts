import { ZOMBIE_AI } from '../../config/zombies';
import type { Point } from '../core/math';
import { NEIGHBOURS, TileHeap } from '../core/TileHeap';
import type { World } from '../World';

const WALL = Infinity;

/**
 * Distance of every tile from the targets. A structure costs as much as it takes to bring it down:
 * the horde finds the weak point of the fortress by itself.
 */
export class FlowField {
  private readonly cost: Float64Array;
  private readonly enter: Float64Array;
  private readonly size: number;
  constructor(size: number) {
    this.size = size;
    this.cost = new Float64Array(size * size).fill(WALL);
    this.enter = new Float64Array(size * size);
  }

  compute(world: World, targets: readonly Point[]): void {
    const { size, cost, enter } = this;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) enter[y * size + x] = this.enterCost(world, x, y);
    cost.fill(WALL);
    const heap = new TileHeap();
    targets.forEach((target) => {
      const start = Math.floor(target.y) * size + Math.floor(target.x);
      cost[start] = 0;
      heap.push(0, start);
    });
    while (!heap.empty) {
      const key = heap.lowest;
      const tile = heap.pop();
      if (key <= cost[tile]) this.relax(heap, tile, key);
    }
  }

  /** The most convenient neighbouring tile to reach, or null if already there. */
  next(p: Point): Point | null {
    const x = Math.floor(p.x);
    const y = Math.floor(p.y);
    let best = this.at(x, y);
    let result: Point | null = null;
    for (const [dx, dy] of NEIGHBOURS) {
      const value = this.at(x + dx, y + dy);
      if (value < best && this.walkable(x, y, dx, dy)) { best = value; result = { x: x + dx, y: y + dy }; }
    }
    return result;
  }

  /** False from a pocket closed off by trees, rocks or wrecks, which zombies do not break. */
  reaches(p: Point): boolean { return this.costAt(p) < WALL; }
  costAt(p: Point): number { return this.at(Math.floor(p.x), Math.floor(p.y)); }

  private at(x: number, y: number): number { return x < 0 || y < 0 || x >= this.size || y >= this.size ? WALL : this.cost[y * this.size + x]; }

  /** The hottest loop of the game: plain indices, nothing created along the way. */
  private relax(heap: TileHeap, tile: number, key: number): void {
    const { size, cost, enter } = this;
    const x = tile % size;
    const y = (tile - x) / size;
    for (let i = 0; i < NEIGHBOURS.length; i++) {
      const step = NEIGHBOURS[i];
      const toX = x + step[0];
      const toY = y + step[1];
      if (!this.inside(toX, toY)) continue;
      const next = toY * size + toX;
      const total = key + step[2] * enter[next];
      if (total < cost[next] && this.walkable(x, y, step[0], step[1])) {
        cost[next] = total;
        heap.push(total, next);
      }
    }
  }

  /** Diagonal moves do not cut corners. */
  private walkable(x: number, y: number, dx: number, dy: number): boolean {
    if (dx === 0 || dy === 0) return true;
    return this.enter[y * this.size + x + dx] === 1 && this.enter[(y + dy) * this.size + x] === 1 && this.enter[(y + dy) * this.size + x + dx] === 1;
  }
  private inside(x: number, y: number): boolean { return x >= 0 && y >= 0 && x < this.size && y < this.size; }

  private enterCost(world: World, x: number, y: number): number {
    if (world.nodeGrid.get(x, y)?.def.solid) return WALL;
    const structure = world.body.get(x, y);
    if (structure?.def.solid) return 2 + structure.hp / ZOMBIE_AI.structureCost;
    // Trenches cost the time they take: the horde looks for a bridge or a gap, but never stops in front of one.
    return structure ? 1 / (world.pitAt(x, y)?.drag ?? 1) : 1;
  }
}
