import { BUILDING } from '../../config/balance';
import type { Cost } from '../../config/types';
import type { Structure } from '../model/Structure';
import type { World } from '../World';

export type MendProblem = 'hammer' | 'horde' | 'intact' | 'cost';
export interface MendRefusal { readonly problem: MendProblem }
/** What gets fixed, how much it costs and how much stays broken. */
export interface MendPlan { readonly targets: Structure[]; readonly cost: Cost; readonly left: number }

const wholeUnits = (owed: Cost): Cost => Object.fromEntries(Object.entries(owed).map(([id, qty]) => [id, Math.ceil(qty - 1e-6)]));

/** Repairs the whole shelter in one go, paying for materials as by hand but without rounding up at every scratch. */
export class Maintenance {
  constructor(private readonly world: World) {}

  /** What the player built, wherever it is; ruins are born broken and are repaired only by hand. Walls and defenses first, then the most battered. */
  damaged(): Structure[] {
    const vital = (s: Structure): number => Number(s.def.seals === true || s.def.cat === 'defense');
    const health = (s: Structure): number => s.hp / s.def.hp;
    return [...this.world.structures.values()].filter((s) => s.hp < s.def.hp && !s.wild).sort((a, b) => vital(b) - vital(a) || health(a) - health(b));
  }

  /** The bill for repairing everything, whether the materials are there or not. */
  estimate(): MendPlan { return this.plan(() => true); }

  /** Adds one piece at a time as long as the total bill can be paid; whatever costs too much is skipped. */
  private plan(affords: (cost: Cost) => boolean): MendPlan {
    const damaged = this.damaged();
    let owed: Cost = {};
    const targets = damaged.filter((s) => {
      const [id, qty] = Object.entries(s.def.cost)[0];
      const next = { ...owed, [id]: (owed[id] ?? 0) + qty * (1 - s.hp / s.def.hp) * BUILDING.repairShare };
      if (!affords(wholeUnits(next))) return false;
      owed = next;
      return true;
    });
    return { targets, cost: wholeUnits(owed), left: damaged.length - targets.length };
  }

  problem(): Exclude<MendProblem, 'cost'> | null {
    const { player, horde } = this.world;
    if (!player.hasHammer) return 'hammer';
    if (horde.active) return 'horde';
    return this.damaged().length === 0 ? 'intact' : null;
  }

  /** Repairs as much as the materials allow. */
  mendAll(): MendPlan | MendRefusal {
    const problem = this.problem();
    if (problem) return { problem };
    const stock = this.world.crafting.stock();
    const plan = this.plan((cost) => stock.affords(cost));
    if (plan.targets.length === 0 || !stock.spend(plan.cost)) return { problem: 'cost' };
    plan.targets.forEach((s) => { s.hp = s.def.hp; });
    this.world.events.emit('mended', plan);
    return plan;
  }
}
