import { appendFile } from 'node:fs/promises';
import { defineConfig, type Plugin } from 'vite';

/** Only in the build for CrazyGames: anywhere else the game depends on nobody's server. */
const crazyGamesSdk = (): Plugin => ({
  name: 'crazygames-sdk',
  transformIndexHtml: () => [{ tag: 'script', attrs: { src: 'https://sdk.crazygames.com/crazygames-sdk-v3.js' }, injectTo: 'head-prepend' }],
});

/** Only with `npm run dev`: keeps the stutters reported by `src/dev/stallLog.ts`, one per line. */
const stallLog = (): Plugin => ({
  name: 'stall-log',
  apply: 'serve',
  configureServer: (server) => {
    server.ws.on('lamiera:stall', (stall: unknown) => { appendFile('stalls.log', `${JSON.stringify(stall)}\n`).catch(console.error); });
  },
});

/** Where each build goes: the diagnostic one must never end up in the folder to be sent. */
const FOLDERS: Record<string, string> = { crazygames: 'dist-crazygames', diagnosis: 'dist-diagnosis' };

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode in FOLDERS ? [crazyGamesSdk()] : [stallLog()],
  build: { chunkSizeWarningLimit: 1000, outDir: FOLDERS[mode] ?? 'dist' },
}));
