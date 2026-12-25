/** Forma dei dati di gioco. I file di questa cartella contengono solo dati. */
export type Cost = Readonly<Record<string, number>>;
export type VitalId = 'health' | 'hunger' | 'thirst' | 'energy' | 'morale';
export type VitalChange = Readonly<Partial<Record<VitalId, number>>>;

export type ItemCategory = 'raw' | 'part' | 'food' | 'med' | 'ammo' | 'tool';
export interface ItemDef {
  readonly cat: ItemCategory;
  readonly weight: number;
  /** Effetto quando si consuma. Assente: non si usa direttamente. */
  readonly use?: VitalChange;
}

export type StationId = 'campfire' | 'workbench' | 'forge' | 'ebench' | 'chem';
export interface RecipeDef {
  readonly out: string;
  readonly qty: number;
  readonly cost: Cost;
  readonly station?: StationId;
  readonly time: number;
}

export type StructureCategory = 'build' | 'defense' | 'power' | 'living' | 'work' | 'leisure' | 'decor';
export type Layer = 'floor' | 'body' | 'roof';

export interface StorageConfig { readonly kind: 'storage'; readonly capacity: number; /** Quanti attrezzi e armi ci stanno, oltre al resto. */ readonly gears: number }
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
/** Ascoltarla da vicino rivela com'è fatta l'orda della sera. */
export interface ReceiverConfig { readonly kind: 'receiver'; readonly radius: number }

export type BehaviorConfig = StorageConfig | StationConfig | DoorConfig | GeneratorConfig | BatteryConfig | PoleConfig | LightConfig | BurnerConfig
  | AuraConfig | ActivityConfig | BedConfig | ProducerConfig | PlanterConfig | TrapConfig | TurretConfig | LureConfig | ReceiverConfig;

export interface StructureDef {
  readonly cat: StructureCategory;
  readonly layer: Layer;
  readonly size: readonly [number, number];
  readonly hp: number;
  readonly cost: Cost;
  readonly solid: boolean;
  /** Si unisce ai vicini dello stesso gruppo e, se `seals`, chiude una stanza. */
  readonly joins?: boolean;
  readonly seals?: boolean;
  /** Pezzo di muro con un verso solo, come porte e finestre. */
  readonly panel?: boolean;
  /** I proiettili passano sopra o attraverso. */
  readonly low?: boolean;
  /** Si costruisce a mani nude. */
  readonly bare?: boolean;
  /** Fa parte del mondo in rovina: non compare nel menu. */
  readonly hidden?: boolean;
  /** Si piazza trascinando. */
  readonly drag?: boolean;
  readonly watts?: number;
  readonly beauty?: number;
  readonly behaviors?: readonly BehaviorConfig[];
}

export interface GearStats {
  damage: number; speed: number; reach: number; knockback: number; durability: number;
  chop: number; smash: number; salvage: number; build: number;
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

export type ToolStat = 'chop' | 'smash' | 'salvage';
export interface NodeDef {
  readonly size: readonly [number, number];
  readonly hp: number;
  readonly tool: ToolStat;
  readonly yields: Cost;
  readonly solid: boolean;
  /** Si perquisisce tenendo premuto Interagisci. */
  readonly loot?: string;
  readonly searchSeconds?: number;
  /** Si raccoglie a mano in un colpo solo; con `loot`, dà anche ciò che c'è nella tabella. */
  readonly pick?: boolean;
}
export interface LootTable { readonly rolls: readonly [number, number]; readonly items: readonly (readonly [string, number, number, number])[] }

export interface ZombieDef {
  readonly hp: number; readonly speed: number; readonly damage: number; readonly interval: number;
  readonly radius: number; readonly scale: number; readonly sight: number; readonly structureDamage: number;
  readonly mass: number; readonly scream?: number;
  /** Nell'orda cerca macchine e luci accese invece del giocatore. */
  readonly saboteur?: boolean;
  /** Danno tolto a ogni colpo ricevuto. Il fuoco lo ignora. */
  readonly armor?: number;
  readonly burst?: Blast;
  /** Il mucchio che lascia sempre dopo un'orda, al posto di quello comune. */
  readonly spoils?: string;
}
/** Danni di uno scoppio al centro, per chi li subisce. */
export interface Blast { readonly radius: number; readonly zombies: number; readonly player: number; readonly structures: number }

/** [tipo di zombie, peso] */
export type HordeMix = readonly (readonly [string, number])[];
export interface HordeKindDef {
  /** Prima notte in cui può capitare. */
  readonly from: number;
  readonly weight: number;
  /** Moltiplica il numero di zombie della notte. */
  readonly size: number;
  readonly sides: 1 | 2;
  /** Assente: il miscuglio normale di quella notte. */
  readonly mix?: HordeMix;
  readonly boss?: string;
  readonly weather?: { readonly state: 'fog' | 'rain'; readonly hours: number };
}
export interface ObjectiveDef { readonly id: string; readonly on: string; readonly match?: string; readonly count: number }
