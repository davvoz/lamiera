import type { MarkerKind } from '../../config/markers';
import type { Point } from '../../domain/core/math';
import type { World } from '../../domain/World';
import { text } from '../../i18n';
import type { Glyph } from '../kit/glyphs';
import { C } from '../kit/theme';
import type { Box, Ui } from '../kit/Ui';
import { MapImage } from './MapImage';

export const MARKER_LOOK: Readonly<Record<MarkerKind, { glyph: Glyph; color: string }>> = {
  flag: { glyph: 'flag', color: C.amber }, home: { glyph: 'home', color: C.green }, loot: { glyph: 'bag', color: C.blue }, danger: { glyph: 'skull', color: C.red },
};

/** Un ritaglio della mappa: riquadro, casella al centro, pixel per casella, giro della visuale. */
export interface MapFrame { readonly box: Box; readonly centre: Point; readonly scale: number; readonly yaw: number }

const middle = ({ box }: MapFrame): Point => ({ x: box.x + box.w / 2, y: box.y + box.h / 2 });

/** Dal mondo al riquadro. */
export function toMap(frame: MapFrame, p: Point): Point {
  const [dx, dy] = [(p.x - frame.centre.x) * frame.scale, (p.y - frame.centre.y) * frame.scale];
  const [c, s] = [Math.cos(frame.yaw), Math.sin(frame.yaw)];
  const at = middle(frame);
  return { x: at.x + dx * c - dy * s, y: at.y + dx * s + dy * c };
}

/** Dal riquadro al mondo. */
export function fromMap(frame: MapFrame, p: Point): Point {
  const at = middle(frame);
  const [dx, dy] = [(p.x - at.x) / frame.scale, (p.y - at.y) / frame.scale];
  const [c, s] = [Math.cos(frame.yaw), Math.sin(frame.yaw)];
  return { x: frame.centre.x + dx * c + dy * s, y: frame.centre.y - dx * s + dy * c };
}

/** Ciò che cade fuori scivola sul bordo, nella sua direzione. */
function keepInside(frame: MapFrame, p: Point, margin: number): Point {
  const at = middle(frame);
  const [dx, dy] = [p.x - at.x, p.y - at.y];
  const fit = Math.min(1, (frame.box.w / 2 - margin) / Math.max(0.01, Math.abs(dx)), (frame.box.h / 2 - margin) / Math.max(0.01, Math.abs(dy)));
  return { x: at.x + dx * fit, y: at.y + dy * fit };
}

export function drawMarker(ui: Ui, kind: MarkerKind, at: Point, size: number): void {
  const { ctx } = ui;
  const { glyph, color } = MARKER_LOOK[kind];
  ctx.fillStyle = C.night;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(at.x, at.y, size / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ui.glyph(glyph, at.x, at.y, size * 0.66, color);
}

function drawPlayer(ui: Ui, at: Point, angle: number, size: number): void {
  const { ctx } = ui;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(angle);
  ctx.beginPath();
  [[1, 0], [-0.75, 0.7], [-0.4, 0], [-0.75, -0.7]].forEach(([x, y]) => ctx.lineTo(x * size, y * size));
  ctx.closePath();
  ctx.lineWidth = 4;
  ctx.strokeStyle = C.night;
  ctx.stroke();
  ctx.fillStyle = C.cream;
  ctx.fill();
  ctx.restore();
}

function drawNorth(ui: Ui, frame: MapFrame): void {
  const at = keepInside(frame, toMap(frame, { x: frame.centre.x, y: frame.centre.y - 1e4 }), 15);
  ui.rect({ x: at.x - 11, y: at.y - 11, w: 22, h: 22 }, C.night, 11, 0.8);
  ui.text(text.map.north, at.x, at.y + 1, { size: 17, weight: 700, align: 'center', color: C.amber });
}

/** Foglio, segnaposto, nord e giocatore. */
export function drawMap(ui: Ui, world: World, frame: MapFrame, markerSize: number): void {
  const { player, cartography } = world;
  const at = middle(frame);
  const { size } = world.ground;
  const image = MapImage.of(world);
  ui.rect(frame.box, C.night);
  ui.within(frame.box, () => {
    const { ctx } = ui;
    ctx.save();
    ctx.translate(at.x, at.y);
    ctx.rotate(frame.yaw);
    ctx.scale(frame.scale, frame.scale);
    ctx.drawImage(image, -frame.centre.x, -frame.centre.y, size, size);
    ctx.restore();
    drawNorth(ui, frame);
    drawPlayer(ui, toMap(frame, player), player.facing + frame.yaw, markerSize * 0.5);
    cartography.markers.forEach((m) => drawMarker(ui, m.kind, keepInside(frame, toMap(frame, m), markerSize / 2 + 2), markerSize));
  });
  ui.stroke(frame.box, C.line, 2, 2);
}
