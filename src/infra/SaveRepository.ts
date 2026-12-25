import { SAVE } from '../config/balance';
import type { SaveData } from '../domain/save';

export type SaveSlot = 'auto' | 'dawn';
export interface SaveRepository {
  load(slot: SaveSlot): SaveData | null;
  store(slot: SaveSlot, data: SaveData): void;
  clear(): void;
}

export class LocalSaveRepository implements SaveRepository {
  private readonly key = (slot: SaveSlot): string => `lamiera.${slot}`;
  load(slot: SaveSlot): SaveData | null {
    try {
      const data = JSON.parse(localStorage.getItem(this.key(slot)) ?? 'null') as SaveData | null;
      return data?.version === SAVE.version ? data : null;
    } catch (error) {
      console.warn('Salvataggio illeggibile, si riparte da zero', error);
      return null;
    }
  }
  store(slot: SaveSlot, data: SaveData): void {
    try { localStorage.setItem(this.key(slot), JSON.stringify(data)); } catch (error) { console.warn('Salvataggio non riuscito', error); }
  }
  clear(): void { (['auto', 'dawn'] as SaveSlot[]).forEach((slot) => localStorage.removeItem(this.key(slot))); }
}
