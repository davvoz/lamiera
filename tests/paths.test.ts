import { describe, expect, it } from 'vitest';
import { Rng } from '../src/domain/core/Rng';
import { TileHeap } from '../src/domain/core/TileHeap';
import { FlowField } from '../src/domain/systems/FlowField';
import { World } from '../src/domain/World';
import { WORLD } from '../src/config/balance';

describe('coda delle caselle', () => {
  it('restituisce sempre la più vicina, anche aggiungendone mentre si svuota', () => {
    const rng = new Rng(4);
    const heap = new TileHeap();
    const waiting: number[] = [];
    const add = (): void => { const key = Math.floor(rng.range(0, 50)); waiting.push(key); heap.push(key, key * 10); };
    for (let i = 0; i < 200; i++) add();
    let late = 100;
    while (!heap.empty) {
      if (late > 0) { late -= 1; add(); }
      const nearest = Math.min(...waiting);
      waiting.splice(waiting.indexOf(nearest), 1);
      expect(heap.lowest).toBe(nearest);
      expect(heap.pop()).toBe(nearest * 10);
    }
    expect(waiting).toHaveLength(0);
  });
});

describe('percorsi degli zombie', () => {
  it('su terreno libero la distanza è quella a otto direzioni', () => {
    const field = new FlowField(WORLD.size);
    field.compute(new World(1), [{ x: 48.5, y: 48.5 }]);
    expect(field.costAt({ x: 48.5, y: 48.5 })).toBe(0);
    expect(field.costAt({ x: 58.5, y: 48.5 })).toBeCloseTo(10);
    expect(field.costAt({ x: 58.5, y: 58.5 })).toBeCloseTo(14.2);
    expect(field.next({ x: 58.5, y: 58.5 })).toEqual({ x: 57, y: 57 });
  });

  it('gira intorno a un muro invece di abbatterlo, se la strada è breve', () => {
    const world = new World(1);
    for (let y = 46; y <= 50; y++) world.addStructure('reinforced', 52, y, 0);
    const field = new FlowField(WORLD.size);
    field.compute(world, [{ x: 48.5, y: 48.5 }]);
    let at = { x: 56.5, y: 48.5 };
    for (let i = 0; i < 40; i++) {
      const next = field.next(at);
      if (!next) break;
      expect(world.body.get(next.x, next.y)).toBeNull();
      at = { x: next.x + 0.5, y: next.y + 0.5 };
    }
    expect(at).toEqual({ x: 48.5, y: 48.5 });
  });
});
