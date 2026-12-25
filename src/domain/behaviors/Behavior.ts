import type { BehaviorConfig } from '../../config/types';
import type { Structure } from '../model/Structure';
import type { HandlingProblem } from '../systems/Building';
import type { World } from '../World';

/** Azione offerta al giocatore vicino a qualcosa. `id` è la chiave del testo; `problem` dice perché ora non si può. */
export interface Prompt { readonly id: string; readonly enabled: boolean; readonly problem?: HandlingProblem | null; readonly run: () => void }

export interface Status { readonly id: string; readonly params: Record<string, string | number> }

/** Una capacità di una struttura. Aggiungerne una nuova non tocca quelle esistenti. */
export abstract class Behavior<C extends BehaviorConfig = BehaviorConfig> {
  constructor(readonly owner: Structure, readonly config: C) {}
  /** Falso quando toglie alla struttura ciò che le serve per funzionare. */
  get sustains(): boolean { return true; }
  /** Falso quando lascia passare (una porta aperta). */
  get blocks(): boolean { return true; }
  tick(_world: World, _dt: number): void { /* la maggior parte non fa nulla da sola */ }
  prompts(_world: World): Prompt[] { return []; }
  /** Una riga di stato per l'interfaccia: chiave e valori. */
  status(): Status | null { return null; }
  save(): unknown { return null; }
  load(_data: unknown): void { /* senza stato da ripristinare */ }
}
