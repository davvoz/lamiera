import { TIME } from '../../config/balance';
import { clamp } from '../core/math';
import type { World } from '../World';

/** Il giorno, contando da 1, dopo tante ore di partita. */
export const dayOf = (hours: number): number => Math.floor(hours / 24) + 1;

export class Clock {
  /** Ore trascorse dalla mezzanotte del giorno 1. */
  hours: number = TIME.startHour;
  get day(): number { return dayOf(this.hours); }
  get hour(): number { return this.hours % 24; }
  get isNight(): boolean { return this.hour >= TIME.dusk || this.hour < TIME.dawn; }
  /** 0 di notte, 1 a mezzogiorno. */
  get daylight(): number { return clamp(Math.sin(((this.hour - TIME.dawn) / (TIME.dusk - TIME.dawn)) * Math.PI) * 1.6, 0, 1); }

  update(world: World, dt: number): void {
    const before = this.hour;
    this.hours += (dt * 24) / TIME.daySeconds;
    if (before < TIME.dawn && this.hour >= TIME.dawn) world.events.emit('dawn', { day: this.day });
    if (before < TIME.dusk && this.hour >= TIME.dusk) world.events.emit('dusk', { day: this.day });
  }
}
