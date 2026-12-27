import type { GameContext } from '../../app/GameContext';
import { PLAYER } from '../../config/balance';
import type { Cost } from '../../config/types';
import type { Source } from '../../domain/systems/Crafting';
import { fill, text } from '../../i18n';
import { BODY, C } from '../kit/theme';
import type { Box, Ui } from '../kit/Ui';

const TAG = { h: 36, icon: 28, count: 34, pad: 10, above: 1.25, gap: 4, edge: 12 } as const;
/** Strip at the top that belongs to the clock and the panels. */
const TOP = 176;
/** What is written above the drawer in the middle: buttons and explanations of the areas. */
const LEGEND = { w: 500, h: 136 } as const;

/**
 * While choosing what to build, on every container that holds some of the materials: which and how many.
 * Green: used from here. Red: the nearest one with what is missing, but too far. Out of sight, the tag stays at the edge, on that side.
 */
export function drawStoreTags(ui: Ui, game: GameContext, cost: Cost, bottom: number): void {
  const { crafting } = game.world;
  const away = crafting.outOfReach(cost)?.source.structure;
  const taken: Box[] = [{ x: (ui.w - LEGEND.w) / 2, y: bottom - LEGEND.h, w: LEGEND.w, h: LEGEND.h }];
  crafting.sources().filter(({ structure, near }) => structure && (near || structure === away)).forEach((source) => {
    const items = Object.keys(cost).filter((id) => source.inventory.count(id) > 0);
    if (items.length === 0) return;
    const box = place(ui, game, source, items.length, bottom);
    // Containers side by side: the tags pile up.
    while (taken.some((other) => crossing(box, other))) box.y -= TAG.h + TAG.gap;
    if (box.y < TOP) return;
    taken.push(box);
    drawTag(ui, source, items, box);
  });
}

const crossing = (a: Box, b: Box): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const distanceText = ({ near, distance }: Source): string => (near ? '' : fill(text.ui.tiles, { m: Math.ceil(distance) }));
const between = (value: number, low: number, high: number): number => Math.min(Math.max(value, low), high);

function place(ui: Ui, game: GameContext, source: Source, items: number, bottom: number): Box {
  const { player, towing } = game.world;
  const { structure } = source;
  const spot = structure === towing.cart ? towing.at : structure ?? player;
  // A point too far away could be behind the camera: one in the same direction will do.
  const share = Math.min(1, PLAYER.storageRange * 1.5 / Math.max(1, Math.hypot(spot.x - player.x, spot.y - player.y)));
  const at = game.locate(player.x + (spot.x - player.x) * share, TAG.above, player.y + (spot.y - player.y) * share);
  const far = distanceText(source);
  ui.ctx.font = `600 18px ${BODY}`;
  const w = TAG.pad * 2 + items * (TAG.icon + TAG.count) + (far ? ui.ctx.measureText(far).width + 6 : 0);
  return { x: between(at.x - w / 2, TAG.edge, ui.w - TAG.edge - w), y: between(at.y - TAG.h, TOP, bottom - TAG.h), w, h: TAG.h };
}

function drawTag(ui: Ui, source: Source, items: readonly string[], box: Box): void {
  const middle = box.y + box.h / 2;
  const color = source.near ? C.green : C.red;
  ui.rect(box, C.night, 6, 0.86);
  ui.stroke(box, color, 2, 6);
  items.forEach((id, i) => {
    const x = box.x + TAG.pad + i * (TAG.icon + TAG.count);
    ui.icon(`i:${id}`, x + TAG.icon / 2, middle, TAG.icon);
    ui.text(String(Math.min(source.inventory.count(id), 999)), x + TAG.icon + 3, middle + 1, { size: 18, weight: 700, color, max: TAG.count - 5 });
  });
  const far = distanceText(source);
  if (far) ui.text(far, box.x + box.w - TAG.pad, middle + 1, { size: 18, weight: 600, align: 'right', color });
}
