import type { Cost } from '../../config/types';
import type { Stock } from '../../domain/model/Inventory';
import { itemName } from '../../i18n';
import { C } from './theme';
import type { Box, Ui } from './Ui';

/** Row of required materials: what is missing is in red. */
export function costRow(ui: Ui, cost: Cost, stock: Stock, x: number, y: number, size = 40): void {
  Object.entries(cost).forEach(([id, qty], i) => {
    const px = x + i * (size + 48);
    const have = stock.count(id);
    ui.icon(`i:${id}`, px + size / 2, y, size);
    ui.text(`${Math.min(have, 999)}/${qty}`, px + size + 2, y + 1, { size: 19, weight: 700, color: have >= qty ? C.cream : C.red });
    if (ui.over({ x: px, y: y - size / 2, w: size + 40, h: size })) ui.tooltip(itemName(id));
  });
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
