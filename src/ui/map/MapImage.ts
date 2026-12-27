import type { Rect } from '../../domain/core/math';
import type { ResourceNode } from '../../domain/model/ResourceNode';
import type { Structure } from '../../domain/model/Structure';
import type { Ground, World } from '../../domain/World';

/** Side of a tile on the sheet, in pixels. */
const PX = 8;
/** Inks on canvas: what you built yourself is in rust. */
export const INK = { mine: '#b23f1b', ruin: '#46331f', tree: '#66692f', wreck: '#6d5640', road: '#82704f' } as const;
const GROUND: Record<Ground, string> = { dirt: '#bba172', grass: '#a9a063', asphalt: INK.road, concrete: '#cab78f' };
const FLOOR = { mine: '#d09a64', ruin: '#a58a63' } as const;
const TRENCH = '#54402c';
const TREES = new Set(['tree', 'pine']);
/** What changes the drawing. */
const CHANGES = ['placed', 'structureMoved', 'structureRemoved', 'hitched', 'unhitched', 'nodeAdded', 'nodeRemoved'] as const;

function sheet(size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = size * PX;
  canvas.height = size * PX;
  return { canvas, ctx: canvas.getContext('2d')! };
}

/** The map sheet: the terrain is painted only once, the rest when something changes. */
export class MapImage {
  private static readonly drawn = new WeakMap<World, MapImage>();
  /** Every world has its own sheet, shared by minimap and full-size map. */
  static of(world: World): HTMLCanvasElement {
    const image = MapImage.drawn.get(world) ?? new MapImage(world);
    MapImage.drawn.set(world, image);
    return image.refresh();
  }

  private readonly terrain: HTMLCanvasElement;
  private readonly page: ReturnType<typeof sheet>;
  private stale = true;

  private constructor(private readonly world: World) {
    this.terrain = this.paintTerrain();
    this.page = sheet(world.ground.size);
    CHANGES.forEach((event) => world.events.on(event, () => { this.stale = true; }));
  }

  private refresh(): HTMLCanvasElement {
    if (this.stale) this.paint();
    this.stale = false;
    return this.page.canvas;
  }

  private paintTerrain(): HTMLCanvasElement {
    const { ground } = this.world;
    const { canvas, ctx } = sheet(ground.size);
    for (let y = 0; y < ground.size; y++) {
      for (let x = 0; x < ground.size; x++) {
        ctx.fillStyle = GROUND[ground.get(x, y) ?? 'dirt'];
        ctx.fillRect(x * PX, y * PX, PX, PX);
      }
    }
    return canvas;
  }

  private paint(): void {
    const { world, page: { ctx } } = this;
    ctx.drawImage(this.terrain, 0, 0);
    const structures = [...world.structures.values()];
    structures.filter((s) => s.def.layer === 'floor').forEach((s) => this.block(s.rect, s.wild ? FLOOR.ruin : FLOOR.mine, 0));
    world.nodes.forEach((node) => { if (node.def.solid) this.node(node); });
    structures.filter((s) => s.def.layer === 'body').forEach((s) => this.structure(s));
  }

  private node(node: ResourceNode): void {
    if (!TREES.has(node.defId)) { this.block(node.rect, INK.wreck, 1); return; }
    const { ctx } = this.page;
    ctx.fillStyle = INK.tree;
    ctx.beginPath();
    ctx.arc(node.x * PX, node.y * PX, PX * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Walls touch each other, objects stay detached. */
  private structure(s: Structure): void {
    if (s.def.dug) this.block(s.rect, TRENCH, 0);
    else this.block(s.rect, s.wild ? INK.ruin : INK.mine, s.def.joins ? 0 : 1.5);
  }

  private block({ x, y, w, h }: Rect, color: string, inset: number): void {
    const { ctx } = this.page;
    ctx.fillStyle = color;
    ctx.fillRect(x * PX + inset, y * PX + inset, w * PX - inset * 2, h * PX - inset * 2);
  }
}
