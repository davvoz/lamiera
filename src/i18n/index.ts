import type { Gear } from '../domain/model/Gear';
import { en } from './en';
import { it, type Dictionary } from './it';

const LANGUAGES = { en: { dictionary: en, locale: 'en-GB' }, it: { dictionary: it, locale: 'it-IT' } } as const satisfies Record<string, { dictionary: Dictionary; locale: string }>;
export type Language = keyof typeof LANGUAGES;
/** Whoever speaks a language the game does not have reads English: CrazyGames requires it. */
export const FALLBACK: Language = 'en';

let current: Language = FALLBACK;
/** The texts of the current language. Always read them from here when drawing: a change of language replaces the contents. */
export const text: Dictionary = { ...LANGUAGES[FALLBACK].dictionary };

export const isLanguage = (code: unknown): code is Language => typeof code === 'string' && Object.hasOwn(LANGUAGES, code);
export const language = (): Language => current;
export function setLanguage(code: Language): void {
  current = code;
  Object.assign(text, LANGUAGES[code].dictionary);
}
/** The language after the current one, for a button that goes round them all. */
export function nextLanguage(): Language {
  const codes = Object.keys(LANGUAGES) as Language[];
  return codes[(codes.indexOf(current) + 1) % codes.length];
}
/** The game's language for a player's locale, such as `it-IT` or `pt_BR`. */
export function pickLanguage(locale: string): Language {
  const [base] = locale.toLowerCase().split(/[-_]/);
  return isLanguage(base) ? base : FALLBACK;
}

/** Replaces the `{name}` placeholders. */
export const fill = (template: string, params: Record<string, string | number> = {}): string => template.replaceAll(/\{(\w+)\}/g, (_, key: string) => String(params[key] ?? ''));

export const momentName = (time: number): string => new Date(time).toLocaleString(LANGUAGES[current].locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const named = (names: Record<string, string>, id: string): string | undefined => names[id];
export const itemName = (id: string): string => named(text.item, id) ?? id;
export const recipeName = (id: string, out: string): string => named(text.recipe, id) ?? itemName(out);
export const gearName = (gear: Pick<Gear, 'parts'>): string => text.part[gear.parts[0]] + gear.parts.slice(1).map((id) => text.suffix[id] ?? '').join('');
