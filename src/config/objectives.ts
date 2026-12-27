import type { ObjectiveDef } from './types';

/** Guided chain: `on` is a domain event, `match` its identifier. */
export const OBJECTIVES: readonly ObjectiveDef[] = [
  { id: 'wood', on: 'gain', match: 'wood', count: 8 },
  { id: 'scrap', on: 'gain', match: 'scrap', count: 7 },
  { id: 'hammer', on: 'assembled', match: 'hammer', count: 1 },
  { id: 'campfire', on: 'placed', match: 'campfire', count: 1 },
  { id: 'bed', on: 'placed', match: 'bedroll', count: 1 },
  { id: 'loot', on: 'searched', count: 3 },
  { id: 'workbench', on: 'placed', match: 'workbench', count: 1 },
  { id: 'spikes', on: 'placed', match: 'spikes', count: 4 },
  { id: 'crossbow', on: 'assembled', match: 'ranged', count: 1 },
  { id: 'horde', on: 'hordeEnd', count: 1, milestone: true },
  { id: 'fun', on: 'activityDone', count: 1 },
  { id: 'water', on: 'placed', match: 'raincollector', count: 1 },
  { id: 'garden', on: 'placed', match: 'planter', count: 2 },
  { id: 'generator', on: 'placed', match: 'generator', count: 1 },
  { id: 'radio', on: 'placed', match: 'radio', count: 1 },
  { id: 'computer', on: 'placed', match: 'computer', count: 1 },
  { id: 'turret', on: 'placed', match: 'turret', count: 1 },
  { id: 'jacuzzi', on: 'placed', match: 'hottub', count: 1, milestone: true },
  // Saves hold a position in this list: new goals go at the end.
  { id: 'trench', on: 'placed', match: 'trench', count: 8 },
  { id: 'cart', on: 'placed', match: 'cart', count: 1 },
  { id: 'bunker', on: 'placed', match: 'reinforced', count: 8, milestone: true },
];
