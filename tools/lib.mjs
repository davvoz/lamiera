import { chromium } from 'playwright-core';

export const URL = process.env.GAME_URL ?? 'http://localhost:5180/';
/** Said by the browser about what is done on purpose: the audio is opened while loading, and waits for the first gesture. */
const EXPECTED = ['GPU stall', 'AudioContext was not allowed to start'];
/** Bodies in `ALL_FIGURES` (view/figures/catalogue.ts). */
const FIGURE_COUNT = 14;
export const launch = () => chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });

/** The game has started and the characters are sculpted: it happens in the background, and without waiting the first images would miss them. */
export async function sculpted(page) {
  await page.waitForFunction(() => window.lamiera, null, { timeout: 30000 });
  await page.waitForFunction((count) => window.lamiera.view.characters.figures.ready.size >= count, FIGURE_COUNT, { timeout: 40000 });
  await page.waitForFunction(() => window.lamiera.game.screen?.constructor.name !== 'LoadingScreen', null, { timeout: 10000 });
}

/** Whoever has no games is sent straight into one: this goes back to the title with the three slots free, where most checks start. */
export const toEmptyTitle = (page) => page.evaluate(() => { const { game } = window.lamiera; if (game.playing) { game.quitToTitle(); game.eraseSlot(0); } });

/** Opens the game and reports the errors of the page. */
export async function openGame(browser, name, size = { width: 1600, height: 900 }, locale = process.env.GAME_LOCALE ?? 'it-IT') {
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1, locale });
  const page = await context.newPage();
  page.problems = [];
  // Full graphics unless a check chooses otherwise: with the automatic ones, a busy computer would change the images and the measurements.
  await page.addInitScript(() => { if (!localStorage.getItem('lamiera.settings')) localStorage.setItem('lamiera.settings', '{"graphics":"high"}'); });
  const note = (text) => { if (page.problems.includes(text)) return; page.problems.push(text); console.log(`[${name}]`, text.slice(0, 900)); };
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !EXPECTED.some((known) => m.text().includes(known))) note(`${m.type()} ${m.text()}`); });
  page.on('pageerror', (e) => note(`pageerror ${e.stack}`));
  await page.goto(URL);
  await sculpted(page);
  await toEmptyTitle(page);
  return page;
}
