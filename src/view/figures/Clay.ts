import * as THREE from 'three';
import type { Triple, Turn } from '../core/ModelBuilder';
import { type Bone, boneIndex } from './rig';
import { ellipsoid, type Field, flare, type FlareShape, hoop, roundCone, slab, type Solid } from './sdf';

/** Un volume già al suo posto nel corpo, legato all'osso che lo muove. */
export interface Lump { readonly bone: number; readonly field: Field; readonly box: THREE.Box3; /** Sfera che lo racchiude: da lontano basta quella. */ readonly ball: THREE.Sphere }

/** La creta di uno strato: si aggiungono e si scavano volumi, ognuno nel sistema di riferimento di un osso. */
export class Clay {
  readonly added: Lump[] = [];
  readonly carved: Lump[] = [];
  private bone: Bone = 'hips';
  private digging = false;
  constructor(private readonly rest: readonly THREE.Matrix4[]) {}

  /** Da qui in poi si lavora su quest'osso. */
  on(bone: Bone): this { this.bone = bone; return this; }
  ball(at: Triple, radius: number | Triple, turn: Turn = {}): this { return this.put(ellipsoid(typeof radius === 'number' ? [radius, radius, radius] : radius), at, turn); }
  limb(from: Triple, to: Triple, startRadius: number, endRadius: number, flat = 1): this { return this.put(roundCone(from, to, startRadius, endRadius, flat), [0, 0, 0]); }
  slab(at: Triple, half: Triple, round: number, turn: Turn = {}): this { return this.put(slab(half, round), at, turn); }
  hoop(at: Triple, radius: number, tube: number, deep = 1, turn: Turn = {}): this { return this.put(hoop(radius, tube, deep), at, turn); }
  flare(at: Triple, shape: FlareShape): this { return this.put(flare(shape), at); }
  /** I volumi posati dentro `draw` vengono tolti invece che aggiunti. */
  carve(draw: () => void): this {
    this.digging = true;
    draw();
    this.digging = false;
    return this;
  }

  private put(solid: Solid, at: Triple, { rx = 0, ry = 0, rz = 0 }: Turn = {}): this {
    const index = boneIndex[this.bone];
    const placed = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(...at).premultiply(this.rest[index]);
    const [a, b, c, , d, e, f, , g, h, i, , tx, ty, tz] = placed.clone().invert().elements;
    const { field } = solid;
    const box = new THREE.Box3(new THREE.Vector3(...solid.min), new THREE.Vector3(...solid.max)).applyMatrix4(placed);
    (this.digging ? this.carved : this.added).push({ bone: index, box, ball: box.getBoundingSphere(new THREE.Sphere()), field: (x, y, z) => field(a * x + d * y + g * z + tx, b * x + e * y + h * z + ty, c * x + f * y + i * z + tz) });
    return this;
  }
}
