import type { HordeKindDef } from './types';

/** Carattere di ogni notte. Lo stesso non capita mai due volte di fila. */
export const HORDE_KINDS: Readonly<Record<string, HordeKindDef>> = {
  normal: { from: 2, weight: 4, size: 1, sides: 1 },
  /** Meno, ma tutti veloci. */
  swift: { from: 4, weight: 3, size: 0.7, sides: 1, mix: [['runner', 1]] },
  /** Le torrette vedono poco: contano muri, trappole e luci. */
  fog: { from: 4, weight: 3, size: 1, sides: 1, weather: { state: 'fog', hours: 7 } },
  /** Da due lati opposti. */
  pincer: { from: 6, weight: 3, size: 1.1, sides: 2 },
  /** Pochi, con un bestione corazzato nell'ultima ondata. */
  colossus: { from: 10, weight: 3, size: 0.7, sides: 1, boss: 'colossus' },
};
