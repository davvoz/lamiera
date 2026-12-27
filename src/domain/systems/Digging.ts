import { DIGGING, WORLD } from '../../config/balance';
import { dist, type Point } from '../core/math';
import type { ResourceNode } from '../model/ResourceNode';
import type { World } from '../World';
import type { HandlingProblem } from './Building';
import { rollLoot } from './scavenge';

/** Tiles to dig are marked first; the player then digs them one by one, and each becomes a trench. */
export class Digging {
  constructor(private readonly world: World) {}

  /** The mark on a tile, if there is one. */
  private site(x: number, y: number): ResourceNode | null {
    const node = this.world.nodeGrid.get(x, y);
    return node?.def.becomes ? node : null;
  }

  /** Why this tile cannot be dug, or null if all is well. */
  problem(x: number, y: number): HandlingProblem | null {
    const { player, ground, nodeGrid, body, floor } = this.world;
    const { border, size } = WORLD;
    if (!player.hasShovel) return 'shovel';
    if (this.site(x, y)) return null;
    if (x < border || y < border || x >= size - border || y >= size - border) return 'occupied';
    if (nodeGrid.get(x, y) ?? body.get(x, y) ?? floor.get(x, y)) return 'occupied';
    return DIGGING.sites[ground.get(x, y) ?? ''] ? null : 'hard';
  }

  /** Marks the tiles and sets to work. Going over tiles that are all marked already takes the marks away. */
  trace(tiles: readonly Point[]): boolean {
    const { world } = this;
    const fit = tiles.filter(({ x, y }) => this.problem(x, y) === null);
    if (fit.length === 0) return false;
    const fresh = fit.filter(({ x, y }) => !this.site(x, y));
    if (fresh.length === 0) {
      fit.forEach(({ x, y }) => { const mark = this.site(x, y); if (mark) world.removeNode(mark); });
      return true;
    }
    fresh.forEach(({ x, y }) => world.addNode(DIGGING.sites[world.ground.get(x, y) ?? ''], x, y));
    world.orders.dig();
    return true;
  }

  /** The next tile to dig: the nearest one, so that the work goes on in a row. */
  next(): ResourceNode | null {
    const { nodes, player } = this.world;
    let best: ResourceNode | null = null;
    nodes.forEach((node) => { if (node.def.becomes && (!best || dist(node, player) < dist(best, player))) best = node; });
    return best;
  }

  /** The last strike has landed: out comes what was buried, and the hole stays. */
  open(node: ResourceNode): void {
    const { world } = this;
    const { becomes, buried } = node.def;
    if (!becomes) return;
    if (buried) rollLoot(world, buried, node);
    const structure = world.addStructure(becomes, node.rect.x, node.rect.y, 0);
    world.events.emit('placed', { id: becomes, structure });
  }
}
