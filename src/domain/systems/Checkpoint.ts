import type { World } from '../World';

/** The day with one checkpoint more: its dawn is over before the game begins, and dying would undo everything. */
const FIRST_DAY = 1;

/**
 * The moment you go back to after death: dawn, and the first dusk too. With a horde on, or the dead at your heels at dusk,
 * it waits: otherwise you could keep resuming forever from an instant with no way out.
 */
export class Checkpoint {
  /** The moment has come but the danger must pass first. */
  due = false;

  constructor(private readonly world: World) {
    world.events.on('dawn', () => {
      this.due = true;
      if (world.horde.active) world.events.emit('checkpointDelayed', {});
      else this.reach();
    });
    world.events.on('dusk', ({ day }) => { this.due ||= day === FIRST_DAY; });
    world.events.on('hordeEnd', () => this.reach());
  }

  update(): void { if (this.due && !this.world.threatNear()) this.reach(); }

  private reach(): void {
    const { clock, events, player } = this.world;
    if (!this.due || !player.alive) return;
    this.due = false;
    events.emit('checkpoint', { day: clock.day });
  }
}
