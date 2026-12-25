import { describe, expect, it } from 'vitest';
import { PLAYER } from '../src/config/balance';
import { dist, distToRect } from '../src/domain/core/math';
import { Gear } from '../src/domain/model/Gear';
import { Zombie } from '../src/domain/model/Zombie';
import { World } from '../src/domain/World';

const DT = 1 / 60;
function empty(): World {
  const world = new World(1);
  Object.assign(world.player, { x: 48.5, y: 48.5 });
  return world;
}
const until = (world: World, done: () => boolean, seconds = 20): boolean => {
  for (let t = 0; t < seconds && !done(); t += DT) world.step(DT);
  return done();
};
const idle = (world: World): boolean => until(world, () => world.orders.current === null);
const spawn = (world: World, x: number, y: number): Zombie => {
  const z = new Zombie(world.nextId(), 'walker', x, y, false, 0.5);
  world.zombies.push(z);
  return z;
};
/** Stanza chiusa 5×5 attorno al giocatore; con `door`, una porta a nord. */
function room(world: World, door: boolean): void {
  for (let i = -2; i <= 2; i++) for (const [x, y] of [[i, -2], [i, 2], [-2, i], [2, i]]) {
    if (!world.body.get(48 + x, 48 + y)) world.addStructure(door && x === 0 && y === -2 ? 'wooddoor' : 'woodwall', 48 + x, 48 + y, 0);
  }
}

describe('ordini col mouse', () => {
  it('cammina fino al punto indicato e si ferma', () => {
    const world = empty();
    world.orders.walk({ x: 55.2, y: 44.7 });
    expect(idle(world)).toBe(true);
    expect(dist(world.player, { x: 55.2, y: 44.7 })).toBeLessThan(0.2);
    expect([world.player.intent.moveX, world.player.intent.moveY]).toEqual([0, 0]);
  });
  it('gira attorno a un muro senza strisciarci contro', () => {
    const world = empty();
    for (let y = 44; y < 54; y++) world.addStructure('woodwall', 51, y, 0);
    world.orders.walk({ x: 54.5, y: 48.5 });
    expect(idle(world)).toBe(true);
    expect(dist(world.player, { x: 54.5, y: 48.5 })).toBeLessThan(0.2);
  });
  it('per uscire da una stanza passa dalla porta', () => {
    const world = empty();
    room(world, true);
    world.orders.walk({ x: 48.5, y: 54.5 });
    expect(idle(world)).toBe(true);
    expect(dist(world.player, { x: 48.5, y: 54.5 })).toBeLessThan(0.2);
  });
  it('senza uscite va dove può e lo dice solo se c’era qualcosa da fare', () => {
    const world = empty();
    room(world, false);
    const node = world.addNode('branches', 48, 54);
    let refused = 0;
    world.events.on('unreachable', () => { refused += 1; });
    world.orders.walk({ x: 48.5, y: 54.5 });
    expect([idle(world), refused]).toEqual([true, 0]);
    expect(world.orders.use(node)).toBe(true);
    expect([idle(world), refused, world.nodes.has(node.id)]).toEqual([true, 1, true]);
  });
  it('accanto a un muro si ferma dove il corpo ci sta', () => {
    const world = empty();
    world.addStructure('woodwall', 52, 48, 0);
    world.orders.walk({ x: 51.98, y: 48.5 });
    expect(idle(world)).toBe(true);
    expect(world.player.x).toBeCloseTo(52 - PLAYER.radius, 0);
  });
  it('evita il filo spinato se può', () => {
    const world = empty();
    world.addStructure('barbedwire', 51, 48, 0);
    let slowed = false;
    world.orders.walk({ x: 54.5, y: 48.5 });
    until(world, () => { slowed ||= world.slowsPlayer(Math.floor(world.player.x), Math.floor(world.player.y)); return world.orders.current === null; });
    expect(slowed).toBe(false);
  });
  it('va a raccogliere i rami e a perquisire una cassa', () => {
    const world = empty();
    const [branches, crate] = [world.addNode('branches', 54, 48), world.addNode('crate', 44, 44)];
    world.orders.use(branches);
    expect(idle(world)).toBe(true);
    expect([world.nodes.has(branches.id), world.player.bag.count('wood') > 0]).toEqual([false, true]);
    world.orders.use(crate);
    expect(until(world, () => crate.searched)).toBe(true);
    expect(crate.hp).toBe(crate.def.hp);
  });
  it('abbatte l’albero indicato fino in fondo e lascia stare quello accanto', () => {
    const world = empty();
    const [tree, other] = [world.addNode('tree', 53, 48), world.addNode('tree', 53, 49)];
    world.orders.use(tree);
    expect(until(world, () => world.orders.current === null, 60)).toBe(true);
    expect([world.nodes.has(tree.id), other.hp]).toEqual([false, other.def.hp]);
  });
  it('con la balestra in mano passa all’attrezzo adatto per abbattere un albero', () => {
    const world = empty();
    world.player.gears.push(new Gear('ranged', ['crossbow', 'woodstock', 'bare']), new Gear('melee', ['hammer', 'stick', 'none']), new Gear('melee', ['axe', 'stick', 'none']));
    world.player.equipped = 0;
    world.orders.use(world.addNode('tree', 50, 48));
    expect(world.player.gear?.core).toBe('axe');
  });
  it('usa la struttura indicata una volta arrivato; con un muro non c’è niente da fare', () => {
    const world = empty();
    const crate = world.addStructure('crate', 55, 48, 0);
    let opened = 0;
    world.events.on('openStorage', ({ structure }) => { opened += Number(structure === crate); });
    expect(world.orders.use(world.addStructure('woodwall', 40, 48, 0))).toBe(false);
    world.orders.use(crate);
    expect([idle(world), opened]).toEqual([true, 1]);
    expect(distToRect(world.player, crate.rect)).toBeLessThan(PLAYER.reach);
  });
  it('smonta un muro in rovina e ne ricava macerie; senza martello dice perché', () => {
    const world = empty();
    const ruin = world.addStructure('brickwall', 54, 48, 0, true);
    const refused: string[] = [];
    world.events.on('refused', ({ problem }) => refused.push(problem));
    expect(world.orders.use(ruin)).toBe(true);
    expect([idle(world), refused, world.player.task]).toEqual([true, ['hammer'], null]);
    world.player.gears.push(new Gear('melee', ['hammer', 'stick', 'none']));
    world.orders.use(ruin);
    expect(until(world, () => !world.structures.has(ruin.id))).toBe(true);
    expect(world.player.bag.count('rubble')).toBe(4);
  });
  it('andarsene interrompe lo smontaggio, e una porta in rovina non si smonta con un clic', () => {
    const world = empty();
    world.player.gears.push(new Gear('melee', ['hammer', 'stick', 'none']));
    const ruin = world.addStructure('brickwall', 50, 48, 0, true);
    world.orders.use(ruin);
    expect(until(world, () => world.player.task !== null)).toBe(true);
    world.orders.walk({ x: 46.5, y: 48.5 });
    expect([idle(world), world.structures.has(ruin.id), world.player.task]).toEqual([true, true, null]);
    expect(world.orders.use(world.addStructure('olddoor', 52, 48, 0, true))).toBe(false);
  });
  it('insegue uno zombie, lo abbatte e passa a quello che ha addosso', () => {
    const world = empty();
    world.player.gears.push(new Gear('melee', ['machete', 'bat', 'none']));
    world.player.equipped = 0;
    const [first, second] = [spawn(world, 54.5, 48.5), spawn(world, 55, 49.4)];
    world.orders.attack(first);
    expect(until(world, () => !first.alive && !second.alive && world.orders.current === null, 40)).toBe(true);
  });
  it('col tiro si ferma a distanza, e senza munizioni lo dice e smette', () => {
    const world = empty();
    world.player.gears.push(new Gear('ranged', ['crossbow', 'woodstock', 'bare']));
    world.player.equipped = 0;
    world.player.bag.add('bolt', 30);
    const far = spawn(world, 62.5, 48.5);
    world.orders.attack(far);
    expect(until(world, () => !far.alive, 40)).toBe(true);
    expect(world.player.x).toBeLessThan(57);
    world.player.bag.take('bolt', 99);
    let dry = 0;
    world.events.on('dryFire', () => { dry += 1; });
    world.orders.attack(spawn(world, 60, 48.5));
    world.step(DT);
    expect([dry, world.orders.current]).toEqual([1, null]);
  });
  it('un ordine nuovo interrompe il precedente e sveglia chi dorme', () => {
    const world = empty();
    const branches = world.addNode('branches', 54, 48);
    world.orders.use(branches);
    world.step(DT);
    world.player.vitals.energy = 20;
    world.orders.cancel();
    world.orders.use(world.addStructure('bedroll', 47, 47, 0));
    expect(until(world, () => world.player.task?.kind === 'sleep')).toBe(true);
    world.orders.walk({ x: 44.5, y: 48.5 });
    expect([world.player.task, idle(world), world.nodes.has(branches.id)]).toEqual([null, true, true]);
  });
  it('anche i tasti svegliano chi dorme', () => {
    const world = empty();
    world.player.vitals.energy = 20;
    world.orders.use(world.addStructure('bedroll', 47, 47, 0));
    until(world, () => world.player.task?.kind === 'sleep');
    world.player.intent.moveX = 1;
    world.step(DT);
    expect(world.player.task).toBeNull();
  });
  it('di corsa arriva prima e consuma energia', () => {
    const [walker, runner] = [empty(), empty()];
    walker.orders.walk({ x: 58.5, y: 48.5 });
    runner.orders.walk({ x: 58.5, y: 48.5 }, true);
    for (let t = 0; t < 1.5; t += DT) { walker.step(DT); runner.step(DT); }
    expect(runner.player.x).toBeGreaterThan(walker.player.x + 1.5);
    expect(runner.player.vitals.energy).toBeLessThan(walker.player.vitals.energy);
  });
  it('trovare la strada attraverso tutta la mappa resta veloce', () => {
    const world = empty();
    room(world, false);
    const start = performance.now();
    for (let i = 0; i < 20; i++) { world.orders.cancel(); world.orders.walk({ x: 5.5, y: 5.5 }); world.orders.update(DT); }
    for (const s of [...world.structures.values()]) world.removeStructure(s, false);
    for (let i = 0; i < 20; i++) { world.orders.cancel(); world.orders.walk({ x: 5.5, y: 90.5 }); world.orders.update(DT); }
    const each = (performance.now() - start) / 40;
    expect(each).toBeLessThan(40);
  });
});
