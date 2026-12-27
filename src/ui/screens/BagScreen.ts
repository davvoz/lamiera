import { PLAYER } from '../../config/balance';
import { ITEMS } from '../../config/items';
import type { GameContext } from '../../app/GameContext';
import { StorageBehavior } from '../../domain/behaviors/utility';
import type { Gear } from '../../domain/model/Gear';
import type { Inventory } from '../../domain/model/Inventory';
import type { Structure } from '../../domain/model/Structure';
import { MAX_GEARS } from '../../domain/systems/Crafting';
import { fill, gearName, itemName, text } from '../../i18n';
import { gearModelId } from '../../view/assets/ModelLibrary';
import type { Screen } from '../Screen';
import { C } from '../kit/theme';
import type { Box, Ui } from '../kit/Ui';
import { dialog } from '../kit/widgets';
import { gearFace } from './gearFace';
import { describeUse } from './Hud';

const CELL = 104;
/** With bag and crate side by side the cells are smaller: all the items fit and, below, the tools. */
const SMALL_CELL = 80;
/** Rows the items need at most, in the bag and beside a crate. */
const ROWS = 6;
const byCategory = ([a]: [string, number], [b]: [string, number]): number => Object.keys(ITEMS).indexOf(a) - Object.keys(ITEMS).indexOf(b);

function itemGrid(ui: Ui, bag: Inventory, area: Box, onLeft: (id: string) => void, onRight: (id: string) => void, size = CELL): void {
  const columns = Math.floor((area.w + 8) / (size + 8));
  bag.entries().sort(byCategory).forEach(([id, qty], i) => {
    const cell = { x: area.x + (i % columns) * (size + 8), y: area.y + Math.floor(i / columns) * (size + 8), w: size, h: size };
    if (ui.cell(cell)) onLeft(id);
    if (ui.rightClicked(cell)) onRight(id);
    ui.icon(`i:${id}`, cell.x + size / 2, cell.y + size / 2 - 4, size * 0.81);
    ui.text(String(qty), cell.x + size - 9, cell.y + size - 14, { size: 21, weight: 700, align: 'right', shadow: true });
    if (ui.over(cell)) ui.tooltip(itemName(id), [describeUse(id)].filter(Boolean));
  });
}

/** A row of tool slots; returns the clicked one. */
function gearRow(ui: Ui, gears: readonly Gear[], places: number, area: Box): Gear | null {
  const w = (area.w - (places - 1) * 8) / places;
  let chosen: Gear | null = null;
  ui.text(text.ui.gears, area.x, area.y, { size: 21, font: 'display', color: C.amber });
  for (let i = 0; i < places; i++) {
    const cell = { x: area.x + i * (w + 8), y: area.y + 16, w, h: area.h - 16 };
    const pressed = ui.cell(cell) || ui.rightClicked(cell);
    if (!gears[i]) continue;
    gearFace(ui, gears[i], cell);
    if (pressed) chosen = gears[i];
  }
  return chosen;
}

function weightLine(ui: Ui, bag: Inventory, x: number, y: number, limit: number): void {
  const share = bag.weight / limit;
  ui.bar({ x, y: y - 6, w: 170, h: 12 }, share, share > 1 ? C.red : C.amber);
  ui.text(fill(text.ui.weight, { a: Math.round(bag.weight), b: limit }), x + 182, y, { size: 19, weight: 600, color: share > 1 ? C.red : C.cream });
}

export class BagScreen implements Screen {
  readonly pauses = false;
  readonly modal = true;
  readonly ownsRightClick = true;
  draw(ui: Ui, game: GameContext): void {
    const { player } = game.world;
    const { area, closed } = dialog(ui, 1180, 760, text.ui.bag);
    if (closed) { game.open(null); return; }
    weightLine(ui, player.bag, area.x + 700, area.y - 42, PLAYER.carry);
    itemGrid(ui, player.bag, { ...area, w: 790 }, (id) => { if (ITEMS[id].use) game.consume(id); }, (id) => game.discardItem(id), Math.min(CELL, Math.floor((area.h - 12) / ROWS) - 8));
    const side = area.x + 810;
    ui.text(text.ui.gears, side, area.y + 12, { size: 23, font: 'display', color: C.amber });
    player.gears.forEach((gear, i) => {
      const cell = { x: side, y: area.y + 36 + i * 92, w: 298, h: 84 };
      if (ui.cell(cell, { active: player.equipped === i })) player.equip(i);
      if (ui.rightClicked(cell)) game.discardGear(i);
      ui.icon(gearModelId(gear), cell.x + 42, cell.y + 42, 78);
      ui.paragraph(gearName(gear), cell.x + 86, cell.y + 22, 200, { size: 18, weight: 600 });
      ui.bar({ x: cell.x + 86, y: cell.y + 66, w: 196, h: 8 }, gear.condition, gear.condition > 0.3 ? C.green : C.red);
    });
    ui.text(`${text.ui.use}   ·   ${text.ui.drop}`, area.x, area.y + area.h + 4, { size: 18, color: C.muted });
  }
}

export class StorageScreen implements Screen {
  readonly pauses = false;
  readonly modal = true;
  readonly ownsRightClick = true;
  constructor(private readonly structure: Structure) {}
  draw(ui: Ui, game: GameContext): void {
    const { player, structures } = game.world;
    const storage = this.structure.find(StorageBehavior);
    const { area, closed } = dialog(ui, 1320, 760, text.structure[this.structure.defId][0]);
    if (closed || !storage || !structures.has(this.structure.id)) { game.open(null); return; }
    const crate = storage.inventory;
    const half = area.w / 2 - 16;
    const right = area.x + half + 32;
    const gearsAt = area.h - 142;
    const cell = Math.min(SMALL_CELL, Math.floor((gearsAt - 56) / ROWS) - 8);
    ui.text(text.ui.bag, area.x, area.y + 14, { size: 23, font: 'display', color: C.amber });
    weightLine(ui, player.bag, area.x + 260, area.y + 14, PLAYER.carry);
    weightLine(ui, crate, right + 260, area.y + 14, crate.capacity);
    itemGrid(ui, player.bag, { x: area.x, y: area.y + 44, w: half, h: area.h }, (id) => player.bag.moveTo(crate, id, 5), (id) => player.bag.moveTo(crate, id, Infinity), cell);
    itemGrid(ui, crate, { x: right, y: area.y + 44, w: half, h: area.h }, (id) => crate.moveTo(player.bag, id, 5), (id) => crate.moveTo(player.bag, id, Infinity), cell);
    this.drawGears(ui, game, storage, { x: area.x, y: area.y + gearsAt, w: half, h: 94 }, right);
    if (ui.button({ x: right, y: area.y + area.h - 40, w: 270, h: 50 }, text.ui.deposit, { size: 20 })) {
      player.bag.entries().filter(([id]) => ['raw', 'part'].includes(ITEMS[id].cat)).forEach(([id]) => player.bag.moveTo(crate, id, Infinity));
    }
    ui.text(text.ui.move, area.x, area.y + area.h + 4, { size: 18, color: C.muted });
    ui.text(fill(text.ui.storeHint, { n: PLAYER.storageRange }), area.x, area.y + area.h - 24, { size: 18, color: C.amber, max: half });
  }

  /** Carried tools on the left, stowed ones on the right: a click moves them across. */
  private drawGears(ui: Ui, game: GameContext, storage: StorageBehavior, row: Box, right: number): void {
    const { world } = game;
    const mine = gearRow(ui, world.player.gears, MAX_GEARS, row);
    const stowed = gearRow(ui, storage.gears, storage.config.gears, { ...row, x: right });
    if (mine && !storage.stow(world, mine)) game.say(text.message.crateFull, 'warn');
    if (stowed && !storage.handBack(world, stowed)) game.say(text.message.full, 'warn');
  }
}
