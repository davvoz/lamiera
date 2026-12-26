import { DoorBehavior } from '../behaviors/utility';
import type { Structure } from '../model/Structure';
import type { World } from '../World';

/** Sides towards which a wall extends, numbered like the quarter turns: +x, -y, -x, +y. */
const SIDES = [[1, 0], [0, -1], [-1, 0], [0, 1]] as const;
export interface Orientation { readonly rot: number; readonly turned: boolean }

function neighbours(world: World, { rect }: Structure): number[] {
  return [0, 1, 2, 3].filter((side) => world.body.get(rect.x + SIDES[side][0], rect.y + SIDES[side][1])?.def.joins);
}
const alongAxis = (rot: number): number[] => [0, 1, 2, 3].filter((side) => side % 2 === rot % 2);

/** The arms of a wall: towards its neighbours, or in a straight line if it is isolated or rotated by hand. */
export function wallSides(world: World, s: Structure): number[] {
  const joined = neighbours(world, s);
  return s.turned || joined.length === 0 ? alongAxis(s.rot) : joined;
}

/** Doors and windows follow the line of the wall, until they are rotated by hand. */
export function panelTurn(world: World, s: Structure): number {
  const joined = s.turned ? [] : neighbours(world, s);
  if (joined.length === 0) return s.rot;
  return joined.some((side) => side % 2 === 0) ? 0 : 1;
}

/** The next turn of a wall piece. Skips those that would make no visible difference. */
export function nextOrientation(world: World, s: Structure): Orientation {
  const alone = neighbours(world, s).length === 0;
  if (s.def.panel) {
    // Direction matters only for doors: it decides which side the hinges are on.
    const turns = s.has(DoorBehavior) ? 4 : 2;
    return { rot: (panelTurn(world, s) + 1) % turns, turned: !alone };
  }
  if (alone) return { rot: (s.rot + 1) % 2, turned: false };
  const shapes = [{ turned: false, rot: s.rot, sides: neighbours(world, s) }, ...[0, 1].map((rot) => ({ turned: true, rot, sides: alongAxis(rot) }))];
  const shown = wallSides(world, s).join();
  const current = s.turned ? 1 + (s.rot % 2) : 0;
  const { rot, turned } = [1, 2].map((step) => shapes[(current + step) % 3]).find((shape) => shape.sides.join() !== shown) ?? shapes[0];
  return { rot, turned };
}
