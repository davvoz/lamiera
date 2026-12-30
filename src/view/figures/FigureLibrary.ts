import * as THREE from 'three';
import { ALL_FIGURES, FIGURES, type FigureOrder, type Sculpture } from './catalogue';
import { type Build, restPose } from './rig';
import { SIZES, type Skin, type SkinAttribute } from './Sculptor';
import { sculptAll } from './Workshop';

/** `unrest`: for each bone, how to go back from the pose it was sculpted in to its own frame of reference. */
export interface FigureModel { readonly id: string; readonly build: Build; readonly body: THREE.InstancedBufferGeometry; readonly shadow: THREE.InstancedBufferGeometry; readonly unrest: readonly THREE.Matrix4[] }

const idOf = ({ kind, variant }: FigureOrder): string => `${kind}${variant}`;

function geometryOf({ attributes, index }: Skin, names: readonly SkinAttribute[]): THREE.InstancedBufferGeometry {
  const geometry = new THREE.InstancedBufferGeometry();
  names.forEach((name) => geometry.setAttribute(name, new THREE.BufferAttribute(attributes[name], SIZES[name])));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  return geometry;
}

/** Characters ready to be drawn. They arrive shortly after startup, one at a time. */
export class FigureLibrary {
  private readonly ready = new Map<string, FigureModel>();

  constructor() { sculptAll(ALL_FIGURES, (order, sculpture) => this.ready.set(idOf(order), this.assemble(order, sculpture))); }

  /** Share of the bodies already sculpted, from 0 to 1. */
  get progress(): number { return this.ready.size / ALL_FIGURES.length; }

  get models(): Iterable<FigureModel> { return this.ready.values(); }

  /** The same `look` always gives the same body. Until its variant is ready another one is used; nothing if there is none. */
  pick(kind: string, look = 0): FigureModel | null {
    const { length } = FIGURES[kind];
    const wanted = Math.floor(look * 997) % length;
    for (let i = 0; i < length; i++) {
      const model = this.ready.get(idOf({ kind, variant: (wanted + i) % length }));
      if (model) return model;
    }
    return null;
  }

  private assemble(order: FigureOrder, { body, shadow }: Sculpture): FigureModel {
    const { build } = FIGURES[order.kind][order.variant];
    return { id: idOf(order), build, body: geometryOf(body, Object.keys(SIZES) as SkinAttribute[]), shadow: geometryOf(shadow, ['position', 'aBind']), unrest: restPose(build).map((m) => m.invert()) };
  }
}
