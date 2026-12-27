import type { GoalDef } from '../../config/types';

/** The parts of an event's payload that say who or what it is about. */
export interface Occurrence {
  readonly id?: string; readonly qty?: number; readonly blueprint?: string;
  /** Who killed: null if nobody did. */
  readonly by?: string | null;
  readonly zombie?: { readonly kind: string };
  readonly node?: { readonly defId: string };
}

/** How much an event counts towards a goal: 0 if it has nothing to do with it. */
export function tally(goal: Pick<GoalDef, 'on' | 'match'>, type: string, what: Occurrence): number {
  if (goal.on !== type || what.by === null) return 0;
  const { match } = goal;
  const wanted = typeof match === 'string' ? [match] : match;
  const names = [what.id, what.blueprint, what.by, what.zombie?.kind, what.node?.defId];
  if (wanted && !names.some((name) => name !== undefined && wanted.includes(name))) return 0;
  return type === 'gain' ? what.qty ?? 1 : 1;
}
