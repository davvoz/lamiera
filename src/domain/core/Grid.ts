import type { Rect } from './math';

export class Grid<T> {
  private readonly cells: (T | null)[];
  constructor(readonly size: number) { this.cells = new Array<T | null>(size * size).fill(null); }
  inside(x: number, y: number): boolean { return x >= 0 && y >= 0 && x < this.size && y < this.size; }
  get(x: number, y: number): T | null { return this.inside(x, y) ? this.cells[y * this.size + x] : null; }
  fill(area: Rect, value: T | null): void {
    for (let y = area.y; y < area.y + area.h; y++) {
      for (let x = area.x; x < area.x + area.w; x++) if (this.inside(x, y)) this.cells[y * this.size + x] = value;
    }
  }
}

/** True if `test` holds for every tile of the area. */
export function everyTile(area: Rect, test: (x: number, y: number) => boolean): boolean {
  for (let y = area.y; y < area.y + area.h; y++) {
    for (let x = area.x; x < area.x + area.w; x++) if (!test(x, y)) return false;
  }
  return true;
}
