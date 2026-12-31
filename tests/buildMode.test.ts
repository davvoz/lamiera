import { beforeEach, describe, expect, it } from 'vitest';
import { BuildMode } from '../src/app/BuildMode';
import { Gear } from '../src/domain/model/Gear';
import type { Structure } from '../src/domain/model/Structure';
import { World } from '../src/domain/World';

const IDLE = { clicked: false, released: false };
const CLICK = { clicked: true, released: false };

describe('menu di ciò che è già costruito', () => {
  let world: World;
  let build: BuildMode;
  const frame = (seen: Structure | null, mouse = IDLE, free = true): void => {
    const cursor = seen ? { x: seen.x, y: seen.y } : { x: 40, y: 40 };
    build.update(world, { cursor, pressed: cursor, seen }, mouse, free);
  };
  beforeEach(() => {
    world = new World(1);
    Object.assign(world.player, { x: 48.5, y: 48.5 });
    world.player.gears.push(new Gear('melee', ['hammer', 'stick', 'none']));
    build = new BuildMode();
    build.toggle();
  });

  it('un clic apre il menu senza toccare niente, un clic a vuoto lo chiude', () => {
    const crate = world.addStructure('crate', 50, 48, 0);
    frame(crate, CLICK);
    expect([build.chosen, crate.rot, world.structures.has(crate.id)]).toEqual([crate, 0, true]);
    frame(null, CLICK);
    expect(build.chosen).toBeNull();
  });

  it('su ciò che si è appena posato non dice «Spazio occupato», finché il mouse non si sposta', () => {
    world.player.bag.add('wood', 30);
    build.choose('campfire');
    const at = (x: number, mouse = IDLE): void => { const cursor = { x, y: 48.5 }; build.update(world, { cursor, pressed: cursor, seen: null }, mouse, true); };
    at(50.5, CLICK);
    at(50.5, { clicked: false, released: true });
    expect(world.body.get(50, 48)?.defId).toBe('campfire');
    at(50.6);
    expect([build.problem, build.spots]).toEqual([null, []]);
    at(51.5);
    expect([build.problem, build.spots.length]).toEqual([null, 1]);
    at(50.5);
    expect(build.problem).toBe('occupied');
  });

  it('elenca oggetto, pavimento e tetto della casella e passa dall’uno all’altro', () => {
    const [crate, floor, roof] = ['crate', 'woodfloor', 'woodroof'].map((id) => world.addStructure(id, 50, 48, 0));
    frame(crate, CLICK);
    expect(build.stack).toEqual([crate, floor, roof]);
    build.focus(roof);
    expect(build.working).toBe('roof');
    build.act('dismantle');
    frame(null, IDLE, false);
    expect([world.structures.has(roof.id), world.structures.has(crate.id), build.chosen]).toEqual([false, true, null]);
  });

  it('gira e sposta dal menu; annullare lascia tutto dov’era', () => {
    const crate = world.addStructure('crate', 50, 48, 0);
    frame(crate, CLICK);
    build.act('rotate');
    frame(null, IDLE, false);
    expect([crate.rot, build.chosen]).toEqual([1, crate]);
    build.act('relocate');
    frame(null, IDLE, false);
    expect([build.carried, build.chosen]).toEqual([crate, null]);
    build.cancel();
    expect([build.carried, build.active, crate.rect.x]).toEqual([null, true, 50]);
  });

  it('un tasto vale per ciò che si indica; se non si può, si apre il menu che dice perché', () => {
    const [near, far] = [world.addStructure('crate', 50, 48, 0), world.addStructure('crate', 80, 48, 0)];
    build.act('dismantle');
    frame(near);
    expect(world.structures.has(near.id)).toBe(false);
    build.act('dismantle');
    frame(far);
    expect([world.structures.has(far.id), build.chosen, build.problemOf(world.building, 'dismantle', far)]).toEqual([true, far, 'far']);
  });

  it('se l’oggetto viene distrutto il menu si chiude', () => {
    const crate = world.addStructure('crate', 50, 48, 0);
    frame(crate, CLICK);
    world.removeStructure(crate, true);
    frame(null);
    expect(build.chosen).toBeNull();
  });

  it('riparare senza materiali non si può, e lo dice', () => {
    const wall = world.addStructure('woodwall', 50, 48, 0);
    wall.hp = 1;
    expect(build.problemOf(world.building, 'repair', wall)).toBe('cost');
    world.player.bag.add('wood', 50);
    frame(wall, CLICK);
    build.act('repair');
    frame(null, IDLE, false);
    expect(wall.hp).toBeGreaterThan(1);
  });
});
