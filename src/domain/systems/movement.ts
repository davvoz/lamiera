import type { Point } from '../core/math';

type Blocked = (x: number, y: number) => boolean;

/** Moves a circle and pushes it out of solid tiles, sliding along the walls. */
export function moveCircle(body: Point, dx: number, dy: number, radius: number, blocked: Blocked): void {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.2));
  for (let i = 0; i < steps; i++) {
    body.x += dx / steps;
    body.y += dy / steps;
    pushOut(body, radius, blocked);
  }
}

function pushOut(body: Point, radius: number, blocked: Blocked): void {
  const tx = Math.floor(body.x);
  const ty = Math.floor(body.y);
  // Sides first, then corners: this way you do not snag between two aligned walls.
  for (const [ox, oy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    if (blocked(tx + ox, ty + oy)) separate(body, radius, tx + ox, ty + oy);
  }
}

function separate(body: Point, radius: number, x: number, y: number): void {
  const nearX = Math.min(Math.max(body.x, x), x + 1);
  const nearY = Math.min(Math.max(body.y, y), y + 1);
  const dx = body.x - nearX;
  const dy = body.y - nearY;
  const d = Math.hypot(dx, dy);
  if (d >= radius) return;
  if (d > 1e-5) {
    body.x = nearX + (dx / d) * radius;
    body.y = nearY + (dy / d) * radius;
    return;
  }
  // The center is inside the tile: it leaves by the nearest side.
  const exits = [[x - radius, body.y], [x + 1 + radius, body.y], [body.x, y - radius], [body.x, y + 1 + radius]];
  exits.sort((a, b) => Math.hypot(a[0] - body.x, a[1] - body.y) - Math.hypot(b[0] - body.x, b[1] - body.y));
  [body.x, body.y] = exits[0];
}
