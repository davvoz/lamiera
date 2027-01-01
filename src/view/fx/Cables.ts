import * as THREE from 'three';
import type { Structure } from '../../domain/model/Structure';
import type { World } from '../../domain/World';

const HEIGHTS: Record<string, number> = { pole: 2.55, generator: 0.95, solar: 0.9, windmill: 2.8, batterybank: 0.6, spotlight: 2, stringlights: 1.9, lamp: 0.1, turret: 0.6, lure: 0.4 };
const heightOf = (s: Structure): number => HEIGHTS[s.defId] ?? 0.35;

/** The cables of the power grid, hanging with their own sag. Rebuilt only when the grid changes. */
export class Cables {
  private readonly material = new THREE.MeshStandardMaterial({ color: 0x141214, roughness: 0.6 });
  private meshes: THREE.Mesh[] = [];
  private version = -1;
  constructor(private readonly scene: THREE.Scene) {
    // Never seen: it gets the shaders ready before the first cable is hung.
    const sample = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), this.material);
    Object.assign(sample, { visible: false, castShadow: true, frustumCulled: false });
    scene.add(sample);
  }

  reset(): void { this.version = -1; }

  update(world: World): void {
    if (this.version === world.power.version) return;
    this.version = world.power.version;
    this.meshes.forEach((m) => { this.scene.remove(m); m.geometry.dispose(); });
    this.meshes = world.power.links.map(([a, b]) => this.hang(a, b));
  }

  private hang(a: Structure, b: Structure): THREE.Mesh {
    const from = new THREE.Vector3(a.x, heightOf(a), a.y);
    const to = new THREE.Vector3(b.x, heightOf(b), b.y);
    const middle = from.clone().lerp(to, 0.5);
    middle.y = Math.max(0.09, Math.min(from.y, to.y) - from.distanceTo(to) * 0.07);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, middle, to), 14, 0.016, 5), this.material);
    mesh.castShadow = true;
    this.scene.add(mesh);
    return mesh;
  }
}
