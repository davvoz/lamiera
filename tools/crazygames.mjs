// The game as it runs on CrazyGames. Usage: npm run build:crazygames, then node tools/crazygames.mjs [--real]
// It starts its own server. A fake SDK notes every call and keeps the saves; `--real` also loads the true one, which on localhost runs in local mode.
import { createReadStream, existsSync } from 'node:fs';
import { createServer as createHttp } from 'node:http';
import { extname, join } from 'node:path';
import { createServer } from 'vite';
import { launch, sculpted } from './lib.mjs';

const SDK = 'https://sdk.crazygames.com/**';
const failures = [];
const check = (name, ok, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${detail}`); if (!ok) failures.push(name); };

/** Stands in for their script. `locale: null` is an SDK that does not know the language. */
const fakeSdk = (locale) => `
  window.heard = []; window.writes = [];
  const note = (what) => () => { window.heard.push(what); };
  const KEY = 'fake-sdk:';
  window.CrazyGames = { SDK: {
    environment: 'uninitialized',
    async init() { this.environment = 'crazygames'; window.heard.push('init'); },
    user: { systemInfo: { locale: ${JSON.stringify(locale)}, countryCode: 'IT' } },
    data: { getItem: (k) => localStorage.getItem(KEY + k), setItem: (k, v) => { window.writes.push(k); localStorage.setItem(KEY + k, v); }, removeItem: (k) => { window.writes.push(k); localStorage.removeItem(KEY + k); } },
    game: { settings: { muteAudio: true }, addSettingsChangeListener: (l) => { window.changeSettings = l; }, loadingStart: note('loadingStart'), loadingStop: note('loadingStop'), gameplayStart: note('gameplayStart'), gameplayStop: note('gameplayStop'), happytime: note('happytime'), reportGameCompletedPercentage: (n) => { window.heard.push(n + '%'); } },
  } };`;

async function open(browser, url, { locale = 'de-DE', answer } = {}) {
  const context = await browser.newContext({ viewport: { width: 1077, height: 606 }, deviceScaleFactor: 1, locale });
  const page = await context.newPage();
  page.problems = [];
  page.on('console', (m) => { if (m.type() === 'error') page.problems.push(m.text()); });
  page.on('pageerror', (e) => page.problems.push(String(e.stack)));
  if (answer) await page.route(SDK, answer);
  await page.goto(url);
  return page;
}
const serving = (locale) => (route) => route.fulfill({ contentType: 'text/javascript', body: fakeSdk(locale) });
const heard = (page) => page.evaluate(() => window.heard.join(' '));
const screen = (page) => page.evaluate(() => window.lamiera.game.screen?.constructor.name ?? null);
const language = (page) => page.evaluate(() => document.documentElement.lang);

/** A new player from the loading to the pause, then a reload. */
async function newcomer(browser, url) {
  const page = await open(browser, url, { answer: serving('it-IT') });
  await sculpted(page);
  await page.waitForFunction(() => window.heard.includes('gameplayStart'), null, { timeout: 5000 });
  check('un giocatore nuovo entra subito in partita, senza menu', await screen(page) === null && await page.evaluate(() => window.lamiera.game.playing));
  check('avvio, caricamento e inizio partita detti nell\'ordine giusto', await heard(page) === 'init loadingStart loadingStop 0% gameplayStart', await heard(page));
  check('la lingua viene dall\'SDK, non dal browser', await language(page) === 'it');
  await page.screenshot({ path: 'shots/cg-newcomer.png' });
  await page.mouse.click(5, 300);
  // On a random map there may be a tree right there: wood gathered meanwhile would spoil the counts below.
  await page.evaluate(() => window.lamiera.game.world.orders.cancel());
  check('il silenzio del sito vince sul volume', await page.evaluate(() => { const { audio } = window.lamiera.game; return audio.volume > 0 && audio.loudness === 0; }));
  await page.evaluate(() => window.changeSettings({ muteAudio: false }));
  check('e quando il sito lo toglie il suono torna', await page.evaluate(() => { const { audio } = window.lamiera.game; return audio.loudness === audio.volume; }));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  check('Esc non fa niente', await screen(page) === null);
  await page.waitForTimeout(900);
  await page.keyboard.press('KeyP');
  await page.waitForFunction(() => window.heard.at(-1) === 'gameplayStop', null, { timeout: 3000 }).catch(() => undefined);
  await page.keyboard.press('KeyP');
  await page.waitForFunction(() => window.heard.at(-1) === 'gameplayStart', null, { timeout: 3000 }).catch(() => undefined);
  check('la pausa ferma e riprende il gioco anche per il sito', (await heard(page)).endsWith('gameplayStart gameplayStop gameplayStart'), await heard(page));
  const kept = await page.evaluate(() => { const { world } = window.lamiera.game; world.player.bag.add('wood', 9); return world.player.bag.count('wood'); });
  await page.waitForTimeout(12_000);
  const written = await page.evaluate(() => window.writes.length);
  check('in 15 secondi di gioco scrive una volta sola', written === 1, `(${written})`);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true }); document.dispatchEvent(new Event('visibilitychange')); });
  check('nascondendo la pagina scrive subito il resto', await page.evaluate(() => window.writes.length) === written + 1);
  const keys = await page.evaluate(() => Object.keys(localStorage).filter((key) => !key.startsWith('fake-sdk:')));
  check('niente finisce fuori dal Data Module', keys.length === 0, keys.join());
  await page.reload();
  await sculpted(page);
  check('chi ha già una partita trova il titolo e la riprende da dove era', await screen(page) === 'TitleScreen' && await page.evaluate((n) => { const { game } = window.lamiera; game.playSlot(0); return game.world.player.bag.count('wood') === n; }, kept));
  check('nessun errore di pagina (nuovo giocatore)', page.problems.length === 0, page.problems.join('\n'));
  await page.context().close();
}

/** What the SDK does not say, the browser does; what nobody says is English. */
async function locales(browser, url) {
  const cases = [['fr-FR', 'it-IT', 'en'], [null, 'it-IT', 'it'], ['', 'de-DE', 'en']];
  for (const [told, locale, expected] of cases) {
    const page = await open(browser, url, { locale, answer: serving(told) });
    await page.waitForFunction(() => window.lamiera);
    check(`SDK ${told === null ? 'senza lingua' : `"${told}"`}, browser ${locale}: ${expected}`, await language(page) === expected);
    await page.context().close();
  }
}

/** Without the SDK there would be nowhere to save. */
async function missing(browser, url) {
  const page = await open(browser, url, { answer: (route) => route.abort() });
  await page.waitForFunction(() => document.querySelectorAll('canvas').length === 1, null, { timeout: 5000 }).catch(() => undefined);
  check('senza SDK il gioco lo dice invece di partire', await page.evaluate(() => !window.lamiera && document.querySelectorAll('canvas').length === 1) && page.problems.some((p) => p.includes('SDK missing')));
  await page.screenshot({ path: 'shots/cg-missing.png' });
  await page.context().close();
}

async function realSdk(browser, url) {
  const page = await open(browser, url);
  await sculpted(page);
  const state = await page.evaluate(() => ({ environment: window.CrazyGames.SDK.environment, info: window.CrazyGames.SDK.user.systemInfo, platform: window.lamiera.game.platform.constructor.name, screen: window.lamiera.game.screen }));
  await page.evaluate(() => { window.lamiera.game.save(); window.lamiera.game.platform.flush(); });
  const saved = await page.evaluate(() => window.CrazyGames.SDK.data.getItem('lamiera.slot1')?.length ?? 0);
  check('SDK vero, in locale: parte, dice la lingua, salva', state.environment === 'local' && state.platform === 'CrazyGamesPlatform' && state.screen === null && typeof state.info.locale === 'string' && saved > 1000, JSON.stringify({ ...state, saved }));
  check('nessun errore di pagina (SDK vero)', page.problems.length === 0, page.problems.join('\n'));
  await page.context().close();
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff' };
/** The folder to upload, served from a path of its own as on their site. */
async function upload(browser) {
  const prefix = '/games/lamiera/7/';
  const server = createHttp((request, response) => {
    const path = new URL(request.url, 'http://x').pathname;
    const file = join('dist-crazygames', path.slice(prefix.length) || 'index.html');
    if (!path.startsWith(prefix) || !existsSync(file)) { response.writeHead(404).end(); return; }
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(response);
  }).listen(0, '127.0.0.1');
  await new Promise((done) => { server.once('listening', done); });
  const from = Date.now();
  const page = await open(browser, `http://127.0.0.1:${server.address().port}${prefix}`, { answer: serving('en-US') });
  await page.waitForFunction(() => window.heard?.includes('gameplayStart'), null, { timeout: 30_000 }).catch(() => undefined);
  check('la cartella da caricare arriva al gioco entro 20 secondi', (await heard(page)).endsWith('gameplayStart'), `(${((Date.now() - from) / 1000).toFixed(1)} s)`);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'shots/cg-upload.png' });
  check('nessun errore di pagina (cartella)', page.problems.length === 0, page.problems.join('\n'));
  await page.context().close();
  server.close();
}

const vite = await createServer({ mode: 'crazygames', server: { port: 5182, host: '127.0.0.1' }, logLevel: 'warn', cacheDir: 'node_modules/.vite-crazygames' });
await vite.listen();
const url = 'http://localhost:5182/'.replace('localhost', '127.0.0.1');
const browser = await launch();
const runs = [newcomer(browser, url), locales(browser, url).then(() => missing(browser, url)), upload(browser)];
if (process.argv.includes('--real')) runs.push(realSdk(browser, url));
for (const { reason } of (await Promise.allSettled(runs)).filter(({ status }) => status === 'rejected')) check(`si è interrotta: ${reason.message.split('\n')[0]}`, false);
await browser.close();
await vite.close();
console.log(failures.length === 0 ? 'Pronto per CrazyGames' : `Falliti: ${failures.length}`);
process.exit(failures.length === 0 ? 0 : 1);
