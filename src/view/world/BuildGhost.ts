import * as THREE from 'three';
import { BUILDING } from '../../config/balance';
import { STRUCTURES } from '../../config/structures';
import { footprint, type Structure } from '../../domain/model/Structure';
import type { ModelLibrary } from '../assets/ModelLibrary';
import { staticParts } from './structureParts';

export interface GhostSpot { x: number; y: number; ok: boolean; rot: number }
const OK = new THREE.Color(0x8dff9a);
const BAD = new THREE.Color(0xff4a30);
const LIFTED = new THREE.Color(0xffb347);

/** Preview of what is about to be built, plus the grid around the cursor. */
export class BuildGhost {
  private readonly group = new THREE.Group();
  private readonly grid: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly mark: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  private readonly pool: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];

  constructor(scene: THREE.Scene, private readonly models: ModelLibrary) {
    const plane = new THREE.PlaneGeometry(20, 20);
    plane.rotateX(-Math.PI / 2);
    this.grid = new THREE.Mesh(plane, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uCentre: { value: new THREE.Vector2() } },
      vertexShader: 'varying vec3 vW; void main() { vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }',
      fragmentShader: 'uniform vec2 uCentre; varying vec3 vW; void main() { vec2 g = abs(fract(vW.xz + 0.5) - 0.5); vec2 w = fwidth(vW.xz); float line = 1.0 - min(min(g.x / (w.x * 1.3), g.y / (w.y * 1.3)), 1.0); float fade = 1.0 - smoothstep(3.0, 9.0, distance(vW.xz, uCentre)); gl_FragColor = vec4(1.0, 0.86, 0.6, line * fade * 0.38); }',
    }));
    this.grid.position.y = 0.09;
    this.grid.renderOrder = 3;
    this.mark = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false }));
    this.mark.renderOrder = 9;
    // Until it marks something it lies far out of view, and the rehearsal would skip it.
    this.mark.frustumCulled = false;
    scene.add(this.group, this.grid, this.mark);
    this.hide();
  }

  get visible(): boolean { return this.grid.visible; }
  hide(): void { this.group.visible = false; this.grid.visible = false; this.mark.visible = false; }

  /** `origin`: the structure being moved, marked where it stands until it is placed. */
  show(defId: string, spots: readonly GhostSpot[], cursor: { x: number; y: number }, origin: Structure | null): void {
    this.showGrid(cursor);
    this.frame(origin, LIFTED);
    this.group.visible = true;
    const parts = staticParts(defId);
    let used = 0;
    spots.forEach((spot) => parts.forEach((part) => {
      const area = footprint(STRUCTURES[defId], spot.x, spot.y, spot.rot);
      const mesh = this.pool[used] ?? this.addMesh();
      used += 1;
      mesh.visible = true;
      mesh.geometry = this.models.get(part.id);
      mesh.material.color.copy(spot.ok ? OK : BAD);
      const turn = spot.rot * (Math.PI / 2);
      mesh.position.set(area.x + area.w / 2 + Math.cos(turn) * part.x, part.y, area.y + area.h / 2 - Math.sin(turn) * part.x);
      mesh.rotation.y = turn + part.turn;
    }));
    this.pool.slice(used).forEach((mesh) => { mesh.visible = false; });
  }

  /** Outline of the structure pointed at or, warmer, of the one with its menu open. */
  outline(target: Structure | null, cursor: { x: number; y: number }, chosen: boolean): void {
    this.showGrid(cursor);
    this.group.visible = false;
    this.frame(target, chosen ? LIFTED : OK);
  }

  private frame(target: Structure | null, color: THREE.Color): void {
    this.mark.visible = target !== null;
    if (!target) return;
    const { layer } = target.def;
    const height = { floor: 0.12, body: this.heightOf(target.defId), roof: 0.2 }[layer];
    this.mark.position.set(target.x, layer === 'roof' ? BUILDING.roofHeight : height / 2, target.y);
    this.mark.scale.set(target.rect.w, height, target.rect.h);
    this.mark.material.color.copy(color);
  }

  private heightOf(defId: string): number {
    const tops = staticParts(defId).map(({ id, y }) => {
      const geometry = this.models.get(id);
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      return y + (geometry.boundingBox?.max.y ?? 0);
    });
    return Math.max(0.15, ...tops);
  }

  private showGrid(cursor: { x: number; y: number }): void {
    this.grid.visible = true;
    this.grid.position.x = cursor.x;
    this.grid.position.z = cursor.y;
    this.grid.material.uniforms.uCentre.value.set(cursor.x, cursor.y);
  }

  private addMesh(): THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> {
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.4, depthWrite: false, vertexColors: true }));
    mesh.renderOrder = 4;
    this.pool.push(mesh);
    this.group.add(mesh);
    return mesh;
  }
}
