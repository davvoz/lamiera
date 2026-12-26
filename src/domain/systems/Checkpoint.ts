import type { World } from '../World';

/**
 * Il momento a cui si torna dopo la morte: l'alba. Se l'orda è ancora in corso si aspetta che finisca,
 * altrimenti si potrebbe riprendere all'infinito da un istante senza scampo.
 */
export class Checkpoint {
  /** L'alba è passata ma si aspetta la fine dell'orda. */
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
