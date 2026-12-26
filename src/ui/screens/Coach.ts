import type { GameContext } from '../../app/GameContext';
import type { Hint } from '../../app/Tutorial';
import { text } from '../../i18n';
import { C } from '../kit/theme';
import type { Box, Ui } from '../kit/Ui';

const MOUSE = { w: 38, h: 54, gap: 26 } as const;
const LABEL = { h: 34, pad: 12 } as const;
/** Seconds between one click and the next, and how long the button stays lit. */
const BEAT = { every: 1.1, lit: 0.22, second: 0.32 } as const;

/** Draws the next click: a ring on what is to be clicked, and a mouse that shows which button. */
export function drawCoach(ui: Ui, game: GameContext, hint: Hint): void {
  const time = (performance.now() / 1000) % BEAT.every;
  const lit = time < BEAT.lit || (hint.twice && time > BEAT.second && time < BEAT.second + BEAT.lit);
  const target = 'box' in hint ? hint.box : groundRing(ui, game, hint.point, hint.radius);
  if ('box' in hint) {
    const grow = 5 + Math.sin(performance.now() / 160) * 2.5;
    ui.stroke({ x: target.x - grow, y: target.y - grow, w: target.w + grow * 2, h: target.h + grow * 2 }, C.amber, 4, 8);
  }
  const label = caption(hint);
  ui.ctx.font = '700 20px "Barlow Semi Condensed"';
  const width = MOUSE.w + 8 + ui.ctx.measureText(label).width + LABEL.pad * 2;
  const { side, x, y } = 'box' in hint ? besideControl(ui, target, width) : besideThing(ui, game, target, width);
  tip(ui, target, side);
  const plate = { x: x + MOUSE.w + 8, y: y + (MOUSE.h - LABEL.h) / 2, w: width - MOUSE.w - 8, h: LABEL.h };
  ui.rect(plate, C.night, 6, 0.86);
  ui.text(label, plate.x + LABEL.pad, plate.y + LABEL.h / 2 + 1, { size: 20, weight: 700, color: C.amber });
  drawMouse(ui, x, y, hint.button, lit);
}

/** Where the mouse is drawn. `side`: the direction from the target to the mouse. */
interface Place { readonly side: readonly [number, number]; readonly x: number; readonly y: number }
const [BELOW, ABOVE, RIGHT, LEFT] = [[0, 1], [0, -1], [1, 0], [-1, 0]] as const;

function place(ui: Ui, target: Box, width: number, side: Place['side']): Place {
  const [dx, dy] = side;
  const middle = { x: target.x + target.w / 2 - MOUSE.w / 2, y: target.y + target.h / 2 - MOUSE.h / 2 };
  const beside = dx > 0 ? target.x + target.w + MOUSE.gap : target.x - MOUSE.gap - width;
  const over = dy > 0 ? target.y + target.h + MOUSE.gap : target.y - MOUSE.gap - MOUSE.h;
  return { side, x: Math.max(10, Math.min(ui.w - width - 10, dx === 0 ? middle.x : beside)), y: dy === 0 ? middle.y : over };
}

const besideControl = (ui: Ui, target: Box, width: number): Place => place(ui, target, width, target.y + target.h + MOUSE.gap + MOUSE.h + 12 < ui.h ? BELOW : ABOVE);

/** On the side where it covers neither a panel nor the character. */
function besideThing(ui: Ui, game: GameContext, target: Box, width: number): Place {
  const { player } = game.world;
  const [feet, head] = [game.locate(player.x, 0, player.y), game.locate(player.x, 1.8, player.y)];
  const places = [BELOW, ABOVE, RIGHT, LEFT].map((side) => place(ui, target, width, side));
  const clear = ({ x, y }: Place): boolean => {
    const onPlayer = feet.x > x - 20 && feet.x < x + width + 20 && feet.y > y && head.y < y + MOUSE.h;
    const corners = [[x - 4, y - 4], [x + width / 2, y - 4], [x + width, y - 4], [x - 4, y + MOUSE.h + 4], [x + width / 2, y + MOUSE.h + 4], [x + width, y + MOUSE.h + 4]];
    return !onPlayer && corners.every(([cx, cy]) => !ui.panelAt(cx, cy));
  };
  return places.find(clear) ?? places[0];
}

function caption({ button, twice }: Hint): string {
  if (button === 'left') return text.tutorial.left;
  return twice ? text.tutorial.twice : text.tutorial.right;
}

/** Returns the box it takes up on the screen. */
function groundRing(ui: Ui, game: GameContext, { x, y }: { x: number; y: number }, reach: number): Box {
  const at = game.locate(x, 0.03, y);
  const side = game.locate(x + Math.cos(game.viewYaw) * reach, 0.03, y - Math.sin(game.viewYaw) * reach);
  const radius = Math.hypot(side.x - at.x, side.y - at.y) * (1.1 + Math.sin(performance.now() / 160) * 0.1);
  const { ctx } = ui;
  ([['rgba(15,10,7,0.7)', 8], [C.amber, 4]] as const).forEach(([color, width]) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.ellipse(at.x, at.y, radius, radius * 0.8, 0, 0, 6.3); ctx.stroke();
  });
  return { x: at.x - radius, y: at.y - radius * 0.8, w: radius * 2, h: radius * 1.6 };
}

/** Small arrow between the mouse and the target, bobbing towards it. */
function tip({ ctx }: Ui, target: Box, [dx, dy]: Place['side']): void {
  const away = 12 + Math.sin(performance.now() / 160) * 4;
  ctx.save();
  ctx.translate(target.x + target.w / 2 + dx * (target.w / 2 + away), target.y + target.h / 2 + dy * (target.h / 2 + away));
  ctx.rotate(Math.atan2(-dy, -dx));
  ctx.fillStyle = C.amber;
  ctx.strokeStyle = C.night;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, -10); ctx.lineTo(-5, 10); ctx.closePath();
  ctx.stroke(); ctx.fill();
  ctx.restore();
}

function drawMouse(ui: Ui, x: number, y: number, button: Hint['button'], lit: boolean): void {
  const { ctx } = ui;
  const { w, h } = MOUSE;
  const split = y + h * 0.42;
  ui.rect({ x: x - 4, y: y - 4, w: w + 8, h: h + 8 }, C.night, 22, 0.86);
  ui.rect({ x, y, w, h }, C.plateLight, 18);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.clip();
  ui.rect({ x: button === 'left' ? x : x + w / 2, y, w: w / 2, h: split - y }, C.amber, 0, lit ? 1 : 0.4);
  ctx.restore();
  ctx.strokeStyle = C.cream;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.moveTo(x, split); ctx.lineTo(x + w, split); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, split); ctx.stroke();
}
