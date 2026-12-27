import * as THREE from 'three';
import { GeneratorBehavior } from '../../domain/behaviors/energy';
import { dist } from '../../domain/core/math';
import type { ImpactKind } from '../../domain/events';
import type { Structure } from '../../domain/model/Structure';
import type { World } from '../../domain/World';
import type { ModelLibrary } from '../assets/ModelLibrary';
import type { CameraRig } from '../core/CameraRig';
import { BatchSet } from '../core/InstanceBatch';
import { RustMaterial } from '../core/rustMaterial';
import type { Decals } from './Decals';
import type { LightPool } from './LightPool';
import { Particles, type Spray } from './Particles';

const IMPACTS: Record<ImpactKind, { chips: Spray; light?: Spray }> = {
  wood: { chips: { count: 9, color: 0x9a7448, size: 0.09, life: 0.6, speed: 2.4, up: 2.6, gravity: 9 } },
  stone: { chips: { count: 9, color: 0x8d877c, size: 0.1, life: 0.55, speed: 2.3, up: 2.4, gravity: 9 }, light: { count: 3, color: 0xffb060, size: 0.05, life: 0.25, speed: 3, up: 2, gravity: 6 } },
  metal: { chips: { count: 4, color: 0x7a4a2c, size: 0.08, life: 0.5, speed: 2, up: 2, gravity: 9 }, light: { count: 11, color: 0xffb050, size: 0.055, life: 0.35, speed: 4, up: 2.6, gravity: 10 } },
  flesh: { chips: { count: 12, color: 0x4a0f0a, size: 0.11, life: 0.55, speed: 3, up: 1.8, gravity: 10 } },
  ground: { chips: { count: 5, color: 0x6b5138, size: 0.12, life: 0.5, speed: 1, up: 1, gravity: 5 } },
};

/** Flames started at every beat by all the burning trenches in sight, however many tiles they are. */
const TRENCH_FLAMES = 20;
/** Beyond this distance the sparks of a general repair would not be seen. */
const WELD_SIGHT = 18;
/** Height of the barrel when the survivor shoulders a weapon. */
const HERO_AIM = 1.38;

/** Translates the events of the world into particles, flashes, stains and shakes. */
export class Effects {
  private readonly light: Particles;
  private readonly matter: Particles;
  private readonly shots: BatchSet;
  private readonly matrix = new THREE.Matrix4();
  private readonly quaternion = new THREE.Quaternion();
  private readonly position = new THREE.Vector3();
  private readonly scale = new THREE.Vector3(1, 1, 1);
  private world!: World;
  private clock = 0;
  /** Chance that a burning tile starts a flame at this beat. */
  private blaze = 1;

  constructor(scene: THREE.Scene, models: ModelLibrary, private readonly camera: CameraRig, private readonly decals: Decals, private readonly lamps: LightPool) {
    this.light = new Particles(scene, 1400, true);
    this.matter = new Particles(scene, 1600, false);
    this.shots = new BatchSet(scene, new RustMaterial({ glow: 1 }), models.get, { castShadow: false });
  }

  bind(world: World): void {
    this.world = world;
    this.decals.clear();
    const { events } = world;
    events.on('impact', ({ x, y, kind, angle }) => this.impact(x, kind === 'ground' ? 0.12 : 0.8, y, kind, angle));
    events.on('ignited', ({ x, y }) => {
      this.lamps.burst(x, 1, y, 60, 0xff8a2a);
      this.light.emit(x, 0, y, { count: 26, color: 0xff7a24, size: 0.5, life: 0.5, speed: 2.4, up: 2.6, spread: 0.7 });
    });
    events.on('poured', ({ x, y }) => this.matter.emit(x, 0.1, y, { count: 18, color: 0x4a5a58, size: 0.09, life: 0.6, speed: 1.6, up: 2.2, gravity: 9, spread: 0.5, alpha: 0.7 }));
    events.on('zombieHit', ({ zombie, angle }) => {
      this.impact(zombie.x, 1.05 * zombie.def.scale, zombie.y, zombie.def.armor ? 'metal' : 'flesh', angle);
      if (Math.random() < 0.5) this.decals.stain(zombie.x + Math.cos(angle) * 0.6, zombie.y + Math.sin(angle) * 0.6, 0.5 + Math.random() * 0.5);
      if (zombie.shock > 0) this.light.emit(zombie.x, 1, zombie.y, { count: 14, color: 0x6fdcff, size: 0.08, life: 0.25, speed: 4, up: 2, spread: 0.6 });
      this.camera.shake(0.12);
    });
    events.on('zombieDied', ({ zombie }) => { this.decals.stain(zombie.x, zombie.y, 1.2 + Math.random() * 0.6); this.matter.emit(zombie.x, 0.9, zombie.y, { count: 16, color: 0x3c0c08, size: 0.14, life: 0.7, speed: 2.4, up: 2.6, gravity: 9 }); });
    events.on('shot', ({ x, y, angle, core, turret }) => this.muzzle(x, turret ? 1.1 : HERO_AIM, y, angle, core));
    events.on('explosion', ({ x, y, gore }) => { if (gore) this.splatter(x, y); else this.explode(x, y); });
    events.on('footstep', ({ x, y }) => this.matter.emit(x, 0.06, y, { count: 3, color: 0x7d654a, size: 0.26, life: 0.7, speed: 0.3, up: 0.3, grow: 0.3, alpha: 0.22 }));
    events.on('dodge', () => this.matter.emit(world.player.x, 0.1, world.player.y, { count: 12, color: 0x7d654a, size: 0.4, life: 0.8, speed: 1, up: 0.5, grow: 0.5, alpha: 0.3 }));
    events.on('placed', ({ structure }) => this.dust(structure, 12));
    events.on('structureMoved', ({ structure }) => this.dust(structure, 8));
    events.on('structureHit', ({ structure }) => { this.matter.emit(structure.x, 1, structure.y, { count: 5, color: 0x7a5a3a, size: 0.1, life: 0.5, speed: 1.8, up: 1.6, gravity: 8, spread: 0.7 }); });
    events.on('structureRemoved', ({ structure, destroyed }) => { this.dust(structure, destroyed ? 34 : 12); if (destroyed) this.camera.shake(0.35); });
    events.on('nodeRemoved', ({ node }) => { if (!node.def.pick) this.matter.emit(node.x, 0.4, node.y, { count: 14, color: 0x8a7458, size: 0.6, life: 1, speed: 1.2, up: 0.8, spread: node.rect.w * 0.7, grow: 0.6, alpha: 0.35 }); });
    events.on('playerHurt', ({ amount }) => { this.camera.shake(0.25 + amount * 0.012); this.impact(world.player.x, 1.1, world.player.y, 'flesh', 0); });
    events.on('repaired', ({ structure }) => this.weld(structure, 16));
    events.on('mended', ({ targets }) => targets.filter((s) => dist(s, world.player) < WELD_SIGHT).forEach((s) => this.weld(s, 6)));
  }

  private impact(x: number, y: number, z: number, kind: ImpactKind, angle: number): void {
    const { chips, light } = IMPACTS[kind];
    this.matter.emit(x, y, z, { ...chips, angle: kind === 'flesh' ? angle : angle + Math.PI, cone: 2.2 });
    if (light) this.light.emit(x, y, z, { ...light, angle: angle + Math.PI, cone: 2.4 });
  }

  /** Sparks of someone repairing. */
  private weld(s: Structure, count: number): void {
    this.light.emit(s.x, 0.9, s.y, { count, color: 0xffb050, size: 0.06, life: 0.5, speed: 2.4, up: 2.4, gravity: 8, spread: 0.6 });
  }

  private dust(s: Structure, count: number): void {
    this.matter.emit(s.x, 0.25, s.y, { count, color: 0x9a8468, size: 0.55, life: 1, speed: 1.4, up: 0.7, spread: s.rect.w, grow: 0.7, alpha: 0.38 });
  }

  private muzzle(x: number, height: number, y: number, angle: number, core: string): void {
    if (core === 'crossbow') return;
    const heavy = core === 'scattergun';
    const color = core === 'coilgun' ? 0x6fdcff : 0xffb050;
    this.lamps.burst(x, height + 0.1, y, heavy ? 26 : 12, color);
    this.light.emit(x, height, y, { count: heavy ? 22 : 6, color, size: heavy ? 0.24 : 0.14, life: 0.11, speed: heavy ? 8 : 4, angle, cone: heavy ? 0.7 : 0.3 });
    this.matter.emit(x, height, y, { count: heavy ? 8 : 2, color: 0x8a8580, size: 0.3, life: 0.8, speed: 1.4, up: 0.5, angle, cone: 0.8, grow: 0.5, alpha: 0.25 });
    this.camera.shake(heavy ? 0.4 : 0.07);
  }

  private explode(x: number, y: number): void {
    this.lamps.burst(x, 1.5, y, 260);
    this.camera.shake(0.9);
    this.light.emit(x, 0.5, y, { count: 60, color: 0xff8a2a, size: 0.65, life: 0.45, speed: 6, up: 4, spread: 0.5 });
    this.light.emit(x, 0.5, y, { count: 46, color: 0xffc060, size: 0.09, life: 0.9, speed: 9, up: 7, gravity: 12 });
    this.matter.emit(x, 0.5, y, { count: 34, color: 0x2a2522, size: 1.1, life: 2, speed: 2, up: 1.8, spread: 1, grow: 1.5, alpha: 0.5 });
    for (let i = 0; i < 3; i++) this.decals.stain(x, y, 2.4);
  }

  /** A bursting bloater: greenish gas, shreds and a puddle. */
  private splatter(x: number, y: number): void {
    this.lamps.burst(x, 1.2, y, 60, 0xb6e05a);
    this.camera.shake(0.7);
    this.light.emit(x, 0.7, y, { count: 30, color: 0xa8d848, size: 0.5, life: 0.4, speed: 5, up: 3, spread: 0.4 });
    this.matter.emit(x, 0.8, y, { count: 36, color: 0x55201a, size: 0.17, life: 0.9, speed: 5, up: 4.5, gravity: 11 });
    this.matter.emit(x, 0.5, y, { count: 26, color: 0x7d9440, size: 0.95, life: 2.2, speed: 1.8, up: 0.9, spread: 0.8, grow: 1.3, alpha: 0.4 });
    for (let i = 0; i < 4; i++) this.decals.stain(x + (Math.random() - 0.5) * 1.6, y + (Math.random() - 0.5) * 1.6, 1.4 + Math.random());
  }

  update(visible: readonly Structure[], scale: number, dt: number): void {
    this.clock += dt;
    const beat = this.clock > 0.045;
    if (beat) { this.clock = 0; this.blaze = Math.min(1, TRENCH_FLAMES / Math.max(1, visible.filter((s) => s.def.dug && s.active).length)); visible.forEach((s) => this.smoulder(s)); this.ambient(); }
    this.world.zombies.forEach((z) => { if (z.burn > 0 && beat) this.flame(z.x, 0.9, z.y, 2, 0.32); });
    this.drawShots();
    this.light.update(dt, scale);
    this.matter.update(dt, scale);
  }

  private flame(x: number, y: number, z: number, count: number, size: number): void {
    this.light.emit(x, y, z, { count, color: 0xff6a1c, size, life: 0.5, speed: 0.16, up: 1.5, spread: 0.24, grow: -size * 0.6, alpha: 0.6 });
    this.light.emit(x, y, z, { count: 1, color: 0xffc45a, size: size * 0.6, life: 0.32, speed: 0.1, up: 1.2, spread: 0.12, alpha: 0.7 });
  }

  /** Fires, smokestacks and exhausts of running machines. */
  private smoulder(s: Structure): void { if (s.active) this.vents[s.defId]?.(s); }

  private readonly vents: Readonly<Record<string, (s: Structure) => void>> = {
    campfire: (s) => this.bonfire(s, 0.2),
    firebarrel: (s) => this.bonfire(s, 0.85),
    trench: (s) => { if (Math.random() < this.blaze) this.trenchFire(s); },
    stove: (s) => { if (Math.random() < 0.28) this.smoke(s.x + 0.18, 2.35, s.y - 0.18, 0x35302c, 0.2); },
    generator: (s) => { if (s.find(GeneratorBehavior)?.running && Math.random() < 0.45) this.smoke(s.x - 0.6, 1.1, s.y - 0.2, 0x24211f, 0.3); },
    forge: (s) => this.sparks(s, 0.9, 0xff7a24),
    hottub: (s) => { if (Math.random() < 0.5) this.smoke(s.x, 0.6, s.y, 0xcfe4ea, 0.13); },
  };

  private bonfire(s: Structure, height: number): void {
    this.flame(s.x, height, s.y, 2, 0.36);
    this.sparks(s, height + 0.3, 0xff9a3c);
    if (Math.random() < 0.28) this.smoke(s.x, height + 0.9, s.y, 0x35302c, 0.2);
  }

  private trenchFire({ x, y }: Structure): void {
    const [fx, fy] = [x + Math.random() - 0.5, y + Math.random() - 0.5];
    this.flame(fx, -0.2, fy, 2, 0.5);
    if (Math.random() < 0.12) this.smoke(fx, 1, fy, 0x2a2522, 0.26);
  }

  private sparks(s: Structure, height: number, color: number): void {
    if (Math.random() < 0.3) this.light.emit(s.x, height, s.y, { count: 1, color, size: 0.045, life: 1.8, speed: 0.4, up: 1.6, spread: 0.4, drag: 0.4 });
  }

  private smoke(x: number, y: number, z: number, color: number, alpha: number): void {
    this.matter.emit(x, y, z, { count: 1, color, size: 0.4, life: 2.6, speed: 0.25, up: 0.85, spread: 0.15, grow: 1.1, drag: 0.25, alpha });
  }

  /** Dust floating by day, ember fireflies at night. */
  private ambient(): void {
    const { focus } = this.camera;
    const at = (): number => (Math.random() - 0.5) * 22;
    if (Math.random() < 0.5) this.light.emit(focus.x + at(), 0.5 + Math.random() * 3, focus.z + at(), { count: 1, color: this.world.clock.isNight ? 0x3a5068 : 0x8a6a44, size: 0.045, life: 5, speed: 0.35, up: 0.1, drag: 0, alpha: 0.6 });
  }

  private drawShots(): void {
    this.shots.begin();
    this.world.combat.projectiles.forEach((p) => {
      const bolt = p.damage > 30 && p.shock === 0;
      this.quaternion.setFromEuler(new THREE.Euler(0, -p.angle, -Math.PI / 2));
      this.matrix.compose(this.position.set(p.x, 1.05, p.y), this.quaternion, this.scale.set(1, 1, 1));
      this.shots.push(bolt ? 'p:shotbolt' : 'p:shotnail', this.matrix);
    });
    this.shots.end();
  }
}
