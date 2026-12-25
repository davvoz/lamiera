import { chromium } from 'playwright-core';

export const URL = process.env.GAME_URL ?? 'http://localhost:5180/';
export const launch = () => chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });

/** Apre il gioco e riporta gli errori della pagina. */
export async function openGame(browser, name, size = { width: 1600, height: 900 }) {
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.problems = [];
  const note = (text) => { if (page.problems.includes(text)) return; page.problems.push(text); console.log(`[${name}]`, text.slice(0, 900)); };
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('GPU stall')) note(`${m.type()} ${m.text()}`); });
  page.on('pageerror', (e) => note(`pageerror ${e.stack}`));
  await page.goto(URL);
  await page.waitForFunction(() => window.lamiera, null, { timeout: 30000 });
  return page;
}
