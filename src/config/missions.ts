import type { CrateDef, CrateGrade, MedalDef, MissionDef, RankDef } from './types';

const WALLS = ['woodwall', 'scrapwall', 'earthwall', 'sandbags', 'newbrick', 'concretewall', 'reinforced', 'tirewall', 'carwall', 'glasswall', 'loophole', 'railing', 'wooddoor', 'metaldoor'];
const TRAPS = ['spikes', 'barbedwire', 'mine', 'sawtrap', 'shockfence', 'trench'];

/**
 * The missions of the day: one per group, from the easiest to the hardest. `after`: the objective that must already be reached.
 * Each group needs a couple that anyone can do, and nothing here may depend on things that run out, such as cars.
 */
export const DAILY: readonly (readonly MissionDef[])[] = [
  [
    { id: 'search', on: 'searched', count: 5 },
    { id: 'trees', on: 'nodeRemoved', match: ['tree', 'pine'], count: 5 },
    { id: 'scrap', on: 'gain', match: 'scrap', count: 25 },
    { id: 'forage', on: 'nodeRemoved', match: 'shrub', count: 3 },
    { id: 'craft', on: 'crafted', count: 6 },
    { id: 'eat', on: 'consumed', count: 4 },
    { id: 'relax', on: 'activityDone', count: 2, after: 'fun' },
  ],
  [
    { id: 'hunt', on: 'zombieDied', match: 'player', count: 8 },
    { id: 'cook', on: 'crafted', match: ['stew', 'coffee'], count: 3 },
    { id: 'build', on: 'placed', count: 20 },
    { id: 'wrecker', on: 'nodeRemoved', match: ['barrel', 'tires', 'trash', 'pallet', 'car', 'van'], count: 5 },
    { id: 'fortify', on: 'placed', match: WALLS, count: 10, after: 'workbench' },
    { id: 'loot', on: 'nodeRemoved', match: ['spoils', 'trove'], count: 3, after: 'horde' },
    { id: 'dig', on: 'placed', match: 'trench', count: 6, after: 'horde' },
    { id: 'harvest', on: 'gain', match: 'veg', count: 10, after: 'garden' },
  ],
  [
    { id: 'days', on: 'dawn', count: 2 },
    { id: 'slaughter', on: 'zombieDied', count: 20 },
    { id: 'horde', on: 'hordeEnd', count: 1, after: 'spikes' },
    { id: 'traps', on: 'zombieDied', match: TRAPS, count: 6, after: 'spikes' },
    { id: 'turrets', on: 'zombieDied', match: ['turret', 'ballista'], count: 10, after: 'turret' },
    { id: 'fire', on: 'zombieDied', match: 'trench', count: 4, after: 'trench' },
    { id: 'flawless', on: 'hordeFlawless', count: 1, after: 'generator' },
  ],
];

/** One at a time, and it never expires. The first is always the first of the list. `dailySet`: all the missions of a day done. */
export const WEEKLY: readonly MissionDef[] = [
  { id: 'sets', on: 'dailySet', count: 3 },
  { id: 'weekHordes', on: 'hordeEnd', count: 3 },
  { id: 'weekKills', on: 'zombieDied', count: 100 },
  { id: 'weekSearch', on: 'searched', count: 25 },
  { id: 'weekBuild', on: 'placed', count: 120 },
  { id: 'weekDays', on: 'dawn', count: 6 },
];

/** The crates of the missions of the day, in turn: whoever misses a day carries on from where they were. */
export const CRATE_ROUND: readonly CrateGrade[] = ['common', 'common', 'common', 'common', 'common', 'common', 'rich'];

/** What can come out: `things` different entries of the pool, each [item, fewest, most]. Nobody knows which until the crate is open. */
export const CRATES: Readonly<Record<CrateGrade, CrateDef>> = {
  common: {
    things: 3,
    pool: [['can', 2, 4], ['water', 2, 4], ['bandage', 2, 4], ['coffee', 1, 2], ['nails', 20, 40], ['bolt', 8, 16], ['wood', 10, 18], ['scrap', 10, 18], ['cloth', 4, 8], ['rope', 2, 4], ['sheet', 2, 4], ['pipe', 1, 3], ['seeds', 3, 6]],
  },
  rich: {
    things: 4,
    pool: [['medkit', 1, 2], ['coffee', 2, 4], ['shell', 10, 20], ['bolt', 20, 30], ['fuel', 3, 5], ['gear', 3, 5], ['circuit', 2, 4], ['battery', 1, 2], ['electronics', 4, 8], ['concrete', 8, 12], ['sheet', 4, 6], ['moonshine', 1, 2]],
  },
};
/** How often a common crate turns out to be a rich one. */
export const CRATE_LUCK = 0.15;

/** Decorations won with the weekly missions, in this order. After the last one, a weekly mission gives a rich crate. */
export const PRIZES = ['throne', 'discoball', 'aquarium', 'phoenix'] as const;

/** Points: for the missions of the day by group, for the weekly one, for each objective reached for the first time, for each tier of a medal. */
export const XP = { daily: [20, 30, 50], weekly: 150, objective: 15, milestone: 50, medal: [25, 60, 150] } as const;

/** From the first day to about a month of missions. Whoever plays for the first time gets the second one before the evening is over. */
export const RANKS: readonly RankDef[] = [
  { id: 'stray', xp: 0 },
  { id: 'rummager', xp: 100, crate: 'common' },
  { id: 'scrapper', xp: 250, crate: 'common' },
  { id: 'carpenter', xp: 450, crate: 'common' },
  { id: 'sentinel', xp: 750, crate: 'rich' },
  { id: 'veteran', xp: 1150, crate: 'rich' },
  { id: 'foreman', xp: 1650, crate: 'rich' },
  { id: 'commander', xp: 2300, crate: 'rich' },
  { id: 'legend', xp: 3100, crate: 'rich' },
  { id: 'sovereign', xp: 4000, crate: 'rich' },
];

export const MEDALS: readonly MedalDef[] = [
  { id: 'slayer', on: 'zombieDied', tiers: [50, 250, 1000] },
  { id: 'brawler', on: 'zombieDied', match: 'player', tiers: [25, 100, 400] },
  { id: 'trapper', on: 'zombieDied', match: [...TRAPS, 'turret', 'ballista'], tiers: [25, 150, 600] },
  { id: 'bastion', on: 'hordeEnd', tiers: [2, 10, 30] },
  { id: 'survivor', on: 'dawn', tiers: [5, 25, 75] },
  { id: 'builder', on: 'placed', tiers: [100, 500, 2000] },
  { id: 'explorer', on: 'searched', tiers: [20, 100, 400] },
  { id: 'lumberjack', on: 'nodeRemoved', match: ['tree', 'pine'], tiers: [20, 100, 300] },
  { id: 'cook', on: 'crafted', match: ['stew', 'coffee'], tiers: [5, 30, 100] },
  { id: 'dreamer', on: 'activityDone', tiers: [5, 30, 100] },
];
