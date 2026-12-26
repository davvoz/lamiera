import type { Input } from '../../app/Input';

export const SCREEN = { w: 480, h: 360 } as const;

/** A pastime inside the game: it draws on a 480×360 screen. */
export interface MiniGame {
  readonly title: string;
  readonly color: string;
  score: number;
  over: boolean;
  /** Score that earns full satisfaction. */
  readonly par: number;
  update(input: Input, dt: number): void;
  draw(ctx: CanvasRenderingContext2D): void;
}
