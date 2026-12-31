import type { GameContext } from '../../app/GameContext';
import { fill, momentName, text } from '../../i18n';
import type { SlotSummary } from '../../infra/SaveRepository';
import type { Screen } from '../Screen';
import { C } from '../kit/theme';
import type { Box, Ui } from '../kit/Ui';
import { rankBadge } from '../kit/insignia';
import { clockTime, dialog } from '../kit/widgets';
import { missionTitle } from './MissionsScreen';

function veil(ui: Ui, width: number, color = '13,8,5'): void {
  const shade = ui.ctx.createLinearGradient(0, 0, width, 0);
  shade.addColorStop(0, `rgba(${color},0.88)`);
  shade.addColorStop(1, `rgba(${color},0)`);
  ui.ctx.fillStyle = shade;
  ui.ctx.fillRect(0, 0, ui.w, ui.h);
}

function controls(ui: Ui, entries: readonly [string, string][], x: number, y: number, columns = 1): void {
  const rows = Math.ceil(entries.length / columns);
  entries.forEach(([key, action], i) => {
    const px = x + Math.floor(i / rows) * 380;
    const py = y + (i % rows) * 36;
    ui.text(key, px + 92, py, { size: 20, weight: 700, color: C.amber, align: 'right' });
    ui.text(action, px + 108, py, { size: 20 });
  });
}

/** Named in itself, so that whoever does not read the current language still finds it. */
function languageButton(ui: Ui, game: GameContext, box: Box): void {
  if (ui.button(box, text.ui.language, { size: 21, color: C.plateLight })) game.switchLanguage();
}

/** When it is automatic it also says which level it has come to. */
function graphicsButton(ui: Ui, game: GameContext, box: Box): void {
  const { mode, level } = game.graphics;
  const label = fill(mode === 'auto' ? text.ui.graphicsAuto : text.ui.graphics, { level: text.quality[level] });
  if (ui.button(box, label, { size: 21, color: C.plateLight })) game.switchGraphics();
}

const CARD = { x: 110, y: 396, w: 470, h: 64, gap: 8 } as const;

export class TitleScreen implements Screen {
  readonly pauses = true;
  readonly modal = true;
  /** The game whose deletion was requested, waiting for the second click. */
  private erasing: number | null = null;
  draw(ui: Ui, game: GameContext): void {
    veil(ui, ui.w * 0.62);
    ui.block({ x: 0, y: 0, w: ui.w, h: ui.h });
    const { x } = CARD;
    const controlsAt = ui.h - 230;
    // In low windows everything above the controls moves up, so that they never touch.
    const lift = Math.max(0, CARD.y + game.slots.length * (CARD.h + CARD.gap) + 24 - controlsAt);
    ui.text(text.ui.title, x - 6, 230 - lift * 0.9, { size: 168 - lift * 0.3, font: 'display', shadow: true });
    ui.rect({ x, y: 322 - lift, w: 96, h: 6 }, C.rust);
    ui.text(text.ui.tagline, x, 362 - lift, { size: 30, color: C.muted, shadow: true });
    controls(ui, text.controls, x, controlsAt, 2);
    game.slots.forEach((summary, slot) => this.drawSlot(ui, game, summary, slot, lift));
    languageButton(ui, game, { x: ui.w - 24 - 260, y: 24, w: 260, h: 52 });
    graphicsButton(ui, game, { x: ui.w - 24 - 260 - 12 - 260, y: 24, w: 260, h: 52 });
    if (game.slots.some((slot) => slot !== null)) this.drawMissions(ui, game);
  }
  /** What there is to do today, in sight as soon as one comes back. */
  private drawMissions(ui: Ui, { missions }: GameContext): void {
    if (!missions) return;
    const box = { x: ui.w - 24 - 400, y: 92, w: 400, h: 164 };
    ui.plate(box);
    if (missions.crate) ui.glyph('gift', box.x + 40, box.y + 34, 30, C.amber);
    else rankBadge(ui, box.x + 40, box.y + 34, 18, missions.career);
    ui.text(missions.crate ? text.missions.ready : text.missions.today, box.x + 70, box.y + 35, { size: 22, weight: 700, color: C.amber, max: 300 });
    missions.daily.forEach((m, i) => {
      const y = box.y + 70 + i * 32;
      ui.text(missionTitle(m), box.x + 26, y, { size: 19, color: m.done ? C.green : C.cream, max: 270 });
      ui.text(`${m.count}/${m.def.count}`, box.x + box.w - 26, y, { size: 19, weight: 700, align: 'right', color: m.done ? C.green : C.cream });
    });
  }
  private drawSlot(ui: Ui, game: GameContext, summary: SlotSummary | null, slot: number, lift: number): void {
    const box = { x: CARD.x, y: CARD.y - lift + slot * (CARD.h + CARD.gap), w: CARD.w, h: CARD.h };
    const [title, info] = summary
      ? [fill(text.ui.day, { n: summary.day }), fill(summary.suspended ? text.ui.slotResume : text.ui.slotInfo, { kills: summary.kills, when: momentName(summary.savedAt) })]
      : [text.ui.newGame, text.ui.newGameHint];
    const chosen = ui.cell(box);
    ui.text(String(slot + 1), box.x + 34, box.y + box.h / 2 + 1, { size: 38, font: 'display', align: 'center', color: summary ? C.amber : C.faint });
    ui.text(title, box.x + 72, box.y + 22, { size: 25, weight: 700, color: summary ? C.cream : C.muted });
    ui.text(info, box.x + 72, box.y + 46, { size: 18, color: C.muted });
    if (summary) this.drawErase(ui, game, slot, { x: box.x + box.w + CARD.gap, y: box.y, w: 124, h: box.h });
    if (chosen) game.playSlot(slot);
  }
  private drawErase(ui: Ui, game: GameContext, slot: number, box: Box): void {
    const sure = this.erasing === slot;
    if (!ui.button(box, sure ? text.ui.eraseSure : text.ui.erase, { size: 19, color: sure ? C.red : C.plateLight })) return;
    if (sure) game.eraseSlot(slot);
    this.erasing = sure ? null : slot;
  }
}

export class PauseScreen implements Screen {
  readonly pauses = true;
  readonly modal = true;
  private leaving = false;
  draw(ui: Ui, game: GameContext): void {
    const { area, closed } = dialog(ui, 900, 560, text.ui.paused);
    if (closed) { game.open(null); return; }
    languageButton(ui, game, { x: area.x + area.w - 314, y: area.y - 64, w: 260, h: 46 });
    graphicsButton(ui, game, { x: area.x + area.w - 314 - 12 - 260, y: area.y - 64, w: 260, h: 46 });
    ([[text.ui.essentials, text.controls], [text.ui.optional, text.shortcuts]] as const).forEach(([title, entries], i) => {
      ui.text(title, area.x + 8 + i * 400, area.y + 8, { size: 23, weight: 700 });
      controls(ui, entries, area.x + i * 400, area.y + 48);
    });
    ui.text(text.ui.volume, area.x + 8, area.y + 390, { size: 22, weight: 600 });
    const track = { x: area.x + 108, y: area.y + 378, w: 300, h: 24 };
    ui.bar(track, game.volume, C.amber);
    if (ui.input.mouse.down && ui.over({ ...track, y: track.y - 10, h: 44 })) game.volume = Math.min(1, Math.max(0, (ui.mouse.x - track.x) / track.w));
    this.drawLeave(ui, game, { x: area.x + 456, y: area.y + 366, w: 364, h: 48 });
  }
  private drawLeave(ui: Ui, game: GameContext, box: Box): void {
    if (!ui.button(box, this.leaving ? text.ui.toTitleSure : text.ui.toTitle, { size: 19, color: this.leaving ? C.red : C.plateLight })) return;
    if (this.leaving) game.quitToTitle(); else this.leaving = true;
  }
}

export class DeathScreen implements Screen {
  readonly pauses = true;
  readonly modal = true;
  private age = 0;
  /** What killed the player, and whether a horde found them without a shelter: see `playerDied`. */
  constructor(private readonly by: string, private readonly exposed: boolean) {}
  draw(ui: Ui, game: GameContext, dt: number): void {
    this.age += dt;
    const shade = Math.min(0.72, this.age * 0.4);
    ui.rect({ x: 0, y: 0, w: ui.w, h: ui.h }, '#1a0503', 0, shade);
    ui.block({ x: 0, y: 0, w: ui.w, h: ui.h });
    if (this.age < 0.9) return;
    const { clock, player } = game.world;
    const [x, top, buttons] = [ui.w / 2, ui.h * 0.24, ui.h * 0.56];
    const max = ui.w - 48;
    const [cause, advice] = text.death[this.by] ?? text.death.wounds;
    ui.text(text.ui.dead, x, top, { size: 88, font: 'display', align: 'center', color: C.red, shadow: true });
    ui.text(cause, x, top + 78, { size: 30, weight: 700, align: 'center', max });
    ui.text(this.exposed ? text.ui.exposed : advice, x, top + 118, { size: 24, weight: 600, align: 'center', color: C.amber, max });
    ui.text(fill(text.ui.deadStats, { day: clock.day, kills: player.kills }), x, top + 160, { size: 22, align: 'center', color: C.muted });
    if (ui.button({ x: x - 190, y: buttons, w: 380, h: 70 }, text.ui.retry, { size: 29 })) game.retry();
    ui.text(this.restart(game), x, buttons + 92, { size: 20, align: 'center', color: C.muted });
    if (ui.button({ x: x - 190, y: buttons + 118, w: 380, h: 52 }, text.ui.toTitle, { size: 22, color: C.plateLight })) game.quitToTitle();
  }
  /** Said before clicking: how far back one goes. */
  private restart({ checkpoint }: GameContext): string {
    return checkpoint ? fill(text.ui.retryFrom, { day: checkpoint.day, time: clockTime(checkpoint.hour) }) : text.ui.retryAnew;
  }
}
