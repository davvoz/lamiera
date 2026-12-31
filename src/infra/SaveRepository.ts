import { SAVE } from '../config/balance';
import type { SaveData } from '../domain/save';
import { dayOf } from '../domain/systems/Clock';
import type { KeyValueStore } from './platform/Platform';

/** What is shown of a game without loading it. */
export interface SlotSummary {
  day: number; kills: number; savedAt: number;
  /** The hour of that day, from 0 to 24. */
  hour: number;
  /** Objectives reached. */
  goals: number;
  /** It resumes from where you were, not from the checkpoint. */
  suspended: boolean;
}

export interface SaveRepository {
  /** One slot per game; null if it is free. */
  readonly slots: readonly (SlotSummary | null)[];
  /** The suspended game, if any; otherwise the checkpoint. */
  load(slot: number): SaveData | null;
  /** Writes the checkpoint, which replaces the suspended game. False if the browser could not write. */
  store(slot: number, data: SaveData): boolean;
  /** Sets the game aside as it is now, to find it again if the page is closed. */
  suspend(slot: number, data: SaveData): void;
  /** Forgets the suspended game: back to the checkpoint. */
  dropSuspended(slot: number): void;
  erase(slot: number): void;
}

interface StoredGame { savedAt: number; game: SaveData }

/** The single game from before the three slots: its dawn and its continuous save. */
const LEGACY_DAWN = 'lamiera.dawn';
const LEGACY_AUTO = 'lamiera.auto';
const keyOf = (slot: number): string => `lamiera.slot${slot + 1}`;
const suspendedKeyOf = (slot: number): string => `${keyOf(slot)}.suspended`;

export class LocalSaveRepository implements SaveRepository {
  /** Kept aside: rereading whole games at every frame of the title would cost too much. */
  readonly slots: (SlotSummary | null)[];

  constructor(private readonly storage: () => KeyValueStore) {
    this.slots = Array.from({ length: SAVE.slots }, (_, slot) => this.summary(slot));
    this.adoptLegacyDawn();
    this.adoptLegacyAuto();
  }

  load(slot: number): SaveData | null { return this.latest(slot)?.game ?? null; }

  store(slot: number, data: SaveData): boolean {
    if (!this.write(keyOf(slot), data)) return false;
    this.dropSuspended(slot);
    return true;
  }

  suspend(slot: number, data: SaveData): void {
    if (this.write(suspendedKeyOf(slot), data)) this.slots[slot] = this.summary(slot);
  }

  dropSuspended(slot: number): void {
    this.remove(suspendedKeyOf(slot));
    this.slots[slot] = this.summary(slot);
  }

  erase(slot: number): void {
    this.remove(keyOf(slot));
    this.dropSuspended(slot);
  }

  private adoptLegacyDawn(): void {
    const game = this.read<SaveData>(LEGACY_DAWN);
    if (this.slots[0] === null && this.usable(game) && this.store(0, game)) this.remove(LEGACY_DAWN);
  }

  /** The old continuous save is valid only if it continues the game in the first slot: same terrain, further on in time. */
  private adoptLegacyAuto(): void {
    const auto = this.read<SaveData>(LEGACY_AUTO);
    const first = this.load(0);
    if (!this.usable(auto) || !first || this.slots[0]?.suspended || auto.ground !== first.ground || auto.hours <= first.hours) return;
    this.suspend(0, auto);
    if (this.slots[0]?.suspended) this.remove(LEGACY_AUTO);
  }

  private latest(slot: number): (StoredGame & { suspended: boolean }) | null {
    for (const suspended of [true, false]) {
      const stored = this.read<StoredGame>(suspended ? suspendedKeyOf(slot) : keyOf(slot));
      if (stored && this.usable(stored.game)) return { ...stored, suspended };
    }
    return null;
  }

  private summary(slot: number): SlotSummary | null {
    const stored = this.latest(slot);
    return stored && { day: dayOf(stored.game.hours), hour: stored.game.hours % 24, kills: stored.game.player.kills, goals: stored.game.objective[0], savedAt: stored.savedAt, suspended: stored.suspended };
  }

  private write(key: string, game: SaveData): boolean {
    const stored: StoredGame = { savedAt: Date.now(), game };
    try {
      this.storage().setItem(key, JSON.stringify(stored));
      return true;
    } catch (error) {
      console.warn('Salvataggio non riuscito', error);
      return false;
    }
  }

  private usable(game: SaveData | null | undefined): game is SaveData { return game?.version === SAVE.version; }

  private read<T>(key: string): T | null {
    try {
      return JSON.parse(this.storage().getItem(key) ?? 'null') as T | null;
    } catch (error) {
      console.warn('Salvataggio illeggibile', error);
      return null;
    }
  }

  private remove(key: string): void {
    try { this.storage().removeItem(key); } catch (error) { console.warn('Salvataggio non cancellato', error); }
  }
}
