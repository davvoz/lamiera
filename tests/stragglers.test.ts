import { describe, expect, it } from 'vitest';
import { HORDES } from '../src/config/balance';
import { PitBehavior } from '../src/domain/behaviors/pit';
import { ActivityBehavior } from '../src/domain/behaviors/utility';
import { Zombie } from '../src/domain/model/Zombie';
import { World } from '../src/domain/World';

const DT = 1 / 30;
const run = (world: World, seconds: number): void => { for (let t = 0; t < seconds; t += DT) world.step(DT); };
const spawn = (world: World, x: number, y: number, kind = 'walker'): Zombie => { const z = new Zombie(world.nextId(), kind, x, y, true, 0.5); world.zombies.push(z); return z; };
/** Empty ground with a horde on and nobody else to come. */
function besieged(): World {
  const world = new World(1);
  Object.assign(world.player, { x: 48.5, y: 48.5 });
  world.clock.hours = 3 * 24 + 22.5;
  world.horde.active = true;
  world.horde.plan = { day: 4, kind: 'normal', sides: ['east'], size: 1, waves: [], known: false };
  return world;
}
/** Trees all around a rectangle: zombies do not cut them down. */
function thicket(world: World, x0: number, y0: number, x1: number, y1: number): void {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x === x0 || x === x1 || y === y0 || y === y1) world.addNode('tree', x, y);
}

describe('gli ultimi dell’orda', () => {
  it('nessuno nasce in un recinto da cui non può uscire', () => {
    const world = besieged();
    thicket(world, 70, 38, 84, 60);
    world.horde.plan!.waves.push(Array.from({ length: 30 }, () => 'walker'));
    world.step(DT);
    expect(world.zombies).toHaveLength(30);
    expect(world.zombies.filter((z) => z.x > 70 && z.x < 85 && z.y > 38 && z.y < 61)).toEqual([]);
  });
  it('chi è rimasto chiuso lontano riparte da un altro punto, e arriva', () => {
    const world = besieged();
    thicket(world, 75, 47, 77, 49);
    const z = spawn(world, 76.5, 48.5);
    run(world, HORDES.lost.seconds - 2);
    expect(Math.hypot(z.x - 76.5, z.y - 48.5)).toBeLessThan(0.6);
    run(world, 45);
    expect(Math.hypot(z.x - world.player.x, z.y - world.player.y)).toBeLessThan(2);
  });
  it('sotto gli occhi del giocatore nessuno sparisce', () => {
    const world = besieged();
    thicket(world, 57, 47, 59, 49);
    const z = spawn(world, 58.5, 48.5);
    run(world, 30);
    expect(Math.hypot(z.x - 58.5, z.y - 48.5)).toBeLessThan(0.6);
  });
  it('in due nel fossato davanti a un varco stretto, passano', () => {
    const world = besieged();
    for (let y = 40; y <= 57; y++) {
      if (y !== 48) world.addStructure('reinforced', 53, y, 0);
      // The slower they walk, the more the shoving counts: in water they would never get through.
      [54, 55].forEach((x) => { world.addStructure('trench', x, y, 0).find(PitBehavior)!.water = 1; });
    }
    const pair = [spawn(world, 54.35, 48.13, 'bloated'), spawn(world, 54.38, 49, 'bloated')];
    run(world, 20);
    expect(pair.filter((z) => z.alive && z.x > 53)).toEqual([]);
  });
  it('quando restano in pochi si sa dov’è il più vicino', () => {
    const world = besieged();
    const far = Array.from({ length: HORDES.last }, (_, i) => spawn(world, 75 + i, 48.5));
    expect(world.horde.last(world)).toBe(far[0]);
    const near = spawn(world, 60, 48.5);
    expect(world.horde.last(world)).toBeNull();
    far[4].hp = 0;
    expect(world.horde.last(world)).toBe(near);
    world.horde.plan!.waves.push(['walker']);
    expect(world.horde.last(world)).toBeNull();
  });
  it('chi non può svagarsi per colpa dell’orda sa perché', () => {
    const world = besieged();
    const pastime = world.addStructure('guitar', 48, 47, 0).find(ActivityBehavior)!;
    expect(pastime.prompts(world)[0]).toMatchObject({ enabled: false, problem: 'horde' });
    world.horde.active = false;
    expect(pastime.prompts(world)[0]).toMatchObject({ enabled: true, problem: null });
  });
});
