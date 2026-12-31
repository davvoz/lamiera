import { BUILDING, DIGGING, PLAYER, WORLD } from '../../config/balance';
import { STRUCTURES } from '../../config/structures';
import type { Cost, StructureDef } from '../../config/types';
import { StorageBehavior } from '../behaviors/utility';
import { everyTile } from '../core/Grid';
import { distToRect, type Point, type Rect } from '../core/math';
import { footprint, type Structure } from '../model/Structure';
import type { World } from '../World';
import { layOrientations, nextOrientation } from './orientation';

/** What has to be in the bag to build or dig. */
type ToolProblem = 'hammer' | 'shovel';
export type PlaceProblem = ToolProblem | 'far' | 'occupied' | 'cost' | 'hard' | 'support' | 'you';
/** Why something already placed cannot be worked on, or moved. */
export type HandlingProblem = PlaceProblem | 'ruin' | 'dug' | 'horde' | 'gears' | 'tired';

/** Rules for building, moving, dismantling and repairing. */
export class Building {
  constructor(private readonly world: World) {}

  /** The reason why it cannot be built, or null if all is well. */
  problem(defId: string, x: number, y: number, rot: number): HandlingProblem | null {
    const def = STRUCTURES[defId];
    if (def.dug) return this.world.digging.problem(x, y);
    return this.toolProblem(def) ?? this.spotProblem(def, footprint(def, x, y, rot), null) ?? (this.world.crafting.stock().affords(def.cost) ? null : 'cost');
  }

  /** The tool missing to build this. What is built with bare hands takes one all the same to be handled later. */
  toolProblem(def: StructureDef, handling = false): ToolProblem | null {
    const { player } = this.world;
    if (def.dug) return player.hasShovel ? null : 'shovel';
    return (def.bare && !handling) || player.hasHammer ? null : 'hammer';
  }

  /** Is the spot fine? `own` is the structure being moved: its tiles count as free. */
  private spotProblem(def: StructureDef, area: Rect, own: Structure | null): PlaceProblem | null {
    if (this.tooFar(area)) return 'far';
    if (!everyTile(area, (x, y) => this.free(def, x, y, own))) return 'occupied';
    if (def.layer === 'roof' && !this.supported(area)) return 'support';
    return def.solid && this.crushesSomeone(area) ? 'you' : null;
  }

  private tooFar(area: Rect): boolean { return distToRect(this.world.player, area) > PLAYER.buildRange; }

  /** The reason why it cannot be worked on, or null if all is well. */
  workProblem(structure: Structure): HandlingProblem | null {
    const { def, rect } = structure;
    return this.toolProblem(def, true) ?? (this.tooFar(rect) ? 'far' : null);
  }

  /** Stowed tools go back to the player: if they do not fit, room must be made first. A trench takes soil to be filled in. */
  dismantleProblem(structure: Structure): HandlingProblem | null {
    if (structure.def.dug) return this.workProblem(structure) ?? (this.world.crafting.stock().affords(DIGGING.refill) ? null : 'cost');
    const stowed = structure.find(StorageBehavior)?.gears.length ?? 0;
    return this.workProblem(structure) ?? (stowed > 0 && stowed > this.world.crafting.gearRoom ? 'gears' : null);
  }

  /** Moving is free, so it is not allowed while a horde is on; ruins are rooted to the ground. */
  private fixedProblem(structure: Structure): HandlingProblem | null {
    if (structure.wild) return 'ruin';
    if (structure.def.dug) return 'dug';
    return this.world.horde.active ? 'horde' : null;
  }

  liftProblem(structure: Structure): HandlingProblem | null { return this.fixedProblem(structure) ?? this.workProblem(structure); }

  /** Once lifted, only the distance of the new spot counts: it can be carried far. */
  moveProblem(structure: Structure, x: number, y: number, rot: number): HandlingProblem | null {
    const fixed = this.fixedProblem(structure);
    if (fixed) return fixed;
    if (!this.world.player.hasHammer) return 'hammer';
    return this.spotProblem(structure.def, footprint(structure.def, x, y, rot), structure);
  }

  /** `turned`: rotated by hand while it was being carried. */
  move(structure: Structure, x: number, y: number, rot: number, turned = false): boolean {
    if (this.moveProblem(structure, x, y, rot)) return false;
    const [pose] = layOrientations(this.world, structure.def, [{ x, y }], { rot, turned }, structure);
    this.world.relocateStructure(structure, x, y, pose.rot, pose.turned);
    this.world.noise.emit(structure, 6);
    return true;
  }

  /** Places a whole stroke, tile by tile. Trenches are only marked: digging them takes time. */
  lay(defId: string, tiles: readonly Point[], rot: number, turned = false): void {
    if (STRUCTURES[defId].dug) { this.world.digging.trace(tiles); return; }
    const poses = layOrientations(this.world, STRUCTURES[defId], tiles, { rot, turned });
    tiles.forEach(({ x, y }, i) => this.place(defId, x, y, poses[i].rot, poses[i].turned));
  }

  place(defId: string, x: number, y: number, rot: number, turned = false): boolean {
    if (STRUCTURES[defId].dug) return this.world.digging.trace([{ x, y }]);
    if (this.problem(defId, x, y, rot) || !this.world.crafting.stock().spend(STRUCTURES[defId].cost)) return false;
    const structure = this.world.addStructure(defId, x, y, rot);
    structure.settle(x, y, rot, turned);
    this.world.noise.emit(structure, 6);
    this.world.events.emit('placed', { id: defId, structure });
    return true;
  }

  private free(def: StructureDef, x: number, y: number, own: Structure | null): boolean {
    const { border, size } = WORLD;
    if (x < border || y < border || x >= size - border || y >= size - border) return false;
    if (def.layer !== 'roof' && this.world.nodeGrid.get(x, y)) return false;
    const there = this.world.layer(def.layer).get(x, y);
    return there === null || there === own;
  }

  /** A roof holds within a few tiles of a wall. */
  private supported(area: Rect): boolean {
    const r = BUILDING.roofSupport;
    return !everyTile({ x: area.x - r, y: area.y - r, w: r * 2 + 1, h: r * 2 + 1 }, (x, y) => !this.world.body.get(x, y)?.def.joins);
  }

  private crushesSomeone(area: Rect): boolean {
    const touches = (p: Point, radius: number): boolean => distToRect(p, area) < radius;
    return touches(this.world.player, PLAYER.radius * 0.8) || this.world.zombies.some((z) => touches(z, z.def.radius * 0.8));
  }

  refund(structure: Structure): Cost {
    const share = structure.hp / structure.def.hp > 0.5 ? BUILDING.refund : BUILDING.damagedRefund;
    return Object.fromEntries(Object.entries(structure.def.cost).map(([id, qty]): [string, number] => [id, Math.max(qty > 1 ? 1 : 0, Math.floor(qty * share))]).filter(([, qty]) => qty > 0));
  }

  dismantle(structure: Structure): boolean {
    const { world } = this;
    if (this.dismantleProblem(structure)) return false;
    if (structure.def.dug) world.crafting.stock().spend(DIGGING.refill);
    Object.entries(this.refund(structure)).forEach(([id, qty]) => world.give(id, qty, structure));
    const storage = structure.find(StorageBehavior);
    storage?.inventory.entries().forEach(([id, qty]) => world.give(id, qty, structure));
    [...storage?.gears ?? []].forEach((gear) => storage?.handBack(world, gear));
    world.removeStructure(structure, false);
    return true;
  }

  turnProblem(structure: Structure): HandlingProblem | null {
    if (structure.wild) return 'ruin';
    return structure.def.dug ? 'dug' : this.workProblem(structure);
  }

  /** A quarter turn; if there is no room, half a turn on the same tiles. Wall pieces have rules of their own. */
  turn(structure: Structure): boolean {
    if (this.turnProblem(structure)) return false;
    const { def, rect: { x, y } } = structure;
    if (def.joins) {
      const { rot, turned } = nextOrientation(this.world, structure);
      this.world.relocateStructure(structure, x, y, rot, turned);
      return true;
    }
    const quarter = structure.rot + 1;
    this.world.relocateStructure(structure, x, y, (this.fitsTurned(structure, quarter) ? quarter : quarter + 1) % 4);
    return true;
  }

  private fitsTurned(structure: Structure, rot: number): boolean {
    const { def, rect } = structure;
    if (rect.w === rect.h) return true;
    const area = footprint(def, rect.x, rect.y, rot);
    const clear = everyTile(area, (x, y) => this.free(def, x, y, structure));
    return clear && !(def.solid && this.crushesSomeone(area));
  }

  repairCost(structure: Structure): Cost {
    const missing = Math.min(BUILDING.repairStep, 1 - structure.hp / structure.def.hp);
    const [id, qty] = Object.entries(structure.def.cost)[0];
    return { [id]: Math.max(1, Math.round(qty * missing * BUILDING.repairShare)) };
  }

  repairProblem(structure: Structure): HandlingProblem | null {
    if (structure.def.dug) return 'dug';
    return this.workProblem(structure) ?? (this.world.crafting.stock().affords(this.repairCost(structure)) ? null : 'cost');
  }

  repair(structure: Structure): boolean {
    const { crafting, events } = this.world;
    const intact = structure.hp >= structure.def.hp;
    if (intact || this.workProblem(structure) || !crafting.stock().spend(this.repairCost(structure))) return false;
    structure.hp = Math.min(structure.def.hp, structure.hp + structure.def.hp * BUILDING.repairStep);
    events.emit('repaired', { structure });
    return true;
  }
}
