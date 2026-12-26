import type { GameContext } from '../../app/GameContext';
import type { NightReport } from '../../domain/systems/NightLog';
import { total } from '../../domain/systems/NightLog';
import { fill, text } from '../../i18n';
import type { Screen } from '../Screen';
import { C } from '../kit/theme';
import type { Box, Ui } from '../kit/Ui';
import { costRow, dialog } from '../kit/widgets';

const ROWS = 4;
const ROW = 50;
/** It opens by itself: for a moment it ignores clicks that were meant for the game. */
const ARM_SECONDS = 0.45;
const BAD_NIGHT = 5;

interface Column { readonly title: string; readonly color: string; readonly tally: Readonly<Record<string, number>>; readonly empty: string }

/** The morning after: how it went, what held and how much it costs to put everything right. */
export class NightReportScreen implements Screen {
  readonly pauses = true;
  readonly modal = true;
  private age = 0;
  constructor(private readonly report: NightReport) {}

  draw(ui: Ui, game: GameContext, dt: number): void {
    this.age += dt;
    const { report } = this;
    const { area, closed } = dialog(ui, 1040, 660, text.report.title);
    const night = fill(text.report.night, { day: report.day, name: text.hordeKind[report.kind][0], size: report.size });
    ui.text(night, area.x + 4, area.y + 14, { size: 22, weight: 600, color: C.muted });
    ui.text(this.verdict(), area.x + area.w - 4, area.y + 14, { size: 22, weight: 700, align: 'right', color: this.losses > BAD_NIGHT ? C.red : C.green });
    const columns: Column[] = [
      { title: text.report.slain, color: C.amber, tally: report.slain, empty: text.report.nobody },
      { title: text.report.absorbed, color: C.green, tally: report.absorbed, empty: text.report.untouched },
      { title: text.report.lost, color: C.red, tally: report.lost, empty: text.report.nothing },
    ];
    const width = area.w / columns.length;
    columns.forEach((column, i) => this.drawColumn(ui, column, { x: area.x + i * width, y: area.y + 48, w: width - 14, h: 58 + ROWS * ROW }));
    this.drawFooter(ui, area.x + 4, area.y + 336);
    const done = this.drawRepairs(ui, game, { x: area.x, y: area.y + 366, w: area.w, h: 172 });
    if (this.age > ARM_SECONDS && (closed || done)) game.open(null);
  }

  private get losses(): number { return total(this.report.lost); }
  private verdict(): string {
    if (this.losses === 0) return text.report.flawless;
    return this.losses > BAD_NIGHT ? text.report.battered : text.report.held;
  }

  private drawColumn(ui: Ui, { title, color, tally, empty }: Column, box: Box): void {
    ui.rect(box, C.night, 5, 0.55);
    ui.text(title, box.x + 16, box.y + 28, { size: 21, weight: 700, color, max: box.w - 110 });
    ui.text(String(Math.round(total(tally))), box.x + box.w - 16, box.y + 28, { size: 30, font: 'display', align: 'right' });
    const rows = Object.entries(tally).filter(([, n]) => Math.round(n) > 0).sort((a, b) => b[1] - a[1]);
    if (rows.length === 0) { ui.paragraph(empty, box.x + 16, box.y + 72, box.w - 32, { size: 18, color: C.muted }); return; }
    rows.slice(0, ROWS).forEach(([id, n], i) => {
      const y = box.y + 76 + i * ROW;
      if (id in text.structure) ui.icon(`s:${id}`, box.x + 34, y, 46);
      else ui.glyph(id === 'player' ? 'hammer' : 'skull', box.x + 34, y, 28, C.cream);
      ui.text(sourceName(id), box.x + 66, y + 1, { size: 18, max: box.w - 140 });
      ui.text(String(Math.round(n)), box.x + box.w - 16, y + 1, { size: 20, weight: 700, align: 'right' });
    });
  }

  private drawFooter(ui: Ui, x: number, y: number): void {
    const { hurt, spoils } = this.report;
    ui.glyph('health', x + 14, y, 24, hurt > 0 ? C.red : C.green);
    ui.text(hurt > 0 ? fill(text.report.hurt, { n: Math.round(hurt) }) : text.report.unhurt, x + 36, y + 1, { size: 19 });
    ui.glyph('bag', x + 334, y, 24, C.amber);
    ui.text(spoils > 0 ? fill(text.report.spoils, { n: spoils }) : text.report.noSpoils, x + 356, y + 1, { size: 19, max: 600 });
  }

  /** True when the choice was to go back to work. */
  private drawRepairs(ui: Ui, game: GameContext, box: Box): boolean {
    const { maintenance, crafting } = game.world;
    const { targets, cost } = maintenance.estimate();
    const intact = targets.length === 0;
    const y = box.y + 28;
    ui.text(intact ? text.mend.intact : fill(text.report.damaged, { n: targets.length }), box.x + 4, y, { size: 21, weight: 700, color: intact ? C.green : C.amber });
    costRow(ui, cost, crafting.stock(), box.x, box.y + 68, 32);
    const buttons = { y: box.y + 104, h: 58 };
    const mend = ui.button({ ...buttons, x: box.x, w: 340 }, text.ui.mendAll, { size: 24, enabled: !intact });
    if (mend && this.age > ARM_SECONDS) game.mendAll();
    return ui.button({ ...buttons, x: box.x + box.w - 260, w: 260 }, text.report.close, { size: 24, color: C.plateLight });
  }
}

function sourceName(id: string): string {
  if (id === 'player') return text.report.you;
  return text.structure[id]?.[0] ?? fill(text.report.bursts, { name: text.zombie[id][1] });
}
