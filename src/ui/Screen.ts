import type { GameContext } from '../app/GameContext';
import type { Ui } from './kit/Ui';

/** A screen. The open one receives the keys and can stop time. */
export interface Screen {
  /** Stops the simulation while it is open. */
  readonly pauses: boolean;
  /** The character does not move while it is open. */
  readonly modal: boolean;
  /** Right click acts on what it contains, so it does not close it. */
  readonly ownsRightClick?: boolean;
  draw(ui: Ui, game: GameContext, dt: number): void;
  close?(game: GameContext): void;
}
