import type { KeyValueStore } from './Platform';

/** The part of the CrazyGames HTML5 SDK v3 used here. Until `init()` is done, and wherever it is disabled, everything else throws. */
export interface CrazyGamesSdk {
  init(): Promise<void>;
  readonly environment: 'uninitialized' | 'local' | 'crazygames' | 'disabled';
  readonly user: { readonly systemInfo?: { readonly locale?: unknown } };
  readonly data: KeyValueStore;
  readonly game: {
    readonly settings?: { readonly muteAudio?: boolean };
    addSettingsChangeListener(listener: (settings: { muteAudio?: boolean }) => void): void;
    loadingStart(): void;
    loadingStop(): void;
    gameplayStart(): void;
    gameplayStop(): void;
    happytime(): void;
    reportGameCompletedPercentage(percent: number): void;
  };
}
