import type { Cost } from '../../config/types';
import type { Crafting, Source } from '../../domain/systems/Crafting';
import { fill, itemName, text } from '../../i18n';
import { C } from './theme';
import type { Box, Ui } from './Ui';

const sourceName = ({ structure }: Source): string => (structure ? text.structure[structure.defId][0] : text.ui.bag);
/** Two crates are one entry: `Crate ×2`. */
function countNames(sources: readonly Source[]): string {
  const names = new Map<string, number>();
  sources.map(sourceName).forEach((name) => names.set(name, (names.get(name) ?? 0) + 1));
  return [...names].map(([name, n]) => (n > 1 ? `${name} ×${n}` : name)).join(', ');
}

/** Where a material is, place by place. */
function whereabouts(crafting: Crafting, id: string): string[] {
  return crafting.sources().filter(({ inventory }) => inventory.count(id) > 0)
    .map((source) => fill(source.near ? text.ui.held : text.ui.heldFar, { store: sourceName(source), n: source.inventory.count(id), m: Math.ceil(source.distance) }));
}

/** Under a cost, in one line: where the materials will be taken from or, if some are missing here, which container has them. */
export function sourceLine(ui: Ui, cost: Cost, crafting: Crafting, x: number, y: number, max: number): void {
  const away = crafting.outOfReach(cost);
  if (away) {
    const { item, qty, source } = away;
    ui.text(fill(text.ui.away, { item: itemName(item), n: qty, store: sourceName(source), m: Math.ceil(source.distance) }), x, y, { size: 18, weight: 600, color: C.amber, max });
  } else if (crafting.stock().affords(cost) && Object.keys(cost).length > 0) {
    ui.text(fill(text.ui.takenFrom, { list: countNames(crafting.suppliers(cost)) }), x, y, { size: 18, weight: 600, color: C.green, max });
  }
}

/** Row of required materials: what is missing is in red. Pointing at one tells where it is kept. */
export function costRow(ui: Ui, cost: Cost, crafting: Crafting, x: number, y: number, size = 40): void {
  const stock = crafting.stock();
  Object.entries(cost).forEach(([id, qty], i) => {
    const px = x + i * (size + 48);
    const have = stock.count(id);
    ui.icon(`i:${id}`, px + size / 2, y, size);
    ui.text(`${Math.min(have, 999)}/${qty}`, px + size + 2, y + 1, { size: 19, weight: 700, color: have >= qty ? C.cream : C.red });
    if (ui.over({ x: px, y: y - size / 2, w: size + 40, h: size })) ui.tooltip(itemName(id), whereabouts(crafting, id));
  });
}

/** An hour of the game, from 0 to 24, as the clock shows it: to the tens of minutes. */
export function clockTime(hour: number): string {
  return `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.floor((hour % 1) * 6) * 10).padStart(2, '0')}`;
}

/** Row of materials that are recovered. */
export function gainRow(ui: Ui, gain: Cost, x: number, y: number, size = 40): void {
  Object.entries(gain).forEach(([id, qty], i) => {
    const px = x + i * (size + 48);
    ui.icon(`i:${id}`, px + size / 2, y, size);
    ui.text(`+${qty}`, px + size + 2, y + 1, { size: 19, weight: 700, color: C.green, shadow: true });
  });
}

/** Air around a window that fills the screen. */
const MARGIN = 8;

/** Central window with title and close button, as large as asked if the screen allows it. Returns the usable area and whether it was closed. */
export function dialog(ui: Ui, wanted: number, tall: number, title: string, closeLabel = '×'): { area: Box; closed: boolean } {
  ui.rect({ x: 0, y: 0, w: ui.w, h: ui.h }, '#0d0907', 0, 0.5);
  ui.block({ x: 0, y: 0, w: ui.w, h: ui.h });
  const [w, h] = [Math.min(wanted, ui.w - MARGIN * 2), Math.min(tall, ui.h - MARGIN * 2)];
  const box = { x: (ui.w - w) / 2, y: (ui.h - h) / 2, w, h };
  ui.plate(box);
  ui.text(title, box.x + 40, box.y + 46, { size: 36, font: 'display' });
  const cross = { x: box.x + w - 78, y: box.y + 24, w: 46, h: 46 };
  ui.mark('close', cross);
  const closed = ui.button(cross, closeLabel, { size: 30 });
  return { area: { x: box.x + 36, y: box.y + 88, w: w - 72, h: h - 120 }, closed };
}

export function tabs<T extends string>(ui: Ui, x: number, y: number, entries: readonly [T, string][], current: T, width = 170, size = 20): T {
  let chosen = current;
  entries.forEach(([id, label], i) => {
    const tab = { x: x + i * (width + 8), y, w: width, h: 44 };
    if (id !== current) ui.mark(`tab:${id}`, tab);
    if (ui.button(tab, label, { active: id === current, size, color: C.plateLight })) chosen = id;
  });
  return chosen;
}
