import { MEDALS, RANKS, XP } from '../../config/missions';
import { OBJECTIVES } from '../../config/objectives';
import type { MedalDef, RankDef } from '../../config/types';
import { type Occurrence, tally } from '../systems/goals';

export interface CareerState {
  xp: number;
  /** The furthest objective already rewarded: starting a new game does not give the points twice. */
  goals: number;
  /** How many times, for each medal. */
  medals: Record<string, number>;
}
/** `tier`: 0 without a medal, then bronze, silver and gold. `next`: what it takes for the next one; null once it is gold. */
export interface Medal { readonly def: MedalDef; readonly count: number; readonly tier: number; readonly next: number | null }
export interface Award { readonly xp: number; readonly medal?: { readonly id: string; readonly tier: number } }

const tierOf = (def: MedalDef, count: number): number => def.tiers.filter((n) => count >= n).length;

/** What the player has become over all their games: points, rank and medals. */
export class Career {
  constructor(readonly state: CareerState) {}

  get xp(): number { return this.state.xp; }
  /** From 1 up. */
  get rank(): number { return RANKS.filter((r) => this.state.xp >= r.xp).length; }
  get title(): RankDef { return RANKS[this.rank - 1]; }
  get next(): RankDef | null { return RANKS[this.rank] ?? null; }
  get medals(): readonly Medal[] {
    return MEDALS.map((def) => {
      const count = this.state.medals[def.id] ?? 0;
      const tier = tierOf(def, count);
      return { def, count, tier, next: def.tiers[tier] ?? null };
    });
  }

  /** Objectives reached before there were points are not paid for. */
  catchUp(reached: number): void { this.state.goals = Math.max(this.state.goals, reached); }

  /** Points for an objective; none if it had already been reached in another game. */
  reach(id: string | undefined): Award[] {
    const index = OBJECTIVES.findIndex((o) => o.id === id);
    if (index < this.state.goals) return [];
    this.state.goals = index + 1;
    return [{ xp: OBJECTIVES[index].milestone ? XP.milestone : XP.objective }];
  }

  /** Counts an event for every medal it concerns; true if there was any. The new tiers end up in `awards`. */
  count(type: string, what: Occurrence, awards: Award[]): boolean {
    const { medals } = this.state;
    const concerned = MEDALS.filter((def) => tally(def, type, what) > 0);
    concerned.forEach((def) => {
      const before = medals[def.id] ?? 0;
      medals[def.id] = before + 1;
      const tier = tierOf(def, before + 1);
      if (tier > tierOf(def, before)) awards.push({ xp: XP.medal[tier - 1], medal: { id: def.id, tier } });
    });
    return concerned.length > 0;
  }
}

const natural = (value: unknown): number => (Number.isInteger(value) && (value as number) > 0 ? value as number : 0);

/** Absent in what was saved before ranks and medals. */
export function restoreCareer(saved: Partial<CareerState> | null | undefined): CareerState {
  return { xp: natural(saved?.xp), goals: natural(saved?.goals), medals: Object.fromEntries(MEDALS.map(({ id }) => [id, natural(saved?.medals?.[id])])) };
}
