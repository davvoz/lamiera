import type { GameController } from '../app/GameController';
import type { World } from '../domain/World';
import type { GameView } from '../view/GameView';
import { StallWitness, type Testimony } from './StallWitness';

/** Milliseconds between two frames from which a stutter is felt: at 60 Hz, two frames lost. */
const STALL = 40;
type Method = (...args: unknown[]) => unknown;
/** `ms`: how long the frame was missing; `work`: how much of it the game took, the rest being the browser, the graphics card or the computer. */
export interface Stall extends Testimony { at: string; ms: number; work: number; parts: Record<string, number>; events: string[]; screen: string; graphics: string; changing: boolean; day: number; hour: number; weather: string; zombies: number; icons: number }

/** To `stalls.log`, written by the plugin in `vite.config.ts`. */
export const toFile = (stall: Stall): void => { import.meta.hot?.send('lamiera:stall', stall); };

/** Only while developing and in the diagnostic build: reports every stutter, with what the game was doing. */
export function logStalls(game: GameController, view: GameView, tell: (stall: Stall) => void): void {
  // Automatic checks overload the computer: their stutters say nothing.
  if (navigator.webdriver) return;
  const witness = new StallWitness();
  let parts: Record<string, number> = {};
  let events: string[] = [];
  let world: World | null = null;
  let start = 0;
  let work = 0;
  let skip = true;

  const time = (owner: object, name: string): void => {
    const methods = owner as Record<string, Method>;
    const original = methods[name];
    if (typeof original !== 'function') throw new Error(`stallLog: ${name} is no longer there`);
    methods[name] = function timed(this: unknown, ...args): unknown {
      const from = performance.now();
      try { return original.apply(this, args); } finally { parts[name] = Math.round((parts[name] ?? 0) + performance.now() - from); }
    };
  };
  const hear = (): void => {
    if (world === game.world) return;
    world = game.world;
    const { events: bus } = world;
    const emit = bus.emit.bind(bus);
    bus.emit = (type, payload) => { events.push(type); emit(type, payload); };
  };
  const report = (gap: number): void => {
    const seen = {
      at: new Date().toISOString(), ms: Math.round(gap),
      work: Math.round(work), parts, events: [...new Set(events)],
      screen: game.world.player.alive ? screenOf(game) : 'dead', graphics: `${game.graphics.mode}/${game.graphics.level}`, changing: view.changingQuality,
      day: game.world.clock.day, hour: Math.round(game.world.clock.hour * 10) / 10, weather: game.world.weather.state, zombies: game.world.zombies.length, icons: view.icons.pending,
    };
    void witness.ask(gap, work).then((testimony) => tell({ ...seen, ...testimony }));
  };

  document.addEventListener('visibilitychange', () => { skip = true; });
  ['steer', 'simulate', 'updateBuild', 'drawUi', 'suspend', 'save'].forEach((name) => time(game, name));
  ['update', 'render'].forEach((name) => time(view, name));
  const frame = game.frame.bind(game);
  game.frame = (elapsed) => {
    const now = performance.now();
    const gap = now - start;
    if (!skip && view.loaded >= 1 && gap > STALL) report(gap);
    [start, skip, parts, events] = [now, view.loaded < 1, {}, []];
    hear();
    frame(elapsed);
    work = performance.now() - now;
  };
}

const screenOf = (game: GameController): string => (game as unknown as { screen: object | null }).screen?.constructor.name ?? 'play';
