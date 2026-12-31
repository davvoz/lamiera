import { STRUCTURES } from '../config/structures';
import type { Layer, StructureCategory } from '../config/types';
import { clamp, type Point } from '../domain/core/math';
import { footprint, type Structure } from '../domain/model/Structure';
import { areaOf, supplyZones, type Zone, zoneOf } from '../domain/systems/areas';
import type { Building, HandlingProblem } from '../domain/systems/Building';
import { layOrientations, type Orientation, panelTurn } from '../domain/systems/orientation';
import type { World } from '../domain/World';

/** What can be done to something already built. */
export type Handling = 'relocate' | 'rotate' | 'repair' | 'dismantle';
/** Where the mouse points: the point in the world, the one where the click started and the structure seen there. */
export interface Pointing { cursor: Point; pressed: Point; seen: Structure | null }
/** A tile the piece in hand would take, and how it would stand there. */
export interface Spot { x: number; y: number; ok: boolean; rot: number }
const MAX_DRAG = 40;
const LAYERS: readonly Layer[] = ['body', 'floor', 'roof'];

/** State of build mode: what is being placed and where, and which structure has its menu open. */
export class BuildMode {
  active = false;
  category: StructureCategory = 'build';
  selected: string | null = null;
  rot = 0;
  /** The piece in hand has been rotated: a door no longer follows the wall it is brought to. */
  private byHand = false;
  spots: Spot[] = [];
  /** Why the piece in hand cannot be placed here. */
  problem: HandlingProblem | null = null;
  /** The structure under the cursor. */
  target: Structure | null = null;
  /** The clicked structure: its menu is open. */
  chosen: Structure | null = null;
  /** Everything on the clicked tile, one piece per layer. */
  stack: readonly Structure[] = [];
  /** Where the menu sits: it stays put even if the object shifts by half a tile when it turns. */
  anchor: Point = { x: 0, y: 0 };
  /** The lifted object: it stays where it is until it is placed elsewhere. */
  carried: Structure | null = null;
  private dragFrom: Point | null = null;
  /** The tile just built on: until the mouse leaves it, what has gone well must not look like a mistake. */
  private laid: Point | null = null;
  private tile: Point = { x: 0, y: 0 };
  /** Requested from the menu or by a key: lasts one frame. */
  private request: Handling | null = null;

  /** The type of structure in hand, new or lifted. */
  get held(): string | null { return this.carried?.defId ?? this.selected; }

  /** The layer of what is being handled. */
  get working(): Layer { return this.held ? STRUCTURES[this.held].layer : this.chosen?.def.layer ?? 'body'; }

  /** The structure whose area is of interest: the one with its menu open or, without a menu, the one pointed at. */
  get subject(): Structure | null { return this.chosen ?? this.target; }

  /** On the ground: how far the structure in hand, clicked or pointed at reaches, and where the one in hand would get power. */
  zones(world: World): { own: Zone[]; supply: Zone[] } {
    const { held, subject } = this;
    const id = held ?? subject?.defId;
    if (!id) return { own: [], supply: [] };
    const area = areaOf(world, id);
    const rects = held ? this.spots.map(({ x, y }) => footprint(STRUCTURES[held], x, y, this.rot)) : [subject].flatMap((s) => (s ? [s.rect] : []));
    return { own: area ? rects.map((rect) => zoneOf(area, rect)) : [], supply: held ? supplyZones(world, held, this.carried) : [] };
  }

  toggle(): void { if (this.active) this.exit(); else this.active = true; }
  exit(): void { Object.assign(this, { active: false, spots: [], target: null, problem: null, request: null }); this.release(); }
  choose(id: string): void { const next = this.selected === id ? null : id; this.release(); this.selected = next; }
  /** Applies to the structure whose menu is open or, with no menu, to the one pointed at. A piece in hand can only be rotated. */
  act(action: Handling): void {
    if (!this.held) this.request = this.active ? action : null;
    else if (action === 'rotate') {
      // The next turn from the one on the screen, which for a door may be that of the wall.
      this.rot = ((this.spots[0]?.rot ?? this.rot) + 1) % 4;
      this.byHand = true;
    }
  }
  /** Opens the menu of another layer of the same tile. */
  focus(structure: Structure): void { this.chosen = structure; }

  /** Right click: first drops what is in hand or closes the menu, then leaves. */
  cancel(): void { if (this.held || this.chosen) this.release(); else this.exit(); }

  private release(): void { Object.assign(this, { selected: null, carried: null, chosen: null, stack: [], dragFrom: null, laid: null, spots: [], byHand: false }); }

  update(world: World, { cursor, pressed, seen }: Pointing, mouse: { clicked: boolean; released: boolean }, free: boolean): void {
    this.target = null;
    this.spots = [];
    this.problem = null;
    const { request } = this;
    this.request = null;
    const clicked = mouse.clicked && free;
    // Something may have destroyed it in the meantime.
    if (this.carried && !world.structures.has(this.carried.id)) this.carried = null;
    if (this.chosen && !world.structures.has(this.chosen.id)) this.chosen = null;
    if (this.held) this.updateHeld(world, this.held, cursor, pressed, { clicked, released: mouse.released });
    else this.updateTarget(world, free ? seen : null, cursor, clicked, request);
  }

  private updateHeld(world: World, id: string, cursor: Point, pressed: Point, mouse: { clicked: boolean; released: boolean }): void {
    const def = STRUCTURES[id];
    const [w, h] = this.rot % 2 === 0 ? def.size : [def.size[1], def.size[0]];
    const tileAt = (p: Point): Point => ({ x: Math.floor(p.x - (w - 1) / 2), y: Math.floor(p.y - (h - 1) / 2) });
    const tile = tileAt(cursor);
    if (mouse.clicked) this.dragFrom = tileAt(pressed);
    if (this.restsOn(tile)) return;
    const from = this.dragFrom ?? tile;
    const tiles = def.drag && !this.carried ? this.stroke(from, tile, def.layer !== 'body') : [tile];
    this.problem = this.problemAt(world, id, tile);
    const wanted: Orientation = { rot: this.rot, turned: this.byHand };
    const poses = layOrientations(world, def, tiles, wanted, this.carried);
    this.spots = tiles.map((t, i) => ({ ...t, ok: this.problemAt(world, id, t) === null, rot: poses[i].rot }));
    if (!mouse.released || !this.dragFrom) return;
    this.dragFrom = null;
    if (!this.carried) this.lay(world, id, tiles, tile);
    else if (world.building.move(this.carried, tile.x, tile.y, this.rot, this.byHand)) this.carried = null;
  }

  /** Is the mouse still where the last piece went, and doing nothing? */
  private restsOn({ x, y }: Point): boolean {
    if (this.dragFrom || this.laid?.x !== x || this.laid.y !== y) this.laid = null;
    return this.laid !== null;
  }

  private lay(world: World, id: string, tiles: readonly Point[], under: Point): void {
    const allowed = this.problem === null;
    world.building.lay(id, tiles, this.rot, this.byHand);
    if (allowed && world.layer(STRUCTURES[id].layer).get(under.x, under.y)) this.laid = under;
  }

  private problemAt(world: World, id: string, { x, y }: Point): HandlingProblem | null {
    return this.carried ? world.building.moveProblem(this.carried, x, y, this.rot) : world.building.problem(id, x, y, this.rot);
  }

  /** Walls follow a line, floors and roofs fill a rectangle. */
  private stroke(from: Point, to: Point, area: boolean): Point[] {
    const horizontal = Math.abs(to.x - from.x) >= Math.abs(to.y - from.y);
    const end = area ? to : { x: horizontal ? to.x : from.x, y: horizontal ? from.y : to.y };
    const tiles: Point[] = [];
    for (let y = Math.min(from.y, end.y); y <= Math.max(from.y, end.y); y++) {
      for (let x = Math.min(from.x, end.x); x <= Math.max(from.x, end.x); x++) if (tiles.length < MAX_DRAG) tiles.push({ x, y });
    }
    return tiles;
  }

  private updateTarget(world: World, seen: Structure | null, cursor: Point, clicked: boolean, request: Handling | null): void {
    this.target = seen;
    if (clicked) this.inspect(world, seen, cursor);
    const subject = this.chosen ?? seen;
    if (request && subject) this.handle(world, subject, cursor, request);
    if (this.chosen) this.stack = this.stackAt(world, this.chosen);
  }

  private inspect(world: World, structure: Structure | null, cursor: Point): void {
    this.chosen = structure;
    if (!structure) return;
    const { x, y, w, h } = structure.rect;
    this.tile = { x: Math.floor(clamp(cursor.x, x, x + w - 1)), y: Math.floor(clamp(cursor.y, y, y + h - 1)) };
    this.anchor = { x: structure.x, y: structure.y };
    this.stack = this.stackAt(world, structure);
  }

  private stackAt(world: World, chosen: Structure): Structure[] {
    return LAYERS.map((id) => (id === chosen.def.layer ? chosen : world.layer(id).get(this.tile.x, this.tile.y))).filter((s) => s !== null);
  }

  /** If it cannot be done, the open menu explains why. */
  private handle(world: World, structure: Structure, cursor: Point, action: Handling): void {
    const { building } = world;
    if (this.problemOf(building, action, structure)) {
      if (!this.chosen) this.inspect(world, structure, cursor);
      return;
    }
    switch (action) {
      case 'relocate': this.lift(world, structure); break;
      case 'rotate': building.turn(structure); break;
      case 'repair': building.repair(structure); break;
      case 'dismantle': building.dismantle(structure); this.chosen = null; break;
    }
  }

  problemOf(building: Building, action: Handling, structure: Structure): HandlingProblem | null {
    switch (action) {
      case 'relocate': return building.liftProblem(structure);
      case 'rotate': return building.turnProblem(structure);
      case 'repair': return building.repairProblem(structure);
      case 'dismantle': return building.dismantleProblem(structure);
    }
  }

  private lift(world: World, structure: Structure): void {
    this.release();
    this.carried = structure;
    this.rot = structure.def.panel ? panelTurn(world, structure) : structure.rot;
  }
}
