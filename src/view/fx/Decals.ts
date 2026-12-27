import * as THREE from 'three';
import { Rng } from '../../domain/core/Rng';
import type { ResourceNode } from '../../domain/model/ResourceNode';
import type { Structure } from '../../domain/model/Structure';
import type { World } from '../../domain/World';
import { InstanceBatch } from '../core/InstanceBatch';
import { depthAt, isDug } from '../world/pits';

function canvasTexture(draw: (ctx: CanvasRenderingContext2D, size: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  draw(canvas.getContext('2d')!, 128);
  return new THREE.CanvasTexture(canvas);
}
const decalMaterial = (map: THREE.Texture, color: number, opacity: number): THREE.Material =>
  new THREE.MeshBasicMaterial({ map, color, opacity, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false });

/** Stains on the ground: contact shadows under things and blood that stays. */
export class Decals {
  private readonly contact: InstanceBatch;
  private readonly blood: InstanceBatch;
  private readonly stains: THREE.Matrix4[] = [];
  private readonly matrix = new THREE.Matrix4();
  private readonly quaternion = new THREE.Quaternion();
  private readonly scale = new THREE.Vector3();
  private readonly position = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    const plane = new THREE.PlaneGeometry(1, 1);
    plane.rotateX(-Math.PI / 2);
    const shade = canvasTexture((ctx, n) => {
      const gradient = ctx.createRadialGradient(n / 2, n / 2, 4, n / 2, n / 2, n / 2);
      gradient.addColorStop(0, 'rgba(255,255,255,0.95)'); gradient.addColorStop(0.55, 'rgba(255,255,255,0.6)'); gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, n, n);
    });
    const splat = canvasTexture((ctx, n) => {
      const rng = new Rng(5);
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 46; i++) {
        const [a, d] = [rng.range(0, 6.28), rng.next() ** 1.6 * n * 0.44];
        ctx.beginPath();
        ctx.ellipse(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d, rng.range(2, 15) * (1 - d / n), rng.range(2, 9) * (1 - d / n), a, 0, 6.29);
        ctx.fill();
      }
    });
    const options = { castShadow: false, receiveShadow: false };
    this.contact = new InstanceBatch(scene, plane, decalMaterial(shade, 0x070504, 0.6), 900, options);
    this.blood = new InstanceBatch(scene, plane, decalMaterial(splat, 0x2c0a07, 0.8), 160, options);
    this.contact.mesh.renderOrder = 1;
    this.blood.mesh.renderOrder = 2;
  }

  clear(): void { this.stains.length = 0; }

  stain(x: number, y: number, size: number): void {
    if (this.stains.length >= 160) this.stains.shift();
    this.stains.push(this.place(x, y, 0.072 + Math.random() * 0.006, size, size * (0.7 + Math.random() * 0.4), Math.random() * 6.28).clone());
  }

  private place(x: number, y: number, height: number, w: number, d: number, turn: number): THREE.Matrix4 {
    this.quaternion.setFromAxisAngle(UP, turn);
    return this.matrix.compose(this.position.set(x, height, y), this.quaternion, this.scale.set(w, 1, d));
  }

  update(world: World, structures: readonly Structure[], nodes: readonly ResourceNode[]): void {
    this.contact.begin();
    structures.forEach((s) => { if (s.def.layer === 'body' && !s.def.dug) this.contact.push(this.place(s.x, s.y, 0.068, s.rect.w * 1.55, s.rect.h * 1.55, 0)); });
    nodes.forEach((n) => { if (!n.def.pick && !n.def.becomes) this.contact.push(this.place(n.x, n.y, 0.012, n.rect.w * 1.35 + 0.2, n.rect.h * 1.35 + 0.2, 0)); });
    [world.player, ...world.zombies].forEach((c) => this.contact.push(this.place(c.x, c.y, 0.07 - depthAt(world, c.x, c.y), 1, 1, 0)));
    this.contact.end();
    this.blood.begin();
    this.stains.forEach((matrix) => { if (this.grounded(world, matrix)) this.blood.push(matrix); });
    this.blood.end();
  }

  /** Over a trench a stain would hang in midair. */
  private grounded(world: World, { elements }: THREE.Matrix4): boolean {
    const [x, y, reach] = [elements[12], elements[14], Math.hypot(elements[0], elements[2]) * 0.35];
    return ![[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach]].some(([dx, dy]) => isDug(world, Math.floor(x + dx), Math.floor(y + dy)));
  }
}
const UP = new THREE.Vector3(0, 1, 0);
