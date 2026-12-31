import { DoorBehavior } from '../behaviors/utility';
import type { StructureDef } from '../../config/types';
import type { Point } from '../core/math';
import type { Structure } from '../model/Structure';
import type { World } from '../World';

/** Sides towards which a wall extends, numbered like the quarter turns: +x, -y, -x, +y. */
const SIDES = [[1, 0], [0, -1], [-1, 0], [0, 1]] as const;
export interface Orientation { readonly rot: number; readonly turned: boolean }

/** What a wall piece can join to on a tile, if anything. */
type Joint = (x: number, y: number) => StructureDef | undefined;
interface Neighbour { readonly side: number; readonly def: StructureDef }

function neighboursAt({ x, y }: Point, joint: Joint): Neighbour[] {
  return [0, 1, 2, 3].flatMap((side) => {
    const def = joint(x + SIDES[side][0], y + SIDES[side][1]);
    return def?.joins ? [{ side, def }] : [];
  });
}
const standing = (world: World): Joint => (x, y) => world.body.get(x, y)?.def;
const neighbours = (world: World, { rect }: Structure): number[] => neighboursAt(rect, standing(world)).map(({ side }) => side);
const alongAxis = (rot: number): number[] => [0, 1, 2, 3].filter((side) => side % 2 === rot % 2);

/** The arms of a wall: towards its neighbours, or in a straight line if it is isolated or rotated by hand. */
export function wallSides(world: World, s: Structure): number[] {
  const joined = neighbours(world, s);
  return s.turned || joined.length === 0 ? alongAxis(s.rot) : joined;
}

/** How much an axis looks like the line of the wall: closed on both sides counts most, then full walls count more than other panels. */
function lineScore(joined: readonly Neighbour[], axis: number): number {
  return joined.filter(({ side }) => side % 2 === axis).reduce((sum, { def }) => sum + (def.panel ? 3 : 4), 0);
}

/** The turn of a panel among its neighbours. If neither axis prevails, as in a corner, the one it was given. */
function lineTurn(joined: readonly Neighbour[], rot: number): number {
  const lean = lineScore(joined, 0) - lineScore(joined, 1);
  if (lean === 0) return rot;
  return lean > 0 ? 0 : 1;
}

/** Doors and windows follow the line of the wall, until they are rotated by hand. */
export function panelTurn(world: World, s: Structure): number {
  return s.turned ? s.rot : lineTurn(neighboursAt(s.rect, standing(world)), s.rot);
}

/**
 * How the pieces of a stroke will stand once placed: the preview and the building both ask here.
 * `wanted.turned`: the player rotated the piece in hand. `own`: the structure being moved, which will no longer be where it is.
 */
export function layOrientations(world: World, def: StructureDef, tiles: readonly Point[], wanted: Orientation, own: Structure | null = null): Orientation[] {
  if (!def.panel) return tiles.map(() => ({ rot: wanted.rot, turned: false }));
  const stroke = new Set(tiles.map(({ x, y }) => `${x},${y}`));
  const joint: Joint = (x, y) => {
    if (stroke.has(`${x},${y}`)) return def;
    const there = world.body.get(x, y);
    return there === own ? undefined : there?.def;
  };
  return tiles.map((tile) => {
    const joined = neighboursAt(tile, joint);
    // On its own it has no line to leave: it will follow the walls built around it.
    if (wanted.turned && joined.length > 0) return wanted;
    return { rot: lineTurn(joined, wanted.rot), turned: false };
  });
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
