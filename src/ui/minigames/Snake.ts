import type { Input } from '../../app/Input';
import type { Action } from '../../config/controls';
import { text } from '../../i18n';
import { type MiniGame, SCREEN } from './MiniGame';

const CELL = 20;
const COLS = SCREEN.w / CELL;
const ROWS = SCREEN.h / CELL;
type Tile = [number, number];
const TURNS: readonly [Action, Tile][] = [['up', [0, -1]], ['down', [0, 1]], ['left', [-1, 0]], ['right', [1, 0]]];

export class Snake implements MiniGame {
  readonly title = text.ui.snake;
  readonly color = '#6dffa8';
  readonly par = 14;
  score = 0;
  over = false;
  private readonly body: Tile[] = [[8, 9], [7, 9], [6, 9]];
  private heading: Tile = [1, 0];
  private readonly turns: Tile[] = [];
  private food: Tile = [16, 9];
  private timer = 0;

  update(input: Input, dt: number): void {
    TURNS.forEach(([action, turn]) => { if (input.wasPressed(action) && this.turns.length < 2) this.turns.push(turn); });
    if (this.over) return;
    this.timer += dt;
    const pace = Math.max(0.07, 0.15 - this.score * 0.004);
    if (this.timer < pace) return;
    this.timer = 0;
    this.advance();
  }

  private advance(): void {
    const turn = this.turns.shift();
    if (turn && turn[0] !== -this.heading[0] && turn[1] !== -this.heading[1]) this.heading = turn;
    const [x, y] = this.body[0];
    const head: Tile = [x + this.heading[0], y + this.heading[1]];
    const outside = head[0] < 0 || head[1] < 0 || head[0] >= COLS || head[1] >= ROWS;
    if (outside || this.body.some(([bx, by]) => bx === head[0] && by === head[1])) { this.over = true; return; }
    this.body.unshift(head);
    if (head[0] !== this.food[0] || head[1] !== this.food[1]) { this.body.pop(); return; }
    this.score += 1;
    do this.food = [Math.floor(Math.random() * COLS), Math.floor(Math.random() * ROWS)];
    while (this.body.some(([bx, by]) => bx === this.food[0] && by === this.food[1]));
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = this.color;
    this.body.forEach(([x, y], i) => { ctx.globalAlpha = 1 - (i / this.body.length) * 0.55; ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2); });
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc((this.food[0] + 0.5) * CELL, (this.food[1] + 0.5) * CELL, CELL * 0.36, 0, 6.3);
    ctx.fill();
  }
}
