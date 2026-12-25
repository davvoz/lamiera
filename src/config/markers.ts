/** Simboli che si possono dare a un segnaposto. */
export const MARKER_KINDS = ['flag', 'home', 'loot', 'danger'] as const;
export type MarkerKind = (typeof MARKER_KINDS)[number];

/** Oggetti che servono, e quante caselle attorno a un segnaposto contano come «lui». */
export const MAPPING = { map: 'map', marker: 'marker', reach: 1.8 } as const;
