import type { BlueprintDef, PartDef } from './types';

const ZERO = { damage: 0, speed: 1, reach: 0, knockback: 0, durability: 0, chop: 0, smash: 0, salvage: 0, dig: 0, build: 0, burn: 0, shock: 0, noise: 0, pellets: 0, spread: 0, velocity: 0 };

/** An object is invented by choosing one part per slot: its stats are the sum of the parts. */
export const BLUEPRINTS: Readonly<Record<'melee' | 'ranged', BlueprintDef>> = {
  melee: { slots: ['head', 'handle', 'mod'], base: { ...ZERO, damage: 4, speed: 1.9, reach: 1.1, knockback: 1, durability: 20, chop: 3, smash: 3, salvage: 3, noise: 4 } },
  ranged: { slots: ['core', 'stock', 'mod'], base: { ...ZERO, durability: 60, knockback: 1, pellets: 1, spread: 0.05, velocity: 20 } },
};

export const PARTS: Readonly<Record<string, PartDef>> = {
  hammer: { blueprint: 'melee', slot: 'head', cost: { scrap: 3 }, add: { damage: 12, smash: 9, build: 1, durability: 90, knockback: 1.5, salvage: 3 } },
  axe: { blueprint: 'melee', slot: 'head', cost: { scrap: 4 }, add: { damage: 18, chop: 15, durability: 80, knockback: 0.6 }, mul: { speed: 0.92 } },
  crowbar: { blueprint: 'melee', slot: 'head', cost: { scrap: 4 }, add: { damage: 13, salvage: 15, smash: 3, durability: 110, knockback: 0.8 } },
  pick: { blueprint: 'melee', slot: 'head', cost: { scrap: 5 }, add: { damage: 17, smash: 17, dig: 6, durability: 100, reach: 0.1 }, mul: { speed: 0.85 } },
  shovel: { blueprint: 'melee', slot: 'head', cost: { scrap: 4 }, add: { damage: 14, dig: 12, durability: 130, knockback: 1.4, reach: 0.1 }, mul: { speed: 0.95 } },
  machete: { blueprint: 'melee', slot: 'head', cost: { scrap: 5 }, add: { damage: 21, chop: 6, durability: 70, reach: 0.2 }, mul: { speed: 1.3 } },
  spikes: { blueprint: 'melee', slot: 'head', cost: { nails: 14, wood: 2 }, add: { damage: 24, durability: 55, knockback: 1.6 } },
  mace: { blueprint: 'melee', slot: 'head', cost: { rubble: 4, rope: 1 }, add: { damage: 27, smash: 13, durability: 75, knockback: 3.4 }, mul: { speed: 0.68 } },
  sawblade: { blueprint: 'melee', slot: 'head', cost: { gear: 2, sheet: 1 }, station: 'workbench', add: { damage: 37, chop: 19, salvage: 9, durability: 120, reach: 0.15 }, mul: { speed: 0.95 } },
  sign: { blueprint: 'melee', slot: 'head', cost: { sheet: 2, nails: 6 }, station: 'workbench', add: { damage: 30, durability: 130, reach: 0.4, knockback: 4.5 }, mul: { speed: 0.72 } },

  stick: { blueprint: 'melee', slot: 'handle', cost: { wood: 2 }, add: { durability: 10 } },
  bat: { blueprint: 'melee', slot: 'handle', cost: { wood: 5 }, add: { damage: 4, durability: 30, knockback: 0.8, reach: 0.1 } },
  longpole: { blueprint: 'melee', slot: 'handle', cost: { wood: 5, rope: 1 }, add: { reach: 0.75, durability: 20 }, mul: { speed: 0.82 } },
  rebar: { blueprint: 'melee', slot: 'handle', cost: { scrap: 5 }, add: { damage: 6, durability: 80, reach: 0.15 }, mul: { speed: 0.95 } },
  pipegrip: { blueprint: 'melee', slot: 'handle', cost: { pipe: 1, cloth: 1 }, station: 'workbench', add: { damage: 8, durability: 130, reach: 0.25 } },

  none: { blueprint: 'melee', slot: 'mod', cost: {} },
  tape: { blueprint: 'melee', slot: 'mod', cost: { cloth: 3 }, mul: { speed: 1.18, durability: 1.25 } },
  barbs: { blueprint: 'melee', slot: 'mod', cost: { scrap: 4, nails: 4 }, add: { damage: 9 }, mul: { durability: 0.9 } },
  ballast: { blueprint: 'melee', slot: 'mod', cost: { rubble: 3, rope: 1 }, add: { knockback: 3, smash: 5, damage: 6 }, mul: { speed: 0.82 } },
  torch: { blueprint: 'melee', slot: 'mod', cost: { cloth: 3, fuel: 1 }, add: { burn: 9, damage: 3 } },
  tesla: { blueprint: 'melee', slot: 'mod', cost: { battery: 1, circuit: 1 }, station: 'workbench', add: { shock: 1.1, damage: 7 } },
  engine: { blueprint: 'melee', slot: 'mod', cost: { gear: 2, fuel: 2, pipe: 1 }, station: 'workbench', add: { damage: 12, noise: 12, chop: 8, salvage: 6 }, mul: { speed: 1.6 } },

  crossbow: { blueprint: 'ranged', slot: 'core', cost: { wood: 5, rope: 2, scrap: 2 }, ammo: 'bolt', add: { damage: 44, speed: 0, noise: 3, durability: 60, velocity: 6 }, mul: { speed: 1.1 } },
  nailer: { blueprint: 'ranged', slot: 'core', cost: { pipe: 1, gear: 1, scrap: 4 }, station: 'workbench', ammo: 'nails', auto: true, add: { damage: 12, noise: 10, durability: 220, spread: 0.04 }, mul: { speed: 6.5 } },
  scattergun: { blueprint: 'ranged', slot: 'core', cost: { pipe: 2, scrap: 4, nails: 6 }, station: 'workbench', ammo: 'shell', add: { damage: 15, pellets: 7, spread: 0.2, noise: 26, knockback: 3, durability: 50, velocity: 5 }, mul: { speed: 1.15 } },
  coilgun: { blueprint: 'ranged', slot: 'core', cost: { pipe: 1, circuit: 3, battery: 2 }, station: 'ebench', ammo: 'nails', add: { damage: 68, shock: 0.8, noise: 8, durability: 160, velocity: 22 }, mul: { speed: 1.5 } },

  woodstock: { blueprint: 'ranged', slot: 'stock', cost: { wood: 4 }, mul: { spread: 0.8 } },
  frame: { blueprint: 'ranged', slot: 'stock', cost: { scrap: 5 }, add: { durability: 80 }, mul: { speed: 1.12 } },
  padded: { blueprint: 'ranged', slot: 'stock', cost: { wood: 3, cloth: 4, rope: 1 }, mul: { spread: 0.5 } },

  bare: { blueprint: 'ranged', slot: 'mod', cost: {} },
  scope: { blueprint: 'ranged', slot: 'mod', cost: { glass: 2, scrap: 2 }, mul: { spread: 0.35, damage: 1.2, velocity: 1.2 } },
  silencer: { blueprint: 'ranged', slot: 'mod', cost: { plastic: 3, cloth: 2 }, mul: { noise: 0.25 } },
  drum: { blueprint: 'ranged', slot: 'mod', cost: { gear: 1, sheet: 1 }, station: 'workbench', mul: { speed: 1.5, spread: 1.25 } },
  incendiary: { blueprint: 'ranged', slot: 'mod', cost: { fuel: 2, cloth: 2 }, add: { burn: 10 } },
};
