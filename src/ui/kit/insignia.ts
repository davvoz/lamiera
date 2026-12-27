import type { Career, Medal } from '../../domain/missions/Career';
import type { Glyph } from './glyphs';
import { C } from './theme';
import type { Ui } from './Ui';

/** Without a medal, then bronze, silver and gold. */
export const TIER_COLORS = ['#3a3027', '#b8743c', '#c3c8cb', '#f4bd3c'] as const;
const EMBLEMS: Readonly<Record<string, Glyph>> = {
  slayer: 'skull', brawler: 'health', trapper: 'gear', bastion: 'home', survivor: 'sun', builder: 'hammer', explorer: 'bag', lumberjack: 'tree', cook: 'hunger', dreamer: 'morale',
};

/** How much of the way to the next rank has been covered, from 0 to 1. */
export function rankShare({ title, next }: Career, xp: number): number {
  return next ? Math.min(1, Math.max(0, (xp - title.xp) / (next.xp - title.xp))) : 1;
}

/** The number of the rank, inside a ring that fills up on the way to the next one. */
export function rankBadge(ui: Ui, x: number, y: number, radius: number, career: Career, share = rankShare(career, career.xp)): void {
  const { ctx } = ui;
  const ring = (color: string, width: number, to: number): void => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * to); ctx.stroke();
  };
  ctx.fillStyle = C.night;
  ctx.beginPath(); ctx.arc(x, y, radius, 0, 6.3); ctx.fill();
  ring(C.line, radius * 0.2, 1);
  ring(C.amber, radius * 0.2, share);
  ui.text(String(career.rank), x, y + radius * 0.06, { size: Math.max(18, radius * 0.95), font: 'display', align: 'center' });
}

export function medalDisc(ui: Ui, x: number, y: number, radius: number, { id, tier }: { id: string; tier: Medal['tier'] }): void {
  const { ctx } = ui;
  const color = TIER_COLORS[tier];
  // Ribbon.
  ctx.fillStyle = tier > 0 ? C.rust : C.plateLight;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    [[side * 0.1, -0.7], [side * 0.62, -1.42], [side * 0.98, -1.2], [side * 0.6, -0.5]].forEach(([dx, dy]) => ctx.lineTo(x + dx * radius, y + dy * radius));
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, radius, 0, 6.3); ctx.fill();
  ctx.lineWidth = radius * 0.09;
  ctx.strokeStyle = tier > 0 ? 'rgba(255,255,255,0.4)' : C.line;
  ctx.beginPath(); ctx.arc(x, y, radius * 0.84, 0, 6.3); ctx.stroke();
  ui.glyph(EMBLEMS[id], x, y, radius * 1.1, tier > 0 ? C.night : C.faint);
}
