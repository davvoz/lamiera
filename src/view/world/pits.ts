import type { PitBehavior } from '../../domain/behaviors/pit';
import type { World } from '../../domain/World';
import { PIT_DEPTH } from '../assets/earthModels';

/** Sides numbered like the quarter turns: +x, -y, -x, +y. */
const SIDES = [[1, 0], [0, -1], [-1, 0], [0, 1]] as const;
/** Width of the slope from the edge to the bottom, in tiles. */
const SLOPE = 0.34;

export const isDug = (world: World, x: number, y: number): boolean => world.body.get(x, y)?.def.dug === true;

/** The sides of a trench where it meets solid ground. */
export const bankSides = (world: World, x: number, y: number): number[] => [0, 1, 2, 3].filter((side) => !isDug(world, x + SIDES[side][0], y + SIDES[side][1]));

/** Corners of solid ground between two joined trenches: each is turned from +x +y. */
export const bankCorners = (world: World, x: number, y: number): number[] => [0, 1, 2, 3].filter((turn) => {
  const [a, b] = [SIDES[turn], SIDES[(turn + 3) % 4]];
  return isDug(world, x + a[0], y + a[1]) && isDug(world, x + b[0], y + b[1]) && !isDug(world, x + a[0] + b[0], y + a[1] + b[1]);
});

/** How far below ground whoever stands here is: they go down along the banks, without a jump. */
export function depthAt(world: World, x: number, y: number): number {
  const [tx, ty] = [Math.floor(x), Math.floor(y)];
  if (!world.pitAt(tx, ty)) return 0;
  const [dx, dy] = [x - tx, y - ty];
  const gaps = [1 - dx, dy, dx, 1 - dy];
  const edge = Math.min(SLOPE, ...gaps.filter((_, side) => !world.pitAt(tx + SIDES[side][0], ty + SIDES[side][1]))) / SLOPE;
  return PIT_DEPTH * edge * edge * (3 - 2 * edge);
}

/** Height of the surface of what is inside, or null if the trench is dry. */
export function surfaceLevel({ water, fuel }: PitBehavior): number | null {
  const level = fuel > 0 ? 0.12 + fuel * 0.3 : water;
  return level > 0.03 ? -PIT_DEPTH + 0.05 + level * 0.44 : null;
}
