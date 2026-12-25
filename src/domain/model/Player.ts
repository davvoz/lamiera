import { MORALE, PLAYER, VITALS } from '../../config/balance';
import { START_ITEMS } from '../../config/items';
import type { VitalChange, VitalId } from '../../config/types';
import { clamp, type Point } from '../core/math';
import type { Gear } from './Gear';
import { Inventory } from './Inventory';
import type { ResourceNode } from './ResourceNode';
import type { Structure } from './Structure';

export interface Intent {
  moveX: number; moveY: number;
  /** Direzione dal personaggio al cursore, o al bersaglio ordinato: conta solo quando si colpisce. */
  aimX: number; aimY: number;
  /** Punto del mondo sotto il cursore, se c'è. */
  cursor: Point | null;
  attack: boolean; sprint: boolean; /** Ciò che si è ordinato di abbattere, anche se ha altro accanto. */ focus: ResourceNode | null; /** Il mouse sta sulle voci dell'oggetto vicino: non se ne cambia un altro sotto. */ keepTarget: boolean;
}
export interface PlayerTask {
  readonly kind: 'search' | 'activity' | 'sleep';
  readonly id: string;
  readonly total: number;
  readonly structure?: Structure;
  elapsed: number;
  /** Chiamata una volta, a fine lavoro. */
  readonly done: () => void;
  readonly tick?: (dt: number) => void;
}

export class Player {
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  facing = Math.PI / 2;
  alive = true;
  torch = false;
  readonly vitals: Record<VitalId, number> = { ...VITALS.start };
  readonly bag = new Inventory(PLAYER.carry, START_ITEMS);
  readonly gears: Gear[] = [];
  equipped = -1;
  task: PlayerTask | null = null;
  /** Avanzamento del colpo, 0..1. Fuori dall'attacco vale 1. */
  swing = 1;
  cooldown = 0;
  /** Secondi per cui resta rivolto al bersaglio dopo un colpo. */
  guard = 0;
  dodge = 0;
  /** Direzione della schivata in corso, fissata alla partenza. */
  dodgeAngle = 0;
  dodgeCooldown = 0;
  hurt = 0;
  kills = 0;
  readonly novelty: Record<string, number> = {};
  readonly intent: Intent = { moveX: 0, moveY: 0, aimX: 0, aimY: 1, cursor: null, attack: false, sprint: false, focus: null, keepTarget: false };

  get gear(): Gear | null { return this.gears[this.equipped] ?? null; }
  get overweight(): boolean { return this.bag.weight > PLAYER.carry; }
  get aiming(): boolean { return this.intent.attack || this.guard > 0; }
  get aimAngle(): number { return Math.atan2(this.intent.aimY, this.intent.aimX); }
  get moving(): boolean { return Math.hypot(this.vx, this.vy) > 0.25; }
  get tier(): (typeof MORALE.tiers)[number] { return MORALE.tiers.find((tier) => this.vitals.morale >= tier.min) ?? MORALE.tiers[3]; }
  get hasHammer(): boolean { return this.gears.some((gear) => gear.stats.build > 0); }

  change(id: VitalId, amount: number): void { this.vitals[id] = clamp(this.vitals[id] + amount, 0, VITALS.max); }
  apply(change: VitalChange): void { (Object.keys(change) as VitalId[]).forEach((id) => this.change(id, change[id] ?? 0)); }
  equip(index: number): void { this.equipped = this.equipped === index || index >= this.gears.length ? -1 : index; }
  /** Prende un attrezzo; se ha le mani vuote lo impugna. */
  receive(gear: Gear): void {
    this.gears.push(gear);
    if (this.equipped < 0) this.equipped = this.gears.length - 1;
  }
  /** Si separa da un attrezzo: quello in mano resta in mano, a meno che sia proprio lui. */
  drop(gear: Gear): boolean {
    const index = this.gears.indexOf(gear);
    if (index === -1) return false;
    const inHand = this.gear;
    this.gears.splice(index, 1);
    this.equipped = inHand ? this.gears.indexOf(inHand) : -1;
    return true;
  }
  noveltyOf(id: string): number { return this.novelty[id] ?? 1; }
}
