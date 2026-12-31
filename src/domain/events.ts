import type { Gear } from './model/Gear';
import type { ResourceNode } from './model/ResourceNode';
import type { Structure } from './model/Structure';
import type { Zombie } from './model/Zombie';
import type { HandlingProblem } from './systems/Building';
import type { Marker } from './systems/Cartography';
import type { HordePlan } from './systems/hordePlan';
import type { MendPlan } from './systems/Maintenance';
import type { StationId } from '../config/types';

export type Tone = 'info' | 'good' | 'warn' | 'bad';
export type ImpactKind = 'wood' | 'metal' | 'stone' | 'flesh' | 'ground';

export interface GameEvents {
  gain: { id: string; qty: number; x: number; y: number };
  consumed: { id: string };
  assembled: { id: string; blueprint: string; gear: Gear };
  crafted: { id: string; qty: number };
  gearBroken: { gear: Gear };
  placed: { id: string; structure: Structure };
  structureRemoved: { structure: Structure; destroyed: boolean };
  /** Moved or rotated, with everything it contains. */
  structureMoved: { structure: Structure };
  /** The cart is taken in tow, or left on the ground again. */
  hitched: { structure: Structure };
  unhitched: { structure: Structure };
  /** A trench catches fire, or is filled with something. */
  ignited: { x: number; y: number };
  poured: { x: number; y: number };
  structureHit: { structure: Structure; amount: number };
  repaired: { structure: Structure };
  /** Repair of the whole shelter at once. */
  mended: MendPlan;
  /** A marker pinned on the map, or given a new symbol. */
  marked: { marker: Marker };
  toggled: { structure: Structure };
  doorMoved: { structure: Structure; open: boolean };
  nodeAdded: { node: ResourceNode };
  nodeHit: { node: ResourceNode; x: number; y: number; tool: string };
  nodeRemoved: { node: ResourceNode };
  searched: { node: ResourceNode };
  swing: { gear: Gear | null };
  shot: { x: number; y: number; angle: number; turret: boolean; core: string };
  dryFire: Record<string, never>;
  dodge: Record<string, never>;
  /** The player ordered something that cannot be reached. */
  unreachable: Record<string, never>;
  /** The player got there but cannot do it: here is why. */
  refused: { problem: HandlingProblem };
  footstep: { x: number; y: number };
  impact: { x: number; y: number; angle: number; kind: ImpactKind };
  explosion: { x: number; y: number; radius: number; gore: boolean };
  zombieHit: { zombie: Zombie; damage: number; angle: number };
  /** `by`: `player`, the type of defense that finished it off, or null if it burst by itself. */
  zombieDied: { zombie: Zombie; angle: number; by: string | null };
  zombieScream: { zombie: Zombie };
  zombieAttack: { zombie: Zombie };
  playerHurt: { amount: number };
  /** `by`: the type of zombie, the need left empty, `fire` or `blast`. `exposed`: a horde killed someone who had no shelter to speak of. */
  playerDied: { by: string; exposed: boolean };
  /** The first zombie is on its way. */
  visitor: { zombie: Zombie };
  /** At dawn of a horde night: which horde it will be and from where. */
  hordeForecast: { plan: HordePlan };
  /** The radio has revealed the make-up. */
  hordeIntel: { plan: HordePlan };
  hordeSoon: { plan: HordePlan; hours: number };
  hordeStart: { plan: HordePlan };
  hordeEnd: { size: number };
  /** The horde that has just ended destroyed nothing of a real shelter. */
  hordeFlawless: { size: number };
  dawn: { day: number };
  /** It is time to save. */
  checkpoint: { day: number };
  /** It is dawn but the horde is not over: saving will happen later. */
  checkpointDelayed: Record<string, never>;
  dusk: { day: number };
  weather: { state: string };
  activityStart: { id: string; structure: Structure };
  activityDone: { id: string; gain: number };
  openStation: { id: StationId; structure: Structure };
  openStorage: { structure: Structure };
  openMinigame: { id: 'snake' | 'breaker'; structure: Structure };
  objective: { id: string };
  message: { id: string; tone: Tone; params?: Record<string, string | number> };
}
