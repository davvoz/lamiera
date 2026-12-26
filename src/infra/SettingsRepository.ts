/** The player's preferences, shared by all their games. */
import type { KeyValueStore } from './platform/Platform';

export interface SettingsRepository {
  /** The language chosen with the button; null if it was never chosen. */
  language: string | null;
  /** The guide for new players was completed or skipped: it is not shown again, not even in a new game. */
  tutorialDone: boolean;
}
type Settings = { -readonly [K in keyof SettingsRepository]: SettingsRepository[K] };

const KEY = 'lamiera.settings';

/** Read once, then kept in memory. */
export class LocalSettingsRepository implements SettingsRepository {
  private readonly settings: Settings;

  constructor(private readonly storage: () => KeyValueStore) { this.settings = this.read(); }

  get language(): string | null { return this.settings.language; }
  set language(language: string | null) { this.write({ language }); }
  get tutorialDone(): boolean { return this.settings.tutorialDone; }
  set tutorialDone(tutorialDone: boolean) { this.write({ tutorialDone }); }

  private write(change: Partial<Settings>): void {
    Object.assign(this.settings, change);
    try { this.storage().setItem(KEY, JSON.stringify(this.settings)); } catch (error) { console.warn('Impostazioni non salvate', error); }
  }

  private read(): Settings {
    try {
      const stored = JSON.parse(this.storage().getItem(KEY) ?? 'null') as Partial<Record<keyof Settings, unknown>> | null;
      return { language: typeof stored?.language === 'string' ? stored.language : null, tutorialDone: stored?.tutorialDone === true };
    } catch (error) {
      console.warn('Impostazioni illeggibili', error);
      return { language: null, tutorialDone: false };
    }
  }
}
