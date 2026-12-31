import type { Loot } from '../domain/missions/draw';
import type { MissionBoard } from '../domain/missions/MissionBoard';
import type { World } from '../domain/World';
import type { SlotSummary } from '../infra/SaveRepository';
import type { Screen } from '../ui/Screen';
import type { BuildMode } from './BuildMode';
import type { GraphicsChoice } from './GraphicsChoice';
import type { Progress } from './Tutorial';

/** What the screens can ask of the game. */
export interface GameContext {
  readonly world: World;
  readonly build: BuildMode;
  /** The saved games, one per slot; null if the slot is free. */
  readonly slots: readonly (SlotSummary | null)[];
  volume: number;
  /** Share of the game that is ready, from 0 to 1. */
  readonly loaded: number;
  /** The loading is over: whoever has no games starts one at once, the others choose theirs. */
  enter(): void;
  /** Moves on to the next language and remembers it. */
  switchLanguage(): void;
  readonly graphics: Pick<GraphicsChoice, 'mode' | 'level'>;
  /** Moves on to the next graphics level and remembers it. */
  switchGraphics(): void;
  open(screen: Screen | null): void;
  /** Resumes that slot's game from where it was left, or from its checkpoint, or starts a new one if the slot is free. */
  playSlot(slot: number): void;
  eraseSlot(slot: number): void;
  /** Where whoever dies now starts again from; null if nothing could be saved. */
  readonly checkpoint: SlotSummary | null;
  retry(): void;
  /** Back to the title; whatever was done after the checkpoint is lost. */
  quitToTitle(): void;
  say(message: string, tone?: 'info' | 'good' | 'warn' | 'bad'): void;
  sound(id: string): void;
  /** Logical interface coordinates of a point in the world. */
  locate(x: number, height: number, y: number): { x: number; y: number };
  /** How far the view is turned, in radians. */
  readonly viewYaw: number;
  /** Turns the view to one side, like its keys: to be repeated at every frame while the button is down. */
  turnView(side: number): void;
  /** Where the guide for new players has got to; null if it is over. */
  readonly lesson: Progress | null;
  skipTutorial(): void;
  /** The missions of the real day and week; null while the guide for new players is on. */
  readonly missions: MissionBoard | null;
  /** Opens the crate won with the missions. */
  claimSupplies(): Loot | null;
  /** Opens or closes the full-size map; without a map, says how to get one. */
  toggleMap(): void;
  /** Repairs everything the materials allow, and reports how it went. */
  mendAll(): void;
  /** Leaves the cart in tow where it is. */
  unhitch(): void;
  /** Can the entries of the nearby object be clicked? With the dead close by, a click is for striking. */
  readonly handsOn: boolean;
  /** Performs the first or second action of the nearby object. */
  interact(index: number): void;
  consume(id: string): void;
  discardItem(id: string): void;
  discardGear(index: number): void;
}
