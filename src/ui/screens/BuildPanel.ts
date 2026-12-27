import { STRUCTURES } from '../../config/structures';
import type { StructureCategory } from '../../config/types';
import type { GameContext } from '../../app/GameContext';
import type { Structure } from '../../domain/model/Structure';
import { type Area, areaOf, isPersonal, supplyZones, wantsPower, within, zoneOf } from '../../domain/systems/areas';
import { fill, itemName, text } from '../../i18n';
import { Shelf } from '../kit/Shelf';
import { BODY, C } from '../kit/theme';
import type { Box, Ui } from '../kit/Ui';
import { costRow, sourceLine, tabs } from '../kit/widgets';
import { drawStoreTags } from './storeTags';
import { StructureMenu } from './StructureMenu';

const CATEGORIES = Object.keys(text.category) as StructureCategory[];
const CARD = 112;
const GAP = 8;

const areaSize = ({ radius }: Area): string => fill(text.ui.area, { n: Math.round(radius) });

/** Bottom drawer: categories, cards with the real model, details of what you are looking at. */
export class BuildPanel {
  private readonly shelf = new Shelf();
  private hovered: string | null = null;
  private readonly menu = new StructureMenu();

  draw(ui: Ui, game: GameContext, dt: number): void {
    const { build } = game;
    const box = { x: 24, y: ui.h - 222, w: ui.w - 48, h: 198 };
    // Whoever moves something pays nothing.
    const wanted = this.hovered ?? build.selected;
    if (wanted && !build.carried) drawStoreTags(ui, game, STRUCTURES[wanted].cost, box.y - 64);
    ui.plate(box);
    const category = tabs(ui, box.x + 24, box.y - 34, CATEGORIES.map((id) => [id, text.category[id]] as [StructureCategory, string]), build.category, Math.min(132, (box.w - 424) / CATEGORIES.length - 8));
    if (category !== build.category) { build.category = category; this.shelf.reset(); }
    this.drawMendAll(ui, game, { x: box.x + box.w - 392, y: box.y - 34, w: 230, h: 44 });
    const leave = { x: box.x + box.w - 154, y: box.y - 34, w: 130, h: 44 };
    ui.mark('close', leave);
    const closed = ui.button(leave, text.ui.close, { size: 20 });
    this.drawCards(ui, game, { x: box.x + 24, y: box.y + 26, w: box.w - 48 - 430, h: 152 }, dt);
    this.drawDetails(ui, game, { x: box.x + box.w - 430, y: box.y + 22, w: 400, h: 160 });
    this.drawHints(ui, game, box.y - 58);
    if (build.held) {
      // The areas first: a click on Cancel empties the hand.
      this.drawAreas(ui, game, build.held, box.y - 150);
      this.drawHeld(ui, game, box.y - 124);
    }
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

  private drawCards(ui: Ui, game: GameContext, area: Box, dt: number): void {
    const { build, world } = game;
    const offered = (id: string): boolean => !STRUCTURES[id].hidden && (!STRUCTURES[id].prize || game.missions?.owns(id) === true);
    const ids = Object.keys(STRUCTURES).filter((id) => STRUCTURES[id].cat === build.category && offered(id));
    const stock = world.crafting.stock();
    const step = CARD + GAP;
    this.hovered = null;
    this.shelf.draw(ui, area, { length: ids.length * step - GAP, step }, dt, (view) => ids.forEach((id, i) => {
      const card = { x: view.x + i * step, y: view.y + 2, w: CARD, h: 140 };
      const affordable = stock.affords(STRUCTURES[id].cost) && world.building.toolProblem(STRUCTURES[id]) === null;
      ui.mark(`card:${id}`, card);
      if (ui.cell(card, { active: build.selected === id })) build.choose(id);
      if (ui.over(card)) this.hovered = id;
      ui.icon(`s:${id}`, card.x + CARD / 2, card.y + 54, 96, affordable ? 1 : 0.42);
      ui.caption(text.structure[id][0], card.x + CARD / 2, card.y + 119, CARD - 10, { size: 18, weight: 600, color: affordable ? C.cream : C.faint });
    }));
  }

  private drawDetails(ui: Ui, game: GameContext, area: Box): void {
    const { chosen, selected } = game.build;
    const id = this.hovered ?? selected ?? chosen?.defId;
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
    const reach = areaOf(game.world, id);
    const facts = [def.dug ? '' : fill(text.ui.hp, { n: def.hp }), def.watts ? fill(text.ui.watts, { n: def.watts }) : '', def.beauty ? `${text.ui.beauty} +${def.beauty}` : '', reach ? areaSize(reach) : ''].filter(Boolean).join('  ·  ');
    ui.text(facts, area.x, area.y + 46 + height, { size: 18, color: C.muted });
    if (chosen && !this.hovered) this.drawReach(ui, game, chosen, reach, area);
    else {
      costRow(ui, def.cost, game.world.crafting, area.x - 4, area.y + 128, 36);
      sourceLine(ui, def.cost, game.world.crafting, area.x, area.y + 160, area.w);
    }
  }

  /** For something already built, what its area means and, where it matters, whether the player is inside. */
  private drawReach(ui: Ui, { world }: GameContext, { rect }: Structure, reach: Area | null, area: Box): void {
    if (!reach) return;
    ui.text(text.area[reach.kind], area.x, area.y + 122, { size: 19, weight: 600, color: C.amber, max: area.w });
    if (!isPersonal(reach)) return;
    const inside = within(zoneOf(reach, rect), world.player);
    ui.text(inside ? text.ui.inside : text.ui.outside, area.x, area.y + 148, { size: 19, weight: 600, color: inside ? C.green : C.red, max: area.w });
  }

  /** With a piece in hand: rotate it or give up, without keys. Walls orient themselves. */
  private drawHeld(ui: Ui, { build }: GameContext, y: number): void {
    const turns = build.held !== null && !STRUCTURES[build.held].joins && !STRUCTURES[build.held].dug;
    if (turns && ui.button({ x: ui.w / 2 - 168, y, w: 160, h: 44 }, text.handling.rotate, { size: 20, color: C.plateLight })) build.act('rotate');
    if (ui.button({ x: turns ? ui.w / 2 + 8 : ui.w / 2 - 80, y, w: 160, h: 44 }, text.ui.cancel, { size: 20, color: C.plateLight })) build.cancel();
  }

  /** What the coloured areas on the ground mean, in the same colours. */
  private drawAreas(ui: Ui, { build, world }: GameContext, id: string, y: number): void {
    const area = areaOf(world, id);
    const powered = supplyZones(world, id, build.carried).length > 0;
    const lines: [string, string][] = [];
    if (area) lines.push([`${areaSize(area)}  ·  ${text.area[area.kind]}`, C.amber]);
    if (powered) lines.push([text.ui.supply, C.blue]);
    else if (wantsPower(id) && area?.kind !== 'power') lines.push([text.ui.noSupply, C.red]);
    lines.toReversed().forEach(([line, color], i) => {
      const style = { size: 20, weight: 600, align: 'center', color } as const;
      ui.ctx.font = `600 20px ${BODY}`;
      const w = ui.ctx.measureText(line).width + 28;
      ui.rect({ x: (ui.w - w) / 2, y: y - i * 34 - 15, w, h: 30 }, C.night, 6, 0.82);
      ui.text(line, ui.w / 2, y - i * 34 + 1, style);
    });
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
