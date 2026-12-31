import { beforeEach, describe, expect, it } from 'vitest';
import { BuildMode } from '../src/app/BuildMode';
import { type Hint, type Sight, Tutorial } from '../src/app/Tutorial';
import { OBJECTIVES } from '../src/config/objectives';
import { LESSONS } from '../src/config/tutorial';
import { Zombie } from '../src/domain/model/Zombie';
import { ResourceNode } from '../src/domain/model/ResourceNode';
import { World } from '../src/domain/World';
import type { Box } from '../src/ui/kit/Ui';

const BOX: Box = { x: 0, y: 0, w: 10, h: 10 };

describe('guide for new players', () => {
  let world: World;
  let build: BuildMode;
  let settings: { tutorialDone: boolean };
  let tutorial: Tutorial;
  /** Clicks take whatever stands on the tile, and everything is in view, unless a test says otherwise. */
  const look = (names: string[] = [], sight: Partial<Sight> = {}): Hint | null => tutorial.hint(world, build, {
    marks: new Map(names.map((name, i) => [name, { ...BOX, x: i }])), free: () => true,
    thingAt: ({ x, y }) => world.nodeGrid.get(Math.floor(x), Math.floor(y)), ...sight,
  });
  const pointed = (hint: Hint | null): { x: number; y: number } | null => (hint && 'point' in hint ? hint.point : null);
  const goTo = (id: string): void => { world.objectives.index = OBJECTIVES.findIndex((goal) => goal.id === id); };
  const add = (id: string, x: number, y: number): ResourceNode => world.addNode(id, x, y, 0);

  beforeEach(() => {
    world = new World(1);
    Object.assign(world.player, { x: 48.5, y: 48.5 });
    build = new BuildMode();
    settings = { tutorialDone: false };
    tutorial = new Tutorial(settings);
    tutorial.bind(world);
  });

  it('has a lesson for each of the first objectives, in their order', () => {
    expect(Object.keys(LESSONS)).toEqual(OBJECTIVES.slice(0, Object.keys(LESSONS).length).map(({ id }) => id));
  });

  it('points at the nearest thing to pick up, rather than at a tree close by', () => {
    add('tree', 50, 48);
    const branches = add('branches', 54, 48);
    expect(look()).toMatchObject({ button: 'right', twice: false });
    expect(pointed(look())).toEqual({ x: branches.x, y: branches.y });
  });

  it('gives up on what is hidden or cannot be reached', () => {
    const hidden = add('branches', 50, 48);
    const blocked = add('branches', 52, 48);
    const good = add('branches', 54, 48);
    const thingAt: Sight['thingAt'] = ({ x, y }) => { const node = world.nodeGrid.get(Math.floor(x), Math.floor(y)); return node === hidden ? 'wall' : node; };
    expect(look([], { thingAt })).toBeNull();
    expect(pointed(look([], { thingAt }))).toEqual({ x: blocked.x, y: blocked.y });
    world.events.emit('unreachable', {});
    expect(pointed(look([], { thingAt }))).toEqual({ x: good.x, y: good.y });
  });

  it('leads step by step to what is out of view, and suggests running', () => {
    add('branches', 68, 48);
    const hint = look([], { free: ({ x }) => x < 55 });
    expect(hint).toMatchObject({ button: 'right', twice: true });
    expect(pointed(hint)!.x).toBeGreaterThan(53);
    expect(pointed(hint)!.x).toBeLessThan(55);
  });

  it('keeps quiet while the order is being carried out', () => {
    world.orders.use(add('branches', 54, 48));
    expect(look()).toBeNull();
  });

  it('goes through the windows one control at a time', () => {
    goTo('hammer');
    world.player.bag.add('wood', 8);
    world.player.bag.add('scrap', 7);
    const names = (...marks: string[]): number => { const hint = look(marks); return hint && 'box' in hint ? hint.box.x : -1; };
    expect(names('menu:build', 'menu:craft')).toBe(1);
    expect(names('close', 'tab:invent')).toBe(1);
    expect(names('close', 'tab:recipes', 'tab:ranged', 'assemble')).toBe(3);
    expect(names('close', 'tab:recipes', 'part:hammer', 'assemble')).toBe(2);
    world.crafting.assemble('melee', ['hammer', 'stick', 'none']);
    expect(names('close', 'tab:recipes', 'assemble')).toBe(0);
    expect(look(['menu:craft'])).toBeNull();
  });

  it('sends back for materials whoever spent them', () => {
    goTo('campfire');
    const branches = add('branches', 51, 48);
    expect(look(['close', 'card:campfire'])).toMatchObject({ box: { x: 0 } });
    expect(pointed(look(['menu:build']))).toEqual({ x: branches.x, y: branches.y });
  });

  it('shows a spot where the campfire can really be placed', () => {
    goTo('campfire');
    world.player.bag.add('wood', 5);
    Object.assign(build, { active: true, selected: 'campfire' });
    const hint = look(['close']);
    const { x, y } = pointed(hint)!;
    expect(hint?.button).toBe('left');
    expect(world.building.place('campfire', Math.floor(x), Math.floor(y), 0)).toBe(true);
  });

  it('shows how to strike the first zombie, before anything else', () => {
    add('branches', 50, 48);
    const zombie = new Zombie(world.nextId(), 'walker', 52.5, 48.5, false, 0.5);
    zombie.mode = 'chase';
    world.zombies.push(zombie);
    world.ai.indexBuckets(world.zombies);
    expect(pointed(look())).toEqual({ x: zombie.x, y: zombie.y });
    world.player.kills = 1;
    expect(pointed(look())).not.toEqual({ x: zombie.x, y: zombie.y });
  });

  it('ends once, with the hands free, and never comes back', () => {
    expect(tutorial.finished(world, false)).toBe(false);
    goTo('bed');
    expect(tutorial.finished(world, true)).toBe(false);
    expect(look(['close'])).toMatchObject({ button: 'left', box: { x: 0 } });
    expect(tutorial.finished(world, false)).toBe(true);
    expect(tutorial.finished(world, false)).toBe(false);
    goTo('wood');
    expect(tutorial.progress(world)).toBeNull();
  });

  it('goes on after the campfire for as long as the first zombie stands', () => {
    goTo('campfire');
    world.addNode('scrapheap', 40, 40);
    world.events.emit('placed', { id: 'campfire', structure: world.addStructure('campfire', 50, 48, 0) });
    expect(world.objectives.current?.id).toBe('bed');
    expect(tutorial.progress(world)).toMatchObject({ step: 4, steps: 5, teach: 'strike' });
    expect(tutorial.finished(world, false)).toBe(false);
    const visitor = world.horde.visitor!;
    for (let t = 0; t < 40 && look() === null; t++) for (let i = 0; i < 30; i++) world.step(1 / 30);
    expect(pointed(look())).toEqual({ x: visitor.x, y: visitor.y });
    world.combat.hurtZombie(visitor, { damage: 999, angle: 0, knockback: 0, burn: 0, shock: 0 });
    expect(tutorial.progress(world)).toBeNull();
    expect(tutorial.finished(world, false)).toBe(true);
  });

  it('can be skipped, and does not congratulate those who already know', () => {
    tutorial.skip();
    add('branches', 50, 48);
    expect(look()).toBeNull();
    settings.tutorialDone = false;
    goTo('radio');
    expect(tutorial.finished(world, false)).toBe(false);
    expect(settings.tutorialDone).toBe(true);
  });
});
