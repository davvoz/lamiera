import type { Input } from '../../app/Input';

export const SCREEN = { w: 480, h: 360 } as const;

/** Un passatempo dentro il gioco: disegna su uno schermo di 480×360. */
export interface MiniGame {
  readonly title: string;
  readonly color: string;
  score: number;
  over: boolean;
  /** Punteggio che vale la soddisfazione piena. */
  readonly par: number;
  update(input: Input, dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
}
