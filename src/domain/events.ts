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
  /** Spostata o girata, con tutto ciò che contiene. */
  structureMoved: { structure: Structure };
  structureHit: { structure: Structure; amount: number };
  repaired: { structure: Structure };
  /** Riparazione di tutto il rifugio in una volta. */
  mended: MendPlan;
  /** Un segnaposto piantato sulla mappa, o col simbolo cambiato. */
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
  /** Il giocatore ha ordinato qualcosa a cui non si arriva. */
  unreachable: Record<string, never>;
  /** È arrivato, ma non può farlo: ecco perché. */
  refused: { problem: HandlingProblem };
  footstep: { x: number; y: number };
  impact: { x: number; y: number; angle: number; kind: ImpactKind };
  explosion: { x: number; y: number; radius: number; gore: boolean };
  zombieHit: { zombie: Zombie; damage: number; angle: number };
  /** `by`: `player`, il tipo di difesa che l'ha finito, o null se è scoppiato da solo. */
  zombieDied: { zombie: Zombie; angle: number; by: string | null };
  zombieScream: { zombie: Zombie };
  zombieAttack: { zombie: Zombie };
  playerHurt: { amount: number };
  playerDied: Record<string, never>;
  /** All'alba di una notte d'orda: che orda sarà e da dove. */
  hordeForecast: { plan: HordePlan };
  /** La radio ha rivelato la composizione. */
  hordeIntel: { plan: HordePlan };
  hordeSoon: { plan: HordePlan; hours: number };
  hordeStart: { plan: HordePlan };
  hordeEnd: { size: number };
  dawn: { day: number };
  /** È il momento di salvare. */
  checkpoint: { day: number };
  /** È l'alba ma l'orda non è finita: si salverà dopo. */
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
