import type { Gear } from '../domain/model/Gear';
import { it } from './it';

export { it as text } from './it';

/** Sostituisce i segnaposto `{nome}`. */
export const fill = (template: string, params: Record<string, string | number> = {}): string => template.replaceAll(/\{(\w+)\}/g, (_, key: string) => String(params[key] ?? ''));

const moment = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const momentName = (time: number): string => moment.format(time);

const items: Record<string, string> = it.item;
const recipes: Record<string, string> = it.recipe;
export const itemName = (id: string): string => items[id] ?? id;
export const recipeName = (id: string, out: string): string => recipes[id] ?? itemName(out);
export const gearName = (gear: Pick<Gear, 'parts'>): string => it.part[gear.parts[0]] + gear.parts.slice(1).map((id) => it.suffix[id] ?? '').join('');
