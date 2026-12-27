import * as THREE from 'three';
import { BUILDING } from '../../config/balance';
import { TrapBehavior, TurretBehavior } from '../../domain/behaviors/defense';
import { GeneratorBehavior } from '../../domain/behaviors/energy';
import { PlanterBehavior } from '../../domain/behaviors/farming';
import { DoorBehavior, StorageBehavior } from '../../domain/behaviors/utility';
import type { Structure } from '../../domain/model/Structure';
import { panelTurn, wallSides } from '../../domain/systems/orientation';
import type { World } from '../../domain/World';
import { DRUM, WHEEL } from '../assets/earthModels';
import type { ModelLibrary } from '../assets/ModelLibrary';
import { BatchSet } from '../core/InstanceBatch';
import { RustMaterial } from '../core/rustMaterial';
import { bankCorners, bankSides, depthAt } from './pits';
import { HALF } from './structureParts';

interface Pose { x: number; y: number; z: number; turn: number; glow: number; damage: number; flash: number; tilt: number }
/** Offset from the pose of the structure. */
interface Offset { dx?: number; dy?: number; dz?: number; turn?: number; roll?: number; /** Tilt towards the front. */ pitch?: number; scale?: number; batch?: BatchSet }
type Painter = (s: Structure, pose: Pose) => void;

/** Draws every visible structure. The animated cases are painters registered by name. */
export class StructureView {
  private readonly solid: BatchSet;
  private readonly roof: BatchSet;
  private readonly roofMaterial = new RustMaterial();
  private readonly hits = new Map<number, number>();
  private readonly fresh = new Map<number, number>();
  private readonly matrix = new THREE.Matrix4();
  private readonly local = new THREE.Matrix4();
  private readonly spin = new THREE.Euler();
  private readonly quaternion = new THREE.Quaternion();
  private readonly doors = new Map<number, number>();
  private time = 0;
  private world!: World;

  constructor(scene: THREE.Scene, models: ModelLibrary) {
    this.solid = new BatchSet(scene, new RustMaterial({ cutaway: true }), models.get);
    this.roof = new BatchSet(scene, this.roofMaterial, models.get);
  }

  bind(world: World): void {
    this.world = world;
    this.hits.clear();
    this.fresh.clear();
    world.events.on('structureHit', ({ structure }) => this.hits.set(structure.id, 1));
    world.events.on('placed', ({ structure }) => this.fresh.set(structure.id, 1));
    world.events.on('structureMoved', ({ structure }) => this.fresh.set(structure.id, 0.6));
  }

  update(visible: readonly Structure[], dt: number, hideRoof: boolean): void {
    this.time += dt;
    const fade = this.roofMaterial.own.uFade;
    fade.value += ((hideRoof ? 0 : 1) - fade.value) * (1 - Math.exp(-dt * 9));
    for (const map of [this.hits, this.fresh]) map.forEach((v, id) => { if (v <= 0) map.delete(id); else map.set(id, v - dt * 3.5); });
    this.solid.begin();
    this.roof.begin();
    visible.forEach((s) => this.draw(s));
    this.drawTowed();
    this.solid.end();
    this.roof.end();
    this.roof.castShadow(!hideRoof);
  }

  private draw(s: Structure): void {
    const hit = Math.max(0, this.hits.get(s.id) ?? 0);
    const drop = Math.max(0, this.fresh.get(s.id) ?? 0);
    const pose: Pose = {
      x: s.x + Math.sin(this.time * 70 + s.id) * hit * 0.05, z: s.y, y: drop * drop * 0.5,
      turn: s.rot * HALF, glow: s.active ? 1 : 0, damage: 1 - s.hp / s.def.hp, flash: hit * 0.25 + drop * 0.35, tilt: Math.sin(this.time * 50) * hit * 0.03,
    };
    if (s.def.joins && !s.def.panel) this.wall(s, pose);
    else (this.painters[s.defId] ?? this.plain)(s, pose);
  }

  /** The cart in tow is not on the grid: it is wherever it has been dragged. */
  private drawTowed(): void {
    const { cart, at, heading } = this.world.towing;
    if (cart) this.painters.cart(cart, { x: at.x, z: at.y, y: -depthAt(this.world, at.x, at.y), turn: -heading, glow: 0, damage: 1 - cart.hp / cart.def.hp, flash: 0, tilt: 0 });
  }

  private readonly plain: Painter = (s, pose) => {
    if (s.def.layer === 'floor') { this.put(`s:${s.defId}#${(s.rect.x * 7 + s.rect.y * 13) % 3}`, pose); return; }
    if (s.def.layer === 'roof') { this.put(`s:${s.defId}#${(s.rect.x * 5 + s.rect.y * 3) % 4}`, pose, { dy: BUILDING.roofHeight + pose.y, batch: this.roof }); return; }
    if (s.def.panel) pose.turn = panelTurn(this.world, s) * HALF;
    this.put(`s:${s.defId}`, pose);
  };

  private wall(s: Structure, pose: Pose): void {
    const { x, y } = s.rect;
    const variant = `#${(x * 3 + y * 5) % 3}`;
    pose.turn = 0;
    this.put(`s:${s.defId}.post${variant}`, pose);
    wallSides(this.world, s).forEach((side) => this.put(`s:${s.defId}.arm${variant}`, pose, { turn: side * HALF }));
  }

  private readonly door: Painter = (s, pose) => {
    pose.turn = panelTurn(this.world, s) * HALF;
    const goal = s.find(DoorBehavior)?.open ? 1 : 0;
    const angle = (this.doors.get(s.id) ?? 0) + (goal - (this.doors.get(s.id) ?? 0)) * 0.18;
    this.doors.set(s.id, angle);
    this.put(`s:${s.defId}frame`, pose);
    this.put(`s:${s.defId}leaf`, pose, { dx: -0.4, turn: angle * 1.75 });
  };

  private readonly turret = (base: string, head: string, height: number): Painter => (s, pose) => {
    this.put(base, pose);
    const turret = s.find(TurretBehavior);
    const angle = turret?.angle ?? 0;
    pose.turn = 0;
    const kick = (turret?.recoil ?? 0) * 0.07;
    this.put(head, pose, { dx: -Math.cos(angle) * kick, dy: height + pose.y, dz: -Math.sin(angle) * kick, turn: -angle });
  };

  private readonly painters: Readonly<Record<string, Painter>> = {
    wooddoor: this.door, metaldoor: this.door, olddoor: this.door,
    turret: this.turret('s:turretbase', 's:turrethead', 0.75),
    ballista: this.turret('s:ballistabase', 's:ballistahead', 0.78),
    windmill: (_, pose) => {
      this.put('s:windmillbase', pose);
      this.put('s:windmillblades', pose, { dy: 2.95 + pose.y, dz: 0.24, roll: this.time * (2 + this.world.weather.wind * 5) });
    },
    trench: ({ rect }, pose) => {
      Object.assign(pose, { x: rect.x + 0.5, y: 0, turn: 0, damage: 0, flash: 0, tilt: 0 });
      const variant = `#${(rect.x * 3 + rect.y * 5) % 3}`;
      this.put(`s:trench.floor${variant}`, pose);
      bankSides(this.world, rect.x, rect.y).forEach((side) => this.put(`s:trench.wall${variant}`, pose, { turn: side * HALF }));
      bankCorners(this.world, rect.x, rect.y).forEach((side) => this.put('s:trench.corner', pose, { turn: side * HALF }));
    },
    cart: (s, pose) => {
      this.put('s:cartbody', pose);
      const roll = s === this.world.towing.cart ? -this.world.towing.rolled / WHEEL.radius : 0;
      for (const side of [-1, 1]) this.put('s:cartwheel', pose, { dx: WHEEL.x, dy: WHEEL.y + pose.y, dz: WHEEL.z * side, roll });
      const load = s.find(StorageBehavior)?.inventory;
      if (load && load.weight > 0) this.put('s:cartload', pose, { dy: 0.4 + Math.min(1, load.weight / load.capacity) * 0.2 + pose.y });
    },
    mixer: (s, pose) => {
      const mixing = s.active && this.world.crafting.queue[0]?.id === 'concrete';
      if (mixing) pose.y += Math.sin(this.time * 47) * 0.006;
      this.put('s:mixerbase', pose);
      this.put('s:mixerdrum', pose, { dy: DRUM.y + pose.y, pitch: DRUM.tilt, roll: mixing ? this.time * 3.4 : 0 });
    },
    sawtrap: (s, pose) => {
      this.put('s:sawtrap', pose);
      const slide = s.active ? Math.sin(this.time * 4) * 0.26 : 0;
      this.put('s:sawblade', pose, { dx: slide, dy: 0.16 + (s.find(TrapBehavior)?.pulse ?? 0) * 0.05, roll: s.active ? this.time * 25 : 0 });
    },
    generator: (s, pose) => {
      if (s.find(GeneratorBehavior)?.running) { pose.y += Math.sin(this.time * 58) * 0.008; pose.tilt += Math.sin(this.time * 43) * 0.007; } else pose.glow = 0;
      this.put('s:generator', pose);
    },
    planter: (s, pose) => {
      this.put('s:planter', pose);
      const growth = s.find(PlanterBehavior)?.growth ?? -1;
      if (growth < 0) return;
      for (let i = 0; i < 8; i++) this.put('s:crop', pose, { dx: -0.66 + (i % 4) * 0.44, dy: 0.2, dz: i < 4 ? -0.18 : 0.2, turn: i * 1.7, scale: 0.25 + growth * 1.15 });
    },
  };

  /** Places a model in the structure's local coordinates; unless told otherwise it is centered, at the height of the pose. */
  private put(id: string, pose: Pose, { dx = 0, dy = pose.y, dz = 0, turn = 0, roll = 0, pitch = 0, scale = 1, batch = this.solid }: Offset = {}): void {
    this.quaternion.setFromEuler(this.spin.set(pose.tilt, pose.turn, pose.tilt * 0.6));
    this.matrix.compose(ORIGIN.set(pose.x, 0, pose.z), this.quaternion, ONE);
    this.quaternion.setFromEuler(this.spin.set(pitch, turn, roll));
    this.local.compose(OFFSET.set(dx, dy, dz), this.quaternion, SCALE.setScalar(scale));
    batch.push(id, this.matrix.multiply(this.local), undefined, pose.glow, pose.damage, pose.flash);
  }
}
const ORIGIN = new THREE.Vector3();
const OFFSET = new THREE.Vector3();
const SCALE = new THREE.Vector3(1, 1, 1);
const ONE = new THREE.Vector3(1, 1, 1);
