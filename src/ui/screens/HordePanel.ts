import type { GameContext } from '../../app/GameContext';
import { dist, type Point } from '../../domain/core/math';
import { headcount, type HordePlan, type Side, sideAngle } from '../../domain/systems/hordePlan';
import { fill, text } from '../../i18n';
import { C } from '../kit/theme';
import type { Ui } from '../kit/Ui';

const HEIGHT = 66;
const ARROW = 30;

export const sidesLabel = (plan: HordePlan): string => plan.sides.map((side) => text.side[side]).join(text.ui.and);
export const headcountLabel = (plan: HordePlan): string => headcount(plan).map(([kind, n]) => `${n} ${text.zombie[kind][n === 1 ? 0 : 1]}`).join(', ');

/** Tonight's horde below the clock: from where, how many, what character it has. */
export class HordePanel {
  /** Draws the panel and returns the height it takes up. */
  draw(ui: Ui, game: GameContext, y: number): number {
    const { horde } = game.world;
    const plan = horde.current(game.world);
    if (!plan) return 0;
    const [name, hint] = text.hordeKind[plan.kind];
    const box = { x: ui.w / 2 - 190, y, w: 380, h: HEIGHT };
    const color = horde.active ? C.red : C.amber;
    ui.plate(box);
    // The one pointing left comes first: two opposite arrows spread apart, they do not converge.
    const last = horde.last(game.world);
    const headings = (last ? [this.towards(game, last)] : plan.sides.map((side) => this.heading(game, side))).sort((a, b) => Math.cos(a) - Math.cos(b));
    headings.forEach((angle, i) => this.arrow(ui, box.x + 34 + i * ARROW, y + 23, angle, color));
    const left = box.x + 26 + headings.length * ARROW;
    const count = horde.active ? fill(text.ui.hordeLeft, { n: horde.remaining(game.world) }) : this.forecast(plan);
    const width = ui.text(count, box.x + box.w - 24, y + 24, { size: 18, weight: 700, align: 'right' });
    const label = last ? fill(text.ui.hordeLast, { m: Math.round(dist(last, game.world.player)) }) : `${name} · ${sidesLabel(plan)}`;
    ui.text(label, left, y + 24, { size: 19, weight: 700, color, max: box.x + box.w - 36 - width - left });
    ui.text(last ? text.ui.hordeLastHint : this.detail(plan, horde.active, hint), box.x + 24, y + 47, { size: 18, color: C.muted, max: box.w - 48 });
    if (ui.over(box)) ui.tooltip(name, plan.known && !horde.active ? [hint, headcountLabel(plan)] : [hint]);
    return HEIGHT + 6;
  }

  private forecast(plan: HordePlan): string { return fill(plan.known ? text.ui.hordeCount : text.ui.hordeSize, { n: plan.size }); }

  private detail(plan: HordePlan, active: boolean, hint: string): string {
    if (active) return hint;
    return plan.known ? headcountLabel(plan) : text.ui.askRadio;
  }

  /** Direction on the screen: it follows the map even when it is turned. */
  private heading(game: GameContext, side: Side): number { return this.bearing(game, sideAngle(side)); }
  private towards(game: GameContext, { x, y }: Point): number {
    const { player } = game.world;
    return this.bearing(game, Math.atan2(y - player.y, x - player.x));
  }
  private bearing(game: GameContext, angle: number): number {
    const { player } = game.world;
    const from = game.locate(player.x, 0, player.y);
    const to = game.locate(player.x + Math.cos(angle) * 3, 0, player.y + Math.sin(angle) * 3);
    return Math.atan2(to.y - from.y, to.x - from.x);
  }

  private arrow(ui: Ui, x: number, y: number, angle: number, color: string): void {
    const { ctx } = ui;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    [[11, 0], [0, -9], [0, -3.5], [-10, -3.5], [-10, 3.5], [0, 3.5], [0, 9]].forEach(([px, py]) => ctx.lineTo(px, py));
    ctx.fill();
    ctx.restore();
  }
}
