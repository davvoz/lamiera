import { playerLocale } from '../playerLocale';
import type { KeyValueStore, Platform } from './Platform';

const nothing = (): void => undefined;

/** The game on its own: saves in the browser, nobody to report to. */
export class LocalPlatform implements Platform {
  readonly locale = playerLocale();
  readonly flush = nothing;
  readonly onSaveFailure = nothing;
  readonly loadingStart = nothing;
  readonly loadingStop = nothing;
  readonly gameplay = nothing;
  readonly celebrate = nothing;
  readonly reportProgress = nothing;
  /** Asked for each time: a browser that forbids storage throws right here. */
  get storage(): KeyValueStore { return globalThis.localStorage; }
  onMute(listener: (muted: boolean) => void): void { listener(false); }
}
