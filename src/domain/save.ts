import { SAVE } from '../config/balance';
import type { VitalId } from '../config/types';
import { Gear, type SavedGear } from './model/Gear';
import { Structure } from './model/Structure';
import { Zombie } from './model/Zombie';
import type { SavedMarker } from './systems/Cartography';
import type { HordePlan } from './systems/hordePlan';
import type { NightState } from './systems/NightLog';
import type { WeatherState } from './systems/Weather';
import { World } from './World';

export interface SaveData {
  version: number; seed: number; hours: number;
  weather: [WeatherState, number];
  ground: string;
  player: { x: number; y: number; vitals: Record<VitalId, number>; bag: Record<string, number>; gears: SavedGear[]; equipped: number; kills: number; novelty: Record<string, number> };
  structures: [string, number, number, number, number, number, number, unknown[], number?][];
  nodes: [string, number, number, number, number, number, Record<string, number>][];
  zombies: [string, number, number, number, number][];
  objective: [number, number];
  /** Absent in games saved before announced hordes. */
  horde?: { plan: HordePlan | null; active: boolean };
  /** Absent in games saved before the night report. */
  night?: NightState;
  /** Absent in games saved before the map. */
  markers?: SavedMarker[];
  /** The cart in tow: hit points, state, position and direction. Absent if there is none, and in older games. */
  cart?: { id: string; hp: number; state: unknown[]; x: number; y: number; heading: number };
  /** Absent in games saved before the daily missions. */
  deliveries?: number[];
  /** Absent in games saved before checkpoints. */
  checkpointDue?: boolean;
}

const GROUND_CODES = { dirt: 'd', grass: 'g', asphalt: 'a', concrete: 'c' } as const;
const CODE_GROUNDS = { d: 'dirt', g: 'grass', a: 'asphalt', c: 'concrete' } as const;
const round = (v: number): number => Math.round(v * 100) / 100;

export function serialize(world: World): SaveData {
  const { player, clock, weather, objectives, horde } = world;
  const cells = Array.from({ length: world.ground.size ** 2 }, (_, i) => GROUND_CODES[world.ground.get(i % world.ground.size, Math.floor(i / world.ground.size)) ?? 'dirt']);
  return {
    version: SAVE.version, seed: world.seed, hours: clock.hours, weather: [weather.state, weather.until], ground: cells.join(''),
    player: {
      x: round(player.x), y: round(player.y), vitals: { ...player.vitals }, bag: player.bag.toJSON(),
      gears: player.gears.map((g) => g.toJSON()), equipped: player.equipped, kills: player.kills, novelty: { ...player.novelty },
    },
    structures: [...world.structures.values()].map((s) => [s.defId, s.rect.x, s.rect.y, s.rot, round(s.hp), Number(s.on), Number(s.wild), s.behaviors.map((b) => b.save()), Number(s.turned)]),
    nodes: [...world.nodes.values()].map((n) => [n.defId, n.rect.x, n.rect.y, n.rot, round(n.hp), Number(n.searched), n.given]),
    zombies: world.zombies.map((z) => [z.kind, round(z.x), round(z.y), round(z.hp), Number(z.horde)]),
    objective: [objectives.index, objectives.progress],
    horde: { plan: structuredClone(horde.plan), active: horde.active },
    night: world.night.save(),
    markers: world.cartography.save(),
    cart: saveCart(world),
    deliveries: [...world.deliveries],
    checkpointDue: world.checkpoint.due,
  };
}

function saveCart({ towing: { cart, at, heading } }: World): SaveData['cart'] {
  return cart ? { id: cart.defId, hp: round(cart.hp), state: cart.behaviors.map((b) => b.save()), x: round(at.x), y: round(at.y), heading: round(heading) } : undefined;
}

function restoreCart(world: World, saved: NonNullable<SaveData['cart']>): void {
  const cart = new Structure(world.nextId(), saved.id, Math.floor(saved.x), Math.floor(saved.y), 0);
  cart.hp = saved.hp;
  restoreState(cart, saved.state);
  world.towing.follow(cart, saved, saved.heading);
}

const restoreState = (s: Structure, states: readonly unknown[]): void => s.behaviors.forEach((b, i) => { if (states[i] !== null && states[i] !== undefined) b.load(states[i]); });

export function deserialize(data: SaveData): World {
  const world = new World(data.seed + Math.floor(data.hours * 1000));
  world.clock.hours = data.hours;
  [world.weather.state, world.weather.until] = data.weather;
  [...data.ground].forEach((code, i) => world.ground.fill({ x: i % world.ground.size, y: Math.floor(i / world.ground.size), w: 1, h: 1 }, CODE_GROUNDS[code as keyof typeof CODE_GROUNDS]));
  restorePlayer(world, data.player);
  data.structures.forEach(([id, x, y, rot, hp, on, wild, states, turned]) => {
    const s = world.addStructure(id, x, y, rot, wild === 1);
    s.settle(x, y, rot, turned === 1);
    // Rubble walls were once stronger.
    s.hp = Math.min(hp, s.def.hp);
    s.on = on === 1;
    restoreState(s, states);
  });
  data.nodes.forEach(([id, x, y, rot, hp, searched, given]) => {
    const node = world.addNode(id, x, y, rot);
    node.hp = hp;
    node.searched = searched === 1;
    Object.assign(node.given, given);
  });
  world.zombies = data.zombies.map(([kind, x, y, hp, horde]) => Object.assign(new Zombie(world.nextId(), kind, x, y, horde === 1, world.rng.next()), { hp }));
  // A horde saved halfway resumes with the waves that were missing.
  world.horde.plan = structuredClone(data.horde?.plan ?? null);
  world.horde.active = data.horde?.active === true || world.zombies.some((z) => z.horde);
  if (data.night) world.night.load(data.night);
  world.cartography.load(data.markers ?? []);
  if (data.cart) restoreCart(world, data.cart);
  world.deliveries = [...data.deliveries ?? []];
  world.checkpoint.due = data.checkpointDue === true;
  [world.objectives.index, world.objectives.progress] = data.objective;
  return world;
}

function restorePlayer(world: World, saved: SaveData['player']): void {
  const { player } = world;
  Object.assign(player, { x: saved.x, y: saved.y, kills: saved.kills });
  Object.assign(player.vitals, saved.vitals);
  Object.assign(player.novelty, saved.novelty);
  player.bag.entries().forEach(([id, qty]) => player.bag.take(id, qty));
  Object.entries(saved.bag).forEach(([id, qty]) => player.bag.add(id, qty));
  player.gears.push(...saved.gears.map((gear) => Gear.from(gear)));
  player.equipped = saved.equipped;
}
