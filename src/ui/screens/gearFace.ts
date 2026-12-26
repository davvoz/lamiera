import type { Gear } from '../../domain/model/Gear';
import { gearName, text } from '../../i18n';
import { gearModelId } from '../../view/assets/ModelLibrary';
import { C } from '../kit/theme';
import type { Box, Ui } from '../kit/Ui';

/** A tool inside its cell: icon, wear and, under the cursor, name and values. */
export function gearFace(ui: Ui, gear: Gear, box: Box): void {
  ui.icon(gearModelId(gear), box.x + box.w / 2, box.y + box.h / 2 - 2, Math.min(70, box.w * 0.9));
  ui.bar({ x: box.x + 8, y: box.y + box.h - 11, w: box.w - 16, h: 6 }, gear.condition, gear.condition > 0.3 ? C.green : C.red);
  if (ui.over(box)) ui.tooltip(gearName(gear), [`${text.stat.damage} ${Math.round(gear.stats.damage)}`, `${text.stat.durability} ${Math.round(gear.condition * 100)}%`]);
}
