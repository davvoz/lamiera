import { STRUCTURES } from '../config/structures';
import type { Layer, StructureCategory } from '../config/types';
import { clamp, type Point } from '../domain/core/math';
import type { Structure } from '../domain/model/Structure';
import type { Building, HandlingProblem } from '../domain/systems/Building';
import type { World } from '../domain/World';

/** Cosa si può fare a ciò che è già costruito. */
export type Handling = 'relocate' | 'rotate' | 'repair' | 'dismantle';
/** Dove punta il mouse: il punto del mondo, quello in cui è iniziato il clic e la struttura che si vede lì. */
export interface Pointing { cursor: Point; pressed: Point; seen: Structure | null }
export interface Spot { x: number; y: number; ok: boolean }
const MAX_DRAG = 40;
const LAYERS: readonly Layer[] = ['body', 'floor', 'roof'];

/** Stato della modalità costruzione: cosa si posa e dove, e su quale struttura è aperto il menu. */
export class BuildMode {
  active = false;
  category: StructureCategory = 'build';
  selected: string | null = null;
  rot = 0;
  spots: Spot[] = [];
  /** Perché il pezzo in mano non si può posare qui. */
  problem: HandlingProblem | null = null;
  /** La struttura sotto il cursore. */
  target: Structure | null = null;
  /** La struttura cliccata: il suo menu è aperto. */
  chosen: Structure | null = null;
  /** Tutto ciò che c'è sulla casella cliccata, un pezzo per strato. */
  stack: readonly Structure[] = [];
  /** Dove sta il menu: fermo anche se l'oggetto, girando, si sposta di mezza casella. */
  anchor: Point = { x: 0, y: 0 };
  /** L'oggetto sollevato: resta dov'è finché non lo si posa altrove. */
  carried: Structure | null = null;
  private dragFrom: Point | null = null;
  private tile: Point = { x: 0, y: 0 };
  /** Chiesto dal menu o da un tasto: vale per un fotogramma. */
  private request: Handling | null = null;

  /** Il tipo di struttura in mano, nuova o sollevata. */
  get held(): string | null { return this.carried?.defId ?? this.selected; }

  /** Lo strato di ciò che si sta maneggiando. */
  get working(): Layer { return this.held ? STRUCTURES[this.held].layer : this.chosen?.def.layer ?? 'body'; }

  toggle(): void { if (this.active) this.exit(); else this.active = true; }
  exit(): void { Object.assign(this, { active: false, spots: [], target: null, problem: null, request: null }); this.release(); }
  choose(id: string): void { const next = this.selected === id ? null : id; this.release(); this.selected = next; }
  /** Vale per la struttura col menu aperto o, senza menu, per quella indicata. Un pezzo in mano si può solo girare. */
  act(action: Handling): void {
    if (!this.held) this.request = this.active ? action : null;
    else if (action === 'rotate') this.rot = (this.rot + 1) % 4;
  }
  /** Apre il menu di un altro strato della stessa casella. */
  focus(structure: Structure): void { this.chosen = structure; }

  /** Clic destro: prima lascia ciò che si ha in mano o chiude il menu, poi esce. */
  cancel(): void { if (this.held || this.chosen) this.release(); else this.exit(); }

  private release(): void { Object.assign(this, { selected: null, carried: null, chosen: null, stack: [], dragFrom: null, spots: [] }); }

  update(world: World, { cursor, pressed, seen }: Pointing, mouse: { clicked: boolean; released: boolean }, free: boolean): void {
    this.target = null;
    this.spots = [];
    this.problem = null;
    const { request } = this;
    this.request = null;
    const clicked = mouse.clicked && free;
    // Nel frattempo qualcuno può averlo distrutto.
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
    const from = this.dragFrom ?? tile;
    const tiles = def.drag && !this.carried ? this.stroke(from, tile, def.layer !== 'body') : [tile];
    this.problem = this.problemAt(world, id, tile);
    this.spots = tiles.map((t) => ({ ...t, ok: this.problemAt(world, id, t) === null }));
    if (!mouse.released || !this.dragFrom) return;
    this.dragFrom = null;
    tiles.forEach((t) => this.put(world, id, t));
  }

  private problemAt(world: World, id: string, { x, y }: Point): HandlingProblem | null {
    return this.carried ? world.building.moveProblem(this.carried, x, y, this.rot) : world.building.problem(id, x, y, this.rot);
  }

  private put(world: World, id: string, { x, y }: Point): void {
    if (!this.carried) world.building.place(id, x, y, this.rot);
    else if (world.building.move(this.carried, x, y, this.rot)) this.carried = null;
  }

  /** I muri seguono una fila, pavimenti e tetti riempiono un rettangolo. */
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

  /** Se non si può, il menu aperto spiega perché. */
  private handle(world: World, structure: Structure, cursor: Point, action: Handling): void {
    const { building } = world;
    if (this.problemOf(building, action, structure)) {
      if (!this.chosen) this.inspect(world, structure, cursor);
      return;
    }
    switch (action) {
      case 'relocate': this.lift(structure); break;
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

  private lift(structure: Structure): void {
    this.release();
    this.carried = structure;
    this.rot = structure.rot;
  }
}
