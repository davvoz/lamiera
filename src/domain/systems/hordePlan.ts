import { HORDES } from '../../config/balance';
import { HORDE_KINDS } from '../../config/hordes';
import type { HordeKindDef } from '../../config/types';
import type { Rng } from '../core/Rng';

/** Clockwise from east: each step is 45 degrees. */
export const SIDES = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'] as const;
export type Side = (typeof SIDES)[number];
export const sideAngle = (side: Side): number => (SIDES.indexOf(side) * Math.PI) / 4;
const opposite = (side: Side): Side => SIDES[(SIDES.indexOf(side) + 4) % SIDES.length];

/** The horde of one night, decided at dawn: what is announced is what arrives. */
export interface HordePlan {
  readonly day: number;
  readonly kind: string;
  readonly sides: readonly Side[];
  readonly size: number;
  /** Waves still to be sent: zombie types, one by one. */
  readonly waves: string[][];
  /** The radio has revealed its make-up. */
  known: boolean;
}

export interface HordeRequest {
  readonly day: number;
  /** Zombies expected on a normal night. */
  readonly size: number;
  /** The character of the previous horde, not to be repeated. */
  readonly previous: string | null;
  /** The sides with room to come from. */
  readonly open: readonly Side[];
}

export function planHorde({ day, size, previous, open }: HordeRequest, rng: Rng): HordePlan {
  const kinds = Object.keys(HORDE_KINDS).filter((id) => day >= HORDE_KINDS[id].from && day <= (HORDE_KINDS[id].until ?? Infinity));
  const fresh = kinds.filter((id) => id !== previous);
  const kind = rng.weighted(fresh.length > 0 ? fresh : kinds, (id) => HORDE_KINDS[id].weight);
  const def = HORDE_KINDS[kind];
  const foes = enlist(def, day, size, rng);
  const waves = Array.from({ length: HORDES.pulses }, (_, wave) => foes.filter((_foe, i) => i % HORDES.pulses === wave));
  if (def.boss) waves.at(-1)?.push(def.boss);
  return { day, kind, sides: chooseSides(def, open, rng), size: waves.flat().length, waves, known: def.known === true };
}

/** At least one of each expected type: an announced novelty must be seen. */
function enlist(def: HordeKindDef, day: number, size: number, rng: Rng): string[] {
  const mix = def.mix ?? HORDES.mix.filter(([, from]) => day >= from).map(([id, , weight]) => [id, weight] as const);
  const foes = mix.map(([id]) => id);
  const count = Math.min(HORDES.max, Math.round(size * def.size)) - (def.boss ? 1 : 0);
  while (foes.length < count) foes.push(rng.weighted(mix, ([, weight]) => weight)[0]);
  return rng.shuffle(foes);
}

function chooseSides(def: HordeKindDef, open: readonly Side[], rng: Rng): Side[] {
  const usable = open.length > 0 ? open : SIDES;
  const first = rng.pick(usable);
  return def.sides === 1 ? [first] : [first, opposite(first)];
}

/** How many of each type are still to come, most numerous first. */
export function headcount(plan: HordePlan): [string, number][] {
  const counts = new Map<string, number>();
  plan.waves.flat().forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
  return [...counts].sort((a, b) => b[1] - a[1]);
}
