import type { Gear } from '../domain/model/Gear';
import { en } from './en';
import { it, type Dictionary } from './it';

const LANGUAGES = { it: { dictionary: it, locale: 'it-IT' }, en: { dictionary: en, locale: 'en-GB' } } as const satisfies Record<string, { dictionary: Dictionary; locale: string }>;
type Language = keyof typeof LANGUAGES;

/** Italian, unless the address says `?lang=en`. */
const requested = new URLSearchParams(globalThis.location?.search).get('lang');
export const language: Language = requested === 'en' ? 'en' : 'it';

const { locale } = LANGUAGES[language];
export const text: Dictionary = LANGUAGES[language].dictionary;

/** Replaces the `{name}` placeholders. */
export const fill = (template: string, params: Record<string, string | number> = {}): string => template.replaceAll(/\{(\w+)\}/g, (_, key: string) => String(params[key] ?? ''));

const moment = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const momentName = (time: number): string => moment.format(time);

const items: Record<string, string> = text.item;
const recipes: Record<string, string> = text.recipe;
export const itemName = (id: string): string => items[id] ?? id;
export const recipeName = (id: string, out: string): string => recipes[id] ?? itemName(out);
export const gearName = (gear: Pick<Gear, 'parts'>): string => text.part[gear.parts[0]] + gear.parts.slice(1).map((id) => text.suffix[id] ?? '').join('');
