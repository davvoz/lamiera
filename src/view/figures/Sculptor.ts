import * as THREE from 'three';
import { ModelBuilder, type Surface, type Triple } from '../core/ModelBuilder';
import { Clay, type Lump } from './Clay';
import { type Bone, BONES, boneIndex, type Build, PARENT, restPose } from './rig';
import { type Field, melt, mix, ramp } from './sdf';
import { type Mesh, polygonise } from './surfaceNets';

/** Parts that take the individual's color: skin, two fabrics, hair, lamp on or off. */
export const DYES = ['none', 'skin', 'cloth', 'trousers', 'hair', 'lamp'] as const;
export type Dye = (typeof DYES)[number];
/** Main bone, second bone and how much it weighs. */
export type Binding = readonly [Bone, Bone, number];

export interface LayerOptions {
  /** Fineness of the skin, in meters. */
  readonly cell?: number;
  /** How smoothly the added volumes and the edges of the carved ones blend. */
  readonly blend?: number;
  readonly crisp?: number;
  /** Width of the fold at the joints; 0 for rigid pieces. */
  readonly soft?: number;
  readonly dye?: Dye;
  /** Relief added to the surface: folds, veins, tears. */
  readonly relief?: Field;
  /** Where it is positive the fabric is missing. */
  readonly torn?: Field;
  /** Dried blood, from 0 to 1. */
  readonly gore?: Field;
  readonly bind?: (x: number, y: number, z: number) => Binding;
}
interface Layer { readonly surface: Surface; readonly options: LayerOptions; readonly lumps: readonly Lump[]; readonly field: Field; readonly box: THREE.Box3 }

/** Data per vertex and how many numbers each takes. */
export const SIZES = { position: 3, normal: 3, uv: 2, color: 3, aMat: 4, aBind: 4, aGore: 1 } as const;
export type SkinAttribute = keyof typeof SIZES;
/** A finished character, in plain arrays: it can be passed from one worker to another. */
export interface Skin { readonly attributes: Record<SkinAttribute, Float32Array<ArrayBuffer>>; readonly index: Uint32Array<ArrayBuffer> }

const FAR = 9;
const RELATED = BONES.map((bone) => BONES.map((other) => PARENT[bone] === other || PARENT[other] === bone));
/** Distances at which it looks around to tell how much a point is in shadow. */
const PROBES = [0.025, 0.07, 0.16];
const REACH = 0.32;
const DEEP = 0.014;

/** Reliefs and tears matter only near the surface. */
const SHALLOW = 0.05;

function layerField(clay: Clay, { blend = 0.03, crisp = 0.008, relief, torn }: LayerOptions): Field {
  const beyond = ({ ball }: Lump, x: number, y: number, z: number, limit: number): boolean => {
    const reach = limit + ball.radius;
    return reach < 0 || (x - ball.center.x) ** 2 + (y - ball.center.y) ** 2 + (z - ball.center.z) ** 2 > reach * reach;
  };
  return (x, y, z) => {
    let d = FAR;
    for (const lump of clay.added) if (!beyond(lump, x, y, z, d + blend)) d = melt(d, lump.field(x, y, z), blend);
    if (d > SHALLOW * 2) return d;
    for (const lump of clay.carved) if (!beyond(lump, x, y, z, crisp - d)) d = -melt(-d, lump.field(x, y, z), crisp);
    if (relief && Math.abs(d) < SHALLOW) d += relief(x, y, z);
    return torn && d < SHALLOW ? Math.max(d, torn(x, y, z)) : d;
  };
}

/** `coarse`: how much to widen the mesh. `silhouette`: the outline is enough, without the small pieces. */
export interface Weave { readonly coarse: number; readonly silhouette?: boolean }
const FINE: Weave = { coarse: 1 };
/** A rigid piece smaller than this does not leave a recognizable shadow. */
const NOTICEABLE = 0.14;

/** Assembles a character: layers of clay that bend with the bones, plus rigid pieces fixed on top. */
export class Sculptor {
  private readonly rest: THREE.Matrix4[];
  private readonly layers: Layer[] = [];
  private readonly rigid: { bone: number; geometry: THREE.BufferGeometry; dye: Dye }[] = [];
  private readonly out: Record<SkinAttribute, number[]> = { position: [], normal: [], uv: [], color: [], aMat: [], aBind: [], aGore: [] };
  private readonly index: number[] = [];

  constructor(build: Build, private readonly seed: number, private readonly mesh: Weave = FINE) { this.rest = restPose(build); }

  layer(surface: Surface, options: LayerOptions, draw: (clay: Clay) => void): this {
    const clay = new Clay(this.rest);
    draw(clay);
    const box = clay.added.reduce((all, lump) => all.union(lump.box), new THREE.Box3());
    this.layers.push({ surface, options, lumps: clay.added, field: layerField(clay, options), box });
    return this;
  }

  /** Metal, leather, glass: pieces from the model builder, in the bone's frame of reference. */
  fix(bone: Bone, draw: (m: ModelBuilder) => void, dye: Dye = 'none'): this {
    const builder = new ModelBuilder(this.seed + this.rigid.length * 13, false);
    draw(builder);
    this.rigid.push({ bone: boneIndex[bone], geometry: builder.build().applyMatrix4(this.rest[boneIndex[bone]]), dye });
    return this;
  }

  build(): Skin {
    this.layers.forEach((layer) => this.skinLayer(layer));
    this.rigid.filter(({ geometry }) => !this.mesh.silhouette || (geometry.boundingSphere?.radius ?? 0) > NOTICEABLE).forEach((part) => this.addRigid(part));
    const attributes = Object.fromEntries((Object.keys(SIZES) as SkinAttribute[]).map((name) => [name, new Float32Array(this.out[name])])) as Skin['attributes'];
    return { attributes, index: new Uint32Array(this.index) };
  }

  private skinLayer(layer: Layer): void {
    const { box, field, options } = layer;
    const cell = (options.cell ?? 0.027) * this.mesh.coarse;
    // In the silhouette fabrics get a little thicker: thinner than a cell, they would disappear.
    const swell = this.mesh.silhouette ? cell * 0.25 : 0;
    const mesh = polygonise((x, y, z) => field(x, y, z) - swell, box.min.toArray(), box.max.toArray(), cell);
    const others = this.layers.filter((other) => other !== layer && other.box.intersectsBox(box));
    const buried = Array.from({ length: mesh.positions.length / 3 }, (_, i) => this.isBuried(others, this.point(mesh.positions, i)));
    const placed = new Map<number, number>();
    for (let t = 0; t < mesh.indices.length; t += 3) {
      const corners = mesh.indices.slice(t, t + 3);
      if (corners.every((v) => buried[v])) continue;
      const grain = this.grainAxis(mesh, corners);
      corners.forEach((v) => {
        const key = v * 3 + grain;
        let to = placed.get(key);
        if (to === undefined) {
          to = this.addVertex(layer, mesh, v, grain);
          placed.set(key, to);
        }
        this.index.push(to);
      });
    }
  }

  private point(list: readonly number[], i: number): Triple { return [list[i * 3], list[i * 3 + 1], list[i * 3 + 2]]; }

  /** What lies well beneath another layer will never be seen: no point in drawing it. */
  private isBuried(others: readonly Layer[], [x, y, z]: Triple): boolean {
    return others.some((layer) => this.boxGap(layer, x, y, z) <= 0 && layer.field(x, y, z) < -DEEP);
  }

  private boxGap({ box }: Layer, x: number, y: number, z: number): number {
    return Math.hypot(Math.max(box.min.x - x, 0, x - box.max.x), Math.max(box.min.y - y, 0, y - box.max.y), Math.max(box.min.z - z, 0, z - box.max.z));
  }

  /** The axis the triangle faces: the grain is spread over the other two. */
  private grainAxis(mesh: Mesh, corners: readonly number[]): number {
    const facing = [0, 1, 2].map((axis) => Math.abs(corners.reduce((sum, v) => sum + mesh.normals[v * 3 + axis], 0)));
    return facing.indexOf(Math.max(...facing));
  }

  private addVertex(layer: Layer, mesh: Mesh, v: number, grain: number): number {
    const { surface, options, field } = layer;
    const p = this.point(mesh.positions, v);
    const n = this.point(mesh.normals, v);
    const [first, second, weight] = this.bindingAt(layer, p);
    // Protruding edges wear down and catch the light; hollows hold dirt and shadow.
    const ridge = Math.max(0, 1 + field(p[0] - n[0] * 0.014, p[1] - n[1] * 0.014, p[2] - n[2] * 0.014) / 0.014);
    const mud = mix(0.66, 1, ramp(0, 0.55, p[1]));
    const shade = surface.glow > 0 || this.mesh.silhouette ? 1 : this.openness(p, n) * mud * (1 + Math.min(1, ridge) * 0.35);
    const tint = new THREE.Color(surface.color);
    this.out.position.push(...p);
    this.out.normal.push(...n);
    this.out.uv.push(p[(grain + 1) % 3], p[(grain + 2) % 3] + p[grain] * 0.31);
    this.out.color.push(tint.r * shade, tint.g * shade, tint.b * shade);
    this.out.aMat.push(surface.kind, surface.wear, surface.glow, surface.rough);
    this.out.aBind.push(first, second, weight, DYES.indexOf(options.dye ?? 'none'));
    this.out.aGore.push(Math.min(1, Math.max(0, options.gore?.(...p) ?? 0)));
    return this.out.position.length / 3 - 1;
  }

  /** How much sky the point sees: walk along the normal and check how near the rest of the body is. */
  private openness([x, y, z]: Triple, [nx, ny, nz]: Triple): number {
    let hidden = 0;
    const around = this.layers.filter((layer) => this.boxGap(layer, x, y, z) < REACH);
    PROBES.forEach((h, i) => {
      const [px, py, pz] = [x + nx * h, y + ny * h, z + nz * h];
      let near = h;
      for (const layer of around) if (this.boxGap(layer, px, py, pz) < near) near = Math.min(near, layer.field(px, py, pz));
      hidden += ((h - Math.max(near, 0)) / h) * (0.5 - i * 0.1);
    });
    return mix(1.08, 0.36, Math.min(1, hidden)) * (0.86 + 0.14 * ny);
  }

  private bindingAt({ lumps, options }: Layer, [x, y, z]: Triple): [number, number, number] {
    if (options.bind) {
      const [a, b, weight] = options.bind(x, y, z);
      return [boneIndex[a], boneIndex[b], weight];
    }
    const reach = new Map<number, number>();
    for (const lump of lumps) reach.set(lump.bone, Math.min(reach.get(lump.bone) ?? FAR, lump.field(x, y, z)));
    const [[main, nearest], ...others] = [...reach].sort((a, b) => a[1] - b[1]);
    const next = others.find(([bone]) => RELATED[main][bone]);
    const soft = options.soft ?? 0.025;
    if (!next || soft === 0) return [main, main, 0];
    const share = Math.exp(-(next[1] - nearest) / soft);
    return [main, next[0], share / (1 + share)];
  }

  private addRigid({ bone, geometry, dye }: { bone: number; geometry: THREE.BufferGeometry; dye: Dye }): void {
    const from = this.out.position.length / 3;
    const { count } = geometry.getAttribute('position');
    (['position', 'normal', 'uv', 'color', 'aMat'] as const).forEach((name) => { for (const v of geometry.getAttribute(name).array) this.out[name].push(v); });
    for (let i = 0; i < count; i++) {
      this.out.aBind.push(bone, bone, 0, DYES.indexOf(dye));
      this.out.aGore.push(0);
      this.index.push(from + i);
    }
  }
}
