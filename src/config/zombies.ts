import type { ZombieDef } from './types';

export const ZOMBIES: Readonly<Record<string, ZombieDef>> = {
  walker: { hp: 55, speed: 1.25, damage: 8, interval: 1.1, radius: 0.3, scale: 1, sight: 8, structureDamage: 7, mass: 1 },
  runner: { hp: 34, speed: 3.0, damage: 6, interval: 0.8, radius: 0.27, scale: 0.94, sight: 11, structureDamage: 5, mass: 0.8 },
  screamer: { hp: 45, speed: 1.6, damage: 5, interval: 1.2, radius: 0.28, scale: 1.05, sight: 12, structureDamage: 4, mass: 0.8, scream: 26 },
  brute: { hp: 320, speed: 1.0, damage: 24, interval: 1.7, radius: 0.5, scale: 1.55, sight: 9, structureDamage: 42, mass: 5, spoils: 'trove' },
  /** Durante l'orda ignora il giocatore e va a spegnere la fortezza. */
  saboteur: { hp: 70, speed: 1.9, damage: 9, interval: 0.9, radius: 0.28, scale: 1, sight: 10, structureDamage: 22, mass: 0.9, saboteur: true },
  /** Scoppia quando muore e quando arriva a colpire. */
  bloated: { hp: 95, speed: 1.05, damage: 0, interval: 1.4, radius: 0.42, scale: 1.12, sight: 8, structureDamage: 0, mass: 2, burst: { radius: 2.4, zombies: 70, player: 32, structures: 220 } },
  /** L'armatura toglie una quota fissa a ogni colpo: servono botte pesanti, mine o fuoco. */
  colossus: { hp: 900, speed: 0.85, damage: 34, interval: 1.9, radius: 0.54, scale: 1.95, sight: 10, structureDamage: 85, mass: 9, armor: 8, spoils: 'trove' },
};
export const ZOMBIE_AI = { separation: 2.6, hordeSpeed: 1.15, doorFactor: 1, structureCost: 14, wanderRadius: 7, stagger: 0.22, corpseSeconds: 14, loseSight: 6, despawn: 40, pathRefresh: 0.35, armorLeak: 0.25 } as const;
export const HUMAN_LOOT = { chance: 0.28, items: [['cloth', 2], ['scrap', 1], ['nails', 5], ['can', 1], ['chem', 1], ['beans', 1]] as readonly (readonly [string, number])[] } as const;
