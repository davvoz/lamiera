import { MORALE } from '../../config/balance';
import { dist } from '../core/math';
import type { World } from '../World';

export interface Shelter { enclosed: boolean; roofed: boolean; beauty: number }
const MAX_ROOM = 220;

/** Allaga dalla casella del giocatore: se i muri tengono, è una stanza. */
export function inspectShelter(world: World): Shelter {
  const start: [number, number] = [Math.floor(world.player.x), Math.floor(world.player.y)];
  const queue = [start];
  const seen = new Set([start.join()]);
  let covered = 0;
  for (const [x, y] of queue) {
    if (queue.length > MAX_ROOM) break;
    if (world.roof.get(x, y)) covered += 1;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as [number, number][]) {
      const key = `${nx},${ny}`;
      if (seen.has(key) || world.body.get(nx, ny)?.def.seals) continue;
      seen.add(key);
      queue.push([nx, ny]);
    }
  }
  return { enclosed: queue.length <= MAX_ROOM, roofed: covered / queue.length > 0.6, beauty: beautyAround(world) };
}

function beautyAround(world: World): number {
  let total = 0;
  for (const s of world.structures.values()) {
    if (!s.wild && s.def.beauty && dist(s, world.player) < MORALE.beautyRadius) total += s.def.beauty * (s.def.watts && !s.powered ? 0.3 : 1);
  }
  return Math.min(40, total);
}
