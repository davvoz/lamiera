import { OBJECTIVES } from '../../config/objectives';
import type { ObjectiveDef } from '../../config/types';
import { StorageBehavior } from '../behaviors/utility';
import type { GameEvents } from '../events';
import type { World } from '../World';

/** Guida il giocatore un passo alla volta, senza impedirgli di fare altro. */
export class Objectives {
  index = 0;
  progress = 0;
  constructor(private readonly world: World) {
    [...new Set(OBJECTIVES.map((o) => o.on))].forEach((type) => {
      world.events.on(type as keyof GameEvents, (payload) => this.observe(type, payload as { id?: string; qty?: number; blueprint?: string }));
    });
  }
  get current(): ObjectiveDef | null { return OBJECTIVES[this.index] ?? null; }

  private observe(type: string, payload: { id?: string; qty?: number; blueprint?: string }): void {
    const goal = this.current;
    if (goal?.on !== type || (goal.match && goal.match !== payload.id && goal.match !== payload.blueprint)) return;
    this.progress += type === 'gain' ? payload.qty ?? 1 : 1;
    if (this.progress >= goal.count) this.advance(goal);
  }

  private advance(done: ObjectiveDef): void {
    this.index += 1;
    this.world.player.change('morale', 3);
    this.world.events.emit('objective', { id: done.id });
    this.skipFulfilled();
  }

  /** Un obiettivo già raggiunto conta: non si chiede di rifare le cose. */
  private skipFulfilled(): void {
    const goal = this.current;
    if (!goal) return;
    this.progress = this.alreadyDone(goal);
    if (this.progress >= goal.count) this.advance(goal);
  }

  private alreadyDone(goal: ObjectiveDef): number {
    const { player, structures } = this.world;
    if (goal.on === 'gain') return player.bag.count(goal.match ?? '');
    if (goal.on === 'placed') return [...structures.values()].filter((s) => !s.wild && s.defId === goal.match).length;
    const owned = [player.gears, ...[...structures.values()].map((s) => s.find(StorageBehavior)?.gears ?? [])].flat();
    if (goal.on === 'assembled') return owned.filter((g) => g.core === goal.match || g.blueprint === goal.match).length;
    return 0;
  }
}
