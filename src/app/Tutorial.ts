import { GUIDE, type Lesson, LESSONS, type Teaching } from '../config/tutorial';
import { STRUCTURES } from '../config/structures';
import type { Cost } from '../config/types';
import { dist, type Point } from '../domain/core/math';
import { assemblyCost } from '../domain/model/Gear';
import type { ResourceNode } from '../domain/model/ResourceNode';
import type { World } from '../domain/World';
import type { SettingsRepository } from '../infra/SettingsRepository';
import type { Box } from '../ui/kit/Ui';
import type { BuildMode } from './BuildMode';

/** The next click: which button, and on what. `radius`: tiles around the point. */
export type Hint = { readonly button: 'left' | 'right'; readonly twice: boolean } & ({ readonly box: Box } | { readonly point: Point; readonly radius: number });

/** What can be seen and clicked right now. */
export interface Sight {
  /** The controls drawn in this frame, by name. */
  readonly marks: ReadonlyMap<string, Box>;
  /** Is this point of the ground in view, clear of the panels? */
  readonly free: (point: Point) => boolean;
  /** The thing a click on this point of the ground would take, as there may be something in front. */
  readonly thingAt: (point: Point) => unknown;
}

/** Which lesson it is at, out of how many, and what it is about. */
export interface Progress { readonly step: number; readonly steps: number; readonly teach: Teaching }

const press = (box: Box | undefined): Hint | null => (box ? { button: 'left', twice: false, box } : null);

/**
 * Teaches by showing the next click on the real thing. It remembers no steps: every frame it looks at how the game stands,
 * so whoever does things their own way, or goes back, always gets the right hint.
 */
export class Tutorial {
  /** At least one lesson was shown in this game. */
  private begun = false;
  /** The thing being pointed at, and whether a click really takes it from here. */
  private aimed: ResourceNode | null = null;
  private proven = false;
  /** Out of reach, or hidden behind something else. */
  private readonly discarded = new Set<ResourceNode>();

  constructor(private readonly settings: Pick<SettingsRepository, 'tutorialDone'>) {}

  bind(world: World): void {
    this.begun = false;
    this.aimed = null;
    this.discarded.clear();
    world.events.on('unreachable', () => { if (this.aimed) this.discarded.add(this.aimed); });
  }

  /** Which lesson it is at; null when there is nothing to teach. */
  progress(world: World): Progress | null {
    const ids = Object.keys(LESSONS);
    const step = ids.indexOf(world.objectives.current?.id ?? '');
    const steps = ids.length + 1;
    if (this.settings.tutorialDone) return null;
    if (step >= 0) return { step, steps, teach: LESSONS[ids[step]].teach };
    return world.horde.visitor ? { step: ids.length, steps, teach: 'strike' } : null;
  }

  skip(): void { this.settings.tutorialDone = true; }

  /** True at the moment it ends: once the first zombie has fallen and the hands are free again. */
  finished(world: World, busy: boolean): boolean {
    if (this.settings.tutorialDone) return false;
    if (this.progress(world)) { this.begun = true; return false; }
    if (this.begun && busy) return false;
    this.settings.tutorialDone = true;
    return this.begun;
  }

  hint(world: World, build: BuildMode, sight: Sight): Hint | null {
    const { player, orders, objectives } = world;
    if (this.settings.tutorialDone || !player.alive || player.task) return null;
    const close = press(sight.marks.get('close'));
    // The character is already on its way: the click was understood.
    if (!close && orders.current) { this.proven = false; return null; }
    if (!close) {
      const foe = this.foe(world);
      if (foe) return this.towards(world, foe, 0.6, sight);
    }
    const lesson = LESSONS[objectives.current?.id ?? ''] as Lesson | undefined;
    return (lesson ? this.teach(world, build, lesson, sight) : null) ?? close;
  }

  private teach(world: World, build: BuildMode, lesson: Lesson, sight: Sight): Hint | null {
    switch (lesson.teach) {
      case 'gather': return this.gather(world, lesson.item, sight);
      case 'assemble': {
        if (world.crafting.queue.some((job) => job.id === 'gear')) return null;
        const { blueprint, parts } = lesson;
        return this.gatherFor(world, assemblyCost(parts), sight)
          ?? this.follow(sight, ['menu:craft', 'tab:invent', `tab:${blueprint}`, `part:${parts[0]}`, 'assemble', ...parts.map((id) => `part:${id}`)]);
      }
      case 'build': {
        const { structure } = lesson;
        const { cost, cat } = STRUCTURES[structure];
        const missing = this.gatherFor(world, cost, sight);
        if (missing) return missing;
        return build.selected === structure ? this.spot(world, build, sight) : this.follow(sight, ['menu:build', `tab:${cat}`, `card:${structure}`]);
      }
    }
  }

  /** The first control of the list that is there to be pressed: each one leads to the next. */
  private follow({ marks }: Sight, path: readonly string[]): Hint | null {
    return press(marks.get(path.find((id) => marks.has(id)) ?? ''));
  }

  /** What is missing to pay a cost, if anything: whoever spent the materials on something else goes back for more. */
  private gatherFor(world: World, cost: Cost, sight: Sight): Hint | null {
    const stock = world.crafting.stock();
    const item = Object.keys(cost).find((id) => stock.count(id) < cost[id]);
    return item ? this.gather(world, item, sight) ?? press(sight.marks.get('close')) : null;
  }

  private gather(world: World, item: string, sight: Sight): Hint | null {
    if (sight.marks.has('close')) return null;
    const best = this.nearest(world, item);
    if (best !== this.aimed) this.proven = false;
    this.aimed = best;
    if (!best) return null;
    const hint = this.towards(world, best, Math.max(best.rect.w, best.rect.h) / 2 + 0.1, sight);
    if (this.proven || (hint && !sight.free(best))) return hint;
    this.proven = hint !== null && sight.thingAt(best) === best;
    if (this.proven) return hint;
    // From the next frame on it points at another one.
    this.discarded.add(best);
    return null;
  }

  private nearest(world: World, item: string): ResourceNode | null {
    const effort = (node: ResourceNode): number => dist(world.player, node) + (node.def.pick ? 0 : GUIDE.effort);
    let best: ResourceNode | null = null;
    for (const node of world.nodes.values()) {
      if (node.def.yields[item] && !this.discarded.has(node) && (!best || effort(node) < effort(best))) best = node;
    }
    return best;
  }

  /** Shown until the first one falls. */
  private foe(world: World): Point | null {
    const { player } = world;
    if (player.kills > 0) return null;
    const [nearest] = world.zombiesNear(player, GUIDE.foe).filter((z) => z.alive && z.mode === 'chase').sort((a, b) => dist(a, player) - dist(b, player));
    return nearest ?? null;
  }

  /** The thing itself or, if it is out of view, the last point in view on the way to it: walking there brings it closer. */
  private towards({ player }: World, target: Point, radius: number, { free, thingAt }: Sight): Hint | null {
    const far = dist(player, target);
    const twice = far > GUIDE.run;
    if (free(target)) return { button: 'right', twice, point: { x: target.x, y: target.y }, radius };
    const at = (d: number): Point => ({ x: player.x + ((target.x - player.x) * d) / far, y: player.y + ((target.y - player.y) * d) / far });
    let reached = 0;
    while (reached + 0.5 < far && free(at(reached + 0.5))) reached += 0.5;
    // The click must land on bare ground, or the character would stop to use what is there.
    while (reached > 1 && thingAt(at(reached))) reached -= 0.5;
    return reached > 1 ? { button: 'right', twice, point: at(reached), radius: 0.4 } : null;
  }

  private spot(world: World, { selected, rot }: BuildMode, { free }: Sight): Hint | null {
    const { player, building } = world;
    const [near, far] = GUIDE.spot;
    const tiles: Point[] = [];
    for (let y = Math.floor(player.y - far); y <= player.y + far; y++) for (let x = Math.floor(player.x - far); x <= player.x + far; x++) tiles.push({ x: x + 0.5, y: y + 0.5 });
    const point = tiles.filter((tile) => dist(tile, player) >= near && free(tile)).sort((a, b) => dist(a, player) - dist(b, player))
      .find(({ x, y }) => building.problem(selected ?? '', Math.floor(x), Math.floor(y), rot) === null);
    return point ? { button: 'left', twice: false, point, radius: 0.6 } : null;
  }
}
