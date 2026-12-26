import { isLanguage, language, nextLanguage, pickLanguage, setLanguage, type Language } from '../i18n';
import type { SettingsRepository } from '../infra/SettingsRepository';

/** The game's language: the one chosen with the button or, until then, the player's own. */
export class LanguageChoice {
  constructor(private readonly settings: SettingsRepository, locale: string) {
    this.apply(isLanguage(settings.language) ? settings.language : pickLanguage(locale));
  }

  next(): void {
    this.apply(nextLanguage());
    this.settings.language = language();
  }

  private apply(code: Language): void {
    setLanguage(code);
    document.documentElement.lang = code;
  }
}
