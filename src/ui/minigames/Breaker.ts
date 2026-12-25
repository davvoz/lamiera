import type { Input } from '../../app/Input';
import { text } from '../../i18n';
import { type MiniGame, SCREEN } from './MiniGame';

const BRICK = { cols: 10, rows: 6, w: SCREEN.w / 10, h: 20, top: 34 };
const COLORS = ['#ff5a7a', '#ff9a3c', '#ffd34d', '#8fe06a', '#57c8ff', '#b78cff'];

export class Breaker implements MiniGame {
  readonly title = text.ui.breaker;
  readonly color = '#ffc36b';
  readonly par = 36;
  score = 0;
  over = false;
  private paddle = SCREEN.w / 2;
  private readonly ball = { x: SCREEN.w / 2, y: 280, vx: 120, vy: -230 };
  private bricks = this.wall();

  private wall(): boolean[] { return new Array<boolean>(BRICK.cols * BRICK.rows).fill(true); }

  update(input: Input, dt: number): void {
    if (this.over) return;
    const direction = Number(input.isHeld('right')) - Number(input.isHeld('left'));
    this.paddle = Math.min(SCREEN.w - 40, Math.max(40, this.paddle + direction * 430 * dt));
    const { ball } = this;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.x < 6 || ball.x > SCREEN.w - 6) { ball.vx = Math.abs(ball.vx) * (ball.x < 6 ? 1 : -1); }
    if (ball.y < 6) ball.vy = Math.abs(ball.vy);
    if (ball.y > SCREEN.h) this.over = true;
    this.bouncePaddle();
    this.hitBrick();
  }

  private bouncePaddle(): void {
    const { ball } = this;
    if (ball.vy < 0 || ball.y < 332 || ball.y > 346 || Math.abs(ball.x - this.paddle) > 46) return;
    ball.vy = -Math.min(420, Math.abs(ball.vy) * 1.025);
    ball.vx = (ball.x - this.paddle) * 6.4;
  }

  private hitBrick(): void {
    const { ball } = this;
    const column = Math.floor(ball.x / BRICK.w);
    const row = Math.floor((ball.y - BRICK.top) / BRICK.h);
    if (row < 0 || row >= BRICK.rows || column < 0 || column >= BRICK.cols) return;
    const index = row * BRICK.cols + column;
    if (!this.bricks[index]) return;
    this.bricks[index] = false;
    ball.vy *= -1;
    this.score += 1;
    if (this.bricks.every((b) => !b)) this.bricks = this.wall();
  }

  draw(ctx: CanvasRenderingContext2D): void {
    this.bricks.forEach((alive, i) => {
      if (!alive) return;
      const row = Math.floor(i / BRICK.cols);
      ctx.fillStyle = COLORS[row];
      ctx.fillRect((i % BRICK.cols) * BRICK.w + 2, BRICK.top + row * BRICK.h + 2, BRICK.w - 4, BRICK.h - 4);
    });
    ctx.fillStyle = this.color;
    ctx.fillRect(this.paddle - 40, 336, 80, 9);
    ctx.beginPath();
    ctx.arc(this.ball.x, this.ball.y, 6, 0, 6.3);
    ctx.fill();
  }
}
