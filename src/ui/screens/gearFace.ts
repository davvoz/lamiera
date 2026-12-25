import type { Gear } from '../../domain/model/Gear';
import { gearName, text } from '../../i18n';
import { gearModelId } from '../../view/assets/ModelLibrary';
import { C } from '../kit/theme';
import type { Box, Ui } from '../kit/Ui';

/** Un attrezzo dentro la sua casella: icona, usura e, sotto il cursore, nome e valori. */
export function gearFace(ui: Ui, gear: Gear, box: Box): void {
  ui.icon(gearModelId(gear), box.x + box.w / 2, box.y + box.h / 2 - 2, 70);
  ui.bar({ x: box.x + 8, y: box.y + box.h - 11, w: box.w - 16, h: 6 }, gear.condition, gear.condition > 0.3 ? C.green : C.red);
  if (ui.over(box)) ui.tooltip(gearName(gear), [`${text.stat.damage} ${Math.round(gear.stats.damage)}`, `${text.stat.durability} ${Math.round(gear.condition * 100)}%`]);
}
