import { AUTO_QUALITY as AUTO, QUALITIES, type QualityId } from '../config/graphics';

/**
 * Looks for the richest level at which the game stays smooth. It only ever goes down, so as not to swing back and forth;
 * it goes back up just once, if lowering turned out to be useless: then something else limits the frames, such as a battery saver.
 */
export class AutoQuality {
  private settling: number = AUTO.settle;
  private time = 0;
  private frames = 0;
  private slowWindows = 0;
  /** Frames per second before the last step down, until its effect is measured. */
  private before: number | null = null;
  /** The level from which the steps down have not helped so far. */
  private origin: QualityId | null = null;
  private finished = false;

  constructor(private current: QualityId) {}

  get level(): QualityId { return this.current; }

  /** Counts a frame that took `elapsed` seconds; true if the level has changed. */
  frame(elapsed: number): boolean {
    if (this.finished) return false;
    if (elapsed > AUTO.gap) { this.restart(); return false; }
    if (this.settling > 0) { this.settling -= elapsed; return false; }
    this.time += elapsed;
    this.frames += 1;
    if (this.time < AUTO.window) return false;
    const rate = this.frames / this.time;
    [this.time, this.frames] = [0, 0];
    return this.judge(rate);
  }

  private judge(rate: number): boolean {
    if (this.before !== null) {
      if (rate >= this.before * AUTO.gain) this.origin = null;
      this.before = null;
    }
    this.slowWindows = rate < AUTO.smooth ? this.slowWindows + 1 : 0;
    if (this.slowWindows < AUTO.patience && rate >= AUTO.awful) return false;
    return this.lower(rate);
  }

  private lower(rate: number): boolean {
    const index = QUALITIES.indexOf(this.current);
    if (index === 0) {
      this.finished = true;
      if (this.origin === null) return false;
      this.current = this.origin;
      return true;
    }
    this.origin ??= this.current;
    this.before = rate;
    this.current = QUALITIES[index - 1];
    this.restart();
    return true;
  }

  private restart(): void {
    [this.settling, this.time, this.frames, this.slowWindows] = [AUTO.settle, 0, 0, 0];
  }
}
