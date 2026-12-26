import type { World } from '../domain/World';
import type { SlotSummary } from '../infra/SaveRepository';
import type { Screen } from '../ui/Screen';
import type { BuildMode } from './BuildMode';

/** Ciò che le schermate possono chiedere al gioco. */
export interface GameContext {
  readonly world: World;
  readonly build: BuildMode;
  /** Le partite salvate, un posto ciascuna; nullo se è libero. */
  readonly slots: readonly (SlotSummary | null)[];
  volume: number;
  open(screen: Screen | null): void;
  /** Riprende la partita di quel posto da dove era rimasta, o dal suo checkpoint, o ne comincia una nuova se è libero. */
  playSlot(slot: number): void;
  eraseSlot(slot: number): void;
  retryFromDawn(): void;
  /** Torna al titolo; ciò che si è fatto dopo il checkpoint si perde. */
  quitToTitle(): void;
  say(message: string, tone?: 'info' | 'good' | 'warn' | 'bad'): void;
  sound(id: string): void;
  /** Coordinate logiche dell'interfaccia di un punto del mondo. */
  locate(x: number, height: number, y: number): { x: number; y: number };
  /** Di quanto è girata la visuale, in radianti. */
  readonly viewYaw: number;
  /** Apre o chiude la mappa grande; senza mappa dice come averla. */
  toggleMap(): void;
  /** Ripara tutto ciò che i materiali permettono, e dice com'è andata. */
  mendAll(): void;
  /** Le voci dell'oggetto vicino si possono cliccare? Con i morti addosso il clic serve a colpire. */
  readonly handsOn: boolean;
  /** Esegue la prima o la seconda azione dell'oggetto vicino. */
  interact(index: number): void;
  consume(id: string): void;
  discardItem(id: string): void;
  discardGear(index: number): void;
}
