/** Milliseconds between two beats of a clock that has nothing else to do. */
const BEAT = 10;
/** Milliseconds: the browser describes a slow frame only some time after its end. */
const PATIENCE = 400;
/** Milliseconds around a stutter in which whatever happened may have to do with it. */
const AROUND = 1500;
const KEPT = 1000;
/** Share of the stutter that settles who caused it. */
const GUILTY = 0.5;

/** `page`: something else than the game's frame held the page; `graphics`: the page was free, but the browser asked for no frame. */
export type Culprit = 'game' | 'computer' | 'page' | 'graphics';
export interface Testimony {
  culprit: Culprit;
  /** Longest pause of a clock on the page and of one on a thread of its own, in milliseconds. */
  page: number;
  computer: number;
  /** What the browser says was running: who called it, for how long, where it is. */
  scripts: string[];
  /** What happened around then, with the milliseconds from the start of the stutter. */
  notes: string[];
}
interface Mark { at: number; text: string }
interface Pause { at: number; length: number }
interface SlowScript { invoker: string; duration: number; sourceFunctionName: string; sourceURL: string }
interface SlowFrame extends PerformanceEntry { blockingDuration: number; scripts: SlowScript[] }

/** Runs both on the page and in a worker, so it must not use anything from outside. */
const clock = (beat: number, tell: (pause: Pause) => void): void => {
  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    if (now - last > beat * 3) tell({ at: performance.timeOrigin + now, length: now - last - beat });
    last = now;
  }, beat);
};
const keep = <T>(list: T[], item: T): void => { list.push(item); if (list.length > KEPT) list.shift(); };
const now = (): number => performance.timeOrigin + performance.now();
const longest = (pauses: Pause[], from: number, to: number): number => Math.round(Math.max(0, ...pauses.filter(({ at, length }) => at > from && at - length < to).map(({ length }) => length)));

/** Only for finding stutters: watches the page, the computer and the player, and says who was to blame. */
export class StallWitness {
  private readonly page: Pause[] = [];
  private readonly computer: Pause[] = [];
  private readonly frames: SlowFrame[] = [];
  private readonly marks: Mark[] = [];

  constructor() {
    clock(BEAT, (pause) => keep(this.page, pause));
    const worker = new Worker(URL.createObjectURL(new Blob([`(${clock.toString()})(${BEAT}, (pause) => postMessage(pause))`], { type: 'text/javascript' })));
    worker.onmessage = ({ data }: MessageEvent<Pause>) => keep(this.computer, data);
    if (PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')) {
      new PerformanceObserver((list) => list.getEntries().forEach((entry) => keep(this.frames, entry as SlowFrame))).observe({ type: 'long-animation-frame' });
    }
    ['focus', 'blur', 'resize'].forEach((type) => window.addEventListener(type, () => this.note(type)));
    document.addEventListener('visibilitychange', () => this.note(document.visibilityState));
    window.addEventListener('pointerdown', ({ button }) => this.note(`button ${button}`), true);
    window.addEventListener('keydown', ({ code, repeat }) => { if (!repeat) this.note(code); }, true);
    document.addEventListener('webglcontextlost', () => this.note('graphics lost'), true);
  }

  private note(text: string): void { keep(this.marks, { at: now(), text }); }

  /** To be asked right after a stutter of `ms`, of which `work` taken by the game. */
  async ask(ms: number, work: number): Promise<Testimony> {
    const to = now();
    const from = to - ms;
    await new Promise((done) => { setTimeout(done, PATIENCE); });
    const page = longest(this.page, from, to);
    const computer = longest(this.computer, from, to);
    const frames = this.frames.filter(({ startTime, duration }) => performance.timeOrigin + startTime < to && performance.timeOrigin + startTime + duration > from);
    return {
      culprit: StallWitness.blame(ms, work, page, computer), page, computer,
      scripts: frames.flatMap(({ duration, blockingDuration, scripts }) => [`frame ${Math.round(duration)}, blocked ${Math.round(blockingDuration)}`, ...scripts.map((s) => `${s.invoker} ${Math.round(s.duration)} ${s.sourceFunctionName} ${s.sourceURL.split('/').at(-1)}`)]),
      notes: this.marks.filter(({ at }) => at > from - AROUND && at < to + PATIENCE).map(({ at, text }) => `${Math.round(at - from)} ${text}`),
    };
  }

  private static blame(ms: number, work: number, page: number, computer: number): Culprit {
    if (work >= ms * GUILTY) return 'game';
    if (computer >= ms * GUILTY) return 'computer';
    return page >= ms * GUILTY ? 'page' : 'graphics';
  }
}
