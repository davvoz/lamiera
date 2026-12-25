import { BUILDING } from '../../config/balance';
import { STRUCTURES } from '../../config/structures';
import type { Structure } from '../../domain/model/Structure';
import { panelTurn, wallSides } from '../../domain/systems/orientation';
import type { World } from '../../domain/World';

export interface ModelPart { id: string; x: number; y: number; turn: number }
export const HALF = Math.PI / 2;
const PARTS: Record<string, string[]> = { wooddoor: ['wooddoorframe', 'wooddoorleaf'], metaldoor: ['metaldoorframe', 'metaldoorleaf'], olddoor: ['olddoorframe', 'olddoorleaf'], turret: ['turretbase', 'turrethead'], ballista: ['ballistabase', 'ballistahead'], windmill: ['windmillbase', 'windmillblades'] };
const HEAD_HEIGHT: Record<string, number> = { turrethead: 0.75, ballistahead: 0.78, windmillblades: 2.95 };

const isWall = (defId: string): boolean => STRUCTURES[defId].joins === true && !STRUCTURES[defId].panel;
const wallParts = (defId: string, sides: readonly number[]): ModelPart[] =>
  [{ id: `s:${defId}.post`, x: 0, y: 0, turn: 0 }, ...sides.map((side) => ({ id: `s:${defId}.arm`, x: 0, y: 0, turn: side * HALF }))];

/** Le parti di modello che compongono una struttura ferma, per anteprime e icone. */
export function staticParts(defId: string): ModelPart[] {
  if (isWall(defId)) return wallParts(defId, [0, 2]);
  return (PARTS[defId] ?? [defId]).map((id) => ({ id: `s:${id}`, x: id.endsWith('leaf') ? -0.4 : 0, y: HEAD_HEIGHT[id] ?? (STRUCTURES[defId].layer === 'roof' ? BUILDING.roofHeight : 0), turn: 0 }));
}

/** Le stesse parti come appaiono davvero nel mondo, e il giro di tutto l'insieme. */
export function placedParts(world: World, s: Structure): { parts: ModelPart[]; turn: number } {
  if (isWall(s.defId)) return { parts: wallParts(s.defId, wallSides(world, s)), turn: 0 };
  return { parts: staticParts(s.defId), turn: (s.def.panel ? panelTurn(world, s) : s.rot) * HALF };
}
