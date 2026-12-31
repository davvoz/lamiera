import type { GearStats, VitalId } from './types';

export const WORLD = { size: 96, border: 3 } as const;

export const TIME = {
  /** Real seconds in one game day. */
  daySeconds: 600,
  startHour: 8,
  dawn: 5.5,
  dusk: 20.5,
  sleepSpeed: 10,
} as const;

export const VITALS = {
  max: 100,
  start: { health: 100, hunger: 82, thirst: 78, energy: 90, morale: 65 } as Record<VitalId, number>,
  /** Loss per second. */
  drain: { hunger: 0.085, thirst: 0.12, energy: 0.085, morale: 0.07 },
  sprintEnergy: 0.35,
  starvingDamage: 0.7,
  regen: 0.45,
  regenThreshold: 45,
} as const;

export const MORALE = {
  darkness: 0.05,
  rainOutside: 0.05,
  shelterFactor: 0.45,
  /** How much the beauty around slows boredom. */
  beautyFactor: 0.02,
  beautyRadius: 6,
  /** Each repeated pastime yields less, then the desire comes back. */
  noveltyLoss: 0.4,
  noveltyPerDay: 0.55,
  noveltyFloor: 0.12,
  hordeSurvived: 14,
  tiers: [
    { id: 'inspired', min: 72, craft: 1.35, damage: 1.15 },
    { id: 'steady', min: 35, craft: 1, damage: 1 },
    { id: 'shaken', min: 12, craft: 0.75, damage: 0.88 },
    { id: 'broken', min: -1, craft: 0.5, damage: 0.75 },
  ],
} as const;

export const PLAYER = {
  radius: 0.28, speed: 3.5, sprint: 1.6, reach: 2.1, carry: 90, overweightFactor: 0.55,
  craftRange: 3.2, storageRange: 9, buildRange: 9, hurtShake: 0.5, footstepNoise: 2.5, sprintNoise: 6,
  /** Body turning speed in rad/s, and how long it keeps facing the target after a strike. */
  turn: { walking: 13, aiming: 32, guardSeconds: 0.45 },
  dodge: { speed: 9, seconds: 0.24, cooldown: 0.9, energy: 1.5 },
} as const;

/** Mouse orders, in tiles and seconds: `...From` is where you stop, `...Reach` is from where the action really starts. */
export const ORDERS = {
  arrive: 0.12, passBy: 0.25, useFrom: 1.2, harvestFrom: 0.71, harvestReach: 0.85, shootFrom: 9, closeUp: 1.5, nextFoe: 1.5,
  /** How often the route is recomputed; sooner if the destination has moved by more than `drift`. */
  replan: 0.4, retarget: 0.12, drift: 0.3,
} as const;

export const FISTS: GearStats = {
  damage: 7, speed: 2, reach: 1.25, knockback: 1.4, durability: 0, chop: 4.5, smash: 4.5, salvage: 4.5, dig: 0, build: 0,
  burn: 0, shock: 0, noise: 3, pellets: 0, spread: 0, velocity: 0,
};
export const MELEE_ARC = 1.15;

export const BUILDING = { refund: 0.6, damagedRefund: 0.35, repairShare: 0.35, repairStep: 0.34, roofSupport: 5, roofHeight: 2.08, salvageSeconds: 2 } as const;
/** `sites`: the node that marks a tile to dig, by terrain; where there is none the ground is too hard. `energy` per strike, and below `tired` you stop. */
export const DIGGING = { sites: { dirt: 'digdirt', grass: 'diggrass' } as Readonly<Record<string, string>>, refill: { soil: 3 }, energy: 0.25, tired: 4 } as const;
/**
 * What trenches hold, in full tiles. `jug`, `can`: how much a unit of water or gasoline fills. `jugs`: the most water poured with one click;
 * `tilesPerCan`: one can per click for every so many joined tiles. `rain` and `dry` per second, `flow`: how fast the level evens out.
 */
export const TRENCH = { jug: 2, can: 4, jugs: 10, tilesPerCan: 8, rain: 0.012, dry: 0.0008, flow: 2, rainBurn: 1.6 } as const;
/** Cart in tow, in tiles: how far behind it stays, how close it can be pushed, beyond what distance it is dragged free. `pace`: speed of the player, empty and full. */
export const TOW = { behind: 1.3, near: 1, radius: 0.3, snap: 2.6, reach: 2, pace: [0.88, 0.62] } as const;
export const POWER = { link: 8.5, attach: 7, tick: 0.25 } as const;
export const NOISE = { decay: 14, max: 40 } as const;
export const SCAVENGE = { perDawn: 16, safeRadius: 9, spoilsReach: 2 } as const;
export const SAVE = { version: 1, slots: 3, suspendEvery: 10 } as const;

export const HORDES = {
  firstNight: 2, every: 2, hour: 22,
  /** A handful on the very first night, before the real ones: whoever is new must not wait a quarter of an hour for the heart of the game. `told`: the hour it is announced. */
  opening: { day: 1, size: 4, told: 12 },
  /** The first zombie, alone, comes looking for whoever has reached this objective without having fought yet. `distance`: out of view, but not for long. */
  visitor: { after: 'campfire', kind: 'walker', distance: [12, 16] },
  strays: 4, strayGrowth: 1,
  /** Width of the front in radians and distance at which they appear. */
  front: 0.45, distance: [24, 32],
  base: 12, growth: 1.35, max: 70, pulses: 3, pulseGap: 16,
  dayWanderers: 11,
  /** Whoever has not advanced for this many seconds, out of sight of the player, looks for another way in. */
  lost: { seconds: 10, away: 20 },
  /** When this many are left, the panel points at the nearest one. */
  last: 5,
  /** Share of the fallen that leaves a pile to pick up, and the maximum number of piles. */
  spoils: { share: 0.25, max: 18 },
  /** A horde beaten without losses counts only if there was a shelter to defend: at least this many solid pieces. */
  shelter: 12,
  /** [type, first night it appears, weight] */
  mix: [['walker', 1, 10], ['runner', 2, 4], ['screamer', 4, 1], ['brute', 4, 1.4], ['saboteur', 6, 1.6], ['bloated', 8, 1.6]] as readonly (readonly [string, number, number])[],
} as const;

export const WEATHER = {
  /** In the fog zombies and turrets see only this share of their range. */
  fogSight: 0.6,
  /** [state, weight, minimum duration, maximum, in game hours] */
  states: [['clear', 6, 5, 10], ['rain', 3, 2, 5], ['fog', 2, 2, 4]] as readonly (readonly ['clear' | 'rain' | 'fog', number, number, number])[],
} as const;
