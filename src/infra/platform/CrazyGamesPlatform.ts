import { playerLocale } from '../playerLocale';
import type { CrazyGamesSdk } from './crazyGamesSdk';
import type { KeyValueStore, Platform } from './Platform';
import { SdkStorage } from './SdkStorage';

/** The SDK refuses two gameplay calls closer than this. */
const GAMEPLAY_GAP_MS = 1000;

/** CrazyGames through its SDK, already started. No call can stop the game: whatever fails is reported once per kind. */
export class CrazyGamesPlatform implements Platform {
  readonly locale = playerLocale();
  private readonly saves: SdkStorage;
  private readonly failed = new Set<string>();
  /** What the SDK was last told, and when. */
  private active = false;
  private toldAt = -Infinity;
  private reported = -1;

  constructor(private readonly sdk: CrazyGamesSdk, private readonly now: () => number = () => performance.now()) { this.saves = new SdkStorage(sdk.data, now); }

  get storage(): KeyValueStore { return this.saves; }
  flush(): void { this.saves.flush(); }
  onSaveFailure(listener: () => void): void { this.saves.onFailure = listener; }

  onMute(listener: (muted: boolean) => void): void {
    listener(false);
    this.call('settings', ({ game }) => {
      listener(game.settings?.muteAudio === true);
      game.addSettingsChangeListener((settings) => listener(settings.muteAudio === true));
    });
  }

  loadingStart(): void { this.call('loadingStart', ({ game }) => game.loadingStart()); }
  loadingStop(): void { this.call('loadingStop', ({ game }) => game.loadingStop()); }
  celebrate(): void { this.call('happytime', ({ game }) => game.happytime()); }

  /** Asked at every frame: a change that comes too soon after the last one is simply told a little later, if it still holds. */
  gameplay(active: boolean): void {
    if (active === this.active || this.now() - this.toldAt < GAMEPLAY_GAP_MS) return;
    this.active = active;
    this.toldAt = this.now();
    if (active) this.call('gameplayStart', ({ game }) => game.gameplayStart());
    else this.call('gameplayStop', ({ game }) => game.gameplayStop());
  }

  /** It only goes forward: starting a second game does not undo what the first one reached. */
  reportProgress(percent: number): void {
    if (percent <= this.reported) return;
    this.reported = percent;
    this.call('progress', ({ game }) => game.reportGameCompletedPercentage(percent));
  }

  private call(kind: string, action: (sdk: CrazyGamesSdk) => unknown): void {
    // Some calls fail at once, others through a promise.
    const attempt = async (): Promise<void> => { await action(this.sdk); };
    attempt().catch((error: unknown) => {
      if (this.failed.has(kind)) return;
      this.failed.add(kind);
      console.warn(`CrazyGames: ${kind} non riuscito`, error);
    });
  }
}
