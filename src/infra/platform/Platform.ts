/** Where text is kept by key. Same shape as `localStorage` and as CrazyGames' Data Module: any call may throw. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** The site hosting the game. The game knows only this contract: it runs the same on CrazyGames and alone. */
export interface Platform {
  /** The player's language, e.g. 'en-US'. */
  readonly locale: string;
  readonly storage: KeyValueStore;
  /** Writes at once whatever `storage` is still holding back: the page may be about to close. */
  flush(): void;
  /** What was accepted by `storage` could not be written after all. */
  onSaveFailure(listener: () => void): void;
  /** The site's own mute, which wins over the volume of the game. Called at once with the current value. */
  onMute(listener: (muted: boolean) => void): void;
  loadingStart(): void;
  loadingStop(): void;
  /** Is the player playing right now, or in a menu? It can be repeated at every frame. */
  gameplay(active: boolean): void;
  /** A rare moment of joy. */
  celebrate(): void;
  /** How much of the game is done, from 0 to 100. */
  reportProgress(percent: number): void;
}
