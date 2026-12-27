import { describe, expect, it } from 'vitest';
import { StorageBehavior } from '../src/domain/behaviors/utility';
import type { Structure } from '../src/domain/model/Structure';
import { World } from '../src/domain/World';

function camp(): World { const world = new World(1); Object.assign(world.player, { x: 40.5, y: 40.5 }); return world; }
function store(world: World, x: number, items: Record<string, number>, id = 'crate'): Structure {
  const structure = world.addStructure(id, x, 40, 0);
  Object.entries(items).forEach(([item, qty]) => structure.find(StorageBehavior)?.inventory.add(item, qty));
  return structure;
}
const count = (structure: Structure, id: string): number => structure.find(StorageBehavior)!.inventory.count(id);

describe('da dove arrivano i materiali', () => {
  it('ciò che si annuncia è ciò che poi viene preso davvero', () => {
    const world = camp();
    world.player.bag.add('wood', 3);
    const [first, second, spare] = [store(world, 43, { wood: 4 }), store(world, 45, { wood: 9, nails: 2 }, 'locker'), store(world, 47, { wood: 50 })];
    const cost = { wood: 10, nails: 1 };
    expect(world.crafting.suppliers(cost).map(({ structure }) => structure)).toEqual([null, first, second]);
    expect(world.crafting.stock().spend(cost)).toBe(true);
    expect([world.player.bag.count('wood'), count(first, 'wood'), count(second, 'wood'), count(second, 'nails'), count(spare, 'wood')]).toEqual([0, 0, 6, 1, 50]);
  });
  it('se manca qualcosa indica il contenitore lontano più vicino che ce l’ha', () => {
    const world = camp();
    store(world, 70, { nails: 40 });
    const nearest = store(world, 55, { nails: 7 });
    store(world, 52, { wood: 5 });
    expect(world.crafting.outOfReach({ nails: 5 })).toMatchObject({ item: 'nails', qty: 7, source: { structure: nearest, near: false, distance: 14.5 } });
    world.player.bag.add('nails', 5);
    expect(world.crafting.outOfReach({ nails: 5 })).toBeNull();
  });
  it('il carretto trainato è sempre a portata', () => {
    const world = camp();
    const cart = store(world, 41, { wood: 8 }, 'cart');
    world.towing.hitch(cart);
    Object.assign(world.player, { x: 60.5, y: 60.5 });
    expect(world.crafting.suppliers({ wood: 2 }).map(({ structure }) => structure)).toEqual([cart]);
    expect(world.crafting.outOfReach({ wood: 2 })).toBeNull();
  });
});
