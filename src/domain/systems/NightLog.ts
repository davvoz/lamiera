import { HORDES } from '../../config/balance';
import { ZOMBIES } from '../../config/zombies';
import type { Point } from '../core/math';
import type { World } from '../World';
import type { HordePlan } from './hordePlan';
import { clearSpoils, dropSpoils } from './scavenge';

type Tally = Record<string, number>;

/** How a horde night went. Structures are counted by type. */
export interface NightReport {
  readonly day: number;
  readonly kind: string;
  readonly size: number;
  /** Kills, by whose hand: `player` or the type of defense. */
  readonly slain: Tally;
  /** Damage stopped by walls, doors and machines. */
  readonly absorbed: Tally;
  readonly lost: Tally;
  /** Health lost by the player. */
  hurt: number;
  /** Piles of stuff left on the ground. */
  spoils: number;
}
interface Fallen extends Point { readonly kind: string }
export interface NightState { readonly running: NightReport | null; readonly fallen: Fallen[]; readonly pending: NightReport | null }

const count = (tally: Tally, id: string, amount = 1): void => { tally[id] = (tally[id] ?? 0) + amount; };
export const total = (tally: Tally): number => Object.values(tally).reduce((sum, n) => sum + n, 0);

/** Keeps the tally of the current horde; when it is over, leaves the loot and a report to read by day. */
export class NightLog {
  private running: NightReport | null = null;
  private fallen: Fallen[] = [];
  private pending: NightReport | null = null;

  constructor(private readonly world: World) {
    const { events } = world;
    events.on('hordeStart', ({ plan }) => this.open(plan));
    events.on('hordeEnd', () => this.close());
    events.on('zombieDied', ({ zombie, by }) => {
      if (!this.running || !zombie.horde) return;
      if (by) count(this.running.slain, by);
      this.fallen.push({ kind: zombie.kind, x: zombie.x, y: zombie.y });
    });
    events.on('structureHit', ({ structure, amount }) => { if (this.running && structure.def.solid) count(this.running.absorbed, structure.defId, amount); });
    events.on('structureRemoved', ({ structure, destroyed }) => { if (this.running && destroyed && !structure.wild) count(this.running.lost, structure.defId); });
    events.on('playerHurt', ({ amount }) => { if (this.running) this.running.hurt += amount; });
  }

  private open({ day, kind, size }: HordePlan): void {
    clearSpoils(this.world);
    this.fallen = [];
    this.running = { day, kind, size, slain: {}, absorbed: {}, lost: {}, hurt: 0, spoils: 0 };
  }

  private close(): void {
    if (!this.running) return;
    const report = this.running;
    report.spoils = dropSpoils(this.world, this.richest());
    this.pending = report;
    this.running = null;
    this.fallen = [];
    if (total(report.lost) === 0 && this.sheltered) this.world.events.emit('hordeFlawless', { size: report.size });
  }

  /** Is there a shelter worth the name, or only a few pieces here and there? */
  get sheltered(): boolean { return [...this.world.structures.values()].filter((s) => !s.wild && s.def.solid).length >= HORDES.shelter; }

  /** Those who carry good stuff always leave it; among the others, one every so many. */
  private richest(): Fallen[] {
    const { share, max } = HORDES.spoils;
    const mixed = this.world.rng.shuffle(this.fallen);
    const rich = mixed.filter((f) => ZOMBIES[f.kind].spoils);
    const common = mixed.filter((f) => !ZOMBIES[f.kind].spoils).slice(0, Math.ceil(this.fallen.length * share));
    return [...rich, ...common].slice(0, max);
  }

  /** Piles left by the last horde, until the report has been read. */
  get spoils(): number { return this.pending?.spoils ?? 0; }

  /** The report to show: only once, and not before dawn. */
  take(): NightReport | null {
    if (this.world.clock.isNight) return null;
    const report = this.pending;
    this.pending = null;
    return report;
  }

  save(): NightState { return structuredClone({ running: this.running, fallen: this.fallen, pending: this.pending }); }
  load(state: NightState): void { Object.assign(this, structuredClone(state)); }
}
