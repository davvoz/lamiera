/** Graphics levels, from the lightest to the richest. */
export const QUALITIES = ['low', 'medium', 'high'] as const;
export type QualityId = (typeof QUALITIES)[number];

export interface QualityDef {
  /** Most pixels drawn per CSS pixel. The interface is on its own canvas and always stays sharp. */
  readonly ratio: number;
  /** Samples per pixel that smooth the edges; 0 for none. */
  readonly samples: number;
  /** Halo around bright things. */
  readonly bloom: boolean;
  /** Side of the shadow maps, in texels; 0 for no shadow. */
  readonly sunShadow: number;
  readonly torchShadow: number;
  /** Lamps that really light up their surroundings, the nearest first. */
  readonly lamps: number;
}

export const GRAPHICS: Readonly<Record<QualityId, QualityDef>> = {
  low: { ratio: 0.75, samples: 0, bloom: false, sunShadow: 0, torchShadow: 0, lamps: 4 },
  medium: { ratio: 1, samples: 0, bloom: true, sunShadow: 1024, torchShadow: 0, lamps: 6 },
  high: { ratio: 1.5, samples: 4, bloom: true, sunShadow: 2048, torchShadow: 1024, lamps: 9 },
};

/** When the automatic choice gives up some quality. Times in seconds. */
export const AUTO_QUALITY = {
  /** Ignored after a change and after a pause: the first frames are not like the others. Short, because on a weak computer every second here is played badly. */
  settle: 0.8,
  window: 2,
  /** Share of the longest frames of a window that does not count, at least one: something else may have stopped the browser, and changing level would stop it again. */
  spared: 0.1,
  /** Fewer frames than this say nothing, however long they took. */
  enough: 3,
  /** Below this the game is not smooth: `patience` windows in a row and the level drops. */
  smooth: 45,
  patience: 2,
  /** Below this the level drops at the first window. */
  awful: 25,
  /** A lower level is worth it if frames grow at least this much; otherwise the graphics card is not to blame. */
  gain: 1.1,
  /** A longer frame means the page was hidden or the computer asleep. */
  gap: 2,
} as const;
