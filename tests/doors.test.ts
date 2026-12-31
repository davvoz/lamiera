import { describe, expect, it } from 'vitest';
import { BuildMode } from '../src/app/BuildMode';
import { Gear } from '../src/domain/model/Gear';
import type { Structure } from '../src/domain/model/Structure';
import { panelTurn } from '../src/domain/systems/orientation';
import { World } from '../src/domain/World';

describe('verso di porte e feritoie', () => {
  /** Rows of letters around (50, 48): # wall, D door, F loophole. Returns the pieces by letter, in reading order. */
  const build = (world: World, rows: readonly string[]): Record<string, Structure[]> => {
    const ids: Record<string, string> = { '#': 'woodwall', D: 'wooddoor', F: 'loophole' };
    const pieces = rows.flatMap((row, y) => [...row].flatMap((letter, x): [string, Structure][] => (ids[letter] ? [[letter, world.addStructure(ids[letter], 50 + x, 48 + y, 0)]] : [])));
    return Object.fromEntries(Object.keys(ids).map((id) => [id, pieces.filter(([letter]) => letter === id).map(([, s]) => s)]));
  };
  it.each([
    ['due porte parallele in due muri verticali', ['##', 'DD', '##'], [1, 1]],
    ['due porte parallele in due muri orizzontali', ['#D#', '#D#'], [0, 0]],
    ['tre muri verticali affiancati', ['###', 'DDD', '###'], [1, 1, 1]],
    ['una porta doppia', ['#DD#'], [0, 0]],
    ['una porta doppia verticale', ['#', 'D', 'D', '#'], [1, 1]],
    ['un divisorio contro la porta di un muro verticale', ['#.', 'D#', '#.'], [1]],
    ['porte parallele con un muro da un lato solo', ['##', 'DD'], [1, 1]],
  ])('le porte seguono il loro muro: %s', (_, rows, turns) => {
    const world = new World(1);
    expect(build(world, rows).D.map((door) => panelTurn(world, door))).toEqual(turns);
  });
  it('un divisorio dietro una fila di feritoie non le gira', () => {
    const world = new World(1);
    expect(build(world, ['FFF', '.#.']).F.map((slit) => panelTurn(world, slit))).toEqual([0, 0, 0]);
  });
  it('l’anteprima di una porta mostra il verso che avrà; R lo cambia e resta', () => {
    const world = new World(1);
    Object.assign(world.player, { x: 48.5, y: 49.5 });
    world.player.gears.push(new Gear('melee', ['hammer', 'stick', 'none']));
    world.player.bag.add('wood', 40);
    world.player.bag.add('nails', 40);
    build(world, ['##', '..', '##']);
    const mode = new BuildMode();
    const at = (x: number, y: number, mouse = { clicked: false, released: false }): void => { const cursor = { x: x + 0.5, y: y + 0.5 }; mode.update(world, { cursor, pressed: cursor, seen: null }, mouse, true); };
    const placed = { clicked: true, released: true };
    mode.active = true;
    mode.choose('wooddoor');
    at(50, 49);
    expect(mode.spots[0]).toMatchObject({ ok: true, rot: 1 });
    at(50, 49, placed);
    at(51, 49);
    mode.act('rotate');
    at(51, 49);
    expect(mode.spots[0].rot).toBe(2);
    at(51, 49, placed);
    const doors = [50, 51].map((x) => world.body.get(x, 49)!);
    expect(doors.map((door) => [panelTurn(world, door), door.turned])).toEqual([[1, false], [2, true]]);
    // Lifted, it still follows the walls.
    mode.cancel();
    mode.focus(doors[0]);
    mode.act('relocate');
    at(50, 49);
    at(50, 49);
    expect([mode.carried, mode.spots[0].rot]).toEqual([doors[0], 1]);
  });
});
