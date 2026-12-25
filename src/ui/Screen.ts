import type { GameContext } from '../app/GameContext';
import type { Ui } from './kit/Ui';

/** Una schermata. Quella aperta riceve i tasti e può fermare il tempo. */
export interface Screen {
  /** Ferma la simulazione mentre è aperta. */
  readonly pauses: boolean;
  /** Il personaggio non si muove mentre è aperta. */
  readonly modal: boolean;
  /** Il clic destro agisce su ciò che contiene, quindi non la chiude. */
  readonly ownsRightClick?: boolean;
  draw(ui: Ui, game: GameContext, dt: number): void;
  close?(game: GameContext): void;
}
