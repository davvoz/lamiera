import { NOISE } from '../../config/balance';
import { dist, type Point } from '../core/math';

interface Source extends Point { radius: number; ttl: number }

/** Tutto ciò che fa rumore attira: è il prezzo di comodità e svaghi. */
export class Noise {
  private sources: Source[] = [];
  private shown = 0;
  /** Livello mostrato al giocatore, 0..1. */
  get level(): number { return Math.min(1, this.shown / NOISE.max); }

  emit(at: Point, radius: number, ttl = 0.6): void { this.sources.push({ x: at.x, y: at.y, radius, ttl }); }
  /** Rumore continuo: va rinnovato a ogni passo. */
  sustain(at: Point, radius: number): void { this.emit(at, radius, 0.05); }

  update(dt: number): void {
    const loudest = this.sources.reduce((max, s) => Math.max(max, s.radius), 0);
    this.shown = Math.max(loudest, this.shown - NOISE.decay * dt);
    this.sources.forEach((s) => { s.ttl -= dt; });
    this.sources = this.sources.filter((s) => s.ttl > 0);
  }

  heardFrom(p: Point): Point | null {
    let best: Point | null = null;
    let loudest = 0;
    for (const s of this.sources) {
      const perceived = s.radius - dist(p, s);
      if (perceived > loudest) { loudest = perceived; best = s; }
    }
    return best ? { x: best.x, y: best.y } : null;
  }
}
