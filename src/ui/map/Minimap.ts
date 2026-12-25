import type { GameContext } from '../../app/GameContext';
import { fill, text } from '../../i18n';
import { C } from '../kit/theme';
import type { Ui } from '../kit/Ui';
import { drawMap } from './mapView';

const SIDE = 260;
const EDGE = 14;
/** Caselle visibili da un bordo all'altro. */
const SPAN = 36;

/** I dintorni, girati come la visuale. C'è solo con una mappa nello zaino. */
export class Minimap {
  draw(ui: Ui, game: GameContext, top: number): void {
    const { world } = game;
    if (!world.cartography.hasMap) return;
    // Con l'orda addosso un colpo tirato da questa parte non deve aprire la mappa.
    const calm = !world.horde.active;
    const plate = { x: ui.w - 24 - SIDE, y: top, w: SIDE, h: SIDE };
    const box = { x: plate.x + EDGE, y: plate.y + EDGE, w: SIDE - EDGE * 2, h: SIDE - EDGE * 2 };
    ui.plate(plate, calm);
    drawMap(ui, world, { box, centre: world.player, scale: box.w / SPAN, yaw: game.viewYaw }, 24);
    if (!calm) return;
    ui.rect({ x: box.x + box.w - 26, y: box.y + box.h - 26, w: 22, h: 22 }, C.night, 4, 0.8);
    ui.text('M', box.x + box.w - 15, box.y + box.h - 14, { size: 17, weight: 700, align: 'center', color: C.amber });
    if (ui.over(plate)) ui.tooltip(text.map.open, [fill(text.map.spare, { n: world.cartography.spare })]);
    if (ui.clicked(plate)) game.toggleMap();
  }
}
