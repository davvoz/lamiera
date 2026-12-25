/** Passi verso le otto caselle attorno: spostamento e lunghezza. */
export const NEIGHBOURS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [-1, 1, 1.42], [1, -1, 1.42], [-1, -1, 1.42]] as const;

/** Heap binario minimo su indici di casella. */
export class TileHeap {
  private readonly keys: number[] = [];
  private readonly tiles: number[] = [];
  get empty(): boolean { return this.keys.length === 0; }
  push(key: number, tile: number): void {
    let i = this.keys.length;
    this.keys.push(key);
    this.tiles.push(tile);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.keys[parent] <= key) break;
      this.swap(i, parent);
      i = parent;
    }
  }
  pop(): [number, number] {
    const top: [number, number] = [this.keys[0], this.tiles[0]];
    this.swap(0, this.keys.length - 1);
    this.keys.pop();
    this.tiles.pop();
    this.sink();
    return top;
  }
  private sink(): void {
    const n = this.keys.length;
    let i = 0;
    for (;;) {
      const left = i * 2 + 1;
      const right = left + 1;
      let small = i;
      if (left < n && this.keys[left] < this.keys[small]) small = left;
      if (right < n && this.keys[right] < this.keys[small]) small = right;
      if (small === i) return;
      this.swap(i, small);
      i = small;
    }
  }
  private swap(a: number, b: number): void {
    [this.keys[a], this.keys[b]] = [this.keys[b], this.keys[a]];
    [this.tiles[a], this.tiles[b]] = [this.tiles[b], this.tiles[a]];
  }
}
