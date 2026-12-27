import { CRATE_ROUND, DAILY, MEDALS, PRIZES, RANKS, WEEKLY, XP } from '../../config/missions';
import type { CrateGrade, MissionDef } from '../../config/types';
import { EventBus } from '../core/EventBus';
import type { GameEvents } from '../events';
import { type Occurrence, tally } from '../systems/goals';
import type { World } from '../World';
import { type Calendar, calendarOf } from './calendar';
import { type Award, Career, type CareerState, restoreCareer } from './Career';
import { drawDaily, drawLoot, drawWeekly, type Loot, suits } from './draw';

/** A mission by name, and how far it has got. */
export interface Task { readonly id: string; count: number }
/**
 * A crate won and not yet safe in a saved game. `slot`: the game it was opened in, if it was.
 * `id`: even for the missions of a day, odd for a weekly one, and below zero for a rank.
 * `seed`: decides what is inside.
 */
interface Crate { readonly id: number; readonly step: number; readonly seed: number; slot: number | null }
export interface MissionState {
  day: number;
  daily: Task[];
  /** The week the current weekly mission belongs to: the one in which it was completed, if it was. */
  week: number;
  weekly: Task | null;
  /** Which crate comes next. */
  step: number;
  crates: Crate[];
  /** Weekly missions completed so far. */
  won: number;
  /** The last day on which a mission was changed for another. */
  swapped: number;
  career: CareerState;
}
export interface MissionStore { load(): Partial<MissionState> | null; store(state: MissionState): void }

export interface Mission { readonly def: MissionDef; readonly count: number; readonly done: boolean; readonly xp: number }
export interface MissionEvents {
  /** A mission moved forward, or was completed: it is `done`. */
  progress: { mission: Mission; weekly: boolean };
  medal: { id: string; tier: number; xp: number };
  rankUp: { rank: number };
  /** All the missions of the day are done: its crate is there to be opened. */
  crateReady: Record<string, never>;
  /** `prize`: the decoration won; null if they were already all won, and it is a crate. */
  weeklyDone: { id: string; prize: string | null };
}

/** What a closed crate lets on: where it comes from and how good it is, never what is inside. */
export interface ClosedCrate { readonly source: 'day' | 'rank'; readonly grade: CrateGrade }
const RICHEST = CRATE_ROUND.indexOf('rich');
const find = (pool: readonly MissionDef[], id: string): MissionDef | undefined => pool.find((m) => m.id === id);
const view = (pool: readonly MissionDef[], task: Task): Mission => {
  const def = find(pool, task.id) as MissionDef;
  return { def, count: Math.min(def.count, task.count), done: task.count >= def.count, xp: XP.daily[DAILY.indexOf(pool)] ?? XP.weekly };
};
const gradeOf = ({ id, step }: Crate): CrateGrade => (id < 0 ? RANKS[-id - 1].crate ?? 'common' : CRATE_ROUND[step]);

/**
 * The missions of the real day and week. They belong to the player, not to a game: they go on from one game to another,
 * and death does not undo them. The rewards end up in the current game; those lost by going back to the checkpoint can be taken again.
 */
export class MissionBoard {
  readonly events = new EventBus<MissionEvents>();
  readonly career: Career;
  private readonly state: MissionState;
  private world: World | null = null;
  private slot = 0;

  /** `active`: whoever is still learning to play has no missions yet. */
  constructor(private readonly storage: MissionStore, private readonly now: () => Date, private readonly active: () => boolean) {
    this.state = restore(storage.load());
    this.career = new Career(this.state.career);
  }

  /** From now on, what happens in this game counts. */
  bind(world: World, slot: number): void {
    this.world = world;
    this.slot = slot;
    this.career.catchUp(world.objectives.index);
    const types = new Set(['objective', ...[...DAILY.flat(), ...WEEKLY, ...MEDALS].map((m) => m.on)]);
    types.forEach((type) => { world.events.on(type as keyof GameEvents, (payload) => { if (world === this.world) this.observe(type, payload as Occurrence); }); });
    world.events.on('checkpoint', () => { if (world === this.world) this.settle(world); });
    this.refresh();
    this.adapt();
  }

  /** New day, new missions. To be called often: a game can go on past midnight. */
  refresh(): void {
    const { state } = this;
    const { day, week } = this.calendar;
    // One day back is a journey west, not a new day.
    if (day !== state.day && day !== state.day - 1) {
      const past = state.daily.map((task) => task.id);
      state.day = day;
      state.daily = [];
      this.fill(past);
      // Today's draw depends on yesterday's, which is about to be forgotten. Whoever has just arrived has nothing to write yet.
      if (past.length > 0) this.keep();
    }
    if (!state.weekly || (this.weekly?.done && week !== state.week)) {
      state.weekly = { id: drawWeekly(week, state.weekly?.id ?? null).id, count: 0 };
      state.week = week;
    }
  }

  get calendar(): Calendar { return calendarOf(this.now()); }
  get daily(): readonly Mission[] { return this.state.daily.map((task, group) => view(DAILY[group], task)); }
  get weekly(): Mission | null { return this.state.weekly && view(WEEKLY, this.state.weekly); }
  /** What the next weekly mission wins; null once every decoration has been won. */
  get prize(): string | null { return PRIZES[this.state.won] ?? null; }
  owns(prize: string): boolean { return PRIZES.slice(0, this.state.won).some((id) => id === prize); }

  /** The crate to be opened, if there is one. */
  get crate(): ClosedCrate | null {
    const crate = this.waiting();
    return crate ? { source: crate.id < 0 ? 'rank' : 'day', grade: gradeOf(crate) } : null;
  }
  /** Where today's crate stands among the seven: the ones before it have been won in this round. */
  get stage(): number { return (this.state.step - Number(this.dayDone) + CRATE_ROUND.length) % CRATE_ROUND.length; }
  get dayDone(): boolean { return this.daily.every((m) => m.done); }

  /** Opens a crate: what is inside goes to the player. Null if there is none. */
  claim(): Loot | null {
    const { world, state } = this;
    const crate = this.waiting();
    if (!world?.player.alive || !crate) return null;
    crate.slot = this.slot;
    world.deliveries = [...world.deliveries.filter((id) => state.crates.some((c) => c.id === id)), crate.id];
    this.keep();
    const loot = drawLoot(gradeOf(crate), crate.seed);
    Object.entries(loot.content).forEach(([id, qty]) => world.give(id, qty, world.player));
    return loot;
  }

  /** One of today's missions can be changed for another, once a day, as long as it is not done. */
  canSwap(group: number): boolean { return this.state.swapped !== this.state.day && !this.daily[group].done; }
  swap(group: number): boolean {
    if (!this.canSwap(group)) return false;
    const { state } = this;
    const current = state.daily[group].id;
    this.fill(state.daily.map((task) => task.id), state.daily.map((task, i) => (i === group ? null : task)));
    if (state.daily[group].id === current) return false;
    state.swapped = state.day;
    this.keep();
    return true;
  }

  /** The crate of the missions comes before those of the ranks. */
  private waiting(): Crate | undefined {
    const closed = this.state.crates.filter((c) => c.slot === null || (c.slot === this.slot && !this.world?.deliveries.includes(c.id)));
    return closed.find((c) => c.id >= 0) ?? closed[0];
  }

  /** What was opened is now in the checkpoint: it can no longer be lost. */
  private settle(world: World): void {
    const { crates } = this.state;
    this.state.crates = crates.filter((c) => !(c.slot === this.slot && world.deliveries.includes(c.id)));
    if (this.state.crates.length !== crates.length) this.keep();
  }

  private observe(type: string, payload: Occurrence): void {
    // Objectives give points from the very first one, while still learning.
    const awards = type === 'objective' ? this.career.reach(payload.id) : [];
    const moved = this.active() && this.work(type, payload, awards);
    awards.forEach((award) => this.reward(award));
    if (moved || awards.length > 0) this.keep();
  }

  /** Missions and medals. True if anything moved forward. */
  private work(type: string, payload: Occurrence, awards: Award[]): boolean {
    const { daily, weekly } = this.state;
    const before = this.dayDone;
    const touched = daily.filter((task, group) => this.advance(DAILY[group], task, type, payload));
    const weekMoved = weekly !== null && this.advance(WEEKLY, weekly, type, payload);
    if (weekMoved && this.weekly?.done) this.completeWeekly(weekly.id);
    if (!before && this.dayDone) this.completeDay();
    return this.career.count(type, payload, awards) || touched.length > 0 || weekMoved;
  }

  private reward({ xp, medal }: Award): void {
    if (medal) this.events.emit('medal', { ...medal, xp });
    this.earn(xp);
  }

  /** Every rank reached brings its crate. */
  private earn(xp: number): void {
    const { career } = this;
    const before = career.rank;
    career.state.xp += xp;
    for (let rank = before + 1; rank <= career.rank; rank++) {
      this.award(-rank, 0);
      this.events.emit('rankUp', { rank });
    }
  }

  private award(id: number, step: number): void {
    this.state.crates.push({ id, step, seed: this.world?.rng.int(0, 1e9) ?? id, slot: null });
  }

  /** True if it moved forward. */
  private advance(pool: readonly MissionDef[], task: Task, type: string, payload: Occurrence): boolean {
    const def = find(pool, task.id) as MissionDef;
    const amount = task.count < def.count ? tally(def, type, payload) : 0;
    if (amount === 0) return false;
    task.count = Math.min(def.count, task.count + amount);
    const mission = view(pool, task);
    this.events.emit('progress', { mission, weekly: pool === WEEKLY });
    if (mission.done) this.earn(mission.xp);
    return true;
  }

  private completeDay(): void {
    const { state } = this;
    this.award(state.day * 2, state.step);
    state.step = (state.step + 1) % CRATE_ROUND.length;
    this.keep();
    this.events.emit('crateReady', {});
    this.observe('dailySet', {});
  }

  private completeWeekly(id: string): void {
    const { state, prize } = this;
    state.week = this.calendar.week;
    if (prize === null) this.award(state.day * 2 + 1, RICHEST);
    state.won += 1;
    this.events.emit('weeklyDone', { id, prize });
  }

  /** Whoever goes on with a younger game must not find missions out of reach: those not started yet are changed. */
  private adapt(): void {
    const { state } = this;
    const kept = state.daily.filter((task, group) => task.count > 0 || suits(find(DAILY[group], task.id) as MissionDef, this.reached));
    if (kept.length === state.daily.length) return;
    const drawn = state.daily.map((task) => (kept.includes(task) ? task : null));
    this.fill(state.daily.map((task) => task.id), drawn);
  }

  /** Draws what is missing from the missions of the day. */
  private fill(past: readonly string[], drawn: readonly (Task | null)[] = DAILY.map(() => null)): void {
    const { state } = this;
    const tasks = [...drawn];
    DAILY.forEach((_, group) => {
      const others = tasks.flatMap((task, i) => (task ? [find(DAILY[i], task.id) as MissionDef] : []));
      tasks[group] ??= { id: drawDaily(group, state.day, this.reached, past, others).id, count: 0 };
    });
    state.daily = tasks as Task[];
  }

  private get reached(): number { return this.world?.objectives.index ?? 0; }
  private keep(): void { this.storage.store(this.state); }
}

const whole = (value: unknown, fallback: number): number => (Number.isInteger(value) ? value as number : fallback);

const usableCrate = (c: Crate | null): boolean => c !== null && CRATE_ROUND[c.step] !== undefined && Number.isInteger(c.id) && c.id >= -RANKS.length;

/** A state from disk may be old, damaged or name missions that no longer exist: what cannot be used is drawn again. */
function restore(saved: Partial<MissionState> | null): MissionState {
  const known = (pool: readonly MissionDef[], task: Task | null | undefined): boolean => typeof task?.count === 'number' && find(pool, task.id) !== undefined;
  const daily = Array.isArray(saved?.daily) ? saved.daily : [];
  const usable = daily.length === DAILY.length && daily.every((task, group) => known(DAILY[group], task));
  return {
    day: usable ? whole(saved?.day, -Infinity) : -Infinity,
    daily: usable ? daily : [],
    week: whole(saved?.week, -Infinity),
    weekly: known(WEEKLY, saved?.weekly) ? saved?.weekly ?? null : null,
    step: Math.abs(whole(saved?.step, 0)) % CRATE_ROUND.length,
    crates: Array.isArray(saved?.crates) ? saved.crates.filter(usableCrate).map((c) => ({ ...c, seed: whole(c.seed, c.id) })) : [],
    won: Math.max(0, whole(saved?.won, 0)),
    swapped: whole(saved?.swapped, -Infinity),
    career: restoreCareer(saved?.career),
  };
}
