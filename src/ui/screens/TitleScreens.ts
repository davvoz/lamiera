import type { GameContext } from '../../app/GameContext';
import { fill, text } from '../../i18n';
import type { Screen } from '../Screen';
import { C } from '../kit/theme';
import type { Ui } from '../kit/Ui';
import { dialog } from '../kit/widgets';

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

export class TitleScreen implements Screen {
  readonly pauses = true;
  readonly modal = true;
  private confirming = false;
  draw(ui: Ui, game: GameContext): void {
    veil(ui, ui.w * 0.62);
    ui.block({ x: 0, y: 0, w: ui.w, h: ui.h });
    const x = 110;
    ui.text(text.ui.title, x - 6, 230, { size: 168, font: 'display', shadow: true });
    ui.rect({ x, y: 322, w: 96, h: 6 }, C.rust);
    ui.text(text.ui.tagline, x, 362, { size: 30, color: C.muted, shadow: true });
    if (ui.button({ x, y: 420, w: 330, h: 72 }, game.hasSave ? text.ui.resume : text.ui.start, { size: 32 })) game.startPlaying();
    if (game.hasSave) this.drawRestart(ui, game, x);
    controls(ui, text.controls, x, ui.h - 230, 2);
  }
  private drawRestart(ui: Ui, game: GameContext, x: number): void {
    if (!ui.button({ x, y: 504, w: 330, h: 52 }, this.confirming ? text.ui.confirm : text.ui.restart, { size: 22, color: this.confirming ? C.red : C.plateLight })) return;
    if (this.confirming) { game.newGame(); game.startPlaying(); } else this.confirming = true;
  }
}

export class PauseScreen implements Screen {
  readonly pauses = true;
  readonly modal = true;
  draw(ui: Ui, game: GameContext): void {
    const { area, closed } = dialog(ui, 900, 560, text.ui.paused);
    if (closed) { game.open(null); return; }
    ([[text.ui.essentials, text.controls], [text.ui.optional, text.shortcuts]] as const).forEach(([title, entries], i) => {
      ui.text(title, area.x + 8 + i * 400, area.y + 8, { size: 23, weight: 700 });
      controls(ui, entries, area.x + i * 400, area.y + 48);
    });
    ui.text(text.ui.volume, area.x + 8, area.y + 378, { size: 22, weight: 600 });
    const track = { x: area.x + 108, y: area.y + 366, w: 300, h: 24 };
    ui.bar(track, game.volume, C.amber);
    if (ui.input.mouse.down && ui.over({ ...track, y: track.y - 10, h: 44 })) game.volume = Math.min(1, Math.max(0, (ui.mouse.x - track.x) / track.w));
  }
}

export class DeathScreen implements Screen {
  readonly pauses = true;
  readonly modal = true;
  private age = 0;
  draw(ui: Ui, game: GameContext, dt: number): void {
    this.age += dt;
    const shade = Math.min(0.72, this.age * 0.4);
    ui.rect({ x: 0, y: 0, w: ui.w, h: ui.h }, '#1a0503', 0, shade);
    ui.block({ x: 0, y: 0, w: ui.w, h: ui.h });
    if (this.age < 0.9) return;
    const { clock, player } = game.world;
    ui.text(text.ui.dead, ui.w / 2, ui.h * 0.36, { size: 88, font: 'display', align: 'center', color: C.red, shadow: true });
    ui.text(fill(text.ui.deadStats, { day: clock.day, kills: player.kills }), ui.w / 2, ui.h * 0.36 + 80, { size: 30, align: 'center' });
    if (ui.button({ x: ui.w / 2 - 190, y: ui.h * 0.56, w: 380, h: 70 }, text.ui.dawnRetry, { size: 29 })) game.retryFromDawn();
    if (ui.button({ x: ui.w / 2 - 190, y: ui.h * 0.56 + 84, w: 380, h: 52 }, text.ui.restart, { size: 22, color: C.plateLight })) { game.newGame(); game.startPlaying(); }
  }
}
