import { BUILDING, PLAYER } from '../../config/balance';
import { dist, distToRect, type Rect } from '../core/math';
import type { Prompt } from '../behaviors/Behavior';
import { ResourceNode } from '../model/ResourceNode';
import type { Structure } from '../model/Structure';
import type { World } from '../World';
import { rollLoot } from './scavenge';

export interface Interaction { readonly target: ResourceNode | Structure; readonly prompts: Prompt[] }

/** Walls and windows of collapsed houses; not doors, since you walk through them. */
const isRuin = (target: ResourceNode | Structure): boolean => !(target instanceof ResourceNode) && target.wild && target.def.solid && target.behaviors.length === 0;

/** Ruined walls and trenches are everywhere: they are offered only when pointed at, so as not to hide the rest. */
const isBackdrop = (target: ResourceNode | Structure): boolean => isRuin(target) || (!(target instanceof ResourceNode) && target.def.dug === true);

const POINTED_BONUS = 10;
const POINTED_MARGIN = 0.3;

/** What the player can do here and now: what the cursor points at, otherwise the thing nearest to where they look. */
export class InteractionFinder {
  current: Interaction | null = null;
  constructor(private readonly world: World) {}

  update(): void {
    const all = this.options();
    const kept = this.world.player.intent.keepTarget ? all.find((c) => c.target === this.current?.target) : undefined;
    this.current = kept ?? all.toSorted((a, b) => a.score - b.score)[0] ?? null;
  }

  /** What can be done with this object from where you are, if anything. */
  with(target: ResourceNode | Structure): Interaction | null { return this.options().find((c) => c.target === target) ?? null; }

  /** What can be done with this object, once there. */
  promptsOf(target: ResourceNode | Structure): Prompt[] { return target instanceof ResourceNode ? this.nodePrompts(target) : this.structurePrompts(target); }
  reaches(rect: Rect): boolean { return distToRect(this.world.player, rect) < PLAYER.reach * 0.75; }

  private options(): (Interaction & { score: number })[] {
    const { player } = this.world;
    if (player.task || !player.alive) return [];
    const front = { x: player.x + Math.cos(player.facing) * 0.8, y: player.y + Math.sin(player.facing) * 0.8 };
    const { cursor, keepTarget } = player.intent;
    const pointed = (rect: Rect): boolean => cursor !== null && distToRect(cursor, rect) < POINTED_MARGIN;
    const score = (rect: Rect): number => distToRect(player, rect) + distToRect(front, rect) - (pointed(rect) ? POINTED_BONUS : 0);
    const offered = (target: ResourceNode | Structure): boolean => this.reaches(target.rect) && (!isBackdrop(target) || pointed(target.rect) || (keepTarget && target === this.current?.target));
    return [...this.world.nodesNear(player, 5), ...this.world.structuresNear(player, 3)].filter(offered)
      .map((target) => ({ target, prompts: this.promptsOf(target), score: score(target.rect) })).filter((c) => c.prompts.length > 0);
  }

  private structurePrompts(s: Structure): Prompt[] {
    if (isRuin(s)) return [this.salvagePrompt(s)];
    const prompts = s.behaviors.flatMap((b) => b.prompts(this.world));
    const toggles = s.def.watts !== undefined && prompts.length < 2;
    if (toggles) prompts.push({ id: s.on ? 'turnoff' : 'turnon', enabled: true, run: () => this.world.toggle(s) });
    return prompts;
  }

  /** A ruined wall can be dismantled outside build mode too: it is the nearest source of rubble. */
  private salvagePrompt(ruin: Structure): Prompt {
    const { building, player } = this.world;
    const problem = building.workProblem(ruin);
    const start = (): void => {
      player.task = {
        kind: 'search', id: 'salvage', total: BUILDING.salvageSeconds, elapsed: 0,
        done: () => { if (building.dismantle(ruin)) this.world.noise.emit(ruin, 6); },
      };
    };
    return { id: 'salvage', enabled: problem === null || problem === 'far', problem, run: start };
  }

  private nodePrompts(node: ResourceNode): Prompt[] {
    if (node.def.pick) return [{ id: 'pick', enabled: true, run: () => this.pickUp(node) }];
    return node.lootable ? [{ id: 'search', enabled: true, run: () => this.search(node) }] : [];
  }

  private pickUp(node: ResourceNode): void {
    Object.entries(node.def.yields).forEach(([id, qty]) => this.world.give(id, qty, node));
    if (node.lootable) this.loot(node);
    this.world.removeNode(node);
  }

  private search(node: ResourceNode): void {
    this.world.player.task = {
      kind: 'search', id: 'search', total: node.def.searchSeconds ?? 1, elapsed: 0,
      tick: () => { if (dist(node, this.world.player) > 6) this.world.cancelTask(); },
      done: () => this.loot(node),
    };
  }

  private loot(node: ResourceNode): void {
    node.searched = true;
    rollLoot(this.world, node.def.loot ?? '', node);
    this.world.noise.emit(node, 5);
    this.world.events.emit('searched', { node });
  }
}
