import { describe, expect, it } from 'vitest';
import { BuildMode } from '../src/app/BuildMode';
import { STRUCTURES } from '../src/config/structures';
import { StorageBehavior } from '../src/domain/behaviors/utility';
import type { Structure } from '../src/domain/model/Structure';
import { areaOf, supplyZones, within, zoneOf } from '../src/domain/systems/areas';
import { World } from '../src/domain/World';
import { en } from '../src/i18n/en';
import { it as italian } from '../src/i18n/it';

const plain = (): World => { const world = new World(1); world.weather.state = 'clear'; return world; };
const STEPS = Array.from({ length: 60 }, (_, i) => i * 0.25 + 0.1);
/** The player walks away from the structure: at every step the drawn area must say what the rule says. */
function compare(world: World, defId: string, rule: () => boolean, prepare: (thing: Structure) => void = () => undefined): void {
  const thing = world.addStructure(defId, 40, 40, 0);
  prepare(thing);
  const area = areaOf(world, defId);
  if (!area) throw new Error(defId);
  const zone = zoneOf(area, thing.rect);
  const answers = [[1, 0], [0.7, 0.7], [-1, 0.3]].flatMap(([dx, dy]) => STEPS.map((step) => {
    Object.assign(world.player, { x: thing.x + dx * step, y: thing.y + dy * step });
    return [within(zone, world.player), rule()];
  }));
  expect(answers.map(([drawn]) => drawn)).toEqual(answers.map(([, real]) => real));
  expect(new Set(answers.map(([, real]) => real)).size).toBe(2);
}

describe('l’area disegnata a terra è quella vera', () => {
  it.each(['crate', 'locker', 'cart'])('%s: dentro si usano i suoi materiali, fuori no', (id) => {
    const world = plain();
    compare(world, id, () => world.crafting.stock().count('ore') > 0, (thing) => { thing.find(StorageBehavior)?.inventory.add('ore', 5); });
  });
  it.each(['workbench', 'campfire', 'forge'])('%s: dentro si può usare, fuori no', (id) => {
    const world = plain();
    compare(world, id, () => world.crafting.stations().size > 0);
  });
  it('la corrente arriva dove dice la zona azzurra, e non oltre', () => {
    const connected = Array.from({ length: 12 }, (_, i) => i + 1).map((gap) => {
      const world = plain();
      world.addStructure('pole', 40, 40, 0);
      const lamp = { x: 40.5 + gap, y: 40.5 };
      const drawn = supplyZones(world, 'lamp').some((zone) => within(zone, lamp));
      const thing = world.addStructure('lamp', 40 + gap, 40, 0);
      world.power.update(world, 1);
      return [gap, drawn, world.power.netOf(thing) !== undefined];
    });
    // Exactly on the rim it does connect: the rim itself is what is drawn.
    expect(connected.filter(([gap, drawn, real]) => drawn !== real && gap !== 7)).toEqual([]);
    expect(connected.some(([, drawn]) => drawn) && connected.some(([, drawn]) => !drawn)).toBe(true);
  });
  it('con la nebbia la torretta vede meno lontano, e l’area si stringe', () => {
    const world = plain();
    const clear = areaOf(world, 'turret')!.radius;
    world.weather.state = 'fog';
    expect(areaOf(world, 'turret')!.radius).toBeLessThan(clear);
  });
  it('ogni area ha la sua spiegazione nelle due lingue, muri e pavimenti non ne hanno', () => {
    const world = plain();
    const kinds = Object.keys(STRUCTURES).flatMap((id) => areaOf(world, id)?.kind ?? []);
    expect(new Set(kinds)).toEqual(new Set(Object.keys(italian.area)));
    expect(new Set(kinds)).toEqual(new Set(Object.keys(en.area)));
    expect(Object.keys(STRUCTURES).filter((id) => STRUCTURES[id].cat === 'build' && areaOf(world, id))).toEqual([]);
  });
});

describe('quando si sceglie', () => {
  const still = { clicked: false, released: false };
  it('si vede l’area dell’oggetto in mano, poi di quello indicato, e di niente altro', () => {
    const world = plain();
    const crate = world.addStructure('crate', 40, 40, 0);
    const build = new BuildMode();
    build.active = true;
    const at = { x: 50.5, y: 50.5 };
    build.update(world, { cursor: at, pressed: at, seen: null }, still, true);
    expect(build.zones(world)).toEqual({ own: [], supply: [] });
    build.update(world, { cursor: at, pressed: at, seen: crate }, still, true);
    expect(build.zones(world).own).toEqual([{ ...crate.rect, radius: 9 }]);
    build.choose('turret');
    build.update(world, { cursor: at, pressed: at, seen: null }, still, true);
    expect(build.zones(world).own).toEqual([{ x: 50.5, y: 50.5, w: 0, h: 0, radius: 10 }]);
  });
  it('spostando l’unico palo, non si indica come corrente il palo stesso', () => {
    const world = plain();
    const pole = world.addStructure('pole', 40, 40, 0);
    expect(supplyZones(world, 'pole')).toHaveLength(1);
    expect(supplyZones(world, 'pole', pole)).toEqual([]);
    expect(supplyZones(world, 'crate')).toEqual([]);
  });
});
