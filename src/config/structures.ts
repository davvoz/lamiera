import type { LightConfig, StructureDef } from './types';

const one = [1, 1] as const;
const two = [2, 1] as const;
const light = (color: number, intensity: number, radius: number, height: number, flicker = false): LightConfig => ({ kind: 'light', color, intensity, radius, height, flicker });
const wall = { cat: 'build', layer: 'body', size: one, solid: true, joins: true, seals: true, drag: true } as const;
const floor = { cat: 'build', layer: 'floor', size: one, solid: false, drag: true, hp: 60 } as const;
const roof = { cat: 'build', layer: 'roof', size: one, solid: false, drag: true, hp: 60 } as const;
const decor = { cat: 'decor', layer: 'body', size: one, hp: 40, solid: false } as const;
const WARM = 0xffa04d;

export const STRUCTURES: Readonly<Record<string, StructureDef>> = {
  // ── Building ──────────────────────────────────────────────
  woodwall: { ...wall, hp: 170, cost: { wood: 4 } },
  scrapwall: { ...wall, hp: 420, cost: { sheet: 2, nails: 4 } },
  earthwall: { ...wall, hp: 260, cost: { soil: 5 } },
  sandbags: { ...wall, hp: 380, cost: { sand: 3, cloth: 1 }, seals: false, low: true },
  newbrick: { ...wall, hp: 640, cost: { brick: 4 }, beauty: 0.5 },
  // Rubble and mortar. The id stays, because it is in the saves.
  concretewall: { ...wall, hp: 560, cost: { rubble: 8, scrap: 1 } },
  reinforced: { ...wall, hp: 1500, cost: { concrete: 4, scrap: 3 } },
  tirewall: { ...wall, hp: 330, cost: { plastic: 6, rubble: 2 } },
  carwall: { ...wall, hp: 640, cost: { scrap: 16, rope: 1 } },
  glasswall: { ...wall, hp: 120, cost: { glass: 3, scrap: 2 }, beauty: 2 },
  loophole: { ...wall, panel: true, hp: 330, cost: { sheet: 2, wood: 2 }, low: true },
  railing: { ...wall, hp: 110, cost: { wood: 2 }, seals: false, low: true },
  wooddoor: { ...wall, panel: true, hp: 190, cost: { wood: 6, nails: 6 }, drag: false, behaviors: [{ kind: 'door' }] },
  metaldoor: { ...wall, panel: true, hp: 620, cost: { sheet: 3, gear: 1 }, drag: false, behaviors: [{ kind: 'door' }] },
  woodfloor: { ...floor, cost: { wood: 2 }, beauty: 0.3 },
  metalfloor: { ...floor, cost: { scrap: 2 }, beauty: 0.1 },
  tilefloor: { ...floor, cost: { rubble: 2 }, beauty: 0.4 },
  rug: { ...floor, cost: { cloth: 3 }, beauty: 1 },
  scraproof: { ...roof, cost: { scrap: 2 } },
  woodroof: { ...roof, cost: { wood: 2 } },

  // ── Defense ───────────────────────────────────────────────
  trench: { cat: 'defense', layer: 'body', size: one, hp: 100, cost: {}, solid: false, low: true, drag: true, dug: true, behaviors: [{ kind: 'pit', slow: 0.4, soaked: 0.25, fire: { damage: 11, player: 7, interval: 0.5, seconds: 30, spread: 0.12 } }, light(0xff7a24, 22, 8, 0.3, true)] },
  spikes: { cat: 'defense', layer: 'body', size: one, hp: 140, cost: { wood: 4 }, solid: false, drag: true, low: true, behaviors: [{ kind: 'trap', damage: 11, interval: 0.7, slow: 0.45, wear: 5 }] },
  barbedwire: { cat: 'defense', layer: 'body', size: one, hp: 170, cost: { scrap: 4 }, solid: false, drag: true, low: true, behaviors: [{ kind: 'trap', damage: 4, interval: 0.6, slow: 0.25, wear: 2 }] },
  mine: { cat: 'defense', layer: 'body', size: one, hp: 20, cost: { chem: 3, scrap: 2, circuit: 1 }, solid: false, low: true, behaviors: [{ kind: 'trap', damage: 190, interval: 1, slow: 1, wear: 999, blast: 2.8 }] },
  sawtrap: { cat: 'defense', layer: 'body', size: one, hp: 420, cost: { gear: 3, sheet: 2, circuit: 1 }, solid: false, low: true, watts: 25, behaviors: [{ kind: 'trap', damage: 24, interval: 0.25, slow: 0.5, wear: 1.2 }] },
  shockfence: { cat: 'defense', layer: 'body', size: one, hp: 260, cost: { pipe: 1, scrap: 3, circuit: 1 }, solid: false, drag: true, low: true, joins: true, watts: 8, behaviors: [{ kind: 'trap', damage: 9, interval: 0.8, slow: 0.4, wear: 1.5, shock: 0.9 }] },
  turret: { cat: 'defense', layer: 'body', size: one, hp: 320, cost: { gear: 2, circuit: 2, sheet: 3, pipe: 1 }, solid: true, low: true, watts: 20, behaviors: [{ kind: 'turret', range: 10, damage: 13, interval: 0.16, ammo: 'nails', magazine: 240, noise: 13 }] },
  ballista: { cat: 'defense', layer: 'body', size: one, hp: 260, cost: { wood: 12, rope: 3, gear: 1 }, solid: true, low: true, behaviors: [{ kind: 'turret', range: 12, damage: 62, interval: 2, ammo: 'bolt', magazine: 40, noise: 5 }] },
  spotlight: { cat: 'defense', layer: 'body', size: one, hp: 120, cost: { glass: 2, pipe: 1, electronics: 2 }, solid: true, low: true, watts: 10, behaviors: [light(0xfff0cc, 42, 15, 2.5)] },
  lure: { cat: 'defense', layer: 'body', size: one, hp: 380, cost: { electronics: 3, scrap: 5 }, solid: true, low: true, watts: 6, behaviors: [{ kind: 'lure', noise: 34 }] },

  // ── Power ─────────────────────────────────────────────────
  generator: { cat: 'power', layer: 'body', size: two, hp: 260, cost: { gear: 2, pipe: 2, scrap: 8, rope: 1 }, solid: true, low: true, behaviors: [{ kind: 'generator', source: 'fuel', watts: 120, noise: 15, fuel: { item: 'fuel', seconds: 90 } }] },
  solar: { cat: 'power', layer: 'body', size: two, hp: 110, cost: { glass: 6, electronics: 5, pipe: 1 }, solid: true, low: true, behaviors: [{ kind: 'generator', source: 'sun', watts: 45, noise: 0 }] },
  windmill: { cat: 'power', layer: 'body', size: one, hp: 200, cost: { sheet: 4, gear: 2, pipe: 3 }, solid: true, low: true, behaviors: [{ kind: 'generator', source: 'wind', watts: 28, noise: 4 }] },
  batterybank: { cat: 'power', layer: 'body', size: one, hp: 160, cost: { battery: 3, scrap: 4 }, solid: true, low: true, behaviors: [{ kind: 'battery', capacity: 9000 }] },
  pole: { cat: 'power', layer: 'body', size: one, hp: 120, cost: { wood: 5, electronics: 1 }, solid: true, low: true, behaviors: [{ kind: 'pole', range: 1 }] },

  // ── Subsistence ───────────────────────────────────────────
  campfire: { cat: 'living', layer: 'body', size: one, hp: 60, cost: { wood: 5 }, solid: false, bare: true, low: true, beauty: 1, behaviors: [{ kind: 'station', id: 'campfire' }, { kind: 'burner', fuel: 'wood', seconds: 75, start: 180 }, light(WARM, 26, 11, 0.7, true), { kind: 'aura', radius: 5, morale: 0.16, cap: 60, noise: 0 }] },
  stove: { cat: 'living', layer: 'body', size: one, hp: 220, cost: { sheet: 2, pipe: 1, rubble: 4 }, solid: true, low: true, beauty: 1.5, behaviors: [{ kind: 'station', id: 'campfire' }, { kind: 'burner', fuel: 'wood', seconds: 150, start: 120 }, light(WARM, 14, 8, 0.8, true), { kind: 'aura', radius: 6, morale: 0.16, cap: 66, noise: 0 }] },
  bedroll: { cat: 'living', layer: 'body', size: two, hp: 40, cost: { cloth: 5 }, solid: false, bare: true, low: true, behaviors: [{ kind: 'bed', rate: 0.55 }] },
  bed: { cat: 'living', layer: 'body', size: two, hp: 90, cost: { wood: 10, cloth: 8, nails: 8 }, solid: true, low: true, beauty: 2, behaviors: [{ kind: 'bed', rate: 0.95 }] },
  raincollector: { cat: 'living', layer: 'body', size: one, hp: 90, cost: { plastic: 6, wood: 3 }, solid: true, low: true, behaviors: [{ kind: 'producer', out: 'dirtywater', seconds: 12, cap: 12, when: 'rain' }] },
  well: { cat: 'living', layer: 'body', size: one, hp: 260, cost: { rubble: 14, pipe: 2, gear: 1 }, solid: true, low: true, beauty: 1, behaviors: [{ kind: 'producer', out: 'dirtywater', seconds: 55, cap: 8, when: 'always' }] },
  purifier: { cat: 'living', layer: 'body', size: one, hp: 120, cost: { pipe: 2, plastic: 4, circuit: 1 }, solid: true, low: true, watts: 15, behaviors: [{ kind: 'producer', out: 'water', input: 'dirtywater', seconds: 8, cap: 16, when: 'always' }] },
  planter: { cat: 'living', layer: 'body', size: two, hp: 80, cost: { wood: 6, seeds: 2 }, solid: false, low: true, beauty: 1.5, behaviors: [{ kind: 'planter', out: 'veg', qty: 6, seconds: 260, water: 'dirtywater' }] },
  crate: { cat: 'living', layer: 'body', size: one, hp: 120, cost: { wood: 8, nails: 6 }, solid: true, low: true, behaviors: [{ kind: 'storage', capacity: 220, gears: 6 }] },
  locker: { cat: 'living', layer: 'body', size: one, hp: 320, cost: { sheet: 4 }, solid: true, behaviors: [{ kind: 'storage', capacity: 500, gears: 6 }] },

  cart: { cat: 'living', layer: 'body', size: one, hp: 200, cost: { wood: 12, scrap: 6, nails: 8 }, solid: true, low: true, behaviors: [{ kind: 'tow' }, { kind: 'storage', capacity: 300, gears: 2 }] },

  // ── Work ──────────────────────────────────────────────────
  workbench: { cat: 'work', layer: 'body', size: two, hp: 160, cost: { wood: 10, scrap: 6, nails: 10 }, solid: true, low: true, behaviors: [{ kind: 'station', id: 'workbench' }] },
  forge: { cat: 'work', layer: 'body', size: two, hp: 380, cost: { rubble: 16, sheet: 2, pipe: 1 }, solid: true, low: true, behaviors: [{ kind: 'station', id: 'forge' }, light(0xff6a22, 12, 6, 0.7, true)] },
  ebench: { cat: 'work', layer: 'body', size: two, hp: 150, cost: { wood: 8, sheet: 1, electronics: 6, glass: 1 }, solid: true, low: true, behaviors: [{ kind: 'station', id: 'ebench' }] },
  chembench: { cat: 'work', layer: 'body', size: two, hp: 150, cost: { wood: 8, glass: 5, pipe: 1, chem: 2 }, solid: true, low: true, behaviors: [{ kind: 'station', id: 'chem' }] },

  mixer: { cat: 'work', layer: 'body', size: one, hp: 240, cost: { sheet: 3, gear: 2, pipe: 1, scrap: 6 }, solid: true, low: true, watts: 30, behaviors: [{ kind: 'station', id: 'mixer' }] },

  // ── Leisure ───────────────────────────────────────────────
  radio: { cat: 'leisure', layer: 'body', size: one, hp: 60, cost: { electronics: 3, scrap: 3, wood: 2 }, solid: true, low: true, watts: 5, beauty: 1, behaviors: [{ kind: 'aura', radius: 7, morale: 0.2, cap: 80, noise: 7 }, { kind: 'receiver', radius: 7 }] },
  computer: { cat: 'leisure', layer: 'body', size: one, hp: 80, cost: { circuit: 3, glass: 1, plastic: 4, wood: 4 }, solid: true, low: true, watts: 15, beauty: 1, behaviors: [{ kind: 'activity', id: 'computer', gain: 26, seconds: 0, noise: 1, minigame: 'snake' }, light(0x7dffb0, 4, 4, 1.1)] },
  arcade: { cat: 'leisure', layer: 'body', size: one, hp: 120, cost: { circuit: 4, glass: 2, sheet: 2, wood: 6 }, solid: true, watts: 20, beauty: 3, behaviors: [{ kind: 'activity', id: 'arcade', gain: 32, seconds: 0, noise: 6, minigame: 'breaker' }, light(0xff5db0, 6, 5, 1.3)] },
  guitar: { cat: 'leisure', layer: 'body', size: one, hp: 40, cost: { wood: 6, rope: 1, scrap: 1 }, solid: false, low: true, beauty: 1, behaviors: [{ kind: 'activity', id: 'guitar', gain: 17, seconds: 9, noise: 8 }] },
  couch: { cat: 'leisure', layer: 'body', size: two, hp: 90, cost: { wood: 6, cloth: 8 }, solid: true, low: true, beauty: 2, behaviors: [{ kind: 'activity', id: 'couch', gain: 11, seconds: 7, noise: 0, effects: { energy: 5 } }] },
  bookshelf: { cat: 'leisure', layer: 'body', size: one, hp: 100, cost: { wood: 9, cloth: 2 }, solid: true, beauty: 2.5, behaviors: [{ kind: 'activity', id: 'book', gain: 15, seconds: 9, noise: 0 }] },
  punchbag: { cat: 'leisure', layer: 'body', size: one, hp: 200, cost: { cloth: 6, rope: 2, pipe: 1 }, solid: true, low: true, beauty: 0.5, behaviors: [{ kind: 'activity', id: 'punchbag', gain: 16, seconds: 7, noise: 4, effects: { energy: -6 } }] },
  dartboard: { cat: 'leisure', layer: 'body', size: one, hp: 40, cost: { wood: 4, nails: 5 }, solid: true, low: true, beauty: 1, behaviors: [{ kind: 'activity', id: 'darts', gain: 13, seconds: 7, noise: 1 }] },
  bbq: { cat: 'leisure', layer: 'body', size: one, hp: 90, cost: { sheet: 1, scrap: 4 }, solid: true, low: true, beauty: 1, behaviors: [{ kind: 'activity', id: 'bbq', gain: 15, seconds: 8, noise: 2, effects: { hunger: 14 } }, { kind: 'station', id: 'campfire' }] },
  telescope: { cat: 'leisure', layer: 'body', size: one, hp: 40, cost: { glass: 4, pipe: 2, wood: 3 }, solid: true, low: true, beauty: 2, behaviors: [{ kind: 'activity', id: 'stars', gain: 21, seconds: 10, noise: 0 }] },
  hottub: { cat: 'leisure', layer: 'body', size: [2, 2], hp: 220, cost: { plastic: 14, pipe: 3, gear: 1, water: 6 }, solid: true, low: true, watts: 35, beauty: 4, behaviors: [{ kind: 'activity', id: 'hottub', gain: 38, seconds: 12, noise: 5, effects: { energy: 10, health: 8 } }, light(0x59d8ff, 2.6, 4.5, 1)] },

  // ── Decor ─────────────────────────────────────────────────
  lamp: { ...decor, cost: { electronics: 1, scrap: 2, glass: 1 }, watts: 5, beauty: 1.2, behaviors: [light(0xffcf8a, 16, 9, 1.6)] },
  firebarrel: { ...decor, solid: true, low: true, hp: 120, cost: { scrap: 5, wood: 2 }, beauty: 0.8, behaviors: [{ kind: 'burner', fuel: 'wood', seconds: 120, start: 240 }, light(WARM, 24, 10, 1.1, true), { kind: 'aura', radius: 4, morale: 0.1, cap: 52, noise: 0 }] },
  stringlights: { ...decor, drag: true, cost: { electronics: 1, rope: 1 }, watts: 2, beauty: 2, behaviors: [light(0xffb765, 6, 5, 1.8)] },
  neon: { ...decor, cost: { glass: 3, circuit: 1, chem: 1 }, watts: 8, beauty: 3.5, behaviors: [light(0xff3d6e, 13, 7, 1.5)] },
  table: { ...decor, solid: true, low: true, cost: { wood: 5 }, beauty: 0.8 },
  chair: { ...decor, low: true, cost: { wood: 3 }, beauty: 0.5 },
  pottedplant: { ...decor, low: true, cost: { seeds: 1, plastic: 1, rubble: 1 }, beauty: 2 },
  flag: { ...decor, cost: { cloth: 4, wood: 3 }, beauty: 2 },
  gnome: { ...decor, low: true, cost: { rubble: 3, chem: 1 }, beauty: 2.5 },
  trophy: { ...decor, low: true, cost: { wood: 3, nails: 4, rope: 1 }, beauty: 1.5 },
  throne: { ...decor, solid: true, low: true, hp: 160, prize: true, cost: { scrap: 8, cloth: 2 }, beauty: 5 },
  discoball: { ...decor, prize: true, cost: { glass: 3, scrap: 3 }, beauty: 5, behaviors: [light(0xc78bff, 5, 7, 1.2)] },
  aquarium: { ...decor, size: two, solid: true, low: true, hp: 60, prize: true, cost: { glass: 4, water: 2 }, beauty: 6, behaviors: [light(0x59d8ff, 2.4, 5, 1.5)] },
  phoenix: { ...decor, solid: true, hp: 220, prize: true, cost: { scrap: 14, fuel: 1 }, beauty: 8, behaviors: [light(0xff7a24, 10, 8, 1.3, true)] },

  // ── Ruined world ──────────────────────────────────────────
  brickwall: { ...wall, hidden: true, hp: 380, cost: { rubble: 7 } },
  ruinwindow: { ...wall, panel: true, hidden: true, hp: 150, cost: { rubble: 3, glass: 2 }, low: true },
  olddoor: { ...wall, panel: true, hidden: true, drag: false, hp: 130, cost: { wood: 5, scrap: 1 }, behaviors: [{ kind: 'door' }] },
  ruinfloor: { ...floor, hidden: true, cost: { rubble: 1 }, beauty: 0 },
};
