/** Where the player's language can be read. Any part may be missing. */
interface Host {
  CrazyGames?: { SDK?: { user?: { systemInfo?: { locale?: unknown } } } };
  location?: { search: string };
  navigator?: { languages?: readonly string[]; language?: string };
}

/** English is what CrazyGames asks for when the language is unknown. */
const FALLBACK = 'en';

/** From the most to the least reliable: CrazyGames, `?lang=it` to try the game alone, the browser. */
const SOURCES: readonly ((host: Host) => unknown)[] = [
  (host) => host.CrazyGames?.SDK?.user?.systemInfo?.locale,
  (host) => new URLSearchParams(host.location?.search).get('lang'),
  (host) => host.navigator?.languages?.[0],
  (host) => host.navigator?.language,
];

/** A language code of two or three letters, alone or followed by the rest: 'it', 'it-IT', 'it_IT'. `und` means "undetermined". */
const isLocale = (value: unknown): value is string => typeof value === 'string' && /^(?!und\b)[a-z]{2,3}(?:[-_]|$)/i.test(value);

/** The player's locale. A source that is missing, fails or answers nonsense gives way to the next one; it never throws and is never empty. */
export function playerLocale(host: Host = globalThis as Host): string {
  for (const source of SOURCES) {
    try {
      const locale = source(host);
      if (isLocale(locale)) return locale;
    } catch (error) {
      console.warn('Lingua del giocatore non disponibile', error);
    }
  }
  return FALLBACK;
}
