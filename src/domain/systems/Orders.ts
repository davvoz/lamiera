import { FISTS, ORDERS, PLAYER } from '../../config/balance';
import { clamp, dist, distToRect, type Point, type Rect, rectCenter } from '../core/math';
import type { Gear } from '../model/Gear';
import { ResourceNode } from '../model/ResourceNode';
import type { Structure } from '../model/Structure';
import type { Zombie } from '../model/Zombie';
import type { World } from '../World';
import { canShoot, findRoute, type Route, routeTo } from './route';

export type Thing = ResourceNode | Structure;
/** `run`: ci va di corsa. */
export type Order = { readonly run: boolean } & (
  | { readonly kind: 'walk'; readonly target: Point }
  | { readonly kind: 'use'; readonly target: Thing }
  | { readonly kind: 'harvest'; readonly target: ResourceNode }
  | { readonly kind: 'attack'; readonly target: Zombie }
);

const NOWHERE: Route = { steps: [], arrives: true };

/**
 * Esegue ciò che il giocatore ha ordinato con un clic: va da solo sul posto e fa quel che c'è da fare.
 * Scrive le stesse intenzioni dei tasti, quindi movimento e combattimento non sanno chi comanda.
 */
export class Orders {
  current: Order | null = null;
  private route = NOWHERE;
  /** Secondi dall'ultimo calcolo della strada, e dov'era allora la meta. */
  private age = Infinity;
  private planned: Point = { x: 0, y: 0 };

  constructor(private readonly world: World) {}

  walk(target: Point, run = false): void {
    // Col pulsante tenuto la meta segue il cursore: la strada già trovata vale finché non la si ricalcola.
    if (this.current?.kind === 'walk') this.current = { kind: 'walk', target, run };
    else this.begin({ kind: 'walk', target, run });
  }

  /** Usa, perquisisce, raccoglie o abbatte: ciò che ha senso con questa cosa. Falso se non c'è niente da farci. */
  use(target: Thing, run = false): boolean {
    if (this.world.interaction.promptsOf(target).length > 0) this.begin({ kind: 'use', target, run });
    else if (target instanceof ResourceNode) this.harvest(target, run);
    else return false;
    return true;
  }

  attack(target: Zombie, run = false): void { this.begin({ kind: 'attack', target, run }); }

  cancel(): void {
    if (!this.current) return;
    this.current = null;
    Object.assign(this.world.player.intent, { moveX: 0, moveY: 0, attack: false, sprint: false, focus: null });
  }

  update(dt: number): void {
    const { current, world: { player } } = this;
    if (!current) return;
    if (!player.alive) { this.cancel(); return; }
    this.age += dt;
    Object.assign(player.intent, { moveX: 0, moveY: 0, attack: false, sprint: player.intent.sprint || current.run });
    switch (current.kind) {
      case 'walk': this.doWalk(current.target); break;
      case 'use': this.doUse(current.target); break;
      case 'harvest': this.doHarvest(current.target); break;
      case 'attack': this.doAttack(current.target); break;
    }
  }

  private begin(order: Order): void {
    this.cancel();
    this.world.cancelTask();
    this.current = order;
    this.route = NOWHERE;
    this.age = Infinity;
  }

  /** Con un'arma da tiro non si abbatte un albero: si passa all'attrezzo più adatto, o alle mani. */
  private harvest(target: ResourceNode, run: boolean): void {
    const { player } = this.world;
    if (player.gear?.blueprint === 'ranged') {
      const { tool } = target.def;
      const [best] = player.gears.filter((gear) => gear.blueprint === 'melee').sort((a, b) => b.stats[tool] - a.stats[tool]);
      player.equipped = best ? player.gears.indexOf(best) : -1;
    }
    this.begin({ kind: 'harvest', target, run });
  }

  private doWalk(target: Point): void {
    if (!this.approach(target, () => routeTo(this.world, this.world.player, target))) this.cancel();
  }

  private doUse(target: Thing): void {
    const { world } = this;
    const prompts = this.exists(target) ? world.interaction.promptsOf(target) : [];
    if (prompts.length === 0) this.cancel();
    else if (!world.interaction.reaches(target.rect)) this.goNear(target.rect, ORDERS.useFrom);
    else {
      this.cancel();
      const [{ enabled, problem, run }] = prompts;
      if (enabled) run();
      else if (problem) world.events.emit('refused', { problem });
    }
  }

  private doHarvest(target: ResourceNode): void {
    const { player } = this.world;
    if (!this.exists(target)) this.cancel();
    else if (distToRect(player, target.rect) > ORDERS.harvestReach) this.goNear(target.rect, ORDERS.harvestFrom);
    else {
      player.intent.focus = target;
      this.strikeAt(edgeTowards(player, target.rect));
    }
  }

  private doAttack(target: Zombie): void {
    const { world, world: { player } } = this;
    const { gear } = player;
    const ranged = gear?.blueprint === 'ranged';
    const range = ranged ? shootRange(gear) : (gear?.stats ?? FISTS).reach + target.def.radius;
    if (!target.alive || !world.zombies.includes(target)) { this.attackNext(range, ranged); return; }
    if (ranged && player.bag.count(gear.ammo ?? '') === 0) { this.cancel(); world.events.emit('dryFire', {}); return; }
    const covered = ranged && !canShoot(world, player, target);
    if (dist(player, target) <= range && !covered) this.strikeAt(target);
    else this.goNear({ x: target.x, y: target.y, w: 0, h: 0 }, covered ? ORDERS.closeUp : range - 0.15);
  }

  /** Caduto il bersaglio si passa a chi è già addosso, senza rincorrere i lontani. */
  private attackNext(range: number, ranged: boolean): void {
    const { world, world: { player } } = this;
    const run = this.current?.run ?? false;
    const [next] = world.zombiesNear(player, ranged ? range : range + ORDERS.nextFoe)
      .filter((z) => z.mode === 'chase' && (!ranged || canShoot(world, player, z)))
      .sort((a, b) => dist(a, player) - dist(b, player));
    if (next) this.attack(next, run);
    else this.cancel();
  }

  private strikeAt(target: Point): void {
    const { player } = this.world;
    const length = dist(player, target);
    if (length > 0.01) Object.assign(player.intent, { aimX: (target.x - player.x) / length, aimY: (target.y - player.y) / length });
    player.intent.attack = true;
  }

  private goNear(goal: Rect, near: number): void {
    if (this.approach(rectCenter(goal), () => findRoute(this.world, this.world.player, goal, near))) return;
    this.cancel();
    this.world.events.emit('unreachable', {});
  }

  /** Un passo verso la meta. Falso quando la strada è finita. */
  private approach(goal: Point, plan: () => Route): boolean {
    const moved = dist(goal, this.planned) > ORDERS.drift && this.age > ORDERS.retarget;
    if (moved || this.age > ORDERS.replan) this.replan(goal, plan);
    if (this.nextStep()) return true;
    // Forse la strada portava dove la meta era prima.
    this.replan(goal, plan);
    return this.nextStep();
  }

  private replan(goal: Point, plan: () => Route): void {
    this.route = plan();
    this.planned = { ...goal };
    this.age = 0;
  }

  private nextStep(): boolean {
    const { route: { steps }, world: { player } } = this;
    while (steps.length > 0 && dist(player, steps[0]) < (steps.length > 1 ? ORDERS.passBy : ORDERS.arrive)) steps.shift();
    if (steps.length === 0) return false;
    const [{ x, y }] = steps;
    const length = dist(player, steps[0]);
    Object.assign(player.intent, { moveX: (x - player.x) / length, moveY: (y - player.y) / length });
    return true;
  }

  private exists(target: Thing): boolean {
    return target instanceof ResourceNode ? this.world.nodes.has(target.id) : this.world.structures.has(target.id);
  }
}

/** Lontano quanto si vede bene, ma mai oltre dove il colpo si spegne. */
const shootRange = (gear: Gear): number => Math.min(ORDERS.shootFrom, gear.stats.velocity * 0.8);

/** Il punto della cosa più vicino al giocatore, appena all'interno del bordo. */
function edgeTowards(from: Point, { x, y, w, h }: Rect): Point {
  const inset = PLAYER.radius;
  return { x: clamp(from.x, x + inset, x + w - inset), y: clamp(from.y, y + inset, y + h - inset) };
}
