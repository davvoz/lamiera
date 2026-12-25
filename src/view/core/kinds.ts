/** Superfici riconosciute dallo shader. */
export const KIND = { plain: 0, metal: 1, wood: 2, stone: 3, cloth: 4, foliage: 5, glass: 6, skin: 7, leather: 8 } as const;
export type Kind = (typeof KIND)[keyof typeof KIND];
