import * as THREE from 'three';

/** Geometria con i propri attributi per istanza, che condivide i vertici del modello. */
function instancedClone(source: THREE.BufferGeometry, capacity: number): { geometry: THREE.BufferGeometry; state: THREE.InstancedBufferAttribute } {
  const geometry = new THREE.BufferGeometry();
  Object.entries(source.attributes).forEach(([name, attribute]) => geometry.setAttribute(name, attribute));
  geometry.boundingSphere = source.boundingSphere;
  geometry.boundingBox = source.boundingBox;
  const state = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
  state.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('iState', state);
  return { geometry, state };
}

export interface BatchOptions { castShadow?: boolean; receiveShadow?: boolean }

/** Istanze riscritte a ogni fotogramma: `begin`, tanti `push`, `end`. */
export class InstanceBatch {
  readonly mesh: THREE.InstancedMesh;
  private state: THREE.InstancedBufferAttribute;
  private count = 0;
  private static readonly WHITE = new THREE.Color(1, 1, 1);

  constructor(private readonly parent: THREE.Object3D, source: THREE.BufferGeometry, material: THREE.Material, private readonly capacity: number, options: BatchOptions = {}) {
    const { geometry, state } = instancedClone(source, capacity);
    this.state = state;
    this.mesh = new THREE.InstancedMesh(geometry, material, capacity);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, InstanceBatch.WHITE);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = options.castShadow ?? true;
    this.mesh.receiveShadow = options.receiveShadow ?? true;
    this.mesh.count = 0;
    parent.add(this.mesh);
  }

  get full(): boolean { return this.count >= this.capacity; }
  begin(): void { this.count = 0; }
  push(matrix: THREE.Matrix4, color: THREE.Color = InstanceBatch.WHITE, glow = 0, damage = 0, flash = 0): void {
    if (this.full) return;
    this.mesh.setMatrixAt(this.count, matrix);
    this.mesh.setColorAt(this.count, color);
    this.state.setXYZW(this.count, glow, damage, flash, 0);
    this.count += 1;
  }
  end(): void {
    this.mesh.count = this.count;
    this.mesh.visible = this.count > 0;
    if (this.count === 0) return;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.state.needsUpdate = true;
  }
  dispose(): void {
    this.parent.remove(this.mesh);
    this.mesh.dispose();
  }
}

/** Un lotto per modello, creato al primo uso e allargato quando serve. */
export class BatchSet {
  private readonly batches = new Map<string, { batch: InstanceBatch; capacity: number }>();
  constructor(private readonly parent: THREE.Object3D, private readonly material: THREE.Material, private readonly geometryOf: (id: string) => THREE.BufferGeometry, private readonly options: BatchOptions = {}) {}

  begin(): void { this.batches.forEach(({ batch }) => batch.begin()); }
  push(id: string, matrix: THREE.Matrix4, color?: THREE.Color, glow = 0, damage = 0, flash = 0): void {
    let entry = this.batches.get(id);
    if (!entry) { entry = this.create(id, 48); }
    if (entry.batch.full) entry = this.enlarge(id, entry);
    entry.batch.push(matrix, color, glow, damage, flash);
  }
  end(): void { this.batches.forEach(({ batch }) => batch.end()); }
  castShadow(on: boolean): void { this.batches.forEach(({ batch }) => { batch.mesh.castShadow = on; }); }

  private create(id: string, capacity: number): { batch: InstanceBatch; capacity: number } {
    const entry = { batch: new InstanceBatch(this.parent, this.geometryOf(id), this.material, capacity, this.options), capacity };
    this.batches.set(id, entry);
    return entry;
  }
  private enlarge(id: string, old: { batch: InstanceBatch; capacity: number }): { batch: InstanceBatch; capacity: number } {
    const entry = this.create(id, old.capacity * 3);
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    const states = old.batch.mesh.geometry.getAttribute('iState');
    for (let i = 0; i < old.capacity; i++) {
      old.batch.mesh.getMatrixAt(i, matrix);
      old.batch.mesh.getColorAt(i, color);
      entry.batch.push(matrix, color, states.getX(i), states.getY(i), states.getZ(i));
    }
    old.batch.dispose();
    return entry;
  }
}
