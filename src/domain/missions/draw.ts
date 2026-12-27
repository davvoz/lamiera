import { CRATE_LUCK, CRATES, DAILY, WEEKLY } from '../../config/missions';
import { OBJECTIVES } from '../../config/objectives';
import type { Cost, CrateGrade, MissionDef } from '../../config/types';
import { Rng } from '../core/Rng';

/** Can it be asked of someone who has reached this point of the objectives? */
export const suits = ({ after }: MissionDef, stage: number): boolean => after === undefined || stage > OBJECTIVES.findIndex((o) => o.id === after);

/**
 * The mission of a group for that day: the same for everyone at the same point. `past`: those of the day before; `others`: those already
 * drawn today, so as not to ask for the same kind of thing twice. If that leaves nothing, repeating is better than an empty place.
 */
export function drawDaily(group: number, day: number, stage: number, past: readonly string[], others: readonly MissionDef[]): MissionDef {
  const fit = DAILY[group].filter((m) => suits(m, stage));
  const varied = fit.filter((m) => others.every((o) => o.on !== m.on));
  const fresh = varied.filter((m) => !past.includes(m.id));
  const choice = [fresh, varied, fit].find((list) => list.length > 0) ?? DAILY[group];
  return new Rng(day * DAILY.length + group).pick(choice);
}

/** The first one ever is the one that invites to come back tomorrow. */
export function drawWeekly(week: number, previous: string | null): MissionDef {
  return previous === null ? WEEKLY[0] : new Rng(week).pick(WEEKLY.filter((m) => m.id !== previous));
}

/** What came out of a crate. `lucky`: it was richer than it looked. */
export interface Loot { readonly content: Cost; readonly lucky: boolean }

/** The seed is set when the crate is won: opening it again after dying gives the same things. */
export function drawLoot(grade: CrateGrade, seed: number): Loot {
  const rng = new Rng(seed);
  const lucky = grade === 'common' && rng.chance(CRATE_LUCK);
  const { things, pool } = CRATES[lucky ? 'rich' : grade];
  const drawn = rng.shuffle(pool).slice(0, things);
  return { content: Object.fromEntries(drawn.map(([id, fewest, most]) => [id, rng.int(fewest, most)])), lucky };
}
