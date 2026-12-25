import type { GameContext } from '../../app/GameContext';
import { MARKER_KINDS, type MarkerKind } from '../../config/markers';
import { fill, text } from '../../i18n';
import { C } from '../kit/theme';
import type { Box, Ui } from '../kit/Ui';
import { dialog } from '../kit/widgets';
import { INK } from '../map/MapImage';
import { drawMap, drawMarker, fromMap, MARKER_LOOK, type MapFrame, toMap } from '../map/mapView';
import type { Screen } from '../Screen';

const MARKER = 34;
const LEGEND = Object.keys(INK) as (keyof typeof INK)[];

/** Tutta la zona, nord in alto: qui si piantano e si tolgono i segnaposto. */
export class MapScreen implements Screen {
  readonly pauses = false;
  readonly modal = true;
  readonly ownsRightClick = true;
  private kind: MarkerKind = 'flag';

  draw(ui: Ui, game: GameContext): void {
    const { area, closed } = dialog(ui, 1110, 830, text.map.title);
    if (closed || !game.world.cartography.hasMap) { game.open(null); return; }
    const side = area.h;
    const box = { x: area.x, y: area.y, w: side, h: side };
    const { size } = game.world.ground;
    const frame: MapFrame = { box, centre: { x: size / 2, y: size / 2 }, scale: side / size, yaw: 0 };
    drawMap(ui, game.world, frame, MARKER);
    if (ui.over(box)) this.handle(ui, game, frame);
    this.drawSide(ui, game, { x: area.x + side + 30, y: area.y, w: area.w - side - 30, h: area.h });
  }

  private handle(ui: Ui, game: GameContext, frame: MapFrame): void {
    const { cartography } = game.world;
    const point = fromMap(frame, ui.mouse);
    const pointed = cartography.at(point);
    if (pointed) {
      const { x, y } = toMap(frame, pointed);
      ui.stroke({ x: x - MARKER / 2 - 4, y: y - MARKER / 2 - 4, w: MARKER + 8, h: MARKER + 8 }, C.cream, 2, MARKER);
      ui.tooltip(text.marker[pointed.kind], [text.map.change, text.map.remove]);
    } else if (cartography.spare > 0) ui.glyph(MARKER_LOOK[this.kind].glyph, ui.mouse.x + 20, ui.mouse.y - 16, 22, MARKER_LOOK[this.kind].color);
    if (ui.clicked(frame.box)) cartography.mark(point, this.kind);
    if (pointed && ui.rightClicked(frame.box)) cartography.unmark(pointed);
  }

  private drawSide(ui: Ui, game: GameContext, area: Box): void {
    const { spare } = game.world.cartography;
    ui.icon('i:marker', area.x + 28, area.y + 26, 60);
    ui.text(fill(text.map.spare, { n: spare }), area.x + 64, area.y + 28, { size: 23, weight: 700, color: spare > 0 ? C.cream : C.red });
    MARKER_KINDS.forEach((kind, i) => {
      const cell = { x: area.x, y: area.y + 66 + i * 64, w: area.w, h: 56 };
      if (ui.cell(cell, { active: this.kind === kind })) this.kind = kind;
      drawMarker(ui, kind, { x: cell.x + 32, y: cell.y + 28 }, MARKER);
      ui.text(text.marker[kind], cell.x + 64, cell.y + 29, { size: 21, weight: 600 });
    });
    const hints = spare > 0 ? [text.map.place, text.map.change, text.map.remove] : [text.map.none, text.map.change, text.map.remove];
    let y = area.y + 350;
    hints.forEach((hint) => { y += ui.paragraph(hint, area.x, y, area.w, { size: 18, color: C.muted }) + 6; });
    LEGEND.forEach((id, i) => {
      const row = area.y + area.h - 16 - (LEGEND.length - 1 - i) * 28;
      const swatch = { x: area.x, y: row - 9, w: 18, h: 18 };
      ui.rect(swatch, INK[id], 3);
      ui.stroke(swatch, C.muted, 1.5);
      ui.text(text.map.legend[id], area.x + 30, row, { size: 18 });
    });
  }
}
