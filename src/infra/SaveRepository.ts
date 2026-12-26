import { SAVE } from '../config/balance';
import type { SaveData } from '../domain/save';
import { dayOf } from '../domain/systems/Clock';

/** Ciò che si mostra di una partita senza caricarla. */
export interface SlotSummary {
  day: number; kills: number; savedAt: number;
  /** Si riprende da dove si era, non dal checkpoint. */
  suspended: boolean;
}

export interface SaveRepository {
  /** Un posto per partita; nullo se è libero. */
  readonly slots: readonly (SlotSummary | null)[];
  /** La partita sospesa, se c'è; altrimenti il checkpoint. */
  load(slot: number): SaveData | null;
  /** Scrive il checkpoint, che sostituisce la partita sospesa. Falso se il browser non ha potuto scrivere. */
  store(slot: number, data: SaveData): boolean;
  /** Mette da parte la partita com'è adesso, per ritrovarla se la pagina si chiude. */
  suspend(slot: number, data: SaveData): void;
  /** Dimentica la partita sospesa: si torna al checkpoint. */
  dropSuspended(slot: number): void;
  erase(slot: number): void;
}

interface StoredGame { savedAt: number; game: SaveData }

/** La partita unica di prima dei tre posti: la sua alba e il salvataggio continuo. */
const LEGACY_DAWN = 'lamiera.dawn';
const LEGACY_AUTO = 'lamiera.auto';
const keyOf = (slot: number): string => `lamiera.slot${slot + 1}`;
const suspendedKeyOf = (slot: number): string => `${keyOf(slot)}.suspended`;

export class LocalSaveRepository implements SaveRepository {
  /** Tenuti a parte: rileggere le partite intere a ogni fotogramma del titolo costerebbe troppo. */
  readonly slots: (SlotSummary | null)[];

  constructor(private readonly storage: () => Storage = () => localStorage) {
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

  /** Il vecchio salvataggio continuo vale solo se è il seguito della partita nel primo posto: stesso terreno, più avanti nel tempo. */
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
    return stored && { day: dayOf(stored.game.hours), kills: stored.game.player.kills, savedAt: stored.savedAt, suspended: stored.suspended };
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
