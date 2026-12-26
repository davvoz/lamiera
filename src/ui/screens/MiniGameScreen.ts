import type { GameContext } from '../../app/GameContext';
import { ActivityBehavior } from '../../domain/behaviors/utility';
import type { Structure } from '../../domain/model/Structure';
import { fill, text } from '../../i18n';
import type { Screen } from '../Screen';
import { Breaker } from '../minigames/Breaker';
import { type MiniGame, SCREEN } from '../minigames/MiniGame';
import { Snake } from '../minigames/Snake';
import { BODY, C, DISPLAY } from '../kit/theme';
import type { Ui } from '../kit/Ui';

const GAMES: Record<'snake' | 'breaker', () => MiniGame> = { snake: () => new Snake(), breaker: () => new Breaker() };

/** A cathode ray tube with a real little game inside. Outside the world goes on: the horde does not wait. */
export class MiniGameScreen implements Screen {
  readonly pauses = false;
  readonly modal = true;
  private readonly game: MiniGame;
  private rewarded = false;
  private lastScore = 0;
  constructor(id: 'snake' | 'breaker', private readonly structure: Structure) { this.game = GAMES[id](); }

  draw(ui: Ui, context: GameContext, dt: number): void {
    const { game } = this;
    const { world } = context;
    if (!this.structure.active || world.threatNear()) {
      context.say(this.structure.active ? text.message.interrupted : text.status.nopower, 'bad');
      context.open(null);
      return;
    }
    game.update(ui.input, dt);
    if (game.score !== this.lastScore) { this.lastScore = game.score; context.sound('blip'); }
    const h = Math.min(760, ui.h - 16);
    const tube = { w: ((h - 190) * 4) / 3, h: h - 190 };
    const w = tube.w + 120;
    const x = (ui.w - w) / 2;
    const y = (ui.h - h) / 2;
    ui.rect({ x: 0, y: 0, w: ui.w, h: ui.h }, '#070504', 0, 0.62);
    ui.block({ x: 0, y: 0, w: ui.w, h: ui.h });
    ui.plate({ x, y, w, h });
    ui.text(game.title, x + 46, y + 44, { size: 32, font: 'display', color: C.amber });
    ui.text(fill(text.ui.score, { n: game.score }), x + w - 46, y + 44, { size: 28, font: 'display', align: 'right' });
    this.drawTube(ui, x + 60, y + 82, tube.w, tube.h);
    ui.text(`${text.ui.arrows}   ·   ${text.ui.minigameExit}`, ui.w / 2, y + h - 40, { size: 20, align: 'center', color: C.muted });
    if (game.over && ui.input.mouse.clicked) context.open(null);
  }

  private drawTube(ui: Ui, x: number, y: number, w: number, h: number): void {
    const { ctx } = ui;
    const { game } = this;
    ui.rect({ x: x - 12, y: y - 12, w: w + 24, h: h + 24 }, '#0b0807', 34);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 26);
    ctx.clip();
    const glow = ctx.createRadialGradient(x + w / 2, y + h / 2, 30, x + w / 2, y + h / 2, w * 0.62);
    glow.addColorStop(0, '#12241b');
    glow.addColorStop(1, '#040706');
    ctx.fillStyle = glow;
    ctx.fillRect(x, y, w, h);
    ctx.translate(x, y);
    ctx.scale(w / SCREEN.w, h / SCREEN.h);
    ctx.shadowColor = game.color;
    ctx.shadowBlur = 12;
    game.draw(ctx);
    if (game.over) {
      ctx.textAlign = 'center';
      ctx.fillStyle = game.color;
      ctx.font = `40px ${DISPLAY}`;
      ctx.fillText(fill(text.ui.score, { n: game.score }), SCREEN.w / 2, 170);
      ctx.font = `600 18px ${BODY}`;
      ctx.fillText(text.ui.click, SCREEN.w / 2, 210);
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    for (let line = 0; line < SCREEN.h; line += 3) ctx.fillRect(0, line, SCREEN.w, 1.2);
    ctx.restore();
  }

  close(context: GameContext): void {
    if (this.rewarded || this.game.score === 0) return;
    this.rewarded = true;
    const activity = this.structure.find(ActivityBehavior);
    if (activity) context.world.leisure.finishMinigame(activity, this.game.score / this.game.par);
  }
}
