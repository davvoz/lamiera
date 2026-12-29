import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageChoice } from '../src/app/LanguageChoice';
import { itemName, language, momentName, pickLanguage, text } from '../src/i18n';
import { playerLocale } from '../src/infra/playerLocale';
import { LocalSettingsRepository } from '../src/infra/SettingsRepository';

function memory(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial));
  return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); } } as Storage;
}
const open = (storage: Storage, locale: string): LanguageChoice => new LanguageChoice(new LocalSettingsRepository(() => storage), locale);

vi.stubGlobal('document', { documentElement: { lang: '' } });
afterEach(() => { vi.restoreAllMocks(); });

describe('lingua del gioco', () => {
  it('italiano a chi parla italiano, inglese a tutti gli altri', () => {
    expect(['it-IT', 'it', 'IT_it', 'it-CH'].map(pickLanguage)).toEqual(['it', 'it', 'it', 'it']);
    expect(['en-US', 'de-DE', 'pt_BR', 'constructor', ''].map(pickLanguage)).toEqual(['en', 'en', 'en', 'en', 'en']);
  });
  it('il pulsante cambia subito tutti i testi', () => {
    const choice = open(memory(), 'it-IT');
    const noon = new Date(2026, 7, 5, 12).getTime();
    expect([itemName('wood'), text.ui.newGame, momentName(noon)]).toEqual(['Legno', 'Nuova partita', expect.stringContaining('ago')]);
    choice.next();
    expect([itemName('wood'), text.ui.newGame, momentName(noon)]).toEqual(['Wood', 'New game', expect.stringContaining('Aug')]);
    expect(document.documentElement.lang).toBe('en');
    choice.next();
    expect(itemName('wood')).toBe('Legno');
  });
  it('la scelta fatta col pulsante resta e vince sulla lingua del giocatore', () => {
    const storage = memory();
    open(storage, 'it-IT').next();
    open(storage, 'it-IT');
    expect(language()).toBe('en');
  });
  it('senza una scelta non si salva niente: segue il giocatore', () => {
    const storage = memory();
    open(storage, 'fr-FR');
    expect(language()).toBe('en');
    open(storage, 'it-IT');
    expect(language()).toBe('it');
  });
  it('lingua, tutorial già visto e grafica non si cancellano a vicenda', () => {
    const storage = memory();
    Object.assign(new LocalSettingsRepository(() => storage), { tutorialDone: true, graphics: 'low', autoGraphics: 'medium' });
    open(storage, 'it-IT').next();
    const { language: chosen, tutorialDone, graphics, autoGraphics } = new LocalSettingsRepository(() => storage);
    expect([chosen, tutorialDone, graphics, autoGraphics]).toEqual(['en', true, 'low', 'medium']);
  });
  it('impostazioni rovinate, sconosciute o vietate non fermano il gioco', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    ['{', '{"language":"xx"}', '{"language":7}', '[]'].forEach((stored) => {
      open(memory({ 'lamiera.settings': stored }), 'it-IT');
      expect(language(), stored).toBe('it');
    });
    const denied = new LocalSettingsRepository(() => { throw new Error('vietato'); });
    new LanguageChoice(denied, 'it-IT').next();
    expect([language(), denied.language]).toEqual(['en', 'en']);
  });
});

describe('lingua del giocatore', () => {
  const navigator = { language: 'de-DE' };
  it('la dice CrazyGames; altrimenti il browser, o l’indirizzo per provare', () => {
    const sdk = { user: { systemInfo: { locale: 'it-IT' } } };
    expect(playerLocale({ CrazyGames: { SDK: sdk }, location: { search: '?lang=en' }, navigator })).toBe('it-IT');
    expect(playerLocale({ location: { search: '?lang=it' }, navigator })).toBe('it');
    expect(playerLocale({ location: { search: '' }, navigator })).toBe('de-DE');
  });
  it('ogni fonte che manca o risponde male lascia il posto alla seguente, e in fondo c’è l’inglese', () => {
    const sdk = (locale: unknown): { SDK: { user: { systemInfo: { locale: unknown } } } } => ({ SDK: { user: { systemInfo: { locale } } } });
    const italian = { languages: ['it-IT', 'en'], language: 'en' };
    [undefined, null, '', ' ', 'und', 'null', 'undefined', 42, {}, '-IT', 'C'].forEach((bad) => {
      expect(playerLocale({ CrazyGames: sdk(bad), navigator: italian }), String(bad)).toBe('it-IT');
      expect(playerLocale({ CrazyGames: sdk(bad) }), String(bad)).toBe('en');
    });
    expect(playerLocale({ CrazyGames: sdk('it_IT') })).toBe('it_IT');
    expect(playerLocale({ CrazyGames: { SDK: { user: {} } }, navigator: { languages: [], language: 'it' } })).toBe('it');
    expect([{}, { CrazyGames: {} }, { navigator: {} }, { location: { search: '?lang=' } }].map((host) => playerLocale(host))).toEqual(['en', 'en', 'en', 'en']);
  });
  it('un errore dell’SDK non ferma il gioco', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const broken = { get user(): never { throw new Error('non avviato'); } };
    expect(playerLocale({ CrazyGames: { SDK: broken }, navigator })).toBe('de-DE');
  });
});
