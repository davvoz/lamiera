import { describe, expect, it } from 'vitest';
import { HORDES, MORALE } from '../src/config/balance';
import { HORDE_KINDS } from '../src/config/hordes';
import { OBJECTIVES } from '../src/config/objectives';
import { STRUCTURES } from '../src/config/structures';
import { PitBehavior } from '../src/domain/behaviors/pit';
import { TurretBehavior } from '../src/domain/behaviors/defense';
import { GeneratorBehavior } from '../src/domain/behaviors/energy';
import { PlanterBehavior, ProducerBehavior } from '../src/domain/behaviors/farming';
import { ActivityBehavior, StorageBehavior } from '../src/domain/behaviors/utility';
import { combineStats, Gear } from '../src/domain/model/Gear';
import { Zombie } from '../src/domain/model/Zombie';
import { Rng } from '../src/domain/core/Rng';
import { deserialize, serialize } from '../src/domain/save';
import { HordeDirector } from '../src/domain/systems/HordeDirector';
import { panelTurn, wallSides } from '../src/domain/systems/orientation';
import type { Structure } from '../src/domain/model/Structure';
import { headcount, type HordePlan, planHorde, SIDES } from '../src/domain/systems/hordePlan';
import { World } from '../src/domain/World';
import { WorldGenerator } from '../src/domain/WorldGenerator';

const DT = 1 / 60;
function empty(): World {
  const world = new World(1);
  Object.assign(world.player, { x: 48.5, y: 48.5 });
  return world;
}
const run = (world: World, seconds: number): void => { for (let t = 0; t < seconds; t += DT) world.step(DT); };
const byName = (a: string, b: string): number => a.localeCompare(b);
/** The save as it comes back from disk: text and then an object again. */
function stored(world: World): ReturnType<typeof serialize> {
  const written = JSON.stringify(serialize(world));
  return JSON.parse(written);
}
const hammer = (): Gear => new Gear('melee', ['hammer', 'stick', 'none']);
const spawn = (world: World, x: number, y: number, kind = 'walker', horde = true): Zombie => { const z = new Zombie(world.nextId(), kind, x, y, horde, 0.5); world.zombies.push(z); return z; };
function ring(world: World, wall: string, r = 2): void {
  for (let i = -r; i <= r; i++) for (const [x, y] of [[i, -r], [i, r], [-r, i], [r, i]]) if (!world.body.get(48 + x, 48 + y)) world.addStructure(wall, 48 + x, 48 + y, 0);
}

describe('mappa e segnaposto', () => {
  const mapped = (markers: number): World => {
    const world = empty();
    world.player.bag.add('map', 1);
    world.player.bag.add('marker', markers);
    return world;
  };
  it('si fabbricano a mano, senza banco', () => {
    const world = empty();
    world.player.bag.add('cloth', 4);
    world.player.bag.add('wood', 1);
    world.player.bag.add('scrap', 1);
    expect(world.cartography.hasMap).toBe(false);
    expect([world.crafting.craft('map'), world.crafting.craft('marker')]).toEqual([true, true]);
    run(world, 8);
    expect([world.cartography.hasMap, world.cartography.spare]).toEqual([true, 3]);
  });
  it('piantare consuma un segnaposto, toglierlo lo restituisce', () => {
    const world = mapped(1);
    expect(world.cartography.mark({ x: 20, y: 30 }, 'loot')).toBeNull();
    expect(world.cartography.spare).toBe(0);
    expect(world.cartography.mark({ x: 60, y: 60 }, 'flag')).toBe('marker');
    const [marker] = world.cartography.markers;
    world.cartography.unmark(marker);
    world.cartography.unmark(marker);
    expect([world.cartography.markers.length, world.cartography.spare]).toEqual([0, 1]);
  });
  it('su un segnaposto già piantato cambia solo il simbolo, gratis', () => {
    const world = mapped(1);
    world.cartography.mark({ x: 20, y: 30 }, 'loot');
    expect(world.cartography.mark({ x: 21, y: 30 }, 'danger')).toBeNull();
    expect(world.cartography.markers).toEqual([{ x: 20, y: 30, kind: 'danger' }]);
  });
  it('senza mappa o fuori dai bordi non si pianta nulla', () => {
    const world = mapped(2);
    expect(world.cartography.mark({ x: -1, y: 30 }, 'flag')).toBe('outside');
    world.player.bag.take('map', 1);
    expect(world.cartography.mark({ x: 20, y: 30 }, 'flag')).toBe('map');
    expect(world.cartography.spare).toBe(2);
  });
  it('il salvataggio li ricorda, e una partita vecchia si carica senza', () => {
    const world = mapped(1);
    world.cartography.mark({ x: 20.5, y: 30.5 }, 'home');
    const data = serialize(world);
    expect(deserialize(data).cartography.markers).toEqual([{ x: 20.5, y: 30.5, kind: 'home' }]);
    delete data.markers;
    expect(deserialize(data).cartography.markers).toEqual([]);
  });
});

describe('costruzione', () => {
  it('chiede martello, materiali e spazio, poi paga il costo', () => {
    const world = empty();
    expect(world.building.problem('woodwall', 50, 48, 0)).toBe('hammer');
    world.player.gears.push(hammer());
    expect(world.building.problem('woodwall', 50, 48, 0)).toBe('cost');
    world.player.bag.add('wood', 10);
    expect(world.building.place('woodwall', 50, 48, 0)).toBe(true);
    expect(world.player.bag.count('wood')).toBe(6);
    expect(world.building.problem('woodwall', 50, 48, 0)).toBe('occupied');
    expect(world.building.problem('woodwall', 48, 48, 0)).toBe('you');
    expect(world.building.problem('woodwall', 70, 48, 0)).toBe('far');
  });
  it('usa anche i materiali nelle casse vicine', () => {
    const world = empty();
    world.player.gears.push(hammer());
    world.addStructure('crate', 50, 50, 0).find(StorageBehavior)?.inventory.add('wood', 4);
    expect(world.building.place('woodwall', 46, 48, 0)).toBe(true);
  });
  it('un oggetto posato si gira tenendo contenuto e danni, e il salvataggio lo ricorda', () => {
    const world = empty();
    const bench = world.addStructure('workbench', 50, 48, 0);
    expect(world.building.turn(bench)).toBe(false);
    world.player.gears.push(hammer());
    bench.hp = 50;
    expect(world.building.turn(bench)).toBe(true);
    expect([bench.rot, bench.hp]).toEqual([1, 50]);
    expect(world.body.get(51, 48)).toBeNull();
    expect(world.body.get(50, 49)).toBe(bench);
    const loaded = deserialize(serialize(world)).body.get(50, 49);
    expect([loaded?.defId, loaded?.rot]).toEqual(['workbench', 1]);
    for (let i = 0; i < 3; i++) world.building.turn(bench);
    expect([bench.rot, bench.rect]).toEqual([0, { x: 50, y: 48, w: 2, h: 1 }]);
  });
  it('senza spazio per il quarto di giro fa mezzo giro, e non schiaccia nessuno', () => {
    const world = empty();
    world.player.gears.push(hammer());
    const bench = world.addStructure('workbench', 50, 48, 0);
    const crate = world.addStructure('crate', 50, 49, 0);
    world.building.turn(bench);
    expect([bench.rot, bench.rect.w, world.body.get(50, 49)]).toEqual([2, 2, crate]);
    world.removeStructure(crate, false);
    Object.assign(world.player, { x: 50.5, y: 49.5 });
    world.building.turn(bench);
    expect(bench.rot).toBe(0);
  });
  it('un muro segue i vicini finché non lo si gira a mano; un altro giro lo riattacca', () => {
    const world = empty();
    world.player.gears.push(hammer());
    const [left, middle] = [50, 51, 52].map((x) => world.addStructure('woodwall', x, 48, 0));
    expect([wallSides(world, left), wallSides(world, middle)]).toEqual([[0], [0, 2]]);
    expect(world.building.turn(middle)).toBe(true);
    expect([wallSides(world, middle), middle.turned]).toEqual([[1, 3], true]);
    const loaded = deserialize(serialize(world));
    expect(wallSides(loaded, loaded.body.get(51, 48)!)).toEqual([1, 3]);
    world.building.turn(middle);
    expect([wallSides(world, middle), middle.turned]).toEqual([[0, 2], false]);
    world.building.turn(middle);
    world.building.move(middle, 50, 50, 0);
    expect(middle.turned).toBe(false);
  });
  it('ogni giro di un muro si vede, anche ad angolo o isolato', () => {
    const world = empty();
    world.player.gears.push(hammer());
    const corner = world.addStructure('woodwall', 50, 48, 0);
    world.addStructure('woodwall', 51, 48, 0);
    world.addStructure('woodwall', 50, 49, 0);
    const alone = world.addStructure('scrapwall', 46, 46, 0);
    [corner, alone].forEach((wall) => {
      for (let i = 0; i < 4; i++) {
        const before = wallSides(world, wall).join();
        world.building.turn(wall);
        expect(wallSides(world, wall).join()).not.toBe(before);
      }
    });
    world.addStructure('scrapwall', 47, 46, 0);
    expect(wallSides(world, alone)).toEqual([0]);
  });
  it('una porta gira su quattro lati, una feritoia su due', () => {
    const world = empty();
    world.player.gears.push(hammer());
    const [, door, slit] = ['woodwall', 'wooddoor', 'loophole', 'woodwall'].map((id, i) => world.addStructure(id, 50 + i, 48, 1));
    const turns = (s: Structure, times: number): number[] => Array.from({ length: times }, () => { world.building.turn(s); return panelTurn(world, s); });
    expect([panelTurn(world, door), turns(door, 4)]).toEqual([0, [1, 2, 3, 0]]);
    expect([panelTurn(world, slit), turns(slit, 2)]).toEqual([0, [1, 0]]);
  });
  it('tutto ciò che si costruisce si gira, si sposta e si smonta', () => {
    const problems = Object.keys(STRUCTURES).filter((id) => !STRUCTURES[id].hidden && !STRUCTURES[id].dug).filter((id) => {
      const world = empty();
      world.player.gears.push(hammer());
      world.addStructure('woodwall', 46, 46, 0);
      const s = world.addStructure(id, 50, 48, 0);
      const { rot, turned } = s;
      const done = [world.building.turn(s) && (s.rot !== rot || s.turned !== turned), world.building.move(s, 50, 51, 0), world.building.dismantle(s)];
      return done.includes(false);
    });
    expect(problems).toEqual([]);
  });
  it('le rovine si smontano, ma non si girano', () => {
    const world = empty();
    world.player.gears.push(hammer());
    const ruin = world.addStructure('brickwall', 50, 48, 0, true);
    expect([world.building.turn(ruin), world.building.dismantle(ruin)]).toEqual([false, true]);
  });
  it('spostare è gratis e tiene contenuto, danni e collegamenti', () => {
    const world = empty();
    const crate = world.addStructure('crate', 50, 48, 0);
    crate.find(StorageBehavior)?.inventory.add('gear', 3);
    crate.hp = 20;
    expect(world.building.move(crate, 52, 48, 1)).toBe(false);
    world.player.gears.push(hammer());
    expect(world.building.move(crate, 52, 48, 1)).toBe(true);
    expect([world.body.get(50, 48), world.body.get(52, 48)]).toEqual([null, crate]);
    expect([crate.hp, crate.rot, crate.find(StorageBehavior)?.inventory.count('gear')]).toEqual([20, 1, 3]);
    expect(deserialize(serialize(world)).body.get(52, 48)?.find(StorageBehavior)?.inventory.count('gear')).toBe(3);
    const generator = world.addStructure('generator', 46, 46, 0);
    const lamp = world.addStructure('lamp', 47, 48, 0);
    Object.assign(generator.find(GeneratorBehavior) ?? {}, { left: 100 });
    run(world, 1);
    expect(lamp.powered).toBe(true);
    Object.assign(world.player, { x: 60.5, y: 48.5 });
    expect(world.building.move(lamp, 68, 48, 0)).toBe(true);
    run(world, 1);
    expect(lamp.powered).toBe(false);
  });
  it('un oggetto può scivolare sulle caselle che già occupa, non su quelle altrui', () => {
    const world = empty();
    world.player.gears.push(hammer());
    const bench = world.addStructure('workbench', 50, 48, 0);
    world.addStructure('crate', 53, 48, 0);
    expect(world.building.move(bench, 51, 48, 0)).toBe(true);
    expect([world.body.get(50, 48), world.body.get(51, 48), world.body.get(52, 48)]).toEqual([null, bench, bench]);
    expect(world.building.moveProblem(bench, 52, 48, 0)).toBe('occupied');
    expect(world.building.moveProblem(bench, 48, 48, 0)).toBe('you');
    expect(world.building.moveProblem(bench, 70, 48, 0)).toBe('far');
  });
  it('non si spostano le rovine, né nulla durante l\'orda; ciò che è lontano non si solleva', () => {
    const world = empty();
    world.player.gears.push(hammer());
    expect(world.building.liftProblem(world.addStructure('brickwall', 50, 48, 0, true))).toBe('ruin');
    const crate = world.addStructure('crate', 50, 50, 0);
    expect(world.building.liftProblem(crate)).toBeNull();
    expect(world.building.liftProblem(world.addStructure('crate', 70, 48, 0))).toBe('far');
    world.horde.active = true;
    expect(world.building.liftProblem(crate)).toBe('horde');
    expect(world.building.move(crate, 51, 50, 0)).toBe(false);
  });
  it('un tetto vuole un muro vicino', () => {
    const world = empty();
    world.player.gears.push(hammer());
    world.player.bag.add('wood', 20);
    expect(world.building.problem('woodroof', 48, 48, 0)).toBe('support');
    ring(world, 'woodwall');
    expect(world.building.problem('woodroof', 48, 48, 0)).toBeNull();
  });
  it('smontare rende parte dei materiali e il contenuto', () => {
    const world = empty();
    world.player.gears.push(hammer());
    const crate = world.addStructure('crate', 50, 48, 0);
    crate.find(StorageBehavior)?.inventory.add('gear', 3);
    world.building.dismantle(crate);
    expect(world.player.bag.count('gear')).toBe(3);
    expect(world.player.bag.count('wood')).toBeGreaterThan(0);
    expect(world.body.get(50, 48)).toBeNull();
  });
});

describe('attrezzi nelle casse', () => {
  const machete = (wear = 0): Gear => new Gear('melee', ['machete', 'stick', 'none'], wear);
  const withCrate = (...gears: Gear[]): { world: World; storage: StorageBehavior } => {
    const world = empty();
    gears.forEach((gear) => world.player.receive(gear));
    return { world, storage: world.addStructure('crate', 50, 48, 0).find(StorageBehavior)! };
  };
  it('riporre quello in mano lascia a mani nude, riprenderlo lo impugna con la sua usura', () => {
    const { world, storage } = withCrate(machete(7), hammer());
    const [blade] = world.player.gears;
    expect(world.player.gear).toBe(blade);
    expect(storage.stow(world, blade)).toBe(true);
    expect([world.player.gear, world.player.gears.length, storage.gears.length]).toEqual([null, 1, 1]);
    expect(storage.handBack(world, blade)).toBe(true);
    expect([world.player.gear?.wear, storage.gears.length]).toEqual([7, 0]);
  });
  it('riporne un altro non cambia quello in mano', () => {
    const { world, storage } = withCrate(machete(), hammer());
    world.player.equipped = 1;
    storage.stow(world, world.player.gears[0]);
    expect(world.player.gear?.core).toBe('hammer');
  });
  it('rispetta i posti della cassa e quelli del giocatore, compreso ciò che è in lavorazione', () => {
    const { world, storage } = withCrate();
    for (let i = 0; i < 6; i++) { world.player.receive(machete()); storage.stow(world, world.player.gears[0]); }
    const extra = machete();
    world.player.receive(extra);
    expect([storage.stow(world, extra), world.player.gears.length, storage.gears.length]).toEqual([false, 1, 6]);
    for (let i = 0; i < 4; i++) world.player.receive(machete());
    world.player.bag.add('scrap', 3);
    world.player.bag.add('wood', 2);
    expect(world.crafting.assemble('melee', ['hammer', 'stick', 'none'])).toBe(true);
    expect([storage.handBack(world, storage.gears[0]), storage.gears.length]).toEqual([false, 6]);
  });
  it('si salvano, e le casse delle partite vecchie si caricano ancora', () => {
    const { world, storage } = withCrate(machete(7));
    storage.inventory.add('wood', 4);
    storage.stow(world, world.player.gears[0]);
    const data = stored(world);
    const loaded = deserialize(data).body.get(50, 48)?.find(StorageBehavior);
    expect([loaded?.inventory.count('wood'), loaded?.gears.map((g) => g.toJSON())]).toEqual([4, [['melee', ['machete', 'stick', 'none'], 7]]]);
    data.structures[0][7] = [{ wood: 9 }];
    const old = deserialize(data).body.get(50, 48)?.find(StorageBehavior);
    expect([old?.inventory.count('wood'), old?.gears.length]).toEqual([9, 0]);
  });
  it('smontare la cassa li restituisce; se non ci stanno non si smonta', () => {
    const { world, storage } = withCrate(machete(), hammer());
    storage.stow(world, world.player.gears[0]);
    for (let i = 0; i < 5; i++) world.player.receive(machete());
    expect(world.building.dismantleProblem(storage.owner)).toBe('gears');
    expect([world.building.dismantle(storage.owner), storage.gears.length]).toEqual([false, 1]);
    world.player.drop(world.player.gears[5]);
    expect(world.building.dismantle(storage.owner)).toBe(true);
    expect(world.player.gears).toHaveLength(6);
  });
  it('un’arma riposta vale ancora per gli obiettivi', () => {
    const { world, storage } = withCrate(new Gear('ranged', ['crossbow', 'woodstock', 'bare']));
    storage.stow(world, world.player.gears[0]);
    world.objectives.index = OBJECTIVES.findIndex((o) => o.id === 'crossbow') - 1;
    const { on, match, count } = OBJECTIVES[world.objectives.index];
    world.objectives.progress = count - 1;
    world.events.emit(on as 'placed', { id: match } as never);
    expect(world.objectives.index).toBeGreaterThan(OBJECTIVES.findIndex((o) => o.id === 'crossbow'));
  });
});

describe('invenzioni', () => {
  it('le statistiche nascono dai pezzi', () => {
    const plain = combineStats('melee', ['axe', 'stick', 'none']);
    const long = combineStats('melee', ['axe', 'longpole', 'none']);
    expect(long.reach).toBeGreaterThan(plain.reach);
    expect(long.speed).toBeLessThan(plain.speed);
    expect(combineStats('ranged', ['scattergun', 'woodstock', 'silencer']).noise).toBeLessThan(10);
  });
  it('si assembla solo con materiali e postazione giusti', () => {
    const world = empty();
    world.player.bag.add('gear', 2);
    world.player.bag.add('sheet', 1);
    world.player.bag.add('wood', 2);
    const saw = ['sawblade', 'stick', 'none'];
    expect(world.crafting.assemble('melee', saw)).toBe(false);
    world.addStructure('workbench', 49, 50, 0);
    expect(world.crafting.assemble('melee', saw)).toBe(true);
    run(world, 4);
    expect(world.player.gear?.core).toBe('sawblade');
  });
});

describe('orda', () => {
  it('raggiunge chi è allo scoperto e lo ferisce', () => {
    const world = empty();
    spawn(world, 56.5, 48.5);
    run(world, 12);
    expect(world.player.vitals.health).toBeLessThan(100);
  });
  it('abbatte i muri per entrare', () => {
    const world = empty();
    ring(world, 'woodwall');
    for (let i = 0; i < 6; i++) spawn(world, 58.5, 46.5 + i * 0.7);
    run(world, 20);
    const damaged = [...world.structures.values()].some((s) => s.hp < s.def.hp);
    expect(damaged || world.structures.size < 16).toBe(true);
  });
  it('sceglie il punto debole: la staccionata, non il cemento', () => {
    const world = empty();
    ring(world, 'concretewall');
    world.removeStructure(world.body.get(48, 46)!, false);
    const weak = world.addStructure('railing', 48, 46, 0);
    for (let i = 0; i < 4; i++) spawn(world, 47.5 + i * 0.6, 57.5);
    run(world, 30);
    expect(weak.hp).toBeLessThan(weak.def.hp);
    expect([...world.structures.values()].filter((s) => s.defId === 'concretewall').every((s) => s.hp === s.def.hp)).toBe(true);
  });
  it('comincia la seconda notte, arriva a ondate e finisce', () => {
    const world = empty();
    ring(world, 'concretewall');
    world.clock.hours = 24 + 21.9;
    const log: string[] = [];
    world.events.on('hordeStart', () => log.push('start'));
    world.events.on('hordeEnd', () => log.push('end'));
    run(world, 45);
    expect(world.zombies.filter((z) => z.horde)).toHaveLength(12);
    world.zombies.forEach((z) => { z.hp = 0; });
    run(world, 0.1);
    expect(log).toEqual(['start', 'end']);
  });
  it('i pali feriscono e la torretta spara solo con corrente e chiodi', () => {
    const world = empty();
    const turret = world.addStructure('turret', 50, 48, 0);
    turret.find(TurretBehavior)!.ammo = 50;
    const z = spawn(world, 56.5, 48.5, 'brute');
    run(world, 1);
    expect(z.hp).toBe(z.def.hp);
    world.addStructure('generator', 46, 51, 0).find(GeneratorBehavior)!.left = 100;
    run(world, 2.5);
    expect(z.hp).toBeLessThan(z.def.hp);
  });
});

describe('orde annunciate', () => {
  const plan = (day: number, seed: number, previous: string | null = null): HordePlan => planHorde({ day, size: 30, previous, open: SIDES }, new Rng(seed));
  const seeds = Array.from({ length: 60 }, (_, i) => i);
  /** Morning of a horde night, with a chosen plan. */
  const eve = (kind: string, day = 12): World => {
    const world = empty();
    world.clock.hours = (day - 1) * 24 + 9;
    world.horde.plan = { day, kind, sides: ['east'], size: 3, waves: [['walker'], ['walker'], ['runner']], known: false };
    return world;
  };

  it('la prima è sempre normale, poi il carattere non si ripete mai', () => {
    expect(new Set(seeds.map((s) => plan(2, s).kind))).toEqual(new Set(['normal']));
    const lasting = Object.keys(HORDE_KINDS).filter((kind) => !HORDE_KINDS[kind].until);
    expect(new Set(seeds.map((s) => plan(12, s).kind))).toEqual(new Set(lasting));
    lasting.forEach((kind) => expect(seeds.some((s) => plan(12, s, kind).kind === kind)).toBe(false));
  });
  it('ogni carattere mantiene ciò che annuncia', () => {
    const all = seeds.map((s) => plan(12, s));
    const of = (kind: string): HordePlan[] => all.filter((p) => p.kind === kind);
    of('swift').forEach((p) => expect(headcount(p).map(([id]) => id)).toEqual(['runner']));
    of('pincer').forEach((p) => expect(Math.abs(SIDES.indexOf(p.sides[0]) - SIDES.indexOf(p.sides[1]))).toBe(4));
    of('colossus').forEach((p) => expect(p.waves[2].filter((id) => id === 'colossus')).toHaveLength(1));
    of('normal').forEach((p) => expect(headcount(p).map(([id]) => id).sort(byName)).toEqual(HORDES.mix.map(([id]) => id).sort(byName)));
    all.forEach((p) => expect(p.size).toBe(p.waves.flat().length));
  });
  it('la prima notte arriva solo l’avanguardia: pochi vaganti, annunciati a mezzogiorno', () => {
    const world = empty();
    ring(world, 'concretewall');
    const told: HordePlan[] = [];
    world.events.on('hordeForecast', (e) => told.push(e.plan));
    expect(world.horde.hoursLeft(world)).toBe(HORDES.hour - 8);
    run(world, 1);
    expect([told.length, world.horde.current(world)]).toEqual([0, null]);
    world.clock.hours = HORDES.opening.told;
    run(world, 1);
    expect(told).toMatchObject([{ day: 1, kind: 'vanguard', size: HORDES.opening.size, known: true }]);
    expect(headcount(told[0])).toEqual([['walker', HORDES.opening.size]]);
    world.clock.hours = HORDES.hour - 0.01;
    run(world, 40);
    expect(world.zombies.filter((z) => z.horde)).toHaveLength(HORDES.opening.size);
    world.zombies = [];
    run(world, 0.1);
    expect(world.horde.active).toBe(false);
    expect(world.horde.hoursLeft(world)).toBeGreaterThan(20);
    expect([1, 2, 3, 4, 5, 6].filter((day) => HordeDirector.isHordeNight(day))).toEqual([1, 2, 4, 6]);
  });
  it('finito il falò un vagante viene a cercare chi non ha ancora combattuto, da qualunque distanza', () => {
    const world = empty();
    const seen: Zombie[] = [];
    world.events.on('visitor', ({ zombie }) => seen.push(zombie));
    world.events.emit('objective', { id: 'hammer' });
    expect(world.horde.visitor).toBeNull();
    world.events.emit('objective', { id: HORDES.visitor.after });
    const { visitor } = world.horde;
    expect(seen).toEqual([visitor]);
    expect(Math.hypot(visitor!.x - 48.5, visitor!.y - 48.5)).toBeGreaterThanOrEqual(HORDES.visitor.distance[0]);
    expect([visitor!.horde, world.horde.active]).toEqual([false, false]);
    run(world, 25);
    expect(world.player.vitals.health).toBeLessThan(100);
    const veteran = empty();
    veteran.player.kills = 1;
    veteran.events.emit('objective', { id: HORDES.visitor.after });
    expect(veteran.zombies).toEqual([]);
  });
  it('si annuncia all’alba, e arriva da dove aveva detto', () => {
    const world = empty();
    ring(world, 'concretewall');
    world.clock.hours = 24 + 5.45;
    const told: HordePlan[] = [];
    world.events.on('hordeForecast', (e) => told.push(e.plan));
    run(world, 3);
    expect(told).toHaveLength(1);
    const [side] = told[0].sides;
    world.clock.hours = 24 + 21.99;
    run(world, 1);
    const angle = (SIDES.indexOf(side) * Math.PI) / 4;
    const foes = world.zombies.filter((z) => z.horde);
    expect(foes).toHaveLength(4);
    foes.forEach((z) => expect(Math.cos(Math.atan2(z.y - world.player.y, z.x - world.player.x) - angle)).toBeGreaterThan(0.6));
  });
  it('finita subito, non ricomincia nella stessa notte', () => {
    const world = eve('normal');
    world.clock.hours = 11 * 24 + 22;
    world.horde.plan!.waves.splice(1);
    let starts = 0;
    world.events.on('hordeStart', () => { starts += 1; });
    run(world, 0.1);
    world.zombies.forEach((z) => { z.hp = 0; });
    run(world, 6);
    expect([starts, world.horde.active]).toEqual([1, false]);
  });
  it('anche in un angolo della mappa arrivano tutti', () => {
    const world = empty();
    Object.assign(world.player, { x: 92, y: 92 });
    world.clock.hours = 24 + 21.99;
    run(world, 1);
    expect(world.zombies.filter((z) => z.horde)).toHaveLength(4);
  });
  it('solo una radio accesa e vicina ne svela la composizione', () => {
    const world = eve('normal');
    const radio = world.addStructure('radio', 50, 48, 0);
    run(world, 1);
    expect(world.horde.plan?.known).toBe(false);
    world.addStructure('generator', 52, 51, 0).find(GeneratorBehavior)!.left = 100;
    run(world, 1);
    expect(radio.active).toBe(true);
    expect(world.horde.plan?.known).toBe(true);
  });
  it('l’orda nella nebbia porta la nebbia, che accorcia la vista delle torrette', () => {
    const world = eve('fog');
    world.clock.hours = 11 * 24 + 21.99;
    run(world, 1);
    expect(world.weather.state).toBe('fog');
    world.zombies = [];
    world.addStructure('ballista', 50, 48, 0).find(TurretBehavior)!.ammo = 20;
    spawn(world, 60, 48.5, 'colossus');
    run(world, 0.5);
    expect(world.combat.projectiles).toHaveLength(0);
  });
  it('un salvataggio tiene il piano e le ondate mancanti; quelli vecchi si caricano', () => {
    const world = eve('pincer');
    world.clock.hours = 11 * 24 + 21.99;
    run(world, 1);
    const data = stored(world);
    const loaded = deserialize(data);
    expect(loaded.horde.active).toBe(true);
    expect(loaded.horde.plan).toEqual(world.horde.plan);
    expect(loaded.horde.plan?.waves).toHaveLength(2);
    delete data.horde;
    expect(deserialize(data).horde).toMatchObject({ active: true, plan: null });
  });
});

describe('zombie speciali', () => {
  it('il sabotatore va al generatore acceso, non da te; spento non lo cerca', () => {
    const world = empty();
    const generator = world.addStructure('generator', 56, 40, 0);
    generator.find(GeneratorBehavior)!.left = 500;
    spawn(world, 58.5, 48.5, 'saboteur');
    run(world, 9);
    expect(generator.hp).toBeLessThan(generator.def.hp);
    expect(world.player.vitals.health).toBe(100);
    const { hp } = generator;
    world.toggle(generator);
    run(world, 9);
    expect(generator.hp).toBeGreaterThan(hp - 45);
    expect(world.player.vitals.health).toBeLessThan(100);
  });
  it('il gonfio scoppia contro il muro senza contare tra gli abbattuti', () => {
    const world = empty();
    ring(world, 'woodwall');
    spawn(world, 53.5, 48.5, 'bloated');
    run(world, 6);
    expect(world.zombies).toHaveLength(0);
    expect(world.body.get(50, 48)).toBeNull();
    expect(world.player.kills).toBe(0);
  });
  it('ucciso da lontano ferisce i compagni e innesca gli altri gonfi, una volta sola', () => {
    const world = empty();
    const first = spawn(world, 60.5, 48.5, 'bloated');
    spawn(world, 61.7, 48.5, 'bloated').hp = 20;
    const walker = spawn(world, 62.7, 48.5);
    const deaths: number[] = [];
    world.events.on('zombieDied', ({ zombie }) => deaths.push(zombie.id));
    world.step(DT);
    world.combat.hurtZombie(first, { damage: 999, angle: 0, knockback: 0, burn: 1, shock: 0 });
    run(world, 0.5);
    expect(new Set(deaths).size).toBe(deaths.length);
    expect(world.player.kills).toBe(deaths.length);
    expect(deaths.length).toBeGreaterThanOrEqual(2);
    expect(walker.hp).toBeLessThan(walker.def.hp);
  });
  it('l’armatura del colosso ferma i colpi piccoli, non il fuoco', () => {
    const world = empty();
    const z = spawn(world, 60.5, 48.5, 'colossus');
    const hit = { angle: 0, knockback: 0, shock: 0, burn: 0 };
    world.combat.hurtZombie(z, { ...hit, damage: 8 });
    expect(z.def.hp - z.hp).toBeCloseTo(2);
    world.combat.hurtZombie(z, { ...hit, damage: 60 });
    expect(z.def.hp - z.hp).toBeCloseTo(54);
    world.combat.hurtZombie(z, { ...hit, damage: 0, burn: 1 });
    run(world, 1);
    expect(z.def.hp - z.hp).toBeCloseTo(63, 0);
  });
});

describe('il mattino dopo', () => {
  const plan: HordePlan = { day: 4, kind: 'normal', sides: ['east'], size: 3, waves: [], known: false };
  const slay = (world: World, z: Zombie, by?: string): void => world.combat.hurtZombie(z, { damage: 9999, angle: 0, knockback: 0, burn: 0, shock: 0, by });
  /** Horde in progress, with the given zombies around the shelter. */
  const night = (kinds: string[], hour = 23): { world: World; foes: Zombie[] } => {
    const world = empty();
    world.clock.hours = 3 * 24 + hour;
    world.horde.plan = structuredClone(plan);
    world.horde.active = true;
    world.events.emit('hordeStart', { plan });
    return { world, foes: kinds.map((kind, i) => spawn(world, 60.5 + (i % 8) * 2, 40.5 + Math.floor(i / 8) * 2, kind)) };
  };
  const piles = (world: World, id: string): number => [...world.nodes.values()].filter((n) => n.defId === id).length;

  it('racconta chi ha abbattuto chi, cosa ha retto e cosa no, una volta sola e di giorno', () => {
    const { world, foes } = night(['walker', 'walker', 'bloated']);
    const wall = world.addStructure('scrapwall', 50, 48, 0);
    const fence = world.addStructure('railing', 51, 48, 0);
    world.damageStructure(wall, 100);
    world.damageStructure(fence, 500);
    world.combat.hurtPlayer(world, 12);
    slay(world, foes[0]);
    slay(world, foes[1], 'turret');
    world.combat.fall(foes[2], 0);
    run(world, 0.1);
    expect(world.horde.active).toBe(false);
    expect(world.night.take()).toBeNull();
    world.clock.hours = 4 * 24 + 6;
    expect(world.night.take()).toMatchObject({ day: 4, size: 3, slain: { player: 1, turret: 1 }, absorbed: { scrapwall: 100, railing: 110 }, lost: { railing: 1 }, hurt: 12 });
    expect(world.night.take()).toBeNull();
  });
  it('trappole e torrette firmano i loro abbattimenti', () => {
    const { world } = night([]);
    const by: (string | null)[] = [];
    world.events.on('zombieDied', (e) => by.push(e.by));
    world.addStructure('spikes', 60, 48, 0);
    spawn(world, 60.5, 48.5).hp = 1;
    run(world, 0.2);
    world.addStructure('ballista', 50, 44, 0).find(TurretBehavior)!.ammo = 5;
    spawn(world, 56.5, 44.5).hp = 1;
    run(world, 5); // time for two shots: the ballista may miss the first
    expect(by).toEqual(['spikes', 'ballista']);
  });
  it('più grande è l’orda, più roba resta; i grossi lasciano la cassetta, e l’orda dopo spazza via', () => {
    const left = (n: number): World => {
      const { world, foes } = night([...Array.from({ length: n }, () => 'walker'), 'brute']);
      foes.forEach((z) => slay(world, z));
      run(world, 0.1);
      return world;
    };
    const [small, big] = [left(11), left(39)];
    expect([piles(small, 'spoils'), piles(small, 'trove')]).toEqual([3, 1]);
    expect([piles(big, 'spoils'), piles(big, 'trove')]).toEqual([10, 1]);
    big.events.emit('hordeStart', { plan });
    expect(piles(big, 'spoils') + piles(big, 'trove')).toBe(0);
  });
  it('un mucchio si raccoglie al volo e sparisce', () => {
    const world = empty();
    const node = world.addNode('trove', 49, 48);
    const { weight } = world.player.bag;
    world.interaction.update();
    expect(world.interaction.current?.target).toBe(node);
    world.interaction.current?.prompts[0].run();
    expect(world.player.bag.weight).toBeGreaterThan(weight);
    expect(world.nodes.size).toBe(0);
  });
  it('un salvataggio a metà notte ricorda il conto; quelli vecchi si caricano', () => {
    const { world, foes } = night(['walker', 'brute']);
    slay(world, foes[0], 'turret');
    const data = stored(world);
    const loaded = deserialize(data);
    loaded.zombies.forEach((z) => slay(loaded, z));
    run(loaded, 0.1);
    loaded.clock.hours = 4 * 24 + 6;
    expect(loaded.night.take()).toMatchObject({ slain: { turret: 1, player: 1 }, spoils: 2 });
    delete data.night;
    expect(deserialize(data).night.take()).toBeNull();
  });
});

describe('riparare tutto', () => {
  const battered = (): World => {
    const world = empty();
    world.player.gears.push(hammer());
    for (let i = 0; i < 10; i++) world.addStructure('woodwall', 44 + i, 40, 0).hp = 85;
    return world;
  };
  it('chiede il martello e non funziona durante l’orda', () => {
    const world = battered();
    world.player.bag.add('wood', 50);
    world.horde.active = true;
    expect(world.maintenance.mendAll()).toEqual({ problem: 'horde' });
    world.horde.active = false;
    world.player.gears.length = 0;
    expect(world.maintenance.mendAll()).toEqual({ problem: 'hammer' });
  });
  it('un conto solo, arrotondato alla fine; anche lontano dal giocatore', () => {
    const world = battered();
    world.addStructure('woodwall', 80, 80, 0).hp = 85;
    world.player.bag.add('wood', 50);
    // 11 walls at half health: 11 × 4 × 0.5 × 0.35 = 7.7
    expect(world.maintenance.estimate().cost).toEqual({ wood: 8 });
    expect(world.maintenance.mendAll()).toMatchObject({ left: 0 });
    expect(world.player.bag.count('wood')).toBe(42);
    expect([...world.structures.values()].every((s) => s.hp === s.def.hp)).toBe(true);
    expect(world.maintenance.mendAll()).toEqual({ problem: 'intact' });
  });
  it('se i materiali non bastano comincia dai muri e dice quanto resta', () => {
    const world = battered();
    const table = world.addStructure('table', 48, 44, 0);
    table.hp = 1;
    expect(world.maintenance.mendAll()).toEqual({ problem: 'cost' });
    world.player.bag.add('wood', 3);
    // Each wall costs 0.7: 3 planks repair four of them.
    expect(world.maintenance.mendAll()).toMatchObject({ cost: { wood: 3 }, left: 7 });
    expect(table.hp).toBe(1);
    expect(world.player.bag.count('wood')).toBe(0);
  });
  it('non spende materiali per le rovine, che si riparano a mano', () => {
    const world = empty();
    world.player.gears.push(hammer());
    world.player.bag.add('rubble', 20);
    const ruin = world.addStructure('brickwall', 51, 48, 0, true);
    ruin.hp = 10;
    expect(world.maintenance.mendAll()).toEqual({ problem: 'intact' });
    expect(world.building.repair(ruin)).toBe(true);
  });
});

describe('energia', () => {
  it('i pali estendono la rete e la penuria spegne prima i comfort', () => {
    const world = empty();
    const generator = world.addStructure('windmill', 40, 40, 0);
    const lamp = world.addStructure('hottub', 53, 40, 0);
    const turret = world.addStructure('turret', 52, 43, 0);
    run(world, 0.6);
    expect(turret.powered).toBe(false);
    world.addStructure('pole', 47, 40, 0);
    world.weather.update = () => undefined;
    Object.defineProperty(world.weather, 'wind', { value: 1 });
    run(world, 0.6);
    expect(generator.active).toBe(true);
    expect(turret.powered).toBe(true);
    expect(lamp.powered).toBe(false);
  });
});

describe('vita quotidiana', () => {
  it('lo svago ripetuto rende sempre meno', () => {
    const world = empty();
    const guitar = world.addStructure('guitar', 49, 49, 0).find(ActivityBehavior)!;
    const gains: number[] = [];
    world.events.on('activityDone', ({ gain }) => gains.push(gain));
    for (let i = 0; i < 3; i++) { world.leisure.start(guitar); run(world, guitar.config.seconds + 0.1); }
    expect(gains[0]).toBeGreaterThan(gains[1]);
    expect(gains[1]).toBeGreaterThan(gains[2]);
    expect(gains[2]).toBeGreaterThanOrEqual(Math.floor(guitar.config.gain * MORALE.noveltyFloor));
  });
  it('una stanza chiusa e coperta è un riparo, con un buco no', () => {
    const world = empty();
    ring(world, 'woodwall');
    for (let y = 47; y <= 49; y++) for (let x = 47; x <= 49; x++) world.addStructure('woodroof', x, y, 0);
    run(world, 1);
    expect(world.survival.shelter).toMatchObject({ enclosed: true, roofed: true });
    world.removeStructure(world.body.get(50, 48)!, true);
    run(world, 1);
    expect(world.survival.shelter.enclosed).toBe(false);
  });
  it('l’orto cresce con l’acqua e la pioggia riempie il raccoglitore', () => {
    const world = empty();
    world.weather.state = 'rain';
    world.weather.until = 999;
    const plot = world.addStructure('planter', 50, 50, 0).find(PlanterBehavior)!;
    const tank = world.addStructure('raincollector', 45, 45, 0).find(ProducerBehavior)!;
    run(world, 30);
    expect(plot.growth).toBeGreaterThan(0.1);
    expect(tank.stored).toBe(2);
  });
  it('un colpo mortale uccide anche chi è sazio e si rigenera', () => {
    const world = empty();
    const deaths: unknown[] = [];
    world.events.on('playerDied', (death) => deaths.push(death));
    world.combat.hurtPlayer(world, 999);
    run(world, 1);
    expect(deaths).toEqual([{ by: 'wounds', exposed: false }]);
    expect(world.player.alive).toBe(false);
  });
  it('fame, sete e sonno a zero uccidono', () => {
    const world = empty();
    const deaths: string[] = [];
    world.events.on('playerDied', ({ by }) => deaths.push(by));
    Object.assign(world.player.vitals, { hunger: 20, thirst: 0, energy: 0, health: 3 });
    run(world, 3);
    expect(deaths).toEqual(['thirst']);
  });
  it('la morte dice chi è stato, e se un’orda ha trovato il giocatore senza rifugio', () => {
    const killed = (shelter: boolean, horde: boolean): unknown => {
      const world = empty();
      if (shelter) for (let x = 60; x < 60 + HORDES.shelter; x++) world.addStructure('woodwall', x, 70, 0);
      world.clock.hours = 3 * 24 + 23;
      world.horde.active = horde;
      world.player.vitals.health = 1;
      Object.assign(spawn(world, 49.6, 48.5, 'runner'), { cooldown: 0 });
      let death: unknown = null;
      world.events.on('playerDied', (e) => { death = e; });
      run(world, 4);
      return death;
    };
    expect(killed(false, true)).toEqual({ by: 'runner', exposed: true });
    expect(killed(true, true)).toEqual({ by: 'runner', exposed: false });
  });
});

describe('mondo e salvataggio', () => {
  it('si cammina e si ha fame allo stesso modo a 30, 60, 144 e 165 Hz', () => {
    const after = [30, 60, 144, 165].map((rate) => {
      const world = empty();
      const from = world.player.x;
      world.player.intent.moveX = 1;
      // As in GameController: whole steps that fill the frame, never longer than about 1/60 s.
      const steps = Math.max(1, Math.ceil(60 / rate - 0.1));
      for (let frame = 0; frame < rate * 3; frame++) for (let i = 0; i < steps; i++) world.step(1 / rate / steps);
      return { walked: world.player.x - from, hunger: world.player.vitals.hunger };
    });
    after.forEach(({ walked, hunger }) => {
      expect(walked).toBeGreaterThan(5);
      expect(Math.abs(walked / after[1].walked - 1)).toBeLessThan(0.02);
      expect(hunger).toBeCloseTo(after[1].hunger, 1);
    });
  });
  it('ogni seme dà una partenza libera con risorse vicine', () => {
    for (const seed of [1, 22, 333, 4444, 55555]) {
      const world = new WorldGenerator(seed).generate();
      expect(world.blocksPlayer(Math.floor(world.player.x), Math.floor(world.player.y))).toBe(false);
      const near = world.nodesNear(world.player, 14);
      expect(near.filter((n) => n.defId === 'branches').length).toBeGreaterThanOrEqual(4);
      expect(near.filter((n) => n.defId === 'scrapheap').length).toBeGreaterThanOrEqual(3);
    }
  });
  it('salvare e ricaricare restituisce lo stesso stato', () => {
    const world = new WorldGenerator(7).generate();
    world.player.gears.push(hammer());
    world.addStructure('crate', 45, 56, 1).find(StorageBehavior)?.inventory.add('circuit', 5);
    run(world, 5);
    const data = stored(world);
    expect(stored(deserialize(data))).toEqual({ ...data, seed: expect.any(Number) });
  });
});

describe('comandi', () => {
  const EAST = 0;
  it('cammina guardando avanti, non verso il cursore', () => {
    const world = empty();
    Object.assign(world.player.intent, { moveX: 1, aimX: -1, aimY: 0 });
    run(world, 0.5);
    expect(world.player.facing).toBeCloseTo(EAST, 1);
  });
  it('da fermo non segue il cursore', () => {
    const world = empty();
    const before = world.player.facing;
    Object.assign(world.player.intent, { aimX: -1, aimY: 0 });
    run(world, 0.5);
    expect(world.player.facing).toBe(before);
  });
  it('colpendo si volta verso il cursore mentre cammina, e non corre', () => {
    const world = empty();
    Object.assign(world.player.intent, { moveX: 1, aimX: -1, aimY: 0, attack: true, sprint: true });
    run(world, 0.5);
    expect(Math.cos(world.player.facing)).toBeCloseTo(-1, 2);
    expect(world.player.vx).toBeLessThan(3.6);
  });
  it('un colpo rapido va verso il cursore anche se si dava le spalle', () => {
    const world = empty();
    const foe = spawn(world, 47.4, 48.5);
    const { hp } = foe;
    world.player.facing = EAST;
    Object.assign(world.player.intent, { moveX: 0, aimX: -1, aimY: 0, attack: true });
    world.step(DT);
    world.player.intent.attack = false;
    run(world, 0.4);
    expect(foe.hp).toBeLessThan(hp);
  });
  it('la schivata sposta anche da fermo, nella direzione dello sguardo', () => {
    const world = empty();
    world.player.facing = EAST;
    world.motion.dodge(world);
    run(world, 0.4);
    expect(world.player.x).toBeGreaterThan(49.5);
  });
  it('mentre il mouse va verso le voci, l’oggetto resta quello; allontanandosi si lascia', () => {
    const world = empty();
    const mine = world.addStructure('crate', 49, 48, 0);
    world.addStructure('crate', 47, 48, 0);
    const { intent } = world.player;
    intent.cursor = { x: 49.5, y: 48.5 };
    world.interaction.update();
    Object.assign(intent, { cursor: { x: 47.5, y: 48.5 }, keepTarget: true });
    world.interaction.update();
    expect(world.interaction.current?.target).toBe(mine);
    world.player.x = 30;
    world.interaction.update();
    expect(world.interaction.current).toBeNull();
  });
  it('tra due oggetti vicini vince quello indicato col cursore', () => {
    const world = empty();
    world.addStructure('crate', 49, 48, 0);
    const other = world.addStructure('crate', 47, 48, 0);
    world.player.facing = EAST;
    world.player.intent.cursor = { x: 47.5, y: 48.5 };
    world.interaction.update();
    expect(world.interaction.current?.target).toBe(other);
  });
});

describe('scavi e fossati', () => {
  const shovel = (): Gear => new Gear('melee', ['shovel', 'stick', 'none']);
  const digger = (): World => {
    const world = empty();
    world.ground.fill({ x: 40, y: 40, w: 20, h: 18 }, 'dirt');
    world.player.receive(shovel());
    return world;
  };
  const row = (n: number, x = 50, y = 48): { x: number; y: number }[] => Array.from({ length: n }, (_, i) => ({ x: x + i, y }));
  const pits = (world: World): PitBehavior[] => [...world.structures.values()].map((s) => s.find(PitBehavior)).filter((pit) => pit !== undefined);
  const trench = (world: World, x: number, y: number, state: [number, number, boolean] = [0, 0, false]): PitBehavior => {
    const pit = world.addStructure('trench', x, y, 0).find(PitBehavior);
    if (!pit) throw new Error('no pit');
    pit.load(state);
    return pit;
  };
  const prompt = (world: World, pit: PitBehavior, id: string): boolean => {
    const found = pit.prompts(world).find((p) => p.id === id);
    if (!found?.enabled) return false;
    found.run();
    return true;
  };

  it('senza pala non si scava, e l’asfalto è troppo duro', () => {
    const world = digger();
    expect(world.building.problem('trench', 50, 48, 0)).toBeNull();
    world.ground.fill({ x: 50, y: 48, w: 1, h: 1 }, 'asphalt');
    expect(world.building.problem('trench', 50, 48, 0)).toBe('hard');
    world.player.gears.length = 0;
    expect(world.building.problem('trench', 51, 48, 0)).toBe('shovel');
  });
  it('si segnano le caselle e il sopravvissuto le scava tutte da solo', () => {
    const world = digger();
    world.building.lay('trench', row(4), 0);
    expect(world.nodes.size).toBe(4);
    run(world, 40);
    expect([pits(world).length, world.nodes.size]).toEqual([4, 0]);
    const { bag } = world.player;
    expect([bag.count('soil'), bag.count('sand')]).toEqual([8, 8]);
    expect(bag.count('stone')).toBeGreaterThanOrEqual(8);
    expect(world.player.vitals.energy).toBeLessThan(90);
  });
  it('ripassare sulle caselle segnate toglie il segno', () => {
    const world = digger();
    world.building.lay('trench', row(3), 0);
    world.building.lay('trench', row(3), 0);
    expect([world.nodes.size, pits(world).length]).toEqual([0, 0]);
  });
  it('il fossato non si sposta e non si gira, ma si riempie con la terra', () => {
    const world = digger();
    const s = trench(world, 50, 48).owner;
    expect([world.building.move(s, 50, 51, 0), world.building.turn(s), world.building.dismantle(s)]).toEqual([false, false, false]);
    world.player.bag.add('soil', 3);
    expect(world.building.dismantle(s)).toBe(true);
    expect([world.body.get(50, 48), world.player.bag.count('soil')]).toEqual([null, 0]);
  });
  it('un fossato rallenta gli zombie, pieno d’acqua di più', () => {
    const reached = (state?: [number, number, boolean]): number => {
      const world = digger();
      if (state) for (let x = 44; x < 47; x++) for (let y = 44; y < 53; y++) trench(world, x, y, state);
      const z = spawn(world, 42.5, 48.5);
      run(world, 4);
      return z.x;
    };
    const [bare, dry, wet] = [reached(), reached([0, 0, false]), reached([1, 0, false])];
    expect(dry).toBeLessThan(bare - 0.4);
    expect(wet).toBeLessThan(dry - 0.1);
  });
  it('l’acqua si divide tra i fossati uniti e spegne chi brucia', () => {
    const world = digger();
    const joined = row(4).map(({ x, y }) => trench(world, x, y));
    world.player.bag.add('dirtywater', 2);
    expect(prompt(world, joined[0], 'flood')).toBe(true);
    joined.forEach((pit) => expect(pit.water).toBeCloseTo(1, 1));
    const z = spawn(world, 51.5, 48.5);
    z.burn = 5;
    world.step(DT);
    expect(z.burn).toBe(0);
  });
  it('la pioggia riempie i fossati', () => {
    const world = digger();
    const pit = trench(world, 50, 48);
    Object.assign(world.weather, { state: 'rain', until: 999 });
    run(world, 30);
    expect(pit.water).toBeGreaterThan(0.3);
  });
  it('la benzina prende fuoco, il fuoco corre lungo il fossato, brucia gli zombie e poi si spegne', () => {
    const world = digger();
    const joined = row(6).map(({ x, y }) => trench(world, x, y));
    world.player.bag.add('fuel', 2);
    expect(prompt(world, joined[0], 'soak')).toBe(true);
    expect(world.player.bag.count('fuel')).toBe(1);
    const z = spawn(world, 54.5, 48.5);
    const { hp } = z;
    expect(prompt(world, joined[0], 'ignite')).toBe(true);
    run(world, 1.5);
    expect(joined.every((pit) => pit.burning)).toBe(true);
    expect(z.hp).toBeLessThan(hp - 15);
    run(world, 40);
    expect(joined.some((pit) => pit.burning || pit.fuel > 0)).toBe(false);
  });
  it('dove c’è acqua la benzina non si versa', () => {
    const world = digger();
    const pit = trench(world, 50, 48, [0.6, 0, false]);
    world.player.bag.add('fuel', 1);
    expect(prompt(world, pit, 'soak')).toBe(false);
  });
  it('uno zombie in fiamme accende la benzina', () => {
    const world = digger();
    const pit = trench(world, 50, 48, [0, 0.5, false]);
    spawn(world, 50.5, 48.5).burn = 3;
    world.step(DT);
    expect(pit.burning).toBe(true);
  });
  it('un pavimento sopra fa da ponte: chi ci passa non rallenta e non si brucia', () => {
    const world = digger();
    trench(world, 48, 48, [0, 1, true]);
    const { health } = world.player.vitals;
    world.addStructure('woodfloor', 48, 48, 0);
    run(world, 2);
    expect(world.player.vitals.health).toBeGreaterThanOrEqual(health - 0.5);
    expect(world.pitAt(48, 48)).toBeNull();
  });
  it('un anello di fossati non protegge da solo: gli zombie arrivano', () => {
    const world = digger();
    for (let i = -2; i <= 2; i++) for (const [x, y] of [[i, -2], [i, 2], [-2, i], [2, i]]) if (!world.body.get(48 + x, 48 + y)) trench(world, 48 + x, 48 + y, [1, 0, false]);
    const { health } = world.player.vitals;
    spawn(world, 40.5, 48.5);
    run(world, 25);
    expect(world.player.vitals.health).toBeLessThan(health);
  });
  it('il fossato si offre solo se indicato, e resta mentre il mouse va verso le voci', () => {
    const world = digger();
    const { owner } = trench(world, 49, 48);
    const { intent } = world.player;
    const offered = (cursor: { x: number; y: number }, keepTarget: boolean): boolean => {
      Object.assign(intent, { cursor, keepTarget });
      world.interaction.update();
      return world.interaction.current?.target === owner;
    };
    expect([offered({ x: 46, y: 46 }, false), offered({ x: 49.5, y: 48.5 }, false), offered({ x: 49.5, y: 46 }, true), offered({ x: 49.5, y: 46 }, false)]).toEqual([false, true, true, false]);
  });
  it('acqua, benzina e fuoco restano nel salvataggio', () => {
    const world = digger();
    trench(world, 50, 48, [0.5, 0, false]);
    trench(world, 53, 48, [0, 0.7, true]);
    const back = deserialize(stored(world));
    expect(pits(back).map((pit) => pit.save())).toEqual([[0.5, 0, false], [0, 0.7, true]]);
  });
});

describe('carretto e betoniera', () => {
  const loaded = (): { world: World; cart: Structure } => {
    const world = empty();
    const cart = world.addStructure('cart', 49, 48, 0);
    world.towing.hitch(cart);
    return { world, cart };
  };
  it('trainato segue il giocatore, lo rallenta e raccoglie ciò che pesa', () => {
    const { world, cart } = loaded();
    expect(world.body.get(49, 48)).toBeNull();
    world.give('stone', 10, world.player);
    world.give('water', 1, world.player);
    expect([world.towing.load?.count('stone'), world.player.bag.count('stone'), world.player.bag.count('water')]).toEqual([10, 0, 3]);
    const empties = world.towing.pace;
    world.give('stone', 200, world.player);
    expect(world.towing.pace).toBeLessThan(empties);
    world.player.intent.moveX = -1;
    run(world, 3);
    expect(Math.hypot(world.towing.at.x - world.player.x, world.towing.at.y - world.player.y)).toBeLessThan(2);
    expect(world.towing.release()).toBe(true);
    expect([world.structures.has(cart.id), world.towing.cart]).toEqual([true, null]);
  });
  it('ciò che sta sul carretto vale per fabbricare e costruire', () => {
    const { world } = loaded();
    world.player.gears.push(hammer());
    world.give('wood', 4, world.player);
    expect(world.player.bag.count('wood')).toBe(0);
    expect(world.building.place('woodwall', 48, 51, 0)).toBe(true);
    expect(world.towing.load?.count('wood')).toBe(0);
  });
  it('schivando lo si molla', () => {
    const { world } = loaded();
    world.player.facing = Math.PI;
    world.motion.dodge(world);
    expect(world.towing.cart).toBeNull();
  });
  it('resta attaccato, col carico, anche dopo il caricamento; le partite vecchie non ne hanno', () => {
    const { world } = loaded();
    world.give('sand', 7, world.player);
    const saved = stored(world);
    const back = deserialize(saved);
    expect([back.towing.cart?.defId, back.towing.load?.count('sand')]).toEqual(['cart', 7]);
    expect(deserialize({ ...saved, cart: undefined }).towing.cart).toBeNull();
  });
  it('la betoniera accesa fa il calcestruzzo, e col calcestruzzo si alza il muro più robusto', () => {
    const world = empty();
    world.player.gears.push(hammer());
    for (const [id, n] of [['sand', 2], ['stone', 2], ['dirtywater', 1], ['scrap', 3]] as const) world.player.bag.add(id, n);
    expect(world.crafting.canCraft('concrete')).toBe(false);
    world.addStructure('mixer', 49, 49, 0);
    const generator = world.addStructure('generator', 51, 49, 0).find(GeneratorBehavior);
    if (generator) generator.left = 300;
    run(world, 0.5);
    expect(world.crafting.craft('concrete')).toBe(true);
    run(world, 15);
    expect(world.player.bag.count('concrete')).toBe(4);
    expect(world.building.place('reinforced', 48, 51, 0)).toBe(true);
    const strongest = Object.values(STRUCTURES).filter((s) => s.joins && !s.hidden).toSorted((a, b) => b.hp - a.hp)[0];
    expect(strongest).toBe(STRUCTURES.reinforced);
  });
});
