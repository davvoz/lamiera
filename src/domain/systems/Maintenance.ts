import { BUILDING } from '../../config/balance';
import type { Cost } from '../../config/types';
import type { Structure } from '../model/Structure';
import type { World } from '../World';

export type MendProblem = 'hammer' | 'horde' | 'intact' | 'cost';
export interface MendRefusal { readonly problem: MendProblem }
/** Cosa si rimette a posto, quanto costa e quanto resta rotto. */
export interface MendPlan { readonly targets: Structure[]; readonly cost: Cost; readonly left: number }

const wholeUnits = (owed: Cost): Cost => Object.fromEntries(Object.entries(owed).map(([id, qty]) => [id, Math.ceil(qty - 1e-6)]));

/** Ripara tutto il rifugio in un colpo, pagando i materiali come a mano ma senza arrotondare a ogni graffio. */
export class Maintenance {
  constructor(private readonly world: World) {}

  /** Ciò che ha costruito, ovunque sia; le rovine nascono rotte e si riparano solo a mano. Prima muri e difese, poi il più malconcio. */
  damaged(): Structure[] {
    const vital = (s: Structure): number => Number(s.def.seals === true || s.def.cat === 'defense');
    const health = (s: Structure): number => s.hp / s.def.hp;
    return [...this.world.structures.values()].filter((s) => s.hp < s.def.hp && !s.wild).sort((a, b) => vital(b) - vital(a) || health(a) - health(b));
  }

  /** Il conto per riparare tutto, che i materiali ci siano o no. */
  estimate(): MendPlan { return this.plan(() => true); }

  /** Aggiunge un pezzo alla volta finché il conto totale si può pagare; ciò che costa troppo si salta. */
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

  /** Ripara quanto i materiali permettono. */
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
