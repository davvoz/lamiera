import '@fontsource/barlow-semi-condensed/latin-500.css';
import '@fontsource/barlow-semi-condensed/latin-600.css';
import '@fontsource/barlow-semi-condensed/latin-700.css';
import '@fontsource/saira-stencil-one/latin-400.css';
import { GameController } from './app/GameController';
import { GraphicsChoice } from './app/GraphicsChoice';
import { Input } from './app/Input';
import { LanguageChoice } from './app/LanguageChoice';
import { Tutorial } from './app/Tutorial';
import { MissionBoard } from './domain/missions/MissionBoard';
import { pickLanguage, setLanguage, text } from './i18n';
import { createPlatform } from './infra/platform/createPlatform';
import type { KeyValueStore, Platform } from './infra/platform/Platform';
import { LocalMissionRepository } from './infra/MissionRepository';
import { playerLocale } from './infra/playerLocale';
import { LocalSaveRepository } from './infra/SaveRepository';
import { LocalSettingsRepository } from './infra/SettingsRepository';
import { BODY, C, DISPLAY } from './ui/kit/theme';
import { GameView } from './view/GameView';

function addCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  document.body.append(canvas);
  return canvas;
}

async function boot(platform: Platform): Promise<void> {
  platform.loadingStart();
  const storage = (): KeyValueStore => platform.storage;
  const settings = new LocalSettingsRepository(storage);
  const language = new LanguageChoice(settings, platform.locale);
  await Promise.all([`20px ${DISPLAY}`, `500 20px ${BODY}`, `600 20px ${BODY}`, `700 20px ${BODY}`].map((font) => document.fonts.load(font)));
  const view = new GameView(addCanvas());
  const graphics = new GraphicsChoice(settings, (level) => view.setQuality(level));
  const missions = new MissionBoard(new LocalMissionRepository(storage), () => new Date(), () => settings.tutorialDone);
  const game = new GameController(view, addCanvas(), new Input(globalThis.window), { platform, saves: new LocalSaveRepository(storage), language, graphics, tutorial: new Tutorial(settings), missions });
  const resize = (): void => game.resize(window.innerWidth, window.innerHeight, Math.min(1.5, globalThis.devicePixelRatio));
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    game.suspend();
    platform.flush();
  });
  resize();
  if (import.meta.env.DEV) {
    Object.assign(globalThis, { lamiera: { game, view } });
    const { logStalls, toFile } = await import('./dev/stallLog');
    logStalls(game, view, toFile);
  }
  // `npm run build:diagnosis`: the same game as on CrazyGames, which says on the screen what made it stutter.
  if (import.meta.env.MODE === 'diagnosis') {
    const [{ logStalls }, { stallPanel }] = await Promise.all([import('./dev/stallLog'), import('./dev/stallPanel')]);
    logStalls(game, view, stallPanel());
  }

  let last = performance.now();
  const tick = (now: number): void => {
    // The next frame is booked right away: an error in this one ends up in the console but does not stop the game.
    requestAnimationFrame(tick);
    const elapsed = (now - last) / 1000;
    last = now;
    game.frame(elapsed);
  };
  requestAnimationFrame(tick);
}

/** Without the platform there is nowhere to save: better to say so than to let someone play for nothing. */
function showFailure(message: string): void {
  const canvas = addCanvas();
  const paint = (): void => {
    [canvas.width, canvas.height] = [window.innerWidth, window.innerHeight];
    const ctx = canvas.getContext('2d')!;
    Object.assign(ctx, { fillStyle: C.cream, font: '20px sans-serif', textAlign: 'center' });
    ctx.fillText(message, canvas.width / 2, canvas.height / 2, canvas.width - 40);
  };
  window.addEventListener('resize', paint);
  paint();
}

try {
  await boot(await createPlatform(['crazygames', 'diagnosis'].includes(import.meta.env.MODE)));
} catch (error) {
  console.error(error);
  setLanguage(pickLanguage(playerLocale()));
  showFailure(text.ui.bootFailed);
}
