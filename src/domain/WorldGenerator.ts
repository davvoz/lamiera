import { WORLD } from '../config/balance';
import { LEGEND, PREFABS, type Prefab } from '../config/prefabs';
import { NODES } from '../config/nodes';
import { everyTile } from './core/Grid';
import { dist, type Rect } from './core/math';
import { type Ground, World } from './World';

interface Road { horizontal: boolean; at: number; width: number }
const ROADS: readonly Road[] = [{ horizontal: true, at: 43, width: 6 }, { horizontal: false, at: 58, width: 5 }];
/** [ruin, x, y] around the crossroads. */
const SITES: readonly (readonly [string, number, number])[] = [
  ['cottage', 36, 53], ['station', 66, 31], ['clinic', 66, 53], ['garage', 40, 30], ['shop', 45, 8], ['house', 12, 30], ['house', 72, 72],
  ['cottage', 14, 58], ['garage', 80, 12], ['shop', 34, 76], ['cottage', 74, 88], ['house', 14, 80],
];
const START = { x: 46.5, y: 52.5 };
const SCATTER: readonly (readonly [string, number])[] = [
  ['tree', 150], ['pine', 90], ['stump', 26], ['branches', 85], ['scrapheap', 85], ['shrub', 55], ['rubble', 42], ['slab', 12],
  ['barrel', 26], ['tires', 20], ['trash', 45], ['crate', 22], ['pallet', 20],
];
const ROADSIDE: readonly (readonly [string, number])[] = [['car', 13], ['van', 5], ['lamppost', 14], ['roadsign', 8], ['barrel', 8], ['tires', 7]];
/** Supplies guaranteed near the start, so that the first minutes work with any seed. */
const STARTER: readonly (readonly [string, number])[] = [['branches', 7], ['scrapheap', 6], ['tree', 6], ['shrub', 2], ['trash', 2], ['crate', 1], ['barrel', 1]];

export class WorldGenerator {
  private readonly world: World;
  constructor(seed: number) { this.world = new World(seed); }

  generate(): World {
    const { world } = this;
    world.player.x = START.x;
    world.player.y = START.y;
    this.paintGround();
    SITES.forEach(([id, x, y]) => this.stamp(PREFABS[id], x, y));
    STARTER.forEach(([id, count]) => this.scatter(id, count, () => [START.x + world.rng.range(-9, 9), START.y + world.rng.range(-4, 10)]));
    ROADSIDE.forEach(([id, count]) => this.scatter(id, count, () => this.roadPoint(id)));
    SCATTER.forEach(([id, count]) => this.scatter(id, count, () => [world.rng.range(3, WORLD.size - 4), world.rng.range(3, WORLD.size - 4)]));
    world.horde.populate(world);
    return world;
  }

  private paintGround(): void {
    const { ground, rng } = this.world;
    const patches = Array.from({ length: 34 }, () => ({ x: rng.range(0, WORLD.size), y: rng.range(0, WORLD.size), r: rng.range(4, 12) }));
    const everything: Rect = { x: 0, y: 0, w: WORLD.size, h: WORLD.size };
    everyTile(everything, (x, y) => {
      const kind: Ground = patches.some((p) => dist(p, { x, y }) < p.r) ? 'grass' : 'dirt';
      ground.fill({ x, y, w: 1, h: 1 }, kind);
      return true;
    });
    ROADS.forEach(({ horizontal, at, width }) => ground.fill(horizontal ? { x: 0, y: at, w: WORLD.size, h: width } : { x: at, y: 0, w: width, h: WORLD.size }, 'asphalt'));
  }

  private stamp(prefab: Prefab, ox: number, oy: number): void {
    const { world } = this;
    world.ground.fill({ x: ox - 1, y: oy - 1, w: prefab.rows[0].length + 2, h: prefab.rows.length + 2 }, prefab.ground);
    prefab.rows.forEach((row, dy) => [...row].forEach((mark, dx) => {
      const entry = LEGEND[mark];
      const isIndoor = mark !== ' ' && !(prefab.ground === 'concrete' && 'pbog'.includes(mark));
      if (isIndoor && !entry?.structure) world.addStructure('ruinfloor', ox + dx, oy + dy, 0, true);
      if (entry?.structure) this.addRuin(entry.structure, ox + dx, oy + dy, prefab.rows, dx, dy);
      if (entry?.node) world.addNode(entry.node, ox + dx, oy + dy, this.againstWall(prefab.rows, dx, dy));
    }));
  }

  private addRuin(id: string, x: number, y: number, rows: readonly string[], dx: number, dy: number): void {
    const vertical = '#wD'.includes(rows[dy - 1]?.[dx] ?? ' ') && '#wD'.includes(rows[dy + 1]?.[dx] ?? ' ');
    const s = this.world.addStructure(id, x, y, vertical ? 1 : 0, true);
    s.hp = s.def.hp * this.world.rng.range(0.35, 0.8);
  }

  /** Rotation that sets a piece of furniture against the nearest wall: 0 = wall to the north. */
  private againstWall(rows: readonly string[], x: number, y: number): number {
    const sides = [rows[y - 1]?.[x], rows[y]?.[x - 1], rows[y + 1]?.[x], rows[y]?.[x + 1]].map((c) => c ?? ' ');
    return Math.max(0, sides.findIndex((c) => '#w'.includes(c)));
  }

  private roadPoint(id: string): [number, number] {
    const { rng } = this.world;
    const road = rng.pick(ROADS);
    const along = rng.range(4, WORLD.size - 8);
    const verge = NODES[id].size[0] > 1 ? rng.range(0, road.width - 1) : rng.pick([-1.5, road.width + 0.5]);
    return road.horizontal ? [along, road.at + verge] : [road.at + verge, along];
  }

  private scatter(id: string, count: number, position: () => [number, number]): void {
    const { world } = this;
    for (let placed = 0, attempts = 0; placed < count && attempts < count * 8; attempts++) {
      const [px, py] = position().map(Math.floor);
      const rot = world.rng.int(0, 3);
      const [w, h] = NODES[id].size;
      const area: Rect = rot % 2 === 0 ? { x: px, y: py, w, h } : { x: px, y: py, w: h, h: w };
      if (!this.fits(id, area)) continue;
      world.addNode(id, px, py, rot);
      placed += 1;
    }
  }

  private fits(id: string, area: Rect): boolean {
    const { world } = this;
    const natural = ['tree', 'pine', 'stump', 'shrub', 'branches'].includes(id);
    const nearStart = NODES[id].solid && dist({ x: area.x, y: area.y }, START) < 3;
    return !nearStart && everyTile(area, (x, y) => {
      const ground = world.ground.get(x, y);
      const isOpen = x > 2 && y > 2 && x < WORLD.size - 3 && y < WORLD.size - 3 && !world.nodeGrid.get(x, y) && !world.body.get(x, y) && !world.floor.get(x, y);
      return isOpen && !(natural && (ground === 'asphalt' || ground === 'concrete'));
    });
  }
}
