import { BLUEPRINTS, PARTS } from '../../config/gear';
import type { Cost, GearStats, StationId } from '../../config/types';

export type BlueprintId = keyof typeof BLUEPRINTS;

export function combineStats(blueprint: BlueprintId, parts: readonly string[]): GearStats {
  const stats: GearStats = { ...BLUEPRINTS[blueprint].base };
  const keys = Object.keys(stats) as (keyof GearStats)[];
  parts.forEach((id) => keys.forEach((key) => { stats[key] += PARTS[id].add?.[key] ?? 0; }));
  parts.forEach((id) => keys.forEach((key) => { stats[key] *= PARTS[id].mul?.[key] ?? 1; }));
  return stats;
}

export function assemblyCost(parts: readonly string[]): Cost {
  const total: Record<string, number> = {};
  parts.forEach((id) => Object.entries(PARTS[id].cost).forEach(([item, qty]) => { total[item] = (total[item] ?? 0) + qty; }));
  return total;
}

export function assemblyStations(parts: readonly string[]): StationId[] {
  return [...new Set(parts.map((id) => PARTS[id].station).filter((s): s is StationId => s !== undefined))];
}

export const partsFor = (blueprint: BlueprintId, slot: string): string[] =>
  Object.keys(PARTS).filter((id) => PARTS[id].blueprint === blueprint && PARTS[id].slot === slot);

/** Tipo, pezzi e usura. */
export type SavedGear = [BlueprintId, string[], number];

/** Arma o attrezzo inventato dal giocatore, un pezzo per innesto. */
export class Gear {
  readonly stats: GearStats;
  constructor(readonly blueprint: BlueprintId, readonly parts: readonly string[], public wear = 0) {
    this.stats = combineStats(blueprint, parts);
  }
  static from([blueprint, parts, wear]: SavedGear): Gear { return new Gear(blueprint, parts, wear); }
  toJSON(): SavedGear { return [this.blueprint, [...this.parts], this.wear]; }
  get core(): string { return this.parts[0]; }
  get ammo(): string | undefined { return PARTS[this.core].ammo; }
  get auto(): boolean { return this.blueprint === 'melee' || PARTS[this.core].auto === true; }
  get condition(): number { return Math.max(0, 1 - this.wear / this.stats.durability); }
  /** Consuma l'oggetto; vero quando si rompe. */
  use(): boolean {
    this.wear += 1;
    return this.wear >= this.stats.durability;
  }
}
