import '@fontsource/barlow-semi-condensed/latin-500.css';
import '@fontsource/barlow-semi-condensed/latin-600.css';
import '@fontsource/barlow-semi-condensed/latin-700.css';
import '@fontsource/saira-stencil-one/latin-400.css';
import { GameController } from './app/GameController';
import { Input } from './app/Input';
import { LocalSaveRepository } from './infra/SaveRepository';
import { BODY, DISPLAY } from './ui/kit/theme';
import { GameView } from './view/GameView';

function addCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  document.body.append(canvas);
  return canvas;
}

async function boot(): Promise<void> {
  await Promise.all([`20px ${DISPLAY}`, `500 20px ${BODY}`, `600 20px ${BODY}`, `700 20px ${BODY}`].map((font) => document.fonts.load(font)));
  const view = new GameView(addCanvas());
  const game = new GameController(view, addCanvas(), new Input(globalThis.window), new LocalSaveRepository());
  const resize = (): void => game.resize(window.innerWidth, window.innerHeight, Math.min(1.5, globalThis.devicePixelRatio));
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => { if (document.hidden) game.suspend(); });
  resize();
  if (import.meta.env.DEV) Object.assign(globalThis, { lamiera: { game, view } });

  let last = performance.now();
  const tick = (now: number): void => {
    // Il prossimo fotogramma si prenota subito: un errore in questo finisce in console ma non ferma il gioco.
    requestAnimationFrame(tick);
    const elapsed = (now - last) / 1000;
    last = now;
    game.frame(elapsed);
  };
  requestAnimationFrame(tick);
}

await boot();
