import * as THREE from 'three';
import { ZOMBIE_AI } from '../../config/zombies';
import type { Zombie } from '../../domain/model/Zombie';
import type { World } from '../../domain/World';
import { gearModelId, type ModelLibrary } from '../assets/ModelLibrary';
import { BatchSet } from '../core/InstanceBatch';
import { RustMaterial } from '../core/rustMaterial';
import { FigureCrowd } from '../figures/FigureCrowd';
import { FigureLibrary, type FigureModel } from '../figures/FigureLibrary';
import { cadence, GAITS } from '../figures/gaits';
import { type Pose, Skeleton } from '../figures/Skeleton';
import { gaitOf, wardrobe } from '../figures/wardrobe';
import { depthAt } from './pits';

const FLASH_SPEED = 7;
const HERO_SCALE = 1.02;
const SITTING = new Set(['couch', 'hottub', 'book', 'guitar', 'computer']);
const LAMP = { on: new THREE.Color(1, 1, 1), off: new THREE.Color(0.02, 0.02, 0.02) };
/** Seconds to raise or lower the ranged weapon. */
const RAISE_SPEED = 9;

interface Corpse { zombie: Zombie; age: number; facing: number; vx: number; vy: number; phase: number }

/** Stages the survivor and the dead: reads the world, chooses pose and looks, fills the groups. */
export class CharacterView {
  private readonly crowd: FigureCrowd;
  private readonly gear: BatchSet;
  private readonly figures = new FigureLibrary();
  private readonly skeleton = new Skeleton();
  private corpses: Corpse[] = [];
  private readonly flashes = new Map<number, number>();
  private time = 0;
  private phase = 0;
  private ready = 0;
  /** Share of the characters that can already be drawn. */
  get loaded(): number { return this.figures.progress; }
  private blows = 0;
  private world!: World;

  constructor(scene: THREE.Scene, models: ModelLibrary) {
    this.crowd = new FigureCrowd(scene);
    this.gear = new BatchSet(scene, new RustMaterial(), models.get);
  }

  /** Has every sculpted body ready to be drawn, before the first of its kind shows up. */
  prepare(): void { for (const model of this.figures.models) this.crowd.prepare(model); }

  bind(world: World): void {
    this.world = world;
    this.corpses = [];
    this.flashes.clear();
    world.events.on('swing', () => { this.blows += 1; });
    world.events.on('zombieHit', ({ zombie }) => this.flashes.set(zombie.id, 1));
    world.events.on('zombieDied', ({ zombie, angle }) => {
      // No body is left of those that burst.
      if (!zombie.def.burst) this.corpses.push({ zombie, age: 0, facing: angle + Math.PI, vx: Math.cos(angle) * 2.4 + zombie.pushX * 0.4, vy: Math.sin(angle) * 2.4 + zombie.pushY * 0.4, phase: zombie.stride });
    });
  }

  update(focus: THREE.Vector3, radius: number, dt: number): void {
    this.time += dt;
    this.flashes.forEach((v, id) => { if (v <= 0) this.flashes.delete(id); else this.flashes.set(id, v - dt * FLASH_SPEED); });
    this.crowd.begin();
    this.gear.begin();
    this.drawPlayer(dt);
    this.world.zombies.forEach((z) => { if (Math.abs(z.x - focus.x) < radius && Math.abs(z.y - focus.z) < radius) this.drawZombie(z); });
    this.corpses = this.corpses.filter((c) => this.drawCorpse(c, dt));
    this.crowd.end();
    this.gear.end();
  }

  private drawPlayer(dt: number): void {
    const { player } = this.world;
    const model = this.figures.pick('hero');
    if (!model) return;
    const speed = Math.hypot(player.vx, player.vy);
    // When running the stride gets longer, instead of just quicker.
    const gait = speed > 4.2 ? GAITS.dash : GAITS.survivor;
    const backing = player.vx * Math.cos(player.facing) + player.vy * Math.sin(player.facing) < -0.3;
    this.phase += speed * dt * cadence(gait, model.build.thigh + model.build.shin) * (backing ? -1 : 1);
    const ranged = player.gear?.blueprint === 'ranged' && !player.task;
    this.ready += (Number(player.aiming || player.swing < 1) - this.ready) * (1 - Math.exp(-dt * RAISE_SPEED));
    const at = this.playerSpot();
    this.skeleton.wear(model.build).pose({
      x: at.x, y: -depthAt(this.world, at.x, at.y), z: at.y, facing: at.facing, scale: HERO_SCALE, phase: this.phase, speed, time: this.time, gait, arms: ranged ? 'aim' : 'melee', action: player.swing, blow: this.blows, ready: this.ready, crooked: 0,
      flinch: player.hurt * 0.5, mode: this.playerMode(), fall: player.alive ? undefined : 9,
    });
    this.crowd.push(model, this.skeleton, { glow: 0.55, damage: 0, flash: player.hurt * 0.4, grain: 0, palette: { lamp: player.torch && player.alive ? LAMP.on : LAMP.off } });
    if (player.gear && !player.task && player.alive) this.gear.push(gearModelId(player.gear), this.skeleton.weapon.matrixWorld, undefined, 1, 1 - player.gear.condition);
  }

  private playerMode(): Pose['mode'] {
    const { player } = this.world;
    if (player.dodge > 0) return 'dodge';
    if (player.task?.kind === 'sleep') return 'lie';
    if (player.task?.kind === 'activity') return SITTING.has(player.task.id) ? 'sit' : 'work';
    return player.task || this.world.crafting.queue.length > 0 && !player.moving && player.swing >= 1 ? 'work' : undefined;
  }

  /** Whoever sleeps is on the bed, whoever relaxes is on the couch; the others are where they are. */
  private playerSpot(): { x: number; y: number; facing: number } {
    const { player } = this.world;
    const { task } = player;
    if (task?.structure && (task.kind === 'sleep' || task.id === 'couch' || task.id === 'hottub')) {
      const s = task.structure;
      const front = Math.PI / 2 - s.rot * (Math.PI / 2);
// In bed the head is on the pillow, on the left when looking at the bed from the front.
      return { x: s.x, y: s.y, facing: task.kind === 'sleep' ? front - Math.PI / 2 : front };
    }
    if (task?.structure) return { x: player.x, y: player.y, facing: Math.atan2(task.structure.y - player.y, task.structure.x - player.x) };
    return player;
  }

  private drawZombie(z: Zombie): void {
    const model = this.figures.pick(z.kind, z.look);
    if (!model) return;
    const gait = gaitOf(z.kind, z.look);
    const flash = Math.max(0, this.flashes.get(z.id) ?? 0);
    const scale = z.def.scale * (0.95 + z.look * 0.1);
    this.skeleton.wear(model.build).pose({
      x: z.x + (z.shock > 0 ? Math.sin(this.time * 90) * 0.05 : 0), y: -depthAt(this.world, z.x, z.y), z: z.y, facing: z.facing, scale,
      phase: (z.stride * cadence(gait, model.build.thigh + model.build.shin)) / scale + z.look * 9, speed: Math.hypot(z.vx, z.vy) / scale, time: this.time + z.look * 20, gait,
      arms: 'reach', action: z.attack > 0 ? z.attack : 1, crooked: (z.look - 0.5) * 1.5, flinch: flash / Math.sqrt(z.def.mass),
    });
    this.pushZombie(model, z, flash * 0.3);
  }

  private pushZombie(model: FigureModel, z: Zombie, flash: number): void {
    this.crowd.push(model, this.skeleton, { glow: z.alive ? 1.1 : 0, damage: z.burn > 0 ? 0.6 : 0, flash, grain: z.look * 7, palette: wardrobe(z.look) });
  }

  private drawCorpse(c: Corpse, dt: number): boolean {
    c.age += dt;
    const damping = Math.exp(-dt * 5);
    c.vx *= damping;
    c.vy *= damping;
    const { zombie } = c;
    zombie.x += c.vx * dt;
    zombie.y += c.vy * dt;
    const sink = Math.max(0, c.age - ZOMBIE_AI.corpseSeconds) * 0.12;
    const scale = zombie.def.scale * (0.95 + zombie.look * 0.1);
    const model = this.figures.pick(zombie.kind, zombie.look);
    if (!model) return true;
    this.skeleton.wear(model.build).pose({
      x: zombie.x, y: -depthAt(this.world, zombie.x, zombie.y), z: zombie.y, facing: c.facing, scale, phase: c.phase, speed: 0, time: 0, gait: gaitOf(zombie.kind, zombie.look), arms: 'reach', action: 1, crooked: (zombie.look - 0.5) * 1.5,
      // Colossi collapse more slowly.
      fall: c.age * 1.5 / Math.sqrt(scale), fallStyle: Math.floor(zombie.look * 577),
    });
    if (sink > 0) {
      this.skeleton.root.position.y -= sink;
      this.skeleton.root.updateMatrixWorld(true);
    }
    this.pushZombie(model, zombie, Math.max(0, 0.4 - c.age * 3));
    return sink < 0.8;
  }
}
