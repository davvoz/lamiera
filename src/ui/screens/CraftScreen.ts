import { BLUEPRINTS, PARTS } from '../../config/gear';
import { RECIPES } from '../../config/items';
import type { GearStats, StationId } from '../../config/types';
import type { GameContext } from '../../app/GameContext';
import { assemblyCost, assemblyStations, type BlueprintId, combineStats, partsFor } from '../../domain/model/Gear';
import { MAX_GEARS } from '../../domain/systems/Crafting';
import { fill, gearName, itemName, recipeName, text } from '../../i18n';
import type { Screen } from '../Screen';
import { C } from '../kit/theme';
import type { Box, Ui } from '../kit/Ui';
import { costRow, dialog, sourceLine, tabs } from '../kit/widgets';
import { describeUse } from './Hud';

type Tab = 'recipes' | 'invent';
/** Stats shown: key, maximum value of the bar. */
const SHOWN: Record<BlueprintId, readonly [keyof GearStats, number][]> = {
  melee: [['damage', 60], ['speed', 4], ['reach', 2.6], ['knockback', 9], ['durability', 320], ['chop', 32], ['smash', 32], ['salvage', 32]],
  ranged: [['damage', 110], ['speed', 10], ['durability', 400], ['noise', 30]],
};

/** The window when nothing is in its way. In low screens the images give up the height that is missing. */
const WINDOW = { w: 1240, h: 800, area: 680 } as const;
const missing = (area: Box): number => Math.max(0, WINDOW.area - area.h);

export class CraftScreen implements Screen {
  readonly pauses = false;
  readonly modal = true;
  private recipe = 'nails';
  private blueprint: BlueprintId = 'melee';
  private readonly choice: Record<BlueprintId, string[]> = { melee: ['hammer', 'stick', 'none'], ranged: ['crossbow', 'woodstock', 'bare'] };

  constructor(private tab: Tab = 'recipes', private readonly focus: StationId | null = null) {
    if (focus) this.recipe = Object.keys(RECIPES).find((id) => RECIPES[id].station === focus) ?? 'nails';
  }

  draw(ui: Ui, game: GameContext): void {
    const { area, closed } = dialog(ui, WINDOW.w, WINDOW.h, this.focus ? text.station[this.focus] : text.ui.craft);
    if (closed) { game.open(null); return; }
    this.tab = tabs(ui, area.x + 620, area.y - 62, [['recipes', text.ui.recipes], ['invent', text.ui.invent]], this.tab);
    if (this.tab === 'recipes') this.drawRecipes(ui, game, area);
    else this.drawInvention(ui, game, area);
  }

  private drawRecipes(ui: Ui, game: GameContext, area: Box): void {
    const { crafting } = game.world;
    const near = crafting.stations();
    const rank = (station?: StationId): number => (station && station === this.focus ? 0 : 1) + (!station || near.has(station) ? 0 : 1);
    const ids = Object.keys(RECIPES).sort((a, b) => rank(RECIPES[a].station) - rank(RECIPES[b].station));
    const columns = 5;
    const step = Math.min(130, Math.floor((area.h - 8) / Math.ceil(ids.length / columns)));
    ids.forEach((id, i) => {
      const { out, qty, station } = RECIPES[id];
      const cell = { x: area.x + (i % columns) * 138, y: area.y + 8 + Math.floor(i / columns) * step, w: 130, h: step - 8 };
      const possible = crafting.canCraft(id);
      if (ui.cell(cell, { active: this.recipe === id })) this.pick(game, id);
      ui.icon(`i:${out}`, cell.x + 65, cell.y + step * 0.37, step * 0.6, possible ? 1 : 0.4);
      ui.text(recipeName(id, out), cell.x + 65, cell.y + step - 26, { size: 18, weight: 600, align: 'center', max: 120, color: possible ? C.cream : C.muted });
      if (qty > 1) ui.text(`×${qty}`, cell.x + 118, cell.y + 18, { size: 18, weight: 700, align: 'right', color: C.amber });
      if (station && !near.has(station)) ui.glyph('gear', cell.x + 18, cell.y + 20, 20, C.red);
    });
    this.drawRecipeDetail(ui, game, { x: area.x + 716, y: area.y + 8, w: area.w - 716, h: area.h }, near);
  }

  private drawRecipeDetail(ui: Ui, game: GameContext, area: Box, near: Set<StationId>): void {
    const { out, cost, station } = RECIPES[this.recipe];
    ui.rect({ x: area.x - 16, y: area.y, w: area.w + 16, h: area.h - 24 }, C.night, 6, 0.5);
    const less = missing(area);
    ui.icon(`i:${out}`, area.x + area.w / 2 - 8, area.y + 140 - less / 2, 230 - less);
    const top = area.y - less;
    ui.text(recipeName(this.recipe, out), area.x + area.w / 2 - 8, top + 292, { size: 32, font: 'display', align: 'center', max: area.w - 20 });
    ui.paragraph(describeUse(out), area.x + area.w / 2 - 8, top + 326, area.w - 30, { size: 19, align: 'center', color: C.muted });
    if (station) ui.text(fill(text.ui.needs, { s: text.station[station] }), area.x + 10, top + 384, { size: 20, weight: 600, color: near.has(station) ? C.green : C.red });
    costRow(ui, cost, game.world.crafting, area.x + 6, top + 424, 48);
    sourceLine(ui, cost, game.world.crafting, area.x + 10, top + 466, area.w - 36);
    if (ui.button({ x: area.x + 10, y: top + 490, w: area.w - 36, h: 62 }, text.ui.make, { enabled: game.world.crafting.canCraft(this.recipe), size: 28 })) this.make(game, this.recipe);
    ui.text(`${itemName(out)}: ${game.world.crafting.stock().count(out)}`, area.x + area.w / 2 - 8, top + 584, { size: 19, align: 'center', color: C.muted });
  }

  /** The first click selects, the second crafts. */
  private pick(game: GameContext, id: string): void {
    if (this.recipe === id) this.make(game, id);
    this.recipe = id;
  }

  private make(game: GameContext, id: string): void { if (game.world.crafting.craft(id)) game.sound('craft'); }

  private drawInvention(ui: Ui, game: GameContext, area: Box): void {
    this.blueprint = tabs(ui, area.x, area.y + 4, Object.keys(BLUEPRINTS).map((id) => [id as BlueprintId, text.blueprint[id as BlueprintId]] as [BlueprintId, string]), this.blueprint, 230);
    // Must be read after the tabs: a click may have just changed the type, and its parts are not those of the other one.
    const chosen = this.choice[this.blueprint];
    const near = game.world.crafting.stations();
    const { slots } = BLUEPRINTS[this.blueprint];
    const rows = slots.reduce((sum, slot) => sum + Math.ceil(partsFor(this.blueprint, slot).length / 7), 0);
    const step = Math.min(98, Math.floor((area.h - 82 - slots.length * 50) / rows));
    const size = step - 8;
    let y = area.y + 82;
    slots.forEach((slot, index) => {
      const ids = partsFor(this.blueprint, slot);
      ui.text(text.slot[slot as keyof typeof text.slot], area.x, y, { size: 22, font: 'display', color: C.amber });
      ids.forEach((id, i) => {
        const cell = { x: area.x + (i % 7) * 98, y: y + 18 + Math.floor(i / 7) * step, w: 90, h: size };
        const { station, cost } = PARTS[id];
        const usable = game.world.crafting.stock().affords(cost) && (!station || near.has(station));
        if (chosen[index] !== id) ui.mark(`part:${id}`, cell);
        if (ui.cell(cell, { active: chosen[index] === id })) chosen[index] = id;
        if (id === 'none' || id === 'bare') ui.text('—', cell.x + 45, cell.y + size / 2, { size: 30, align: 'center', color: C.muted });
        else ui.icon(`p:${id}`, cell.x + 45, cell.y + size / 2, size * 0.89, usable ? 1 : 0.42);
        if (station && !near.has(station)) ui.glyph('gear', cell.x + 15, cell.y + 15, 18, C.red);
        if (ui.over(cell)) ui.tooltip(text.part[id], this.partNotes(id));
      });
      y += 50 + Math.ceil(ids.length / 7) * step;
    });
    this.drawPreview(ui, game, { x: area.x + 716, y: area.y + 8, w: area.w - 716, h: area.h }, chosen);
  }

  private partNotes(id: string): string[] {
    const { station, cost, add = {}, mul = {} } = PARTS[id];
    const label = (key: string): string => (text.stat as Record<string, string>)[key] ?? '';
    const signed = (v: number): string => (v > 0 ? `+${v}` : String(v));
    const plus = Object.entries(add).filter(([key]) => label(key)).map(([key, v]) => (key === 'build' || key === 'dig' ? label(key) : `${label(key)} ${signed(v)}`));
    const times = Object.entries(mul).filter(([key]) => label(key)).map(([key, v]) => `${label(key)} ×${v}`);
    const needs = Object.entries(cost).map(([item, qty]) => `${itemName(item)} ${qty}`).join(', ');
    return [[...plus, ...times].join('  ·  '), needs, station ? fill(text.ui.needs, { s: text.station[station] }) : ''].filter(Boolean);
  }

  private drawPreview(ui: Ui, game: GameContext, area: Box, parts: string[]): void {
    const { crafting, player } = game.world;
    const stats = combineStats(this.blueprint, parts);
    const centre = area.x + area.w / 2 - 8;
    ui.rect({ x: area.x - 16, y: area.y, w: area.w + 16, h: area.h - 24 }, C.night, 6, 0.5);
    const less = missing(area);
    ui.icon(`g:${[this.blueprint, ...parts].join('+')}`, centre, area.y + 112 - less / 2, 220 - less);
    const top = area.y - less;
    ui.text(gearName({ parts }), centre, top + 234, { size: 25, font: 'display', align: 'center', max: area.w - 16 });
    let y = top + 270;
    SHOWN[this.blueprint].forEach(([key, max]) => {
      ui.text(text.stat[key as keyof typeof text.stat], area.x + 6, y, { size: 18, color: C.muted });
      ui.bar({ x: area.x + 116, y: y - 6, w: area.w - 210, h: 12 }, stats[key] / max, key === 'noise' ? C.red : C.amber);
      ui.text(String(Math.round(stats[key] * 10) / 10), area.x + area.w - 28, y, { size: 18, weight: 700, align: 'right' });
      y += 25;
    });
    const traits = [stats.build > 0 ? text.stat.build : '', stats.dig > 0 ? text.stat.dig : '', stats.burn > 0 ? text.stat.burn : '', stats.shock > 0 ? text.stat.shock : '', PARTS[parts[0]].ammo ? `${text.stat.ammo}: ${itemName(PARTS[parts[0]].ammo ?? '')}` : ''].filter(Boolean);
    ui.text(traits.join('  ·  '), area.x + 6, y + 4, { size: 18, weight: 600, color: C.green, max: area.w - 20 });
    const absent = assemblyStations(parts).filter((s) => !crafting.stations().has(s));
    if (absent.length > 0) ui.text(fill(text.ui.needs, { s: absent.map((s) => text.station[s]).join(', ') }), area.x + 6, y + 30, { size: 18, weight: 600, color: C.red, max: area.w - 20 });
    this.drawAssemblyCost(ui, game, { ...area, y: top }, parts);
    const full = player.gears.length >= MAX_GEARS;
    const label = full ? text.message.full : text.ui.assemble;
    const enabled = crafting.canAssemble(parts);
    const go = { x: area.x + 10, y: top + 580, w: area.w - 36, h: 50 };
    sourceLine(ui, assemblyCost(parts), crafting, area.x + 10, top + 645, area.w - 36);
    if (enabled) ui.mark('assemble', go);
    if (ui.button(go, label, { enabled, size: full ? 22 : 28 }) && crafting.assemble(this.blueprint, parts)) game.sound('craft');
  }

  /** Up to six materials: two rows of three. */
  private drawAssemblyCost(ui: Ui, game: GameContext, area: Box, parts: string[]): void {
    const entries = Object.entries(assemblyCost(parts));
    [entries.slice(0, 4), entries.slice(4)].forEach((row, i) => costRow(ui, Object.fromEntries(row), game.world.crafting, area.x - 4, area.y + (entries.length > 4 ? 520 : 540) + i * 40, 36));
  }
}
