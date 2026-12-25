import { BUILDING, PLAYER, WORLD } from '../../config/balance';
import { STRUCTURES } from '../../config/structures';
import type { Cost, StructureDef } from '../../config/types';
import { StorageBehavior } from '../behaviors/utility';
import { everyTile } from '../core/Grid';
import { distToRect, type Point, type Rect } from '../core/math';
import { footprint, type Structure } from '../model/Structure';
import type { World } from '../World';
import { nextOrientation } from './orientation';

export type PlaceProblem = 'far' | 'occupied' | 'cost' | 'hammer' | 'support' | 'you';
/** Perché non si può lavorare su ciò che è già posato, o spostarlo. */
export type HandlingProblem = PlaceProblem | 'ruin' | 'horde' | 'gears';

/** Regole di costruzione, spostamento, smontaggio e riparazione. */
export class Building {
  constructor(private readonly world: World) {}

  /** Il motivo per cui non si può costruire, o null se va bene. */
  problem(defId: string, x: number, y: number, rot: number): PlaceProblem | null {
    const def = STRUCTURES[defId];
    const { player, crafting } = this.world;
    if (!def.bare && !player.hasHammer) return 'hammer';
    return this.spotProblem(def, footprint(def, x, y, rot), null) ?? (crafting.stock().affords(def.cost) ? null : 'cost');
  }

  /** Il posto va bene? `own` è la struttura che si sta spostando: le sue caselle contano come libere. */
  private spotProblem(def: StructureDef, area: Rect, own: Structure | null): PlaceProblem | null {
    if (this.tooFar(area)) return 'far';
    if (!everyTile(area, (x, y) => this.free(def, x, y, own))) return 'occupied';
    if (def.layer === 'roof' && !this.supported(area)) return 'support';
    return def.solid && this.crushesSomeone(area) ? 'you' : null;
  }

  private tooFar(area: Rect): boolean { return distToRect(this.world.player, area) > PLAYER.buildRange; }

  /** Il motivo per cui non ci si può lavorare, o null se va bene. */
  workProblem(structure: Structure): HandlingProblem | null {
    if (!this.world.player.hasHammer) return 'hammer';
    return this.tooFar(structure.rect) ? 'far' : null;
  }

  /** Gli attrezzi riposti tornano in mano: se non ci stanno, prima si fa posto. */
  dismantleProblem(structure: Structure): HandlingProblem | null {
    const stowed = structure.find(StorageBehavior)?.gears.length ?? 0;
    return this.workProblem(structure) ?? (stowed > 0 && stowed > this.world.crafting.gearRoom ? 'gears' : null);
  }

  /** Spostare è gratis, quindi non vale a orda in corso; le rovine sono piantate a terra. */
  private fixedProblem(structure: Structure): HandlingProblem | null {
    if (structure.wild) return 'ruin';
    return this.world.horde.active ? 'horde' : null;
  }

  liftProblem(structure: Structure): HandlingProblem | null { return this.fixedProblem(structure) ?? this.workProblem(structure); }

  /** Una volta sollevato, conta solo la distanza del posto nuovo: lo si può portare lontano. */
  moveProblem(structure: Structure, x: number, y: number, rot: number): HandlingProblem | null {
    const fixed = this.fixedProblem(structure);
    if (fixed) return fixed;
    if (!this.world.player.hasHammer) return 'hammer';
    return this.spotProblem(structure.def, footprint(structure.def, x, y, rot), structure);
  }

  move(structure: Structure, x: number, y: number, rot: number): boolean {
    if (this.moveProblem(structure, x, y, rot)) return false;
    this.world.relocateStructure(structure, x, y, rot);
    this.world.noise.emit(structure, 6);
    return true;
  }

  place(defId: string, x: number, y: number, rot: number): boolean {
    if (this.problem(defId, x, y, rot) || !this.world.crafting.stock().spend(STRUCTURES[defId].cost)) return false;
    const structure = this.world.addStructure(defId, x, y, rot);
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

  /** Un tetto regge entro qualche casella da un muro. */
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
    Object.entries(this.refund(structure)).forEach(([id, qty]) => world.give(id, qty, structure));
    const storage = structure.find(StorageBehavior);
    storage?.inventory.entries().forEach(([id, qty]) => world.give(id, qty, structure));
    [...storage?.gears ?? []].forEach((gear) => storage?.handBack(world, gear));
    world.removeStructure(structure, false);
    return true;
  }

  turnProblem(structure: Structure): HandlingProblem | null { return structure.wild ? 'ruin' : this.workProblem(structure); }

  /** Un quarto di giro; se non c'è spazio, mezzo giro sulle stesse caselle. I pezzi di muro hanno regole loro. */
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
