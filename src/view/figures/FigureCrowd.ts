import * as THREE from 'three';
import type { FigureModel } from './FigureLibrary';
import { figureShadow, FigureMaterial, ROW } from './FigureMaterial';
import { BONES } from './rig';
import { type Dye, DYES } from './Sculptor';
import type { Skeleton } from './Skeleton';

export type Palette = Partial<Record<Dye, THREE.Color>>;
/** `glow`: how brightly eyes and lamps shine; `damage` blackens, `flash` whitens, `grain` shifts stains and texture. */
export interface Look { readonly glow: number; readonly damage: number; readonly flash: number; readonly grain: number; readonly palette: Palette }

const START_ROWS = 24;

/** All the individuals with the same model, drawn in one go. */
class Crowd {
  private readonly body: THREE.Mesh<THREE.InstancedBufferGeometry>;
  private readonly shadow: THREE.Mesh<THREE.InstancedBufferGeometry>;
  private readonly table: { value: THREE.DataTexture };
  private readonly matrix = new THREE.Matrix4();
  private rows = 0;

  constructor(parent: THREE.Object3D, private readonly model: FigureModel) {
    this.table = { value: this.newTable(START_ROWS) };
    this.body = new THREE.Mesh(model.body, new FigureMaterial(this.table));
    this.body.receiveShadow = true;
    // The silhouette exists only for the shadow map: it writes nothing to the image.
    this.shadow = new THREE.Mesh(model.shadow, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    this.shadow.customDepthMaterial = figureShadow(this.table);
    this.shadow.castShadow = true;
    for (const mesh of [this.body, this.shadow]) {
      mesh.frustumCulled = false;
      mesh.visible = false;
      parent.add(mesh);
    }
  }

  private newTable(rows: number): THREE.DataTexture {
    return new THREE.DataTexture(new Float32Array(ROW.width * rows * 4), ROW.width, rows, THREE.RGBAFormat, THREE.FloatType);
  }

  private get data(): Float32Array { return this.table.value.image.data as Float32Array; }

  begin(): void { this.rows = 0; }

  push(skeleton: Skeleton, look: Look): void {
    if (this.rows >= this.table.value.image.height) this.enlarge();
    const { data } = this;
    let at = this.rows * ROW.width * 4;
    BONES.forEach((bone, i) => {
      const e = this.matrix.multiplyMatrices(skeleton.bones[bone].matrixWorld, this.model.unrest[i]).elements;
      for (let row = 0; row < 3; row++) for (let column = 0; column < 4; column++) data[at++] = e[column * 4 + row];
    });
    data.set([look.glow, look.damage, look.flash, look.grain], at);
    at += 4;
    for (const dye of DYES) {
      const color = look.palette[dye];
      data.set(color ? [color.r, color.g, color.b, 1] : [1, 1, 1, 1], at);
      at += 4;
    }
    this.rows += 1;
  }

  end(): void {
    for (const mesh of [this.body, this.shadow]) {
      mesh.geometry.instanceCount = this.rows;
      mesh.visible = this.rows > 0;
    }
    if (this.rows > 0) this.table.value.needsUpdate = true;
  }

  private enlarge(): void {
    const old = this.table.value;
    this.table.value = this.newTable(old.image.height * 2);
    this.data.set(old.image.data as Float32Array);
    old.dispose();
  }
}

/** One group per model, created with the first individual or by `prepare`. */
export class FigureCrowd {
  private readonly crowds = new Map<string, Crowd>();
  constructor(private readonly parent: THREE.Object3D) {}

  begin(): void { this.crowds.forEach((crowd) => crowd.begin()); }
  push(model: FigureModel, skeleton: Skeleton, look: Look): void { this.crowdOf(model).push(skeleton, look); }
  /** Makes room for a model before its first individual shows up. */
  prepare(model: FigureModel): void { this.crowdOf(model); }
  end(): void { this.crowds.forEach((crowd) => crowd.end()); }

  private crowdOf(model: FigureModel): Crowd {
    let crowd = this.crowds.get(model.id);
    if (!crowd) {
      crowd = new Crowd(this.parent, model);
      this.crowds.set(model.id, crowd);
    }
    return crowd;
  }
}
