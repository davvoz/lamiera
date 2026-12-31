import { afterEach, describe, expect, it, vi } from 'vitest';
import { TIME } from '../src/config/balance';
import { deserialize, serialize, type SaveData } from '../src/domain/save';
import { Zombie } from '../src/domain/model/Zombie';
import { World } from '../src/domain/World';
import { LocalSaveRepository } from '../src/infra/SaveRepository';

function memory(): Storage {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, value); },
    removeItem: (key) => { data.delete(key); },
    clear: () => data.clear(),
  };
}
function saved(day: number, kills = 0): SaveData {
  const world = new World(1);
  world.clock.hours = (day - 1) * 24 + 6;
  world.player.kills = kills;
  return serialize(world);
}

afterEach(() => { vi.restoreAllMocks(); });

describe('i tre posti', () => {
  it('ogni partita sta nel suo posto e si ritrova riaprendo il gioco', () => {
    const storage = memory();
    const first = new LocalSaveRepository(() => storage);
    expect(first.slots).toEqual([null, null, null]);
    first.store(0, saved(3, 12));
    first.store(2, saved(8, 90));
    const again = new LocalSaveRepository(() => storage);
    expect(again.slots).toMatchObject([{ day: 3, kills: 12 }, null, { day: 8, kills: 90 }]);
    expect(again.load(0)).toEqual(saved(3, 12));
    expect(again.load(1)).toBeNull();
  });
  it('cancellarne una non tocca le altre', () => {
    const storage = memory();
    const saves = new LocalSaveRepository(() => storage);
    saves.store(0, saved(2));
    saves.store(1, saved(5));
    saves.erase(0);
    expect(saves.slots).toMatchObject([null, { day: 5 }, null]);
    expect(new LocalSaveRepository(() => storage).load(0)).toBeNull();
  });
  it('la partita di prima dei tre posti finisce nel primo, una volta sola', () => {
    const storage = memory();
    storage.setItem('lamiera.dawn', JSON.stringify(saved(6, 40)));
    const saves = new LocalSaveRepository(() => storage);
    expect(saves.slots).toMatchObject([{ day: 6, kills: 40 }, null, null]);
    saves.erase(0);
    expect(new LocalSaveRepository(() => storage).slots[0]).toBeNull();
  });
  it('la partita vecchia non copre un primo posto già occupato', () => {
    const storage = memory();
    new LocalSaveRepository(() => storage).store(0, saved(9));
    storage.setItem('lamiera.dawn', JSON.stringify(saved(2)));
    expect(new LocalSaveRepository(() => storage).slots[0]?.day).toBe(9);
    expect(storage.getItem('lamiera.dawn')).not.toBeNull();
  });
  it('un salvataggio rovinato vale come posto libero; se non si può scrivere lo dice', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const storage = memory();
    storage.setItem('lamiera.slot1', '{rotto');
    expect(new LocalSaveRepository(() => storage).slots[0]).toBeNull();
    const blocked = new LocalSaveRepository(() => { throw new Error('bloccato'); });
    expect(blocked.store(0, saved(1))).toBe(false);
    expect(blocked.slots[0]).toBeNull();
    expect(warn).toHaveBeenCalled();
  });
});

describe('la partita sospesa', () => {
  const reopened = (storage: Storage): LocalSaveRepository => new LocalSaveRepository(() => storage);
  it('riaprendo si riprende da lì; lasciandola si torna al checkpoint', () => {
    const storage = memory();
    const saves = reopened(storage);
    saves.store(1, saved(3, 5));
    saves.suspend(1, saved(4, 9));
    expect(reopened(storage).slots[1]).toMatchObject({ day: 4, kills: 9, suspended: true });
    expect(reopened(storage).load(1)).toEqual(saved(4, 9));
    saves.dropSuspended(1);
    expect(reopened(storage).slots[1]).toMatchObject({ day: 3, kills: 5, suspended: false });
  });
  it('un checkpoint nuovo la sostituisce e cancellare il posto la cancella', () => {
    const storage = memory();
    const saves = reopened(storage);
    saves.store(0, saved(2));
    saves.suspend(0, saved(3));
    saves.store(0, saved(4));
    expect(saves.slots[0]).toMatchObject({ day: 4, suspended: false });
    saves.suspend(0, saved(5));
    saves.erase(0);
    expect(reopened(storage).slots[0]).toBeNull();
  });
  it('recupera il vecchio salvataggio continuo solo se è il seguito della partita nel primo posto', () => {
    const storage = memory();
    storage.setItem('lamiera.dawn', JSON.stringify(saved(6)));
    storage.setItem('lamiera.auto', JSON.stringify({ ...saved(7), ground: 'altro' }));
    expect(reopened(storage).slots[0]).toMatchObject({ day: 6, suspended: false });
    storage.setItem('lamiera.auto', JSON.stringify(saved(5)));
    expect(reopened(storage).slots[0]).toMatchObject({ day: 6, suspended: false });
    storage.setItem('lamiera.auto', JSON.stringify(saved(7)));
    expect(reopened(storage).slots[0]).toMatchObject({ day: 7, suspended: true });
    expect(storage.getItem('lamiera.auto')).toBeNull();
  });
});

describe('il checkpoint', () => {
  function beforeDawn(): { world: World; heard: string[] } {
    const world = new World(1);
    world.clock.hours = 48 + TIME.dawn - 0.001;
    const heard: string[] = [];
    world.events.on('checkpoint', ({ day }) => heard.push(`salva ${day}`));
    world.events.on('checkpointDelayed', () => heard.push('aspetta'));
    return { world, heard };
  }
  it('arriva all’alba, una volta sola', () => {
    const { world, heard } = beforeDawn();
    for (let i = 0; i < 60; i++) world.step(1 / 60);
    expect(heard).toEqual(['salva 3']);
  });
  it('con l’orda ancora in corso aspetta che finisca', () => {
    const { world, heard } = beforeDawn();
    world.horde.active = true;
    world.zombies.push(new Zombie(world.nextId(), 'walker', world.player.x + 20, world.player.y, true, 0.5));
    for (let i = 0; i < 60; i++) world.step(1 / 60);
    expect(heard).toEqual(['aspetta']);
    world.zombies = world.zombies.filter((z) => !z.horde);
    world.step(1 / 60);
    expect(heard).toEqual(['aspetta', 'salva 3']);
  });
  it('se si ricarica mentre aspetta, salva comunque a orda finita', () => {
    const { world } = beforeDawn();
    world.horde.active = true;
    world.zombies.push(new Zombie(world.nextId(), 'walker', world.player.x + 20, world.player.y, true, 0.5));
    for (let i = 0; i < 60; i++) world.step(1 / 60);
    const again = deserialize(serialize(world));
    const days: number[] = [];
    again.events.on('checkpoint', ({ day }) => days.push(day));
    again.zombies = again.zombies.filter((z) => !z.horde);
    again.step(1 / 60);
    expect(days).toEqual([3]);
  });
  it('il primo giorno anche al tramonto, ma con un morto alle calcagna aspetta', () => {
    const world = new World(1);
    const days: number[] = [];
    world.events.on('checkpoint', ({ day }) => days.push(day));
    const chaser = new Zombie(world.nextId(), 'walker', world.player.x + 6, world.player.y, false, 0.5);
    Object.assign(chaser, { hunting: true, mode: 'chase' });
    world.zombies.push(chaser);
    world.clock.hours = TIME.dusk - 0.001;
    for (let i = 0; i < 30; i++) world.step(1 / 60);
    expect(days).toEqual([]);
    world.zombies = [];
    world.step(1 / 60);
    expect(days).toEqual([1]);
    world.clock.hours = 24 + TIME.dusk - 0.001;
    for (let i = 0; i < 30; i++) world.step(1 / 60);
    expect(days).toEqual([1]);
  });
  it('il posto dice da che ora si riparte', () => {
    const world = new World(1);
    world.clock.hours = 20.5;
    const storage = memory();
    const saves = new LocalSaveRepository(() => storage);
    saves.store(0, serialize(world));
    expect(saves.slots[0]).toMatchObject({ day: 1, hour: 20.5 });
  });
  it('un’orda respinta prima dell’alba non salva', () => {
    const { world, heard } = beforeDawn();
    world.clock.hours -= 3;
    world.horde.active = true;
    world.step(1 / 60);
    expect(world.horde.active).toBe(false);
    expect(heard).toEqual([]);
  });
});
