/** Steps to the eight surrounding tiles: offset and length. */
export const NEIGHBOURS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [-1, 1, 1.42], [1, -1, 1.42], [-1, -1, 1.42]] as const;

/** Binary min-heap over tile indices. It runs thousands of times per search: no temporary objects. */
export class TileHeap {
  private readonly keys: number[] = [];
  private readonly tiles: number[] = [];
  get empty(): boolean { return this.keys.length === 0; }
  /** The smallest key: the one of the tile `pop` is about to return. */
  get lowest(): number { return this.keys[0]; }

  push(key: number, tile: number): void {
    const { keys, tiles } = this;
    let i = keys.length;
    keys.push(key);
    tiles.push(tile);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (keys[parent] <= key) break;
      keys[i] = keys[parent];
      tiles[i] = tiles[parent];
      i = parent;
    }
    keys[i] = key;
    tiles[i] = tile;
  }

  /** Removes the tile with the smallest key. */
  pop(): number {
    const top = this.tiles[0];
    const key = this.keys.pop();
    const tile = this.tiles.pop();
    if (key !== undefined && tile !== undefined && this.keys.length > 0) this.sink(key, tile);
    return top;
  }

  /** Puts an entry in the place left free at the top, then moves it down to where it belongs. */
  private sink(key: number, tile: number): void {
    const { keys, tiles } = this;
    const n = keys.length;
    let i = 0;
    for (;;) {
      let child = i * 2 + 1;
      if (child + 1 < n && keys[child + 1] < keys[child]) child += 1;
      if (child >= n || keys[child] >= key) break;
      keys[i] = keys[child];
      tiles[i] = tiles[child];
      i = child;
    }
    keys[i] = key;
    tiles[i] = tile;
  }
}
