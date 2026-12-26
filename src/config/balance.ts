import type { GearStats, VitalId } from './types';

export const WORLD = { size: 96, border: 3 } as const;

export const TIME = {
  /** Secondi reali per un giorno di gioco. */
  daySeconds: 600,
  startHour: 8,
  dawn: 5.5,
  dusk: 20.5,
  sleepSpeed: 10,
} as const;

export const VITALS = {
  max: 100,
  start: { health: 100, hunger: 82, thirst: 78, energy: 90, morale: 65 } as Record<VitalId, number>,
  /** Perdita al secondo. */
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
  /** Quanto la bellezza attorno rallenta la noia. */
  beautyFactor: 0.02,
  beautyRadius: 6,
  /** Ogni svago ripetuto rende meno, poi la voglia torna. */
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
  /** Giro del corpo in rad/s, e per quanto si resta rivolti al bersaglio dopo un colpo. */
  turn: { walking: 13, aiming: 32, guardSeconds: 0.45 },
  dodge: { speed: 9, seconds: 0.24, cooldown: 0.9, energy: 1.5 },
} as const;

/** Ordini col mouse, in caselle e secondi: `...From` è dove ci si ferma, `...Reach` da dove si comincia davvero. */
export const ORDERS = {
  arrive: 0.12, passBy: 0.25, useFrom: 1.2, harvestFrom: 0.71, harvestReach: 0.85, shootFrom: 9, closeUp: 1.5, nextFoe: 1.5,
  /** Ogni quanto si rifà la strada; prima, se la meta si è spostata più di `drift`. */
  replan: 0.4, retarget: 0.12, drift: 0.3,
} as const;

export const FISTS: GearStats = {
  damage: 7, speed: 2, reach: 1.25, knockback: 1.4, durability: 0, chop: 4.5, smash: 4.5, salvage: 4.5, build: 0,
  burn: 0, shock: 0, noise: 3, pellets: 0, spread: 0, velocity: 0,
};
export const MELEE_ARC = 1.15;

export const BUILDING = { refund: 0.6, damagedRefund: 0.35, repairShare: 0.35, repairStep: 0.34, roofSupport: 5, roofHeight: 2.08, salvageSeconds: 2 } as const;
export const POWER = { link: 8.5, attach: 7, tick: 0.25 } as const;
export const NOISE = { decay: 14, max: 40 } as const;
export const SCAVENGE = { perDawn: 16, safeRadius: 9, spoilsReach: 2 } as const;
export const SAVE = { version: 1, slots: 3, suspendEvery: 10 } as const;

export const HORDES = {
  firstNight: 2, every: 2, hour: 22,
  strays: 4, strayGrowth: 1,
  /** Apertura del fronte in radianti e distanza a cui compaiono. */
  front: 0.45, distance: [24, 32],
  base: 12, growth: 1.35, max: 70, pulses: 3, pulseGap: 16,
  dayWanderers: 11,
  /** Quota dei caduti che lascia un mucchio da raccogliere, e quanti al massimo. */
  spoils: { share: 0.25, max: 18 },
  /** [tipo, prima notte in cui compare, peso] */
  mix: [['walker', 1, 10], ['runner', 2, 4], ['screamer', 4, 1], ['brute', 4, 1.4], ['saboteur', 6, 1.6], ['bloated', 8, 1.6]] as readonly (readonly [string, number, number])[],
} as const;

export const WEATHER = {
  /** Nella nebbia zombie e torrette vedono solo questa quota della loro portata. */
  fogSight: 0.6,
  /** [stato, peso, durata minima, massima in ore di gioco] */
  states: [['clear', 6, 5, 10], ['rain', 3, 2, 5], ['fog', 2, 2, 4]] as readonly (readonly ['clear' | 'rain' | 'fog', number, number, number])[],
} as const;
