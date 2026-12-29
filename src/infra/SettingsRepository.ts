/** The player's preferences, shared by all their games. */
import type { KeyValueStore } from './platform/Platform';

export interface SettingsRepository {
  /** The language chosen with the button; null if it was never chosen. */
  language: string | null;
  /** The guide for new players was completed or skipped: it is not shown again, not even in a new game. */
  tutorialDone: boolean;
  /** The graphics level chosen with the button; null if it is automatic. */
  graphics: string | null;
  /** The level the automatic choice has come to on this computer; null if it never had to change it. */
  autoGraphics: string | null;
}
type Settings = { -readonly [K in keyof SettingsRepository]: SettingsRepository[K] };

const KEY = 'lamiera.settings';
const textOr = (value: unknown): string | null => (typeof value === 'string' ? value : null);

/** Read once, then kept in memory. */
export class LocalSettingsRepository implements SettingsRepository {
  private readonly settings: Settings;

  constructor(private readonly storage: () => KeyValueStore) { this.settings = this.read(); }

  get language(): string | null { return this.settings.language; }
  set language(language: string | null) { this.write({ language }); }
  get tutorialDone(): boolean { return this.settings.tutorialDone; }
  set tutorialDone(tutorialDone: boolean) { this.write({ tutorialDone }); }
  get graphics(): string | null { return this.settings.graphics; }
  set graphics(graphics: string | null) { this.write({ graphics }); }
  get autoGraphics(): string | null { return this.settings.autoGraphics; }
  set autoGraphics(autoGraphics: string | null) { this.write({ autoGraphics }); }

  private write(change: Partial<Settings>): void {
    Object.assign(this.settings, change);
    try { this.storage().setItem(KEY, JSON.stringify(this.settings)); } catch (error) { console.warn('Impostazioni non salvate', error); }
  }

  private read(): Settings {
    const stored = this.parse();
    return { language: textOr(stored?.language), tutorialDone: stored?.tutorialDone === true, graphics: textOr(stored?.graphics), autoGraphics: textOr(stored?.autoGraphics) };
  }

  private parse(): Partial<Record<keyof Settings, unknown>> | null {
    try {
      return JSON.parse(this.storage().getItem(KEY) ?? 'null') as Partial<Record<keyof Settings, unknown>> | null;
    } catch (error) {
      console.warn('Impostazioni illeggibili', error);
      return null;
    }
  }
}
