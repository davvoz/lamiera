/** The player's preferences, shared by all their games. */
import type { KeyValueStore } from './platform/Platform';

export interface SettingsRepository {
  /** The language chosen with the button; null if it was never chosen. */
  language: string | null;
}

const KEY = 'lamiera.settings';

/** Read once, then kept in memory. */
export class LocalSettingsRepository implements SettingsRepository {
  private chosen: string | null;

  constructor(private readonly storage: () => KeyValueStore) { this.chosen = this.read(); }

  get language(): string | null { return this.chosen; }
  set language(code: string | null) {
    this.chosen = code;
    try { this.storage().setItem(KEY, JSON.stringify({ language: code })); } catch (error) { console.warn('Impostazioni non salvate', error); }
  }

  private read(): string | null {
    try {
      const stored = JSON.parse(this.storage().getItem(KEY) ?? 'null') as { language?: unknown } | null;
      return typeof stored?.language === 'string' ? stored.language : null;
    } catch (error) {
      console.warn('Impostazioni illeggibili', error);
      return null;
    }
  }
}
