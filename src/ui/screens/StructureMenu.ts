import type { BuildMode, Handling } from '../../app/BuildMode';
import type { GameContext } from '../../app/GameContext';
import { DIGGING } from '../../config/balance';
import type { Structure } from '../../domain/model/Structure';
import type { HandlingProblem } from '../../domain/systems/Building';
import { text } from '../../i18n';
import type { Glyph } from '../kit/glyphs';
import { C } from '../kit/theme';
import type { Box, Ui } from '../kit/Ui';
import { costRow, gainRow, tabs } from '../kit/widgets';

interface Entry { action: Handling; glyph: Glyph; color: string; problem: HandlingProblem | null }
const LOOKS: readonly [Handling, Glyph, string][] = [['relocate', 'relocate', C.cream], ['rotate', 'rotate', C.amber], ['repair', 'hammer', C.green], ['dismantle', 'demolish', C.red]];
const WIDTH = 330;
const ROW = 52;
const PAD = 20;
/** Materials per row in what is recovered. */
const PER_ROW = 3;
/** Distance from the object, which must stay in view while it is rotated. */
const GAP = 80;
const EDGE = 12;
/** Room left between the object and a menu that had to move to a margin. */
const CLEARANCE = 40;
/** What the clock, its arrows and the horde plate take up, from the middle and from the top. */
const CLOCK = { half: 236, bottom: 172 } as const;

/** The margin nearest to the object that leaves it in view: in small windows the middle belongs to the clock and the horde. */
function besideClock(width: number, objectX: number): number {
  const margins = [EDGE, width - EDGE - WIDTH];
  const away = (x: number): number => Math.abs(x + WIDTH / 2 - objectX);
  const clear = margins.filter((x) => away(x) > WIDTH / 2 + CLEARANCE);
  return (clear.length > 0 ? clear : margins).toSorted((a, b) => (clear.length > 0 ? away(a) - away(b) : away(b) - away(a)))[0];
}

/** Menu beside the clicked structure: everything that can be done with it, within reach of the mouse. */
export class StructureMenu {
  private shown: Structure | null = null;

  /** `floor`: the height below which the build drawer begins. */
  draw(ui: Ui, game: GameContext, floor: number): void {
    const { build, world } = game;
    const { chosen } = build;
    // The click that opens it must not also press one of its buttons.
    const fresh = chosen !== this.shown;
    this.shown = chosen;
    if (!chosen || fresh) return;
    const entries = this.entries(game, chosen);
    const problems = reasons(entries);
    const layers = build.stack.length > 1 ? 54 : 0;
    const damaged = entries.some(({ action }) => action === 'repair');
    const gains = Object.entries(world.building.refund(chosen));
    const gainRows = Math.ceil(gains.length / PER_ROW);
    const box = this.place(ui, game, floor, 92 + layers + entries.length * ROW + problems.length * 26 + (gainRows > 0 ? 28 + gainRows * 34 : 0));
    ui.plate(box);
    ui.text(text.structure[chosen.defId][0], box.x + PAD, box.y + 30, { size: 22, weight: 700, color: C.amber, max: WIDTH - PAD * 2 - 40 });
    ui.bar({ x: box.x + PAD, y: box.y + 52, w: WIDTH - PAD * 2, h: 10 }, chosen.hp / chosen.def.hp, C.green);
    if (layers) this.drawLayers(ui, build, chosen, box.x + PAD, box.y + 76);
    let y = box.y + 76 + layers;
    entries.forEach((entry) => { this.drawEntry(ui, build, entry, chosen.def.dug ? text.handling.refill : text.handling[entry.action], { x: box.x + PAD, y, w: WIDTH - PAD * 2, h: ROW - 6 }); y += ROW; });
    if (damaged) costRow(ui, world.building.repairCost(chosen), world.crafting, box.x + 158, y - ROW * 2 + 23, 28);
    if (chosen.def.dug) costRow(ui, DIGGING.refill, world.crafting, box.x + 158, y - ROW + 23, 28);
    problems.forEach((reason) => { ui.text(reason, box.x + PAD, y + 12, { size: 18, weight: 600, color: C.red, max: WIDTH - PAD * 2 }); y += 26; });
    if (gainRows > 0) ui.text(text.ui.gains, box.x + PAD, y + 12, { size: 18, color: C.muted });
    for (let row = 0; row < gainRows; row++) gainRow(ui, Object.fromEntries(gains.slice(row * PER_ROW, (row + 1) * PER_ROW)), box.x + PAD, y + 42 + row * 34, 28);
    if (ui.button({ x: box.x + WIDTH - 52, y: box.y + 12, w: 34, h: 34 }, '×', { size: 24, color: C.plateLight })) build.cancel();
  }

  /** The entries that make sense: a ruin can only be dismantled, a trench only filled in, an intact object is not repaired. */
  private entries({ build, world }: GameContext, chosen: Structure): Entry[] {
    return LOOKS.map(([action, glyph, color]) => ({ action, glyph, color, problem: build.problemOf(world.building, action, chosen) }))
      .filter(({ action, problem }) => problem !== 'ruin' && problem !== 'dug' && (action !== 'repair' || chosen.hp < chosen.def.hp));
  }

  private place(ui: Ui, game: GameContext, floor: number, h: number): Box {
    const at = game.locate(game.build.anchor.x, 0.6, game.build.anchor.y);
    const right = at.x + GAP + WIDTH < ui.w - EDGE;
    const x = Math.max(EDGE, right ? at.x + GAP : at.x - GAP - WIDTH);
    const y = Math.max(EDGE, Math.min(at.y - h / 2, floor - h));
    const underClock = y < CLOCK.bottom && Math.abs(x + WIDTH / 2 - ui.w / 2) < CLOCK.half + WIDTH / 2;
    return { x: underClock ? besideClock(ui.w, at.x) : x, y, w: WIDTH, h };
  }

  private drawLayers(ui: Ui, build: BuildMode, chosen: Structure, x: number, y: number): void {
    const width = (WIDTH - PAD * 2 - 8 * (build.stack.length - 1)) / build.stack.length;
    const picked = tabs(ui, x, y, build.stack.map(({ def: { layer } }) => [layer, text.layer[layer]]), chosen.def.layer, width, 18);
    const next = build.stack.find(({ def }) => def.layer === picked);
    if (next && next !== chosen) build.focus(next);
  }

  private drawEntry(ui: Ui, build: BuildMode, { action, glyph, color, problem }: Entry, label: string, row: Box): void {
    const enabled = problem === null;
    if (ui.cell(row, { enabled }) && enabled) build.act(action);
    ui.glyph(glyph, row.x + 28, row.y + row.h / 2, 28, color, enabled ? 1 : 0.4);
    ui.text(label, row.x + 56, row.y + row.h / 2 + 1, { size: 21, weight: 600, alpha: enabled ? 1 : 0.45 });
  }
}

/** Why some entries are off. If it concerns only some, it says which: the others can be used. */
function reasons(entries: readonly Entry[]): string[] {
  const problems = [...new Set(entries.map(({ problem }) => problem))].filter((p) => p !== null);
  return problems.map((problem) => {
    const blocked = entries.filter((entry) => entry.problem === problem);
    const reason = text.problem[problem];
    return blocked.length === entries.length ? reason : `${blocked.map(({ action }) => text.handling[action]).join(', ')}: ${reason.charAt(0).toLowerCase()}${reason.slice(1)}`;
  });
}
