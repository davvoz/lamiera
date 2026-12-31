/** What the guide shows, step by step, until an objective is reached. */
export type Lesson =
  | { readonly teach: 'gather'; readonly item: string }
  | { readonly teach: 'assemble'; readonly blueprint: string; readonly parts: readonly string[] }
  | { readonly teach: 'build'; readonly structure: string };
/** The last lesson has no objective of its own: it lasts as long as the first zombie. */
export type Teaching = Lesson['teach'] | 'strike';

/** One lesson per objective, in their order: only what is needed to play. From there on the objectives are enough. */
export const LESSONS: Readonly<Record<string, Lesson>> = {
  wood: { teach: 'gather', item: 'wood' },
  scrap: { teach: 'gather', item: 'scrap' },
  hammer: { teach: 'assemble', blueprint: 'melee', parts: ['hammer', 'stick', 'none'] },
  campfire: { teach: 'build', structure: 'campfire' },
};

/**
 * Distances in tiles. `foe`: how close the first zombie must be to show how to strike it.
 * `effort`: how much farther something to pick up may be than something to break down. `run`: from here on, two clicks.
 * `spot`: the nearest and the farthest place proposed for building.
 */
export const GUIDE = { foe: 7, effort: 8, run: 8, spot: [2, 5] } as const;
