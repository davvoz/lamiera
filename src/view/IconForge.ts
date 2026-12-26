import * as THREE from 'three';
import { STRUCTURES } from '../config/structures';
import type { ModelLibrary } from './assets/ModelLibrary';
import { RustMaterial } from './core/rustMaterial';
import { staticParts } from './world/structureParts';

const SIZE = 176;
const PER_FRAME = 4;
const tone = (v: number): number => {
  const x = Math.max(0, v) * 1.05;
  const mapped = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
  return Math.min(255, Math.max(0, mapped) ** (1 / 2.2) * 255);
};

/** Photographs the real models to make icons of them: a single style, no external images. */
export class IconForge {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
  private readonly target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.FloatType, samples: 4 });
  private readonly material = new RustMaterial({ glow: 0.8 });
  private readonly ready = new Map<string, HTMLCanvasElement>();
  private readonly wanted = new Set<string>();

  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly models: ModelLibrary, environment: THREE.Texture | null) {
    this.scene.environment = environment;
    this.scene.environmentIntensity = 0.65;
    const key = new THREE.DirectionalLight(0xffe2bd, 4.2);
    key.position.set(-2, 4, 3);
    const rim = new THREE.DirectionalLight(0x7fb4d8, 2.2);
    rim.position.set(3, 1.5, -2);
    this.scene.add(key, rim, new THREE.HemisphereLight(0xb9c4cc, 0x5a4532, 0.9));
  }

  /** The icon if it is ready, otherwise puts it in the queue. */
  get(id: string): HTMLCanvasElement | null {
    const icon = this.ready.get(id);
    if (!icon) this.wanted.add(id);
    return icon ?? null;
  }

  update(): void {
    [...this.wanted].slice(0, PER_FRAME).forEach((id) => {
      this.wanted.delete(id);
      this.ready.set(id, this.shoot(this.compose(id)));
    });
  }

  private compose(id: string): THREE.Group {
    const group = new THREE.Group();
    const structure = id.startsWith('s:') ? id.slice(2) : null;
    const parts = structure && STRUCTURES[structure] ? staticParts(structure) : [{ id, x: 0, y: 0, turn: 0 }];
    parts.forEach((part) => {
      const mesh = new THREE.Mesh(this.models.get(part.id), this.material);
      mesh.position.set(part.x, part.y, 0);
      mesh.rotation.y = part.turn;
      group.add(mesh);
    });
    if (id.startsWith('g:ranged') || (id.startsWith('p:') && !id.includes('+'))) group.rotation.set(0.1, -0.9, 0.25);
    else if (id.startsWith('g:')) group.rotation.set(0, -0.5, -0.75);
    return group;
  }

  private shoot(group: THREE.Group): HTMLCanvasElement {
    this.scene.add(group);
    group.updateMatrixWorld(true);
    const sphere = new THREE.Box3().setFromObject(group).getBoundingSphere(new THREE.Sphere());
    const r = Math.max(0.05, sphere.radius) * 0.86;
    Object.assign(this.camera, { left: -r, right: r, top: r, bottom: -r });
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(sphere.center).add(new THREE.Vector3(0.55, 0.62, 1).normalize().multiplyScalar(20));
    this.camera.lookAt(sphere.center);
    const { renderer } = this;
    renderer.setRenderTarget(this.target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(this.scene, this.camera);
    const pixels = new Float32Array(SIZE * SIZE * 4);
    renderer.readRenderTargetPixels(this.target, 0, 0, SIZE, SIZE, pixels);
    renderer.setRenderTarget(null);
    this.scene.remove(group);
    return this.develop(pixels);
  }

  private develop(pixels: Float32Array): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const context = canvas.getContext('2d')!;
    const image = context.createImageData(SIZE, SIZE);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const from = ((SIZE - 1 - y) * SIZE + x) * 4;
        const to = (y * SIZE + x) * 4;
        const alpha = Math.min(1, pixels[from + 3]);
        for (let c = 0; c < 3; c++) image.data[to + c] = tone(alpha > 0 ? pixels[from + c] / alpha : 0);
        image.data[to + 3] = alpha * 255;
      }
    }
    context.putImageData(image, 0, 0);
    return canvas;
  }
}
