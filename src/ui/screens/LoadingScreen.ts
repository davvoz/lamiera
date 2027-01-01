import type { GameContext } from '../../app/GameContext';
import { text } from '../../i18n';
import type { Screen } from '../Screen';
import { C } from '../kit/theme';
import type { Ui } from '../kit/Ui';

/** Whatever happens to the workers sculpting the characters, nobody waits longer than this many seconds. */
const PATIENCE = 20;
const BAR = { w: 420, h: 14 } as const;

/** Covers the world until the characters are ready: whoever plays for the first time goes straight in, and must not see a world without a hero. */
export class LoadingScreen implements Screen {
  readonly pauses = true;
  readonly modal = true;
  private age = 0;
  draw(ui: Ui, game: GameContext, dt: number): void {
    this.age += dt;
    const middle = { x: ui.w / 2, y: ui.h / 2 };
    // In two halves: one sheet over everything, and the browser skips drawing the panels underneath, which are there to be drawn once.
    [0, middle.y].forEach((y) => ui.rect({ x: 0, y, w: ui.w, h: middle.y + 1 }, C.night));
    ui.block({ x: 0, y: 0, w: ui.w, h: ui.h });
    ui.text(text.ui.title, middle.x, middle.y - 60, { size: 130, font: 'display', align: 'center' });
    ui.bar({ x: middle.x - BAR.w / 2, y: middle.y + 40, ...BAR }, game.loaded, C.amber);
    if (game.loaded >= 1 || this.age > PATIENCE) game.enter();
  }
}
