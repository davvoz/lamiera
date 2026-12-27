import type { MissionState, MissionStore } from '../domain/missions/MissionBoard';
import type { KeyValueStore } from './platform/Platform';

const KEY = 'lamiera.missions';

/** The missions belong to the player: they are kept apart from the games. */
export class LocalMissionRepository implements MissionStore {
  constructor(private readonly storage: () => KeyValueStore) {}

  load(): Partial<MissionState> | null {
    try {
      const saved = JSON.parse(this.storage().getItem(KEY) ?? 'null') as unknown;
      return typeof saved === 'object' ? saved : null;
    } catch (error) {
      console.warn('Missioni illeggibili', error);
      return null;
    }
  }

  store(state: MissionState): void {
    try { this.storage().setItem(KEY, JSON.stringify(state)); } catch (error) { console.warn('Missioni non salvate', error); }
  }
}
