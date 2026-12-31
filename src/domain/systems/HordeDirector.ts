import { HORDES, TIME, WORLD } from '../../config/balance';
import { HORDE_KINDS } from '../../config/hordes';
import { clamp, dist, type Point } from '../core/math';
import { Zombie } from '../model/Zombie';
import type { World } from '../World';
import { type HordePlan, planHorde, type Side, sideAngle, SIDES } from './hordePlan';

const EDGE = 2;
const ATTEMPTS = 24;
/** Margin after the set hour within which the horde can still start. */
const GRACE = 0.2;

/** Decides when, how many and from where. */
export class HordeDirector {
  active = false;
  /** The horde announced for today, or the last one that came. */
  plan: HordePlan | null = null;
  private timer = 0;
  private warned = 0;
  private told = 0;
  private guest: Zombie | null = null;

  static isHordeNight(day: number): boolean { return day === HORDES.opening.day || (day >= HORDES.firstNight && (day - HORDES.firstNight) % HORDES.every === 0); }
  sizeOn(day: number): number { return day < HORDES.firstNight ? HORDES.opening.size : Math.min(HORDES.max, Math.round(HORDES.base * HORDES.growth ** ((day - HORDES.firstNight) / HORDES.every))); }

  /** Hours left until the next horde; 0 if one is on. */
  hoursLeft(world: World): number {
    if (this.active) return 0;
    let { day } = world.clock;
    if (world.clock.hour >= HORDES.hour) day += 1;
    while (!HordeDirector.isHordeNight(day)) day += 1;
    return (day - 1) * 24 + HORDES.hour - world.clock.hours;
  }

  /** The plan to keep in view: the current one or tonight's. */
  current(world: World): HordePlan | null {
    const awaited = this.plan?.day === world.clock.day && world.clock.hour < HORDES.hour;
    return this.active || awaited ? this.plan : null;
  }

  /** Zombies of the horde still standing or on their way. */
  remaining(world: World): number {
    return world.zombies.filter((z) => z.horde && z.alive).length + (this.active ? this.plan?.waves.flat().length ?? 0 : 0);
  }

  /** The nearest of the last ones, once nobody else is on the way: a horde must never end in a blind search. */
  last(world: World): Zombie | null {
    if (!this.active || (this.plan?.waves.length ?? 0) > 0) return null;
    const left = world.zombies.filter((z) => z.horde && z.alive);
    if (left.length > HORDES.last) return null;
    return left.reduce<Zombie | null>((best, z) => (best && dist(best, world.player) <= dist(z, world.player) ? best : z), null);
  }

  /** The first zombie, as long as it is on its way or fighting. */
  get visitor(): Zombie | null { return this.guest?.alive ? this.guest : null; }

  /** Sends the first zombie, unless one has already been met and beaten. */
  visit(world: World): void {
    const { kind, distance: [near, far] } = HORDES.visitor;
    if (world.player.kills > 0) return;
    world.ai.survey(world);
    const place = this.findPlace(world, near, this.around(world, () => world.rng.range(0, Math.PI * 2), [near, far]));
    if (!place) return;
    this.guest = new Zombie(world.nextId(), kind, place.x, place.y, false, world.rng.next());
    Object.assign(this.guest, { hunting: true, mode: 'chase' });
    world.zombies.push(this.guest);
    world.events.emit('visitor', { zombie: this.guest });
  }

  update(world: World, dt: number): void {
    this.regroup(world);
    if (this.active) { this.run(world, dt); return; }
    const { day, hour } = world.clock;
    const morning = day === HORDES.opening.day ? HORDES.opening.told : TIME.dawn;
    if (!HordeDirector.isHordeNight(day) || hour < morning || hour >= HORDES.hour + GRACE) return;
    const plan = this.prepare(world);
    if (!plan) return;
    if (this.told !== day) {
      this.told = day;
      world.events.emit('hordeForecast', { plan });
    }
    const left = HORDES.hour - hour;
    if (left < 4 && this.warned !== day) {
      this.warned = day;
      world.events.emit('hordeSoon', { plan, hours: Math.max(1, Math.ceil(left)) });
    }
    // With no waves left to send it is already past: it does not start again.
    if (left <= 0 && plan.waves.length > 0) this.begin(world, plan);
  }

  /** Decides today's horde, if there is one and it is not decided yet. */
  prepare(world: World): HordePlan | null {
    const { day } = world.clock;
    if (!HordeDirector.isHordeNight(day)) return null;
    if (this.plan?.day !== day) {
      const open = SIDES.filter((side) => this.hasRoom(world.player, side));
      this.plan = planHorde({ day, size: this.sizeOn(day), previous: this.plan?.kind ?? null, open }, world.rng);
    }
    return this.plan;
  }

  /** The radio tells who is in tonight's horde. */
  learn(world: World): void {
    const plan = this.current(world);
    if (!plan || plan.known || this.active) return;
    plan.known = true;
    world.events.emit('hordeIntel', { plan });
  }

  private begin(world: World, plan: HordePlan): void {
    this.active = true;
    this.timer = 0;
    if (world.player.task?.kind === 'sleep') world.cancelTask();
    const { weather } = HORDE_KINDS[plan.kind];
    if (weather) world.weather.impose(world, weather.state, weather.hours);
    world.events.emit('hordeStart', { plan });
  }

  private run(world: World, dt: number): void {
    const waves = this.plan?.waves ?? [];
    this.timer -= dt;
    if (waves.length > 0 && this.timer <= 0) {
      this.timer = HORDES.pulseGap;
      this.spawnWave(world, waves.shift() ?? [], this.plan?.sides ?? []);
    }
    if (waves.length > 0 || world.zombies.some((z) => z.horde)) return;
    this.active = false;
    world.events.emit('hordeEnd', { size: this.plan?.size ?? 0 });
  }

  /** Whoever got stuck far away starts again from elsewhere: the horde, and the guide, end only when everyone has arrived. */
  private regroup(world: World): void {
    const { seconds, away } = HORDES.lost;
    world.zombies.filter((z) => (z.horde || z.hunting) && z.stall > seconds && dist(z, world.player) > away).forEach((z) => {
      const place = this.findPlace(world, 12, this.front(world, world.rng.range(0, Math.PI * 2)));
      if (place) z.relocate(place);
    });
  }

  private spawnWave(world: World, foes: readonly string[], sides: readonly Side[]): void {
    world.ai.survey(world);
    foes.forEach((kind, i) => this.spawnFrom(world, kind, true, sideAngle(sides[i % sides.length])));
  }

  /** At dusk on quiet nights a few stragglers arrive. */
  nightfall(world: World): void {
    const { day } = world.clock;
    if (HordeDirector.isHordeNight(day)) return;
    const angle = world.rng.range(0, Math.PI * 2);
    world.ai.survey(world);
    for (let i = 0; i < HORDES.strays + HORDES.strayGrowth * day; i++) this.spawnFrom(world, this.pickKind(world), false, angle);
  }

  populate(world: World): void {
    const anywhere = (): Point => ({ x: world.rng.range(4, WORLD.size - 4), y: world.rng.range(4, WORLD.size - 4) });
    world.ai.survey(world);
    for (let i = world.zombies.length; i < HORDES.dayWanderers; i++) this.spawnAt(world, this.pickKind(world), false, 16, anywhere);
  }

  private spawnFrom(world: World, kind: string, horde: boolean, angle: number): void {
    this.spawnAt(world, kind, horde, 12, this.front(world, angle));
  }

  /** Points on one side of the player. If it is blocked or off the map, the front widens until there is room. */
  private front(world: World, angle: number): (attempt: number) => Point {
    return this.around(world, (attempt) => {
      const spread = HORDES.front * (1 + Math.max(0, attempt - 4) * 0.4);
      return angle + world.rng.range(-spread, spread);
    }, HORDES.distance);
  }

  private around({ player, rng }: World, angle: (attempt: number) => number, [near, far]: readonly [number, number]): (attempt: number) => Point {
    return (attempt) => {
      const a = angle(attempt);
      const d = rng.range(near, far);
      return { x: clamp(player.x + Math.cos(a) * d, EDGE, WORLD.size - EDGE), y: clamp(player.y + Math.sin(a) * d, EDGE, WORLD.size - EDGE) };
    };
  }

  private spawnAt(world: World, kind: string, horde: boolean, away: number, position: (attempt: number) => Point): void {
    const place = this.findPlace(world, away, position);
    if (place) world.zombies.push(new Zombie(world.nextId(), kind, place.x, place.y, horde, world.rng.next()));
  }

  /** Free ground from which the player can be reached; if there is none, free ground will do. */
  private findPlace(world: World, away: number, position: (attempt: number) => Point): Point | null {
    let spare: Point | null = null;
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const p = position(attempt);
      if (world.blocksZombie(Math.floor(p.x), Math.floor(p.y)) || dist(p, world.player) < away) continue;
      if (world.ai.reaches(p)) return p;
      spare ??= p;
    }
    return spare;
  }

  private hasRoom(from: Point, side: Side): boolean {
    const [near] = HORDES.distance;
    const inside = (v: number): boolean => v > EDGE && v < WORLD.size - EDGE;
    return inside(from.x + Math.cos(sideAngle(side)) * near) && inside(from.y + Math.sin(sideAngle(side)) * near);
  }

  private pickKind(world: World): string {
    return world.rng.weighted(HORDES.mix.filter(([, from]) => world.clock.day >= from), ([, , weight]) => weight)[0];
  }
}
