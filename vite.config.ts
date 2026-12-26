import { defineConfig, type Plugin } from 'vite';

/** Only in the build for CrazyGames: anywhere else the game depends on nobody's server. */
const crazyGamesSdk = (): Plugin => ({
  name: 'crazygames-sdk',
  transformIndexHtml: () => [{ tag: 'script', attrs: { src: 'https://sdk.crazygames.com/crazygames-sdk-v3.js' }, injectTo: 'head-prepend' }],
});

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'crazygames' ? [crazyGamesSdk()] : [],
  build: { chunkSizeWarningLimit: 1000, outDir: mode === 'crazygames' ? 'dist-crazygames' : 'dist' },
}));
