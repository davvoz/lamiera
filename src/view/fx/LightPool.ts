import * as THREE from 'three';
import { LightBehavior } from '../../domain/behaviors/utility';
import { dist } from '../../domain/core/math';
import type { Structure } from '../../domain/model/Structure';
import type { World } from '../../domain/World';

const COUNT = 9;
/** Tiles between two lamps of the same burning trench. */
const SPACING = 3;

/** A burning trench lights up as a whole: one lamp every few tiles is enough, and leaves some for the rest. */
function spaced<T extends { s: Structure }>(lit: readonly T[]): T[] {
  const chosen: T[] = [];
  for (const entry of lit) {
    if (chosen.length === COUNT) break;
    if (!entry.s.def.dug || !chosen.some(({ s }) => s.def.dug && dist(s, entry.s) < SPACING)) chosen.push(entry);
  }
  return chosen;
}

/** A few real lights, assigned to the nearest lit lamps; plus the torch and the muzzle flashes. */
export class LightPool {
  private readonly lights = Array.from({ length: COUNT }, () => new THREE.PointLight(0xffffff, 0, 10, 1.7));
  private readonly flash = new THREE.PointLight(0xffc070, 0, 9, 1.6);
  private readonly torch = new THREE.SpotLight(0xffe6bd, 0, 19, 0.46, 0.55, 1.15);

  constructor(scene: THREE.Scene) {
    this.torch.castShadow = true;
    this.torch.shadow.mapSize.set(1024, 1024);
    this.torch.shadow.bias = -0.002;
    this.torch.shadow.camera.near = 0.4;
    scene.add(...this.lights, this.flash, this.torch, this.torch.target);
  }

  burst(x: number, y: number, z: number, power: number, color = 0xffc070): void {
    this.flash.color.setHex(color);
    this.flash.position.set(x, y, z);
    this.flash.intensity = power;
  }

  update(world: World, visible: readonly Structure[], focus: THREE.Vector3, time: number, dt: number): void {
    const lit = visible.map((s) => ({ s, light: s.active ? s.find(LightBehavior) : undefined }))
      .filter((e): e is { s: Structure; light: LightBehavior } => e.light !== undefined)
      .sort((a, b) => Math.hypot(a.s.x - focus.x, a.s.y - focus.z) - Math.hypot(b.s.x - focus.x, b.s.y - focus.z));
    const chosen = spaced(lit);
    this.lights.forEach((lamp, i) => {
      const entry = chosen[i];
      if (!entry) { lamp.intensity = 0; return; }
      const { config } = entry.light;
      const flicker = config.flicker ? 0.82 + Math.sin(time * 11 + entry.s.id) * 0.1 + Math.sin(time * 23.7 + entry.s.id * 3) * 0.08 : 1;
      lamp.color.setHex(config.color);
      lamp.distance = config.radius;
      lamp.position.set(entry.s.x, config.height + 0.25, entry.s.y + 0.12);
      lamp.intensity = config.intensity * flicker * (1 - world.clock.daylight * 0.55);
    });
    this.flash.intensity *= Math.exp(-dt * 16);
    const { player } = world;
    this.torch.intensity = player.torch && player.alive ? 60 * (1 - world.clock.daylight * 0.75) : 0;
    this.torch.position.set(player.x + Math.cos(player.facing) * 0.35, 1.35, player.y + Math.sin(player.facing) * 0.35);
    this.torch.target.position.set(player.x + Math.cos(player.facing) * 7, 0.2, player.y + Math.sin(player.facing) * 7);
  }
}
