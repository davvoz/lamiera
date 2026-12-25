import { describe, expect, it } from 'vitest';
import { ZOMBIES } from '../src/config/zombies';
import { ALL_FIGURES, FIGURES, sculptFigure } from '../src/view/figures/catalogue';
import { BONES } from '../src/view/figures/rig';
import { SIZES, type SkinAttribute } from '../src/view/figures/Sculptor';

describe('personaggi scolpiti', () => {
  it('ogni zombie della configurazione ha un corpo', () => {
    expect(Object.keys(ZOMBIES).filter((kind) => !FIGURES[kind])).toEqual([]);
  });
  it.each(ALL_FIGURES.map((order) => [`${order.kind} ${order.variant}`, order] as const))('%s è una pelle valida, legata a ossa vere e non troppo pesante', (_name, order) => {
    const { body: { attributes, index }, shadow } = sculptFigure(order);
    const vertices = attributes.position.length / 3;
    (Object.keys(SIZES) as SkinAttribute[]).forEach((name) => expect(attributes[name].length, name).toBe(vertices * SIZES[name]));
    expect(attributes.position.every(Number.isFinite) && attributes.normal.every(Number.isFinite)).toBe(true);
    expect(index.every((v) => v < vertices)).toBe(true);
    expect(attributes.aBind.every((v, i) => v >= 0 && v < (i % 4 === 2 ? 1.001 : BONES.length))).toBe(true);
    expect(index.length / 3).toBeLessThan(order.kind === 'hero' ? 60000 : 20000);
    expect(shadow.index.length).toBeLessThan(index.length * 0.75);
    const feet = attributes.position.reduce((low, v, i) => (i % 3 === 1 ? Math.min(low, v) : low), 9);
    expect(Math.abs(feet)).toBeLessThan(0.06);
  }, 20000);
});
