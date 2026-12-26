/** Symbols a marker can be given. */
export const MARKER_KINDS = ['flag', 'home', 'loot', 'danger'] as const;
export type MarkerKind = (typeof MARKER_KINDS)[number];

/** Items required, and how many tiles around a marker still count as "it". */
export const MAPPING = { map: 'map', marker: 'marker', reach: 1.8 } as const;
