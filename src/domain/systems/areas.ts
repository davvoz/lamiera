import { MORALE, PLAYER, POWER, WEATHER } from '../../config/balance';
import { STRUCTURES } from '../../config/structures';
import type { BehaviorConfig } from '../../config/types';
import { BatteryBehavior, GeneratorBehavior, PoleBehavior } from '../behaviors/energy';
import { distToRect, type Point, type Rect } from '../core/math';
import type { Structure } from '../model/Structure';
import type { World } from '../World';

export type AreaKind = 'store' | 'craft' | 'shoot' | 'blast' | 'power' | 'mood' | 'noise' | 'light' | 'beauty';
/** How far a structure makes itself felt, in tiles: from its edge or from its centre, as the rule that uses it measures. */
export interface Area { readonly kind: AreaKind; readonly radius: number; readonly from: 'edge' | 'centre' }
/** An area on the ground: everything within `radius` of the rectangle, which is a point when measured from the centre. */
export interface Zone extends Rect { readonly radius: number }

const NODES = [GeneratorBehavior, BatteryBehavior, PoleBehavior];
const NODE_KINDS: readonly BehaviorConfig['kind'][] = ['generator', 'battery', 'pole'];
/** Areas in which it matters whether the player is inside. */
const PERSONAL: readonly AreaKind[] = ['store', 'craft', 'mood', 'beauty'];

function areaOfBehavior(config: BehaviorConfig, first: boolean, sight: number): Area | null {
  switch (config.kind) {
    case 'storage': return { kind: 'store', radius: PLAYER.storageRange, from: 'edge' };
    case 'station': return { kind: 'craft', radius: PLAYER.craftRange, from: 'edge' };
    case 'turret': return { kind: 'shoot', radius: config.range * sight, from: 'centre' };
    case 'trap': return config.blast ? { kind: 'blast', radius: config.blast, from: 'centre' } : null;
    case 'generator': case 'battery': case 'pole': return { kind: 'power', radius: POWER.attach, from: 'centre' };
    case 'aura': return { kind: 'mood', radius: config.radius, from: 'centre' };
    case 'lure': return { kind: 'noise', radius: config.noise, from: 'centre' };
    // The glow of a screen or of a forge is only a detail.
    case 'light': return first ? { kind: 'light', radius: config.radius, from: 'centre' } : null;
    default: return null;
  }
}

/** The area of a type of structure, the most important if it has several; null if it only works where it stands. */
export function areaOf(world: World, defId: string): Area | null {
  const def = STRUCTURES[defId];
  const sight = world.weather.state === 'fog' ? WEATHER.fogSight : 1;
  for (const [i, config] of (def.behaviors ?? []).entries()) {
    const area = areaOfBehavior(config, i === 0, sight);
    if (area) return area;
  }
  return def.cat === 'decor' && def.beauty ? { kind: 'beauty', radius: MORALE.beautyRadius, from: 'centre' } : null;
}

export function zoneOf({ radius, from }: Area, rect: Rect): Zone {
  return from === 'edge' ? { ...rect, radius } : { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, w: 0, h: 0, radius };
}
export const within = (zone: Zone, p: Point): boolean => distToRect(p, zone) < zone.radius;
export const isPersonal = ({ kind }: Area): boolean => PERSONAL.includes(kind);

const isNode = (defId: string): boolean => (STRUCTURES[defId].behaviors ?? []).some(({ kind }) => NODE_KINDS.includes(kind));
/** Does it have to be connected to something to do its job? */
export const wantsPower = (defId: string): boolean => STRUCTURES[defId].watts !== undefined || isNode(defId);

/** Where a structure would be connected to what already carries power. `moving`: the one being moved does not count. */
export function supplyZones(world: World, defId: string, moving: Structure | null = null): Zone[] {
  if (!wantsPower(defId)) return [];
  const radius = isNode(defId) ? POWER.link : POWER.attach;
  return [...world.structures.values()].filter((s) => s !== moving && NODES.some((type) => s.has(type)))
    .map((s) => ({ x: s.x, y: s.y, w: 0, h: 0, radius }));
}
