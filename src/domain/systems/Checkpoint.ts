import type { World } from '../World';

/**
 * The moment you go back to after death: dawn. If the horde is still on, it waits for it to end,
 * otherwise you could keep resuming forever from an instant with no way out.
 */
export class Checkpoint {
  /** Dawn has passed but the end of the horde is awaited. */
  due = false;

  constructor(private readonly world: World) {
    world.events.on('dawn', () => {
      this.due = true;
      if (world.horde.active) world.events.emit('checkpointDelayed', {});
      else this.reach();
    });
    world.events.on('hordeEnd', () => this.reach());
  }

  private reach(): void {
    const { clock, events, player } = this.world;
    if (!this.due || !player.alive) return;
    this.due = false;
    events.emit('checkpoint', { day: clock.day });
  }
}
