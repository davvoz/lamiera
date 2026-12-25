import { HORDES } from '../../config/balance';
import { ZOMBIES } from '../../config/zombies';
import type { Point } from '../core/math';
import type { World } from '../World';
import type { HordePlan } from './hordePlan';
import { clearSpoils, dropSpoils } from './scavenge';

type Tally = Record<string, number>;

/** Com'è andata una notte d'orda. Le strutture sono contate per tipo. */
export interface NightReport {
  readonly day: number;
  readonly kind: string;
  readonly size: number;
  /** Abbattuti, per mano di chi: `player` o il tipo di difesa. */
  readonly slain: Tally;
  /** Danni fermati da muri, porte e macchine. */
  readonly absorbed: Tally;
  readonly lost: Tally;
  /** Salute persa dal giocatore. */
  hurt: number;
  /** Mucchi di roba lasciati a terra. */
  spoils: number;
}
interface Fallen extends Point { readonly kind: string }
export interface NightState { readonly running: NightReport | null; readonly fallen: Fallen[]; readonly pending: NightReport | null }

const count = (tally: Tally, id: string, amount = 1): void => { tally[id] = (tally[id] ?? 0) + amount; };
export const total = (tally: Tally): number => Object.values(tally).reduce((sum, n) => sum + n, 0);

/** Tiene il conto dell'orda in corso; a cose fatte lascia il bottino e un resoconto da leggere di giorno. */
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
    this.running.spoils = dropSpoils(this.world, this.richest());
    this.pending = this.running;
    this.running = null;
    this.fallen = [];
  }

  /** Chi porta roba buona la lascia sempre; tra gli altri, uno ogni tanti. */
  private richest(): Fallen[] {
    const { share, max } = HORDES.spoils;
    const mixed = this.world.rng.shuffle(this.fallen);
    const rich = mixed.filter((f) => ZOMBIES[f.kind].spoils);
    const common = mixed.filter((f) => !ZOMBIES[f.kind].spoils).slice(0, Math.ceil(this.fallen.length * share));
    return [...rich, ...common].slice(0, max);
  }

  /** Mucchi lasciati dall'ultima orda, finché il resoconto non è stato letto. */
  get spoils(): number { return this.pending?.spoils ?? 0; }

  /** Il resoconto da mostrare: una volta sola, e non prima dell'alba. */
  take(): NightReport | null {
    if (this.world.clock.isNight) return null;
    const report = this.pending;
    this.pending = null;
    return report;
  }

  save(): NightState { return structuredClone({ running: this.running, fallen: this.fallen, pending: this.pending }); }
  load(state: NightState): void { Object.assign(this, structuredClone(state)); }
}
