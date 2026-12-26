import { CrazyGamesPlatform } from './CrazyGamesPlatform';
import type { CrazyGamesSdk } from './crazyGamesSdk';
import { LocalPlatform } from './LocalPlatform';
import type { Platform } from './Platform';

declare global {
  var CrazyGames: { SDK?: CrazyGamesSdk } | undefined;
}

/**
 * `forCrazyGames`: the build made for their site, the only one with the SDK in
 * the page. There an SDK that does not start is an error to show: playing on
 * without it would lose the saves in silence. Copied to another domain, where
 * the SDK declares itself disabled, the game runs on its own.
 */
export async function createPlatform(forCrazyGames: boolean, sdk = globalThis.CrazyGames?.SDK): Promise<Platform> {
  if (!forCrazyGames) return new LocalPlatform();
  if (!sdk) throw new Error('CrazyGames SDK missing from the page');
  await sdk.init();
  return sdk.environment === 'disabled' ? new LocalPlatform() : new CrazyGamesPlatform(sdk);
}
