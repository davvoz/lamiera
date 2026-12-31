import type { HordeKindDef } from './types';

/** The character of each night. The same one never comes twice in a row. */
export const HORDE_KINDS: Readonly<Record<string, HordeKindDef>> = {
  /** The first night only: few and slow, to learn how a horde works. */
  vanguard: { from: 1, until: 1, weight: 1, size: 1, sides: 1, known: true },
  normal: { from: 2, weight: 4, size: 1, sides: 1 },
  /** Fewer, but all fast. */
  swift: { from: 4, weight: 3, size: 0.7, sides: 1, mix: [['runner', 1]] },
  /** Turrets see little: walls, traps and lights matter. */
  fog: { from: 4, weight: 3, size: 1, sides: 1, weather: { state: 'fog', hours: 7 } },
  /** From two opposite sides. */
  pincer: { from: 6, weight: 3, size: 1.1, sides: 2 },
  /** Few, with an armored giant in the last wave. */
  colossus: { from: 10, weight: 3, size: 0.7, sides: 1, boss: 'colossus' },
};
