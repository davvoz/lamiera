import type { BehaviorConfig } from '../../config/types';
import type { Structure } from '../model/Structure';
import type { Behavior } from './Behavior';
import { TrapBehavior, TurretBehavior } from './defense';
import { BatteryBehavior, BurnerBehavior, GeneratorBehavior, PoleBehavior } from './energy';
import { PlanterBehavior, ProducerBehavior } from './farming';
import { PitBehavior } from './pit';
import { ActivityBehavior, AuraBehavior, BedBehavior, DoorBehavior, LightBehavior, LureBehavior, ReceiverBehavior, StationBehavior, StorageBehavior, TowBehavior } from './utility';

type Factories = { [K in BehaviorConfig['kind']]: new (owner: Structure, config: Extract<BehaviorConfig, { kind: K }>) => Behavior };

/** The only place where a `kind` from the configuration becomes a class. */
const FACTORIES: Factories = {
  storage: StorageBehavior, station: StationBehavior, door: DoorBehavior, light: LightBehavior, aura: AuraBehavior, lure: LureBehavior, receiver: ReceiverBehavior,
  activity: ActivityBehavior, bed: BedBehavior, burner: BurnerBehavior, generator: GeneratorBehavior, battery: BatteryBehavior, pole: PoleBehavior,
  producer: ProducerBehavior, planter: PlanterBehavior, trap: TrapBehavior, turret: TurretBehavior, pit: PitBehavior, tow: TowBehavior,
};

export function createBehavior(owner: Structure, config: BehaviorConfig): Behavior {
  const Factory = FACTORIES[config.kind] as new (owner: Structure, config: BehaviorConfig) => Behavior;
  return new Factory(owner, config);
}
