import { PLAYER, WORLD } from '../../config/balance';
import { dist, distToRect, type Point, type Rect } from '../core/math';
import { NEIGHBOURS, TileHeap } from '../core/TileHeap';
import type { World } from '../World';
import { moveCircle } from './movement';

/** The waypoints to follow, and whether they really lead where intended or only to the nearest point. */
export interface Route { readonly steps: Point[]; readonly arrives: boolean }

const { size } = WORLD;
/** Barbed wire can be crossed, but it is better to go around it. */
const SLOW_COST = 4;
/** A burning trench is crossed only if there is no other way. */
const FIRE_COST = 40;
/** Just under the real radius: someone brushing against a wall must not look stuck. */
const HALF_WIDTH = PLAYER.radius - 0.01;

const centre = (tile: number): Point => ({ x: (tile % size) + 0.5, y: Math.floor(tile / size) + 0.5 });
const tileOf = (p: Point): number => Math.floor(p.y) * size + Math.floor(p.x);

/** Shortest route to within `near` tiles of `goal`, going around whatever blocks the player. */
export function findRoute(world: World, from: Point, goal: Rect, near: number): Route {
  const start = tileOf(from);
  const { end, arrives, parents } = search(world, start, goal, near);
  const steps: Point[] = [centre(end)];
  for (let tile = parents[end]; tile >= 0 && tile !== start; tile = parents[tile]) steps.unshift(centre(tile));
  return { steps: straighten(world, from, steps), arrives };
}

/** Route to an exact point; if it is occupied, to right beside it. */
export function routeTo(world: World, from: Point, target: Point): Route {
  const tile: Rect = { x: Math.floor(target.x), y: Math.floor(target.y), w: 1, h: 1 };
  if (world.blocksPlayer(tile.x, tile.y)) return findRoute(world, from, tile, 1);
  const route = findRoute(world, from, tile, 0);
  if (!route.arrives) return route;
  // Too close to a wall the body does not fit: aim for where it can really stop.
  const spot = { ...target };
  moveCircle(spot, 0, 0, PLAYER.radius, (x, y) => world.blocksPlayer(x, y));
  return { steps: straighten(world, from, [...route.steps.slice(0, -1), spot]), arrives: true };
}

function search(world: World, start: number, goal: Rect, near: number): { end: number; arrives: boolean; parents: Int32Array } {
  const costs = new Float64Array(size * size).fill(Infinity);
  const parents = new Int32Array(size * size).fill(-1);
  const left = (tile: number): number => Math.max(0, distToRect(centre(tile), goal) - near);
  const heap = new TileHeap();
  let end = start;
  costs[start] = 0;
  heap.push(left(start), start);
  while (!heap.empty) {
    const key = heap.lowest;
    const tile = heap.pop();
    if (key > costs[tile] + left(tile)) continue;
    if (left(tile) < left(end)) end = tile;
    if (left(end) === 0) return { end, arrives: true, parents };
    for (const [next, length] of exits(world, tile)) {
      const total = costs[tile] + length;
      if (total >= costs[next]) continue;
      costs[next] = total;
      parents[next] = tile;
      heap.push(total + left(next), next);
    }
  }
  return { end, arrives: false, parents };
}

/** Tiles reachable in one step; diagonal moves do not cut corners. */
function exits(world: World, tile: number): [number, number][] {
  const x = tile % size;
  const y = Math.floor(tile / size);
  return NEIGHBOURS
    .filter(([dx, dy]) => !world.blocksPlayer(x + dx, y + dy) && !world.blocksPlayer(x + dx, y) && !world.blocksPlayer(x, y + dy))
    .map(([dx, dy, length]) => [tile + dy * size + dx, length * footing(world, x + dx, y + dy)]);
}

function footing(world: World, x: number, y: number): number {
  if (world.pitAt(x, y)?.burning) return FIRE_COST;
  return world.slowsPlayer(x, y) ? SLOW_COST : 1;
}

/** Removes useless waypoints: walk straight as long as the way is clear. */
function straighten(world: World, from: Point, steps: readonly Point[]): Point[] {
  const kept: Point[] = [];
  let anchor = from;
  steps.forEach((step, i) => {
    const next = steps[i + 1];
    if (next && isClear(world, anchor, next)) return;
    kept.push(step);
    anchor = step;
  });
  return kept;
}

function isClear(world: World, a: Point, b: Point): boolean {
  const samples = Math.ceil(dist(a, b) / 0.2);
  for (let i = 0; i <= samples; i++) {
    const share = samples === 0 ? 0 : i / samples;
    if (!fits(world, a.x + (b.x - a.x) * share, a.y + (b.y - a.y) * share)) return false;
  }
  return true;
}

function fits(world: World, x: number, y: number): boolean {
  return [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([sx, sy]) => {
    const [tx, ty] = [Math.floor(x + sx * HALF_WIDTH), Math.floor(y + sy * HALF_WIDTH)];
    return !world.blocksPlayer(tx, ty) && !world.slowsPlayer(tx, ty);
  });
}

/** Nothing stops a shot between the two points. */
export function canShoot(world: World, from: Point, to: Point): boolean {
  const samples = Math.ceil(dist(from, to) / 0.25);
  for (let i = 1; i < samples; i++) {
    const share = i / samples;
    if (world.stopsShots(Math.floor(from.x + (to.x - from.x) * share), Math.floor(from.y + (to.y - from.y) * share))) return false;
  }
  return true;
}
