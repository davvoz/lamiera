import type * as THREE from 'three';
import type { Gear } from '../../domain/model/Gear';
import { ModelBuilder } from '../core/ModelBuilder';
import { CHARACTER_MODELS } from './characterModels';
import { handleLength, ITEM_MODELS, PART_MODELS, RANGED_MODELS } from './itemModels';
import { DETAIL_MODELS, NODE_MODELS } from './nodeModels';
import { DECOR_MODELS, DEFENSE_MODELS, FLOOR_MODELS, LEISURE_MODELS, LIVING_MODELS, POWER_MODELS, ROOF_MODELS, WORK_MODELS } from './structureModels';
import { type Draw, PANEL_MODELS, WALL_MODELS } from './wallModels';

const STRUCTURES: Readonly<Record<string, Draw>> = {
  ...WALL_MODELS, ...PANEL_MODELS, ...FLOOR_MODELS, ...ROOF_MODELS, ...DEFENSE_MODELS, ...POWER_MODELS, ...LIVING_MODELS, ...WORK_MODELS, ...LEISURE_MODELS, ...DECOR_MODELS,
};

type Loader = (m: ModelBuilder, name: string, variant: number) => void;
const LOADERS: Readonly<Record<string, { grounded: boolean; draw: Loader }>> = {
  s: { grounded: true, draw: (m, name) => STRUCTURES[name](m) },
  n: { grounded: true, draw: (m, name, variant) => NODE_MODELS[name].draw(m, variant) },
  i: { grounded: true, draw: (m, name) => ITEM_MODELS[name](m) },
  c: { grounded: false, draw: (m, name) => CHARACTER_MODELS[name](m) },
  d: { grounded: true, draw: (m, name) => DETAIL_MODELS[name](m) },
  p: { grounded: false, draw: (m, name) => (PART_MODELS[name] ?? RANGED_MODELS[name])(m) },
  g: { grounded: false, draw: (m, name) => drawGear(m, name) },
};

function drawGear(m: ModelBuilder, name: string): void {
  const [blueprint, head, body, mod] = name.split('+');
  if (blueprint === 'ranged') { [head, body, mod].forEach((id) => RANGED_MODELS[id](m)); return; }
  PART_MODELS[body](m);
  m.at([0, handleLength(body), 0], () => { PART_MODELS[head](m); if (mod !== 'tape') PART_MODELS[mod](m); });
  if (mod === 'tape') PART_MODELS.tape(m);
}

export const gearModelId = (gear: Pick<Gear, 'blueprint' | 'parts'>): string => `g:${[gear.blueprint, ...gear.parts].join('+')}`;
export const hasStructureModel = (name: string): boolean => name in STRUCTURES;
export const hasItemModel = (name: string): boolean => name in ITEM_MODELS;
export const hasPartModel = (name: string): boolean => name in PART_MODELS || name in RANGED_MODELS;
export const nodeVariants = (name: string): number => NODE_MODELS[name]?.variants ?? 0;

/** Modelli costruiti al primo uso. Identificativo: `tipo:nome#variante`. */
export class ModelLibrary {
  private readonly cache = new Map<string, THREE.BufferGeometry>();

  get = (id: string): THREE.BufferGeometry => {
    let geometry = this.cache.get(id);
    if (!geometry) {
      const [kind, rest] = [id.slice(0, 1), id.slice(2)];
      const [name, variant = '0'] = rest.split('#');
      const seed = [...name].reduce((sum, c) => sum * 31 + (c.codePointAt(0) ?? 0), 7) % 9973;
      const builder = new ModelBuilder(seed + Number(variant) * 101, LOADERS[kind].grounded);
      LOADERS[kind].draw(builder, name, Number(variant));
      geometry = builder.build();
      this.cache.set(id, geometry);
    }
    return geometry;
  };
}
