import { MAPPING, MARKER_KINDS, type MarkerKind } from '../../config/markers';
import { dist, type Point } from '../core/math';
import type { World } from '../World';

export interface Marker { readonly x: number; readonly y: number; readonly kind: MarkerKind }
export type MarkProblem = 'map' | 'marker' | 'outside';
export type SavedMarker = [number, number, MarkerKind];

/** La mappa fabbricata e i segnaposto che ci si pianta sopra. */
export class Cartography {
  private pins: Marker[] = [];
  constructor(private readonly world: World) {}

  get markers(): readonly Marker[] { return this.pins; }
  /** La mappa si legge solo se è nello zaino. */
  get hasMap(): boolean { return this.world.player.bag.count(MAPPING.map) > 0; }
  /** Segnaposto ancora da piantare. */
  get spare(): number { return this.world.player.bag.count(MAPPING.marker); }

  /** Il segnaposto più vicino a un punto della mappa, se è abbastanza vicino. */
  at(p: Point): Marker | null {
    const near = this.pins.filter((m) => dist(m, p) <= MAPPING.reach);
    return near.toSorted((a, b) => dist(a, p) - dist(b, p))[0] ?? null;
  }

  /** Pianta un segnaposto; su uno che c'è già ne cambia gratis il simbolo. */
  mark(p: Point, kind: MarkerKind): MarkProblem | null {
    if (!this.hasMap) return 'map';
    if (!this.world.ground.inside(Math.floor(p.x), Math.floor(p.y))) return 'outside';
    const old = this.at(p);
    if (!old && this.world.player.bag.take(MAPPING.marker, 1) === 0) return 'marker';
    const marker: Marker = old ? { ...old, kind } : { x: p.x, y: p.y, kind };
    this.pins = [...this.pins.filter((m) => m !== old), marker];
    this.world.events.emit('marked', { marker });
    return null;
  }

  /** Toglie un segnaposto e lo rimette nello zaino. */
  unmark(marker: Marker): void {
    if (!this.pins.includes(marker)) return;
    this.pins = this.pins.filter((m) => m !== marker);
    this.world.give(MAPPING.marker, 1, this.world.player);
  }

  save(): SavedMarker[] { return this.pins.map(({ x, y, kind }) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10, kind]); }
  load(saved: readonly SavedMarker[]): void { this.pins = saved.filter(([, , kind]) => MARKER_KINDS.includes(kind)).map(([x, y, kind]) => ({ x, y, kind })); }
}
