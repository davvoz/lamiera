import * as THREE from 'three';
import { ZOMBIE_AI } from '../../config/zombies';
import type { Zombie } from '../../domain/model/Zombie';
import type { World } from '../../domain/World';
import { gearModelId, type ModelLibrary } from '../assets/ModelLibrary';
import { BatchSet } from '../core/InstanceBatch';
import { RustMaterial } from '../core/rustMaterial';
import { type Bone, BONES, Skeleton } from './Skeleton';

const PART: Record<Bone, string> = { hips: 'hips', torso: 'torso', head: 'head', armL: 'upperarm', foreL: 'forearm', armR: 'upperarm', foreR: 'forearm', thighL: 'thigh', shinL: 'shin', thighR: 'thigh', shinR: 'shin' };
/** Stracci e pantaloni dei morti: colori spenti, uno sgargiante ogni tanto. */
const SHIRTS = [0x7d8b94, 0x9a5a46, 0x8a8466, 0x5d6f58, 0xa39a88, 0x6b5a78, 0xb0883e, 0x55606e].map((c) => new THREE.Color(c));
const PANTS = [0x4b525c, 0x5b5044, 0x3e4438, 0x6a5f55].map((c) => new THREE.Color(c));
const WHITE = new THREE.Color(1, 1, 1);
const FLASH_SPEED = 7;
/** Pezzi propri di alcuni zombie; gli altri usano quelli comuni. */
const OWN_PARTS: Readonly<Record<string, Partial<Record<Bone, string>>>> = {
  brute: { torso: 'c:brute.torso' },
  screamer: { head: 'c:screamer.head' },
  saboteur: { torso: 'c:saboteur.torso', head: 'c:saboteur.head' },
  bloated: { torso: 'c:bloated.torso', head: 'c:bloated.head' },
  colossus: { torso: 'c:colossus.torso', head: 'c:colossus.head', armL: 'c:colossus.upperarm', armR: 'c:colossus.upperarm' },
};
/** Chi ha un corpo riconoscibile non prende il colore degli stracci. */
const OWN_COLORS = new Set(['saboteur', 'bloated', 'colossus']);
const LEAN: Readonly<Record<string, number>> = { runner: 0.42, saboteur: 0.34, bloated: 0.06, colossus: 0.12 };

interface Corpse { zombie: Zombie; age: number; facing: number; vx: number; vy: number }
const SITTING = new Set(['couch', 'hottub', 'book', 'guitar', 'computer']);

export class CharacterView {
  private readonly batch: BatchSet;
  private readonly skeleton = new Skeleton();
  private corpses: Corpse[] = [];
  private readonly flashes = new Map<number, number>();
  private readonly matrix = new THREE.Matrix4();
  private readonly grip = new THREE.Matrix4();
  private time = 0;
  private stride = 0;
  private world!: World;

  constructor(scene: THREE.Scene, models: ModelLibrary) { this.batch = new BatchSet(scene, new RustMaterial(), models.get); }

  bind(world: World): void {
    this.world = world;
    this.corpses = [];
    world.events.on('zombieHit', ({ zombie }) => this.flashes.set(zombie.id, 1));
    world.events.on('zombieDied', ({ zombie, angle }) => {
      // Di chi è scoppiato non resta un corpo.
      if (!zombie.def.burst) this.corpses.push({ zombie, age: 0, facing: angle + Math.PI, vx: Math.cos(angle) * 2.4 + zombie.pushX * 0.4, vy: Math.sin(angle) * 2.4 + zombie.pushY * 0.4 });
    });
  }

  update(focus: THREE.Vector3, radius: number, dt: number): void {
    this.time += dt;
    this.flashes.forEach((v, id) => { if (v <= 0) this.flashes.delete(id); else this.flashes.set(id, v - dt * FLASH_SPEED); });
    this.batch.begin();
    this.drawPlayer(dt);
    this.world.zombies.forEach((z) => { if (Math.abs(z.x - focus.x) < radius && Math.abs(z.y - focus.z) < radius) this.drawZombie(z); });
    this.corpses = this.corpses.filter((c) => this.drawCorpse(c, dt));
    this.batch.end();
  }

  private drawPlayer(dt: number): void {
    const { player } = this.world;
    const speed = Math.hypot(player.vx, player.vy);
    this.stride += speed * dt * (player.vx * Math.cos(player.facing) + player.vy * Math.sin(player.facing) < -0.3 ? -1 : 1);
    const ranged = player.gear?.blueprint === 'ranged' && !player.task;
    const mode = this.playerMode();
    const at = this.playerSpot();
    this.skeleton.pose({
      x: at.x, z: at.y, facing: at.facing, scale: 1.04, stride: this.stride, speed, time: this.time, lean: 0.05, arms: ranged ? 'aim' : 'melee', action: player.swing, crooked: 0,
      mode, fall: player.alive ? undefined : 1,
    });
    BONES.forEach((bone) => this.batch.push(`c:hero.${PART[bone]}`, this.skeleton.bones[bone].matrixWorld, WHITE, 0.55, 0, player.hurt * 0.4));
    if (player.gear && !player.task) this.drawGear(ranged);
  }

  private playerMode(): 'sit' | 'lie' | 'dodge' | 'work' | undefined {
    const { player } = this.world;
    if (player.dodge > 0) return 'dodge';
    if (player.task?.kind === 'sleep') return 'lie';
    if (player.task?.kind === 'activity') return SITTING.has(player.task.id) ? 'sit' : 'work';
    return player.task || this.world.crafting.queue.length > 0 && !player.moving && player.swing >= 1 ? 'work' : undefined;
  }

  /** Chi dorme sta sul letto, chi si rilassa sul divano; gli altri dove sono. */
  private playerSpot(): { x: number; y: number; facing: number } {
    const { player } = this.world;
    const { task } = player;
    if (task?.structure && (task.kind === 'sleep' || task.id === 'couch' || task.id === 'hottub')) {
      const s = task.structure;
      const front = Math.PI / 2 - s.rot * (Math.PI / 2);
      return { x: s.x - (task.kind === 'sleep' ? Math.sin(front) * 0.25 : 0), y: s.y + (task.kind === 'sleep' ? Math.cos(front) * 0.25 : 0), facing: task.kind === 'sleep' ? front + Math.PI / 2 : front };
    }
    if (task?.structure) return { x: player.x, y: player.y, facing: Math.atan2(task.structure.y - player.y, task.structure.x - player.x) };
    return player;
  }

  private drawGear(ranged: boolean): void {
    const { gear } = this.world.player;
    if (!gear) return;
    // Il manico esce dal pugno in avanti; l'arma da tiro si allinea alla mira.
    this.grip.makeRotationX(ranged ? 1.6 : 1.35);
    if (ranged) this.grip.setPosition(0.03, 0.02, 0.02);
    this.matrix.multiplyMatrices(this.skeleton.hand.matrixWorld, this.grip);
    this.batch.push(gearModelId(gear), this.matrix, WHITE, 1, 1 - gear.condition);
  }

  private zombieModel(z: Zombie, bone: Bone): string {
    const own = OWN_PARTS[z.kind]?.[bone];
    if (own) return own;
    if (bone === 'torso') return `c:zombie.torso${Math.floor(z.look * 997) % 3}`;
    if (bone === 'head') return `c:zombie.head${Math.floor(z.look * 131) % 3}`;
    return `c:zombie.${PART[bone]}`;
  }

  private drawZombie(z: Zombie): void {
    const speed = Math.hypot(z.vx, z.vy);
    const shiver = z.shock > 0 ? Math.sin(this.time * 90) * 0.05 : 0;
    this.skeleton.pose({
      x: z.x + shiver, z: z.y, facing: z.facing, scale: z.def.scale * (0.95 + z.look * 0.1), stride: z.stride + z.look * 4, speed: Math.min(3, speed * 1.5), time: this.time + z.look * 20,
      lean: LEAN[z.kind] ?? 0.2, arms: 'reach', action: z.attack > 0 ? z.attack : 1, crooked: (z.look - 0.5) * 1.5,
    });
    this.pushZombie(z, Math.max(0, this.flashes.get(z.id) ?? 0) * 0.3);
  }

  private pushZombie(z: Zombie, flash: number): void {
    const shirt = OWN_COLORS.has(z.kind) ? WHITE : SHIRTS[Math.floor(z.look * 1009) % SHIRTS.length];
    const pants = PANTS[Math.floor(z.look * 499) % PANTS.length];
    const burnt = z.burn > 0 ? 0.6 : 0;
    BONES.forEach((bone) => {
      const legs = bone === 'hips' || bone.startsWith('thigh') || bone.startsWith('shin');
      const bare = bone === 'head' || bone.startsWith('fore') ? WHITE : shirt;
      this.batch.push(this.zombieModel(z, bone), this.skeleton.bones[bone].matrixWorld, legs ? pants : bare, z.alive ? 1.1 : 0, burnt, flash);
    });
  }

  private drawCorpse(c: Corpse, dt: number): boolean {
    c.age += dt;
    const damping = Math.exp(-dt * 5);
    c.vx *= damping;
    c.vy *= damping;
    c.zombie.x += c.vx * dt;
    c.zombie.y += c.vy * dt;
    const sink = Math.max(0, c.age - ZOMBIE_AI.corpseSeconds) * 0.12;
    this.skeleton.pose({ x: c.zombie.x, z: c.zombie.y, facing: c.facing, scale: c.zombie.def.scale, stride: 0, speed: 0, time: 0, lean: 0, arms: 'swing', action: 1, crooked: (c.zombie.look - 0.5) * 1.5, fall: c.age * 1.7 });
    if (sink > 0) this.skeleton.root.position.y = -sink;
    if (sink > 0) this.skeleton.root.updateMatrixWorld(true);
    this.pushZombie(c.zombie, Math.max(0, 0.4 - c.age * 3));
    return sink < 0.5;
  }
}
