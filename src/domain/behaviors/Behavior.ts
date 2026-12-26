import type { BehaviorConfig } from '../../config/types';
import type { Structure } from '../model/Structure';
import type { HandlingProblem } from '../systems/Building';
import type { World } from '../World';

/** Action offered to a player near something. `id` is the text key; `problem` says why it cannot be done now. */
export interface Prompt { readonly id: string; readonly enabled: boolean; readonly problem?: HandlingProblem | null; readonly run: () => void }

export interface Status { readonly id: string; readonly params: Record<string, string | number> }

/** One capability of a structure. Adding a new one does not touch the existing ones. */
export abstract class Behavior<C extends BehaviorConfig = BehaviorConfig> {
  constructor(readonly owner: Structure, readonly config: C) {}
  /** False when it deprives the structure of what it needs to work. */
  get sustains(): boolean { return true; }
  /** False when it lets things through (an open door). */
  get blocks(): boolean { return true; }
  tick(_world: World, _dt: number): void { /* most of them do nothing by themselves */ }
  prompts(_world: World): Prompt[] { return []; }
  /** A status line for the interface: key and values. */
  status(): Status | null { return null; }
  save(): unknown { return null; }
  load(_data: unknown): void { /* no state to restore */ }
}
