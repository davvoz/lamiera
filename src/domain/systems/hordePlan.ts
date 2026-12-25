import { HORDES } from '../../config/balance';
import { HORDE_KINDS } from '../../config/hordes';
import type { HordeKindDef } from '../../config/types';
import type { Rng } from '../core/Rng';

/** In senso orario da est: ogni passo vale 45 gradi. */
export const SIDES = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'] as const;
export type Side = (typeof SIDES)[number];
export const sideAngle = (side: Side): number => (SIDES.indexOf(side) * Math.PI) / 4;
const opposite = (side: Side): Side => SIDES[(SIDES.indexOf(side) + 4) % SIDES.length];

/** L'orda di una notte, decisa all'alba: ciò che viene annunciato è ciò che arriva. */
export interface HordePlan {
  readonly day: number;
  readonly kind: string;
  readonly sides: readonly Side[];
  readonly size: number;
  /** Ondate ancora da mandare: tipi di zombie, uno per uno. */
  readonly waves: string[][];
  /** La radio ne ha svelato la composizione. */
  known: boolean;
}

export interface HordeRequest {
  readonly day: number;
  /** Zombie previsti per una notte normale. */
  readonly size: number;
  /** Il carattere dell'orda precedente, da non ripetere. */
  readonly previous: string | null;
  /** I lati da cui c'è spazio per arrivare. */
  readonly open: readonly Side[];
}

export function planHorde({ day, size, previous, open }: HordeRequest, rng: Rng): HordePlan {
  const kinds = Object.keys(HORDE_KINDS).filter((id) => day >= HORDE_KINDS[id].from);
  const fresh = kinds.filter((id) => id !== previous);
  const kind = rng.weighted(fresh.length > 0 ? fresh : kinds, (id) => HORDE_KINDS[id].weight);
  const def = HORDE_KINDS[kind];
  const foes = enlist(def, day, size, rng);
  const waves = Array.from({ length: HORDES.pulses }, (_, wave) => foes.filter((_foe, i) => i % HORDES.pulses === wave));
  if (def.boss) waves[waves.length - 1].push(def.boss);
  return { day, kind, sides: chooseSides(def, open, rng), size: waves.flat().length, waves, known: false };
}

/** Almeno uno per ogni tipo previsto: una novità annunciata si deve vedere. */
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

/** Quanti di ciascun tipo devono ancora arrivare, dal più numeroso. */
export function headcount(plan: HordePlan): [string, number][] {
  const counts = new Map<string, number>();
  plan.waves.flat().forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
  return [...counts].sort((a, b) => b[1] - a[1]);
}
