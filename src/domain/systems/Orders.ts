import { DIGGING, FISTS, ORDERS, PLAYER } from '../../config/balance';
import type { ToolStat } from '../../config/types';
import { clamp, dist, distToRect, type Point, type Rect, rectCenter } from '../core/math';
import type { Gear } from '../model/Gear';
import { ResourceNode } from '../model/ResourceNode';
import type { Structure } from '../model/Structure';
import type { Zombie } from '../model/Zombie';
import type { World } from '../World';
import type { HandlingProblem } from './Building';
import { canShoot, findRoute, type Route, routeTo } from './route';

export type Thing = ResourceNode | Structure;
/** `run`: goes there at a run. */
export type Order = { readonly run: boolean } & (
  | { readonly kind: 'walk'; readonly target: Point }
  | { readonly kind: 'use'; readonly target: Thing }
  | { readonly kind: 'harvest'; readonly target: ResourceNode }
  | { readonly kind: 'attack'; readonly target: Zombie }
);

const NOWHERE: Route = { steps: [], arrives: true };

/**
 * Carries out what the player ordered with a click: goes to the spot by itself and does what there is to do.
 * Writes the same intentions as the keys, so movement and combat do not know who is in command.
 */
export class Orders {
  current: Order | null = null;
  private route = NOWHERE;
  /** Seconds since the route was last computed, and where the destination was then. */
  private age = Infinity;
  private planned: Point = { x: 0, y: 0 };

  constructor(private readonly world: World) {}

  walk(target: Point, run = false): void {
    // With the button held the destination follows the cursor: the route already found stands until it is recomputed.
    if (this.current?.kind === 'walk') this.current = { kind: 'walk', target, run };
    else this.begin({ kind: 'walk', target, run });
  }

  /** Uses, searches, picks up or brings down: whatever makes sense with this thing. False if there is nothing to do with it. */
  use(target: Thing, run = false): boolean {
    if (this.world.interaction.promptsOf(target).length > 0) this.begin({ kind: 'use', target, run });
    else if (target instanceof ResourceNode) this.harvest(target, run);
    else return false;
    return true;
  }

  attack(target: Zombie, run = false): void { this.begin({ kind: 'attack', target, run }); }

  /** Goes on with the marked tiles, starting from the nearest. */
  dig(run = false): void {
    const site = this.world.digging.next();
    if (site) this.harvest(site, run);
  }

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

  private harvest(target: ResourceNode, run: boolean): void {
    if (this.wield(target.def.tool)) this.begin({ kind: 'harvest', target, run });
    else this.refuse('shovel');
  }

  /**
   * You do not fell a tree with a firearm, nor dig with an axe: it switches to the most suitable tool, or to bare hands.
   * False if nothing the player has will do.
   */
  private wield(tool: ToolStat): boolean {
    const { player } = this.world;
    if (player.gear?.blueprint !== 'ranged' && (player.gear?.stats ?? FISTS)[tool] > 0) return true;
    const [best] = player.gears.filter((gear) => gear.blueprint === 'melee' && gear.stats[tool] > 0).sort((a, b) => b.stats[tool] - a.stats[tool]);
    if (!best && FISTS[tool] === 0) return false;
    player.equipped = best ? player.gears.indexOf(best) : -1;
    return true;
  }

  private refuse(problem: HandlingProblem): void {
    this.cancel();
    this.world.events.emit('refused', { problem });
  }

  private doWalk(target: Point): void {
    if (!this.approach(target, () => routeTo(this.world, this.world.player, target))) this.cancel();
  }

  private doUse(target: Thing): void {
    const { world } = this;
    const prompts = this.exists(target) ? world.interaction.promptsOf(target) : [];
    if (prompts.length > 0 && !world.interaction.reaches(target.rect)) { this.goNear(target.rect, ORDERS.useFrom); return; }
    this.cancel();
    if (prompts.length === 0) return;
    const [{ enabled, problem, run }] = prompts;
    if (enabled) run();
    else if (problem) world.events.emit('refused', { problem });
  }

  private doHarvest(target: ResourceNode): void {
    const { player } = this.world;
    const digging = target.def.tool === 'dig';
    if (!this.exists(target)) this.afterHarvest(digging);
    else if (digging && player.vitals.energy < DIGGING.tired) this.refuse('tired');
    // The tool may have broken, or been swapped for one that will not do.
    else if ((player.gear?.stats ?? FISTS)[target.def.tool] <= 0 && !this.wield(target.def.tool)) this.refuse('shovel');
    else if (distToRect(player, target.rect) > ORDERS.harvestReach) this.goNear(target.rect, ORDERS.harvestFrom);
    else {
      player.intent.focus = target;
      this.strikeAt(edgeTowards(player, target.rect));
    }
  }

  /** A trench is dug to the end; for everything else one is enough. */
  private afterHarvest(digging: boolean): void {
    const run = this.current?.run;
    this.cancel();
    if (digging) this.dig(run);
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

  /** Once the target has fallen it moves on to whoever is already close, without chasing the distant ones. */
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

  /** One step towards the destination. False when the route is over. */
  private approach(goal: Point, plan: () => Route): boolean {
    const moved = dist(goal, this.planned) > ORDERS.drift && this.age > ORDERS.retarget;
    if (moved || this.age > ORDERS.replan) this.replan(goal, plan);
    if (this.nextStep()) return true;
    // Perhaps the route led to where the destination was before.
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

/** As far as one can see well, but never beyond where the shot dies out. */
const shootRange = (gear: Gear): number => Math.min(ORDERS.shootFrom, gear.stats.velocity * 0.8);

/** The point of the thing nearest to the player, just inside its edge. */
function edgeTowards(from: Point, { x, y, w, h }: Rect): Point {
  const inset = PLAYER.radius;
  return { x: clamp(from.x, x + inset, x + w - inset), y: clamp(from.y, y + inset, y + h - inset) };
}
