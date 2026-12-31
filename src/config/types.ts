/** Shape of the game data. The files in this folder contain data only. */
export type Cost = Readonly<Record<string, number>>;
export type VitalId = 'health' | 'hunger' | 'thirst' | 'energy' | 'morale';
export type VitalChange = Readonly<Partial<Record<VitalId, number>>>;

export type ItemCategory = 'raw' | 'part' | 'food' | 'med' | 'ammo' | 'tool';
export interface ItemDef {
  readonly cat: ItemCategory;
  readonly weight: number;
  /** Heavy stuff: with a cart in tow it goes there instead of into the bag. */
  readonly bulk?: boolean;
  /** Effect when consumed. Absent: it is not used directly. */
  readonly use?: VitalChange;
}

export type StationId = 'campfire' | 'workbench' | 'forge' | 'ebench' | 'chem' | 'mixer';
export interface RecipeDef {
  readonly out: string;
  readonly qty: number;
  readonly cost: Cost;
  readonly station?: StationId;
  readonly time: number;
}

export type StructureCategory = 'build' | 'defense' | 'power' | 'living' | 'work' | 'leisure' | 'decor';
export type Layer = 'floor' | 'body' | 'roof';

export interface StorageConfig { readonly kind: 'storage'; readonly capacity: number; /** How many tools and weapons fit, on top of everything else. */ readonly gears: number }
export interface StationConfig { readonly kind: 'station'; readonly id: StationId }
export interface DoorConfig { readonly kind: 'door' }
export interface GeneratorConfig { readonly kind: 'generator'; readonly watts: number; readonly fuel?: { readonly item: string; readonly seconds: number }; readonly source: 'fuel' | 'sun' | 'wind'; readonly noise: number }
export interface BatteryConfig { readonly kind: 'battery'; readonly capacity: number }
export interface PoleConfig { readonly kind: 'pole'; readonly range: number }
export interface LightConfig { readonly kind: 'light'; readonly color: number; readonly intensity: number; readonly radius: number; readonly height: number; readonly flicker?: boolean }
export interface BurnerConfig { readonly kind: 'burner'; readonly fuel: string; readonly seconds: number; readonly start: number }
export interface AuraConfig { readonly kind: 'aura'; readonly radius: number; readonly morale: number; readonly cap: number; readonly noise: number }
export interface ActivityConfig { readonly kind: 'activity'; readonly id: string; readonly gain: number; readonly seconds: number; readonly noise: number; readonly effects?: VitalChange; readonly minigame?: 'snake' | 'breaker' }
export interface BedConfig { readonly kind: 'bed'; readonly rate: number }
export interface ProducerConfig { readonly kind: 'producer'; readonly out: string; readonly input?: string; readonly seconds: number; readonly cap: number; readonly when: 'rain' | 'always' }
export interface PlanterConfig { readonly kind: 'planter'; readonly out: string; readonly qty: number; readonly seconds: number; readonly water: string }
export interface TrapConfig { readonly kind: 'trap'; readonly damage: number; readonly interval: number; readonly slow: number; readonly wear: number; readonly shock?: number; readonly blast?: number }
export interface TurretConfig { readonly kind: 'turret'; readonly range: number; readonly damage: number; readonly interval: number; readonly ammo: string; readonly magazine: number; readonly noise: number }
export interface LureConfig { readonly kind: 'lure'; readonly noise: number }
/** Listening to it up close reveals the make-up of tonight's horde. */
export interface ReceiverConfig { readonly kind: 'receiver'; readonly radius: number }

/**
 * A trench. `slow` and `soaked`: share of the speed left to whoever crosses it, dry or full of water.
 * `fire`: damage per `interval`, to zombies and to the player; `seconds` a full trench burns; `spread`, how long it takes to light the next tile.
 */
export interface PitConfig {
  readonly kind: 'pit'; readonly slow: number; readonly soaked: number;
  readonly fire: { readonly damage: number; readonly player: number; readonly interval: number; readonly seconds: number; readonly spread: number };
}
/** Can be pulled along by the player. */
export interface TowConfig { readonly kind: 'tow' }

export type BehaviorConfig = StorageConfig | StationConfig | DoorConfig | GeneratorConfig | BatteryConfig | PoleConfig | LightConfig | BurnerConfig
  | AuraConfig | ActivityConfig | BedConfig | ProducerConfig | PlanterConfig | TrapConfig | TurretConfig | LureConfig | ReceiverConfig | PitConfig | TowConfig;

export interface StructureDef {
  readonly cat: StructureCategory;
  readonly layer: Layer;
  readonly size: readonly [number, number];
  readonly hp: number;
  readonly cost: Cost;
  readonly solid: boolean;
  /** Joins neighbours of the same group and, if it `seals`, closes off a room. */
  readonly joins?: boolean;
  readonly seals?: boolean;
  /** A wall piece with a single direction, such as doors and windows. */
  readonly panel?: boolean;
  /** Projectiles pass over or through it. */
  readonly low?: boolean;
  /** Can be built with bare hands. */
  readonly bare?: boolean;
  /** Part of the ruined world: it does not appear in the menu. */
  readonly hidden?: boolean;
  /** Won with the weekly missions: until then it is not in the menu. */
  readonly prize?: boolean;
  /** A hole in the ground: it is dug with a shovel, crossed on foot and filled in, never moved. */
  readonly dug?: boolean;
  /** Placed by dragging. */
  readonly drag?: boolean;
  readonly watts?: number;
  readonly beauty?: number;
  readonly behaviors?: readonly BehaviorConfig[];
}

export interface GearStats {
  damage: number; speed: number; reach: number; knockback: number; durability: number;
  chop: number; smash: number; salvage: number; dig: number; build: number;
  burn: number; shock: number; noise: number; pellets: number; spread: number; velocity: number;
}
export interface PartDef {
  readonly blueprint: 'melee' | 'ranged';
  readonly slot: string;
  readonly cost: Cost;
  readonly station?: StationId;
  readonly add?: Partial<GearStats>;
  readonly mul?: Partial<GearStats>;
  readonly ammo?: string;
  readonly auto?: boolean;
}
export interface BlueprintDef { readonly slots: readonly string[]; readonly base: GearStats }

export type ToolStat = 'chop' | 'smash' | 'salvage' | 'dig';
export interface NodeDef {
  readonly size: readonly [number, number];
  readonly hp: number;
  readonly tool: ToolStat;
  readonly yields: Cost;
  readonly solid: boolean;
  /** Searched by holding down Interact. */
  readonly loot?: string;
  readonly searchSeconds?: number;
  /** Picked up by hand in one go; with `loot`, it also gives what is in the table. */
  readonly pick?: boolean;
  /** What turns up once it is brought down, on top of the yields: a loot table. */
  readonly buried?: string;
  /** The structure left in its place. */
  readonly becomes?: string;
}
export interface LootTable { readonly rolls: readonly [number, number]; readonly items: readonly (readonly [string, number, number, number])[] }

export interface ZombieDef {
  readonly hp: number; readonly speed: number; readonly damage: number; readonly interval: number;
  readonly radius: number; readonly scale: number; readonly sight: number; readonly structureDamage: number;
  readonly mass: number; readonly scream?: number;
  /** During a horde it looks for running machines and lights instead of the player. */
  readonly saboteur?: boolean;
  /** Damage taken off every hit received. Fire ignores it. */
  readonly armor?: number;
  readonly burst?: Blast;
  /** The pile it always leaves after a horde, instead of the common one. */
  readonly spoils?: string;
}
/** Damage of a blast at its center, by who suffers it. */
export interface Blast { readonly radius: number; readonly zombies: number; readonly player: number; readonly structures: number }

/** [zombie type, weight] */
export type HordeMix = readonly (readonly [string, number])[];
export interface HordeKindDef {
  /** First night on which it can happen, and the last one if there is one. */
  readonly from: number;
  readonly until?: number;
  readonly weight: number;
  /** Multiplies the number of zombies of the night. */
  readonly size: number;
  readonly sides: 1 | 2;
  /** Who is coming is no secret, even without a radio. */
  readonly known?: boolean;
  /** Absent: the normal mix for that night. */
  readonly mix?: HordeMix;
  readonly boss?: string;
  readonly weather?: { readonly state: 'fog' | 'rain'; readonly hours: number };
}
/** Something to do a number of times. `on` is a domain event; `match`, who or what it must be about: one of these. */
export interface GoalDef { readonly id: string; readonly on: string; readonly match?: string | readonly string[]; readonly count: number }
/** `milestone`: rare and hard-won, worth telling the site that hosts the game. */
export interface ObjectiveDef extends GoalDef { readonly match?: string; readonly milestone?: boolean }
/** Counted for a lifetime, across all the games. `tiers`: how many for bronze, silver and gold. */
export interface MedalDef extends Omit<GoalDef, 'count'> { readonly tiers: readonly [number, number, number] }
export type CrateGrade = 'common' | 'rich';
export interface CrateDef { readonly things: number; readonly pool: readonly (readonly [item: string, fewest: number, most: number])[] }
/** `xp`: points needed in all. `crate`: the one it comes with; the first rank has none. */
export interface RankDef { readonly id: string; readonly xp: number; readonly crate?: CrateGrade }
/** `after`: the objective to reach before it can be asked. */
export interface MissionDef extends GoalDef { readonly after?: string }
