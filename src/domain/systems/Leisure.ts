import { MORALE, TIME } from '../../config/balance';
import type { ActivityBehavior, BedBehavior } from '../behaviors/utility';
import type { World } from '../World';

/** Svago e sonno. La varietà paga: ripetere sempre lo stesso passatempo annoia. */
export class Leisure {
  constructor(private readonly world: World) {}

  start(activity: ActivityBehavior): void {
    const { world } = this;
    const { config, owner } = activity;
    if (config.minigame) { world.events.emit('openMinigame', { id: config.minigame, structure: owner }); return; }
    const gain = this.worth(config.id, config.gain);
    world.player.task = {
      kind: 'activity', id: config.id, total: config.seconds, structure: owner, elapsed: 0,
      tick: (dt) => {
        world.player.change('morale', (gain * dt) / config.seconds);
        if (config.noise > 0) world.noise.sustain(owner, config.noise);
      },
      done: () => { world.player.apply(config.effects ?? {}); this.finish(config.id, gain); },
    };
    world.events.emit('activityStart', { id: config.id, structure: owner });
  }

  /** Chiusura di un minigioco: `score` va da 0 a 1. */
  finishMinigame(activity: ActivityBehavior, score: number): void {
    const gain = this.worth(activity.config.id, activity.config.gain) * (0.35 + 0.65 * Math.min(1, score));
    this.world.player.change('morale', gain);
    this.finish(activity.config.id, gain);
  }

  worth(id: string, gain: number): number { return gain * Math.max(MORALE.noveltyFloor, this.world.player.noveltyOf(id)); }

  private finish(id: string, gain: number): void {
    const { player, events } = this.world;
    player.novelty[id] = Math.max(0, player.noveltyOf(id) - MORALE.noveltyLoss);
    events.emit('activityDone', { id, gain: Math.round(gain) });
  }

  sleep(bed: BedBehavior): void {
    const { world } = this;
    world.player.task = {
      kind: 'sleep', id: 'sleep', total: Infinity, structure: bed.owner, elapsed: 0, done: () => undefined,
      tick: (dt) => {
        const { enclosed, roofed } = world.survival.shelter;
        world.player.change('energy', bed.config.rate * dt * (enclosed && roofed ? 1.25 : 1));
        if (enclosed) world.player.change('morale', 0.05 * dt);
        if (world.player.vitals.energy >= 100 || world.threatNear()) world.cancelTask();
      },
    };
  }

  /** Passi di simulazione per fotogramma: nel sonno il tempo corre. */
  get timeScale(): number { return this.world.player.task?.kind === 'sleep' ? TIME.sleepSpeed : 1; }
}
