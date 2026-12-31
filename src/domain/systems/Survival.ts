import { MORALE, TIME, VITALS } from '../../config/balance';
import type { VitalId } from '../../config/types';
import { dist } from '../core/math';
import type { World } from '../World';
import { inspectShelter, type Shelter } from './shelter';

/** Needs of body and mind. */
export class Survival {
  shelter: Shelter = { enclosed: false, roofed: false, beauty: 0 };
  private timer = 0;

  update(world: World, dt: number): void {
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0.8;
      this.shelter = inspectShelter(world);
    }
    const { player } = world;
    const { vitals } = player;
    const asleep = player.task?.kind === 'sleep';
    player.change('hunger', -VITALS.drain.hunger * dt * (asleep ? 0.45 : 1));
    player.change('thirst', -VITALS.drain.thirst * dt * (asleep ? 0.45 : 1));
    if (!asleep) player.change('energy', -VITALS.drain.energy * dt);
    if (!asleep && player.task?.kind !== 'activity') player.change('morale', -this.moraleLoss(world) * dt);
    const empty = (['hunger', 'thirst', 'energy'] as VitalId[]).filter((id) => vitals[id] <= 0);
    if (empty.length > 0) player.change('health', -VITALS.starvingDamage * empty.length * dt);
    else if (vitals.hunger > VITALS.regenThreshold && vitals.thirst > VITALS.regenThreshold) player.change('health', VITALS.regen * dt * (asleep ? 2 : 1));
    this.recoverNovelty(world, dt);
    world.checkDeath(empty[0]);
  }

  private moraleLoss(world: World): number {
    const { enclosed, roofed, beauty } = this.shelter;
    const lit = this.nearLight(world);
    let loss: number = VITALS.drain.morale;
    if (world.clock.isNight && !lit) loss += MORALE.darkness;
    if (world.weather.state === 'rain' && !world.roofed(world.player)) loss += MORALE.rainOutside;
    if (enclosed && roofed) loss *= MORALE.shelterFactor;
    return loss / (1 + beauty * MORALE.beautyFactor);
  }

  private nearLight(world: World): boolean {
    for (const s of world.structures.values()) {
      if (s.def.behaviors?.some((b) => b.kind === 'light') && s.active && dist(s, world.player) < 8) return true;
    }
    return world.player.torch;
  }

  private recoverNovelty(world: World, dt: number): void {
    const { novelty } = world.player;
    const gain = (MORALE.noveltyPerDay * dt) / TIME.daySeconds;
    Object.keys(novelty).forEach((id) => { novelty[id] = Math.min(1, novelty[id] + gain); });
  }
}
