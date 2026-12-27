import type { LootTable, NodeDef } from './types';

export const NODES: Readonly<Record<string, NodeDef>> = {
  tree: { size: [1, 1], hp: 70, tool: 'chop', yields: { wood: 10 }, solid: true },
  pine: { size: [1, 1], hp: 85, tool: 'chop', yields: { wood: 13 }, solid: true },
  stump: { size: [1, 1], hp: 35, tool: 'chop', yields: { wood: 4 }, solid: false },
  branches: { size: [1, 1], hp: 1, tool: 'chop', yields: { wood: 3 }, solid: false, pick: true },
  scrapheap: { size: [1, 1], hp: 1, tool: 'salvage', yields: { scrap: 3 }, solid: false, pick: true },
  shrub: { size: [1, 1], hp: 1, tool: 'chop', yields: { veg: 2, seeds: 1 }, solid: false, pick: true },
  rubble: { size: [1, 1], hp: 60, tool: 'smash', yields: { rubble: 9, scrap: 2 }, solid: true },
  slab: { size: [2, 1], hp: 110, tool: 'smash', yields: { rubble: 18, scrap: 4 }, solid: true },
  car: { size: [4, 2], hp: 190, tool: 'salvage', yields: { scrap: 24, glass: 4, plastic: 5, electronics: 3, cloth: 4 }, solid: true, loot: 'car', searchSeconds: 2.2 },
  van: { size: [5, 2], hp: 260, tool: 'salvage', yields: { scrap: 34, glass: 4, plastic: 7, electronics: 5, cloth: 5 }, solid: true, loot: 'van', searchSeconds: 2.6 },
  barrel: { size: [1, 1], hp: 40, tool: 'salvage', yields: { scrap: 5 }, solid: true, loot: 'barrel', searchSeconds: 1.2 },
  tires: { size: [1, 1], hp: 40, tool: 'salvage', yields: { plastic: 5 }, solid: true },
  trash: { size: [1, 1], hp: 14, tool: 'salvage', yields: { plastic: 2, cloth: 1 }, solid: false, loot: 'trash', searchSeconds: 1 },
  crate: { size: [1, 1], hp: 35, tool: 'chop', yields: { wood: 5 }, solid: true, loot: 'crate', searchSeconds: 1.4 },
  pallet: { size: [1, 1], hp: 30, tool: 'chop', yields: { wood: 6, nails: 5 }, solid: false },
  cabinet: { size: [1, 1], hp: 45, tool: 'chop', yields: { wood: 6, scrap: 1 }, solid: true, loot: 'home', searchSeconds: 1.3 },
  oldfridge: { size: [1, 1], hp: 70, tool: 'salvage', yields: { scrap: 8, plastic: 3, electronics: 1 }, solid: true, loot: 'kitchen', searchSeconds: 1.3 },
  locker: { size: [1, 1], hp: 70, tool: 'salvage', yields: { scrap: 7 }, solid: true, loot: 'tools', searchSeconds: 1.4 },
  medcabinet: { size: [1, 1], hp: 40, tool: 'salvage', yields: { scrap: 4, glass: 2 }, solid: true, loot: 'clinic', searchSeconds: 1.4 },
  vending: { size: [1, 1], hp: 120, tool: 'salvage', yields: { scrap: 10, glass: 4, electronics: 4 }, solid: true, loot: 'vending', searchSeconds: 1.8 },
  oldtv: { size: [1, 1], hp: 30, tool: 'salvage', yields: { electronics: 4, plastic: 2, glass: 2 }, solid: true },
  pump: { size: [1, 1], hp: 110, tool: 'salvage', yields: { scrap: 9, electronics: 2, plastic: 2 }, solid: true, loot: 'pump', searchSeconds: 2 },
  lamppost: { size: [1, 1], hp: 90, tool: 'salvage', yields: { scrap: 9, glass: 1, electronics: 2 }, solid: true },
  roadsign: { size: [1, 1], hp: 40, tool: 'salvage', yields: { sheet: 1, scrap: 2 }, solid: true },
  /** Tiles marked for digging, by what is underneath. */
  digdirt: { size: [1, 1], hp: 60, tool: 'dig', yields: { soil: 2, sand: 2, stone: 2 }, solid: false, buried: 'dirt', becomes: 'trench' },
  diggrass: { size: [1, 1], hp: 60, tool: 'dig', yields: { soil: 4, clay: 2 }, solid: false, buried: 'meadow', becomes: 'trench' },
  /** After a horde: what the dead were carrying. */
  spoils: { size: [1, 1], hp: 1, tool: 'salvage', yields: {}, solid: false, pick: true, loot: 'spoils' },
  trove: { size: [1, 1], hp: 1, tool: 'salvage', yields: {}, solid: false, pick: true, loot: 'trove' },
};

/** [item, minimum, maximum, weight] */
export const LOOT: Readonly<Record<string, LootTable>> = {
  car: { rolls: [1, 3], items: [['fuel', 1, 3, 5], ['cloth', 1, 3, 3], ['chem', 1, 2, 3], ['can', 1, 1, 2], ['water', 1, 1, 2], ['electronics', 1, 2, 2]] },
  van: { rolls: [2, 4], items: [['fuel', 2, 4, 5], ['rope', 1, 2, 3], ['gear', 1, 2, 2], ['pipe', 1, 2, 3], ['sheet', 1, 3, 3], ['battery', 1, 1, 2]] },
  barrel: { rolls: [1, 1], items: [['fuel', 1, 2, 4], ['chem', 1, 3, 4], ['dirtywater', 1, 3, 3]] },
  trash: { rolls: [1, 2], items: [['plastic', 1, 3, 5], ['cloth', 1, 2, 4], ['can', 1, 1, 2], ['glass', 1, 2, 3], ['beans', 1, 1, 1]] },
  crate: { rolls: [2, 3], items: [['nails', 6, 16, 5], ['scrap', 2, 5, 4], ['can', 1, 2, 3], ['bolt', 2, 6, 2], ['rope', 1, 2, 3], ['seeds', 1, 3, 2]] },
  home: { rolls: [1, 3], items: [['cloth', 2, 4, 5], ['beans', 1, 3, 3], ['electronics', 1, 2, 2], ['bandage', 1, 1, 2], ['glass', 1, 2, 2], ['seeds', 1, 2, 2]] },
  kitchen: { rolls: [2, 3], items: [['can', 1, 3, 6], ['water', 1, 2, 5], ['beans', 1, 2, 3], ['veg', 1, 2, 2]] },
  tools: { rolls: [2, 3], items: [['nails', 8, 20, 4], ['gear', 1, 2, 3], ['pipe', 1, 2, 3], ['rope', 1, 2, 2], ['battery', 1, 1, 2], ['shell', 2, 5, 2]] },
  clinic: { rolls: [2, 3], items: [['bandage', 1, 3, 5], ['chem', 2, 4, 5], ['medkit', 1, 1, 2]] },
  vending: { rolls: [2, 4], items: [['can', 1, 2, 3], ['water', 1, 3, 5], ['beans', 1, 2, 3]] },
  pump: { rolls: [2, 3], items: [['fuel', 2, 5, 1]] },
  dirt: { rolls: [0, 1], items: [['ore', 2, 3, 6], ['stone', 1, 2, 4], ['scrap', 1, 3, 3], ['gear', 1, 1, 1]] },
  meadow: { rolls: [0, 1], items: [['ore', 1, 2, 4], ['clay', 1, 2, 4], ['seeds', 1, 2, 2], ['can', 1, 1, 1]] },
  spoils: { rolls: [2, 3], items: [['scrap', 2, 4, 5], ['cloth', 1, 3, 4], ['nails', 5, 12, 4], ['wood', 2, 4, 3], ['bolt', 2, 5, 2], ['chem', 1, 2, 2], ['can', 1, 1, 2], ['fuel', 1, 1, 1]] },
  trove: { rolls: [3, 4], items: [['sheet', 2, 4, 4], ['gear', 1, 2, 3], ['pipe', 1, 2, 3], ['circuit', 1, 2, 2], ['shell', 4, 8, 2], ['battery', 1, 1, 1], ['medkit', 1, 1, 2]] },
};
