import { STRUCTURES } from '../../config/structures';
import type { StructureCategory } from '../../config/types';
import type { GameContext } from '../../app/GameContext';
import type { Structure } from '../../domain/model/Structure';
import { fill, itemName, text } from '../../i18n';
import { C } from '../kit/theme';
import type { Box, Ui } from '../kit/Ui';
import { costRow, tabs } from '../kit/widgets';
import { StructureMenu } from './StructureMenu';

const CATEGORIES = Object.keys(text.category) as StructureCategory[];
const CARD = 112;

/** Bottom drawer: categories, cards with the real model, details of what you are looking at. */
export class BuildPanel {
  private scroll = 0;
  private hovered: string | null = null;
  private readonly menu = new StructureMenu();

  draw(ui: Ui, game: GameContext): void {
    const { build } = game;
    const box = { x: 24, y: ui.h - 222, w: ui.w - 48, h: 198 };
    ui.plate(box);
    const category = tabs(ui, box.x + 24, box.y - 34, CATEGORIES.map((id) => [id, text.category[id]] as [StructureCategory, string]), build.category, Math.min(132, (box.w - 424) / CATEGORIES.length - 8));
    if (category !== build.category) { build.category = category; this.scroll = 0; }
    this.drawMendAll(ui, game, { x: box.x + box.w - 392, y: box.y - 34, w: 230, h: 44 });
    const leave = { x: box.x + box.w - 154, y: box.y - 34, w: 130, h: 44 };
    ui.mark('close', leave);
    const closed = ui.button(leave, text.ui.close, { size: 20 });
    this.drawCards(ui, game, { x: box.x + 24, y: box.y + 26, w: box.w - 48 - 430, h: 152 });
    this.drawDetails(ui, game, { x: box.x + box.w - 430, y: box.y + 22, w: 400, h: 160 });
    this.drawHints(ui, game, box.y - 58);
    if (build.held) this.drawHeld(ui, game, box.y - 124);
    this.menu.draw(ui, game, box.y - 80);
    if (closed) build.exit();
  }

  private drawMendAll(ui: Ui, game: GameContext, button: Box): void {
    const { maintenance } = game.world;
    const problem = maintenance.problem();
    if (ui.button(button, text.ui.mendAll, { size: 20, enabled: problem === null, color: C.plateLight })) game.mendAll();
    if (!ui.over(button)) return;
    const { targets, cost } = maintenance.estimate();
    const bill = Object.entries(cost).map(([id, qty]) => `${qty} ${itemName(id)}`).join(', ');
    ui.tooltip(problem ? text.mend[problem] : fill(text.report.damaged, { n: targets.length }), problem ? [] : [bill]);
  }

  private drawCards(ui: Ui, game: GameContext, area: Box): void {
    const { build, world } = game;
    const ids = Object.keys(STRUCTURES).filter((id) => STRUCTURES[id].cat === build.category && !STRUCTURES[id].hidden);
    const stock = world.crafting.stock();
    const overflow = Math.max(0, ids.length * (CARD + 8) - area.w);
    if (ui.over(area)) this.scroll += ui.input.mouse.scroll * 0.9;
    this.scroll = Math.min(overflow, Math.max(0, this.scroll));
    this.hovered = null;
    ui.within(area, () => ids.forEach((id, i) => {
      const card = { x: area.x + i * (CARD + 8) - this.scroll, y: area.y + 2, w: CARD, h: 140 };
      const affordable = stock.affords(STRUCTURES[id].cost) && world.building.toolProblem(STRUCTURES[id]) === null;
      ui.mark(`card:${id}`, card);
      if (ui.cell(card, { active: build.selected === id })) build.choose(id);
      if (ui.over(card)) this.hovered = id;
      ui.icon(`s:${id}`, card.x + CARD / 2, card.y + 54, 96, affordable ? 1 : 0.42);
      ui.caption(text.structure[id][0], card.x + CARD / 2, card.y + 119, CARD - 10, { size: 18, weight: 600, color: affordable ? C.cream : C.faint });
    }));
    if (overflow > 0) {
      const track = { x: area.x, y: area.y + area.h + 1, w: area.w, h: 5 };
      ui.rect(track, C.night, 2);
      ui.rect({ ...track, x: area.x + (this.scroll / (overflow + area.w)) * area.w, w: (area.w / (overflow + area.w)) * area.w }, C.muted, 2);
    }
  }

  private drawDetails(ui: Ui, game: GameContext, area: Box): void {
    const id = this.hovered ?? game.build.selected;
    if (!id) {
      ui.text(text.ui.buildHelp, area.x, area.y + 12, { size: 23, weight: 700, color: C.amber });
      const used = ui.paragraph(text.ui.buildNew, area.x, area.y + 46, area.w, { size: 19 });
      ui.paragraph(text.ui.buildOld, area.x, area.y + 56 + used, area.w, { size: 19 });
      return;
    }
    const def = STRUCTURES[id];
    const [name, description] = text.structure[id];
    ui.text(name, area.x, area.y + 12, { size: 25, weight: 700, color: C.amber, max: area.w });
    const height = ui.paragraph(description, area.x, area.y + 42, area.w, { size: 18, color: C.cream });
    const facts = [def.dug ? '' : fill(text.ui.hp, { n: def.hp }), def.watts ? fill(text.ui.watts, { n: def.watts }) : '', def.beauty ? `${text.ui.beauty} +${def.beauty}` : ''].filter(Boolean).join('  ·  ');
    ui.text(facts, area.x, area.y + 46 + height, { size: 18, color: C.muted });
    costRow(ui, def.cost, game.world.crafting.stock(), area.x - 4, area.y + 136);
  }

  /** With a piece in hand: rotate it or give up, without keys. Walls orient themselves. */
  private drawHeld(ui: Ui, { build }: GameContext, y: number): void {
    const turns = build.held !== null && !STRUCTURES[build.held].joins && !STRUCTURES[build.held].dug;
    if (turns && ui.button({ x: ui.w / 2 - 168, y, w: 160, h: 44 }, text.handling.rotate, { size: 20, color: C.plateLight })) build.act('rotate');
    if (ui.button({ x: turns ? ui.w / 2 + 8 : ui.w / 2 - 80, y, w: 160, h: 44 }, text.ui.cancel, { size: 20, color: C.plateLight })) build.cancel();
  }

  private drawHints(ui: Ui, game: GameContext, y: number): void {
    const { build } = game;
    const line = build.problem ? text.problem[build.problem] : this.hints(game).join('   ·   ');
    ui.text(line, ui.w / 2, y, { size: 21, weight: 600, align: 'center', color: build.problem ? C.red : C.cream, shadow: true });
    if (build.target && build.target !== build.chosen) this.drawTarget(ui, build.target);
  }

  /** Next to the cursor: what it is and how broken it is. */
  private drawTarget(ui: Ui, target: Structure): void {
    const { x, y } = ui.mouse;
    ui.text(text.structure[target.defId][0], x + 26, y - 44, { size: 20, weight: 700, shadow: true });
    ui.bar({ x: x + 26, y: y - 28, w: 120, h: 10 }, target.hp / target.def.hp, C.green);
  }

  private hints({ build, world }: GameContext): string[] {
    const { ui: t } = text;
    if (build.carried) return [t.dropClick, t.carry, ...(build.carried.def.joins ? [t.turnLater] : [])];
    if (build.selected && STRUCTURES[build.selected].dug) return [t.digHint, t.undigHint];
    if (build.selected) return [t.place, ...(STRUCTURES[build.selected].drag ? [t.dragHint] : [])];
    return [world.player.hasHammer ? t.pickHint : text.problem.hammer];
  }
}
