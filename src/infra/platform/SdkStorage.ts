import { compressToBase64, decompressFromBase64 } from 'lz-string';
import type { KeyValueStore } from './Platform';

/** CrazyGames wants its Data Module called no more often than this. */
export const WRITE_GAP_MS = 30_000;

/**
 * CrazyGames' Data Module, the only place where saves live on their site.
 * Each key is read once; then the game works on a copy in memory, and the
 * changes go out together, at most every `WRITE_GAP_MS` and on `flush`.
 * Texts travel compressed: three games must fit in 1 MB.
 */
export class SdkStorage implements KeyValueStore {
  onFailure: () => void = () => undefined;
  private readonly values = new Map<string, string | null>();
  private readonly dirty = new Set<string>();
  /** Keys that could not be read: writing them might cover a good save. */
  private readonly unreadable = new Set<string>();
  private lastWrite = -Infinity;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly data: KeyValueStore, private readonly now: () => number = () => performance.now()) {}

  getItem(key: string): string | null {
    const known = this.values.get(key);
    if (known !== undefined) return known;
    const value = this.read(key);
    this.values.set(key, value);
    return value;
  }
  setItem(key: string, value: string): void { this.change(key, value); }
  removeItem(key: string): void { this.change(key, null); }

  flush(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    if (this.dirty.size === 0) return;
    this.lastWrite = this.now();
    const failed = [...this.dirty].filter((key) => !this.write(key));
    this.dirty.clear();
    // They are tried again with the next change, together with everything else.
    failed.forEach((key) => this.dirty.add(key));
    if (failed.length > 0) this.onFailure();
  }

  private change(key: string, value: string | null): void {
    // A key never read must be read first, to know whether it can be written.
    const before = this.getItem(key);
    if (this.unreadable.has(key)) throw new Error(`"${key}" was not readable: left as it is`);
    if (before === value) return;
    this.values.set(key, value);
    this.dirty.add(key);
    this.plan();
  }

  private plan(): void {
    if (this.timer !== null) return;
    const wait = Math.max(0, this.lastWrite + WRITE_GAP_MS - this.now());
    // Even without a wait, changes made one after the other leave together.
    this.timer = setTimeout(() => this.flush(), wait);
  }

  private read(key: string): string | null {
    try {
      const stored = this.data.getItem(key);
      return stored === null || stored === undefined ? null : decompressFromBase64(stored);
    } catch (error) {
      this.unreadable.add(key);
      console.error('CrazyGames Data Module: lettura non riuscita, i progressi non si salvano', error);
      return null;
    }
  }

  private write(key: string): boolean {
    const value = this.values.get(key) ?? null;
    try {
      if (value === null) this.data.removeItem(key);
      else this.data.setItem(key, compressToBase64(value));
      return true;
    } catch (error) {
      console.error('CrazyGames Data Module: scrittura non riuscita', error);
      return false;
    }
  }
}
