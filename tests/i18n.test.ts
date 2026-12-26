import { describe, expect, it } from 'vitest';
import { en } from '../src/i18n/en';
import { it as italian } from '../src/i18n/it';

/** Every text with its path, such as `ui.day`. */
function leaves(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  return Object.entries(value as object).flatMap(([key, child]) => leaves(child, path ? `${path}.${key}` : key));
}
const placeholders = (value: string): string[] => [...value.matchAll(/\{\w+\}/g)].map(([match]) => match).sort((a, b) => a.localeCompare(b));

describe('traduzione inglese', () => {
  const [source, target] = [new Map(leaves(italian)), new Map(leaves(en))];
  it('ha gli stessi testi dell’italiano, nessuno vuoto per sbaglio', () => {
    expect([...target.keys()].sort((a, b) => a.localeCompare(b))).toEqual([...source.keys()].sort((a, b) => a.localeCompare(b)));
    expect([...source].filter(([path, value]) => (value === '') !== (target.get(path) === '')).map(([path]) => path)).toEqual([]);
  });
  it('usa gli stessi segnaposto', () => {
    source.forEach((value, path) => expect(placeholders(target.get(path) ?? ''), path).toEqual(placeholders(value)));
  });
});
