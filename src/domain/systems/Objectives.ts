import { OBJECTIVES } from '../../config/objectives';
import type { ObjectiveDef } from '../../config/types';
import { StorageBehavior } from '../behaviors/utility';
import type { GameEvents } from '../events';
import type { World } from '../World';
import { type Occurrence, tally } from './goals';

/** Guides the player one step at a time, without preventing them from doing anything else. */
export class Objectives {
  index = 0;
  progress = 0;
  constructor(private readonly world: World) {
    [...new Set(OBJECTIVES.map((o) => o.on))].forEach((type) => {
      world.events.on(type as keyof GameEvents, (payload) => this.observe(type, payload as Occurrence));
    });
  }
  get current(): ObjectiveDef | null { return OBJECTIVES[this.index] ?? null; }

  private observe(type: string, payload: Occurrence): void {
    const goal = this.current;
    const amount = goal ? tally(goal, type, payload) : 0;
    if (!goal || amount === 0) return;
    this.progress += amount;
    if (this.progress >= goal.count) this.advance(goal);
  }

  private advance(done: ObjectiveDef): void {
    this.index += 1;
    this.world.player.change('morale', 3);
    this.world.events.emit('objective', { id: done.id });
    this.skipFulfilled();
  }

  /** A goal already reached counts: nobody is asked to do things over. */
  private skipFulfilled(): void {
    const goal = this.current;
    this.progress = goal ? this.alreadyDone(goal) : 0;
    if (goal && this.progress >= goal.count) this.advance(goal);
  }

  private alreadyDone(goal: ObjectiveDef): number {
    const { player, structures, clock } = this.world;
    switch (goal.on) {
      case 'gain': return player.bag.count(goal.match ?? '');
      case 'placed': return [...structures.values()].filter((s) => !s.wild && s.defId === goal.match).length;
      case 'assembled': {
        const owned = [player.gears, ...[...structures.values()].map((s) => s.find(StorageBehavior)?.gears ?? [])].flat();
        return owned.filter((g) => g.core === goal.match || g.blueprint === goal.match).length;
      }
      case 'zombieDied': return goal.match ? 0 : player.kills;
      case 'dawn': return clock.day;
      default: return 0;
    }
  }
}
