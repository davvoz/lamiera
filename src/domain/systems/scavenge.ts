import { SCAVENGE, WORLD } from '../../config/balance';
import { LOOT } from '../../config/nodes';
import { ZOMBIES } from '../../config/zombies';
import { dist, type Point } from '../core/math';
import type { World } from '../World';

const DEBRIS: readonly (readonly [string, number])[] = [['branches', 5], ['scrapheap', 5], ['shrub', 3], ['trash', 3], ['tree', 2], ['crate', 1]];
const COMMON_SPOILS = 'spoils';

/** Hands over what a loot table decides. */
export function rollLoot(world: World, tableId: string, at: Point): void {
  const { rng } = world;
  const table = LOOT[tableId];
  for (let i = rng.int(...table.rolls); i > 0; i--) {
    const [id, min, max] = rng.weighted(table.items, (entry) => entry[3]);
    world.give(id, rng.int(min, max), at);
  }
}

/** Wind and passers-by bring new stuff: the world never runs out completely. */
export function scatterAtDawn(world: World): void {
  const { rng } = world;
  for (let i = 0; i < SCAVENGE.perDawn; i++) {
    const x = rng.int(4, WORLD.size - 5);
    const y = rng.int(4, WORLD.size - 5);
    const nearBase = [...world.structures.values()].some((s) => !s.wild && dist(s, { x, y }) < SCAVENGE.safeRadius);
    const taken = world.nodeGrid.get(x, y) ?? world.body.get(x, y) ?? world.floor.get(x, y);
    if (!nearBase && !taken && dist(world.player, { x, y }) > 6) world.addNode(rng.weighted(DEBRIS, (d) => d[1])[0], x, y, rng.int(0, 3));
  }
}

/** What the fallen were carrying, where they fell. Returns how many piles it placed. */
export function dropSpoils(world: World, fallen: readonly (Point & { kind: string })[]): number {
  let dropped = 0;
  fallen.forEach((f) => {
    const spot = freeTile(world, f);
    if (!spot) return;
    world.addNode(ZOMBIES[f.kind].spoils ?? COMMON_SPOILS, spot.x, spot.y, world.rng.int(0, 3));
    dropped += 1;
  });
  return dropped;
}

/** The next horde tramples what nobody picked up. */
export function clearSpoils(world: World): void {
  const piles = new Set([COMMON_SPOILS, ...Object.values(ZOMBIES).flatMap((z) => z.spoils ?? [])]);
  [...world.nodes.values()].filter((n) => piles.has(n.defId)).forEach((n) => world.removeNode(n));
}

/** The nearest free tile, within a few steps. */
function freeTile(world: World, p: Point): Point | null {
  const [cx, cy] = [Math.floor(p.x), Math.floor(p.y)];
  const r = SCAVENGE.spoilsReach;
  const inside = (v: number): boolean => v >= WORLD.border && v < WORLD.size - WORLD.border;
  const tiles: Point[] = [];
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) if (inside(x) && inside(y) && !world.nodeGrid.get(x, y) && !world.body.get(x, y)) tiles.push({ x, y });
  }
  return tiles.toSorted((a, b) => dist(a, { x: cx, y: cy }) - dist(b, { x: cx, y: cy }))[0] ?? null;
}
